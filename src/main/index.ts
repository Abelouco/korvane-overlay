import { t } from '../shared/i18n'
import { loadWindowState, trackWindowState } from './windowState'
import { app, BrowserWindow, globalShortcut, ipcMain, nativeImage, screen, shell, Tray, Menu } from 'electron'
import { join } from 'node:path'
import { POE_HOTKEYS, type PoeAction, type PoeHotkeyId, type PoeView } from '../shared/poeGuide'
import type { SettingsPatch } from '../shared/types'
import { AppStore } from './store'
import { applyUpdate, getUpdateStatus, startUpdates, stopUpdates } from './update'
import { allowWebPages } from './webPages'
import { getTreeAtlas, registerTreeScheme, saveTreeAtlas, serveTreeScheme } from './poeTreeAtlas'

registerTreeScheme()

const ALLOWED_LINKS = [
  'https://www.metatft.com/',
  'https://op.gg/tft',
  'https://mobalytics.gg/tft',
  'https://tftacademy.com/',
  'https://poe.ninja/poe2/',
  'https://maxroll.gg/poe2',
  'https://mobalytics.gg/poe-2',
  'https://pathofexile2guide.com/',
  'https://pathofexile2.com/',
  'https://www.pathofexile.com/',
]

let dashboard: BrowserWindow | null = null
let overlay: BrowserWindow | null = null
let tray: Tray | null = null
let store: AppStore
let quitting = false

app.disableHardwareAcceleration()
app.setAppUserModelId('com.korvane.overlay')

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) app.quit()

app.on('second-instance', () => {
  showDashboard()
})

app.whenReady().then(async () => {
  serveTreeScheme()
  store = new AppStore({
    broadcast: (state) => {
      for (const win of [dashboard, overlay]) {
        if (win && !win.isDestroyed()) win.webContents.send('state', state)
      }
    },
    broadcastTft: (view) => {
      for (const win of [dashboard, overlay]) {
        if (win && !win.isDestroyed()) win.webContents.send('tft', view)
      }
    },
    showOverlay: () => {
      if (!overlay || overlay.isDestroyed()) return
      if (!overlay.isVisible()) overlay.showInactive()
    },
    hideOverlay: () => overlay?.hide(),
    placePoe: (view, height) => placePoe(view, height),
    bindPoeKeys: (on) => bindPoeKeys(on),
    showDashboard: () => showDashboard(),
  })
  createDashboard()
  createTray()
  bindIpc()
  await store.settings.load()
  createOverlay()
  await store.init()
  startUpdates({
    broadcast: (status) => {
      for (const win of [dashboard, overlay]) {
        if (win && !win.isDestroyed()) win.webContents.send('update', status)
      }
      renderTray()
    },
    reload: () => {
      for (const win of [dashboard, overlay]) {
        if (win && !win.isDestroyed()) win.webContents.reload()
      }
    },
    relaunch: () => {
      quitting = true
      app.relaunch()
      app.quit()
    },
  })
  void store.pollPresence()
  setInterval(() => void store.pollPresence(), 2500)
  setInterval(() => void store.pollRiot(), 3000)
  setInterval(() => void store.pollScreen(), 3000)
  setInterval(() => void store.pollPoe(), 1000)
  setInterval(() => void store.refreshMeta(), 20 * 60 * 1000)
})

app.on('will-quit', () => {
  stopUpdates()
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (!tray) app.quit()
})

function createDashboard(): void {
  const last = loadWindowState()
  dashboard = new BrowserWindow({
    width: last?.bounds.width ?? 1120,
    height: last?.bounds.height ?? 780,
    x: last?.bounds.x,
    y: last?.bounds.y,
    minWidth: 920,
    minHeight: 640,
    title: 'Korvane Overlay',
    backgroundColor: '#05070d',
    frame: false,
    autoHideMenuBar: true,
    show: false,
    icon: iconPath(),
    webPreferences: { ...webPreferences(), webviewTag: true },
  })
  allowWebPages(dashboard, openOutside, () => void store.poeAct({ type: 'builds-refresh' }))
  trackWindowState(dashboard)
  dashboard.once('ready-to-show', () => {
    if (last?.maximized) dashboard?.maximize()
    dashboard?.show()
  })
  const sendMaximized = (on: boolean): void => {
    if (dashboard && !dashboard.isDestroyed()) dashboard.webContents.send('window:maximized', on)
  }
  dashboard.webContents.on('did-finish-load', () => sendMaximized(Boolean(dashboard?.isMaximized())))
  dashboard.on('maximize', () => sendMaximized(true))
  dashboard.on('unmaximize', () => sendMaximized(false))
  dashboard.on('closed', () => {
    dashboard = null
  })
  dashboard.on('close', (event) => {
    if (tray && dashboard && !quitting) {
      event.preventDefault()
      dashboard.hide()
    }
  })
  load(dashboard, 'app')
}

