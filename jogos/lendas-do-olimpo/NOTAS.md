# Lendas do Olimpo — onde parei (pausa em 15/12, 22h10 de Brasília)

Add-on de Minecraft Bedrock (celular Android, versão 1.26.71) com mitologia grega.

## Já pronto e entregue
- Versão 1.0.1 (`pacotes/LendasDoOlimpo-1.0.1.mcaddon`): está com o usuário.

## Feito, ainda não entregue (vai junto com o templo)
- Versão 1.0.2 (`pacotes/LendasDoOlimpo-1.0.2.mcaddon`), que traz:
  - falas dos chefões na tela, sem voz;
  - sons novos para os gregos;
  - cabeças da Hidra escondidas direito;
  - nome dos chefões na barra de vida.

## Em andamento: Monte do Olimpo (tarefa atual)
**Código**
- `scripts/templo.js` calcula a planta, sem depender do Minecraft:
  - montanha com picos e neve;
  - escadaria com braseiros;
  - pátio que serve de arena;
  - altar na frente do templo;
  - templo com 8 colunas na frente;
  - Zeus num trono de ouro;
  - nuvens.
- `scripts/main.js`, seção "Monte do Olimpo", faz a construção no jogo:
  - escolhe o lugar a uns 70 blocos do jogador, com a frente virada para ele;
  - carrega a área usando `world.tickingAreaManager`;
  - mede o chão e salva nas propriedades `olimpo:chao0..N`, para retomar se o jogo fechar;
  - constrói com `system.runJob`, pedaço por pedaço.
- Propriedades do mundo:
  - `olimpo:monte` guarda o estado (construindo ou pronto);
  - `olimpo:altar` guarda a posição do altar;
  - `olimpo:arena` guarda onde o chefão aparece.
- Bloco novo `olimpo:nuvem` (`gen/build_bp.py` e `gen/icons.py`): dá para atravessar e é meio transparente.
- `gen/build_addon.py` agora copia todos os arquivos `.js` da pasta `scripts/`.

**Prévia 3D**
- `node gen/preview_monte.mjs 0 viewer/monte_data.js` gera os dados.
- `node gen/shot.js "file://.../viewer/monte.html?vista=frente" saida.png 1280 800` tira a foto.
- Vistas disponíveis: frente, aereo, patio, templo, escada, dentro, lado.
- As imagens atuais estão em `previa/`.

**Testes**
- Ficam em `teste/`. Para rodar:
  1. copie `mock/index.js` para `node_modules/@minecraft/server/index.js`;
  2. copie `main.js` e `templo.js` para a mesma pasta dos testes.
- `test_monte.mjs novo` e depois `test_monte.mjs retomar` devem dar blocos iguais. Já passou.
- `test.mjs`: passou. O chefão já nasce na arena.

**Antes de mostrar ao usuário**
1. No `test.mjs`, as partes "minotauro:" e "minotauro parede:" saíram vazias. Provável causa: o teste põe o jogador em y=65 e agora o chefão nasce em y=87 no platô. Ajustar o teste e confirmar que não é bug.
2. Rodar `test_falas.mjs` de novo: a fala "petrificar" da Medusa agora usa `forcar`.
3. Rodar `tsc` (`tscheck/tsconfig.json`) e `mct validate`. Conferir:
   - o campo `ambient_occlusion` do bloco nuvem;
   - se o `import` de `./templo.js` funciona.
4. No final da construção, mostrar 100% no progresso. Hoje termina em uns 83%, porque o total conta pedaços demais.
5. Mandar as imagens da prévia e PERGUNTAR (o usuário quer sempre ser consultado):
   - se aprova o templo;
   - em mundos antigos que já têm a ruína: o monte aparece também, ou dar um item "Semente do Olimpo" para o jogador escolher o lugar? Cuidado: o monte pode cobrir construções. Hoje o código só constrói em mundo novo.

