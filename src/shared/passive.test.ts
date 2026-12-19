import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nodesFromLua, type PassiveNode } from './passiveLua'
import { aggregateEnglish, passiveName, showLine, spokenLines, toPortuguese } from './passiveSpeech'
import { matchNode, readTree, type SkillLens } from './passiveTree'
import { decidePoe, type PoeGem, type PoeSight } from './poe'

const fire: SkillLens = { name: 'Bola de Fogo', tags: ['spell', 'fire', 'projectile'], attribute: 'intelligence' }

function node(partial: Partial<PassiveNode> & Pick<PassiveNode, 'id' | 'name' | 'stats'>): PassiveNode {
  return {
    icon: partial.icon ?? '',
    kind: partial.kind ?? 'notable',
    ascendancy: partial.ascendancy ?? '',
    classes: partial.classes ?? [],
    x: partial.x ?? 0,
    y: partial.y ?? 0,
    links: partial.links ?? [],
    switchable: partial.switchable ?? false,
    ...partial,
  }
}

function sight(partial: Partial<PoeSight> = {}): PoeSight {
  return {
    gameOpen: true,
    libraryReady: true,
    windowFound: true,
    text: '',
    focusId: null,
    focusLabel: null,
    ...partial,
  }
}

const gem: PoeGem = {
  id: 'fire',
  name: 'Fireball',
  kind: 'active',
  tags: ['spell', 'fire', 'projectile'],
  weights: { strength: 0, dexterity: 0, intelligence: 100 },
  aliases: ['Bola de Fogo'],
  icon: 'fire.png',
  lineage: false,
}

describe('fala das passivas', () => {
  it('traduz evasão, mana e vida por inimigo', () => {
    assert.equal(toPortuguese('+16 to Evasion Rating'), '+16 de evasão')
    assert.equal(toPortuguese('20% increased Mana Regeneration Rate'), '+20% velocidade de regeneração de mana')
    assert.equal(toPortuguese('Gain 3 Life per enemy killed'), '+3 de vida por inimigo morto')
  })

  it('soma o mesmo efeito desde o primeiro ponto', () => {
    const lines = aggregateEnglish(['+10 to Strength', '+6 to Strength']).map((line) => showLine(line))
    assert.deepEqual(lines, ['+16 de Força'])
  })


  it('usa o texto oficial do cliente quando existe', () => {
    assert.equal(showLine('Recover 3% of maximum Life on Kill'), 'Recupera 3% de vida máxima ao matar')
    assert.equal(showLine('+5 to any Attribute'), '+5 em um atributo à sua escolha')
  })

  it('junta a frase que a árvore quebra em duas linhas', () => {
    const lines = spokenLines(['20% increased Mana Regeneration Rate', 'if you have moved Recently'])
    assert.equal(lines.length, 1)
  })

  it('dá nome em português ao ponto', () => {
    assert.equal(passiveName({ name: 'Step Like Mist', kind: 'notable', stats: [] }), 'Ande como a Névoa')
    assert.equal(passiveName({ key: 'x1', name: 'Qualquer', kind: 'notable', stats: [] }, { x1: 'Do registro' }), 'Do registro')
    assert.equal(passiveName({ name: 'Stun Buildup', kind: 'small', stats: ['20% increased Stun Buildup'] }), 'Acúmulo de atordoamento')
  })
})

describe('ponto sob o mouse', () => {
  const evasion = node({ id: 1, name: 'Evasion', stats: ['+16 to Evasion Rating'], icon: 'eva.png' })
  const spell = node({ id: 2, name: 'Spell Damage', stats: ['12% increased Spell Damage'], icon: 'spell.png' })
  const attack = node({ id: 3, name: 'Attack Damage', stats: ['14% increased Attack Damage'] })
  const travel = node({ id: 4, name: 'Strength', kind: 'small', stats: ['+10 to Dexterity'] })
  const catalog = [evasion, spell, attack, travel]

  it('reconhece o nome e devolve o ícone', () => {
    const read = readTree({
      text: 'Pontos de Passiva\nSpell Damage\n12% increased Spell Damage',
      hoverText: '',
      nodes: catalog,
      allocatedIds: [],
      skill: fire,
      gearText: '',
    })
    assert.equal(read.passive?.name, 'Spell Damage')
    assert.equal(read.passive?.icon, 'spell.png')
    assert.equal(read.passive?.lines[0], 'Dano mágico aumentado em 12%')
    assert.equal(read.tone, 'good')
    assert.match(read.headline, /Bola de Fogo/)
  })

  it('dano de ataque não serve para magia', () => {
    const hit = matchNode('Attack Damage\n14% increased Attack Damage', catalog)
    assert.equal(hit?.id, 3)
    const read = readTree({
      text: 'Pontos de Passiva\nAttack Damage\n14% increased Attack Damage',
      hoverText: '',
      nodes: catalog,
      allocatedIds: [],
      skill: fire,
      gearText: '',
    })
    assert.equal(read.tone, 'bad')
    assert.match(read.headline, /Não vale/)
  })

  it('atributo de caminho não manda pegar', () => {
    const read = readTree({
      text: 'Pontos de Passiva\nStrength\n+10 to Dexterity',
      hoverText: '',
      nodes: catalog,
      allocatedIds: [],
      skill: fire,
      gearText: '',
    })
    assert.equal(read.tone, 'neutral')
    assert.match(read.headline, /caminho/)
  })

  it('soma os pontos alocados', () => {
    const second = node({ id: 5, name: 'More Evasion', stats: ['+8 to Evasion Rating'] })
    const read = readTree({
      text: 'Pontos de Passiva 12',
      hoverText: '',
      nodes: [evasion, second],
      allocatedIds: [1, 5],
      skill: fire,
      gearText: '',
    })
    assert.ok(read.build.some((line) => line === '+24 de evasão'))
    assert.match(read.reason, /evasão/)
  })
})

