import { getLanguage, t } from './i18n'
import type { PassiveNode } from './passiveLua'
import { aggregateEnglish, effectsOf, foldText, kindNames, passiveName, showLine, spokenLines, type EffectKind } from './passiveSpeech'
import { PASSIVE_PT } from './poePassiveNames'

export type SkillLens = {
  name: string
  tags: string[]
  attribute: 'strength' | 'dexterity' | 'intelligence' | null
}

export type PassiveCard = {
  name: string
  icon: string | null
  lines: string[]
  verdict: string
  tone: 'good' | 'bad' | 'neutral'
}

export type TreeRead = {
  headline: string
  reason: string
  passive: PassiveCard | null
  build: string[]
  tone: 'good' | 'bad' | 'neutral'
}

export const CLASS_PT: Record<string, string> = {
  Warrior: 'Guerreiro',
  Ranger: 'Patrulheiro',
  Witch: 'Bruxa',
  Sorceress: 'Feiticeira',
  Monk: 'Monge',
  Mercenary: 'Mercenário',
  Huntress: 'Caçadora',
  Druid: 'Druida',
  Shadow: 'Sombra',
  Duelist: 'Duelista',
  Templar: 'Templário',
  Marauder: 'Marauder',
}

export const ASCENDANCY_CLASS: Record<string, string> = {
  Deadeye: 'Ranger',
  Pathfinder: 'Ranger',
  Titan: 'Warrior',
  Warbringer: 'Warrior',
  'Smith of Kitava': 'Warrior',
  Infernalist: 'Witch',
  'Blood Mage': 'Witch',
  Lich: 'Witch',
  Stormweaver: 'Sorceress',
  Chronomancer: 'Sorceress',
  'Disciple of Varashta': 'Sorceress',
  'Martial Artist': 'Monk',
  Invoker: 'Monk',
  'Acolyte of Chayula': 'Monk',
  Tactician: 'Mercenary',
  Witchhunter: 'Mercenary',
  'Gemling Legionnaire': 'Mercenary',
  Amazon: 'Huntress',
  'Spirit Walker': 'Huntress',
  Ritualist: 'Huntress',
  Oracle: 'Druid',
  Shaman: 'Druid',
  Assassin: 'Shadow',
  Infiltrator: 'Shadow',
  'Master at Arms': 'Duelist',
  Knight: 'Duelist',
}

/**
 * Cruza a leitura da tela com a árvore conhecida. O texto lido só serve para procurar o ponto:
 * nada dele vai para a interface. Sem ponto reconhecido, a resposta é uma frase fixa.
 */
export function readTree(input: {
  text: string
  hoverText: string
  nodes: PassiveNode[]
  allocatedIds: number[]
  names?: Record<string, string>
  skill: SkillLens | null
  gearText: string
}): TreeRead {
  const byId = new Map(input.nodes.map((node) => [node.id, node]))
  const allocated = input.allocatedIds.map((id) => byId.get(id)).filter((node): node is PassiveNode => Boolean(node))
  const sheet = summarize(allocated, input.skill)
  const hit = matchNode(input.hoverText, input.nodes, input.names) ?? matchNode(input.text, input.nodes, input.names)
  if (hit) {
    const card = cardFromNode(hit, input.skill, input.gearText, sheet.kinds, input.names)
    const owned = allocated.includes(hit) ? t('Você já tem este ponto.') : ''
    return { headline: card.verdict, reason: [owned, sheet.read].filter(Boolean).join(' '), passive: card, build: sheet.lines, tone: card.tone }
  }
  if (input.nodes.length === 0) {
    return { headline: t('A lista de passivas ainda está chegando.'), reason: t('Aperte a tecla de novo em alguns segundos.'), passive: null, build: [], tone: 'neutral' }
  }
  return {
    headline: t('Não reconheci um ponto sob o mouse.'),
    reason: [sheet.read].filter(Boolean).join(' '),
    passive: null,
    build: sheet.lines,
    tone: 'neutral',
  }
}

const SURE = 0.75

