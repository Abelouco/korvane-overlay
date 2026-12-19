import { ASCENDANCY_CLASS, CLASS_PT } from './passiveTree'

/**
 * Builds mais usadas por classe, cruzando fontes públicas. Não existe consulta aberta e permitida com
 * esses números (a do poe.ninja é interna), então a lista é montada a cada versão do programa.
 * Ordem: quantas fontes citam a build, depois a fatia do ranking quando ela é conhecida.
 */
export type ClassBuild = {
  name: string
  ascendancy: string
  skill: string
  /** Fatia do ranking da liga, quando alguma fonte publicou. */
  share: number | null
  sources: string[]
  url: string
  /** Resumo do que os guias dizem da build. */
  description: string
}

export const CLASS_BUILDS_INFO = {
  league: 'Conquerors of Wraeclast',
  patch: '1.0.0b',
  checked: '2026-12-17',
  sources: [
    { name: 'Maxroll', url: 'https://maxroll.gg/poe2/tierlists/league-starter-build-tier-list' },
    { name: 'pathofexile2guide.com', url: 'https://pathofexile2guide.com/builds/' },
    { name: 'poe-vault.com', url: 'https://www.poe-vault.com/poe2' },
    { name: 'poe.ninja (via pathofexile2guide.com, 15/12)', url: 'https://poe.ninja/poe2/builds' },
  ],
}

import { BUILD_INFO } from './poeBuildInfo'

const DESCRIPTIONS: Record<string, string> = Object.fromEntries(Object.entries(BUILD_INFO).map(([name, info]) => [name, info.description]))
const SHARES: Record<string, number | null> = Object.fromEntries(Object.entries(BUILD_INFO).map(([name, info]) => [name, info.share]))

const M = 'Maxroll'
const G = 'pathofexile2guide.com'
const V = 'poe-vault.com'
const b = (name: string, ascendancy: string, skill: string, sources: string[], url: string, share: number | null = null): ClassBuild => ({ name, ascendancy, skill, share: name in SHARES ? SHARES[name] : share, sources, url, description: DESCRIPTIONS[name] ?? '' })

