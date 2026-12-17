# Peças de som "realistas" para o combate, feitas do zero por código (sem gravações de ninguém).
# Ideia: um impacto ou atrito de verdade é uma "pancadinha" (ou um arrasto) que faz o objeto vibrar
# nas frequências dele (os "modos"): lâmina de aço, escudo de madeira, bronze, terra, pano.
import numpy as np
from sintese import SR, t_, ruido, passa, curva, suave, junta, varredura


def _rng(seed):
    return np.random.default_rng(seed)


def conv(x, ir):
    m = len(x) + len(ir)
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)


def ressoa(x, modos, dur=None):
    """Faz x vibrar um objeto: modos = [(freq Hz, tempo de queda s, volume)]."""
    dur = dur or min(3.0, max(m[1] for m in modos) * 5)
    t = t_(dur)
    ir = np.zeros(len(t))
    for f, tau, a in modos:
        if f < SR / 2 - 500:
            ir += a * np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    return conv(x, ir)


def pulso(dur=0.003, seed=1, lo=150, hi=12000):
    """A pancadinha que excita o objeto (quanto mais curta, mais brilhante)."""
    n = max(8, int(dur * 4 * SR)); t = np.arange(n) / SR
    return passa(ruido(n, seed), lo, hi) * np.exp(-t / dur)


def atrito(dur, seed=1, densidade=2500, forma=((0, 0), (0.2, 1), (0.8, 1), (1, 0)), lo=300, hi=9000):
    """Arrasto (aço no aço, pé na terra): micro-trancos aleatórios + chiado."""
    r = _rng(seed); n = int(dur * SR)
    dens = curva(list(forma), n)
    trancos = r.normal(0, 1, n) * (r.random(n) < densidade * dens / SR) * 3
    x = trancos + 0.35 * ruido(n, seed + 1)
    return passa(x, lo, hi) * dens


# ---------------------------------------------------------------- objetos
def modos_lamina(f0=420, seed=1, queda=1.0, brilho=1.0, n_alto=36):
    """Lâmina de aço: série de barra livre (com pares levemente desafinados que 'batem') + modos agudos densos."""
    r = _rng(seed); ms = []
    for p in (1, 2.757, 5.404, 8.933, 13.344, 18.64, 24.81):
        f = f0 * p
        tau = queda * 0.75 / p ** 0.45
        ms.append((f, tau, 0.7 / p ** 0.25))
        ms.append((f * (1.0018 + r.uniform(0, 0.002)), tau * 0.85, 0.45 / p ** 0.25))
    for _ in range(n_alto):
        ms.append((r.uniform(2400, 12500), queda * r.uniform(0.06, 0.32), r.uniform(0.15, 0.5) * brilho))
    return ms


def modos_bronze(f0=310, seed=1, queda=1.0, n=14):
    """Peça de bronze (borda/umbigo do escudo, elmo): modos de casca, mais graves e espaçados."""
    r = _rng(seed); ms = []
    for k in range(n):
        f = f0 * (1 + k * 0.92 + r.uniform(-0.12, 0.12)) ** 1.35
        tau = queda * r.uniform(0.18, 0.5) / (1 + k * 0.15)
        a = r.uniform(0.4, 1) / (1 + k * 0.25)
        ms.append((f, tau, a))
        ms.append((f + r.uniform(2.5, 6), tau, a * 0.7))  # o "uóóm" de metal amassado
    return ms


def modos_madeira(f0=150, seed=1, queda=1.0, n=10):
    """Tábua/escudo de madeira: modos graves que morrem rápido ("tóc" surdo)."""
    r = _rng(seed); ms = []
    for k in range(n):
        f = f0 * (1 + k * 1.3 + r.uniform(-0.2, 0.2)) ** 1.25
        ms.append((f, queda * r.uniform(0.018, 0.06), r.uniform(0.5, 1) / (1 + k * 0.3)))
    return ms


# ---------------------------------------------------------------- sons prontos
def choque_espadas(seed=1, forca=1.0):
    """Lâmina contra lâmina: estalo + duas lâminas vibrando + arrasto curto entre elas."""
    a = ressoa(pulso(0.0018, seed), modos_lamina(410 + 30 * (seed % 3), seed, queda=0.9), 1.6)
    b = ressoa(pulso(0.0022, seed + 1), modos_lamina(530 + 25 * (seed % 2), seed + 7, queda=0.7), 1.4)
    arrasto = ressoa(atrito(0.09, seed + 2, 5000, ((0, 1), (1, 0)), 1500, 11000), modos_lamina(470, seed + 3, queda=0.25), 0.6)
    estalo = pulso(0.0012, seed + 4, 800, 15000)
    s = junta((0, a / np.abs(a).max()), (0.002, 0.8 * b / np.abs(b).max()), (0.006, 0.35 * arrasto / np.abs(arrasto).max()),
              (0, 0.9 * estalo / np.abs(estalo).max()))
    return s * forca


