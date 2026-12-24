import { TestBed } from '@angular/core/testing';

import { BLOCOS } from '../dados/blocos';
import { blocosDaNoite } from '../dados/lista-de-blocos';
import { LUGARES_DO_AFTER } from '../dados/lugares-do-after';
import { trajetoDoBloco } from '../dados/trajetos';
import { distanciaEmMetros, textoDaDistancia } from '../localizacao/distancia';
import { Localizacao } from '../localizacao/localizacao';
import { linksDeIr } from './links';
import { esperarOMapa } from './maplibre-falso';
import { SABADO_14H, comoTexto, renderizar } from './pagina-mapa-no-teste';
import { PONTOS_DO_AFTER } from './pontos-do-after';

describe('PaginaMapa, vindo do After', () => {
  const noMapa = (lugar: { lat: number; lng: number }) => comoTexto([lugar.lng, lugar.lat]);
  // O primeiro dia, ao meio-dia, que tem bloco da noite com ponto no mapa.
  const DIA_COM_NOITE = [...new Set(BLOCOS.map((bloco) => bloco.data))]
    .sort()
    .map((dia) => new Date(`${dia}T12:00:00`))
    .find((agora) => blocosDaNoite('hoje', agora).some((bloco) => trajetoDoBloco(bloco.id)))!;

  it('mostra os bares e os blocos da noite de hoje, sem as abas de dia', async () => {
    const { tela, posicoes, falso } = await renderizar(DIA_COM_NOITE, {}, { after: 'sim' });
    expect(tela.querySelector('app-abas-do-dia')).toBeNull();
    expect(tela.querySelector('.titulo-do-after')?.textContent).toContain('After de hoje');
    expect(tela.querySelector('.titulo-do-after a')?.getAttribute('href')).toBe('/mapa');
    const daNoite = blocosDaNoite('hoje', DIA_COM_NOITE).flatMap((bloco) => {
      const trajeto = trajetoDoBloco(bloco.id);
      return trajeto ? [comoTexto(trajeto.inicio)] : [];
    });
    expect(daNoite.length).toBeGreaterThan(0);
    const esperados = [...new Set([...daNoite, ...PONTOS_DO_AFTER.map(noMapa)])].sort();
    expect(posicoes(true)).toEqual(esperados);
    // Os lugares do After ficam roxos (no mapa, pinos pequenos com a lua, e não bolinhas).
    const doAfter = falso.mapas[0].pontos().filter((ponto) => ponto.id.startsWith('after:'));
    expect(doAfter.length).toBe(PONTOS_DO_AFTER.length);
    expect(new Set(doAfter.map((ponto) => ponto.cor))).toEqual(new Set(['#6a0dad']));
  });

  it('fora do After, os bares continuam no mapa, sem mudar o zoom, e abrem o cartão deles', async () => {
    const { fixture, cartao, falso } = await renderizar(SABADO_14H);
    const doAfter = falso.mapas[0].pontos().filter((ponto) => ponto.id.startsWith('after:'));
    expect(doAfter.length).toBe(PONTOS_DO_AFTER.length);
    const [enquadramento] = falso.mapas[0].enquadramentos;
    const noZoom = (enquadramento.limites.pontos as [number, number][]).map(comoTexto);
    expect(PONTOS_DO_AFTER.some((ponto) => noZoom.includes(noMapa(ponto)))).toBe(false);
    const [primeiro] = PONTOS_DO_AFTER;
    falso.mapas[0].tocarNoPonto(primeiro.ponto);
    await esperarOMapa(fixture);
    expect(cartao()?.querySelector('.nome')?.textContent).toBe(primeiro.lugares[0].nome);
  });

  it('abre já no lugar pedido, com o que ele é e os botões de ir', async () => {
    const lugar = LUGARES_DO_AFTER[0];
    const { cartao, falso } = await renderizar(SABADO_14H, {}, { after: lugar.id });
    expect(cartao()?.querySelector('.nome')?.textContent).toBe(lugar.nome);
    expect(cartao()?.querySelector('.sobre')?.textContent).toBe(`${lugar.tipo} · ${lugar.endereco}`);
    const links = Array.from(cartao()!.querySelectorAll<HTMLAnchorElement>('.acoes a'));
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Ir a pé', 'Uber', 'Metrô']);
    const [pino] = falso.pinos();
    expect(comoTexto(pino.posicao!)).toBe(noMapa(lugar));
    expect(pino.elemento.classList.contains('pino-after')).toBe(true);
  });

  it('o × do lugar do After minimiza (só o nome e os botões de ir) e a seta volta', async () => {
    const lugar = LUGARES_DO_AFTER[0];
    const { fixture, cartao } = await renderizar(SABADO_14H, {}, { after: lugar.id });
    expect(cartao()?.querySelector('.alca')).toBeNull();
    cartao()!.querySelector<HTMLButtonElement>('.fechar')!.click();
    await esperarOMapa(fixture);
    expect(cartao()?.classList.contains('minimizado')).toBe(true);
    expect(cartao()?.querySelector('.nome')?.textContent).toBe(lugar.nome);
    expect(cartao()?.querySelectorAll('.acoes a').length).toBe(3);
    cartao()!.querySelector<HTMLButtonElement>('.alca')!.click();
    await esperarOMapa(fixture);
    expect(cartao()?.classList.contains('minimizado')).toBe(false);
    expect(cartao()?.querySelector('.alca')).toBeNull();
  });

  it('junta num pino só os lugares vizinhos, como o Galo e o Meretriz', async () => {
    expect(PONTOS_DO_AFTER.length).toBeLessThan(LUGARES_DO_AFTER.length);
    const { cartao, falso } = await renderizar(SABADO_14H, {}, { after: 'galo' });
    const nomes = Array.from(cartao()!.querySelectorAll('.nome')).map((nome) => nome.textContent);
    expect(nomes).toEqual(['Meretriz', 'Galo']);
    const [pino] = falso.pinos();
    expect(pino.elemento.getAttribute('aria-label')).toBe('Meretriz e Galo');
  });

  it('vindo de um bar da lista, minimizado mostra só ele, e os botões de ir levam até ele', async () => {
    const galo = LUGARES_DO_AFTER.find((lugar) => lugar.id === 'galo')!;
    const { fixture, cartao } = await renderizar(SABADO_14H, {}, { after: 'galo' });
    const aPe = () => cartao()!.querySelector<HTMLAnchorElement>('.acoes a')!.getAttribute('href');
    expect(aPe()).toBe(linksDeIr(galo.lat, galo.lng, galo.nome).aPe);
    cartao()!.querySelector<HTMLButtonElement>('.fechar')!.click();
    await esperarOMapa(fixture);
    const nomes = Array.from(cartao()!.querySelectorAll('.nome')).map((nome) => nome.textContent);
    expect(nomes).toEqual(['Galo']);
    expect(aPe()).toBe(linksDeIr(galo.lat, galo.lng, galo.nome).aPe);
  });

  it('tocando no pino de um ponto com alguns bares, minimizado mostra só o primeiro', async () => {
    const ponto = PONTOS_DO_AFTER.find((candidato) => candidato.lugares.length > 1)!;
    const { fixture, cartao, falso } = await renderizar(SABADO_14H, {}, { after: 'sim' });
    falso.mapas[0].tocarNoPonto(ponto.ponto);
    await esperarOMapa(fixture);
    cartao()!.querySelector<HTMLButtonElement>('.fechar')!.click();
    await esperarOMapa(fixture);
    const nomes = Array.from(cartao()!.querySelectorAll('.nome')).map((nome) => nome.textContent);
    expect(nomes).toEqual([ponto.lugares[0].nome]);
  });

  it('sem o toque em "Onde estou", não procura a pessoa', async () => {
    const { geo } = await renderizar(SABADO_14H, { permissao: 'granted' }, { after: 'sim' });
    expect(geo.chamadas.length).toBe(0);
  });

  it('chegando pelo "Onde estou", procura a pessoa uma vez e mostra o After mais perto dela', async () => {
    const { fixture, tela, geo } = await renderizar(SABADO_14H, { permissao: 'granted' }, { after: 'sim' }, () =>
      TestBed.inject(Localizacao).procurarAoAbrirOMapa(),
    );
    await esperarOMapa(fixture);
    expect(geo.chamadas.length).toBe(1);
    const lista = tela.querySelector('.perto-de-voce');
    expect(lista?.querySelector('h2')?.textContent).toBe('Perto de você');
    const itens = Array.from(lista!.querySelectorAll('.bloco-perto'));
    expect(itens.length).toBe(4);
    const voce = { lat: -23.5614, lng: -46.6559 };
    const maisPerto = [...LUGARES_DO_AFTER].sort((a, b) => distanciaEmMetros(voce, a) - distanciaEmMetros(voce, b))[0];
    const distancias = itens.map((item) => item.querySelector('span')?.textContent ?? '');
    expect(distancias.some((texto) => texto.startsWith(textoDaDistancia(distanciaEmMetros(voce, maisPerto))))).toBe(true);
  });
});
