import type { AtlasManifest } from './treeAtlas'
import type { PassiveMap } from './passiveMap'
import type { PoeAction } from './poeGuide'
import type { TftView } from './tft'
import type { AppState, SettingsPatch } from './types'
import type { UpdateStatus } from './update'

export type KorvaneApi = {
  getState: () => Promise<AppState>
  onState: (callback: (state: AppState) => void) => () => void
  getTft: () => Promise<TftView>
  onTft: (callback: (view: TftView) => void) => () => void
  refreshTft: () => Promise<void>
  acceptTerms: () => Promise<void>
  saveSettings: (patch: SettingsPatch) => Promise<void>
  refreshMeta: () => Promise<void>
  toggleChampion: (championId: string) => Promise<void>
  cycleComponent: (componentId: string) => Promise<void>
  pinComp: (compId: string) => Promise<void>
  clearBoard: () => Promise<void>
  nudgeShop: (axis: 'x' | 'y', delta: number) => Promise<void>
  poeAct: (action: PoeAction) => Promise<void>
  getPassiveMap: () => Promise<PassiveMap>
  getTreeAtlas: () => Promise<AtlasManifest | null>
  saveTreeAtlas: (key: string, files: { name: string; data: ArrayBuffer }[]) => Promise<AtlasManifest | null>
  showOverlay: () => Promise<void>
  openExternal: (url: string) => Promise<void>
  minimize: () => void
  maximize: () => void
  onMaximized: (callback: (on: boolean) => void) => () => void
  close: () => void
  showDashboard: () => void
  quit: () => void
  getUpdate: () => Promise<UpdateStatus>
  onUpdate: (callback: (status: UpdateStatus) => void) => () => void
  applyUpdate: () => Promise<void>
}
