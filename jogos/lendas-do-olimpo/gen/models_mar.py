# Mar (Etapa 3, Poseidon): Ceto (a serpente gigante que guarda o templo), o Filhote de Ceto, a Ceto montaria,
# Poseidon, o tridente que ele arremessa e a bolha (Prisão de Água e escudo de Poseidon).
# Frente = norte (-Z). 16 unidades = 1 bloco.
import math
from PIL import Image
from geo import Model, hexc
from models import segurar, GOLD
from models_montarias import sela

# ------------------------------------------------------------------ serpentes do mar (Ceto, filhote e montaria)
CORES_CETO = dict(costas='#14303e', lado='#1f5a6a', ventre='#c9cfa0', fin='#3fb8c8', fin2='#1f7f94', olho='#ffd23a',
                  luz='#7ff8ff', dente='#f2eedc', boca='#4a0e18', chifre='#d8d0b0')
CORES_FILHOTE = dict(costas='#1f5f73', lado='#2f8a9a', ventre='#e4ecc0', fin='#6fe0ff', fin2='#2ab0d6', olho='#ffe46a',
                     luz='#b8fcff', dente='#ffffff', boca='#7a2a3a', chifre='#f0e8c8')
CORES_MONTARIA = dict(costas='#163a4a', lado='#25697a', ventre='#d4d8a8', fin='#4fd0e0', fin2='#1f8fa4', olho='#ffd23a',
                      luz='#9ffcff', dente='#f2eedc', boca='#5a1a24', chifre='#e2d8b8')


