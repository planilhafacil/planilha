"""Lista de quadros para conferir os movimentos, a primeira pessoa e as armas voando.
uso: python3 dados_sim.py data_jogador.js; python3 movimentos.py; TAM=300x300 node fotos.cjs m_ @mov.json"""
import json
Q = []
def m(nome,ts,main=None,off=None,cam=[60,30,-46,0,16,0,44],**k):
    for t in ts: Q.append(dict(main=main,off=off,mov=[nome,t],cam=cam,tag=f'{nome} {t}',**k))
m('bote',[.08,.16,.3,.42,.55],'arena_xifos_campea')
m('lancar_rede',[.1,.2,.25,.3,.48],'arena_rede_bronze')
m('arremesso_curto',[.05,.1,.15,.2,.32],'arena_machadinha_campea')
m('esmaga',[.08,.13,.19,.3,.42],'arena_clava_bronze')
m('arremesso',[.1,.2,.26,.3,.48],'arena_lanca_ferro')
m('pulo_duplo',[.04,.08,.14,.2,.36],None,sandalias=1,j=[0,14,0],asa=[45,-20])
m('voar',[.3],None,sandalias=1,j=[0,14,0],asa=[45,-20])
m('voar',[.3],None,sandalias=1,j=[0,14,0],asa=[25,-5],cam=[-40,40,60,0,24,0,44])
m('corte',[.17],'arena_machadinha_ferro'); m('volta',[.17],'arena_falx_ferro'); m('forte',[.19],'arena_falx_ferro')

def m(nome,ts,main=None,off=None,cam=[60,30,-46,0,16,0,44],**k):
    for t in ts: Q.append(dict(main=main,off=off,mov=[nome,t],cam=cam,tag=f'{nome} {t}',**k))
m('pulo_duplo',[.08,.14,.2,.36],None,sandalias=1,j=[0,10,0],asa=[45,-20],cam=[56,34,-52,0,26,0,50])
m('voar',[.3],None,sandalias=1,j=[0,10,0],asa=[10,10],cam=[56,34,-52,0,26,0,50])
for n,ts,w in [('bote',[.1,.2,.4],'arena_xifos_campea'),('corte_largo',[.12,.2,.3],'arena_falx_ferro'),('giro_machado',[.14,.3,.42],'arena_machado_bronze'),
  ('puxao',[.1,.25,.45],'arena_tridente_lendaria'),('lancar_rede',[.1,.22,.32],'arena_rede_bronze'),('arremesso_curto',[.06,.15,.22],'arena_machadinha_campea'),('arremesso',[.1,.2,.32],'arena_lanca_ferro')]:
    m(n,ts,w,fp=1)
m('carga',[.1,.3],'arena_escudo_campea',fp=1)
m('carga',[.3],'arena_xifos_campea','arena_escudo_campea',fp=1)
m('esmaga',[.1,.25],'arena_clava_bronze',fp=1)

def m(nome,ts,main=None,cam=[60,30,-46,0,16,0,44],**k):
    for t in ts: Q.append(dict(main=main,mov=[nome,t],cam=cam,tag=f'{nome} {t}',**k))
P=dict(sandalias=1,j=[0,10,0],asa=[45,-20],cam=[56,34,-52,0,26,0,50])
m('pulo_duplo',[.08,.14,.2,.36,.48],None,**P)
def v(mod,tag,cam,pose=None,**k): Q.append(dict(main=None,cam=cam,tag=tag,j=[0,0,60],ex=[dict(m=mod,pose=pose or {},**k)]))
c=[34,20,-26,0,8,0,50]
for n in ['bronze','campea','lendaria']: v(f'voa_lanca_{n}',f'lanca {n}',c)
v('voa_lanca_campea','lanca incl 30',c,{'giro':[30,0,0]})
v('voa_lanca_campea','lanca incl -30',c,{'giro':[-30,0,0]})
for n in ['bronze','lendaria']: v(f'voa_dardo_{n}',f'dardo {n}',c)
for r in [0,90,200]: v('voa_machadinha_campea',f'machadinha roda {r}',c,{'roda':[r,0,0]})
c=[44,30,-40,0,14,0,55]
v('voa_rede_campea','rede voando -60',c,{'giro':[-60,0,0]}); v('voa_rede_campea','rede voando 60',c,{'giro':[60,0,0]}); v('voa_rede_lendaria','rede caida 0',c)
for i,(mob,s) in enumerate([('hoplita',1.15),('minotauro',1.7)]):
    Q.append(dict(main=None,cam=[60,40,-60,0,20,0,50],tag=f'rede no {mob} x{s}',j=[0,0,80],ex=[dict(m=mob),dict(m='voa_rede_bronze',s=s)]))
json.dump(Q, open('mov.json', 'w')); print(len(Q))
