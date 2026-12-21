# Blocos novos das vilas gregas: telha, toldo, estátuas, vaso, estandarte... Modelos e texturas desenhados por código.
# Frente = norte (-Z), chão em y = 0, bloco de -8 a 8. Estátuas altas são fatiadas em blocos empilhados.
import copy, math, os, random
from PIL import Image
from geo import Model, hexc, mul

FV_BLOCO = '1.21.90'
CARD = 'minecraft:cardinal_direction'
MARMORE = '#ece8e0'; OURO = '#e8bc3e'; BRONZE = '#b5813f'; COURO = '#8a5a30'; PALHA = '#d2ad48'; MADEIRA = '#7a5530'; MADEIRA2 = '#5a3c22'; BARRO = '#b8623a'; PRETO = '#2a1a14'
CARMIM = '#a3262a'; CREME = '#efe4c8'
LAS = ['#a82422', '#3054a8', '#eeb834', '#5eaad6', '#7a3e96', '#5c8c3a', '#eeece4']   # mesma ordem de converte.mjs


def M(nome, w=64, escala=2): return Model('geometry.olimpo.bloco_' + nome, w, escala)
def osso(m, nome='bloco'): return m.bone(nome, [0, 0, 0])


def _pinta_face(m, img, cubo, face, f):
    """repinta uma face inteira com f(i, j, largura, altura) → cor RGBA (None = furo)"""
    x, y, w, h = m.pack()[(id(cubo), face)]; E = m.escala; px = img.load()
    for j in range(h * E):
        for i in range(w * E):
            c = f(i, j, w * E, h * E); px[x * E + i, y * E + j] = c if c else (0, 0, 0, 0)


def telha_img(n=32):
    """4 canais de telha por bloco, com a ponta redonda por cima da de baixo"""
    r = random.Random(5); tom = [[r.uniform(.86, 1.1) for _ in range(2)] for _ in range(4)]
    def f(x, y):
        c = x * 4 // n; u = (x * 4 % n + 2) / n; k = math.sin(math.pi * min(.98, u)); fila = y * 2 // n; v = (y * 2 % n) / n
        t = tom[c][fila] * (.55 + .55 * k) * (1.08 - .22 * v if v < .9 else .62) * (.62 if x * 4 % n < 4 else 1) * (1 + .05 * (r.random() - .5))
        b = (196, 88, 52) if (c + fila) % 3 else (182, 76, 46); return tuple(max(0, min(255, int(q * t))) for q in b) + (255,)
    return [[f(x, y) for x in range(n)] for y in range(n)]


