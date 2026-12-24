import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';

import { ANUNCIOS } from './anuncios';

const SCRIPT_DO_ADSENSE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

/** Quanto antes de chegar ao anúncio ele começa a carregar. */
const ANTES_DE_CHEGAR = '400px 0px';

type FilaDoAdsense = Record<string, never>[] & { requestNonPersonalizedAds?: number };

declare global {
  interface Window {
    adsbygoogle?: FilaDoAdsense;
  }
}

/** O script do AdSense, pedido uma vez só. `false` se não veio (sem internet, bloqueador). */
let script: Promise<boolean> | undefined;

function carregarOScript(documento: Document, conta: string): Promise<boolean> {
  script ??= new Promise((pronto) => {
    const elemento = documento.createElement('script');
    elemento.async = true;
    elemento.crossOrigin = 'anonymous';
    elemento.src = `${SCRIPT_DO_ADSENSE}?client=${conta}`;
    elemento.onload = () => pronto(true);
    elemento.onerror = () => {
      script = undefined;
      pronto(false);
    };
    documento.head.appendChild(elemento);
  });
  return script;
}

/**
 * Um anúncio, no fim da página. Segue as regras que eu decidi: nunca na primeira tela (numa página
 * curta, em que o fim já está à vista, ele não entra), nunca no mapa, no máximo um por tela e nunca
 * entre o título e a lista. Só baixa o script do Google quando a pessoa rola até perto dele, e o
 * espaço fica guardado enquanto ele carrega, para a página não pular. Sem anúncio para mostrar, sem
 * internet ou com os anúncios desligados (`ANUNCIOS`), não ocupa espaço nenhum.
 */
@Component({
  selector: 'app-anuncio',
  template: `
    @if (configuracao.ligados) {
      @if (visivel()) {
        <p class="rotulo">Publicidade</p>
      }
      <ins
        class="adsbygoogle"
        [attr.data-ad-client]="configuracao.conta"
        [attr.data-ad-slot]="configuracao.bloco"
        data-ad-format="auto"
        data-full-width-responsive="true"
      ></ins>
    }
  `,
  host: { '[class.visivel]': 'visivel()' },
  styles: `
    :host {
      display: block;
    }

    :host(.visivel) {
      min-height: 280px;
      margin: 24px 0;
    }

    /* O Google não tinha anúncio para este espaço. */
    :host(.visivel:has(ins[data-ad-status='unfilled'])) {
      display: none;
    }

    ins {
      display: block;
    }

    .rotulo {
      margin: 0 0 4px;
      color: var(--texto-suave);
      font-size: var(--letra-miuda);
      text-align: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Anuncio {
  protected readonly configuracao = inject(ANUNCIOS);
  protected readonly visivel = signal(false);

  constructor() {
    if (!this.configuracao.ligados) {
      return;
    }
    const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const documento = inject(DOCUMENT);
    const destruicao = inject(DestroyRef);
    afterNextRender(() => {
      const janela = documento.defaultView;
      if (!janela || typeof janela.IntersectionObserver !== 'function') {
        return;
      }
      if (elemento.getBoundingClientRect().top + janela.scrollY < janela.innerHeight) {
        return;
      }
      const observador = new janela.IntersectionObserver(
        (vistos) => {
          if (vistos.some((visto) => visto.isIntersecting)) {
            observador.disconnect();
            void this.mostrar(documento);
          }
        },
        { rootMargin: ANTES_DE_CHEGAR },
      );
      observador.observe(elemento);
      destruicao.onDestroy(() => observador.disconnect());
    });
  }

  /** Põe o pedido na fila do AdSense, que o script atende quando chega (ou na hora, se já chegou). */
  private async mostrar(documento: Document): Promise<void> {
    const fila = (documento.defaultView!.adsbygoogle ??= [] as FilaDoAdsense);
    if (this.configuracao.naoPersonalizados) {
      fila.requestNonPersonalizedAds = 1;
    }
    fila.push({});
    this.visivel.set(true);
    if (!(await carregarOScript(documento, this.configuracao.conta))) {
      this.visivel.set(false);
    }
  }
}
