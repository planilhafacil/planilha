# Armaduras dos deuses (Zeus, Poseidon, Ares, Atena, Hermes, Ártemis, Apolo e Hades).
# Tudo desenhado do zero por código: uma textura 128x64 por deus e um modelo 3D por peça
# (capacete, peitoral, calças, botas), com enfeites (crista, asas, coroa, capa...).
# Layout da textura: camada 1 (capacete/peitoral/botas) em x 0..64, y 0..32, igual à das armaduras do Minecraft;
# camada 2 (calças) em x 64..128, y 0..32; enfeites em y 32..64.
import os, json, random
from PIL import Image

TW, TH = 128, 64
DEUSES = ['zeus', 'poseidon', 'ares', 'atena', 'hermes', 'artemis', 'apolo', 'hades']
NOMES = {'zeus': 'Zeus', 'poseidon': 'Poseidon', 'ares': 'Ares', 'atena': 'Atena', 'hermes': 'Hermes',
         'artemis': 'Ártemis', 'apolo': 'Apolo', 'hades': 'Hades'}


def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mistura(a, b, k):
    return tuple(int(a[n] * (1 - k) + b[n] * k) for n in range(3)) + (255,)


def mul(c, f):
    return (max(0, min(255, int(c[0] * f))), max(0, min(255, int(c[1] * f))), max(0, min(255, int(c[2] * f))), c[3])


# ------------------------------------------------------------------ regiões (UV em caixa, como no Minecraft)
def regioes_caixa(u, v, w, h, d):
    """Retângulos (x, y, largura, altura) de cada face de um cubo com UV em caixa."""
    return {'north': (u + d, v + d, w, h), 'east': (u, v + d, d, h), 'south': (u + 2 * d + w, v + d, w, h),
            'west': (u + d + w, v + d, d, h), 'up': (u + d, v, w, d), 'down': (u + d + w, v, w, d)}


def uv_caixa(u, v, w, h, d):
    """UV por face no formato do Bedrock (o mesmo que o visualizador usa)."""
    r = regioes_caixa(u, v, w, h, d)
    f = {k: {'uv': [x, y], 'uv_size': [ww, hh]} for k, (x, y, ww, hh) in r.items()}
    x, y, ww, hh = r['up']; f['up'] = {'uv': [x + ww, y + hh], 'uv_size': [-ww, -hh]}
    x, y, ww, hh = r['down']; f['down'] = {'uv': [x + ww, y], 'uv_size': [-ww, hh]}
    return f


CABECA = lambda ox: regioes_caixa(ox + 0, 0, 8, 8, 8)
CORPO = lambda ox: regioes_caixa(ox + 16, 16, 8, 12, 4)
BRACO = lambda ox: regioes_caixa(ox + 40, 16, 4, 12, 4)
PERNA = lambda ox: regioes_caixa(ox + 0, 16, 4, 12, 4)
LADOS = ('north', 'east', 'south', 'west')


