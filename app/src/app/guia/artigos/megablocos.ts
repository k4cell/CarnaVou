import { FONTES } from '../fontes';
import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const MEGABLOCOS: ConteudoDoArtigo = {
  atualizadoEm: '21 de dezembro de 2026',
  partes: [
    paragrafo(
      'Megabloco é o nome que a imprensa e a Prefeitura dão aos blocos gigantes de São Paulo: trio elétrico, artista famoso e um público que enche avenidas inteiras. Um dos maiores de 2026 foi o da Ivete Sangalo, no sábado de pré-carnaval, que reuniu 1,2 milhão de pessoas no entorno do Parque Ibirapuera, segundo a estimativa da Polícia Militar.',
    ),
    paragrafo(
      'Por causa do tamanho, os megablocos não saem de qualquer rua. A Prefeitura separa algumas vias largas para a concentração deles, monta ali a estrutura de banheiros, postos médicos e segurança, e a CET fecha as ruas em volta.',
    ),

    titulo('As ruas dos megablocos em 2027'),
    paragrafo('Para 2027, a Prefeitura definiu estas vias para a concentração dos megablocos:'),
    lista(
      'Avenida Pedro Álvares Cabral, no Ibirapuera;',
      'Rua da Consolação;',
      'Rua Augusta;',
      'Praça da República, no Centro;',
      'Avenida Brigadeiro Faria Lima;',
      'Henrique Schaumann, em Pinheiros;',
      'Rua dos Pinheiros;',
      'Avenida Paulo VI, no Sumaré;',
      'Avenida Marquês de São Vicente, na Barra Funda;',
      'Hélio Pellegrino;',
      'Avenida Cecília Lottenberg e Avenida Arquiteto Carlos Bratke, na região da Rua Laguna, em Santo Amaro.',
    ),
    paragrafo(
      'Quem sai em qual rua, e em que dia, está na lista oficial dos blocos, publicada no Diário Oficial em 26 de novembro de 2026. No CarnaVou, os megablocos aparecem entre os primeiros das listas, e a página de cada um mostra o horário, as ruas e as atrações divulgadas.',
    ),

    titulo('Quem sai em cada circuito em 2027'),
    lista(
      '[Parque Ibirapuera](/local/ibirapuera), na Avenida Pedro Álvares Cabral: o circuito dos grandes trios. No pré-carnaval, Quem Pede, Pede, com Ivete Sangalo, Bicho Maluco Beleza, com Alceu Valença, e Monobloco. No carnaval, Agrada Gregos, Bloco da Pocah, Bloco da Pabllo e Galo da Madrugada. No pós, BaianaSystem e Bloco Beats, com Pedro Sampaio.',
      '[Rua Laguna](/local/laguna), em Santo Amaro: Bloco da Ana Castela, no sábado de carnaval, Bloco do Ne-Yo e Timbalada, na segunda, e Carlinhos Brown, na terça.',
      '[Avenida Hélio Pellegrino](/local/helio-pellegrino): Banda Eva, no domingo de pré-carnaval.',
      '[Av. Marquês de São Vicente](/local/marques-de-sao-vicente), na Barra Funda: Bloco da Lexa, no domingo de pré-carnaval, Bloco Emo, no sábado, e Bloco do Dilsinho, na terça de carnaval.',
      '[Rua da Consolação e Baixo Augusta](/local/consolacao): Acadêmicos do Baixo Augusta, no domingo de pré-carnaval, e Pipoca da Rainha, com Daniela Mercury, no domingo de pós.',
      '[Av. Ipiranga, São João e República](/local/ipiranga-sao-joao): o circuito do Centro, com dezenas de blocos. Tarado Ni Você e MinhoQueens, no sábado de carnaval, Explode Coração, no domingo, e Bloco da Iza, na terça.',
      '[Avenida Faria Lima](/local/faria-lima): Bloco do Abrava, com Tiago Abravanel, no pré-carnaval, e É o Tchan e Saulo, no pós.',
      '[Avenida Paulo VI](/local/paulo-vi), no Sumaré: Ritaleena, com músicas de Rita Lee, no pré-carnaval, e Claudia Leitte, no sábado de carnaval.',
      '[Rua Henrique Schaumann](/local/henrique-schaumann), em Pinheiros: Bloco Casa Comigo, no sábado de pré-carnaval.',
      '[Avenida Paulista](/local/paulista): um megashow de graça, no sábado de pré-carnaval.',
    ),

    titulo('Dicas para megabloco'),
    lista(
      '**Chegue cedo.** O megabloco enche bem antes de o artista subir no trio e, quando a área lota, fica difícil chegar perto. Chegar na hora marcada pode ser tarde demais.',
      '**Escolha o seu lugar.** Perto do trio é onde se ouve melhor, mas é também onde mais se aperta. Na beirada e no fim do bloco dá para curtir com espaço para respirar.',
      '**Vá de metrô ou trem** e desça uma estação antes ou depois da mais próxima, que lota na chegada e na saída. As estações perto de cada circuito estão no artigo [Como chegar aos blocos](/guia/como-chegar-aos-blocos).',
      '**Não leve o que não pode entrar.** Quando tem revista na entrada, vidro, caixa térmica e guarda-chuva ficam para trás. A lista está em [O que levar para o bloco](/guia/o-que-levar-para-o-bloco).',
      '**Combine onde se encontrar** antes de entrar: no meio da multidão o celular costuma ficar sem sinal.',
      '**Saia pela lateral, não atrás do trio.** Quando o bloco acaba, todo mundo vai embora junto pela mesma rua. Sair pelas ruas de lado, antes do fim, evita o pior do aperto.',
    ),
  ],
  fontes: [FONTES.ivete2026, FONTES.inscricoes2027, FONTES.inscritos2027, FONTES.principais2027],
};
