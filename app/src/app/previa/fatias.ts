import { diaIso, diaSeguinte } from '../dados/agenda';
import { BLOCOS } from '../dados/blocos';
import { Bloco } from '../dados/tipos';

/*
 * A prévia pronta da aba Blocos. A página pronta não sabe o dia, então, sem a prévia, a lista só
 * aparece depois que o app entra (na internet ruim, uns 4 s). Na montagem do site, a lista é montada
 * para cada momento em que ela muda (as fatias), e um script pequeno da página (scripts/publicar/
 * previa-da-lista.mjs) mostra a fatia de agora assim que ela chega, antes do app. Quando o app entra,
 * ele troca a prévia pela lista dele, igual.
 *
 * A lista só muda na virada do dia e quando um bloco começa, acaba ou sai em desfile (as horas de
 * `inicio`, `fim` e `desfile`, comparadas com a hora de agora): cada um desses momentos abre uma fatia.
 */

const HORA = /^\d{2}:\d{2}$/;
const NOME = /^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})$/;

/** O nome de uma fatia: "2027-02-06-1430". */
export function nomeDaFatia(dia: string, hora: string): string {
  return `${dia}-${hora.replace(':', '')}`;
}

/** As fatias, em ordem, de `hoje` até o dia depois do último bloco (o "acabou", que não muda mais). */
export function fatiasDaPrevia(hoje: Date, blocos: readonly Bloco[] = BLOCOS): string[] {
  if (blocos.length === 0) {
    return [];
  }
  const ultimoDia = blocos.reduce((ultimo, bloco) => (bloco.data > ultimo ? bloco.data : ultimo), blocos[0].data);
  const [ano, mes, dia] = ultimoDia.split('-').map(Number);
  const fim = diaIso(diaSeguinte(new Date(ano, mes - 1, dia, 12)));

  const fatias: string[] = [];
  for (let data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12); diaIso(data) <= fim; data = diaSeguinte(data)) {
    const iso = diaIso(data);
    const horas = new Set(['00:00']);
    for (const bloco of blocos) {
      if (bloco.data === iso) {
        for (const hora of [bloco.inicio, bloco.fim, bloco.desfile]) {
          if (hora && HORA.test(hora)) {
            horas.add(hora);
          }
        }
      }
    }
    fatias.push(...[...horas].sort().map((hora) => nomeDaFatia(iso, hora)));
  }
  return fatias;
}

/** O momento de uma fatia, no relógio do app ("2027-02-06-1430" → 6/2/2027, 14h30). */
export function momentoDaFatia(nome: string | null): Date | undefined {
  const partes = nome ? NOME.exec(nome) : null;
  if (!partes) {
    return undefined;
  }
  const [, ano, mes, dia, hora, minuto] = partes.map(Number);
  return new Date(ano, mes - 1, dia, hora, minuto);
}
