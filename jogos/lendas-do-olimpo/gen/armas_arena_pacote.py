# Lendas do Olimpo — Armas da Arena (4 níveis) e Sandálias Aladas: modelos 3D e ícones, tudo feito por código.
#
# 10 armas, ganhas no baú das ondas 5, 10, 15 e 20 da Arena. Quatro níveis pela onda em que a arma foi ganha:
# Bronze (1-5), Ferro (6-10, +2), Campeã (11-15, +4) e Lendária da Arena (16-20, +6, brilho).
import math
from PIL import Image, ImageDraw
from geo import Model, hexc, mul
from armas3d import (Arma, _cabo_enrolado, _anel, BRONZE, BRONZE2, BRONZE3, OURO, OURO2, OURO3, FERRO, FERRO2, FERRO3,
                     COURO, COURO2, MADEIRA, MADEIRA2)

NIVEIS = ['bronze', 'ferro', 'campea', 'lendaria']
NOME_NIVEL = {'bronze': 'de Bronze', 'ferro': 'de Ferro', 'campea': 'Campeã', 'lendaria': 'Lendária da Arena'}
# m metal da lâmina, f fio claro, s sombra/nervura, g guarda e anéis, c couro do cabo, w madeira, x enfeite, luz
COR = {
    'bronze': dict(m=BRONZE, f=BRONZE3, s=BRONZE2, g=BRONZE2, c=COURO, c2=COURO2, w=MADEIRA, x=None, luz=None,
                   face=BRONZE, borda=BRONZE2, lam='#8a2a20'),
    'ferro': dict(m=FERRO, f=FERRO3, s=FERRO2, g='#5d626b', c='#2f2a28', c2='#171413', w='#5a3c24', x=None, luz=None,
                  face='#8b9099', borda='#4c5058', lam='#f0e6d0'),
    'campea': dict(m='#d9e2ec', f='#ffffff', s='#8fa0b4', g=OURO, c='#8a1f1c', c2='#5a1010', w='#3c2414', x='#b3211d', luz=None,
                   face='#a3231f', borda=OURO, lam=OURO3),
    'lendaria': dict(m='#f0c23a', f='#fff4b4', s='#c06a12', g='#2a2438', c='#3a1f5a', c2='#22103a', w='#241a2e', x='#6a2ad0',
                     luz='#ffd84a', face='#f0c23a', borda='#2a2438', lam='#5a1fb0'),
}
ARMAS = ['lanca', 'xifos', 'escudo', 'machado', 'clava', 'falx', 'tridente', 'rede', 'dardos', 'machadinha']
NOME = {'lanca': 'Lança Espartana', 'xifos': 'Espada Espartana', 'escudo': 'Escudo Espartano', 'machado': 'Machado Bárbaro',
        'clava': 'Clava com Pregos', 'falx': 'Espada Curva', 'tridente': 'Tridente de Gladiador',
        'rede': 'Rede de Gladiador', 'dardos': 'Dardos', 'machadinha': 'Machadinha'}


def _fita(A, y, c, du=0.0):
    """fita de pano amarrada (níveis Campeã e Lendária)"""
    if not c['x']: return
    A.centro(y, 0.9, 1.7, 1.7, c['x'], 'cloth')
    A.caixa(du + 0.5, y - 3.2, 0.5, 0.9, 3.4, 0.25, c['x'], 'cloth', gira=14)
    A.caixa(du + 0.1, y - 2.6, 0.75, 0.8, 2.8, 0.25, c['x'], 'cloth', gira=-6)


def lanca(o, g, e=1.0, plano='x', n='bronze', baixo=13, cima=24):
    """Dory: lança comprida, ponta larga em folha e o espigão de bronze (sauroter) embaixo."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-baixo, baixo + cima, 0.95, 0.95, c['w'], 'wood')
    _cabo_enrolado(A, -3.0, 3.0, 1.3, c['c'], c['c2'])
    for y in (-3.4, 3.0, cima - 1.0): _anel(A, y, 1.45, 0.6, c['g'])
    A.perfil(-baixo, [(1.3, 1.4), (1.5, 1.1), (1.6, 0.7), (0.8, 0.4)], 1.0, c['s'], 'metal', sobe=False)
    A.centro(cima - 0.4, 2.4, 1.4, 1.4, c['m'], 'metal')
    partes = [(1.1, 1.5), (1.1, 2.3), (1.1, 2.9), (1.1, 3.0), (1.1, 2.8), (1.1, 2.4), (1.1, 1.9), (1.0, 1.3)]
    y0 = cima + 1.6
    y = A.perfil(y0, partes, 0.5, c['m'], 'metal', liso=True)
    yy = y0
    for h, w in partes:
        for s in (-1, 1): A.centro(yy, h, 0.28, 0.56, c['f'], 'metal', du=s * (w / 2 - 0.14), liso=True)
        yy += h
    A.centro(y0, y - y0 - 0.6, 0.45, 0.8, c['luz'] or c['s'], 'glow' if c['luz'] else 'metal')
    A.ponta(y + 0.05, 0.95, 0.46, c['f'], 'metal')
    _fita(A, cima - 2.4, c)
    if n == 'lendaria':
        for s in (-1, 1): A.caixa(s * 1.5 - 0.35, cima + 0.2, -0.3, 0.7, 2.4, 0.6, c['g'], 'metal', gira=s * -38)
    return A


def xifos(o, g, e=1.0, plano='x', n='bronze'):
    """Xifos espartano: espada curta e larga, lâmina em folha."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-3.0, 1.2, 2.1, 1.7, c['g'], 'metal')
    if c['luz']: A.centro(-2.8, 0.8, 0.8, 1.9, c['luz'], 'glow')
    _cabo_enrolado(A, -1.9, 1.7, 1.2, c['c'], c['c2'])
    A.centro(1.6, 0.9, 4.4, 1.6, c['g'], 'metal')
    for s in (-1, 1): A.caixa(s * 2.3 - 0.45, 1.8, -0.7, 0.9, 1.3, 1.4, c['g'], 'metal', gira=s * -20)
    larg = [2.0, 1.8, 1.75, 1.9, 2.3, 2.6, 2.6, 2.2, 1.5]
    h = 1.02
    y = A.perfil(2.5, [(h, w) for w in larg], 0.6, c['m'], 'metal', liso=True)
    yy = 2.5
    for w in larg:
        for s in (-1, 1): A.centro(yy, h, 0.28, 0.66, c['f'], 'metal', du=s * (w / 2 - 0.14), liso=True)
        yy += h
    A.centro(2.5, 7.6, 0.5, 0.84, c['luz'] or c['s'], 'glow' if c['luz'] else 'metal')
    A.ponta(y + 0.02, 1.15, 0.55, c['f'], 'metal')
    return A


