import { TREE_SCHEME, type AtlasManifest, type AtlasRect } from '@shared/treeAtlas'

export type TreeArt = {
  manifest: AtlasManifest
  pages: ImageBitmap[]
  /** Faixas das conexões: comum, alocada (dourada) e build (azul). */
  lines: { normal: ImageBitmap; gold: ImageBitmap; blue: ImageBitmap }
  /** Brilhos pré-renderizados. */
  glow: { gold: HTMLCanvasElement; blue: HTMLCanvasElement }
}

export const GOLD = '#f2c94c'
export const BLUE = '#4fa8ff'

const url = (key: string, file: string) => `${TREE_SCHEME}://atlas/${key}/${file}`

async function fetchBitmap(key: string, file: string): Promise<ImageBitmap> {
  const response = await fetch(url(key, file))
  if (!response.ok) throw new Error(file)
  return createImageBitmap(await response.blob())
}

async function toWebp(source: ImageBitmap | ImageData): Promise<ArrayBuffer> {
  const canvas = new OffscreenCanvas(source.width, source.height)
  const ctx = canvas.getContext('2d')!
  if (source instanceof ImageData) ctx.putImageData(source, 0, 0)
  else ctx.drawImage(source, 0, 0)
  return (await canvas.convertToBlob({ type: 'image/webp', quality: 0.92 })).arrayBuffer()
}

/** Converte as páginas cruas do primeiro uso em WebP e devolve o manifesto já convertido. */
async function convert(manifest: AtlasManifest): Promise<AtlasManifest | null> {
  const files: { name: string; data: ArrayBuffer }[] = []
  for (const [i, page] of manifest.pages.entries()) {
    const [file, size] = page.split(':')
    const [w, h] = size.split('x').map(Number)
    const raw = await (await fetch(url(manifest.key, file))).arrayBuffer()
    files.push({ name: `page-${i}.webp`, data: await toWebp(new ImageData(new Uint8ClampedArray(raw), w, h)) })
  }
  for (const kind of ['normal', 'active'] as const) {
    files.push({ name: `line-${kind}.webp`, data: await toWebp(await fetchBitmap(manifest.key, `line-${kind}.png`)) })
  }
  return window.korvane.saveTreeAtlas(manifest.key, files)
}

async function tint(source: ImageBitmap, color: string): Promise<ImageBitmap> {
  const canvas = new OffscreenCanvas(source.width, source.height)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(source, 0, 0)
  ctx.globalCompositeOperation = 'color'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, source.width, source.height)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(source, 0, 0)
  return createImageBitmap(canvas)
}

function glowSprite(color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  // Anel suave: nasce na borda da moldura (r≈47 de 64) e some para fora.
  const gradient = ctx.createRadialGradient(64, 64, 36, 64, 64, 64)
  gradient.addColorStop(0, color + '00')
  gradient.addColorStop(0.4, color + '99')
  gradient.addColorStop(0.6, color + '55')
  gradient.addColorStop(1, color + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return canvas
}

let loading: Promise<TreeArt | null> | null = null

export function loadTreeArt(): Promise<TreeArt | null> {
  loading ??= (async () => {
    let manifest = await window.korvane.getTreeAtlas()
    if (manifest && !manifest.converted) manifest = await convert(manifest)
    if (!manifest?.converted) return null
    const pages = await Promise.all(manifest.pages.map((page) => fetchBitmap(manifest!.key, page)))
    const normal = await fetchBitmap(manifest.key, `${manifest.lines.normal}.webp`)
    const active = await fetchBitmap(manifest.key, `${manifest.lines.active}.webp`)
    return {
      manifest,
      pages,
      lines: { normal, gold: await tint(active, GOLD), blue: await tint(active, BLUE) },
      glow: { gold: glowSprite(GOLD), blue: glowSprite(BLUE) },
    }
  })().catch((error: unknown) => { console.error('[tree-atlas]', error); return null }).then((art) => {
    if (!art) loading = null
    return art
  })
  return loading
}

export function sprite(art: TreeArt | null, name: string | undefined): AtlasRect | undefined {
  return art && name ? art.manifest.sprites[name] : undefined
}
