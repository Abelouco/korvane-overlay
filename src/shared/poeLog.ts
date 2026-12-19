// O registro do cliente (Client.txt) é texto que o próprio jogo escreve. Só leitura.
// Conversa de jogador não vira evento: a linha do sistema começa com "] : ".

export type PoeLogEvent =
  | { kind: 'area'; at: number; id: string; level: number }
  | { kind: 'scene'; at: number; name: string }
  | { kind: 'level'; at: number; name: string; className: string; level: number }
  | { kind: 'death'; at: number; name: string }
  | { kind: 'other'; at: number; name: string }
  | { kind: 'passive'; at: number; key: string; name: string; on: boolean }
  | { kind: 'login'; at: number }

export type PoeCharacter = {
  name: string
  className: string
  level: number
}

/** Pontos de uma vida do personagem. Nome repetido com nível menor é outro personagem. */
export type PoeLife = { level: number; points: string[] }

type PassiveStep = { key: string; on: boolean }

export type PoeLogState = {
  areaId: string | null
  areaLevel: number
  areaSince: number
  sceneName: string | null
  characters: PoeCharacter[]
  others: string[]
  deaths: Record<string, number>
  lives: Record<string, PoeLife>
  /** Nome oficial de cada passiva, no idioma do cliente. */
  passiveNames: Record<string, string>
  /** Pontos gastos desde a última entrada, enquanto ninguém subiu de nível para dizer de quem são. */
  loose: PassiveStep[]
  /** Dono da sessão atual, quando já se sabe. */
  session: string | null
  /** Último personagem que subiu de nível. */
  latest: string | null
  passiveAt: number
}

const STAMP = /^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2}) \d+ [0-9a-f]+ \[[A-Z]+ Client \d+\] (.*)$/
const AREA = /^Generating level (\d{1,3}) area "([A-Za-z0-9_]{1,80})" with seed \d+$/
const SCENE = /^\[SCENE\] Set Source \[(.{1,80})\]$/
const LEVEL = /^: ([^\s:(),]{2,40}) \(([^)]{2,40})\) (?:chegou ao nível|is now level) (\d{1,3})\.?$/
const DEATH = /^: ([^\s:(),]{2,40}) (?:morreu|has been slain)\.$/
const PASSIVE = /^Successfully (un)?allocated passive skill id: ([A-Za-z0-9_]{1,80}), name: (.{0,120})$/
const LOGIN = /^Async connecting to \S*login\S*$/
const USEFUL = /] : |Generating level|\[SCENE]|passive skill id|Async connecting/
const OTHER = /^: ([^\s:(),]{2,40}) (?:entrou na área|saiu da área|has joined the area|has left the area)\.$/

export function emptyPoeLog(): PoeLogState {
  return { areaId: null, areaLevel: 0, areaSince: 0, sceneName: null, characters: [], others: [], deaths: {}, lives: {}, passiveNames: {}, loose: [], session: null, latest: null, passiveAt: 0 }
}

export function parseLogLine(line: string): PoeLogEvent | null {
  const stamp = line.replace(/\r$/, '').match(STAMP)
  if (!stamp) return null
  const at = new Date(+stamp[1], +stamp[2] - 1, +stamp[3], +stamp[4], +stamp[5], +stamp[6]).getTime()
  const body = stamp[7]
  const area = body.match(AREA)
  if (area) return { kind: 'area', at, level: Number(area[1]), id: area[2] }
  const scene = body.match(SCENE)
  if (scene) {
    const name = scene[1].trim()
    // "(null)", "(unknown)" e "Ato 1" são o mapa e a tela de carregamento, não uma zona.
    if (/^\((?:null|unknown)\)$/.test(name) || /^(?:ato|act) \d+$/i.test(name)) return null
    return { kind: 'scene', at, name }
  }
  const level = body.match(LEVEL)
  if (level) return { kind: 'level', at, name: level[1], className: level[2], level: Number(level[3]) }
  const death = body.match(DEATH)
  if (death) return { kind: 'death', at, name: death[1] }
  const other = body.match(OTHER)
  if (other) return { kind: 'other', at, name: other[1] }
  const passive = body.match(PASSIVE)
  if (passive) return { kind: 'passive', at, key: passive[2], name: passive[3].trim(), on: !passive[1] }
  if (LOGIN.test(body)) return { kind: 'login', at }
  return null
}

