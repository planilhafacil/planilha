# Vilas gregas: o povo (17 tipos), as trocas em dracmas, a roupa grega dos aldeões do Minecraft, a dracma e o mapa do tesouro.
# Os blocos ficam em vilas_blocos.py; as plantas em vilas/ (converte.mjs gera scripts/vilas_dados.js).
import json, math, os, random, subprocess
from PIL import Image
from build_bp import entity, itm
import models_povo as MP
import vilas_blocos as VB

AQUI = os.path.dirname(os.path.abspath(__file__))
CORES = 3   # cada tipo tem 3 pessoas diferentes (pele, cabelo e roupa)

# id: (nome, papel, tabela de troca, voz)
POVO = {
    'mercador': ('Mercador', 'civil', 'mercador', .95), 'mercadora': ('Mercadora', 'civil', 'mercadora', 1.25), 'campones': ('Camponês', 'civil', 'campones', .95), 'camponesa': ('Camponesa', 'civil', 'campones', 1.25),
    'pescador': ('Pescador', 'civil', 'pescador', .85), 'oleiro': ('Oleiro', 'civil', 'oleiro', .9), 'filosofo': ('Filósofo', 'civil', 'filosofo', .8), 'sacerdotisa': ('Sacerdotisa', 'civil', 'sacerdotisa', 1.3),
    'crianca': ('Criança', 'crianca', None, 1.7), 'ferreiro': ('Ferreiro', 'civil', 'ferreiro', .8), 'construtor': ('Construtor de Navios', 'civil', None, .9), 'marinheiro': ('Marinheiro', 'civil', 'marinheiro', .9), 'ator': ('Ator', 'civil', None, 1.1),
    'espartano': ('Espartano', 'soldado', None, .75), 'espartana': ('Espartana', 'arqueira', None, 1.15), 'capitao': ('Capitão Espartano', 'soldado', None, .7), 'hoplita_atenas': ('Hoplita de Atenas', 'soldado', None, .8)}
OVO = {'mercador': ('#efe3c2', '#2f5fa8'), 'mercadora': ('#e9b9a2', '#a3262a'), 'campones': ('#b58a58', '#d8b765'), 'camponesa': ('#a9c08a', '#efe8d6'), 'pescador': ('#7f9db0', '#8a6a48'), 'oleiro': ('#c9a27a', '#b8623a'), 'filosofo': ('#f2ede0', '#7a3f8f'),
       'sacerdotisa': ('#f6f1e4', '#d9b13a'), 'crianca': ('#f0d58a', '#c8552c'), 'ferreiro': ('#4a3222', '#a9713f'), 'construtor': ('#d8c39a', '#7a4a22'), 'marinheiro': ('#e8e2d0', '#1f4f7a'), 'ator': ('#8a2f6a', '#f2e6c8'), 'espartano': ('#a3262a', '#b5813f'), 'espartana': ('#a3262a', '#e9dfc4'),
       'capitao': ('#a3262a', '#b9b2a6'), 'hoplita_atenas': ('#2f5fa8', '#c7ccd2')}
NOMES = {'povo_' + k: v[0] for k, v in POVO.items()}

