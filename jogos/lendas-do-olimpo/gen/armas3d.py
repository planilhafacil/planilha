# Armas 3D de "Lendas do Olimpo": as mesmas peças servem para os bichos (dentro do modelo deles) e para o
# jogador (attachables). Tudo feito de cubos, do zero.
#
# Sistema da arma (local): a mão fica no ponto 0; a arma cresce para +y (lâmina/cabeça para cima, cabo/pomo
# para baixo); 'u' é a largura (para os lados da lâmina) e 't' a espessura.
# plano='x': a largura fica no eixo x do modelo (de frente você vê a lâmina larga) — bom para os bichos.
# plano='z': a largura fica no eixo z (a lâmina aponta o fio para frente/trás).
import math

BRONZE = '#b5813f'; BRONZE2 = '#8a5e2a'; BRONZE3 = '#e8b766'
OURO = '#e2b93b'; OURO2 = '#a8801e'; OURO3 = '#fff0a0'
FERRO = '#b8bcc4'; FERRO2 = '#7c828c'; FERRO3 = '#eef2f6'
COURO = '#5b3a1e'; COURO2 = '#3a2412'
MADEIRA = '#6e4a2a'; MADEIRA2 = '#4a301a'


class Arma:
    """Ponte entre o desenho local da arma e o osso do modelo (posição da mão 'g', escala 'e')."""

    def __init__(self, osso, g, e=1.0, plano='x', vira=1):
        self.b, self.g, self.e, self.plano, self.vira = osso, list(g), e, plano, vira

    def _m(self, u, y, t):
        # converte um ponto local em ponto do modelo
        u *= self.vira
        if self.plano == 'x':
            return [self.g[0] + u * self.e, self.g[1] + y * self.e, self.g[2] + t * self.e]
        return [self.g[0] + t * self.e, self.g[1] + y * self.e, self.g[2] + u * self.e]

    def caixa(self, u0, y0, t0, su, sy, st, cor, estilo='metal', gira=0, piv=None, **k):
        """Cubo local: canto (u0, y0, t0), tamanho (su, sy, st). gira = graus no plano u-y (em volta do pivô)."""
        if self.vira < 0:
            u0 = -(u0 + su)
        e = self.e
        if self.plano == 'x':
            o = [self.g[0] + u0 * e, self.g[1] + y0 * e, self.g[2] + t0 * e]; s = [su * e, sy * e, st * e]
        else:
            o = [self.g[0] + t0 * e, self.g[1] + y0 * e, self.g[2] + u0 * e]; s = [st * e, sy * e, su * e]
        if gira:
            if piv is None:
                pu, py, pt = (u0 + su / 2, y0 + sy / 2, t0 + st / 2)
            else:
                pu, py, pt = piv
                if self.vira < 0: pu = -pu
            if self.plano == 'x':
                k['rotation'] = [0, 0, gira * self.vira]
                k['pivot'] = [self.g[0] + pu * e, self.g[1] + py * e, self.g[2] + pt * e]
            else:
                k['rotation'] = [-gira * self.vira, 0, 0]
                k['pivot'] = [self.g[0] + pt * e, self.g[1] + py * e, self.g[2] + pu * e]
        return self.b.add(o, s, cor, estilo, **k)

    def centro(self, y0, sy, su, st, cor, estilo='metal', du=0, dt=0, **k):
        """Cubo centrado no eixo da arma (com desvio du/dt)."""
        return self.caixa(du - su / 2, y0, dt - st / 2, su, sy, st, cor, estilo, **k)

    def perfil(self, y0, partes, st, cor, estilo='metal', sobe=True, du=0, **k):
        """Peças empilhadas ao longo do eixo: partes = [(altura, largura), ...]."""
        y = y0
        for h, w in partes:
            yy = y if sobe else y - h
            self.centro(yy, h, w, st, cor, estilo, du=du, **k)
            y = y + h if sobe else y - h
        return y

    def ponta(self, y, tam, st, cor, estilo='metal', du=0):
        """Ponta em losango (cubo girado 45 graus) com o centro em y."""
        return self.caixa(du - tam / 2, y - tam / 2, -st / 2, tam, tam, st, cor, estilo, gira=45)

    def arco_de(self, cx, cy, r, a0, a1, n, larg, st, cor, estilo='metal', afina=0.0):
        """Peças em curva (círculo de centro (cx, cy) e raio r, de a0 a a1 graus, no plano u-y)."""
        for i in range(n):
            a = math.radians(a0 + (a1 - a0) * (i + 0.5) / n)
            comp = abs(math.radians(a1 - a0)) * r / n + 0.35
            pu, py = cx + math.cos(a) * r, cy + math.sin(a) * r
            w = larg * (1 - afina * i / max(1, n - 1))
            # a peça é comprida ao longo da curva (tangente)
            ang = -(math.degrees(a) + 90)
            self.caixa(pu - comp / 2, py - w / 2, -st / 2, comp, w, st, cor, estilo, gira=ang, piv=(pu, py, 0), liso=True)


# ------------------------------------------------------------------ peças comuns
def _cabo_enrolado(A, y0, y1, larg, cor=COURO, cor2=COURO2, estilo='cloth'):
    h = y1 - y0
    faixas = [(0, int(i), 9, 1, cor2) for i in range(0, max(1, int(h * 2)), 2)]
    A.centro(y0, h, larg, larg, cor, estilo, decor={'north': faixas, 'south': faixas, 'east': faixas, 'west': faixas})


