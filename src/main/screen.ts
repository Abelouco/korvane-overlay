import { desktopCapturer, nativeImage } from 'electron'
import type { IconSample } from '../shared/vision'
import { bestIconMatch, sampleBgra, slotBox } from '../shared/vision'
import type { MetaSnapshot, ScreenStatus, ShopSighting } from '../shared/types'

let libraryVersion = ''
let library: IconSample[] = []
let building: Promise<void> | null = null

export function primeIcons(meta: MetaSnapshot): void {
  if (libraryVersion === meta.patchVersion && library.length >= 10) return
  if (building) return
  building = buildLibrary(meta)
    .catch(() => undefined)
    .finally(() => {
      building = null
    })
}

export async function readShop(
  dx: number,
  dy: number,
): Promise<{ status: ScreenStatus; shop: ShopSighting[] }> {
  if (library.length < 10) return { status: building ? 'waiting' : 'no-icons', shop: [] }
  const shot = await captureLeagueWindow()
  if (!shot) return { status: 'no-window', shop: [] }
  const found = new Map<string, ShopSighting>()
  for (let slot = 0; slot < 5; slot += 1) {
    const sample = sampleBgra(shot.bitmap, shot.width, shot.height, slotBox(slot, dx, dy))
    const match = bestIconMatch(sample, library)
    if (!match || match.confidence < 0.62 || match.gap < 0.05) continue
    const current = found.get(match.championId)
    if (!current || match.confidence > current.confidence) {
      found.set(match.championId, {
        slot,
        championId: match.championId,
        name: match.name,
        confidence: match.confidence,
      })
    }
  }
  return { status: 'reading', shop: [...found.values()] }
}

async function captureLeagueWindow(): Promise<{ bitmap: Buffer; width: number; height: number } | null> {
  const sources = await desktopCapturer.getSources({
    types: ['window'],
    thumbnailSize: { width: 1280, height: 720 },
    fetchWindowIcons: false,
  })
  const source = sources.find((entry) => /league of legends/i.test(entry.name) && !/client/i.test(entry.name))
  if (!source || source.thumbnail.isEmpty()) return null
  const size = source.thumbnail.getSize()
  if (size.width < 32 || size.height < 32) return null
  return { bitmap: source.thumbnail.toBitmap(), width: size.width, height: size.height }
}

async function buildLibrary(meta: MetaSnapshot): Promise<void> {
  const champions = meta.champions.filter((champion) => champion.icon && champion.cost > 0 && champion.cost < 6)
  const samples: IconSample[] = []
  let cursor = 0
  async function worker(): Promise<void> {
    while (cursor < champions.length) {
      const champion = champions[cursor]
      cursor += 1
      const sample = await iconSample(champion.id, champion.name, champion.icon)
      if (sample) samples.push(sample)
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => worker()))
  if (samples.length >= 10) {
    library = samples
    libraryVersion = meta.patchVersion
  }
}

async function iconSample(championId: string, name: string, url: string): Promise<IconSample | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) })
    if (!response.ok) return null
    const image = nativeImage.createFromBuffer(Buffer.from(await response.arrayBuffer())).resize({
      width: 48,
      height: 48,
      quality: 'good',
    })
    if (image.isEmpty()) return null
    const size = image.getSize()
    return {
      championId,
      name,
      sample: sampleBgra(image.toBitmap(), size.width, size.height, { x: 0, y: 0, w: 1, h: 1 }),
    }
  } catch {
    return null
  }
}
