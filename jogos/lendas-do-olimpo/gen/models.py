# Modelos das criaturas de "Lendas do Olimpo". Frente = norte (-Z). 16 unidades = 1 bloco.
from geo import Model
import armas3d as A3
from anims_deuses import arma as angulo_arma

BRONZE = '#b5813f'; BONE = '#e3dcc8'; LEATHER = '#6b4423'; WOOD = '#6e4a2a'; GOLD = '#d9b13a'
DARK = '#140d06'

def segurar(m, braco, ang, mao, nome, incl=0, abre=0):
    """Inclina o braço 'ang' graus para frente (e 'abre' graus para fora do corpo) e cria, na mão, um osso para a arma.
    O osso desfaz a inclinação do braço, então a arma fica em pé (ou inclinada 'incl' graus para frente)
    e passa por dentro da mão: o monstro segura a arma de verdade."""
    braco.rotation = [-ang, 0, abre]
    return m.bone(nome, mao, braco.name, rotation=[ang + incl, 0, -abre])

def hoplita():
    m = Model('geometry.olimpo.hoplita', 64)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    b.add([-4, 12, -2], [8, 12, 4], BONE, 'bone')
    b.add([-4, 15, -2], [8, 9, 4], BRONZE, 'metal', inflate=.45, decor={'north': [(3, 2, 2, 1, '#e8b766'), (1, 5, 6, 1, '#8a5e2a')]})
    b.add([-4, 10, -2], [8, 3, 4], LEATHER, 'cloth', inflate=.55, decor={'all': [(0, 2, 8, 1, '#a3262a')]})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], BONE, 'bone', decor={'north': [(1, 4, 2, 2, DARK), (5, 4, 2, 2, DARK), (2, 5, 1, 1, '#ff3020'), (5, 5, 1, 1, '#ff3020'), (3, 6, 2, 1, '#3b2f22'), (2, 7, 4, 1, '#bdb49a')]})
    h.add([-4, 28, -4], [8, 4, 8], BRONZE, 'metal', inflate=.6, decor={'north': [(3, 2, 2, 2, '#7a5020')]})
    h.add([-4, 25, -4], [2, 3, 1], BRONZE, 'metal', inflate=.6)
    h.add([2, 25, -4], [2, 3, 1], BRONZE, 'metal', inflate=.6)
    m.bone('crista', [0, 32.6, 0], 'head').add([-0.5, 32.6, -5], [1, 4, 10], '#b3242a', 'fur')
    ra = m.bone('right_arm', [-5, 22, 0], 'body')
    ra.add([-6, 12, -1], [2, 12, 2], BONE, 'bone')
    ra.add([-7, 20, -2], [3, 3, 4], BRONZE, 'metal')
    la = m.bone('left_arm', [5, 22, 0], 'body')
    la.add([4, 12, -1], [2, 12, 2], BONE, 'bone')
    la.add([4, 20, -2], [3, 3, 4], BRONZE, 'metal')
    lc = segurar(m, ra, 25, [-5, 13, 0], 'lanca')
    A3.lanca(lc, [-5, 13, 0], 1.0, plano='x', baixo=8.5, cima=16)
    es = segurar(m, la, 20, [5, 13, 0], 'escudo')
    A3.aspis(es, [5, 16, -2.2], r=6.0)
    for side, x in (('right_leg', -3), ('left_leg', 1)):
        l = m.bone(side, [x + 1, 12, 0], 'body')
        l.add([x, 0, -1], [2, 12, 2], BONE, 'bone')
        l.add([x - .5, 2, -1.5], [3, 6, 3], BRONZE, 'metal')
    return m, {'walk': 'biped', 'arms_static': True}

