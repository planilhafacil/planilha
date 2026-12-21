# Gera o behavior pack (comportamento): entidades, drops, itens, receitas, bloco do altar.
import json, os, sys, copy

FV_ENT = '1.21.90'
FV_ITEM = '1.21.90'

def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)

PLAYER_TARGET = {'filters': {'any_of': [
    {'test': 'is_family', 'subject': 'other', 'value': 'player'},
    {'test': 'is_family', 'subject': 'other', 'value': 'irongolem'},
    {'test': 'is_family', 'subject': 'other', 'value': 'snowgolem'}]}, 'max_dist': 32}

def base(health, speed, w, h, families, xp='query.last_hit_by_player ? 5 : 0'):
    return {
        'minecraft:type_family': {'family': families + ['mob']},
        'minecraft:health': {'value': health, 'max': health},
        'minecraft:collision_box': {'width': w, 'height': h},
        'minecraft:movement': {'value': speed},
        'minecraft:physics': {},
        'minecraft:pushable': {'is_pushable': True, 'is_pushable_by_piston': True},
        'minecraft:nameable': {},
        'minecraft:is_hidden_when_invisible': {},
        'minecraft:conditional_bandwidth_optimization': {},
        'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0},
        'minecraft:experience_reward': {'on_death': xp},
        'minecraft:behavior.float': {'priority': 0},
        'minecraft:behavior.hurt_by_target': {'priority': 1},
        'minecraft:behavior.random_look_around': {'priority': 9},
        'minecraft:behavior.look_at_player': {'priority': 8, 'look_distance': 8, 'probability': 0.03},
    }

def walker(c, stroll=1.0):
    c.update({
        'minecraft:navigation.walk': {'can_path_over_water': True, 'avoid_water': True, 'avoid_damage_blocks': True, 'can_open_doors': False},
        'minecraft:movement.basic': {},
        'minecraft:jump.static': {},
        'minecraft:can_climb': {},
        'minecraft:behavior.random_stroll': {'priority': 7, 'speed_multiplier': stroll},
    })
    return c

def hostile(c, dmg, prio=3, speed_mult=1.0):
    c['minecraft:attack'] = {'damage': dmg}
    c['minecraft:behavior.melee_attack'] = {'priority': prio, 'speed_multiplier': speed_mult, 'track_target': True}
    c['minecraft:behavior.nearest_attackable_target'] = {'priority': 2, 'must_see': True, 'reselect_targets': True, 'within_radius': 32, 'entity_types': [copy.deepcopy(PLAYER_TARGET)]}
    return c

def ranged(c, proj, interval=(1.5, 3.0), radius=15, aux=None, prio=2):
    c['minecraft:behavior.ranged_attack'] = {'priority': prio, 'speed_multiplier': 1.0, 'attack_interval_min': interval[0], 'attack_interval_max': interval[1], 'attack_radius': radius}
    c['minecraft:shooter'] = {'def': proj}
    if aux is not None: c['minecraft:shooter']['aux_val'] = aux
    c['minecraft:behavior.nearest_attackable_target'] = {'priority': 2, 'must_see': True, 'reselect_targets': True, 'within_radius': 32, 'entity_types': [copy.deepcopy(PLAYER_TARGET)]}
    return c

def monster(c):
    c['minecraft:despawn'] = {'despawn_from_distance': {}}
    return c

def boss(c, nome, name_hud=55):
    c['minecraft:boss'] = {'should_darken_sky': False, 'hud_range': name_hud, 'name': nome}
    c['minecraft:persistent'] = {}
    c['minecraft:knockback_resistance'] = {'value': 1.0}
    c['minecraft:damage_sensor'] = {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}, {'cause': 'suffocation', 'deals_damage': 'no'}, {'cause': 'drowning', 'deals_damage': 'no'}]}
    c['minecraft:behavior.nearest_attackable_target'] = {'priority': 2, 'must_see': False, 'reselect_targets': True, 'within_radius': 40, 'entity_types': [{'filters': {'test': 'is_family', 'subject': 'other', 'value': 'player'}, 'max_dist': 48}]}
    return c

def entity(mid, comps, groups=None, events=None, props=None, spawnable=True):
    desc = {'identifier': f'olimpo:{mid}', 'is_spawnable': spawnable, 'is_summonable': True, 'is_experimental': False}
    if props: desc['properties'] = props
    e = {'description': desc, 'components': comps}
    if groups: e['component_groups'] = groups
    if events: e['events'] = events
    return {'format_version': FV_ENT, 'minecraft:entity': e}

def revanche(mid):
    """Grupo e evento 'olimpo:revanche': o guardião que volta para a missão troca o prêmio (sem filhote)."""
    return {'groups': {'olimpo:revanche': {'minecraft:loot': {'table': f'loot_tables/entities/olimpo/{mid}_revanche.json'}}},
            'events': {'olimpo:revanche': {'add': {'component_groups': ['olimpo:revanche']}}}}

