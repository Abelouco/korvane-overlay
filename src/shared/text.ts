const APOSTROPHE: Record<string, string> = {
  kaisa: "Kai'Sa",
  ksante: "K'Sante",
  reksai: "Rek'Sai",
  kogmaw: "Kog'Maw",
  chogath: "Cho'Gath",
  velkoz: "Vel'Koz",
  belveth: "Bel'Veth",
  khazix: "Kha'Zix",
}

export function unitKey(raw: string): string {
  let value = raw.toLowerCase().trim()
  value = value.replace(/_indie$/, '')
  value = value.replace(/_\d+$/, '')
  value = value.replace(/^da_/, '')
  value = value.replace(/^tft_item_/, '')
  value = value.replace(/^tft\d+_/, '')
  value = value.replace(/^tft_/, '')
  value = value.replace(/\d+$/, '')
  value = value.replace(/[^a-z]/g, '')
  return value
}

export function itemExactKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^da_/, '')
    .replace(/^tft_item_/, '')
    .replace(/^component_/, '')
    .replace(/[^a-z0-9]/g, '')
}

export function itemKey(raw: string): string {
  return itemExactKey(raw).replace(/radiant$/, '')
}

export function traitKey(raw: string): string {
  return unitKey(raw.replace(/_\d+$/, ''))
}

export function prettyToken(raw: string): string {
  const key = unitKey(raw)
  if (APOSTROPHE[key]) return APOSTROPHE[key]
  const stripped = raw
    .replace(/^DA_/, '')
    .replace(/^TFT\d+_/, '')
    .replace(/^TFT_Item_/, '')
    .replace(/_Indie$/, '')
    .replace(/_\d+$/, '')
    .replace(/\d+$/, '')
    .replace(/_/g, ' ')
  const spaced = stripped
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim()
  return spaced || raw
}

export function parseRiotId(input: string): { gameName: string; tagLine: string } | null {
  const trimmed = input.trim()
  const hash = trimmed.lastIndexOf('#')
  if (hash <= 0) return null
  const gameName = trimmed.slice(0, hash).trim()
  const tagLine = trimmed.slice(hash + 1).trim()
  if (!gameName || gameName.length > 16) return null
  if (!/^[A-Za-z0-9]{2,5}$/.test(tagLine)) return null
  return { gameName, tagLine }
}

const SUB_PATTERNS = [
  /"name"\s*:\s*"sub"[\s\S]{0,240}?"value"\s*:\s*"([^"]+)"/i,
  /name:\s*["']?sub["']?[\s\S]{0,200}?value:\s*["']([^"'\n]+)["']/i,
]

export function extractSub(text: string): string | null {
  for (const pattern of SUB_PATTERNS) {
    const value = text.match(pattern)?.[1]?.trim()
    if (value && /^[A-Za-z0-9_-]{16,128}$/.test(value)) return value
  }
  return null
}

export function formatPlace(value: number): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatGames(value: number): string {
  return value.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
}
