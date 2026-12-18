import { FONTES } from '../fontes';
import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const COMO_CHEGAR_AOS_BLOCOS: ConteudoDoArtigo = {
  atualizadoEm: '17 de dezembro de 2026',
  partes: [
    paragrafo(
      'No dia de bloco, carro e corrida por aplicativo costumam ser a pior escolha. As ruas em volta dos grandes circuitos são fechadas para o trânsito, o que sobra fica parado e o preço das corridas sobe com a procura. O metrô e o trem chegam perto da maioria dos blocos grandes e não pegam trânsito, por isso são o caminho que as próprias empresas de transporte recomendam.',
    ),

    titulo('As estações perto dos grandes circuitos'),
    paragrafo(
      'Em 2026, a ViaQuatro e a ViaMobilidade, que operam as linhas 4-Amarela, 5-Lilás, 8-Diamante e 9-Esmeralda, indicaram estas estações para os blocos mais cheios:',
    ),
    lista(
      '[Parque Ibirapuera](/local/ibirapuera), na Av. Pedro Álvares Cabral: estação AACD-Servidor, da Linha 5-Lilás.',
      '[Rua da Consolação e Baixo Augusta](/local/consolacao): estações Paulista-Pernambucanas e Higienópolis-Mackenzie, da Linha 4-Amarela.',
      '[Rua Henrique Schaumann](/local/henrique-schaumann), em Pinheiros: estação Fradique Coutinho, da Linha 4-Amarela.',
      '**Blocos perto do Rio Pinheiros**, como o Vou de Táxi e o Burburinho: estações Pinheiros, Hebraica-Rebouças e Vila Olímpia, da Linha 9-Esmeralda.',
      '**Lapa**, para o Acadêmicos da Cerca Frango: estação Lapa, da Linha 8-Diamante.',
    ),
    paragrafo(
      'Os lugares dos blocos mudam de um ano para o outro. Antes de escolher a estação, confira onde o bloco sai: na página de cada bloco, o botão **Ver no mapa** mostra o ponto de saída e o trajeto. No mapa, o botão **Metrô** abre no Google Maps a rota de transporte público até lá, com metrô, trem e ônibus.',
    ),

    titulo('O metrô de madrugada'),
    paragrafo(
      'Em 2026, o Metrô e a CPTM funcionaram a noite inteira nas madrugadas do feriado, de sexta, 13, a segunda-feira, 16 de fevereiro. Mas não em todas as estações: em duas dessas madrugadas, só dava para entrar nas estações Portuguesa-Tietê e Palmeiras-Barra Funda, e as outras serviam apenas para descer e fazer baldeação. Na madrugada de sábado para domingo, todas as estações do Metrô ficaram abertas.',
    ),
    paragrafo(
      'As linhas 4, 5, 8 e 9 tiveram um esquema próprio: ficaram abertas 24 horas em cinco dias da festa, com entrada até a meia-noite. Como cada empresa tem o seu esquema e ele muda a cada ano, o seguro é conferir nos canais do Metrô, da CPTM, da ViaQuatro e da ViaMobilidade na semana do carnaval.',
    ),

    titulo('Dicas para não ficar na fila'),
    lista(
      '**Compre a passagem antes.** Em 2026, as concessionárias recomendaram comprar o bilhete por QR Code, pelo celular, para fugir da fila da bilheteria.',
      '**Desça uma estação antes ou depois.** A estação mais perto do bloco é a mais cheia na chegada e, principalmente, na saída, quando todo mundo vai embora junto. Andar dez ou quinze minutos até a estação seguinte pode poupar muito mais tempo de fila.',
      '**Combine um ponto de encontro** fora da multidão, como a saída de uma estação ou uma esquina conhecida. No meio do bloco o celular pode ficar sem sinal, e aí não adianta mandar a localização.',
      '**Na volta, ande antes de chamar o carro.** Pedir corrida do meio do bloco quase nunca dá certo: as ruas estão fechadas e o motorista não chega. Ande algumas quadras para longe do circuito antes de pedir.',
      '**Carregue o celular** antes de sair e leve uma bateria extra: o bilhete por QR Code, o mapa e o aplicativo de corrida dependem dele.',
    ),

    titulo('A pé'),
    paragrafo(
      'Em muitos bairros, os blocos ficam perto uns dos outros, e dá para ir de um a outro andando. No CarnaVou, o botão **Perto de mim**, no [Descobrir](/descobrir), põe os blocos de hoje do mais perto para o mais longe, com a distância e o tempo a pé. A conta do tempo considera o passo de quem está no meio da festa e que as ruas não vão em linha reta, mas na multidão sempre vale uma folga.',
    ),
    paragrafo(
      'O app só procura a sua localização quando você toca no botão, uma vez por toque, e ela não é guardada nem enviada para ninguém. Quem preferir não usar continua vendo todos os blocos e o mapa normalmente.',
    ),
  ],
  fontes: [FONTES.estacoes2026, FONTES.madrugada2026],
};
