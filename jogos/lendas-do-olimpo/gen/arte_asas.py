# Asas de Pégaso (Parte 2, Etapa 6): a élitra do Minecraft com um desenho novo, feito do zero aqui:
# penas brancas, borda dourada e pontas levemente douradas. Também os ícones do item (inteiro e quebrado).
# A élitra usa a parte de trás da caixa 10x20x2 (uv 22,0 numa textura 64x32). Aqui a textura tem o dobro (128x64).
import os, math
from PIL import Image
from geo import hexc, mul, mix, suave
from icons import draw

E = 2  # pixels por unidade (64x32 -> 128x64)
BRANCO = hexc('#f6f4ee'); CINZA = hexc('#c9c6be'); SOMBRA = hexc('#a9a59c'); OURO = hexc('#e2b23a'); OURO2 = hexc('#9a7020')


def _limites(y):
    """Silhueta da asa na face de trás (y de 0 a 20, de cima para baixo): x de 0 a 10 dentro da face."""
    esq = max(0.0, (y - 11) * 0.45)
    dir_ = min(10.0, 7.5 + y * 0.35)
    return esq, dir_


def _pena(u, v):
    """Cor da pena num ponto da face de trás (u de 0 a 10, v de 0 a 20, em unidades)."""
    esq, dir_ = _limites(v)
    if u < esq or u >= dir_: return None
    # fileiras de penas: cobertura em cima (curtas), penas longas embaixo
    if v < 6:
        fila = int(v / 2.0); fu = (u + fila * 0.7) % 2.0; fv = v % 2.0
        k = 1.0 - 0.18 * (fv > 1.6) - 0.1 * (fu < 0.35)
        cor = mul(BRANCO, k)
    else:
        largura = 1.5
        col = int((u + (v - 6) * 0.18) / largura)
        fu = ((u + (v - 6) * 0.18) % largura) / largura
        k = 0.97 + 0.06 * math.sin(fu * math.pi)
        if fu < 0.12: k *= 0.78  # linha entre as penas
        if abs(fu - 0.5) < 0.08: k *= 1.04  # haste da pena
        cor = mul(BRANCO if col % 2 else mix(BRANCO, CINZA, 0.12), k)
        # pontas das penas (embaixo) um pouco douradas
        ponta = 20 - (col % 2) * 0.6
        if v > ponta - 1.4: cor = mix(cor, OURO, 0.35)
        if v > ponta: return None
    # sombra perto do corpo e luz perto da borda
    cor = mul(cor, 0.9 + 0.1 * suave(u * 4, v * 4, 7, 3))
    # borda de cima e da frente: dourada
    if v < 0.8 or u > dir_ - 0.7: cor = mix(OURO, OURO2, 0.25 if v < 0.4 else 0.0)
    return cor


def elytra_textura():
    im = Image.new('RGBA', (64 * E, 32 * E), (0, 0, 0, 0))
    px = im.load()
    # face de trás (south): x 36..46, y 2..22; lado (west): 34..36; topo e base: y 0..2
    for J in range(20 * E):
        for I in range(10 * E):
            c = _pena((I + .5) / E, (J + .5) / E)
            if c: px[36 * E + I, 2 * E + J] = c
    for J in range(20 * E):  # lateral fininha do lado do corpo (a grossura da asa), só onde tem pena
        v = (J + .5) / E
        if v > 19.4: continue
        for I in range(2 * E):
            px[34 * E + I, 2 * E + J] = OURO if v < 1 else mul(BRANCO, .84)
    for J in range(2 * E):  # topo da caixa (a borda de cima da asa), só até onde a asa vai
        for I in range(int(_limites(0)[1] * E)):
            px[24 * E + I, J] = OURO
    return im


ICONE = """
................
..oo........oo..
.o33o......o33o.
.o113o....o311o.
o11113o..o31111o
o111113oo311111o
o1111113o311111o
o11111113111111o
.o111112222111o.
.o11112.oo2111o.
..o1112o..o111o.
..o112o....o11o.
...o12o....o2o..
...oo2o....oo...
.....oo.........
................"""

ICONE_QUEBRADO = """
................
..oo........oo..
.o33o......o33o.
.o113o....o311o.
o11.13o..o3.1..o
o1.1..3oo3.1..1o
o1..1.13o3..1..o
o1.1..1.31..1.1o
.o.1.1.22.1..1o.
.o1..12.oo2.1.o.
..o.1.2o..o.1.o.
..o1.2o....o1.o.
...o.2o....o2o..
...oo2o....oo...
.....oo.........
................"""


def icones(texdir):
    """Grava a textura vestida e os ícones por cima dos da élitra (mesmo caminho do Minecraft)."""
    os.makedirs(f'{texdir}/models/armor', exist_ok=True)
    os.makedirs(f'{texdir}/items', exist_ok=True)
    elytra_textura().save(f'{texdir}/models/armor/elytra.png')
    pal = {'1': '#f6f4ee', '2': '#c9c6be', '3': '#e2b23a', 'o': '#5a4a2a'}
    draw(ICONE, pal).save(f'{texdir}/items/elytra.png')
    draw(ICONE_QUEBRADO, pal).save(f'{texdir}/items/broken_elytra.png')
    # conjunto de textura (luz do Vibrant Visuals): só a cor nova e um valor fixo para o brilho
    import json
    ts = {'format_version': '1.21.30', 'minecraft:texture_set': {'color': 'elytra', 'metalness_emissive_roughness': '#0000e1'}}
    for p in (f'{texdir}/models/armor/elytra.texture_set.json', f'{texdir}/items/elytra.texture_set.json'):
        json.dump(ts, open(p, 'w'), indent=1)
    json.dump({'format_version': '1.21.30', 'minecraft:texture_set': {'color': 'broken_elytra', 'metalness_emissive_roughness': '#0000e1'}},
              open(f'{texdir}/items/broken_elytra.texture_set.json', 'w'), indent=1)


if __name__ == '__main__':
    import sys
    icones(sys.argv[1])
