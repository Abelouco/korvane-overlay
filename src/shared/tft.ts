import { t } from './i18n'
import type { MetaSnapshot } from './types'
import { itemExactKey, itemKey, prettyToken, unitKey } from './text'

export type TftAccount = {
  gameName: string
  tagLine: string
  region: string
}

export type TftItem = {
  name: string
  icon: string
}

export type TftUnit = {
  name: string
  icon: string
  cost: number
  stars: number
  items: TftItem[]
}

export type TftQueue = 'ranked' | 'normal' | 'other'

export type TftMatch = {
  id: string
  queue: TftQueue
  queueLabel: string
  placement: number
  level: number
  playedAt: number
  units: TftUnit[]
  rating: TftRank | null
  lpDelta: number | null
}

export type TftRank = {
  tier: string
  division: string
  lp: number
}

export type TftProfile = {
  iconUrl: string | null
  rank: TftRank | null
  matches: TftMatch[]
  updatedAt: number
}

export type TftSummary = {
  games: number
  avgPlace: number
  top4Rate: number
  winRate: number
  histogram: number[]
}

export type TftView =
  | { phase: 'checking' }
  | { phase: 'signed-out' }
  | { phase: 'loading'; account: TftAccount }
  | { phase: 'unavailable'; account: TftAccount; message: string }
  | { phase: 'ready'; account: TftAccount; profile: TftProfile }

export type TftCatalog = {
  champions: { id: string; name: string; cost: number; icon: string }[]
  items: { id: string; name: string; icon: string }[]
}

export const PROFILE_FAILED = 'Não consegui ler o perfil TFT desta conta agora.'

export type PublicMatchRef = {
  url: string | null
  placement: number
  id: string
  playedAt: number
  queueId: number
  level: number
  units: unknown[]
  ratingText: string
  ratingNumeric: number | null
}

const TIER_PT: Record<string, string> = {
  IRON: 'Ferro',
  BRONZE: 'Bronze',
  SILVER: 'Prata',
  GOLD: 'Ouro',
  PLATINUM: 'Platina',
  EMERALD: 'Esmeralda',
  DIAMOND: 'Diamante',
  MASTER: 'Mestre',
  GRANDMASTER: 'Grão-Mestre',
  CHALLENGER: 'Desafiante',
}

const APEX = new Set(['MASTER', 'GRANDMASTER', 'CHALLENGER'])

const REGION: Record<string, string> = {
  BR1: 'BR',
  NA1: 'NA',
  LA1: 'LAN',
  LA2: 'LAS',
  EUW1: 'EUW',
  EUN1: 'EUNE',
  OC1: 'OCE',
  KR: 'KR',
  JP1: 'JP',
  TR1: 'TR',
  RU: 'RU',
  PH2: 'PH',
  SG2: 'SG',
  TH2: 'TH',
  TW2: 'TW',
  VN2: 'VN',
  ME1: 'ME',
  PBE1: 'PBE',
}

export function formatRegion(region: string): string {
  const value = region.trim().toUpperCase()
  if (!value) return ''
  return REGION[value] ?? value.replace(/[^A-Z0-9]/g, '').slice(0, 4)
}

export function formatRank(rank: TftRank | null): string {
  if (!rank) return t('Sem ranque')
  const name = TIER_PT[rank.tier] ?? rank.tier
  return rank.division ? `${name} ${rank.division}` : name
}

export function formatLpDelta(delta: number): string {
  return `${delta > 0 ? '+' : ''}${delta} PD`
}

export function formatRate(rate: number): string {
  const text = (rate * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return `${text}%`
}

export function formatAgo(timestamp: number, now: number): string {
  if (!timestamp) return ''
  const minutes = Math.round((timestamp - now) / 60000)
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 36) return rtf.format(hours, 'hour')
  return rtf.format(Math.round(hours / 24), 'day')
}

