# Arena com ondas (Coliseu): as peças novas do pacote, todas feitas por código.
# - Altar da Arena (bloco): arenito com faixa grega, espadas cruzadas e louros; em cima o anel da arena.
# - Coroa de Louros (só para quem vence a onda 20): na cabeça, folhas verdes com fita dourada.
# - Espectador (a plateia): grego de toga, 6 roupas diferentes; fica parado, torce, aplaude ou vaia (o script escolhe).
# - Marca da onda: invisível, só para mostrar a barra "Onda 8 de 20 — 6 monstros" no alto da tela.
# - Letreiro: invisível, só o nome flutuando (placar dos recordes e o preço no altar).
# Os poderes e as ondas ficam em scripts/arena.js.
import os, math, random
from PIL import Image
from geo import Model, hexc
from build_bp import entity, itm

FV_BLOCO = '1.21.90'

# ------------------------------------------------------------------ plateia: 6 roupas (pele, cabelo, toga, faixa)
ROUPAS = [
    ('#e0b48c', '#3b2616', '#f2eee2', '#a3262a'),   # toga branca, faixa vermelha
    ('#c68c5c', '#1e1410', '#b8322e', '#e8c060'),   # toga vermelha, faixa dourada
    ('#f0c8a0', '#c89a4a', '#3d64b0', '#f2eee2'),   # toga azul
    ('#a8704a', '#140c08', '#e2c25a', '#6b4423'),   # toga amarela
    ('#d9a47a', '#6a3a1e', '#4f8a3c', '#f2eee2'),   # toga verde
    ('#8a5a3a', '#2a1a10', '#7a3a8a', '#e8c060'),   # toga roxa
]
OLHO = '#1e1a18'


def espectador(cor):
    pele, cabelo, toga, faixa = cor
    m = Model('geometry.olimpo.espectador', 64)
    m.bone('root', [0, 0, 0])
    b = m.bone('body', [0, 12, 0], 'root')
    # tronco com a toga: faixa caindo do ombro esquerdo até a cintura
    b.add([-4, 12, -2], [8, 12, 4], toga, 'cloth', decor={'north': [(5, 0, 2, 2, faixa), (4, 2, 2, 2, faixa), (3, 4, 2, 2, faixa), (2, 6, 2, 2, faixa),
                                                                   (1, 8, 2, 2, faixa), (0, 10, 8, 1, faixa)],
                                                        'south': [(1, 0, 2, 2, faixa), (2, 2, 2, 2, faixa), (3, 4, 2, 2, faixa), (4, 6, 2, 2, faixa),
                                                                  (5, 8, 2, 2, faixa), (0, 10, 8, 1, faixa)]})
    # saia da toga (cobre o alto das pernas)
    b.add([-4.5, 5, -2.5], [9, 8, 5], toga, 'cloth', decor={'all': [(0, 6, 9, 1, faixa)]})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], pele, 'pele', decor={'north': [(1, 4, 2, 1, '#f4f0e8'), (2, 4, 1, 1, OLHO), (5, 4, 2, 1, '#f4f0e8'), (5, 4, 1, 1, OLHO),
                                                                (3, 5, 2, 1, pele), (3, 6, 2, 1, '#9a4a3a')]})
    h.add([-4, 30, -4], [8, 2, 8], cabelo, 'fur', inflate=.35)
    h.add([-4, 25, 2], [8, 5, 2], cabelo, 'fur', inflate=.3)
    for nome, x, piv in (('right_arm', -7, -5), ('left_arm', 4, 5)):
        a = m.bone(nome, [piv, 22, 0], 'body')
        a.add([x, 12, -1.5], [3, 12, 3], pele, 'pele')
        a.add([x, 19, -1.5], [3, 5, 3], toga, 'cloth', inflate=.25)
    for nome, x in (('right_leg', -3.5), ('left_leg', 0.5)):
        l = m.bone(nome, [x + 1.5, 12, 0], 'body')
        l.add([x, 0, -1.5], [3, 12, 3], pele, 'pele')
        l.add([x, 0, -1.5], [3, 2, 3], '#6b4423', 'cloth', inflate=.15)   # sandália
    return m


