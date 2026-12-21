# Sons próprios dos monstros de "Lendas do Olimpo", feitos do zero por código (gen/sintese.py).
# Uso: python3 sons.py <pasta de saída>   -> <pasta>/<monstro>/<evento><n>.ogg + manifesto.json
import sys, os, json
from sintese import *

SONS = {}   # (monstro, evento) -> [arrays]

def reg(mob, ev, *vs):
    SONS[(mob, ev)] = [v for v in vs if v is not None]

def rosnado(dur, f0, seed, vog=('rr', 'o'), asp=1.4, escala=0.75):
    n = int(dur * SR)
    f = curva([(0, f0 * 0.9), (0.3, f0 * 1.1), (0.8, f0), (1, f0 * 0.8)], n)
    s = garganta(f, aspereza=asp, sub=0.6, jitter=0.03, seed=seed)
    s += 0.12 * ruido(n, seed + 10) * suave(np.abs(ruido(n, seed + 20)), 200)
    s = formantes(s, vog[0], vog[1], escala=escala)
    return distorce(s / np.abs(s).max(), 2.2) * env(n, 0.12, 0.35)

def silabas(f0s, vog, dur_sil=0.2, gap=0.07, seed=1, escala=1.0, asp=0.3, sopro_=0.25):
    """Risada ou fala picada: uma sílaba para cada f0."""
    partes, t = [], 0.0
    for i, f0 in enumerate(f0s):
        d = dur_sil if i < len(f0s) - 1 else dur_sil * 1.8
        n = int(d * SR)
        s = garganta(curva([(0, f0 * 1.06), (1, f0 * 0.94)], n), aspereza=asp, jitter=0.015, seed=seed + i)
        h = ruido(n, seed + 30 + i) * curva([(0, 1), (0.2, 0.15), (1, 0.05)], n)
        s = formantes(s + sopro_ * h, vog, vog, escala=escala)
        partes.append((t, s / (np.abs(s).max() + 1e-9) * env(n, 0.012, d * 0.5)))
        t += d + gap
    return junta(*partes)

def bufada(dur=0.35, seed=1, escala=0.6):
    """Bufo pelo nariz (cavalo, touro)."""
    n = int(dur * SR)
    s = formantes(ruido(n, seed), 'u', 'u', escala=escala, brilho=0.08, corte=3000)
    return s * curva([(0, 0), (0.08, 1), (0.4, 0.5), (1, 0)], n)

def splash(dur=0.5, seed=1):
    n = int(dur * SR); t = t_(dur)[:n]
    return junta((0, passa(ruido(n, seed), 300, 6000) * np.exp(-t * 8)), (0, 0.5 * bolhas(dur, 10, seed)))

def motor_parando(dur, seed=1):
    n = int(dur * SR); t = t_(dur)[:n]
    f = curva([(0, 420), (0.5, 180), (1, 35)], n)
    fase = np.cumsum(2 * np.pi * f / SR)
    s = np.sign(np.sin(fase)) * 0.5 + np.sin(2 * fase) * 0.5
    return passa(s, 40, 3000) * curva([(0, 1), (0.8, 0.6), (1, 0)], n)

# ------------------------------------------------------------------ Hoplita amaldiçoado
def hoplita():
    m = 'hoplita'
    reg(m, 'ambient', *[eco(junta((0, voz(1.1, [(0, 112 + 6 * s), (0.4, 100), (1, 80)], ('o', 'u'), 0.8, 0.2, 0.03, 0.9, seed=s, ataque=0.1, queda=0.4)),
                                  (0.85, 0.3 * metal(0.4, 1650 + 110 * s, seed=s))), 0.2, 0.6) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.35, [(0, 150 + 10 * s), (1, 105)], ('a', 'o'), 0.6, seed=10 + s, queda=0.2)),
                           (0.02, 0.4 * metal(0.3, 1400 + 200 * s, seed=s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.3, [(0, 130), (0.3, 110), (1, 55)], ('a', 'u'), 0.9, 0.3, seed=20, queda=0.6)),
                              (0.95, 0.5 * metal(0.5, 900, seed=4)), (1.08, 0.4 * metal(0.5, 1300, seed=5)), (1.2, 0.5 * metal(0.6, 700, seed=6)),
                              (1.15, 0.6 * baque(0.3, 80))), 0.2, 0.7))
    reg(m, 'step', *[junta((0, passo_leve(30 + s)), (0.01, 0.25 * metal(0.2, 2200 + 150 * s, queda=20, seed=s))) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, 0.7 * sopro(0.3, 400, 2500, seed=40 + s)), (0.04, voz(0.25, [(0, 170), (1, 140)], ('a', 'a'), 0.4, seed=45 + s))) for s in (1, 2)])
    reg(m, 'escudo', junta((0, metal(0.7, 520, (1, 2.4, 3.9, 6.1), queda=6, seed=7)), (0, 0.4 * baque(0.2, 120))))

# ------------------------------------------------------------------ Centauro
def centauro():
    m = 'centauro'
    reg(m, 'ambient',
        junta((0, bufada(0.35, 1)), (0.45, 0.6 * voz(0.5, [(0, 135), (1, 120)], ('u', 'u'), 0.1, seed=2))),
        junta((0, voz(0.7, [(0, 430), (0.3, 500), (1, 330)], ('e', 'a'), 0.25, vibrato=(9, 0.05), escala=1.05, seed=3)), (0.65, 0.7 * bufada(0.3, 4))),
        junta((0, bufada(0.3, 5)), (0.3, bufada(0.25, 6))))
    reg(m, 'hurt', *[voz(0.4, [(0, 260 + 20 * s), (1, 190)], ('a', 'e'), 0.3, vibrato=(9, 0.03), seed=10 + s) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.4, [(0, 520), (0.3, 600), (1, 260)], ('i', 'e'), 0.3, vibrato=(8, 0.06), escala=1.1, seed=20, queda=0.5)),
                              (1.25, baque(0.4, 70))), 0.15, 0.6))
    reg(m, 'step', *[casco(30 + 2 * s) for s in (1, 2, 3)])
    reg(m, 'ataque', *[junta((0, bufada(0.25, 40 + s)), (0.1, 0.8 * sopro(0.3, 300, 2000, seed=42 + s))) for s in (1, 2)])
    reg(m, 'grito', junta((0, voz(0.8, [(0, 480), (0.2, 560), (1, 380)], ('e', 'a'), 0.35, vibrato=(10, 0.07), seed=50)), (0.7, bufada(0.3, 51))))

# ------------------------------------------------------------------ Aracne
def aracne():
    m = 'aracne'
    def clics(qtd, seed):
        r = np.random.default_rng(seed)
        return junta(*[(r.uniform(0, 0.6), 0.6 * tique(seed + i, r.uniform(2500, 4200))) for i in range(qtd)])
    reg(m, 'ambient', *[junta((0, 0.7 * chiado(0.7, seed=s)), (0.1, clics(7, 10 * s)),
                              (0.2, 0.35 * voz(0.6, [(0, 300), (1, 260)], ('i', 'e'), 0.1, sopro=0.9, seed=s, escala=1.2))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.3, [(0, 900 + 80 * s), (1, 700)], ('i', 'e'), 0.6, escala=1.3, corte=9000, seed=10 + s)), (0, 0.5 * chiado(0.3, seed=s))) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(1.0, [(0, 1000), (1, 300)], ('i', 'a'), 0.7, escala=1.3, corte=9000, seed=20, queda=0.4)), (0.2, clics(12, 21)), (0.5, 0.6 * chiado(0.8, seed=22))))
    reg(m, 'step', *[junta((0, 0.5 * tique(30 + s, 3000)), (0.05, 0.4 * tique(33 + s, 3400)), (0.1, 0.5 * tique(36 + s, 2800))) for s in (1, 2, 3)])
    reg(m, 'ataque', *[junta((0, chiado(0.25, seed=40 + s, forma=((0, 0), (0.05, 1), (1, 0)))), (0.05, tique(45 + s, 1800))) for s in (1, 2)])
    reg(m, 'grito', junta((0, chiado(0.9, seed=50)), (0.05, clics(10, 51))))

# ------------------------------------------------------------------ Autômato de bronze
def automato():
    m = 'automato'
    def engrenagem(qtd, f, seed):
        return junta(*[(0.045 * i, 0.5 * metal(0.05, f + 40 * (i % 3), queda=60, seed=seed + i)) for i in range(qtd)])
    reg(m, 'ambient', *[junta((0, engrenagem(8 + 3 * s, 2100 + 150 * s, s)), (0.1, 0.25 * zumbido(0.8, 55, s)), (0.45, 0.35 * chiado(0.4, seed=s))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, metal(0.5, 380 + 120 * s, (1, 2.32, 4.25, 6.63), queda=7, seed=s)), (0, 0.6 * faiscas(0.3, 14, 10 + s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, motor_parando(1.3, 1)), (0.2, 0.5 * chiado(1.0, seed=3)),
                              (1.1, metal(0.6, 300, (1, 2.4, 4.1), queda=5, seed=4)), (1.25, 0.8 * metal(0.6, 420, (1, 2.6, 4.4), queda=5, seed=5)),
                              (1.3, 0.7 * baque(0.35, 85))), 0.2, 0.7))
    reg(m, 'step', *[junta((0, baque(0.25, 90)), (0, 0.45 * metal(0.3, 300 + 40 * s, queda=14, seed=s))) for s in (1, 2)])
    n = int(1.5 * SR)
    apito = np.sin(2 * np.pi * np.cumsum(curva([(0, 600), (1, 1800)], n)) / SR) * curva([(0, 0), (0.2, 0.5), (1, 1)], n)
    reg(m, 'fuse', junta((0, 0.6 * apito), (0, chiado(1.5, seed=7, forma=((0, 0.3), (1, 1))))))
    reg(m, 'ataque', junta((0, tique(8, 900)), (0.02, 0.8 * chiado(0.3, seed=9, forma=((0, 1), (1, 0))))))

# ------------------------------------------------------------------ Sombra do Submundo
def sombra():
    m = 'sombra'
    def respiro(dur, seed):
        n = int(dur * SR)
        return formantes(ruido(n, seed), 'o', 'u', escala=0.7, brilho=0.05) * curva([(0, 0), (0.4, 1), (1, 0)], n)
    reg(m, 'ambient', *[eco(junta((0, respiro(1.2, s)), (0, 0.4 * zumbido(1.4, 46 + 3 * s, s))), 0.45, 1.6) for s in (1, 2, 3)])
    reg(m, 'hurt', *[eco(distorce(voz(0.4, [(0, 500 + 40 * s), (1, 350)], ('a', 'o'), 1.2, seed=10 + s), 3), 0.35, 1.0) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.5, [(0, 400), (1, 120)], ('o', 'u'), 0.6, sopro=0.5, seed=20, queda=0.8)),
                              (0.2, sopro(1.2, 3000, 200, seed=21))), 0.5, 2.0))
    reg(m, 'ataque', *[eco(junta((0, sopro(0.45, 2000, 300, seed=30 + s)), (0.05, 0.5 * respiro(0.4, 33 + s))), 0.3, 0.8) for s in (1, 2)])
    n = int(0.6 * SR)
    reg(m, 'teleporte', eco(junta((0, varredura(ruido(n, 40), 200, 4000, 0.4) * curva([(0, 0), (0.5, 1), (1, 0)], n)),
                                  (0.1, 0.4 * zumbido(0.5, 90, 41))), 0.4, 1.0))

# ------------------------------------------------------------------ Harpia
def harpia():
    m = 'harpia'
    def grito_(dur, f, seed, asp=0.5):
        n = int(dur * SR); t = t_(dur)[:n]
        ff = curva(f, n) * (1 + 0.05 * np.sin(2 * np.pi * 17 * t))
        s = garganta(ff, aspereza=asp, jitter=0.02, seed=seed) + 0.12 * passa(ruido(n, seed + 1), 2000, 7000)
        return formantes(s, 'e', 'i', escala=1.35, brilho=0.06, corte=9000) * env(n, 0.03, dur * 0.4)
    reg(m, 'ambient', *[junta((0, grito_(0.5, [(0, 1100 + 100 * s), (0.3, 1450), (1, 1000)], s)), (0.6, asa(10 + s)), (0.85, 0.7 * asa(20 + s))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[grito_(0.25, [(0, 1300 + 100 * s), (1, 900)], 30 + s, asp=0.8) for s in (1, 2)])
    reg(m, 'death', junta((0, grito_(1.1, [(0, 1500), (0.2, 1600), (1, 500)], 40)), (0.9, asa(41)), (1.15, 0.6 * asa(42)), (1.4, 0.3 * asa(43))))
    reg(m, 'step', *[junta((0, 0.5 * tique(50 + s, 2600)), (0.06, 0.4 * tique(53 + s, 3000))) for s in (1, 2)])
    reg(m, 'asas', *[junta((0, asa(60 + s)), (0.22, 0.8 * asa(63 + s))) for s in (1, 2, 3)])
    reg(m, 'grito', junta((0, grito_(0.8, [(0, 900), (0.5, 1700), (1, 1500)], 70)), (0.1, 0.8 * sopro(0.7, 600, 3000, seed=71))))
    reg(m, 'ataque', junta((0, grito_(0.25, [(0, 1400), (1, 1100)], 80)), (0.05, 0.6 * sopro(0.25, 800, 3000, seed=81))))

# ------------------------------------------------------------------ Feiticeira de Circe
def feiticeira():
    m = 'feiticeira'
    reg(m, 'ambient',
        silabas([250, 262, 240], 'u', 0.16, 0.06, seed=1, escala=1.15, asp=0.1),
        junta((0, 0.7 * sinos([1046, 1318, 1568], 0.08, 0.8, 2)), (0.25, 0.6 * voz(0.6, [(0, 230), (1, 215)], ('u', 'o'), 0.05, seed=3, escala=1.15))),
        silabas([320, 300, 285, 270, 250], 'a', 0.12, 0.04, seed=4, escala=1.2, asp=0.15))
    reg(m, 'hurt', *[voz(0.35, [(0, 380 + 30 * s), (1, 300)], ('a', 'a'), 0.2, escala=1.15, seed=10 + s) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.3, [(0, 420), (0.2, 440), (1, 180)], ('a', 'o'), 0.25, escala=1.15, seed=20, queda=0.6)),
                              (0.3, 0.6 * sinos([1568, 1318, 1046, 784, 659], 0.12, 1.0, 21))), 0.35, 1.2))
    reg(m, 'step', *[0.6 * passo_leve(30 + s, 1500) for s in (1, 2)])
    reg(m, 'feitico', eco(junta((0, sinos([523, 659, 784, 988, 1175, 1568], 0.1, 1.0, 40)),
                                (0, 0.6 * voz(1.2, [(0, 200), (1, 240)], ('o', 'i'), 0.1, sopro=0.6, escala=1.1, seed=41)),
                                (0, 0.3 * zumbido(1.4, 110, 42))), 0.35, 1.2))
    reg(m, 'ataque', junta((0, 0.7 * sopro(0.3, 500, 2500, seed=50)), (0.1, 0.5 * sinos([1318, 1760], 0.06, 0.5, 51))))