class Tela:
    def __init__(self, seed):
        self.im = Image.new('RGBA', (TW, TH), (0, 0, 0, 0))
        self.px = self.im.load()
        self.r = random.Random(seed)
        self.patches = {}
        self.cx, self.cy, self.linha = 0, 32, 0

    def p(self, x, y, c):
        if 0 <= x < TW and 0 <= y < TH and c is not None:
            self.px[x, y] = c

    def limpa(self, x, y):
        if 0 <= x < TW and 0 <= y < TH:
            self.px[x, y] = (0, 0, 0, 0)

    def face(self, reg, pinta, linhas=None):
        """pinta(i, j, w, h) -> cor ou None (transparente). linhas: só estas linhas da face (de cima para baixo)."""
        x0, y0, w, h = reg
        for j in range(h):
            if linhas is not None and j not in linhas: continue
            for i in range(w):
                c = pinta(i, j, w, h)
                if c is None: self.limpa(x0 + i, y0 + j)
                else: self.p(x0 + i, y0 + j, c)

    def desenho(self, reg, arte, cores, dx=0, dy=0, centro=True):
        """Desenha uma figura de texto (cada letra = uma cor) dentro de uma face."""
        x0, y0, w, h = reg
        aw, ah = max(len(l) for l in arte), len(arte)
        ox = x0 + (w - aw) // 2 + dx if centro else x0 + dx
        oy = y0 + dy
        for j, linha in enumerate(arte):
            for i, ch in enumerate(linha):
                if ch in cores: self.p(ox + i, oy + j, cores[ch])

    def patch(self, nome, w, h, pinta):
        """Reserva um pedaço livre (em y 32..64) para a textura de um enfeite."""
        if self.cx + w > TW: self.cx, self.cy, self.linha = 0, self.cy + self.linha + 1, 0
        x, y = self.cx, self.cy
        assert y + h <= TH, ('sem espaço para', nome)
        for j in range(h):
            for i in range(w):
                c = pinta(i, j, w, h)
                if c is not None: self.px[x + i, y + j] = c
        self.patches[nome] = (x, y, w, h)
        self.cx += w + 1; self.linha = max(self.linha, h)
        return nome


# ------------------------------------------------------------------ materiais
def metal(t, base, escuro, claro, faixa=4):
    def f(i, j, w, h):
        c = base
        if j == 0 or (faixa and j % faixa == 0): c = claro
        if i == 0 or i == w - 1: c = escuro if j else claro
        return mul(c, 0.93 + t.r.random() * 0.12)
    return f


