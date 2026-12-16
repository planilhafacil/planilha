# Montarias (Parte 2, Etapa 6): Pégaso, Grifo e Hipocampo. Frente = norte (-Z). 16 unidades = 1 bloco.
# Todas têm o osso 'sela' (só aparece com sela) e as asas têm duas partes (abrem e dobram).
from geo import Model
from models import GOLD

SELA = '#6b3f1f'; SELA2 = '#4a2a14'


def sela(m, parente, x0, y0, z0, w, d):
    """Sela de couro com borda dourada, abas dos lados e estribos."""
    s = m.bone('sela', [0, y0, z0 + d / 2], parente)
    s.add([x0, y0, z0], [w, 1.5, d], SELA, 'cloth', inflate=.15,
          decor={'up': [(0, 0, int(w), 1, GOLD), (0, int(d) - 1, int(w), 1, GOLD)]})
    s.add([-1.5, y0 + 1, z0 + d - 2], [3, 1.5, 2], SELA2, 'cloth')  # encosto
    s.add([-1, y0 + 1, z0], [2, 1.5, 1.5], SELA2, 'cloth')            # cabeça da sela
    for x in (x0 - 0.5, x0 + w):
        s.add([x, y0 - 5, z0 + 1.5], [0.5, 5.5, d - 3], SELA, 'cloth', decor={'all': [(0, 4, 6, 1, GOLD)]})
        s.add([x - 0.25 if x < 0 else x, y0 - 8, z0 + d / 2 - 1], [0.75, 3, 2], GOLD, 'metal')  # estribo
    return s


def asa(m, lado, parente, ombro, comp1, comp2, cores, escala=1.0):
    """Asa de penas em duas partes: 'lado_wing' (perto do corpo) e 'lado_wing2' (a ponta).
    cores = (cobertura, penas, pontas). A asa direita vai para -X, a esquerda para +X."""
    sg = -1 if lado == 'right' else 1
    cob, pena, ponta = cores
    x0, y0, z0 = ombro
    e = escala

    def caixa(xa, comprimento, y, z, larg, alt, cor, st, decor=None):
        xs = xa if sg > 0 else xa - comprimento
        return [xs, y, z], [comprimento, alt, larg], cor, st, decor

    a1 = m.bone(lado + '_wing', [x0, y0, z0], parente)
    # osso da asa (borda da frente), penas de cobertura e penas de trás (secundárias)
    for o, s, c, st, d in (
        caixa(x0, comp1, y0 - 0.75 * e, z0 - 1.5 * e, 3 * e, 1.5 * e, cob, 'feather'),
        caixa(x0, comp1, y0 - 0.5 * e, z0 + 1.5 * e, 4 * e, 1 * e, cob, 'feather',
              {'up': [(i, 0, 1, 4, pena) for i in range(1, int(comp1), 3)]}),
        caixa(x0, comp1, y0 - 0.3 * e, z0 + 5.5 * e, 7 * e, 0.6 * e, pena, 'feather',
              {'up': [(i, 0, 1, int(7 * e), cob) for i in range(0, int(comp1), 2)] + [(0, int(7 * e) - 1, int(comp1), 1, ponta)],
               'down': [(i, 0, 1, int(7 * e), cob) for i in range(0, int(comp1), 2)]}),
    ):
        a1.add(o, s, c, st, decor=d)
    xp = x0 + sg * comp1
    a2 = m.bone(lado + '_wing2', [xp, y0, z0], a1.name)
    for o, s, c, st, d in (
        caixa(xp, comp2 * 0.75, y0 - 0.6 * e, z0 - 1.25 * e, 2.5 * e, 1.2 * e, cob, 'feather'),
        caixa(xp, comp2, y0 - 0.3 * e, z0 + 1.25 * e, 10 * e, 0.6 * e, pena, 'feather',
              {'up': [(i, 0, 1, int(10 * e), cob) for i in range(0, int(comp2), 2)] +
                     ([(0, 0, 3, int(10 * e), ponta)] if sg < 0 else [(int(comp2) - 3, 0, 3, int(10 * e), ponta)]),
               'down': [(i, 0, 1, int(10 * e), cob) for i in range(0, int(comp2), 2)]}),
    ):
        a2.add(o, s, c, st, decor=d)
    return a1, a2


