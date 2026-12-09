import { Bloco } from '../dados/tipos';
import { artistasDoCartao, caberEmDuasLinhas, coresDosArtistas } from './artistas-no-cartao';

const bloco = (id: string, artistas: string[], nome = `Bloco ${id}`): Bloco => ({
  id,
  nome,
  data: '2026-02-08',
  inicio: '12:00',
  localId: 'consolacao',
  atracoes: artistas.map((artista) => ({ nome: artista })),
});

describe('os artistas no cartão', () => {
  it('deixam de fora quem já está no nome do bloco', () => {
    expect(artistasDoCartao(bloco('b', ['Alceu Valença', 'Elba Ramalho'], 'Bicho Maluco Beleza, com Alceu Valença'))).toEqual(['Elba Ramalho']);
  });

  it('cada bloco com artista ganha a próxima cor do rodízio; quem não tem artista não conta', () => {
    const cores = coresDosArtistas([
      bloco('a', ['Artista A']),
      bloco('sem', []),
      bloco('b', ['Artista B']),
      bloco('c', ['Artista C']),
      bloco('d', ['Artista D']),
      bloco('e', ['Artista E']),
    ]);
    expect([...cores]).toEqual([
      ['a', 'roxo'],
      ['b', 'azul'],
      ['c', 'laranja'],
      ['d', 'rosa'],
      ['e', 'roxo'],
    ]);
  });

  describe('nunca mais de duas linhas', () => {
    /** Uma caixa de etiquetas em que cada linha cabe `porLinha` etiquetas (contando o "…"). */
    function caixa(nomes: string[], porLinha: number, sobra = false) {
      const elemento = document.createElement('span');
      elemento.innerHTML =
        nomes.map((nome) => `<span class="artista">${nome}</span>`).join('') +
        `<span class="artista mais"${sobra ? ' data-sobra="sim"' : ''}>…</span>`;
      const etiquetas = Array.from(elemento.querySelectorAll<HTMLElement>('.artista'));
      for (const etiqueta of etiquetas) {
        Object.defineProperty(etiqueta, 'offsetTop', {
          get: () => Math.floor(visiveis().indexOf(etiqueta.textContent) / porLinha) * 30,
        });
      }
      const visiveis = () =>
        etiquetas
          .filter((e) => (e.classList.contains('mais') ? e.classList.contains('visivel') : !e.classList.contains('cortado')))
          .map((e) => e.textContent);
      return { elemento, visiveis };
    }

    it('tira etiquetas do fim até caber em duas linhas, e mostra o "…"', () => {
      const { elemento, visiveis } = caixa(['A', 'B', 'C', 'D', 'E'], 2);
      caberEmDuasLinhas(elemento);
      expect(visiveis()).toEqual(['A', 'B', 'C', '…']);
    });

    it('não mexe no que já cabe, e sem sobra fica sem o "…"', () => {
      const { elemento, visiveis } = caixa(['A', 'B', 'C'], 2);
      caberEmDuasLinhas(elemento);
      expect(visiveis()).toEqual(['A', 'B', 'C']);
    });

    it('com artista de fora, o "…" fica, mesmo cabendo', () => {
      const { elemento, visiveis } = caixa(['A', 'B'], 3, true);
      caberEmDuasLinhas(elemento);
      expect(visiveis()).toEqual(['A', 'B', '…']);
    });
  });
});
