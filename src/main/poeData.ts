import { app } from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { reduceGems, type PoeGem } from '../shared/poe'
import { aliasesFor } from '../shared/poeNames'

const SOURCE = 'https://repoe-fork.github.io/poe2/skill_gems.min.json'
const FRESH_MS = 12 * 60 * 60 * 1000
const RETRY_MS = 60 * 1000

export type PoeLibrary = {
  fetchedAt: number
  gems: PoeGem[]
}

type CacheFile = {
  fetchedAt: number
  gems: PoeGem[]
}

let current: PoeLibrary | null = null
let loaded = false
let retryAt = 0
let flight: Promise<void> | null = null

export function peekPoeLibrary(): PoeLibrary | null {
  return current
}

export function poeLibraryReady(library: PoeLibrary | null): boolean {
  return Boolean(library && library.gems.length >= 50)
}

export function primePoeLibrary(): void {
  if (flight || Date.now() < retryAt) return
  if (current && Date.now() - current.fetchedAt < FRESH_MS) return
  flight = refresh().finally(() => {
    flight = null
  })
}

async function refresh(): Promise<void> {
  if (!loaded) {
    loaded = true
    current = await readCache()
    if (current && Date.now() - current.fetchedAt < FRESH_MS) return
  }
  retryAt = Date.now() + RETRY_MS
  try {
    const response = await fetch(SOURCE, {
      headers: { 'user-agent': 'KorvaneOverlay/0.4' },
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) return
    const gems = reduceGems(await response.json())
    if (gems.length < 50) return
    current = { fetchedAt: Date.now(), gems }
    await writeCache(current)
  } catch {
    // A lista em cache, se existir, continua valendo.
  }
}

function cachePath(): string {
  return join(app.getPath('userData'), 'poe-gems.json')
}

async function readCache(): Promise<PoeLibrary | null> {
  try {
    const parsed = JSON.parse(await readFile(cachePath(), 'utf8')) as CacheFile
    if (!Array.isArray(parsed.gems) || parsed.gems.length < 50) return null
    return {
      fetchedAt: typeof parsed.fetchedAt === 'number' ? parsed.fetchedAt : 0,
      gems: parsed.gems.map(normalizeGem),
    }
  } catch {
    return null
  }
}

function normalizeGem(gem: PoeGem): PoeGem {
  return { ...gem, aliases: aliasesFor(gem.name) }
}

async function writeCache(library: PoeLibrary): Promise<void> {
  const file: CacheFile = { fetchedAt: library.fetchedAt, gems: library.gems }
  await mkdir(app.getPath('userData'), { recursive: true })
  await writeFile(cachePath(), JSON.stringify(file))
}