def anims_espectador():
    t = 'query.life_time'
    f = 'variable.fase'
    return {'format_version': '1.8.0', 'animations': {
        # parado: respira, balança de leve e olha em volta
        'animation.olimpo.espectador.parado': {'loop': True, 'bones': {
            'body': {'rotation': [0, 0, f'math.sin({t} * 50 + {f}) * 1.5']},
            'right_arm': {'rotation': [f'math.sin({t} * 70 + {f}) * 4', 0, -3]},
            'left_arm': {'rotation': [f'-math.sin({t} * 70 + {f}) * 4', 0, 3]},
            'head': {'rotation': [f'math.sin({t} * 33 + {f}) * 4', f'math.sin({t} * 21 + {f} * 2) * 18', 0]}}},
        # torce: braços para cima, acenando, e pulinhos
        'animation.olimpo.espectador.torce': {'loop': True, 'bones': {
            'root': {'position': [0, f'math.abs(math.sin({t} * 300 + {f})) * 2.2', 0]},
            'right_arm': {'rotation': [f'-172 + math.sin({t} * 600 + {f}) * 8', 0, f'-26 - math.sin({t} * 700 + {f}) * 12']},
            'left_arm': {'rotation': [f'-172 + math.cos({t} * 600 + {f}) * 8', 0, f'26 + math.sin({t} * 700 + {f}) * 12']},
            'head': {'rotation': [-14, 0, 0]}}},
        # aplaude: braços para frente batendo palma
        'animation.olimpo.espectador.aplaude': {'loop': True, 'bones': {
            'right_arm': {'rotation': [-72, f'-8 - math.sin({t} * 1300 + {f}) * 8', 0]},
            'left_arm': {'rotation': [-72, f'8 + math.sin({t} * 1300 + {f}) * 8', 0]},
            'body': {'rotation': [f'math.sin({t} * 650 + {f}) * 2', 0, 0]},
            'head': {'rotation': [-6, 0, 0]}}},
        # vaia: braços cruzados e balança a cabeça
        'animation.olimpo.espectador.vaia': {'loop': True, 'bones': {
            'right_arm': {'rotation': [-58, -38, 0]},
            'left_arm': {'rotation': [-50, 36, 0]},
            'head': {'rotation': [8, f'math.sin({t} * 500 + {f}) * 24', 0]}}},
    }}


def textura_vazia(caminho):
    Image.new('RGBA', (16, 16), (0, 0, 0, 0)).save(caminho)


# ------------------------------------------------------------------ desenhos (16x16)
OURO = '#e2b23a'; OURO2 = '#fff0a0'; OURO3 = '#8a6a1a'
VERDE = '#4f8a3c'; VERDE2 = '#7ab84a'; VERDE3 = '#2a5a24'


