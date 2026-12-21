# Gera modelos, texturas, animações e entidades do lado visual (resource pack).
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from models import ALL as _BASE
from models_nether import ALL_NETHER
from models_submundo import ALL_SUBMUNDO
from models_cronos import ALL_CRONOS
from models_montarias import ALL_MONTARIAS
from models_mar import ALL_MAR
from models_ceu import ALL_CEU
from arte_armas_deuses import ALL_ARMAS
ALL = {**_BASE, **ALL_NETHER, **ALL_SUBMUNDO, **ALL_CRONOS, **ALL_MONTARIAS, **ALL_MAR, **ALL_CEU, **ALL_ARMAS}
from anims import anims_for, PRE_MONTARIA
import fisica
import anims_covis
import anims_deuses

EGG = {
    'hoplita': ('#b5813f', '#e3dcc8'), 'centauro': ('#7a4e2c', '#d39b6a'), 'aracne': ('#2b1d35', '#7d4aa8'),
    'automato': ('#b07838', '#ff9a1a'), 'sombra': ('#140f20', '#7ff3ff'), 'harpia': ('#7a6450', '#c79a74'),
    'feiticeira': ('#5b2a86', '#3dff8a'), 'tritao': ('#3f8f8a', '#d9b13a'), 'filhote_hidra': ('#4c8a3a', '#ffe04a'),
    'minotauro': ('#6b4226', '#e8dcc0'), 'medusa': ('#3f6b33', '#fff23a'), 'hidra': ('#2f5e4e', '#ff3020'),
    'ciclope': ('#b39a7c', '#2f6fd0'),
    'furia': ('#2a0a10', '#ff7a1a'), 'alma_penada': ('#d9dee6', '#5a6274'), 'guerreiro_tartaro': ('#2b2b30', '#c0391b'),
    'salamandra': ('#2a1a14', '#ffb020'), 'satiro': ('#b0644a', '#4a2a1a'), 'satiro_bruto': ('#8a4a36', '#b5813f'),
    'satiro_morto': ('#7d8a6a', '#4a4a3a'), 'javali': ('#4a2e1e', '#efe6cf'), 'javali_morto': ('#6a6e52', '#c8c0a8'),
    'cerbero': ('#1e1a18', '#ff3020'), 'hades': ('#1a1424', '#4fd6ff'), 'cerberinho': ('#3a2018', '#ff7a1a'), 'cerbero_amigo': ('#2c2422', '#a8201a'),
    'cronos': ('#1b2546', '#ffcc33'), 'sombra_guerreiro': ('#2a1f6a', '#6f9fe8'),
    'pegaso': ('#f4f2ec', '#d9b13a'), 'grifo': ('#c8964e', '#f7f2e6'), 'hipocampo': ('#2fa39a', '#6fe0ff'),
    'ceto': ('#14303e', '#ffd23a'), 'filhote_ceto': ('#2f8a9a', '#ffe46a'), 'ceto_montaria': ('#25697a', '#9ffcff'), 'poseidon': ('#1f7f8a', '#d9b13a'),
    'aguia': ('#e0a81e', '#7ff3ff'), 'filhote_aguia': ('#f7e2a0', '#5fd8ff'), 'aguia_montaria': ('#b87a26', '#fbe6a0'), 'zeus': ('#f6f1e4', '#3a6fd0'),
}

def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)

