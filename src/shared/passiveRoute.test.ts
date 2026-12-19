import { buildPassiveMap, DISC_RADIUS } from './passiveMap'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { passiveIcon, type PassiveNode } from './passiveLua'
import { passiveName } from './passiveSpeech'
import { adviseRoutes, type RouteInput } from './passiveRoute'
import { emptyPoeLog, pointsOf, readLog } from './poeLog'
import { buildFileName, ladderTabs, webAllowed } from './poeWeb'

function node(id: number, key: string, links: number[], patch: Partial<PassiveNode> = {}): PassiveNode {
  return { id, key, name: key, icon: '', kind: 'small', ascendancy: '', classes: [], stats: ['10% increased Evasion Rating'], x: 0, y: 0, links, switchable: false, ...patch }
}

// começo - a1 - a2 - Alvo(5); a1 - b1 - Longe(7); ilha(9); asc(10)
const nodes = [
  node(1, 'inicio', [2], { kind: 'start', classes: ['Shadow', 'Monk'], stats: [] }),
  node(2, 'a1', []),
  node(3, 'a2', [2, 5]),
  node(5, 'alvo', [], { kind: 'notable', name: 'Alvo', stats: ['30% increased Evasion Rating', '10% increased maximum Life'] }),
  node(6, 'b1', [2], { stats: ['10% increased Spell Damage'] }),
  node(7, 'longe', [6], { kind: 'notable', name: 'Longe', stats: ['30% increased Spell Damage'] }),
  node(8, 'mastery', [2, 7], { stats: [] }),
  node(9, 'ilha', [], {}),
  node(10, 'asc', [1], { ascendancy: 'Invoker', kind: 'notable' }),
  node(20, 'outro', [21], { kind: 'start', classes: ['Marauder', 'Warrior'], stats: [] }),
  node(21, 'g1', []),
]

function advise(patch: Partial<RouteInput> = {}) {
  return adviseRoutes({ nodes, keys: ['a1'], guessed: false, names: {}, className: 'Monge', level: 3, ...patch })
}

describe('caminho na árvore', () => {
  it('avisa quando o histórico tem um buraco', () => {
    assert.match(advise({ keys: ['a1', 'ilha'] }).warning ?? '', /não encosta/)
    assert.match(advise({ keys: ['a1', 'sumiu'] }).warning ?? '', /não está na árvore/)
    assert.match(advise({ keys: [], level: 20 }).warning ?? '', /não tem os pontos/)
    assert.equal(advise().warning, null)
  })

})


const HEAD = '2026/12/16 01:41:27 23368218 2caa05ff'
const level = (name: string, value: number): string => `${HEAD} [INFO Client 1] : ${name} (Monge) chegou ao nível ${value}`
const take = (key: string): string => `${HEAD} [DEBUG Client 1] Successfully allocated passive skill id: ${key}, name: Nome ${key}`
const refund = (key: string): string => `${HEAD} [DEBUG Client 1] Successfully unallocated passive skill id: ${key}, name: Nome ${key}`
const login = `${HEAD} [INFO Client 1] Async connecting to sao.login.pathofexile2.com:21360`
const log = (...lines: string[]) => readLog(emptyPoeLog(), lines.join('\n'))

describe('pontos no registro', () => {
  it('guarda na ordem, desfaz e aprende o nome', () => {
    const state = log(login, level('Um', 2), take('a1'), level('Um', 3), take('a2'), refund('a1'))
    assert.deepEqual(pointsOf(state, 'Um'), { keys: ['a2'], guessed: false })
    assert.equal(state.passiveNames.a2, 'Nome a2')
  })

  it('ponto gasto antes de subir de nível na sessão vai para quem subir', () => {
    const state = log(login, level('Um', 2), take('a1'), login, take('b1'), level('Dois', 5), take('b2'))
    assert.deepEqual(pointsOf(state, 'Um').keys, ['a1'])
    assert.deepEqual(pointsOf(state, 'Dois').keys, ['b1', 'b2'])
  })

  it('sessão sem subida de nível fica com o último personagem, marcada como palpite', () => {
    const open = log(login, level('Um', 2), take('a1'), login, take('a2'))
    assert.deepEqual(pointsOf(open, 'Um'), { keys: ['a1', 'a2'], guessed: true })
    const closed = readLog(open, login)
    assert.deepEqual(pointsOf(closed, 'Um'), { keys: ['a1', 'a2'], guessed: false })
  })

  it('personagem recriado com o mesmo nome começa do zero', () => {
    const state = log(login, level('Um', 2), take('a1'), level('Um', 3), login, level('Um', 2), take('b1'))
    assert.deepEqual(pointsOf(state, 'Um').keys, ['b1'])
  })

  it('subida de nível de outra pessoa no grupo não leva os pontos', () => {
    const state = log(login, level('Um', 2), take('a1'), level('Colega', 30), take('a2'))
    assert.deepEqual(pointsOf(state, 'Um').keys, ['a1', 'a2'])
    assert.deepEqual(pointsOf(state, 'Colega').keys, [])
  })

  it('a conversa não consegue fingir um ponto', () => {
    const state = log(login, level('Um', 2), `${HEAD} [INFO Client 1] #Alguem: Successfully allocated passive skill id: a1, name: x`)
    assert.deepEqual(pointsOf(state, 'Um').keys, [])
  })
})

