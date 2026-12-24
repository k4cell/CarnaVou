import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Anuncio } from '../anuncios/anuncio';
import { ESTILO_DAS_PAGINAS_DE_TEXTO } from '../sobre/contato';
import { ARTIGOS } from './artigos';
import { INDICE_DO_GUIA, acharResumo } from './indice';
import { Pedaco, pedacosDoTexto } from './texto';

/** Uma frase do artigo, com o negrito e os links (os do app abrem sem recarregar a página). */
@Component({
  selector: 'app-frase-do-guia',
  imports: [RouterLink],
  template: `@for (pedaco of pedacos(); track $index) {@if (pedaco.endereco && pedaco.interno) {<a [routerLink]="pedaco.endereco">{{ pedaco.texto }}</a>} @else if (pedaco.endereco) {<a [href]="pedaco.endereco" target="_blank" rel="noopener">{{ pedaco.texto }}</a>} @else if (pedaco.negrito) {<strong>{{ pedaco.texto }}</strong>} @else {{{ pedaco.texto }}}}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FraseDoGuia {
  readonly pedacos = input.required<Pedaco[]>();
}

/** Uma parte do artigo já cortada em pedaços: o título, o parágrafo ou os itens da lista. */
type ParteNaTela =
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'paragrafo'; frase: Pedaco[] }
  | { tipo: 'lista'; itens: Pedaco[][] };

/** Um artigo do guia (`/guia/:artigo`), com as fontes no fim e os outros artigos embaixo. */
@Component({
  selector: 'app-pagina-artigo',
  imports: [RouterLink, Anuncio, FraseDoGuia],
  template: `
    @if (resumo(); as resumo) {
      <article>
        <p class="chapeu"><a routerLink="/guia">Guia do carnaval</a></p>
        <h2 class="titulo">{{ resumo.titulo }}</h2>
        @if (conteudo(); as conteudo) {
          <p class="atualizado">Atualizado em {{ conteudo.atualizadoEm }}.</p>
        }

        @for (parte of partes(); track $index) {
          @switch (parte.tipo) {
            @case ('titulo') {
              <h3 class="secao">{{ parte.texto }}</h3>
            }
            @case ('paragrafo') {
              <p><app-frase-do-guia [pedacos]="parte.frase" /></p>
            }
            @case ('lista') {
              <ul>
                @for (item of parte.itens; track $index) {
                  <li><app-frase-do-guia [pedacos]="item" /></li>
                }
              </ul>
            }
          }
        }

        @if (fontes().length > 0) {
          <h3 class="secao">Fontes</h3>
          <ul class="fontes">
            @for (fonte of fontes(); track fonte.endereco) {
              <li><a [href]="fonte.endereco" target="_blank" rel="noopener">{{ fonte.nome }}</a></li>
            }
          </ul>
        }
        <p class="nao-oficial">
          O CarnaVou é independente e não tem vínculo com a Prefeitura nem com os blocos. Horários, lugares e
          regras podem mudar: na dúvida, siga as orientações de quem organiza a festa na rua.
        </p>
      </article>
      <app-anuncio />

      <h3 class="secao">Mais no guia</h3>
      <ul class="outros">
        @for (outro of outros(); track outro.id) {
          <li><a [routerLink]="['/guia', outro.id]">{{ outro.titulo }}</a></li>
        }
      </ul>
    } @else {
      <p class="caixa-vazia">Não achamos esse artigo. <a routerLink="/guia">Veja todos os artigos do guia</a>.</p>
    }
  `,
  styles: [
    ESTILO_DAS_PAGINAS_DE_TEXTO,
    `
      .chapeu {
        margin: 16px 0 0;
        font-size: var(--letra-texto);
        font-weight: 700;
      }

      .chapeu + .titulo {
        margin-top: 4px;
      }

      .fontes {
        font-size: var(--letra-texto);
        overflow-wrap: anywhere;
      }

      .nao-oficial {
        margin-top: 24px;
        color: var(--texto-suave);
        font-size: var(--letra-texto);
      }

      // Os links da lista com área de toque de 44 px de altura.
      .outros a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
      }

      .outros li + li {
        margin-top: 0;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaArtigo {
  /** O id do artigo, que vem do endereço. */
  readonly artigo = input<string>();

  protected readonly resumo = computed(() => acharResumo(this.artigo()));
  protected readonly conteudo = computed(() => {
    const id = this.resumo()?.id;
    return id ? ARTIGOS[id] : undefined;
  });

  protected readonly partes = computed<ParteNaTela[]>(() =>
    (this.conteudo()?.partes ?? []).map((parte) => {
      switch (parte.tipo) {
        case 'titulo':
          return parte;
        case 'paragrafo':
          return { tipo: 'paragrafo', frase: pedacosDoTexto(parte.texto) };
        case 'lista':
          return { tipo: 'lista', itens: parte.itens.map(pedacosDoTexto) };
      }
    }),
  );

  protected readonly fontes = computed(() => this.conteudo()?.fontes ?? []);
  protected readonly outros = computed(() => INDICE_DO_GUIA.filter((outro) => outro.id !== this.resumo()?.id));
}
