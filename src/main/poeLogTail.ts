import { open, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { emptyPoeLog, readLog, type PoeLogState } from '../shared/poeLog'

// Os pontos de passiva estão espalhados desde a criação do personagem, então a primeira leitura é inteira.
// O teto só existe para um registro absurdo não prender o programa.
const FIRST_READ = 1024 * 1024 * 1024
const CHUNK = 1024 * 1024

const STEAM_FOLDERS = [
  'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Path of Exile 2',
  'C:\\Program Files (x86)\\Grinding Gear Games\\Path of Exile 2',
]

export class PoeLogTail {
  state: PoeLogState = emptyPoeLog()
  status: 'unknown' | 'missing' | 'ready' = 'unknown'
  private file: string | null = null
  private offset = 0
  private rest = ''
  private decoder = new StringDecoder('utf8')

  /** Aceita a pasta do jogo ou o caminho do executável. */
  use(source: string): void {
    const folder = /\.exe$/i.test(source) ? dirname(source) : source
    const file = join(folder, 'logs', 'Client.txt')
    if (file !== this.file) this.restart(file)
  }

  async guess(): Promise<void> {
    if (this.file) return
    for (const folder of STEAM_FOLDERS) {
      if (await sizeOf(join(folder, 'logs', 'Client.txt')) !== null) {
        this.use(folder)
        return
      }
    }
    this.status = 'missing'
  }

  /** Lê só o que entrou desde a última vez. Devolve `true` quando algo mudou. */
  async read(): Promise<boolean> {
    const file = this.file
    if (!file) return false
    const before = this.state
    const size = await sizeOf(file)
    if (size === null) {
      const changed = this.status !== 'missing'
      this.status = 'missing'
      return changed
    }
    const first = this.status !== 'ready'
    if (size < this.offset) this.restart(file)
    if (this.offset === 0 && size > FIRST_READ) this.offset = size - FIRST_READ
    if (size > this.offset) {
      const handle = await open(file, 'r')
      try {
        while (this.offset < size) {
          const buffer = Buffer.alloc(Math.min(CHUNK, size - this.offset))
          const { bytesRead } = await handle.read(buffer, 0, buffer.length, this.offset)
          if (bytesRead === 0) break
          this.offset += bytesRead
          this.take(this.decoder.write(buffer.subarray(0, bytesRead)))
        }
      } finally {
        await handle.close()
      }
    }
    this.status = 'ready'
    return first || this.state !== before
  }

  private take(text: string): void {
    const lines = this.rest + text
    const end = lines.lastIndexOf('\n')
    if (end < 0) {
      this.rest = lines.slice(-65536)
      return
    }
    this.rest = lines.slice(end + 1)
    this.state = readLog(this.state, lines.slice(0, end))
  }

  private restart(file: string): void {
    this.file = file
    this.offset = 0
    this.rest = ''
    this.decoder = new StringDecoder('utf8')
    this.state = emptyPoeLog()
  }
}

async function sizeOf(file: string): Promise<number | null> {
  try {
    const info = await stat(file)
    return info.isFile() ? info.size : null
  } catch {
    return null
  }
}
