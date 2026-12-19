import { app } from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { nodesFromLua, passiveIcon, type PassiveNode } from '../shared/passiveLua'

const SOURCE = 'https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/dev/src/TreeData/1_0/tree.lua'
const FRESH_MS = 12 * 60 * 60 * 1000
const RETRY_MS = 60 * 1000

type CacheFile = {
  fetchedAt: number
  nodes: PassiveNode[]
}

let current: PassiveNode[] | null = null
let fetchedAt = 0
let loaded = false
let retryAt = 0
let flight: Promise<void> | null = null

export function peekPassives(): PassiveNode[] {
  return current ?? []
}

export function primePassives(): void {
  if (flight || Date.now() < retryAt) return
  if (current && Date.now() - fetchedAt < FRESH_MS) return
  flight = refresh().finally(() => {
    flight = null
  })
}

async function refresh(): Promise<void> {
  if (!loaded) {
    loaded = true
    const cached = await readCache()
    if (cached) {
      current = cached.nodes
      fetchedAt = cached.nodes.every((node) => node.group !== undefined && node.orbit !== undefined && node.gx !== undefined && node.gy !== undefined && Array.isArray(node.linkRadius) && typeof node.decor === 'boolean')
        ? cached.fetchedAt
        : 0
      if (Date.now() - fetchedAt < FRESH_MS) return
    }
  }
  retryAt = Date.now() + RETRY_MS
  try {
    const response = await fetch(SOURCE, {
      headers: { 'user-agent': 'KorvaneOverlay/0.4' },
      signal: AbortSignal.timeout(25000),
    })
    if (!response.ok) {
      console.warn('[passives] download', response.status)
      return
    }
    const nodes = nodesFromLua(await response.text())
    if (nodes.length < 500) return
    current = nodes
    fetchedAt = Date.now()
    await writeCache({ fetchedAt, nodes })
  } catch (error) {
    // A árvore em cache, se existir, continua valendo.
    console.warn('[passives]', error)
  }
}

function cachePath(): string {
  return join(app.getPath('userData'), 'poe-passives.json')
}

async function readCache(): Promise<CacheFile | null> {
  try {
    const parsed = JSON.parse(await readFile(cachePath(), 'utf8')) as CacheFile
    if (!Array.isArray(parsed.nodes) || parsed.nodes.length < 500) return null
    // O cache antigo não tem o código usado pelos arquivos .build.
    if (!parsed.nodes.some((node) => node.key)) return null
    return { fetchedAt: typeof parsed.fetchedAt === 'number' ? parsed.fetchedAt : 0, nodes: parsed.nodes.map((node) => ({ ...node, icon: passiveIcon(node.icon ?? '') })) }
  } catch {
    return null
  }
}

async function writeCache(file: CacheFile): Promise<void> {
  await mkdir(app.getPath('userData'), { recursive: true })
  await writeFile(cachePath(), JSON.stringify(file))
}