# ------------------------------------------------------------------ Pégaso: cavalo branco com asas
BRANCO = '#f4f2ec'; BRANCO2 = '#d9d6ce'; CRINA = '#f3e2a2'; CRINA2 = '#d8bd6a'; OLHO_P = '#4fb8ff'


def _cabeca_cavalo(m, parente, piv, cor, cor2, olho, crina, crina2, alto=0.0, diadema=None):
    """Pescoço inclinado, cabeça, focinho, orelhas, olhos dos lados e a crina (osso 'crina' para balançar)."""
    y = piv[1]; z = piv[2]
    h = m.bone('head', piv, parente)
    h.add([-2.5, y - 3, z - 3], [5, 13 + alto, 6], cor, 'fur', rotation=[30, 0, 0], pivot=[0, y - 3, z])
    topo_y = y - 3 + (13 + alto) * 0.866; topo_z = z - (13 + alto) * 0.5
    sy, sz = topo_y - 1.5, topo_z - 3
    olhos = [(1, 1, 2, 2, '#1a1a1a'), (1, 1, 1, 1, olho)]
    h.add([-3, sy, sz], [6, 5, 7], cor, 'fur', decor={'east': olhos, 'west': [(4, 1, 2, 2, '#1a1a1a'), (5, 1, 1, 1, olho)]})
    h.add([-2, sy - 1.5, sz - 5.5], [4, 4.5, 6], cor, 'fur', rotation=[20, 0, 0], pivot=[0, sy + 1, sz],
          decor={'north': [(0, 1, 1, 1, '#3a3030'), (3, 1, 1, 1, '#3a3030'), (1, 3, 2, 1, cor2)], 'down': [(1, 0, 2, 6, cor2)]})
    for x in (-2.6, 1.4):
        h.add([x, sy + 5, sz + 4.5], [1.2, 2.5, 1.2], cor, 'fur', decor={'north': [(0, 1, 1, 1, cor2)]})
    h.add([-1.5, sy + 3.5, sz - 0.5], [3, 1.5, 2.5], crina, 'fur')  # topete
    if diadema:
        h.add([-3, sy + 3.2, sz], [6, 0.8, 7], diadema, 'metal', inflate=.12,
              decor={'north': [(2, 0, 2, 1, '#4fd6ff')]})
    c = m.bone('crina', [0, y - 3, z], 'head')
    c.add([-1, y - 2.5, z + 2.5], [2, 14 + alto, 2.5], crina, 'fur', rotation=[30, 0, 0], pivot=[0, y - 3, z],
          decor={'east': [(1, i, 1, 1, crina2) for i in range(0, int(14 + alto), 3)],
                 'west': [(0, i, 1, 1, crina2) for i in range(1, int(14 + alto), 3)]})
    return h


def pegaso():
    m = Model('geometry.olimpo.pegaso', 128)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 16, 0], 'root')
    b.add([-5, 11, -11], [10, 10, 22], BRANCO, 'fur', decor={'down': [(2, 2, 6, 18, BRANCO2)]})
    b.add([-4.5, 12, -12], [9, 8.5, 1.5], BRANCO, 'fur')  # peito
    _cabeca_cavalo(m, 'body', [0, 20, -9], BRANCO, BRANCO2, OLHO_P, CRINA, CRINA2, diadema=GOLD)
    for name, x, z in (('leg_fl', -4.5, -10), ('leg_fr', 1, -10), ('leg_bl', -4.5, 6.5), ('leg_br', 1, 6.5)):
        l = m.bone(name, [x + 1.75, 12, z + 1.75], 'body')
        l.add([x, 2, z], [3.5, 10, 3.5], BRANCO, 'fur', decor={'north': [(0, 8, 4, 2, BRANCO2)]})
        l.add([x - 0.25, 0, z - 0.25], [4, 2, 4], GOLD, 'metal')
    t = m.bone('tail', [0, 19.5, 11], 'body', rotation=[35, 0, 0])
    t.add([-1.5, 8, 10.5], [3, 12, 3], CRINA, 'fur', decor={'south': [(1, i, 1, 1, CRINA2) for i in range(0, 12, 3)]})
    t.add([-2, 5, 10.25], [4, 4, 3.5], CRINA, 'fur')
    asa(m, 'right', 'body', [-5.6, 20, -7], 12, 14, ('#fbfaf6', '#eceae4', GOLD))
    asa(m, 'left', 'body', [5.6, 20, -7], 12, 14, ('#fbfaf6', '#eceae4', GOLD))
    sela(m, 'body', -5.5, 20.8, -7, 11, 9)
    return m, {'walk': 'quad', 'tail': 'tail', 'montaria': 'asas'}


