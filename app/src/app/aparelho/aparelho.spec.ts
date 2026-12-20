import { ehNavegadorDeDentroDeApp } from './aparelho';

describe('ehNavegadorDeDentroDeApp', () => {
  const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';

  it('reconhece o navegador do Instagram, do TikTok e do Facebook, no iPhone e no Android', () => {
    expect(ehNavegadorDeDentroDeApp(`${IOS} Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_6; pt_BR)`, true)).toBe(true);
    expect(ehNavegadorDeDentroDeApp(`${IOS} Mobile/15E148 musical_ly_37.0.0 BytedanceWebview/d8a21c6`, true)).toBe(true);
    expect(ehNavegadorDeDentroDeApp(`${IOS} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]`, true)).toBe(true);
    const android = 'Mozilla/5.0 (Linux; Android 14; SM-A145M Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36';
    expect(ehNavegadorDeDentroDeApp(android, false)).toBe(true);
    expect(ehNavegadorDeDentroDeApp(`${android} Instagram 350.0`, false)).toBe(true);
  });

  it('no iPhone, um navegador embutido sem nome também conta (não diz "Safari/")', () => {
    expect(ehNavegadorDeDentroDeApp(`${IOS} Mobile/15E148`, true)).toBe(true);
  });

  it('não confunde o Safari, o Chrome e o Firefox do iPhone nem o Chrome do Android', () => {
    expect(ehNavegadorDeDentroDeApp(`${IOS} Version/18.6 Mobile/15E148 Safari/604.1`, true)).toBe(false);
    expect(ehNavegadorDeDentroDeApp(`${IOS} CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1`, true)).toBe(false);
    expect(ehNavegadorDeDentroDeApp(`${IOS} FxiOS/133.0 Mobile/15E148 Safari/605.1.15`, true)).toBe(false);
    const chrome = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
    expect(ehNavegadorDeDentroDeApp(chrome, false)).toBe(false);
  });
});