function createOverlay(): void {
  const bounds = store?.settings.value.overlayBounds
  overlay = new BrowserWindow({
    width: bounds?.width ?? 400,
    height: bounds?.height ?? 720,
    minWidth: 340,
    minHeight: 280,
    x: bounds?.x,
    y: bounds?.y,
    title: 'Korvane Overlay',
    frame: false,
    transparent: true,
    resizable: true,
    hasShadow: false,
    skipTaskbar: true,
    show: false,
    alwaysOnTop: true,
    webPreferences: webPreferences(),
  })
  overlay.setAlwaysOnTop(true, 'screen-saver')
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  overlay.on('moved', saveOverlayBounds)
  overlay.on('resized', saveOverlayBounds)
  load(overlay, 'overlay')
}

function createTray(): void {
  const image = nativeImage.createFromPath(iconPath())
  const trayImage = image.isEmpty() ? nativeImage.createEmpty() : image.resize({ width: 32, height: 32 })
  tray = new Tray(trayImage)
  renderTray()
  tray.on('double-click', () => showDashboard())
}

function renderTray(): void {
  if (!tray) return
  const update = getUpdateStatus()
  const version = update.currentLabel ? `Korvane Overlay · ${update.currentLabel}` : 'Korvane Overlay'
  tray.setToolTip(version)
  const updateItems: Electron.MenuItemConstructorOptions[] = []
  if (update.phase === 'ready') {
    updateItems.push(
      { label: t('Atualizar para {version}', { version: update.nextLabel ?? update.nextVersion ?? t('a versão nova') }), click: () => void applyUpdate() },
      { type: 'separator' },
    )
  } else if (update.phase === 'preparing' || update.phase === 'installing') {
    updateItems.push({ label: t('Preparando atualização…'), enabled: false }, { type: 'separator' })
  } else if (update.phase === 'error') {
    updateItems.push({ label: t('Tentar a atualização de novo'), click: () => void applyUpdate() }, { type: 'separator' })
  }
  tray.setContextMenu(
    Menu.buildFromTemplate([
      ...updateItems,
      { label: t('Abrir'), click: () => showDashboard() },
      { label: t('Mostrar overlay'), click: () => store.showOverlay() },
      { type: 'separator' },
      { label: t('Sair'), click: () => quit() },
    ]),
  )
}