/** Só aceita nome igual ao da árvore ou um efeito que bate quase por inteiro e aponta para um ponto só. */
export function matchNode(text: string, nodes: PassiveNode[], names: Record<string, string> = {}): PassiveNode | null {
  const lines = [...new Set(text.split(/[\r\n]+/).map(foldText))].filter((line) => line.length >= 4)
  if (lines.length === 0) return null
  const words = new Set(foldText(text).split(' '))
  const exact: PassiveNode[] = []
  const close: PassiveNode[] = []
  for (const node of nodes) {
    const titles = [node.name, PASSIVE_PT[node.name], node.key ? names[node.key] : undefined].filter((name): name is string => Boolean(name)).map(foldText)
    if (titles.some((title) => lines.includes(title))) exact.push(node)
    else if (isBig(node) && titles.some((title) => lines.some((line) => nearly(title, line)))) close.push(node)
  }
  const named = exact.filter((node) => isBig(node) || likeness(node, words) >= SURE)
  return strongest(named, words) ?? strongest(close, words) ?? surest(nodes, words)
}

function isBig(node: PassiveNode): boolean {
  return node.kind === 'notable' || node.kind === 'keystone'
}

function strongest(nodes: PassiveNode[], words: Set<string>): PassiveNode | null {
  let best: PassiveNode | null = null
  let top = -1
  for (const node of nodes) {
    const score = likeness(node, words) + foldText(node.name).length / 1000
    if (score > top) {
      best = node
      top = score
    }
  }
  return best
}

function surest(nodes: PassiveNode[], words: Set<string>): PassiveNode | null {
  let best: PassiveNode[] = []
  let top = SURE
  for (const node of nodes) {
    // Uma linha curta aparece em dezenas de pontos e não prova nada sozinha.
    if (!isBig(node) || node.stats.length < 2) continue
    const score = likeness(node, words)
    if (score > top) {
      best = [node]
      top = score
    } else if (score === top && best.length > 0) best.push(node)
  }
  return best.length === 1 ? best[0] : null
}

/** Parte das palavras e dos números do efeito que apareceu na leitura, no pior dos casos entre as linhas. */
function likeness(node: PassiveNode, words: Set<string>): number {
  if (node.stats.length === 0) return 0
  return Math.min(...node.stats.map((line) => Math.max(shareOf(line, words), shareOf(showLine(line), words))))
}

function shareOf(line: string, words: Set<string>): number {
  const tokens = foldText(line).split(' ').filter((token) => token.length > 2 || /\d/.test(token))
  if (tokens.length === 0) return 0
  return tokens.filter((token) => words.has(token)).length / tokens.length
}

/** Aceita uma letra trocada pela leitura em nomes longos. */
function nearly(title: string, line: string): boolean {
  if (title.length < 9 || Math.abs(title.length - line.length) > 1) return false
  let start = 0
  while (start < title.length && title[start] === line[start]) start += 1
  let end = 0
  while (end < title.length - start && end < line.length - start && title[title.length - 1 - end] === line[line.length - 1 - end]) end += 1
  return Math.max(title.length, line.length) - start - end <= 1
}

function summarize(nodes: PassiveNode[], skill: SkillLens | null): { lines: string[]; read: string; kinds: Map<EffectKind, number> } {
  const english = nodes.flatMap((node) => node.stats)
  const lines = aggregateEnglish(english).map((line) => showLine(line))
  const kinds = tally(english)
  const className = classOf(nodes)
  const ascendancy = ascendancyOf(nodes)
  const read = describe(className, ascendancy, kinds, skill, nodes)
  return { lines, read, kinds }
}

function cardFromNode(node: PassiveNode, skill: SkillLens | null, gearText: string, build: Map<EffectKind, number>, names?: Record<string, string>): PassiveCard {
  const advice = advise(node.stats, node, skill, gearText, build)
  const lines = spokenLines(node.stats)
  if (node.switchable) lines.push(t('É uma de duas opções no mesmo lugar.'))
  return {
    name: passiveName(node, names),
    icon: node.icon || null,
    lines,
    verdict: advice.verdict,
    tone: advice.tone,
  }
}

