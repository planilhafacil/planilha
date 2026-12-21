import base64, sys
sys.path.insert(0,'../olimpo/gen')
import armas_arena_pacote as P
CSS='''*{box-sizing:border-box;margin:0}body{width:1080px;background:#1c2431;font-family:"DejaVu Sans",sans-serif;color:#f4ecd8;padding:0 28px 34px}
.greca{height:16px;margin:0 -28px;background:repeating-linear-gradient(90deg,#e2b43c 0 6px,transparent 6px 12px,#e2b43c 12px 18px,transparent 18px 30px),#8c1f1c;border-top:3px solid #e2b43c;border-bottom:3px solid #e2b43c}
h1{font-family:"DejaVu Serif",serif;font-size:50px;color:#f3cf63;text-align:center;margin:26px 0 6px}.sub{text-align:center;font-size:25px;color:#d6dbe6;margin-bottom:22px;line-height:1.35}
img.px{image-rendering:pixelated}'''
def page(body,css): return f'<!doctype html><meta charset="utf-8"><style>{CSS}{css}</style><body><div class="greca"></div>{body}</body>'
DANO={'lanca':7,'xifos':6,'escudo':4,'machado':7,'clava':7,'falx':7,'tridente':7,'rede':2,'dardos':4,'machadinha':6}
TIPO={'lanca':'Espartana','xifos':'Espartana','escudo':'Espartano','machado':'Bárbaro','clava':'Bárbara','falx':'Bárbara','tridente':'Gladiador','rede':'Gladiador','dardos':'Arremesso','machadinha':'Arremesso'}
CT={'Espartana':'#b8322c','Espartano':'#b8322c','Bárbaro':'#7a5230','Bárbara':'#7a5230','Gladiador':'#2f6a8c','Arremesso':'#4e7a36'}
NIV=[('BRONZE','Onda 5','dano normal','#c58a45'),('FERRO','Onda 10','+2 de dano','#b8bcc4'),('CAMPEÃ','Onda 15','+4 de dano','#e0524c'),('LENDÁRIA','Onda 20','+6 e brilho','#f3cf63')]
# ---------- 1) as armas
css='''.g{display:grid;grid-template-columns:212px repeat(4,1fr);gap:8px}.h{background:#2b3547;border-radius:10px;padding:12px 4px;text-align:center}.h b{display:block;font-size:26px}.h i{display:block;font-style:normal;font-size:22px;margin:3px 0}.h span{font-size:20px;color:#d6dbe6}
.n{background:#2b3547;border-radius:10px;padding:12px;display:flex;flex-direction:column;justify-content:center}.n b{font-size:25px;line-height:1.15}.n em{font-style:normal;font-size:18px;border-radius:6px;padding:3px 9px;align-self:flex-start;margin-top:9px}
.c{height:172px;border-radius:10px;background:linear-gradient(#7d8ba1,#5b6980);position:relative;overflow:hidden}.c div{position:absolute;inset:4px 4px 4px 4px;background-image:url(armas.png);background-size:400% 1000%}
.c img{position:absolute;left:6px;bottom:6px;width:48px;height:48px;background:#8b8b8b;border:2px solid #44505f;border-radius:4px}.c span{position:absolute;right:7px;bottom:5px;font-size:20px;font-weight:700;background:rgba(20,26,36,.72);border-radius:6px;padding:2px 8px}
h2{font-family:"DejaVu Serif",serif;font-size:34px;color:#f3cf63;margin:28px 0 12px;text-align:center}.m{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.m img{width:100%;border-radius:10px;display:block}
.nota{background:#2b3547;border-left:6px solid #e2b43c;border-radius:8px;padding:14px 18px;font-size:23px;line-height:1.4;margin-top:16px}'''
b='<h1>Armas da Arena</h1><div class="sub">10 armas em 4 níveis. Cada chefão vencido na Arena põe uma arma no baú.</div><div class="g"><div></div>'
for a,o,d,c in NIV: b+=f'<div class="h"><b style="color:{c}">{a}</b><i>{o}</i><span>{d}</span></div>'
for i,a in enumerate(P.ARMAS):
    t=TIPO[a]; b+=f'<div class="n"><b>{P.NOME[a]}</b><em style="background:{CT[t]}">{t}</em></div>'
    for j,n in enumerate(P.NIVEIS):
        b+=f'<div class="c"><div style="background-position:{j/3*100:.3f}% {i/9*100:.3f}%"></div><img class="px" src="ic/{a}_{n}.png"><span>⚔ {DANO[a]+2*j}</span></div>'
