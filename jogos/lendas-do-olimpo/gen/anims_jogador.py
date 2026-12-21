# Movimentos do jogador (Parte 3 do realismo): andar, correr, pulo, queda, pouso, golpes das armas, esquiva e defesa.
#
# Tudo é SOMADO às animações do próprio Minecraft (o add-on não troca o jogador nem o player.entity.json, então
# não briga com outros add-ons de animação). O script toca cada movimento na hora certa com playAnimation.
#
# Convenções (Bedrock): X negativo no braço/perna = para a frente (-180 = braço reto para cima); X positivo no
# corpo/raiz = inclina para a frente; Y positivo = gira para a direita do jogador; Z positivo na raiz = tomba
# para a esquerda; Z positivo no braço direito = abre para fora (no esquerdo é o negativo). Posição: x positivo =
# esquerda do jogador, z negativo = para a frente, y = altura (em pixels; o jogador tem 32 de altura).
#
# Física: o Minecraft gira as pernas retas no quadril e o boneco "flutua" quando elas abrem. Aqui a raiz desce
# 12 * (1 - cos(ângulo da perna)) para os pés ficarem no chão; a passada é um pouco menor (mais humana) e o
# tronco gira contra o quadril, com a cabeça olhando sempre para a frente.

LISO = 'catmullrom'

# só em 3ª pessoa (na 1ª pessoa o braço da tela tem animações próprias, mais abaixo) e fora de montaria, água etc.
TP = '(1 - v.is_first_person)'
FP = 'v.is_first_person'
LIVRE = '(1 - q.is_riding) * (1 - q.is_swimming) * (1 - q.is_gliding) * (1 - q.is_sleeping) * (1 - v.is_paperdoll)'
SOLTO = LIVRE + ' * (1 - q.is_sneaking) * (1 - q.is_crawling) * (1 - q.is_emoting)'
PESADA = ("(q.is_item_name_any('slot.weapon.mainhand', 'olimpo:machado_duplo', 'olimpo:martelo_ciclope')"
          " || q.equipped_item_any_tag('slot.weapon.mainhand', 'minecraft:is_axe', 'olimpo:pesada'))")

# ossos do jogador do Minecraft (mesmos nomes em todas as skins)
LADO = {'rightarm': 'leftarm', 'leftarm': 'rightarm', 'rightleg': 'leftleg', 'leftleg': 'rightleg', 'pulso': 'pulso_esq', 'pulso_esq': 'pulso'}
# 'pulso' = osso rightItem (onde a arma 3D fica presa): girar ele gira a arma na mão, como o pulso
NOME = {'rightarm': 'rightArm', 'leftarm': 'leftArm', 'rightleg': 'rightLeg', 'leftleg': 'leftLeg',
        'body': 'body', 'waist': 'waist', 'head': 'head', 'root': 'root', 'pulso': 'rightItem', 'pulso_esq': 'leftItem'}


def _n(x):
    return round(x, 2)


# ------------------------------------------------------------------ pulso: a arma aponta para onde o golpe vai
import math
from anims_deuses import _mat

# como a arma 3D fica na mão em 3ª pessoa (attach_armas.POSES[...]['terceira']); a lâmina/haste é o +y do modelo
PEGADA = {'espada': (60, 0, 0), 'haste': (30, 0, 0), 'pesada': (40, 0, 0), 'lira': (0, 0, 0), 'corte': (45, 0, 0)}   # corte: machado, machadinha e espada curva da Arena
SEGURANDO = -18  # o Minecraft já ergue o braço 18° quando há item na mão (animation.player.holding)


