import { getLanguage, t } from './i18n'
import { aliasesFor } from './poeNames'
import type { PassiveNode } from './passiveLua'
import { readTree, type PassiveCard, type SkillLens } from './passiveTree'

export type PoeGemKind = 'active' | 'support' | 'spirit'

export type PoeGem = {
  id: string
  name: string
  kind: PoeGemKind
  tags: string[]
  weights: { strength: number; dexterity: number; intelligence: number }
  aliases: string[]
  icon: string
  lineage: boolean
}

export type PoeStance = 'wait' | 'panel' | 'cutting' | 'tree' | 'take' | 'leave' | 'note'

export type PoeChip = {
  label: string
  tone: 'good' | 'bad' | 'neutral'
}

export type PoeBarGem = {
  id: string
  name: string
  icon: string
}

export type PoeLive = {
  stance: PoeStance
  headline: string
  reason: string
  skillName: string | null
  skillIcon: string | null
  skillId: string | null
  gems: PoeBarGem[]
  chips: PoeChip[]
  passive: PassiveCard | null
  build: string[]
}

export type PoeSight = {
  gameOpen: boolean
  libraryReady: boolean
  windowFound: boolean
  text: string
  focusId: string | null
  focusLabel: string | null
  hoverText?: string
  allocatedIds?: number[]
  passives?: PassiveNode[]
  gearText?: string
  /** Nomes oficiais das passivas, vindos do registro do jogo. */
  passiveNames?: Record<string, string>
}

const ICON_ROOT = 'https://repoe-fork.github.io/poe2/'

const TAG_PT: Record<string, string> = {
  attack: 'ataque',
  spell: 'magia',
  fire: 'fogo',
  cold: 'frio',
  lightning: 'raio',
  physical: 'físico',
  chaos: 'caos',
  projectile: 'projétil',
  area: 'área',
  melee: 'corpo a corpo',
  duration: 'duração',
  minion: 'lacaio',
  totem: 'totem',
  curse: 'maldição',
  aura: 'aura',
  movement: 'movimento',
  strike: 'golpe',
  slam: 'pancada',
  bow: 'arco',
  buff: 'bônus',
}

const LINK_TAGS = new Set(Object.keys(TAG_PT))

const LIFE = /\+\s*\d[\d.,]*\s+(?:to maximum life|de vida(?:\s+m[aá]xima)?)/i
const ES = /maximum energy shield|escudo de energia/i
const SPIRIT = /to spirit|\+\s*\d[\d.,]*\s+de esp[ií]rito/i
const ARMOUR = /\+\s*\d[\d.,]*\s+(?:to armour|de armadura)/i
const EVASION = /\+\s*\d[\d.,]*\s+(?:to evasion(?:\s+rating)?|de evas[aã]o)/i
const CHAOS = /chaos resistance|resist[eê]ncia a (?:dano de )?caos/i
const RES = /(?:fire|cold|lightning|all elemental) resistances?|resist[eê]ncia a (?:dano de )?(?:fogo|gelo|frio|raio)|resist[eê]ncia a dano el[eé]trico|todas as resist[eê]ncias elementais/i
const SPELL_LEVEL = /level of all spell|n[ií]vel de todas as (?:gemas|habilidades) de magia/i
const ATTACK_LEVEL = /level of all (?:attack|melee|projectile)|n[ií]vel de todas as (?:gemas|habilidades) (?:de ataque|corpo a corpo|de proj[eé]til)/i
const MINION_LEVEL = /level of all minion|n[ií]vel de todas as (?:gemas|habilidades) de lacaio/i
const ATTACK_ADDED = /damage to attacks|dano [a-zà-ú ]{0,28}ao?s? ataques/i
const SPELL_ADDED = /damage to spells|dano [a-zà-ú ]{0,28}[aà]s? magias/i
const SPELL_DAMAGE = /increased spell damage|more spell damage|dano de magia|dano m[aá]gico aumentado/i
const WEAPON = /(?:physical|elemental|fire|cold|lightning|chaos) damage\s*:|dano (?:f[ií]sico|elemental|el[eé]trico|de (?:fogo|frio|caos))\s*:/i
const MOVE = /movement speed|velocidade de movimento/i
const ITEM_MARK = /raridade\s*:|rarity\s*:/i
const CLASS_LINE = /(?:classe\s+d[oe]\s+item|item\s+class)\s*:?\s*([^\n.]+)/i

