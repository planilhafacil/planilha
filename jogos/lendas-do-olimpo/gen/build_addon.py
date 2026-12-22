# Monta o add-on completo "Lendas do Olimpo" (BP + RP) em olimpo/addon/.
import json, os, re, sys, uuid, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_bp, build_bp_nether, build_bp_submundo, build_bp_cronos, build_bp_montarias, build_bp_mar, build_bp_ceu, build_rp_entities, icons, luz_grega, arte_submundo, arte_cronos, arte_asas, blocos_gregos, mini_mapa, arte_deuses, arte_mar, arte_ceu, build_bp_armas_deuses, arte_armas_deuses, arena_pacote, mochila_pacote, armas_arena_pacote, vilas_pacote, barcos_pacote, vilas_blocos

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'addon')
BP = os.path.join(OUT, 'LendasDoOlimpo_BP')
RP = os.path.join(OUT, 'LendasDoOlimpo_RP')
VANILLA = os.path.join(os.path.dirname(ROOT), 'vanilla')
VERSION = [2, 5, 1]
SERVER_VER = '2.11.0'
SERVER_UI_VER = '2.3.0'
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
        'dependencies': [{'uuid': U['rp_header'], 'version': VERSION}, {'module_name': '@minecraft/server', 'version': SERVER_VER},
                         {'module_name': '@minecraft/server-ui', 'version': SERVER_UI_VER}]})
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
    'ciclope': 'Ciclope', 'pedra': 'Pedra do Ciclope', 'sombra_guerreiro': 'Guerreiro dos Mortos',
    'furia': 'Fúria', 'alma_penada': 'Alma Penada', 'guerreiro_tartaro': 'Guerreiro do Tártaro', 'salamandra': 'Salamandra de Lava',
    'satiro': 'Sátiro do Submundo', 'satiro_bruto': 'Sátiro Bruto', 'satiro_morto': 'Sátiro Amaldiçoado',
    'javali': 'Javali de Erimanto', 'javali_morto': 'Javali Amaldiçoado',
    'cerbero': 'Cérbero', 'hades': 'Hades', 'cerberinho': 'Filhote de Cérbero', 'cerbero_amigo': 'Cérbero Guardião',
    'cronos': 'Titã Cronos', 'pegaso': 'Pégaso', 'grifo': 'Grifo', 'hipocampo': 'Hipocampo',
    'ceto': 'Ceto', 'filhote_ceto': 'Filhote de Ceto', 'ceto_montaria': 'Ceto', 'poseidon': 'Poseidon',
    'tridente_voador': 'Tridente de Poseidon', 'bolha': 'Bolha de Água',
    'aguia': 'Águia de Zeus', 'filhote_aguia': 'Filhote de Águia', 'aguia_montaria': 'Águia de Zeus', 'zeus': 'Zeus', 'raio_voador': 'Raio Mestre',
    'lanca_voadora': 'Lança de Atena', 'flecha_prata': 'Flecha de Prata'}
MONTARIAS = ('pegaso', 'grifo', 'hipocampo', 'ceto_montaria', 'filhote_ceto', 'aguia_montaria', 'filhote_aguia')

# Sons próprios (feitos do zero por gen/sons.py e guardados em olimpo/sons/).
# Eventos normais do jogo -> nosso som; os outros (ataque, grito...) são tocados pelos scripts.
SONS_DIR = os.path.join(ROOT, 'sons')
EVENTOS = {'ambient': 'ambient', 'ambient.in.water': 'ambient', 'hurt': 'hurt', 'death': 'death', 'step': 'step',
           'fuse': 'fuse', 'teleport': 'teleporte'}
