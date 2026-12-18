import { FONTES } from '../fontes';
import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const CARNAVAL_DE_RUA_DE_SAO_PAULO: ConteudoDoArtigo = {
  atualizadoEm: '17 de dezembro de 2026',
  partes: [
    paragrafo(
      'O carnaval de rua de São Paulo virou uma das maiores festas do país. Em 2026, a programação oficial teve cerca de 630 blocos, e a Prefeitura calcula que 17,3 milhões de foliões passaram pelas ruas da cidade em fevereiro. Para 2027, 741 blocos já estavam inscritos no começo de outubro de 2026, quase 18% a mais do que na edição anterior.',
    ),
    paragrafo(
      'Com tanta coisa acontecendo ao mesmo tempo, ajuda entender como a festa é organizada: quando ela acontece, quem decide onde cada bloco sai e por que quase tudo acaba antes de escurecer.',
    ),

    titulo('As datas de 2027'),
    paragrafo(
      'A festa não cabe só nos dias de feriado. A Prefeitura divide a programação do carnaval de rua em três partes:',
    ),
    lista(
      '**Pré-carnaval:** sábado, 30, e domingo, 31 de janeiro.',
      '**Carnaval:** de sábado, 6, a terça-feira, 9 de fevereiro.',
      '**Pós-carnaval:** sábado, 13, e domingo, 14 de fevereiro.',
    ),
    paragrafo(
      'Os fins de semana de pré e de pós-carnaval não são uma festa menor. Em 2026, o bloco da Ivete Sangalo, que reuniu 1,2 milhão de pessoas no entorno do Parque Ibirapuera segundo a Polícia Militar, saiu no sábado de pré-carnaval, uma semana antes do feriado. Por isso vale olhar a programação inteira, e não só os quatro dias de carnaval.',
    ),

    titulo('Quem organiza'),
    paragrafo(
      'Os blocos não saem quando querem. Cada um se inscreve na Prefeitura, que analisa os pedidos junto com a SPTuris, a empresa de turismo e eventos da cidade, e decide o dia, o horário e o trajeto de cada desfile. Para 2027, as inscrições foram em setembro de 2026, em duas etapas: primeiro os blocos que desfilaram em 2026 e, depois, os grupos novos. O bloco faz uma inscrição para cada dia em que quer sair.',
    ),
    paragrafo(
      'Depois da análise, a relação dos blocos aprovados é publicada no Diário Oficial da Cidade, com o dia, os horários e o itinerário de cada um. Essa é a fonte do CarnaVou: em 2026, foi a Portaria Conjunta SPTuris/SMC nº 1, de 22 de janeiro, com cerca de 630 blocos.',
    ),

    titulo('Os horários que os blocos têm de cumprir'),
    paragrafo(
      'As regras da Prefeitura para 2027 limitam cada desfile a cinco horas: uma hora de concentração, três de desfile e uma de dispersão. O som e o desfile têm de acabar até as 18h, a dispersão até as 19h, e as ruas são liberadas para os carros até as 20h.',
    ),
    paragrafo(
      'Na prática, o carnaval de rua de São Paulo é uma festa de dia. Quem quer continuar depois das 18h vai para os bares e para as festas fechadas. No CarnaVou, a aba [After](/after) mostra alguns bares e pontos de encontro para depois do bloco.',
    ),

    titulo('Concentração, desfile e dispersão'),
    paragrafo(
      'Na lista oficial, cada bloco tem três momentos. A **concentração** é quando o bloco começa a se juntar no ponto de saída: a bateria afina, o trio liga o som e o público chega. É esse o horário que o CarnaVou mostra como o começo do bloco. O **desfile** é quando ele sai andando pelo trajeto, e a **dispersão** é o fim, quando a música para e o público vai embora.',
    ),
    paragrafo(
      'Chegar na concentração costuma ser o melhor jeito de achar o bloco: depois que ele sai, o público se espalha pelo trajeto. O trajeto de cada bloco está na página dele no CarnaVou e no [mapa](/mapa).',
    ),

    titulo('Bloco de bairro e megabloco'),
    paragrafo(
      'Megabloco é o nome que a imprensa e a Prefeitura dão aos blocos gigantes, com trio elétrico, artista famoso e centenas de milhares de pessoas. Eles se concentram em ruas largas, reservadas para isso, como a Avenida Pedro Álvares Cabral, no Ibirapuera, e a Rua da Consolação. As ruas de 2027 e como foram os circuitos em 2026 estão no artigo [Os megablocos e onde eles se concentram](/guia/megablocos).',
    ),
    paragrafo(
      'A maioria dos blocos, porém, é de bairro: sai de uma praça ou de uma rua menor, com bateria ou banda, e reúne a vizinhança e quem gosta daquele som. Cada um tem o seu repertório, a sua fantasia e a sua turma, e é ali que dá para pular sem ser empurrado.',
    ),

    titulo('Quais blocos aparecem no CarnaVou'),
    paragrafo(
      'O CarnaVou não mostra todos os blocos da lista oficial, para a tela caber no celular e ser útil no meio da multidão. Entram os blocos com atração divulgada, todos os que saem dos circuitos dos megablocos e, nas Zonas Leste e Norte, os que as notícias apontam como destaque da região. A ordem é pela fama dos artistas, e os megablocos vêm sempre entre os primeiros.',
    ),
    paragrafo(
      'O CarnaVou é independente e não tem vínculo com a Prefeitura nem com os blocos. Horários e trajetos podem mudar perto da festa: quando a Prefeitura avisa uma mudança ou um cancelamento, o app corrige o bloco sozinho, e o que foi cancelado aparece à parte, em "Cancelados".',
    ),
  ],
  fontes: [
    FONTES.inscricoes2027,
    FONTES.inscritos2027,
    FONTES.ivete2026,
    { nome: 'Diário Oficial da Cidade de São Paulo: Portaria Conjunta SPTuris/SMC nº 1, de 22/01/2026', endereco: 'https://diariooficial.prefeitura.sp.gov.br/' },
  ],
};