# ------------------------------------------------------------------ trocas (aprovadas pelo usuário em 21/12; mercador = extras de decoração)
D = 'olimpo:dracma'
_enc = lambda a, b: [{'function': 'enchant_with_levels', 'treasure': False, 'levels': {'min': a, 'max': b}}]
TROCAS = {
    'campones': [(('minecraft:wheat', 20), (D, 1), 16), ((D, 1), ('minecraft:bread', 6), 16)],
    'pescador': [(('minecraft:cod', 10), (D, 1), 16), (('minecraft:salmon', 10), (D, 1), 16), ((D, 6), ('minecraft:fishing_rod', 1, _enc(10, 22)), 4)],
    'oleiro': [(('minecraft:clay_ball', 10), (D, 1), 16), ((D, 2), ('olimpo:vaso_grego', 1), 12)],
    'ferreiro': [(('minecraft:iron_ingot', 4), (D, 1), 16), ((D, 8), ('minecraft:iron_sword', 1), 4), ((D, 8), ('minecraft:iron_helmet', 1), 4), ((D, 8), ('minecraft:iron_chestplate', 1), 4), ((D, 8), ('minecraft:iron_leggings', 1), 4), ((D, 8), ('minecraft:iron_boots', 1), 4)],
    'filosofo': [(('minecraft:book', 3), (D, 1), 16), ((D, 10), ('minecraft:book', 1, _enc(12, 28)), 6)],
    'sacerdotisa': [(('minecraft:gold_ingot', 1), (D, 1), 16), ((D, 5), ('minecraft:potion:21', 1), 8)],
    'marinheiro': [((D, 12), ('olimpo:mapa_tesouro', 1), 3)],
    'mercador': [(('minecraft:leather', 6), (D, 1), 16), ((D, 1), ('olimpo:telha', 8), 16), ((D, 2), ('olimpo:cesto_fruta', 1), 8), ((D, 2), ('olimpo:floreira', 2), 8)],
    'mercadora': [(('minecraft:white_wool', 12), (D, 1), 16), ((D, 1), ('olimpo:toldo', 4), 16), ((D, 2), ('olimpo:parreira_uva', 2), 8), ((D, 4), ('olimpo:estandarte', 1), 4)],
}
def tabela(L):
    def item(t):
        o = {'item': t[0], 'quantity': t[1]}
        if len(t) > 2: o['functions'] = t[2]
        return o
    # preço fixo (sem subir por procura) e uma linha por troca
    return {'format_version': '1.18.10', 'tiers': [{'total_exp_required': 0, 'groups': [{'num_to_select': 1, 'trades': [{'wants': [{**item(w), 'price_multiplier': 0.0}], 'gives': [item(g)], 'trader_exp': 0, 'max_uses': n, 'reward_exp': True}]} for w, g, n in L]}]}


