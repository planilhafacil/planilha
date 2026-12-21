import json
def mon(m, z, x=0, ry=180, **k): return dict(m=m, x=x, z=z, ry=ry, sombra=k.pop('sombra', 7), **k)
CAM = [92, 34, 6, 0, 15, -8, 42]
DOR = '#c80000'
Q = []
def q(**k): k.setdefault('cam', CAM); Q.append(k)
AND = {'rightleg': [-28, 0, 0], 'leftleg': [28, 0, 0]}
# 1 lança: arremesso e volta
q(cam=[104, 34, 10, 0, 20, -4, 42], j=[0, 0, 34], pose={'rightarm': [-75, 0, 0], 'leftarm': [35, 0, -8], **AND}, ex=[
    mon('satiro_bruto', -42), dict(m='lanca_campea', x=4, y=27, z=-4, rx=-92),
    dict(linha=[[4, 26, 32], [4, 27, 14]], cor='#ffffff', op=.55, r=.5), dict(linha=[[5.4, 25, 30], [5.4, 25.6, 12]], cor='#ffffff', op=.4, r=.3), dict(linha=[[2.6, 28, 30], [2.6, 28.4, 10]], cor='#ffffff', op=.4, r=.3),
    dict(linha=[[2, 36, -36], [2, 47, -16], [2, 48, 8], [2, 36, 27]], cor='#ffd84a', traco=1, n=13, r=.55, seta=1)])
# 2 espada espartana: investida
q(main='arena_xifos_lendaria', j=[0, 0, 8], pose={'rightarm': [-95, 0, 0], 'rightitem': [125, 0, 0], 'leftarm': [40, 0, -8], 'rightleg': [-38, 0, 0], 'leftleg': [38, 0, 0]}, ex=[
    dict(fantasma=[0, 0, 26], op=.42), dict(fantasma=[0, 0, 42], op=.24), mon('guerreiro_tartaro', -26, tinta=DOR),
    dict(linha=[[7, 22, 50], [7, 22, 18]], cor='#fff4b4', op=.6, r=.4), dict(linha=[[7, 12, 54], [7, 12, 16]], cor='#fff4b4', op=.5, r=.3), dict(linha=[[7, 5, 48], [7, 5, 20]], cor='#fff4b4', op=.5, r=.3),
    dict(pts=16, x=5, y=16, z=-19, raio=5, alto=9, cor=['#fff4b4', '#ffd84a', '#ffffff'], tam=1.3)])
# 3 escudo: carga
q(off='arena_escudo_campea', sneak=1, cam=[-84, 40, -26, 0, 15, -8, 44], j=[0, 0, 22], pose={'leftarm': [-70, 30, 0], 'rightarm': [30, 0, 0], **AND}, ex=[
    mon('satiro', -28, y=9, ry=180, rx=28, tinta=DOR, x=6), mon('hoplita', -40, x=26, y=7, ry=170, rx=24),
    dict(corte=[14, 20, 200, 340], x=0, y=16, z=6, rx=90, cor='#ffe9a8', op=.6),
    dict(pts=26, x=0, y=0, z=30, raio=12, alto=7, cor=['#e8d4a0', '#d8c08a', '#f4e6c0'], tam=2.4, op=.75),
    dict(linha=[[-4, 24, 2], [-6, 28, -14]], cor='#ffffff', op=.55, r=.4), dict(linha=[[8, 24, 0], [10, 29, -16]], cor='#ffffff', op=.55, r=.4), dict(linha=[[0, 8, 0], [0, 10, -14]], cor='#ffffff', op=.55, r=.4)])
# 4 machado: giro
q(main='arena_machado_ferro', cam=[84, 58, 34, 0, 12, -2, 44], j=[0, 0, 0], jry=-70, pose={'rightarm': [-80, 0, 30], 'rightitem': [120, 0, 0], 'leftarm': [-30, 0, -20], 'rightleg': [-15, 0, 6], 'leftleg': [15, 0, -6]}, ex=[
    mon('sombra_guerreiro', -34, tinta=DOR), mon('satiro', -4, x=-38, ry=90, tinta=DOR), mon('guerreiro_tartaro', 36, ry=0, x=-6, tinta=DOR),
    dict(corte=[14, 29, -30, 310], y=19, rx=-90, cor='#9fd4ff', op=.72)])
