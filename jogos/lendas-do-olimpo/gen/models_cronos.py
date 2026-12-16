# Titã Cronos (Parte 2, Etapa 5): gigante do tempo, com foice, ampulheta e um anel de relógio nas costas.
# Frente = norte (-Z). 16 unidades = 1 bloco. Ele tem uns 5,4 blocos de altura (3 vezes o jogador).
# Versão 2 (pedido do usuário): cabelo e barba loiros e compridos, corpo musculoso com braceletes de pedras roxas,
# capa e saia escuras, pés descalços, foice com pedra roxa e a ampulheta presa numa corrente.
import math
from geo import Model
from models import segurar, GOLD

PELE = '#d9a673'; PELE2 = '#b07a4c'; PELE3 = '#ecc497'
CABELO = '#e6c46a'; CABELO2 = '#b8902e'; CABELO3 = '#f7e4a6'
METAL = '#a7adbb'; METAL2 = '#6e7484'; METAL3 = '#e4e8f0'
ROXO = '#a646ff'; ROXO2 = '#e2b8ff'
PANO = '#2b2b38'; PANO2 = '#15151d'; MANTO = '#2e2c3c'; MANTO2 = '#4a4560'
OURO2 = '#b8862a'
OLHO = '#ffd040'; LUZ = '#fff3b0'; AREIA = '#ffd27a'; VIDRO = '#bfe4ff'
LAMINA = '#c8ccd6'; LAMINA2 = '#eef4ff'; CABO = '#34303c'
FURO = (0, 0, 0, 0)

def _rasgo(w, passo=3):
    """barra rasgada de pano/cabelo (buracos na última linha)"""
    return [(x, -1, 1, 1, FURO) for x in range(0, w, passo)] + [(x + 1, -2, 1, 1, FURO) for x in range(0, w, passo * 2)]

def _fios(w, h, cor, passo=3):
    """mechas: riscos verticais num cabelo ou numa barba"""
    return [(x, 1 + (x % 4), 1, h - 3 - (x % 5), cor) for x in range(1, w - 1, passo)]

def _gema(x, y):
    """pedra roxa com brilho, para os braceletes, o cinto e a foice"""
    return [(x, y, 3, 3, ROXO), (x, y, 1, 1, ROXO2)]

