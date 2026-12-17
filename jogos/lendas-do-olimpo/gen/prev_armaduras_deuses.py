# Prévia das armaduras dos deuses num boneco (só para a imagem de aprovação).
import json, base64, io, sys
sys.path.insert(0, sys.argv[1] + '/gen')
from PIL import Image, ImageDraw
import arte_deuses as A

def pele():
    """Boneco simples 64x32 (layout de skin antiga): pele, cabelo, túnica, calça."""
    im = Image.new('RGBA', (64, 32), (0, 0, 0, 0)); px = im.load()
    def face(reg, c):
        x0, y0, w, h = reg
        for j in range(h):
            for i in range(w): px[x0 + i, y0 + j] = c
    P, CAB, TUN, CAL, SAP = (201, 154, 110, 255), (74, 48, 32, 255), (122, 104, 84, 255), (70, 60, 52, 255), (52, 40, 30, 255)
    H = A.regioes_caixa(0, 0, 8, 8, 8)
    for k, r in H.items(): face(r, CAB if k in ('up', 'south') else P)
    x0, y0, w, h = H['north']
    for i in range(8): px[x0 + i, y0] = CAB; px[x0 + i, y0 + 1] = CAB
    px[x0 + 1, y0 + 4] = (255, 255, 255, 255); px[x0 + 2, y0 + 4] = (60, 70, 140, 255)
    px[x0 + 5, y0 + 4] = (60, 70, 140, 255); px[x0 + 6, y0 + 4] = (255, 255, 255, 255)
    for i in (3, 4): px[x0 + i, y0 + 6] = (150, 90, 70, 255)
    for k in ('east', 'west'):
        x0, y0, w, h = H[k]
        for i in range(w):
            for j in range(3): px[x0 + i, y0 + j] = CAB
    for k, r in A.regioes_caixa(16, 16, 8, 12, 4).items(): face(r, TUN)
    for k, r in A.regioes_caixa(40, 16, 4, 12, 4).items(): face(r, P)
    Ar = A.regioes_caixa(40, 16, 4, 12, 4)
    for k in A.LADOS:
        x0, y0, w, h = Ar[k]
        for j in range(4):
            for i in range(w): px[x0 + i, y0 + j] = TUN
    for k, r in A.regioes_caixa(0, 16, 4, 12, 4).items(): face(r, CAL)
    Lg = A.regioes_caixa(0, 16, 4, 12, 4)
    for k in A.LADOS:
        x0, y0, w, h = Lg[k]
        for j in range(9, 12):
            for i in range(w): px[x0 + i, y0 + j] = SAP
    return im

def uvs(off):
    return lambda u, v, w, h, d: A.uv_caixa(u, v + off, w, h, d)

D, N, S = {}, {}, {}
sk = pele()
for deus in A.DEUSES:
    im, P = A.pintar(deus)
    tex = Image.new('RGBA', (128, 96), (0, 0, 0, 0)); tex.paste(im, (0, 0)); tex.paste(sk, (0, 64))
    U = uvs(64)
    ossos = {'head': [A._cubo([-4, 24, -4], [8, 8, 8], U(0, 0, 8, 8, 8))],
             'body': [A._cubo([-4, 12, -2], [8, 12, 4], U(16, 16, 8, 12, 4))],
             'rightArm': [A._cubo([-8, 12, -2], [4, 12, 4], U(40, 16, 4, 12, 4))],
             'leftArm': [A._cubo([4, 12, -2], [4, 12, 4], U(40, 16, 4, 12, 4))],
             'rightLeg': [A._cubo([-3.9, 0, -2], [4, 12, 4], U(0, 16, 4, 12, 4))],
             'leftLeg': [A._cubo([-0.1, 0, -2], [4, 12, 4], U(0, 16, 4, 12, 4))]}
    for peca, po in A.pecas(deus, P).items():
        for osso, cubos in po.items(): ossos[osso] += cubos
    bones = [{'name': 'root', 'pivot': [0, 0, 0]}] + [{'name': n, 'parent': 'root', 'pivot': A.OSSOS[n], 'cubes': c} for n, c in ossos.items()]
    geo = {'format_version': '1.16.0', 'minecraft:geometry': [{'description': {'identifier': 'geometry.prev', 'texture_width': 128, 'texture_height': 96}, 'bones': bones}]}
    buf = io.BytesIO(); tex.save(buf, 'PNG')
    t64 = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    for lado in ('f', 'c'):
        D[f'{deus}_{lado}'] = {'geo': geo, 'tex': t64, 'anims': {}, 'props': {}}
        N[f'{deus}_{lado}'] = 'Armadura de ' + A.NOMES[deus]
        S[f'{deus}_{lado}'] = 'frente' if lado == 'f' else 'costas'
    im.resize((512, 256), Image.NEAREST).save(f'{sys.argv[3]}/tex_{deus}.png')
open(sys.argv[2], 'w').write('window.DATA=' + json.dumps(D) + ';window.NAMES=' + json.dumps(N, ensure_ascii=False) + ';window.SUBS=' + json.dumps(S, ensure_ascii=False) + ';')
print('ok', len(D))
