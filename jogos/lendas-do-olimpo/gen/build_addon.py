# Monta o add-on completo "Lendas do Olimpo" (BP + RP) em olimpo/addon/.
import json, os, re, sys, uuid, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_bp, build_rp_entities, icons, luz_grega

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'addon')
BP = os.path.join(OUT, 'LendasDoOlimpo_BP')
RP = os.path.join(OUT, 'LendasDoOlimpo_RP')
VANILLA = os.path.join(os.path.dirname(ROOT), 'vanilla')
VERSION = [1, 0, 4]
SERVER_VER = '2.11.0'
MIN_ENGINE = [1, 26, 60]

def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)

def uuids():
    p = os.path.join(HERE, 'uuids.json')
    if os.path.exists(p):
        return json.load(open(p))
    u = {k: str(uuid.uuid4()) for k in ('bp_header', 'bp_data', 'bp_script', 'rp_header', 'rp_res')}
    json.dump(u, open(p, 'w'), indent=1)
    return u

def manifests(U):
    write(f'{BP}/manifest.json', {
        'format_version': 2,
        'header': {'name': 'Lendas do Olimpo §7(comportamento)', 'description': 'Mitologia grega: graças dos deuses, monstros e chefões.',
                   'uuid': U['bp_header'], 'version': VERSION, 'min_engine_version': MIN_ENGINE},
        'modules': [{'type': 'data', 'uuid': U['bp_data'], 'version': VERSION},
                    {'type': 'script', 'language': 'javascript', 'uuid': U['bp_script'], 'version': VERSION, 'entry': 'scripts/main.js'}],
        'dependencies': [{'uuid': U['rp_header'], 'version': VERSION}, {'module_name': '@minecraft/server', 'version': SERVER_VER}]})
    write(f'{RP}/manifest.json', {
        'format_version': 2,
        'header': {'name': 'Lendas do Olimpo §7(visual)', 'description': 'Modelos, texturas e sons do Lendas do Olimpo.',
                   'uuid': U['rp_header'], 'version': VERSION, 'min_engine_version': MIN_ENGINE},
        'modules': [{'type': 'resources', 'uuid': U['rp_res'], 'version': VERSION}],
        'dependencies': [{'uuid': U['bp_header'], 'version': VERSION}],
        'capabilities': ['pbr']})  # avisa que o pacote funciona com os Visuais Vibrantes

# ---------- regras de nascimento: os gregos usam as regras dos vanilla, e os vanilla deixam de nascer ----------
def load_jsonc(path):
    txt = open(path, encoding='utf-8').read()
    txt = re.sub(r'(?m)^\s*//.*$', '', txt)
    txt = re.sub(r'(?<!:)//[^\n"]*$', '', txt, flags=re.M)
    return json.loads(txt)

MAP = {  # grego <- vanilla
    'hoplita': ['zombie', 'husk'],
    'centauro': ['skeleton', 'stray', 'bogged', 'parched'],
    'aracne': ['spider', 'cave_spider'],
    'automato': ['creeper'],
    'sombra': ['enderman'],
    'feiticeira': ['witch'],
    'tritao': ['drowned'],
}
DISABLE = ['zombie', 'husk', 'skeleton', 'stray', 'bogged', 'parched', 'spider', 'cave_spider', 'creeper', 'enderman', 'witch', 'drowned', 'slime']

def spawn_rules():
    for greek, srcs in MAP.items():
        conds = []
        for s in srcs:
            d = load_jsonc(f'{VANILLA}/{s}.json')
            for c in d['minecraft:spawn_rules']['conditions']:
                c.pop('minecraft:permute_type', None)
                c.pop('minecraft:spawn_event', None)
                conds.append(c)
        write(f'{BP}/spawn_rules/olimpo_{greek}.json', {'format_version': '1.8.0', 'minecraft:spawn_rules': {
            'description': {'identifier': f'olimpo:{greek}', 'population_control': 'monster'}, 'conditions': conds}})
    # Filhote de Hidra: pântanos à noite e cavernas fundas (no lugar do slime)
    night = {'min': 0, 'max': 7, 'adjust_for_weather': True}
    diff = {'min': 'easy', 'max': 'hard'}
    write(f'{BP}/spawn_rules/olimpo_filhote_hidra.json', {'format_version': '1.8.0', 'minecraft:spawn_rules': {
        'description': {'identifier': 'olimpo:filhote_hidra', 'population_control': 'monster'},
        'conditions': [
            {'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': night, 'minecraft:difficulty_filter': diff,
             'minecraft:weight': {'default': 30}, 'minecraft:herd': {'min_size': 1, 'max_size': 2},
             'minecraft:biome_filter': {'any_of': [{'test': 'has_biome_tag', 'operator': '==', 'value': 'swamp'},
                                                   {'test': 'has_biome_tag', 'operator': '==', 'value': 'mangrove_swamp'}]}},
            {'minecraft:spawns_underground': {}, 'minecraft:brightness_filter': night, 'minecraft:difficulty_filter': diff,
             'minecraft:weight': {'default': 6}, 'minecraft:height_filter': {'min': -64, 'max': 40},
             'minecraft:biome_filter': {'test': 'has_biome_tag', 'operator': '==', 'value': 'monster'}}]}})
    for v in DISABLE:
        write(f'{BP}/spawn_rules/{v}.json', {'format_version': '1.8.0', 'minecraft:spawn_rules': {
            'description': {'identifier': f'minecraft:{v}', 'population_control': 'monster'}, 'conditions': []}})

