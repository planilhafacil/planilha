# Movimentos dos Três Grandes (Zeus, Poseidon e Hades): como seguram e usam as armas.
# Cada animação é tocada pelo script na hora do poder (playAnimation), e o efeito (raio, onda, lança)
# sai no quadro certo do movimento. Os valores são o ângulo FINAL de cada osso; o gerador desconta a
# pose de descanso do modelo (os ossos dos braços já vêm inclinados para segurar a arma).
#
# Convenções (Bedrock): X negativo no braço = levanta para a frente (-180 = reto para cima);
# X positivo no corpo = inclina para a frente; Z positivo no braço direito = abre para fora
# (no esquerdo é o negativo). Posição z negativa = para a frente. Arma: "rede" = ângulo da arma
# no mundo (braço + arma): 0 = em pé, 90 = deitada apontando para a frente.

LISO = 'catmullrom'

# pose de descanso (rotação que já está no modelo)
BASE = {
    'zeus': {'right_arm': (-20, 0, 16), 'raio': (20, 0, -16), 'left_arm': (0, 0, -12)},
    'poseidon': {'right_arm': (-30, 0, 0), 'tridente': (30, 0, 0)},
    'hades': {'right_arm': (-30, 0, 0), 'bidente': (30, 0, 0)},
}
ARMA = {'zeus': 'raio', 'poseidon': 'tridente', 'hades': 'bidente'}

# respiração e peso (sempre rodando): o peito sobe e desce, o braço da arma acompanha
RESPIRA = {'loop': True, 'bones': {
    'body': {'rotation': ['math.sin(query.life_time * 45) * 1.2', 0, 0]},
    'head': {'rotation': ['-math.sin(query.life_time * 45) * 0.9', 'math.sin(query.life_time * 13) * 4', 0]},
    'right_arm': {'rotation': ['math.sin(query.life_time * 45 + 40) * 1.6', 0, 0]},
    'root': {'position': [0, 'math.sin(query.life_time * 45) * 0.12', 0]},
}}


def _v(x):
    return round(x, 2) if isinstance(x, (int, float)) else x


class Mov:
    """Monta uma animação: chaves (tempo -> pose final) para cada osso."""
    def __init__(self, deus, dur, loop=False):
        self.deus, self.dur, self.loop = deus, dur, loop
        self.rot, self.pos, self.esc = {}, {}, {}

    def chave(self, t, **ossos):
        """ossos: braco=(x, y, z) em ângulos finais; 'rede' na arma = ângulo da arma no mundo (só x);
        root_pos=(x, y, z); dress_esc=y (encolhe a saia ao agachar)."""
        for nome, val in ossos.items():
            if nome.endswith('_pos'):
                self.pos.setdefault(nome[:-4], {})[t] = val
            elif nome.endswith('_esc'):
                self.esc.setdefault(nome[:-4], {})[t] = val
            else:
                self.rot.setdefault(nome, {})[t] = val
        return self

    def json(self):
        base = BASE[self.deus]
        bones = {}
        # o corpo inclina: a saia fica em pé (desconta a inclinação do corpo)
        corpo = self.rot.get('body', {})
        if corpo and 'dress' not in self.rot:
            self.rot['dress'] = {t: (-(v[0] if isinstance(v[0], (int, float)) else 0) * 0.85, 0, 0) for t, v in corpo.items()}
        for osso, chaves in self.rot.items():
            ant = None
            for t in sorted(chaves):
                v = list(chaves[t])
                if ant:
                    for i in range(3):
                        if isinstance(v[i], (int, float)) and isinstance(ant[i], (int, float)):
                            while v[i] - ant[i] > 180: v[i] -= 360
                            while v[i] - ant[i] < -180: v[i] += 360
                chaves[t] = tuple(v)
                ant = v
            b0 = base.get(osso, (0, 0, 0))
            kf = {}
            for t, v in sorted(chaves.items()):
                kf['%.2f' % t] = {'post': [_v(v[i] - b0[i]) if isinstance(v[i], (int, float)) else
                                           '(%s) - %g' % (v[i], b0[i]) if b0[i] else v[i] for i in range(3)], 'lerp_mode': LISO}
            bones.setdefault(osso, {})['rotation'] = kf
        for osso, chaves in self.pos.items():
            bones.setdefault(osso, {})['position'] = {'%.2f' % t: {'post': [_v(x) for x in v], 'lerp_mode': LISO} for t, v in sorted(chaves.items())}
        for osso, chaves in self.esc.items():
            bones.setdefault(osso, {})['scale'] = {'%.2f' % t: {'post': [1, _v(v), 1], 'lerp_mode': LISO} for t, v in sorted(chaves.items())}
        out = {'loop': 'hold_on_last_frame' if self.loop == 'segura' else self.loop, 'animation_length': self.dur, 'bones': bones}
        return out


