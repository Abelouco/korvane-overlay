import { getLanguage, t } from './i18n'
import { PASSIVE_LINE_PT, PASSIVE_PT } from './poePassiveNames'

const NOUNS: [string, string][] = [
  ['mana regeneration rate', 'velocidade de regeneração de mana'],
  ['life regeneration rate', 'velocidade de regeneração de vida'],
  ['energy shield recharge', 'recarga de escudo de energia'],
  ['maximum energy shield', 'escudo de energia máximo'],
  ['energy shield', 'escudo de energia'],
  ['evasion rating', 'evasão'],
  ['maximum life', 'vida máxima'],
  ['armour and evasion', 'armadura e evasão'],
  ['attack damage', 'dano de ataque'],
  ['spell damage', 'dano de magia'],
  ['physical damage', 'dano físico'],
  ['fire damage', 'dano de fogo'],
  ['cold damage', 'dano de gelo'],
  ['lightning damage', 'dano de raio'],
  ['chaos damage', 'dano de caos'],
  ['elemental damage', 'dano elemental'],
  ['projectile damage', 'dano de projétil'],
  ['melee damage', 'dano corpo a corpo'],
  ['attack speed', 'velocidade de ataque'],
  ['cast speed', 'velocidade de conjuração'],
  ['movement speed', 'velocidade de movimento'],
  ['skill speed', 'velocidade de habilidade'],
  ['critical damage bonus', 'dano crítico'],
  ['critical hit chance', 'chance de acerto crítico'],
  ['accuracy rating', 'precisão'],
  ['area of effect', 'área de efeito'],
  ['skill effect duration', 'duração do efeito'],
  ['block chance', 'chance de bloqueio'],
  ['fire resistance', 'resistência a fogo'],
  ['cold resistance', 'resistência a gelo'],
  ['lightning resistance', 'resistência a raio'],
  ['chaos resistance', 'resistência a caos'],
  ['chance to shock', 'chance de eletrocutar'],
  ['chance to ignite', 'chance de incendiar'],
  ['chance to freeze', 'chance de congelar'],
  ['flask charges gained', 'cargas de frasco obtidas'],
  ['any attribute', 'qualquer atributo'],
  ['strength', 'força'],
  ['dexterity', 'destreza'],
  ['intelligence', 'inteligência'],
  ['armour', 'armadura'],
  ['spirit', 'espírito'],
  ['damage', 'dano'],
  ['life', 'vida'],
  ['mana', 'mana'],
]

export type EffectKind =
  | 'life'
  | 'es'
  | 'armour'
  | 'evasion'
  | 'res'
  | 'block'
  | 'str'
  | 'dex'
  | 'int'
  | 'spell'
  | 'attack'
  | 'minion'
  | 'melee'
  | 'projectile'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'chaos'
  | 'physical'
  | 'crit'
  | 'speed'
  | 'regen'
  | 'leech'
  | 'on-kill'
  | 'mana'
  | 'spirit'
  | 'curse'
  | 'totem'

export type Effect = { kind: EffectKind; up: boolean }

