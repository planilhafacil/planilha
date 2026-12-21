# Movimentos dos chefões dos covis (Minotauro, Medusa, Hidra e Ciclope): golpe, combo de 3 golpes, poderes e
# reações. O script (scripts/movchefes.js) toca cada um na hora certa (playAnimation, controlador 'olimpo_acao';
# o crescer das cabeças da Hidra e o medo do fogo no 'olimpo_reacao') e o efeito sai no quadro certo.
# Valores = ângulo FINAL do osso; o gerador desconta a pose de descanso do modelo (como em anims_deuses.py).
#
# Convenções (Bedrock): X negativo no braço/perna = para a frente (-180 = reto para cima); X positivo no corpo =
# inclina para a frente; Y positivo = vira para a direita dele; Z positivo no braço direito = abre para fora (no
# esquerdo é o negativo); Z positivo no corpo = inclina para a esquerda dele. Posição: z negativo = para a frente.
# "rede" da arma = ângulo da arma no corpo (0 = em pé, 90 = deitada apontando para a frente, 180 = para baixo);
# "lado" inclina a ponta da arma para a direita dele (positivo) ou para a esquerda (negativo).
import anims_deuses as AD
from anims_deuses import mao, tremido, LISO, _v
import models as MOD

AD.BASE.update({
    'minotauro': {'right_arm': (-40, 0, 0), 'machado': (60, 0, 0)},   # segurar(ang=40, incl=20)
    # Ciclope: martelo apoiado no ombro (a mesma pose do modelo, gen/models.py)
    # (o braço direito dele tem cotovelo: no descanso o antebraço fica dobrado; nos golpes ele estica, ângulo 0)
    'ciclope': {'right_arm': MOD.CICLOPE_BRACO, 'right_forearm': MOD.CICLOPE_COTOVELO,
                'martelo': AD.arma(MOD.CICLOPE_BRACO, MOD.CICLOPE_REDE, MOD.CICLOPE_LADO, MOD.CICLOPE_COTOVELO)},
    'medusa': {}, 'hidra': {},
})
AD.ARMA.update({'minotauro': 'machado', 'ciclope': 'martelo'})

# combo dos chefões no combate (combate.js): aviso de 18 ticks e golpes em +18, +28 e +36 ticks
G1, G2, G3 = 0.90, 1.40, 1.80
COMBO = 2.4
# quadros em que o script solta o efeito (o teste confere com o script)
PISAO = 1.20        # Ciclope: o pé bate no chão (pisarEm = +24 ticks)
PEGA_PEDRA = 0.30   # Ciclope: a pedra aparece na mão (6 ticks)
SOLTA_PEDRA = 0.75  # Ciclope: a pedra sai da mão (15 ticks)
CUSPE = 0.30        # Hidra: o veneno sai (6 ticks)
# comprimento das pernas (para o passo aberto não enterrar os pés)
PERNA = {'minotauro': 24, 'ciclope': 26}


def geo_de(m):
    """Os ossos de um modelo (gen/models.py) no formato do .geo.json (para a conta de onde a arma fica)."""
    return {'bones': [{'name': b.name, 'pivot': b.pivot, 'parent': b.parent, 'rotation': b.rotation,
                       'cubes': [{'origin': c.origin, 'size': c.size, 'inflate': c.inflate, 'rotation': c.rotation,
                                  'pivot': c.pivot} for c in b.cubes]} for b in m.bones]}


def no_chao(P, geo, piso=1.0):
    """O martelo do Ciclope tem o cabo comprido: se uma pose enfia o martelo no chão, o martelo sobe (a 'rede'
    vai chegando para o em pé, de 2,5 em 2,5 graus) até só encostar no chão (piso = altura do ponto mais baixo)."""
    import checa_martelo as CM

    def baixo(pose):
        rot = {k: v for k, v in pose.items() if not k.endswith('_pos')}
        if any(not isinstance(x, (int, float)) for v in rot.values() for x in v): return 1e9
        return CM.ponto_mais_baixo(geo, rot, {'root': pose.get('root_pos', (0, 0, 0))}, somar_base=False)

    def ajusta(braco, rede, lado=0.0, **k):
        """A 'rede' mais baixa (mais perto da pedida) em que o martelo não passa do piso."""
        r = rede
        while baixo(P(braco, r, lado, **k)) < P2.piso and abs(r) > 0:
            r = max(0.0, r - 2.5) if r > 0 else min(0.0, r + 2.5)
        return r

    def P2(braco, rede, lado=0.0, **k):
        return P(braco, ajusta(braco, rede, lado, **k), lado, **k)
    P2.piso, P2.baixo, P2.ajusta = piso, baixo, ajusta
    return P2


def menor_altura(geo, anim, passo=0.02):
    """O ponto mais baixo da arma em toda a animação (também entre as chaves)."""
    import checa_martelo as CM
    j = anim.json() if hasattr(anim, 'json') else anim
    dur, t, m = j.get('animation_length', 1), 0.0, 1e9
    while t <= dur + 1e-6:
        m = min(m, CM.mais_baixo(geo, j, t)); t += passo
    return m


