# Comportamento dos monstros gregos do Nether.
# A maioria é uma cópia do monstro original do Minecraft (arquivos públicos do Mojang/bedrock-samples) com:
#  - identificador olimpo:... e "runtime_identifier" do original (voa, atira fogo e troca ouro igualzinho);
#  - as mesmas tabelas de drops (os itens que caem não mudam);
#  - as transformações/filhotes apontando para as versões gregas.
# A Salamandra de Lava é própria: anda (em vez de pular como o cubo de magma) e se divide pelo script.
import json, os, urllib.request
from vjson import carrega
from build_bp import base, walker, hostile, monster, FV_ENT

HERE = os.path.dirname(os.path.abspath(__file__))
VN = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'vanilla_nether')
URL = 'https://raw.githubusercontent.com/Mojang/bedrock-samples/main/behavior_pack/entities/%s.json'

COPIAS = {  # grego: original
    'furia': 'blaze', 'alma_penada': 'ghast', 'guerreiro_tartaro': 'wither_skeleton',
    'satiro': 'piglin', 'satiro_bruto': 'piglin_brute', 'satiro_morto': 'zombie_pigman',
    'javali': 'hoglin', 'javali_morto': 'zoglin'}
IDS = {'minecraft:%s' % v: 'olimpo:%s' % k for k, v in COPIAS.items()}

def original(nome):
    p = os.path.join(VN, nome + '.json')
    if not os.path.exists(p):
        os.makedirs(VN, exist_ok=True)
        urllib.request.urlretrieve(URL % nome, p)
    return carrega(p)

def copia(grego, nome):
    texto = json.dumps(original(nome))
    for a, b in IDS.items():
        texto = texto.replace('"%s"' % a, '"%s"' % b)
    d = json.loads(texto)
    e = d['minecraft:entity']
    desc = e['description']
    desc['identifier'] = 'olimpo:' + grego
    desc['runtime_identifier'] = 'minecraft:' + nome
    desc['is_spawnable'] = True
    desc['is_summonable'] = True
    desc['is_experimental'] = False
    def familia(comps):
        tf = comps.get('minecraft:type_family')
        if tf: tf['family'] = list(dict.fromkeys(tf['family'] + [grego, 'olimpo_nether']))
    familia(e['components'])
    for g in e.get('component_groups', {}).values(): familia(g)
    return d

TAMANHOS = {  # Salamandra: como o cubo de magma (variant 4/2/1)
    'grande': dict(escala=1.6, vida=16, dano=6, caixa=(1.4, 0.95), variante=4, xp=4, loot=True),
    'media': dict(escala=1.0, vida=8, dano=4, caixa=(0.9, 0.6), variante=2, xp=2, loot=True),
    'pequena': dict(escala=0.55, vida=2, dano=3, caixa=(0.5, 0.35), variante=1, xp=1, loot=False),
}

def salamandra():
    c = monster(hostile(walker(base(8, 0.26, 0.9, 0.6, ['salamandra', 'magmacube', 'olimpo_nether', 'monster'])), 4))
    c['minecraft:fire_immune'] = {}
    c['minecraft:navigation.walk'].update({'can_walk_in_lava': True, 'can_path_over_lava': True, 'avoid_damage_blocks': False})
    c['minecraft:lava_movement'] = {'value': 0.32}
    c['minecraft:behavior.leap_at_target'] = {'priority': 4, 'yd': 0.35, 'must_be_on_ground': True}
    groups, events = {}, {}
    for nome, t in TAMANHOS.items():
        g = {'minecraft:scale': {'value': t['escala']}, 'minecraft:health': {'value': t['vida'], 'max': t['vida']},
             'minecraft:attack': {'damage': t['dano']}, 'minecraft:collision_box': {'width': t['caixa'][0], 'height': t['caixa'][1]},
             'minecraft:variant': {'value': t['variante']},
             'minecraft:experience_reward': {'on_death': 'query.last_hit_by_player ? %d : 0' % t['xp']}}
        if t['loot']: g['minecraft:loot'] = {'table': 'loot_tables/entities/magma_cube.json'}
        groups['olimpo:' + nome] = g
        events['olimpo:virar_' + nome] = {'add': {'component_groups': ['olimpo:' + nome]}}
    events['minecraft:entity_spawned'] = {'randomize': [{'trigger': 'olimpo:virar_' + n, 'weight': 1} for n in TAMANHOS]}
    return {'format_version': FV_ENT, 'minecraft:entity': {
        'description': {'identifier': 'olimpo:salamandra', 'is_spawnable': True, 'is_summonable': True, 'is_experimental': False},
        'components': c, 'component_groups': groups, 'events': events}}

def entidades():
    E = {g: copia(g, n) for g, n in COPIAS.items()}
    E['salamandra'] = salamandra()
    return E

def build(bp):
    for k, v in entidades().items():
        p = f'{bp}/entities/olimpo_{k}.json'
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(v, f, indent=1, ensure_ascii=False)