def _anel(A, y, larg, alto, cor=OURO):
    A.centro(y, alto, larg, larg, cor, 'metal')


# ------------------------------------------------------------------ espadas
LAMINAS = {
    'bronze': dict(lam=BRONZE, fio=BRONZE3, sulco=BRONZE2, guarda=OURO, cabo=COURO, pomo=OURO, estilo='metal'),
    'ferro': dict(lam=FERRO, fio=FERRO3, sulco=FERRO2, guarda=BRONZE, cabo=COURO, pomo=BRONZE, estilo='metal'),
    'fogo': dict(lam='#ff8a1e', fio='#ffe07a', sulco='#d8300c', guarda='#3a2a24', cabo='#5a1a0c', pomo='#ff5a14', estilo='glow'),
    'gelo': dict(lam='#9fe4ff', fio='#f2fdff', sulco='#4aa8e0', guarda='#d8f4ff', cabo='#2a4a6a', pomo='#bff0ff', estilo='metal'),
    'raio': dict(lam='#ffe14a', fio='#fffbe0', sulco='#ff9a1a', guarda=OURO, cabo='#2a3a8a', pomo='#7ad8ff', estilo='glow'),
    'veneno': dict(lam='#6fd84a', fio='#d8ffb0', sulco='#2a7a1a', guarda='#3a2a4a', cabo='#2a1a2a', pomo='#9a3ad8', estilo='metal'),
    'tartaro': dict(lam='#5a5f6a', fio='#9ad8ff', sulco='#2a2e36', guarda='#3a2e2a', cabo='#2a1a12', pomo='#5ae0ff', estilo='metal'),
    'sombra': dict(lam='#3a3448', fio='#a890ff', sulco='#1a1424', guarda='#2a2236', cabo='#140f1c', pomo='#8a6aff', estilo='metal'),
    'velho': dict(lam='#8a6a3a', fio='#b8945a', sulco='#5a4020', guarda='#6a5030', cabo=COURO2, pomo='#6a5030', estilo='metal'),
    # Espada de Ares: bronze avermelhado, sulco cor de sangue, guarda e cabo vermelhos
    'ares': dict(lam='#5e5a60', fio='#c9c2c6', sulco='#7a1410', guarda='#9a1a14', cabo='#5a0c0c', pomo=OURO, estilo='metal'),
}


def espada(osso, g, e=1.0, tipo='bronze', plano='x', comp=12):
    """Xifos grego: lâmina em folha (alarga perto da ponta), sulco no meio, guarda, cabo enrolado e pomo."""
    c = LAMINAS[tipo]; A = Arma(osso, g, e, plano)
    A.centro(-3.3, 0.5, 1.2, 1.2, c['pomo'], 'metal')                 # tampa do pomo
    A.centro(-2.9, 1.0, 1.9, 1.9, c['pomo'], 'metal')                 # pomo
    _cabo_enrolado(A, -1.9, 1.7, 1.15, c['cabo'])                      # cabo (a mão fica no meio)
    A.centro(1.7, 0.8, 4.8, 1.5, c['guarda'], 'metal')                # guarda
    A.centro(1.55, 1.1, 1.0, 1.7, c['guarda'], 'metal', du=-2.6)      # pontas da guarda (bolinhas)
    A.centro(1.55, 1.1, 1.0, 1.7, c['guarda'], 'metal', du=2.6)
    # lâmina em folha
    n = 10; h = comp / n
    larg = [1.7, 1.6, 1.55, 1.6, 1.8, 2.0, 2.1, 2.0, 1.7, 1.25]
    y = A.perfil(2.5, [(h, w) for w in larg], 0.55, c['lam'], c['estilo'], liso=True)
    A.centro(2.5, comp - 0.6, 0.45, 0.75, c['sulco'], c['estilo'])     # sulco (nervura) no meio
    A.ponta(y + 0.05, 1.25, 0.5, c['fio'], c['estilo'])                 # ponta
    # fios mais claros nas bordas
    yy = 2.5
    for w in larg:
        for s in (-1, 1):
            A.centro(yy, h, 0.22, 0.6, c['fio'], c['estilo'], du=s * (w / 2 - 0.11), liso=True)
        yy += h
    if tipo == 'fogo':      # chamas saindo da guarda
        for du, alt in ((-1.4, 2.2), (1.4, 1.8), (0, 2.8)):
            A.centro(2.5, alt, 0.6, 0.8, '#ffd23a', 'glow', du=du)
    if tipo == 'gelo':      # cristais de gelo na guarda
        for s in (-1, 1):
            A.caixa(s * 2.4 - 0.4, 2.3, -0.4, 0.8, 1.6, 0.8, '#e8fbff', 'glow', gira=s * -25)
    if tipo == 'raio':      # raio em zigue-zague no sulco
        for i in range(5):
            A.centro(3.2 + i * 2.1, 1.3, 0.5, 0.85, '#ffffff', 'glow', du=0.4 if i % 2 else -0.4)
    if tipo == 'ares':      # guarda em chifres, pedras de sangue e o sulco brilhando vermelho
        for s in (-1, 1):
            A.caixa(s * 2.9 - 0.45, 2.0, -0.5, 0.9, 1.9, 1.0, c['guarda'], 'metal', gira=s * -30)
            A.centro(1.75, 0.9, 0.8, 1.75, '#ff2a1a', 'glow', du=s * 1.2)
        for i in range(4):
            A.centro(4.0 + i * 2.6, 1.0, 0.5, 0.82, '#ff3a20', 'glow')
        A.centro(-3.6, 0.6, 0.7, 0.7, '#ff2a1a', 'glow')  # rubi no pomo
    if tipo == 'veneno':    # gotas escorrendo
        for du, y0 in ((-0.9, 6.0), (0.8, 9.2), (-0.6, 11.0)):
            A.centro(y0, 0.9, 0.5, 0.7, '#a8ff3a', 'glow', du=du)
    return A


