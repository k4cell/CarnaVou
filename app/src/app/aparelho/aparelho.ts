import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

/** O que importa saber do aparelho. Nos testes, é trocado por um falso. */
export interface Aparelho {
  /** O app já está instalado e foi aberto pelo ícone? */
  instalado: boolean;
  /**
   * iPhone ou iPad: lá o navegador não tem botão de instalar (só o "Adicionar à Tela de Início"), e a
   * localização se libera por caminhos próprios.
   */
  ehIphone: boolean;
  /**
   * O navegador que fica dentro de outro app (Instagram, TikTok, Facebook…), onde o link costuma ser
   * aberto: ali não dá para instalar, e a localização depende da permissão daquele app.
   */
  dentroDeOutroApp: boolean;
  /** É o app da loja (Google Play ou App Store), e não o site: tem as permissões próprias dele. */
  daLoja?: boolean;
}

/** Os apps que abrem o link no navegador deles, pelo que eles escrevem no nome do navegador. */
const APPS_COM_NAVEGADOR_PROPRIO = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|musical_ly|Bytedance|TikTok|Snapchat|LinkedInApp|Line\/|Twitter|WhatsApp/i;

/**
 * Se o navegador é o de dentro de outro app. No Android, a tela de navegador embutida diz "wv"; no
 * iPhone, ela não diz "Safari/" (o Safari e os navegadores de verdade, como o Chrome do iPhone, dizem).
 */
export function ehNavegadorDeDentroDeApp(agente: string, ehIphone: boolean): boolean {
  return APPS_COM_NAVEGADOR_PROPRIO.test(agente) || /; wv\)/.test(agente) || (ehIphone && !/Safari\//.test(agente));
}

export const APARELHO = new InjectionToken<Aparelho>('APARELHO', {
  providedIn: 'root',
  factory: () => {
    const janela = inject(DOCUMENT).defaultView;
    const navegador = janela?.navigator as (Navigator & { standalone?: boolean }) | undefined;
    const agente = navegador?.userAgent ?? '';
    const instalado = !!janela?.matchMedia?.('(display-mode: standalone)').matches || navegador?.standalone === true;
    // O iPad novo diz que é um Mac; o toque entrega.
    const ehIphone = /iphone|ipad|ipod/i.test(agente) || (/macintosh/i.test(agente) && (navegador?.maxTouchPoints ?? 0) > 1);
    return {
      instalado,
      ehIphone,
      // O app instalado no iPhone também não diz "Safari/", mas não está dentro de outro app.
      dentroDeOutroApp: !!agente && !instalado && ehNavegadorDeDentroDeApp(agente, ehIphone),
    };
  },
});
