import json, base64, sys
RP = '/tmp/claude-0/s/384451243362/scratchpad/olimpo/addon/LendasDoOlimpo_RP'
IDS = sys.argv[2].split(',')
D = {}
for k in IDS:
    geo = json.load(open(f'{RP}/models/entity/olimpo_{k}.geo.json'))
    tex = 'data:image/png;base64,' + base64.b64encode(open(f'{RP}/textures/entity/olimpo_{k}.png', 'rb').read()).decode()
    try: an = json.load(open(f'{RP}/animations/olimpo_{k}.animation.json'))['animations']
    except Exception: an = {}
    D[k] = {'geo': geo, 'tex': tex, 'anims': an}
open(sys.argv[1], 'w').write('window.DATA=' + json.dumps(D) + ';')
print(len(D))
