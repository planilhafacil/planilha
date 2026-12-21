# Dados do simulador do jogador: modelo do jogador (pele própria, túnica grega), as armas 3D (attachables) e,
# só para conferir o simulador, a forma do escudo e do tridente do Minecraft (cor lisa, nada vai para o pacote).
import sys, json, base64, io, re
G = '/tmp/claude-0/s/384451243362/scratchpad/olimpo/gen'; V = '/tmp/claude-0/s/384451243362/scratchpad/vanilla_att'
sys.path.insert(0, G)
from geo import Model
from PIL import Image
import attach_armas as AA

def b64(img):
    buf = io.BytesIO(); img.save(buf, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
def lejson(p):
    s = re.sub(r'//[^\n]*', '', open(p).read()); s = re.sub(r',\s*([}\]])', r'\1', s); return json.loads(s)

def jogador():
    m = Model('geometry.prev.jogador', 64)
    PELE = '#c8946a'; TUN = '#ece4d0'; OURO = '#d9b13a'; CAB = '#4a2e18'; SAN = '#7a5030'
    m.bone('root', [0, 0, 0]); m.bone('waist', [0, 12, 0], 'root')
    b = m.bone('body', [0, 24, 0], 'waist')
    b.add([-4, 12, -2], [8, 12, 4], TUN, 'cloth', decor={'all': [(0, 0, 8, 1, OURO), (0, 10, 8, 1, '#a3262a')]})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], PELE, 'pele', decor={'north': [(0, 0, 8, 2, CAB), (1, 4, 2, 1, '#ffffff'), (2, 4, 1, 1, '#3a2a1a'), (5, 4, 2, 1, '#ffffff'), (5, 4, 1, 1, '#3a2a1a'), (3, 6, 2, 1, '#8a4a3a')], 'up': [(0, 0, 8, 8, CAB)], 'south': [(0, 0, 8, 5, CAB)], 'east': [(0, 0, 8, 3, CAB)], 'west': [(0, 0, 8, 3, CAB)]})
    for nome, x, piv in (('rightArm', -8, -5), ('leftArm', 4, 5)):
        a = m.bone(nome, [piv, 22, 0], 'body')
        a.add([x, 12, -2], [4, 12, 4], PELE, 'pele', decor={'all': [(0, 0, 4, 3, TUN)]})
        m.bone('rightItem' if nome == 'rightArm' else 'leftItem', [-6 if nome == 'rightArm' else 6, 15, 1], nome)
    for nome, x, piv in (('rightLeg', -3.9, -1.9), ('leftLeg', -0.1, 1.9)):
        l = m.bone(nome, [piv, 12, 0], 'root')
        l.add([x, 0, -2], [4, 12, 4], PELE, 'pele', decor={'all': [(0, 9, 4, 3, SAN)]})
    geo, img = m.build()
    return {'geo': geo, 'tex': b64(img)}

def liso(geo, cor):
    d = geo['minecraft:geometry'][0]['description']
    im = Image.new('RGBA', (d['texture_width'] * 1, d['texture_height'] * 1), cor)
    return b64(im)

D = {'jogador': jogador(), 'itens': {}, 'anims': {}}
for f in ('player.animation.json', 'player_firstperson.animation.json', 'trident.animation.json', 'shield.animation.json'):
    D['anims'].update(lejson(f'{V}/{f}')['animations'])
D['anims'].update(AA.animacoes()['animations'])
for item in ['espada_bronze', 'egide']:
    geo, img = AA.modelo(item)
    D['itens'][item] = {'geo': geo, 'tex': b64(img), 'att': AA.attachable(item)['minecraft:attachable']['description']}
# conferência (só no simulador)
for nome, gf, att in (('mc_tridente', 'trident.geo.json', 'trident.entity.json'), ('mc_escudo', 'shield.geo.json', 'shield.entity.json')):
    geo = lejson(f'{V}/{gf}')
    D['itens'][nome] = {'geo': geo, 'tex': liso(geo, (90, 200, 220, 255) if 'tri' in nome else (200, 120, 60, 255)),
                        'att': lejson(f'{V}/{att}')['minecraft:attachable']['description']}
import armas_arena_pacote as P
D['anims'].update(P.animacoes()['animations'])
for n in P.NIVEIS:
    for a in P.ARMAS:
        geo, img = P.modelo(a, n)
        D['itens'][P.item_id(a, n)] = {'geo': geo, 'tex': b64(img), 'att': P.attachable(a, n)['minecraft:attachable']['description']}
# armas soltas (voando) e monstros do add-on
RP = '/tmp/claude-0/s/384451243362/scratchpad/olimpo/addon/LendasDoOlimpo_RP'
D['modelos'] = {}
for n in P.NIVEIS:
    for a in P.ARMAS + ['dardo', 'rede_aberta']:
        geo, img = P.solta(a, n).build(); D['modelos'][f'{a}_{n}'] = {'geo': geo, 'tex': b64(img)}
import glob, os
geo, img = P.sandalias().build(); D['modelos']['sandalias'] = {'geo': geo, 'tex': b64(img)}
for mob in ('guerreiro_tartaro', 'satiro_bruto', 'sombra_guerreiro', 'hoplita', 'minotauro', 'satiro'):
    ce = lejson(f'{RP}/entity/olimpo_{mob}.entity.json')['minecraft:client_entity']['description']
    tx = Image.open(f"{RP}/{list(ce['textures'].values())[0]}.png").convert('RGBA')
    gid = list(ce['geometry'].values())[0]
    geo = next(g for g in (json.load(open(f)) for f in glob.glob(f'{RP}/models/entity/*.geo.json')) if g['minecraft:geometry'][0]['description']['identifier'] == gid)
    D['modelos'][mob] = {'geo': geo, 'tex': b64(tx)}
import anims_jogador
D['anims'].update(anims_jogador.animacoes()['animations'])
for k in P.VOA:
    for n in ('bronze', 'campea', 'lendaria'):
        geo, img = P.voando(k, n).build(); D['modelos'][f'voa_{k}_{n}'] = {'geo': geo, 'tex': b64(img)}
open(sys.argv[1], 'w').write('window.DATA=' + json.dumps(D) + ';')
print('itens', len(D['itens']), 'anims', len(D['anims']))
