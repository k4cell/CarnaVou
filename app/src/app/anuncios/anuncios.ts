import { InjectionToken } from '@angular/core';

/**
 * Os anúncios do Google AdSense. Ficam desligados até o AdSense aprovar o site: desligados, o app não
 * baixa nada do Google, o espaço do anúncio não aparece e a Privacidade diz que não tem propaganda.
 *
 * Para ligar:
 * 1. criar no AdSense um bloco de anúncio de display, responsivo, e pôr o número dele em `BLOCO`;
 * 2. trocar `LIGADOS` para `true`;
 * 3. subir a data da Privacidade (`TEXTOS_ATUALIZADOS_EM`, em sobre/contato.ts). O texto dela muda
 *    sozinho, porque lê esta mesma configuração.
 */
export interface ConfiguracaoDosAnuncios {
  ligados: boolean;
  /** A conta do AdSense, a mesma da metatag do index.html e do ads.txt. */
  conta: string;
  /** O número do bloco de anúncio (data-ad-slot), criado no AdSense. */
  bloco: string;
  /**
   * Anúncios não personalizados: o Google não usa o histórico da pessoa para escolher o anúncio. Pagam
   * menos, mas pedem menos cuidado com a LGPD.
   */
  naoPersonalizados: boolean;
}

const LIGADOS: boolean = false;
const CONTA = 'ca-pub-5202660045987544';
const BLOCO: string = '';

export const ANUNCIOS = new InjectionToken<ConfiguracaoDosAnuncios>('ANUNCIOS', {
  providedIn: 'root',
  factory: () => ({ ligados: LIGADOS && BLOCO !== '', conta: CONTA, bloco: BLOCO, naoPersonalizados: true }),
});
