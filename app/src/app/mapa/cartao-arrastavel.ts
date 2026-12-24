import { ChangeDetectionStrategy, Component, input, model, output, signal } from '@angular/core';

/** Os tamanhos do cartão: só os nomes e os botões de ir, o de quando abre, e aberto (mostrando tudo). */
export type TamanhoDoCartao = 'minimizado' | 'pequeno' | 'aberto';

/** Quanto puxar a alça do cartão (em pixels) para ele abrir, encolher ou fechar. */
const PUXAO = 30;
/** Um toque que mexe menos que isso é toque, não arrasto. */
const TREMIDA_DO_DEDO = 8;

/**
 * O cartão que flutua embaixo do mapa, com a alça no alto e o × no canto. Tocar na alça (ou puxá-la
 * para cima) faz o cartão crescer um passo; puxá-la para baixo, encolher. O × minimiza (para a pessoa
 * ver o pino sem perder o que escolheu) e, minimizado, fecha. O conteúdo vem de quem usa.
 *
 * Sem `podeAbrir` (um cartão sem nada a mais para mostrar), a alça só aparece minimizado, para voltar.
 */
@Component({
  selector: 'app-cartao-arrastavel',
  template: `
    @if (podeAbrir() || tamanho() === 'minimizado') {
      <button
        type="button"
        class="alca"
        [attr.aria-expanded]="tamanho() === 'aberto'"
        [attr.aria-label]="tamanho() === 'aberto' ? 'Mostrar menos' : 'Mostrar mais'"
        (click)="alternar()"
        (pointerdown)="comecarArrasto($event)"
        (pointermove)="arrastar($event)"
        (pointerup)="soltar()"
        (pointercancel)="cancelarArrasto()"
      >
        <!-- Seta para cima (dá para crescer) ou para baixo (dá para encolher). -->
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path [attr.d]="tamanho() === 'aberto' ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'" />
        </svg>
      </button>
    }
    <button
      type="button"
      class="fechar"
      [attr.aria-label]="tamanho() === 'minimizado' ? 'Fechar' : 'Minimizar'"
      (click)="minimizarOuFechar()"
    >
      ×
    </button>
    <ng-content />
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      border-radius: var(--canto-grande);
      background: var(--cartao);
      box-shadow: var(--sombra-forte);
      transition: transform 0.15s ease-out;
    }

    :host(.arrastando) {
      transition: none;
    }

    // A alça de puxar: uma setinha no alto do cartão (para cima: abre; para baixo: encolhe), com
    // 44 px de altura para o dedo.
    .alca {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 44px;
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      color: var(--texto-suave);
      cursor: grab;
      touch-action: none;

      svg {
        width: 28px;
        height: 28px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2.5;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
    }

    // O × fica no canto de cima, à direita.
    .fechar {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 44px;
      height: 44px;
      border: 0;
      background: none;
      color: var(--texto-suave);
      font-size: 1.75rem;
      line-height: 1;
      cursor: pointer;
    }

    // O contorno do foco (com o teclado) fica por dentro dos botões, que encostam na borda da caixa.
    .alca,
    .fechar {
      &:focus-visible {
        outline: 3px solid var(--texto);
        outline-offset: -3px;
      }
    }
  `,
  host: {
    role: 'region',
    '[class.aberto]': "tamanho() === 'aberto'",
    '[class.minimizado]': "tamanho() === 'minimizado'",
    '[class.arrastando]': 'arrasto() !== 0',
    '[style.transform]': "arrasto() ? 'translateY(' + arrasto() + 'px)' : null",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartaoArrastavel {
  readonly tamanho = model<TamanhoDoCartao>('pequeno');
  /** O cartão tem mais o que mostrar aberto? */
  readonly podeAbrir = input(true);
  /** O × de um cartão já minimizado, ou puxar para baixo um cartão minimizado. */
  readonly fechar = output<void>();

  /** Quanto o dedo já puxou a alça, em pixels (para baixo é positivo). */
  protected readonly arrasto = signal(0);
  private comecoDoArrasto: number | null = null;
  private acabouDeArrastar = false;

  protected minimizarOuFechar(): void {
    if (this.tamanho() === 'minimizado') {
      this.fechar.emit();
    } else {
      this.tamanho.set('minimizado');
    }
  }

  /** Tocar na alça abre ou encolhe o cartão; minimizado, ele volta ao tamanho de quando abre. */
  protected alternar(): void {
    // O arrasto já cuidou disso.
    if (this.acabouDeArrastar) {
      this.acabouDeArrastar = false;
      return;
    }
    this.tamanho.set(this.tamanho() === 'pequeno' && this.podeAbrir() ? 'aberto' : 'pequeno');
  }

  protected comecarArrasto(evento: PointerEvent): void {
    if (!this.podeAbrir()) {
      return;
    }
    // Depois de um arrasto, alguns celulares não mandam o "clique": o aviso não pode sobrar.
    this.acabouDeArrastar = false;
    this.comecoDoArrasto = evento.clientY;
    (evento.currentTarget as Element | null)?.setPointerCapture?.(evento.pointerId);
  }

  /** O cartão acompanha o dedo: para baixo, inteiro; para cima, só um pouco (ele vai abrir). */
  protected arrastar(evento: PointerEvent): void {
    if (this.comecoDoArrasto === null) {
      return;
    }
    const puxado = evento.clientY - this.comecoDoArrasto;
    this.arrasto.set(puxado > 0 ? puxado : puxado / 3);
  }

  /** Puxou para cima: cresce um passo. Para baixo: encolhe um passo e, se já estava minimizado, fecha. */
  protected soltar(): void {
    if (this.comecoDoArrasto === null) {
      return;
    }
    const puxado = this.arrasto() >= 0 ? this.arrasto() : this.arrasto() * 3;
    this.cancelarArrasto();
    if (Math.abs(puxado) < TREMIDA_DO_DEDO) {
      return;
    }
    this.acabouDeArrastar = true;
    const tamanho = this.tamanho();
    if (puxado <= -PUXAO) {
      this.tamanho.set(tamanho === 'minimizado' ? 'pequeno' : 'aberto');
    } else if (puxado >= PUXAO) {
      if (tamanho === 'minimizado') {
        this.fechar.emit();
      } else {
        this.tamanho.set(tamanho === 'aberto' ? 'pequeno' : 'minimizado');
      }
    }
  }

  protected cancelarArrasto(): void {
    this.comecoDoArrasto = null;
    this.arrasto.set(0);
  }
}
