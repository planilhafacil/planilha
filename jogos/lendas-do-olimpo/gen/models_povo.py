# O povo das vilas gregas: plebeus, espartanos, piratas e os aldeões do Minecraft com roupa grega.
# Frente = norte (-Z). 16 unidades = 1 bloco. Tudo desenhado por código.
import math
from geo import Model
import armas3d as A3
import armas_arena_pacote as AA

PELES = ['#d9a577', '#c58a5a', '#a9713f', '#e6bb90']
CABELOS = ['#2b1a10', '#4a2c17', '#7a4a22', '#1a1512', '#b9b2a6']
OURO = '#d9b13a'; COURO = '#7a4f2a'; COURO2 = '#5a3a1e'; BRONZE = '#b5813f'; LINHO = '#efe8d6'; PALHA = '#d8b765'; CARMIM = '#a3262a'


def _rosto(cabelo, barba=None, olho='#3b2a1a', brava=False, mulher=False, y0=4):
    d = [(1, y0, 2, 1, '#f4f0e8'), (5, y0, 2, 1, '#f4f0e8'), (2, y0, 1, 1, olho), (5, y0, 1, 1, olho)]
    d += [(1, y0 - 1, 2, 1, cabelo), (5, y0 - 1, 2, 1, cabelo)]
    if brava: d += [(2, y0 - 1, 2, 1, cabelo), (4, y0 - 1, 2, 1, cabelo)]
    d += [(3, y0 + 2, 2, 1, '#b0564a' if mulher else '#8a4a38')]
    return d


def _borda(w, y, cor, cor2=None):
    """barra com desenho grego simples (dentinhos) na linha y"""
    return [(0, y, w, 1, cor)] + ([(i, y - 1, 1, 1, cor) for i in range(0, w, 2)] if cor2 is None else [])


