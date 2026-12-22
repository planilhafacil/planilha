import zlib
# Gerador de modelos (geometria Bedrock com UV por face) + textura pintada à mão por código.
import math, random
from PIL import Image

def hexc(h):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)

def mul(c, f):
    return (max(0, min(255, int(c[0]*f))), max(0, min(255, int(c[1]*f))), max(0, min(255, int(c[2]*f))), c[3])

def mix(a, b, t):
    return tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3)) + (255,)

FACES = ['north', 'south', 'east', 'west', 'up', 'down']

class Cube:
    def __init__(self, origin, size, color, style='flat', decor=None, inflate=0, rotation=None, pivot=None, color2=None, seed=0, liso=False):
        self.origin, self.size = list(origin), list(size)
        self.liso = liso  # liso: sem contorno nem degradê por face (peças que se juntam, como discos e lâminas)
        self.color = hexc(color) if isinstance(color, str) else color
        self.color2 = hexc(color2) if isinstance(color2, str) else (color2 or mul(self.color, .75))
        self.style, self.decor, self.inflate = style, decor or {}, inflate
        self.rotation, self.pivot, self.seed = rotation, pivot, seed

    def face_size(self, f):
        x, y, z = [max(1, int(math.ceil(v))) if v > 0 else 0 for v in self.size]
        return {'north': (x, y), 'south': (x, y), 'east': (z, y), 'west': (z, y), 'up': (x, z), 'down': (x, z)}[f]

class Bone:
    def __init__(self, name, pivot, parent=None, rotation=None, cubes=None):
        self.name, self.pivot, self.parent, self.rotation = name, list(pivot), parent, rotation
        self.cubes = cubes or []
    def add(self, *a, **k):
        c = Cube(*a, **k); self.cubes.append(c); return c

ESCALA = 2  # pixels de textura por unidade do modelo (2 = textura em alta resolução)

class Model:
    def __init__(self, ident, tex_w=128, escala=None):
        self.ident, self.tex_w, self.bones = ident, tex_w, []
        self.escala = escala or ESCALA
    def bone(self, name, pivot, parent=None, rotation=None):
        b = Bone(name, pivot, parent, rotation); self.bones.append(b); return b

    # ---------- empacota as faces na textura ----------
    def pack(self):
        rects = []
        for b in self.bones:
            for c in b.cubes:
                for f in FACES:
                    w, h = c.face_size(f)
                    if w == 0 or h == 0: continue
                    rects.append((h, w, c, f))
        rects.sort(key=lambda r: (-r[0], -r[1]))
        W = self.tex_w; x = y = rowh = 0; place = {}
        for h, w, c, f in rects:
            if w > W: raise ValueError('face larger than texture: %s' % self.ident)
            if x + w > W: x = 0; y += rowh; rowh = 0
            place[(id(c), f)] = (x, y, w, h); x += w; rowh = max(rowh, h)
        H = y + rowh
        th = 16
        while th < H: th *= 2
        self.tex_h = th
        return place

    def build(self):
        place = self.pack()
        E = self.escala
        img = Image.new('RGBA', (self.tex_w * E, self.tex_h * E), (0, 0, 0, 0))
        px = img.load()
        bones = []
        for b in self.bones:
            jb = {'name': b.name, 'pivot': b.pivot}
            if b.parent: jb['parent'] = b.parent
            if b.rotation: jb['rotation'] = b.rotation
            cubes = []
            for c in b.cubes:
                uv = {}
                for f in FACES:
                    k = (id(c), f)
                    if k not in place: continue
                    x, y, w, h = place[k]
                    paint(px, c, f, x * E, y * E, w, h, E)
                    if f in ('up', 'down'):
                        uv[f] = {'uv': [x + w, y + h], 'uv_size': [-w, -h]}
                    else:
                        uv[f] = {'uv': [x, y], 'uv_size': [w, h]}
                jc = {'origin': c.origin, 'size': c.size, 'uv': uv}
                if c.inflate: jc['inflate'] = c.inflate
                if c.rotation:
                    jc['rotation'] = c.rotation; jc['pivot'] = c.pivot or [c.origin[0] + c.size[0]/2, c.origin[1] + c.size[1]/2, c.origin[2] + c.size[2]/2]
                cubes.append(jc)
            if cubes: jb['cubes'] = cubes
            bones.append(jb)
        # limites visíveis
        ys = [c.origin[1] + c.size[1] for b in self.bones for c in b.cubes] or [16]
        xs = [abs(v) for b in self.bones for c in b.cubes for v in (c.origin[0], c.origin[0] + c.size[0], c.origin[2], c.origin[2] + c.size[2])] or [8]
        geo = {'format_version': '1.12.0', 'minecraft:geometry': [{
            'description': {'identifier': self.ident, 'texture_width': self.tex_w, 'texture_height': self.tex_h,
                            'visible_bounds_width': round(max(xs) * 2 / 16 + 1.5, 1),
                            'visible_bounds_height': round(max(ys) / 16 + 1.5, 1),
                            'visible_bounds_offset': [0, round(max(ys) / 32 + .25, 2), 0]},
            'bones': bones}]}
        return geo, img

