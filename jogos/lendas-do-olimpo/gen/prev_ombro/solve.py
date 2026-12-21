import sys, math
sys.path.insert(0, __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..'))
import anims_deuses as AD
mul = lambda p, q: [[sum(p[i][k] * q[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
app = lambda M, v: [sum(M[i][k] * v[k] for k in range(3)) for i in range(3)]
OMBRO = [-12, 48, 0]; COT = [-13.5, 36, 0]; MAO = [-13.5, 22.5, 0]
def pose(u, f):
    Au = AD._mat(u); Af = AD._mat(f); A = mul(Au, Af)
    cot = [OMBRO[i] + x for i, x in enumerate(app(Au, [COT[k] - OMBRO[k] for k in range(3)]))]
    mao = [cot[i] + x for i, x in enumerate(app(A, [MAO[k] - COT[k] for k in range(3)]))]
    return A, cot, mao
def resolve(u, f, alvo):
    A, cot, mao = pose(u, f)
    v = [alvo[i] - mao[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in v)); v = [x / L for x in v]
    best = None
    for r10 in range(-900, 0, 5):
        for l10 in range(-600, 601, 5):
            T = AD._mat((r10 / 10, 0, l10 / 10)); d = [T[i][1] for i in range(3)]
            e = sum((d[i] - v[i]) ** 2 for i in range(3))
            if best is None or e < best[0]: best = (e, r10 / 10, l10 / 10)
    return A, cot, mao, L, best[1], best[2]
if __name__ == '__main__':
    for u in [(-10, 0, 8), (-20, 0, 8), (-20, 0, 15)]:
        for f in [(-70, 0, 0), (-85, 0, 0), (-85, 0, -15)]:
            A, cot, mao, L, r, l = resolve(u, f, [-16.5, 56, 4])
            # onde o cabo passa na altura do ombro
            T = AD._mat((r, 0, l)); d = [T[i][1] for i in range(3)]
            t = (48 - mao[1]) / d[1]; p = [mao[i] + d[i] * t for i in range(3)]
            print(u, f, 'cot', [round(x, 1) for x in cot], 'mao', [round(x, 1) for x in mao], 'L', round(L, 1), 'cima', round((L - 5.2) / 2, 1), 'rede', r, 'lado', l, 'no ombro', [round(x, 1) for x in p])