def _arenito(r):
    im = Image.new('RGBA', (16, 16)); px = im.load()
    for y in range(16):
        for x in range(16):
            v = r.random() * 0.08 + 0.96
            c = hexc('#e8d49a' if (y % 8 != 7 and (x + (4 if y // 8 else 0)) % 8 != 7) else '#c4ad6e')
            px[x, y] = tuple(int(min(255, k * v)) for k in c[:3]) + (255,)
    return im, px


def blocos(outdir):
    """Altar da Arena: arenito, faixa grega, espadas cruzadas com louros; topo com o anel da arena; base de mármore."""
    os.makedirs(outdir, exist_ok=True)
    r = random.Random(53)
    lado, px = _arenito(r)
    for x in range(16):
        px[x, 0] = hexc(OURO3); px[x, 15] = hexc(OURO3)
        px[x, 1] = hexc('#b07a30') if (x // 2) % 2 else hexc('#e8d49a')     # faixa grega pequena
        px[x, 14] = hexc('#b07a30') if (x // 2) % 2 == 0 else hexc('#e8d49a')
    for i in range(3, 13):  # espadas cruzadas
        px[i, i - 1] = hexc('#d8dde4'); px[15 - i, i - 1] = hexc('#d8dde4')
    for x, y in ((3, 11), (4, 10), (12, 11), (11, 10)):
        px[x, y] = hexc(OURO)                                                # cabos dourados
    for k in range(5):  # louros dos dois lados
        px[2, 4 + k * 2] = hexc(VERDE2); px[13, 4 + k * 2] = hexc(VERDE2)
        px[1, 5 + k * 2] = hexc(VERDE); px[14, 5 + k * 2] = hexc(VERDE)
    lado.save(f'{outdir}/olimpo_altar_arena_lado.png')
    topo, px = _arenito(r)
    for y in range(16):
        for x in range(16):
            d = math.hypot((x - 7.5) / 1.15, y - 7.5)
            if 5.6 < d < 7.0: px[x, y] = hexc(OURO)
            elif 4.3 < d <= 5.6: px[x, y] = hexc('#c9b27a')
            elif d <= 4.3: px[x, y] = hexc('#f2e3b0' if (x + y) % 3 else '#e6d39a')   # areia
    px[7, 7] = hexc('#a3262a'); px[8, 8] = hexc('#a3262a'); px[7, 8] = hexc('#d03a30'); px[8, 7] = hexc('#d03a30')
    topo.save(f'{outdir}/olimpo_altar_arena_topo.png')
    base = Image.new('RGBA', (16, 16)); px = base.load()
    for y in range(16):
        for x in range(16):
            v = 228 + int(r.random() * 18)
            px[x, y] = (v, v - 4, v - 12, 255)
    base.save(f'{outdir}/olimpo_altar_arena_base.png')
    return ['olimpo_altar_arena_lado', 'olimpo_altar_arena_topo', 'olimpo_altar_arena_base']


def icones(outdir):
    """Coroa de Louros (ícone): coroa de folhas verdes aberta em cima, fita dourada embaixo."""
    os.makedirs(outdir, exist_ok=True)
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); px = im.load()
    for i in range(24):
        a = math.pi * (0.15 + 0.7 * i / 23)      # meia-volta de baixo para os lados
        for lado in (-1, 1):
            x = 7.5 + lado * math.cos(a - math.pi / 2) * 6.0
            y = 8.5 + math.sin(a - math.pi / 2) * -5.5 + 1.5
            xi, yi = int(round(x)), int(round(y))
            if 0 <= xi < 16 and 0 <= yi < 16:
                px[xi, yi] = hexc(VERDE3)
                for dx, dy, c in ((lado * -1, -1, VERDE), (lado, -1, VERDE2)):
                    if 0 <= xi + dx < 16 and 0 <= yi + dy < 16 and i % 2 == 0: px[xi + dx, yi + dy] = hexc(c)
    for x in range(5, 11):
        px[x, 14] = hexc(OURO); px[x, 13] = hexc(OURO2 if x in (7, 8) else OURO)
    px[6, 15] = hexc(OURO3); px[9, 15] = hexc(OURO3)
    im.save(f'{outdir}/olimpo_coroa_louros.png')
    return ['coroa_louros']


def armaduras(outdir):
    """Coroa de Louros vestida (camada 1, 64x32, só a parte da cabeça): folhas em volta da testa, fita dourada atrás."""
    os.makedirs(outdir, exist_ok=True)
    im = Image.new('RGBA', (64, 32), (0, 0, 0, 0)); px = im.load()
    # a volta da cabeça na textura do capacete: y 8..15, x 0..31 (frente 8..15, lados, costas 24..31)
    for x in range(0, 32):
        px[x, 9] = hexc(VERDE3)
        if x % 2 == 0:
            px[x, 8] = hexc(VERDE); px[x, 10] = hexc(VERDE2)
        else:
            px[x, 8] = hexc(VERDE2 if x % 4 == 1 else VERDE)
            px[x, 10] = hexc(VERDE)
    for x in range(26, 30):   # laço dourado atrás
        px[x, 9] = hexc(OURO); px[x, 10] = hexc(OURO2 if x in (27, 28) else OURO)
    px[27, 11] = hexc(OURO); px[28, 12] = hexc(OURO3)
    im.save(f'{outdir}/olimpo_coroa_louros_1.png')


# ------------------------------------------------------------------ comportamento (BP)
SEM_DANO = {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]}


def _parado(familias, vida=20):
    return {
        'minecraft:type_family': {'family': familias},
        'minecraft:health': {'value': vida, 'max': vida},
        'minecraft:collision_box': {'width': 0.5, 'height': 1.8},
        'minecraft:physics': {'has_gravity': False, 'has_collision': False},
        'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False},
        'minecraft:knockback_resistance': {'value': 1.0},
        'minecraft:damage_sensor': SEM_DANO,
        'minecraft:fire_immune': {},
        'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0, 'breathes_water': True},
        'minecraft:persistent': {},
        'minecraft:conditional_bandwidth_optimization': {},
    }


def entidades():
    E = {}
    c = _parado(['olimpo_plateia', 'inanimate'])
    c['minecraft:movement'] = {'value': 0}
    c['minecraft:behavior.look_at_player'] = {'priority': 1, 'look_distance': 40, 'probability': 0.5, 'angle_of_view_horizontal': 200}
    c['minecraft:nameable'] = {}
    E['espectador'] = entity('espectador', c, spawnable=False, props={
        'olimpo:anima': {'type': 'int', 'range': [0, 3], 'default': 0, 'client_sync': True},
        'olimpo:veste': {'type': 'int', 'range': [0, len(ROUPAS) - 1], 'default': 0, 'client_sync': True}})
    c = _parado(['olimpo_marca', 'inanimate'], 100)
    c['minecraft:collision_box'] = {'width': 0.1, 'height': 0.1}
    c['minecraft:boss'] = {'should_darken_sky': False, 'hud_range': 40, 'name': 'Arena'}
    c['minecraft:nameable'] = {}
    E['arena_marca'] = entity('arena_marca', c, spawnable=False)
    c = _parado(['olimpo_marca', 'inanimate'])
    c['minecraft:collision_box'] = {'width': 0.1, 'height': 0.1}
    c['minecraft:nameable'] = {'always_show': True, 'allow_name_tag_renaming': False}
    E['letreiro'] = entity('letreiro', c, spawnable=False)
    return E


def itens():
    I = {}
    # Coroa de Louros: na cabeça; só quem vence a onda 20 ganha (o script dá a coroa e o título "Campeão da Arena")
    I['coroa_louros'] = itm('coroa_louros', '§aCoroa de Louros', 'equipment', 1, {
        'minecraft:wearable': {'slot': 'slot.armor.head', 'protection': 2}, 'minecraft:rarity': 'epic', 'minecraft:glint': True})
    return I


def altar():
    return {'format_version': FV_BLOCO, 'minecraft:block': {
        'description': {'identifier': 'olimpo:altar_arena', 'menu_category': {'category': 'items'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_altar_arena_lado', 'render_method': 'opaque'},
                                             'up': {'texture': 'olimpo_altar_arena_topo', 'render_method': 'opaque'},
                                             'down': {'texture': 'olimpo_altar_arena_base', 'render_method': 'opaque'}},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 8},
            'minecraft:destructible_by_explosion': {'explosion_resistance': 1200},
            'minecraft:light_emission': 12,
            'minecraft:map_color': '#e8c060',
            'minecraft:display_name': 'tile.olimpo:altar_arena.name',
            'olimpo:altar_arena': {}}}}


def build_bp(bp, write):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    write(f'{bp}/blocks/altar_arena.json', altar())


# ------------------------------------------------------------------ visual (RP)
def build_rp(rp, write):
    os.makedirs(f'{rp}/textures/entity', exist_ok=True)
    geo = None
    for i, cor in enumerate(ROUPAS):
        g, img = espectador(cor).build()
        geo = geo or g
        img.save(f'{rp}/textures/entity/olimpo_espectador_{i}.png')
    write(f'{rp}/models/entity/olimpo_espectador.geo.json', geo)
    write(f'{rp}/animations/olimpo_espectador.animation.json', anims_espectador())
    nomes = ['parado', 'torce', 'aplaude', 'vaia']
    write(f'{rp}/entity/olimpo_espectador.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {
        'identifier': 'olimpo:espectador', 'materials': {'default': 'entity_alphatest'},
        'textures': {f't{i}': f'textures/entity/olimpo_espectador_{i}' for i in range(len(ROUPAS))},
        'geometry': {'default': 'geometry.olimpo.espectador'},
        'render_controllers': ['controller.render.olimpo.espectador'],
        'animations': {**{n: f'animation.olimpo.espectador.{n}' for n in nomes}, 'look_at_target': 'animation.common.look_at_target'},
        'scripts': {'initialize': ['variable.fase = math.random(0, 360);'],
                    'animate': [{n: f"query.property('olimpo:anima') == {i}"} for i, n in enumerate(nomes)] + ['look_at_target']}}}})
    write(f'{rp}/render_controllers/olimpo_arena.render_controllers.json', {'format_version': '1.10.0', 'render_controllers': {
        'controller.render.olimpo.espectador': {
            'arrays': {'textures': {'Array.t': [f'Texture.t{i}' for i in range(len(ROUPAS))]}},
            'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}],
            'textures': ["Array.t[query.property('olimpo:veste')]"]}}})
    # marca da onda e letreiro: sem nada para desenhar (só a barra e o nome aparecem)
    write(f'{rp}/models/entity/olimpo_vazio.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': [{
        'description': {'identifier': 'geometry.olimpo.vazio', 'texture_width': 16, 'texture_height': 16,
                        'visible_bounds_width': 1, 'visible_bounds_height': 1, 'visible_bounds_offset': [0, 0.5, 0]},
        'bones': [{'name': 'root', 'pivot': [0, 0, 0]}]}]})
    textura_vazia(f'{rp}/textures/entity/olimpo_vazio.png')
    for mid in ('arena_marca', 'letreiro'):
        write(f'{rp}/entity/olimpo_{mid}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {
            'identifier': f'olimpo:{mid}', 'materials': {'default': 'entity_alphatest'},
            'textures': {'default': 'textures/entity/olimpo_vazio'},
            'geometry': {'default': 'geometry.olimpo.vazio'},
            'render_controllers': ['controller.render.default']}}})
    # Coroa de Louros vestida
    write(f'{rp}/attachables/coroa_louros.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
        'identifier': 'olimpo:coroa_louros', 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'},
        'textures': {'default': 'textures/models/armor/olimpo_coroa_louros_1', 'enchanted': 'textures/misc/enchanted_item_glint'},
        'geometry': {'default': 'geometry.humanoid.armor.helmet'},
        'scripts': {'parent_setup': 'variable.helmet_layer_visible = 0.0;'},
        'render_controllers': ['controller.render.armor']}}})
    armaduras(f'{rp}/textures/models/armor')
    return blocos(f'{rp}/textures/blocks')


NOMES = {'espectador': 'Espectador', 'arena_marca': 'Arena', 'letreiro': 'Placar'}
