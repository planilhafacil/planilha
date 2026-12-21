# Lendas do Olimpo — Mochila (3 tamanhos): modelos 3D (nas costas e aberta no chão) e ícones, tudo feito por código.
# Pequena (9 espaços, couro), Média (18, couro com fivelas de ferro e bolsos) e Grande (27, couro escuro com faixa grega
# de ouro, fivelas de ouro e um cobertor enrolado em cima).
import math
from PIL import Image, ImageDraw
from geo import Model

TAMANHOS = ['pequena', 'media', 'grande']
ESPACOS = {'pequena': 9, 'media': 18, 'grande': 27}
NOME = {'pequena': 'Mochila Pequena', 'media': 'Mochila Média', 'grande': 'Mochila Grande'}

COURO = {'pequena': '#8a5a30', 'media': '#7a4b26', 'grande': '#5e3719'}
TIRA = {'pequena': '#5a3a1c', 'media': '#4a2c14', 'grande': '#3a200e'}
METAL = {'pequena': '#b08a5a', 'media': '#c4c8cc', 'grande': '#e2b43c'}   # botão de osso, ferro, ouro
OURO = '#e2b43c'
COBERTOR = '#a3262a'


def _greca(w, cor, y=0):
    """faixa grega de ouro (na resolução do modelo: faixa com quadradinhos escuros alternados)"""
    out = [(0, y, int(w), 1, cor)]
    for x in range(1, int(w) - 1, 3):
        out.append((x, y, 1, 1, '#9a7420'))
    return out


def _i(lista):
    """decorações só aceitam números inteiros (pixels da face)"""
    return [tuple(int(round(v)) if not isinstance(v, str) else v for v in d) for d in lista]


def corpo_mochila(b, t, z0=2.0, y0=None, esc=1.0):
    """desenha a mochila de tamanho t num osso b, encostada em z = z0 (costas do jogador), centro em x = 0"""
    C, T, M = COURO[t], TIRA[t], METAL[t]
    if t == 'pequena':
        w, h, d, y = 6, 6, 3, 15.5
    elif t == 'media':
        w, h, d, y = 7, 8, 4, 13.5
    else:
        w, h, d, y = 8, 10, 4.5, 12.5
    if y0 is not None:
        y = y0
    w, h, d = w * esc, h * esc, d * esc
    x = -w / 2
    # saco
    deco_saco = {}
    if t == 'grande':
        deco_saco['south'] = _i(_greca(w, OURO, h - 3))
    b.add([x, y, z0], [w, h, d], C, 'cloth', decor=deco_saco)
    # tampa (aba) que desce pela frente da mochila
    aba_h = h * (0.42 if t != 'pequena' else 0.5)
    b.add([x - 0.1, y + h - aba_h, z0 + d], [w + 0.2, aba_h, 0.6], T, 'cloth',
          decor={'south': _i([(w / 2 - 0.5, aba_h - 1.2, 1, 1, M)])})
    b.add([x - 0.1, y + h, z0 - 0.1], [w + 0.2, 0.6, d + 0.8], T, 'cloth')
    # alças (passam por cima do ombro, na frente ficam no peito)
    for s in (-1, 1):
        ax = s * (w / 2 - 1.6) - 0.5
        b.add([ax, y + 0.5, z0 - 0.4], [1, h - 0.5, 0.4], T, 'cloth')
        b.add([ax, 23.4, -2.3], [1, 0.6, 4.6 + (z0 - 2)], T, 'cloth')
        b.add([ax, 14.5, -2.4], [1, 9, 0.4], T, 'cloth', decor={'north': [(0, 4, 1, 1, M)]})
    # fivelas / bolsos
    if t in ('media', 'grande'):
        for s in (-1, 1):
            px = (w / 2) if s > 0 else (-w / 2 - (1.6 * esc))
            b.add([px, y + 1, z0 + 0.6], [1.6 * esc, h * 0.38, d - 1.2], C, 'cloth', decor={'east': [(1, 1, 1, 1, M)], 'west': [(1, 1, 1, 1, M)]})
        b.add([-1.5, y + 1.2, z0 + d], [3, 2.6, 0.5], T, 'cloth', decor={'south': [(1, 1, 1, 1, M)]})
    if t == 'grande':
        # cobertor enrolado em cima, preso com duas tiras de couro
        b.add([-w / 2 - 1, y + h + 0.6, z0 + 0.4], [w + 2, 2.6, 2.6], COBERTOR, 'cloth',
              decor={'all': _i([(0, 1, w + 2, 1, '#d8b04a')])})
        for s in (-1, 1):
            b.add([s * 2.5 - 0.4, y + h + 0.5, z0 + 0.3], [0.8, 2.8, 2.8], T, 'cloth')
    return w, h, d, y


def modelo_costas(t):
    """modelo da mochila nas costas (mesmas coordenadas do corpo do jogador: corpo y 12..24, costas em z = 2)"""
    m = Model('geometry.olimpo.mochila_' + t, 64)
    b = m.bone('mochila', [0, 24, 0])
    corpo_mochila(b, t)
    return m.build()


