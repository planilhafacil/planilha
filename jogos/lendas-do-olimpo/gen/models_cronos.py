# Titã Cronos (Parte 2, Etapa 5): gigante do tempo, com foice, ampulheta e um anel de relógio nas costas.
# Frente = norte (-Z). 16 unidades = 1 bloco. Ele tem uns 5,4 blocos de altura (3 vezes o jogador).
import math
from geo import Model
from models import segurar, GOLD

PELE = '#c4a27c'; PELE2 = '#a8845e'
ROBE = '#1b2546'; ROBE2 = '#0e1430'; MANTO = '#2a1a40'
OURO2 = '#b8862a'; BRANCO = '#ece8e0'; BRANCO2 = '#c8c2b8'
OLHO = '#ffcc33'; LUZ = '#fff3b0'; AREIA = '#ffd27a'; VIDRO = '#bfe4ff'
LAMINA = '#d8dce4'; LAMINA2 = '#f4f8ff'; CABO = '#3a2a1e'
ESTRELA = '#ffe9a0'

def _estrelas(w, h, n, seed):
    """pontinhos de estrela espalhados num pano (sempre os mesmos)"""
    out = []
    for i in range(n):
        x = (i * 7 + seed * 3) % max(1, w - 1)
        y = (i * 11 + seed * 5) % max(1, h - 1)
        out.append((x, y, 1, 1, ESTRELA))
    return out

