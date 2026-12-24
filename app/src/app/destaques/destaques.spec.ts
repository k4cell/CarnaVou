import { Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Router } from '@angular/router';

import { APARELHO } from '../aparelho/aparelho';
import { momentoDoBloco } from '../dados/agenda';
import { BLOCOS } from '../dados/blocos';
import { famaDoBloco } from '../dados/consultas';
import { faixaDoLocal } from '../dados/cores';
import { NOMES_DAS_ZONAS, partesDaData } from '../dados/formato';
import { LOCAIS } from '../dados/locais';
import { trajetoDoBloco } from '../dados/trajetos';
import { Favoritos } from '../favoritos/favoritos';
import { FiltrosDaLista } from '../lista-de-blocos/filtros-da-lista';
import { distanciaEmMetros } from '../localizacao/distancia';
import { criarGeolocalizacaoFalsa, Resposta } from '../localizacao/geolocalizacao-falsa';
import { CONSULTAR_PERMISSAO, GEOLOCALIZACAO, PermissaoDoCelular } from '../localizacao/localizacao';
import { Relogio } from '../relogio/relogio';
import { Destaques } from './destaques';

/** Os lugares juntos por zona, na ordem em que cada zona aparece pela primeira vez. */
const ORDEM_DAS_ZONAS = [...new Set(LOCAIS.map((local) => local.zona))];
const LUGARES_POR_ZONA = ORDEM_DAS_ZONAS.flatMap((zona) => LOCAIS.filter((local) => local.zona === zona));

// Sábado de carnaval de 2026, duas da tarde.
const SABADO_14H = new Date(2026, 1, 14, 14, 0);

