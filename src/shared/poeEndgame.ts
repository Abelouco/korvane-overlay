export type SpectreCard = {
  name: string;
  monster: string;
  where: string;
  damage: string;
  skills: string[];
  why: string;
  tags: string[];
};

export type RefEntry = {
  name: string;
  kind: 'gema' | 'mod' | 'mapa';
  text: string;
  tags: string[];
  danger?: 'alto' | 'medio';
};

export const ENDGAME_SOURCES = [
  { label: 'poe2wiki.net', url: 'https://www.poe2wiki.net' },
  { label: 'poe2db.tw', url: 'https://poe2db.tw' },
];

export const ENDGAME_DATA_DATE = '2026-12';

// Referências adicionais para variantes e locais de captura.
// https://poe2spectrewiki.com/top-spectres/
// https://poe2spectrewiki.com/all-spectres-cost-type-and-locations/
// https://www.pathofexile2guide.com/spectres/
//
// As habilidades são descritas pelo comportamento observado.
// Monstros com o mesmo nome podem apresentar habilidades diferentes.

export const SPECTRES: SpectreCard[] = [
  {
    name: 'Spectre: Vaal Guard',
    monster: 'Vaal Guard (variante com granadas)',
    where: 'Utzaal, no Ato 3. Procure os guardas que lançam granadas antes de usar Bind Spectre.',
    damage: 'Físico e fogo',
    skills: [
      'Lançamento de granadas explosivas',
      'Explosões com dano em área',
    ],
    why: 'As explosões atingem grupos de inimigos e podem se sobrepor em combates contra alvos grandes. É uma opção popular para limpar mapas com lacaios à distância.',
    tags: [
      'vaal',
      'guarda',
      'grenade',
      'granada',
      'bomber',
      'fogo',
      'fire',
      'físico',
      'área',
      'aoe',
      'distância',
      'ranged',
      'clear',
      'utzaal',
      'infernalist',
    ],
  },
  {
    name: 'Spectre: Plague Harvester',
    monster: 'Plague Harvester',
    where: 'The Dreadnought e The Dreadnought’s Wake, no Ato 2. Também pode aparecer em Mawdun Quarry.',
    damage: 'Físico',
    skills: [
      'Ataques rápidos corpo a corpo',
      'Roubo de vida com dano físico de ataques (Life Leech)',
    ],
    why: 'Combina ataques rápidos com recuperação própria de vida. Ganha eficiência contra grupos quando a build oferece dano em área para os golpes dos lacaios (Melee Splash).',
    tags: [
      'plague',
      'harvester',
      'besta',
      'beast',
      'físico',
      'physical',
      'melee',
      'corpo a corpo',
      'leech',
      'roubo de vida',
      'splash',
      'boss',
      'dreadnought',
      'infernalist',
    ],
  },
  {
    name: 'Spectre: Chaos Zealot',
    monster: 'Chaos Zealot (variante com Spark)',
    where: 'Trial of Chaos, acessado pelo Temple of Chaos no Ato 3. A variante desejada pode não aparecer em todas as tentativas.',
    damage: 'Raio',
    skills: [
      'Conjuração de Spark',
      'Projéteis elétricos à distância',
    ],
    why: 'É uma opção para builds de lacaios focadas em raio e dano contra chefes. Confirme a variante que conjura projéteis elétricos, pois outros Chaos Zealots usam armas corpo a corpo.',
    tags: [
      'chaos zealot',
      'spark',
      'faísca',
      'raio',
      'lightning',
      'spell',
      'magia',
      'caster',
      'projétil',
      'projectile',
      'boss',
      'chefe',
      'trial of chaos',
      'distância',
    ],
  },
  {
    name: 'Spectre: Cultist Archer',
    monster: 'Cultist Archer',
    where: 'Freythorn, no Ato 1.',
    damage: 'Físico e caos, com dano de caos ao longo do tempo',
    skills: [
      'Disparos de arco à distância',
      'Ataques com dano de caos',
      'Dano de caos ao longo do tempo',
    ],
    why: 'Oferece cobertura à distância e dano persistente. É uma alternativa para builds que investem em dano de caos dos lacaios e querem manter pressão enquanto se reposicionam.',
    tags: [
      'cultist',
      'archer',
      'arqueiro',
      'arco',
      'bow',
      'caos',
      'chaos',
      'físico',
      'physical',
      'dot',
      'dano ao longo do tempo',
      'ranged',
      'distância',
      'freythorn',
    ],
  },
  {
    name: 'Spectre: Gelid Zealot',
    monster: 'Gelid Zealot (variante com Eye of Winter)',
    where: 'Utzaal, no Ato 3. Procure a variante que conjura Eye of Winter.',
    damage: 'Gelo',
    skills: [
      'Conjuração de Eye of Winter',
      'Dispersão de projéteis de gelo',
    ],
    why: 'Os projéteis espalhados ajudam a atingir vários inimigos. Combina com builds de lacaios que aproveitam dano de gelo e os efeitos de resfriamento e congelamento.',
    tags: [
      'gelid',
      'zealot',
      'eye of winter',
      'gelo',
      'frio',
      'cold',
      'freeze',
      'congelamento',
      'chill',
      'resfriamento',
      'caster',
      'magia',
      'projétil',
      'utzaal',
    ],
  },
  {
    name: 'Spectre: Frost Wraith',
    monster: 'Frost Wraith',
    where: 'Cemetery of the Eternals, no Ato 1.',
    damage: 'Gelo',
    skills: [
      'Magias de gelo à distância',
      'Acertos com dano de gelo',
    ],
    why: 'É uma opção de conjurador para exércitos de lacaios de gelo. Seus acertos podem contribuir para o controle de grupos por meio de Chill e Freeze.',
    tags: [
      'frost',
      'wraith',
      'morto-vivo',
      'undead',
      'gelo',
      'cold',
      'freeze',
      'chill',
      'controle',
      'magia',
      'spell',
      'caster',
      'distância',
      'cemetery of the eternals',
    ],
  },
  {
    name: 'Spectre: Ravenous Brute',
    monster: 'Ravenous Brute',
    where: 'Encontros de Coalesced Corruption em mapas do Atlas.',
    damage: 'Físico',
    skills: [
      'Ataques físicos corpo a corpo',
      'Golpes de curta distância',
    ],
    why: 'Atua na linha de frente e concentra seus ataques em inimigos próximos. É uma opção para builds que aumentam o dano físico e a velocidade de ataque dos lacaios.',
    tags: [
      'ravenous',
      'brute',
      'demônio',
      'demon',
      'físico',
      'physical',
      'melee',
      'corpo a corpo',
      'ataque',
      'attack',
      'atlas',
      'corrupção',
      'coalesced corruption',
    ],
  },
  {
    name: 'Spectre: Gargantuan Wasp',
    monster: 'Gargantuan Wasp',
    where: 'Ashen Forest e Arastas, no Ato 4.',
    damage: 'Físico',
    skills: [
      'Ataques físicos de curta distância',
      'Golpes corpo a corpo contra inimigos próximos',
    ],
    why: 'É uma alternativa para composições de lacaios atacantes. Aproveita bônus de dano físico e velocidade de ataque aplicáveis aos lacaios.',
    tags: [
      'gargantuan',
      'wasp',
      'vespa',
      'besta',
      'beast',
      'físico',
      'physical',
      'melee',
      'corpo a corpo',
      'attack',
      'ashen forest',
      'arastas',
    ],
  },
  {
    name: 'Spectre: Vile Vulture',
    monster: 'Vile Vulture',
    where: 'Deshar e Spires of Deshar, no Ato 2.',
    damage: 'Físico',
    skills: [
      'Ataques físicos corpo a corpo',
      'Golpes contra alvos próximos',
    ],
    why: 'É uma opção de atacante físico para builds de Spectres corpo a corpo. Pode compartilhar os mesmos bônus ofensivos de outros lacaios que usam ataques físicos.',
    tags: [
      'vile',
      'vulture',
      'abutre',
      'besta',
      'beast',
      'físico',
      'physical',
      'melee',
      'corpo a corpo',
      'ataque',
      'deshar',
      'spires of deshar',
    ],
  },
  {
    name: 'Spectre: Pale Angel',
    monster: 'Pale Angel',
    where: 'Encontros de Coalesced Corruption no endgame. A disponibilidade pode depender da progressão no Atlas.',
    damage: 'Raio',
    skills: [
      'Magias de raio à distância',
      'Acertos com dano elétrico',
    ],
    why: 'Oferece dano elemental à distância para builds de lacaios conjuradores. Seus acertos de raio podem contribuir para aplicar Shock aos inimigos.',
    tags: [
      'pale',
      'angel',
      'anjo',
      'demônio',
      'demon',
      'raio',
      'lightning',
      'shock',
      'choque',
      'spell',
      'magia',
      'caster',
      'distância',
      'atlas',
      'coalesced corruption',
    ],
  },
];