# ------------------------------------------------------------------ comportamento
def _fam(f, op='=='): return {'test': 'is_family', 'subject': 'other', 'operator': op, 'value': f}
def _pessoa(mid, vida=20):
    nome, papel, troca, _ = POVO[mid]; crianca = papel == 'crianca'
    c = {
        'minecraft:type_family': {'family': ['olimpo_grego', 'olimpo_povo_' + mid, 'mob'] + (['olimpo_soldado'] if papel in ('soldado', 'arqueira') else [])},
        'minecraft:health': {'value': vida, 'max': vida}, 'minecraft:collision_box': {'width': .5 if crianca else .6, 'height': 1.15 if crianca else 1.9},
        'minecraft:movement': {'value': .5}, 'minecraft:movement.basic': {}, 'minecraft:jump.static': {}, 'minecraft:can_climb': {}, 'minecraft:physics': {},
        'minecraft:navigation.walk': {'avoid_water': True, 'can_open_doors': True, 'can_pass_doors': True, 'can_path_over_water': True, 'avoid_damage_blocks': True},
        'minecraft:annotation.open_door': {}, 'minecraft:behavior.open_door': {'priority': 5, 'close_door_after': True},
        'minecraft:pushable': {'is_pushable': True, 'is_pushable_by_piston': True}, 'minecraft:nameable': {}, 'minecraft:persistent': {}, 'minecraft:is_hidden_when_invisible': {}, 'minecraft:conditional_bandwidth_optimization': {},
        'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0}, 'minecraft:home': {'restriction_radius': 14, 'restriction_type': 'random_movement'},
        'minecraft:damage_sensor': {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}]},
        'minecraft:hurt_on_condition': {'damage_conditions': [{'filters': {'test': 'in_lava', 'subject': 'self', 'operator': '==', 'value': True}, 'cause': 'lava', 'damage_per_tick': 4}]},
        'minecraft:behavior.float': {'priority': 0}, 'minecraft:behavior.move_towards_home_restriction': {'priority': 6, 'speed_multiplier': .6},
        'minecraft:behavior.look_at_player': {'priority': 8, 'look_distance': 8, 'probability': .05}, 'minecraft:behavior.random_look_around': {'priority': 9}}
    if papel in ('civil', 'crianca'):
        c['minecraft:behavior.panic'] = {'priority': 1, 'speed_multiplier': .75}
        c['minecraft:behavior.avoid_mob_type'] = {'priority': 2, 'entity_types': [{'filters': _fam('monster'), 'max_dist': 8, 'walk_speed_multiplier': .7, 'sprint_speed_multiplier': .85}]}
    if troca:
        c['minecraft:economy_trade_table'] = {'display_name': f'entity.olimpo:povo_{mid}.name', 'table': f'trading/olimpo/{troca}.json', 'new_screen': True, 'persist_trades': True}
        c['minecraft:behavior.trade_with_player'] = {'priority': 1, 'filters': {'all_of': [{'test': 'in_water', 'value': False}, {'test': 'on_ground', 'value': True}]}}
        c['minecraft:behavior.trade_interest'] = {'priority': 3, 'within_radius': 6.0, 'interest_time': 45.0, 'remove_item_time': 1.0, 'carried_item_switch_time': 2.0, 'cooldown': 2.0}
        c['minecraft:behavior.look_at_trading_player'] = {'priority': 4}
        c['minecraft:timer'] = {'looping': True, 'time': 600, 'time_down_event': {'event': 'olimpo:repor', 'target': 'self'}}   # as trocas voltam a cada meio dia
    else:
        c['minecraft:interact'] = {'interactions': [{'on_interact': {'filters': {'test': 'is_family', 'subject': 'other', 'value': 'player'}}, 'interact_text': 'action.interact.olimpo_conversar', 'cooldown': 1.0, 'swing': False}]}
    passeia = {'minecraft:behavior.random_stroll': {'priority': 7, 'speed_multiplier': .95 if crianca else .55, 'xz_dist': 9, 'y_dist': 3, 'interval': 40 if crianca else 160}}
    fica = {'minecraft:behavior.go_home': {'priority': 5, 'speed_multiplier': .6, 'interval': 60, 'goal_radius': 1.2}}
    ev = {'olimpo:fica': {'remove': {'component_groups': ['olimpo:passeia']}, 'add': {'component_groups': ['olimpo:fica']}}, 'olimpo:passeia': {'remove': {'component_groups': ['olimpo:fica']}, 'add': {'component_groups': ['olimpo:passeia']}},
          'minecraft:entity_spawned': {'add': {'component_groups': ['olimpo:passeia']}}}
    gr = {'olimpo:fica': fica, 'olimpo:passeia': passeia}
    if troca: gr['olimpo:repor'] = {'minecraft:trade_resupply': {}}; ev['olimpo:repor'] = {'add': {'component_groups': ['olimpo:repor']}}
    if papel in ('soldado', 'arqueira'):
        c['minecraft:follow_range'] = {'value': 32}; c['minecraft:knockback_resistance'] = {'value': .5}
        # monstros, e quem estiver lutando com o jogador (o script marca com a etiqueta olimpo_inimigo); nunca jogadores nem gregos
        c['minecraft:behavior.nearest_attackable_target'] = {'priority': 2, 'must_see': True, 'must_see_forget_duration': 6.0, 'reselect_targets': True, 'within_radius': 20.0, 'entity_types': [
            {'filters': {'any_of': [_fam('monster'), {'test': 'has_tag', 'subject': 'other', 'value': 'olimpo_inimigo'}]}, 'max_dist': 20}]}
        c['minecraft:behavior.hurt_by_target'] = {'priority': 1, 'entity_types': [{'filters': {'all_of': [_fam('player', '!='), _fam('olimpo_grego', '!=')]}, 'max_dist': 32}]}
        if papel == 'soldado': c['minecraft:attack'] = {'damage': 10 if mid == 'capitao' else 7}; c['minecraft:behavior.melee_attack'] = {'priority': 3, 'speed_multiplier': .8, 'track_target': True, 'reach_multiplier': 2.2}
        else: c['minecraft:shooter'] = {'def': 'minecraft:arrow'}; c['minecraft:behavior.ranged_attack'] = {'priority': 3, 'speed_multiplier': .7, 'attack_interval_min': 1.6, 'attack_interval_max': 2.6, 'attack_radius': 16.0}
    return entity('povo_' + mid, c, gr, ev, props={'olimpo:pose': {'type': 'int', 'range': [0, 3], 'default': 0, 'client_sync': True}, 'olimpo:cor': {'type': 'int', 'range': [0, CORES - 1], 'default': 0, 'client_sync': True}})
def entidades():
    v = {'crianca': 14, 'espartano': 50, 'espartana': 40, 'capitao': 80, 'hoplita_atenas': 50}
    return {'povo_' + k: _pessoa(k, v.get(k, 20)) for k in POVO}
def itens():
    return {'dracma': itm('dracma', 'Dracma', 'items', 64), 'mapa_tesouro': itm('mapa_tesouro', '§eMapa do Tesouro', 'items', 1, {'minecraft:hand_equipped': False, 'minecraft:rarity': 'uncommon'})}