type ModKind =
  | 'life'
  | 'es'
  | 'spirit'
  | 'armour'
  | 'evasion'
  | 'res'
  | 'chaos'
  | 'attribute'
  | 'spell-level'
  | 'attack-level'
  | 'minion-level'
  | 'spell-added'
  | 'attack-added'
  | 'spell-damage'
  | 'weapon'
  | 'move'

type FoundMod = {
  label: string
  kind: ModKind
  attr?: 'strength' | 'dexterity' | 'intelligence'
}

type GemHit = {
  gem: PoeGem
  count: number
  label: string
}

type Slot = 'weapon' | 'armour' | 'jewel' | 'flask' | 'charm' | 'unknown'

export function emptyPoeLive(): PoeLive {
  return {
    stance: 'wait',
    headline: '',
    reason: '',
    skillName: null,
    skillIcon: null,
    skillId: null,
    gems: [],
    chips: [],
    passive: null,
    build: [],
  }
}

export function poeWait(headline: string, reason = ''): PoeLive {
  return { ...emptyPoeLive(), headline, reason }
}

export function poeHasDecision(live: PoeLive): boolean {
  return live.stance !== 'wait'
}

export function gemIconUrl(dds: string): string {
  const file = dds.replace(/^\/+/, '').replace(/\.dds$/i, '.png')
  return ICON_ROOT + file
}

export function reduceGems(value: unknown): PoeGem[] {
  if (!value || typeof value !== 'object') return []
  const gems: PoeGem[] = []
  const seen = new Set<string>()
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const gem = asRaw(key, raw)
    if (!gem || seen.has(gem.id)) continue
    seen.add(gem.id)
    gems.push(gem)
  }
  return gems
}

export function decidePoe(catalog: PoeGem[], sight: PoeSight): PoeLive {
  if (!sight.gameOpen) return emptyPoeLive()
  if (!sight.libraryReady || catalog.length === 0) {
    return poeWait('A lista de gemas ainda está chegando.', 'Painel, lapidação, passivas e item entram quando ela chega.')
  }
  const text = sight.text.replace(/[ \t]+\n/g, '\n').trim()
  if (!sight.windowFound && text.length === 0) {
    return poeWait('A janela do jogo não entrou na leitura.', 'Deixe o jogo visível na tela e aperte a tecla de novo.')
  }
  if (text.length < 8) return emptyPoeLive()
  const focus = sight.focusId ? catalog.find((gem) => gem.id === sight.focusId) ?? null : null
  if (isItem(text)) {
    const hits = findGems(catalog, text)
    const named = hits.filter((hit) => hit.gem.kind !== 'support')
    const only = named.length === 1 ? named[0] : null
    return judgeItem(text, focus ?? only?.gem ?? null, sight.focusLabel ?? only?.label ?? null)
  }
  if (isTree(text)) return judgeTree(text, focus, sight.focusLabel, sight)
  const hits = findGems(catalog, text)
  if (isCutting(text, hits)) return judgeCutting(hits)
  if (isPanel(text, hits)) return judgePanel(hits)
  return emptyPoeLive()
}

function isItem(text: string): boolean {
  return ITEM_MARK.test(text)
}

function isCutting(text: string, hits: GemHit[]): boolean {
  if (/gemcutting|\bengrave\b|\bgravar\b|lapida|gemas recomendadas|recommended gems|restri[cç][oõ]es de (?:lapida|grava)/i.test(text)) {
    return true
  }
  return hits.filter((hit) => hit.gem.kind !== 'support').length >= 6
}

export function textIsPoeTree(text: string): boolean {
  return isTree(text)
}

function isTree(text: string): boolean {
  const folded = fold(text)
  if (/passive skill tree|passive points|refund passives|apply refunds|ascendancy points|pontos de habilidade passiva|pontos de passiva|ponto de passiva|arvore de habilidades passivas|arvore de passivas|restituir passivas|reembolsar passivas|aplicar reembolsos|pontos de ascendencia|passivas do atlas|arvore do atlas|atlas passive tree/.test(folded)) {
    return true
  }
  const words = new Set(folded.split(' '))
  const passive = words.has('passive') || words.has('passives') || words.has('passiva') || words.has('passivas')
  const anchor = ['point', 'points', 'ponto', 'pontos', 'arvore', 'tree', 'ascendancy', 'ascendencia', 'refund', 'restituir', 'reembolsar', 'reembolso'].some((word) => words.has(word))
  return passive && anchor
}

