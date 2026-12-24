import { Aba, desfileQueJaSaiu, momentoDoBloco } from '../dados/agenda';
import { artistasPorFama } from '../dados/consultas';
import { artistaEstaNoNome, formatarHora, partesDaData, textoDoHorario } from '../dados/formato';
import { Bloco } from '../dados/tipos';

/** Até quantos blocos o cartão pequeno mostra todos; com mais, mostra só os do horário de agora. */
const TODOS_NO_CARTAO_ATE = 3;
/** Quantos blocos o cartão pequeno mostra quando o ponto tem muitos. */
const BLOCOS_EM_DESTAQUE = 2;
/** Quantos dos outros blocos aparecem ao abrir o cartão; o resto fica na página do lugar. */
const BLOCOS_NO_CARTAO = 3;

/** Um bloco no cartão do ponto. */
export interface LinhaDoCartao {
  id: string;
  nome: string;
  /** Está rolando? Ganha o "Rolando agora" vermelho ao lado do nome, como nos cartões das listas. */
  rolando: boolean;
  /** Embaixo do nome, no cartão pequeno: os artistas ou, sem artista divulgado, o horário. */
  sobre: string;
  /** Na lista de quando o cartão abre: "13h" ou, na Geral, "sáb 14 fev · 13h". */
  quando: string;
  caminho: string[];
}

export interface BlocosDoCartao {
  /** Os que aparecem já no cartão pequeno. */
  destaque: LinhaDoCartao[];
  /** Os que aparecem ao abrir o cartão. */
  outros: LinhaDoCartao[];
  /** Quantos não estão no cartão pequeno ("+ 4 blocos aqui"). */
  escondidos: number;
  /** Quantos nem o cartão aberto mostra ("E mais 2 na página do lugar"). */
  mais: number;
}

/**
 * Os blocos de um ponto no cartão. No cartão pequeno (destaque), cada um com o nome e, embaixo, os
 * artistas ou, sem artista divulgado, o horário. Até 3 blocos, aparecem todos; com 4 ou mais, só
 * os 2 de agora ou dos próximos horários, e os outros aparecem ao abrir o cartão ("13h · Carna
 * Lau" em Hoje e Amanhã e, na Geral, com o dia na frente: "sáb 14 fev · 13h").
 */
export function blocosDoCartao(blocos: Bloco[], agora: Date | null, aba: Aba): BlocosDoCartao {
  const linha = (bloco: Bloco): LinhaDoCartao => {
    const { semana, dia, mes } = partesDaData(bloco.data);
    const noDia = aba === 'geral' ? `${semana} ${dia} ${mes} · ` : '';
    const artistas = artistasPorFama([bloco])
      .filter((nome) => !artistaEstaNoNome(bloco, nome))
      .join(', ');
    const momento = momentoDoBloco(bloco, agora);
    return {
      id: bloco.id,
      nome: bloco.nome,
      rolando: momento === 'rolando',
      sobre: artistas || noDia + textoDoHorario(bloco, momento),
      quando: noDia + formatarHora(bloco.inicio),
      caminho: ['/local', bloco.localId, bloco.id],
    };
  };
  let destaque = blocos;
  if (blocos.length > TODOS_NO_CARTAO_ATE) {
    const aindaVao = blocos.filter((bloco) => momentoDoBloco(bloco, agora) !== 'acabou');
    destaque = (aindaVao.length > 0 ? aindaVao : blocos).slice(0, BLOCOS_EM_DESTAQUE);
  }
  const resto = blocos.filter((bloco) => !destaque.includes(bloco));
  const outros = resto.slice(0, BLOCOS_NO_CARTAO);
  return {
    destaque: destaque.map(linha),
    outros: outros.map(linha),
    escondidos: resto.length,
    mais: resto.length - outros.length,
  };
}

/**
 * Os blocos do ponto que estão rolando e cujo desfile já saiu: podem não estar mais ali. Com vários blocos
 * no ponto, cada aviso começa pelo nome do bloco.
 */
export function avisosDoDesfile(blocos: Bloco[], agora: Date | null): string[] {
  return blocos.flatMap((bloco) => {
    const hora = desfileQueJaSaiu(bloco, agora);
    if (!hora) {
      return [];
    }
    return blocos.length === 1
      ? [`O desfile saiu às ${hora}: o bloco pode não estar mais aqui.`]
      : [`${bloco.nome}: o desfile saiu às ${hora} e o bloco pode não estar mais aqui.`];
  });
}