def da_arena(mid):
    """Grupo e evento 'olimpo:da_arena': o chefão da Arena não deixa a arma lendária dele (ela só cai nos covis e templos)."""
    return {'groups': {'olimpo:da_arena': {'minecraft:loot': {'table': f'loot_tables/entities/olimpo/{mid}_arena.json'}}},
            'events': {'olimpo:da_arena': {'add': {'component_groups': ['olimpo:da_arena']}}}}

def loot_for(mid, comps):
    comps['minecraft:loot'] = {'table': f'loot_tables/entities/olimpo/{mid}.json'}
    return comps

# ---------------- entidades ----------------
def entities():
    E = {}
    # Hoplita (no lugar do zumbi)
    c = monster(hostile(walker(base(24, 0.23, 0.6, 1.95, ['hoplita', 'undead', 'monster'])), 4))
    c['minecraft:burns_in_daylight'] = {}
    c['minecraft:behavior.flee_sun'] = {'priority': 4, 'speed_multiplier': 1.0}
    E['hoplita'] = entity('hoplita', loot_for('hoplita', c))
    # Centauro (no lugar do esqueleto)
    c = monster(ranged(walker(base(22, 0.3, 1.1, 2.3, ['centauro', 'monster'])), 'minecraft:arrow', (1.2, 2.5), 16))
    E['centauro'] = entity('centauro', loot_for('centauro', c))
    # Aracne (no lugar da aranha)
    c = monster(hostile(walker(base(18, 0.32, 1.3, 1.5, ['aracne', 'arthropod', 'monster'])), 3))
    c['minecraft:navigation.climb'] = c.pop('minecraft:navigation.walk')
    c['minecraft:mark_variant'] = {'value': 0}
    c['minecraft:behavior.leap_at_target'] = {'priority': 4, 'yd': 0.4, 'must_be_on_ground': False}
    E['aracne'] = entity('aracne', loot_for('aracne', c))
    # Autômato de Bronze (no lugar do creeper)
    c = monster(walker(base(20, 0.22, 0.7, 1.9, ['automato', 'monster'])))
    c['minecraft:behavior.nearest_attackable_target'] = {'priority': 1, 'must_see': True, 'reselect_targets': True, 'within_radius': 24, 'entity_types': [{'filters': {'test': 'is_family', 'subject': 'other', 'value': 'player'}, 'max_dist': 16}]}
    c['minecraft:behavior.swell'] = {'priority': 2, 'start_distance': 2.5, 'stop_distance': 6.0}
    c['minecraft:behavior.melee_attack'] = {'priority': 4, 'speed_multiplier': 1.25, 'track_target': False, 'reach_multiplier': 0.0}
    c['minecraft:target_nearby_sensor'] = {'inside_range': 2.5, 'outside_range': 6.0, 'must_see': True,
        'on_inside_range': {'event': 'olimpo:comecar_explodir', 'target': 'self'},
        'on_outside_range': {'event': 'olimpo:parar_explodir', 'target': 'self'}}
    groups = {'olimpo:explodindo': {'minecraft:explode': {'fuse_length': 1.5, 'fuse_lit': True, 'power': 3, 'causes_fire': False, 'destroy_affected_by_griefing': True}}}
    events = {'olimpo:comecar_explodir': {'add': {'component_groups': ['olimpo:explodindo']}},
              'olimpo:parar_explodir': {'remove': {'component_groups': ['olimpo:explodindo']}}}
    E['automato'] = entity('automato', loot_for('automato', c), groups, events)
    # Sombra do Submundo (no lugar do enderman)
    c = monster(walker(base(40, 0.3, 0.6, 2.9, ['sombra', 'monster'])))
    c['minecraft:attack'] = {'damage': 7}
    c['minecraft:behavior.melee_attack'] = {'priority': 2, 'speed_multiplier': 1.2, 'track_target': True}
    c['minecraft:teleport'] = {'random_teleports': True, 'max_random_teleport_time': 30, 'random_teleport_cube': [32, 16, 32], 'target_distance': 16, 'target_teleport_chance': 0.05, 'light_teleport_chance': 0.05}
    c['minecraft:looked_at'] = {'search_radius': 64, 'set_target': 'once_and_stop_scanning', 'find_players_only': True, 'looked_at_cooldown': 5, 'field_of_view': 5, 'scale_fov_by_distance': True, 'line_of_sight_obstruction_type': 'collision_for_camera'}
    c['minecraft:damage_sensor'] = {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}]}
    E['sombra'] = entity('sombra', loot_for('sombra', c))
    # Harpia (no lugar do phantom, e também nas montanhas)
    c = monster(hostile(base(16, 0.3, 0.9, 1.3, ['harpia', 'monster']), 4, 3, 1.4))
    c.update({
        'minecraft:navigation.hover': {'can_path_over_water': True, 'can_sink': False, 'can_pass_doors': False, 'can_path_from_air': True, 'avoid_water': True, 'avoid_damage_blocks': True, 'avoid_sun': False},
        'minecraft:movement.hover': {},
        'minecraft:can_fly': {},
        'minecraft:flying_speed': {'value': 0.3},
        'minecraft:jump.static': {},
        'minecraft:behavior.random_hover': {'priority': 7, 'xz_dist': 10, 'y_dist': 6, 'y_offset': -1, 'interval': 1, 'hover_height': [2, 6]},
        'minecraft:damage_sensor': {'triggers': [{'cause': 'fall', 'deals_damage': 'no'}]},
    })
    E['harpia'] = entity('harpia', loot_for('harpia', c))
    # Feiticeira de Circe (no lugar da bruxa)
    c = monster(ranged(walker(base(26, 0.25, 0.6, 1.95, ['feiticeira', 'monster'])), 'minecraft:splash_potion', (3, 5), 10, aux=23))
    E['feiticeira'] = entity('feiticeira', loot_for('feiticeira', c))
    # Tritão (no lugar do afogado)
    c = monster(hostile(base(22, 0.23, 0.6, 1.95, ['tritao', 'monster']), 4))
    c.update({
        'minecraft:navigation.generic': {'is_amphibious': True, 'can_path_over_water': True, 'can_swim': True, 'can_walk': True, 'can_breach': True, 'avoid_damage_blocks': True},
        'minecraft:movement.amphibious': {'max_turn': 15},
        'minecraft:underwater_movement': {'value': 0.08},
        'minecraft:jump.static': {},
        'minecraft:can_climb': {},
        'minecraft:breathable': {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True},
        'minecraft:behavior.random_stroll': {'priority': 7, 'speed_multiplier': 1.0},
        'minecraft:behavior.random_swim': {'priority': 7, 'speed_multiplier': 1.0, 'xz_dist': 10, 'y_dist': 7},
    })
    del c['minecraft:behavior.float']
    E['tritao'] = entity('tritao', loot_for('tritao', c))
    # Filhote de Hidra (no lugar do slime)
    c = monster(hostile(walker(base(12, 0.28, 0.8, 0.7, ['filhote_hidra', 'monster'])), 3))
    groups = {'olimpo:pequeno': {'minecraft:scale': {'value': 0.6}, 'minecraft:health': {'value': 6, 'max': 6},
                                 'minecraft:attack': {'damage': 2}, 'minecraft:collision_box': {'width': 0.5, 'height': 0.45},
                                 'minecraft:experience_reward': {'on_death': 'query.last_hit_by_player ? 2 : 0'}}}
    events = {'olimpo:virar_pequeno': {'add': {'component_groups': ['olimpo:pequeno']}}}
    E['filhote_hidra'] = entity('filhote_hidra', loot_for('filhote_hidra', c), groups, events)

    # -------- chefões --------
    c = boss(nome='Minotauro', c=hostile(walker(base(220, 0.28, 1.4, 3.0, ['minotauro', 'olimpo_chefe', 'monster'], '120')), 12, 3, 1.15))
    E['minotauro'] = entity('minotauro', loot_for('minotauro', c), **da_arena('minotauro'))
    c = boss(nome='Medusa', c=hostile(walker(base(180, 0.24, 1.2, 2.5, ['medusa', 'olimpo_chefe', 'monster'], '120')), 9))
    E['medusa'] = entity('medusa', loot_for('medusa', c), **da_arena('medusa'))
    c = boss(nome='Hidra de Lerna', c=hostile(walker(base(260, 0.22, 2.6, 3.0, ['hidra', 'olimpo_chefe', 'monster'], '150')), 10))
    props = {'olimpo:cabecas': {'type': 'int', 'range': [3, 5], 'default': 3, 'client_sync': True}}
    E['hidra'] = entity('hidra', loot_for('hidra', c), props=props, **da_arena('hidra'))
    c = boss(nome='Ciclope', c=ranged(walker(base(240, 0.22, 2.0, 4.0, ['ciclope', 'olimpo_chefe', 'monster'], '150')), 'olimpo:pedra', (2.5, 4.0), 22))
    c['minecraft:behavior.nearest_attackable_target'] = {'priority': 2, 'must_see': False, 'reselect_targets': True, 'within_radius': 40, 'entity_types': [{'filters': {'test': 'is_family', 'subject': 'other', 'value': 'player'}, 'max_dist': 48}]}
    E['ciclope'] = entity('ciclope', loot_for('ciclope', c), props={'olimpo:pedra_na_mao': {'type': 'bool', 'default': False, 'client_sync': True}}, **da_arena('ciclope'))
    # pedaço de monstro que voa quando ele morre (física): não apanha, não ataca, some sozinho
    E['pedaco'] = {'format_version': FV_ENT, 'minecraft:entity': {
        'description': {'identifier': 'olimpo:pedaco', 'is_spawnable': False, 'is_summonable': True, 'is_experimental': False,
                        'properties': {'olimpo:peca': {'type': 'int', 'range': [0, 255], 'default': 0, 'client_sync': True},
                                       'olimpo:tex': {'type': 'int', 'range': [0, 63], 'default': 0, 'client_sync': True},
                                       'olimpo:escala': {'type': 'float', 'range': [0.1, 4.0], 'default': 1.0, 'client_sync': True}}},
        'components': {
            'minecraft:type_family': {'family': ['olimpo_pedaco', 'inanimate']},
            'minecraft:collision_box': {'width': 0.35, 'height': 0.35},
            'minecraft:physics': {'has_gravity': True, 'has_collision': True},
            'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': True},
            'minecraft:health': {'value': 1, 'max': 1},
            'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]},
            'minecraft:fire_immune': {},
            'minecraft:breathable': {'breathes_water': True, 'breathes_air': True, 'suffocate_time': -1, 'total_supply': 15},
            'minecraft:knockback_resistance': {'value': 1.0},
            'minecraft:conditional_bandwidth_optimization': {},
        }}}
    # projétil do Ciclope
    E['pedra'] = {'format_version': FV_ENT, 'minecraft:entity': {
        'description': {'identifier': 'olimpo:pedra', 'is_spawnable': False, 'is_summonable': True, 'is_experimental': False},
        'components': {
            'minecraft:collision_box': {'width': 0.6, 'height': 0.6},
            'minecraft:projectile': {'on_hit': {'impact_damage': {'damage': {'min': 8, 'max': 10}, 'knockback': True, 'apply_knockback_to_blocking_targets': True},
                                                'remove_on_hit': {}},
                                     'power': 1.4, 'gravity': 0.04, 'uncertainty_base': 4, 'uncertainty_multiplier': 2, 'anchor': 'eye_height', 'offset': [0, 0.3, 0], 'inertia': 1, 'liquid_inertia': 1, 'hit_sound': 'random.anvil_land'},
            'minecraft:physics': {},
            'minecraft:pushable': {'is_pushable': True, 'is_pushable_by_piston': True},
            'minecraft:conditional_bandwidth_optimization': {'default_values': {'max_optimized_distance': 80.0, 'max_dropped_ticks': 7, 'use_motion_prediction_hints': True}}}}}
    return E