function isPanel(text: string, hits: GemHit[]): boolean {
  const skills = hits.filter((hit) => hit.gem.kind !== 'support')
  const supports = hits.filter((hit) => hit.gem.kind === 'support')
  if (skills.length === 0) return false
  if (/soquete|socket|encaixe|gema de (?:suporte|refor[cç]o)|support gem|gem slot/i.test(text)) return true
  return supports.length > 0
}

function judgePanel(hits: GemHit[]): PoeLive {
  const skills = hits.filter((hit) => hit.gem.kind !== 'support')
  const supports = hits.filter((hit) => hit.gem.kind === 'support')
  const main = pick(skills)
  if (!main) return emptyPoeLive()
  const ordered = [main, ...skills.filter((hit) => hit.gem.id !== main.gem.id)]
  const shown = ordered.slice(0, 3).map((hit) => hit.label)
  const supportLine = supports.slice(0, 4).map((hit) => hit.label)
  const tags = tagLine(main.gem)
  const reason = supportLine.length
    ? skills.length === 1
      ? t('Reforços junto de {skill}: {list}.', { skill: main.label, list: supportLine.join(', ') })
      : t('Reforços na tela: {list}.', { list: supportLine.join(', ') })
    : tags
      ? t('A skill é de {tags}.', { tags })
      : t('Nenhum reforço entrou nessa leitura.')
  return live({
    stance: 'panel',
    headline: shown.length === 1 ? t('{skill} está no painel.', { skill: shown[0] }) : t('No painel: {list}.', { list: shown.join(', ') }),
    reason,
    skillName: main.label,
    skillIcon: main.gem.icon || null,
    skillId: main.gem.id,
    gems: gemRow([...ordered.map((hit) => hit.gem), ...supports.map((hit) => hit.gem)]),
    chips: tagChips(main.gem),
  })
}

function judgeCutting(hits: GemHit[]): PoeLive {
  const skills = hits.filter((hit) => hit.gem.kind !== 'support')
  const supports = hits.filter((hit) => hit.gem.kind === 'support')
  const chosen = chosenSkill(skills)
  if (!chosen) {
    return live({
      stance: 'cutting',
      headline: t('A lapidação está aberta.'),
      reason: t('Várias skills estão na lista. Escolha a habilidade em foco no painel.'),
    })
  }
  const shared = supports.filter((hit) => sharesTag(chosen.gem, hit.gem)).slice(0, 4)
  const tags = tagLine(chosen.gem)
  return live({
    stance: 'cutting',
    headline: t('{skill} na lapidação.', { skill: chosen.label }),
    reason: shared.length
      ? t('Na lista, com tag em comum: {list}.', { list: shared.map((hit) => hit.label).join(', ') })
      : tags
        ? t('A skill é de {tags}.', { tags })
        : t('Nenhum reforço da lista compartilhou tag com essa skill.'),
    skillName: chosen.label,
    skillIcon: chosen.gem.icon || null,
    skillId: chosen.gem.id,
    gems: gemRow([chosen.gem, ...shared.map((hit) => hit.gem)]),
    chips: tagChips(chosen.gem),
  })
}

