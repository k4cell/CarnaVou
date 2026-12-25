import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

const celular = vi.hoisted(() => ({
  posicao: vi.fn(),
  permissao: vi.fn(),
  compartilhar: vi.fn(),
}));
vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }));
vi.mock('@capacitor/geolocation', () => ({
  Geolocation: { getCurrentPosition: celular.posicao, checkPermissions: celular.permissao },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: celular.compartilhar } }));

import { COMPARTILHAR } from '../copiar-link/copiar-link';
import { Localizacao } from '../localizacao/localizacao';
import { PROVEDORES_DA_LOJA } from './loja-no-app';

describe('o app da loja', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    // Os dados do site têm o teste deles (dados-do-site.spec.ts): aqui, sem internet.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Sem internet')));
    TestBed.configureTestingModule({ providers: [provideRouter([]), ...PROVEDORES_DA_LOJA] });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('acha a pessoa pela localização do celular', async () => {
    celular.posicao.mockResolvedValue({ coords: { latitude: -23.5, longitude: -46.6, accuracy: 20 } });
    const localizacao = TestBed.inject(Localizacao);
    await localizacao.procurar();
    expect(localizacao.estado()).toBe('ligada');
    expect(localizacao.posicao()).toEqual({ lat: -23.5, lng: -46.6, precisao: 20 });
  });

  it('sabe quando a pessoa não deixou e quando só não achou', async () => {
    const localizacao = TestBed.inject(Localizacao);
    celular.posicao.mockRejectedValue({ code: 'OS-PLUG-GLOC-0003', message: 'negada' });
    await localizacao.procurar();
    expect(localizacao.estado()).toBe('negada');
    celular.posicao.mockRejectedValue({ code: 'OS-PLUG-GLOC-0010', message: 'demorou' });
    await localizacao.procurar();
    expect(localizacao.estado()).toBe('sem-sinal');
  });

  it('só explica a localização quando o celular ainda vai perguntar', async () => {
    const localizacao = TestBed.inject(Localizacao);
    celular.permissao.mockResolvedValue({ location: 'prompt', coarseLocation: 'prompt' });
    expect(await localizacao.proximoPasso()).toBe('explicar');
    celular.permissao.mockResolvedValue({ location: 'denied', coarseLocation: 'granted' });
    expect(await localizacao.proximoPasso()).toBe('procurar');
  });

  it('fechar o menu de compartilhar vira o mesmo erro do navegador', async () => {
    celular.compartilhar.mockRejectedValue(new Error('Share canceled'));
    await expect(TestBed.inject(COMPARTILHAR)!({ url: 'https://carnavou.app/' })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
