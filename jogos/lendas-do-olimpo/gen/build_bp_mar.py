# Mar (Etapa 3, Poseidon): Ceto (guardiã do templo), Poseidon (chefão), o Filhote de Ceto e a Ceto montaria,
# o tridente que Poseidon arremessa, a bolha (Prisão de Água e escudo), os itens e o Altar do Mar.
# Os poderes ficam em scripts/poseidon.js.
import json
from build_bp import base, hostile, boss, entity, loot_for, itm, pool, item, write, weapon, revanche
import build_bp_submundo
import build_bp_montarias


def nadador(c, vel, anda=False):
    """Bicho do mar: nada no meio da água (não boia nem afunda), respira na água e no ar."""
    c.pop('minecraft:behavior.float', None)
    c['minecraft:navigation.generic'] = {'is_amphibious': True, 'can_path_over_water': anda, 'can_swim': True, 'can_walk': anda,
                                         'can_breach': True, 'can_sink': False, 'avoid_damage_blocks': True}
    c['minecraft:movement.amphibious' if anda else 'minecraft:movement.sway'] = {'max_turn': 15} if anda else {}
    c['minecraft:underwater_movement'] = {'value': vel}
    c['minecraft:breathable'] = {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True}
    c['minecraft:behavior.random_swim'] = {'priority': 7, 'speed_multiplier': 1.0, 'interval': 40, 'xz_dist': 10, 'y_dist': 5}
    c['minecraft:behavior.move_to_water'] = {'priority': 1, 'search_range': 20, 'search_height': 8}
    return c


# arma voando: inclinação (a ponta vira para o chão com o peso) e o tremido quando crava
VOO = {'olimpo:incl': {'type': 'float', 'range': [-90.0, 90.0], 'default': 0.0, 'client_sync': True},
       'olimpo:tremor': {'type': 'float', 'range': [0.0, 20.0], 'default': 0.0, 'client_sync': True}}


def efeito(nome, vida_s, props=None):
    """Entidade só de efeito (o script move e apaga): sem IA, sem gravidade, sem colisão e sem dano.
    O timer é a garantia de que some sozinha se o mundo fechar no meio."""
    c = {'minecraft:type_family': {'family': [nome, 'olimpo_efeito', 'inanimate']},
         'minecraft:collision_box': {'width': 0.2, 'height': 0.2},
         'minecraft:physics': {'has_gravity': False, 'has_collision': False},
         'minecraft:pushable': {'is_pushable': False, 'is_pushable_by_piston': False},
         'minecraft:damage_sensor': {'triggers': [{'cause': 'all', 'deals_damage': 'no'}]},
         'minecraft:knockback_resistance': {'value': 1.0},
         'minecraft:conditional_bandwidth_optimization': {},
         'minecraft:timer': {'looping': False, 'time': vida_s, 'time_down_event': {'event': 'olimpo:sumir'}}}
    grupos = {'olimpo:sumir': {'minecraft:instant_despawn': {}}}
    eventos = {'olimpo:sumir': {'add': {'component_groups': ['olimpo:sumir']}}}
    return entity(nome, c, grupos, eventos, props=props, spawnable=False)


MONTARIA_CETO = dict(vida=60, chao=0.16, pulo=0.5, caixa=(1.5, 1.3), assento=[0.0, 1.0, -0.55],
                     domar=[('cod', 5), ('salmon', 5), ('tropical_fish', 7), ('cooked_cod', 6), ('cooked_salmon', 6)],
                     cura=[('cod', 4), ('salmon', 4), ('tropical_fish', 6), ('cooked_cod', 6), ('cooked_salmon', 6), ('kelp', 1), ('dried_kelp', 2)],
                     cria=['tropical_fish'], atrai=['cod', 'salmon', 'tropical_fish'])


def ceto_montaria():
    """A Ceto crescida: cópia do cavalo (sela, montar), que vive no mar e nada rapidíssimo."""
    d = build_bp_montarias.montaria('ceto_montaria', MONTARIA_CETO)
    e = d['minecraft:entity']
    c, g = e['components'], e['component_groups']
    for k in ('minecraft:behavior.float', 'minecraft:buoyant', 'minecraft:navigation.walk', 'minecraft:movement.basic'):
        c.pop(k, None)
    c['minecraft:breathable'] = {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True}
    c['minecraft:navigation.generic'] = {'can_path_over_water': True, 'can_swim': True, 'can_walk': True, 'can_breach': True,
                                         'can_sink': False, 'avoid_damage_blocks': True}
    c['minecraft:movement.amphibious'] = {'max_turn': 20}
    c['minecraft:underwater_movement'] = {'value': 0.2}
    c['minecraft:behavior.random_swim'] = {'priority': 6, 'speed_multiplier': 1.0, 'xz_dist': 12, 'y_dist': 6, 'interval': 40}
    c['minecraft:behavior.random_stroll']['priority'] = 7
    c['minecraft:fire_immune'] = {}
    # dentro da água: o dobro do Hipocampo
    g['olimpo:voando']['minecraft:underwater_movement'] = {'value': 0.5}
    g['olimpo:voando']['minecraft:flying_speed'] = {'value': 0.12}
    # a Ceto é única: não tem cria
    g['minecraft:horse_tamed'].pop('minecraft:breedable', None)
    return d


