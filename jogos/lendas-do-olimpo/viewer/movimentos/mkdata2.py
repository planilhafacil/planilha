import json, base64, sys
RP = sys.argv[1]
D = {}
for k in ('zeus', 'poseidon', 'hades', 'raio_voador', 'tridente_voador'):
    geo = json.load(open(f'{RP}/models/entity/olimpo_{k}.geo.json'))
    tex = 'data:image/png;base64,' + base64.b64encode(open(f'{RP}/textures/entity/olimpo_{k}.png', 'rb').read()).decode()
    an = json.load(open(f'{RP}/animations/olimpo_{k}.animation.json'))['animations']
    D[k] = {'geo': geo, 'tex': tex, 'anims': an}
open(sys.argv[2], 'w').write('window.DATA=' + json.dumps(D) + ';')
