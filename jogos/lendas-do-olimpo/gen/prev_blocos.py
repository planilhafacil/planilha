# Prévia das texturas gregas: cubo em 3D (isométrico) + a textura repetida 2x2 (para ver a emenda).
import sys, os
from PIL import Image, ImageDraw, ImageFont

d = sys.argv[1]; out = sys.argv[2]
nomes = sys.argv[3].split(',')
legendas = dict(x.split('=') for x in sys.argv[4].split(';')) if len(sys.argv) > 4 else {}
VERDE = (121, 192, 90)


def carrega(n):
    p = f'{d}/{n}.png'
    if not os.path.exists(p): p = f'{d}/{n}.tga'
    return Image.open(p).convert('RGBA')


def tinge(im, cor):
    px = im.load(); o = Image.new('RGBA', im.size); po = o.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = px[x, y]
            po[x, y] = (r * cor[0] // 255, g * cor[1] // 255, b * cor[2] // 255, 255)
    return o


def lado_grama(im):
    px = im.load(); o = Image.new('RGBA', im.size); po = o.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = px[x, y]
            po[x, y] = (r * VERDE[0] // 255, g * VERDE[1] // 255, b * VERDE[2] // 255, 255) if a > 128 else (r, g, b, 255)
    return o


def faces(n):
    if n == 'grass':
        return tinge(carrega('grass_top'), VERDE), lado_grama(carrega('grass_side'))
    if n.startswith('log_'):
        return carrega(n + '_top'), carrega(n)
    if n == 'quartz_block_chiseled':
        return carrega('quartz_block_chiseled_top'), carrega(n)
    if n in ('quartz_block_side',):
        return carrega('quartz_block_top'), carrega(n)
    if n.startswith('sandstone_') and n not in ('sandstone_top', 'sandstone_bottom'):
        return carrega('sandstone_top'), carrega(n)
    if n == 'stone_slab_side':
        return carrega('stone_slab_top'), carrega(n)
    if n == 'quartz_block_lines':
        return carrega('quartz_block_lines_top'), carrega('quartz_block_lines')
    if n == 'bookshelf':
        return carrega('planks_oak'), carrega('bookshelf')
    t = carrega(n); return t, t


def cubo(n, S=150):
    topo, lado = faces(n)
    T = topo.size[0]
    W = int(S * 1.75); H = int(S * 2.0)
    can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cx = W // 2; h = S / 2
    def face(tex, p0, pu, pv, luz):
        # mapeia a textura num paralelogramo p0 + u*pu + v*pv
        tex = tex.resize((T * 8, T * 8), Image.NEAREST)
        if luz != 1:
            r = Image.new('RGBA', tex.size, (0, 0, 0, 0))
            tex = Image.blend(tex, Image.new('RGBA', tex.size, (0, 0, 0, tex.getpixel((0, 0))[3])), 0) if False else tex
            px = tex.load()
            for yy in range(tex.size[1]):
                for xx in range(tex.size[0]):
                    a = px[xx, yy]
                    px[xx, yy] = (int(a[0] * luz), int(a[1] * luz), int(a[2] * luz), a[3])
        ts = tex.size[0]
        # matriz inversa: destino (X,Y) -> origem (u,v)
        a, b = pu[0] / ts, pv[0] / ts
        c, e = pu[1] / ts, pv[1] / ts
        det = a * e - b * c
        ia, ib, ic, ie = e / det, -b / det, -c / det, a / det
        coef = (ia, ib, -(ia * p0[0] + ib * p0[1]), ic, ie, -(ic * p0[0] + ie * p0[1]))
        img = tex.transform((W, H), Image.AFFINE, coef, Image.NEAREST)
        msk = Image.new('L', (W, H), 0)
        ImageDraw.Draw(msk).polygon([p0, (p0[0] + pu[0], p0[1] + pu[1]), (p0[0] + pu[0] + pv[0], p0[1] + pu[1] + pv[1]), (p0[0] + pv[0], p0[1] + pv[1])], fill=255)
        alpha = Image.composite(img, Image.new('RGBA', (W, H), (0, 0, 0, 0)), msk)
        can.alpha_composite(alpha)
    dx = S * 0.866
    top = (cx, int(H * 0.08))
    face(topo, top, (dx, h), (-dx, h), 1.0)
    esq = (cx - dx, top[1] + h)
    face(lado, esq, (dx, h), (0, S), 0.8)
    face(lado, (cx, top[1] + 2 * h), (dx, -h), (0, S), 0.62)
    return can


def mosaico(n, S=150):
    _, lado = faces(n)
    T = lado.size[0]
    m = Image.new('RGBA', (T * 2, T * 2), (40, 40, 40, 255))
    for i in range(2):
        for j in range(2):
            m.alpha_composite(lado, (i * T, j * T))
    return m.resize((S, S), Image.NEAREST)


S = 130
col = 6
cw, ch = 330, 230
linhas = (len(nomes) + 2) // 3
img = Image.new('RGB', (cw * 3, ch * linhas + 60), (38, 52, 78))
dr = ImageDraw.Draw(img)
try:
    F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
    G = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception:
    F = G = ImageFont.load_default()
dr.text((20, 14), sys.argv[5] if len(sys.argv) > 5 else 'Blocos gregos', fill=(245, 215, 120), font=G)
for k, n in enumerate(nomes):
    x0 = (k % 3) * cw; y0 = 60 + (k // 3) * ch
    c = cubo(n, 110)
    img.paste(c, (x0 + 4, y0 + 4), c)
    m = mosaico(n, 140)
    img.paste(m, (x0 + 180, y0 + 30), m)
    dr.rectangle((x0 + 179, y0 + 29, x0 + 320, y0 + 170), outline=(20, 25, 35))
    dr.text((x0 + 14, y0 + 196), legendas.get(n, n), fill=(235, 235, 235), font=F)
img.save(out)
print(out, img.size)