# ------------------------------------------------------------------ Tritão
def tritao():
    m = 'tritao'
    reg(m, 'ambient', *[junta((0, voz(0.8, [(0, 140 + 8 * s), (1, 110)], ('o', 'u'), 0.7, 0.2, seed=s, escala=0.9)), (0.1, 0.6 * bolhas(0.8, 9, s))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.35, [(0, 190 + 10 * s), (1, 140)], ('a', 'u'), 0.7, seed=10 + s)), (0, 0.5 * bolhas(0.35, 5, 10 + s))) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(1.2, [(0, 170), (1, 70)], ('o', 'u'), 0.9, 0.3, seed=20, queda=0.5)), (0.1, 0.8 * bolhas(1.2, 16, 21)), (1.0, 0.8 * splash(0.6, 22))))
    reg(m, 'step', *[junta((0, passo_leve(30 + s, 4000)), (0.02, 0.4 * bolhas(0.12, 2, 30 + s))) for s in (1, 2)])
    reg(m, 'concha', eco(voz(1.4, [(0, 175), (0.15, 186), (1, 178)], ('o', 'o'), 0.05, sopro=0.25, vibrato=(5, 0.012), corte=3000, seed=40, ataque=0.12, queda=0.3), 0.3, 1.0))
    reg(m, 'ataque', junta((0, 0.8 * sopro(0.35, 400, 2200, seed=50)), (0.02, 0.7 * voz(0.25, [(0, 160), (1, 130)], ('a', 'o'), 0.5, seed=51))))

# ------------------------------------------------------------------ Filhote de Hidra
def filhote_hidra():
    m = 'filhote_hidra'
    reg(m, 'ambient', *[junta((0, 0.35 * chiado(0.4, seed=s, lo=1800, hi=6500)), (0.25, voz(0.2, [(0, 700 + 60 * s), (1, 900)], ('i', 'e'), 0.3, escala=1.3, corte=8000, seed=s))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.2, [(0, 1000 + 80 * s), (1, 800)], ('i', 'i'), 0.4, escala=1.3, corte=8000, seed=10 + s) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(0.6, [(0, 1100), (1, 400)], ('i', 'e'), 0.5, escala=1.3, corte=8000, seed=20)), (0.5, 0.7 * baque(0.2, 160)), (0.5, 0.5 * bolhas(0.3, 6, 21))))
    reg(m, 'step', *[0.5 * chiado(0.2, seed=30 + s, lo=1000, hi=5000) for s in (1, 2)])
    reg(m, 'ataque', junta((0, tique(40, 1500)), (0.01, 0.5 * chiado(0.2, seed=41))))
    reg(m, 'divide', junta((0, 0.8 * baque(0.2, 180)), (0.12, 0.8 * baque(0.2, 210)), (0, 0.6 * bolhas(0.4, 8, 50))))

# ------------------------------------------------------------------ Minotauro
def minotauro():
    m = 'minotauro'
    reg(m, 'ambient', *[eco(junta((0, bufada(0.4, s, 0.5)), (0.35, voz(0.9, [(0, 70 + 4 * s), (1, 62)], ('o', 'u'), 1.0, 0.5, escala=0.7, seed=s, queda=0.4))), 0.2, 0.8) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.5, [(0, 120 + 10 * s), (1, 95)], ('o', 'a'), 0.9, 0.4, escala=0.75, seed=10 + s) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(2.0, [(0, 140), (0.3, 150), (1, 55)], ('o', 'u'), 1.0, 0.5, escala=0.72, seed=20, queda=0.8)),
                              (1.8, 1.2 * baque(0.6, 50, 1.6))), 0.3, 1.4))
    reg(m, 'step', *[junta((0, casco(30 + s)), (0, 0.8 * baque(0.3, 60, 1.2, seed=s))) for s in (1, 2)])
    reg(m, 'grito', eco(junta((0, rosnado(1.4, 85, 40, ('o', 'a'), 1.2, 0.72)), (0, 0.7 * voz(1.4, [(0, 110), (0.3, 140), (1, 90)], ('a', 'o'), 0.9, 0.5, escala=0.72, seed=41)),
                              (1.3, bufada(0.4, 42, 0.5))), 0.3, 1.2))
    reg(m, 'ataque', *[junta((0, voz(0.35, [(0, 110), (1, 90)], ('a', 'o'), 0.8, 0.4, escala=0.75, seed=50 + s)), (0.05, sopro(0.4, 200, 1200, seed=52 + s))) for s in (1, 2)])
    reg(m, 'tonto', junta((0, voz(1.2, [(0, 90), (1, 70)], ('u', 'o'), 0.5, 0.3, vibrato=(3, 0.1), escala=0.75, seed=60)), (0.3, 0.4 * sinos([2093, 2637, 2093, 2637], 0.15, 0.4, 61))))

# ------------------------------------------------------------------ Medusa
def medusa():
    m = 'medusa'
    def sibilos(qtd, seed):
        r = np.random.default_rng(seed)
        return junta(*[(r.uniform(0, 0.8), r.uniform(0.25, 0.5) * chiado(r.uniform(0.2, 0.45), seed=seed + i, lo=1800, hi=6500)) for i in range(qtd)])
    reg(m, 'ambient', *[junta((0, sibilos(4, 10 * s)), (0.2, 0.5 * voz(0.8, [(0, 250), (1, 235)], ('i', 'e'), 0.05, sopro=0.7, escala=1.15, seed=s))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.4, [(0, 520 + 40 * s), (1, 420)], ('a', 'e'), 0.5, escala=1.15, seed=10 + s)), (0.05, 0.5 * chiado(0.3, seed=12 + s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.4, [(0, 600), (1, 250)], ('a', 'i'), 0.5, escala=1.15, seed=20, queda=0.6)), (0.6, chiado(1.5, seed=21)),
                              (1.4, faiscas(0.4, 12, 22)), (1.5, 0.6 * baque(0.3, 110))), 0.3, 1.2))
    reg(m, 'step', *[0.5 * chiado(0.3, seed=30 + s, lo=400, hi=3000) for s in (1, 2)])
    n = int(1.6 * SR)
    pedra = passa(ruido(n, 40), 200, 1500) * (1 + suave(ruido(n, 41), 300) * 15) * curva([(0, 0), (0.3, 1), (1, 0)], n)
    reg(m, 'petrificar', eco(junta((0, pedra), (0, 0.5 * zumbido(1.6, 110, 42)), (0, 0.4 * zumbido(1.6, 155, 43)), (0, 0.3 * zumbido(1.6, 185, 44)),
                                   (1.3, faiscas(0.3, 15, 45))), 0.35, 1.2))
    reg(m, 'ataque', junta((0, chiado(0.3, seed=50, forma=((0, 0), (0.05, 1), (1, 0)))), (0.05, 0.6 * sopro(0.3, 600, 2500, seed=51))))
    reg(m, 'grito', eco(junta((0, voz(1.3, [(0, 500), (0.15, 720), (0.6, 650), (1, 420)], ('a', 'e'), 0.7, escala=1.15, vibrato=(7, 0.03), seed=60, queda=0.5)),
                              (0.9, 0.6 * chiado(1.0, seed=61, lo=1800, hi=6500)), (0.95, 0.4 * chiado(0.8, seed=62, lo=1800, hi=6500))), 0.3, 1.2))

# ------------------------------------------------------------------ Hidra de Lerna
def hidra():
    m = 'hidra'
    tres = lambda s, f=(70, 92, 118): junta((0, rosnado(1.4, f[0], s, ('rr', 'o'))), (0.15, 0.8 * rosnado(1.3, f[1], s + 1, ('rr', 'a'))), (0.3, 0.7 * rosnado(1.1, f[2], s + 2, ('u', 'o'))))
    reg(m, 'ambient', *[eco(junta((0, tres(10 * s)), (0.5, 0.4 * chiado(0.8, seed=s))), 0.25, 1.0) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.6, [(0, 180 + 15 * s), (1, 130)], ('a', 'o'), 1.1, 0.4, escala=0.8, seed=40 + s)),
                           (0.05, 0.7 * voz(0.55, [(0, 230), (1, 170)], ('a', 'o'), 1.1, 0.4, escala=0.85, seed=43 + s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, tres(50, (90, 120, 150))), (0.2, voz(2.0, [(0, 160), (1, 50)], ('a', 'u'), 1.0, 0.5, escala=0.75, seed=55, queda=0.9)),
                              (1.9, 1.3 * baque(0.7, 45, 1.8))), 0.35, 1.6))
    reg(m, 'step', *[junta((0, baque(0.35, 55, 1.3, seed=s)), (0.05, 0.3 * chiado(0.3, seed=60 + s, lo=600, hi=3000))) for s in (1, 2)])
    n = int(0.3 * SR)
    reg(m, 'cuspe', junta((0, voz(0.18, [(0, 300), (1, 200)], ('u', 'u'), 0.2, sopro=0.8, seed=70)), (0.05, passa(ruido(n, 71), 800, 6000) * np.exp(-t_(0.3)[:n] * 15)),
                          (0.15, 0.5 * chiado(0.4, seed=72))))
    reg(m, 'cabeca', eco(junta((0, voz(1.2, [(0, 100), (1, 220)], ('o', 'a'), 1.1, 0.4, escala=0.8, seed=80)), (1.1, tique(81, 1200))), 0.3, 1.0))
    reg(m, 'grito', eco(junta((0, tres(100, (80, 105, 135))), (0.1, 0.8 * voz(1.6, [(0, 120), (0.3, 170), (1, 100)], ('a', 'o'), 1.1, 0.5, escala=0.78, seed=101)),
                              (0.2, 0.7 * voz(1.4, [(0, 160), (0.3, 220), (1, 140)], ('a', 'o'), 1.1, 0.4, escala=0.85, seed=102))), 0.35, 1.4))
    reg(m, 'ataque', *[junta((0, voz(0.35, [(0, 150 + 20 * s), (1, 110)], ('a', 'o'), 1.0, 0.4, escala=0.8, seed=110 + s)), (0.12, 0.8 * tique(112 + s, 900)),
                             (0.12, 0.5 * baque(0.15, 140))) for s in (1, 2)])
    reg(m, 'fogo', junta((0, voz(0.8, [(0, 300), (1, 200)], ('a', 'e'), 1.0, escala=0.9, seed=90)), (0, 0.6 * chiado(0.9, seed=91)), (0.1, faiscas(0.6, 20, 92))))

# ------------------------------------------------------------------ Ciclope
def ciclope():
    m = 'ciclope'
    reg(m, 'ambient', *[eco(junta((0, voz(0.8, [(0, 62 + 3 * s), (1, 56)], ('u', 'o'), 0.5, 0.5, escala=0.65, seed=s, ataque=0.1, queda=0.4)),
                                  (0.9, 0.5 * bufada(0.5, 10 + s, 0.45))), 0.25, 1.0) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.4, [(0, 95 + 8 * s), (1, 70)], ('o', 'u'), 0.6, 0.5, escala=0.65, seed=20 + s) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(2.2, [(0, 90), (0.2, 100), (1, 40)], ('o', 'u'), 0.8, 0.6, escala=0.62, seed=30, queda=0.9)),
                              (2.0, 1.4 * baque(0.8, 40, 2.0)), (2.05, 0.5 * passa(ruido(int(0.8 * SR), 31), 100, 2000) * np.exp(-t_(0.8) * 5))), 0.35, 1.6))
    reg(m, 'step', *[1.2 * baque(0.45, 45, 1.6, seed=40 + s) for s in (1, 2)])
    reg(m, 'grito', eco(junta((0, rosnado(1.5, 70, 50, ('a', 'o'), 1.3, 0.6)), (0, 0.8 * voz(1.5, [(0, 90), (0.3, 130), (1, 80)], ('a', 'o'), 1.2, 0.6, escala=0.6, seed=51))), 0.35, 1.4))
    reg(m, 'ataque', junta((0, voz(0.35, [(0, 100), (1, 80)], ('a', 'o'), 0.7, 0.5, escala=0.65, seed=60)), (0.05, sopro(0.45, 150, 900, seed=61))))
    reg(m, 'arremesso', junta((0, voz(0.3, [(0, 90), (1, 120)], ('u', 'a'), 0.6, 0.5, escala=0.65, seed=70)), (0.15, sopro(0.5, 200, 1500, seed=71))))


# ================================================================== Nether (Parte 2)
def estalo(seed=1, dur=0.08):
    """Estalo seco (chicote, osso)."""
    n = int(dur * SR); t = t_(dur)[:n]
    return passa(ruido(n, seed), 1500, 9000) * np.exp(-t * 90)

def chocalho(dur, qtd, seed=1, lo=800, hi=3000):
    """Ossos batendo uns nos outros."""
    r = np.random.default_rng(seed)
    def clac(sd):
        n = int(0.04 * SR); t = t_(0.04)[:n]
        return passa(ruido(n, sd), lo, hi) * np.exp(-t * 130)
    return junta(*[(r.uniform(0, dur), r.uniform(0.4, 1) * clac(seed + i)) for i in range(qtd)])

def labareda(dur, seed=1, f_ini=200, f_fim=1500):
    """'Fuuush' de fogo: sopro que sobe + estalinhos."""
    return junta((0, sopro(dur, f_ini, f_fim, seed=seed, largura=0.8)), (0.05, 0.4 * faiscas(dur * 0.9, 14, seed + 1)))

def borbulha(dur, qtd=6, seed=1):
    """Bolhas grossas de lava (mais graves que as de água)."""
    r = np.random.default_rng(seed)
    partes = []
    for i in range(qtd):
        d = r.uniform(0.06, 0.12); n = int(d * SR); t = t_(d)[:n]
        f = r.uniform(110, 260) * (1 + 1.2 * t / d)
        partes.append((r.uniform(0, max(0.01, dur - d)), np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * r.uniform(0.5, 1)))
    return junta(*partes)

def balido(dur, f0s, seed=1, vog=('e', 'a'), escala=1.0, asp=0.4):
    """Bééé de bode: voz com tremido rápido."""
    n = int(dur * SR)
    v = voz(dur, f0s, vog, asp, vibrato=(19, 0.05), escala=escala, seed=seed, queda=dur * 0.4)
    return v * (1 + 0.45 * np.sin(2 * np.pi * 21 * t_(dur)[:n]))

