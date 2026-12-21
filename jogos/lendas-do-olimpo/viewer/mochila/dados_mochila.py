# Dados da prévia da Mochila: jogador (pele própria, túnica grega) + mochilas nas costas e abertas no chão + ícones.
import sys, json, base64, io
sys.path.insert(0, '/tmp/claude-0/s/384451243362/scratchpad/olimpo/gen')
from geo import Model
import mochila_pacote as MP

def b64(img):
    buf = io.BytesIO(); img.save(buf, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()

def jogador(nome, tun, cab, pele):
    m = Model('geometry.prev.' + nome, 64)
    OURO = '#d9b13a'; SAN = '#7a5030'
    m.bone('root', [0, 0, 0]); m.bone('waist', [0, 12, 0], 'root')
    b = m.bone('body', [0, 24, 0], 'waist')
    b.add([-4, 12, -2], [8, 12, 4], tun, 'cloth', decor={'all': [(0, 0, 8, 1, OURO), (0, 10, 8, 1, '#a3262a')]})
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], pele, 'pele', decor={'north': [(0, 0, 8, 2, cab), (1, 4, 2, 1, '#ffffff'), (2, 4, 1, 1, '#3a2a1a'), (5, 4, 2, 1, '#ffffff'), (5, 4, 1, 1, '#3a2a1a'), (3, 6, 2, 1, '#8a4a3a')], 'up': [(0, 0, 8, 8, cab)], 'south': [(0, 0, 8, 5, cab)], 'east': [(0, 0, 8, 3, cab)], 'west': [(0, 0, 8, 3, cab)]})
    for n, x, piv in (('rightArm', -8, -5), ('leftArm', 4, 5)):
        a = m.bone(n, [piv, 22, 0], 'body')
        a.add([x, 12, -2], [4, 12, 4], pele, 'pele', decor={'all': [(0, 0, 4, 3, tun)]})
    for n, x, piv in (('rightLeg', -3.9, -1.9), ('leftLeg', -0.1, 1.9)):
        l = m.bone(n, [piv, 12, 0], 'root')
        l.add([x, 0, -2], [4, 12, 4], pele, 'pele', decor={'all': [(0, 9, 4, 3, SAN)]})
    geo, img = m.build()
    return {'geo': geo, 'tex': b64(img)}

D = {}
D['jogador'] = jogador('jogador', '#ece4d0', '#4a2e18', '#c8946a')
D['jogador2'] = jogador('jogador2', '#3f6fb0', '#1a1a1a', '#9a6440')
D['jogador3'] = jogador('jogador3', '#b8352c', '#8a5a2a', '#e8c09a')
for t in MP.TAMANHOS:
    geo, img = MP.modelo_costas(t); D['costas_' + t] = {'geo': geo, 'tex': b64(img)}
    geo, img = MP.modelo_chao(t); D['chao_' + t] = {'geo': geo, 'tex': b64(img)}
    MP.icone(t).resize((256, 256), Image.NEAREST).save(f'/tmp/claude-0/s/384451243362/scratchpad/mochila/icone_{t}.png') if False else None
open(sys.argv[1], 'w').write('window.DATA=' + json.dumps(D) + ';')
from PIL import Image
for t in MP.TAMANHOS:
    MP.icone(t).resize((256, 256), Image.NEAREST).save(f'/tmp/claude-0/s/384451243362/scratchpad/mochila/icone_{t}.png')
print('ok', list(D))
