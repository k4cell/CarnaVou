import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AbasDoDia } from '../abas/abas-do-dia';
import { Anuncio } from '../anuncios/anuncio';
import { BannerBloco } from '../banner/banner-bloco';
import { DataDoDia } from '../banner/data-do-dia';
import { DadosAtualizados } from '../correcoes/dados-atualizados';
import { faseDoCarnaval } from '../dados/fase-do-carnaval';
import { Aba } from '../dados/agenda';
import { acharLocal } from '../dados/consultas';
import { faixaDoBloco } from '../dados/cores-dos-cartoes';
import { NOMES_DAS_ZONAS } from '../dados/formato';
import { SecaoDeBlocos, secaoDoQueJaAconteceu, secoesDosBlocos } from '../dados/lista-de-blocos';
import { Bloco, Local } from '../dados/tipos';
import { CartaoDaFase } from '../fase-do-carnaval/cartao-da-fase';
import { Favoritos } from '../favoritos/favoritos';
import { FiltroDeDia } from '../filtro/filtro-de-dia';
import { Relogio } from '../relogio/relogio';
import { ZonaTag } from '../zona/zona-tag';
import { FiltrosDaLista } from './filtros-da-lista';
import { ListaEmPartes } from './lista-em-partes';
import { ListaDeLugares } from './lista-de-lugares';

/** Na lista em partes (veja lista-em-partes.ts): os cartões da primeira tela e quantos entram a cada parte. */
const CARTOES_NA_PRIMEIRA_TELA = 8;
const CARTOES_POR_PARTE = 24;

/** As seções até somar `limite` blocos (um cartão de vários blocos entra inteiro). */
export function cortarSecoes(secoes: SecaoDeBlocos[], limite: number): SecaoDeBlocos[] {
  const cortadas: SecaoDeBlocos[] = [];
  let quantos = 0;
  for (const secao of secoes) {
    if (quantos >= limite) {
      break;
    }
    const grupos = [];
    for (const grupo of secao.grupos) {
      if (quantos >= limite) {
        break;
      }
      grupos.push(grupo);
      quantos += grupo.length;
    }
    cortadas.push(grupos.length === secao.grupos.length ? secao : { ...secao, grupos });
  }
  return cortadas;
}

const NADA_NA_ABA: Record<Aba, string> = {
  hoje: 'Nenhum bloco rolando nem mais tarde hoje. Veja a aba Amanhã ou a Geral.',
  amanha: 'Nenhum bloco amanhã. Veja a aba Geral.',
  geral: 'Não tem mais blocos pela frente.',
};

/**
 * A aba Blocos, a tela principal: os blocos (e não os lugares), com o filtro Hoje | Amanhã | Geral,
 * o mesmo do Descobrir e do mapa. Em Hoje, os que estão rolando agora vêm primeiro. Os blocos do
 * mesmo dia no mesmo lugar ficam juntos, um embaixo do outro. A busca olha todos os dias que ainda
 * vão acontecer, então as abas de dia somem enquanto a pessoa busca.
 */
