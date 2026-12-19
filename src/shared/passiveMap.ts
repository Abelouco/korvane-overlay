import type { PassiveNode } from './passiveLua'
import { passiveName, spokenLines } from './passiveSpeech'

export type MapPoint = {
  id: number
  x: number
  y: number
  size: number
  /** Unidades do mapa por unidade da árvore original (tamanho da arte). */
  unit: number
  /** Arte de fundo (maestria): sem conexões nem dica. */
  decor?: boolean
  color: string
  name: string
  lines: string[]
}

type Edge = [from: number, to: number] | [from: number, to: number, cx: number, cy: number]
export type PassiveMap = { points: MapPoint[]; edges: Edge[] }

export const DISC_RADIUS = 49

function colorOf(node: PassiveNode): string {
  const text = [node.name, ...node.stats].join(' ')
  if (/chaos|curse|wither/i.test(text)) return '#ac59be'
  if (/strength|life|melee|fire|armour|bleed|rage|stun/i.test(text)) return '#d75b40'
  if (/dexterity|projectile|bow|evasion|poison|accuracy|attack speed/i.test(text)) return '#65ae41'
  if (/intelligence|mana|energy|spell|lightning|cold|cast speed/i.test(text)) return '#508ed9'
  if (/minion|spirit/i.test(text)) return '#53b5ae'
  if (/critical|physical|damage/i.test(text)) return '#c29354'
  return '#87909c'
}

function frame(nodes: PassiveNode[], radius: number) {
  // As extremidades são assimétricas. Os inícios das classes delimitam o disco.
  const starts = nodes.filter((node) => node.kind === 'start' && !node.ascendancy)
  const anchors = starts.length >= 4 ? starts : nodes
  const xs = anchors.map((node) => node.x)
  const ys = anchors.map((node) => node.y)
  const x = (Math.min(...xs) + Math.max(...xs)) / 2
  const y = (Math.min(...ys) + Math.max(...ys)) / 2
  const scale = radius / Math.max(1, ...nodes.map((node) => Math.hypot(node.x - x, node.y - y)))
  return { scale, x: (value: number) => (value - x) * scale, y: (value: number) => (value - y) * scale }
}

export function buildPassiveMap(nodes: PassiveNode[], ascendancy: string | null, names: Record<string, string> = {}): PassiveMap {
  const valid = nodes.filter((node) => Number.isFinite(node.x) && Number.isFinite(node.y))
  const points: MapPoint[] = []
  const edges: Edge[] = []
  add(valid.filter((node) => !node.ascendancy), 480)
  if (ascendancy) add(valid.filter((node) => node.ascendancy === ascendancy), DISC_RADIUS - 6)
  return { points, edges }

  function add(all: PassiveNode[], radius: number) {
    if (!all.length) return
    const project = frame(all, radius)
    // Os inícios das classes só enquadram o disco: no centro fica apenas a ascensão ativa.
    const group = all.filter((node) => node.kind !== 'start' || node.ascendancy)
    const indices = new Map<number, number>()
    for (const node of group) {
      indices.set(node.id, points.length)
      points.push({
        id: node.id,
        x: project.x(node.x),
        y: project.y(node.y),
        size: node.kind === 'keystone' ? 3 : node.kind === 'small' ? 1 : 2,
        unit: project.scale,
        decor: node.decor || undefined,
        color: colorOf(node),
        name: passiveName(node, names),
        lines: spokenLines(node.stats),
      })
    }

    const seen = new Set<number>()
    const offset = points.length - group.length
    for (const node of group) {
      const i = indices.get(node.id)!
      const a = points[i]
      for (const id of node.links) {
        const j = indices.get(id)
        if (j === undefined || i === j || node.decor || group[j - offset].decor) continue
        const key = Math.min(i, j) * points.length + Math.max(i, j)
        if (seen.has(key)) continue
        seen.add(key)
        const other = group[j - offset]
        const b = points[j]
        // Curva declarada na conexão (como o PathOfBuilding desenha).
        let owner = node
        let target = other
        let radius = node.linkRadius?.[node.links.indexOf(id)] ?? 0
        if (!radius) {
          radius = other.linkRadius?.[other.links.indexOf(node.id)] ?? 0
          owner = other
          target = node
        }
        const dx = target.x - owner.x
        const dy = target.y - owner.y
        const dist = Math.hypot(dx, dy)
        if (radius && dist > 0 && dist < Math.abs(radius) * 2) {
          const perp = Math.sqrt(radius * radius - dist * dist / 4) * Math.sign(radius)
          edges.push([i, j, project.x(owner.x + dx / 2 + perp * (dy / dist)), project.y(owner.y + dy / 2 - perp * (dx / dist))])
        } else if (node.group !== undefined && node.group === other.group && node.orbit && node.orbit === other.orbit &&
            node.gx !== undefined && node.gy !== undefined) {
          edges.push([i, j, project.x(node.gx), project.y(node.gy)])
        } else {
          const central = node.kind === 'start' || other.kind === 'start' ||
            Math.min(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y)) < DISC_RADIUS * 2
          if (!node.ascendancy && central && Math.hypot(a.x - b.x, a.y - b.y) > 100) continue
          edges.push([i, j])
        }
      }
    }
  }
}