# ------------------------------------------------------------------ modelos: 3 pessoas por tipo (mesmo corpo, outra cor)
_PESSOA, _ALDEAO = MP.pessoa, MP.aldeao
_VAR = {}
def _pessoa_var(nome, pele=MP.PELES[0], cabelo=MP.CABELOS[0], corte='curto', **k):
    o = dict(k, pele=pele, cabelo=cabelo, corte=corte); o['perna'] = (0, 0)   # no jogo as pernas andam sozinhas
    for q, v in _VAR.items():
        if q in ('pele', 'cabelo', 'braco') or o.get(q) is not None: o[q] = v
    if o.get('barba') and 'cabelo' in _VAR: o['barba'] = _VAR['cabelo'] if nome != 'filosofo' else '#d8d2c6'
    return _PESSOA(nome, **o)
TUNICAS = {'mercador': ['#e6cfa0', '#d9d3c0'], 'mercadora': ['#b9d0c0', '#e6cf8a'], 'campones': ['#8f9a6a', '#a8785a'], 'camponesa': ['#d9b48a', '#9ab6c9'], 'pescador': ['#a9b8a0', '#6f8a9a'], 'oleiro': ['#b9b090', '#d0a080'], 'filosofo': ['#e4e8ea', '#efe0c4'],
           'crianca': ['#a9d0c0', '#e6a08a'], 'construtor': ['#b8b48a', '#d0a87a'], 'marinheiro': ['#cfdbe0', '#e6d6b0'], 'ator': ['#2f6a8a', '#8a6a2f']}
BRACOS = {'crianca': ((8, 6), (8, 6)), 'marinheiro': ((8, 6), (8, 6)), 'campones': ((12, 6), (10, 4)), 'espartana': ((12, 6), (12, 6)), 'ator': ((40, 14), (30, 16))}
def modelo(mid, cor=0):
    global _VAR
    _VAR = {} if cor == 0 else {'pele': MP.PELES[[2, 3][cor - 1]] if mid != 'ferreiro' else MP.PELES[[1, 0][cor - 1]], 'cabelo': MP.CABELOS[[3, 2][cor - 1]]}
    if cor and mid in TUNICAS: _VAR['tunica'] = TUNICAS[mid][cor - 1]
    if mid in BRACOS: _VAR['braco'] = BRACOS[mid]
    MP.pessoa = _pessoa_var
    try:
        if mid == 'capitao': return MP.armar(MP.espartano('guarda', 'capitao', chapeu='elmo_capitao', barba='#b9b2a6', cabelo='#b9b2a6'))
        return MP.POVO[mid]()
    finally: MP.pessoa = _PESSOA; _VAR = {}


