import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { REFERENCE, searchEndgame, SPECTRES } from './poeEndgame'

describe('kit de fim de jogo', () => {
  it('busca sem acento nem maiúscula', () => {
    const found = searchEndgame(REFERENCE, 'RESISTENCIAS')
    assert.ok(found.length > 0)
  })
  it('busca vazia devolve tudo', () => {
    assert.equal(searchEndgame(SPECTRES, '  ').length, SPECTRES.length)
  })
  it('nomes não se repetem', () => {
    const names = [...SPECTRES, ...REFERENCE].map((entry) => entry.name)
    assert.equal(new Set(names).size, names.length)
  })
})
