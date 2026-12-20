# Desenhos do Céu (Etapa 4, Zeus): ícones do Raio Mestre, da Ambrosia, do Selo de Zeus e do Filhote de Águia,
# e o Altar do Céu. Tudo pintado pixel a pixel aqui (nada copiado).
import os, math, random
from PIL import Image
from icons import hexc
from arte_submundo import _contorno

OURO = '#e2b23a'; OURO2 = '#fff0a0'; OURO3 = '#9a7418'; RAIO = '#fff6a0'; RAIO2 = '#7ff3ff'; CEU = '#3a6fd0'; CEU2 = '#1c3a7a'


def icone_raio_mestre():
    """Raio Mestre: cabo de ouro na diagonal com a pedra azul e, nas duas pontas, raios em zigue-zague."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    # cabo (meio da diagonal) com anéis
    for i, (x, y) in enumerate([(6, 9), (7, 8), (8, 7), (9, 6)]):
        cel[(x, y)] = OURO3 if i in (0, 3) else OURO
    cel[(7, 8)] = RAIO2; cel[(8, 7)] = '#d8fffa'
    # raio de cima (para a direita e para cima), em zigue-zague, afinando
    for x, y in ((10, 5), (11, 5), (11, 4), (12, 3), (13, 3), (13, 2), (14, 1), (15, 0)):
        cel[(x, y)] = RAIO
    for x, y in ((10, 4), (12, 2), (14, 0)): cel[(x, y)] = '#ffffff'
    for x, y in ((11, 6), (12, 6), (13, 5)): cel[(x, y)] = '#ffe45a'          # ponta do lado
    for x, y in ((9, 3), (9, 2), (10, 1)): cel[(x, y)] = '#ffe45a'
    # raio de baixo (espelho)
    for x, y in ((5, 10), (4, 10), (4, 11), (3, 12), (2, 12), (2, 13), (1, 14), (0, 15)):
        cel[(x, y)] = RAIO
    for x, y in ((5, 11), (3, 13), (1, 15)): cel[(x, y)] = '#ffffff'
    for x, y in ((4, 9), (3, 9), (2, 10)): cel[(x, y)] = '#ffe45a'
    for x, y in ((6, 12), (6, 13), (5, 14)): cel[(x, y)] = '#ffe45a'
    _contorno(px, cel, '#3a2a06')
    for x, y in ((14, 6), (1, 8), (8, 1), (8, 14)): px[x, y] = hexc(RAIO2)   # faíscas soltas
    return im


def icone_ambrosia():
    """Ambrosia: um pote de ouro com o mel dos deuses brilhando por cima (dourado claro) e um brilho azul."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for y in range(6, 15):
        larg = 5.4 - abs(y - 10.5) * 0.45 if y > 7 else 4.2
        for x in range(16):
            if abs(x + 0.5 - 8) <= larg:
                lado = (x + 0.5 - 8) / max(1, larg)
                cel[(x, y)] = '#fff0a0' if lado < -0.45 else (OURO if lado < 0.35 else OURO3)
    for x in range(4, 12): cel[(x, 12)] = '#c8961e'       # faixa do pote
    for x in (5, 7, 9): cel[(x, 12)] = RAIO2
    # o mel que transborda por cima, em gotas
    for x, y in ((5, 5), (6, 4), (7, 4), (8, 4), (9, 4), (10, 5), (6, 5), (7, 5), (8, 5), (9, 5), (8, 3), (7, 3)):
        cel[(x, y)] = '#ffd23a' if y > 3 else '#fff6c0'
    for x, y in ((5, 6), (10, 6), (10, 7)): cel[(x, y)] = '#ffc020'   # escorrendo
    cel[(8, 2)] = '#ffffff'
    _contorno(px, cel, '#4a3008')
    for x, y in ((3, 2), (12, 1), (13, 4)): px[x, y] = hexc('#fff6c0')   # brilho divino
    return im