export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9+.%]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function toPortuguese(line: string): string {
  const clean = line.replace(/\s+/g, ' ').trim()
  const gain = clean.match(/^Gain (\d+(?:\.\d+)?) Life per enemy killed$/i)
  if (gain) return `+${trimNumber(gain[1])} de vida por inimigo morto`
  const recover = clean.match(/^Recover (\d+(?:\.\d+)?)% of (.+) on Kill$/i)
  if (recover) {
    const noun = phrase(recover[2])
    if (noun) return `Recupera ${trimNumber(recover[1])}% de ${noun} ao matar um inimigo`
  }
  const regen = clean.match(/^Regenerate (\d+(?:\.\d+)?)% of (.+) per second$/i)
  if (regen) {
    const noun = phrase(regen[2])
    if (noun) return `Regenera ${trimNumber(regen[1])}% de ${noun} por segundo`
  }
  const minionDeal = clean.match(/^Minions deal (\d+(?:\.\d+)?)% increased (.+)$/i)
  if (minionDeal) {
    const noun = phrase(minionDeal[2])
    if (noun) return `Lacaios causam +${trimNumber(minionDeal[1])}% de ${noun}`
  }
  const minionHave = clean.match(/^Minions have (\d+(?:\.\d+)?)% increased (.+)$/i)
  if (minionHave) {
    const noun = phrase(minionHave[2])
    if (noun) return `Lacaios têm +${trimNumber(minionHave[1])}% de ${noun}`
  }
  const added = clean.match(/^\+(\d+(?:\.\d+)?) to (.+)$/i)
  if (added) {
    const noun = phrase(added[2])
    if (noun) return `+${trimNumber(added[1])} de ${noun}`
  }
  const increased = clean.match(/^(\d+(?:\.\d+)?)% increased (.+)$/i)
  if (increased) {
    const noun = phrase(increased[2])
    if (noun) return percent(increased[1], noun)
  }
  const reduced = clean.match(/^(\d+(?:\.\d+)?)% reduced (.+)$/i)
  if (reduced) {
    const noun = phrase(reduced[2])
    if (noun) return `-${trimNumber(reduced[1])}% de ${noun}`
  }
  const more = clean.match(/^(\d+(?:\.\d+)?)% more (.+)$/i)
  if (more) {
    const noun = phrase(more[2])
    if (noun) return `${trimNumber(more[1])}% mais ${noun}`
  }
  return clean
}

export function effectsOf(line: string): Effect[] {
  const folded = foldText(line)
  const down = /\b(reduced|less|reduzid|menos)\b/.test(folded) && !/penalty|potency of debuff|lentidao/.test(folded)
  const found: EffectKind[] = []
  const add = (kind: EffectKind, when: boolean): void => {
    if (when && !found.includes(kind)) found.push(kind)
  }
  add('minion', /minion|lacaio|companion/.test(folded))
  add('totem', /totem/.test(folded))
  add('curse', /curse|maldicao/.test(folded))
  add('spell', /spell|magia|cast speed|conjura/.test(folded))
  add('attack', /attack|ataque/.test(folded))
  add('melee', /melee|corpo a corpo/.test(folded))
  add('projectile', /projectile|projetil/.test(folded))
  add('fire', /fire|fogo|ignit|incend/.test(folded))
  add('cold', /cold|gelo|frio|freeze|congel/.test(folded))
  add('lightning', /lightning|raio|shock|eletrocut/.test(folded))
  add('chaos', /chaos|caos/.test(folded))
  add('physical', /physical|fisico/.test(folded))
  add('crit', /critical|critico/.test(folded))
  add('es', /energy shield|escudo de energia/.test(folded))
  add('evasion', /evasion|evas/.test(folded))
  add('armour', /armour|armadura/.test(folded))
  add('block', /block|bloque/.test(folded))
  add('res', /resistance|resistenc/.test(folded))
  add('life', /(?<!per enemy )life|vida/.test(folded) && !/life flask|frasco de vida|(?:full|low) life|vida (?:cheia|baixa)/.test(folded))
  add('mana', /mana/.test(folded))
  add('spirit', /spirit|espirito/.test(folded))
  add('str', /strength|forca/.test(folded))
  add('dex', /dexterity|destreza/.test(folded))
  add('int', /intelligence|intelig/.test(folded))
  add('speed', /speed|velocidade/.test(folded))
  add('regen', /regenerat/.test(folded))
  add('leech', /leech|roubo/.test(folded))
  add('on-kill', /per enemy killed|on kill|por inimigo morto|ao matar/.test(folded))
  return found.map((kind) => ({ kind, up: !down }))
}

/** A árvore quebra frases longas em duas linhas. A segunda começa em minúscula e fica presa à primeira. */
function wholeLines(lines: string[]): string[] {
  const whole: string[] = []
  for (const line of lines) {
    const clean = line.replace(/[^\S\n]+/g, ' ').trim()
    if (!clean) continue
    if (whole.length > 0 && /^[a-z]/.test(clean)) whole[whole.length - 1] += `\n${clean}`
    else whole.push(clean)
  }
  return whole
}

/** Linhas de um ponto, prontas para a tela. */
export function spokenLines(stats: string[]): string[] {
  return wholeLines(stats).map(showLine)
}

