import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { catalog, LANGUAGES, setLanguage, t } from './i18n'
import { BUILD_INFO } from './poeBuildInfo'
import { REWARDS, ZONES } from './poeCampaign'
import { DANGER_TITLE, DANGERS } from './poeDanger'
import { REFERENCE, SPECTRES } from './poeEndgame'
import { POE_HOTKEYS, PRICE_CATEGORIES } from './poeGuide'
import { TERMS } from './terms'

const OTHERS = ['en-US', 'es'] as const

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

function missing(keys: Iterable<string>): string[] {
  const out: string[] = []
  for (const key of new Set(keys)) {
    for (const language of OTHERS) {
      if (!(key in catalog(language))) out.push(`${language}: ${key}`)
    }
  }
  return out
}

/** Literais passados a t('…') ou msg('…') no código-fonte. */
function sourceKeys(): string[] {
  const root = join(__dirname, '..')
  const keys: string[] = []
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) {
        if (name !== 'i18n' && name !== 'node_modules') walk(path)
        continue
      }
      if (!/\.tsx?$/.test(name) || name.endsWith('.test.ts')) continue
      const text = readFileSync(path, 'utf8')
      for (const match of text.matchAll(/\b(?:t|msg)\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.push(match[1].replace(/\\'/g, "'"))
    }
  }
  walk(root)
  return keys
}

describe('i18n', () => {
  it('has the three languages, PT-BR first', () => {
    assert.deepEqual(LANGUAGES.map((language) => language.id), ['pt-BR', 'en-US', 'es'])
  })

  it('EN and ES catalogs have the same keys, with no empty text', () => {
    const en = catalog('en-US')
    const es = catalog('es')
    assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort())
    for (const language of OTHERS) {
      for (const [key, value] of Object.entries(catalog(language))) {
        assert.ok(value.trim().length > 0 || key.trim().length === 0, `${language}: empty text for ${key}`)
        assert.deepEqual(placeholders(value), placeholders(key), `${language}: placeholders differ in ${key}`)
      }
    }
  })

  it('every t() and msg() literal in the source exists in all languages', () => {
    const keys = sourceKeys()
    assert.ok(keys.length > 300)
    assert.deepEqual(missing(keys), [])
  })

  it('every shown data text exists in all languages', () => {
    const keys = [
      DANGER_TITLE,
      ...TERMS.flatMap((section) => [section.title, ...section.paragraphs]),
      ...ZONES.flatMap((zone) => [zone.pt, zone.goal, ...(zone.boss ? [zone.boss] : [])]),
      ...REWARDS.flatMap((reward) => [reward.label, reward.from]),
      ...DANGERS.flatMap((danger) => [danger.boss, danger.threat, danger.avoid]),
      ...SPECTRES.flatMap((card) => [card.damage, card.why, card.where]),
      ...REFERENCE.map((entry) => entry.text),
      ...Object.values(BUILD_INFO).map((info) => info.description),
      ...POE_HOTKEYS.map((key) => key.label),
      ...PRICE_CATEGORIES.map((entry) => entry.label),
    ]
    assert.deepEqual(missing(keys), [])
  })

  it('t() switches language and fills placeholders', () => {
    try {
      assert.equal(t('nível {level}', { level: 3 }), 'nível 3')
      setLanguage('en-US')
      assert.equal(t('nível {level}', { level: 3 }), 'level 3')
      setLanguage('es')
      assert.equal(t('nível {level}', { level: 3 }), 'nivel 3')
      assert.equal(t('texto sem tradução'), 'texto sem tradução')
    } finally {
      setLanguage('pt-BR')
    }
  })
})
