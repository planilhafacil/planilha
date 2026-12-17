# Ícones 16x16 em pixel art (desenhados com letras) + texturas de armadura, bloco e ícone do pacote.
from PIL import Image, ImageDraw
import os, math, random

def hexc(h):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)

T = {}
T['ingot'] = """
................
................
................
................
................
......oooooooo..
.....o33333333o.
....o3111111112o
...o31111111122o
..o222222222222o
..o222222222222o
..oooooooooooooo
................
................
................
................"""
T['feather'] = """
..............o.
.............o3o
............o31o
...........o312o
..........o312o.
.........o312o..
........o312o...
.......o312o....
......o312o.....
.....o312o......
....o312o.......
....o12o........
...o44o.........
..o4o...........
.o4o............
..o............."""
T['horn'] = """
................
.............oo.
............o33o
............o31o
...........o312o
...........o12o.
..........o112o.
.........o112o..
........o1122o..
.......o1122o...
.....oo1122o....
...oo11122o.....
..o1112222o.....
..o4444444o.....
..oooooooo......
................"""
T['scale'] = """
................
................
.......oo.......
.....oo33oo.....
....o333311o....
...o33111112o...
...o31111112o...
..o3111111122o..
..o3111111122o..
..o1111111222o..
...o11111222o...
...o1112222o....
....o12222o.....
.....o222o......
......ooo.......
................"""
T['eye'] = """
................
................
................
.....oooooo.....
...oo333333oo...
..o3333113333o..
.o333114411333o.
o33311444411333o
o33311455411333o
.o333114411333o.
..o3333113333o..
...oo333333oo...
.....oooooo.....
................
................
................"""
T['amphora'] = """
................
.....oooooo.....
.....o3112o.....
......o12o......
.....o3112o.....
...oo311112oo...
..o3311111122o..
.o331144441122o.
.o311144441122o.
.o311144441122o.
.o311111111122o.
..o3111111122o..
...o31111122o...
....o311122o....
.....oooooo.....
................"""
T['medal'] = """
................
.....oooooo.....
...oo333333oo...
..o3332222333o..
.o33244444423o..
.o32444444442o..
o3324444444423o.
o3244444444442o.
o3244444444442o.
o3324444444423o.
.o32444444442o..
.o33244444423o..
..o3332222333o..
...oo333333oo...
.....oooooo.....
................"""
T['sword'] = """
..............oo
.............o3o
............o31o
...........o31o.
..........o31o..
.........o31o...
........o31o....
.......o31o.....
..oo..o31o......
..o4oo31o.......
...o442o........
....o44o........
...o5oo4o.......
..o5o..oo.......
.o5o............
.oo............."""
T['ring'] = """
................
................
.......oo.......
......o54o......
.....o5444o.....
.....o4444o.....
......o44o......
.....o3113o.....
....o31oo13o....
...o31o..o12o...
...o3o....o2o...
...o1o....o2o...
...o1o....o2o...
....o2o..o2o....
.....o2222o.....
......oooo......"""
T['spear'] = """
.............ooo
............o33o
...........o311o
..........o3112o
.........o4112o.
........o5o22o..
.......o5o.oo...
......o5o.......
.....o5o........
....o5o.........
...o5o..........
..o5o...........
.o5o............
o5o.............
oo..............
................"""
T['labrys'] = """
................
..oo.......oo...
.o33o.oo..o33o..
.o311o44oo113o..
o3111o44o1113o..
o3111144111113o.
o31111441111113o
o3111144111113o.
o3111o44o1113o..
.o311o55o113o...
.o33o.o55o33o...
..oo...o55oo....
........o55o....
.........o55o...
..........o55o..
...........ooo..
"""
T['hammer'] = """
................
....oooooooo....
...o33333333o...
..o3111111112o..
..o3111111112o..
..o2222222222o..
...oooo55oooo...
......o55o......
......o55o......
......o55o......
......o55o......
......o55o......
......o55o......
......o44o......
......o44o......
.......oo......."""
T['medusa'] = """
..o.o.oo.o.o....
.o4o4o44o4o4o...
..o4o44444o4o...
.o44oooooooo4o..
..o4o333333o4o..
...o31111113o...
..o3155115513o..
..o3155115513o..
..o3111111113o..
..o3112222113o..
...o31111113o...
....o311113o....
.....o2222o.....
......oooo......
................
................"""
T['shield'] = """
................
....oooooooo....
...o33333333o...
..o3311111122o..
.o331144441122o.
.o311445544112o.
.o314455554412o.
.o314455554412o.
.o311445544112o.
.o311144441122o.
..o3111111122o..
...o31111122o...
....o311122o....
.....o3122o.....
......o22o......
.......oo......."""
T['helmet'] = """
................
................
.......44.......
....oooo4ooo....
...o33333332o...
..o3311111122o..
..o3111111112o..
..o3122oo2212o..
..o312o..o212o..
..o312o..o212o..
..o22o....o22o..
..ooo......ooo..
................
................
................
................"""
T['chest'] = """
................
..ooo......ooo..
.o332o....o322o.
.o3112oooo21122o
.o31111111111122o
..oo31111111122o.
....o311111122o.
....o311111122o.
....o311111122o.
....o311111122o.
....o311111122o.
....o222222222o.
....oooooooooo..
................
................
................"""
T['legs'] = """
................
....oooooooo....
....o3111112o...
....o3111112o...
....o311oo12o...
....o312oo12o...
....o312oo12o...
....o312oo12o...
....o312oo12o...
....o312oo12o...
....o312oo12o...
....o222oo22o...
....oooooooo....
................
................
................"""
T['boots'] = """
................
................
................
................
................
...ooo....ooo...
...o32o...o32o..
...o32o...o32o..
...o312o..o312o.
..o3112o.o3112o.
..o1112o.o1112o.
..o2222o.o2222o.
..ooooo..ooooo..
................
................
................"""

