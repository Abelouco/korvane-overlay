import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { decidePoe, emptyPoeLive, poeHasDecision, reduceGems, type PoeGem, type PoeSight } from './poe'

const fire: PoeGem = {
  id: 'fire',
  name: 'Fireball',
  kind: 'active',
  tags: ['spell', 'fire', 'projectile'],
  weights: { strength: 0, dexterity: 0, intelligence: 100 },
  aliases: ['Bola de Fogo'],
  icon: 'fire.png',
  lineage: false,
}

const support: PoeGem = {
  id: 'conc',
  name: 'Concentrated Effect',
  kind: 'support',
  tags: ['spell', 'area'],
  weights: { strength: 0, dexterity: 0, intelligence: 0 },
  aliases: ['Efeito Concentrado'],
  icon: 'conc.png',
  lineage: false,
}

const dodge: PoeGem = {
  id: 'dodge',
  name: 'Dodge Roll',
  kind: 'active',
  tags: ['attack', 'movement'],
  weights: { strength: 0, dexterity: 100, intelligence: 0 },
  aliases: [],
  icon: 'dodge.png',
  lineage: false,
}

const arrow: PoeGem = {
  id: 'arrow',
  name: 'Lightning Arrow',
  kind: 'active',
  tags: ['attack', 'projectile', 'lightning'],
  weights: { strength: 0, dexterity: 100, intelligence: 0 },
  aliases: ['Flecha Relampejante'],
  icon: 'arrow.png',
  lineage: false,
}

const catalog = [fire, support, dodge, arrow]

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

describe('decisão ao vivo', () => {
  it('sem o cliente, fica em silêncio', () => {
    const live = decidePoe(catalog, sight({ gameOpen: false, text: 'Raridade: Raro +40 de vida máxima' }))
    assert.equal(live.stance, 'wait')
    assert.equal(live.headline, '')
    assert.equal(poeHasDecision(live), false)
    assert.equal(poeHasDecision(emptyPoeLive()), false)
  })

  it('sem uma tela reconhecida, não fala em barra de gemas', () => {
    const live = decidePoe(catalog, sight({ text: 'Ponto de Controle' }))
    assert.equal(live.stance, 'wait')
    assert.equal(live.headline, '')
  })

  it('vida solta na HUD não vira item', () => {
    const live = decidePoe(catalog, sight({ text: '140 de vida 80 de mana', focusId: 'fire' }))
    assert.equal(live.stance, 'wait')
  })

  it('painel em português nomeia a skill e não indica suporte de lista pronta', () => {
    const live = decidePoe(catalog, sight({ text: 'Painel Soquete Bola de Fogo Efeito Concentrado' }))
    assert.equal(live.stance, 'panel')
    assert.equal(live.skillId, 'fire')
    assert.equal(live.skillName, 'Bola de Fogo')
    assert.match(live.reason, /Efeito Concentrado/)
    assert.doesNotMatch(`${live.headline} ${live.reason}`, /indica|recomenda|barra de gemas/i)
  })

  it('entre a skill e o deslocamento, fica com a skill', () => {
    const live = decidePoe(catalog, sight({ text: 'Socket Fireball Dodge Roll' }))
    assert.equal(live.stance, 'panel')
    assert.equal(live.skillId, 'fire')
  })

  it('lapidação cruza a skill com o suporte que compartilha tag', () => {
    const live = decidePoe(catalog, sight({ text: 'Gemcutting Engrave Fireball Concentrated Effect' }))
    assert.equal(live.stance, 'cutting')
    assert.equal(live.skillName, 'Fireball')
    assert.match(live.reason, /Concentrated Effect/)
    assert.doesNotMatch(`${live.headline} ${live.reason}`, /indica|o jogo/i)
  })

  it('item com vida, caos e espírito manda pegar contra a magia', () => {
    const text = 'Raridade: Raro\nClasse do Item: Elmos\n+80 de vida máxima\n+20% de resistência a caos\n+15 de Espírito\n+40 de Escudo de Energia máximo'
    const live = decidePoe(catalog, sight({ text, focusId: 'fire', focusLabel: 'Bola de Fogo' }))
    assert.equal(live.stance, 'take')
    assert.match(live.headline, /vida/)
    assert.equal(live.chips.some((chip) => chip.label === 'caos' && chip.tone === 'good'), true)
    assert.equal(live.chips.some((chip) => chip.label === 'espírito'), true)
  })

  it('dano a ataques não serve para magia', () => {
    const text = 'Raridade: Raro\nClasse do Item: Varinhas\nAdiciona 4 a 9 de Dano de Fogo a Ataques'
    const live = decidePoe(catalog, sight({ text, focusId: 'fire', focusLabel: 'Bola de Fogo' }))
    assert.equal(live.stance, 'leave')
    assert.match(live.headline, /ataques/)
    assert.match(live.headline, /Bola de Fogo/)
  })

  it('o mesmo dano a ataques serve para uma skill de ataque', () => {
    const text = 'Rarity: Rare\nItem Class: Bows\nAdds 4 to 9 Fire Damage to Attacks'
    const live = decidePoe(catalog, sight({ text, focusId: 'arrow', focusLabel: 'Flecha Relampejante' }))
    assert.equal(live.stance, 'take')
    assert.match(live.headline, /ataques/)
  })

  it('sem a skill no painel, não manda pegar nem deixar', () => {
    const text = 'Raridade: Raro\n+40 de vida máxima\n+18% de resistência a fogo'
    const live = decidePoe(catalog, sight({ text }))
    assert.equal(live.stance, 'note')
    assert.equal(poeHasDecision(live), true)
    assert.doesNotMatch(live.headline, /Serve|Não serve/)
  })

  it('o nome da skill no item vale antes de abrir o painel', () => {
    const text = 'Raridade: Raro\nClasse do Item: Cajados\n+2 ao Nível de todas as Gemas de Magia\nBola de Fogo'
    const live = decidePoe(catalog, sight({ text }))
    assert.equal(live.stance, 'take')
    assert.equal(live.skillId, 'fire')
    assert.match(live.headline, /magia/)
  })

  it('item sem mod legível fica em silêncio', () => {
    const live = decidePoe(catalog, sight({ text: 'Raridade: Raro' }))
    assert.equal(live.stance, 'wait')
  })

  it('não identificado, gema bruta, joalheiro e runa têm frase própria', () => {
    const closed = decidePoe(catalog, sight({ text: 'Raridade: Raro\nNão Identificado' }))
    assert.match(closed.headline, /Não identificado/)
    const uncut = decidePoe(catalog, sight({ text: 'Raridade: Moeda\nGema de Habilidade Bruta\nNível 12' }))
    assert.match(uncut.headline, /habilidade/)
    assert.match(uncut.headline, /12/)
    const jeweller = decidePoe(catalog, sight({ text: 'Raridade: Moeda\nOrbe do Joalheiro Perfeito' }))
    assert.match(jeweller.headline, /joalheiro/)
    const rune = decidePoe(catalog, sight({ text: 'Raridade: Moeda\nRuna do Ferro' }))
    assert.match(rune.headline, /Soquete/)
  })

  it('a árvore de passivas abre o overlay e pede um ponto', () => {
    const live = decidePoe(catalog, sight({ text: 'Árvore de habilidades passivas\nPontos de Passiva 4' }))
    assert.equal(live.stance, 'tree')
    assert.match(live.headline, /passivas/)
    assert.equal(poeHasDecision(live), true)
  })

  it('o ponto de dano de magia serve para a skill do painel', () => {
    const live = decidePoe(catalog, sight({
      text: 'Passive Points\n12% increased Spell Damage',
      focusId: 'fire',
      focusLabel: 'Bola de Fogo',
    }))
    assert.equal(live.stance, 'take')
    assert.match(live.headline, /Passiva serve/)
    assert.match(live.headline, /magia/)
    assert.equal(live.skillId, 'fire')
  })

  it('o ponto de dano a ataques não serve para magia', () => {
    const live = decidePoe(catalog, sight({
      text: 'Pontos de Passiva\nAdiciona 4 a 9 de Dano de Fogo a Ataques',
      focusId: 'fire',
      focusLabel: 'Bola de Fogo',
    }))
    assert.equal(live.stance, 'leave')
    assert.match(live.headline, /Passiva não serve/)
    assert.match(live.headline, /Bola de Fogo/)
  })

  it('sem a skill, o ponto de passiva não manda pegar', () => {
    const live = decidePoe(catalog, sight({ text: 'Pontos de Passiva\n+40 de vida máxima' }))
    assert.equal(live.stance, 'note')
    assert.doesNotMatch(live.headline, /Serve|Não serve/)
  })

  it('a janela que não foi lida não abre decisão', () => {
    const live = decidePoe(catalog, sight({ windowFound: false, text: '' }))
    assert.equal(live.stance, 'wait')
    assert.match(live.headline, /janela/)
    assert.equal(poeHasDecision(live), false)
  })
})

