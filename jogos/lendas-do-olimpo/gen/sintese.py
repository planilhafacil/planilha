# Síntese de sons originais (feitos do zero por código, sem amostras de outros jogos).
# Peças: fonte (pulsos de "garganta", ruído), filtro de formantes (vogais), envelope, distorção e eco.
import numpy as np, wave, subprocess, os

SR = 44100
rng = np.random.default_rng(7)

def t_(d):
    return np.arange(int(d * SR)) / SR

def curva(pontos, n):
    """Curva por pontos [(t0..1, valor), ...] esticada para n amostras."""
    xs = np.array([p[0] for p in pontos]); ys = np.array([p[1] for p in pontos])
    return np.interp(np.linspace(0, 1, n), xs, ys)

def suave(x, k):
    if k <= 1: return x
    w = np.hanning(k); w /= w.sum()
    return np.convolve(x, w, mode='same')

def garganta(f, aspereza=0.0, sub=0.0, jitter=0.01, seed=1):
    """Trem de pulsos tipo dente-de-serra com a frequência f (array por amostra)."""
    r = np.random.default_rng(seed)
    n = len(f)
    jit = suave(r.normal(0, 1, n), 400) * jitter * 40
    fase = np.cumsum(2 * np.pi * f * (1 + jit) / SR)
    s = 2 * ((fase / (2 * np.pi)) % 1.0) - 1
    if sub:
        s += sub * np.sign(np.sin(fase / 2))
    if aspereza:
        # rasgado: modulação rápida e irregular da amplitude (o "rrr" do rosnado)
        am = suave(r.normal(0, 1, n), 120)
        am = am / (np.abs(am).max() + 1e-9)
        s *= 1 + aspereza * am
    return s

def ruido(n, seed=2):
    return np.random.default_rng(seed).normal(0, 1, n)

VOGAIS = {  # formantes (Hz, largura) aproximados
    'a': [(750, 120), (1150, 150), (2600, 250)],
    'o': [(500, 110), (850, 130), (2500, 250)],
    'u': [(330, 90), (700, 120), (2400, 250)],
    'e': [(480, 100), (1900, 160), (2700, 250)],
    'i': [(300, 80), (2300, 180), (3100, 260)],
    'rr': [(220, 120), (600, 200), (1700, 400)],
}

def formantes(x, vogal_ini, vogal_fim=None, escala=1.0, brilho=0.03, nfft=2048, hop=512, corte=4500):
    """Filtra x passando pelas formantes de uma vogal (que pode mudar de uma para outra)."""
    vogal_fim = vogal_fim or vogal_ini
    a = np.array(VOGAIS[vogal_ini], float); b = np.array(VOGAIS[vogal_fim], float)
    win = np.hanning(nfft)
    pad = np.concatenate([np.zeros(nfft), x, np.zeros(nfft)])
    out = np.zeros_like(pad); norm = np.zeros_like(pad)
    freqs = np.fft.rfftfreq(nfft, 1 / SR)
    nfr = (len(pad) - nfft) // hop + 1
    for i in range(nfr):
        k = i / max(1, nfr - 1)
        fm = a * (1 - k) + b * k
        H = np.full_like(freqs, brilho)
        for j, (fc, bw) in enumerate(fm):
            fc *= escala
            H += np.exp(-0.5 * ((freqs - fc) / bw) ** 2) * (1.0, 0.7, 0.35)[j]
        H *= 1 / (1 + (freqs / corte) ** 3)
        seg = pad[i * hop:i * hop + nfft] * win
        y = np.fft.irfft(np.fft.rfft(seg) * H, nfft) * win
        out[i * hop:i * hop + nfft] += y; norm[i * hop:i * hop + nfft] += win ** 2
    out /= np.maximum(norm, 1e-6)
    return out[nfft:nfft + len(x)]

