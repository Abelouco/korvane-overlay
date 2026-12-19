import { t } from './i18n'
// Formato oficial do planejador de builds (.build, versão 1, marcado como experimental pela GGG).
// https://www.pathofexile.com/developer/docs/game

export type BuildSpan = { from: number; to: number | null }

export type BuildGem = { id: string; span: BuildSpan; note: string }

export type BuildSkill = BuildGem & { supports: BuildGem[] }

export type BuildPassive = { id: string; span: BuildSpan; note: string; weaponSet: number }

export type BuildSlot = { slot: string; span: BuildSpan; unique: string; note: string }

export type PoeBuild = {
  name: string
  author: string
  description: string
  ascendancy: string
  skills: BuildSkill[]
  passives: BuildPassive[]
  slots: BuildSlot[]
}

const SLOT_PT: Record<string, string> = {
  weapon1: 'Arma 1',
  weapon2: 'Arma 2',
  offhand1: 'Mão secundária 1',
  offhand2: 'Mão secundária 2',
  helm1: 'Elmo',
  bodyarmour1: 'Peitoral',
  gloves1: 'Luvas',
  boots1: 'Botas',
  belt1: 'Cinto',
  amulet1: 'Amuleto',
  ring1: 'Anel 1',
  ring2: 'Anel 2',
  flask1: 'Frascos',
  charm1: 'Patuás',
}

export function parseBuild(source: string): PoeBuild | null {
  let raw: unknown
  try {
    raw = JSON.parse(source.replace(/^﻿/, ''))
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const root = raw as Record<string, unknown>
  const build: PoeBuild = {
    name: clean(root.name, 120) || t('Build sem nome'),
    author: clean(root.author, 80),
    description: clean(root.description, 600),
    ascendancy: clean(root.ascendancy, 60),
    skills: list(root.skills, 200).map(readSkill).filter(present),
    passives: list(root.passives, 600).map(readPassive).filter(present),
    slots: list(root.inventory_slots, 200).map(readSlot).filter(present),
  }
  if (build.skills.length + build.passives.length + build.slots.length === 0) return null
  return build
}

export function inSpan(span: BuildSpan, level: number): boolean {
  return level >= span.from && (span.to === null || level <= span.to)
}

/** Próximo nível em que a build muda alguma coisa. */
export function nextMilestone(build: PoeBuild, level: number): number | null {
  const starts = [
    ...build.skills.flatMap((skill) => [skill.span.from, ...skill.supports.map((gem) => gem.span.from)]),
    ...build.passives.map((node) => node.span.from),
    ...build.slots.map((slot) => slot.span.from),
  ].filter((from) => from > level)
  return starts.length > 0 ? Math.min(...starts) : null
}

export function slotName(slot: string): string {
  const known = SLOT_PT[slot.toLowerCase()]
  if (known) return t(known)
  return slot.replace(/(\d+)$/, ' $1')
}

/** "Metadata/Items/Gems/SkillGemX" e "Metadata/Items/Gem/SkillGemX" são a mesma gema. */
export function gemKey(id: string): string {
  return (id.split('/').pop() ?? id).toLowerCase()
}

/** O texto do planejador aceita marcação, inclusive aninhada: <bold>{texto}. Fica só o texto. */
export function stripMarkup(value: string): string {
  let text = value
  for (let pass = 0; pass < 8; pass += 1) {
    const next = text.replace(/<[^<>{}]{1,40}>\s*\{([^{}]*)\}/g, '$1')
    if (next === text) break
    text = next
  }
  return text.replace(/<[^<>]{1,40}>/g, '')
}

type Entry = BuildGem & { record: Record<string, unknown> }

function readSkill(value: unknown): BuildSkill | null {
  const base = readEntry(value)
  if (!base) return null
  const supports = list(base.record.support_skills, 20)
    .map(readEntry)
    .filter(present)
    .map(({ id, span, note }) => ({ id, span, note }))
  return { id: base.id, span: base.span, note: base.note, supports }
}

function readPassive(value: unknown): BuildPassive | null {
  const base = readEntry(value)
  if (!base) return null
  const set = base.record.weapon_set
  return { id: base.id, span: base.span, note: base.note, weaponSet: set === 1 || set === 2 ? set : 0 }
}

function readSlot(value: unknown): BuildSlot | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const slot = clean(record.inventory_id, 40)
  const unique = clean(record.unique_name, 80)
  const note = clean(record.additional_text, 400)
  if (!slot || (!unique && !note)) return null
  return { slot, span: readSpan(record.level_interval), unique, note }
}

function readEntry(value: unknown): Entry | null {
  const record = typeof value === 'string' ? { id: value } : value
  if (!record || typeof record !== 'object') return null
  const fields = record as Record<string, unknown>
  const id = clean(fields.id, 160)
  if (!id) return null
  return { id, span: readSpan(fields.level_interval), note: clean(fields.additional_text, 400), record: fields }
}

function readSpan(value: unknown): BuildSpan {
  if (typeof value === 'number' && Number.isFinite(value)) return { from: Math.max(0, value), to: null }
  if (Array.isArray(value) && typeof value[0] === 'number') {
    const to = typeof value[1] === 'number' && value[1] >= value[0] && value[1] < 100 ? value[1] : null
    return { from: Math.max(0, value[0]), to }
  }
  return { from: 0, to: null }
}

function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return stripMarkup(value)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim()
    .slice(0, max)
}

function list(value: unknown, max: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, max) : []
}

function present<T>(value: T | null): value is T {
  return value !== null
}