# ------------------------------------------------------------------ movimentos
A = 'animation.olimpo.povo.'
AND = 'query.modified_distance_moved * 38.17'
def anims():
    s = lambda v, f=0: f'math.sin(query.life_time * {v} + variable.fase + {f})'
    V = s(230)
    return {'format_version': '1.10.0', 'animations': {
        A + 'anda': {'loop': True, 'bones': {'right_leg': {'rotation': [f'math.cos({AND}) * 42', 0, 0]}, 'left_leg': {'rotation': [f'-math.cos({AND}) * 42', 0, 0]}, 'right_arm': {'rotation': [f'-math.cos({AND}) * 16', 0, 0]}, 'left_arm': {'rotation': [f'math.cos({AND}) * 16', 0, 0]},
                                                 'body': {'rotation': [3, f'math.cos({AND}) * 4', 0], 'position': [0, f'-math.abs(math.cos({AND})) * .5', 0]}}},
        A + 'respira': {'loop': True, 'bones': {'body': {'rotation': [f'{s(80)} * .8', 0, 0]}, 'right_arm': {'rotation': [f'{s(80, 40)} * 1.6', 0, f'{s(60)} * 1.2']}, 'left_arm': {'rotation': [f'{s(80, 90)} * 1.6', 0, f'-{s(60)} * 1.2']}, 'head': {'rotation': [f'{s(43)} * 1.5', f'{s(27)} * 5', 0]}}},
        A + 'capa': {'loop': True, 'bones': {'capa': {'rotation': [f'query.modified_move_speed * 26 + {s(120)} * 2', 0, f'{s(70)} * 1.5']}}},
        A + 'crista': {'loop': True, 'bones': {'crista': {'rotation': [f'query.modified_move_speed * -3 + {s(90)} * .8', 0, 0]}}},
        # sentado na arquibancada
        A + 'senta': {'loop': True, 'bones': {'root': {'position': [0, -10, 0]}, 'right_leg': {'rotation': [-85, 4, 0]}, 'left_leg': {'rotation': [-85, -4, 0]}, 'right_arm': {'rotation': [-28, 0, 0]}, 'left_arm': {'rotation': [-28, 0, 0]}}},
        # espartano: lança para a frente (luta) e estocando no boneco (treino)
        A + 'luta': {'loop': True, 'bones': {'right_arm': {'rotation': ['-70 - 14 * math.sin(variable.attack_time * 180)', 0, -4]}, 'lanca': {'rotation': ['152 + 14 * math.sin(variable.attack_time * 180)', 0, 4], 'position': [0, '-7 * math.sin(variable.attack_time * 180)', 0]}, 'left_arm': {'rotation': [f'-10 + {s(150)} * 1.5', -14, 0]}, 'body': {'rotation': [5, '-10 * math.sin(variable.attack_time * 180)', 0]},
                                                 'right_leg': {'rotation': ['12 * (1 - query.modified_move_speed)', 0, 0]}, 'left_leg': {'rotation': ['-14 * (1 - query.modified_move_speed)', 0, 0]}}},
        A + 'treina': {'loop': True, 'bones': {'right_arm': {'rotation': [f'-70 - 10 * math.max(0, {V})', 0, -4]}, 'lanca': {'rotation': [f'152 + 6 * math.max(0, {V})', 0, 4], 'position': [0, f'-6 * math.max(0, {V})', 0]}, 'left_arm': {'rotation': [-8, -14, 0]}, 'body': {'rotation': [f'4 + 4 * math.max(0, {V})', f'-9 * {V}', 0]},
                                                   'right_leg': {'rotation': [f'20 + 3 * {V}', 0, 0]}, 'left_leg': {'rotation': [f'-22 - 5 * math.max(0, {V})', 0, 0]}, 'root': {'position': [0, '-.8', f'-1.6 * math.max(0, {V})']}}},
        A + 'comanda': {'loop': True, 'bones': {'right_arm': {'rotation': [f'-74 + {s(60)} * 5', f'{s(40)} * 14', -4]}, 'lanca': {'rotation': [152, 0, 4]}, 'head': {'rotation': [f'{s(210)} * 3', f'{s(40)} * 14', 0]}}},
        # espartana: puxa o arco
        A + 'arco': {'loop': True, 'bones': {'left_arm': {'rotation': [-78, 0, 12]}, 'item': {'rotation': [78, 0, 0]}, 'right_arm': {'rotation': [f'-74 + 4 * {s(55)}', f'-24 - 8 * {s(55)}', 0]}, 'body': {'rotation': [0, 12, 0]}, 'head': {'rotation': [0, -10, 0]}, 'right_leg': {'rotation': [12, 0, 0]}, 'left_leg': {'rotation': [-12, 0, 0]}}},
        # trabalhos: martelar, pescar, girar o barro, discursar
        A + 'martela': {'loop': True, 'bones': {'right_arm': {'rotation': [f'-22 + 30 * {s(260)}', 0, 0]}, 'body': {'rotation': [f'5 + 3 * {s(260, 180)}', 0, 0]}}},
        A + 'pesca': {'loop': True, 'bones': {'right_arm': {'rotation': [f'{s(50)} * 4 - 10 * math.max(0, {s(17)} * 6 - 5)', 0, 0]}}},
        A + 'oferece': {'loop': True, 'bones': {'right_arm': {'rotation': [f'{s(70)} * 9 - 6', f'{s(52)} * 8', 0]}, 'head': {'rotation': [0, f'{s(35)} * 10', f'{s(52)} * 3']}}},
        A + 'discursa': {'loop': True, 'bones': {'right_arm': {'rotation': [f'-30 + {s(75)} * 20', f'{s(48)} * 16', 0]}, 'left_arm': {'rotation': [f'-18 + {s(66, 90)} * 18', f'{s(41)} * -14', 0]}, 'body': {'rotation': [0, f'{s(33)} * 10', 0]}, 'head': {'rotation': [f'{s(90)} * 4', f'{s(33)} * 8', 0]}}}}}
TRABALHO = {'ferreiro': 'martela', 'construtor': 'martela', 'pescador': 'pesca', 'mercador': 'oferece', 'mercadora': 'oferece', 'ator': 'discursa', 'filosofo': 'oferece'}


