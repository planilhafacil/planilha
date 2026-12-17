# Desenhos do Mar (Etapa 3, Poseidon): ícones da Concha, do Selo, do Tridente e do Filhote de Ceto, e o Altar do Mar.
import os, math, random
from PIL import Image
from icons import hexc
from arte_submundo import _contorno

OURO = '#e2b23a'; OURO2 = '#fff0a0'; OURO3 = '#9a7418'; AQUA = '#5ff0e0'; AQUA2 = '#d8fffa'
MAR = '#1f7f8a'; MAR2 = '#0f4a5a'; ESPUMA = '#e8fbff'


def icone_tridente():
    """Tridente de Poseidon: cabo de ouro na diagonal, a travessa e três pontas paralelas ao cabo, com farpas."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for i, (x, y) in enumerate([(1, 14), (2, 13), (3, 12), (4, 11), (5, 10), (6, 9), (7, 8), (8, 7), (9, 6)]):
        cel[(x, y)] = OURO3 if i in (2, 5) else (OURO if i % 2 else '#c8961e')
    cel[(0, 15)] = AQUA
    for x, y in ((8, 4), (9, 5), (11, 7), (12, 8)): cel[(x, y)] = OURO        # travessa
    cel[(10, 6)] = AQUA; cel[(9, 6)] = AQUA2                                    # pedra no meio
    for x, y in ((9, 3), (10, 2)): cel[(x, y)] = '#f0d060'                     # ponta de cima
    cel[(11, 1)] = OURO2
    for x, y in ((11, 5), (12, 4), (13, 3)): cel[(x, y)] = '#f0d060'           # ponta do meio (maior)
    cel[(14, 2)] = OURO2
    for x, y in ((13, 7), (14, 6)): cel[(x, y)] = '#f0d060'                    # ponta de baixo
    cel[(15, 5)] = OURO2
    for x, y in ((9, 1), (12, 2), (15, 4)): cel[(x, y)] = '#c8961e'            # farpas
    _contorno(px, cel, '#2a1a08')
    return im


def icone_concha():
    """Concha de Poseidon: um búzio grande em espiral, creme e coral, com brilho de pérola."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for y in range(16):
        for x in range(16):
            # corpo do búzio: um cone deitado que afina para a ponta (em cima à direita)
            u = (x - 3) * 0.7 + (11 - y) * 0.7   # ao longo do búzio
            v = (x - 3) * 0.7 - (11 - y) * 0.7   # largura
            if u < -1.5 or u > 12: continue
            larg = 4.6 - u * 0.33
            if abs(v) > larg: continue
            volta = int((u + 20) * 0.9) % 3   # as voltas da espiral
            c = '#f4e2c8' if volta == 0 else ('#e8c8a0' if volta == 1 else '#d8a880')
            if v > larg - 1.2: c = '#b8865a'
            cel[(x, y)] = c
    # a boca da concha (coral rosado) e a pérola
    for x, y in ((2, 11), (3, 12), (3, 11), (4, 12), (2, 12), (4, 13), (3, 13)): cel[(x, y)] = '#ff9a7a'
    for x, y in ((3, 14), (2, 13)): cel[(x, y)] = '#ff7f5a'
    cel[(5, 10)] = '#ffffff'
    for x, y in ((12, 3), (13, 2)): cel[(x, y)] = '#a87848'
    _contorno(px, cel, '#3a2010')
    for x, y in ((1, 3), (14, 9), (8, 1)): px[x, y] = hexc(AQUA)   # brilho do mar
    return im


