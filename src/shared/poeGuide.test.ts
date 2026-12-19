import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { gemKey, inSpan, nextMilestone, parseBuild, slotName, stripMarkup } from './poeBuild'
import { REWARDS, ZONES, levelGap, missedRewards, rewardTotal, viewZone, zoneById } from './poeCampaign'
import { currentCharacter, emptyPoeLog, ownCharacters, parseLogLine, readLog } from './poeLog'
import { aliasesFor } from './poeNames'

const HEAD = '2026/12/16 01:41:27 23368218 2caa05ff'

describe('registro do jogo', () => {
  it('lê zona, cena, nível e morte', () => {
    assert.deepEqual(parseLogLine(`${HEAD} [DEBUG Client 17272] Generating level 4 area "G1_4" with seed 1712727010\r`), {
      kind: 'area',
      at: new Date(2026, 11, 16, 1, 41, 27).getTime(),
      level: 4,
      id: 'G1_4',
    })
    const log = readLog(
      emptyPoeLog(),
      [
        `${HEAD} [DEBUG Client 1] Generating level 4 area "G1_4" with seed 1`,
        `${HEAD} [INFO Client 1] [SCENE] Set Source [(null)]`,
        `${HEAD} [INFO Client 1] [SCENE] Set Source [Grelwood]`,
        `${HEAD} [INFO Client 1] [SCENE] Set Source [Ato 1]`,
        `${HEAD} [INFO Client 1] : Fulano (Monge) chegou ao nível 8`,
        `${HEAD} [INFO Client 1] : Fulano morreu.`,
      ].join('\n'),
    )
    assert.equal(log.areaId, 'G1_4')
    assert.equal(log.sceneName, 'Grelwood')
    assert.deepEqual(log.characters, [{ name: 'Fulano', className: 'Monge', level: 8 }])
    assert.equal(log.deaths.Fulano, 1)
  })

  it('lê o cliente em inglês', () => {
    assert.equal(parseLogLine(`${HEAD} [INFO Client 1] : Someone (Witch) is now level 12`)?.kind, 'level')
    assert.equal(parseLogLine(`${HEAD} [INFO Client 1] : Someone has been slain.`)?.kind, 'death')
  })

  it('conversa de jogador não vira evento', () => {
    for (const text of ['#Fulano: Beltrano (Monge) chegou ao nível 90', '@De Fulano: : Fulano morreu.', '$Fulano: oi']) {
      assert.equal(parseLogLine(`${HEAD} [INFO Client 1] ${text}`), null)
    }
  })

  it('não confunde quem entrou na área com o dono da tela', () => {
    const log = readLog(
      emptyPoeLog(),
      [
        `${HEAD} [INFO Client 1] : Dono (Monge) chegou ao nível 8`,
        `${HEAD} [INFO Client 1] : Visita entrou na área.`,
        `${HEAD} [INFO Client 1] : Visita (Bruxa) chegou ao nível 40`,
      ].join('\n'),
    )
    assert.deepEqual(ownCharacters(log).map((entry) => entry.name), ['Dono'])
    assert.equal(currentCharacter(log, null)?.name, 'Dono')
    assert.equal(currentCharacter(log, 'Visita')?.name, 'Visita')
  })
})