def modelo_chao(t):
    """mochila aberta no chão (um pouco maior, para ser fácil de tocar). Frente (fivela, bolsos) em +z; a aba aberta
    fica caída nas costas (-z), a boca aberta mostra o que tem dentro e o cobertor da grande fica no chão, do lado."""
    m = Model('geometry.olimpo.mochila_aberta_' + t, 64)
    r = m.bone('root', [0, 0, 0])
    esc = 1.5
    w, h, d = {'pequena': (6, 6, 3), 'media': (7, 8, 4), 'grande': (8, 10, 4.5)}[t]
    w, h, d = w * esc, h * esc, d * esc
    C, T, M = COURO[t], TIRA[t], METAL[t]
    deco = {'south': _i(_greca(w, OURO, h - 4.5))} if t == 'grande' else {}
    r.add([-w / 2, 0, -d / 2], [w, h - 0.8, d], C, 'cloth', decor=deco)
    # borda da boca (couro dobrado) e o fundo escuro lá dentro
    r.add([-w / 2 - 0.2, h - 1.2, -d / 2 - 0.2], [w + 0.4, 0.9, 0.7], T, 'cloth')
    r.add([-w / 2 - 0.2, h - 1.2, d / 2 - 0.5], [w + 0.4, 0.9, 0.7], T, 'cloth')
    r.add([-w / 2 - 0.2, h - 1.2, -d / 2 + 0.5], [0.7, 0.9, d - 1], T, 'cloth')
    r.add([w / 2 - 0.5, h - 1.2, -d / 2 + 0.5], [0.7, 0.9, d - 1], T, 'cloth')
    r.add([-w / 2 + 0.5, h - 1.6, -d / 2 + 0.5], [w - 1, 0.2, d - 1], '#24130a', 'flat')
    # coisas aparecendo lá dentro: lingote, algo verde, cabo de ferramenta
    r.add([-w / 2 + 1.2, h - 1.6, -d / 2 + 1.0], [2.2, 1.6, 1.6], '#cfd3d6', 'metal')
    r.add([0.4, h - 1.6, -0.9], [2.0, 1.4, 1.6], '#5fbf3a', 'flat')
    r.add([w / 2 - 2.6, h - 1.6, -0.6], [0.9, 4.2, 0.9], '#8a6a40', 'wood')
    # aba aberta, caída nas costas da mochila
    aba_h = h * 0.55
    r.add([-w / 2 - 0.1, h - aba_h - 0.6, -d / 2 - 0.6], [w + 0.2, aba_h, 0.6], T, 'cloth',
          decor={'north': _i([(w / 2 - 0.5, 1, 1, 1, M)])})
    # fivela e bolsinho da frente; alças caídas no chão
    r.add([-1.5, h * 0.35, d / 2], [3, 2.6, 0.6], T, 'cloth', decor={'south': _i([(1, 1, 1, 1, M)])})
    for s in (-1, 1):
        r.add([s * (w / 2 - 2) - 0.6, 0, d / 2], [1.2, 0.4, 3.5], T, 'cloth')
    if t in ('media', 'grande'):
        for s in (-1, 1):
            px = w / 2 if s > 0 else -w / 2 - 2.2
            r.add([px, 1, -d / 2 + 0.8], [2.2, h * 0.38, d - 1.6], C, 'cloth', decor={'east': _i([(1, 1, 1, 1, M)]), 'west': _i([(1, 1, 1, 1, M)])})
    if t == 'grande':
        # cobertor enrolado, deixado no chão do lado
        r.add([w / 2 + 3, 0, -d / 2], [3.4, 3.4, w + 1], COBERTOR, 'cloth', decor={'all': _i([(0, 1, 3, 1, '#d8b04a')])})
    return m.build()


def icone(t, tam=16):
    """ícone 16x16 da mochila (pixel art feita por código)"""
    im = Image.new('RGBA', (tam, tam), (0, 0, 0, 0))
    px = im.load()

    def c(h):
        h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)
    C, T, M = c(COURO[t]), c(TIRA[t]), c(METAL[t])
    esc = lambda col, f: tuple(max(0, min(255, int(v * f))) for v in col[:3]) + (255,)
    x0, x1 = (4, 11) if t == 'pequena' else (3, 12)
    y0 = {'pequena': 5, 'media': 4, 'grande': 5}[t]
    y1 = 14
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            borda = x in (x0, x1) or y in (y0, y1)
            px[x, y] = esc(C, 0.7) if borda else esc(C, 1.0 + 0.08 * ((x + y) % 3 == 0) - 0.12 * (x > x1 - 2))
    # alça de cima
    for x in range(x0 + 2, x1 - 1):
        px[x, y0 - 2] = T
    px[x0 + 2, y0 - 1] = T; px[x1 - 2, y0 - 1] = T
    # aba
    for y in range(y0, y0 + 4):
        for x in range(x0, x1 + 1):
            px[x, y] = esc(T, 1.0 if y < y0 + 3 else 0.8)
    px[(x0 + x1) // 2, y0 + 3] = M; px[(x0 + x1) // 2 + 1, y0 + 3] = M
    if t in ('media', 'grande'):
        for y in range(y0 + 6, y0 + 9):
            px[x0 - 1, y] = esc(C, 0.8); px[x1 + 1, y] = esc(C, 0.8)
        px[x0 - 1, y0 + 7] = M; px[x1 + 1, y0 + 7] = M
        for x in range(x0 + 3, x1 - 2):
            px[x, y0 + 7] = esc(T, 0.9)
        px[(x0 + x1) // 2, y0 + 7] = M
    if t == 'grande':
        for x in range(x0, x1 + 1):
            px[x, y1 - 2] = c(OURO) if (x % 3) else esc(c(OURO), 0.7)
        for x in range(x0 - 1, x1 + 2):
            for y in (y0 - 3, y0 - 2):
                if 0 <= x < tam:
                    px[x, y] = c(COBERTOR) if y == y0 - 3 else esc(c(COBERTOR), 0.75)
        px[x0 + 2, y0 - 3] = T; px[x1 - 2, y0 - 3] = T
    return im