def escudo(o, centro, e=1.0, n='bronze', frente=-1, r=6.4):
    """Aspis: escudo redondo, borda grossa e o Λ de Esparta; por trás, a braçadeira."""
    c = COR[n]; cx, cy, cz = centro
    s = -1 if frente < 0 else 1
    def disco(rr, z0, esp, cor):
        k = int(round(rr * 2))
        for i in range(k):
            yy = -rr + i + 0.5
            w = 2 * math.sqrt(max(0.0, rr * rr - yy * yy))
            if w < 0.8: continue
            z = z0 if s > 0 else -z0 - esp
            o.add([cx - w * e / 2, cy + (yy - 0.5) * e, cz + z * e], [w * e, e, esp * e], cor, 'metal', liso=True)
    disco(r, 0.0, 0.7, c['borda'])
    disco(r - 1.0, 0.7, 0.35, c['face'])
    disco(r - 2.6, 1.05, 0.2, c['face'])
    # pregos na borda
    for k in range(12):
        a = math.radians(k * 30 + 15)
        x, y = math.cos(a) * (r - 0.5), math.sin(a) * (r - 0.5)
        z = 0.7 if s > 0 else -1.0
        o.add([cx + (x - 0.3) * e, cy + (y - 0.3) * e, cz + z * e], [0.6 * e, 0.6 * e, 0.3 * e], c['f'], 'metal', liso=True)
    # Λ
    z = 1.2 if s > 0 else -1.5
    est = 'glow' if n == 'lendaria' else 'flat'
    for lado in (-1, 1):
        px, py = lado * 1.55, -0.1
        o.add([cx + (px - 0.7) * e, cy + (py - 3.7) * e, cz + z * e], [1.4 * e, 7.0 * e, 0.3 * e], c['lam'], est,
              rotation=[0, 0, -lado * 24], pivot=[cx + px * e, cy + py * e, cz + (z + 0.15) * e], liso=True)
    # braçadeira e alça de mão (atrás)
    zb = -1.0 if s > 0 else 0.1
    for x in (-2.2, 1.4): o.add([cx + x * e, cy - 1.4 * e, cz + zb * e], [0.8 * e, 2.8 * e, 0.9 * e], c['c'], 'cloth')
    return o


def machado(o, g, e=1.0, plano='x', n='bronze', baixo=5, cima=13):
    """Machado de guerra bárbaro: lâmina larga com barba para um lado e um bico de ferro do outro."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-baixo, baixo + cima + 2.0, 1.2, 1.2, c['w'], 'wood')
    _cabo_enrolado(A, -2.4, 2.4, 1.5, c['c'], c['c2'])
    A.centro(-baixo - 0.6, 1.2, 1.7, 1.7, c['g'], 'metal')
    _anel(A, cima - 4.6, 1.6, 0.7, c['g'])
    A.centro(cima - 2.6, 4.6, 2.0, 1.8, c['g'], 'metal')
    m = cima - 0.3
    # lâmina: sobe um pouco e desce bastante (barba)
    for i, (sobe, desce) in enumerate(((1.4, 1.6), (1.6, 1.8), (2.1, 2.3), (2.7, 3.2), (3.4, 4.4), (4.0, 5.5))):
        A.centro(m - desce, sobe + desce, 1.05, 0.75 - i * 0.05, c['m'], 'metal', du=1.5 + i, liso=True)
    A.centro(m - 6.2, 10.6, 0.65, 0.8, c['f'], 'metal', du=7.2, liso=True)
    A.caixa(6.0, m + 3.6, -0.3, 1.4, 1.4, 0.6, c['f'], 'metal', gira=35)
    if c['luz']:   # runas acesas
        for k, (u, y) in enumerate(((3.2, m - 0.8), (4.3, m - 0.2), (5.4, m - 1.4), (5.0, m + 1.2))):
            A.centro(y, 1.0, 0.45, 0.85, c['luz'], 'glow', du=u)
    else:
        A.centro(m - 0.7, 0.5, 3.6, 0.82, c['s'], 'metal', du=3.6)
    # bico de trás
    for i, h in enumerate((2.0, 1.4, 0.8)): A.centro(m - h / 2, h, 1.2, 0.8, c['s'], 'metal', du=-1.6 - i * 1.1)
    _fita(A, cima - 6.0, c)
    return A


def clava(o, g, e=1.0, plano='x', n='bronze', baixo=4, cima=13):
    """Clava de madeira grossa, com cintas de metal e pregos."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-baixo - 0.6, 1.2, 1.9, 1.9, c['g'], 'metal')
    _cabo_enrolado(A, -baixo + 0.6, 2.2, 1.4, c['c'], c['c2'])
    y = 2.2
    for h, w in ((2.2, 1.8), (2.0, 2.3), (2.2, 2.9), (2.4, 3.4), (2.6, 3.7), (2.0, 3.3), (0.9, 2.4)):
        A.centro(y, h, w, w, c['w'], 'wood'); y += h
    for yy, w in ((6.6, 3.2), (11.0, 4.0)):
        A.centro(yy, 0.8, w, w, c['g'], 'metal')
    # pregos (4 lados e nas diagonais, desencontrados)
    for i, yy in enumerate((5.4, 8.3, 10.0, 12.9, 14.6)):
        w = (2.3, 3.0, 3.4, 3.7, 3.3)[i] / 2
        for s in (-1, 1):
            du = 0.0 if i % 2 else 0.6 * s
            A.caixa(s * (w + 0.45) - 0.55, yy, du - 0.3, 1.1, 0.6, 0.6, c['m'], 'metal')
            A.caixa(s * (w + 1.2) - 0.35, yy + 0.12, du - 0.17, 0.7, 0.35, 0.35, c['luz'] or c['f'], 'glow' if c['luz'] else 'metal')
            A.caixa(du - 0.3, yy, s * (w + 0.45) - 0.55, 0.6, 0.6, 1.1, c['m'], 'metal')
            A.caixa(du - 0.17, yy + 0.12, s * (w + 1.2) - 0.35, 0.35, 0.35, 0.7, c['luz'] or c['f'], 'glow' if c['luz'] else 'metal')
    A.centro(y, 0.9, 0.7, 0.7, c['m'], 'metal'); A.centro(y + 0.9, 0.7, 0.35, 0.35, c['f'], 'metal')
    return A