# eventos que só alguns monstros têm (os do Nether copiam o original: atirar fogo, trocar ouro...)
EXTRA = {
    'furia': {'shoot': 'fogo'},
    'alma_penada': {'shoot': 'fogo', 'warn': 'grito'},
    'satiro': {'admire': 'flauta', 'celebrate': 'flauta', 'angry': 'grito', 'retreat': 'hurt'},
    'satiro_bruto': {'angry': 'grito'},
    'satiro_morto': {'mad': 'grito', 'angry': 'grito'},
    'javali': {'angry': 'grito', 'retreat': 'hurt'},
    'javali_morto': {'angry': 'grito'},
    'cerberinho': {'growl': 'ataque', 'whine': 'hurt'},
    'cerbero_amigo': {'growl': 'grito', 'whine': 'hurt'},
    # montarias (copiam o cavalo): bravo ao domar, pulo e pouso
    'pegaso': {'mad': 'grito', 'jump': 'asas', 'land': 'step'},
    'grifo': {'mad': 'grito', 'jump': 'asas', 'land': 'step'},
    'hipocampo': {'mad': 'grito', 'jump': 'agua', 'land': 'step'},
    'ceto_montaria': {'mad': 'grito', 'jump': 'agua', 'land': 'step'},
    'filhote_ceto': {'growl': 'ataque', 'whine': 'hurt'},
    'aguia_montaria': {'mad': 'grito', 'jump': 'asas', 'land': 'step'},
    'filhote_aguia': {'growl': 'ataque', 'whine': 'hurt'},
}
VOL_EVENTO = {'step': .35, 'ambient': .8, 'ambient.in.water': .8}

def sons(rp):
    man = json.load(open(os.path.join(SONS_DIR, 'manifesto.json')))
    defs = {}
    for nome, info in man.items():
        chefe = info['chefe']
        passo = nome.endswith('.step')
        mob = nome.split('.')[2]
        defs[nome] = {'category': 'neutral' if mob in MONTARIAS or mob == 'asas' else ('player' if mob in ('combate', 'armas') else ('neutral' if mob in ('arena', 'barco') else 'hostile')), 'min_distance': 1.0 if passo else 2.0,
                      'max_distance': (24.0 if chefe else 12.0) if passo else (48.0 if chefe else 20.0),
                      'sounds': [{'name': f'sounds/olimpo/{a}', 'volume': 1.0, 'load_on_low_memory': True} for a in info['arquivos']]}
        for a in info['arquivos']:
            dst = f'{rp}/sounds/olimpo/{a}.ogg'
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(os.path.join(SONS_DIR, a + '.ogg'), dst)
    write(f'{rp}/sounds/sound_definitions.json', {'format_version': '1.20.20', 'sound_definitions': defs})
    ents = {}
    mobs = sorted({n.split('.')[2] for n in man})
    for mob in mobs:
        if mob in ('combate', 'armas', 'arena', 'barco'): continue  # sons do combate e das armas: só tocados pelos scripts
        ev = {}
        for evento, nosso in {**EVENTOS, **EXTRA.get(mob, {})}.items():
            if f'mob.olimpo.{mob}.{nosso}' in man:
                ev[evento] = {'sound': f'mob.olimpo.{mob}.{nosso}', 'pitch': [0.92, 1.08], 'volume': VOL_EVENTO.get(evento, 1.0)}
        ents[f'olimpo:{mob}'] = {'volume': 1.0, 'pitch': 1.0, 'events': ev}
    # guerreiro do Exército dos Mortos: passos e golpes do Guerreiro do Tártaro, voz e sumiço da Alma Penada
    if 'olimpo:guerreiro_tartaro' in ents and 'olimpo:alma_penada' in ents:
        ev = json.loads(json.dumps(ents['olimpo:guerreiro_tartaro']['events']))
        for k in ('ambient', 'ambient.in.water', 'death'):
            if k in ents['olimpo:alma_penada']['events']: ev[k] = dict(ents['olimpo:alma_penada']['events'][k])
        ents['olimpo:sombra_guerreiro'] = {'volume': 0.8, 'pitch': 1.15, 'events': ev}
    ents.update(vilas_pacote.sons())   # moradores das vilas
    ents.update(barcos_pacote.sons())   # piratas
    write(f'{rp}/sounds.json', {'entity_sounds': {'entities': ents}})
    with open(os.path.join(ROOT, 'scripts', 'sons_dados.js'), 'w', encoding='utf-8') as f:
        f.write('// Gerado por gen/build_addon.py: sons próprios que existem no pacote.\n')
        f.write('export const SONS = new Set(' + json.dumps(sorted(man)) + ');\n')
    return mobs