class Mov(AD.Mov):
    """Igual ao dos deuses, sem saia, e com escala nos três eixos (osso_esc3=v)."""
    def __init__(self, mid, dur, loop=False):
        super().__init__(mid, dur, loop)
        self.esc3 = {}

    def chave(self, t, **ossos):
        for nome in [n for n in ossos if n.endswith('_esc3')]:
            self.esc3.setdefault(nome[:-5], {})[t] = ossos.pop(nome)
        return super().chave(t, **ossos)

    def json(self):
        self.rot.setdefault('dress', {})  # sem saia (o dos deuses cria uma)
        out = super().json()
        out['bones'].pop('dress', None)
        self.rot.pop('dress', None)
        for osso, chaves in self.esc3.items():
            out['bones'].setdefault(osso, {})['scale'] = {'%.2f' % t: {'post': [_v(v)] * 3, 'lerp_mode': LISO} for t, v in sorted(chaves.items())}
        return out


def pernas(mid, corpo, d=0, e=0, apoio='ambas'):
    """As pernas são filhas do corpo: desfazem a inclinação dele (os pés ficam no chão) e abrem o passo
    (d/e = perna direita/esquerda, negativo = para a frente). Devolve também quanto o quadril desce para os pés
    que estão no chão continuarem nele (apoio='esq': a perna direita está no ar e não conta)."""
    bx, by, bz = corpo
    import math
    no_chao = [abs(e)] if apoio == 'esq' else [abs(d), abs(e)]
    desce = PERNA[mid] * (1 - math.cos(math.radians(max(no_chao))))
    return {'right_leg': (-bx + d, -by, -bz), 'left_leg': (-bx + e, -by, -bz)}, desce


def bipede(mid):
    """Pose de um chefão de duas pernas com arma: P(braço da arma, rede, ...)."""
    base = AD.BASE[mid]
    # braço com cotovelo (Ciclope): nos movimentos o antebraço fica esticado (as contas da arma contam com isso)
    estica = {'right_forearm': (0, 0, 0)} if 'right_forearm' in base else {}

    def P(braco, rede, lado=0.0, esq=(0, 0, 0), corpo=(0, 0, 0), cab=(0, 0, 0), pos=(0, 0, 0), d=0, e=0, apoio='ambas'):
        pe, desce = pernas(mid, corpo, d, e, apoio)
        return dict(mao(mid, braco, rede, lado), left_arm=esq, body=corpo, head=cab,
                    root_pos=(pos[0], round(pos[1] - desce, 2), pos[2]), **pe, **estica)
    rep = dict(right_arm=base['right_arm'], left_arm=(0, 0, 0), body=(0, 0, 0), head=(0, 0, 0), root_pos=(0, 0, 0),
               right_leg=(0, 0, 0), left_leg=(0, 0, 0), **{AD.ARMA[mid]: base[AD.ARMA[mid]]},
               **({'right_forearm': base['right_forearm']} if estica else {}))
    return P, rep


def tonto(m, rep, t0, t1, fim, recuo, balanco):
    """Cambaleia: tranco para trás (recuo), balança de t0 a t1 (balanco) e volta ao descanso em fim."""
    m.chave(0, **rep)
    m.chave(0.14, **recuo)
    m.chave(t0, **balanco)
    m.chave(t1, **balanco)
    m.chave(fim, **rep)
    return m