def falx(o, g, e=1.0, plano='x', n='bronze'):
    """Falx: espada longa de cabo comprido, a lâmina se curva para a frente e corta por dentro."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-4.6, 1.1, 1.8, 1.8, c['g'], 'metal')
    _cabo_enrolado(A, -3.6, 3.2, 1.25, c['c'], c['c2'])
    A.centro(3.2, 0.9, 2.6, 1.7, c['g'], 'metal')
    # a lâmina: reta no começo e curva no fim (pedaços girados, cada um começa onde o outro acaba)
    u, y, ang = 0.0, 3.9, 0.0
    larg = [1.7, 1.7, 1.75, 1.8, 1.9, 1.9, 1.8, 1.6, 1.3, 0.9]
    passo = [0, 0, 3, 6, 9, 12, 13, 14, 14, 12]
    for i, w in enumerate(larg):
        ang += passo[i]
        a = math.radians(ang); h = 1.75
        cu, cy = u + math.sin(a) * h / 2, y + math.cos(a) * h / 2
        def peca(off, ww, st, cor, est='metal', hh=h + 0.35):
            pu, py = cu + math.cos(a) * off, cy - math.sin(a) * off
            A.caixa(pu - ww / 2, py - hh / 2, -st / 2, ww, hh, st, cor, est, gira=ang, piv=(pu, py, 0), liso=True)
        peca(0, w, 0.55, c['m'])
        peca(w / 2 - 0.16, 0.34, 0.62, c['f'])            # o fio fica por dentro da curva
        peca(-w / 2 + 0.25, 0.4, 0.8, c['luz'] if c['luz'] and i % 2 else c['s'], 'glow' if c['luz'] and i % 2 else 'metal')
        u += math.sin(a) * h; y += math.cos(a) * h
    # ponta afiada
    a = math.radians(ang + 10); pu, py = u + math.sin(a) * 0.6, y + math.cos(a) * 0.6
    A.caixa(pu - 0.3, py - 0.9, -0.22, 0.6, 1.8, 0.44, c['f'], 'metal', gira=ang + 10, piv=(pu, py, 0), liso=True)
    _fita(A, -3.2, c, du=-0.6)
    return A


def tridente(o, g, e=1.0, plano='x', n='bronze', baixo=11, cima=15):
    """Fuscina: tridente do reciário, três dentes retos com farpas."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-baixo, baixo + cima, 1.0, 1.0, c['w'], 'wood')
    _cabo_enrolado(A, -2.4, 2.4, 1.3, c['c'], c['c2'])
    A.perfil(-baixo, [(1.0, 1.5), (1.0, 1.0), (0.8, 0.5)], 1.0, c['s'], 'metal', sobe=False)
    for y in (-2.9, 2.4): _anel(A, y, 1.5, 0.6, c['g'])
    A.centro(cima - 1.6, 2.2, 1.6, 1.6, c['g'], 'metal')
    # base em U
    A.centro(cima + 0.4, 1.0, 5.2, 1.0, c['m'], 'metal')
    for s in (-1, 1): A.caixa(s * 2.7 - 0.5, cima + 0.7, -0.5, 1.0, 1.4, 1.0, c['m'], 'metal', gira=s * -25)
    for du, alto in ((-3.0, 6.4), (0, 8.2), (3.0, 6.4)):
        y0 = cima + 1.3
        A.centro(y0, alto, 0.75, 0.75, c['m'], 'metal', du=du)
        if c['luz']: A.centro(y0 + 0.6, alto - 1.6, 0.3, 0.9, c['luz'], 'glow', du=du)
        A.ponta(y0 + alto + 0.1, 1.15, 0.6, c['f'], 'metal', du=du)
        for s in (-1, 1):
            if du * s < 0: continue
            A.caixa(du + s * 0.6 - 0.3, y0 + alto - 1.6, -0.25, 0.6, 1.3, 0.5, c['f'], 'metal', gira=s * -35)
    _fita(A, cima - 3.2, c)
    return A


CORDA = {'bronze': '#c2a878', 'ferro': '#a8957a', 'campea': '#e6d6b0', 'lendaria': '#f4d676'}


def rede(o, g, e=1.0, plano='x', n='bronze'):
    """Rede dobrada na mão: a corda segura em cima, a malha abre em leque para baixo com pesos nas pontas."""
    c = COR[n]; A = Arma(o, g, e, plano); k = CORDA[n]
    A.centro(-0.8, 1.6, 1.8, 1.8, k, 'cloth')               # nó na mão
    A.centro(0.8, 1.6, 0.8, 0.8, k, 'cloth')
    n_c = 7; alt = 13
    for lado, dt in ((0, -0.5), (1, 0.6)):
        for i in range(n_c):                                # cordas que descem abrindo
            f = (i - (n_c - 1) / 2) / ((n_c - 1) / 2)
            ang = f * 24 + (4 if lado else 0)
            A.caixa(-0.2, -alt - 0.6, dt - 0.2, 0.4, alt, 0.4, k, 'cloth', gira=-ang, piv=(0, -0.6, dt))
        for j in range(1, 6):                               # cordas de atravessar, em arco
            r = j * alt / 5.2
            for i in range(n_c - 1):
                f = (i + 0.5 - (n_c - 1) / 2) / ((n_c - 1) / 2)
                ang = math.radians(f * 24 + (4 if lado else 0)); comp = r * math.radians(8) + 0.35
                pu, py = -math.sin(-ang) * r, -0.6 - math.cos(ang) * r
                A.caixa(pu - comp / 2, py - 0.18, dt - 0.18, comp, 0.36, 0.36, k, 'cloth', gira=-math.degrees(ang), piv=(pu, py, dt))
        for i in range(0, n_c, 1):
            f = (i - (n_c - 1) / 2) / ((n_c - 1) / 2); ang = math.radians(f * 24 + (4 if lado else 0))
            pu, py = math.sin(ang) * alt, -0.6 - math.cos(ang) * alt
            A.caixa(pu - 0.55, py - 0.9, dt - 0.55, 1.1, 1.1, 1.1, c['luz'] or c['m'], 'glow' if c['luz'] else 'metal')
    return A