def icone_selo():
    """Selo de Zeus: lacre de cera azul-céu com o raio em ouro e duas fitas embaixo."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    for i in range(5):
        for x, y in ((5 - i // 2, 10 + i), (6 - i // 2, 10 + i), (10 + i // 2, 10 + i), (9 + i // 2, 10 + i)):
            px[x, y] = hexc('#c9a227' if i < 4 else '#8a6a10')
    for y in range(14):
        for x in range(16):
            a = math.atan2(y - 6.5, x - 7.5)
            r = 5.9 + 0.55 * math.sin(a * 7)
            d = math.hypot(x - 7.5, y - 6.5)
            if d > r: continue
            if d > r - 0.9: c = '#0e1e48'
            elif d > r - 1.8: c = '#5a8ae8'
            else:
                t = (x - 7.5) * 0.1 + (y - 6.5) * 0.1
                c = '#3a6fd0' if t < -0.3 else '#2c5ab8' if t < 0.3 else '#21479a'
            px[x, y] = hexc(c)
    # o raio no meio
    for x, y in ((9, 2), (8, 3), (8, 4), (7, 5), (8, 5), (9, 5), (8, 6), (7, 7), (7, 8), (6, 9)):
        px[x, y] = hexc(OURO2 if y < 5 else OURO)
    return im


def icone_filhote():
    """Filhote de Águia: bolinha de penugem clara, bico amarelo, olho azul e as asinhas douradas."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for y in range(16):
        for x in range(16):
            if math.hypot(x + 0.5 - 8.5, (y + 0.5 - 10) * 1.1) <= 5.2: cel[(x, y)] = '#fff4d0' if y > 9 else '#f7e2a0'
            if math.hypot(x + 0.5 - 6, y + 0.5 - 5) <= 3.4: cel[(x, y)] = '#fff8e0'
    for x, y in ((11, 9), (12, 9), (12, 10), (13, 10), (13, 11), (12, 11), (11, 10)): cel[(x, y)] = '#e8c870'   # asinha
    cel[(13, 12)] = '#b08a3a'
    cel[(5, 4)] = '#5fd8ff'; cel[(4, 4)] = '#1a1008'; cel[(5, 3)] = '#ffffff'
    for x, y in ((1, 5), (2, 5), (2, 6), (1, 6), (0, 6)): cel[(x, y)] = '#f6c24a'   # bico
    cel[(0, 7)] = '#a8781e'
    for x, y in ((7, 15), (10, 15), (6, 15), (11, 15)): cel[(x, y)] = '#f0c050'   # patinhas
    _contorno(px, cel, '#4a3410')
    return im


def icones(outdir):
    os.makedirs(outdir, exist_ok=True)
    I = {'raio_mestre': icone_raio_mestre(), 'ambrosia': icone_ambrosia(), 'selo_zeus': icone_selo(), 'filhote_aguia': icone_filhote()}
    for k, im in I.items():
        im.save(f'{outdir}/olimpo_{k}.png')
    return list(I.keys())


def blocos(outdir):
    """Altar do Céu: mármore branco com veios dourados, faixa de nuvens azuis e o raio aceso no topo."""
    os.makedirs(outdir, exist_ok=True)
    r = random.Random(41)
    def marmore():
        im = Image.new('RGBA', (16, 16)); px = im.load()
        for y in range(16):
            for x in range(16):
                v = 230 + int(r.random() * 14)
                veio = abs(math.sin((x * 1.1 - y * 0.8) + math.sin(x * 0.6) * 2)) < 0.12
                px[x, y] = (v, v - 18, v - 70, 255) if veio else (v - 2, v - 3, v - 8, 255)
        return im, px
    lado, px = marmore()
    for x in range(16):
        px[x, 0] = hexc(OURO3); px[x, 15] = hexc(OURO3)
        nuvem = 12 + round(math.sin(x * 0.8) * 1.0)
        for y in range(nuvem, 15): px[x, y] = hexc(CEU if y > nuvem else '#9ab8f0')
    for x, y in ((9, 1), (8, 2), (8, 3), (7, 4), (8, 4), (9, 4), (8, 5), (7, 6), (7, 7), (6, 8), (6, 9)):
        px[x, y] = hexc(OURO2 if y < 4 else OURO)
    lado.save(f'{outdir}/olimpo_altar_ceu_lado.png')
    topo, px = marmore()
    for y in range(16):
        for x in range(16):
            d = math.hypot(x - 7.5, y - 7.5)
            if 5.4 < d < 6.8: px[x, y] = hexc(OURO)
            elif d < 3.6: px[x, y] = hexc('#ffffff' if d < 1.4 else (RAIO if d < 2.6 else RAIO2))
    topo.save(f'{outdir}/olimpo_altar_ceu_topo.png')
    base, px = marmore()
    for x in range(16):
        for y in range(10, 16): px[x, y] = hexc(CEU2 if (x + y) % 5 else CEU)
    base.save(f'{outdir}/olimpo_altar_ceu_base.png')
    return ['olimpo_altar_ceu_lado', 'olimpo_altar_ceu_topo', 'olimpo_altar_ceu_base']