# ---------------------------------------------------------------------------------------------- Minotauro
def minotauro():
    D = 'minotauro'
    P, rep = bipede(D)
    A = {}
    # golpe comum (o dano já saiu): corte rápido de cima, com o tronco girando
    m = Mov(D, 0.6)
    m.chave(0, **rep)
    m.chave(0.10, **P((-160, 0, 25), -140, esq=(-20, 0, -15), corpo=(-6, 18, 0), cab=(-4, -10, 0), pos=(0, 0, 0.6)))
    m.chave(0.22, **P((-50, 0, -5), 115, esq=(20, 0, -20), corpo=(12, -14, 0), cab=(-8, 8, 0), pos=(0, 0, -1), d=-12, e=10))
    m.chave(0.32, **P((-38, 0, -10), 130, esq=(15, 0, -18), corpo=(10, -12, 0), cab=(-6, 6, 0), pos=(0, 0, -1), d=-12, e=10))
    m.chave(0.6, **rep)
    A['golpe'] = m

    # combo: ergue o machado no ombro (aviso), corte diagonal, volta, e esmaga de cima com as duas mãos
    m = Mov(D, COMBO)
    m.chave(0, **rep)
    m.chave(0.40, **P((-145, 0, 35), -100, esq=(-35, 0, -20), corpo=(-4, 24, 0), cab=(-6, -14, 0), pos=(0, 0, 0.8)))
    m.chave(0.82, **P((-158, 0, 38), -118, esq=(-45, 0, -25), corpo=(-8, 30, 0), cab=(-8, -18, 0), pos=(0, 0, 1.2)))
    m.chave(G1, **P((-58, 0, -4), 98, -15, esq=(10, 0, -20), corpo=(8, -10, 0), cab=(-6, 6, 0), pos=(0, 0, -1), d=-14, e=8))
    m.chave(G1 + 0.12, **P((-34, 0, -28), 122, -50, esq=(25, 0, -25), corpo=(12, -26, 0), cab=(-8, 16, 0), pos=(0, 0, -1.5), d=-14, e=8))
    m.chave(1.22, **P((-95, 0, -42), 45, -70, esq=(-10, 0, -15), corpo=(4, -34, 0), cab=(-4, 22, 0), pos=(0, 0, -1), d=-10, e=8))
    m.chave(G2, **P((-62, 0, 26), 100, 40, esq=(20, 0, -30), corpo=(6, 18, 0), cab=(-5, -12, 0), pos=(0, 0, -1.5), d=-8, e=12))
    m.chave(G2 + 0.12, **P((-48, 0, 46), 112, 65, esq=(25, 0, -30), corpo=(8, 26, 0), cab=(-6, -16, 0), pos=(0, 0, -1.5), d=-8, e=12))
    m.chave(1.66, **P((-178, 0, -24), -165, esq=(-172, 0, 24), corpo=(-12, 0, 0), cab=(-10, 0, 0), pos=(0, 0.3, 0.5)))
    m.chave(G3, **P((-42, 0, -18), 135, esq=(-48, 0, 20), corpo=(24, 0, 0), cab=(-18, 0, 0), pos=(0, 0, -2.5), d=-18, e=14))
    m.chave(1.98, **P((-40, 0, -18), 138, esq=(-46, 0, 20), corpo=(23, 0, 0), cab=(-17, 0, 0), pos=(0, 0, -2.5), d=-18, e=14))
    m.chave(COMBO, **rep)
    A['combo'] = m

    # investida (0,8 s): abaixa a cabeça com os chifres para a frente e raspa o casco no chão duas vezes
    abaixa = dict(braco=(-20, 0, 20), rede=60, esq=(10, 0, -15), corpo=(14, 0, 0), cab=(30, 0, 0))
    m = Mov(D, 0.8, loop='segura')
    m.chave(0, **rep)
    m.chave(0.15, **P(**abaixa))
    for t, d in ((0.27, 32), (0.40, 4), (0.53, 32), (0.66, 4)):
        m.chave(t, **P(**abaixa, d=d))
    corre = P((25, 0, 25), 150, esq=(25, 0, -20), corpo=(26, 0, 0), cab=(20, 0, 0), pos=(0, 0, -1), d=-15, e=15)
    m.chave(0.8, **corre)
    A['investida'] = m

    # carga (laço): corre com a cabeça baixa, o machado para trás
    A['carga'] = carga(D, P, (26, 0, 0), (20, 0, 0), ((30, 0, 25), 150), ((-20, 0, 25), 150))
    A['recupera'] = recupera(D, corre, rep)

    # tonto (bateu na parede, 3,5 s) e tonto curto (defesa perfeita, 1,5 s): o machado arrasta no chão
    recuo = P((-30, 0, 30), 60, esq=(-30, 0, -30), corpo=(-14, 0, 0), cab=(-30, 0, 0), pos=(0, 0, 2))
    bal = dict(mao(D, (0, 0, 12), 165), left_arm=(5, 0, -8), body=(4, 0, 'math.sin(query.anim_time * 200) * 6'),
               head=('12 + math.sin(query.anim_time * 260) * 10', 'math.sin(query.anim_time * 170) * 18', 0),
               right_leg=(-4, 0, 'math.sin(query.anim_time * 200) * -6'), left_leg=(-4, 0, 'math.sin(query.anim_time * 200) * -6'),
               root_pos=(0, 0, 1))
    A['tonto'] = tonto(Mov(D, 3.5), rep, 0.5, 3.0, 3.5, recuo, bal)
    A['tonto_curto'] = tonto(Mov(D, 1.5), rep, 0.4, 1.1, 1.5, recuo, bal)

    # fúria: abre os braços para o alto e urra para o céu, depois bate o pé e encara
    m = Mov(D, 1.8)
    m.chave(0, **rep)
    m.chave(0.35, **P((-150, 0, 45), -40, esq=(-150, 0, -45), corpo=(-14, 0, 0), cab=(-35, 0, 0), pos=(0, 0.3, 0.5)))
    tre = P((-150, 0, 45), -40, esq=(-150, 0, -45), corpo=(-14, 0, 0), cab=(-35, 0, 0), pos=(0, 0.3, 0.5))
    tre['head'] = (tremido(-35, 4, 2200), 0, 0)
    m.chave(0.95, **tre)
    m.chave(1.15, **P((-30, 0, 20), 100, esq=(-20, 0, -25), corpo=(16, 0, 0), cab=(-8, 0, 0), pos=(0, 0, -0.5), d=-12, e=10))
    m.chave(1.35, **P((-30, 0, 20), 100, esq=(-20, 0, -25), corpo=(15, 0, 0), cab=(-8, 0, 0), pos=(0, 0, -0.5), d=-12, e=10))
    m.chave(1.8, **rep)
    A['furia'] = m
    return A


def carga(D, P, corpo, cab, braco_tras, braco_frente, ciclo=0.32):
    """Corrida em laço: pernas e braços alternando, o corpo sobe no meio do passo."""
    m = Mov(D, ciclo, loop=True)
    a = P(braco_tras[0], braco_tras[1], esq=(-35, 0, -15), corpo=corpo, cab=cab, d=-35, e=30)
    b = P(braco_frente[0], braco_frente[1], esq=(30, 0, -15), corpo=corpo, cab=cab, d=30, e=-35)
    meio = lambda x: dict(x, root_pos=(0, 0.6, x['root_pos'][2]))
    m.chave(0, **a).chave(ciclo * 0.25, **meio(a)).chave(ciclo * 0.5, **b).chave(ciclo * 0.75, **meio(b)).chave(ciclo, **a)
    return m


def recupera(D, de, rep, meio=None):
    m = Mov(D, 0.5)
    m.chave(0, **de)
    if meio: m.chave(meio[0], **meio[1])
    m.chave(0.5, **rep)
    return m


# ---------------------------------------------------------------------------------------------- Medusa
# cobras do cabelo: inclinação de cada uma no modelo (models.py)
COBRAS = [(-20, 0, -25), (-35, 0, 0), (-20, 0, 25), (-30, 0, -50), (-30, 0, 50), (-50, 0, -15), (-50, 0, 15), (-75, 0, 0)]


