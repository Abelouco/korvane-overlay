import type { PoeLadder } from '../shared/poeGuide'

// Endereço público documentado em https://poe.ninja/docs/api. A primeira liga da lista é a atual.
const LEAGUES = 'https://poe.ninja/poe2/api/economy/leagues'
const FRESH_MS = 60 * 60 * 1000

let current: PoeLadder | null = null
let flight: Promise<PoeLadder | null> | null = null

/** Liga atual. Só busca quando a página pede, e no máximo uma vez por hora. */
export async function readLadder(): Promise<PoeLadder | null> {
  if (current && Date.now() - current.readAt < FRESH_MS) return current
  flight ??= fetchLadder().finally(() => {
    flight = null
  })
  return (await flight) ?? current
}

let league: { name: string; readAt: number } | null = null

/** Nome da liga atual, buscado no máximo uma vez por hora. */
export async function readLeague(): Promise<string | null> {
  if (league && Date.now() - league.readAt < FRESH_MS) return league.name
  try {
    const response = await fetch(LEAGUES, {
      headers: { 'user-agent': 'KorvaneOverlay/0.4' },
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) return league?.name ?? null
    const list = (await response.json()) as { name?: unknown }[] | null
    const name = Array.isArray(list) ? list[0]?.name : null
    if (typeof name === 'string' && name) league = { name, readAt: Date.now() }
  } catch {
    // Sem internet, vale a última liga conhecida.
  }
  return league?.name ?? null
}

// O poe.ninja só libera a terceiros as consultas de economia. A lista de classes mais jogadas
// vinha de uma consulta interna dele, então agora só o nome da liga atual é lido.
async function fetchLadder(): Promise<PoeLadder | null> {
  const name = await readLeague()
  if (!name) return null
  current = { league: name, total: 0, readAt: Date.now(), classes: [] }
  return current
}
