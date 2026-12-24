import { TestBed } from '@angular/core/testing';

import { trajetoDoBloco } from '../dados/trajetos';
import { distanciaEmMetros, fraseDaDistancia, textoDaDistancia } from '../localizacao/distancia';
import { esperarOMapa } from './maplibre-falso';
import { SABADO_14H, SEXTA_ANTES, NO_RIO, comoTexto, acharPonto, renderizar, umBloco } from './pagina-mapa-no-teste';
import { blocosPertoDeVoce } from './perto-de-voce';

describe('PaginaMapa, "onde estou"', () => {
  it('tem um botão redondo com nome para o leitor de tela', async () => {
    const { botaoOndeEstou } = await renderizar(SABADO_14H);
    expect(botaoOndeEstou().getAttribute('aria-label')).toBe('Mostrar onde eu estou');
  });

  it('não pede a localização de cara, nem pergunta nada ao celular, ao abrir o mapa', async () => {
    const { geo, consultas, falso, aviso } = await renderizar(SABADO_14H);
    expect(geo.chamadas.length).toBe(0);
    expect(consultas()).toBe(0);
    expect(falso.bolinha()).toBeUndefined();
    expect(aviso()).toBeNull();
  });

  it('explica para que serve antes de pedir, quando o celular ainda vai perguntar', async () => {
    const { tocarEmOndeEstou, explicacao, geo } = await renderizar(SABADO_14H, { permissao: 'prompt' });
    await tocarEmOndeEstou();
    expect(explicacao()).not.toBeNull();
    expect(geo.chamadas.length).toBe(0);
  });

  it('"Agora não" fecha a explicação sem pedir nada e devolve o foco ao botão', async () => {
    const { fixture, tocarEmOndeEstou, botaoDaExplicacao, explicacao, geo, botaoOndeEstou } = await renderizar(
      SABADO_14H,
    );
    await tocarEmOndeEstou();
    botaoDaExplicacao('Agora não')!.click();
    await esperarOMapa(fixture);
    expect(explicacao()).toBeNull();
    expect(geo.chamadas.length).toBe(0);
    expect(document.activeElement).toBe(botaoOndeEstou());
  });

  it('"Continuar" pede a posição, põe a bolinha no mapa e leva o mapa até a pessoa', async () => {
    const { fixture, tocarEmOndeEstou, botaoDaExplicacao, explicacao, geo, falso } = await renderizar(SABADO_14H);
    await tocarEmOndeEstou();
    botaoDaExplicacao('Continuar')!.click();
    await esperarOMapa(fixture);
    expect(explicacao()).toBeNull();
    expect(geo.chamadas.length).toBe(1);
    expect(falso.bolinha()?.posicao).toEqual([-46.6559, -23.5614]);
    const movimento = falso.mapas[0].movimentos.at(-1);
    expect(movimento?.['center']).toEqual([-46.6559, -23.5614]);
    expect(movimento?.['zoom']).toBe(15);
  });

  it('vai direto procurar, sem explicar, quando a pessoa já deixou', async () => {
    const { tocarEmOndeEstou, explicacao, geo, falso } = await renderizar(SABADO_14H, { permissao: 'granted' });
    await tocarEmOndeEstou();
    expect(explicacao()).toBeNull();
    expect(geo.chamadas.length).toBe(1);
    expect(falso.bolinha()).toBeDefined();
  });

  it('depois de achar a pessoa, um novo toque procura de novo sem explicar outra vez', async () => {
    const { tocarEmOndeEstou, explicacao, geo, falso } = await renderizar(SABADO_14H, { permissao: 'granted' });
    await tocarEmOndeEstou();
    geo.responder({ ok: { lat: -23.57, lng: -46.66, precisao: 15 } });
    await tocarEmOndeEstou();
    expect(explicacao()).toBeNull();
    expect(geo.chamadas.length).toBe(2);
    expect(falso.bolinha()?.posicao).toEqual([-46.66, -23.57]);
  });

  it('quando a pessoa já tinha dito não, pede de novo e, com outro não, avisa como mudar', async () => {
    const { tocarEmOndeEstou, aviso, geo, explicacao } = await renderizar(SABADO_14H, {
      permissao: 'denied',
      resposta: { erro: 1 },
    });
    await tocarEmOndeEstou();
    expect(geo.chamadas.length).toBe(1);
    expect(explicacao()).toBeNull();
    expect(aviso()).toContain('não deixou o CarnaVou ver onde você está');
    expect(aviso()).toContain('configurações do navegador');
    expect(aviso()).toContain('O mapa continua funcionando');
  });

  it('no iPhone, o aviso de não mostra o caminho do Safari, ou o dos Ajustes no app instalado', async () => {
    const noSafari = await renderizar(SABADO_14H, { permissao: 'denied', resposta: { erro: 1 }, iphone: { instalado: false } });
    await noSafari.tocarEmOndeEstou();
    expect(noSafari.aviso()).toContain('aA (ou ⋯) na barra › Ajustes do Site › Localização › Permitir');
    TestBed.resetTestingModule();
    const noApp = await renderizar(SABADO_14H, { permissao: 'denied', resposta: { erro: 1 }, iphone: { instalado: true } });
    await noApp.tocarEmOndeEstou();
    expect(noApp.aviso()).toContain('Sites do Safari e escolha "Ao Usar o App"');
  });

  it('avisa quando a pessoa diz não ao aviso do celular', async () => {
    const { fixture, tocarEmOndeEstou, botaoDaExplicacao, aviso, falso } = await renderizar(SABADO_14H, {
      resposta: { erro: 1 },
    });
    await tocarEmOndeEstou();
    botaoDaExplicacao('Continuar')!.click();
    await esperarOMapa(fixture);
    expect(aviso()).toContain('não deixou o CarnaVou ver onde você está');
    expect(falso.bolinha()).toBeUndefined();
  });

  it('avisa para tentar de novo em lugar aberto quando o celular não acha a pessoa', async () => {
    const { tocarEmOndeEstou, aviso, falso } = await renderizar(SABADO_14H, {
      permissao: 'granted',
      resposta: { erro: 2 },
    });
    await tocarEmOndeEstou();
    expect(aviso()).toContain('Tente de novo em um lugar aberto');
    expect(falso.bolinha()).toBeUndefined();
  });

  it('avisa quando o navegador não tem localização', async () => {
    const { tocarEmOndeEstou, aviso } = await renderizar(SABADO_14H, { semLocalizacao: true });
    await tocarEmOndeEstou();
    expect(aviso()).toContain('Este navegador não consegue dizer onde você está');
  });

  it('avisa e não leva o mapa quando a pessoa está fora da Grande São Paulo', async () => {
    const { tocarEmOndeEstou, aviso, falso } = await renderizar(SABADO_14H, {
      permissao: 'granted',
      resposta: NO_RIO,
    });
    await tocarEmOndeEstou();
    expect(aviso()).toContain('fora da Grande São Paulo');
    expect(falso.mapas[0].movimentos.some((movimento) => movimento['zoom'] === 15)).toBe(false);
  });

  it('fecha o aviso no ×, e o aviso volta se a pessoa tentar de novo', async () => {
    const { fixture, tela, tocarEmOndeEstou, aviso } = await renderizar(SABADO_14H, {
      permissao: 'granted',
      resposta: { erro: 2 },
    });
    await tocarEmOndeEstou();
    tela.querySelector<HTMLButtonElement>('.aviso .fechar')!.click();
    await esperarOMapa(fixture);
    expect(aviso()).toBeNull();
    await tocarEmOndeEstou();
    expect(aviso()).not.toBeNull();
  });

  describe('a lista "Perto de você"', () => {
    const lista = (tela: HTMLElement) => tela.querySelector<HTMLElement>('.perto-de-voce');
    const nomesDaLista = (tela: HTMLElement) =>
      Array.from(tela.querySelectorAll('.bloco-perto strong')).map((nome) => nome.textContent);

    it('não aparece antes de a pessoa mostrar onde está', async () => {
      const { tela } = await renderizar(SABADO_14H, { permissao: 'granted' });
      expect(lista(tela)).toBeNull();
    });

    it('depois do "onde estou", mostra os blocos rolando perto, com a distância', async () => {
      const { tela, tocarEmOndeEstou } = await renderizar(SABADO_14H, { permissao: 'granted' });
      await tocarEmOndeEstou();
      const esperados = blocosPertoDeVoce({ lat: -23.5614, lng: -46.6559 }, SABADO_14H);
      expect(lista(tela)?.querySelector('h2')?.textContent).toBe('Rolando perto de você');
      expect(nomesDaLista(tela)).toEqual(esperados.map(({ bloco }) => bloco.nome));
      const [primeiro] = esperados;
      expect(tela.querySelector('.bloco-perto span')?.textContent).toContain(
        `${textoDaDistancia(primeiro.metros)} · Rolando agora`,
      );
    });

    it('tocar num bloco da lista abre o cartão dele, na aba Hoje', async () => {
      const { tela, fixture, falso, cartao, tocarNaAba, tocarEmOndeEstou } = await renderizar(SABADO_14H, {
        permissao: 'granted',
      });
      await tocarNaAba('Geral');
      await tocarEmOndeEstou();
      const [primeiro] = blocosPertoDeVoce({ lat: -23.5614, lng: -46.6559 }, SABADO_14H);
      tela.querySelector<HTMLButtonElement>('.bloco-perto')!.click();
      await esperarOMapa(fixture);
      expect(cartao()).not.toBeNull();
      expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Hoje');
      expect(falso.pinos().map((pino) => comoTexto(pino.posicao!))).toEqual([
        comoTexto(trajetoDoBloco(primeiro.bloco.id)!.inicio),
      ]);
      expect(lista(tela)).toBeNull();
    });

    it('fecha no ×, e volta no próximo "onde estou"', async () => {
      const { tela, fixture, tocarEmOndeEstou } = await renderizar(SABADO_14H, { permissao: 'granted' });
      await tocarEmOndeEstou();
      lista(tela)!.querySelector<HTMLButtonElement>('.fechar')!.click();
      await esperarOMapa(fixture);
      expect(lista(tela)).toBeNull();
      await tocarEmOndeEstou();
      expect(lista(tela)).not.toBeNull();
    });

    it('não aparece para quem está fora da Grande São Paulo', async () => {
      const { tela, tocarEmOndeEstou } = await renderizar(SABADO_14H, { permissao: 'granted', resposta: NO_RIO });
      await tocarEmOndeEstou();
      expect(lista(tela)).toBeNull();
    });

    it('num dia sem bloco, diz que não tem bloco hoje', async () => {
      const { tela, tocarEmOndeEstou } = await renderizar(SEXTA_ANTES, { permissao: 'granted' });
      await tocarEmOndeEstou();
      expect(lista(tela)?.textContent).toContain('Nenhum bloco hoje.');
    });
  });

  describe('a distância no cartão do ponto', () => {
    it('não aparece enquanto a pessoa não mostrou onde está', async () => {
      const { cartao, tocarNoBloco } = await renderizar(SABADO_14H);
      await tocarNoBloco(acharPonto('hoje', umBloco)[0]);
      expect(cartao()?.querySelector('.distancia')).toBeNull();
    });

    it('aparece, com o tempo a pé até a concentração, depois que a pessoa mostrou onde está', async () => {
      const { cartao, tocarNoBloco, tocarEmOndeEstou } = await renderizar(SABADO_14H, { permissao: 'granted' });
      await tocarEmOndeEstou();
      const [bloco] = acharPonto('hoje', umBloco);
      await tocarNoBloco(bloco);
      const [lng, lat] = trajetoDoBloco(bloco.id)!.inicio;
      const metros = distanciaEmMetros({ lat: -23.5614, lng: -46.6559 }, { lat, lng });
      expect(cartao()?.querySelector('.distancia')?.textContent).toBe(fraseDaDistancia(metros));
    });
  });
});
