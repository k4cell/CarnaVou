import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ESTILO_DAS_PAGINAS_DE_TEXTO } from '../sobre/contato';
import { INDICE_DO_GUIA } from './indice';

/** As cores das faixas dos cartões do guia, em rodízio (as mesmas dos cartões dos blocos). */
const FAIXAS_DO_GUIA = ['roxo', 'azul', 'laranja', 'verde-mar', 'rosa', 'verde'] as const;

/** A lista dos artigos do guia: o que saber antes de ir para o bloco. */
@Component({
  selector: 'app-pagina-guia',
  imports: [RouterLink],
  template: `
    <h2 class="titulo">Guia do carnaval de rua de São Paulo</h2>
    <p>
      Tudo o que ajuda a aproveitar o bloco e que não cabe na lista de horários: quando é a festa, como
      chegar, o que levar, como se cuidar no meio da multidão e onde ficam os megablocos. Cada fato tem a
      fonte no fim do artigo.
    </p>

    <ul class="lista">
      @for (artigo of artigos; track artigo.id; let i = $index) {
        <li>
          <a class="cartao" [attr.data-faixa]="faixa(i)" [routerLink]="['/guia', artigo.id]">
            <span class="texto">
              <strong class="nome">{{ artigo.titulo }}</strong>
              <span class="resumo">{{ artigo.descricao }}</span>
            </span>
            <span class="seta" aria-hidden="true">›</span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: [
    ESTILO_DAS_PAGINAS_DE_TEXTO,
    `
      // A lista de cartões não leva o recuo nem o espaço das listas de texto.
      .lista {
        padding: 0;
      }

      .lista li + li {
        margin-top: 0;
      }

      .texto {
        gap: 4px;
      }

      .nome {
        font-size: var(--letra-media);
        color: var(--roxo-escuro);
      }

      .resumo {
        color: var(--texto-suave);
        font-size: var(--letra-texto);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaGuia {
  protected readonly artigos = INDICE_DO_GUIA;

  protected faixa(posicao: number): string {
    return FAIXAS_DO_GUIA[posicao % FAIXAS_DO_GUIA.length];
  }
}
