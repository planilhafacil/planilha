# Física dos monstros (lado visual).
# - inclina o corpo ao correr e ao virar, com molas (balança e volta);
# - partes soltas (cabelo, rabo, crista, tanga) balançam atrasadas;
# - tranco para trás ao apanhar; cambalhota quando é jogado no ar;
# - golpe: animação de ataque tocada pelo script (playAnimation);
# - pedaços: ao morrer, o corpo se desmancha em partes que voam e quicam.
import copy

# Molang rodado a cada quadro, antes das animações. As variáveis guardam o estado das molas.
PRE = [
    "variable.dt = math.clamp(query.delta_time, 0.0, 0.05);",
    # quanto o corpo girou neste quadro (para inclinar nas curvas)
    "variable.yd = query.body_y_rotation - variable.yant;",
    "variable.yd = variable.yd > 180 ? variable.yd - 360 : (variable.yd < -180 ? variable.yd + 360 : variable.yd);",
    "variable.yant = query.body_y_rotation;",
    # inclinação para frente ao correr (mola firme)
    "variable.ia = math.clamp(query.ground_speed * 3.2, 0, 14);",
    "variable.iv = variable.iv + ((variable.ia - variable.inc) * 70 - variable.iv * 11) * variable.dt;",
    "variable.inc = variable.inc + variable.iv * variable.dt;",
    # inclinação para o lado nas curvas
    "variable.la = math.clamp(variable.yd / math.max(variable.dt, 0.005) * -0.05, -12, 12);",
    "variable.lv = variable.lv + ((variable.la - variable.lad) * 70 - variable.lv * 11) * variable.dt;",
    "variable.lad = variable.lad + variable.lv * variable.dt;",
    # partes penduradas: mola mole, que passa do ponto e volta (balanço)
    "variable.ba = variable.inc * 1.8 - math.clamp(query.vertical_speed * 6, -25, 25);",
    "variable.bv = variable.bv + ((variable.ba - variable.bal) * 45 - variable.bv * 4) * variable.dt;",
    "variable.bal = variable.bal + variable.bv * variable.dt;",
    "variable.sa = variable.lad * 2.2;",
    "variable.sv = variable.sv + ((variable.sa - variable.bls) * 45 - variable.sv * 4) * variable.dt;",
    "variable.bls = variable.bls + variable.sv * variable.dt;",
    # tranco ao apanhar (o hurt_time começa em 10 e desce)
    "variable.ta = query.hurt_time > 6 ? 14 : 0;",
    "variable.tv = variable.tv + ((variable.ta - variable.tr) * 260 - variable.tv * 14) * variable.dt;",
    "variable.tr = variable.tr + variable.tv * variable.dt;",
    # cambalhota: apanhou e saiu do chão
    "variable.voo = (query.hurt_time > 0 && !query.is_on_ground) ? 1 : (query.is_on_ground ? 0 : variable.voo);",
    "variable.ca = variable.voo * 55;",
    "variable.cv = variable.cv + ((variable.ca - variable.cb) * 60 - variable.cv * 8) * variable.dt;",
    "variable.cb = variable.cb + variable.cv * variable.dt;",
]

B6 = [['head'], ['body'], ['right_arm'], ['left_arm'], ['right_leg'], ['left_leg']]