def centauro():
    m = Model('geometry.olimpo.centauro', 128)
    COAT = '#7a4e2c'; SKIN = '#d39b6a'; HAIR = '#3b2616'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 14, 0], 'root')
    b.add([-5, 12, -9], [10, 10, 20], COAT, 'fur', decor={'down': [(2, 2, 6, 16, '#9a6a42')]})
    t = m.bone('tail', [0, 20, 11], 'body', rotation=[30, 0, 0])
    t.add([-1.5, 9, 11], [3, 11, 2], '#2e1f14', 'fur')
    for name, x, z in (('leg_fl', -5, -8), ('leg_fr', 2, -8), ('leg_bl', -5, 6), ('leg_br', 2, 6)):
        l = m.bone(name, [x + 1.5, 13, z + 1.5], 'body')
        l.add([x, 2, z], [3, 11, 3], COAT, 'fur')
        l.add([x, 0, z], [3, 2, 3], '#2a2018', 'flat', inflate=.2)
    to = m.bone('torso', [0, 22, -7.5], 'body')
    to.add([-4, 21, -10], [8, 11, 5], SKIN, 'tronco', decor={'north': [(0, 1, 2, 1, LEATHER), (2, 2, 2, 1, LEATHER), (4, 3, 2, 1, LEATHER), (6, 4, 2, 1, LEATHER), (0, 9, 8, 2, '#3d6b45')]})
    to.add([1, 24, -5.2], [3, 9, 3], LEATHER, 'cloth')
    to.add([1.5, 33, -4.7], [2, 2, 2], '#f0ece0', 'feather')
    h = m.bone('head', [0, 32, -7.5], 'torso')
    h.add([-3.5, 32, -11], [7, 7, 7], SKIN, 'pele', decor={'north': [(1, 3, 2, 1, '#f0f0f0'), (2, 3, 1, 1, '#2b2b55'), (4, 3, 2, 1, '#f0f0f0'), (4, 3, 1, 1, '#2b2b55'), (3, 4, 1, 1, '#b07a50')]})
    h.add([-3.5, 37, -11], [7, 2, 7], HAIR, 'fur', inflate=.3)
    m.bone('cabelo', [0, 38, -4.6], 'head').add([-3.5, 33, -4.6], [7, 5, 1], HAIR, 'fur', inflate=.3)
    h.add([-2.5, 31, -11.5], [5, 3, 1], HAIR, 'fur', inflate=.2)
    h.add([-3.5, 36.5, -11], [7, 1, 7], '#4d7a2b', 'feather', inflate=.45)
    for name, x, piv in (('right_arm', -7, -5.5), ('left_arm', 4, 5.5)):
        a = m.bone(name, [piv, 31, -7.5], 'torso')
        a.add([x, 21, -9], [3, 11, 3], SKIN, 'pele')
        a.add([x, 21, -9], [3, 3, 3], LEATHER, 'cloth', inflate=.25)
    ar = segurar(m, a, 30, [5.5, 22.5, -7.5], 'arco')
    A3.arco(ar, [5.5, 22.5, -7.5], 0.8, plano='z')
    return m, {'walk': 'quad', 'arms': True, 'tail': 'tail'}

def aracne():
    m = Model('geometry.olimpo.aracne', 64)
    CH = '#2b1d35'; VI = '#7d4aa8'; SK = '#b8a9c9'
    m.bone('root', [0, 0, 0])
    ab = m.bone('abdomen', [0, 9, 4], 'root')
    ab.add([-6, 5, 3], [12, 10, 13], CH, 'chitin', decor={'up': [(4, 2, 4, 3, VI), (5, 5, 2, 3, VI), (4, 8, 4, 3, VI)], 'south': [(4, 3, 4, 4, VI)]})
    th = m.bone('thorax', [0, 8, 0], 'root')
    th.add([-4, 5, -5], [8, 6, 9], CH, 'chitin')
    to = m.bone('torso', [0, 11, -3], 'thorax')
    to.add([-3, 11, -5], [6, 9, 4], SK, 'tronco')
    to.add([-3, 11, -5], [6, 4, 4], '#4a2c5e', 'cloth', inflate=.3)
    h = m.bone('head', [0, 20, -3], 'torso')
    h.add([-3, 20, -6], [6, 6, 6], SK, 'pele', decor={'north': [(1, 3, 1, 1, '#ff2a2a'), (4, 3, 1, 1, '#ff2a2a'), (2, 2, 1, 1, '#ff2a2a'), (3, 2, 1, 1, '#ff2a2a'), (2, 5, 2, 1, '#3a1d2e')]})
    h.add([-3, 24, -6], [6, 2, 6], '#16101c', 'fur', inflate=.35)
    m.bone('cabelo', [0, 24, -0.6], 'head').add([-3, 15, -0.6], [6, 9, 1], '#16101c', 'fur', inflate=.3)
    for name, x in (('right_arm', -5), ('left_arm', 3)):
        a = m.bone(name, [x + 1, 19, -3], 'torso')
        a.add([x, 12, -4], [2, 8, 2], SK, 'pele')
    zs = [-4, -1.5, 1, 3.5]; yaw = [-35, -12, 12, 35]
    for i, z in enumerate(zs):
        for side, sgn in (('r', -1), ('l', 1)):
            l = m.bone('leg_%s%d' % (side, i), [4 * sgn, 8, z], 'thorax', rotation=[0, yaw[i] * -sgn, 0])
            if sgn > 0:
                l.add([4, 8, z - 1], [9, 2, 2], CH, 'chitin', decor={'all': [(3, 0, 1, 2, VI)]})
                l.add([11, 0, z - 1], [2, 10, 2], CH, 'chitin', decor={'all': [(0, 3, 2, 1, VI)]})
            else:
                l.add([-13, 8, z - 1], [9, 2, 2], CH, 'chitin', decor={'all': [(5, 0, 1, 2, VI)]})
                l.add([-13, 0, z - 1], [2, 10, 2], CH, 'chitin', decor={'all': [(0, 3, 2, 1, VI)]})
    return m, {'walk': 'spider'}