## Depois do templo (o usuário já escolheu)
- **Texturas** mais detalhadas e sombreadas nos mobs. Mandar a galeria para aprovação.
- **Luz grega:** sol dourado, céu azul e neblina leve, usando Visuais Vibrantes no pacote de recursos (atmospherics, lighting, color grading).
  - Antes, pesquisar o formato atual.
  - Só funciona em celulares com Visuais Vibrantes.
- **Espadas:** Fogo, Gelo, Raio e Veneno.
  - São feitas na bancada.
  - Alguns hoplitas nascem com uma delas, batem com o poder dela e têm chance pequena de soltá-la.
- **Armaduras em níveis:** Bronze → Ouro Celestial → Adamante.
  - Usam materiais dos chefões.
  - O conjunto completo dá um bônus.
  - O usuário também gostou da ideia de "uma armadura para cada deus": perguntar depois.
- **Anéis na mão esquerda:**
  - Anel do Mar: respirar debaixo d'água.
  - Anel da Chama: não queimar no fogo nem na lava.
  - Anel da Coruja: enxergar no escuro.
  - Anel do Vento: pular alto e cair devagar.
  - Não dá para usar anel e escudo juntos.
- **Empacotar** tudo numa versão nova (1.0.3), com:
  - os mesmos UUIDs de `gen/uuids.json`;
  - VERSION aumentada em `gen/build_addon.py`.

## Para reconstruir do zero (se a máquina for reiniciada)
- O build precisa da pasta `../vanilla` (fora do repositório), com o conteúdo abaixo baixado do Mojang bedrock-samples:
  - spawn rules dos mobs vanilla;
  - `sound_definitions.json`.
- Ferramentas:
  - `npm i @minecraft/server@2.11.0 @minecraft/vanilla-data @minecraft/creator-tools` (o mct).
  - Playwright e Chromium já vêm instalados.
- O keystore dos apps Android NÃO está no repositório, de propósito.

## Atualização (16/12, tarde): versão 1.0.3 pronta e entregue
Tudo foi aprovado pelo usuário antes de fazer. Está em `pacotes/LendasDoOlimpo-1.0.3.mcaddon`.
- **Monte do Olimpo** (`scripts/templo.js` + Monte em `main.js`). Mundo antigo: Semente do Olimpo.
- **Texturas HD** (`gen/geo.py`, ESCALA=2) e músculos na pele: estilos `pele` e `tronco`.
- **Luz grega** (`gen/luz_grega.py`):
  - sobrescreve `minecraft:default_atmospherics`, `minecraft:default_lighting` e `minecraft:default_color_grading`;
  - o manifest do RP tem `capabilities: ["pbr"]`;
  - vale só nos biomas comuns (deserto, selva, pântano, Nether e End têm luz própria).
- **Poderes dos mobs** (`scripts/mobs.js`), força média com aviso:
  - Centauro: leque de flechas e coice.
  - Aracne: teia.
  - Autômato: brasa e estilhaços.
  - Sombra: escuridão.
  - Harpia: rasante e roubo de comida.
  - Feiticeira: porco de Circe.
  - Tritão: tridente e puxão.
  - Filhote de Hidra: veneno e divide em 2.
  - Hoplita: escudo, que o machado quebra.
- **Equipamentos** (`scripts/equipamentos.js`):
  - Espadas de Fogo, Gelo, Raio e Veneno: Espada de Bronze + material.
  - 10% dos Hoplitas nascem armados, com aura, e têm 8% de chance de soltar a espada.
  - Anéis Mar, Chama, Coruja e Vento: 4 ouro + ingrediente de poção.
  - Ouro Celestial: chifre, 8 lingotes. Bônus: velocidade e imunidade a escuridão/fraqueza.
  - Adamante: olho do ciclope, 4 lingotes, e cada peça de ouro + lingote vira Adamante. Bônus: Resistência I.
- **Correção:** o raio da invocação não queima mais o chefão.
  - O fogo do chão é apagado.
  - O chefão fica 5 s sem dano de fogo ou raio.
- **Testes:** `teste/test_mobs.mjs` (31 ok) e `teste/test_equip.mjs` (30 ok), além dos antigos. O mct não deu nenhum erro.