function advise(
  lines: string[],
  node: PassiveNode | null,
  skill: SkillLens | null,
  gearText: string,
  build: Map<EffectKind, number>,
): { verdict: string; tone: 'good' | 'bad' | 'neutral' } {
  if (node?.kind === 'jewel') {
    return { tone: 'neutral', verdict: t('Soquete de joia. O efeito é o da joia, e esta leitura não vê a joia encaixada.') }
  }
  if (node?.kind === 'start') {
    const label = classLabel(node)
    return { tone: 'neutral', verdict: label ? t('Começo de {name}.', { name: label }) : t('Começo da classe.') }
  }
  if (node?.kind === 'keystone') return adviseKeystone(node, lines, skill, build)
  const effects = lines.flatMap((line) => effectsOf(line))
  const helpful = effects.filter((effect) => effect.up)
  const harmful = effects.filter((effect) => !effect.up)
  if (effects.length === 0) {
    return { tone: 'neutral', verdict: skill ? t('Estas linhas não mudam {skill}.', { skill: skill.name }) : t('O ponto está na tela, sem um efeito que eu saiba julgar.') }
  }
  const good = helpful.filter((effect) => supports(effect.kind, skill, gearText, build))
  const bad = [
    ...helpful.filter((effect) => conflicts(effect.kind, skill, gearText)),
    ...harmful.filter((effect) => supports(effect.kind, skill, gearText, build)),
  ]
  const uniqueGood = unique(good.map((effect) => effect.kind))
  const uniqueBad = unique(bad.map((effect) => effect.kind))
  const onlyTravel = uniqueGood.length === 0 && uniqueBad.length === 0 && helpful.every((effect) => effect.kind === 'str' || effect.kind === 'dex' || effect.kind === 'int')
  if (onlyTravel) {
    return {
      tone: 'neutral',
      verdict: skill ? t('Ponto de caminho. O atributo não é o de {skill}.', { skill: skill.name }) : t('Ponto de caminho. O atributo sozinho não fecha uma build.'),
    }
  }
  if (uniqueGood.length > 0 && uniqueBad.length === 0) {
    const who = skill?.name || classHint(skill, build)
    return { tone: 'good', verdict: who ? t('Vale a pena. {what} entra em {who}.', { what: cap(kindNames(uniqueGood)), who }) : t('Vale a pena. {what}.', { what: cap(kindNames(uniqueGood)) }) }
  }
  if (uniqueBad.length > 0 && uniqueGood.length === 0) {
    const who = skill?.name
    return {
      tone: 'bad',
      verdict: who ? t('Não vale. {what} não entra em {who}.', { what: cap(kindNames(uniqueBad)), who }) : t('Não vale para o rumo atual. {what} puxa para outro lado.', { what: cap(kindNames(uniqueBad)) }),
    }
  }
  if (uniqueGood.length > 0 && uniqueBad.length > 0) {
    return { tone: 'neutral', verdict: t('Misto. {good} ajuda e {bad} fica de fora.', { good: cap(kindNames(uniqueGood)), bad: kindNames(uniqueBad) }) }
  }
  return { tone: 'neutral', verdict: skill ? t('Não muda {skill} de forma clara.', { skill: skill.name }) : t('Efeito lido. Sem a skill no painel, não mando pegar nem deixar.') }
}