function judgeTree(text: string, focus: PoeGem | null, focusLabel: string | null, sight: PoeSight): PoeLive {
  const passives = sight.passives ?? []
  const hover = sight.hoverText?.trim() ?? ''
  if (passives.length > 0) {
    const read = readTree({
      text,
      hoverText: hover,
      nodes: passives,
      allocatedIds: sight.allocatedIds ?? [],
      names: sight.passiveNames,
      skill: lensOf(focus, focusLabel),
      gearText: sight.gearText ?? '',
    })
    return live({
      stance: 'tree',
      headline: read.headline,
      reason: read.reason,
      skillName: focusLabel || (focus ? gemLabel(focus) : null),
      skillIcon: read.passive?.icon || focus?.icon || null,
      skillId: focus?.id ?? null,
      gems: focus ? gemRow([focus]) : [],
      passive: read.passive,
      build: read.build,
    })
  }
  const mods = readMods(hover || text)
  const skill = focusLabel || (focus ? gemLabel(focus) : null)
  if (!focus) {
    if (mods.length === 0) return treeOpen()
    return live({
      stance: 'note',
      headline: t('Ponto de passiva na tela.'),
      reason: t('Abra o painel de habilidades para cruzar com a skill.'),
      chips: mods.map((mod) => ({ label: mod.label, tone: 'neutral' as const })),
    })
  }
  const judged = judgeAgainst(mods, focus)
  const good = judged.filter((mod) => mod.ok)
  const bad = judged.filter((mod) => !mod.ok)
  if (good.length > 0) {
    return live({
      stance: 'take',
      headline: t('Passiva serve. {what}', { what: sentence(good.map((mod) => mod.label)) }),
      reason: bad.length > 0 ? t('Contra {skill}. {what} fica de fora.', { skill: skill ?? '', what: joinLabels(bad.map((mod) => mod.label)) }) : t('Contra {skill}.', { skill: skill ?? '' }),
      skillName: skill,
      skillIcon: focus.icon || null,
      skillId: focus.id,
      gems: gemRow([focus]),
      chips: [
        ...good.map((mod) => ({ label: mod.label, tone: 'good' as const })),
        ...bad.map((mod) => ({ label: mod.label, tone: 'bad' as const })),
      ],
    })
  }
  if (bad.length > 0) {
    return live({
      stance: 'leave',
      headline: t('Passiva não serve. {what} não entra em {skill}.', { what: joinLabels(bad.map((mod) => mod.label)), skill: skill ?? '' }),
      reason: t('Contra {skill}.', { skill: skill ?? '' }),
      skillName: skill,
      skillIcon: focus.icon || null,
      skillId: focus.id,
      gems: gemRow([focus]),
      chips: bad.map((mod) => ({ label: mod.label, tone: 'bad' as const })),
    })
  }
  if (mods.length > 0) {
    return live({
      stance: 'note',
      headline: t('Ponto de passiva na tela.'),
      reason: t('Estas linhas não mudam {skill}.', { skill: skill ?? '' }),
      skillName: skill,
      skillIcon: focus.icon || null,
      skillId: focus.id,
      gems: gemRow([focus]),
      chips: mods.map((mod) => ({ label: mod.label, tone: 'neutral' as const })),
    })
  }
  return treeOpen()
}

export function gearSnapshot(text: string): string {
  if (!isItem(text) || isCurrency(text)) return ''
  const slot = slotOf(text)
  if (slot === 'flask' || slot === 'charm') return ''
  return text
}

export function lensOf(gem: PoeGem | null, label: string | null): SkillLens | null {
  if (!gem && !label) return null
  if (!gem) return { name: label ?? 'Skill', tags: [], attribute: null }
  return { name: label || gemLabel(gem), tags: gem.tags, attribute: primaryAttr(gem) }
}

function treeOpen(): PoeLive {
  return live({
    stance: 'tree',
    headline: t('A árvore de passivas está aberta.'),
    reason: t('Veja na aba Passivas se este ponto serve para a sua habilidade.'),
  })
}

