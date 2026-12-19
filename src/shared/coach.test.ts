import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { placeUnits } from './board'
import { hydrateComps, levelCue, parseAugmentAdvice, parseClusters, type Catalog } from './meta'

const catalog: Catalog = {
  patchVersion: '16.24.1',
  champions: [
    { id: 'DA_Lulu19', name: 'Lulu', cost: 1, icon: '' },
    { id: 'DA_Ashe19', name: 'Ashe', cost: 2, icon: '' },
    { id: 'DA_Kennen19', name: 'Kennen', cost: 3, icon: '' },
    { id: 'DA_Jhin19', name: 'Jhin', cost: 4, icon: '' },
    { id: 'DA_Thresh19', name: 'Thresh', cost: 5, icon: '' },
  ],
  items: [],
  traits: [
    { id: 'DA_Jazz19', name: 'Jazz' },
    { id: 'DA_Bodyguard19', name: 'Guarda-costas' },
  ],
  components: [],
}

describe('faixa de nível e augments', () => {
  it('traduz o campo do meta sem inventar o round', () => {
    assert.equal(levelCue('lvl 6', [1, 2]), 'Nível 6')
    assert.equal(levelCue('Fast 8', [4, 5]), 'Nível 8 rápido')
    assert.equal(levelCue('Fast 9', [5]), 'Nível 9 rápido')
    assert.equal(levelCue('Standard', [3]), 'Padrão')
    assert.equal(levelCue('', [1, 1, 4, 5, 5]), 'Fast 8')
  })

  it('só marca evita quando a fonte diz isso', () => {
    assert.deepEqual(parseAugmentAdvice([]), [])
    assert.deepEqual(parseAugmentAdvice([{ name: 'Coroa da Lâmina', stance: 'avoid' }, 'DA_SecondWind']), [
      { name: 'Coroa da Lâmina', stance: 'avoid' },
      { name: 'Second Wind', stance: 'take' },
    ])
  })

  it('guarda o patamar do traço e a faixa ao hidratar a comp', () => {
    const parsed = parseClusters({
      tft_set: 'TFTSet19',
      updated: 1,
      results: {
        data: {
          cluster_details: {
            a: {
              units_string: 'DA_Lulu19, DA_Ashe19, DA_Kennen19, DA_Jhin19, DA_Thresh19',
              traits_string: 'DA_Jazz19_2, DA_Bodyguard19_1',
              overall: { count: 20000, avg: 4.1 },
              name: [{ name: 'DA_Jazz19', type: 'trait' }],
              builds: [],
              levelling: 'lvl 6',
              top_augments: [],
            },
          },
        },
      },
    })
    const [comp] = hydrateComps(parsed.drafts, catalog)
    assert.equal(comp?.levelCue, 'Nível 6')
    assert.deepEqual(comp?.traitStages, [
      { name: 'Jazz', stage: 2 },
      { name: 'Guarda-costas', stage: 1 },
    ])
    assert.deepEqual(comp?.augments, [])
  })
})

describe('posição sugerida', () => {
  it('põe tanque na frente e a carry no canto de trás', () => {
    const seats = placeUnits([
      { championId: 'lulu', cost: 1, carry: false },
      { championId: 'kennen', cost: 3, carry: false },
      { championId: 'jhin', cost: 4, carry: true },
      { championId: 'thresh', cost: 5, carry: false },
    ])
    assert.deepEqual(
      seats.find((seat) => seat.championId === 'lulu'),
      { championId: 'lulu', row: 0, col: 3 },
    )
    assert.equal(seats.find((seat) => seat.championId === 'kennen')?.row, 1)
    assert.equal(seats.find((seat) => seat.championId === 'thresh')?.row, 2)
    assert.deepEqual(
      seats.find((seat) => seat.championId === 'jhin'),
      { championId: 'jhin', row: 3, col: 6 },
    )
  })
})
