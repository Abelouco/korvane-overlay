import { t } from '../shared/i18n'
import { app } from 'electron'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { parsePobXml, pobBytes, type EndgameTree } from '../shared/poePob'

/** Abre um código do Path of Building. Link de site não serve: o código precisa ser colado. */
export function readPobCode(code: string): Omit<EndgameTree, 'importedAt'> | string {
  if (/^https?:\/\//i.test(code.trim())) return t('Cole o código da build, não o link. No Path of Building ele fica em Import/Export Build › Generate.')
  const bytes = pobBytes(code)
  if (!bytes) return t('Isso não parece um código do Path of Building.')
  let xml: string
  try {
    xml = inflateSync(bytes).toString('utf8')
  } catch {
    return t('O código está incompleto ou corrompido. Copie de novo.')
  }
  return parsePobXml(xml) ?? t('O código abriu, mas não tem árvore de passivas.')
}

/** Árvores importadas, por nome de build. Ficam só neste computador. */
export class EndgameTrees {
  all: Record<string, EndgameTree> = {}
  private writing: Promise<void> = Promise.resolve()

  async load(): Promise<void> {
    try {
      const parsed = JSON.parse(await readFile(this.file(), 'utf8')) as Record<string, EndgameTree>
      for (const [name, tree] of Object.entries(parsed)) {
        if (tree && Array.isArray(tree.nodes) && tree.nodes.every((id) => Number.isInteger(id))) this.all[name] = tree
      }
    } catch {
      this.all = {}
    }
  }

  set(name: string, tree: EndgameTree | null): void {
    const next = { ...this.all }
    if (tree) next[name] = tree
    else delete next[name]
    this.all = next
    const text = JSON.stringify(next)
    this.writing = this.writing.then(() => this.write(text)).catch(() => undefined)
  }

  private file(): string {
    return join(app.getPath('userData'), 'poe-endgame.json')
  }

  private async write(text: string): Promise<void> {
    await mkdir(app.getPath('userData'), { recursive: true })
    const temp = `${this.file()}.tmp`
    await writeFile(temp, text, 'utf8')
    await rename(temp, this.file())
  }
}