# ------------------------------------------------------------------ visual
def _rc_cores(): return {'controller.render.olimpo.povo': {'arrays': {'textures': {'Array.t': [f'Texture.t{i}' for i in range(CORES)]}}, 'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ["Array.t[query.property('olimpo:cor')]"]}}
def _sem_limites(g): return [{k: v for k, v in b.items()} for b in g['minecraft:geometry'][0]['bones']]

ALDEAO_DE = [0, 0, 1, 6, 7, 2, 4, 3, 5, 5, 5, 6, 4, 5, 0]   # profissão do jogo (0 a 14) → roupa (ordem de MP.ALDEOES)
def aldeoes(rp, write):
    """Os aldeões do Minecraft continuam iguais nas trocas; só a roupa muda (8 roupas x 3 cores). Os bebês ficam como no jogo."""
    roupas = list(MP.ALDEOES); geos, texs = {}, {}; R = random.Random(3)
    def escurece(cor, k): r, g, b, _ = VB.mul(VB.hexc(cor), k); return '#%02x%02x%02x' % (r, g, b)
    for i, prof in enumerate(roupas):
        o = MP.ALDEOES[prof][1]; base = None
        for c in range(CORES):
            q = dict(o)
            if c: q['tunica'] = escurece(o.get('tunica', MP.LINHO), [.82, 1.12][c - 1]); q['cabelo'] = MP.CABELOS[[0, 2][c - 1]]
            if c and o.get('barba'): q['barba'] = q['cabelo']
            g, img = _ALDEAO(prof, **q).build(); assert base is None or base == _sem_limites(g); base = base or _sem_limites(g)
            img.save(f'{rp}/textures/entity/olimpo_aldeao_{prof}_{c}.png'); texs[f'r{i}_{c}'] = f'textures/entity/olimpo_aldeao_{prof}_{c}'
        write(f'{rp}/models/entity/olimpo_aldeao_{prof}.geo.json', g); geos[f'r{i}'] = g['minecraft:geometry'][0]['description']['identifier']
    B = 'animation.olimpo.aldeao.'
    write(f'{rp}/animations/olimpo_aldeao.animation.json', {'format_version': '1.10.0', 'animations': {
        B + 'anda': {'loop': True, 'bones': {'leg0': {'rotation': [f'math.cos({AND}) * 40', 0, 0]}, 'leg1': {'rotation': [f'-math.cos({AND}) * 40', 0, 0]}}},
        B + 'dorme': {'loop': True, 'bones': {'root': {'position': [0, 1, -15], 'rotation': [-90, 0, 0]}}},
        B + 'respira': {'loop': True, 'bones': {'arms': {'rotation': ['math.sin(query.life_time * 80) * 1.2', 0, 0]}, 'nose': {'rotation': ['math.sin(query.life_time * 60) * 2', 0, 0]}}}}})
    write(f'{rp}/animation_controllers/olimpo_aldeao.animation_controllers.json', {'format_version': '1.10.0', 'animation_controllers': {'controller.animation.olimpo.aldeao': {'initial_state': 'normal', 'states': {
        'normal': {'animations': [{'anda': 'query.modified_move_speed'}, {'respira': '!query.is_baby'}, {'geral_bebe': 'query.is_baby'}, {'bebe': 'query.is_baby'}, 'look_at_target'], 'transitions': [{'dorme': 'query.is_sleeping'}]},
        'dorme': {'animations': [{'dorme': '!query.is_baby'}, {'dorme_bebe': 'query.is_baby'}, {'geral_bebe': 'query.is_baby'}, {'bebe': 'query.is_baby'}], 'transitions': [{'normal': '!query.is_sleeping'}]}}},
        'controller.animation.olimpo.aldeao_bracos': {'initial_state': 'normal', 'states': {'normal': {'transitions': [{'levanta': 'variable.raise_arms > 0.0'}]}, 'levanta': {'animations': ['raise_arms'], 'transitions': [{'normal': 'variable.raise_arms == 0.0'}]}}}}})
    V = 'textures/entity/villager2/'; biomas = ['desert', 'jungle', 'plains', 'savanna', 'snow', 'swamp', 'taiga']; profs = ['armorer', 'butcher', 'cartographer', 'cleric', 'farmer', 'fisherman', 'fletcher', 'leatherworker', 'librarian', 'shepherd', 'tool_smith', 'weapon_smith', 'stonemason', 'nitwit', 'unskilled']
    van = {**{('base' if i == 1 else f'base{i}'): V + 'villager' for i in range(1, 7)}, **{b: V + 'biomes/biome_' + b for b in biomas}, **{p: V + 'professions/' + p.replace('_', '') for p in profs}, **{'level_' + n: V + 'levels/level_' + n for n in ('stone', 'iron', 'gold', 'emerald', 'diamond')},
           **{('baby_base' if i == 1 else f'baby_base{i}'): V + 'villager_baby' for i in range(1, 7)}, **{'baby_' + b: V + 'biomes/biome_' + b + '_baby' for b in biomas}}
    write(f'{rp}/entity/villager_v2.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {
        'identifier': 'minecraft:villager_v2', 'materials': {'default': 'villager_v2', 'masked': 'villager_v2_masked', 'grego': 'entity_alphatest'}, 'textures': {**van, **texs}, 'geometry': {'default': 'geometry.villager_v2', 'baby': 'geometry.villager.baby', **geos},
        'scripts': {'scale': 'query.is_baby ? 2.0 : 0.9375', 'pre_animation': ['variable.num_professions = 15;', 'variable.num_tiers = 3;', 'variable.profession_index = (query.variant < variable.num_professions ? query.variant : 0);', 'variable.level_index = query.trade_tier;',
                                                                               'variable.roupa_cor = math.mod(query.skin_id, 3);'], 'animate': ['corpo', 'bracos']},
        'animations': {'anda': B + 'anda', 'dorme': B + 'dorme', 'respira': B + 'respira', 'look_at_target': 'animation.common.look_at_target', 'raise_arms': 'animation.villager.raise_arms', 'geral_bebe': 'animation.villager.general', 'bebe': 'animation.villager.baby_transform', 'dorme_bebe': 'animation.villager.get_in_bed_baby',
                       'corpo': 'controller.animation.olimpo.aldeao', 'bracos': 'controller.animation.olimpo.aldeao_bracos'},
        'render_controllers': [{'controller.render.olimpo.aldeao': '!query.is_baby'}, {'controller.render.villager_v3_base': 'query.is_baby'}, {'controller.render.villager_v3_masked': 'query.is_baby'}], 'spawn_egg': {'texture': 'spawn_egg_villager'}}}})
    return {'controller.render.olimpo.aldeao': {'arrays': {'geometries': {'Array.g': [f'Geometry.r{i}' for i in ALDEAO_DE]}, 'textures': {'Array.t': [f'Texture.r{i}_{c}' for i in ALDEAO_DE for c in range(CORES)]}},
                                                 'geometry': 'Array.g[variable.profession_index]', 'materials': [{'*': 'Material.grego'}], 'textures': ['Array.t[variable.profession_index * 3 + variable.roupa_cor]']}}


