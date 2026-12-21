# Confere se o martelo do Ciclope entra no chão em algum quadro dos movimentos (cinemática dos ossos, a mesma
# conta da prévia). uso: python3 checa_martelo.py <pasta do RP> [passo]   -> ponto mais baixo de cada movimento
import sys, json, math
import anims_deuses as AD

def _num(e, t):
    if isinstance(e, (int, float)): return e
    s = str(e).lower().replace('query.anim_time', 't').replace('query.life_time', '0')
    s = s.replace('math.sin(', 'S(').replace('math.cos(', 'C(')
    return eval(s, {'t': t, 'S': lambda a: math.sin(math.radians(a)), 'C': lambda a: math.cos(math.radians(a))})

def chaves(obj, t):
    ks = sorted((float(k), v) for k, v in obj.items())
    val = lambda i: [_num(e, t) for e in (lambda v: v if isinstance(v, list) else (v.get('post') or v.get('pre')))(ks[max(0, min(len(ks) - 1, i))][1])]
    if t <= ks[0][0]: return val(0)
    if t >= ks[-1][0]: return val(len(ks) - 1)
    i = 0
    while i < len(ks) - 2 and t > ks[i + 1][0]: i += 1
    f = (t - ks[i][0]) / (ks[i + 1][0] - ks[i][0])
    p1, p2 = val(i), val(i + 1)
    liso = isinstance(ks[i][1], dict) and ks[i][1].get('lerp_mode') == 'catmullrom'
    if not liso: return [a + (b - a) * f for a, b in zip(p1, p2)]
    p0, p3 = val(i - 1), val(i + 2)
    return [0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f * f
                   + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * f ** 3) for j in range(3)]

def avalia(anim, t):
    rot, pos = {}, {}
    for bn, ch in anim.get('bones', {}).items():
        for k, alvo in (('rotation', rot), ('position', pos)):
            c = ch.get(k)
            if c is None: continue
            alvo[bn] = [_num(e, t) for e in c] if isinstance(c, list) else chaves(c, t)
    return rot, pos

def mais_baixo(geo, anim, t, osso_alvo='martelo'):
    rot, pos = avalia(anim, t) if anim else ({}, {})
    return ponto_mais_baixo(geo, rot, pos, osso_alvo)

def ponto_mais_baixo(geo, rot, pos, osso_alvo='martelo', somar_base=True):
    """Altura do ponto mais baixo do osso (com os filhos não) na pose: rot/pos = valores da animação
    (somar_base=False: rot já são os ângulos finais, sem a rotação do modelo)."""
    ossos = {b['name']: b for b in geo['bones']}
    cad, n = [], osso_alvo
    while n: cad.append(ossos[n]); n = ossos[n].get('parent')
    # junta a cadeia (do osso até a raiz) numa conta só: p_mundo = M·p + v
    M, v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 0, 0]
    for b in cad:
        r = [a + d for a, d in zip((b.get('rotation') or [0, 0, 0]) if somar_base else [0, 0, 0], rot.get(b['name'], [0, 0, 0]))]
        R = AD._mat(r); pv = b['pivot']; d = pos.get(b['name'], [0, 0, 0])
        # p' = R·(p - pv) + pv + (-dx, dy, dz)
        M = [[sum(R[i][k] * M[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
        v = [sum(R[i][k] * (v[k] - pv[k]) for k in range(3)) + pv[i] for i in range(3)]
        v = [v[0] - d[0], v[1] + d[1], v[2] + d[2]]
    mundo = lambda p, cad=None: [sum(M[i][k] * p[k] for k in range(3)) + v[i] for i in range(3)]
    m = 1e9
    for c in ossos[osso_alvo].get('cubes', []):
        o, s, inf = c['origin'], c['size'], c.get('inflate', 0)
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    p = [o[0] - inf + dx * (s[0] + 2 * inf), o[1] - inf + dy * (s[1] + 2 * inf), o[2] - inf + dz * (s[2] + 2 * inf)]
                    if c.get('rotation'):
                        M = AD._mat(c['rotation']); pv = c['pivot']; q = [p[i] - pv[i] for i in range(3)]
                        p = [sum(M[i][k] * q[k] for k in range(3)) + pv[i] for i in range(3)]
                    m = min(m, mundo(p, cad)[1])
    return m

def relatorio(rp, passo=0.02, id_='ciclope'):
    geo = json.load(open(f'{rp}/models/entity/olimpo_{id_}.geo.json'))['minecraft:geometry'][0]
    an = json.load(open(f'{rp}/animations/olimpo_{id_}.animation.json'))['animations']
    out = {'parado': (round(mais_baixo(geo, None, 0), 2), 0)}
    for nome, a in an.items():
        curto = nome.split('.')[-1]
        if curto in ('walk', 'idle', 'fisica'): continue
        dur = a.get('animation_length', 1); pior = (1e9, 0); t = 0.0
        while t <= dur + 1e-6:
            y = mais_baixo(geo, a, t)
            if y < pior[0]: pior = (round(y, 2), round(t, 2))
            t += passo
        out[curto] = pior
    return out

if __name__ == '__main__':
    r = relatorio(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.02, sys.argv[3] if len(sys.argv) > 3 else 'ciclope')
    for k, v in r.items(): print(k.ljust(12), v)