def flauta(notas, passo=0.2, seed=1):
    """Flauta de Pã: notas com sopro de ar."""
    partes = []
    for i, f in enumerate(notas):
        d = passo * (1.8 if i == len(notas) - 1 else 1.15); n = int(d * SR); t = t_(d)[:n]
        tom = np.sin(2 * np.pi * f * t * (1 + 0.004 * np.sin(2 * np.pi * 5 * t))) + 0.25 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
        ar = varredura(ruido(n, seed + i), f, f, 0.15) * 0.6
        partes.append((i * passo, (tom + ar) * env(n, 0.04, d * 0.5)))
    return junta(*partes)

def furia():
    m = 'furia'
    reg(m, 'ambient', *[junta((0, 0.6 * voz(0.9, [(0, 330 + 20 * s), (1, 300)], ('i', 'e'), 0.2, sopro=0.9, escala=1.2, seed=s)),
                              (0.1, 0.5 * labareda(0.8, 10 + s, 150, 500)), (0.3, 0.3 * chiado(0.6, seed=20 + s, lo=1800, hi=6500))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.35, [(0, 760 + 40 * s), (1, 520)], ('a', 'e'), 0.7, escala=1.2, seed=30 + s) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.4, [(0, 850), (0.2, 900), (1, 220)], ('a', 'i'), 0.6, escala=1.2, seed=40, queda=0.6)),
                              (0.4, chiado(1.4, seed=41, lo=1500, hi=7000, forma=((0, 0), (0.1, 1), (1, 0)))), (0.2, 0.6 * faiscas(1.0, 25, 42))), 0.3, 1.2))
    reg(m, 'ataque', *[junta((0, 0.6 * sopro(0.25, 300, 3000, seed=50 + s)), (0.2, 1.3 * estalo(52 + s))) for s in (1, 2)])
    reg(m, 'fogo', *[junta((0, labareda(0.6, 60 + s)), (0, 0.5 * baque(0.2, 90))) for s in (1, 2)])

def alma_penada():
    m = 'alma_penada'
    reg(m, 'ambient', *[eco(junta((0, voz(1.8, [(0, 170 + 15 * s), (0.5, 205), (1, 150)], ('o', 'u'), 0.1, sopro=0.5, vibrato=(4, 0.04), seed=s, ataque=0.3, queda=0.8)),
                                  (0, 0.35 * sopro(1.8, 300, 900, seed=10 + s))), 0.5, 1.8) for s in (1, 2, 3)])
    reg(m, 'hurt', *[eco(voz(0.6, [(0, 600 + 40 * s), (0.3, 760), (1, 480)], ('a', 'i'), 0.3, vibrato=(7, 0.05), escala=1.1, seed=20 + s), 0.4, 1.2) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(2.5, [(0, 520), (0.2, 560), (1, 140)], ('o', 'u'), 0.2, sopro=0.4, vibrato=(5, 0.05), seed=30, queda=1.2)),
                              (0.3, 0.6 * sopro(2.2, 1200, 200, seed=31))), 0.5, 2.0))
    reg(m, 'grito', eco(voz(1.0, [(0, 300), (0.7, 820), (1, 760)], ('o', 'a'), 0.4, vibrato=(6, 0.05), seed=40, ataque=0.2), 0.45, 1.6))
    reg(m, 'fogo', eco(junta((0, labareda(0.7, 50, 120, 800)), (0, 0.9 * baque(0.4, 60, 1.4))), 0.3, 1.0))

def guerreiro_tartaro():
    m = 'guerreiro_tartaro'
    reg(m, 'ambient', *[junta((0, chocalho(0.6, 6, s)), (0.3, 0.7 * voz(1.0, [(0, 88 + 4 * s), (1, 75)], ('o', 'u'), 0.9, 0.3, escala=0.75, seed=10 + s, ataque=0.15, queda=0.5)))
                        for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, chocalho(0.3, 7, 20 + s)), (0, 0.6 * metal(0.4, 600 + 90 * s, (1, 2.4, 3.9), queda=9, seed=s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, chocalho(1.2, 22, 30)), (0.1, 0.6 * voz(1.0, [(0, 110), (1, 50)], ('o', 'u'), 0.9, 0.3, escala=0.75, seed=31, queda=0.5)),
                              (0.9, 0.6 * metal(0.6, 420, (1, 2.6, 4.4), queda=5, seed=32)), (1.0, 0.7 * baque(0.35, 80))), 0.25, 0.9))
    reg(m, 'step', *[junta((0, 0.8 * baque(0.25, 75, seed=40 + s)), (0.01, 0.35 * metal(0.2, 1200 + 100 * s, queda=18, seed=s)), (0, 0.5 * chocalho(0.1, 2, 42 + s))) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, 0.7 * sopro(0.35, 250, 2500, seed=50 + s)), (0.18, 0.4 * metal(0.5, 900 + 80 * s, queda=8, seed=52 + s))) for s in (1, 2)])

def salamandra():
    m = 'salamandra'
    reg(m, 'ambient', *[junta((0, 0.5 * chiado(0.6, seed=s, lo=1500, hi=6000)), (0.15, borbulha(0.7, 5, 10 + s)), (0.2, 0.3 * faiscas(0.5, 6, 20 + s))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.22, [(0, 950 + 60 * s), (1, 700)], ('i', 'e'), 0.5, escala=1.3, corte=8000, seed=30 + s)), (0.02, 0.4 * chiado(0.25, seed=32 + s))) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(0.6, [(0, 900), (1, 300)], ('i', 'e'), 0.5, escala=1.3, corte=8000, seed=40)), (0.2, chiado(1.2, seed=41, lo=1500, hi=7000, forma=((0, 0), (0.1, 1), (1, 0)))),
                          (0.3, borbulha(0.9, 8, 42)), (0.5, 0.5 * faiscas(0.6, 12, 43))))
    n = int(0.15 * SR)
    reg(m, 'step', *[junta((0, passa(ruido(n, 50 + s), 200, 2000) * np.exp(-t_(0.15)[:n] * 40)), (0.03, 0.25 * chiado(0.15, seed=52 + s, lo=2000, hi=7000))) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, tique(60 + s, 1200)), (0.01, 0.6 * chiado(0.3, seed=62 + s, lo=1500, hi=6500))) for s in (1, 2)])

def satiro():
    m = 'satiro'
    reg(m, 'ambient', balido(0.7, [(0, 300), (0.3, 330), (1, 270)], 1),
        junta(*[(0.14 * i, 0.9 * balido(0.12, [(0, 340 - 12 * i), (1, 320 - 12 * i)], 2 + i, ('e', 'e'))) for i in range(4)]),
        junta((0, 0.8 * flauta([587, 659, 698], 0.16, 3)), (0.65, 0.5 * bufada(0.25, 4))))
    reg(m, 'hurt', *[balido(0.3, [(0, 420 + 30 * s), (1, 340)], 10 + s, ('a', 'e'), asp=0.6) for s in (1, 2)])
    reg(m, 'death', junta((0, balido(1.2, [(0, 400), (0.2, 430), (1, 170)], 20, ('a', 'u'), asp=0.6)), (1.05, baque(0.3, 90))))
    reg(m, 'step', *[0.8 * casco(30 + 2 * s) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, voz(0.25, [(0, 210), (1, 170)], ('a', 'o'), 0.6, seed=40 + s)), (0.04, 0.7 * sopro(0.3, 300, 2500, seed=42 + s))) for s in (1, 2)])
    reg(m, 'flauta', flauta([587, 659, 698, 880, 784, 698, 659, 587], 0.17, 50), flauta([440, 523, 587, 659, 587, 523, 587], 0.15, 51))
    reg(m, 'grito', junta((0, balido(0.7, [(0, 260), (0.3, 330), (1, 250)], 60, ('a', 'a'), escala=0.9, asp=1.0)), (0, 0.4 * rosnado(0.6, 110, 61, ('rr', 'a')))))

def javali():
    m = 'javali'
    def grunhidos(qtd, seed):
        r = np.random.default_rng(seed)
        return junta(*[(0.22 * i + r.uniform(0, 0.05), voz(0.18, [(0, r.uniform(95, 115)), (1, 85)], ('u', 'o'), 1.0, 0.4, escala=0.8, seed=seed + i, queda=0.08)) for i in range(qtd)])
    reg(m, 'ambient', *[junta((0, grunhidos(2 + s % 2, 10 * s)), (0.7, 0.6 * bufada(0.3, s, 0.55))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.4, [(0, 520 + 40 * s), (0.3, 700), (1, 420)], ('i', 'e'), 0.8, escala=1.1, seed=20 + s) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(1.1, [(0, 650), (0.2, 720), (1, 200)], ('i', 'a'), 0.8, escala=1.1, seed=30, queda=0.5)), (1.0, 1.1 * baque(0.5, 55, 1.4))))
    reg(m, 'step', *[junta((0, casco(40 + s)), (0, 0.6 * baque(0.25, 70, seed=42 + s))) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, bufada(0.25, 50 + s, 0.55)), (0.1, voz(0.3, [(0, 130), (1, 100)], ('a', 'o'), 1.0, 0.4, escala=0.8, seed=52 + s)), (0.12, 0.6 * sopro(0.3, 200, 1500, seed=54 + s))) for s in (1, 2)])
    reg(m, 'grito', junta((0, rosnado(1.0, 100, 60, ('rr', 'o'), 1.3, 0.8)), (0.1, 0.8 * voz(0.9, [(0, 300), (0.3, 520), (1, 380)], ('a', 'e'), 0.9, escala=1.0, seed=61))))

def variante(base, novo, fator, sujo=False):
    """Cópia dos sons de outro monstro, mais grave (e 'apodrecida' se sujo)."""
    for (mob, ev), vs in list(SONS.items()):
        if mob != base: continue
        out = []
        for x in vs:
            y = estica(x, fator)
            if sujo: y = eco(distorce(y / (np.abs(y).max() + 1e-9), 1.8), 0.3, 0.8)
            out.append(y)
        SONS[(novo, ev)] = out

def satiro_bruto(): variante('satiro', 'satiro_bruto', 0.82)
def satiro_morto(): variante('satiro', 'satiro_morto', 0.74, sujo=True)
def javali_morto(): variante('javali', 'javali_morto', 0.8, sujo=True)

# ================================================================== Submundo (Parte 2, Etapa 4)
def latido(f0, seed, escala=0.8, asp=1.0, dur=0.22):
    """Um 'AU!' curto: sobe rápido e cai, com um sopro no começo."""
    return junta((0, 0.5 * bufada(0.08, seed, escala)), (0.02, voz(dur, [(0, f0 * 0.8), (0.25, f0 * 1.25), (1, f0 * 0.7)], ('a', 'u'), asp, 0.4, escala=escala, seed=seed + 1, ataque=0.01, queda=0.1)))

def uivo(dur, f0, seed, escala=0.8):
    return voz(dur, [(0, f0 * 0.7), (0.2, f0 * 1.15), (0.7, f0 * 1.25), (1, f0 * 0.75)], ('u', 'o'), 0.35, 0.3, vibrato=(5, 0.025), escala=escala, seed=seed, ataque=0.15, queda=0.6)

def cerbero():
    m = 'cerbero'
    # três cabeças: tudo vem em trio, cada cabeça num tom
    tres = lambda s, f=(62, 78, 96), d=1.2: junta((0, rosnado(d, f[0], s, ('rr', 'o'), 1.5, 0.7)), (0.12, 0.8 * rosnado(d * 0.9, f[1], s + 1, ('rr', 'a'), 1.4, 0.72)),
                                                (0.24, 0.7 * rosnado(d * 0.8, f[2], s + 2, ('u', 'o'), 1.3, 0.75)))
    reg(m, 'ambient', *[eco(junta((0, tres(10 * s)), (0.9, 0.6 * bufada(0.4, 5 + s, 0.5))), 0.3, 1.0) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.4, [(0, 320 + 30 * s), (0.2, 420), (1, 260)], ('i', 'e'), 0.9, 0.4, escala=0.8, seed=20 + s)),
                           (0.06, 0.7 * voz(0.35, [(0, 260), (1, 200)], ('a', 'e'), 0.9, 0.4, escala=0.75, seed=23 + s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(1.0, [(0, 420), (0.3, 460), (1, 200)], ('i', 'u'), 0.7, 0.4, escala=0.8, seed=30)),
                              (0.9, 0.8 * voz(0.9, [(0, 360), (1, 150)], ('i', 'u'), 0.7, 0.4, escala=0.78, seed=31)),
                              (1.7, 0.7 * voz(1.2, [(0, 300), (1, 90)], ('i', 'u'), 0.7, 0.5, escala=0.75, seed=32, queda=0.7)),
                              (2.6, 1.3 * baque(0.7, 45, 1.8))), 0.35, 1.5))
    reg(m, 'step', *[junta((0, 1.1 * baque(0.35, 55, 1.4, seed=40 + s)), (0.03, 0.3 * chiado(0.2, seed=42 + s, lo=500, hi=2500))) for s in (1, 2)])
    # mordida tripla: três latidos graves seguidos
    reg(m, 'ataque', *[junta((0, latido(150, 50 + s, 0.72, 1.3)), (0.16, latido(185, 53 + s, 0.74, 1.3)), (0.32, latido(225, 56 + s, 0.76, 1.3)),
                             (0.05, 0.6 * tique(59 + s, 700))) for s in (1, 2)])
    # uivo das três cabeças juntas
    reg(m, 'uivo', eco(junta((0, uivo(2.4, 260, 60, 0.75)), (0.1, 0.8 * uivo(2.2, 330, 61, 0.78)), (0.2, 0.7 * uivo(2.0, 410, 62, 0.8))), 0.45, 1.8))
    reg(m, 'grito', eco(junta((0, tres(70, (70, 90, 112), 1.5)), (0.4, latido(160, 74, 0.72, 1.4)), (0.6, latido(200, 76, 0.75, 1.4))), 0.35, 1.3))
    # sopro de fogo
    reg(m, 'fogo', junta((0, 0.7 * rosnado(1.6, 80, 80, ('a', 'a'), 1.4, 0.72)), (0.1, labareda(1.7, 81, 120, 900)), (0.2, 0.6 * labareda(1.5, 82, 300, 2000)),
                         (0.3, 0.5 * faiscas(1.3, 30, 83))))

def cerberinho():
    m = 'cerberinho'
    reg(m, 'ambient', *[junta((0, latido(620 + 40 * s, s, 1.15, 0.3, 0.14)), (0.25, 0.8 * latido(700, s + 5, 1.18, 0.3, 0.12)), (0.45, 0.7 * latido(780, s + 9, 1.2, 0.3, 0.14)))
                        for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.3, [(0, 1100 + 60 * s), (1, 800)], ('i', 'i'), 0.2, escala=1.3, seed=20 + s) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(0.9, [(0, 900), (0.3, 1000), (1, 400)], ('i', 'u'), 0.2, escala=1.3, seed=30, queda=0.5)), (0.8, 0.5 * baque(0.3, 120))))
    reg(m, 'step', *[0.6 * passo_leve(40 + s, 3500) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, latido(560, 50 + s, 1.1, 0.6, 0.12)), (0.08, 0.5 * labareda(0.4, 52 + s, 400, 2500))) for s in (1, 2)])