export function aggregateEnglish(lines: string[]): string[] {
  const buckets = new Map<string, { mask: string; values: number[]; count: number; sample: string }>()
  for (const clean of wholeLines(lines)) {
    const values = numbersIn(clean)
    const mask = clean.replace(/-?\d+(?:\.\d+)?/g, '#')
    const bucket = buckets.get(mask)
    if (!bucket) {
      buckets.set(mask, { mask, values: [...values], count: 1, sample: clean })
      continue
    }
    bucket.count += 1
    values.forEach((value, index) => {
      // "nos últimos 8 segundos" é condição, não soma.
      if (index > 0 && bucket.values[index] === value) return
      bucket.values[index] = (bucket.values[index] ?? 0) + value
    })
  }
  return [...buckets.values()]
    .sort((left, right) => rank(left.sample) - rank(right.sample) || left.sample.localeCompare(right.sample))
    .map((bucket) => (bucket.count === 1 ? bucket.sample : fill(bucket.mask, bucket.values)))
}

/** Texto do cliente em português. Sem tradução oficial, cai nas regras de `toPortuguese`. */
export function showLine(line: string): string {
  // Fora do PT-BR mostra o texto original do cliente (inglês): é o nome oficial.
  if (getLanguage() !== 'pt-BR') return line.split('\n').map((part) => part.replace(/\s+/g, ' ').trim()).filter(Boolean).join('. ')
  return line.split('\n').map(showPart).filter(Boolean).reduce((text, part) => (text ? `${text}${/^\p{Ll}/u.test(part) ? ' ' : '. '}${part}` : part), '')
}

function showPart(line: string): string {
  const clean = line.replace(/\s+/g, ' ').trim()
  const values = clean.match(NUMBER) ?? []
  const mask = clean.replace(NUMBER, '#')
  const known = PASSIVE_LINE_PT[mask] ?? EXTRA[mask]
  return known ? known.replace(/\{(\d+)\}/g, (_, at: string) => values[Number(at)] ?? '') : toPortuguese(clean)
}

const NUMBER = /\d+(?:\.\d+)?/g

// Linhas de pontos pequenos que não aparecem em nenhum notável.
const EXTRA: Record<string, string> = {
  '+# to any Attribute': '+{0} em um atributo à sua escolha',
  '#% increased Totem Damage': 'Dano de totens aumentado em {0}%',
  '#% increased Totem Life': 'Vida de totens aumentada em {0}%',
  'Companions deal #% increased Damage': 'Dano dos companheiros aumentado em {0}%',
  '#% increased Damage while your Companion is in your Presence': 'Dano aumentado em {0}% com o seu companheiro por perto',
  '#% increased Frenzy Charge Duration': 'Duração das cargas de frenesi aumentada em {0}%',
  '#% increased Thorns damage': 'Dano de espinhos aumentado em {0}%',
  '#% increased Damage while Shapeshifted': 'Dano aumentado em {0}% enquanto transformado',
  '#% increased Damage with Bows': 'Dano com arcos aumentado em {0}%',
  '#% increased Attack Speed with Bows': 'Velocidade de ataque com arcos aumentada em {0}%',
  '#% increased Damage with Swords': 'Dano com espadas aumentado em {0}%',
  '#% increased Damage with Daggers': 'Dano com adagas aumentado em {0}%',
  '#% increased Attack Speed with Daggers': 'Velocidade de ataque com adagas aumentada em {0}%',
  '#% increased Attack Speed with Axes': 'Velocidade de ataque com machados aumentada em {0}%',
  '#% increased Damage with Two Handed Melee Weapons': 'Dano com armas corpo a corpo de duas mãos aumentado em {0}%',
  '#% increased Grenade Damage': 'Dano de granadas aumentado em {0}%',
  '#% increased Trap Damage': 'Dano de armadilhas aumentado em {0}%',
  '#% increased Ballista damage': 'Dano de balistas aumentado em {0}%',
  '#% increased Hazard Damage': 'Dano de perigos aumentado em {0}%',
  '#% increased Attack Cold Damage': 'Dano de gelo com ataques aumentado em {0}%',
  '#% increased Attack Damage while Dual Wielding': 'Dano de ataque com duas armas aumentado em {0}%',
  '#% increased Evasion Rating while Surrounded': 'Evasão aumentada em {0}% enquanto cercado',
  '#% increased Armour while Surrounded': 'Armadura aumentada em {0}% enquanto cercado',
  '#% chance to Pierce an Enemy': '{0}% de chance de perfurar um inimigo',
  '#% increased Skill Speed with Channelling Skills': 'Velocidade de habilidades canalizadas aumentada em {0}%',
  "#% increased Stun Threshold if you haven't been Stunned Recently": 'Limite de atordoamento aumentado em {0}% se você não foi atordoado recentemente',
}