# ------------------------------------------------------------------ lança (dory)
def lanca(osso, g, e=1.0, plano='x', baixo=14, cima=22, cor_ponta=BRONZE, cor_cabo=MADEIRA):
    A = Arma(osso, g, e, plano)
    A.centro(-baixo, baixo + cima, 0.95, 0.95, cor_cabo, 'wood')
    _cabo_enrolado(A, -2.2, 2.2, 1.25)
    for y in (-baixo + 3.5, cima - 4):
        _anel(A, y, 1.25, 0.6, BRONZE)
    # sauroter (ponta de baixo)
    A.perfil(-baixo, [(1.2, 1.3), (1.3, 1.05), (1.3, 0.75)], 1.0, BRONZE2, 'metal', sobe=False)
    A.centro(-baixo - 4.3, 0.5, 0.4, 0.4, BRONZE3, 'metal')
    # alvado + ponta em folha
    A.centro(cima, 2.0, 1.3, 1.3, cor_ponta, 'metal')
    y = A.perfil(cima + 2.0, [(1.2, 1.4), (1.2, 2.0), (1.2, 2.3), (1.2, 2.2), (1.2, 1.9), (1.2, 1.4), (1.0, 0.9)], 0.5, cor_ponta, 'metal', liso=True)
    A.centro(cima + 2.0, y - cima - 2.4, 0.4, 0.75, BRONZE3, 'metal')
    A.ponta(y + 0.05, 1.0, 0.45, BRONZE3, 'metal')
    return A


# ------------------------------------------------------------------ escudos
def aspis(osso, centro, r=6.0, e=1.0, cor=BRONZE, borda=BRONZE2, emblema='#8a2a20', cor_emblema2=BRONZE3, frente=-1, figura='lambda'):
    """Escudo redondo grego (aspis): disco de bronze, borda grossa, bossa e um emblema. A frente olha para z*frente."""
    cx, cy, cz = centro
    dz = 0.6 * e
    z_face = cz + (-dz if frente < 0 else 0)
    def linha(rr, esp, z0, c, est='metal'):
        n = int(rr * 2)
        for i in range(n):
            yy = -rr + i + 0.5
            w = 2 * math.sqrt(max(0.0, rr * rr - yy * yy))
            if w < 0.6: continue
            osso.add([cx - w * e / 2, cy + (yy - 0.5) * e, z0], [w * e, 1.0 * e, esp], c, est, liso=True)
    linha(r, 1.0 * e, cz - 0.4 * e, borda)                               # borda (disco de trás, maior)
    linha(r - 0.8, 0.6 * e, z_face - (0.25 * e if frente < 0 else -0.65 * e), cor)  # face
    # bossa
    zb = z_face - 0.9 * e if frente < 0 else z_face + 0.9 * e
    osso.add([cx - 1.1 * e, cy - 1.1 * e, zb], [2.2 * e, 2.2 * e, 0.6 * e], cor_emblema2, 'metal')
    # emblema
    zf = z_face - 0.45 * e if frente < 0 else z_face + 0.6 * e
    if figura == 'lambda':   # Λ espartano
        for i in range(4):
            osso.add([cx - (0.6 + i * 0.75) * e, cy + (1.2 - i * 1.0) * e, zf], [0.8 * e, 1.1 * e, 0.3 * e], emblema, 'flat')
            osso.add([cx + (i * 0.75 - 0.2) * e, cy + (1.2 - i * 1.0) * e, zf], [0.8 * e, 1.1 * e, 0.3 * e], emblema, 'flat')
    elif figura == 'anel':   # anel e raios (guerreiros do Tártaro: fogo das almas)
        for a in range(0, 360, 45):
            ra = math.radians(a)
            osso.add([cx + math.cos(ra) * 3.0 * e - 0.4 * e, cy + math.sin(ra) * 3.0 * e - 0.4 * e, zf], [0.8 * e, 0.8 * e, 0.3 * e], emblema, 'glow')
    return osso


