# Junta modelos+texturas+animações num data.js para o visualizador.
import json, base64, sys, os
rp = sys.argv[1]; out = sys.argv[2]
NAMES = {'hoplita': 'Hoplita Amaldiçoado', 'centauro': 'Centauro', 'aracne': 'Aracne', 'automato': 'Autômato de Bronze',
         'sombra': 'Sombra do Submundo', 'harpia': 'Harpia', 'feiticeira': 'Feiticeira de Circe', 'tritao': 'Tritão',
         'filhote_hidra': 'Filhote de Hidra', 'minotauro': 'Minotauro', 'medusa': 'Medusa', 'hidra': 'Hidra', 'ciclope': 'Ciclope', 'pedra': 'Pedra do Ciclope',
         'furia': 'Fúria', 'alma_penada': 'Alma Penada', 'guerreiro_tartaro': 'Guerreiro do Tártaro', 'salamandra': 'Salamandra de Lava',
         'satiro': 'Sátiro do Submundo', 'satiro_bruto': 'Sátiro Bruto', 'satiro_morto': 'Sátiro Amaldiçoado',
         'javali': 'Javali de Erimanto', 'javali_morto': 'Javali Amaldiçoado',
         'cerbero': 'Cérbero', 'hades': 'Hades', 'cerberinho': 'Filhote de Cérbero', 'cerbero_amigo': 'Cérbero Guardião', 'cronos': 'Titã Cronos',
         'pegaso': 'Pégaso', 'grifo': 'Grifo', 'hipocampo': 'Hipocampo'}
SUBS = {'hoplita': 'no lugar do zumbi', 'centauro': 'no lugar do esqueleto', 'aracne': 'no lugar da aranha', 'automato': 'no lugar do creeper',
        'sombra': 'no lugar do enderman', 'harpia': 'no lugar do phantom', 'feiticeira': 'no lugar da bruxa', 'tritao': 'no lugar do afogado',
        'filhote_hidra': 'no lugar do slime', 'minotauro': 'chefão', 'medusa': 'chefão', 'hidra': 'chefão', 'ciclope': 'chefão',
        'furia': 'no lugar do blaze', 'alma_penada': 'no lugar do ghast', 'guerreiro_tartaro': 'no lugar do esqueleto wither',
        'salamandra': 'no lugar do cubo de magma', 'satiro': 'no lugar do piglin', 'satiro_bruto': 'no lugar do piglin bruto',
        'satiro_morto': 'no lugar do piglin zumbi', 'javali': 'no lugar do hoglin', 'javali_morto': 'no lugar do zoglin',
        'cerbero': 'chefão do Submundo', 'hades': 'chefão do Submundo', 'cerberinho': 'seu bichinho', 'cerbero_amigo': 'o filhote crescido', 'cronos': 'chefão final',
        'pegaso': 'montaria: voa rápido', 'grifo': 'montaria: voa e ataca', 'hipocampo': 'montaria: nada no mar'}
D = {}
for mid in NAMES:
    g = f'{rp}/models/entity/olimpo_{mid}.geo.json'
    if not os.path.exists(g): continue
    a = {k: v for k, v in json.load(open(f'{rp}/animations/olimpo_{mid}.animation.json'))['animations'].items() if not k.endswith('.senta')}
    D[mid] = {'geo': json.load(open(g)), 'tex': 'data:image/png;base64,' + base64.b64encode(open(f'{rp}/textures/entity/olimpo_{mid}.png', 'rb').read()).decode(),
              'anims': a, 'props': {'olimpo:cabecas': 5} if mid == 'hidra' else {}}
open(out, 'w').write('window.DATA=' + json.dumps(D) + ';window.NAMES=' + json.dumps(NAMES, ensure_ascii=False) + ';window.SUBS=' + json.dumps(SUBS, ensure_ascii=False) + ';')
print('ok', len(D))
