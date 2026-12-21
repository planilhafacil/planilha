// Testa o mini mapa desenhado: arquivos do pacote (letras e tela) e o script (mapa no título + fundo no subtítulo).
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, system, advance, LOG, ENTS, dim, Player, ItemStack, Entity, BLOCKS, TOPO, wdyn } = mc;
await import('./main.js');
const mapa = await import('./mapa.js');
const { CHAVE, FUNDO, LADO, BLOCOS, NV, TIPOS, ICONES, PECAS, TERRENO, ICONE, PAG_PECAS } = await import('./mapa_dados.js');
const NT = TIPOS.length;
const { titulo } = await import('./tela.js');
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: () => {} }, blockComponentRegistry: { registerCustomComponent: () => {} } });
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const MEIO = (LADO - 1) >> 1;

/** Lê o texto do mapa de volta. O mapa é redondo: LADO+2 linhas de LADO+2 letras (o aro em volta);
 *  grade = só o miolo LADO x LADO ({tipo, tom, icone}, ou {peca} fora do círculo). */
function decodifica(txt) {
  const linhas = txt.split('\n');
  const dec = (ch) => {
    const c = ch.charCodeAt(0);
    if (c >= TERRENO && c < TERRENO + NT * 3 * NV) { const k = Math.floor((c - TERRENO) / NV); return { tipo: TIPOS[Math.floor(k / 3)], tom: k % 3, desenho: (c - TERRENO) % NV }; }
    if (c >= ICONE && c < ICONE + ICONES.length * NT) return { tipo: TIPOS[(c - ICONE) % NT], icone: ICONES[Math.floor((c - ICONE) / NT)] };
    if (c >= PAG_PECAS && c < PAG_PECAS + PECAS.length) return { peca: PECAS[c - PAG_PECAS] };
    return { outro: ch };
  };
  const aro = linhas.slice(1, 3 + LADO).map((l) => [...l].map(dec));
  const grade = aro.slice(1, 1 + LADO).map((l) => l.slice(1, 1 + LADO));
  return { topo: linhas[0], aro, grade, rodape: linhas.slice(3 + LADO).join('\n') };
}
const dentro = (c, r) => (c - MEIO) ** 2 + (r - MEIO) ** 2 <= (MEIO + 0.5) ** 2;
const ultimoMapa = (nome = 'Teste') => { const t = LOG.filter((x) => x[0] === 'title' && x[1] === nome && String(x[2]).startsWith(CHAVE)).pop(); return t && t[2]; };
const ultimoFundo = (nome = 'Teste') => { const t = LOG.filter((x) => x[0] === 'title' && x[1] === nome && String(x[2]).startsWith(CHAVE)).pop(); return t && t[3]; };
/** quantas colunas o mapa inteiro precisa ler: o círculo + a linha de cima (só para o tom da primeira linha) */
let precisa = 0;
for (let r = -1; r < LADO; r++) for (let c = 0; c < LADO; c++) if (mapa.noCirculo(c, Math.max(0, r))) precisa++;

