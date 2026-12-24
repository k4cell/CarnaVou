import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { BLOCOS } from '../dados/blocos';
import { Relogio } from '../relogio/relogio';
import { PaginaProgramacao } from './pagina-programacao';
import { linkDaProgramacao } from './programacao';
import { PROGRAMACOES_PRONTAS } from './prontas';

const CHAVE = 'carnavou.programacoes';

describe('PaginaProgramacao', () => {
  beforeEach(() => {
    localStorage.removeItem(CHAVE);
    window.scrollTo = () => undefined;
  });
  afterEach(() => localStorage.removeItem(CHAVE));

  async function abrir(fragmento = '', agora = new Date(2026, 1, 1, 12, 0)) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'programacao', component: PaginaProgramacao }]),
        {
          provide: PROGRAMACOES_PRONTAS,
          useValue: [{ id: 'domingo', titulo: 'Domingo', chamada: 'Dois blocos', blocos: ['monobloco', 'agrada-gregos'] }],
        },
      ],
    });
    TestBed.inject(Relogio).definir(agora, true);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/programacao${fragmento}`, PaginaProgramacao);
    const fixture = harness.fixture as ComponentFixture<unknown>;
    await fixture.whenStable();
    const tela = harness.routeNativeElement as HTMLElement;
    const tocar = async (nome: string, onde: ParentNode = tela) => {
      const botao = Array.from(onde.querySelectorAll<HTMLElement>('button')).find(
        (b) => b.textContent?.replace(/\s+/g, ' ').trim() === nome || b.getAttribute('aria-label') === nome,
      );
      expect(botao, nome).toBeDefined();
      botao!.click();
      await fixture.whenStable();
    };
    const digitar = async (campo: string, texto: string) => {
      const input = tela.querySelector<HTMLInputElement>(campo)!;
      input.value = texto;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const abrirOBilhete = async () => {
      tela.querySelector<HTMLElement>('.barra')!.click();
      await fixture.whenStable();
    };
    const linhas = (onde: ParentNode = tela) =>
      Array.from(onde.querySelectorAll('.linha .bloco')).map((linha) => linha.textContent?.replace(/\s+/g, ' ').trim());
    return { tela, tocar, digitar, linhas, abrirOBilhete, estavel: () => fixture.whenStable() };
  }

  it('abre nos blocos em alta, um por linha, com o nome, o dia e o lugar', async () => {
    const { tela, linhas } = await abrir();
    expect(linhas()).toHaveLength(BLOCOS.filter((bloco) => bloco.emAlta).length);
    expect(linhas()[0]).toBe('Monobloco (08/02) - Ibirapuera');
    expect(linhas()).toContain('Bloco da Pocah (15/02) - Ibirapuera');
    expect(Array.from(tela.querySelectorAll('.nome-da-parte')).map((parte) => parte.textContent?.trim().split(' ')[0])).toEqual([
      'Pré-carnaval',
      'Carnaval',
      'Pós-carnaval',
    ]);
    expect(tela.querySelector('.linha .bloco')?.getAttribute('href')).toBe('/local/ibirapuera/monobloco');
    expect(tela.querySelector('.barra')).toBeNull();
  });

  it('o "+" põe o bloco no bilhete, e a barra conta', async () => {
    const { tela, tocar } = await abrir();
    await tocar('Pôr na programação: Bloco da Pocah');
    await tocar('Pôr na programação: BaianaSystem');
    expect(tela.querySelector('.barra .conta')?.textContent).toBe('2');
    expect(tela.querySelectorAll('.marcar[aria-pressed="true"]').length).toBe(2);
    await tocar('Pôr na programação: BaianaSystem');
    expect(tela.querySelector('.barra')?.textContent).toContain('1 bloco');
  });

  it('em Todos, busca qualquer bloco', async () => {
    const { tela, tocar, digitar, linhas } = await abrir();
    await tocar('Todos');
    expect(linhas().length).toBe(BLOCOS.length);
    await digitar('.busca', 'gloria groove');
    expect(linhas()).toContain('Agrada Gregos · Gloria Groove (14/02) - Ibirapuera');
    await digitar('.busca', 'xyzxyz');
    expect(tela.querySelector('.caixa-vazia')?.textContent).toContain('Não achei nenhum bloco');
  });

  it('em Todos, depois do último bloco, diz que acabou, sem falar de busca', async () => {
    const { tela, tocar, digitar } = await abrir('', new Date(2026, 1, 25, 12, 0));
    await tocar('Todos');
    expect(tela.querySelector('.caixa-vazia')?.textContent?.trim()).toBe('Não tem mais blocos pela frente.');
    await digitar('.busca', 'xyzxyz');
    expect(tela.querySelector('.caixa-vazia')?.textContent?.trim()).toBe('Não achei nenhum bloco com essa busca.');
  });

  it('no bilhete, dá o nome, tira e manda no WhatsApp, e ela já está nas minhas', async () => {
    const { tela, tocar, digitar, linhas, abrirOBilhete } = await abrir();
    await tocar('Pôr na programação: Bloco da Pocah');
    await tocar('Pôr na programação: BaianaSystem');
    await abrirOBilhete();
    await digitar('.nome', 'Rolê');
    const folha = tela.querySelector('app-bilhete')!;
    expect(folha.getAttribute('role')).toBe('dialog');
    expect(linhas(folha)).toEqual(['Bloco da Pocah (15/02, 13h) - Ibirapuera', expect.stringMatching(/^BaianaSystem \(21\/02, 15h\) - /)]);
    const mensagem = decodeURIComponent(folha.querySelector('a.whatsapp')!.getAttribute('href')!);
    expect(mensagem).toContain('*Rolê*');
    expect(mensagem).toContain('Bloco da Pocah (15/02, 13h) - Ibirapuera');
    await tocar('Tirar da programação: BaianaSystem', folha);
    await tocar('Ver nas minhas', folha);
    expect(tela.querySelector('app-bilhete')).toBeNull();
    expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Minhas (1)');
    expect(tela.querySelector('.salva .nome-da-programacao')?.textContent).toBe('Rolê');
    expect(linhas()).toEqual(['Bloco da Pocah (15/02, 13h) - Ibirapuera']);
  });

  it('tirar o último bloco ou apertar Esc fecha o bilhete', async () => {
    const { tela, tocar, abrirOBilhete, estavel } = await abrir();
    await tocar('Pôr na programação: Bloco da Pocah');
    await abrirOBilhete();
    await tocar('Fechar');
    await abrirOBilhete();
    tela.querySelector('app-bilhete')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await estavel();
    expect(tela.querySelector('app-bilhete')).toBeNull();
    await abrirOBilhete();
    await tocar('Tirar da programação: Bloco da Pocah');
    expect(tela.querySelector('app-bilhete')).toBeNull();
  });

  it('nas minhas, muda, troca o nome no lápis e só apaga no segundo toque', async () => {
    localStorage.setItem(CHAVE, JSON.stringify({ salvas: [{ id: 1, nome: 'Sábado', blocos: ['agrada-gregos'] }] }));
    const { tela, tocar, estavel } = await abrir();
    await tocar('Minhas (1)');
    await tocar('Mudar: Sábado');
    expect(tela.querySelector<HTMLInputElement>('app-bilhete .nome')?.value).toBe('Sábado');
    await tocar('Fechar');
    await tocar('Trocar o nome: Sábado');
    const campo = tela.querySelector<HTMLInputElement>('.nome-editando')!;
    campo.value = 'Sabadão';
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await estavel();
    expect(tela.querySelector('.nome-editando')).toBeNull();
    expect(tela.querySelector('.salva .nome-da-programacao')?.textContent).toBe('Sabadão');
    await tocar('Apagar: Sabadão');
    expect(tela.querySelectorAll('.salva').length).toBe(1);
    await tocar('Confirmar e apagar: Sabadão');
    expect(tela.querySelectorAll('.salva').length).toBe(0);
    expect(tela.querySelector('.caixa-vazia')?.textContent).toContain('Nenhuma programação ainda');
  });

  it('quem abre o link vê a programação e guarda nas suas', async () => {
    const pocah = BLOCOS.find((bloco) => bloco.id === 'bloco-da-pocah')!;
    const link = linkDaProgramacao('Da Malu', [pocah]);
    const { tela, tocar, linhas } = await abrir(link.slice(link.indexOf('#')));
    const recebida = tela.querySelector('.recebida')!;
    expect(recebida.textContent).toContain('Da Malu');
    expect(linhas(recebida)).toEqual(['Bloco da Pocah (15/02, 13h) - Ibirapuera']);
    await tocar('Guardar nas minhas');
    expect(tela.querySelector('.recebida')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/programacao');
    expect(tela.querySelector('.salva .nome-da-programacao')?.textContent).toBe('Da Malu');
  });

  it('mostra as prontas em cartões, e Salvar guarda nas minhas', async () => {
    const { tela, tocar } = await abrir();
    const pronta = tela.querySelector('.pronta')!;
    expect(pronta.querySelector('.quando')?.textContent).toBe('Dom, 08/02 · Pré-carnaval');
    expect(Array.from(pronta.querySelectorAll('.passos li')).map((li) => li.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '15h Monobloco · Ibirapuera',
      '13h Agrada Gregos · Ibirapuera',
    ]);
    expect(pronta.querySelector('a.whatsapp')?.getAttribute('aria-label')).toBe('Mandar no WhatsApp: Domingo');
    await tocar('Salvar', pronta);
    expect(tela.querySelector('.aba[aria-pressed="true"]')?.textContent?.trim()).toBe('Minhas (1)');
    expect(tela.querySelector('.salva .nome-da-programacao')?.textContent).toBe('Domingo');
  });

  it('risca o que já passou numa salva', async () => {
    localStorage.setItem(CHAVE, JSON.stringify({ salvas: [{ id: 1, nome: 'Tudo', blocos: ['monobloco', 'baianasystem'] }] }));
    const { tela, tocar } = await abrir('', new Date(2026, 1, 16, 12, 0));
    await tocar('Minhas (1)');
    expect(Array.from(tela.querySelectorAll('.linha.passou .nome-do-bloco')).map((nome) => nome.textContent)).toEqual(['Monobloco']);
  });
});
