/*
 * Trocar de aba arrastando o dedo para o lado: para a esquerda, vai para a aba da direita; para a
 * direita, para a da esquerda, como virar a página.
 */

/** O dedo tem que andar pelo menos isto para o lado, em pixels. */
const DISTANCIA_MINIMA = 70;
/** Começar a menos disto da borda é o gesto do próprio celular (voltar), e não o do app. */
const BORDA_DO_CELULAR = 24;
/** Um arrasto mais demorado que isto é a pessoa segurando ou lendo, e não trocando de aba... */
const TEMPO_MAXIMO = 700;
/** ...a não ser que ela leve a tela (que acompanha o dedo) até esta parte da largura: aí troca também. */
const PARTE_DA_TELA = 0.4;
/** A partir de quantos pixels para o lado a tela começa a acompanhar o dedo. */
export const COMECO_DO_ARRASTO = 10;

/** Onde e quando o dedo estava, em pixels da tela e milissegundos. */
export interface Toque {
  x: number;
  y: number;
  quando: number;
}

/**
 * Para que lado foi o arrasto: 1 (o dedo foi para a esquerda: a aba da direita), -1 (para a direita:
 * a da esquerda) ou 0, quando não foi um arrasto para o lado (mais para cima ou para baixo, curto,
 * demorado e sem levar a tela longe, ou começando na borda da tela).
 */
export function ladoDoArrasto(inicio: Toque, fim: Toque, larguraDaTela: number): -1 | 0 | 1 {
  const andouDeLado = fim.x - inicio.x;
  const andouDePe = fim.y - inicio.y;
  const naBorda = inicio.x < BORDA_DO_CELULAR || inicio.x > larguraDaTela - BORDA_DO_CELULAR;
  if (naBorda || Math.abs(andouDeLado) < 2 * Math.abs(andouDePe)) {
    return 0;
  }
  const longe = Math.abs(andouDeLado) >= PARTE_DA_TELA * larguraDaTela;
  if (!longe && (fim.quando - inicio.quando > TEMPO_MAXIMO || Math.abs(andouDeLado) < DISTANCIA_MINIMA)) {
    return 0;
  }
  return andouDeLado < 0 ? 1 : -1;
}

/** O que, quando arrastado, faz outra coisa: um campo de texto, uma folha aberta, o mapa. */
const ARRASTO_DE_OUTRA_COISA = 'input, textarea, select, [role="dialog"], app-mapa-base';

/** O dedo começou onde arrastar para o lado já faz outra coisa, como uma fileira que desliza? */
export function arrastoEDeOutraCoisa(alvo: EventTarget | null): boolean {
  let elemento = alvo instanceof Element ? alvo : null;
  if (elemento?.closest(ARRASTO_DE_OUTRA_COISA)) {
    return true;
  }
  for (; elemento; elemento = elemento.parentElement) {
    const { overflowX } = getComputedStyle(elemento);
    if ((overflowX === 'auto' || overflowX === 'scroll') && elemento.scrollWidth > elemento.clientWidth) {
      return true;
    }
  }
  return false;
}

/** A tela já deve acompanhar o dedo? Quando ele andou para o lado bem mais que para cima ou para baixo. */
export function eArrastoDeLado(inicio: Toque, agora: Toque): boolean {
  const andouDeLado = Math.abs(agora.x - inicio.x);
  return andouDeLado >= COMECO_DO_ARRASTO && andouDeLado >= 2 * Math.abs(agora.y - inicio.y);
}

/** A aba vizinha, do lado pedido, ou nada na ponta do menu. */
export function abaDoLado(abas: readonly string[], atual: string, lado: -1 | 1): string | null {
  const posicao = abas.indexOf(atual);
  return posicao < 0 ? null : (abas[posicao + lado] ?? null);
}
