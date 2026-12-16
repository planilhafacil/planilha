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
    def __init__(self, origin, size, color, style='flat', decor=None, inflate=0, rotation=None, pivot=None, color2=None, seed=0):
        self.origin, self.size = list(origin), list(size)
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

class Model:
    def __init__(self, ident, tex_w=128):
        self.ident, self.tex_w, self.bones = ident, tex_w, []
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
        img = Image.new('RGBA', (self.tex_w, self.tex_h), (0, 0, 0, 0))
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
                    paint(px, c, f, x, y, w, h)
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

def rng_for(c, f):
    return random.Random(hash((tuple(c.origin), tuple(c.size), f, c.seed)) & 0xffffffff)

def paint(px, c, f, x0, y0, w, h):
    r = rng_for(c, f); base = c.color; st = c.style
    for j in range(h):
        for i in range(w):
            n = r.random()
            col = base
            if st == 'flat':
                col = mul(base, .94 + n * .1)
            elif st == 'metal':
                g = 1.12 - .28 * (j / max(1, h - 1))
                col = mul(base, g * (.95 + n * .08))
                if (i == 0 or i == w - 1 or j == 0 or j == h - 1) and w > 2 and h > 2: col = mul(base, .72)
                if w > 4 and h > 4 and (i in (1, w - 2)) and (j in (1, h - 2)): col = mul(base, 1.35)
            elif st == 'scales':
                d = ((i + (j // 2) % 2) % 2 == 0) and (j % 2 == 0)
                col = mul(base, (.82 if d else 1.0) * (.95 + n * .08))
            elif st == 'fur':
                s = math.sin(i * 1.7 + j * .4 + n) * .5 + .5
                col = mul(base, .84 + s * .16 + n * .06)
            elif st == 'bone':
                col = mul(base, .93 + n * .09)
                if (j % 3 == 2 and w >= 6 and 1 < i < w - 2 and f in ('north', 'south')): col = mul(base, .55)
            elif st == 'cloth':
                col = mul(base, (.9 if (i + j) % 2 else 1.0) * (.96 + n * .06))
            elif st == 'chitin':
                col = mul(base, .9 + n * .12)
                if n > .93: col = mul(base, 1.6)
            elif st == 'stone':
                col = mul(base, .82 + n * .3)
                if n > .9: col = mul(base, .6)
            elif st == 'feather':
                col = mul(base, (.86 if (i + j * 2) % 4 == 0 else 1.0) * (.94 + n * .1))
            elif st == 'wood':
                col = mul(base, (.86 if j % 4 == 0 or (i % 5 == 2 and n > .5) else 1.0) * (.95 + n * .06))
            elif st == 'glow':
                col = mul(base, 1.0 + .15 * n)
            elif st == 'grad':
                col = mix(base, c.color2, j / max(1, h - 1))
                col = mul(col, .95 + n * .08)
            px[x0 + i, y0 + j] = col
    # enfeites por face: lista de (x, y, w, h, cor) em pixels da face; x/y negativos contam do fim
    for d in c.decor.get(f, []) + c.decor.get('all', []):
        dx, dy, dw, dh, dc = d
        col = hexc(dc) if isinstance(dc, str) else dc
        if dx < 0: dx = w + dx
        if dy < 0: dy = h + dy
        for j in range(dh):
            for i in range(dw):
                xx, yy = dx + i, dy + j
                if 0 <= xx < w and 0 <= yy < h: px[x0 + xx, y0 + yy] = col