def egide(osso, centro, e=1.0, frente=-1):
    """A Égide de Atena: escudo em ponta com a cabeça da Górgona no meio e borda de ouro."""
    cx, cy, cz = centro
    linhas = [5.0, 6.6, 7.4, 7.8, 8.0, 8.0, 7.8, 7.5, 7.0, 6.4, 5.6, 4.6, 3.4, 2.0]
    topo = cy + 7 * e
    zf = cz - 0.3 * e if frente < 0 else cz
    for i, w in enumerate(linhas):
        y = topo - (i + 1) * e
        osso.add([cx - (w + 0.8) * e / 2, y, cz - 0.2 * e], [(w + 0.8) * e, 1.0 * e, 0.9 * e], OURO2, 'metal', liso=True)   # borda
        osso.add([cx - w * e / 2, y, zf - 0.3 * e], [w * e, 1.0 * e, 0.4 * e], '#d9c27a', 'metal', liso=True)               # face
    # Górgona: rosto verde, olhos, cobras
    zg = zf - 0.7 * e
    osso.add([cx - 1.8 * e, cy - 1.0 * e, zg], [3.6 * e, 3.8 * e, 0.5 * e], '#6aa84a', 'scales',
             decor={'north': [(1, 2, 1, 1, '#ffe14a'), (5, 2, 1, 1, '#ffe14a'), (2, 5, 3, 1, '#3a1a1a')]})
    for i, (dx, dy, gira) in enumerate(((-2.6, 2.0, 30), (2.6, 2.0, -30), (-2.2, 3.2, 60), (2.2, 3.2, -60), (0, 3.4, 0), (-2.9, 0.4, 10), (2.9, 0.4, -10))):
        osso.add([cx + (dx - 0.35) * e, cy + dy * e, zg + 0.1 * e], [0.7 * e, 1.6 * e, 0.4 * e], '#3f7a2a', 'scales',
                 rotation=[0, 0, gira], pivot=[cx + dx * e, cy + (dy + 0.8) * e, zg])
    # alça por trás
    osso.add([cx - 0.5 * e, cy - 2 * e, cz + 0.6 * e], [1.0 * e, 4 * e, 0.8 * e], COURO, 'cloth')
    return osso


# ------------------------------------------------------------------ arco
def arco(osso, g, e=1.0, plano='z', cor=MADEIRA, ponta=OURO, corda=True):
    """Arco recurvo: empunhadura enrolada, braços que vêm para o arqueiro e pontas que voltam; corda esticada."""
    A = Arma(osso, g, e, plano)
    _cabo_enrolado(A, -1.6, 1.6, 1.0, COURO)
    pts = [(1.4, 0.0), (3.6, 0.5), (5.8, 1.3), (8.0, 2.2), (9.8, 2.7), (11.0, 2.5), (11.8, 1.9)]
    for s in (1, -1):
        for (y0, u0), (y1, u1) in zip(pts, pts[1:]):
            cy, cu = (y0 + y1) / 2 * s, (u0 + u1) / 2
            comp = math.hypot(y1 - y0, u1 - u0) + 0.25
            ang = math.degrees(math.atan2(u1 - u0, y1 - y0)) * s
            A.caixa(cu - 0.45, cy - comp / 2, -0.4, 0.9, comp, 0.8, cor, 'wood', gira=ang, piv=(cu, cy, 0))
        A.centro(s * 11.8 - 0.4, 0.8, 0.7, 0.9, ponta, 'metal', du=1.9)
    # corda (do lado do arqueiro)
    if corda:
        A.centro(-11.6, 23.2, 0.18, 0.18, '#efe6cc', 'flat', du=2.0)
    return A


CORDA_PINO, CORDA_U, PUXADA = 11.6, 2.0, 5.0   # pontas da corda (y = ±11,6, u = 2) e quanto a mão puxa (px)


def cordas_arco(osso, g, e=1.0, plano='z', cor='#f4f2ff'):
    """Corda em duas metades (ossos 'corda_cima' e 'corda_baixo', presas nas pontas do arco) e a flecha de prata
    encaixada no meio (osso 'flecha'): a animação do arco gira as metades e anda a flecha para trás (puxar)."""
    m = osso.modelo
    A0 = Arma(osso, g, e, plano)
    for nome, s in (('corda_cima', 1), ('corda_baixo', -1)):
        b = m.bone(nome, A0._m(CORDA_U, s * CORDA_PINO, 0), osso.name)
        Arma(b, g, e, plano).centro(0 if s > 0 else -CORDA_PINO, CORDA_PINO, 0.18, 0.18, cor, 'glow', du=CORDA_U)
    f = m.bone('flecha', A0._m(CORDA_U, 0, 0), osso.name)
    A = Arma(f, g, e, plano)
    u = CORDA_U
    A.caixa(u - 14.5, -0.16, -0.16, 14.5, 0.32, 0.32, '#dfe6f2', 'metal')                 # haste
    A.caixa(u - 16.4, -0.55, -0.2, 2.0, 1.1, 0.4, '#f6f9ff', 'glow')                     # ponta de prata
    A.caixa(u - 15.9, -0.3, -0.45, 1.0, 0.6, 0.9, '#f6f9ff', 'glow')
    for s in (1, -1):                                                                      # penas
        A.caixa(u - 3.2, 0.12 if s > 0 else -0.92, -0.08, 2.6, 0.8, 0.16, '#c8d4ff', 'cloth')
    A.caixa(u - 0.4, -0.22, -0.22, 0.4, 0.44, 0.44, '#a8b8ff', 'glow')                   # encaixe
    return A


