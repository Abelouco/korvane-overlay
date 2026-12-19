export type PoeDanger = { zoneId: string; boss: string; threat: string; avoid: string; source: string }

export const DANGER_TITLE = 'Cuidado, possibilidade de IK adiante!'

export const DANGERS: PoeDanger[] = [
  {
    zoneId: 'G1_13_2',
    boss: 'O Carrasco',
    threat: 'Pancadas carregadas em área (Supercharged Slam e a queda de guilhotina) com 350% a mais de dano de ataque. Não podem ser bloqueadas nem aparadas.',
    avoid: 'Saia da área marcada antes do golpe cair e fique longe dos tremores que vêm depois. Escudo e aparar não salvam.',
    source: 'https://poe2db.tw/us/The_Executioner',
  },
  {
    zoneId: 'G1_15',
    boss: 'Conde Geonor',
    threat: 'O golpe Lacerate Slam causa 300% a mais de dano de ataque em área e não pode ser bloqueado. A estocada épica também não pode ser bloqueada nem aparada.',
    avoid: 'Não confie no escudo: role para fora da área. As investidas dele podem ser evitadas com a rolagem.',
    source: 'https://poe2db.tw/us/Count_Geonor',
  },
  {
    zoneId: 'G2_7',
    boss: 'Zalmarath, o Colosso',
    threat: 'Corte e arrasto de adaga e projéteis de empurrão em sequência.',
    avoid: 'Fique fora da linha do corte e não se deixe empurrar contra a parede.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G2_4_1',
    boss: 'Kabala, Rainha Constritora',
    threat: 'Fecha as saídas com ossos e explode a arena.',
    avoid: 'Saia pela abertura antes da explosão.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G2_3',
    boss: 'Jamanra, o Rei Renascido',
    threat: 'Feixe elétrico, tempestade e corte de espada.',
    avoid: 'Saia do feixe e da tempestade; leve resistência a raio.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G3_3',
    boss: 'Punho de Prata Poderoso',
    threat: 'Ataque com pilar e pancada física.',
    avoid: 'Role para longe quando ele erguer o pilar.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G3_6_1',
    boss: 'Bocarra Negra, o Remanescente',
    threat: 'Pancada física que mata num golpe.',
    avoid: 'Não fique na frente na pancada carregada; role para o lado.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G3_11',
    boss: 'A Rainha da Imundície',
    threat: 'Pancada física pesada.',
    avoid: 'Afaste-se da área marcada antes do impacto.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G4_10',
    boss: 'Benedictus, Arauto Primevo da Utopia',
    threat: 'Labirinto e feixe de laser.',
    avoid: 'Ache a saída do labirinto e nunca cruze o feixe.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G4_7',
    boss: 'Flagelo dos Céus',
    threat: 'Chuva de projéteis que acerta várias vezes.',
    avoid: 'Continue andando para fora da chuva.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G4_11_2',
    boss: 'Tavakai, o Caudilho',
    threat: 'Espinhos vermelhos explosivos matam se mais de dois acertarem.',
    avoid: 'Destrua ou fuja dos espinhos vermelhos antes de explodirem.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G4_5_2',
    boss: 'O Prisioneiro',
    threat: 'Projéteis de sangue matam se acertarem por mais de 1,5 s.',
    avoid: 'Não fique parado dentro da rajada de sangue.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G4_2_1',
    boss: 'Navio explosivo (Baía Ancoreta)',
    threat: 'O navio explode ao abrir o baú.',
    avoid: 'Abra o baú e afaste-se na hora.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G2_13',
    boss: 'Zarokh, o Temporal (andar 4)',
    threat: 'Abaixo de cerca de 60% de vida, ele para o tempo. Morte instantânea se você não pegar as ampulhetas.',
    avoid: 'Pegue as ampulhetas assim que o tempo parar.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G2_13',
    boss: 'Cristais da Morte',
    threat: 'Morte súbita.',
    avoid: 'Não pise nem fique perto deles.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G2_13',
    boss: 'Urn Walkers',
    threat: 'Insetos com acertos rápidos que derretem a Honra.',
    avoid: 'Mate-os de longe ou evite o grupo.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G3_10',
    boss: 'O Mestre da Provação',
    threat: 'Para o tempo e acumula ataques que acertam todos juntos quando o movimento volta.',
    avoid: 'Durante a pausa, saia das áreas marcadas antes de o tempo voltar.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G3_10',
    boss: 'Chefes abutre e ave grande',
    threat: 'Tornado e chuva de sangue rastreadora que atordoa.',
    avoid: 'Fuja do tornado e continue em movimento na chuva.',
    source: 'lista da comunidade',
  },
  {
    zoneId: 'G6_6_2',
    boss: 'A Besta',
    threat: 'Na última fase, explosões de pilares, raio do coração e quedas do céu causam milhares de pontos de dano em área (raio, fogo e físico).',
    avoid: 'Role para evitar as quedas do céu e as explosões de energia. Leve fogo e raio a 75% e mantenha vida alta antes de entrar.',
    source: 'https://poe2db.tw/us/The_Beast',
  },
]

export function dangersAt(zoneId: string | null): PoeDanger[] {
  return DANGERS.filter((danger) => danger.zoneId === zoneId)
}
