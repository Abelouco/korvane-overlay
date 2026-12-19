import { app, net, protocol, utilityProcess } from 'electron'
import { createHash } from 'node:crypto'
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join, normalize, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { TREE_SCHEME, type AtlasManifest } from '../shared/treeAtlas'
import { peekPassives } from './poePassives'

const RETRY_MS = 5 * 60 * 1000
let flight: Promise<AtlasManifest | null> | null = null
let failedAt = 0

/** Precisa rodar antes de app.whenReady. */
export function registerTreeScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: TREE_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])
}

function root(): string {
  return join(app.getPath('userData'), 'poe-tree-atlas')
}

/** Serve korvane-tree://atlas/<chave>/<arquivo> a partir do cache. */
export function serveTreeScheme(): void {
  protocol.handle(TREE_SCHEME, async (request) => {
    const base = root()
    const file = normalize(join(base, decodeURIComponent(new URL(request.url).pathname)))
    if (!file.startsWith(base + sep)) return new Response(null, { status: 403 })
    const response = await net.fetch(pathToFileURL(file).toString())
    const headers = new Headers(response.headers)
    headers.set('access-control-allow-origin', '*')
    return new Response(response.body, { status: response.status, headers })
  })
}

/** Muda quando os nós ou ícones da árvore mudam. */
function currentKey(): string | null {
  const nodes = peekPassives()
  if (nodes.length < 500) return null
  const hash = createHash('sha1')
  for (const node of nodes) hash.update(`${node.id}:${node.kind}:${node.ascendancy}:${node.icon}:${node.decor ? 1 : 0};`)
  return hash.digest('hex').slice(0, 16)
}

async function readManifest(key: string): Promise<AtlasManifest | null> {
  try {
    const manifest = JSON.parse(await readFile(join(root(), key, 'manifest.json'), 'utf8')) as AtlasManifest
    return manifest.key === key ? manifest : null
  } catch {
    return null
  }
}

function runWorker(dir: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = utilityProcess.fork(join(__dirname, 'treeAtlasWorker.js'), [], { serviceName: 'Korvane tree atlas' })
    let done = false
    child.once('message', (message: { ok: boolean; error?: string }) => {
      done = true
      child.kill()
      if (message.ok) resolve()
      else reject(new Error(message.error))
    })
    child.once('exit', () => {
      if (!done) reject(new Error('worker exited'))
    })
    child.postMessage({ dir, key })
  })
}

async function prune(keep: string): Promise<void> {
  try {
    for (const name of await readdir(root())) if (name !== keep) await rm(join(root(), name), { recursive: true, force: true })
  } catch {
    // Nada para limpar.
  }
}

/** Manifesto do atlas da árvore atual; monta o atlas na primeira vez. */
export function getTreeAtlas(): Promise<AtlasManifest | null> {
  const key = currentKey()
  if (!key) return Promise.resolve(null)
  if (flight) return flight
  flight = (async () => {
    const cached = await readManifest(key)
    if (cached) return cached
    if (Date.now() - failedAt < RETRY_MS) return null
    try {
      const dir = join(root(), key + '.tmp')
      await runWorker(dir, key)
      await rm(join(root(), key), { recursive: true, force: true })
      await rename(dir, join(root(), key))
      await prune(key)
      return await readManifest(key)
    } catch (error) {
      console.warn('[tree-atlas]', error)
      failedAt = Date.now()
      return null
    }
  })().finally(() => {
    flight = null
  })
  return flight
}

/** Recebe do renderer as páginas em WebP e apaga as versões cruas. */
export async function saveTreeAtlas(key: string, files: { name: string; data: ArrayBuffer }[]): Promise<AtlasManifest | null> {
  const manifest = await readManifest(key)
  if (!manifest || manifest.converted) return manifest
  const dir = join(root(), key)
  const valid = /^(page-\d+|line-(normal|active))\.webp$/
  for (const file of files) {
    if (!valid.test(file.name)) return null
    await writeFile(join(dir, file.name + '.tmp'), Buffer.from(file.data))
    await rename(join(dir, file.name + '.tmp'), join(dir, file.name))
  }
  const names = new Set(files.map((file) => file.name))
  const pages = manifest.pages.map((_, i) => `page-${i}.webp`)
  if (!pages.every((page) => names.has(page))) return null
  const next: AtlasManifest = { ...manifest, pages, converted: true }
  await writeFile(join(dir, 'manifest.json.tmp'), JSON.stringify(next))
  await rename(join(dir, 'manifest.json.tmp'), join(dir, 'manifest.json'))
  for (const name of await readdir(dir)) if (/\.(rgba|png)$/.test(name)) await rm(join(dir, name), { force: true })
  return next
}
