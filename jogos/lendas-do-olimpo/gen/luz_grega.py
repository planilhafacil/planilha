# "Luz grega" para os Visuais Vibrantes: sol dourado, céu azul do Mar Egeu, pôr do sol rosado.
# Parte dos valores padrão da Mojang (bedrock-samples) e muda só as cores. Usa os mesmos
# identificadores do jogo (minecraft:default_*) para valer nos biomas comuns
# (planície, floresta, oceano, rio, montanha...). Biomas com luz própria (deserto, selva,
# pântano, Nether, End) continuam como estão.
# Chaves de tempo: 0.0 = meio-dia, 0.25 = pôr do sol, 0.5 = meia-noite, 0.75 = nascer do sol.
import json, os

ATMOSFERA = {
    'format_version': '1.21.40',
    'minecraft:atmosphere_settings': {
        'description': {'identifier': 'minecraft:default_atmospherics'},
        'horizon_blend_stops': {
            'min': {'0.000000': 0.0, '1.000000': 0.0},
            'start': {'0.000000': 0.8, '0.250000': 0.5, '0.300912': 0.25, '0.750000': 0.25, '0.827004': 0.5, '1.000000': 0.8},
            'mie_start': {'0.000000': 0.5, '0.100000': 0.5, '0.200000': 1.0, '0.800000': 1.0, '0.900000': 0.5, '1.000000': 0.5},
            'max': {'0.000000': 0.25, '1.000000': 0.25}},
        'rayleigh_strength': {'0.000000': 10.0, '0.138743': 10.0, '0.250000': 5.0, '0.330402': 5.0, '0.640704': 5.0,
                              '0.717412': 5.0, '0.929310': 10.0, '1.000000': 10.0},
        # brilho dourado em volta do sol um pouco mais forte no pôr e no nascer do sol
        'sun_mie_strength': {'0.000000': 0.05, '0.200000': 0.05, '0.250000': 0.9, '0.400000': 0.0,
                             '0.600000': 0.0, '0.750000': 0.9, '0.800000': 0.05, '1.000000': 0.05},
        'moon_mie_strength': {'0.0': 0.0, '1.0': 0.0},
        'sun_glare_shape': {'0.000000': 0.0, '0.200000': 0.0, '0.250000': 0.08, '0.400000': 0.0,
                            '0.600000': 0.0, '0.750000': 0.06, '0.800000': 0.0, '1.000000': 0.0},
        # céu de dia: azul do Mar Egeu (o padrão é um azul acinzentado [103,130,170])
        'sky_zenith_color': {'0.000000': [64, 120, 200], '0.199685': [72, 122, 196], '0.352560': [30, 34, 58],
                             '0.644880': [30, 34, 58], '0.800315': [72, 122, 196]},
        'sky_horizon_color': {
            '0.000000': [178, 208, 236],  # meio-dia: horizonte azul claro e limpo
            '0.167053': [184, 206, 228],
            '0.217114': [255, 190, 132],  # pôr do sol dourado
            '0.239274': [255, 168, 120],
            '0.276382': [150, 100, 118],
            '0.361464': [120, 128, 210],
            '0.401799': [64, 92, 150],    # noite
            '0.616996': [64, 92, 150],
            '0.654508': [128, 132, 224],
            '0.706861': [232, 180, 214],  # aurora rosada
            '0.748744': [255, 206, 150],
            '0.786432': [236, 216, 184],
            '0.830049': [184, 206, 228]}}}

LUZ = {
    'format_version': '1.21.80',
    'minecraft:lighting_settings': {
        'description': {'identifier': 'minecraft:default_lighting'},
        'directional_lights': {
            'orbital': {
                'sun': {
                    'illuminance': {'0.000000': 100.0, '0.050000': 100.0, '0.282000': 1.0, '0.291500': 0.01, '0.292000': 0.0,
                                    '0.709000': 0.0, '0.719000': 1.0, '0.950000': 100.0, '1.000000': 100.0},
                    # sol dourado (o padrão é branco-rosado ao meio-dia)
                    'color': {'0.000000': [255, 234, 198], '0.100000': [255, 222, 172], '0.140811': [255, 196, 118],
                              '0.216944': [255, 162, 84], '0.242908': [255, 134, 40], '0.269504': [255, 127, 20],
                              '0.314561': [255, 154, 154], '0.506998': [255, 105, 0], '0.717949': [255, 140, 120],
                              '0.801062': [255, 190, 110], '0.900000': [255, 222, 172], '1.000000': [255, 234, 198]}},
                'moon': {
                    'illuminance': {'0.000000': 0.0, '0.200000': 0.0, '0.225000': 0.4, '0.735000': 0.4, '0.750000': 0.0, '1.000000': 0.0},
                    'color': {'0.000000': [163, 182, 255], '1.000000': [163, 182, 255]}},
                'orbital_offset_degrees': 0.0},
            'flash': {'illuminance': 10.0, 'color': [228, 93, 255]}},
        'emissive': {'desaturation': 0.0},
        'ambient': {'color': '#FFF4E4', 'illuminance': 0.02},
        'sky': {'intensity': 1.0}}}

CORES = {
    'format_version': '1.21.90',
    'minecraft:color_grading_settings': {
        'description': {'identifier': 'minecraft:default_color_grading'},
        'color_grading': {
            'midtones': {'contrast': [1.17, 1.17, 1.17], 'gain': [1.0, 1.0, 1.0], 'gamma': [2.2, 2.2, 2.2],
                         'offset': [0.0, 0.0, 0.0], 'saturation': [1.12, 1.12, 1.12]},  # cores um pouco mais vivas
            'temperature': {'enabled': True, 'temperature': 6100, 'type': 'color_temperature'}},  # levemente mais quente
        'tone_mapping': {'operator': 'generic'}}}

def build(rp):
    for pasta, nome, obj in (('atmospherics', 'atmospherics.json', ATMOSFERA), ('lighting', 'global.json', LUZ),
                             ('color_grading', 'color_grading.json', CORES)):
        os.makedirs(os.path.join(rp, pasta), exist_ok=True)
        with open(os.path.join(rp, pasta, nome), 'w', encoding='utf-8') as f:
            json.dump(obj, f, indent=2, ensure_ascii=False)
