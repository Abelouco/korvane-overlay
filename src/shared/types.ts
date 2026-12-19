import type { Language } from './i18n'
import type { GameId } from './games'
import type { PoeLive } from './poe'
import type { PoeGuide, PoeHud } from './poeGuide'

export type Tier = 'S' | 'A' | 'B' | 'C'

export type Champion = {
  id: string
  name: string
  cost: number
  icon: string
}

export type ItemInfo = {
  id: string
  name: string
  icon: string
}

export type ComponentInfo = {
  id: string
  name: string
  short: string
  icon: string
}

export type CompItem = {
  id: string
  name: string
  icon: string
}

export type CompUnit = {
  championId: string
  name: string
  cost: number
  icon: string
  carry: boolean
  items: CompItem[]
}

export type TraitStage = {
  name: string
  stage: number
}

export type AugmentAdvice = {
  name: string
  stance: 'take' | 'avoid'
}

export type Comp = {
  id: string
  name: string
  tier: Tier
  avgPlace: number
  games: number
  playstyle: string
  levelCue?: string
  traits: string[]
  traitStages?: TraitStage[]
  augments?: AugmentAdvice[]
  units: CompUnit[]
}

export type MetaSnapshot = {
  setLabel: string
  patchVersion: string
  updatedAt: number
  fetchedAt: number
  sourceName: string
  sourceUrl: string
  comps: Comp[]
  champions: Champion[]
  components: ComponentInfo[]
  items?: ItemInfo[]
}

export type BoardState = {
  championIds: string[]
  components: Record<string, number>
  pinnedCompId: string | null
}

export type ShopSighting = {
  slot: number
  championId: string
  name: string
  confidence: number
}

export type PublicSettings = {
  overlayEnabled: boolean
  screenRead: boolean
  previewMatch: boolean
  shopDx: number
  shopDy: number
  poeHud: PoeHud
  poeOpacity: number
  language: Language
}

export type SettingsPatch = {
  overlayEnabled?: boolean
  screenRead?: boolean
  previewMatch?: boolean
  shopDx?: number
  shopDy?: number
  poeHud?: PoeHud
  poeOpacity?: number
  language?: Language
}

export type Presence = {
  gameId: GameId | null
}

export type ScreenStatus = 'off' | 'waiting' | 'reading' | 'no-window' | 'no-icons'

export type AppState = {
  termsAccepted: boolean
  settings: PublicSettings
  presence: Presence
  meta: MetaSnapshot | null
  metaError: string | null
  metaLoading: boolean
  board: BoardState
  shop: ShopSighting[]
  screenStatus: ScreenStatus
  poe: PoeLive
  guide: PoeGuide
}

export function emptyBoard(): BoardState {
  return { championIds: [], components: {}, pinnedCompId: null }
}