def flecha_prata(osso, g, e=1.0, plano='x'):
    """Flecha de prata voando (ponta em +y): haste clara, ponta que brilha e penas azuladas."""
    A = Arma(osso, g, e, plano)
    A.centro(-7.5, 15, 0.36, 0.36, '#dfe6f2', 'metal')
    A.centro(7.2, 1.8, 1.2, 0.5, '#f6f9ff', 'glow')
    A.centro(7.6, 1.2, 0.6, 1.0, '#f6f9ff', 'glow')
    A.centro(9.0, 0.5, 0.3, 0.3, '#ffffff', 'glow')
    for s in (1, -1):
        A.centro(-7.4, 2.8, 0.9, 0.16, '#c8d4ff', 'cloth', du=s * 0.6)
        A.centro(-7.4, 2.8, 0.16, 0.9, '#a8b8ff', 'cloth', dt=s * 0.6)
    return A


def arco_prata_mao(osso, g, e=1.0, plano='z'):
    """O Arco de Prata de Ártemis na mão: o mesmo desenho, com a corda que estica e a flecha que aparece."""
    A = arco_prata(osso, g, e, plano, corda=False)
    cordas_arco(osso, g, e, plano)
    return A


# ------------------------------------------------------------------ cajado
def cajado(osso, g, e=1.0, plano='x', cor=MADEIRA2, luz='#3dff8a', luz2='#d8ffe6', baixo=12, cima=13):
    A = Arma(osso, g, e, plano)
    A.centro(-baixo, baixo + cima, 1.0, 1.0, cor, 'wood')
    for y, du in ((-6, 0.25), (3, -0.25), (8, 0.2)):     # nós da madeira
        A.centro(y, 1.4, 1.4, 1.3, cor, 'wood', du=du)
    _cabo_enrolado(A, -1.8, 1.8, 1.3, '#4a2a5a', '#2a1630')
    # garra segurando a pedra
    for s in (-1, 1):
        A.caixa(s * 1.3 - 0.35, cima - 0.4, -0.35, 0.7, 3.2, 0.7, cor, 'wood', gira=-s * 18)
    A.caixa(-0.35, cima - 0.4, -1.5, 0.7, 3.0, 0.7, cor, 'wood')
    A.centro(cima + 0.6, 2.8, 2.8, 2.8, luz, 'glow')
    A.centro(cima + 1.3, 1.4, 1.4, 1.4, luz2, 'glow', dt=-0.9)
    return A


# ------------------------------------------------------------------ tridente e bidente
def tridente(osso, g, e=1.0, plano='x', baixo=14, cima=18, cor=OURO, cor2=OURO2, brilho=OURO3, dentes=3, cabo=None, luz=None):
    A = Arma(osso, g, e, plano)
    A.centro(-baixo, baixo + cima, 0.95, 0.95, cabo or cor, 'metal' if not cabo else 'wood')
    _cabo_enrolado(A, -2.0, 2.0, 1.25, '#1e3a6a' if dentes == 3 else '#2a1a3a', '#10203a' if dentes == 3 else '#140c1c')
    A.perfil(-baixo, [(0.8, 1.5), (0.8, 1.1)], 1.2, cor2, 'metal', sobe=False)
    _anel(A, cima - 1.2, 1.5, 1.2, cor2)
    abre = 2.4 if dentes == 3 else 1.6
    A.centro(cima, 0.9, abre * 2 + 1.0, 0.9, cor, 'metal')                    # travessa
    us = (-abre, 0, abre) if dentes == 3 else (-abre, abre)
    for du in us:
        alto = 6.5 if du == 0 else 5.6
        A.centro(cima + 0.9, alto, 0.8, 0.8, cor, 'metal', du=du)
        A.ponta(cima + 0.9 + alto + 0.2, 1.1, 0.6, brilho, 'metal', du=du)
        # farpa voltada para fora
        if du != 0:
            s = 1 if du > 0 else -1
            A.caixa(du + s * 0.3 - 0.3, cima + alto - 0.8, -0.3, 0.6, 1.4, 0.6, brilho, 'metal', gira=-s * 40)
    if luz:
        A.centro(cima - 0.2, 0.9, 1.0, 1.0, luz, 'glow', dt=-0.6)
    return A


def bidente(osso, g, e=1.0, plano='x', baixo=14, cima=18):
    A = tridente(osso, g, e, plano, baixo, cima, cor='#5a5470', cor2='#2a2238', brilho='#d8c0ff', dentes=2,
                 cabo='#3a2e48', luz='#b08aff')
    for du in (-1.6, 1.6):   # brilho das almas subindo pelos dentes
        A.centro(cima + 1.4, 4.4, 0.35, 0.95, '#a070ff', 'glow', du=du)
    return A


