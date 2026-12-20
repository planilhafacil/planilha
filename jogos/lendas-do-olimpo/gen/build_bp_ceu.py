# Céu (Etapa 4, Zeus): a Águia de Zeus (guardiã do templo no End), Zeus (chefão), o Filhote de Águia e a Águia
# montaria, o Raio Mestre que voa (de Zeus e dos filhos de Zeus), os itens e o Altar do Céu.
# Os poderes ficam em scripts/zeus.js.
from build_bp import base, hostile, boss, entity, loot_for, walker, itm, pool, item, write, weapon
import build_bp_submundo
import build_bp_montarias
from build_bp_mar import efeito, VOO

SEM_RAIO = [{'cause': 'lightning', 'deals_damage': 'no'}, {'cause': 'fire', 'deals_damage': 'no'}, {'cause': 'fire_tick', 'deals_damage': 'no'}]


def voadora(c, vel, altura=(4, 12)):
    """Bicho que voa parado no ar (como a Harpia): paira, sobe e desce, e persegue voando."""
    c.pop('minecraft:behavior.float', None)
    c.update({
        'minecraft:navigation.hover': {'can_path_over_water': True, 'can_sink': False, 'can_pass_doors': False, 'can_path_from_air': True,
                                       'avoid_water': True, 'avoid_damage_blocks': True, 'avoid_sun': False},
        'minecraft:movement.hover': {},
        'minecraft:can_fly': {},
        'minecraft:flying_speed': {'value': vel},
        'minecraft:jump.static': {},
        'minecraft:behavior.random_hover': {'priority': 7, 'xz_dist': 16, 'y_dist': 8, 'y_offset': -1, 'interval': 1, 'hover_height': list(altura)},
    })
    return c


MONTARIA_AGUIA = dict(vida=60, chao=0.28, pulo=0.9, caixa=(1.6, 1.6), assento=[0.0, 1.35, -0.2],
                      voo=dict(vel=0.1, sobe=0.5),
                      domar=[('beef', 5), ('porkchop', 5), ('chicken', 5), ('mutton', 5), ('rabbit', 5), ('cooked_beef', 7),
                             ('cooked_porkchop', 7), ('cooked_chicken', 7), ('cooked_mutton', 7)],
                      cura=[('beef', 4), ('porkchop', 4), ('chicken', 3), ('mutton', 3), ('rabbit', 3), ('cooked_beef', 8),
                            ('cooked_porkchop', 8), ('cooked_chicken', 6), ('cooked_mutton', 6), ('golden_apple', 10)],
                      cria=['golden_apple'], atrai=['beef', 'cooked_beef', 'chicken'])


def aguia_montaria():
    """A Águia crescida: cópia do cavalo (sela, montar) que voa mais rápido que o Pégaso e não leva dano de raio."""
    d = build_bp_montarias.montaria('aguia_montaria', MONTARIA_AGUIA)
    e = d['minecraft:entity']
    c, g = e['components'], e['component_groups']
    c['minecraft:fire_immune'] = {}
    sens = c.get('minecraft:damage_sensor', {}).get('triggers', [])
    if isinstance(sens, dict): sens = [sens]
    if not any(t.get('cause') == 'fall' for t in sens): sens = list(sens) + [{'cause': 'fall', 'deals_damage': 'no'}]
    c['minecraft:damage_sensor'] = {'triggers': SEM_RAIO + list(sens)}
    # a Águia é única: não tem cria
    g['minecraft:horse_tamed'].pop('minecraft:breedable', None)
    return d


