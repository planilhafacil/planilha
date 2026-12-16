# Montarias (Parte 2, Etapa 6): Pégaso, Grifo e Hipocampo.
# São cópias do cavalo do Minecraft (arquivo público do Mojang/bedrock-samples), então domar, selar,
# a tela da sela e o pulo funcionam igual ao cavalo. Mudanças:
#  - sem cores/manchas de cavalo e sem armadura de cavalo (só a sela);
#  - comida de domar própria (Pégaso: maçã/cenoura; Grifo: carne; Hipocampo: peixe);
#  - Pégaso e Grifo voam: o script troca o grupo 'olimpo:voando' (sem gravidade, controle no ar, PULAR sobe);
#  - Hipocampo vive na água e nada rápido: o script troca o grupo 'olimpo:nadando' quando entra na água;
#  - não tomam dano de queda; quem monta não cai do Hipocampo embaixo d'água.
import json, copy
from build_bp import write, item, pool
import build_bp_nether

MONTARIAS = {
    'pegaso': dict(vida=40, chao=0.3, pulo=0.9, caixa=(1.4, 1.6), assento=[0.0, 1.1, -0.2],
                   voo=dict(vel=0.085, sobe=0.45),
                   domar=[('wheat', 3), ('sugar', 3), ('apple', 4), ('carrot', 4), ('golden_carrot', 6), ('golden_apple', 12)],
                   cura=[('wheat', 2), ('sugar', 1), ('apple', 3), ('carrot', 3), ('hay_block', 20), ('golden_carrot', 4), ('golden_apple', 10)],
                   cria=['golden_carrot', 'golden_apple'], atrai=['golden_carrot', 'golden_apple', 'apple']),
    'grifo': dict(vida=50, chao=0.27, pulo=0.8, caixa=(1.6, 1.8), assento=[0.0, 1.3, -0.25],
                  voo=dict(vel=0.055, sobe=0.35),
                  domar=[('beef', 5), ('porkchop', 5), ('chicken', 5), ('mutton', 5), ('rabbit', 5), ('cooked_beef', 7),
                         ('cooked_porkchop', 7), ('cooked_chicken', 7), ('cooked_mutton', 7), ('golden_apple', 12)],
                  cura=[('beef', 4), ('porkchop', 4), ('chicken', 3), ('mutton', 3), ('rabbit', 3), ('cooked_beef', 8),
                        ('cooked_porkchop', 8), ('cooked_chicken', 6), ('cooked_mutton', 6), ('golden_apple', 10)],
                  cria=['golden_apple', 'cooked_beef'], atrai=['beef', 'cooked_beef', 'golden_apple']),
    'hipocampo': dict(vida=36, chao=0.2, pulo=0.6, caixa=(1.4, 1.4), assento=[0.0, 1.0, -0.25],
                      domar=[('cod', 4), ('salmon', 4), ('tropical_fish', 6), ('kelp', 2), ('dried_kelp', 3), ('golden_carrot', 6)],
                      cura=[('cod', 3), ('salmon', 3), ('tropical_fish', 4), ('kelp', 1), ('dried_kelp', 2), ('golden_carrot', 4)],
                      cria=['tropical_fish', 'golden_carrot'], atrai=['cod', 'salmon', 'tropical_fish']),
}


