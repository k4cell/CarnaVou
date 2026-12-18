/**
 * Os artigos do guia, na ordem da tela: o endereço (`/guia/<id>`), o título e a descrição. Fica
 * separado do texto dos artigos (artigos.ts), que pesa: o título e a descrição servem ao Descobrir, ao
 * cabeçalho da página e à prévia do link sem baixar o texto inteiro.
 */
export interface ResumoDoArtigo {
  /** O pedaço do endereço. Nunca muda: é o que o Google e os links já mandados guardam. */
  id: string;
  titulo: string;
  /** Aparece embaixo do título no Google, na prévia do link e na lista do guia. */
  descricao: string;
}

export const INDICE_DO_GUIA: readonly ResumoDoArtigo[] = [
  {
    id: 'carnaval-de-rua-de-sao-paulo',
    titulo: 'Como funciona o carnaval de rua de São Paulo',
    descricao:
      'As datas de 2027, quem autoriza os blocos, os horários que eles têm de cumprir e a diferença entre bloco de bairro e megabloco.',
  },
  {
    id: 'como-chegar-aos-blocos',
    titulo: 'Como chegar aos blocos: metrô, trem e a pé',
    descricao:
      'Por que o metrô e o trem são o melhor caminho, as estações perto dos grandes circuitos e como o transporte funcionou de madrugada.',
  },
  {
    id: 'o-que-levar-para-o-bloco',
    titulo: 'O que levar para o bloco (e o que deixar em casa)',
    descricao: 'O que pode e o que não pode entrar nos blocos oficiais, e o básico para passar o dia na rua.',
  },
  {
    id: 'seguranca-no-bloco',
    titulo: 'Segurança no bloco: celular, calor e crianças',
    descricao:
      'Como proteger o celular e o que fazer se ele sumir, como lidar com o sol e a bebida e como não se perder de quem está com você.',
  },
  {
    id: 'megablocos',
    titulo: 'Os megablocos e onde eles se concentram',
    descricao: 'O que é um megabloco, as ruas que a Prefeitura reservou para eles em 2027 e como foram os circuitos em 2026.',
  },
  {
    id: 'como-usar-o-carnavou',
    titulo: 'Como usar o CarnaVou',
    descricao:
      'O filtro de dias, a busca, os favoritos, o mapa que funciona sem internet e como instalar o app no celular.',
  },
];

export function acharResumo(id: string | undefined): ResumoDoArtigo | undefined {
  return INDICE_DO_GUIA.find((artigo) => artigo.id === id);
}
