import { artistaEstaNoNome } from '../dados/formato';
import { Bloco } from '../dados/tipos';

/**
 * Quantos artistas entram no cartão, no máximo, antes de medir; o que manda mesmo são as duas linhas
 * (veja caberEmDuasLinhas). Com mais, o resto fica para a página do bloco.
 */
export const ARTISTAS_NO_CARTAO = 10;

/**
 * As cores das etiquetas dos artistas, uma por bloco, em rodízio: dois blocos seguidos nunca ficam com
 * a mesma. Sem amarelo, verde e vermelho, que já dizem o horário e o "Rolando agora".
 */
export const CORES_DOS_ARTISTAS = ['roxo', 'azul', 'laranja', 'rosa'] as const;
export type CorDosArtistas = (typeof CORES_DOS_ARTISTAS)[number];

/** Os artistas que aparecem no cartão: sem quem já está no nome do bloco. */
export function artistasDoCartao(bloco: Bloco): string[] {
  return bloco.atracoes.map((atracao) => atracao.nome).filter((nome) => !artistaEstaNoNome(bloco, nome));
}

/**
 * A cor das etiquetas de cada bloco, na ordem em que os cartões aparecem na tela. Só contam os blocos
 * que têm artista no cartão, para o rodízio seguir certinho entre os que mostram etiquetas.
 */
export function coresDosArtistas(blocosNaOrdem: Bloco[]): Map<string, CorDosArtistas> {
  const cores = new Map<string, CorDosArtistas>();
  for (const bloco of blocosNaOrdem) {
    if (artistasDoCartao(bloco).length > 0) {
      cores.set(bloco.id, CORES_DOS_ARTISTAS[cores.size % CORES_DOS_ARTISTAS.length]);
    }
  }
  return cores;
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
