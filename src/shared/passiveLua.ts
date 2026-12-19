export type PassiveKind = 'small' | 'notable' | 'keystone' | 'jewel' | 'start'

export type PassiveNode = {
  id: number
  /** Código da passiva no arquivo .build. */
  key?: string
  name: string
  icon: string
  kind: PassiveKind
  ascendancy: string
  classes: string[]
  stats: string[]
  x: number
  y: number
  group?: number
  orbit?: number
  gx?: number
  gy?: number
  links: number[]
  /** Raio com sinal da curva de cada conexão (0 = reta), na mesma ordem de links. */
  linkRadius?: number[]
  switchable: boolean
  /** Só arte de fundo (maestria): não é passiva nem tem conexões. */
  decor?: boolean
}

const ICON_ROOT = 'https://cdn.poe2db.tw/image/'

/** O RePoE não tem os ícones da árvore. Um endereço dele, vindo do cache antigo, também é trocado. */
export function passiveIcon(path: string): string {
  const file = path.replace('https://repoe-fork.github.io/poe2/', '').replace(/^\/+/, '')
  if (!file || /^https?:/i.test(file)) return file
  return ICON_ROOT + file.replace(/\.(?:png|dds)$/i, '.webp')
}

export function nodesFromLua(source: string): PassiveNode[] {
  const parsed = parseLua(source)
  if (!parsed || typeof parsed !== 'object') return []
  const root = parsed as Record<string, unknown>
  const constants = record(root.constants)
  const radii = record(constants.orbitRadii)
  const slots = record(constants.skillsPerOrbit)
  const groups = record(root.groups)
  const nodes = record(root.nodes)
  const built: PassiveNode[] = []
  for (const raw of Object.values(nodes)) {
    const node = record(raw)
    const name = text(node.name)
    if (!name || /dnt|unused/i.test(name)) continue
    const id = number(node.skill)
    if (!id) continue
    const group = record(groups[String(number(node.group))])
    const orbit = number(node.orbit)
    const orbitIndex = number(node.orbitIndex)
    const radius = number(radii[String(orbit + 1)])
    const count = number(slots[String(orbit + 1)]) || 1
    const angle = (orbitIndex / count) * Math.PI * 2
    const gx = number(group.x)
    const gy = number(group.y)
    const hasGroup = Object.keys(group).length > 0
    const classes = stringList(node.classesStart)
    const ascendancy = text(node.ascendancyName)
    const stats = stringList(node.stats).flatMap((line) => line.split('\n').map((part) => part.trim()).filter(Boolean))
    const links: number[] = []
    const linkRadius: number[] = []
    for (const raw of objectList(node.connections)) {
      const link = record(raw)
      const target = number(link.id)
      if (target <= 0 || target === id || links.includes(target)) continue
      const bend = number(link.orbit)
      links.push(target)
      linkRadius.push(bend ? Math.sign(bend) * number(radii[String(Math.abs(bend) + 1)]) : 0)
    }
    const kind: PassiveKind = node.isKeystone === true
      ? 'keystone'
      : node.isJewelSocket === true
        ? 'jewel'
        : classes.length > 0
          ? 'start'
          : node.isNotable === true
            ? 'notable'
            : 'small'
    built.push({
      id,
      key: text(node.stringId),
      name,
      icon: passiveIcon(text(node.icon)),
      kind,
      ascendancy,
      classes,
      stats,
      x: hasGroup ? gx + Math.sin(angle) * radius : Number.NaN,
      y: hasGroup ? gy - Math.cos(angle) * radius : Number.NaN,
      group: number(node.group),
      orbit,
      gx,
      gy,
      links,
      linkRadius,
      switchable: node.isSwitchable === true,
      decor: node.isOnlyImage === true,
    })
  }
  // Maestrias só de imagem não ligam passivas: tira as conexões delas.
  const decor = new Set(built.filter((node) => node.decor).map((node) => node.id))
  for (const node of built) {
    if (node.decor) {
      node.links = []
      node.linkRadius = []
      continue
    }
    const keep = node.links.map((link) => !decor.has(link))
    node.linkRadius = node.linkRadius?.filter((_, i) => keep[i])
    node.links = node.links.filter((_, i) => keep[i])
  }
  return built
}

export function parseLua(source: string): unknown {
  let index = 0
  skip()
  if (source.startsWith('return', index)) {
    index += 6
    skip()
  }
  const value = readValue()
  return value

  function skip(): void {
    while (index < source.length) {
      const char = source[index]
      if (char === ' ' || char === '\n' || char === '\r' || char === '\t' || char === ',') {
        index += 1
        continue
      }
      if (char === '-' && source[index + 1] === '-') {
        while (index < source.length && source[index] !== '\n') index += 1
        continue
      }
      break
    }
  }

  function readValue(): unknown {
    skip()
    const char = source[index]
    if (char === '{') return readTable()
    if (char === '"') return readString()
    if (char === '-' || (char >= '0' && char <= '9')) return readNumber()
    if (source.startsWith('true', index)) {
      index += 4
      return true
    }
    if (source.startsWith('false', index)) {
      index += 5
      return false
    }
    if (source.startsWith('nil', index)) {
      index += 3
      return null
    }
    throw new Error(`Lua ilegível na posição ${index}`)
  }

  function readTable(): Record<string, unknown> {
    index += 1
    const table: Record<string, unknown> = {}
    let ordinal = 1
    while (index < source.length) {
      skip()
      if (source[index] === '}') {
        index += 1
        return table
      }
      let key = ''
      if (source[index] === '[') {
        index += 1
        const keyValue = readValue()
        skip()
        if (source[index] !== ']') throw new Error(`Lua sem ] na posição ${index}`)
        index += 1
        key = String(keyValue)
      } else {
        const start = index
        while (index < source.length && /[A-Za-z0-9_]/.test(source[index])) index += 1
        key = source.slice(start, index)
        if (!key) {
          key = String(ordinal)
          ordinal += 1
          table[key] = readValue()
          continue
        }
      }
      skip()
      if (source[index] !== '=') throw new Error(`Lua sem = na posição ${index}`)
      index += 1
      table[key] = readValue()
    }
    throw new Error('Tabela Lua sem fim')
  }

  function readString(): string {
    index += 1
    let value = ''
    while (index < source.length) {
      const char = source[index]
      if (char === '\\') {
        const next = source[index + 1]
        value += next === 'n' ? '\n' : next === 't' ? '\t' : (next ?? '')
        index += 2
        continue
      }
      if (char === '"') {
        index += 1
        return value
      }
      value += char
      index += 1
    }
    throw new Error('String Lua sem fim')
  }

  function readNumber(): number {
    const match = /-?[0-9.]+(?:[eE][+-]?[0-9]+)?/y
    match.lastIndex = index
    const found = match.exec(source)
    index = found ? match.lastIndex : index + 1
    return Number(found?.[0])
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function number(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function objectList(value: unknown): unknown[] {
  return Object.entries(record(value))
    .filter(([key]) => /^\d+$/.test(key))
    .sort((left, right) => Number(left[0]) - Number(right[0]))
    .map(([, item]) => item)
}

function stringList(value: unknown): string[] {
  return objectList(value).filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}
