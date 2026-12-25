import { BLOCOS } from '../dados/blocos';
import { CORES_DAS_LINHAS, ESTACOES, ESTACOES_DO_BLOCO } from '../dados/estacoes-dos-blocos';
import { ITINERARIOS, ITINERARIO_DO_BLOCO } from '../dados/itinerarios';
import { LOCAIS } from '../dados/locais';
import { LUGARES_DO_AFTER } from '../dados/lugares-do-after';
import { TRAJETOS, TRAJETO_DO_BLOCO } from '../dados/pontos-dos-blocos';
import { ENDERECO_DO_SITE } from '../divulgacao/endereco-do-site';
import { PRONTAS_DO_ANO } from '../programacao/prontas-do-ano';

/**
 * Os dados do site no app da loja. O app leva uma cópia dentro do pacote, para abrir sem internet desde
 * a primeira vez, e baixa a do site (o dados.json, de scripts/publicar/dados-do-app.mjs), para mostrar os
 * mesmos blocos que ele sem esperar uma versão nova na loja.
 */

const CHAVE = 'carnavou.dados-do-site';
/** O mesmo do dados-do-app.mjs. */
const FORMATO = 1;
/** Voltando para o app, só olha de novo depois deste tempo. */
const INTERVALO = 10 * 60_000;
/** Na multidão, um pedido que demora mais do que isso não vai chegar. */
const TEMPO_LIMITE = 20_000;

const LISTAS: Record<string, readonly unknown[]> = {
  BLOCOS,
  LOCAIS,
  ITINERARIOS,
  TRAJETOS,
  ESTACOES,
  LUGARES_DO_AFTER,
  PRONTAS_DO_ANO,
};
const TABELAS: Record<string, object> = {
  ITINERARIO_DO_BLOCO,
  TRAJETO_DO_BLOCO,
  ESTACOES_DO_BLOCO,
  CORES_DAS_LINHAS,
};

type Dados = Record<string, unknown> & { atualizadoEm: string };

const ehTabela = (valor: unknown) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Os dados do arquivo ou, se ele não serve (cortado, de outro formato, com bloco sem lugar), `null`. */
export function lerDados(texto: string | null): Dados | null {
  try {
    const dados = JSON.parse(texto ?? '') as Dados & { formato: number; BLOCOS: typeof BLOCOS; LOCAIS: typeof LOCAIS };
    const inteiro =
      dados.formato === FORMATO &&
      !Number.isNaN(Date.parse(dados.atualizadoEm)) &&
      Object.keys(LISTAS).every((nome) => Array.isArray(dados[nome])) &&
      Object.keys(TABELAS).every((nome) => ehTabela(dados[nome])) &&
      dados.BLOCOS.length > 0;
    if (!inteiro) {
      return null;
    }
    const lugares = new Set(dados.LOCAIS.map((local) => local.id));
    const certos = dados.BLOCOS.every(
      (bloco) =>
        !!bloco.id && !!bloco.nome && !!bloco.data && !!bloco.inicio && Array.isArray(bloco.atracoes) && lugares.has(bloco.localId),
    );
    return certos ? dados : null;
  } catch {
    return null;
  }
}

/** Troca os dados do app pelos do site, nas mesmas listas que o resto do app já usa. */
function usar(dados: Dados): void {
  for (const [nome, lista] of Object.entries(LISTAS)) {
    (lista as unknown[]).splice(0, lista.length, ...(dados[nome] as unknown[]));
  }
  for (const [nome, tabela] of Object.entries(TABELAS)) {
    for (const chave of Object.keys(tabela)) {
      delete (tabela as Record<string, unknown>)[chave];
    }
    Object.assign(tabela, dados[nome]);
  }
}

/** De quando são os dados que vieram no pacote (scripts/app/preparar.mjs grava no index.html). */
function dataDoPacote(): number {
  return Date.parse(document.querySelector<HTMLMetaElement>('meta[name="dados-de"]')?.content ?? '') || 0;
}

function lerDoAparelho(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

/**
 * Põe em uso os últimos dados baixados, se forem mais novos que os do pacote. Tem que rodar antes de o app
 * montar a primeira tela.
 */
export function usarOsDadosGuardados(): void {
  const dados = lerDados(lerDoAparelho());
  if (dados && Date.parse(dados.atualizadoEm) > dataDoPacote()) {
    usar(dados);
  }
}

/** Baixa os dados do site e guarda, se forem outros e mais novos que os do pacote. Diz se guardou. */
export async function baixarOsDados(): Promise<boolean> {
  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), TEMPO_LIMITE);
  try {
    // O `no-cache` só confere se o arquivo mudou: quando não mudou, o site não manda de novo.
    const resposta = await fetch(`${ENDERECO_DO_SITE}dados.json`, { cache: 'no-cache', signal: controle.signal });
    const texto = resposta.ok ? await resposta.text() : null;
    const dados = lerDados(texto);
    if (!texto || !dados || Date.parse(dados.atualizadoEm) <= dataDoPacote() || texto === lerDoAparelho()) {
      return false;
    }
    localStorage.setItem(CHAVE, texto);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(limite);
  }
}

/**
 * Mantém os dados iguais aos do site: olha ao abrir, quando a internet volta e ao voltar para o app. Os
 * dados novos entram recarregando a tela, sem atrapalhar: na hora, se a pessoa acabou de abrir o app e
 * ainda não tocou em nada, ou então quando ela sair do app. Devolve como parar.
 */
export function manterOsDadosEmDia(recarregar: () => void): () => void {
  const fim = new AbortController();
  const { signal } = fim;
  let tocou = false;
  let temNovos = false;
  let baixando = false;
  let ultimaVez = 0;
  const aoTocar = () => (tocou = true);
  addEventListener('pointerdown', aoTocar, { once: true, capture: true, signal });

  const procurar = async () => {
    if (baixando || temNovos) {
      return;
    }
    baixando = true;
    ultimaVez = Date.now();
    temNovos = await baixarOsDados();
    baixando = false;
    if (!signal.aborted && temNovos && (!tocou || document.visibilityState === 'hidden')) {
      recarregar();
    }
  };
  addEventListener('online', () => void procurar(), { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (temNovos) {
        recarregar();
      }
    } else if (Date.now() - ultimaVez > INTERVALO) {
      void procurar();
    }
  }, { signal });
  void procurar();
  return () => fim.abort();
}