# ---------------- drops ----------------
def item(name, cmin=1, cmax=1, looting=False, weight=1, extra=None):
    e = {'type': 'item', 'name': name, 'weight': weight}
    f = []
    if (cmin, cmax) != (1, 1): f.append({'function': 'set_count', 'count': {'min': cmin, 'max': cmax}})
    if looting: f.append({'function': 'looting_enchant', 'count': {'min': 0, 'max': 1}})
    if extra: f += extra
    if f: e['functions'] = f
    return e

def pool(entries, chance=None, player=False, rolls=1, looting_mult=0.01):
    p = {'rolls': rolls, 'entries': entries}
    cond = []
    if player: cond.append({'condition': 'killed_by_player'})
    if chance is not None: cond.append({'condition': 'random_chance_with_looting', 'chance': chance, 'looting_multiplier': looting_mult})
    if cond: p['conditions'] = cond
    return p

def named_bow(name, lore, enchants):
    return {'type': 'item', 'name': 'minecraft:bow', 'weight': 1, 'functions': [
        {'function': 'set_name', 'name': name}, {'function': 'set_lore', 'lore': lore},
        {'function': 'specific_enchants', 'enchants': [{'id': k, 'level': v} for k, v in enchants]}]}

def loots():
    L = {}
    L['hoplita'] = [pool([item('minecraft:rotten_flesh', 0, 2, True)]), pool([item('olimpo:bronze')], 0.5, True),
                    pool([item('minecraft:iron_ingot')], 0.025, True), pool([item('olimpo:lanca_bronze')], 0.08, True)]
    L['centauro'] = [pool([item('minecraft:bone', 0, 2, True)]), pool([item('minecraft:arrow', 0, 2, True)]),
                     pool([item('minecraft:leather', 0, 1, True)]),
                     pool([named_bow('§bArco do Centauro', ['§7Flechas fortes e que empurram'], [('power', 3), ('punch', 1)])], 0.06, True)]
    L['aracne'] = [pool([item('minecraft:string', 0, 2, True)]), pool([item('minecraft:spider_eye')], 0.33, True)]
    L['automato'] = [pool([item('minecraft:gunpowder', 0, 2, True)]), pool([item('olimpo:bronze')], 0.25, True)]
    L['sombra'] = [pool([item('minecraft:ender_pearl', 0, 1, True)])]
    L['harpia'] = [pool([item('minecraft:phantom_membrane', 0, 1, True)], player=True), pool([item('olimpo:pena_harpia', 1, 2)], 0.6, True), pool([item('minecraft:feather', 0, 2, True)])]
    L['feiticeira'] = [pool([item('minecraft:redstone', 0, 2), item('minecraft:glowstone_dust', 0, 2), item('minecraft:sugar', 0, 2),
                             item('minecraft:glass_bottle', 0, 2), item('minecraft:gunpowder', 0, 2), item('minecraft:spider_eye', 0, 2), item('minecraft:stick', 0, 2)], rolls={'min': 1, 'max': 3})]
    L['tritao'] = [pool([item('minecraft:rotten_flesh', 0, 2, True)]), pool([item('minecraft:copper_ingot')], 0.11, True),
                   pool([item('minecraft:trident')], 0.05, True), pool([item('minecraft:nautilus_shell')], 0.03, True)]
    L['filhote_hidra'] = [pool([item('minecraft:slime_ball', 0, 2, True)])]
    LEG = 0.15
    L['minotauro'] = [pool([item('olimpo:chifre_minotauro')]), pool([item('olimpo:bronze', 3, 6)]), pool([item('olimpo:machado_duplo')], LEG)]
    L['medusa'] = [pool([item('olimpo:cabeca_medusa')]), pool([item('minecraft:emerald', 2, 5)]), pool([item('olimpo:egide')], LEG)]
    L['hidra'] = [pool([item('olimpo:escama_hidra', 3, 6)]), pool([item('minecraft:slime_ball', 3, 8)]),
                  pool([named_bow('§6Arco da Hidra', ['§7Lendário', '§2Flechas envenenadas'], [('power', 4), ('unbreaking', 3)])], LEG)]
    L['ciclope'] = [pool([item('olimpo:olho_ciclope')]), pool([item('minecraft:iron_ingot', 3, 7)]), pool([item('olimpo:martelo_ciclope')], LEG)]
    for b in ('minotauro', 'medusa', 'hidra', 'ciclope'): L[b + '_arena'] = L[b][:-1]   # na Arena: tudo menos a arma lendária (a última)
    return {k: {'pools': v} for k, v in L.items()}

