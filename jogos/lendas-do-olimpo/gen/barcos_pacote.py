# Barco grego no jogo: Trirreme, Argo (a proa que fala), barquinho de pesca, navio pirata, piratas e a Caríbdis.
# Quem move os barcos é scripts/barcos.js (vento, ondas, curva pesada, esporão); aqui ficam o corpo, os assentos e os movimentos que se vê.
import copy, math, os
from PIL import Image, ImageDraw
import models_barcos as MB, models_povo as MP, armas3d as A3
from build_bp import entity, itm, base, walker, hostile, ranged, monster, pool, item

NOMES = {'trirreme': 'Trirreme', 'argo': 'Argo', 'barquinho': 'Barquinho', 'navio_pirata': 'Navio Pirata', 'pirata': 'Pirata', 'pirata_b': 'Pirata Arqueiro', 'capitao_pirata': 'Capitão Pirata', 'caribdis': 'Caríbdis'}
ITENS = {'barco_trirreme': '§6Trirreme', 'barco_argo': '§bArgo, o navio que fala'}
# vida do casco, caixa (largura, altura do convés), assentos (z para a frente; o primeiro é o do capitão), altura do assento, câmera
FICHA = {
    'trirreme': dict(vida=120, caixa=(2.5, .95), z=(-3.28, -2.16, -1.28, 1.47), y=1.05, cam=11),
    'argo': dict(vida=180, caixa=(3.1, 1.19), z=(-3.7, -2.44, -1.44, 1.69), y=1.31, cam=12),
    'barquinho': dict(vida=30, caixa=(1.4, .42), z=(-.55, .75), y=.32, cam=6),
    'navio_pirata': dict(vida=110, caixa=(2.4, .95), z=(-2.6, 1.6, 0, -1.4), y=.95, cam=10),
}


# ------------------------------------------------------------------ comportamento
def _int(a, b, d=0): return {'type': 'int', 'range': [a, b], 'default': d, 'client_sync': True}
def _barco(mid):
    F = FICHA[mid]; pirata = mid == 'navio_pirata'
    c = {
        'minecraft:type_family': {'family': ['olimpo_barco', 'inanimate'] + (['olimpo_navio_pirata'] if pirata else [])},
        'minecraft:health': {'value': F['vida'], 'max': F['vida']},
        'minecraft:collision_box': {'width': F['caixa'][0], 'height': F['caixa'][1]}, 'minecraft:is_collidable': {},
        'minecraft:physics': {'has_gravity': False}, 'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False},
        'minecraft:knockback_resistance': {'value': 1.0}, 'minecraft:movement': {'value': 0.0}, 'minecraft:fire_immune': {}, 'minecraft:persistent': {},
        'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True, 'generates_bubbles': False},
        'minecraft:body_rotation_always_follows_head': {}, 'minecraft:nameable': {}, 
        'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]},   # a vida do casco é do script (batida, piratas, Caríbdis): ninguém perde o barco por um soco sem querer
        'minecraft:conditional_bandwidth_optimization': {'default_values': {'max_optimized_distance': 60.0, 'max_dropped_ticks': 10, 'use_motion_prediction_hints': True},
                                                         'conditional_values': [{'max_optimized_distance': 0.0, 'max_dropped_ticks': 0, 'use_motion_prediction_hints': True, 'conditional_values': [{'test': 'is_moving', 'subject': 'self'}]}]},
        'minecraft:rideable': {'seat_count': len(F['z']), 'controlling_seat': 0, 'crouching_skip_interact': True, 'pull_in_entities': False, 'interact_text': 'action.interact.olimpo_embarcar',
                               'family_types': ['olimpo_pirata'] if pirata else ['player', 'olimpo_pirata'],
                               'seats': [{'position': [0.0, F['y'], z], 'min_rider_count': i, 'max_rider_count': len(F['z']), 'third_person_camera_radius': float(F['cam']), 'camera_relax_distance_smoothing': 6.0} for i, z in enumerate(F['z'])]},
    }
    if mid in ('trirreme', 'argo'):   # agachado + tocar: guarda o barco vazio como item
        c['minecraft:interact'] = {'interactions': [{'on_interact': {'filters': {'all_of': [{'test': 'is_family', 'subject': 'other', 'value': 'player'}, {'test': 'is_sneaking', 'subject': 'other', 'value': True}, {'test': 'rider_count', 'subject': 'self', 'value': 0}]}}, 'interact_text': 'action.interact.olimpo_guardar_barco', 'cooldown': 1.0, 'swing': True}]}
    p = {'olimpo:remo': _int(0, 3), 'olimpo:inclina': _int(-12, 12), 'olimpo:mar': _int(0, 3), 'olimpo:afunda': {'type': 'bool', 'default': False, 'client_sync': True}}
    if mid != 'barquinho': p['olimpo:vela'] = _int(0, 4)
    if mid == 'argo': p['olimpo:fala'] = {'type': 'bool', 'default': False, 'client_sync': True}
    return entity(mid, c, props=p)


