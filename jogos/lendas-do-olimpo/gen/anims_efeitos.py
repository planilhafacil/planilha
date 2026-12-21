# Animações de efeito que servem para QUALQUER monstro (do add-on ou do Minecraft): as armas dos deuses tocam
# estas pelo script (playAnimation) em quem elas acertam.
#   sono  (Caduceu de Hermes): a cabeça cai no peito, cochila balançando e os braços caem; 4 s (chefões 1,5 s).
#   tonto (Lira de Apolo): a cabeça e o tronco rodam em círculo, como quem perdeu o equilíbrio; 3 s.
# Cada uma tem a duração certa e acaba sozinha (não fica em loop), entrando e saindo suave.
# Os monstros do Minecraft chamam os ossos de rightArm/leftArm; os do add-on, de right_arm/left_arm: a mesma
# animação mexe nos dois (osso que não existe no modelo é ignorado pelo jogo).

PREFIXO = 'animation.olimpo.efeito.'


def _fade(dur, entra=0.3, sai=0.4):
    return f'(math.clamp(q.anim_time / {entra}, 0, 1) * math.clamp(({dur} - q.anim_time) / {sai}, 0, 1))'


def _bracos(rot):
    out = {}
    for nome in ('rightArm', 'right_arm'):
        out[nome] = {'rotation': rot(1)}
    for nome in ('leftArm', 'left_arm'):
        out[nome] = {'rotation': rot(-1)}
    return out


def sono(dur):
    f = _fade(dur, 0.35, 0.5)
    cochilo = 'math.sin(q.anim_time * 140) * 5'   # a cabeça cai e levanta um pouco, devagar (respiração de quem dorme)
    b = {'head': {'rotation': [f'(32 + {cochilo}) * {f}', 0, f'8 * {f}']},
         'body': {'rotation': [f'(8 + math.sin(q.anim_time * 140) * 1.5) * {f}', 0, 0]}}
    b.update(_bracos(lambda s: [f'22 * {f}', 0, f'{s * 7} * {f}']))
    return {'loop': False, 'animation_length': dur, 'bones': b}


def tonto(dur):
    f = _fade(dur, 0.2, 0.5)
    roda = lambda amp, fase=0: f'math.sin(q.anim_time * 420 + {fase}) * {amp} * {f}'
    b = {'head': {'rotation': [roda(9, 90), 0, roda(16)]},
         'body': {'rotation': [roda(3, 90), 0, roda(6, 40)]}}
    b.update(_bracos(lambda s: [roda(10, 180), 0, f'{s * 14} * {f}']))
    return {'loop': False, 'animation_length': dur, 'bones': b}


DUR = {'sono': 4.0, 'sono_curto': 1.5, 'tonto': 3.0}


def animacoes():
    A = {PREFIXO + 'sono': sono(DUR['sono']), PREFIXO + 'sono_curto': sono(DUR['sono_curto']), PREFIXO + 'tonto': tonto(DUR['tonto'])}
    return {'format_version': '1.8.0', 'animations': A}


def gerar(RP, write):
    d = animacoes()
    write(RP + '/animations/olimpo_efeitos.animation.json', d)
    return d


if __name__ == '__main__':
    print(list(animacoes()['animations']))