@Component({
  selector: 'app-pagina-blocos',
  imports: [AbasDoDia, Anuncio, BannerBloco, CartaoDaFase, DadosAtualizados, DataDoDia, ListaDeLugares, RouterLink, ZonaTag],
  template: `
    <!-- O título fica só para o leitor de tela: o menu de baixo já diz em que aba a pessoa está. -->
    <h2 class="titulo so-para-o-leitor">Blocos</h2>
    <!-- A busca e os filtros numa linha só: o campo e dois botões redondos, o do lugar e o da estrela. -->
    <div class="busca-e-filtros">
      <label class="campo">
        <!-- Lupa: Lucide (licença ISC). -->
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
        <input
          class="busca"
          type="search"
          placeholder="Bloco, artista ou lugar"
          aria-label="Buscar bloco, artista ou lugar"
          autocomplete="off"
          enterkeyhint="search"
          [value]="filtros.busca()"
          (input)="aoBuscar($event)"
        />
      </label>
      <!-- O botão abre a lista de lugares e zonas, que flutua embaixo desta linha. -->
      <button
        #botaoDoLugar
        type="button"
        class="redondo lugar"
        [class.ligado]="filtros.temOnde()"
        aria-label="Filtrar por lugar ou zona"
        [attr.aria-expanded]="lugaresAbertos()"
        (click)="lugaresAbertos.set(!lugaresAbertos())"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 21s-6-5.6-6-10a6 6 0 1112 0c0 4.4-6 10-6 10z" />
          <circle cx="12" cy="11" r="2" />
        </svg>
      </button>
      @if (lugaresAbertos()) {
        <app-lista-de-lugares (fechar)="fecharLugares()" />
      }
      <button
        type="button"
        class="redondo so-favoritos"
        [class.ligado]="filtros.soFavoritos()"
        [attr.aria-pressed]="filtros.soFavoritos()"
        [attr.aria-label]="'Só os favoritos (' + favoritos.quantos() + ')'"
        (click)="filtros.soFavoritos.set(!filtros.soFavoritos())"
      >
        <!-- Estrela: Lucide (licença ISC). -->
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
        </svg>
        @if (favoritos.quantos() > 0) {
          <span class="conta" aria-hidden="true">{{ favoritos.quantos() }}</span>
        }
      </button>
    </div>
    <!-- O lugar (ou a zona) escolhido e o dia que a busca entendeu ("samba hoje"), cada um numa etiqueta: o "×" tira. -->
    @if (lugarEscolhido() || filtros.quando()) {
      <div class="etiquetas">
        @if (lugarEscolhido(); as nome) {
          <button type="button" class="etiqueta" [attr.aria-label]="'Tirar o filtro: ' + nome" (click)="filtros.escolherOnde()">
            {{ nome }} <span aria-hidden="true">×</span>
          </button>
        }
        @if (filtros.quando(); as quando) {
          <button type="button" class="etiqueta quando" [attr.aria-label]="'Tirar o filtro: ' + quando" (click)="filtros.tirarOQuando()">
            {{ quando }} <span aria-hidden="true">×</span>
          </button>
        }
      </div>
    }
    @if (!filtros.buscando()) {
      <app-abas-do-dia />
    }
    <!-- A página pronta não sabe o dia: até o relógio entrar, ela só guarda o lugar da lista (veja styles.scss). -->
    <div class="conforme-o-dia" [class.esperando-o-dia]="esperandoODia()">
      @if (esperandoODia()) {
        <!-- Sem os cartões, a página pronta fica leve, e o celular não monta uma lista que ia jogar fora. -->
        <div class="lugar-da-lista"></div>
      } @else {
      @if (!filtros.buscando()) {
        <!-- Antes do primeiro bloco e depois do último: quantos dias faltam, ou que o carnaval acabou. -->
        <app-cartao-da-fase />
      }
      @for (secao of secoesNaTela(); track secao.titulo) {
        <!-- Na Geral, o título de cada dia é só para o leitor de tela: a coluna de cada cartão já diz o dia. -->
        <h3 class="secao" [class.so-para-o-leitor]="secao.diaNoCartao">{{ secao.titulo }}</h3>
        <ul class="lista">
          <!-- Os blocos do mesmo dia no mesmo lugar ficam num cartão só, com o nome do lugar no alto. -->
          @for (grupo of secao.grupos; track grupo[0].id) {
            <li class="grupo" [class.sem-data]="!comData()" [attr.data-faixa]="faixaDo(grupo[0])">
              <span class="lugar-do-grupo">
                @if (localDo(grupo[0]); as local) {
                  <span class="nome-do-lugar">{{ local.nome }}</span>
                  <app-zona-tag [zona]="local.zona" />
                }
              </span>
              <!--
                A data abre o primeiro bloco do cartão, como o nome dele. O leitor de tela já tem o link do nome.
                Só na Geral e na busca, que juntam vários dias: em Hoje e Amanhã, ela seria a mesma em todos.
              -->
              @if (comData()) {
                <a class="data-do-grupo" [routerLink]="['/local', grupo[0].localId, grupo[0].id]" tabindex="-1" aria-hidden="true">
                  <app-data-do-dia [data]="grupo[0].data" />
                </a>
              }
              <div class="blocos-do-grupo">
                @for (bloco of grupo; track bloco.id) {
                  <app-banner-bloco [bloco]="bloco" [mostrarData]="false" />
                }
              </div>
            </li>
          }
        </ul>
      } @empty {
        @if (mensagemVazia(); as mensagem) {
          <p class="vazio caixa-vazia">{{ mensagem }}</p>
        }
        @if (filtros.algumFiltro()) {
          <button type="button" class="botao-claro limpar" (click)="filtros.limpar()">Limpar a busca e os filtros</button>
        }
      }
      }
    </div>
    <app-dados-atualizados />
    <app-anuncio />
  `,
  styles: `
    // O lugar da lista, na página pronta: a altura da tela, para o rodapé não aparecer e pular depois.
    .lugar-da-lista {
      min-height: 100vh;
    }

    // Sem o título à vista, um dia fica do anterior à mesma distância que os cartões de um dia.
    .so-para-o-leitor + .lista {
      margin-top: 12px;
    }

    // A lista de lugares flutua a partir desta linha.
    .busca-e-filtros {
      position: relative;
      display: flex;
      gap: 8px;
      margin-top: 12px;
    }

    .campo,
    .redondo {
      display: flex;
      align-items: center;
      min-height: 44px;
      border: 1px solid var(--borda);
      border-radius: var(--canto-pilula);
      background: var(--cartao);
      color: var(--texto);
    }

    // Nos botões redondos, o contorno de foco só aparece com o teclado (:focus-visible): depois de um
    // toque, o botão continua com o foco, e um :focus-within deixaria o contorno preso nele. No campo
    // de busca, aparece sempre, porque ali o foco é a pessoa digitando. O contorno fica por dentro (a
    // borda escura e uma sombra por dentro): por fora, a barra das abas, logo embaixo, cobria a parte de
    // baixo dele. O contorno transparente aparece no modo de alto contraste, que apaga as sombras.
    .campo:focus-within,
    .redondo:focus-visible {
      border-color: var(--texto);
      box-shadow: inset 0 0 0 2px var(--texto);
      outline: 2px solid transparent;
      outline-offset: -2px;
    }

    svg {
      flex: none;
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentcolor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .campo {
      flex: 1;
      gap: 8px;
      min-width: 0;
      padding-left: 14px;

      svg {
        color: var(--texto-suave);
      }
    }

    // Quando o teclado do celular abre, o navegador rola a página até o campo. A margem é a distância do
    // campo até o alto da página: assim ele para no alto, e o cabeçalho escuro continua à vista.
    .busca {
      flex: 1;
      min-width: 0;
      height: 42px;
      scroll-margin-top: calc(var(--altura-topo) + 24px);
      padding: 0 14px 0 0;
      border: 0;
      border-radius: 0 var(--canto-pilula) var(--canto-pilula) 0;
      background: none;
      color: inherit;
      font: inherit;
      outline: none;
    }

    .redondo {
      position: relative;
      flex: none;
      justify-content: center;
      width: 44px;
      padding: 0;
      cursor: pointer;
    }

    button.redondo {
      font: inherit;
    }

    // Enquanto o dedo está em cima, o botão escurece um pouco, como os outros botões do app.
    .redondo:active,
    .etiqueta:active {
      filter: brightness(0.92);
    }

    // Ligado: fundo amarelo e texto escuro (amarelo só como fundo). A estrela fica cheia.
    .ligado {
      border-color: var(--amarelo);
      background: var(--amarelo);

      &.so-favoritos svg {
        fill: currentcolor;
      }
    }

    // Quantos favoritos a pessoa tem, num número pequeno no canto da estrela.
    .conta {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 20px;
      padding: 0 5px;
      border-radius: var(--canto-pilula);
      background: var(--roxo);
      color: var(--cartao);
      font-size: var(--letra-miuda);
      font-weight: 800;
      line-height: 20px;
      text-align: center;
    }

    // O lugar escolhido e o dia da busca, em etiquetas: o "×" tira o filtro.
    .etiquetas {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }

    .etiqueta {
      display: inline-flex;
      gap: 6px;
      align-items: center;
      min-height: 44px;
      padding: 0 12px;
      border: 0;
      border-radius: var(--canto-pilula);
      background: var(--amarelo);
      color: var(--texto);
      font: inherit;
      font-weight: 700;
      cursor: pointer;

      span {
        font-size: 1.25rem;
        line-height: 1;
      }

      &:focus-visible {
        outline: 3px solid var(--texto);
        outline-offset: 2px;
      }
    }

    // Embaixo da caixa da lista vazia, no meio, como ela.
    .limpar {
      display: flex;
      width: fit-content;
      margin: 0 auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaBlocos {
  private readonly filtro = inject(FiltroDeDia);
  private readonly relogio = inject(Relogio);
  protected readonly filtros = inject(FiltrosDaLista);
  protected readonly favoritos = inject(Favoritos);

  private readonly botaoDoLugar = viewChild.required<ElementRef<HTMLButtonElement>>('botaoDoLugar');
  private readonly listaDeLugares = viewChild(ListaDeLugares, { read: ElementRef });

  /** Verdade enquanto a lista de lugares e zonas está aberta. */
  protected readonly lugaresAbertos = signal(false);

  /** Ainda não se sabe o dia de hoje (a página pronta, antes do relógio entrar). */
  protected readonly esperandoODia = computed(() => this.relogio.agora() === null);

  /** Quantos blocos a lista mostra: todos, menos na primeira abertura do app (veja lista-em-partes.ts). */
  private readonly limite = signal(Infinity);
  protected readonly secoesNaTela = computed(() => cortarSecoes(this.secoes(), this.limite()));

  /** A lista junta vários dias (a Geral ou a busca)? Só aí cada cartão mostra a coluna da data. */
  protected readonly comData = computed(() => this.filtros.buscando() || this.filtro.ativa() === 'geral');

  /** O nome do lugar ou da zona do filtro, para a etiqueta que tira o filtro. */
  protected readonly lugarEscolhido = computed(() => {
    const zona = this.filtros.zona();
    return zona ? NOMES_DAS_ZONAS[zona] : (acharLocal(this.filtros.lugar())?.nome ?? null);
  });

  protected readonly secoes = computed<SecaoDeBlocos[]>(() => {
    const agora = this.relogio.agora();
    const incluir = this.filtros.incluir();
    if (!this.filtros.buscando()) {
      return secoesDosBlocos(this.filtro.ativa(), agora, incluir);
    }
    // A busca olha tudo: o que ainda vai acontecer e, no fim, o que já aconteceu.
    const jaAconteceu = secaoDoQueJaAconteceu(agora, incluir);
    return [...secoesDosBlocos('geral', agora, incluir), ...(jaAconteceu ? [jaAconteceu] : [])];
  });

  constructor() {
    if (inject(ListaEmPartes).usarAgora()) {
      this.limite.set(CARTOES_NA_PRIMEIRA_TELA);
      // Depois que a tela pinta os cartões do alto, monta mais uma parte, até a lista ficar inteira.
      afterRenderEffect((aoLimpar) => {
        const total = this.secoes().reduce((soma, secao) => soma + secao.grupos.reduce((n, grupo) => n + grupo.length, 0), 0);
        if (this.esperandoODia() || this.limite() >= total) {
          return;
        }
        let espera: ReturnType<typeof setTimeout> | undefined;
        const quadro = requestAnimationFrame(() => {
          espera = setTimeout(() => this.limite.update((limite) => limite + CARTOES_POR_PARTE));
        });
        aoLimpar(() => {
          cancelAnimationFrame(quadro);
          clearTimeout(espera);
        });
      });
    }
  }

  protected readonly mensagemVazia = computed(() => {
    if (this.filtros.buscando()) {
      return 'Não achei nenhum bloco com essa busca.';
    }
    if (this.filtros.soFavoritos() && this.favoritos.quantos() === 0) {
      return 'Você ainda não tem favoritos. Toque na estrela de um bloco para ele aparecer aqui.';
    }
    if (this.filtros.algumFiltro()) {
      return 'Nenhum bloco com esses filtros neste dia. Veja a aba Geral.';
    }
    // Depois do carnaval, o aviso do alto já diz que acabou: não manda a pessoa para outra aba vazia.
    return faseDoCarnaval(this.relogio.agora()) === 'depois' ? '' : NADA_NA_ABA[this.filtro.ativa()];
  });

  protected aoBuscar(evento: Event): void {
    this.filtros.busca.set((evento.target as HTMLInputElement).value);
  }

  /** Fecha a lista de lugares. Se o foco estava nela (teclado), volta para o botão, em vez de se perder. */
  protected fecharLugares(): void {
    const lista: HTMLElement | undefined = this.listaDeLugares()?.nativeElement;
    const focoNaLista = lista?.contains(document.activeElement) ?? false;
    this.lugaresAbertos.set(false);
    if (focoNaLista) {
      this.botaoDoLugar().nativeElement.focus();
    }
  }

  protected localDo(bloco: Bloco): Local | undefined {
    return acharLocal(bloco.localId);
  }

  /** A cor do cartão: cada cartão tem a sua, diferente da dos vizinhos (veja dados/cores.ts). */
  protected faixaDo(bloco: Bloco): string {
    return faixaDoBloco(bloco);
  }
}
