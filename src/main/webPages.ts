import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { session, type BrowserWindow, type WebContents } from 'electron'
import { WEB_PARTITION, buildFileName, webAllowed } from '../shared/poeWeb'
import { buildFolder } from './poeBuilds'

const MAX_BUILD = 2 * 1024 * 1024

/** Deixa a janela principal embutir o ranking oficial e o poe.ninja, e mais nada. */
export function allowWebPages(win: BrowserWindow, openOutside: (url: string) => void, saved: () => void): void {
  win.webContents.on('will-attach-webview', (event, preferences, params) => {
    delete preferences.preload
    preferences.nodeIntegration = false
    preferences.contextIsolation = true
    preferences.sandbox = true
    if (params.partition !== WEB_PARTITION || !webAllowed(params.src)) event.preventDefault()
  })
  win.webContents.on('did-attach-webview', (_event, page) => guard(page, openOutside))
  const web = session.fromPartition(WEB_PARTITION)
  web.setPermissionRequestHandler((_page, _permission, answer) => answer(false))
  web.setPermissionCheckHandler(() => false)
  web.removeAllListeners('will-download')
  web.on('will-download', (event, item) => {
    const name = buildFileName(item.getFilename())
    if (!name || item.getTotalBytes() > MAX_BUILD) {
      event.preventDefault()
      return
    }
    item.setSavePath(freePath(name))
    item.once('done', (_done, state) => {
      if (state === 'completed') saved()
    })
  })
}

function guard(page: WebContents, openOutside: (url: string) => void): void {
  page.setWindowOpenHandler(({ url }) => {
    if (webAllowed(url)) void page.loadURL(url)
    else openOutside(url)
    return { action: 'deny' }
  })
  const stay = (event: Electron.Event, url: string): void => {
    if (webAllowed(url)) return
    event.preventDefault()
    openOutside(url)
  }
  page.on('will-navigate', (event) => stay(event, event.url))
  page.on('will-redirect', (event) => {
    if (event.isMainFrame) stay(event, event.url)
  })
}

/** Nunca grava por cima de uma build que a pessoa já tem. */
function freePath(name: string): string {
  const folder = buildFolder()
  mkdirSync(folder, { recursive: true })
  const stem = name.replace(/\.build$/i, '')
  for (let copy = 1; ; copy += 1) {
    const path = join(folder, copy === 1 ? name : `${stem} (${copy}).build`)
    if (!existsSync(path)) return path
  }
}
