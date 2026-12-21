# Dados da prévia dos chefões dos covis: modelos, texturas e animações do pacote (as mesmas do jogo),
# mais o golpe antigo de cada um (o de hoje, de gen/fisica.py) para comparar.
# uso: python3 dados_covis.py <pasta do RP> <saida.js>
import sys, os, json, base64
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'gen'))
if len(sys.argv) > 3: sys.path.insert(0, sys.argv[3])
import fisica
RP, SAIDA = sys.argv[1], sys.argv[2]
D = {}
for k in ('minotauro', 'medusa', 'hidra', 'ciclope', 'pedra'):
    geo = json.load(open(f'{RP}/models/entity/olimpo_{k}.geo.json'))
    tex = 'data:image/png;base64,' + base64.b64encode(open(f'{RP}/textures/entity/olimpo_{k}.png', 'rb').read()).decode()
    an = json.load(open(f'{RP}/animations/olimpo_{k}.animation.json'))['animations']
    if k in fisica.CFG:
        nomes = {b['name'] for b in geo['minecraft:geometry'][0]['bones']}
        an[f'animation.olimpo.{k}.golpe_antigo'] = fisica.anim_golpe(k, fisica.CFG[k], nomes)
    D[k] = {'geo': geo, 'tex': tex, 'anims': an}
open(SAIDA, 'w').write('window.DATA=' + json.dumps(D) + ';')
print('ok', {k: len(v['anims']) for k, v in D.items()})
