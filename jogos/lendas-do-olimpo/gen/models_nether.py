# Monstros gregos do Nether (Parte 2). Frente = norte (-Z). 16 unidades = 1 bloco.
from geo import Model, hexc, mul
from models import segurar, BRONZE, BONE, LEATHER, WOOD, GOLD, DARK

FOGO = '#ff7a1a'; BRASA = '#ffb020'; LUZ = '#fff0a0'

# ------------------------------------------------------------------ Fúria (no lugar do Blaze)
def furia():
    m = Model('geometry.olimpo.furia', 64)
    SK = '#7a6a6a'; ROBE = '#2a0a10'; ASA = '#3a1416'; COBRA = '#3c5a2a'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 14, 0], 'root')
    b.add([-4, 14, -2.5], [8, 10, 5], ROBE, 'cloth', decor={'north': [(0, 0, 8, 1, '#7a1420'), (3, 1, 2, 9, '#4a0f18')], 'all': [(0, 9, 8, 1, '#7a1420')]})
    b.add([-4, 14, -2.5], [8, 1, 5], '#8a6a2a', 'metal', inflate=.3)
    b.add([-2, 21, -2.8], [4, 3, 1], SK, 'pele')
    mt = m.bone('manto', [0, 14, 0], 'body')
    mt.add([-5, 7, -3.5], [10, 7, 7], ROBE, 'grad', color2='#8a1a10',
           decor={'all': [(1, -1, 1, 1, (0, 0, 0, 0)), (4, -1, 2, 1, (0, 0, 0, 0)), (8, -1, 1, 1, (0, 0, 0, 0))]})
    mt.add([-3.5, 2, -2.5], [7, 5, 5], '#c2410c', 'grad', color2=BRASA,
           decor={'all': [(0, -1, 1, 1, (0, 0, 0, 0)), (3, -1, 1, 1, (0, 0, 0, 0)), (6, -1, 1, 1, (0, 0, 0, 0)), (1, -2, 1, 1, (0, 0, 0, 0)), (5, -2, 1, 1, (0, 0, 0, 0))]})
    mt.add([-1.5, 0, -1.5], [3, 2, 3], BRASA, 'glow')
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], SK, 'pele', decor={'north': [(1, 2, 2, 1, '#1a0808'), (5, 2, 2, 1, '#1a0808'), (1, 3, 2, 1, '#ffcc33'), (5, 3, 2, 1, '#ffcc33'),
                                                          (2, 4, 1, 2, '#8a1a1a'), (5, 4, 1, 2, '#8a1a1a'), (3, 6, 2, 1, '#3a0a0a')]})
    h.add([-4.5, 30, -4.5], [9, 3, 9], '#2f4a22', 'scales', inflate=.2)
    cb = m.bone('cabelo', [0, 31, 3], 'head')
    for x, y0, L in ((-4, 21, 10), (-1, 19, 12), (2, 21, 10)):
        cb.add([x, y0, 3.6], [2, L, 2], COBRA, 'scales', decor={'south': [(0, -1, 2, 1, '#ffcc33')]})
    cb.add([-5.6, 25, -2], [1.6, 6, 1.6], COBRA, 'scales')
    cb.add([4, 25, -2], [1.6, 6, 1.6], COBRA, 'scales')
    ra = m.bone('right_arm', [-5, 23, 0], 'body')
    ra.add([-6.5, 13, -1], [2.5, 10, 2], SK, 'pele')
    ra.add([-6.75, 13, -1.25], [3, 3, 2.5], GOLD, 'metal')
    ch = segurar(m, ra, 25, [-5.25, 13.5, 0], 'chicote')
    ch.add([-5.75, 11, -0.5], [1, 4, 1], '#3a2010', 'wood')
    cp = m.bone('chicote_ponta', [-5.25, 11, 0], 'chicote')
    cp.add([-5.65, 2, -0.4], [0.8, 9, 0.8], FOGO, 'glow')
    cp.add([-5.85, 1, -0.6], [1.2, 1.2, 1.2], LUZ, 'glow')
    la = m.bone('left_arm', [5, 23, 0], 'body')
    la.add([4, 13, -1], [2.5, 10, 2], SK, 'pele')
    la.add([3.75, 13, -1.25], [3, 3, 2.5], GOLD, 'metal')
    to = segurar(m, la, 20, [5.25, 13.5, 0], 'tocha')
    to.add([4.75, 10, -0.5], [1, 8, 1], WOOD, 'wood')
    to.add([4.25, 18, -1], [2, 3, 2], BRASA, 'glow')
    to.add([4.5, 21, -0.75], [1.5, 1.5, 1.5], LUZ, 'glow')
    for nome, s in (('right_wing', -1), ('left_wing', 1)):
        w = m.bone(nome, [2 * s, 22, 2.5], 'body', rotation=[0, 0, -18 * s])
        # osso de cima, que vai até a garra da ponta
        x0 = 2 if s > 0 else -16
        w.add([x0, 21, 2.2], [14, 1.5, 1.5], '#2a1010', 'bone')
        w.add([x0 + (13 if s > 0 else 0), 22.5, 2.2], [1, 2, 1], '#c8bca8', 'bone')
        # membrana: alta perto do corpo e mais curta na ponta, com a borda em arcos
        for i, (larg, alt) in enumerate(((5, 11), (5, 9), (4, 6))):
            xa = 2 + sum((5, 5, 4)[:i]) if s > 0 else -2 - sum((5, 5, 4)[:i + 1])
            w.add([xa, 21 - alt, 2.5], [larg, alt, 1], ASA, 'flat', decor={'all': [(0 if s > 0 else larg - 1, 0, 1, alt, '#241010'),
                                                                                  (1, alt - 1, larg - 2, 1, (0, 0, 0, 0))]})
    return m, {'walk': 'float', 'asas': ('right_wing', 'left_wing')}