def rp_extras(item_ids):
    write(f'{RP}/textures/item_texture.json', {'resource_pack_name': 'lendas_do_olimpo', 'texture_name': 'atlas.items',
          'texture_data': {f'olimpo_{k}': {'textures': f'textures/items/olimpo_{k}'} for k in item_ids}})
    write(f'{RP}/textures/terrain_texture.json', {'resource_pack_name': 'lendas_do_olimpo', 'texture_name': 'atlas.terrain', 'padding': 8, 'num_mip_levels': 4,
          'texture_data': {k: {'textures': f'textures/blocks/{k}'} for k in ('olimpo_altar_lado', 'olimpo_altar_topo', 'olimpo_altar_base', 'olimpo_nuvem',
                                                                       'olimpo_altar_submundo_lado', 'olimpo_altar_submundo_topo', 'olimpo_altar_submundo_base', 'olimpo_areia_movedica',
                                                                       'olimpo_altar_mar_lado', 'olimpo_altar_mar_topo', 'olimpo_altar_mar_base',
                                                                       'olimpo_altar_ceu_lado', 'olimpo_altar_ceu_topo', 'olimpo_altar_ceu_base',
                                                                       'olimpo_altar_arena_lado', 'olimpo_altar_arena_topo', 'olimpo_altar_arena_base', *vilas_blocos.texturas())}})
    write(f'{RP}/blocks.json', {'format_version': '1.21.40', 'olimpo:altar': {'sound': 'stone'}, 'olimpo:nuvem': {'sound': 'cloth'}, 'olimpo:altar_submundo': {'sound': 'stone'}, 'olimpo:areia_movedica': {'sound': 'sand'}, 'olimpo:altar_mar': {'sound': 'stone'}, 'olimpo:altar_ceu': {'sound': 'stone'}, 'olimpo:altar_arena': {'sound': 'stone'}, **vilas_blocos.SOM})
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
    # Elmo de Hades e Coroa do Submundo vestidos na cabeça
    for p in ('elmo_hades', 'coroa_submundo'):
        write(f'{RP}/attachables/{p}.json', {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
            'identifier': f'olimpo:{p}', 'materials': {'default': 'armor', 'enchanted': 'armor_enchanted'},
            'textures': {'default': f'textures/models/armor/olimpo_{p}_1', 'enchanted': 'textures/misc/enchanted_item_glint'},
            'geometry': {'default': 'geometry.humanoid.armor.helmet'},
            'scripts': {'parent_setup': 'variable.helmet_layer_visible = 0.0;'},
            'render_controllers': ['controller.render.armor']}}})
    # textos (pt_BR e en_US iguais, pra funcionar em qualquer idioma)
    lines = []
    for k, n in NAMES.items():
        lines.append(f'entity.olimpo:{k}.name={n}')
        if k not in ('pedra', 'tridente_voador', 'bolha', 'raio_voador', 'lanca_voadora', 'flecha_prata'): lines.append(f'item.spawn_egg.entity.olimpo:{k}.name=Ovo de {n}')
    lines.append('tile.olimpo:altar.name=Altar do Olimpo')
    lines.append('tile.olimpo:nuvem.name=Nuvem do Olimpo')
    lines.append('tile.olimpo:altar_submundo.name=Altar do Submundo')
    lines.append('tile.olimpo:areia_movedica.name=Areia Movediça')
    lines.append('tile.olimpo:altar_mar.name=Altar do Mar')
    lines.append('tile.olimpo:altar_ceu.name=Altar do Céu')
    lines.append('tile.olimpo:altar_arena.name=Altar da Arena')
    for k, n in arena_pacote.NOMES.items(): lines.append(f'entity.olimpo:{k}.name={n}')
    for k, n in {**mochila_pacote.NOMES, **armas_arena_pacote.NOMES, **vilas_pacote.NOMES, **barcos_pacote.NOMES}.items(): lines.append(f'entity.olimpo:{k}.name={n}')
    for k, n in {**vilas_pacote.NOMES, **{k: n for k, n in barcos_pacote.NOMES.items() if k != 'caribdis'}}.items(): lines.append(f'item.spawn_egg.entity.olimpo:{k}.name=Ovo de {n}')
    for k, n in vilas_blocos.NOMES.items(): lines.append(f'tile.olimpo:{k}.name={n}')
    lines.append('action.interact.olimpo_conversar=Conversar')
    lines.append('action.interact.olimpo_embarcar=Embarcar')
    lines.append('action.interact.olimpo_guardar_barco=Guardar o barco')
    lines.append('item.elytra.name=Asas de Pégaso')
    lines.append('pack.name=Lendas do Olimpo')
    os.makedirs(f'{RP}/texts', exist_ok=True)
    for lang in ('en_US', 'pt_BR', 'pt_PT'):
        open(f'{RP}/texts/{lang}.lang', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    write(f'{RP}/texts/languages.json', ['en_US', 'pt_BR', 'pt_PT'])
    sons(RP)

FORA_DO_PACOTE = {'mapa.js', 'mapa_dados.js'}   # mini mapa tirado (21/12)

def build():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    U = uuids()
    manifests(U)
    build_bp.build(BP)
    build_bp_nether.build(BP)
    build_bp_submundo.build(BP)
    build_bp_cronos.build(BP)
    build_bp_montarias.build(BP)
    build_bp_mar.build(BP)   # Etapa 3: Ceto, Poseidon, filhote, montaria, tridente, bolha, itens e o Altar do Mar
    build_bp_ceu.build(BP)   # Etapa 4: Águia de Zeus, Zeus, filhote, montaria, Raio Mestre, itens e o Altar do Céu
    build_bp_armas_deuses.build(BP)   # armas dos 5 deuses do sorteio (itens) e a lança e a flecha que voam
    arena_pacote.build_bp(BP, write)   # Arena com ondas: espectador, marca da onda, letreiro, Coroa de Louros e o Altar da Arena
    mochila_pacote.build_bp(BP, write)   # Mochila: 3 tamanhos, a mochila aberta no chão, o cadeado e a receita
    print('vilas:', vilas_pacote.plantas())
    vilas_pacote.build_bp(BP, write)   # Vilas gregas: moradores, trocas em dracmas, blocos novos, dracma e mapa do tesouro
    barcos_pacote.build_bp(BP, write)   # Barco grego: Trirreme, Argo, barquinho, piratas e a Caríbdis
    armas_arena_pacote.build_bp(BP, write)   # Armas da Arena (10 x 4 níveis), o que voa, Sandálias Aladas e a receita
    spawn_rules()
    build_rp_entities.build(RP)
    ids = icons.icons(f'{RP}/textures/items')
    ids += arte_submundo.icones(f'{RP}/textures/items')
    ids += arte_cronos.icones(f'{RP}/textures/items')
    ids += arte_mar.icones(f'{RP}/textures/items')
    ids += arte_ceu.icones(f'{RP}/textures/items')
    ids += arte_armas_deuses.icones(f'{RP}/textures/items')
    ids += arena_pacote.icones(f'{RP}/textures/items')
    arena_pacote.build_rp(RP, write)   # plateia (6 roupas), marca, letreiro, coroa vestida e texturas do altar
    ids += mochila_pacote.icones(f'{RP}/textures/items')
    mochila_pacote.build_rp(RP, write)   # mochila nas costas e na mão (attachables) e aberta no chão
    ids += armas_arena_pacote.icones(f'{RP}/textures/items')
    ids += vilas_pacote.icones(f'{RP}/textures/items')
    vilas_pacote.build_rp(RP, write)   # Vilas gregas: moradores (3 cores), aldeões do Minecraft com roupa grega e os blocos novos
    ids += barcos_pacote.icones(f'{RP}/textures/items')
    barcos_pacote.build_rp(RP, write)   # barcos (remos, vela, balanço), piratas, Caríbdis e o redemoinho
    armas_arena_pacote.build_rp(RP, write)   # armas da Arena na mão e voando, sandálias vestidas (asas que batem)
    ids += arte_deuses.recursos(RP, write)  # armaduras dos deuses: modelos, texturas, attachables e ícones
    for k, v in arte_deuses.itens(build_bp.armor).items(): write(f'{BP}/items/{k}.json', v)
    import attach_armas  # armas e relíquias em 3D na mão do jogador (attachables, como o tridente e o escudo do jogo)
    print('armas 3D na mão:', len(attach_armas.gerar(RP, write)))
    import anims_jogador  # movimentos do jogador (andar, correr, pulo, queda, golpes, esquiva, defesa), somados aos do Minecraft
    print('movimentos do jogador:', len(anims_jogador.gerar(RP, write)['animations']))
    import particulas, anims_efeitos  # armas dos deuses: partículas próprias (notas, Zzz, estrelas...) e sono/tontura dos monstros
    print('partículas:', len(particulas.gerar(RP, write)), '| efeitos nos monstros:', len(anims_efeitos.gerar(RP, write)['animations']))
    import anims_covis  # movimentos dos chefões dos covis: o script precisa saber quanto dura cada um
    with open(os.path.join(ROOT, 'scripts', 'movchefes_dados.js'), 'w', encoding='utf-8') as f:
        f.write('// Gerado por gen/build_addon.py (anims_covis.py): duração de cada movimento dos chefões dos covis em ticks (-1 = segura).\n')
        f.write('export const DURACAO = ' + json.dumps(anims_covis.duracoes()) + ';\n')
        f.write('export const REACAO = new Set(' + json.dumps(sorted(anims_covis.REACAO)) + ');\n')
        f.write('export const QUADROS = ' + json.dumps({'pisao': round(anims_covis.PISAO * 20), 'pegaPedra': round(anims_covis.PEGA_PEDRA * 20),
                                                       'soltaPedra': round(anims_covis.SOLTA_PEDRA * 20), 'cuspe': round(anims_covis.CUSPE * 20)}) + ';\n')
    arte_asas.icones(f'{RP}/textures')  # Asas de Pégaso: por cima da élitra
    arte_submundo.armaduras(f'{RP}/textures/models/armor')
    arte_submundo.blocos(f'{RP}/textures/blocks')
    arte_mar.blocos(f'{RP}/textures/blocks')
    arte_ceu.blocos(f'{RP}/textures/blocks')
    icons.armor_textures(f'{RP}/textures/models/armor')
    icons.block_textures(f'{RP}/textures/blocks')
    nb = blocos_gregos.gerar(f'{RP}/textures/blocks')  # Etapa 7: blocos do Minecraft com cara grega
    # mini mapa: tirado em 21/12 a pedido do usuário ("dá mais emoção no jogo"); gen/mini_mapa.py e scripts/mapa.js ficam
    # guardados, mas não entram no pacote (nem a tela do HUD, nem as letras do mapa)
    print('blocos gregos:', nb, 'texturas')
    icons.pack_icon(f'{RP}/pack_icon.png')
    icons.pack_icon(f'{BP}/pack_icon.png')
    rp_extras(ids)
    luz_grega.build(RP)
    print('mira ajustada em', build_bp_submundo.ajustar_mira(BP), 'monstros')
    os.makedirs(f'{BP}/scripts', exist_ok=True)
    for nome in sorted(os.listdir(os.path.join(ROOT, 'scripts'))):
        if nome.endswith('.js') and nome not in FORA_DO_PACOTE: shutil.copy(os.path.join(ROOT, 'scripts', nome), f'{BP}/scripts/{nome}')
    print('ok:', OUT)

if __name__ == '__main__':
    build()
