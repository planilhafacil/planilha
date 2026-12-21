# Mini mapa desenhado (canto de cima, à direita).
#
# Como funciona:
# - Cada quadradinho do mapa é uma "letra" de uma fonte nossa (font/glyph_E2.png em diante).
#   E2xx = terreno desenhado (tipo x 3 tons x 2 desenhos), E3xx... = terreno com um ícone em cima,
#   e a última página = peças soltas: vazio (fora do círculo), aro dourado, letras N/S/L/O, sol e lua.
# - Medido na foto do celular do usuário (21/12): o jogo desenha cada letra nossa com 16 unidades de largura
#   (a célula de 16x16 da folha, 1 pixel = 1 unidade) + 1 unidade de espaço, mas a linha só tem 10 unidades de
#   altura. Por isso o mapa antigo ficava oval e em listras (cada linha cobria a de cima).
#   Agora cada quadradinho só usa a parte de cima da célula: 9 de largura (+1 de espaço = 10) e 10 de altura,
#   e fica quadrado. O desenho vai até a linha 11 para não sobrar fresta entre as linhas.
# - O espaço de 1 unidade entre as letras (as "listras") é tapado por uma segunda camada só de terreno (o FUNDO),
#   que vai no subtítulo e é desenhada por baixo, 2 unidades para a esquerda.
# - O script (scripts/mapa.js) monta o mapa como TÍTULO (com a palavra-chave CHAVE) e o fundo como SUBTÍTULO
#   (com a palavra-chave FUNDO).
# - ui/hud_screen.json: o título normal do jogo fica escondido quando tem a CHAVE, e dois textos novos no canto
#   guardam o último mapa e o último fundo (mesmo quando aparece um título de verdade, como o nome de um chefão).
import json, math, os, random
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
CHAVE = 'olimpomapa'
FUNDO = 'olimpofundo'
LADO = 21          # 21 x 21 quadradinhos (redondo)
BLOCOS = 2         # cada quadradinho = 2 x 2 blocos (vê 21 blocos em volta)
ESCALA = 0.5       # tamanho na tela: ~a mesma altura do mapa de antes (que o usuário achou bom)
LARG, ALT = 9, 10  # tamanho de cada quadradinho dentro da célula de 16x16 (+1 de espaço do jogo na largura)
DESLOCA = 2        # o fundo vai 2 unidades para a esquerda (tapa o espaço entre as letras)
NV = 2             # desenhos diferentes de cada terreno (para não ficar repetido)

# tipos de terreno: (nome, cor) — os novos vão no fim para não mudar os números dos antigos
TIPOS = [
    ('grama', '#62a03e'), ('folhas', '#3a7029'), ('agua', '#3a6bcf'), ('agua_funda', '#28489e'),
    ('areia', '#dccb8c'), ('pedra', '#8b8b88'), ('terra', '#865837'), ('neve', '#f2f6fb'),
    ('gelo', '#98bff0'), ('lava', '#e8651a'), ('netherrack', '#7a2420'), ('madeira', '#8a6038'),
    ('marmore', '#e9e3d6'), ('terracota', '#b0603c'), ('cascalho', '#9d968a'), ('caminho', '#b3925a'),
    ('micelio', '#7e6a8a'), ('almas', '#5a4636'), ('basalto', '#46444a'), ('carmesim', '#9a2626'),
    ('distorcido', '#16868a'), ('end', '#dedca0'), ('obsidiana', '#22172c'), ('vazio', '#141414'),
    ('ouro', '#f0bf2e'), ('plantacao', '#b9a43a'), ('parede', '#353535'), ('construcao', '#b0aea8'),
    ('folhas_claras', '#5c8c36'), ('folhas_escuras', '#28502c'), ('cerejeira', '#e3a2c4'),
    ('areia_vermelha', '#c06a30'), ('barro', '#3f3a36'), ('argila', '#9ea3ae'),
]
NT = len(TIPOS)
ICONES = ['eu0', 'eu1', 'eu2', 'eu3', 'eu4', 'eu5', 'eu6', 'eu7', 'monstro', 'chefe', 'jogador', 'montaria', 'templo',
          'seta0', 'seta1', 'seta2', 'seta3', 'seta4', 'seta5', 'seta6', 'seta7',
          'covil', 'cseta0', 'cseta1', 'cseta2', 'cseta3', 'cseta4', 'cseta5', 'cseta6', 'cseta7',
          # templos dos Três Grandes (21/12): Mar (Poseidon), Submundo (Hades, no Nether) e Céu (Zeus, no End)
          'mar', 'submundo', 'ceu'] + [f'{k}seta{d}' for k in 'msu' for d in range(8)] + \
         ['arena'] + [f'aseta{d}' for d in range(8)]   # Coliseu da Arena com ondas (21/12), no fim para não mudar os números
