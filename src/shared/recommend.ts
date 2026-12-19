import { t } from './i18n'
import { RECIPES } from './recipes'
import type { BoardState, Comp, MetaSnapshot, ShopSighting } from './types'
import { itemKey } from './text'

export type Craft = {
  itemName: string
  componentNames: [string, string]
  holderName: string
}

export type AlmostCraft = {
  itemName: string
  haveName: string
  missingName: string
  holderName: string
}

export type ScoredComp = {
  comp: Comp
  score: number
  owned: number
  total: number
  missing: { championId: string; name: string; carry: boolean }[]
}

export type Guide = {
  ranked: ScoredComp[]
  focus: ScoredComp | null
  crafts: Craft[]
  almost: AlmostCraft | null
  headline: string
}

export function toggleChampion(board: BoardState, championId: string): BoardState {
  const has = board.championIds.includes(championId)
  return {
    ...board,
    championIds: has
      ? board.championIds.filter((id) => id !== championId)
      : [...board.championIds, championId],
  }
}

export function cycleComponent(board: BoardState, componentId: string): BoardState {
  const key = itemKey(componentId)
  const current = board.components[key] ?? 0
  const next = (current + 1) % 4
  const components = { ...board.components }
  if (next === 0) delete components[key]
  else components[key] = next
  return { ...board, components }
}

export function togglePin(board: BoardState, compId: string): BoardState {
  return { ...board, pinnedCompId: board.pinnedCompId === compId ? null : compId }
}

export function buildGuide(meta: MetaSnapshot, board: BoardState, shop: ShopSighting[] = []): Guide {
  const owned = new Set(board.championIds)
  const names = componentNames(meta)
  const ranked = meta.comps
    .map((comp) => scoreComp(comp, owned))
    .sort((left, right) => right.score - left.score || left.comp.avgPlace - right.comp.avgPlace)
  const pinned = board.pinnedCompId
    ? ranked.find((entry) => entry.comp.id === board.pinnedCompId) ?? null
    : null
  const focus = pinned ?? ranked[0] ?? null
  const crafts = focus ? readyCrafts(focus.comp, board.components, names) : []
  const almost = focus ? almostCraft(focus.comp, board.components, names) : null
  return {
    ranked,
    focus,
    crafts,
    almost,
    headline: headline(focus, crafts, almost, shop),
  }
}

function scoreComp(comp: Comp, owned: Set<string>): ScoredComp {
  let weight = 0
  let hit = 0
  const missing: ScoredComp['missing'] = []
  for (const unit of comp.units) {
    const unitWeight = unit.carry ? 3 : 1
    weight += unitWeight
    if (owned.has(unit.championId)) hit += unitWeight
    else missing.push({ championId: unit.championId, name: unit.name, carry: unit.carry })
  }
  const fit = weight === 0 ? 0 : hit / weight
  const metaScore = clamp(1 - (comp.avgPlace - 3.5) / 1.8, 0, 1)
  const score = owned.size === 0 ? metaScore : fit * 0.74 + metaScore * 0.26
  missing.sort((left, right) => Number(right.carry) - Number(left.carry))
  return {
    comp,
    score,
    owned: comp.units.filter((unit) => owned.has(unit.championId)).length,
    total: comp.units.length,
    missing,
  }
}

function readyCrafts(
  comp: Comp,
  have: Record<string, number>,
  names: Map<string, string>,
): Craft[] {
  const pool = { ...have }
  const crafts: Craft[] = []
  for (const unit of orderedUnits(comp)) {
    for (const item of unit.items) {
      const recipe = recipeFor(item.id)
      if (!recipe || !consume(pool, recipe)) continue
      crafts.push({
        itemName: item.name,
        componentNames: [names.get(recipe[0]) ?? recipe[0], names.get(recipe[1]) ?? recipe[1]],
        holderName: unit.name,
      })
    }
  }
  return crafts.slice(0, 3)
}

function almostCraft(
  comp: Comp,
  have: Record<string, number>,
  names: Map<string, string>,
): AlmostCraft | null {
  for (const unit of orderedUnits(comp)) {
    for (const item of unit.items) {
      const recipe = recipeFor(item.id)
      if (!recipe) continue
      const missing = missingOne(have, recipe)
      if (!missing) continue
      const haveId = recipe[0] === missing ? recipe[1] : recipe[0]
      return {
        itemName: item.name,
        haveName: names.get(haveId) ?? haveId,
        missingName: names.get(missing) ?? missing,
        holderName: unit.name,
      }
    }
  }
  return null
}

function headline(
  focus: ScoredComp | null,
  crafts: Craft[],
  almost: AlmostCraft | null,
  shop: ShopSighting[],
): string {
  if (!focus) return t('Ainda não há um meta carregado.')
  const shopHit = shop.find(
    (sighting) =>
      sighting.confidence >= 0.62 &&
      focus.missing.some((unit) => unit.championId === sighting.championId),
  )
  if (shopHit) return t('{name} apareceu na loja e entra nesta composição.', { name: shopHit.name })
  if (crafts.length > 0) {
    const parts = crafts
      .slice(0, 3)
      .map((craft) => `${craft.itemName} (${craft.componentNames.join(' + ')}) em ${craft.holderName}`)
    return `Fecha ${parts.join(' e ')}.`
  }
  if (almost) {
    return `Falta ${almost.missingName} para ${almost.itemName} em ${almost.holderName}.`
  }
  const carry = focus.missing.find((unit) => unit.carry)
  if (carry) return t('Priorize {name}. Ainda faltam {list}.', { name: carry.name, list: focus.missing.slice(0, 3).map((unit) => unit.name).join(', ') })
  if (focus.missing.length > 0) {
    return `Faltam ${focus.missing.slice(0, 3).map((unit) => unit.name).join(', ')}.`
  }
  return t('O tabuleiro cobre esta composição. Feche os itens de quem carrega.')
}

function orderedUnits(comp: Comp): Comp['units'] {
  return [...comp.units].sort((left, right) => Number(right.carry) - Number(left.carry))
}

function recipeFor(itemId: string): [string, string] | null {
  if (/emblem/i.test(itemId)) return null
  return RECIPES[itemKey(itemId)] ?? null
}

function consume(pool: Record<string, number>, recipe: [string, string]): boolean {
  const next = { ...pool }
  if (!take(next, recipe[0]) || !take(next, recipe[1])) return false
  pool[recipe[0]] = next[recipe[0]] ?? 0
  pool[recipe[1]] = next[recipe[1]] ?? 0
  if ((pool[recipe[0]] ?? 0) <= 0) delete pool[recipe[0]]
  if (recipe[0] !== recipe[1] && (pool[recipe[1]] ?? 0) <= 0) delete pool[recipe[1]]
  return true
}

function take(pool: Record<string, number>, id: string): boolean {
  const count = pool[id] ?? 0
  if (count <= 0) return false
  pool[id] = count - 1
  return true
}

function missingOne(have: Record<string, number>, recipe: [string, string]): string | null {
  const [first, second] = recipe
  if (first === second) return (have[first] ?? 0) === 1 ? first : null
  const hasFirst = (have[first] ?? 0) > 0
  const hasSecond = (have[second] ?? 0) > 0
  if (hasFirst && hasSecond) return null
  if (hasFirst) return second
  if (hasSecond) return first
  return null
}

function componentNames(meta: MetaSnapshot): Map<string, string> {
  return new Map(meta.components.map((component) => [itemKey(component.id), component.short]))
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
