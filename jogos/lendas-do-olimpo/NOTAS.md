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

### Etapa 3: monstros do Nether (aprovada)
| Original | Grego | Como é |
|---|---|---|
| Blaze | Fúria | voa, cabelo de cobras, chicote de fogo e tocha, asas de morcego |
| Ghast | Alma Penada | fantasma gigante de capuz, a boca abre quando vai atirar |
| Esqueleto Wither | Guerreiro do Tártaro | esqueleto preto com elmo, espada com brilho vermelho e escudo |
| Cubo de Magma | Salamandra de Lava | lagarto preto com manchas de lava, 3 tamanhos, se divide e põe fogo |
| Piglin | Sátiro do Submundo | bode com chifres de carneiro, troca ouro e toca flauta |
| Piglin Bruto | Sátiro Bruto | armadura de bronze e machado duplo |
| Piglin Zumbi | Sátiro Amaldiçoado | pele verde-cinza, costelas, chifre quebrado |
| Hoglin | Javali de Erimanto | javali grande com presas e crina |
| Zoglin | Javali Amaldiçoado | podre, com ossos à mostra |

- Comportamento (`gen/build_bp_nether.py`):
  - cópia dos arquivos do Mojang/bedrock-samples, baixados para `../vanilla_nether`;
  - `runtime_identifier` do original e os mesmos drops;
  - transformações e filhotes apontam para os gregos.
- Salamandra:
  - entidade própria com os grupos `olimpo:grande/media/pequena`, iguais ao `minecraft:variant` 4/2/1 do cubo de magma;
  - divide-se em `mobs.js` e põe fogo no jogador por 3 s.
- Troca em `main.js` (TROCA):
  - mantém filhote e adulto (`IDADE`) e o tamanho da salamandra;
  - limite maior para bandos (`LIMITE`).
- Sons (`gen/sons.py`):
  - eventos do jogo: shoot e warn (fogo/grito), admire e celebrate (flauta), angry e mad (grito);
  - as variantes "bruto" e "amaldiçoado" usam os sons do original, mais graves.
- Bola de fogo: `golpe(dono, false)` toca só a animação, sem repetir o som.
- O validador avisa "runtime_identifier override" (normal para add-on pessoal), sem erros.
- Teste: `teste/test_nether.mjs` (25 ok).
- Prévias: `previa/Monstros-do-Nether.png` e `previa/Sons-do-Nether.mp3`.

### Etapa 4: Templo do Submundo, Cérbero e Hades (aprovada)
- Templo (`scripts/submundo.js`):
  - nasce sozinho perto do jogador na primeira vez que ele entra no Nether, a uns 22–26 blocos;
  - aparece uma mensagem com as coordenadas;
  - tenta até 12 vezes (a cada 5 s) se os pedaços do mundo ainda não carregaram;
  - a posição fica salva em `olimpo:templo_submundo`.
- Como é o templo:
  - piso de tijolos de pedra-negra, com tijolos dourados e rachados aqui e ali;
  - 12 colunas de basalto, ameias, lanternas de alma e 4 braseiros azuis;
  - trono de Hades de obsidiana chorona;
  - o Altar do Submundo no meio (bloco `olimpo:altar_submundo`).
- Altar: abre um menu (`@minecraft/server-ui` 2.3.0) com 2 botões:

  | Chefão | Preço |
  |---|---|
  | Cérbero | 16 barras de ouro |
  | Hades | 32 barras de ouro |

  - No criativo é de graça.
- Cérbero (300 de vida, imune a fogo), poderes em `scripts/main.js`:
  - mordida tripla (3 mordidas seguidas);
  - sopro de fogo em cone;
  - na fúria, uiva: fica mais forte e rápido e deixa o jogador lento.
- Hades (420 de vida, imune a fogo):
  - lança de almas (dano mágico e lentidão);
  - pulso de sombras de perto (empurra e escurece a tela);
  - chama até 4 guerreiros do Tártaro (6 na fúria), que somem quando ele morre;
  - some e reaparece atrás ou do lado do jogador.
- Drops (100%):

  | Chefão | Itens |
  |---|---|
  | Cérbero | Coleira do Cérbero (mão secundária: sem fogo e nada rápido na lava) e Filhote de Cérbero |
  | Hades | Elmo de Hades (agachado = invisível, os monstros param de seguir) e Coroa do Submundo (visão noturna; mortos-vivos não machucam) |

- Elmo e Coroa:
  - a invisibilidade do Bedrock não basta com armadura;
  - por isso `ajustar_mira` (em `gen/build_bp_submundo.py`) muda a mira de 25 monstros: eles ignoram quem tem a tag `olimpo_sombra`;
  - os mortos-vivos também ignoram a tag `olimpo_coroa`.
- Filhote de Cérbero (cópia do lobo do Mojang, já domado ao usar o item):
  - o usuário pediu: "O filhote do Cerberus cresce dando comida, e faz esse Cerberus bem grande, não um cachorrinho";
  - come qualquer carne (até carne podre);
  - a cada 2 refeições fica maior (5 tamanhos);
  - com 10 refeições vira o Cérbero Guardião, do tamanho do chefão, com coleira vermelha, que continua sendo do jogador e o defende;
  - a mordida põe fogo nos inimigos.
- Arquivos novos:
  - `gen/models_submundo.py`, `gen/build_bp_submundo.py`, `gen/arte_submundo.py`;
  - `scripts/submundo.js`.
- Teste: `teste/test_submundo.mjs` (58 ok). O mock do `server-ui` fica em `teste/mock/server-ui/`.
- Ver o templo: `teste/preview_submundo.mjs` gera os dados para `viewer/templo_sub.html`.
- Prévias: `previa/Submundo.png` e `previa/Sons-do-Submundo.mp3`.

### Etapa 5: Titã Cronos (aprovada)
O usuário escolheu (todas as recomendadas):
- oferenda com 1 item de cada chefão;
- chamar no Altar do Monte do Olimpo;
- titã gigante do tempo;
- drops: Foice de Cronos e Ampulheta do Tempo.

Detalhes:
- Oferenda do Titã (mesa de trabalho, sem forma), com 1 item de cada chefão:
  - Chifre do Minotauro, Cabeça da Medusa, Escama da Hidra, Olho do Ciclope;
  - Dente do Cérbero e Chama de Hades: drops novos, 100%, que vêm além dos prêmios deles.
- Só desperta no Altar do Monte do Olimpo e aparece no meio do pátio.
  - Em outro altar, avisa onde fica o do Monte e não gasta a oferenda.
- Cronos: 600 de vida, uns 5,4 blocos de altura (3 vezes o jogador), golpe de 16.
  - Visual (versão 2, pela imagem que o usuário mandou, só como inspiração, sem copiar o desenho):
    - cabelo e barba loiros e compridos, com o cabelo caindo por cima da capa;
    - corpo musculoso, com braceletes de metal com pedras roxas e uma ombreira grande;
    - capa e saia escuras, pés descalços;
    - foice com a lâmina comprida e uma pedra roxa na cabeça;
    - ampulheta presa numa corrente no braço, que balança;
    - continuam a coroa de raios e o anel de relógio dourado girando nas costas.
- Cérbero Guardião 1,5 vez maior que o Cérbero chefão (o usuário pediu "bem grande, não um cachorrinho"):
  - `minecraft:scale` 1,5 com a caixa 1,8 x 2,2, que fica 2,7 x 3,3 no jogo;
  - as mordidas dos lados alcançam 3,5 blocos.
- Correção: o `minecraft:scale` também aumenta a caixa de colisão.
  - Antes, os tamanhos do filhote mudavam a caixa E o scale, e a caixa crescia duas vezes.
  - Agora os grupos `olimpo:tam_N` só mudam o scale.
  - Prova: no Mojang, o piglin bebê tem scale 0,5 com a caixa 0,98 x 1,96.
- Imagem do filhote crescendo, na mesma escala: `previa/Filhote-crescendo.png`.
  - Na imagem antiga cada bicho era aumentado para caber no quadro, e o Guardião parecia um cachorrinho.
- Poderes (`scripts/main.js`):

  | Poder | Como funciona |
  |---|---|
  | Parar o tempo | avisa com tique-taque; quem estiver a até 20 blocos fica parado 2 s (2,5 s na fúria), usando o mesmo travamento da Medusa |
  | Giro da foice | de perto: 10 de dano e empurrão em volta, e ele gira o corpo |
  | Areia do tempo | de longe: marcas douradas em volta do jogador; depois de ~1,5 s caem e dão 7 de dano e lentidão |
  | Volta no tempo | uma vez, com 30% de vida: volta para onde estava uns 8 s antes e recupera a vida (60–75%) |

- Prêmios (`scripts/armas.js`):
  - Foice de Cronos: 13 de dano, conserta com Adamante, e cada golpe deixa o inimigo bem lento;
    - agachado e golpeando, congela os monstros em volta por 3 s (os chefões só ficam lentos);
    - recarga de 20 s.
  - Ampulheta do Tempo: usar troca o dia pela noite (ou a noite pelo dia); recarga de 5 minutos.
- Arquivos novos:
  - `gen/models_cronos.py`, `gen/build_bp_cronos.py`, `gen/arte_cronos.py`.
- Sons novos: tique-taque, sino do tempo, volta no tempo (som tocado ao contrário), giro e areia.
- Animações novas em `gen/anims.py`:
  - `gira`: partes que giram sem parar;
  - `ritmo`: passos mais lentos para gigantes.
  - O golpe novo `foice` fica em `gen/fisica.py`.
- Teste: `teste/test_cronos.mjs` (43 ok).
- Prévias: `previa/Cronos.png` e `previa/Sons-do-Cronos.mp3`.

### Etapa 6: Asas de Pégaso e montarias (desenhos aprovados; falta o usuário testar no jogo)
O usuário escolheu (todas as recomendadas):
- as montarias nascem no mundo e você doma como cavalo, com sela;
- Pégaso e Grifo voam para onde você olha (PULAR sobe, olhar para baixo andando desce) e andam como cavalo no chão;
- cada uma com seu jeito: Pégaso o mais rápido no ar; Grifo mais lento, mas ataca monstros perto;
  Hipocampo nada muito rápido e quem monta respira embaixo d'água;
- Asas de Pégaso = a élitra com desenho novo (penas brancas e borda dourada); planando, toque PULAR para bater as asas.

Como funciona:
- `gen/build_bp_montarias.py`: cópia do cavalo do Mojang (`runtime_identifier` cavalo), então domar, sela e pulo são do jogo.
  - Sem cores de cavalo e sem armadura de cavalo (só sela).
  - Comida de domar: Pégaso maçã/cenoura/trigo; Grifo carne; Hipocampo peixe e alga.
  - Grupo `olimpo:voando`: sem gravidade, `input_air_controlled`, `vertical_movement_action` (PULAR sobe) e `can_fly`.
  - O controle do chão (`input_ground_controlled`, `can_power_jump`) foi para o grupo `olimpo:controle_chao`.
  - Eventos `olimpo:voar` e `olimpo:pousar`; ao descer da montaria (`on_rider_exit_event`) ela pousa.
  - Não tomam dano de queda.
  - Hipocampo: respira na água, não boia, nada sozinho pelo fundo (`random_swim`).
  - Nascem: Pégaso nas planícies, Grifo nas montanhas, Hipocampo nos oceanos (não gelados), todos raros.
- `scripts/montarias.js` (a cada tique):
  - decola segurando PULAR no chão, logo depois do pulo do cavalo, ou caindo de um lugar alto;
  - pousa depois de ficar um pouquinho no chão;
  - só dá um empurrão extra se a montaria estiver bem mais lenta do que deveria (o voo é do próprio jogo);
  - Grifo: 6 de dano em até 3 monstros a 4,5 blocos, a cada 1 s, enquanto você monta;
  - Hipocampo: Respiração Aquática para quem monta; modo nado ao entrar na água;
  - descer de uma montaria no ar dá Queda Lenta;
  - Asas de Pégaso: PULAR planando empurra para frente e para cima (limite de velocidade 2, recarga 0,75 s).
- Visual (`gen/models_montarias.py`): asas em duas partes, dobradas na lateral no chão e batendo no ar
  (`variable.asa` em `gen/anims.py`); cauda de peixe do Hipocampo ondula mais na água; sela só aparece com sela.
- `gen/arte_asas.py`: textura da élitra e ícones (inteira e gasta), com `texture_set` próprio para o Vibrant Visuals.
- Sons: relincho, asas, grito de águia, garras, água (`previa/Sons-das-Montarias.mp3`).
- Teste: `teste/test_montarias.mjs` (60 ok). Prévia: `previa/Montarias-e-Asas.png`.
- Não dá para testar aqui o voo de verdade no celular: velocidades em `build_bp_montarias.py` (`flying_speed`)
  e em `scripts/montarias.js` (`MONTARIAS`) podem precisar de ajuste depois do teste do usuário.

### Etapa 7: texturas gregas dos blocos (aprovado)
O usuário aprovou o estilo da amostra e escolheu "dobro de detalhe" (32x32 em vez de 16x16).
- `gen/blocos_gregos.py` desenha do zero 71 texturas (56 blocos) com o mesmo nome dos arquivos do Minecraft,
  em `textures/blocks/`, então elas ficam por cima das normais só enquanto o pacote estiver ligado.
  - Pedras: calcário, mármore (diorito; o polido tem veios dourados), pórfiro (granito), cipolino (andesito).
  - Pedra entalhada com a chave grega; arenito com faixa de chave grega; arenito entalhado com ânfora.
  - Quartzo entalhado: capitel jônico (volutas) e rosácea no topo; pilar de quartzo = coluna com caneluras.
  - Madeiras: oliveira (carvalho), cipreste (pinheiro), plátano (bétula), cedro (selva), acácia, nogueira (carvalho escuro).
  - Estante com rolos de pergaminho; vidro com moldura dourada; minérios como pedrinhas de mosaico.
  - Nether (Tártaro): rachaduras em brasa, areia das almas com máscaras da tragédia, glowstone de âmbar.
- Todo desenho repete sem costura. `dirt`, `sand` e outros são girados ao acaso pelo jogo (`isotropic`).
- `grass_side` sai como `.tga`, igual ao do jogo: o alfa 255 marca a parte que o jogo pinta de verde,
  e a terra fica com alfa 0. `grass_top` é cinza (o bioma pinta). `grass_carried` (inventário) já vem verde.
- Cada textura tem um `.texture_set.json` próprio (o do jogo aponta para `_mers` de 16x16).
  O normal é uma cor só (`#0000e1`); o mármore é mais liso (`#000096`).
  Minérios, glowstone, rachaduras do netherrack, vidro e a rosácea têm um `_mer.png` (metal/brilho/aspereza).
- Validador: 0 erros e nenhum aviso novo (`val/blocos`).
- Prévias: `previa/Blocos-Gregos-Amostra.png`, `previa/Blocos-Gregos-Todos.png`.

### Versão 2.0.0 (Parte 2 inteira)
O usuário aprovou os 56 blocos e pediu a 2.0.0. Arquivo: `pacotes/LendasDoOlimpo-2.0.0.mcaddon` (932 arquivos, 6 MB).
Traz tudo da 1.0.4 e as Etapas 1 a 7. Mesmos UUIDs, então substitui a 1.0.4 e os mundos continuam.
- Testes: montarias 60, cronos 43, submundo 58, nether 25, mobs 31, equip 30, armas 18, física 22 ok;
  falas, semente e o teste geral (`test.mjs`, 0 FALHOU) terminam sem erro; `tsc` limpo.
- Validador: 0 erros, nenhum aviso novo (`val/v200`).
- Falta o usuário testar no celular (principalmente o voo das montarias e as texturas no Visual Vibrante).

## Versão 2.1.0 = 2.0.0 + mini mapa
Arquivo: `pacotes/LendasDoOlimpo-2.1.0.mcaddon`. O usuário aprovou o mapa e pediu:
- menor: `ESCALA = 0.35` em `gen/mini_mapa.py` (era 0,5);
- bem no canto de cima, à direita: `offset [-2, 2]` (era [-2, 28]).

Testes: mapa 80, montarias 60, cronos 43, submundo 58, nether 25, mobs 31, equip 30, armas 18, física 22 ok;
falas, semente e o geral sem falhas; `tsc` limpo. Validador: 0 erros, nenhum aviso novo (`val/v210`).

## Mini mapa de quadradinhos (aprovado; falta testar no celular)
O usuário escolheu (todas as recomendadas, e todos os ícones):
- 17 x 17 quadradinhos no canto de cima à direita; cada um vale 3 x 3 blocos (vê 25 blocos em volta); norte para cima;
- ícones: você (seta branca que gira), monstros (vermelho), chefões (caveira roxa), outros jogadores (azul),
  montarias (branco), Monte do Olimpo (templo dourado perto, seta dourada na borda longe) e a distância embaixo;
- já começa ligado; agachado + usar bússola liga/desliga (vale também tocando num bloco).

