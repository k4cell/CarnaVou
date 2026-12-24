import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { APARELHO } from '../aparelho/aparelho';
import { Aba, blocosDaAba, cartoesDaAba } from '../dados/agenda';
import { Bloco } from '../dados/tipos';
import { trajetoDoBloco } from '../dados/trajetos';
import { criarGeolocalizacaoFalsa, Resposta } from '../localizacao/geolocalizacao-falsa';
import { CONSULTAR_PERMISSAO, GEOLOCALIZACAO, PermissaoDoCelular } from '../localizacao/localizacao';
import { Relogio } from '../relogio/relogio';
import { CARREGAR_MAPLIBRE } from './maplibre';
import { criarMapLibreFalso, esperarOMapa } from './maplibre-falso';
import { PaginaMapa } from './pagina-mapa';

/**
 * O que os testes da página do mapa usam: as datas, as pessoas e o `renderizar`, que abre o mapa com o
 * MapLibre falso e o celular falso. Só os testes importam este arquivo.
 */

// Sábado de carnaval de 2026, duas da tarde: tem bloco hoje e amanhã.
export const SABADO_14H = new Date(2026, 1, 14, 14, 0);
// Sexta, antes do pré-carnaval: não tem bloco hoje nem amanhã.
export const SEXTA_ANTES = new Date(2026, 0, 30, 12, 0);

// Uma pessoa na Avenida Paulista, e outra no Rio de Janeiro.
export const NA_PAULISTA: Resposta = { ok: { lat: -23.5614, lng: -46.6559, precisao: 40 } };
export const NO_RIO: Resposta = { ok: { lat: -22.9068, lng: -43.1729, precisao: 40 } };

export interface Celular {
  /** O que o celular responde quando a posição é pedida. */
  resposta?: Resposta;
  /** O que o navegador diz sobre a permissão, sem abrir o aviso do celular. */
  permissao?: PermissaoDoCelular | null;
  /** O navegador não tem localização. */
  semLocalizacao?: boolean;
  /** É um iPhone (e, se for, se o app foi aberto pelo ícone da tela de início). */
  iphone?: { instalado: boolean };
}

/** O ponto como texto, para comparar posições sem brigar com as casas decimais. */
export const comoTexto = ([lng, lat]: [number, number]) => `${lng.toFixed(5)},${lat.toFixed(5)}`;

/** Os blocos da aba que têm ponto no mapa, como o mapa os junta: um grupo por ponto. */
export function pontosDaAba(aba: Aba, agora: Date): Map<string, Bloco[]> {
  const pontos = new Map<string, Bloco[]>();
  for (const { local } of cartoesDaAba(aba, agora)) {
    for (const bloco of blocosDaAba(aba, local.id, agora)) {
      const trajeto = trajetoDoBloco(bloco.id);
      if (trajeto) {
        const chave = comoTexto(trajeto.inicio);
        pontos.set(chave, [...(pontos.get(chave) ?? []), bloco]);
      }
    }
  }
  return pontos;
}

/** Um ponto da aba que cumpre a condição, com os blocos dele (o que vem primeiro na frente). */
export function acharPonto(aba: Aba, condicao: (blocos: Bloco[]) => boolean): Bloco[] {
  const achado = [...pontosDaAba(aba, SABADO_14H).values()].find(condicao);
  if (!achado) {
    throw new Error('nenhum ponto da aba serve para este teste');
  }
  return achado;
}