describe('lista de gemas', () => {
  it('guarda o nome em português e ignora o que não foi lançado', () => {
    const gems = reduceGems({
      'Metadata/Items/Gem/SkillGemFireball': {
        base_item: { id: 'Metadata/Items/Gem/SkillGemFireball', display_name: 'Fireball', release_state: 'released' },
        gem_type: 'active',
        tags: ['spell', 'fire'],
        requirement_weights: { strength: 0, dexterity: 0, intelligence: 100 },
        icon_dds_file: 'Art/2DArt/SkillIcons/4k/Fireball.dds',
      },
      'Metadata/Items/Gems/SupportGemConc': {
        base_item: { display_name: 'Concentrated Effect', release_state: 'released' },
        gem_type: 'support',
        tags: ['support'],
        is_lineage: false,
        icon_dds_file: 'Art/2DArt/SkillIcons/4k/Conc.dds',
      },
      'Metadata/Items/Gem/SupportGemLineage': {
        base_item: { display_name: 'Lineage One', release_state: 'released' },
        gem_type: 'support',
        is_lineage: true,
        icon_dds_file: 'Art/2DArt/SkillIcons/4k/Line.dds',
      },
      'Metadata/Items/Gem/SkillGemHidden': {
        base_item: { display_name: 'Hidden', release_state: 'unreleased' },
        gem_type: 'active',
        tags: [],
        icon_dds_file: 'Art/x.dds',
      },
    })
    const active = gems.find((gem) => gem.name === 'Fireball')
    assert.ok(active)
    assert.deepEqual(active?.aliases, ['Bola de Fogo'])
    assert.equal(active?.icon, 'https://repoe-fork.github.io/poe2/Art/2DArt/SkillIcons/4k/Fireball.png')
    assert.equal(gems.some((gem) => gem.name === 'Lineage One'), true)
    assert.equal(gems.some((gem) => gem.name === 'Hidden'), false)
  })
})
