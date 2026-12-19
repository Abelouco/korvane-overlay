import type { LeagueTft } from './league'
import { assemblePublicProfile, publicProfileUrl } from '../shared/tft'

type PublicAccount = {
  gameName: string
  tagLine: string
  region: string
  puuid: string
}

export async function fetchPublicTft(account: PublicAccount): Promise<LeagueTft> {
  const url = publicProfileUrl(account.region, account.gameName, account.tagLine)
  if (!url) return { ok: false, reason: 'failed' }
  let profile: unknown
  try {
    profile = await getJson(url, 12000)
  } catch {
    return { ok: false, reason: 'failed' }
  }
  const assembled = assemblePublicProfile(profile, account, new Map())
  if (!assembled) return { ok: false, reason: 'failed' }
  return { ok: true, ...assembled, complete: true }
}

async function getJson(url: string, timeout: number): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'KorvaneOverlay/0.1' },
    signal: AbortSignal.timeout(timeout),
  })
  if (!response.ok) throw new Error(String(response.status))
  return await response.json()
}