def serpente(ident, n, larg0, alt0, larg1, alt1, comp, cab, cores, tex=128, filhote=False, com_sela=False):
    """Serpente do mar em cadeia: cabeça com mandíbula, n gomos (cada um filho do anterior, para o corpo
    ondular como uma onda) e a barbatana do rabo. O meio da cabeça fica no centro da entidade (onde está a
    caixa de colisão); o corpo vai para trás (+Z)."""
    C = cores
    m = Model(ident, tex)
    yc = alt0 / 2 + 1                     # altura do centro do corpo
    z0 = round(cab * 0.45, 1)             # onde a cabeça encontra o pescoço
    m.bone('root', [0, 0, 0])
    m.bone('body', [0, yc, z0], 'root')
    # ---- cabeça
    w, h, L = larg0 * 0.92, alt0 * 0.86, cab
    hd = m.bone('head', [0, yc, z0], 'body')
    olhos = (2, 3) if filhote else (2.5, 2)
    ox = max(1, int(w * 0.5) - 2)
    hd.add([-w / 2, yc - h * 0.2, z0 - L * 0.62], [w, h * 0.72, L * 0.62], C['lado'], 'scales',
           decor={'up': [(int(w / 2) - 1, 0, 2, int(L * 0.62), C['costas'])]})
    # focinho comprido (maxila) com as narinas
    fw = w * (0.8 if filhote else 0.66)
    hd.add([-fw / 2, yc - h * 0.12, z0 - L], [fw, h * 0.42, L * 0.4], C['lado'], 'scales',
           decor={'north': [(1, 1, 1, 1, '#0a1418'), (max(2, int(fw) - 2), 1, 1, 1, '#0a1418')]})
    # olhos que brilham, com a sobrancelha de osso por cima
    for sx in (-1, 1):
        x = (w / 2 - olhos[0] + 0.4) if sx > 0 else (-w / 2 - 0.4)   # o olho sai um pouquinho da cabeça
        hd.add([x, yc + h * 0.18, z0 - L * 0.58], [olhos[0], olhos[1], olhos[0] + 0.5], C['olho'], 'glow',
               decor={'all': [(0, 0, 1, 1, '#ffffff')] if filhote else [(1, 0, 1, 2, '#2a0800')]})   # pupila de fenda
        hd.add([(w / 2 - 2.2) if sx > 0 else -w / 2 - 0.2, yc + h * 0.5, z0 - L * 0.62], [2.4, 1.2, olhos[0] + 2.5], C['costas'], 'scales')
    # boca: céu da boca escuro e a fileira de dentes
    hd.add([-fw / 2 + 0.3, yc - h * 0.15, z0 - L + 0.3], [fw - 0.6, 0.4, L * 0.55], C['boca'], 'flat')
    nd = 3 if filhote else max(3, int(L * 0.4 / 2.4))
    for i in range(nd):
        z = z0 - L + 0.8 + i * (L * 0.5 / nd)
        for sx in (-1, 1):
            hd.add([sx * (fw / 2 - 0.9) - 0.5, yc - h * 0.15 - (0.8 if filhote else 2.2), z], [1.0, 0.8 if filhote else 2.2, 1.0], C['dente'], 'bone')
    # crista de espinhos em cima da cabeça
    if not filhote:
        for k, (zz, alt) in enumerate(((0.5, 3), (0.32, 4.5), (0.14, 3.5))):
            hd.add([-0.6, yc + h * 0.52, z0 - L * zz], [1.2, alt, 2.4], C['fin'], 'flat', decor={'all': [(0, 0, 3, 1, C['fin2'])]})
    # chifres para trás e as barbatanas das "orelhas"
    if not filhote:
        for sx in (-1, 1):
            ch = m.bone('chifre_%s' % ('d' if sx < 0 else 'e'), [sx * w * 0.3, yc + h * 0.5, z0 - L * 0.2], 'head', rotation=[38, sx * -14, 0])
            ch.add([sx * w * 0.3 - 1, yc + h * 0.5, z0 - L * 0.2], [2, 2, L * 0.55], C['chifre'], 'bone')
            ch.add([sx * w * 0.3 - 0.6, yc + h * 0.5 + 0.4, z0 + L * 0.3], [1.2, 1.2, L * 0.2], '#a89a78', 'bone')
    for sx, nome in ((-1, 'orelha_d'), (1, 'orelha_e')):
        o = m.bone(nome, [sx * w / 2, yc + h * 0.2, z0 - L * 0.15], 'head', rotation=[0, sx * 25, sx * -20])
        fh, fz = (h * 0.6, L * 0.35) if filhote else (h * 0.7, L * 0.4)
        o.add([sx * w / 2 - 0.5, yc + h * 0.2 - fh / 2, z0 - L * 0.15], [1, fh, fz], C['fin'], 'flat',
              decor={'all': [(0, j, int(fz) + 1, 1, C['fin2']) for j in range(1, int(fh), 2)]})
    # mandíbula (abre na mordida)
    mj = m.bone('mandibula', [0, yc - h * 0.15, z0 - L * 0.35], 'head')
    mw = fw * 0.92
    mj.add([-mw / 2, yc - h * 0.42, z0 - L * 0.98], [mw, h * 0.27, L * 0.63], C['ventre'], 'scales',
           decor={'up': [(1, 0, max(1, int(mw) - 2), int(L * 0.6), C['boca'])]})
    for i in range(nd):
        z = z0 - L + 1.2 + i * (L * 0.5 / nd)
        for sx in (-1, 1):
            mj.add([sx * (mw / 2 - 0.9) - 0.4, yc - h * 0.15, z], [0.8, 0.8 if filhote else 1.4, 0.8], C['dente'], 'bone')
    # ---- corpo em gomos
    pai = 'body'
    zf = z0
    for i in range(1, n + 1):
        f = (i - 1) / max(1, n - 1)
        bw = larg0 + (larg1 - larg0) * f
        bh = alt0 + (alt1 - alt0) * f
        s = m.bone('seg%d' % i, [0, yc, zf], pai)
        iw, il = max(1, int(bw) - 2), max(1, int(comp))
        pontos = [(int(bw * 0.15) + (j * 3) % max(1, int(comp) - 1), int(bh * 0.55), 1, 1, C['luz']) for j in range(0, 2)]
        s.add([-bw / 2, yc - bh / 2, zf], [bw, bh, comp + 0.6], C['lado'], 'scales',
              decor={'down': [(1, 0, iw, il, C['ventre'])], 'up': [(max(0, int(bw / 2) - 1), 0, 2, il, C['costas'])],
                     'east': pontos, 'west': pontos})
        # barbatana das costas (some no rabo fino)
        if i < n - 1 or filhote:
            fh = max(1.5, bh * (0.45 if filhote else 0.4))
            s.add([-0.5, yc + bh / 2 - 0.6, zf + comp * 0.15], [1, fh, comp * 0.75], C['fin'], 'flat',
                  decor={'all': [(j, 0, 1, int(fh) + 1, C['fin2']) for j in range(0, int(comp), 2)]})
        # nadadeiras da frente (no 2º gomo)
        if i == 2:
            for sx, nome in ((-1, 'nad_d'), (1, 'nad_e')):
                nb = m.bone(nome, [sx * bw / 2, yc - bh * 0.25, zf + comp * 0.3], 'seg2', rotation=[20, sx * -30, sx * 35])
                nl, nwid = (comp * 0.9, bh * 0.5) if filhote else (comp * 1.1, bh * 0.55)
                nb.add([sx * bw / 2 - (nl if sx < 0 else 0), yc - bh * 0.25 - 0.5, zf + comp * 0.3], [nl, 1, nwid], C['fin'], 'flat',
                       decor={'up': [(j, 0, 1, int(nwid) + 1, C['fin2']) for j in range(0, int(nl), 2)]})
        pai = s.name
        zf += comp
    # barbatana do rabo (em pé, como a de um peixe: o corpo ondula para os lados)
    cd = m.bone('cauda', [0, yc, zf], pai)
    th = alt1 * (2.4 if filhote else 2.2)
    tl = comp * (1.0 if filhote else 1.1)
    for sy, rot in ((1, -28), (-1, 28)):
        cd.add([-0.5, yc - 0.5 + (0 if sy > 0 else -th), zf], [1, th, tl], C['fin'], 'flat', rotation=[rot, 0, 0], pivot=[0, yc, zf],
               decor={'all': [(j, 0, 1, int(th) + 1, C['fin2']) for j in range(0, int(tl), 2)]})
    cd.add([-alt1 * 0.3, yc - alt1 * 0.3, zf - 0.5], [alt1 * 0.6, alt1 * 0.6, comp * 0.35], C['lado'], 'scales')
    if com_sela:
        sela(m, 'seg1', -larg0 * 0.4, yc + alt0 / 2 - 0.2, z0 + 1, larg0 * 0.8, comp * 0.85)
    return m