def cronos():
    m = Model('geometry.olimpo.cronos', 256)
    m.bone('root', [0, 0, 0])
    # ---------------- pernas fortes e pés descalços, com uma tornozeleira de metal
    for nome, x in (('right_leg', -10), ('left_leg', 1)):
        l = m.bone(nome, [x + 4.5, 34, 0], 'root')
        l.add([x, 3, -4.5], [9, 31, 9], PELE, 'pele', decor={'north': [(4, 12, 1, 6, PELE2), (2, 14, 5, 1, PELE3)]})
        l.add([x - 0.3, 4, -4.8], [9.6, 2.5, 9.6], METAL, 'metal', decor={'north': [(3, 0, 3, 2, ROXO)]})
        l.add([x - 0.5, 0, -6.5], [10, 3, 11.5], PELE, 'pele',
              decor={'north': [(2, 0, 1, 3, PELE2), (4, 0, 1, 3, PELE2), (6, 0, 1, 3, PELE2), (8, 0, 1, 3, PELE2)], 'up': [(1, 1, 8, 2, PELE3)]})
    # ---------------- corpo: peito e barriga à mostra, cinto com fivela redonda de pedra roxa
    b = m.bone('body', [0, 40, 0], 'root')
    b.add([-13, 40, -7.5], [26, 26, 15], PELE, 'pele',
          decor={'north': [(3, 3, 8, 5, PELE3), (15, 3, 8, 5, PELE3),                 # peitoral
                           (2, 9, 10, 1, PELE2), (14, 9, 10, 1, PELE2), (12, 2, 2, 22, PELE2),
                           (8, 13, 3, 1, PELE2), (15, 13, 3, 1, PELE2), (8, 17, 3, 1, PELE2), (15, 17, 3, 1, PELE2),
                           (8, 21, 3, 1, PELE2), (15, 21, 3, 1, PELE2)],
                 'south': [(12, 2, 2, 22, PELE2), (3, 4, 7, 6, PELE3), (16, 4, 7, 6, PELE3)]})
    b.add([-13.5, 38.5, -8], [27, 4, 16], '#3a2a20', 'flat', decor={'all': [(0, 0, 27, 1, '#5a4030'), (0, 3, 27, 1, '#24180f')]})
    b.add([-3.5, 37, -9.2], [7, 7, 1.5], METAL, 'metal', decor={'north': [(0, 0, 7, 1, METAL3), (2, 2, 3, 3, ROXO), (2, 2, 1, 1, ROXO2)]})
    # ombreira grande de metal no ombro da foice (em camadas) e uma alça no outro ombro, que segura a capa
    b.add([-22, 57, -9], [11, 10, 18], METAL, 'metal',
          decor={'up': [(1, 2, 9, 1, METAL3), (1, 8, 9, 1, METAL2), (1, 14, 9, 1, METAL3)], 'all': [(0, 3, 18, 1, METAL2), (0, 6, 18, 1, METAL2)],
                 'west': [(7, 3, 3, 3, ROXO), (7, 3, 1, 1, ROXO2)]})
    for z in (-7, -2, 3):
        b.add([-19.5, 67, z], [2, 4, 2], METAL3, 'metal')                     # espinhos da ombreira
    b.add([11, 60, -8], [9, 5, 16], METAL2, 'metal', decor={'up': [(2, 6, 5, 4, METAL)]})
    # saia escura enrolada na cintura, com a barra rasgada (balança ao andar)
    d = m.bone('dress', [0, 40, 0], 'body')
    d.add([-13.5, 16, -8], [27, 23, 16], PANO, 'grad', color2=PANO2,
          decor={'north': [(10, 0, 7, 23, PANO2)] + _rasgo(27), 'all': _rasgo(27, 4)})
    d.add([-6, 12, -8.6], [12, 27, 1], PANO2, 'cloth', decor={'north': _rasgo(12) + [(0, 0, 12, 1, METAL2)]})  # faixa da frente
    # capa grande e escura, presa nos ombros, com a barra rasgada
    mt = m.bone('manto', [0, 66, 9.5], 'body')
    mt.add([-16, 4, 9.5], [32, 62, 2], MANTO, 'grad', color2=MANTO2,
           decor={'south': _rasgo(32) + [(x, 4, 1, 54, '#1c1a26') for x in (5, 11, 20, 26)] + [(x + 1, 6, 1, 50, '#5a5474') for x in (5, 11, 20, 26)], 'north': _rasgo(32)})
    mt.add([-16, 62, 7.5], [32, 4, 3], MANTO2, 'cloth', decor={'all': [(0, 0, 32, 1, METAL2)]})
    # ---------------- cabeça: titã de olhos acesos, sobrancelhas grossas
    h = m.bone('head', [0, 66, 0], 'body')
    h.add([-7, 66, -7], [14, 16, 14], PELE, 'pele',
          decor={'north': [(1, 4, 5, 2, CABELO2), (8, 4, 5, 2, CABELO2),         # sobrancelhas grossas e franzidas
                           (5, 5, 1, 1, CABELO2), (8, 5, 1, 1, CABELO2),
                           (2, 6, 4, 2, '#20180c'), (8, 6, 4, 2, '#20180c'),
                           (3, 6, 2, 2, OLHO), (9, 6, 2, 2, OLHO), (3, 6, 1, 1, LUZ), (9, 6, 1, 1, LUZ),
                           (6, 7, 2, 4, PELE2), (5, 10, 4, 1, PELE2)]})
    # cabelo loiro comprido e solto, voando para trás (balança)
    cb = m.bone('cabelo', [0, 80, 3], 'head')
    cb.add([-7.8, 79, -7.8], [15.6, 4.5, 15.6], CABELO, 'fur', inflate=.2,
           decor={'up': _fios(15, 15, CABELO3, 3), 'north': [(0, 3, 15, 1, CABELO2), (2, 4, 3, 1, CABELO), (9, 4, 4, 1, CABELO)]})
    cb.add([-8.6, 62, -6], [2, 20, 13], CABELO, 'fur', decor={'all': _fios(13, 20, CABELO2, 3) + _rasgo(13, 3)})
    cb.add([6.6, 62, -6], [2, 20, 13], CABELO, 'fur', decor={'all': _fios(13, 20, CABELO2, 3) + _rasgo(13, 3)})
    cb.add([-8.2, 60, 3.6], [16.4, 23, 8.5], CABELO, 'fur', decor={'south': _fios(16, 23, CABELO2, 2) + [(3, 2, 2, 10, CABELO3), (10, 3, 2, 8, CABELO3)]})
    cb.add([-9.5, 40, 11.6], [19, 21, 2.6], CABELO, 'fur', decor={'south': _fios(19, 21, CABELO2, 2) + _rasgo(19, 2), 'north': _rasgo(19, 2)})
    for (x, y, z, w, hh, dd) in ((-11.5, 70, 0, 3, 8, 6), (8.5, 70, 0, 3, 8, 6), (-11, 63, 2, 3, 6, 5), (8, 63, 2, 3, 6, 5),
                                 (-5, 82.5, 1, 10, 3, 9), (-3, 84, 4, 6, 3, 6)):
        cb.add([x, y, z], [w, hh, dd], CABELO, 'fur', decor={'all': [(0, 0, 1, 1, CABELO3)]})   # mechas rebeldes
    # barba loira longa e cheia (balança)
    br = m.bone('barba', [0, 70, -7.5], 'head')
    br.add([-7, 49, -9.6], [14, 20, 3.6], CABELO, 'fur', decor={'north': _fios(14, 20, CABELO2, 2) + _rasgo(14, 2) + [(4, 2, 2, 10, CABELO3)]})
    br.add([-7.6, 62, -8.5], [2, 9, 6], CABELO, 'fur')
    br.add([5.6, 62, -8.5], [2, 9, 6], CABELO, 'fur')
    br.add([-5.5, 67.5, -9.4], [11, 2.5, 1.8], CABELO2, 'fur', decor={'north': [(4, 2, 3, 1, '#3a1a10')]})  # bigode e a boca
    # coroa de ouro com raios (como um sol do tempo), por cima do cabelo
    c = m.bone('coroa', [0, 82, 0], 'head')
    c.add([-8, 82, -8], [16, 2.5, 16], GOLD, 'metal', decor={'north': [(6, 0, 3, 2, ROXO)], 'all': [(0, 2, 16, 1, OURO2)]})
    for (x, z, alt) in ((-6.5, -8.2, 3), (-3, -8.2, 4), (-0.5, -8.4, 6), (2, -8.2, 4), (5.5, -8.2, 3),
                        (-8.2, -3, 3), (7.2, -3, 3), (-8.2, 2, 3), (7.2, 2, 3)):
        c.add([x, 84.5, z], [1, alt, 1], GOLD, 'metal', decor={'up': [(0, 0, 1, 1, LUZ)]})
    # ---------------- braço direito, musculoso, com a foice gigante
    ra = m.bone('right_arm', [-15.5, 62, 0], 'body')
    ra.add([-22, 40, -4.5], [9, 22, 9], PELE, 'pele', decor={'north': [(2, 4, 5, 6, PELE3), (1, 11, 7, 1, PELE2)], 'west': [(2, 4, 5, 6, PELE3)]})
    ra.add([-22.3, 52.5, -4.8], [9.6, 2.5, 9.6], METAL2, 'metal')                                  # bracelete do braço
    ra.add([-22.5, 37.5, -5], [10, 10, 10], METAL, 'metal',                                          # bracelete grande com pedra roxa
           decor={'all': [(0, 0, 10, 1, METAL3), (0, 9, 10, 1, METAL2)], 'north': _gema(3, 3), 'west': _gema(3, 3)})
    ra.add([-21.5, 33, -4], [8, 5, 8], PELE, 'pele')
    f = segurar(m, ra, 35, [-17.5, 35.5, 0], 'foice')
    f.add([-18.5, -4, -1], [2, 96, 2], CABO, 'metal', decor={'all': [(0, 30, 2, 2, METAL3), (0, 52, 2, 2, METAL3), (0, 70, 2, 2, METAL3)]})
    f.add([-18.75, -7, -1.25], [2.5, 3, 2.5], METAL, 'metal')
    # cabeça da foice: peça de metal enfeitada, com a pedra roxa e espinhos para trás
    f.add([-20.5, 86, -2], [6, 8, 4], METAL, 'metal', decor={'north': _gema(1, 2) + [(0, 0, 6, 1, METAL3)], 'south': _gema(1, 2)})
    f.add([-18.75, 94, -0.75], [1.5, 5, 1.5], METAL3, 'metal')
    f.add([-14.5, 91, -0.75], [6, 1.5, 1.5], METAL3, 'metal')
    f.add([-14.5, 87, -0.75], [4, 1.5, 1.5], METAL3, 'metal')
    # lâmina comprida e curva: sai da cabeça para o lado e vai descendo, cada vez mais fina
    for i in range(22):
        s = i / 21
        x = -20.5 - i * 2.1
        y = 93 - s ** 1.6 * 24
        alt = 7.5 - s * 5.5
        f.add([round(x - 2.8, 2), round(y - alt, 2), -1], [2.8, round(alt, 2), 2], LAMINA, 'metal', decor={'all': [(0, 0, 2, 1, LAMINA2)]})
        f.add([round(x - 2.8, 2), round(y - alt - 0.8, 2), -1.2], [2.8, 0.8, 2.4], LAMINA2, 'glow')   # fio brilhando
    # ---------------- braço esquerdo, musculoso, com a ampulheta pendurada numa corrente
    la = m.bone('left_arm', [15.5, 62, 0], 'body')
    la.add([13, 40, -4.5], [9, 22, 9], PELE, 'pele', decor={'north': [(2, 4, 5, 6, PELE3), (1, 11, 7, 1, PELE2)], 'east': [(2, 4, 5, 6, PELE3)]})
    la.add([12.7, 52.5, -4.8], [9.6, 2.5, 9.6], METAL2, 'metal')
    la.add([12.5, 37.5, -5], [10, 10, 10], METAL, 'metal',
           decor={'all': [(0, 0, 10, 1, METAL3), (0, 9, 10, 1, METAL2)], 'north': _gema(3, 3), 'east': _gema(3, 3)})
    la.add([13.5, 33, -4], [8, 5, 8], PELE, 'pele')
    a = m.bone('ampulheta', [17.5, 34, -1], 'left_arm')
    for i, y in enumerate((31.5, 29, 26.5)):                                    # elos da corrente
        if i % 2 == 0: a.add([17, y, -1.5], [1, 2.5, 1], METAL3, 'metal')
        else: a.add([16.75, y, -1.25], [1.5, 2.5, 0.5], METAL, 'metal')
    a.add([13.5, 25, -4], [8, 1.5, 6], METAL, 'metal', decor={'north': [(3, 0, 2, 1, ROXO)]})
    a.add([13.5, 11.5, -4], [8, 1.5, 6], METAL, 'metal', decor={'north': [(3, 0, 2, 1, ROXO)]})
    for x, z in ((13.5, -4), (20.5, -4), (13.5, 1), (20.5, 1)):
        a.add([x, 13, z], [1, 12, 1], METAL2, 'metal')
    a.add([14.75, 19.5, -2.75], [5.5, 5.5, 3.5], VIDRO, 'flat', decor={'all': [(1, 0, 3, 1, AREIA)]})      # bulbo de cima
    a.add([17, 18.5, -1.25], [1, 1, 0.5], AREIA, 'glow')                                                   # areia caindo
    a.add([14.75, 13, -2.75], [5.5, 5.5, 3.5], VIDRO, 'flat', decor={'all': [(0, 2, 5, 3, AREIA), (1, 1, 3, 1, AREIA)]})  # bulbo de baixo
    # ---------------- anel de relógio dourado nas costas (gira devagar) e os ponteiros (giram mais rápido)
    an = m.bone('anel', [0, 66, 17], 'body')
    R = 22
    for i in range(36):
        ang = i / 36 * math.pi * 2
        x, y = math.sin(ang) * R, math.cos(ang) * R
        if i % 3 == 0:  # marca das horas (maior e acesa)
            an.add([round(x - 1.5, 2), round(66 + y - 1.5, 2), 16], [3, 3, 1.5], OLHO, 'glow', decor={'all': [(1, 1, 1, 1, LUZ)]})
        else:
            an.add([round(x - 1, 2), round(66 + y - 1, 2), 16.25], [2, 2, 1], GOLD, 'metal')
    pt = m.bone('ponteiros', [0, 66, 17], 'anel')
    pt.add([-0.75, 66, 17.5], [1.5, 17, 1], GOLD, 'metal', decor={'all': [(0, 0, 1, 2, LUZ)]})
    pt.add([-0.75, 66, 17.6], [12, 1.5, 1], OURO2, 'metal')
    pt.add([-1.5, 64.5, 17.2], [3, 3, 1.4], OLHO, 'glow')
    return m, {'walk': 'biped', 'arms_static': True, 'ritmo': 0.45,
               'gira': {'anel': ('z', 10), 'ponteiros': ('z', -70)}}

ALL_CRONOS = {'cronos': cronos}