def build_rp(rp, write):
    os.makedirs(f'{rp}/textures/entity', exist_ok=True); write(f'{rp}/animations/olimpo_povo.animation.json', anims())
    for mid, (nome, papel, troca, voz) in POVO.items():
        base = None
        for c in range(CORES):
            m = modelo(mid, c); g, img = m.build(); assert base is None or base == _sem_limites(g), mid
            base = base or _sem_limites(g); img.save(f'{rp}/textures/entity/olimpo_povo_{mid}_{c}.png')
        write(f'{rp}/models/entity/olimpo_povo_{mid}.geo.json', g); ossos = {b.name for b in m.bones}
        mapa = {'anda': A + 'anda', 'respira': A + 'respira', 'senta': A + 'senta', 'look_at_target': 'animation.common.look_at_target'}; P = "query.property('olimpo:pose')"
        faz = [{'anda': 'query.modified_move_speed'}, 'look_at_target']
        if papel in ('soldado', 'arqueira'):
            treino, luta = {'capitao': ('comanda', 'luta'), 'espartana': ('arco', 'arco')}.get(mid, ('treina', 'luta')); mapa[treino] = A + treino; mapa[luta] = A + luta
            faz += [{'respira': f'{P} != 1'}] + ([{'arco': f'{P} == 1 || {P} == 2'}] if treino == luta else [{treino: f'{P} == 1'}, {luta: f'{P} == 2'}])
        else:
            faz += ['respira', {'senta': f'{P} == 3'}]
            if mid in TRABALHO: mapa['trabalho'] = A + TRABALHO[mid]; faz.append({'trabalho': f'{P} == 1 ? 1 - math.min(1, query.modified_move_speed * 3) : 0'})
        for b in ('capa', 'crista'):
            if b in ossos: mapa[b] = A + b; faz.append(b)
        esc = round(.9375 * m.humano['escala'], 4)
        write(f'{rp}/entity/olimpo_povo_{mid}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {'identifier': 'olimpo:povo_' + mid, 'materials': {'default': 'entity_alphatest'}, 'textures': {f't{i}': f'textures/entity/olimpo_povo_{mid}_{i}' for i in range(CORES)},
            'geometry': {'default': g['minecraft:geometry'][0]['description']['identifier']}, 'render_controllers': ['controller.render.olimpo.povo'], 'animations': mapa, 'scripts': {'scale': str(esc), 'initialize': ['variable.fase = math.random(0, 360);'], 'animate': faz}, 'spawn_egg': {'base_color': OVO[mid][0], 'overlay_color': OVO[mid][1]}}}})
    write(f'{rp}/render_controllers/olimpo_povo.render_controllers.json', {'format_version': '1.10.0', 'render_controllers': {**_rc_cores(), **aldeoes(rp, write)}})
    VB.build_rp(rp, write)
    return VB.texturas()