describe('campanha', () => {
  it('toda ligação e toda recompensa apontam para uma zona que existe', () => {
    assert.equal(new Set(ZONES.map((zone) => zone.id)).size, ZONES.length)
    for (const zone of ZONES) if (zone.next) assert.ok(zoneById(zone.next), zone.id)
    for (const reward of REWARDS) assert.ok(zoneById(reward.zoneId), reward.id)
    assert.equal(new Set(REWARDS.map((reward) => reward.id)).size, REWARDS.length)
  })

  it('o caminho principal vai da primeira zona à última sem laço', () => {
    const seen = new Set<string>()
    let zone = zoneById('G1_1')
    while (zone) {
      assert.ok(!seen.has(zone.id), zone.id)
      seen.add(zone.id)
      zone = zoneById(zone.next)
    }
    assert.ok(seen.has('G6_6_2'))
    assert.deepEqual(ZONES.filter((entry) => !entry.optional && !seen.has(entry.id)).map((entry) => entry.id), [])
  })

  it('soma só o que é certo e separa o que falta confirmar', () => {
    assert.deepEqual(rewardTotal('spirit', ['a1-mists']), { done: 30, sure: 100, doubtful: 0 })
    const points = rewardTotal('points', [])
    assert.equal(points.sure + points.doubtful, 24)
    assert.equal(points.doubtful, 6)
  })

  it('aponta a recompensa que ficou para trás', () => {
    const missed = missedRewards('G2_1', ['a1-mists']).map((reward) => reward.id)
    assert.ok(missed.includes('a1-crowbell'))
    assert.ok(!missed.includes('a1-mists'))
    assert.ok(missed.every((id) => id.startsWith('a1-')))
  })

  it('usa o nível do registro e não inventa nível em cidade', () => {
    assert.equal(viewZone('G1_4', 4)?.name, 'Grelwood')
    assert.equal(viewZone('G4_1_1', 49)?.level, 49)
    assert.equal(viewZone('G1_town', 15)?.level, 0)
    assert.equal(viewZone('G1_town', 15)?.next, null)
    assert.equal(viewZone('G1_1', 1)?.next?.id, 'G1_town')
    assert.equal(viewZone('MapMesa', 70, 'Mesa')?.name, 'Mesa')
    assert.equal(viewZone('G2_3a', 20)?.zone?.id, 'G2_3')
  })

  it('escreve a diferença de nível', () => {
    assert.deepEqual(levelGap(8, 12), { diff: -4, tone: 'bad', text: '4 níveis abaixo da área' })
    assert.equal(levelGap(11, 12)?.text, '1 nível abaixo da área')
    assert.equal(levelGap(null, 12), null)
  })
})

describe('arquivo .build', () => {
  const source = JSON.stringify({
    name: '<bold>{Monge <rgb(1,2,3)>{Tempestade}}',
    ascendancy: 'Monk2',
    passives: ['spell_damage1', { id: 'energy2', level_interval: [10, 100], weapon_set: 1 }],
    skills: [
      'Metadata/Items/Gem/SkillGemTempestFlurry',
      { id: 'Metadata/Items/Gems/SkillGemX', level_interval: 12, support_skills: [{ id: 'Metadata/Items/Gems/SupportGemY', level_interval: [14, 20] }] },
    ],
    inventory_slots: [{ inventory_id: 'Ring1', unique_name: 'Anel Único' }, { inventory_id: 'Helm1' }],
  })

  it('lê as três partes e tira a marcação', () => {
    const build = parseBuild(source)
    assert.ok(build)
    assert.equal(build.name, 'Monge Tempestade')
    assert.deepEqual(build.passives[1], { id: 'energy2', span: { from: 10, to: null }, note: '', weaponSet: 1 })
    assert.deepEqual(build.skills[1].supports[0].span, { from: 14, to: 20 })
    assert.equal(build.slots.length, 1)
    assert.equal(nextMilestone(build, 8), 10)
    assert.equal(nextMilestone(build, 14), null)
    assert.equal(inSpan({ from: 12, to: null }, 90), true)
  })

  it('recusa arquivo estragado ou vazio', () => {
    assert.equal(parseBuild('{'), null)
    assert.equal(parseBuild('[]'), null)
    assert.equal(parseBuild('{"name":"nada"}'), null)
  })

  it('trata os dois caminhos de gema como a mesma', () => {
    assert.equal(gemKey('Metadata/Items/Gem/SkillGemX'), gemKey('Metadata/Items/Gems/SkillGemX'))
    assert.equal(slotName('BodyArmour1'), 'Peitoral')
    assert.equal(stripMarkup('a <i>{b} c'), 'a b c')
  })
})

describe('nomes do cliente em português', () => {
  it('a tabela oficial vem primeiro', () => {
    assert.equal(aliasesFor('Spark')[0], 'Centelha')
    assert.ok(aliasesFor('Abiding Hex').includes('Feitiço Persistente'))
    assert.deepEqual(aliasesFor('Gema que não existe'), [])
  })
})
