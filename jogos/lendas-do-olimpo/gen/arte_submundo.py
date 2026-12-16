# Desenhos do Submundo (Parte 2, Etapa 4): ícones dos prêmios, o Elmo e a Coroa vestidos, e o Altar do Submundo.
import os, math, random
from PIL import Image
from icons import draw, T, hexc

T2 = {}
T2['coleira'] = """
................
................
.....oooooo.....
...oo212212oo...
..o2122222212o..
.o21oo....oo12o.
.o2o........o2o.
o12o........o21o
o32o........o23o
.o2o........o2o.
.o21oo....oo12o.
..o2122222212o..
...oo21oo12oo...
.....oo45oo.....
.......55.......
................"""
T2['filhote'] = """
................
................
.o.o......o.o...
o1o1o....o1o1o..
o111o.oo.o111o..
o616o.o1o616o...
o1331oo1o1331o..
.o44o1o11o44o...
..oo11161611o...
....o1133111o...
....o1144111o...
.....o1111o.....
.....o2772o.....
.....o2222o.....
......oooo......
................"""
T2['coroa'] = """
................
..5....5....5...
..45..545..54...
..44..444..44...
.o44oo444oo44o..
.o3111311131113o
.o1121112111211o
.o1611116111161o
.o1111111111111o
.o2222222222222o
..ooooooooooooo.
................
................
................
................
................"""

def icones(outdir):
    os.makedirs(outdir, exist_ok=True)
    I = {}
    I['coleira_cerbero'] = draw(T2['coleira'], {'1': '#5a3a2a', '2': '#2a1a12', '3': '#e2b23a', '4': '#ff3020', '5': '#ffd04a'})
    # espinhos dourados por cima da coleira
    px = I['coleira_cerbero'].load()
    for x, y in ((4, 2), (7, 1), (11, 2), (1, 6), (14, 6), (0, 8), (15, 8)):
        px[x, y] = hexc('#e2b23a')
    I['filhote_cerbero'] = draw(T2['filhote'], {'1': '#4a3a34', '2': '#a8201a', '3': '#ff7a1a', '4': '#7a5a4a', '6': '#ffffff', '7': '#e2b23a'})
    I['elmo_hades'] = draw(T['helmet'], {'1': '#3a3a48', '2': '#1e1e28', '3': '#6a6a80', '4': '#4fd6ff', 'o': '#0a0a10'})
    px = I['elmo_hades'].load()
    for x in range(5, 11): px[x, 7] = hexc('#4fd6ff') if x in (5, 6, 9, 10) else px[x, 7]
    I['coroa_submundo'] = draw(T2['coroa'], {'1': '#2a2a34', '2': '#14141c', '3': '#e2b23a', '4': '#4fd6ff', '5': '#d8fbff', '6': '#7a3ab0', 'o': '#0a0a10'})
    for k, im in I.items():
        im.save(f'{outdir}/olimpo_{k}.png')
    return list(I.keys())

def armaduras(outdir):
    """Elmo de Hades e Coroa do Submundo vestidos (camada 1, 64x32, só a parte da cabeça)."""
    os.makedirs(outdir, exist_ok=True)
    r = random.Random(7)
    # Elmo: ferro escuro, viseira com brilho azul e crista roxa
    im = Image.new('RGBA', (64, 32), (0, 0, 0, 0)); px = im.load()
    for y in range(0, 16):
        for x in range(0, 32):
            if (x < 8 or x >= 24) and y < 8: continue
            v = 0.9 + r.random() * 0.15
            c = (int(52 * v), int(52 * v), int(66 * v), 255)
            if y % 5 == 0: c = (78, 78, 96, 255)
            px[x, y] = c
    for x in range(8, 16):  # frente: fenda dos olhos acesa
        px[x, 11] = hexc('#4fd6ff') if x not in (11, 12) else hexc('#0a0a10')
        px[x, 8] = hexc('#e2b23a')
    for y in range(12, 16):
        for x in (11, 12): px[x, y] = (0, 0, 0, 0)
    for x in range(11, 13):
        for y in range(0, 8): px[x, y] = hexc('#5a2a7a')  # crista
    for y in range(8, 11): px[28, y] = hexc('#5a2a7a'); px[27, y] = hexc('#5a2a7a')
    im.save(f'{outdir}/olimpo_elmo_hades_1.png')
    # Coroa: só um aro na testa, com pontas de fogo azul (o resto fica transparente)
    im = Image.new('RGBA', (64, 32), (0, 0, 0, 0)); px = im.load()
    for x in range(0, 32):
        if 8 <= x < 24 or x < 8 or x >= 24:
            for y in (8, 9):
                px[x, y] = hexc('#2a2a34') if y == 9 else hexc('#e2b23a')
    for x in range(0, 32, 3):
        px[x, 7] = hexc('#4fd6ff'); px[x, 6] = hexc('#4fd6ff')
        if x % 6 == 0: px[x, 5] = hexc('#d8fbff')
    for x in range(8, 24):  # topo da cabeça vazio
        for y in range(0, 8): px[x, y] = (0, 0, 0, 0)
    for x in (11, 12):  # pedra roxa na frente
        px[x, 9] = hexc('#7a3ab0')
    im.save(f'{outdir}/olimpo_coroa_submundo_1.png')

def blocos(outdir):
    os.makedirs(outdir, exist_ok=True)
    r = random.Random(11)
    def pedra():
        im = Image.new('RGBA', (16, 16)); px = im.load()
        for y in range(16):
            for x in range(16):
                v = 34 + int(r.random() * 12) - (8 if (x * 3 + y) % 13 == 0 else 0)
                px[x, y] = (v, v - 4, v + 8, 255)
        return im, px
    lado, px = pedra()
    for x in range(16):
        px[x, 1] = hexc('#c9a227'); px[x, 14] = hexc('#c9a227')
    # caveira no meio, com olhos azuis
    caveira = ["..oooo..", ".oooooo.", "o.oooo.o", "oooooooo", ".oo..oo.", "..oooo..", "..o.o.o."]
    for yy, row in enumerate(caveira):
        for xx, ch in enumerate(row):
            if ch == 'o': px[4 + xx, 4 + yy] = hexc('#d8d0c0')
    for x, y in ((5, 6), (10, 6)): px[x, y] = hexc('#4fd6ff')
    lado.save(f'{outdir}/olimpo_altar_submundo_lado.png')
    topo, px = pedra()
    for y in range(16):
        for x in range(16):
            d = math.hypot(x - 7.5, y - 7.5)
            if 5 < d < 6.5: px[x, y] = hexc('#c9a227')
            if d < 3.4: px[x, y] = hexc('#4fd6ff') if d < 2.2 else hexc('#1f6f9a')
    topo.save(f'{outdir}/olimpo_altar_submundo_topo.png')
    base, px = pedra()
    base.save(f'{outdir}/olimpo_altar_submundo_base.png')
    return ['olimpo_altar_submundo_lado', 'olimpo_altar_submundo_topo', 'olimpo_altar_submundo_base']