describe('Destaques', () => {
  async function renderizar(agora?: Date, simulado = false, providers: Provider[] = []) {
    await TestBed.configureTestingModule({
      imports: [Destaques],
      providers: [provideRouter([]), ...providers],
    }).compileComponents();
    if (agora) {
      TestBed.inject(Relogio).definir(agora, simulado);
    }
    const fixture = TestBed.createComponent(Destaques);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;

    const abaAtiva = () => tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim();
    // Os cartões dos bairros (o do guia, no fim, não é de lugar).
    const cartoes = () => Array.from(tela.querySelectorAll('.cartao:not(.cartao-do-guia)'));
    const selos = () => cartoes().map((c) => c.querySelector('.selo')?.textContent);
    const tocar = async (nome: string) => {
      const botao = Array.from(tela.querySelectorAll<HTMLButtonElement>('.aba')).find(
        (aba) => aba.textContent?.trim() === nome,
      );
      botao?.click();
      await fixture.whenStable();
    };
    return { fixture, tela, abaAtiva, cartoes, selos, tocar };
  }

  describe('sem saber a data ainda', () => {
    it('mostra as três abas, na ordem do esboço, e abre na Geral', async () => {
      const { tela, abaAtiva } = await renderizar();
      const abas = Array.from(tela.querySelectorAll('.aba')).map((a) => a.textContent?.trim());
      expect(abas).toEqual(['Hoje', 'Amanhã', 'Geral']);
      expect(abaAtiva()).toBe('Geral');
    });

    it('chama a lista dos lugares de "Bairros", sem prometer o que está em alta, e leva ao guia no fim', async () => {
      const { tela } = await renderizar();
      const partes = Array.from(tela.querySelectorAll('.secao')).map((titulo) => titulo.textContent);
      expect(partes).toEqual(['Bairros', 'Antes de ir']);
      expect(tela.querySelector('a.cartao-do-guia')?.getAttribute('href')).toBe('/guia');
    });

    it('ainda sem o dia, mostra só os bairros, sem o destaque nem as fileiras', async () => {
      const { tela } = await renderizar();
      expect(tela.querySelector('app-destaque-do-dia')).toBeNull();
      expect(tela.querySelector('app-fileira-de-blocos')).toBeNull();
    });

    it('mostra um cartão para cada lugar, juntos por zona, com o link e o nome', async () => {
      const { tela, cartoes } = await renderizar();
      expect(cartoes().length).toBe(LOCAIS.length);
      expect(cartoes()[0].getAttribute('href')).toBe(`/local/${LUGARES_POR_ZONA[0].id}`);
      const nomes = Array.from(tela.querySelectorAll('.cartao:not(.cartao-do-guia) .nome')).map((nome) => nome.textContent);
      expect(nomes).toEqual(LUGARES_POR_ZONA.map((local) => local.nome));
      const zonas = Array.from(tela.querySelectorAll('.zona-do-grupo')).map((zona) => zona.textContent);
      expect(zonas).toEqual(ORDEM_DAS_ZONAS.map((zona) => NOMES_DAS_ZONAS[zona]));
    });

    it('mostra em cada cartão o selo com a conta dos blocos', async () => {
      const { selos } = await renderizar();
      expect(selos()[0]).toBe('18 blocos');
    });

    it('mostra a zona de cada lugar na sua etiqueta de cor', async () => {
      const { tela } = await renderizar();
      const etiquetas = Array.from(tela.querySelectorAll('.zona')).map((z) => z.textContent);
      expect(etiquetas).toEqual(LUGARES_POR_ZONA.map((local) => NOMES_DAS_ZONAS[local.zona]));
    });

    it('mostra os artistas, o primeiro em destaque, nos lugares que têm artista', async () => {
      const { cartoes } = await renderizar();
      const ibirapuera = cartoes().find((c) => c.getAttribute('href') === '/local/ibirapuera');
      expect(ibirapuera?.querySelector('.nomes')?.textContent).toMatch(/^Artistas: Ivete Sangalo, /);
      expect(ibirapuera?.querySelector('.nomes .principal')?.textContent).toBe('Ivete Sangalo');
    });

    it('mostra os nomes dos blocos nos lugares sem artista divulgado', async () => {
      const { cartoes } = await renderizar();
      const pauloVi = cartoes().find((c) => c.getAttribute('href') === '/local/paulo-vi');
      expect(pauloVi?.querySelector('.nomes')?.textContent).toMatch(/^Blocos: /);
    });

    it('dá a cada lugar a sua faixa de cor, a mesma de todas as telas', async () => {
      const { cartoes } = await renderizar();
      const faixas = cartoes().map((c) => c.getAttribute('data-faixa'));
      expect(faixas).toEqual(LUGARES_POR_ZONA.map((local) => faixaDoLocal(local.id)));
    });

  });

  describe('num sábado de carnaval, às 14h', () => {
    it('abre na aba Hoje, só com os lugares que têm bloco hoje', async () => {
      const { abaAtiva, cartoes, selos } = await renderizar(SABADO_14H);
      expect(abaAtiva()).toBe('Hoje');
      expect(cartoes().length).toBe(5);
      expect(selos()).toContain('Rolando agora');
    });

    it('mostra os lugares de amanhã, cada um com a hora do primeiro bloco, ao tocar em Amanhã', async () => {
      const { abaAtiva, cartoes, selos, tocar } = await renderizar(SABADO_14H);
      await tocar('Amanhã');
      expect(abaAtiva()).toBe('Amanhã');
      expect(cartoes().length).toBe(4);
      expect(selos().every((selo) => selo?.startsWith('Amanhã às '))).toBe(true);
    });

    it('mostra ao tocar em Geral os lugares que ainda têm bloco, e some com os que já passaram', async () => {
      const { abaAtiva, cartoes, tocar } = await renderizar(SABADO_14H);
      await tocar('Geral');
      expect(abaAtiva()).toBe('Geral');
      const comBlocoPelaFrente = LOCAIS.filter((local) =>
        BLOCOS.some((bloco) => bloco.localId === local.id && bloco.data >= '2026-02-14'),
      );
      expect(cartoes().length).toBe(comBlocoPelaFrente.length);
      // Santo Amaro só tinha o Modo Surto, no dia 8: no dia 14 ele já não aparece.
      expect(cartoes().some((cartao) => cartao.getAttribute('href') === '/local/santo-amaro')).toBe(false);
    });

    it('marca o selo de quem está rolando (o aviso vermelho) e de quem vai começar (amarelo)', async () => {
      const { tela } = await renderizar(SABADO_14H);
      const tipos = Array.from(tela.querySelectorAll('.selo')).map((selo) => [selo.textContent, selo.getAttribute('data-selo')]);
      expect(tipos).toContainEqual(['Rolando agora', 'agora']);
      expect(tipos.every(([texto, tipo]) => tipo !== 'agora' || texto === 'Rolando agora')).toBe(true);
    });

    it('mantém a cor da faixa do lugar quando troca de aba', async () => {
      const { tela, tocar } = await renderizar(SABADO_14H);
      await tocar('Amanhã');
      const faixaEm = () => tela.querySelector('a[href="/local/faria-lima"]')?.getAttribute('data-faixa');
      const emAmanha = faixaEm();
      await tocar('Geral');
      expect(emAmanha).toBe(faixaDoLocal('faria-lima'));
      expect(faixaEm()).toBe(emAmanha);
    });

  });

  describe('num dia sem bloco nenhum', () => {
    const SEM_BLOCOS = new Date(2026, 0, 30, 12, 0);

    it('abre na aba Geral, para não abrir numa lista vazia', async () => {
      const { abaAtiva, selos } = await renderizar(SEM_BLOCOS);
      expect(abaAtiva()).toBe('Geral');
      expect(selos()[0]).toBe('18 blocos');
    });

    it('avisa que não tem bloco hoje, ao tocar em Hoje', async () => {
      const { tela, cartoes, tocar } = await renderizar(SEM_BLOCOS);
      await tocar('Hoje');
      expect(cartoes().length).toBe(0);
      expect(tela.querySelector('.vazio')?.textContent).toBe('Nenhum bloco hoje. Veja a aba Geral.');
    });

    it('avisa que não tem bloco amanhã, ao tocar em Amanhã', async () => {
      const { tela, tocar } = await renderizar(SEM_BLOCOS);
      await tocar('Amanhã');
      expect(tela.querySelector('.vazio')?.textContent).toBe('Nenhum bloco amanhã. Veja a aba Geral.');
    });
  });

  describe('de noite, quando os blocos de hoje já acabaram', () => {
    // Sábado de carnaval de 2026, onze da noite: o último bloco do dia acabou às 18h.
    const SABADO_23H = new Date(2026, 1, 14, 23, 0);
    const deDomingo = BLOCOS.filter((bloco) => bloco.data === '2026-02-15' && !bloco.cancelado);
    const primeiroDeDomingo = [...deDomingo].sort((a, b) => a.inicio.localeCompare(b.inicio))[0];

    it('em vez da vitrine vazia, diz quantos blocos tem amanhã e leva para lá', async () => {
      const { tela, abaAtiva, tocar } = await renderizar(SABADO_23H, true);
      await tocar('Hoje');
      const aviso = tela.querySelector('.acabou-hoje')!;
      expect(aviso.querySelector('.destaque-do-aviso')?.textContent).toBe('Os blocos de hoje já acabaram');
      const hora = primeiroDeDomingo.inicio.replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
      expect(aviso.textContent).toContain(`Amanhã tem ${deDomingo.length} blocos, o primeiro às ${hora}.`);
      expect(aviso.querySelector('a')?.getAttribute('href')).toBe('/after');
      aviso.querySelector<HTMLButtonElement>('button')!.click();
      await new Promise((r) => setTimeout(r));
      expect(abaAtiva()).toBe('Amanhã');
      expect(tela.querySelector('.acabou-hoje')).toBeNull();
    });

    it('não aparece de tarde, com blocos rolando', async () => {
      const { tela } = await renderizar(SABADO_14H, true);
      expect(tela.querySelector('.acabou-hoje')).toBeNull();
    });
  });

  describe('depois do último bloco do carnaval', () => {
    it('não mostra os bairros: o aviso do alto já diz que acabou', async () => {
      const { tela, tocar } = await renderizar(new Date(2026, 1, 25, 12, 0), true);
      for (const aba of ['Hoje', 'Amanhã', 'Geral']) {
        await tocar(aba);
        const partes = Array.from(tela.querySelectorAll('.secao')).map((titulo) => titulo.textContent);
        expect(partes).not.toContain('Bairros');
        expect(tela.querySelector('.vazio')).toBeNull();
      }
    });
  });

  /** Os itens da fileira que vem depois do título dado (pulando o botão e o aviso que podem vir entre os dois). */
  const itens = (tela: HTMLElement, titulo: string) => {
    const secao = Array.from(tela.querySelectorAll('.secao')).find((s) => s.textContent === titulo);
    let atual: Element | null = secao?.closest('.cabeca-da-secao') ?? secao ?? null;
    while (atual && atual.tagName !== 'APP-FILEIRA-DE-BLOCOS') {
      atual = atual.nextElementSibling;
    }
    return Array.from(atual?.querySelectorAll('.item') ?? []);
  };
  const fileira = (tela: HTMLElement, titulo: string) =>
    itens(tela, titulo).map((item) => item.querySelector('.nome-do-item')?.textContent);

  describe('a vitrine, num sábado de carnaval às 14h', () => {
    afterEach(() => localStorage.removeItem('carnavou.favoritos'));

    const deHoje = BLOCOS.filter((bloco) => bloco.data === '2026-02-14');

    it('põe em destaque o mais famoso do que está rolando agora, com "Rolando agora"', async () => {
      const { tela } = await renderizar(SABADO_14H, true);
      const rolando = deHoje.filter((bloco) => momentoDoBloco(bloco, SABADO_14H) === 'rolando');
      const maisFamoso = rolando.reduce((melhor, bloco) => (famaDoBloco(bloco) > famaDoBloco(melhor) ? bloco : melhor));
      const destaque = tela.querySelector('app-destaque-do-dia')!;
      expect(destaque.querySelector('.rotulo')?.textContent).toBe('Destaque do momento');
      expect(destaque.querySelector('.quando .rolando')?.textContent).toBe('Rolando agora');
      // De que horas a que horas, sem contar os minutos.
      expect(destaque.querySelector('.quando')?.textContent).toMatch(/^Rolando agora · (das \d+h\d* às \d+h\d*|desde as \d+h\d*)\s*$/);
      expect(destaque.querySelector('.nome-do-destaque')?.textContent).toBe(maisFamoso.nome);
      expect(destaque.querySelector('a')?.getAttribute('href')).toBe(`/local/${maisFamoso.localId}/${maisFamoso.id}`);
    });


    it('em Hoje, mostra o que está rolando e começando, por horário, sem repetir o destaque', async () => {
      const { tela } = await renderizar(SABADO_14H, true);
      const destaque = tela.querySelector('.nome-do-destaque')?.textContent;
      const nomes = fileira(tela, 'Rolando e começando');
      expect(nomes.length).toBeGreaterThanOrEqual(2);
      expect(nomes).not.toContain(destaque);
      const inicios = nomes.map((nome) => deHoje.find((bloco) => bloco.nome === nome)!.inicio);
      expect(inicios).toEqual([...inicios].sort());
      // O que está rolando diz até quando vai, no quadradinho, e ganha o aviso "Rolando agora".
      const primeiro = itens(tela, 'Rolando e começando')[0];
      const bloco = deHoje.find((b) => b.nome === nomes[0])!;
      expect(momentoDoBloco(bloco, SABADO_14H)).toBe('rolando');
      expect(primeiro.querySelector('.quadro')?.getAttribute('aria-label')).toMatch(/^Rolando agora, (até|desde as) /);
      expect(primeiro.querySelector('.quadro .pequeno')?.textContent).toBe(bloco.fim ? 'Até' : 'Desde');
      expect(primeiro.querySelector('.decide .rolando')?.textContent).toBe('Rolando agora');
      // Ninguém conta os minutos que faltam.
      expect(tela.querySelector('app-fileira-de-blocos')?.textContent).not.toMatch(/\d+ min(?! a pé)/);
    });

    it('na Geral, mostra os mais famosos numa fileira, sem repetir o destaque', async () => {
      const { tela, tocar } = await renderizar(SABADO_14H, true);
      await tocar('Geral');
      const destaque = tela.querySelector('.nome-do-destaque')?.textContent;
      const nomes = fileira(tela, 'Os mais famosos do carnaval');
      expect(nomes.length).toBeGreaterThanOrEqual(2);
      expect(nomes).not.toContain(destaque);
      const famas = nomes.map((nome) => famaDoBloco(BLOCOS.find((bloco) => bloco.nome === nome)!));
      expect(famas).toEqual([...famas].sort((a, b) => b - a));
      // O quadradinho destaca o dia (a semana e o número); embaixo do nome, só os artistas.
      const secao = Array.from(tela.querySelectorAll('.secao')).find((s) => s.textContent === 'Os mais famosos do carnaval')!;
      const primeiro = secao.nextElementSibling!.querySelector('.item')!;
      const bloco = BLOCOS.find((b) => b.nome === nomes[0])!;
      const { semana, dia } = partesDaData(bloco.data);
      expect(primeiro.querySelector('.quadro .pequeno')?.textContent).toBe(semana);
      expect(primeiro.querySelector('.quadro .grande')?.textContent).toBe(dia);
      expect(primeiro.querySelector('.sobre')?.textContent?.trim()).not.toMatch(/\d+h|min/);
      expect(fileira(tela, 'Rolando e começando')).toEqual([]);
    });

    it('em Hoje, os quadradinhos das fileiras mostram a hora, e não o dia (que é o mesmo em todos)', async () => {
      // Sábado do pré-carnaval de 2026, às 7h: nada acabou ainda, e tem quatro blocos com artista famoso.
      const { tela } = await renderizar(new Date(2026, 1, 7, 7, 0), true);
      expect(itens(tela, 'Os mais famosos de hoje').length).toBeGreaterThan(0);
      const rotulos = Array.from(tela.querySelectorAll('app-fileira-de-blocos .quadro .pequeno')).map((r) => r.textContent);
      expect(rotulos.every((rotulo) => ['Até', 'Desde', 'Hoje'].includes(rotulo!))).toBe(true);
    });

    it('em Amanhã, os quadradinhos das fileiras dizem "Às" e a hora (a aba já diz o dia)', async () => {
      // Sexta, 06/02/2026: amanhã é o sábado do pré-carnaval, com quatro blocos com artista famoso.
      const { tela, tocar } = await renderizar(new Date(2026, 1, 6, 12, 0), true);
      await tocar('Amanhã');
      expect(itens(tela, 'Os mais famosos de amanhã').length).toBeGreaterThan(0);
      const rotulos = Array.from(tela.querySelectorAll('app-fileira-de-blocos .quadro .pequeno')).map((r) => r.textContent);
      expect(rotulos.every((rotulo) => rotulo === 'Às')).toBe(true);
    });

    it('mostra os blocos LGBTQIA+ do dia (os que uma notícia chama assim) na parte deles', async () => {
      const { tela, tocar } = await renderizar(SABADO_14H, true);
      const lgbtDeHoje = deHoje.filter((bloco) => bloco.lgbt).map((bloco) => bloco.nome);
      expect(lgbtDeHoje.length).toBeGreaterThan(0);
      expect(new Set(fileira(tela, 'LGBTQIA+'))).toEqual(new Set(lgbtDeHoje));
      await tocar('Geral');
      expect(fileira(tela, 'LGBTQIA+').length).toBeGreaterThan(lgbtDeHoje.length);
    });

    it('não tem mais a parte "Por estilo"', async () => {
      const { tela, tocar } = await renderizar(SABADO_14H, true);
      await tocar('Geral');
      const partes = Array.from(tela.querySelectorAll('.secao')).map((titulo) => titulo.textContent);
      expect(partes).not.toContain('Por estilo');
    });

    it('com favoritos, mostra o atalho que abre a aba Blocos só com eles', async () => {
      const { tela } = await renderizar(SABADO_14H, true);
      expect(tela.querySelector('.favoritos')).toBeNull();
      TestBed.inject(Favoritos).trocar(deHoje[0].id);
      await TestBed.inject(Router).navigateByUrl('/');
      const fixture = TestBed.createComponent(Destaques);
      await fixture.whenStable();
      const atalho = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.favoritos')!;
      expect(atalho.textContent).toContain('1 bloco');
      atalho.click();
      expect(TestBed.inject(FiltrosDaLista).soFavoritos()).toBe(true);
    });
  });

  describe('"Perto de mim", num sábado de carnaval às 14h', () => {
    // Na Avenida Paulista, perto do MASP.
    const NA_PAULISTA: Resposta = { ok: { lat: -23.5614, lng: -46.6559, precisao: 20 } };

    async function comCelular(resposta: Resposta, permissao: PermissaoDoCelular | null = 'granted') {
      const geo = criarGeolocalizacaoFalsa(resposta);
      const tela = await renderizar(SABADO_14H, true, [
        { provide: GEOLOCALIZACAO, useValue: geo.api },
        { provide: CONSULTAR_PERMISSAO, useValue: async () => permissao },
        { provide: APARELHO, useValue: { ehIphone: false, instalado: false, dentroDeOutroApp: false } },
      ]);
      const botao = () => tela.tela.querySelector<HTMLButtonElement>('.perto')!;
      return { ...tela, geo, botao };
    }

    /** Espera a localização e os pontos dos blocos, que chegam depois do toque. */
    async function esperar(fixture: ComponentFixture<unknown>, condicao: () => boolean) {
      for (let vez = 0; vez < 100 && !condicao(); vez++) {
        await new Promise((resolver) => setTimeout(resolver, 10));
        await fixture.whenStable();
      }
    }

    const metrosAte = (nome: string) => {
      const ponto = trajetoDoBloco(BLOCOS.find((bloco) => bloco.nome === nome && bloco.data === '2026-02-14')!.id)?.inicio;
      return ponto ? distanciaEmMetros({ lat: -23.5614, lng: -46.6559 }, { lng: ponto[0], lat: ponto[1] }) : Infinity;
    };

    it('põe o que está rolando e começando do mais perto para o mais longe, com a distância e o tempo a pé', async () => {
      const { fixture, tela, botao, geo } = await comCelular(NA_PAULISTA);
      expect(botao().getAttribute('aria-pressed')).toBe('false');
      expect(tela.querySelector('.distancia')).toBeNull();
      botao().click();
      await esperar(fixture, () => !!tela.querySelector('.distancia'));
      expect(geo.chamadas.length).toBe(1);
      expect(botao().getAttribute('aria-pressed')).toBe('true');
      const distancias = fileira(tela, 'Rolando e começando').map((nome) => metrosAte(nome!));
      expect(distancias.length).toBeGreaterThanOrEqual(2);
      expect(distancias).toEqual([...distancias].sort((a, b) => a - b));
      expect(itens(tela, 'Rolando e começando')[0].querySelector('.distancia')?.textContent).toMatch(/ · (1 min|uns .+) a pé$/);
      // O destaque também diz a que distância fica.
      expect(tela.querySelector('app-destaque-do-dia .distancia')?.textContent).toMatch(/a pé$/);
    });

    it('tocando de novo, volta para a ordem por horário, sem procurar a pessoa outra vez', async () => {
      const { fixture, tela, botao, geo } = await comCelular(NA_PAULISTA);
      const porHorario = fileira(tela, 'Rolando e começando');
      botao().click();
      await esperar(fixture, () => !!tela.querySelector('.distancia'));
      botao().click();
      await fixture.whenStable();
      expect(botao().getAttribute('aria-pressed')).toBe('false');
      expect(tela.querySelector('.distancia')).toBeNull();
      expect(fileira(tela, 'Rolando e começando')).toEqual(porHorario);
      expect(geo.chamadas.length).toBe(1);
    });

    it('explica antes, quando o celular ainda vai perguntar', async () => {
      const { fixture, tela, botao, geo } = await comCelular(NA_PAULISTA, 'prompt');
      botao().click();
      await esperar(fixture, () => !!tela.querySelector('app-explicacao-da-localizacao'));
      const explicacao = tela.querySelector('app-explicacao-da-localizacao')!;
      expect(explicacao.textContent).toContain('do mais perto para o mais longe');
      expect(explicacao.textContent).toContain('o Descobrir funciona do mesmo jeito');
      expect(geo.chamadas.length).toBe(0);
      explicacao.querySelector<HTMLButtonElement>('.botao-principal')!.click();
      await esperar(fixture, () => !!tela.querySelector('.distancia'));
      expect(tela.querySelector('app-explicacao-da-localizacao')).toBeNull();
      expect(botao().getAttribute('aria-pressed')).toBe('true');
    });

    it('avisa quando o celular não deixa, e a vitrine continua por horário', async () => {
      const { fixture, tela, botao } = await comCelular({ erro: 1 });
      const porHorario = fileira(tela, 'Rolando e começando');
      botao().click();
      await esperar(fixture, () => !!tela.querySelector('.aviso-de-local'));
      expect(tela.querySelector('.aviso-de-local')?.textContent).toContain('não deixou o CarnaVou ver onde você está');
      expect(tela.querySelector('.aviso-de-local')?.textContent).not.toContain('mapa');
      expect(botao().getAttribute('aria-pressed')).toBe('false');
      expect(fileira(tela, 'Rolando e começando')).toEqual(porHorario);
    });
  });
});
