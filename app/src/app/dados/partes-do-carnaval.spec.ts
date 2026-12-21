import { parteDoCarnaval } from './partes-do-carnaval';

describe('as partes do carnaval', () => {
  it('em 2027, a terça de carnaval é 9 de fevereiro', () => {
    expect(['2027-01-30', '2027-01-31', '2027-02-04'].map(parteDoCarnaval)).toEqual(['pre', 'pre', 'pre']);
    expect(['2027-02-05', '2027-02-06', '2027-02-09'].map(parteDoCarnaval)).toEqual(['carnaval', 'carnaval', 'carnaval']);
    expect(['2027-02-10', '2027-02-13'].map(parteDoCarnaval)).toEqual(['pos', 'pos']);
  });

  it('acompanha a Páscoa nos outros anos', () => {
    // As terças de carnaval: 17/02/2026, 29/02/2028 e 13/02/2029.
    expect(['2026-02-08', '2026-02-17', '2026-02-18'].map(parteDoCarnaval)).toEqual(['pre', 'carnaval', 'pos']);
    expect(['2028-02-20', '2028-02-29', '2028-03-01'].map(parteDoCarnaval)).toEqual(['pre', 'carnaval', 'pos']);
    expect(['2029-02-04', '2029-02-13', '2029-02-14'].map(parteDoCarnaval)).toEqual(['pre', 'carnaval', 'pos']);
  });
});