def automato():
    m = Model('geometry.olimpo.automato', 64)
    BR = '#b07838'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 10, 0], 'root')
    b.add([-4.5, 10, -3], [9, 10, 6], BR, 'metal', decor={'north': [(3, 3, 3, 3, '#ff9a1a'), (4, 4, 1, 1, '#fff2a0')], 'south': [(2, 2, 5, 1, '#5a3a1a'), (2, 4, 5, 1, '#5a3a1a'), (2, 6, 5, 1, '#5a3a1a')]})
    b.add([-3.5, 8, -2.5], [7, 2, 5], '#7a5226', 'metal')
    h = m.bone('head', [0, 20, 0], 'body')
    h.add([-4, 20, -4], [8, 7, 8], BR, 'metal', decor={'north': [(1, 2, 6, 1, '#ff9a1a'), (2, 2, 1, 1, '#ffe08a'), (5, 2, 1, 1, '#ffe08a'), (2, 4, 4, 1, '#5a3a1a'), (2, 5, 4, 1, '#3a2410')]})
    h.add([-5, 22, -1], [1, 2, 2], '#7a5226', 'metal')
    h.add([4, 22, -1], [1, 2, 2], '#7a5226', 'metal')
    an = m.bone('antena', [0, 27, 0], 'head')
    an.add([-0.5, 27, -0.5], [1, 3, 1], '#7a5226', 'metal')
    an.add([-1, 30, -1], [2, 2, 2], '#ff9a1a', 'glow')
    for name, x, piv in (('right_arm', -7.5, -5.5), ('left_arm', 4.5, 5.5)):
        a = m.bone(name, [piv, 19, 0], 'body')
        a.add([x, 9, -1.5], [3, 10, 3], BR, 'metal')
        a.add([x - .5 if x < 0 else x - .5, 16, -2], [4, 4, 4], '#7a5226', 'metal')
    for name, x in (('right_leg', -4), ('left_leg', 1)):
        l = m.bone(name, [x + 1.5, 8, 0], 'body')
        l.add([x, 2, -1.5], [3, 6, 3], BR, 'metal')
        l.add([x - .5, 0, -2.5], [4, 2, 4], '#7a5226', 'metal')
    return m, {'walk': 'biped'}

def sombra():
    m = Model('geometry.olimpo.sombra', 64)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 24, 0], 'root')
    b.add([-4, 12, -3], [8, 16, 6], '#2a2140', 'grad', color2='#140f20')
    m.bone('manto', [0, 13, 0], 'body').add([-5, 3, -4], [10, 10, 8], '#140f20', 'grad', color2='#0a0712', decor={'all': [(1, -1, 1, 1, (0, 0, 0, 0)), (4, -1, 2, 1, (0, 0, 0, 0)), (8, -1, 1, 1, (0, 0, 0, 0)), (2, -2, 1, 1, (0, 0, 0, 0)), (6, -2, 1, 1, (0, 0, 0, 0))]})
    h = m.bone('head', [0, 28, 0], 'body')
    h.add([-4.5, 28, -4.5], [9, 10, 9], '#120d1a', 'flat', decor={'north': [(1, 2, 7, 7, '#05030a'), (2, 4, 2, 1, '#7ff3ff'), (5, 4, 2, 1, '#7ff3ff'), (2, 5, 2, 1, '#2aa8c0'), (5, 5, 2, 1, '#2aa8c0')]})
    for name, x, piv in (('right_arm', -6.5, -5), ('left_arm', 4.5, 5)):
        a = m.bone(name, [piv, 27, 0], 'body')
        a.add([x, 8, -1], [2, 19, 2], '#241b33', 'flat')
        a.add([x, 5, -1], [2, 3, 2], '#cfc6e6', 'flat', decor={'all': [(0, 2, 1, 1, '#6a6080')]})
    return m, {'walk': 'float'}