# ------------------------------------------------------------------ Alma Penada (no lugar do Ghast)
FIOS = ['fio%d' % i for i in range(9)]

def alma_penada():
    m = Model('geometry.olimpo.alma_penada', 256)
    PALE = '#d9dee6'; HOOD = '#4e5668'; ESCURO = '#14161e'
    BURACOS = lambda w: [(x, -1, 1 + (x % 2), 1, (0, 0, 0, 0)) for x in range(0, w, 3)] + [(x + 1, -2, 1, 1, (0, 0, 0, 0)) for x in range(0, w, 5)]
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 34, 0], 'root')
    # capuz (aberto na frente) com o rosto lá dentro, no escuro
    b.add([-16, 56, -16], [32, 6, 30], HOOD, 'cloth')
    b.add([-10, 62, -12], [20, 3, 22], HOOD, 'cloth')
    b.add([-4, 65, -6], [8, 3, 12], HOOD, 'cloth')
    b.add([-17, 34, -16], [3, 23, 30], HOOD, 'cloth')
    b.add([14, 34, -16], [3, 23, 30], HOOD, 'cloth')
    b.add([-16, 34, 12], [32, 23, 3], HOOD, 'cloth')
    b.add([-14, 34, -14], [28, 22, 26], ESCURO, 'flat')
    b.add([-11, 36, -15], [22, 18, 1], PALE, 'grad', color2='#a8b0bf',
          decor={'north': [(2, 3, 7, 6, '#1a1c26'), (13, 3, 7, 6, '#1a1c26'), (4, 5, 3, 2, '#7fe0ff'), (15, 5, 3, 2, '#7fe0ff'),
                           (2, 2, 7, 1, '#8a93a6'), (13, 2, 7, 1, '#8a93a6'), (5, 9, 1, 7, '#6a7488'), (16, 9, 1, 7, '#6a7488')]})
    bo = m.bone('boca', [0, 42, -15], 'body')
    bo.add([-4, 38, -15.6], [8, 6, 1], '#0e0f16', 'flat', decor={'north': [(1, 0, 1, 1, '#cfd6e0'), (3, 0, 2, 1, '#cfd6e0'), (6, 0, 1, 1, '#cfd6e0')]})
    # manto: ombros largos que afinam para baixo, com a barra rasgada
    b.add([-22, 24, -16], [44, 10, 32], HOOD, 'grad', color2='#3a4050')
    b.add([-19, 12, -14], [38, 12, 28], '#3a4050', 'grad', color2='#6c7486', decor={'all': BURACOS(38)})
    # braços de fantasma, compridos, com garras pálidas
    for nome, x, piv in (('right_arm', -26, -22), ('left_arm', 20, 22)):
        a = m.bone(nome, [piv, 31, -4], 'body', rotation=[-20, 0, 0])
        a.add([x, 10, -8], [6, 22, 7], HOOD, 'cloth', decor={'all': BURACOS(6)})
        a.add([x + .5, 4, -7.5], [5, 6, 6], PALE, 'grad', color2='#a8b0bf')
        for k in range(3):
            a.add([x + .5 + 2 * k, 0, -7.5], [1, 4, 1], '#e8ecf2', 'bone')
    # tiras do manto que flutuam embaixo (ficam balançando)
    pos = [(-14, -9), (0, -11), (14, -9), (-16, 1), (0, 1), (16, 1), (-12, 10), (0, 11), (12, 10)]
    for i, (x, z) in enumerate(pos):
        L = (10, 12, 10, 11, 14, 11, 9, 10, 9)[i]
        f = m.bone(FIOS[i], [x, 12, z], 'body')
        f.add([x - 2.5, 12 - L, z - 2.5], [5, L, 5], '#6c7486', 'grad', color2='#c8cfda', decor={'all': BURACOS(5)})
    return m, {'walk': 'fantasma', 'fios': FIOS}