Como funciona:
- `gen/mini_mapa.py`:
  - Cada quadradinho é uma letra da nossa fonte: `font/glyph_E2.png` = 28 cores de terreno em 3 tons;
    `glyph_E3..E5` = as mesmas cores com um ícone em cima (21 ícones).
  - Assim o mapa é um texto só, sem camadas para alinhar.
  - Gera também `scripts/mapa_dados.js` (a mesma tabela para o script).
- `ui/hud_screen.json` (gerado):
  - Coloca `olimpo_mini_mapa` no `root_panel` com `modifications` (insert_back).
  - O texto guarda o último mapa com o truque da wiki da comunidade "preserve title texts":
    `property_bag` + `binding_condition: visibility_changed`.
  - O título normal do jogo (`hud_title_text`) ganhou, no `title_frame` e no `subtitle_frame`, um `#visible`
    que esconde quando o texto tem a palavra-chave `olimpomapa`.
  - As partes do título foram copiadas do `hud_screen.json` do bedrock-samples 1.26.70 (`gen/hud_titulo_vanilla.json`).
- `scripts/mapa.js`:
  - A cada 10 tiques, monta o mapa e manda como título (escondido) só se mudou.
  - Lê no máximo 110 colunas por vez (`getTopmostBlock`), do meio para fora, e guarda na memória por 30 s
    (8 s em caverna). Parado, quase não lê nada.
  - Superfície: tom mais claro ou escuro comparando com o vizinho do norte; água funda mais escura.
  - Caverna: no Nether, ou na superfície quando a luz do céu é ≤ 4 e tem teto. Usa `getTopmostBlock({x,z}, pé+1)`:
    parede (cinza-escuro), chão (cor do bloco) e buraco (preto).
- `scripts/tela.js`: todos os títulos de verdade passam por `titulo()`, e o mapa espera eles sumirem.
  `main.js`, `submundo.js` e `mobs.js` usam esse caminho.
- Teste: `teste/test_mapa.mjs` (80 ok). Prévia: `previa/Mini-Mapa.png` (`teste/cena_mapa.mjs` + `gen/prev_mapa.py`).
- Riscos: não dá para ver aqui o HUD de verdade.
  - Tamanho em `ESCALA` (0,35) e posição em `offset` ([-2, 2]) no `olimpo_mini_mapa`; podem precisar de ajuste.
  - Se o Minecraft trocar a tela do HUD, o mapa pode sumir, mas o resto do add-on continua.

### Próximas etapas (escolhas do usuário em 17/12)
1. **Covis dos chefões** (em andamento). Hoje Minotauro, Medusa, Hidra e Ciclope só vêm pelo altar.
   - Vários covis pelo mundo, raros, aparecendo enquanto o jogador explora.
   - Um tipo para cada chefão, conforme o lugar:
     Labirinto do Minotauro, Jardim de Estátuas da Medusa, Pântano da Hidra, Forja do Ciclope.
   - Seta no mini mapa para o covil mais perto ainda não vencido, com a distância.
   - Depois de vencer: o chefão volta em 3 dias do jogo e o baú enche de novo.
   - Cada covil tem baú do tesouro, guardas e armadilhas; o do Minotauro é um labirinto de verdade.
   - O usuário pediu "uma base muito foda". Mostrar prévias 3D antes de ligar no jogo.
2. **Combate novo** (depois dos covis). Vale para o jogador e para os monstros gregos e chefões
   (zumbis, esqueletos etc. continuam normais).
   - Jogador:
     - esquiva: agachar 2x andando;
     - combo de 3 golpes: o 3º é forte, empurra e treme a tela;
     - parry: escudo + agachar na hora; o monstro fica tonto e leva o dano;
     - golpe para cima: agachado;
     - pancada no chão: caindo de um pulo.
   - Monstros: aviso antes do golpe forte, esquivam, bloqueiam com escudo (hoplitas e guardas),
     combos e investidas dos chefões.
   - O usuário ia mandar um exemplo de combate; ainda não mandou.
3. Corrigir o que o usuário achar no teste da 2.1.0 (mini mapa: tamanho e posição).
4. Depois: perguntar sobre "armadura de cada deus".

## Covis dos chefões — em andamento (vai sair na versão 2.2.0)
Desenhos 3D aprovados pelo usuário em 17/12 ("Aprovado, coloca no jogo"). Prévias: `previa/Covil-*.jpg`.

### Feito
- `scripts/covis.js`: planta pura (sem Minecraft), roda no node. `planejarCovil(tipo, {cx,cz,rot,y0}, chao)`.
  - Labirinto do Minotauro: labirinto 13×13 de verdade, arena com cabeça de touro, 6 chãos falsos, 6 flechas.
  - Jardim de Estátuas da Medusa: ~20 guerreiros de pedra, templo redondo, cripta com rosto da górgona e o baú.
  - Pântano da Hidra: lago, passarela com buracos, serpente de pedra, areia movediça, templo meio afundado.
  - Forja do Ciclope: morro com olho gigante na frente, salão com lava, bigorna gigante e fornalha.
- `scripts/covis_jogo.js`: liga os covis no jogo.
  - Um covil possível a cada região de 320×320 (45% de chance), longe do início e do Monte.
  - O tipo vem do bioma: pântano → Hidra; deserto, savana e mesa → Medusa; montanha → Ciclope; resto → Minotauro.
  - Constrói quando o jogador chega a 96 blocos, em partes, e guarda o estado na memória do mundo.
  - Chefão, guardas, baú com tesouro e armadilhas (chão que cai na lava, flechas, areia movediça).
  - Vencido: o chefão volta depois de 3 dias do jogo e o baú enche de novo.
- Mini mapa: ícone de covil (escudo vermelho com espadas), seta na borda e "Covil: N" no rodapé.
  Nova página de letras `glyph_E6.png`.
- Bloco novo `olimpo:areia_movedica` (textura feita por código).
- Teste da planta: `teste/test_covis.mjs` → 236307 ok, 0 falharam. tsc limpo.

### Testes de 17/12 (00h)
- `teste/test_covis_jogo.mjs` (novo): **163 ok, 0 falharam**. Cobre:
  - onde nascem os covis e o tipo pelo bioma;
  - construção completa dos 4 covis: todos os blocos no lugar, nada fora da área, área carregada solta;
  - baú com tesouro; chefão, guardas e título de chegada;
  - chão que cai e volta, e que não fecha com alguém dentro;
  - flechas e a espera entre os tiros; areia movediça;
  - chefão que foge volta para casa; vencido: some do mapa, volta em 3 dias e enche o baú;
  - recusas: perto do início, do Monte, de construção, mar, muita água, morro;
  - jogo fechado no meio da construção: continua com o chão guardado;
  - jogador preso dentro de bloco é solto.
- Erro achado e corrigido: no Pântano da Hidra a água do lago era colocada por último e cobria
  120 blocos (raízes, postes etc.). Agora a água é colocada em volta deles.
- Mock: `getBiome`, `getDay`, `getDefaultSpawnLocation`, baú com inventário e `getEntities` com `volume`.
- `teste/test_mapa.mjs`: lê a página nova E6; teste novo da seta do covil (81 ok).
- Todos os outros testes passaram iguais à 2.1.0. tsc limpo.
- Validador: 0 erros; só os avisos de sempre (o bloco novo tem o mesmo aviso dos blocos do altar).

### Falta (covis)
- Nada; vai junto com o combate na 2.2.0. O usuário escolheu "Espera o combate e junta tudo".

## Combate novo — feito (vai sair na versão 2.2.0, junto com os covis)
O usuário aprovou o plano em 17/12 ("Aprovado, começa"). Vale só contra monstros gregos e chefões.

### Jogador (`scripts/combate.js`)
- **Esquiva**: 2 mudanças no agachar em até 0,4 s, andando.
  - No modo "segurar", um toque rápido basta; no modo "alternar", são 2 toques.
  - Pulo na direção em que anda e 0,4 s sem levar golpe nem flecha. Recarga de 1,2 s.
- **Combo**: golpes seguidos com até 1,5 s entre eles; a tela mostra ▮▮▯.
  - O 3º golpe dá x1,75, empurra, treme a tela, quebra a defesa e não dá para desviar.
- **Defesa perfeita**: escudo ou Égide na mão, agachar até 0,4 s antes do golpe, monstro na frente.
  - Não leva dano; o monstro fica tonto (2,5 s; chefão 1,5 s) e leva o dano de volta.
  - Monstro tonto leva x1,5.
  - Só segurando o escudo: o golpe forte tira 1/4.
- **Golpe para cima**: bater agachado (x1,2). O monstro voa (chefão quase nada).
  - Bater nele no ar dá x1,3. Recarga de 1,5 s.
- **Pancada no chão**: bater caindo de pelo menos 1 bloco.
  - Desce rápido; ao tocar o chão acerta todos em volta (raio 3,5 a 5,5).
  - Dano de 5 a 12, conforme a altura. Sem dano de queda. Recarga de 3 s.
  - Não acerta montarias, bichos de estimação nem jogadores.

### Monstros
- **Golpe forte avisado** (`GOLPE_FORTE`): grito, faísca na cabeça e aviso na tela; 0,7 s depois, o golpe.
  - Sátiro e Sátiro Amaldiçoado só depois de brigar. Não atacam através de parede.
- **Desviam** (`AGEIS`): Sombra, Sátiro, Harpia, Aracne, Centauro, Feiticeira.
  - 25% de chance, com recarga de 3 s.
- **Guarda**: Guerreiro do Tártaro e Autômato (`GUARDA`), além do Hoplita, que fica em `mobs.js`.
  - Bloqueiam de frente.
  - Quebram a guarda: o 3º golpe do combo, o golpe para cima, a pancada no chão e o machado (este só no Hoplita).
- **Chefões** (`CHEFOES`):
  - combo de 3 golpes avisado, para todos;
  - investida avisada para Ciclope e Cérbero (o Minotauro já tinha a dele; Hades e Cronos já têm poderes de longe).
  - Não começam no meio de um poder do `main.js`: a ligação é feita com `definirChefeOcupado` e `chefeEmAtaque`.
- Sons próprios e **realistas** (`gen/sons.py`, função `combate`, com as peças de `gen/realista.py`), em `mob.olimpo.combate.*`.
  O usuário pediu "Som realista" e aprovou a amostra ("Ficou bom, monta a 2.2.0").
  - defesa: lâmina contra lâmina; aviso: arma saindo da bainha; bloqueio: escudo de madeira com bronze;
    forte: golpe pesado na armadura; cima: golpe subindo e acertando; mergulho: vento e roupa na queda;
    pancada: terra esmagada e pedras caindo; esquiva e desvio: passos e roupa; tonto: passos cambaleando,
    armadura chacoalhando e elmo zunindo; escudo: erguer o escudo (alça de couro rangendo);
    quebra: madeira rachando e bronze amassando.
  - Nenhum som do Minecraft no combate (o teste confere). O Hoplita (`mobs.js`) usa `escudo` e `quebra` também.
    Só a Égide quebrando (`main.js`) ainda usa `random.break`, que é o som de item quebrando.
  - Graves fundos cortados (< 40 Hz) e reduzidos (< 120 Hz), com harmônicos, para soar no alto-falante do celular.
  - Como conferir sem ouvir: espectrograma com `ffmpeg ... showspectrumpic`.
  - Prévia: `previa/Sons-do-Combate.mp3` (os 12, na ordem de uma luta).
- Dica no chat uma vez por jogador (propriedade `olimpo:dica_combate`).

### Testes
- `teste/test_combate.mjs`: 84 ok.
- Mock:
  - `playerSwingStart` e `entityHitEntity`;
  - os efeitos agora acabam no tempo certo, como no jogo.
- Desempenho: a busca de monstros roda a cada 10 tiques e os achados andam a cada 2.
  O teste principal cria 20 mil jogadores, e com a busca a cada 2 tiques ficava lento demais.
- Riscos (não dá para ver aqui):
  - se o celular manda o agachar como "segurar" ou "alternar";
  - se o escudo do jogo já bloqueia o golpe antes do script (aí a defesa perfeita só vale no golpe forte avisado).

### Versão 2.2.0 (covis + combate + sons realistas)
- Montada em 17/12: `pacotes/LendasDoOlimpo-2.2.0.mcaddon`.
- Testes todos ok; validador sem nada novo em relação à v2.1.0.

### Falta
1. O usuário testar a 2.2.0 no celular (esquiva pelo agachar, defesa perfeita com o escudo, covis).
2. Corrigir o que o usuário achar no mini mapa da 2.1.0.
3. Perguntar sobre a "armadura de cada deus".

## Armaduras dos deuses — aprovado, feito (vai sair na próxima versão)
Pedido do usuário (17/12): uma armadura para cada deus, mas **cada jogador só veste a do deus da sua graça**
(quem tem a graça de Zeus só usa a de Zeus). Se vestir a de outro deus, ela volta para a mochila com um choquinho.
- 8 armaduras: Zeus, Poseidon, Ares, Atena, Hermes, Ártemis, Apolo e Hades.
- **Hades** (ninguém tem a graça dele): qualquer jogador pode vestir; as peças vêm com uma chance nos baús dos covis.
- O usuário não respondeu, então ficou o recomendado:
  - os 7 deuses das graças: 4 peças de Adamante + a relíquia no altar do Monte → vira a armadura do seu deus;
  - protegem igual ao Adamante; o que muda é o poder com as 4 peças.
- Poderes propostos (4 peças):
  - Zeus: quem bate leva choque às vezes;
  - Poseidon: nada rápido, respira e bate mais forte na água;
  - Ares: força que soma a cada monstro derrotado;
  - Atena: defesa perfeita mais fácil e devolve mais dano;
  - Hermes: mais rápido, esquiva com recarga menor e sem dano de queda;
  - Ártemis: flechas mais fortes e visão noturna;
  - Apolo: cura de dia e mais dano nos monstros do Submundo;
  - Hades: não queima e rouba vida.
  - Mesmo deus da graça: o poder da relíquia recarrega mais rápido.
- Arte: `gen/arte_deuses.py` (textura 128x64 por deus + modelo 3D por peça, com enfeites:
  coroa de raios, barbatana, crista, asas, lua, aljava, raios de sol, chamas e chifres, capas).
  - Prévia: `gen/prev_armaduras_deuses.py` + `viewer/viewer_deuses.html` → `previa/Armaduras-dos-Deuses.jpg`.
- Já existe o **Elmo de Hades** (invisibilidade, drop do Hades): é outro item, então a armadura nova precisa de nomes diferentes.

### Armaduras dos deuses — como ficou no jogo (`scripts/armaduras_deuses.js`)
- Regra: peça de outro deus volta para a mochila (ou cai no chão se a mochila estiver cheia) com um choquinho.
- Como pegar (os 5 do sorteio): 4 peças de Adamante vestidas + a sua relíquia, tocando em **qualquer** Altar do Olimpo
  (ou usando a relíquia mirando no altar). Os encantamentos passam para a peça nova.
  - Zeus, Poseidon e Hades (os **Três Grandes**): a armadura não nasce do Adamante (ver "Os Três Grandes" abaixo).
- Proteção e durabilidade iguais ao Adamante; com as 4 peças: Resistência I + poder único + relíquia turbinada
  (recarga 30% menor e poder mais forte).
- Poderes únicos (aprovados): Zeus Pele de Trovão (choque 25% em quem bate, descarga ao pousar de ≥4 blocos);
  Poseidon Fúria das Marés (água/chuva: rápido e +30% de dano; onda sozinha com pouca vida, 30 s);
  Ares Sede de Batalha (Força soma por monstro até III; +30% com pouca vida); Atena Escudo da Sabedoria
  (defesa perfeita 2x mais fácil e devolve 2x; bloqueia 30% das flechas de frente); Hermes Pés Alados
  (Velocidade III, esquiva com metade da recarga, sem dano de queda); Ártemis Olhar da Caçadora (flecha x1,5;
  de mais de 20 blocos x2); Apolo Luz do Sol (cura de dia; mortos-vivos perto pegam fogo); Hades Senhor dos Mortos
  (não queima; rouba 20% do dano).
- Voo (pular e apertar PULAR de novo no ar, segurando; voa para onde olha; soltou = plana; sem dano de queda):
  graça de Hermes 20 s de energia; armadura de Hermes sem limite e mais rápido; armadura de Zeus 15 s;
  graça de Apolo de dia sem limite (com a armadura, de noite também). Recarrega no chão.
- Limitação: a API estável não diz se está chovendo; o jogo só sabe da chuva que começa com o jogo aberto
  (evento weatherChange).

### Força do lugar das graças (pedido de 17/12, aprovado)
Cada graça fica forte num lugar ou hora; a armadura completa do mesmo deus tira o limite (igual ao voo do Hermes).
- Poseidon: na água ou na chuva (+10 s depois de sair) → nado rápido, Força, Resistência, Regeneração.
- Apolo: de dia → Força, Resistência, Regeneração e voo sem limite. **Sem o sol** (noite, Nether, Submundo, End):
  perde tudo (sem relíquia, sem regeneração, sem voo), Fraqueza e +25% de dano. Armadura guarda o sol.
