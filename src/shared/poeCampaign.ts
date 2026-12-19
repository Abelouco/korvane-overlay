import { t } from './i18n'
// Zonas, níveis e ligações: RePoE (world_areas). Nomes em português: poe2db.
// Ordem sugerida e recompensas permanentes: pathofexile2guide.com, versão 1.0.0.
export const CAMPAIGN_SOURCE = 'https://pathofexile2guide.com/'

export type PoeZone = {
  id: string
  act: number
  level: number
  pt: string
  en: string
  goal: string
  boss?: string
  next?: string
  optional?: boolean
  town?: boolean
}

export type RewardKind = 'spirit' | 'points' | 'resist' | 'life' | 'mana' | 'choice' | 'unlock'

export type PoeReward = {
  id: string
  zoneId: string
  label: string
  from: string
  kind: RewardKind
  amount?: number
  disputed?: boolean
}

type Row = [id: string, level: number, pt: string, en: string, goal: string, extra?: Partial<PoeZone>]

const ROWS: Row[] = [
  ['G1_1', 1, 'Margem do Rio', 'The Riverbank', 'Siga até o acampamento.', { boss: 'O Moleiro Inchado', next: 'G1_town' }],
  ['G1_town', 1, 'Acampamento Clearfell', 'Clearfell Encampment', 'Fale com os moradores, venda e guarde os itens.', { next: 'G1_2', town: true }],
  ['G1_2', 2, 'Clearfell', 'Clearfell', 'Ache a saída para Grelwood. O Buraco de Lama fica nesta zona.', { boss: 'Beira da Matilha Podre', next: 'G1_4' }],
  ['G1_3', 3, 'Buraco de Lama', 'Mud Burrow', 'Derrote o chefe e volte.', { boss: 'O Devorador', next: 'G1_4', optional: true }],
  ['G1_4', 4, 'Grelwood', 'The Grelwood', 'Ative o ponto de viagem. Passe primeiro pelo Vale Vermelho, depois pelo Emaranhado Cruel.', { boss: 'O Sarça-espectral', next: 'G1_5' }],
  ['G1_5', 5, 'O Vale Vermelho', 'The Red Vale', 'Ative os três obeliscos e derrote o chefe. Depois volte a Grelwood.', { boss: 'O Rei da Ferrugem', next: 'G1_6' }],
  ['G1_6', 6, 'O Emaranhado Cruel', 'The Grim Tangle', 'Atravesse até o cemitério.', { boss: 'O Druida Apodrecido', next: 'G1_7' }],
  ['G1_7', 7, 'O Cemitério dos Eternos', 'Cemetery of the Eternals', 'Pegue as peças da chave na Tumba e no Mausoléu. Depois volte e enfrente o chefe.', { boss: 'Lachlann do Lamento Eterno', next: 'G1_9' }],
  ['G1_9', 8, 'A Tumba da Consorte', 'Tomb of the Consort', 'Derrote o chefe e pegue a peça da chave.', { boss: 'Asinia, a Consorte do Pretor', next: 'G1_8' }],
  ['G1_8', 8, 'Mausoléu do Pretor', 'Mausoleum of the Praetor', 'Derrote o chefe, pegue a peça da chave e volte ao cemitério.', { boss: 'Draven, o Pretor Eterno', next: 'G1_11' }],
  ['G1_11', 10, 'Campos de Caça', 'Hunting Grounds', 'Ache Freythorn e a saída para as Glebas de Ogham.', { boss: 'O Sinorvo', next: 'G1_12' }],
  ['G1_12', 11, 'Freythorn', 'Freythorn', 'Complete os três altares de ritual e derrote o chefe.', { boss: 'O Rei nas Brumas', next: 'G1_13_1' }],
  ['G1_13_1', 12, 'Glebas de Ogham', 'Ogham Farmlands', 'Ache o alaúde da Una e siga para o vilarejo.', { next: 'G1_13_2' }],
  ['G1_13_2', 13, 'Vilarejo de Ogham', 'Ogham Village', 'Ache as ferramentas do Renly e derrote o chefe.', { boss: 'O Carrasco', next: 'G1_14' }],
  ['G1_14', 14, 'As Muralhas da Mansão', 'The Manor Ramparts', 'Atravesse até a mansão.', { next: 'G1_15' }],
  ['G1_15', 15, 'Mansão de Ogham', 'Ogham Manor', 'Suba os andares e derrote o conde. O Candelário é opcional e fica no caminho.', { boss: 'Conde Geonor', next: 'G2_1' }],

  ['G2_1', 16, 'Arredores de Vastiri', 'Vastiri Outskirts', 'Derrote o chefe e siga até a caravana.', { boss: 'Rompe-fortes', next: 'G2_town' }],
  ['G2_town', 16, 'A Caravana Ardura', 'The Ardura Caravan', 'Use o mapa da caravana para viajar entre as zonas do ato.', { next: 'G2_10_1', town: true }],
  ['G2_10_1', 17, 'Pedreira Mawdun', 'Mawdun Quarry', 'Ache a entrada da mina.', { next: 'G2_10_2' }],
  ['G2_10_2', 18, 'Mina Mawdun', 'Mawdun Mine', 'Derrote o chefe e solte o Risu.', { boss: 'Rudja, Engenheira Pavorosa', next: 'G2_2' }],
  ['G2_2', 19, 'Estreito da Traidora', "Traitor's Passage", 'Derrote o chefe. A Barya dele abre a Provação das Sekhemas.', { boss: 'Balbala, a Traidora', next: 'G2_3' }],
  ['G2_3', 20, 'Os Portões Halani', 'The Halani Gates', 'Siga com a Asala, acione as alavancas e enfrente o chefe.', { boss: 'Jamanra, o Rei Renascido', next: 'G2_4_1' }],
  ['G2_4_1', 21, 'Keth', 'Keth', 'Derrote o chefe e ache a Cidade Perdida.', { boss: 'Kabala, Rainha Constritora', next: 'G2_4_2' }],
  ['G2_4_2', 22, 'A Cidade Perdida', 'The Lost City', 'Atravesse até os santuários.', { next: 'G2_4_3' }],
  ['G2_4_3', 23, 'Santuários Enterrados', 'Buried Shrines', 'Derrote o chefe e siga até a Deusa da Água.', { boss: 'Azarian, o Filho Esquecido', next: 'G2_5_1' }],
  ['G2_5_1', 21, 'Sertão dos Mastodontes', 'Mastodon Badlands', 'Ache a entrada dos Fossos de Ossos.', { next: 'G2_5_2' }],
  ['G2_5_2', 22, 'Os Fossos de Ossos', 'The Bone Pits', 'Derrote o chefe e pegue o item da missão.', { boss: 'Ekbab, Corcel Ancestral', next: 'G2_6' }],
  ['G2_6', 21, 'Vale dos Titãs', 'Valley of the Titans', 'Ative os três selos antigos. O altar das relíquias fica aqui.', { next: 'G2_7' }],
  ['G2_7', 22, 'A Gruta do Titã', 'The Titan Grotto', 'Derrote o chefe.', { boss: 'Zalmarath, o Colosso', next: 'G2_8' }],
  ['G2_13', 22, 'Provação das Sekhemas', 'Trial of the Sekhemas', 'A primeira vitória libera a ascendência.', { next: 'G2_8', optional: true }],
  ['G2_8', 28, 'Deshar', 'Deshar', 'Ache a Última Carta e siga.', { next: 'G2_9_1' }],
  ['G2_9_1', 29, 'Caminho do Luto', 'Path of Mourning', 'Atravesse até as torres.', { next: 'G2_9_2' }],
  ['G2_9_2', 30, 'As Torres de Deshar', 'The Spires of Deshar', 'Visite o santuário de Garukhan e derrote o chefe.', { boss: 'Tor Gul, o Profanador', next: 'G2_12' }],
  ['G2_12', 31, 'Couraçado', 'Dreadnought', 'Suba o couraçado e derrote o chefe do ato.', { boss: 'Jamanra, a Abominação', next: 'G3_1' }],

  ['G3_1', 33, 'Pântano das Areias', 'Sandswept Marsh', 'Atravesse até o acampamento.', { boss: 'Dragaraiz', next: 'G3_town' }],
  ['G3_town', 33, 'Acampamento Zigurate', 'Ziggurat Encampment', 'Fale com a Alva e siga para a selva.', { next: 'G3_3', town: true }],
  ['G3_3', 34, 'Ruínas da Selva', 'Jungle Ruins', 'Derrote o chefe e ache as Terras Infestadas.', { boss: 'Punho de Prata Poderoso', next: 'G3_2_1' }],
  ['G3_4', 35, 'As Criptas Venenosas', 'The Venom Crypts', 'Pegue o veneno e leve ao Servi. A escolha é permanente.', { next: 'G3_2_1', optional: true }],
  ['G3_2_1', 35, 'Terras Infestadas', 'Infested Barrens', 'Ache o pantanal.', { next: 'G3_5' }],
  ['G3_5', 36, 'Pantanal Quimérico', 'Chimeral Wetlands', 'Derrote o chefe. O Templo do Caos também sai daqui.', { boss: 'Xyclucian, a Quimera', next: 'G3_6_1' }],
  ['G3_10', 38, 'A Provação do Caos', 'The Trial of Chaos', 'Complete as salas. A vitória dá pontos de ascendência.', { next: 'G3_6_1', optional: true }],
  ['G3_6_1', 37, 'Maquinário de Jiquani', "Jiquani's Machinarium", 'Use os núcleos de alma para abrir o caminho.', { boss: 'Bocarra Negra, o Remanescente', next: 'G3_6_2' }],
  ['G3_6_2', 38, 'Santuário de Jiquani', "Jiquani's Sanctum", 'Ligue os geradores e derrote o chefe.', { boss: 'Zicoatl, Guardião do Núcleo', next: 'G3_2_2' }],
  ['G3_2_2', 39, 'As Hidrovias de Matlan', 'The Matlan Waterways', 'Acione as alavancas e abra a passagem.', { next: 'G3_8' }],
  ['G3_7', 40, 'O Charco Azak', 'The Azak Bog', 'Derrote o chefe e leve a lança ao Servi.', { boss: 'Ignagduk, a Bruxa do Pântano', next: 'G3_8', optional: true }],
  ['G3_8', 40, 'A Cidade Submersa', 'The Drowned City', 'Ache o Ápice da Imundície. O Cofre Derretido também sai daqui.', { next: 'G3_11' }],
  ['G3_9', 41, 'O Cofre Derretido', 'The Molten Vault', 'Derrote o chefe e leve o item ao Oswald.', { boss: 'Mektul, o Mestre da Forja', next: 'G3_11', optional: true }],
  ['G3_11', 41, 'Ápice da Imundície', 'Apex of Filth', 'Pegue os cogumelos e derrote o chefe.', { boss: 'A Rainha da Imundície', next: 'G3_12' }],
  ['G3_12', 42, 'Templo de Kopec', 'Temple of Kopec', 'Suba o templo e derrote o chefe.', { boss: 'Ketzuli, Sumo Sacerdote do Sol', next: 'G3_14' }],
  ['G3_14', 43, 'Utzaal', 'Utzaal', 'Derrote o chefe e siga para Aggorat.', { boss: 'Víbora Napuatzi', next: 'G3_16' }],
  ['G3_16', 44, 'Aggorat', 'Aggorat', 'Leve o coração ao altar de sacrifício e siga.', { next: 'G3_17' }],
  ['G3_17', 45, 'As Câmaras Sombrias', 'The Black Chambers', 'Derrote o chefe do ato.', { boss: 'Doryani, o Taumaturgo Real', next: 'G4_town' }],

  ['G4_town', 46, 'Kingsmarch', 'Kingsmarch', 'Escolha uma ilha no navio. A ordem é livre, e cada ilha concluída sobe o nível das outras.', { next: 'G4_1_1', town: true }],
  ['G4_1_1', 46, 'Ilha da Família', 'Isle of Kin', 'Derrote o chefe e ache as galerias.', { boss: 'A Fera Cega', next: 'G4_1_2' }],
  ['G4_1_2', 47, 'Galerias Vulcânicas', 'Volcanic Warrens', 'Derrote o chefe da ilha.', { boss: 'Krutog, o Senhor da Família', next: 'G4_2_1' }],
  ['G4_2_1', 46, 'Baía Ancoreta', 'Kedge Bay', 'Ache o Fim da Jornada.', { next: 'G4_2_2' }],
  ['G4_2_2', 47, 'Fim da Jornada', "Journey's End", 'Derrote o chefe da ilha.', { boss: 'Capitão Hartlin', next: 'G4_3_1' }],
  ['G4_3_1', 46, 'Ilha Whakapanu', 'Whakapanu Island', 'Pegue a barbatana do tubarão e ache as cavernas.', { boss: 'O Grande Branco', next: 'G4_3_2' }],
  ['G4_3_2', 47, 'Cavernas Cantoras', 'Singing Caverns', 'Derrote o chefe da ilha.', { boss: 'Diamora, Canção da Morte', next: 'G4_5_1' }],
  ['G4_5_1', 46, 'Prisão Abandonada', 'Abandoned Prison', 'Use a estátua da Deusa da Justiça e ache o confinamento.', { next: 'G4_5_2' }],
  ['G4_5_2', 47, 'Confinamento Solitário', 'Solitary Confinement', 'Derrote o chefe da ilha.', { boss: 'O Prisioneiro', next: 'G4_7' }],
  ['G4_7', 46, 'Ilha dos Peneireiros', 'Shrike Island', 'Derrote o chefe da ilha.', { boss: 'Flagelo dos Céus', next: 'G4_4_1' }],
  ['G4_4_1', 46, 'Olho de Hinekora', 'Eye of Hinekora', 'Complete o teste da Navali e siga para o salão.', { next: 'G4_4_2' }],
  ['G4_4_2', 47, 'Salão dos Mortos', 'Halls of the Dead', 'Complete os testes dos ancestrais.', { boss: 'Yama, o Branco', next: 'G4_4_3' }],
  ['G4_4_3', 51, 'Provação dos Ancestrais', 'Trial of the Ancestors', 'Complete a provação.', { next: 'G4_8a' }],
  ['G4_8a', 52, 'Arastas', 'Arastas', 'Derrote o chefe e ache a escavação.', { boss: 'Torvian, a Mão do Salvador', next: 'G4_10' }],
  ['G4_10', 52, 'A Escavação', 'The Excavation', 'Derrote o chefe.', { boss: 'Benedictus, Arauto Primevo da Utopia', next: 'G4_11_1a' }],
  ['G4_11_1a', 53, 'Ngakanu', 'Ngakanu', 'Atravesse a vila até o Coração da Tribo.', { next: 'G4_11_2' }],
  ['G4_13', 53, 'Ponto dos Saqueadores', "Plunder's Point", 'Ilha lateral. Volte ao navio quando terminar.', { next: 'G4_11_2', optional: true }],
  ['G4_11_2', 53, 'Coração da Tribo', 'Heart of the Tribe', 'Derrote o chefe do ato.', { boss: 'Tavakai, o Caudilho', next: 'G5_1' }],

  ['G5_1', 54, 'Porto de Oriath', 'Oriath Harbour', 'Derrote o chefe e ache o refúgio.', { boss: 'Odyg, o Sargento da Guarda', next: 'G5_town' }],
  ['G5_town', 54, 'O Refúgio', 'The Hideaway', 'Prepare-se e siga para as favelas.', { next: 'G5_2', town: true }],
  ['G5_2', 54, 'Favelas de Teópolis', 'Slums of Theopolis', 'Derrote o chefe e ache as cisternas.', { boss: 'Ursea, a Matriarca dos Favelados', next: 'G5_3_1' }],
  ['G5_3_1', 55, 'As Cisternas', 'The Cisterns', 'Destrua os ninhos de baratas e derrote o chefe.', { boss: 'O Lorde das Pragas', next: 'G5_5' }],
  ['G5_5', 55, 'Esplanada dos Mecenas', 'Plaza of Patrons', 'Derrote o chefe. A Grande Arena sai daqui.', { boss: 'O Colosso Profano', next: 'G5_7' }],
  ['G5_6', 56, 'A Grande Arena', 'The Grand Arena', 'Derrote o chefe da arena.', { boss: 'Thrax, Ciclope de Trarthus', next: 'G5_7', optional: true }],
  ['G5_7', 56, 'Panteão Eterno', 'Eternal Pantheon', 'Derrote o chefe.', { boss: 'Phanos, Último Discípulo de Auria', next: 'G5_8_1' }],
  ['G5_8_1', 56, 'As Tumbas Santificadas', 'The Hallowed Tombs', 'Derrote o chefe. A Cripta Infestada sai daqui.', { boss: 'Caelus, Cavaleiro Infestado', next: 'G5_9' }],
  ['G5_8_2', 58, 'Cripta Infestada', 'Blighted Crypt', 'Derrote o chefe.', { boss: 'Coração da Praga', next: 'G5_9', optional: true }],
  ['G5_9', 57, 'Jardins de Cecilia', 'Gardens of Cecilia', 'Atravesse até as propriedades.', { boss: 'Espinhos Carnívoros', next: 'G5_10' }],
  ['G5_10', 57, 'Propriedades Caídas', 'Fallen Estates', 'Ache a propriedade do Sumo Templário.', { next: 'G5_11' }],
  ['G5_11', 58, 'Propriedade do Sumo Templário', 'Estate of the High Templar', 'Derrote o chefe e desça.', { boss: 'Siro, a Fera Torturada', next: 'G5_12' }],
  ['G5_12', 58, 'A Cripta Subterrânea', 'The Undercroft', 'Atravesse até o berço. O Antro dos Prazeres sai daqui.', { next: 'G5_13' }],
  ['G5_4', 59, 'Antro dos Prazeres', 'Den of Pleasure', 'Derrote o chefe.', { boss: 'Armando, o Artista', next: 'G5_13', optional: true }],
  ['G5_13', 59, 'Berço dos Nove', 'Cradle of the Nine', 'Derrote o chefe.', { boss: 'Paulius, Protetor dos Nove', next: 'G5_14' }],
  ['G5_14', 59, 'O Salão da Procissão', 'The Procession Hall', 'Atravesse o salão.', { next: 'G5_15' }],
  ['G5_15', 60, 'Esplanadas Nobres', 'Noble Terraces', 'Siga até a praça. Antes do chefe do ato, suba as resistências a raio e a fogo.', { next: 'G5_16' }],
  ['G5_16', 60, 'Praça do Salvador', 'Square of the Saviour', 'Derrote o chefe do ato. Priorize resistência a raio, depois a fogo.', { boss: 'Lumerius', next: 'G6_town' }],

  ['G6_town', 61, 'Tudo o que Resta', 'All That Remains', 'Siga para a extensão.', { next: 'G6_1', town: true }],
  ['G6_1', 61, 'Extensão Corrompida', 'Corrupted Expanse', 'Entre nos sonhos de Asala, Doryani e Tavakai em qualquer ordem.', { next: 'G6_2' }],
  ['G6_2', 61, 'Sonho de Asala', "Asala's Dream", 'Complete o sonho e volte à extensão.', { next: 'G6_3' }],
  ['G6_3', 61, 'Sonho de Doryani', "Doryani's Dream", 'Complete o sonho e volte à extensão.', { next: 'G6_4' }],
  ['G6_4', 61, 'Sonho de Tavakai', "Tavakai's Dream", 'Complete o sonho e volte à extensão.', { next: 'G6_5' }],
  ['G6_5', 63, 'Sonho de Oriana', "Oriana's Dream", 'Complete o sonho.', { next: 'G6_6_1' }],
  ['G6_6_1', 64, 'Domínio da Besta', 'Domain of the Beast', 'Atravesse até o nexo.', { next: 'G6_6_2' }],
  ['G6_6_2', 64, 'Nexus do Pesadelo', 'Nexus of Nightmare', 'Derrote a Besta. Antes dos mapas, leve fogo, frio e raio a 75%.', { boss: 'A Besta' }],
]