# ------------------------------------------------------------------ Guerreiro do Tártaro (no lugar do Esqueleto Wither)
def guerreiro_tartaro():
    m = Model('geometry.olimpo.guerreiro_tartaro', 64)
    OSSO = '#2b2b30'; FERRO = '#3a3c44'; RUBRO = '#7a1414'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    b.add([-4, 12, -2], [8, 12, 4], OSSO, 'bone')
    b.add([-4.5, 15, -2.5], [9, 9, 5], FERRO, 'metal', inflate=.2, decor={'north': [(2, 2, 2, 1, '#55575f'), (5, 2, 2, 1, '#55575f'), (4, 4, 1, 4, '#2a2c32')], 'all': [(0, 8, 9, 1, RUBRO)]})
    b.add([-4.5, 9, -2.5], [9, 4, 5], '#2a1a12', 'cloth', inflate=.3, decor={'all': [(1, 0, 1, 4, '#140c08'), (4, 0, 1, 4, '#140c08'), (7, 0, 1, 4, '#140c08')]})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], OSSO, 'bone', decor={'north': [(1, 3, 2, 2, '#100808'), (5, 3, 2, 2, '#100808'), (2, 4, 1, 1, '#ff3a1a'), (5, 4, 1, 1, '#ff3a1a'),
                                                         (3, 5, 2, 1, '#100c0c'), (2, 7, 4, 1, '#5a5a60')]})
    h.add([-4.5, 28, -4.5], [9, 5, 9], FERRO, 'metal', inflate=.3, decor={'north': [(3, 0, 3, 3, '#2a2c32')]})
    h.add([-4.5, 24, -4.5], [2, 4, 1], FERRO, 'metal', inflate=.3)
    h.add([2.5, 24, -4.5], [2, 4, 1], FERRO, 'metal', inflate=.3)
    m.bone('crista', [0, 33.3, 0], 'head').add([-0.5, 33.3, -5.5], [1, 5, 11], RUBRO, 'fur')
    ra = m.bone('right_arm', [-5, 22, 0], 'body')
    ra.add([-6, 12, -1], [2, 12, 2], OSSO, 'bone')
    ra.add([-7, 20, -2], [3, 3, 4], FERRO, 'metal')
    es = segurar(m, ra, 25, [-5, 13, 0], 'espada')
    es.add([-5.5, 10, -0.5], [1, 4, 1], '#2a1a12', 'wood')
    es.add([-6.5, 14, -1], [3, 1, 2], '#5a5d66', 'metal')
    es.add([-5.75, 15, -1], [1, 14, 2.5], '#5b5f6a', 'metal')
    es.add([-5.8, 15, -1.6], [1.1, 13, 0.6], '#c0391b', 'glow')
    la = m.bone('left_arm', [5, 22, 0], 'body')
    la.add([4, 12, -1], [2, 12, 2], OSSO, 'bone')
    la.add([4, 20, -2], [3, 3, 4], FERRO, 'metal')
    ec = segurar(m, la, 20, [5, 13, 0], 'escudo')
    ec.add([1, 10, -2.2], [8, 12, 1], '#2a2c33', 'metal', decor={'north': [(2, 3, 4, 6, RUBRO), (3, 4, 2, 4, '#ff4a1a')]})
    ec.add([-1, 12, -2], [12, 8, 1], '#2a2c33', 'metal', decor={'north': [(4, 1, 4, 6, RUBRO), (5, 2, 2, 4, '#ff4a1a')]})
    for side, x in (('right_leg', -3), ('left_leg', 1)):
        l = m.bone(side, [x + 1, 12, 0], 'body')
        l.add([x, 0, -1], [2, 12, 2], OSSO, 'bone')
        l.add([x - .5, 2, -1.5], [3, 6, 3], FERRO, 'metal')
    return m, {'walk': 'biped', 'arms_static': True}

