import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { TipoDoSelo, diaIso, momentoDoBloco } from '../dados/agenda';
import { acharLocal } from '../dados/consultas';
import { faixaDoBloco } from '../dados/cores-dos-cartoes';
import { horarioDoCartao } from '../dados/formato';
import { Bloco } from '../dados/tipos';
import { BotaoFavorito } from '../favoritos/botao-favorito';
import { Relogio } from '../relogio/relogio';
import { ARTISTAS_NO_CARTAO, CorDosArtistas, artistasDoCartao, caberEmDuasLinhas } from './artistas-no-cartao';
import { DataDoDia } from './data-do-dia';

@Component({
  selector: 'app-banner-bloco',
  imports: [RouterLink, BotaoFavorito, DataDoDia],
  templateUrl: './banner-bloco.html',
  styleUrl: './banner-bloco.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerBloco {
  readonly bloco = input.required<Bloco>();
  /** Mostra também onde é o bloco (na aba Blocos, que mistura blocos de todos os lugares). */
  readonly mostrarLugar = input(false);
  /** Num cartão com os blocos de um dia, a data fica no cartão, e não em cada bloco. */
  readonly mostrarData = input(true);
  /** A cor das etiquetas dos artistas: a tela passa uma diferente para cada bloco (veja coresDosArtistas). */
  readonly corDosArtistas = input<CorDosArtistas>('roxo');

  private readonly caixaDosArtistas = viewChild<ElementRef<HTMLElement>>('artistas');

  constructor() {
    // Nunca mais de duas linhas de artistas. Mede de novo só quando a largura muda (o celular virou):
    // tirar etiquetas muda a altura, e medir de novo por causa disso não acabaria nunca.
    const destruicao = inject(DestroyRef);
    // Depois de cada pintura em que os artistas mudam (e na primeira), corta o que passar de duas linhas.
    afterRenderEffect(() => {
      this.atracoes();
      const caixa = this.caixaDosArtistas()?.nativeElement;
      if (caixa) {
        caberEmDuasLinhas(caixa);
      }
    });
    afterNextRender(() => {
      const caixa = this.caixaDosArtistas()?.nativeElement;
      if (!caixa || typeof ResizeObserver === 'undefined') {
        return;
      }
      let largura = -1;
      const observador = new ResizeObserver(([mudanca]) => {
        if (mudanca.contentRect.width !== largura) {
          largura = mudanca.contentRect.width;
          // No quadro seguinte: mexer no tamanho dentro do aviso do ResizeObserver vira erro no console.
          requestAnimationFrame(() => caberEmDuasLinhas(caixa));
        }
      });
      observador.observe(caixa);
      destruicao.onDestroy(() => observador.disconnect());
    });
  }

  private readonly relogio = inject(Relogio);

  /** A faixa do banner tem a cor do bloco, a mesma do cartão dele na aba Blocos. */
  protected readonly faixa = computed(() => faixaDoBloco(this.bloco()));
  protected readonly lugar = computed(() => (this.mostrarLugar() ? acharLocal(this.bloco().localId)?.nome : undefined));
  /**
   * O horário curto: "15h · até 18h" ou, rolando, "11h às 17h" (o aviso "Rolando agora" fica ao lado
   * do nome). Um bloco corrigido diz o que mudou: "Cancelado" ou "Novo horário: 9h · até 14h".
   */
  protected readonly horario = computed(() => {
    const bloco = this.bloco();
    if (bloco.cancelado) {
      return 'Cancelado';
    }
    const texto = horarioDoCartao(bloco, momentoDoBloco(bloco, this.relogio.agora()));
    return bloco.horarioMudou ? `Novo horário: ${texto.charAt(0).toLowerCase()}${texto.slice(1)}` : texto;
  });
  /**
   * A cor do horário diz em que pé o bloco está, sem ocupar mais uma linha: verde já começou, amarelo
   * ainda vai começar hoje, cinza já acabou e vermelho cancelado. Num dia que ainda vem (ou sem saber a
   * hora), fica sem cor.
   */
  protected readonly selo = computed<TipoDoSelo | null>(() => {
    if (this.bloco().cancelado) {
      return 'cancelado';
    }
    const agora = this.relogio.agora();
    if (agora === null) {
      return null;
    }
    const momento = momentoDoBloco(this.bloco(), agora);
    if (momento === 'antes') {
      return this.bloco().data === diaIso(agora) ? 'em-breve' : null;
    }
    return momento === 'rolando' ? 'agora' : 'acabou';
  });
  /** Até cinco artistas, cada um na sua etiqueta, sem quem já está no nome do bloco (até duas linhas). */
  protected readonly atracoes = computed(() => artistasDoCartao(this.bloco()).slice(0, ARTISTAS_NO_CARTAO));
  /** Ficaram artistas de fora: o "…" aparece no fim das etiquetas. */
  protected readonly sobra = computed(() => artistasDoCartao(this.bloco()).length > ARTISTAS_NO_CARTAO);
}