function bindIpc(): void {
  ipcMain.handle('state:get', () => store.snapshot())
  ipcMain.handle('update:get', () => getUpdateStatus())
  ipcMain.handle('update:apply', () => applyUpdate())
  ipcMain.handle('tft:get', () => store.tftView())
  ipcMain.handle('tft:refresh', () => store.refreshTft())
  ipcMain.handle('terms:accept', () => store.acceptTerms())
  ipcMain.handle('settings:save', async (_event, patch: SettingsPatch) => {
    await store.saveSettings(patch)
    if (patch.language) renderTray()
  })
  ipcMain.handle('meta:refresh', () => store.refreshMeta(true))
  ipcMain.handle('board:toggle', (_event, championId: string) => store.toggleChampion(championId))
  ipcMain.handle('board:component', (_event, componentId: string) => store.cycleComponent(componentId))
  ipcMain.handle('board:pin', (_event, compId: string) => store.pin(compId))
  ipcMain.handle('board:clear', () => store.clearBoard())
  ipcMain.handle('shop:nudge', (_event, axis: 'x' | 'y', delta: number) => store.nudgeShop(axis, delta))
  ipcMain.handle('poe:act', (_event, action: PoeAction) => store.poeAct(action))
  ipcMain.handle('poe:passive-map', () => store.poe.getPassiveMap())
  ipcMain.handle('poe:tree-atlas', () => getTreeAtlas())
  ipcMain.handle('poe:tree-atlas-save', (_event, key: string, files: { name: string; data: ArrayBuffer }[]) => saveTreeAtlas(key, files))
  ipcMain.handle('overlay:show', () => store.showOverlay())
  ipcMain.handle('shell:open', (_event, url: string) => openOutside(url))
  ipcMain.on('window:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })
  ipcMain.on('window:maximize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win || win === overlay) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
  ipcMain.on('window:close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win === overlay) store.closeOverlay()
    else win?.close()
  })
  ipcMain.on('window:dashboard', () => showDashboard())
  ipcMain.on('window:quit', () => quit())
}

function showDashboard(): void {
  if (!dashboard || dashboard.isDestroyed()) createDashboard()
  dashboard?.show()
  dashboard?.focus()
}

const POE_WIDTH = { strip: 330, panel: 380 }
const MARGIN = 12

let parkedOverlay: Electron.Rectangle | null = null
let poeView: PoeView | null = null
let ignoreBoundsUntil = 0

/** O Path of Exile 2 usa a mesma janela com outro tamanho e outra posição. `null` devolve a do Teamfight Tactics. */
function placePoe(view: PoeView | null, height: number): void {
  if (!overlay || overlay.isDestroyed()) return
  if (view === null) {
    poeView = null
    if (!parkedOverlay) return
    const previous = parkedOverlay
    parkedOverlay = null
    overlay.hide()
    ignoreBoundsUntil = Date.now() + 500
    overlay.setMinimumSize(340, 280)
    overlay.setResizable(true)
    overlay.setBounds(previous)
    applyMouse()
    return
  }
  if (!parkedOverlay) {
    parkedOverlay = overlay.getBounds()
    overlay.setMinimumSize(240, 48)
    overlay.setResizable(false)
  }
  const changed = view !== poeView
  poeView = view
  if (view === 'hidden') {
    if (overlay.isVisible()) overlay.hide()
    return
  }
  const anchor = store.settings.value.poePosition ?? defaultAnchor()
  const area = screen.getDisplayNearestPoint(anchor).workArea
  const size = { width: POE_WIDTH[view], height: Math.min(area.height - MARGIN * 2, Math.round(height)) }
  const next = {
    x: between(anchor.x, area.x, area.x + area.width - size.width),
    y: between(anchor.y, area.y, area.y + area.height - size.height),
    ...size,
  }
  const now = overlay.getBounds()
  if (now.x !== next.x || now.y !== next.y || now.width !== next.width || now.height !== next.height) {
    ignoreBoundsUntil = Date.now() + 500
    overlay.setBounds(next)
  }
  if (changed) applyMouse()
  if (!overlay.isVisible()) overlay.showInactive()
}

function defaultAnchor(): Electron.Point {
  const area = screen.getPrimaryDisplay().workArea
  return { x: area.x + 16, y: area.y + Math.round(area.height * 0.2) }
}

function between(value: number, min: number, max: number): number {
  return Math.round(Math.max(min, Math.min(max, value)))
}

/** A faixa nunca segura o mouse. O painel segura. */
function applyMouse(): void {
  if (!overlay || overlay.isDestroyed()) return
  overlay.setIgnoreMouseEvents(poeView === 'strip', { forward: true })
}

function bindPoeKeys(on: boolean): PoeHotkeyId[] {
  const run: Record<PoeHotkeyId, () => void> = {
    panel: () => store.poe.togglePanel(),
  }
  const blocked: PoeHotkeyId[] = []
  for (const { id, accelerator } of POE_HOTKEYS) {
    if (globalShortcut.isRegistered(accelerator)) globalShortcut.unregister(accelerator)
    if (on && !globalShortcut.register(accelerator, run[id])) blocked.push(id)
  }
  return blocked
}

function saveOverlayBounds(): void {
  if (!overlay || overlay.isDestroyed() || Date.now() < ignoreBoundsUntil) return
  const bounds = overlay.getBounds()
  if (parkedOverlay) void store.settings.savePoe({ poePosition: { x: bounds.x, y: bounds.y } })
  else void store.settings.saveBounds(bounds)
}

function load(win: BrowserWindow, hash: string): void {
  const devUrl = process.env.ELECTRON_RENDERER_URL
  if (devUrl) void win.loadURL(`${devUrl}#/${hash}`)
  else void win.loadFile(join(__dirname, '../renderer/index.html'), { hash: `/${hash}` })
  win.webContents.on('did-finish-load', () => {
    if (!store) return
    win.webContents.send('state', store.snapshot())
    win.webContents.send('tft', store.tftView())
    win.webContents.send('update', getUpdateStatus())
  })
}

function openOutside(url: string): void {
  if (ALLOWED_LINKS.some((allowed) => url.startsWith(allowed))) void shell.openExternal(url)
}

function webPreferences(): Electron.WebPreferences {
  return {
    preload: join(__dirname, '../preload/index.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false,
  }
}

function iconPath(): string {
  return join(app.getAppPath(), 'koverlay.png')
}

function quit(): void {
  quitting = true
  app.quit()
}