def _pirata(mid):
    vida, dano = {'pirata': (26, 5), 'pirata_b': (20, 3), 'capitao_pirata': (60, 8)}[mid]
    c = walker(base(vida, .27, .6, 1.9, ['olimpo_pirata', 'monster'])); c['minecraft:type_family'] = {'family': ['olimpo_pirata', 'monster', 'mob']}
    c = monster(ranged(c, 'minecraft:arrow', (2.0, 3.4), 24) if mid == 'pirata_b' else hostile(c, dano))
    if mid == 'pirata_b': c['minecraft:attack'] = {'damage': dano}
    c['minecraft:behavior.hurt_by_target'] = {'priority': 1, 'entity_types': [{'filters': {'test': 'is_family', 'subject': 'other', 'operator': '!=', 'value': 'olimpo_pirata'}, 'max_dist': 32}]}
    c['minecraft:navigation.walk'] = {'can_path_over_water': True, 'avoid_water': False, 'can_swim': True, 'avoid_damage_blocks': True, 'can_open_doors': False}
    c['minecraft:loot'] = {'table': f'loot_tables/entities/olimpo/{mid}.json'}
    if mid == 'capitao_pirata': c['minecraft:knockback_resistance'] = {'value': .5}
    return entity(mid, c)


def _caribdis():
    """só perigo: ninguém machuca, ninguém empurra; aparece, puxa e some (o script cuida)"""
    return entity('caribdis', {'minecraft:type_family': {'family': ['olimpo_caribdis', 'inanimate']}, 'minecraft:health': {'value': 100, 'max': 100}, 'minecraft:collision_box': {'width': .1, 'height': .1},
        'minecraft:physics': {'has_gravity': False, 'has_collision': False}, 'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False}, 'minecraft:knockback_resistance': {'value': 1.0}, 'minecraft:movement': {'value': 0.0}, 'minecraft:fire_immune': {},
        'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True, 'generates_bubbles': False}, 'minecraft:persistent': {}, 'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]}},
        props={'olimpo:some': {'type': 'bool', 'default': False, 'client_sync': True}}, spawnable=False)


def entidades(): return {**{k: _barco(k) for k in FICHA}, **{k: _pirata(k) for k in ('pirata', 'pirata_b', 'capitao_pirata')}, 'caribdis': _caribdis()}
def saques():
    D = 'olimpo:dracma'
    return {'pirata': [pool([item(D, 1, 3)]), pool([item('minecraft:bone', 1, 1, weight=1), item('minecraft:cooked_cod', 1, 2, weight=2), item('minecraft:gold_nugget', 2, 6, weight=2)])],
            'pirata_b': [pool([item(D, 1, 3)]), pool([item('minecraft:arrow', 2, 6)])],
            'capitao_pirata': [pool([item(D, 6, 12)]), pool([item('minecraft:gold_ingot', 2, 4)])]}
def itens(): return {k: itm(k, n, 'items', 1, {'minecraft:rarity': 'epic' if 'argo' in k else 'rare', 'minecraft:hand_equipped': False, 'minecraft:liquid_clipped': True}) for k, n in ITENS.items()}


# ------------------------------------------------------------------ modelos dos piratas (braços e pernas soltos: no jogo eles se mexem)
def _solto(f):
    P = MP.pessoa
    def p(nome, *a, **k): k['perna'] = (0, 0); k['braco'] = ((16, 8), (8, 8)); return P(nome, *a, **k)
    MP.pessoa = p
    try: return f()
    finally: MP.pessoa = P