console.log('Arquivos do pacote');
const ADDON = process.env.ADDON || '../olimpo/addon';
const RP = `${ADDON}/LendasDoOlimpo_RP`;
for (const g of ['E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'EA', 'EB']) confere(`folha de letras glyph_${g}.png existe`, fs.existsSync(`${RP}/font/glyph_${g}.png`));
const tela = JSON.parse(fs.readFileSync(`${RP}/ui/hud_screen.json`, 'utf8'));
confere('tela: é do HUD (namespace hud)', tela.namespace === 'hud');
confere('tela: o mapa entra no painel principal sem trocar o resto', tela.root_panel.modifications[0].operation === 'insert_back'
  && Object.keys(tela.root_panel.modifications[0].value[0])[0] === 'olimpo_mini_mapa@hud.olimpo_mini_mapa' && !tela.root_panel.controls);
confere('tela: mapa e fundo do mesmo tamanho (letras em 0,5)', tela.olimpo_mapa_texto.font_scale_factor === 0.5 && tela.olimpo_fundo_texto.font_scale_factor === 0.5);
confere('tela: o fundo vai por baixo do mapa e 1 unidade para a esquerda (2 pixels da letra x 0,5)', tela.olimpo_fundo_texto.layer < tela.olimpo_mapa_texto.layer
  && tela.olimpo_fundo_texto.offset[0] === -1 && tela.olimpo_mapa_texto.offset[0] === 0);
confere('tela: mapa e fundo centralizados no mesmo ponto', tela.olimpo_fundo_texto.anchor_from === 'top_middle' && tela.olimpo_mapa_texto.anchor_from === 'top_middle');
{
  const fd = tela.olimpo_fundo_dados;
  confere('tela: guarda o último fundo (subtítulo com a palavra FUNDO)', fd.property_bag['#fundo_salvo'] === ''
    && fd.bindings.some((b) => b.binding_condition === 'visibility_changed' && b.binding_name === '#hud_subtitle_text_string' && b.binding_name_override === '#fundo_salvo')
    && tela.olimpo_fundo_texto.$olimpo_fundo === FUNDO && tela.olimpo_fundo_texto.bindings[0].source_property_name === '(#fundo_salvo - $olimpo_fundo)');
  const sub = tela.hud_title_text.controls.map((c) => Object.entries(c)[0]).find(([k]) => k === 'subtitle_frame')[1];
  confere('tela: o subtítulo do jogo também some quando ainda é o fundo do mapa', sub.$olimpo_fundo === FUNDO
    && sub.bindings.some((b) => b.target_property_name === '#visible' && b.source_property_name.includes('$olimpo_fundo') && b.source_property_name.includes('#hud_subtitle_text_string')));
  const tit = tela.hud_title_text.controls.map((c) => Object.entries(c)[0]).find(([k]) => k === 'title_frame')[1];
  confere('tela: um título de verdade aparece mesmo se o subtítulo guardado ainda for o fundo', !JSON.stringify(tit.bindings).includes('$olimpo_fundo'));
}
confere('tela: mapa no canto de cima, à direita', tela.olimpo_mini_mapa.anchor_from === 'top_right' && tela.olimpo_mini_mapa.anchor_to === 'top_right');
const dados = tela.olimpo_mapa_dados;
confere('tela: guarda o último mapa (property_bag + visibility_changed)', dados.property_bag['#mapa_salvo'] === ''
  && dados.bindings.some((b) => b.binding_condition === 'visibility_changed' && b.binding_name_override === '#mapa_salvo'));
confere('tela: o texto mostrado tira a palavra-chave', tela.olimpo_mapa_texto.bindings[0].source_property_name === '(#mapa_salvo - $olimpo_chave)'
  && tela.olimpo_mapa_texto.$olimpo_chave === CHAVE && tela.olimpo_mapa_texto.enable_profanity_filter === false);
const tt = tela.hud_title_text.controls;
confere('tela: o título normal some quando é o mapa (título e subtítulo)', tt.length === 2 && tt.every((c) => {
  const el = Object.values(c)[0]; return el.$olimpo_chave === CHAVE && el.bindings.some((b) => b.target_property_name === '#visible' && b.source_property_name.includes('$olimpo_chave'));
}));
confere('tela: o resto do título do jogo continua igual (fundo, texto, animação)', JSON.stringify(tt).includes('hud_tip_text_background') && JSON.stringify(tt).includes('#hud_subtitle_text_string'));

console.log('\nCores dos blocos');
const tipo = (id) => TIPOS[mapa.tipoDoBloco(id)];
for (const [id, esperado] of [['minecraft:grass_block', 'grama'], ['minecraft:short_grass', 'grama'], ['minecraft:water', 'agua'], ['minecraft:seagrass', 'agua'],
  ['minecraft:sand', 'areia'], ['minecraft:sandstone', 'areia'], ['minecraft:soul_sand', 'almas'], ['minecraft:red_sand', 'areia_vermelha'], ['minecraft:birch_leaves', 'folhas_claras'], ['minecraft:spruce_leaves', 'folhas_escuras'],
  ['minecraft:cherry_leaves', 'cerejeira'], ['minecraft:mud', 'barro'], ['minecraft:clay', 'argila'], ['minecraft:terracotta', 'terracota'], ['minecraft:oak_leaves', 'folhas'],
  ['minecraft:oak_log', 'madeira'], ['minecraft:stone_bricks', 'pedra'], ['minecraft:mossy_cobblestone', 'pedra'], ['minecraft:brick_block', 'terracota'],
  ['minecraft:netherrack', 'netherrack'], ['minecraft:nether_quartz_ore', 'netherrack'], ['minecraft:crimson_nylium', 'carmesim'], ['minecraft:warped_nylium', 'distorcido'],
  ['minecraft:snow_layer', 'neve'], ['minecraft:packed_ice', 'gelo'], ['minecraft:lava', 'lava'], ['minecraft:quartz_block', 'marmore'], ['minecraft:diamond_ore', 'pedra'],
  ['olimpo:altar_do_olimpo', 'ouro'], ['minecraft:dirt_path', 'caminho'], ['minecraft:wheat', 'plantacao'], ['minecraft:white_wool', 'marmore'], ['minecraft:end_stone', 'end']]) {
  confere(`${id} → ${esperado}`, tipo(id) === esperado, tipo(id));
}

console.log('\nMapa na superfície');
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
await espera(3);
const leitura1 = TOPO.n;
confere(`cada atualização lê no máximo 110 colunas (${leitura1} na primeira)`, leitura1 > 0 && leitura1 <= 112);
let m = ultimoMapa();
confere('o mapa vai como título com a palavra-chave', !!m);
let d = decodifica(m);
confere('começa pelo meio: a borda ainda está sendo lida', d.grade[MEIO][MEIO].icone === 'eu2' && d.grade[MEIO][0].tipo === 'vazio');
await espera(30);
m = ultimoMapa(); d = decodifica(m);
confere(`tem ${LADO + 2} linhas de ${LADO + 2} letras (o miolo e o aro)`, d.aro.length === LADO + 2 && d.aro.every((l) => l.length === LADO + 2), JSON.stringify(d.aro.map((l) => l.length)));
confere('redondo: dentro do círculo tem terreno, fora não', d.grade.every((l, r) => l.every((c, k) => dentro(k, r) ? !!c.tipo : c.peca === 'vazio' || c.peca === 'aro')));
confere('aro de contas douradas em volta do círculo', d.aro.flat().filter((c) => c.peca === 'aro').length >= 50);
confere('N em cima, S embaixo, O à esquerda, L à direita', d.topo === CHAVE && d.aro[0][MEIO + 1].peca === 'N' && d.aro[LADO + 1][MEIO + 1].peca === 'S'
  && d.aro[MEIO + 1][0].peca === 'O' && d.aro[MEIO + 1][LADO + 1].peca === 'L');
confere('embaixo: a sua posição (X Y Z) e o sol de dia', d.rodape.startsWith(`§fX 0 Y 65 Z 0 ${String.fromCharCode(PAG_PECAS + PECAS.indexOf('sol'))}`), JSON.stringify(d.rodape));
confere('covil de chefão: seta vermelha (ou ícone) no mapa e distância embaixo', d.grade.flat().some((c) => /^c(seta\d|ovil)$/.test(c.icone ?? '')) && /§cCovil: \d+/.test(d.rodape), JSON.stringify(d.rodape));
confere('chão plano de grama: tudo verde, mesmo tom', d.grade.flat().filter((c) => c.tipo && !c.icone).every((c) => c.tipo === 'grama' && c.tom === 1));
confere('você no meio (seta branca para o sul, olhando para +Z)', d.grade[MEIO][MEIO].icone === 'eu2' && d.grade[MEIO][MEIO].tipo === 'grama');
{
  // a segunda camada (fundo, no subtítulo): o mesmo terreno, sem ícones, aro nem rodapé
  const f = decodifica(ultimoFundo());
  confere('o fundo vai no subtítulo, com a palavra FUNDO', f.topo === FUNDO, JSON.stringify(f.topo));
  confere(`o fundo tem as mesmas ${LADO + 2} linhas de ${LADO + 2} letras`, f.aro.length === LADO + 2 && f.aro.every((l) => l.length === LADO + 2));
  confere('o fundo é só terreno: o mesmo tipo e tom de cada quadradinho do mapa, e vazio fora do círculo',
    f.grade.every((l, r) => l.every((c, k) => dentro(k, r) ? (c.tipo === d.grade[r][k].tipo && !c.icone && (d.grade[r][k].icone || c.tom === d.grade[r][k].tom)) : c.peca === 'vazio'))
    && f.aro.every((l, r) => l.every((c, k) => (r === 0 || k === 0 || r === LADO + 1 || k === LADO + 1) ? c.peca === 'vazio' : true)));
  confere('o fundo não tem rodapé', f.rodape === '');
  const ds = new Set(f.grade.flat().filter((c) => c.tipo).map((c) => c.desenho));
  confere('o terreno usa desenhos diferentes de um lugar para outro (não fica repetido)', ds.size === NV, JSON.stringify([...ds]));
}
const leituras = TOPO.n;
confere(`redondo: o mapa inteiro precisou de ${leituras} leituras (só o círculo, ${precisa})`, leituras >= precisa - 3 && leituras <= precisa + 10);
LOG.length = 0; TOPO.n = 0;
await espera(40);
confere('parado no mesmo lugar: não manda o mesmo mapa de novo', !LOG.some((x) => x[0] === 'title'));
confere(`parado: quase não lê o terreno (${TOPO.n} leituras)`, TOPO.n <= 20);

// lago a leste, morro ao norte
for (let x = 9; x <= 14; x++) for (let z = -2; z <= 2; z++) { BLOCKS.set(`${x},64,${z}`, 'minecraft:water'); for (let y = 58; y < 64; y++) BLOCKS.set(`${x},${y},${z}`, 'minecraft:water'); }
for (let x = -2; x <= 2; x++) for (let z = -14; z <= -9; z++) for (let y = 65; y <= 68; y++) BLOCKS.set(`${x},${y},${z}`, 'minecraft:stone');
p.setRotation({ x: 0, y: 180 });
system.run(() => {}); // nada
// força a leitura de novo (a memória vale 30 s): anda um pouquinho e volta
await espera(620);
m = ultimoMapa(); d = decodifica(m);
const celula = (bx, bz) => d.grade[Math.floor(bz / BLOCOS) + MEIO][Math.floor(bx / BLOCOS) + MEIO];
confere('lago fundo aparece azul escuro a leste', celula(10, 0).tipo === 'agua_funda', JSON.stringify(celula(10, 0)));
confere('morro de pedra ao norte', celula(0, -12).tipo === 'pedra', JSON.stringify(celula(0, -12)));
confere('a borda norte do morro fica mais clara (mais alta que o vizinho do norte)', celula(0, -14).tom === 2, JSON.stringify(celula(0, -14)));
confere('logo ao sul do morro fica mais escuro (mais baixo)', celula(0, -8).tom === 0, JSON.stringify(celula(0, -8)));
confere('em cima do morro, plano: tom normal', celula(0, -11).tom === 1, JSON.stringify(celula(0, -11)));
confere('olhando para o norte: seta para cima', d.grade[MEIO][MEIO].icone === 'eu6');

{
  // anda para o quadradinho do lado: redesenha na hora (sem esperar meio segundo)
  await espera(12);
  LOG.length = 0;
  p.location = { x: 2.5, y: 65, z: 0.5 };
  await espera(2);
  confere('mudou de quadradinho: o mapa redesenha na hora (em até 2 tiques)', LOG.some((x) => x[0] === 'title' && String(x[2]).startsWith(CHAVE)));
  LOG.length = 0;
  p.location = { x: 3.4, y: 65, z: 1.2 };
  await espera(4);
  confere('andou dentro do mesmo quadradinho: não redesenha à toa', !LOG.some((x) => x[0] === 'title'));
  LOG.length = 0;
  p.setRotation({ x: 0, y: 90 });
  await espera(2);
  confere('virou: a seta muda na hora', LOG.some((x) => x[0] === 'title' && decodifica(String(x[2])).grade[MEIO][MEIO].icone === 'eu4'));
  p.location = { x: 0.5, y: 65, z: 0.5 }; p.setRotation({ x: 0, y: 180 });
  await espera(12);
}
console.log('\nÍcones');
const mk = (id, x, z, fam) => { const e = new Entity(id, { x, y: 65, z }, dim); e.families = fam; ENTS.push(e); return e; };
const zumbi = mk('minecraft:zombie', 6.5, 0.5, ['zombie', 'undead', 'monster', 'mob']);
const cronos = mk('olimpo:cronos', -9.5, 6.5, ['cronos', 'olimpo_chefe', 'monster', 'mob']);
const pegaso = mk('olimpo:pegaso', 0.5, 12.5, ['pegaso', 'olimpo_montaria', 'mob']);
const vaca = mk('minecraft:cow', 3.5, 3.5, ['cow', 'mob']);
const longe = mk('minecraft:skeleton', 80.5, 0.5, ['skeleton', 'monster']);
const q = new Player('Amigo', { x: -3.5, y: 65, z: -3.5 }, dim); ENTS.push(q);
await espera(12);
m = ultimoMapa(); d = decodifica(m);
confere('monstro: ponto vermelho', celula(6.5, 0.5).icone === 'monstro');
confere('chefão (Cronos): caveira', celula(-9.5, 6.5).icone === 'chefe');
confere('montaria (Pégaso): ponto branco', celula(0.5, 12.5).icone === 'montaria');
confere('outro jogador: ponto azul', celula(-3.5, -3.5).icone === 'jogador');
confere('a vaca não aparece', !celula(3.5, 3.5).icone);
confere('o ícone fica em cima da cor do terreno', celula(6.5, 0.5).tipo === 'grama');
confere('o amigo também ganha o mapa dele', !!ultimoMapa('Amigo'));
for (const e of [zumbi, cronos, pegaso, vaca, longe]) e.remove();
q.remove();

console.log('\nMonte do Olimpo');
wdyn['olimpo:monte'] = JSON.stringify({ cx: 300, cz: 0, rot: 0, y0: 64, estado: 'pronto' });
await espera(110);
m = ultimoMapa(); d = decodifica(m);
confere('longe: seta dourada na borda da direita apontando para leste', d.grade[MEIO][LADO - 1].icone === 'seta0', JSON.stringify(d.grade[MEIO][LADO - 1]));
confere('a posição continua na primeira linha de baixo', /^§fX 0 Y 65 Z 0 ./.test(d.rodape));
confere('embaixo do mapa: a distância até o Monte', /\n§6Monte: 300(  §cCovil: \d+)?$/.test(d.rodape), JSON.stringify(d.rodape));
wdyn['olimpo:monte'] = JSON.stringify({ cx: -200, cz: -200 });
await espera(110);
d = decodifica(ultimoMapa());
{
  let onde;
  d.grade.forEach((l, r) => l.forEach((c, k) => { if (c.icone === 'seta5') onde = [k, r]; }));
  confere('Monte a noroeste: seta na borda de cima à esquerda (dentro do círculo)', !!onde && onde[0] < MEIO && onde[1] < MEIO && onde[0] === onde[1]
    && Math.hypot(onde[0] - MEIO, onde[1] - MEIO) >= MEIO - 1.5 && dentro(onde[0], onde[1]), JSON.stringify(onde));
}
wdyn['olimpo:monte'] = JSON.stringify({ cx: 15, cz: -6 });
await espera(110);
d = decodifica(ultimoMapa());
confere('perto: templo dourado no lugar do Monte', celula(15, -6).icone === 'templo');
delete wdyn['olimpo:monte'];
wdyn['olimpo:altar'] = JSON.stringify({ x: 0, y: 64, z: 200 });
await espera(110);
d = decodifica(ultimoMapa());
confere('mundo antigo (só a ruína do altar): seta para o sul', d.grade[LADO - 1][MEIO].icone === 'seta2');
delete wdyn['olimpo:altar'];

console.log('\nTemplos dos Três Grandes, coordenadas e hora');
wdyn['olimpo:templo_mar'] = JSON.stringify({ x: 15, y: 62, z: 9 });
wdyn['olimpo:templo_submundo'] = JSON.stringify({ x: 0, y: 70, z: -500 });
wdyn['olimpo:templo_ceu'] = JSON.stringify({ x: 500, y: 70, z: 0 });
await espera(110);
d = decodifica(ultimoMapa());
confere('Templo do Mar perto: templinho azul no lugar', celula(15, 9).icone === 'mar', JSON.stringify(celula(15, 9)));
confere('e a distância dele embaixo (azul)', /§bMar: 17/.test(d.rodape), JSON.stringify(d.rodape));
confere('no mundo normal não aparecem o Submundo nem o Céu', !/Submundo|Céu/.test(d.rodape) && !d.grade.flat().some((c) => /^(submundo|ceu|sseta\d|useta\d)$/.test(c.icone ?? '')));
wdyn['olimpo:templo_mar'] = JSON.stringify({ x: -400, y: 62, z: 0 });
await espera(110);
d = decodifica(ultimoMapa());
confere('Templo do Mar longe: seta azul na borda da esquerda', d.grade[MEIO][0].icone === 'mseta4', JSON.stringify(d.grade[MEIO][0]));
mc.world.hora = 18000;
await espera(110);
d = decodifica(ultimoMapa());
confere('de noite: a lua no lugar do sol', d.rodape.startsWith(`§fX 0 Y 65 Z 0 ${String.fromCharCode(PAG_PECAS + PECAS.indexOf('lua'))}`), JSON.stringify(d.rodape.slice(0, 30)));
mc.world.hora = 6000;
const dimId = dim.id;
dim.id = 'minecraft:nether';
await espera(110);
d = decodifica(ultimoMapa());
confere('no Nether: seta roxa para o Templo do Submundo (ao norte) e a distância', d.grade[0][MEIO].icone === 'sseta6' && /§dSubmundo: 50[01]/.test(d.rodape), JSON.stringify([d.grade[0][MEIO], d.rodape]));
confere('no Nether: sem sol nem lua, sem Mar nem Monte', /^§fX 0 Y 65 Z 0\n/.test(d.rodape + '\n') && !/Mar|Monte/.test(d.rodape), JSON.stringify(d.rodape));
dim.id = 'minecraft:the_end';
await espera(110);
d = decodifica(ultimoMapa());
confere('no End: seta branca para o Templo do Céu (a leste)', d.grade[MEIO][LADO - 1].icone === 'useta0' && /§fCéu: 50[01]/.test(d.rodape), JSON.stringify([d.grade[MEIO][LADO - 1], d.rodape]));
dim.id = dimId;
for (const k of ['olimpo:templo_mar', 'olimpo:templo_submundo', 'olimpo:templo_ceu']) delete wdyn[k];
await espera(110);

console.log('\nCaverna');
for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) BLOCKS.set(`${x},72,${z}`, 'minecraft:stone'); // teto
for (let x = 4; x <= 8; x++) for (let z = -1; z <= 1; z++) for (let y = 65; y <= 66; y++) BLOCKS.set(`${x},${y},${z}`, 'minecraft:stone'); // parede
await espera(12);
d = decodifica(ultimoMapa());
confere('debaixo do teto: vira mapa de caverna', mapa.modo(p) === 'c65');
confere('parede de pedra na altura dos pés aparece como parede', celula(6, 0).tipo === 'parede', JSON.stringify(celula(6, 0)));
confere('chão livre aparece com a cor do chão', celula(-6, 0).tipo === 'grama');
for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) BLOCKS.delete(`${x},72,${z}`);
for (let x = 4; x <= 8; x++) for (let z = -1; z <= 1; z++) for (let y = 65; y <= 66; y++) BLOCKS.delete(`${x},${y},${z}`);
await espera(12);
confere('saiu de baixo do teto: volta ao mapa normal', mapa.modo(p) === 's');

