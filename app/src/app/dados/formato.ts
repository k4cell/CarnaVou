import { Bloco, Estilo, MomentoDoBloco, Zona } from './tipos';

const FORMATO_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
const FORMATO_MES = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const FORMATO_DATA_LONGA = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const FORMATO_ATUALIZACAO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const NOMES_DOS_ESTILOS: Record<Estilo, string> = {
  samba: 'Samba',
  marchinha: 'Marchinha',
  axe: 'Axé',
  funk: 'Funk',
  pop: 'Pop',
  frevo: 'Frevo',
  eletronico: 'Eletrônico',
  sertanejo: 'Sertanejo',
  rock: 'Rock',
  forro: 'Forró',
  mpb: 'MPB',
};

export const NOMES_DAS_ZONAS: Record<Zona, string> = {
  centro: 'Centro',
  sul: 'Zona Sul',
  leste: 'Zona Leste',
  oeste: 'Zona Oeste',
  norte: 'Zona Norte',
};

/** Sem acento e em minúsculas, para comparar textos. */
export function semAcento(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** O artista já está no nome do bloco ("Monobloco", "Bicho Maluco Beleza, com Alceu Valença")? */
export function artistaEstaNoNome(bloco: Bloco, artista: string): boolean {
  return semAcento(bloco.nome).includes(semAcento(artista));
}

/** Cria a data a partir de "AAAA-MM-DD" sem mudar de dia por causa do fuso horário. */
function criarData(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Tira o ponto que o navegador põe depois da abreviação ("sáb." vira "sáb"). */
function semPonto(texto: string): string {
  return texto.replace('.', '');
}

/** "15:00" vira "15h" e "15:30" vira "15h30". */
export function formatarHora(hora: string): string {
  const [horas, minutos] = hora.split(':');
  return minutos === '00' ? `${Number(horas)}h` : `${Number(horas)}h${minutos}`;
}

/** "04/11/2026 às 18h55", sempre na hora de São Paulo, seja qual for o fuso do celular. */
export function dataDaAtualizacao(iso: string): string {
  const partes = FORMATO_ATUALIZACAO.formatToParts(new Date(iso));
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find(({ type }) => type === tipo)?.value ?? '';
  return `${parte('day')}/${parte('month')}/${parte('year')} às ${formatarHora(`${parte('hour')}:${parte('minute')}`)}`;
}

/** Dia do banner: "sáb", "30", "jan". */
export function partesDaData(iso: string): { semana: string; dia: string; mes: string } {
  const data = criarData(iso);
  return {
    semana: semPonto(FORMATO_SEMANA.format(data)),
    dia: String(data.getDate()),
    mes: semPonto(FORMATO_MES.format(data)),
  };
}

/** "domingo, 31 de janeiro", com a primeira letra maiúscula. */
export function dataPorExtenso(iso: string): string {
  const texto = FORMATO_DATA_LONGA.format(criarData(iso));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "no sábado, 7 de fevereiro" ou "na sexta-feira, 13 de fevereiro", para o meio da frase. */
export function diaNaFrase(dia: string): string {
  const texto = dataPorExtenso(dia).toLowerCase();
  return `${/^(sábado|domingo)/.test(texto) ? 'no' : 'na'} ${texto}`;
}

/**
 * As linhas do horário na página do bloco, só com as horas que a gente sabe: "Começa às 13h" e, embaixo,
 * "Desfile às 14h · termina às 18h". Rolando, "Começou às 13h"; depois, "Começou às 13h" e "Acabou às 18h".
 */
export function linhasDoHorario(bloco: Bloco, momento: MomentoDoBloco = 'antes'): string[] {
  const comeco = `${momento === 'antes' ? 'Começa' : 'Começou'} às ${formatarHora(bloco.inicio)}`;
  const resto: string[] = [];
  if (bloco.desfile && momento !== 'acabou') {
    resto.push(`desfile às ${formatarHora(bloco.desfile)}`);
  }
  if (bloco.fim) {
    resto.push(`${momento === 'acabou' ? 'acabou' : 'termina'} às ${formatarHora(bloco.fim)}`);
  }
  const embaixo = resto.join(' · ');
  return embaixo ? [comeco, embaixo.charAt(0).toUpperCase() + embaixo.slice(1)] : [comeco];
}

/**
 * O horário curto dos cartões: "15h · até 18h" antes de começar, "11h às 17h" enquanto rola (o
 * "Rolando agora" e a cor do horário já dizem em que pé o bloco está) e "11h · acabou às 17h" depois.
 * Sem a hora do fim: "15h" (ou "Desde as 13h", rolando).
 */
export function horarioDoCartao(bloco: Bloco, momento: MomentoDoBloco = 'antes'): string {
  const inicio = formatarHora(bloco.inicio);
  if (!bloco.fim) {
    return momento === 'rolando' ? `Desde as ${inicio}` : inicio;
  }
  const fim = formatarHora(bloco.fim);
  if (momento === 'rolando') {
    return `${inicio} às ${fim}`;
  }
  return `${inicio} · ${momento === 'acabou' ? 'acabou às' : 'até'} ${fim}`;
}

/**
 * "Começa às 13h" e, quando a gente sabe, "Começa às 13h · vai até 20h". Enquanto o bloco está
 * rolando, só o horário: "Das 13h às 20h" (ou "Desde as 13h"), porque a tela já avisa que é agora.
 * Depois que acabou, "Começou às 13h · acabou às 20h".
 */
export function textoDoHorario(bloco: Bloco, momento: MomentoDoBloco = 'antes'): string {
  if (momento === 'rolando') {
    return bloco.fim
      ? `Das ${formatarHora(bloco.inicio)} às ${formatarHora(bloco.fim)}`
      : `Desde as ${formatarHora(bloco.inicio)}`;
  }
  const inicio = `${momento === 'antes' ? 'Começa' : 'Começou'} às ${formatarHora(bloco.inicio)}`;
  if (!bloco.fim) {
    return inicio;
  }
  return `${inicio} · ${momento === 'acabou' ? 'acabou às' : 'vai até'} ${formatarHora(bloco.fim)}`;
}