def espada_puxada(seed=1, dur=0.42):
    """Espada saindo da bainha: o arrasto fica mais rápido e agudo, e no fim a lâmina solta e vibra."""
    n = int(dur * SR)
    fr = atrito(dur, seed, 3500, ((0, 0.1), (0.15, 0.6), (0.85, 1), (1, 0.9)), 900, 12000)
    fr = varredura(fr, 1800, 6500, largura=1.1) + 0.4 * fr
    corpo = ressoa(fr, modos_lamina(450, seed + 1, queda=0.35, brilho=1.3), 0.8)
    corpo = corpo[:n + int(0.1 * SR)]
    corpo = corpo / np.abs(corpo).max() * np.concatenate([curva([(0, 0.15), (0.5, 0.55), (1, 1)], n), np.ones(len(corpo) - n)])
    solta = ressoa(pulso(0.0015, seed + 2, 1500), modos_lamina(450, seed + 1, queda=0.8), 1.4)
    return junta((0, corpo), (dur - 0.01, 0.75 * solta / np.abs(solta).max()))


def baque_corpo(seed=1, f0=95, peso=1.0):
    """Pancada num corpo (com couro/pano por cima): tum grave + tapa."""
    d = 0.35 * peso; t = t_(d); n = len(t)
    tum = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.8 * np.exp(-t * 40))) / SR) * np.exp(-t / (0.06 * peso))
    tum = np.tanh(3 * tum) / np.tanh(3)  # harmônicos: o "tum" aparece até no alto-falante do celular
    tapa = passa(ruido(n, seed), 250, 3500) * np.exp(-t / 0.012)
    return 0.7 * tum + tapa


def graos(dur, qtd, seed=1, lo=900, hi=5500, inicio=0.0, pico=0.25, grandes=0.15):
    """Terra e pedrinhas caindo de volta no chão."""
    r = _rng(seed); partes = []
    for i in range(qtd):
        tt = inicio + min(dur - 0.02, r.gamma(2.0, pico / 2))
        grande = r.random() < grandes
        d = r.uniform(0.008, 0.02) if grande else r.uniform(0.003, 0.009)
        f = r.uniform(250, 900) if grande else r.uniform(lo, hi)
        g = ressoa(pulso(d / 3, seed + 31 * i, 100, 9000), [(f, d, 1), (f * r.uniform(1.6, 2.4), d * 0.7, 0.5)], d * 4)
        vol = r.uniform(0.3, 1) * (1.6 if grande else 1) * np.exp(-tt / (dur * 0.6))
        partes.append((tt, vol * g / (np.abs(g).max() + 1e-9)))
    return junta(*partes)


def impacto_chao(seed=1, peso=1.0):
    """Pancada pesada na terra: tum fundo + esmagado + terra e pedras caindo + ronco."""
    d = 1.0; t = t_(d); n = len(t)
    f = 105 * peso ** -0.3 * (0.35 + 0.65 * np.exp(-t * 9))
    tum = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.16 * peso))
    tum = tum + 0.6 * np.tanh(4 * tum)
    esmaga = passa(ruido(n, seed) * (1 + 3 * (_rng(seed + 1).random(n) < 0.02)), 70, 2600) * np.exp(-t / 0.05)
    ronco = passa(ruido(n, seed + 2), 25, 220) * np.exp(-t / 0.3) * curva([(0, 0), (0.03, 1), (1, 1)], n)
    terra = graos(0.95, 70, seed + 3, inicio=0.04, pico=0.28)
    na = int(0.08 * SR)
    ar = passa(ruido(na, seed + 4), 40, 600) * np.exp(-np.arange(na) / SR / 0.02)
    tum, esmaga, ronco, terra = (v / np.abs(v).max() for v in (tum, esmaga, ronco, terra))
    return junta((0, 1.0 * tum), (0, 0.7 * esmaga), (0, 0.4 * ronco), (0, 0.45 * terra), (0, 0.5 * ar / np.abs(ar).max()))


def vulto(dur, f_ini, f_meio, f_fim, seed=1, pico=0.6, tremor=0.0, apito=0.0):
    """Algo passando rápido pelo ar (braço, arma, pano): o filtro sobe e desce com a velocidade."""
    n = int(dur * SR); r = _rng(seed)
    x = ruido(n, seed)
    k = int(pico * 1000)
    a = varredura(x, f_ini, f_meio, largura=0.7)
    b = varredura(x, f_meio, f_fim, largura=0.7)
    mix = curva([(0, 0), (pico, 0), (min(1, pico + 0.08), 1), (1, 1)], n)
    s = a * (1 - mix) + b * mix
    vol = curva([(0, 0), (pico * 0.7, 0.45), (pico, 1), (min(1, pico + 0.25), 0.35), (1, 0)], n) ** 1.4
    if tremor:  # pano tremulando
        tr = suave(np.abs(r.normal(0, 1, n)), int(SR / 28))
        s = s * (1 + tremor * (tr / tr.max() - 0.5) * 2)
    if apito:   # o assobio fraco de uma lâmina cortando o ar
        ff = curva([(0, f_ini * 1.3), (pico, f_meio * 1.3), (1, f_fim * 1.3)], n)
        s = s / np.abs(s).max() + apito * np.sin(2 * np.pi * np.cumsum(ff) / SR) * vol
    return s / np.abs(s).max() * vol


