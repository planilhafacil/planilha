# Barcos gregos: Trirreme, Argo (a proa que fala), navio pirata, barquinho de pesca — e a Caríbdis (monstro do redemoinho).
# Proa = norte (-Z). y = 0 é a linha da água. 16 unidades = 1 bloco. Tudo desenhado por código.
import math
from PIL import Image, ImageDraw
from geo import Model

OURO = '#d9b13a'; BRONZE = '#b5813f'; BRONZE2 = '#8a5e2a'


def _forma(f):
    """largura (0..1) do casco ao longo do comprimento: f = 0 na proa, 1 na popa"""
    if f < .34: return math.sin(math.pi / 2 * (f + .015) / .355) ** .8
    if f > .72: return max(.2, math.cos(math.pi / 2 * (f - .72) / .34)) ** .75
    return 1.0


def casco(m, comp, larg, conves, fundo, cores, fatia=6, borda=5):
    """casco de tábuas: fatias que afinam na proa e na popa; cores = (madeira, madeira2, faixa, borda, convés)"""
    mad, mad2, faixa, bor, dk = cores; b = m.bone('casco', [0, 0, 0], 'balanco'); n = int(comp / fatia); alt = conves - fundo
    def sobe(f): return (max(0, .16 - f) / .16) ** 2 * 9 + (max(0, f - .84) / .16) ** 2 * 11
    cortes = []; z = -comp / 2   # fatias mais finas na proa e na popa (curva mais lisa)
    while z < comp / 2 - .1: q = (z + comp / 2) / comp; e = fatia * (.5 if q < .22 or q > .86 else 1); cortes.append((z, min(e, comp / 2 - z))); z += e
    ws = [max(1.2, larg / 2 * _forma((z + e / 2 + comp / 2) / comp)) for z, e in cortes]
    for i, (z, fatia) in enumerate(cortes):
        f = (z + fatia / 2 + comp / 2) / comp; w = ws[i]; s = sobe(f); y0 = fundo + s; g = 2.2 + max(0, w - min(ws[max(0, i - 1)], ws[min(len(ws) - 1, i + 1)]))
        niveis = [(0, .22, .42, mad2), (.22, .46, .68, mad), (.46, .7, .87, mad), (.7, .88, .97, faixa), (.88, 1.0, 1.0, mad)]
        b.add([-w * .42, y0, z], [w * .84, 1.6, fatia], mad2, 'wood', seed=i)                                        # fundo
        for a0, a1, k, c in niveis:
            y = y0 + a0 * (alt - s * .3); h = (a1 - a0) * (alt - s * .3) + .4
            for l in (-1, 1): b.add([l * w * k - (0 if l < 0 else g), y, z], [g, h, fatia], c, 'wood', seed=i * 3 + l, liso=False)
        yc = y0 + alt - s * .3
        if w > 4: b.add([-w + 1.6, yc - 1, z], [2 * w - 3.2, 1.2, fatia], dk, 'wood', seed=i % 4)                    # convés
        for l in (-1, 1): b.add([l * w - (0 if l < 0 else g + .2), yc, z], [g + .2, borda * (.6 if .3 < f < .7 else .9), fatia], bor, 'wood', seed=i)   # amurada
    return b, sobe


def esporao(b, z, cor=BRONZE, y=-2, e=1.0):
    """aríete de bronze: três lâminas uma em cima da outra, na linha da água"""
    b.add([-2.6 * e, y - 3 * e, z - 5 * e], [5.2 * e, 7 * e, 12 * e], BRONZE2 if cor == BRONZE else '#3a3c42', 'metal')
    for i, (dy, c) in enumerate(((-2.6, 13), (0, 17), (2.6, 13))): b.add([-1.9 * e + .2 * i, y + dy * e - .4 * e, z - c * e], [3.4 * e, 1.7 * e, c * e], cor, 'metal'); b.add([-1.0 * e, y + dy * e - .2 * e, z - (c + 3) * e], [2 * e, 1.2 * e, 3 * e], '#e0ab62' if cor == BRONZE else '#a8adb5', 'metal')