def cerbero_amigo(): variante('cerbero', 'cerbero_amigo', 1.06)

def hades():
    m = 'hades'
    grave = dict(escala=0.62, aspereza=0.5, sub=0.6)
    reg(m, 'ambient', *[eco(junta((0, voz(1.6, [(0, 70 + 4 * s), (0.5, 78), (1, 60)], ('o', 'u'), sopro=0.3, seed=s, ataque=0.2, queda=0.6, **grave)),
                                  (0.2, 0.35 * sopro(1.6, 200, 600, seed=10 + s))), 0.5, 1.8) for s in (1, 2, 3)])
    reg(m, 'hurt', *[eco(voz(0.45, [(0, 120 + 10 * s), (1, 90)], ('a', 'o'), seed=20 + s, **grave), 0.3, 1.0) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(2.6, [(0, 140), (0.2, 160), (1, 45)], ('a', 'u'), seed=30, queda=1.0, **grave)),
                              (0.5, 0.7 * sopro(2.4, 1400, 150, seed=31)), (2.2, 1.2 * baque(0.8, 40, 2.0)), (0.3, 0.4 * sinos([392, 311, 262, 196], 0.35, 1.6, 32))), 0.55, 2.4))
    reg(m, 'step', *[junta((0, 0.9 * baque(0.3, 60, 1.2, seed=40 + s)), (0.02, 0.4 * chiado(0.25, seed=42 + s, lo=300, hi=1500))) for s in (1, 2)])
    # risada grave: "Ho... ho... ho... HA!"
    reg(m, 'grito', eco(silabas([95, 88, 82, 78, 110], 'o', 0.24, 0.09, seed=50, escala=0.62, asp=0.6, sopro_=0.2), 0.45, 1.6))
    reg(m, 'ataque', *[junta((0, voz(0.35, [(0, 110), (1, 85)], ('a', 'o'), seed=60 + s, **grave)), (0.05, sopro(0.45, 300, 1600, seed=62 + s)),
                             (0.15, 0.4 * metal(0.5, 520, seed=64 + s))) for s in (1, 2)])
    # lança de almas: assobio fantasma que corta o ar
    reg(m, 'lanca', *[eco(junta((0, 0.8 * voz(0.9, [(0, 700), (0.5, 1000), (1, 500)], ('u', 'i'), 0.05, sopro=0.8, vibrato=(9, 0.05), escala=1.2, seed=70 + s)),
                                (0, 0.7 * sopro(0.9, 400, 3000, seed=72 + s))), 0.4, 1.0) for s in (1, 2)])
    # pulso de sombras: pancada funda que se espalha
    n = int(1.4 * SR)
    reg(m, 'pulso', eco(junta((0, 1.4 * baque(1.0, 35, 2.5, seed=80)), (0, 0.6 * zumbido(1.4, 55, 81)), (0.05, 0.7 * sopro(1.3, 2000, 120, seed=82)),
                              (0.1, 0.4 * passa(ruido(n, 83), 60, 600) * np.exp(-t_(1.4)[:n] * 3))), 0.5, 1.8))
    # chamado das almas: coro fantasma subindo
    reg(m, 'almas', eco(junta(*[(0.15 * i, 0.6 * voz(1.8 - 0.15 * i, [(0, f), (1, f * 1.5)], ('u', 'a'), 0.05, sopro=0.6, vibrato=(5, 0.04), escala=1.0, seed=90 + i, ataque=0.4, queda=0.6))
                              for i, f in enumerate((180, 220, 270, 330))]), 0.55, 2.0))
    reg(m, 'teleporte', junta((0, 0.8 * sopro(0.6, 3000, 200, seed=100)), (0.1, 0.5 * zumbido(0.5, 90, 101))))


def relogio(dur, passo_ini, passo_fim, seed=1, f=3200):
    """tique-taque: os tiques vão do passo_ini ao passo_fim (acelerando ou freando)"""
    partes, tt, i = [], 0.0, 0
    while tt < dur:
        partes.append((tt, (0.9 if i % 2 == 0 else 0.6) * tique(seed + i, f if i % 2 == 0 else f * 0.75)))
        tt += passo_ini + (passo_fim - passo_ini) * (tt / dur)
        i += 1
    return junta(*partes)

def cronos():
    m = 'cronos'
    tita = dict(escala=0.55, aspereza=0.55, sub=0.7)
    # respiração de gigante com um relógio batendo devagar
    reg(m, 'ambient', *[eco(junta((0, voz(2.0, [(0, 58 + 3 * s), (0.5, 66), (1, 52)], ('o', 'u'), sopro=0.3, seed=s, ataque=0.25, queda=0.7, **tita)),
                                  (0.1, 0.35 * relogio(1.9, 0.5, 0.5, seed=10 * s))), 0.5, 1.8) for s in (1, 2, 3)])
    reg(m, 'hurt', *[eco(voz(0.5, [(0, 105 + 8 * s), (1, 78)], ('a', 'o'), seed=20 + s, **tita), 0.35, 1.2) for s in (1, 2)])
    # morte: gemido que cai, o relógio freando até parar e um sino final
    reg(m, 'death', eco(junta((0, voz(3.0, [(0, 120), (0.2, 135), (1, 38)], ('a', 'u'), seed=30, queda=1.2, **tita)),
                              (0.2, 0.5 * relogio(2.6, 0.18, 0.7, seed=31)), (2.6, 1.3 * baque(0.9, 36, 2.2, seed=32)),
                              (2.8, 0.7 * metal(2.5, 98, queda=1.6, seed=33))), 0.6, 2.6))
    # passos de gigante: pancada funda e o chão tremendo
    reg(m, 'step', *[junta((0, 1.1 * baque(0.45, 42, 1.8, seed=40 + s)), (0.02, 0.45 * chiado(0.35, seed=42 + s, lo=200, hi=1200))) for s in (1, 2)])
    # despertar: rugido longo e um sino grave
    reg(m, 'grito', eco(junta((0, voz(2.2, [(0, 70), (0.3, 110), (0.8, 95), (1, 60)], ('o', 'a'), seed=50, queda=0.6, **tita)),
                              (0.3, 0.6 * metal(2.4, 110, queda=1.5, seed=51))), 0.6, 2.4))
    # golpe da foice: grunhido, o ar cortado e a lâmina tinindo
    reg(m, 'ataque', *[junta((0, 0.8 * voz(0.4, [(0, 100), (1, 80)], ('a', 'o'), seed=60 + s, **tita)), (0.05, sopro(0.6, 250, 2400, seed=62 + s)),
                             (0.2, 0.45 * metal(0.7, 880, seed=64 + s))) for s in (1, 2)])
    # aviso de "parar o tempo": tiques cada vez mais rápidos e um zumbido subindo
    reg(m, 'tique', junta((0, relogio(1.5, 0.3, 0.05, seed=70)), (0, 0.4 * varredura(zumbido(1.5, 80, 71), 80, 400))))
    # o tempo para: um sino enorme e o som sendo sugado
    reg(m, 'parar', eco(junta((0, 1.2 * metal(3.0, 82, queda=1.2, seed=80)), (0, 0.6 * metal(2.0, 164, queda=2.0, seed=81)),
                              (0, 0.6 * sopro(0.8, 3000, 150, seed=82))), 0.65, 2.8))
    # volta no tempo: o mesmo som tocado de trás para frente
    ida = eco(junta((0, 0.9 * metal(1.6, 220, queda=2.5, seed=90)), (0, 0.6 * sopro(1.4, 200, 2600, seed=91)),
                    (0.1, 0.5 * relogio(1.4, 0.12, 0.12, seed=92))), 0.5, 1.4)
    reg(m, 'volta', junta((0, ida[::-1].copy()), (len(ida) / SR - 0.05, 0.8 * voz(1.2, [(0, 80), (1, 110)], ('a', 'o'), seed=93, **tita))))
    # giro da foice: dois cortes no ar, rodando
    reg(m, 'giro', junta((0, sopro(0.55, 300, 2600, seed=100)), (0.3, sopro(0.6, 400, 3000, seed=101)), (0.1, 0.5 * metal(0.9, 740, seed=102))))
    # areia do tempo: areia escorrendo e caindo
    reg(m, 'areia', junta((0, 0.8 * chiado(1.6, seed=110, lo=1500, hi=7000, forma=((0, 0), (0.2, 1), (0.8, 0.8), (1, 0)))),
                          (0, 0.6 * chocalho(1.6, 60, seed=111, lo=1500, hi=6000)), (0.1, 0.4 * sopro(1.2, 1800, 400, seed=112))))

# ------------------------------------------------------------------ Montarias (Etapa 6)
def relincho(dur, f0, seed, escala=1.12, asp=0.3, vib=0.08):
    """Relincho de cavalo: sobe rápido, treme e desce."""
    return voz(dur, [(0, f0 * 0.75), (0.1, f0 * 1.35), (0.45, f0 * 1.1), (1, f0 * 0.55)], ('i', 'a'), asp, 0.1,
               vibrato=(11, vib), escala=escala, seed=seed, ataque=0.02, queda=dur * 0.45)

def batida_asa(seed=1, dur=0.32, grave=1.0):
    """Asa grande batendo: um 'vuuump' de vento grave."""
    n = int(dur * SR)
    s = passa(ruido(n, seed), 60 * grave, 700 * grave) * curva([(0, 0), (0.25, 1), (0.6, 0.5), (1, 0)], n)
    return s + 0.35 * sopro(dur, 300 * grave, 900 * grave, seed=seed + 1)

def grito_aguia(dur, f, seed, asp=0.5, escala=1.25):
    n = int(dur * SR); t = t_(dur)[:n]
    ff = curva(f, n) * (1 + 0.04 * np.sin(2 * np.pi * 23 * t))
    s = garganta(ff, aspereza=asp, jitter=0.02, seed=seed) + 0.15 * passa(ruido(n, seed + 1), 2500, 8000)
    return formantes(s, 'i', 'e', escala=escala, brilho=0.06, corte=9000) * env(n, 0.02, dur * 0.5)

def pegaso():
    m = 'pegaso'
    reg(m, 'ambient',
        junta((0, bufada(0.35, 1)), (0.5, 0.5 * batida_asa(2))),
        junta((0, relincho(0.9, 560, 3)), (0.85, 0.6 * bufada(0.3, 4))),
        junta((0, bufada(0.3, 5)), (0.35, 0.4 * sinos([1568, 2093], 0.08, 0.6, 6))))
    reg(m, 'hurt', *[relincho(0.35, 640 + 40 * s, 10 + s, asp=0.4) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, relincho(1.4, 600, 20, vib=0.1)), (1.2, batida_asa(21)), (1.4, 0.6 * batida_asa(22)), (1.6, baque(0.4, 70))), 0.2, 0.8))
    reg(m, 'step', *[junta((0, casco(30 + 2 * s)), (0.01, 0.12 * metal(0.25, 2600 + 120 * s, queda=25, seed=s))) for s in (1, 2, 3)])
    reg(m, 'grito', junta((0, relincho(1.0, 700, 40, asp=0.45, vib=0.1)), (0.9, bufada(0.3, 41))))
    # asas (pulo, voo e as Asas de Pégaso): duas batidas fortes
    reg(m, 'asas', *[junta((0, batida_asa(50 + s)), (0.3, 0.8 * batida_asa(53 + s))) for s in (1, 2, 3)])

def grifo():
    m = 'grifo'
    reg(m, 'ambient',
        junta((0, grito_aguia(0.6, [(0, 1500), (0.3, 1800), (1, 1100)], 1)), (0.7, 0.5 * batida_asa(2, grave=0.8))),
        junta((0, 0.8 * rosnado(1.0, 70, 3, ('rr', 'o'), 1.0, 0.75))),
        junta((0, grito_aguia(0.35, [(0, 1700), (1, 1300)], 4)), (0.45, grito_aguia(0.5, [(0, 1600), (1, 1000)], 5))))
    reg(m, 'hurt', *[grito_aguia(0.28, [(0, 1900 + 100 * s), (1, 1300)], 10 + s, asp=0.8) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, grito_aguia(1.2, [(0, 2000), (0.2, 2100), (1, 600)], 20)), (0.3, 0.6 * rosnado(1.0, 60, 21)),
                              (1.1, batida_asa(22, grave=0.8)), (1.5, baque(0.5, 60, 1.3))), 0.25, 0.9))
    reg(m, 'step', *[junta((0, 0.9 * baque(0.25, 90, 0.8, seed=30 + s)), (0.02, 0.4 * tique(33 + s, 1800))) for s in (1, 2)])
    reg(m, 'grito', eco(junta((0, rosnado(0.8, 80, 40, ('rr', 'a'), 1.3, 0.72)), (0.3, grito_aguia(0.9, [(0, 1300), (0.4, 2100), (1, 1600)], 41))), 0.3, 0.9))
    reg(m, 'asas', *[junta((0, batida_asa(50 + s, 0.4, 0.75)), (0.38, 0.8 * batida_asa(53 + s, 0.4, 0.75))) for s in (1, 2, 3)])
    # golpe de garras nos monstros perto
    reg(m, 'ataque', *[junta((0, grito_aguia(0.3, [(0, 1800), (1, 1400)], 60 + s, asp=0.7)), (0.05, 0.8 * sopro(0.3, 700, 3500, seed=62 + s)),
                             (0.18, 0.5 * tique(64 + s, 1200))) for s in (1, 2)])

def hipocampo():
    m = 'hipocampo'
    molhado = lambda x, sd: junta((0, x), (0.05, 0.35 * bolhas(len(x) / SR, 8, sd)))
    reg(m, 'ambient',
        molhado(relincho(0.8, 480, 1, escala=1.05, vib=0.12), 2),
        junta((0, bufada(0.3, 3, 0.55)), (0.2, 0.6 * bolhas(0.6, 10, 4))),
        molhado(voz(0.7, [(0, 380), (0.3, 460), (1, 320)], ('u', 'o'), 0.2, vibrato=(7, 0.06), escala=1.0, seed=5), 6))
    reg(m, 'hurt', *[molhado(relincho(0.35, 560 + 30 * s, 10 + s, escala=1.05, asp=0.4), 12 + s) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, relincho(1.3, 520, 20, escala=1.05, vib=0.12)), (0.4, bolhas(1.5, 18, 21)), (1.2, splash(0.6, 22))), 0.25, 0.9))
    reg(m, 'step', *[junta((0, 0.5 * splash(0.25, 30 + s)), (0, 0.5 * passo_leve(33 + s, 1800))) for s in (1, 2)])
    reg(m, 'grito', junta((0, relincho(0.9, 620, 40, escala=1.05, asp=0.45, vib=0.12)), (0.2, splash(0.5, 41))))
    reg(m, 'agua', *[junta((0, splash(0.5, 50 + s)), (0.1, 0.5 * sopro(0.4, 400, 1600, seed=52 + s))) for s in (1, 2)])