def icone_selo():
    """Selo de Poseidon: lacre de cera azul-mar com o tridente em ouro e duas fitas embaixo."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    for i in range(5):
        for x, y in ((5 - i // 2, 10 + i), (6 - i // 2, 10 + i), (10 + i // 2, 10 + i), (9 + i // 2, 10 + i)):
            px[x, y] = hexc('#c9a227' if i < 4 else '#8a6a10')
    for y in range(14):
        for x in range(16):
            a = math.atan2(y - 6.5, x - 7.5)
            raio = 5.9 + 0.55 * math.sin(a * 7)
            d = math.hypot(x - 7.5, y - 6.5)
            if d > raio: continue
            if d > raio - 0.9: c = '#062a34'
            elif d > raio - 1.8: c = '#2fa3b0'
            else:
                t = (x - 7.5) * 0.1 + (y - 6.5) * 0.1
                c = '#1f8a9a' if t < -0.3 else '#16707e' if t < 0.3 else '#0f5664'
            px[x, y] = hexc(c)
    for j, linha in enumerate(['4.4.4', '4.4.4', '44444', '..4..', '..4..']):
        for i, ch in enumerate(linha):
            if ch == '4': px[5 + i, 4 + j] = hexc(OURO2 if j < 2 else OURO)
    return im


def icone_filhote():
    """Filhote de Ceto: serpentezinha azul em S, cabeça com olho amarelo grande e a barbatana do rabo."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for k in range(60):
        t = k / 59
        cx = 4.2 + 9.0 * t
        cy = 8.0 + 3.6 * math.sin(t * math.pi * 2.0)
        grossa = 2.3 - 1.4 * t
        for y in range(16):
            for x in range(16):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if d <= grossa:
                    ventre = (y + 0.5 - cy) > grossa * 0.35
                    cel[(x, y)] = '#e4ecc0' if ventre else ('#2f8a9a' if d < grossa - 0.7 else '#1f5f73')
    # cabeça redonda na ponta esquerda, olho grande e boquinha
    for y in range(4, 10):
        for x in range(0, 6):
            if math.hypot(x + 0.5 - 3, y + 0.5 - 6.8) <= 2.9: cel[(x, y)] = '#2f8a9a'
    cel[(2, 5)] = '#ffe46a'; cel[(3, 5)] = '#ffe46a'; cel[(2, 6)] = '#ffe46a'; cel[(3, 6)] = '#2a1000'; cel[(2, 4)] = '#ffffff'
    cel[(0, 8)] = '#7a2a3a'; cel[(1, 8)] = '#e4ecc0'
    for x, y in ((4, 3), (5, 3), (5, 2)): cel[(x, y)] = '#6fe0ff'   # barbatana da cabeça
    for x, y in ((14, 6), (15, 5), (14, 9), (15, 10), (15, 7), (15, 8)): cel[(x, y)] = '#6fe0ff'   # rabo
    _contorno(px, cel, '#08202a')
    return im


def icones(outdir):
    os.makedirs(outdir, exist_ok=True)
    I = {'tridente_poseidon': icone_tridente(), 'concha_poseidon': icone_concha(), 'selo_poseidon': icone_selo(), 'filhote_ceto': icone_filhote()}
    for k, im in I.items():
        im.save(f'{outdir}/olimpo_{k}.png')
    return list(I.keys())


def blocos(outdir):
    """Altar do Mar: mármore branco com veios azuis, faixa de ondas em ouro e o tridente aceso no topo."""
    os.makedirs(outdir, exist_ok=True)
    r = random.Random(23)
    def marmore():
        im = Image.new('RGBA', (16, 16)); px = im.load()
        for y in range(16):
            for x in range(16):
                v = 226 + int(r.random() * 16)
                veio = abs(math.sin((x * 0.7 + y * 1.3) + math.sin(y * 0.5) * 2)) < 0.12
                px[x, y] = (v - 40, v - 12, v, 255) if veio else (v - 6, v - 2, v, 255)
        return im, px
    lado, px = marmore()
    for x in range(16):
        px[x, 0] = hexc(OURO3); px[x, 15] = hexc(OURO3)
        onda = 12 + round(math.sin(x * 0.9) * 1.2)
        for y in range(onda, 15): px[x, y] = hexc(MAR if y > onda else '#2fa3b0')
        px[x, onda - 1] = hexc(ESPUMA)
    for j, linha in enumerate(['4.4.4', '4.4.4', '44444', '..4..', '..4..', '..4..', '..4..']):
        for i, ch in enumerate(linha):
            if ch == '4': px[5 + i, 2 + j] = hexc(OURO if j > 1 else OURO2)
    lado.save(f'{outdir}/olimpo_altar_mar_lado.png')
    topo, px = marmore()
    for y in range(16):
        for x in range(16):
            d = math.hypot(x - 7.5, y - 7.5)
            if 5.4 < d < 6.8: px[x, y] = hexc(OURO)
            elif d < 3.6: px[x, y] = hexc(AQUA2 if d < 1.4 else (AQUA if d < 2.6 else '#1f8a9a'))
    topo.save(f'{outdir}/olimpo_altar_mar_topo.png')
    base, px = marmore()
    for x in range(16):
        for y in range(10, 16): px[x, y] = hexc(MAR2 if (x + y) % 5 else MAR)
    base.save(f'{outdir}/olimpo_altar_mar_base.png')
    return ['olimpo_altar_mar_lado', 'olimpo_altar_mar_topo', 'olimpo_altar_mar_base']