PECAS = ['vazio', 'aro', 'N', 'S', 'L', 'O', 'sol', 'lua']
TERRENO = 0xE200                    # terreno: TERRENO + (tipo*3 + tom)*NV + desenho
ICONE = 0xE300                      # ícone: ICONE + ícone*NT + tipo
PAG_PECAS = ((ICONE + len(ICONES) * NT - 1) >> 8) + 1   # página das peças soltas (logo depois dos ícones)
assert NT * 3 * NV <= 256 and PAG_PECAS < 0xF0
# cor das setas de cada lugar: (escuro, claro)
SETAS = {'seta': ((60, 36, 0), (255, 210, 60)), 'cseta': ((60, 0, 0), (240, 60, 50)), 'mseta': ((0, 30, 70), (70, 180, 255)),
         'sseta': ((30, 0, 50), (190, 100, 255)), 'useta': ((70, 70, 90), (255, 255, 235)), 'aseta': ((80, 36, 0), (245, 150, 55))}
# direções (0 = leste/direita, 2 = sul/baixo, 4 = oeste/esquerda, 6 = norte/cima), como na tela


def hx(h): h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
def mul(c, f): return tuple(max(0, min(255, int(round(v * f)))) for v in c[:3])
def mistura(a, b, t): return tuple(int(round(x + (y - x) * t)) for x, y in zip(a[:3], b[:3]))


TONS = (0.8, 1.0, 1.16)  # mais baixo que o vizinho do norte, igual, mais alto (como o mapa do jogo)


def cor_tipo(t, tom=1):
    nome, c = TIPOS[t]
    c = hx(c)
    if nome in ('vazio', 'agua', 'agua_funda'): return c
    return mul(c, TONS[tom])