def pessoa(nome, pele=PELES[0], cabelo=CABELOS[0], corte='curto', barba=None, tunica=LINHO, saia='curta', barra=CARMIM, manto=None, cinto=COURO,
           chapeu=None, avental=None, mulher=False, brava=False, braco=(0, 0), perna=(0, 0), capa=None, armadura=None, grevas=False, manga=True, escala=1.0, musculo=False, tapa_olho=False, olho='#3b2a1a'):
    m = Model('geometry.olimpo.' + nome, 128); m.humano = dict(escala=escala)
    m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 12, 0], 'root')
    peito = pele if (musculo and not tunica) else tunica or pele
    # tronco: túnica com dobras, gola e barra
    b.add([-4, 12, -2], [8, 12, 4], peito, 'tronco' if (musculo and not tunica) else 'cloth', decor={} if not tunica else {'north': [(2, 0, 4, 1, pele), (3, 1, 2, 1, pele)], 'south': [(0, 0, 8, 1, barra)]})
    if tunica:
        b.add([-4, 11.6, -2], [8, 1.6, 4], cinto, 'cloth', inflate=.35, decor={'north': [(3, 0, 2, 1, OURO)]})
        if saia == 'curta':
            for x0, seed in ((-4.4, 1), (0, 2)): b.add([x0, 6.4, -2.5], [4.4, 6, 5], tunica, 'cloth', seed=seed, decor={'all': [(0, 5, 5, 1, barra)]})
        else:
            b.add([-4.3, 1.4, -2.4], [8.6, 11, 4.8], tunica, 'cloth', decor={'all': [(0, 9, 9, 1, barra), (0, 7, 9, 1, barra)] + [(i, 8, 1, 1, barra) for i in range(0, 9, 2)]})
            b.add([-4.8, 1.2, -2.9], [9.6, 4, 5.8], tunica, 'cloth', decor={'all': [(0, 3, 10, 1, barra)]})
    if armadura:   # couraça de bronze ou linho (linotórax) com tiras de couro
        cor = armadura; b.add([-4, 12.6, -2], [8, 11, 4], cor, 'metal', inflate=.55, decor={'north': [(1, 2, 3, 2, '#c99550'), (4, 2, 3, 2, '#c99550'), (3, 5, 2, 1, '#8a5e2a'), (2, 7, 4, 1, '#8a5e2a')]})
        for i in range(5): b.add([-4.6 + i * 1.9, 7.4, -2.9], [1.6, 5.4, 0.7], COURO, 'cloth', seed=i, decor={'north': [(0, 4, 2, 1, OURO)]}); b.add([-4.6 + i * 1.9, 7.4, 2.2], [1.6, 5.4, 0.7], COURO, 'cloth', seed=i + 9)
        for s in (-1, 1): b.add([s * 4.7 - .35, 7.4, -2], [0.7, 5.4, 4], COURO, 'cloth')
    if manto:   # himátion: pano grande atravessado do ombro à cintura, caindo pela frente
        b.add([-4, 12, -2], [8, 12, 4], manto, 'cloth', inflate=.0) if False else None
        for i in range(6): b.add([-4.7 + i * 1.5, 12.4 + i * 1.75, -2.8], [2.1, 4.2 if i else 3, 5.6], manto, 'cloth', seed=i, liso=False)
        b.add([-4.8, 3.6 if saia != 'curta' else 6, -3.1], [9.6, 9.4 if saia != 'curta' else 7, 6.2], manto, 'cloth', decor={'all': [(0, -1, 10, 1, barra)]})
        b.add([3.2, 7, -3.4], [2.6, 16.6, 1.4], manto, 'cloth', decor={'all': [(0, -1, 3, 1, barra)]})
    if avental:
        b.add([-3.6, 5.6, -3.1], [7.2, 15.4, 0.9], avental, 'cloth', decor={'north': [(1, 8, 5, 1, COURO2), (0, 14, 7, 1, COURO2)]})
    if capa:
        c = m.bone('capa', [0, 24, 2.2], 'body', rotation=[8, 0, 0]); c.add([-5, 4, 2.2], [10, 20, 0.8], capa, 'cloth', decor={'south': [(0, 18, 10, 1, OURO)]})
        for x in (-4.6, 2.4): b.add([x, 22.6, -2.8], [2.2, 1.8, 5.8], capa, 'cloth')
        b.add([-3.2, 22.6, -2.9], [1.4, 1.4, 0.6], OURO, 'metal')
    # cabeça
    h = m.bone('head', [0, 24, 0], 'body')
    h.add([-4, 24, -4], [8, 8, 8], pele, 'pele', decor={'north': _rosto(cabelo, barba, olho, brava, mulher)})
    h.add([-0.9, 26, -5], [1.8, 2.4, 1.2], pele, 'pele')
    if tapa_olho: h.add([0.6, 27, -4.35], [2.8, 2, 0.4], '#1c1714', 'flat'); h.add([-4.1, 29.2, -4.1], [8.2, 0.7, 8.2], '#1c1714', 'flat')
    if corte != 'careca':
        h.add([-4, 29.4, -4], [8, 2.6, 8], cabelo, 'fur', inflate=.4); h.add([-4, 25.4, 0.4], [8, 5, 3.6], cabelo, 'fur', inflate=.42)
        for i, x in enumerate((-4.3, -2.2, -.1, 2.1) if not (chapeu or '').startswith('elmo') else ()): h.add([x, 29.4 + (i % 2) * .5, -4.7], [2.1, 1.5, 0.9], cabelo, 'fur', seed=i)   # cachos na testa
    else: h.add([-4, 25.2, 0.6], [8, 3.4, 3.4], cabelo, 'fur', inflate=.35)
    if corte == 'longo': h.add([-4, 18, 2.2], [8, 9, 2.4], cabelo, 'fur', inflate=.2); [h.add([s * 4.1 - .9, 20.5, -2.6], [1.8, 8, 4], cabelo, 'fur') for s in (-1, 1)]
    if corte == 'coque': h.add([-2, 28, 4.2], [4, 4, 3], cabelo, 'fur'); h.add([-4, 30, -4], [8, .8, 8], OURO, 'metal', inflate=.55)
    if barba:
        h.add([-4, 23.4, -4.6], [8, 2.6, 1.6], barba, 'fur'); h.add([-2.6, 22, -4.7], [5.2, 2, 1.7], barba, 'fur')
        for s in (-1, 1): h.add([s * 4.1 - .5, 24, -4], [1, 4.5, 3], barba, 'fur')
        h.add([-2, 25.6, -4.7], [4, .8, .8], barba, 'fur')
    if chapeu == 'petaso': h.add([-7, 31.2, -7], [14, 1, 14], PALHA, 'cloth', decor={'up': [(i, 0, 1, 14, '#c49f4c') for i in range(1, 14, 3)]}); h.add([-3.6, 32.2, -3.6], [7.2, 2.6, 7.2], PALHA, 'cloth', decor={'all': [(0, 2, 8, 1, CARMIM)]})
    if chapeu == 'pilos': h.add([-4, 30, -4], [8, 3, 8], '#8a6a48', 'cloth', inflate=.55); h.add([-3, 33.4, -3], [6, 2, 6], '#8a6a48', 'cloth'); h.add([-1.6, 35.2, -1.6], [3.2, 1.4, 3.2], '#8a6a48', 'cloth')
    if chapeu == 'louros':
        for i in range(9):
            a = math.radians(-120 + i * 30); x, z = math.sin(a) * 4.7, math.cos(a) * 4.7; h.add([x - .9, 29.6 + (i % 2) * .7, z - .9], [1.8, 1.5, 1.8], '#5f8f3a' if i % 3 else OURO, 'cloth', seed=i)
    if chapeu == 'fita': h.add([-4, 29.2, -4], [8, 1.2, 8], barra, 'cloth', inflate=.6)
    if chapeu == 'lenco': h.add([-4, 28.8, -4], [8, 3.4, 8], barra, 'cloth', inflate=.55, decor={'all': [(1, 2, 1, 1, '#efe8d6'), (4, 1, 1, 1, '#efe8d6'), (6, 2, 1, 1, '#efe8d6')]}); h.add([3.6, 26, 2.6], [1.2, 4, 2], barra, 'cloth')
    if chapeu == 'veu': h.add([-4, 24, -3], [8, 8.4, 7.4], LINHO, 'cloth', inflate=.7) if False else h.add([-4.8, 23, 0.4], [9.6, 9.8, 4.4], LINHO, 'cloth'); h.add([-4.8, 31.6, -4.4], [9.6, 1.2, 8.8], LINHO, 'cloth', decor={'north': [(0, 0, 10, 1, OURO)]}) if chapeu == 'veu' else None
    if chapeu in ('elmo', 'elmo_capitao', 'elmo_atenas'):
        cor = BRONZE if chapeu != 'elmo_atenas' else '#c7ccd2'
        h.add([-4, 28.6, -4], [8, 4, 8], cor, 'metal', inflate=.7); h.add([-4, 23.6, 0.2], [8, 5, 4], cor, 'metal', inflate=.7)
        for s in (-1, 1): h.add([-4.75 if s < 0 else 1.75, 22.8, -4.8], [3, 4.2, 1], cor, 'metal'); h.add([s * 4.4 - .45, 22.8, -4.6], [.9, 6, 5], cor, 'metal')
        h.add([-.7, 25.6, -5.3], [1.4, 4, .9], cor, 'metal')                                                      # protetor do nariz
        cr = m.bone('crista', [0, 33, 0], 'head'); pen = '#b3242a' if chapeu != 'elmo_atenas' else '#2f5fa8'
        cr.add([-.5, 33.2, -4.4], [1, 1, 9], cor, 'metal')
        if chapeu == 'elmo_capitao':   # crista atravessada, de orelha a orelha
            for i in range(11): a = math.radians(-75 + i * 15); cr.add([math.sin(a) * 5.4 - .9, 29.6 + math.cos(a) * 5.4, -.9], [1.8, 3.2, 1.8], pen, 'fur', seed=i, rotation=[0, 0, math.degrees(a)], pivot=[math.sin(a) * 5.4, 29.6 + math.cos(a) * 5.4, 0])
        else:
            for i in range(9): cr.add([-.8, 33.8 - max(0, i - 4) ** 2 * .42, -5.6 + i * 1.45], [1.6, 3.6 + (1 if 1 < i < 6 else 0), 1.5], pen, 'fur', seed=i)
            for i in range(3): cr.add([-.7, 24.5 - i * 2, 6.6 + i * .3], [1.4, 4.4, 1.4], pen, 'fur', seed=20 + i)
    # braços e pernas
    for lado, x, ang in (('right_arm', -8, braco[0]), ('left_arm', 4, braco[1])):
        a3, abre = (ang if isinstance(ang, tuple) else (ang, 4)); s = -1 if x < 0 else 1
        a = m.bone(lado, [s * 5, 22, 0], 'body', rotation=[-a3, 0, -s * abre])
        a.add([x, 12, -2], [4, 12, 4], pele, 'pele')
        if tunica and manga: a.add([x, 18.4, -2], [4, 5.7, 4], tunica, 'cloth', inflate=.35, decor={'all': [(0, 5, 4, 1, barra)]})
        if armadura: a.add([x - .3, 20.6, -2.4], [4.6, 3.8, 4.8], armadura, 'metal')
        if armadura or musculo: a.add([x, 13.2, -2], [4, 3.4, 4], BRONZE if armadura else COURO, 'metal' if armadura else 'cloth', inflate=.3)
        if mulher: a.add([x, 14.4, -2], [4, .9, 4], OURO, 'metal', inflate=.3)
    for lado, x, ang in (('right_leg', -4, perna[0]), ('left_leg', 0, perna[1])):
        l = m.bone(lado, [x + 2, 12, 0], 'body', rotation=[-ang, 0, 0]); l.add([x, 0, -2], [4, 12, 4], pele, 'pele', inflate=-.05)
        l.add([x, 0, -2.3], [4, 1.1, 4.6], COURO, 'cloth', inflate=.12)                                              # sandália
        if grevas: l.add([x, 2, -2], [4, 6.4, 4], BRONZE, 'metal', inflate=.35)
        else:
            for y in (2, 4): l.add([x, y, -2], [4, .8, 4], COURO, 'cloth', inflate=.18)
    return m


