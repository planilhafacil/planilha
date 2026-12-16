# Etapa 7: texturas gregas para os blocos principais do Minecraft (pacote de recursos).
# Tudo desenhado do zero aqui, pixel a pixel. Cada desenho "emenda" com o bloco do lado (repete sem costura).
# Resolução: N x N (32 = o dobro do Minecraft, mais detalhe).
import math, os, json, random
from PIL import Image

N = 32


def hx(h):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def mul(c, f): return tuple(max(0, min(255, int(round(v * f)))) for v in c[:3])
def mix(a, b, t): return tuple(int(round(a[i] * (1 - t) + b[i] * t)) for i in range(3))


# ------------------------------------------------------------------ ruído que repete (emenda com o vizinho)
def _h(i, j, seed):
    v = (i * 374761393 + j * 668265263 + seed * 1442695041) & 0xffffffff
    v = ((v ^ (v >> 13)) * 1274126177) & 0xffffffff
    return ((v ^ (v >> 16)) & 0xffffff) / 0xffffff


def ruido(x, y, celulas, seed):
    """Ruído suave 0..1 que repete a cada N pixels (celulas = quantas manchas por bloco)."""
    X, Y = x / N * celulas, y / N * celulas
    x0, y0 = math.floor(X), math.floor(Y)
    tx, ty = X - x0, Y - y0
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    P = celulas
    a, b = _h(x0 % P, y0 % P, seed), _h((x0 + 1) % P, y0 % P, seed)
    c, d = _h(x0 % P, (y0 + 1) % P, seed), _h((x0 + 1) % P, (y0 + 1) % P, seed)
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty


def fbm(x, y, seed, base=2, oitavas=3):
    s, amp, tot = 0.0, 1.0, 0.0
    for o in range(oitavas):
        s += amp * ruido(x, y, base * 2 ** o, seed + o * 17); tot += amp; amp *= 0.5
    return s / tot


def pontos(qtd, seed):
    r = random.Random(seed)
    return [(r.uniform(0, N), r.uniform(0, N)) for _ in range(qtd)]


def grade(lado, seed, jit=0.8):
    """Pontos espalhados por igual (numa grade, com um pouco de sorteio)."""
    r = random.Random(seed); t = N / lado
    return [((i + 0.5 + r.uniform(-jit, jit) / 2) * t, (j + 0.5 + r.uniform(-jit, jit) / 2) * t) for i in range(lado) for j in range(lado)]


def voronoi(x, y, pts):
    """Distância ao ponto mais perto e ao segundo (com repetição nas bordas)."""
    d1 = d2 = 1e9; idx = -1
    for k, (px, py) in enumerate(pts):
        dx = abs(x - px); dx = min(dx, N - dx)
        dy = abs(y - py); dy = min(dy, N - dy)
        d = math.hypot(dx, dy)
        if d < d1: d2 = d1; d1 = d; idx = k
        elif d < d2: d2 = d
    return d1, d2, idx


def novo(cor=(0, 0, 0), alfa=255):
    return Image.new('RGBA', (N, N), cor + (alfa,))


def pinta(im, f):
    px = im.load()
    for y in range(N):
        for x in range(N):
            c = f(x, y)
            if c is None: continue
            px[x, y] = tuple(c[:3]) + ((c[3],) if len(c) > 3 else (255,))
    return im


# ------------------------------------------------------------------ desenhos
# meandro grego (a "chave grega"): unidade 8x8, linha de 1 pixel (dobra para 32)
MEANDRO = ["#######.",
           "#.....#.",
           "#.###.#.",
           "#.#.#.#.",
           "#.#...#.",
           "#.#####.",
           "#.......",
           "########"]


