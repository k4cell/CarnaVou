import { ESTACOES, ESTACOES_DO_BLOCO } from './estacoes-dos-blocos';

/** Uma estação de metrô, trem ou monotrilho perto de onde o bloco se concentra. */
export interface EstacaoPerto {
  /** "Faria Lima-PagBank" */
  nome: string;
  /** ["Linha 4-Amarela"] */
  linhas: readonly string[];
  /** Em linha reta, da concentração até o meio da estação, de 10 em 10 metros. */
  metros: number;
}

/**
 * As estações mais perto do bloco, da mais perto para a mais longe (até duas, a menos de 1,5 km).
 * Bloco sem ponto no mapa, ou longe de tudo, fica sem.
 *
 * Fica fora de consultas.ts de propósito: só a página do bloco usa, e assim a lista só é baixada com
 * ela, sem pesar a primeira tela.
 */
export function estacoesPertoDoBloco(blocoId: string): EstacaoPerto[] {
  return (ESTACOES_DO_BLOCO[blocoId] ?? []).map(([indice, metros]) => {
    const [nome, linhas] = ESTACOES[indice];
    return { nome, linhas, metros };
  });
}
