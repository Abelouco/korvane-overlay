import type { EndgameTree } from './poePob'
import { adviseRoutes, type PassiveView } from './passiveRoute'

import type { PoeCharacter } from './poeLog'

export type PoeTab = 'rota' | 'passivas' | 'build' | 'fim'
export type PoeView = 'hidden' | 'strip' | 'panel'
/** Quando a faixa aparece: ao entrar numa zona, sempre, ou só com o painel aberto pela tecla. */
export type PoeHud = 'zone' | 'always' | 'key'

export type PoeHotkeyId = 'panel'
export type PoeHotkey = { id: PoeHotkeyId; keys: string; label: string; accelerator: string }

export const POE_HOTKEYS: PoeHotkey[] = [
  { id: 'panel', keys: 'Ctrl+Shift+K', label: 'abrir ou fechar o painel', accelerator: 'CommandOrControl+Shift+K' },
]

export type BuildGemView = { name: string; icon: string; note: string }

export type BuildView = {
  file: string
  name: string
  author: string
  ascendancy: string
  description: string
  level: number
  skills: (BuildGemView & { id: string; supports: BuildGemView[] })[]
  slots: { label: string; unique: string; note: string }[]
  passives: { points: number; names: string[] }
  next: { level: number; lines: string[] } | null
}

export type PoeBuildFile = { file: string; name: string; ok: boolean }

export type PoeLadder = {
  league: string
  total: number
  readAt: number
  classes: { name: string; share: number; trend: number }[]
}

export type PoeFocus = { id: string; name: string; icon: string }

export type PoeGuide = {
  log: 'unknown' | 'missing' | 'ready'
  characters: PoeCharacter[]
  character: PoeCharacter | null
  picked: boolean
  /** Outro personagem seu subiu de nível depois do escolhido. */
  suggestion: string | null
  zoneId: string | null
  areaLevel: number
  sceneName: string | null
  deaths: number
  rewards: string[]
  focus: PoeFocus | null
  passives: PassiveView
  buildFolder: string
  builds: PoeBuildFile[]
  build: BuildView | null
  prices: PoePrices | null
  busy: boolean
  tab: PoeTab
  view: PoeView
  pinned: boolean
  blockedKeys: PoeHotkeyId[]
  ladder: PoeLadder | null
  ladderError: boolean
  /** Árvores das builds de Endgame importadas por código do Path of Building. */
  endgame: Record<string, EndgameTree>
  endgameError: { build: string; text: string } | null
  /** Última build enviada ao Build Planner do jogo. */
  plannerSent: string | null
}

export type PoeAction =
  | { type: 'tab'; tab: PoeTab }
  | { type: 'panel'; open: boolean }
  | { type: 'hover'; on: boolean }
  | { type: 'height'; value: number }
  | { type: 'reward'; id: string; done: boolean }
  | { type: 'character'; name: string | null }
  | { type: 'prices'; category: PriceCategory; force?: boolean }
  | { type: 'build'; file: string | null }
  | { type: 'builds-refresh' }
  | { type: 'builds-folder' }
  | { type: 'focus'; id: string | null }
  | { type: 'ladder' }
  | { type: 'pob'; build: string; code: string | null }
  | { type: 'planner'; build: string }

export function emptyPassives(): PassiveView {
  return adviseRoutes({
    nodes: [], keys: [], guessed: false, names: {}, className: null, level: null,
  })
}

export function emptyPoeGuide(): PoeGuide {
  return {
    log: 'unknown',
    characters: [],
    character: null,
    picked: false,
    suggestion: null,
    zoneId: null,
    areaLevel: 0,
    sceneName: null,
    deaths: 0,
    rewards: [],
    focus: null,
    passives: emptyPassives(),
    buildFolder: '',
    builds: [],
    build: null,
    prices: null,
    busy: false,
    tab: 'rota',
    view: 'hidden',
    pinned: false,
    blockedKeys: [],
    ladder: null,
    ladderError: false,
    endgame: {},
    endgameError: null,
    plannerSent: null,
  }
}

/** Categorias da consulta de economia do poe.ninja (https://poe.ninja/docs/api). */
export const PRICE_CATEGORIES = [
  { id: 'Currency', label: 'Moedas', source: 'exchange' },
  { id: 'Fragments', label: 'Fragmentos', source: 'exchange' },
  { id: 'UncutGems', label: 'Gemas brutas', source: 'exchange' },
  { id: 'LineageSupportGems', label: 'Gemas de linhagem', source: 'exchange' },
  { id: 'UniqueWeapons', label: 'Armas únicas', source: 'item' },
  { id: 'UniqueArmours', label: 'Armaduras únicas', source: 'item' },
  { id: 'UniqueAccessories', label: 'Acessórios únicos', source: 'item' },
  { id: 'UniqueJewels', label: 'Joias únicas', source: 'item' },
] as const

export type PriceCategory = (typeof PRICE_CATEGORIES)[number]['id']

export type PoePriceRow = { name: string; icon: string; value: number; detail: string }

export type PoePrices = {
  league: string | null
  category: PriceCategory
  /** Moeda em que `value` está, como o poe.ninja informa. */
  unit: string
  readAt: number
  rows: PoePriceRow[]
  busy: boolean
  error: string | null
}