## Próximos passos (ordem escolhida pelo usuário)
1. Esperar o usuário testar a 1.0.3 no celular e corrigir o que ele achar.
2. **Parte 2:** Templo do Submundo no Nether, Cérbero, Hades e o Titã Cronos.
   - Junto: **Asas de Pégaso**, que são a elytra com visual de asas brancas de penas; tocar PULAR enquanto plana bate as asas e sobe.
   - Perguntar os detalhes antes de começar.
3. **Mini mapa de quadradinhos** no canto superior direito.
   - Ideia: glifos próprios coloridos, mandados por title com prefixo e mostrados por `ui/hud_screen.json` (modifications).
   - O script amostra o terreno em volta, a cada ~1 s.
4. Ainda perguntar sobre "armadura de cada deus".
- (Resolvido em 16/12: o usuário arrumou o acesso e o push para o GitHub funciona.)

## Versão 1.0.4 (entregue em 16/12)
Arquivo: `pacotes/LendasDoOlimpo-1.0.4.mcaddon`. Poderes em `scripts/armas.js`; o teste `teste/test_armas.mjs` passa (18 ok).
- Machado do Minotauro, ao usar: **Onda de Terra**.
  - Vai 8 blocos para a frente e os blocos sobem e voltam (só visual).
  - Dá 8 de dano e joga os monstros para a frente e para cima.
  - Recarga de 12 s.
- Martelo do Ciclope, ao usar: **Terremoto**.
  - Atinge num raio de 6: 6 de dano, lentidão e empurrão, e a tela treme.
  - Recarga de 15 s.
- Arco da Hidra: **nuvem de veneno** onde a flecha cai, por uns 5 s. Só envenena monstros.
- Égide: **Reflexo de Atena**. 30% do dano que o jogador toma volta para o atacante (causa thorns).
- Na primeira vez que o jogador segura o machado ou o martelo, aparece uma mensagem explicando o poder.
- Correções do teste da 1.0.3 (fotos do usuário):
  - Armas "voando": lança, cajado, arco, tridente e machado ficavam na frente da mão. Agora o braço inclina e um osso na mão
    (`segurar()` em `gen/models.py`) desfaz a inclinação, então a arma fica em pé passando pela mão. Escudo do Hoplita preso no braço.
  - Machado do Minotauro parecia "de lado": as lâminas agora abrem para frente e para trás.
  - Hidra: o usuário batia com a Espada de Fogo, e o fogo impede cabeças novas (é a fraqueza dela). Agora aparece um aviso
    na tela; sem fogo a chance subiu de 40% para 70% por golpe, uma cabeça a cada 3 s (antes 5 s).
  - O usuário não respondeu o que era "sem física"; assumimos que eram as armas flutuando.

## Parte 2 — em andamento (vai sair junta na versão 2.0.0)
O usuário pediu para não gerar versão de teste no meio: "testo tudo junto".

### Etapa 1: física em todos os monstros (`gen/fisica.py`, `scripts/fisica.js`)
- Molas em Molang (`pre_animation`):
  - o corpo inclina ao correr e de lado ao virar;
  - partes penduradas balançam (crista, cabelo, manto, cauda, tanga...);
  - o monstro recua ao levar golpe e tomba quando é jogado longe.
- Golpe: animação de ataque própria de cada monstro, tocada pelo script (`golpe()`), com 8 ticks de espera.
- Empurrão forte:

  | Alvo | Corpo a corpo | Flecha |
  |---|---|---|
  | Monstro comum | 0,6 para o lado / 0,3 para cima | metade |
  | Chefão | 0,12 / 0,04 | metade |

- Morte com física: o corpo some e vira pedaços (entidade `olimpo:pedaco`) que voam, quicam e somem em ~3 s.
  - Máximo de 70 pedaços no mundo.
  - Os dados dos pedaços ficam em `scripts/pedacos_dados.js`, gerado pelo `build_rp_entities.py`.
- Teste: `teste/test_fisica.mjs` (22 ok).