export const CLASS_BUILDS: Record<string, ClassBuild[]> = {
  Duelist: [
    b('Cyclone Master at Arms', 'Master at Arms', 'Cyclone', [G], 'https://pathofexile2guide.com/duelist-build/', 19),
    b('Eviscerate Master at Arms', 'Master at Arms', 'Eviscerate', [M, G], 'https://maxroll.gg/poe2/build-guides/eviscerate-master-at-arms-build-guide'),
    b('Sandblast Knight', 'Knight', 'Sandblast', [M, G], 'https://maxroll.gg/poe2/build-guides/sandstorm-knight-build-guide'),
    b('Perforate Bleed Master at Arms', 'Master at Arms', 'Perforate', [G], 'https://pathofexile2guide.com/duelist-build/'),
    b('Charged Slash Knight', 'Knight', 'Charged Slash', [G], 'https://pathofexile2guide.com/duelist-build/'),
  ],
  Shadow: [
    b('Dart Trap Infiltrator', 'Infiltrator', 'Dart Trap', [G, M], 'https://maxroll.gg/poe2/build-guides/shrapnel-and-dart-trap-infiltrator-build-guide', 12),
    b('Eclipse Assassin', 'Assassin', 'Eclipse', [G, M], 'https://maxroll.gg/poe2/build-guides/the-dagger-shadow-leveling-guide', 6),
    b('Concussive and Cluster Trap Infiltrator', 'Infiltrator', 'Concussive Trap, Cluster Trap', [G], 'https://pathofexile2guide.com/shadow-build/'),
    b('Viper Strike Assassin', 'Assassin', 'Viper Strike', [G], 'https://pathofexile2guide.com/shadow-build/'),
    b('Spellcaster Infiltrator', 'Infiltrator', 'Magias', [V], 'https://www.poe-vault.com/poe2/shadow/infiltrator/spellcaster-leveling-guide'),
  ],
  Monk: [
    b('Poisonburst Arrow Acolyte of Chayula', 'Acolyte of Chayula', 'Poisonburst Arrow', [M, G], 'https://maxroll.gg/poe2/build-guides/poisonburst-arrow-acolyte-of-chayula-build-guide', 11),
    b('Falling Thunder Martial Artist', 'Martial Artist', 'Falling Thunder', [M, G], 'https://maxroll.gg/poe2/build-guides/falling-thunder-martial-artist-build-guide'),
    b('Whirling Assault Martial Artist', 'Martial Artist', 'Whirling Assault', [M, G], 'https://maxroll.gg/poe2/build-guides/whirling-assault-martial-artist-build-guide'),
    b('Null and Concussive Traps Acolyte of Chayula', 'Acolyte of Chayula', 'Traps', [G], 'https://pathofexile2guide.com/monk-build/'),
    b('Minion Army Acolyte of Chayula', 'Acolyte of Chayula', 'Minion Army', [M], 'https://maxroll.gg/poe2/build-guides/minion-army-acolyte-of-chayula-build-guide'),
  ],
  Ranger: [
    b('Ice Shot Deadeye', 'Deadeye', 'Ice Shot', [M, G], 'https://maxroll.gg/poe2/build-guides/ice-shot-deadeye-build-guide', 7),
    b('Lightning Arrow Deadeye', 'Deadeye', 'Lightning Arrow', [M, G], 'https://maxroll.gg/poe2/build-guides/lightning-arrow-deadeye'),
    b('Gas Arrow Pathfinder', 'Pathfinder', 'Gas Arrow', [G], 'https://pathofexile2guide.com/ranger-build/'),
    b('Poisonburst Arrow Pathfinder', 'Pathfinder', 'Poisonburst Arrow', [M], 'https://maxroll.gg/poe2/build-guides/poisonburst-arrow-pathfinder'),
    b('Glacial Lance Deadeye', 'Deadeye', 'Glacial Lance', [M], 'https://maxroll.gg/poe2/build-guides/glacial-lance-deadeye'),
  ],
  Witch: [
    b('Minion Army Infernalist', 'Infernalist', 'Minion Army', [M, G], 'https://maxroll.gg/poe2/build-guides/minion-army-infernalist-build-guide', 7),
    b('Essence Drain Lich', 'Lich', 'Essence Drain', [M, G], 'https://maxroll.gg/poe2/build-guides/essence-drain-lich-build-guide', 3),
    b('Minion Army Lich', 'Lich', 'Minion Army', [M], 'https://maxroll.gg/poe2/build-guides/minion-army-lich-build-guide'),
    b('Lightning Minion Lich', 'Lich', 'Storm Mage', [M], 'https://maxroll.gg/poe2/build-guides/storm-mage-lich-build-guide'),
    b('Spectre Infernalist', 'Infernalist', 'Bind Spectre', [V], 'https://www.poe-vault.com/poe2/witch/infernalist/spectre-build-guide'),
  ],
  Mercenary: [
    b('Oil Grenade Gemling Legionnaire', 'Gemling Legionnaire', 'Oil Grenade', [G, M], 'https://maxroll.gg/poe2/build-guides/grenade-mercenary-leveling-guide', 4),
    b('Stormblast Bolts Tactician', 'Tactician', 'Stormblast Bolts', [M, G], 'https://maxroll.gg/poe2/build-guides/stormblast-bolts-tactician'),
    b('Permafrost Bolt Witchhunter', 'Witchhunter', 'Permafrost Bolt', [M, G], 'https://maxroll.gg/poe2/build-guides/permafrost-bolt-witchhunter-build-guide'),
    b('Unearth Gemling Legionnaire', 'Gemling Legionnaire', 'Unearth', [V], 'https://www.poe-vault.com/poe2/mercenary/gemling-legionnaire/unearth-minions-build-guide'),
    b('Galvanic Rounds Tactician', 'Tactician', 'Galvanic Rounds', [V], 'https://www.poe-vault.com/poe2/mercenary/tactician/galvanic-rounds-leveling-build'),
  ],
  Huntress: [
    b('Lightning Spear Amazon', 'Amazon', 'Lightning Spear', [M, G], 'https://maxroll.gg/poe2/build-guides/lightning-spear-amazon'),
    b('Minion Army Spirit Walker', 'Spirit Walker', 'Minion Army', [M, G], 'https://maxroll.gg/poe2/build-guides/minion-army-spirit-walker-build-guide'),
    b('Thorns Ritualist', 'Ritualist', 'Thorns', [M, G], 'https://maxroll.gg/poe2/build-guides/thorns-ritualist'),
    b('Ice Shot Amazon', 'Amazon', 'Ice Shot', [M], 'https://maxroll.gg/poe2/build-guides/ice-shot-amazon-build-guide'),
    b('Companion Spirit Walker', 'Spirit Walker', 'Tame Beast', [V], 'https://www.poe-vault.com/poe2/huntress/spirit-walker/companion-leveling-build'),
  ],
  Warrior: [
    b('Shield Wall Warbringer', 'Warbringer', 'Shield Wall', [M, G], 'https://maxroll.gg/poe2/build-guides/shield-wall-warbringer-build-guide'),
    b('Boneshatter Titan', 'Titan', 'Boneshatter', [M, G], 'https://maxroll.gg/poe2/build-guides/boneshatter-titan-leveling-guide'),
    b('Shield Wall Titan', 'Titan', 'Shield Wall', [M], 'https://maxroll.gg/poe2/build-guides/shield-wall-titan-endgame-build-guide'),
    b('Cyclone Smith of Kitava', 'Smith of Kitava', 'Cyclone', [G], 'https://pathofexile2guide.com/smith-of-kitava/'),
    b('Boneshatter Warbringer', 'Warbringer', 'Boneshatter', [M, G], 'https://maxroll.gg/poe2/build-guides/boneshatter-warbringer-leveling-guide'),
  ],
  Sorceress: [
    b('Disciple of Varashta Minion', 'Disciple of Varashta', 'Djinn', [M, G], 'https://maxroll.gg/poe2/build-guides/disciple-of-varashta-minion-build-guide'),
    b('Disciple of Varashta Plant', 'Disciple of Varashta', 'Plant spells', [M, G], 'https://maxroll.gg/poe2/build-guides/disciple-of-varashta-plant-build-guide'),
    b('Arc Stormweaver', 'Stormweaver', 'Spark, Comet', [M, G], 'https://maxroll.gg/poe2/build-guides/arc-stormweaver-build-guide'),
    b('Snap Chronomancer', 'Chronomancer', 'Snap, Comet', [G], 'https://pathofexile2guide.com/chronomancer/'),
    b('Ice Nova Stormweaver', 'Stormweaver', 'Ice Nova', [M], 'https://maxroll.gg/poe2/build-guides/cold-snap-frostbolt-stormweaver-leveling-guide'),
  ],
  Druid: [
    b('Entangle Oracle', 'Oracle', 'Entangle', [M, G], 'https://maxroll.gg/poe2/build-guides/entangle-oracle-build-guide'),
    b('Lunar Assault Werewolf Oracle', 'Oracle', 'Lunar Assault', [M, G], 'https://maxroll.gg/poe2/build-guides/lunar-assault-werewolf-oracle-build-guide'),
    b('Walking Calamity Shaman', 'Shaman', 'Walking Calamity', [M], 'https://maxroll.gg/poe2/build-guides/walking-calamity-shaman-build-guide'),
    b('Bear Shaman', 'Shaman', 'Bear, Volcano', [G], 'https://pathofexile2guide.com/bear-build/'),
    b('Minion Army Shaman', 'Shaman', 'Minion Army', [M], 'https://maxroll.gg/poe2/build-guides/minion-army-shaman-build-guide'),
  ],
}