- Ártemis: de noite → Velocidade e flechas +30%.
- Zeus: acima da altura 100 ou na chuva → Força, Velocidade e o raio recarrega 2x mais rápido.
- Ares: em batalha (bateu ou apanhou nos últimos 10 s) → Força e Velocidade.
- Atena: com escudo (ou Égide) na mão → 30% menos dano.
- Hades (graça nova, etapa 2): no escuro → Força e Resistência.
- Sorteio da graça: agora só Ares, Atena, Hermes, Ártemis e Apolo (20% cada).
- Testes: `teste/test_armaduras.mjs` (125 ok).

### Os Três Grandes (pedido de 17/12, aprovado) — plano em etapas
- Zeus, Poseidon e Hades **não saem no sorteio**. Cada um tem altar e chefão, invocar quantas vezes quiser:
  1º mundo **Poseidon** (templo no fundo do mar, um por mundo, luta dentro d'água; o mais fraco dos 3, mas difícil),
  2º Nether **Hades** (Templo do Submundo, já existe), 3º End **Zeus** (o mais forte; ao chegar no End o Zeus mata
  o dragão com um raio gigante, a saída abre normal, torres viram colunas de mármore e nasce o Templo de Zeus).
- **Em ordem** (trava do mundo todo): Hades só depois de vencer o Poseidon 1 vez; Zeus só depois do Hades 1 vez.
- 3 vitórias (último golpe) → item de troca (Hades: Romã do Submundo) → troca a graça no altar do deus.
  Troca sem volta; entre os Três Grandes pode subir (Poseidon → Hades → Zeus), nunca voltar.
- Mais 5 vitórias **com a graça do deus** → 5 Selos; cada selo vira, no altar, a peça que o jogador escolher
  (capacete, peitoral, calças, botas ou a arma). Total 8 vitórias.
- Graça de Hades: relíquia normal = Toque da Morte (suga vida até 8 blocos e cura; sem recarga, 1x por segundo);
  agachado = Exército dos Mortos (3 guerreiros fantasmas por 20 s, recarga 30 s; monstro novo). Explicação: tocar
  no Altar do Submundo com a relíquia. Sempre: vê no escuro, imune a Wither. No escuro: Força e Resistência.
  Não fica fraco no sol. Armadura de Hades: só filho de Hades veste; sai dos baús dos covis (no lugar, mais ouro e Adamante).
- Armas próprias de cada deus, com poderes (como as armaduras e as graças): os 5 do sorteio no Altar do Olimpo;
  Três Grandes pelos selos. Ideias de poderes: mostrar ao usuário em cada etapa antes de fazer.
- Etapas: 1) força do lugar + armaduras (feito); 2) graça de Hades (feito); 3) Poseidon; 4) Zeus; 5) armas dos 5 deuses.
- O usuário vai começar um **mundo novo** (não precisa converter quem já tem Zeus/Poseidon).

### Ideias aprovadas em 17/12 (supremos e reforço dos 5: FEITOS na etapa 1b; o resto nas próximas etapas)
**Poder supremo** (só com a armadura completa, dura 10 s): barra que enche sozinha em 20 s e em 10 s lutando
(2x); cheia, usar a relíquia olhando para o céu.
- Hades **Escuridão Eterna**: vira noite 10 s; quem está perto (32 blocos) fica cego, menos filhos de Hades e de
  Apolo; monstros e chefões com Fraqueza e cegos (erram metade dos golpes); Hades Força II e Resistência II.
- Apolo **Invocar o Sol**: vira dia 10 s; Apolo Força II, Resistência II, Regeneração II; monstros levam dano do sol
  a cada segundo e ficam cegos.
- Zeus **Chuva de Raios** a qualquer hora (tempestade; um raio por segundo num monstro perto; voo sem limite).
- Poseidon **Onda Devastadora**: engole tudo em volta (jogadores também), menos quem tem a graça de Poseidon.
- Ares **Grito de Guerra** (Força III, Velocidade II; monstros com medo: Fraqueza e Lentidão; amigos Força I).
- Atena **Égide Divina** (sem dano; o golpe volta para quem bateu; amigos perto Resistência II).
- Hermes **Tempo Lento** (monstros com Lentidão IV; Hermes Velocidade IV).
- Ártemis **Caçada da Lua** (vira noite; todos os monstros marcados; flechas 2x).
- O céu (hora do dia) muda para o mundo todo — o Minecraft só tem um céu; os efeitos só pegam quem está perto.

**Reforço dos 5 deuses do sorteio** (aprovado um por um):
- Ares: relíquia Fúria de Ares (Força II, Velocidade II, Resistência I por 12 s, golpes jogam longe, recarga 20 s);
  cada monstro derrotado cura 1 coração; em batalha Força II.
- Atena: relíquia 6 corações + Resistência II por 10 s (recarga 25 s); sempre 20% menos dano; com escudo 40% menos e
  empurra quem bate.
- Hermes: graça voa **sem limite** e bem rápido; Velocidade III no chão; com a armadura mais rápido ainda (Velocidade IV);
  disparada acerta os monstros no caminho (dano 6); sorte de ladrão (ouro/esmeralda às vezes).
- Ártemis: relíquia 3 flechas teleguiadas por 10 s (recarga 20 s); metade das flechas volta; Loba de Prata (relíquia
  agachada; volta 1 min depois se morrer); explicação da graça = relíquia olhando para o chão (Hades igual).
- Apolo: a luz da relíquia também queima os monstros (turbinada: mais forte e mais longe); de dia Força II e não queima
  no fogo; **flechas de sol** de dia (pegam fogo e explodem em luz ao acertar).

**Armas dos 5** (proposta mostrada, sem resposta ainda): Espada de Ares (sangra; Golpe Giratório), Lança de Atena
(arremessa e volta), Caduceu de Hermes (golpes rápidos; Sono 4 s), Arco de Prata de Ártemis (não gasta flecha; atravessa;
crítico de noite), Lira de Apolo (onda de música em leque: dano, tontura, cura amigos). Pegar: armadura do deus completa +
relíquia + 5 Adamantes no Altar do Olimpo. Três Grandes: Raio Mestre, Tridente, Bidente (poderes na etapa de cada um).