def semente(c, f):
    """número fixo para a granulação da face (o hash() do Python muda a cada execução e a textura mudava junto)"""
    return zlib.crc32(repr((tuple(c.origin), tuple(c.size), f, c.seed)).encode())


def rng_for(c, f):
    return random.Random(semente(c, f) & 0xffffffff)

def _h(ix, iy, seed):
    v = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xffffffff
    v = ((v ^ (v >> 13)) * 1274126177) & 0xffffffff
    return ((v ^ (v >> 16)) & 0xffffff) / 0xffffff

def suave(x, y, seed, escala=3.0):
    """ruído suave (0..1), bem mais natural que pontinhos soltos"""
    X, Y = x / escala, y / escala
    x0, y0 = math.floor(X), math.floor(Y)
    tx, ty = X - x0, Y - y0
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    a, b = _h(x0, y0, seed), _h(x0 + 1, y0, seed)
    c, d = _h(x0, y0 + 1, seed), _h(x0 + 1, y0 + 1, seed)
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty

PATINA = hexc('#4f9e8a')

def _gauss(x, c, l):
    return math.exp(-((x - c) / l) ** 2)

def pele(base, st, f, lado, I, J, W, H, w, h, E, sn, fino, n, seed):
    """pele com cor viva (rosada onde tem sangue) e músculos desenhados"""
    k = .93 + sn * .09 + fino * .04 + n * .02
    col = mul(base, k)
    ros = suave(I, J, seed + 41, 3.5 * E)  # manchas rosadas bem suaves
    col = mix(col, (min(255, int(base[0] * 1.08)), int(base[1] * .9), int(base[2] * .88)), .22 * ros)
    u = (I + .5) / W; v = (J + .5) / H
    if st == 'tronco' and f == 'north' and w >= 6 and h >= 8:
        g = 1.0
        g *= .84 + .16 * (1 - (2 * u - 1) ** 4)  # laterais mais escuras (tronco redondo)
        # clavícula
        if .06 <= v <= .1 and .18 < u < .82: g *= 1.07
        # peitoral: dois volumes com sombra embaixo
        lado_u = abs(u - .5)
        if .12 <= v <= .4 and lado_u > .02:
            g *= 1 + .16 * _gauss(v, .2, .1) * _gauss(lado_u, .22, .17)
            if v > .32: g *= 1 - .32 * _gauss(lado_u, .22, .18) * _gauss(v, .38, .04)
        # linha do meio
        if abs(I + .5 - W / 2) <= max(.6, E * .5) and .14 < v < .86: g *= .8
        # barriga: 2 x 3 gomos
        if .45 <= v <= .86 and lado_u < .2:
            gv = (v - .45) / .41 * 3; gi = gv - int(gv)
            g *= 1 + .13 * _gauss(gi, .4, .35)
            if gi < .1 and gv > .5: g *= .76  # vinco entre os gomos
            if lado_u > .17: g *= .86
        # umbigo
        if abs(I + .5 - W / 2) <= max(.6, E * .5) and abs(v - .9) < .025: g *= .7
        col = mul(col, g)
    elif lado and h >= 7 and h >= 1.6 * w:
        # braço/perna: dois músculos, dobra no meio, bem redondo
        g = .86 + .14 * (1 - (2 * u - 1) ** 2)
        g *= 1 + .14 * _gauss(v, .28, .14) * (1 - abs(2 * u - 1))
        g *= 1 + .08 * _gauss(v, .72, .14) * (1 - abs(2 * u - 1))
        if abs(J + .5 - .53 * H) <= max(.6, E * .5): g *= .8  # cotovelo/joelho
        col = mul(col, g)
    return col

