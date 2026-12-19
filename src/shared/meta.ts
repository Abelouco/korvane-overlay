import type { AugmentAdvice, Champion, Comp, ComponentInfo, ItemInfo, Tier, TraitStage } from './types'
import { COMPONENT_ORDER, COMPONENT_SHORT } from './recipes'
import { itemKey, prettyToken, traitKey, unitKey } from './text'

export type TraitRecord = { id: string; name: string }

export type Catalog = {
  patchVersion: string
  champions: Champion[]
  items: ItemInfo[]
  traits: TraitRecord[]
  components: ComponentInfo[]
}

type DraftBuild = { unit: string; items: string[]; count: number }
type DraftComp = {
  id: string
  avg: number
  games: number
  titleParts: { name: string; type: string }[]
  unitIds: string[]
  traitIds: string[]
  levelling: string
  augments: AugmentAdvice[]
  builds: DraftBuild[]
}

export function parseClusters(payload: unknown): { setId: string; updatedAt: number; drafts: DraftComp[] } {
  const root = asRecord(payload)
  const results = asRecord(root.results)
  const data = asRecord(results.data)
  const details = asRecord(data.cluster_details)
  const drafts: DraftComp[] = []
  for (const [id, value] of Object.entries(details)) {
    const cluster = asRecord(value)
    const units = String(cluster.units_string ?? '')
      .split(',')
      .map((unit) => unit.trim())
      .filter(Boolean)
    const overall = asRecord(cluster.overall)
    const games = numberValue(overall.count)
    const avg = numberValue(overall.avg)
    if (units.length < 5 || games < 8000 || avg <= 0) continue
    const titleParts = asArray(cluster.name)
      .map((part) => {
        const record = asRecord(part)
        return { name: String(record.name ?? ''), type: String(record.type ?? '') }
      })
      .filter((part) => part.name)
    drafts.push({
      id,
      avg,
      games,
      titleParts,
      unitIds: units,
      traitIds: String(cluster.traits_string ?? '')
        .split(',')
        .map((trait) => trait.trim())
        .filter(Boolean),
      levelling: String(cluster.levelling ?? '').trim(),
      augments: parseAugmentAdvice(cluster.top_augments),
      builds: asArray(cluster.builds)
        .map((build) => {
          const record = asRecord(build)
          return {
            unit: String(record.unit ?? ''),
            items: asArray(record.buildName).map((item) => String(item)).filter(Boolean),
            count: numberValue(record.count),
          }
        })
        .filter((build) => build.unit && build.items.length >= 2 && build.count >= 100),
    })
  }
  drafts.sort((left, right) => left.avg - right.avg || right.games - left.games)
  return {
    setId: String(root.tft_set ?? 'TFT'),
    updatedAt: numberValue(root.updated),
    drafts,
  }
}

export function hydrateComps(drafts: DraftComp[], catalog: Catalog): Comp[] {
  const champions = indexChampions(catalog.champions)
  const items = indexItems(catalog.items)
  const traits = new Map(catalog.traits.map((trait) => [traitKey(trait.id), trait.name]))
  const seen = new Set<string>()
  const comps: Comp[] = []
  for (const draft of drafts) {
    const units = draft.unitIds.map((id) => toUnit(id, champions, items, draft))
    const name = draft.titleParts
      .map((part) => {
        if (part.type === 'unit') return findChampion(part.name, champions)?.name ?? prettyToken(part.name)
        return traits.get(traitKey(part.name)) ?? prettyToken(part.name)
      })
      .join(' ')
    const title = name || units.slice(0, 2).map((unit) => unit.name).join(' ')
    if (seen.has(title)) continue
    seen.add(title)
    const carries = new Set(
      draft.titleParts.filter((part) => part.type === 'unit').map((part) => unitKey(part.name)),
    )
    for (const unit of units) {
      unit.carry = carries.has(unitKey(unit.championId)) || carries.has(unitKey(unit.name))
    }
    if (!units.some((unit) => unit.carry) && units[0]) units[0].carry = true
    comps.push({
      id: draft.id,
      name: title,
      tier: tierFor(draft.avg, draft.games),
      avgPlace: draft.avg,
      games: draft.games,
      playstyle: playstyle(units.map((unit) => unit.cost)),
      levelCue: levelCue(draft.levelling, units.map((unit) => unit.cost)),
      traits: unique(draft.traitIds.map((id) => traits.get(traitKey(id)) ?? prettyToken(id))).slice(0, 4),
      traitStages: traitStagesFrom(draft.traitIds, traits),
      augments: draft.augments,
      units,
    })
    if (comps.length >= 16) break
  }
  return comps
}

export function componentsFrom(items: ItemInfo[]): ComponentInfo[] {
  const byKey = new Map<string, ItemInfo>()
  for (const item of items) {
    const key = itemKey(item.id)
    if (!byKey.has(key)) byKey.set(key, item)
  }
  return COMPONENT_ORDER.flatMap((key) => {
    const item = byKey.get(key)
    if (!item) return []
    return [{ id: item.id, name: item.name, short: COMPONENT_SHORT[key] ?? item.name, icon: item.icon }]
  })
}