def mao(m, qual, nome='item', incl=0):
    """osso na mão, em pé (desfaz a inclinação do braço)"""
    a = next(b for b in m.bones if b.name == qual); s = -1 if qual == 'right_arm' else 1; r = a.rotation or [0, 0, 0]
    return m.bone(nome, [s * 6, 13, 0], qual, rotation=[-r[0] + incl, 0, -r[2]])


def _cesto(b, x, y, z, cores):
    b.add([x - 4, y, z - 3], [8, 3.6, 6], PALHA, 'cloth', decor={'all': [(0, 1, 8, 1, '#a98436')]})
    for i, c in enumerate(cores): b.add([x - 3.4 + (i % 3) * 2.4, y + 3, z - 2.4 + (i // 3) * 2.4], [2.2, 2, 2.2], c, 'flat', seed=i)


# ------------------------------------------------------------------------------------------------ plebeus
def mercador():
    m = pessoa('mercador', PELES[0], CABELOS[1], barba=CABELOS[1], tunica='#efe3c2', saia='longa', barra='#2f5fa8', manto='#2f5fa8', braco=((35, 6), (62, 4)))
    b = mao(m, 'left_arm'); b.add([4.6, 12.4, -2], [2.8, 3.4, 2.8], '#8a5a30', 'cloth'); b.add([4.9, 15.4, -1.6], [2.2, .8, 2.2], OURO, 'metal'); return m   # bolsa de dracmas
def mercadora():
    m = pessoa('mercadora', PELES[3], CABELOS[2], 'coque', tunica='#e9b9a2', saia='longa', barra='#a3262a', mulher=True, braco=((48, 2), (48, 2))); b = m.bone('cesto', [0, 14, -7], 'body'); _cesto(b, 0, 13, -8, ['#c8372c', '#d99a2e', '#7a9e3a', '#c8372c', '#7a3f8f', '#d99a2e']); return m
def campones(): return pessoa('campones', PELES[1], CABELOS[0], barba=CABELOS[0], tunica='#b58a58', barra='#6b4423', chapeu='petaso', braco=((30, 6), (10, 4)))
def camponesa(): return pessoa('camponesa', PELES[0], CABELOS[0], 'longo', tunica='#a9c08a', saia='longa', barra='#efe8d6', mulher=True, chapeu='fita', braco=((8, 5), (22, 5)))
def pescador():
    m = pessoa('pescador', PELES[2], CABELOS[4], barba=CABELOS[4], tunica='#7f9db0', barra='#2d4a5e', chapeu='pilos', braco=((78, 2), (15, 5)))
    b = mao(m, 'right_arm', incl=52); b.add([-6.4, 9, -.4], [.8, 26, .8], '#7a5530', 'wood'); b.add([-6.15, 34.4, -.2], [.3, .3, 7], '#e8e4d8', 'flat'); return m
def oleiro():
    m = pessoa('oleiro', PELES[1], CABELOS[3], 'careca', barba=CABELOS[3], tunica='#c9a27a', barra='#8a3a22', avental='#8a5a3a', braco=((52, -4), (52, -4))); b = m.bone('vaso', [0, 13, -6], 'body')
    for y, r, c in ((13, 1.6, '#2a1a14'), (14, 2.6, '#b8623a'), (15, 3.4, '#b8623a'), (16.4, 3.4, '#2a1a14'), (17.6, 3.2, '#b8623a'), (19, 1.8, '#b8623a'), (20.4, 2.2, '#2a1a14')): b.add([-r, y, -7 - r], [2 * r, 1.4, 2 * r], c, 'flat', liso=True)
    return m
def filosofo():
    m = pessoa('filosofo', PELES[3], CABELOS[4], 'careca', barba='#d8d2c6', tunica='#f2ede0', saia='longa', barra='#7a3f8f', manto='#e6dfcd', braco=((95, 12), (40, 4)))
    b = mao(m, 'left_arm'); b.add([3, 12.4, -1.2], [6, 2.4, 2.4], '#efe0b4', 'cloth'); [b.add([x, 12.1, -1.5], [.8, 3, 3], COURO, 'wood') for x in (2.6, 8.6)]; return m
def sacerdotisa():
    m = pessoa('sacerdotisa', PELES[0], CABELOS[1], 'longo', tunica='#f6f1e4', saia='longa', barra=OURO, manto=None, cinto=OURO, mulher=True, chapeu='louros', braco=((60, -2), (60, -2))); b = m.bone('taca', [0, 15, -7], 'body'); b.add([-.8, 13, -8], [1.6, 2.4, 1.6], OURO, 'metal'); b.add([-2.6, 15.2, -9.8], [5.2, 1.8, 5.2], OURO, 'metal'); b.add([-1.2, 16.8, -8.4], [2.4, 2.6, 2.4], '#ffb84a', 'glow'); return m
def crianca(): return pessoa('crianca', PELES[3], CABELOS[2], tunica='#f0d58a', barra='#c8552c', braco=((-28, 8), (28, 8)), perna=(26, -26), escala=.58)
def ferreiro():
    m = pessoa('ferreiro', PELES[2], CABELOS[3], barba=CABELOS[3], tunica=None, musculo=True, braco=((70, 6), (20, 6)), avental='#4a3222'); b = m.bones[1]; b.add([-4.4, 6.4, -2.5], [8.8, 6.4, 5], '#6b4a30', 'cloth'); c = mao(m, 'right_arm', incl=30); A3.martelo(c, [-6, 13, 0], .55, baixo=6, cima=9); return m
def construtor():
    m = pessoa('construtor', PELES[1], CABELOS[1], barba=CABELOS[1], tunica='#d8c39a', barra='#7a4a22', chapeu='fita', braco=((100, 6), (10, 5))); c = mao(m, 'right_arm', incl=20); A3.martelo(c, [-6, 13, 0], .42, baixo=6, cima=9, cor='#8a5a30'); return m
def marinheiro(): return pessoa('marinheiro', PELES[1], CABELOS[0], tunica='#e8e2d0', barra='#1f4f7a', chapeu='pilos', braco=((20, 6), (-15, 6)), perna=(16, -16))
def ator():
    m = pessoa('ator', PELES[0], CABELOS[1], tunica='#8a2f6a', saia='longa', barra=OURO, manto='#d9a93a', braco=((110, 14), (70, 20))); h = next(b for b in m.bones if b.name == 'head')
    h.add([-4.2, 23.6, -5.2], [8.4, 9, 1], '#f2e6c8', 'flat', decor={'north': [(1, 3, 2, 2, '#1a1210'), (5, 3, 2, 2, '#1a1210'), (2, 6, 4, 2, '#1a1210'), (1, 5, 1, 2, '#1a1210'), (6, 5, 1, 2, '#1a1210')]}); return m
# ------------------------------------------------------------------------------------------------ guerreiros
def espartano(pose='guarda', nome='espartano', **k):
    bra = {'guarda': ((18, 8), (62, 14)), 'estoca': ((88, 4), (70, 12)), 'parado': ((8, 6), (38, 10)), 'aponta': ((96, 8), (12, 8))}[pose]; per = {'estoca': (30, -30)}.get(pose, (0, 0))
    o = dict(pele=PELES[1], cabelo=CABELOS[0], barba=CABELOS[0], tunica=CARMIM, barra=OURO, brava=True, chapeu='elmo', armadura=BRONZE, grevas=True, capa=CARMIM); o.update(k)
    m = pessoa(nome, braco=bra, perna=per, **o); return m
def armar(m, pose='guarda', escudo='bronze', figura='lambda'):
    if pose != 'aponta':
        l = mao(m, 'right_arm', 'lanca', incl=86 if pose == 'estoca' else 4); A3.lanca(l, [-6, 13, 0], .92, baixo=13, cima=20)
    a = next(b for b in m.bones if b.name == 'left_arm'); r = a.rotation; e = m.bone('escudo', [6, 14, 0], 'left_arm', rotation=[-r[0], 0, -r[2]]); AA.escudo(e, [6, 15, -2.6], 1.12, escudo, frente=-1); return m
def espartana():
    m = pessoa('espartana', PELES[0], CABELOS[2], 'longo', tunica=CARMIM, barra=OURO, mulher=True, armadura='#e9dfc4', grevas=True, brava=True, chapeu='fita', braco=((86, 4), (90, -6)), perna=(14, -14)); e = mao(m, 'left_arm'); A3.arco(e, [6, 13, 0], .9); return m
def capitao(): return espartano('aponta', 'capitao', chapeu='elmo_capitao', barba='#b9b2a6', cabelo='#b9b2a6')
def hoplita_atenas(): return armar(espartano('guarda', 'hoplita_atenas', chapeu='elmo_atenas', tunica='#2f5fa8', capa='#2f5fa8', armadura='#e6dcc0', barba=None), escudo='ferro')
# ------------------------------------------------------------------------------------------------ piratas
def pirata(v=0):
    m = pessoa('pirata' + ('_b' if v else ''), PELES[2 - v], CABELOS[3], barba=CABELOS[3] if not v else None, tunica=None if v else '#3b3a44', musculo=bool(v), barra='#8a2020' if not v else '#2a2a34', brava=True, chapeu='lenco', tapa_olho=bool(v), braco=((100, 10), (30, 14)), perna=(18, -18))
    if v: m.bones[1].add([-4.4, 6, -2.5], [8.8, 6.6, 5], '#2a2a34', 'cloth', decor={'all': [(0, 0, 9, 1, '#8a2020')]})
    c = mao(m, 'right_arm', incl=-20); (AA.falx if hasattr(AA, 'falx') else A3.espada)(c, [-6, 13, 0], .85, n='ferro') if hasattr(AA, 'falx') else A3.espada(c, [-6, 13, 0], .9); return m
def capitao_pirata():
    m = pessoa('capitao_pirata', PELES[1], CABELOS[3], 'longo', barba=CABELOS[3], tunica='#5a1420', barra=OURO, brava=True, armadura='#4a4038', capa='#1d1a22', tapa_olho=True, chapeu='fita', braco=((112, 12), (10, 10)), perna=(14, -14)); c = mao(m, 'right_arm', incl=-10); A3.espada(c, [-6, 13, 0], 1.05); return m


# ------------------------------------------------------------------------------------------------ aldeões do Minecraft com roupa grega
def aldeao(prof, tunica=LINHO, barra=CARMIM, manto=None, chapeu=None, cabelo=CABELOS[1], barba=None, avental=None, extra=None):
    """Mesmas proporções do aldeão do jogo (cabeça alta, narigão, braços cruzados), com roupa grega."""
    m = Model('geometry.olimpo.aldeao_' + prof, 128); pele = '#c69a78'
    m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 24, 0], 'root'); b.add([-4, 12, -3], [8, 12, 6], tunica, 'cloth', decor={'north': [(2, 0, 4, 1, pele)]})
    b.add([-4, 5, -3], [8, 13, 6], tunica, 'cloth', inflate=.5, decor={'all': [(0, 12, 8, 1, barra), (0, 10, 8, 1, barra)] + [(i, 11, 1, 1, barra) for i in range(0, 8, 2)]}); b.add([-4, 12.4, -3], [8, 1.4, 6], COURO, 'cloth', inflate=.7, decor={'north': [(3, 0, 2, 1, OURO)]})
    if manto:
        for i in range(6): b.add([-4.9 + i * 1.55, 13 + i * 1.65, -3.9], [2.2, 4, 7.8], manto, 'cloth', seed=i)
        b.add([-5, 5.6, -4], [10, 8.4, 8], manto, 'cloth', decor={'all': [(0, -1, 10, 1, barra)]}); b.add([3, 8, -4.5], [2.8, 16, 1.2], manto, 'cloth')
    if avental: b.add([-3.6, 5.4, -4.3], [7.2, 15, .8], avental, 'cloth', decor={'north': [(1, 8, 5, 1, COURO2)]})
    h = m.bone('head', [0, 24, 0], 'root'); h.add([-4, 24, -4], [8, 10, 8], pele, 'pele', decor={'north': [(1, 5, 2, 1, '#f4f0e8'), (5, 5, 2, 1, '#f4f0e8'), (2, 5, 1, 1, '#3f7a3a'), (5, 5, 1, 1, '#3f7a3a'), (1, 4, 6, 1, cabelo), (2, 8, 4, 1, '#8a5a48')]})
    m.bone('nose', [0, 26, 0], 'head').add([-1, 23, -6], [2, 4, 2], pele, 'pele')
    if cabelo and chapeu != 'pilos': h.add([-4, 31.4, -4], [8, 2.8, 8], cabelo, 'fur', inflate=.4); h.add([-4, 26, .6], [8, 6, 3.4], cabelo, 'fur', inflate=.4); [h.add([x, 31.2 + (i % 2) * .5, -4.7], [2.1, 1.5, .9], cabelo, 'fur', seed=i) for i, x in enumerate((-4.3, -2.2, -.1, 2.1))]
    if barba: h.add([-4, 23.4, -4.6], [8, 2.4, 1.4], barba, 'fur'); h.add([-2.6, 21.8, -4.7], [5.2, 2, 1.5], barba, 'fur')
    if chapeu == 'petaso': h.add([-7.5, 33, -7.5], [15, 1, 15], PALHA, 'cloth', decor={'up': [(i, 0, 1, 15, '#c49f4c') for i in range(1, 15, 3)]}); h.add([-3.6, 34, -3.6], [7.2, 2.6, 7.2], PALHA, 'cloth', decor={'all': [(0, 2, 8, 1, CARMIM)]})
    if chapeu == 'pilos': h.add([-4, 31.4, -4], [8, 3, 8], '#8a6a48', 'cloth', inflate=.55); h.add([-3, 34.8, -3], [6, 2, 6], '#8a6a48', 'cloth'); h.add([-1.6, 36.6, -1.6], [3.2, 1.4, 3.2], '#8a6a48', 'cloth')
    if chapeu == 'louros':
        for i in range(9): a = math.radians(-120 + i * 30); x, z = math.sin(a) * 4.7, math.cos(a) * 4.7; h.add([x - .9, 31.4 + (i % 2) * .7, z - .9], [1.8, 1.5, 1.8], '#5f8f3a' if i % 3 else OURO, 'cloth', seed=i)
    if chapeu == 'fita': h.add([-4, 31, -4], [8, 1.2, 8], barra, 'cloth', inflate=.6)
    a = m.bone('arms', [0, 22, 0], 'root', rotation=[-43, 0, 0])
    for x in (-8, 4): a.add([x, 16, -2], [4, 8, 4], tunica, 'cloth', decor={'all': [(0, 6, 4, 1, barra)]})
    a.add([-4, 16, -2], [8, 4, 4], tunica, 'cloth', decor={'all': [(3, 1, 2, 2, pele)]})
    for lado, x in (('leg0', -4), ('leg1', 0)): l = m.bone(lado, [x + 2, 12, 0], 'root'); l.add([x, 0, -2], [4, 12, 4], pele, 'pele', inflate=-.05); l.add([x, 0, -2.4], [4, 1.1, 4.8], COURO, 'cloth', inflate=.12); l.add([x, 2.2, -2], [4, .8, 4], COURO, 'cloth', inflate=.18)
    if extra: extra(m, a, b)
    return m
def _ex(tipo):
    def f(m, a, b):
        k = m.bone('coisa', [0, 16, -5], 'body')
        if tipo == 'trigo': [k.add([-3 + i * 1.2, 14 + (i % 2), -8.6], [.7, 9, .7], '#dcb84e', 'fur', seed=i) for i in range(6)]
        if tipo == 'peixe': k.add([-5, 15, -9], [10, 3, 2.2], '#8fb0c4', 'scales'); k.add([4.6, 14.4, -8.6], [2, 4.2, 1.2], '#6f94aa', 'scales')
        if tipo == 'rolo': k.add([-4, 15, -9.4], [8, 2.4, 2.4], '#efe0b4', 'cloth'); [k.add([x, 14.6, -9.8], [1, 3.2, 3.2], COURO, 'wood') for x in (-4.6, 3.6)]
        if tipo == 'mapa': k.add([-5, 13.6, -9], [10, 7.4, .5], '#e8d6a0', 'cloth', decor={'north': [(2, 2, 3, 2, '#7a9e3a'), (6, 3, 2, 2, '#4a86b4'), (4, 5, 1, 1, '#c8372c')]})
        if tipo == 'martelo': k.add([-1, 11, -9], [1.2, 9, 1.2], '#7a5530', 'wood'); k.add([-3, 19, -9.8], [5.2, 2.8, 2.8], '#6d7078', 'metal')
        if tipo == 'la': k.add([-4, 14.6, -10], [8, 4.6, 4.6], '#f4f0e6', 'fur')
        if tipo == 'arco': A3.arco(k, [0, 17, -8.4], .8, plano='x')
        if tipo == 'pao': k.add([-4, 15, -9], [8, 2.6, 3], '#c98f4a', 'flat'); k.add([-3, 17.2, -8.6], [6, 1.4, 2.4], '#dca860', 'flat')
    return f
ALDEOES = {
    'fazendeiro': ('Fazendeiro', dict(tunica='#c9a870', barra='#6b8f3a', chapeu='petaso', extra=_ex('trigo'))), 'pescador': ('Pescador', dict(tunica='#8fb0c0', barra='#24506e', chapeu='pilos', extra=_ex('peixe'))),
    'bibliotecario': ('Bibliotecário', dict(tunica='#f2ede0', barra='#7a3f8f', manto='#cdb8dc', barba='#cfc8ba', cabelo='#cfc8ba', extra=_ex('rolo'))), 'sacerdote': ('Clérigo', dict(tunica='#f6f1e4', barra=OURO, manto='#8a3f9a', chapeu='louros')),
    'cartografo': ('Cartógrafo', dict(tunica='#efe3c2', barra='#2f5fa8', manto='#3f78b8', extra=_ex('mapa'))), 'armeiro': ('Armeiro', dict(tunica='#b98a64', barra='#5a2a1a', avental='#4a3222', barba=CABELOS[3], cabelo=CABELOS[3], extra=_ex('martelo'))),
    'pastor': ('Pastor', dict(tunica='#d8cfb8', barra='#7a5a38', manto='#efe9da', chapeu='fita', extra=_ex('la'))), 'flecheiro': ('Flecheiro', dict(tunica='#7f9a5a', barra='#e6dcc0', chapeu='fita', extra=_ex('arco'))),
}
POVO = {'mercador': mercador, 'mercadora': mercadora, 'campones': campones, 'camponesa': camponesa, 'pescador': pescador, 'oleiro': oleiro, 'filosofo': filosofo, 'sacerdotisa': sacerdotisa, 'crianca': crianca, 'ferreiro': ferreiro, 'construtor': construtor, 'marinheiro': marinheiro, 'ator': ator,
        'espartano': lambda: armar(espartano('guarda')), 'espartano_estoca': lambda: armar(espartano('estoca', 'espartano_estoca'), 'estoca'), 'espartano_parado': lambda: armar(espartano('parado', 'espartano_parado'), 'parado'), 'espartana': espartana, 'capitao': lambda: armar(capitao(), 'aponta'), 'hoplita_atenas': hoplita_atenas, 'pirata': pirata, 'pirata_b': lambda: pirata(1), 'capitao_pirata': capitao_pirata,
        **{'aldeao_' + k: (lambda k=k, o=o: aldeao(k, **o)) for k, (_, o) in ALDEOES.items()}}
