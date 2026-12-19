/** Árvore de uma build importada por código do Path of Building. Tudo é lido neste computador. */
export type EndgameTree = {
  nodes: number[]
  className: string
  ascendancy: string
  level: number
  importedAt: number
}

/** O código vem em base64 "seguro para endereço". Devolve os bytes para o zlib abrir. */
export function pobBytes(code: string): Uint8Array | null {
  const clean = code.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (clean.length < 20 || !/^[A-Za-z0-9+/=]+$/.test(clean)) return null
  try {
    const binary = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4))
    return Uint8Array.from(binary, (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

const attr = (tag: string, name: string): string => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? ''

/** Lê o XML do Path of Building. Entre várias árvores, fica a com mais pontos: é a do fim da build. */
export function parsePobXml(xml: string): Omit<EndgameTree, 'importedAt'> | null {
  const build = /<Build\b[^>]*>/.exec(xml)?.[0] ?? ''
  const specs = [...xml.matchAll(/<Spec\b[^>]*>/g)].map((match) => match[0])
  let best: number[] = []
  for (const spec of specs) {
    const nodes = attr(spec, 'nodes').split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0)
    if (nodes.length > best.length) best = nodes
  }
  if (!best.length) return null
  return {
    nodes: [...new Set(best)],
    className: attr(build, 'className'),
    ascendancy: attr(build, 'ascendClassName'),
    level: Number(attr(build, 'level')) || 0,
  }
}
