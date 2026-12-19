export type RiotAccount = {
  gameName: string
  tagLine: string
  puuid: string
  region: string
}

export function parseLockfile(text: string): { port: number; password: string } | null {
  const parts = text.trim().split(':')
  if (parts.length < 5) return null
  const port = Number(parts[2])
  const password = parts[3]?.trim() ?? ''
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !password) return null
  return { port, password }
}

export function parseChatSession(value: unknown): RiotAccount | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (row.loaded === false) return null
  return accountFrom(
    typeof row.game_name === 'string' ? row.game_name : '',
    typeof row.game_tag === 'string' ? row.game_tag : '',
    typeof row.puuid === 'string' ? row.puuid : '',
    typeof row.region === 'string' ? row.region : '',
  )
}

export function extractIdToken(text: string): string | null {
  const match = text.match(/^\s*id_token:\s*"?([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)"?\s*$/m)
  return match?.[1] ?? null
}

export function parseRiotIdToken(token: string, now = Date.now()): RiotAccount | null {
  const payload = token.split('.')[1]
  if (!payload) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as unknown
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object') return null
  const row = parsed as Record<string, unknown>
  const exp = typeof row.exp === 'number' ? row.exp : 0
  if (exp * 1000 < now - 60_000) return null
  const acct = row.acct && typeof row.acct === 'object' ? (row.acct as Record<string, unknown>) : {}
  return accountFrom(
    typeof acct.game_name === 'string' ? acct.game_name : '',
    typeof acct.tag_line === 'string' ? acct.tag_line : '',
    typeof row.sub === 'string' ? row.sub : '',
    platformOf(row.lol),
  )
}

function accountFrom(gameName: string, tagLine: string, puuid: string, region: string): RiotAccount | null {
  const name = gameName.trim()
  const tag = tagLine.trim()
  const id = puuid.trim()
  const shard = region.trim()
  if (!name || name.length > 16 || !/^[A-Za-z0-9_-]{16,128}$/.test(id)) return null
  if (tag && !/^[A-Za-z0-9]{2,5}$/.test(tag)) return null
  return { gameName: name, tagLine: tag, puuid: id, region: shard }
}

function platformOf(value: unknown): string {
  const rows = Array.isArray(value) ? value : [value]
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const cpid = (row as Record<string, unknown>).cpid
    if (typeof cpid === 'string' && /^[A-Za-z0-9]{2,8}$/.test(cpid)) return cpid
  }
  return ''
}

export function leagueClientExe(text: string): string | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    return null
  }
  return findLeagueExe(parsed, 0)
}

export function leagueDirFromYaml(text: string): string | null {
  const match = text.match(/product_install_full_path:\s*"([^"]+)"/)
  const dir = match?.[1]?.trim()
  if (!dir) return null
  return dir
}

function findLeagueExe(value: unknown, depth: number): string | null {
  if (depth > 6 || !value || typeof value !== 'object') return null
  if (Array.isArray(value)) {
    for (const entry of value) {
      if (typeof entry === 'string' && isLeagueClient(entry)) return entry.trim()
      const nested = findLeagueExe(entry, depth + 1)
      if (nested) return nested
    }
    return null
  }
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === 'string' && /league_of_legends/i.test(key) && isLeagueClient(entry)) return entry.trim()
  }
  for (const entry of Object.values(value as Record<string, unknown>)) {
    const nested = findLeagueExe(entry, depth + 1)
    if (nested) return nested
  }
  return null
}

function isLeagueClient(value: string): boolean {
  return /leagueclient\.exe$/i.test(value.trim().replace(/\\/g, '/'))
}