# ---------- resource pack extra ----------
NAMES = {
    'hoplita': 'Hoplita Amaldiçoado', 'centauro': 'Centauro', 'aracne': 'Aracne', 'automato': 'Autômato de Bronze',
    'sombra': 'Sombra do Submundo', 'harpia': 'Harpia', 'feiticeira': 'Feiticeira de Circe', 'tritao': 'Tritão',
    'filhote_hidra': 'Filhote de Hidra', 'minotauro': 'Minotauro', 'medusa': 'Medusa', 'hidra': 'Hidra de Lerna',
    'ciclope': 'Ciclope', 'pedra': 'Pedra do Ciclope'}

# Sons: misturas de sons do próprio Minecraft com o tom mudado, para não lembrar os monstros normais.
# evento: (som, tom mínimo, tom máximo, volume)
SOUNDS = {
    'hoplita': {'ambient': ('mob.vindicator.idle', .7, .8, 1), 'hurt': ('mob.vindicator.hurt', .7, .8, 1),
                'death': ('mob.vindicator.death', .7, .75, 1), 'step': ('armor.equip_chain', 1.3, 1.5, .18)},
    'centauro': {'ambient': ('mob.horse.idle', .75, .85, 1), 'hurt': ('mob.horse.hit', .8, .9, 1),
                 'death': ('mob.horse.death', .8, .85, 1), 'step': ('mob.horse.gallop', .9, 1.1, .25)},
    'aracne': {'ambient': ('mob.silverfish.say', .5, .6, 1), 'hurt': ('mob.silverfish.hit', .55, .65, 1),
               'death': ('mob.silverfish.kill', .5, .55, 1), 'step': ('mob.silverfish.step', .6, .7, .5)},
    'automato': {'ambient': ('tile.piston.out', .55, .65, .35), 'hurt': ('block.copper_golem_statue.hit', .8, 1, 1),
                 'death': ('mob.irongolem.death', 1.3, 1.4, 1), 'step': ('block.copper_golem_statue.step', .8, 1, .5),
                 'fuse': ('random.fuse', .6, .65, 1)},
    'sombra': {'ambient': ('mob.vex.ambient', .5, .6, 1), 'hurt': ('mob.vex.hurt', .45, .55, 1),
               'death': ('mob.vex.death', .4, .45, 1)},
    'harpia': {'ambient': ('mob.parrot.idle', .55, .65, 1), 'hurt': ('mob.parrot.hurt', .6, .7, 1),
               'death': ('mob.parrot.death', .6, .65, 1)},
    'feiticeira': {'ambient': ('mob.evocation_illager.ambient', 1.15, 1.3, 1), 'hurt': ('mob.evocation_illager.hurt', 1.2, 1.3, 1),
                   'death': ('mob.evocation_illager.death', 1.2, 1.25, 1)},
    'tritao': {'ambient': ('mob.guardian.land_idle', .8, .9, 1), 'ambient.in.water': ('mob.guardian.ambient', .8, .9, 1),
               'hurt': ('mob.guardian.land_hit', .8, .9, 1), 'death': ('mob.guardian.land_death', .8, .85, 1)},
    'filhote_hidra': {'ambient': ('mob.frog.ambient', .6, .7, 1), 'hurt': ('mob.frog.hurt', .65, .75, 1),
                      'death': ('mob.frog.death', .65, .7, 1), 'step': ('mob.frog.step', .7, .8, .6)},
    'minotauro': {'ambient': ('mob.hoglin.ambient', .55, .65, 1), 'hurt': ('mob.hoglin.hurt', .6, .65, 1),
                  'death': ('mob.ravager.death', .75, .8, 1), 'step': ('mob.ravager.step', .8, .9, .7)},
    'medusa': {'ambient': ('mob.cat.hiss', .6, .7, 1), 'hurt': ('mob.evocation_illager.hurt', 1.4, 1.5, 1),
               'death': ('mob.witch.death', 1.2, 1.25, 1)},
    'hidra': {'ambient': ('mob.enderdragon.growl', 1.1, 1.3, .8), 'hurt': ('mob.enderdragon.hit', 1.15, 1.25, 1),
              'death': ('mob.ravager.death', .6, .65, 1), 'step': ('mob.ravager.step', .7, .8, .7)},
    'ciclope': {'ambient': ('mob.warden.idle', .7, .8, 1), 'hurt': ('mob.warden.hurt', .7, .8, 1),
                'death': ('mob.warden.death', .7, .75, 1), 'step': ('mob.irongolem.walk', .55, .65, .8)},
}