# ------------------------------------------------------------------ Salamandra de Lava (no lugar do Cubo de Magma)
def salamandra():
    m = Model('geometry.olimpo.salamandra', 128)
    SC = '#2a1a14'; BAR = '#d9541a'
    spots = lambda *ps: [(x, y, 2, 2, c) for x, y, c in ps]
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 6, 0], 'root')
    b.add([-4.5, 3, -8], [9, 5, 16], SC, 'scales', decor={
        'up': spots((2, 2, FOGO), (5, 6, BRASA), (1, 10, '#ff6a10'), (6, 13, BRASA)),
        'east': spots((3, 1, FOGO), (9, 2, BRASA), (13, 1, '#ff6a10')), 'west': spots((2, 2, BRASA), (8, 1, FOGO), (12, 2, BRASA)),
        'down': [(1, 1, 7, 14, BAR)]})
    for z in (-6, -2, 2, 6):
        b.add([-0.5, 8, z], [1, 1.5, 2], FOGO, 'glow')
    h = m.bone('head', [0, 6, -8], 'body')
    h.add([-3.5, 3.5, -14], [7, 4.5, 6], SC, 'scales', decor={'north': [(0, 1, 1, 1, '#ffd040'), (6, 1, 1, 1, '#ffd040'), (0, 3, 7, 1, '#ff6a10')],
                                                                'up': spots((1, 1, FOGO), (4, 3, BRASA))})
    h.add([-2.5, 3.5, -16], [5, 3, 2], SC, 'scales', decor={'north': [(1, 0, 1, 1, '#120a08'), (3, 0, 1, 1, '#120a08')]})
    h.add([-3.5, 7.5, -10], [1, 2, 1], '#120a08', 'bone')
    h.add([2.5, 7.5, -10], [1, 2, 1], '#120a08', 'bone')
    for name, x, z in (('leg_fl', -7, -7.5), ('leg_fr', 4, -7.5), ('leg_bl', -7, 3.5), ('leg_br', 4, 3.5)):
        l = m.bone(name, [x + 1.5, 5, z + 1.5], 'body')
        l.add([x, 1, z], [3, 4, 3], SC, 'scales', decor={'all': [(1, 1, 1, 1, '#ff6a10')]})
        l.add([x - .5, 0, z - 1], [4, 1, 4], '#120a08', 'flat')
    t1 = m.bone('tail1', [0, 6, 8], 'body')
    t1.add([-3, 3.5, 8], [6, 4, 8], SC, 'scales', decor={'up': spots((2, 2, FOGO), (3, 5, BRASA))})
    t2 = m.bone('tail2', [0, 5.5, 16], 'tail1')
    t2.add([-2, 4, 16], [4, 3, 8], SC, 'scales', decor={'up': spots((1, 3, '#ff6a10'))})
    t3 = m.bone('tail3', [0, 5.5, 24], 'tail2')
    t3.add([-1, 4.5, 24], [2, 2, 6], SC, 'scales')
    t3.add([-1, 4.5, 30], [2, 2, 2], BRASA, 'glow')
    return m, {'walk': 'quad', 'tailchain': ['tail1', 'tail2', 'tail3']}

# ------------------------------------------------------------------ Sátiros do Submundo (no lugar dos Piglins)
SATIROS = {
    'satiro': dict(pele='#b0644a', pelo='#4a2a1a', chifre='#3a3028', olho='#ffd24a', faixa='#8a1a1a', arma='xifos'),
    'satiro_bruto': dict(pele='#8a4a36', pelo='#2e1a10', chifre='#1e1812', olho='#ff8a2a', faixa='#5a1010', arma='labris', armadura=True),
    'satiro_morto': dict(pele='#7d8a6a', pelo='#4a4a3a', chifre='#5a5a50', olho='#9aff6a', faixa='#3a3a2a', arma='xifos_velho', morto=True),
}