def _mm(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def _mv(a, v):
    return [sum(a[i][k] * v[k] for k in range(3)) for i in range(3)]


def direcao(az, el):
    """az: 0 = para a frente, +90 = para a direita do jogador, -90 = esquerda, 180 = para trás; el: + para cima.
    (no espaço do visualizador: x = direita, y = cima, -z = frente)"""
    a, e = math.radians(az), math.radians(el)
    return [math.sin(a) * math.cos(e), math.sin(e), -math.cos(a) * math.cos(e)]


def _num(v):
    """Ângulos com Molang ('-105 + q.target_x_rotation'): para a conta do pulso vale o número da frente
    (a pose olhando reto para a frente)."""
    import re
    out = []
    for x in v:
        if isinstance(x, str):
            m = re.match(r'\s*(-?[\d.]+)', x)
            x = float(m.group(1)) if m else 0
        out.append(x)
    return tuple(out)


def pulso(cat, root, waist, braco, az, el):
    """Giro do osso rightItem (o pulso) para a arma apontar na direção (az, el), com o corpo nessa pose."""
    root, waist, braco = _num(root), _num(waist), _num(braco)
    P = _mm(_mm(_mat(root), _mat(waist)), _mat((braco[0] + SEGURANDO, braco[1], braco[2])))
    b0 = _mv(_mat(PEGADA[cat]), [0, 1, 0])
    d = direcao(az, el)
    Pt = [[P[j][i] for j in range(3)] for i in range(3)]
    dl = _mv(Pt, d)
    k = [b0[1] * dl[2] - b0[2] * dl[1], b0[2] * dl[0] - b0[0] * dl[2], b0[0] * dl[1] - b0[1] * dl[0]]
    sn = math.sqrt(sum(x * x for x in k))
    cs = sum(b0[i] * dl[i] for i in range(3))
    if sn < 1e-9:
        R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    else:
        k = [x / sn for x in k]
        th = math.atan2(sn, cs)
        c, s_, t = math.cos(th), math.sin(th), 1 - math.cos(th)
        x, y, z = k
        R = [[c + x * x * t, x * y * t - z * s_, x * z * t + y * s_],
             [y * x * t + z * s_, c + y * y * t, y * z * t - x * s_],
             [z * x * t - y * s_, z * y * t + x * s_, c + z * z * t]]
    # matriz -> ângulos do Bedrock (mesma conta de anims_deuses.arma)
    b = math.asin(max(-1, min(1, -R[2][0])))
    a = math.atan2(R[2][1], R[2][2])
    c = math.atan2(R[1][0], R[0][0])
    return (round(-math.degrees(a), 1), round(-math.degrees(b), 1), round(math.degrees(c), 1))


def _g(val, gate):
    """Valor de um canal multiplicado pela condição (0 fica 0)."""
    if isinstance(val, (int, float)):
        if abs(val) < 1e-6:
            return 0
        return '%g * %s' % (_n(val), gate)
    return '(%s) * %s' % (val, gate)


class Mov:
    """Animação por chaves: tempo -> valor somado de cada osso (rotação em graus, posição em pixels)."""

    def __init__(self, dur, loop=False, gate=None, olhar=True, cat='espada'):
        self.dur, self.loop, self.cat = dur, loop, cat
        self.gate = gate or (TP + ' * ' + LIVRE)
        self.olhar = olhar  # a cabeça desconta a inclinação do tronco (os olhos continuam no alvo)
        self.rot, self.pos = {}, {}
        self.arma = {}

    def _arco(self):
        """Entre duas chaves com a arma apontada, põe chaves no meio: o corpo vai em linha reta e a arma faz o arco
        (gira pelo caminho mais curto entre as duas direções), sem a lâmina 'pular' no meio do golpe."""
        ts = sorted(self.arma)
        for t1, t2 in zip(ts, ts[1:]):
            d1, d2 = self.arma[t1], self.arma[t2]
            om = math.acos(max(-1, min(1, sum(a * b for a, b in zip(d1, d2)))))
            for f in (1 / 3, 2 / 3):
                tm = round(t1 + (t2 - t1) * f, 3)
                for src in (self.rot, self.pos):
                    for osso, ch in src.items():
                        if osso == 'pulso' or t1 not in ch or t2 not in ch:
                            continue
                        a, b = ch[t1], ch[t2]
                        if all(isinstance(x, (int, float)) for x in a + b):
                            ch[tm] = tuple(a[i] + (b[i] - a[i]) * f for i in range(3))
                if om < 1e-6:
                    d = d1
                else:
                    k1, k2 = math.sin((1 - f) * om) / math.sin(om), math.sin(f * om) / math.sin(om)
                    d = [k1 * d1[i] + k2 * d2[i] for i in range(3)]
                az = math.degrees(math.atan2(d[0], -d[2]))
                el = math.degrees(math.asin(max(-1, min(1, d[1]))))
                g = lambda o: self.rot.get(o, {}).get(tm, Z)
                self.rot.setdefault('pulso', {})[tm] = pulso(self.cat, g('root'), g('waist'), g('rightarm'), az, el)

    def chave(self, t, arma=None, **ossos):
        if arma is not None:
            # a arma aponta para (az, el): calcula o pulso com o corpo desta chave
            r = ossos.get('root', Z); w = ossos.get('waist', Z); b = ossos.get('rightarm', Z)
            ossos['pulso'] = pulso(self.cat, r, w, b, *arma)
            self.arma[t] = direcao(*arma)
        elif 'rightarm' in ossos and 'pulso' not in ossos:
            ossos['pulso'] = Z
        for nome, val in ossos.items():
            alvo = self.pos if nome.endswith('_pos') else self.rot
            osso = nome[:-4] if nome.endswith('_pos') else nome
            alvo.setdefault(osso, {})[t] = tuple(val)
        return self

    def espelho(self):
        """O mesmo movimento para o outro lado (esquerda <-> direita)."""
        m = Mov(self.dur, self.loop, self.gate, self.olhar, self.cat)
        m.arma = {t: (-d[0], d[1], d[2]) for t, d in self.arma.items()}
        for src, dst in ((self.rot, m.rot), (self.pos, m.pos)):
            for osso, ch in src.items():
                o2 = LADO.get(osso, osso)
                for t, (x, y, z) in ch.items():
                    if src is self.rot:
                        dst.setdefault(o2, {})[t] = (x, -y, -z)
                    else:
                        dst.setdefault(o2, {})[t] = (-x, y, z)
        return m

    def json(self):
        bones = {}
        if self.arma:
            self._arco()
        rot = {k: dict(v) for k, v in self.rot.items()}
        # a cabeça desconta o tronco (waist) e a raiz: o jogador continua olhando para onde está mirando
        if self.olhar and ('waist' in rot or 'root' in rot):
            ts = sorted(set(rot.get('waist', {})) | set(rot.get('root', {})))
            cab = rot.setdefault('head', {})
            pedida = dict(cab)   # a cabeça pedida nas chaves (a conta não pode somar em cima do que ela mesma já pôs)
            for t in ts:
                w = _amostra(rot.get('waist', {}), t)
                r = _amostra(rot.get('root', {}), t)
                h = _amostra(pedida, t)
                cab[t] = (h[0] - 0.85 * (w[0] + r[0]), h[1] - 0.85 * (w[1] + r[1]), h[2] - 0.85 * (w[2] + r[2]))
        for kind, src in (('rotation', rot), ('position', self.pos)):
            for osso, ch in src.items():
                # na 1ª pessoa só os braços aparecem e eles são filhos da raiz/tronco: pernas e cabeça só
                # precisam da condição de montaria/água
                gate = self.gate
                kf = {}
                for t in sorted(ch):
                    v = ch[t]
                    kf['%.2f' % t] = {'post': [_g(v[i], gate) for i in range(3)], 'lerp_mode': LISO}
                if len(kf) == 1 and self.loop is True:
                    bones.setdefault(NOME[osso], {})[kind] = list(kf.values())[0]['post']
                else:
                    bones.setdefault(NOME[osso], {})[kind] = kf
        out = {'loop': 'hold_on_last_frame' if self.loop == 'segura' else self.loop, 'bones': bones}
        if self.dur:
            out['animation_length'] = self.dur
        return out


def _amostra(ch, t):
    """Valor de um canal no tempo t (linear entre as chaves; só para a conta da cabeça)."""
    if not ch:
        return (0, 0, 0)
    ks = sorted(ch)
    if t <= ks[0]:
        return ch[ks[0]]
    if t >= ks[-1]:
        return ch[ks[-1]]
    for a, b in zip(ks, ks[1:]):
        if a <= t <= b:
            u = (t - a) / (b - a)
            va, vb = ch[a], ch[b]
            return tuple((va[i] + (vb[i] - va[i]) * u) if isinstance(va[i], (int, float)) and isinstance(vb[i], (int, float)) else 0 for i in range(3))
    return (0, 0, 0)


Z = (0, 0, 0)
ZERO = dict(rightarm=Z, leftarm=Z, rightleg=Z, leftleg=Z, waist=Z, root=Z, root_pos=Z, head=Z)


def zero(*ossos):
    return {o: Z for o in ossos} if ossos else dict(ZERO)


# ------------------------------------------------------------------------------------------- andar e correr
# ângulo da perna do Minecraft: v.tcos0 * 1.4 (em graus); braço: v.tcos0 (v.tcos0 já vem multiplicado pela velocidade).
# Andando, o Minecraft abre a perna ~70° e o braço ~50° para cada lado: parece boneco. Aqui a passada fica ~55% e o
# braço ~70% quando você anda rápido (mais devagar quase não muda), e a raiz desce para os pés ficarem no chão.
CORTA_PERNA = 'math.clamp((q.modified_move_speed - 0.35) * 0.9, 0, 0.45)'
CORTA_BRACO = 'math.clamp((q.modified_move_speed - 0.35) * 0.6, 0, 0.3)'
PERNA_ANDA = '(v.tcos0 * 1.4 * (1 - %s))' % CORTA_PERNA
EXTRA_CORRE = 0.08   # correndo a passada volta a crescer um pouco
PERNA_CORRE = '(v.tcos0 * 1.4 * (1 - %s + %g))' % (CORTA_PERNA, EXTRA_CORRE)


def passo():
    """Sempre ligado: passada humana, pés no chão, quadril e ombros girando, peso das armas pesadas."""
    g = TP + ' * ' + SOLTO
    vel = 'math.clamp(q.modified_move_speed * 1.4, 0, 1)'
    parado = '(1 - math.clamp(q.modified_move_speed * 6, 0, 1))'
    b = {}
    b['rightLeg'] = {'rotation': [_g('-v.tcos0 * 1.4 * %s' % CORTA_PERNA, g), 0, 0]}
    b['leftLeg'] = {'rotation': [_g('v.tcos0 * 1.4 * %s' % CORTA_PERNA, g), 0, 0]}
    # braços balançam menos, um pouco abertos; arma pesada: o braço dela quase não balança e abre com o peso
    b['rightArm'] = {'rotation': [_g('v.tcos0 * %s + (%s) * v.tcos0 * 0.5' % (CORTA_BRACO, PESADA), g), 0,
                                  _g('%s * 2.5 + (%s) * 5' % (vel, PESADA), g)]}
    b['leftArm'] = {'rotation': [_g('-v.tcos0 * %s' % CORTA_BRACO, g), 0, _g('-%s * 2.5' % vel, g)]}
    # pés no chão: a raiz desce quando as pernas abrem (perna de 12 px girando no quadril);
    # quadril gira com a perna que vai para trás; parado: respira e passa o peso de um pé para o outro
    b['root'] = {
        'position': [0, _g('-12 * (1 - math.cos(%s)) * 0.85 + %s * math.sin(q.life_time * 55) * 0.12' % (PERNA_ANDA, parado), g), 0],
        'rotation': [0, _g('v.tcos0 * 0.06', g), _g('%s * math.sin(q.life_time * 20) * 0.8 - (%s) * 1.5' % (parado, PESADA), g)],
    }
    # ombros contra o quadril; leve inclinação para a frente andando; peito sobe e desce parado
    b['waist'] = {'rotation': [_g('%s * 3 + %s * math.sin(q.life_time * 55) * 1.0' % (vel, parado), g),
                               _g('-v.tcos0 * 0.12', g), _g('(%s) * 2.5' % PESADA, g)]}
    # cabeça desconta tudo (olha sempre para onde você mira)
    b['head'] = {'rotation': [_g('-(%s * 3 + %s * math.sin(q.life_time * 55) * 1.0)' % (vel, parado), g),
                              _g('v.tcos0 * 0.06', g), _g('-(%s) * 1.0' % PESADA, g)]}
    return {'loop': True, 'bones': b}


def corrida():
    """Tocada quando você começa a correr: inclina a partir dos tornozelos, braços mais fortes e perto do corpo.
    Entra em 0,25 s e sai suave quando para de correr (blendOutTime no script)."""
    g = TP + ' * ' + SOLTO + ' * math.clamp(q.anim_time / 0.25, 0, 1)'
    b = {
        'root': {'rotation': [_g(8, g), 0, 0],
                 # passada um pouco maior: mais descida para os pés continuarem no chão
                 'position': [0, _g('-12 * (math.cos(%s) - math.cos(%s)) * 0.85' % (PERNA_ANDA, PERNA_CORRE), g), 0]},
        'waist': {'rotation': [_g(4, g), _g('-v.tcos0 * 0.08', g), 0]},
        'head': {'rotation': [_g(-10, g), _g('v.tcos0 * 0.06', g), 0]},
        'rightLeg': {'rotation': [_g('v.tcos0 * 1.4 * %g' % EXTRA_CORRE, g), 0, 0]},
        'leftLeg': {'rotation': [_g('-v.tcos0 * 1.4 * %g' % EXTRA_CORRE, g), 0, 0]},
        # braços: balançam mais e ficam perto do corpo (corredor); arma pesada balança pouco
        'rightArm': {'rotation': [_g('-v.tcos0 * 0.3 * (1 - (%s) * 0.8) - 8' % PESADA, g), 0, _g(-2, g)]},
        'leftArm': {'rotation': [_g('v.tcos0 * 0.3 - 8', g), 0, _g(2, g)]},
    }
    return {'loop': 'hold_on_last_frame', 'animation_length': 0.25, 'bones': b}


# ------------------------------------------------------------------------------------- pulo, queda e pouso
def pulo():
    m = Mov(0.5, olhar=True)
    m.chave(0, **zero())
    # impulso: inclina, braços sobem para dar força, uma perna sobe e a outra empurra
    m.chave(0.08, waist=(6, 0, 0), rightarm=(-45, 0, 6), leftarm=(-40, 0, -6), rightleg=(-35, 0, 2), leftleg=(18, 0, -2),
            root=(4, 0, 0), root_pos=(0, 0, 0))
    # no alto: pernas encolhem, braços abrem para equilibrar
    m.chave(0.25, waist=(2, 0, 0), rightarm=(-25, 0, 14), leftarm=(-22, 0, -14), rightleg=(-38, 0, 3), leftleg=(-16, 0, -3),
            root=(0, 0, 0), root_pos=(0, 0.5, 0))
    m.chave(0.5, waist=(0, 0, 0), rightarm=(-12, 0, 16), leftarm=(-10, 0, -16), rightleg=(-12, 0, 3), leftleg=(-4, 0, -3),
            root=(0, 0, 0), root_pos=(0, 0, 0))
    return m


def queda():
    """Caindo de alto (a partir de 3 blocos, quando já machuca): braços abertos se equilibrando, pernas pedalando."""
    g = TP + ' * ' + LIVRE + ' * math.clamp(q.anim_time / 0.3, 0, 1)'
    agita = lambda amp, vel, fase=0: 'math.sin(q.life_time * %d + %d) * %g' % (vel, fase, amp)
    b = {
        'rightArm': {'rotation': [_g('-35 + ' + agita(10, 520), g), _g(agita(6, 300), g), _g('62 + ' + agita(9, 610, 40), g)]},
        'leftArm': {'rotation': [_g('-35 + ' + agita(10, 520, 90), g), _g(agita(6, 300, 70), g), _g('-62 + ' + agita(9, 610, 130), g)]},
        'rightLeg': {'rotation': [_g('-14 + ' + agita(16, 420), g), 0, _g(7, g)]},
        'leftLeg': {'rotation': [_g('-14 + ' + agita(16, 420, 180), g), 0, _g(-7, g)]},
        'waist': {'rotation': [_g('-6 + ' + agita(2, 260), g), 0, _g(agita(3, 200), g)]},
        'head': {'rotation': [_g(5, g), 0, _g('-' + agita(2.5, 200), g)]},
        'root': {'position': [0, _g(-1.5, g), 0]},
    }
    return {'loop': 'hold_on_last_frame', 'animation_length': 0.3, 'bones': b}


def pouso_leve():
    """Pulo comum ou queda pequena: os joelhos amortecem (o corpo desce e volta)."""
    m = Mov(0.4)
    m.chave(0, **zero())
    m.chave(0.07, waist=(12, 0, 0), root_pos=(0, -0.8, 0), rightleg=(-16, 0, 2), leftleg=(8, 0, -2), rightarm=(-14, 0, 8), leftarm=(-12, 0, -8),
            root=(0, 0, 0))
    m.chave(0.18, waist=(5, 0, 0), root_pos=(0, -0.5, 0), rightleg=(-6, 0, 1), leftleg=(3, 0, -1), rightarm=(-6, 0, 4), leftarm=(-5, 0, -4),
            root=(0, 0, 0))
    m.chave(0.4, **zero())
    return m


def pouso_forte():
    """Queda alta (3 blocos ou mais): o corpo afunda, uma perna à frente, uma mão quase no chão, e levanta."""
    m = Mov(1.05)
    m.chave(0, waist=(-6, 0, 0), rightarm=(-35, 0, 55), leftarm=(-35, 0, -55), rightleg=(-14, 0, 6), leftleg=(-10, 0, -6), root=Z, root_pos=Z)
    m.chave(0.07, waist=(38, -8, 0), rightarm=(-55, 0, 35), leftarm=(-20, 0, -14), rightleg=(-48, 0, 6), leftleg=(38, 0, -6),
            root=(0, 0, 0), root_pos=(0, -3.4, 0))
    m.chave(0.45, waist=(33, -6, 0), rightarm=(-50, 0, 30), leftarm=(-22, 0, -12), rightleg=(-46, 0, 6), leftleg=(36, 0, -6),
            root=(0, 0, 0), root_pos=(0, -3.2, 0))
    m.chave(0.8, waist=(10, 0, 0), rightarm=(-15, 0, 10), leftarm=(-8, 0, -6), rightleg=(-14, 0, 2), leftleg=(10, 0, -2),
            root=(0, 0, 0), root_pos=(0, -0.9, 0))
    m.chave(1.05, **zero())
    return m


def mergulho():
    """Pancada no chão: bateu caindo -> ergue a arma com as duas mãos e encolhe as pernas até o chão."""
    g = TP + ' * ' + LIVRE + ' * math.clamp(q.anim_time / 0.12, 0, 1)'
    b = {
        'rightArm': {'rotation': [_g(-168, g), _g(-10, g), _g(8, g)]},
        'rightItem': {'rotation': [_g(v, g) for v in pulso('espada', Z, (-12, 0, 0), (-168, -10, 8), 180, 40)]},
        'leftArm': {'rotation': [_g(-160, g), _g(18, g), _g(-14, g)]},
        'waist': {'rotation': [_g(-12, g), 0, 0]},
        'head': {'rotation': [_g(10, g), 0, 0]},
        'rightLeg': {'rotation': [_g(-42, g), 0, _g(4, g)]},
        'leftLeg': {'rotation': [_g(-18, g), 0, _g(-4, g)]},
    }
    return {'loop': 'hold_on_last_frame', 'animation_length': 0.12, 'bones': b}


def pancada():
    m = Mov(1.0)
    m.chave(0, rightarm=(-168, -10, 8), leftarm=(-160, 18, -14), waist=(-12, 0, 0), rightleg=(-42, 0, 4), leftleg=(-18, 0, -4), root=Z, root_pos=Z,
            arma=(180, 40))
    # desce a arma no chão com o corpo todo
    m.chave(0.06, rightarm=(-38, -6, 6), leftarm=(-36, 22, -8), waist=(42, 0, 0), rightleg=(-50, 0, 5), leftleg=(40, 0, -5), root=Z,
            root_pos=(0, -3.6, -0.5), arma=(0, -62))
    m.chave(0.4, rightarm=(-34, -6, 6), leftarm=(-32, 20, -8), waist=(38, 0, 0), rightleg=(-48, 0, 5), leftleg=(38, 0, -5), root=Z,
            root_pos=(0, -3.4, -0.5), arma=(0, -60))
    m.chave(0.75, rightarm=(-14, 0, 4), leftarm=(-10, 6, -4), waist=(12, 0, 0), rightleg=(-14, 0, 2), leftleg=(10, 0, -2), root=Z,
            root_pos=(0, -1, 0))
    m.chave(1.0, **zero())
    return m


# --------------------------------------------------------------------------------------- golpes das armas
# O Minecraft já faz o braço descer no golpe (attack.rotations); aqui entra o corpo todo: o tronco gira, o
# outro braço equilibra, o pé dá um passo e o peso vai para a frente. O golpe acerta ~0,15 s depois do toque.
def corte():
    """1º golpe da espada: corte na horizontal, da direita para a esquerda, com o pulso deitando a lâmina."""
    m = Mov(0.55)
    m.chave(0, **zero())
    m.chave(0.06, waist=(-2, 32, 0), rightarm=(-50, 55, 25), leftarm=(-35, 0, -18), rightleg=(8, 0, 0), leftleg=(-10, 0, 0),
            root=Z, root_pos=(0, 0, 0.4), arma=(115, 15))
    m.chave(0.17, waist=(8, -38, 0), rightarm=(-72, -55, 10), leftarm=(18, 0, -26), rightleg=(16, 0, 0), leftleg=(-24, 0, 0),
            root=Z, root_pos=(0, -0.8, -1.6), arma=(-45, -2))
    m.chave(0.3, waist=(6, -30, 0), rightarm=(-45, -45, 10), leftarm=(12, 0, -20), rightleg=(14, 0, 0), leftleg=(-20, 0, 0),
            root=Z, root_pos=(0, -0.7, -1.4), arma=(-95, -12))
    m.chave(0.55, **zero())
    return m


def volta():
    """2º golpe da espada: volta de costas de mão, da esquerda para a direita."""
    m = Mov(0.55)
    m.chave(0, **zero())
    m.chave(0.06, waist=(-2, -30, 0), rightarm=(-80, -60, -10), leftarm=(-20, 0, -26), rightleg=(6, 0, 0), leftleg=(-6, 0, 0),
            root=Z, root_pos=(0, 0, 0.3), arma=(-120, 15))
    m.chave(0.17, waist=(6, 34, 0), rightarm=(-80, 60, 35), leftarm=(-8, 0, -34), rightleg=(-22, 0, 0), leftleg=(14, 0, 0),
            root=Z, root_pos=(0, -0.6, -1.3), arma=(45, 2))
    m.chave(0.3, waist=(5, 28, 0), rightarm=(-55, 48, 30), leftarm=(-6, 0, -26), rightleg=(-18, 0, 0), leftleg=(12, 0, 0),
            root=Z, root_pos=(0, -0.5, -1.1), arma=(95, -10))
    m.chave(0.55, **zero())
    return m


def forte(fundo=1.0, dur=0.75, cat='espada'):
    """3º golpe: forte, de cima para baixo com as duas mãos, com passo à frente (quebra a defesa)."""
    m = Mov(dur, cat=cat)
    k = fundo
    m.chave(0, **zero())
    m.chave(0.08, waist=(-12, 10, 0), rightarm=(-172, 0, 10), leftarm=(-150, 22, -12), rightleg=(4, 0, 0), leftleg=(-6, 0, 0),
            root=Z, root_pos=(0, 0.6, 0.4), arma=(180, 50))
    m.chave(0.19, waist=(30 * k, -4, 0), rightarm=(-48, 0, 6), leftarm=(-44, 30, -6), rightleg=(-34 * k, 0, 0), leftleg=(28 * k, 0, 0),
            root=Z, root_pos=(0, -1.8 * k, -2.0 * k), arma=(0, -35))
    m.chave(0.42, waist=(26 * k, -4, 0), rightarm=(-40, 0, 6), leftarm=(-38, 26, -6), rightleg=(-30 * k, 0, 0), leftleg=(24 * k, 0, 0),
            root=Z, root_pos=(0, -1.5 * k, -1.8 * k), arma=(0, -42))
    m.chave(dur, **zero())
    return m


def estocada(fundo=1.0, dur=0.55):
    """Lança, tridente e bidente: puxa para trás e estoca para a frente com o corpo (as duas mãos na haste)."""
    m = Mov(dur, cat='haste')
    k = fundo
    m.chave(0, **zero())
    m.chave(0.07, waist=(-4, 26, 0), rightarm=(-62, 18, 8), leftarm=(-70, 30, -4), rightleg=(10, 0, 0), leftleg=(-8, 0, 0),
            root=Z, root_pos=(0, 0, 1.0), arma=(-8, 6))
    m.chave(0.16, waist=(10 * k, -18, 0), rightarm=(-88, -6, 2), leftarm=(-92, 22, -10), rightleg=(22 * k, 0, 0), leftleg=(-28 * k, 0, 0),
            root=Z, root_pos=(0, -1.0 * k, -2.8 * k), arma=(0, -2))
    m.chave(0.3, waist=(8 * k, -14, 0), rightarm=(-80, -4, 2), leftarm=(-84, 20, -8), rightleg=(20 * k, 0, 0), leftleg=(-25 * k, 0, 0),
            root=Z, root_pos=(0, -0.9 * k, -2.5 * k), arma=(0, -4))
    m.chave(dur, **zero())
    return m


def pesado():
    """Machado e martelo: ergue por cima do ombro direito e desce na diagonal com o peso do corpo."""
    m = Mov(0.8, cat='pesada')
    m.chave(0, **zero())
    m.chave(0.1, waist=(-8, 36, 0), rightarm=(-150, 30, 30), leftarm=(-118, 40, -8), rightleg=(6, 0, 0), leftleg=(-6, 0, 0),
            root=Z, root_pos=(0, 0.4, 0.5), arma=(150, 55))
    m.chave(0.22, waist=(24, -30, 0), rightarm=(-52, -30, 6), leftarm=(-46, 10, -14), rightleg=(18, 0, 0), leftleg=(-28, 0, 0),
            root=Z, root_pos=(0, -1.0, -1.6), arma=(-30, -40))
    m.chave(0.45, waist=(20, -26, 0), rightarm=(-42, -26, 6), leftarm=(-38, 8, -12), rightleg=(16, 0, 0), leftleg=(-24, 0, 0),
            root=Z, root_pos=(0, -0.9, -1.4), arma=(-35, -48))
    m.chave(0.8, **zero())
    return m


def pesado2():
    """2º golpe pesado: ergue por cima do ombro esquerdo e desce na diagonal para a direita."""
    m = Mov(0.8, cat='pesada')
    m.chave(0, **zero())
    m.chave(0.1, waist=(-8, -34, 0), rightarm=(-150, -40, -12), leftarm=(-130, -10, -10), rightleg=(-6, 0, 0), leftleg=(6, 0, 0),
            root=Z, root_pos=(0, 0.4, 0.5), arma=(-150, 55))
    m.chave(0.22, waist=(24, 30, 0), rightarm=(-55, 35, 25), leftarm=(-50, 40, -6), rightleg=(-26, 0, 0), leftleg=(16, 0, 0),
            root=Z, root_pos=(0, -0.9, -1.6), arma=(35, -40))
    m.chave(0.45, waist=(20, 26, 0), rightarm=(-45, 30, 22), leftarm=(-42, 34, -6), rightleg=(-22, 0, 0), leftleg=(14, 0, 0),
            root=Z, root_pos=(0, -0.8, -1.4), arma=(40, -48))
    m.chave(0.8, **zero())
    return m


def ceifa(volta=False):
    """Foice: varre largo com as duas mãos no cabo (1º da direita para a esquerda, 2º de volta)."""
    m = Mov(0.75, cat='haste')
    s = -1 if volta else 1
    m.chave(0, **zero())
    m.chave(0.09, waist=(-4, 46 * s, 0), rightarm=(-70, 70 * s, 40 if s > 0 else -6), leftarm=(-62, 48 * s, -6), rightleg=(10 * s, 0, 0),
            leftleg=(-10 * s, 0, 0), root=Z, root_pos=(0, 0, 0.5), arma=(130 * s, 12))
    m.chave(0.24, waist=(8, -50 * s, 0), rightarm=(-76, -62 * s, 14 if s > 0 else 36), leftarm=(-70, -40 * s, -20), rightleg=(16 * s, 0, 0),
            leftleg=(-24 * s, 0, 0), root=Z, root_pos=(0, -0.8, -1.5), arma=(-60 * s, 2))
    m.chave(0.42, waist=(6, -44 * s, 0), rightarm=(-50, -52 * s, 12 if s > 0 else 30), leftarm=(-46, -34 * s, -18), rightleg=(14 * s, 0, 0),
            leftleg=(-20 * s, 0, 0), root=Z, root_pos=(0, -0.7, -1.3), arma=(-100 * s, -6))
    m.chave(0.75, **zero())
    return m


def para_cima():
    """Agachado: golpe de baixo para cima (joga o monstro para o alto)."""
    m = Mov(0.6)
    m.chave(0, **zero())
    m.chave(0.07, waist=(16, 14, 0), rightarm=(22, 10, 14), leftarm=(-30, 0, -16), rightleg=(6, 0, 0), leftleg=(-12, 0, 0),
            root=Z, root_pos=(0, -1.6, 0), arma=(0, -30))
    m.chave(0.17, waist=(-14, -10, 0), rightarm=(-165, -10, 6), leftarm=(16, 0, -20), rightleg=(10, 0, 0), leftleg=(-16, 0, 0),
            root=Z, root_pos=(0, 0.9, -0.8), arma=(0, 75))
    m.chave(0.34, waist=(-10, -8, 0), rightarm=(-150, -8, 6), leftarm=(12, 0, -18), rightleg=(8, 0, 0), leftleg=(-14, 0, 0),
            root=Z, root_pos=(0, 0.6, -0.6), arma=(0, 80))
    m.chave(0.6, **zero())
    return m


# -------------------------------------------------------------------------------------- esquiva e defesa
def esquiva_dir():
    """Esquiva para a direita: o corpo se joga para o lado, a perna de fora empurra, braços equilibram."""
    m = Mov(0.5)
    m.chave(0, **zero())
    m.chave(0.06, root=(0, 0, -20), root_pos=(-1.5, -1.0, 0), waist=(4, 0, 8), rightarm=(-30, 0, 28), leftarm=(-10, 0, -42),
            rightleg=(-8, 0, 16), leftleg=(6, 0, -26))
    m.chave(0.18, root=(0, 0, -16), root_pos=(-1.2, -1.4, 0), waist=(6, 0, 10), rightarm=(-26, 0, 24), leftarm=(-8, 0, -36),
            rightleg=(-6, 0, 12), leftleg=(4, 0, -20))
    m.chave(0.5, **zero())
    return m


def esquiva_tras():
    m = Mov(0.5)
    m.chave(0, **zero())
    m.chave(0.06, root=(-14, 0, 0), root_pos=(0, -1.0, 1.6), waist=(10, 0, 0), rightarm=(-48, 0, 12), leftarm=(-52, 0, -12),
            rightleg=(24, 0, 2), leftleg=(-14, 0, -2))
    m.chave(0.18, root=(-10, 0, 0), root_pos=(0, -1.3, 1.4), waist=(12, 0, 0), rightarm=(-44, 0, 10), leftarm=(-48, 0, -10),
            rightleg=(20, 0, 2), leftleg=(-12, 0, -2))
    m.chave(0.5, **zero())
    return m


def esquiva_frente():
    m = Mov(0.5)
    m.chave(0, **zero())
    m.chave(0.06, root=(16, 0, 0), root_pos=(0, -1.2, -1.6), waist=(6, 0, 0), rightarm=(30, 0, 10), leftarm=(28, 0, -10),
            rightleg=(-30, 0, 2), leftleg=(24, 0, -2))
    m.chave(0.18, root=(12, 0, 0), root_pos=(0, -1.0, -1.4), waist=(5, 0, 0), rightarm=(24, 0, 8), leftarm=(22, 0, -8),
            rightleg=(-26, 0, 2), leftleg=(20, 0, -2))
    m.chave(0.5, **zero())
    return m


def defesa():
    """Defesa perfeita: firma atrás do escudo, aguenta o tranco (o corpo vai um pouco para trás) e já volta
    pronto para atacar."""
    m = Mov(0.65)
    m.chave(0, **zero())
    m.chave(0.04, waist=(4, 16, 0), leftarm=(-92, -22, -8), rightarm=(-30, 10, 16), rightleg=(18, 0, 0), leftleg=(-20, 0, 0),
            root=Z, root_pos=(0, -0.7, 1.2))
    m.chave(0.13, waist=(-6, 18, 0), leftarm=(-98, -24, -10), rightarm=(-26, 10, 18), rightleg=(22, 0, 0), leftleg=(-16, 0, 0),
            root=Z, root_pos=(0, -0.6, 2.3))
    m.chave(0.32, waist=(6, -8, 0), leftarm=(-50, -10, -8), rightarm=(-70, 0, 8), rightleg=(14, 0, 0), leftleg=(-18, 0, 0),
            root=Z, root_pos=(0, -0.8, 0.4))
    m.chave(0.65, **zero())
    return m


# ------------------------------------------------------------------------- 1ª pessoa (o braço da sua tela)
def fp(dur, chaves):
    """chaves: (tempo, braço (x, y, z), posição do braço (x, y, z), pulso (x, y, z))"""
    m = Mov(dur, gate=FP + ' * ' + LIVRE, olhar=False)
    for t, ra, rp, pu in chaves:
        m.chave(t, rightarm=ra, rightarm_pos=rp, pulso=pu)
    return m


# Na 1ª pessoa o Minecraft já faz o golpe dele na hora do toque (0,3 s). O nosso chega junto e completa: a lâmina
# termina o corte deitada do lado certo da tela, segura um instante (peso da arma) e volta.
def corte_fp():
    return fp(0.6, [(0, Z, Z, Z), (0.12, (-4, -10, -8), Z, Z), (0.26, (-12, -32, -28), (0, 0, -0.5), Z), (0.38, (-10, -28, -24), Z, Z), (0.6, Z, Z, Z)])


def volta_fp():
    return fp(0.6, [(0, Z, Z, Z), (0.12, (-3, 10, 0), Z, (0, 25, 0)), (0.26, (-6, 28, 4), (0, 0, -0.5), (0, 70, 0)), (0.38, (-5, 24, 3), Z, (0, 62, 0)),
                    (0.6, Z, Z, Z)])


def forte_fp():
    return fp(0.75, [(0, Z, Z, Z), (0.08, (-22, 0, 4), (0, 1.5, 0.5), Z), (0.22, (20, -4, -2), (0, -2, -1), (0, 0, -15)), (0.45, (16, -3, -2), (0, -1.6, -0.8), (0, 0, -12)),
                     (0.75, Z, Z, Z)])


def estocada_fp():
    return fp(0.55, [(0, Z, Z, Z), (0.06, (-3, 4, 0), (0, 0, 1.5), Z), (0.17, (-8, -2, 0), (0, 0.3, -5), Z), (0.34, (-7, -2, 0), (0, 0.2, -4), Z), (0.55, Z, Z, Z)])


def cima_fp():
    return fp(0.6, [(0, Z, Z, Z), (0.07, (14, 4, 0), (0, -1.5, 0), Z), (0.2, (-30, -4, 0), (0, 2, -0.5), Z), (0.36, (-25, -3, 0), (0, 1.6, -0.3), Z), (0.6, Z, Z, Z)])


def defesa_fp():
    # a arma atravessada na frente do rosto e o tranco do golpe
    return fp(0.6, [(0, Z, Z, Z), (0.05, (-18, -8, -30), (0, 1.5, 0), Z), (0.13, (-15, -7, -27), (0, 1.2, 1.8), Z), (0.32, (-7, -3, -12), (0, 0.5, 0.4), Z),
                    (0.6, Z, Z, Z)])


def pancada_fp():
    return fp(0.85, [(0, (-30, 0, 4), (0, 2, 0.5), Z), (0.07, (24, -4, -2), (0, -2.5, -1), (0, 0, -15)), (0.45, (20, -3, -2), (0, -2, -0.8), (0, 0, -12)),
                     (0.85, Z, Z, Z)])


# ------------------------------------------------------------------------------ armas dos 5 deuses (poderes)
# Tocadas pelo script (armas_deuses.js) na hora do "usar". O tempo de cada uma bate com o do poder:
#   giro: o golpe acerta em 0,3 s; arremesso: a lança sai da mão em 0,3 s; erguer: a onda do sono sai em 0,3 s;
#   puxar_arco: a flecha sai em 0,45 s; tocar_lira: a onda de música sai em 0,3 s.
MIRA = 'q.target_x_rotation'   # os braços seguem para onde você olha (para cima ou para baixo)


def giro(cat='espada'):
    """Golpe Giratório (Espada de Ares; Machado Bárbaro da Arena): torce para trás, gira o corpo inteiro uma volta
    com a arma esticada e firma as pernas abertas no fim."""
    m = Mov(0.9, olhar=False, cat=cat)   # a cabeça gira junto com o corpo
    braco = (-14, 0, 80)
    pu = pulso(cat, Z, Z, braco, 75, 4)
    m.chave(0, **zero())
    m.chave(0.14, root=(0, 45, 0), root_pos=(0, -1.2, 0.4), waist=(6, 16, 0), rightarm=(-24, 0, 70), pulso=pulso(cat, Z, Z, (-24, 0, 70), 80, 10),
            leftarm=(-42, 0, -38), rightleg=(-12, 0, 6), leftleg=(14, 0, -6))
    m.chave(0.3, root=(0, -120, 0), root_pos=(0, -1.7, 0), waist=(10, -8, 0), rightarm=braco, pulso=pu,
            leftarm=(-18, 0, -72), rightleg=(-6, 0, 11), leftleg=(6, 0, -11))
    m.chave(0.46, root=(0, -310, 0), root_pos=(0, -1.7, 0), waist=(10, -8, 0), rightarm=braco, pulso=pu,
            leftarm=(-18, 0, -72), rightleg=(-6, 0, 11), leftleg=(6, 0, -11))
    m.chave(0.56, root=(0, -360, 0), root_pos=(0, -1.5, -0.3), waist=(8, -12, 0), rightarm=(-20, -10, 72), pulso=pulso(cat, Z, Z, (-20, -10, 72), 60, -6),
            leftarm=(-20, 0, -60), rightleg=(-8, 0, 10), leftleg=(8, 0, -10))
    m.chave(0.68, root=(0, -360, 0), root_pos=(0, -1.3, -0.3), waist=(7, -10, 0), rightarm=(-22, -10, 66), pulso=pulso(cat, Z, Z, (-22, -10, 66), 55, -10),
            leftarm=(-20, 0, -52), rightleg=(-8, 0, 9), leftleg=(8, 0, -9))
    m.chave(0.9, **zero())
    m.chave(0.9, root=(0, -360, 0))
    m.volta_inteira = (0.56, 'root')   # em 0,56 s a raiz está em -360: troca para 0 sem o corpo "desgirar"
    return m


def giro_fp():
    return fp(0.9, [(0, Z, Z, Z), (0.14, (-8, 38, 22), (1.5, 0, 0.5), Z), (0.3, (-14, -40, -26), (0, 0, -1), Z), (0.46, (-12, -62, -36), (-1, 0, -0.5), Z),
                    (0.9, Z, Z, Z)])


def arremesso():
    """Lança de Atena: leva a lança para trás do ombro mirando com a outra mão, gira o quadril e arremessa,
    com o peso indo para a perna da frente."""
    m = Mov(0.8, cat='haste')
    m.chave(0, **zero())
    m.chave(0.2, waist=(-10, 38, 0), rightarm=(-165, 24, 12), leftarm=('-85 + ' + MIRA, -14, -8), rightleg=(16, 0, 2), leftleg=(-22, 0, -2),
            root=Z, root_pos=(0, -0.4, 1.2), arma=(0, 16))
    m.chave(0.3, waist=(14, -28, 0), rightarm=(-80, -18, 6), leftarm=(-12, 0, -22), rightleg=(-26, 0, 2), leftleg=(18, 0, -2),
            root=Z, root_pos=(0, -1.2, -2.0), arma=(0, -6))
    m.chave(0.48, waist=(12, -24, 0), rightarm=(-46, -22, 6), leftarm=(-2, 0, -20), rightleg=(-22, 0, 2), leftleg=(16, 0, -2),
            root=Z, root_pos=(0, -1.0, -1.8), arma=(-25, -32))
    m.chave(0.8, **zero())
    return m


def arremesso_fp():
    return fp(0.8, [(0, Z, Z, Z), (0.2, (-42, 10, 8), (0, 3, 2.5), Z), (0.3, (10, -6, -4), (0, -1, -4), Z), (0.48, (14, -8, -4), (0, -2, -3), Z), (0.8, Z, Z, Z)])


def pegar():
    """A Lança de Atena volta: a mão estica, pega no ar e o corpo segura o tranco."""
    m = Mov(0.5, cat='haste')
    m.chave(0, **zero())
    m.chave(0.06, rightarm=(-118, 8, 10), waist=(-6, 6, 0), leftarm=(-10, 0, -14), root=Z, root_pos=(0, 0.2, 0), arma=(0, 35))
    m.chave(0.16, rightarm=(-70, 4, 8), waist=(-3, 4, 0), leftarm=(-6, 0, -10), root=Z, root_pos=(0, -0.6, 0.8), arma=(0, 25))
    m.chave(0.5, **zero())
    return m


def pegar_fp():
    return fp(0.5, [(0, (-30, 0, 0), (0, 2, -2), Z), (0.1, (6, 0, 0), (0, -0.6, 1), Z), (0.5, Z, Z, Z)])


def erguer():
    """Caduceu de Hermes: ergue o bastão bem alto (na ponta dos pés) e aponta para a frente: sai a onda do sono."""
    m = Mov(0.85, cat='haste')
    m.chave(0, **zero())
    m.chave(0.16, rightarm=(-172, 0, 6), leftarm=(-25, 0, -28), waist=(-10, 0, 0), root=Z, root_pos=(0, 0.6, 0), rightleg=(0, 0, 2), leftleg=(0, 0, -2),
            arma=(0, 88))
    m.chave(0.3, rightarm=('-105 + ' + MIRA, -4, 4), leftarm=(-10, 0, -22), waist=(8, 0, 0), root=Z, root_pos=(0, -0.5, -1.0), rightleg=(-14, 0, 2),
            leftleg=(10, 0, -2), arma=(0, 18))
    m.chave(0.55, rightarm=('-98 + ' + MIRA, -4, 4), leftarm=(-8, 0, -20), waist=(6, 0, 0), root=Z, root_pos=(0, -0.4, -0.8), rightleg=(-12, 0, 2),
            leftleg=(8, 0, -2), arma=(0, 14))
    m.chave(0.85, **zero())
    return m


def erguer_fp():
    return fp(0.85, [(0, Z, Z, Z), (0.16, (-35, 0, 0), (0, 4, 1), Z), (0.3, (8, 0, 0), (0, -1, -3), Z), (0.55, (6, 0, 0), (0, -0.6, -2), Z), (0.85, Z, Z, Z)])


def puxar_arco():
    """Arco de Prata: o corpo vira de lado, o braço do arco estica para o alvo e a outra mão puxa a corda até o
    rosto; solta (a mão vai para trás com o tranco da corda) e volta."""
    m = Mov(0.75)
    ra = lambda x, y: ('%g + %s' % (x, MIRA), y, 0)
    m.chave(0, **zero())
    m.chave(0.1, waist=(0, -16, 0), rightarm=ra(-72, 11), leftarm=ra(-88, 40), leftarm_pos=(0, 0, 0.5), rightleg=(4, 0, 2), leftleg=(-6, 0, -2), root=Z,
            root_pos=(0, -0.3, 0))
    m.chave(0.38, waist=(0, -18, 0), rightarm=ra(-73, 12), leftarm=ra(-86, 52), leftarm_pos=(0, 0.3, 2.6), rightleg=(4, 0, 2), leftleg=(-6, 0, -2), root=Z,
            root_pos=(0, -0.4, 0))
    m.chave(0.45, waist=(0, -18, 0), rightarm=ra(-73, 12), leftarm=ra(-86, 54), leftarm_pos=(0, 0.3, 2.8), rightleg=(4, 0, 2), leftleg=(-6, 0, -2), root=Z,
            root_pos=(0, -0.4, 0))
    m.chave(0.52, waist=(-2, -16, 0), rightarm=ra(-78, 12), leftarm=ra(-78, 74), leftarm_pos=(0, 0.6, 3.8), rightleg=(4, 0, 2), leftleg=(-6, 0, -2), root=Z,
            root_pos=(0, -0.3, 0.4))
    m.chave(0.75, **zero())
    return m


def puxar_arco_fp():
    return fp(0.75, [(0, Z, Z, Z), (0.12, (-6, 18, -14), (2, 1, 0), Z), (0.38, (-6, 20, -16), (2, 1, 1), Z), (0.45, (-6, 20, -16), (2, 1, 1), Z),
                     (0.52, (-12, 20, -16), (2, 1.6, -0.6), Z), (0.75, Z, Z, Z)])


def tocar_lira():
    """Lira de Apolo: traz a lira para o peito, a outra mão dedilha as cordas (vai e volta) e a música sai em
    leque na frente."""
    m = Mov(1.1, cat='lira')
    m.chave(0, **zero())
    corpo = dict(waist=(-6, 6, 0), root=Z, root_pos=(0, 0.3, 0), rightleg=(2, 0, 2), leftleg=(-2, 0, -2))
    m.chave(0.15, rightarm=(-62, -38, 6), leftarm=(-55, 32, 0), arma=(-8, 78), **corpo)
    m.chave(0.28, rightarm=(-62, -38, 6), leftarm=(-46, 12, 0), arma=(-8, 78), **corpo)
    m.chave(0.4, rightarm=(-63, -38, 6), leftarm=(-58, 36, 0), arma=(-8, 79), **corpo)
    m.chave(0.52, rightarm=(-62, -38, 6), leftarm=(-46, 12, 0), arma=(-8, 78), **corpo)
    m.chave(0.64, rightarm=(-63, -38, 6), leftarm=(-58, 36, 0), arma=(-8, 79), **corpo)
    m.chave(0.85, rightarm=(-58, -34, 6), leftarm=(-40, 20, 0), arma=(-8, 74), **corpo)
    m.chave(1.1, **zero())
    return m


def tocar_lira_fp():
    return fp(1.1, [(0, Z, Z, Z), (0.15, (-20, -25, 10), (-3, 2, 0), Z), (0.4, (-22, -25, 10), (-3, 2.4, 0), Z), (0.64, (-20, -25, 10), (-3, 2, 0), Z),
                    (0.85, (-16, -20, 8), (-2, 1.5, 0), Z), (1.1, Z, Z, Z)])


def _volta_inteira(m, d):
    """Na chave marcada a raiz chega a -360°: 'pre' -360 e 'post' 0 (a mesma pose), e a raiz anda em linha reta
    (sem a curva suave puxar o giro para trás)."""
    if not getattr(m, 'volta_inteira', None):
        return d
    t, osso = m.volta_inteira
    ch = d['bones'][NOME[osso]]['rotation']
    for k, v in ch.items():
        v['lerp_mode'] = 'linear'
        if float(k) > t + 1e-6:
            v['post'] = [_g(x, m.gate) for x in (0, 0, 0)]
    ch['%.2f' % t] = {'pre': ch['%.2f' % t]['post'], 'post': [0, 0, 0], 'lerp_mode': 'linear'}
    return d


ARMAS_DEUSES = {'giro': giro, 'giro_fp': giro_fp, 'arremesso': arremesso, 'arremesso_fp': arremesso_fp, 'pegar': pegar, 'pegar_fp': pegar_fp,
                'erguer': erguer, 'erguer_fp': erguer_fp, 'puxar_arco': puxar_arco, 'puxar_arco_fp': puxar_arco_fp,
                'tocar_lira': tocar_lira, 'tocar_lira_fp': tocar_lira_fp}


# ------------------------------------------------------------------------------ Armas da Arena e Sandálias Aladas
# (armas_arena.js e sandalias.js). Tempo de cada golpe: bote: corre de 0,1 a 0,4 s; carga: de 0,1 a 0,7 s;
# corte_largo: acerta em 0,2 s; puxao: fisga em 0,2 s e puxa até 0,7 s; lancar_rede: solta em 0,3 s;
# arremesso_curto (dardos e machadinha): solta em 0,2 s; esmaga (clava): bate no chão em 0,2 s.
def bote():
    """Investida da Espada Espartana: se encolhe, dispara com a espada na frente do corpo e termina abrindo o corte."""
    m = Mov(0.75)
    m.chave(0, **zero())
    m.chave(0.08, waist=(14, 24, 0), rightarm=(-50, 20, 10), leftarm=(-30, 0, -14), rightleg=(-34, 0, 0), leftleg=(24, 0, 0), root=Z,
            root_pos=(0, -1.8, 0.8), arma=(8, 6))
    m.chave(0.16, waist=(26, -14, 0), rightarm=(-96, -6, 2), leftarm=(46, 0, -16), rightleg=(-46, 0, 0), leftleg=(44, 0, 0), root=Z,
            root_pos=(0, -2.6, -2.0), arma=(0, 0))
    m.chave(0.3, waist=(26, -12, 0), rightarm=(-96, -6, 2), leftarm=(50, 0, -18), rightleg=(40, 0, 0), leftleg=(-44, 0, 0), root=Z,
            root_pos=(0, -2.6, -2.0), arma=(0, 0))
    m.chave(0.42, waist=(16, 26, 0), rightarm=(-84, 48, 26), leftarm=(4, 0, -34), rightleg=(-30, 0, 0), leftleg=(24, 0, 0), root=Z,
            root_pos=(0, -1.6, -1.4), arma=(62, -4))
    m.chave(0.55, waist=(10, 18, 0), rightarm=(-60, 36, 22), leftarm=(2, 0, -26), rightleg=(-20, 0, 0), leftleg=(16, 0, 0), root=Z,
            root_pos=(0, -1.0, -1.0), arma=(78, -16))
    m.chave(0.75, **zero())
    return m


def bote_fp():
    return fp(0.75, [(0, Z, Z, Z), (0.08, (-4, 8, 0), (0, 0, 2), Z), (0.16, (-8, -4, 0), (-1, 0.4, -5), Z), (0.3, (-8, -4, 0), (-1, 0.4, -5), Z),
                     (0.42, (-8, 26, 6), (1, 0, -2), (0, 50, 0)), (0.75, Z, Z, Z)])


def carga():
    """Carga do Escudo: o ombro atrás do escudo, o corpo bem inclinado e passos curtos e fortes; no fim, o empurrão."""
    m = Mov(0.95, olhar=False)
    m.chave(0, pulso_pos=Z, **zero())
    b = dict(rightarm=(-58, -34, -22), pulso=(0, -52, -40), pulso_pos=(-1, -3, 0), leftarm=(24, 0, -14), root=Z)   # o braço do escudo do jogo, mais alto
    m.chave(0.1, waist=(16, -20, 0), rightleg=(-30, 0, 0), leftleg=(26, 0, 0), root_pos=(0, -1.4, 0), head=(-10, 14, 0), **b)
    for i, t in enumerate((0.22, 0.34, 0.46, 0.58)):
        k = 1 if i % 2 else -1
        m.chave(t, waist=(26, -22, 0), rightleg=(-44 * k, 0, 0), leftleg=(44 * k, 0, 0), root_pos=(0, -2.4, -1.4), head=(-18, 16, 0), **b)
    m.chave(0.7, waist=(12, -30, 0), rightarm=(-86, -30, -20), pulso=(0, -44, -34), pulso_pos=(-1, -2, 0), leftarm=(36, 0, -20), rightleg=(-34, 0, 0),
            leftleg=(28, 0, 0), root=Z, root_pos=(0, -1.8, -2.4), head=(-8, 20, 0))
    m.chave(0.95, **zero())
    m.chave(0.95, pulso_pos=Z)
    return m


def carga_fp():
    return fp(0.95, [(0, Z, Z, Z), (0.1, (-6, 6, 0), (-3, 2, 1), Z), (0.22, (-4, 6, 0), (-4, 2.6, 0), Z), (0.34, (-7, 6, 0), (-4, 1.8, 0), Z),
                     (0.46, (-4, 6, 0), (-4, 2.6, 0), Z), (0.58, (-7, 6, 0), (-4, 1.8, 0), Z), (0.7, (4, 2, 0), (-4, 2, -5), Z), (0.95, Z, Z, Z)])


def corte_largo():
    """Corte que sangra (Espada Curva): arma a lâmina atrás do ombro e desce na diagonal, puxando o fio com o tronco."""
    m = Mov(0.7, cat='corte')
    m.chave(0, **zero())
    m.chave(0.1, waist=(-10, 42, 0), rightarm=(-140, 40, 34), leftarm=(-40, 0, -20), rightleg=(12, 0, 0), leftleg=(-14, 0, 0), root=Z,
            root_pos=(0, 0.3, 0.8), arma=(140, 42))
    m.chave(0.2, waist=(20, -34, 0), rightarm=(-66, -40, 10), leftarm=(26, 0, -28), rightleg=(22, 0, 0), leftleg=(-34, 0, 0), root=Z,
            root_pos=(0, -1.5, -2.2), arma=(-30, -22))
    m.chave(0.34, waist=(20, -44, 0), rightarm=(-34, -50, 8), leftarm=(20, 0, -24), rightleg=(20, 0, 0), leftleg=(-30, 0, 0), root=Z,
            root_pos=(0, -1.4, -2.0), arma=(-105, -34))
    m.chave(0.7, **zero())
    return m


def corte_largo_fp():
    return fp(0.7, [(0, Z, Z, Z), (0.1, (-24, 16, 10), (1, 2, 1), Z), (0.22, (4, -34, -24), (0, -1, -1.5), Z), (0.36, (8, -40, -28), (0, -1.6, -1), Z), (0.7, Z, Z, Z)])


def puxao():
    """Tridente: estoca longe, fisga, e puxa com as duas mãos jogando o corpo todo para trás."""
    m = Mov(0.95, cat='haste')
    m.chave(0, **zero())
    m.chave(0.08, waist=(-4, 28, 0), rightarm=(-62, 18, 8), leftarm=(-70, 30, -4), rightleg=(12, 0, 0), leftleg=(-10, 0, 0), root=Z,
            root_pos=(0, 0, 1.2), arma=(-6, 4))
    m.chave(0.2, waist=(20, -20, 0), rightarm=(-94, -6, 2), leftarm=(-98, 22, -10), rightleg=(28, 0, 0), leftleg=(-38, 0, 0), root=Z,
            root_pos=(0, -1.9, -3.6), arma=(0, 0))
    m.chave(0.3, waist=(16, -12, 0), rightarm=(-90, -4, 2), leftarm=(-94, 22, -10), rightleg=(24, 0, 0), leftleg=(-32, 0, 0), root=Z,
            root_pos=(0, -1.6, -2.8), arma=(0, 2))
    m.chave(0.48, waist=(-18, 20, 0), rightarm=(-60, 14, 10), leftarm=(-72, 34, -6), rightleg=(-30, 0, 2), leftleg=(20, 0, -2), root=Z,
            root_pos=(0, -1.5, 2.8), arma=(-4, 14))
    m.chave(0.66, waist=(-14, 16, 0), rightarm=(-54, 12, 10), leftarm=(-66, 32, -6), rightleg=(-24, 0, 2), leftleg=(16, 0, -2), root=Z,
            root_pos=(0, -1.2, 2.2), arma=(-4, 12))
    m.chave(0.95, **zero())
    return m


def puxao_fp():
    return fp(0.95, [(0, Z, Z, Z), (0.08, (-3, 4, 0), (0, 0, 1.5), Z), (0.2, (-9, -2, 0), (0, 0.4, -6.5), Z), (0.3, (-8, -2, 0), (0, 0.3, -5.5), Z),
                     (0.48, (-14, 4, 2), (0, 1.2, 4), Z), (0.66, (-12, 4, 2), (0, 1, 3.4), Z), (0.95, Z, Z, Z)])


def lancar_rede():
    """Rede de Gladiador: roda a rede por cima da cabeça e lança com o braço esticado, o corpo indo atrás."""
    m = Mov(0.8)
    m.chave(0, **zero())
    m.chave(0.1, waist=(-6, 34, 0), rightarm=(-150, 60, 40), leftarm=(-60, 0, -16), rightleg=(12, 0, 0), leftleg=(-14, 0, 0), root=Z, root_pos=(0, 0.2, 0.8))
    m.chave(0.2, waist=(-10, 10, 0), rightarm=(-190, -20, 12), leftarm=(-70, 0, -14), rightleg=(10, 0, 0), leftleg=(-16, 0, 0), root=Z, root_pos=(0, 0.4, 0.8))
    m.chave(0.3, waist=(18, -26, 0), rightarm=(-92, -14, 0), leftarm=(-20, 0, -30), rightleg=(-30, 0, 0), leftleg=(24, 0, 0), root=Z, root_pos=(0, -1.4, -2.2))
    m.chave(0.48, waist=(14, -20, 0), rightarm=(-70, -14, 4), leftarm=(-10, 0, -24), rightleg=(-24, 0, 0), leftleg=(20, 0, 0), root=Z, root_pos=(0, -1.1, -1.8))
    m.chave(0.8, **zero())
    return m


def lancar_rede_fp():
    return fp(0.8, [(0, Z, Z, Z), (0.1, (-24, 24, 16), (2, 2, 1), Z), (0.2, (-40, 0, 4), (0, 4, 2), Z), (0.3, (8, -8, -4), (0, 0, -5), Z), (0.48, (12, -8, -4), (0, -1, -4), Z),
                    (0.8, Z, Z, Z)])


def arremesso_curto():
    """Dardos e machadinha: um arremesso seco, o braço passa por cima do ombro como um chicote."""
    m = Mov(0.55)
    m.chave(0, **zero())
    m.chave(0.1, waist=(-8, 30, 0), rightarm=(-172, 22, 14), leftarm=('-60 + ' + MIRA, -10, -10), rightleg=(12, 0, 0), leftleg=(-16, 0, 0), root=Z,
            root_pos=(0, 0, 0.8))
    m.chave(0.2, waist=(16, -24, 0), rightarm=(-74, -14, 4), leftarm=(6, 0, -24), rightleg=(-24, 0, 0), leftleg=(18, 0, 0), root=Z, root_pos=(0, -1.1, -1.8))
    m.chave(0.32, waist=(14, -22, 0), rightarm=(-36, -20, 4), leftarm=(8, 0, -20), rightleg=(-20, 0, 0), leftleg=(16, 0, 0), root=Z, root_pos=(0, -0.9, -1.5))
    m.chave(0.55, **zero())
    return m


def arremesso_curto_fp():
    return fp(0.55, [(0, Z, Z, Z), (0.1, (-38, 8, 6), (0, 3, 2), Z), (0.2, (10, -6, -4), (0, -1, -4), Z), (0.32, (14, -8, -4), (0, -2, -3), Z), (0.55, Z, Z, Z)])


def pulo_duplo():
    """Sandálias Aladas: no ar, encolhe as pernas, bate os pés para baixo e estica o corpo com os braços para cima."""
    m = Mov(0.6)
    m.chave(0, **zero())
    m.chave(0.08, waist=(10, 0, 0), rightarm=(20, 0, 22), leftarm=(20, 0, -22), rightleg=(-52, 0, 4), leftleg=(-38, 0, -4), root=Z, root_pos=Z)
    m.chave(0.2, waist=(-8, 0, 0), rightarm=(-158, 0, -20), leftarm=(-152, 0, 20), rightleg=(14, 0, 3), leftleg=(24, 0, -3), root=Z, root_pos=Z)
    m.chave(0.36, waist=(-4, 0, 0), rightarm=(-104, 0, -38), leftarm=(-98, 0, 38), rightleg=(-10, 0, 3), leftleg=(16, 0, -3), root=Z, root_pos=Z)
    m.chave(0.6, **zero())
    return m


def pulo_duplo_fp():
    return fp(0.5, [(0, Z, Z, Z), (0.08, (6, 0, 0), (0, -1.4, 0), Z), (0.22, (-10, 0, 0), (0, 1.4, 0), Z), (0.5, Z, Z, Z)])


def voar():
    """Voo curto das sandálias: o corpo inclinado para a frente, um braço adiante e o outro aberto, as pernas para trás balançando."""
    g = TP + ' * ' + LIVRE + ' * math.clamp(q.anim_time / 0.2, 0, 1)'
    osc = lambda a, f, p=0: f'math.sin(q.life_time * {f} + {p}) * {a}'
    b = {
        'root': {'rotation': [_g(26, g), 0, _g(osc(3, 210), g)]},
        'waist': {'rotation': [_g(6, g), 0, 0]},
        'head': {'rotation': [_g(-26, g), 0, 0]},
        'rightArm': {'rotation': [_g('-52 + ' + osc(5, 300), g), 0, _g(20, g)]},
        'leftArm': {'rotation': [_g(-16, g), 0, _g('-46 + ' + osc(6, 300, 90), g)]},
        'rightLeg': {'rotation': [_g('18 + ' + osc(7, 260), g), 0, _g(3, g)]},
        'leftLeg': {'rotation': [_g('30 + ' + osc(7, 260, 180), g), 0, _g(-3, g)]},
    }
    return {'loop': True, 'bones': b}


ARMAS_ARENA = {'bote': bote, 'bote_fp': bote_fp, 'carga': carga, 'carga_fp': carga_fp, 'corte_largo': corte_largo, 'corte_largo_fp': corte_largo_fp,
               'giro_machado': lambda: giro('corte'), 'giro_machado_fp': giro_fp, 'puxao': puxao, 'puxao_fp': puxao_fp,
               'lancar_rede': lancar_rede, 'lancar_rede_fp': lancar_rede_fp, 'arremesso_curto': arremesso_curto, 'arremesso_curto_fp': arremesso_curto_fp,
               'pulo_duplo': pulo_duplo, 'pulo_duplo_fp': pulo_duplo_fp}


# ------------------------------------------------------------------------------------------------- saída
PREFIXO = 'animation.olimpo.jogador.'


def animacoes():
    A = {}
    A['passo'] = passo()
    A['corrida'] = corrida()
    A['queda'] = queda()
    A['mergulho'] = mergulho()
    movs = {
        'pulo': pulo(), 'pouso_leve': pouso_leve(), 'pouso_forte': pouso_forte(), 'pancada': pancada(),
        'corte': corte(), 'volta': volta(), 'forte': forte(),
        'estocada': estocada(), 'investida': estocada(1.4, 0.7),
        'pesado': pesado(), 'pesado2': pesado2(), 'esmaga': forte(1.35, 0.9, 'pesada'),
        'ceifa': ceifa(), 'ceifa2': ceifa(True),
        'para_cima': para_cima(),
        'esquiva_dir': esquiva_dir(), 'esquiva_esq': esquiva_dir().espelho(), 'esquiva_tras': esquiva_tras(), 'esquiva_frente': esquiva_frente(),
        'defesa': defesa(),
        'corte_fp': corte_fp(), 'volta_fp': volta_fp(), 'forte_fp': forte_fp(), 'estocada_fp': estocada_fp(), 'cima_fp': cima_fp(),
        'defesa_fp': defesa_fp(), 'pancada_fp': pancada_fp(),
    }
    for k, m in movs.items():
        A[k] = m.json()
    A['voar'] = voar()
    for k, f in {**ARMAS_DEUSES, **ARMAS_ARENA}.items():
        m = f()
        A[k] = _volta_inteira(m, m.json())
    return {'format_version': '1.8.0', 'animations': {PREFIXO + k: v for k, v in A.items()}}


# qual movimento cada golpe do combo usa (o script lê isto em movimentos.js)
COMBO = {
    'espada': ['corte', 'volta', 'forte'],
    'haste': ['estocada', 'estocada', 'investida'],
    'pesada': ['pesado', 'pesado2', 'esmaga'],
    'foice': ['ceifa', 'ceifa2', 'esmaga'],
}
FP_DE = {'corte': 'corte_fp', 'volta': 'volta_fp', 'forte': 'forte_fp', 'estocada': 'estocada_fp', 'investida': 'estocada_fp',
         'pesado': 'corte_fp', 'pesado2': 'volta_fp', 'esmaga': 'forte_fp', 'ceifa': 'corte_fp', 'ceifa2': 'volta_fp',
         'para_cima': 'cima_fp', 'defesa': 'defesa_fp', 'pancada': 'pancada_fp'}


def gerar(RP, write):
    d = animacoes()
    write(RP + '/animations/olimpo_jogador.animation.json', d)
    return d


if __name__ == '__main__':
    import json
    d = animacoes()
    s = json.dumps(d)
    print(len(d['animations']), 'animações,', len(s) // 1024, 'KB')
