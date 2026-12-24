import { TestBed } from '@angular/core/testing';

import { MinhasProgramacoes } from './minhas-programacoes';

const CHAVE = 'carnavou.programacoes';

describe('MinhasProgramacoes', () => {
  beforeEach(() => localStorage.removeItem(CHAVE));
  afterEach(() => localStorage.removeItem(CHAVE));

  /** Fecha e abre o app de novo. */
  function abrirDeNovo(): MinhasProgramacoes {
    TestBed.resetTestingModule();
    const minhas = TestBed.inject(MinhasProgramacoes);
    minhas.iniciar();
    return minhas;
  }

  it('a que está sendo montada já entra nas minhas no primeiro bloco, e cada mudança fica salva', () => {
    let minhas = abrirDeNovo();
    minhas.trocar('agrada-gregos');
    expect(minhas.salvas()).toEqual([{ id: 1, nome: 'Minha programação', blocos: ['agrada-gregos'] }]);
    minhas.trocar('baianasystem');
    minhas.trocar('agrada-gregos');
    minhas.darNome('Pós');
    expect(minhas.tem('agrada-gregos')).toBe(false);
    minhas = abrirDeNovo();
    expect(minhas.bilhete()).toEqual({ id: 1, nome: 'Pós', blocos: ['baianasystem'] });
    expect(minhas.salvas()).toEqual([{ id: 1, nome: 'Pós', blocos: ['baianasystem'] }]);
  });

  it('sem nome, ganha um que ainda não existe; "Nova" começa outra e deixa a anterior como estava', () => {
    let minhas = abrirDeNovo();
    minhas.trocar('agrada-gregos');
    minhas.nova();
    expect(minhas.bilhete().blocos).toEqual([]);
    minhas.trocar('baianasystem');
    minhas = abrirDeNovo();
    expect(minhas.salvas()).toEqual([
      { id: 2, nome: 'Minha programação 2', blocos: ['baianasystem'] },
      { id: 1, nome: 'Minha programação', blocos: ['agrada-gregos'] },
    ]);
  });

  it('tirar o último bloco tira a programação das minhas', () => {
    const minhas = abrirDeNovo();
    minhas.trocar('agrada-gregos');
    minhas.trocar('agrada-gregos');
    expect(minhas.salvas()).toEqual([]);
    expect(minhas.bilhete()).toEqual({ id: 0, nome: '', blocos: [] });
  });

  it('muda uma salva sem criar outra', () => {
    const minhas = abrirDeNovo();
    minhas.guardar('Sábado', ['agrada-gregos']);
    minhas.mudar(1);
    minhas.trocar('baianasystem');
    minhas.darNome('Sábado e pós');
    expect(minhas.salvas()).toEqual([{ id: 1, nome: 'Sábado e pós', blocos: ['agrada-gregos', 'baianasystem'] }]);
  });

  it('o lápis troca o nome; sem nome, fica o que era', () => {
    let minhas = abrirDeNovo();
    minhas.guardar('Sábado', ['agrada-gregos']);
    minhas.mudar(1);
    minhas.renomear(1, '  ');
    minhas.renomear(1, ' Sabadão ');
    expect(minhas.bilhete().nome).toBe('Sabadão');
    minhas = abrirDeNovo();
    expect(minhas.salvas()).toEqual([{ id: 1, nome: 'Sabadão', blocos: ['agrada-gregos'] }]);
  });

  it('o bilhete que ficou guardado de antes, sem salvar, entra nas minhas ao abrir', () => {
    localStorage.setItem(CHAVE, JSON.stringify({ bilhete: { id: 0, nome: '', blocos: ['baianasystem'] }, salvas: [{ id: 1, nome: 'Sábado', blocos: ['agrada-gregos'] }] }));
    expect(abrirDeNovo().salvas()).toEqual([
      { id: 2, nome: 'Minha programação', blocos: ['baianasystem'] },
      { id: 1, nome: 'Sábado', blocos: ['agrada-gregos'] },
    ]);
  });

  it('apaga uma salva e, se ela estava no bilhete, esvazia ele', () => {
    let minhas = abrirDeNovo();
    minhas.guardar('Sábado', ['agrada-gregos']);
    minhas.mudar(1);
    minhas.apagar(1);
    expect(minhas.bilhete().blocos).toEqual([]);
    minhas = abrirDeNovo();
    expect(minhas.salvas()).toEqual([]);
  });

  it('esquece os blocos que saíram da lista e não quebra com o que não presta', () => {
    localStorage.setItem(CHAVE, JSON.stringify({ bilhete: 7, salvas: [{ id: 3, nome: 'X', blocos: ['agrada-gregos', 'de-outro-ano'] }, null, { id: 4, blocos: ['de-outro-ano'] }] }));
    expect(abrirDeNovo().salvas()).toEqual([{ id: 3, nome: 'X', blocos: ['agrada-gregos'] }]);
    for (const estragado of ['isto não é nada', 'null', '[]', '{"salvas":{}}']) {
      localStorage.setItem(CHAVE, estragado);
      const minhas = abrirDeNovo();
      expect(minhas.salvas()).toEqual([]);
      expect(minhas.bilhete().blocos).toEqual([]);
    }
  });
});
