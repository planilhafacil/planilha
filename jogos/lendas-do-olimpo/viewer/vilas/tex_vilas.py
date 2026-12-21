# junta as texturas de bloco do add-on que as vilas usam + telha grega nova (desenhada aqui)
import base64, io, json, math, random, sys
from PIL import Image
S='/tmp/claude-0/s/384451243362/scratchpad'; B=S+'/olimpo/addon/LendasDoOlimpo_RP/textures/blocks/'
nomes='bookshelf brick cobblestone cobblestone_mossy coarse_dirt dirt glass grass_top gravel hardened_clay log_oak log_oak_top log_spruce log_spruce_top planks_oak planks_spruce planks_big_oak planks_birch quartz_block_bottom quartz_block_chiseled quartz_block_chiseled_top quartz_block_lines quartz_block_lines_top quartz_block_side quartz_block_top sand sandstone_bottom sandstone_carved sandstone_normal sandstone_smooth sandstone_top stone stone_andesite stone_diorite_smooth stone_slab_side stone_slab_top stonebrick stonebrick_carved stonebrick_cracked stonebrick_mossy'.split()
T={}
def b64(im):
    f=io.BytesIO(); im.save(f,'PNG'); return 'data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()
for n in nomes:
    im=Image.open(B+n+'.png').convert('RGBA'); T[n]=b64(im.crop((0,0,im.width,im.width)))
# telha: 4 canais por bloco; cada peça tem a ponta redonda por cima da de baixo
def telha():
    N=32; im=Image.new('RGBA',(N,N)); px=im.load(); r=random.Random(5); tom=[[r.uniform(.86,1.1) for _ in range(4)] for _ in range(4)]
    for y in range(N):
        for x in range(N):
            c=x//8; u=(x%8+.5)/8; k=math.sin(math.pi*u)          # meia-cana
            fila=((y+ (0 if c%2 else 0))//16); v=(y%16)/16
            t=tom[c][fila]*(.55+.55*k)*(1.08-.22*v if v<.9 else .62)
            if x%8==0: t*=.62
            t*=1+.05*(r.random()-.5)
            base=(196,88,52) if (c+fila)%3 else (182,76,46)
            px[x,y]=tuple(max(0,min(255,int(q*t))) for q in base)+(255,)
    return im
t=telha(); T['telha_z']=b64(t); T['telha_x']=b64(t.transpose(Image.ROTATE_90)); t.save('telha.png')
json.dump(T,open('tex.json','w')); open('tex_vilas.js','w').write('window.TEX='+json.dumps(T)+';'); print(len(T))
