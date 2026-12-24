import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject } from '@angular/core';
import { DOCUMENT, Location } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';

import { ABAS_DO_MENU, Trilha, eAbaDoMenu, soOCaminho } from '../voltar/trilha';
import { Toque, abaDoLado, arrastoEDeOutraCoisa, eArrastoDeLado, ladoDoArrasto } from './arrastar-entre-abas';
import { TelaQueDesliza } from './tela-que-desliza';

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
    // move o mapa), e a tela acompanha o dedo (veja tela-que-desliza.ts). Os ouvintes são passivos: não
    // atrasam a rolagem da tela.
    const documento = inject(DOCUMENT);
    const aoSair = inject(DestroyRef);
    afterNextRender(() => {
      const janela = documento.defaultView;
      const miolo = documento.querySelector<HTMLElement>('main');
      const semAnimacao = () => janela?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
      const tela = miolo ? new TelaQueDesliza(miolo, semAnimacao) : null;
      /** Numa aba que troca arrastando: a aba de agora. */
      const abaQueArrasta = () => {
        const caminho = soOCaminho(this.endereco());
        return caminho !== '/mapa' && eAbaDoMenu(caminho) ? caminho : null;
      };
      let inicio: Toque | null = null;
      let acompanhando = false;
      const toque = (dedo: Touch, evento: TouchEvent): Toque => ({ x: dedo.clientX, y: dedo.clientY, quando: evento.timeStamp });
      const comecar = (evento: TouchEvent) => {
        const [dedo] = Array.from(evento.touches);
        acompanhando = false;
        inicio = evento.touches.length === 1 && !arrastoEDeOutraCoisa(evento.target) ? toque(dedo, evento) : null;
      };
      const mover = (evento: TouchEvent) => {
        const [dedo] = Array.from(evento.touches);
        const aba = abaQueArrasta();
        if (!inicio || !dedo || !aba || evento.touches.length !== 1) {
          return;
        }
        const agora = toque(dedo, evento);
        acompanhando ||= eArrastoDeLado(inicio, agora);
        if (acompanhando) {
          const deslocamento = agora.x - inicio.x;
          tela?.acompanhar(deslocamento, abaDoLado(ABAS_DO_MENU, aba, deslocamento < 0 ? 1 : -1) !== null);
        }
      };
      const terminar = (evento: TouchEvent) => {
        const [dedo] = Array.from(evento.changedTouches);
        const comeco = inicio;
        inicio = null;
        acompanhando = false;
        const aba = abaQueArrasta();
        const lado = comeco && dedo && aba ? ladoDoArrasto(comeco, toque(dedo, evento), janela?.innerWidth ?? 0) : 0;
        const destino = lado !== 0 && aba ? abaDoLado(ABAS_DO_MENU, aba, lado) : null;
        if (lado !== 0 && destino) {
          const navegar = () => this.router.navigateByUrl(destino);
          if (tela) {
            tela.trocar(lado, navegar);
          } else {
            void navegar();
          }
        } else {
          tela?.voltar();
        }
      };
      const cancelar = () => {
        inicio = null;
        acompanhando = false;
        tela?.voltar();
      };
      documento.addEventListener('touchstart', comecar, { passive: true });
      documento.addEventListener('touchmove', mover, { passive: true });
      documento.addEventListener('touchend', terminar, { passive: true });
      documento.addEventListener('touchcancel', cancelar, { passive: true });
      aoSair.onDestroy(() => {
        documento.removeEventListener('touchstart', comecar);
        documento.removeEventListener('touchmove', mover);
        documento.removeEventListener('touchend', terminar);
        documento.removeEventListener('touchcancel', cancelar);
      });
    });
  }

  protected ativo(aba: string): boolean {
    return this.abaAtual() === aba;
  }
}
