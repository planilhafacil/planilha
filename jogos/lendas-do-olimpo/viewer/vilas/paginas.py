# monta as páginas da prévia (HTML -> foto)
CSS='''*{box-sizing:border-box;margin:0}body{width:1080px;background:#1c2431;font-family:"DejaVu Sans",sans-serif;color:#f4ecd8;padding:0 28px 34px}
.greca{height:16px;margin:0 -28px;background:repeating-linear-gradient(90deg,#e2b43c 0 6px,transparent 6px 12px,#e2b43c 12px 18px,transparent 18px 30px),#8c1f1c;border-top:3px solid #e2b43c;border-bottom:3px solid #e2b43c}
h1{font-family:"DejaVu Serif",serif;font-size:50px;color:#f3cf63;text-align:center;margin:24px 0 6px}.sub{text-align:center;font-size:25px;color:#d6dbe6;margin-bottom:20px;line-height:1.35}
h2{font-family:"DejaVu Serif",serif;font-size:34px;color:#f3cf63;margin:26px 0 10px;text-align:center}
img{display:block;width:100%;border-radius:10px}.px{image-rendering:pixelated}.d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.f{position:relative}.f span{position:absolute;left:10px;bottom:10px;background:rgba(20,26,36,.82);border-radius:8px;padding:6px 14px;font-size:23px;font-weight:700}
.c{background:#2b3547;border-radius:10px;overflow:hidden}.c img{border-radius:0}.c div{padding:13px 16px 16px;font-size:22px;line-height:1.38;color:#dfe4ee}.c b{display:block;font-size:26px;color:#f3cf63;margin-bottom:4px}
.nomes{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px;margin-top:6px}.nomes i{font-style:normal;text-align:center;font-size:17.5px;background:#2b3547;border-radius:6px;padding:7px 0;font-weight:700}
ul{list-style:none;padding:0;margin-top:12px;display:grid;gap:7px}li{background:#2b3547;border-left:6px solid #e2b43c;border-radius:8px;padding:11px 16px;font-size:23px;line-height:1.38}li b{color:#f3cf63}
.nota{background:#33271f;border-left:6px solid #d8664a;border-radius:8px;padding:13px 18px;font-size:22px;line-height:1.4;margin-top:14px}
table{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:22px}td{background:#2b3547;padding:10px 14px;vertical-align:middle}td:first-child{border-radius:8px 0 0 8px;font-weight:700;color:#f3cf63;width:225px}td:last-child{border-radius:0 8px 8px 0}th{font-size:21px;color:#d6dbe6;text-align:left;padding:2px 14px}
.dr{display:inline-block;width:27px;height:27px;vertical-align:-6px;margin:0 2px;border-radius:0}.barra{height:20px;border-radius:5px;background:linear-gradient(90deg,#8a5e2a,#e2b43c)}'''
D='<img class="dr px" src="f/dracma.png">'
def foto(n,t=''): return f'<div class="f"><img src="f/{n}.png">'+(f'<span>{t}</span>' if t else '')+'</div>'
def dois(*a): return '<div class="d">'+''.join(a)+'</div>'
def carta(n,t,x): return f'<div class="c"><img src="f/{n}.png"><div><b>{t}</b>{x}</div></div>'
def lista(*a): return '<ul>'+''.join(f'<li><b>{t}</b> {x}</li>' for t,x in a)+'</ul>'
def nomes(*a): return '<div class="nomes">'+''.join(f'<i>{n}</i>' for n in a)+'</div>'
PG={}
PG['Previa-Vila-1-Plebeus']=('Vila de Plebeus','A mais comum. Aparece em planícies e campos.',
 foto('pleb1')+dois(foto('pleb2','Praça com poço e feira'),foto('loja','Mercador na barraca'))+
 lista(('O que tem:','casas brancas de telha vermelha, poço, feira, templo pequeno, forno de barro, oliveiras e parreiras.'),('Quem mora:','camponeses, mercadores, oleiro, filósofo, sacerdotisa, crianças e um espartano de guarda.'),('Segredos:','3 baús escondidos.')))
