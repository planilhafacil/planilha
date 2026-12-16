# Lê os JSON do Minecraft que têm comentários e vírgulas sobrando.
import json, re
def carrega(caminho):
    s = open(caminho, encoding='utf-8').read()
    s = re.sub(r'(?m)^\s*//.*$', '', s)
    s = re.sub(r'(?<!:)//[^\n"]*$', '', s, flags=re.M)
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r',(\s*[}\]])', r'\1', s)
    return json.loads(s)
