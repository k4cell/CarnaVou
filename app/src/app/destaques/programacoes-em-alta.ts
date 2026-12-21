import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { dataPorExtenso, formatarHora } from '../dados/formato';
import { NOMES_DAS_PARTES, ParteDoCarnaval } from '../dados/partes-do-carnaval';
import { BlocoNaVitrine } from './vitrine';

/** Os blocos em alta de uma parte do carnaval, prontos para a tela. */
export interface ParteEmAlta {
  parte: ParteDoCarnaval;
  itens: BlocoNaVitrine[];
}

/** "30 de janeiro", "30 e 31 de janeiro" ou "6 a 9 de fevereiro", do primeiro ao último dia. */
export function periodo(dias: string[]): string {
  const unicos = [...new Set(dias)];
  const porExtenso = (dia: string) => dataPorExtenso(dia).split(', ')[1];
  const [primeiro, ultimo] = [porExtenso(unicos[0]), porExtenso(unicos[unicos.length - 1])];
  if (unicos.length === 1) {
    return primeiro;
  }
  const mesmoMes = unicos[0].slice(0, 7) === unicos[unicos.length - 1].slice(0, 7);
  return `${mesmoMes ? primeiro.split(' de ')[0] : primeiro} ${unicos.length === 2 ? 'e' : 'a'} ${ultimo}`;
}

/**
 * As programações em alta: a lista que o povo manda no grupo para combinar o carnaval, com o pré, o
 * carnaval e o pós separados. Cada bloco tem o dia, o nome, quem toca, o lugar e a hora, e abre a página dele.
 */
@Component({
  selector: 'app-programacoes-em-alta',
  imports: [RouterLink],
  template: `
    @for (parte of partes(); track parte.parte) {
      <section class="parte">
        <h4 class="nome-da-parte">
          {{ parte.nome }} <span class="periodo">{{ parte.periodo }}</span>
        </h4>
        <ul>
          @for (item of parte.itens; track item.bloco.id) {
            <li>
              <a class="item" [attr.data-faixa]="item.faixa" [routerLink]="item.caminho">
                <span class="quadro" [attr.aria-label]="item.dia">
                  <span class="pequeno" aria-hidden="true">{{ item.data.semana }}</span>
                  <span class="grande" aria-hidden="true">{{ item.data.dia }}</span>
                </span>
                <span class="texto-do-item">
                  <strong class="nome-do-item">{{ item.bloco.nome }}</strong>
                  @if (item.artistas) {
                    <span class="artistas">{{ item.artistas }}</span>
                  }
                  <span class="onde">{{ item.hora }} · {{ item.local.nome }}</span>
                </span>
                <span class="seta" aria-hidden="true">›</span>
              </a>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    // Um cartão para cada parte do carnaval, com um bloco por linha.
    .parte {
      margin-top: 8px;
      padding: 12px 0 4px;
      border-radius: var(--canto-do-cartao);
      background: var(--cartao);
    }

    .nome-da-parte {
      margin: 0;
      padding: 0 16px 4px;
      color: var(--roxo-escuro);
      font-size: 1.0625rem;
    }

    .periodo {
      color: var(--texto-suave);
      font-size: 0.875rem;
      font-weight: 600;
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li + li {
      border-top: 1px solid var(--borda);
    }

    .item {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 8px 16px;
      color: var(--texto);
      text-decoration: none;

      &:active {
        background: color-mix(in srgb, var(--cor-da-faixa) 10%, var(--cartao));
      }

      &:focus-visible {
        outline: 3px solid var(--texto);
        outline-offset: -3px;
      }
    }

    // O dia, na cor do bloco: texto branco; no amarelo, no verde, no laranja e no verde-mar, escuro.
    .quadro {
      display: flex;
      flex: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: var(--cor-da-faixa);
      color: var(--cartao);
      line-height: 1.1;
    }

    [data-faixa='amarelo'] .quadro,
    [data-faixa='verde'] .quadro,
    [data-faixa='laranja'] .quadro,
    [data-faixa='verde-mar'] .quadro {
      color: var(--texto);
    }

    .pequeno {
      font-size: 0.6875rem;
      font-weight: 800;
      text-transform: uppercase;
    }

    .grande {
      font-size: 1.125rem;
      font-weight: 800;
      line-height: 1;
    }

    .texto-do-item {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      line-height: 1.3;
    }

    .artistas {
      font-size: 0.9375rem;
      font-weight: 700;
    }

    .onde {
      color: var(--texto-suave);
      font-size: 0.875rem;
    }

    .seta {
      color: var(--texto-suave);
      font-size: 1.5rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgramacoesEmAlta {
  readonly programacoes = input.required<ParteEmAlta[]>();

  protected readonly partes = computed(() =>
    this.programacoes().map(({ parte, itens }) => ({
      parte,
      nome: NOMES_DAS_PARTES[parte],
      periodo: periodo(itens.map((item) => item.bloco.data)),
      itens: itens.map((item) => ({
        ...item,
        dia: dataPorExtenso(item.bloco.data),
        hora: formatarHora(item.bloco.inicio),
      })),
    })),
  );
}
