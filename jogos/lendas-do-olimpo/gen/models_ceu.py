# Céu (Etapa 4, Zeus): a Águia de Zeus (guardiã gigante do templo no End), o Filhote de Águia, a Águia montaria,
# Zeus (o chefão mais forte) e o Raio Mestre que ele arremessa (o mesmo voa quando o jogador arremessa o dele).
# Frente = norte (-Z). 16 unidades = 1 bloco.
from geo import Model
from models import segurar
from models_montarias import asa, sela

# ------------------------------------------------------------------ águias (guardiã, filhote e montaria)
# penas douradas e de bronze; olhos azuis de raio
CORES_AGUIA = dict(cob='#e0a81e', pena='#b87a26', ponta='#5a3612', peito='#f4cf5a', peito2='#d9a52a', cabeca='#fbe6a0',
                   cabeca2='#f2cf6e', bico='#f0b42c', bico2='#8a5a10', olho='#7ff3ff', garra='#b06a26', unha='#1c140c',
                   pata='#e0a03a', cauda='#c8892a', cauda2='#6a4216')
CORES_FILHOTE = dict(cob='#f7e2a0', pena='#e8c870', ponta='#b08a3a', peito='#fff4d0', peito2='#f2dfa0', cabeca='#fff8e0',
                     cabeca2='#f4e6b0', bico='#f6c24a', bico2='#a8781e', olho='#5fd8ff', garra='#e8b048', unha='#3a2a14',
                     pata='#f0c050', cauda='#f0d488', cauda2='#c8a050')