def cobras(ergue=0.0, bote=0.0, treme=0.0, murcha=0.0):
    """ergue: ficam em pé e se abrem; bote: dão o bote para a frente; treme: chiando; murcha: caem moles."""
    out = {}
    for i, (x, _, z) in enumerate(COBRAS):
        dx = -x * 0.45 * ergue + 65 * bote - 35 * murcha
        dz = z * 0.6 * ergue
        if treme:
            out['cobra%d' % i] = ('%g + math.sin(query.life_time * 1100 + %d) * %g' % (round(dx, 1), i * 47, treme), 0, round(dz, 1))
        else:
            out['cobra%d' % i] = (round(dx, 1), 0, round(dz, 1))
    return out


def medusa():
    D = 'medusa'
    rep = dict(right_arm=(0, 0, 0), left_arm=(0, 0, 0), body=(0, 0, 0), head=(0, 0, 0), root=(0, 0, 0), root_pos=(0, 0, 0),
               tail1=(0, 0, 0), tail2=(0, 0, 0), tail3=(0, 0, 0), tail4=(0, 0, 0), **cobras())

    def P(dir=(0, 0, 0), esq=(0, 0, 0), corpo=(0, 0, 0), cab=(0, 0, 0), cob=None, rabo=(0, 0, 0, 0), giro=0, pos=(0, 0, 0)):
        return dict(right_arm=dir, left_arm=esq, body=corpo, head=cab, root=(0, giro, 0), root_pos=pos,
                    tail1=(0, rabo[0], 0), tail2=(0, rabo[1], 0), tail3=(0, rabo[2], 0), tail4=(0, rabo[3], 0), **(cob or cobras()))
    A = {}
    # golpe comum: garrada de cima com a mão direita; as cobras dão o bote junto
    m = Mov(D, 0.55)
    m.chave(0, **rep)
    m.chave(0.10, **P(dir=(-150, 0, 35), corpo=(-4, 18, 0), cab=(-4, -10, 0), cob=cobras(ergue=0.5)))
    m.chave(0.22, **P(dir=(-55, 0, -25), corpo=(12, -16, 0), cab=(-6, 10, 0), cob=cobras(bote=0.6)))
    m.chave(0.32, **P(dir=(-45, 0, -28), corpo=(10, -14, 0), cab=(-5, 8, 0), cob=cobras(bote=0.4)))
    m.chave(0.55, **rep)
    A['golpe'] = m

    # combo: ergue o corpo com as garras abertas (aviso), garra direita, garra esquerda e um giro com o rabo
    m = Mov(D, COMBO)
    m.chave(0, **rep)
    m.chave(0.40, **P(dir=(-150, 0, 35), esq=(-150, 0, -35), corpo=(-10, 0, 0), cab=(-6, 0, 0), cob=cobras(ergue=1, treme=5)))
    m.chave(0.84, **P(dir=(-160, 0, 40), esq=(-120, 0, -30), corpo=(-14, 20, 0), cab=(-6, -12, 0), cob=cobras(ergue=1, treme=5)))
    m.chave(G1, **P(dir=(-60, 0, -25), esq=(-90, 0, -25), corpo=(14, -18, 0), cab=(-6, 10, 0), cob=cobras(bote=0.5)))
    m.chave(G1 + 0.12, **P(dir=(-30, 0, -35), esq=(-100, 0, -25), corpo=(16, -24, 0), cab=(-6, 14, 0), cob=cobras(bote=0.3)))
    m.chave(1.22, **P(dir=(-30, 0, 10), esq=(-160, 0, -40), corpo=(-4, -22, 0), cab=(-4, 12, 0), cob=cobras(ergue=0.8)))
    m.chave(G2, **P(dir=(-40, 0, 10), esq=(-60, 0, 25), corpo=(14, 18, 0), cab=(-6, -10, 0), cob=cobras(bote=0.5)))
    m.chave(1.52, **P(dir=(-80, 0, 60), esq=(-30, 0, 35), corpo=(16, 24, 0), cab=(-6, -14, 0), cob=cobras(bote=0.2)))
    # giro com o rabo: o corpo dá uma volta inteira e o rabo passa varrendo na frente em G3 (rabo atrasado = chicote)
    abre = dict(dir=(-80, 0, 60), esq=(-80, 0, -60), corpo=(0, 0, 0), cab=(-4, 0, 0), cob=cobras(ergue=0.6))
    rabo = (12, 18, 24, 30)
    for t, g in ((1.60, -60), (1.70, -120), (G3, -180), (1.90, -240), (2.00, -300), (2.10, -360)):
        m.chave(t, **P(**abre, rabo=rabo, giro=g))
    m.chave(COMBO, **dict(rep, root=(0, -360, 0)))
    A['combo'] = m

    # olhar (segura a pose enquanto alguém olha para ela): abre os braços, inclina e as cobras se erguem chiando
    olhar = P(dir=(-75, 0, 55), esq=(-75, 0, -55), corpo=(8, 0, 0), cab=(-8, 0, 0), cob=cobras(ergue=1.2, treme=4))
    m = Mov(D, 0.35, loop='segura')
    m.chave(0, **rep).chave(0.35, **olhar)
    A['olhar'] = m
    m = Mov(D, 0.4)
    m.chave(0, **olhar).chave(0.4, **rep)
    A['olhar_fim'] = m

    # petrificar: as cobras e as mãos dão o bote na direção de quem olhou
    m = Mov(D, 0.9)
    m.chave(0, **olhar)
    m.chave(0.12, **P(dir=(-95, 0, 15), esq=(-95, 0, -15), corpo=(14, 0, 0), cab=(-14, 0, 0), cob=cobras(bote=1)))
    m.chave(0.40, **P(dir=(-92, 0, 15), esq=(-92, 0, -15), corpo=(12, 0, 0), cab=(-12, 0, 0), cob=cobras(bote=0.9)))
    m.chave(0.9, **rep)
    A['petrificar'] = m

    # fúria: sobe o corpo, garras para o alto, cobras abertas chiando e o rabo batendo; depois avança chiando
    m = Mov(D, 1.8)
    m.chave(0, **rep)
    alto = P(dir=(-165, 0, 40), esq=(-165, 0, -40), corpo=(-16, 0, 0), cab=(-30, 0, 0), cob=cobras(ergue=1.5, treme=7))
    m.chave(0.35, **alto)
    alto2 = dict(alto, tail3=(0, tremido(0, 18, 900), 0), tail4=(0, tremido(0, 26, 900, 60), 0))
    m.chave(0.95, **alto2)
    m.chave(1.2, **P(dir=(-70, 0, 30), esq=(-70, 0, -30), corpo=(14, 0, 0), cab=(-10, 0, 0), cob=cobras(bote=0.6)))
    m.chave(1.8, **rep)
    A['furia'] = m

    # tonto curto: tranco para trás, balança e as cobras ficam moles
    recuo = P(dir=(-40, 0, 40), esq=(-40, 0, -40), corpo=(-12, 0, 0), cab=(-25, 0, 0), cob=cobras(murcha=0.5))
    bal = P(dir=(5, 0, 8), esq=(5, 0, -8), corpo=(4, 0, 0), cab=(12, 0, 0), cob=cobras(murcha=1))
    bal['body'] = (4, 0, 'math.sin(query.anim_time * 200) * 7')
    bal['head'] = ('12 + math.sin(query.anim_time * 260) * 10', 'math.sin(query.anim_time * 170) * 16', 0)
    A['tonto_curto'] = tonto(Mov(D, 1.5), rep, 0.4, 1.1, 1.5, recuo, bal)
    return A