export const ZONES: PoeZone[] = ROWS.map(([id, level, pt, en, goal, extra]) => ({
  id,
  act: Number(id.charAt(1)),
  level,
  pt,
  en,
  goal,
  ...extra,
}))

const ORDER = new Map(ZONES.map((zone, index) => [zone.id, index]))

// O jogo usa mais de um código para a mesma zona.
const ALIAS: Record<string, string> = {
  G2_3a: 'G2_3',
  G2_3s: 'G2_3',
  G2_8a: 'G2_8',
  G3_10_Airlock: 'G3_10',
  G4_8b: 'G4_8a',
  G4_11_1b: 'G4_11_1a',
}

export const REWARDS: PoeReward[] = [
  { id: 'a1-beira', zoneId: 'G1_2', label: '+10% de resistência a frio', from: 'Beira da Matilha Podre', kind: 'resist' },
  { id: 'a1-crowbell', zoneId: 'G1_11', label: '2 pontos de conjunto de armas', from: 'O Sinorvo', kind: 'points', amount: 2 },
  { id: 'a1-mists', zoneId: 'G1_12', label: '+30 de espírito', from: 'O Rei nas Brumas', kind: 'spirit', amount: 30 },
  { id: 'a1-lute', zoneId: 'G1_13_1', label: '2 pontos de conjunto de armas', from: 'Alaúde da Una', kind: 'points', amount: 2 },
  { id: 'a1-renly', zoneId: 'G1_13_2', label: 'Bancada de desmanche', from: 'Ferramentas do Renly', kind: 'unlock' },
  { id: 'a1-candlemass', zoneId: 'G1_15', label: '+20 de vida máxima', from: 'Candelário, o Ritual Vivo', kind: 'life' },

  { id: 'a2-kabala', zoneId: 'G2_4_1', label: '2 pontos de conjunto de armas', from: 'Kabala, Rainha Constritora', kind: 'points', amount: 2 },
  { id: 'a2-relics', zoneId: 'G2_6', label: '+1 espaço de patuá e uma escolha', from: 'Relíquias no altar', kind: 'choice' },
  { id: 'a2-sekhemas', zoneId: 'G2_13', label: 'Ascendência', from: 'Provação das Sekhemas', kind: 'unlock' },
  { id: 'a2-letter', zoneId: 'G2_8', label: '2 pontos de conjunto de armas', from: 'Última Carta', kind: 'points', amount: 2 },
  { id: 'a2-garukhan', zoneId: 'G2_9_2', label: '+10% de resistência a raio', from: 'Santuário de Garukhan', kind: 'resist' },

  { id: 'a3-silverfist', zoneId: 'G3_3', label: '2 pontos de conjunto de armas', from: 'Punho de Prata Poderoso', kind: 'points', amount: 2 },
  { id: 'a3-venom', zoneId: 'G3_4', label: 'Escolha: atordoamento, males ou regeneração de mana', from: 'Veneno para o Servi', kind: 'choice' },
  { id: 'a3-chaos', zoneId: 'G3_10', label: 'Pontos de ascendência', from: 'Provação do Caos', kind: 'unlock' },
  { id: 'a3-blackjaw', zoneId: 'G3_6_1', label: '+10% de resistência a fogo', from: 'Bocarra Negra', kind: 'resist' },
  { id: 'a3-bog', zoneId: 'G3_7', label: '+30 de espírito', from: 'Ignagduk, a Bruxa do Pântano', kind: 'spirit', amount: 30 },
  { id: 'a3-vault', zoneId: 'G3_9', label: 'Bancada de reforja', from: 'Mektul, o Mestre da Forja', kind: 'unlock' },
  { id: 'a3-altar', zoneId: 'G3_16', label: '2 pontos de conjunto de armas', from: 'Altar de sacrifício', kind: 'points', amount: 2 },

  { id: 'a4-journey', zoneId: 'G4_2_2', label: '2 pontos de conjunto de armas', from: 'Capitão Hartlin', kind: 'points', amount: 2, disputed: true },
  { id: 'a4-shark', zoneId: 'G4_3_1', label: 'Escolha de defesa', from: 'Barbatana para a Kaimana', kind: 'choice' },
  { id: 'a4-justice', zoneId: 'G4_5_1', label: 'Frasco: 30% de recuperação de vida ou de mana', from: 'Deusa da Justiça', kind: 'choice' },
  { id: 'a4-navali', zoneId: 'G4_4_1', label: '5% de mana máximo', from: 'Teste da Navali', kind: 'mana' },
  { id: 'a4-yama', zoneId: 'G4_4_2', label: '2 pontos de conjunto de armas', from: 'Yama, o Branco', kind: 'points', amount: 2 },
  { id: 'a4-tattoos', zoneId: 'G4_4_2', label: 'Três tatuagens: resistência ou atributo', from: 'Testes dos ancestrais', kind: 'choice' },

  { id: 'a5-roach', zoneId: 'G5_3_1', label: '5% de vida máxima', from: 'Ninhos de baratas', kind: 'life' },
  { id: 'a5-arena', zoneId: 'G5_6', label: '2 pontos de conjunto de armas', from: 'Thrax, na Grande Arena', kind: 'points', amount: 2, disputed: true },
  { id: 'a5-crypt', zoneId: 'G5_8_2', label: '+40 de espírito', from: 'Coração da Praga', kind: 'spirit', amount: 40 },
  { id: 'a5-armando', zoneId: 'G5_4', label: '2 pontos de conjunto de armas', from: 'Armando, o Artista', kind: 'points', amount: 2 },

  { id: 'a6-oriana', zoneId: 'G6_5', label: '2 pontos de conjunto de armas', from: 'Sonho de Oriana', kind: 'points', amount: 2 },
  { id: 'a6-doryani', zoneId: 'G6_6_2', label: '2 pontos de conjunto de armas', from: 'Doryani, no Refúgio do Zigurate', kind: 'points', amount: 2, disputed: true },
]

