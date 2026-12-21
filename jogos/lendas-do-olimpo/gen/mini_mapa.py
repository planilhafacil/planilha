# Mini mapa de quadradinhos (canto de cima, à direita).
#
# Como funciona:
# - Cada quadradinho do mapa é uma "letra" de uma fonte nossa (font/glyph_E2.png ... glyph_E5.png).
#   E2xx = só a cor do terreno (3 tons: mais baixo, igual, mais alto).
#   E3xx..EAxx = terreno com um ícone em cima (você, monstro, chefão, jogador, montaria, templos, setas).
#   EBxx = peças soltas: vazio (fora do círculo), aro dourado, letras N/S/L/O, sol e lua.
# - O mapa é REDONDO (pedido de 21/12): o que fica fora do círculo é a letra "vazio", em volta vai o aro dourado
#   com N, S, L e O; embaixo, a sua posição (X Y Z) e o sol ou a lua.
# - O script (scripts/mapa.js) monta o mapa como texto e manda como TÍTULO, com a palavra-chave CHAVE.
# - ui/hud_screen.json: o título normal do jogo fica escondido quando tem a CHAVE, e um texto novo no canto
#   guarda o último mapa (mesmo quando aparece um título de verdade, como o nome de um chefão).
import json, math, os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
CHAVE = 'olimpomapa'
LADO = 17          # 17 x 17 quadradinhos
BLOCOS = 3         # cada quadradinho = 3 x 3 blocos (vê 25 blocos em volta)
ESCALA = 0.55      # tamanho do mapa na tela (era 0,35; o usuário pediu maior em 21/12, e depois 'um pouco maior')

# tipos de terreno: (nome, cor)
TIPOS = [
    ('grama', '#6fae46'), ('folhas', '#3f7a2c'), ('agua', '#3b6fd6'), ('agua_funda', '#2a4ea8'),
    ('areia', '#e3cf8e'), ('pedra', '#8f8f8f'), ('terra', '#8e5a3a'), ('neve', '#f4f8fc'),
    ('gelo', '#9cc4f4'), ('lava', '#f07020'), ('netherrack', '#7a2420'), ('madeira', '#8a6038'),
    ('marmore', '#ece6da'), ('terracota', '#b5603a'), ('cascalho', '#a49c8e'), ('caminho', '#b8955a'),
    ('micelio', '#7e6a8a'), ('almas', '#5a4636'), ('basalto', '#3e3c3c'), ('carmesim', '#a02424'),
    ('distorcido', '#178a8e'), ('end', '#e4e4a4'), ('obsidiana', '#24182e'), ('vazio', '#141414'),
    ('ouro', '#f2c230'), ('plantacao', '#c7b03a'), ('parede', '#333333'), ('construcao', '#b4b4b4'),
]
ICONES = ['eu0', 'eu1', 'eu2', 'eu3', 'eu4', 'eu5', 'eu6', 'eu7', 'monstro', 'chefe', 'jogador', 'montaria', 'templo',
          'seta0', 'seta1', 'seta2', 'seta3', 'seta4', 'seta5', 'seta6', 'seta7',
          'covil', 'cseta0', 'cseta1', 'cseta2', 'cseta3', 'cseta4', 'cseta5', 'cseta6', 'cseta7',
          # templos dos Três Grandes (21/12): Mar (Poseidon), Submundo (Hades, no Nether) e Céu (Zeus, no End)
          'mar', 'submundo', 'ceu'] + [f'{k}seta{d}' for k in 'msu' for d in range(8)]
# peças soltas (sem terreno embaixo), na página EB
PECAS = ['vazio', 'aro', 'N', 'S', 'L', 'O', 'sol', 'lua']
PAG_PECAS = 0xEB
# cor das setas de cada lugar: (escuro, claro)
SETAS = {'seta': ((60, 36, 0), (255, 210, 60)), 'cseta': ((60, 0, 0), (240, 60, 50)), 'mseta': ((0, 30, 70), (70, 180, 255)),
         'sseta': ((30, 0, 50), (190, 100, 255)), 'useta': ((70, 70, 90), (255, 255, 235))}
