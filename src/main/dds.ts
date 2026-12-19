// Leitura de texturas DDS (BC1, BC7 e RGBA8, com texture arrays) dos assets do PathOfBuilding-PoE2.
// Tabelas BC7: bcdec (Unlicense) e referência de modos da Microsoft.

export type DdsImage = {
  width: number
  height: number
  layers: number
  format: 'BC1' | 'BC7' | 'RGBA'
  data: Uint8Array
  offset: number
}

function stride(img: DdsImage): number {
  let { width, height } = img
  const view = new DataView(img.data.buffer, img.data.byteOffset, img.data.byteLength)
  const count = Math.max(1, view.getUint32(28, true))
  if (count > 32 - Math.clz32(Math.max(width, height))) throw new Error('Invalid DDS mip count')
  let size = 0
  for (let i = 0; i < count; i++) {
    size += img.format === 'RGBA'
      ? width * height * 4
      : Math.ceil(width / 4) * Math.ceil(height / 4) * (img.format === 'BC1' ? 8 : 16)
    width = Math.max(1, width >>> 1)
    height = Math.max(1, height >>> 1)
  }
  return size
}

export function parseDds(buf: Uint8Array): DdsImage {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const u32 = (at: number) => view.getUint32(at, true)
  if (buf.length < 128 || u32(0) !== 0x20534444 || u32(4) !== 124) throw new Error('Invalid DDS header')
  const height = u32(12)
  const width = u32(16)
  const fourCC = u32(84)
  let layers = 1
  let offset = 128
  let format: DdsImage['format']
  if (fourCC === 0x31545844) format = 'BC1'
  else if (fourCC === 0x30315844) {
    if (buf.length < 148) throw new Error('Truncated DX10 header')
    offset = 148
    layers = Math.max(1, u32(140))
    const dxgi = u32(128)
    if (dxgi >= 70 && dxgi <= 72) format = 'BC1'
    else if (dxgi >= 97 && dxgi <= 99) format = 'BC7'
    else if (dxgi === 28 || dxgi === 29) format = 'RGBA'
    else throw new Error(`Unsupported DXGI format ${dxgi}`)
  } else throw new Error('Unsupported DDS FourCC')
  if (!width || !height) throw new Error('Invalid DDS dimensions')
  const img: DdsImage = { width, height, layers, format, data: buf, offset }
  if (offset + layers * stride(img) > buf.length) throw new Error('Truncated DDS data')
  return img
}

const partitions2 = [
  0xcccc, 0x8888, 0xeeee, 0xecc8, 0xc880, 0xfeec, 0xfec8, 0xec80,
  0xc800, 0xffec, 0xfe80, 0xe800, 0xffe8, 0xff00, 0xfff0, 0xf000,
  0xf710, 0x008e, 0x7100, 0x08ce, 0x008c, 0x7310, 0x3100, 0x8cce,
  0x088c, 0x3110, 0x6666, 0x366c, 0x17e8, 0x0ff0, 0x718e, 0x399c,
  0xaaaa, 0xf0f0, 0x5a5a, 0x33cc, 0x3c3c, 0x55aa, 0x9696, 0xa55a,
  0x73ce, 0x13c8, 0x324c, 0x3bdc, 0x6996, 0xc33c, 0x9966, 0x0660,
  0x0272, 0x04e4, 0x4e40, 0x2720, 0xc936, 0x936c, 0x39c6, 0x639c,
  0x9336, 0x9cc6, 0x817e, 0xe718, 0xccf0, 0x0fcc, 0x7744, 0xee22,
]

const anchors2 = [
  15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15,
  15, 2, 8, 2, 2, 8, 8, 15, 2, 8, 2, 2, 8, 8, 2, 2,
  15, 15, 6, 8, 2, 8, 15, 15, 2, 8, 2, 2, 2, 15, 15, 6,
  6, 2, 6, 8, 15, 15, 2, 2, 15, 15, 15, 15, 15, 2, 2, 15,
]