# k = quanto o corpo inclina (chefões grandes inclinam menos); t = força do tranco; voa = não faz cambalhota
# bal = partes que balançam (positivo: penduradas; negativo: em pé, como crista e antena)
CFG = {
    'hoplita': dict(k=1.0, t=1.0, bal={'crista': -0.5}, golpe=('braco', 'right_arm'), pedacos=B6),
    'centauro': dict(k=0.5, t=0.8, bal={'tail': 1.0, 'cabelo': 0.8}, golpe=('coice',),
                     pedacos=[['body', 'tail'], ['torso'], ['head'], ['right_arm'], ['left_arm'], ['leg_fl'], ['leg_fr'], ['leg_bl'], ['leg_br']]),
    'aracne': dict(k=0.4, t=0.8, bal={'abdomen': -0.3, 'cabelo': 0.8}, golpe=('mordida', ['torso']),
                   pedacos=[['abdomen'], ['thorax'], ['torso'], ['head']]),
    'automato': dict(k=1.0, t=1.0, bal={'antena': -1.2}, golpe=('dois_bracos',), pedacos=B6),
    'sombra': dict(k=0.6, t=1.0, voa=True, bal={'manto': 0.7}, golpe=('dois_bracos',),
                   pedacos=[['head'], ['body'], ['manto'], ['right_arm'], ['left_arm']]),
    'harpia': dict(k=0.5, t=1.0, voa=True, bal={'cauda': 0.9, 'cabelo': 0.8}, golpe=('garras',),
                   pedacos=[['head'], ['body'], ['right_wing'], ['left_wing'], ['right_leg'], ['left_leg']]),
    'feiticeira': dict(k=0.8, t=1.0, bal={'cabelo': 0.9, 'dress': 0.35}, golpe=('feitico',),
                       pedacos=[['head'], ['body'], ['dress'], ['right_arm'], ['left_arm']]),
    'tritao': dict(k=1.0, t=1.0, bal={'barbatana': -0.6}, golpe=('braco', 'right_arm'), pedacos=B6),
    'filhote_hidra': dict(k=0.5, t=1.0, bal={'tail1': 0.6}, golpe=('mordida', ['head', 'head1', 'head2']),
                          pedacos=[['body'], ['neck0'], ['neck1'], ['neck2']]),
    'minotauro': dict(k=0.6, t=0.5, bal={'tanga': 0.9}, golpe=('machado',), pedacos=B6),
    'medusa': dict(k=0.5, t=0.5, bal={}, golpe=('braco', 'right_arm'),
                   pedacos=[['body'], ['head'], ['right_arm'], ['left_arm'], ['tail1'], ['tail2']]),
    'hidra': dict(k=0.25, t=0.4, bal={'pescoco%d' % i: -0.3 for i in range(1, 6)}, golpe=('mordida', ['cabeca%d' % i for i in range(1, 6)]),
                  pedacos=[['body'], ['tail1']] + [['pescoco%d' % i] for i in range(1, 6)]),
    'ciclope': dict(k=0.5, t=0.5, bal={}, golpe=('dois_bracos',), pedacos=B6, fora=['pedra_mao']),
    # Nether
    'furia': dict(k=0.6, t=1.0, voa=True, bal={'cabelo': 0.9, 'manto': 0.6, 'chicote_ponta': 1.2}, golpe=('braco', 'right_arm'),
                  pedacos=[['head'], ['body'], ['manto'], ['right_arm'], ['left_arm'], ['right_wing'], ['left_wing']]),
    'alma_penada': dict(k=0.15, t=0.5, voa=True, bal={'fio%d' % i: 0.8 for i in range(9)}, golpe=('cuspe',),
                        pedacos=[['body'], ['right_arm'], ['left_arm'], ['fio0', 'fio1', 'fio2'], ['fio3', 'fio4', 'fio5'], ['fio6', 'fio7', 'fio8']]),
    'guerreiro_tartaro': dict(k=1.0, t=1.0, bal={'crista': -0.5}, golpe=('braco', 'right_arm'), pedacos=B6),
    'salamandra': dict(k=0.4, t=0.8, bal={'tail1': 0.5}, golpe=('mordida', ['head']),
                       pedacos=[['body'], ['head'], ['tail1'], ['leg_fl'], ['leg_fr'], ['leg_bl'], ['leg_br']]),
    'javali': dict(k=0.5, t=0.6, bal={'crina': -0.4, 'tail': 0.8}, golpe=('chifrada',),
                   pedacos=[['body'], ['head'], ['leg_fl'], ['leg_fr'], ['leg_bl'], ['leg_br']]),
}
# Submundo
CFG['cerbero'] = dict(k=0.35, t=0.4, bal={'tail1': 0.35}, golpe=('mordida', ['head', 'cabeca_d', 'cabeca_e']),
                      pedacos=[['body'], ['head'], ['cabeca_d'], ['cabeca_e'], ['leg_fl'], ['leg_fr'], ['leg_bl'], ['leg_br'], ['tail1']])