# direções (0 = leste/direita, 2 = sul/baixo, 4 = oeste/esquerda, 6 = norte/cima), como na tela


def hx(h): h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
def mul(c, f): return tuple(max(0, min(255, int(round(v * f)))) for v in c[:3])


TONS = (0.78, 1.0, 1.18)  # mais baixo que o vizinho do norte, igual, mais alto


def cor_tipo(t, tom=1):
    nome, c = TIPOS[t]
    c = hx(c)
    if nome in ('vazio', 'agua', 'agua_funda'): return c
    return mul(c, TONS[tom])


def seta(d, ponta, larg, rabo):
    """Polígono de seta apontando para a direção d (0..7), centrado em 8,8 (célula 16x16)."""
    a = d * math.pi / 4
    pts = [(ponta, 0), (-rabo, larg), (-rabo * 0.45, 0), (-rabo, -larg)]
    return [(8 + x * math.cos(a) - y * math.sin(a), 8 + x * math.sin(a) + y * math.cos(a)) for x, y in pts]


def desenha_icone(dr, nome):
    if nome.startswith('eu'):
        p = seta(int(nome[2]), 7.2, 5.2, 6.0)
        dr.polygon(p, fill=(20, 20, 20))
        p2 = seta(int(nome[2]), 5.4, 3.6, 4.2)
        dr.polygon(p2, fill=(255, 255, 255))
    elif nome[:-1] in SETAS:  # setas na borda: dourada (Monte), vermelha (covil), azul (Mar), roxa (Submundo), branca (Céu)
        esc, clara = SETAS[nome[:-1]]
        dr.polygon(seta(int(nome[-1]), 7.2, 5.0, 5.6), fill=esc)
        dr.polygon(seta(int(nome[-1]), 5.4, 3.4, 4.0), fill=clara)
    elif nome in ('mar', 'submundo', 'ceu'):  # templinho com o símbolo do deus
        cor, esc = {'mar': ((70, 180, 255), (0, 30, 70)), 'submundo': ((190, 100, 255), (30, 0, 50)), 'ceu': ((255, 255, 235), (70, 70, 90))}[nome]
        dr.rectangle((0, 1, 15, 15), fill=esc)
        dr.polygon([(1, 5), (8, 1), (14, 5)], fill=cor)
        dr.rectangle((1, 6, 14, 6), fill=cor)
        for x in (2, 12): dr.rectangle((x, 7, x + 1, 12), fill=cor)
        dr.rectangle((1, 13, 14, 14), fill=cor)
        if nome == 'mar':  # tridente
            dr.line([(7, 8), (7, 12)], fill=(255, 255, 255)); dr.point([(5, 8), (9, 8), (5, 9), (9, 9), (6, 10), (8, 10)], fill=(255, 255, 255))
        elif nome == 'submundo':  # chama
            dr.polygon([(7, 7), (9, 10), (8, 12), (6, 12), (5, 10)], fill=(120, 255, 160))
        else:  # raio
            dr.line([(8, 7), (6, 10), (9, 10), (7, 13)], fill=(255, 215, 40), width=1)
    elif nome == 'covil':  # espadas cruzadas num escudo vermelho
        dr.rectangle((1, 1, 14, 14), fill=(60, 0, 0))
        dr.rectangle((2, 2, 13, 13), fill=(200, 40, 35))
        dr.line([(4, 4), (11, 11)], fill=(255, 255, 255), width=2)
        dr.line([(11, 4), (4, 11)], fill=(255, 255, 255), width=2)
        dr.point([(3, 12), (12, 12)], fill=(255, 210, 60))
    elif nome.startswith('seta'):
        p = seta(int(nome[4]), 7.2, 5.0, 5.6)
        dr.polygon(p, fill=(60, 36, 0))
        p2 = seta(int(nome[4]), 5.4, 3.4, 4.0)
        dr.polygon(p2, fill=(255, 210, 60))
    elif nome == 'monstro':
        dr.ellipse((3, 3, 12, 12), fill=(40, 0, 0))
        dr.ellipse((4, 4, 11, 11), fill=(235, 40, 40))
        dr.point([(6, 6)], fill=(255, 160, 160))
    elif nome == 'chefe':  # caveira roxa
        dr.rectangle((1, 1, 14, 14), fill=(30, 0, 40))
        dr.ellipse((2, 1, 13, 11), fill=(190, 90, 240))
        dr.rectangle((5, 10, 10, 13), fill=(190, 90, 240))
        dr.rectangle((4, 5, 6, 7), fill=(30, 0, 40)); dr.rectangle((9, 5, 11, 7), fill=(30, 0, 40))
        dr.point([(6, 12), (8, 12)], fill=(30, 0, 40))
    elif nome == 'jogador':
        dr.ellipse((3, 3, 12, 12), fill=(255, 255, 255))
        dr.ellipse((4, 4, 11, 11), fill=(40, 120, 255))
    elif nome == 'montaria':
        dr.ellipse((3, 3, 12, 12), fill=(200, 150, 30))
        dr.ellipse((4, 4, 11, 11), fill=(255, 255, 255))
    elif nome == 'templo':  # templo grego dourado
        ouro, esc = (255, 205, 50), (70, 45, 0)
        dr.rectangle((0, 1, 15, 15), fill=esc)
        dr.polygon([(1, 5), (8, 1), (14, 5)], fill=ouro)
        dr.rectangle((1, 6, 14, 6), fill=ouro)
        for x in (2, 5, 9, 12): dr.rectangle((x, 7, x + 1, 12), fill=ouro)
        dr.rectangle((1, 13, 14, 14), fill=ouro)


