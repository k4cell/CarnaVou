import { FONTES } from '../fontes';
import { ConteudoDoArtigo, lista, paragrafo, titulo } from '../texto';

export const MEGABLOCOS: ConteudoDoArtigo = {
  atualizadoEm: '17 de dezembro de 2026',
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
      'Qual megabloco sai em qual rua, e em que dia, só se sabe com a lista oficial dos blocos aprovados, publicada no Diário Oficial. Quando ela sai, os megablocos aparecem no CarnaVou entre os primeiros das listas, e a página de cada um mostra o horário, o trajeto e as atrações divulgadas.',
    ),

    titulo('Como foram os circuitos em 2026'),
    lista(
      '[Parque Ibirapuera](/local/ibirapuera), na Avenida Pedro Álvares Cabral: o circuito dos grandes trios. Teve Ivete Sangalo no pré-carnaval, Gloria Groove e Lauana Prado no sábado de carnaval e Michel Teló e Pocah no domingo.',
      '[Rua da Consolação e Baixo Augusta](/local/consolacao): no domingo de pré-carnaval, o Bloco Skol, com Calvin Harris, e o Acadêmicos do Baixo Augusta saíram no mesmo dia. No pós-carnaval, foi a vez da Pipoca da Rainha, de Daniela Mercury.',
      '[Avenida Faria Lima](/local/faria-lima): o Bloco do Abrava, de Tiago Abravanel, e blocos com Di Ferrero e Supla.',
      '[Av. Ipiranga, São João e República](/local/ipiranga-sao-joao): o circuito do Centro, com dezenas de blocos ao longo do carnaval.',
      '[Rua Henrique Schaumann](/local/henrique-schaumann) e [Pinheiros](/local/pinheiros): o Bloco Casa Comigo, o Sargento Pimenta, com músicas dos Beatles, e a Confraria do Pasmado.',
      '[Avenida Paulo VI](/local/paulo-vi): o Bloco Ritaleena, com músicas de Rita Lee, e o Megabloco Emo.',
      '[Santo Amaro](/local/santo-amaro): o Bloco Modo Surto, com Luísa Sonza, Pocah e Gretchen.',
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
  fontes: [FONTES.ivete2026, FONTES.inscricoes2027, FONTES.ibirapuera2026, FONTES.megablocos2026],
};
