// Procura modificação no código com o app aberto: ao abrir, a cada 10s e ao focar a janela.
// Fora do `electron-vite dev`, prepara sozinho (build) e a faixa espera o clique para reiniciar,
// porque reiniciar fecha o app. No dev, a faixa só recarrega a tela: fechar o processo também
// derruba o servidor do electron-vite.
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, type Dirent } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import { sourceIsNewer, updateFailureText, type UpdateStatus } from '../shared/update'

const QUIET_MS = 3000
const INTERVAL_MS = 10_000

export type UpdateHooks = {
  broadcast: (status: UpdateStatus) => void
  reload: () => void
  relaunch: () => void
}

let hooks: UpdateHooks | null = null
let root = ''
let dev = false
let stopped = false
let preparing = false
let baseSource = 0
let baseProcess = 0
let runningBuiltMs = 0
let lastSource = -1
let lastEvaluate = 0
let timer: NodeJS.Timeout | null = null
let quietTimer: NodeJS.Timeout | null = null
let buildChild: ChildProcess | null = null
let errorSource = 0
let status: UpdateStatus = {
  phase: 'idle',
  currentVersion: '',
  currentLabel: '',
  nextVersion: null,
  nextLabel: null,
  message: null,
  restart: false,
}

export function getUpdateStatus(): UpdateStatus {
  return status
}

export function startUpdates(next: UpdateHooks): void {
  hooks = next
  if (app.isPackaged) {
    status = { ...status, currentVersion: app.getVersion(), currentLabel: app.getVersion() }
    hooks.broadcast(status)
    return
  }
  root = projectRoot()
  dev = Boolean(process.env.ELECTRON_RENDERER_URL)
  baseSource = sourceStamp()
  baseProcess = processStamp()
  runningBuiltMs = fileMtime(outFile())
  const version = readVersion()
  status = {
    phase: 'idle',
    currentVersion: version,
    currentLabel: version,
    nextVersion: null,
    nextLabel: null,
    message: null,
    restart: false,
  }
  hooks.broadcast(status)
  poke()
  timer = setInterval(() => poke(), INTERVAL_MS)
  app.on('browser-window-focus', () => poke())
}

export function stopUpdates(): void {
  stopped = true
  if (timer) clearInterval(timer)
  if (quietTimer) clearTimeout(quietTimer)
  buildChild?.kill()
  timer = null
  quietTimer = null
}

export async function applyUpdate(): Promise<void> {
  if (status.phase === 'error') {
    await prepare()
    return
  }
  if (status.phase !== 'ready') return
  if (dev) {
    baseSource = sourceStamp()
    baseProcess = processStamp()
    const version = readVersion()
    publish({
      ...status,
      phase: 'idle',
      currentVersion: version,
      currentLabel: version,
      nextVersion: null,
      nextLabel: null,
      message: null,
      restart: false,
    })
    hooks?.reload()
    return
  }
  publish({ ...status, phase: 'installing', message: null })
  hooks?.relaunch()
}

function poke(): void {
  if (stopped || preparing || status.phase === 'installing') return
  const source = sourceStamp()
  if (source !== lastSource) {
    lastSource = source
    if (quietTimer) clearTimeout(quietTimer)
    quietTimer = setTimeout(() => {
      quietTimer = null
      if (!stopped && sourceStamp() === lastSource) void evaluate()
    }, QUIET_MS)
    return
  }
  if (quietTimer || Date.now() - lastEvaluate < INTERVAL_MS) return
  void evaluate()
}

async function evaluate(): Promise<void> {
  if (stopped || preparing || status.phase === 'installing' || !root) return
  lastEvaluate = Date.now()
  if (dev) {
    const source = sourceStamp()
    const mainMs = processStamp()
    if (!sourceIsNewer(source, baseSource) && !sourceIsNewer(mainMs, baseProcess)) return
    const version = readVersion()
    publish({
      ...status,
      phase: 'ready',
      nextVersion: version,
      nextLabel: version,
      message: null,
      restart: false,
    })
    return
  }

  const source = sourceStamp()
  const built = fileMtime(outFile())
  if (sourceIsNewer(source, built)) {
    if (status.phase === 'error' && source === errorSource) return
    await prepare()
    return
  }
  if (runningBuiltMs > 0 && sourceIsNewer(built, runningBuiltMs)) {
    markReady(built)
  }
}

