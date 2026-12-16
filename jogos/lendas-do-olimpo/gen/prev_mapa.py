# Prévia do mini mapa: desenha o texto do mapa com as nossas letras, como o jogo faria
# (letra de 8 unidades + 1 de espaço; linha de 10 unidades), na tela de um celular deitado.
import json, sys
from PIL import Image, ImageDraw, ImageFont

fontdir, cenas_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
CHAVE = 'olimpomapa'
pags = {k: Image.open(f'{fontdir}/glyph_{k:02X}.png').convert('RGBA') for k in (0xE2, 0xE3, 0xE4, 0xE5)}
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
COR = {'6': (255, 170, 0), 'f': (255, 255, 255), 'r': (255, 255, 255)}


def desenha(txt, u):
    """u = pixels por unidade da tela já com a escala do texto."""
    linhas = txt.replace(CHAVE, '', 1).split('\n')
    av, lh = 9 * u, 10 * u
    W = int(17 * av + 2); H = int(len(linhas) * lh + 2)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    f = ImageFont.truetype(F, max(8, int(8 * u)))
    for i, l in enumerate(linhas):
        y = i * lh
        cods = [c for c in l if 0xE200 <= ord(c) < 0xE600]
        if cods:
            x0 = (W - len(cods) * av) / 2
            for j, c in enumerate(cods):
                o = ord(c); p = pags[o >> 8]; k = o & 0xFF
                g = p.crop(((k % 16) * 16, (k // 16) * 16, (k % 16) * 16 + 16, (k // 16) * 16 + 16)).resize((max(1, round(8 * u)), max(1, round(8 * u))), Image.NEAREST)
                im.alpha_composite(g, (int(x0 + j * av), int(y)))
        else:
            cor = (255, 255, 255); limpo = ''
            k = 0
            while k < len(l):
                if l[k] == '§' and k + 1 < len(l):
                    cor = COR.get(l[k + 1], cor); k += 2; continue
                limpo += l[k]; k += 1
            w = dr.textlength(limpo, font=f)
            dr.text(((W - w) / 2 + 1, y + 1), limpo, fill=(40, 40, 40), font=f)
            dr.text(((W - w) / 2, y), limpo, fill=cor, font=f)
    return im


cenas = json.load(open(cenas_json))
# 1) tela do celular (1600x720, interface com 3 pixels por unidade, texto do mapa em 0,35)
tela = Image.new('RGBA', (1600, 720))
d = ImageDraw.Draw(tela)
for y in range(720):
    t = y / 720
    d.line([(0, y), (1600, y)], fill=(int(120 + 60 * t), int(170 + 40 * t), int(235 - 20 * t)) if y < 400 else (int(90 - 20 * t), int(150 - 30 * t), int(60 - 20 * t)))
for x in range(9):  # barra de itens
    d.rectangle((530 + x * 60, 650, 588 + x * 60, 708), outline=(30, 30, 30), width=4, fill=(120, 120, 120, 200))
m = desenha(cenas['superficie'], 3 * 0.35)
tela.alpha_composite(m, (1600 - m.size[0] - 6, 2 * 3))
f = ImageFont.truetype(F, 26)
d.text((30, 30), 'Na tela do celular (tamanho de verdade, mais ou menos)', fill=(255, 255, 255), font=f)
# 2) as 3 cenas ampliadas
grande = [desenha(cenas[k], 3.2) for k in ('superficie', 'caverna', 'nether')]
W = 1600; H = 720 + 70 + max(g.size[1] for g in grande) + 70
img = Image.new('RGB', (W, H), (38, 52, 78))
img.paste(tela.convert('RGB'), (0, 0))
dr = ImageDraw.Draw(img)
G = ImageFont.truetype(F, 30)
nomes = ['Na superfície', 'Em caverna', 'No Nether']
for i, g in enumerate(grande):
    x0 = 40 + i * 520 + (480 - g.size[0]) // 2
    dr.text((40 + i * 520, 735), nomes[i], fill=(245, 215, 120), font=G)
    img.paste(g, (x0, 790), g)
img.save(out)
print(out, img.size)