def harpia():
    m = Model('geometry.olimpo.harpia', 64)
    FE = '#7a6450'; SK = '#c79a74'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    b.add([-3, 8, -2], [6, 8, 4], FE, 'feather', decor={'north': [(1, 1, 4, 4, '#a08870')]})
    m.bone('cauda', [0, 6.5, 2], 'body').add([-2, 6, 2], [4, 1, 7], '#5a4636', 'feather')
    h = m.bone('head', [0, 16, 0], 'body')
    h.add([-3, 16, -3], [6, 6, 6], SK, 'pele', decor={'north': [(1, 2, 1, 1, '#ffd21a'), (4, 2, 1, 1, '#ffd21a'), (2, 4, 2, 1, '#5a1f1f'), (1, 1, 1, 1, '#2b1d14'), (4, 1, 1, 1, '#2b1d14')]})
    h.add([-3, 20, -3], [6, 3, 6], '#2b1d14', 'fur', inflate=.45)
    m.bone('cabelo', [0, 21, 3], 'head').add([-3, 14, 2.6], [6, 7, 1], '#2b1d14', 'fur', inflate=.3)
    rw = m.bone('right_wing', [-3, 15, 1], 'body')
    rw.add([-13, 14, -2], [10, 1, 9], FE, 'feather', decor={'all': [(0, 0, 10, 1, '#5a4636')]})
    rw.add([-18, 14, -1], [5, 1, 9], '#4e3c2e', 'feather', decor={'up': [(0, 2, 5, 1, '#3a2c20'), (0, 5, 5, 1, '#3a2c20')]})
    rw.add([-21, 14, 1], [3, 1, 6], '#3a2c20', 'feather')
    lw = m.bone('left_wing', [3, 15, 1], 'body')
    lw.add([3, 14, -2], [10, 1, 9], FE, 'feather', decor={'all': [(0, 0, 10, 1, '#5a4636')]})
    lw.add([13, 14, -1], [5, 1, 9], '#4e3c2e', 'feather', decor={'up': [(0, 2, 5, 1, '#3a2c20'), (0, 5, 5, 1, '#3a2c20')]})
    lw.add([18, 14, 1], [3, 1, 6], '#3a2c20', 'feather')
    for name, x in (('right_leg', -2.5), ('left_leg', 0.5)):
        l = m.bone(name, [x + 1, 8, 0], 'body')
        l.add([x, 3, -1], [2, 5, 2], '#c9a23a', 'flat')
        l.add([x - .5, 1, -2], [3, 2, 3], '#3a2e1e', 'flat')
    return m, {'walk': 'fly'}

def feiticeira():
    m = Model('geometry.olimpo.feiticeira', 64)
    PU = '#5b2a86'; SK = '#e0b48c'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    b.add([-4, 12, -2], [8, 12, 4], PU, 'cloth', decor={'north': [(3, 0, 2, 5, '#e0b48c')]})
    b.add([-4, 12, -2], [8, 1, 4], GOLD, 'metal', inflate=.35)
    d = m.bone('dress', [0, 12, 0], 'body')
    d.add([-4.5, 0, -2.5], [9, 12, 5], '#4a2270', 'cloth', decor={'all': [(0, -1, 10, 1, GOLD), (0, -2, 10, 1, '#8a5ab5')]})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], SK, 'pele', decor={'north': [(2, 4, 1, 1, '#2f9e44'), (5, 4, 1, 1, '#2f9e44'), (3, 6, 2, 1, '#a8423f'), (0, 0, 8, 2, '#1a1410'), (0, 2, 1, 4, '#1a1410'), (7, 2, 1, 4, '#1a1410')]})
    h.add([-4, 30, -4], [8, 2, 8], '#1a1410', 'fur', inflate=.3)
    m.bone('cabelo', [0, 30, 4], 'head').add([-4, 14, 3.6], [8, 16, 1], '#1a1410', 'fur', inflate=.3)
    h.add([-4, 29, -4], [8, 1, 8], GOLD, 'metal', inflate=.55, decor={'north': [(3, 0, 2, 1, '#2ad06a')]})
    for name, x, piv in (('right_arm', -7, -5), ('left_arm', 4, 5)):
        a = m.bone(name, [piv, 22, 0], 'body')
        a.add([x, 14, -1.5], [3, 9, 3], PU, 'cloth')
        a.add([x, 11, -1.5], [3, 3, 3], SK, 'pele')
    st = segurar(m, m.bones[-2], 25, [-5.5, 12.5, 0], 'cajado')
    A3.cajado(st, [-5.5, 12.5, 0], 1.0, baixo=12, cima=13)
    return m, {'walk': 'robe'}