**Guardiões dos Três Grandes** (vencer para o altar do deus abrir para sempre; cada guardião só uma vez por mundo):
- Poseidon: **Ceto** (serpente gigante do mar; templo com bolhas de ar).
- Hades: **Cérbero** vira guarda do Templo do Submundo (sem pagar ouro).
- Zeus: **Águia de Zeus** (Zeus mata o dragão e coloca a águia no lugar).
- Cada guardião dá um **filhote** que cresce com comida e vira montaria amiga: Ceto (peixe; montaria rápida debaixo
  d'água), Águia (carne; montaria voadora que solta raios). Cérbero continua com Filhote/Coleira.
- (17/12) Armas dos 5: aprovadas como na proposta. **Armas e armaduras só no altar principal** (o Altar do Olimpo que
  aparece quando entra no mundo, posição em `olimpo:altar` / KEY_ALTAR, mesma checagem do Cronos `soNoMonte`); em outro
  altar: mensagem com as coordenadas do principal.

### Etapa 1b — feita (`scripts/poderes_deuses.js`, testes `teste/test_poderes.mjs` 65 ok)
- Barra do supremo só com a armadura completa do deus da graça: +5 a cada 5 tiques (x2 em batalha), cheia em 400
  (20 s / 10 s lutando). Relíquia olhando para o céu (view.y > 0,75) solta o supremo; olhando para o chão (< -0,8)
  explica a graça; agachado: Ártemis chama a Loba de Prata (os outros explicam).
- Céu temporário (`ceuTemporario` em armaduras_deuses.js): usa `setAbsoluteTime` no mesmo dia e volta para a hora
  certa no fim (a contagem de dias dos covis não muda). Apolo usa a hora real (a noite dos outros não tira o sol dele).
- Física: `arremessar()` com peso (chefões 15%), tremor de câmera (`camerashake`) no supremo, ondas de partículas.
- Égide Divina cancela todo dano e devolve (como thorns, sem devolver de novo) o dano que chegaria.
- Altar principal: `altarPrincipal()` em main.js (KEY_ALTAR); mundo sem altar principal aceita qualquer altar.

### Etapa 2 — Hades, feita (`scripts/hades.js`, testes `teste/test_hades.mjs` 73 ok)
- Escolhas do usuário: Bidente = **Ceifador de Almas**; chamar Hades = **32 lingotes de ouro** (como antes);
  Exército dos Mortos = **fantasmas azuis** (soldados gregos azul e roxo, meio transparentes, espada e escudo).
  Pedido extra: "coloca física nessas coisas" — todos os poderes com peso, tranco, partículas, som e tremor.
- Graça de Hades (`GODS.hades`, peso 0, recarga 1 s; relíquia nova com ícone de bidente):
  - Toque da Morte: suga 4 de vida de cada monstro até 8 blocos (chefão metade), puxa os monstros para Hades
    (impulso com peso), trilha de almas até o jogador, cura 1 por alma (máx. 6). Sem monstro perto não gasta.
  - Exército dos Mortos (agachado): 3 guerreiros (`olimpo:sombra_guerreiro`) por 20 s, recarga 30 s (não trava o
    Toque). Saem do chão aos poucos com tranco que empurra os monstros; seguem o dono (teleporta se ficar a mais de
    16 blocos); somem em fumaça de almas. Timer na entidade (40 s) garante que somem se o mundo fechar no meio.
  - Sempre: visão noturna, imune a Wither (`beforeEvents.effectAdd` + dano de wither). No escuro Força e Resistência.
  - Com a armadura: Toque até 12 blocos e dano 6; Exército com 5; sempre forte (até no sol).
  - Supremo **Escuridão Eterna** (`poderes_deuses.js`): noite por 10 s; cega quem está a 32 blocos (menos filhos de
    Hades e de Apolo); monstros e chefões cegos e fracos; onda de choque com peso; os monstros perto erram 50%.
- Vitórias (só o último golpe; golpe de guerreiro do exército conta para o dono): `olimpo:vitorias_hades` conta até 3 →
  Romã do Submundo (presa na mochila, não cai ao morrer) e zera; com a graça de Hades cada vitória dá 1 Selo de Hades.
  Filho de Zeus não ganha Romã (Três Grandes: só sobe).
- Cérbero = **guardião do templo** (só uma vez por mundo): nasce no templo entre o altar e o trono; volta para lá se
  for longe sem ninguém lutando; se sumir, reaparece. Vencido → `olimpo:cerbero_vencido` e o altar abre para sempre.
  Hades agora também deixa um Dente do Cérbero (para a Oferenda do Titã continuar possível).
- Altar do Submundo: Chamar Hades (32 ouro), Comer a Romã (pede confirmação; troca sem volta; a relíquia velha some e
  chega a de Hades), Usar um Selo (escolhe capacete, peitoral, calças, botas ou Bidente). Relíquia de Hades no altar
  explica a graça.
- Bidente de Hades (dano 13): golpe dá Wither II 5 s e empurrão; usar = Abrir a Terra (rachadura de 10 blocos, dano 8,
  fogo, Wither, joga os monstros para o alto com peso; recarga 8 s); quem ele derrota volta como guerreiro por 20 s.
  Os poderes só funcionam para filhos de Hades.
- Armadura de Hades: só filho de Hades veste; saiu dos baús dos covis (no lugar: +4 a 8 de ouro e 50% de 1 Adamante).
- Prévia: `previa/Hades-Exercito-e-itens.png`. Validador: 0 erros, nada novo.

### Pedido de 17/12: animações realistas do jogador (depois do Hades)
- O usuário mostrou os add-ons Fanimation e Advanced Movement e perguntou se o nosso é assim e se roda junto.
- Resposta: o nosso não mexe no boneco do jogador (só combate e monstros), então em geral não briga com add-ons de
  animação; o Advanced Movement pode disputar botões (agachar/pular) com a esquiva e os voos.
- Escolha: fazer **dentro do Lendas do Olimpo, depois do Hades**: animações próprias (feitas do zero) de andar,
  correr, pular, cair e golpes de espada, ligadas ao combate. Mostrar a proposta antes de fazer.

### Etapa 3 — Poseidon, feita (`scripts/poseidon.js`, testes `teste/test_poseidon.mjs` 124 ok) — ainda NÃO empacotada
Desenhos aprovados (todos "Recomendado"): Tridente "Marés", Chefão "Completo", Ceto "Serpente gigante", Graça "Prisão de Água".
Pedido do usuário: "Realismo viu" — física em tudo (correnteza, peso, queda, corpo da Ceto ondulando, tridente que voa e volta).

- **Templo de Poseidon** (um por mundo): aparece quando alguém passa por cima de um oceano fundo (bioma de oceano e
  água com 16+ de fundo). Fica no fundo do mar, a uns 16-32 blocos: piso de prismarinho, caminho de mármore em cruz,
  12 colunas de quartzo, frontões gregos, trono com ouro, corais, colunas de bolhas nos cantos (areia das almas) e um
  conduíte em cima do altar com moldura de 30 blocos (todo mundo respira; não ataca ninguém). Prévias em
  `previa/Templo-de-Poseidon*.png` (`teste/preview_mar.mjs` + `viewer/templo_mar.html`).
- **Ceto** (guardiã, uma vez por mundo): mordida (bote, empurrão), Enrolar (prende 3 s apertando; 3 golpes nela soltam),
  Jato de tinta (cone, cegueira 4 s), Investida (avisa, dispara pela água, joga longe quem estiver no caminho; bate na
  pedra e fica tonta). Vencida: Altar do Mar abre para sempre e ela deixa o Filhote de Ceto.
- **Altar do Mar**: 16 fragmentos de prismarinho chamam Poseidon (ele sobe do fundo num redemoinho, sem raio). Menu:
  Chamar Poseidon / Soprar a Concha / Usar Selo. Relíquia de Poseidon no altar = explicação.
- **Poseidon** (vida 700, dano 9): cura na água (1/s), Redemoinho (puxa em espiral 3,5 s; filhos de Poseidon aguentam
  melhor), Tridente arremessado (entidade que voa com peso, acerta 8, prende na pedra e volta; na volta machuca 5),
  Onda de choque (anel no chão; quem pula ou nada por cima escapa), Terremoto (tela treme 3 s, pedras caem onde você
  está — só efeito, o templo não quebra), 2 Tritões (concha), Escudo de bolhas com 30% de vida (5 s, golpes escorregam e
  empurram quem bateu), depois furioso (tudo 40% mais rápido, Velocidade e Força).
- **Ordem dos Três Grandes**: Hades só aceita ser chamado depois que alguém vencer Poseidon (`olimpo:poseidon_vencido`);
  o Altar do Submundo avisa e diz onde fica o Templo de Poseidon. Zeus (etapa 4) virá depois de Hades.
- **Vitórias**: 3 vitórias (último golpe) dão a Concha de Poseidon (só para os 5 deuses do sorteio: dos Três Grandes não se
  desce). Filho de Poseidon: cada vitória dá um Selo -> capacete, peitoral, calças, botas ou o Tridente.
- **Prisão de Água** (relíquia agachado): monstros a até 8 blocos (12 com a armadura) presos em bolhas que sobem, boiam 4 s
  e estouram; o monstro despenca e o impacto machuca. Chefões só ficam lentos. Recarga 25 s.
- **Tridente "Marés"**: golpe = jato de água (empurra com peso, lentidão 3 s); usar = Maremoto (coluna de água anda na
  frente e joga os monstros para o alto); na água ou na chuva dano 2x e a correnteza leva você junto; quem ele derrota
  vira espuma do mar.
- **Filhote de Ceto**: come peixe 10x (cresce a cada 2) e vira a Ceto de montar (domada; ganha uma sela); nada mais rápido
  que o Hipocampo.
- **Supremo de Poseidon — Onda Devastadora**: onda gigante (24 blocos) que engole monstros e jogadores (menos filhos de
  Poseidon), arrasta para fora e para cima; chuva; ondas menores a cada 2,5 s.

**Decisões minhas (avisar o usuário, ele pode mudar):** preço = 16 fragmentos de prismarinho; item de troca = "Concha de
Poseidon"; templo aparece em cima de oceano fundo; conduíte para respirar.

Testes: test_poseidon 124 ok; test_hades 73; test_submundo 63 (agora libera Poseidon antes de chamar Hades); test_poderes 65;
test_montarias 60; test_combate 84; test_armaduras 130. Validador: nenhum aviso novo.

### Etapa 4 — Zeus, feita (`scripts/zeus.js`, testes `teste/test_zeus.mjs` 107 ok) — ainda NÃO empacotada
Desenhos escolhidos: Raio Mestre "Arremessável", Águia "Águia gigante dourada", Graça agachado = "Salto do trovão, mas
quando cai tbm solta raios" (anel de raios no pouso, sem nada de Marvel). Física em tudo (peso, queda, empurrões).

- **Zeus chega no End** (`olimpo:hades_vencido` precisa estar marcado): trovões e títulos, raio gigante mata os cristais
  e o dragão (guarda o dragão por 60 s para não voltar), confere o portal de saída (`garantirPortalDeSaida`) e levanta o
  **Templo de Zeus** por cima das nuvens, entre duas torres, no centro `CENTRO_TEMPLO = (21, 7)`: piso de quartzo liso,
  raio de ouro no chão, 12 colunas de quartzo, friso com ouro, frontões, para-raios, trono de ouro, anel de nuvens e o
  Altar do Céu. As torres de obsidiana viram mármore (`olimpo:torres_marmore`). Prévias `previa/Templo-de-Zeus*.png`
  (`teste/preview_ceu.mjs` + `viewer/templo_ceu.html`).
- **Águia de Zeus** (guardiã, uma vez por mundo): Rasante (agarra o jogador e sobe; só solta em cima de chão, em cima do
  vazio volta para a ilha antes; 3 golpes nela soltam), Ventania (cone que empurra; agachado aguenta mais), Penas de raio
  (5 penas, a última chama um raio), furiosa com 40% de vida. Vencida: Altar do Céu abre para sempre e deixa o Filhote de Águia.
- **Vento de Zeus**: durante a luta com a Águia ou Zeus, quem cair no vazio do End perto do templo volta para o templo (4 de dano).
- **Altar do Céu**: 8 pérolas do End chamam Zeus (6 raios e ele desce do céu com impacto). Menu: Chamar Zeus / Comer a
  Ambrosia / Usar Selo. Relíquia de Zeus no altar = explicação.
- **Zeus**: Raio arremessado (voa, acerta 6, explode, volta e machuca 4 no caminho), Corrente de raios (pula entre
  jogadores e bichos domados: 7/5/3/2), Chuva de raios (3 ondas com aviso no chão), Salto (sobe 9, paira com anel de
  aviso, despenca com 6 raios em volta), Trovão (onda em volta, náusea), tempestade; furioso com 30% (raios a cada 2 s,
  tudo 40% mais rápido).
- **Vitórias**: 3 vitórias (último golpe) dão a **Ambrosia** (qualquer graça, até Hades, pode subir para Zeus; dos Três
  Grandes só se sobe). Filho de Zeus: cada vitória dá um Selo -> capacete, peitoral, calças, botas ou o Raio Mestre.
- **Graça de Zeus agachado — Salto do Trovão**: pula alto, no topo mergulha sozinho e no chão solta um raio no meio e um
  anel de raios (6, ou 10 com a armadura) que joga os monstros longe; sem dano de queda; não acerta outros jogadores. Recarga 20 s.
- **Raio Mestre**: golpe = corrente em até 3 monstros; usar = arremessa (voa, explode onde bate: quem levou o golpe
  direto leva tudo, os outros menos pela distância, depois volta para a mão). Dano 2x para filho de Zeus no lugar dele. Recarga 6 s.
- **Filhote de Águia**: come carne 10x (até carne podre; cresce a cada 2) e vira a Águia de montar (domada, ganha sela);
  voa e solta garras de raio nos monstros perto.
- **Supremo de Zeus — Chuva de Raios**: tempestade, anel de 8 raios, voo sem limite enquanto dura (tag `olimpo_voo_livre`),
  raio nos 2 monstros mais perto a cada segundo.

**Decisões minhas (avisar o usuário, ele pode mudar):** preço = 8 pérolas do End; Vento de Zeus no vazio; a Águia só
solta em cima de chão; Salto mergulha sozinho no topo; voo sem limite no supremo; templo entre duas torres em (21, 7);
Ambrosia serve para qualquer graça; Filhote come qualquer carne.

Testes: test_zeus 107 ok; test_poseidon 124; test_hades 73; test_poderes 65; test_armaduras 130; test_montarias 60;
test_combate 84; test_fisica 22; test_submundo 63; test_cronos 43; test_armas 18; test_equip 30; test_mapa 81; test_mobs 31;
test_nether 25; test_covis_jogo 163. Validador: 0 erros; avisos novos só do mesmo tipo dos que já existiam.
Falta antes da 2.3.0: perguntar o que mudar no mini mapa (pedido do usuário: "Só monta depois de fazer tudo").

## Realismo das armas e dos movimentos (pedido de 20/12) — PRONTO (Partes 1, 2, 3 e 4)
Pedidos: "Cuidado com a física das armas e de como eles pegam elas", "Faz mais realista", "E os movimentos como estão??".
O usuário escolheu fazer TUDO, nesta ordem: (1) deuses e armas, (2) armas 3D na mão do jogador, (3) movimentos do
jogador (tarefa antiga das animações), (4) monstros dos covis. Mostrar prévia antes de cada parte.

### Parte 1 — deuses (Zeus, Poseidon, Hades): prévia APROVADA ("Aprovado")
- Prévia em vídeo: `previa/Previa-Movimentos-Deuses.mp4` (gerada por `viewer/movimentos/player.html` + `grava.cjs`,
  com as mesmas animações do add-on; `mkdata2.py <rp> data_player.js` monta os dados).
- Feito (gerador): `gen/anims_deuses.py` (movimentos com chaves suaves; conta exata da arma na mão: `arma()`/`mao()`),
  `segurar(..., abre=)` em `gen/models.py`, Zeus segura o raio em pé do lado do corpo (`models_ceu.py`),
  `build_rp_entities.py` junta as animações (respira roda sempre; as outras o script toca).
- Animações: Zeus golpe, arremesso (solta em 0,50 s), pegar (raio bate na mão em 0,12 s), corrente, chuva (trancos em
  1,0/2,3/3,6 s = ondas da chuva), salto (segura), mergulho (segura), pouso, trovao (bate em 0,78 s).
  Poseidon/Hades: golpe (estocada), arremesso, pegar; Poseidon onda (bate em 0,50 s), terremoto (0,45/1,45/2,45 s),
  redemoinho (3,5 s), concha, escudo (5 s); Hades lanca (sai em 0,28 s), almas, pulso (explode em 1,40 s), sumir/surgir.
- FEITO (scripts, 20/12 à tarde): os poderes tocam as animações e esperam o quadro certo:
  - zeus.js: `arremessarRaio` arma 10 ticks (`s.armando`, Zeus ocupado, vira para o alvo) e `soltarRaio` solta; o raio
    voa com peso (`PESO_RAIO` 0,035/tick, mira compensando a queda), aponta para onde vai (`olimpo:incl`), treme cravado
    (`olimpo:tremor` caindo ×0,72), volta acelerando (até 1,8/tick), Zeus estica o braço ('pegar') a 4,5 blocos e leva
    um tranco ao pegar (applyImpulse 0,28). Corrente (+3 ticks por elo), chuva, salto (agacha 5 ticks antes de subir),
    mergulho, pouso e trovão (bate em 16 ticks). O Raio Mestre do jogador também inclina no voo.
  - poseidon.js: o mesmo para o tridente (freia na água, volta com o cabo na frente, tranco 0,25); onda sai 10 ticks
    depois (`espera: 5` porque o laço dos chefões do mar roda a cada 2 ticks); terremoto com 3 batidas (9/29/49 ticks);
    redemoinho; concha (tritões saem 16 ticks depois); escudo.
  - main.js (Hades): `animar()`; almas (guerreiros em 12 ticks); lança (vira para o alvo, chama sai em 6 ticks:
    `soltarLanca`); pulso (anim no começo, explode em 28 ticks); sumir (afunda 16 ticks, teleporta, 'surgir';
    `s.sumindoAte = tick + 30` deixa ele ocupado até subir, senão soltava a lança no mesmo quadro em que reaparecia).
  - BP: `olimpo:incl` (-90..90) e `olimpo:tremor` (0..20) no raio_voador e no tridente_voador (`VOO` em
    build_bp_mar.py). RP: `voo` em anims.py (giro X = incl + tremor; o raio gira devagar no Z, o tridente não gira).
  - Testes: test_zeus 111/111, test_poseidon 128/128, test_hades 73/73, test_submundo 64/64 (o uivo do Cérbero às
    vezes falha por sorteio — já acontecia antes), todas as outras suítes ok, tsc limpo, validador = v400 (0 erros,
    178 avisos).
  - Decisões novas (avisar o usuário, oferecer mudar): os deuses armam 10 ticks (meio segundo) antes da arma sair da
    mão; trovão de Zeus 16 ticks; Zeus agacha 5 ticks antes do salto; a onda de Poseidon sai 10 ticks depois; tritões
    16 ticks depois; ao pegar a arma de volta o deus leva um pequeno tranco para trás.

### Parte 2 — armas 3D (respostas do usuário em 20/12 à tarde)
- Pedido: "Armas 3d pra todos os bixos e até pra nois jogadores".
- Escolhas: os 13 bichos que já seguram arma ganham armas 3D detalhadas (hoplita, centauro, tritão, minotauro,
  fúria, sátiro, guerreiro do Tártaro, sombra guerreira, feiticeira, Zeus, Poseidon, Hades, Cronos) + o **Ciclope
  ganha o martelo** (Autômato e Medusa NÃO). Jogador: **todas as armas e as relíquias** em 3D na mão (5 espadas,
  lança, machado duplo, martelo, foice, bidente, Raio Mestre, tridente, Égide na mão esquerda, 8 relíquias).
  Bichos e itens normais do Minecraft **não mudam** (nada de attachable em item vanilla).
- Tempo de meio segundo armando o golpe dos deuses: aprovado ("Está bom assim").
- Plano: `gen/armas3d.py` (biblioteca das armas, eixo da arma = +y a partir do ponto da mão, largura da lâmina
  em z, espessura em x) usada pelos modelos dos bichos e pelos attachables do jogador (método 1 do Bedrock Wiki:
  esqueleto do jogador sem cubos + osso da arma filho de rightItem/leftItem; animações de 1ª e 3ª pessoa).
  Referências baixadas (só para conferir, não vão no pacote): bedrock-samples player.animation.json,
  player_firstperson.animation.json, trident/shield attachables; Bedrock Wiki attachables (guia: braço em 1ª pessoa
  = rotação (95,-45,115), posição (13.5,-10,12)). Prévia em vídeo antes de colocar no jogo.

#### Parte 2 — feito (20/12 à noite; prévia `previa/Previa-Armas-3D.mp4` aprovada: "Aprovado")
- **Biblioteca** `gen/armas3d.py`: classe `Arma(osso, g, e, plano, vira)` (ponto da mão `g`, escala `e`; arma cresce
  para +y; `plano='x'` lâmina larga vista de frente, `'z'` fio para frente) e as peças: `espada` (9 tipos: bronze,
  ferro, fogo, gelo, raio, veneno, tartaro, sombra, velho), `lanca`, `aspis` (figura 'lambda' ou 'anel'), `egide`,
  `arco`, `cajado`, `tridente`, `bidente`, `labris`, `martelo`, `foice` (com `raio` da lâmina e `vira`),
  `cabo_chicote`, `tocha`, `medalhao` (símbolo de cada deus). `geo.py` ganhou `liso=True` (metal sem listras).
- **Bichos** (mesmos nomes de osso de antes, então as animações continuam valendo): hoplita (lança + aspis Λ),
  centauro (arco recurvo, plano z), feiticeira (cajado), tritão (tridente com cabo de madeira), minotauro (lábris
  e=1.3 plano z), fúria (cabo do chicote + tocha; a ponta `chicote_ponta` ficou), guerreiro do Tártaro (espada
  'tartaro' + aspis 'anel'), sátiro (espada bronze/velha; bruto: lábris de ouro pequeno), sombra guerreira (espada
  'sombra' + aspis de alma), Hades (bidente e=1.5, o pé do cabo encosta no chão), Poseidon (tridente e=1.6 com luz;
  o `tridente_voador` usa o mesmo tridente deitado no osso `tridente3d`), Cronos (foice e=2, raio 10, lâmina para
  fora), Zeus (keraunos, sem mudança). **Ciclope**: osso novo `martelo` no braço direito (segurar ang 10, abre 8,
  incl 180): seguro pela ponta do cabo, cabeça perto do chão, olho gravado para fora.
- **Jogador** `gen/attach_armas.py` (`gerar(RP, write)` chamado no build_addon): 21 attachables (12 armas, Égide,
  8 relíquias) do jeito do tridente/escudo do jogo — osso `arma` com `binding` para a mão do slot, geometria 1.16.0,
  `controller.render.item_default`, animações `animation.olimpo.mao.<pose>.<primeira|terceira>`. No jogo o ponto
  (0,24,0) do modelo cai no pivô do osso da mão (no emulador: âncora em (0,-24,0)); a mão fecha em `PEGA=[0,22.5,-1]`.
  Poses (ajustadas no emulador `viewer/armas/sim.html`, calibrado com o tridente e o escudo do jogo):
  espada/haste/pesada/raio 1ª pessoa rotação (95,12,15); 3ª pessoa espada 60, haste 30, pesada 40, raio 60;
  medalhão 3ª 60 e 1ª (0,45,0) posição (0,-7,-2) (seguro pela argola, símbolo para você). **Égide**: modelo no
  mesmo lugar da geometria do escudo do jogo (pivô (1,15.5,3), placa em z≈-1..0) e os mesmos números do escudo
  em cada mão (`c.item_slot`), espelhada na esquerda. Limite do emulador: em 1ª pessoa ele não mostra a mão
  esquerda (nem o escudo do jogo), por isso a Égide na esquerda em 1ª pessoa não aparece na prévia.
- **Validação**: igual à anterior + só avisos informativos (21 FORMATVER da geometria 1.16.0, 21 UNLINK por usar a
  textura de brilho do jogo `textures/misc/enchanted_item_glint`, como o tridente do jogo). Nenhum erro novo.
- **Correção achada nos testes** (`scripts/combate.js`, `chefeEmAtaque`): se o jogador fugia para mais de 24 blocos
  no meio do combo/investida de um chefão, o passo do combate parava de rodar e o combo ficava pendurado — o chefão
  (Hades, Cérbero...) parava de usar os poderes até o jogador voltar. Agora combo velho (passou 20 ticks do último
  golpe) e investida velha (60 ticks depois do preparo) acabam sozinhos. Era isso que fazia o teste "some e aparece"
  do Hades e o do uivo do Cérbero falharem às vezes; teste novo em `teste/test_combate.mjs` (falha no código antigo).
- Ferramentas da prévia: `viewer/armas/` (emulador do jogador `sim.html` + `dados_jogador.py`, `tune.cjs`,
  `fotos.cjs`, `grava_jogador.cjs`, galeria) e `viewer/armas/mobs/` (`video_mobs.html`, `segs.js`,
  `grava_mobs.cjs`, `mkdata.py`). Os dados (`data_*.js`) e o three.min.js não vão no repositório: gerar de novo
  (o `dados_jogador.py` usa arquivos do jogo baixados só para calibrar; eles não vão no pacote nem no repositório).
- Falta (depois): movimentos do jogador (#31), monstros dos covis (#42), mini mapa (#38), armas dos 5 deuses do
  sorteio (#26). Montar a 2.3.0 só no fim, perguntando antes.

### Parte 3 — movimentos do jogador (20/12; prévia `previa/Previa-Movimentos-Jogador.mp4` aprovada: "Aprovado")
- Escolhas do usuário: tudo — andar e correr, pulo/queda/pouso, golpes das armas, esquiva e defesa.
- Regra: **não mexer no modelo nem no player.entity.json do jogador** (para não brigar com outros add-ons de
  animação que o usuário usa e com qualquer skin). Tudo é animação **somada** por cima das do jogo, tocada pelo
  script com `player.playAnimation(nome, { controller, stopExpression, blendOutTime })`. Cada tipo tem o seu
  controlador (`olimpo_passo`, `olimpo_corrida`, `olimpo_corpo`, `olimpo_golpe`, `olimpo_golpe_fp`), então um não
  corta o outro.
- Gerador `gen/anims_jogador.py` (chamado no `build_addon.py`; grava `animations/olimpo_jogador.animation.json`,
  31 animações `animation.olimpo.jogador.*`). Classe `Mov(dur, loop, gate, olhar, cat)` com `chave(t, arma=(az,el),
  **ossos)`: chaves suaves (catmullrom), a cabeça compensa 85% da inclinação do corpo (você continua olhando para
  onde mira). `arma=(az, el)` = para onde a arma aponta (az 0 frente, +90 direita; el para cima): a conta `pulso()`
  gira o osso `rightItem` (pulso) para a lâmina apontar ali, e `_arco()` põe chaves no meio para a lâmina varrer em
  arco em vez de pular.
- Liga/desliga no Molang de cada canal: 3ª pessoa `(1 - v.is_first_person)`, 1ª pessoa `v.is_first_person`, e
  desliga montado, nadando, planando, dormindo, no inventário (paperdoll); andar/correr desligam também agachado,
  rastejando e fazendo emote. O passo sabe se a arma na mão é pesada (machado duplo, martelo, machados do jogo).
- Animações: passo (sempre ligado: passada um pouco mais curta e mais pesada, corpo sobe e desce sem tirar o pé do
  chão), corrida (inclina para frente, entra suave), pulo, queda (braços se equilibram), mergulho (pancada no chão:
  arma erguida com as duas mãos), pouso_leve, pouso_forte (agacha e levanta em 1 s), pancada; golpes por categoria
  (`COMBO`): espada = corte, volta, forte; haste (lança, tridentes, bidente) = estocada, estocada, investida;
  pesada (machado duplo, martelo, machados e maça do jogo) = pesado, pesado2, esmaga; foice = ceifa, ceifa2, esmaga;
  agachado = para_cima. Esquiva direita/esquerda/frente/trás, defesa (firma atrás do escudo). 1ª pessoa (`*_fp`):
  só um acompanhamento pequeno depois do balanço normal do jogo (o do jogo já sai da tela).
- Script `scripts/movimentos.js` (ligado no `combate.js`): o golpe toca no `playerSwingStart` (só Attack/None, não
  quebrando/colocando bloco), seguindo a conta do combo do combate quando acerta (`marcarGolpe`), senão a própria
  (janela 30 ticks); pulo ao sair do chão subindo, queda com vel.y < -0,55, pouso leve/forte pela velocidade
  mais forte da queda (< -0,3 / < -0,62); corrida quando começa a correr; passo toca 2 s depois de aparecer/renascer
  e de novo a cada 30 s (caso o jogo tenha limpado). Esquiva, defesa perfeita e pancada chamam `aoEsquivar`,
  `aoDefender`, `aoMergulho`/`aoImpacto` direto do `combate.js`.
- Decisões (avisar o usuário): espadas, machados, tridente e maça do Minecraft também ganham os golpes; a lança nova
  do Minecraft NÃO (ela já tem movimentos próprios no jogo); graveto/mão vazia não.
- Incertezas (não dá para testar o jogo de verdade aqui; o simulador usa as mesmas contas do jogo): a ordem em que o
  jogo soma as animações tocadas pelo script com as dele (o "segurando item" do jogo); a escala exata do
  `q.modified_move_speed` no Bedrock; 1ª pessoa pode atrasar 1 tick. Se algo ficar estranho no celular, os números
  estão todos no `anims_jogador.py`.
- Testes: `teste/test_movimentos.mjs` 64/64 (nomes existem no pacote, Molang só com consultas do jogo, parênteses,
  ossos, quando cada animação toca); mock agora tem `EntitySwingSource` e guarda as opções do `playAnimation`.
  Todas as outras suítes iguais a antes; tsc limpo; validador = v420 + só avisos informativos do arquivo novo
  (formato 1.8.0, igual às animações do jogo).
- Ferramentas da prévia: `viewer/movimentos/jogador/` (`sim_mov.html` antes/depois + 1ª pessoa, `grava_mov.cjs` grava
  o vídeo, `tune.cjs`/`fotos.cjs`/`mosaico.py` para ajustar poses, `dados_mov.py <saida> ` gera `data_mov.js`). Precisa
  do `data_jogador.js` do `viewer/armas/dados_jogador.py` e do three.min.js (não vão no repositório).
- Falta: monstros dos covis (#42), mini mapa (#38), armas dos 5 deuses do sorteio (#26). Montar a 2.3.0 só no fim,
  perguntando antes.

### Parte 4 — chefões dos covis (escolhas do usuário em 20/12; PRONTA e aprovada pelo vídeo em 20/12)
- Escolhas: os 4 chefões + reações "Tonto e furioso" e "Hidra com fogo". Vídeo de prévia antes de colocar no jogo.
- Hoje: cada um tem só o golpe simples de `gen/fisica.py` (`CFG[...]['golpe']`), tocado por `fisica.golpe()`.
- Plano (o que foi feito está em "Feito" logo abaixo): `gen/anims_covis.py` usando `Mov`/`mao()` de `anims_deuses.py` (BASE minotauro
  right_arm (-40,0,0) machado (60,0,0); ciclope right_arm (-10,0,8) martelo (190,0,-8)); pernas são filhas do corpo
  (desfazer a inclinação do corpo nelas). Ligar no `build_rp_entities.py` junto com `anims_deuses.anims`.
  - Combo (2,4 s, toca no `comecarCombo`): golpes em 0,90 / 1,40 / 1,80 s (laço de 2 em 2 ticks: +18, +28, +36).
  - Minotauro: golpe, combo (diagonal, volta, de cima com as duas mãos), investida 0,8 s (abaixa os chifres, raspa o
    casco) + carga (laço) + recupera (main.js: preparo 16 ticks, corre até +44), tonto 3,5 s (parede, 70 ticks),
    tonto_curto 1,5 s (defesa perfeita, 30 ticks), furia.
  - Medusa: golpe (garra), combo (garra direita, esquerda, giro com chicotada do rabo no 3º), olhar (segura a pose
    enquanto alguém olha) + olhar_fim, petrificar, furia, tonto_curto.
  - Hidra: golpe/golpe2/golpe3 (uma cabeça de cada vez, sorteio no fisica.golpe), cuspe (cospe 6 ticks depois),
    combo (cabeças 2+4, 3+5, todas), nasce4/nasce5 (pescoço cresce, controlador 'olimpo_reacao'), medo (fogo),
    furia, tonto_curto.
  - Ciclope: golpe, combo com o martelo (de lado, volta, de cima com as duas mãos), pisao (perna alta, bate em
    1,20 s = pisarEm +24), investida/carga/recupera (combate.js: preparo 20, 12 passos), arremesso (pega a pedra em
    0,30 s, solta em 0,75 s: a pedra do jogo é trocada por uma lançada da mão; osso novo `pedra_mao` no braço
    esquerdo, mostrado pela propriedade `olimpo:pedra_na_mao`, fora dos pedaços), furia, tonto_curto.
  - Script novo `scripts/movchefes.js` (controlador 'olimpo_acao', guarda o último movimento e até quando);
    fúria espera o chefão ficar livre; teste novo; prévia em vídeo com `viewer/movimentos/player.html`.
- Feito:
  - `gen/anims_covis.py`: os movimentos acima (Minotauro 8, Medusa 7, Hidra 10, Ciclope 9 + idle/andar), pernas
    filhas do corpo com o quadril baixando só pelas pernas apoiadas (`apoio='esq'` no pisão). O `build_addon.py` gera
    `scripts/movchefes_dados.js` (DURACAO em ticks, -1 = segura/laço; REACAO; QUADROS: pisão 24, pega a pedra 6,
    solta 15, cuspe 6). `build_rp_entities.py` põe os movimentos por cima do golpe da física nesses 4 chefões e cria
    o render controller do Ciclope (osso `pedra_mao` só com a propriedade `olimpo:pedra_na_mao`, do BP).
  - `scripts/movchefes.js`: `acao()` (controlador 'olimpo_acao'; os que seguram usam stopExpression '0'), `reacao()`
    ('olimpo_reacao'), `manter()` (Medusa encarando), `quandoLivre()` (fúria, com o grito grave do chefão),
    `ocupado()`/`ultima()`, `golpeChefe()` (fisica.golpe: Hidra sorteia a cabeça; no meio de combo/investida/pisão/
    petrificar/cuspe fica só o som). Vigia a cada 4 ticks: movimento que segura e ninguém renovou termina com
    recupera/olhar_fim (o chefão nunca fica preso numa pose).
  - Ligado em: `combate.js` (combo, investida/carga/recupera do Ciclope, tonto_curto da defesa perfeita), `main.js`
    (investida e tonto do Minotauro, olhar/olhar_fim/petrificar da Medusa, cuspe 6 ticks depois do começo e
    nasce4/nasce5/medo da Hidra, pisão do Ciclope, fúria; o chefão não começa poder novo nem combo no meio de um
    movimento) e `mobs.js` (a pedra do jogo, que sai do olho, some; o Ciclope faz o arremesso e a pedra nova sai da
    mão erguida em arco, com tag `olimpo_pedra_mao`; se o arremesso for cortado, não joga).
  - Sons: os mesmos de antes (Etapa 2) no momento do golpe; a prévia em vídeo é muda.
  - Testes: `teste/test_movchefes.mjs` 69/69 (movimentos existem no pacote com a duração certa, controladores,
    combo sem golpe solto por cima, investida com e sem parede, pisão, pedra pela mão, Medusa, Hidra, fúria, vigia);
    mock: `olimpo:pedra` também tem projétil. Todas as outras suítes iguais a antes; test_covis 236307/0; tsc limpo;
    validador igual ao v430.
  - Prévia: `previa/Previa-Chefoes-dos-Covis.mp4` (hoje x novo, 66 s), feita com `viewer/movimentos/covis/`
    (`dados_covis.py <RP> <saida.js>` gera o data_covis.js; `covis.html` + `grava_covis.cjs <pasta> 20`;
    `fotos.cjs`/`segs.cjs` para conferir). Precisa do three.min.js (`viewer/three.min.js`) e do data, que não vão no
    repositório.
- Falta: mini mapa (#38, perguntar o que mudar), armas dos 5 deuses do sorteio (#26, propor antes). Montar a 2.3.0 só
  no fim, perguntando antes.

## Mini mapa redondo (pedido de 21/12; prévia `previa/Mini-Mapa.png` aprovada, tamanho "um pouco maior")
- Escolhas do usuário (todas): templos novos no mapa, coordenadas e hora, mapa maior, mapa redondo com N/S/L/O.
- `gen/mini_mapa.py`: `ESCALA` 0,35 → **0,55** (primeiro 0,45; o usuário pediu "um pouco maior"); painel 200x240.
  Ícones novos (com o terreno embaixo, como os outros): `mar` (templinho azul com tridente), `submundo` (roxo com
  chama), `ceu` (branco com raio) e as setas `mseta*` (azul), `sseta*` (roxa), `useta*` (branca). Letras agora vão
  até a página EA. Página **EB** = peças soltas (`PECAS`): vazio, aro (conta dourada), N, S, L, O, sol, lua; as que
  têm canto transparente ganham um pontinho quase invisível (alfa 4) nos cantos de baixo, para o jogo não encolher a
  letra e o mapa ficar alinhado.
- `scripts/mapa.js`: o texto tem LADO+2 linhas de LADO+2 letras: dentro do círculo (raio 8,5) o terreno; a volta
  de fora que encosta no círculo = contas do aro; N em cima, S embaixo, O à esquerda, L à direita; o resto vazio.
  Só lê o terreno de dentro do círculo (230 leituras em vez de 306). Setas de lugares longe vão no último
  quadradinho de dentro do círculo na direção certa. Templos pelas chaves do mundo `olimpo:templo_mar` (mundo
  normal), `olimpo:templo_submundo` (Nether) e `olimpo:templo_ceu` (End), cada um só na sua dimensão. Rodapé:
  `X Y Z` + sol/lua (só no mundo normal; dia = hora < 12500 ou ≥ 23500) e depois as distâncias, duas por linha.
- Testes: `teste/test_mapa.mjs` 100/100 (formato redondo, aro, letras, posição, sol/lua, templos em cada dimensão,
  setas azuis/roxas/brancas). Prévia: `teste/cena_mapa.mjs` + `gen/prev_mapa.py <font> <cenas.json> <saida> 0.55`.
- Validador: só o aviso informativo PATHLENGTH das folhas de letras novas (igual às antigas).


## Armas dos 5 deuses do sorteio (aprovadas em 21/12; prévia `previa/Previa-Armas-dos-Deuses.mp4` com som, aprovada)
- Como ganhar: armadura completa do seu deus + segurar a relíquia + **5 Adamantes** na mochila → tocar no Altar do
  Olimpo (o principal). `armaduras_deuses.js`: `forjarArma(p, g)` (gasta os 5, dá a arma com descrição, trovão,
  bigorna, partículas e título "os deuses forjaram a sua arma"). Sem os 5: aviso "Traga 5 Adamantes...". Dica nova
  no altar (`main.js`).
- Regra: o poder de "usar" (botão direito) é só para os filhos do deus; o golpe e o efeito do golpe funcionam para
  todos. Para os outros aparece "Só os filhos de X usam o poder da Y. O golpe funciona para todos."
- Itens (`gen/build_bp_armas_deuses.py`, componente `olimpo:arma_deus`, raridade épica, brilho, recarga própria
  `minecraft:cooldown` por categoria `olimpo_<arma>`):

| Arma | Golpe | Poder (usar) | Recarga |
|---|---|---|---|
| Espada de Ares (11) | faz sangrar (1 de dano por segundo, 4 s) | Golpe Giratório: 9 (12 na força do lugar) em volta, 4 blocos, joga longe e sangra | 8 s |
| Lança de Atena (10) | estocada longa: acerta até 2,5 blocos atrás do alvo | arremessa: voa, acerta 14 (18), fica presa no bloco e **volta** para a mão (você pega) | 1,5 s depois de pegar |
| Caduceu de Hermes (7) | golpe duplo (segundo golpe de 3,5 depois de 11 ticks) | onda do sono: o primeiro monstro dorme 4 s (chefões 1,5 s); dormindo não ataca | 12 s |
| Arco de Prata de Ártemis (3) | — | flecha de prata sem gastar flecha: 8 de dano (×1,5 de noite / força do lugar, + encanto Força), atravessa 3 | 1 s |
| Lira de Apolo (4) | — | leque de música (90°, 8 blocos): 6 (9 de dia) e deixa tonto 3 s; amigos perto ganham Regeneração II 5 s | 6 s |

- Script `scripts/armas_deuses.js` (importado no `main.js`): efeitos sangrar/dormir/tonto num laço por tick
  (`passoEfeitos`); tonto erra 50% dos golpes, dormindo não acerta nada (`beforeEvents.entityHurt`). Lança e flecha
  são entidades voadoras (`olimpo:lanca_voadora`, `olimpo:flecha_prata`, modelos em `gen/arte_armas_deuses.py`,
  família `olimpo_efeito`), movidas pelo script com gravidade; a lança some da mão enquanto voa
  (`q.cooldown_time_remaining('olimpo_lanca_atena') > 1.6` no attachable). Dano de poder = `magic` (com quem bateu,
  para contar a morte); lança e flecha = `projectile`.
- Movimentos (`movimentos.js` → `tocarMovimento`): giro, arremesso/pegar, erguer o caduceu, puxar o arco, tocar a lira.
- Partículas novas (`gen/particulas.py`): rastro, gota, Zzz, estrela, nota, coração, ouro, prata. Efeitos nos
  monstros (`gen/anims_efeitos.py`): sono, sono curto, tonto.
- Sons feitos do zero (`gen/sons.py`, função `armas_deuses`, pasta `sons/armas/`, 14 eventos / 30 arquivos):
  giro, sangue, arremesso, acerto da lança, volta, pegar, golpe duplo, onda do sono, dormiu, puxar, soltar, crítico,
  lira (arpejos com corda dedilhada feita por harmônicos) e cura.
- Ícones 16x16 desenhados por código: `previa/Armas-dos-Deuses-icones.png`.
- Testes: `teste/test_armas_deuses.mjs` 98/98 (altar, regras, cada poder, efeitos, recargas, dicas). Todos os testes
  curtos passaram, e os grandes também (`test.mjs` EXIT 0, `test_covis.mjs` 236307 ok); `teste/test_movimentos.mjs` aceita `q.target_x_rotation` (o arco do Minecraft usa).
- Validador: só avisos informativos do mesmo tipo dos que já existiam (ícones em `item_texture.json`, brilho
  `enchanted_item_glint` nos attachables, versões de formato).
- Também entraram no repositório os sons do Zeus que faltavam (`sons/aguia`, `aguia_montaria`, `filhote_aguia`, `zeus`).
- Falta: montar a 2.3.0 (só no fim, perguntando antes). Poses em primeira pessoa do arco e da lira não foram
  conferidas no celular.

### Versão 2.3.0 — montada em 21/12: `pacotes/LendasDoOlimpo-2.3.0.mcaddon` (1490 arquivos, ~10 MB, mesmos UUIDs)
- Leva tudo desde a 2.2.0: armaduras e armas dos deuses, supremos, Hades, Poseidon, Zeus, Realismo 1–4, mini mapa redondo.
- Próximo (escolha do usuário em 21/12): 1) Missões dos deuses (dão Adamante) — mandar proposta antes; 2) Arena com
  ondas; 3) Barco grego. Conferir no celular as poses em primeira pessoa do arco e da lira.

## Depois da 2.3.0 — o que o usuário viu no celular (fotos de 21/12) e as escolhas dele
Pedidos: mapa "mais realista, sem esses bloquinhos" e "está travando" (era o mapa); "por que o martelo do Ciclope está
pra baixo?"; "Zeus no End?". Escolhas: "Mapa desenhado", "O mapa" (o travamento), "No ombro", "Manter a ordem e avisar".

### Mini mapa desenhado (prévia `previa/Previa-Mapa-Desenhado.png` APROVADA)
- **Como o celular desenha as nossas letras** (medido na foto 1640x720; GUI ≈ 2,995 px por unidade): cada célula das
  páginas glyph_E2+ (256x256, células 16x16) vira 16 unidades, mais 1 de espaço; a largura é a última coluna com cor
  + 1 + 1 (pixel de alfa 4 conta como cor). A altura da linha é só **10** unidades e a linha de baixo é desenhada
  por cima da de cima: por isso o mapa antigo ficava oval e listrado.
- `gen/mini_mapa.py` refeito: cada quadradinho usa só 9x10 no canto de cima da célula (desenhado até 11 de altura) →
  passo quadrado de 10x10. `LADO` 21, `BLOCOS` 2 (cada quadradinho = 2x2 blocos), `ESCALA` 0,5, `NV` 2 desenhos
  por tipo (variação). Terreno com desenho (copa de árvore com luz e sombra, ondinhas na água, lava, pedra rachada,
  tábuas, veio do mármore, plantação em fileiras, fungos do Nether…) em 3 tons (`TONS` 0,8/1,0/1,16 = altura).
  6 tipos novos: folhas_claras (bétula/azaleia), folhas_escuras (pinheiro/carvalho escuro/pálido), cerejeira,
  areia_vermelha, barro (mud), argila. Ícones desenhados 4x maiores e reduzidos (LANCZOS), maiores que antes.
  Letras: terreno `0xE200 + (t*3+tom)*NV + v`; ícone `0xE300 + i*NT + t`; peças na página EB (igual).
- **Duas camadas**: o mapa vai no título (chave `olimpomapa`) e um **fundo** só de terreno vai no subtítulo (chave
  `olimpofundo`), desenhado embaixo, 2 unidades para a esquerda, tapando o espaço de 1 unidade entre as letras.
  O HUD guarda cada camada (truque do property_bag + visibility_changed) e esconde a moldura do subtítulo do jogo
  quando o subtítulo tem a chave do fundo (a do título não muda).
- **Travamento**: `scripts/mapa.js` só redesenha quando muda o quadradinho, a dimensão ou a direção (conferido a cada
  2 ticks, `MAPA.olha`), e a cada `cada` (10) ticks no máximo para o resto; manda o texto só se mudou.
  `montarCamadas(p)` → `{mapa, fundo}`; `montarMapa` continua (só o mapa). `desenhoDe(cx,cz)` escolhe a variação.
- Testes: `teste/test_mapa.mjs` **118 ok** (camadas, posição/escala na tela, redesenho ao andar/virar, tipos novos).
  Prévia que imita o celular: `gen/prev_mapa.py` (classe `Fonte` mede a largura de cada letra, `desenha_camadas`)
  + `teste/cena_mapa.mjs` (agora com pinheiro, bétula e cerejeira). Reproduz o mapa oval antigo da foto.

### Zeus no End antes de vencer Hades
- A ordem continua (Hades → Zeus). `scripts/zeus.js` `avisoCeuFechado(p)`: ao entrar no End (playerDimensionChange,
  60 ticks depois) sem Zeus ter chegado e sem Hades vencido, mostra "O céu ainda está fechado" + mensagem dizendo
  para vencer Hades no Templo do Submundo (no Nether). Depois de vencer Hades não aparece mais.
  `teste/test_zeus.mjs` **113 ok**.

### Ciclope com o martelo no ombro (prévia `previa/Previa-Ciclope-Martelo-no-Ombro.mp4` APROVADA)
- `gen/models.py` ciclope(): o braço direito ganhou **cotovelo** (`right_arm` = braço, `right_forearm` = antebraço,
  pivô [-13.5, 36, 0]; o `martelo` agora é filho do antebraço). Descanso: `CICLOPE_BRACO` (-10,0,8),
  `CICLOPE_COTOVELO` (-70,0,0) → mão na frente do peito; `CICLOPE_REDE` -42,5 e `CICLOPE_LADO` 13 → o cabo passa
  por cima do ombro e a cabeça do martelo descansa logo atrás dele; `CICLOPE_CABO` 12 (antes 5: cabo mais comprido).
  Conta da pose: `gen/prev_ombro/solve.py`. `anims_deuses.arma(braco, rede, lado, cotovelo)` aceita o antebraço.
- `gen/anims_covis.py`: `AD.BASE['ciclope']` tem o antebraço dobrado; nos movimentos o `P` do bípede põe
  `right_forearm` (0,0,0) (estica o braço; as contas da arma contam com isso). Andando (`anims.py`, `'ombro': True`)
  o braço do martelo quase não balança (±4°).
- **Martelo sem entrar no chão**: `gen/checa_martelo.py` faz a conta dos ossos (igual à prévia) e dá o ponto mais
  baixo do martelo em cada quadro (`python3 checa_martelo.py <RP>`). `no_chao()` sobe o martelo de cada pose
  (2,5° por vez) até só encostar no piso, e `ciclope_no_chao()` sobe o piso de cada movimento até nenhum quadro,
  nem a curva entre as chaves, passar de -0,5 (pisos em `PISO_CICLOPE`: golpe 8,5, combo 10, pisão/fúria 5,5,
  arremesso/tonto 7, investida/carga/recupera 1). Investida e recupera ganharam uma chave do meio para o martelo
  passar por trás (e não pela frente, rodando para baixo). Conferido também no navegador (`gen/prev_ombro/mede.cjs`).
- Prévia: `gen/prev_ombro/` (ombro.html precisa de `three.min.js` (copiar do `viewer/`) e
  `data_ombro.js` de `dados_ombro.py <mcaddon antigo> <RP novo> data_ombro.js`).
- Testes: covis 236307, covis_jogo 163, movchefes 69, combate 86, mobs 31, nether 25 ok; validador igual (1092).

### Versão 2.3.1 — montada em 21/12: `pacotes/LendasDoOlimpo-2.3.1.mcaddon` (1490 arquivos, ~10 MB, mesmos UUIDs)
- Sobre a 2.3.0: mini mapa desenhado (e sem travar), aviso do céu fechado no End, Ciclope com o martelo no ombro.
- Próximo: 1) Missões dos deuses — mandar proposta e prévia antes; 2) Arena com ondas; 3) Barco grego.