export function applyLogEvent(state: PoeLogState, event: PoeLogEvent): PoeLogState {
  if (event.kind === 'area') {
    return { ...state, areaId: event.id, areaLevel: event.level, areaSince: event.at, sceneName: null, deaths: {} }
  }
  if (event.kind === 'scene') return state.sceneName === event.name ? state : { ...state, sceneName: event.name }
  if (event.kind === 'death') {
    return { ...state, deaths: { ...state.deaths, [event.name]: (state.deaths[event.name] ?? 0) + 1 } }
  }
  if (event.kind === 'other') {
    if (state.others.includes(event.name)) return state
    return { ...state, others: [...state.others, event.name].slice(-400) }
  }
  if (event.kind === 'passive') return spend(state, event)
  if (event.kind === 'login') return { ...settle(state), session: null }
  const rest = state.characters.filter((entry) => entry.name !== event.name)
  const next = { name: event.name, className: event.className, level: event.level }
  return levelUp({ ...state, characters: [next, ...rest].slice(0, 40) }, event.name, event.level)
}

function spend(state: PoeLogState, event: PoeLogEvent & { kind: 'passive' }): PoeLogState {
  const step = { key: event.key, on: event.on }
  const passiveNames = event.name ? { ...state.passiveNames, [event.key]: event.name } : state.passiveNames
  const next = { ...state, passiveNames, passiveAt: event.at }
  if (state.session === null) return { ...next, loose: [...state.loose, step] }
  return { ...next, lives: withSteps(state.lives, state.session, [step]) }
}

function levelUp(state: PoeLogState, name: string, level: number): PoeLogState {
  if (state.others.includes(name)) return state
  const known = state.lives[name]
  const reborn = known !== undefined && level <= known.level
  const lives = { ...state.lives, [name]: { level, points: known && !reborn ? known.points : [] } }
  // Outra pessoa do grupo também pode subir de nível. A sessão já tem dono.
  if (state.session !== null && state.session !== name) return { ...state, lives }
  return { ...state, lives: withSteps(lives, name, state.loose), loose: [], session: name, latest: name }
}

/** Sem subida de nível na sessão, os pontos ficam com o último personagem conhecido. */
function settle(state: PoeLogState): PoeLogState {
  if (state.loose.length === 0 || state.latest === null) return { ...state, loose: [] }
  return { ...state, lives: withSteps(state.lives, state.latest, state.loose), loose: [] }
}

function withSteps(lives: Record<string, PoeLife>, name: string, steps: PassiveStep[]): Record<string, PoeLife> {
  if (steps.length === 0) return lives
  const life = lives[name] ?? { level: 1, points: [] }
  let points = life.points
  for (const step of steps) {
    points = points.filter((key) => key !== step.key)
    if (step.on) points = [...points, step.key]
  }
  return { ...lives, [name]: { ...life, points } }
}

/** Pontos na ordem em que foram gastos. `guessed` avisa que a sessão ainda não provou de quem são. */
export function pointsOf(state: PoeLogState, name: string | null): { keys: string[]; guessed: boolean } {
  if (name === null) return { keys: [], guessed: false }
  const mine = state.session === null && name === state.latest && state.loose.length > 0
  const lives = mine ? withSteps(state.lives, name, state.loose) : state.lives
  return { keys: lives[name]?.points ?? [], guessed: mine }
}

export function readLog(state: PoeLogState, chunk: string): PoeLogState {
  let next = state
  for (const line of chunk.split('\n')) {
    if (!USEFUL.test(line)) continue
    const event = parseLogLine(line)
    if (event) next = applyLogEvent(next, event)
  }
  return next
}

/** O registro não diz quem é você. Quem "entrou na área" é outra pessoa; sobra quem subiu de nível por último. */
export function ownCharacters(state: PoeLogState): PoeCharacter[] {
  return state.characters.filter((entry) => !state.others.includes(entry.name))
}

export function currentCharacter(state: PoeLogState, picked: string | null): PoeCharacter | null {
  const chosen = picked ? state.characters.find((entry) => entry.name === picked) : null
  return chosen ?? ownCharacters(state)[0] ?? null
}