def pisada(seed=1, peso=1.0, arrasta=0.08):
    """Pé batendo e raspando na terra."""
    t = t_(0.12); n = len(t)
    tum = np.tanh(3 * np.sin(2 * np.pi * 105 * t) * np.exp(-t / (0.022 * peso)))
    raspa = atrito(arrasta, seed, 1800, ((0, 1), (0.3, 0.8), (1, 0)), 350, 5000)
    pedr = graos(0.15, 6, seed + 1, lo=1500, hi=5000, pico=0.05)
    tum, raspa, pedr = (v / np.abs(v).max() for v in (tum, raspa, pedr))
    return junta((0, 0.45 * peso * tum), (0.005, 0.75 * raspa), (0.01, 0.3 * pedr))


def chocalho_metal(dur, qtd, seed=1, f_lo=1800, f_hi=6000):
    """Placas de armadura/fivelas batendo umas nas outras."""
    r = _rng(seed); partes = []
    for i in range(qtd):
        f = r.uniform(f_lo, f_hi)
        tic = ressoa(pulso(0.0008, seed + i, 1000), [(f, 0.03, 1), (f * 2.31, 0.02, 0.6), (f * 3.7, 0.012, 0.3)], 0.12)
        partes.append((r.uniform(0, dur), r.uniform(0.3, 1) * tic / np.abs(tic).max()))
    return junta(*partes)


def rangido_couro(dur, seed=1, f=(25, 70, 35)):
    """Couro esticando (alça do escudo): trancos que aceleram e desaceleram, ressoando no couro."""
    r = _rng(seed); n = int(dur * SR)
    taxa = curva([(0, f[0]), (0.5, f[1]), (1, f[2])], n) * (1 + 0.25 * suave(r.normal(0, 1, n), 400) * 10)
    fase = np.cumsum(taxa / SR)
    trem = np.diff(np.floor(fase), prepend=0) * r.uniform(0.5, 1, n)
    s = ressoa(trem, [(1100, 0.006, 1), (2300, 0.004, 0.7), (3400, 0.003, 0.4), (650, 0.008, 0.5)], 0.05)[:n]
    return s * curva([(0, 0), (0.1, 1), (0.85, 1), (1, 0)], n)


def estalos_madeira(dur, qtd, seed=1, pico=0.08):
    """Lascas de madeira estalando enquanto racha."""
    r = _rng(seed); partes = []
    for i in range(qtd):
        tt = min(dur - 0.01, r.gamma(1.5, pico / 1.5))
        f = r.uniform(700, 4500)
        g = ressoa(pulso(0.0006, seed + 17 * i, 300), [(f, 0.006, 1), (f * 1.7, 0.004, 0.5)], 0.03)
        partes.append((tt, r.uniform(0.2, 1) * np.exp(-tt / dur) * g / np.abs(g).max()))
    return junta(*partes)


def comprime(x, g=2.5):
    """Deixa o 'corpo' do som mais presente sem estourar (como numa gravação de efeitos)."""
    x = x / (np.abs(x).max() + 1e-9)
    return np.tanh(g * x) / np.tanh(g)


def espaco(x, sala=0.12, seed=1):
    """Um pouco de reflexo do lugar (chão, paredes perto) para não soar 'seco' demais."""
    n = int(0.25 * SR); r = _rng(seed)
    ir = np.zeros(n)
    for _ in range(14):
        i = int(r.uniform(0.006, 0.12) * SR); ir[i] += r.uniform(-1, 1) * np.exp(-i / SR / 0.05)
    ir = passa(ir + 0.15 * r.normal(0, 1, n) * np.exp(-np.arange(n) / SR / 0.06), 100, 5000)
    y = conv(x, ir)
    y = y / (np.abs(y).max() + 1e-9) * np.abs(x).max()
    return np.concatenate([x, np.zeros(len(y) - len(x))]) * (1 - sala) + y * sala


def apara(x, limiar_db=-50, cauda=0.03):
    """Acabamento: corta o silêncio do fim, tira o que fica abaixo do audível (< 40 Hz) e baixa um pouco
    o grave fundo (< 120 Hz), que o alto-falante do celular não toca e só "rouba" volume do resto."""
    def corta(y):
        a = np.abs(y); lim = a.max() * 10 ** (limiar_db / 20)
        idx = np.nonzero(a > lim)[0]
        return y[:min(len(y), (idx[-1] if len(idx) else len(y) - 1) + int(cauda * SR))].copy()
    y = corta(x)
    y = np.concatenate([y, np.zeros(int(0.05 * SR))])
    y = passa(y, lo=40)
    y = y - 0.45 * passa(y, hi=120)
    y = corta(y)
    f = min(len(y), int(cauda * SR)); y[-f:] *= np.linspace(1, 0, f) ** 2
    return y
