import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { BLOCOS } from '../dados/blocos';
import { faixaDoBloco } from '../dados/cores-dos-cartoes';
import { definirCorrecoes } from '../dados/correcoes';
import { Relogio } from '../relogio/relogio';
import { PaginaBloco } from './pagina-bloco';

describe('PaginaBloco', () => {
  async function renderizar(local: string, bloco: string): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [PaginaBloco],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(PaginaBloco);
    fixture.componentRef.setInput('local', local);
    fixture.componentRef.setInput('bloco', bloco);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  function atracoesDe(tela: HTMLElement) {
    return Array.from(tela.querySelectorAll('.atracao')).map((a) => ({
      hora: a.querySelector('.hora')?.textContent ?? '',
      nomes: a.querySelector('.nomes-da-hora')?.textContent,
    }));
  }

  describe('a cor da faixa das atrações', () => {
    it('é a cor do cartão do bloco na aba Blocos, num bloco de cada lugar', async () => {
      const umPorLugar = [...new Map(BLOCOS.map((bloco) => [bloco.localId, bloco])).values()];
      for (const bloco of umPorLugar) {
        TestBed.resetTestingModule();
        const tela = await renderizar(bloco.localId, bloco.id);
        expect(tela.getAttribute('data-faixa'), bloco.nome).toBe(faixaDoBloco(bloco));
      }
    });
  });

  it('leva para o mapa já com o bloco escolhido', async () => {
    const tela = await renderizar('ibirapuera', 'agrada-gregos');
    expect(tela.querySelector('a.ver-no-mapa')?.getAttribute('href')).toBe('/mapa?bloco=agrada-gregos');
  });

  it('o alto da página fica só com o nome, as estações e o horário: sem o itinerário e sem o Favoritar', async () => {
    const tela = await renderizar('ipiranga-sao-joao', 'tarado-ni-voce');
    expect(tela.textContent).not.toContain('Itinerário');
    expect(tela.querySelector('app-botao-favorito')).toBeNull();
  });

  describe('as estações perto', () => {
    function estacoesDe(tela: HTMLElement) {
      return Array.from(tela.querySelectorAll('.estacao')).map((estacao) => [
        estacao.querySelector('.nome-da-estacao')?.textContent,
        Array.from(estacao.querySelectorAll('.linha'), (linha) => linha.textContent).join(' e '),
        estacao.querySelector('.distancia')?.textContent,
      ]);
    }

    it('mostra as estações mais perto da concentração, com as linhas e o tempo a pé', async () => {
      const tela = await renderizar('ipiranga-sao-joao', 'bloco-bahia-sampa');
      expect(tela.querySelector('.estacoes h3')?.textContent).toBe('Metrô e trem perto');
      expect(estacoesDe(tela)).toEqual([
        ['Estação República', 'Linha 3-Vermelha e Linha 4-Amarela', '120 m, uns 2 min a pé'],
        ['Estação Anhangabaú', 'Linha 3-Vermelha', '570 m, uns 10 min a pé'],
      ]);
      // Cada linha grifada na cor dela (a Linha 3, no vermelho Ferrari; veja marca-da-linha.ts).
      const linhas = Array.from(tela.querySelectorAll<HTMLElement>('.estacao:first-child .linha'));
      expect(linhas.map((linha) => linha.style.getPropertyValue('--cor-da-linha'))).toEqual(['#d40000', '#FFD500']);
      expect(linhas.map((linha) => linha.style.getPropertyValue('--forca-da-linha'))).toEqual(['60%', '70%']);
    });

    it('com o ponto aproximado, a distância é "cerca de" e a página avisa', async () => {
      const tela = await renderizar('consolacao', 'bloco-skol');
      expect(estacoesDe(tela)[0]).toEqual(['Estação Higienópolis-Mackenzie', 'Linha 4-Amarela', 'cerca de 270 m, uns 5 min a pé']);
      expect(tela.textContent).toContain('No mapa, o ponto da concentração é aproximado.');
    });

    it('com o ponto exato, não fala em aproximado', async () => {
      expect((await renderizar('ibirapuera', 'agrada-gregos')).textContent).not.toContain('aproximado');
    });

    it('longe de qualquer estação, a parte some', async () => {
      const tela = await renderizar('jacana-tremembe', 'bloco-do-salve');
      expect(tela.querySelector('.titulo')?.textContent).toBeTruthy();
      expect(tela.querySelector('.estacoes')).toBeNull();
    });
  });

  it('tem o botão de copiar o link do bloco', async () => {
    const tela = await renderizar('ibirapuera', 'agrada-gregos');
    expect(tela.querySelector('app-copiar-link button')?.textContent).toContain('Copiar link');
  });

  /** O dia e as linhas do horário, na ordem da tela. */
  const linhasDe = (tela: HTMLElement) => Array.from(tela.querySelectorAll('.horario p')).map((linha) => linha.textContent);

  it('mostra o dia em destaque e, embaixo, quando começa e quando desfila e termina', async () => {
    const tela = await renderizar('ibirapuera', 'agrada-gregos');
    expect(tela.querySelector('h2')?.textContent).toContain('Agrada Gregos');
    expect(linhasDe(tela)).toEqual(['Sáb, 14/2', 'Começa às 13h', 'Desfile às 14h · termina às 18h']);
    expect(tela.querySelector('.horario .dia')?.textContent).toBe('Sáb, 14/2');
    expect(tela.querySelector('.horario')?.textContent).not.toMatch(/concentração/i);
  });

  describe('em que pé o bloco está', () => {
    // Agrada Gregos: sábado, 14/02, começa às 13h, termina às 18h.
    async function renderizarAs(agora: Date): Promise<HTMLElement> {
      await TestBed.configureTestingModule({ imports: [PaginaBloco], providers: [provideRouter([])] }).compileComponents();
      TestBed.inject(Relogio).definir(agora, true);
      const fixture = TestBed.createComponent(PaginaBloco);
      fixture.componentRef.setInput('local', 'ibirapuera');
      fixture.componentRef.setInput('bloco', 'agrada-gregos');
      await fixture.whenStable();
      return fixture.nativeElement as HTMLElement;
    }
    const horario = (tela: HTMLElement) => tela.querySelector('.horario');

    it('rolando: o aviso "Rolando agora" ao lado do nome e o horário em verde', async () => {
      const tela = await renderizarAs(new Date(2026, 1, 14, 15, 0));
      expect(tela.querySelector('.linha-do-nome .rolando')?.textContent).toBe('Rolando agora');
      expect(tela.querySelector('h2')?.textContent).toBe('Agrada Gregos');
      expect(horario(tela)?.getAttribute('data-selo')).toBe('agora');
      expect(linhasDe(tela)).toEqual(['Hoje', 'Começou às 13h', 'Desfile às 14h · termina às 18h']);
    });

    it('depois da saída do desfile, avisa que o bloco pode não estar mais na concentração', async () => {
      const tela = await renderizarAs(new Date(2026, 1, 14, 15, 0));
      expect(tela.querySelector('.desfile-saiu')?.textContent).toBe(
        'O desfile saiu às 14h: o bloco pode não estar mais na concentração.',
      );
    });

    it('na concentração, antes do desfile, não avisa', async () => {
      expect((await renderizarAs(new Date(2026, 1, 14, 13, 30))).querySelector('.desfile-saiu')).toBeNull();
    });

    it('ainda hoje: o horário em amarelo, sem o aviso', async () => {
      const tela = await renderizarAs(new Date(2026, 1, 14, 10, 0));
      expect(tela.querySelector('.rolando')).toBeNull();
      expect(horario(tela)?.getAttribute('data-selo')).toBe('em-breve');
      expect(linhasDe(tela)).toEqual(['Hoje', 'Começa às 13h', 'Desfile às 14h · termina às 18h']);
    });

    it('já acabou hoje: o horário em cinza, dizendo que acabou', async () => {
      const tela = await renderizarAs(new Date(2026, 1, 14, 20, 0));
      expect(tela.querySelector('.rolando')).toBeNull();
      expect(horario(tela)?.getAttribute('data-selo')).toBe('acabou');
      expect(linhasDe(tela)).toEqual(['Hoje', 'Começou às 13h', 'Acabou às 18h']);
    });

    it('num dia que já passou, também diz que acabou', async () => {
      const tela = await renderizarAs(new Date(2026, 1, 20, 12, 0));
      expect(linhasDe(tela)).toEqual(['Sáb, 14/2', 'Começou às 13h', 'Acabou às 18h']);
    });

    it('amanhã: diz "Amanhã" no dia e o horário fica sem cor', async () => {
      const tela = await renderizarAs(new Date(2026, 1, 13, 12, 0));
      expect(linhasDe(tela).slice(0, 2)).toEqual(['Amanhã', 'Começa às 13h']);
      expect(horario(tela)?.hasAttribute('data-selo')).toBe(false);
    });

    it('antes de saber a hora, só a data e o horário, sem cor', async () => {
      const tela = await renderizar('ibirapuera', 'agrada-gregos');
      expect(tela.querySelector('.rolando')).toBeNull();
      expect(horario(tela)?.hasAttribute('data-selo')).toBe(false);
      expect(linhasDe(tela)[0]).toBe('Sáb, 14/2');
    });
  });

  it('lista as atrações sem hora divulgada numa linha só, lado a lado', async () => {
    const tela = await renderizar('ibirapuera', 'agrada-gregos');
    expect(atracoesDe(tela)).toEqual([{ hora: '', nomes: 'Gloria Groove e Gretchen' }]);
  });

  it('junta por horário quem canta na mesma hora, do mais cedo para o mais tarde', async () => {
    const tela = await renderizar('consolacao', 'bloco-skol');
    expect(atracoesDe(tela)).toEqual([
      { hora: '11h30', nomes: 'Zé Vaqueiro, Nattan, Xand Avião e Felipe Amorim' },
      { hora: '14h', nomes: 'Calvin Harris' },
    ]);
  });

  it('avisa quando o bloco ainda não tem atração divulgada', async () => {
    const tela = await renderizar('ibirapuera', 'galo-da-madrugada');
    expect(tela.querySelectorAll('.atracao').length).toBe(0);
    expect(tela.textContent).toContain('Ainda não tem atrações divulgadas.');
  });

  describe('o Instagram dos artistas', () => {
    it('leva ao perfil de cada artista que tem o perfil nos dados, numa aba nova', async () => {
      // No Agrada Gregos tocam Gloria Groove (com perfil) e Gretchen (sem).
      const tela = await renderizar('ibirapuera', 'agrada-gregos');
      const links = Array.from(tela.querySelectorAll<HTMLAnchorElement>('.instagram a'));
      expect(links.map((link) => link.textContent?.trim())).toEqual(['Gloria Groove']);
      expect(links[0].getAttribute('href')).toBe('https://www.instagram.com/gloriagroove/');
      expect(links[0].getAttribute('target')).toBe('_blank');
      expect(links[0].getAttribute('rel')).toBe('noopener');
      expect(links[0].getAttribute('aria-label')).toBe('Gloria Groove no Instagram');
      expect(tela.querySelector('.instagram')?.previousElementSibling?.textContent).toBe('Quem toca no bloco');
    });

    it('não aparece quando nenhum artista do bloco tem o perfil', async () => {
      const tela = await renderizar('ibirapuera', 'galo-da-madrugada');
      expect(tela.querySelector('.instagram')).toBeNull();
      expect(tela.textContent).not.toContain('Quem toca no bloco');
    });
  });

  it('não mostra o estilo: quase nenhum bloco tem, então a classificação saiu', async () => {
    const tela = await renderizar('ibirapuera', 'galo-da-madrugada');
    expect(tela.textContent).not.toContain('Estilo:');
  });

  describe('um bloco corrigido', () => {
    afterEach(() => definirCorrecoes([]));

    it('cancelado: avisa, mostra a nota e tira o botão do mapa', async () => {
      definirCorrecoes([{ id: 'agrada-gregos', cancelado: true, nota: 'Choveu demais.' }]);
      const tela = await renderizar('ibirapuera', 'agrada-gregos');
      expect(tela.querySelector('.correcao')?.textContent).toContain('Bloco cancelado. Choveu demais.');
      expect(tela.querySelector('.ver-no-mapa')).toBeNull();
    });

    it('com horário mudado: avisa e mostra o horário novo', async () => {
      definirCorrecoes([{ id: 'agrada-gregos', inicio: '07:00', desfile: '07:30', fim: '10:00' }]);
      const tela = await renderizar('ibirapuera', 'agrada-gregos');
      expect(tela.querySelector('.correcao')?.textContent).toContain('O horário mudou.');
      expect(linhasDe(tela).slice(1)).toEqual(['Começa às 7h', 'Desfile às 7h30 · termina às 10h']);
      expect(tela.querySelector('.ver-no-mapa')).not.toBeNull();
    });

    it('a tela muda sozinha quando a correção chega com a página aberta', async () => {
      await TestBed.configureTestingModule({ imports: [PaginaBloco], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(PaginaBloco);
      fixture.componentRef.setInput('local', 'ibirapuera');
      fixture.componentRef.setInput('bloco', 'agrada-gregos');
      await fixture.whenStable();
      const tela = fixture.nativeElement as HTMLElement;
      expect(tela.querySelector('.correcao')).toBeNull();
      definirCorrecoes([{ id: 'agrada-gregos', cancelado: true }]);
      await fixture.whenStable();
      expect(tela.querySelector('.correcao')?.textContent).toContain('Bloco cancelado.');
    });

    it('sem correção, não mostra aviso nenhum', async () => {
      const tela = await renderizar('ibirapuera', 'agrada-gregos');
      expect(tela.querySelector('.correcao')).toBeNull();
    });
  });

  it('tem o botão "Mandar no WhatsApp", com o nome, o dia, o horário, o lugar e o link do bloco', async () => {
    const tela = await renderizar('ibirapuera', 'agrada-gregos');
    const link = tela.querySelector<HTMLAnchorElement>('.mandar a')!;
    expect(link.textContent).toContain('Mandar no WhatsApp');
    const endereco = new URL(link.getAttribute('href')!);
    expect(endereco.origin + endereco.pathname).toBe('https://wa.me/');
    const texto = endereco.searchParams.get('text')!;
    expect(texto).toMatch(/^Agrada Gregos · sábado, 14 de fevereiro, das 13h às 18h · Parque Ibirapuera\n/);
    expect(texto).toMatch(/local\/ibirapuera\/agrada-gregos\/$/);
  });

  describe('os dados de evento para o Google', () => {
    afterEach(() => definirCorrecoes([]));

    const dados = () => {
      const scripts = document.head.querySelectorAll('script[type="application/ld+json"]#dados-do-evento');
      expect(scripts.length).toBe(1);
      return JSON.parse(scripts[0].textContent ?? '{}');
    };

    it('põem o bloco como evento no HTML, com o dia, a hora em São Paulo, o lugar e quem toca', async () => {
      await renderizar('ibirapuera', 'agrada-gregos');
      const evento = dados();
      expect(evento['@type']).toBe('Event');
      expect(evento.name).toBe('Agrada Gregos');
      expect(evento.startDate).toBe('2026-02-14T13:00:00-03:00');
      expect(evento.endDate).toBe('2026-02-14T18:00:00-03:00');
      expect(evento.eventStatus).toBe('https://schema.org/EventScheduled');
      expect(evento.location.name).toBe('Parque Ibirapuera');
      expect(evento.location.address.addressLocality).toBe('São Paulo');
      expect(evento.performer.map((artista: { name: string }) => artista.name)).toEqual(['Gloria Groove', 'Gretchen']);
      expect(evento.performer[0].sameAs).toBe('https://www.instagram.com/gloriagroove/');
    });

    it('viram evento cancelado quando a correção cancela o bloco, e saem quando a página fecha', async () => {
      await TestBed.configureTestingModule({ imports: [PaginaBloco], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(PaginaBloco);
      fixture.componentRef.setInput('local', 'ibirapuera');
      fixture.componentRef.setInput('bloco', 'agrada-gregos');
      await fixture.whenStable();
      definirCorrecoes([{ id: 'agrada-gregos', cancelado: true }]);
      await fixture.whenStable();
      expect(dados().eventStatus).toBe('https://schema.org/EventCancelled');
      fixture.destroy();
      expect(document.head.querySelector('#dados-do-evento')).toBeNull();
    });

    it('não aparecem quando o bloco não existe', async () => {
      await renderizar('consolacao', 'agrada-gregos');
      expect(document.head.querySelector('#dados-do-evento')).toBeNull();
    });
  });

  it('avisa quando o bloco não existe', async () => {
    const tela = await renderizar('ibirapuera', 'bloco-que-nao-existe');
    expect(tela.textContent).toContain('Não achei esse bloco');
  });

  it('não acha um bloco pelo lugar errado', async () => {
    const tela = await renderizar('consolacao', 'agrada-gregos');
    expect(tela.textContent).toContain('Não achei esse bloco');
  });
});
