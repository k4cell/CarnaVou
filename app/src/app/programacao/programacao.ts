import { momentoDoBloco } from '../dados/agenda';
import { acharLocal, artistasPorFama, semAData } from '../dados/consultas';
import { todosOsBlocos } from '../dados/correcoes';
import { artistaEstaNoNome, dataPorExtenso, formatarHora } from '../dados/formato';
import { NOMES_DAS_PARTES, ParteDoCarnaval, parteDoCarnaval } from '../dados/partes-do-carnaval';
import { Bloco, Local, Zona } from '../dados/tipos';
import { enderecoCompleto } from '../divulgacao/endereco-do-site';

/*
 * As regras da aba Programação, sem depender da tela: a lista separada em pré, carnaval e pós, o texto que
 * vai para o grupo e o link que leva a programação junto.
 */

/** Um bloco numa linha: "Quem Pede, Pede · Ivete Sangalo (30/01) - Ibirapuera". */
export interface LinhaDaProgramacao {
  id: string;
  nome: string;
  /** O artista mais famoso, quando o nome do bloco já não diz. */
  artista: string;
  /** "30/01" */
  dia: string;
  /** "8h" */
  hora: string;
  lugar: string;
  /** A zona do lugar: a cor da faixa ao lado da linha. */
  zona: Zona | null;
  situacao: 'cancelado' | 'acabou' | null;
  caminho: string[];
}

export interface ParteDaProgramacao {
  parte: ParteDoCarnaval;
  nome: string;
  periodo: string;
  linhas: LinhaDaProgramacao[];
}

const porDiaEHora = (a: Bloco, b: Bloco) => (a.data + a.inicio).localeCompare(b.data + b.inicio);

/** O lugar do jeito que se escreve no grupo: "Ibirapuera", "Av. Hélio Pellegrino", "Rua da Consolação". */
export function lugarCurto(local: Local | undefined): string {
  return (local?.nome ?? '')
    .replace(/^Parque /, '')
    .replace(/^Avenida /, 'Av. ')
    .replace(/(, | e ).*$/, '');
}

/** "30 de janeiro", "30 e 31 de janeiro" ou "6 a 9 de fevereiro", do primeiro ao último dia. */
export function periodo(dias: string[]): string {
  const unicos = [...new Set(dias)];
  const porExtenso = (dia: string) => dataPorExtenso(dia).split(', ')[1];
  const [primeiro, ultimo] = [porExtenso(unicos[0]), porExtenso(unicos[unicos.length - 1])];
  if (unicos.length === 1) {
    return primeiro;
  }
  const mesmoMes = unicos[0].slice(0, 7) === unicos[unicos.length - 1].slice(0, 7);
  return `${mesmoMes ? primeiro.split(' de ')[0] : primeiro} ${unicos.length === 2 ? 'e' : 'a'} ${ultimo}`;
}

function linhaDoBloco(bloco: Bloco, agora: Date | null): LinhaDaProgramacao {
  const [, mes, dia] = bloco.data.split('-');
  const local = acharLocal(bloco.localId);
  return {
    id: bloco.id,
    nome: bloco.nome,
    artista: artistasPorFama([bloco]).filter((nome) => !artistaEstaNoNome(bloco, nome))[0] ?? '',
    dia: `${dia}/${mes}`,
    hora: formatarHora(bloco.inicio),
    lugar: lugarCurto(local),
    zona: local?.zona ?? null,
    situacao: bloco.cancelado ? 'cancelado' : momentoDoBloco(bloco, agora) === 'acabou' ? 'acabou' : null,
    caminho: ['/local', bloco.localId, bloco.id],
  };
}

/** Os blocos por dia e hora, separados em pré, carnaval e pós. A parte sem nenhum bloco não aparece. */
export function separarEmPartes(blocos: Bloco[], agora: Date | null = null): ParteDaProgramacao[] {
  const emOrdem = [...blocos].sort(porDiaEHora);
  return (['pre', 'carnaval', 'pos'] as const).flatMap((parte) => {
    const daParte = emOrdem.filter((bloco) => parteDoCarnaval(bloco.data) === parte);
    return daParte.length === 0
      ? []
      : [
          {
            parte,
            nome: NOMES_DAS_PARTES[parte],
            periodo: periodo(daParte.map((bloco) => bloco.data)),
            linhas: daParte.map((bloco) => linhaDoBloco(bloco, agora)),
          },
        ];
  });
}

