# Titã Cronos (Parte 2, Etapa 5): o chefão final, a Oferenda do Titã e os prêmios (Foice de Cronos e Ampulheta do Tempo).
from build_bp import base, walker, hostile, boss, entity, loot_for, itm, weapon, shapeless, pool, item, write

def entidades():
    # gigante de uns 5,4 blocos: lento, mas cada golpe da foice dói muito (os poderes ficam no script)
    c = boss(nome='Titã Cronos', c=hostile(walker(base(600, 0.24, 2.4, 5.4, ['cronos', 'olimpo_chefe', 'monster'], '400')), 16, 3, 1.1))
    c['minecraft:variable_max_auto_step'] = {'base_value': 1.0625, 'jump_prevented_value': 1.0625}  # sobe degraus sem pular
    c['minecraft:behavior.melee_attack']['reach_multiplier'] = 1.6
    return {'cronos': entity('cronos', loot_for('cronos', c))}

def loots():
    # os dois prêmios sempre caem (100%), mais ouro e diamantes
    return {'cronos': {'pools': [pool([item('olimpo:foice_cronos')]), pool([item('olimpo:ampulheta_tempo')]),
                                 pool([item('minecraft:gold_ingot', 8, 16)]), pool([item('minecraft:diamond', 2, 4)])]}}

def itens():
    I = {}
    # ingredientes novos da oferenda (o Cérbero e o Hades também deixam cair, além dos prêmios deles)
    I['dente_cerbero'] = itm('dente_cerbero', '§cDente do Cérbero', stack=16)
    I['chama_hades'] = itm('chama_hades', '§bChama de Hades', stack=16, extra={'minecraft:glint': True})
    I['oferenda_tita'] = itm('oferenda_tita', '§dOferenda do Titã', stack=16, extra={'minecraft:glint': True, 'minecraft:rarity': 'epic'})
    # Foice de Cronos: arma lendária; golpes deixam lento e, agachado, para o tempo dos monstros em volta
    I['foice_cronos'] = weapon('foice_cronos', '§6Foice de Cronos', 13, 2000, 'olimpo:adamante', 'sword', 'olimpo:foice', 'epic')
    I['foice_cronos']['minecraft:item']['components']['minecraft:cooldown'] = {'category': 'olimpo_tempo', 'duration': 20}
    I['foice_cronos']['minecraft:item']['components']['minecraft:glint'] = True
    # Ampulheta do Tempo: usar troca o dia pela noite (e a noite pelo dia); recarga de 5 minutos
    I['ampulheta_tempo'] = itm('ampulheta_tempo', '§6Ampulheta do Tempo', 'equipment', 1, {
        'minecraft:cooldown': {'category': 'olimpo_ampulheta', 'duration': 300},
        'minecraft:glint': True, 'minecraft:rarity': 'epic', 'olimpo:ampulheta': {}})
    return I

def receitas():
    # 1 item de cada chefão
    return {'oferenda_tita': shapeless('oferenda_tita', ['olimpo:chifre_minotauro', 'olimpo:cabeca_medusa', 'olimpo:escama_hidra',
                                                        'olimpo:olho_ciclope', 'olimpo:dente_cerbero', 'olimpo:chama_hades'], 'olimpo:oferenda_tita')}

def build(bp):
    for k, v in entidades().items(): write(f'{bp}/entities/olimpo_{k}.json', v)
    for k, v in loots().items(): write(f'{bp}/loot_tables/entities/olimpo/{k}.json', v)
    for k, v in itens().items(): write(f'{bp}/items/{k}.json', v)
    for k, v in receitas().items(): write(f'{bp}/recipes/{k}.json', v)
