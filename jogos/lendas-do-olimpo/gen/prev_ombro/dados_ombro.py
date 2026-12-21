# Dados da prévia do Ciclope com o martelo no ombro: o de antes (pacote 2.3.0) e o novo (pacote montado agora).
# uso: python3 dados_ombro.py <mcaddon antigo> <pasta do RP novo> <saida.js>
import sys, json, base64, zipfile
VELHO, RP, SAIDA = sys.argv[1:4]
z = zipfile.ZipFile(VELHO)
def ler_velho(n): return z.read('LendasDoOlimpo_RP/' + n)
def ler_novo(n): return open(RP + '/' + n, 'rb').read()
D = {}
for id_, k, ler in (('ciclope_antes', 'ciclope', ler_velho), ('ciclope', 'ciclope', ler_novo), ('pedra', 'pedra', ler_novo)):
    geo = json.loads(ler(f'models/entity/olimpo_{k}.geo.json'))
    tex = 'data:image/png;base64,' + base64.b64encode(ler(f'textures/entity/olimpo_{k}.png')).decode()
    an = json.loads(ler(f'animations/olimpo_{k}.animation.json'))['animations']
    an = {n.replace(f'animation.olimpo.{k}.', f'animation.olimpo.{id_}.'): v for n, v in an.items()}
    D[id_] = {'geo': geo, 'tex': tex, 'anims': an}
open(SAIDA, 'w').write('window.DATA=' + json.dumps(D) + ';')
print('ok', {k: len(v['anims']) for k, v in D.items()})