# ---------------- itens ----------------
def itm(iid, name, cat='items', stack=64, extra=None, group=None):
    comps = {'minecraft:icon': f'olimpo_{iid}', 'minecraft:display_name': {'value': name}, 'minecraft:max_stack_size': stack}
    if extra: comps.update(extra)
    desc = {'identifier': f'olimpo:{iid}', 'menu_category': {'category': cat}}
    if group: desc['menu_category']['group'] = group
    return {'format_version': FV_ITEM, 'minecraft:item': {'description': desc, 'components': comps}}

def weapon(iid, name, dmg, dur, repair, slot='sword', custom=None, rarity=None):
    ex = {'minecraft:damage': {'value': dmg}, 'minecraft:durability': {'max_durability': dur},
          'minecraft:hand_equipped': True, 'minecraft:enchantable': {'slot': slot, 'value': 14},
          'minecraft:repairable': {'repair_items': [{'items': [repair], 'repair_amount': 'context.other->query.remaining_durability + 0.25 * context.other->query.max_durability'}]},
          'olimpo:arma': {}}
    if rarity: ex['minecraft:rarity'] = rarity
    if custom: ex[custom] = {}
    return itm(iid, name, 'equipment', 1, ex)

def armor(iid, name, slot, prot, dur, repair, ench):
    ex = {'minecraft:wearable': {'slot': slot, 'protection': prot}, 'minecraft:durability': {'max_durability': dur},
          'minecraft:enchantable': {'slot': ench, 'value': 12},
          'minecraft:repairable': {'repair_items': [{'items': [repair], 'repair_amount': 'context.other->query.remaining_durability + 0.25 * context.other->query.max_durability'}]}}
    return itm(iid, name, 'equipment', 1, ex)

