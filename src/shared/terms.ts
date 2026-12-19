export const TERMS_VERSION = '2026-12-17-1'

export type TermSection = {
  title: string
  paragraphs: string[]
}

export const TERMS: TermSection[] = [
  {
    title: 'O que é o Korvane Overlay',
    paragraphs: [
      'O Korvane Overlay é um companheiro de jogos para PC. No Teamfight Tactics ele sugere composições e itens do meta. No Path of Exile 2 ele acompanha a campanha pelo registro que o próprio jogo escreve, compara o item que você copiar e lê a tela quando você aperta uma tecla. É uma ferramenta de estudo e acompanhamento, no mesmo tipo de uso de um guia aberto ao lado do jogo.',
      'Ao aceitar, você confirma que leu estas condições e que vai usar o programa só dessa forma.',
    ],
  },
  {
    title: 'O que o programa faz',
    paragraphs: [
      'Reconhece, em silêncio, quando um jogo compatível está aberto, olhando só o processo. Hoje os jogos são Teamfight Tactics e Path of Exile 2. Outros jogos podem entrar depois, cada um com o próprio guia.',
      'No Teamfight Tactics, quando a partida começa, o overlay abre sozinho e mostra composições fortes do meta atual e os itens mais usados nelas. A lista acompanha os campeões e componentes que você marcar, e pode tentar reconhecer campeões da loja a partir da sua própria tela.',
      'No Path of Exile 2, o programa lê o arquivo Client.txt, o registro que o próprio jogo grava na pasta de instalação. Dele saem a zona em que você entrou, o nível da área, o nome, a classe e o nível do personagem, as mortes e os pontos de passiva que você gastou ou desfez. O arquivo também contém o bate-papo. O programa passa por essas linhas para achar as que interessam, mas não guarda nem envia nenhuma conversa. Com isso, uma faixa mostra o objetivo da zona e as recompensas permanentes, e a aba Passivas soma os seus pontos. No Endgame, você cola o código do Path of Building de uma das builds mais usadas da sua classe e a árvore mostra o caminho completo dela; o código é aberto neste computador e não é enviado a lugar nenhum. Você escolhe se ela aparece ao entrar na zona, sempre ou só quando chamar o painel.',
      'No Path of Exile 2, o programa não captura a tela do jogo, não aperta teclas nem clica por você. A única tecla é Ctrl+Shift+K, que abre ou fecha o painel.',
      'Se você quiser, o programa também lê os arquivos .build da pasta do planejador do Path of Exile 2 e mostra o que aquela build pede no seu nível. Ele não altera esses arquivos.',
      'As estatísticas de meta do Teamfight Tactics vêm de fontes públicas, hoje o agregador de partidas do MetaTFT, com os nomes oficiais do set via Data Dragon. OP.GG, Mobalytics e TFT Academy ficam como referência para você conferir.',
    ],
  },
  {
    title: 'O que o programa não faz',
    paragraphs: [
      'O Overlay não é trapaça e não oferece vantagem oculta. Ele não lê a memória do jogo, não injeta código, não modifica o cliente, não automatiza cliques, não joga por você e não revela informação escondida.',
      'Isso inclui banco inimigo, orbes, itens ainda não revelados, tabuleiro de quem você não está vendo e qualquer dado que a partida não mostre na sua tela. As sugestões de Teamfight Tactics usam só o meta público e o que você já comprou ou marcou.',
      'No Path of Exile 2 o programa não entra na conta da Grinding Gear Games, não lê senha e não lê a memória do cliente. O programa não lê a área de transferência e não vê item que você não tenha aberto na tela A lista de builds mais usadas por classe é montada a cada versão do programa a partir de sites públicos (Maxroll, pathofexile2guide.com e o ranking do poe.ninja publicado por eles), com as fontes e a data à vista. Ela mostra uso, não qualidade.',
      'Nada aqui garante vitória, elo ou uma colocação. A decisão de comprar, posicionar e vender é sempre sua.',
    ],
  },
  {
    title: 'Tela e dados',
    paragraphs: [
      'O reconhecimento do jogo olha apenas se o processo do jogo compatível está aberto. No Path of Exile 2 isso é a janela intitulada Path of Exile 2, ou o processo PathOfExile.exe, PathOfExileSteam.exe ou PathOfExileEGS.exe cuja pasta é Path of Exile 2, para não confundir com o Path of Exile 1. O programa não lê a conta do Riot Client nem a conta da Grinding Gear Games, não lê senha, não copia sessão e não usa chave de API da Riot.',
      'A leitura de tela do Teamfight Tactics, quando ligada, olha a janela do jogo para comparar ícones públicos de campeões. A do Path of Exile 2 só acontece quando você aperta a tecla e olha a janela do jogo uma vez. Para a leitura, a captura passa por um arquivo temporário, apagado logo em seguida. Nenhuma captura fica guardada nem é enviada a ninguém. Você pode marcar o tabuleiro do Teamfight Tactics manualmente.',
      'No Path of Exile 2, as recompensas marcadas, as peças salvas e a habilidade escolhida ficam neste computador, separadas por personagem. O nome do personagem não sai daqui. Pela internet o programa só baixa dados públicos: gemas do RePoE e do poe2db, a árvore do Path of Building, com os ícones do poe2db, e o nome da liga atual pela consulta pública de economia do poe.ninja. O ranking é a própria página oficial em pathofexile2.com, aberta dentro do programa numa sessão separada, que recarrega uma vez por dia enquanto estiver aberta. Como num navegador, esses sites veem a visita e podem guardar cookies.',
    ],
  },
  {
    title: 'Riot Games',
    paragraphs: [
      'Korvane não é afiliada, associada, endossada ou patrocinada pela Riot Games. Teamfight Tactics, League of Legends, Riot Games e os nomes de campeões e itens são marcas da Riot Games, Inc.',
      'O uso do jogo continua sujeito aos Termos de Serviço e às políticas da Riot. Você é responsável por usá-las de forma permitida. Se a Riot restringir um tipo de programa, pare de usar a parte afetada.',
    ],
  },
  {
    title: 'Grinding Gear Games',
    paragraphs: [
      'This product isn\'t affiliated with or endorsed by Grinding Gear Games in any way.',
      'Korvane não é afiliada, associada, endossada ou patrocinada pela Grinding Gear Games. Path of Exile, Path of Exile 2 e Grinding Gear Games são marcas da Grinding Gear Games.',
      'O uso do jogo continua sujeito aos Termos de Serviço e às políticas da Grinding Gear Games. Você é responsável por usá-las de forma permitida. Se a Grinding Gear Games restringir um tipo de programa, pare de usar a parte afetada.',
    ],
  },
  {
    title: 'Limites',
    paragraphs: [
      'O meta muda a cada patch. Números de colocação, taxa e itens podem atrasar alguns minutos e diferir entre sites. Receitas que a Korvane não conseguiu confirmar aparecem só com o nome do item, sem combinação inventada.',
      'No Path of Exile 2, a ordem das zonas e as recompensas seguem um guia público e podem ficar desatualizadas depois de um patch. As que divergem entre guias aparecem como “a confirmar”. Os preços vêm do poe.ninja e podem atrasar até uma hora. Os dados de spectres e de mods de mapa são offline e podem ficar velhos depois de um patch. A lista de builds por classe é conferida na data mostrada e pode ficar velha até a próxima versão do programa.',
      'O programa é fornecido como está, sem garantia de disponibilidade, precisão ou resultado. A Korvane pode alterar estas condições; se a versão mudar, o aceite será pedido de novo.',
    ],
  },
]