export async function renderizar(
  agora?: Date,
  celular: Celular = {},
  endereco: { lugar?: string; bloco?: string; after?: string } = {},
  antesDeAbrir?: () => void,
) {
  const falso = criarMapLibreFalso();
  const geo = criarGeolocalizacaoFalsa(celular.resposta ?? NA_PAULISTA);
  let consultas = 0;
  await TestBed.configureTestingModule({
    imports: [PaginaMapa],
    providers: [
      provideRouter([]),
      { provide: CARREGAR_MAPLIBRE, useValue: () => Promise.resolve(falso.biblioteca) },
      { provide: GEOLOCALIZACAO, useValue: celular.semLocalizacao ? null : geo.api },
      { provide: APARELHO, useValue: { ehIphone: !!celular.iphone, instalado: !!celular.iphone?.instalado, dentroDeOutroApp: false } },
      {
        provide: CONSULTAR_PERMISSAO,
        useValue: async () => {
          consultas++;
          return celular.permissao === undefined ? 'prompt' : celular.permissao;
        },
      },
    ],
  }).compileComponents();
  if (agora) {
    TestBed.inject(Relogio).definir(agora);
  }
  antesDeAbrir?.();
  const fixture = TestBed.createComponent(PaginaMapa);
  for (const [nome, valor] of Object.entries(endereco)) {
    fixture.componentRef.setInput(nome, valor);
  }
  await esperarOMapa(fixture);
  falso.mapas[0].carregar();
  await esperarOMapa(fixture);
  const tela = fixture.nativeElement as HTMLElement;

  /** As posições das bolinhas no mapa, mais a do pino (o ponto escolhido sai das bolinhas). */
  /** Onde ficam os pontos dos blocos (e, com `comAfter`, também os bares do After, que estão sempre lá). */
  const posicoes = (comAfter = false) =>
    [
      ...falso.mapas[0]
        .pontos()
        .filter((ponto) => comAfter || !ponto.id.startsWith('after:'))
        .map((ponto) => ponto.posicao),
      ...falso
        .pinos()
        .filter((pino) => comAfter || !pino.elemento.classList.contains('pino-after'))
        .map((pino) => pino.posicao!),
    ]
      .map(comoTexto)
      .sort();
  const cartao = () => tela.querySelector<HTMLElement>('.cartao-do-ponto');
  /** O cartão abre pequeno; tocar na alça mostra o resto (itinerário, artistas, blocos). */
  const abrirOCartao = async () => {
    if (cartao()?.querySelector('.alca')?.getAttribute('aria-expanded') !== 'true') {
      cartao()?.querySelector<HTMLButtonElement>('.alca')?.click();
      await esperarOMapa(fixture);
    }
  };
  /** Toca na bolinha onde o bloco se concentra. */
  const tocarNoBloco = async (bloco: Bloco) => {
    const inicio = comoTexto(trajetoDoBloco(bloco.id)!.inicio);
    const ponto = falso.mapas[0].pontos().find((candidato) => comoTexto(candidato.posicao) === inicio);
    if (!ponto) {
      throw new Error(`o ponto de ${bloco.nome} não está no mapa`);
    }
    falso.mapas[0].tocarNoPonto(ponto.id);
    await esperarOMapa(fixture);
  };
  const tocarNaAba = async (nome: string) => {
    Array.from(tela.querySelectorAll<HTMLButtonElement>('.aba'))
      .find((aba) => aba.textContent?.trim() === nome)
      ?.click();
    await esperarOMapa(fixture);
  };
  const linhasNoMapa = () => {
    const dados = falso.mapas[0].fontes.get('trajetos')?.dados as
      | { features: { properties: { id: string }; geometry: { type: string; coordinates: unknown } }[] }
      | undefined;
    return (dados?.features ?? []).filter((desenho) => desenho.geometry.type === 'LineString');
  };
  const botaoOndeEstou = () => tela.querySelector<HTMLButtonElement>('.botao-redondo')!;
  const tocarEmOndeEstou = async () => {
    botaoOndeEstou().click();
    await esperarOMapa(fixture);
  };
  const botaoDaExplicacao = (nome: string) =>
    Array.from(tela.querySelectorAll<HTMLButtonElement>('app-explicacao-da-localizacao button')).find(
      (botao) => botao.textContent?.trim() === nome,
    );
  const explicacao = () => tela.querySelector('app-explicacao-da-localizacao');
  const aviso = () => tela.querySelector('.aviso')?.textContent?.trim() ?? null;
  return {
    fixture,
    tela,
    falso,
    geo,
    consultas: () => consultas,
    posicoes,
    cartao,
    abrirOCartao,
    tocarNoBloco,
    tocarNaAba,
    linhasNoMapa,
    botaoOndeEstou,
    tocarEmOndeEstou,
    botaoDaExplicacao,
    explicacao,
    aviso,
  };
}

export const umBloco = (blocos: Bloco[]) => blocos.length === 1;