# ---------------------------------------------------------------------------------------------- Hidra
CABECAS = range(1, 6)


def J(*ds):
    """Junta dicionários (as cabeças da Hidra têm número como nome)."""
    r = {}
    for d in ds: r.update(d)
    return r


def hidra():
    D = 'hidra'

    def pose(cab=None, corpo=(0, 0, 0), pos=(0, 0, 0), frente=0.0):
        """cab = {i: (pescoço, cabeça)} em graus (X); as outras ficam paradas. frente = patas da frente para a frente.
        As patas são filhas do corpo: desfazem a inclinação dele."""
        out = {'body': corpo, 'root_pos': pos}
        for i in CABECAS:
            pn, cb = (cab or {}).get(i, (0, 0))
            out['pescoco%d' % i] = pn if isinstance(pn, tuple) else (pn, 0, 0)
            out['cabeca%d' % i] = cb if isinstance(cb, tuple) else (cb, 0, 0)
        bx = corpo[0]
        out['leg_fl'] = out['leg_fr'] = (-bx + frente, 0, 0)
        out['leg_bl'] = out['leg_br'] = (-bx, 0, 0)
        return out
    rep = pose()
    RECUA, ATACA, SEGUE = (-22, -18), (32, 18), (26, 10)
    todas = lambda v: {i: v for i in CABECAS}
    A = {}

    # golpes comuns (o script sorteia um): uma cabeça dá o bote, as do lado se encolhem
    for nome, quem in (('golpe', (1,)), ('golpe2', (2, 4)), ('golpe3', (3, 5))):
        outras = {i: (-8, -6) for i in CABECAS if i not in quem}
        m = Mov(D, 0.55)
        m.chave(0, **rep)
        m.chave(0.08, **pose(J(outras, {i: RECUA for i in quem})))
        m.chave(0.18, **pose(J(outras, {i: ATACA for i in quem}), pos=(0, 0, -0.6)))
        m.chave(0.28, **pose(J(outras, {i: SEGUE for i in quem}), pos=(0, 0, -0.6)))
        m.chave(0.55, **rep)
        A[nome] = m

    # cuspe: a cabeça do meio recua, estica o pescoço e cospe (o veneno sai em CUSPE)
    m = Mov(D, 0.9)
    m.chave(0, **rep)
    chia = {i: (tremido(-6, 2, 2600, i * 60), 0) for i in (2, 3, 4, 5)}
    m.chave(CUSPE - 0.06, **pose(J(chia, {1: (-30, -25)}), corpo=(-4, 0, 0), pos=(0, 0.6, 0)))
    m.chave(CUSPE + 0.04, **pose(J(chia, {1: (36, 4)}), pos=(0, 0, -0.5)))
    m.chave(0.5, **pose(J(chia, {1: (30, 4)}), pos=(0, 0, -0.5)))
    m.chave(0.9, **rep)
    A['cuspe'] = m

    # combo: empina com todas as cabeças para trás (aviso), botes das cabeças 2 e 4, depois 3 e 5, e todas juntas
    m = Mov(D, COMBO)
    m.chave(0, **rep)
    m.chave(0.40, **pose(todas(RECUA), corpo=(-8, 0, 0), pos=(0, 1.3, 0), frente=-22))
    m.chave(0.84, **pose(todas((-26, -22)), corpo=(-10, 0, 0), pos=(0, 1.6, 0), frente=-28))
    m.chave(G1, **pose(J(todas(RECUA), {2: ATACA, 4: ATACA}), corpo=(-4, 0, 0), pos=(0, 0.7, -1), frente=-10))
    m.chave(G1 + 0.14, **pose(J(todas(RECUA), {2: (-10, -8), 4: (-10, -8)}), corpo=(-4, 0, 0), pos=(0, 0.7, -0.5), frente=-10))
    m.chave(G2, **pose(J(todas(RECUA), {3: ATACA, 5: ATACA}), corpo=(-4, 0, 0), pos=(0, 0.7, -1), frente=-10))
    m.chave(G2 + 0.14, **pose(J(todas(RECUA), {3: (-10, -8), 5: (-10, -8)}), corpo=(-4, 0, 0), pos=(0, 0.7, -0.5), frente=-10))
    m.chave(1.66, **pose(todas((-28, -22)), corpo=(-10, 0, 0), pos=(0, 1.6, 0), frente=-30))
    m.chave(G3, **pose(todas(ATACA), corpo=(6, 0, 0), pos=(0, -0.4, -3), frente=4))
    m.chave(2.0, **pose(todas(SEGUE), corpo=(5, 0, 0), pos=(0, -0.3, -3), frente=4))
    m.chave(COMBO, **rep)
    A['combo'] = m

    # cabeça nova crescendo (4ª ou 5ª): o pescoço cresce de pequenininho, passa um pouco do tamanho e balança
    for n in (4, 5):
        m = Mov(D, 1.2)
        sg = -1 if n == 4 else 1
        for t, esc, rx, rz in ((0, 0.12, 0, 0), (0.35, 0.7, -20, 10 * sg), (0.6, 1.12, 15, -8 * sg), (0.85, 0.95, -5, 3 * sg), (1.2, 1.0, 0, 0)):
            m.chave(t, **{'pescoco%d' % n: (rx, 0, rz), 'pescoco%d_esc3' % n: esc})
        m.chave(0, **{'cabeca%d' % n: (0, 0, 0)}).chave(0.6, **{'cabeca%d' % n: (-25, 0, 0)}).chave(1.2, **{'cabeca%d' % n: (0, 0, 0)})
        A['nasce%d' % n] = m

    # medo do fogo: todas as cabeças fogem para trás e para cima, tremendo, e o corpo recua
    m = Mov(D, 1.2)
    m.chave(0, **rep)
    fogem = {i: (tremido(-30, 3, 2600, i * 60), tremido(-28, 3, 2300, i * 90)) for i in CABECAS}
    m.chave(0.15, **pose(fogem, corpo=(-6, 0, 0), pos=(0, 0.8, 2.5), frente=-10))
    m.chave(0.9, **pose(fogem, corpo=(-5, 0, 0), pos=(0, 0.7, 2.2), frente=-8))
    m.chave(1.2, **rep)
    A['medo'] = m

    # fúria: empina alto com todas as cabeças urrando para o céu e bate as patas da frente no chão
    m = Mov(D, 2.0)
    m.chave(0, **rep)
    urra = {i: (tremido(-35, 3, 2600, i * 60), tremido(-30, 4, 2200, i * 80)) for i in CABECAS}
    m.chave(0.4, **pose(urra, corpo=(-14, 0, 0), pos=(0, 2.2, 0), frente=-45))
    m.chave(1.0, **pose(urra, corpo=(-14, 0, 0), pos=(0, 2.2, 0), frente=-45))
    m.chave(1.15, **pose(todas((20, 10)), corpo=(4, 0, 0), pos=(0, -0.3, -0.5), frente=4))
    m.chave(1.4, **pose(todas((18, 8)), corpo=(3, 0, 0), pos=(0, -0.2, -0.5), frente=4))
    m.chave(2.0, **rep)
    A['furia'] = m

    # tonto curto: as cabeças caem moles, balançando
    m = Mov(D, 1.5)
    m.chave(0, **rep)
    m.chave(0.14, **pose(todas((-20, -15)), corpo=(-5, 0, 0), pos=(0, 0.6, 1.5)))
    moles = {i: ((28, 0, 'math.sin(query.anim_time * 180 + %d) * 10' % (i * 70)), (20, 0, 0)) for i in CABECAS}
    m.chave(0.4, **pose(moles, corpo=(4, 0, 0)))
    m.chave(1.1, **pose(moles, corpo=(4, 0, 0)))
    m.chave(1.5, **rep)
    A['tonto_curto'] = m
    return A


