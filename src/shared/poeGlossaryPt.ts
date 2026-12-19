import { getLanguage } from './i18n'

/**
 * Nomes oficiais em PT-BR de habilidades, ascendências, passivas e itens, como o jogo mostra.
 * Fonte: poe2db.tw/pt (dados do próprio cliente), conferido em 17/12/2026. Só entra nome confirmado na página.
 */
export const GAME_PT: Record<string, string> = {
  Abundance: 'Abundância', 'Accelerated Growth': 'Crescimento Acelerado', 'Acolyte of Chayula': 'Acólito de Chayula', 'Advanced Thaumaturgy': 'Taumaturgia Avançada',
  "Ahn's Citadel": 'Cidadela de Ahn', "Ailith's Chimes": 'Carrilhão de Ailith', 'Akoyan Spear': 'Lança Akoyana', "Alchemist's Boon": 'Dádiva do Alquimista',
  'Altered Flesh': 'Carne Alterada', Amazon: 'Amazona', "Anvil's Weight": 'O Peso da Bigorna', "Arbiter's Ignition": 'Deflagração do Árbitro', Arc: 'Arco Voltaico',
  'Archon of Chayula': 'Arconte de Chayula', 'Arctic Armour': 'Armadura Ártica', 'Arctic Howl': 'Uivo Ártico', 'Artillery Ballista': 'Balista de Artilharia',
  Assassin: 'Assassino', "Atalui's Bloodletting": 'Dessangramento de Atalui', 'Avatar of Evolution': 'Avatar da Evolução', Avidity: 'Avidez', Barrage: 'Barragem',
  Beetlebite: 'Mordinseto', "Beidat's Will": 'Vontade de Beidat', "Beidat's Hand": 'Mão de Beidat', Berserk: 'Loucura Furiosa', 'Bind Spectre': 'Vincular Espectro',
  'Blade Conduit': 'Condutor de Lâmina', 'Blade of Night': 'Lâmina da Noite', Blasphemy: 'Blasfêmia', 'Blood Magic': 'Magia de Sangue', 'Blood of Rage': 'Sangue da Fúria',
  'Blood of the Arena': 'Sangue da Arena', Bonemeld: 'Ossofusão', 'Bones of Ullr': 'Ossos de Ullr', Boneshatter: 'Esmaga-ossos', Breach: 'Fenda', Brutality: 'Brutalidade',
  'Bursting Plague': 'Praga Explosiva', Bushwhack: 'Arboscuro', "Cadiro's Gambit": 'Artimanha de Cadiro', 'Called Shots': 'Disparos Anunciados',
  'Cast on Elemental Ailment': 'Conjurar ao Sofrer Afecção Elemental', 'Ceremonial Ablution': 'Ablução Cerimonial', 'Chaos Bolt': 'Seta Caótica',
  'Chaos Inoculation': 'Inoculação do Caos', 'Charged Slash': 'Corte Energizado', 'Charged Staff': 'Cajado Energizado', 'Chiming Staff': 'Cajado Sonoro',
  'Choice of Power': 'Escolha de Poder', Chronomancer: 'Cronomante', 'Cloak of Flame': 'Manto das Chamas', 'Cluster Grenade': 'Salva de Granadas',
  'Cluster Trap': 'Armadilha de Dispersão', 'Cold Attunement': 'Sintonia com o Frio', 'Colossal Capacity': 'Capacidade Colossal', 'Combat Frenzy': 'Frenesi de Combate',
  Comet: 'Cometa', 'Commanding Rage': 'Fúria de Comando', 'Concentrated Area': 'Área Concentrada', 'Concussive Trap': 'Armadilha de Concussão', 'Constant Gale': 'Rajada Constante',
  'Constricting Command': 'Comando Constritor', Contagion: 'Contágio', Convalescence: 'Convalescença', Cyclone: 'Ciclone', "Daresso's Passion": 'Paixão de Daresso',
  'Dark Effigy': 'Efígie Sombria', 'Dark Fortune': 'Sorte Sombria', Deadeye: 'Atiradora', 'Decree of Acuity': 'Decreto de Acuidade', 'Defiance of Destiny': 'Desafio do Destino',
  Deflection: 'Deflexão', 'Demon Magus': 'Mago Demoníaco', Despair: 'Desespero', Devour: 'Devorar', 'Disciple of Varashta': 'Discípula de Varashta',
  'Dodge Roll': 'Cambalhota Evasiva', "Doryani's Prototype": 'Protótipo de Doryani', Earthrend: 'Ruptura Terrestre', Earthshatter: 'Rachaterra',
  'Eldritch Battery': 'Bateria Sobrenatural', 'Elemental Weakness': 'Fraqueza Elemental', Elysium: 'Elísio', 'Ember Fusillade': 'Fuzilamento Abrasador',
  'Energy Shield': 'Escudo de Energia', 'Enfolding Dawn': 'Alvorada Envolvente', Engage: 'Engajar', Entangle: 'Emaranhar', 'Entwined Realities': 'Realidades Enredadas',
  'Escape Shot': 'Disparo de Fuga', 'Essence Drain': 'Dreno de Essência', 'Essence of Abrasion': 'Essência de Escoriação', 'Eternal Life': 'Vida Eterna',
  'Eternal Rage': 'Fúria Eterna', Eviscerate: 'Eviscerar', 'Exalted Orbs': 'Orbes Exaltados', 'Exalted Orb': 'Orbe Exaltado', 'Expert Planning': 'Planejamento Especializado',
  'Explosive Grenades': 'Granadas Explosivas', 'Explosive Grenade': 'Granada Explosiva', 'Explosive Shot': 'Disparo Explosivo', 'Explosive Spear': 'Lança Explosiva',
  Exposure: 'Exposição', 'Falling Thunder': 'Pancada Trovejante', 'Ferocious Roar': 'Rugido Feroz', Fervour: 'Fervor', 'Fire Trap': 'Armadilha Flamejante',
  'Flash Grenade': 'Granada Ofuscante', 'Forced Outcome': 'Resultado Imposto', Fork: 'Ramificação',
  'Fortifying Cry': 'Clamor Fortificante', Foxshade: 'Sombra da Raposa', 'Fragmentation Rounds': 'Munições de Fragmentação', 'Freezing Mark': 'Marca Congelante',
  'Freezing Salvo': 'Salva Congelante', 'Freezing Trap': 'Armadilha Congelante', 'Frost Bomb': 'Bomba Congelante', 'Frost Darts': 'Dardos de Gelo', 'Frost Wall': 'Parede de Gelo',
  'Furious Slam': 'Pancada Furiosa', 'Galvanic Rounds': 'Munições Galvânicas', "Garukhan's Resolve": 'Determinação de Garukhan', 'Gas Arrow': 'Flecha Gasosa',
  'Gas Grenade': 'Granada Gasosa', 'Gathering Winds': 'Ventania Iminente', 'Gemling Legionnaire': 'Legionário Gemante', 'Ghost Dance': 'Dança Fantasma',
  "Gladiator's Prowess": 'Proeza do Gladiador', 'Glacial Lance': 'Lança Glacial', Glory: 'Glória', Goldrim: 'Aro de Ouro', Goregirdle: 'Sanguicinto', Greentusk: 'Presa Verde',
  Haemorrhage: 'Hemorragia', 'Hammer of the Gods': 'Martelo dos Deuses', 'Hand of Chayula': 'Mão de Chayula', 'Haste Aura': 'Aura de Aceleração', Headhunter: 'Caça-cabeças',
  'Heart of the Well': 'Coração da Fonte', 'Heat of the Forge': 'Calor da Forja', 'Heavy Buffer': 'Suporte Intenso', 'Heavy Snows': 'Neves Pesadas',
  'Herald of Ash': 'Arauto Vulcânico', 'Herald of Blood': 'Arauto Sangrento', 'Herald of Ice': 'Arauto Glacial', 'Herald of Plague': 'Arauto Pestilento',
  'Herald of Thunder': 'Arauto Trovejante', 'Hulking Form': 'Forma Corpulenta', "Hyrri's Ire": 'Ira de Hyrri', 'Ice Bite': 'Mordida Congelante', 'Ice Nova': 'Nova Glacial',
  'Ice Shot': 'Disparo de Gelo', 'Ice-Tipped Arrows': 'Flechas de Ponta de Gelo', 'Idol of Eramir': 'Ídolo de Eramir', 'Idol of Uldurn': 'Ídolo de Uldurn',
  'Imploding Impacts': 'Impactos Implosivos', 'Infernal Cry': 'Clamor Infernal', Infernalist: 'Infernalista', Infiltrator: 'Infiltrador',
  'Instruments of Power': 'Instrumentos de Poder', Intimidate: 'Intimidação', 'Into the Shadows': 'Rumo às Sombras', 'Iron Reflexes': 'Reflexos Firmes',
  'Jade Heritage': 'Herança de Jade', "Kaom's Madness": 'Loucura de Kaom', 'Killing Palm': 'Palma Mortal', Knight: 'Cavaleiro', 'Lead the Crusade': 'Lidere a Cruzada',
  'Leap Slam': 'Salto Impactante', Levinstone: 'Rochatempesta', Lich: 'Necromante', Lifetap: 'Fonte de Vida', 'Lightning Arrow': 'Flecha Relampejante',
  'Lightning Rods': 'Para-raios', 'Lightning Spear': 'Lança Relampejante', 'Living Bomb': 'Bomba Viva', 'Living Weapon': 'Arma Viva', Loreweave: 'Tecido do Conhecimento',
  Loyalty: 'Lealdade', 'Lunar Assault': 'Ataque Lunar', 'Lunar Blessing': 'Bênção Lunar', 'Malignant Growth': 'Crescimento Maligno', 'Mana Leech': 'Roubar Mana',
  'Mana Tempest': 'Tormenta de Mana', 'Mantra of Destruction': 'Mantra de Destruição', 'Martial Artist': 'Artista Marcial', 'Martial Master': 'Mestre Marcial',
  'Master at Arms': 'Mestre de Armas', Maul: 'Dilacerar', Mercenary: 'Mercenário', 'Mighty Silverfist': 'Punho de Prata Poderoso', 'Mind Over Matter': 'Querer é Poder',
  'Molten Crash': 'Pancada Derretida', 'Mortar Cannon': 'Canhão Morteiro', 'Mysterious Lineage': 'Linhagem Misteriosa', 'Necromantic Conduit': 'Condutor Necromântico',
  Neurotoxin: 'Neurotoxina', Nightwalker: 'Andarilho da Noite', 'Now and Again': 'De Vez em Quando', 'Null Trap': 'Armadilha Anuladora', 'Oil Grenade': 'Granada de Óleo',
  Oracle: 'Oráculo', 'Orb of Storms': 'Orbe Trovejante', 'Overwhelming Toxicity': 'Toxicidade Avassaladora', 'Pain Offering': 'Oferenda Dolorosa',
  "Painter's Servant": 'Servas do Pintor', Pathfinder: 'Desbravadora', Penetrate: 'Penetração', 'Perfect Strike': 'Golpe Perfeito', Perforate: 'Perfurar',
  'Permafrost Bolts': 'Setas de Gelo Perpétuo', 'Permafrost Bolt': 'Setas de Gelo Perpétuo', 'Phased Form': 'Forma Faseada', 'Plague Harvester': 'Colhedor Infestador',
  Plaguefinger: 'Dedo da Praga', 'Poisonburst Arrow': 'Flecha de Explosão Venenosa', Pounce: 'Bote', 'Predatory Instinct': 'Instinto Predatório', 'Prized Pain': 'Dor Premiada',
  "Prospero's Blade": 'Lâmina de Prospero',
  Rage: 'Fúria', 'Raging Cry': 'Clamor Furioso', 'Raging Spirits': 'Espíritos Furiosos', Rampage: 'Furor', 'Ravenous Swarm': 'Enxame Voraz', 'Reactive Growth': 'Crescimento Reativo',
  "Reaper's Touch": 'Toque do Ceifador', 'Refracted Infusion': 'Infusão Refratada', 'Relentless Pursuit': 'Perseguição Implacável', 'Rending Dash': 'Impulso Dilacerante',
  Revenge: 'Represália', 'Right Where We Want Them': 'Exatamente Onde Queremos', Ritualist: 'Ritualista', 'Roaring Cries': 'Brados Ensurdecedores', 'Rolling Slam': 'Pancada Giratória',
  'Running Assault': 'Ataque em Movimento', 'Sacred Rituals': 'Rituais Sagrados', Sacrifice: 'Sacrifício', "Sadist's Mercy": 'Misericórdia do Sádico', Sandblast: 'Explosão Arenosa',
  'Savage Fury': 'Furor Selvagem', 'Scavenged Plating': 'Blindagem Reciclada', 'Seismic Cry': 'Clamor Sísmico', 'Selfless Remnants': 'Vestígios Generosos',
  "Seske's Spoon": 'Colher de Seske', 'Shadow Assault': 'Ataque das Sombras', 'Shadow Extraction': 'Extração de Sombras', Shaman: 'Xamã', 'Shaper of Storms': 'Moldadora de Tempestades',
  'Shield Charge': 'Investida com Escudo', 'Shield Wall': 'Parede de Escudos', 'Shockwave Totem': 'Totem Sísmico', 'Shrapnel Trap': 'Armadilha de Estilhaços', Shred: 'Retalhar',
  Shroud: 'Mortalha', 'Sigil of Power': 'Signo do Poder', 'Sinister Quarterstaff': 'Bastão Sinistro', "Sione's Temper": 'Temperamento de Sione', 'Siphoning Strike': 'Golpe Ionizante',
  'Skeletal Arsonists': 'Incendiários Descarnados', 'Skeletal Brute': 'Brutamontes Descarnado', 'Skeletal Clerics': 'Clérigos Descarnados', 'Skeletal Reavers': 'Aniquiladores Descarnados',
  'Skeletal Storm Mage': 'Mago da Tempestade Descarnado', 'Skeletal Warrior': 'Guerreiro Descarnado', Slivertongue: 'Língua das Serpentes', 'Smith of Kitava': 'Ferreiro de Kitava',
  Snap: 'Rompimento', Snipe: 'Tiro de Precisão', "Sniper's Mark": 'Marca do Atirador de Elite', 'Sorcery Ward': 'Salvaguarda Mágica',
  Spark: 'Centelha', Spearfield: 'Mar de Lanças', 'Spirit Walker': 'Andarilho Espiritual', Sprint: 'Correr', 'Summon Squire': 'Invocar Escudeiro',
  'Stalking Panther': 'Pantera Espreitadora', 'Stolen Sight': 'Visão Roubada', 'Stone Skin': 'Pele de Pedra', 'Storm Lance': 'Lança da Tempestade',
  'Stormblast Bolts': 'Setas de Explosão Tormentosa', Stormweaver: 'Tempesta', 'Strike Twice': 'Golpe Duplo', 'Summon Demon Magus': 'Invocar Mago Demoníaco', Sunder: 'Partimento',
  'Suppressing Fire': 'Fogo de Supressão', Tactician: 'Estrategista', 'Tame Beast': 'Domar a Fera', "Tecrod's Revenge": 'Vingança de Tecrod', 'Temporal Chains': 'Grilhões Temporais',
  'Temporal Rift': 'Fenda Temporal', 'The Black Insignia': 'A Insígnia Negra', 'The Brass Dome': 'A Cúpula de Bronze', 'The Fourth Teaching': 'O Quarto Ensinamento',
  'The Lesser Harm': 'Dos Males, o Menor', 'The Natural Order': 'A Ordem Natural', 'The Three Dragons': 'Os Três Dragões', 'The Unseen Path': 'O Caminho Invisível', Thorns: 'Espinhos',
  'Thrashing Vines': 'Vinhas Surradoras', Thrillsteel: 'Aço Trêmulo', Thunderstorm: 'Tempestade Relampejante', 'Time Freeze': 'Congelamento Temporal', Tireless: 'Incansável',
  Titan: 'Titã', Trenchtimbre: 'Abissotimbral', Trinity: 'Tríade', Unearth: 'Desenterrar', 'Vaal Guard': 'Guarda Vaal', Vengeance: 'Vingança', 'Vine Arrow': 'Flecha de Vinhas',
  'Viper Strike': 'Golpe da Víbora', 'Virulent Burst': 'Explosão Virulenta', 'Volcanic Fissure': 'Fenda Vulcânica', Volcano: 'Vulcão', Volt: 'Voltagem', 'Voltaic Mark': 'Marca Voltaica',
  'Voltaxic Rift': 'Fenda Voltáxica', Vulnerability: 'Vulnerabilidade', 'Wake of Destruction': 'Despertar da Destruição', 'Walking Calamity': 'Calamidade Ambulante',
  Wanderlust: 'Sede de Viajar', 'War Banner': 'Estandarte de Guerra', Warbringer: 'Arauto da Guerra',
}

const ORDER = Object.keys(GAME_PT).sort((a, b) => b.length - a.length)
const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const PATTERN = new RegExp(`(?<![\\w'-])(${ORDER.map(escape).join('|')})(?![\\w'-])`, 'g')

/** Com o app em PT-BR, troca os nomes em inglês do jogo pelos nomes que o jogo mostra em português. */
export function gamePt(text: string): string {
  if (getLanguage() !== 'pt-BR' || !text) return text
  return text.replace(PATTERN, (name) => GAME_PT[name] ?? name)
}