PG['Previa-Vila-2-Esparta']=('Cidade de Esparta','Uma fortaleza com muralha, torres e soldados.',
 foto('esp1')+dois(foto('esp2','Treino na arena de areia'),foto('esp3','Portão de Esparta'))+
 lista(('O que tem:','muralha com 4 torres, quartel, campo de treino com bonecos e alvos, ferraria e a estátua do rei.'),('Quem mora:','espartanos, espartanas, o capitão e o ferreiro. Eles treinam de dia e vigiam a muralha.'),('Segredos:','2 baús escondidos, um deles no quartel.')))
PG['Previa-Vila-3-Litoral']=('Vila do Litoral','Fica na praia. É aqui que você monta o seu barco.',
 foto('lit1')+dois(foto('lit2','Cais e farol'),foto('lit3','Estaleiro: barco em construção'))+
 lista(('O que tem:','cais, farol, redes de pesca, barquinhos, feira de peixe e o estaleiro.'),('Estaleiro:','fale com o construtor, entregue madeira e ouro, e o barco aparece pronto no cais.'),('Segredos:','1 baú escondido, e o marinheiro vende mapas do tesouro.')))
PG['Previa-Vila-4-Atenas']=('Atenas','A cidade grande. É rara: encontrar uma é um acontecimento.',
 foto('ate1')+dois(foto('ate4','Estátua gigante de Atena'),foto('ate3','Teatro com plateia e atores'))+dois(foto('ate2','Praça com fonte'),foto('ate5','Mercado grande'))+
 lista(('O que tem:','o Partenon no alto da colina, a estátua de Atena com 17 blocos, teatro, fonte e mercado com 6 barracas.'),('Segredos:','2 baús escondidos, um atrás da estátua.')))
PG['Previa-Vila-5-Povo']=('O povo grego','Todos feitos do zero para o seu add-on.',
 '<h2>Aldeões do Minecraft com roupa grega</h2>'+foto('g1')+nomes('Fazendeiro','Pescador','Biblioteca','Sacerdote','Cartógrafo','Armeiro','Pastor','Flecheiro')+
 '<h2>Plebeus (moradores novos)</h2>'+foto('g2')+nomes('Mercador','Mercadora','Camponês','Camponesa','Pescador','Oleiro','Filósofo','Sacerdotisa','Criança')+
 '<h2>Esparta e Atenas</h2>'+foto('g3')+nomes('Ferreiro','Espartano','Atacando','Capitão','Espartana','Ateniense','Ator')+
 '<div class="nota">Os aldeões do Minecraft só mudam a roupa: as trocas deles continuam iguais. Os moradores novos têm trocas gregas próprias.</div>')
PG['Previa-Vila-6-Trocas-e-Segredos']=('Trocas e segredos','A moeda grega é a dracma de prata.',
 '<div style="display:grid;grid-template-columns:200px 1fr;gap:18px;align-items:center;background:#2b3547;border-radius:10px;padding:16px 20px"><img class="px" style="border-radius:0" src="f/dracma.png"><div style="font-size:23px;line-height:1.42"><b style="color:#f3cf63;font-size:27px">Como ganhar dracmas</b><br>Vendendo coisas para os gregos, abrindo baús escondidos e vencendo piratas.</div></div>'
 '<h2>Ideia das trocas</h2><table><tr><th>Quem</th><th>Compra de você</th><th>Vende para você</th></tr>'+
 ''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>' for a,b,c in [
 ('Camponês',f'20 trigos → 1 {D}',f'1 {D} → 6 pães'),('Pescador',f'10 peixes → 1 {D}',f'6 {D} → vara de pesca encantada'),('Oleiro',f'10 argilas → 1 {D}',f'2 {D} → vaso grego'),
 ('Ferreiro',f'4 ferros → 1 {D}',f'8 {D} → espada ou peça de armadura de ferro'),('Filósofo',f'3 livros → 1 {D}',f'10 {D} → livro encantado'),('Sacerdotisa',f'1 ouro → 1 {D}',f'5 {D} → poção de cura'),('Marinheiro','—',f'12 {D} → mapa do tesouro')])+'</table>'+
 '<h2>Baús escondidos</h2>'+dois(foto('bau1','No fundo do poço'),foto('bau2','Debaixo do piso da casa'))+
 '<h2>Mapa do tesouro e defesa da vila</h2>'+dois(carta('mapa','Mapa do tesouro','Siga o mapa até o X, cave e ache o baú enterrado.').replace('<img ','<img class="px" style="height:317px;object-fit:cover" '),carta('def','Espartanos defendem','Se um monstro entra na vila, eles atacam. Se você estiver lutando por perto, eles ajudam.')))
