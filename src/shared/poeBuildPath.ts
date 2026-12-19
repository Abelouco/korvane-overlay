import type { PassiveNode } from './passiveLua'
import { BUILD_TREES } from './poeBuildTrees'
import type { ClassBuild } from './poeClassBuilds'

/** Pontos da árvore principal no fim do jogo: 99 dos níveis e 24 das missões. */
export const ENDGAME_POINTS = 123
/** Pontos de ascendência das quatro provações. */
export const ASCENDANCY_POINTS = 8

export type PlannedTree = { nodes: number[]; found: string[]; missing: string[] }

const fold = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * Monta a árvore final de uma build na árvore que a Korvane já tem. Primeiro os notáveis e keystones que o guia cita,
 * pelo caminho mais curto a partir do início da classe; depois, até acabar os pontos, os notáveis mais perto que
 * combinam com o foco da build. Na ascendência, os nós do guia na ordem dele.
 */
export function planBuildTree(nodes: PassiveNode[], build: ClassBuild, baseClass: string): PlannedTree | null {
  const recipe = BUILD_TREES[build.name]
  const start = nodes.find((node) => node.kind === 'start' && !node.ascendancy && node.classes.includes(baseClass))
  if (!recipe || !start) return null
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const near = new Map<number, number[]>()
  const join = (a: number, b: number): void => {
    const list = near.get(a)
    if (!list) near.set(a, [b])
    else if (!list.includes(b)) list.push(b)
  }
  for (const node of nodes) {
    for (const link of node.links) {
      const other = byId.get(link)
      if (!other || (other.ascendancy || '') !== (node.ascendancy || '')) continue
      join(node.id, link)
      join(link, node.id)
    }
  }
  const byName = new Map<string, PassiveNode[]>()
  for (const node of nodes) {
    const key = fold(node.name)
    if (key) byName.set(key, [...(byName.get(key) ?? []), node])
  }
  const found: string[] = []
  const missing: string[] = []

  const main = new Set<number>([start.id])
  const walk = (node: PassiveNode | undefined): boolean => Boolean(node && !node.ascendancy && node.kind !== 'start' && node.kind !== 'jewel' && !(node.kind === 'small' && node.stats.length === 0))
  /** Caminho mais curto de qualquer ponto já tomado até um destes alvos. */
  const reach = (taken: Set<number>, goal: Set<number>, ok: (node: PassiveNode | undefined) => boolean): number[] | null => {
    const from = new Map<number, number>()
    const queue = [...taken]
    const seen = new Set(taken)
    for (let index = 0; index < queue.length; index += 1) {
      const id = queue[index]
      if (goal.has(id) && !taken.has(id)) {
        const path: number[] = []
        for (let step: number | undefined = id; step !== undefined && !taken.has(step); step = from.get(step)) path.push(step)
        return path
      }
      for (const next of near.get(id) ?? []) {
        if (seen.has(next) || !ok(byId.get(next))) continue
        seen.add(next)
        from.set(next, id)
        queue.push(next)
      }
    }
    return null
  }
  const spent = (): number => main.size - 1
  const add = (path: number[], budget: number): boolean => {
    if (spent() + path.length > budget) return false
    for (const id of path) main.add(id)
    return true
  }

  for (const name of recipe.targets) {
    const options = (byName.get(fold(name)) ?? []).filter((node) => !node.ascendancy && (node.kind === 'notable' || node.kind === 'keystone'))
    if (options.length === 0) {
      missing.push(name)
      continue
    }
    if (options.some((node) => main.has(node.id))) {
      found.push(name)
      continue
    }
    const path = reach(main, new Set(options.map((node) => node.id)), walk)
    if (path && add(path, ENDGAME_POINTS)) found.push(name)
    else missing.push(name)
  }

  const focus = new RegExp(recipe.focus, 'i')
  const wanted = new Set(nodes.filter((node) => !node.ascendancy && node.kind === 'notable' && node.stats.some((line) => focus.test(line))).map((node) => node.id))
  while (spent() < ENDGAME_POINTS) {
    for (const id of main) wanted.delete(id)
    if (wanted.size === 0) break
    const path = reach(main, wanted, walk)
    if (!path) break
    if (!add(path, ENDGAME_POINTS)) {
      wanted.delete(path[0])
      continue
    }
  }
  // Pontos que sobraram: os pequenos vizinhos que combinam com o foco.
  for (const id of [...main]) {
    if (spent() >= ENDGAME_POINTS) break
    for (const next of near.get(id) ?? []) {
      const node = byId.get(next)
      if (spent() >= ENDGAME_POINTS) break
      if (!main.has(next) && walk(node) && node!.stats.some((line) => focus.test(line))) main.add(next)
    }
  }
  main.delete(start.id)

  const asc = nodes.filter((node) => node.ascendancy === build.ascendancy)
  const ascending = new Set<number>()
  if (asc.length > 0) {
    const root = asc.find((node) => node.kind === 'start') ?? asc.find((node) => fold(node.name) === fold(build.ascendancy) || node.stats.length === 0)
    const taken = new Set<number>(root ? [root.id] : [])
    const okAsc = (node: PassiveNode | undefined): boolean => Boolean(node && node.ascendancy === build.ascendancy)
    let used = 0
    for (const name of recipe.ascendancy) {
      const options = asc.filter((node) => fold(node.name) === fold(name) && node.kind !== 'start')
      if (options.length === 0) {
        missing.push(name)
        continue
      }
      if (options.some((node) => taken.has(node.id))) continue
      const path = taken.size > 0 ? reach(taken, new Set(options.map((node) => node.id)), okAsc) : [options[0].id]
      const cost = path ? path.length : 0
      if (!path || used + cost > ASCENDANCY_POINTS) {
        missing.push(name)
        continue
      }
      used += cost
      for (const id of path) taken.add(id)
      found.push(name)
    }
    for (const id of taken) ascending.add(id)
  }
  return { nodes: [...main, ...ascending], found, missing }
}