def montaria(nome, cfg):
    ident = 'olimpo:' + nome
    d = build_bp_nether.original('horse')
    d = json.loads(json.dumps(d).replace('"minecraft:horse"', '"%s"' % ident))
    e = d['minecraft:entity']
    e['description'].update({'identifier': ident, 'runtime_identifier': 'minecraft:horse', 'is_spawnable': True,
                             'is_summonable': True, 'is_experimental': False})
    c = e['components']
    g = e['component_groups']
    ev = e['events']
    # sem cores e manchas de cavalo
    for k in [k for k in g if k.startswith('minecraft:base_') or k.startswith('minecraft:markings_')]: del g[k]
    for k in [k for k in ev if k.startswith('minecraft:make_')]: del ev[k]
    ev['minecraft:entity_spawned'] = ev['minecraft:entity_spawned']['sequence'][0]
    # família, vida, velocidade, pulo, caixa, comida
    c['minecraft:type_family']['family'] = list(dict.fromkeys(c['minecraft:type_family']['family'] + [nome, 'olimpo_montaria']))
    c['minecraft:health'] = {'value': cfg['vida'], 'max': cfg['vida']}
    c['minecraft:movement'] = {'value': cfg['chao']}
    c['minecraft:horse.jump_strength'] = {'value': cfg['pulo']}
    c['minecraft:collision_box'] = {'width': cfg['caixa'][0], 'height': cfg['caixa'][1]}
    c['minecraft:healable'] = {'items': [{'item': i, 'heal_amount': v} for i, v in cfg['cura']]}
    c['minecraft:behavior.tempt']['items'] = cfg['atrai']
    c['minecraft:offspring'] = {'inherit_tamed': False, 'offspring_pairs': {ident: ident},
                                'parent_centric_attribute_blending': ['minecraft:health']}
    c['minecraft:damage_sensor'] = {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}]}
    c['minecraft:equippable'] = {'slots': [s for s in c['minecraft:equippable']['slots'] if s['slot'] == 0]}  # só a sela
    c['minecraft:physics'] = {}
    g['minecraft:horse_adult']['minecraft:collision_box'] = dict(c['minecraft:collision_box'])
    g['minecraft:horse_adult']['minecraft:loot'] = {'table': 'loot_tables/entities/olimpo/%s.json' % nome}
    g['minecraft:horse_baby']['minecraft:collision_box'] = dict(c['minecraft:collision_box'])  # o scale 0,5 diminui a caixa
    g['minecraft:horse_baby']['minecraft:ageable']['feed_items'] = [{'item': i, 'growth': 0.05} for i, _ in cfg['cura']]
    # domar: comida própria; ao descer, a montaria volta a ter gravidade (para não ficar parada no ar)
    tm = g['minecraft:horse_wild']['minecraft:tamemount']
    tm['feed_items'] = [{'item': i, 'temper_mod': v} for i, v in cfg['domar']]
    for grupo in ('minecraft:horse_wild', 'minecraft:horse_tamed'):
        r = g[grupo]['minecraft:rideable']
        r['seats'] = [{'position': cfg['assento']}]
        r['on_rider_exit_event'] = 'olimpo:pousar'
    # domada: sem armadura de cavalo (só sela) e cria só com a mesma espécie
    it = g['minecraft:horse_tamed']['minecraft:interact']['interactions']
    g['minecraft:horse_tamed']['minecraft:interact']['interactions'] = [x for x in it if 'horse_armor' not in json.dumps(x)]
    g['minecraft:horse_tamed']['minecraft:breedable'] = {'require_tame': True, 'breeds_with': {ident: {}},
                                                        'breed_items': cfg['cria']}
    # sela: o controle no chão fica num grupo separado (o voo/nado troca de controle)
    sel = g['minecraft:horse_saddled']
    g['olimpo:controle_chao'] = {'minecraft:input_ground_controlled': sel.pop('minecraft:input_ground_controlled'),
                                 'minecraft:can_power_jump': sel.pop('minecraft:can_power_jump')}
    ev['minecraft:horse_saddled'] = {'add': {'component_groups': ['minecraft:horse_saddled', 'olimpo:controle_chao']}, 'play_sound': {'sound': 'saddle'}}
    ev['minecraft:horse_unsaddled'] = {'remove': {'component_groups': ['minecraft:horse_saddled', 'olimpo:controle_chao', 'olimpo:voando']},
                                       'add': {'component_groups': ['olimpo:chao']}}
    g['olimpo:chao'] = {'minecraft:physics': {}}
    controle_ar = {'minecraft:physics': {'has_gravity': False}, 'minecraft:can_fly': {},
                   'minecraft:input_air_controlled': {'strafe_speed_modifier': 0.6, 'backwards_movement_modifier': 0.4}}
    if 'voo' in cfg:
        g['olimpo:voando'] = dict(controle_ar, **{'minecraft:flying_speed': {'value': cfg['voo']['vel']},
                                                 'minecraft:vertical_movement_action': {'vertical_velocity': cfg['voo']['sobe']}})
    else:
        # Hipocampo dentro da água: nada para onde você olha, PULAR sobe; e nada rápido
        g['olimpo:voando'] = dict(controle_ar, **{'minecraft:flying_speed': {'value': 0.08}, 'minecraft:underwater_movement': {'value': 0.3},
                                                 'minecraft:vertical_movement_action': {'vertical_velocity': 0.4}})
    ev['olimpo:voar'] = {'remove': {'component_groups': ['olimpo:controle_chao', 'olimpo:chao']}, 'add': {'component_groups': ['olimpo:voando']}}
    ev['olimpo:pousar'] = {'sequence': [
        {'remove': {'component_groups': ['olimpo:voando']}, 'add': {'component_groups': ['olimpo:chao']}},
        {'filters': {'test': 'has_component', 'subject': 'self', 'value': 'minecraft:is_saddled'},
         'add': {'component_groups': ['olimpo:controle_chao']}}]}
    if nome == 'hipocampo':
        # bicho do mar: respira na água, não boia, nada sozinho pelo fundo e anda devagar na terra
        for k in ('minecraft:behavior.float', 'minecraft:buoyant', 'minecraft:navigation.walk', 'minecraft:movement.basic'):
            c.pop(k, None)
        c['minecraft:breathable'] = {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True}
        c['minecraft:navigation.generic'] = {'can_path_over_water': True, 'can_swim': True, 'can_walk': True, 'can_breach': True,
                                             'can_sink': False, 'avoid_damage_blocks': True}
        c['minecraft:movement.amphibious'] = {'max_turn': 15}
        c['minecraft:underwater_movement'] = {'value': 0.15}
        c['minecraft:behavior.random_swim'] = {'priority': 6, 'speed_multiplier': 1.0, 'xz_dist': 12, 'y_dist': 6, 'interval': 40}
        c['minecraft:behavior.random_stroll']['priority'] = 7
    return d