// Referências das gemas e dos modificadores de Waystones.
// https://poe2db.tw/us/Support_Gems
// https://poe2db.tw/us/Waystones
//
// Os nomes das gemas usam o primeiro grau quando há vários graus.
// Os valores variáveis dos modificadores de mapa são omitidos.
// O perigo é uma avaliação qualitativa e depende da build.

export const REFERENCE: RefEntry[] = [
  // Gemas de suporte
  {
    name: 'Rapid Attacks I',
    kind: 'gema',
    text: 'Aumenta a velocidade de ataque da habilidade suportada. Útil para executar ataques com mais frequência. Não aumenta a velocidade de conjuração de magias.',
    tags: [
      'ataque',
      'attack',
      'velocidade de ataque',
      'attack speed',
      'martial tempo',
      'dps',
    ],
  },
  {
    name: 'Magnified Area I',
    kind: 'gema',
    text: 'Amplia a área de efeito da habilidade suportada. Ajuda a atingir grupos maiores e a cobrir mais espaço com efeitos de área.',
    tags: [
      'área',
      'aoe',
      'area of effect',
      'alcance',
      'magnified effect',
      'clear',
    ],
  },
  {
    name: 'Pierce I',
    kind: 'gema',
    text: 'Permite que projéteis da habilidade suportada atravessem inimigos e continuem sua trajetória. É útil contra grupos de monstros alinhados.',
    tags: [
      'projétil',
      'projectile',
      'perfurar',
      'perfuração',
      'atravessar',
      'arco',
      'clear',
    ],
  },
  {
    name: 'Heightened Accuracy I',
    kind: 'gema',
    text: 'Concede precisão (Accuracy) aos ataques suportados. Ajuda quando os ataques erram por causa da evasão dos inimigos.',
    tags: [
      'precisão',
      'accuracy',
      'ataque',
      'attack',
      'evasão',
      'evasion',
      'chance de acerto',
    ],
  },
  {
    name: 'Efficiency I',
    kind: 'gema',
    text: 'Reduz o custo de uso da habilidade suportada. Ajuda a sustentar habilidades usadas repetidamente. Não pode suportar habilidades que reservam Espírito (Spirit).',
    tags: [
      'eficiência',
      'mana',
      'custo',
      'cost',
      'sustentação',
      'spirit',
      'espírito',
    ],
  },
  {
    name: 'Life Leech I',
    kind: 'gema',
    text: 'Faz o dano físico dos ataques suportados gerar roubo de vida (Life Leech). A parcela de dano convertida para outro tipo deixa de ser física para esse efeito.',
    tags: [
      'roubo de vida',
      'leech',
      'vida',
      'life',
      'físico',
      'physical',
      'ataque',
      'recuperação',
    ],
  },
  {
    name: 'Prolonged Duration I',
    kind: 'gema',
    text: 'Aumenta a duração dos efeitos temporários da habilidade suportada. Pode ajudar a manter efeitos ativos por mais tempo entre usos.',
    tags: [
      'duração',
      'duration',
      'tempo',
      'persistência',
      'buff',
      'efeito',
    ],
  },
  {
    name: 'Compressed Duration I',
    kind: 'gema',
    text: 'Reduz a duração dos efeitos da habilidade suportada. Pode antecipar efeitos que acontecem ao fim de uma duração, mas também encurta efeitos que você gostaria de manter ativos.',
    tags: [
      'duração',
      'duration',
      'tempo',
      'redução',
      'expiração',
      'detonação',
    ],
  },
  {
    name: 'Shock Conduction I',
    kind: 'gema',
    text: 'Quando um acerto da habilidade suportada aplica choque (Shock), há uma chance de também aplicar choque a inimigos próximos. Ajuda a espalhar o efeito em grupos.',
    tags: [
      'choque',
      'shock',
      'raio',
      'lightning',
      'propagação',
      'ailment',
      'área',
    ],
  },
  {
    name: 'Ignite I',
    kind: 'gema',
    text: 'Aumenta a chance de incendiar (Ignite) com os acertos da habilidade suportada e faz os incêndios infligidos causarem seu dano mais rapidamente.',
    tags: [
      'incêndio',
      'incendiar',
      'ignite',
      'fogo',
      'fire',
      'queimadura',
      'dot',
      'ailment',
    ],
  },
  {
    name: 'Searing Flame I',
    kind: 'gema',
    text: 'Aumenta o dano dos incêndios (Ignites) causados pela habilidade suportada em troca de menos dano nos acertos. Favorece builds focadas no dano persistente do incêndio.',
    tags: [
      'fogo',
      'fire',
      'ignite',
      'incêndio',
      'queimadura',
      'dot',
      'hit',
      'acerto',
    ],
  },
  {
    name: 'Cold Attunement',
    kind: 'gema',
    text: 'Concede dano adicional de gelo à habilidade suportada, com penalidade ao dano de fogo e de raio. Combina com habilidades que concentram seu dano em gelo.',
    tags: [
      'gelo',
      'cold',
      'frio',
      'elemental',
      'dano adicional',
      'attunement',
      'freeze',
    ],
  },

  // Modificadores de itens e mecânicas
  {
    name: 'Penetração de resistência (Penetration)',
    kind: 'mod',
    text: 'O acerto considera uma resistência menor do inimigo ao calcular o dano do tipo correspondente. Em PoE 2, a penetração normalmente não reduz a resistência efetiva abaixo de zero. Não se aplica diretamente ao dano ao longo do tempo.',
    tags: [
      'penetração',
      'penetration',
      'pen',
      'resistência',
      'resistance',
      'elemental',
      'hit',
      'acerto',
    ],
  },
  {
    name: 'Conversão de dano (Damage Conversion)',
    kind: 'mod',
    text: 'Transforma parte do dano de um tipo em outro. Em PoE 2, os modificadores de dano são aplicados após a conversão e consideram o tipo resultante. Uma parcela física convertida em fogo passa a receber os bônus aplicáveis ao dano de fogo.',
    tags: [
      'conversão',
      'conversion',
      'convert',
      'físico',
      'physical',
      'elemental',
      'fogo',
      'gelo',
      'raio',
    ],
  },
  {
    name: 'Dano extra (Gain as Extra Damage)',
    kind: 'mod',
    text: 'Acrescenta dano de outro tipo com base no dano de origem indicado. A parcela original é preservada. Confira quais tipos de dano servem de base para o modificador.',
    tags: [
      'extra',
      'gain',
      'gain as extra',
      'dano adicional',
      'conversão',
      'físico',
      'elemental',
      'caos',
    ],
  },
  {
    name: 'Dano aumentado e mais dano (Increased e More)',
    kind: 'mod',
    text: 'Os bônus aplicáveis de Increased são somados entre si, junto às reduções de Reduced. Modificadores distintos de More e Less normalmente multiplicam o resultado. O ganho real depende dos demais bônus da build.',
    tags: [
      'increased',
      'more',
      'reduced',
      'less',
      'aumentado',
      'multiplicador',
      'aditivo',
      'multiplicativo',
      'dps',
    ],
  },
  {
    name: 'Modificadores locais e globais (Local e Global)',
    kind: 'mod',
    text: 'Um modificador local altera os atributos do próprio equipamento. Por exemplo, dano físico local em uma arma modifica o dano exibido nela. Um modificador global afeta os atributos ou habilidades que atendem às condições do texto.',
    tags: [
      'local',
      'global',
      'arma',
      'weapon',
      'item',
      'equipamento',
      'dano físico',
      'armadura',
    ],
  },
  {
    name: 'Exposição (Exposure)',
    kind: 'mod',
    text: 'Aplica ao inimigo uma redução de resistência ao elemento indicado. Exposições do mesmo elemento normalmente não se acumulam entre si, prevalecendo a mais forte. Pode beneficiar outras fontes de dano daquele elemento.',
    tags: [
      'exposição',
      'exposure',
      'resistência',
      'resistance',
      'elemental',
      'debuff',
      'fogo',
      'gelo',
      'raio',
    ],
  },
  {
    name: 'Limiar de afecções (Ailment Threshold)',
    kind: 'mod',
    text: 'É uma referência usada para determinar a dificuldade de aplicar determinadas afecções. Um limiar maior torna mais difícil provocar efeitos como choque (Shock) e congelamento (Freeze) com os mesmos acertos.',
    tags: [
      'limiar',
      'threshold',
      'ailment',
      'afecção',
      'choque',
      'shock',
      'freeze',
      'congelamento',
      'ignite',
    ],
  },
  {
    name: 'Dano de lacaios (Minion Damage)',
    kind: 'mod',
    text: 'Lacaios usam seus próprios atributos ofensivos. Bônus pessoais de dano do personagem normalmente não são transferidos para eles. Procure modificadores que mencionem lacaios (Minions) ou efeitos que também afetem aliados.',
    tags: [
      'lacaio',
      'lacaios',
      'minion',
      'minions',
      'spectre',
      'bind spectre',
      'infernalist',
      'necromancer',
      'aliados',
      'allies',
    ],
  },

  // Modificadores perigosos de mapas e Waystones
  {
    name: 'Resistências máximas reduzidas',
    kind: 'mapa',
    text: 'Maximum Player Resistances. Reduz o limite máximo das resistências do jogador. Mesmo com resistências excedentes nos equipamentos, você pode sofrer muito mais dano. Evite combinar com modificadores de dano elemental elevado.',
    tags: [
      'maximum player resistances',
      'maximum resistances',
      'max res',
      'resistência máxima',
      'resistências',
      'elemental',
      'defesa',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Menor recuperação de vida e escudo de energia',
    kind: 'mapa',
    text: 'Players have less Recovery Rate of Life and Energy Shield. Reduz a velocidade de recuperação de vida e escudo de energia. É especialmente perigoso em combates prolongados e para builds que dependem de recuperação contínua.',
    tags: [
      'recovery',
      'recovery rate',
      'less recovery',
      'reduced recovery',
      'recuperação',
      'vida',
      'life',
      'energy shield',
      'escudo de energia',
      'es',
      'regeneração',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Menor ganho de cargas de frascos',
    kind: 'mapa',
    text: 'Players gain reduced Flask Charges. Os frascos recuperam menos cargas. Você pode ficar sem recursos de emergência durante encontros longos, principalmente se depender dos frascos para recuperar vida ou mana.',
    tags: [
      'flask',
      'flask charges',
      'cargas',
      'frascos',
      'poção',
      'vida',
      'mana',
      'sustentação',
      'waystone',
    ],
    danger: 'medio',
  },
  {
    name: 'Menor velocidade de recuperação de recarga',
    kind: 'mapa',
    text: 'Players have less Cooldown Recovery Rate. Habilidades com tempo de recarga demoram mais para ficar disponíveis. Pode comprometer habilidades defensivas, de mobilidade e rotações que dependem de recargas curtas.',
    tags: [
      'cooldown',
      'cooldown recovery rate',
      'cdr',
      'recarga',
      'mobilidade',
      'defesa',
      'habilidade',
      'waystone',
    ],
    danger: 'medio',
  },
  {
    name: 'Monstros com área de efeito aumentada',
    kind: 'mapa',
    text: 'Monsters have increased Area of Effect. Explosões e ataques em área dos inimigos cobrem mais espaço. Movimentos que normalmente seriam suficientes para escapar podem deixar você dentro da área atingida.',
    tags: [
      'increased area of effect',
      'area of effect',
      'aoe',
      'área',
      'explosão',
      'esquiva',
      'boss',
      'chefe',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Monstros raros com modificador adicional',
    kind: 'mapa',
    text: 'Rare Monsters have additional Modifiers. Os raros recebem um modificador extra e podem combinar efeitos ofensivos e defensivos perigosos. Observe os modificadores de cada raro antes de se aproximar.',
    tags: [
      'rare monsters',
      'additional modifiers',
      'rare',
      'raro',
      'raros',
      'modificador adicional',
      'elite',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Monstros com limiar de afecções aumentado',
    kind: 'mapa',
    text: 'Monsters have increased Ailment Threshold. Fica mais difícil aplicar determinadas afecções aos monstros. Builds que dependem de congelamento para sobreviver ou de choque para amplificar o dano podem perder eficiência.',
    tags: [
      'ailment threshold',
      'ailments',
      'limiar',
      'afecções',
      'freeze',
      'congelamento',
      'shock',
      'choque',
      'controle',
      'waystone',
    ],
    danger: 'medio',
  },
  {
    name: 'Resistências elementais dos monstros aumentadas',
    kind: 'mapa',
    text: 'Monster Elemental Resistances. Os inimigos resistem melhor a fogo, gelo e raio. Builds elementais sem penetração ou redução de resistências podem levar mais tempo para eliminar grupos e chefes.',
    tags: [
      'monster elemental resistances',
      'resistência',
      'elemental',
      'fogo',
      'gelo',
      'raio',
      'penetração',
      'exposure',
      'waystone',
    ],
    danger: 'medio',
  },
  {
    name: 'Maldição periódica de Vulnerabilidade Elemental',
    kind: 'mapa',
    text: 'Players are periodically Cursed with Elemental Weakness. A maldição reduz suas resistências elementais. É perigosa para personagens que atingem o limite de resistência sem margem excedente.',
    tags: [
      'elemental weakness',
      'curse',
      'cursed',
      'maldição',
      'resistências',
      'elemental',
      'fogo',
      'gelo',
      'raio',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Maldição periódica de Correntes Temporais',
    kind: 'mapa',
    text: 'Players are periodically Cursed with Temporal Chains. A maldição desacelera suas ações e pode dificultar o reposicionamento. Tome cuidado com ataques telegrafados e grupos rápidos.',
    tags: [
      'temporal chains',
      'curse',
      'cursed',
      'maldição',
      'lentidão',
      'slow',
      'velocidade',
      'mobilidade',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Áreas de chão eletrificado',
    kind: 'mapa',
    text: 'Area has patches of Shocked Ground. Permanecer sobre o chão eletrificado aplica choque (Shock), aumentando o dano recebido. Evite enfrentar raros e chefes sobre essas áreas.',
    tags: [
      'shocked ground',
      'shock',
      'choque',
      'chão eletrificado',
      'raio',
      'lightning',
      'dano recebido',
      'terreno',
      'waystone',
    ],
    danger: 'alto',
  },
  {
    name: 'Áreas de chão em chamas',
    kind: 'mapa',
    text: 'Area has patches of Ignited Ground. O terreno causa dano de fogo ao longo do tempo enquanto você permanece sobre ele. Pode dificultar a recuperação e interromper a recarga do escudo de energia.',
    tags: [
      'ignited ground',
      'chão em chamas',
      'terreno',
      'fogo',
      'fire',
      'ignite',
      'dot',
      'dano ao longo do tempo',
      'energy shield',
      'waystone',
    ],
    danger: 'medio',
  },
];

function normalizeEndgame(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchEndgame<
  T extends { name: string; tags: string[] },
>(list: T[], query: string): T[] {
  const normalizedQuery = normalizeEndgame(query);

  if (!normalizedQuery) {
    return list.slice();
  }

  const terms = normalizedQuery.split(' ');

  return list.filter((entry) => {
    const fields: string[] = [entry.name, ...entry.tags];

    if ('text' in entry && typeof entry.text === 'string') {
      fields.push(entry.text);
    }

    if ('monster' in entry && typeof entry.monster === 'string') {
      fields.push(entry.monster);
    }

    const searchable = normalizeEndgame(fields.join(' '));

    return terms.every((term) => searchable.includes(term));
  });
}