def escamas(t, base, escuro, claro):
    """Escamas de peixe: fileiras de 'U' (3 de largura, 2 de altura), cada fileira deslocada."""
    def f(i, j, w, h):
        k = (i + (j // 2) * 2) % 3
        c = base
        if j % 2 == 1 and k == 1: c = mistura(base, escuro, 0.45)   # sombra no fundo de cada escama
        if j % 2 == 0 and k == 0: c = mistura(base, claro, 0.35)    # brilho na borda de cima
        if j == 0: c = claro
        return mul(c, 0.95 + t.r.random() * 0.07)
    return f


def pano(t, base, escuro, borda=None, dobras=3):
    def f(i, j, w, h):
        c = escuro if (dobras and i % dobras == dobras - 1) else base
        if borda and (j == h - 1 or j == 0): c = borda
        return mul(c, 0.94 + t.r.random() * 0.08)
    return f


def liso(c):
    return lambda i, j, w, h: c


# ------------------------------------------------------------------ figuras
FIG = {
    'raio': ['...##.', '..##..', '.####.', '...##.', '..##..', '.##...', '.#....'],
    'tridente': ['#.#.#', '#.#.#', '#####', '..#..', '..#..', '..#..', '..#..'],
    'lanca': ['..#..', '.#R#.', '..#..', '..#..', '..#..', '.###.'],
    'coruja': ['.#....#.', '########', '#Ee##eE#', '###OO###', '.######.', '..####..'],
    'caduceu': ['W.#.W', 'WW#WW', '.G#G.', 'G.#.G', '.G#G.', 'G.#.G', '.G#G.', '..#..'],
    'lua': ['..###.', '.##...', '##....', '##....', '.##...', '..###.'],
    'sol': ['...R...', '.R.O.R.', '..OOO..', 'ROOWOOR', '..OOO..', '.R.O.R.', '...R...'],
    'caveira': ['.####.', '######', '#k##k#', '######', '.#kk#.', '.#.#..'],
}

# cores de cada deus: metal (base, escuro, claro), detalhe, detalhe2, pano (base, escuro), saia
CORES = {
    'zeus': dict(m=('#e8c040', '#9a7416', '#fff3b0'), a='#4fc8ff', b='#ffffff', pano=('#f4f1e8', '#c9c2ad'), saia=('#f4f1e8', '#d8b24a')),
    'poseidon': dict(m=('#2f9c8c', '#1b5f5a', '#8fe3d0'), a='#e2b23a', b='#ff8a72', pano=('#1f6f8a', '#164f63'), saia=('#2f9c8c', '#e2b23a')),
    'ares': dict(m=('#8a5a2e', '#4a2a14', '#c08a50'), a='#c4222a', b='#e2b23a', pano=('#b3242a', '#7a1418'), saia=('#b3242a', '#4a2a14')),
    'atena': dict(m=('#c6cbd4', '#6e7480', '#f4f6fa'), a='#e2b23a', b='#3a5fa8', pano=('#3a5fa8', '#284478'), saia=('#e8ecf4', '#3a5fa8')),
    'hermes': dict(m=('#ecebe2', '#9a9888', '#ffffff'), a='#3fae5a', b='#e2b23a', pano=('#3fae5a', '#2a7a3e'), saia=('#ecebe2', '#3fae5a')),
    'artemis': dict(m=('#b9a8d8', '#5e4a86', '#ece6ff'), a='#f2f4ff', b='#7a5232', pano=('#6a4f96', '#4a3670'), saia=('#7a5232', '#b9a8d8')),
    'apolo': dict(m=('#ffcc33', '#b07a10', '#fff6c0'), a='#ff7a1a', b='#ffffff', pano=('#ff8a1e', '#c25a0a'), saia=('#fff4dc', '#ffcc33')),
    'hades': dict(m=('#2c2c36', '#141418', '#55556a'), a='#4fd6ff', b='#d8d2c0', pano=('#3a1f52', '#24123a'), saia=('#2c2c36', '#5a2a7a')),
}


def pintar(deus):
    """Desenha a textura 128x64 do deus. Volta (imagem, patches)."""
    C = CORES[deus]
    t = Tela(sum(map(ord, deus)))
    base, esc, cla = (hexc(x) for x in C['m'])
    A, B = hexc(C['a']), hexc(C['b'])
    pb, pe = hexc(C['pano'][0]), hexc(C['pano'][1])
    s1, s2 = hexc(C['saia'][0]), hexc(C['saia'][1])
    MET = metal(t, base, esc, cla)
    if deus == 'poseidon': MET = escamas(t, base, esc, cla)

    # ---------------- capacete (cabeça, camada 1)
    H = CABECA(0)
    aberto = deus in ('zeus', 'artemis', 'apolo', 'hermes')   # coroa/tiara/chapéu: o rosto e o cabelo aparecem
    if aberto:
        alto = {'zeus': 2, 'artemis': 1, 'apolo': 2, 'hermes': 3}[deus]
        for k in LADOS:
            t.face(H[k], lambda i, j, w, h: (cla if j == 0 else MET(i, j, w, h)) if j < alto else None)
        if deus == 'hermes':  # chapéu: o topo também
            t.face(H['up'], MET)
        if deus == 'zeus':
            t.desenho(H['north'], ['#'], {'#': A}, dy=0)
    else:
        for k in LADOS + ('up',):
            t.face(H[k], MET)
        x0, y0, w, h = H['north']
        if deus in ('ares', 'hades'):  # elmo coríntio: abertura em T
            for i in range(1, 7): t.limpa(x0 + i, y0 + 3)
            for j in range(4, 8):
                for i in (3, 4): t.limpa(x0 + i, y0 + j)
            for i in range(w): t.p(x0 + i, y0 + 2, esc)
            if deus == 'hades':
                for i in (1, 2, 5, 6): t.p(x0 + i, y0 + 3, A)   # olhos acesos
        else:  # elmo aberto na frente (Atena, Poseidon): rosto livre, bochechas protegidas
            for j in range(2, 8):
                for i in range(2, 6): t.limpa(x0 + i, y0 + j)
            for i in range(w): t.p(x0 + i, y0 + 1, A if deus == 'atena' else cla)
            if deus == 'atena':
                t.desenho(H['north'], ['.#.', '###'], {'#': A}, dy=0)

    # ---------------- peitoral (tronco e braços, camada 1)
    Bd = CORPO(0)
    for k in LADOS + ('up', 'down'):
        t.face(Bd[k], MET)
    x0, y0, w, h = Bd['north']
    if deus not in ('hermes', 'artemis'):  # peitoral musculoso: linha do peito e do abdômen
        for i in range(w): t.p(x0 + i, y0 + 4, mul(esc, 1.1))
        for j in range(5, h): t.p(x0 + 3, y0 + j, mul(base, 0.8)); t.p(x0 + 4, y0 + j, mul(base, 0.8))
    if deus == 'hermes':  # faixa verde na diagonal
        for j in range(h):
            i = j * w // h
            t.p(x0 + i, y0 + j, A); t.p(x0 + min(w - 1, i + 1), y0 + j, mul(A, 0.8))
    if deus == 'artemis':  # alça da aljava na diagonal (couro)
        for j in range(h):
            i = w - 1 - j * w // h
            t.p(x0 + i, y0 + j, B)
    for i in range(w): t.p(x0 + i, y0 + h - 1, hexc(C['a']) if deus != 'hades' else hexc('#5a2a7a'))  # cinto
    emb = {'zeus': ('raio', {'#': A}), 'poseidon': ('tridente', {'#': A}), 'ares': ('lanca', {'#': B, 'R': A}),
           'atena': ('coruja', {'#': mul(base, 0.75), 'E': A, 'e': hexc('#1a1a1a'), 'O': hexc('#d0782a')}),
           'hermes': ('caduceu', {'#': B, 'W': hexc('#ffffff'), 'G': A}), 'artemis': ('lua', {'#': A}),
           'apolo': ('sol', {'R': A, 'O': hexc('#ffb020'), 'W': B}), 'hades': ('caveira', {'#': B, 'k': hexc('#101014')})}[deus]
    t.desenho(Bd['north'], FIG[emb[0]], emb[1], dy=2 if deus != 'atena' else 3)
    # braços: ombreira (5 linhas) e bracelete (3 linhas); o meio fica sem armadura (braço de fora, estilo grego)
    Ar = BRACO(0)
    for k in LADOS:
        t.face(Ar[k], lambda i, j, w, h: (cla if j == 0 else (esc if j == 4 else MET(i, j, w, h))) if j < 5 else
               ((A if j == 9 else MET(i, j, w, h)) if j >= 9 else None))
    t.face(Ar['up'], MET)

    # ---------------- botas (pernas, camada 1: só a parte de baixo)
    Lg = PERNA(0)
    for k in LADOS:
        t.face(Lg[k], lambda i, j, w, h: None if j < 5 else (cla if j == 5 else (esc if j == h - 1 else
               (A if (j == 8 and deus != 'ares') else MET(i, j, w, h)))))
    t.face(Lg['down'], liso(esc))

    # ---------------- calças (camada 2): cinto e saia no tronco, coxas
    B2 = CORPO(64)
    for k in LADOS:
        t.face(B2[k], lambda i, j, w, h: None if j < 8 else (s2 if j == 8 else (s1 if i % 2 == 0 else mul(s2, 0.85))))
    L2 = PERNA(64)
    for k in LADOS:
        t.face(L2[k], lambda i, j, w, h: (s1 if i % 2 == 0 else mul(s2, 0.85)) if j < 3 else
               (pe if j == 3 else (pano(t, pb, pe, dobras=0)(i, j, w, h))))
    t.face(L2['up'], liso(pb))

    # ---------------- texturas dos enfeites
    t.patch('saia', 18, 6, lambda i, j, w, h: s2 if j == 0 else (s1 if i % 2 == 0 else mul(s2, 0.85)))
    t.patch('metal', 6, 6, MET)
    t.patch('claro', 2, 2, liso(cla))
    t.patch('escuro', 2, 2, liso(esc))
    t.patch('det', 2, 2, liso(A))
    t.patch('det2', 2, 2, liso(B))
    if deus in ('zeus', 'ares', 'apolo', 'hades'):  # capa
        def capa(i, j, w, h):
            if deus == 'hades' and j >= h - 3 and (i * 7 + j * 3) % 5 < 2 + (j - (h - 3)): return None  # capa rasgada
            c = pb if (i % 3) else pe
            if deus == 'zeus' and (j == h - 1 or i in (0, w - 1)): c = hexc('#d8b24a')
            if deus == 'apolo' and j >= h - 2: c = hexc('#ffcc33')
            if j == 0: c = mul(c, 0.8)
            return mul(c, 0.94 + t.r.random() * 0.08)
        t.patch('capa', 9, 19, capa)
    if deus == 'zeus':
        t.patch('raio_ponta', 1, 4, lambda i, j, w, h: hexc('#ffffff') if j == 0 else (A if j == 1 else cla if j == 2 else base))
    if deus == 'apolo':
        t.patch('raio_sol', 1, 5, lambda i, j, w, h: hexc('#fff6c0') if j == 0 else (A if j < 3 else base))
    if deus == 'poseidon':
        t.patch('barbatana', 8, 4, lambda i, j, w, h: cla if (i + j) % 3 == 0 else mul(base, 0.9 + 0.05 * j))
        t.patch('concha', 7, 7, lambda i, j, w, h: hexc('#ffd2c4') if i % 2 == 0 else B)
    if deus == 'ares':
        t.patch('crina', 11, 5, lambda i, j, w, h: mul(A, 1.15) if j == 0 else (A if i % 2 else mul(A, 0.75)))
    if deus == 'atena':
        t.patch('crina', 9, 3, lambda i, j, w, h: hexc('#ffffff') if j == 0 else (B if i % 2 else mul(B, 0.8)))
    if deus == 'hermes':
        # asa: penas compridas (listras ao longo da asa), ponta mais escura
        t.patch('pena', 6, 4, lambda i, j, w, h: hexc('#bfc4c8') if i == w - 1 else (hexc('#ffffff') if j % 2 == 0 else hexc('#e2e6e8')))
    if deus == 'artemis':
        t.patch('lua_det', 2, 2, liso(hexc('#f2f4ff')))
        t.patch('aljava', 3, 10, lambda i, j, w, h: hexc('#e2b23a') if j in (0, h - 1) else mul(B, 0.9 + 0.05 * (i % 2)))
        t.patch('flecha', 2, 2, lambda i, j, w, h: hexc('#ffffff') if j == 0 else hexc('#c0c0c0'))
    if deus == 'hades':
        t.patch('chama', 2, 5, lambda i, j, w, h: hexc('#d8fbff') if j == 0 else (A if j < 3 else hexc('#2a6fa8')))
        t.patch('chifre', 2, 4, lambda i, j, w, h: hexc('#d8d2c0') if j == 0 else hexc('#3a3a44'))
    return t.im, t.patches


# ------------------------------------------------------------------ modelos 3D
def _cubo(o, s, uv, inflate=0.0, rot=None, piv=None):
    c = {'origin': [round(v, 3) for v in o], 'size': [round(v, 3) for v in s], 'uv': uv}
    if inflate: c['inflate'] = inflate
    if rot: c['rotation'] = rot; c['pivot'] = piv
    return c


def _patch_uv(P, nome):
    x, y, w, h = P[nome]
    return {k: {'uv': [x, y], 'uv_size': [w, h]} for k in ('north', 'south', 'east', 'west', 'up', 'down')}


OSSOS = {'head': [0, 24, 0], 'body': [0, 24, 0], 'rightArm': [-5, 22, 0], 'leftArm': [5, 22, 0],
         'rightLeg': [-1.9, 12, 0], 'leftLeg': [1.9, 12, 0]}


def pecas(deus, P):
    """Cubos de cada peça, por osso do jogador: {peça: {osso: [cubos]}}."""
    E = lambda nome, o, s, **k: _cubo(o, s, _patch_uv(P, nome), **k)
    cap = {'head': [_cubo([-4, 24, -4], [8, 8, 8], uv_caixa(0, 0, 8, 8, 8), 1.0)]}
    pei = {'body': [_cubo([-4, 12, -2], [8, 12, 4], uv_caixa(16, 16, 8, 12, 4), 1.01)],
           'rightArm': [_cubo([-8, 12, -2], [4, 12, 4], uv_caixa(40, 16, 4, 12, 4), 1.0)],
           'leftArm': [_cubo([4, 12, -2], [4, 12, 4], uv_caixa(40, 16, 4, 12, 4), 1.0)]}
    cal = {'body': [_cubo([-4, 12, -2], [8, 12, 4], uv_caixa(80, 16, 8, 12, 4), 0.5),
                    E('saia', [-4.6, 8.5, -2.6], [9.2, 4, 5.2])],
           'rightLeg': [_cubo([-3.9, 0, -2], [4, 12, 4], uv_caixa(64, 16, 4, 12, 4), 0.49)],
           'leftLeg': [_cubo([-0.1, 0, -2], [4, 12, 4], uv_caixa(64, 16, 4, 12, 4), 0.49)]}
    bot = {'rightLeg': [_cubo([-3.9, 0, -2], [4, 12, 4], uv_caixa(0, 16, 4, 12, 4), 1.0)],
           'leftLeg': [_cubo([-0.1, 0, -2], [4, 12, 4], uv_caixa(0, 16, 4, 12, 4), 1.0)]}
    h, b = cap['head'], pei['body']
    if 'capa' in P:
        b.append(E('capa', [-4.5, 5.5, 3.1], [9, 19, 0.5], rot=[8, 0, 0], piv=[0, 24.5, 3.1]))
    if deus == 'zeus':  # coroa de raios
        for x, alt in ((-4.5, 2), (-2.5, 3), (-0.5, 4), (1.5, 3), (3.5, 2)):
            h.append(E('raio_ponta', [x, 32.5, -5.3], [1, alt, 1]))
        for z, alt in ((-2.5, 2), (0, 3), (2.5, 2)):
            h.append(E('raio_ponta', [-5.3, 32.5, z - 0.5], [1, alt, 1]))
            h.append(E('raio_ponta', [4.3, 32.5, z - 0.5], [1, alt, 1]))
    if deus == 'apolo':  # coroa de raios de sol, abertos em leque
        for k, ang in enumerate((-60, -35, -12, 12, 35, 60)):
            x = -4.5 + k * 1.8
            h.append(E('raio_sol', [x, 32.5, -5.2], [0.9, 4 if k in (2, 3) else 3, 0.6], rot=[0, 0, -ang * 0.5], piv=[x + 0.45, 32.5, -5]))
        for z in (-2.5, 0.5):
            h.append(E('raio_sol', [-5.4, 32.5, z], [0.6, 3, 0.9], rot=[0, 0, 20], piv=[-5.1, 32.5, z]))
            h.append(E('raio_sol', [4.8, 32.5, z], [0.6, 3, 0.9], rot=[0, 0, -20], piv=[5.1, 32.5, z]))
    if deus == 'poseidon':
        h.append(E('barbatana', [-0.5, 33, -3.5], [1, 3, 8]))
        h.append(E('barbatana', [-0.5, 36, -1.5], [1, 1.5, 5]))
        h.append(E('det', [-0.5, 29.5, -5.6], [1, 3, 0.6]))  # dente do tridente na testa
        pei['rightArm'].append(E('concha', [-9.6, 23.4, -3.4], [6.2, 2, 6.8]))
        pei['leftArm'].append(E('concha', [3.4, 23.4, -3.4], [6.2, 2, 6.8]))
        bot['rightLeg'].append(E('barbatana', [-5.5, 2, -1], [0.6, 2.5, 3.5]))
        bot['leftLeg'].append(E('barbatana', [4.9, 2, -1], [0.6, 2.5, 3.5]))
    if deus == 'ares':
        h.append(E('crina', [-0.75, 33, -5.5], [1.5, 3.5, 11]))
        h.append(E('crina', [-0.75, 36.5, -3.5], [1.5, 1.2, 8]))
        for bone, x in (('rightArm', -7.5), ('leftArm', 6.5)):
            for z in (-1.5, 0.5):
                pei[bone].append(E('det2', [x, 25, z], [1, 1.6, 1]))
    if deus == 'atena':
        h.append(E('crina', [-0.5, 33, -4.5], [1, 2.4, 9]))
        h.append(E('det', [-5.4, 26, -5.4], [1.2, 3.5, 0.6]))   # protetores das bochechas
        h.append(E('det', [4.2, 26, -5.4], [1.2, 3.5, 0.6]))
    if deus == 'hermes':
        for lado in (-1, 1):
            x = -5.6 if lado < 0 else 5.0
            h.append(E('pena', [x, 28, -1.5], [0.6, 4, 6], rot=[0, 25 * lado, -12 * lado], piv=[x + 0.3, 28, -1.5]))
            osso = 'rightLeg' if lado < 0 else 'leftLeg'
            xb = -5.6 if lado < 0 else 4.9
            bot[osso].append(E('pena', [xb, 0.5, -0.5], [0.6, 3, 4], rot=[0, 25 * lado, 0], piv=[xb + 0.3, 0.5, -0.5]))
        h.append(E('metal', [-5.6, 30.5, -5.6], [11.2, 0.6, 11.2]))   # aba do chapéu
    if deus == 'artemis':  # lua crescente na testa e aljava nas costas
        h.append(E('lua_det', [-1, 31.6, -5.6], [2, 0.8, 0.6]))
        h.append(E('lua_det', [-2.6, 32.2, -5.6], [1, 2.4, 0.6]))
        h.append(E('lua_det', [1.6, 32.2, -5.6], [1, 2.4, 0.6]))
        b.append(E('aljava', [0.5, 13, 3.1], [2.6, 10, 2.6], rot=[0, 0, 25], piv=[1.8, 18, 4.4]))
        b.append(E('flecha', [0.8, 23, 3.4], [2, 1.5, 2], rot=[0, 0, 25], piv=[1.8, 18, 4.4]))
    if deus == 'hades':
        for z, alt in ((-4, 3), (-1.5, 4.5), (1, 3.5), (3, 2.5)):
            h.append(E('chama', [-0.6, 33, z], [1.2, alt, 1.2]))
        for lado in (-1, 1):
            x = -6.5 if lado < 0 else 5.0
            h.append(E('chifre', [x, 30, -1], [1.5, 1.2, 1.2]))
            h.append(E('chifre', [-7.4 if lado < 0 else 6.4, 30.5, -1], [1, 3.5, 1], rot=[0, 0, 15 * lado], piv=[-7 if lado < 0 else 7, 30.5, -0.5]))
        for bone, x in (('rightArm', -9.2), ('leftArm', 8.2)):
            pei[bone].append(E('chama', [x, 24.6, -0.5], [1, 2.5, 1]))
    return {'capacete': cap, 'peitoral': pei, 'calcas': cal, 'botas': bot}


def geometria(deus, peca, ossos):
    bones = []
    for nome, piv in OSSOS.items():
        if nome in ossos:
            bones.append({'name': nome, 'pivot': piv, 'cubes': ossos[nome]})
    return {'format_version': '1.16.0', 'minecraft:geometry': [{'description': {
        'identifier': f'geometry.olimpo.deus_{deus}_{peca}', 'texture_width': TW, 'texture_height': TH,
        'visible_bounds_width': 3, 'visible_bounds_height': 3.5, 'visible_bounds_offset': [0, 1.5, 0]}, 'bones': bones}]}


def gerar(tex_dir, geo_dir):
    """Grava as 8 texturas e os 32 modelos. Volta {deus: patches}."""
    os.makedirs(tex_dir, exist_ok=True); os.makedirs(geo_dir, exist_ok=True)
    out = {}
    for d in DEUSES:
        im, P = pintar(d)
        im.save(f'{tex_dir}/olimpo_deus_{d}.png')
        for peca, ossos in pecas(d, P).items():
            json.dump(geometria(d, peca, ossos), open(f'{geo_dir}/olimpo_deus_{d}_{peca}.geo.json', 'w'), indent=1)
        out[d] = P
    return out


# ------------------------------------------------------------------ itens, ícones e peças vestidas (usado pelo build_addon.py)
COR_NOME = {'zeus': '§e', 'poseidon': '§b', 'ares': '§c', 'atena': '§7', 'hermes': '§a', 'artemis': '§d', 'apolo': '§6', 'hades': '§5'}
NOME_PECA = {'capacete': 'Capacete', 'peitoral': 'Peitoral', 'calcas': 'Calças', 'botas': 'Botas'}
SLOT = {'capacete': ('slot.armor.head', 'armor_head', 3, 11), 'peitoral': ('slot.armor.chest', 'armor_torso', 8, 16),
        'calcas': ('slot.armor.legs', 'armor_legs', 6, 15), 'botas': ('slot.armor.feet', 'armor_feet', 3, 13)}
VAR = {'capacete': 'helmet_layer_visible', 'peitoral': 'chest_layer_visible', 'calcas': 'leg_layer_visible', 'botas': 'boot_layer_visible'}


def itens(armor):
    """Itens das 32 peças (proteção e durabilidade iguais às do Adamante). armor = build_bp.armor."""
    I = {}
    for d in DEUSES:
        for peca, (slot, ench, prot, mult) in SLOT.items():
            iid = f'{peca}_{d}'
            it = armor(iid, f'{COR_NOME[d]}{NOME_PECA[peca]} de {NOMES[d]}', slot, prot, 40 * mult, 'olimpo:adamante', ench)
            it['minecraft:item']['components']['minecraft:rarity'] = 'epic'
            I[iid] = it
    return I


def icones(outdir):
    """Ícones 16x16 das 32 peças, com as cores de cada deus."""
    import icons
    os.makedirs(outdir, exist_ok=True)
    ids = []
    for d in DEUSES:
        m, a = CORES[d]['m'], CORES[d]['a']
        pal = {'1': m[0], '2': m[1], '3': m[2], '4': a, '5': CORES[d]['pano'][0], 'o': '#0e0a06' if d != 'hades' else '#000000'}
        for peca, tpl in (('capacete', 'helmet'), ('peitoral', 'chest'), ('calcas', 'legs'), ('botas', 'boots')):
            im = icons.draw(icons.T[tpl], pal)
            if peca == 'peitoral':   # símbolo do deus no peito
                for x, y in ((7, 6), (8, 6), (7, 7), (8, 7), (7, 8), (8, 8)):
                    im.putpixel((x, y), hexc(a))
            if peca == 'calcas':
                for x in range(5, 12): im.putpixel((x, 2), hexc(a))
            if peca == 'botas':
                for x in (3, 4, 5, 10, 11, 12): im.putpixel((x, 9), hexc(a))
            im.save(f'{outdir}/olimpo_{peca}_{d}.png')
            ids.append(f'{peca}_{d}')
    return ids


def recursos(rp, write):
    """Texturas vestidas, modelos 3D e attachables das 32 peças. Volta os ids dos ícones."""
    gerar(f'{rp}/textures/models/armor', f'{rp}/models/entity')
    for d in DEUSES:
        for peca in PECAS:
            write(f'{rp}/attachables/{peca}_{d}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
                'identifier': f'olimpo:{peca}_{d}', 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'},
                'textures': {'default': f'textures/models/armor/olimpo_deus_{d}', 'enchanted': 'textures/misc/enchanted_item_glint'},
                'geometry': {'default': f'geometry.olimpo.deus_{d}_{peca}'},
                'scripts': {'parent_setup': f'variable.{VAR[peca]} = 0.0;'},
                'render_controllers': ['controller.render.armor']}}})
    return icones(f'{rp}/textures/items')


PECAS = ['capacete', 'peitoral', 'calcas', 'botas']