# ------------------------------------------------------------------ Grifo: cabeça e asas de águia, corpo de leão
LEAO = '#c8964e'; LEAO2 = '#9a6a32'; PEITO = '#efe4c8'; BICO = '#f0b42c'; BICO2 = '#b97a14'
PENA_G = '#8a5a2e'; PENA_G2 = '#6b4322'; PONTA_G = '#2e1e10'; COB_G = '#b07a40'


def grifo():
    m = Model('geometry.olimpo.grifo', 128)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 18, 0], 'root')
    b.add([-6, 12, -2], [12, 11, 14], LEAO, 'fur', decor={'down': [(2, 2, 8, 10, '#e0c08a')]})       # corpo de leão
    b.add([-6.5, 12.5, -14], [13, 12, 12.5], PEITO, 'feather', decor={'up': [(0, 8, 13, 5, COB_G)]})  # peito de penas
    h = m.bone('head', [0, 24, -12], 'body')
    h.add([-3.5, 21, -16], [7, 9, 6], PEITO, 'feather', rotation=[20, 0, 0], pivot=[0, 21, -13])
    olho_d = [(2, 2, 3, 2, '#2a1a0a'), (3, 2, 2, 2, '#ffb020'), (4, 2, 1, 1, '#120a04'), (1, 1, 5, 1, '#8a6a40')]
    olho_e = [(3, 2, 3, 2, '#2a1a0a'), (3, 2, 2, 2, '#ffb020'), (3, 2, 1, 1, '#120a04'), (2, 1, 5, 1, '#8a6a40')]
    h.add([-4, 28, -20], [8, 7, 8], '#f7f2e6', 'feather', decor={'west': olho_d, 'east': olho_e, 'up': [(1, 5, 6, 3, PEITO)]})
    h.add([-2, 29, -25], [4, 4, 5], BICO, 'flat', decor={'up': [(1, 0, 2, 5, '#ffd25a')], 'north': [(0, 3, 4, 1, BICO2)]})  # bico
    h.add([-1.5, 26.5, -26], [3, 3.5, 2], BICO2, 'flat', rotation=[-15, 0, 0], pivot=[0, 29, -25])  # gancho do bico
    h.add([-1.5, 27.8, -24], [3, 1.2, 4], BICO2, 'flat')  # bico de baixo
    for x, r in ((-3.8, 15), (1.8, -15)):
        h.add([x, 34, -15], [2, 3.5, 1.5], COB_G, 'feather', rotation=[-30, 0, r], pivot=[x + 1, 34, -14])  # tufos
    # patas da frente de águia (garras) e de trás de leão
    for name, x in (('leg_fl', -5.5), ('leg_fr', 1.5)):
        l = m.bone(name, [x + 2, 14, -9], 'body')
        l.add([x, 7, -11], [4, 7.5, 4], PEITO, 'feather')
        l.add([x + 0.5, 2, -10.5], [3, 5, 3], '#e0b040', 'scales')
        l.add([x, 0, -12.5], [4, 2, 4.5], '#d8a838', 'scales',
              decor={'north': [(0, 0, 1, 2, '#1a1410'), (1, 1, 1, 1, '#1a1410'), (2, 1, 1, 1, '#1a1410'), (3, 0, 1, 2, '#1a1410')]})
    for name, x in (('leg_bl', -6), ('leg_br', 1.5)):
        l = m.bone(name, [x + 2.25, 15, 8.5], 'body')
        l.add([x, 3, 6], [4.5, 12, 5], LEAO, 'fur', decor={'east': [(1, 1, 3, 4, LEAO2)], 'west': [(1, 1, 3, 4, LEAO2)]})
        l.add([x - 0.25, 0, 5.25], [5, 3, 6], LEAO2, 'fur', decor={'north': [(0, 1, 1, 2, '#efe6cf'), (2, 1, 1, 2, '#efe6cf'), (4, 1, 1, 2, '#efe6cf')]})
    t = m.bone('tail', [0, 21.5, 12], 'body', rotation=[40, 0, 0])
    t.add([-1, 8, 11.5], [2, 13.5, 2], LEAO, 'fur')
    t.add([-2, 5, 11], [4, 4, 3], '#5a3a1e', 'fur')
    asa(m, 'right', 'body', [-7, 23.5, -10], 14, 16, (COB_G, PENA_G, PONTA_G), escala=1.15)
    asa(m, 'left', 'body', [7, 23.5, -10], 14, 16, (COB_G, PENA_G, PONTA_G), escala=1.15)
    sela(m, 'body', -6.5, 23.8, -9, 13, 10)
    return m, {'walk': 'quad', 'tail': 'tail', 'montaria': 'asas'}


