import { t } from '../shared/i18n'
import { app } from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PRICE_CATEGORIES, type PoePriceRow, type PoePrices, type PriceCategory } from '../shared/poeGuide'
import { readLeague } from './poeLadder'

// Só as consultas de economia que o poe.ninja documenta em https://poe.ninja/docs/api.
// Nada roda sozinho: cada consulta nasce de um clique e vale 30 minutos no disco.
const BASE = 'https://poe.ninja/poe2/api/economy'
const FRESH_MS = 30 * 60 * 1000
const AGENT = 'KorvaneOverlay/0.4'

type Cached = { league: string; category: PriceCategory; unit: string; readAt: number; rows: PoePriceRow[] }

const memory = new Map<string, Cached>()
const flights = new Map<string, Promise<Cached>>()

export async function readPrices(category: PriceCategory, force = false): Promise<PoePrices> {
  const league = await readLeague()
  if (!league) return failed(category, null, t('Sem internet ou o poe.ninja não respondeu.'))
  const key = `${league}|${category}`
  const now = Date.now()
  const known = memory.get(key) ?? (await fromDisk(league, category))
  if (known && !force && now - known.readAt < FRESH_MS) return ready(known)
  try {
    let flight = flights.get(key)
    if (!flight) {
      flight = download(league, category).finally(() => flights.delete(key))
      flights.set(key, flight)
    }
    const fresh = await flight
    memory.set(key, fresh)
    void toDisk(fresh)
    return ready(fresh)
  } catch {
    if (known) return { ...ready(known), error: t('Preços da última consulta. O poe.ninja não respondeu agora.') }
    return failed(category, league, t('O poe.ninja não respondeu. Tente de novo em alguns minutos.'))
  }
}

async function download(league: string, category: PriceCategory): Promise<Cached> {
  const kind = PRICE_CATEGORIES.find((entry) => entry.id === category)?.source ?? 'exchange'
  const path = kind === 'item' ? 'stash/current/item/overview' : 'exchange/current/overview'
  const url = `${BASE}/${path}?league=${encodeURIComponent(league)}&type=${category}`
  const response = await fetch(url, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`poe.ninja ${response.status}`)
  const body = (await response.json()) as unknown
  const parsed = kind === 'item' ? itemRows(body) : exchangeRows(body)
  if (parsed.rows.length === 0) throw new Error('poe.ninja sem linhas')
  return { league, category, readAt: Date.now(), ...parsed }
}

type Json = Record<string, unknown>

function record(value: unknown): Json {
  return value && typeof value === 'object' ? (value as Json) : {}
}

function list(value: unknown): Json[] {
  return Array.isArray(value) ? value.map(record) : []
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function amount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function coreOf(body: unknown): { unit: string; exalted: number; names: Map<string, Json> } {
  const core = record(record(body).core)
  const names = new Map<string, Json>()
  for (const item of [...list(core.items), ...list(record(body).items)]) names.set(text(item.id), item)
  const unit = text(names.get(text(core.primary))?.name) || text(core.primary) || 'Divine Orb'
  return { unit, exalted: amount(record(core.rates).exalted), names }
}

function exchangeRows(body: unknown): { unit: string; rows: PoePriceRow[] } {
  const { unit, exalted, names } = coreOf(body)
  const rows = list(record(body).lines)
    .map((line) => {
      const meta = names.get(text(line.id)) ?? {}
      const value = amount(line.primaryValue)
      return { name: text(meta.name) || text(line.id), icon: text(meta.image), value, detail: inExalted(value, exalted) }
    })
    .filter((row) => row.name && row.value > 0)
  return { unit, rows: rows.sort((a, b) => b.value - a.value) }
}

function itemRows(body: unknown): { unit: string; rows: PoePriceRow[] } {
  const { unit, exalted } = coreOf(body)
  const rows = list(record(body).lines)
    .map((line) => {
      const value = amount(line.primaryValue)
      const base = text(line.baseType)
      const notes = [base, line.corrupted === true ? 'corrompido' : '', text(line.variant), inExalted(value, exalted)].filter(Boolean)
      return { name: text(line.name), icon: text(line.icon), value, detail: notes.join(' · ') }
    })
    .filter((row) => row.name && row.value > 0)
  return { unit, rows: rows.sort((a, b) => b.value - a.value) }
}

function inExalted(value: number, rate: number): string {
  if (!rate || value >= 1) return ''
  const ex = value * rate
  return `≈ ${ex >= 10 ? Math.round(ex) : Math.round(ex * 10) / 10} ex`
}

function ready(data: Cached): PoePrices {
  return { ...data, busy: false, error: null }
}

function failed(category: PriceCategory, league: string | null, error: string): PoePrices {
  return { league, category, unit: '', readAt: 0, rows: [], busy: false, error }
}

function fileOf(league: string, category: PriceCategory): string {
  const safe = league.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
  return join(app.getPath('userData'), 'poe-prices', `${safe}-${category}.json`)
}

async function fromDisk(league: string, category: PriceCategory): Promise<Cached | null> {
  try {
    const data = JSON.parse(await readFile(fileOf(league, category), 'utf8')) as Cached
    if (data.league !== league || data.category !== category || !Array.isArray(data.rows)) return null
    memory.set(`${league}|${category}`, data)
    return data
  } catch {
    return null
  }
}

async function toDisk(data: Cached): Promise<void> {
  try {
    const file = fileOf(data.league, data.category)
    await mkdir(join(file, '..'), { recursive: true })
    await writeFile(file, JSON.stringify(data))
  } catch {
    // Sem disco, a consulta vale só nesta sessão.
  }
}