# ------------------------------------------------------------------ terreno desenhado
def desenho(t, tom, v):
    """Um quadradinho de terreno (LARG x ALT+1, opaco) com desenho do tipo: copas de árvore vistas de cima,
    ondinhas na água, grãos na areia, rachaduras na pedra..."""
    nome = TIPOS[t][0]
    base = cor_tipo(t, tom)
    W, H = LARG, ALT + 1
    rnd = random.Random(t * 1000 + tom * 10 + v)
    im = Image.new('RGBA', (W, H), base + (255,))
    px = im.load()

    def ponto(x, y, f=None, cor=None):
        if 0 <= x < W and 0 <= y < H:
            px[x, y] = (cor if cor else mul(px[x, y], f)) + (255,)

    def grao(n, lo, hi):
        for _ in range(n): ponto(rnd.randrange(W), rnd.randrange(H), rnd.uniform(lo, hi))

    def ruido(j):
        for y in range(H):
            for x in range(W): ponto(x, y, 1 + rnd.uniform(-j, j))

    def copa(cx, cy, r, cor, claro=1.28, escuro=0.62):
        for y in range(H):
            for x in range(W):
                d = math.hypot(x - cx, y - cy)
                if d <= r:
                    k = (x - cx) * 0.6 + (y - cy) * 0.8  # luz de cima à esquerda
                    f = claro if (k < -r * 0.45 and d < r * 0.8) else (escuro if (k > r * 0.5 or d > r - 0.6) else 1.0)
                    ponto(x, y, cor=mul(cor, f * rnd.uniform(0.95, 1.05)))

    if nome in ('folhas', 'folhas_claras', 'folhas_escuras', 'cerejeira'):
        im.paste(mul(base, 0.62) + (255,), (0, 0, W, H))
        copas = [(2.2, 2.6, 2.9), (6.6, 4.4, 3.0), (3.0, 8.4, 2.8), (7.6, 9.4, 2.4)] if v == 0 else \
                [(6.4, 2.2, 2.8), (2.0, 5.0, 3.0), (6.8, 7.6, 2.9), (1.8, 10.0, 2.3)]
        for cx, cy, r in copas: copa(cx, cy, r, base)
        if nome == 'cerejeira': grao(4, 1.15, 1.25)
    elif nome in ('agua', 'agua_funda'):
        ruido(0.025)
        k = 1.16 if nome == 'agua' else 1.1
        for (x0, y0, n) in ([(1, 2, 3), (5, 6, 3), (2, 9, 2)] if v == 0 else [(4, 1, 3), (0, 5, 3), (5, 9, 3)]):
            for i in range(n): ponto(x0 + i, y0, k)
            ponto(x0 + n, y0 + 1, 0.94)
    elif nome == 'lava':
        ruido(0.05)
        for _ in range(3):
            cx, cy = rnd.uniform(1, 8), rnd.uniform(1, 10)
            for y in range(H):
                for x in range(W):
                    if math.hypot(x - cx, y - cy) < 1.6: ponto(x, y, cor=(255, 214, 70))
        for _ in range(5): ponto(rnd.randrange(W), rnd.randrange(H), cor=mul(base, 0.55))
    elif nome in ('pedra', 'parede', 'basalto', 'obsidiana'):
        ruido(0.07)
        x, y = rnd.randrange(1, 7), rnd.randrange(1, 8)
        for _ in range(4):  # rachadura
            ponto(x, y, 0.72); x += rnd.choice((0, 1)); y += 1
        if nome == 'basalto':
            for x in range(0, W, 3):
                for y in range(H): ponto(x, y, 0.85)
        if nome == 'obsidiana': ponto(rnd.randrange(W), rnd.randrange(H), cor=(120, 80, 170))
    elif nome == 'madeira':
        for y in range(H):
            for x in range(W): ponto(x, y, 0.8 if y % 3 == 2 else 1 + rnd.uniform(-0.04, 0.04))
    elif nome == 'marmore':
        ruido(0.02)
        x0 = rnd.randrange(0, 4)
        for y in range(H): ponto(x0 + y // 2, y, 0.9)
    elif nome == 'plantacao':
        solo = hx('#6e4a2c') if tom == 1 else mul(hx('#6e4a2c'), TONS[tom])
        for x in range(W):
            for y in range(H):
                ponto(x, y, cor=mul(base if x % 3 != 2 else solo, rnd.uniform(0.93, 1.07)))
    elif nome == 'construcao':
        for y in range(H):
            for x in range(W): ponto(x, y, 0.84 if (x + y + v) % 4 == 0 else 1.0)
    elif nome in ('carmesim', 'distorcido'):
        ruido(0.08)
        for _ in range(2):
            cx, cy = rnd.uniform(1.5, 7.5), rnd.uniform(1.5, 9.5)
            copa(cx, cy, 1.7, mul(base, 1.25), 1.2, 0.7)
    elif nome == 'neve':
        ruido(0.015)
        for _ in range(4): ponto(rnd.randrange(W), rnd.randrange(H), cor=mistura(base, (175, 200, 235), 0.35))
    elif nome == 'gelo':
        ruido(0.02)
        for i in range(5): ponto(1 + i + v, 7 - i, cor=mistura(base, (255, 255, 255), 0.6))
    elif nome == 'ouro':
        for i in range(W): ponto(i, i // 1 + 1, cor=mistura(base, (255, 250, 210), 0.6))
        ruido(0.03)
    elif nome == 'vazio':
        pass
    elif nome == 'cascalho':
        ruido(0.16)
    elif nome == 'almas':
        ruido(0.1)
        for _ in range(2):
            x, y = rnd.randrange(1, 7), rnd.randrange(1, 9)
            ponto(x, y, 0.6); ponto(x + 2, y, 0.6); ponto(x + 1, y + 2, 0.65)
    elif nome == 'grama':
        ruido(0.06)
        grao(7, 1.12, 1.22); grao(6, 0.8, 0.88)
    else:  # areia, terra, terracota, caminho, micelio, end, netherrack, areia_vermelha, barro, argila
        ruido({'areia': 0.04, 'terra': 0.08, 'netherrack': 0.1, 'end': 0.05, 'micelio': 0.08, 'barro': 0.06}.get(nome, 0.05))
        grao(5, 1.07, 1.14); grao(5, 0.86, 0.93)
    return im


def celula_vazia():
    return Image.new('RGBA', (16, 16), (0, 0, 0, 0))


def no_canto(im):
    """Pontinhos quase invisíveis (alfa 4) nas pontas de cima: o jogo mede a largura da letra pelos pixels
    que não são transparentes, e assim todas as peças ficam com 9 de largura e o mapa alinhado."""
    for x in (0, LARG - 1):
        if im.getpixel((x, 0))[3] == 0: im.putpixel((x, 0), (0, 0, 0, 4))
    return im


# ------------------------------------------------------------------ ícones (desenhados 4x maiores e reduzidos)
Q = 4


def seta(d, ponta, larg, rabo, cx=4.5, cy=5.0):
    a = d * math.pi / 4
    pts = [(ponta, 0), (-rabo, larg), (-rabo * 0.45, 0), (-rabo, -larg)]
    return [((cx + x * math.cos(a) - y * math.sin(a)) * Q, (cy + x * math.sin(a) + y * math.cos(a)) * Q) for x, y in pts]


def bola(dr, cx, cy, r, cor):
    dr.ellipse(((cx - r) * Q, (cy - r) * Q, (cx + r) * Q, (cy + r) * Q), fill=cor)


def retangulo(dr, x0, y0, x1, y1, cor):
    dr.rectangle((x0 * Q, y0 * Q, x1 * Q - 1, y1 * Q - 1), fill=cor)


def templinho(dr, cor, esc, colunas=3):
    retangulo(dr, 0, 0.5, 9, 10, esc)
    dr.polygon([(0.6 * Q, 3.4 * Q), (4.5 * Q, 0.9 * Q), (8.4 * Q, 3.4 * Q)], fill=cor)
    retangulo(dr, 0.8, 3.8, 8.2, 4.6, cor)
    xs = [1.3, 4.0, 6.7] if colunas == 3 else [1.3, 6.7]
    for x in xs: retangulo(dr, x, 5.0, x + 1.0, 8.4, cor)
    retangulo(dr, 0.6, 8.6, 8.4, 9.6, cor)


def desenha_icone(nome):
    big = Image.new('RGBA', (LARG * Q, (ALT + 1) * Q), (0, 0, 0, 0))
    dr = ImageDraw.Draw(big)
    if nome.startswith('eu'):
        d = int(nome[2])
        dr.polygon(seta(d, 5.0, 4.2, 4.2), fill=(15, 15, 15, 255))
        dr.polygon(seta(d, 3.7, 2.9, 3.0), fill=(255, 255, 255, 255))
    elif nome[:-1] in SETAS:  # setas na borda: dourada (Monte), vermelha (covil), azul (Mar), roxa (Submundo), branca (Céu)
        esc, clara = SETAS[nome[:-1]]
        d = int(nome[-1])
        dr.polygon(seta(d, 5.0, 4.0, 4.0), fill=esc + (255,))
        dr.polygon(seta(d, 3.6, 2.7, 2.8), fill=clara + (255,))
    elif nome in ('mar', 'submundo', 'ceu'):
        cor, esc = {'mar': ((70, 180, 255), (0, 30, 70)), 'submundo': ((190, 100, 255), (30, 0, 50)), 'ceu': ((255, 255, 235), (70, 70, 90))}[nome]
        templinho(dr, cor + (255,), esc + (255,), colunas=2)
        sim = {'mar': (255, 255, 255), 'submundo': (120, 255, 160), 'ceu': (255, 215, 40)}[nome]
        retangulo(dr, 4.0, 5.0, 5.0, 8.4, sim + (255,))
    elif nome == 'arena':  # Coliseu visto de cima: anel de arcos laranja, areia no meio
        dr.ellipse((0.2 * Q, 1.0 * Q, 8.8 * Q, 9.2 * Q), fill=(80, 36, 0, 255))
        dr.ellipse((0.9 * Q, 1.7 * Q, 8.1 * Q, 8.5 * Q), fill=(245, 150, 55, 255))
        dr.ellipse((2.4 * Q, 3.2 * Q, 6.6 * Q, 7.0 * Q), fill=(80, 36, 0, 255))
        dr.ellipse((2.9 * Q, 3.7 * Q, 6.1 * Q, 6.5 * Q), fill=(250, 232, 170, 255))
        for k in range(8):
            a = k * math.pi / 4
            bola(dr, 4.5 + math.cos(a) * 3.3, 5.1 + math.sin(a) * 3.3, 0.45, (80, 36, 0, 255))
    elif nome == 'templo':
        templinho(dr, (255, 205, 50, 255), (70, 45, 0, 255))
    elif nome == 'covil':  # escudo vermelho com espadas cruzadas
        retangulo(dr, 0.5, 0.5, 8.5, 9.5, (60, 0, 0, 255))
        retangulo(dr, 1.2, 1.2, 7.8, 8.8, (200, 40, 35, 255))
        dr.line([(2.2 * Q, 2.4 * Q), (6.8 * Q, 7.6 * Q)], fill=(255, 255, 255, 255), width=Q + 1)
        dr.line([(6.8 * Q, 2.4 * Q), (2.2 * Q, 7.6 * Q)], fill=(255, 255, 255, 255), width=Q + 1)
    elif nome == 'monstro':
        bola(dr, 4.5, 5.0, 3.6, (40, 0, 0, 255)); bola(dr, 4.5, 5.0, 2.8, (235, 40, 40, 255))
        bola(dr, 3.6, 4.1, 0.8, (255, 170, 170, 255))
    elif nome == 'chefe':  # caveira roxa
        retangulo(dr, 0, 0.5, 9, 10, (30, 0, 40, 255))
        dr.ellipse((1.0 * Q, 1.0 * Q, 8.0 * Q, 7.4 * Q), fill=(190, 90, 240, 255))
        retangulo(dr, 2.8, 6.4, 6.2, 9.0, (190, 90, 240, 255))
        retangulo(dr, 2.2, 3.4, 4.0, 5.2, (30, 0, 40, 255)); retangulo(dr, 5.0, 3.4, 6.8, 5.2, (30, 0, 40, 255))
    elif nome == 'jogador':
        bola(dr, 4.5, 5.0, 3.6, (255, 255, 255, 255)); bola(dr, 4.5, 5.0, 2.7, (40, 120, 255, 255))
    elif nome == 'montaria':
        bola(dr, 4.5, 5.0, 3.6, (200, 150, 30, 255)); bola(dr, 4.5, 5.0, 2.7, (255, 255, 255, 255))
    return big.resize((LARG, ALT + 1), Image.LANCZOS)


LETRA = {  # letras 5x7 (N, S, L, O)
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
}


def peca(nome):
    """Peça solta (vazio, aro, letras, sol, lua) numa célula 16x16, usando só a parte de cima (9 x 10)."""
    big = Image.new('RGBA', (LARG * Q, ALT * Q), (0, 0, 0, 0))
    dr = ImageDraw.Draw(big)
    ouro, esc = (255, 205, 50, 255), (60, 38, 0, 255)
    if nome == 'aro':  # conta dourada do aro
        bola(dr, 4.5, 5.0, 2.6, esc); bola(dr, 4.5, 5.0, 1.9, ouro); bola(dr, 3.9, 4.4, 0.6, (255, 245, 190, 255))
    elif nome in LETRA:
        bola(dr, 4.5, 5.0, 4.5, esc); bola(dr, 4.5, 5.0, 3.9, (125, 82, 12, 255))
    elif nome == 'sol':
        for k in range(8):
            a = k * math.pi / 4
            dr.line([((4.5 + 2.6 * math.cos(a)) * Q, (5 + 2.6 * math.sin(a)) * Q), ((4.5 + 4.2 * math.cos(a)) * Q, (5 + 4.2 * math.sin(a)) * Q)],
                    fill=(255, 190, 30, 255), width=Q)
        bola(dr, 4.5, 5.0, 2.2, (255, 230, 60, 255))
    elif nome == 'lua':
        bola(dr, 4.5, 5.0, 3.6, (225, 230, 255, 255))
        bola(dr, 6.4, 3.6, 3.2, (0, 0, 0, 0))
    im = celula_vazia()
    im.alpha_composite(big.resize((LARG, ALT), Image.LANCZOS))
    if nome in LETRA:
        for y, linha in enumerate(LETRA[nome]):
            for x, b in enumerate(linha):
                if b == '1': im.putpixel((2 + x, 2 + y), (255, 232, 130, 255))
    return no_canto(im)


# ------------------------------------------------------------------ folhas de letras
def glifos(fontdir):
    """Escreve as folhas de letras do mapa (256x256, células de 16x16)."""
    os.makedirs(fontdir, exist_ok=True)
    ultima = (ICONE + len(ICONES) * NT - 1) >> 8
    pag = {k: Image.new('RGBA', (256, 256), (0, 0, 0, 0)) for k in range(TERRENO >> 8, ultima + 1)}

    def pos(code):
        p = pag[code >> 8]; i = code & 0xFF
        return p, ((i % 16) * 16, (i // 16) * 16)

    base1 = {}
    for t in range(NT):
        for tom in range(3):
            for v in range(NV):
                d = desenho(t, tom, v)
                if tom == 1 and v == 0: base1[t] = d
                p, xy = pos(TERRENO + (t * 3 + tom) * NV + v)
                p.paste(d, xy)
    for i, nome in enumerate(ICONES):
        ic = desenha_icone(nome)
        for t in range(NT):
            cel = base1[t].copy()
            cel.alpha_composite(ic)
            p, xy = pos(ICONE + i * NT + t)
            p.paste(cel, xy)
    pg = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    for i, nome in enumerate(PECAS):
        pg.paste(peca(nome), ((i % 16) * 16, (i // 16) * 16))
    pag[PAG_PECAS] = pg
    for k, im in pag.items():
        im.save(f'{fontdir}/glyph_{k:02X}.png')
    return pag


# ------------------------------------------------------------------ tela (HUD)
def guarda(nome_bag, binding, chave_var):
    """Painelzinho que guarda o último texto que tinha a palavra-chave (mesmo quando chega um título de verdade)."""
    return {
        'type': 'panel', 'size': [0, 0],
        'property_bag': {nome_bag: ''},
        'bindings': [
            {'binding_name': binding},
            {'binding_name': binding, 'binding_name_override': nome_bag, 'binding_condition': 'visibility_changed'},
            {'binding_type': 'view',
             'source_property_name': f'(not ({binding} = {nome_bag}) and not (({binding} - {chave_var}) = {binding}))',
             'target_property_name': '#visible'},
        ],
    }


def rotulo(chave_var, chave, dados, nome_bag, layer, offset):
    return {
        'type': 'label', chave_var: chave,
        'anchor_from': 'top_middle', 'anchor_to': 'top_middle', 'offset': offset, 'layer': layer,
        'size': ['default', 'default'],
        'text': '#text', 'color': [1.0, 1.0, 1.0],
        'font_size': 'normal', 'font_scale_factor': ESCALA,
        'shadow': False, 'localize': False, 'enable_profanity_filter': False,
        'text_alignment': 'center',
        'controls': [{f'dados@hud.{dados}': {}}],
        'bindings': [{'binding_type': 'view', 'source_control_name': 'dados',
                      'source_property_name': f'({nome_bag} - {chave_var})', 'target_property_name': '#text'}],
    }


def hud(uidir):
    """ui/hud_screen.json: mini mapa no canto (mapa por cima do fundo) + título normal escondido quando é o mapa."""
    os.makedirs(uidir, exist_ok=True)
    titulo = json.load(open(os.path.join(HERE, 'hud_titulo_vanilla.json'), encoding='utf-8'))  # partes do título do jogo
    for c in titulo:
        nome, el = next(iter(c.items()))
        assert nome in ('title_frame', 'subtitle_frame')
        el['$olimpo_chave'] = CHAVE
        sem_mapa = '((#hud_title_text_string - $olimpo_chave) = #hud_title_text_string)'
        el['bindings'] = [{'binding_name': '#hud_title_text_string'}]
        if nome == 'subtitle_frame':  # o subtítulo também some quando ainda é o fundo do mapa
            el['$olimpo_fundo'] = FUNDO
            el['bindings'].append({'binding_name': '#hud_subtitle_text_string'})
            sem_mapa = f'({sem_mapa} and ((#hud_subtitle_text_string - $olimpo_fundo) = #hud_subtitle_text_string))'
        el['bindings'].append({'binding_type': 'view', 'source_property_name': sem_mapa, 'target_property_name': '#visible'})
    linhas = LADO + 2
    larg = round(linhas * (LARG + 1) * ESCALA + 6)
    tela = {
        'namespace': 'hud',
        'olimpo_mapa_dados': guarda('#mapa_salvo', '#hud_title_text_string', '$olimpo_chave'),
        'olimpo_fundo_dados': guarda('#fundo_salvo', '#hud_subtitle_text_string', '$olimpo_fundo'),
        'olimpo_mini_mapa': {
            'type': 'panel', 'size': [larg, round(linhas * ALT * ESCALA + 50)],
            'anchor_from': 'top_right', 'anchor_to': 'top_right', 'offset': [-2, 2],  # bem no canto de cima (pedido do usuário)
            'layer': 20,
            'controls': [{'fundo@hud.olimpo_fundo_texto': {}}, {'mapa@hud.olimpo_mapa_texto': {}}],
        },
        # o fundo (só terreno) vai por baixo, um pouquinho para a esquerda: tapa o espaço entre as letras
        'olimpo_fundo_texto': rotulo('$olimpo_fundo', FUNDO, 'olimpo_fundo_dados', '#fundo_salvo', 1, [round(-DESLOCA * ESCALA, 3), 0]),
        'olimpo_mapa_texto': rotulo('$olimpo_chave', CHAVE, 'olimpo_mapa_dados', '#mapa_salvo', 2, [0, 0]),
        'root_panel': {'modifications': [{'array_name': 'controls', 'operation': 'insert_back',
                                          'value': [{'olimpo_mini_mapa@hud.olimpo_mini_mapa': {}}]}]},
        'hud_title_text': {'controls': titulo},
    }
    with open(f'{uidir}/hud_screen.json', 'w', encoding='utf-8') as f:
        json.dump(tela, f, indent=1, ensure_ascii=False)


def dados_js(caminho):
    """Mesma tabela de tipos e ícones para o script."""
    with open(caminho, 'w', encoding='utf-8') as f:
        f.write('// Gerado por gen/mini_mapa.py: não editar à mão.\n')
        f.write(f"export const CHAVE = '{CHAVE}';\nexport const FUNDO = '{FUNDO}';\n")
        f.write(f'export const LADO = {LADO};\nexport const BLOCOS = {BLOCOS};\nexport const NV = {NV};\n')
        f.write('export const TIPOS = ' + json.dumps([n for n, _ in TIPOS]) + ';\n')
        f.write('export const ICONES = ' + json.dumps(ICONES) + ';\n')
        f.write('export const PECAS = ' + json.dumps(PECAS) + ';\n')
        f.write(f'export const TERRENO = 0x{TERRENO:X};\nexport const ICONE = 0x{ICONE:X};\n')
        f.write(f'export const PAG_PECAS = 0x{PAG_PECAS:X}00;\n')


def build(rp, scripts_dir):
    glifos(f'{rp}/font')
    hud(f'{rp}/ui')
    dados_js(os.path.join(scripts_dir, 'mapa_dados.js'))


if __name__ == '__main__':
    import sys
    out = sys.argv[1]
    glifos(out)
    print('ok')
