import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ZONES } from './poeCampaign'
import { DANGERS, dangersAt } from './poeDanger'

describe('dangersAt', () => {
  it('identifica os chefes originais por zona', () => {
    assert.equal(DANGERS.length, 19)
    assert.deepEqual(dangersAt('G1_13_2')[0]?.boss, 'O Carrasco')
    assert.deepEqual(dangersAt('G1_15')[0]?.boss, 'Conde Geonor')
    assert.deepEqual(dangersAt('G6_6_2')[0]?.boss, 'A Besta')
  })

  it('reúne os perigos de cada provação', () => {
    assert.deepEqual(dangersAt('G2_13').length, 3)
    assert.deepEqual(dangersAt('G3_10').length, 2)
  })

  it('ignora cidade, zona ausente e zona desconhecida', () => {
    assert.deepEqual(dangersAt('G1_town'), [])
    assert.deepEqual(dangersAt(null), [])
    assert.deepEqual(dangersAt('desconhecida'), [])
  })

  it('usa zonas de combate da campanha e fontes conhecidas', () => {
    for (const { zoneId, source } of DANGERS) {
      const zone = ZONES.find(({ id }) => id === zoneId)
      assert.ok(zone && !zone.town, zoneId)
      assert.ok(source === 'lista da comunidade' || source.startsWith('https://poe2db.tw/'), source)
    }
  })
})
