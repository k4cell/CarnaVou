import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Bloco } from '../dados/tipos';
import { Relogio } from '../relogio/relogio';
import { separarEmPartes } from './programacao';

/**
 * A programação do jeito que o povo manda no grupo: as partes do carnaval e, em cada uma, um bloco por
 * linha ("Banda Eva (31/01) - Av. Hélio Pellegrino"). O nome abre a página do bloco; o botão do lado põe
 * ou tira o bloco da programação que está sendo montada.
 */
@Component({
  selector: 'app-lista-da-programacao',
  imports: [RouterLink],
  template: `
    @for (parte of partes(); track parte.parte) {
      <section class="parte">
        <h3 class="nome-da-parte" [attr.data-parte]="parte.parte">
          <span class="rotulo">{{ parte.nome }}</span>&ngsp;<span class="periodo">{{ parte.periodo }}</span>
        </h3>
        <ul>
          @for (linha of parte.linhas; track linha.id) {
            <li class="linha" [class.passou]="linha.situacao" [class.novo-dia]="!$first && linha.dia !== parte.linhas[$index - 1].dia">
              <a class="bloco" [routerLink]="linha.caminho"
                ><strong class="nome-do-bloco">{{ linha.nome }}</strong
                >@if (linha.artista) {<span class="artista"> · {{ linha.artista }}</span>}<span class="onde">&ngsp;(<b class="dia">{{ linha.dia }}{{ comHora() ? ', ' + linha.hora : '' }}</b>) - {{ linha.lugar }}</span
                >@if (linha.situacao === 'cancelado') {<strong class="cancelado">&ngsp;Cancelado</strong>}</a
              >
              @if (botao() === 'por') {
                <button
                  type="button"
                  class="marcar"
                  [attr.aria-pressed]="marcados().includes(linha.id)"
                  [attr.aria-label]="'Pôr na programação: ' + linha.nome"
                  (click)="tocou.emit(linha.id)"
                >
                  <span aria-hidden="true">{{ marcados().includes(linha.id) ? '✓' : '+' }}</span>
                </button>
              } @else if (botao() === 'tirar') {
                <button type="button" class="marcar tirar" [attr.aria-label]="'Tirar da programação: ' + linha.nome" (click)="tocou.emit(linha.id)">
                  <span aria-hidden="true">×</span>
                </button>
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    // Como uma mensagem: só um espaço entre as partes, sem linhas nem quadros entre os blocos.
    .parte + .parte {
      margin-top: 14px;
    }

    .nome-da-parte {
      margin: 0 0 6px;
      font-size: var(--letra-texto);
    }

    // Cada parte numa etiqueta de cor: o pré no azul, o carnaval no rosa e o pós no verde (com texto escuro).
    .rotulo {
      display: inline-block;
      padding: 2px 10px;
      border-radius: var(--canto-pilula);
      background: var(--azul);
      color: var(--cartao);
      font-size: var(--letra-pequena);
      font-weight: 800;
    }

    [data-parte='carnaval'] .rotulo {
      background: var(--rosa);
    }

    [data-parte='pos'] .rotulo {
      background: var(--verde);
      color: var(--texto);
    }

    .periodo {
      margin-left: 6px;
      color: var(--texto-suave);
      font-size: var(--letra-pequena);
      font-weight: 700;
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    // 44px de altura, para o dedo acertar a linha certa.
    .linha {
      display: flex;
      align-items: center;
      min-height: 44px;

      // Uma faixa fina, de uma cor só, ao lado de cada bloco.
      &::before {
        content: '';
        flex: none;
        align-self: stretch;
        width: 3px;
        margin: 5px 10px 5px 0;
        border-radius: 2px;
        background: var(--azul);
      }
    }

    // Quando o dia muda, um respiro separa os blocos de um dia dos do outro.
    .novo-dia {
      margin-top: 10px;
    }

    .dia {
      color: var(--roxo-escuro);
    }

    // O dia e o lugar vêm em letra menor que o nome: a linha cabe numa só, quase sempre.
    .onde {
      font-size: var(--letra-pequena);
    }

    .bloco {
      flex: 1;
      min-width: 0;
      padding: 5px 0;
      font-size: var(--letra-texto);
      line-height: 1.3;
      overflow-wrap: anywhere;
      text-decoration: none;

      &:active {
        color: var(--roxo);
      }
    }

    .artista {
      font-weight: 700;
    }

    .onde {
      color: var(--texto-suave);
    }

    .cancelado {
      color: var(--vermelho);
    }

    .passou .nome-do-bloco,
    .passou .artista {
      color: var(--texto-suave);
      text-decoration: line-through;
    }

    // O toque vale na altura da linha e em 44px de largura; o que se vê é a bolinha.
    .marcar {
      display: flex;
      flex: none;
      align-items: center;
      align-self: stretch;
      justify-content: center;
      width: 44px;
      margin-right: -10px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--roxo);
      font: inherit;
      cursor: pointer;

      span {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--roxo) 12%, transparent);
        font-size: var(--letra-media);
        font-weight: 800;
        line-height: 1;
      }

      &[aria-pressed='true'] span {
        background: var(--amarelo);
        color: var(--texto);
        font-size: var(--letra-texto);
      }

      &:active span {
        filter: brightness(0.92);
      }

      &:focus-visible {
        outline: 3px solid var(--texto);
        outline-offset: -3px;
        border-radius: var(--canto-pequeno);
      }
    }

    .tirar {
      color: var(--texto-suave);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListaDaProgramacao {
  private readonly relogio = inject(Relogio);

  readonly blocos = input.required<Bloco[]>();
  /** O botão de cada linha: pôr (e tirar) um bloco, só tirar, ou nenhum. */
  readonly botao = input<'por' | 'tirar' | null>(null);
  /** Os ids dos blocos que já estão na programação. */
  readonly marcados = input<string[]>([]);
  readonly comHora = input(false);

  /** A pessoa tocou no botão de um bloco. */
  readonly tocou = output<string>();

  protected readonly partes = computed(() => separarEmPartes(this.blocos(), this.relogio.agora()));
}