SYM = {  # símbolos 6x6 sobre o medalhão
    'zeus': ["..44..", ".44...", "4444..", "..44..", ".44...", "4....."],
    'poseidon': ["4.4.4.", "4.4.4.", "44444.", "..4...", "..4...", "..4..."],
    'hades': ["4...4.", "4...4.", ".444..", "..4...", "..4...", "..4..."],
    'ares': ["....4.", "...4..", "..4...", "44....", "44....", "4....."],
    'atena': [".4444.", "4.44.4", "444444", ".4444.", "..44..", ".4..4."],
    'hermes': ["44..44", ".4444.", "..44..", "..44..", ".4444.", "..44.."],
    'artemis': [".44...", "4..4..", "4...4.", "4...4.", "4..4..", ".44..."],
    'apolo': ["4.44.4", ".4444.", "444444", "444444", ".4444.", "4.44.4"],
}

def draw(template, pal, sym=None, sympal=None):
    rows = [r for r in template.strip('\n').split('\n')]
    rows = (rows + ['.' * 16] * 16)[:16]
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        r = (r + '.' * 16)[:16]
        for x, ch in enumerate(r):
            if ch == '.': continue
            if ch == 'o': im.putpixel((x, y), hexc(pal.get('o', '#1e1408')))
            elif ch in pal: im.putpixel((x, y), hexc(pal[ch]))
    if sym:
        for y, r in enumerate(sym):
            for x, ch in enumerate(r):
                if ch == '4': im.putpixel((5 + x, 5 + y), hexc(sympal))
    return im

BRZ = {'1': '#c08840', '2': '#8a5a26', '3': '#ecc27a', '4': '#a3262a', '5': '#6e4a2a'}
SCL = {'1': '#3f8f6a', '2': '#24584a', '3': '#8fd0a0', '4': '#c9c27a', '5': '#6e4a2a'}

def semente_icon():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    for y in range(16):
        for x in range(16):
            dx = (x - 7.5) / 4.7; dy = (y - 10.0) / 5.2
            d = dx * dx + dy * dy
            if d > 1: continue
            if d > 0.74: c = '#6a4610'
            else:
                t = (x - 7.5) * 0.11 + (y - 10) * 0.09
                c = '#fff3a8' if t < -0.5 else '#f2c94a' if t < 0.05 else '#d39c22' if t < 0.45 else '#a8761a'
            px[x, y] = hexc(c)
    for x, y in ((7, 9), (8, 9), (6, 10), (7, 10), (8, 10), (9, 10), (5, 11), (6, 11), (7, 11), (8, 11), (9, 11), (10, 11)):
        px[x, y] = hexc('#f4f8fb' if y < 11 else '#c9d2da')
    for x, y in ((7, 2), (7, 3), (8, 3), (8, 4)): px[x, y] = hexc('#3f8f2a')
    for x, y in ((5, 1), (6, 1), (5, 2), (6, 2), (9, 1), (10, 1), (9, 2), (10, 0)): px[x, y] = hexc('#6fcf4a')
    return im

