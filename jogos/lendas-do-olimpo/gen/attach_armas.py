# Armas e relíquias em 3D na mão do jogador (attachables), feitas com gen/armas3d.py.
#
# Como o tridente e o escudo do próprio Minecraft: o osso da arma tem "binding" para o osso da mão em que o item
# está (rightitem ou leftitem). No jogo, o ponto (0, 24, 0) deste modelo cai no pivô desse osso da mão.
# A mão fecha em volta do ponto PEGA (um pouco abaixo e à frente do pivô do rightitem do jogador).
import armas3d as A
from geo import Model

PEGA = [0, 22.5, -1]          # centro do punho fechado (no sistema do attachable)
PIVO = {'escudo': [1, 15.5, 3]}   # pivô do osso (o resto gira em volta do punho)
PLANO_ESP = 'x'
BIND = 'q.item_slot_to_bone_name(c.item_slot)'

# item -> (pose, construtor)
def _esp(tipo):
    return lambda o: A.espada(o, PEGA, 1.0, tipo=tipo, plano=PLANO_ESP)

ITENS = {
    'espada_bronze': ('espada', _esp('bronze')),
    'espada_fogo': ('espada', _esp('fogo')),
    'espada_gelo': ('espada', _esp('gelo')),
    'espada_raio': ('espada', _esp('raio')),
    'espada_veneno': ('espada', _esp('veneno')),
    'lanca_bronze': ('haste', lambda o: A.lanca(o, PEGA, 0.85, plano='z', baixo=10, cima=20)),
    'machado_duplo': ('pesada', lambda o: A.labris(o, PEGA, 0.85, plano='z', baixo=4, cima=12)),
    'martelo_ciclope': ('pesada', lambda o: A.martelo(o, PEGA, 0.85, plano='z', baixo=4, cima=11)),
    'foice_cronos': ('haste', lambda o: A.foice(o, PEGA, 0.8, plano='z', baixo=10, cima=18, luz='#7ad8ff')),
    'bidente_hades': ('haste', lambda o: A.bidente(o, PEGA, 0.85, plano='z', baixo=10, cima=17)),
    'tridente_poseidon': ('haste', lambda o: A.tridente(o, PEGA, 0.85, plano='z', baixo=10, cima=17, luz='#7ae8ff')),
    'raio_mestre': ('raio', None),
    # a Égide fica no mesmo lugar que o escudo do Minecraft (placa de pé em z≈-1..0, alça atrás), para usar
    # as mesmas posições do escudo na mão direita e na esquerda
    'egide': ('escudo', lambda o: A.egide(o, [1, 28, -0.95], 1.35)),
}
for _d in A.SIMBOLO:
    ITENS['reliquia_' + _d] = ('medalhao', (lambda d: lambda o: A.medalhao(o, [PEGA[0], PEGA[1] + 4.2, PEGA[2]], d, 0.95))(_d))


def _raio(o):
    import models_ceu
    models_ceu.keraunos(o, PEGA[0], PEGA[1], PEGA[2], 11, escala=0.85)


# Posição da arma na mão (osso 'arma', em volta de PEGA).
# terceira: a pessoa vê de fora; primeira: o que você vê na tela.
POSES = {
    # ajustadas no emulador do jogador (prev_armas/sim.html), calibrado com o tridente e o escudo do jogo
    'espada':   {'terceira': {'rotation': [60, 0, 0]}, 'primeira': {'rotation': [95, 12, 15]}},
    'haste':    {'terceira': {'rotation': [30, 0, 0]}, 'primeira': {'rotation': [95, 12, 15]}},
    'pesada':   {'terceira': {'rotation': [40, 0, 0]}, 'primeira': {'rotation': [95, 12, 15]}},
    'raio':     {'terceira': {'rotation': [60, 0, 0]}, 'primeira': {'rotation': [95, 12, 15]}},
    # escudo: mesmos números do escudo do Minecraft (cada mão tem a sua posição; na esquerda ele é espelhado)
    'escudo':   {'terceira': {'position': ["c.item_slot == 'main_hand' ? -0.4 : -1.6", 9.0, 9.3], 'rotation': [-90.0, 0.0, 90.0],
                              'scale': ["c.item_slot == 'main_hand' ? 1.0 : -1.0", -1.0, "c.item_slot == 'main_hand' ? -1.0 : 1.0"]},
                 'primeira': {'position': ["c.item_slot == 'main_hand' ? 5.3 : -13.5", "c.item_slot == 'main_hand' ? 26.0 : -5.8", "c.item_slot == 'main_hand' ? 0.4 : 5.1"],
                              'rotation': ["c.item_slot == 'main_hand' ? 91.0 : 1.0", "c.item_slot == 'main_hand' ? 65.0 : 176.0", "c.item_slot == 'main_hand' ? -43.0 : -2.5"]}},
    'medalhao': {'terceira': {'rotation': [60, 0, 0]}, 'primeira': {'rotation': [0, 45, 0], 'position': [0, -7, -2]}},
}


def modelo(item):
    """Modelo 3D do item (um osso só, preso na mão por binding)."""
    pose, f = ITENS[item]
    m = Model('geometry.olimpo.mao_' + item, 64)
    o = m.bone('arma', list(PIVO.get(pose, PEGA)))
    (f or _raio)(o)
    geo, img = m.build()
    geo['format_version'] = '1.16.0'
    geo['minecraft:geometry'][0]['bones'][0]['binding'] = BIND
    return geo, img


def animacoes():
    an = {}
    for pose, P in POSES.items():
        for vista, ch in P.items():
            an[f'animation.olimpo.mao.{pose}.{vista}'] = {'loop': True, 'bones': {'arma': ch}}
    return {'format_version': '1.10.0', 'animations': an}


def attachable(item):
    pose = ITENS[item][0]
    return {'format_version': '1.10.0', 'minecraft:attachable': {'description': {
        'identifier': f'olimpo:{item}',
        'materials': {'default': 'entity_alphatest', 'enchanted': 'entity_alphatest_glint'},
        'textures': {'default': f'textures/attachables/olimpo_{item}', 'enchanted': 'textures/misc/enchanted_item_glint'},
        'geometry': {'default': f'geometry.olimpo.mao_{item}'},
        'animations': {'primeira': f'animation.olimpo.mao.{pose}.primeira', 'terceira': f'animation.olimpo.mao.{pose}.terceira'},
        'scripts': {'animate': [{'primeira': 'c.is_first_person'}, {'terceira': '!c.is_first_person'}]},
        'render_controllers': ['controller.render.item_default']}}}


def gerar(rp, write):
    """Escreve no RP: modelos, texturas, animações e attachables de todas as armas e relíquias."""
    import os
    os.makedirs(f'{rp}/textures/attachables', exist_ok=True)
    for item in ITENS:
        geo, img = modelo(item)
        write(f'{rp}/models/entity/olimpo_mao_{item}.geo.json', geo)
        img.save(f'{rp}/textures/attachables/olimpo_{item}.png')
        write(f'{rp}/attachables/olimpo_mao_{item}.json', attachable(item))
    write(f'{rp}/animations/olimpo_mao.animation.json', animacoes())
    return list(ITENS)
