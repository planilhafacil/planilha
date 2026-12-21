# Prévia do mini mapa como o CELULAR desenha (medido na foto do usuário em 21/12):
# - letra nossa (folha glyph_Exx de 256x256): a célula inteira de 16x16 aparece com 16 unidades, e a largura
#   que conta é até a última coluna com pixel (+1 unidade de espaço);
# - a linha tem 10 unidades de altura, e cada linha é desenhada por cima da anterior;
# - letra normal: ~6 unidades de largura, 8 de altura;
# - interface do celular deitado: ~3 pixels por unidade; o texto do mapa ainda vezes a escala (font_scale_factor).
# Uso como módulo: desenha_camadas(...); ou pela linha de comando (ver o fim do arquivo).
import json, sys, glob, os
from PIL import Image, ImageDraw, ImageFont

F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
COR = {'6': (255, 170, 0), 'f': (255, 255, 255), 'r': (255, 255, 255), 'c': (255, 85, 85), 'b': (85, 255, 255),
       'd': (255, 85, 255), 'e': (255, 255, 85), '7': (170, 170, 170), 'a': (85, 255, 85)}
ESTREITA = {'i': 2, '!': 2, ':': 2, '.': 2, ',': 2, "'": 2, 'l': 3, 't': 4, 'I': 4, ' ': 4, 'k': 5, 'f': 5}
GUI = 2.995  # pixels por unidade na foto do celular do usuário (1640x720)


def paginas(fontdir):
    return {int(os.path.basename(f)[6:8], 16): Image.open(f).convert('RGBA') for f in glob.glob(f'{fontdir}/glyph_E*.png')}


class Fonte:
    def __init__(self, fontdir):
        self.pags = paginas(fontdir)
        self.cache = {}

    def letra(self, o):
        if o not in self.cache:
            p = self.pags[o >> 8]; k = o & 0xFF
            cel = p.crop(((k % 16) * 16, (k // 16) * 16, (k % 16) * 16 + 16, (k // 16) * 16 + 16))
            a = cel.getchannel('A').load()
            larg = 0
            for x in range(16):
                if any(a[x, y] > 0 for y in range(16)): larg = x + 1
            self.cache[o] = (cel, larg)
        return self.cache[o]


def linhas_de(txt, chave):
    ls = txt.replace(chave, '', 1).split('\n')
    return ls


def partes(fonte, linha, u, tf):
    cor = (255, 255, 255); out = []; k = 0
    while k < len(linha):
        ch = linha[k]
        if ch == '§' and k + 1 < len(linha):
            cor = COR.get(linha[k + 1], cor); k += 2; continue
        o = ord(ch)
        if 0xE000 <= o < 0xF000:
            cel, larg = fonte.letra(o)
            out.append(('g', cel, (larg + 1) * u))
        else:
            out.append(('t', (ch, cor), ESTREITA.get(ch, 6) * u))
        k += 1
    return out


def desenha_texto(fonte, txt, chave, u):
    """Desenha um texto (como um rótulo centralizado). Devolve (imagem, largura em px)."""
    ls = linhas_de(txt, chave)
    tf = ImageFont.truetype(F, max(6, int(round(7.6 * u))))
    P = [partes(fonte, l, u, tf) for l in ls]
    larg = max(sum(q[2] for q in pp) for pp in P)
    W = int(larg + 16 * u + 4); H = int(len(ls) * 10 * u + 16 * u + 4)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    for i, pp in enumerate(P):
        y = i * 10 * u
        x = (larg - sum(q[2] for q in pp)) / 2
        for tipo, v, w in pp:
            if tipo == 'g':
                g = v.resize((max(1, round(16 * u)), max(1, round(16 * u))), Image.NEAREST)
                im.alpha_composite(g, (int(round(x)), int(round(y))))
            else:
                ch, cor = v
                dr.text((x, y - 0.5 * u), ch, fill=cor, font=tf)
            x += w
    return im, larg


def desenha_camadas(fonte, mapa, fundo, escala, desloca=2, gui=GUI):
    """Mapa (título) por cima do fundo (subtítulo), os dois centralizados no mesmo ponto; o fundo vai
    `desloca` unidades para a esquerda."""
    u = gui * escala
    a, la = desenha_texto(fonte, mapa, 'olimpomapa', u)
    if fundo is None:
        return a, la
    b, lb = desenha_texto(fonte, fundo, 'olimpofundo', u)
    W = max(a.size[0], b.size[0]) + 8; H = max(a.size[1], b.size[1])
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cx = W / 2
    im.alpha_composite(b, (int(round(cx - lb / 2 - desloca * u)), 0))
    im.alpha_composite(a, (int(round(cx - la / 2)), 0))
    return im, max(la, lb)


def tela_com_mapa(foto, mapa_img, larg, painel_larg_px=None):
    """Põe o mapa no canto de cima, à direita (como no jogo), em cima da foto."""
    t = foto.copy().convert('RGBA')
    W = t.size[0]
    pl = painel_larg_px if painel_larg_px else larg
    cx = W - 2 * GUI - pl / 2
    t.alpha_composite(mapa_img, (int(round(cx - mapa_img.size[0] / 2)), int(round(2 * GUI))))
    return t


if __name__ == '__main__':
    fontdir, cenas_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
    escala = float(sys.argv[4]) if len(sys.argv) > 4 else 0.45
    fonte = Fonte(fontdir)
    cenas = json.load(open(cenas_json))
    imgs = []
    for k in ('superficie', 'caverna', 'nether'):
        c = cenas[k]
        m, f = (c['mapa'], c['fundo']) if isinstance(c, dict) else (c, None)
        imgs.append(desenha_camadas(fonte, m, f, 2.6 / GUI)[0])
    W = sum(i.size[0] for i in imgs) + 40 * 4; H = max(i.size[1] for i in imgs) + 40
    img = Image.new('RGB', (W, H), (38, 52, 78))
    x = 40
    for i in imgs:
        img.paste(i, (x, 20), i); x += i.size[0] + 40
    img.save(out)
    print(out, img.size)