GODS = [('zeus', '§eRelíquia de Zeus', 15), ('poseidon', '§bRelíquia de Poseidon', 12), ('ares', '§cRelíquia de Ares', 25),
        ('atena', '§7Relíquia de Atena', 35), ('hermes', '§aRelíquia de Hermes', 6), ('artemis', '§dRelíquia de Ártemis', 25),
        ('apolo', '§6Relíquia de Apolo', 25), ('hades', '§5Relíquia de Hades', 1)]

ESPADAS = [('fogo', '§6Espada de Fogo'), ('gelo', '§bEspada de Gelo'), ('raio', '§eEspada do Raio'), ('veneno', '§2Espada de Veneno')]
MAT_ESPADA = {'fogo': 'minecraft:blaze_rod', 'gelo': 'minecraft:blue_ice', 'raio': 'minecraft:lightning_rod', 'veneno': 'olimpo:escama_hidra'}
ANEIS = [('mar', '§3Anel do Mar', 'minecraft:pufferfish'), ('chama', '§cAnel da Chama', 'minecraft:magma_cream'),
         ('coruja', '§9Anel da Coruja', 'minecraft:golden_carrot'), ('vento', '§fAnel do Vento', 'minecraft:phantom_membrane')]

def items():
    I = {}
    I['bronze'] = itm('bronze', 'Lingote de Bronze')
    I['pena_harpia'] = itm('pena_harpia', 'Pena de Harpia')
    I['chifre_minotauro'] = itm('chifre_minotauro', '§eChifre do Minotauro', stack=16)
    I['escama_hidra'] = itm('escama_hidra', '§aEscama da Hidra')
    I['olho_ciclope'] = itm('olho_ciclope', '§eOlho do Ciclope', stack=16)
    for k, n in (('touro', 'Oferenda do Touro'), ('pedra', 'Oferenda de Pedra'), ('pantano', 'Oferenda do Pântano'), ('forja', 'Oferenda da Forja')):
        I['oferenda_' + k] = itm('oferenda_' + k, '§d' + n, stack=16, extra={'minecraft:glint': True})
    for g, n, cd in GODS:
        I['reliquia_' + g] = itm('reliquia_' + g, n, 'equipment', 1, {
            'minecraft:cooldown': {'category': 'olimpo_' + g, 'duration': cd},
            'minecraft:glint': True, 'minecraft:rarity': 'epic', 'minecraft:can_destroy_in_creative': False,
            'olimpo:reliquia': {}})
    I['espada_bronze'] = weapon('espada_bronze', 'Espada de Bronze', 6, 300, 'olimpo:bronze')
    I['lanca_bronze'] = weapon('lanca_bronze', '§bLança de Bronze', 7, 350, 'olimpo:bronze', 'spear', rarity='rare')
    I['machado_duplo'] = weapon('machado_duplo', '§6Machado Duplo do Minotauro', 11, 1200, 'olimpo:chifre_minotauro', 'axe', 'olimpo:machado_duplo', 'epic')
    I['martelo_ciclope'] = weapon('martelo_ciclope', '§6Martelo do Ciclope', 12, 1200, 'olimpo:olho_ciclope', 'axe', 'olimpo:martelo', 'epic')
    I['machado_duplo']['minecraft:item']['components']['minecraft:cooldown'] = {'category': 'olimpo_onda', 'duration': 12}
    I['martelo_ciclope']['minecraft:item']['components']['minecraft:cooldown'] = {'category': 'olimpo_terremoto', 'duration': 15}
    I['semente_olimpo'] = itm('semente_olimpo', '§6Semente do Olimpo', 'items', 16, {
        'minecraft:glint': True, 'minecraft:rarity': 'epic', 'olimpo:semente': {}})
    I['cabeca_medusa'] = itm('cabeca_medusa', '§eCabeça da Medusa', 'equipment', 1, {
        'minecraft:cooldown': {'category': 'olimpo_medusa', 'duration': 30}, 'minecraft:rarity': 'rare', 'olimpo:cabeca_medusa': {}})
    I['egide'] = itm('egide', '§6Escudo Égide', 'equipment', 1, {
        'minecraft:allow_off_hand': True, 'minecraft:wearable': {'slot': 'slot.weapon.offhand'}, 'minecraft:rarity': 'epic',
        'minecraft:durability': {'max_durability': 1500}})
    # espadas de poder
    for k, n in ESPADAS:
        I['espada_' + k] = weapon('espada_' + k, n, 7, 600, 'olimpo:bronze', custom='olimpo:espada_poder', rarity='rare')
    # lingotes das armaduras novas
    I['ouro_celestial'] = itm('ouro_celestial', '§eLingote de Ouro Celestial', extra={'minecraft:rarity': 'uncommon'})
    I['adamante'] = itm('adamante', '§5Lingote de Adamante', extra={'minecraft:rarity': 'rare', 'minecraft:glint': True})
    # anéis (mão esquerda, no lugar do escudo; não quebram)
    for k, n, _ in ANEIS:
        I['anel_' + k] = itm('anel_' + k, n, 'equipment', 1, {
            'minecraft:allow_off_hand': True, 'minecraft:wearable': {'slot': 'slot.weapon.offhand'}, 'minecraft:rarity': 'rare', 'minecraft:glint': True})
    for mat, prefix, nm, prots, dur, rep in (('bronze', 'Bronze', 'olimpo:bronze', (2, 6, 5, 2), 15, 'olimpo:bronze'),
                                              ('escamas', 'Escamas da Hidra', 'olimpo:escama_hidra', (3, 8, 6, 3), 35, 'olimpo:escama_hidra'),
                                              ('ouro', '§eOuro Celestial', 'olimpo:ouro_celestial', (3, 7, 5, 2), 25, 'olimpo:ouro_celestial'),
                                              ('adamante', '§5Adamante', 'olimpo:adamante', (3, 8, 6, 3), 40, 'olimpo:adamante')):
        I['capacete_' + mat] = armor('capacete_' + mat, 'Capacete de ' + prefix, 'slot.armor.head', prots[0], dur * 11, rep, 'armor_head')
        I['peitoral_' + mat] = armor('peitoral_' + mat, 'Peitoral de ' + prefix, 'slot.armor.chest', prots[1], dur * 16, rep, 'armor_torso')
        I['calcas_' + mat] = armor('calcas_' + mat, 'Calças de ' + prefix, 'slot.armor.legs', prots[2], dur * 15, rep, 'armor_legs')
        I['botas_' + mat] = armor('botas_' + mat, 'Botas de ' + prefix, 'slot.armor.feet', prots[3], dur * 13, rep, 'armor_feet')
    return I

