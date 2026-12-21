# Partículas próprias das armas dos deuses (desenhadas aqui por código, nada copiado):
#   nota (♪ e ♫ douradas), zzz (sono), estrela (tontura, girando em volta da cabeça), gota (sangue que cai),
#   ouro e prata (brilhos de 4 pontas), rastro (risco vermelho que fica no caminho da Espada de Ares), coracao.
# O script manda direção e velocidade de cada uma (variable.dir e variable.vel) com MolangVariableMap; sem elas a
# partícula fica parada onde nasceu (e só a gravidade/subida dela age).
# A prévia (armas5/sim) lê PARTES daqui para desenhar igual ao jogo.
from PIL import Image, ImageDraw

TEX = 'textures/particle/olimpo_particulas'
CEL = 16          # cada desenho tem 16x16 px
LADO = 4          # atlas 4x4 (64x64)

# nome: (células, cor (r, g, b), tamanho (blocos), vida (s), aceleração (x, y, z), arrasto, aditivo, cresce)
PARTES = {
    'nota':    dict(cel=[0, 1], cor=(1.0, 0.86, 0.3), tam=0.2, vida=1.1, acel=(0, 0.6, 0), arrasto=2.2, brilha=True, cresce=0.0),
    'zzz':     dict(cel=[2], cor=(0.85, 0.92, 1.0), tam=0.16, vida=1.6, acel=(0, 0.35, 0), arrasto=0.6, brilha=True, cresce=0.6),
    'estrela': dict(cel=[3], cor=(1.0, 0.95, 0.35), tam=0.13, vida=0.12, acel=(0, 0, 0), arrasto=0, brilha=True, cresce=0.0),
    'gota':    dict(cel=[4], cor=(0.75, 0.04, 0.04), tam=0.075, vida=0.9, acel=(0, -9.0, 0), arrasto=0.4, brilha=False, cresce=0.0),
    'ouro':    dict(cel=[5], cor=(1.0, 0.85, 0.35), tam=0.14, vida=0.6, acel=(0, 0, 0), arrasto=3.0, brilha=True, cresce=-0.8),
    'prata':   dict(cel=[6], cor=(0.82, 0.9, 1.0), tam=0.13, vida=0.55, acel=(0, 0, 0), arrasto=3.0, brilha=True, cresce=-0.8),
    'rastro':  dict(cel=[7], cor=(0.86, 0.07, 0.05), tam=0.2, vida=0.3, acel=(0, 0, 0), arrasto=0, brilha=False, cresce=-0.6),
    'coracao': dict(cel=[8], cor=(1.0, 0.35, 0.5), tam=0.16, vida=1.2, acel=(0, 0.5, 0), arrasto=1.0, brilha=True, cresce=0.0),
    # Arena (21/12): pétalas de flor que a plateia joga (rosa, branca e amarela, cada uma de um tom) caindo devagar
    'petala':  dict(cel=[9, 10], cor=('1.0', '0.5 + v.particle_random_3 * 0.5', '0.55 + v.particle_random_4 * 0.45'), tam=0.13, vida=4.5, acel=(0, -0.9, 0), arrasto=1.6, brilha=False, cresce=0.0),
    # Sandálias Aladas: peninha branca que solta das asas e cai devagar
    'pena':    dict(cel=[11], cor=(1.0, 1.0, 1.0), tam=0.11, vida=1.6, acel=(0, -1.1, 0), arrasto=2.4, brilha=False, cresce=0.0),
    # Barcos (21/12): espuma do rastro (abre e some), gota d'água que espirra e cai, lasca de madeira da batida
    'espuma':  dict(cel=[12, 13], cor=(0.94, 0.98, 1.0), tam=0.34, vida=1.5, acel=(0, -0.05, 0), arrasto=1.8, brilha=False, cresce=1.1),
    'respingo': dict(cel=[14], cor=(0.78, 0.92, 1.0), tam=0.11, vida=0.95, acel=(0, -11.0, 0), arrasto=0.3, brilha=False, cresce=0.0),
    'lasca':   dict(cel=[15], cor=('0.55 + v.particle_random_3 * 0.2', '0.36 + v.particle_random_3 * 0.16', '0.2 + v.particle_random_3 * 0.1'), tam=0.13, vida=1.5, acel=(0, -10.0, 0), arrasto=0.3, brilha=False, cresce=0.0),
}


