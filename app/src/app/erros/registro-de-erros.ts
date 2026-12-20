import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ErrorHandler, Injectable, InjectionToken, PLATFORM_ID, inject, isDevMode } from '@angular/core';

import { version } from '../../../package.json';

/** O que vai para o site quando o app dá erro. Nada que identifique a pessoa. */
export interface RelatorioDeErro {
  versao: string;
  /** Só o caminho da página, sem o que vem depois do "?". */
  pagina: string;
  mensagem: string;
  pilha: string;
  navegador: string;
}

/**
 * Quem recebe é o Worker do site (worker/index.js), na raiz do carnavou.app. Relativo, para valer
 * também quando o site é montado numa pasta.
 */
const ENDERECO = 'erros';

/** Num erro que se repete em todo toque, o celular não fica mandando relatório sem parar. */
const MAXIMO_POR_VISITA = 5;

/** Erros que não são do app: extensões do navegador e o aviso inofensivo do ResizeObserver. */
const NAO_SAO_DO_APP = [/ResizeObserver loop/, /(chrome|moz|safari(-web)?)-extension:\/\//];

const cortar = (texto: string, tamanho: number) => (texto.length > tamanho ? `${texto.slice(0, tamanho)}…` : texto);

function descrever(erro: unknown): { mensagem: string; pilha: string } {
  if (erro instanceof Error) {
    return { mensagem: `${erro.name}: ${erro.message}`, pilha: erro.stack ?? '' };
  }
  return { mensagem: typeof erro === 'string' ? erro : String(erro), pilha: '' };
}

/** Manda o relatório sem esperar resposta. Só no site publicado; no `ng serve` e nos testes, não manda. */
export const ENVIAR_RELATORIO = new InjectionToken<(relatorio: RelatorioDeErro) => void>('ENVIAR_RELATORIO', {
  providedIn: 'root',
  factory: () => {
    const janela = inject(DOCUMENT).defaultView;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(janela?.location.hostname ?? '');
    if (isDevMode() || !isPlatformBrowser(inject(PLATFORM_ID)) || local || !janela?.navigator.sendBeacon) {
      return () => undefined;
    }
    return (relatorio) => {
      janela.navigator.sendBeacon(ENDERECO, JSON.stringify(relatorio));
    };
  },
});

/**
 * Mostra o erro no console, como o Angular já fazia, e manda um relatório curto para o site: assim um
 * erro que só acontece num celular, no meio do carnaval, chega até a gente. Cada erro vai uma vez por
 * visita, e no máximo cinco. O registro nunca pode, ele mesmo, quebrar o app.
 */
@Injectable()
export class RegistroDeErros extends ErrorHandler {
  private readonly enviar = inject(ENVIAR_RELATORIO);
  private readonly documento = inject(DOCUMENT);
  private readonly jaEnviados = new Set<string>();

  override handleError(erro: unknown): void {
    super.handleError(erro);
    try {
      this.registrar(erro);
    } catch {
      // Sem relatório desta vez.
    }
  }

  private registrar(erro: unknown): void {
    const { mensagem, pilha } = descrever(erro);
    if (
      !mensagem ||
      this.jaEnviados.has(mensagem) ||
      this.jaEnviados.size >= MAXIMO_POR_VISITA ||
      NAO_SAO_DO_APP.some((padrao) => padrao.test(mensagem) || padrao.test(pilha))
    ) {
      return;
    }
    this.jaEnviados.add(mensagem);
    const janela = this.documento.defaultView;
    this.enviar({
      versao: version,
      pagina: cortar(janela?.location.pathname ?? '', 200),
      mensagem: cortar(mensagem, 300),
      pilha: cortar(pilha, 2000),
      navegador: cortar(janela?.navigator.userAgent ?? '', 300),
    });
  }
}