def entidades():
    E = {}
    # Ceto: serpente do mar de uns 12 blocos; mordida forte; o script faz o Enrolar, o Jato de tinta e a Investida
    c = boss(nome='Ceto', c=hostile(base(360, 0.16, 2.4, 1.8, ['ceto', 'olimpo_chefe', 'monster'], '200'), 12, 3, 1.3))
    nadador(c, 0.16)
    c['minecraft:fire_immune'] = {}
    # revanche (Missões dos deuses): a Ceto volta só para a luta de quem pegou a missão; não deixa o filhote de novo
    E['ceto'] = entity('ceto', loot_for('ceto', c), **revanche('ceto'))
    # Poseidon: bate menos que Hades, mas tem MUITA vida (e se cura na água, pelo script); anda e nada
    c = boss(nome='Poseidon', c=hostile(base(700, 0.25, 1.2, 3.4, ['poseidon', 'olimpo_chefe', 'monster'], '250'), 9))
    nadador(c, 0.11, anda=True)
    c['minecraft:jump.static'] = {}
    c['minecraft:can_climb'] = {}
    c['minecraft:fire_immune'] = {}
    props = {'olimpo:sem_tridente': {'type': 'bool', 'default': False, 'client_sync': True}}
    E['poseidon'] = entity('poseidon', loot_for('poseidon', c), props=props)
    # Filhote de Ceto: cópia do lobo (segue, senta e defende o dono); cresce comendo peixe e vira a montaria
    f = build_bp_submundo.bicho('filhote_ceto', vida=40, dano=5, caixa=(0.6, 0.5), tamanhos=build_bp_submundo.TAMANHOS_FILHOTE)
    f['minecraft:entity']['components']['minecraft:breathable'] = {'total_supply': 15, 'suffocate_time': 0, 'breathes_air': True, 'breathes_water': True}
    E['filhote_ceto'] = f
    E['ceto_montaria'] = ceto_montaria()
    # efeitos: o tridente arremessado por Poseidon e a bolha
    E['tridente_voador'] = efeito('tridente_voador', 6, props=VOO)
    E['bolha'] = efeito('bolha', 12, props={'olimpo:tam': {'type': 'float', 'range': [0.5, 4.0], 'default': 1.0, 'client_sync': True}})
    return E


def loots():
    return {
        # a guardiã deixa o filhote (sempre) e prismarinho para chamar Poseidon logo de cara
        'ceto': {'pools': [pool([item('olimpo:filhote_ceto')]), pool([item('minecraft:heart_of_the_sea')]),
                           pool([item('minecraft:prismarine_shard', 16, 24)]), pool([item('minecraft:prismarine_crystals', 4, 8)])]},
        'poseidon': {'pools': [pool([item('minecraft:prismarine_shard', 10, 16)]), pool([item('minecraft:nautilus_shell', 1, 2)]),
                               pool([item('minecraft:diamond', 1, 3)]), pool([item('minecraft:heart_of_the_sea')], 0.35)]},
        'ceto_montaria': {'pools': [pool([item('minecraft:prismarine_shard', 1, 3)])]},
        'ceto_revanche': {'pools': [pool([item('minecraft:prismarine_shard', 6, 12)]), pool([item('minecraft:prismarine_crystals', 2, 4)])]},
    }


def itens():
    I = {}
    # Concha de Poseidon: 3 vitórias sobre Poseidon; soprada no Altar do Mar, troca a sua graça pela de Poseidon
    I['concha_poseidon'] = itm('concha_poseidon', '§bConcha de Poseidon', 'items', 1, {'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Selo de Poseidon: cada vitória de quem já tem a graça; no altar vira uma peça da armadura ou o Tridente
    I['selo_poseidon'] = itm('selo_poseidon', '§bSelo de Poseidon', 'items', 16, {'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Tridente de Poseidon "Marés": jato de água no golpe; usar = Maremoto (o script faz os poderes)
    I['tridente_poseidon'] = weapon('tridente_poseidon', '§bTridente de Poseidon', 12, 2400, 'minecraft:prismarine_crystals', 'sword', 'olimpo:tridente_mares', 'epic')
    I['tridente_poseidon']['minecraft:item']['components']['minecraft:cooldown'] = {'category': 'olimpo_tridente', 'duration': 8}
    I['tridente_poseidon']['minecraft:item']['components']['minecraft:glint'] = True
    # Filhote de Ceto: usar para chamar a serpentezinha (já vem domada)
    I['filhote_ceto'] = itm('filhote_ceto', '§bFilhote de Ceto', 'items', 1, {'minecraft:rarity': 'epic', 'minecraft:glint': True, 'olimpo:filhote_ceto': {}})
    return I


def altar():
    return {'format_version': '1.21.90', 'minecraft:block': {
        'description': {'identifier': 'olimpo:altar_mar', 'menu_category': {'category': 'items'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_altar_mar_lado', 'render_method': 'opaque'},
                                             'up': {'texture': 'olimpo_altar_mar_topo', 'render_method': 'opaque'},
                                             'down': {'texture': 'olimpo_altar_mar_base', 'render_method': 'opaque'}},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 8},
            'minecraft:destructible_by_explosion': {'explosion_resistance': 1200},
            'minecraft:light_emission': 12,
            'minecraft:map_color': '#2fa3a0',
            'minecraft:display_name': 'tile.olimpo:altar_mar.name',
            'olimpo:altar_mar': {}}}}


def build(bp):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in loots().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    write(f'{bp}/blocks/altar_mar.json', altar())