LETRA = {  # letras 5x7 (N, S, L, O)
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
}


def peca(nome):
    """Peça solta 16x16 (vazio, aro, letras, sol, lua). Os cantos de baixo têm um pontinho quase invisível
    para o jogo não encolher a letra (ele corta as colunas totalmente transparentes) e o mapa ficar alinhado."""
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    ouro, esc = (255, 205, 50, 255), (60, 38, 0, 255)
    if nome == 'aro':  # conta dourada do aro
        dr.ellipse((3, 3, 12, 12), fill=esc)
        dr.ellipse((4, 4, 11, 11), fill=ouro)
        dr.point([(6, 6), (7, 6), (6, 7)], fill=(255, 245, 190, 255))
    elif nome in LETRA:
        dr.ellipse((0, 0, 15, 15), fill=esc)
        dr.ellipse((1, 1, 14, 14), fill=(120, 80, 10, 255))
        le = Image.new('RGBA', (5, 7), (0, 0, 0, 0))
        for y, linha in enumerate(LETRA[nome]):
            for x, b in enumerate(linha):
                if b == '1': le.putpixel((x, y), (255, 232, 130, 255))
        le = le.resize((10, 12), Image.NEAREST)
        im.alpha_composite(le, (3, 2))
    elif nome == 'sol':
        for k in range(8):
            a = k * math.pi / 4
            dr.line([(8 + 4.5 * math.cos(a), 8 + 4.5 * math.sin(a)), (8 + 7.2 * math.cos(a), 8 + 7.2 * math.sin(a))], fill=(255, 190, 30, 255), width=2)
        dr.ellipse((4, 4, 11, 11), fill=(255, 230, 60, 255))
    elif nome == 'lua':
        dr.ellipse((2, 2, 13, 13), fill=(225, 230, 255, 255))
        dr.ellipse((5, 0, 16, 11), fill=(0, 0, 0, 0))
    im.putpixel((0, 15), (0, 0, 0, 4)) if im.getpixel((0, 15))[3] == 0 else None
    im.putpixel((15, 15), (0, 0, 0, 4)) if im.getpixel((15, 15))[3] == 0 else None
    return im