function adviseKeystone(node: PassiveNode, lines: string[], skill: SkillLens | null, build: Map<EffectKind, number>): { verdict: string; tone: 'good' | 'bad' | 'neutral' } {
  const text = `${node.name} ${lines.join(' ')}`
  const folded = foldText(text)
  const life = (build.get('life') ?? 0) > (build.get('es') ?? 0)
  const energy = (build.get('es') ?? 0) > 0
  const crit = (build.get('crit') ?? 0) > 0
  const evasion = (build.get('evasion') ?? 0) > (build.get('armour') ?? 0)
  if (/chaos inoculation|inoculacao ao caos/.test(folded)) {
    if (life) return { tone: 'bad', verdict: t('Não vale. Inoculação ao Caos zera a vida, e a árvore já investiu em vida.') }
    if (energy) return { tone: 'good', verdict: t('Vale se o escudo de energia for a reserva. A vida passa a ser 1.') }
    return { tone: 'neutral', verdict: t('Inoculação ao Caos deixa a vida em 1. Só fecha numa build de escudo de energia.') }
  }
  if (/blood magic|magia de sangue/.test(folded)) {
    if ((build.get('mana') ?? 0) > 2 || (build.get('regen') ?? 0) > 0 && folded.includes('mana')) {
      return { tone: 'bad', verdict: t('Não vale. Magia de Sangue troca mana por vida, e a árvore já depende de mana.') }
    }
    return { tone: 'neutral', verdict: t('Magia de Sangue faz a habilidade custar vida. Não feche se a build precisa de mana.') }
  }
  if (/mind over matter|mente sobre/.test(folded)) {
    if (/blood magic|magia de sangue/.test(folded)) return { tone: 'bad', verdict: 'Não vale junto de Magia de Sangue: uma gasta a vida e a outra protege com mana.' }
    if (skill && skill.tags.includes('spell')) return { tone: 'good', verdict: t('Vale para {skill}. Parte do dano sai da mana antes da vida.', { skill: skill.name }) }
    return { tone: 'neutral', verdict: t('Mente sobre a Matéria usa mana como reserva. Serve para magia com mana de sobra.') }
  }
  if (/iron reflexes|reflexos de ferro/.test(folded)) {
    if (evasion && !skill?.tags.includes('attack')) return { tone: 'bad', verdict: t('Não vale. Reflexos de Ferro converte evasão em armadura, e a árvore está em evasão.') }
    if ((build.get('armour') ?? 0) > 0) return { tone: 'good', verdict: t('Vale. A evasão vira armadura e soma na defesa que a árvore já tem.') }
    return { tone: 'neutral', verdict: t('Reflexos de Ferro transforma evasão em armadura. Não misture com uma build que precisa desviar.') }
  }
  if (/avatar of fire|avatar do fogo/.test(folded)) {
    if (skill && (skill.tags.includes('cold') || skill.tags.includes('lightning'))) {
      return { tone: 'bad', verdict: t('Não vale para {skill}. Avatar do Fogo converte o dano em fogo.', { skill: skill.name }) }
    }
    if (skill?.tags.includes('fire')) return { tone: 'good', verdict: t('Vale para {skill}. O dano passa a ser fogo.', { skill: skill.name }) }
    return { tone: 'neutral', verdict: t('Avatar do Fogo converte o dano em fogo. Quebra gelo, raio e caos.') }
  }
  if (/resolute technique|tecnica resoluta/.test(folded)) {
    if (crit) return { tone: 'bad', verdict: t('Não vale. Técnica Resoluta impede acerto crítico, e a árvore já tem crítico.') }
    if (skill?.tags.includes('attack')) return { tone: 'good', verdict: t('Vale para {skill} se a build não for de crítico. Os golpes não erram e não cravam.', { skill: skill.name }) }
    return { tone: 'neutral', verdict: t('Técnica Resoluta nunca crava e nunca erra. Só para ataque sem crítico.') }
  }
  if (/unwavering stance|postura inabalavel/.test(folded)) {
    if (evasion) return { tone: 'bad', verdict: t('Não vale. Postura Inabalável impede desviar, e a árvore está em evasão.') }
    return { tone: 'neutral', verdict: t('Postura Inabalável impede a evasão e segura o atordoamento. É de build parada, em armadura.') }
  }
  if (/zealot/.test(folded)) {
    if (energy) return { tone: 'good', verdict: t('Vale. A regeneração de vida que sobra passa para o escudo de energia.') }
    return { tone: 'neutral', verdict: t('Juramento do Fanático manda a regeneração de vida excedente para o escudo. Sem escudo, não faz nada útil.') }
  }
  if (/whispers of doom|extra curse|additional curse/.test(folded)) {
    if (skill?.tags.includes('curse')) return { tone: 'good', verdict: t('Vale para {skill}. Cabe mais uma maldição.', { skill: skill.name }) }
    return { tone: 'neutral', verdict: t('Abre espaço para mais uma maldição. Sem maldição na build, é um ponto caro.') }
  }
  const shown = lines.map((line) => showLine(line)).slice(0, 2).join(' ')
  return { tone: 'neutral', verdict: shown ? `Keystone. ${shown}` : t('Keystone {name}. O efeito é o texto dela.', { name: passiveName(node) }) }
}

