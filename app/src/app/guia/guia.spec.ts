import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ARTIGOS } from './artigos';
import { INDICE_DO_GUIA } from './indice';
import { linksInternosDoGuia } from './links-do-guia';
import { PaginaArtigo } from './pagina-artigo';
import { PaginaGuia } from './pagina-guia';
import { pedacosDoTexto, textosDoArtigo } from './texto';

const palavras = (texto: string) => texto.split(/\s+/).filter(Boolean).length;

describe('o guia', () => {
  describe('pedacosDoTexto', () => {
    it('separa o texto solto, o negrito e os links, na ordem', () => {
      expect(pedacosDoTexto('Vá de **metrô** até o [Ibirapuera](/local/ibirapuera) e leia a [fonte](https://exemplo.com).')).toEqual([
        { texto: 'Vá de ' },
        { texto: 'metrô', negrito: true },
        { texto: ' até o ' },
        { texto: 'Ibirapuera', endereco: '/local/ibirapuera', interno: true },
        { texto: ' e leia a ' },
        { texto: 'fonte', endereco: 'https://exemplo.com', interno: false },
        { texto: '.' },
      ]);
    });

    it('deixa uma frase sem marcação inteira, mesmo com asterisco solto', () => {
      expect(pedacosDoTexto('Disque *#06#.')).toEqual([{ texto: 'Disque *#06#.' }]);
    });
  });

  describe('os artigos', () => {
    it('cada artigo do índice tem o texto, e não sobra texto sem artigo no índice', () => {
      expect(Object.keys(ARTIGOS).sort()).toEqual(INDICE_DO_GUIA.map((artigo) => artigo.id).sort());
    });

    it('os ids servem de endereço: letras minúsculas, números e hífen', () => {
      for (const artigo of INDICE_DO_GUIA) {
        expect(artigo.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      }
    });

    it('cada artigo tem texto de verdade, com pelo menos 450 palavras', () => {
      for (const [id, conteudo] of Object.entries(ARTIGOS)) {
        const total = textosDoArtigo(conteudo).reduce((soma, texto) => soma + palavras(texto), 0);
        expect({ id, poucas: total < 450 }).toEqual({ id, poucas: false });
      }
    });

    it('a descrição cabe no Google (até 160 letras)', () => {
      for (const artigo of INDICE_DO_GUIA) {
        expect({ id: artigo.id, tamanho: artigo.descricao.length <= 160 }).toEqual({ id: artigo.id, tamanho: true });
      }
    });

    it('nenhuma marcação fica à vista: todo ** e todo [texto](link) vira negrito ou link', () => {
      for (const conteudo of Object.values(ARTIGOS)) {
        for (const pedaco of textosDoArtigo(conteudo).flatMap(pedacosDoTexto)) {
          expect(pedaco.texto).not.toMatch(/\*\*|\]\(|\[/);
        }
      }
    });

    it('os artigos que trazem fatos dizem de onde eles vieram, com o endereço seguro da fonte', () => {
      for (const [id, conteudo] of Object.entries(ARTIGOS)) {
        if (id !== 'como-usar-o-carnavou') {
          expect({ id, temFonte: conteudo.fontes.length > 0 }).toEqual({ id, temFonte: true });
        }
        for (const fonte of conteudo.fontes) {
          expect(fonte.endereco).toMatch(/^https:\/\//);
        }
      }
    });

    it('os links de fora são seguros, e os de dentro levam a telas que existem', () => {
      const externos = Object.values(ARTIGOS)
        .flatMap(textosDoArtigo)
        .flatMap(pedacosDoTexto)
        .filter((pedaco) => pedaco.endereco && !pedaco.interno);
      for (const link of externos) {
        expect(link.endereco).toMatch(/^https:\/\//);
      }
      // Os lugares são conferidos com os dados do ano no dados-reais.spec.ts; aqui, só o formato.
      const internos = linksInternosDoGuia().map((link) => link.endereco);
      expect(internos.length).toBeGreaterThan(5);
      for (const endereco of internos) {
        expect(endereco).toMatch(/^\/(|descobrir|programacao|after|mapa|privacidade|guia|guia\/[a-z0-9-]+|local\/[a-z0-9-]+)$/);
      }
      const artigos = internos.filter((endereco) => endereco.startsWith('/guia/'));
      expect(artigos.filter((endereco) => !(endereco.slice('/guia/'.length) in ARTIGOS))).toEqual([]);
    });
  });

  describe('a lista do guia', () => {
    it('mostra um cartão para cada artigo, com o título, a descrição e o link', async () => {
      await TestBed.configureTestingModule({ imports: [PaginaGuia], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(PaginaGuia);
      await fixture.whenStable();
      const cartoes = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a.cartao'));
      expect(cartoes.map((cartao) => cartao.getAttribute('href'))).toEqual(
        INDICE_DO_GUIA.map((artigo) => `/guia/${artigo.id}`),
      );
      expect(cartoes[0].textContent).toContain(INDICE_DO_GUIA[0].titulo);
      expect(cartoes[0].textContent).toContain(INDICE_DO_GUIA[0].descricao);
    });
  });

  describe('a página do artigo', () => {
    async function abrir(id: string) {
      await TestBed.configureTestingModule({ imports: [PaginaArtigo], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(PaginaArtigo);
      fixture.componentRef.setInput('artigo', id);
      await fixture.whenStable();
      return fixture.nativeElement as HTMLElement;
    }

    it('mostra o título, os subtítulos, o negrito e os links, sem a marcação', async () => {
      const tela = await abrir('como-chegar-aos-blocos');
      expect(tela.querySelector('h2')?.textContent).toBe('Como chegar aos blocos: metrô, trem e a pé');
      expect(tela.querySelectorAll('h3.secao').length).toBeGreaterThan(3);
      expect(tela.querySelector('strong')).not.toBeNull();
      expect(tela.querySelector('a[href="/local/ibirapuera"]')?.textContent).toBe('Parque Ibirapuera');
      expect(tela.textContent).not.toContain('**');
      expect(tela.textContent).not.toContain('](');
    });

    it('traz as fontes no fim, abrindo em outra aba, e o aviso de que não é oficial', async () => {
      const tela = await abrir('megablocos');
      const fontes = Array.from(tela.querySelectorAll<HTMLAnchorElement>('.fontes a'));
      expect(fontes.length).toBe(ARTIGOS['megablocos'].fontes.length);
      expect(fontes.every((fonte) => fonte.target === '_blank' && fonte.rel === 'noopener')).toBe(true);
      expect(tela.querySelector('.nao-oficial')?.textContent).toContain('não tem vínculo com a Prefeitura');
    });

    it('leva aos outros artigos e de volta para a lista do guia', async () => {
      const tela = await abrir('megablocos');
      const outros = Array.from(tela.querySelectorAll('.outros a')).map((link) => link.getAttribute('href'));
      expect(outros).toHaveLength(INDICE_DO_GUIA.length - 1);
      expect(outros).not.toContain('/guia/megablocos');
      expect(tela.querySelector('.chapeu a')?.getAttribute('href')).toBe('/guia');
    });

    it('avisa quando o artigo não existe', async () => {
      const tela = await abrir('nao-existe');
      expect(tela.querySelector('.caixa-vazia')?.textContent).toContain('Não achamos esse artigo');
      expect(tela.querySelector('h2')).toBeNull();
    });
  });
});