/** Nome oficial: o do registro, depois o da tabela. Ponto pequeno sem nome conhecido vira o próprio efeito. */
export function passiveName(node: { key?: string; name: string; kind: string; stats: string[] }, logged: Record<string, string> = {}): string {
  const english = getLanguage() !== 'pt-BR'
  const known = english ? undefined : (node.key && logged[node.key]) || PASSIVE_PT[node.name]
  if (known) return known
  if (node.kind !== 'small') return node.name
  if (english && node.name !== 'Attribute' && node.name !== 'Attributes') return node.name
  const effects = [...new Set(node.stats.flatMap((line) => effectsOf(line)).map((effect) => effect.kind))]
  if (node.name === 'Attribute' || node.name === 'Attributes') return t('Atributo')
  if (effects.length === 0) {
    const subject = showLine(node.stats[0] ?? '').replace(/\s+(?:aumentad|reduzid)[oa]s? em .*$/, '')
    return subject && subject.length <= 48 && !/\d/.test(subject) ? subject : node.name
  }
  const words = kindNames(effects.slice(0, 2))
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const KIND_PT: Record<EffectKind, string> = {
  life: 'vida',
  es: 'escudo de energia',
  armour: 'armadura',
  evasion: 'evasão',
  res: 'resistência',
  block: 'bloqueio',
  str: 'força',
  dex: 'destreza',
  int: 'inteligência',
  spell: 'dano de magia',
  attack: 'dano de ataque',
  minion: 'lacaio',
  melee: 'corpo a corpo',
  projectile: 'projétil',
  fire: 'fogo',
  cold: 'gelo',
  lightning: 'raio',
  chaos: 'caos',
  physical: 'dano físico',
  crit: 'crítico',
  speed: 'velocidade',
  regen: 'regeneração',
  leech: 'roubo de vida',
  'on-kill': 'ganho ao matar',
  mana: 'mana',
  spirit: 'espírito',
  curse: 'maldição',
  totem: 'totem',
}

export function kindNames(kinds: EffectKind[]): string {
  const words = kinds.map((kind) => t(KIND_PT[kind]))
  if (words.length <= 1) return words[0] ?? ''
  return t('{list} e {last}', { list: words.slice(0, -1).join(', '), last: words[words.length - 1] })
}

function phrase(tail: string): string | null {
  const folded = foldText(tail).replace(/[+.%]/g, '').replace(/\s+/g, ' ').trim()
  for (const [english, portuguese] of NOUNS) {
    if (folded === english) return portuguese
  }
  return null
}

function percent(raw: string, noun: string): string {
  const number = trimNumber(raw)
  if (noun.startsWith('velocidade') || noun.startsWith('chance')) return `+${number}% ${noun}`
  return `+${number}% de ${noun}`
}

function trimNumber(raw: string): string {
  return raw.replace(/\.0$/, '')
}

function numbersIn(line: string): number[] {
  return [...line.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]))
}

function fill(mask: string, values: number[]): string {
  let index = 0
  return mask.replace(/#/g, () => trimNumber(String(values[index++] ?? 0)))
}

function rank(line: string): number {
  const kinds = effectsOf(line).map((effect) => effect.kind)
  const order: EffectKind[] = ['life', 'es', 'armour', 'evasion', 'block', 'res', 'str', 'dex', 'int', 'mana', 'spirit', 'regen', 'on-kill', 'leech']
  const at = order.findIndex((kind) => kinds.includes(kind))
  return at === -1 ? 40 : at
}