def glifos(fontdir):
    """Escreve as folhas de letras do mapa (256x256, células de 16x16)."""
    os.makedirs(fontdir, exist_ok=True)
    ultima = (0xE300 + len(ICONES) * 32 - 1) >> 8
    pag = {k: Image.new('RGBA', (256, 256), (0, 0, 0, 0)) for k in range(0xE2, ultima + 1)}

    def cel(code):
        p = pag[code >> 8]; i = code & 0xFF
        return p, (i % 16) * 16, (i // 16) * 16

    for t in range(len(TIPOS)):
        for tom in range(3):
            p, x0, y0 = cel(0xE200 + t * 3 + tom)
            ImageDraw.Draw(p).rectangle((x0, y0, x0 + 15, y0 + 15), fill=cor_tipo(t, tom) + (255,))
    for i, nome in enumerate(ICONES):
        ic = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
        desenha_icone(ImageDraw.Draw(ic), nome)
        for t in range(len(TIPOS)):
            cell = Image.new('RGBA', (16, 16), cor_tipo(t, 1) + (255,))
            cell.alpha_composite(ic)
            p, x0, y0 = cel(0xE300 + i * 32 + t)
            p.paste(cell, (x0, y0))
    pg = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    for i, nome in enumerate(PECAS):
        pg.paste(peca(nome), ((i % 16) * 16, (i // 16) * 16))
    pag[PAG_PECAS] = pg
    assert ultima < PAG_PECAS
    for k, im in pag.items():
        im.save(f'{fontdir}/glyph_{k:02X}.png')
    return pag


def hud(uidir):
    """ui/hud_screen.json: mini mapa no canto + título normal escondido quando é o mapa."""
    os.makedirs(uidir, exist_ok=True)
    titulo = json.load(open(os.path.join(HERE, 'hud_titulo_vanilla.json'), encoding='utf-8'))  # partes do título do jogo
    for c in titulo:
        nome, el = next(iter(c.items()))
        assert nome in ('title_frame', 'subtitle_frame')
        el['$olimpo_chave'] = CHAVE
        el['bindings'] = [
            {'binding_name': '#hud_title_text_string'},
            {'binding_type': 'view', 'source_property_name': '((#hud_title_text_string - $olimpo_chave) = #hud_title_text_string)',
             'target_property_name': '#visible'},
        ]
    dados = {
        'type': 'panel', 'size': [0, 0],
        'property_bag': {'#mapa_salvo': ''},
        'bindings': [
            {'binding_name': '#hud_title_text_string'},
            {'binding_name': '#hud_title_text_string', 'binding_name_override': '#mapa_salvo', 'binding_condition': 'visibility_changed'},
            {'binding_type': 'view',
             'source_property_name': '(not (#hud_title_text_string = #mapa_salvo) and not ((#hud_title_text_string - $olimpo_chave) = #hud_title_text_string))',
             'target_property_name': '#visible'},
        ],
    }
    mapa = {
        'type': 'label', '$olimpo_chave': CHAVE,
        'anchor_from': 'top_right', 'anchor_to': 'top_right',
        'size': ['default', 'default'],
        'text': '#text', 'color': [1.0, 1.0, 1.0],
        'font_size': 'normal', 'font_scale_factor': ESCALA,
        'shadow': False, 'localize': False, 'enable_profanity_filter': False,
        'text_alignment': 'center',
        'controls': [{'dados@hud.olimpo_mapa_dados': {}}],
        'bindings': [{'binding_type': 'view', 'source_control_name': 'dados',
                      'source_property_name': '(#mapa_salvo - $olimpo_chave)', 'target_property_name': '#text'}],
    }
    tela = {
        'namespace': 'hud',
        'olimpo_mapa_dados': dados,
        'olimpo_mini_mapa': {
            'type': 'panel', 'size': [200, 240],
            'anchor_from': 'top_right', 'anchor_to': 'top_right', 'offset': [-2, 2],  # bem no canto de cima (pedido do usuário)
            'layer': 20,
            'controls': [{'mapa@hud.olimpo_mapa_texto': {}}],
        },
        'olimpo_mapa_texto': mapa,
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
        f.write(f"export const CHAVE = '{CHAVE}';\n")
        f.write(f'export const LADO = {LADO};\nexport const BLOCOS = {BLOCOS};\n')
        f.write('export const TIPOS = ' + json.dumps([n for n, _ in TIPOS]) + ';\n')
        f.write('export const ICONES = ' + json.dumps(ICONES) + ';\n')
        f.write('export const PECAS = ' + json.dumps(PECAS) + ';\n')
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