const EXTRA_ASCENDANCY: Record<string, string> = {
  'Master at Arms': 'Duelist',
  Knight: 'Duelist',
  Infiltrator: 'Shadow',
  Assassin: 'Shadow',
  Oracle: 'Druid',
  Shaman: 'Druid',
  'Abyssal Lich': 'Witch',
  'Blood Mage': 'Witch',
}

/** A classe do registro pode ser a base ou a ascendência. */
export function baseClassOf(className: string | null): string | null {
  if (!className) return null
  if (CLASS_BUILDS[className]) return className
  const english = Object.entries(CLASS_PT).find(([, pt]) => pt.toLowerCase() === className.toLowerCase())?.[0]
  if (english && CLASS_BUILDS[english]) return english
  return ASCENDANCY_CLASS[className] ?? EXTRA_ASCENDANCY[className] ?? null
}

/** Até 5 builds, as de maior fatia de jogadores primeiro; a ascendência do personagem sobe no empate. */
export function classBuilds(className: string | null): ClassBuild[] {
  const base = baseClassOf(className)
  if (!base) return []
  return [...CLASS_BUILDS[base]]
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => (b.entry.share ?? 0) - (a.entry.share ?? 0)
      || b.entry.sources.length - a.entry.sources.length
      || Number(b.entry.ascendancy === className) - Number(a.entry.ascendancy === className)
      || a.index - b.index)
    .map(({ entry }) => entry)
    .slice(0, 5)
}