# ------------------------------------------------------------------ lábris (machado duplo)
def labris(osso, g, e=1.0, plano='x', baixo=12, cima=12, cor=FERRO, fio=FERRO3, cabo=MADEIRA):
    A = Arma(osso, g, e, plano)
    A.centro(-baixo, baixo + cima + 2.5, 1.1, 1.1, cabo, 'wood')
    _cabo_enrolado(A, -2.2, 2.2, 1.4)
    _anel(A, -baixo + 0.6, 1.5, 0.9, BRONZE)
    _anel(A, cima - 2.0, 1.5, 0.8, OURO)
    A.centro(cima - 1.0, 5.0, 2.0, 1.7, OURO2, 'metal')       # olho do machado
    for s in (-1, 1):
        # lâmina em meia-lua: cada coluna mais alta que a anterior, indo para fora
        for i, alt in enumerate((3.2, 4.2, 5.4, 6.8, 8.0)):
            A.centro(cima + 1.5 - alt / 2, alt, 1.0, 0.7 - i * 0.05, cor, 'metal', du=s * (1.5 + i), liso=True)
        A.centro(cima + 1.5 - 4.6, 9.2, 0.6, 0.75, fio, 'metal', du=s * 6.3)   # fio
    return A


# ------------------------------------------------------------------ martelo do Ciclope
def martelo(osso, g, e=1.0, plano='x', baixo=10, cima=12, cor='#5d6068', faixa=BRONZE):
    A = Arma(osso, g, e, plano)
    A.centro(-baixo, baixo + cima + 1, 1.4, 1.4, MADEIRA, 'wood')
    _cabo_enrolado(A, -2.4, 2.4, 1.7)
    A.centro(-baixo - 1.0, 1.0, 2.0, 2.0, faixa, 'metal')
    A.centro(cima, 5.2, 7.5, 4.6, cor, 'stone')                # cabeça
    for du in (-3.0, 3.0):
        A.centro(cima - 0.2, 5.6, 1.2, 5.0, faixa, 'metal', du=du)   # faixas de bronze
    for s in (-1, 1):
        A.centro(cima + 0.6, 4.0, 0.6, 3.6, '#8a8e96', 'metal', du=s * 4.0)   # faces de bater
    A.centro(cima + 1.6, 2.0, 2.0, 0.6, '#e8f0ff', 'glow', dt=-2.4)            # olho do ciclope gravado
    A.centro(cima + 2.1, 1.0, 1.0, 0.7, '#2f6fd0', 'glow', dt=-2.6)
    return A


# ------------------------------------------------------------------ foice de Cronos
def foice(osso, g, e=1.0, plano='x', baixo=16, cima=20, cor='#c8ccd6', fio='#f4f8ff', cabo='#3a2a1e', luz=None, raio=5.5, vira=1):
    A = Arma(osso, g, e, plano, vira)
    k = raio / 5.5; n = max(9, round(9 * k))
    A.centro(-baixo, baixo + cima + 1, 1.1, 1.1, cabo, 'wood')
    _cabo_enrolado(A, -2.2, 2.2, 1.4, '#5a3a1a', '#2a1a0a')
    for y in (-baixo + 1, 6, cima - 1):
        _anel(A, y, 1.5, 0.8, OURO)
    A.centro(cima, 2.0, 2.2, 1.6, OURO2, 'metal')               # encaixe da lâmina
    # lâmina curva: sai do topo para o lado e desce em arco
    A.arco_de(5.0 * k, cima + 0.5, raio, 175, 5, n, 2.2 * k ** .5, 0.55, cor, 'metal', afina=0.7)
    A.arco_de(5.0 * k, cima + 0.5, raio + 0.9 * k ** .5, 170, 15, n - 1, 0.6, 0.65, fio, 'metal')
    if luz:
        A.centro(cima + 0.5, 1.0, 1.0, 1.0, luz, 'glow', dt=-0.8)
    return A


# ------------------------------------------------------------------ chicote e tocha (Fúria)
def cabo_chicote(osso, g, e=1.0, plano='x'):
    A = Arma(osso, g, e, plano)
    _cabo_enrolado(A, -2.5, 2.0, 1.1, '#2a1a12', '#140c08')
    A.centro(-3.3, 0.8, 1.6, 1.6, '#c8a040', 'metal')
    A.centro(2.0, 0.8, 1.4, 1.4, '#c8a040', 'metal')
    return A


def tocha(osso, g, e=1.0, plano='x'):
    A = Arma(osso, g, e, plano)
    A.centro(-5, 10, 1.0, 1.0, MADEIRA, 'wood')
    _cabo_enrolado(A, -1.8, 1.8, 1.25, COURO)
    A.centro(5, 1.4, 2.2, 2.2, BRONZE, 'metal')                 # copa
    A.centro(6.4, 1.6, 1.8, 1.8, '#ff6a1a', 'glow')
    A.centro(7.8, 1.8, 1.3, 1.3, '#ffb02a', 'glow')
    A.centro(9.4, 1.4, 0.7, 0.7, '#ffe680', 'glow')
    return A


