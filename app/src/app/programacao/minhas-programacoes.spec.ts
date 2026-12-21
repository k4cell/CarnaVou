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

  it('põe e tira blocos do bilhete, que continua lá quando o app abre de novo', () => {
    let minhas = abrirDeNovo();
    minhas.trocar('agrada-gregos');
    minhas.trocar('baianasystem');
    minhas.trocar('agrada-gregos');
    minhas.darNome('Pós');
    expect(minhas.tem('agrada-gregos')).toBe(false);
    minhas = abrirDeNovo();
    expect(minhas.bilhete()).toEqual({ id: 0, nome: 'Pós', blocos: ['baianasystem'] });
  });

  it('salva, esvazia o bilhete e dá um nome para quem não deu', () => {
    let minhas = abrirDeNovo();
    minhas.salvar();
    expect(minhas.salvas()).toEqual([]);
    for (const id of ['agrada-gregos', 'baianasystem']) {
      minhas.trocar(id);
      minhas.salvar();
    }
    expect(minhas.bilhete().blocos).toEqual([]);
    minhas = abrirDeNovo();
    expect(minhas.salvas()).toEqual([
      { id: 2, nome: 'Minha programação 2', blocos: ['baianasystem'] },
      { id: 1, nome: 'Minha programação', blocos: ['agrada-gregos'] },
    ]);
  });

  it('muda uma salva sem criar outra, e limpar o bilhete não mexe nela', () => {
    const minhas = abrirDeNovo();
    minhas.guardar('Sábado', ['agrada-gregos']);
    minhas.mudar(1);
    minhas.trocar('baianasystem');
    minhas.limpar();
    expect(minhas.salvas()).toEqual([{ id: 1, nome: 'Sábado', blocos: ['agrada-gregos'] }]);
    minhas.mudar(1);
    minhas.trocar('baianasystem');
    minhas.darNome('Sábado e pós');
    minhas.salvar();
    expect(minhas.salvas()).toEqual([{ id: 1, nome: 'Sábado e pós', blocos: ['agrada-gregos', 'baianasystem'] }]);
  });

  it('mudar uma salva não perde o que estava no bilhete', () => {
    const minhas = abrirDeNovo();
    minhas.guardar('Sábado', ['agrada-gregos']);
    minhas.trocar('baianasystem');
    minhas.mudar(1);
    expect(minhas.bilhete().nome).toBe('Sábado');
    expect(minhas.salvas().map(({ blocos }) => blocos)).toEqual([['baianasystem'], ['agrada-gregos']]);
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
