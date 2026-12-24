import { InjectionToken } from '@angular/core';

import { todosOsBlocos } from '../dados/correcoes';
import { NOMES_DAS_PARTES, parteDoCarnaval } from '../dados/partes-do-carnaval';
import { Bloco } from '../dados/tipos';
import { LinhaDaProgramacao, linhaDoBloco, whatsAppDaProgramacao } from './programacao';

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

/**
 * As prontas de 2027, montadas com os blocos em alta, os que as notícias põem entre os principais e o
 * que fica perto, no mesmo dia. Ao trocar de ano, o `dados-reais.spec.ts` avisa o que não existe mais.
 */
const PRONTAS_DE_2027: readonly ProgramacaoPronta[] = [
  {
    id: 'sabado-no-ibirapuera',
    titulo: 'Sábado no Ibirapuera',
    chamada: 'Ivete, Mariana Aydar e Alceu, sem sair do parque',
    blocos: ['carnafacul-quem-pede-pede-30-01', 'forrozin-30-01', 'bicho-maluco-beleza-com-alceu-valenca-30-01'],
  },
  {
    id: 'sabado-na-zona-oeste',
    titulo: 'Sábado na Zona Oeste',
    chamada: 'Do Sumaré a Pinheiros e de volta',
    blocos: ['bangalafumenga-30-01', 'bloco-casa-comigo-30-01', 'ritaleena-30-01'],
  },
  {
    id: 'domingo-no-ibirapuera',
    titulo: 'Domingo no Ibirapuera',
    chamada: 'Monobloco cedo e Quintal dos Prettos depois',
    blocos: ['monobloco-31-01', 'quintal-dos-prettos-31-01'],
  },
  {
    id: 'domingo-na-zona-sul',
    titulo: 'Domingo na Zona Sul',
    chamada: 'Banda Eva na Hélio Pellegrino e Sambão na Laguna',
    blocos: ['banda-eva-31-01', 'sambao-31-01'],
  },
  {
    id: 'domingo-de-lexa-e-baixo-augusta',
    titulo: 'Lexa e Baixo Augusta',
    chamada: 'Da Barra Funda à Consolação',
    blocos: ['bloco-da-lexa-31-01', 'academicos-do-baixo-augusta-31-01'],
  },
  {
    id: 'sabado-de-carnaval-no-ibirapuera',
    titulo: 'Sábado de carnaval no parque',
    chamada: 'Lauana Prado e Agrada Gregos, no Ibirapuera',
    blocos: ['carna-lau-06-02', 'agrada-gregos-06-02'],
  },
  {
    id: 'sabado-de-carnaval-no-centro',
    titulo: 'Sábado de carnaval no Centro',
    chamada: 'Tarado Ni Você e MinhoQueens, na mesma avenida',
    blocos: ['tarado-ni-voce-06-02', 'bloco-minhoqueens-06-02'],
  },
  {
    id: 'domingo-de-carnaval-no-ibirapuera',
    titulo: 'Domingo de carnaval no parque',
    chamada: 'Michel Teló e Pocah, sem sair do Ibirapuera',
    blocos: ['bloco-sertanejinho-do-telo-07-02', 'bloco-da-pocah-07-02'],
  },
  {
    id: 'segunda-na-laguna',
    titulo: 'Segunda na Laguna',
    chamada: 'Ne-Yo e Timbalada, na mesma rua',
    blocos: ['bloco-do-ne-yo-08-02', 'timbalada-08-02'],
  },
  {
    id: 'terca-de-frevo-e-axe',
    titulo: 'Terça de frevo e axé',
    chamada: 'Galo da Madrugada de manhã, Carlinhos Brown à tarde',
    blocos: ['galo-da-madrugada-09-02', 'carlinhos-brown-09-02'],
  },
  {
    id: 'pos-de-axe',
    titulo: 'Pós de axé',
    chamada: 'Alexandre Peixe, Saulo e BaianaSystem',
    blocos: ['axezin-alexandre-peixe-13-02', 'saulo-13-02', 'baianasystem-13-02'],
  },
  {
    id: 'domingo-de-pos',
    titulo: 'Domingo de pós',
    chamada: 'Vem com o Gigante cedo, Pipoca da Rainha à tarde',
    blocos: ['carnafacul-vem-com-o-gigante-14-02', 'pipoca-da-rainha-14-02'],
  },
];

export const PROGRAMACOES_PRONTAS = new InjectionToken<readonly ProgramacaoPronta[]>('programações prontas', {
  providedIn: 'root',
  factory: () => PRONTAS_DE_2027,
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