# ================================================================== Combate (jogador e monstros)
def combate():
    """Sons do combate, realistas: aço, madeira, bronze, terra, pano e pés de verdade (tudo sintetizado)."""
    from realista import (ressoa, pulso, modos_lamina, modos_bronze, modos_madeira, choque_espadas, espada_puxada,
                          baque_corpo, impacto_chao, vulto, pisada, chocalho_metal, rangido_couro, estalos_madeira,
                          graos, comprime, espaco, apara)
    m = 'combate'
    reg = lambda mob, ev, *xs: SONS.__setitem__((mob, ev), [apara(x) for x in xs])
    un = lambda x: x / (np.abs(x).max() + 1e-9)

    # defesa perfeita: lâmina contra lâmina ("tchiiing"), com o arrasto curto entre as duas
    reg(m, 'defesa', *[espaco(comprime(choque_espadas(20 + s), 1.6), 0.14, 20 + s) for s in (1, 2)])

    # bloqueio com escudo: madeira ("tóc") + bronze da borda + a lâmina que bateu
    def bloqueio(s):
        mad = ressoa(pulso(0.003, s, 80, 7000), modos_madeira(135 + 12 * s, s), 0.4)
        bro = ressoa(pulso(0.0015, s + 1, 300), modos_bronze(320 + 25 * s, s + 2, queda=0.45), 1.5)
        lam = ressoa(pulso(0.0012, s + 3, 1000), modos_lamina(520, s + 4, queda=0.25), 0.8)
        x = junta((0, un(mad)), (0, 0.4 * un(bro)), (0.001, 0.22 * un(lam)), (0, 0.45 * un(baque_corpo(s + 5, 85, 0.7))))
        return espaco(comprime(x, 2.2), 0.12, s)
    reg(m, 'bloqueio', *[bloqueio(30 + s) for s in (1, 2, 3)])

    # 3º golpe do combo: o braço vem (vulto curto) e acerta pesado na armadura
    def forte(s):
        ar = vulto(0.08, 400, 1400, 600, s, pico=0.95, apito=0.15)
        corpo = baque_corpo(s + 1, 92, 1.4)
        estalo = pulso(0.0015, s + 2, 500, 14000)
        arm = ressoa(pulso(0.002, s + 3, 400), modos_bronze(410, s + 4, queda=0.3), 1.0)
        lam = ressoa(pulso(0.0015, s + 5), modos_lamina(380, s + 6, queda=0.3), 0.8)
        x = junta((0, 0.35 * ar), (0.06, un(corpo)), (0.06, 0.7 * un(estalo)), (0.06, 0.45 * un(arm)), (0.061, 0.2 * un(lam)),
                  (0.1, 0.25 * chocalho_metal(0.35, 7, s + 7)))
        return espaco(comprime(x, 2.6), 0.15, s)
    reg(m, 'forte', *[forte(40 + s) for s in (1, 2)])

    # pancada no chão: tum fundo + terra esmagada + pedrinhas caindo de volta + ronco
    reg(m, 'pancada', *[espaco(comprime(impacto_chao(50 + s, 1.2 + 0.15 * s), 2.4), 0.18, 50 + s) for s in (1, 2)])

    # golpe para cima: o golpe sobe cortando o ar e acerta
    def cima(s):
        ar = vulto(0.16, 250, 1800, 900, s, pico=0.8, apito=0.25)
        x = junta((0, 0.6 * ar), (0.11, un(baque_corpo(s + 1, 118, 1.0))), (0.11, 0.5 * un(pulso(0.0012, s + 2, 600, 13000))),
                  (0.16, 0.3 * vulto(0.35, 300, 700, 250, s + 3, pico=0.3, tremor=0.6)))
        return espaco(comprime(x, 2.2), 0.12, s)
    reg(m, 'cima', *[cima(60 + s) for s in (1, 2)])

    # mergulho (início da pancada no chão): vento e roupa batendo na queda
    reg(m, 'mergulho', *[comprime(vulto(0.5, 180, 650, 380, 65 + s, pico=0.75, tremor=0.7), 1.5) for s in (1, 2)])

    # aviso de golpe forte: a arma sendo puxada ("shiiing")
    reg(m, 'aviso', *[espaco(comprime(espada_puxada(70 + s, 0.4 + 0.05 * s), 1.4), 0.12, 70 + s) for s in (1, 2)])

    # esquiva do jogador: pé empurra a terra, roupa passa no ar, pé chega raspando
    def esquiva(s):
        x = junta((0, 0.7 * pisada(s, 0.7, 0.06)), (0.02, 0.8 * vulto(0.3, 250, 950, 300, s + 1, pico=0.35, tremor=0.6)),
                  (0.22, pisada(s + 2, 0.9, 0.16)))
        return espaco(comprime(x, 1.8), 0.1, s)
    reg(m, 'esquiva', *[esquiva(10 + s) for s in (1, 2)])

    # monstro desviou: passo rápido para o lado
    def desvio(s):
        x = junta((0, 0.6 * pisada(s, 0.8, 0.05)), (0.01, 0.75 * vulto(0.22, 300, 1100, 350, s + 1, pico=0.4, tremor=0.4)),
                  (0.15, 0.85 * pisada(s + 2, 1.0, 0.11)))
        return espaco(comprime(x, 1.8), 0.1, s)
    reg(m, 'desvio', *[desvio(80 + s) for s in (1, 2)])

    # monstro tonto: cambaleia (passos arrastados), a armadura chacoalha e o elmo fica zunindo
    def tonto(s):
        r = np.random.default_rng(s)
        n = int(0.03 * SR)
        suave_ini = ruido(n, s) * np.linspace(0, 1, n)
        zum = ressoa(passa(suave_ini, 200, 4000), modos_bronze(260, s + 1, queda=1.6, n=8), 2.0)
        passos = [(0.08 + 0.33 * i + r.uniform(-0.04, 0.04), (0.9 - 0.15 * i) * pisada(s + 10 + i, 1.1, 0.14 + 0.04 * i)) for i in range(3)]
        x = junta((0, 0.35 * un(zum)), (0.05, 0.4 * chocalho_metal(0.9, 12, s + 2)), *passos)
        return espaco(comprime(x, 1.6), 0.12, s)
    reg(m, 'tonto', *[tonto(90 + s) for s in (1, 2)])

    # erguer o escudo: deslocamento de ar + alça de couro rangendo + borda de bronze batendo + o braço firma
    def escudo(s):
        ar = vulto(0.2, 140, 480, 200, s, pico=0.5)
        couro = rangido_couro(0.22, s + 1)
        bro = ressoa(pulso(0.0012, s + 2, 600), modos_bronze(520, s + 3, queda=0.25, n=8), 0.8)
        firma = ressoa(pulso(0.002, s + 4, 100, 5000), modos_madeira(180, s + 5), 0.3)
        x = junta((0, 0.6 * un(ar)), (0.03, 0.5 * un(couro)), (0.13, 0.35 * un(bro)), (0.15, 0.8 * un(firma)),
                  (0.16, 0.2 * chocalho_metal(0.12, 3, s + 6, 1500, 4000)))
        return espaco(comprime(x, 2.0), 0.1, s)
    reg(m, 'escudo', *[escudo(100 + s) for s in (1, 2)])

    # defesa quebrada: a madeira racha, o bronze amassa e os pedaços caem
    def quebra(s):
        crack = pulso(0.0008, s, 200, 15000)
        lascas = estalos_madeira(0.45, 45, s + 1)
        tora = ressoa(pulso(0.004, s + 2, 60, 4000), modos_madeira(110, s + 3, queda=1.4), 0.5)
        bro = ressoa(pulso(0.002, s + 4, 200), modos_bronze(280, s + 5, queda=0.6), 2.0)
        cai = graos(0.6, 12, s + 6, lo=500, hi=2200, inicio=0.25, pico=0.15, grandes=0.3)
        x = junta((0, un(crack)), (0, 0.8 * un(tora)), (0.004, 0.55 * un(lascas)), (0.01, 0.45 * un(bro)), (0, 0.35 * un(cai)),
                  (0.35, 0.25 * chocalho_metal(0.25, 4, s + 7, 1200, 3500)))
        return espaco(comprime(x, 2.4), 0.14, s)
    reg(m, 'quebra', *[quebra(110 + s) for s in (1, 2)])


# ================================================================== Mar (Etapa 3): Ceto, Filhote de Ceto e Poseidon
def onda_mar(dur=1.6, seed=1, peso=1.0):
    """Onda de verdade: a água grave sobe, quebra com espuma chiando, bate pesado e borbulha."""
    n = int(dur * SR)
    sobe = passa(ruido(n, seed), 60, 900) * curva([(0, 0), (0.42, 0.75), (0.52, 1), (1, 0)], n)
    quebra = passa(ruido(n, seed + 1), 900, 9000) * curva([(0, 0), (0.46, 0), (0.53, 1), (0.8, 0.35), (1, 0)], n)
    return junta((0, peso * sobe), (0, 0.65 * quebra), (dur * 0.48, 0.9 * peso * baque(0.6, 45, 1.6, seed + 3)),
                 (dur * 0.55, 0.45 * bolhas(dur * 0.45, 16, seed + 2)))

def redemoinho_som(dur=2.4, seed=1):
    """Água girando: ronco que sobe e desce, como um ralo gigante, e bolhas."""
    n = int(dur * SR)
    gira = varredura(ruido(n, seed), 120, 640, 0.45) * curva([(0, 0), (0.2, 1), (0.8, 1), (1, 0)], n)
    return junta((0, gira), (0, 0.45 * zumbido(dur, 42, seed + 1)), (0, 0.55 * bolhas(dur, 28, seed + 2)))

def ronco_terra(dur=2.5, seed=1):
    """Terremoto: ronco fundo do chão com pancadas soltas e pedrinhas caindo."""
    n = int(dur * SR)
    ronco = passa(ruido(n, seed), 18, 160) * curva([(0, 0), (0.15, 1), (0.7, 0.9), (1, 0)], n)
    r = np.random.default_rng(seed)
    bat = [(r.uniform(0, dur - 0.6), r.uniform(0.5, 1.0) * baque(0.5, r.uniform(35, 60), 1.8, seed + i)) for i in range(6)]
    pedras = [(r.uniform(0.3, dur - 0.1), 0.25 * passo_leve(seed + 20 + i, 3000)) for i in range(14)]
    return junta((0, 1.6 * ronco), *bat, *pedras)

def baleia(dur, f0s, seed=1, escala=0.55, vib=(3, 0.04)):
    """Canto grave de bicho do mar (como baleia): voz arredondada que desliza, com vibrato lento."""
    return voz(dur, f0s, ('u', 'o'), 0.15, 0.5, 0.01, escala, 0.1, vib, seed, 0.25, 0.5)

def jato(dur=0.5, seed=1):
    """Esguicho: água saindo com força por um buraco."""
    n = int(dur * SR)
    return junta((0, passa(ruido(n, seed), 300, 2600) * curva([(0, 0), (0.05, 1), (0.6, 0.6), (1, 0)], n)), (0.05, 0.5 * bolhas(dur, 10, seed + 1)))

def buzina_concha(dur=1.6, f0=196, seed=1):
    """Búzio soprado (a concha de Poseidon chamando os tritões): som de corneta, rouco e cheio."""
    n = int(dur * SR)
    f = curva([(0, f0 * 0.94), (0.12, f0), (0.85, f0 * 1.02), (1, f0 * 0.97)], n)
    x = garganta(f, aspereza=0.25, sub=0.3, jitter=0.008, seed=seed)
    x = formantes(x + 0.08 * ruido(n, seed + 1), 'o', 'a', escala=0.85, brilho=0.05)
    return x / (np.abs(x).max() + 1e-9) * env(n, 0.12, 0.35)

def ceto():
    m = 'ceto'
    reg(m, 'ambient', *[eco(junta((0, baleia(2.2, [(0, 85 + 8 * s), (0.45, 140 + 6 * s), (1, 78)], seed=s)), (0.3, 0.45 * bolhas(1.6, 10, s + 5))), 0.55, 1.9) for s in (1, 2, 3)])
    reg(m, 'hurt', *[junta((0, voz(0.5, [(0, 240 + 20 * s), (0.3, 300), (1, 150)], ('a', 'o'), 0.8, 0.4, escala=0.6, seed=10 + s)), (0.1, 0.4 * bolhas(0.5, 8, 12 + s))) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, baleia(3.2, [(0, 200), (0.2, 230), (1, 45)], seed=20, escala=0.5, vib=(4, 0.06))),
                              (1.6, 0.8 * onda_mar(1.6, 21)), (0.4, 0.6 * bolhas(2.6, 30, 22))), 0.6, 2.4))
    reg(m, 'step', *[junta((0, 0.6 * sopro(0.45, 180, 700, seed=30 + s)), (0.1, 0.3 * bolhas(0.35, 5, 32 + s))) for s in (1, 2)])
    reg(m, 'grito', eco(junta((0, rosnado(1.5, 66, 40, ('rr', 'a'), 1.7, 0.58)), (0.15, 0.7 * baleia(1.4, [(0, 160), (0.5, 230), (1, 120)], seed=41)),
                              (0.9, 0.6 * onda_mar(1.2, 42, 0.8))), 0.5, 1.6))
    # mordida: a boca abre com água e as mandíbulas batem
    def bote(s):
        n = int(0.06 * SR)
        clack = passa(ruido(n, s), 400, 5000) * np.exp(-t_(0.06)[:n] * 70)
        return junta((0, 0.6 * sopro(0.3, 300, 1400, seed=s)), (0.22, 1.2 * clack), (0.22, 0.9 * baque(0.25, 110, 1.0, s + 1)), (0.25, 0.3 * bolhas(0.3, 6, s + 2)))
    reg(m, 'ataque', *[bote(50 + s) for s in (1, 2)])
    reg(m, 'tinta', *[junta((0, jato(0.7, 60 + s)), (0, 0.4 * rosnado(0.6, 90, 62 + s, ('u', 'o'), 1.0, 0.6))) for s in (1, 2)])
    reg(m, 'investida', junta((0, 1.1 * sopro(1.1, 140, 1500, seed=70)), (0, 0.6 * redemoinho_som(1.1, 71)), (0.1, rosnado(0.9, 75, 72, ('rr', 'o'), 1.5, 0.6))))
    reg(m, 'enrolar', junta((0, rosnado(2.0, 55, 80, ('rr', 'u'), 1.2, 0.55)), (0, 0.35 * chiado(2.0, 81, 1500, 6000)), (0.2, 0.4 * bolhas(1.6, 14, 82))))
    reg(m, 'agua', *[onda_mar(0.8, 90 + s, 0.6) for s in (1, 2)])

