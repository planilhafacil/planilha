# Amostras de som para o usuário aprovar o estilo (Parte 2).
import sys, numpy as np
from sintese import *

OUT = sys.argv[1]

def rosnado(dur, f0, seed, vog=('rr', 'o')):
    n = int(dur * SR)
    f = curva([(0, f0 * 0.9), (0.3, f0 * 1.1), (0.8, f0), (1, f0 * 0.8)], n)
    s = garganta(f, aspereza=1.4, sub=0.6, jitter=0.03, seed=seed)
    s += 0.12 * ruido(n, seed + 10) * suave(np.abs(ruido(n, seed + 20)), 200)
    s = formantes(s, vog[0], vog[1], escala=0.75)
    return distorce(s / np.abs(s).max(), 2.2) * env(n, 0.12, 0.35)

def latido(dur, f0, seed):
    n = int(dur * SR)
    f = curva([(0, f0 * 1.3), (0.25, f0 * 1.15), (1, f0 * 0.7)], n)
    s = garganta(f, aspereza=0.9, sub=0.3, jitter=0.02, seed=seed)
    s += 0.15 * ruido(n, seed + 3)
    s = formantes(s, 'a', 'o', escala=0.85)
    return distorce(s / np.abs(s).max(), 3) * env(n, 0.01, 0.2)

def metal(dur, f0, parciais=(1, 2.76, 5.40, 8.93), queda=9, seed=1):
    t = t_(dur)
    r = np.random.default_rng(seed)
    s = sum(np.sin(2 * np.pi * f0 * p * t + r.uniform(0, 6)) * np.exp(-queda * p ** 0.5 * t) / p ** 0.6 for p in parciais)
    return s * np.exp(-0.5 * t)

# 1) Cérbero: três cabeças rosnando e depois latindo juntas
c = junta((0.0, rosnado(1.6, 72, 1)), (0.12, 0.8 * rosnado(1.5, 96, 2, ('rr', 'a'))), (0.28, 0.7 * rosnado(1.3, 124, 3, ('u', 'o'))),
          (1.75, latido(0.42, 150, 4)), (1.78, 0.8 * latido(0.40, 118, 5)), (1.82, 0.7 * latido(0.38, 190, 6)))
print(salva(eco(c, 0.22, 0.8), f'{OUT}/1-Cerbero-rosnado-e-latido.wav', ogg=False))

# 2) Hades: risada grave ecoando no Submundo
partes = []
for i, f0 in enumerate([98, 92, 84, 74, 66]):
    d = 0.24 if i < 4 else 0.5
    n = int(d * SR)
    s = garganta(curva([(0, f0 * 1.08), (1, f0 * 0.92)], n), aspereza=0.35, sub=0.25, jitter=0.015, seed=10 + i)
    h = ruido(n, 30 + i) * curva([(0, 1), (0.18, 0.15), (1, 0.05)], n)
    s = formantes(s + 0.25 * h, 'a', 'o' if i == 4 else 'a', escala=0.8)
    partes.append((i * 0.31, s * env(n, 0.015, 0.12 if i < 4 else 0.35)))
print(salva(eco(junta(*partes), 0.42, 1.8), f'{OUT}/2-Hades-risada.wav', ogg=False))

# 3) Harpia: grito agudo e batida de asas
n = int(0.95 * SR); t = t_(0.95)
f = curva([(0, 900), (0.15, 1500), (0.5, 1350), (1, 800)], n) * (1 + 0.05 * np.sin(2 * np.pi * 17 * t))
s = garganta(f, aspereza=0.5, jitter=0.02, seed=40) + 0.12 * passa(ruido(n, 41), 2000, 7000)
s = formantes(s, 'e', 'i', escala=1.35, brilho=0.06, corte=9000) * env(n, 0.03, 0.4)
asa = lambda seed: passa(ruido(int(0.12 * SR), seed), 120, 900) * env(int(0.12 * SR), 0.03, 0.08)
print(salva(eco(junta((0, s), (1.05, asa(50)), (1.32, asa(51)), (1.58, 0.8 * asa(52))), 0.12, 0.5),
            f'{OUT}/3-Harpia-grito-e-asas.wav', ogg=False))

# 4) Autômato de bronze: engrenagens, vapor e pancada de metal
clic = [(0.045 * i, 0.5 * metal(0.05, 2300 + 40 * (i % 3), queda=60, seed=i)) for i in range(14)]
n = int(0.8 * SR)
vapor = passa(ruido(n, 60), 2500, 9000) * curva([(0, 0), (0.1, 1), (0.6, 0.6), (1, 0)], n)
pancada = junta((0, metal(1.2, 210, (1, 2.32, 4.25, 6.63, 9.4), queda=4, seed=7)), (0, 0.6 * passa(ruido(int(0.04 * SR), 61), 200, 3000)))
print(salva(eco(junta(*clic, (0.7, 0.7 * vapor), (1.45, pancada)), 0.18, 0.7), f'{OUT}/4-Automato-engrenagem-vapor.wav', ogg=False))

# 5) Hoplita amaldiçoado: gemido rouco com a armadura batendo
n = int(1.15 * SR)
s = garganta(curva([(0, 118), (0.3, 104), (1, 82)], n), aspereza=0.8, sub=0.2, jitter=0.03, seed=70)
s = formantes(s + 0.12 * ruido(n, 71), 'o', 'u', escala=0.9) * env(n, 0.1, 0.4)
print(salva(eco(junta((0, s), (0.95, 0.45 * metal(0.5, 1750, seed=3)), (1.12, 0.35 * metal(0.4, 2050, seed=4))), 0.2, 0.7),
            f'{OUT}/5-Hoplita-gemido-armadura.wav', ogg=False))