def _dardo(A, c, u, t, gira, y0=-5.0, comp=11.0, pena='#e8e2d4'):
    piv = (0, 0, 0)
    A.caixa(u - 0.3, y0, t - 0.3, 0.6, comp, 0.6, c['w'], 'wood', gira=gira, piv=piv)
    for h, w, dy in ((0.8, 1.0, 0), (1.1, 1.5, 0.8), (1.0, 1.0, 1.9), (0.8, 0.5, 2.9)):
        A.caixa(u - w / 2, y0 + comp + dy, t - 0.25, w, h, 0.5, c['f'] if dy > 1.5 else c['m'], 'metal', gira=gira, piv=piv, liso=True)
    A.caixa(u - 0.45, y0 + comp - 1.4, t - 0.45, 0.9, 1.6, 0.9, c['g'], 'metal', gira=gira, piv=piv)   # peso de chumbo (plumbata)
    A.caixa(u - 1.0, y0 + 0.2, t - 0.1, 2.0, 2.6, 0.2, pena, 'feather', gira=gira, piv=piv)
    A.caixa(u - 0.1, y0 + 0.2, t - 1.0, 0.2, 2.6, 2.0, pena, 'feather', gira=gira, piv=piv)


PENA = {'bronze': '#e8e2d4', 'ferro': '#5d626b', 'campea': '#b3211d', 'lendaria': '#7a3ae0'}


def dardos(o, g, e=1.0, plano='x', n='bronze'):
    """Três dardos com peso (plumbatas) abertos em leque na mão."""
    c = COR[n]; A = Arma(o, g, e, plano)
    for gira, t, y0 in ((-16, -0.6, -4.6), (0, 0.0, -4.0), (16, 0.6, -4.6)):
        _dardo(A, c, 0, t, gira, y0=y0, pena=PENA[n])
    return A


def dardo_voando(o, g, e=1.0, plano='x', n='bronze'):
    A = Arma(o, g, e, plano); _dardo(A, COR[n], 0, 0, 0, y0=-7, pena=PENA[n]); return A


def machadinha(o, g, e=1.0, plano='x', n='bronze', baixo=3.6, cima=7):
    """Machadinha de arremesso (francisca): cabo curto e curvo, lâmina virada para cima."""
    c = COR[n]; A = Arma(o, g, e, plano)
    A.centro(-baixo, baixo + cima + 1.0, 1.0, 1.0, c['w'], 'wood')
    _cabo_enrolado(A, -2.4, 1.4, 1.25, c['c'], c['c2'])
    A.centro(-baixo - 0.5, 0.9, 1.4, 1.4, c['g'], 'metal')
    A.centro(cima - 1.4, 2.8, 1.7, 1.5, c['g'], 'metal')
    for i, (b, h) in enumerate(((-0.9, 2.0), (-0.7, 2.3), (-0.6, 2.9), (-0.7, 3.7))):
        A.caixa(0.7 + i * 0.95, cima + b, -0.3, 1.0, h, 0.6 - i * 0.04, c['m'], 'metal', liso=True)
    A.caixa(4.4, cima - 1.0, -0.35, 0.55, 4.8, 0.7, c['f'], 'metal', liso=True)
    if c['luz']: A.centro(cima - 0.1, 0.9, 1.6, 0.85, c['luz'], 'glow', du=2.6)
    A.centro(cima - 0.7, 1.3, 1.0, 1.0, c['s'], 'metal', du=-1.2)
    return A


FAZ = {'lanca': lanca, 'xifos': xifos, 'machado': machado, 'clava': clava, 'falx': falx, 'tridente': tridente, 'rede': rede,
       'dardos': dardos, 'machadinha': machadinha}


def solta(arma, n):
    """modelo da arma sozinha (para o ícone, a galeria e as armas que voam)"""
    m = Model(f'geometry.olimpo.arena_{arma}_{n}', 64); o = m.bone('arma', [0, 0, 0])
    if arma == 'escudo': escudo(o, [0, 6, 0], 1.0, n)
    elif arma == 'dardo': dardo_voando(o, [0, 0, 0], n=n)
    elif arma == 'rede_aberta': rede_aberta(o, n)
    else: FAZ[arma](o, [0, 0, 0], n=n)
    return m


def _corda(o, p0, p1, cor, esp=0.44):
    """pedaço reto de corda de um ponto até o outro (comprido em z: inclina em x e depois gira em y)"""
    dx, dy, dz = (p1[i] - p0[i] for i in range(3))
    m = [(p0[i] + p1[i]) / 2 for i in range(3)]; comp = math.dist(p0, p1) + 0.3
    inc = math.degrees(math.atan2(dy, math.hypot(dx, dz))); g = math.degrees(math.atan2(dz, dx))
    o.add([m[0] - esp / 2, m[1] - esp / 2, m[2] - comp / 2], [esp, esp, comp], cor, 'cloth', rotation=[inc, 90 - g, 0], pivot=m)


def rede_aberta(o, n='bronze'):
    """a rede aberta em cima do monstro: malha em losangos que cai do alto, pesos na borda"""
    c = COR[n]; k = CORDA[n]; N = 10
    perfil = [(3.4, 27.0), (6.6, 24.4), (7.8, 19.8), (8.2, 14.8), (8.6, 9.8), (9.8, 5.0), (12.0, 0.8)]   # (raio, altura)
    def no(q, a):
        r, y = perfil[q]; g = math.radians((a + (q % 2) * 0.5) * 360 / N); return (math.cos(g) * r, y, math.sin(g) * r)
    topo = (0, 28.0, 0)
    for a in range(N):
        if a % 2 == 0: _corda(o, topo, no(0, a), k)
        for q in range(len(perfil) - 1):
            _corda(o, no(q, a), no(q + 1, a), k)
            _corda(o, no(q, a), no(q + 1, a + (1 if q % 2 else -1)), k)
        _corda(o, no(6, a), no(6, a + 1), k, 0.55)
        x, _, z = no(6, a)
        o.add([x - 0.75, 0, z - 0.75], [1.5, 1.5, 1.5], c['luz'] or c['m'], 'glow' if c['luz'] else 'metal')


# ------------------------------------------------------------------ Sandálias Aladas (nos pés)
SAND = dict(sola='#6a4526', tira='#a8743a', ouro='#e2b43c', ouro2='#9a7420', pena='#f6f4ec', pena2='#cfd6dc', pedra='#8a7cff')


