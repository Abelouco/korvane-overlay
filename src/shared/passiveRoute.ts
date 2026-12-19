import { t } from './i18n'
import type { PassiveNode } from './passiveLua'
import { aggregateEnglish, passiveName, showLine, spokenLines } from './passiveSpeech'
import { ASCENDANCY_CLASS, CLASS_PT } from './passiveTree'

/** O que o personagem já tem na árvore. As sugestões de caminho saíram: o Endgame usa as builds importadas. */
export type PassiveView = {
  mapVersion: number
  allocated: number[]
  ascendancy: string | null
  status: 'waiting' | 'empty' | 'ready'
  className: string | null
  count: number
  free: number
  last: { name: string; icon: string; lines: string[] } | null
  totals: string[]
  notables: { name: string; icon: string; lines: string[] }[]
  /** Só aparece quando a lista não fecha com a árvore. */
  warning: string | null
}

export type RouteInput = {
  nodes: PassiveNode[]
  keys: string[]
  guessed: boolean
  names: Record<string, string>
  className: string | null
  level: number | null
}

type Tree = {
  byId: Map<number, PassiveNode>
  byKey: Map<string, PassiveNode>
  near: Map<number, number[]>
  starts: PassiveNode[]
}

export function adviseRoutes(input: RouteInput): PassiveView {
  const view: PassiveView = {
    mapVersion: 0,
    allocated: [],
    ascendancy: null,
    status: 'waiting',
    className: input.className,
    count: 0,
    free: 0,
    last: null,
    totals: [],
    notables: [],
    warning: null,
  }
  if (input.nodes.length === 0) return view
  const tree = treeOf(input.nodes)
  const found = input.keys.map((key) => tree.byKey.get(key)).filter((node): node is PassiveNode => node !== undefined)
  view.allocated = found.map((node) => node.id)
  view.ascendancy = input.nodes.find((node) => node.ascendancy && node.ascendancy === input.className)?.ascendancy
    ?? found.find((node) => node.ascendancy)?.ascendancy ?? null
  const main = found.filter((node) => !node.ascendancy)
  const start = startOf(tree, input.className, main)
  view.count = main.length
  if (input.level !== null) view.free = Math.max(0, input.level - 1 - main.length)
  const show = (node: PassiveNode): { name: string; icon: string; lines: string[] } => ({
    name: passiveName(node, input.names),
    icon: node.icon,
    lines: spokenLines(node.stats),
  })
  view.last = found.length > 0 ? show(found[found.length - 1]) : null
  // O registro não diz qual atributo foi escolhido: soma tudo numa linha só.
  const ANY = /^\+(\d+) to any Attribute$/i
  const stats = found.flatMap((node) => node.stats)
  const chosen = stats.map((line) => ANY.exec(line.trim())).filter((match): match is RegExpExecArray => match !== null)
  view.totals = aggregateEnglish(stats.filter((line) => !ANY.test(line.trim()))).map(showLine)
  if (chosen.length > 0) {
    view.totals.unshift(t(chosen.length === 1 ? '+{value} em atributos escolhidos (1 ponto)' : '+{value} em atributos escolhidos ({count} pontos)', {
      value: chosen.reduce((sum, match) => sum + Number(match[1]), 0),
      count: chosen.length,
    }))
  }
  view.notables = found.filter((node) => node.kind === 'notable' || node.kind === 'keystone').map(show)
  const few = input.level && input.level >= 10 && main.length < (input.level - 1) / 2
  const notice = t('O registro mostra poucos pontos para seu nível.')
  if (!start) {
    view.status = 'empty'
    view.warning = t('Ainda não sei a classe deste personagem. Ela aparece no registro quando ele sobe de nível.')
    if (few) view.warning += ' ' + notice
    return view
  }
  view.status = main.length > 0 ? 'ready' : 'empty'
  view.warning = doubt(tree, start, main, input)
  if (few && main.length > 0) view.warning = [view.warning, notice].filter(Boolean).join(' ')
  return view
}

function doubt(tree: Tree, start: PassiveNode, main: PassiveNode[], input: RouteInput): string | null {
  const missing = input.keys.length - input.keys.filter((key) => tree.byKey.has(key)).length
  if (missing > 0) return missing === 1 ? t('Um ponto do registro não está na árvore que eu conheço.') : t('{count} pontos do registro não estão na árvore que eu conheço.', { count: missing })
  if (main.length === 0) {
    return input.level !== null && input.level > 2 ? t('O registro deste computador não tem os pontos deste personagem. Pontos novos passam a contar daqui em diante.') : null
  }
  const ids = new Set(main.map((node) => node.id))
  const seen = new Set<number>([start.id])
  const stack = [start.id]
  while (stack.length > 0) {
    for (const id of tree.near.get(stack.pop()!) ?? []) {
      if (seen.has(id) || !ids.has(id)) continue
      seen.add(id)
      stack.push(id)
    }
  }
  const apart = main.filter((node) => !seen.has(node.id)).length
  if (apart > 0) return apart === 1 ? t('Um ponto não encosta no resto. Falta uma parte do histórico, então o total pode estar incompleto.') : t('{count} pontos não encostam no resto. Falta uma parte do histórico, então o total pode estar incompleto.', { count: apart })
  if (input.guessed) return t('Pontos desta sessão contados para este personagem. Se você trocou de personagem, escolha-o em Agora.')
  return null
}

const trees = new WeakMap<PassiveNode[], Tree>()

function treeOf(nodes: PassiveNode[]): Tree {
  const ready = trees.get(nodes)
  if (ready) return ready
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const byKey = new Map(nodes.filter((node) => node.key).map((node) => [node.key!, node]))
  const near = new Map<number, number[]>()
  const walkable = (node: PassiveNode | undefined): boolean => Boolean(node && !node.ascendancy && (node.kind !== 'small' || node.stats.length > 0))
  const join = (from: number, to: number): void => {
    const list = near.get(from)
    if (!list) near.set(from, [to])
    else if (!list.includes(to)) list.push(to)
  }
  for (const node of nodes) {
    if (!walkable(node)) continue
    for (const link of node.links) {
      if (!walkable(byId.get(link))) continue
      join(node.id, link)
      join(link, node.id)
    }
  }
  const tree = { byId, byKey, near, starts: nodes.filter((node) => node.kind === 'start') }
  trees.set(nodes, tree)
  return tree
}

/** Classe pelo nome do cliente. Depois da ascendência o nome muda, então os próprios pontos também valem. */
function startOf(tree: Tree, className: string | null, taken: PassiveNode[]): PassiveNode | null {
  const english = englishClass(className)
  const named = english ? tree.starts.find((node) => node.classes.includes(english)) : undefined
  if (named) return named
  const ids = new Set(taken.map((node) => node.id))
  return tree.starts.find((node) => (tree.near.get(node.id) ?? []).some((id) => ids.has(id))) ?? null
}

function englishClass(name: string | null): string | null {
  if (!name) return null
  if (CLASS_PT[name]) return name
  if (ASCENDANCY_CLASS[name]) return ASCENDANCY_CLASS[name]
  return Object.entries(CLASS_PT).find(([, portuguese]) => portuguese === name)?.[0] ?? null
}
