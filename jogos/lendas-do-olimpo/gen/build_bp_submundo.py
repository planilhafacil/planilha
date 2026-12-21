# Submundo (Parte 2, Etapa 4): Cérbero, Hades, o Filhote de Cérbero, o Altar do Submundo e os prêmios.
import json, os
from build_bp import base, walker, hostile, boss, entity, loot_for, itm, pool, item, write, weapon, FV_ENT, revanche
import build_bp_nether

# o filhote cresce a cada 2 refeições (o script dispara olimpo:tam_N)
TAMANHOS_FILHOTE = {1: 1.25, 2: 1.5, 3: 1.75, 4: 2.0}

def bicho(nome, vida, dano, caixa, velocidade=None, tamanhos=None, escala=None):
    d = build_bp_nether.original('wolf')
    d = json.loads(json.dumps(d).replace('"minecraft:wolf"', '"olimpo:%s"' % nome))
    e = d['minecraft:entity']
    e['description'].update({'identifier': 'olimpo:' + nome, 'runtime_identifier': 'minecraft:wolf', 'is_spawnable': True,
                             'is_summonable': True, 'is_experimental': False})
    c = e['components']
    c['minecraft:fire_immune'] = {}
    c['minecraft:collision_box'] = {'width': caixa[0], 'height': caixa[1]}
    if velocidade: c['minecraft:movement'] = {'value': velocidade}
    # o minecraft:scale também aumenta a caixa de colisão (a caixa acima é a do tamanho 1)
    if escala: c['minecraft:scale'] = {'value': escala}
    c['minecraft:type_family']['family'] = list(dict.fromkeys(c['minecraft:type_family']['family'] + [nome, 'olimpo_bicho']))
    grupos = e['component_groups']
    tame = grupos['minecraft:wolf_tame']
    tame['minecraft:health'] = {'value': vida, 'max': vida}
    tame['minecraft:attack'] = {'damage': dano}
    if 'minecraft:health' in grupos.get('minecraft:wolf_increased_max_health', {}):
        grupos['minecraft:wolf_increased_max_health']['minecraft:health'] = {'value': vida, 'max': vida}
    for n, v in (tamanhos or {}).items():
        grupos['olimpo:tam_%d' % n] = {'minecraft:scale': {'value': v}}  # a caixa de colisão cresce junto com o scale
        e['events']['olimpo:tam_%d' % n] = {'remove': {'component_groups': ['olimpo:tam_%d' % k for k in tamanhos if k != n]},
                                            'add': {'component_groups': ['olimpo:tam_%d' % n]}}
    return d

def entidades():
    E = {}
    # Cérbero: cão de três cabeças, rápido e forte; morde três vezes, sopra fogo e uiva (o script faz os poderes)
    c = boss(nome='Cérbero', c=hostile(walker(base(300, 0.3, 2.0, 2.3, ['cerbero', 'olimpo_chefe', 'monster'], '180')), 11, 3, 1.2))
    c['minecraft:fire_immune'] = {}
    c['minecraft:navigation.walk']['avoid_damage_blocks'] = False
    # revanche (Missões dos deuses): o Cérbero volta só para a luta de quem pegou a missão; não deixa o filhote de novo
    E['cerbero'] = entity('cerbero', loot_for('cerbero', c), **revanche('cerbero'))
    # Hades: deus do Submundo; bidente, lança de almas, pulso de sombras e chama os guerreiros do Tártaro
    c = boss(nome='Hades', c=hostile(walker(base(420, 0.26, 1.2, 3.4, ['hades', 'olimpo_chefe', 'monster'], '250')), 13))
    c['minecraft:fire_immune'] = {}
    E['hades'] = entity('hades', loot_for('hades', c))
    # Filhote de Cérbero e Cérbero Guardião (o filhote crescido): cópias do lobo do Minecraft (seguem, sentam,
    # defendem o dono), que não pegam fogo. O filhote cresce com comida (o script troca o tamanho e, no fim, vira o Guardião).
    E['cerberinho'] = bicho('cerberinho', vida=50, dano=6, caixa=(0.6, 0.8), tamanhos=TAMANHOS_FILHOTE)
    # Guardião 1,5 vez maior que o Cérbero chefão (pedido do usuário): caixa final 2,7 x 3,3
    E['cerbero_amigo'] = bicho('cerbero_amigo', vida=120, dano=12, caixa=(1.8, 2.2), velocidade=0.34, escala=1.5)
    E['sombra_guerreiro'] = guerreiro_dos_mortos()
    return E