# 5 clava: atordoa
q(main='arena_clava_bronze', cam=[128, 46, 10, 0, 27, -8, 40], j=[0, 0, 14], pose={'rightarm': [-55, 0, 0], 'rightitem': [120, 0, 0], 'leftarm': [25, 0, -6], **AND}, ex=[
    mon('minotauro', -30, rz=7, rx=-6, sombra=12), dict(estrelas=6, x=0, y=60, z=-32, raio=13, s=1.4),
    dict(anel=16, z=-14, cor='#fff0c0', op=.85, r=.8), dict(anel=24, z=-14, cor='#fff0c0', op=.45, r=.6),
    dict(pts=24, z=-14, raio=18, borda=1, alto=5, cor=['#e8d4a0', '#c8a868', '#f4e6c0'], tam=2)], )
# 6 espada curva: sangra
q(main='arena_falx_campea', j=[0, 0, 16], pose={'rightarm': [-60, 0, 0], 'rightitem': [70, 0, 0], 'leftarm': [30, 0, -8], **AND}, ex=[
    mon('satiro_bruto', -22, tinta=DOR), dict(corte=[20, 27, -45, 75], x=8, y=20, z=9, ry=90, cor='#ff5a3a', op=.8),
    dict(pts=22, x=6, y=2, z=-20, raio=7, alto=22, cor=['#c81414', '#8a0c0c', '#ff3a20'], tam=1.3),
    dict(pts=12, x=6, y=.3, z=-22, raio=9, alto=.3, cor=['#a01010', '#7a0a0a'], tam=1.8)])
# 7 tridente: puxão
q(main='arena_tridente_lendaria', j=[0, 0, 26], pose={'rightarm': [-70, 0, 0], 'rightitem': [125, 0, 0], 'leftarm': [-55, 10, 10], 'rightleg': [22, 0, 0], 'leftleg': [-22, 0, 0]}, ex=[
    mon('hoplita', -22, y=1.5, rx=14, tinta=DOR), mon('hoplita', -52, op=.28, sombra=0) ,
    dict(linha=[[8, 6, -56], [8, 6, -28]], cor='#ffd84a', r=.9, seta=1), dict(linha=[[8, 24, -56], [8, 24, -28]], cor='#ffd84a', r=.9, seta=1),
    dict(pts=22, z=-34, raio=11, alto=4, cor=['#e8d4a0', '#d8c08a'], tam=2.2)])
# 8 rede: prende
q(j=[0, 0, 32], pose={'rightarm': [-80, -10, 0], 'leftarm': [-50, 20, 0], **AND}, ex=[
    mon('satiro_bruto', -26, sombra=17), dict(m='rede_aberta_bronze', z=-26, s=1.45),
    dict(linha=[[5, 22, 21], [5, 22, 8], [4, 28, -8], [1, 39, -26]], cor='#c2a878', r=.45)])
# 9 dardos: três de uma vez
q(j=[0, 0, 38], cam=[100, 46, 20, 0, 14, -5, 44], pose={'rightarm': [-95, 0, 0], 'leftarm': [30, 0, -8], **AND}, ex=[
    mon('satiro', -40, x=-26), mon('guerreiro_tartaro', -44, x=2), mon('sombra_guerreiro', -34, x=30, ry=170)] + [
    dict(m='dardo_ferro', x=x, y=23, z=-8, rx=-90, ry=r, s=1.25) for x, r in ((-13, 20), (4, 0), (19, -20))] + [
    dict(linha=[[4, 23, 30], [x0, 23, 6]], cor='#ffffff', op=.5, r=.35) for x0 in (-8, 4, 14)])
# 10 machadinha: ricochete
q(j=[0, 0, 40], cam=[100, 46, 14, 0, 14, -4, 44], pose={'rightarm': [-100, 0, 0], 'leftarm': [30, 0, -8], **AND}, ex=[
    mon('satiro', -8, x=-20, tinta=DOR, ry=160), mon('satiro_bruto', -46, x=12), dict(m='machadinha_campea', x=2, y=27, z=-28, rx=-60, ry=14, s=1.3),
    dict(linha=[[5, 26, 32], [-4, 28, 14], [-15, 24, -2]], cor='#ffd84a', traco=1, n=9, r=.5),
    dict(linha=[[-14, 24, -4], [-6, 28, -16], [0, 27, -24]], cor='#ffd84a', traco=1, n=6, r=.5),
    dict(pts=14, x=-15, y=20, z=-2, raio=5, alto=8, cor=['#fff4b4', '#ffffff', '#ffd84a'], tam=1.3),
    dict(corte=[7, 10, 20, 200], x=2, y=26, z=-28, ry=100, cor='#ffffff', op=.45)])