def filhote_ceto():
    m = 'filhote_ceto'
    piu = lambda d, f, s: voz(d, [(0, f), (0.5, f * 1.25), (1, f * 0.9)], ('i', 'u'), 0.05, escala=1.35, sopro=0.05, vibrato=(9, 0.03), seed=s, ataque=0.01, queda=0.4)
    reg(m, 'ambient', *[junta((0, piu(0.25, 980 + 60 * s, s)), (0.3, 0.8 * piu(0.2, 1150, s + 3)), (0.1, 0.3 * bolhas(0.6, 6, s + 6))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.3, [(0, 1400 + 80 * s), (1, 900)], ('i', 'i'), 0.2, escala=1.35, seed=20 + s) for s in (1, 2)])
    reg(m, 'death', junta((0, voz(0.8, [(0, 1100), (0.3, 1250), (1, 500)], ('i', 'u'), 0.15, escala=1.35, seed=30, queda=0.5)), (0.3, 0.5 * bolhas(0.8, 10, 31))))
    reg(m, 'step', *[junta((0, 0.4 * passo_leve(40 + s, 2200)), (0, 0.25 * bolhas(0.2, 3, 42 + s))) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, piu(0.15, 1300, 50 + s)), (0.1, 0.6 * passo_leve(52 + s, 5000))) for s in (1, 2)])

def ceto_montaria(): variante('ceto', 'ceto_montaria', 1.12)

def poseidon():
    m = 'poseidon'
    grave = dict(escala=0.64, aspereza=0.35, sub=0.55)
    reg(m, 'ambient', *[eco(junta((0, voz(1.5, [(0, 78 + 4 * s), (0.5, 88), (1, 70)], ('o', 'a'), sopro=0.2, seed=s, ataque=0.15, queda=0.5, **grave)),
                                  (0.6, 0.35 * onda_mar(1.4, 10 + s, 0.6))), 0.45, 1.6) for s in (1, 2, 3)])
    reg(m, 'hurt', *[eco(voz(0.45, [(0, 130 + 10 * s), (1, 95)], ('a', 'o'), seed=20 + s, **grave), 0.3, 1.0) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(2.6, [(0, 150), (0.25, 170), (1, 50)], ('a', 'u'), seed=30, queda=1.0, **grave)),
                              (1.5, 1.2 * onda_mar(2.0, 31, 1.3)), (0.4, 0.5 * bolhas(2.4, 30, 32))), 0.55, 2.4))
    reg(m, 'step', *[junta((0, 0.9 * baque(0.3, 65, 1.2, seed=40 + s)), (0.02, 0.4 * jato(0.25, 42 + s))) for s in (1, 2)])
    # risada do mar: "Ho... ho... HA!" e a onda quebrando atrás
    reg(m, 'grito', eco(junta((0, silabas([100, 94, 88, 120], 'o', 0.26, 0.1, seed=50, escala=0.64, asp=0.4, sopro_=0.2)), (0.9, 0.7 * onda_mar(1.4, 51))), 0.45, 1.6))
    reg(m, 'ataque', *[junta((0, voz(0.35, [(0, 115), (1, 90)], ('a', 'o'), seed=60 + s, **grave)), (0.05, sopro(0.45, 300, 1800, seed=62 + s)),
                             (0.15, 0.35 * metal(0.6, 640, seed=64 + s))) for s in (1, 2)])
    # tridente voando: zunido de metal cortando a água
    reg(m, 'tridente', *[junta((0, sopro(0.8, 500, 2400, seed=70 + s)), (0, 0.4 * metal(0.9, 880 + 60 * s, queda=4, seed=72 + s)), (0.1, 0.3 * bolhas(0.6, 8, 74 + s))) for s in (1, 2)])
    reg(m, 'onda', *[eco(onda_mar(1.8, 80 + s, 1.2), 0.4, 1.2) for s in (1, 2)])
    reg(m, 'redemoinho', eco(redemoinho_som(3.0, 90), 0.4, 1.4))
    reg(m, 'terremoto', eco(ronco_terra(3.0, 100), 0.45, 1.6))
    reg(m, 'escudo', junta((0, 0.8 * bolhas(1.2, 40, 110)), (0, 0.5 * zumbido(1.2, 70, 111)), (0, 0.4 * sopro(1.0, 2000, 400, seed=112))))
    reg(m, 'concha', eco(buzina_concha(1.8, 196, 120), 0.5, 1.8))


# ------------------------------------------------------------------ Céu (Etapa 4): Águia de Zeus, filhote, montaria e Zeus
def trovao(dur=3.2, seed=1, perto=True, peso=1.0):
    """Trovão: (perto) um estalo seco e rasgado, depois o ronco grave que rola em pancadas e vai sumindo."""
    n = int(dur * SR)
    r = np.random.default_rng(seed)
    partes = []
    if perto:
        ne = int(0.35 * SR); te = t_(0.35)[:ne]
        rasgo = passa(ruido(ne, seed), 700, 11000) * np.exp(-te * 16) * (1 + 0.8 * np.sign(np.sin(2 * np.pi * 37 * te)))
        partes.append((0, 1.3 * rasgo))
        partes.append((0, 1.2 * baque(0.5, 48, 2.0, seed + 1)))
    am = suave(np.abs(ruido(n, seed + 2)), 2600)
    am = am / (am.max() + 1e-9)
    am = am ** 1.6
    ronco = passa(ruido(n, seed + 3), 22, 240) * am * curva([(0, 0), (0.05, 1), (0.35, 0.8), (1, 0)], n)
    partes.append((0.04 if perto else 0.2, 2.2 * peso * ronco))
    for i in range(5):   # pancadas soltas do ronco rolando nas nuvens
        partes.append((r.uniform(0.15, dur * 0.6), r.uniform(0.3, 0.7) * peso * baque(0.6, r.uniform(32, 52), 2.2, seed + 10 + i)))
    return junta(*partes)

def zap(dur=0.5, seed=1):
    """Choque elétrico: zumbido de faíscas que estala."""
    n = int(dur * SR); t = t_(dur)[:n]
    zz = np.sign(np.sin(2 * np.pi * 120 * t + 3 * np.sin(2 * np.pi * 9 * t))) * 0.4
    zz = passa(zz + 0.6 * ruido(n, seed), 400, 9000) * curva([(0, 0), (0.05, 1), (0.6, 0.6), (1, 0)], n)
    return junta((0, zz), (0, 0.8 * faiscas(dur, 18, seed + 1)))

def vendaval(dur=1.4, seed=1):
    """Ventania de asas gigantes: rajadas de vento que vêm e vão."""
    n = int(dur * SR)
    vento = varredura(ruido(n, seed), 180, 900, 0.7) * curva([(0, 0), (0.15, 1), (0.4, 0.6), (0.6, 1), (0.85, 0.7), (1, 0)], n)
    return junta((0, vento), (0, 0.7 * batida_asa(seed + 1, 0.5, 0.6)), (0.45, 0.7 * batida_asa(seed + 2, 0.5, 0.6)), (0.9, 0.7 * batida_asa(seed + 3, 0.5, 0.6)))

def aguia():
    m = 'aguia'
    grito = lambda d, f, sd, **k: grito_aguia(d, f, sd, escala=1.05, **k)
    reg(m, 'ambient', *[eco(junta((0, grito(1.0, [(0, 1250 + 60 * s), (0.25, 1650), (1, 950)], s)), (0.8, 0.6 * batida_asa(s + 3, 0.5, 0.55))), 0.45, 1.6) for s in (1, 2, 3)])
    reg(m, 'hurt', *[grito(0.4, [(0, 1700 + 120 * s), (1, 1100)], 10 + s, asp=0.9) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, grito(2.0, [(0, 1800), (0.2, 1900), (1, 420)], 20)), (1.2, batida_asa(21, 0.5, 0.5)), (1.6, 0.8 * batida_asa(22, 0.5, 0.5)),
                              (2.1, baque(0.8, 40, 2.0, 23)), (1.0, 0.6 * trovao(2.0, 24, perto=False))), 0.5, 2.0))
    reg(m, 'step', *[junta((0, 0.9 * batida_asa(30 + s, 0.45, 0.55)), (0.3, 0.6 * batida_asa(32 + s, 0.45, 0.55))) for s in (1, 2)])
    reg(m, 'grito', eco(junta((0, grito(1.6, [(0, 1100), (0.3, 1900), (0.6, 1700), (1, 1000)], 40, asp=0.7)), (0.6, 0.7 * trovao(2.0, 41, perto=False))), 0.5, 1.8))
    reg(m, 'asas', *[junta((0, batida_asa(50 + s, 0.55, 0.5)), (0.45, 0.85 * batida_asa(53 + s, 0.55, 0.5))) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, grito(0.35, [(0, 1700), (1, 1300)], 60 + s, asp=0.7)), (0.05, sopro(0.4, 600, 3000, seed=62 + s)),
                             (0.22, 0.7 * tique(64 + s, 1400)), (0.25, 0.6 * baque(0.3, 90, 1.0, 66 + s))) for s in (1, 2)])
    reg(m, 'ventania', eco(vendaval(1.6, 70), 0.35, 1.2))
    reg(m, 'rasante', junta((0, sopro(1.0, 300, 2600, seed=80)), (0.1, 0.8 * grito(0.8, [(0, 1300), (0.5, 2000), (1, 1500)], 81))))
    reg(m, 'penas', *[junta((0, 0.7 * sopro(0.35, 2000, 4500, seed=90 + s)), (0.1, 0.6 * zap(0.3, 92 + s))) for s in (1, 2)])

def filhote_aguia():
    m = 'filhote_aguia'
    piu = lambda d, f, s: voz(d, [(0, f), (0.4, f * 1.3), (1, f * 1.05)], ('i', 'i'), 0.1, escala=1.4, sopro=0.08, vibrato=(12, 0.03), seed=s, ataque=0.01, queda=0.4)
    reg(m, 'ambient', *[junta((0, piu(0.18, 1900 + 100 * s, s)), (0.24, piu(0.16, 2100, s + 3)), (0.45, 0.8 * piu(0.2, 1800, s + 6))) for s in (1, 2, 3)])
    reg(m, 'hurt', *[voz(0.25, [(0, 2400 + 100 * s), (1, 1600)], ('i', 'e'), 0.3, escala=1.4, seed=20 + s) for s in (1, 2)])
    reg(m, 'death', voz(0.7, [(0, 2000), (0.3, 2200), (1, 900)], ('i', 'u'), 0.2, escala=1.4, seed=30, queda=0.5))
    reg(m, 'step', *[0.5 * passo_leve(40 + s, 4000) for s in (1, 2)])
    reg(m, 'ataque', *[junta((0, piu(0.14, 2300, 50 + s)), (0.08, 0.6 * tique(52 + s, 2200))) for s in (1, 2)])
    reg(m, 'asas', *[junta((0, 0.6 * batida_asa(60 + s, 0.2, 1.6)), (0.15, 0.5 * batida_asa(62 + s, 0.2, 1.6))) for s in (1, 2)])

def aguia_montaria(): variante('aguia', 'aguia_montaria', 1.12)

def zeus():
    m = 'zeus'
    grave = dict(escala=0.62, aspereza=0.35, sub=0.6)
    reg(m, 'ambient', *[eco(junta((0, voz(1.6, [(0, 82 + 4 * s), (0.5, 94), (1, 72)], ('o', 'a'), sopro=0.18, seed=s, ataque=0.15, queda=0.5, **grave)),
                                  (0.8, 0.35 * trovao(2.0, 10 + s, perto=False, peso=0.6))), 0.5, 1.8) for s in (1, 2, 3)])
    reg(m, 'hurt', *[eco(junta((0, voz(0.45, [(0, 140 + 10 * s), (1, 100)], ('a', 'o'), seed=20 + s, **grave)), (0, 0.4 * zap(0.3, 22 + s))), 0.3, 1.0) for s in (1, 2)])
    reg(m, 'death', eco(junta((0, voz(3.0, [(0, 160), (0.25, 180), (1, 48)], ('a', 'u'), seed=30, queda=1.2, **grave)),
                              (0.6, trovao(3.5, 31, perto=True, peso=1.3)), (2.0, 0.8 * trovao(3.0, 32, perto=False))), 0.55, 2.6))
    reg(m, 'step', *[junta((0, baque(0.35, 60, 1.3, seed=40 + s)), (0.02, 0.25 * zap(0.15, 42 + s))) for s in (1, 2)])
    # risada que vira trovão: "Ha... ha... HA!"
    reg(m, 'grito', eco(junta((0, silabas([104, 98, 92, 128], 'a', 0.26, 0.1, seed=50, escala=0.62, asp=0.4, sopro_=0.2)), (0.95, trovao(2.6, 51, perto=True))), 0.5, 1.8))
    reg(m, 'ataque', *[junta((0, voz(0.35, [(0, 125), (1, 95)], ('a', 'o'), seed=60 + s, **grave)), (0.05, sopro(0.45, 300, 2000, seed=62 + s)),
                             (0.15, 0.5 * zap(0.4, 64 + s))) for s in (1, 2)])
    reg(m, 'trovao', *[eco(trovao(3.2, 70 + s, perto=True), 0.4, 1.6) for s in (1, 2, 3)])
    reg(m, 'trovao_longe', *[eco(trovao(3.0, 80 + s, perto=False, peso=0.8), 0.5, 1.8) for s in (1, 2)])
    reg(m, 'raio', *[junta((0, sopro(0.8, 600, 3200, seed=90 + s)), (0, 0.7 * zap(0.8, 92 + s))) for s in (1, 2)])
    reg(m, 'choque', *[zap(0.6, 100 + s) for s in (1, 2)])
    reg(m, 'impacto', *[junta((0, 1.3 * baque(0.9, 38, 2.4, 110 + s)), (0, 0.8 * trovao(2.2, 112 + s, perto=True, peso=0.8))) for s in (1, 2)])


# ================================================================== Armas dos 5 deuses do sorteio
def corda_dedilhada(f, dur, seed=1, brilho=0.55, queda=0.9965):
    """Corda tocada (lira, arco): soma dos harmônicos da corda, cada um morrendo mais rápido que o de baixo,
    tocada a 1/5 do comprimento (por isso alguns harmônicos somem), mais o 'tic' do dedo no começo.
    brilho = quanto de agudo tem o toque; queda = quanto a corda segura o som."""
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n) / SR
    tau1 = -1 / (np.log(queda) * f) if queda < 1 else 3.0   # tempo para o fundamental cair ~63%
    x = np.zeros(n)
    k = 1
    while k * f < 9000 and k <= 24:
        fk = k * f * (1 + 0.0004 * k * k)
        amp = abs(np.sin(np.pi * k * 0.2)) / k ** (1.9 - brilho)
        tau = tau1 / (1 + 0.55 * (k - 1) * (1.2 - brilho))
        x += amp * np.sin(2 * np.pi * fk * t + r.uniform(0, 6.3)) * np.exp(-t / tau)
        k += 1
    ataque = np.minimum(1, t / 0.0015)
    toque = passa(r.normal(0, 1, n), 200, 2500 + 4000 * brilho) * np.exp(-t / 0.012)
    x = x * ataque + 0.25 * brilho * toque / (np.abs(toque).max() + 1e-9) * np.abs(x).max()
    return x / (np.abs(x).max() + 1e-9)