PG['Previa-Barco-1-Os-Barcos']=('Os barcos','Dois navios gregos para você navegar.',
 '<h2>Trirreme grega</h2>'+foto('tri','11 blocos · 4 lugares')+lista(('Rápida e de guerra.','Vela, remos que se mexem e esporão de bronze na frente para bater nos inimigos.'),('Para montar:','64 madeiras e 12 barras de ouro.'))+
 '<h2>Argo, o navio que fala</h2>'+foto('arg','13 blocos · 4 lugares')+dois(foto('m6','Atena na proa'),'<div class="c"><div style="padding:22px 22px"><b>A voz de Atena avisa</b>“Monstros à frente!”<br>“Sinto um tesouro ao norte.”<br>“Há um templo por perto.”<br><br><b>Para montar</b>96 madeiras e 24 barras de ouro.</div></div>'))
def vel(p,t,d): return f'<tr><td>{t}</td><td style="width:430px"><div class="barra" style="width:{p}%"></div></td><td>{d}</td></tr>'
PG['Previa-Barco-2-Como-Funciona']=('Como o barco funciona','Vento, ondas e batalhas no mar.',
 dois(carta('m2','Vento e curvas','A vela enche e o barco acelera aos poucos. Ele faz curva devagar e inclina, como navio de verdade.'),carta('m1','Ondas','O barco sobe, desce e balança. Na tempestade balança muito mais.'))+
 '<h2>Esporão de bronze</h2>'+dois(carta('m3','Bater de frente','Quanto mais rápido, mais forte a pancada. Navio pirata pode afundar.'),'<div class="c"><div style="padding:20px"><b>Força da batida</b><table>'+''.join(f'<tr><td style="width:auto;font-size:20px">{t}<div class="barra" style="width:{p}%;margin-top:7px"></div></td><td style="font-size:20px;white-space:nowrap;width:140px">{d}</td></tr>' for p,t,d in ((22,'Devagar','2 corações'),(55,'Remando','5 corações'),(100,'Vela cheia','10 corações')))+'</table></div></div>')+
 '<h2>Perigos do mar</h2>'+dois(carta('m5','Piratas','Navio de vela negra que aparece em alto-mar e tenta invadir o seu. Vencendo, você ganha dracmas e tesouro.'),carta('m4','Caríbdis','A boca gigante da mitologia. Faz um redemoinho que puxa os barcos. Fuja com a vela cheia ou lute.'))+
 '<div class="nota">As fotos são desenhos da prévia. No jogo a água do Minecraft continua plana: quem se mexe é o barco. Os preços, danos e trocas são a minha sugestão e podem mudar.</div>')
import os
for n,(t,s,c) in PG.items(): open(f'p_{n}.html','w').write(f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><body><div class="greca"></div><h1>{t}</h1><div class="sub">{s}</div>{c}</body>')
open('p_lista.txt','w').write('\n'.join(PG))