def meandro(x, y, escala=1):
    return MEANDRO[(y // escala) % 8][(x // escala) % 8] == '#'


CALCARIO = hx('#cfc6b4')  # pedra calcária clara


def pedra(x, y, base=CALCARIO, seed=1):
    n = fbm(x, y, seed, 2, 3)
    c = mul(base, 0.86 + 0.24 * n)
    m = ruido(x, y, 8, seed + 5)
    if m > 0.82: c = mul(c, 0.9)
    if abs(fbm(x, y, seed + 9, 3, 2) - 0.5) < 0.012: c = mul(c, 0.93)  # veio fino
    if _h(x, y, seed + 3) > 0.985: c = mul(c, 1.12)  # pontinhos de concha
    return c


def marmore(x, y, base=hx('#f1eee6'), veio=hx('#9c9a96'), ouro=None, seed=2):
    n = fbm(x, y, seed, 2, 3)
    c = mul(base, 0.93 + 0.09 * n)
    v = math.sin((x * 0.35 + y * 0.6) + 6 * fbm(x, y, seed + 4, 2, 3))
    if abs(v) < 0.09: c = mix(c, ouro or veio, 0.55)
    elif abs(v) < 0.2: c = mix(c, veio, 0.15)
    return c


def blocos_cantaria(x, y, fileiras=2, cor=hx('#ddd3bf'), junta=hx('#a59a85'), seed=3, cada=None):
    """Blocos grandes de pedra cortada (como as paredes dos templos), com borda chanfrada."""
    h = N // fileiras
    fila = y // h
    w = N // 2 if fileiras <= 2 else N // 2
    desl = (fila % 2) * (w // 2)
    xx = (x + desl) % N
    u, v = xx % w, y % h
    if u == 0 or v == 0: return junta
    c = pedra(x, y, cor, seed + fila * 7 + xx // w)
    if u == 1 or v == 1: c = mul(c, 1.1)
    if u == w - 1 or v == h - 1: c = mul(c, 0.84)
    if cada: c = cada(x, y, c, u, v, w, h)
    return c


def calcula(nome):
    """Desenha a textura 'nome' (o mesmo nome do arquivo do Minecraft). Devolve uma imagem N x N."""
    im = novo()
    if nome == 'stone':
        return pinta(im, lambda x, y: pedra(x, y))
    if nome == 'cobblestone' or nome == 'cobblestone_mossy':
        pts = grade(3, 11)
        cores = [hx(c) for c in ('#cbc2ae', '#bdb5a2', '#d8d0bd', '#b0a894', '#c6bca5')]
        def f(x, y):
            d1, d2, k = voronoi(x, y, pts)
            if d2 - d1 < 1.3: return hx('#7d7464')
            c = mul(cores[k % len(cores)], 0.85 + 0.25 * fbm(x, y, 12 + k, 2, 2))
            if d2 - d1 < 2.4: c = mul(c, 0.86)  # borda arredondada
            elif d1 < 2.5: c = mul(c, 1.08)
            if nome.endswith('mossy') and fbm(x, y, 40, 3, 3) > 0.51: c = mix(c, hx('#6f8a3a'), 0.8)
            return c
        return pinta(im, f)
    if nome in ('stonebrick', 'stonebrick_mossy', 'stonebrick_cracked'):
        def extra(x, y, c, u, v, w, h):
            if nome == 'stonebrick_mossy':
                m = fbm(x, y, 41, 3, 3)
                if m > 0.665 or (v >= h - 2 and m > 0.6): c = mix(c, hx('#6f8a3a'), 0.75)
            if nome == 'stonebrick_cracked' and _h((x + (y // 16) * 8) // 16, y // 16, 44) > 0.45 and abs(fbm(x, y, 43, 2, 2) - 0.5) < 0.025: c = hx('#6e6656')
            return c
        return pinta(im, lambda x, y: blocos_cantaria(x, y, cada=extra))
    if nome == 'stonebrick_carved':
        # pedra entalhada com a chave grega no meio e moldura
        def f(x, y):
            c = pedra(x, y, hx('#ddd3bf'), 5)
            if x in (0, N - 1) or y in (0, N - 1): return hx('#a59a85')
            if x in (1, N - 2) or y in (1, N - 2): return mul(c, 1.08)
            if 3 <= y <= 4 or N - 5 <= y <= N - 4: return mul(c, 0.82)  # frisos
            if 8 <= y < 24 and meandro(x, y - 8, 2): return mul(c, 0.66)  # entalhe fundo
            if 8 <= y < 24 and meandro(x, y - 9, 2): return mul(c, 1.1)   # luz da borda do entalhe
            return c
        return pinta(im, f)
    if nome == 'stone_diorite':
        return pinta(im, lambda x, y: marmore(x, y))
    if nome == 'stone_diorite_smooth':
        return pinta(im, lambda x, y: mul(marmore(x, y, ouro=hx('#d9b13a'), seed=7), 1.02 if (x + y) % 31 else 1.1))
    if nome == 'brick':
        def f(x, y):
            h, w = 8, 16
            fila = y // h; desl = (fila % 2) * 8
            u, v = (x + desl) % w, y % h
            if u == 0 or v == 0: return hx('#e6d8b8')  # argamassa clara
            c = mul(hx('#b8532e'), 0.84 + 0.28 * fbm(x, y, 70 + fila, 2, 2))
            if v == 1: c = mul(c, 1.1)
            if v == h - 1 or u == w - 1: c = mul(c, 0.82)
            return c
        return pinta(im, f)
    if nome == 'quartz_block_lines':
        # coluna grega: caneluras (sulcos em pé)
        def f(x, y):
            c = marmore(x, y, base=hx('#f4f1ea'), veio=hx('#c9c4b8'), seed=80)
            k = x % 4
            return mul(c, (1.08, 1.0, 0.86, 0.74)[k])
        return pinta(im, f)
    if nome == 'quartz_block_lines_top':
        def f(x, y):
            c = marmore(x, y, base=hx('#f4f1ea'), veio=hx('#c9c4b8'), seed=81)
            dx, dy = x - N / 2 + 0.5, y - N / 2 + 0.5
            r = math.hypot(dx, dy)
            if r > N / 2 - 1: return mul(c, 0.86)
            a = (math.atan2(dy, dx) / (2 * math.pi) * 24) % 1
            if r > N / 2 - 4: return mul(c, 0.8 if a < 0.35 else 1.05)
            if r < 3: return mul(c, 0.9)
            return c
        return pinta(im, f)
    if nome.endswith('_ore') and nome != 'quartz_ore':
        return pinta(im, lambda x, y: minerio(x, y, nome))
    if nome == 'sand':
        def f(x, y):
            c = mul(hx('#e9d29b'), 0.9 + 0.14 * fbm(x, y, 90, 4, 2))
            r = _h(x, y, 91)
            if r > 0.975: c = hx('#fbf1dc')  # pedacinho de concha
            elif r < 0.03: c = mul(c, 0.82)
            return c
        return pinta(im, f)
    if nome == 'glass':
        # vidro limpo com moldura dourada fininha e cantinhos da chave grega
        def f(x, y):
            borda = x in (0, N - 1) or y in (0, N - 1)
            if borda: return hx('#d9b13a') + (255,)
            if x in (1, N - 2) or y in (1, N - 2): return hx('#f4e2a0') + (255,)
            cx, cy = min(x, N - 1 - x), min(y, N - 1 - y)
            if cx < 7 and cy < 7 and meandro(cx - 2 if cx >= 2 else 7, cy - 2 if cy >= 2 else 7) and cx >= 2 and cy >= 2:
                return hx('#d9b13a') + (255,)
            if (x - y) % 23 in (0, 1) and 6 < x < N - 6: return (255, 255, 255, 90)  # reflexo
            return (0, 0, 0, 0)
        return pinta(im, f)
    if nome == 'netherrack':
        # rocha do Tártaro: placas vermelho-escuras separadas por rachaduras em brasa
        pts = pontos(7, 100)
        def f(x, y):
            d1, d2, k = voronoi(x, y, pts)
            n = fbm(x, y, 100 + k, 2, 3)
            c = mul(hx('#6e1f1c'), 0.62 + 0.5 * n)
            brasa = ruido(x, y, 4, 103) > 0.55  # só algumas rachaduras brilham
            if d2 - d1 < 1.0: return hx('#ff9a3a') if brasa else hx('#3a0e0c')
            if d2 - d1 < 1.8: return mix(c, hx('#d2481a'), 0.7) if brasa else mul(c, 0.7)
            if _h(x, y, 102) > 0.97: c = mul(c, 1.3)
            return c
        return pinta(im, f)
    if nome == 'nether_brick':
        def f(x, y):
            fila = y // 8; desl = (fila % 2) * 8
            u, v = (x + desl) % 16, y % 8
            if u == 0 or v == 0: return hx('#1a0c10')
            c = mul(hx('#3e1822'), 0.85 + 0.3 * fbm(x, y, 110 + fila, 2, 2))
            if v == 1: c = mul(c, 1.25)
            if u == 15 or v == 7: c = mul(c, 0.75)
            if fila % 2 == 0 and 3 <= v <= 5 and (u + v) % 4 == 0: c = mul(hx('#8a2a22'), 0.9)  # marca gravada
            return c
        return pinta(im, f)
    if nome == 'bookshelf':
        return pinta(im, estante)
    if nome == 'grass_top':
        # fica cinza: o jogo pinta de verde conforme o lugar (bioma)
        def f(x, y):
            n = fbm(x, y, 120, 4, 2)
            g = 0.62 + 0.3 * n
            if (x * 3 + y * 7) % 11 == 0: g *= 1.18  # folhinhas
            if _h(x, y, 121) > 0.96: g *= 0.75
            return mul((200, 200, 200), g)
        return pinta(im, f)
    if nome == 'grass_side':
        # o pedaço de cima (grama) é cinza e opaco; a terra embaixo fica com alfa 0 (o jogo não pinta)
        def f(x, y):
            franja = 5 + int(3 * ruido(x, 0, 8, 130)) + (2 if _h(x, 0, 131) > 0.8 else 0)
            if y < franja:
                g = 0.6 + 0.3 * fbm(x, y, 132, 4, 2)
                return mul((200, 200, 200), g) + (255,)
            return terra(x, y) + (0,)
        return pinta(im, f)
    if nome == 'dirt':
        return pinta(im, terra)
    # ---------------- pedras polidas e outras rochas
    if nome in ('stone_granite', 'stone_granite_smooth'):
        # pórfiro: pedra vermelho-rosada com pintinhas (usada nos palácios)
        liso = nome.endswith('smooth')
        def f(x, y):
            c = mul(hx('#a8665a'), (0.9 + 0.12 * fbm(x, y, 200, 2, 2)) if liso else (0.82 + 0.3 * fbm(x, y, 200, 3, 3)))
            r = _h(x, y, 201); g = ruido(x, y, 8, 202)
            if r > (0.95 if liso else 0.93) and g > 0.4: c = hx('#e2cbbb')
            elif r < (0.05 if liso else 0.07) and g < 0.6: c = mul(hx('#6a3430'), 1.0)
            return moldura(x, y, c) if liso else c
        return pinta(im, f)
    if nome in ('stone_andesite', 'stone_andesite_smooth'):
        # cipolino: mármore cinza-esverdeado com faixas onduladas
        liso = nome.endswith('smooth')
        def f(x, y):
            c = mul(hx('#a7aba0'), 0.88 + 0.16 * fbm(x, y, 210, 2, 3))
            onda = math.sin(y * 2 * math.pi / N * 3 + 3.5 * fbm(x, y, 211, 2, 2))
            if onda > 0.72: c = mix(c, hx('#6f7d6c'), 0.65)
            elif onda > 0.45: c = mix(c, hx('#8a9686'), 0.4)
            if not liso and _h(x, y, 212) > 0.96: c = mul(c, 0.8)
            return moldura(x, y, c) if liso else c
        return pinta(im, f)
    if nome == 'stone_slab_top':
        # laje lisa de calcário com moldura dupla
        def f(x, y):
            c = pedra(x, y, hx('#d9d0bd'), 220)
            c = mul(c, 1.0 + 0.0 * x)
            e = min(x, y, N - 1 - x, N - 1 - y)
            if e == 0: return mul(c, 0.72)
            if e == 1: return mul(c, 1.08)
            if e == 4: return mul(c, 0.86)
            return c
        return pinta(im, f)
    if nome == 'stone_slab_side':
        def f(x, y):
            c = pedra(x, y, hx('#d9d0bd'), 221)
            v = y % (N // 2)
            if v == 0 or x == 0: return mul(c, 0.72)
            if v == 1: return mul(c, 1.08)
            if v == N // 2 - 1: return mul(c, 0.84)
            return c
        return pinta(im, f)
    if nome == 'gravel':
        pts = grade(4, 230)
        cores = [hx(c) for c in ('#e8e2d4', '#9e978b', '#c2b59c', '#77716a', '#d4cbb8', '#8f8273')]
        def f(x, y):
            d1, d2, k = voronoi(x, y, pts)
            if d2 - d1 < 1.0: return hx('#4f4840')
            c = mul(cores[k % len(cores)], 0.9 + 0.15 * _h(x, y, 231))
            if d1 < 1.5: c = mul(c, 1.1)
            elif d2 - d1 < 1.8: c = mul(c, 0.84)
            return c
        return pinta(im, f)
    if nome == 'hardened_clay':
        # terracota queimada no forno, como os vasos gregos
        def f(x, y):
            c = mul(hx('#b5603a'), 0.9 + 0.14 * fbm(x, y, 240, 3, 2))
            r = _h(x, y, 241)
            if r > 0.975: c = mul(c, 1.15)
            elif r < 0.025: c = mul(c, 0.8)
            return c
        return pinta(im, f)
    if nome == 'coarse_dirt':
        def f(x, y):
            c = terra(x, y)
            if _h(x // 3, y // 3, 250) > 0.9 and _h(x, y, 251) > 0.35: c = mul(hx('#b8a68a'), 0.85 + 0.25 * _h(x, y, 252))
            if abs(fbm(x, y, 253, 2, 2) - 0.5) < 0.011: c = mul(c, 0.74)  # terra seca rachada
            return c
        return pinta(im, f)
    if nome == 'red_sand':
        # areia de praia vulcânica (como em Santorini): ferrugem com grãos pretos
        def f(x, y):
            c = mul(hx('#b4532c'), 0.9 + 0.14 * fbm(x, y, 260, 4, 2))
            r = _h(x, y, 261)
            if r > 0.985: c = hx('#4a2a1e')
            elif r < 0.03: c = mul(c, 1.18)
            return c
        return pinta(im, f)
    if nome == 'grass_carried':
        g = calcula('grass_top')
        return tingir(g, hx('#79c05a'))
    if nome == 'glass_pane_top':
        return pinta(im, lambda x, y: hx('#d9b13a') if 13 <= x <= 18 else hx('#f4e2a0'))
    # ---------------- arenito
    if nome == 'sandstone_top':
        return pinta(im, lambda x, y: mul(hx('#e3cc94'), 0.9 + 0.12 * fbm(x, y, 270, 3, 2) + (0.05 if _h(x, y, 271) > 0.95 else 0)))
    if nome == 'sandstone_bottom':
        def f(x, y):
            c = mul(hx('#d8bf86'), 0.86 + 0.16 * fbm(x, y, 272, 3, 2))
            if abs(fbm(x, y, 273, 2, 2) - 0.5) < 0.02: c = mul(c, 0.8)
            return c
        return pinta(im, f)
    if nome == 'sandstone_normal':
        # camadas de arenito e, em cima, uma faixa com a chave grega
        def f(x, y):
            if y < 9:
                c = mul(hx('#e3cc94'), 0.95 + 0.08 * fbm(x, y, 274, 3, 2))
                if y == 0 or y == 8: return mul(c, 0.82)
                if 1 < y < 8 and meandro(x, y - 1): return mul(c, 0.74)
                return c
            camada = math.sin(y * 1.3 + 1.6 * fbm(x, y, 275, 2, 2))
            c = mul(hx('#dcc38a'), 0.9 + 0.1 * camada + 0.06 * fbm(x, y, 276, 4, 2))
            return c
        return pinta(im, f)
    if nome == 'sandstone_smooth':
        return pinta(im, lambda x, y: blocos_cantaria(x, y, cor=hx('#e2cb92'), junta=hx('#b09660'), seed=277))
    if nome == 'sandstone_carved':
        return pinta(im, anfora)
    # ---------------- mármore (quartzo)
    if nome in ('quartz_block_side', 'quartz_block_top'):
        def f(x, y):
            c = marmore(x, y, seed=280 + (nome == 'quartz_block_top'))
            e = min(x, y, N - 1 - x, N - 1 - y)
            if e == 0: return mul(c, 0.84)
            if e == 2: return mul(c, 0.9)
            return c
        return pinta(im, f)
    if nome == 'quartz_block_bottom':
        return pinta(im, lambda x, y: marmore(x, y, seed=282))
    if nome == 'quartz_block_chiseled':
        return pinta(im, capitel)
    if nome == 'quartz_block_chiseled_top':
        return pinta(im, rosacea)
    # ---------------- madeiras: cada uma lembra uma árvore da Grécia
    if nome.startswith('planks_'):
        cor, escura = MADEIRAS[nome[7:]][:2]
        return pinta(im, lambda x, y: tabuas(x, y, cor, escura))
    if nome.startswith('log_') and nome.endswith('_top'):
        return pinta(im, lambda x, y: anel(x, y, nome[4:-4]))
    if nome.startswith('log_'):
        return pinta(im, lambda x, y: casca(x, y, nome[4:]))
    # ---------------- Nether (Tártaro)
    if nome == 'soul_sand':
        return pinta(im, areia_almas)
    if nome == 'glowstone':
        pts = pontos(10, 300)
        def f(x, y):
            d1, d2, k = voronoi(x, y, pts)
            if d2 - d1 < 1.0: return hx('#6e3e12')
            luz = max(0.0, 1 - d1 / 7)
            c = mix(hx('#d8902c'), hx('#fff0b0'), luz * (0.7 + 0.3 * _h(k, 0, 301)))
            if d2 - d1 < 2.0: c = mul(c, 0.82)
            return c
        return pinta(im, f)
    if nome == 'quartz_ore':
        base = calcula('netherrack')
        bp = base.load()
        return pinta(im, lambda x, y: minerio(x, y, 'quartz_ore', bp[x, y][:3]))
    raise KeyError(nome)



def moldura(x, y, c):
    """Borda fina chanfrada (pedra polida)."""
    e = min(x, y, N - 1 - x, N - 1 - y)
    if e == 0: return mul(c, 0.74)
    if e == 1: return mul(c, 1.1)
    return c


def tingir(im, cor):
    o = im.copy(); px = o.load()
    for y in range(N):
        for x in range(N):
            r, g, b, a = px[x, y]
            px[x, y] = (r * cor[0] // 255, g * cor[1] // 255, b * cor[2] // 255, 255)
    return o


def anfora(x, y):
    """Arenito entalhado: uma ânfora grega em relevo, com faixas de chave grega em cima e embaixo."""
    base = mul(hx('#e0c88e'), 0.94 + 0.08 * fbm(x, y, 290, 3, 2))
    if y in (0, N - 1) or x in (0, N - 1): return mul(base, 0.78)
    if y <= 4 or y >= N - 5:
        yy = y - 1 if y <= 4 else y - (N - 4)
        if 0 <= yy < 3 and ('#####...', '#...#...', '#...####')[yy][x % 8] == '#': return mul(base, 0.72)
        if y in (4, N - 5): return mul(base, 0.82)
        return base
    # meia-largura da ânfora em cada linha (de y=6 até y=27)
    perfil = {6: 4, 7: 2, 8: 2, 9: 2, 10: 3, 11: 5, 12: 7, 13: 8, 14: 8, 15: 8, 16: 8, 17: 8, 18: 7, 19: 7, 20: 6,
              21: 5, 22: 4, 23: 3, 24: 2, 25: 2, 26: 4}
    cx = 15.5
    dx = abs(x - cx)
    w = perfil.get(y)
    asa = (y in (8, 9, 10, 11) and 4.5 <= dx <= 6.5 and not (y == 8 and dx < 5.5)) or (y == 7 and 3.5 <= dx <= 5.5)
    if w is not None and dx <= w + 0.5:
        borda = dx > w - 0.5
        c = mul(base, 0.8)  # entalhado (mais fundo)
        if borda: c = mul(base, 0.62 if x > cx else 1.1)
        if 15 <= y <= 16 and not borda: c = mul(base, 0.66)  # faixa decorada na barriga
        if y == 13 and not borda and int(x) % 2 == 0: c = mul(base, 0.7)
        return c
    if asa: return mul(base, 0.7)
    return base


def capitel(x, y):
    """Mármore entalhado: capitel de coluna jônica (duas volutas em espiral), óvulos e caneluras."""
    c = marmore(x, y, seed=284)
    if y == 0 or y == N - 1: return mul(c, 0.82)
    if y <= 11:
        if 2 <= y <= 3: return mul(c, 0.9) if y == 3 else c  # ábaco
        for cx0 in (7.5, 23.5):
            dx, dy = x - cx0, y - 7.5
            r = math.hypot(dx, dy)
            if r < 4.6:
                th = (math.atan2(dy, dx) + (math.pi if cx0 > 16 else 0)) % (2 * math.pi)
                for k in range(3):
                    if abs(r - (0.9 + 1.5 * (th / (2 * math.pi) + k))) < 0.5: return mul(c, 0.66)
                return mul(c, 1.04)
        if 5 <= y <= 6 and 11 <= x <= 20: return mul(c, 0.88)
        return c
    if 13 <= y <= 16:  # óvulos e dardos
        u = x % 6
        if y == 13 or y == 16: return mul(c, 0.84)
        if u in (1, 2, 3, 4) and 14 <= y <= 15: return mul(c, 1.06) if u in (2, 3) else mul(c, 0.78)
        if u == 0: return mul(c, 0.7)
        return c
    return mul(c, (1.08, 1.0, 0.86, 0.74)[x % 4])  # caneluras


def rosacea(x, y):
    """Topo do mármore entalhado: rosácea grega de 8 pétalas numa moldura."""
    c = marmore(x, y, seed=285)
    e = min(x, y, N - 1 - x, N - 1 - y)
    if e == 0: return mul(c, 0.78)
    if e == 2: return mul(c, 0.88)
    dx, dy = x - N / 2 + 0.5, y - N / 2 + 0.5
    r = math.hypot(dx, dy); th = math.atan2(dy, dx)
    petala = 4.5 + 6.5 * abs(math.cos(4 * th))
    if r < 2.2: return hx('#d9b13a')
    if r < 3.0: return mul(c, 0.7)
    if r < petala:
        return mul(c, 0.72) if r > petala - 1 else mul(c, 1.0 - 0.012 * r)
    if abs(r - 12.5) < 0.6: return mul(c, 0.8)
    return c


# madeira: (tábua, tábua escura, casca, casca escura, miolo do tronco)
MADEIRAS = {
    'oak': (hx('#b8894e'), hx('#7c5428'), hx('#7d6e58'), hx('#4f4436'), hx('#c79a5e')),      # oliveira
    'spruce': (hx('#7a5234'), hx('#4a2e1a'), hx('#6a3e2a'), hx('#3a2016'), hx('#9a6a42')),   # cipreste
    'birch': (hx('#d6c08c'), hx('#9a8458'), hx('#d8d2b0'), hx('#8f8f6c'), hx('#e2cf9c')),    # plátano
    'jungle': (hx('#a87a56'), hx('#6a4630'), hx('#76624e'), hx('#4a3c2e'), hx('#c08a62')),   # cedro
    'acacia': (hx('#c0663a'), hx('#7a3a1e'), hx('#7a7268'), hx('#c0663a'), hx('#cc7a46')),   # acácia
    'big_oak': (hx('#5a3c22'), hx('#33200f'), hx('#3e2c1e'), hx('#20150c'), hx('#6e4a2c')),  # nogueira
}


PLATANO = grade(4, 320, 0.9)


def casca(x, y, arvore):
    cor, escura = MADEIRAS[arvore][2], MADEIRAS[arvore][3]
    if arvore == 'oak':  # oliveira: fibras torcidas
        t = x + 2.2 * math.sin(y * 2 * math.pi / N * 2 + x * 0.7)
        c = mul(cor, 0.8 + 0.3 * fbm(x, y, 60, 2, 3))
        k = int(t) % 6
        return mul(c, (0.66, 0.84, 1.0, 1.08, 1.0, 1.0)[k])
    if arvore == 'spruce':  # cipreste: fibras finas e retas em pé
        t = x + 1.2 * math.sin(y * 2 * math.pi / N + x)
        c = mul(cor, 0.85 + 0.25 * fbm(x, y, 310, 2, 2))
        k = int(t * 1.4) % 4
        return mul(c, (0.62, 0.9, 1.1, 1.0)[k]) if k != 0 else mix(c, escura, 0.6)
    if arvore == 'birch':  # plátano: casca em manchas (creme, verde-acinzentado, marrom-claro)
        d1, d2, k = voronoi(x, y, PLATANO)
        cores = (cor, hx('#a4a480'), hx('#c0a87e'), hx('#e6e0c4'))
        c = mul(cores[k % 4], 0.92 + 0.12 * fbm(x, y, 321, 3, 2))
        if d2 - d1 < 0.9: c = mul(c, 0.8)
        return c
    if arvore == 'jungle':  # cedro: placas compridas
        pts = pontos(9, 330)
        d1, d2, k = voronoi(x, (y * 2) % N, pts)
        c = mul(cor, 0.82 + 0.3 * _h(k, 1, 331))
        if d2 - d1 < 1.3: return escura
        return mul(c, 0.94 + 0.1 * fbm(x, y, 332, 3, 2))
    if arvore == 'acacia':  # acácia: casca cinza com rachaduras laranja em pé
        t = x + 2.5 * math.sin(y * 2 * math.pi / N * 2 + x * 0.3)
        c = mul(cor, 0.85 + 0.25 * fbm(x, y, 340, 2, 3))
        if int(t) % 7 == 0: return mul(escura, 0.9 + 0.2 * _h(x, y, 341))
        return c
    # nogueira: sulcos fundos em losango
    a = math.sin(x * 0.785 + math.sin(y * 2 * math.pi / N * 2) * 1.8)
    c = mul(cor, 0.85 + 0.3 * fbm(x, y, 350, 2, 2))
    if a > 0.75: return escura
    if a > 0.4: return mul(c, 0.8)
    return c


def anel(x, y, arvore):
    casca_c = MADEIRAS[arvore][2]
    miolo = MADEIRAS[arvore][4]
    dx, dy = x - N / 2 + 0.5, y - N / 2 + 0.5
    r = math.hypot(dx, dy) + 0.6 * math.sin(math.atan2(dy, dx) * 5 + len(arvore))
    if x in (0, N - 1) or y in (0, N - 1) or r > N / 2 + 1.5: return mul(casca_c, 0.8 + 0.3 * fbm(x, y, 62, 3, 2))
    if r > N / 2 - 1.5: return mul(MADEIRAS[arvore][1], 0.9)
    c = miolo
    if int(r * 0.8) % 3 == 0: c = mul(c, 0.82)
    if r < 1.6: c = mul(c, 0.7)
    return mul(c, 0.94 + 0.1 * fbm(x, y, 63, 2, 2))


def areia_almas(x, y):
    """Areia das almas: areia escura com máscaras de teatro grego (as almas) afundadas."""
    c = mul(hx('#5a4636'), 0.82 + 0.3 * fbm(x, y, 360, 3, 3))
    for (mx, my) in ((8, 9), (24, 24)):
        dx, dy = (x - mx + N // 2) % N - N // 2, (y - my + N // 2) % N - N // 2
        if abs(dx) <= 5 and -5 <= dy <= 6:
            rosto = (dx / 5.5) ** 2 + (dy / 6.5) ** 2 < 1
            if not rosto: continue
            olho = (dy in (-2, -1) and abs(dx) in (2, 3)) or (dy == -3 and abs(dx) == 1)  # olhos com sobrancelha triste
            boca = (dy in (2, 3) and abs(dx) <= 2) or (dy == 4 and abs(dx) == 3)  # boca da máscara da tragédia
            if olho or boca: return hx('#1e1410')
            return mul(c, 1.12)
    if _h(x, y, 361) > 0.97: c = mul(c, 1.3)
    return c


def terra(x, y):
    """Terra vermelha do Mediterrâneo, com pedrinhas."""
    c = mul(hx('#8e5a3a'), 0.82 + 0.3 * fbm(x, y, 140, 3, 3))
    r = _h(x // 2, y // 2, 141)
    if r > 0.95: c = mul(hx('#c8b49a'), 0.9 + 0.2 * _h(x, y, 142))
    elif r < 0.04: c = mul(c, 0.75)
    return c


def tabuas(x, y, cor, escura):
    """4 tábuas com veios ondulados e pregos de bronze nas pontas."""
    h = N // 4
    fila = y // h
    v = y % h
    junta = (fila * 11 + 5) % N
    if v == 0: return escura
    if x == junta: return mul(escura, 1.1)
    veio = math.sin(x * 0.35 + fila * 2 + 2.5 * math.sin(x * 0.11 + fila)) * 0.5 + 0.5
    c = mul(cor, 0.84 + 0.18 * veio + 0.06 * fbm(x, y, 150 + fila, 4, 2))
    if (v == 2 or v == h - 2) and int(veio * 9) % 4 == 0: c = mul(c, 0.86)
    if v == 1: c = mul(c, 1.08)
    if v == h - 1: c = mul(c, 0.82)
    if v == h // 2 and (x - junta) % N in (2, N - 2): c = hx('#c9973a')  # prego de bronze
    return c


MINERIOS = {  # cor das pedrinhas (como um mosaico) e o brilho
    'coal_ore': (hx('#2a2624'), hx('#4a4440')),
    'iron_ore': (hx('#d8a888'), hx('#f0d0b8')),
    'gold_ore': (hx('#f2c230'), hx('#fff2a0')),
    'diamond_ore': (hx('#5fe6e0'), hx('#d8fffc')),
    'emerald_ore': (hx('#2fc860'), hx('#a8ffc0')),
    'lapis_ore': (hx('#2a4cc0'), hx('#7a9cff')),
    'redstone_ore': (hx('#d81e1e'), hx('#ff8a7a')),
    'copper_ore': (hx('#d07a48'), hx('#7ad0b0')),
    'quartz_ore': (hx('#f2eee6'), hx('#ffffff')),
}


def minerio(x, y, nome, base=None):
    cor, brilho = MINERIOS[nome]
    c = base if base is not None else pedra(x, y)
    # pedrinhas quadradas (tesselas de mosaico) em 3 grupinhos
    seed = sum(map(ord, nome))
    r = random.Random(seed)
    for _ in range(3):
        gx, gy = r.randrange(N), r.randrange(N)
        for k in range(5):
            tx = (gx + r.choice((-4, 0, 4)) * (k % 3)) % N
            ty = (gy + r.choice((-4, 0, 4)) * (k // 3)) % N
            u, v = (x - tx) % N, (y - ty) % N
            if u < 3 and v < 3:
                if u == 0 and v == 0: return brilho
                if u == 2 or v == 2: return mul(cor, 0.7)
                return cor
            if u < 4 and v < 4 and (u == 3 or v == 3): c = mul(c, 0.78)  # rejunte
    return c


def estante(x, y):
    """Estante grega: dois nichos de madeira com rolos de pergaminho deitados (em vez de livros)."""
    if y < 2 or y >= N - 2 or y in (15, 16): return tabuas(x, y % 8 + 1, hx('#b8894e'), hx('#7c5428'))
    if x < 2 or x >= N - 2 or x == 15 or x == 16: return mul(hx('#8a5e30'), 0.9 if x in (1, 16, N - 1) else 1.0)
    fila = 0 if y < 15 else 1
    v = y - (2 if fila == 0 else 17)  # 0..12
    lado = 0 if x < 15 else 1
    u = x - (2 if lado == 0 else 17)  # 0..12
    fundo = hx('#2e1c0e')
    # 3 rolos empilhados (4 px cada), com comprimentos diferentes
    rolo = v // 4
    w = v % 4
    if rolo > 2: return fundo
    r = random.Random(fila * 31 + lado * 7 + rolo)
    ini = r.randrange(0, 3); fim = 13 - r.randrange(0, 3)
    if not (ini <= u < fim): return fundo
    pap = mix(hx('#efe2bf'), hx('#cdb07a'), r.random() * 0.7)
    fita = (hx('#a8201a'), hx('#2a4cc0'), hx('#2f8a3a'), hx('#d9b13a'))[r.randrange(4)]
    if u in (ini, fim - 1):  # ponta do rolo (madeira do eixo)
        return hx('#6a4220') if w in (1, 2) else mul(pap, 0.7)
    c = mul(pap, (1.08, 1.0, 0.88, 0.7)[w])
    meio = (ini + fim) // 2 + r.choice((-2, 0, 2))
    if u == meio: c = fita
    return c


# ------------------------------------------------------------------ lista completa e luz (Visual Vibrante)
MADEIRA_NOMES = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'big_oak']
TODAS = (['stone', 'stone_granite', 'stone_granite_smooth', 'stone_diorite', 'stone_diorite_smooth', 'stone_andesite', 'stone_andesite_smooth',
          'cobblestone', 'cobblestone_mossy', 'stonebrick', 'stonebrick_mossy', 'stonebrick_cracked', 'stonebrick_carved',
          'stone_slab_top', 'stone_slab_side', 'gravel', 'hardened_clay', 'brick',
          'dirt', 'coarse_dirt', 'grass_top', 'grass_side', 'grass_carried', 'sand', 'red_sand',
          'sandstone_normal', 'sandstone_top', 'sandstone_bottom', 'sandstone_carved', 'sandstone_smooth',
          'quartz_block_side', 'quartz_block_top', 'quartz_block_bottom', 'quartz_block_chiseled', 'quartz_block_chiseled_top',
          'quartz_block_lines', 'quartz_block_lines_top', 'bookshelf', 'glass', 'glass_pane_top']
         + [f'planks_{m}' for m in MADEIRA_NOMES] + [f'log_{m}' for m in MADEIRA_NOMES] + [f'log_{m}_top' for m in MADEIRA_NOMES]
         + list(MINERIOS) + ['netherrack', 'nether_brick', 'soul_sand', 'glowstone'])

# metal / brilho / aspereza (R, G, B). '#0000e1' = pedra comum, sem brilho.
POLIDO = {'stone_diorite', 'stone_diorite_smooth', 'quartz_block_side', 'quartz_block_top', 'quartz_block_bottom', 'quartz_block_chiseled',
          'quartz_block_chiseled_top', 'quartz_block_lines', 'quartz_block_lines_top', 'stone_granite_smooth', 'stone_andesite_smooth', 'stone_slab_top'}
METAL = {'gold_ore': 230, 'iron_ore': 200, 'copper_ore': 200}


def luz(nome, im):
    """Devolve o 'metalness_emissive_roughness': uma cor só (texto) ou uma imagem do mesmo tamanho."""
    px = im.load()
    if nome in MINERIOS:
        base = calcula('netherrack') if nome == 'quartz_ore' else pinta(novo(), lambda x, y: pedra(x, y))
        bp = base.load()
        def f(x, y):
            if px[x, y][:3] == bp[x, y][:3]: return (0, 0, 225)
            return (METAL.get(nome, 0), 40 if nome == 'redstone_ore' else 0, 70)
        return pinta(novo(), f)
    if nome == 'glowstone':
        return pinta(novo(), lambda x, y: (0, max(0, min(255, (sum(px[x, y][:3]) // 3 - 110) * 2)), 200))
    if nome == 'netherrack':
        return pinta(novo(), lambda x, y: (0, 230 if px[x, y][0] > 200 and px[x, y][1] > 60 else 0, 225))
    if nome in ('glass', 'glass_pane_top'):
        return pinta(novo(), lambda x, y: (255, 0, 60) if px[x, y][3] == 255 else (0, 0, 20))
    if nome == 'quartz_block_chiseled_top':
        return pinta(novo(), lambda x, y: (255, 0, 60) if px[x, y][:3] == hx('#d9b13a') else (0, 0, 150))
    if nome in POLIDO: return '#000096'
    return '#0000e1'


def gerar(texdir, nomes=None):
    """Escreve as texturas por cima das do Minecraft (mesmo nome) em textures/blocks."""
    os.makedirs(texdir, exist_ok=True)
    nomes = nomes or TODAS
    for nome in nomes:
        im = calcula(nome)
        ext = 'tga' if nome == 'grass_side' else 'png'  # o jogo usa .tga nesse (o alfa marca onde a grama fica verde)
        im.save(f'{texdir}/{nome}.{ext}')
        m = luz(nome, im)
        ts = {'color': nome}
        if isinstance(m, str):
            ts['metalness_emissive_roughness'] = m
        else:
            m.save(f'{texdir}/{nome}_mer.png')
            ts['metalness_emissive_roughness'] = f'{nome}_mer'
        with open(f'{texdir}/{nome}.texture_set.json', 'w') as fp:
            json.dump({'format_version': '1.21.30', 'minecraft:texture_set': ts}, fp, indent=2)
    return len(nomes)


if __name__ == '__main__':
    import sys
    out = sys.argv[1]
    print(gerar(out, sys.argv[2:] or None), 'texturas')