def rp_extras(item_ids):
    write(f'{RP}/textures/item_texture.json', {'resource_pack_name': 'lendas_do_olimpo', 'texture_name': 'atlas.items',
          'texture_data': {f'olimpo_{k}': {'textures': f'textures/items/olimpo_{k}'} for k in item_ids}})
    write(f'{RP}/textures/terrain_texture.json', {'resource_pack_name': 'lendas_do_olimpo', 'texture_name': 'atlas.terrain', 'padding': 8, 'num_mip_levels': 4,
          'texture_data': {k: {'textures': f'textures/blocks/{k}'} for k in ('olimpo_altar_lado', 'olimpo_altar_topo', 'olimpo_altar_base', 'olimpo_nuvem')}})
    write(f'{RP}/blocks.json', {'format_version': '1.21.40', 'olimpo:altar': {'sound': 'stone'}, 'olimpo:nuvem': {'sound': 'cloth'}})
    # armaduras vestidas
    parts = {'capacete': ('helmet', 'helmet_layer_visible', 1), 'peitoral': ('chestplate', 'chest_layer_visible', 1),
             'calcas': ('leggings', 'leg_layer_visible', 2), 'botas': ('boots', 'boot_layer_visible', 1)}
    for mat in ('bronze', 'escamas', 'ouro', 'adamante'):
        for p, (geo, var, layer) in parts.items():
            iid = f'olimpo:{p}_{mat}'
            write(f'{RP}/attachables/{p}_{mat}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
                'identifier': iid, 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'},
                'textures': {'default': f'textures/models/armor/olimpo_{mat}_{layer}', 'enchanted': 'textures/misc/enchanted_item_glint'},
                'geometry': {'default': f'geometry.humanoid.armor.{geo}'},
                'scripts': {'parent_setup': f'variable.{var} = 0.0;'},
                'render_controllers': ['controller.render.armor']}}})
    # textos (pt_BR e en_US iguais, pra funcionar em qualquer idioma)
    lines = []
    for k, n in NAMES.items():
        lines.append(f'entity.olimpo:{k}.name={n}')
        if k != 'pedra': lines.append(f'item.spawn_egg.entity.olimpo:{k}.name=Ovo de {n}')
    lines.append('tile.olimpo:altar.name=Altar do Olimpo')
    lines.append('tile.olimpo:nuvem.name=Nuvem do Olimpo')
    lines.append('pack.name=Lendas do Olimpo')
    os.makedirs(f'{RP}/texts', exist_ok=True)
    for lang in ('en_US', 'pt_BR', 'pt_PT'):
        open(f'{RP}/texts/{lang}.lang', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    write(f'{RP}/texts/languages.json', ['en_US', 'pt_BR', 'pt_PT'])
    # sons
    ents = {}
    for k, evs in SOUNDS.items():
        ev = {nome: {'sound': som, 'pitch': [lo, hi], 'volume': vol} for nome, (som, lo, hi, vol) in evs.items()}
        ents[f'olimpo:{k}'] = {'volume': 1.0, 'pitch': 1.0, 'events': ev}
    write(f'{RP}/sounds.json', {'entity_sounds': {'entities': ents}})

def build():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    U = uuids()
    manifests(U)
    build_bp.build(BP)
    spawn_rules()
    build_rp_entities.build(RP)
    ids = icons.icons(f'{RP}/textures/items')
    icons.armor_textures(f'{RP}/textures/models/armor')
    icons.block_textures(f'{RP}/textures/blocks')
    icons.pack_icon(f'{RP}/pack_icon.png')
    icons.pack_icon(f'{BP}/pack_icon.png')
    rp_extras(ids)
    luz_grega.build(RP)
    os.makedirs(f'{BP}/scripts', exist_ok=True)
    for nome in sorted(os.listdir(os.path.join(ROOT, 'scripts'))):
        if nome.endswith('.js'): shutil.copy(os.path.join(ROOT, 'scripts', nome), f'{BP}/scripts/{nome}')
    print('ok:', OUT)

if __name__ == '__main__':
    build()
