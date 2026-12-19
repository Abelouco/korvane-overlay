import { t } from '../shared/i18n'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { componentsFrom, hydrateComps, parseClusters } from '../shared/meta'
import type { Catalog } from '../shared/meta'
import type { Champion, ItemInfo, MetaSnapshot } from '../shared/types'
import { app } from 'electron'

const META_URL = 'https://api-hc.metatft.com/tft-comps-api/comps_data?patch=current'
const DDRAGON = 'https://ddragon.leagueoflegends.com'
const MAX_AGE = 20 * 60 * 1000

export function cacheFile(): string {
  return join(app.getPath('userData'), 'cache', 'meta.json')
}

export async function readMetaCache(): Promise<MetaSnapshot | null> {
  try {
    const parsed = JSON.parse(await readFile(cacheFile(), 'utf8')) as MetaSnapshot
    if (!parsed || !Array.isArray(parsed.comps) || parsed.comps.length === 0) return null
    return parsed
  } catch {
    return null
  }
}

export function cacheIsFresh(snapshot: MetaSnapshot | null): boolean {
  if (!snapshot || Date.now() - snapshot.fetchedAt >= MAX_AGE) return false
  if (!snapshot.items?.length) return false
  if (snapshot.comps.some((comp) => !comp.levelCue)) return false
  return !snapshot.champions.some((champion) => champion.icon.includes('_Splash.'))
}

export async function fetchMeta(): Promise<MetaSnapshot> {
  const versions = await getJson<string[]>(`${DDRAGON}/api/versions.json`)
  const version = versions[0]
  if (!version) throw new Error(t('Não encontrei a versão atual dos dados do TFT.'))
  const [champions, traits, items, meta] = await Promise.all([
    getJson<DdragonList>(`${DDRAGON}/cdn/${version}/data/pt_BR/tft-champion.json`),
    getJson<DdragonList>(`${DDRAGON}/cdn/${version}/data/pt_BR/tft-trait.json`),
    getJson<DdragonList>(`${DDRAGON}/cdn/${version}/data/pt_BR/tft-item.json`),
    getJson<unknown>(META_URL),
  ])
  const catalog = toCatalog(version, champions, traits, items)
  const parsed = parseClusters(meta)
  const comps = hydrateComps(parsed.drafts, catalog)
  if (comps.length === 0) throw new Error('O meta público veio sem composições utilizáveis.')
  const snapshot: MetaSnapshot = {
    setLabel: parsed.setId.replace('TFTSet', 'Set '),
    patchVersion: version,
    updatedAt: parsed.updatedAt || Date.now(),
    fetchedAt: Date.now(),
    sourceName: 'MetaTFT',
    sourceUrl: 'https://www.metatft.com/comps',
    comps,
    champions: catalog.champions,
    components: catalog.components,
    items: catalog.items,
  }
  await writeCache(snapshot)
  return snapshot
}

async function writeCache(snapshot: MetaSnapshot): Promise<void> {
  const file = cacheFile()
  await mkdir(join(file, '..'), { recursive: true })
  await writeFile(file, JSON.stringify(snapshot), 'utf8')
}

function toCatalog(version: string, champions: DdragonList, traits: DdragonList, items: DdragonList): Catalog {
  const championList: Champion[] = Object.values(champions.data ?? {})
    .map((entry) => {
      const record = asRecord(entry)
      const image = asRecord(record.image)
      const cost = numberValue(record.cost)
      const file = textValue(image.icon) || textValue(image.full)
      return {
        id: String(record.id ?? ''),
        name: String(record.name ?? ''),
        cost,
        icon: file ? `${DDRAGON}/cdn/${version}/img/tft-champion/${file}` : '',
      }
    })
    .filter((champion) => champion.id && champion.name && champion.cost > 0)
    .sort((left, right) => left.cost - right.cost || left.name.localeCompare(right.name, 'pt-BR'))

  const itemList: ItemInfo[] = Object.values(items.data ?? {}).map((entry) => {
    const record = asRecord(entry)
    const image = asRecord(record.image)
    return {
      id: String(record.id ?? ''),
      name: String(record.name ?? ''),
      icon: image.full ? `${DDRAGON}/cdn/${version}/img/tft-item/${String(image.full)}` : '',
    }
  })

  return {
    patchVersion: version,
    champions: championList,
    items: itemList,
    traits: Object.values(traits.data ?? {}).map((entry) => {
      const record = asRecord(entry)
      return { id: String(record.id ?? ''), name: String(record.name ?? '') }
    }),
    components: componentsFrom(itemList),
  }
}

type DdragonList = { data?: Record<string, unknown> }

async function getJson<T>(url: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'KorvaneOverlay/0.1' },
      signal: AbortSignal.timeout(25000),
    })
  } catch {
    throw new Error(t('Sem conexão para atualizar o meta.'))
  }
  if (!response.ok) throw new Error(t('Não foi possível atualizar o meta ({status}).', { status: response.status }))
  return (await response.json()) as T
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}