def build(rp, only=None):
    rc = {}
    pecas_geo, pecas_dados, pecas_tex = [], {}, []
    for mid, fn in ALL.items():
        if only and mid not in only: continue
        m, spec = fn()
        geo, img = m.build()
        write(f'{rp}/models/entity/olimpo_{mid}.geo.json', geo)
        os.makedirs(f'{rp}/textures/entity', exist_ok=True)
        if spec.get('fantasma'):
            # fantasma: o corpo fica meio transparente; o que brilha (olhos, espada, crista) fica mais forte
            px = img.load()
            for yy in range(img.size[1]):
                for xx in range(img.size[0]):
                    r_, g_, b_, a_ = px[xx, yy]
                    if a_: px[xx, yy] = (r_, g_, b_, 225 if (r_ + g_ + b_) > 600 else 150)
        img.save(f'{rp}/textures/entity/olimpo_{mid}.png')
        names = {b.name for b in m.bones}
        an = anims_for(mid, spec, names)
        extra, sempre = fisica.anims(mid, names)
        an['animations'].update(extra)
        movs, sempre_d = anims_deuses.anims(mid)
        movs = dict(movs, **anims_covis.anims(mid))  # chefões dos covis (Realismo 4)
        an['animations'].update(movs)
        do_script = {k.split('.')[-1] for k in movs} - set(sempre_d)
        geos, dados = fisica.pedacos(mid, geo, len(pecas_geo))
        if geos:
            pecas_geo += geos
            pecas_dados['olimpo:' + mid] = {'tex': len(pecas_tex), 'pecas': dados}
            pecas_tex.append(f'textures/entity/olimpo_{mid}')
        write(f'{rp}/animations/olimpo_{mid}.animation.json', an)
        desc = {
            'identifier': f'olimpo:{mid}',
            'materials': {'default': 'entity_alphablend' if spec.get('fantasma') or spec.get('bolha') else 'entity_alphatest'},
            'textures': {'default': f'textures/entity/olimpo_{mid}'},
            'geometry': {'default': m.ident},
            'render_controllers': ['controller.render.olimpo.corpo' if mid in fisica.CFG else 'controller.render.default'],
        }
        anim_map, animate = {}, []
        for full in an['animations']:
            short = full.split('.')[-1]
            anim_map[short] = full
            if short == 'walk': animate.append({'walk': 'query.modified_move_speed' + (' * (1 - variable.asa)' if spec.get('montaria') else '')})
            elif short == 'swell': animate.append('swell')
            elif short in ('golpe', 'enrolar', 'agarrar', 'ventania') or short in do_script: pass  # tocadas pelo script na hora do ataque
            elif short == 'senta': animate.append({'senta': 'query.is_sitting'})
            else: animate.append(short)
        if 'head' in names and mid not in ('pedra',):
            anim_map['look_at_target'] = 'animation.common.look_at_target'
            animate.append('look_at_target')
        if anim_map:
            desc['animations'] = anim_map
            desc['scripts'] = {'animate': animate}
            if sempre: desc['scripts']['pre_animation'] = list(fisica.PRE)
            if spec.get('montaria'):
                desc['scripts'].setdefault('pre_animation', []).append(PRE_MONTARIA[spec['montaria']])
        if mid in EGG:
            desc['spawn_egg'] = {'base_color': EGG[mid][0], 'overlay_color': EGG[mid][1]}
        if mid == 'hidra':
            desc['render_controllers'] = ['controller.render.olimpo.hidra']
            rc['controller.render.olimpo.hidra'] = {
                'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
                'part_visibility': [{'*': 'query.is_alive'},
                                    {'pescoco4': "query.is_alive && query.property('olimpo:cabecas') >= 4"}, {'cabeca4': "query.is_alive && query.property('olimpo:cabecas') >= 4"},
                                    {'pescoco5': "query.is_alive && query.property('olimpo:cabecas') >= 5"}, {'cabeca5': "query.is_alive && query.property('olimpo:cabecas') >= 5"}]}
        if spec.get('montaria'):
            # a sela só aparece com sela
            desc['render_controllers'] = ['controller.render.olimpo.montaria']
            rc['controller.render.olimpo.montaria'] = {
                'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
                'part_visibility': [{'*': True}, {'sela': 'query.is_saddled'}]}
        if mid == 'poseidon':
            # o tridente some da mão enquanto voa (arremessado)
            desc['render_controllers'] = ['controller.render.olimpo.poseidon']
            rc['controller.render.olimpo.poseidon'] = {
                'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
                'part_visibility': [{'*': 'query.is_alive'}, {'tridente': "query.is_alive && !query.property('olimpo:sem_tridente')"}]}
        if mid == 'zeus':
            # o Raio Mestre some da mão enquanto voa (arremessado)
            desc['render_controllers'] = ['controller.render.olimpo.zeus']
            rc['controller.render.olimpo.zeus'] = {
                'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
                'part_visibility': [{'*': 'query.is_alive'}, {'raio': "query.is_alive && !query.property('olimpo:sem_raio')"}]}
        if mid == 'ciclope':
            # a pedra só aparece na mão esquerda enquanto ele vai arremessar (o script liga a propriedade)
            desc['render_controllers'] = ['controller.render.olimpo.ciclope']
            rc['controller.render.olimpo.ciclope'] = {
                'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
                'part_visibility': [{'*': 'query.is_alive'}, {'pedra_mao': "query.is_alive && query.property('olimpo:pedra_na_mao')"}]}
        if mid == 'automato':
            desc['render_controllers'] = ['controller.render.olimpo.automato']
            rc['controller.render.olimpo.automato'] = {
                'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
                'part_visibility': [{'*': 'query.is_alive'}],
                'overlay_color': {'r': '1.0', 'g': '1.0', 'b': '1.0', 'a': 'query.swell_amount > 0 ? (math.mod(query.life_time * 8, 2) < 1 ? 0.45 : 0.0) * query.swell_amount : 0.0'}}
        write(f'{rp}/entity/olimpo_{mid}.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': desc}})
        print(mid, geo['minecraft:geometry'][0]['description']['texture_width'], 'x', geo['minecraft:geometry'][0]['description']['texture_height'])
    if only: return
    # corpo some ao morrer (os pedaços voam no lugar dele)
    rc['controller.render.olimpo.corpo'] = {
        'geometry': 'Geometry.default', 'materials': [{'*': 'Material.default'}], 'textures': ['Texture.default'],
        'part_visibility': [{'*': 'query.is_alive'}]}
    # pedaços
    write(f'{rp}/models/entity/olimpo_pedacos.geo.json', {'format_version': '1.12.0', 'minecraft:geometry': pecas_geo})
    rc['controller.render.olimpo.pedaco'] = {
        'arrays': {'geometries': {'Array.g': ['Geometry.p%d' % i for i in range(len(pecas_geo))]},
                   'textures': {'Array.t': ['Texture.t%d' % i for i in range(len(pecas_tex))]}},
        'geometry': "Array.g[query.property('olimpo:peca')]", 'materials': [{'*': 'Material.default'}],
        'textures': ["Array.t[query.property('olimpo:tex')]"]}
    write(f'{rp}/animations/olimpo_pedaco.animation.json', {'format_version': '1.10.0', 'animations': fisica.ANIM_PEDACO})
    write(f'{rp}/entity/olimpo_pedaco.entity.json', {'format_version': '1.10.0', 'minecraft:client_entity': {'description': {
        'identifier': 'olimpo:pedaco', 'materials': {'default': 'entity_alphatest'},
        'textures': {'t%d' % i: t for i, t in enumerate(pecas_tex)},
        'geometry': {'p%d' % i: g['description']['identifier'] for i, g in enumerate(pecas_geo)},
        'render_controllers': ['controller.render.olimpo.pedaco'],
        'animations': {'giro': 'animation.olimpo.pedaco.giro'},
        'scripts': {'pre_animation': fisica.PRE_PEDACO, 'animate': ['giro']}}}})
    write(f'{rp}/render_controllers/olimpo.render_controllers.json', {'format_version': '1.10.0', 'render_controllers': rc})
    # dados para o script saber onde nasce cada pedaço
    js = os.path.join(os.path.dirname(__file__), '..', 'scripts', 'pedacos_dados.js')
    with open(js, 'w', encoding='utf-8') as f:
        f.write('// Gerado por gen/build_rp_entities.py: pedaços de cada monstro (posição em blocos, em relação aos pés).\n')
        f.write('export const PEDACOS = ' + json.dumps(pecas_dados, ensure_ascii=False) + ';\n')
    print('pedaços:', len(pecas_geo))

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2:] or None)
