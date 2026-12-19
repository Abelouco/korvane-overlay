import { app, screen, type BrowserWindow, type Rectangle } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Onde a janela principal estava: tela, tamanho e se estava maximizada. Fica só neste computador. */
type WindowState = { bounds: Rectangle; maximized: boolean }

const file = (): string => join(app.getPath('userData'), 'window-state.json')

/** Devolve o último lugar, desde que ele ainda caia numa tela conectada. */
export function loadWindowState(): WindowState | null {
  try {
    const raw = JSON.parse(readFileSync(file(), 'utf8')) as Partial<WindowState>
    const b = raw.bounds
    if (!b || ![b.x, b.y, b.width, b.height].every((n) => Number.isFinite(n)) || b.width < 200 || b.height < 200) return null
    const visible = screen.getAllDisplays().some(({ workArea: a }) => {
      const w = Math.min(b.x + b.width, a.x + a.width) - Math.max(b.x, a.x)
      const h = Math.min(b.y + b.height, a.y + a.height) - Math.max(b.y, a.y)
      return w >= 120 && h >= 80
    })
    return visible ? { bounds: b, maximized: Boolean(raw.maximized) } : null
  } catch {
    return null
  }
}

/** Guarda a posição sempre que a janela muda, com um pequeno atraso para não escrever a cada pixel. */
export function trackWindowState(win: BrowserWindow): void {
  let timer: NodeJS.Timeout | null = null
  // Maximizada, getNormalBounds guarda o tamanho de antes, para restaurar no lugar certo.
  const save = (): void => {
    if (win.isDestroyed() || win.isMinimized()) return
    const state: WindowState = { bounds: win.getNormalBounds(), maximized: win.isMaximized() }
    try {
      mkdirSync(app.getPath('userData'), { recursive: true })
      writeFileSync(`${file()}.tmp`, JSON.stringify(state), 'utf8')
      renameSync(`${file()}.tmp`, file())
    } catch {
      // Sem disco, a janela só volta ao lugar padrão.
    }
  }
  const later = (): void => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(save, 400)
  }
  for (const event of ['move', 'resize', 'maximize', 'unmaximize'] as const) win.on(event as 'move', later)
  win.on('close', () => {
    if (timer) clearTimeout(timer)
    save()
  })
}
