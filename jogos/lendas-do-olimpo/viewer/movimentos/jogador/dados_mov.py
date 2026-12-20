# Animações novas do jogador para o simulador (as mesmas que vão para o pacote).
import sys, json, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'gen'))
import importlib, anims_jogador as A
d = A.animacoes()['animations']
open(sys.argv[1], 'w').write('window.MOV=' + json.dumps(d) + ';window.COMBO=' + json.dumps(A.COMBO) + ';window.FP_DE=' + json.dumps(A.FP_DE) + ';')
print('mov', len(d))
