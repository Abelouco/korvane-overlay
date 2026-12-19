import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { leagueClientExe, leagueDirFromYaml, parseLockfile } from '../shared/riot'
import { profileIconId } from '../shared/tft'
import { localJson, LocalStatusError } from './localApi'

export type LeagueTft =
  | { ok: false; reason: 'closed' | 'failed' }
  | { ok: true; iconId: number | null; ranked: unknown; matches: unknown; complete?: boolean }

export async function fetchLeagueTft(puuid: string): Promise<LeagueTft> {
  const lock = await readLeagueLock()
  if (!lock) return { ok: false, reason: 'closed' }
  const encoded = encodeURIComponent(puuid)
  try {
    const [ranked, matches, summoner] = await Promise.all([
      optionalJson(lock, `/lol-ranked/v1/ranked-stats/${encoded}`),
      optionalJson(lock, `/lol-match-history/v1/products/tft/${encoded}/matches?begin=0&count=20`),
      optionalJson(lock, '/lol-summoner/v1/current-summoner'),
    ])
    return {
      ok: true,
      iconId: profileIconId(summoner, puuid),
      ranked,
      matches,
    }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}

async function optionalJson(lock: { port: number; password: string }, path: string): Promise<unknown> {
  try {
    return await localJson(lock.port, lock.password, path, 12000)
  } catch (error) {
    if (error instanceof LocalStatusError && error.status === 404) return null
    throw error
  }
}

async function readLeagueLock(): Promise<{ port: number; password: string } | null> {
  for (const file of await lockCandidates()) {
    try {
      const parsed = parseLockfile(await readFile(file, 'utf8'))
      if (parsed) return parsed
    } catch {
      // O cliente não está nesse caminho.
    }
  }
  return null
}

async function lockCandidates(): Promise<string[]> {
  const dirs = new Set<string>(['C:\\Riot Games\\League of Legends', 'D:\\Riot Games\\League of Legends'])
  const programData = process.env.PROGRAMDATA
  if (programData) {
    try {
      const exe = leagueClientExe(await readFile(join(programData, 'Riot Games', 'RiotClientInstalls.json'), 'utf8'))
      if (exe) dirs.add(dirname(exe))
    } catch {
      // Instalação fora do registro padrão do Riot Client.
    }
    try {
      const dir = leagueDirFromYaml(
        await readFile(
          join(programData, 'Riot Games', 'Metadata', 'league_of_legends.live', 'league_of_legends.live.product_settings.yaml'),
          'utf8',
        ),
      )
      if (dir) dirs.add(/\.exe$/i.test(dir) ? dirname(dir) : dir)
    } catch {
      // Sem o arquivo de instalação do League.
    }
  }
  return [...dirs].map((dir) => join(dir, 'lockfile'))
}
