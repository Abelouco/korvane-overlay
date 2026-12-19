import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { extractSub, itemKey, parseRiotId, traitKey, unitKey } from './text'

describe('chaves de jogo', () => {
  it('normaliza campeões do set atual', () => {
    assert.equal(unitKey('DA_Ashe19'), 'ashe')
    assert.equal(unitKey('DA_KSante19'), 'ksante')
    assert.equal(unitKey('DA_Seraphine19_Indie'), 'seraphine')
    assert.equal(unitKey('TFT19_Seraphine'), 'seraphine')
    assert.equal(unitKey('DA_TwistedFate19'), 'twistedfate')
  })

  it('normaliza traços e itens', () => {
    assert.equal(traitKey('DA_Bodyguard19_1'), 'bodyguard')
    assert.equal(traitKey('DA_Jazz19_2'), 'jazz')
    assert.equal(itemKey('DA_InfinityEdge'), 'infinityedge')
    assert.equal(itemKey('DA_Component_BFSword'), 'bfsword')
    assert.equal(itemKey('TFT_Item_InfinityEdge'), 'infinityedge')
    assert.equal(itemKey('DA_InfinityEdgeRadiant'), 'infinityedge')
  })
})

describe('Riot ID', () => {
  it('separa nome e tag', () => {
    assert.deepEqual(parseRiotId(' Abel # br1 '), { gameName: 'Abel', tagLine: 'br1' })
    assert.deepEqual(parseRiotId('Two Words#TAG'), { gameName: 'Two Words', tagLine: 'TAG' })
  })

  it('recusa um id sem tag válida', () => {
    assert.equal(parseRiotId('Abel'), null)
    assert.equal(parseRiotId('#BR1'), null)
    assert.equal(parseRiotId('Abel#tag longa'), null)
  })
})

describe('conta logada', () => {
  it('lê só o identificador sub e ignora o cookie de sessão', () => {
    const file = `
      - name: ssid
        value: "secrettokensecrettoken"
      - name: sub
        value: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    `
    assert.equal(extractSub(file), 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
  })

  it('lê o sub quando o arquivo está em json', () => {
    const file = '{"name":"ssid","value":"secrettokensecrettoken"},{"name":"sub","value":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}'
    assert.equal(extractSub(file), 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb')
  })

  it('não devolve nada se a sessão não tiver sub', () => {
    assert.equal(extractSub('name: ssid\nvalue: "secrettokensecrettoken"'), null)
  })
})
