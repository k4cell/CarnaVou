import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const COMO_USAR_O_CARNAVOU: ConteudoDoArtigo = {
  atualizadoEm: '21 de dezembro de 2026',
  partes: [
    paragrafo(
      'O CarnaVou foi feito para ser usado na rua, no meio do bloco, com uma mão só e a internet ruim. Ele responde a três perguntas: o que está rolando agora, o que vem depois e como chegar lá. Não tem cadastro, não pede senha e não mostra nada que não seja de bloco. Este artigo mostra onde fica cada coisa.',
    ),

    titulo('A aba Blocos: o que está rolando'),
    paragrafo(
      'A primeira tela, a aba [Blocos](/), mostra os blocos por ordem de horário. Em cima, o filtro **Hoje / Amanhã / Geral** escolhe o dia: Hoje mostra o que está rolando e o que ainda vai começar, Amanhã ajuda a planejar o dia seguinte e Geral mostra todos os dias que faltam. O filtro é o mesmo em todo o app: o que você escolhe aqui vale também no Descobrir, no mapa e nas páginas dos lugares.',
    ),
    lista(
      'O bloco que já começou ganha o aviso **Rolando agora**, em vermelho, com uma bolinha que pisca.',
      'Os blocos do mesmo dia que saem do mesmo ponto ficam no mesmo cartão, um embaixo do outro. Assim, quem está num bloco vê que o próximo é ali mesmo.',
      'A busca aceita erro de digitação e entende o dia: "ivete", "amanhã" ou "sábado" funcionam. Ela mostra também os blocos que já passaram, para você achar aquele que perdeu.',
      'O botão de lugar filtra por bairro ou por zona inteira da cidade, e cada zona tem a sua cor.',
      'A estrela de cada bloco guarda o bloco nos seus favoritos. O botão da estrela, ao lado da busca, mostra só os favoritos.',
    ),

    titulo('O Descobrir: para quem ainda não decidiu'),
    paragrafo(
      'O [Descobrir](/descobrir) é a vitrine. Ali ficam o destaque do momento, os mais famosos, o que está rolando e começando, os blocos LGBTQIA+ e todos os bairros, separados por zona. O botão **Perto de mim** põe os blocos de hoje do mais perto para o mais longe, com a distância e o tempo a pé. Tocando num bairro, você vê os dias de festa e os principais artistas de lá; tocando num bloco, a página dele.',
    ),

    titulo('A Programação: monte a sua e mande no grupo'),
    paragrafo(
      'A aba [Programação](/programacao) tem a lista dos blocos em alta, do pré ao pós, num jeito curto, como a que se manda no grupo: o nome, o dia e o lugar. Toque no **+** de um bloco para pôr na sua programação; em **Todos**, dá para buscar qualquer bloco. A barra embaixo mostra quantos você já escolheu. Tocando nela, você dá um nome, salva e manda no WhatsApp. Quem abre o link vê a mesma programação e pode guardar e mudar. As que você salva ficam em **Minhas**, só no seu celular.',
    ),

    titulo('A página do bloco'),
    paragrafo(
      'Cada bloco tem a sua página, com o itinerário oficial, as estações de metrô e trem mais perto da concentração (com a linha e o tempo a pé), o dia, o horário do começo, do desfile e do fim e as atrações divulgadas, com o botão do Instagram de cada artista. De lá, **Ver no mapa** mostra o ponto de saída, e os botões de compartilhar e **Mandar no WhatsApp** mandam o bloco para o grupo com o dia, o horário e o lugar.',
    ),

    titulo('O mapa'),
    paragrafo(
      'O [mapa](/mapa) mostra onde cada bloco se concentra, com o número de blocos de cada ponto. Os pontos se juntam quando o mapa está longe e se separam quando você aproxima. Ao tocar num ponto, aparece o cartão com os blocos dali e três caminhos: **Ir a pé** e **Metrô**, que abrem a rota no Google Maps, e **Uber**. O botão **Onde estou** mostra a sua posição no mapa.',
    ),
    paragrafo(
      'O mapa é do próprio CarnaVou, feito com os dados do OpenStreetMap. Por isso, a parte da cidade que você já abriu continua aparecendo quando a internet some.',
    ),

    titulo('O After: depois do bloco'),
    paragrafo(
      'Como os blocos terminam até as 18h, a aba [After](/after) mostra bares e pontos de encontro para continuar a festa, e os blocos da noite, quando tem. Cada lugar tem o botão "Onde é?", que abre o mapa com o caminho até ele.',
    ),

    titulo('Sem internet'),
    paragrafo(
      'No meio da multidão, a internet do celular costuma parar. O CarnaVou continua abrindo com o que você já viu: as listas, as páginas dos blocos e os pedaços do mapa que você abriu. Quando não tem sinal, aparece o aviso **Sem internet**; quando tem sinal, mas os dados não passam, aparece **Internet fraca**. Dica: abra o mapa da região do bloco em casa, com Wi-Fi, antes de sair.',
    ),
    paragrafo(
      'Quando a Prefeitura muda o horário de um bloco ou cancela um desfile, o CarnaVou corrige o bloco assim que você volta a ter internet. O bloco cancelado sai das listas e aparece à parte, em "Cancelados".',
    ),

    titulo('Instalar no celular'),
    paragrafo(
      'O CarnaVou funciona direto no navegador, mas instalado ele abre mais rápido, em tela cheia, com um ícone na tela de início, e se atualiza sozinho. No Android, o próprio app mostra o convite para instalar, ou use o menu do navegador e toque em **Instalar app**. No iPhone, abra o site no Safari, toque no botão de compartilhar e depois em **Adicionar à Tela de Início**.',
    ),

    titulo('Sua privacidade'),
    paragrafo(
      'O CarnaVou não pede cadastro e só conta as visitas, sem cookies e sem identificar você. Os favoritos ficam só no seu celular. A sua localização só é lida quando você toca em **Onde estou** ou em **Perto de mim**, uma vez por toque, e nunca é guardada nem enviada. Os detalhes estão na página de [Privacidade](/privacidade).',
    ),
  ],
  fontes: [],
};