export function summarize(matches: TftMatch[]): TftSummary {
  const histogram = [0, 0, 0, 0, 0, 0, 0, 0]
  let sum = 0
  let top4 = 0
  let wins = 0
  for (const match of matches) {
    histogram[match.placement - 1] += 1
    sum += match.placement
    if (match.placement <= 4) top4 += 1
    if (match.placement === 1) wins += 1
  }
  const games = matches.length
  return {
    games,
    avgPlace: games ? sum / games : 0,
    top4Rate: games ? top4 / games : 0,
    winRate: games ? wins / games : 0,
    histogram,
  }
}

export function catalogFromMeta(meta: MetaSnapshot | null): TftCatalog {
  if (!meta) return { champions: [], items: [] }
  const items: TftCatalog['items'] = []
  const seen = new Set<string>()
  const push = (id: string, name: string, icon: string): void => {
    if (!id || seen.has(id)) return
    seen.add(id)
    items.push({ id, name, icon })
  }
  for (const item of meta.items ?? []) push(item.id, item.name, item.icon)
  for (const component of meta.components) push(component.id, component.name, component.icon)
  for (const comp of meta.comps) {
    for (const unit of comp.units) {
      for (const item of unit.items) push(item.id, item.name, item.icon)
    }
  }
  return {
    champions: meta.champions.map((champion) => ({
      id: champion.id,
      name: champion.name,
      cost: champion.cost,
      icon: champion.icon,
    })),
    items,
  }
}

export function profileIconUrl(patch: string | null, iconId: number | null): string | null {
  if (!patch || iconId === null || iconId < 0) return null
  return `https://ddragon.leagueoflegends.com/cdn/${encodeURIComponent(patch)}/img/profileicon/${iconId}.png`
}

export function profileIconId(raw: unknown, puuid: string): number | null {
  const record = asRecord(raw)
  const owner = text(record.puuid)
  if (owner && owner !== puuid) return null
  const id = record.profileIconId
  return typeof id === 'number' && Number.isInteger(id) && id >= 0 ? id : null
}

const RATING_TEXT =
  /^(IRON|BRONZE|SILVER|GOLD|PLATINUM|EMERALD|DIAMOND|MASTER|GRANDMASTER|CHALLENGER)(?:\s+(IV|III|II|I))?\s+(\d+)\s*LP$/i

export function parseRatingText(value: string): TftRank | null {
  const match = value.trim().match(RATING_TEXT)
  if (!match) return null
  const tier = match[1].toUpperCase()
  const division = APEX.has(tier) ? '' : (match[2]?.toUpperCase() ?? '')
  if (!APEX.has(tier) && !division) return null
  return { tier, division, lp: Math.max(0, Number(match[3])) }
}

export function publicProfileUrl(region: string, gameName: string, tagLine: string): string | null {
  const platform = region.trim().toUpperCase()
  const name = gameName.trim()
  const tag = tagLine.trim()
  if (!REGION[platform] || name.length < 1 || name.length > 16 || !/^[A-Za-z0-9]{2,5}$/.test(tag)) return null
  return `https://api.metatft.com/public/profile/lookup_by_riotid/${platform}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`
}

export function publicMatchRefs(raw: unknown): PublicMatchRef[] {
  const rows = asArray(asRecord(raw).matches).flatMap((entry) => {
    const record = asRecord(entry)
    const placement = number(record.placement)
    if (placement === null || placement < 1 || placement > 8) return []
    const playedAt = number(record.match_timestamp) ?? 0
    const id = text(record.riot_match_id) || String(playedAt || placement)
    const summary = asRecord(record.summary)
    return [
      {
        url: safeMatchUrl(text(record.match_data_url)),
        placement,
        id,
        playedAt,
        queueId: number(record.queue_id) ?? 0,
        level: Math.max(1, Math.round(number(summary.level) ?? 1)),
        units: asArray(summary.units),
        ratingText: text(summary.player_rating),
        ratingNumeric: number(summary.player_rating_numeric),
      },
    ]
  })
  rows.sort((left, right) => right.playedAt - left.playedAt)
  const seen = new Set<string>()
  const refs: PublicMatchRef[] = []
  for (const row of rows) {
    const key = row.url || row.id
    if (seen.has(key)) continue
    seen.add(key)
    refs.push(row)
    if (refs.length === 20) break
  }
  return refs
}