def loots():
    return {
        'pegaso': {'pools': [pool([item('minecraft:feather', 1, 3, looting=True)]), pool([item('minecraft:leather', 0, 2, looting=True)])]},
        'grifo': {'pools': [pool([item('minecraft:feather', 2, 4, looting=True)]), pool([item('minecraft:leather', 0, 2, looting=True)])]},
        'hipocampo': {'pools': [pool([item('minecraft:prismarine_shard', 0, 2, looting=True)]), pool([item('minecraft:cod', 1, 2)])]},
    }


def spawn_rules():
    luz = {'min': 7, 'max': 15, 'adjust_for_weather': False}
    R = {}
    # Pégaso: planícies (raro, sozinho ou em dupla)
    R['pegaso'] = [{'minecraft:spawns_on_surface': {}, 'minecraft:spawns_on_block_filter': 'minecraft:grass_block',
                    'minecraft:brightness_filter': luz, 'minecraft:weight': {'default': 2}, 'minecraft:herd': {'min_size': 1, 'max_size': 2},
                    'minecraft:density_limit': {'surface': 2},
                    'minecraft:biome_filter': {'test': 'has_biome_tag', 'operator': '==', 'value': 'plains'}}]
    # Grifo: montanhas (raro, sozinho)
    R['grifo'] = [{'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': luz, 'minecraft:weight': {'default': 3},
                   'minecraft:herd': {'min_size': 1, 'max_size': 1}, 'minecraft:density_limit': {'surface': 2},
                   'minecraft:biome_filter': {'any_of': [{'test': 'has_biome_tag', 'operator': '==', 'value': 'mountains'},
                                                         {'test': 'has_biome_tag', 'operator': '==', 'value': 'extreme_hills'}]}}]
    # Hipocampo: oceanos que não são gelados, embaixo d'água
    R['hipocampo'] = [{'minecraft:spawns_underwater': {}, 'minecraft:weight': {'default': 3}, 'minecraft:height_filter': {'min': 0, 'max': 64},
                       'minecraft:herd': {'min_size': 1, 'max_size': 2}, 'minecraft:density_limit': {'surface': 3, 'underground': 0},
                       'minecraft:biome_filter': [{'test': 'has_biome_tag', 'operator': '==', 'value': 'ocean'},
                                                  {'test': 'has_biome_tag', 'operator': '!=', 'value': 'frozen'}]}]
    return {k: {'format_version': '1.8.0', 'minecraft:spawn_rules': {
        'description': {'identifier': 'olimpo:' + k, 'population_control': 'animal'}, 'conditions': v}} for k, v in R.items()}


def build(bp):
    for k, cfg in MONTARIAS.items():
        write(f'{bp}/entities/olimpo_{k}.json', montaria(k, cfg))
    for k, v in loots().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', v)
    for k, v in spawn_rules().items(): write(f'{bp}/spawn_rules/olimpo_{k}.json', v)


# para o script: velocidade de cada uma (blocos por tique) e quanto sobe
VOO_SCRIPT = {'olimpo:pegaso': {'vel': 0.9, 'sobe': 0.45}, 'olimpo:grifo': {'vel': 0.6, 'sobe': 0.35}, 'olimpo:hipocampo': {'vel': 0.75, 'sobe': 0.4}}