def tritao():
    m = Model('geometry.olimpo.tritao', 64)
    SC = '#3f8f8a'; FIN = '#2f6f9e'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    b.add([-4, 12, -2], [8, 12, 4], SC, 'scales', decor={'north': [(2, 2, 4, 8, '#8fd0b8')]})
    b.add([-4, 12, -2], [8, 2, 4], '#c9b27a', 'cloth', inflate=.3)
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], '#4aa3a0', 'scales', decor={'north': [(1, 3, 2, 2, '#ffe14a'), (5, 3, 2, 2, '#ffe14a'), (2, 4, 1, 1, '#101010'), (5, 4, 1, 1, '#101010'), (2, 6, 4, 1, '#1f4a48')]})
    m.bone('barbatana', [0, 30, 1], 'head').add([-0.5, 30, -3], [1, 5, 8], FIN, 'feather')
    h.add([-5, 26, -1], [1, 4, 3], FIN, 'feather')
    h.add([4, 26, -1], [1, 4, 3], FIN, 'feather')
    for name, x, piv in (('right_arm', -7, -5), ('left_arm', 4, 5)):
        a = m.bone(name, [piv, 22, 0], 'body')
        a.add([x, 12, -1.5], [3, 12, 3], SC, 'scales')
    tr = segurar(m, m.bones[-2], 25, [-5.5, 13, 0], 'tridente')
    A3.tridente(tr, [-5.5, 13, 0], 1.0, baixo=11, cima=14, cabo=WOOD)
    for name, x in (('right_leg', -4), ('left_leg', 0)):
        l = m.bone(name, [x + 2, 12, 0], 'body')
        l.add([x, 0, -2], [4, 12, 4], SC, 'scales')
        l.add([x + 1.5, 3, 2], [1, 5, 2], FIN, 'feather')
    return m, {'walk': 'biped'}

def filhote_hidra():
    m = Model('geometry.olimpo.filhote_hidra', 64)
    GR = '#4c8a3a'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 3, 0], 'root')
    b.add([-3, 0, -4], [6, 5, 9], GR, 'scales', decor={'down': [(1, 0, 4, 9, '#c9c27a')]})
    t1 = m.bone('tail1', [0, 2, 5], 'body')
    t1.add([-2, 0, 5], [4, 3, 6], GR, 'scales')
    t2 = m.bone('tail2', [0, 1, 11], 'tail1')
    t2.add([-1, 0, 11], [2, 2, 5], GR, 'scales')
    for i, (x, lean) in enumerate(((0, 0), (-2, -28), (2, 28))):
        n = m.bone('neck%d' % i if i else 'neck0', [x, 4, -3], 'body', rotation=[12, 0, lean])
        n.add([x - 1, 4, -4], [2, 6, 2], GR, 'scales')
        hd = m.bone('head' if i == 0 else 'head%d' % i, [x, 10, -3], n.name)
        hd.add([x - 1.5, 9, -7], [3, 3, 5], '#3f7a30', 'scales', decor={'north': [(0, 0, 1, 1, '#ffe04a'), (2, 0, 1, 1, '#ffe04a'), (1, 2, 1, 1, '#d02a2a')]})
    return m, {'walk': 'serpent'}

