import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { deflateSync, inflateSync } from 'node:zlib'
import { parsePobXml, pobBytes } from './poePob'

const XML = '<?xml version="1.0"?><PathOfBuilding2><Build level="92" className="Ranger" ascendClassName="Deadeye"/><Tree activeSpec="1"><Spec title="Campanha" nodes="1,2,3"/><Spec title="Final" nodes="1,2,3,40,41,41"/></Tree></PathOfBuilding2>'
const code = deflateSync(Buffer.from(XML)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_')

describe('código do Path of Building', () => {
  it('abre o código e fica com a árvore mais completa', () => {
    const bytes = pobBytes(`  ${code}\n`)
    assert.ok(bytes)
    const tree = parsePobXml(inflateSync(bytes).toString('utf8'))
    assert.deepEqual(tree, { nodes: [1, 2, 3, 40, 41], className: 'Ranger', ascendancy: 'Deadeye', level: 92 })
  })

  it('recusa texto que não é código', () => {
    assert.equal(pobBytes('oi'), null)
    assert.equal(pobBytes('isto não é um código válido de jeito nenhum'), null)
    assert.equal(parsePobXml('<PathOfBuilding2/>'), null)
  })
})

import { CLASS_BUILDS, classBuilds } from './poeClassBuilds'

describe('builds por classe', () => {
  it('tem 5 builds para cada uma das 10 classes, sem repetir', () => {
    assert.equal(Object.keys(CLASS_BUILDS).length, 10)
    for (const [name, list] of Object.entries(CLASS_BUILDS)) {
      assert.equal(classBuilds(name).length, 5, name)
      assert.equal(new Set(list.map((entry) => entry.name)).size, list.length, name)
    }
  })

  it('acha a classe pela ascendência', () => {
    assert.equal(classBuilds('Deadeye')[0]?.ascendancy !== undefined, true)
  })
})

it('toda build da lista tem a receita da árvore', async () => {
  const { CLASS_BUILDS } = await import('./poeClassBuilds')
  const { BUILD_TREES } = await import('./poeBuildTrees')
  for (const build of Object.values(CLASS_BUILDS).flat()) assert.ok(BUILD_TREES[build.name], build.name)
})

it('a classe em português acha as builds', async () => {
  const { classBuilds } = await import('./poeClassBuilds')
  assert.equal(classBuilds('Monge').length, 5)
})
