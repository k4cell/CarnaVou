import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { BLOCOS } from '../dados/blocos';
import { Bloco } from '../dados/tipos';
import { Relogio } from '../relogio/relogio';
import { BannerBloco } from './banner-bloco';

describe('BannerBloco', () => {
  async function renderizar(id: string, agora: Date | null, entradas: Record<string, unknown> = {}) {
    await TestBed.configureTestingModule({
      imports: [BannerBloco],
      providers: [provideRouter([])],
    }).compileComponents();
    if (agora) {
      TestBed.inject(Relogio).definir(agora, true);
    }
    const fixture = TestBed.createComponent(BannerBloco);
    fixture.componentRef.setInput(
      'bloco',
      BLOCOS.find((bloco) => bloco.id === id),
    );
    for (const [nome, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nome, valor);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const horario = (tela: HTMLElement) => tela.querySelector('.horario');

  describe('o horário mostra em que pé o bloco está', () => {
    // Forrozin: sábado, 07/02, das 12h às 15h.
    it('fica verde quando já começou, só com o horário, e o nome ganha o aviso "Rolando agora"', async () => {
      const tela = await renderizar('forrozin', new Date(2026, 1, 7, 13, 0));
      expect(horario(tela)?.getAttribute('data-selo')).toBe('agora');
      expect(horario(tela)?.textContent).toBe('12h às 15h');
      expect(tela.querySelector('.linha-do-nome .rolando')?.textContent).toBe('Rolando agora');
      // O aviso fica fora do nome, que continua só com o nome do bloco.
      expect(tela.querySelector('.nome')?.textContent).toBe('Forrozin');
    });

    it('só tem o aviso "Rolando agora" enquanto o bloco está rolando', async () => {
      expect((await renderizar('forrozin', new Date(2026, 1, 7, 10, 0))).querySelector('.rolando')).toBeNull();
      TestBed.resetTestingModule();
      expect((await renderizar('forrozin', new Date(2026, 1, 7, 16, 0))).querySelector('.rolando')).toBeNull();
    });

    it('fica amarelo quando ainda vai começar hoje', async () => {
      const tela = await renderizar('forrozin', new Date(2026, 1, 7, 10, 0));
      expect(horario(tela)?.getAttribute('data-selo')).toBe('em-breve');
      expect(horario(tela)?.textContent).toBe('12h · até 15h');
    });

    it('fica cinza quando já acabou hoje', async () => {
      const tela = await renderizar('forrozin', new Date(2026, 1, 7, 16, 0));
      expect(horario(tela)?.getAttribute('data-selo')).toBe('acabou');
    });

    it('fica sem cor em outro dia e antes de saber a hora', async () => {
      const outroDia = await renderizar('forrozin', new Date(2026, 1, 6, 12, 0));
      expect(horario(outroDia)?.hasAttribute('data-selo')).toBe(false);
      TestBed.resetTestingModule();
      const semHora = await renderizar('forrozin', null);
      expect(horario(semHora)?.hasAttribute('data-selo')).toBe(false);
    });
  });

  describe('os artistas', () => {
    it('não repete o artista que já está no nome do bloco', async () => {
      expect((await renderizar('bicho-maluco-beleza-com-alceu-valenca', null)).querySelector('.atracoes')).toBeNull();
    });

    it('mostra os outros artistas', async () => {
      expect((await renderizar('forrozin', null)).querySelector('.atracoes')?.textContent).toContain('Mariana Aydar');
    });

    const etiquetas = (tela: HTMLElement) =>
      Array.from(tela.querySelectorAll('.atracoes .artista:not(.mais)')).map((etiqueta) => etiqueta.textContent);
    const sobra = (tela: HTMLElement) => tela.querySelector('.atracoes .mais')?.getAttribute('data-sobra');

    it('põe cada artista na sua etiqueta, sem vírgula, até dez; com mais, o "…"', async () => {
      const forrozin = BLOCOS.find(({ id }) => id === 'forrozin')!;
      const atracoes = 'ABCDEFGHIJKL'.split('').map((letra) => ({ nome: `Artista ${letra}` }));
      const tela = await renderizar('forrozin', null, { bloco: { ...forrozin, atracoes } });
      expect(etiquetas(tela)).toEqual(atracoes.slice(0, 10).map(({ nome }) => nome));
      expect(sobra(tela)).toBe('sim');
      // O leitor de tela lê os nomes de uma vez, separados por vírgula.
      expect(tela.querySelector('.atracoes')?.getAttribute('aria-label')).toBe('Artista A, Artista B, Artista C, Artista D, Artista E, Artista F, Artista G, Artista H, Artista I, Artista J');
      TestBed.resetTestingModule();
      const dez = await renderizar('forrozin', null, { bloco: { ...forrozin, atracoes: atracoes.slice(0, 10) } });
      expect(etiquetas(dez).length).toBe(10);
      expect(sobra(dez)).toBeNull();
    });

    it('as etiquetas levam a cor que a tela passa (roxo, se nenhuma)', async () => {
      expect((await renderizar('forrozin', null)).querySelector('.atracoes')?.getAttribute('data-cor')).toBe('roxo');
      TestBed.resetTestingModule();
      const azul = await renderizar('forrozin', null, { corDosArtistas: 'azul' });
      expect(azul.querySelector('.atracoes')?.getAttribute('data-cor')).toBe('azul');
    });
  });

  describe('a data', () => {
    it('aparece por padrão', async () => {
      expect((await renderizar('forrozin', null)).querySelector('time')).not.toBeNull();
    });

    it('some quando o cartão do dia já mostra a data', async () => {
      const tela = await renderizar('forrozin', null, { mostrarData: false });
      expect(tela.querySelector('time')).toBeNull();
    });
  });

  describe('um bloco corrigido', () => {
    async function comEntradas(correcao: Partial<Bloco>, agora: Date | null = null) {
      const bloco = { ...BLOCOS.find(({ id }) => id === 'forrozin')!, ...correcao };
      return renderizar('forrozin', agora, { bloco });
    }

    it('cancelado: diz isso no lugar do horário, em vermelho, e risca o nome', async () => {
      const tela = await comEntradas({ cancelado: true }, new Date(2026, 1, 7, 13, 0));
      expect(horario(tela)?.textContent).toBe('Cancelado');
      expect(horario(tela)?.getAttribute('data-selo')).toBe('cancelado');
      expect(tela.querySelector('a.cancelado')).not.toBeNull();
    });

    it('com horário mudado: diz que o horário é novo', async () => {
      const tela = await comEntradas({ horarioMudou: true, inicio: '18:00', fim: '20:00' });
      expect(horario(tela)?.textContent).toBe('Novo horário: 18h · até 20h');
    });
  });

  it('não tem a seta: o cartão inteiro abre o bloco', async () => {
    expect((await renderizar('forrozin', null)).querySelector('.seta')).toBeNull();
  });

  it('tem a estrela de favorito fora do link, para o toque não abrir o bloco', async () => {
    const tela = await renderizar('forrozin', null);
    expect(tela.querySelector('app-botao-favorito')).not.toBeNull();
    expect(tela.querySelector('a app-botao-favorito')).toBeNull();
  });
});