async function prepare(): Promise<void> {
  if (preparing || stopped) return
  preparing = true
  try {
    let failure: unknown = null
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const before = sourceStamp()
      const version = readVersion()
      publish({
        ...status,
        phase: 'preparing',
        nextVersion: version,
        nextLabel: version,
        message: null,
        restart: true,
      })
      try {
        await runBuild()
      } catch (error) {
        failure = error
        if (stopped) return
        if (attempt < 2 && isPipeFailure(error)) {
          await delay(500 * (attempt + 1))
          continue
        }
        throw error
      }
      if (stopped) return
      const built = fileMtime(outFile())
      const after = sourceStamp()
      if (built > 0 && (!sourceIsNewer(after, built) || !sourceIsNewer(after, before))) {
        markReady(built)
        return
      }
    }
    const built = fileMtime(outFile())
    if (built > 0) markReady(built)
    else throw failure ?? new Error('O build não gerou o aplicativo.')
  } catch (error) {
    if (stopped) return
    errorSource = sourceStamp()
    publish({
      ...status,
      phase: 'error',
      message: updateFailureText(error instanceof Error ? error.message : String(error)),
      restart: true,
    })
  } finally {
    preparing = false
  }
}

function markReady(builtMs: number): void {
  errorSource = 0
  const version = readVersion()
  publish({
    ...status,
    phase: 'ready',
    nextVersion: version,
    nextLabel: version,
    message: null,
    restart: true,
  })
}

function publish(next: UpdateStatus): void {
  if (
    status.phase === next.phase &&
    status.currentLabel === next.currentLabel &&
    status.nextLabel === next.nextLabel &&
    status.message === next.message &&
    status.restart === next.restart
  ) {
    return
  }
  status = next
  hooks?.broadcast(status)
}

function runBuild(): Promise<void> {
  const cli = join(root, 'node_modules', 'electron-vite', 'bin', 'electron-vite.js')
  const node = nodeBinary()
  const cmd = node ?? process.execPath
  const env = buildEnv(!node)
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (error?: Error): void => {
      if (settled) return
      settled = true
      buildChild = null
      if (error) reject(error)
      else resolve()
    }
    const child = spawn(cmd, [cli, 'build'], {
      cwd: root,
      env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    buildChild = child
    let stderr = ''
    child.stdout?.on('data', () => {})
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr = (stderr + chunk.toString('utf8')).slice(-64_000)
    })
    child.stdout?.on('error', () => {})
    child.stderr?.on('error', () => {})
    child.on('error', (error) => finish(error))
    child.on('close', (code) => {
      if (code === 0) finish()
      else finish(new Error(stderr.trim() || `O build saiu com código ${code ?? 'desconhecido'}.`))
    })
  })
}

function nodeBinary(): string | null {
  const fromNpm = process.env.npm_node_execpath
  if (fromNpm && isNode(fromNpm)) return fromNpm
  const pathEnv = process.env.PATH || process.env.Path || ''
  for (const dir of pathEnv.split(';')) {
    const candidate = join(dir.trim(), 'node.exe')
    if (isNode(candidate)) return candidate
  }
  const programFiles = process.env.ProgramFiles
  if (programFiles) {
    const candidate = join(programFiles, 'nodejs', 'node.exe')
    if (isNode(candidate)) return candidate
  }
  return null
}

function isNode(file: string): boolean {
  if (!file || !existsSync(file)) return false
  const normalized = file.toLowerCase().replaceAll('/', '\\')
  return !normalized.includes('\\electron')
}

function buildEnv(electronAsNode: boolean): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.ELECTRON_NO_ASAR
  if (electronAsNode) env.ELECTRON_RUN_AS_NODE = '1'
  return env
}

function isPipeFailure(error: unknown): boolean {
  const text = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)
  return /EPIPE|ECONNRESET|ETIMEDOUT|EBUSY|EPERM|service was stopped|service is no longer running/i.test(text)
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function projectRoot(): string {
  const candidates = [app.getAppPath(), process.cwd()]
  for (const dir of candidates) {
    if (existsSync(join(dir, 'package.json')) && existsSync(join(dir, 'src'))) return dir
  }
  return app.getAppPath()
}

function readVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version?: string }
    if (pkg.version) return pkg.version
  } catch {
    // cai para a versão empacotada
  }
  return app.getVersion()
}

function outFile(): string {
  return join(root, 'out', 'main', 'index.js')
}

function sourceStamp(): number {
  if (!root) return 0
  return Math.max(
    newestIn(join(root, 'src')),
    fileMtime(join(root, 'package.json')),
    fileMtime(join(root, 'electron.vite.config.ts')),
  )
}

function processStamp(): number {
  if (!root) return 0
  return Math.max(
    newestIn(join(root, 'src', 'main')),
    newestIn(join(root, 'src', 'preload')),
    fileMtime(join(root, 'electron.vite.config.ts')),
  )
}

function newestIn(dir: string): number {
  let newest = 0
  let entries: Dirent[]
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return 0
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const full = join(dir, entry.name)
    newest = Math.max(newest, entry.isDirectory() ? newestIn(full) : fileMtime(full))
  }
  return newest
}

function fileMtime(path: string): number {
  try {
    return statSync(path).mtimeMs
  } catch {
    return 0
  }
}