CFG['cerbero_amigo'] = dict(CFG['cerbero'], pedacos=[])
CFG['cerberinho'] = dict(k=0.6, t=1.0, bal={'tail': -0.6}, golpe=('mordida', ['head', 'cabeca_d', 'cabeca_e']), pedacos=[])
CFG['hades'] = dict(k=0.5, t=0.4, bal={'manto': 0.6, 'barba': 0.5, 'dress': 0.25}, golpe=('braco', 'right_arm'),
                    pedacos=[['head'], ['body'], ['dress'], ['manto'], ['right_arm'], ['left_arm']])
# Titã Cronos: gigante, inclina pouco; o cabelo, a barba, a capa, a saia e a ampulheta na corrente balançam; golpe de foice
CFG['cronos'] = dict(k=0.3, t=0.3, bal={'manto': 0.5, 'barba': 0.45, 'dress': 0.2, 'cabelo': 0.55, 'ampulheta': 0.8}, golpe=('foice',),
                     pedacos=[['head'], ['body'], ['dress'], ['manto'], ['right_arm'], ['left_arm'], ['right_leg'], ['left_leg'], ['anel']])
for _v in ('satiro', 'satiro_bruto', 'satiro_morto'):
    CFG[_v] = dict(k=1.0, t=1.0, bal={'barba': 0.8, 'cauda': 0.9}, golpe=('braco', 'right_arm'), pedacos=B6)
CFG['javali_morto'] = dict(CFG['javali'])
# guerreiro fantasma do Exército dos Mortos: balança a capa e a crista; some em fumaça (sem pedaços)
CFG['sombra_guerreiro'] = dict(k=1.0, t=1.0, bal={'crista': -0.5, 'capa': 0.8}, golpe=('braco', 'right_arm'), pedacos=[])

def _kf(*pontos):
    return {('%.2f' % t): list(v) for t, v in pontos}

