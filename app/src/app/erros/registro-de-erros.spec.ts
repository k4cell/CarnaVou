import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { version } from '../../../package.json';
import { ENVIAR_RELATORIO, RegistroDeErros, RelatorioDeErro } from './registro-de-erros';

describe('RegistroDeErros', () => {
  function montar() {
    const enviados: RelatorioDeErro[] = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: ErrorHandler, useClass: RegistroDeErros },
        { provide: ENVIAR_RELATORIO, useValue: (relatorio: RelatorioDeErro) => enviados.push(relatorio) },
      ],
    });
    const registro = TestBed.inject(ErrorHandler);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    return { registro, enviados };
  }

  it('continua mostrando o erro no console e manda um relatório curto, com a versão do app', () => {
    const { registro, enviados } = montar();
    registro.handleError(new TypeError('x is undefined'));

    expect(console.error).toHaveBeenCalled();
    expect(enviados).toHaveLength(1);
    expect(enviados[0]).toMatchObject({ versao: version, mensagem: 'TypeError: x is undefined' });
    expect(enviados[0].pilha).toContain('registro-de-erros.spec');
    expect(enviados[0].pagina).toBe(window.location.pathname);
  });

  it('não leva o que vem depois do "?" no endereço nem nada além dos campos do relatório', () => {
    const { registro, enviados } = montar();
    registro.handleError(new Error('falhou'));
    expect(Object.keys(enviados[0]).sort()).toEqual(['mensagem', 'navegador', 'pagina', 'pilha', 'versao']);
    expect(enviados[0].pagina).not.toContain('?');
  });

  it('manda cada erro uma vez só, e no máximo cinco por visita', () => {
    const { registro, enviados } = montar();
    registro.handleError(new Error('o mesmo'));
    registro.handleError(new Error('o mesmo'));
    expect(enviados).toHaveLength(1);

    for (let i = 0; i < 10; i++) {
      registro.handleError(new Error(`erro ${i}`));
    }
    expect(enviados).toHaveLength(5);
  });

  it('corta mensagem e pilha compridas demais', () => {
    const { registro, enviados } = montar();
    const erro = new Error('a'.repeat(1000));
    erro.stack = 'b'.repeat(10_000);
    registro.handleError(erro);
    expect(enviados[0].mensagem.length).toBeLessThanOrEqual(301);
    expect(enviados[0].pilha.length).toBeLessThanOrEqual(2001);
  });

  it('ignora o que não é do app: extensões do navegador e o aviso do ResizeObserver', () => {
    const { registro, enviados } = montar();
    registro.handleError(new Error('ResizeObserver loop completed with undelivered notifications.'));
    const daExtensao = new Error('quebrou');
    daExtensao.stack = 'Error: quebrou\n    at chrome-extension://abc/conteudo.js:1:1';
    registro.handleError(daExtensao);
    expect(enviados).toHaveLength(0);
  });

  it('aceita o que não é um Error, como uma promessa rejeitada com um texto', () => {
    const { registro, enviados } = montar();
    registro.handleError('não deu');
    expect(enviados[0]).toMatchObject({ mensagem: 'não deu', pilha: '' });
  });

  it('nunca quebra o app, mesmo se mandar o relatório falhar', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ErrorHandler, useClass: RegistroDeErros },
        {
          provide: ENVIAR_RELATORIO,
          useValue: () => {
            throw new Error('sem rede');
          },
        },
      ],
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => TestBed.inject(ErrorHandler).handleError(new Error('x'))).not.toThrow();
  });

  it('no ng serve e nos testes, não manda nada', () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    TestBed.configureTestingModule({});
    const enviar = TestBed.inject(ENVIAR_RELATORIO);
    enviar({ versao: '', pagina: '', mensagem: '', pilha: '', navegador: '' });
    expect(beacon).not.toHaveBeenCalled();
  });
});