function judgeItem(text: string, focus: PoeGem | null, focusLabel: string | null): PoeLive {
  const special = specialItem(text)
  if (special) return special
  const slot = slotOf(text)
  if (slot === 'flask') {
    return live({
      stance: 'note',
      headline: t('Frasco.'),
      reason: t('Frasco recupera vida ou mana. Esta leitura não compara com o frasco equipado.'),
    })
  }
  if (slot === 'charm') {
    return live({
      stance: 'note',
      headline: t('Patuá.'),
      reason: t('Patuá ocupa um espaço do cinto e dispara quando a condição escrita nele acontece.'),
    })
  }
  const mods = readMods(text)
  if (isCurrency(text) && mods.length === 0) {
    return live({
      stance: 'note',
      headline: t('Moeda.'),
      reason: t('Moeda não é peça de equipamento. O que ela faz está no nome da tooltip.'),
    })
  }
  if (!focus) {
    if (mods.length === 0) return emptyPoeLive()
    return live({
      stance: 'note',
      headline: t('Item na tela.'),
      reason: t('Abra o painel de habilidades para cruzar com a skill. Estes mods estão no texto.'),
      chips: mods.map((mod) => ({ label: mod.label, tone: 'neutral' as const })),
    })
  }
  const judged = judgeAgainst(mods, focus)
  const good = judged.filter((mod) => mod.ok)
  const bad = judged.filter((mod) => !mod.ok)
  const skill = focusLabel || gemLabel(focus)
  if (good.length > 0) {
    return live({
      stance: 'take',
      headline: t('Serve. {what}', { what: sentence(good.map((mod) => mod.label)) }),
      reason: bad.length > 0 ? t('Contra {skill}. {what} fica de fora.', { skill, what: joinLabels(bad.map((mod) => mod.label)) }) : t('Contra {skill}.', { skill }),
      skillName: skill,
      skillIcon: focus.icon || null,
      skillId: focus.id,
      gems: gemRow([focus]),
      chips: [
        ...good.map((mod) => ({ label: mod.label, tone: 'good' as const })),
        ...bad.map((mod) => ({ label: mod.label, tone: 'bad' as const })),
      ],
    })
  }
  if (bad.length > 0) {
    return live({
      stance: 'leave',
      headline: t('Não serve. {what} não entra em {skill}.', { what: joinLabels(bad.map((mod) => mod.label)), skill }),
      reason: t('Contra {skill}.', { skill }),
      skillName: skill,
      skillIcon: focus.icon || null,
      skillId: focus.id,
      gems: gemRow([focus]),
      chips: bad.map((mod) => ({ label: mod.label, tone: 'bad' as const })),
    })
  }
  return emptyPoeLive()
}

function specialItem(text: string): PoeLive | null {
  const folded = fold(text)
  const level = gemLevel(text)
  if (/uncut skill gem|gema de habilidade bruta/.test(folded)) {
    return live({
      stance: 'note',
      headline: level ? t('Gema bruta de habilidade, nível {level}.', { level }) : t('Gema bruta de habilidade.'),
      reason: t('Ela grava uma skill nova ou sobe uma que você já tem. O nível da gema bruta é o nível da skill.'),
    })
  }
  if (/uncut support gem|gema de (?:suporte|reforco) bruta/.test(folded)) {
    return live({
      stance: 'note',
      headline: level ? t('Gema bruta de reforço, nível {level}.', { level }) : t('Gema bruta de reforço.'),
      reason: t('Ela grava um reforço para uma skill do painel. Reforço não entra na barra de habilidades.'),
    })
  }
  if (/uncut spirit gem|gema de espirito bruta/.test(folded)) {
    return live({
      stance: 'note',
      headline: level ? t('Gema bruta de espírito, nível {level}.', { level }) : t('Gema bruta de espírito.'),
      reason: t('Ela grava um efeito persistente. O custo fica no Espírito.'),
    })
  }
  if (/jeweller|joalheiro/.test(folded)) {
    return live({
      stance: 'note',
      headline: t('Orbe do joalheiro.'),
      reason: t('Ele define quantos reforços a skill aceita: menor 3, maior 4, perfeito 5.'),
    })
  }
  const slot = slotOf(text)
  const gear = slot === 'weapon' || slot === 'armour' || slot === 'jewel'
  if (!gear && /(?:^| )runa(?: |$)|soul core|nucleo de alma|(?:^| )idolo(?: |$)/.test(folded)) {
    return live({
      stance: 'note',
      headline: t('Soquete de item.'),
      reason: t('Runa, núcleo de alma e ídolo entram na arma ou na armadura. O efeito depende da peça. Não é gema de skill.'),
    })
  }
  if (/unidentified|nao identificado|sem identificacao/.test(folded)) {
    return live({
      stance: 'note',
      headline: t('Não identificado.'),
      reason: t('Os mods só aparecem depois de identificar.'),
    })
  }
  return null
}