def olho(b, larg, comp, y, z, cor='#2f6fb0', nivel=.87):
    """o olho pintado na proa (os gregos pintavam para o navio 'enxergar' o caminho)"""
    w = max(1.2, larg / 2 * _forma((z + 4 + comp / 2) / comp)) * nivel + .1
    for l in (-1, 1):
        x = l * w
        for r, h, c, d in ((9, 5.0, '#f4efe2', .5), (4.2, 4.2, cor, .8), (2.0, 2.2, '#14100c', 1.1)): b.add([x - (d if l < 0 else 0), y - h / 2 - .4, z - r / 2], [d, h, r], c, 'flat', liso=True)
        b.add([x - (.7 if l < 0 else 0), y + 2.2, z - 5.5], [.7, 1.1, 11], '#1c1410', 'flat', liso=True)


def vela(m, W, H, y, z, desenho, bojo=7, mastro='#6e4a2a', topo=None, rasgos=None):
    """vela quadrada cheia de vento: cada faixa é uma peça só, com o desenho pintado"""
    mt = m.bone('mastro', [0, 0, z], 'balanco'); mt.add([-1.6, -4, z - 1.6], [3.2, y + H + 14, 3.2], mastro, 'wood')
    v = m.bone('vela', [0, y + H, z], 'mastro'); v.add([-W / 2 - 4, y + H - 1, z - 3.4], [W + 8, 2.2, 2.2], mastro, 'wood')
    im = desenho.convert('RGBA'); n = H // 4
    for i in range(n):
        f = (i + .5) / n; d = math.sin(math.pi * min(1, f * .92 + .06)) * bojo; yy = y + H - (i + 1) * 4; enc = 1 - .1 * math.sin(math.pi * f); w = W * enc
        dec = {'north': [], 'south': []}
        for j in range(4):
            for x in range(int(W)):
                c = im.getpixel((x, min(H - 1, i * 4 + j)))
                if c[3]: dec['north'].append((x, j, 1, 1, c[:3] + (255,))); dec['south'].append((int(W) - 1 - x, j, 1, 1, tuple(int(k * .86) for k in c[:3]) + (255,)))
        cu = v.add([-W / 2, yy, z - 3 - d], [W, 4, .9], tuple(im.getpixel((0, min(H - 1, i * 4 + 1)))[:3]) + (255,), 'flat', liso=True, decor=dec); cu.liso = True
    for l in (-1, 1):   # cabos
        k = m.bone(f'cabo{"d" if l > 0 else "e"}', [0, y + H + 8, z], 'mastro')
        for dz, a in ((40, 42), (-34, -38)): k.add([l * .4 - .2, y + H + 8 - 72, z - .2], [.5, 72, .5], '#c9b48a', 'flat', rotation=[-a, 0, l * 11], pivot=[0, y + H + 8, z])
    mt.add([-2.4, y + H + 8, z - 2.4], [4.8, 2, 4.8], topo or OURO, 'metal'); return mt


def remos(m, lado, z0, passo, n, x, y, comp, ang, nome, cor='#a9793f', varre=0):
    for i in range(n):
        z = z0 + i * passo; l = 1 if lado == 'e' else -1; o = m.bone(f'remo_{nome}_{lado}{i}', [l * x, y, z], 'balanco', rotation=[0, varre * l, l * ang]); o.add([l * x - (0 if l > 0 else comp), y - .5, z - .5], [comp, 1, 1], cor, 'wood', seed=i); o.add([l * (x + comp - 1) - (0 if l > 0 else 9), y - .4, z - 1.7], [9, .8, 3.4], cor, 'wood', seed=i + 5)


