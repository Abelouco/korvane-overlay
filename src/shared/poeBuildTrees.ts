/**
 * O que cada build pede na árvore de passivas, tirado do texto dos guias (dezembro de 2026, versão 1.0).
 * `targets`: notáveis e keystones que o guia cita pelo nome. `ascendancy`: nós de ascendência na ordem do guia.
 * `focus`: palavras dos efeitos que a build quer. Quando o guia mostra a árvore só em imagem, a Korvane completa
 * o resto com os notáveis da própria árvore que combinam com esse foco.
 */
export type BuildTree = { targets: string[]; ascendancy: string[]; focus: string }

const t = (targets: string[], ascendancy: string[], focus: string): BuildTree => ({ targets, ascendancy, focus })

const MINION = 'minion|companion|undead|spectre|reviv'
const TRAP = 'trap|cooldown|throw'
const BOW = 'bow|projectile|arrow|quiver'
const ES = 'energy shield'
const LIFE = 'maximum life|life regeneration|leech'

export const BUILD_TREES: Record<string, BuildTree> = {
  // Duelist
  'Cyclone Master at Arms': t([], [], `attack|melee|area|physical|${LIFE}|armour`),
  'Eviscerate Master at Arms': t(['Price of Freedom', 'Abundance', "Giant's Blood"], ['Manifold Master', 'Blood of the Arena', 'Defensive Styles', 'Traditions of Combat'], `attack|melee|physical|critical|${LIFE}`),
  'Sandblast Knight': t(['Presence', 'Coursing Energy', 'Electrocuting Exposure', 'Blade Capacitor', 'Blademaster', 'Bladekeeper', 'Frantic Fighter', 'Last Stand', 'Thrill of Battle'], ['Esteemed Mentor', 'Bannerlord', 'Lead the Crusade', 'Glory Generation'], 'banner|lightning|shock|area|attack'),
  'Perforate Bleed Master at Arms': t([], [], `bleed|physical|attack|melee|${LIFE}`),
  'Charged Slash Knight': t([], ['Esteemed Mentor', 'Bannerlord', 'Lead the Crusade', 'Righteous Bastion'], 'banner|attack|melee|lightning|armour'),
  // Shadow
  'Dart Trap Infiltrator': t(['Catalytic Trigger', 'Engineering Enigma', "Torturer's Thrill", 'Vivisection', 'Lasting Anguish', 'Shuriken', 'Spectral Ward', 'Shimmering', 'Mindful Awareness', 'Material Solidification', 'Pocket Sand', 'Deep Trance', 'The Soul Meridian', 'Stylebender'], ['Dart Traps', "Target: Maligaro's Workshop", 'Expert Planning', 'Stolen Sight'], `${TRAP}|projectile|${ES}`),
  'Eclipse Assassin': t(['Siphon', 'Conservative Casting'], ["Reaper's Touch", 'Veil of Night', 'Dark Fortune', 'Soul Collector', "Prospero's Blade"], 'dagger|critical|attack|evasion'),
  'Concussive and Cluster Trap Infiltrator': t([], ['Expert Planning', "Target: The Lord's Labyrinth", 'The Grand Heist', "Target: Maligaro's Workshop", 'Stolen Sight'], `${TRAP}|area|${ES}`),
  'Viper Strike Assassin': t([], ["Reaper's Touch", 'Into the Shadows', 'Dark Fortune', 'Soul Collector', "Prospero's Blade"], 'dagger|poison|chaos|attack|critical'),
  'Spellcaster Infiltrator': t([], ["Cadigan's Forge", 'Expert Planning'], `spell|cast|mana|${ES}|elemental`),
  // Monk
  'Poisonburst Arrow Acolyte of Chayula': t(['Subterfuge Mask', 'Spectral Ward', 'Heartstopping', 'Heartbreaking', 'Struck Through', 'True Strike', 'For the Jugular', 'Master Fletching', 'Enhanced Reflexes', 'Beastial Skin'], ['Waking Dream', 'Choice of Power', "Chayula's Gift", 'Archon of Chayula'], `${BOW}|poison|chaos|evasion`),
  'Falling Thunder Martial Artist': t(['Life from Death', 'Stupefy', 'Shattering Daze', 'Electrifying Daze', 'Abasement', 'Shimmering Mirage', 'Deadly Force', 'Critical Exploit', 'Moment of Truth', 'Struck Through', 'One with the River', 'Chaos Inoculation'], ['Hollow Focus Technique', 'Way of the Stonefist', 'Runic Meridians', 'Martial Adept', 'Martial Master'], 'quarterstaff|lightning|daze|critical|attack'),
  'Whirling Assault Martial Artist': t(['Hollow Palm Technique'], ['Hollow Focus Technique', 'Way of the Stonefist', 'Runic Meridians', 'Way of the Mountain'], 'unarmed|quarterstaff|attack|melee|evasion'),
  'Null and Concussive Traps Acolyte of Chayula': t([], ['Waking Dream', 'Choice of Power', "Chayula's Gift"], `${TRAP}|chaos|area|evasion`),
  'Minion Army Acolyte of Chayula': t(['Relentless Fallen', 'Lord of Horrors', 'Remnant Attraction', 'Empowering Remnants', 'Necrotised Flesh', 'Crystalline Flesh', 'Vile Mending', 'Profane Commander', 'Enhanced Barrier', 'Melding', 'Dampening Shield', 'Pure Energy', 'Heavy Buffer', 'Mind Over Matter'], ['Waking Dream', 'Choice of Power', "Chayula's Gift", 'Order of the Keepers'], `${MINION}|${ES}`),
  // Ranger
  'Ice Shot Deadeye': t(['Beastial Skin'], ['Gathering Winds', 'Mirage Deadeye', 'Point Blank', 'Endless Munitions'], `${BOW}|cold|freeze|evasion`),
  'Lightning Arrow Deadeye': t(['Subterfuge Mask', 'Chaos Inoculation'], ['Gathering Winds', 'Point Blank', 'Endless Munitions', 'Mirage Deadeye'], `${BOW}|lightning|shock|${ES}`),
  'Gas Arrow Pathfinder': t([], ['Overwhelming Toxicity', 'Acidic Concoction', 'Relentless Pursuit', 'Running Assault'], `${BOW}|poison|chaos|flask`),
  'Poisonburst Arrow Pathfinder': t(['Subterfuge Mask'], ['Overwhelming Toxicity', 'Acidic Concoction', 'Relentless Pursuit', 'Running Assault'], `${BOW}|poison|chaos|flask`),
  'Glacial Lance Deadeye': t(['Subterfuge Mask', 'Crimson Assault'], ['Mirage Deadeye', 'Gathering Winds', 'Called Shots', 'Avidity'], `${BOW}|cold|critical|frenzy`),
  // Witch
  'Minion Army Infernalist': t(['Emboldening Lead', 'Growing Swarm', 'Restless Dead', 'Crystalline Flesh', 'Profane Commander', 'Relentless Fallen', 'Lord of Horrors', 'Right Hand of Darkness', 'Heavy Buffer', 'Efficient Casting', 'Mind Over Matter'], ['Demon Magus', 'Altered Flesh', "Beidat's Will", "Beidat's Hand"], `${MINION}|spirit`),
  'Essence Drain Lich': t(['Conservative Casting', 'Master of Hexes', 'Lingering Whispers', 'Dark Entries'], ['Eldritch Empowerment', 'Soulless Form', 'Eternal Life', 'Crystalline Phylactery'], `chaos|spell|damage over time|curse|${ES}`),
  'Minion Army Lich': t(['Relentless Fallen', 'Lord of Horrors', 'Right Hand of Darkness', 'Enhanced Barrier', 'Melding', 'Pure Energy', 'Dampening Shield', 'Heavy Buffer'], ['Soulless Form', 'Necromantic Conduit', 'Eternal Life', 'Crystalline Phylactery'], `${MINION}|${ES}`),
  'Lightning Minion Lich': t(['Emboldening Lead', 'Growing Swarm', 'Restless Dead', 'Crystalline Flesh', 'Profane Commander', 'Relentless Fallen', 'Lord of Horrors', 'Right Hand of Darkness'], ['Soulless Form', 'Necromantic Conduit', 'Eternal Life', 'Crystalline Phylactery'], `${MINION}|lightning|${ES}`),
  'Spectre Infernalist': t([], ["Vassal of K'tash", 'Altered Flesh', "Beidat's Will", "Beidat's Hand"], `${MINION}|spirit`),
  // Mercenary
  'Oil Grenade Gemling Legionnaire': t(['Polymathy', 'Fearful Paralysis', 'Iron Reflexes', 'Fast Metabolism', 'Glancing Blows'], [], 'grenade|crossbow|fire|ignite|projectile'),
  'Stormblast Bolts Tactician': t(['Frantic Fighter', 'Tactical Retreat', 'Gem Enthusiast'], ['Unleash Hell!', 'A Solid Plan', 'Suppressing Fire', 'Right Where We Want Them', 'Polish That Gear'], 'crossbow|bolt|lightning|projectile|attack'),
  'Permafrost Bolt Witchhunter': t([], ['Pitiless Killer', 'Judge, Jury, and Executioner', 'Obsessive Rituals', 'Ceremonial Ablution'], 'crossbow|bolt|cold|freeze|projectile'),
  'Unearth Gemling Legionnaire': t(['Commanding Rage', 'Blood of Rage'], ['Essence of Virtue', 'Advanced Thaumaturgy', 'Implanted Gems: Neurological Implants', 'Gem Studded'], `${MINION}|rage|attribute`),
  'Galvanic Rounds Tactician': t([], ['Unleash Hell!', 'Right Where We Want Them'], 'crossbow|ammunition|lightning|projectile'),
  // Huntress
  'Lightning Spear Amazon': t([], ['Predatory Instinct', 'In for the Kill', 'Critical Strike', 'Penetrate'], 'spear|lightning|projectile|critical|attack'),
  'Minion Army Spirit Walker': t(['Blur', 'Bond of the Wolf', 'Bond of the Cat', 'Bond of the Ape', 'Bond of the Mamba', 'Easy Going', 'Unspoken Bond', 'Long Distance Relationship', 'Captivating Companionship', 'Bond of the Owl', "Sic 'Em", 'Nourishing Ally', 'Enhanced Reflexes', 'Beastial Skin', 'Spectral Ward', 'Chaos Inoculation', 'Trusted Kinship'], ['Wild Protector', 'The Natural Order', "The Catha's Balance"], `${MINION}|evasion`),
  'Thorns Ritualist': t(['Primal Sundering', 'Catalysis', 'Maiming Strike', 'Coming Calamity', 'Inspiring Ally', 'Unspoken Bond', 'Bond of the Cat', 'Trusted Kinship', 'Bond of the Wolf', 'Captivating Companionship', 'Tempered Defences', 'Vengeance', 'Revenge', 'Thornhide', 'Splitting Ground', 'Nimble Strength', "Dominus' Providence"], ['Unfurled Finger', 'Mystic Attunement'], 'thorns|armour|block|companion'),
  'Ice Shot Amazon': t([], ['Predatory Instinct', 'Critical Strike', 'Penetrate', 'Stalking Panther'], `${BOW}|cold|critical|freeze`),
  'Companion Spirit Walker': t([], ['Wild Protector', 'The Natural Order', "The Catha's Balance"], `companion|${MINION}|evasion`),
  // Warrior
  'Shield Wall Warbringer': t([], ['Warcaller\'s Bellow', "Anvil's Weight", 'Imploding Impacts', 'Jade Heritage'], 'shield|block|armour|warcry|slam'),
  'Boneshatter Titan': t([], ['Stone Skin', 'Hulking Form', 'Earthbreaker'], `mace|slam|stun|physical|${LIFE}`),
  'Shield Wall Titan': t(['Roaring Cries'], ['Colossal Capacity', 'Hulking Form', 'Stone Skin', 'Mysterious Lineage'], 'shield|block|armour|warcry|slam'),
  'Cyclone Smith of Kitava': t([], ['Heat of the Forge', 'Living Weapon', 'Against the Anvil', 'Coal Stoker'], `attack|melee|fire|area|${LIFE}`),
  'Boneshatter Warbringer': t([], ["Anvil's Weight", "Warcaller's Bellow", 'Imploding Impacts'], `mace|slam|stun|warcry|${LIFE}`),
  // Sorceress
  'Disciple of Varashta Minion': t(['Patient Barrier', 'Chaos Inoculation'], ['Barya of Kelari', 'Barya of Ruzhan', 'The Fourth Teaching', 'Sacred Rituals', 'Barya of Navira'], `${MINION}|spirit|${ES}`),
  'Disciple of Varashta Plant': t(['Boundless Growth', 'Constricting', 'Cut to the Bone', 'Return to Nature', 'Proliferating Weeds', 'Dangerous Blossom', 'Insightfulness', 'Melding', 'Abasement', 'Shimmering Mirage', 'Mind Eraser', 'Wildsurge Incantation'], ['Barya of Ruzhan', 'Barya of Kelari', 'Instruments of Power', 'The Fourth Teaching', 'Sacred Rituals'], `plant|spell|area|${ES}`),
  'Arc Stormweaver': t(['Arcane Intensity', 'Ether Flow', 'Raw Mana', 'Lightning Quick', 'Drenched', 'Preservation'], ['Heavy Snows', 'Refracted Infusion', 'Force of Will'], `lightning|shock|spell|mana|${ES}`),
  'Snap Chronomancer': t([], ['Footprints in the Sand', 'Ultimate Command', 'Inevitability', 'Unbound Encore'], `spell|cold|cast speed|cooldown|${ES}`),
  'Ice Nova Stormweaver': t(['Affliction Enforcer', 'Climate Change', 'Inescapable Cold', 'Shattered Crystal', 'Alternating Current', 'Overexposure', 'Master of Hexes', 'Exploit the Elements', 'Careful Assassin', 'Critical Exploit', 'Controlling Magic', 'Frozen Limit', 'Infused Limits'], ['Constant Gale', 'Strike Twice', 'Shaper of Storms', 'Refracted Infusion'], `cold|freeze|spell|critical|${ES}`),
  // Druid
  'Entangle Oracle': t(['Blood Transfusion', 'Aspiring Genius', 'Sanguimantic Rituals', 'Wildsurge Incantation', 'Mind Over Matter', 'Eldritch Battery'], ['Entwined Realities'], 'plant|spell|area|mana'),
  'Lunar Assault Werewolf Oracle': t(['Spirit of the Bear', 'Molten Claw', 'Tribal Fury', 'Reinforced Barrier', 'Iron Slippers', 'Heart Tissue', 'Glazed Flesh', 'Ancestral Bond'], ['The Unseen Path', 'The Lesser Harm', 'Forced Outcome', 'Entwined Realities'], `shapeshift|wolf|attack|melee|${LIFE}`),
  'Walking Calamity Shaman': t([], ['Reactive Growth', 'Sacred Flow', 'Avatar of Evolution', 'Wisdom of the Maji'], 'spell|elemental|area|fire|cold|lightning'),
  'Bear Shaman': t(['One With Flame', 'Fulmination', 'Molten Being', 'Molten Carapace', 'Unyielding', 'Heatproof'], ['Reactive Growth', 'Sacred Flow', 'Avatar of Evolution', 'Wisdom of the Maji'], `shapeshift|bear|fire|slam|${LIFE}`),
  'Minion Army Shaman': t(['Emboldening Lead', 'Growing Swarm', 'Restless Dead', 'Crystalline Flesh', 'Relentless Fallen', 'Lord of Horrors', 'Right Hand of Darkness', 'Profane Commander', 'Chaos Inoculation'], ['Sacred Flow', 'Reactive Growth', 'Avatar of Evolution', 'Wisdom of the Maji'], `${MINION}|spirit|${ES}`),
}