def minotauro():
    m = Model('geometry.olimpo.minotauro', 128)
    FUR = '#6b4226'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 24, 0], 'root')
    b.add([-8, 24, -4], [16, 16, 9], FUR, 'fur', decor={'north': [(3, 2, 10, 7, '#7d5233'), (7, 9, 2, 6, '#5a361e')]})
    b.add([-6, 18, -3.5], [12, 6, 8], FUR, 'fur', decor={'north': [(1, 0, 10, 6, '#7d5233')]})
    b.add([-6, 16, -4], [12, 6, 8], '#4a2e1a', 'cloth', inflate=.35)
    m.bone('tanga', [0, 17, -4.2], 'body').add([-3, 9, -4.7], [6, 8, 1], '#5a3820', 'cloth')
    b.add([-6, 21, -4], [12, 1, 8], GOLD, 'metal', inflate=.55)
    h = m.bone('head', [0, 40, -2], 'body')
    h.add([-5, 40, -8], [10, 10, 10], '#5a361e', 'fur', decor={'north': [(2, 3, 2, 1, '#ff3a1a'), (6, 3, 2, 1, '#ff3a1a'), (2, 2, 2, 1, '#2a1608'), (6, 2, 2, 1, '#2a1608')]})
    h.add([-3.5, 40, -12], [7, 5, 4], '#8a6040', 'fur', decor={'north': [(1, 1, 1, 1, '#1a0f08'), (5, 1, 1, 1, '#1a0f08')]})
    h.add([-1.5, 38.5, -12.6], [3, 2, 1], GOLD, 'metal')
    h.add([-11, 47, -5], [6, 2, 2], '#e8dcc0', 'bone')
    h.add([-12, 48, -5], [2, 5, 2], '#e8dcc0', 'bone', decor={'all': [(0, 0, 2, 1, '#bfb08a')]})
    h.add([5, 47, -5], [6, 2, 2], '#e8dcc0', 'bone')
    h.add([10, 48, -5], [2, 5, 2], '#e8dcc0', 'bone', decor={'all': [(0, 0, 2, 1, '#bfb08a')]})
    h.add([-7, 45, -4], [2, 2, 2], '#5a361e', 'fur')
    h.add([5, 45, -4], [2, 2, 2], '#5a361e', 'fur')
    for name, x, piv in (('right_arm', -14, -10), ('left_arm', 8, 10)):
        a = m.bone(name, [piv, 38, 0], 'body')
        a.add([x, 21, -3], [6, 17, 6], FUR, 'fur')
        a.add([x, 18, -3], [6, 3, 6], '#3d2415', 'flat')
        a.add([x, 30, -3], [6, 2, 6], GOLD, 'metal', inflate=.3)
    # machado duplo (lábris): as lâminas abrem para frente e para trás, como uma arma segurada de verdade
    mc = segurar(m, m.bones[-2], 40, [-11, 19.5, 0], 'machado', incl=20)
    A3.labris(mc, [-11, 19.5, 0], 1.3, plano='z', baixo=12, cima=11)
    for name, x in (('right_leg', -8), ('left_leg', 1)):
        l = m.bone(name, [x + 3.5, 24, 0], 'body')
        l.add([x, 4, -3.5], [7, 13, 7], FUR, 'fur')
        l.add([x, 0, -3.5], [7, 4, 7], '#201410', 'flat', decor={'north': [(3, 0, 1, 4, '#000000')]})
    return m, {'walk': 'biped'}

def medusa():
    m = Model('geometry.olimpo.medusa', 128)
    SC = '#3f6b33'; SK = '#86a86c'; BEL = '#c9c27a'
    m.bone('root', [0, 0, 0])
    t1 = m.bone('tail1', [0, 4, 2], 'root')
    t1.add([-5, 0, -1], [10, 8, 11], SC, 'scales', decor={'down': [(2, 0, 6, 11, BEL)]})
    t2 = m.bone('tail2', [0, 3, 10], 'tail1')
    t2.add([-4, 0, 10], [8, 6, 10], SC, 'scales', decor={'down': [(2, 0, 4, 10, BEL)]})
    t3 = m.bone('tail3', [0, 2, 20], 'tail2')
    t3.add([-3, 0, 20], [6, 4, 9], SC, 'scales')
    t4 = m.bone('tail4', [0, 1, 29], 'tail3')
    t4.add([-2, 0, 29], [4, 3, 8], SC, 'scales')
    t4.add([-1, 0, 37], [2, 2, 4], '#2e5226', 'scales')
    b = m.bone('body', [0, 8, 2], 'root')
    b.add([-5, 8, -1], [10, 6, 7], SC, 'scales')
    b.add([-4.5, 14, -0.5], [9, 12, 6], SK, 'tronco')
    b.add([-4.5, 18, -0.5], [9, 8, 6], '#c08a3e', 'metal', inflate=.3, decor={'north': [(3, 2, 3, 3, '#7a2a2a')]})
    h = m.bone('head', [0, 26, 2.5], 'body')
    h.add([-4, 26, -1.5], [8, 8, 8], SK, 'pele', decor={'north': [(1, 3, 2, 2, '#fff23a'), (5, 3, 2, 2, '#fff23a'), (2, 3, 1, 2, '#1a1a00'), (5, 3, 1, 2, '#1a1a00'), (3, 6, 2, 1, '#3d1a1a'), (3, 7, 1, 1, '#f0f0f0'), (4, 7, 1, 1, '#f0f0f0')]})
    cobras = [(-3, 34, 0, [-20, 0, -25]), (0, 34, 1, [-35, 0, 0]), (3, 34, 0, [-20, 0, 25]), (-4, 30, 4, [-30, 0, -50]), (4, 30, 4, [-30, 0, 50]),
              (-2, 33, 5, [-50, 0, -15]), (2, 33, 5, [-50, 0, 15]), (0, 31, 6.5, [-75, 0, 0])]
    for i, (x, y, z, rot) in enumerate(cobras):
        c = m.bone('cobra%d' % i, [x, y, z], 'head', rotation=rot)
        c.add([x - 1, y, z - 1], [2, 5, 2], '#4f8f3a' if i % 2 else '#5f9f2a', 'scales')
        c.add([x - 1, y + 5, z - 2], [2, 2, 3], '#2f5f22', 'scales', decor={'north': [(0, 0, 1, 1, '#ff2020'), (1, 0, 1, 1, '#ff2020')]})
    for name, x, piv in (('right_arm', -7.5, -5.5), ('left_arm', 4.5, 5.5)):
        a = m.bone(name, [piv, 25, 2.5], 'body')
        a.add([x, 14, 1], [3, 11, 3], SK, 'pele')
        a.add([x, 16, 1], [3, 1, 3], GOLD, 'metal', inflate=.25)
    return m, {'walk': 'medusa'}