def _arqueiro():
    m = MP.pessoa('pirata_b', MP.PELES[1], MP.CABELOS[3], tunica=None, musculo=True, barra='#2a2a34', brava=True, chapeu='lenco', tapa_olho=True)
    m.bones[1].add([-4.4, 6, -2.5], [8.8, 6.6, 5], '#2a2a34', 'cloth', decor={'all': [(0, 0, 9, 1, '#8a2020')]}); e = MP.mao(m, 'left_arm'); A3.arco(e, [6, 13, 0], .9); return m
PIRATAS = {'pirata': MP.pirata, 'pirata_b': _arqueiro, 'capitao_pirata': MP.capitao_pirata}
def modelo(mid): return _solto(PIRATAS[mid]) if mid in PIRATAS else MB.BARCOS[mid]()


# ------------------------------------------------------------------ redemoinho (água girando em volta da Caríbdis)
R_AGUA = 176   # raio em unidades (11 blocos)
def agua_girando():
    T = 128; im = Image.new('RGBA', (T, T)); px = im.load()
    for y in range(T):
        for x in range(T):
            dx, dy = x - T / 2 + .5, y - T / 2 + .5; r = math.hypot(dx, dy) / (T / 2)
            if r > 1 or r < .2: continue
            a = math.atan2(dy, dx); s = .5 + .5 * math.sin(a * 5 + math.log(r + .02) * 11); g = .5 + .5 * math.sin(a * 13 + math.log(r + .02) * 19 + 2)
            bei = min(1, (1 - r) * 3.2); esp = s ** 5; v = .55 + .45 * g
            if esp * v > .42: c, al = (236, 248, 252), int(225 * bei)
            elif s > .45: c, al = (120, 186, 206), int(150 * bei)
            else: c, al = (26, 74, 104), int((190 - 70 * r) * bei)
            px[x, y] = c + (al,)
    disco = lambda nome, r, y: {'name': nome, 'parent': 'root', 'pivot': [0, 0, 0], 'cubes': [{'origin': [-r, y, -r], 'size': [2 * r, 0, 2 * r], 'uv': {'up': {'uv': [T, T], 'uv_size': [-T, -T]}}}]}
    g = {'format_version': '1.12.0', 'minecraft:geometry': [{'description': {'identifier': 'geometry.olimpo.redemoinho', 'texture_width': T, 'texture_height': T, 'visible_bounds_width': 26, 'visible_bounds_height': 8, 'visible_bounds_offset': [0, 2, 0]},
        'bones': [{'name': 'root', 'pivot': [0, 0, 0]}, disco('gira_a', R_AGUA, .6), disco('gira_b', R_AGUA * .72, 1.4), disco('gira_c', R_AGUA * .47, 2.2)]}]}
    return g, im


# ------------------------------------------------------------------ movimentos
A = 'animation.olimpo.barco.'; P = "query.property('olimpo:%s')"
def pre(mid):
    """contas feitas uma vez por quadro: fase da remada, vela enchendo, inclinação e balanço do mar"""
    L = ['variable.dt = math.clamp(query.delta_time, 0.0, 0.05);',
         f"variable.rem = {P % 'remo'};", 'variable.rf = variable.rf + ((variable.rem > 0 ? 1 : 0) - variable.rf) * math.min(1, variable.dt * 3);',
         'variable.fr = variable.fr + variable.dt * (variable.rem == 1 ? 130 : (variable.rem == 2 ? 215 : (variable.rem == 3 ? -110 : 0)));', 'variable.fr = variable.fr > 3600 ? variable.fr - 3600 : (variable.fr < 0 ? variable.fr + 3600 : variable.fr);',
         f"variable.inc = variable.inc + ({P % 'inclina'} - variable.inc) * math.min(1, variable.dt * 2.2);",
         f"variable.mar = variable.mar + (({P % 'mar'} == 0 ? 1.1 : ({P % 'mar'} == 1 ? 2.4 : ({P % 'mar'} == 2 ? 7 : 8.5))) - variable.mar) * math.min(1, variable.dt * .6);",
         f"variable.af = math.min(1, variable.af + ({P % 'afunda'} ? variable.dt * .3 : 0));",
         'variable.arf = (math.sin(query.life_time * 62 + variable.fase) * .7 + math.sin(query.life_time * 97) * .3) * variable.mar;', 'variable.jog = (math.sin(query.life_time * 48 + variable.fase + 80) * .75 + math.sin(query.life_time * 81) * .25) * variable.mar;']
    if mid != 'barquinho': L += [f"variable.vl = variable.vl + ({P % 'vela'} * .25 - variable.vl) * math.min(1, variable.dt * 1.3);", 'variable.pano = math.sin(query.life_time * 210) * .05 + math.sin(query.life_time * 330) * .03;']
    if mid == 'argo': L.append(f"variable.fl = variable.fl + (({P % 'fala'} ? 1 : 0) - variable.fl) * math.min(1, variable.dt * 5);")
    filas = {'trirreme': 3}.get(mid, 1)
    for k in range(filas):   # rema: pá na água indo para trás, sai, volta por cima
        f = f'variable.fr - {k * 14}'; L += [f'variable.ry{k} = math.cos({f}) * 21 * variable.rf;', f'variable.rz{k} = (math.max(-.35, math.sin({f})) * 11 - 1) * variable.rf;']
    return L