## Missões dos deuses (pedido de 21/12) — escolhas do usuário; prévia `previa/Previa-Missoes-dos-Deuses.png`
- Onde: **no Altar do Olimpo** (tocar sem oferenda na mão abre a tela; o botão "Ajuda do altar" mostra as
  mensagens antigas de oferendas/armaduras). Entrega também no altar.
- Quantas: **sem limite**, uma por vez. Tipos: **caçar monstros** e **desafios e chefões** (sem "ir até um lugar"
  e sem "trazer itens"). Com o **Favor dos deuses**: títulos Herói (5), Semideus (15) e Lenda (30) e a relíquia
  recarrega mais rápido.
- Tela (ActionForm, @minecraft/server-ui): título "Missões de <deus>", fala do deus, Favor; 3 botões com ícone
  (fácil 1 Adamante + ouro; média 2 Adamantes + XP; difícil 3 Adamantes + prêmio raro). Progresso na barra de
  ação ("Missão de Ares: 7/10 hoplitas"); desafio "sem dano" zera se levar dano. Cumprida: título, raio de luz e
  som no altar, prêmio na mochila. Prévia feita com `gen/prev_missoes/` (fundo = foto do usuário + mapa novo).
- Proposta de missões por deus (fácil / média / difícil) — mandada junto com a prévia:
  Ares 10 hoplitas / 3 monstros sem levar dano / Minotauro; Atena 6 autômatos / 3 defesas perfeitas / Medusa;
  Hermes 6 harpias / 5 esquivas de golpes / Hidra; Ártemis 5 centauros / 5 monstros com flecha de longe / Ciclope;
  Apolo 8 mortos-vivos / 5 sombras / Hidra; Poseidon 6 tritões / 3 monstros dentro da água / Ceto;
  Zeus 8 harpias / 5 monstros com o raio da relíquia / Ciclope; Hades 8 sátiros / 5 guerreiros do Tártaro /
  Cérbero. Sem graça: deus sorteado.

