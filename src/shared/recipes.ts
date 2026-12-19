export const COMPONENT_ORDER = [
  'bfsword',
  'recurvebow',
  'needlesslylargerod',
  'tearofthegoddess',
  'chainvest',
  'negatroncloak',
  'giantsbelt',
  'sparringgloves',
] as const

export const COMPONENT_SHORT: Record<string, string> = {
  bfsword: 'Espada',
  recurvebow: 'Arco',
  needlesslylargerod: 'Bastão',
  tearofthegoddess: 'Lágrima',
  chainvest: 'Cota',
  negatroncloak: 'Capa',
  giantsbelt: 'Cinto',
  sparringgloves: 'Luvas',
}

/**
 * Combinações conferidas no Community Dragon (composição dos itens)
 * e alinhadas aos nomes do Data Dragon pt_BR do set atual.
 * Itens sem entrada aqui são mostrados pelo nome, sem receita inventada.
 */
export const RECIPES: Record<string, [string, string]> = {
  adaptivehelm: ['negatroncloak', 'tearofthegoddess'],
  archangelsstaff: ['needlesslylargerod', 'tearofthegoddess'],
  bloodthirster: ['bfsword', 'negatroncloak'],
  bluebuff: ['tearofthegoddess', 'tearofthegoddess'],
  bramblevest: ['chainvest', 'chainvest'],
  crownguard: ['needlesslylargerod', 'chainvest'],
  deathblade: ['bfsword', 'bfsword'],
  dragonsclaw: ['negatroncloak', 'negatroncloak'],
  edgeofnight: ['bfsword', 'chainvest'],
  gargoylestoneplate: ['chainvest', 'negatroncloak'],
  giantslayer: ['bfsword', 'recurvebow'],
  guinsoosrageblade: ['recurvebow', 'needlesslylargerod'],
  handofjustice: ['tearofthegoddess', 'sparringgloves'],
  hextechgunblade: ['bfsword', 'needlesslylargerod'],
  infinityedge: ['bfsword', 'sparringgloves'],
  ionicspark: ['needlesslylargerod', 'negatroncloak'],
  jeweledgauntlet: ['needlesslylargerod', 'sparringgloves'],
  krakensfury: ['negatroncloak', 'recurvebow'],
  lastwhisper: ['recurvebow', 'sparringgloves'],
  morellonomicon: ['needlesslylargerod', 'giantsbelt'],
  quicksilver: ['sparringgloves', 'negatroncloak'],
  rabadonsdeathcap: ['needlesslylargerod', 'needlesslylargerod'],
  spearofshojin: ['bfsword', 'tearofthegoddess'],
  spiritvisage: ['tearofthegoddess', 'giantsbelt'],
  steadfastheart: ['chainvest', 'sparringgloves'],
  steraksgage: ['bfsword', 'giantsbelt'],
  sunfirecape: ['chainvest', 'giantsbelt'],
  thiefsgloves: ['sparringgloves', 'sparringgloves'],
  titansresolve: ['chainvest', 'recurvebow'],
  voidstaff: ['recurvebow', 'tearofthegoddess'],
  warmogsarmor: ['giantsbelt', 'giantsbelt'],
}