def anim_golpe(mid, cfg, names):
    g = cfg.get('golpe')
    if not g: return None
    b, dur = {}, 0.5
    tipo = g[0]
    if tipo == 'braco':
        b[g[1]] = {'rotation': _kf((0, (0, 0, 0)), (0.08, (-75, 0, 0)), (0.28, (-25, 0, 0)), (0.45, (0, 0, 0)))}
        if 'body' in names: b['body'] = {'rotation': _kf((0, (0, 0, 0)), (0.08, (0, 14, 0)), (0.45, (0, 0, 0)))}
    elif tipo == 'dois_bracos':
        for a in ('right_arm', 'left_arm'):
            b[a] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-115, 0, 0)), (0.24, (-35, 0, 0)), (0.5, (0, 0, 0)))}
    elif tipo == 'machado':
        b['right_arm'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-140, 0, 0)), (0.26, (-15, 0, 0)), (0.6, (0, 0, 0)))}
        b['body'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-6, 10, 0)), (0.26, (8, -6, 0)), (0.6, (0, 0, 0)))}
        dur = 0.6
    elif tipo == 'coice':
        for l in ('leg_fl', 'leg_fr'):
            b[l] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-65, 0, 0)), (0.3, (-15, 0, 0)), (0.45, (0, 0, 0)))}
        b['torso'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-14, 0, 0)), (0.45, (0, 0, 0)))}
    elif tipo == 'garras':
        for l in ('right_leg', 'left_leg'):
            b[l] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-70, 0, 0)), (0.35, (0, 0, 0)))}
    elif tipo == 'feitico':
        b['right_arm'] = {'rotation': _kf((0, (0, 0, 0)), (0.12, (-135, 0, -10)), (0.4, (-110, 0, -10)), (0.65, (0, 0, 0)))}
        b['left_arm'] = {'rotation': _kf((0, (0, 0, 0)), (0.12, (-135, 0, 10)), (0.4, (-110, 0, 10)), (0.65, (0, 0, 0)))}
        dur = 0.65
    elif tipo == 'foice':
        # levanta a foice por cima do ombro e corta na diagonal, girando o corpo
        b['right_arm'] = {'rotation': _kf((0, (0, 0, 0)), (0.18, (-150, 0, 25)), (0.36, (-20, 0, -25)), (0.8, (0, 0, 0)))}
        b['body'] = {'rotation': _kf((0, (0, 0, 0)), (0.18, (-4, 18, 0)), (0.36, (6, -16, 0)), (0.8, (0, 0, 0)))}
        dur = 0.8
    elif tipo == 'chifrada':
        b['head'] = {'rotation': _kf((0, (0, 0, 0)), (0.12, (22, 0, 0)), (0.26, (-38, 0, 0)), (0.5, (0, 0, 0)))}
        b['body'] = {'rotation': _kf((0, (0, 0, 0)), (0.12, (4, 0, 0)), (0.26, (-6, 0, 0)), (0.5, (0, 0, 0)))}
    elif tipo == 'cuspe':
        b['body'] = {'rotation': _kf((0, (0, 0, 0)), (0.15, (-10, 0, 0)), (0.3, (12, 0, 0)), (0.6, (0, 0, 0)))}
        for a in ('right_arm', 'left_arm'):
            b[a] = {'rotation': _kf((0, (0, 0, 0)), (0.15, (-40, 0, 0)), (0.3, (-60, 0, 0)), (0.6, (0, 0, 0)))}
        dur = 0.6
    elif tipo == 'bote':
        # bote de serpente: a cabeça recua com a boca aberta e ataca para frente, fechando a mandíbula
        b['head'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (-22, 0, 0)), (0.2, (18, 0, 0)), (0.5, (0, 0, 0)))}
        b['mandibula'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (38, 0, 0)), (0.2, (-2, 0, 0)), (0.5, (0, 0, 0)))}
        if 'seg1' in names: b['seg1'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (8, 0, 0)), (0.2, (-6, 0, 0)), (0.5, (0, 0, 0)))}
    elif tipo == 'garras_ave':
        # águia: joga as patas para frente com as garras abertas, o corpo empina e o bico bate junto
        for l in ('leg_bl', 'leg_br'):
            b[l] = {'rotation': _kf((0, (0, 0, 0)), (0.12, (-115, 0, 0)), (0.3, (-70, 0, 0)), (0.55, (0, 0, 0)))}
        b['body'] = {'rotation': _kf((0, (0, 0, 0)), (0.12, (-16, 0, 0)), (0.55, (0, 0, 0)))}
        b['bico'] = {'rotation': _kf((0, (0, 0, 0)), (0.1, (28, 0, 0)), (0.2, (0, 0, 0)))}
        dur = 0.55
    elif tipo == 'mordida':
        for h in g[1]:
            if h in names: b[h] = {'rotation': _kf((0, (0, 0, 0)), (0.06, (-18, 0, 0)), (0.16, (28, 0, 0)), (0.4, (0, 0, 0)))}
    b = {k: v for k, v in b.items() if k in names}
    if not b: return None
    return {'loop': False, 'animation_length': dur, 'bones': b}

def anim_fisica(mid, cfg, names):
    k, t = cfg['k'], cfg['t']
    raiz = "variable.inc * %g - variable.tr * %g" % (k, t)
    if not cfg.get('voa'): raiz += " - variable.cb * %g" % max(k, 0.4)
    bones = {'root': {'rotation': [raiz, 0, "variable.lad * %g" % k]}}
    for bn, f in cfg['bal'].items():
        if bn in names:
            bones[bn] = {'rotation': ["variable.bal * %g" % f, 0, "variable.bls * %g" % f]}
    return {'loop': True, 'bones': bones}