# Sandálias Aladas
AL = dict(sandalias=1, sneak=0)
PEN = ['#ffffff', '#e4eaf0', '#f6f4ec']
q(cam=[-26, 13, -27, -1, 7.5, 0, 34], ex=[], **AL)
q(cam=[88, 26, 16, 0, 14, 2, 40], j=[0, 0, -8], jrx=0, asa=[12, 0], pose={'rightleg': [-48, 0, 0], 'leftleg': [48, 0, 0], 'rightarm': [50, 0, 0], 'leftarm': [-50, 0, 0]}, ex=[
    dict(fantasma=[0, 0, 14], op=.28), dict(fantasma=[0, 0, 34], op=.15)] + [dict(linha=[[6, y, 56], [6, y, 6 + y % 7]], cor='#ffffff', op=.6, r=.4) for y in (4, 11, 19, 27)] + [
    dict(pts=16, z=8, y=0, raio=8, alto=5, cor=['#e8d4a0', '#d8c08a'], tam=2), dict(pts=8, z=14, y=3, raio=9, alto=8, cor=PEN, tam=1.6)], **AL)
q(cam=[128, 46, 10, 0, 42, -2, 42], j=[0, 38, -12], asa=[45, -20], pose={'rightleg': [-35, 0, 0], 'leftleg': [30, 0, 0], 'rightarm': [-150, 0, 10], 'leftarm': [-140, 0, -10]}, ex=[
    dict(anel=9, y=30, z=-8, cor='#ffffff', op=.85, r=.7), dict(anel=14, y=29, z=-8, cor='#dff0ff', op=.45, r=.5), dict(pts=22, y=22, z=-8, raio=12, borda=1, alto=9, cor=PEN, tam=1.8),
    dict(linha=[[0, 1, 44], [0, 24, 28], [0, 32, 14], [0, 28, 2]], cor='#ffd84a', traco=1, n=11, r=.5), dict(linha=[[0, 30, -4], [0, 60, -20], [0, 72, -34], [0, 62, -50]], cor='#ffd84a', traco=1, n=11, r=.5, seta=1)], **AL)
q(cam=[96, 34, 12, 0, 26, -2, 42], j=[0, 2.5, 0], asa=[50, -10], pose={'rightleg': [-20, 0, 8], 'leftleg': [12, 0, -8], 'rightarm': [0, 0, 55], 'leftarm': [0, 0, -55]}, ex=[
    dict(anel=15, z=0, cor='#ffffff', op=.7, r=.6), dict(pts=26, y=1, raio=16, borda=1, alto=7, cor=PEN, tam=1.8),
    dict(linha=[[9, 78, 3], [9, 48, 3]], cor='#ffffff', op=.6, r=.5), dict(linha=[[-6, 74, -4], [-6, 44, -4]], cor='#ffffff', op=.6, r=.5), dict(linha=[[0, 80, -10], [0, 52, -10]], cor='#ffffff', op=.5, r=.4)], **AL)
q(cam=[100, 62, -46, 0, 58, 0, 42], j=[0, 46, 4], jrx=0, asa=[55, -25], pose={'body': [0, 0, 0], 'rightleg': [30, 0, 3], 'leftleg': [48, 0, -3], 'rightarm': [-60, 0, 25], 'leftarm': [-25, 0, -45]}, ex=[
    dict(pts=26, y=34, z=26, raio=16, alto=14, cor=PEN, tam=1.6), dict(linha=[[5, 52, 62], [5, 50, 22]], cor='#ffffff', op=.5, r=.5), dict(linha=[[-5, 60, 66], [-5, 58, 24]], cor='#ffffff', op=.5, r=.4), dict(linha=[[0, 72, 60], [0, 70, 20]], cor='#ffffff', op=.4, r=.4)], **AL)
json.dump(Q, open('golpes.json', 'w'))
