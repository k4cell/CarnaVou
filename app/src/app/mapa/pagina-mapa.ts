import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AbasDoDia } from '../abas/abas-do-dia';
import { APARELHO } from '../aparelho/aparelho';
import { concentracoesDaAba, concentracoesDaNoite } from '../dados/concentracoes';
import { itinerarioDoBloco } from '../dados/itinerario';
import { LUGARES_DO_AFTER } from '../dados/lugares-do-after';
import { FiltroDeDia } from '../filtro/filtro-de-dia';
import { avisoDoProblema } from '../localizacao/avisos';
import { distanciaEmMetros, fraseDaDistancia } from '../localizacao/distancia';
import { ExplicacaoDaLocalizacao } from '../localizacao/explicacao-da-localizacao';
import { Localizacao } from '../localizacao/localizacao';
import { Relogio } from '../relogio/relogio';
import { ZonaTag } from '../zona/zona-tag';
import { avisosDoDesfile, blocosDoCartao } from './blocos-do-cartao';
import { CartaoArrastavel, TamanhoDoCartao } from './cartao-arrastavel';
import { estaNaGrandeSP } from './limites';
import { linksDeIr } from './links';
import { MapaBase, PontoNoMapa, TrajetoNoMapa } from './mapa-base';
import { listaPertoDeVoce, listaPertoNoAfter } from './perto-de-voce';
import { PONTOS_DO_AFTER, pontoDoLugarDoAfter } from './pontos-do-after';

/** O que o mapa mostra: tudo, só os blocos ou só os bares e pontos de encontro do After. */
export type OQueOMapaMostra = 'tudo' | 'blocos' | 'after';
const OPCOES_DO_MAPA: readonly { id: OQueOMapaMostra; nome: string }[] = [
  { id: 'tudo', nome: 'Tudo' },
  { id: 'blocos', nome: 'Blocos' },
  { id: 'after', nome: 'After' },
];

const AVISOS = {
  procurando: 'Procurando você…',
  foraDeSaoPaulo:
    'Você parece estar fora da Grande São Paulo, então não aparece neste mapa. A distância até cada lugar aparece nos cartões.',
};

/**
 * A aba Mapa: onde se concentram os blocos da aba escolhida (Hoje, Amanhã ou Geral), como pontos
 * no mapa, e o botão "onde estou". Tocando num ponto, aparece a linha por onde o bloco passa e
 * um cartão com os blocos dali. A localização só é pedida quando a pessoa toca em "onde estou";
 * achando a pessoa, aparecem os blocos rolando perto dela.
 *
 * Vindo do After, o mapa mostra o After de hoje: os bares e pontos de encontro e os blocos da noite.
 */