import math
import re


def _mat(r):
    """Matriz de rotação de um osso (ângulos do Bedrock, mesma conta do visualizador)."""
    a, b, c = math.radians(-r[0]), math.radians(-r[1]), math.radians(r[2])
    ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    rx = [[1, 0, 0], [0, ca, -sa], [0, sa, ca]]
    ry = [[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]
    rz = [[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]
    mul = lambda p, q: [[sum(p[i][k] * q[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    return mul(rz, mul(ry, rx))


def arma(braco, rede, lado=0.0, cotovelo=None):
    """Rotação da arma (osso filho do braço) para ela ficar 'rede' graus no corpo (0 = em pé, 90 = deitada
    apontando para a frente), com o braço na rotação 'braco'. Conta exata (inversa do braço vezes a pose).
    cotovelo: rotação do antebraço (osso filho do braço, pai da arma), se o braço tiver cotovelo."""
    A = _mat(braco)
    if cotovelo is not None:
        B = _mat(cotovelo)
        A = [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    At = [[A[j][i] for j in range(3)] for i in range(3)]
    T = _mat((rede, 0, lado))
    Rm = [[sum(At[i][k] * T[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    b = math.asin(max(-1, min(1, -Rm[2][0])))
    a = math.atan2(Rm[2][1], Rm[2][2])
    c = math.atan2(Rm[1][0], Rm[0][0])
    return (round(-math.degrees(a), 2), round(-math.degrees(b), 2), round(math.degrees(c), 2))


def mao(deus, braco, rede, lado=0.0):
    """Braço direito e a arma juntos: a arma fica 'rede' graus no corpo."""
    if isinstance(braco[0], str) or isinstance(braco[1], str):
        num = tuple((float(re.match(r'\s*(-?[\d.]+)', v).group(1)) if re.match(r'\s*-?[\d.]', v) else 0.0) if isinstance(v, str) else v for v in braco)
        w = arma(num, rede, lado)
    else:
        w = arma(braco, rede, lado)
    return {'right_arm': braco, ARMA[deus]: w}


def tremido(v, amp, vel=2600, fase=0):
    """Valor que treme (força, raio carregando)."""
    return '%g + math.sin(query.anim_time * %d + %d) * %g' % (v, vel, fase, amp)


REPOUSO = lambda deus: {o: v for o, v in BASE[deus].items()}


def zeus():
    D, R = 'zeus', 'raio'
    rep = dict(REPOUSO(D), body=(0, 0, 0), head=(0, 0, 0), root_pos=(0, 0, 0), dress_esc=1)
    A = {}

    # golpe: ergue o raio por cima do ombro, gira o corpo e desce com o peso todo
    m = Mov(D, 0.75)
    m.chave(0, **rep)
    m.chave(0.13, **mao(D, (-175, 0, 24), -120), left_arm=(-50, 0, -22), body=(-8, 22, 0), head=(-6, -10, 0), root_pos=(0, 0, 1), dress_esc=1)
    m.chave(0.25, **mao(D, (-55, 0, 12), 100), left_arm=(25, 0, -26), body=(16, -16, 0), head=(4, 8, 0), root_pos=(0, -1.5, -2), dress_esc=0.93)
    m.chave(0.38, **mao(D, (-35, 0, 12), 130), left_arm=(15, 0, -20), body=(12, -12, 0), head=(2, 6, 0), root_pos=(0, -1.2, -2), dress_esc=0.95)
    m.chave(0.75, **rep)
    A['golpe'] = m

    # arremesso: inclina para trás, braço armado com o raio deitado, mira com a outra mão e joga (sai em 0,50 s)
    m = Mov(D, 1.0)
    m.chave(0, **rep)
    m.chave(0.40, **mao(D, (-200, 0, 18), 70), left_arm=(-95, 0, -8), body=(-14, 25, 0), head=(-4, -16, 0), root_pos=(0, 0, 1.5), dress_esc=1)
    m.chave(0.48, **mao(D, (-115, 0, 12), 75), left_arm=(-40, 0, -14), body=(4, 0, 0), head=(0, -4, 0), root_pos=(0, -0.5, 0), dress_esc=0.97)
    m.chave(0.60, **mao(D, (-20, 0, -8), 0), left_arm=(12, 0, -22), body=(20, -20, 0), head=(8, 12, 0), root_pos=(0, -1.5, -2.5), dress_esc=0.92)
    m.chave(1.0, **rep)
    A['arremesso'] = m

    # pegar: estica o braço, o raio bate na mão (0,12 s) e o tranco joga o braço e o corpo para trás
    m = Mov(D, 0.8)
    m.chave(0, **rep)
    m.chave(0.10, **mao(D, (-100, 0, 20), 90), body=(-3, 10, 0), head=(-6, 0, 0), root_pos=(0, 0, 0))
    m.chave(0.22, **mao(D, (-62, 0, 28), 60), body=(-10, 16, 0), head=(-2, 0, 0), root_pos=(0, 0, 1.2))
    m.chave(0.45, **mao(D, (-30, 0, 20), 12), body=(-2, 4, 0), head=(0, 0, 0), root_pos=(0, 0, 1.0))
    m.chave(0.8, **dict(rep, root_pos=(0, 0, 0)))
    A['pegar'] = m

    # corrente de raios: aponta a mão esquerda, o braço treme com a força; o raio fica erguido atrás
    m = Mov(D, 1.2)
    m.chave(0, **rep)
    m.chave(0.15, left_arm=(-92, 0, -4), **mao(D, (-120, 0, 30), 30), body=(0, -22, 0), head=(0, 18, 0))
    m.chave(0.95, left_arm=(tremido(-92, 2.5), 0, tremido(-4, 2, 2300, 40)), **mao(D, (-120, 0, 30), 30), body=(tremido(0, 0.8), -22, 0), head=(0, 18, 0))
    m.chave(1.2, **rep)
    m.esc['faisca'] = {0: 1, 0.15: 1.8, 0.95: 1.8, 1.2: 1}
    A['corrente'] = m

    # chuva de raios: os dois braços para o céu; a cada onda os braços dão um tranco (3 ondas)
    m = Mov(D, 4.0)
    m.chave(0, **rep)
    cima = dict(**mao(D, (-175, 0, 30), -180), left_arm=(-170, 0, -30), head=(-30, 0, 0), body=(-8, 0, 0))
    tranco = dict(**mao(D, (-150, 0, 34), -180), left_arm=(-145, 0, -34), head=(-22, 0, 0), body=(3, 0, 0))
    m.chave(0.4, **cima)
    for t in (1.0, 2.3, 3.6):
        m.chave(t - 0.12, **cima).chave(t, **tranco).chave(t + 0.18, **cima)
    m.chave(3.85, **cima)
    m.chave(4.0, **rep)
    A['chuva'] = m

    # salto: agacha, pega impulso e fica lá em cima com o raio erguido (segura a última pose)
    m = Mov(D, 0.55, loop='segura')
    m.chave(0, **rep)
    m.chave(0.18, **mao(D, (10, 0, 22), 0), left_arm=(15, 0, -22), body=(18, 0, 0), head=(12, 0, 0), root_pos=(0, -3, 0), dress_esc=0.86)
    m.chave(0.30, **mao(D, (-175, 0, 20), -180), left_arm=(-160, 0, -24), body=(-10, 0, 0), head=(-16, 0, 0), root_pos=(0, 1, 0), dress_esc=1.04)
    m.chave(0.55, **mao(D, (-176, 0, 6), -180), left_arm=(-176, 0, -6), body=(-12, 0, 0), head=(-20, 0, 0), root_pos=(0, 0, 0), dress_esc=1)
    A['salto'] = m

    # mergulho: corpo de cabeça para baixo na direção do chão, o raio apontando para baixo
    m = Mov(D, 0.25, loop='segura')
    m.chave(0, **mao(D, (-176, 0, 6), -180), left_arm=(-176, 0, -6), body=(-12, 0, 0), head=(-20, 0, 0))
    m.chave(0.25, **mao(D, (-75, 0, 10), 0), left_arm=(-120, 0, -34), body=(35, 0, 0), head=(-18, 0, 0))
    A['mergulho'] = m

    # pouso: bate no chão agachado, o raio cravado na frente, o outro braço aberto para equilibrar
    m = Mov(D, 1.0)
    agachado = dict(**mao(D, (-25, 0, 10), 0), left_arm=(-60, 0, -50), body=(30, 0, 0), head=(-20, 0, 0), root_pos=(0, -4, 0), dress_esc=0.82)
    m.chave(0, **agachado)
    m.chave(0.22, **dict(agachado, root_pos=(0, -4.5, 0)))
    m.chave(0.6, **mao(D, (-22, 0, 14), 0), left_arm=(-20, 0, -26), body=(8, 0, 0), head=(-4, 0, 0), root_pos=(0, -1, 0), dress_esc=0.96)
    m.chave(1.0, **rep)
    A['pouso'] = m

    # trovão: junta a força com os braços abertos para o alto (tremendo) e bate para baixo (0,78 s)
    m = Mov(D, 1.3)
    m.chave(0, **rep)
    m.chave(0.3, **mao(D, (-150, 0, 42), -180), left_arm=(-150, 0, -42), body=(-8, 0, 0), head=(-18, 0, 0), root_pos=(0, 0.5, 0))
    m.chave(0.66, **mao(D, (tremido(-165, 2), 0, 40), -180), left_arm=(tremido(-165, 2, 2600, 90), 0, -40), body=(-12, 0, 0), head=(-25, 0, 0), root_pos=(0, 1, 0))
    m.chave(0.78, **mao(D, (-30, 0, 18), 0), left_arm=(-20, 0, -18), body=(25, 0, 0), head=(10, 0, 0), root_pos=(0, -3, 0), dress_esc=0.86)
    m.chave(0.95, **mao(D, (-28, 0, 18), 0), left_arm=(-18, 0, -18), body=(22, 0, 0), head=(8, 0, 0), root_pos=(0, -3, 0), dress_esc=0.86)
    m.chave(1.3, **rep)
    A['trovao'] = m
    return A


def lanceiro(D):
    """Poseidon e Hades seguram uma lança comprida (tridente / bidente): estocada, arremesso, pegar."""
    W = ARMA[D]
    rep = dict(REPOUSO(D), left_arm=(0, 0, 0), body=(0, 0, 0), head=(0, 0, 0), root_pos=(0, 0, 0), dress_esc=1)
    A = {}
    # golpe: estocada (puxa para trás e enfia para a frente, com a lança deitada na altura da cintura)
    m = Mov(D, 0.7)
    m.chave(0, **rep)
    m.chave(0.14, **mao(D, (-10, 0, 12), 90), left_arm=(-30, 0, -15), body=(-4, 18, 0), head=(0, -12, 0), root_pos=(0, 0, 1))
    m.chave(0.24, **mao(D, (-62, 0, 6), 90), left_arm=(20, 0, -20), body=(14, -12, 0), head=(-8, 8, 0), root_pos=(0, -1, -2.5), dress_esc=0.95)
    m.chave(0.38, **mao(D, (-58, 0, 6), 90), left_arm=(15, 0, -18), body=(12, -10, 0), head=(-6, 6, 0), root_pos=(0, -1, -2.5), dress_esc=0.95)
    m.chave(0.7, **rep)
    A['golpe'] = m
    # arremesso: igual ao de um dardo (a lança sai em 0,50 s)
    m = Mov(D, 1.0)
    m.chave(0, **rep)
    m.chave(0.40, **mao(D, (-195, 0, 15), 80), left_arm=(-90, 0, -5), body=(-12, 25, 0), head=(-4, -15, 0), root_pos=(0, 0, 1.5))
    m.chave(0.48, **mao(D, (-120, 0, 10), 80), left_arm=(-40, 0, -12), body=(4, 0, 0), head=(0, -4, 0), root_pos=(0, -0.5, 0), dress_esc=0.97)
    m.chave(0.60, **mao(D, (-25, 0, -8), 0), left_arm=(15, 0, -20), body=(20, -20, 0), head=(8, 12, 0), root_pos=(0, -1.5, -2.5), dress_esc=0.92)
    m.chave(1.0, **rep)
    A['arremesso'] = m
    # pegar: a lança volta com o cabo na frente e o tranco empurra o braço
    m = Mov(D, 0.8)
    m.chave(0, **rep)
    m.chave(0.10, **mao(D, (-100, 0, 15), 90), body=(-3, 10, 0), head=(-6, 0, 0))
    m.chave(0.22, **mao(D, (-62, 0, 22), 70), body=(-10, 16, 0), root_pos=(0, 0, 1.2))
    m.chave(0.45, **mao(D, (-34, 0, 12), 15), body=(-2, 4, 0), root_pos=(0, 0, 1.0))
    m.chave(0.8, **rep)
    A['pegar'] = m
    return A, rep


def poseidon():
    D, W = 'poseidon', 'tridente'
    A, rep = lanceiro(D)
    # onda de choque: ergue o tridente com as duas mãos e bate o cabo no chão (0,50 s)
    m = Mov(D, 1.1)
    m.chave(0, **rep)
    m.chave(0.38, **mao(D, (-170, 0, 10), 0), left_arm=(-150, 0, -24), body=(-8, 0, 0), head=(-12, 0, 0), root_pos=(0, 1, 0))
    m.chave(0.50, **mao(D, (-45, 0, 8), 0), left_arm=(-60, 0, -10), body=(18, 0, 0), head=(8, 0, 0), root_pos=(0, -3, 0), dress_esc=0.88)
    m.chave(0.66, **mao(D, (-44, 0, 8), 0), left_arm=(-55, 0, -10), body=(16, 0, 0), head=(6, 0, 0), root_pos=(0, -3, 0), dress_esc=0.88)
    m.chave(1.1, **rep)
    A['onda'] = m
    # terremoto: três batidas do cabo no chão (0,45, 1,45 e 2,45 s), o corpo pesado acompanhando
    m = Mov(D, 3.0)
    m.chave(0, **rep)
    for t in (0.45, 1.45, 2.45):
        m.chave(t - 0.25, **mao(D, (-115, 0, 10), 0), left_arm=(-40, 0, -30), body=(-6, 0, 0), head=(-8, 0, 0), root_pos=(0, 1, 0))
        m.chave(t, **mao(D, (-40, 0, 8), 0), left_arm=(-25, 0, -35), body=(16, 0, 0), head=(6, 0, 0), root_pos=(0, -2.5, 0), dress_esc=0.9)
        m.chave(t + 0.25, **mao(D, (-50, 0, 8), 0), left_arm=(-30, 0, -30), body=(8, 0, 0), head=(2, 0, 0), root_pos=(0, -1, 0), dress_esc=0.96)
    m.chave(3.0, **rep)
    A['terremoto'] = m
    # redemoinho: gira o tridente deitado por cima da cabeça (8 voltas)
    m = Mov(D, 3.5)
    gira = 'math.min(query.anim_time, 3.2) * 900'
    m.chave(0, **dict(rep, right_arm=(-30, 0, 0)))
    m.chave(0.3, **mao(D, (-175, gira, 5), 90), left_arm=(-40, 0, -40), body=(-4, 0, 0), head=(-15, 0, 0))
    m.chave(3.2, **mao(D, (-175, gira, 5), 90), left_arm=(-40, 0, -40), body=(-4, 0, 0), head=(-15, 0, 0))
    m.chave(3.5, **dict(rep, right_arm=(-30, 2880, 0)))
    A['redemoinho'] = m
    # concha: leva a concha à boca, sopra (o peito treme) e abaixa
    m = Mov(D, 1.6)
    m.chave(0, **rep)
    m.chave(0.35, left_arm=(-100, 20, 6), head=(-10, -12, 0), body=(-6, 0, 0))
    m.chave(1.25, left_arm=(tremido(-100, 1.5, 2000), 20, 6), head=(tremido(-14, 1.2, 1800), -10, 0), body=(tremido(-7, 0.8, 1800), 0, 0))
    m.chave(1.6, **rep)
    A['concha'] = m
    # escudo de bolhas: finca o tridente na frente, segura com as duas mãos e se encolhe atrás dele (5 s)
    m = Mov(D, 5.0)
    m.chave(0, **rep)
    firme = dict(**mao(D, (-50, 0, -8), 0), left_arm=(-55, 0, 22), body=(12, 0, 0), head=(-6, 0, 0), root_pos=(0, -2, 0), dress_esc=0.9)
    m.chave(0.3, **firme).chave(4.7, **firme)
    m.chave(5.0, **rep)
    A['escudo'] = m
    return A


def hades():
    D, W = 'hades', 'bidente'
    A, rep = lanceiro(D)
    # lança de almas: aponta o bidente para o alvo e empurra com a outra mão aberta (sai em 0,28 s)
    m = Mov(D, 0.9)
    m.chave(0, **rep)
    m.chave(0.15, **mao(D, (-12, 0, 10), 90), left_arm=(-20, 0, -10), body=(-4, 15, 0), head=(0, -10, 0))
    m.chave(0.28, **mao(D, (-80, 0, 6), 90), left_arm=(-75, 0, 12), body=(8, -10, 0), head=(-4, 6, 0), root_pos=(0, 0, -1.5))
    m.chave(0.5, **mao(D, (-78, 0, 6), 90), left_arm=(-72, 0, 12), body=(7, -9, 0), head=(-4, 6, 0), root_pos=(0, 0, -1.5))
    m.chave(0.9, **rep)
    A['lanca'] = m
    # chamar almas: levanta os dois braços com as mãos para cima; ele flutua um pouco
    m = Mov(D, 1.8)
    m.chave(0, **rep)
    m.chave(0.6, **mao(D, (-130, 0, 35), 0), left_arm=(-130, 0, -35), head=(-20, 0, 0), body=(-10, 0, 0), root_pos=(0, 1.5, 0))
    m.chave(1.4, **mao(D, (tremido(-132, 2), 0, 35), 0), left_arm=(tremido(-132, 2, 2600, 70), 0, -35), head=(-22, 0, 0), body=(-10, 0, 0), root_pos=(0, 2, 0))
    m.chave(1.8, **rep)
    A['almas'] = m
    # pulso de sombras: se encolhe tremendo (junta a escuridão) e explode com os braços abertos (1,40 s)
    m = Mov(D, 2.0)
    m.chave(0, **rep)
    encolhe = lambda a: dict(**mao(D, (tremido(-60, a), 0, -30), 0), left_arm=(tremido(-60, a, 2600, 90), 0, 30),
                             body=(tremido(20, a * 0.4), 0, 0), head=(15, 0, 0), root_pos=(0, -2.5, 0), dress_esc=0.9)
    m.chave(0.5, **encolhe(1)).chave(1.3, **encolhe(4))
    m.chave(1.4, **mao(D, (-25, 0, 118), 0), left_arm=(-25, 0, -118), body=(-15, 0, 0), head=(-20, 0, 0), root_pos=(0, 1, 0), dress_esc=1.04)
    m.chave(1.6, **mao(D, (-22, 0, 110), 0), left_arm=(-22, 0, -110), body=(-12, 0, 0), head=(-16, 0, 0), root_pos=(0, 0.5, 0), dress_esc=1)
    m.chave(2.0, **rep)
    A['pulso'] = m
    # sumir: afunda na sombra girando; surgir: sobe do chão do outro lado
    m = Mov(D, 0.8, loop='segura')
    m.chave(0, **dict(rep, root=(0, 0, 0)))
    m.chave(0.25, **dict(rep, root=(0, 0, 0), body=(15, 0, 0), **mao(D, (-40, 0, -20), 0), left_arm=(-40, 0, 20), root_pos=(0, -4, 0), dress_esc=0.9))
    m.chave(0.8, **dict(rep, root=(0, 180, 0), body=(15, 0, 0), **mao(D, (-40, 0, -20), 0), left_arm=(-40, 0, 20), root_pos=(0, -60, 0), dress_esc=0.9))
    A['sumir'] = m
    m = Mov(D, 0.8)
    m.chave(0, **dict(rep, root=(0, -180, 0), body=(-10, 0, 0), **mao(D, (-90, 0, 30), 0), left_arm=(-90, 0, -30), root_pos=(0, -60, 0)))
    m.chave(0.55, **dict(rep, root=(0, 0, 0), body=(-10, 0, 0), **mao(D, (-100, 0, 40), 0), left_arm=(-100, 0, -40), root_pos=(0, 1, 0)))
    m.chave(0.8, **dict(rep, root=(0, 0, 0)))
    A['surgir'] = m
    return A


DEUSES = {'zeus': zeus, 'poseidon': poseidon, 'hades': hades}


def anims(mid):
    """Animações novas do deus: {nome completo: json}. 'respira' roda sempre; as outras o script toca."""
    if mid not in DEUSES: return {}, []
    out = {'animation.olimpo.%s.respira' % mid: RESPIRA}
    for nome, m in DEUSES[mid]().items():
        out['animation.olimpo.%s.%s' % (mid, nome)] = m.json()
    return out, ['respira']