def _sandalia(m, lado):
    """sandália de couro e ouro numa perna; lado -1 = direita, 1 = esquerda. A asa fica num osso só dela (bate no voo)."""
    P = SAND; osso = 'rightLeg' if lado < 0 else 'leftLeg'; cx = -1.9 if lado < 0 else 1.9
    b = m.bone(osso, [cx, 12, 0])
    X = lambda x0, w: cx + (x0 if lado > 0 else -(x0 + w))        # espelha para a perna direita
    b.add([cx - 2.35, -0.05, -3.1], [4.7, 0.8, 5.5], P['sola'], 'cloth')                          # sola
    b.add([cx - 2.3, 0.75, -2.9], [4.6, 0.35, 0.9], P['ouro'], 'metal', liso=True)                  # tira dos dedos
    b.add([cx - 0.35, 0.75, -2.7], [0.7, 1.9, 0.7], P['tira'], 'cloth')                             # tira do meio
    for y in (2.4, 4.7, 7.0): b.add([cx - 2.3, y, -2.3], [4.6, 0.7, 4.6], P['tira'], 'cloth')       # voltas na canela
    for y, g in ((3.1, 34), (3.1, -34), (5.4, 34), (5.4, -34)):                                     # amarração cruzada
        b.add([cx - 0.3, y - 0.3, -2.42], [0.6, 2.4, 0.3], P['tira'], 'cloth', rotation=[0, 0, g], pivot=[cx, y + 0.9, -2.3])
    b.add([cx - 1.0, 7.5, -2.75], [2.0, 1.6, 0.6], P['ouro'], 'metal')                              # placa de ouro com a pedra
    b.add([cx - 0.45, 7.9, -2.95], [0.9, 0.9, 0.35], P['pedra'], 'glow')
    b.add([cx - 2.4, 0.7, 1.2], [4.8, 2.6, 1.3], P['ouro'], 'metal')                                # calcanhar de ouro
    # asa: osso no tornozelo, do lado de fora, apontando para trás e para cima
    px = cx + lado * 2.5
    a = m.bone('asa_e' if lado > 0 else 'asa_d', [px, 3.4, 1.4], osso, [0, lado * 28, 0])
    a.add([X(2.35, 0.7), 2.4, 0.6], [0.7, 2.0, 1.8], P['ouro'], 'metal')
    for i, (y, comp, alto, inc, cor) in enumerate(((2.3, 5.6, 1.5, 6, 'pena2'), (3.1, 7.4, 1.6, 18, 'pena'), (3.9, 8.6, 1.6, 30, 'pena'),
                                                    (4.4, 8.4, 1.6, 43, 'pena'), (4.6, 6.8, 1.5, 57, 'pena2'))):
        a.add([X(2.5 + 0.1 * (i % 2), 0.35), y - alto / 2, 1.2], [0.35, alto, comp], P[cor], 'flat', rotation=[inc, 0, 0], pivot=[px, y, 1.2])
    for i, inc in enumerate((20, 38, 56)):                                                          # penas curtas por cima
        a.add([X(2.8, 0.3), 3.2 + i * 0.5, 1.1], [0.3, 1.2, 3.0], P['pena'], 'flat', rotation=[inc, 0, 0], pivot=[px, 3.8 + i * 0.5, 1.1])


def sandalias():
    m = Model('geometry.olimpo.sandalias_aladas', 64)
    _sandalia(m, -1); _sandalia(m, 1)
    return m


# ------------------------------------------------------------------ ícones 16x16 (desenhados aqui, letra por letra)
MASC = {
    'machado': """
............ff..
..........mmmf..
....s.ggmmmmmf..
...ssmggLmmmmf..
....s.ggmLmmmf..
......ww.mmmmf..
......ww...mmf..
......ww....ff..
......xx........
......wwx.......
......cc........
......cc........
......cc........
......gg........""",
    'clava': """
..........f.....
.........wwww.f.
........wwwwww..
......f.wwLwww..
.......wwwwwww..
.......gwwwLwwf.
......wwgwwww...
......wwwgww....
.....wwLwwgf....
.....wwwww......
....cwwwf.......
...cc...........
..cc............
.gg.............""",
    'falx': """
...........sss..
.........ssmmmmf
........smmfff..
.......sLmf.....
......smmf......
......sLf.......
.....smmf.......
.....smf........
.....sLf........
....ggggg.......
.....cc.........
.....cc.........
.....cc.........
.....ggx........""",
    'rede': """
.......kk.......
.......kk.......
......k.k.......
......kkkk......
.....k.k.k......
.....kkkkkk.....
....k..k..k.....
....k..k..k.....
...kkkkkkkkkk...
...k..k..k..k...
..k...k..k...k..
..kkkkkkkkkkkk..
..L..L..L..L.L..""",
    'machadinha': """
................
.........ff.....
.......mmmf.....
....sggmmmf.....
....sggLmmf.....
.....wwmmmf.....
.....ww..ff.....
.....ww.........
.....wx.........
.....cc.........
.....cc.........
.....cc.........
.....gg.........""",
}
SANDALIA_ICONE = """
................
.WW.............
WWWW..oo........
.WWWWpoo........
WWWWp.tt........
.WWWppoo........
..WWp.tt........
...pp.oto.......
.....ot.oo......
.....oo..ooo....
.....tttttttoo..
.....oooooooooo.
.....ssssssssss."""


def _pinta(cel, contorno='#17120e'):
    from arte_submundo import _contorno
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); _contorno(im.load(), cel, contorno); return im


def _de_masc(txt, cores, dy=1):
    return {(x, y + dy): cores[ch] for y, l in enumerate(txt.strip('\n').split('\n')) for x, ch in enumerate(l) if ch != '.'}


