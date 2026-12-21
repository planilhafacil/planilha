# desenhos da prévia (dracma, saco, mapa do tesouro) feitos por código
from PIL import Image, ImageDraw
import math, random
def px(linhas, cores, nome, n=12):
    h=len(linhas); w=max(map(len,linhas)); im=Image.new('RGBA',(w,h))
    for y,l in enumerate(linhas):
        for x,c in enumerate(l):
            if c in cores: im.putpixel((x,y),cores[c])
    im.resize((w*n,h*n),0).save(nome)
C={'k':(58,62,72,255),'a':(236,240,246,255),'b':(198,205,216,255),'c':(150,158,172,255),'d':(108,116,130,255)}
px(["....kkkkkkkk....","..kkaaaaaabbkk..",".kaabbbbbbbbcck.",".kabbkbbbbkbbck.","kabbkkkkkkkkbbck","kabbkaakkaakbbck","kabbkakkkkakbbck","kabbbkkbbkkbbbck","kabbbkbddbkbbbck","kabbbkdbbdkbbbck","kabbbkbddbkbbcck","kbbbbbkkkkbbbcdk",".kbbbdkbbkdbbck.",".kbcccbbbbcccdk.","..kkcccccccdkk..","....kkkkkkkk...."],C,'f/dracma.png')
# mapa: pergaminho com litoral, caminho e X
random.seed(7); W=96; im=Image.new('RGB',(W,64)); 
for y in range(64):
    for x in range(W):
        mar = y > 40 + 5*math.sin(x*.12) + 2*math.sin(x*.37); base=(196,170,118) if not mar else (150,150,122)
        if abs(y-(40+5*math.sin(x*.12)+2*math.sin(x*.37)))<.9: base=(96,72,44)
        r=random.randint(-7,7); b=min(x,y,W-1-x,63-y); k=1-.35*max(0,(5-b)/5); im.putpixel((x,y),tuple(int(max(0,min(255,(c+r)*k))) for c in base))
d=ImageDraw.Draw(im); T=(96,72,44)
for x,y in ((14,14),(20,10),(26,16),(60,10),(68,14),(80,28),(88,20)): d.polygon([(x,y-5),(x-3,y+2),(x+3,y+2)],fill=(110,112,62)); d.line([(x,y+2),(x,y+4)],fill=T)
for x,y in ((40,18),(47,14)): d.polygon([(x-7,y+6),(x,y-6),(x+7,y+6)],fill=(158,134,92),outline=T)
d.rectangle([12,28,20,34],fill=(214,204,180),outline=T); d.polygon([(10,28),(16,23),(22,28)],fill=(176,74,44),outline=T)
ps=[(22,32),(30,34),(38,30),(46,31),(54,26),(62,27),(70,24)]
for a,b in zip(ps,ps[1:]): d.line([a,((a[0]+b[0])//2,(a[1]+b[1])//2)],fill=(150,40,30),width=1)
d.line([(72,19),(80,27)],fill=(186,30,24),width=2); d.line([(80,19),(72,27)],fill=(186,30,24),width=2)
for x,y in ((20,54),(50,56),(78,53)): d.arc([x,y,x+5,y+4],180,360,fill=(96,104,92)); d.arc([x+5,y,x+10,y+4],180,360,fill=(96,104,92))
im.resize((W*10,640),0).save('f/mapa.png')
