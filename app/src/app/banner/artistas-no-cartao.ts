import { artistaEstaNoNome } from '../dados/formato';
import { Bloco } from '../dados/tipos';

/** No máximo cinco artistas no cartão, e nunca mais de duas linhas (veja caberEmDuasLinhas). */
export const ARTISTAS_NO_CARTAO = 5;

/** Os artistas que aparecem no cartão: sem quem já está no nome do bloco. */
export function artistasDoCartao(bloco: Bloco): string[] {
  return bloco.atracoes.map((atracao) => atracao.nome).filter((nome) => !artistaEstaNoNome(bloco, nome));
}

/** Em quantas linhas as etiquetas que estão à vista (e o "…", quando aparece) se espalham. */
function linhas(artistas: HTMLElement[], mais: HTMLElement | null): number {
  const visiveis = artistas.filter((artista) => !artista.classList.contains('cortado'));
  if (mais?.classList.contains('visivel')) {
    visiveis.push(mais);
  }
  return new Set(visiveis.map((elemento) => elemento.offsetTop)).size;
}

/**
 * Nunca mais de duas linhas de artistas: tira etiquetas do fim, uma por vez, até caber, e mostra o
 * "…" no lugar delas. Mede de verdade, porque o que cabe depende da largura do celular.
 */
export function caberEmDuasLinhas(caixa: HTMLElement): void {
  const artistas = Array.from(caixa.querySelectorAll<HTMLElement>('.artista:not(.mais)'));
  const mais = caixa.querySelector<HTMLElement>('.mais');
  for (const artista of artistas) {
    artista.classList.remove('cortado');
  }
  mais?.classList.toggle('visivel', mais.dataset['sobra'] === 'sim');
  for (let visiveis = artistas.length; visiveis > 1 && linhas(artistas, mais) > 2; visiveis--) {
    artistas[visiveis - 1].classList.add('cortado');
    mais?.classList.add('visivel');
  }
}