def paint(px, c, f, x0, y0, w, h, E=1):
    """pinta uma face: w,h em unidades do modelo; E pixels por unidade"""
    r = rng_for(c, f); base = c.color; st = c.style
    seed = semente(c, f) & 0xffffff
    lado = f in ('north', 'south', 'east', 'west')
    bronze = base[0] > 140 and base[0] > base[1] > base[2] and base[0] - base[2] > 60
    W, H = w * E, h * E
    for J in range(H):
        for I in range(W):
            n = r.random()
            sn = suave(I, J, seed, 2.0 * E)
            fino = suave(I, J, seed + 5, 1.2 * E / 2 + .6)
            t = J / max(1, H - 1)
            col = base
            if st == 'flat':
                col = mul(base, .9 + sn * .12 + fino * .05 + n * .03)
            elif st == 'metal' and c.liso:
                risco = suave(I * .3, J * 2.6, seed + 7, 1.5)
                col = mul(base, 1.02 * (.92 + risco * .1 + n * .03))
            elif st == 'metal':
                g = 1.14 - .3 * t
                if H >= 4 * E and .16 <= t <= .3: g *= 1.18  # reflexo
                risco = suave(I * .3, J * 2.6, seed + 7, 1.5)  # metal escovado
                col = mul(base, g * (.9 + risco * .12 + n * .03))
                if bronze and suave(I, J, seed + 31, 2.6 * E) > .74: col = mix(col, PATINA, .4)  # bronze velho
                if W > 2 * E and H > 2 * E:
                    if I == 0 or J == 0 or I == W - 1 or J == H - 1: col = mul(base, .62)
                    elif I == 1 or J == 1: col = mul(col, 1.12)
                    if W > 4 * E and H > 4 * E:
                        rx = I in (E, E + 1, W - E - 2, W - E - 1) if E > 1 else I in (1, W - 2)
                        ry = J in (E, E + 1, H - E - 2, H - E - 1) if E > 1 else J in (1, H - 2)
                        if rx and ry: col = mul(base, 1.45)  # rebites
            elif st == 'scales':
                cw, ch = 2 * E, max(2, E + 1)
                linha = J // ch
                desl = (linha % 2) * (cw // 2)
                u = (I + desl) % cw
                v = J % ch
                k = 1.0
                if v == ch - 1 or u == 0: k = .72  # contorno da escama
                elif v == 0 and 0 < u < cw - 1: k = 1.16  # brilho em cima
                col = mul(base, k * (.88 + sn * .16 + n * .03))
            elif st == 'fur':
                fio = math.sin(I * 1.7 / E * 2 + sn * 5 + (J // (2 * E)) * .9) * .5 + .5
                col = mul(base, .78 + fio * .2 + sn * .08)
                if (I * 7 + J * 3 + int(sn * 6)) % 13 == 0: col = mul(base, 1.14)
            elif st == 'bone':
                col = mul(base, .9 + sn * .1 + n * .04)
                if (J % (3 * E) == 3 * E - 1 and W >= 6 * E and E < I < W - E - 1 and f in ('north', 'south')): col = mul(base, .55)
                elif abs(suave(I, J, seed + 99, 2.2) - .5) < .035: col = mul(base, .75)  # rachadinhas
            elif st == 'cloth':
                dobra = .88 + .12 * math.sin(I * 1.1 / E + sn * 2.5)
                trama = .95 if (I + J) % 2 else 1.0
                col = mul(base, dobra * trama * (.96 + n * .04))
            elif st == 'chitin':
                brilho = 1.0 + .32 * max(0, 1 - (I + J) / max(2, (W + H) * .35))
                col = mul(base, (.85 + sn * .15) * brilho)
                if n > .96: col = mul(base, 1.6)
            elif st == 'stone':
                col = mul(base, .8 + sn * .26 + n * .08)
                if abs(suave(I, J, seed + 99, 2.5) - .5) < .04: col = mul(base, .56)  # rachaduras
            elif st == 'feather':
                k = .82 if (I + J * 2) % (3 + E) == 0 else 1.0
                if lado and W >= 4 * E and I == W // 2: k = 1.15  # haste da pena
                col = mul(base, k * (.92 + sn * .1 + n * .03))
            elif st == 'wood':
                veio = math.sin(J * 1.3 / E * 2 + sn * 3) * .5 + .5
                col = mul(base, (.82 + veio * .16) * (.97 + n * .04))
                if suave(I, J, seed + 99, 2 * E) > .86: col = mul(base, .7)  # nó da madeira
            elif st in ('pele', 'tronco'):
                col = pele(base, st, f, lado, I, J, W, H, w, h, E, sn, fino, n, seed)
            elif st == 'glow':
                col = mul(base, 1.0 + .15 * n)
            elif st == 'grad':
                col = mix(base, c.color2, t)
                col = mul(col, .92 + sn * .1 + n * .03)
            # luz e sombra (o que brilha não leva sombra)
            if st != 'glow' and c.liso:
                col = mul(col, 1.0 if lado else (1.06 if f == 'up' else .8))
            elif st != 'glow':
                if lado: g = 1.08 - .22 * t
                elif f == 'up': g = 1.08
                else: g = .76
                if W >= 3 * E and H >= 3 * E:
                    if J == 0 or I == 0: g *= 1.1
                    elif J == H - 1 or I == W - 1: g *= .8
                    elif E > 1 and (J == H - 2 or I == W - 2): g *= .92
                col = mul(col, g)
            px[x0 + I, y0 + J] = col
    # enfeites por face: lista de (x, y, w, h, cor) em unidades da face; x/y negativos contam do fim
    for d in c.decor.get(f, []) + c.decor.get('all', []):
        dx, dy, dw, dh, dc = d
        col = hexc(dc) if isinstance(dc, str) else dc
        if dx < 0: dx = w + dx
        if dy < 0: dy = h + dy
        for j in range(dh * E):
            for i in range(dw * E):
                xx, yy = dx * E + i, dy * E + j
                if 0 <= xx < W and 0 <= yy < H:
                    k = 1.0
                    if E > 1 and dw >= 2 and dh >= 2:  # enfeite grande ganha um pouco de relevo
                        if j == 0: k = 1.08
                        elif j == dh * E - 1: k = .88
                    px[x0 + xx, y0 + yy] = mul(col, k) if k != 1.0 else col
