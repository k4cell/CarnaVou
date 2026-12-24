import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ANUNCIOS, ConfiguracaoDosAnuncios } from '../anuncios/anuncios';
import { EMAIL_DE_CONTATO } from './contato';
import { PaginaPrivacidade } from './pagina-privacidade';
import { PaginaSobre } from './pagina-sobre';
import { PaginaTermos } from './pagina-termos';

describe('as páginas Sobre, Privacidade e Termos', () => {
  async function renderizar(pagina: Type<unknown>) {
    await TestBed.configureTestingModule({ imports: [pagina], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(pagina);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const enderecos = (tela: HTMLElement) => Array.from(tela.querySelectorAll('a')).map((link) => link.getAttribute('href'));

  it('todas têm o e-mail de contato, que abre o e-mail do celular', async () => {
    for (const pagina of [PaginaSobre, PaginaPrivacidade, PaginaTermos]) {
      TestBed.resetTestingModule();
      const tela = await renderizar(pagina);
      const email = tela.querySelector<HTMLAnchorElement>('a.email');
      expect(email?.getAttribute('href')).toBe(`mailto:${EMAIL_DE_CONTATO}`);
      expect(email?.textContent).toBe(EMAIL_DE_CONTATO);
    }
  });

  describe('Sobre', () => {
    it('diz que o app não é oficial e que os horários podem mudar', async () => {
      const tela = await renderizar(PaginaSobre);
      expect(tela.querySelector('.nao-oficial')?.textContent).toContain('não tem vínculo com a Prefeitura');
      expect(tela.textContent).toContain('podem mudar');
    });

    it('dá os créditos do mapa, com a licença do OpenStreetMap e o link para corrigir o mapa', async () => {
      const tela = await renderizar(PaginaSobre);
      expect(tela.textContent).toContain('ODbL');
      expect(enderecos(tela)).toEqual(
        expect.arrayContaining([
          'https://www.openstreetmap.org/copyright',
          'https://www.openstreetmap.org/fixthemap',
          '/privacidade',
          '/termos',
        ]),
      );
    });

    it('diz de onde vêm os blocos: o Diário Oficial', async () => {
      expect((await renderizar(PaginaSobre)).textContent).toContain('Diário Oficial da Cidade de São Paulo');
    });
  });

  describe('Privacidade', () => {
    it('resume que não tem cadastro nem envio da localização, e que conta as visitas sem identificar ninguém', async () => {
      const resumo = (await renderizar(PaginaPrivacidade)).querySelector('.resumo')?.textContent ?? '';
      expect(resumo).toContain('não pede cadastro');
      expect(resumo).toContain('não envia a sua localização');
      expect(resumo).toContain('conta as visitas, sem cookies e sem identificar você');
    });

    it('conta como funciona a contagem de visitas da Cloudflare', async () => {
      const texto = (await renderizar(PaginaPrivacidade)).textContent ?? '';
      expect(texto).toContain('Cloudflare Web Analytics');
      expect(texto).toContain('não usa cookies');
    });

    it('explica que a localização só é lida no toque em "Onde estou" e nunca é guardada', async () => {
      const tela = await renderizar(PaginaPrivacidade);
      expect(tela.textContent).toContain('"Onde estou"');
      expect(tela.textContent).toContain('não é guardada nem enviada');
    });

    it('conta o que vai no relatório de erro e o que não vai', async () => {
      const tela = await renderizar(PaginaPrivacidade);
      expect(tela.textContent).toContain('Quando o app dá erro');
      expect(tela.textContent).toContain('não leva a sua localização, os seus favoritos nem o seu endereço');
    });

    it('com os anúncios desligados, não fala de anúncio', async () => {
      const tela = await renderizar(PaginaPrivacidade);
      expect(tela.textContent).not.toContain('AdSense');
    });

    it('com os anúncios ligados, explica o AdSense e tira o "nem propaganda" do resumo', async () => {
      const ligados: ConfiguracaoDosAnuncios = { ligados: true, conta: 'ca-pub-1', bloco: '2', naoPersonalizados: true };
      TestBed.configureTestingModule({ providers: [{ provide: ANUNCIOS, useValue: ligados }] });
      const tela = await renderizar(PaginaPrivacidade);
      const resumo = tela.querySelector('.resumo')?.textContent ?? '';
      expect(resumo).not.toContain('propaganda');
      expect(resumo).toContain('anúncios do Google');
      expect(tela.textContent).toContain('não são personalizados');
      expect(enderecos(tela)).toContain('https://policies.google.com/technologies/partner-sites?hl=pt-BR');
    });

    it('tem a data da última mudança e leva aos Termos', async () => {
      const tela = await renderizar(PaginaPrivacidade);
      expect(tela.querySelector('.atualizado')?.textContent).toMatch(/^Atualizada em \d+ de \w+ de \d{4}\.$/);
      expect(enderecos(tela)).toContain('/termos');
    });
  });

  describe('Termos de uso', () => {
    it('diz que o app não é oficial, não garante as informações e leva ao Sobre e à Privacidade', async () => {
      const tela = await renderizar(PaginaTermos);
      expect(tela.textContent).toContain('não tem vínculo com a Prefeitura');
      expect(tela.textContent).toContain('O que o app não garante');
      expect(enderecos(tela)).toEqual(expect.arrayContaining(['/sobre', '/privacidade']));
    });
  });
});