# ------------------------------------------------------------------ relíquias (medalhões)
SIMBOLO = {
    'zeus':     ('#2a4ab8', [((-0.6, 1.8), (1.4, 1.0)), ((-0.2, 0.6), (1.0, 1.3)), ((-0.9, -0.3), (1.6, 0.9)), ((-0.4, -1.6), (1.0, 1.4))], '#ffe14a'),
    'poseidon': ('#1a6a9a', [((-0.25, -2.4), (0.5, 4.6)), ((-1.6, 0.8), (3.2, 0.5)), ((-1.6, 0.8), (0.5, 1.8)), ((1.1, 0.8), (0.5, 1.8)), ((-0.25, 1.2), (0.5, 1.6))], '#e8f4ff'),
    'hades':    ('#3a1a5a', [((-0.25, -2.4), (0.5, 3.4)), ((-1.3, 0.9), (2.6, 0.5)), ((-1.3, 0.9), (0.5, 1.8)), ((0.8, 0.9), (0.5, 1.8))], '#c8a8ff'),
    'ares':     ('#8a1a1a', [((-0.25, -2.6), (0.5, 5.0)), ((-0.8, 1.6), (1.6, 1.4)), ((-0.6, -1.2), (1.2, 0.5))], '#f0d8c0'),
    'apolo':    ('#e8a020', [((-1.3, -1.3), (2.6, 2.6))] + [((math.cos(math.radians(a)) * 2.2 - 0.3, math.sin(math.radians(a)) * 2.2 - 0.3), (0.6, 0.6)) for a in range(0, 360, 45)], '#fff6c0'),
    'artemis':  ('#3a3a8a', [((-1.8, -1.8), (0.7, 3.6)), ((-1.3, 1.5), (1.4, 0.6)), ((-1.3, -2.1), (1.4, 0.6)), ((-0.3, 1.9), (1.0, 0.5)), ((-0.3, -2.4), (1.0, 0.5))], '#e8e8ff'),
    'atena':    ('#6a6a72', [((-1.2, -1.6), (2.4, 2.8)), ((-1.4, 1.0), (0.8, 1.0)), ((0.6, 1.0), (0.8, 1.0))], '#e8dca0'),
    'hermes':   ('#2a7a3a', [((-0.25, -2.4), (0.5, 4.6)), ((-1.8, 1.2), (1.4, 0.6)), ((0.4, 1.2), (1.4, 0.6)), ((-2.2, 1.6), (1.0, 0.5)), ((1.2, 1.6), (1.0, 0.5))], '#f4e890'),
}


def medalhao(osso, centro, deus, e=1.0, frente=-1, r=4.2):
    """Relíquia: medalhão de ouro grosso, borda em relevo, esmalte colorido e o símbolo do deus em relevo."""
    cx, cy, cz = centro
    esmalte, pecas, cor_sim = SIMBOLO[deus]
    def disco(rr, esp, z0, cor, est='metal'):
        n = max(1, int(round(rr * 2)))
        for i in range(n):
            yy = -rr + (i + 0.5) * (2 * rr / n)
            w = 2 * math.sqrt(max(0.0, rr * rr - yy * yy))
            if w < 0.5: continue
            osso.add([cx - w * e / 2, cy + (yy - rr / n) * e, z0], [w * e, (2 * rr / n) * e, esp * e], cor, est, liso=True)
    s = frente
    disco(r, 1.0, cz - 0.5 * e, OURO2)                              # corpo
    disco(r - 0.5, 0.5, cz + (s * 0.5 - (0.5 if s < 0 else 0)) * e, OURO)   # face
    disco(r - 1.2, 0.3, cz + (s * 0.95 - (0.3 if s < 0 else 0)) * e, esmalte, 'flat')   # esmalte
    zf = cz + (s * 1.25 - (0.3 if s < 0 else 0)) * e
    for (x0, y0), (w, h) in pecas:
        osso.add([cx + x0 * e, cy + y0 * e, zf], [w * e, h * e, 0.3 * e], cor_sim, 'metal')
    # argola em cima
    osso.add([cx - 0.9 * e, cy + (r - 0.2) * e, cz - 0.3 * e], [1.8 * e, 0.5 * e, 0.6 * e], OURO, 'metal')
    osso.add([cx - 0.9 * e, cy + (r + 1.1) * e, cz - 0.3 * e], [1.8 * e, 0.5 * e, 0.6 * e], OURO, 'metal')
    for sx in (-1, 1):
        osso.add([cx + (sx * 0.9 - (0.5 if sx > 0 else 0)) * e, cy + (r - 0.2) * e, cz - 0.3 * e], [0.5 * e, 1.8 * e, 0.6 * e], OURO, 'metal')
    return osso


# ------------------------------------------------------------------ armas dos 5 deuses do sorteio (21/12)
def lanca_atena(osso, g, e=1.0, plano='x', baixo=14, cima=22):
    """Lança de Atena: haste clara de oliveira, ponta de ouro comprida, a coruja dela na base da ponta e ramos de oliva."""
    A = lanca(osso, g, e, plano, baixo, cima, cor_ponta=OURO, cor_cabo='#d8c8a0')
    for y in (cima - 1.0, -baixo + 1.5):
        _anel(A, y, 1.35, 0.7, OURO)
    # coruja (corpo cinza, olhos grandes brilhando, orelhinhas)
    A.centro(cima - 3.6, 2.4, 1.9, 1.6, '#8a8a92', 'cloth')
    A.centro(cima - 3.1, 1.2, 2.1, 1.7, '#b0b0b8', 'cloth')
    for s in (-1, 1):
        A.centro(cima - 2.3, 0.7, 0.65, 0.3, '#ffd23a', 'glow', du=s * 0.5, dt=-0.85)
        A.centro(cima - 1.25, 0.6, 0.4, 0.5, '#6a6a72', 'cloth', du=s * 0.75)
    A.centro(cima - 2.75, 0.35, 0.3, 0.3, '#e0a020', 'metal', dt=-0.95)       # bico
    # ramos de oliva perto da mão
    for i, (du, y) in enumerate(((-0.9, 2.6), (0.9, 3.2), (-0.9, 3.8), (0.9, 4.4))):
        A.caixa(du - 0.35, y, -0.25, 0.7, 0.4, 0.5, '#6a9a3a', 'cloth', gira=(35 if du > 0 else -35))
    return A