function toUnit(
  id: string,
  champions: Champion[],
  items: Map<string, ItemInfo>,
  draft: DraftComp,
): Comp['units'][number] {
  const champion = findChampion(id, champions)
  const build = mostPlayedBuild(draft.builds, id)
  return {
    championId: champion?.id ?? id,
    name: champion?.name ?? prettyToken(id),
    cost: champion?.cost ?? 0,
    icon: champion?.icon ?? '',
    carry: false,
    items: build.map((itemId) => {
      const item = items.get(itemKey(itemId))
      return { id: item?.id ?? itemId, name: item?.name ?? prettyToken(itemId), icon: item?.icon ?? '' }
    }),
  }
}

function mostPlayedBuild(builds: DraftBuild[], unitId: string): string[] {
  const key = unitKey(unitId)
  const matches = builds.filter((build) => unitKey(build.unit) === key)
  matches.sort((left, right) => right.count - left.count)
  return matches[0]?.items.slice(0, 3) ?? []
}

function findChampion(id: string, champions: Champion[]): Champion | undefined {
  const exact = champions.find((champion) => champion.id === id)
  if (exact) return exact
  const key = unitKey(id)
  const matches = champions.filter((champion) => unitKey(champion.id) === key || unitKey(champion.name) === key)
  if (matches.length <= 1) return matches[0]
  const indie = id.toLowerCase().includes('indie')
  return matches.find((champion) => champion.id.toLowerCase().includes('indie') === indie) ?? matches[0]
}

function indexChampions(champions: Champion[]): Champion[] {
  return champions.filter((champion) => champion.cost > 0 && champion.cost < 6)
}

function indexItems(items: ItemInfo[]): Map<string, ItemInfo> {
  const map = new Map<string, ItemInfo>()
  for (const item of items) {
    if (/radiant/i.test(item.id)) continue
    const key = itemKey(item.id)
    if (!map.has(key)) map.set(key, item)
  }
  return map
}

function tierFor(avg: number, games: number): Tier {
  let tier: Tier = avg <= 4.28 ? 'S' : avg <= 4.42 ? 'A' : avg <= 4.58 ? 'B' : 'C'
  if (games < 20000 && tier === 'S') tier = 'A'
  if (games < 8000 && (tier === 'S' || tier === 'A')) tier = 'B'
  return tier
}

export function levelCue(raw: string, costs: number[]): string {
  switch (raw.trim().toLowerCase()) {
    case 'lvl 5':
    case 'level 5':
      return 'Nível 5'
    case 'lvl 6':
    case 'level 6':
      return 'Nível 6'
    case 'lvl 7':
    case 'level 7':
    case 'nível 7':
    case 'nivel 7':
      return 'Nível 7'
    case 'fast 8':
      return 'Nível 8 rápido'
    case 'fast 9':
      return 'Nível 9 rápido'
    case 'standard':
    case 'padrão':
    case 'padrao':
      return 'Padrão'
    default:
      return raw.trim() || playstyle(costs)
  }
}

export function parseAugmentAdvice(value: unknown): AugmentAdvice[] {
  const advice: AugmentAdvice[] = []
  for (const entry of asArray(value)) {
    if (typeof entry === 'string') {
      const name = augmentLabel(entry)
      if (name) advice.push({ name, stance: 'take' })
      continue
    }
    const record = asRecord(entry)
    const name = augmentLabel(String(record.name ?? record.augment ?? record.id ?? ''))
    if (!name) continue
    const flag = `${record.stance ?? ''} ${record.tier ?? ''} ${record.recommendation ?? ''}`.toLowerCase()
    advice.push({ name, stance: /avoid|evita|skip|bad|never/.test(flag) ? 'avoid' : 'take' })
  }
  const seen = new Set<string>()
  return advice
    .filter((item) => {
      const key = `${item.stance}:${item.name}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 6)
}

function traitStagesFrom(ids: string[], names: Map<string, string>): TraitStage[] {
  const byName = new Map<string, TraitStage>()
  for (const id of ids) {
    const stageMatch = id.match(/_(\d+)$/)
    const stage = stageMatch ? Number(stageMatch[1]) : 1
    const name = names.get(traitKey(id)) ?? prettyToken(id)
    if (!name || !Number.isInteger(stage) || stage <= 0) continue
    const current = byName.get(name)
    if (!current || stage > current.stage) byName.set(name, { name, stage })
  }
  return [...byName.values()]
    .sort((left, right) => right.stage - left.stage || left.name.localeCompare(right.name, 'pt-BR'))
    .slice(0, 6)
}

function augmentLabel(raw: string): string {
  const text = raw.trim()
  if (!text) return ''
  return text.includes(' ') ? text : prettyToken(text)
}

function playstyle(costs: number[]): string {
  const known = costs.filter((cost) => cost > 0)
  if (known.length === 0) return 'Flex'
  const low = known.filter((cost) => cost <= 2).length
  const high = known.filter((cost) => cost >= 4).length
  if (high >= 3) return 'Fast 8'
  if (low >= known.length / 2) return 'Reroll'
  if (Math.max(...known) <= 3) return 'Nível 7'
  return 'Flex'
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))]
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}