export function assemblePublicProfile(
  raw: unknown,
  player: { puuid: string; gameName: string; tagLine: string },
  details: ReadonlyMap<string, unknown>,
): { ranked: unknown; matches: unknown[]; iconId: number | null } | null {
  const root = asRecord(raw)
  const summoner = asRecord(root.summoner)
  const rank = parseRatingText(text(asRecord(root.ranked).rating_text))
  const iconId = publicIconId(summoner.profile_icon_id)
  const refs = publicMatchRefs(raw)
  if (!rank && iconId === null && refs.length === 0 && !Array.isArray(root.matches)) return null
  const matches = refs.flatMap((ref) => {
    const detail = ref.url ? details.get(ref.url) : undefined
    const owned = detail ? ownedParticipant(detail, player) : null
    if (owned) return [ownedMatch(ref, detail, owned, player.puuid)]
    if (!player.puuid) return []
    return [summaryMatch(ref, player.puuid)]
  })
  return {
    ranked: rank ? { queueType: 'RANKED_TFT', tier: rank.tier, rank: rank.division, leaguePoints: rank.lp } : null,
    matches,
    iconId,
  }
}

export function parseTftRank(raw: unknown): TftRank | null {
  const ranked = findRankedTft(raw, '', 0)
  if (!ranked) return null
  const tier = text(ranked.tier || ranked.ratedTier).toUpperCase()
  if (!tier || tier === 'NONE' || tier === 'UNRANKED') return null
  const division = APEX.has(tier) ? '' : text(ranked.rank || ranked.division).toUpperCase()
  const lp = number(ranked.leaguePoints ?? ranked.lp) ?? 0
  return { tier, division, lp: Math.max(0, Math.round(lp)) }
}

export function buildTftProfile(input: {
  ranked: unknown
  matches: unknown
  puuid: string
  iconUrl: string | null
  catalog: TftCatalog
  now: number
}): TftProfile {
  const champions = new Map<string, TftCatalog['champions'][number]>()
  for (const champion of input.catalog.champions) {
    const key = championKey(champion.id)
    if (key && !champions.has(key)) champions.set(key, champion)
  }
  const items = indexItems(input.catalog.items)

  const drafts: Array<TftMatch & { ratingNumeric: number | null }> = []
  const seen = new Set<string>()
  for (const entry of gameEntries(input.matches)) {
    const body = gameBody(entry)
    const participant = pickParticipant(body, input.puuid)
    if (!participant) continue
    const placement = number(participant.placement)
    if (placement === null || placement < 1 || placement > 8) continue
    const playedAt = epochMs(number(body.info.game_datetime ?? body.info.gameCreation) ?? 0)
    const queueId = number(body.info.queue_id ?? body.info.queueId) ?? 0
    const id =
      text(body.metadata.match_id) ||
      text(body.metadata.id) ||
      text(body.info.match_id) ||
      String(number(body.info.game_id) ?? playedAt)
    if (seen.has(id)) continue
    seen.add(id)
    const queue = queueOf(queueId)
    const rating = parseRatingText(text(participant.player_rating ?? participant.rating_text))
    drafts.push({
      id,
      queue: queue.queue,
      queueLabel: queue.queueLabel,
      placement,
      level: Math.max(1, Math.round(number(participant.level) ?? 1)),
      playedAt,
      units: parseUnits(participant, champions, items),
      rating,
      ratingNumeric: number(participant.player_rating_numeric),
      lpDelta: null,
    })
  }
  drafts.sort((left, right) => right.playedAt - left.playedAt)
  return {
    iconUrl: input.iconUrl,
    rank: parseTftRank(input.ranked),
    matches: withLpDelta(drafts).slice(0, 20),
    updatedAt: input.now,
  }
}

