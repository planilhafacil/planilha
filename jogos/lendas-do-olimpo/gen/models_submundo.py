# Submundo (Parte 2, Etapa 4): Cérbero, Hades e o Filhote de Cérbero. Frente = norte (-Z). 16 unidades = 1 bloco.
from geo import Model
from models import segurar, GOLD

PELO = '#2c2422'; PELO2 = '#4a2a1e'; FOCINHO = '#3e3230'; OLHO = '#ff3020'; BRILHO = '#ffd04a'
FOGO = '#ff7a1a'; LUZ = '#fff0a0'
COBRA = '#2f4a22'; COLEIRA = '#2a1a12'
AZUL = '#4fd6ff'; AZUL_CLARO = '#d8fbff'

def _cabeca_cao(m, nome, parente, piv, x, y, z, w, rot=None, escala=1.0, fofo=False, pescoco=True, pelo=None, coleira=COLEIRA, olho=OLHO):
    """Cabeça de cão: pescoço com coleira de espinhos, cabeça, focinho, dentes, orelhas e olhos acesos."""
    h = m.bone(nome, piv, parente, rotation=rot)
    s = escala
    d = w  # largura da cabeça
    P = pelo or PELO
    # pescoço e coleira
    if pescoco: h.add([x - d * 0.35, y - 3 * s, z + d * 0.55], [d * 0.7, d * 0.75, d * 0.8], P, 'fur')
    if pescoco: h.add([x - d * 0.4, y - 2.5 * s, z + d * 0.75], [d * 0.8, 2.5 * s, d * 0.55], coleira, 'flat', inflate=.25,
          decor={'all': [(1, 1, 1, 1, GOLD), (4, 1, 1, 1, GOLD), (7, 1, 1, 1, GOLD)]})
    if not fofo and pescoco:
        for dx in (-d * 0.42, d * 0.42 - 1):
            h.add([x + dx, y - 1.8 * s, z + d * 0.95], [1, 1, 1], GOLD, 'metal', inflate=.15)
    # cabeça
    d = int(round(d)) if fofo else d
    olhos = [(1, 2, 3, 1, '#120606'), (d - 4, 2, 3, 1, '#120606'), (1, 3, 3, 1, olho), (d - 4, 3, 3, 1, olho), (2, 3, 1, 1, BRILHO), (d - 3, 3, 1, 1, BRILHO)]
    if fofo:
        olhos = [(0, 1, 2, 2, '#ffffff'), (d - 2, 1, 2, 2, '#ffffff'), (1, 2, 1, 1, '#ff6a1a'), (d - 2, 2, 1, 1, '#ff6a1a')] if d >= 5 else \
                [(0, 1, 1, 2, '#ffffff'), (d - 1, 1, 1, 2, '#ffffff'), (0, 2, 1, 1, '#ff6a1a'), (d - 1, 2, 1, 1, '#ff6a1a')]
    h.add([x - d / 2, y, z], [d, d * 0.9, d * 0.9], P, 'fur', decor={'north': olhos, 'up': [(1, 1, d - 2, 2, PELO2)]})
    # focinho com dentes (e a boca acesa por dentro)
    fw, fl = d * 0.6, d * 0.5
    dentes = [(0, round(fw * 0.4), 1, 1, '#f0ead8'), (round(fw) - 1, round(fw * 0.4), 1, 1, '#f0ead8')]
    h.add([x - fw / 2, y, z - fl], [fw, d * 0.5, fl], FOCINHO, 'fur',
          decor={'north': [(round(fw / 2) - 1, 0, 2, 1, '#0a0606'), (1, round(d * 0.5) - 1, round(fw) - 2, 1, FOGO)] + ([] if fofo else dentes)})
    if not fofo:
        h.add([x - fw / 2 + 0.5, y - 1, z - fl + 0.5], [fw - 1, 1, fl - 0.5], FOGO, 'glow')
    # orelhas
    ow = max(1.5, d * 0.22)
    if fofo:
        h.add([x - d / 2 - 0.8, y + d * 0.25, z + d * 0.3], [1, d * 0.6, ow], PELO2, 'fur')
        h.add([x + d / 2 - 0.2, y + d * 0.25, z + d * 0.3], [1, d * 0.6, ow], PELO2, 'fur')
    else:
        h.add([x - d / 2, y + d * 0.9, z + d * 0.5], [ow, d * 0.4, ow], P, 'fur', decor={'north': [(0, 0, 1, 1, PELO2)]})
        h.add([x + d / 2 - ow, y + d * 0.9, z + d * 0.5], [ow, d * 0.4, ow], P, 'fur', decor={'north': [(0, 0, 1, 1, PELO2)]})
    return h

