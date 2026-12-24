import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';

/*
 * O site montado, num Chrome de verdade com a tela de um celular. Os testes não dependem dos blocos de
 * um ano: o bloco usado vem da própria aba Blocos, e o dia e a hora dele, dos dados de evento da página.
 */

/** Uma hora de São Paulo (sem horário de verão desde 2019) num instante do relógio. */
const emSaoPaulo = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`);
const MINUTO = 60_000;

/** Erros no console ou no JavaScript da página: um teste que passa não pode ter nenhum. */
function anotarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (erro) => erros.push(erro.message));
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') {
      erros.push(mensagem.text());
    }
  });
  return erros;
}

/**
 * Com o relógio falso do Playwright, a hora do site (o cabeçalho Date das correções) faria o app voltar para
 * a hora de verdade (veja `Relogio.acertarPeloSite`): aqui a resposta chega sem ela.
 */
async function semAHoraDoSite(page: Page): Promise<void> {
  await page.route('**/correcoes.json*', async (rota) => {
    const resposta = await rota.fetch();
    const cabecalhos = { ...resposta.headers() };
    delete cabecalhos['date'];
    await rota.fulfill({ response: resposta, headers: cabecalhos });
  });
}

/** O endereço completo do início do site (no GitHub Pages, com a pasta /CarnaVou/). */
const inicioDoSite = (page: Page) => new URL('./', test.info().project.use.baseURL ?? page.url()).href;

/** O primeiro bloco da aba Geral: o endereço da página dele e quando ele começa e acaba. */
async function umBloco(page: Page) {
  await page.goto('');
  await page.getByRole('button', { name: 'Geral' }).click();
  const href = await page.locator('app-banner-bloco a.cartao').first().getAttribute('href');
  expect(href).toBeTruthy();
  const endereco = new URL(href!, page.url()).href;
  await page.goto(endereco);
  const evento = JSON.parse((await page.locator('script#dados-do-evento').textContent()) ?? '{}');
  expect(evento['@type']).toBe('Event');
  return {
    endereco,
    nome: evento.name as string,
    dia: (evento.startDate as string).slice(0, 10),
    inicio: new Date(evento.startDate),
    fim: evento.endDate ? new Date(evento.endDate) : null,
  };
}

test('a aba Blocos abre com os cartões dos blocos', async ({ page }) => {
  const erros = anotarErros(page);
  await page.goto('');
  await page.getByRole('button', { name: 'Geral' }).click();
  await expect(page.locator('app-banner-bloco').first()).toBeVisible();
  await expect(page).toHaveTitle(/CarnaVou/);
  // As etiquetas dos artistas nunca passam de duas linhas.
  await expect
    .poll(() =>
      page.$$eval('app-banner-bloco .atracoes', (caixas) =>
        Math.max(
          0,
          ...caixas.map((caixa) => {
            const visiveis = [...caixa.querySelectorAll<HTMLElement>('.artista')].filter((e) => getComputedStyle(e).display !== 'none');
            return new Set(visiveis.map((e) => e.offsetTop)).size;
          }),
        ),
      ),
    )
    .toBeLessThanOrEqual(2);
  expect(erros).toEqual([]);
});

test('a prévia pronta: a lista de agora aparece antes do app, igual à que o app monta', async ({ page: abaDoBloco, browser }) => {
  // Agora (antes do carnaval, a Geral) e no começo do primeiro bloco (com o "Rolando agora").
  const bloco = await umBloco(abaDoBloco);
  // Sem o service worker, que nas outras visitas entrega a página vazia (e aí não tem prévia).
  const contexto = await browser.newContext({ ...devices['Pixel 7'], baseURL: test.info().project.use.baseURL, serviceWorkers: 'block' });
  const page = await contexto.newPage();
  const erros = anotarErros(page);
  /** Os títulos das seções e os nomes dos blocos, em ordem. */
  const lista = (onde: string) =>
    page.$$eval(`${onde} h3.secao, ${onde} app-banner-bloco .nome`, (itens) =>
      itens.map((item) => (item.tagName === 'H3' ? '## ' : '') + item.textContent?.trim()),
    );
  const hora = bloco.inicio.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  for (const busca of ['', `?hoje=${bloco.dia}T${hora}`]) {
    // Sem o app (o main bloqueado), só a prévia.
    await page.route(/main-[^/]*\.js$/, (rota) => rota.abort());
    await page.goto(busca);
    await expect(page.locator('.com-previa app-banner-bloco').first()).toBeVisible();
    const previa = await lista('.com-previa');
    await page.unroute(/main-[^/]*\.js$/);
    // Com o app: ele troca a prévia pela lista dele, igual.
    await page.goto(busca);
    await expect(page.locator('.esperando-o-dia')).toHaveCount(0);
    await expect(page.locator('.com-previa')).toHaveCount(0);
    await expect.poll(() => lista('.conforme-o-dia')).toEqual(previa);
  }
  // O main bloqueado de propósito gera um erro de carregamento: os outros não podem existir.
  expect(erros.filter((erro) => !/main-|Failed to load resource|ERR_FAILED/.test(erro))).toEqual([]);
  await contexto.close();
});

test('um cartão abre a página do bloco, com os dados de evento, e a seta volta', async ({ page }) => {
  const erros = anotarErros(page);
  await page.goto('');
  await page.getByRole('button', { name: 'Geral' }).click();
  const cartao = page.locator('app-banner-bloco a.cartao').first();
  const nome = (await cartao.locator('.nome').textContent())?.trim();
  await cartao.click();
  await expect(page).toHaveURL(/\/local\/[^/]+\/[^/]+/);
  await expect(page.locator('h2.titulo')).toHaveText(nome!);
  const evento = JSON.parse((await page.locator('script#dados-do-evento').textContent()) ?? '{}');
  expect(evento.name).toBe(nome);
  await page.locator('a.voltar').click();
  const inicio = inicioDoSite(page);
  await expect(page).toHaveURL((endereco) => endereco.href.split('?')[0] === inicio);
  expect(erros).toEqual([]);
});

test('o mapa abre e desenha o mapa guardado no site', async ({ page }) => {
  const erros = anotarErros(page);
  const pedaco = page.waitForResponse((resposta) => /\/mapa\/pedacos\/\d+\/\d+\/\d+\.pbf$/.test(resposta.url()) && resposta.ok());
  // As linhas de metrô e trem, que o estilo desenha por cima das ruas.
  const linhas = page.waitForResponse((resposta) => /\/mapa\/metro-e-trem\.json$/.test(resposta.url()) && resposta.ok());
  await page.goto('mapa');
  await pedaco;
  await linhas;
  await expect(page.locator('app-mapa-base canvas')).toBeVisible();
  await expect(page.locator('.mapa-carregando')).toHaveCount(0);
  await expect(page.locator('.mapa-erro')).toHaveCount(0);
  // Os créditos do mapa têm que continuar à vista.
  await expect(page.getByText('© OpenStreetMap contributors')).toBeAttached();
  expect(erros).toEqual([]);
});

test('"Perto de mim", no Descobrir, põe a distância e o tempo a pé em cada bloco', async ({ page, context }) => {
  const bloco = await umBloco(page);
  // Na Avenida Paulista, perto do MASP, meia hora depois de o bloco começar.
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -23.5614, longitude: -46.6559 });
  const descobrir = await context.newPage();
  const erros = anotarErros(descobrir);
  await semAHoraDoSite(descobrir);
  await descobrir.clock.install({ time: new Date(bloco.inicio.getTime() + 30 * MINUTO) });
  await descobrir.goto('descobrir?hoje=relogio');
  const perto = descobrir.getByRole('button', { name: 'Perto de mim' });
  await perto.click();
  // O celular já deixou: vai direto, sem a tela que explica.
  await expect(perto).toHaveAttribute('aria-pressed', 'true');
  await expect(descobrir.locator('app-fileira-de-blocos .distancia').first()).toHaveText(/a pé$/);
  expect(erros).toEqual([]);
});

test('Programação: monta uma, ela já fica salva, e quem recebe o link vê a mesma', async ({ page, browser }) => {
  const erros = anotarErros(page);
  await page.goto('programacao');
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  const linhas = page.locator('.linha');
  const nomes = [await linhas.nth(0).locator('.nome-do-bloco').innerText(), await linhas.nth(1).locator('.nome-do-bloco').innerText()];
  await linhas.nth(0).getByRole('button').click();
  await linhas.nth(1).getByRole('button').click();
  await page.locator('.barra').click();
  const folha = page.getByRole('dialog');
  await folha.getByLabel('Nome da programação').fill('Rolê & cia');
  const link = folha.getByRole('link', { name: 'Mandar no WhatsApp' });
  const mensagem = new URL((await link.getAttribute('href'))!).searchParams.get('text')!;
  expect(mensagem).toContain('*Rolê & cia*');
  await folha.getByRole('button', { name: 'Ver nas minhas' }).click();
  await expect(page.locator('.salva .nome-do-bloco')).toHaveText(nomes);

  // Continua salva quando o app abre de novo.
  await page.reload();
  await page.getByRole('button', { name: 'Minhas (1)' }).click();
  await expect(page.locator('.salva .nome-da-programacao')).toHaveText('Rolê & cia');

  // No celular de quem recebeu, sem nada guardado.
  const outro = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const doAmigo = await outro.newPage();
  await doAmigo.goto(`programacao${mensagem.slice(mensagem.lastIndexOf('#'))}`);
  await expect(doAmigo.locator('.recebida .nome-da-programacao')).toHaveText('Rolê & cia');
  await expect(doAmigo.locator('.recebida .nome-do-bloco')).toHaveText(nomes);
  await outro.close();
  expect(erros).toEqual([]);
});

test('arrastar o dedo para o lado troca de aba', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('app-banner-bloco').first()).toBeVisible();
  const arrastar = (de: number, ate: number) =>
    page.evaluate(
      ([de, ate]) => {
        const dedo = (x: number) => new Touch({ identifier: 1, target: document.body, clientX: x, clientY: 400 });
        document.body.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [dedo(de)], changedTouches: [dedo(de)] }));
        document.body.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [dedo(ate)] }));
      },
      [de, ate],
    );
  await arrastar(320, 120);
  await expect(page).toHaveURL(/\/descobrir$/);
  await arrastar(120, 320);
  await expect(page).not.toHaveURL(/descobrir/);
});

test('relógio de verdade: a virada da meia-noite e o bloco começando e acabando', async ({ page, context }) => {
  const bloco = await umBloco(page);
  const pagina = await context.newPage();
  const erros = anotarErros(pagina);
  await semAHoraDoSite(pagina);
  // Dois minutos antes da meia-noite da véspera do bloco, em São Paulo.
  await pagina.clock.install({ time: new Date(emSaoPaulo(bloco.dia, '00:00').getTime() - 2 * MINUTO) });
  await pagina.goto(`${bloco.endereco}?hoje=relogio`);
  const quando = pagina.locator('.horario');
  await expect(quando).toContainText('Amanhã');
  // Sem data de teste, o aviso do alto não diz data nenhuma.
  await expect(pagina.locator('app-aviso-de-teste .data')).toHaveCount(0);

  await pagina.clock.fastForward('03:00');
  await expect(quando).toContainText('Hoje');

  // Em segundo plano, o relógio anda sem o app ver; ao voltar, a hora se acerta na hora.
  await pagina.clock.setSystemTime(new Date(bloco.inicio.getTime() + MINUTO));
  await pagina.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(pagina.locator('.linha-do-nome .rolando')).toHaveText('Rolando agora');

  if (bloco.fim) {
    await pagina.clock.fastForward(bloco.fim.getTime() - bloco.inicio.getTime());
    await expect(pagina.locator('.linha-do-nome .rolando')).toHaveCount(0);
    await expect(pagina.locator('.horario')).toContainText('Acabou às');
  }
  expect(erros).toEqual([]);
});

test('sem internet: depois da primeira visita, o app abre sem rede', async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.goto('');
  // O service worker se registra quando o app fica estável (ou em até 30 s) e guarda o app.
  await page.waitForFunction(async () => {
    const registro = await navigator.serviceWorker.getRegistration();
    return registro?.active?.state === 'activated';
  }, undefined, { timeout: 60_000 });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 30_000 });
  // Espera o service worker terminar de guardar os arquivos do app.
  await page.waitForFunction(async () => (await caches.keys()).some((nome) => nome.includes(':assets:app:cache')), undefined, {
    timeout: 30_000,
  });

  await context.setOffline(true);
  await page.goto('descobrir');
  await expect(page.getByText('Sem internet')).toBeVisible();
  await expect(page.locator('a.cartao[href*="/local/"]').first()).toBeVisible();
});

test('acessibilidade: as telas principais passam no axe (WCAG 2.1, níveis A e AA)', async ({ page }) => {
  test.setTimeout(120_000);
  const bloco = await umBloco(page);
  // Meia hora depois de o bloco começar, para ter o "Rolando agora" e os selos na tela.
  const inicio = new Date(bloco.inicio.getTime() + 30 * MINUTO - 3 * 60 * MINUTO).toISOString().slice(0, 16);
  const problemas: string[] = [];
  for (const endereco of ['', 'descobrir', 'programacao', 'after', 'mapa', 'guia', bloco.endereco]) {
    await page.goto(`${endereco}${endereco.includes('?') ? '&' : '?'}hoje=${inicio}`);
    // Espera o relógio entrar: antes disso, a lista fica invisível (veja .esperando-o-dia em styles.scss).
    await expect(page.locator('.esperando-o-dia')).toHaveCount(0);
    await expect(page.locator('main')).not.toBeEmpty();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    for (const problema of violations) {
      problemas.push(`${endereco || '/'}: ${problema.id} em ${problema.nodes.map((no) => no.target.join(' ')).slice(0, 3).join(', ')}`);
    }
  }
  expect(problemas).toEqual([]);
});