def popa(b, z, y, cor, cor2, e=1.0, leque=True):
    """popa que sobe curvada para dentro, com o leque de tábuas na ponta (aphlaston)"""
    pts = [(0, 0), (4, 6), (6.5, 13), (6.8, 20), (4.6, 27), (.4, 32.5), (-5, 36)]
    for i, ((a, c), (a2, c2)) in enumerate(zip(pts, pts[1:])):
        L = math.hypot(a2 - a, c2 - c) + 1.4; g = -math.degrees(math.atan2(a2 - a, c2 - c)); b.add([-1.8 * e, y + c * e, z + a * e - 2 * e], [3.6 * e, L * e, 4 * e], cor if i % 2 else cor2, 'wood', rotation=[g, 0, 0], pivot=[0, y + c * e, z + a * e], seed=i)
    if leque:
        for k in range(5): b.add([-.6 + (k - 2) * 1.0, y + 35 * e, z - 5 * e], [.9, 13 * e, 2.2], cor2, 'wood', rotation=[20 + k * 15, 0, 0], pivot=[0, y + 35 * e, z - 5 * e], seed=k)


def escudinho(e, x, y, z, cor, cor2, sinal):
    """escudo redondo pendurado na amurada (leve: 3 peças), com o desenho pintado"""
    lam = [(3, 1, 1, 1, sinal), (2, 2, 1, 1, sinal), (4, 2, 1, 1, sinal), (2, 3, 1, 1, sinal), (4, 3, 1, 1, sinal), (1, 4, 1, 1, sinal), (5, 4, 1, 1, sinal), (1, 5, 1, 1, sinal), (5, 5, 1, 1, sinal)]
    e.add([x - 4.5, y - 2.5, z - .6], [9, 5, .8], cor2, 'metal', liso=True); e.add([x - 2.5, y - 4.5, z - .6], [5, 9, .8], cor2, 'metal', liso=True)
    e.add([x - 3.5, y - 3.5, z - 1.2], [7, 7, 1.4], cor, 'metal', liso=True, decor={'north': lam})


def proa(b, z, y, cor, e=1.0):
    pts = [(0, 0), (-3, 7), (-4.4, 14), (-3.4, 21), (.6, 27)]
    for i, ((a, c), (a2, c2)) in enumerate(zip(pts, pts[1:])): b.add([-1.7 * e, y + c * e, z + a * e - 2 * e], [3.4 * e, (math.hypot(a2 - a, c2 - c) + 1.4) * e, 4 * e], cor, 'wood', rotation=[-math.degrees(math.atan2(a2 - a, c2 - c)), 0, 0], pivot=[0, y + c * e, z + a * e], seed=i)
    b.add([-2.3 * e, y + 26 * e, z - .4 * e], [4.6 * e, 4.6 * e, 4.6 * e], OURO, 'metal')