def armas_deuses():
    """Sons das armas dos deuses (Ares, Atena, Hermes, Ártemis, Apolo)."""
    from realista import ressoa, pulso, modos_lamina, modos_bronze, modos_madeira, baque_corpo, vulto, rangido_couro, atrito, comprime, espaco, apara, chocalho_metal
    m = 'armas'
    reg = lambda mob, ev, *xs: SONS.__setitem__((mob, ev), [apara(x) for x in xs])
    un = lambda x: x / (np.abs(x).max() + 1e-9)

    # Ares: Golpe Giratório (a lâmina chia no ar enquanto o corpo dá a volta, com o "vuuum" que passa duas vezes)
    def giro(s):
        a = vulto(0.62, 160, 1500, 380, s, pico=0.55, apito=0.35)
        b = vulto(0.4, 300, 1900, 500, s + 1, pico=0.45, apito=0.25)
        brilho = ressoa(pulso(0.0012, s + 2, 1200), modos_lamina(560, s + 3, queda=0.5), 1.0)
        pano = vulto(0.7, 120, 500, 200, s + 4, pico=0.5, tremor=0.7)
        x = junta((0, 0.15 * un(brilho)), (0.05, un(a)), (0.18, 0.7 * un(b)), (0, 0.35 * un(pano)))
        return espaco(comprime(x, 1.8), 0.12, s)
    reg(m, 'giro', *[giro(10 + s) for s in (1, 2)])
    # Ares: o corte que faz sangrar (lâmina na carne + respingo)
    def sangue(s):
        corte = ressoa(pulso(0.0015, s, 700, 12000), modos_lamina(440, s + 1, queda=0.25), 0.5)
        resp = passa(ruido(int(0.18 * SR), s + 2), 900, 5000) * curva([(0, 0), (0.05, 1), (1, 0)], int(0.18 * SR)) ** 2
        x = junta((0, 0.5 * un(corte)), (0, un(baque_corpo(s + 3, 100, 0.9))), (0.02, 0.45 * un(resp)))
        return espaco(comprime(x, 2.0), 0.1, s)
    reg(m, 'sangue', *[sangue(20 + s) for s in (1, 2)])

    # Atena: arremesso (o braço e a lança cortando o ar), lança acertando, voltando e chegando na mão
    reg(m, 'arremesso', *[espaco(comprime(junta((0, 0.45 * vulto(0.25, 150, 600, 300, 30 + s, pico=0.6, tremor=0.5)),
                                                 (0.12, vulto(0.45, 400, 2600, 900, 32 + s, pico=0.25, apito=0.45))), 1.8), 0.1, 30 + s) for s in (1, 2)])
    def acerto_lanca(s):
        bro = ressoa(pulso(0.0015, s, 400), modos_bronze(390, s + 1, queda=0.5), 1.2)
        x = junta((0, un(baque_corpo(s + 2, 88, 1.3))), (0, 0.55 * un(bro)), (0.002, 0.5 * un(pulso(0.0012, s + 3, 900, 14000))))
        return espaco(comprime(x, 2.4), 0.14, s)
    reg(m, 'lanca_acerto', *[acerto_lanca(40 + s) for s in (1, 2)])
    reg(m, 'lanca_volta', *[comprime(junta((0, vulto(0.7, 300, 700, 2200, 50 + s, pico=0.8, apito=0.5)), (0.3, 0.25 * sinos([1568, 2093], 0.1, 0.6, 52 + s))), 1.6)
                            for s in (1, 2)])
    def pega(s):
        mad = ressoa(pulso(0.003, s, 80, 6000), modos_madeira(170, s + 1), 0.35)
        x = junta((0, un(mad)), (0, 0.5 * un(rangido_couro(0.15, s + 2))), (0.01, 0.25 * chocalho_metal(0.15, 3, s + 3, 1500, 4000)))
        return espaco(comprime(x, 2.0), 0.1, s)
    reg(m, 'lanca_pega', *[pega(60 + s) for s in (1, 2)])

    # Hermes: o segundo golpe (um "tchim" dourado rápido) e a onda do sono (sinos que descem + sopro)
    reg(m, 'duplo', *[espaco(junta((0, 0.6 * vulto(0.14, 500, 2400, 900, 70 + s, pico=0.6, apito=0.3)), (0.08, 0.8 * sinos([2349 + 120 * s, 3136], 0.04, 0.5, 72 + s))), 0.12, 70 + s)
                      for s in (1, 2)])
    reg(m, 'onda_sono', *[eco(junta((0, 0.8 * sopro(1.1, 300, 1800, seed=80 + s)), (0.05, sinos([1568, 1319, 1047, 784, 659], 0.11, 1.2, 82 + s))), 0.45, 1.6)
                          for s in (1, 2)])
    reg(m, 'dormiu', *[eco(junta((0, 0.7 * sinos([784, 659, 523], 0.16, 1.4, 90 + s)), (0.1, 0.25 * sopro(1.2, 600, 200, seed=92 + s))), 0.5, 1.8) for s in (1, 2)])

    # Ártemis: a corda sendo puxada (range), a soltura (corda que vibra grave) e o crítico de prata
    reg(m, 'puxa', *[comprime(junta((0, rangido_couro(0.4, 100 + s, f=(30, 55, 80))), (0, 0.4 * atrito(0.4, 102 + s, 1800, lo=800, hi=5000))), 1.6) for s in (1, 2)])
    def solta(s):
        corda = corda_dedilhada(98 + 6 * s, 0.6, 110 + s, brilho=0.8, queda=0.985)
        ar = vulto(0.3, 700, 3200, 1200, 112 + s, pico=0.15, apito=0.3)
        x = junta((0, un(corda)), (0, 0.4 * un(pulso(0.001, 114 + s, 300, 9000))), (0.02, 0.55 * un(ar)))
        return espaco(comprime(x, 2.0), 0.1, s)
    reg(m, 'solta', *[solta(120 + s) for s in (1, 2, 3)])
    reg(m, 'critico', *[junta((0, ressoa(pulso(0.001, 130 + s, 2000), modos_lamina(1250, 131 + s, queda=0.7), 1.2)), (0, 0.5 * faiscas(0.3, 10, 132 + s))) for s in (1, 2)])

    # Apolo: acordes de lira dedilhados (cordas de verdade, maiores e alegres) e o brilho da cura
    ACORDES = [(261.63, 329.63, 392.0, 523.25, 659.25), (349.23, 440.0, 523.25, 698.46, 880.0), (392.0, 493.88, 587.33, 783.99, 987.77)]
    def lira(notas, s):
        partes = [(i * 0.055, (1 - i * 0.06) * corda_dedilhada(f, 2.2, s + i, brilho=0.5, queda=0.9975)) for i, f in enumerate(notas)]
        x = junta(*partes)
        return eco(comprime(x, 1.3), 0.35, 1.4)
    reg(m, 'lira', *[lira(c, 140 + 10 * i) for i, c in enumerate(ACORDES)])
    reg(m, 'cura', *[eco(0.6 * sinos(ns, 0.08, 1.0, 170 + i), 0.4, 1.4) for i, ns in enumerate(([1047, 1319, 1568, 2093], [1175, 1480, 1760, 2349]))])


def armas_arena():
    """Sons das Armas da Arena e das Sandálias Aladas."""
    from realista import (ressoa, pulso, modos_lamina, modos_bronze, modos_madeira, baque_corpo, vulto, rangido_couro, atrito, comprime, espaco, apara,
                          chocalho_metal, impacto_chao, pisada, graos)
    m = 'armas'
    reg = lambda mob, ev, *xs: SONS.__setitem__((mob, ev), [apara(x) for x in xs])
    un = lambda x: x / (np.abs(x).max() + 1e-9)

    # espada espartana: a investida (pés empurrando a terra + lâmina e pano passando) e o corte
    reg(m, 'bote', *[espaco(comprime(junta((0, 0.55 * un(pisada(200 + s, 1.0))), (0.02, vulto(0.42, 220, 2100, 700, 202 + s, pico=0.4, apito=0.3)),
                                            (0.1, 0.4 * un(vulto(0.4, 120, 520, 220, 204 + s, pico=0.4, tremor=0.8))), (0.16, 0.45 * un(pisada(206 + s, 0.9)))), 1.8), 0.1, 200 + s) for s in (1, 2)])
    def corte(s):
        lam = ressoa(pulso(0.0014, s, 700, 12000), modos_lamina(620, s + 1, queda=0.22), 0.45)
        x = junta((0, 0.55 * un(lam)), (0, un(baque_corpo(s + 2, 108, 0.85))), (0, 0.35 * un(vulto(0.18, 700, 2600, 1100, s + 3, pico=0.2, apito=0.3))))
        return espaco(comprime(x, 2.0), 0.1, s)
    reg(m, 'corte', *[corte(210 + s) for s in (1, 2, 3)])
    # escudo espartano: passos pesados correndo e o "BÓÓNG" do bronze batendo no monstro
    def passos(s):
        x = junta(*[(i * 0.12, (0.7 + 0.1 * i) * un(pisada(s + i, 1.25))) for i in range(5)], (0, 0.3 * un(rangido_couro(0.5, s + 9))), (0.05, 0.2 * un(chocalho_metal(0.5, 8, s + 10, 1200, 3800))))
        return espaco(comprime(x, 1.8), 0.1, s)
    reg(m, 'carga', *[passos(220 + 20 * s) for s in (1, 2)])
    def pancada_escudo(s):
        bro = ressoa(pulso(0.0022, s, 150, 7000), modos_bronze(205, s + 1, queda=0.75), 1.3)
        x = junta((0, 0.8 * un(bro)), (0, un(baque_corpo(s + 2, 78, 1.5))), (0, 0.4 * un(pulso(0.002, s + 3, 300, 6000))))
        return espaco(comprime(x, 2.4), 0.16, s)
    reg(m, 'escudada', *[pancada_escudo(260 + 7 * s) for s in (1, 2)])
    # clava: madeira com pregos esmagando o chão, terra e pedra voltando
    reg(m, 'clava', *[espaco(comprime(junta((0, un(impacto_chao(280 + s, 1.25))), (0, 0.45 * un(ressoa(pulso(0.004, 282 + s, 60, 4000), modos_madeira(120, 284 + s), 0.35))),
                                            (0.004, 0.2 * un(chocalho_metal(0.2, 6, 286 + s, 1800, 5200)))), 2.2), 0.14, 280 + s) for s in (1, 2)])
    # tridente: o puxão (haste rangendo e os pés arrastando)
    reg(m, 'puxao', *[espaco(comprime(junta((0, 0.6 * un(ressoa(pulso(0.0015, 290 + s, 500), modos_bronze(520, 291 + s, queda=0.35), 0.7))),
                                            (0.02, un(atrito(0.55, 292 + s, 2200, ((0, 0), (0.15, 1), (0.7, 0.8), (1, 0)), 250, 3600))),
                                            (0.02, 0.5 * un(rangido_couro(0.5, 294 + s, f=(30, 60, 42)))), (0.1, 0.4 * un(vulto(0.4, 160, 700, 260, 296 + s, pico=0.5, tremor=0.5)))), 2.0), 0.1, 290 + s) for s in (1, 2)])
    # rede: abre no ar (corda e pesos girando), cai em cima (pesos batendo) e arrebenta/solta
    reg(m, 'rede', *[espaco(comprime(junta((0, vulto(0.6, 180, 900, 420, 300 + s, pico=0.45, tremor=0.9)), (0.05, 0.4 * un(atrito(0.45, 302 + s, 900, lo=500, hi=3000))),
                                           (0.12, 0.25 * un(chocalho_metal(0.4, 9, 304 + s, 1500, 4200)))), 1.7), 0.1, 300 + s) for s in (1, 2)])
    reg(m, 'rede_prende', *[espaco(comprime(junta((0, un(baque_corpo(310 + s, 120, 0.8))), (0.01, 0.6 * un(chocalho_metal(0.3, 14, 312 + s, 1200, 4000))),
                                                  (0.05, 0.7 * un(rangido_couro(0.45, 314 + s, f=(40, 85, 55))))), 1.9), 0.1, 310 + s) for s in (1, 2)])
    reg(m, 'rede_solta', *[espaco(comprime(junta((0, un(atrito(0.22, 320 + s, 1600, ((0, 1), (0.3, 0.7), (1, 0)), 400, 5000))), (0.05, 0.6 * un(pulso(0.006, 322 + s, 200, 3000))),
                                                 (0.1, 0.35 * un(chocalho_metal(0.35, 10, 324 + s, 1300, 3800)))), 1.6), 0.1, 320 + s) for s in (1, 2)])
    # dardos: saída seca e a batidinha
    reg(m, 'dardo', *[espaco(junta(*[(0.03 * i, vulto(0.24, 700 + 80 * i, 3400, 1500, 330 + s + 7 * i, pico=0.2, apito=0.4)) for i in range(3)]), 0.08, 330 + s) for s in (1, 2)])
    reg(m, 'dardo_acerto', *[espaco(comprime(junta((0, un(baque_corpo(340 + s, 150, 0.6))), (0, 0.6 * un(ressoa(pulso(0.0012, 342 + s, 700), modos_lamina(1500, 344 + s, queda=0.12), 0.25)))), 2.0), 0.08, 340 + s)
                             for s in (1, 2)])
    # machadinha: o "vup-vup-vup" girando e o ricochete ("tchim")
    def rodando(s):
        partes = [(i * 0.14, (1 - 0.1 * i) * vulto(0.17, 260, 1300, 420, s + i, pico=0.5, apito=0.15)) for i in range(5)]
        return espaco(comprime(junta(*partes), 1.6), 0.08, s)
    reg(m, 'machadinha', *[rodando(350 + 10 * s) for s in (1, 2)])
    def ricochete(s):
        lam = ressoa(pulso(0.0011, s, 900, 14000), modos_lamina(980, s + 1, queda=0.6), 0.9)
        x = junta((0, un(lam)), (0, 0.8 * un(baque_corpo(s + 2, 115, 0.8))), (0.02, 0.4 * un(vulto(0.3, 1800, 900, 500, s + 3, pico=0.2, apito=0.5))))
        return espaco(comprime(x, 2.0), 0.14, s)
    reg(m, 'ricochete', *[ricochete(370 + 6 * s) for s in (1, 2)])
    # sandálias: uma batida das asinhas (penas empurrando o ar) e o pulo no ar
    asinha = lambda s, f=1.0: junta((0, vulto(0.2, 200 * f, 900 * f, 350 * f, 380 + s, pico=0.35, tremor=0.9)), (0.01, 0.25 * un(atrito(0.12, 382 + s, 1500, lo=1500, hi=6000))))
    reg(m, 'asinha', *[asinha(s, 1 + 0.08 * s) for s in (1, 2, 3)])
    reg(m, 'pulo_asas', *[espaco(comprime(junta((0, asinha(10 + s, 0.8)), (0.11, 0.9 * asinha(12 + s, 1.05)), (0.2, 0.6 * asinha(14 + s, 1.25)), (0, 0.5 * un(vulto(0.35, 200, 1100, 500, 390 + s, pico=0.3)))), 1.6), 0.08, 390 + s)
                          for s in (1, 2)])


