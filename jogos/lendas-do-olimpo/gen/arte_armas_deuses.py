# Armas dos 5 deuses do sorteio: os ícones (16x16, pintados pixel a pixel aqui, nada copiado) e os modelos da
# Lança de Atena e da flecha de prata voando (o mesmo 3D da mão, deitado com a ponta para a frente).
import os, math
from PIL import Image
from icons import hexc
from arte_submundo import _contorno
from geo import Model
import armas3d as A3

OURO = '#e2b23a'; OURO2 = '#fff0a0'; OURO3 = '#9a7418'


def _diag(cel, de, ate, cores):
    """Linha na diagonal (de baixo/esquerda para cima/direita), uma cor por passo (repete a última)."""
    (x0, y0), (x1, y1) = de, ate
    n = max(abs(x1 - x0), abs(y1 - y0))
    for i in range(n + 1):
        x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
        cel[(x, y)] = cores[min(i, len(cores) - 1)] if isinstance(cores, (list, tuple)) else cores


def icone_espada_ares():
    """Espada de Ares: lâmina de ferro escuro com o fio claro e o sulco vermelho, guarda de chifres vermelha,
    cabo vermelho-escuro e o pomo de ouro."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for i in range(9):                       # lâmina: 3 fileiras (fio claro, sulco vermelho, ferro escuro)
        x, y = 5 + i, 10 - i
        cel[(x, y - 1)] = '#c9c2c6'
        cel[(x, y)] = '#9a1a14' if 1 <= i <= 6 else '#7a7478'
        cel[(x + 1, y)] = '#5e5a60'
    cel[(14, 1)] = '#e8e2e6'; cel[(14, 2)] = '#c9c2c6'; cel[(15, 0)] = '#ffffff'
    # guarda com chifres curvos
    for x, y in ((2, 8), (3, 9), (4, 10), (5, 11), (6, 12), (7, 13)): cel[(x, y)] = '#9a1a14'
    for x, y in ((2, 7), (7, 14)): cel[(x, y)] = '#c0392b'
    cel[(4, 10)] = '#ff4a3a'                  # rubi no meio da guarda
    # cabo e pomo
    for x, y in ((3, 12), (2, 13)): cel[(x, y)] = '#5a0c0c'
    cel[(1, 14)] = OURO; cel[(0, 15)] = OURO2
    _contorno(px, cel, '#1a0606')
    return im


def icone_lanca_atena():
    """Lança de Atena: haste clara de oliveira na diagonal, anéis de ouro, ponta de ouro comprida e a corujinha."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    _diag(cel, (0, 15), (10, 5), ['#b8a47a', '#d8c8a0', '#d8c8a0', OURO, '#d8c8a0', '#e6d8b4', '#d8c8a0', '#e6d8b4', '#d8c8a0', OURO, '#8a8a92'])
    cel[(3, 11)] = '#6a9a3a'; cel[(5, 11)] = '#6a9a3a'      # folhas de oliva
    # ponta de ouro (losango comprido)
    for x, y in ((11, 4), (12, 3), (13, 2), (14, 1)): cel[(x, y)] = OURO
    for x, y in ((11, 3), (12, 2), (13, 1)): cel[(x, y)] = OURO2
    for x, y in ((12, 4), (13, 3)): cel[(x, y)] = OURO3
    cel[(15, 0)] = '#fff8d0'
    # corujinha na base da ponta: corpo cinza e o olho amarelo
    cel[(9, 5)] = '#8a8a92'; cel[(10, 6)] = '#b0b0b8'; cel[(10, 4)] = '#6a6a72'; cel[(9, 4)] = '#ffd23a'
    _contorno(px, cel, '#2a2010')
    return im


