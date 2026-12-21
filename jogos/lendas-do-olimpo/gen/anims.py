# Animações geradas por tipo de corpo.
W = 'query.anim_time * 38.17'
# asa dobrada (graus): parte de dentro x, y, z e a ponta y, z (lado direito; o esquerdo é o espelho)
ASA_DOBRA = (-80, 90, 0, -8, 0)
# variável das montarias, calculada antes das animações (asa: 0 no chão, 1 voando ou nadando)
PRE_MONTARIA = {'asas': 'variable.asa = math.lerp(variable.asa ?? 0, query.is_on_ground ? 0 : 1, 0.15);',
                'nado': 'variable.asa = math.lerp(variable.asa ?? 0, query.is_in_water ? 1 : 0, 0.15);'}

def cosw(amp, phase=0):
    return 'math.cos(%s%s) * %s' % (W, (' + %d' % phase) if phase else '', amp)

def anims_for(mid, spec, bone_names):
    ns = 'animation.olimpo.%s' % mid
    walk, idle = {}, {}
    has = lambda b: b in bone_names
    k = spec.get('walk')
    if k == 'biped':
        walk['right_leg'] = {'rotation': [cosw(40), 0, 0]}
        walk['left_leg'] = {'rotation': [cosw(-40), 0, 0]}
        a = 12 if spec.get('arms_static') else 30
        # martelo no ombro (Ciclope): o braço da arma quase não balança
        if has('right_arm'): walk['right_arm'] = {'rotation': [cosw(-4 if spec.get('ombro') else -a), 0, 0]}
        if has('left_arm'): walk['left_arm'] = {'rotation': [cosw(a), 0, 0]}
        if has('right_arm'): idle['right_arm'] = {'rotation': [0, 0, 'math.sin(query.life_time * 60) * 2 + 2']}
        if has('left_arm'): idle['left_arm'] = {'rotation': [0, 0, '-math.sin(query.life_time * 60) * 2 - 2']}
    elif k == 'quad':
        walk['leg_fl'] = {'rotation': [cosw(30), 0, 0]}
        walk['leg_br'] = {'rotation': [cosw(30), 0, 0]}
        walk['leg_fr'] = {'rotation': [cosw(-30), 0, 0]}
        walk['leg_bl'] = {'rotation': [cosw(-30), 0, 0]}
        if spec.get('arms'):
            walk['right_arm'] = {'rotation': [cosw(-15), 0, 0]}
            walk['left_arm'] = {'rotation': [cosw(15), 0, 0]}
            idle['right_arm'] = {'rotation': [0, 0, 'math.sin(query.life_time * 60) * 2 + 3']}
            idle['left_arm'] = {'rotation': [0, 0, '-math.sin(query.life_time * 60) * 2 - 3']}
    elif k == 'spider':
        for i in range(4):
            for s, sg in (('r', 1), ('l', -1)):
                ph = 0 if (i + (s == 'l')) % 2 == 0 else 180
                walk['leg_%s%d' % (s, i)] = {'rotation': [0, cosw(18 * sg, ph), 'math.max(0, math.sin(%s + %d)) * %d' % (W, ph, 12 * sg)]}
        idle['torso'] = {'rotation': ['math.sin(query.life_time * 50) * 3', 0, 0]}
    elif k == 'float':
        idle['root'] = {'position': [0, 'math.sin(query.life_time * 110) * 1.2 + 1.5', 0]}
        idle['right_arm'] = {'rotation': ['math.sin(query.life_time * 80) * 8', 0, 4]}
        idle['left_arm'] = {'rotation': ['-math.sin(query.life_time * 80) * 8', 0, -4]}
        walk['body'] = {'rotation': ['math.min(15, query.modified_move_speed * 30)', 0, 0]}
    elif k == 'fly':
        idle['right_wing'] = {'rotation': [0, 0, 'math.sin(query.life_time * 650) * 35']}
        idle['left_wing'] = {'rotation': [0, 0, '-math.sin(query.life_time * 650) * 35']}
        idle['root'] = {'position': [0, 'math.sin(query.life_time * 650 - 90) * 0.8', 0]}
        idle['right_leg'] = {'rotation': [25, 0, 0]}
        idle['left_leg'] = {'rotation': [25, 0, 0]}
    elif k == 'robe':
        walk['dress'] = {'rotation': [cosw(5), 0, 0]}
        walk['right_arm'] = {'rotation': [cosw(-20), 0, 0]}
        walk['left_arm'] = {'rotation': [cosw(20), 0, 0]}
        idle['left_arm'] = {'rotation': [0, 0, '-math.sin(query.life_time * 60) * 2 - 2']}
    elif k == 'serpent':
        idle['tail1'] = {'rotation': [0, 'math.sin(query.life_time * 200) * 15', 0]}
        idle['tail2'] = {'rotation': [0, 'math.sin(query.life_time * 200 - 60) * 20', 0]}
        for i, n in enumerate(('neck0', 'neck1', 'neck2')):
            idle[n] = {'rotation': ['math.sin(query.life_time * 120 + %d) * 6' % (i * 90), 0, 0]}
    elif k == 'medusa':
        idle['tail1'] = {'rotation': [0, 'math.sin(query.life_time * 90) * 6', 0]}
        idle['tail2'] = {'rotation': [0, 'math.sin(query.life_time * 90 - 50) * 12', 0]}
        idle['tail3'] = {'rotation': [0, 'math.sin(query.life_time * 90 - 100) * 16', 0]}
        idle['tail4'] = {'rotation': [0, 'math.sin(query.life_time * 90 - 150) * 20', 0]}
        for i in range(8):
            idle['cobra%d' % i] = {'rotation': ['math.sin(query.life_time * 260 + %d) * 10' % (i * 45), 0, 'math.cos(query.life_time * 220 + %d) * 10' % (i * 70)]}
        walk['tail2'] = {'rotation': [0, cosw(14), 0]}
        walk['tail3'] = {'rotation': [0, cosw(20, 60), 0]}
        walk['right_arm'] = {'rotation': [cosw(-18), 0, 0]}
        walk['left_arm'] = {'rotation': [cosw(18), 0, 0]}
    elif k == 'fantasma':
        idle['root'] = {'position': [0, 'math.sin(query.life_time * 60) * 3 + 4', 0]}
        for i, f in enumerate(spec.get('fios', [])):
            idle[f] = {'rotation': ['math.sin(query.life_time * 90 + %d) * 9' % (i * 40), 0, 'math.cos(query.life_time * 70 + %d) * 6' % (i * 55)]}
        idle['boca'] = {'scale': [1, 'query.is_charging ? 1.7 : 1', 1]}
    elif k == 'spin':
        idle['root'] = {'rotation': ['query.life_time * 720', 'query.life_time * 300', 0]}
    elif k == 'aguia':
        # águia gigante no ar: batida de asa lenta e pesada (a ponta vem atrasada, como pena de verdade), o corpo
        # sobe e desce com cada batida, as patas recolhidas para trás e o rabo em leque se ajeitando
        bate = 'math.sin(query.life_time * 150)'
        idle['right_wing'] = {'rotation': [0, 0, '%s * 32 + 4' % bate]}
        idle['left_wing'] = {'rotation': [0, 0, '-%s * 32 - 4' % bate]}
        idle['right_wing2'] = {'rotation': [0, 0, 'math.sin(query.life_time * 150 - 55) * 22']}
        idle['left_wing2'] = {'rotation': [0, 0, '-math.sin(query.life_time * 150 - 55) * 22']}
        idle['root'] = {'position': [0, 'math.sin(query.life_time * 150 + 180) * 2.2', 0]}
        idle['leg_bl'] = {'rotation': [55, 0, 0]}
        idle['leg_br'] = {'rotation': [55, 0, 0]}
        idle['tail'] = {'rotation': ['math.sin(query.life_time * 150 + 90) * 5', 'math.sin(query.life_time * 50) * 6', 0]}
        idle['head'] = {'rotation': ['math.sin(query.life_time * 150 + 200) * -3', 0, 0]}
        idle['bico'] = {'rotation': ['math.max(0, math.sin(query.life_time * 40)) * 6', 0, 0]}
        walk['body'] = {'rotation': ['math.min(18, query.modified_move_speed * 40)', 0, 0]}
    elif k == 'biped_ave':
        # filhote de águia no chão: anda com as duas patas, cabeça balançando e as asinhas dobradas tremendo
        walk['leg_bl'] = {'rotation': [cosw(35), 0, 0]}
        walk['leg_br'] = {'rotation': [cosw(-35), 0, 0]}
        walk['head'] = {'rotation': [cosw(6, 90), 0, 0]}
        for lado, sg in (('right', 1), ('left', -1)):
            idle[lado + '_wing'] = {'rotation': [ASA_DOBRA[0], ASA_DOBRA[1] * sg, '%g + math.sin(query.life_time * 500) * 4' % (ASA_DOBRA[2] * sg)]}
            idle[lado + '_wing2'] = {'rotation': [0, ASA_DOBRA[3] * sg, ASA_DOBRA[4] * sg]}
        idle['bico'] = {'rotation': ['math.max(0, math.sin(query.life_time * 90)) * 10', 0, 0]}
        idle['tail'] = {'rotation': [0, 'math.sin(query.life_time * 200) * 10', 0]}
    elif k == 'serpente_mar':
        # serpente do mar: cada gomo vira um pouco depois do anterior (a onda corre do pescoço até o rabo);
        # nadando, a onda fica bem mais forte. A cabeça fica firme, olhando para frente.
        n = spec['gomos']
        forca = '(0.35 + variable.asa * 1.2)' if spec.get('montaria') else '(0.45 + math.clamp(query.modified_move_speed * 3, 0, 1))'
        for i in range(1, n + 1):
            amp = round(4 + 4 * i / n, 2)
            idle['seg%d' % i] = {'rotation': ['math.sin(query.life_time * 80 - %d) * 1.5' % (i * 30),
                                              'math.sin(query.life_time * 160 - %d) * %g * %s' % (i * 40, amp, forca), 0]}
        idle['cauda'] = {'rotation': [0, 'math.sin(query.life_time * 160 - %d) * 14 * %s' % ((n + 1) * 40, forca), 0]}
        idle['mandibula'] = {'rotation': ['4 + math.sin(query.life_time * 90) * 3', 0, 0]}
        idle['nad_d'] = {'rotation': [0, 0, 'math.sin(query.life_time * 200) * 15']}
        idle['nad_e'] = {'rotation': [0, 0, '-math.sin(query.life_time * 200) * 15']}
        idle['orelha_d'] = {'rotation': [0, 'math.sin(query.life_time * 120) * 8', 0]}
        idle['orelha_e'] = {'rotation': [0, '-math.sin(query.life_time * 120) * 8', 0]}
    if spec.get('bolha'):
        # a bolha cresce para caber o monstro (propriedade olimpo:tam), treme como água e gira devagar
        esc = "query.property('olimpo:tam')"
        idle['root'] = {'scale': [esc, esc, esc]}
        idle['bolha'] = {'rotation': [0, 'query.life_time * 40', 0],
                         'scale': ['1 + math.sin(query.life_time * 300) * 0.04', '1 + math.sin(query.life_time * 300 + 120) * 0.05', '1 + math.sin(query.life_time * 300 + 240) * 0.04']}
    if spec.get('asas'):
        r, l = spec['asas']
        idle[r] = {'rotation': [0, 'math.sin(query.life_time * 240) * 25 - 15', 0]}
        idle[l] = {'rotation': [0, '-math.sin(query.life_time * 240) * 25 + 15', 0]}
    if spec.get('montaria') == 'asas':
        # asas: dobradas no chão; abertas e batendo no ar (variable.asa vai de 0 a 1 aos poucos)
        v = 'variable.asa'
        bate = 'math.sin(query.life_time * 400)'
        for lado, sg in (('right', 1), ('left', -1)):
            idle[lado + '_wing'] = {'rotation': ['(1 - %s) * %g' % (v, ASA_DOBRA[0]), '(1 - %s) * %g' % (v, ASA_DOBRA[1] * sg),
                                                 '(1 - %s) * %g + %s * (%s * %g + %g)' % (v, ASA_DOBRA[2] * sg, v, bate, 40 * sg, 5 * sg)]}
            idle[lado + '_wing2'] = {'rotation': [0, '(1 - %s) * %g' % (v, ASA_DOBRA[3] * sg),
                                                  '(1 - %s) * %g + %s * math.sin(query.life_time * 400 - 60) * %g' % (v, ASA_DOBRA[4] * sg, v, 30 * sg)]}
        # no ar as patas se dobram (as da frente para a frente, as de trás para trás)
        for perna, ang in (('leg_fl', -45), ('leg_fr', -40), ('leg_bl', 35), ('leg_br', 40)):
            idle[perna] = {'rotation': ['%s * %g' % (v, ang), 0, 0]}
    if spec.get('montaria') == 'nado' and k != 'serpente_mar':
        # cauda de peixe: ondula sempre, bem mais forte dentro da água; na água as patas vão para trás
        v = 'variable.asa'
        for i, osso in enumerate(('tail1', 'tail2', 'tail3', 'cauda')):
            idle[osso] = {'rotation': ['math.sin(query.life_time * 220 - %d) * (%g + %s * %g)' % (i * 55, 3 + i * 2, v, 7 + i * 4), 0, 0]}
        for perna, fase in (('leg_fl', 0), ('leg_fr', 120)):
            idle[perna] = {'rotation': ['%s * (45 + math.sin(query.life_time * 220 + %d) * 18)' % (v, fase), 0, 0]}
    if spec.get('tail'):
        idle[spec['tail']] = {'rotation': ['math.sin(query.life_time * 90) * 6', 'math.sin(query.life_time * 70) * 10', 0]}
    if spec.get('tailchain'):
        for i, t in enumerate(spec['tailchain']):
            idle[t] = {'rotation': [0, 'math.sin(query.life_time * 80 - %d) * %d' % (i * 50, 6 + i * 5), 0]}
    if spec.get('hydra'):
        for i in range(1, 6):
            idle['pescoco%d' % i] = {'rotation': ['math.sin(query.life_time * 110 + %d) * 6' % (i * 70), 'math.cos(query.life_time * 90 + %d) * 5' % (i * 50), 0]}
            idle['cabeca%d' % i] = {'rotation': ['math.max(0, math.sin(query.life_time * 160 + %d)) * 14' % (i * 100), 0, 0]}
    if spec.get('cabecas'):
        # cabeças dos lados do Cérbero: cada uma olha para um lado, numa hora diferente
        for i, cb in enumerate(spec['cabecas']):
            sg = -1 if i == 0 else 1
            idle[cb] = {'rotation': ['math.sin(query.life_time * 130 + %d) * 7' % (i * 120), 'math.sin(query.life_time * 45 + %d) * 12 * %d' % (i * 90, sg), 0]}
    if spec.get('chama'):
        idle[spec['chama']] = {'scale': ['1 + math.sin(query.life_time * 900) * 0.08', '1 + math.sin(query.life_time * 700 + 40) * 0.15', '1 + math.sin(query.life_time * 900) * 0.08']}
    if 'voo' in spec:
        # arma voando: inclina com o peso (propriedade olimpo:incl), treme cravada (olimpo:tremor) e gira devagar
        idle['giro'] = {'rotation': ["query.property('olimpo:incl') + math.sin(query.life_time * 4000) * query.property('olimpo:tremor')", 0,
                                     'query.life_time * %g' % spec['voo'] if spec['voo'] else 0]}
    if spec.get('gira'):
        # partes que giram sem parar (o anel de relógio do Cronos): eixo e graus por segundo
        for osso, (eixo, vel) in spec['gira'].items():
            rot = [0, 0, 0]
            rot['xyz'.index(eixo)] = 'query.life_time * %g' % vel
            idle[osso] = {'rotation': rot}
    if spec.get('ritmo'):
        # gigantes: passos mais lentos (a perna demora mais para ir e voltar a cada bloco andado)
        for v in walk.values():
            v['rotation'] = [r.replace(W, 'query.anim_time * %g' % round(38.17 * spec['ritmo'], 2)).replace(') * 40', ') * 26').replace(') * -40', ') * -26')
                             if isinstance(r, str) else r for r in v['rotation']]
    if spec.get('montaria'):
        walk = {k: v for k, v in walk.items() if has(k)}
        idle = {k: v for k, v in idle.items() if has(k)}
    out = {}
    if k == 'serpente_mar':
        n = spec['gomos']
        if spec.get('senta'):
            # sentado: o filhote se enrola como uma cobrinha
            out[ns + '.senta'] = {'loop': True, 'bones': dict({'seg%d' % i: {'rotation': [0, 46, 0]} for i in range(1, n + 1)}, head={'rotation': [-15, -25, 0]})}
        if n >= 8:
            # Enrolar (tocada pelo script): o corpo dá uma volta em quem foi pego, aperta e solta
            kf = lambda v: {'0.00': [0, 0, 0], '0.35': [3, v, 0], '1.50': [6, v + 4, 0], '2.65': [3, v, 0], '3.00': [0, 0, 0]}
            out[ns + '.enrolar'] = {'loop': False, 'animation_length': 3.0, 'bones': {'seg%d' % i: {'rotation': kf(36)} for i in range(2, n + 1)}}
    elif spec.get('senta') and k == 'biped_ave':
        # filhote de águia sentado: as patas somem embaixo da penugem e o corpo desce até o chão
        out[ns + '.senta'] = {'loop': True, 'bones': {'root': {'position': [0, -2.6, 0]}, 'leg_bl': {'scale': [1, 0.25, 1]},
                                                      'leg_br': {'scale': [1, 0.25, 1]}, 'head': {'rotation': [-10, 0, 0]}}}
    elif spec.get('senta'):
        # sentado (bichinho): patas de trás dobradas e o corpo inclinado para trás
        out[ns + '.senta'] = {'loop': True, 'bones': {'root': {'position': [0, -1.5, 0]}, 'body': {'rotation': [-22, 0, 0]},
                                                      'leg_bl': {'rotation': [-68, 0, 0]}, 'leg_br': {'rotation': [-68, 0, 0]},
                                                      'leg_fl': {'rotation': [22, 0, 0]}, 'leg_fr': {'rotation': [22, 0, 0]}}}
    if k == 'aguia':
        # tocadas pelo script: agarrar (patas para frente, garras fechando) e a ventania (três batidas fortes)
        out[ns + '.agarrar'] = {'loop': False, 'animation_length': 0.6, 'bones': {
            'leg_bl': {'rotation': {'0.00': [0, 0, 0], '0.25': [-100, 0, 0], '0.60': [-80, 0, 0]}},
            'leg_br': {'rotation': {'0.00': [0, 0, 0], '0.25': [-100, 0, 0], '0.60': [-80, 0, 0]}},
            'garra_d': {'rotation': {'0.00': [0, 0, 0], '0.35': [40, 0, 0]}}, 'garra_e': {'rotation': {'0.00': [0, 0, 0], '0.35': [40, 0, 0]}}}}
        bat = lambda a: {'0.00': [0, 0, 0], '0.25': [0, 0, a], '0.45': [0, 0, -a * 0.8], '0.70': [0, 0, a], '0.90': [0, 0, -a * 0.8],
                         '1.15': [0, 0, a], '1.35': [0, 0, -a * 0.8], '1.60': [0, 0, 0]}
        out[ns + '.ventania'] = {'loop': False, 'animation_length': 1.6, 'bones': {
            'right_wing': {'rotation': bat(45)}, 'left_wing': {'rotation': bat(-45)},
            'right_wing2': {'rotation': bat(30)}, 'left_wing2': {'rotation': bat(-30)},
            'body': {'rotation': {'0.00': [0, 0, 0], '0.20': [-35, 0, 0], '1.40': [-35, 0, 0], '1.60': [0, 0, 0]}}}}
    if walk:
        out[ns + '.walk'] = {'loop': True, 'anim_time_update': 'query.modified_distance_moved', 'bones': walk}
    if idle:
        out[ns + '.idle'] = {'loop': True, 'bones': idle}
    if mid == 'automato':
        out[ns + '.swell'] = {'loop': True, 'bones': {'root': {'scale': ['1 + query.swell_amount * 0.18', '1 + query.swell_amount * 0.1', '1 + query.swell_amount * 0.18']}}}
    return {'format_version': '1.10.0', 'animations': out}