### Missões dos deuses — construído (prévia aprovada; escolha extra: "Voltam para a missão")
- `scripts/missoes.js` (importado do main.js) e `scripts/eventos.js` (avisos `emitir`/`ouvir`, sem importar nada,
  para não dar laço de importação). Estado no jogador: `olimpo:missao` (JSON `{d, n, c, ok}`: deus, nível 0/1/2,
  quantos, pronta), `olimpo:favor` (missões cumpridas) e `olimpo:deus_missao` (deus sorteado de quem não tem graça;
  sorteio só entre os 5 do sorteio; quando ganha graça passa a valer o deus da graça).
- Altar (`tocarAltar` no main.js): sem oferenda na mão → `abrirMissoes(p, centro, ajudaAltar)`. Com a relíquia na mão
  continua a armadura/arma como antes. Toques com menos de 10 ticks são ignorados. Missão pronta: entrega direto
  (sem tela). Sem missão: tela "Missões de <deus>" (fala do deus + Favor) com 3 botões com ícone (espada de bronze,
  relíquia do deus, troféu do chefão) + "Ajuda do altar" (as 3 mensagens antigas, agora em `ajudaAltar`).
  Com missão: Continuar / Desistir (pergunta antes, MessageFormData) / Ajuda.
- Contagem (`world.afterEvents.entityDie`, crédito para o jogador do golpe/flecha): caçar por id (sátiros = satiro,
  satiro_bruto, satiro_morto) ou família undead (Apolo); "sem dano" (Ares) zera com dano de monstro/flecha/explosão/
  magia (queda não); flecha de longe = causa projectile e ≥ `LONGE_FLECHA` (10) blocos; na água = jogador ou monstro
  dentro da água; raio = `marcarRaio(p, m)` chamado no poder do Zeus (main.js, os 3 raios), vale 60 ticks.
  Defesa perfeita (`aparar`) e esquiva (os 2 lugares) no combate.js avisam `emitir('defesa'|'esquivou', p, monstro)`.
  Chefão: todo mundo com essa missão até 64 blocos (mesma dimensão) cumpre, e quem deu o último golpe também.
- Prêmios: fácil 1 Adamante + 8 ouro; média 2 Adamantes + 3 níveis; difícil 3 Adamantes + 5 níveis + 1 raro
  sorteado (4 espadas de poder, 4 anéis, maçã dourada encantada, totem). Entrega: título "Missão cumprida!" +
  "<deus> está orgulhoso de você", coluna de partículas de totem no altar, som.
- Favor: Herói 5 / Semideus 15 / Lenda 30 → `fatorFavor(p)` 0,9 / 0,8 / 0,7 multiplica a recarga da relíquia
  (`usarReliquia`). Novo título: mensagem + título na tela.
- **Revanche** (pergunta ao usuário: Ceto e Cérbero só aparecem 1 vez por mundo): com a missão difícil e o guardião
  já vencido, chegar a menos de 48 blocos do templo faz ele voltar (`acordarCeto/acordarGuarda(dim, t, true)`:
  evento `olimpo:revanche` → loot `ceto_revanche`/`cerbero_revanche`, sem filhote; tag `olimpo:revanche`). Só um
  por vez, 400 ticks entre um e outro; some se ninguém estiver a 96 blocos. `gen/build_bp.py` `revanche(mid)`.
- Mock: `Player.addLevels` (LOG `niveis`). `teste/test_missoes.mjs` **84 ok**. Validador: só +2 (as 2 loot novas).

## Arena com ondas (pedido de 21/12) — escolhas do usuário (prévia antes de construir)
- Versão: "Arena primeiro" (montar a próxima versão com as Missões + a Arena juntas).
- Lugar: **Coliseu novo** (um por mundo, aparece perto de onde o jogador anda, como os templos; vai para o mini mapa).
- Começar: **pagar com ouro** (no altar da arena).
- Ondas: o usuário pediu **20 ondas com 4 chefões** (ondas 5, 10, 15 e 20) e "cada onda fica mais difícil".
- Extras (todos): **prêmio a cada onda**, **plateia que torce**, **recorde no placar**, **armadilhas na arena**.

### Prévia da Arena (mandada em 21/12) — APROVADA
- Respostas: "Aprovado (Recomendado)", "Coroa e título (Recomendado)" (Coroa de Louros + título "Campeão da Arena" para quem vence a onda 20), plateia "Cerca de 32 (Recomendado)".
- Imagens: `previa/Previa-Arena-Coliseu.png`, `previa/Previa-Arena-Como-Funciona.png`, `previa/Previa-Arena-20-Ondas.png`.
- Código do Coliseu e das ondas: `scripts/arena.js` (ainda **não** ligado no `main.js`): `construirColiseu` (gerador, igual aos
  templos), elipse 16×11 de areia, pódio, arquibancada de mármore/arenito (anéis k), galeria, fachada com 3 andares de arcos e
  colunas, portão leste, 3 celas (oeste/norte/sul) com grades, camarote ao norte com toldo, alçapão 3×3 no meio (chefões sobem
  dali), 8 grades de bronze (armadilhas) com magma embaixo, `olimpo:altar_arena` (bloco novo, falta criar) e estela do placar.
  `ONDAS` (20 ondas: monstros, reforço v/f/r, armadilhas, prêmio), `PRECO_ARENA = 10`, `MAX_VIVOS = 8`, `DESCANSO = 8`.
- Ferramentas da prévia: `teste/preview_arena.mjs` (constrói no mundo de mentirinha → `viewer/coliseu_data.js`),
  `viewer/coliseu.html` (`?vista=fora|alto|dentro|portao|camarote|fachada|sul|altar|onda|chefe|vitoria`, `&cena=onda|chefe|vitoria`,
  `&plateia=32`, `&noite=1`), `viewer/dados_arena.py` (monstros → `coliseu_mobs.js`), `viewer/fotos_arena.cjs` (fotos),
  `viewer/arena_hud.html` + `viewer/fotos_arena_hud.cjs` (telas do jogo por cima das fotos), `viewer/arena_ondas.mjs`
  (tabela das ondas a partir de `ONDAS`; precisa do mock). Fotos saem em `viewer/fotos_arena/` (fora do git).
- Proposta junto: Coroa de Louros (só quem vence a onda 20) + título "Campeão da Arena"; ~32 espectadores (entidade nova
  com toga, braços para cima, sons de torcida feitos por código); placar com os 5 melhores; perde se morrer ou sair da areia.

### Arena com ondas — construída (21/12; testes `teste/test_arena.mjs` 102 ok) — empacotada na 2.4.0
- Ligada no `main.js` (`import { tocarAltarArena } from './arena.js'` + relíquia mirando o `olimpo:altar_arena`).
- **Onde aparece** (`procurarColiseu`, a cada 5 s, depois de 2 min de jogo; um por mundo, chave `olimpo:coliseu` =
  `{x, y, z, est}` com y = piso da areia, `est` = `construindo`/`pronto`): perto de quem anda na superfície, a 48-62 blocos,
  longe do spawn (96), Monte (170), Altar (90), covis (110) e Templo do Mar (120); desnível até 10, água até 12%, sem
  construções. Constrói aos pouquinhos (`runJob` + área carregada `olimpo_coliseu`) e avisa (título, coordenadas,
  trombeta e gongo). Se o jogo fechar no meio, termina quando alguém chega perto. Aparece no mini mapa (ícone `arena`,
  anel laranja; seta `aseta`).
- **Plateia**: 32 `olimpo:espectador` (6 roupas `olimpo:veste`, poses `olimpo:anima` 0 parado / 1 torce / 2 aplaude /
  3 vaia) só com jogador a até 90 blocos (somem acima de 130). Letreiros (`olimpo:letreiro`, sem modelo): placar
  (5 melhores, `olimpo:arena_recordes`) e altar (preço ou "Luta na arena!").
- **Altar**: tela `MessageFormData` (preço, 20 ondas, recorde, ouro na mochila, Campeão Nx); paga 10 lingotes (criativo
  de graça). Uma luta por vez; outros jogadores podem entrar na areia para ajudar.
- **Luta** (`passoLuta` a cada 5 tiques): descanso/contagem → título da onda + gongo → grades das celas abrem → sai 1
  monstro a cada 10 tiques, no máximo 8 vivos, celas se revezando; reforço (velocidade/força/resistência) e "Campeão"
  (onda 19). Chefões (5 Minotauro, 10 Medusa, 15 Hidra, 20 Ciclope furioso com `olimpo:furia` desde o começo) sobem pelo
  alçapão (16 passos) com a plateia gritando o nome (`coro`). Barra da arena (`olimpo:arena_marca`, boss bar): "Onda N de
  20 — X monstros". Monstro que foge (fora da areia/celas) volta.
- **Armadilhas** (`RITMO`): metade das 8 grades por vez; aviso com fumaça, chiado e "⚠ Cuidado!", depois fogo (onda 8+)
  ou fogo/lanças alternando (13+; lança = estalagmite por 1,5 s), mais rápidas na 17+. Não machucam a plateia.
- **Vencer a onda**: grades fecham, baú no meio (`BAU`, prêmios `PREMIOS_ARENA`: comum, bom, chefe1, ótimo, chefe2,
  chefe3, raro, final), recorde (`olimpo:arena_recorde` no jogador) e placar, plateia torce e joga pétalas
  (`olimpo:petala`). Onda 20 → Coroa de Louros (`olimpo:coroa_louros`, capacete) + título "Campeão da Arena"
  (`olimpo:campeao_arena` = vezes), mensagem para todos, 6 fogos.
