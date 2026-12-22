import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject } from '@angular/core';
import { DOCUMENT, Location } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';

import { ABAS_DO_MENU, Trilha, eAbaDoMenu, soOCaminho } from '../voltar/trilha';
import { Toque, abaDoLado, arrastoEDeOutraCoisa, ladoDoArrasto } from './arrastar-entre-abas';

/** Abrir um lugar ou um bloco por um link compartilhado cai na árvore do Descobrir. */
const ABA_DE_QUEM_VEIO_DE_FORA = '/descobrir';

@Component({
  selector: 'app-menu-inferior',
  imports: [RouterLink],
  templateUrl: './menu-inferior.html',
  styleUrl: './menu-inferior.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuInferior {
  private readonly router = inject(Router);
  private readonly trilha = inject(Trilha);

  private readonly endereco = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => evento.urlAfterRedirects),
    ),
    // Antes da primeira navegação, o router.url ainda é "/": o endereço de verdade vem do Location (que
    // dá "" na raiz).
    { initialValue: inject(Location).path() || '/' },
  );

  /**
   * A aba marcada: dentro de um lugar, de um bloco ou das páginas Sobre, Privacidade e Termos,
   * continua sendo a aba de onde a pessoa saiu. Quem chega por um link num lugar ou num bloco vê o
   * Descobrir marcado; nas outras páginas, nenhuma.
   */
  private readonly abaAtual = computed(() => {
    const caminho = soOCaminho(this.endereco());
    if (eAbaDoMenu(caminho)) {
      return caminho;
    }
    return this.trilha.ultimaAba() ?? (caminho.startsWith('/local') ? ABA_DE_QUEM_VEIO_DE_FORA : '');
  });

  constructor() {
    // Arrastar o dedo para o lado, numa aba, passa para a aba vizinha (menos no Mapa, onde arrastar
    // move o mapa). Os ouvintes são passivos: não atrasam a rolagem da tela.
    const documento = inject(DOCUMENT);
    const aoSair = inject(DestroyRef);
    afterNextRender(() => {
      let inicio: Toque | null = null;
      const comecar = (evento: TouchEvent) => {
        const [dedo] = Array.from(evento.touches);
        inicio =
          evento.touches.length === 1 && !arrastoEDeOutraCoisa(evento.target)
            ? { x: dedo.clientX, y: dedo.clientY, quando: evento.timeStamp }
            : null;
      };
      const terminar = (evento: TouchEvent) => {
        const [dedo] = Array.from(evento.changedTouches);
        const comeco = inicio;
        inicio = null;
        if (!comeco || !dedo) {
          return;
        }
        const largura = documento.defaultView?.innerWidth ?? 0;
        const lado = ladoDoArrasto(comeco, { x: dedo.clientX, y: dedo.clientY, quando: evento.timeStamp }, largura);
        const caminho = soOCaminho(this.endereco());
        const destino = lado !== 0 && caminho !== '/mapa' && eAbaDoMenu(caminho) ? abaDoLado(ABAS_DO_MENU, caminho, lado) : null;
        if (destino) {
          void this.router.navigateByUrl(destino);
        }
      };
      documento.addEventListener('touchstart', comecar, { passive: true });
      documento.addEventListener('touchend', terminar, { passive: true });
      aoSair.onDestroy(() => {
        documento.removeEventListener('touchstart', comecar);
        documento.removeEventListener('touchend', terminar);
      });
    });
  }

  protected ativo(aba: string): boolean {
    return this.abaAtual() === aba;
  }
}