INICIO = ['variable.fase = math.random(0, 360);', 'variable.dt = 0;'] + [f'variable.{v} = 0;' for v in ('rem', 'rf', 'fr', 'inc', 'mar', 'af', 'arf', 'jog', 'vl', 'pano', 'fl')]


def anims(ossos):
    """ossos = {barco: [nomes]}"""
    R = {}
    for mid, L in ossos.items():
        b = {'balanco': {'rotation': ['variable.arf * .55 - variable.af * 26', 0, 'variable.jog + variable.inc + variable.af * 14'], 'position': [0, '-variable.af * 14', 0]}}
        for n in L:
            if n.startswith('remo_'):
                _, k, i = n.split('_'); k = k if k.isdigit() else '0'; l = 1 if i[0] == 'e' else -1
                b[n] = {'rotation': [0, ('' if l > 0 else '-') + f'variable.ry{k}', ('-' if l > 0 else '') + f'variable.rz{k}']}
        if 'vela' in L: b['vela'] = {'scale': ['.96 + variable.vl * .04', '.16 + variable.vl * .84', '.3 + variable.vl * (.72 + variable.pano)']}
        for l, s in (('leme_d', ''), ('leme_e', '')):
            if l in L: b[l] = {'rotation': [0, 'variable.inc * 2.2', 0]}
        if 'atena_cabeca' in L: b['atena_cabeca'] = {'rotation': ['variable.fl * (math.sin(query.life_time * 520) * 4 - 3)', 'math.sin(query.life_time * 21) * 9 * (1 - variable.fl) + variable.fl * math.sin(query.life_time * 90) * 12', 0]}
        R[A + mid] = {'loop': True, 'bones': b}
    # Caríbdis: sobe do fundo, a boca abre e fecha, a garganta gira, os tentáculos chicoteiam
    s = lambda v, f=0: f'math.sin(query.life_time * {v} + {f})'
    b = {'root': {'position': [0, '(variable.nasce - 1) * 74', 0]}, 'corpo': {'rotation': [f'{s(34)} * 2', 'query.life_time * -14', f'{s(27, 60)} * 2']}, 'beico': {'scale': [f'1 + {s(75)} * .05', f'1 + {s(75, 40)} * .14', f'1 + {s(75)} * .05']},
         'gengiva': {'rotation': [0, 'query.life_time * 26', 0], 'scale': [f'1 + {s(75, 30)} * .07', 1, f'1 + {s(75, 30)} * .07']}, 'garganta': {'rotation': [0, 'query.life_time * -52', 0], 'scale': [f'1 + {s(75, 60)} * .1', 1, f'1 + {s(75, 60)} * .1']}, 'fundo': {'rotation': [0, 'query.life_time * 80', 0]},
         'gira_a': {'rotation': [0, 'query.life_time * -46', 0]}, 'gira_b': {'rotation': [0, 'query.life_time * -78', 0]}, 'gira_c': {'rotation': [0, 'query.life_time * -130', 0]}}
    for i in range(7):
        for k in range(9): b[f'tent{i}_{k}'] = {'rotation': [f'{s(88, i * 51 - k * 24)} * {3 + k * .9:.1f}', 0, f'{s(61, i * 77 - k * 20)} * {2 + k * .8:.1f}']}
    R['animation.olimpo.caribdis.vive'] = {'loop': True, 'bones': b}
    # piratas: golpe de espada (tocado pelo script quando estão no barco) e equilíbrio no convés
    R['animation.olimpo.pirata.golpe'] = {'loop': False, 'animation_length': .6, 'bones': {
        'right_arm': {'rotation': {'0.0': [0, 0, 0], '0.18': [-138, 0, 16], '0.32': [-30, -22, 0], '0.42': [-18, -26, 0], '0.6': [0, 0, 0]}}, 'item': {'rotation': {'0.0': [0, 0, 0], '0.18': [30, 0, 0], '0.32': [92, 0, 0], '0.42': [86, 0, 0], '0.6': [0, 0, 0]}},
        'body': {'rotation': {'0.0': [0, 0, 0], '0.18': [-6, 14, 0], '0.32': [14, -16, 0], '0.6': [0, 0, 0]}}}}
    R['animation.olimpo.pirata.ataca'] = {'loop': True, 'bones': {'right_arm': {'rotation': ['-110 * math.sin(variable.attack_time * 180)', '-20 * math.sin(variable.attack_time * 180)', 0]}, 'item': {'rotation': ['70 * math.sin(variable.attack_time * 180)', 0, 0]}, 'body': {'rotation': ['10 * math.sin(variable.attack_time * 180)', '-12 * math.sin(variable.attack_time * 180)', 0]}}}
    R['animation.olimpo.pirata.convés'.replace('é', 'e')] = {'loop': True, 'bones': {'root': {'position': [0, -1.8, 0]}, 'right_leg': {'rotation': [14, 0, 7]}, 'left_leg': {'rotation': [-14, 0, -7]}, 'body': {'rotation': [6, 0, f'{s(70)} * 4']}, 'left_arm': {'rotation': [f'-14 + {s(83)} * 8', 0, f'-22 + {s(70)} * 8']}}}
    return {'format_version': '1.10.0', 'animations': R}