def aguia(ident, k, cores, tex=256, filhote=False, com_sela=False, pernas=('leg_bl', 'leg_br')):
    """Águia: peito largo, pescoço, cabeça com bico em gancho, asas de penas em duas partes (abrem e dobram),
    leque do rabo e as patas com garras (osso de cada pata, para agarrar). k = tamanho (1 = águia de montar)."""
    C = cores
    m = Model(ident, tex)
    s = lambda v: round(v * k, 2)
    m.bone('root', [0, 0, 0])
    yb = s(18)                                  # altura do meio do corpo
    b = m.bone('body', [0, yb, 0], 'root')
    # corpo: costas de penas e o peito mais claro, bem largo na frente
    b.add([s(-7), yb - s(6), s(-11)], [s(14), s(12), s(24)], C['pena'], 'feather',
          decor={'up': [(i, 0, 1, int(s(24)), C['cob']) for i in range(1, int(s(14)), 3)]})
    b.add([s(-6.5), yb - s(7), s(-14)], [s(13), s(12), s(9)], C['peito'], 'feather',
          decor={'north': [(i, j, 1, 1, C['peito2']) for i in range(0, int(s(13)), 2) for j in range(1, int(s(12)), 3)]})
    if filhote:   # penugem: o filhote é uma bolinha fofa
        b.add([s(-7.5), yb - s(6.5), s(-12)], [s(15), s(13), s(22)], C['peito'], 'fur', inflate=.3)
    # pescoço e cabeça
    hp = [0, yb + s(4), s(-12)]
    h = m.bone('head', hp, 'body')
    h.add([s(-4.5), yb + s(1), s(-17)], [s(9), s(9), s(8)], C['cabeca2'], 'feather')                    # pescoço
    hw, hh, hl = (s(10), s(10), s(10)) if filhote else (s(9), s(9), s(11))
    hy, hz = yb + s(6), s(-24)
    olho = [(1, 2, 3, 2, '#1a1008'), (2, 2, 2, 2, C['olho']), (3, 2, 1, 1, '#ffffff')]
    olho2 = [(int(hl) - 4, 2, 3, 2, '#1a1008'), (int(hl) - 4, 2, 2, 2, C['olho']), (int(hl) - 4, 2, 1, 1, '#ffffff')]
    h.add([-hw / 2, hy, hz], [hw, hh, hl], C['cabeca'], 'feather', decor={'west': olho, 'east': olho2, 'up': [(1, 6, int(hw) - 2, 3, C['cabeca2'])]})
    # sobrancelha de osso (cara brava de águia) e as penas da nuca
    if not filhote:
        h.add([-hw / 2 - 0.3, hy + hh * 0.62, hz - 0.3], [hw + 0.6, s(1.4), s(5)], C['cabeca2'], 'feather')
        nuca = m.bone('nuca', [0, hy + hh * 0.5, hz + hl], 'head', rotation=[-25, 0, 0])
        nuca.add([s(-3), hy + hh * 0.2, hz + hl - s(1)], [s(6), s(5), s(6)], C['cabeca2'], 'feather',
                 decor={'all': [(i, 0, 1, 5, C['cob']) for i in range(0, 6, 2)]})
    # bico: de cima, curvo, com a ponta escura em gancho; o de baixo abre no grito
    bw = s(5) if not filhote else s(4.5)
    h.add([-bw / 2, hy + s(2.5), hz - s(6)], [bw, s(4.5), s(6.5)], C['bico'], 'flat',
          decor={'up': [(1, 0, max(1, int(bw) - 2), int(s(6)), '#ffd86a')], 'north': [(0, int(s(4)) - 1, int(bw), 1, C['bico2'])]})
    h.add([-bw / 2 + s(0.6), hy + s(0.4), hz - s(7.5)], [bw - s(1.2), s(3.6), s(2.2)], C['bico2'], 'flat',
          rotation=[-18, 0, 0], pivot=[0, hy + s(3.5), hz - s(6)])
    bico = m.bone('bico', [0, hy + s(2), hz - s(1)], 'head')
    bico.add([-bw / 2 + s(0.5), hy + s(1), hz - s(5.5)], [bw - s(1), s(1.6), s(5)], C['bico'], 'flat')
    # asas
    ombro_y = yb + s(4.5)
    comp1, comp2 = s(16), s(19)
    asa(m, 'right', 'body', [s(-7), ombro_y, s(-8)], comp1, comp2, (C['cob'], C['pena'], C['ponta']), escala=k * (0.7 if filhote else 1.25))
    asa(m, 'left', 'body', [s(7), ombro_y, s(-8)], comp1, comp2, (C['cob'], C['pena'], C['ponta']), escala=k * (0.7 if filhote else 1.25))
    # rabo em leque
    t = m.bone('tail', [0, yb + s(2), s(12)], 'body', rotation=[-8, 0, 0])
    tw = s(16) if not filhote else s(8)
    t.add([-tw / 2, yb + s(1), s(12)], [tw, s(1.4), s(14) if not filhote else s(5)], C['cauda'], 'feather',
          decor={'up': [(i, 0, 1, int(s(14)), C['cauda2']) for i in range(0, int(tw), 2)] + [(0, int(s(14)) - 2, int(tw), 2, C['ponta'])],
                 'down': [(i, 0, 1, int(s(14)), C['cauda2']) for i in range(0, int(tw), 2)]})
    # patas: coxa de penas, canela escamosa e quatro garras pretas
    for nome, sx in ((pernas[0], -1), (pernas[1], 1)):
        x = sx * s(4)
        l = m.bone(nome, [x, yb - s(5), s(1)], 'body')
        l.add([x - s(2.5), yb - s(10), s(-1.5)], [s(5), s(6), s(5)], C['peito2'], 'feather')
        l.add([x - s(1.2), yb - s(16), s(-0.5)], [s(2.4), s(6.5), s(2.4)], C['pata'], 'scales')
        g = m.bone('garra_' + ('d' if sx < 0 else 'e'), [x, yb - s(16), s(0.5)], nome)
        g.add([x - s(2), yb - s(18), s(-3)], [s(4), s(2), s(4.5)], C['garra'], 'scales',
              decor={'north': [(0, 0, 1, 2, C['unha']), (1, 1, 1, 1, C['unha']), (2, 1, 1, 1, C['unha']), (3, 0, 1, 2, C['unha'])]})
        g.add([x - s(0.6), yb - s(18.2), s(1.2)], [s(1.2), s(1.2), s(2.4)], C['unha'], 'bone')   # dedo de trás
        if not filhote:
            for i, dx in enumerate((-1.6, -0.5, 0.6, 1.6)):
                g.add([x + s(dx) - s(0.35), yb - s(18.8), s(-4.2)], [s(0.7), s(1.4), s(1.6)], C['unha'], 'bone')
    if com_sela:
        sela(m, 'body', s(-5.5), yb + s(5.8), s(-6), s(11), s(10))
    return m