def icone(arma, n):
    c = COR[n]
    cores = {'m': c['m'], 'f': c['f'], 's': c['s'], 'g': c['g'], 'c': c['c'], 'w': c['w'], 'x': c['x'] or c['w'], 'k': CORDA[n],
             'L': c['luz'] or c['f']}
    cel = {}
    def diag(x0, y0, k, cor):
        for i in range(k): cel[(x0 + i, y0 - i)] = cor[i % len(cor)] if isinstance(cor, list) else cor
    if arma in MASC:
        if arma == 'rede': cores['L'] = c['luz'] or c['m']
        return _pinta(_de_masc(MASC[arma], cores))
    if arma == 'lanca':
        diag(1, 14, 9, c['w']); cel[(1, 14)] = c['s']; diag(4, 11, 3, c['c'])
        for x, y in ((10, 5), (11, 4), (12, 3), (13, 2)): cel[(x, y)] = c['m']
        for x, y in ((10, 4), (11, 3), (12, 2)): cel[(x, y)] = c['f']
        for x, y in ((11, 5), (12, 4)): cel[(x, y)] = c['s']
        cel[(14, 1)] = c['f']; cel[(9, 6)] = c['g']
        if c['x']: cel[(9, 7)] = cel[(9, 8)] = cel[(8, 8)] = c['x']
        if c['luz']: cel[(11, 4)] = cel[(12, 3)] = '#ffffff'
    elif arma == 'xifos':
        for i in range(7):
            x, y = 6 + i, 9 - i
            cel[(x, y)] = (c['luz'] or c['s']) if i < 6 else c['m']; cel[(x, y - 1)] = c['f']; cel[(x + 1, y)] = c['m']
            if 1 <= i <= 5: cel[(x + 1, y + 1)] = c['s'] if i == 1 else c['m']; cel[(x - 1, y - 1)] = c['f']
        cel[(13, 2)] = c['f']
        for x, y in ((3, 8), (4, 9), (5, 10), (6, 11), (7, 12)): cel[(x, y)] = c['g']
        for x, y in ((4, 11), (3, 12)): cel[(x, y)] = c['c']
        cel[(2, 13)] = c['g']; cel[(1, 14)] = c['luz'] or c['g']
    elif arma == 'escudo':
        for y in range(16):
            for x in range(16):
                d = math.hypot(x - 7.5, y - 7.5)
                if d <= 6.6: cel[(x, y)] = c['borda'] if d > 5.2 else c['face']
        for x, y in ((7, 4), (8, 4), (7, 5), (8, 5), (6, 6), (9, 6), (6, 7), (9, 7), (5, 8), (10, 8), (5, 9), (10, 9), (4, 10), (11, 10)): cel[(x, y)] = c['lam']
        for x, y in ((7, 1), (13, 7), (2, 5), (4, 13), (11, 13)): cel[(x, y)] = c['f']
    elif arma == 'tridente':
        diag(1, 14, 8, c['w']); cel[(1, 14)] = c['s']; diag(3, 12, 3, c['c'])
        for x, y in ((6, 6), (7, 7), (8, 8), (9, 9), (7, 6), (9, 8)): cel[(x, y)] = c['g']
        diag(9, 6, 5, c['luz'] or c['m']); cel[(14, 1)] = c['f']; cel[(13, 1)] = cel[(14, 2)] = c['f']
        diag(6, 5, 4, c['m']); cel[(9, 1)] = cel[(10, 1)] = cel[(10, 2)] = c['f']
        diag(10, 9, 4, c['m']); cel[(14, 5)] = cel[(14, 6)] = cel[(13, 5)] = c['f']
        if c['x']: cel[(6, 9)] = c['x']; cel[(7, 9)] = c['x']
    elif arma == 'dardos':
        for x0, y0 in ((1, 9), (3, 12), (6, 14)):
            cor = [PENA[n], PENA[n], c['w'], c['w'], c['w'], c['g'], c['m'], c['f']]
            for i, k in enumerate(cor): cel[(x0 + i, y0 - i)] = k
            cel[(x0 + 1, y0)] = PENA[n]; cel[(x0, y0 - 1)] = PENA[n]
            cel[(x0 + 6, y0 - 5)] = c['m']
    return _pinta(cel)


def icone_sandalias():
    P = SAND
    return _pinta(_de_masc(SANDALIA_ICONE, {'W': P['pena'], 'p': P['pena2'], 'o': P['ouro'], 't': P['tira'], 's': P['sola']}))


# ------------------------------------------------------------------ na mão do jogador (attachables)
import attach_armas as AA
MAO = {   # arma -> (pose, desenho no punho)
    'lanca': ('haste', lambda o, n: lanca(o, AA.PEGA, 0.85, 'z', n, baixo=11, cima=22)),
    'xifos': ('espada', lambda o, n: xifos(o, AA.PEGA, 1.0, 'x', n)),
    'escudo': ('escudo', lambda o, n: escudo(o, [1, 28, -0.95], 1.25, n)),
    'machado': ('corte', lambda o, n: machado(o, AA.PEGA, 0.85, 'z', n)),
    'clava': ('pesada', lambda o, n: clava(o, AA.PEGA, 0.85, 'z', n)),
    'falx': ('corte', lambda o, n: falx(o, AA.PEGA, 0.95, 'z', n)),
    'tridente': ('haste', lambda o, n: tridente(o, AA.PEGA, 0.85, 'z', n, baixo=9, cima=14)),
    'rede': ('rede', lambda o, n: rede(o, AA.PEGA, 0.85, 'z', n)),
    'dardos': ('espada', lambda o, n: dardos(o, AA.PEGA, 0.95, 'x', n)),
    'machadinha': ('corte', lambda o, n: machadinha(o, AA.PEGA, 0.95, 'z', n)),
}
POSES = {   # corte: o fio virado para a frente (gira meia volta no próprio cabo e inclina 45 graus)
    'corte': {'terceira': {'rotation': [-45, 180, 0]}, 'primeira': {'rotation': [95, 12, 15]}},
    'rede': {'terceira': {'rotation': [0, 0, 0]}, 'primeira': {'rotation': [0, 45, 180], 'position': [0, -5, -4]}}}


def item_id(arma, n): return f'arena_{arma}_{n}'


def modelo(arma, n):
    pose, f = MAO[arma]
    m = Model('geometry.olimpo.mao_' + item_id(arma, n), 64)
    o = m.bone('arma', list(AA.PIVO.get(pose, AA.PEGA)))
    if arma == 'escudo': o = m.bone('disco', [1, 28, -0.95], 'arma')   # o disco gira sozinho (Λ sempre em pé)
    f(o, n)
    geo, img = m.build()
    geo['format_version'] = '1.16.0'
    geo['minecraft:geometry'][0]['bones'][0]['binding'] = AA.BIND
    return geo, img


# ------------------------------------------------------------------ números que o script e o desenho usam juntos
# descanso (s) depois do golpe especial de cada arma; a categoria da recarga é olimpo_arena_<arma>.
DESCANSO = {'lanca': 6, 'xifos': 5, 'escudo': 7, 'machado': 7, 'clava': 8, 'falx': 6, 'tridente': 6, 'rede': 10, 'dardos': 3, 'machadinha': 4}
# estas saem da mão: enquanto estão fora, o script segura a recarga ACIMA do descanso (e o desenho some da mão)
SAI_DA_MAO = ('lanca', 'rede', 'dardos', 'machadinha')
def categoria(arma): return 'olimpo_arena_' + arma
def _recarga(arma): return f"q.cooldown_time_remaining('{categoria(arma)}')"