function withLpDelta(matches: Array<TftMatch & { ratingNumeric: number | null }>): TftMatch[] {
  return matches.map((match, index) => {
    const { ratingNumeric, ...rest } = match
    if (rest.queue !== 'ranked' || ratingNumeric === null) return { ...rest, lpDelta: null }
    const older = matches.slice(index + 1).find((row) => row.queue === 'ranked' && row.ratingNumeric !== null)
    if (!older || older.ratingNumeric === null) return { ...rest, lpDelta: null }
    const delta = ratingNumeric - older.ratingNumeric
    if (!Number.isInteger(delta) || Math.abs(delta) > 100) return { ...rest, lpDelta: null }
    return { ...rest, lpDelta: delta }
  })
}

function indexItems(list: TftCatalog['items']): Map<string, TftCatalog['items'][number]> {
  const items = new Map<string, TftCatalog['items'][number]>()
  for (const item of list) {
    const exact = itemExactKey(item.id)
    const base = itemKey(item.id)
    if (exact) items.set(exact, item)
    if (!base) continue
    const current = items.get(base)
    if (!current || (/radiant/i.test(current.id) && !/radiant/i.test(item.id))) items.set(base, item)
  }
  return items
}

function parseUnits(
  participant: Record<string, unknown>,
  champions: Map<string, TftCatalog['champions'][number]>,
  items: Map<string, TftCatalog['items'][number]>,
): TftUnit[] {
  const units = asArray(participant.units).flatMap((entry) => {
    const unit = asRecord(entry)
    const id = text(unit.character_id) || text(unit.characterId)
    if (!id) return []
    const known = champions.get(championKey(id))
    const rarity = number(unit.rarity)
    const cost = known?.cost || (rarity === null ? 1 : Math.min(5, Math.max(1, rarity + 1)))
    const stars = Math.min(3, Math.max(1, Math.round(number(unit.tier) ?? 1)))
    const names = asArray(unit.itemNames ?? unit.items).flatMap((item) => {
      if (typeof item === 'string') return item.trim() ? [item.trim()] : []
      const idText = text(asRecord(item).id) || text(asRecord(item).name)
      return idText ? [idText] : []
    })
    return [
      {
        name: known?.name || prettyToken(id),
        icon: known?.icon || '',
        cost,
        stars,
        items: names.slice(0, 3).map((itemId) => {
          const knownItem = items.get(itemExactKey(itemId)) ?? items.get(itemKey(itemId))
          return { name: knownItem?.name || prettyToken(itemId), icon: knownItem?.icon || '' }
        }),
      },
    ]
  })
  return units.sort((left, right) => right.cost - left.cost || right.stars - left.stars).slice(0, 10)
}

function queueOf(id: number): { queue: TftQueue; queueLabel: string } {
  if (id === 1100) return { queue: 'ranked', queueLabel: 'Ranqueada' }
  if (id === 1090) return { queue: 'normal', queueLabel: 'Normal' }
  if (id === 1130) return { queue: 'other', queueLabel: 'Hyper Roll' }
  if (id === 1160) return { queue: 'other', queueLabel: 'Dupla' }
  return { queue: 'other', queueLabel: 'TFT' }
}

function gameEntries(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  const root = asRecord(raw)
  if (Array.isArray(root.games)) return root.games
  const nested = asRecord(root.games)
  if (Array.isArray(nested.games)) return nested.games
  return []
}

function gameBody(entry: unknown): {
  info: Record<string, unknown>
  metadata: Record<string, unknown>
  player: Record<string, unknown> | null
} {
  const record = asRecord(entry)
  const metadata = asRecord(record.metadata)
  const json = asRecord(record.json)
  const info = Object.keys(json).length > 0 ? json : Object.keys(asRecord(record.info)).length > 0 ? asRecord(record.info) : record
  const player = asRecord(record.participant)
  return { info, metadata, player: number(player.placement) === null ? null : player }
}

