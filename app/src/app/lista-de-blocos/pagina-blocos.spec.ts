import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { BLOCOS } from '../dados/blocos';
import { faixaDoBloco } from '../dados/cores-dos-cartoes';
import { Favoritos } from '../favoritos/favoritos';
import { FiltroDeDia } from '../filtro/filtro-de-dia';
import { Relogio } from '../relogio/relogio';
import { LISTA_EM_PARTES } from './lista-em-partes';
import { PaginaBlocos, cortarSecoes } from './pagina-blocos';

describe('PaginaBlocos', () => {
  afterEach(() => localStorage.removeItem('carnavou.favoritos'));

  async function renderizar(agora: Date) {
    await TestBed.configureTestingModule({
      imports: [PaginaBlocos],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(Relogio).definir(agora, true);
    const fixture = TestBed.createComponent(PaginaBlocos);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const nomes = () => Array.from(tela.querySelectorAll('.nome')).map((nome) => nome.textContent?.trim());
    const buscar = async (texto: string) => {
      const campo = tela.querySelector<HTMLInputElement>('.busca')!;
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const abrirLugares = async () => {
      tela.querySelector<HTMLButtonElement>('.redondo.lugar')!.click();
      await fixture.whenStable();
    };
    // Abre a lista e toca numa opção: um lugar (pelo id) ou uma zona inteira.
    const escolher = async (opcao: string) => {
      await abrirLugares();
      tela.querySelector<HTMLButtonElement>(`app-lista-de-lugares ${opcao}`)!.click();
      await fixture.whenStable();
    };
    const escolherLugar = (id: string) => escolher(`[data-lugar="${id}"]`);
    const escolherZona = (zona: string) => escolher(`[data-zona="${zona}"]`);
    return { fixture, tela, nomes, buscar, abrirLugares, escolherLugar, escolherZona };
  }

  describe('a primeira tela, no celular fraco', () => {
    it('a página pronta (que não sabe o dia) não monta nenhum cartão: só guarda o lugar da lista', async () => {
      await TestBed.configureTestingModule({ imports: [PaginaBlocos], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(PaginaBlocos);
      await fixture.whenStable();
      const tela = fixture.nativeElement as HTMLElement;
      expect(tela.querySelector('.lugar-da-lista')).not.toBeNull();
      expect(tela.querySelectorAll('app-banner-bloco')).toHaveLength(0);
      expect(tela.querySelector('.vazio')).toBeNull();
    });

    it('na primeira abertura, monta só os cartões do alto e o resto logo depois, em partes', async () => {
      TestBed.configureTestingModule({ providers: [{ provide: LISTA_EM_PARTES, useValue: true }] });
      const { fixture, tela } = await renderizar(new Date(2026, 1, 7, 10, 0));
      const total = BLOCOS.filter((bloco) => bloco.data >= '2026-02-07' && !bloco.cancelado).length;
      const naPrimeiraTela = tela.querySelectorAll('app-banner-bloco').length;
      expect(naPrimeiraTela).toBeGreaterThan(0);
      expect(naPrimeiraTela).toBeLessThan(total);
      for (let vez = 0; vez < 20 && tela.querySelectorAll('app-banner-bloco').length < naPrimeiraTela + 1; vez++) {
        await new Promise((pronto) => setTimeout(pronto, 30));
        await fixture.whenStable();
      }
      expect(tela.querySelectorAll('app-banner-bloco').length).toBeGreaterThan(naPrimeiraTela);
    });

    it('corta as seções no número de blocos, com o cartão de vários blocos inteiro', () => {
      const [a, b, c, d] = BLOCOS;
      const secoes = [
        { titulo: 'Rolando agora', grupos: [[a, b], [c]] },
        { titulo: 'Hoje', grupos: [[d]] },
      ];
      expect(cortarSecoes(secoes, 1)).toEqual([{ titulo: 'Rolando agora', grupos: [[a, b]] }]);
      expect(cortarSecoes(secoes, 3)).toEqual([secoes[0]]);
      expect(cortarSecoes(secoes, Infinity)).toEqual(secoes);
    });
  });

  it('põe num cartão só os blocos do mesmo dia no mesmo lugar, com o nome do lugar e a zona no alto', async () => {
    // Sábado, 07/02, meio-dia: no Ibirapuera, Quem Pede, Pede e Forrozin rolando e Bicho Maluco às 14h.
    const { tela } = await renderizar(new Date(2026, 1, 7, 12, 0));
    const cartao = Array.from(tela.querySelectorAll('li.grupo')).find((li) =>
      li.textContent?.includes('Quem Pede, Pede'),
    )!;
    const nomes = Array.from(cartao.querySelectorAll('.nome')).map((nome) => nome.textContent?.trim());
    expect(nomes).toEqual(['Carnafacul - Quem Pede, Pede', 'Forrozin', 'Bicho Maluco Beleza, com Alceu Valença']);
    expect(cartao.firstElementChild?.classList.contains('lugar-do-grupo')).toBe(true);
    expect(cartao.querySelector('.lugar-do-grupo .nome-do-lugar')?.textContent?.trim()).toBe('Parque Ibirapuera');
    expect(cartao.querySelector('.lugar-do-grupo .zona')?.textContent).toBe('Zona Sul');
    expect(cartao.getAttribute('data-faixa')).toBe(faixaDoBloco(BLOCOS.find((bloco) => bloco.nome === 'Carnafacul - Quem Pede, Pede')!));
    // O lugar fica só no alto, e não repete dentro dos blocos.
    expect(cartao.querySelectorAll('app-banner-bloco .lugar').length).toBe(0);
    // Em Hoje, a data seria a mesma em todos os cartões: ela não aparece.
    expect(cartao.querySelectorAll('time').length).toBe(0);
    expect(cartao.classList.contains('sem-data')).toBe(true);
  });

  it('na Geral, a data aparece uma vez em cada cartão, e tocar nela abre o primeiro bloco', async () => {
    const { fixture, tela } = await renderizar(new Date(2026, 1, 7, 12, 0));
    TestBed.inject(FiltroDeDia).escolher('geral');
    await fixture.whenStable();
    const cartao = Array.from(tela.querySelectorAll('li.grupo')).find((li) => li.textContent?.includes('Quem Pede, Pede'))!;
    expect(cartao.classList.contains('sem-data')).toBe(false);
    expect(cartao.querySelectorAll('time').length).toBe(1);
    expect(cartao.querySelectorAll('app-banner-bloco time').length).toBe(0);
    expect(cartao.querySelector('.data-do-grupo time')?.getAttribute('datetime')).toBe('2026-02-07');
    const primeiroBloco = cartao.querySelector('app-banner-bloco a.cartao')?.getAttribute('href');
    expect(primeiroBloco).toMatch(/^\/local\/ibirapuera\//);
    expect(cartao.querySelector('a.data-do-grupo')?.getAttribute('href')).toBe(primeiroBloco);
  });

  it('deixa sozinho o bloco que não tem outro no mesmo lugar e dia, também com o lugar no alto', async () => {
    // Domingo, 08/02, às 13h: em Santana, cada bloco é numa rua diferente.
    const { tela } = await renderizar(new Date(2026, 1, 8, 13, 0));
    const vemDancar = Array.from(tela.querySelectorAll('.lista > li')).find((li) =>
      li.textContent?.includes('#VemDançar'),
    )!;
    expect(vemDancar.querySelectorAll('app-banner-bloco').length).toBe(1);
    expect(vemDancar.querySelector('.lugar-do-grupo .nome-do-lugar')?.textContent?.trim()).toBe('Santana/Tucuruvi');
    expect(vemDancar.querySelector('.lugar-do-grupo .zona')?.textContent).toBe('Zona Norte');
  });

  describe('fora da época dos blocos', () => {
    it('antes do primeiro bloco, mostra quantos dias faltam e já os blocos do primeiro dia', async () => {
      const { tela } = await renderizar(new Date(2026, 0, 28, 12, 0));
      expect(tela.querySelector('.cartao-da-fase .destaque')?.textContent).toBe('Faltam 10 dias para o carnaval de rua');
      expect(tela.querySelector('.secao')?.textContent).toContain('Sábado, 7 de fevereiro');
    });

    it('depois do último, diz que o carnaval acabou, sem mandar para outra aba vazia', async () => {
      const { tela } = await renderizar(new Date(2026, 1, 25, 12, 0));
      expect(tela.querySelector('.cartao-da-fase .destaque')?.textContent).toBe('O carnaval de rua de 2026 acabou');
      expect(tela.querySelector('.vazio')).toBeNull();
    });

    it('esconde o aviso enquanto a pessoa busca', async () => {
      const { tela, buscar } = await renderizar(new Date(2026, 1, 25, 12, 0));
      await buscar('ivete');
      expect(tela.querySelector('.cartao-da-fase')).toBeNull();
    });
  });

  describe('a busca', () => {
    it('acha o artista em qualquer dia que ainda vai acontecer, sem ligar para acento', async () => {
      // Sábado, 07/02: o Bloco Skol, com o Zé Vaqueiro, é amanhã, e a aba aberta é a de Hoje.
      const { nomes, buscar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      await buscar('ze vaqueiro');
      expect(nomes()).toEqual(['Bloco Skol']);
    });

    it('acha o artista com erro de digitação', async () => {
      const { nomes, buscar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      await buscar('ze vaqueiro');
      const certo = nomes();
      await buscar('ze vaqeuro');
      expect(nomes()).toEqual(certo);
    });

    it('mostra à parte o bloco que já aconteceu, para quem procura um artista que já tocou', async () => {
      // Sexta, 13/02: a Ivete Sangalo tocou no sábado, 07/02.
      const { tela, nomes, buscar } = await renderizar(new Date(2026, 1, 13, 12, 0));
      await buscar('ivete sangalo');
      expect(nomes()).toEqual(['Carnafacul - Quem Pede, Pede']);
      expect(tela.querySelector('.secao')?.textContent).toBe('Já aconteceu');
      expect(tela.querySelector('.horario')?.getAttribute('data-selo')).toBe('acabou');
    });

    it('entende o dia escrito na busca e mostra numa etiqueta, que tira o dia com um toque', async () => {
      // Sábado, 14/02, às 14h: a Gloria Groove toca hoje no Agrada Gregos.
      const { tela, nomes, buscar, fixture } = await renderizar(new Date(2026, 1, 14, 14, 0));
      await buscar('Gloria Groove hoje');
      expect(nomes()).toEqual(['Agrada Gregos']);
      const etiqueta = tela.querySelector<HTMLButtonElement>('.etiqueta.quando')!;
      expect(etiqueta.textContent).toContain('Hoje');
      etiqueta.click();
      await fixture.whenStable();
      expect(tela.querySelector<HTMLInputElement>('.busca')?.value).toBe('Gloria Groove');
      expect(tela.querySelector('.etiqueta.quando')).toBeNull();
      expect(nomes()).toEqual(['Agrada Gregos']);
    });

    it('esconde as abas de dia enquanto busca', async () => {
      const { tela, buscar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      expect(tela.querySelector('app-abas-do-dia')).not.toBeNull();
      await buscar('skol');
      expect(tela.querySelector('app-abas-do-dia')).toBeNull();
      await buscar('');
      expect(tela.querySelector('app-abas-do-dia')).not.toBeNull();
    });

    it('avisa quando não acha nada e deixa limpar', async () => {
      const { fixture, tela, nomes, buscar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      await buscar('bloco que não existe');
      expect(tela.querySelector('.vazio')?.textContent).toContain('Não achei nenhum bloco');
      tela.querySelector<HTMLButtonElement>('.limpar')!.click();
      await fixture.whenStable();
      expect(tela.querySelector<HTMLInputElement>('.busca')!.value).toBe('');
      expect(nomes().length).toBeGreaterThan(0);
    });
  });

  describe('o filtro de lugar', () => {
    it('mostra os lugares juntos por zona e filtra a lista', async () => {
      const { tela, nomes, abrirLugares, escolherLugar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      const botao = tela.querySelector<HTMLButtonElement>('.redondo.lugar')!;
      expect(tela.querySelector('app-lista-de-lugares')).toBeNull();
      expect(botao.getAttribute('aria-expanded')).toBe('false');
      await abrirLugares();
      expect(botao.getAttribute('aria-expanded')).toBe('true');
      const zonas = Array.from(tela.querySelectorAll('app-lista-de-lugares .nome-da-zona')).map((zona) => zona.textContent);
      expect(zonas).toEqual(['Centro', 'Zona Sul', 'Zona Oeste', 'Zona Leste', 'Zona Norte']);
      // Fecha (o botão abre e fecha) e escolhe um lugar: a lista some sozinha.
      await abrirLugares();
      await escolherLugar('ibirapuera');
      expect(tela.querySelector('app-lista-de-lugares')).toBeNull();
      // Os três de hoje e, como é pouco, os dois de amanhã ali mesmo.
      expect(nomes()).toEqual([
        'Carnafacul - Quem Pede, Pede',
        'Forrozin',
        'Bicho Maluco Beleza, com Alceu Valença',
        'Quintal dos Pretos',
        'Monobloco',
      ]);
      expect(tela.querySelector('.secao:last-of-type')?.textContent).toContain('Amanhã: Domingo, 8 de fevereiro');
    });

    it('avisa quando o lugar não tem bloco no dia', async () => {
      // Na aba Amanhã (08/02), Perus não tem bloco, e a aba não mostra outros dias.
      const { fixture, tela, escolherLugar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      tela.querySelectorAll<HTMLButtonElement>('.aba')[1].click();
      await fixture.whenStable();
      await escolherLugar('perus');
      expect(tela.querySelector('.vazio')?.textContent).toContain('Nenhum bloco com esses filtros');
    });

    it('mostra o lugar escolhido numa etiqueta, e tocar nela tira o filtro', async () => {
      const { fixture, tela, escolherLugar } = await renderizar(new Date(2026, 1, 7, 12, 0));
      expect(tela.querySelector('.etiqueta')).toBeNull();
      await escolherLugar('ibirapuera');
      const etiqueta = tela.querySelector<HTMLButtonElement>('.etiqueta')!;
      expect(etiqueta.textContent).toContain('Parque Ibirapuera');
      expect(tela.querySelector('.redondo.lugar.ligado')).not.toBeNull();
      etiqueta.click();
      await fixture.whenStable();
      expect(tela.querySelector('.etiqueta')).toBeNull();
      expect(tela.querySelector('.redondo.lugar.ligado')).toBeNull();
    });

    it('filtra por uma zona inteira, com a etiqueta da zona, e um lugar tira a zona', async () => {
      const { fixture, tela, abrirLugares, escolherLugar, escolherZona } = await renderizar(new Date(2026, 1, 7, 12, 0));
      tela.querySelectorAll<HTMLButtonElement>('.aba')[2].click();
      await fixture.whenStable();
      const zonasDosCartoes = () => Array.from(tela.querySelectorAll('.lugar-do-grupo .zona')).map((zona) => zona.textContent);
      await escolherZona('oeste');
      expect(zonasDosCartoes().length).toBeGreaterThan(1);
      expect(new Set(zonasDosCartoes())).toEqual(new Set(['Zona Oeste']));
      expect(tela.querySelector('.etiqueta')?.textContent).toContain('Zona Oeste');
      // Na lista, a zona escolhida fica marcada.
      await abrirLugares();
      const marcadas = Array.from(tela.querySelectorAll('app-lista-de-lugares [aria-pressed="true"]'));
      expect(marcadas.map((opcao) => opcao.getAttribute('data-zona'))).toEqual(['oeste']);
      await abrirLugares();
      await escolherLugar('ibirapuera');
      expect(new Set(zonasDosCartoes())).toEqual(new Set(['Zona Sul']));
      expect(tela.querySelector('.etiqueta')?.textContent).toContain('Parque Ibirapuera');
    });

    it('fecha a lista com o Esc e com um toque fora dela, sem mudar o filtro', async () => {
      const { fixture, tela, abrirLugares } = await renderizar(new Date(2026, 1, 7, 12, 0));
      await abrirLugares();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();
      expect(tela.querySelector('app-lista-de-lugares')).toBeNull();
      await abrirLugares();
      document.body.click();
      await fixture.whenStable();
      expect(tela.querySelector('app-lista-de-lugares')).toBeNull();
      expect(tela.querySelector('.etiqueta')).toBeNull();
    });
  });

  describe('os favoritos', () => {
    it('mostra só os blocos marcados, com a conta no botão', async () => {
      const { fixture, tela, nomes } = await renderizar(new Date(2026, 1, 7, 12, 0));
      const botao = tela.querySelector<HTMLButtonElement>('.so-favoritos')!;
      expect(botao.getAttribute('aria-label')).toBe('Só os favoritos (0)');
      expect(botao.querySelector('.conta')).toBeNull();
      TestBed.inject(Favoritos).trocar('forrozin');
      await fixture.whenStable();
      expect(botao.getAttribute('aria-label')).toBe('Só os favoritos (1)');
      expect(botao.querySelector('.conta')?.textContent).toBe('1');
      botao.click();
      await fixture.whenStable();
      expect(botao.getAttribute('aria-pressed')).toBe('true');
      expect(nomes()).toEqual(['Forrozin']);
    });

    it('explica o que fazer quando ainda não tem favorito', async () => {
      const { fixture, tela } = await renderizar(new Date(2026, 1, 7, 12, 0));
      tela.querySelector<HTMLButtonElement>('.so-favoritos')!.click();
      await fixture.whenStable();
      expect(tela.querySelector('.vazio')?.textContent).toContain('Toque na estrela');
    });
  });
});
