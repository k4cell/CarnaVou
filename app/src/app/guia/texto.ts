/**
 * O texto dos artigos do guia: um pouco de marcação dentro das frases, só o que o guia usa.
 * - `**palavras**` fica em negrito;
 * - `[texto](/local/ibirapuera)` é um link para uma tela do app;
 * - `[texto](https://…)` é um link para fora, que abre em outra aba.
 */

/** Um título de parte, um parágrafo ou uma lista. */
export type Parte =
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'lista'; itens: string[] };

/** De onde veio o que o artigo diz: aparece no fim dele, com o link. */
export interface Fonte {
  nome: string;
  endereco: string;
}

export interface ConteudoDoArtigo {
  /** "17 de dezembro de 2026". */
  atualizadoEm: string;
  partes: Parte[];
  fontes: Fonte[];
}

// Atalhos para escrever os artigos sem repetir o `tipo` a cada linha.
export const titulo = (texto: string): Parte => ({ tipo: 'titulo', texto });
export const paragrafo = (texto: string): Parte => ({ tipo: 'paragrafo', texto });
export const lista = (...itens: string[]): Parte => ({ tipo: 'lista', itens });

/** Um pedaço de uma frase: texto solto, negrito ou link. */
export interface Pedaco {
  texto: string;
  negrito?: boolean;
  /** Para onde o link leva. */
  endereco?: string;
  /** Verdadeiro quando o link é para uma tela do próprio app. */
  interno?: boolean;
}

const MARCAS = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Corta a frase nos pedaços de texto, negrito e link, na ordem em que aparecem. */
export function pedacosDoTexto(texto: string): Pedaco[] {
  const pedacos: Pedaco[] = [];
  let desde = 0;
  for (const marca of texto.matchAll(MARCAS)) {
    if (marca.index > desde) {
      pedacos.push({ texto: texto.slice(desde, marca.index) });
    }
    if (marca[1] !== undefined) {
      pedacos.push({ texto: marca[1], negrito: true });
    } else {
      const endereco = marca[3];
      pedacos.push({ texto: marca[2], endereco, interno: endereco.startsWith('/') });
    }
    desde = marca.index + marca[0].length;
  }
  if (desde < texto.length) {
    pedacos.push({ texto: texto.slice(desde) });
  }
  return pedacos;
}

/** Todos os textos de um artigo (parágrafos e itens de lista), para conferir os links e contar palavras. */
export function textosDoArtigo(conteudo: ConteudoDoArtigo): string[] {
  return conteudo.partes.flatMap((parte) => (parte.tipo === 'lista' ? parte.itens : [parte.texto]));
}
