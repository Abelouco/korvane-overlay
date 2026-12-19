import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { bestIconMatch, colorDistance, sampleBgra } from './vision'
import { buildGuide, cycleComponent, toggleChampion } from './recommend'
import { emptyBoard, type Comp, type MetaSnapshot } from './types'

const ashe: Comp = {
  id: 'ashe',
  name: 'Colosso Ashe',
  tier: 'S',
  avgPlace: 4.2,
  games: 40000,
  playstyle: 'Reroll',
  traits: ['Colosso'],
  units: [
    {
      championId: 'DA_Ashe19',
      name: 'Ashe',
      cost: 2,
      icon: '',
      carry: true,
      items: [{ id: 'DA_InfinityEdge', name: 'Gume do Infinito', icon: '' }],
    },
    {
      championId: 'DA_Lulu19',
      name: 'Lulu',
      cost: 1,
      icon: '',
      carry: false,
      items: [],
    },
  ],
}

const jhin: Comp = {
  id: 'jhin',
  name: 'Clássico Jhin',
  tier: 'S',
  avgPlace: 4.1,
  games: 50000,
  playstyle: 'Fast 8',
  traits: ['Clássico'],
  units: [
    {
      championId: 'DA_Jhin19',
      name: 'Jhin',
      cost: 4,
      icon: '',
      carry: true,
      items: [{ id: 'DA_LastWhisper', name: 'Último Sussurro', icon: '' }],
    },
  ],
}

const meta: MetaSnapshot = {
  setLabel: 'Set 19',
  patchVersion: '16.24.1',
  updatedAt: 0,
  fetchedAt: 0,
  sourceName: 'MetaTFT',
  sourceUrl: 'https://www.metatft.com/comps',
  comps: [ashe, jhin],
  champions: [],
  components: [
    { id: 'DA_Component_BFSword', name: 'Espada G.p.C.', short: 'Espada', icon: '' },
    { id: 'DA_Component_SparringGloves', name: 'Luvas do Pugilista', short: 'Luvas', icon: '' },
    { id: 'DA_Component_RecurveBow', name: 'Arco Recurvo', short: 'Arco', icon: '' },
  ],
}

describe('guia de composição', () => {
  it('sem peças no tabuleiro segue a melhor média do meta', () => {
    const guide = buildGuide(meta, emptyBoard())
    assert.equal(guide.focus?.comp.id, 'jhin')
    assert.match(guide.headline, /Jhin/)
  })

  it('uma carry que você já tem passa na frente do meta cru', () => {
    const board = toggleChampion(emptyBoard(), 'DA_Ashe19')
    const guide = buildGuide(meta, board)
    assert.equal(guide.focus?.comp.id, 'ashe')
    assert.equal(guide.focus?.owned, 1)
  })

  it('avisa quando os componentes fecham o item da carry', () => {
    let board = toggleChampion(emptyBoard(), 'DA_Ashe19')
    board = cycleComponent(board, 'bfsword')
    board = cycleComponent(board, 'sparringgloves')
    const guide = buildGuide(meta, board)
    assert.equal(guide.crafts[0]?.itemName, 'Gume do Infinito')
    assert.deepEqual(guide.crafts[0]?.componentNames, ['Espada', 'Luvas'])
    assert.equal(guide.headline, 'Fecha Gume do Infinito (Espada + Luvas) em Ashe.')
  })

  it('passa o componente para a próxima unidade quando a carry não fecha receita', () => {
    const routed: Comp = {
      ...ashe,
      units: [
        { ...ashe.units[0], items: [{ id: 'DA_Emblem_Colosso', name: 'Emblema', icon: '' }] },
        { ...ashe.units[1], items: [{ id: 'DA_InfinityEdge', name: 'Gume do Infinito', icon: '' }] },
      ],
    }
    let board = cycleComponent(emptyBoard(), 'bfsword')
    board = cycleComponent(board, 'sparringgloves')
    const guide = buildGuide({ ...meta, comps: [routed] }, board)
    assert.equal(guide.headline, 'Fecha Gume do Infinito (Espada + Luvas) em Lulu.')
  })

  it('duas espadas fecham Lâmina Mortal e uma só não fecha', () => {
    const deathblade: Comp = {
      ...ashe,
      units: [
        {
          ...ashe.units[0],
          items: [{ id: 'DA_Deathblade', name: 'Lâmina Mortal', icon: '' }],
        },
      ],
    }
    const local = { ...meta, comps: [deathblade] }
    const one = cycleComponent(emptyBoard(), 'bfsword')
    assert.equal(buildGuide(local, one).crafts.length, 0)
    const two = cycleComponent(one, 'bfsword')
    assert.equal(buildGuide(local, two).crafts.length, 1)
  })

  it('a loja reconhecida entra na frase quando a peça falta', () => {
    const guide = buildGuide(meta, emptyBoard(), [
      { slot: 0, championId: 'DA_Jhin19', name: 'Jhin', confidence: 0.8 },
    ])
    assert.match(guide.headline, /loja/)
  })
})

describe('leitura de ícone', () => {
  it('um recorte idêntico casa com confiança alta e folga sobre o outro', () => {
    const width = 4
    const height = 4
    const bitmap = new Uint8Array(width * height * 4)
    for (let index = 0; index < width * height; index += 1) {
      bitmap[index * 4] = 20
      bitmap[index * 4 + 1] = 180
      bitmap[index * 4 + 2] = 40
    }
    const sample = sampleBgra(bitmap, width, height, { x: 0, y: 0, w: 1, h: 1 }, 2)
    const other = sample.map((value) => 255 - value)
    const match = bestIconMatch(sample, [
      { championId: 'other', name: 'Outra', sample: other },
      { championId: 'ashe', name: 'Ashe', sample },
    ])
    assert.equal(match?.championId, 'ashe')
    assert.ok((match?.confidence ?? 0) > 0.95)
    assert.ok((match?.gap ?? 0) > 0.2)
    assert.equal(colorDistance(sample, sample), 0)
  })
})
