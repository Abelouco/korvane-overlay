// Roda num utilityProcess: baixa do PathOfBuilding-PoE2 só os sprites que a árvore usa,
// decodifica (zstd + BC1/BC7) e grava páginas RGBA cruas e o manifesto. O renderer converte em WebP.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { zstdDecompressSync } from 'node:zlib'
import { parseLua } from '../shared/passiveLua'
import type { AtlasManifest, AtlasRect } from '../shared/treeAtlas'
import { decodeLayer, parseDds, type DdsImage } from './dds'

const ROOT = 'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/dev/src/TreeData/1_0/'
const PAGE = 2048
const LINES = { normal: 'Character_orbit_normal0.png', active: 'Character_orbit_intermediateactive0.png' }

type Job = { dir: string; key: string }
type Ref = { file: string; layer: number; rect?: { x: number; y: number; w: number; h: number } }
type Use = 'icon' | 'frame' | 'effect'
type Sprite = { width: number; height: number; rgba: Uint8Array }

const rec = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {})
const at = (value: unknown, i: number): number => {
  const v = Array.isArray(value) ? value[i - 1] : rec(value)[String(i)]
  return typeof v === 'number' ? v : Number(v)
}

async function download(file: string): Promise<Uint8Array> {
  const response = await fetch(ROOT + encodeURIComponent(file), {
    headers: { 'user-agent': 'KorvaneOverlay/0.4' },
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) throw new Error(`${file}: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

/** Encontra o sprite pelo nome em todos os arquivos. Ícones preferem o maior tamanho disponível até 128 px. */
function locate(coords: Record<string, unknown>, name: string, preferSmall = false): Ref | null {
  let best: Ref | null = null
  let bestSize = 0
  for (const [file, table] of Object.entries(coords)) {
    const value = rec(table)[name]
    if (value === undefined) continue
    const size = Number(/_(\d+)_\d+_/.exec(file)?.[1] ?? 0)
    const ref: Ref = typeof value === 'number'
      ? { file, layer: value - 1 }
      : { file, layer: at(value, 5) - 1, rect: { x: at(value, 1), y: at(value, 2), w: at(value, 3), h: at(value, 4) } }
    const better = !best || (preferSmall ? size < bestSize : size > bestSize && size <= 128) || (!preferSmall && bestSize > 128 && size < bestSize)
    if (better) {
      best = ref
      bestSize = size
    }
  }
  return best
}

/** Reduz pela metade até caber em `max` px. */
function shrink(sprite: Sprite, max: number): Sprite {
  let { width, height, rgba } = sprite
  while (width > max || height > max) {
    const w = width >> 1
    const h = height >> 1
    const out = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
      const i = (2 * y * width + 2 * x) * 4 + c
      out[(y * w + x) * 4 + c] = (rgba[i] + rgba[i + 4] + rgba[i + width * 4] + rgba[i + width * 4 + 4] + 2) >> 2
    }
    width = w
    height = h
    rgba = out
  }
  return { width, height, rgba }
}

/** Recorta o ícone num círculo suave, como no jogo, com no máximo 128 px. */
function roundIcon(sprite: Sprite): Sprite {
  const { width, height, rgba } = shrink(sprite, 128)
  const r = Math.min(width, height) / 2
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const d = Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2)
    const fade = Math.max(0, Math.min(1, r - d))
    rgba[(y * width + x) * 4 + 3] = Math.round(rgba[(y * width + x) * 4 + 3] * fade)
  }
  return { width, height, rgba }
}

async function build({ dir, key }: Job): Promise<void> {
  const lua = rec(parseLua(new TextDecoder().decode(await download('tree.lua'))))
  const coords = rec(lua.ddsCoords)
  const overlay = rec(lua.nodeOverlay)
  const wanted = new Map<string, Ref & { use: Use }>()
  const want = (name: string, use: Use, small = false) => {
    if (!name || wanted.has(name)) return wanted.has(name)
    const ref = locate(coords, name, small)
    if (ref) wanted.set(name, { ...ref, use })
    return Boolean(ref)
  }
  const frameSet = (kind: string) => {
    const o = rec(overlay[kind])
    const names = [String(o.unalloc ?? ''), String(o.path ?? ''), String(o.alloc ?? '')]
    return names.every((name) => want(name, 'frame')) ? (names as [string, string, string]) : null
  }
  const frames: AtlasManifest['frames'] = {}
  for (const kind of ['Normal', 'Notable', 'Keystone', 'Socket']) {
    const set = frameSet(kind)
    if (set) frames[kind] = set
  }
  const nodes: AtlasManifest['nodes'] = {}
  for (const raw of Object.values(rec(lua.nodes))) {
    const node = rec(raw)
    const id = Number(node.skill)
    if (!id) continue
    if (node.isOnlyImage === true) {
      // Arte de fundo das maestrias: sem moldura, sem conexões.
      const effect = typeof node.activeEffectImage === 'string' ? node.activeEffectImage : ''
      nodes[id] = { effect: want(effect, 'effect') ? effect : undefined }
      continue
    }
    const icon = typeof node.icon === 'string' ? node.icon : ''
    const notable = node.isNotable === true || node.isKeystone === true
    const asc = typeof node.ascendancyName === 'string' ? node.ascendancyName : ''
    let frame: string | undefined
    if (node.isJewelSocket === true) frame = 'Socket'
    else if (node.isKeystone === true) frame = 'Keystone'
    else if (asc) {
      frame = `${asc}${notable ? 'Large' : 'Small'}`
      if (!frames[frame]) {
        const names = ['Normal', 'CanAllocate', 'Allocated'].map((state) => `${asc}Frame${notable ? 'Large' : 'Small'}${state}`)
        if (names.every((name) => want(name, 'frame'))) frames[frame] = names as [string, string, string]
        else frame = notable ? 'Notable' : 'Normal'
      }
    } else if (node.classesStart) frame = undefined
    else frame = notable ? 'Notable' : 'Normal'
    const hasIcon = node.isJewelSocket !== true && want(icon, 'icon', !notable)
    nodes[id] = { icon: hasIcon ? icon : undefined, frame }
  }

  // Decodifica arquivo por arquivo, para manter pouca memória.
  const sprites = new Map<string, Sprite>()
  const byFile = new Map<string, string[]>()
  for (const [name, ref] of wanted) byFile.set(ref.file, [...(byFile.get(ref.file) ?? []), name])
  for (const [file, names] of byFile) {
    const img: DdsImage = parseDds(new Uint8Array(zstdDecompressSync(await download(file))))
    for (const name of names) {
      const ref = wanted.get(name)!
      try {
        const sprite = decodeLayer(img, ref.layer, ref.rect)
        sprites.set(name, ref.use === 'icon' ? roundIcon(sprite) : ref.use === 'effect' ? shrink(sprite, 400) : sprite)
      } catch {
        // Sprite fora do arquivo: o nó fica sem essa arte.
      }
    }
  }

  // Empacota em prateleiras, maiores primeiro.
  const order = [...sprites.entries()].sort((a, b) => b[1].height - a[1].height)
  const rects: Record<string, AtlasRect> = {}
  const pages: Uint8Array[] = []
  let page = -1
  let x = PAGE
  let y = 0
  let shelf = 0
  for (const [name, sprite] of order) {
    const w = sprite.width + 2
    const h = sprite.height + 2
    if (x + w > PAGE) {
      x = 0
      y += shelf
      shelf = 0
    }
    if (page < 0 || y + h > PAGE) {
      pages.push(new Uint8Array(PAGE * PAGE * 4))
      page++
      x = y = shelf = 0
    }
    const target = pages[page]
    for (let row = 0; row < sprite.height; row++) {
      target.set(sprite.rgba.subarray(row * sprite.width * 4, (row + 1) * sprite.width * 4), ((y + 1 + row) * PAGE + x + 1) * 4)
    }
    rects[name] = [page, x + 1, y + 1, sprite.width, sprite.height]
    x += w
    shelf = Math.max(shelf, h)
  }

  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  const files: string[] = []
  for (let i = 0; i < pages.length; i++) {
    // Só a altura usada da última página.
    const used = i === pages.length - 1 ? Math.min(PAGE, y + shelf) : PAGE
    await writeFile(join(dir, `page-${i}.rgba`), pages[i].subarray(0, PAGE * used * 4))
    files.push(`page-${i}.rgba:${PAGE}x${used}`)
  }
  for (const [kind, file] of Object.entries(LINES)) {
    await writeFile(join(dir, `line-${kind}.png`), await download(file))
  }
  const manifest: AtlasManifest = { key, pages: files, sprites: rects, frames, nodes, lines: { normal: 'line-normal', active: 'line-active' } }
  await writeFile(join(dir, 'manifest.json'), JSON.stringify(manifest))
}

process.parentPort.once('message', (event) => {
  build(event.data as Job).then(
    () => process.parentPort.postMessage({ ok: true }),
    (error: unknown) => process.parentPort.postMessage({ ok: false, error: String(error) }),
  )
})