- **Perder**: morrer, sair do jogo ou ficar fora da areia 3 s ("Volte para a areia!"). Plateia vaia; monstros somem.
- Sons novos (`sons/arena/`, 25 arquivos feitos por código: torcida, murmúrio, óóóh, vaia, aplauso, coro, gongo,
  trombeta, grade, alçapão, chiado, fogo, lanças). Conteúdo do pacote em `gen/arena_pacote.py` (espectador, marca,
  letreiro, Coroa, Altar da Arena).

### Versão 2.4.0 — montada em 21/12: `pacotes/LendasDoOlimpo-2.4.0.mcaddon` (1547 arquivos, ~11,6 MB, mesmos UUIDs)
- Resposta do usuário: "Montar a 2.4.0 agora (Recomendado)".
- Sobre a 2.3.1: Missões dos deuses (Altar do Olimpo, Favor e títulos, revanche da Ceto e do Cérbero) + Arena com ondas.
- Próximo: Barco grego — mandar proposta e prévia antes (usar as ideias de transportes abaixo).

### Versão 2.4.1 — SEM o mini mapa (21/12): `pacotes/LendasDoOlimpo-2.4.1.mcaddon` (1533 arquivos, ~10,9 MB, mesmos UUIDs)
- O usuário mandou foto do celular: o mapa desenhado aparecia só como um círculo verde listrado (só a camada de fundo,
  que vai no subtítulo; a camada de cima, que vai no título, com aro, N/S/L/O, ícones e coordenadas, não aparecia).
  Depois pediu: "Que tal retirar o mapa, dá mais emoção no jogo" / "Faz uma versão sem mapa e depois volta pro que tá
  fazendo". Resposta: "Tirar o mapa de vez (Recomendado)".
- O que mudou: `scripts/main.js` não importa mais `mapa.js`; `gen/build_addon.py` não chama `mini_mapa.build` (sem
  `ui/hud_screen.json` e sem `font/glyph_E2..EC`: o HUD do jogo fica o original) e não põe `mapa.js`/`mapa_dados.js` no
  pacote (`FORA_DO_PACOTE`); a mensagem do Coliseu não fala mais do mini mapa. `gen/mini_mapa.py`, `scripts/mapa.js` e
  `teste/test_mapa.mjs` ficam guardados (não rodam mais). Patch usado: `tirar_mapa.py` (no rascunho).
- Montada a partir da 2.4.0 (sem a mochila, que ainda está sendo feita). Testes: todos ok (test_zeus teve 1 falha de
  sorteio numa rodada; 3 rodadas seguidas 113 ok). Validador: 1789 itens, nenhum tipo novo de erro/aviso.
- Daqui para frente: sem mini mapa. Vilas gregas, porto e barco aparecem no mundo e se acham explorando (o que antes
  dizia "aparece no mini mapa" não vale mais).

## Barco grego (pedido de 21/12) — escolhas do usuário (prévia em imagens antes de construir)
- Barcos: "Trirreme grega (Recomendado)" (vela, remos que se mexem, esporão de bronze, 4 lugares) e "Argo, o navio que
  fala (Recomendado)" (a voz de Atena avisa monstros, tesouros e templos por perto). Não quis: Barco de Caronte, Navio de Teseu.
- Como pegar: "Porto grego no litoral (Recomendado)" — porto com cais e estaleiro aparece na beira do mar (como os
  templos, no mini mapa); lá monta o barco com madeira e ouro.
- Extras: "Física das ondas e vento (Recomendado)" (balança, vela enche, acelera aos poucos, curva devagar), "Esporão de
  bronze (Recomendado)" (bater de frente machuca e empurra, mais forte quanto mais rápido), "Piratas e monstros do mar".
  Não quis: balista.
- Outros transportes: "Só o barco agora (Recomendado)" — carruagens e voo ficam para depois.

### Prévia da Mochila (mandada em 21/12) — APROVADA ("Aprovado (Recomendado)", com a receita, a melhoria e agachar+pular)
- Imagens: `previa/Previa-Mochila.png` (3 tamanhos nas costas, aberta no chão, abertas lado a lado, ícones e receitas),
  `previa/Previa-Mochila-Como-Funciona.png` (tela de baú, guardar tudo, nas costas, só o dono, não perde ao morrer, melhorar).
- Modelos e ícones: `gen/mochila_pacote.py` (`modelo_costas`, `modelo_chao`, `icone`).
- Proposta nas imagens: Pequena = receita 6 couro + 2 barbante + 1 baú; Média = segurando 4 lingotes de ferro, tocar na
  Pequena aberta; Grande = segurando 4 lingotes de ouro, tocar na Média aberta. Nas costas = segunda mão; para abrir das
  costas: agachar e pular. Fecha sozinha ao se afastar ou usar de novo.
- Ferramentas: `viewer/mochila/` (copiar `three.min.js` e `comum_modelos.js` do `viewer/`; `python3 dados_mochila.py
  data_mochila.js`; `icones.js` = ícones do RP em base64; `node fotos.cjs costas lado chao abertas`; `node fotos_hud.cjs
  tela guardar dono morte melhorar costas`; montagem final com PIL).

## Ideias novas do usuário (21/12) — "Acabou as ideias, pode fazer as perguntas": respostas no fim desta seção
- Ordem combinada até agora: Mochila → Vilas gregas + Barco grego. Prévia da mochila ainda não começada.
- "Mais uma graça do semideus Kratos e as Lâminas do Caos": Kratos/Lâminas do Caos são de God of War (outra empresa) —
  não pode copiar. Proposto: semideus da mitologia de verdade (Héracles, Perseu ou Aquiles) com arma própria. Esperando
  a resposta e o resto das ideias.
- Perguntou se o Aquiles seria imortal (explicado: quase; ponto fraco no calcanhar). Depois: "Não precisa desses deuses aí"
  — graça de semideus DESCARTADA.
- Perguntou se as armas dos chefões vêm com poder (sim; 15% de chance, Cabeça da Medusa sempre). Ideia nova: "Os chefões
  da arena não [soltar as armas lendárias], ficaria chato; pode ser outras armas, tipo armas de bárbaros ou espartanos" →
  chefões da Arena NÃO soltam as armas lendárias; a Arena dá armas novas (espartanas/bárbaras). Detalhes a perguntar.
- "Coloca cada uma delas com um dano maior, de acordo com a onda a espada vem mais forte" → arma da Arena mais forte
  quanto mais alta a onda em que foi ganha (ideia: nível guardado na arma, dano extra no golpe, mostrado no texto da arma).
  Proposta mandada: Bronze (1-5, normal), Ferro (6-10, +2), Campeã (11-15, +4), Lendária da Arena (16-20, +6, brilho).
- "Pode fazer a bota com asas do Hermes pra qualquer jogador usar?" → Sandálias Aladas para qualquer graça (hoje só existem
  as botas da armadura de Hermes, presas à graça). Proposta: botas com corrida mais rápida, sem dano de queda, pulo duplo
  e voo curto com energia (menos que a graça de Hermes, para ela continuar especial). Como pegar: a perguntar.
- RESPOSTAS (21/12):
  - Armas da Arena: tipos "Espartanas" (lança comprida, espada curta, escudo redondo de bronze com Λ), "Bárbaras" (machado
    de guerra, clava com pregos, espada longa curva), "De gladiador" (tridente de gladiador, rede que prende monstros por
    alguns segundos), "De arremesso" (dardos e machadinhas); como ganhar "Nas ondas dos chefões (Recomendado)" (ondas 5,
    10, 15 e 20 sempre põem uma arma no baú, cada vez mais forte); força "4 níveis (Recomendado)" (Bronze 1-5 normal,
    Ferro 6-10 +2, Campeã 11-15 +4, Lendária da Arena 16-20 +6 e brilho); "Um golpe especial cada (Recomendado)" (ex.:
    lança jogada que volta, escudo com investida que empurra, machado que gira, clava que deixa tonto). Chefões da Arena
    deixam de soltar as armas lendárias.
  - Sandálias Aladas: "Receita com penas e ouro (Recomendado)" (penas, ouro e 1 Adamante, qualquer jogador); "Voo curto,
    5 segundos (Recomendado)" (barrinha de energia que recarrega no chão) + corrida rápida, pulo duplo, sem dano de queda.
  - Ordem: "As menores primeiro (Recomendado)": 1) Mochila, 2) armas da Arena + Sandálias, 3) Vilas gregas + Barco grego.
  - Versões: "Uma versão só no final" (não montar versão a cada parte; perguntar antes de montar a final).

## Mochila (ideia do usuário em 21/12: "guardar nossos itens sem abarrotar o inventário") — ANTES das Vilas + Barco
- Explicado: add-on não abre tela de baú direto de um item; a mochila usada aparece aberta no chão na frente, toca nela
  e abre a tela (igual baú); ao se afastar ou usar de novo, volta para o inventário com tudo dentro (itens guardados na
  própria mochila, mesmo encantados/com nome; vão junto se der a mochila para alguém).
- Respostas: "3 tamanhos (Recomendado)" (Pequena 9, Média 18, Grande 27; melhora com couro, ferro e ouro sem perder os
  itens), "Nas costas (Recomendado)" (na segunda mão aparece nas costas, couro com detalhes gregos), extras "Não perde ao
  morrer", "Guardar tudo de uma vez" (agachado + usar guarda o inventário menos a barra de baixo), "Só o dono abre"
  (não quis: cores), ordem "Mochila primeiro (Recomendado)".
- Perguntou se podia juntar um add-on de mochila de outra pessoa: explicado que pode ativar os dois no mesmo mundo (o
  nosso não mexe nos arquivos do jogador), mas não dá para colocar o trabalho de outro criador dentro do nosso.
  Escolheu "Fazer a nossa (Recomendado)" — prévia antes.

### Mochila — construída (21/12; `teste/test_mochila.mjs` 90 ok) — vai na próxima versão (2.5.0, "uma versão só no final")
- Pergunta nova: a tela de baú do jogo sempre tem 27 espaços → "Espaços com cadeado (Recomendado)": na Pequena os
  espaços 10-27 e na Média os 19-27 ficam com o item `olimpo:espaco_trancado` (cadeado, preso no lugar); ao melhorar
  os cadeados somem. Não mexe na tela do jogo (funciona junto com outro add-on de mochila).
- Pacote (`gen/mochila_pacote.py`): itens `olimpo:mochila_{pequena,media,grande}` (1 por espaço, segunda mão,
  componente `olimpo:mochila`), `olimpo:espaco_trancado` (fora do menu), entidade `olimpo:mochila_aberta` (inventário
  `minecart_chest` 27, não leva dano, não é empurrada, persistente, propriedade `olimpo:tamanho` 0-2 para o desenho),
  receita da Pequena `CSC/CBC/CSC` (C couro, S barbante, B baú). Visual: attachable de cada tamanho com 2 ossos:
  `costas` (binding `'body'`, coordenadas do corpo do jogador) e `mao` (binding na mão, mochila pendurada 75%);
  animação `mostrar`: costas só na segunda mão e fora da primeira pessoa, mão só na mão de usar; primeira pessoa em pé
  na mão (`POSE_MAO`, conferida no emulador `viewer/mochila/sim/`). Entidade no chão com o `modelo_chao` de cada tamanho.
- Script `scripts/mochila.js`:
  - Item: número `olimpo:mochila_id` + `olimpo:mochila_usados` (propriedades do item), `keepOnDeath`, texto com
    "N de M espaços usados". Aberta: item preso no lugar (`lockMode slot`) com "Aberta no chão".
  - Abrir: põe a entidade 1,6 bloco na frente (ou onde o jogador está, se for parede). Se já existe a estrutura
    `olimpo:mochila_<id>`, coloca a estrutura (a mochila volta com tudo, itens inteiros); se não, cria nova.
    Abertas ficam na chave do mundo `olimpo:mochilas_abertas` (marca antes de tirar da estrutura: nunca duplica).
  - Fechar (usar de novo, agachado + tocar, se afastar mais de 7 blocos, morrer, sair do jogo, dono em outra dimensão):
    leva a entidade para o alto da mesma coluna (y = máx - 1,5), guarda a estrutura (y máx-5 a máx-1, modo World),
    tira a entidade e solta o item. Um salvamento por vez. Se não conseguir salvar, a mochila volta para o chão.
  - Longe e não carregada (dono teleportou): área carregada `olimpo_mochila` (tickingAreaManager) até achar e fechar;
    desiste em 20 s e tenta depois. Lugar carregado e mochila sumida (/kill): volta como estava da última vez.
  - Só o dono (quem abriu) mexe: os outros recebem "Esta mochila é de X. Só o dono dela pode abrir." Dar a mochila
    para alguém = a pessoa vira dona (o que tem dentro vai junto).
  - Melhorar: tocar na aberta segurando 4 lingotes de ferro (Pequena → Média) ou 4 de ouro (Média → Grande); avisos
    para metal errado ou poucos lingotes; na Grande o lingote não faz nada (abre a tela). Título "A mochila cresceu!".
  - Agachado + usar: guarda o inventário (menos a barra de baixo, mochilas, cadeados e itens presos como relíquias) na
    mochila; fechada, ela abre escondida no alto, guarda e fecha sozinha.
  - Segunda mão: agachar e pular abre/fecha (vale também apertar agachar e pular em até 0,5 s).
  - Vigia (10 tiques): cadeados no lugar (o que estava em espaço trancado vai para um livre), mochila dentro de
    mochila volta para o dono, cadeados fora da mochila somem (inventário, segunda mão, cursor, chão); a cada 40
    tiques solta itens presos sem mochila aberta e guarda mochilas no chão que sobraram (mundo fechou no meio).
- Teste: `teste/test_mochila.mjs` (mock com `structureManager`, `caixa()`, cursor, `getEntity`, `heightRange`).
  Validador: nenhum tipo novo de erro/aviso. **Falta conferir no celular**: se tocar na entidade abre a tela de baú,
  se o binding `'body'` põe a mochila nas costas, se o `lockMode` funciona dentro da tela da mochila.

### Armas da Arena + Sandálias Aladas — prévia (21/12) APROVADA (armas e sandálias "Aprovado (Recomendado)"; baú "Sorteada, pode repetir")
- Imagens: `previa/Previa-Armas-da-Arena.jpg` (10 armas x 4 níveis, ícones, na mão), `Previa-Armas-da-Arena-Golpes.jpg`,
  `Previa-Sandalias-Aladas.jpg`. Modelos, poses e ícones em `gen/armas_arena_pacote.py`. Cenas em `viewer/arena_armas/` (emulador do jogador com fundo da Arena, monstros e efeitos).
- Níveis: onda 5 Bronze, 10 Ferro (+2), 15 Campeã (+4), 20 Lendária (+6 e brilho); arma sorteada entre as 10.
  Dano (Bronze): lança 7, espada 6, escudo 4, machado 7, clava 7, espada curva 7, tridente 7, rede 2, dardos 4,
  machadinha 6 (a Lendária chega a 13, igual às armas dos deuses).
- Golpes (descanso): lança voa 20 blocos e volta (6 s); espada investida de 5 blocos (5 s); escudo carga que empurra (7 s),
  na segunda mão tira 25% do dano; machado giro (7 s); clava tontos 2 s (8 s); espada curva sangra 5 s (6 s); tridente puxa
  de até 8 blocos (6 s); rede prende 3/4/5/6 s, chefão só lento (10 s); 3 dardos (3 s); machadinha ricocheteia (4 s).
- Escudo: com o braço abaixado o escudo do jogo fica deitado; como o nosso é redondo, o osso `disco` gira 90 graus para o
  Λ ficar em pé (agachado = 0). Lâminas de um lado só (machado, machadinha, espada curva) usam a pose `corte`.
- Sandálias: receita 4 penas + 4 ouros + 1 Adamante; +20% de velocidade, pulo duplo, sem dano de queda, voo de 5 s com
  barra que enche no chão; protegem como botas de ouro.

### Armas da Arena + Sandálias Aladas — construídas (21/12; `teste/test_armas_arena.mjs` 96 ok) — vão na 2.5.0
- Pacote (`gen/armas_arena_pacote.py`, ligado no `build_addon.py`): 40 itens `olimpo:arena_<arma>_<nivel>` (componente
  `olimpo:arma_arena`, categoria de descanso `olimpo_arena_<arma>`, consertam com o metal do nível), `olimpo:sandalias_aladas`,
  4 entidades de voo `olimpo:arena_{lanca,dardo,machadinha,rede}_voa` (propriedades `olimpo:nivel`, `incl`, `tremor` e, na
  rede, `tam`). A arma some da mão enquanto está no ar (o descanso do item fica maior que o normal até ela voltar).
- Script `scripts/armas_arena.js`: os 10 golpes. Lança, dardos e machadinha voam com peso, cravam e tremem na parede e voltam
  em arco; a rede abre no ar, vira por cima do monstro e ele se debate; chefão só fica lento. Dica na tela na primeira vez
  que segura cada arma.
