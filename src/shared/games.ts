export type GameId = 'tft' | 'poe2'

export type GameDefinition = {
  id: GameId
  name: string
  available: boolean
  processName: string
  pathIncludes?: string
}

export type RunningImage = {
  image: string
  path: string
  title: string
  hwnd: number
}

export const POE2_IMAGE = 'PathOfExileSteam.exe'

const TFT_IMAGE = 'league of legends.exe'
const PATH_STUBS = new Set(['pathofexile_x64.exe', 'pathofexile_x64steam.exe'])

export const GAMES: GameDefinition[] = [
  {
    id: 'tft',
    name: 'Teamfight Tactics',
    available: true,
    processName: TFT_IMAGE,
  },
  {
    id: 'poe2',
    name: 'Path of Exile 2',
    available: true,
    processName: POE2_IMAGE.toLowerCase(),
    pathIncludes: 'path of exile 2',
  },
]

export function parsePresenceScan(stdout: string): RunningImage[] {
  const rows: RunningImage[] = []
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue
    const parts = line.split('\t')
    if (parts.length < 5) continue
    const hwnd = Number(parts[1])
    rows.push({
      hwnd: Number.isFinite(hwnd) ? hwnd : 0,
      image: normalizeImage(parts[2]),
      title: cleanField(parts[3]),
      path: cleanField(parts.slice(4).join('\t')),
    })
  }
  return rows
}

export function matchGame(rows: RunningImage[]): GameId | null {
  const ready = rows.map(normalizeRow)
  if (ready.some((row) => row.image === TFT_IMAGE)) return 'tft'
  if (ready.some(isPoe2)) return 'poe2'
  return null
}

export function poeWindowHandle(rows: RunningImage[]): number {
  const open = rows.map(normalizeRow).filter((row) => isPoe2(row) && row.hwnd)
  const exact = open.find((row) => normTitle(row.title) === 'path of exile 2')
  return (exact ?? open[0])?.hwnd ?? 0
}

export function windowHandleFromSource(id: string): number {
  const parts = id.split(':')
  if (parts[0] !== 'window' || parts.length < 2) return 0
  const raw = parts[1]
  const value = raw.startsWith('0x') || raw.startsWith('0X') ? Number.parseInt(raw, 16) : Number(raw)
  return Number.isFinite(value) ? value : 0
}

export function sameWindowHandle(left: number, right: number): boolean {
  if (!left || !right) return false
  if (left === right) return true
  return (left | 0) === (right | 0)
}

function isPoe2(row: RunningImage): boolean {
  if (isOurApp(row)) return false
  if (isPoe2Title(row.title) && (row.image.includes('exile') || isPoe2Path(row.path) || row.image === '')) return true
  if (PATH_STUBS.has(row.image) || !row.image.includes('exile')) return false
  return isPoe2Path(row.path)
}

function isPoe2Title(title: string): boolean {
  const text = normTitle(title)
  if (text === 'path of exile 2') return true
  return /^path of exile 2([^a-z0-9].*)?$/.test(text)
}

function isPoe2Path(path: string): boolean {
  return path.toLowerCase().replace(/\//g, '\\').includes('path of exile 2')
}

function isOurApp(row: RunningImage): boolean {
  return row.image.includes('korvane') || row.image.includes('electron') || normTitle(row.title).includes('korvane')
}

function normalizeRow(row: RunningImage): RunningImage {
  return { ...row, image: normalizeImage(row.image) }
}

function normalizeImage(image: string): string {
  const name = cleanField(image).toLowerCase()
  if (!name) return ''
  return name.endsWith('.exe') ? name : `${name}.exe`
}

function cleanField(value: string): string {
  return value.replace(/\0/g, '').trim()
}

function normTitle(title: string): string {
  return title.replace(/\s+/g, ' ').trim().toLowerCase()
}
