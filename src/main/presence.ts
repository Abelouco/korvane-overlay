import { matchGame, parsePresenceScan, poeWindowHandle } from '../shared/games'
import type { Presence } from '../shared/types'
import { scanDesktop } from './winScan'

let captureHandle = 0
let installPath = ''

export function poeCaptureHandle(): number {
  return captureHandle
}

/** Caminho do executável aberto. É dele que sai a pasta do registro do jogo. */
export function poeInstallPath(): string {
  return installPath
}

export async function detectPresence(): Promise<Presence> {
  const rows = parsePresenceScan(await scanDesktop())
  const gameId = matchGame(rows)
  captureHandle = gameId === 'poe2' ? poeWindowHandle(rows) : 0
  if (gameId === 'poe2') {
    installPath = rows.find((row) => row.image.includes('exile') && /path of exile 2/i.test(row.path))?.path ?? installPath
  }
  return { gameId }
}