def satiro(var='satiro'):
    P = SATIROS[var]
    m = Model('geometry.olimpo.%s' % var, 64)
    SK, PE, CH = P['pele'], P['pelo'], P['chifre']
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 13, 0], 'root')
    peito = {'north': [(0, 1, 2, 1, P['faixa']), (2, 2, 2, 1, P['faixa']), (4, 3, 2, 1, P['faixa']), (6, 4, 2, 1, P['faixa'])]}
    if P.get('morto'):
        peito = {'north': [(1, 2, 6, 1, '#d8d0b8'), (1, 4, 6, 1, '#d8d0b8'), (1, 6, 6, 1, '#d8d0b8'), (3, 1, 2, 7, '#5a6050')]}
    b.add([-4, 13, -2], [8, 10, 4], SK, 'tronco', decor=peito)
    if P.get('armadura'):
        b.add([-4.5, 15, -2.5], [9, 8, 5], BRONZE, 'metal', inflate=.2, decor={'north': [(3, 2, 3, 2, '#e8b766')]})
    b.add([-4.5, 10, -2.5], [9, 4, 5], PE, 'fur', inflate=.2)
    b.add([2, 9, -3.2], [4, 3, 1], '#c89a5a', 'wood', decor={'north': [(1, 0, 1, 3, '#6a4a2a'), (3, 0, 1, 2, '#6a4a2a')]})
    m.bone('cauda', [0, 11, 2.5], 'body').add([-0.5, 8, 2.5], [1, 3, 1], PE, 'fur')
    h = m.bone('head', [0, 23, 0], 'body')
    h.add([-4, 23, -4], [8, 8, 8], SK, 'pele', decor={'north': [(1, 2, 2, 1, '#3a2010'), (5, 2, 2, 1, '#3a2010'), (1, 3, 2, 1, P['olho']), (5, 3, 2, 1, P['olho']),
                                                         (3, 4, 2, 2, '#6a3a2a'), (2, 6, 4, 1, '#4a1a10')]})
    h.add([-4, 30, -4], [8, 2, 8], PE, 'fur', inflate=.3)
    h.add([-6, 27, -1], [2, 1, 2], SK, 'pele')
    h.add([4, 27, -1], [2, 1, 2], SK, 'pele')
    # chifres de carneiro: sobem, vão para trás e enrolam para baixo do lado da cabeça
    curva = [(0, 30.5, -3, 2.4), (1, 32.6, -1.6, 2.4), (2, 33, 0.6, 2.2), (2.8, 31.4, 2.2, 2), (3.4, 29.4, 1.6, 1.8), (3.6, 27.8, 0, 1.6)]
    if P.get('armadura'): curva += [(2.5, 27, -1.4, 1.2)]
    for s_ in (-1, 1):
        for k, (dx, y, z, t) in enumerate(curva):
            if P.get('morto') and s_ > 0 and k > 1: break  # chifre quebrado
            x = (-4 if s_ < 0 else 2) + (2 - t) / 2 + s_ * dx
            h.add([x, y, z], [t, t, t], CH if k % 2 == 0 else mul(hexc(CH), 1.35), 'bone')
    m.bone('barba', [0, 23, -4], 'head').add([-2, 19, -4.5], [4, 4, 1], PE, 'fur')
    ra = m.bone('right_arm', [-5, 22, 0], 'body')
    ra.add([-7, 12, -1.5], [3, 10, 3], SK, 'pele')
    ra.add([-7.25, 18, -1.75], [3.5, 1, 3.5], GOLD if not P.get('morto') else '#8a6a3a', 'metal')
    ar = segurar(m, ra, 25, [-5.5, 13, 0], 'arma')
    ar.add([-6, 10, -0.5], [1, 4, 1], '#4a2a1a', 'wood')
    if P['arma'] == 'labris':
        ar.add([-6, 14, -0.5], [1, 14, 1], '#4a2a1a', 'wood')
        ar.add([-6.25, 22, -5], [1.5, 6, 4.5], GOLD, 'metal')
        ar.add([-6.25, 22, 0.5], [1.5, 6, 4.5], GOLD, 'metal')
    else:
        lam = '#8a6a3a' if P['arma'] == 'xifos_velho' else '#e8c84a'
        ar.add([-7, 14, -1], [3, 1, 2], GOLD if P['arma'] == 'xifos' else '#6a5030', 'metal')
        ar.add([-6.25, 15, -0.75], [1.5, 9, 1.5], lam, 'metal')
    la = m.bone('left_arm', [5, 22, 0], 'body')
    la.add([4, 12, -1.5], [3, 10, 3], SK, 'pele')
    la.add([3.75, 18, -1.75], [3.5, 1, 3.5], GOLD if not P.get('morto') else '#8a6a3a', 'metal')
    for side, x in (('right_leg', -4), ('left_leg', 0)):
        l = m.bone(side, [x + 2, 13, 0], 'body')
        l.add([x, 7, -2], [4, 6, 4], PE, 'fur')
        l.add([x + .5, 2, -0.5], [3, 5, 3], PE, 'fur')
        l.add([x + .25, 0, -1.5], [3.5, 2, 3.5], '#1a1410', 'flat', decor={'north': [(1, 0, 1, 2, '#000000')]})
    return m, {'walk': 'biped'}