def animacoes():
    an = {f'animation.olimpo.mao.{p}.{v}': {'loop': True, 'bones': {'arma': ch}} for p, P in POSES.items() for v, ch in P.items()}
    for a in SAI_DA_MAO:
        an[f'animation.olimpo.mao.arena_{a}.some'] = {'loop': True, 'bones': {'arma': {'scale': f'{_recarga(a)} > {DESCANSO[a] + 0.1:g} ? 0 : 1'}}}
    # com o braço abaixado o escudo do jogo fica deitado; o nosso é redondo, então o disco gira para o Λ ficar em pé
    # (agachado = defesa, com o braço levantado: aí ele já está em pé)
    an['animation.olimpo.mao.escudo_arena.em_pe'] = {'loop': True, 'bones': {'disco': {'rotation': [
        0, 0, f"(q.is_sneaking || {_recarga('escudo')} > {DESCANSO['escudo'] - 0.6:g}) ? 0 : (c.item_slot == 'main_hand' ? -90 : 90)"]}}}
    return {'format_version': '1.10.0', 'animations': an}


def attachable(arma, n):
    pose, i = MAO[arma][0], item_id(arma, n)
    anims = {'primeira': f'animation.olimpo.mao.{pose}.primeira', 'terceira': f'animation.olimpo.mao.{pose}.terceira'}
    animate = [{'primeira': 'c.is_first_person'}, {'terceira': '!c.is_first_person'}]
    if arma == 'escudo':
        anims['em_pe'] = 'animation.olimpo.mao.escudo_arena.em_pe'; animate.append({'em_pe': '!c.is_first_person'})
    if arma in SAI_DA_MAO:
        anims['some'] = f'animation.olimpo.mao.arena_{arma}.some'; animate.append('some')
    return {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
        'identifier': f'olimpo:{i}',
        'materials': {'default': 'entity_alphatest', 'enchanted': 'entity_alphatest_glint'},
        'textures': {'default': f'textures/attachables/olimpo_{i}', 'enchanted': 'textures/misc/enchanted_item_glint'},
        'geometry': {'default': f'geometry.olimpo.mao_{i}'},
        'animations': anims, 'scripts': {'animate': animate},
        'render_controllers': ['controller.render.item_default']}}}


# ================================================================== comportamento (BP)
BASE = {'lanca': 7, 'xifos': 6, 'escudo': 4, 'machado': 7, 'clava': 7, 'falx': 7, 'tridente': 7, 'rede': 2, 'dardos': 4, 'machadinha': 6}
SOMA = {'bronze': 0, 'ferro': 2, 'campea': 4, 'lendaria': 6}
DURA = {'bronze': 400, 'ferro': 700, 'campea': 1200, 'lendaria': 2000}
CONSERTA = {'bronze': 'olimpo:bronze', 'ferro': 'minecraft:iron_ingot', 'campea': 'minecraft:gold_ingot', 'lendaria': 'olimpo:adamante'}
RARIDADE = {'bronze': None, 'ferro': 'uncommon', 'campea': 'rare', 'lendaria': 'epic'}
COR_NOME = {'bronze': '§6', 'ferro': '§7', 'campea': '§c', 'lendaria': '§e'}
MACHO = ('escudo', 'machado', 'tridente', 'dardos')   # "Escudo ... Campeão", "Lança ... Campeã"
PESADAS = ('machado', 'clava')


def nome_item(arma, n):
    fim = NOME_NIVEL[n]
    if arma in MACHO: fim = {'campea': 'Campeão', 'lendaria': 'Lendário da Arena'}.get(n, fim)
    if arma == 'dardos': fim = {'campea': 'Campeões', 'lendaria': 'Lendários da Arena'}.get(n, fim)
    return f'{COR_NOME[n]}{NOME[arma]} {fim}'


def itens():
    from build_bp import weapon, armor
    I = {}
    for a in ARMAS:
        for n in NIVEIS:
            it = weapon(item_id(a, n), nome_item(a, n), BASE[a] + SOMA[n], DURA[n], CONSERTA[n], 'axe' if a in ('machado', 'machadinha') else 'sword',
                        'olimpo:arma_arena', RARIDADE[n])
            c = it['minecraft:item']['components']
            c['minecraft:cooldown'] = {'category': categoria(a), 'duration': DESCANSO[a]}
            c['minecraft:tags'] = {'tags': ['olimpo:arma_arena'] + (['olimpo:pesada'] if a in PESADAS else [])}
            if n == 'lendaria': c['minecraft:glint'] = True
            if a == 'escudo': c['minecraft:allow_off_hand'] = True
            I[item_id(a, n)] = it
    s = armor('sandalias_aladas', '§fSandálias Aladas', 'slot.armor.feet', 1, 450, 'minecraft:gold_ingot', 'armor_feet')   # protege como a bota de ouro
    s['minecraft:item']['components']['minecraft:rarity'] = 'rare'
    I['sandalias_aladas'] = s
    return I


# o que voa (o script move, vira, inclina e apaga; o timer garante que some se o mundo fechar no meio)
VOA = ('lanca', 'dardo', 'machadinha', 'rede')
NOMES = {'arena_lanca_voa': 'Lança Espartana', 'arena_dardo_voa': 'Dardo', 'arena_machadinha_voa': 'Machadinha', 'arena_rede_voa': 'Rede de Gladiador'}


def entidades():
    from build_bp_mar import efeito
    E = {}
    for k in VOA:
        props = {'olimpo:nivel': {'type': 'int', 'range': [0, 3], 'default': 0, 'client_sync': True},
                 'olimpo:incl': {'type': 'float', 'range': [-180.0, 180.0], 'default': 0.0, 'client_sync': True},
                 'olimpo:tremor': {'type': 'float', 'range': [0.0, 20.0], 'default': 0.0, 'client_sync': True}}
        if k == 'rede': props['olimpo:tam'] = {'type': 'float', 'range': [0.1, 4.0], 'default': 1.0, 'client_sync': True}
        E[f'arena_{k}_voa'] = efeito(f'arena_{k}_voa', 14, props=props)
    return E


def receitas():
    from build_bp import shaped
    return {'sandalias_aladas': shaped('sandalias_aladas', ['POP', 'OAO', 'POP'],
                                       {'P': 'minecraft:feather', 'O': 'minecraft:gold_ingot', 'A': 'olimpo:adamante'}, 'olimpo:sandalias_aladas')}


def build_bp(bp, write):
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in receitas().items(): write(f'{bp}/recipes/{k}.json', v)


