import { contextBridge, ipcRenderer } from 'electron'
import type { KorvaneApi } from '../shared/bridge'
import type { PoeAction } from '../shared/poeGuide'
import type { TftView } from '../shared/tft'
import type { UpdateStatus } from '../shared/update'
import type { AppState, SettingsPatch } from '../shared/types'

const api: KorvaneApi = {
  getState: (): Promise<AppState> => ipcRenderer.invoke('state:get'),
  onState: (callback: (state: AppState) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: AppState): void => callback(state)
    ipcRenderer.on('state', listener)
    return () => ipcRenderer.removeListener('state', listener)
  },
  getTft: (): Promise<TftView> => ipcRenderer.invoke('tft:get'),
  onTft: (callback: (view: TftView) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, view: TftView): void => callback(view)
    ipcRenderer.on('tft', listener)
    return () => ipcRenderer.removeListener('tft', listener)
  },
  refreshTft: (): Promise<void> => ipcRenderer.invoke('tft:refresh'),
  acceptTerms: (): Promise<void> => ipcRenderer.invoke('terms:accept'),
  saveSettings: (patch: SettingsPatch): Promise<void> => ipcRenderer.invoke('settings:save', patch),
  refreshMeta: (): Promise<void> => ipcRenderer.invoke('meta:refresh'),
  toggleChampion: (championId: string): Promise<void> => ipcRenderer.invoke('board:toggle', championId),
  cycleComponent: (componentId: string): Promise<void> => ipcRenderer.invoke('board:component', componentId),
  pinComp: (compId: string): Promise<void> => ipcRenderer.invoke('board:pin', compId),
  clearBoard: (): Promise<void> => ipcRenderer.invoke('board:clear'),
  nudgeShop: (axis: 'x' | 'y', delta: number): Promise<void> => ipcRenderer.invoke('shop:nudge', axis, delta),
  poeAct: (action: PoeAction): Promise<void> => ipcRenderer.invoke('poe:act', action),
  getPassiveMap: () => ipcRenderer.invoke('poe:passive-map'),
  getTreeAtlas: () => ipcRenderer.invoke('poe:tree-atlas'),
  saveTreeAtlas: (key: string, files: { name: string; data: ArrayBuffer }[]) => ipcRenderer.invoke('poe:tree-atlas-save', key, files),
  showOverlay: (): Promise<void> => ipcRenderer.invoke('overlay:show'),
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open', url),
  minimize: (): void => ipcRenderer.send('window:minimize'),
  maximize: (): void => ipcRenderer.send('window:maximize'),
  onMaximized: (callback: (on: boolean) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, on: boolean): void => callback(on)
    ipcRenderer.on('window:maximized', listener)
    return () => ipcRenderer.removeListener('window:maximized', listener)
  },
  close: (): void => ipcRenderer.send('window:close'),
  showDashboard: (): void => ipcRenderer.send('window:dashboard'),
  quit: (): void => ipcRenderer.send('window:quit'),
  getUpdate: (): Promise<UpdateStatus> => ipcRenderer.invoke('update:get'),
  onUpdate: (callback: (status: UpdateStatus) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: UpdateStatus): void => callback(status)
    ipcRenderer.on('update', listener)
    return () => ipcRenderer.removeListener('update', listener)
  },
  applyUpdate: (): Promise<void> => ipcRenderer.invoke('update:apply'),
}

contextBridge.exposeInMainWorld('korvane', api)

export type { KorvaneApi }