function readMods(text: string): FoundMod[] {
  const mods: FoundMod[] = []
  const push = (kind: ModKind, label: string, pattern: RegExp, attr?: FoundMod['attr']): void => {
    if (!pattern.test(text) || mods.some((mod) => mod.kind === kind && mod.attr === attr)) return
    mods.push({ kind, label: t(label), attr })
  }
  push('life', 'vida', LIFE)
  push('es', 'escudo de energia', ES)
  push('spirit', 'espírito', SPIRIT)
  push('armour', 'armadura', ARMOUR)
  push('evasion', 'evasão', EVASION)
  push('chaos', 'caos', CHAOS)
  push('res', 'resistência', RES)
  push('spell-level', '+nível de magia', SPELL_LEVEL)
  push('attack-level', '+nível de ataque', ATTACK_LEVEL)
  push('minion-level', '+nível de lacaio', MINION_LEVEL)
  push('spell-added', 'dano a magias', SPELL_ADDED)
  push('attack-added', 'dano a ataques', ATTACK_ADDED)
  push('spell-damage', 'dano de magia', SPELL_DAMAGE)
  push('weapon', 'dano da arma', WEAPON)
  push('move', 'velocidade', MOVE)
  push('attribute', 'força', /to strength|de for[cç]a/i, 'strength')
  push('attribute', 'destreza', /to dexterity|de destreza/i, 'dexterity')
  push('attribute', 'inteligência', /to intelligence|de intelig[eê]ncia/i, 'intelligence')
  return mods
}

function judgeAgainst(mods: FoundMod[], gem: PoeGem): Array<FoundMod & { ok: boolean }> {
  return mods.flatMap((mod) => {
    const verdict = appliesMod(mod, gem)
    return verdict === null ? [] : [{ ...mod, ok: verdict }]
  })
}

function appliesMod(mod: FoundMod, gem: PoeGem): boolean | null {
  if (mod.kind === 'attribute') return mod.attr === primaryAttr(gem) ? true : null
  const tags = new Set(gem.tags)
  const attack = tags.has('attack')
  const spell = tags.has('spell') || tags.has('minion')
  if (mod.kind === 'attack-added' || mod.kind === 'attack-level' || mod.kind === 'weapon') return attack
  if (mod.kind === 'spell-added' || mod.kind === 'spell-level' || mod.kind === 'spell-damage') return spell || !attack
  if (mod.kind === 'minion-level') return tags.has('minion')
  return true
}

export function primaryAttr(gem: PoeGem): 'strength' | 'dexterity' | 'intelligence' | null {
  const entries = Object.entries(gem.weights) as ['strength' | 'dexterity' | 'intelligence', number][]
  entries.sort((left, right) => right[1] - left[1])
  if (!entries[0] || entries[0][1] <= 0) return null
  return entries[0][0]
}

function slotOf(text: string): Slot {
  const match = text.match(CLASS_LINE)
  const folded = fold(match?.[1] ?? '')
  if (!folded) return 'unknown'
  if (/frasco|flask/.test(folded)) return 'flask'
  if (/patua|charme|charm/.test(folded)) return 'charm'
  if (/espada|machado|maca|arco|besta|lanca|adaga|cajado|varinha|cetro|bastao|bordao|mangual|talisma|bow|crossbow|spear|dagger|wand|staff|sceptre|quarterstaff|mace|sword|axe|flail|talisman/.test(folded)) {
    return 'weapon'
  }
  if (/elmo|capacete|luva|bota|armadura|peitoral|escudo|broquel|foco|aljava|helmet|glove|boot|body|shield|focus|foci|buckler|quiver/.test(folded)) return 'armour'
  if (/anel|aneis|amuleto|cinto|joia|ring|amulet|belt|jewel/.test(folded)) return 'jewel'
  return 'unknown'
}

function isCurrency(text: string): boolean {
  return /rarity\s*:\s*currency|raridade\s*:\s*moeda/i.test(text)
}

function gemLevel(text: string): string | null {
  const cleaned = text.replace(/item level|n[ií]vel do item/gi, '')
  const match = cleaned.match(/(?:n[ií]vel|level)\s*(\d{1,2})\b/i)
  return match?.[1] ?? null
}

function chosenSkill(skills: GemHit[]): GemHit | null {
  const repeated = skills.filter((hit) => hit.count >= 2)
  if (repeated.length > 0) return pick(repeated)
  if (skills.length === 1) return skills[0]
  return null
}

function pick(hits: GemHit[]): GemHit | null {
  let best: GemHit | null = null
  let bestScore = -1
  for (const hit of hits) {
    const score = rankSkill(hit.gem)
    if (score > bestScore) {
      best = hit
      bestScore = score
    }
  }
  return best
}

function rankSkill(gem: PoeGem): number {
  if (gem.kind === 'support') return -10
  const tags = new Set(gem.tags)
  let score = gem.kind === 'active' ? 2 : 1
  if (tags.has('attack') || tags.has('spell')) score += 4
  if (tags.has('melee') || tags.has('projectile') || tags.has('area') || tags.has('slam') || tags.has('strike')) score += 1
  if (tags.has('movement') || tags.has('travel') || tags.has('guard')) score -= 2
  return score
}

