import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { DATA_DE_DEMONSTRACAO, Relogio } from './relogio/relogio';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes, withComponentInputBinding())],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('no mapa, tira o cabeçalho (a logo e o aviso de teste): a tela toda é do mapa', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/mapa');
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    expect(tela.querySelector('header.topo')).toBeNull();
    expect(tela.querySelector('app-aviso-de-teste')).toBeNull();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    expect(tela.querySelector('header.topo app-aviso-de-teste')).not.toBeNull();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    // O emblema é só enfeite (alt vazio); o nome do app fica na imagem da palavra.
    expect(compiled.querySelector('h1 img[alt="CarnaVou"]')).not.toBeNull();
  });

  it('avisa no cabeçalho, numa linha só, quando a data é de teste', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const aviso = compiled.querySelector('header app-aviso-de-teste');
    expect(aviso?.textContent?.replace(/\s+/g, ' ').trim()).toMatch(/^Carnaval 2026/);
  });

  it('põe o dia que o app mostra no mesmo aviso, quando "hoje" não vem do relógio do celular', async () => {
    // Sem nada no endereço, vale a data de demonstração do app: domingo, 8/2/2026, meio-dia.
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const aviso = (fixture.nativeElement as HTMLElement).querySelector('header app-aviso-de-teste .texto');
    expect(aviso?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Carnaval 2026 como se hoje fosse dom, 8/2, 12h');
  });

  it('"Voltar para hoje", no aviso, troca a data de teste pelo relógio do celular e some', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    tela.querySelector<HTMLButtonElement>('header .voltar-para-hoje')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(Relogio).simulado()).toBe(false);
    expect(tela.querySelector('header .voltar-para-hoje')).toBeNull();
  });

  it('não aparece com o relógio de verdade', async () => {
    TestBed.overrideProvider(DATA_DE_DEMONSTRACAO, { useValue: null });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const aviso = (fixture.nativeElement as HTMLElement).querySelector('header app-aviso-de-teste');
    expect(aviso?.textContent?.replace(/\s+/g, ' ').trim()).toBe('');
  });

  describe('a seta de voltar, no canto do cabeçalho', () => {
    async function abrir(endereco: string) {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(endereco);
      await fixture.whenStable();
      return (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('header a.voltar');
    }

    it('no bloco, volta para o lugar, com o nome dele para o leitor de tela', async () => {
      const seta = await abrir('/local/consolacao/bloco-skol');
      expect(seta?.getAttribute('href')).toBe('/local/consolacao');
      expect(seta?.getAttribute('aria-label')).toBe('Voltar para Rua da Consolação e Baixo Augusta');
    });

    it('no lugar, volta para o Descobrir', async () => {
      const seta = await abrir('/local/ibirapuera');
      expect(seta?.getAttribute('href')).toBe('/descobrir');
    });

    it('não aparece nas abas do menu', async () => {
      expect(await abrir('/')).toBeNull();
      expect(await abrir('/descobrir')).toBeNull();
    });

    it('volta para a aba Blocos, quando a pessoa abriu o bloco por ela', async () => {
      const router = TestBed.inject(Router);
      const fixture = TestBed.createComponent(App);
      await router.navigateByUrl('/');
      await router.navigateByUrl('/local/consolacao/bloco-skol');
      await fixture.whenStable();
      const seta = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('header a.voltar');
      expect(seta?.getAttribute('href')).toBe('/');
      expect(seta?.getAttribute('aria-label')).toBe('Voltar para Blocos');
    });

    it('para quem chegou por um link, tocar na seta sobe um nível sem criar um passo no histórico', async () => {
      const router = TestBed.inject(Router);
      const seta = await abrir('/local/consolacao/bloco-skol');
      seta?.click();
      await new Promise((pronto) => setTimeout(pronto));
      await TestBed.inject(ApplicationRef).whenStable();
      expect(router.url).toBe('/local/consolacao');
      expect(router.lastSuccessfulNavigation()?.extras.replaceUrl).toBe(true);
    });
  });

  describe('as páginas Sobre, Privacidade e Termos', () => {
    async function abrir(endereco: string) {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(endereco);
      await fixture.whenStable();
      return fixture.nativeElement as HTMLElement;
    }

    it('abrem pelos endereços /sobre, /privacidade e /termos, com o título certo', async () => {
      const tela = await abrir('/sobre');
      expect(tela.querySelector('main h2')?.textContent).toBe('Sobre o CarnaVou');
      expect((await abrir('/privacidade')).querySelector('main h2')?.textContent).toBe('Privacidade');
      expect((await abrir('/termos')).querySelector('main h2')?.textContent).toBe('Termos de uso');
    });

    it('têm a seta de voltar, que leva para a aba Blocos quem chegou por um link', async () => {
      const seta = (await abrir('/privacidade')).querySelector<HTMLAnchorElement>('header a.voltar');
      expect(seta?.getAttribute('href')).toBe('/');
      expect(seta?.getAttribute('aria-label')).toBe('Voltar para Blocos');
    });

    it('voltam para a tela de onde a pessoa veio', async () => {
      const router = TestBed.inject(Router);
      const fixture = TestBed.createComponent(App);
      await router.navigateByUrl('/after');
      await router.navigateByUrl('/sobre');
      await fixture.whenStable();
      const seta = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('header a.voltar');
      expect(seta?.getAttribute('aria-label')).toBe('Voltar para After');
    });
  });

  describe('o rodapé', () => {
    async function rodapeEm(endereco: string) {
      const fixture = TestBed.createComponent(App);
      await TestBed.inject(Router).navigateByUrl(endereco);
      await fixture.whenStable();
      return (fixture.nativeElement as HTMLElement).querySelector('app-rodape');
    }

    it('fica no fim das telas, com o aviso de que o app não é oficial e os links das páginas', async () => {
      const rodape = await rodapeEm('/');
      expect(rodape?.textContent).toContain('não é oficial');
      expect(Array.from(rodape?.querySelectorAll('a') ?? []).map((link) => link.getAttribute('href'))).toEqual([
        '/guia',
        '/sobre',
        '/privacidade',
        '/termos',
      ]);
    });

    it('não aparece no mapa, que ocupa a tela toda e já tem os créditos dele', async () => {
      expect(await rodapeEm('/mapa')).toBeNull();
    });
  });

  it('oferece a logo em WebP, que é mais leve, com o PNG de reserva', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const fontes = Array.from(compiled.querySelectorAll('h1 picture source')).map((s) => s.getAttribute('srcset'));
    expect(fontes).toEqual(['logo/emblema.webp', 'logo/palavra.webp']);
    expect(compiled.querySelector('h1 picture img[src="logo/palavra.png"]')).not.toBeNull();
  });

  describe('o aviso de "Sem internet"', () => {
    afterEach(() => {
      Reflect.deleteProperty(navigator, 'onLine');
    });

    const aviso = (compiled: HTMLElement) => compiled.querySelector('.sem-internet');

    it('fica vazio e escondido com internet', async () => {
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(aviso(compiled)?.textContent?.trim()).toBe('');
      expect(aviso(compiled)?.classList.contains('so-para-o-leitor')).toBe(true);
    });

    it('aparece quando a internet cai e some quando ela volta', async () => {
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      const compiled = fixture.nativeElement as HTMLElement;
      window.dispatchEvent(new Event('offline'));
      await fixture.whenStable();
      expect(aviso(compiled)?.textContent?.trim()).toBe('Sem internet');
      expect(aviso(compiled)?.classList.contains('so-para-o-leitor')).toBe(false);
      expect(aviso(compiled)?.getAttribute('role')).toBe('status');
      window.dispatchEvent(new Event('online'));
      await fixture.whenStable();
      expect(aviso(compiled)?.textContent?.trim()).toBe('');
    });

    it('aparece já ao abrir, se o celular está sem internet', async () => {
      Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      expect(aviso(fixture.nativeElement)?.textContent?.trim()).toBe('Sem internet');
    });
  });
});
