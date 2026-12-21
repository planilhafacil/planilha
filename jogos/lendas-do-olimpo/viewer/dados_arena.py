# Dados dos monstros para a prévia da Arena (modelos e texturas do próprio add-on).
# uso: python3 dados_arena.py <pasta do RP> <saida.js> id1 id2 ...
import sys, json, base64
RP, SAIDA = sys.argv[1:3]
D = {}
for k in sys.argv[3:]:
    geo = json.load(open(f'{RP}/models/entity/olimpo_{k}.geo.json'))
    tex = 'data:image/png;base64,' + base64.b64encode(open(f'{RP}/textures/entity/olimpo_{k}.png', 'rb').read()).decode()
    D[k] = {'geo': geo, 'tex': tex, 'anims': {}}
open(SAIDA, 'w').write('window.DATA=' + json.dumps(D) + ';')
print('ok', list(D))
