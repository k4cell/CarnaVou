import { Aparelho } from '../aparelho/aparelho';
import { avisoDoProblema } from './avisos';

describe('avisoDoProblema', () => {
  const aparelho = (mudancas: Partial<Aparelho> = {}): Aparelho => ({
    instalado: false,
    ehIphone: false,
    dentroDeOutroApp: false,
    ...mudancas,
  });

  it('no navegador de dentro de outro app, manda abrir no Safari ou no Chrome, e não fala dos ajustes do Safari', () => {
    const aviso = avisoDoProblema('negada', aparelho({ ehIphone: true, dentroDeOutroApp: true })) ?? '';
    expect(aviso).toContain('Abra o CarnaVou no Safari ou no Chrome');
    expect(aviso).not.toContain('Ajustes do Site');
  });

  it('no Safari do iPhone, mostra o caminho dos Ajustes do Site', () => {
    expect(avisoDoProblema('negada', aparelho({ ehIphone: true }))).toContain('Ajustes do Site');
  });

  it('sem problema, não diz nada', () => {
    expect(avisoDoProblema('ligada', aparelho())).toBeNull();
  });
});