- `scripts/sandalias.js` + `VOO.sandalias` em `armaduras_deuses.js`: o primeiro toque no pulo no ar é o pulo duplo, segurar é o
  voo. NÃO importar `armas_deuses.js` em `sandalias.js` (ciclo: `armaduras_deuses` → `sandalias` → `armas_deuses` quebra).
- Arena: o baú das ondas 5/10/15/20 leva 1 arma sorteada do nível (`PREMIOS` em `arena.js`); chefões da Arena nascem com o
  evento `olimpo:da_arena` (tabela `<chefe>_arena.json`, sem a arma lendária deles, que continua nos covis e templos).
- Escudo da Arena na segunda mão: -25% de dano e gasta o escudo (`main.js`). Machado e machadinha quebram a defesa do Hoplita.
- Movimentos novos do jogador (`gen/anims_jogador.py`, corpo + braço da tela `_fp`): bote, carga, corte_largo, giro_machado,
  puxao, lancar_rede, arremesso_curto, pulo_duplo, voar. **Correção que vale para todos os golpes antigos**: a cabeça tombava
  demais para trás no meio do golpe (a compensação somava em cima dela mesma em `Mov.json`); agora sempre olha para o alvo.
- Sons: `sons.py armas_arena` (15 sons, feitos por código). Partícula nova `pena`.
- Conferência no emulador: `viewer/arena_armas/sim.html` aceita `mov:[nome, tempo]`; lista em `viewer/arena_armas/movimentos.py`.
- Validador: nenhum tipo novo de erro/aviso. **Falta conferir no celular**: os golpes no toque de "usar", a arma sumir da mão
  enquanto voa, o pulo duplo e o voo das sandálias com o botão de pular.

## Vilas gregas (ideia do usuário em 21/12: "trocar os aldeões por plebeus ou pessoal de Esparta, trocar com eles,
## baús escondidos, vilas que aparecem normalmente pelo mundo") — JUNTO com o Barco grego (prévia antes de construir)
- Avisado: add-on não muda a geração das vilas do Minecraft; as vilas gregas são novas (aparecem como covis/templos,
  no mini mapa) e as vilas normais continuam.
- Aldeões: "Visual grego + gregos novos (Recomendado)" — todos os aldeões do Minecraft ficam com roupa grega (trocas
  iguais); nas vilas novas moram plebeus e espartanos com trocas gregas próprias.
- Tipos (todos): "Vila de plebeus" (casas brancas de telha vermelha, ágora, templo pequeno, poço, oliveiras e parreiras),
  "Cidade de Esparta" (muralha, quartel, guerreiros de capacete e escudo que treinam e defendem), "Vila do litoral"
  (pescadores, cais e o estaleiro do barco), "Atenas (cidade grande)" (rara: mercado grande, teatro, estátua de Atena).
- Extras (todos): "Baús escondidos" (debaixo do piso, fundo do poço, atrás de estátua), "Dracmas, moeda grega" (prata, no
  lugar das esmeraldas nas trocas gregas), "Espartanos defendem a vila" (lutam contra monstros e ajudam o jogador),
  "Mapas do tesouro" (alguns gregos vendem mapas para tesouro enterrado).
- Ordem: "Juntar os dois (Recomendado)" — o porto/estaleiro do Barco grego fica na Vila do litoral; uma prévia só com
  vilas + barco.

## Ideias de transportes gregos (mandadas pelo usuário em 21/12, para a etapa do Barco grego)
- Carruagens e bigas (de guerra), carruagens divinas puxadas pelo animal de cada deus (cavalos de vento de Zeus,
  hipocampos de Poseidon, cisnes de Apolo, cervos de Ártemis), animais de carga (bois, jumentos).
- Navios: Argo (navio dos Argonautas, que "fala" graças a Atena), Navio de Teseu (velas), Barco de Caronte (cruza
  os rios do Submundo; paga com óbolo).
- Voo: asas de Dédalo e Ícaro (penas e cera; derretem perto do calor), sandálias aladas de Hermes, cavalos alados.
  (Já existem: Asas de Pégaso, montaria de Águia, voo de Hermes/Zeus/Apolo pela armadura e graça.)

## Vilas gregas + Barco grego — PRÉVIA em imagens feita e APROVADA em 21/12 (vilas e barcos construídos; ver as seções seguintes)
- Imagens: `previa/Previa-Vila-{1-Plebeus,2-Esparta,3-Litoral,4-Atenas,5-Povo,6-Trocas-e-Segredos}.jpg` e
  `previa/Previa-Barco-{1-Os-Barcos,2-Como-Funciona}.jpg`.
- Plantas (blocos de verdade): `gen/vilas/plantas.js` + `plantas_pecas.js` (mudaram de pasta; o jogo e a prévia usam as mesmas). y=0 é o chão.
  Plebeus 4703 blocos (±27), Esparta 9972 (±36), Litoral 43408 (com mar; cais e estaleiro), Atenas 29016 (x -44..56, z -49..52).
  Blocos novos propostos: telha grega, toldo de barraca, estátuas, vaso, cestos.
- Modelos: `gen/models_povo.py` (8 aldeões com roupa grega, plebeus, espartanos, ateniense, piratas) e `gen/models_barcos.py`
  (Trirreme, Argo com Atena na proa, navio pirata, barquinho, Caríbdis).
- Refazer as fotos: em `viewer/vilas` com `three.min.js` (r149) e `comum_modelos.js` ao lado: `python3 tex_vilas.py`,
  `node exporta.mjs` (precisa de package.json `{"type":"module"}` só nesse passo), `python3 gente_dados.py`, `python3 icones.py`,
  `bash finais.sh 1..6`, `python3 paginas.py`, `node paginas.cjs`. Os caminhos apontam para a pasta de rascunho.
- Sugestões minhas mostradas na prévia (podem mudar): trocas em dracmas (tabela na imagem 6), Trirreme 64 madeiras + 12 ouros,
  Argo 96 madeiras + 24 ouros, esporão 2/5/10 corações conforme a velocidade, Caríbdis como monstro do mar (redemoinho que puxa).
- Avisado na prévia: a água do Minecraft continua plana; quem sobe, desce e balança é o barco.
- Respostas do usuário: Vilas "Aprovado (Recomendado)"; Barcos "Aprovado (Recomendado)"; Caríbdis "Sim, só como perigo" (puxa os
  barcos e some depois de um tempo; não dá para vencer); preços em dracmas "Estão bons (Recomendado)".

## Vilas gregas — CONSTRUÍDAS em 21/12 (entram na 2.5.0; ainda não testadas no celular)
- Arquivos: `gen/vilas/converte.mjs` (plantas → `scripts/vilas_dados.js`: blocos de verdade, estados para as 4 direções, juntos em
  caixas por pedaço de 16x16), `gen/vilas_blocos.py` (21 blocos novos), `gen/vilas_pacote.py` (povo, trocas, roupa dos aldeões, dracma,
  mapa), `scripts/vilas.js` (tudo que acontece no jogo), `teste/test_vilas.mjs`.
- Onde nascem: mundo dividido em regiões de 480 blocos; 68% têm vila de terra (56% plebeus, 27% Esparta, 17% Atenas), até 4 lugares
  tentados por região; bioma de campo/floresta/savana, terreno sem morro alto, pouca água, sem construção, longe do começo do mundo, Monte,
  altar, Coliseu, templo do mar e covis. Vila do Litoral: procura uma praia reta em volta do jogador (até uma por região, 70%).
  Constrói quando alguém chega a 150 blocos; a frente fica virada para quem chega. Se o jogo fechar no meio, continua de onde parou.
- Chão: plano dentro, 12 blocos de mistura com o terreno na borda; no litoral o mar só é cavado onde falta e os postes descem até o fundo.
- Moradores: 17 tipos `olimpo:povo_*`, 3 aparências cada (`olimpo:cor`), `olimpo:pose` (0 normal, 1 treino/trabalho, 2 luta, 3 sentado).
  Cada um sabe o seu posto (`olimpo:morador` = vila#número); quem morre volta no dia seguinte; quem se perde volta para o posto.
- Soldados: 40 a 80 de vida, atacam monstros e quem machucar o jogador perto da vila (etiqueta `olimpo_inimigo`, 30 s). Nunca jogadores.
  Treinam de dia, fazem guarda à noite. Explosão de monstro na vila machuca mas não quebra as casas (TNT do jogador quebra).
- Trocas: a tabela aprovada + 2 vendedores que faltavam nela (Mercador: 6 couros→1 dracma, vende telhas, cesto de frutas e floreiras;
  Mercadora: 12 lãs→1, vende toldos, parreira e estandarte). Reposição a cada 10 minutos. Construtor, crianças, ator e soldados só conversam.
- Baús escondidos: 3 / 2 / 1 / 2 por vila; aviso com a conta ao achar; todos achados = +6 dracmas. Mapa do tesouro: 180 a 380 blocos,
  seta e distância na barra, X vermelho no chão e baú 3 blocos embaixo (no mar, fica no fundo).
- Aldeões do Minecraft: só a roupa muda (8 roupas x 3 cores, pela profissão); bebês continuam como no jogo.
- Convivência: Coliseu, templo do mar e Monte não nascem em cima de vila (a Semente do Olimpo avisa e não gasta).
- Testado sem o jogo: as 4 vilas nas 4 direções iguais às plantas, bloco por bloco; moradores em pé; praia nos 4 lados do mar.
- Conferir no celular: aparência das vilas e da borda do terreno, velocidade da construção, tela de trocas, roupa dos aldeões (andando,
  dormindo), treino e luta dos espartanos, portas, vozes, mapa do tesouro na mão.

## Barco grego — CONSTRUÍDO em 21/12 (entra na 2.5.0; ainda não testado no celular)
- Arquivos: `gen/barcos_pacote.py` (corpo, assentos, movimentos, piratas, Caríbdis, itens, ícones), `gen/models_barcos.py` (o toldo ficou
  mais alto para não encostar na cabeça do capitão; +1 banco para ele), `scripts/barcos.js` (tudo que acontece no mar),
  `gen/sons.py` pasta `barco` (10 sons feitos por código), partículas `espuma`, `respingo` e `lasca`, `teste/test_barcos.mjs` (180 ok).
- Física (por script, a cada tick; o barco não tem gravidade, então fica boiando se o jogo fechar): rema (4,6 blocos/s), segurando para a
  frente 2 s a vela abre aos poucos (Trirreme ~10 blocos/s, Argo ~9); solta e desliza; para trás freia e dá ré. Curva começa e termina
  devagar e o casco inclina para fora. Vento muda de direção e força (a favor +24%, contra −24%; seta na barra). Ondas: calmo quase nada,
  chuva mais, tempestade em alto-mar muito mais. Bate em terra e cais sem atravessar; batida forte machuca o casco. A água continua plana.
- O lado do joystick é conferido vendo o jogador andar de lado a pé (se vier invertido, corrige sozinho).
- Vida do casco é do script (`olimpo:casco`): soco, flecha e explosão não estragam o barco do jogador. Só batida forte e a Caríbdis estragam.
  Remenda 2 a cada 5 s depois de 20 s sem apanhar. Se afundar, sobra 1/3 da madeira e do ouro.
- Esporão: 2 / 5 / 10 corações (Argo 80%); não machuca jogadores, gregos, aldeões, bichos domados. Navio pirata: umas 3 pancadas de vela cheia.
- Estaleiro: falar com o Construtor na Vila do Litoral abre o menu (64 madeiras + 12 ouros; 96 + 24; tora vale 4, com troco; criativo não
  paga). O barco aparece na água perto do cais; se não couber, vira item. Agachar + tocar no barco vazio guarda como item (com o nome e a vida);
  o item põe de volta na água. 3 barquinhos de pesca no cais (só remo, 2 lugares; o que sumir volta no outro dia).
- Argo: avisa Caríbdis, piratas, monstros, tesouro (mapas abertos e vilas com baú escondido) e templos/covis, com o rumo; não fala demais.
- Piratas: só em alto-mar, depois de 75 s navegando, no mínimo 8 min entre um navio e outro, nunca no Pacífico. Perseguem, encostam e pulam a
  bordo (até 2 juntos; capitão por último), o arqueiro atira do navio. Vencer: 12 a 20 dracmas, ouro, 40% mapa do tesouro, 30% diamante,
  direto na bolsa. Se todos fugirem 90 blocos ou passar 6 min, vão embora sem prêmio.
- Caríbdis: mar fundo, no mínimo 12 min entre uma e outra, dura 40 s; puxa girando (raio 30), machuca só no meio; vela cheia escapa. Sem prêmio.
- Conferir no celular: joystick (frente, lados), câmera de longe, altura de quem senta (jogador e pirata), remos e vela, curva e balanço,
  toque para embarcar e agachar + tocar para guardar, menu do estaleiro, luta com piratas sentado no barco, redemoinho, sons, travadas.

### Versão 2.5.0 — montada em 21/12: `pacotes/LendasDoOlimpo-2.5.0.mcaddon` (2152 arquivos, ~16,6 MB, mesmos UUIDs)
- Resposta do usuário: "Montar a 2.5.0 agora (Recomendado)".
- Sobre a 2.4.1: Mochila, armas da Arena, Sandálias Aladas, Vilas gregas e Barco grego. Nenhum item, bloco ou bicho da 2.4.1 saiu.
- Testes: os 29 passaram. Validador: 2614 itens, 0 erros (276 avisos, iguais aos da montagem anterior).
- Atenção: usar sempre uma pasta NOVA no `mct validate -o`; numa pasta que já tem relatório, ele mostra o resultado velho.
- Ainda não testada no celular: ver as listas "Conferir no celular" da Mochila, Armas/Sandálias, Vilas e Barco.
- Próximo: corrigir o que o usuário encontrar no celular.

## Primeiro teste da 2.5.0 no celular (22/12) — correções que entram na 2.5.1
- O usuário mandou 4 fotos (criativo): "Não consigo usar os poderes especiais em mobs?? E eu não tô conseguindo abrir a mochila".
- Funcionando nas fotos: Tridente (puxão), Rede (abre e cai), Machadinha (voa) e a Mochila Grande aberta no chão com o modelo certo.
- Golpes especiais: só pegavam na família `monster`. Respostas: "Monstros e animais (Recomendado)" e "Todas as armas (Recomendado)".
  - `scripts/alvos.js` (novo): `alvos(dim, loc, r)` = monstros + 43 animais do jogo e o Javali (hoglin não é `monster`). Protegidos: domado,
    com sela, na coleira, montado ou com nome; aldeões, povo das vilas, golens, jogadores, montarias dos deuses, barcos, mochila.
  - Usam `alvos`: 10 armas da Arena, armas dos 5 deuses, Bidente, Tridente de Poseidon, Raio Mestre, Machado, Martelo, Foice (agachado),
    Arco da Hidra (nuvem) e Cabeça da Medusa. Continuam só em monstros: graças e respingo do golpe comum (não derruba o rebanho).
  - O Dragão do End não é `monster`: os golpes especiais não pegam nele (igual a antes).
- Mochila: na foto não aparecia o botão de abrir. Causa provável (não confirmada): `minecraft:inventory` com `private: true`, que nenhum baú
  do jogo usa (a documentação antiga diz "só a entidade acessa"). Resposta: "Corrigir com tela reserva (Recomendado)".
  - Saiu o `private` e o `nameable` (o nome flutuando cobria a tela). O aviso "Só o dono dela pode abrir" continua dizendo de quem é.
  - Menu reserva (`menuReserva`): se a tela de baú não abrir em 10 tiques depois do toque (`entityContainerOpened`), ou se o toque virar
    pancada (`entityHitEntity`), aparece um menu: guardar o da mão, guardar tudo, tirar um, tirar tudo, fechar. Se a tela de baú já abriu
    uma vez para a pessoa, a pancada não abre menu.
  - Mochilas guardadas na 2.5.0 passam para uma entidade nova ao abrir (etiqueta `mochila2`), com os itens nos mesmos lugares.
- Testes: `teste/test_alvos.mjs` (novo, 438 ok), `teste/test_mochila.mjs` (106 ok).
- Conferir no celular: tocar na mochila abre a tela de baú (ou o menu); golpes em ovelha, vaca e galinha; bicho domado não se machuca.

### Versão 2.5.1 — montada em 22/12: `pacotes/LendasDoOlimpo-2.5.1.mcaddon` (2153 arquivos, ~16,6 MB, mesmos UUIDs)
- Resposta do usuário: "Montar a 2.5.1 agora (Recomendado)". Sobre a 2.5.0: só as correções acima. Testes: 30 passaram. Validador: 0 erros.
- `gen/geo.py`: a granulação das texturas usava o `hash()` do Python, que muda a cada execução; agora é fixa (`semente`, crc32) e duas
  montagens seguidas saem idênticas. Assim dá para comparar as versões arquivo por arquivo.
- Próximo: esperar o teste do usuário (mochila e golpes). Ideia guardada: bigas e carruagens.
