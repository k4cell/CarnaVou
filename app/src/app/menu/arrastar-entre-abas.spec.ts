import { ABAS_DO_MENU } from '../voltar/trilha';
import { abaDoLado, arrastoEDeOutraCoisa, eArrastoDeLado, ladoDoArrasto } from './arrastar-entre-abas';

describe('arrastar entre as abas', () => {
  const de = (x: number, y = 300, quando = 0) => ({ x, y, quando });

  it('o dedo para a esquerda vai para a aba da direita, e para a direita, para a da esquerda', () => {
    expect(ladoDoArrasto(de(300), de(150, 310, 200), 400)).toBe(1);
    expect(ladoDoArrasto(de(100), de(260, 290, 200), 400)).toBe(-1);
  });

  it('não troca num arrasto curto, mais de pé que de lado, demorado (sem levar a tela longe) ou que começa na borda', () => {
    expect(ladoDoArrasto(de(300), de(250, 300, 100), 400)).toBe(0);
    expect(ladoDoArrasto(de(300), de(180, 400, 200), 400)).toBe(0);
    expect(ladoDoArrasto(de(300), de(200, 300, 1500), 400)).toBe(0);
    expect(ladoDoArrasto(de(10), de(200, 300, 200), 400)).toBe(0);
    expect(ladoDoArrasto(de(390), de(200, 300, 200), 400)).toBe(0);
  });

  it('devagar, troca quando a pessoa leva a tela até 40% da largura', () => {
    expect(ladoDoArrasto(de(300), de(140, 310, 1500), 400)).toBe(1);
    expect(ladoDoArrasto(de(100), de(270, 300, 2000), 400)).toBe(-1);
  });

  it('a tela começa a acompanhar o dedo depois de 10 px para o lado, se ele vai mais de lado que de pé', () => {
    expect(eArrastoDeLado(de(300), de(292, 300))).toBe(false);
    expect(eArrastoDeLado(de(300), de(285, 304))).toBe(true);
    expect(eArrastoDeLado(de(300), de(280, 320))).toBe(false);
  });

  it('acha a aba vizinha e para nas pontas do menu', () => {
    expect(abaDoLado(ABAS_DO_MENU, '/', 1)).toBe('/descobrir');
    expect(abaDoLado(ABAS_DO_MENU, '/programacao', -1)).toBe('/descobrir');
    expect(abaDoLado(ABAS_DO_MENU, '/after', 1)).toBe('/mapa');
    expect(abaDoLado(ABAS_DO_MENU, '/', -1)).toBeNull();
    expect(abaDoLado(ABAS_DO_MENU, '/mapa', 1)).toBeNull();
    expect(abaDoLado(ABAS_DO_MENU, '/local/ibirapuera', 1)).toBeNull();
  });

  it('deixa o arrasto para o campo de texto, a folha aberta e o mapa', () => {
    document.body.innerHTML = '<input id="a"><div role="dialog"><p id="b"></p></div><app-mapa-base><i id="c"></i></app-mapa-base><p id="d"></p>';
    for (const id of ['a', 'b', 'c']) {
      expect(arrastoEDeOutraCoisa(document.getElementById(id)), id).toBe(true);
    }
    expect(arrastoEDeOutraCoisa(document.getElementById('d'))).toBe(false);
    expect(arrastoEDeOutraCoisa(null)).toBe(false);
    document.body.innerHTML = '';
  });
});