function supports(kind: EffectKind, skill: SkillLens | null, gearText: string, build: Map<EffectKind, number>): boolean {
  if (kind === 'life' || kind === 'res' || kind === 'regen' || kind === 'on-kill' || kind === 'block') return true
  if (!skill) return classSupports(kind, build)
  const tags = new Set(skill.tags)
  if (kind === 'str') return skill.attribute === 'strength'
  if (kind === 'dex') return skill.attribute === 'dexterity'
  if (kind === 'int') return skill.attribute === 'intelligence' || tags.has('spell')
  if (kind === 'spell') return tags.has('spell') || tags.has('minion')
  if (kind === 'attack' || kind === 'speed') return tags.has('attack') || kind === 'speed'
  if (kind === 'melee') return tags.has('melee') || tags.has('slam') || tags.has('strike')
  if (kind === 'projectile') return tags.has('projectile') || /bow|arco|besta|crossbow/.test(foldText(gearText))
  if (kind === 'minion') return tags.has('minion')
  if (kind === 'totem') return tags.has('totem')
  if (kind === 'curse') return tags.has('curse')
  if (kind === 'fire' || kind === 'cold' || kind === 'lightning' || kind === 'chaos' || kind === 'physical') return tags.has(kind === 'physical' ? 'physical' : kind)
  if (kind === 'es') return tags.has('spell') || skill.attribute === 'intelligence' || (build.get('es') ?? 0) > 0
  if (kind === 'evasion') return skill.attribute === 'dexterity' || (build.get('evasion') ?? 0) >= (build.get('armour') ?? 0)
  if (kind === 'armour') return skill.attribute === 'strength' || (build.get('armour') ?? 0) >= (build.get('evasion') ?? 0)
  if (kind === 'crit') return tags.has('attack') || tags.has('spell')
  if (kind === 'mana' || kind === 'spirit') return tags.has('spell') || tags.has('minion')
  if (kind === 'leech') return tags.has('attack') || tags.has('spell')
  return false
}

function conflicts(kind: EffectKind, skill: SkillLens | null, gearText: string): boolean {
  if (!skill) return false
  const tags = new Set(skill.tags)
  const spell = tags.has('spell')
  const attack = tags.has('attack')
  if (kind === 'attack' && spell && !attack) return true
  if (kind === 'spell' && attack && !spell && !tags.has('minion')) return true
  if (kind === 'minion' && !tags.has('minion')) return true
  if (kind === 'melee' && tags.has('projectile') && !tags.has('melee')) return true
  if (kind === 'projectile' && tags.has('melee') && !tags.has('projectile') && !/bow|arco|besta/.test(foldText(gearText))) return true
  if ((kind === 'fire' || kind === 'cold' || kind === 'lightning' || kind === 'chaos') && !tags.has(kind) && (tags.has('fire') || tags.has('cold') || tags.has('lightning') || tags.has('chaos'))) {
    return true
  }
  return false
}

function classSupports(kind: EffectKind, build: Map<EffectKind, number>): boolean {
  if ((build.get('evasion') ?? 0) > (build.get('armour') ?? 0) + 1 && kind === 'armour') return false
  if ((build.get('armour') ?? 0) > (build.get('evasion') ?? 0) + 1 && kind === 'evasion') return false
  const top = [...build.entries()].sort((left, right) => right[1] - left[1])[0]
  if (!top) return kind === 'life' || kind === 'res'
  return top[0] === kind || kind === 'life' || kind === 'res'
}