# ------------------------------------------------------------------ Arena com ondas (Coliseu): plateia, gongo, trombeta, grades e armadilhas
def multidao(dur, n_vozes, seed, vogais=('a', 'e', 'o'), f_lo=110, f_hi=330, sobe=1.15, murmurio=0.25, palmas=0):
    """Muita gente gritando junto: vozes soltas (cada uma com sua altura) + murmúrio + palmas."""
    r = np.random.default_rng(seed)
    partes = []
    for i in range(n_vozes):
        d = dur * r.uniform(0.45, 0.9)
        t0 = r.uniform(0, max(0.01, dur - d))
        f0 = r.uniform(f_lo, f_hi)
        v = vogais[i % len(vogais)]
        x = voz(d, [(0, f0 * 0.92), (0.35, f0 * sobe), (1, f0 * 0.9)], (v, v), aspereza=0.35, jitter=0.035, sopro=0.35,
                seed=seed * 100 + i, ataque=0.06, queda=d * 0.45, escala=r.uniform(0.9, 1.25))
        partes.append((t0, r.uniform(0.25, 1.0) * x))
    n = int(dur * SR)
    partes.append((0, murmurio * passa(ruido(n, seed + 7), 180, 2600) * env(n, 0.25, 0.6)))
    for k in range(palmas):
        partes.append((r.uniform(0, dur - 0.05), r.uniform(0.15, 0.4) * passa(ruido(int(0.03 * SR), seed + 300 + k), 900, 6000) * np.exp(-t_(0.03)[:int(0.03 * SR)] * 120)))
    return eco(junta(*partes), 0.35, 1.3, seed)

def coro(silabas_, seed, f0=150, passo=0.42):
    """A plateia cantando junto, uma sílaba por batida (ex.: MI-NO-TAU-RO)."""
    partes = []
    for i, vog in enumerate(silabas_):
        d = passo * (1.5 if i == len(silabas_) - 1 else 0.85)
        f = f0 * (1.12 if i == len(silabas_) - 1 else 1.0)
        partes.append((i * passo, multidao(d, 14, seed + i, vogais=(vog,), f_lo=f * 0.8, f_hi=f * 1.5, sobe=1.03, murmurio=0.08)))
    return junta(*partes)

def gongo(dur=3.0, f0=92, seed=1):
    t = t_(dur); n = len(t)
    parciais = (1, 1.52, 2.03, 2.74, 3.31, 4.18, 5.43)
    r = np.random.default_rng(seed)
    s = sum(np.sin(2 * np.pi * f0 * p * t * (1 + 0.002 * np.sin(2 * np.pi * 3 * t)) + r.uniform(0, 6)) * np.exp(-t * (0.9 + 0.5 * p)) / p ** 0.7 for p in parciais)
    golpe = passa(ruido(int(0.05 * SR), seed), 80, 1500) * np.exp(-t_(0.05)[:int(0.05 * SR)] * 60)
    return eco(junta((0, s * curva([(0, 0.3), (0.03, 1), (1, 1)], n)), (0, 0.8 * golpe)), 0.4, 1.6, seed)

def trombeta(notas, passo=0.22, seed=1):
    """Fanfarra de trombeta de bronze (salpinx): notas fortes e rascantes."""
    partes = []
    for i, f in enumerate(notas):
        d = passo * (2.6 if i == len(notas) - 1 else 1.05); n = int(d * SR)
        x = garganta(curva([(0, f * 0.97), (0.1, f), (1, f * 1.005)], n), aspereza=0.15, sub=0.1, jitter=0.004, seed=seed + i)
        x = formantes(x + 0.04 * ruido(n, seed + 20 + i), 'a', 'a', escala=0.8, brilho=0.08)
        partes.append((i * passo, x / (np.abs(x).max() + 1e-9) * env(n, 0.025, d * 0.35)))
    return eco(junta(*partes), 0.3, 1.2, seed)

def arena():
    m = 'arena'
    reg(m, 'torcida', *[multidao(2.6, 30, 10 + s, palmas=40) for s in (1, 2, 3)])
    reg(m, 'murmurio', *[multidao(4.0, 16, 20 + s, vogais=('o', 'u', 'e'), f_lo=95, f_hi=220, sobe=1.02, murmurio=0.6) for s in (1, 2)])
    reg(m, 'ooh', *[multidao(1.4, 22, 30 + s, vogais=('o', 'u'), f_lo=120, f_hi=260, sobe=0.82, murmurio=0.15) for s in (1, 2)])
    reg(m, 'vaia', *[multidao(2.4, 24, 40 + s, vogais=('u', 'o'), f_lo=90, f_hi=180, sobe=0.9, murmurio=0.3) for s in (1, 2)])
    reg(m, 'aplauso', *[multidao(2.2, 6, 50 + s, murmurio=0.15, palmas=160) for s in (1, 2)])
    reg(m, 'coro', coro(['i', 'o', 'a', 'o'], 60), coro(['e', 'e', 'e', 'e'], 64, f0=165))
    reg(m, 'gongo', gongo(3.0, 92, 70))
    reg(m, 'trombeta', trombeta([392, 392, 523, 659], 0.2, 80), trombeta([330, 440, 554, 659], 0.22, 84))
    # grade da cela subindo: correntes e ferro arrastando
    reg(m, 'grade', *[junta((0, 0.7 * chocalho(1.1, 26, 90 + s, 1200, 5000)), (0, 0.5 * passa(ruido(int(1.2 * SR), 95 + s), 300, 2500) * curva([(0, 0), (0.2, 1), (0.85, 0.8), (1, 0)], int(1.2 * SR))),
                          (1.05, 0.9 * metal(0.6, 410 + 30 * s, seed=s))) for s in (1, 2)])
    # alçapão: madeira rangendo e pedra raspando
    reg(m, 'alcapao', junta((0, 0.6 * varredura(ruido(int(1.4 * SR), 120), 300, 900, 0.2) * curva([(0, 0), (0.3, 1), (1, 0)], int(1.4 * SR))),
                            (0.2, 0.8 * passa(ruido(int(1.6 * SR), 121), 60, 700) * curva([(0, 0), (0.2, 1), (0.8, 0.9), (1, 0)], int(1.6 * SR))),
                            (1.5, baque(0.5, 55, 1.6, 122))))
    # armadilhas: aviso (vapor chiando), fogo subindo e lanças saindo do chão
    reg(m, 'chiado', *[junta((0, chiado(1.6, 130 + s, 1500, 8000, ((0, 0), (0.15, 0.6), (0.8, 1), (1, 0)))), (0, 0.4 * borbulha(1.5, 8, 135 + s))) for s in (1, 2)])
    reg(m, 'fogo', *[junta((0, labareda(1.2, 140 + s, 150, 1800)), (0, 0.6 * baque(0.4, 60, 1.0, 145 + s))) for s in (1, 2)])
    reg(m, 'lancas', *[junta((0, 0.8 * sopro(0.25, 800, 4000, 150 + s)), (0.06, metal(0.5, 1250 + 150 * s, queda=14, seed=s)), (0.08, 0.6 * metal(0.4, 1900 + 120 * s, queda=16, seed=s + 5))) for s in (1, 2)])


def rangido(dur, f0, seed=1):
    """Madeira do casco rangendo: a tábua prende e solta muitas vezes por segundo, cada vez num tom um pouco diferente."""
    n = int(dur * SR); r = np.random.default_rng(seed); x = np.zeros(n); t = 0.0
    while t < dur - 0.03:
        k = t / dur; f = f0 * (1 + 0.5 * np.sin(3.1 * k + seed)) * r.uniform(0.96, 1.04); i = int(t * SR); L = min(int(0.028 * SR), n - i); s = np.arange(L) / SR
        x[i:i + L] += np.sin(2 * np.pi * f * 9 * s) * np.exp(-s / 0.006) * r.uniform(0.5, 1) + 0.6 * np.sin(2 * np.pi * f * 21 * s) * np.exp(-s / 0.003)
        t += 1 / f
    return passa(x, 180, 4200) * curva([(0, 0), (0.15, 1), (0.6, 0.7), (1, 0)], n)


def barco():
    m = 'barco'
    # remada: a pá entra na água, puxa e sai pingando (com a madeira gemendo no apoio)
    reg(m, 'remada', *[junta((0, 0.7 * jato(0.45, 10 + s)), (0.02, 0.35 * baque(0.25, 80, 1.0, 14 + s)), (0.12, 0.25 * rangido(0.4, 26 + 3 * s, 17 + s)), (0.42, 0.35 * bolhas(0.35, 7, 20 + s))) for s in (1, 2, 3)])
    reg(m, 'range', *[rangido(1.1 + 0.2 * s, 16 + 4 * s, 30 + s) for s in (1, 2, 3)])
    # vela enchendo: o pano bate e estica com o vento
    reg(m, 'vela', *[junta((0, 0.7 * sopro(1.2, 260, 900, 40 + s, 0.8)), (0.25, 0.9 * baque(0.3, 95, 0.8, 43 + s)), (0.27, 0.5 * passa(ruido(int(0.3 * SR), 45 + s), 200, 1800) * curva([(0, 1), (0.3, 0.4), (1, 0)], int(0.3 * SR))), (0.6, 0.25 * rangido(0.7, 20, 47 + s))) for s in (1, 2)])
    reg(m, 'onda', *[onda_mar(1.6 + 0.2 * s, 50 + 5 * s, 0.8) for s in (1, 2)])
    # batida do esporão: bronze, madeira quebrando e água subindo
    reg(m, 'batida', *[junta((0, 1.2 * baque(0.6, 48, 2.0, 60 + s)), (0, 0.5 * metal(0.9, 260 + 40 * s, seed=s)), *[(0.03 + 0.05 * i, 0.7 * passo_leve(65 + 7 * s + i, 1400)) for i in range(9)], (0.08, 0.6 * rangido(0.7, 34, 70 + s)), (0.15, 0.7 * jato(0.8, 74 + s))) for s in (1, 2)])
    reg(m, 'encalha', junta((0, baque(0.5, 55, 1.4, 80)), (0.04, 0.8 * passa(ruido(int(0.9 * SR), 81), 120, 1200) * curva([(0, 1), (0.4, 0.5), (1, 0)], int(0.9 * SR))), (0.1, 0.6 * rangido(0.9, 24, 82))))
    reg(m, 'afunda', junta((0, 0.9 * rangido(2.4, 13, 90)), (0.3, 0.8 * bolhas(3.0, 46, 91)), (0.6, 0.6 * redemoinho_som(2.6, 92)), (1.2, 0.8 * baque(0.8, 40, 1.6, 93))))
    # Caríbdis: o mar girando como um ralo gigante e o ronco da garganta dela
    reg(m, 'redemoinho', *[junta((0, redemoinho_som(3.2, 100 + s)), (0.3, 0.5 * baleia(2.4, [(0, 62), (0.5, 48), (1, 40)], 104 + s, 0.42)), (0, 0.4 * ronco_terra(3.0, 107 + s))) for s in (1, 2)])
    # voz de Atena no Argo: três notas de lira e um sopro de coro
    reg(m, 'atena', junta(*[(0.16 * i, 0.7 * corda_dedilhada(f, 1.6, 110 + i, 0.5, 0.9985)) for i, f in enumerate((440, 554, 659))], (0.2, 0.22 * voz(1.5, [(0, 330), (1, 330)], ('a', 'o'), 0.05, 0.0, 0.004, 1.15, 0.2, (5, 0.02), 115, 0.35, 0.5))))
    # búzio dos piratas chegando
    reg(m, 'piratas', junta((0, buzina_concha(1.5, 147, 120)), (0.9, 0.8 * buzina_concha(1.6, 110, 121))))


TODOS = [hoplita, centauro, aracne, automato, sombra, harpia, feiticeira, tritao, filhote_hidra, minotauro, medusa, hidra, ciclope,
         furia, alma_penada, guerreiro_tartaro, salamandra, satiro, satiro_bruto, satiro_morto, javali, javali_morto,
         cerbero, cerberinho, cerbero_amigo, hades, cronos, pegaso, grifo, hipocampo, ceto, filhote_ceto, ceto_montaria, poseidon,
         aguia, filhote_aguia, aguia_montaria, zeus, combate, armas_deuses, armas_arena, arena, barco]
CHEFES = {'minotauro', 'medusa', 'hidra', 'ciclope', 'alma_penada', 'cerbero', 'hades', 'cronos', 'ceto', 'poseidon', 'aguia', 'zeus', 'arena', 'barco'}

if __name__ == '__main__':
    out = sys.argv[1]
    so = sys.argv[2:]
    BASE = {'satiro_bruto': satiro, 'satiro_morto': satiro, 'javali_morto': javali, 'cerbero_amigo': cerbero, 'ceto_montaria': ceto, 'aguia_montaria': aguia}
    feitos = set()
    for f in TODOS:
        if so and f.__name__ not in so: continue
        b = BASE.get(f.__name__)
        if b and b.__name__ not in feitos: b(); feitos.add(b.__name__)
        if f.__name__ not in feitos: f(); feitos.add(f.__name__)
    man = {}
    for (mob, ev), vs in SONS.items():
        nomes = []
        for i, x in enumerate(vs, 1):
            salva(x, f'{out}/{mob}/{ev}{i}.wav')
            os.remove(f'{out}/{mob}/{ev}{i}.wav')
            nomes.append(f'{mob}/{ev}{i}')
        man[f'mob.olimpo.{mob}.{ev}'] = {'arquivos': nomes, 'chefe': mob in CHEFES}
    old = {}
    if so and os.path.exists(f'{out}/manifesto.json'): old = json.load(open(f'{out}/manifesto.json'))
    old.update(man)
    json.dump(old, open(f'{out}/manifesto.json', 'w'), indent=1, ensure_ascii=False)
    print(len(man), 'eventos,', sum(len(v['arquivos']) for v in man.values()), 'arquivos')
