"""Gera os ícones e a tela de abertura dos apps Android e iOS a partir da logo.

Uso, na raiz do projeto: python scripts/app/gerar-icones.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parents[2]
NOITE = (0x13, 0x0A, 0x29)
RES = RAIZ / 'app/android/app/src/main/res'
IOS = RAIZ / 'app/ios/App/App/Assets.xcassets'

emblema = Image.open(RAIZ / 'design/logo/logo-emblema.png').convert('RGBA')
# As bordas da imagem têm um resto quase transparente: corta no desenho.
emblema = emblema.crop(emblema.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())


def com_emblema(lado, parte, fundo):
    """Um quadrado com o emblema no meio, com a altura `parte` do lado."""
    tela = Image.new('RGBA', (lado, lado), fundo)
    altura = round(lado * parte)
    largura = round(altura * emblema.width / emblema.height)
    desenho = emblema.resize((largura, altura), Image.LANCZOS)
    tela.alpha_composite(desenho, ((lado - largura) // 2, (lado - altura) // 2))
    return tela


for densidade, escala in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    pasta = RES / f'mipmap-{densidade}'
    lado = round(48 * escala)
    quadrado = com_emblema(lado, 0.72, NOITE + (255,))
    quadrado.convert('RGB').save(pasta / 'ic_launcher.png', optimize=True)
    mascara = Image.new('L', (lado * 4, lado * 4), 0)
    ImageDraw.Draw(mascara).ellipse((0, 0, lado * 4 - 1, lado * 4 - 1), fill=255)
    redondo = com_emblema(lado, 0.62, NOITE + (255,))
    redondo.putalpha(mascara.resize((lado, lado), Image.LANCZOS))
    redondo.save(pasta / 'ic_launcher_round.png', optimize=True)
    # O celular corta a borda do ícone: o desenho cabe no miolo de 66 dos 108.
    com_emblema(round(108 * escala), 0.46, (0, 0, 0, 0)).save(pasta / 'ic_launcher_foreground.png', optimize=True)

# A App Store não aceita ícone com transparência.
com_emblema(1024, 0.72, NOITE + (255,)).convert('RGB').save(IOS / 'AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
com_emblema(2732, 0.12, NOITE + (255,)).convert('RGB').save(IOS / 'Splash.imageset/splash.png', optimize=True)
print('Ícones prontos.')
