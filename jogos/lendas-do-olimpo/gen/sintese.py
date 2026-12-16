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
    a = max(1, int(ataque * SR)); q = max(1, int(queda * SR))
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