# ------------------------------------------------------------------ visual
def build_rp(rp, write):
    os.makedirs(f'{rp}/textures/entity', exist_ok=True); ossos = {}
    for mid in NOMES:
        m = modelo(mid); g, img = m.build(); img.save(f'{rp}/textures/entity/olimpo_{mid}.png'); d = g['minecraft:geometry'][0]['description']
        if mid not in PIRATAS: r = {'trirreme': 14, 'argo': 16, 'navio_pirata': 12, 'barquinho': 6, 'caribdis': 26}[mid]; d.update({'visible_bounds_width': r, 'visible_bounds_height': 11 if mid != 'barquinho' else 3, 'visible_bounds_offset': [0, 4 if mid != 'barquinho' else 1, 0]})
        write(f'{rp}/models/entity/olimpo_{mid}.geo.json', g); nomes = [b.name for b in m.bones]
        D = {'identifier': 'olimpo:' + mid, 'materials': {'default': 'entity_alphatest'}, 'textures': {'default': 'textures/entity/olimpo_' + mid}, 'geometry': {'default': d['identifier']}, 'render_controllers': ['controller.render.olimpo.corpo']}
        if mid in FICHA: ossos[mid] = nomes; D.update({'animations': {'vive': A + mid}, 'scripts': {'initialize': INICIO + [f'variable.r{e}{k} = 0;' for e in 'yz' for k in range(3)], 'pre_animation': pre(mid), 'animate': ['vive']}}); D['spawn_egg'] = {'base_color': '#8a5e34', 'overlay_color': {'trirreme': '#a3262a', 'argo': '#2f5fa8', 'barquinho': '#e8e2d0'}.get(mid, '#26242b')}
        elif mid == 'caribdis':
            ga, ia = agua_girando(); ia.save(f'{rp}/textures/entity/olimpo_redemoinho.png'); write(f'{rp}/models/entity/olimpo_redemoinho.geo.json', ga)
            D['materials']['agua'] = 'entity_alphablend'; D['textures']['agua'] = 'textures/entity/olimpo_redemoinho'; D['geometry']['agua'] = 'geometry.olimpo.redemoinho'; D['render_controllers'].append('controller.render.olimpo.redemoinho')
            D.update({'animations': {'vive': 'animation.olimpo.caribdis.vive'}, 'scripts': {'initialize': ['variable.nasce = 0;'], 'pre_animation': [f"variable.nasce = math.clamp(variable.nasce + math.clamp(query.delta_time, 0.0, 0.05) * ({P % 'some'} ? -.45 : .4), 0, 1);"], 'animate': ['vive']}})
        else:
            Q = 'animation.olimpo.povo.'; an = {'anda': Q + 'anda', 'respira': Q + 'respira', 'look_at_target': 'animation.common.look_at_target', 'conves': 'animation.olimpo.pirata.conves', 'golpe': 'animation.olimpo.pirata.golpe'}
            faz = [{'anda': 'query.is_riding ? 0 : query.modified_move_speed'}, 'look_at_target', 'respira', {'conves': 'query.is_riding'}]
            if mid == 'pirata_b': an['arco'] = Q + 'arco'; faz.append({'arco': 'query.has_target'})
            else: an['ataca'] = 'animation.olimpo.pirata.ataca'; faz.append({'ataca': 'variable.attack_time > 0'})
            if 'capa' in nomes: an['capa'] = Q + 'capa'; faz.append('capa')
            D.update({'animations': an, 'scripts': {'scale': str(round(.9375 * m.humano['escala'], 4)), 'initialize': ['variable.fase = math.random(0, 360);'], 'animate': faz}, 'spawn_egg': {'base_color': '#8a2020', 'overlay_color': '#26242b'}})
        write(f'{rp}/entity/olimpo_{mid}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': D}})
    write(f'{rp}/animations/olimpo_barcos.animation.json', anims(ossos))
    write(f'{rp}/render_controllers/olimpo_barcos.render_controllers.json', {'format_version': '1.10.0', 'render_controllers': {'controller.render.olimpo.redemoinho': {'geometry': 'Geometry.agua', 'materials': [{'*': 'Material.agua'}], 'textures': ['Texture.agua']}}})


