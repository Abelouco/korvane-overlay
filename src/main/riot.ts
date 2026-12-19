import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { extractIdToken, parseChatSession, parseLockfile, parseRiotIdToken, type RiotAccount } from '../shared/riot'
import { localJson, LocalStatusError } from './localApi'
import { scanDesktop } from './winScan'

export type RiotRead = { kind: 'out' } | { kind: 'unknown' } | { kind: 'in'; account: RiotAccount }

export async function readRiotAccount(): Promise<RiotRead> {
  const live = await readLiveSession()
  if (live.kind === 'in') return live
  if (!(await riotClientRunning())) return live
  const saved = await readSavedAccount()
  if (saved) return { kind: 'in', account: saved }
  return live
}

async function readLiveSession(): Promise<RiotRead> {
  const local = process.env.LOCALAPPDATA
  if (!local) return { kind: 'out' }
  let text: string
  try {
    text = await readFile(join(local, 'Riot Games', 'Riot Client', 'Config', 'lockfile'), 'utf8')
  } catch {
    return { kind: 'out' }
  }
  const lock = parseLockfile(text)
  if (!lock) return { kind: 'out' }
  try {
    const body = await localJson(lock.port, lock.password, '/chat/v1/session', 4000)
    const account = parseChatSession(body)
    return account ? { kind: 'in', account } : { kind: 'out' }
  } catch (error) {
    if (error instanceof LocalStatusError && error.status >= 400 && error.status < 500) return { kind: 'out' }
    return { kind: 'unknown' }
  }
}

async function readSavedAccount(): Promise<RiotAccount | null> {
  const local = process.env.LOCALAPPDATA
  if (!local) return null
  try {
    const text = await readFile(join(local, 'Riot Games', 'Riot Client', 'Data', 'RiotGamesPrivateSettings.yaml'), 'utf8')
    const token = extractIdToken(text)
    return token ? parseRiotIdToken(token) : null
  } catch {
    return null
  }
}

async function riotClientRunning(): Promise<boolean> {
  try {
    const text = (await scanDesktop()).toLowerCase()
    return text.includes('riotclientservices.exe') || text.includes('riotclientux.exe')
  } catch {
    return false
  }
}
