import { caminhoDoLink } from './caminho-do-link';

describe('caminhoDoLink', () => {
  it('abre a página do bloco, sem a barra do fim', () => {
    expect(caminhoDoLink('https://carnavou.app/local/ibirapuera/monobloco-31-01/')).toBe(
      '/local/ibirapuera/monobloco-31-01',
    );
    expect(caminhoDoLink('https://carnavou.app')).toBe('/');
  });

  it('leva os blocos de uma programação, que vêm depois do "#"', () => {
    expect(caminhoDoLink('https://carnavou.app/programacao/#b=a.b&n=Sexta')).toBe('/programacao#b=a.b&n=Sexta');
  });

  it('não abre link de outro site', () => {
    expect(caminhoDoLink('https://carnavou.app.outro.com/mapa')).toBeNull();
    expect(caminhoDoLink('http://carnavou.app/mapa')).toBeNull();
    expect(caminhoDoLink('qualquer coisa')).toBeNull();
  });
});