def guerreiro_dos_mortos():
    """Guerreiro do Exército dos Mortos (graça de Hades): fantasma aliado que caça os monstros.
    O script segura ele perto do dono e o desfaz em fumaça depois de 20 s; o timer é só a garantia
    (mundo fechado no meio: ele some sozinho)."""
    c = walker(base(30, 0.33, 0.6, 1.95, ['sombra_guerreiro', 'olimpo_aliado'], '0'))
    # revida quem bater nele, menos jogadores (um golpe sem querer do dono não vira briga)
    c['minecraft:behavior.hurt_by_target'] = {'priority': 1, 'entity_types': {'filters': {'test': 'is_family', 'subject': 'other', 'operator': '!=', 'value': 'player'}}}
    c['minecraft:attack'] = {'damage': 7}
    c['minecraft:behavior.melee_attack'] = {'priority': 3, 'speed_multiplier': 1.25, 'track_target': True}
    c['minecraft:behavior.nearest_attackable_target'] = {'priority': 2, 'must_see': False, 'reselect_targets': True, 'within_radius': 24,
        'entity_types': [{'filters': {'all_of': [{'test': 'is_family', 'subject': 'other', 'value': 'monster'},
                                                 {'test': 'is_family', 'subject': 'other', 'operator': '!=', 'value': 'olimpo_aliado'}]}, 'max_dist': 24}]}
    c['minecraft:fire_immune'] = {}
    c['minecraft:knockback_resistance'] = {'value': 0.4}
    c['minecraft:damage_sensor'] = {'triggers': [
        {'on_damage': {'filters': {'test': 'is_family', 'subject': 'other', 'value': 'player'}}, 'deals_damage': 'no'},
        {'cause': 'fall', 'deals_damage': 'no'}, {'cause': 'suffocation', 'deals_damage': 'no'}, {'cause': 'drowning', 'deals_damage': 'no'},
        {'cause': 'wither', 'deals_damage': 'no'}, {'cause': 'fire', 'deals_damage': 'no'}, {'cause': 'lava', 'deals_damage': 'no'}]}
    c['minecraft:timer'] = {'looping': False, 'time': 40, 'time_down_event': {'event': 'olimpo:sumir'}}
    grupos = {'olimpo:sumir': {'minecraft:instant_despawn': {}}}
    eventos = {'olimpo:sumir': {'add': {'component_groups': ['olimpo:sumir']}}}
    return entity('sombra_guerreiro', c, grupos, eventos, spawnable=False)

def loots():
    return {
        # os dois prêmios sempre caem (100%), mais um pouco de ouro de volta
        # o Dente e a Chama são para a Oferenda do Titã (Cronos)
        'cerbero': {'pools': [pool([item('olimpo:coleira_cerbero')]), pool([item('olimpo:filhote_cerbero')]), pool([item('olimpo:dente_cerbero')]),
                              pool([item('minecraft:gold_ingot', 3, 6)])]},
        'cerbero_revanche': {'pools': [pool([item('minecraft:gold_ingot', 3, 6)]), pool([item('minecraft:bone', 2, 5)])]},
        # o Cérbero agora é guardião (só uma vez por mundo): Hades também deixa um Dente do Cérbero, para a Oferenda do Titã
        'hades': {'pools': [pool([item('olimpo:elmo_hades')]), pool([item('olimpo:coroa_submundo')]), pool([item('olimpo:chama_hades')]),
                            pool([item('olimpo:dente_cerbero')]),
                            pool([item('minecraft:gold_ingot', 6, 12)]),
                            pool([item('minecraft:netherite_scrap', 1, 2)])]},
    }

