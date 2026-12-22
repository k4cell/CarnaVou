import { definirCorrecoes } from '../dados/correcoes';
import { cartoesDasProntas } from './prontas';

const PRONTAS = [
  { id: 'a', titulo: 'Domingo', chamada: 'Dois blocos', blocos: ['monobloco', 'nao-existe', 'agrada-gregos'] },
  { id: 'b', titulo: 'Sumiu', chamada: 'Nenhum bloco', blocos: ['nao-existe'] },
  { id: 'c', titulo: 'Pós', chamada: 'Um bloco', blocos: ['baianasystem'] },
];

describe('as programações prontas', () => {
  afterEach(() => definirCorrecoes([]));

  it('mostram o dia, a parte e os blocos na ordem, e deixam de fora o que não está nos dados', () => {
    const [domingo, pos] = cartoesDasProntas(PRONTAS, null);
    expect(domingo.quando).toBe('Dom, 08/02 · Pré-carnaval');
    expect(domingo.linhas.map(({ hora, nome }) => `${hora} ${nome}`)).toEqual(['15h Monobloco', '13h Agrada Gregos']);
    expect(decodeURIComponent(domingo.whatsApp)).toContain('*Domingo*');
    expect(pos.id).toBe('c');
  });

  it('somem quando já passaram inteiras, e avisam o bloco cancelado', () => {
    definirCorrecoes([{ id: 'baianasystem', cancelado: true }]);
    const ids = (agora: Date) => cartoesDasProntas(PRONTAS, agora).map(({ id }) => id);
    expect(ids(new Date(2026, 1, 8, 10, 0))).toEqual(['a', 'c']);
    expect(ids(new Date(2026, 1, 16, 10, 0))).toEqual(['c']);
    expect(cartoesDasProntas(PRONTAS, null)[1].linhas[0].situacao).toBe('cancelado');
  });
});
