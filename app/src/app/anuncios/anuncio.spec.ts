import { TestBed } from '@angular/core/testing';

import { Anuncio } from './anuncio';
import { ANUNCIOS, ConfiguracaoDosAnuncios } from './anuncios';

const LIGADOS: ConfiguracaoDosAnuncios = { ligados: true, conta: 'ca-pub-123', bloco: '456', naoPersonalizados: true };

describe('Anuncio', () => {
  const scriptsDoGoogle = () => document.head.querySelectorAll('script[src*="googlesyndication"]');

  afterEach(() => {
    scriptsDoGoogle().forEach((script) => script.remove());
    delete window.adsbygoogle;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function montar(configuracao?: ConfiguracaoDosAnuncios) {
    TestBed.configureTestingModule({
      providers: configuracao ? [{ provide: ANUNCIOS, useValue: configuracao }] : [],
    });
    const fixture = TestBed.createComponent(Anuncio);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('desligado (até o AdSense aprovar), não mostra nada nem baixa nada do Google', async () => {
    const tela = await montar();
    expect(TestBed.inject(ANUNCIOS).ligados).toBe(false);
    expect(tela.querySelector('ins')).toBeNull();
    expect(tela.textContent?.trim()).toBe('');
    expect(scriptsDoGoogle()).toHaveLength(0);
  });

  it('na primeira tela, não entra', async () => {
    const tela = await montar(LIGADOS);
    expect(tela.classList.contains('visivel')).toBe(false);
    expect(scriptsDoGoogle()).toHaveLength(0);
  });

  it('mais para baixo, só carrega quando a pessoa chega perto, e pede anúncio não personalizado', async () => {
    let chegarPerto = () => undefined as void;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(aoVer: (vistos: { isIntersecting: boolean }[]) => void) {
          chegarPerto = () => aoVer([{ isIntersecting: true }]);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000 } as DOMRect);

    const tela = await montar(LIGADOS);
    const espaco = tela.querySelector('ins')!;
    expect(espaco.getAttribute('data-ad-client')).toBe('ca-pub-123');
    expect(espaco.getAttribute('data-ad-slot')).toBe('456');
    expect(scriptsDoGoogle()).toHaveLength(0);

    chegarPerto();
    await Promise.resolve();
    TestBed.tick();
    expect(scriptsDoGoogle()).toHaveLength(1);
    expect(scriptsDoGoogle()[0].getAttribute('src')).toContain('client=ca-pub-123');
    expect(window.adsbygoogle).toHaveLength(1);
    expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(1);
    expect(tela.classList.contains('visivel')).toBe(true);
    expect(tela.textContent).toContain('Publicidade');
  });
});