def aguia_zeus():
    """A Águia de Zeus: uma águia dourada gigante (asas de ponta a ponta com uns 10 blocos)."""
    m = aguia('geometry.olimpo.aguia', 1.9, CORES_AGUIA, tex=256)
    return m, {'walk': 'aguia'}


def filhote_aguia():
    m = aguia('geometry.olimpo.filhote_aguia', 0.42, CORES_FILHOTE, tex=64, filhote=True)
    return m, {'walk': 'biped_ave', 'senta': True}


def aguia_montaria():
    m = aguia('geometry.olimpo.aguia_montaria', 1.15, CORES_AGUIA, tex=128, com_sela=True)
    return m, {'walk': 'quad', 'tail': 'tail', 'montaria': 'asas'}


# ------------------------------------------------------------------ Zeus
PELE_Z = '#d8a882'; CABELO_Z = '#f2f2f4'; CABELO_Z2 = '#c8ccd6'; TOGA = '#f6f1e4'; TOGA2 = '#d8d0bc'
CEU = '#3a6fd0'; CEU2 = '#1c3a7a'; NUVEM = '#8a94a8'; RAIO = '#fff6a0'; RAIO2 = '#7ff3ff'; OURO = '#e8b830'; LOURO = '#3f8a3a'; LOURO2 = '#2a6a2a'


