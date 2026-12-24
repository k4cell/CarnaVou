import { Bloco } from '../dados/tipos';
import { fatiasDaPrevia, momentoDaFatia, nomeDaFatia } from './fatias';

const bloco = (data: string, inicio: string, fim?: string, desfile?: string) =>
  ({ id: `b-${data}-${inicio}`, nome: 'B', localId: 'x', data, inicio, fim, desfile }) as unknown as Bloco;

describe('as fatias da prévia pronta da aba Blocos', () => {
  it('abre uma fatia na virada de cada dia e em cada hora em que um bloco começa, sai em desfile ou acaba', () => {
    const blocos = [bloco('2027-02-06', '14:00', '20:00', '15:00'), bloco('2027-02-06', '10:00'), bloco('2027-02-08', '13:00', '18:00')];
    expect(fatiasDaPrevia(new Date(2027, 1, 5, 9, 30), blocos)).toEqual([
      '2027-02-05-0000',
      '2027-02-06-0000',
      '2027-02-06-1000',
      '2027-02-06-1400',
      '2027-02-06-1500',
      '2027-02-06-2000',
      '2027-02-07-0000',
      '2027-02-08-0000',
      '2027-02-08-1300',
      '2027-02-08-1800',
      // O dia depois do último bloco: "o carnaval acabou", que não muda mais.
      '2027-02-09-0000',
    ]);
  });

  it('não repete a virada do dia quando um bloco começa à meia-noite', () => {
    expect(fatiasDaPrevia(new Date(2027, 1, 6, 1, 0), [bloco('2027-02-06', '00:00', '04:00')])).toEqual([
      '2027-02-06-0000',
      '2027-02-06-0400',
      '2027-02-07-0000',
    ]);
  });

  it('lê o momento de uma fatia, e não aceita outro formato', () => {
    expect(momentoDaFatia(nomeDaFatia('2027-02-06', '14:30'))).toEqual(new Date(2027, 1, 6, 14, 30));
    expect(momentoDaFatia('2027-02-06T14:30')).toBeUndefined();
    expect(momentoDaFatia(null)).toBeUndefined();
  });
});