function sharesTag(skill: PoeGem, support: PoeGem): boolean {
  const tags = new Set(skill.tags)
  return support.tags.some((tag) => LINK_TAGS.has(tag) && tags.has(tag))
}

function findGems(catalog: PoeGem[], text: string): GemHit[] {
  const hits: GemHit[] = []
  let hay = ` ${fold(text)} `
  const ranked = [...catalog].sort((left, right) => longest(right) - longest(left))
  for (const gem of ranked) {
    const names = [...new Set([...gem.aliases, gem.name])]
    let count = 0
    let label = gem.name
    let best = 0
    for (const name of names) {
      const needle = fold(name)
      if (needle.length < 3) continue
      const seen = countTokens(hay, needle)
      if (seen > best) {
        best = seen
        label = name
      }
      count += seen
    }
    if (count === 0) continue
    hits.push({ gem, count, label })
    for (const name of names) {
      const needle = fold(name)
      if (needle.length < 3) continue
      hay = hay.split(` ${needle} `).join(' ')
    }
  }
  return hits
}

function countTokens(hay: string, needle: string): number {
  const token = ` ${needle} `
  let count = 0
  let from = 0
  while (from < hay.length) {
    const at = hay.indexOf(token, from)
    if (at < 0) break
    count += 1
    from = at + needle.length
  }
  return count
}

function longest(gem: PoeGem): number {
  return Math.max(gem.name.length, ...gem.aliases.map((name) => name.length))
}

export function gemLabel(gem: PoeGem): string {
  return getLanguage() === 'pt-BR' ? gem.aliases[0] ?? gem.name : gem.name
}

function joinLabels(labels: string[]): string {
  const shown = labels.slice(0, 4)
  const body = shown.length === 1 ? shown[0] : t('{list} e {last}', { list: shown.slice(0, -1).join(', '), last: shown[shown.length - 1] })
  return `${body.charAt(0).toUpperCase()}${body.slice(1)}`
}

function tagLine(gem: PoeGem): string {
  return gem.tags.map((tag) => TAG_PT[tag]).filter(Boolean).map((label) => t(label)).slice(0, 3).join(', ')
}

function tagChips(gem: PoeGem): PoeChip[] {
  return gem.tags
    .map((tag) => TAG_PT[tag])
    .filter(Boolean)
    .map((label) => t(label))
    .slice(0, 4)
    .map((label) => ({ label, tone: 'neutral' as const }))
}

function gemRow(gems: PoeGem[]): PoeBarGem[] {
  const row: PoeBarGem[] = []
  for (const gem of gems) {
    if (!gem.icon || row.some((item) => item.id === gem.id)) continue
    row.push({ id: gem.id, name: gem.name, icon: gem.icon })
    if (row.length >= 6) break
  }
  return row
}

function sentence(labels: string[]): string {
  return t('Tem {what}.', { what: joinLabels(labels).toLowerCase() })
}

function live(partial: Partial<PoeLive>): PoeLive {
  return { ...emptyPoeLive(), ...partial }
}

function asRaw(key: string, value: unknown): PoeGem | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const base = record.base_item && typeof record.base_item === 'object' ? (record.base_item as Record<string, unknown>) : {}
  const name = text(base.display_name)
  const kind = record.gem_type === 'support' || record.gem_type === 'spirit' ? record.gem_type : record.gem_type === 'active' ? 'active' : null
  if (!name || !kind || text(base.release_state) !== 'released') return null
  const weights = record.requirement_weights && typeof record.requirement_weights === 'object'
    ? (record.requirement_weights as Record<string, unknown>)
    : {}
  return {
    id: text(base.id) || key,
    name,
    kind,
    tags: Array.isArray(record.tags) ? record.tags.filter((tag): tag is string => typeof tag === 'string') : [],
    weights: {
      strength: number(weights.strength),
      dexterity: number(weights.dexterity),
      intelligence: number(weights.intelligence),
    },
    aliases: aliasesFor(name),
    icon: typeof record.icon_dds_file === 'string' ? gemIconUrl(record.icon_dds_file) : '',
    lineage: record.is_lineage === true,
  }
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function number(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}