def raios(w, y):
    """Desenho de raio em zigue-zague (para a barra da toga e a capa)."""
    out = []
    for x in range(0, w):
        out.append((x, y + (x % 4 if x % 8 < 4 else 3 - x % 4) // 2, 1, 1, RAIO2))
    return out


def keraunos(osso, cx, cy, cz, comp, eixo='y', escala=1.0):
    """O Raio Mestre (keraunos grego): cabo de ouro no meio e, nas duas pontas, um raio grosso em zigue-zague
    com duas pontas menores abertas para os lados. eixo 'y' = em pé (na mão de Zeus); 'z' = deitado (voando)."""
    e = escala
    cabo = 5 * e
    def caixa(a, u, tam, cor, st, decor=None):
        # a = começo ao longo do eixo, u = desvio para o lado; tam = (comprimento no eixo, largura)
        L, W = tam
        if eixo == 'y':
            osso.add([cx + u - W / 2, cy + a, cz - W / 2], [W, L, W], cor, st, decor=decor)
        else:
            osso.add([cx + u - W / 2, cy - W / 2, cz + a], [W, W, L], cor, st, decor=decor)
    # cabo com faixas escuras e a pedra azul do meio
    caixa(-cabo / 2, 0, (cabo, 2.0 * e), OURO, 'metal', {'all': [(0, 1, 2, 1, '#8a6a1a'), (0, 3, 2, 1, '#8a6a1a')]})
    caixa(-1.0 * e, 0, (2.0 * e, 2.8 * e), RAIO2, 'glow')
    for sg in (-1, 1):
        anel0 = cabo / 2 if sg > 0 else -cabo / 2 - 1.4 * e
        caixa(anel0, 0, (1.4 * e, 3.4 * e), OURO, 'metal')
        ini = cabo / 2 + 1.4 * e   # distância do meio até onde os raios começam
        # raio do meio: 5 pedaços que se encostam, cada um torto para um lado, afinando até a ponta branca
        n = 5
        pedaco = comp / n
        for i in range(n):
            larg = (2.6 - i * 0.35) * e
            u = (1.1 if i % 2 else -1.1) * e * (0 if i == 0 else 1)
            a = ini + i * pedaco
            ini_a = a if sg > 0 else -a - pedaco - 0.6 * e
            caixa(ini_a, u, (pedaco + 0.6 * e, larg), RAIO if i < n - 1 else '#ffffff', 'glow')
        # duas pontas menores para os lados (como chamas), saindo do anel
        for lado in (-1, 1):
            for i in range(3):
                larg = (1.6 - i * 0.3) * e
                a = ini + i * pedaco * 0.8
                u = lado * (2.0 + i * 1.3) * e
                ini_a = a if sg > 0 else -a - pedaco * 0.8 - 0.4 * e
                caixa(ini_a, u, (pedaco * 0.8 + 0.4 * e, larg), RAIO if i < 2 else '#ffffff', 'glow')
    return osso


def zeus():
    m = Model('geometry.olimpo.zeus', 128)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 25, 0], 'root')
    # peito forte (pele) e a toga branca presa no ombro esquerdo, com borda de ouro e raios
    b.add([-6.5, 25, -3.8], [13, 18, 7.6], PELE_Z, 'pele')
    b.add([-6.5, 25, -3.8], [13, 10, 7.6], TOGA, 'cloth', inflate=.25, decor={'all': raios(13, 6) + [(0, 9, 13, 1, OURO)]})
    for k in range(7):   # faixa da toga do ombro esquerdo até a cintura
        b.add([1.5 - k * 1.3, 41 - k * 2.4, -4.2], [4, 3, 0.6], TOGA, 'cloth', decor={'all': [(0, 0, 4, 1, OURO)]})
    b.add([-6.5, 25, -3.8], [13, 2, 7.6], OURO, 'metal', inflate=.35, decor={'north': [(5, 0, 3, 2, RAIO2)]})   # cinto com o raio
    b.add([5.5, 39, -4.3], [5.5, 4.5, 8.6], OURO, 'metal', decor={'up': [(1, 2, 3, 1, RAIO2)]})               # ombreira
    # saia da toga (balança ao andar) e as sandálias
    d = m.bone('dress', [0, 25, 0], 'body')
    d.add([-7, 3, -4.3], [14, 22, 8.6], TOGA, 'grad', color2=TOGA2, decor={'all': raios(14, 1) + [(0, 0, 14, 1, OURO)]})
    d.add([-5, 0, -3.8], [4.5, 3, 6.5], PELE_Z, 'pele')
    d.add([0.5, 0, -3.8], [4.5, 3, 6.5], PELE_Z, 'pele')
    d.add([-5.2, 0, -4], [4.9, 1.2, 6.9], '#7a5a2a', 'cloth', decor={'all': [(0, 0, 5, 1, OURO)]})
    d.add([0.3, 0, -4], [4.9, 1.2, 6.9], '#7a5a2a', 'cloth', decor={'all': [(0, 0, 5, 1, OURO)]})
    # capa azul do céu, com nuvens de tempestade e raios
    mt = m.bone('manto', [0, 42, 3.8], 'body')
    mt.add([-8, 6, 3.8], [16, 36, 1.6], CEU, 'grad', color2=CEU2,
           decor={'south': raios(16, 8) + raios(16, 22) + [(x, 30 + (x * 7) % 3, 3, 2, NUVEM) for x in range(0, 16, 4)], 'north': [(0, 0, 16, 2, OURO)]})
    # cabeça: olhos de raio, cabelo e barba brancos e cheios
    h = m.bone('head', [0, 43, 0], 'body')
    h.add([-4.5, 43, -4.5], [9, 10, 9], PELE_Z, 'pele', decor={'north': [(1, 3, 3, 1, '#5a4a3a'), (5, 3, 3, 1, '#5a4a3a'), (2, 4, 2, 1, RAIO2), (5, 4, 2, 1, RAIO2),
                                                                  (4, 5, 1, 2, '#a87a5a'), (3, 7, 3, 1, '#8a5a4a')]})
    cb = m.bone('cabelo', [0, 52, 3], 'head')
    cb.add([-5, 40, 2.5], [10, 13, 3], CABELO_Z, 'fur', decor={'south': [(x, 0, 1, 13, CABELO_Z2) for x in range(0, 10, 3)]})
    h.add([-5.2, 51.5, -5], [10.4, 2.2, 10], CABELO_Z, 'fur', inflate=.1)
    h.add([-5.4, 45, -3], [1.2, 7, 6.5], CABELO_Z, 'fur')
    h.add([4.2, 45, -3], [1.2, 7, 6.5], CABELO_Z, 'fur')
    br = m.bone('barba', [0, 45, -4.5], 'head')
    br.add([-4.5, 34, -5.6], [9, 11, 2.6], CABELO_Z, 'fur',
           decor={'north': [(2, 0, 5, 1, '#a87a5a'), (0, 10, 1, 1, (0, 0, 0, 0)), (8, 10, 1, 1, (0, 0, 0, 0))] + [(x, 2, 1, 8, CABELO_Z2) for x in range(1, 9, 3)]})
    br.add([-2.5, 31.5, -5.4], [5, 2.5, 2.2], CABELO_Z, 'fur')
    # coroa de louros dourada
    c = m.bone('coroa', [0, 52, 0], 'head')
    c.add([-5.1, 51.2, -5.1], [10.2, 1.4, 10.2], OURO, 'metal')
    for i, (x, z) in enumerate(((-4.6, -5.4), (-2.2, -5.6), (0.6, -5.6), (3.0, -5.4), (-5.6, -2.5), (4.8, -2.5), (-5.6, 0.8), (4.8, 0.8))):
        c.add([x, 52.2, z], [1.6, 1.4, 0.8] if abs(z) > 5 else [0.8, 1.4, 1.6], LOURO if i % 2 else LOURO2, 'flat', decor={'all': [(0, 0, 1, 1, OURO)]})
    # braço direito com o Raio Mestre
    ra = m.bone('right_arm', [-8, 40, 0], 'body')
    ra.add([-10.5, 26, -2.2], [4.4, 14, 4.4], PELE_Z, 'pele')
    ra.add([-10.75, 33, -2.45], [4.9, 2, 4.9], OURO, 'metal')
    ra.add([-10, 23, -1.6], [3.4, 3, 3.2], PELE_Z, 'pele')
    rm = segurar(m, ra, 20, [-8.3, 24.5, 0], 'raio', abre=16)   # raio em pé, do lado do corpo (não atravessa a toga)
    keraunos(rm, -8.3, 24.5, 0, 14)
    # braço esquerdo erguido para o céu, com faíscas na mão
    la = m.bone('left_arm', [8, 40, 0], 'body', rotation=[0, 0, -12])
    la.add([6.1, 26, -2.2], [4.4, 14, 4.4], PELE_Z, 'pele')
    la.add([5.85, 33, -2.45], [4.9, 2, 4.9], OURO, 'metal')
    la.add([6.6, 23, -1.6], [3.4, 3, 3.2], PELE_Z, 'pele')
    fa = m.bone('faisca', [8.3, 21, 0], 'left_arm')
    fa.add([7.3, 20, -1], [2, 2, 2], RAIO2, 'glow')
    fa.add([7.8, 18.6, -0.5], [1, 1.4, 1], RAIO, 'glow')
    return m, {'walk': 'robe'}


# ------------------------------------------------------------------ Raio Mestre voando (Zeus e os filhos de Zeus arremessam)
def raio_voador():
    m = Model('geometry.olimpo.raio_voador', 64)
    m.bone('root', [0, 0, 0])
    g = m.bone('giro', [0, 8, 0], 'root')
    keraunos(g, 0, 8, 0, 14, eixo='z')
    return m, {'voo': 200}   # aponta para onde vai e gira devagar; treme quando crava


ALL_CEU = {'aguia': aguia_zeus, 'filhote_aguia': filhote_aguia, 'aguia_montaria': aguia_montaria, 'zeus': zeus, 'raio_voador': raio_voador}
