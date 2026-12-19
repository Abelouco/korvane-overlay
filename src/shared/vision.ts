export type Box = { x: number; y: number; w: number; h: number }

export const SHOP_SLOTS: Box[] = [0, 1, 2, 3, 4].map((index) => ({
  x: 0.268 + index * 0.094,
  y: 0.848,
  w: 0.07,
  h: 0.078,
}))

export function sampleBgra(
  bitmap: Uint8Array,
  width: number,
  height: number,
  box: Box,
  grid = 12,
): number[] {
  const x0 = clamp(Math.floor(box.x * width), 0, Math.max(0, width - 2))
  const y0 = clamp(Math.floor(box.y * height), 0, Math.max(0, height - 2))
  const x1 = clamp(Math.floor((box.x + box.w) * width), x0 + 1, width)
  const y1 = clamp(Math.floor((box.y + box.h) * height), y0 + 1, height)
  const out: number[] = []
  for (let gy = 0; gy < grid; gy += 1) {
    for (let gx = 0; gx < grid; gx += 1) {
      const sx = Math.min(width - 1, x0 + Math.floor(((gx + 0.5) * (x1 - x0)) / grid))
      const sy = Math.min(height - 1, y0 + Math.floor(((gy + 0.5) * (y1 - y0)) / grid))
      const index = (sy * width + sx) * 4
      out.push(bitmap[index + 2] ?? 0, bitmap[index + 1] ?? 0, bitmap[index] ?? 0)
    }
  }
  return out
}

export function colorDistance(left: number[], right: number[]): number {
  const length = Math.min(left.length, right.length)
  if (length === 0) return 1
  let total = 0
  for (let index = 0; index < length; index += 1) {
    total += Math.abs((left[index] ?? 0) - (right[index] ?? 0))
  }
  return total / (length * 255)
}

export type IconSample = { championId: string; name: string; sample: number[] }

export function bestIconMatch(
  sample: number[],
  library: IconSample[],
): { championId: string; name: string; confidence: number; gap: number } | null {
  if (library.length === 0) return null
  let best = library[0]
  let bestDistance = colorDistance(sample, best.sample)
  let second = 1
  for (let index = 1; index < library.length; index += 1) {
    const distance = colorDistance(sample, library[index].sample)
    if (distance < bestDistance) {
      second = bestDistance
      best = library[index]
      bestDistance = distance
    } else if (distance < second) {
      second = distance
    }
  }
  return {
    championId: best.championId,
    name: best.name,
    confidence: 1 - bestDistance,
    gap: second - bestDistance,
  }
}

export function slotBox(slot: number, dx: number, dy: number): Box {
  const base = SHOP_SLOTS[slot] ?? SHOP_SLOTS[0]
  return {
    x: clamp(base.x + dx, 0, 0.92),
    y: clamp(base.y + dy, 0, 0.92),
    w: base.w,
    h: base.h,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