describe('ícone da passiva', () => {
  it('aponta para onde a imagem existe, até no cache antigo', () => {
    const good = 'https://cdn.poe2db.tw/image/Art/x/Y.webp'
    assert.equal(passiveIcon('Art/x/Y.png'), good)
    assert.equal(passiveIcon('https://repoe-fork.github.io/poe2/Art/x/Y.png'), good)
    assert.equal(passiveIcon(good), good)
    assert.equal(passiveIcon(''), '')
  })
})

describe('páginas embutidas', () => {
  it('só aceita os dois endereços por https', () => {
    assert.equal(webAllowed('https://pathofexile2.com/ladder/Standard'), true)
    assert.equal(webAllowed('https://poe.ninja/poe2/builds'), true)
    for (const url of ['http://poe.ninja/', 'https://poe.ninja.exemplo.com/', 'https://exemplo.com/?poe.ninja', 'file:///c:/', 'javascript:1']) {
      assert.equal(webAllowed(url), false, url)
    }
  })

  it('monta as ligas permanentes e a atual', () => {
    assert.deepEqual(ladderTabs(null).map((tab) => tab.label), ['Standard', 'Hardcore'])
    assert.equal(ladderTabs('Conquerors of Wraeclast')[3].url, 'https://pathofexile2.com/ladder/HC%20Conquerors%20of%20Wraeclast')
    assert.equal(ladderTabs('Standard').length, 2)
  })

  it('só guarda arquivo .build, sem sair da pasta', () => {
    assert.equal(buildFileName('Monge top.build'), 'Monge top.build')
    assert.equal(buildFileName('..\\..\\x.build'), 'x.build')
    assert.equal(buildFileName('x.exe'), null)
    assert.equal(buildFileName('.build'), null)
  })
})

describe('mapa de passivas', () => {
  const orbit = { group: 1, orbit: 2, gx: 0, gy: 0 }
  const tree = [
    node(1, 'a', [2, 90, 4], { ...orbit, x: -10 }),
    node(2, 'b', [1, 3], { ...orbit, y: -10 }),
    node(3, 'c', [], { ...orbit, orbit: 1, x: 10, y: 10 }),
    node(4, 'd', [5], { ascendancy: 'Invoker', x: 500, y: 100 }),
    node(5, 'e', [4], { ascendancy: 'Invoker', x: 503, y: 104 }),
    node(6, 'f', [], { ascendancy: 'Titan', x: 800 }),
    node(7, 'g', [2], { x: NaN }),
  ]

  it('usa arco na mesma órbita e reta entre órbitas, sem repetir ligações', () => {
    const map = buildPassiveMap(tree, null)
    assert.deepEqual(map.points.map((point) => point.id), [1, 2, 3])
    assert.deepEqual(map.edges, [[0, 1, 0, 0], [1, 2]])
  })

  it('centraliza só a ascendência atual sem distorcer nem ligar à árvore principal', () => {
    const { points, edges } = buildPassiveMap(tree, 'Invoker')
    assert.equal(points.length, 5)
    const [a, b] = points.slice(3)
    assert.equal(a.x, -b.x)
    assert.equal(a.y, -b.y)
    assert.ok(Math.hypot(a.x, a.y) < DISC_RADIUS)
    assert.equal(b.x / b.y, 0.75)
    assert.deepEqual(edges[2], [3, 4])
    assert.equal(edges.length, 3)
    for (const [i, j] of edges) assert.ok(points[i] && points[j])
  })

  it('não desenha os inícios de classe nem suas ligações no centro', () => {
    const { points, edges } = buildPassiveMap([
      node(1, 'inicio', [2, 3], { kind: 'start' }),
      node(2, 'perto', [], { x: 1 }),
      node(3, 'longe', [], { x: 100 }),
      node(4, 'oposto', [], { x: -100 }),
    ], null)
    assert.deepEqual(points.map((point) => point.id), [2, 3, 4])
    assert.deepEqual(edges, [])
  })

  it('ignora pontos desconhecidos e avisa quando o histórico é curto', () => {
    const view = advise({ keys: ['a1', 'asc', 'ausente'], level: 40 })
    assert.deepEqual(view.allocated, [2, 10])
    assert.equal(view.ascendancy, 'Invoker')
    assert.match(view.warning ?? '', /poucos pontos/)
  })
})

describe('atributos escolhidos', () => {
  it('soma os pontos de atributo numa linha só, sem nomear o atributo', () => {
    const attr = (id: number, key: string) => node(id, key, [2], { name: 'Attribute', stats: ['+5 to any Attribute'] })
    const view = adviseRoutes({ nodes: [...nodes, attr(30, 'dexterity3'), attr(31, 'intelligence10')], keys: ['a1', 'dexterity3', 'intelligence10'], guessed: false, names: {}, className: 'Monge', level: 5 })
    assert.equal(view.totals[0], '+10 em atributos escolhidos (2 pontos)')
    assert.ok(!view.totals.some((line) => /qualquer atributo|à sua escolha/.test(line)))
  })
})