function describe(className: string | null, ascendancy: string | null, kinds: Map<EffectKind, number>, skill: SkillLens | null, nodes: PassiveNode[]): string {
  if (nodes.length === 0) return ''
  const who = [className ? (getLanguage() === 'pt-BR' ? CLASS_PT[className] ?? className : className) : '', ascendancy].filter(Boolean).join(', ')
  const lean = topKinds(kinds)
  const leanText = lean.length ? kindNames(lean) : t('os pontos lidos')
  const skillText = skill ? skillSentence(skill, kinds) : ''
  const hole = (kinds.get('life') ?? 0) === 0 && (kinds.get('es') ?? 0) === 0 ? t(' Não vi vida nem escudo de energia.') : ''
  const resist = (kinds.get('res') ?? 0) === 0 ? t(' Não vi resistência.') : ''
  const head = who ? `${who}. ${t('A árvore soma {what}.', { what: leanText })}` : t('A árvore soma {what}.', { what: leanText })
  return `${head}${skillText}${hole}${resist}`.replace(/\s+/g, ' ').trim()
}

function skillSentence(skill: SkillLens, kinds: Map<EffectKind, number>): string {
  const tags = new Set(skill.tags)
  if (tags.has('spell') && (kinds.get('attack') ?? 0) > (kinds.get('spell') ?? 0)) {
    return ' ' + t('{skill} é magia: o dano de ataque destes pontos não entra nela.', { skill: skill.name })
  }
  if (tags.has('attack') && !tags.has('spell') && (kinds.get('spell') ?? 0) > (kinds.get('attack') ?? 0)) {
    return ' ' + t('{skill} é ataque: o dano de magia destes pontos não entra nela.', { skill: skill.name })
  }
  if (tags.has('spell') && (kinds.get('spell') ?? 0) > 0) return ' ' + t('{skill} usa o dano de magia.', { skill: skill.name })
  if (tags.has('attack') && (kinds.get('attack') ?? 0) > 0) return ' ' + t('{skill} usa o dano de ataque.', { skill: skill.name })
  if (tags.has('minion') && (kinds.get('minion') ?? 0) > 0) return ' ' + t('{skill} usa o que sobe lacaio.', { skill: skill.name })
  return ''
}

function classOf(nodes: PassiveNode[]): string | null {
  for (const node of nodes) {
    if (node.kind !== 'start') continue
    const modern = node.classes.find((name) => CLASS_PT[name])
    if (modern) return modern
  }
  for (const node of nodes) {
    const mapped = ASCENDANCY_CLASS[node.ascendancy]
    if (mapped) return mapped
  }
  return null
}

function ascendancyOf(nodes: PassiveNode[]): string | null {
  const counts = new Map<string, number>()
  for (const node of nodes) {
    if (!node.ascendancy) continue
    counts.set(node.ascendancy, (counts.get(node.ascendancy) ?? 0) + (node.kind === 'notable' || node.kind === 'keystone' ? 3 : 1))
  }
  let best = ''
  let score = 0
  for (const [name, count] of counts) {
    if (count > score) {
      best = name
      score = count
    }
  }
  return best || null
}

function classLabel(node: PassiveNode): string {
  const modern = [...node.classes].reverse().find((name) => CLASS_PT[name])
  return modern ? CLASS_PT[modern] : ''
}

function classHint(skill: SkillLens | null, build: Map<EffectKind, number>): string {
  if (skill) return skill.name
  const top = topKinds(build)[0]
  return top ? kindNames([top]) : ''
}

function tally(lines: string[]): Map<EffectKind, number> {
  const kinds = new Map<EffectKind, number>()
  for (const effect of lines.flatMap((line) => effectsOf(line))) {
    if (!effect.up) continue
    kinds.set(effect.kind, (kinds.get(effect.kind) ?? 0) + 1)
  }
  return kinds
}

function topKinds(kinds: Map<EffectKind, number>): EffectKind[] {
  return [...kinds.entries()]
    .filter(([, count]) => count > 0)
    .sort((left, right) => right[1] - left[1])
    .map(([kind]) => kind)
    .slice(0, 3)
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

function cap(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}