def cronos():
    m = Model('geometry.olimpo.cronos', 256)
    m.bone('root', [0, 0, 0])
    # ---------------- pernas (com caneleiras de ouro e sandálias)
    for nome, x in (('right_leg', -10), ('left_leg', 1)):
        l = m.bone(nome, [x + 4.5, 34, 0], 'root')
        l.add([x, 4, -4.5], [9, 30, 9], PELE, 'pele')
        l.add([x - 0.4, 8, -4.9], [9.8, 13, 9.8], GOLD, 'metal', decor={'north': [(4, 1, 2, 11, OURO2)], 'all': [(0, 0, 9, 1, OURO2)]})
        l.add([x - 0.5, 0, -6], [10, 4, 11], '#5a3a22', 'flat', decor={'up': [(1, 1, 8, 1, GOLD)], 'north': [(2, 0, 1, 4, GOLD), (6, 0, 1, 4, GOLD)]})
    # ---------------- corpo: túnica azul-noite com estrelas, peitoral de ouro com a ampulheta
    b = m.bone('body', [0, 40, 0], 'root')
    b.add([-12, 40, -7], [24, 26, 14], ROBE, 'cloth', decor={'all': _estrelas(24, 26, 14, 1)})
    b.add([-11, 47, -7.8], [22, 17, 1], GOLD, 'metal',
          decor={'north': [(0, 0, 22, 1, OURO2), (0, 16, 22, 1, OURO2),
                           # ampulheta gravada no peito
                           (7, 3, 8, 1, OURO2), (8, 4, 6, 1, '#6a4a1a'), (9, 5, 4, 1, '#6a4a1a'), (10, 6, 2, 2, AREIA),
                           (9, 8, 4, 1, '#6a4a1a'), (8, 9, 6, 2, AREIA), (7, 11, 8, 1, OURO2)]})
    b.add([-12.5, 38.5, -7.5], [25, 4, 15], GOLD, 'metal', decor={'north': [(10, 1, 5, 2, '#3a6ad0')]})
    # ombreiras grandes
    for x in (-18, 10):
        b.add([x, 59, -8], [8, 7, 16], GOLD, 'metal', decor={'up': [(1, 2, 6, 1, OURO2), (1, 12, 6, 1, OURO2)], 'all': [(0, 6, 16, 1, OURO2)]})
        b.add([x + 2, 66, -2], [4, 2, 4], OURO2, 'metal')
    # saia da túnica (balança ao andar)
    d = m.bone('dress', [0, 40, 0], 'body')
    d.add([-12.5, 20, -7.5], [25, 19, 15], ROBE, 'grad', color2=ROBE2,
          decor={'north': [(11, 0, 3, 19, ROBE2)] + _estrelas(25, 17, 10, 4), 'all': [(0, 17, 25, 2, GOLD)]})
    # capa comprida, roxa, com estrelas
    mt = m.bone('manto', [0, 66, 7.5], 'body')
    mt.add([-13, 12, 7.5], [26, 54, 2], MANTO, 'grad', color2=ROBE2, decor={'south': _estrelas(26, 50, 22, 7), 'north': [(0, 0, 26, 2, GOLD)]})
    # ---------------- cabeça: velho titã de cabelo e barba brancos, olhos de ouro
    h = m.bone('head', [0, 66, 0], 'body')
    h.add([-7, 66, -7], [14, 16, 14], PELE, 'pele',
          decor={'north': [(2, 4, 4, 1, BRANCO), (8, 4, 4, 1, BRANCO),          # sobrancelhas
                           (2, 6, 4, 2, '#20180c'), (8, 6, 4, 2, '#20180c'),
                           (3, 6, 2, 2, OLHO), (9, 6, 2, 2, OLHO), (3, 6, 1, 1, LUZ), (9, 6, 1, 1, LUZ),
                           (6, 7, 2, 4, PELE2), (1, 2, 12, 1, PELE2)]})
    h.add([-7.4, 67, 3.6], [14.8, 15.4, 3.8], BRANCO, 'fur')                      # cabelo atrás
    h.add([-7.5, 80, -7.4], [15, 3, 14.8], BRANCO, 'fur', inflate=.1)            # cabelo em cima
    h.add([-7.6, 70, -5], [1.2, 11, 9], BRANCO, 'fur')                           # cabelo dos lados
    h.add([6.4, 70, -5], [1.2, 11, 9], BRANCO, 'fur')
    # barba comprida (balança)
    br = m.bone('barba', [0, 70, -7.5], 'head')
    br.add([-6.5, 52, -9], [13, 17, 3], BRANCO, 'fur',
          decor={'north': [(0, 16, 2, 1, (0, 0, 0, 0)), (11, 16, 2, 1, (0, 0, 0, 0)), (5, 16, 3, 1, (0, 0, 0, 0)),
                           (3, 4, 1, 9, BRANCO2), (9, 4, 1, 9, BRANCO2), (6, 7, 1, 8, BRANCO2)]})
    br.add([-5, 68, -8.6], [10, 2, 1.6], BRANCO, 'fur', decor={'north': [(4, 1, 2, 1, '#6a3a2a')]})  # bigode
    # coroa de ouro com raios (como um sol do tempo)
    c = m.bone('coroa', [0, 82, 0], 'head')
    c.add([-7.6, 81.5, -7.6], [15.2, 2.5, 15.2], GOLD, 'metal', decor={'north': [(6, 0, 3, 2, '#3a6ad0')], 'all': [(0, 2, 15, 1, OURO2)]})
    for (x, z, alt) in ((-6.5, -7.8, 3), (-3, -7.8, 4), (0.5 - 1, -8.0, 6), (2, -7.8, 4), (5.5, -7.8, 3),
                        (-7.8, -3, 3), (6.8, -3, 3), (-7.8, 2, 3), (6.8, 2, 3), (-3, 6.8, 3), (2, 6.8, 3)):
        c.add([x, 84, z], [1, alt, 1], GOLD, 'metal', decor={'up': [(0, 0, 1, 1, LUZ)]})
    # ---------------- braço direito com a foice gigante
    ra = m.bone('right_arm', [-14, 62, 0], 'body')
    ra.add([-20, 40, -4], [8, 22, 8], PELE, 'pele')
    ra.add([-20.4, 40, -4.4], [8.8, 9, 8.8], GOLD, 'metal', decor={'all': [(0, 0, 8, 1, OURO2), (0, 8, 8, 1, OURO2)]})
    ra.add([-19.5, 35, -3.5], [7, 5, 7], PELE, 'pele')
    f = segurar(m, ra, 35, [-16, 37.5, 0], 'foice')
    f.add([-17, -4, -1], [2, 92, 2], CABO, 'wood', decor={'all': [(0, 40, 2, 3, GOLD), (0, 60, 2, 2, GOLD), (0, 88, 2, 2, GOLD)]})
    f.add([-17.5, 84, -1.5], [3, 5, 3], GOLD, 'metal')                                       # anel de ouro onde a lâmina prende
    # lâmina curva: sai do topo do cabo para o lado e vai descendo, cada vez mais fina
    for i in range(15):
        s = i / 14
        x = -18 - i * 2.05
        y = 88 - s * s * 16
        alt = 6 - s * 3.6
        f.add([round(x - 2.8, 2), round(y - alt, 2), -1], [2.8, round(alt, 2), 2], LAMINA, 'metal', decor={'all': [(0, 0, 2, 1, LAMINA2)]})
        f.add([round(x - 2.8, 2), round(y - alt - 0.8, 2), -1.2], [2.8, 0.8, 2.4], LUZ, 'glow')   # fio brilhando
    f.add([-17.5, -6, -1.5], [3, 3, 3], GOLD, 'metal')
    # ---------------- braço esquerdo com a ampulheta
    la = m.bone('left_arm', [14, 62, 0], 'body')
    la.add([12, 40, -4], [8, 22, 8], PELE, 'pele')
    la.add([11.6, 40, -4.4], [8.8, 9, 8.8], GOLD, 'metal', decor={'all': [(0, 0, 8, 1, OURO2), (0, 8, 8, 1, OURO2)]})
    la.add([12.5, 35, -3.5], [7, 5, 7], PELE, 'pele')
    a = segurar(m, la, 25, [16, 37, 0], 'ampulheta')
    a.add([11.5, 34, -3.5], [9, 1.5, 7], GOLD, 'metal')
    a.add([11.5, 20.5, -3.5], [9, 1.5, 7], GOLD, 'metal')
    for x, z in ((11.5, -3.5), (19.5, -3.5), (11.5, 2.5), (19.5, 2.5)):
        a.add([x, 22, z], [1, 12, 1], OURO2, 'metal')
    a.add([12.75, 28.5, -2.25], [6.5, 5.5, 4.5], VIDRO, 'flat', decor={'all': [(1, 0, 4, 1, AREIA)]})      # bulbo de cima
    a.add([15.25, 27.5, 0], [1.5, 1, 0.5], AREIA, 'glow')                                                  # areia caindo
    a.add([12.75, 22, -2.25], [6.5, 5.5, 4.5], VIDRO, 'flat', decor={'all': [(0, 2, 6, 3, AREIA), (1, 1, 4, 1, AREIA)]})  # bulbo de baixo
    # ---------------- anel de relógio dourado nas costas (gira devagar) e os ponteiros (giram mais rápido)
    an = m.bone('anel', [0, 66, 13], 'body')
    R = 21
    for i in range(36):
        ang = i / 36 * math.pi * 2
        x, y = math.sin(ang) * R, math.cos(ang) * R
        if i % 3 == 0:  # marca das horas (maior e acesa)
            an.add([round(x - 1.5, 2), round(66 + y - 1.5, 2), 12], [3, 3, 1.5], OLHO, 'glow', decor={'all': [(1, 1, 1, 1, LUZ)]})
        else:
            an.add([round(x - 1, 2), round(66 + y - 1, 2), 12.25], [2, 2, 1], GOLD, 'metal')
    pt = m.bone('ponteiros', [0, 66, 13], 'anel')
    pt.add([-0.75, 66, 13.5], [1.5, 17, 1], GOLD, 'metal', decor={'all': [(0, 0, 1, 2, LUZ)]})
    pt.add([-0.75, 66, 13.6], [12, 1.5, 1], OURO2, 'metal')
    pt.add([-1.5, 64.5, 13.2], [3, 3, 1.4], OLHO, 'glow')
    return m, {'walk': 'biped', 'arms_static': True, 'ritmo': 0.45,
               'gira': {'anel': ('z', 10), 'ponteiros': ('z', -70)}}

ALL_CRONOS = {'cronos': cronos}