def _cel(i):
    return (i % LADO) * CEL, (i // LADO) * CEL


def atlas():
    """Os desenhos em branco/cinza (a cor de cada partícula vem do tinting), contorno escuro para ler no claro."""
    im = Image.new('RGBA', (CEL * LADO, CEL * LADO), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    B, C, E = (255, 255, 255, 255), (205, 205, 205, 255), (70, 60, 40, 200)

    def px(i, pts, cor):
        x0, y0 = _cel(i)
        for x, y in pts:
            d.point((x0 + x, y0 + y), fill=cor)

    def ret(i, x, y, w, h, cor):
        x0, y0 = _cel(i)
        d.rectangle((x0 + x, y0 + y, x0 + x + w - 1, y0 + y + h - 1), fill=cor)

    # 0: ♪ (cabeça oval, haste e bandeira)
    for i, (dx, dy) in enumerate(((0, 0),)):
        ret(0, 3, 10, 5, 4, E); ret(0, 4, 11, 3, 2, B); ret(0, 7, 2, 2, 10, E); ret(0, 7, 2, 1, 9, B)
        ret(0, 8, 2, 3, 2, E); ret(0, 9, 3, 3, 2, E); ret(0, 8, 2, 2, 1, B); ret(0, 9, 3, 2, 1, B); ret(0, 10, 4, 2, 1, B)
    # 1: ♫ (duas cabeças ligadas)
    ret(1, 1, 11, 4, 3, E); ret(1, 2, 12, 2, 1, B); ret(1, 9, 9, 4, 3, E); ret(1, 10, 10, 2, 1, B)
    ret(1, 4, 3, 2, 10, E); ret(1, 4, 3, 1, 9, B); ret(1, 12, 1, 2, 10, E); ret(1, 12, 1, 1, 9, B)
    ret(1, 4, 2, 10, 2, E); ret(1, 5, 2, 8, 1, B)
    # 2: Z (com sombra)
    ret(2, 3, 3, 10, 2, E); ret(2, 3, 11, 10, 2, E)
    for k in range(7):
        ret(2, 10 - k, 5 + k, 2, 1, E)
    ret(2, 4, 3, 8, 1, B); ret(2, 4, 11, 8, 1, B)
    for k in range(6):
        px(2, [(10 - k, 5 + k)], B)
    # 3: estrela de 5 pontas
    est = [(7, 1), (8, 1), (7, 2), (8, 2), (6, 3), (9, 3), (6, 4), (9, 4), (1, 5), (2, 5), (3, 5), (4, 5), (5, 5), (10, 5), (11, 5), (12, 5), (13, 5), (14, 5),
           (2, 6), (13, 6), (3, 7), (12, 7), (4, 8), (11, 8), (4, 9), (11, 9), (3, 10), (12, 10), (3, 11), (12, 11), (2, 12), (7, 11), (8, 11), (13, 12),
           (2, 13), (5, 12), (6, 12), (9, 12), (10, 12), (13, 13), (3, 13), (4, 13), (11, 13), (12, 13)]
    x0, y0 = _cel(3)
    d.polygon([(x0 + 7.5, y0 + 1), (x0 + 9.5, y0 + 5.5), (x0 + 14.5, y0 + 5.5), (x0 + 10.5, y0 + 8.8), (x0 + 12.5, y0 + 14), (x0 + 7.5, y0 + 11),
               (x0 + 2.5, y0 + 14), (x0 + 4.5, y0 + 8.8), (x0 + 0.5, y0 + 5.5), (x0 + 5.5, y0 + 5.5)], fill=B, outline=E)
    # 4: gota (redonda embaixo, ponta em cima)
    x0, y0 = _cel(4)
    d.ellipse((x0 + 4, y0 + 6, x0 + 11, y0 + 14), fill=B, outline=E)
    d.polygon([(x0 + 7.5, y0 + 1), (x0 + 11, y0 + 8), (x0 + 4, y0 + 8)], fill=B)
    px(4, [(6, 9), (6, 10)], (255, 255, 255, 255))
    # 5 e 6: brilho de 4 pontas (centro forte, pontas finas)
    for i in (5, 6):
        ret(i, 7, 1, 2, 14, C); ret(i, 1, 7, 14, 2, C); ret(i, 6, 5, 4, 6, B); ret(i, 5, 6, 6, 4, B); ret(i, 7, 3, 2, 10, B); ret(i, 3, 7, 10, 2, B)
    # 7: risco (rastro da espada): mancha alongada com miolo claro
    x0, y0 = _cel(7)
    d.ellipse((x0 + 1, y0 + 5, x0 + 14, y0 + 10), fill=C)
    d.ellipse((x0 + 3, y0 + 6, x0 + 12, y0 + 9), fill=B)
    # 8: coração
    x0, y0 = _cel(8)
    d.ellipse((x0 + 1, y0 + 2, x0 + 8, y0 + 9), fill=B, outline=E)
    d.ellipse((x0 + 7, y0 + 2, x0 + 14, y0 + 9), fill=B, outline=E)
    d.polygon([(x0 + 1.5, y0 + 7), (x0 + 13.5, y0 + 7), (x0 + 7.5, y0 + 14)], fill=B, outline=E)
    ret(8, 3, 5, 10, 3, B)
    # 9 e 10: pétalas (oval torta com nervura)
    x0, y0 = _cel(9)
    d.ellipse((x0 + 3, y0 + 2, x0 + 12, y0 + 13), fill=B, outline=E)
    d.line((x0 + 7, y0 + 4, x0 + 8, y0 + 11), fill=C)
    x0, y0 = _cel(10)
    d.polygon([(x0 + 2, y0 + 8), (x0 + 7, y0 + 2), (x0 + 14, y0 + 5), (x0 + 11, y0 + 12), (x0 + 5, y0 + 13)], fill=B, outline=E)
    # 11: pena (cálamo no meio, barbas dos dois lados)
    x0, y0 = _cel(11)
    d.polygon([(x0 + 13, y0 + 1), (x0 + 14, y0 + 5), (x0 + 9, y0 + 11), (x0 + 5, y0 + 12), (x0 + 4, y0 + 9), (x0 + 8, y0 + 3)], fill=B, outline=E)
    d.line((x0 + 1, y0 + 14, x0 + 12, y0 + 3), fill=C)
    # 12 e 13: espuma do mar (bolhas juntas, furadas); 14: gota d'água; 15: lasca de madeira
    F, G = (255, 255, 255, 215), (225, 236, 242, 170)
    for i, L in ((12, ((3, 6, 5), (8, 4, 6), (7, 9, 5), (11, 10, 3), (2, 11, 3))), (13, ((2, 3, 4), (9, 3, 4), (5, 7, 6), (11, 9, 4), (3, 12, 3)))):
        x0, y0 = _cel(i)
        for x, y, t in L: d.ellipse((x0 + x, y0 + y, x0 + x + t - 1, y0 + y + t - 1), fill=F, outline=G)
        for x, y in ((5, 8), (9, 6), (8, 11), (12, 11), (4, 4)): d.point((x0 + x, y0 + y), fill=(0, 0, 0, 0))
    ret(14, 7, 3, 2, 2, B); ret(14, 6, 5, 4, 3, B); ret(14, 5, 8, 6, 4, B); ret(14, 6, 12, 4, 1, C); ret(14, 9, 9, 1, 2, C)
    for k in range(9): ret(15, 3 + k, 11 - k, 3, 2, B if k % 3 else C)
    return im


def _uv(cel):
    if len(cel) == 1:
        x, y = _cel(cel[0])
        return [x, y]
    (xa, ya), (xb, yb) = _cel(cel[0]), _cel(cel[1])
    return [f'v.particle_random_2 > 0.5 ? {xb} : {xa}', f'v.particle_random_2 > 0.5 ? {yb} : {ya}']


def particula(nome):
    P = PARTES[nome]
    r, g, b = P['cor']
    vida = P['vida']
    # some no último terço da vida (e cresce/encolhe com 'cresce')
    alfa = f'math.clamp((1 - v.particle_age / {vida}) * 3, 0, 1)'
    tam = f"{P['tam']} * (1 + {P['cresce']} * v.particle_age / {vida})" if P['cresce'] else P['tam']
    return {'format_version': '1.10.0', 'particle_effect': {
        'description': {'identifier': 'olimpo:' + nome,
                        'basic_render_parameters': {'material': 'particles_add' if P['brilha'] else 'particles_alpha', 'texture': TEX}},
        'components': {
            'minecraft:emitter_rate_instant': {'num_particles': 1},
            'minecraft:emitter_lifetime_once': {'active_time': 0.05},
            'minecraft:emitter_shape_point': {'offset': [0, 0, 0], 'direction': ['v.dir.x', 'v.dir.y', 'v.dir.z']},
            'minecraft:particle_lifetime_expression': {'max_lifetime': vida},
            'minecraft:particle_initial_speed': 'v.vel',
            'minecraft:particle_motion_dynamic': {'linear_acceleration': list(P['acel']), 'linear_drag_coefficient': P['arrasto']},
            'minecraft:particle_appearance_billboard': {
                'size': [tam, tam], 'facing_camera_mode': 'rotate_xyz',
                'uv': {'texture_width': CEL * LADO, 'texture_height': CEL * LADO, 'uv': _uv(P['cel']), 'uv_size': [CEL, CEL]}},
            'minecraft:particle_appearance_tinting': {'color': [r, g, b, alfa]},
        }}}


def gerar(RP, write):
    import os
    os.makedirs(f'{RP}/particles', exist_ok=True)
    os.makedirs(f'{RP}/textures/particle', exist_ok=True)
    atlas().save(f'{RP}/{TEX}.png')
    for nome in PARTES:
        write(f'{RP}/particles/olimpo_{nome}.json', particula(nome))
    return list(PARTES)


if __name__ == '__main__':
    import sys
    im = atlas()
    im.resize((im.width * 8, im.height * 8), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/s/384451243362/scratchpad/armas5/atlas.png')
    print('ok', list(PARTES))
