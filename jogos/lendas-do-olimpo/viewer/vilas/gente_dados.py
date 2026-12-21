import sys, json, io, base64; sys.path.insert(0,'/tmp/claude-0/s/384451243362/scratchpad/olimpo/gen')
import models_povo as M
D={}
def poe(n,m):
    g,i=m.build(); f=io.BytesIO(); i.save(f,'PNG'); D[n]={'geo':g,'tex':'data:image/png;base64,'+base64.b64encode(f.getvalue()).decode(),'anims':{},'esc':getattr(m,'humano',{}).get('escala',1)}
for n,f in M.POVO.items(): poe(n,f())
try:
    import models_barcos as B
    for n,f in B.BARCOS.items(): poe(n,f())
except ImportError: pass
import models as MM
for n in ('automato','sombra','aracne','feiticeira','centauro'): poe('m_'+n, (lambda r: r[0] if isinstance(r, tuple) else r)(MM.ALL[n]()))   # monstros do add-on, para a cena da defesa
open('gente_dados.js','w').write('window.DATA='+json.dumps(D)+';'); print(len(D), {k:v['geo']['minecraft:geometry'][0]['description']['texture_height'] for k,v in D.items()})