export type ZoneView = {
  id: string
  act: number
  name: string
  level: number
  zone: PoeZone | null
  next: PoeZone | null
  town: boolean
  rewards: PoeReward[]
}

export function zoneById(id: string | null | undefined): PoeZone | null {
  if (!id) return null
  const at = ORDER.get(ALIAS[id] ?? id)
  return at === undefined ? null : ZONES[at]
}

/** O nível e o nome do registro do jogo valem mais que a tabela. */
export function viewZone(id: string | null, areaLevel = 0, sceneName: string | null = null): ZoneView | null {
  if (!id) return null
  const zone = zoneById(id)
  const town = Boolean(zone?.town) || /_town$|hideout|_ForestCamp$/i.test(id)
  return {
    id,
    act: zone?.act ?? 0,
    name: zone ? t(zone.pt) : (sceneName ?? t('Zona fora do guia')),
    level: town ? 0 : areaLevel || zone?.level || 0,
    zone,
    // A pessoa volta à cidade o tempo todo, então dali não dá para dizer qual é a próxima zona.
    next: !town && zone?.next ? zoneById(zone.next) : null,
    town,
    rewards: zone ? REWARDS.filter((reward) => reward.zoneId === zone.id) : [],
  }
}

export function actZones(act: number): PoeZone[] {
  return ZONES.filter((zone) => zone.act === act)
}