const partitions3 = [
  0xaa685050, 0x6a5a5040, 0x5a5a4200, 0x5450a0a8, 0xa5a50000, 0xa0a05050, 0x5555a0a0, 0x5a5a5050,
  0xaa550000, 0xaa555500, 0xaaaa5500, 0x90909090, 0x94949494, 0xa4a4a4a4, 0xa9a59450, 0x2a0a4250,
  0xa5945040, 0x0a425054, 0xa5a5a500, 0x55a0a0a0, 0xa8a85454, 0x6a6a4040, 0xa4a45000, 0x1a1a0500,
  0x0050a4a4, 0xaaa59090, 0x14696914, 0x69691400, 0xa08585a0, 0xaa821414, 0x50a4a450, 0x6a5a0200,
  0xa9a58000, 0x5090a0a8, 0xa8a09050, 0x24242424, 0x00aa5500, 0x24924924, 0x24499224, 0x50a50a50,
  0x500aa550, 0xaaaa4444, 0x66660000, 0xa5a0a5a0, 0x50a050a0, 0x69286928, 0x44aaaa44, 0x66666600,
  0xaa444444, 0x54a854a8, 0x95809580, 0x96969600, 0xa85454a8, 0x80959580, 0xaa141414, 0x96960000,
  0xaaaa1414, 0xa05050a0, 0xa0a5a5a0, 0x96000000, 0x40804080, 0xa9a8a9a8, 0xaaaaaa44, 0x2a4a5254,
]

// Nibble baixo = âncora do subconjunto 1; nibble alto = do subconjunto 2.
const anchors3 = [
  0xf3, 0x83, 0x8f, 0x3f, 0xf8, 0xf3, 0x3f, 0x8f, 0xf8, 0xf8, 0xf6, 0xf6, 0xf6, 0xf5, 0xf3, 0x83,
  0xf3, 0x83, 0xf8, 0x3f, 0xf3, 0x83, 0xf6, 0x8a, 0x35, 0xf8, 0x68, 0xa6, 0xf8, 0xf5, 0xaf, 0x8f,
  0xf8, 0x3f, 0xf3, 0xa5, 0xa6, 0x8a, 0x98, 0xaf, 0x6f, 0xf3, 0x8f, 0xf5, 0x3f, 0x6f, 0x6f, 0x8f,
  0xf3, 0x3f, 0xf5, 0xf5, 0xf5, 0xf8, 0xf5, 0xfa, 0xf5, 0xfa, 0xf8, 0xfd, 0x3f, 0xfc, 0xf3, 0x83,
]

const weights = [
  [], [],
  [0, 21, 43, 64],
  [0, 9, 18, 27, 37, 46, 55, 64],
  [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64],
]

// Subconjuntos, bits de partição, bits RGB, bits alfa, p-bits, bits de índice primário e secundário.
const modes = [
  [3, 4, 4, 0, 2, 3, 0],
  [2, 6, 6, 0, 1, 3, 0],
  [3, 6, 5, 0, 0, 2, 0],
  [2, 6, 7, 0, 2, 2, 0],
  [1, 0, 5, 6, 0, 2, 3],
  [1, 0, 7, 8, 0, 2, 2],
  [1, 0, 7, 7, 2, 4, 0],
  [2, 6, 5, 5, 2, 2, 0],
]

function expand(value: number, bits: number): number {
  const top = value << (8 - bits)
  return (top | (top >>> bits)) & 255
}

function bc7(src: Uint8Array, at: number, out: Uint8Array, ep: Uint8Array): void {
  let pos = 0
  function read(n: number): number {
    if (!n) return 0
    const i = at + (pos >>> 3)
    const shift = pos & 7
    pos += n
    return ((src[i] | (src[i + 1] << 8)) >>> shift) & ((1 << n) - 1)
  }
  let mode = 0
  while (mode < 8 && !read(1)) mode++
  if (mode === 8) {
    out.fill(0)
    return
  }
  const [sets, pb, rgb, alpha, p, ib, jb] = modes[mode]
  const part = read(pb)
  const rot = jb ? read(2) : 0
  const swap = mode === 4 && read(1) === 1
  const mask = sets === 3 ? partitions3[part] : sets === 2 ? partitions2[part] : 0
  const anchors = sets === 3 ? anchors3[part] : sets === 2 ? anchors2[part] : 0
  const end = sets * 8
  for (let c = 0; c < 4; c++) for (let i = c; i < end; i += 4) ep[i] = read(c === 3 ? alpha : rgb)
  let bit = 0
  for (let i = 0; i < end; i += 4) {
    if (p && (p === 2 || !(i & 4))) bit = read(1)
    for (let c = 0; c < 4; c++) {
      const n = c === 3 ? alpha : rgb
      const v = ep[i + c]
      ep[i + c] = !n ? 255 : p ? expand(2 * v + bit, n + 1) : expand(v, n)
    }
  }
  let second = pos + 16 * ib - sets
  for (let t = 0; t < 16; t++) {
    const set = (mask >>> (t * (sets - 1))) & (sets === 3 ? 3 : 1)
    const anchor = set === 0 ? 0 : set === 1 ? (sets === 2 ? anchors : anchors & 15) : anchors >>> 4
    const first = weights[ib][read(t === anchor ? ib - 1 : ib)]
    let other = first
    if (jb) {
      const saved = pos
      pos = second
      other = weights[jb][read(t ? jb : jb - 1)]
      second = pos
      pos = saved
    }
    for (let c = 0; c < 4; c++) {
      const w = (c === 3) !== swap ? other : first
      const i = set * 8 + c
      const dst = rot && c === 3 ? rot - 1 : c === rot - 1 ? 3 : c
      out[t * 4 + dst] = (ep[i] * (64 - w) + ep[i + 4] * w + 32) >>> 6
    }
  }
}

