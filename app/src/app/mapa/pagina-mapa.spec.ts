import { blocosDaAba, cartoesDaAba, momentoDoBloco } from '../dados/agenda';
import { BLOCOS } from '../dados/blocos';
import { textoDoHorario } from '../dados/formato';
import { itinerarioDoBloco } from '../dados/itinerario';
import { Bloco } from '../dados/tipos';
import { trajetoDoBloco } from '../dados/trajetos';
import { MENSAGENS_DA_ABA_VAZIA } from '../filtro/filtro-de-dia';
import { esperarOMapa } from './maplibre-falso';
import { SABADO_14H, SEXTA_ANTES, comoTexto, pontosDaAba, acharPonto, renderizar, umBloco } from './pagina-mapa-no-teste';
import { PONTOS_DO_AFTER } from './pontos-do-after';

describe('PaginaMapa', () => {
  describe('num dia de carnaval', () => {
    it('abre na aba Hoje, com uma bolinha onde cada bloco de hoje se concentra', async () => {
      const { tela, posicoes } = await renderizar(SABADO_14H);
      expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Hoje');
      const esperados = [...pontosDaAba('hoje', SABADO_14H).keys()].sort();
      expect(esperados.length).toBeGreaterThan(0);
      expect(posicoes()).toEqual(esperados);
    });

    it('na Geral, mostra os pontos de todos os blocos que ainda vão passar', async () => {
      const { posicoes, tocarNaAba } = await renderizar(SABADO_14H);
      await tocarNaAba('Geral');
      const esperados = [...pontosDaAba('geral', SABADO_14H).keys()].sort();
      expect(esperados.length).toBeGreaterThan(pontosDaAba('hoje', SABADO_14H).size);
      expect(posicoes()).toEqual(esperados);
    });

    it('junta num ponto só os blocos que se concentram no mesmo lugar', async () => {
      const { posicoes } = await renderizar(SABADO_14H);
      const blocosComPonto = [...pontosDaAba('hoje', SABADO_14H).values()].flat();
      expect(posicoes().length).toBeLessThan(blocosComPonto.length);
    });

    it('não mostra o cartão enquanto ninguém tocou num ponto', async () => {
      const { cartao } = await renderizar(SABADO_14H);
      expect(cartao()).toBeNull();
    });

    it('mostra o cartão do bloco quando alguém toca no ponto, com o lugar e a zona', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      expect(cartao()?.querySelector('.nome')?.textContent).toBe(bloco.nome);
      expect(cartao()?.querySelector('.lugar')?.textContent).toBe(
        cartoesDaAba('hoje', SABADO_14H).find((c) => c.local.id === bloco.localId)?.local.nome,
      );
      expect(cartao()?.querySelector('app-zona-tag')).not.toBeNull();
    });

    it('num ponto de vários blocos, mostra o nome de cada um numa linha, sem "X blocos neste ponto"', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const blocos = acharPonto('hoje', (grupo) => grupo.length === 2);
      await tocarNoBloco(blocos[0]);
      const nomes = Array.from(cartao()!.querySelectorAll('.blocos-do-ponto .nome')).map((nome) => nome.textContent);
      expect(nomes).toEqual(blocos.map((bloco) => bloco.nome));
      expect(cartao()?.textContent).not.toContain('blocos neste ponto');
      expect(cartao()?.querySelector('.mais-blocos')).toBeNull();
    });

    it('cada nome leva para a página do bloco', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      expect(cartao()?.querySelector('.blocos-do-ponto a')?.getAttribute('href')).toBe(`/local/${bloco.localId}/${bloco.id}`);
    });

    it('põe a zona na linha da alça, antes dos blocos, e o lugar depois deles', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      const ordem = Array.from(cartao()!.children).map((filho) => filho.classList[0]);
      expect(ordem.indexOf('zona-do-cartao')).toBeLessThan(ordem.indexOf('blocos-do-ponto'));
      expect(ordem.indexOf('blocos-do-ponto')).toBeLessThan(ordem.indexOf('lugar'));
    });

    it('mostra o itinerário oficial do bloco', async () => {
      const { cartao, tocarNoBloco, abrirOCartao } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      await abrirOCartao();
      expect(cartao()?.querySelector('.trajeto')?.textContent).toBe(`Itinerário: ${itinerarioDoBloco(bloco.id)}`);
    });

    it('não ocupa o cartão com aviso de ponto aproximado', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const aproximado = acharPonto('hoje', (grupo) => grupo.every((b) => trajetoDoBloco(b.id)!.aproximado));
      await tocarNoBloco(aproximado[0]);
      expect(cartao()?.textContent).not.toContain('aproximado');
    });

    describe('embaixo do nome de cada bloco, já no cartão pequeno', () => {
      const sobre = (cartao: HTMLElement | null, nome: string) =>
        Array.from(cartao?.querySelectorAll('.blocos-do-ponto li') ?? [])
          .find((linha) => linha.querySelector('.nome')?.textContent === nome)
          ?.querySelector('.sobre')?.textContent;

      it('vêm os artistas, quando as notícias citam', async () => {
        const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
        const agrada = BLOCOS.find((bloco) => bloco.id === 'agrada-gregos')!;
        await tocarNoBloco(agrada);
        expect(sobre(cartao(), 'Agrada Gregos')).toBe('Gloria Groove, Gretchen');
      });

      it('vem o horário, quando o bloco não tem artista divulgado', async () => {
        const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
        const carnaLau = BLOCOS.find((bloco) => bloco.id === 'carna-lau')!;
        await tocarNoBloco(carnaLau);
        // Às 14h, o Carna Lau (12h às 16h) já começou: o "Rolando agora" vermelho fica ao lado do nome.
        expect(sobre(cartao(), 'Carna Lau')).toBe(textoDoHorario(carnaLau, 'rolando'));
        expect(sobre(cartao(), 'Carna Lau')).toBe('Das 12h às 16h');
        const linha = Array.from(cartao()!.querySelectorAll('.blocos-do-ponto li')).find((li) => li.textContent?.includes('Carna Lau'))!;
        expect(linha.querySelector('.linha-do-nome .rolando')?.textContent).toBe('Rolando agora');
      });
    });

    it('leva "Ir a pé", Uber e Metrô ao ponto da concentração', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      const [lng, lat] = trajetoDoBloco(bloco.id)!.inicio;
      const links = Array.from(cartao()!.querySelectorAll<HTMLAnchorElement>('.acoes a'));
      expect(links.map((link) => link.textContent?.trim())).toEqual(['Ir a pé', 'Uber', 'Metrô']);
      const [aPe, uber, metro] = links;
      const rota = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      expect(aPe.getAttribute('href')).toBe(`${rota}&travelmode=walking`);
      expect(uber.getAttribute('href')).toContain(encodeURIComponent(`"latitude":${lat},"longitude":${lng}`));
      expect(metro.getAttribute('href')).toBe(`${rota}&travelmode=transit`);
      for (const link of links) {
        expect(link.getAttribute('rel')).toBe('noopener');
        expect(link.getAttribute('target')).toBe('_blank');
      }
    });

    it('o nome do lugar leva para a página dele', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      expect(cartao()!.querySelector('a.lugar')?.getAttribute('href')).toBe(`/local/${bloco.localId}`);
    });

    it('põe o pino, com o nome do bloco, no ponto escolhido', async () => {
      const { falso, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      expect(falso.pinos().map((pino) => pino.elemento.getAttribute('aria-label'))).toEqual([bloco.nome]);
    });

    it('o × minimiza o cartão (só os nomes e os botões de ir, com o pino) e, minimizado, fecha', async () => {
      const { fixture, cartao, falso, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      const fechar = () => cartao()!.querySelector<HTMLButtonElement>('.fechar')!;
      expect(fechar().getAttribute('aria-label')).toBe('Minimizar');
      fechar().click();
      await esperarOMapa(fixture);
      expect(cartao()?.classList.contains('minimizado')).toBe(true);
      expect(cartao()?.querySelector('.nome')?.textContent).toBe(bloco.nome);
      const links = Array.from(cartao()!.querySelectorAll<HTMLAnchorElement>('.acoes a'));
      expect(links.map((link) => link.textContent?.trim())).toEqual(['Ir a pé', 'Uber', 'Metrô']);
      expect(falso.pinos().map((pino) => pino.elemento.getAttribute('aria-label'))).toEqual([bloco.nome]);
      expect(fechar().getAttribute('aria-label')).toBe('Fechar');
      fechar().click();
      await esperarOMapa(fixture);
      expect(cartao()).toBeNull();
      expect(falso.pinos()).toEqual([]);
    });

    it('minimizado, a alça e o toque no pino voltam o cartão ao tamanho de quando abre', async () => {
      const { fixture, cartao, falso, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      const minimizar = async () => {
        cartao()!.querySelector<HTMLButtonElement>('.fechar')!.click();
        await esperarOMapa(fixture);
      };
      await minimizar();
      cartao()!.querySelector<HTMLButtonElement>('.alca')!.click();
      await esperarOMapa(fixture);
      expect(cartao()?.classList.contains('minimizado')).toBe(false);
      expect(cartao()?.querySelector('.alca')?.getAttribute('aria-expanded')).toBe('false');
      await minimizar();
      falso.pinos()[0].elemento.click();
      await esperarOMapa(fixture);
      expect(cartao()?.classList.contains('minimizado')).toBe(false);
    });

    it('fecha o cartão quando alguém toca no mapa fora dos pontos', async () => {
      const { fixture, falso, cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      expect(cartao()).not.toBeNull();
      falso.mapas[0].tocar();
      await esperarOMapa(fixture);
      expect(cartao()).toBeNull();
    });

    it('troca o cartão quando alguém toca noutro ponto', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      const [primeiro, segundo] = [...pontosDaAba('hoje', SABADO_14H).values()].filter(umBloco).map(([b]) => b);
      await tocarNoBloco(primeiro);
      await tocarNoBloco(segundo);
      expect(cartao()?.querySelector('.nome')?.textContent).toBe(segundo.nome);
    });

    it('tira o cartão quando a aba nova não tem aquele ponto', async () => {
      const { cartao, tocarNoBloco, tocarNaAba } = await renderizar(SABADO_14H);
      const deAmanha = pontosDaAba('amanha', SABADO_14H);
      const soDeHoje = acharPonto('hoje', (grupo) => !deAmanha.has(comoTexto(trajetoDoBloco(grupo[0].id)!.inicio)));
      await tocarNoBloco(soDeHoje[0]);
      expect(cartao()).not.toBeNull();
      await tocarNaAba('Amanhã');
      expect(cartao()).toBeNull();
    });
  });

  describe('a linha do bloco', () => {
    const comLinha = (grupo: Bloco[]) => grupo.length === 1 && !!trajetoDoBloco(grupo[0].id)!.linha;

    it('não desenha linha nenhuma enquanto ninguém escolheu um ponto', async () => {
      const { linhasNoMapa } = await renderizar(SABADO_14H);
      expect(linhasNoMapa()).toEqual([]);
    });

    it('desenha só a linha do ponto escolhido, começando no pino', async () => {
      const { linhasNoMapa, tocarNoBloco } = await renderizar(SABADO_14H);
      const [bloco] = acharPonto('hoje', comLinha);
      await tocarNoBloco(bloco);
      const trajeto = trajetoDoBloco(bloco.id)!;
      const linhas = linhasNoMapa();
      expect(linhas.length).toBe(1);
      expect(linhas[0].geometry.coordinates).toEqual(trajeto.linha);
      expect(trajeto.linha![0]).toEqual(trajeto.inicio);
    });

    it('não inventa linha para um bloco parado', async () => {
      const { linhasNoMapa, tocarNoBloco, tocarNaAba } = await renderizar(SABADO_14H);
      await tocarNaAba('Geral');
      const [parado] = acharPonto('geral', (grupo) => grupo.every((b) => !trajetoDoBloco(b.id)!.linha));
      await tocarNoBloco(parado);
      expect(linhasNoMapa()).toEqual([]);
    });
  });

  describe('o cartão do ponto, que se puxa pela alça', () => {
    it('abre pequeno: o nome, o lugar e os botões, sem o resto, para a rota ficar à vista', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      expect(cartao()?.querySelector('.nome')).not.toBeNull();
      expect(cartao()?.querySelector('.acoes')).not.toBeNull();
      expect(cartao()?.querySelector('.trajeto')).toBeNull();
      expect(cartao()?.querySelector('.alca')?.getAttribute('aria-expanded')).toBe('false');
    });

    it('cresce e encolhe tocando na alça, que diz o que faz para o leitor de tela', async () => {
      const { fixture, cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      const alca = () => cartao()!.querySelector<HTMLButtonElement>('.alca')!;
      expect(alca().getAttribute('aria-label')).toBe('Mostrar mais');
      alca().click();
      await esperarOMapa(fixture);
      expect(alca().getAttribute('aria-expanded')).toBe('true');
      expect(alca().getAttribute('aria-label')).toBe('Mostrar menos');
      expect(cartao()?.querySelector('.trajeto')).not.toBeNull();
      alca().click();
      await esperarOMapa(fixture);
      expect(cartao()?.querySelector('.trajeto')).toBeNull();
    });

    it('volta pequeno quando outro ponto é escolhido', async () => {
      const { cartao, tocarNoBloco, abrirOCartao } = await renderizar(SABADO_14H);
      const [primeiro, segundo] = [...pontosDaAba('hoje', SABADO_14H).values()].filter(umBloco).map(([b]) => b);
      await tocarNoBloco(primeiro);
      await abrirOCartao();
      await tocarNoBloco(segundo);
      expect(cartao()?.querySelector('.alca')?.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('um ponto com 4 blocos ou mais', () => {
    const linhasDosBlocos = (cartao: HTMLElement | null) =>
      Array.from(cartao?.querySelectorAll<HTMLAnchorElement>('.blocos a') ?? []);
    const nomesEmDestaque = (cartao: HTMLElement | null) =>
      Array.from(cartao?.querySelectorAll('.blocos-do-ponto .nome') ?? []).map((nome) => nome.textContent);

    // Na Geral, o ponto do Agrada Gregos (Ibirapuera) junta os blocos de vários dias.
    async function abrirOPontoCheio() {
      const tela = await renderizar(SABADO_14H);
      await tela.tocarNaAba('Geral');
      const agrada = BLOCOS.find((bloco) => bloco.id === 'agrada-gregos')!;
      const doPonto = pontosDaAba('geral', SABADO_14H).get(comoTexto(trajetoDoBloco(agrada.id)!.inicio))!;
      expect(doPonto.length).toBeGreaterThan(3);
      await tela.tocarNoBloco(agrada);
      return { ...tela, doPonto };
    }

    it('mostra só os 2 de agora ou dos próximos horários, sem os que já acabaram', async () => {
      const { cartao, doPonto } = await abrirOPontoCheio();
      const aindaVao = [...doPonto]
        .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio))
        .filter((bloco) => momentoDoBloco(bloco, SABADO_14H) !== 'acabou');
      expect(nomesEmDestaque(cartao())).toEqual(aindaVao.slice(0, 2).map((bloco) => bloco.nome));
    });

    it('tem o "+ X blocos aqui", que abre o cartão com os outros', async () => {
      const { cartao, doPonto, fixture } = await abrirOPontoCheio();
      const mais = cartao()!.querySelector<HTMLButtonElement>('.mais-blocos')!;
      expect(mais.textContent?.trim()).toBe(`+ ${doPonto.length - 2} blocos aqui`);
      mais.click();
      await esperarOMapa(fixture);
      expect(cartao()?.querySelector('.alca')?.getAttribute('aria-expanded')).toBe('true');
      expect(cartao()?.querySelector('.mais-blocos')).toBeNull();
      const links = linhasDosBlocos(cartao());
      expect(links.length).toBe(Math.min(3, doPonto.length - 2));
      expect(links[0].textContent?.trim()).toMatch(/^\w{3} \d+ \w{3} · \d+h(\d\d)? · /);
      expect(links[0].getAttribute('href')).toMatch(/^\/local\/ibirapuera\//);
      const sobram = doPonto.length - 2 - links.length;
      if (sobram > 0) {
        expect(cartao()?.querySelector('.mais')?.textContent).toBe(`E mais ${sobram} na página do lugar.`);
      }
    });
  });

  describe('"Ver no mapa" (o bloco ou o lugar vem no endereço)', () => {
    it('abre o mapa já no ponto do bloco', async () => {
      const [bloco] = acharPonto('hoje', umBloco);
      const { cartao, tela } = await renderizar(SABADO_14H, {}, { bloco: bloco.id });
      expect(cartao()?.querySelector('.nome')?.textContent).toBe(bloco.nome);
      expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Hoje');
    });

    it('passa para a Geral quando o bloco não é de hoje', async () => {
      // Um bloco de terça (17/02) num ponto de até três blocos, para ele aparecer na lista do cartão.
      const doPonto = acharPonto('geral', (grupo) => grupo.length <= 3 && grupo.some((b) => b.data === '2026-02-17'));
      const outroDia = doPonto.find((bloco) => bloco.data === '2026-02-17')!;
      const { tela, cartao, abrirOCartao } = await renderizar(SABADO_14H, {}, { bloco: outroDia.id });
      await abrirOCartao();
      expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Geral');
      expect(cartao()?.querySelector('.blocos-do-ponto')?.textContent).toContain(outroDia.nome);
    });

    it('abre o mapa no ponto do próximo bloco do lugar', async () => {
      const { cartao, abrirOCartao } = await renderizar(SABADO_14H, {}, { lugar: 'ibirapuera' });
      await abrirOCartao();
      const primeiro = blocosDaAba('hoje', 'ibirapuera', SABADO_14H).find((bloco) => trajetoDoBloco(bloco.id))!;
      expect(cartao()?.querySelector('.lugar')?.textContent).toBe('Parque Ibirapuera');
      expect(cartao()?.querySelector('.blocos-do-ponto')?.textContent).toContain(primeiro.nome);
    });
  });

  describe('num dia sem bloco', () => {
    it('abre na aba Geral, com os pontos de todos os blocos', async () => {
      const { tela, posicoes } = await renderizar(SEXTA_ANTES);
      expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Geral');
      expect(posicoes()).toEqual([...pontosDaAba('geral', SEXTA_ANTES).keys()].sort());
    });

    it('avisa e fica sem pontos na aba Hoje', async () => {
      const { tela, posicoes, tocarNaAba } = await renderizar(SEXTA_ANTES);
      await tocarNaAba('Hoje');
      expect(posicoes()).toEqual([]);
      expect(tela.querySelector('.vazio')?.textContent).toContain(MENSAGENS_DA_ABA_VAZIA.hoje);
    });
  });

  describe('o filtro Tudo, Blocos e After', () => {
    const tocarNoFiltro = async (tela: HTMLElement, fixture: Parameters<typeof esperarOMapa>[0], nome: string) => {
      Array.from(tela.querySelectorAll<HTMLButtonElement>('.o-que-mostrar button'))
        .find((botao) => botao.textContent?.trim() === nome)!
        .click();
      await esperarOMapa(fixture);
    };

    it('Blocos tira os bares do mapa, After tira os blocos, e o zoom não muda', async () => {
      const { tela, fixture, falso, posicoes } = await renderizar(SABADO_14H);
      const blocos = posicoes();
      const doAfter = () => falso.mapas[0].pontos().filter((ponto) => ponto.id.startsWith('after:')).length;
      const enquadramentos = falso.mapas[0].enquadramentos.length;
      expect(tela.querySelector('.o-que-mostrar [aria-pressed="true"]')?.textContent?.trim()).toBe('Tudo');
      expect(doAfter()).toBe(PONTOS_DO_AFTER.length);
      await tocarNoFiltro(tela, fixture, 'Blocos');
      expect(doAfter()).toBe(0);
      expect(posicoes()).toEqual(blocos);
      await tocarNoFiltro(tela, fixture, 'After');
      expect(posicoes()).toEqual([]);
      expect(doAfter()).toBe(PONTOS_DO_AFTER.length);
      await tocarNoFiltro(tela, fixture, 'Tudo');
      expect(posicoes()).toEqual(blocos);
      expect(falso.mapas[0].enquadramentos.length).toBe(enquadramentos);
    });

    it('fecha o cartão do que o filtro escondeu', async () => {
      const { tela, fixture, cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      await tocarNoFiltro(tela, fixture, 'Blocos');
      expect(cartao()).not.toBeNull();
      await tocarNoFiltro(tela, fixture, 'After');
      expect(cartao()).toBeNull();
    });
  });
});