# ------------------------------------------------------------------ Hipocampo: frente de cavalo e cauda de peixe
TEAL = '#2fa39a'; TEAL2 = '#1d6f78'; VENTRE = '#c9eee0'; FIN = '#6fe0ff'; FIN2 = '#2ab0d6'; CORAL = '#ff7f5a'


def hipocampo():
    m = Model('geometry.olimpo.hipocampo', 128)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 14, 0], 'root')
    b.add([-4.5, 9, -11], [9, 10, 14], TEAL, 'scales', decor={'down': [(1, 1, 7, 12, VENTRE)]})
    b.add([-4, 9.5, -12], [8, 8.5, 1.5], VENTRE, 'scales')  # peito claro
    h = _cabeca_cavalo(m, 'body', [0, 18, -9], TEAL, TEAL2, '#ffe04a', FIN, FIN2, diadema=None)
    # nadadeiras no lugar das orelhas e uma concha dourada na testa
    sy = 18 - 3 + 13 * 0.866 - 1.5; sz = -9 - 13 * 0.5 - 3
    h.add([-4.2, sy + 1.5, sz + 3], [1, 3.5, 3.5], FIN, 'flat', decor={'all': [(0, 1, 4, 1, FIN2)]})
    h.add([3.2, sy + 1.5, sz + 3], [1, 3.5, 3.5], FIN, 'flat', decor={'all': [(0, 1, 4, 1, FIN2)]})
    h.add([-1, sy + 4.6, sz - 0.6], [2, 1.2, 1.2], CORAL, 'flat', decor={'north': [(0, 0, 1, 1, '#ffd0b0')]})
    for name, x in (('leg_fl', -4), ('leg_fr', 1)):
        l = m.bone(name, [x + 1.5, 10, -8.5], 'body')
        l.add([x, 3, -10], [3, 7.5, 3], TEAL, 'scales')
        l.add([x - 0.75, 0, -11.5], [4.5, 3, 5], FIN, 'flat', decor={'up': [(1, 0, 1, 5, FIN2), (3, 0, 1, 5, FIN2)]})  # pata-nadadeira
    # cauda de peixe em 3 partes e a barbatana no fim
    t1 = m.bone('tail1', [0, 14, 3], 'body', rotation=[-12, 0, 0])
    t1.add([-4, 9.5, 2.5], [8, 8.5, 7.5], TEAL, 'scales', decor={'down': [(1, 0, 6, 7, VENTRE)]})
    t1.add([-0.5, 18, 3], [1, 3, 6], FIN, 'flat', decor={'all': [(0, 0, 6, 1, FIN2)]})  # barbatana de cima
    t2 = m.bone('tail2', [0, 13.5, 10], 'tail1', rotation=[-14, 0, 0])
    t2.add([-3, 10.5, 9.5], [6, 6.5, 7.5], TEAL, 'scales', decor={'down': [(1, 0, 4, 7, VENTRE)]})
    t3 = m.bone('tail3', [0, 13.5, 17], 'tail2', rotation=[18, 0, 0])
    t3.add([-2, 11.5, 16.5], [4, 4.5, 6.5], TEAL2, 'scales')
    f = m.bone('cauda', [0, 13.5, 23], 'tail3', rotation=[12, 0, 0])
    f.add([-6, 13, 22.5], [12, 1, 6], FIN, 'flat', decor={'up': [(i, 0, 1, 6, FIN2) for i in range(1, 12, 2)]})
    f.add([-1, 12.5, 22.5], [2, 2, 3], TEAL2, 'scales')
    sela(m, 'body', -5, 18.8, -9, 10, 8)
    return m, {'walk': 'quad', 'montaria': 'nado'}


ALL_MONTARIAS = {'pegaso': pegaso, 'grifo': grifo, 'hipocampo': hipocampo}