function bc1(src: Uint8Array, at: number, out: Uint8Array, ep: Uint8Array): void {
  const a = src[at] | (src[at + 1] << 8)
  const b = src[at + 2] | (src[at + 3] << 8)
  for (let c = 0; c < 3; c++) {
    const shift = c === 0 ? 11 : c === 1 ? 5 : 0
    const bits = c === 1 ? 6 : 5
    const mask = (1 << bits) - 1
    const x = expand((a >>> shift) & mask, bits)
    const y = expand((b >>> shift) & mask, bits)
    ep[c] = x
    ep[c + 4] = y
    ep[c + 8] = a > b ? (2 * x + y) / 3 : (x + y) / 2
    ep[c + 12] = a > b ? (x + 2 * y) / 3 : 0
  }
  ep[3] = ep[7] = ep[11] = 255
  ep[15] = a > b ? 255 : 0
  for (let t = 0; t < 16; t++) {
    const i = ((src[at + 4 + (t >>> 2)] >>> (2 * (t & 3))) & 3) * 4
    for (let c = 0; c < 4; c++) out[4 * t + c] = ep[i + c]
  }
}

export function decodeLayer(
  img: DdsImage,
  layer: number,
  rect?: { x: number; y: number; w: number; h: number },
): { width: number; height: number; rgba: Uint8Array } {
  if (!Number.isInteger(layer) || layer < 0 || layer >= img.layers) throw new RangeError('Invalid DDS layer')
  const { width, height, data, format } = img
  const { x, y, w, h } = rect ?? { x: 0, y: 0, w: width, h: height }
  if (![x, y, w, h].every(Number.isSafeInteger) || x < 0 || y < 0 || w < 0 || h < 0 || x + w > width || y + h > height) {
    throw new RangeError('Invalid DDS rectangle')
  }
  const base = img.offset + layer * stride(img)
  const rgba = new Uint8Array(w * h * 4)
  const result = { width: w, height: h, rgba }
  if (!w || !h) return result
  if (format === 'RGBA') {
    for (let row = 0; row < h; row++) {
      const start = base + ((y + row) * width + x) * 4
      rgba.set(data.subarray(start, start + w * 4), row * w * 4)
    }
    return result
  }
  const block = new Uint8Array(64)
  const ep = new Uint8Array(24)
  const cols = Math.ceil(width / 4)
  const bytes = format === 'BC1' ? 8 : 16
  const decode = format === 'BC1' ? bc1 : bc7
  for (let by = y - (y % 4); by < y + h; by += 4) {
    for (let bx = x - (x % 4); bx < x + w; bx += 4) {
      decode(data, base + ((by / 4) * cols + bx / 4) * bytes, block, ep)
      const left = Math.max(x, bx)
      const right = Math.min(x + w, bx + 4)
      const bottom = Math.min(y + h, by + 4)
      for (let row = Math.max(y, by); row < bottom; row++) {
        const start = ((row - by) * 4 + left - bx) * 4
        rgba.set(block.subarray(start, start + (right - left) * 4), ((row - y) * w + left - x) * 4)
      }
    }
  }
  return result
}