# ---------------- receitas ----------------
def shaped(rid, pattern, key, result, count=1):
    return {'format_version': '1.20.10', 'minecraft:recipe_shaped': {'description': {'identifier': f'olimpo:{rid}'}, 'tags': ['crafting_table'],
            'pattern': pattern, 'key': {k: {'item': v} for k, v in key.items()}, 'result': {'item': result, 'count': count}}}

def shapeless(rid, ingredients, result, count=1):
    return {'format_version': '1.20.10', 'minecraft:recipe_shapeless': {'description': {'identifier': f'olimpo:{rid}'}, 'tags': ['crafting_table'],
            'ingredients': [{'item': i} for i in ingredients], 'result': {'item': result, 'count': count}}}

def recipes():
    R = {}
    R['semente_olimpo'] = shaped('semente_olimpo', ['GBG', 'BSB', 'GBG'], {'G': 'minecraft:gold_ingot', 'B': 'olimpo:bronze', 'S': 'minecraft:wheat_seeds'}, 'olimpo:semente_olimpo')
    R['bronze'] = shapeless('bronze', ['minecraft:copper_ingot'] * 3 + ['minecraft:iron_ingot'], 'olimpo:bronze', 2)
    R['espada_bronze'] = shaped('espada_bronze', ['B', 'B', 'S'], {'B': 'olimpo:bronze', 'S': 'minecraft:stick'}, 'olimpo:espada_bronze')
    R['lanca_bronze'] = shaped('lanca_bronze', ['  B', ' S ', 'S  '], {'B': 'olimpo:bronze', 'S': 'minecraft:stick'}, 'olimpo:lanca_bronze')
    for k, _ in ESPADAS:
        R['espada_' + k] = shapeless('espada_' + k, ['olimpo:espada_bronze', MAT_ESPADA[k]], 'olimpo:espada_' + k)
    R['ouro_celestial'] = shaped('ouro_celestial', ['GBG', 'BCB', 'GBG'], {'G': 'minecraft:gold_ingot', 'B': 'olimpo:bronze', 'C': 'olimpo:chifre_minotauro'}, 'olimpo:ouro_celestial', 8)
    R['adamante'] = shaped('adamante', ['DOD', 'OCO', 'DOD'], {'D': 'minecraft:diamond', 'O': 'olimpo:ouro_celestial', 'C': 'olimpo:olho_ciclope'}, 'olimpo:adamante', 4)
    for peca in ('capacete', 'peitoral', 'calcas', 'botas'):
        R[peca + '_adamante'] = shapeless(peca + '_adamante', [f'olimpo:{peca}_ouro', 'olimpo:adamante'], f'olimpo:{peca}_adamante')
    for k, _, ing in ANEIS:
        R['anel_' + k] = shaped('anel_' + k, [' G ', 'GXG', ' G '], {'G': 'minecraft:gold_ingot', 'X': ing}, 'olimpo:anel_' + k)
    for mat, ing in (('bronze', 'olimpo:bronze'), ('escamas', 'olimpo:escama_hidra'), ('ouro', 'olimpo:ouro_celestial')):
        R['capacete_' + mat] = shaped('capacete_' + mat, ['XXX', 'X X'], {'X': ing}, f'olimpo:capacete_{mat}')
        R['peitoral_' + mat] = shaped('peitoral_' + mat, ['X X', 'XXX', 'XXX'], {'X': ing}, f'olimpo:peitoral_{mat}')
        R['calcas_' + mat] = shaped('calcas_' + mat, ['XXX', 'X X', 'X X'], {'X': ing}, f'olimpo:calcas_{mat}')
        R['botas_' + mat] = shaped('botas_' + mat, ['X X', 'X X'], {'X': ing}, f'olimpo:botas_{mat}')
    R['oferenda_touro'] = shapeless('oferenda_touro', ['minecraft:leather', 'minecraft:hay_block', 'olimpo:bronze'], 'olimpo:oferenda_touro')
    R['oferenda_pedra'] = shapeless('oferenda_pedra', ['minecraft:stone', 'minecraft:spider_eye', 'olimpo:pena_harpia'], 'olimpo:oferenda_pedra')
    R['oferenda_pantano'] = shapeless('oferenda_pantano', ['minecraft:slime_ball', 'minecraft:spider_eye', 'olimpo:bronze'], 'olimpo:oferenda_pantano')
    R['oferenda_forja'] = shapeless('oferenda_forja', ['minecraft:iron_ingot', 'minecraft:coal', 'olimpo:bronze'], 'olimpo:oferenda_forja')
    R['altar'] = shaped('altar', ['GBG', 'QQQ', 'QQQ'], {'G': 'minecraft:gold_ingot', 'B': 'olimpo:bronze', 'Q': 'minecraft:quartz_block'}, 'olimpo:altar')
    return R

