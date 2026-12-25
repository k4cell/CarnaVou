import { InjectionToken } from '@angular/core';

import { todosOsBlocos } from '../dados/correcoes';
import { NOMES_DAS_PARTES, parteDoCarnaval } from '../dados/partes-do-carnaval';
import { Bloco } from '../dados/tipos';
import { LinhaDaProgramacao, linhaDoBloco, whatsAppDaProgramacao } from './programacao';
import { PRONTAS_DO_ANO } from './prontas-do-ano';

/**
 * Uma programação pronta, como um panfleto: um dia, dois ou três blocos em sequência, perto um do
 * outro, para a pessoa pegar e ir. Os blocos vão pelo id e na ordem do horário.
 */
export interface ProgramacaoPronta {
  id: string;
  titulo: string;
  /** Uma linha que diz o que é o rolê. */
  chamada: string;
  blocos: readonly string[];
}

export const PROGRAMACOES_PRONTAS = new InjectionToken<readonly ProgramacaoPronta[]>('programações prontas', {
  providedIn: 'root',
  factory: () => PRONTAS_DO_ANO,
});

/** O que o cartão de uma pronta mostra. */
export interface CartaoDaPronta {
  id: string;
  titulo: string;
  chamada: string;
  /** "Sáb, 30/01 · Pré-carnaval" */
  quando: string;
  linhas: LinhaDaProgramacao[];
  blocos: Bloco[];
  whatsApp: string;
}

const DIAS_DA_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function quando(data: string): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  const semana = DIAS_DA_SEMANA[new Date(ano, mes - 1, dia).getDay()];
  return `${semana}, ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')} · ${NOMES_DAS_PARTES[parteDoCarnaval(data)]}`;
}

/**
 * Os cartões das prontas, na ordem da lista. O bloco que não está nos dados fica de fora, e a pronta
 * que ficou sem blocos ou que já passou inteira some (na página pronta, sem saber o dia, todas aparecem).
 */
export function cartoesDasProntas(prontas: readonly ProgramacaoPronta[], agora: Date | null): CartaoDaPronta[] {
  const porId = new Map(todosOsBlocos().map((bloco) => [bloco.id, bloco]));
  return prontas.flatMap((pronta) => {
    const blocos = pronta.blocos.flatMap((id) => porId.get(id) ?? []);
    const linhas = blocos.map((bloco) => linhaDoBloco(bloco, agora));
    if (blocos.length === 0 || linhas.every((linha) => linha.situacao === 'acabou')) {
      return [];
    }
    return [
      {
        id: pronta.id,
        titulo: pronta.titulo,
        chamada: pronta.chamada,
        quando: quando(blocos[0].data),
        linhas,
        blocos,
        whatsApp: whatsAppDaProgramacao(pronta.titulo, blocos, agora),
      },
    ];
  });
}
