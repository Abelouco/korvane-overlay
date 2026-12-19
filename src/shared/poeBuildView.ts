import { t } from './i18n'
import type { PassiveNode } from './passiveLua'
import { passiveName } from './passiveSpeech'
import { gemLabel, type PoeGem } from './poe'
import { gemKey, inSpan, nextMilestone, slotName, type BuildGem, type PoeBuild } from './poeBuild'
import type { BuildGemView, BuildView } from './poeGuide'

export function viewBuild(file: string, build: PoeBuild, level: number, gems: PoeGem[], passives: PassiveNode[]): BuildView {
  const catalog = new Map(gems.map((gem) => [gemKey(gem.id), gem]))
  const tree = new Map(passives.filter((node) => node.key).map((node) => [node.key, node]))
  const show = (entry: BuildGem): BuildGemView => {
    const gem = catalog.get(gemKey(entry.id))
    return { name: gem ? gemLabel(gem) : readable(entry.id), icon: gem?.icon ?? '', note: entry.note }
  }
  const nodes = build.passives.filter((node) => inSpan(node.span, level))
  const next = nextMilestone(build, level)
  return {
    file,
    name: build.name,
    author: build.author,
    ascendancy: build.ascendancy,
    description: build.description,
    level,
    skills: build.skills
      .filter((skill) => inSpan(skill.span, level))
      .map((skill) => ({
        ...show(skill),
        id: catalog.get(gemKey(skill.id))?.id ?? skill.id,
        supports: skill.supports.filter((gem) => inSpan(gem.span, level)).map(show),
      })),
    slots: build.slots
      .filter((slot) => inSpan(slot.span, level))
      .map((slot) => ({ label: slotName(slot.slot), unique: slot.unique, note: slot.note })),
    passives: { points: nodes.length, names: bigNodes(nodes.map((node) => node.id), tree) },
    next: next === null ? null : { level: next, lines: changesAt(build, next, show, tree) },
  }
}

function changesAt(
  build: PoeBuild,
  level: number,
  show: (entry: BuildGem) => BuildGemView,
  tree: Map<string | undefined, PassiveNode>,
): string[] {
  const lines: string[] = []
  for (const skill of build.skills) {
    if (skill.span.from === level) lines.push(show(skill).name)
    for (const gem of skill.supports) {
      if (gem.span.from === level && inSpan(skill.span, level)) lines.push(`${show(gem).name} em ${show(skill).name}`)
    }
  }
  for (const slot of build.slots) {
    if (slot.span.from === level) lines.push(slot.unique ? `${slotName(slot.slot)}: ${slot.unique}` : slotName(slot.slot))
  }
  const starting = build.passives.filter((node) => node.span.from === level)
  if (starting.length > 0) {
    const names = bigNodes(starting.map((node) => node.id), tree)
    lines.push(names.length > 0 ? t('Passivas: {list}', { list: names.slice(0, 3).join(', ') }) : t('{count} pontos de passiva', { count: starting.length }))
  }
  return [...new Set(lines)].slice(0, 6)
}

function bigNodes(ids: string[], tree: Map<string | undefined, PassiveNode>): string[] {
  return ids
    .map((id) => tree.get(id))
    .filter((node): node is PassiveNode => node !== undefined && (node.kind === 'notable' || node.kind === 'keystone'))
    .map((node) => passiveName(node))
}

function readable(id: string): string {
  const tail = id.split('/').pop() ?? id
  return tail.replace(/^(?:SkillGem|SupportGem|SpiritGem)/, '').replace(/([a-z])([A-Z])/g, '$1 $2') || tail
}