### Etapa 2: sons próprios de todos os monstros (`gen/sintese.py`, `gen/sons.py`)
- Tudo é feito do zero por código: voz com vogais (formantes), metal, cascos, chiado, bolhas, sinos, baques e eco.
  - Nenhum som do Minecraft ou de outros add-ons.
- `python3 gen/sons.py sons` gera os `.ogg` em `sons/<monstro>/` e o `sons/manifesto.json`.
  - Dá para gerar só alguns: `python3 gen/sons.py sons hidra medusa`.
- O `build_addon.py`:
  - copia os sons para `RP/sounds/olimpo/`;
  - escreve `sounds/sound_definitions.json` (`mob.olimpo.<monstro>.<evento>`);
  - escreve o `sounds.json` (ambient, hurt, death, step, fuse, teleport);
  - escreve `scripts/sons_dados.js`, a lista dos sons que existem.
- Sons especiais, tocados por `somMob(monstro, evento)` em `scripts/fisica.js`:
  - ataque (todos), grito, escudo, asas, feitiço, concha, divide, tonto;
  - petrificar, cuspe, cabeça, fogo, arremesso.
- Os scripts não usam mais vozes do Minecraft nos monstros. Ficaram só os sons das graças do jogador.
- Ouvir tudo: `previa/Sons-dos-monstros.mp3` (1:47 min, na ordem dos monstros da lista acima).

### Etapa 3: monstros do Nether (EM ANDAMENTO — pausado a pedido do usuário, volta às 13h)
Pronto até agora:
- Modelos em `gen/models_nether.py` (prévia em `previa/Nether-rascunho.png`):
  - Fúria (blaze), Alma Penada (ghast, refeita como fantasma de capuz), Guerreiro do Tártaro (esqueleto wither);
  - Salamandra de Lava (cubo de magma), Sátiro / Sátiro Bruto / Sátiro Amaldiçoado (piglin / piglin bruto / piglin zumbi);
  - Javali de Erimanto / Javali Amaldiçoado (hoglin / zoglin).
- Física (`CFG` em `gen/fisica.py`), golpes novos 'chifrada' e 'cuspe', animações 'fantasma' e 'asas' em `gen/anims.py`.
- `gen/vjson.py` lê os JSON do Minecraft (com comentários).
Falta:
- Comportamento (BP): copiar os arquivos originais do Mojang/bedrock-samples (behavior_pack/entities/<nome>.json):
  - trocar o identifier para `olimpo:...` e pôr `runtime_identifier` com o original;
  - trocar os ids "minecraft:piglin/zombie_pigman/hoglin/zoglin" pelos nossos;
  - manter as loot tables originais (os drops ficam iguais).
  - Salamandra: entidade própria que anda. Tem 3 tamanhos (grande/média/pequena pelo `minecraft:variant` 4/2/1 do cubo de magma).
    Ao morrer se divide pelo script e põe fogo no jogador quando bate.
- Sons em `gen/sons.py`:
  - eventos extras no `sounds.json`: shoot/warn (fogo/grito), admire/celebrate (flauta), angry/jealous (grito), retreat (hurt).
  - Variantes "bruto" e "amaldiçoado" com o som mais grave.
- Script:
  - TROCA para os 9 monstros, mantendo filhote/adulto (spawn_adult/spawn_baby) e o tamanho da salamandra;
  - `golpe()` quando atiram bola de fogo (pelo dono do projétil), sem som duplicado.
- Nomes em `build_addon.py` (NAMES), validar, testar, commit e mostrar a prévia ao usuário.

### Próximas etapas
3. Monstros do Nether:
   - Blaze → Fúria; Ghast → Alma Penada; Esqueleto Wither → Guerreiro do Tártaro;
   - Cubo de Magma → Salamandra de Lava; Piglins → Sátiros (mantêm a troca por ouro); Hoglin → Javali de Erimanto.
4. Templo do Submundo no Nether: altar pago com barras de ouro, Cérbero e Hades (cada um dropa seu item 100%).
5. Titã Cronos: oferenda feita com os itens dos chefões.
6. Asas de Pégaso e as montarias Pégaso, Grifo e Hipocampo.
7. Texturas gregas para uns 50 blocos principais.
