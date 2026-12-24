import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { criarBusca } from '../dados/busca';
import { LogoDoWhatsApp } from '../divulgacao/logo-do-whatsapp';
import { Relogio } from '../relogio/relogio';
import { Bilhete } from './bilhete';
import { ListaDaProgramacao } from './lista-da-programacao';
import { AbaDaProgramacao, MinhasProgramacoes, blocosDa } from './minhas-programacoes';
import { TAMANHO_DO_NOME, blocosParaEscolher, lerDoLink, whatsAppDaProgramacao } from './programacao';
import { CartaoDaPronta, PROGRAMACOES_PRONTAS, cartoesDasProntas } from './prontas';

/**
 * A aba Programação: os blocos em alta numa lista curta, como a que o povo manda no grupo, e a montagem da
 * própria programação. O "+" de cada linha põe o bloco no bilhete, que já fica nas minhas; a barra do pé da
 * tela mostra quantos já tem e abre a folha para dar o nome e mandar no WhatsApp. Quem recebe o link vê a
 * programação aqui.
 */
@Component({
  selector: 'app-pagina-programacao',
  imports: [Bilhete, ListaDaProgramacao, LogoDoWhatsApp, RouterLink],
  templateUrl: './pagina-programacao.html',
  styleUrl: './pagina-programacao.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaProgramacao {
  protected readonly minhas = inject(MinhasProgramacoes);
  private readonly relogio = inject(Relogio);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly fragmento = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });

  /** Só depois da primeira pintura, para ela sair igual à página pronta. */
  private readonly noNavegador = signal(false);

  protected readonly abas = computed<{ id: AbaDaProgramacao; nome: string }[]>(() => {
    const salvas = this.minhas.salvas().length;
    return [
      { id: 'alta', nome: 'Em alta' },
      { id: 'todos', nome: 'Todos' },
      { id: 'minhas', nome: salvas > 0 ? `Minhas (${salvas})` : 'Minhas' },
    ];
  });

  private readonly paraEscolher = computed(() => blocosParaEscolher(this.relogio.agora()));
  private readonly listaDasProntas = inject(PROGRAMACOES_PRONTAS);
  /** As programações prontas, como panfletos, em cima da lista dos blocos em alta. */
  protected readonly prontas = computed(() => cartoesDasProntas(this.listaDasProntas, this.relogio.agora()));
  /** As cores das faixas dos panfletos, uma depois da outra. */
  protected readonly coresDasProntas = ['roxo', 'azul', 'rosa', 'laranja'];
  protected readonly emAlta = computed(() => this.paraEscolher().filter((bloco) => bloco.emAlta));
  protected readonly achados = computed(() => {
    const busca = this.minhas.busca().trim();
    return busca ? this.paraEscolher().filter(criarBusca(busca, this.relogio.agora())) : this.paraEscolher();
  });

  protected readonly salvas = computed(() =>
    this.minhas.salvas().map((salva) => {
      const blocos = blocosDa(salva);
      return { ...salva, blocos, whatsApp: whatsAppDaProgramacao(salva.nome, blocos, this.relogio.agora()) };
    }),
  );

  /** A programação que chegou por um link. */
  protected readonly recebida = computed(() => (this.noNavegador() ? lerDoLink(this.fragmento()) : null));

  protected readonly quantos = computed(() => {
    const quantos = this.minhas.blocosDoBilhete().length;
    return quantos === 1 ? '1 bloco' : `${quantos} blocos`;
  });
  protected readonly bilheteAberto = signal(false);
  /** A salva em que a pessoa tocou em "Apagar" uma vez: o segundo toque apaga. */
  protected readonly apagando = signal(0);
  /** A salva cujo nome está sendo trocado (o lápis). */
  protected readonly renomeando = signal(0);
  protected readonly tamanhoDoNome = TAMANHO_DO_NOME;
  private readonly barra = viewChild<ElementRef<HTMLButtonElement>>('barra');
  private readonly campoDoNome = viewChild<ElementRef<HTMLInputElement>>('campoDoNome');

  constructor() {
    afterNextRender(() => {
      this.minhas.iniciar();
      this.noNavegador.set(true);
    });
  }

  protected escolherAba(aba: AbaDaProgramacao): void {
    this.minhas.aba.set(aba);
    this.apagando.set(0);
  }

  protected aoBuscar(evento: Event): void {
    this.minhas.busca.set((evento.target as HTMLInputElement).value);
  }

  protected fecharOBilhete(): void {
    this.bilheteAberto.set(false);
    this.barra()?.nativeElement.focus();
  }

  protected verNasMinhas(): void {
    this.bilheteAberto.set(false);
    this.escolherAba('minhas');
    window.scrollTo({ top: 0 });
  }

  /** O lápis vira o campo do nome, já com o texto escolhido, para a pessoa só digitar o novo. */
  protected comecarONome(id: number): void {
    this.renomeando.set(id);
    afterNextRender(() => this.campoDoNome()?.nativeElement.select(), { injector: this.injector });
  }

  /** O Enter ou o toque fora guardam o nome (vazio, fica o que era) e o foco volta para o lápis. */
  protected terminarONome(id: number, evento: Event): void {
    if (this.renomeando() !== id) {
      return;
    }
    this.minhas.renomear(id, (evento.target as HTMLInputElement).value);
    this.cancelarONome(id);
  }

  protected cancelarONome(id: number): void {
    this.renomeando.set(0);
    afterNextRender(() => document.getElementById(`lapis-${id}`)?.focus(), { injector: this.injector });
  }

  protected mudar(id: number): void {
    this.minhas.mudar(id);
    this.bilheteAberto.set(true);
  }

  protected apagar(id: number): void {
    if (this.apagando() === id) {
      this.minhas.apagar(id);
      this.apagando.set(0);
    } else {
      this.apagando.set(id);
    }
  }

  /** Guarda a que chegou pelo link nas minhas e tira ela do endereço, para não aparecer de novo ao voltar. */
  /** Salva a pronta nas minhas, com o nome dela, para a pessoa mudar e mandar. */
  protected usarPronta(pronta: CartaoDaPronta): void {
    this.minhas.guardar(
      pronta.titulo,
      pronta.blocos.map((bloco) => bloco.id),
    );
    this.escolherAba('minhas');
  }

  protected async guardarARecebida(): Promise<void> {
    const recebida = this.recebida();
    if (recebida) {
      this.minhas.guardar(
        recebida.nome,
        recebida.blocos.map((bloco) => bloco.id),
      );
      this.escolherAba('minhas');
      await this.tirarDoEndereco();
    }
  }

  protected async tirarDoEndereco(): Promise<void> {
    await this.router.navigate(['/programacao'], { queryParamsHandling: 'preserve', replaceUrl: true });
  }
}