/** Os blocos que ainda dá para pôr numa programação: sem os cancelados e sem os que já acabaram. */
export function blocosParaEscolher(agora: Date | null): Bloco[] {
  return todosOsBlocos().filter((bloco) => !bloco.cancelado && momentoDoBloco(bloco, agora) !== 'acabou');
}

/**
 * O código curto de um bloco no link: cinco letras tiradas do nome e o dia ("k3x9a30"). Assim o link não
 * fica gigante no grupo e, se a data do bloco mudar, ele ainda é achado pelo nome.
 */
export function codigoDoBloco(bloco: Bloco): string {
  let conta = 5381;
  for (const letra of semAData(bloco.id)) {
    conta = (Math.imul(conta, 33) ^ letra.charCodeAt(0)) >>> 0;
  }
  return (conta % 36 ** 5).toString(36).padStart(5, '0') + bloco.data.slice(8);
}

/**
 * O endereço que abre a programação no celular de quem recebe. Os blocos e o nome vão depois do "#", a
 * parte do endereço que o navegador não manda para o site.
 */
export function linkDaProgramacao(nome: string, blocos: Bloco[]): string {
  // O que o encodeURIComponent deixa passar e alguns apps cortam do fim do link.
  const nomeNoLink = encodeURIComponent(nome).replace(/[!'()*]/g, (letra) => `%${letra.charCodeAt(0).toString(16)}`);
  const codigos = [...blocos].sort(porDiaEHora).map(codigoDoBloco).join('.');
  return `${enderecoCompleto('/programacao')}#b=${codigos}${nome ? `&n=${nomeNoLink}` : ''}`;
}

/** Lê o que veio depois do "#" do link. Sem nenhum bloco conhecido, não tem programação. */
export function lerDoLink(fragmento: string | null): { nome: string; blocos: Bloco[] } | null {
  const achado = /^b=([a-z0-9.]+)(?:&n=(.*))?$/s.exec(fragmento ?? '');
  if (!achado) {
    return null;
  }
  const todos = todosOsBlocos().map((bloco) => ({ bloco, codigo: codigoDoBloco(bloco) }));
  const blocos = achado[1].split('.').flatMap((codigo) => {
    const doLink =
      todos.find((candidato) => candidato.codigo === codigo) ??
      todos.find((candidato) => candidato.codigo.slice(0, 5) === codigo.slice(0, 5));
    return doLink ? [doLink.bloco] : [];
  });
  const unicos = [...new Set(blocos)];
  return unicos.length > 0 ? { nome: (achado[2] ?? '').trim().slice(0, TAMANHO_DO_NOME), blocos: unicos } : null;
}

/** Até quantas letras cabe no nome de uma programação. */
export const TAMANHO_DO_NOME = 40;

/** A mensagem do grupo: o nome, as partes do carnaval com um bloco por linha e o link. */
export function mensagemDaProgramacao(nome: string, blocos: Bloco[], agora: Date | null = null): string {
  const partes = separarEmPartes(blocos, agora).map(({ nome: parte, linhas }) =>
    [
      `*${parte}:*`,
      ...linhas.map(
        ({ nome: bloco, artista, dia, hora, lugar, situacao }) =>
          `${bloco}${artista ? ` · ${artista}` : ''} (${dia}, ${hora}) - ${lugar}${situacao === 'cancelado' ? ' (cancelado)' : ''}`,
      ),
    ].join('\n'),
  );
  return [...(nome ? [`*${nome}*`] : []), ...partes, `Abre no CarnaVou:\n${linkDaProgramacao(nome, blocos)}`].join('\n\n');
}

/** Abre o WhatsApp com a mensagem pronta, para a pessoa escolher a conversa. */
export function whatsAppDaProgramacao(nome: string, blocos: Bloco[], agora: Date | null = null): string {
  return `https://wa.me/?text=${encodeURIComponent(mensagemDaProgramacao(nome, blocos, agora))}`;
}