# ---------------- bloco do altar ----------------
def altar_block():
    return {'format_version': '1.21.90', 'minecraft:block': {
        'description': {'identifier': 'olimpo:altar', 'menu_category': {'category': 'items'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_altar_lado', 'render_method': 'opaque'},
                                             'up': {'texture': 'olimpo_altar_topo', 'render_method': 'opaque'},
                                             'down': {'texture': 'olimpo_altar_base', 'render_method': 'opaque'}},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 6},
            'minecraft:destructible_by_explosion': {'explosion_resistance': 1200},
            'minecraft:light_emission': 10,
            'minecraft:map_color': '#e8dfc8',
            'minecraft:display_name': 'tile.olimpo:altar.name',
            'olimpo:altar': {}}}}

# ---------------- nuvem (dá para atravessar) ----------------
def nuvem_block():
    return {'format_version': '1.21.90', 'minecraft:block': {
        'description': {'identifier': 'olimpo:nuvem', 'menu_category': {'category': 'nature'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_nuvem', 'render_method': 'blend', 'ambient_occlusion': False, 'face_dimming': False}},
            'minecraft:collision_box': False,
            'minecraft:light_dampening': 0,
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 0.3},
            'minecraft:map_color': '#ffffff',
            'minecraft:display_name': 'tile.olimpo:nuvem.name'}}}