# ------------------------------------------------------------------ Cérbero (chefão do Templo do Submundo)
def cerbero(var='cerbero'):
    amigo = var == 'cerbero_amigo'
    cab = dict(coleira='#a8201a', olho='#ffb020') if amigo else {}
    m = Model('geometry.olimpo.%s' % var, 128)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 22, 0], 'root')
    b.add([-8, 16, -10], [16, 14, 24], PELO, 'fur', decor={'east': [(6, 2, 1, 9, PELO2), (13, 3, 1, 8, PELO2)], 'west': [(6, 2, 1, 9, PELO2), (13, 3, 1, 8, PELO2)],
                                                      'down': [(3, 3, 10, 18, '#2c2420')]})
    b.add([-10, 19, -14], [20, 14, 10], PELO, 'fur', decor={'north': [(4, 9, 12, 5, '#2c2420')]})  # peito largo
    # chamas nas costas (juba de fogo)
    for z, alt in ((-12, 5), (-6, 4), (0, 4), (6, 3)):
        b.add([-1.5, 33 if z < -6 else 30, z], [3, alt, 3], FOGO, 'glow', decor={'up': [(1, 1, 1, 1, LUZ)]})
    # três cabeças: a do meio na frente e as dos lados abertas
    _cabeca_cao(m, 'head', 'body', [0, 29, -14], 0, 27, -27, 10, **cab)
    _cabeca_cao(m, 'cabeca_d', 'body', [-7, 28, -12], -10, 25, -23, 9, rot=[0, 30, 0], **cab)
    _cabeca_cao(m, 'cabeca_e', 'body', [7, 28, -12], 10, 25, -23, 9, rot=[0, -30, 0], **cab)
    # patas com garras
    for name, x, z in (('leg_fl', -8, -12), ('leg_fr', 2, -12), ('leg_bl', -8, 6), ('leg_br', 2, 6)):
        l = m.bone(name, [x + 3, 20, z + 3], 'body')
        l.add([x, 3, z], [6, 17, 6], PELO, 'fur')
        l.add([x - 0.5, 0, z - 1], [7, 3, 7.5], '#141010', 'flat', decor={'north': [(1, 1, 1, 2, '#e8dcc0'), (3, 1, 1, 2, '#e8dcc0'), (5, 1, 1, 2, '#e8dcc0')]})
    # rabo de serpente
    t1 = m.bone('tail1', [0, 27, 14], 'body', rotation=[35, 0, 0])
    t1.add([-1.5, 25.5, 14], [3, 3, 8], COBRA, 'scales')
    t2 = m.bone('tail2', [0, 27, 22], 'tail1', rotation=[-25, 0, 0])
    t2.add([-1.25, 25.75, 22], [2.5, 2.5, 7], COBRA, 'scales', decor={'down': [(0, 0, 2, 7, '#8a9a4a')]})
    t3 = m.bone('tail3', [0, 27, 29], 'tail2', rotation=[-20, 0, 0])
    t3.add([-2, 25, 29], [4, 3.5, 5], COBRA, 'scales', decor={'south': [(0, 1, 1, 1, '#ffcc33'), (3, 1, 1, 1, '#ffcc33')]})
    t3.add([-0.5, 25.5, 34], [1, 0.5, 2], '#c0201a', 'flat')
    if amigo:  # plaquinha dourada de bichinho na coleira do meio
        m.bones[[bb.name for bb in m.bones].index('head')].add([-1, 22.5, -19], [2, 2, 0.5], GOLD, 'metal')
    return m, {'walk': 'quad', 'tailchain': ['tail1', 'tail2', 'tail3'], 'cabecas': ('cabeca_d', 'cabeca_e'), 'senta': amigo}

