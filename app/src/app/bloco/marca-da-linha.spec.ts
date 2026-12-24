import { marcaDaLinha } from './marca-da-linha';

// As cores das linhas no OpenStreetMap (as mesmas de estacoes-dos-blocos.ts). Ficam aqui porque os testes
// usam os dados congelados de 2026, que não têm as linhas abertas depois (como a 6-Laranja).
const CORES_DAS_LINHAS: Record<string, string> = {
  'Linha 1-Azul': '#1266AF',
  'Linha 2-Verde': '#008162',
  'Linha 3-Vermelha': '#D9001C',
  'Linha 4-Amarela': '#FFD500',
  'Linha 5-Lilás': '#9200C3',
  'Linha 6-Laranja': '#F96815',
  'Linha 7-Rubi': '#A8034F',
  'Linha 8-Diamante': '#808080',
  'Linha 9-Esmeralda': '#00A88E',
  'Linha 10-Turquesa': '#00CED1',
  'Linha 11-Coral': '#FF7F50',
  'Linha 12-Safira': '#1C146B',
};

const marca = (nome: string) => marcaDaLinha(nome, CORES_DAS_LINHAS[nome]);

describe('a marca de cada linha de metrô e trem', () => {
  it('a Linha 3 leva o vermelho Ferrari, um pouco transparente', () => {
    expect(marca('Linha 3-Vermelha')).toEqual({ cor: '#d40000', forca: '60%' });
  });

  it('as linhas de cor clara levam a cor forte, e as de cor escura ficam mais clarinhas, para ler no sol', () => {
    for (const clara of ['Linha 4-Amarela', 'Linha 6-Laranja', 'Linha 9-Esmeralda', 'Linha 10-Turquesa', 'Linha 11-Coral']) {
      expect(marca(clara).forca, clara).toBe('70%');
    }
    for (const escura of ['Linha 1-Azul', 'Linha 2-Verde', 'Linha 5-Lilás', 'Linha 7-Rubi', 'Linha 8-Diamante', 'Linha 12-Safira']) {
      expect(marca(escura).forca, escura).toBe('50%');
    }
  });

  it('fora a Linha 3, a cor é a mesma do mapa', () => {
    expect(marca('Linha 1-Azul').cor).toBe(CORES_DAS_LINHAS['Linha 1-Azul']);
  });
});