function pickParticipant(
  body: { info: Record<string, unknown>; metadata: Record<string, unknown>; player: Record<string, unknown> | null },
  puuid: string,
): Record<string, unknown> | null {
  const participants = asArray(body.info.participants).map(asRecord)
  const mine = participants.find((row) => text(row.puuid) === puuid)
  if (mine) return mine
  if (body.player && (!text(body.player.puuid) || text(body.player.puuid) === puuid)) return body.player
  const index = number(body.metadata.participant_index ?? body.metadata.participantIndex)
  if (index !== null && participants[index]) return participants[index]
  if (participants.length === 1) return participants[0]
  return null
}

function findRankedTft(value: unknown, keyHint: string, depth: number): Record<string, unknown> | null {
  if (depth > 8 || !value || typeof value !== 'object') return null
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = findRankedTft(entry, '', depth + 1)
      if (found) return found
    }
    return null
  }
  const record = value as Record<string, unknown>
  const queue = (text(record.queueType) || text(record.queue) || keyHint).toUpperCase()
  const tier = text(record.tier) || text(record.ratedTier)
  if (queue === 'RANKED_TFT' && tier) return record
  for (const [key, entry] of Object.entries(record)) {
    const found = findRankedTft(entry, key, depth + 1)
    if (found) return found
  }
  return null
}

function ownedParticipant(
  detail: unknown,
  player: { puuid: string; gameName: string; tagLine: string },
): Record<string, unknown> | null {
  const participants = asArray(asRecord(asRecord(detail).info).participants).map(asRecord)
  const byId = participants.find((row) => text(row.puuid) === player.puuid)
  if (byId) return byId
  const name = player.gameName.trim().toLowerCase()
  const tag = player.tagLine.trim().toLowerCase()
  if (!name) return null
  return (
    participants.find(
      (row) => text(row.riotIdGameName).toLowerCase() === name && text(row.riotIdTagline).toLowerCase() === tag,
    ) ?? null
  )
}

function ownedMatch(
  ref: PublicMatchRef,
  detail: unknown,
  owned: Record<string, unknown>,
  puuid: string,
): unknown {
  const info = asRecord(asRecord(detail).info)
  const metadata = asRecord(asRecord(detail).metadata)
  const placement = number(owned.placement)
  return {
    metadata: { match_id: text(metadata.match_id) || text(metadata.matchId) || ref.id },
    info: {
      game_datetime: number(info.game_datetime ?? info.gameCreation) ?? ref.playedAt,
      queue_id: number(info.queue_id ?? info.queueId) ?? ref.queueId,
      participants: [
        {
          puuid,
          placement: placement !== null && placement >= 1 && placement <= 8 ? placement : ref.placement,
          level: number(owned.level) ?? ref.level,
          units: asArray(owned.units).length > 0 ? asArray(owned.units) : ref.units,
          player_rating: ref.ratingText,
          player_rating_numeric: ref.ratingNumeric,
        },
      ],
    },
  }
}

function summaryMatch(ref: PublicMatchRef, puuid: string): unknown {
  return {
    metadata: { match_id: ref.id },
    info: {
      game_datetime: ref.playedAt,
      queue_id: ref.queueId,
      participants: [
        {
          puuid,
          placement: ref.placement,
          level: ref.level,
          units: ref.units,
          player_rating: ref.ratingText,
          player_rating_numeric: ref.ratingNumeric,
        },
      ],
    },
  }
}

function publicIconId(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 100000 ? value : null
}

function safeMatchUrl(value: string): string | null {
  if (!value) return null
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null
  if (!/^matches\d*\.metatft\.com$/i.test(url.hostname)) return null
  if (!/^\/[A-Za-z0-9_]+\.json$/i.test(url.pathname)) return null
  return url.toString()
}

function championKey(raw: string): string {
  return unitKey(raw.replace(/^TFTSet\d+_/i, 'TFT_'))
}

function epochMs(value: number): number {
  if (value <= 0) return 0
  return value < 1e12 ? value * 1000 : value
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function number(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