def passa(x, lo=None, hi=None):
    """Passa-faixa simples pelo espectro."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = np.ones_like(f)
    if lo: H *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: H *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * H, len(x))

def env(n, ataque=0.02, queda=0.3, forma=None):
    e = np.ones(n)
    a = min(n, max(1, int(ataque * SR))); q = min(n, max(1, int(queda * SR)))
    e[:a] = np.linspace(0, 1, a)
    e[-q:] *= np.linspace(1, 0, q) ** 1.5
    if forma is not None: e *= curva(forma, n)
    return e

def distorce(x, g=2.0):
    return np.tanh(g * x) / np.tanh(g)

def eco(x, sala=0.25, tempo=0.9, seed=3):
    """Reverberação: convolução com ruído que decai."""
    n = int(tempo * SR)
    ir = np.random.default_rng(seed).normal(0, 1, n) * np.exp(-np.linspace(0, 7, n))
    ir[0] = 0
    ir = passa(ir, hi=5000)
    m = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)
    y = y / (np.abs(y).max() + 1e-9) * np.abs(x).max()
    return np.concatenate([x, np.zeros(n)]) * (1 - sala) + y * sala

def junta(*partes):
    n = max(len(p[1]) + int(p[0] * SR) for p in partes)
    out = np.zeros(n)
    for ini, s in partes:
        i = int(ini * SR); out[i:i + len(s)] += s
    return out

def normaliza(x, pico=0.89):
    x = x - np.mean(x)
    return x / (np.abs(x).max() + 1e-9) * pico

def salva(x, caminho, ogg=True):
    """Grava .wav (prévia) e, se pedido, .ogg (para o jogo)."""
    x = normaliza(x)
    # desvanece as pontas para não estalar
    f = int(0.005 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    wav = caminho if caminho.endswith('.wav') else caminho + '.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())
    if ogg:
        o = wav[:-4] + '.ogg'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libvorbis', '-q:a', '4', o], check=True)
        return o
    return wav

# ---------------------------------------------------------------- peças prontas para montar os sons dos monstros
def varredura(x, f_ini, f_fim, largura=0.5, nfft=1024, hop=256):
    """Filtro que anda de f_ini até f_fim (Hz); largura em oitavas. Bom para 'vuuush' e sopros."""
    win = np.hanning(nfft)
    pad = np.concatenate([np.zeros(nfft), x, np.zeros(nfft)])
    out = np.zeros_like(pad); norm = np.zeros_like(pad)
    freqs = np.maximum(np.fft.rfftfreq(nfft, 1 / SR), 1)
    nfr = (len(pad) - nfft) // hop + 1
    for i in range(nfr):
        k = i / max(1, nfr - 1)
        fc = f_ini * (f_fim / f_ini) ** k
        H = np.exp(-0.5 * (np.log2(freqs / fc) / largura) ** 2)
        seg = pad[i * hop:i * hop + nfft] * win
        out[i * hop:i * hop + nfft] += np.fft.irfft(np.fft.rfft(seg) * H, nfft) * win
        norm[i * hop:i * hop + nfft] += win ** 2
    return (out / np.maximum(norm, 1e-6))[nfft:nfft + len(x)]

def voz(dur, f0s, vogais, aspereza=0.4, sub=0.0, jitter=0.02, escala=1.0, sopro=0.12, vibrato=(0, 0), seed=1, ataque=0.03, queda=0.25, corte=4500):
    """Uma 'fala' de criatura: f0s = pontos (t, Hz); vogais = (inicial, final)."""
    n = int(dur * SR)
    f = curva(f0s, n)
    if vibrato[0]:
        f = f * (1 + vibrato[1] * np.sin(2 * np.pi * vibrato[0] * t_(dur)[:n]))
    s = garganta(f, aspereza=aspereza, sub=sub, jitter=jitter, seed=seed)
    s = s + sopro * ruido(n, seed + 50)
    s = formantes(s, vogais[0], vogais[1], escala=escala, corte=corte)
    return s / (np.abs(s).max() + 1e-9) * env(n, ataque, queda)

def metal(dur, f0, parciais=(1, 2.76, 5.40, 8.93), queda=9, seed=1):
    t = t_(dur)
    r = np.random.default_rng(seed)
    s = sum(np.sin(2 * np.pi * f0 * p * t + r.uniform(0, 6)) * np.exp(-queda * p ** 0.5 * t) / p ** 0.6 for p in parciais)
    return s * np.exp(-0.5 * t)

def baque(dur=0.35, f0=70, peso=1.0, seed=1):
    """Pancada surda no chão (passo pesado, queda)."""
    n = int(dur * SR); t = t_(dur)[:n]
    corpo = np.sin(2 * np.pi * (f0 * (1 + 0.6 * np.exp(-t * 30))) * t) * np.exp(-t * 14 / peso)
    chao = passa(ruido(n, seed), 60, 900) * np.exp(-t * 30)
    return corpo + 0.5 * chao

def passo_leve(seed=1, brilho=2500):
    n = int(0.12 * SR); t = t_(0.12)[:n]
    return passa(ruido(n, seed), 150, brilho) * np.exp(-t * 45)

def casco(seed=1):
    """Batida de casco (cavalo, touro): dois toques secos."""
    def toque(s):
        n = int(0.09 * SR); t = t_(0.09)[:n]
        return (passa(ruido(n, s), 500, 3000) + 0.8 * np.sin(2 * np.pi * 950 * t)) * np.exp(-t * 60)
    return junta((0, toque(seed)), (0.07, 0.7 * toque(seed + 1)))

def tique(seed=1, f=3800):
    n = int(0.03 * SR); t = t_(0.03)[:n]
    return (np.sin(2 * np.pi * f * t) + 0.5 * passa(ruido(n, seed), 2000, 9000)) * np.exp(-t * 220)

def chiado(dur, seed=1, lo=2500, hi=9000, forma=((0, 0), (0.1, 1), (0.7, 0.7), (1, 0))):
    """Sibilo de cobra / vapor."""
    n = int(dur * SR)
    return passa(ruido(n, seed), lo, hi) * curva(list(forma), n)

def sopro(dur, f_ini, f_fim, seed=1, largura=0.6):
    """'Vuuush' de golpe ou de vento."""
    n = int(dur * SR)
    return varredura(ruido(n, seed), f_ini, f_fim, largura) * curva([(0, 0), (0.35, 1), (1, 0)], n)

def asa(seed=1, dur=0.14):
    n = int(dur * SR)
    return passa(ruido(n, seed), 100, 900) * env(n, 0.03, dur * 0.6)

def bolhas(dur, qtd=8, seed=1):
    r = np.random.default_rng(seed)
    partes = []
    for i in range(qtd):
        d = r.uniform(0.03, 0.07); n = int(d * SR); t = t_(d)[:n]
        f = r.uniform(350, 900) * (1 + 1.5 * t / d)
        partes.append((r.uniform(0, max(0.01, dur - d)), np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * r.uniform(0.4, 1)))
    return junta(*partes)

def faiscas(dur, qtd=25, seed=1):
    r = np.random.default_rng(seed)
    return junta(*[(r.uniform(0, dur), r.uniform(0.3, 1) * tique(seed + i, r.uniform(2500, 7000))) for i in range(qtd)])

def sinos(notas, passo=0.09, dur=0.9, seed=1):
    """Brilho mágico: notas (Hz) tocadas uma depois da outra."""
    partes = []
    for i, f in enumerate(notas):
        t = t_(dur)
        s = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.01 * t) + 0.15 * np.sin(2 * np.pi * f * 3.02 * t)) * np.exp(-t * 5)
        partes.append((i * passo, s))
    return junta(*partes)

def zumbido(dur, f0, seed=1):
    """Ronco grave e contínuo (fantasma, magia escura)."""
    t = t_(dur); n = len(t)
    s = sum(np.sin(2 * np.pi * f0 * k * t * (1 + 0.003 * k * np.sin(2 * np.pi * 0.7 * t))) / k for k in (1, 2, 3, 5))
    return s * curva([(0, 0), (0.25, 1), (0.75, 1), (1, 0)], n) * (1 + 0.3 * suave(ruido(n, seed), 2000) * 20)

def estica(x, fator):
    """Muda a altura (e a duração) de um som, como tocar mais rápido ou devagar."""
    n = int(len(x) / fator)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