def ceto():
    m = serpente('geometry.olimpo.ceto', 10, 22, 20, 7, 6, 16, 30, CORES_CETO, tex=128)
    return m, {'walk': 'serpente_mar', 'gomos': 10}


def filhote_ceto():
    m = serpente('geometry.olimpo.filhote_ceto', 5, 6, 5.5, 2.5, 2.2, 6, 9, CORES_FILHOTE, tex=64, filhote=True)
    return m, {'walk': 'serpente_mar', 'gomos': 5, 'senta': True}


def ceto_montaria():
    m = serpente('geometry.olimpo.ceto_montaria', 7, 13, 12, 4, 4, 11, 18, CORES_MONTARIA, tex=128, com_sela=True)
    return m, {'walk': 'serpente_mar', 'gomos': 7, 'montaria': 'nado'}


# ------------------------------------------------------------------ Poseidon
PELE_P = '#c08a64'; CABELO_P = '#d4e6e8'; MAR = '#1f7f8a'; MAR2 = '#0f4a5a'; ESPUMA = '#e8fbff'; AQUA = '#5ff0e0'; CORAL = '#ff7f5a'


def poseidon():
    m = Model('geometry.olimpo.poseidon', 128)
    ONDAS = lambda w, y: [(x, y + (1 if (x // 2) % 2 else 0), 1, 1, ESPUMA) for x in range(0, w)]
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 22, 0], 'root')
    # peito forte (pele) com a toga do ombro esquerdo cruzando o peito
    b.add([-6, 22, -3.5], [12, 16, 7], PELE_P, 'pele')
    b.add([-6, 22, -3.5], [12, 9, 7], MAR, 'cloth', inflate=.25, decor={'all': ONDAS(12, 7) + [(0, 8, 12, 1, GOLD)]})
    for k in range(6):   # faixa da toga em diagonal, do ombro esquerdo até a cintura
        b.add([1 - k * 1.3, 37 - k * 2.4, -3.9], [4, 3, 0.6], MAR, 'cloth', decor={'all': [(0, 0, 4, 1, GOLD)]})
    b.add([-6, 22, -3.5], [12, 2, 7], GOLD, 'metal', inflate=.35, decor={'north': [(5, 0, 2, 2, '#f4e8d0')]})   # cinto com concha
    # ombreira de escamas douradas no ombro esquerdo
    b.add([5, 35, -4], [5, 4, 8], GOLD, 'metal', decor={'up': [(1, 2, 3, 1, AQUA)]})
    # saia da toga (balança ao andar), com barra de espuma e algas
    d = m.bone('dress', [0, 22, 0], 'body')
    d.add([-6.5, 3, -4], [13, 19, 8], MAR, 'grad', color2=MAR2, decor={'all': ONDAS(13, 2) + [(x, 0, 1, 2 + (x % 3), '#2a6a3a') for x in range(0, 13, 4)]})
    d.add([-4.5, 0, -3.5], [4, 3, 6], PELE_P, 'pele')
    d.add([0.5, 0, -3.5], [4, 3, 6], PELE_P, 'pele')
    d.add([-4.7, 0, -3.7], [4.4, 1.2, 6.4], '#6a4a2a', 'cloth', decor={'all': [(0, 0, 5, 1, GOLD)]})   # sandálias
    d.add([0.3, 0, -3.7], [4.4, 1.2, 6.4], '#6a4a2a', 'cloth', decor={'all': [(0, 0, 5, 1, GOLD)]})
    # capa verde do mar
    mt = m.bone('manto', [0, 38, 3.5], 'body')
    mt.add([-7.5, 6, 3.5], [15, 32, 1.5], MAR2, 'grad', color2='#0a3040', decor={'south': ONDAS(15, 4) + ONDAS(15, 14) + ONDAS(15, 24), 'north': [(0, 0, 15, 2, GOLD)]})
    # cabeça: pele morena do sol, olhos de água-marinha, cabelo e barba brancos como espuma
    h = m.bone('head', [0, 38, 0], 'body')
    h.add([-4.5, 38, -4.5], [9, 10, 9], PELE_P, 'pele', decor={'north': [(1, 3, 3, 1, '#4a2a1a'), (5, 3, 3, 1, '#4a2a1a'), (2, 4, 2, 1, AQUA), (5, 4, 2, 1, AQUA),
                                                                  (4, 5, 1, 2, '#9a6a4a'), (3, 7, 3, 1, '#7a4a3a')]})
    cb = m.bone('cabelo', [0, 47, 3], 'head')
    cb.add([-4.8, 36, 2.5], [9.6, 12, 2.6], CABELO_P, 'fur', decor={'south': [(x, -1, 1, 1, (0, 0, 0, 0)) for x in range(0, 10, 3)]})
    h.add([-5, 46.5, -4.8], [10, 2, 9.8], CABELO_P, 'fur', inflate=.1)
    h.add([-5, 40, -3], [1, 7, 6], CABELO_P, 'fur')
    h.add([4, 40, -3], [1, 7, 6], CABELO_P, 'fur')
    br = m.bone('barba', [0, 40, -4.5], 'head')
    br.add([-4, 31, -5.4], [8, 9, 2.2], CABELO_P, 'fur', decor={'north': [(2, 0, 4, 1, '#9a6a5a'), (0, 8, 1, 1, (0, 0, 0, 0)), (7, 8, 1, 1, (0, 0, 0, 0)), (3, 8, 2, 1, (0, 0, 0, 0))]})
    br.add([-2, 29, -5.2], [4, 2, 1.8], CABELO_P, 'fur')
    # coroa de ouro com três pontas (como o tridente) e pedras de água-marinha
    c = m.bone('coroa', [0, 48, 0], 'head')
    c.add([-5, 47.5, -5], [10, 2, 10], GOLD, 'metal', decor={'north': [(2, 0, 1, 1, AQUA), (4, 0, 2, 1, CORAL), (7, 0, 1, 1, AQUA)]})
    for (x, alt) in ((-4.2, 3), (-0.9, 5), (2.4, 3)):
        c.add([x, 49.5, -5.2], [1.8, alt, 1.2], GOLD, 'metal', decor={'up': [(0, 0, 1, 1, '#fff4c0')]})
    c.add([-0.6, 51.5, -5.6], [1.2, 1.2, 0.6], AQUA, 'glow')
    # braço direito com o tridente
    ra = m.bone('right_arm', [-7.5, 36, 0], 'body')
    ra.add([-10, 23, -2], [4, 13, 4], PELE_P, 'pele')
    ra.add([-10.25, 30, -2.25], [4.5, 2, 4.5], GOLD, 'metal')   # bracelete
    ra.add([-9.5, 20, -1.5], [3, 3, 3], PELE_P, 'pele')
    td = segurar(m, ra, 30, [-8, 21.5, 0], 'tridente')
    td.add([-8.75, -8, -0.75], [1.5, 56, 1.5], GOLD, 'metal', decor={'all': [(0, 22, 1, 2, '#8a6a1a'), (0, 34, 1, 2, '#8a6a1a')]})
    td.add([-12.5, 47, -0.9], [9, 1.8, 1.8], GOLD, 'metal')
    for x, alt in ((-12.5, 7), (-8.9, 10), (-5.3, 7)):
        td.add([x, 48.8, -0.8], [1.6, alt, 1.6], '#f0d060', 'metal', decor={'up': [(0, 0, 1, 1, '#fffbe0')]})
        td.add([x - 0.5, 48.8 + alt - 2.5, -0.8], [0.6, 1.4, 1.6], '#f0d060', 'metal')   # farpa
    td.add([-9.5, 46.5, -1.1], [2.8, 2.4, 2.2], AQUA, 'glow')
    # braço esquerdo com a concha
    la = m.bone('left_arm', [7.5, 36, 0], 'body')
    la.add([6, 23, -2], [4, 13, 4], PELE_P, 'pele')
    la.add([5.75, 30, -2.25], [4.5, 2, 4.5], GOLD, 'metal')
    la.add([6.5, 20, -1.5], [3, 3, 3], PELE_P, 'pele')
    co = m.bone('concha', [8, 18, 0], 'left_arm')
    co.add([6.2, 15.5, -2.5], [3.6, 3.6, 4.5], '#f4e2c8', 'bone', decor={'north': [(1, 1, 2, 2, CORAL)], 'all': [(0, 1, 4, 1, '#d8b898')]})
    co.add([6.9, 16.2, 2], [2.2, 2.2, 2.2], '#e8d0b0', 'bone')
    return m, {'walk': 'robe'}


# ------------------------------------------------------------------ tridente voador (Poseidon arremessa)
def tridente_voador():
    m = Model('geometry.olimpo.tridente_voador', 64)
    m.bone('root', [0, 0, 0])
    g = m.bone('giro', [0, 8, 0], 'root')
    g.add([-0.75, 7.25, -18], [1.5, 1.5, 40], GOLD, 'metal', decor={'all': [(0, 16, 1, 2, '#8a6a1a')]})
    g.add([-5.5, 7.1, -20], [11, 1.8, 1.8], GOLD, 'metal')
    for x, comp in ((-5.5, 7), (-0.9, 10), (3.7, 7)):
        g.add([x, 7.1, -20 - comp], [1.8, 1.8, comp], '#f0d060', 'metal', decor={'north': [(0, 0, 1, 1, '#fffbe0')]})
    g.add([-1.4, 6.6, -19.6], [2.8, 2.8, 2.2], AQUA, 'glow')
    g.add([-1, 7, 21], [2, 2, 2], AQUA, 'glow')
    return m, {'voo': 0}   # voa de ponta, sem girar (aponta para onde vai; treme quando crava)


# ------------------------------------------------------------------ bolha (Prisão de Água e escudo de Poseidon)
class Pronto:
    """Modelo pronto (geometria e textura feitas à mão), com a mesma cara do Model para o build."""
    def __init__(self, ident, geo, img, ossos):
        self.ident, self._geo, self._img = ident, geo, img
        self.bones = [type('Osso', (), {'name': n})() for n in ossos]
    def build(self):
        return self._geo, self._img


def bolha():
    """Um cubo de 1 bloco com um círculo de água pintado em cada face: de qualquer lado parece uma bolha
    redonda (a borda mais forte, o meio quase transparente e um brilho). O tamanho vem da propriedade
    olimpo:tam (a bolha cresce para caber o monstro)."""
    R = 64
    img = Image.new('RGBA', (R, R), (0, 0, 0, 0))
    px = img.load()
    for y in range(R):
        for x in range(R):
            dx = (x + 0.5 - R / 2) / (R / 2)
            dy = (y + 0.5 - R / 2) / (R / 2)
            d = math.hypot(dx, dy)
            if d > 0.98: continue
            borda = max(0.0, (d - 0.72) / 0.26)        # 0 no meio, 1 na borda
            a = int(38 + 150 * borda ** 1.6)
            r_, g_, b_ = int(120 + 60 * borda), int(200 + 40 * borda), 255
            # brilho de luz em cima à esquerda e um reflexo pequeno embaixo
            hl = math.hypot(dx + 0.38, dy + 0.42)
            if hl < 0.16: r_, g_, b_, a = 255, 255, 255, 230
            elif hl < 0.24: r_, g_, b_, a = 220, 250, 255, max(a, 150)
            if math.hypot(dx - 0.42, dy - 0.45) < 0.08: r_, g_, b_, a = 235, 252, 255, 170
            px[x, y] = (r_, g_, b_, a)
    face = {'uv': [0, 0], 'uv_size': [16, 16]}
    cimabaixo = {'uv': [16, 16], 'uv_size': [-16, -16]}
    geo = {'format_version': '1.12.0', 'minecraft:geometry': [{
        'description': {'identifier': 'geometry.olimpo.bolha', 'texture_width': 16, 'texture_height': 16,
                        'visible_bounds_width': 6, 'visible_bounds_height': 6, 'visible_bounds_offset': [0, 1.5, 0]},
        'bones': [{'name': 'root', 'pivot': [0, 0, 0]},
                  {'name': 'bolha', 'parent': 'root', 'pivot': [0, 8, 0],
                   'cubes': [{'origin': [-8, 0, -8], 'size': [16, 16, 16],
                              'uv': {'north': face, 'south': face, 'east': face, 'west': face, 'up': cimabaixo, 'down': cimabaixo}}]}]}]}
    return Pronto('geometry.olimpo.bolha', geo, img, ['root', 'bolha']), {'bolha': True}


ALL_MAR = {'ceto': ceto, 'filhote_ceto': filhote_ceto, 'ceto_montaria': ceto_montaria, 'poseidon': poseidon,
           'tridente_voador': tridente_voador, 'bolha': bolha}