describe('lua da árvore', () => {
  it('lê um nó com posição e stat', () => {
    const source = `return {
      constants={ orbitRadii={ [1]=0, [2]=82 }, skillsPerOrbit={ [1]=1, [2]=12 } },
      groups={ [7]={ x=100, y=50, nodes={ [1]=4 } } },
      nodes={ [4]={ skill=4, group=7, orbit=0, orbitIndex=0, name="Spell Damage", icon="Art/spell.png", isNotable=true, stats={ [1]="12% increased Spell Damage" }, connections={ [1]={ id=9, orbit=0 } } } }
    }`
    const nodes = nodesFromLua(source)
    assert.equal(nodes.length, 1)
    assert.equal(nodes[0].name, 'Spell Damage')
    assert.equal(nodes[0].stats[0], '12% increased Spell Damage')
    assert.equal(nodes[0].x, 100)
    assert.equal(nodes[0].y, 50)
    assert.deepEqual(nodes[0].links, [9])
    assert.match(nodes[0].icon, /spell\.webp$/)
  })
})

describe('decisão com catálogo', () => {
  it('mostra a passiva e a soma sem cair só no aviso de página aberta', () => {
    const nodes = [
      node({ id: 8, name: 'Mana Flow', stats: ['20% increased Mana Regeneration Rate'], icon: 'mana.png' }),
      node({ id: 9, name: 'On Kill', stats: ['Gain 3 Life per enemy killed'] }),
    ]
    const live = decidePoe([gem], sight({
      text: 'Pontos de Passiva\nMana Flow\n20% increased Mana Regeneration Rate',
      focusId: 'fire',
      focusLabel: 'Bola de Fogo',
      passives: nodes,
      allocatedIds: [8, 9],
    }))
    assert.equal(live.stance, 'tree')
    assert.equal(live.passive?.name, 'Mana Flow')
    assert.match(live.passive?.lines.join(' ') ?? '', /regeneração de mana/)
    assert.ok(live.build.some((line) => line.includes('vida por inimigo morto')))
    assert.doesNotMatch(live.headline, /está aberta/)
  })
})

describe('leitura suja da tela', () => {
  const nodes = [
    node({ id: 1, name: 'Step Like Mist', stats: ['4% increased Movement Speed', '15% increased Mana Regeneration Rate'], icon: 'mist.png' }),
    node({ id: 2, name: 'Life from Death', stats: ['Recover 3% of maximum Life on Kill'] }),
    node({ id: 3, name: 'Mana Regeneration', kind: 'small', stats: ['10% increased Mana Regeneration Rate'] }),
  ]
  const junk = [
    'Pontos de Passiva 0\nl3 |~ Wq RnT ooo 15 4%\nFPS 144 ms 22\n+3 ## xx vld rni',
    'Árvore de habilidades passivas\n+16% zzqx vrrk 10% bl\nMnaa Rgnrt 15',
    'Pontos de Passiva\nConjunto de Armas I\nBuscar...\n8 x 12% 3% @@',
  ]

  it('nunca mostra o que leu quando não reconhece o ponto', () => {
    for (const text of junk) {
      for (const hoverText of ['', text]) {
        const live = decidePoe([gem], sight({ text, hoverText, passives: nodes, allocatedIds: [3] }))
        const shown = JSON.stringify(live)
        assert.equal(live.passive, null)
        for (const word of text.split(/\s+/).filter((part) => /[a-z]/i.test(part) && part.length > 2 && !/pontos|passiv|habilidades|árvore|armas/i.test(part))) {
          assert.ok(!shown.includes(word), `"${word}" apareceu em ${shown}`)
        }
      }
    }
  })

  it('não mostra texto da tela nem com a árvore ainda chegando', () => {
    const live = decidePoe([gem], sight({ text: junk[1], hoverText: junk[1], passives: [] }))
    assert.doesNotMatch(JSON.stringify(live), /zzqx|Rgnrt/)
  })

  it('reconhece o nome em português, com uma letra trocada pela leitura', () => {
    assert.equal(matchNode('ANDE COMO A NÉVOA\r\nlixo 12', nodes)?.id, 1)
    assert.equal(matchNode('Ande como a Nevoo', nodes)?.id, 1)
    assert.equal(matchNode('Ande com o vento', nodes), null)
  })

  it('reconhece pelo efeito completo quando o nome não foi lido', () => {
    assert.equal(matchNode('x\n4% increased Movement Speed\n15% increased Mana Regeneration Rate', nodes)?.id, 1)
    assert.equal(matchNode('15% increased Mana', nodes), null)
  })
})