def itens():
    I = {}
    # Coleira do Cérbero: mão esquerda (como os anéis); não pega fogo e nada rápido na lava
    I['coleira_cerbero'] = itm('coleira_cerbero', '§cColeira do Cérbero', 'equipment', 1, {
        'minecraft:allow_off_hand': True, 'minecraft:wearable': {'slot': 'slot.weapon.offhand'}, 'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Filhote de Cérbero: usar para chamar o bichinho (já vem domado)
    I['filhote_cerbero'] = itm('filhote_cerbero', '§6Filhote de Cérbero', 'items', 1, {
        'minecraft:rarity': 'epic', 'minecraft:glint': True, 'olimpo:filhote': {}})
    # Elmo de Hades: na cabeça; agachado, você fica invisível e os monstros perdem você
    I['elmo_hades'] = itm('elmo_hades', '§5Elmo de Hades', 'equipment', 1, {
        'minecraft:wearable': {'slot': 'slot.armor.head', 'protection': 3}, 'minecraft:durability': {'max_durability': 600},
        'minecraft:enchantable': {'slot': 'armor_head', 'value': 15}, 'minecraft:rarity': 'epic',
        'minecraft:repairable': {'repair_items': [{'items': ['minecraft:netherite_scrap'], 'repair_amount': 'context.other->query.remaining_durability + 0.25 * context.other->query.max_durability'}]}})
    # Coroa do Submundo: na cabeça OU na mão esquerda; visão no escuro e os mortos-vivos não te machucam
    I['coroa_submundo'] = itm('coroa_submundo', '§5Coroa do Submundo', 'equipment', 1, {
        'minecraft:wearable': {'slot': 'slot.armor.head', 'protection': 2}, 'minecraft:allow_off_hand': True, 'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Etapa 2 (Hades) ----------------------------------------------------------
    # Romã do Submundo: 3 vitórias sobre Hades; troca a sua graça pela de Hades no Altar do Submundo
    I['roma_submundo'] = itm('roma_submundo', '§5Romã do Submundo', 'items', 1, {'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Selo de Hades: cada vitória de quem já tem a graça de Hades; no altar vira uma peça da armadura ou o Bidente
    I['selo_hades'] = itm('selo_hades', '§5Selo de Hades', 'items', 16, {'minecraft:rarity': 'epic', 'minecraft:glint': True})
    # Bidente de Hades, o Ceifador de Almas: Wither no golpe; usar abre a terra (o script faz os poderes)
    I['bidente_hades'] = weapon('bidente_hades', '§5Bidente de Hades', 13, 2400, 'minecraft:netherite_scrap', 'sword', 'olimpo:bidente', 'epic')
    I['bidente_hades']['minecraft:item']['components']['minecraft:cooldown'] = {'category': 'olimpo_bidente', 'duration': 8}
    I['bidente_hades']['minecraft:item']['components']['minecraft:glint'] = True
    return I

def altar():
    return {'format_version': '1.21.90', 'minecraft:block': {
        'description': {'identifier': 'olimpo:altar_submundo', 'menu_category': {'category': 'items'}},
        'components': {
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {'*': {'texture': 'olimpo_altar_submundo_lado', 'render_method': 'opaque'},
                                             'up': {'texture': 'olimpo_altar_submundo_topo', 'render_method': 'opaque'},
                                             'down': {'texture': 'olimpo_altar_submundo_base', 'render_method': 'opaque'}},
            'minecraft:destructible_by_mining': {'seconds_to_destroy': 8},
            'minecraft:destructible_by_explosion': {'explosion_resistance': 1200},
            'minecraft:light_emission': 9,
            'minecraft:map_color': '#2a2234',
            'minecraft:display_name': 'tile.olimpo:altar_submundo.name',
            'olimpo:altar_submundo': {}}}}

# ---------------------------------------------------------------- mira dos monstros
def _filtro_extra(e, tags):
    """Põe, em cada alvo de 'nearest_attackable_target', a condição de o jogador NÃO ter as tags."""
    testes = [{'test': 'has_tag', 'subject': 'other', 'operator': '!=', 'value': t} for t in tags]
    def mexe(comps):
        for k, v in comps.items():
            if k != 'minecraft:behavior.nearest_attackable_target' or not isinstance(v, dict): continue
            for alvo in v.get('entity_types', []):
                f = alvo.get('filters')
                alvo['filters'] = {'all_of': ([f] if f else []) + testes}
    mexe(e.get('components', {}))
    for g in e.get('component_groups', {}).values(): mexe(g)

def _familias(e):
    fam = set()
    for comps in [e.get('components', {})] + list(e.get('component_groups', {}).values()):
        tf = comps.get('minecraft:type_family')
        if tf: fam.update(tf.get('family', []))
    return fam

def ajustar_mira(bp):
    """Elmo de Hades (tag olimpo_sombra): nenhum monstro do add-on persegue.
    Coroa do Submundo (tag olimpo_coroa): os mortos-vivos do add-on não perseguem."""
    pasta = os.path.join(bp, 'entities')
    n = 0
    for nome in sorted(os.listdir(pasta)):
        if not nome.startswith('olimpo_') or nome in ('olimpo_cerberinho.json', 'olimpo_cerbero_amigo.json', 'olimpo_pedaco.json', 'olimpo_sombra_guerreiro.json',
                                                    'olimpo_filhote_ceto.json', 'olimpo_ceto_montaria.json', 'olimpo_tridente_voador.json', 'olimpo_bolha.json'): continue
        p = os.path.join(pasta, nome)
        d = json.load(open(p, encoding='utf-8'))
        e = d.get('minecraft:entity', {})
        tags = ['olimpo_sombra'] + (['olimpo_coroa'] if 'undead' in _familias(e) else [])
        _filtro_extra(e, tags)
        write(p, d)
        n += 1
    return n

def build(bp):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in loots().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    write(f'{bp}/blocks/altar_submundo.json', altar())