console.log('\nTítulos de verdade');
LOG.length = 0;
titulo(p, '§6O Titã Cronos despertou!', { stayDuration: 60, subtitle: '§fCorra!' });
p.setRotation({ x: 0, y: 90 });
await espera(40);
confere('enquanto um aviso está na tela, o mapa espera', !LOG.some((x) => x[0] === 'title' && String(x[2]).startsWith(CHAVE)));
await espera(60);
d = decodifica(ultimoMapa() ?? '');
confere('depois do aviso, o mapa volta (seta para oeste)', d.grade.length === LADO && d.grade[MEIO][MEIO].icone === 'eu4');

console.log('\nBússola');
const usar = (sneak, item = 'minecraft:compass') => { p.isSneaking = sneak; world.afterEvents.itemUse.fire({ source: p, itemStack: new ItemStack(item) }); };
LOG.length = 0;
usar(false);
confere('usar a bússola em pé não desliga', mapa.mapaLigado(p));
usar(true, 'minecraft:stick');
confere('agachado com outro item não desliga', mapa.mapaLigado(p));
usar(true);
confere('agachado + bússola: desliga', !mapa.mapaLigado(p) && LOG.some((x) => x[0] === 'actionbar' && /desligado/.test(x[2])));
usar(true);
confere('dois toques seguidos não ligam de novo na hora (trava)', !mapa.mapaLigado(p));
await espera(12);
const off = LOG.filter((x) => x[0] === 'title').pop();
confere('desligado: manda só a palavra-chave (mapa e fundo vazios)', off && off[2] === CHAVE && off[3] === FUNDO);
LOG.length = 0;
world.afterEvents.playerInteractWithBlock.fire({ player: p, itemStack: new ItemStack('minecraft:compass') });
confere('agachado + bússola num bloco: liga de novo', mapa.mapaLigado(p) && LOG.some((x) => x[0] === 'actionbar' && /ligado!/.test(x[2])));
await espera(12);
confere('ligado: o mapa volta', decodifica(ultimoMapa() ?? '').grade.length === LADO);
p.isSneaking = false;

console.log(`\n${ok} ok, ${falhou} falhou`);
process.exit(falhou ? 1 : 0);
