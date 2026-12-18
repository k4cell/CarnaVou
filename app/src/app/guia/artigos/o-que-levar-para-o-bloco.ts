import { FONTES } from '../fontes';
import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const O_QUE_LEVAR_PARA_O_BLOCO: ConteudoDoArtigo = {
  atualizadoEm: '17 de dezembro de 2026',
  partes: [
    paragrafo(
      'Bloco é festa de horas em pé, no sol, no meio de muita gente. Quanto menos coisa você levar, melhor: fica mais leve para pular, sobra menos para perder e passa mais rápido pela revista, quando tem. Mas algumas coisas fazem falta, e outras nem entram.',
    ),

    titulo('O que não pode entrar'),
    paragrafo(
      'Em 2026, a SPTuris, que organiza o carnaval de rua com a Prefeitura, divulgou a lista do que não entra nos blocos oficiais da cidade:',
    ),
    lista(
      'objetos cortantes ou pontiagudos;',
      'arma de fogo ou arma branca;',
      'fogos de artifício;',
      'objetos de vidro, como garrafas e copos;',
      'sprays;',
      'capacete;',
      'caixa de som;',
      'bastão de selfie;',
      'skate, bicicleta e parecidos;',
      'guarda-chuva;',
      'cooler, caixa térmica ou isopor.',
    ),
    paragrafo(
      'A proibição do cooler e da caixa térmica foi a mais criticada pelo público, porque obriga quem quer beber a comprar dos ambulantes. A lista é definida a cada ano: confira a de 2027 nos canais da SPTuris e da Prefeitura na semana da festa.',
    ),

    titulo('O que pode'),
    paragrafo('A mesma lista de 2026 deixava entrar:'),
    lista(
      'latas abertas, para consumo de quem está com elas;',
      'garrafa de água;',
      'remédios de uso pessoal;',
      'capa de chuva;',
      'copo de plástico, de borracha ou de metal;',
      'cadeira de rodas, órteses e parecidos;',
      'carrinho de bebê.',
    ),

    titulo('O básico para passar o dia'),
    lista(
      '**Documento com foto.** Leve um só e deixe o resto da carteira em casa.',
      '**Pouco dinheiro e um cartão.** Dinheiro trocado ajuda quando o sinal some e o ambulante não consegue passar o cartão nem receber o Pix.',
      '**Água.** Garrafa de plástico pode entrar. Encha antes de sair e beba água entre uma cerveja e outra.',
      '**Protetor solar, boné ou chapéu.** O carnaval de São Paulo é de dia, em pleno verão, e muitos blocos passam horas parados no sol.',
      '**Sapato fechado e confortável.** Você vai andar muito e alguém vai pisar no seu pé. No aperto, chinelo escapa e não volta.',
      '**Capa de chuva.** Chuva de verão é comum e guarda-chuva não entra.',
      '**Bateria extra para o celular.** O celular é o seu mapa, o seu bilhete do metrô e o jeito de achar os amigos.',
      '**Pochete ou doleira por dentro da roupa** para o celular, o documento e o cartão. Bolso de trás é o lugar mais fácil de perder tudo.',
    ),

    titulo('A fantasia'),
    paragrafo(
      'Fantasia boa para bloco é a que aguenta calor, suor e aperto. Tecidos leves, nada que pese na cabeça e nenhum acessório de vidro ou pontiagudo, que pode machucar você e quem está perto. Se for usar purpurina, prefira a que se desfaz sozinha, a biodegradável: a comum vai parar nos bueiros e nos rios. E pense no caminho de volta: a fantasia que é linda às 10h da manhã pode virar um peso às 6h da tarde.',
    ),

    titulo('O banheiro'),
    paragrafo(
      'Foi uma das maiores queixas de 2026: em vários blocos houve fila e faltaram banheiros químicos, e alguns blocos chegaram a alugar banheiros por conta própria. Use o banheiro antes de sair de casa, procure um bar ou restaurante perto da concentração antes de o bloco encher e não deixe para a última hora: a fila pode levar mais tempo do que você imagina.',
    ),

    titulo('Antes de sair de casa'),
    lista(
      'Confira no CarnaVou se o bloco continua no mesmo dia, hora e lugar. Quando a Prefeitura muda ou cancela um bloco, o app mostra a mudança.',
      'Toque na estrela dos blocos que você quer ver: eles ficam guardados no seu celular, no botão de favoritos da aba Blocos.',
      'Abra o mapa do bloco com internet: o que você já viu continua funcionando quando o sinal some.',
      'Combine com os amigos um ponto de encontro e um horário para o caso de alguém se perder.',
    ),
  ],
  fontes: [FONTES.proibidos2026, FONTES.banheiros2026],
};