def icons(outdir):
    os.makedirs(outdir, exist_ok=True)
    I = {}
    I['bronze'] = draw(T['ingot'], {'1': '#c08840', '2': '#8a5a26', '3': '#f0cc88'})
    I['pena_harpia'] = draw(T['feather'], {'1': '#8a7058', '2': '#5a4636', '3': '#c8b090', '4': '#d0c8b0'})
    I['chifre_minotauro'] = draw(T['horn'], {'1': '#e8dcc0', '2': '#b8a684', '3': '#fffaf0', '4': '#5a361e'})
    I['escama_hidra'] = draw(T['scale'], {'1': '#3f8f6a', '2': '#24584a', '3': '#8fd0a0'})
    I['olho_ciclope'] = draw(T['eye'], {'1': '#f4f0e6', '3': '#f4f0e6', '4': '#2f6fd0', '5': '#101010', 'o': '#5a3a2a'})
    I['semente_olimpo'] = semente_icon()
    I['oferenda_touro'] = draw(T['amphora'], {'1': '#c86a3a', '2': '#8a4420', '3': '#f0a070', '4': '#5a361e'})
    I['oferenda_pedra'] = draw(T['amphora'], {'1': '#9a9a94', '2': '#6a6a66', '3': '#cfcfc8', '4': '#3f6b33'})
    I['oferenda_pantano'] = draw(T['amphora'], {'1': '#4c8a3a', '2': '#2e5a22', '3': '#8fcf70', '4': '#c9c27a'})
    I['oferenda_forja'] = draw(T['amphora'], {'1': '#6a6a70', '2': '#404046', '3': '#a0a0a8', '4': '#ff8a1a'})
    gold = {'1': '#e2b23a', '2': '#a87a1a', '3': '#fff0a0'}
    colors = {'zeus': ('#2a3a8a', '#ffe94a'), 'poseidon': ('#1f6fa8', '#bff0ff'), 'ares': ('#8a1a1a', '#ffd0a0'), 'atena': ('#6a6a80', '#ffffff'),
              'hermes': ('#2f8a4a', '#fff0a0'), 'artemis': ('#5a3a8a', '#e8e8ff'), 'apolo': ('#d07a1a', '#fff6c0'),
              'hades': ('#3a1a4a', '#4fd6ff')}
    for g, (bg, fg) in colors.items():
        pal = dict(gold); pal['4'] = bg
        I['reliquia_' + g] = draw(T['medal'], pal, SYM[g], fg)
    I['espada_bronze'] = draw(T['sword'], dict(BRZ, **{'4': '#a3262a', '5': '#5a3a1e', '1': '#c08840', '3': '#f0cc88'}))
    I['lanca_bronze'] = draw(T['spear'], {'1': '#c08840', '2': '#8a5a26', '3': '#f0cc88', '4': '#a3262a', '5': '#7a5232'})
    I['machado_duplo'] = draw(T['labrys'], {'1': '#c8ccd4', '2': '#8a8e96', '3': '#f4f6fa', '4': '#e2b23a', '5': '#6e4a2a'})
    I['martelo_ciclope'] = draw(T['hammer'], {'1': '#8a8a86', '2': '#5a5a56', '3': '#c0c0b8', '4': '#3a6fd0', '5': '#6e4a2a'})
    I['cabeca_medusa'] = draw(T['medusa'], {'1': '#86a86c', '2': '#5a7a48', '3': '#b0d090', '4': '#4f8f3a', '5': '#fff23a'})
    I['egide'] = draw(T['shield'], {'1': '#e2b23a', '2': '#a87a1a', '3': '#fff0a0', '4': '#86a86c', '5': '#3f6b33'})
    # espadas de poder: lâmina com a cor do poder
    for k, (l1, l3) in {'fogo': ('#ff6a1a', '#ffe070'), 'gelo': ('#7fd8ff', '#f0ffff'), 'raio': ('#f6e23a', '#ffffff'), 'veneno': ('#4fbf3a', '#c8ff9a')}.items():
        I['espada_' + k] = draw(T['sword'], dict(BRZ, **{'4': '#c08840', '5': '#5a3a1e', '1': l1, '3': l3}))
    I['ouro_celestial'] = draw(T['ingot'], {'1': '#f6d64a', '2': '#c09a20', '3': '#fffbe0'})
    I['adamante'] = draw(T['ingot'], {'1': '#5a6688', '2': '#323a52', '3': '#b8a8f0'})
    gema = {'mar': ('#2ab8c8', '#b8fff8'), 'chama': ('#e8401a', '#ffc080'), 'coruja': ('#3a5ad0', '#c0d0ff'), 'vento': ('#e8f4f8', '#ffffff')}
    for k, (g, h) in gema.items():
        I['anel_' + k] = draw(T['ring'], {'1': '#e2b23a', '2': '#a87a1a', '3': '#fff0a0', '4': g, '5': h})
    OUR = {'1': '#f0cc48', '2': '#a8801a', '3': '#fff8d0', '4': '#ffffff', '5': '#6e4a2a'}
    ADA = {'1': '#56607e', '2': '#2c3246', '3': '#a898e0', '4': '#7a3ab0', '5': '#6e4a2a'}
    for mat, pal in (('bronze', BRZ), ('escamas', SCL), ('ouro', OUR), ('adamante', ADA)):
        I['capacete_' + mat] = draw(T['helmet'], pal)
        I['peitoral_' + mat] = draw(T['chest'], pal)
        I['calcas_' + mat] = draw(T['legs'], pal)
        I['botas_' + mat] = draw(T['boots'], pal)
    for k, im in I.items():
        im.save(f'{outdir}/olimpo_{k}.png')
    return list(I.keys())