def caduceu(osso, g, e=1.0, plano='x', baixo=6, cima=16):
    """Caduceu de Hermes: bastão de ouro, duas serpentes enroladas que se olham no alto, esfera e asas abertas."""
    A = Arma(osso, g, e, plano)
    A.centro(-baixo, baixo + cima, 0.7, 0.7, OURO, 'metal')
    _cabo_enrolado(A, -2.0, 2.0, 0.95, '#2a5a8a', '#1a3a5a')
    A.centro(-baixo - 0.8, 0.8, 1.1, 1.1, OURO2, 'metal')                   # ponteira
    # serpentes: segmentos alternando de lado (uma verde-clara, outra verde-escura)
    n, passo = 17, 0.68
    for k, (cor, fase) in enumerate((('#4ab85a', 0.0), ('#2a8a4a', math.pi))):
        for i in range(n):
            y = 2.6 + i * passo
            a = fase + i * 0.62
            du = math.sin(a) * 0.72
            dt = math.cos(a) * 0.72
            A.centro(y, 0.8, 0.48, 0.48, cor, 'cloth', du=du, dt=dt)
        # cabeça olhando para a outra, no alto
        s = 1 if k == 0 else -1
        A.centro(2.6 + n * passo, 0.7, 1.0, 0.7, cor, 'cloth', du=s * 0.9)
        A.centro(2.6 + n * passo + 0.3, 0.22, 0.22, 0.22, '#ffe14a', 'glow', du=s * 1.15, dt=-0.36)
    # esfera e asas
    A.centro(cima - 0.2, 1.6, 1.6, 1.6, OURO3, 'metal')
    for s in (-1, 1):
        for j, (comp, alt, ang) in enumerate(((4.6, 1.1, 20), (3.8, 1.0, 35), (2.8, 0.9, 50))):
            u0 = 0.9 if s > 0 else -0.9 - comp
            A.caixa(u0, cima - 1.2 + j * 0.8, -0.3, comp, alt, 0.6, '#f6f4ec' if j < 2 else '#e8e0c8', 'cloth',
                    gira=s * ang, piv=(s * 0.9, cima - 1.2 + j * 0.8, 0))
    return A


def arco_prata(osso, g, e=1.0, plano='z', corda=True):
    """Arco de Prata de Ártemis: braços de prata, pontas em lua, lua crescente na empunhadura."""
    A = arco(osso, g, e, plano, cor='#d6dce6', ponta='#f0f4ff', corda=corda)
    A.centro(1.6, 1.8, 0.5, 1.3, '#e8f0ff', 'glow', du=-0.7)
    A.centro(-3.4, 1.8, 0.5, 1.3, '#e8f0ff', 'glow', du=-0.7)
    for s in (1, -1):
        A.centro(s * 9.6 - 0.4, 0.8, 0.5, 1.0, '#a8b8ff', 'glow', du=2.4)
    return A


def lira(osso, g, e=1.0, plano='x'):
    """Lira de Apolo: caixa de casco de tartaruga, dois braços curvos de ouro, travessa e 7 cordas que brilham."""
    A = Arma(osso, g, e, plano)
    # caixa de ressonância (casco)
    A.centro(-1.5, 3.2, 5.2, 1.6, '#8a5a2a', 'wood')
    A.centro(-1.0, 2.2, 4.0, 1.8, '#b07a3a', 'wood')
    for du in (-1.4, 0, 1.4):
        A.centro(-0.6, 1.2, 0.9, 0.3, '#5a3a1a', 'wood', du=du, dt=-1.0)
    # braços curvos
    for s in (-1, 1):
        pts = [(1.6, 2.1), (3.6, 2.9), (5.8, 3.2), (7.8, 2.8), (9.4, 2.4)]
        for (y0, u0), (y1, u1) in zip(pts, pts[1:]):
            cy, cu = (y0 + y1) / 2, (u0 + u1) / 2 * s
            comp = math.hypot(y1 - y0, u1 - u0) + 0.3
            ang = math.degrees(math.atan2(u1 - u0, y1 - y0)) * s
            A.caixa(cu - 0.35, cy - comp / 2, -0.35, 0.7, comp, 0.7, OURO, 'metal', gira=-ang, piv=(cu, cy, 0))
        A.centro(9.6, 0.8, 0.8, 0.8, OURO3, 'metal', du=s * 2.4)            # pontas
    A.centro(8.6, 0.8, 5.8, 0.8, OURO2, 'metal')                            # travessa
    # cordas
    for i in range(7):
        du = -1.8 + i * 0.6
        A.centro(1.7, 6.9, 0.16, 0.16, '#fff2b0', 'glow', du=du, dt=-0.3)
    # sol no meio da caixa
    A.centro(-0.4, 1.0, 1.0, 0.3, '#ffd23a', 'glow', dt=-1.0)
    return A