# ------------------------------------------------------------------ Javali de Erimanto (no lugar do Hoglin)
JAVALIS = {
    'javali': dict(pelo='#4a2e1e', cabeca='#3e2618', crina='#2a1a10', focinho='#6a4a3a', presa='#efe6cf', olho='#ff4a1a'),
    'javali_morto': dict(pelo='#6a6e52', cabeca='#5a5e46', crina='#3a3c2c', focinho='#7a6a5a', presa='#c8c0a8', olho='#9aff6a', morto=True),
}

def javali(var='javali'):
    P = JAVALIS[var]
    m = Model('geometry.olimpo.%s' % var, 128)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 14, 0], 'root')
    lado = [(4, 3, 4, 1, '#d8d0b8'), (4, 5, 4, 1, '#d8d0b8'), (4, 7, 4, 1, '#d8d0b8')] if P.get('morto') else [(8, 4, 1, 6, '#3a2216'), (15, 3, 1, 7, '#3a2216')]
    b.add([-7, 8, -12], [14, 14, 24], P['pelo'], 'fur', decor={'east': lado, 'west': lado, 'down': [(2, 2, 10, 20, '#6a4a34')]})
    cr = m.bone('crina', [0, 22, -6], 'body')
    for z, alt in ((-13, 6), (-9, 7), (-5, 6), (-1, 5), (3, 4), (6, 3)):
        cr.add([-1.5, 22, z], [3, alt, 4], P['crina'], 'fur')
    h = m.bone('head', [0, 16, -12], 'body')
    h.add([-6, 8, -24], [12, 10, 12], P['cabeca'], 'fur', decor={'north': [(2, 2, 2, 1, '#1a0c06'), (8, 2, 2, 1, '#1a0c06'), (2, 2, 1, 1, P['olho']), (9, 2, 1, 1, P['olho'])]})
    h.add([-3.5, 8, -27], [7, 5, 3], P['focinho'], 'flat', decor={'north': [(1, 2, 2, 1, '#2a1810'), (4, 2, 2, 1, '#2a1810')]})
    h.add([-5.5, 10, -27], [1.5, 6, 1.5], P['presa'], 'bone')
    h.add([-6, 15, -26.5], [1.5, 2, 1.5], P['presa'], 'bone')
    h.add([4, 10, -27], [1.5, 6 if not P.get('morto') else 3, 1.5], P['presa'], 'bone')
    if not P.get('morto'): h.add([4.5, 15, -26.5], [1.5, 2, 1.5], P['presa'], 'bone')
    h.add([-7, 16, -16], [2, 3, 1], P['cabeca'], 'fur')
    h.add([5, 16, -16], [2, 3, 1], P['cabeca'], 'fur')
    for name, x, z in (('leg_fl', -6.5, -11), ('leg_fr', 1.5, -11), ('leg_bl', -6.5, 6), ('leg_br', 1.5, 6)):
        l = m.bone(name, [x + 2.5, 9, z + 2.5], 'body')
        l.add([x, 2, z], [5, 7, 5], P['pelo'], 'fur')
        l.add([x, 0, z], [5, 2, 5], '#1a1210', 'flat', decor={'north': [(2, 0, 1, 2, '#000000')]})
    t = m.bone('tail', [0, 20, 12], 'body')
    t.add([-0.5, 14, 12], [1, 6, 1], P['crina'], 'fur')
    t.add([-1, 12.5, 12], [2, 2, 1], P['crina'], 'fur')
    return m, {'walk': 'quad', 'tail': 'tail'}

ALL_NETHER = {'furia': furia, 'alma_penada': alma_penada, 'guerreiro_tartaro': guerreiro_tartaro, 'salamandra': salamandra,
              'satiro': satiro, 'satiro_bruto': lambda: satiro('satiro_bruto'), 'satiro_morto': lambda: satiro('satiro_morto'),
              'javali': javali, 'javali_morto': lambda: javali('javali_morto')}
