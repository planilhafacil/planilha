# Armas dos 5 deuses do sorteio (Ares, Atena, Hermes, Ártemis, Apolo): os itens e as armas que voam.
# Ganha-se no Altar do Olimpo: armadura completa do seu deus + a sua relíquia + 5 Adamantes.
# Os poderes ficam em scripts/armas_deuses.js (o golpe normal funciona para todos; o "usar" só para os filhos do deus).
from build_bp import weapon, write
from build_bp_mar import efeito, VOO

# item: (nome, dano, encantamentos, recarga em segundos = a do script)
ARMAS = {
    'espada_ares': ('§cEspada de Ares', 11, 'sword', 8),
    'lanca_atena': ('§7Lança de Atena', 10, 'sword', 1.5),
    'caduceu_hermes': ('§aCaduceu de Hermes', 7, 'sword', 12),
    'arco_artemis': ('§dArco de Prata de Ártemis', 3, 'bow', 1),
    'lira_apolo': ('§6Lira de Apolo', 4, 'sword', 6),
}
# a categoria da recarga (o desenho da arma na mão lê esta recarga: a corda do arco estica, a lança some da mão)
CATEGORIA = {'espada_ares': 'olimpo_espada_ares', 'lanca_atena': 'olimpo_lanca_atena', 'caduceu_hermes': 'olimpo_caduceu_hermes',
             'arco_artemis': 'olimpo_arco_prata', 'lira_apolo': 'olimpo_lira_apolo'}


def itens():
    I = {}
    for k, (nome, dano, slot, cd) in ARMAS.items():
        it = weapon(k, nome, dano, 2400, 'olimpo:adamante', slot, 'olimpo:arma_deus', 'epic')
        c = it['minecraft:item']['components']
        c['minecraft:cooldown'] = {'category': CATEGORIA[k], 'duration': cd}
        c['minecraft:glint'] = True
        I[k] = it
    return I


def entidades():
    # a lança e a flecha voando (o script move, vira e apaga; o timer garante que somem se o mundo fechar no meio)
    return {'lanca_voadora': efeito('lanca_voadora', 10, props=VOO), 'flecha_prata': efeito('flecha_prata', 8, props=VOO)}


def build(bp):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
