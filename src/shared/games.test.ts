import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  matchGame,
  parsePresenceScan,
  poeWindowHandle,
  sameWindowHandle,
  windowHandleFromSource,
  type RunningImage,
} from './games'

const poe2Path = 'D:\\Games\\Path of Exile 2\\PathOfExileSteam.exe'
const poe1Path = 'D:\\Games\\Path of Exile\\PathOfExileSteam.exe'

function row(patch: Partial<RunningImage> & Pick<RunningImage, 'image'>): RunningImage {
  return { path: '', title: '', hwnd: 0, ...patch }
}

describe('presença do jogo', () => {
  it('reconhece o TFT pelo processo da partida', () => {
    assert.equal(matchGame([row({ image: 'League of Legends.exe' })]), 'tft')
  })

  it('reconhece o Path of Exile 2 pela janela, mesmo sem o caminho do executável', () => {
    const steam = row({ image: 'PathOfExileSteam.exe', title: 'Path of Exile 2', hwnd: 42 })
    const standalone = row({ image: 'PathOfExile.exe', title: 'Path of Exile 2', hwnd: 43 })
    assert.equal(matchGame([steam]), 'poe2')
    assert.equal(matchGame([standalone]), 'poe2')
    assert.equal(poeWindowHandle([steam, standalone]), 42)
  })

  it('reconhece o cliente oficial e o da Steam pela pasta quando a janela não tem título', () => {
    assert.equal(matchGame([row({ image: 'PathOfExile.exe', path: 'D:\\Games\\Path of Exile 2\\PathOfExile.exe' })]), 'poe2')
    assert.equal(matchGame([row({ image: 'PathOfExileSteam.exe', path: poe2Path })]), 'poe2')
    assert.equal(matchGame([row({ image: 'PathOfExileEGS.exe', path: 'C:\\Epic\\Path of Exile 2\\PathOfExileEGS.exe' })]), 'poe2')
  })

  it('não confunde o Path of Exile 1 nem o stub que só mora na pasta', () => {
    assert.equal(matchGame([row({ image: 'PathOfExileSteam.exe', path: poe1Path, title: 'Path of Exile' })]), null)
    assert.equal(matchGame([row({ image: 'PathOfExile.exe', path: poe1Path })]), null)
    assert.equal(matchGame([row({ image: 'PathOfExileSteam.exe' })]), null)
    assert.equal(
      matchGame([row({ image: 'PathOfExile_x64Steam.exe', path: 'D:\\Games\\Path of Exile 2\\PathOfExile_x64Steam.exe' })]),
      null,
    )
  })

  it('aceita o stub quando a janela é a do Path of Exile 2', () => {
    assert.equal(
      matchGame([row({ image: 'PathOfExile_x64Steam.exe', path: poe2Path, title: 'Path of Exile 2', hwnd: 7 })]),
      'poe2',
    )
  })

  it('ignora o navegador e o próprio overlay', () => {
    assert.equal(matchGame([row({ image: 'chrome.exe', title: 'Path of Exile 2', hwnd: 8 })]), null)
    assert.equal(matchGame([row({ image: 'Korvane Overlay.exe', title: 'Path of Exile 2', hwnd: 9 })]), null)
    assert.equal(matchGame([row({ image: '', title: 'Path of Exile 2', hwnd: 11 })]), 'poe2')
  })

  it('prefere o TFT quando a partida e o Path of Exile 2 estão abertos', () => {
    assert.equal(
      matchGame([
        row({ image: 'League of Legends.exe' }),
        row({ image: 'PathOfExileSteam.exe', path: poe2Path, title: 'Path of Exile 2' }),
      ]),
      'tft',
    )
  })

  it('lê a linha do scanner e o identificador da janela', () => {
    const line = '100\t4242\tPathOfExile.exe\tPath of Exile 2\tD:\\Games\\Path of Exile 2\\PathOfExile.exe\r\n'
    const rows = parsePresenceScan(line)
    assert.equal(rows.length, 1)
    assert.equal(rows[0]?.image, 'pathofexile.exe')
    assert.equal(rows[0]?.hwnd, 4242)
    assert.equal(matchGame(rows), 'poe2')
    assert.equal(poeWindowHandle(rows), 4242)
    assert.equal(windowHandleFromSource('window:4242:0'), 4242)
    assert.equal(sameWindowHandle(4242, 4242), true)
    assert.equal(sameWindowHandle(2147483649, -2147483647), true)
    assert.equal(sameWindowHandle(0, 4242), false)
  })
})