def hidra():
    m = Model('geometry.olimpo.hidra', 256)
    SC = '#2f5e4e'; BEL = '#b9b070'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 14, 0], 'root')
    b.add([-11, 8, -14], [22, 14, 30], SC, 'scales', decor={'down': [(4, 2, 14, 26, BEL)]})
    for z in (-10, -2, 6):
        b.add([-1, 22, z], [2, 3, 3], '#d8cfb0', 'bone')
    for name, x, z in (('leg_fl', -14, -12), ('leg_fr', 8, -12), ('leg_bl', -14, 6), ('leg_br', 8, 6)):
        l = m.bone(name, [x + 3, 12, z + 3], 'body')
        l.add([x, 2, z], [6, 10, 6], SC, 'scales')
        l.add([x - .5, 0, z - 1], [7, 2, 8], '#22453a', 'scales', decor={'north': [(0, 0, 1, 2, '#e8e0c0'), (3, 0, 1, 2, '#e8e0c0'), (6, 0, 1, 2, '#e8e0c0')]})
    t1 = m.bone('tail1', [0, 14, 16], 'body')
    t1.add([-6, 9, 16], [12, 9, 12], SC, 'scales')
    t2 = m.bone('tail2', [0, 13, 28], 'tail1')
    t2.add([-4, 10, 28], [8, 6, 12], SC, 'scales')
    t3 = m.bone('tail3', [0, 12, 40], 'tail2')
    t3.add([-2, 11, 40], [4, 4, 10], SC, 'scales')
    # 1 = centro, 2/3 = do meio, 4/5 = das pontas (aparecem quando a Hidra cria a 4ª e a 5ª cabeça)
    # (x da base, inclinação para o lado, inclinação para frente, comprimento do pescoço)
    pescocos = [(0, 0, 6, 22), (-5, -30, 16, 19), (5, 30, 16, 19), (-10, -56, 24, 16), (10, 56, 24, 16)]
    for i, (x, lado, frente, L) in enumerate(pescocos):
        topo = 19 + L
        n = m.bone('pescoco%d' % (i + 1), [x, 19, -11], 'body', rotation=[frente, 0, lado])
        n.add([x - 2, 19, -13], [4, L, 4], SC, 'scales', decor={'north': [(1, 0, 2, L, BEL)]})
        hd = m.bone('cabeca%d' % (i + 1), [x, topo - 1, -11], n.name, rotation=[-frente * 0.8, 0, -lado * 0.5])
        hd.add([x - 3, topo - 2, -18], [6, 5, 8], '#2a5546', 'scales', decor={'north': [(1, 1, 1, 1, '#ff3020'), (4, 1, 1, 1, '#ff3020'), (0, 4, 6, 1, '#f0ead0')]})
        hd.add([x - 2.5, topo - 4, -17], [5, 2, 6], '#22453a', 'scales', decor={'north': [(0, 0, 5, 1, '#f0ead0')]})
        hd.add([x - 1, topo + 3, -14], [2, 2, 3], '#d8cfb0', 'bone')
    return m, {'walk': 'quad', 'hydra': True, 'tailchain': ['tail1', 'tail2', 'tail3']}

# pose de descanso do Ciclope (martelo no ombro): o braço direito tem cotovelo. O braço quase solto
# (CICLOPE_BRACO), o antebraço dobrado para a frente (CICLOPE_COTOVELO) com a mão na frente do peito, e o cabo
# sobe por cima do ombro: CICLOPE_REDE = ângulo do martelo no corpo (0 = em pé, negativo = a ponta para trás),
# CICLOPE_LADO = inclinação para fora, CICLOPE_CABO = comprimento do cabo acima da mão.
# (conta em gen/prev_ombro/solve.py: a cabeça do martelo descansa logo atrás do ombro direito)
CICLOPE_BRACO = (-10, 0, 8)
CICLOPE_COTOVELO = (-70, 0, 0)
CICLOPE_REDE = -42.5
CICLOPE_LADO = 13
CICLOPE_CABO = 12