export function actRewards(act: number): PoeReward[] {
  return REWARDS.filter((reward) => zoneById(reward.zoneId)?.act === act)
}

export type RewardTotal = { done: number; sure: number; doubtful: number }

/** `sure` soma só o que as fontes confirmam. O resto fica em `doubtful`. */
export function rewardTotal(kind: 'spirit' | 'points', done: string[]): RewardTotal {
  const marked = new Set(done)
  const total: RewardTotal = { done: 0, sure: 0, doubtful: 0 }
  for (const reward of REWARDS) {
    if (reward.kind !== kind) continue
    const amount = reward.amount ?? 0
    if (marked.has(reward.id)) total.done += amount
    if (reward.disputed) total.doubtful += amount
    else total.sure += amount
  }
  return total
}

/** Pontos de armas que ainda faltam pegar no ato, contando todos os que o ato oferece. */
export function pointsLeftInAct(act: number, done: string[]): number {
  return actRewards(act).filter((reward) => reward.kind === 'points' && !done.includes(reward.id)).reduce((sum, reward) => sum + (reward.amount ?? 0), 0)
}

/** O que ficou para trás: recompensa confirmada, de zona anterior, ainda sem marcação. */
export function missedRewards(zoneId: string | null, done: string[]): PoeReward[] {
  const zone = zoneById(zoneId)
  if (!zone) return []
  const here = ORDER.get(zone.id) ?? 0
  const marked = new Set(done)
  return REWARDS.filter((reward) => {
    if (marked.has(reward.id) || reward.disputed) return false
    const from = zoneById(reward.zoneId)
    if (!from) return false
    // No ato 4 a ordem das ilhas é livre, então nada do próprio ato ficou "para trás".
    if (zone.act === 4 && from.act === 4) return false
    return (ORDER.get(from.id) ?? 0) < here
  })
}

export type LevelGap = { diff: number; tone: 'good' | 'warn' | 'bad'; text: string }

export function levelGap(player: number | null, area: number): LevelGap | null {
  if (!player || !area) return null
  const diff = player - area
  if (diff === 0) return { diff, tone: 'good', text: t('no nível da área') }
  const size = Math.abs(diff)
  const text =
    size === 1
      ? t(diff < 0 ? '1 nível abaixo da área' : '1 nível acima da área')
      : t(diff < 0 ? '{count} níveis abaixo da área' : '{count} níveis acima da área', { count: size })
  return { diff, tone: diff <= -3 ? 'bad' : diff < 0 ? 'warn' : 'good', text }
}