# ------------------------------------------------------------------ modelos (devolvem (geo, imagem))
def telha(m_):
    m = M('telha_%d' % m_); b = osso(m); y = 8 if m_ else 0
    base = b.add([-8, y, -8], [16, 8, 16], '#b4553a', 'flat', liso=True)
    r = [b.add([-5.8 + i * 8, y + 8, -8], [3.6, 1.6, 16], '#b4553a', 'flat', liso=True, seed=i) for i in range(2)]
    if m_ == 2: b.add([-8, 0, -8], [16, 8, 16], MARMORE, 'flat', liso=True)
    g, img = m.build(); T = telha_img()
    _pinta_face(m, img, base, 'up', lambda i, j, w, h: T[j % 32][i % 32])
    _pinta_face(m, img, base, 'down', lambda i, j, w, h: mul(hexc('#6b4a2c'), .8 + .2 * ((j // 8) % 2) - (.2 if j % 8 == 0 else 0) + ((i * 7 + j * 3) % 5) * .015))
    for c in r:
        _pinta_face(m, img, c, 'up', lambda i, j, w, h: mul(T[(j + 6) % 32][3 + i % 4], 1.12))
        for f in ('north', 'south'): _pinta_face(m, img, c, f, lambda i, j, w, h: hexc('#8a3c22'))
    for f in ('north', 'south'):   # pontas redondas das telhas na beirada
        _pinta_face(m, img, base, f, lambda i, j, w, h: mul(hexc('#b4553a' if ((i % 8) - 3.5) ** 2 + (j % 16 - 6) ** 2 < 14 else '#7d3a24'), 1.06 - .3 * j / h))
    return g, img


def toldo(plano):
    m = M('toldo_plano' if plano else 'toldo'); b = osso(m)
    if plano: b.add([-8, 0, -8], [16, .6, 16], '#ffffff', 'cloth')
    else:
        a = math.degrees(math.atan(.5)); L = math.hypot(16, 8)
        b.add([-8, 11.7, -L / 2], [16, .6, L], '#ffffff', 'cloth', rotation=[a, 0, 0], pivot=[0, 12, 0])   # sobe da frente (norte) para trás
        b.add([-8, 4.2, -8.3], [16, 4, .5], '#ffffff', 'cloth', seed=3)                                       # aba da frente
    return m


def toldo_tinta(img, cor):
    c = hexc(cor); o = img.copy(); px = o.load()
    for y in range(o.size[1]):
        for x in range(o.size[0]):
            r, g, bb, a = px[x, y]
            if a: k = r / 255 * 1.05; px[x, y] = (min(255, int(c[0] * k)), min(255, int(c[1] * k)), min(255, int(c[2] * k)), a)
    return o


def vaso_grego():
    """ânfora de figuras negras: barro laranja, faixas pretas, friso de guerreiros e duas alças"""
    m = M('vaso_grego'); b = osso(m); fr = {'all': [(1, 1, 1, 2, PRETO), (4, 0, 1, 3, PRETO), (3, 1, 3, 1, PRETO), (7, 1, 1, 2, PRETO), (9, 0, 1, 3, PRETO), (8, 1, 3, 1, PRETO)]}
    for y, h, r, cor, d in ((0, 1.2, 2.2, PRETO, None), (1.2, 1.4, 1.5, BARRO, None), (2.6, 1.6, 3, PRETO, None), (4.2, 1.8, 4.6, BARRO, {'all': [(i, 1, 1, 1, PRETO) for i in range(0, 10, 2)]}), (6, 4, 5.4, BARRO, fr), (10, 1.4, 4.8, PRETO, None), (11.4, 1.2, 3.4, BARRO, None), (12.6, 2, 1.9, PRETO, None), (14.6, 1.2, 2.8, PRETO, None)):
        b.add([-r, y, -r * .72], [2 * r, h, 2 * r * .72], cor, 'flat', decor=d); b.add([-r * .72, y, -r], [2 * r * .72, h, 2 * r], cor, 'flat', decor=d, seed=1)
    for s in (-1, 1): b.add([s * 3.6 - .5, 12.8, -.6], [1, 1, 1.2], PRETO, 'flat'); b.add([s * 4.6 - .5, 10.6, -.6], [1, 3.1, 1.2], PRETO, 'flat'); b.add([s * 2.6 - .7, 13.4, -.6], [1.6, .9, 1.2], PRETO, 'flat')
    return m


def _cesto(b):
    b.add([-7, 0, -7], [14, 1, 14], PALHA, 'cloth')
    for s in (-1, 1): b.add([-7, 1, s * 6.5 - .5], [14, 4, 1], PALHA, 'cloth', decor={'all': [(i, (i // 2) % 2, 1, 3, '#a98436') for i in range(0, 14, 2)]}); b.add([s * 6.5 - .5, 1, -6], [1, 4, 12], PALHA, 'cloth', decor={'all': [(i, (i // 2) % 2, 1, 3, '#a98436') for i in range(0, 12, 2)]})
def cesto_fruta():
    m = M('cesto_fruta'); b = osso(m); _cesto(b); r = random.Random(3); C = ['#c8372c', '#d99a2e', '#7a9e3a', '#c8372c', '#6d3a8a', '#e0b23a']
    for i in range(16):
        x, z = -5.4 + (i % 4) * 2.8, -5.4 + (i // 4) * 2.8; h = 2.6 + 1.8 * (1 if i in (5, 6, 9, 10) else 0) + r.random() * .5
        b.add([x, h, z], [2.6, 2.6, 2.6], C[(i * 5 + i // 4) % 6], 'flat', seed=i, decor={'up': [(1, 1, 1, 1, '#4a6a2a')]})
    return m
def cesto_peixe():
    m = M('cesto_peixe'); b = osso(m); _cesto(b)
    for i, (x, y, z, c) in enumerate(((-5.6, 3, -5.5, '#8fb0c4'), (-1.6, 3, -4.6, '#c98a72'), (2.4, 3, -5.4, '#8fb0c4'), (-3.6, 4.6, -4.4, '#7f9fb4'), (.6, 4.6, -5.2, '#9fbccc'))):
        b.add([x, y, z], [3, 1.8, 8.6], c, 'scales', seed=i, decor={'up': [(0, 1, 1, 1, '#14181c'), (2, 1, 1, 1, '#14181c')], 'north': [(1, 1, 1, 1, '#6a3a34')]}); b.add([x + .3, y + .3, z + 8.6], [2.4, 1.2, 1.8], '#5f7f94', 'scales', seed=i)
    return m
def corda():
    m = M('corda'); b = osso(m); C = '#b89560'
    for y, r in ((0, 6), (1.8, 5.8), (3.6, 5.2)):
        for i in range(8):
            a = math.radians(i * 45); b.add([math.sin(a) * r - 2.4, y, math.cos(a) * r - 1], [4.8, 1.9, 2], C, 'cloth', rotation=[0, i * 45, 0], pivot=[math.sin(a) * r, y, math.cos(a) * r], seed=i, decor={'all': [(k, 0, 1, 2, '#94713f') for k in range(0, 5, 2)]})
    b.add([5, 0, 3], [2, 1.6, 5], C, 'cloth', rotation=[0, 24, 0]); return m
def floreira():
    """jardineira presa na parede de trás, embaixo da janela"""
    m = M('floreira'); b = osso(m); b.add([-7, 8.6, 3], [14, 4, 5], MADEIRA2, 'wood', decor={'north': [(0, 0, 14, 1, MADEIRA)]}); b.add([-6.4, 12, 3.6], [12.8, .7, 3.8], '#3f2a1c', 'flat')
    r = random.Random(8)
    for i in range(12):
        x, z = -6.4 + (i % 6) * 2.2, 3.4 + (i // 6) * 2; h = 1.6 + r.random() * 1.4; b.add([x, 12.4, z], [1.8, h, 1.6], '#5f8a3a', 'fur', seed=i)
        if i % 3 != 1: b.add([x + .1, 12.4 + h, z], [1.6, 1.2, 1.5], ['#c8372c', '#efe8e0', '#d9608a', '#e0b23a'][i % 4], 'flat', seed=i)
    for x in (-5, 1.5, 5): b.add([x, 9.4, 2.6], [1.2, 3.6, .7], '#5f8a3a', 'fur')
    return m
def ponta_dourada():
    m = M('ponta_dourada', 32); b = osso(m); b.add([-3, 0, -3], [6, 2, 6], OURO, 'metal'); b.add([-2, 2, -2], [4, 1.6, 4], OURO, 'metal'); b.add([-1.4, 3.6, -1.2], [2.8, 6, 2.4], OURO, 'metal')
    for s in (-1, 1): b.add([s * 3 - 1.5, 4, -.8], [3, 1.6, 1.6], OURO, 'metal'); b.add([s * 4.6 - .7, 4.8, -.8], [1.4, 3.4, 1.6], OURO, 'metal'); b.add([s * 2 - .8, 7.4, -.8], [1.6, 2.4, 1.6], OURO, 'metal')
    b.add([-.9, 9.6, -.8], [1.8, 2.4, 1.6], OURO, 'metal'); return m
def painel_azul():
    m = M('painel_azul'); b = osso(m); c = b.add([-8, 0, -8], [16, 16, 16], '#2a548e', 'flat', liso=True); g, img = m.build(); az, br, ou = hexc('#2a548e'), hexc('#c4603a'), hexc('#e0b23c')
    def f(x, y, w, h):
        n = 1 + .06 * (((x * 13 + y * 7) % 9) / 9 - .5)
        if y < 3 or y > 28: return mul(ou, n * (.8 if x % 8 < 2 else 1))
        k, q = x % 16, y - 6; homem = math.hypot(k - 8, q - 3) < 2.4 or (abs(k - 8) < 2 and 4 < q < 13) or (13 <= q < 21 and (abs(k - 8 - (q - 12) * .3) < 1.2 or abs(k - 8 + (q - 12) * .3) < 1.2)) or (k == 12 and -1 < q < 21) or (6 < q < 12 and abs(k - 4.5) < 1.6)
        return mul(br if homem else az, n)
    for q in ('north', 'south', 'east', 'west'): _pinta_face(m, img, c, q, f)
    for q in ('up', 'down'): _pinta_face(m, img, c, q, lambda i, j, w, h: mul(hexc(MARMORE), .96 + ((i * 5 + j * 3) % 7) * .01))
    return g, img


def _pano(nome, z, x0, y0, w, h, f, grosso=.4, escala=2):
    m = M(nome, 64, escala); b = osso(m); c = b.add([x0, y0, z], [w, h, grosso], '#ffffff', 'flat', liso=True); return m, b, c
def escudo_parede():
    m = M('escudo_parede'); b = osso(m)
    for h, w in ((4, 22), (10, 20), (16, 16), (20, 11)): b.add([-w / 2, 8 - h / 2, 6.4], [w, h, 1.4], BRONZE, 'metal')
    c = b.add([-8, 0, 5.9], [16, 16, .6], CARMIM, 'flat', liso=True); g, img = m.build(); W, V = hexc('#ece2ce'), hexc('#9a2024')
    def f(x, y, w, h):
        r = math.hypot(x - 15.5, y - 15.5); a = abs(abs(x - 15.5) - (y - 6) * .5)
        if r > 15.8: return None
        return mul(W, 1 - .12 * r / 16) if 6 < y < 25 and a < 2 else mul(V, 1.12 - .3 * r / 16)
    _pinta_face(m, img, c, 'north', f)
    for q in ('south', 'east', 'west', 'up', 'down'): _pinta_face(m, img, c, q, lambda i, j, w, h: None)
    return g, img
def estandarte():
    """bandeira vermelha com o Lambda, presa na parede (desce mais de um bloco)"""
    m = M('estandarte'); b = osso(m); b.add([-14, 13, 5.4], [28, 1.4, 1.4], MADEIRA, 'wood'); [b.add([x, 12.6, 5], [2, 2.2, 2.2], OURO, 'metal') for x in (-15, 13)]
    c = b.add([-12, -14, 6.4], [24, 27.4, .5], CARMIM, 'flat', liso=True); g, img = m.build(); O, V, C = hexc(OURO), hexc('#9e1a1c'), hexc('#f0e2be')
    def f(x, y, w, h):
        if y > h - 10 and abs(x - w / 2) < (y - (h - 10)) * 2.2: return None                          # ponta de andorinha
        if x < 2 or x >= w - 2 or y < 2: return mul(O, 1)
        a = abs(abs(x - w / 2 + .5) - (y - 10) * .42)
        return mul(C, 1) if 10 < y < 36 and a < 2.4 else mul(V, .9 + .12 * math.sin(x * .55) + .02 * ((x + y) % 2))
    _pinta_face(m, img, c, 'north', f); _pinta_face(m, img, c, 'south', lambda i, j, w, h: f(w - 1 - i, j, w, h)); 
    for q in ('east', 'west', 'up', 'down'): _pinta_face(m, img, c, q, lambda i, j, w, h: None)
    return g, img
def boneco_treino():
    m = M('boneco_treino'); b = osso(m); b.add([-1, 0, -1], [2, 26, 2], MADEIRA, 'wood'); b.add([-9, 17, -1], [18, 2, 2], MADEIRA, 'wood'); b.add([-4, 0, -.8], [8, 1.6, 1.6], MADEIRA2, 'wood'); b.add([-.8, 0, -4], [1.6, 1.6, 8], MADEIRA2, 'wood')
    b.add([-4, 9, -3], [8, 11, 6], PALHA, 'fur', decor={'all': [(0, 3, 8, 1, '#7a5530'), (0, 8, 8, 1, '#7a5530')], 'north': [(2, 4, 1, 1, '#5a3a1e'), (5, 6, 1, 1, '#5a3a1e')]}); b.add([-3, 21, -3], [6, 6, 6], PALHA, 'fur')
    b.add([-3.4, 24.6, -3.4], [6.8, 3.4, 6.8], BRONZE, 'metal'); b.add([-.6, 28, -3], [1.2, 1.8, 6.6], CARMIM, 'fur'); b.add([-9.4, 11, -4], [1, 8, 8], BRONZE, 'metal') if False else b.add([5, 11, -4.2], [8, 8, 1.2], MADEIRA2, 'wood', decor={'north': [(1, 1, 6, 6, CARMIM), (3, 3, 2, 2, OURO)]}); return m
def cabide_lancas():
    m = M('cabide_lancas'); b = osso(m)
    for x in (-7, 5): b.add([x, 0, 3], [2, 14, 2], MADEIRA2, 'wood'); b.add([x, 0, 0], [2, 1.6, 8], MADEIRA2, 'wood')
    for y in (4, 11): b.add([-7, y, 2.4], [14, 1.6, 1.4], MADEIRA, 'wood')
    for x in (-4, 0, 4): b.add([x - .4, .6, 1.4], [.9, 24, .9], '#8f6a3e', 'wood'); b.add([x - .9, 24.4, 1.5], [1.9, 1, .8], OURO, 'metal'); b.add([x - .8, 25.4, 1.6], [1.7, 2.6, .6], '#c4c9d0', 'metal'); b.add([x - .3, 28, 1.6], [.7, 1.4, .6], '#dfe3e8', 'metal')
    return m
def rede_varal():
    m = M('rede_varal'); b = osso(m); b.add([-8, 15, -.4], [16, .8, .8], '#8f6a3e', 'wood'); c = b.add([-8, 0, 0], [16, 15.4, .1], '#c4a878', 'flat', liso=True); g, img = m.build(); K = hexc('#c4a878')
    f = lambda x, y, w, h: mul(K, .85 + .2 * ((x * 3 + y) % 4) / 4) if (x + y) % 8 < 2 or (x - y + 160) % 8 < 2 else None
    for q in ('north', 'south'): _pinta_face(m, img, c, q, f)
    for q in ('east', 'west', 'up', 'down'): _pinta_face(m, img, c, q, lambda i, j, w, h: None)
    return g, img
def _folhas(uva, seed):
    r = random.Random(seed); n = [[r.random() for _ in range(17)] for _ in range(17)]
    def f(x, y, w, h):
        k = n[(y // 3) % 17][(x // 3) % 17]; q = n[(y * 5 + x) % 17][(x * 3 + y) % 17]
        if uva:
            for cx, cy in ((9, 12), (23, 15), (16, 5)):
                if y < h:
                    d = math.hypot(x - cx, (y - cy) * .75)
                    if d < 5: return mul(hexc('#6a2f86'), .7 + .5 * (((x // 2 + y // 2) % 2) * .6 + q * .5))
        return None if k < .2 else mul(hexc('#5f9234'), .6 + k * .5 + q * .18)
    return f
def parreira(uva):
    m = M('parreira_uva' if uva else 'parreira'); b = osso(m); b.add([-8, 13.4, -.4], [16, .7, .8], MADEIRA2, 'wood'); L = [b.add([-8, 0, z], [16, 15, .1], '#5f9234', 'flat', liso=True, seed=i) for i, z in enumerate((-3, 0, 3))]; t = b.add([-8, 14.6, -4], [16, .1, 8], '#5f9234', 'flat', liso=True)
    g, img = m.build()
    for i, c in enumerate(L):
        F = _folhas(uva, 30 + i)
        for q in ('north', 'south'): _pinta_face(m, img, c, q, F)
        for q in ('east', 'west', 'up', 'down'): _pinta_face(m, img, c, q, lambda i, j, w, h: None)
    F = _folhas(False, 40); [_pinta_face(m, img, t, q, F if q in ('up', 'down') else (lambda i, j, w, h: None)) for q in ('up', 'down', 'north', 'south', 'east', 'west')]
    return g, img
def parreira_teto():
    m = M('parreira_teto'); b = osso(m); c1 = b.add([-8, 5, -8], [16, .1, 16], '#5f9234', 'flat', liso=True); c2 = b.add([-8, 2.5, -8], [16, .1, 16], '#5f9234', 'flat', liso=True, seed=2)
    for x in (-5.4, 2.6): b.add([x, 3, -8], [1, 1, 16], MADEIRA2, 'wood')
    r = random.Random(4)
    for i in range(3):
        x, z = [(-4, -3), (3, 2), (-1, 5)][i]
        for k in range(4): w = 3 - k * .7; b.add([x - w / 2, 1 - k * 1.5, z - w / 2], [w, 1.5, w], '#6a2f86', 'scales', seed=i * 9 + k)
    g, img = m.build()
    for c, s in ((c1, 41), (c2, 42)):
        F = _folhas(False, s)
        for q in ('up', 'down'): _pinta_face(m, img, c, q, F)
        for q in ('north', 'south', 'east', 'west'): _pinta_face(m, img, c, q, lambda i, j, w, h: None)
    return g, img
def rosto_atena():
    """bloco de mármore com o rosto da Atena na frente (o rosto é maior que o bloco)"""
    m = M('rosto_atena'); b = osso(m); b.add([-8, 0, -8], [16, 16, 16], MARMORE, 'flat', liso=True); G = '#d8d2c6'; O = '#56607a'
    b.add([-13, 1, -9.4], [26, 25, 1.4], MARMORE, 'flat', liso=True, decor={'north': [(2, 7, 9, 1, G), (15, 7, 9, 1, G), (3, 9, 7, 3, '#fbfaf6'), (16, 9, 7, 3, '#fbfaf6'), (5, 9, 3, 3, O), (18, 9, 3, 3, O), (3, 8, 7, 1, '#b9b1a2'), (16, 8, 7, 1, '#b9b1a2'), (9, 20, 8, 1, '#b98f84'), (10, 21, 6, 1, '#c9a296'), (3, 16, 4, 2, '#e8d6cc'), (19, 16, 4, 2, '#e8d6cc')]})
    b.add([-1.6, 8, -11.4], [3.2, 11, 2], MARMORE, 'flat'); b.add([-2.4, 7, -11.2], [4.8, 2, 2], MARMORE, 'flat')
    for s in (-1, 1): b.add([s * 14 - 1, 2, -10], [2, 24, 3], OURO, 'metal')
    b.add([-15, 25, -10.4], [30, 3, 3], OURO, 'metal', decor={'north': [(i, 1, 1, 1, '#8a6a1e') for i in range(1, 30, 3)]}); return m


def estatua(ouro):
    """guerreiro de mármore (ou ouro) com lança e escudo: 42 de altura, fatiado em 3 blocos"""
    c, o = (OURO, MARMORE) if ouro else (MARMORE, OURO); e = 'metal' if ouro else 'stone'; m = M('estatua_ouro' if ouro else 'estatua', 64); b = osso(m); S = lambda k: mul(hexc(c), k)
    b.add([-6, 0, -5], [12, 2, 10], c, 'flat')
    for s, z in ((-1, -1.4), (1, .6)): b.add([s * 2.4 - 1.7, 2, z - 1.6], [3.4, 9, 3.6], c, 'flat', seed=s); b.add([s * 2.4 - 1.9, 2, z - 2.4], [3.8, 1.4, 5], o, 'flat')
    b.add([-4.6, 9, -3], [9.2, 7, 6], c, 'cloth', decor={'all': [(i, 1, 1, 6, S(.8)) for i in range(1, 9, 2)] + [(0, 6, 9, 1, o)]}); b.add([-4.2, 15.4, -2.6], [8.4, 1.6, 5.2], o, 'metal')
    b.add([-4, 17, -2.4], [8, 9, 4.8], c, 'flat', decor={'north': [(1, 1, 3, 3, S(1.07)), (4, 1, 3, 3, S(1.07)), (3, 1, 1, 7, S(.84)), (1, 4, 6, 1, S(.84)), (2, 6, 4, 1, S(.88))]})
    b.add([-6.4, 23, -2.2], [12.8, 3, 4.4], c, 'flat'); b.add([-6.6, 15, -2.6], [2.8, 9, 3], c, 'flat'); b.add([-6.4, 14.4, -5], [2.6, 2.6, 4], c, 'flat')   # braço da lança
    b.add([4, 16, -2.4], [2.8, 8, 3.2], c, 'flat'); [b.add([5.6 - 0, 20 - h / 2, -w / 2 - 1], [1.2, h, w], o, 'metal') for h, w in ((14, 6), (10, 11), (6, 13))]   # escudo no lado
    b.add([-1.8, 26, -1.8], [3.6, 1.6, 3.6], c, 'flat'); b.add([-2.8, 27, -3], [5.6, 5.6, 5.8], c, 'flat', decor={'north': [(1, 2, 1, 1, S(.55)), (4, 2, 1, 1, S(.55)), (2, 4, 2, 1, S(.7))]}); b.add([-.6, 28.8, -3.8], [1.2, 1.8, 1], c, 'flat')
    b.add([-3.2, 31, -3.4], [6.4, 2.6, 6.8], o, 'metal'); b.add([-3.2, 27.4, -.6], [6.4, 4, 4], o, 'metal'); b.add([-.7, 33.4, -3.6], [1.4, 2.6, 8], o, 'metal'); b.add([-.7, 29, 3.4], [1.4, 5, 1.6], o, 'metal')
    b.add([-5.6, 2, -5.4], [1, 34, 1], o, 'metal'); b.add([-6.2, 36, -5.6], [2.2, 3, 1.4], o, 'metal'); b.add([-5.7, 39, -5.4], [1.2, 2.4, 1], o, 'metal'); return m
def estatua_rei():
    """rei de Esparta em bronze, com capa, lança e escudo: 5 blocos e meio, fatiado em 6"""
    m = M('estatua_rei', 128, 1); b = osso(m); B = BRONZE; E = '#8f6330'; V = CARMIM
    for s, z in ((-1, -2.6), (1, 1)): b.add([s * 3.8 - 3, 0, z - 4.4], [6, 3, 9], E, 'metal', seed=s); b.add([s * 3.8 - 2.7, 3, z - 2.7], [5.4, 10, 5.4], B, 'metal', seed=s, decor={'north': [(2, 0, 1, 9, '#cf9a52')]}); b.add([s * 3.8 - 3, 12, z - 3], [6, 3, 6], E, 'metal', seed=s); b.add([s * 3.8 - 2.9, 15, z - 2.9], [5.8, 8, 5.8], B, 'tronco' if False else 'metal', seed=s)
    b.add([-8, 20, -5], [16, 9, 10], V, 'cloth', decor={'all': [(i, 0, 1, 9, '#7d1b1f') for i in range(1, 16, 3)] + [(0, 8, 16, 1, OURO)]})
    for i in range(6): b.add([-7.8 + i * 2.7, 21, -5.8], [2.2, 8, 1], COURO, 'cloth', seed=i, decor={'north': [(0, 7, 3, 1, OURO)]})
    b.add([-7.6, 28.4, -5], [15.2, 2.4, 10], E, 'metal', decor={'north': [(6, 0, 3, 2, OURO)]}); b.add([-7.4, 30.8, -4.8], [14.8, 16, 9.6], B, 'metal', decor={'north': [(1, 2, 6, 5, '#cf9a52'), (8, 2, 6, 5, '#cf9a52'), (7, 1, 1, 14, '#7a5226'), (1, 7, 13, 1, '#7a5226'), (4, 9, 3, 2, '#cf9a52'), (8, 9, 3, 2, '#cf9a52'), (4, 12, 3, 2, '#cf9a52'), (8, 12, 3, 2, '#cf9a52')]})
    b.add([-10.4, 42, -4.4], [20.8, 5, 8.8], E, 'metal'); b.add([-7.6, 6, 5], [15.2, 41, 1.6], V, 'cloth', decor={'south': [(0, 39, 15, 1, OURO)] + [(i, 0, 1, 39, '#7d1b1f') for i in range(2, 15, 4)]}); b.add([-9, 44.6, 2], [18, 3, 4.6], V, 'cloth')
    # braço direito (lado -x) levantado com a lança; braço esquerdo segura o escudo
    b.add([-13.4, 38, -3], [5.4, 9, 6], B, 'metal'); b.add([-14.2, 43, -8], [5, 5, 8], B, 'metal'); b.add([-14, 46, -9.6], [4.6, 10, 4.6], B, 'metal'); b.add([-13.8, 54.4, -10], [4.4, 4.4, 5], '#c99550', 'metal')
    b.add([-12.4, 0, -8.6], [1.6, 78, 1.6], '#6b4a2a', 'wood'); b.add([-13, 78, -9.2], [2.8, 2, 2.8], OURO, 'metal'); b.add([-13.2, 80, -8.8], [3.2, 4.6, 2], OURO, 'metal'); b.add([-12.4, 84.6, -8.6], [1.6, 3, 1.6], OURO, 'metal')
    b.add([8, 34, -3], [5, 12.4, 6], B, 'metal'); b.add([8, 31, -9], [5, 4.6, 9], B, 'metal')
    for h, w in ((26, 9), (24, 14), (19, 19), (13, 22), (7, 24)): b.add([1.5 - w / 2 + 2, 30 - h / 2, -11 - (.0)], [min(w, 13 + w / 2 - 1.6), h, 1.6], E, 'metal', seed=h)
    b.add([-3.5, 21.5, -12], [14, 17, 1.2], V, 'cloth', decor={'north': [(6, 2, 2, 3, CREME), (5, 5, 4, 2, CREME), (4, 7, 2, 3, CREME), (8, 7, 2, 3, CREME), (3, 10, 2, 3, CREME), (9, 10, 2, 3, CREME), (2, 13, 2, 2, CREME), (10, 13, 2, 2, CREME)]})
    b.add([-2.6, 47, -2.6], [5.2, 2, 5.2], '#c08a4c', 'metal'); b.add([-4.2, 48.6, -4.4], [8.4, 9, 8.6], '#c08a4c', 'flat', decor={'north': [(1, 3, 2, 1, '#2a1a10'), (5, 3, 2, 1, '#2a1a10'), (1, 2, 2, 1, '#7a5226'), (5, 2, 2, 1, '#7a5226')]}); b.add([-.9, 51.8, -5.8], [1.8, 3, 1.6], '#c08a4c', 'flat')
    b.add([-4.2, 45.6, -5.4], [8.4, 5, 3], '#7a5226', 'fur'); b.add([-2.8, 43.4, -5.2], [5.6, 2.6, 2.4], '#7a5226', 'fur')
    b.add([-4.8, 54.6, -5], [9.6, 4.4, 9.8], OURO, 'metal', decor={'all': [(0, 3, 10, 1, '#a87c1e')]}); b.add([-4.8, 47.6, 0], [9.6, 7.4, 4.8], OURO, 'metal'); [b.add([s * 4.6 - .5, 48, -5], [1, 6.8, 5.2], OURO, 'metal') for s in (-1, 1)]; b.add([-.8, 52, -5.9], [1.6, 4, 1], OURO, 'metal')
    b.add([-1, 58.8, -6], [2, 2, 12.4], E, 'metal'); b.add([-1, 60.8, -6.8], [2, 5, 14], V, 'fur'); b.add([-1, 50, 5.6], [2, 13, 3.4], V, 'fur'); return m


def marca_x():
    """o X vermelho do tesouro, pintado no chão (quase 2 blocos de largura)"""
    m = M('marca_x'); b = osso(m); c = b.add([-14, .15, -14], [28, .05, 28], '#b01e18', 'flat', liso=True); g, img = m.build(); r = random.Random(9); K = [[r.random() for _ in range(64)] for _ in range(64)]
    f = lambda x, y, w, h: mul(hexc('#b8201a'), .75 + K[y][x] * .4) if min(abs(x - y), abs(x + y - w + 1)) < 5.5 and 3 < x < w - 4 and 3 < y < h - 4 and K[x][y] > .06 else None
    for q in ('up', 'down'): _pinta_face(m, img, c, q, f)
    for q in ('north', 'south', 'east', 'west'): _pinta_face(m, img, c, q, lambda i, j, w, h: None)
    return g, img


def fatiar(g, n):
    """corta um modelo alto em n blocos de 16 (cada pedaço continua com a mesma textura, sem emenda)"""
    d = g['minecraft:geometry'][0]; L = []
    for i in range(n):
        a, z = 16 * i, 16 * (i + 1); cubos = []
        for b in d['bones']:
            for c in b.get('cubes', []):
                assert 'rotation' not in c and 'inflate' not in c
                (x, y, zz), (sx, sy, sz) = c['origin'], c['size']; y0, y1 = max(a, y), min(z, y + sy)
                if y1 - y0 < .01: continue
                q = {'origin': [x, round(y0 - a, 3), zz], 'size': [sx, round(y1 - y0, 3), sz], 'uv': {}}
                for f, u in c['uv'].items():
                    if f == 'up' and y1 < y + sy - .001 or f == 'down' and y0 > y + .001: continue
                    if f in ('up', 'down'): q['uv'][f] = copy.deepcopy(u); continue
                    k = u['uv_size'][1] / sy; q['uv'][f] = {'uv': [u['uv'][0], round(u['uv'][1] + (y + sy - y1) * k, 3)], 'uv_size': [u['uv_size'][0], round((y1 - y0) * k, 3)]}
                cubos.append(q)
        e = copy.deepcopy(d['description']); e['identifier'] += '_%d' % i; L.append({'format_version': '1.12.0', 'minecraft:geometry': [{'description': e, 'bones': [{'name': 'bloco', 'pivot': [0, 0, 0], 'cubes': cubos}]}]})
    return L


# ------------------------------------------------------------------ tabela dos blocos
# id: (nome, modelo, altura da caixa de seleção, colisão (None = igual à seleção, False = atravessa), som, luz que passa, categoria, tempo, modo, cor no mapa)
TAB = {
    'telha': ('Telha Grega', None, 16, None, 'stone', 3, 'construction', 1, 'opaque', '#b4553a'),
    'toldo': ('Toldo de Feira', None, 16, False, 'cloth', 3, 'construction', .4, 'opaque', '#a82422'),
    'vaso_grego': ('Vaso Grego', vaso_grego, 16, None, 'stone', 0, 'items', .3, 'opaque', BARRO),
    'cesto_fruta': ('Cesto de Frutas', cesto_fruta, 7, None, 'grass', 0, 'items', .3, 'opaque', PALHA),
    'cesto_peixe': ('Cesto de Peixes', cesto_peixe, 6, None, 'grass', 0, 'items', .3, 'opaque', PALHA),
    'corda': ('Rolo de Corda', corda, 6, None, 'cloth', 0, 'items', .3, 'opaque', PALHA),
    'floreira': ('Floreira de Janela', floreira, 16, False, 'wood', 0, 'items', .3, 'opaque', '#5f8a3a'),
    'ponta_dourada': ('Enfeite de Telhado', ponta_dourada, 12, None, 'metal', 0, 'construction', .6, 'opaque', OURO),
    'painel_azul': ('Painel Pintado', painel_azul, 16, None, 'stone', 15, 'construction', 1.5, 'opaque', '#2a548e'),
    'escudo_parede': ('Escudo de Parede', escudo_parede, 16, False, 'metal', 0, 'items', .4, 'alpha_test', CARMIM),
    'estandarte': ('Estandarte de Esparta', estandarte, 16, False, 'cloth', 0, 'items', .4, 'alpha_test', CARMIM),
    'boneco_treino': ('Boneco de Treino', boneco_treino, 16, None, 'wood', 0, 'items', 1, 'opaque', PALHA),
    'cabide_lancas': ('Cabide de Lanças', cabide_lancas, 16, None, 'wood', 0, 'items', .8, 'opaque', MADEIRA),
    'rede_varal': ('Rede no Varal', rede_varal, 16, False, 'cloth', 0, 'items', .3, 'alpha_test', '#c4a878'),
    'parreira': ('Parreira', lambda: parreira(False), 16, False, 'grass', 0, 'nature', .3, 'alpha_test', '#5f9234'),
    'parreira_uva': ('Parreira com Uvas', lambda: parreira(True), 16, False, 'grass', 0, 'nature', .3, 'alpha_test', '#6a2f86'),
    'parreira_teto': ('Parreira de Teto', parreira_teto, 6, False, 'grass', 0, 'nature', .3, 'alpha_test', '#5f9234'),
    'rosto_atena': ('Rosto de Atena', rosto_atena, 16, None, 'stone', 0, 'construction', 2, 'opaque', MARMORE),
    'marca_x': ('X do Tesouro', marca_x, 1, False, 'grass', 0, 'none', .2, 'alpha_test', '#b01e18'),
    'estatua': ('Estátua de Guerreiro', None, 16, None, 'stone', 0, 'items', 2, 'opaque', MARMORE),
    'estatua_rei': ('Estátua do Rei de Esparta', None, 16, None, 'metal', 0, 'items', 3, 'opaque', BRONZE),
}
SEM_LADO = {'vaso_grego', 'cesto_fruta', 'cesto_peixe', 'corda', 'painel_azul', 'parreira_teto', 'marca_x'}
GIRO = {'north': 0, 'west': 90, 'south': 180, 'east': 270}
NOMES = {k: v[0] for k, v in TAB.items()}
SOM = {'olimpo:' + k: {'sound': v[4]} for k, v in TAB.items()}


def quadrada(img):
    n = max(img.size); n = 2 ** math.ceil(math.log2(n)); o = Image.new('RGBA', (n, n), (0, 0, 0, 0)); o.paste(img, (0, 0)); return o
def ajusta(g, img, escala):
    d = g['minecraft:geometry'][0]['description']; d['texture_width'] = d['texture_height'] = quadrada(img).size[0] // escala; return g
def construido(m, escala=2):
    g, img = m.build() if isinstance(m, Model) else m; return ajusta(g, img, escala), quadrada(img)


def _limites(gs):
    for g in gs:
        for b in g['minecraft:geometry'][0]['bones']:
            for c in b.get('cubes', []):
                for a in range(3):
                    lo, hi = c['origin'][a], c['origin'][a] + c['size'][a]
                    assert lo >= -15.01 and hi <= 30.01 and (a == 1 or hi <= 15.01), (g['minecraft:geometry'][0]['description']['identifier'], c)


def pecas():
    """{id: {'geos': {chave: geo}, 'texs': {chave: imagem}}}"""
    P = {}
    P['telha'] = {'geos': {}, 'texs': {}}
    for i in range(3): g, img = construido(telha(i)); P['telha']['geos'][i] = g; P['telha']['texs'][i] = img
    P['toldo'] = {'geos': {}, 'texs': {}}
    for pl in (False, True):
        g, img = construido(toldo(pl)); P['toldo']['geos'][pl] = g
        for i, c in enumerate(LAS): P['toldo']['texs'][(pl, i)] = toldo_tinta(img, c)
    P['estatua'] = {'geos': {}, 'texs': {}}
    for o in (False, True):
        g, img = construido(estatua(o)); P['estatua']['texs'][o] = img
        for i, q in enumerate(fatiar(g, 3)): P['estatua']['geos'][(o, i)] = q
    g, img = construido(estatua_rei(), 1); P['estatua_rei'] = {'geos': dict(enumerate(fatiar(g, 6))), 'texs': {0: img}}
    for k, v in TAB.items():
        if v[1]: g, img = construido(v[1]()); P[k] = {'geos': {0: g}, 'texs': {0: img}}
    for k, v in P.items(): _limites(v['geos'].values())
    return P


def ident(g): return g['minecraft:geometry'][0]['description']['identifier']
def nome_tex(k, c): return 'olimpo_v_' + k + ('' if c == 0 else '_' + '_'.join(str(int(q)) for q in (c if isinstance(c, tuple) else (c,))))


def bloco(k, p):
    nome, _, alt, col, som, luz, cat, tempo, modo, cor = TAB[k]; g0 = next(iter(p['geos'].values())); t0 = next(iter(p['texs']))
    mat = lambda t: {'*': {'texture': nome_tex(k, t), 'render_method': modo, **({'face_dimming': True, 'ambient_occlusion': luz == 15} if modo != 'opaque' or luz != 15 else {})}}
    w = {'vaso_grego': 10, 'ponta_dourada': 6, 'estatua': 12, 'estatua_rei': 14, 'boneco_treino': 8}.get(k, 16); cx = {'origin': [-w / 2, 0, -w / 2], 'size': [w, alt, w]}
    if k in ('escudo_parede', 'estandarte'): cx = {'origin': [-8, 0, 5], 'size': [16, 16, 3]}
    if k == 'floreira': cx = {'origin': [-8, 8, 3], 'size': [16, 8, 5]}
    if k in ('rede_varal',): cx = {'origin': [-8, 0, -1], 'size': [16, 16, 2]}
    if k == 'cabide_lancas': cx = {'origin': [-8, 0, 1], 'size': [16, 14, 6]}
    estados, perms = {}, []
    if k == 'telha':
        cx = {'origin': [-8, 0, -8], 'size': [16, 9, 16]}; estados['olimpo:m'] = [0, 1, 2]
        perms += [{'condition': f"q.block_state('olimpo:m') == {i}", 'components': {'minecraft:geometry': ident(p['geos'][i]), 'minecraft:material_instances': mat(i), **({'minecraft:collision_box': {'origin': [-8, 8 if i == 1 else 0, -8], 'size': [16, 8 if i == 1 else 16, 16]}, 'minecraft:selection_box': {'origin': [-8, 8 if i == 1 else 0, -8], 'size': [16, 8 if i == 1 else 16, 16]}})}} for i in (1, 2)]
    if k == 'toldo':
        estados['olimpo:cor'] = list(range(len(LAS))); estados['olimpo:plano'] = [False, True]
        for pl in (False, True):
            for i in range(len(LAS)): perms.append({'condition': f"q.block_state('olimpo:cor') == {i} && q.block_state('olimpo:plano') == {str(pl).lower()}", 'components': {'minecraft:geometry': ident(p['geos'][pl]), 'minecraft:material_instances': mat((pl, i))}})
    if k == 'estatua':
        estados['olimpo:ouro'] = [False, True]; estados['olimpo:parte'] = [0, 1, 2]
        for (o, i), g in p['geos'].items(): perms.append({'condition': f"q.block_state('olimpo:ouro') == {str(o).lower()} && q.block_state('olimpo:parte') == {i}", 'components': {'minecraft:geometry': ident(g), 'minecraft:material_instances': mat(o)}})
    if k == 'estatua_rei':
        estados['olimpo:parte'] = list(range(6))
        for i, g in p['geos'].items(): perms.append({'condition': f"q.block_state('olimpo:parte') == {i}", 'components': {'minecraft:geometry': ident(g)}})
    desc = {'identifier': 'olimpo:' + k, 'menu_category': {'category': cat}}
    if k not in SEM_LADO:
        desc['traits'] = {'minecraft:placement_direction': {'enabled_states': [CARD], 'y_rotation_offset': 180}}
        perms += [{'condition': f"q.block_state('{CARD}') == '{d}'", 'components': {'minecraft:transformation': {'rotation': [0, a, 0]}}} for d, a in GIRO.items() if a]
    if estados: desc['states'] = estados
    c = {'minecraft:geometry': ident(g0), 'minecraft:material_instances': mat(t0), 'minecraft:light_dampening': luz, 'minecraft:map_color': cor, 'minecraft:display_name': f'tile.olimpo:{k}.name',
         'minecraft:destructible_by_mining': {'seconds_to_destroy': tempo}, 'minecraft:destructible_by_explosion': {'explosion_resistance': 6 if som in ('stone', 'metal') else 1}, 'minecraft:selection_box': cx, 'minecraft:collision_box': False if col is False else cx}
    if som in ('cloth', 'wood', 'grass'): c['minecraft:flammable'] = {'catch_chance_modifier': 5, 'destroy_chance_modifier': 20}
    if k in ('painel_azul',): c['minecraft:geometry'] = ident(g0)
    r = {'format_version': FV_BLOCO, 'minecraft:block': {'description': desc, 'components': c}}
    if perms: r['minecraft:block']['permutations'] = perms
    return r


_P = None
def _pecas():
    global _P
    if _P is None: _P = pecas()
    return _P
def texturas(): return [nome_tex(k, c) for k, p in _pecas().items() for c in p['texs']]
def build_bp(bp, write):
    for k, p in _pecas().items(): write(f'{bp}/blocks/{k}.json', bloco(k, p))
def build_rp(rp, write):
    os.makedirs(f'{rp}/textures/blocks', exist_ok=True)
    for k, p in _pecas().items():
        vistos = {}
        for g in p['geos'].values(): vistos[ident(g)] = g['minecraft:geometry'][0]
        write(f'{rp}/models/blocks/olimpo_{k}.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': list(vistos.values())})
        for c, img in p['texs'].items(): img.save(f'{rp}/textures/blocks/{nome_tex(k, c)}.png')