# ------------------------------------------------------------------ Filhote de Cérbero (bichinho do jogador)
def cerberinho():
    m = Model('geometry.olimpo.cerberinho', 64)
    PF = '#4a3a34'
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 6, 0], 'root')
    b.add([-3, 3.5, -4], [6, 5, 9], PF, 'fur', decor={'down': [(1, 1, 4, 7, '#7a5a4a')], 'east': [(3, 1, 3, 2, PELO2)], 'west': [(3, 1, 3, 2, PELO2)]})
    b.add([-3.5, 7, -4.5], [7, 2, 2.5], '#a8201a', 'flat', inflate=.2, decor={'all': [(1, 0, 1, 1, GOLD), (4, 0, 1, 1, GOLD)]})  # coleira
    _cabeca_cao(m, 'head', 'body', [0, 8, -4], 0, 7.5, -10, 6, escala=0.5, fofo=True, pescoco=False, pelo=PF)
    _cabeca_cao(m, 'cabeca_d', 'body', [-3, 7.5, -4], -3.6, 7, -8.5, 4, rot=[0, 15, 0], escala=0.45, fofo=True, pescoco=False, pelo=PF)
    _cabeca_cao(m, 'cabeca_e', 'body', [3, 7.5, -4], 3.6, 7, -8.5, 4, rot=[0, -15, 0], escala=0.45, fofo=True, pescoco=False, pelo=PF)
    for name, x, z in (('leg_fl', -3, -4), ('leg_fr', 1, -4), ('leg_bl', -3, 3), ('leg_br', 1, 3)):
        l = m.bone(name, [x + 1, 3.5, z + 1], 'body')
        l.add([x, 0, z], [2, 3.5, 2], PF, 'fur', decor={'north': [(0, 3, 2, 1, '#1a1210')]})
    t = m.bone('tail', [0, 8, 5], 'body', rotation=[50, 0, 0])
    t.add([-0.5, 7.5, 5], [1, 1, 4], PF, 'fur')
    t.add([-1, 7, 8.5], [2, 2, 2], FOGO, 'glow', decor={'south': [(0, 0, 1, 1, LUZ)]})
    return m, {'walk': 'quad', 'tail': 'tail', 'cabecas': ('cabeca_d', 'cabeca_e'), 'senta': True}