# ---------------------------------------------------------------------------------------------- Ciclope
def ciclope_no_chao(limite=-0.5):
    """Movimentos do Ciclope com o martelo sem entrar no chão: para cada movimento, sobe o piso das poses até
    nenhum quadro (nem a curva entre as chaves) passar do limite. O piso que serviu fica no PISO_CICLOPE."""
    m0 = MOD.ciclope()[0]
    geo = geo_de(m0)
    final, pisos = {}, {}
    for piso in (1, 2.5, 4, 5.5, 7, 8.5, 10, 12, 14, 17, 20):
        for nome, m in ciclope(piso).items():
            if nome not in final and (menor_altura(geo, m) >= limite or piso == 20):
                final[nome], pisos[nome] = m, piso
    PISO_CICLOPE.clear(); PISO_CICLOPE.update(pisos)
    return {nome: final[nome] for nome in ciclope(1)}


PISO_CICLOPE = {}


def ciclope(piso=1.0):
    D = 'ciclope'
    P, rep = bipede(D)
    P = no_chao(P, geo_de(MOD.ciclope()[0]), piso)
    A = {}
    # golpe comum: ergue o martelo e desce com uma mão
    m = Mov(D, 0.7)
    m.chave(0, **rep)
    m.chave(0.12, **P((-165, 0, 15), 15, esq=(-30, 0, -20), corpo=(-8, 14, 0), cab=(-6, -8, 0), pos=(0, 0, 0.6)))
    m.chave(0.26, **P((-55, 0, 10), 125, esq=(20, 0, -25), corpo=(14, -10, 0), cab=(-10, 6, 0), pos=(0, 0, -1), d=-10, e=8))
    m.chave(0.36, **P((-45, 0, 10), 140, esq=(18, 0, -22), corpo=(12, -8, 0), cab=(-9, 5, 0), pos=(0, 0, -1), d=-10, e=8))
    m.chave(0.7, **rep)
    A['golpe'] = m

    # combo: martelo no ombro (aviso), varrida de lado, volta, e esmaga de cima com as duas mãos
    m = Mov(D, COMBO)
    m.chave(0, **rep)
    m.chave(0.40, **P((-130, 0, 45), -70, esq=(-40, 0, -25), corpo=(-4, 28, 0), cab=(-6, -16, 0), pos=(0, 0, 1)))
    m.chave(0.84, **P((-140, 0, 50), -85, esq=(-50, 0, -30), corpo=(-6, 34, 0), cab=(-8, -20, 0), pos=(0, 0, 1.2)))
    m.chave(G1, **P((-90, 0, -5), 90, -10, esq=(10, 0, -25), corpo=(6, -14, 0), cab=(-4, 8, 0), pos=(0, 0, -1), d=-10, e=8))
    m.chave(G1 + 0.12, **P((-85, 0, -45), 90, -70, esq=(15, 0, -25), corpo=(8, -30, 0), cab=(-4, 18, 0), pos=(0, 0, -1), d=-10, e=8))
    m.chave(1.22, **P((-95, 0, -50), 70, -85, esq=(0, 0, -20), corpo=(4, -34, 0), cab=(-3, 20, 0), pos=(0, 0, -0.8), d=-8, e=8))
    m.chave(G2, **P((-90, 0, 30), 90, 35, esq=(15, 0, -30), corpo=(6, 18, 0), cab=(-4, -12, 0), pos=(0, 0, -1), d=-6, e=10))
    m.chave(G2 + 0.12, **P((-75, 0, 58), 95, 75, esq=(18, 0, -30), corpo=(8, 30, 0), cab=(-4, -18, 0), pos=(0, 0, -1), d=-6, e=10))
    m.chave(1.66, **P((-176, 0, -22), 5, esq=(-176, 0, 22), corpo=(-12, 0, 0), cab=(-14, 0, 0), pos=(0, 0.3, 0.6)))
    m.chave(G3, **P((-48, 0, -18), 135, esq=(-52, 0, 20), corpo=(22, 0, 0), cab=(-16, 0, 0), pos=(0, 0, -2), d=-16, e=14))
    m.chave(1.98, **P((-46, 0, -18), 138, esq=(-50, 0, 20), corpo=(21, 0, 0), cab=(-15, 0, 0), pos=(0, 0, -2), d=-16, e=14))
    m.chave(COMBO, **rep)
    A['combo'] = m

    # pisão: levanta a perna direita bem alto (equilibrando com os braços abertos), segura tremendo e bate em PISAO
    m = Mov(D, 1.9)
    m.chave(0, **rep)
    alto = P((-60, 0, 45), 120, esq=(-60, 0, -45), corpo=(-10, 0, 6), cab=(-8, 0, 0), d=-62, apoio='esq')
    m.chave(0.45, **alto)
    treme = dict(alto, right_leg=(tremido(alto['right_leg'][0], 2.5), 0, -6))
    m.chave(1.0, **treme)
    m.chave(PISAO - 0.10, **P((-70, 0, 50), 110, esq=(-70, 0, -50), corpo=(-12, 0, 6), cab=(-10, 0, 0), d=-70, apoio='esq'))
    m.chave(PISAO, **P((-30, 0, 20), 132, esq=(-25, 0, -25), corpo=(14, 0, -2), cab=(-12, 0, 0), d=-12, e=8))
    m.chave(PISAO + 0.15, **P((-30, 0, 20), 132, esq=(-25, 0, -25), corpo=(13, 0, -2), cab=(-11, 0, 0), d=-12, e=8))
    m.chave(1.9, **rep)
    A['pisao'] = m

    # investida (1,0 s): abaixa o ombro, martelo para trás, bate o pé e parte
    m = Mov(D, 1.0, loop='segura')
    m.chave(0, **rep)
    # (chave do meio: o martelo passa por trás, e não pela frente rodando para baixo)
    m.chave(0.15, **P((5, 0, 14), -85, esq=(-20, 0, -10), corpo=(8, 0, 0), cab=(-3, 0, 0), d=-4, e=3))
    m.chave(0.30, **P((25, 0, 20), -125, esq=(-35, 0, -10), corpo=(16, 0, 0), cab=(-6, 0, 0), d=-8, e=6))
    m.chave(0.55, **P((25, 0, 20), -125, esq=(-35, 0, -10), corpo=(17, 0, 0), cab=(-7, 0, 0), d=-25, e=6, apoio='esq'))
    m.chave(0.70, **P((25, 0, 20), -125, esq=(-35, 0, -10), corpo=(18, 0, 0), cab=(-8, 0, 0), d=-2, e=6))
    corre = P((30, 0, 22), -120, esq=(-50, 0, -15), corpo=(24, 10, 0), cab=(-12, -6, 0), pos=(0, 0, -0.5), d=-14, e=14)
    m.chave(1.0, **corre)
    A['investida'] = m
    A['carga'] = carga(D, P, (24, 0, 0), (-12, 0, 0), ((30, 0, 22), -120), ((-15, 0, 22), -130), ciclo=0.4)
    A['recupera'] = recupera(D, corre, rep, meio=(0.25, P((0, 0, 14), -80, esq=(-20, 0, -10), corpo=(8, 0, 0), cab=(-4, 0, 0))))

    # arremesso: abaixa, pega a pedra do chão com a mão esquerda (PEGA_PEDRA), ergue por cima da cabeça e joga
    # (a pedra sai da mão em SOLTA_PEDRA)
    m = Mov(D, 1.2)
    m.chave(0, **rep)
    m.chave(PEGA_PEDRA - 0.02, **P((-45, 0, 12), 125, esq=(-50, 0, -8), corpo=(55, 0, 0), cab=(-30, 0, 0), pos=(0, -0.5, 0), d=-10, e=20))
    m.chave(PEGA_PEDRA + 0.08, **P((-45, 0, 12), 125, esq=(-46, 0, -4), corpo=(50, 0, 0), cab=(-28, 0, 0), pos=(0, -0.4, 0), d=-10, e=20))
    m.chave(0.58, **P((-10, 0, 15), 115, esq=(-172, 0, -6), corpo=(-14, 0, 0), cab=(-18, 0, 0), pos=(0, 0, 0.6)))
    m.chave(SOLTA_PEDRA - 0.07, **P((-10, 0, 15), 115, esq=(-195, 0, -4), corpo=(-18, -12, 0), cab=(-16, 8, 0), pos=(0, 0, 0.8)))
    m.chave(SOLTA_PEDRA, **P((-15, 0, 15), 115, esq=(-110, 0, -5), corpo=(6, -6, 0), cab=(-10, 4, 0), pos=(0, 0, -0.5), d=-8, e=8))
    m.chave(0.86, **P((-20, 0, 15), 120, esq=(-40, 0, -10), corpo=(18, -18, 0), cab=(-12, 12, 0), pos=(0, 0, -1), d=-14, e=12))
    m.chave(1.2, **rep)
    A['arremesso'] = m

    # fúria: bate no peito com o punho três vezes, ergue o martelo e urra
    m = Mov(D, 1.8)
    m.chave(0, **rep)
    for t in (0.22, 0.47, 0.72):
        m.chave(t - 0.1, **P((-20, 0, 15), 125, esq=(-45, 0, 12), corpo=(-6, 0, 0), cab=(-10, 0, 0)))
        m.chave(t, **P((-20, 0, 15), 125, esq=(-62, 0, 46), corpo=(-2, 0, 0), cab=(-8, 0, 0), pos=(0, 0, 0.3)))
    m.chave(1.0, **P((-160, 0, 30), 0, esq=(-150, 0, -30), corpo=(-12, 0, 0), cab=(-30, 0, 0), pos=(0, 0.3, 0.4)))
    tre = P((-160, 0, 30), 0, esq=(-150, 0, -30), corpo=(-12, 0, 0), cab=(-30, 0, 0), pos=(0, 0.3, 0.4))
    tre['head'] = (tremido(-30, 4, 2200), 0, 0)
    m.chave(1.4, **tre)
    m.chave(1.8, **rep)
    A['furia'] = m

    # tonto curto: tranco, cabeça balançando e o martelo pesando para baixo
    recuo = P((-30, 0, 30), 120, esq=(-30, 0, -30), corpo=(-12, 0, 0), cab=(-25, 0, 0), pos=(0, 0, 1.5))
    # (o martelo pesa para baixo e encosta no chão, sem entrar)
    bal = dict(mao(D, (0, 0, 12), P.ajusta((0, 0, 12), 115, pos=(0, 0, 0.8))), right_forearm=(0, 0, 0), left_arm=(5, 0, -8), body=(4, 0, 'math.sin(query.anim_time * 180) * 5'),
               head=('12 + math.sin(query.anim_time * 240) * 10', 'math.sin(query.anim_time * 160) * 16', 0),
               right_leg=(-4, 0, 'math.sin(query.anim_time * 180) * -5'), left_leg=(-4, 0, 'math.sin(query.anim_time * 180) * -5'),
               root_pos=(0, 0, 0.8))
    A['tonto_curto'] = tonto(Mov(D, 1.5), rep, 0.4, 1.1, 1.5, recuo, bal)
    return A


CHEFES = {'minotauro': minotauro, 'medusa': medusa, 'hidra': hidra, 'ciclope': ciclope}
# movimentos que vão no controlador de reação (somam com o que o chefão estiver fazendo)
REACAO = {'nasce4', 'nasce5', 'medo'}


def anims(mid):
    """Animações dos chefões dos covis: {nome completo: json} (todas tocadas pelo script)."""
    if mid not in CHEFES: return {}
    lista = ciclope_no_chao() if mid == 'ciclope' else CHEFES[mid]()
    return {'animation.olimpo.%s.%s' % (mid, nome): m.json() for nome, m in lista.items()}


def duracoes():
    """{tipo: {movimento: ticks}} para o script saber até quando cada movimento dura."""
    out = {}
    for mid, f in CHEFES.items():
        out['olimpo:' + mid] = {nome: (-1 if m.loop else round(m.dur * 20)) for nome, m in f().items()}
    return out