def _tela(W, H, fundo, listra=None, passo=8):
    im = Image.new('RGBA', (W, H), fundo); d = ImageDraw.Draw(im)
    if listra: [d.rectangle([x, 0, x + passo // 2 - 1, H], fill=listra) for x in range(passo // 4, W, passo)]
    return im, d
def _meandro(d, W, y, cor):
    for x in range(0, W, 7): d.line([(x, y + 5), (x, y), (x + 5, y), (x + 5, y + 4), (x + 2, y + 4), (x + 2, y + 2)], fill=cor)
    d.line([(0, y + 6), (W, y + 6)], fill=cor)


def trirreme():
    m = Model('geometry.olimpo.trirreme', 256, escala=1); C = 184; L = 42; cv = 15; m.bone('root', [0, 0, 0]); m.bone('balanco', [0, cv, 0], 'root')
    b, sobe = casco(m, C, L, cv, -9, ('#9a6a3a', '#6b4526', '#a3262a', '#7a4f2a', '#b98a52')); esporao(b, -C / 2 + 4, y=2.5, e=1.25); olho(b, L, C, 9.5, -C / 2 + 22)
    proa(b, -C / 2 + 5, 17, '#7a4f2a', 1.0); popa(b, C / 2 - 7, 20, '#7a4f2a', '#a3262a', 1.0)
    im, d = _tela(66, 52, '#f1e8d2', '#c23b32', 11); d.rectangle([0, 0, 65, 1], fill='#8a2a20'); d.rectangle([0, 44, 65, 51], fill='#f1e8d2'); _meandro(d, 66, 45, '#8a2a20'); d.ellipse([18, 8, 47, 37], fill='#f1e8d2', outline='#8a2a20', width=2)
    d.line([(32, 13), (24, 32)], fill='#a3262a', width=4); d.line([(33, 13), (41, 32)], fill='#a3262a', width=4)
    vela(m, 66, 52, 34, -8, im)
    for k, (x, y, comp, g, dz) in enumerate(((20.6, 13.6, 52, 17, 0), (20.4, 9.8, 44, 14.5, 4), (18.6, 6.2, 36, 11, 8))):
        for l in 'de': remos(m, l, -46 + dz, 12, 8, x, y, comp, g, str(k), cor=('#d6a35c', '#b5813f', '#8f6230')[k], varre=(k - 1) * 4)
    for i in range(7):   # escudos na amurada
        for l in (-1, 1):
            e = m.bone(f'esc{i}{l}', [l * 21.6, cv + 3.4, -40 + i * 14], 'balanco', rotation=[0, -90 * l, 0]); escudinho(e, l * 21.6, cv + 3.4, -40 + i * 14, '#c08a45', '#8a5e2a', '#8a1c1c')
    t = m.bone('toldo', [0, cv, 58], 'balanco')   # toldo do capitão e lemes
    for x in (-10, 9): [t.add([x, cv, z], [1.2, 26, 1.2], '#7a4f2a', 'wood') for z in (46, 64)]
    for i in range(5): t.add([-12 + i * 4.8, cv + 25.6 + (1.6 if i in (1, 3) else 2.6 if i == 2 else 0), 44], [4.9, 1, 24], '#a3262a' if i % 2 == 0 else '#f1e8d2', 'cloth')
    for l in (-1, 1): g = m.bone('leme_' + ('d' if l < 0 else 'e'), [l * 13, cv + 4, C / 2 - 20], 'balanco', rotation=[28, 0, -l * 8]); g.add([l * 14 - .8, -20, C / 2 - 21], [1.6, 46, 1.6], '#94682f', 'wood'); g.add([l * 14 - .7, -26, C / 2 - 23.5], [1.4, 18, 6], '#94682f', 'wood')
    for z in (-26, 18, 32, 50): b.add([-9, cv + .2, z], [18, 4.4, 5], '#8a5e34', 'wood')          # bancos
    return m


def argo():
    m = Model('geometry.olimpo.argo', 256, escala=1); C = 208; L = 54; cv = 19; m.bone('root', [0, 0, 0]); m.bone('balanco', [0, cv, 0], 'root')
    b, sobe = casco(m, C, L, cv, -11, ('#c08d4c', '#8a5e34', '#2f5fa8', OURO, '#d0a263'), borda=6); olho(b, L, C, 12.5, -C / 2 + 27, '#2fa0a8')
    popa(b, C / 2 - 8, 24, '#c08d4c', '#2f5fa8', 1.15)
    im, d = _tela(82, 60, '#274b8c'); _meandro(d, 82, 2, '#e3bd4c'); _meandro(d, 82, 51, '#e3bd4c'); o = '#f0d488'   # coruja de Atena
    d.ellipse([27, 12, 54, 48], fill=o); d.polygon([(27, 20), (29, 9), (37, 15)], fill=o); d.polygon([(54, 20), (52, 9), (44, 15)], fill=o)
    for x in (34, 47): d.ellipse([x - 6, 15, x + 6, 27], fill='#fff6dc', outline='#8a5e1c'); d.ellipse([x - 3, 18, x + 3, 24], fill='#1b2f5c')
    d.polygon([(38, 25), (43, 25), (40.5, 31)], fill='#c8792c'); [d.line([(33 + i * 4, 33 + (i % 2) * 2), (35 + i * 4, 36 + (i % 2) * 2)], fill='#b9822c') for i in range(4)]; [d.line([(33 + i * 4, 39 + (i % 2) * 2), (35 + i * 4, 42 + (i % 2) * 2)], fill='#b9822c') for i in range(4)]
    d.arc([10, 16, 26, 46], 90, 270, fill='#7fae4a', width=2); d.arc([56, 16, 72, 46], -90, 90, fill='#7fae4a', width=2)
    vela(m, 82, 60, 42, -6, im, bojo=9)
    for l in 'de': remos(m, l, -58, 11, 11, 26.5, 14, 48, 25, 'a', cor='#d0a263')
    for i in range(9):
        for l in (-1, 1): e = m.bone(f'esc{i}{l}', [l * 27.8, cv + 3.6, -52 + i * 13], 'balanco', rotation=[0, -90 * l, 0]); escudinho(e, l * 27.8, cv + 3.6, -52 + i * 13, *(('#c08a45', '#8a5e2a', '#8a1c1c'), ('#b8bdc6', '#7a7f88', '#274b8c'), ('#e3bd4c', '#a97f22', '#274b8c'))[i % 3])
    # a proa que fala: busto de Atena (madeira sagrada) com elmo de ouro e olhos acesos
    zp = -C / 2 + 2; p = m.bone('atena', [0, 26, zp + 6], 'balanco'); md = '#e3bd8a'
    p.add([-3, 10, zp - 2], [6, 18, 7], '#c08d4c', 'wood'); p.add([-6, 24, zp - 5], [12, 8, 8], '#f0e6cf', 'cloth', decor={'north': [(0, 0, 12, 1, OURO), (4, 3, 4, 4, OURO)]}); p.add([-4.5, 16, zp - 4], [9, 9, 7], '#f0e6cf', 'cloth')
    h = m.bone('atena_cabeca', [0, 32, zp - 2], 'atena'); h.add([-4.5, 32.6, zp - 8], [9, 9.6, 9], md, 'pele', decor={'north': [(1, 3, 3, 1, '#7a4f2a'), (5, 3, 3, 1, '#7a4f2a'), (3, 7, 3, 1, '#b0564a')]})
    h.add([-3.3, 37.2, zp - 8.4], [2.4, 1.5, .6], '#9ff6ff', 'glow'); h.add([.9, 37.2, zp - 8.4], [2.4, 1.5, .6], '#9ff6ff', 'glow'); h.add([-.8, 35, zp - 9.2], [1.6, 3, 1.4], md, 'pele')
    h.add([-5.2, 39.6, zp - 9], [10.4, 4, 10.6], OURO, 'metal'); h.add([-5.4, 32, zp - 4], [10.8, 9, 6], OURO, 'metal'); [h.add([s * 5 - .6, 33, zp - 8.4], [1.2, 6, 5], OURO, 'metal') for s in (-1, 1)]
    for i in range(10): h.add([-1, 43.4 - max(0, i - 4) ** 2 * .3, zp - 10 + i * 1.5], [2, 5, 1.6], '#b3242a', 'fur', seed=i)
    [h.add([s * 5.4 - 1.2, 24, zp - 1], [2.4, 10, 3], '#7a4a22', 'fur') for s in (-1, 1)]
    # velocino de ouro no mastro, toldo azul
    v = m.bone('velocino', [0, 38, -2], 'mastro'); [v.add([-6 + (i % 2) * .6, 22 + i * 3, -3.2 + (i % 2) * .4], [12 - (i % 2) * 1.2, 3.4, 2.4], '#f2cf4e', 'fur', seed=i) for i in range(5)]
    t = m.bone('toldo', [0, cv, 62], 'balanco')
    for x in (-13, 12): [t.add([x, cv, z], [1.4, 27, 1.4], '#8a5e34', 'wood') for z in (50, 74)]
    for i in range(6): t.add([-15 + i * 5, cv + 26.6 + (1.6 if i in (1, 4) else 2.6 if i in (2, 3) else 0), 48], [5.1, 1, 30], '#2f5fa8' if i % 2 == 0 else '#f0d488', 'cloth')
    for l in (-1, 1): g = m.bone('leme_' + ('d' if l < 0 else 'e'), [l * 15, cv + 4, C / 2 - 22], 'balanco', rotation=[28, 0, -l * 8]); g.add([l * 16 - .8, -22, C / 2 - 23], [1.8, 52, 1.8], '#c08d4c', 'wood'); g.add([l * 16 - .7, -28, C / 2 - 26], [1.6, 20, 7], '#c08d4c', 'wood')
    for z in (-30, 20, 36, 56): b.add([-12, cv + .2, z], [24, 4.6, 6], '#a9793f', 'wood')
    return m


def navio_pirata():
    m = Model('geometry.olimpo.navio_pirata', 256, escala=1); C = 152; L = 40; cv = 15; m.bone('root', [0, 0, 0]); m.bone('balanco', [0, cv, 0], 'root')
    b, _ = casco(m, C, L, cv, -9, ('#3f3128', '#2a211b', '#5a1420', '#2a211b', '#5a4838')); esporao(b, -C / 2 + 4, '#6d7078', y=2.5, e=1.1); olho(b, L, C, 9.5, -C / 2 + 19, '#c8221c'); proa(b, -C / 2 + 5, 17, '#2a211b', .9); popa(b, C / 2 - 7, 20, '#2a211b', '#5a1420', .85)
    im, d = _tela(60, 48, '#26242b', '#302d36', 12); c = '#e6e0d0'; d.ellipse([19, 8, 41, 30], fill=c); d.rectangle([24, 27, 36, 35], fill=c); [d.ellipse([x - 3, 16, x + 3, 23], fill='#7a1016') for x in (25, 35)]; d.polygon([(30, 23), (28, 27), (32, 27)], fill='#26242b'); [d.line([(x, 30), (x, 35)], fill='#26242b') for x in (26, 29, 32, 35)]
    d.line([(12, 40), (48, 28)], fill='#b8bcc4', width=2); d.line([(12, 28), (48, 40)], fill='#b8bcc4', width=2); vela(m, 60, 48, 32, -4, im, mastro='#2a211b', topo='#6d7078')
    for l in 'de': remos(m, l, -40, 12, 7, 19.5, 11, 40, 24, 'a', cor='#5a4838')
    for z in (18, 32): b.add([-9, cv + .2, z], [18, 4.4, 5], '#3f3128', 'wood')
    b.add([-6, cv, 44], [12, 8, 8], '#6b4526', 'wood', decor={'north': [(5, 3, 2, 2, OURO)], 'all': [(0, 3, 12, 1, '#3a3c42')]}); return m


def barquinho():
    m = Model('geometry.olimpo.barquinho', 128, escala=1); m.bone('root', [0, 0, 0]); m.bone('balanco', [0, 6, 0], 'root'); b, _ = casco(m, 60, 24, 7, -5, ('#e8e2d0', '#c9bfa6', '#2f78a8', '#2f5fa8', '#a9793f'), fatia=5, borda=3); olho(b, 24, 60, 4, -20, nivel=.9); b.add([-9, 5.4, -2], [18, 1.6, 4], '#8a5e34', 'wood'); b.add([-9, 5.4, 12], [18, 1.6, 4], '#8a5e34', 'wood')
    for l in 'de': remos(m, l, 0, 9, 1, 11, 9, 24, 24, 'a')
    return m


def caribdis():
    """a boca gigante que abre no meio do redemoinho: anéis de dentes, beiço de pedra e coral, olhos e tentáculos"""
    m = Model('geometry.olimpo.caribdis', 256, escala=1); m.bone('root', [0, 0, 0]); c = m.bone('corpo', [0, 0, 0], 'root'); P1, P2 = '#3f6672', '#2c4a56'
    def anel(nome, r, y, alt, esp, cores, n, est, incl=0, dente=0, cada=1, seed=0):
        a = m.bone(nome, [0, y, 0], 'corpo')
        for i in range(n):   # cada gomo é um osso: abre e fecha a boca
            q = m.bone(f'{nome}_{i}', [0, y, 0], nome, rotation=[0, i * 360 / n, 0]); L = 2 * math.pi * r / n + 1.5
            q.add([-L / 2, y - 2, -r - esp / 2], [L, alt + 2 + (i * 7 % 3) * .8, esp], cores[i % len(cores)], est, rotation=[incl, 0, 0], pivot=[0, y, -r], seed=seed + i)
            if dente and i % cada == 0:
                for k in range(4): w = 5.4 * (1 - k * .24) * dente / 14; q.add([-w / 2, y + alt - 1.5 + k * dente * .22, -r + 1 + k * dente * .2], [w, dente * .3, w * .9], ('#c9b98f', '#ddd0a8', '#efe6c8', '#fbf6e2')[k], 'flat', seed=i + k)
    anel('beico', 45, 2, 8, 13, (P1, P2, '#4a7480'), 22, 'chitin', 24, 15); anel('gengiva', 35, 2, 7, 10, ('#8a3040', '#7a2836'), 18, 'pele', 16, 12, seed=50)
    anel('garganta', 25, 1.5, 5, 10, ('#6b1c28', '#5a1420'), 14, 'pele', 12, 9, seed=90); anel('fundo', 15, 1, 2.5, 11, ('#3c0a12', '#4a0e18'), 10, 'pele', 0, 6, seed=130)
    for i in range(6): c.add([-18, .2 + i * .02, -5], [36, 1, 10], '#140205', 'flat', rotation=[0, i * 30, 0], pivot=[0, 0, 0])
    for i in range(11):   # olhos e corais no beiço
        o = m.bone(f'olho{i}', [0, 0, 0], 'corpo', rotation=[0, i * 360 / 11 + 9, 0]); o.add([-3.4, 7, -54], [6.8, 5.6, 6], '#22383f', 'chitin'); o.add([-2.3, 8.2, -54.9], [4.6, 3.2, 1.2], '#ffb52e', 'glow'); o.add([-.6, 8.2, -55.3], [1.2, 3.2, .7], '#1a0a04', 'flat')
        k = m.bone(f'coral{i}', [0, 0, 0], 'corpo', rotation=[0, i * 360 / 11 + 25, 0]); cor = ('#d8664a', '#c94f7a', '#e0a040')[i % 3]; [k.add([-1 + d, 8, -49 - abs(d)], [1.8, 7 - abs(d) * .6, 1.8], cor, 'flat', rotation=[0, 0, d * 7], pivot=[d, 8, -49], seed=i) for d in (-3, 0, 3)]
    for i in range(7):   # tentáculos
        t = m.bone(f'tent{i}', [0, 0, 0], 'corpo', rotation=[0, i * 360 / 7 + 8, 0]); pai = t.name
        for k in range(9):
            s = 11 - k * 1.05; q = m.bone(f'tent{i}_{k}', [0, -8 + k * 9.4, -64], pai, rotation=[(16 if k < 3 else -21) * (1 if i % 2 else .8), 0, (7 if i % 2 else -7)]); q.add([-s / 2, -8 + k * 9.4, -64 - s / 2], [s, 10.6, s], P1 if k % 2 else P2, 'scales', seed=k)
            for j in (0, 1): q.add([-s * .28 - .9 + j * s * .56, -5.4 + k * 9.4 + (j % 2) * 3, -64 + s / 2 - .3], [2, 2, .9], '#d99a94', 'flat')
            pai = q.name
    return m


BARCOS = {'trirreme': trirreme, 'argo': argo, 'navio_pirata': navio_pirata, 'barquinho': barquinho, 'caribdis': caribdis}
