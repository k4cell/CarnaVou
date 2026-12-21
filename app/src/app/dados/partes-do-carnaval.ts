/** As três partes do carnaval de rua, na ordem em que acontecem. */
export type ParteDoCarnaval = 'pre' | 'carnaval' | 'pos';

export const NOMES_DAS_PARTES: Record<ParteDoCarnaval, string> = {
  pre: 'Pré-carnaval',
  carnaval: 'Carnaval',
  pos: 'Pós-carnaval',
};

const UM_DIA = 86_400_000;

/** O domingo de Páscoa do ano (a conta de Meeus, que vale para qualquer ano do calendário de hoje). */
function pascoa(ano: number): number {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor((8 * b + 13) / 25);
  const e = (19 * a + b - Math.floor(b / 4) - d + 15) % 30;
  const f = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - e - (c % 4)) % 7;
  const g = Math.floor((a + 11 * e + 22 * f) / 451);
  const soma = e + f - 7 * g + 114;
  return Date.UTC(ano, Math.floor(soma / 31) - 1, (soma % 31) + 1);
}

/**
 * Em que parte do carnaval cai o dia ("2027-02-06"). O carnaval vai da sexta à terça-feira, 47 dias antes
 * da Páscoa: antes disso é o pré, e depois, o pós.
 */
export function parteDoCarnaval(dia: string): ParteDoCarnaval {
  const [ano, mes, diaDoMes] = dia.split('-').map(Number);
  const terca = pascoa(ano) - 47 * UM_DIA;
  const data = Date.UTC(ano, mes - 1, diaDoMes);
  return data < terca - 4 * UM_DIA ? 'pre' : data <= terca ? 'carnaval' : 'pos';
}
