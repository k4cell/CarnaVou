import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, output, viewChild } from '@angular/core';

import { LogoDoWhatsApp } from '../divulgacao/logo-do-whatsapp';
import { Relogio } from '../relogio/relogio';
import { ListaDaProgramacao } from './lista-da-programacao';
import { MinhasProgramacoes } from './minhas-programacoes';
import { TAMANHO_DO_NOME, whatsAppDaProgramacao } from './programacao';

/**
 * O bilhete: a programação que está sendo montada, numa folha que sobe do pé da tela. Aqui a pessoa dá o
 * nome, tira o que não quer e manda no grupo. Não tem botão de salvar: ela já está nas minhas.
 */
@Component({
  selector: 'app-bilhete',
  imports: [ListaDaProgramacao, LogoDoWhatsApp],
  template: `
    <div class="folha">
      <div class="alto">
        <h2 id="titulo-do-bilhete">Sua programação</h2>
        <button type="button" class="nova" aria-label="Nova programação" (click)="comecarOutra()">Nova</button>
        <button #botaoDeFechar type="button" class="fechar" aria-label="Fechar" (click)="fechar.emit()">
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <p class="salva-sozinha">Fica salva sozinha em Minhas.</p>
      <input
        class="nome"
        type="text"
        placeholder="Dê um nome (opcional)"
        aria-label="Nome da programação"
        autocomplete="off"
        enterkeyhint="done"
        [maxLength]="tamanhoDoNome"
        [value]="minhas.bilhete().nome"
        (input)="darNome($event)"
      />
      <app-lista-da-programacao
        class="lista-do-bilhete"
        botao="tirar"
        [blocos]="minhas.blocosDoBilhete()"
        [comHora]="true"
        (tocou)="tirar($event)"
      />
      <div class="acoes">
        <button type="button" class="botao botao-principal" (click)="verNasMinhas.emit()">Ver nas minhas</button>
        <a class="botao whatsapp" [href]="whatsApp()" target="_blank" rel="noopener">
          <app-logo-do-whatsapp />
          Mandar no WhatsApp
        </a>
      </div>
    </div>
  `,
  styles: `
    // Cobre a tela toda, menu incluído, e escurece o fundo.
    :host {
      position: fixed;
      inset: 0;
      z-index: 40;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      background: color-mix(in srgb, var(--noite) 60%, transparent);
    }

    .folha {
      display: flex;
      flex-direction: column;
      width: 100%;
      max-width: 640px;
      max-height: 88vh;
      max-height: 88dvh;
      padding: 8px 16px calc(16px + env(safe-area-inset-bottom));
      border-radius: var(--canto-grande) var(--canto-grande) 0 0;
      background: var(--cartao);
    }

    .alto {
      display: flex;
      align-items: center;

      h2 {
        flex: 1;
        margin: 0;
        color: var(--roxo-escuro);
        font-size: var(--letra-media);
      }
    }

    .nova,
    .fechar {
      min-width: 44px;
      min-height: 44px;
      padding: 0 8px;
      border: 0;
      background: none;
      color: var(--texto-suave);
      font: inherit;
      font-weight: 700;
      cursor: pointer;

      &:focus-visible {
        outline: 3px solid var(--texto);
        outline-offset: -3px;
        border-radius: var(--canto-pequeno);
      }
    }

    .fechar {
      margin-right: -10px;
      font-size: 1.75rem;
      line-height: 1;
    }

    .salva-sozinha {
      margin: 0;
      color: var(--texto-suave);
      font-size: var(--letra-pequena);
    }

    // 16px de letra: com menos, o iPhone aproxima a tela ao tocar no campo.
    .nome {
      flex: none;
      min-height: 44px;
      margin: 8px 0 12px;
      padding: 0 14px;
      border: 1px solid var(--borda);
      border-radius: var(--canto-do-cartao);
      background: var(--cartao);
      color: var(--texto);
      font: inherit;
      font-size: var(--letra-texto);

      &:focus-visible {
        outline: 3px solid var(--roxo);
        outline-offset: -1px;
      }
    }

    // Só a lista rola: o nome e os botões ficam sempre à vista.
    .lista-do-bilhete {
      flex: 0 1 auto;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding-right: 10px;
    }

    .acoes {
      display: flex;
      flex: none;
      gap: 8px;
      margin-top: 12px;

      .botao {
        gap: 8px;
        min-height: 48px;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
      }

      .botao-principal {
        flex: 1 1 0;
      }

      .whatsapp {
        flex: 2 1 0;
        border-color: var(--whatsapp);
        background: var(--whatsapp);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'titulo-do-bilhete',
    '(click)': 'tocouFora($event)',
    '(keydown.escape)': 'fechar.emit()',
    '(keydown.tab)': 'prenderOFoco($event, false)',
    '(keydown.shift.tab)': 'prenderOFoco($event, true)',
  },
})
export class Bilhete {
  protected readonly minhas = inject(MinhasProgramacoes);
  private readonly relogio = inject(Relogio);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly botaoDeFechar = viewChild.required<ElementRef<HTMLButtonElement>>('botaoDeFechar');

  protected readonly tamanhoDoNome = TAMANHO_DO_NOME;

  readonly fechar = output<void>();
  readonly verNasMinhas = output<void>();

  protected readonly whatsApp = computed(() =>
    whatsAppDaProgramacao(this.minhas.bilhete().nome.trim(), this.minhas.blocosDoBilhete(), this.relogio.agora()),
  );

  constructor() {
    afterNextRender(() => this.botaoDeFechar().nativeElement.focus());
  }

  protected darNome(evento: Event): void {
    this.minhas.darNome((evento.target as HTMLInputElement).value);
  }

  /** Tirou o último bloco: não sobrou programação, e a folha fecha. */
  protected tirar(id: string): void {
    this.minhas.trocar(id);
    if (this.minhas.bilhete().blocos.length === 0) {
      this.fechar.emit();
    } else {
      // O botão tocado saiu da tela: o foco não pode se perder fora da folha.
      this.botaoDeFechar().nativeElement.focus();
    }
  }

  /** A que estava sendo montada fica nas minhas; o próximo "+" começa outra. */
  protected comecarOutra(): void {
    this.minhas.nova();
    this.fechar.emit();
  }

  protected tocouFora(evento: Event): void {
    if (evento.target === this.elemento) {
      this.fechar.emit();
    }
  }

  /** Com a folha aberta, o Tab só anda dentro dela. */
  protected prenderOFoco(evento: Event, voltando: boolean): void {
    const focaveis = this.elemento.querySelectorAll<HTMLElement>('a[href], button, input');
    const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
    if (document.activeElement === (voltando ? primeiro : ultimo)) {
      evento.preventDefault();
      (voltando ? ultimo : primeiro).focus();
    }
  }
}