# ------------------------------------------------------------------ Hades (chefão final do Submundo)
def hades():
    m = Model('geometry.olimpo.hades', 128)
    PELE = '#9aa3b4'; ROBE = '#1a1424'; ROBE2 = '#3a1a4a'; FERRO = '#2a2a34'; CABELO = '#121016'
    RASGO = lambda w: [(x, -1, 1, 1, (0, 0, 0, 0)) for x in range(0, w, 3)] + [(x + 1, -2, 1, 1, (0, 0, 0, 0)) for x in range(0, w, 6)]
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 22, 0], 'root')
    b.add([-6, 22, -3.5], [12, 16, 7], ROBE, 'cloth', decor={'north': [(5, 0, 2, 16, GOLD)], 'all': [(0, 15, 12, 1, GOLD)]})
    b.add([-5, 28, -4], [10, 10, 1], FERRO, 'metal', decor={'north': [(3, 2, 4, 3, '#d8d0c0'), (4, 3, 1, 1, '#0a0a0a'), (6, 3, 1, 1, '#0a0a0a'), (4, 6, 2, 1, '#8a8478')]})
    b.add([-6, 22, -3.5], [12, 2, 7], GOLD, 'metal', inflate=.3)
    # ombreiras com espinhos
    for x in (-10, 5):
        b.add([x, 35, -4], [5, 4, 8], FERRO, 'metal', decor={'up': [(1, 2, 3, 1, GOLD)]})
        b.add([x + 1.5, 39, -1], [2, 3, 2], '#4a4a56', 'metal')
    # saia da túnica (balança ao andar)
    d = m.bone('dress', [0, 22, 0], 'body')
    d.add([-6.5, 3, -4], [13, 19, 8], ROBE, 'grad', color2=ROBE2, decor={'north': [(5, 0, 3, 19, '#100c16')], 'all': RASGO(13)})
    d.add([-4.5, 0, -3.5], [4, 3, 6], FERRO, 'metal')
    d.add([0.5, 0, -3.5], [4, 3, 6], FERRO, 'metal')
    # capa
    mt = m.bone('manto', [0, 38, 3.5], 'body')
    mt.add([-7.5, 4, 3.5], [15, 34, 1.5], '#0e0a14', 'grad', color2=ROBE2, decor={'south': RASGO(15), 'north': [(0, 0, 15, 2, GOLD)]})
    # cabeça: pele pálida azulada, olhos de fogo azul, barba e cabelo escuros
    h = m.bone('head', [0, 38, 0], 'body')
    h.add([-4.5, 38, -4.5], [9, 10, 9], PELE, 'pele', decor={'north': [(1, 3, 3, 1, '#1a1c26'), (5, 3, 3, 1, '#1a1c26'), (2, 4, 2, 1, AZUL), (5, 4, 2, 1, AZUL),
                                                                (4, 5, 1, 2, '#7a8294'), (3, 8, 3, 1, '#2a2a30')]})
    h.add([-4.8, 39, 2.5], [9.6, 10, 2.4], CABELO, 'fur')
    h.add([-5, 46.5, -4.8], [10, 2, 9.8], CABELO, 'fur', inflate=.1)
    h.add([-5, 39, -3], [1, 8, 6], CABELO, 'fur')
    h.add([4, 39, -3], [1, 8, 6], CABELO, 'fur')
    br = m.bone('barba', [0, 40, -4.5], 'head')
    br.add([-3.5, 33, -5.2], [7, 6, 2], '#3a3a44', 'fur', decor={'north': [(2, 0, 3, 1, '#5a1a2a'), (0, 5, 1, 1, (0, 0, 0, 0)), (6, 5, 1, 1, (0, 0, 0, 0)), (3, 5, 1, 1, (0, 0, 0, 0))]})
    # coroa de chamas azuis (fogo das almas)
    c = m.bone('coroa', [0, 48, 0], 'head')
    c.add([-5, 47.5, -5], [10, 2, 10], FERRO, 'metal', decor={'all': [(1, 0, 1, 1, GOLD), (4, 0, 2, 1, GOLD), (8, 0, 1, 1, GOLD)]})
    for (x, z, alt) in ((-4.5, -5.2, 4), (-1, -5.6, 6), (2.5, -5.2, 4), (-5.2, -1, 3), (4.2, -1, 3), (-3, 3.8, 3), (1, 3.8, 4)):
        c.add([x, 49.5, z], [2, alt, 1.4], AZUL, 'glow', decor={'all': [(0, 0, 2, 1, AZUL_CLARO)]})
    # braço direito com o bidente
    ra = m.bone('right_arm', [-7.5, 36, 0], 'body')
    ra.add([-10, 23, -2], [4, 13, 4], ROBE, 'cloth')
    ra.add([-10.25, 23, -2.25], [4.5, 4, 4.5], FERRO, 'metal', decor={'all': [(0, 0, 4, 1, GOLD)]})
    ra.add([-9.5, 20, -1.5], [3, 3, 3], PELE, 'pele')
    bd = segurar(m, ra, 30, [-8, 21.5, 0], 'bidente')
    bd.add([-8.75, -6, -0.75], [1.5, 54, 1.5], '#24242a', 'metal', decor={'all': [(0, 20, 1, 2, GOLD), (0, 32, 1, 2, GOLD)]})
    bd.add([-11.5, 47, -0.9], [7, 1.6, 1.8], FERRO, 'metal')
    bd.add([-11.5, 48.6, -0.75], [1.5, 7, 1.5], '#b8c4d4', 'metal', decor={'up': [(0, 0, 1, 1, AZUL_CLARO)]})
    bd.add([-6, 48.6, -0.75], [1.5, 7, 1.5], '#b8c4d4', 'metal', decor={'up': [(0, 0, 1, 1, AZUL_CLARO)]})
    bd.add([-11.75, 54, -1], [2, 2, 2], AZUL, 'glow')
    bd.add([-6.25, 54, -1], [2, 2, 2], AZUL, 'glow')
    # braço esquerdo com uma chama de alma na mão
    la = m.bone('left_arm', [7.5, 36, 0], 'body')
    la.add([6, 23, -2], [4, 13, 4], ROBE, 'cloth')
    la.add([5.75, 23, -2.25], [4.5, 4, 4.5], FERRO, 'metal', decor={'all': [(0, 0, 4, 1, GOLD)]})
    la.add([6.5, 20, -1.5], [3, 3, 3], PELE, 'pele')
    ch = m.bone('chama', [8, 17, 0], 'left_arm')
    ch.add([6.5, 15, -1.5], [3, 4, 3], AZUL, 'glow', decor={'up': [(1, 1, 1, 1, AZUL_CLARO)]})
    ch.add([7.25, 19, -0.75], [1.5, 2, 1.5], AZUL_CLARO, 'glow')
    return m, {'walk': 'robe', 'chama': 'chama'}