def anims(mid, names):
    """Animações extras de física para o monstro: (dict de animações, nomes curtos que rodam sempre)."""
    cfg = CFG.get(mid)
    if not cfg: return {}, []
    out = {'animation.olimpo.%s.fisica' % mid: anim_fisica(mid, cfg, names)}
    g = anim_golpe(mid, cfg, names)
    if g: out['animation.olimpo.%s.golpe' % mid] = g
    return out, ['fisica']

# ---------------------------------------------------------------- pedaços ao morrer
def _desc(bones, top, grupos_top):
    """Ossos do grupo: o osso de cima e os filhos dele (menos os que são de outro grupo)."""
    filhos = {}
    for b in bones:
        filhos.setdefault(b.get('parent'), []).append(b['name'])
    out, pilha = [], [top]
    while pilha:
        n = pilha.pop()
        out.append(n)
        for f in filhos.get(n, []):
            if f not in grupos_top: pilha.append(f)
    return out

def pedacos(mid, geo, base_idx):
    """Cria uma geometria para cada pedaço do monstro. Devolve (geometrias, dados para o script)."""
    cfg = CFG.get(mid)
    if not cfg: return [], []
    g = geo['minecraft:geometry'][0]
    bones = g['bones']
    por_nome = {b['name']: b for b in bones}
    tops = {t for grupo in cfg['pedacos'] for t in grupo}
    geos, dados = [], []
    for grupo in cfg['pedacos']:
        nomes = []
        for t in grupo:
            if t in por_nome: nomes += _desc(bones, t, tops - {t})
        nomes = [n for n in nomes if n not in cfg.get('fora', ())]
        cubos = [c for n in nomes for c in por_nome[n].get('cubes', [])]
        if not cubos: continue
        lo = [min(c['origin'][i] for c in cubos) for i in range(3)]
        hi = [max(c['origin'][i] + c['size'][i] for c in cubos) for i in range(3)]
        cx, cz = (lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2
        y0, h = lo[1], hi[1] - lo[1]
        mv = lambda p: [round(p[0] - cx, 3), round(p[1] - y0, 3), round(p[2] - cz, 3)]
        nb = [{'name': 'root', 'pivot': [0, 0, 0]}, {'name': 'giro', 'parent': 'root', 'pivot': [0, round(h / 2, 3), 0]}]
        for n in nomes:
            b = copy.deepcopy(por_nome[n])
            b['pivot'] = mv(b['pivot'])
            b['parent'] = b.get('parent') if b.get('parent') in nomes else 'giro'
            for c in b.get('cubes', []):
                c['origin'] = mv(c['origin'])
                if 'pivot' in c: c['pivot'] = mv(c['pivot'])
            nb.append(b)
        idx = base_idx + len(geos)
        tam = max(hi[0] - lo[0], hi[2] - lo[2], h) / 16
        geos.append({'description': {'identifier': 'geometry.olimpo.pedaco_%d' % idx,
                                     'texture_width': g['description']['texture_width'],
                                     'texture_height': g['description']['texture_height'],
                                     'visible_bounds_width': round(tam * 2 + 1, 1), 'visible_bounds_height': round(tam * 2 + 1, 1),
                                     'visible_bounds_offset': [0, round(h / 32, 2), 0]},
                     'bones': nb})
        d = {'i': idx, 'x': round(cx / 16, 3), 'y': round(y0 / 16, 3), 'z': round(cz / 16, 3), 'h': round(h / 16, 3)}
        if mid == 'hidra' and grupo[0] in ('pescoco4', 'pescoco5'):
            d['cab'] = int(grupo[0][-1])
        dados.append(d)
    return geos, dados

# Molang dos pedaços: giram no ar, param de girar no chão e encolhem no fim.
PRE_PEDACO = [
    "variable.dt = math.clamp(query.delta_time, 0.0, 0.05);",
    "variable.vx = variable.ok ? variable.vx : math.random(-720, 720);",
    "variable.vz = variable.ok ? variable.vz : math.random(-540, 540);",
    "variable.ok = 1;",
    "variable.vx = query.is_on_ground ? variable.vx * 0.82 : variable.vx;",
    "variable.vz = query.is_on_ground ? variable.vz * 0.82 : variable.vz;",
    "variable.ax = variable.ax + variable.vx * variable.dt;",
    "variable.az = variable.az + variable.vz * variable.dt;",
]
ESC = "query.property('olimpo:escala') * math.clamp((3.0 - query.life_time) / 0.6, 0, 1)"
ANIM_PEDACO = {'animation.olimpo.pedaco.giro': {'loop': True, 'bones': {
    'giro': {'rotation': ['variable.ax', 0, 'variable.az']},
    'root': {'scale': [ESC, ESC, ESC]}}}}

# Montarias (Etapa 6): balançam crina e rabo; não fazem cambalhota (voam/nadam) e não se desmancham ao morrer
CFG['pegaso'] = dict(k=0.4, t=0.6, voa=True, bal={'crina': -0.5, 'tail': 0.9}, pedacos=[])
CFG['grifo'] = dict(k=0.35, t=0.5, voa=True, bal={'tail': 0.8}, golpe=('mordida', ['head']), pedacos=[])
CFG['hipocampo'] = dict(k=0.4, t=0.6, voa=True, bal={'crina': -0.4}, pedacos=[])

# Mar (Etapa 3): a Ceto é comprida e pesada (inclina pouco, não dá cambalhota) e dá o bote; Poseidon balança
# a capa, a barba e o cabelo; o filhote e a montaria não se desmancham.
CFG['ceto'] = dict(k=0.2, t=0.3, voa=True, bal={}, golpe=('bote',),
                   pedacos=[['head'], ['seg1'], ['seg4'], ['seg7']])
CFG['filhote_ceto'] = dict(k=0.5, t=1.0, voa=True, bal={}, golpe=('bote',), pedacos=[])
CFG['ceto_montaria'] = dict(k=0.3, t=0.5, voa=True, bal={}, pedacos=[])
CFG['poseidon'] = dict(k=0.5, t=0.4, bal={'manto': 0.6, 'barba': 0.5, 'dress': 0.25, 'cabelo': 0.6}, golpe=('braco', 'right_arm'),
                       pedacos=[['head'], ['body'], ['dress'], ['manto'], ['right_arm'], ['left_arm']])

# Céu (Etapa 4): a Águia de Zeus é enorme (inclina pouco) e ataca com as garras; Zeus balança a capa, a barba e o
# cabelo; o filhote e a montaria não se desmancham.
CFG['aguia'] = dict(k=0.3, t=0.4, voa=True, bal={'tail': 0.5, 'nuca': 0.7}, golpe=('garras_ave',),
                    pedacos=[['head'], ['body'], ['right_wing'], ['left_wing'], ['tail']])
CFG['filhote_aguia'] = dict(k=0.6, t=1.0, bal={'tail': 0.6}, golpe=('mordida', ['head']), pedacos=[])
CFG['aguia_montaria'] = dict(k=0.35, t=0.5, voa=True, bal={'tail': 0.8}, golpe=('garras_ave',), pedacos=[])
CFG['zeus'] = dict(k=0.45, t=0.35, bal={'manto': 0.6, 'barba': 0.5, 'dress': 0.25, 'cabelo': 0.6}, golpe=('braco', 'right_arm'),
                   pedacos=[['head'], ['body'], ['dress'], ['manto'], ['right_arm'], ['left_arm']])