def ciclope():
    m = Model('geometry.olimpo.ciclope', 128)
    SK = '#b39a7c'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 30, 0], 'root')
    b.add([-10, 30, -6], [20, 20, 12], SK, 'tronco')
    b.add([-10, 24, -6], [20, 8, 12], '#6e4b2c', 'fur', inflate=.4)
    b.add([-10, 30, -6], [20, 2, 12], '#3e2a18', 'cloth', inflate=.6)
    h = m.bone('head', [0, 50, 0], 'body')
    h.add([-7, 50, -7], [14, 14, 14], SK, 'pele', decor={'north': [(2, 3, 10, 1, '#3a2a1a'), (3, 4, 8, 5, '#f4f0e6'), (5, 5, 4, 3, '#2f6fd0'), (6, 6, 2, 1, '#101010'), (6, 9, 2, 2, '#9e8468'), (4, 11, 6, 1, '#4a2a20'), (5, 12, 1, 1, '#efe6cc'), (8, 12, 1, 1, '#efe6cc')]})
    h.add([-2, 64, -2], [4, 2, 4], '#3a2a1a', 'fur')
    h.add([-8, 55, -1], [1, 4, 3], SK, 'pele')
    h.add([7, 55, -1], [1, 4, 3], SK, 'pele')
    # braço esquerdo inteiro; o direito (o do martelo) tem cotovelo: braço + antebraço
    a = m.bone('left_arm', [12, 48, 0], 'body')
    a.add([10, 25, -4], [7, 23, 8], SK, 'pele')
    a.add([10, 20, -4], [7, 5, 8], '#9e8468', 'flat')
    a.add([10, 40, -4], [7, 3, 8], '#6e4b2c', 'fur', inflate=.3)
    ra = m.bone('right_arm', [-12, 48, 0], 'body', rotation=list(CICLOPE_BRACO))
    ra.add([-17, 36, -4], [7, 12, 8], SK, 'pele')
    ra.add([-17, 40, -4], [7, 3, 8], '#6e4b2c', 'fur', inflate=.3)
    ab = m.bone('right_forearm', [-13.5, 36, 0], 'right_arm', rotation=list(CICLOPE_COTOVELO))
    ab.add([-17, 25, -4], [7, 12, 8], SK, 'pele', inflate=-.05)
    ab.add([-17, 20, -4], [7, 5, 8], '#9e8468', 'flat')
    # martelo de forja apoiado no ombro direito (pedido do usuário em 21/12): a mão segura o cabo na frente do peito,
    # o cabo comprido passa por cima do ombro e a cabeça do martelo descansa logo atrás dele
    mt = m.bone('martelo', [-13.5, 22.5, 0], 'right_forearm',
                rotation=list(angulo_arma(CICLOPE_BRACO, CICLOPE_REDE, CICLOPE_LADO, CICLOPE_COTOVELO)))
    A3.martelo(mt, [-13.5, 22.5, 0], 2.0, plano='z', baixo=3, cima=CICLOPE_CABO)
    # pedra que ele arranca do chão para arremessar: na palma da mão esquerda (só aparece na hora, pelo script)
    pm = m.bone('pedra_mao', [13.5, 20, 0], 'left_arm')
    pm.add([9.5, 12, -4], [8, 8, 8], '#7d7d78', 'stone')
    for name, x in (('right_leg', -10), ('left_leg', 1)):
        l = m.bone(name, [x + 4.5, 26, 0], 'body')
        l.add([x, 3, -5], [9, 23, 10], SK, 'pele')
        l.add([x, 0, -5], [9, 3, 10], LEATHER, 'cloth', inflate=.3)
    return m, {'walk': 'biped', 'ombro': True}

def pedra():
    m = Model('geometry.olimpo.pedra', 32)
    m.bone('root', [0, 4, 0]).add([-4, 0, -4], [8, 8, 8], '#7d7d78', 'stone')
    return m, {'walk': 'spin'}

ALL = {'hoplita': hoplita, 'centauro': centauro, 'aracne': aracne, 'automato': automato, 'sombra': sombra,
       'harpia': harpia, 'feiticeira': feiticeira, 'tritao': tritao, 'filhote_hidra': filhote_hidra,
       'minotauro': minotauro, 'medusa': medusa, 'hidra': hidra, 'ciclope': ciclope, 'pedra': pedra}