# ------------------------------------------------------------------ Guerreiro do Exército dos Mortos (aliado de quem tem a graça de Hades)
def sombra_guerreiro():
    """Soldado grego fantasma: azul e roxo, meio transparente (o build deixa a textura translúcida), com espada e escudo."""
    m = Model('geometry.olimpo.sombra_guerreiro', 64)
    ALMA = '#6f9fe8'; ALMA2 = '#3a4fa8'; METAL = '#7a6ad8'; METAL2 = '#4a3a9a'; CAPA = '#2a1f6a'; OLHO_A = '#e8fcff'
    RASGO = lambda w: [(x, -1, 1, 1, (0, 0, 0, 0)) for x in range(0, w, 2)] + [(x + 1, -2, 1, 1, (0, 0, 0, 0)) for x in range(0, w, 4)]
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    b.add([-4, 12, -2], [8, 12, 4], ALMA, 'grad', color2=ALMA2)
    b.add([-4, 15, -2], [8, 9, 4], METAL, 'metal', inflate=.45, decor={'north': [(3, 2, 2, 1, OLHO_A), (1, 5, 6, 1, METAL2)]})
    b.add([-4, 10, -2], [8, 3, 4], CAPA, 'cloth', inflate=.55, decor={'all': [(0, 2, 8, 1, '#8a6aff')] + RASGO(8)})
    mt = m.bone('capa', [0, 24, 2.5], 'body')
    mt.add([-4, 8, 2.5], [8, 16, 1], CAPA, 'grad', color2=ALMA2, decor={'south': RASGO(8), 'north': RASGO(8)})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], ALMA, 'grad', color2=ALMA2, decor={'north': [(1, 4, 2, 2, '#0c1030'), (5, 4, 2, 2, '#0c1030'), (1, 4, 2, 1, OLHO_A), (5, 4, 2, 1, OLHO_A), (2, 7, 4, 1, '#2a3a7a')]})
    h.add([-4, 28, -4], [8, 4, 8], METAL, 'metal', inflate=.6, decor={'north': [(3, 2, 2, 2, METAL2)]})
    h.add([-4, 25, -4], [2, 3, 1], METAL, 'metal', inflate=.6)
    h.add([2, 25, -4], [2, 3, 1], METAL, 'metal', inflate=.6)
    m.bone('crista', [0, 32.6, 0], 'head').add([-0.5, 32.6, -5], [1, 4, 10], '#9fe8ff', 'glow')
    ra = m.bone('right_arm', [-5, 22, 0], 'body')
    ra.add([-6, 12, -1], [2, 12, 2], ALMA, 'grad', color2=ALMA2)
    ra.add([-7, 20, -2], [3, 3, 4], METAL, 'metal')
    la = m.bone('left_arm', [5, 22, 0], 'body')
    la.add([4, 12, -1], [2, 12, 2], ALMA, 'grad', color2=ALMA2)
    la.add([4, 20, -2], [3, 3, 4], METAL, 'metal')
    # espada curta grega (xífos) de alma
    es = segurar(m, ra, 30, [-5, 13, 0], 'espada', incl=20)
    es.add([-5.5, 11, -1.5], [1, 1, 3], METAL2, 'metal')
    es.add([-5.5, 12, -0.5], [1, 12, 1], '#b8f0ff', 'glow', decor={'all': [(0, 0, 1, 2, '#e8fcff')]})
    es.add([-5.5, 9, -0.5], [1, 2, 1], METAL2, 'metal')
    # escudo redondo (hóplon) com a marca de Hades
    sc = segurar(m, la, 20, [5, 13, 0], 'escudo')
    sc.add([1, 10, -2.2], [8, 12, 1], METAL, 'metal', decor={'north': [(2, 3, 4, 6, METAL2), (3, 4, 2, 4, '#9fe8ff')]})
    sc.add([-1, 12, -2], [12, 8, 1], METAL, 'metal', decor={'north': [(4, 1, 4, 6, METAL2), (5, 2, 2, 4, '#9fe8ff')]})
    # pernas que somem em fumaça (as pontas ficam transparentes)
    for side, x in (('right_leg', -3), ('left_leg', 1)):
        l = m.bone(side, [x + 1, 12, 0], 'body')
        l.add([x, 0, -1], [2, 12, 2], ALMA, 'grad', color2='#1a2050', decor={'all': [(0, -1, 1, 1, (0, 0, 0, 0)), (1, -2, 1, 1, (0, 0, 0, 0))]})
        l.add([x - .5, 5, -1.5], [3, 5, 3], METAL, 'metal')
    return m, {'walk': 'biped', 'arms_static': True, 'fantasma': True}

ALL_SUBMUNDO = {'cerbero': cerbero, 'cerberinho': cerberinho, 'cerbero_amigo': lambda: cerbero('cerbero_amigo'), 'hades': hades, 'sombra_guerreiro': sombra_guerreiro}