def sons():
    """vozes dos moradores: os sons de aldeão do próprio jogo, mais graves ou agudos (não copia nenhum arquivo)"""
    S = {}
    for k, (_, papel, _, voz) in POVO.items():
        e = {'hurt': 'mob.villager.hit', 'death': 'mob.villager.death'} if papel in ('civil', 'crianca') else {'hurt': 'game.player.hurt', 'death': 'game.player.die'}
        if papel in ('civil', 'crianca'): e.update({'ambient': 'mob.villager.idle', 'haggle': 'mob.villager.haggle', 'haggle.yes': 'mob.villager.yes', 'haggle.no': 'mob.villager.no'})
        S['olimpo:povo_' + k] = {'volume': .7, 'pitch': [round(voz * .94, 2), round(voz * 1.06, 2)], 'events': e}
    return S


# ------------------------------------------------------------------ ícones (desenhados aqui)
def icones(out):
    os.makedirs(out, exist_ok=True)
    C = {'k': (58, 62, 72), 'a': (236, 240, 246), 'b': (198, 205, 216), 'c': (150, 158, 172), 'd': (108, 116, 130)}
    L = ["....kkkkkkkk....", "..kkaaaaaabbkk..", ".kaabbbbbbbbcck.", ".kabbkbbbbkbbck.", "kabbkkkkkkkkbbck", "kabbkaakkaakbbck", "kabbkakkkkakbbck", "kabbbkkbbkkbbbck", "kabbbkbddbkbbbck", "kabbbkdbbdkbbbck", "kabbbkbddbkbbcck", "kbbbbbkkkkbbbcdk", ".kbbbdkbbkdbbck.", ".kbcccbbbbcccdk.", "..kkcccccccdkk..", "....kkkkkkkk...."]
    im = Image.new('RGBA', (16, 16)); [im.putpixel((x, y), C[c] + (255,)) for y, l in enumerate(L) for x, c in enumerate(l) if c in C]; im.save(f'{out}/olimpo_dracma.png')
    # mapa: pergaminho enrolado nas pontas, com caminho e X
    T = {'o': (92, 66, 36), 'p': (214, 186, 130), 'q': (196, 166, 110), 's': (150, 118, 70), 'x': (190, 32, 26), 'v': (112, 122, 66), 'm': (128, 146, 140), 'r': (160, 60, 40)}
    L = ["................", "..oooooooooooo..", ".osssssssssssso.", ".oqppppppppppqo.", "..opvppppxpxpo..", "..ovvvppppxppo..", "..opvppppxpxpo..", "..oppppprppppo..", "..opprprpppppo..", "..oprppppppppo..", "..opppppppmmmo..", "..oppmmpmmmmmo..", ".oqmmmmmmmmmmqo.", ".osssssssssssso.", "..oooooooooooo..", "................"]; assert all(len(l) == 16 for l in L)
    im = Image.new('RGBA', (16, 16)); [im.putpixel((x, y), T[c] + (255,)) for y, l in enumerate(L) for x, c in enumerate(l) if c in T]; im.save(f'{out}/olimpo_mapa_tesouro.png')
    return ['dracma', 'mapa_tesouro']


def build_bp(bp, write):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    for k, v in TROCAS.items(): write(f'{bp}/trading/olimpo/{k}.json', tabela(v))
    VB.build_bp(bp, write)


def plantas():
    """as plantas das 4 vilas viram blocos de verdade em scripts/vilas_dados.js"""
    r = subprocess.run(['node', os.path.join(AQUI, 'vilas', 'converte.mjs'), os.path.join(AQUI, '..', 'scripts', 'vilas_dados.js')], capture_output=True, text=True)
    if r.returncode: raise SystemExit('plantas das vilas: ' + r.stderr)
    return r.stdout.strip().splitlines()[-1]
