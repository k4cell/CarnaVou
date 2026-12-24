import { horaIso, jaAcabou, momentoDoBloco } from '../dados/agenda';
import { Concentracao, concentracoesDaAba } from '../dados/concentracoes';
import { artistasPorFama, famaDoBloco } from '../dados/consultas';
import { formatarHora } from '../dados/formato';
import { LugarDoAfter } from '../dados/lugares-do-after';
import { Bloco } from '../dados/tipos';
import { Ponto, distanciaEmMetros, textoDaDistancia } from '../localizacao/distancia';
import { pontoDoLugarDoAfter } from './pontos-do-after';

/** Quantos blocos a lista "Perto de você" recomenda. */
const QUANTOS = 3;
/** Quantos lugares a lista "Perto de você" mostra no mapa do After. */
const QUANTOS_NO_AFTER = 4;
/** Os grandes blocos (com artista conhecido) contam como se estivessem na metade da distância. */
const PESO_DO_GRANDE = 2;

export interface BlocoPerto {
  bloco: Bloco;
  /** O id do ponto do mapa onde o bloco se concentra. */
  ponto: string;
  /** A distância em linha reta até a concentração. */
  metros: number;
  /** Está rolando (já começou e não acabou)? Se não, começa mais tarde hoje. */
  rolando: boolean;
}

/** Uma linha da lista "Perto de você": tocar nela abre o cartão do ponto. */
export interface ItemPerto {
  /** O id do bloco ou, num bar do After, `after:` e o id do bar. */
  id: string;
  /** O id do ponto do mapa. */
  ponto: string;
  nome: string;
  /** "1,2 km · Rolando agora · Gloria Groove" */
  detalhe: string;
}

export interface ListaPerto {
  titulo: string;
  blocos: ItemPerto[];
}

/**
 * Os blocos para recomendar a quem tocou em "onde estou": os que estão rolando agora, os mais
 * perto primeiro. Os grandes blocos (com artista conhecido) ganham peso e contam como se
 * estivessem na metade da distância. Sem nenhum rolando, vêm os que ainda começam hoje.
 *
 * Fica com o mapa porque usa os pontos dos blocos: assim só é baixado junto com ele.
 */
export function blocosPertoDeVoce(voce: Ponto, agora: Date): BlocoPerto[] {
  const hora = horaIso(agora);
  const deHoje = concentracoesDaAba('hoje', agora).flatMap((ponto) =>
    ponto.blocos
      .filter((bloco) => !jaAcabou(bloco, hora))
      .map((bloco) => ({ bloco, ponto: ponto.id, metros: distanciaEmMetros(voce, ponto), rolando: bloco.inicio <= hora })),
  );
  const rolando = deHoje.filter((candidato) => candidato.rolando);
  const peso = ({ bloco, metros }: BlocoPerto) => (famaDoBloco(bloco) > 0 ? metros / PESO_DO_GRANDE : metros);
  return (rolando.length > 0 ? rolando : deHoje).sort((a, b) => peso(a) - peso(b)).slice(0, QUANTOS);
}

/** "1,2 km · Rolando agora · Gloria Groove" ou "1,2 km · Hoje às 18h · Gloria Groove". */
function detalheDoBloco(bloco: Bloco, metros: number, rolando: boolean): string {
  return [
    textoDaDistancia(metros),
    rolando ? 'Rolando agora' : `Hoje às ${formatarHora(bloco.inicio)}`,
    ...artistasPorFama([bloco]).slice(0, 1),
  ].join(' · ');
}

/** A lista "Perto de você" do mapa: os blocos de `blocosPertoDeVoce`, com o título que diz se já estão rolando. */
export function listaPertoDeVoce(voce: Ponto, agora: Date): ListaPerto {
  const blocos = blocosPertoDeVoce(voce, agora);
  return {
    titulo:
      blocos.length === 0 ? 'Perto de você' : blocos[0].rolando ? 'Rolando perto de você' : 'Mais tarde hoje, perto de você',
    blocos: blocos.map(({ bloco, ponto, metros, rolando }) => ({
      id: bloco.id,
      ponto,
      nome: bloco.nome,
      detalhe: detalheDoBloco(bloco, metros, rolando),
    })),
  };
}

/**
 * A lista "Perto de você" no After: os lugares e os blocos da noite (`pontos`) mais perto da pessoa,
 * do mais perto para o mais longe.
 */
export function listaPertoNoAfter(
  voce: Ponto,
  agora: Date,
  pontos: readonly Concentracao[],
  lugares: readonly LugarDoAfter[],
): ListaPerto {
  const blocos = pontos.flatMap((ponto) =>
    ponto.blocos.map((bloco) => {
      const metros = distanciaEmMetros(voce, ponto);
      return {
        id: bloco.id,
        ponto: ponto.id,
        nome: bloco.nome,
        metros,
        detalhe: detalheDoBloco(bloco, metros, momentoDoBloco(bloco, agora) === 'rolando'),
      };
    }),
  );
  const bares = lugares.map((lugar) => {
    const metros = distanciaEmMetros(voce, lugar);
    return {
      id: `after:${lugar.id}`,
      ponto: pontoDoLugarDoAfter(lugar.id)?.ponto ?? '',
      nome: lugar.nome,
      metros,
      detalhe: `${textoDaDistancia(metros)} · ${lugar.tipo}`,
    };
  });
  return {
    titulo: 'Perto de você',
    blocos: [...blocos, ...bares]
      .sort((a, b) => a.metros - b.metros)
      .slice(0, QUANTOS_NO_AFTER)
      .map(({ metros: _metros, ...item }) => item),
  };
}