def sons():
    """vozes dos piratas: sons do próprio jogo, mais graves"""
    e = {'ambient': 'mob.vindicator.idle', 'hurt': 'mob.vindicator.hurt', 'death': 'mob.vindicator.death'}
    return {f'olimpo:{k}': {'volume': .8, 'pitch': [t - .05, t + .05], 'events': e} for k, t in (('pirata', .95), ('pirata_b', 1.1), ('capitao_pirata', .72))}


# ------------------------------------------------------------------ ícones (desenhados aqui)
def icones(out):
    L = ["......m.........", "......mvvvv.....", "....vvmvvvvv....", "...vvvmvvsvvv...", "...vvsmvsssvv...", "...vvsmvvsvvv...", "...vvvmvvvvvv...", "....vvmvvvvv..p.", "o.....m......pp.", "oo....m.....pp..", ".kwwwwwwwwwwwk..", "bkfffffffffffk..", "bbkwwwwwwwwwk...", "..rkkkkkkkkkr...", ".r..r..r..r..r..", "................"]; assert all(len(l) == 16 for l in L)
    for k, C in (('barco_trirreme', {'v': (241, 232, 210), 's': (176, 40, 40), 'f': (163, 38, 42), 'w': (154, 106, 58), 'p': (122, 79, 42), 'o': (181, 129, 63)}), ('barco_argo', {'v': (47, 95, 168), 's': (240, 212, 136), 'f': (217, 177, 58), 'w': (192, 141, 76), 'p': (47, 95, 168), 'o': (217, 177, 58)})):
        C = {**C, 'm': (92, 62, 36), 'k': (62, 40, 24), 'b': (199, 140, 70), 'r': (214, 163, 92)}
        im = Image.new('RGBA', (16, 16)); [im.putpixel((x, y), C[c] + (255,)) for y, l in enumerate(L) for x, c in enumerate(l) if c in C]; im.save(f'{out}/olimpo_{k}.png')
    return list(ITENS)


def build_bp(bp, write):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    for k, v in saques().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', {'pools': v})
