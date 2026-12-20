# Monta os dados da galeria: cada arma num modelo só dela (osso 'arma' no ponto 0).
import sys, json, base64, io
sys.path.insert(0, '/tmp/claude-0/s/384451243362/scratchpad/olimpo/gen')
from geo import Model
import armas3d as A
ITENS = [
    ('espada_bronze', lambda o: A.espada(o, [0, 0, 0], tipo='bronze')),
    ('espada_fogo', lambda o: A.espada(o, [0, 0, 0], tipo='fogo')),
    ('espada_gelo', lambda o: A.espada(o, [0, 0, 0], tipo='gelo')),
    ('espada_raio', lambda o: A.espada(o, [0, 0, 0], tipo='raio')),
    ('espada_veneno', lambda o: A.espada(o, [0, 0, 0], tipo='veneno')),
    ('lanca', lambda o: A.lanca(o, [0, 0, 0])),
    ('labris', lambda o: A.labris(o, [0, 0, 0])),
    ('martelo', lambda o: A.martelo(o, [0, 0, 0])),
    ('foice', lambda o: A.foice(o, [0, 0, 0])),
    ('tridente', lambda o: A.tridente(o, [0, 0, 0])),
    ('bidente', lambda o: A.bidente(o, [0, 0, 0])),
    ('arco', lambda o: A.arco(o, [0, 0, 0], plano='x')),
    ('cajado', lambda o: A.cajado(o, [0, 0, 0])),
    ('tocha', lambda o: A.tocha(o, [0, 0, 0])),
    ('aspis', lambda o: A.aspis(o, [0, 6, 0])),
    ('egide', lambda o: A.egide(o, [0, 4, 0])),
] + [('rel_' + d, (lambda d: lambda o: A.medalhao(o, [0, 4, 0], d))(d)) for d in A.SIMBOLO]
D = {}
for nome, f in ITENS:
    m = Model('geometry.g.' + nome, 64)
    o = m.bone('arma', [0, 0, 0])
    f(o)
    geo, img = m.build()
    buf = io.BytesIO(); img.save(buf, 'PNG')
    D[nome] = {'geo': geo, 'tex': 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode(), 'anims': {}}
open(sys.argv[1], 'w').write('window.DATA=' + json.dumps(D) + ';')
print(len(D), 'armas')