# ---------------- areia movediça (só segura a pessoa lá embaixo: ela afunda até os joelhos) ----------------
def areia_movedica_block():
    return {'format_version': '1.21.90', 'minecraft:block': {
        'description': {'identifier': 'olimpo:areia_movedica', 'menu_category': {'category': 'nature'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_areia_movedica', 'render_method': 'opaque'}},
            'minecraft:collision_box': {'origin': [-8, 0, -8], 'size': [16, 4, 16]},
            'minecraft:selection_box': {'origin': [-8, 0, -8], 'size': [16, 16, 16]},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 0.6},
            'minecraft:map_color': '#8a7048',
            'minecraft:display_name': 'tile.olimpo:areia_movedica.name'}}}

def spawn_rules():
    return {'harpia': {'format_version': '1.8.0', 'minecraft:spawn_rules': {
        'description': {'identifier': 'olimpo:harpia', 'population_control': 'monster'},
        'conditions': [{
            'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': {'min': 0, 'max': 7, 'adjust_for_weather': True},
            'minecraft:difficulty_filter': {'min': 'easy', 'max': 'hard'}, 'minecraft:weight': {'default': 20},
            'minecraft:herd': {'min_size': 1, 'max_size': 2},
            'minecraft:biome_filter': {'any_of': [{'test': 'has_biome_tag', 'operator': '==', 'value': 'mountains'},
                                                  {'test': 'has_biome_tag', 'operator': '==', 'value': 'extreme_hills'}]}}]}}}

def build(bp):
    for k, v in entities().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in loots().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', v)
    for k, v in items().items(): write(f'{bp}/items/{k}.json', v)
    for k, v in recipes().items(): write(f'{bp}/recipes/{k}.json', v)
    for k, v in spawn_rules().items(): write(f'{bp}/spawn_rules/olimpo_{k}.json', v)
    write(f'{bp}/blocks/altar.json', altar_block())
    write(f'{bp}/blocks/nuvem.json', nuvem_block())
    write(f'{bp}/blocks/areia_movedica.json', areia_movedica_block())

if __name__ == '__main__':
    build(sys.argv[1])