def armor_textures(outdir):
    """Texturas 64x32 no layout padrão das armaduras do Minecraft."""
    os.makedirs(outdir, exist_ok=True)
    for mat, (base, dark, light, crest) in (('bronze', ('#c08840', '#7e5022', '#ecc27a', '#b3242a')),
                                            ('escamas', ('#3f8f6a', '#24584a', '#8fd0a0', '#c9c27a')),
                                            ('ouro', ('#e8c040', '#9a7416', '#fff6c8', '#ffffff')),
                                            ('adamante', ('#4c5672', '#262c3e', '#9a8ad8', '#7a3ab0'))):
        b, d, l, c = hexc(base), hexc(dark), hexc(light), hexc(crest)
        def tex(x, y):
            r = random.Random(x * 131 + y * 17 + len(mat)).random()
            if mat == 'escamas':
                col = d if ((x + (y // 2) % 2) % 2 == 0 and y % 2 == 0) else b
            else:
                col = l if y % 6 == 0 else b
            f = .92 + r * .12
            return (min(255, int(col[0] * f)), min(255, int(col[1] * f)), min(255, int(col[2] * f)), 255)
        def fill(px, x0, y0, x1, y1, color=None):
            for y in range(y0, y1):
                for x in range(x0, x1):
                    px[x, y] = color if color else tex(x, y)
        # camada 1: capacete, peitoral, ombreiras e grevas (botas)
        im = Image.new('RGBA', (64, 32), (0, 0, 0, 0)); px = im.load()
        fill(px, 0, 0, 32, 16)                    # cabeça inteira
        for x in range(9, 15):                    # abertura em T do capacete coríntio
            px[x, 11] = (0, 0, 0, 0)
        for y in range(12, 16):
            for x in (11, 12): px[x, y] = (0, 0, 0, 0)
        for x in range(8, 16):                    # borda escura em volta do rosto
            px[x, 8] = d
        fill(px, 11, 0, 13, 8, c)                 # crista no topo
        fill(px, 24, 8, 32, 10, c)                # crista descendo nas costas
        fill(px, 16, 16, 40, 32)                  # tronco
        for y in range(20, 32):                   # linhas do peitoral musculado
            px[24, y] = d; px[23, y] = d
        for x in range(20, 28):
            px[x, 25] = d
        fill(px, 40, 16, 56, 22)                  # ombreiras
        for x in range(40, 56): px[x, 21] = d
        fill(px, 0, 26, 16, 32)                   # grevas/botas
        fill(px, 8, 16, 12, 20)                   # sola
        for x in range(0, 16): px[x, 26] = l
        im.save(f'{outdir}/olimpo_{mat}_1.png')
        # camada 2: saiote de tiras (pteruges) e coxas
        im = Image.new('RGBA', (64, 32), (0, 0, 0, 0)); px = im.load()
        fill(px, 16, 16, 40, 20)
        for y in range(26, 32):
            for x in range(16, 40):
                if x % 2 == 0: px[x, y] = tex(x, y)
                else: px[x, y] = d
        fill(px, 16, 20, 40, 26)
        fill(px, 0, 16, 16, 25)
        for x in range(0, 16): px[x, 24] = d
        im.save(f'{outdir}/olimpo_{mat}_2.png')

def block_textures(outdir):
    os.makedirs(outdir, exist_ok=True)
    r = random.Random(5)
    def marble():
        im = Image.new('RGBA', (16, 16)); px = im.load()
        for y in range(16):
            for x in range(16):
                v = 228 + int(r.random() * 18) - (20 if (x + 2 * y) % 11 == 0 else 0)
                px[x, y] = (v, v - 6, v - 16, 255)
        return im, px
    side, px = marble()
    for x in range(16):  # faixa grega
        px[x, 1] = hexc('#c9a227'); px[x, 14] = hexc('#c9a227')
    key = ["oooo", "o..o", "o.oo", "o..."]
    for x0 in range(0, 16, 4):
        for yy in range(4):
            for xx in range(4):
                if key[yy][xx] == 'o': px[x0 + xx, 3 + yy] = hexc('#b08a20')
    for y in range(8, 14):
        for x in (2, 5, 10, 13): px[x, y] = (200, 192, 176, 255)
    side.save(f'{outdir}/olimpo_altar_lado.png')
    top, px = marble()
    for y in range(16):
        for x in range(16):
            dx, dy = x - 7.5, y - 7.5; d = math.hypot(dx, dy)
            if 5 < d < 6.5: px[x, y] = hexc('#d9b13a')
            if d < 3.2: px[x, y] = hexc('#ff9a1a') if d < 2 else hexc('#ffd04a')
    top.save(f'{outdir}/olimpo_altar_topo.png')
    base, px = marble()
    base.save(f'{outdir}/olimpo_altar_base.png')
    # nuvem: branca, meio transparente e fofinha
    nv = Image.new('RGBA', (16, 16)); px = nv.load()
    for y in range(16):
        for x in range(16):
            n = (math.sin(x * 0.9 + y * 0.4) + math.sin(y * 1.1 - x * 0.3)) * 0.25 + r.random() * 0.35
            v = 236 + int(n * 18)
            a = 150 + int(n * 60)
            px[x, y] = (min(255, v), min(255, v + 2), min(255, v + 6), max(110, min(215, a)))
    nv.save(f'{outdir}/olimpo_nuvem.png')
    # areia movediça: areia molhada com redemoinhos (quem pisa afunda)
    am = Image.new('RGBA', (16, 16)); px = am.load()
    for y in range(16):
        for x in range(16):
            dx, dy = x - 7.5, y - 7.5
            d = math.hypot(dx, dy); ang = math.atan2(dy, dx)
            onda = math.sin(d * 1.3 - ang * 2.0)
            n = r.random() * 0.18
            k = 0.82 + onda * 0.08 + n
            if onda > 0.75: k += 0.1
            base = (138, 112, 72)
            px[x, y] = tuple(max(0, min(255, int(c * k))) for c in base) + (255,)
    for _ in range(7):
        x, y = r.randrange(16), r.randrange(16)
        px[x, y] = (96, 76, 48, 255)
    am.save(f'{outdir}/olimpo_areia_movedica.png')

def pack_icon(path, title_color='#ffe94a'):
    S = 256; im = Image.new('RGBA', (S, S), hexc('#2a4f8a')); d = ImageDraw.Draw(im)
    for y in range(S):
        c = tuple(int(a * (1 - y / S) + b * (y / S)) for a, b in zip((40, 80, 150), (230, 160, 90))) + (255,)
        d.line([(0, y), (S, y)], fill=c)
    marble = hexc('#ece4d2'); shade = hexc('#c8bea8')
    d.polygon([(40, 96), (128, 52), (216, 96)], fill=marble, outline=shade)
    d.rectangle([40, 96, 216, 108], fill=shade)
    for x in (52, 88, 124, 160, 196):
        d.rectangle([x, 110, x + 10, 196], fill=marble); d.rectangle([x + 7, 110, x + 10, 196], fill=shade)
    d.rectangle([32, 196, 224, 210], fill=marble); d.rectangle([24, 210, 232, 222], fill=shade)
    d.polygon([(140, 10), (112, 70), (132, 70), (116, 124), (160, 56), (138, 56), (156, 10)], fill=hexc(title_color), outline=hexc('#b08a10'))
    im = im.resize((128, 128), Image.NEAREST)
    im.save(path)

if __name__ == '__main__':
    import sys
    rp = sys.argv[1]
    print(len(icons(f'{rp}/textures/items')), 'ícones')
    armor_textures(f'{rp}/textures/models/armor')
    block_textures(f'{rp}/textures/blocks')
    pack_icon(f'{rp}/pack_icon.png')