# ================================================================== visual (RP)
def voando(k, n):
    """a arma no ar: o mesmo 3D da mão, deitado com a ponta para a frente (-z), girando pelo meio"""
    m = Model(f'geometry.olimpo.arena_{k}_voa_{n}', 64)
    m.bone('root', [0, 0, 0])
    if k == 'rede':
        rede_aberta(m.bone('giro', [0, 14, 0], 'root'), n)   # a boca (embaixo) vira para a frente no voo e cai por cima do monstro
        return m
    m.bone('giro', [0, 8, 0], 'root')
    if k == 'machadinha':
        r = m.bone('roda', [0, 8, 0], 'giro')
        machadinha(m.bone('arma3d', [0, 8, 0], 'roda', rotation=[0, 180, 0]), [0, 5, 0], 0.95, 'z', n)   # o fio para a frente
    elif k == 'dardo': dardo_voando(m.bone('arma3d', [0, 8, 0], 'giro', rotation=[90, 0, 0]), [0, 8, 0], 1.0, 'x', n)
    else: lanca(m.bone('arma3d', [0, 8, 0], 'giro', rotation=[90, 0, 0]), [0, 8, 0], 0.85, 'z', n, baixo=15, cima=18)
    return m


def _anim_voo(k):
    q = "query.property('olimpo:%s')"
    ossos = {'giro': {'rotation': [f"{q % 'incl'} + math.sin(query.life_time * 4000) * {q % 'tremor'}", 0, 0]}}
    if k == 'machadinha': ossos['roda'] = {'rotation': ['query.life_time * 1260', 0, 0]}   # 3,5 voltas por segundo, a cabeça passando por cima
    if k == 'dardo': ossos['arma3d'] = {'rotation': [0, 'query.life_time * 900', 0]}   # gira no próprio eixo, como flecha
    if k == 'rede':
        ossos['giro']['rotation'][2] = f"math.sin(query.life_time * 2600) * {q % 'tremor'} * 0.6"   # o monstro se debate
        ossos['root'] = {'scale': q % 'tam'}
    return {'loop': True, 'bones': ossos}


# as asas batem mais no ar (e bem devagar paradas no chão); no voo elas abrem
ASA = {'pre': ['v.ar = math.lerp(v.ar ?? 0, q.is_on_ground ? 0 : 1, 0.15);'],
       'e': ['-v.ar * 22 + math.sin(q.life_time * (v.ar > 0.5 ? 1100 : 160)) * (3 + 22 * v.ar)', '6 + v.ar * 34 + math.sin(q.life_time * (v.ar > 0.5 ? 1100 : 160) + 60) * (4 + 16 * v.ar)']}


def anim_sandalias():
    x, y = ASA['e']
    return {'format_version': '1.10.0', 'animations': {'animation.olimpo.sandalias.asas': {'loop': True, 'bones': {
        'asa_e': {'rotation': [x, y, 0]}, 'asa_d': {'rotation': [x, f'-({y})', 0]}}}}}


def build_rp(rp, write):
    import os
    for d in ('attachables', 'entity', 'models/armor'): os.makedirs(f'{rp}/textures/{d}', exist_ok=True)
    for a in ARMAS:
        for n in NIVEIS:
            geo, img = modelo(a, n); i = item_id(a, n)
            write(f'{rp}/models/entity/olimpo_mao_{i}.geo.json', geo)
            img.save(f'{rp}/textures/attachables/olimpo_{i}.png')
            write(f'{rp}/attachables/olimpo_mao_{i}.json', attachable(a, n))
    write(f'{rp}/animations/olimpo_armas_arena.animation.json', animacoes())
    # voando
    for k in VOA:
        eid = f'arena_{k}_voa'
        for n in NIVEIS:
            geo, img = voando(k, n).build()
            write(f'{rp}/models/entity/olimpo_{eid}_{n}.geo.json', geo)
            img.save(f'{rp}/textures/entity/olimpo_{eid}_{n}.png')
        write(f'{rp}/animations/olimpo_{eid}.animation.json', {'format_version': '1.8.0', 'animations': {f'animation.olimpo.{eid}.voo': _anim_voo(k)}})
        write(f'{rp}/entity/olimpo_{eid}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {
            'identifier': f'olimpo:{eid}', 'materials': {'default': 'entity_alphatest'},
            'textures': {n: f'textures/entity/olimpo_{eid}_{n}' for n in NIVEIS},
            'geometry': {n: f'geometry.olimpo.{eid}_{n}' for n in NIVEIS},
            'animations': {'voo': f'animation.olimpo.{eid}.voo'}, 'scripts': {'animate': ['voo']},
            'render_controllers': ['controller.render.olimpo.arena_voa']}}})
    write(f'{rp}/render_controllers/olimpo_arena_voa.render_controllers.json', {'format_version': '1.10.0', 'render_controllers': {
        'controller.render.olimpo.arena_voa': {
            'arrays': {'textures': {'Array.t': [f'Texture.{n}' for n in NIVEIS]}, 'geometries': {'Array.g': [f'Geometry.{n}' for n in NIVEIS]}},
            'geometry': "Array.g[query.property('olimpo:nivel')]", 'materials': [{'*': 'Material.default'}],
            'textures': ["Array.t[query.property('olimpo:nivel')]"]}}})
    # sandálias vestidas
    geo, img = sandalias().build()
    write(f'{rp}/models/entity/olimpo_sandalias_aladas.geo.json', geo)
    img.save(f'{rp}/textures/models/armor/olimpo_sandalias_aladas.png')
    write(f'{rp}/animations/olimpo_sandalias.animation.json', anim_sandalias())
    write(f'{rp}/attachables/sandalias_aladas.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
        'identifier': 'olimpo:sandalias_aladas', 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'},
        'textures': {'default': 'textures/models/armor/olimpo_sandalias_aladas', 'enchanted': 'textures/misc/enchanted_item_glint'},
        'geometry': {'default': 'geometry.olimpo.sandalias_aladas'},
        'animations': {'asas': 'animation.olimpo.sandalias.asas'},
        'scripts': {'parent_setup': 'variable.boot_layer_visible = 0.0;', 'pre_animation': ASA['pre'], 'animate': ['asas']},
        'render_controllers': ['controller.render.armor']}}})


def icones(outdir):
    import os
    os.makedirs(outdir, exist_ok=True)
    ids = []
    for a in ARMAS:
        for n in NIVEIS: icone(a, n).save(f'{outdir}/olimpo_{item_id(a, n)}.png'); ids.append(item_id(a, n))
    icone_sandalias().save(f'{outdir}/olimpo_sandalias_aladas.png')
    return ids + ['sandalias_aladas']