b+='</div><h2>Na mão do jogador</h2><div class="m">'+''.join(f'<img src="M_{i}.png">' for i in range(6))+'</div>'
b+='<div class="nota">O número é o dano de um golpe normal. As armas dos deuses dão de 12 a 13. A arma do baú é sorteada entre as 10. Os chefões da Arena <b>não soltam mais</b> as armas deles (essas continuam só nos covis e templos).</div>'
open('p1.html','w').write(page(b,css))
# ---------- 2) golpes
G=[('lanca','Arremesso que volta','Voa até 20 blocos, acerta quem estiver no caminho e volta para a sua mão.','6 s'),
('xifos','Investida','Você avança 5 blocos num piscar de olhos e corta quem estiver na frente.','5 s'),
('escudo','Carga do escudo','Corre empurrando todo mundo para trás. Na segunda mão, tira 25% do dano que você leva.','7 s'),
('machado','Giro','Gira o machado e acerta todos os monstros em volta.','7 s'),
('clava','Pancada no chão','O chão treme e os monstros perto ficam tontos por 2 segundos.','8 s'),
('falx','Corte que sangra','O monstro continua perdendo vida por 5 segundos.','6 s'),
('tridente','Puxão','Fisga um monstro a até 8 blocos e puxa ele para perto.','6 s'),
('rede','Prende na rede','O monstro fica preso: 3&nbsp;s (Bronze), 4&nbsp;s, 5&nbsp;s e 6&nbsp;s (Lendária). Chefão só fica lento.','10 s'),
('dardos','Três de uma vez','Joga 3 dardos abertos em leque. Não acabam: voltam para a mão.','3 s'),
('machadinha','Ricochete','Voa girando, bate no primeiro monstro, pula para o segundo e volta.','4 s')]
css='''.g{display:grid;grid-template-columns:1fr 1fr;gap:16px}.p{background:#2b3547;border-radius:14px;overflow:hidden}.p>img{width:100%;display:block}.t{padding:12px 16px 16px}.t .l{display:flex;align-items:center;gap:12px}.t .l img{width:52px;height:52px}
.t b{font-size:27px;color:#f3cf63;line-height:1.1}.t i{display:block;font-style:normal;font-size:20px;color:#b9c3d4;margin-top:3px}.t p{font-size:23px;line-height:1.36;margin-top:10px}.t u{text-decoration:none;display:inline-block;margin-top:10px;font-size:19px;background:#3b485e;border-radius:6px;padding:4px 10px}'''
b='<h1>Golpes especiais</h1><div class="sub">Segure o botão de <b>usar</b> com a arma na mão. Depois ela descansa alguns segundos.</div><div class="g">'
for i,(a,t,d,r) in enumerate(G):
    n=('campea','lendaria','campea','ferro','bronze','campea','lendaria','bronze','ferro','campea')[i]
    b+=f'<div class="p"><img src="G_{i}.png"><div class="t"><div class="l"><img class="px" src="ic/{a}_{n}.png"><div><b>{t}</b><i>{P.NOME[a]}</i></div></div><p>{d}</p><u>Descanso: {r}</u></div></div>'
open('p2.html','w').write(page(b+'</div>',css))
# ---------- 3) sandálias
css+='''.top{display:grid;grid-template-columns:600px 1fr;gap:16px;margin-bottom:16px}.top>img{width:100%;height:426px;object-fit:cover;border-radius:14px;display:block}.r{background:#2b3547;border-radius:14px;padding:16px;text-align:center}.r h3{font-size:27px;color:#f3cf63;margin-bottom:12px}
.mesa{display:grid;grid-template-columns:repeat(3,84px);gap:6px;justify-content:center;background:#c6c6c6;padding:10px;border-radius:8px;width:276px;margin:0 auto}.mesa div{width:84px;height:84px;background:#8b8b8b;border:3px solid;border-color:#373737 #fff #fff #373737;display:flex;align-items:center;justify-content:center}.mesa img{width:64px;height:64px}
.r p{font-size:21px;line-height:1.4;margin-top:12px}.tela{position:relative}.tela>img{width:100%;display:block}.bar{position:absolute;left:0;right:0;bottom:16px;text-align:center;font-size:23px;text-shadow:2px 2px 0 #222;font-weight:700}.bar span{color:#7ae8ff}.bar s{color:#59636f;text-decoration:none}
.nota{background:#2b3547;border-left:6px solid #e2b43c;border-radius:8px;padding:14px 18px;font-size:23px;line-height:1.4;margin-top:16px}'''
rec=['pena','ouro','pena','ouro','adamante','ouro','pena','ouro','pena']
b='<h1>Sandálias Aladas</h1><div class="sub">Qualquer jogador pode usar, com ou sem a graça de Hermes.</div><div class="top"><img src="G_10.png"><div class="r"><h3>Receita</h3><div class="mesa">'
b+=''.join(f'<div><img class="px" src="ic/{x}.png"></div>' for x in rec)+'</div><p>4 penas + 4 lingotes de ouro<br>+ 1 Adamante</p></div></div><div class="g">'
S=[('Corrida leve','Você anda e corre 20% mais rápido.',None),('Pulo duplo','No ar, pule de novo: as asas dão mais um impulso.',None),
('Queda macia','Nenhum dano de queda. As asas seguram você perto do chão.',None),('Voo curto','Segure o pulo no ar para voar até 5 segundos. A barra enche de novo no chão.',1)]
for i,(t,d,bar) in enumerate(S):
    b+=f'<div class="p"><div class="tela"><img src="G_{11+i}.png">'+('<div class="bar">Asas <span>▮▮▮▮▮▮▮</span><s>▮▮▮</s> 3,5 s</div>' if bar else '')+f'</div><div class="t"><b>{t}</b><p>{d}</p></div></div>'
b+='</div><div class="nota">Protegem como botas de ouro e ficam nos pés, então não dá para usar junto com outras botas. A graça de Hermes continua mais forte: voa sem limite de tempo e bem mais rápido.</div>'
open('p3.html','w').write(page(b,css))