def icone_caduceu():
    """Caduceu de Hermes: bastão de ouro, as duas serpentes verdes enroladas, a esfera e as asas brancas no alto."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    _diag(cel, (2, 14), (11, 5), [OURO3, OURO, OURO, OURO2, OURO, OURO, OURO2, OURO, OURO, OURO2])
    # serpentes: uma de cada lado do bastão, cruzando
    for i, (x, y) in enumerate(((3, 11), (5, 12), (6, 9), (8, 10), (9, 7), (10, 8))):
        cel[(x, y)] = '#4ab85a' if i % 2 == 0 else '#2a8a4a'
    for x, y in ((4, 12), (5, 10), (7, 11), (7, 8), (8, 8)): cel[(x, y)] = '#3a9a4a'
    cel[(9, 6)] = '#2a8a4a'; cel[(11, 7)] = '#4ab85a'; cel[(11, 6)] = '#ffd23a'   # cabeças e o olho
    # esfera e asas
    cel[(12, 4)] = OURO2; cel[(12, 3)] = OURO; cel[(13, 4)] = OURO
    for x, y in ((10, 2), (11, 1), (10, 3), (9, 2)): cel[(x, y)] = '#ffffff'
    for x, y in ((14, 5), (15, 6), (13, 6), (14, 6)): cel[(x, y)] = '#ffffff'
    cel[(11, 2)] = '#dfe6f2'; cel[(14, 4)] = '#dfe6f2'
    _contorno(px, cel, '#1e2a12')
    return im


def icone_arco_prata():
    """Arco de Prata de Ártemis: o arco curvo de prata com pontas lilás, a lua no meio e a corda que brilha."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    # o arco: um quarto de círculo do alto (direita) até embaixo (esquerda), curvado para cima/esquerda
    pts = []
    for i in range(23):
        a = math.radians(-8 + i * (106 / 22))
        x = round(13.2 - math.cos(a) * 12.0); y = round(13.2 - math.sin(a) * 12.0)
        pts.append((x, y))
    for i, q in enumerate(pts):
        if 0 <= q[0] < 16 and 0 <= q[1] < 16:
            cel[q] = '#f4f6ff' if i in (10, 11, 12) else ('#b8c4e0' if i % 3 else '#dfe6f2')
    for q in pts[:2] + pts[-2:]:
        if 0 <= q[0] < 16 and 0 <= q[1] < 16: cel[q] = '#c8a0ff'   # pontas lilás
    cel[(4, 4)] = '#ffffff'; cel[(5, 5)] = '#e8ecff'                # lua crescente no meio
    # a corda: reta de uma ponta à outra, brilhando
    a, b = pts[0], pts[-1]
    n = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
    for i in range(1, n):
        q = (round(a[0] + (b[0] - a[0]) * i / n), round(a[1] + (b[1] - a[1]) * i / n))
        if q not in cel: cel[q] = '#a8b8ff' if i % 2 else '#d8e0ff'
    _contorno(px, cel, '#1a1a30')
    for x, y in ((14, 2), (12, 5)): px[x, y] = hexc('#c8d4ff')   # brilho de prata
    return im


def icone_lira():
    """Lira de Apolo: caixa de ouro embaixo, os dois braços curvos subindo, a travessa no alto e as cordas claras."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    cel = {}
    for x in range(4, 12):                    # caixa de som
        cel[(x, 13)] = OURO3; cel[(x, 12)] = OURO
    for x in range(5, 11): cel[(x, 14)] = OURO3
    cel[(7, 12)] = '#7a4a10'; cel[(8, 12)] = '#7a4a10'
    for s in (-1, 1):                         # braços curvos (abrem e voltam a fechar como chifres)
        for y, dx in ((11, 3.5), (10, 4.5), (9, 5.2), (8, 5.6), (7, 5.6), (6, 5.2), (5, 4.6), (4, 4.6), (3, 5.2), (2, 6.0)):
            x = round(7.5 + s * dx)
            cel[(x, y)] = OURO2 if s < 0 and y in (7, 8) else OURO
        cel[(round(7.5 + s * 6.8), 1)] = '#ffd23a'
    for x in range(3, 13): cel[(x, 4)] = '#c8961e'   # travessa
    for x in (6, 7, 8, 9):                     # cordas
        for y in range(5, 12): cel[(x, y)] = '#f4f2ff' if y % 2 else '#fff6d0'
    _contorno(px, cel, '#3a2406')
    for x, y in ((1, 9), (14, 7)): px[x, y] = hexc('#fff0a0')   # notinhas de brilho
    return im


ICONES = {'espada_ares': icone_espada_ares, 'lanca_atena': icone_lanca_atena, 'caduceu_hermes': icone_caduceu,
          'arco_artemis': icone_arco_prata, 'lira_apolo': icone_lira}


def icones(outdir):
    os.makedirs(outdir, exist_ok=True)
    for k, f in ICONES.items():
        f().save(f'{outdir}/olimpo_{k}.png')
    return list(ICONES)


# ------------------------------------------------------------------ voando (o script move, vira e inclina)
def lanca_voadora():
    """A Lança de Atena arremessada: o mesmo 3D da mão, deitado com a ponta para a frente (-z), pelo meio."""
    m = Model('geometry.olimpo.lanca_voadora', 64)
    m.bone('root', [0, 0, 0])
    g = m.bone('giro', [0, 8, 0], 'root')
    l3 = m.bone('lanca3d', [0, 8, 0], 'giro', rotation=[90, 0, 0])
    A3.lanca_atena(l3, [0, 8, 0], 0.85, plano='z', baixo=15, cima=15)
    return m, {'voo': 0}


def flecha_prata():
    """A flecha de prata de Ártemis: a mesma da corda do arco, deitada com a ponta para a frente."""
    m = Model('geometry.olimpo.flecha_prata', 32)
    m.bone('root', [0, 0, 0])
    g = m.bone('giro', [0, 8, 0], 'root')
    f3 = m.bone('flecha3d', [0, 8, 0], 'giro', rotation=[90, 0, 0])
    A3.flecha_prata(f3, [0, 7, 0], 1.0)
    return m, {'voo': 0}


ALL_ARMAS = {'lanca_voadora': lanca_voadora, 'flecha_prata': flecha_prata}


if __name__ == '__main__':
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else 'icones_armas.png'
    W = Image.new('RGBA', (len(ICONES) * 144, 144), (60, 60, 70, 255))
    for i, f in enumerate(ICONES.values()):
        W.alpha_composite(f().resize((128, 128), Image.NEAREST), (i * 144 + 8, 8))
    W.save(out)