def entidades():
    E = {}
    # Águia de Zeus: guardiã gigante; garras fortes; o script faz o Rasante (agarra e solta do alto), a Ventania e as
    # Penas de Raio. Não leva dano de raio nem de fogo (vive no meio da tempestade).
    c = boss(nome='Águia de Zeus', c=hostile(base(420, 0.3, 2.6, 2.0, ['aguia', 'olimpo_chefe', 'monster'], '220'), 11, 3, 1.4))
    voadora(c, 0.42)
    c['minecraft:fire_immune'] = {}
    c['minecraft:damage_sensor']['triggers'] += SEM_RAIO
    c['minecraft:follow_range'] = {'value': 48, 'max': 64}
    E['aguia'] = entity('aguia', loot_for('aguia', c))
    # Zeus: o mais forte dos Três Grandes (muita vida e golpe pesado); anda, pula alto e não leva dano de raio
    c = boss(nome='Zeus', c=hostile(walker(base(1000, 0.27, 1.3, 3.8, ['zeus', 'olimpo_chefe', 'monster'], '320')), 13))
    c['minecraft:fire_immune'] = {}
    c['minecraft:damage_sensor']['triggers'] += SEM_RAIO
    c['minecraft:follow_range'] = {'value': 48, 'max': 64}
    props = {'olimpo:sem_raio': {'type': 'bool', 'default': False, 'client_sync': True}}
    E['zeus'] = entity('zeus', loot_for('zeus', c), props=props)
    # Filhote de Águia: cópia do lobo (segue, senta e defende o dono); cresce comendo carne e vira a montaria
    f = build_bp_submundo.bicho('filhote_aguia', vida=36, dano=5, caixa=(0.5, 0.6), tamanhos=build_bp_submundo.TAMANHOS_FILHOTE)
    fc = f['minecraft:entity']['components']
    fc['minecraft:damage_sensor'] = {'triggers': SEM_RAIO + [{'cause': 'fall', 'deals_damage': 'no'}]}
    E['filhote_aguia'] = f
    E['aguia_montaria'] = aguia_montaria()
    # o Raio Mestre voando (arremessado por Zeus ou por um filho de Zeus)
    E['raio_voador'] = efeito('raio_voador', 6, props=VOO)
    return E


def loots():
    return {
        # a guardiã deixa o filhote (sempre) e pérolas do Ender para chamar Zeus logo de cara
        'aguia': {'pools': [pool([item('olimpo:filhote_aguia')]), pool([item('minecraft:ender_pearl', 8, 12)]),
                            pool([item('minecraft:feather', 8, 16)]), pool([item('minecraft:gold_ingot', 6, 12)])]},
        'zeus': {'pools': [pool([item('minecraft:ender_pearl', 4, 8)]), pool([item('minecraft:diamond', 2, 4)]),
                           pool([item('minecraft:gold_block', 1, 2)]), pool([item('minecraft:emerald', 3, 6)]),
                           pool([item('minecraft:totem_of_undying')], 0.3)]},
        'aguia_montaria': {'pools': [pool([item('minecraft:feather', 1, 3)])]},
    }


def itens():
    I = {}
    # Ambrosia: 3 vitórias sobre Zeus; comida no Altar do Céu, troca a sua graça pela de Zeus
    I['ambrosia'] = itm('ambrosia', '§eAmbrosia', 'items', 1, {'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Selo de Zeus: cada vitória de quem já tem a graça; no altar vira uma peça da armadura ou o Raio Mestre
    I['selo_zeus'] = itm('selo_zeus', '§eSelo de Zeus', 'items', 16, {'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Raio Mestre: choque que pula entre os monstros no golpe; usar = arremessa o raio, que explode em trovão e volta
    I['raio_mestre'] = weapon('raio_mestre', '§eRaio Mestre', 13, 2600, 'minecraft:gold_block', 'sword', 'olimpo:raio_mestre', 'epic')
    I['raio_mestre']['minecraft:item']['components']['minecraft:cooldown'] = {'category': 'olimpo_raio_mestre', 'duration': 6}
    I['raio_mestre']['minecraft:item']['components']['minecraft:glint'] = True
    # Filhote de Águia: usar para chamar a aguiazinha (já vem domada)
    I['filhote_aguia'] = itm('filhote_aguia', '§eFilhote de Águia', 'items', 1, {'minecraft:rarity': 'epic', 'minecraft:glint': True, 'olimpo:filhote_aguia': {}})
    return I


def altar():
    return {'format_version': '1.21.90', 'minecraft:block': {
        'description': {'identifier': 'olimpo:altar_ceu', 'menu_category': {'category': 'items'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_altar_ceu_lado', 'render_method': 'opaque'},
                                             'up': {'texture': 'olimpo_altar_ceu_topo', 'render_method': 'opaque'},
                                             'down': {'texture': 'olimpo_altar_ceu_base', 'render_method': 'opaque'}},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 8},
            'minecraft:destructible_by_explosion': {'explosion_resistance': 1200},
            'minecraft:light_emission': 15,
            'minecraft:map_color': '#f2d24a',
            'minecraft:display_name': 'tile.olimpo:altar_ceu.name',
            'olimpo:altar_ceu': {}}}}


def build(bp):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in loots().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    write(f'{bp}/blocks/altar_ceu.json', altar())