@Component({
  selector: 'app-pagina-mapa',
  imports: [AbasDoDia, CartaoArrastavel, ExplicacaoDaLocalizacao, MapaBase, RouterLink, ZonaTag],
  templateUrl: './pagina-mapa.html',
  styleUrl: './pagina-mapa.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaMapa {
  /** Vem do endereço (`/mapa?lugar=ibirapuera`): abre o mapa no próximo bloco desse lugar. */
  readonly lugar = input<string | undefined>();
  /** Vem do endereço (`/mapa?bloco=pipoca-da-rainha`): abre o mapa já nesse bloco. */
  readonly bloco = input<string | undefined>();
  /**
   * Vem do endereço: `/mapa?after=sim` mostra o After de hoje (os bares e os blocos da noite), e
   * `/mapa?after=beco-do-batman` abre o mapa já nesse lugar.
   */
  readonly after = input<string | undefined>();

  private readonly filtro = inject(FiltroDeDia);
  private readonly localizacao = inject(Localizacao);
  private readonly relogio = inject(Relogio);

  private readonly mapa = viewChild(MapaBase);
  private readonly aparelho = inject(APARELHO);
  private readonly botaoOndeEstou = viewChild.required<ElementRef<HTMLButtonElement>>('botaoOndeEstou');

  /** O ponto em que a pessoa tocou. */
  private readonly escolhido = signal<string | null>(null);
  /**
   * O bar escolhido, quando a pessoa veio de um bar da lista do After e o ponto dele junta alguns:
   * minimizado, o cartão mostra só ele, e os botões de ir levam até ele.
   */
  private readonly lugarDoAfter = signal<string | null>(null);
  private readonly avisoFechado = signal(false);

  /**
   * O tamanho do cartão: pequeno (o nome, o lugar e os botões), aberto (mostrando tudo) ou minimizado
   * (só o nome e os botões de ir, para a pessoa ver o pino sem perder o ponto escolhido).
   */
  protected readonly tamanho = signal<TamanhoDoCartao>('pequeno');

  /** A tela que explica a localização está aberta? */
  protected readonly explicando = signal(false);
  /** A lista "Perto de você" foi fechada no ×? Ela volta no próximo "onde estou". */
  private readonly pertoFechado = signal(false);

  protected readonly opcoesDoMapa = OPCOES_DO_MAPA;
  /** O filtro de baixo: tudo, só os blocos ou só o After. */
  protected readonly mostrar = signal<OQueOMapaMostra>('tudo');

  /** O mapa está mostrando o After de hoje, e não os blocos da aba? */
  protected readonly modoAfter = computed(() => this.after() !== undefined);

  protected readonly vazio = computed(
    () => !this.modoAfter() && this.mostrar() !== 'after' && this.filtro.cartoes().length === 0,
  );
  protected readonly mensagemVazia = this.filtro.mensagemVazia;

  protected readonly voce = this.localizacao.posicao;
  protected readonly procurando = computed(() => this.localizacao.estado() === 'procurando');

  /**
   * Onde se concentram os blocos da aba (ou, no After, os da noite de hoje): blocos que se
   * concentram no mesmo lugar dividem o ponto.
   */
  private readonly concentracoes = computed(() =>
    this.modoAfter()
      ? concentracoesDaNoite(this.relogio.agora())
      : concentracoesDaAba(this.filtro.ativa(), this.relogio.agora()),
  );

  protected readonly pontos = computed<PontoNoMapa[]>(() => [
    ...(this.mostrar() === 'after' ? [] : this.concentracoes()).map(({ id, local, blocos, lat, lng }) => ({
      id,
      nome: blocos.length === 1 ? blocos[0].nome : `${blocos[0].nome} e mais ${blocos.length - 1}`,
      lat,
      lng,
      zona: local.zona,
      quantos: blocos.length,
    })),
    // Os bares e pontos de encontro do After ficam sempre no mapa. Fora do After, o mapa enquadra só
    // os blocos da aba: os bares estão lá, mas não mudam o zoom.
    ...(this.mostrar() === 'blocos' ? [] : PONTOS_DO_AFTER).map(({ ponto, nome, lat, lng, zona, lugares }) => ({
      id: ponto,
      nome,
      lat,
      lng,
      zona,
      after: true,
      quantos: lugares.length,
      foraDoEnquadramento: !this.modoAfter(),
    })),
  ]);

  /** O ponto do After escolhido: um bar ou ponto de encontro, ou alguns, pertinho um do outro. */
  protected readonly pontoDoAfter = computed(() => PONTOS_DO_AFTER.find((ponto) => ponto.ponto === this.escolhido()));

  /** O ponto escolhido, se ele ainda está na aba de agora (trocar de aba pode tirá-lo). */
  protected readonly cartao = computed(() => {
    const ponto = this.concentracoes().find((candidato) => candidato.id === this.escolhido());
    if (!ponto) {
      return undefined;
    }
    const [primeiro] = ponto.blocos;
    return {
      ...ponto,
      // O nome que vai para o Uber: o do bloco ou, num ponto de vários blocos, o do lugar.
      titulo: ponto.blocos.length === 1 ? primeiro.nome : ponto.local.nome,
      itinerario: itinerarioDoBloco(primeiro.id),
      desfiles: avisosDoDesfile(ponto.blocos, this.relogio.agora()),
    };
  });

  /** Só aparece a linha do ponto escolhido: com todas juntas, o mapa vira um emaranhado. */
  protected readonly trajetos = computed<TrajetoNoMapa[]>(() => {
    const ponto = this.cartao();
    if (!ponto) {
      return [];
    }
    return ponto.trajetos.flatMap(({ linha }) => (linha ? [{ id: ponto.id, zona: ponto.local.zona, linha }] : []));
  });

  /** Os blocos do ponto escolhido (veja blocos-do-cartao.ts). */
  protected readonly blocos = computed(() => {
    const ponto = this.cartao();
    return ponto
      ? blocosDoCartao(ponto.blocos, this.relogio.agora(), this.modoAfter() ? 'hoje' : this.filtro.ativa())
      : { destaque: [], outros: [], escondidos: 0, mais: 0 };
  });

  /** O bar escolhido, se ele está no ponto do After aberto. */
  private readonly barEscolhido = computed(() =>
    this.pontoDoAfter()?.lugares.find((lugar) => lugar.id === this.lugarDoAfter()),
  );

  /**
   * Os lugares no cartão do After. Minimizado, um só: o bar escolhido ou, sem ele (quem tocou no
   * pino), o primeiro do ponto.
   */
  protected readonly lugaresNoCartao = computed(() => {
    const doAfter = this.pontoDoAfter();
    if (!doAfter) {
      return [];
    }
    return this.tamanho() === 'minimizado' ? [this.barEscolhido() ?? doAfter.lugares[0]] : doAfter.lugares;
  });

  protected readonly links = computed(() => {
    const ponto = this.cartao();
    if (ponto) {
      return linksDeIr(ponto.lat, ponto.lng, ponto.titulo);
    }
    const alvo = this.barEscolhido() ?? this.pontoDoAfter();
    return alvo ? linksDeIr(alvo.lat, alvo.lng, alvo.nome) : undefined;
  });

  /** "A 1,2 km de você, uns 25 min a pé.", se a pessoa já mostrou onde está. */
  protected readonly distancia = computed(() => {
    const voce = this.voce();
    const alvo = this.cartao() ?? this.pontoDoAfter();
    return voce && alvo ? fraseDaDistancia(distanciaEmMetros(voce, alvo)) : null;
  });

  /**
   * Depois do "onde estou", os blocos que o CarnaVou recomenda: os que estão rolando perto da
   * pessoa (os grandes ganham peso). No After, os lugares e os blocos da noite mais perto. A lista
   * some enquanto o cartão de um ponto está aberto.
   */
  protected readonly perto = computed(() => {
    const voce = this.voce();
    const agora = this.relogio.agora();
    const achou = this.localizacao.estado() === 'ligada' && voce && estaNaGrandeSP(voce.lat, voce.lng);
    if (!achou || !agora || this.pertoFechado() || this.cartao() || this.pontoDoAfter()) {
      return null;
    }
    // Com o filtro After, a lista também fica só com os bares e pontos de encontro.
    const mostrar = this.mostrar();
    if (this.modoAfter() || mostrar === 'after') {
      return listaPertoNoAfter(
        voce,
        agora,
        mostrar === 'after' ? [] : this.concentracoes(),
        mostrar === 'blocos' ? [] : LUGARES_DO_AFTER,
      );
    }
    return listaPertoDeVoce(voce, agora);
  });

  /** O que dizer sobre a localização. O aviso de "procurando" não pode ser fechado. */
  protected readonly aviso = computed<string | null>(() => {
    const estado = this.localizacao.estado();
    if (estado === 'procurando') {
      return AVISOS.procurando;
    }
    if (this.avisoFechado()) {
      return null;
    }
    if (estado === 'ligada') {
      const voce = this.voce();
      return voce && !estaNaGrandeSP(voce.lat, voce.lng) ? AVISOS.foraDeSaoPaulo : null;
    }
    const problema = avisoDoProblema(estado, this.aparelho);
    // Quando o celular não deixa, o aviso lembra que o mapa funciona do mesmo jeito.
    return problema && estado === 'negada' ? `${problema} O mapa continua funcionando.` : problema;
  });

  constructor() {
    // Quem chega por "Ver no mapa" já vê o ponto do bloco (ou o do próximo bloco do lugar). Se ele
    // não está na aba de agora (não tem bloco hoje, por exemplo), o mapa passa para a Geral.
    // Quem chega pelo After vê o lugar pedido e, se tocou em "Onde estou", é procurado aqui.
    // Espera saber o dia de hoje (ele só chega depois da primeira pintura) e faz isso uma vez por
    // pedido, para não brigar com a aba que a pessoa escolher depois.
    let pedidoJaAberto: string | undefined;
    effect(() => {
      const bloco = this.bloco();
      const lugar = this.lugar();
      const after = this.after();
      const pedido = bloco
        ? `bloco:${bloco}`
        : lugar
          ? `lugar:${lugar}`
          : after !== undefined
            ? `after:${after}`
            : undefined;
      if (!pedido || !this.relogio.agora() || pedido === pedidoJaAberto) {
        return;
      }
      pedidoJaAberto = pedido;
      untracked(() => {
        this.mostrar.set('tudo');
        if (!bloco && !lugar) {
          this.escolhido.set(pontoDoLugarDoAfter(after ?? '')?.ponto ?? null);
          this.lugarDoAfter.set(after && after !== 'sim' ? after : null);
          this.mostrarPequeno();
          if (this.localizacao.veioDeUmToque()) {
            void this.ondeEstou();
          }
          return;
        }
        const acharOPonto = () =>
          this.concentracoes().find((ponto) =>
            bloco ? ponto.blocos.some((candidato) => candidato.id === bloco) : ponto.local.id === lugar,
          );
        if (!acharOPonto()) {
          this.filtro.escolher('geral');
        }
        this.escolhido.set(acharOPonto()?.id ?? null);
        this.mostrarPequeno();
      });
    });
  }

  protected escolher(id: string, lugarDoAfter: string | null = null): void {
    // Escolher o que o filtro esconde (pela lista "Perto de você") volta a mostrar tudo.
    const doAfter = PONTOS_DO_AFTER.some((ponto) => ponto.ponto === id);
    if (this.mostrar() === (doAfter ? 'blocos' : 'after')) {
      this.mostrar.set('tudo');
    }
    this.escolhido.set(id);
    this.lugarDoAfter.set(lugarDoAfter);
    this.mostrarPequeno();
  }

  /** O filtro de baixo. O cartão do que sumiu do mapa fecha. */
  protected mostrarSo(oQue: OQueOMapaMostra): void {
    this.mostrar.set(oQue);
    if ((oQue === 'after' && this.cartao()) || (oQue === 'blocos' && this.pontoDoAfter())) {
      this.fechar();
    }
  }

  protected fechar(): void {
    this.escolhido.set(null);
    this.lugarDoAfter.set(null);
    this.mostrarPequeno();
  }

  /** O cartão no tamanho de quando abre: nem minimizado nem aberto. */
  protected mostrarPequeno(): void {
    this.tamanho.set('pequeno');
  }

  /**
   * Um item da lista "Perto de você": abre o cartão dele, na aba Hoje (a lista é de hoje). Num bar do
   * After, lembra qual foi.
   */
  protected escolherPerto(ponto: string, id: string): void {
    if (!this.modoAfter()) {
      this.filtro.escolher('hoje');
    }
    this.escolher(ponto, id.startsWith('after:') ? id.slice('after:'.length) : null);
  }

  protected fecharPerto(): void {
    this.pertoFechado.set(true);
  }

  /** A pessoa tocou em "onde estou": explica antes, se o celular ainda vai perguntar. */
  protected async ondeEstou(): Promise<void> {
    if (this.procurando()) {
      return;
    }
    this.avisoFechado.set(false);
    this.pertoFechado.set(false);
    const passo = await this.localizacao.proximoPasso();
    if (passo === 'explicar') {
      this.explicando.set(true);
    } else if (passo === 'procurar') {
      await this.procurar();
    }
  }

  protected async continuar(): Promise<void> {
    this.fecharAExplicacao();
    await this.procurar();
  }

  protected agoraNao(): void {
    this.fecharAExplicacao();
  }

  protected fecharOAviso(): void {
    this.avisoFechado.set(true);
  }

  private fecharAExplicacao(): void {
    this.explicando.set(false);
    this.botaoOndeEstou().nativeElement.focus();
  }

  /** Procura a pessoa e, achando dentro da Grande São Paulo, leva o mapa até ela. */
  private async procurar(): Promise<void> {
    await this.localizacao.procurar();
    const voce = this.localizacao.posicao();
    if (this.localizacao.estado() === 'ligada' && voce && estaNaGrandeSP(voce.lat, voce.lng)) {
      this.mapa()?.irPara(voce.lat, voce.lng);
    }
  }
}
