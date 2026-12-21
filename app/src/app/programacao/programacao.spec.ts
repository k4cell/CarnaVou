import { BLOCOS } from '../dados/blocos';
import { acharLocal } from '../dados/consultas';
import { definirCorrecoes, todosOsBlocos } from '../dados/correcoes';
import { Bloco } from '../dados/tipos';
import {
  blocosParaEscolher,
  codigoDoBloco,
  lerDoLink,
  linkDaProgramacao,
  lugarCurto,
  mensagemDaProgramacao,
  periodo,
  separarEmPartes,
  whatsAppDaProgramacao,
} from './programacao';

const bloco = (id: string): Bloco => todosOsBlocos().find((candidato) => candidato.id === id)!;
const fragmento = (link: string) => decodeURIComponent(link.split('#')[1]);

describe('a programação', () => {
  afterEach(() => definirCorrecoes([]));

  it('separa em pré, carnaval e pós, por dia e hora, e some com a parte vazia', () => {
    const partes = separarEmPartes([bloco('baianasystem'), bloco('bloco-da-pabllo'), bloco('bloco-da-pocah')]);
    expect(partes.map(({ nome, periodo: dias, linhas }) => [nome, dias, linhas.map((linha) => linha.nome)])).toEqual([
      ['Carnaval', '15 e 16 de fevereiro', ['Bloco da Pocah', 'Bloco da Pabllo']],
      ['Pós-carnaval', '21 de fevereiro', ['BaianaSystem']],
    ]);
    expect(separarEmPartes([])).toEqual([]);
  });

  it('diz de que dia a que dia vai cada parte', () => {
    expect(periodo(['2027-02-13', '2027-02-13'])).toBe('13 de fevereiro');
    expect(periodo(['2027-01-30', '2027-01-30', '2027-01-31'])).toBe('30 e 31 de janeiro');
    expect(periodo(['2027-02-06', '2027-02-07', '2027-02-09'])).toBe('6 a 9 de fevereiro');
    expect(periodo(['2027-01-31', '2027-02-01'])).toBe('31 de janeiro e 1 de fevereiro');
  });

  it('escreve o lugar curto, como no grupo', () => {
    const curto = (nome: string) => lugarCurto({ id: 'x', nome, zona: 'sul' });
    expect(curto('Parque Ibirapuera')).toBe('Ibirapuera');
    expect(curto('Avenida Hélio Pellegrino')).toBe('Av. Hélio Pellegrino');
    expect(curto('Rua da Consolação e Baixo Augusta')).toBe('Rua da Consolação');
    expect(curto('Av. Ipiranga, São João e República')).toBe('Av. Ipiranga');
    expect(curto('Santana/Tucuruvi')).toBe('Santana/Tucuruvi');
  });

  it('não repete o artista que já está no nome do bloco', () => {
    const [{ linhas }] = separarEmPartes([bloco('bloco-da-pocah'), bloco('agrada-gregos')]);
    expect(linhas.map(({ nome, artista }) => [nome, artista])).toEqual([
      ['Agrada Gregos', 'Gloria Groove'],
      ['Bloco da Pocah', ''],
    ]);
  });

  it('para escolher, tira os cancelados e os que já acabaram', () => {
    definirCorrecoes([{ id: 'bloco-da-pabllo', cancelado: true }]);
    const ids = blocosParaEscolher(new Date(2026, 1, 15, 23, 0)).map(({ id }) => id);
    expect(ids).not.toContain('bloco-da-pocah');
    expect(ids).not.toContain('bloco-da-pabllo');
    expect(ids).toContain('baianasystem');
    // Na página pronta, sem saber o dia, entram todos os que não foram cancelados.
    expect(blocosParaEscolher(null).length).toBe(BLOCOS.length - 1);
  });

  describe('a mensagem do grupo', () => {
    it('tem o nome, as partes, um bloco por linha e o link', () => {
      const blocos = [bloco('baianasystem'), bloco('agrada-gregos')];
      const linhas = mensagemDaProgramacao('Rolê da firma', blocos).split('\n');
      expect(linhas).toEqual([
        '*Rolê da firma*',
        '',
        '*Carnaval:*',
        'Agrada Gregos · Gloria Groove (14/02, 13h) - Ibirapuera',
        '',
        '*Pós-carnaval:*',
        `BaianaSystem (21/02, 15h) - ${lugarCurto(acharLocal(bloco('baianasystem').localId))}`,
        '',
        'Abre no CarnaVou:',
        linkDaProgramacao('Rolê da firma', blocos),
      ]);
    });

    it('sem nome, começa direto na lista, e avisa o que foi cancelado', () => {
      definirCorrecoes([{ id: 'agrada-gregos', cancelado: true }]);
      const texto = mensagemDaProgramacao('', [bloco('agrada-gregos')]);
      expect(texto.startsWith('*Carnaval:*')).toBe(true);
      expect(texto).toContain('- Ibirapuera (cancelado)');
      expect(whatsAppDaProgramacao('', [bloco('agrada-gregos')])).toBe(`https://wa.me/?text=${encodeURIComponent(texto)}`);
    });
  });

  describe('o link', () => {
    it('leva o nome e os blocos depois do "#", e abre igual do outro lado', () => {
      const blocos = [bloco('agrada-gregos'), bloco('baianasystem')];
      const nome = 'Eu & você (100%) = 🎉';
      const link = linkDaProgramacao(nome, blocos);
      expect(link).toMatch(/^https:\/\/carnavou\.app\/programacao\/#b=[a-z0-9]{7}\.[a-z0-9]{7}&n=[^\s()']+$/);
      expect(lerDoLink(fragmento(link))).toEqual({ nome, blocos });
      expect(lerDoLink(fragmento(linkDaProgramacao('', blocos)))).toEqual({ nome: '', blocos });
    });

    it('continua achando o bloco que mudou de dia', () => {
      const link = linkDaProgramacao('', [bloco('agrada-gregos')]);
      definirCorrecoes([{ id: 'agrada-gregos', data: '2026-02-15' }]);
      expect(lerDoLink(fragmento(link))?.blocos.map(({ id }) => id)).toEqual(['agrada-gregos']);
    });

    it('ignora o que não é uma programação e os blocos que não existem', () => {
      expect(lerDoLink(null)).toBeNull();
      expect(lerDoLink('topo')).toBeNull();
      expect(lerDoLink('b=zzzzz99')).toBeNull();
      const codigo = codigoDoBloco(bloco('agrada-gregos'));
      expect(lerDoLink(`b=zzzzz99.${codigo}.${codigo}`)?.blocos.length).toBe(1);
    });
  });
});
