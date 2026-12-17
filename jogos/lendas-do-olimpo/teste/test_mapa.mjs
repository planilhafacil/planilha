// Testa o mini mapa de quadradinhos: arquivos do pacote (letras e tela) e o script.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, system, advance, LOG, ENTS, dim, Player, ItemStack, Entity, BLOCKS, TOPO, wdyn } = mc;
await import('./main.js');
const mapa = await import('./mapa.js');
const { CHAVE, LADO, TIPOS, ICONES } = await import('./mapa_dados.js');
const { titulo } = await import('./tela.js');
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: () => {} }, blockComponentRegistry: { registerCustomComponent: () => {} } });
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const MEIO = (LADO - 1) >> 1;

/** Lê o texto do mapa de volta: [{tipo, tom, icone}] por linha. */
function decodifica(txt) {
  const linhas = txt.split('\n');
  const grade = linhas.slice(1, 1 + LADO).map((l) => [...l].map((ch) => {
    const c = ch.charCodeAt(0);
    if (c >= 0xE200 && c < 0xE300) return { tipo: TIPOS[Math.floor((c - 0xE200) / 3)], tom: (c - 0xE200) % 3 };
    if (c >= 0xE300 && c < 0xE300 + ICONES.length * 32) return { tipo: TIPOS[(c - 0xE300) % 32], icone: ICONES[Math.floor((c - 0xE300) / 32)] };
    return { outro: ch };
  }));
  return { topo: linhas[0], grade, rodape: linhas.slice(1 + LADO).join('\n') };
}
const ultimoMapa = (nome = 'Teste') => { const t = LOG.filter((x) => x[0] === 'title' && x[1] === nome && String(x[2]).startsWith(CHAVE)).pop(); return t && t[2]; };

console.log('Arquivos do pacote');
const ADDON = process.env.ADDON || '../olimpo/addon';
const RP = `${ADDON}/LendasDoOlimpo_RP`;
for (const g of ['E2', 'E3', 'E4', 'E5']) confere(`folha de letras glyph_${g}.png existe`, fs.existsSync(`${RP}/font/glyph_${g}.png`));
const tela = JSON.parse(fs.readFileSync(`${RP}/ui/hud_screen.json`, 'utf8'));
confere('tela: é do HUD (namespace hud)', tela.namespace === 'hud');
confere('tela: o mapa entra no painel principal sem trocar o resto', tela.root_panel.modifications[0].operation === 'insert_back'
  && Object.keys(tela.root_panel.modifications[0].value[0])[0] === 'olimpo_mini_mapa@hud.olimpo_mini_mapa' && !tela.root_panel.controls);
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
  ['minecraft:sand', 'areia'], ['minecraft:sandstone', 'areia'], ['minecraft:soul_sand', 'almas'], ['minecraft:red_sand', 'terracota'], ['minecraft:oak_leaves', 'folhas'],
  ['minecraft:oak_log', 'madeira'], ['minecraft:stone_bricks', 'pedra'], ['minecraft:mossy_cobblestone', 'pedra'], ['minecraft:brick_block', 'terracota'],
  ['minecraft:netherrack', 'netherrack'], ['minecraft:nether_quartz_ore', 'netherrack'], ['minecraft:crimson_nylium', 'carmesim'], ['minecraft:warped_nylium', 'distorcido'],
  ['minecraft:snow_layer', 'neve'], ['minecraft:packed_ice', 'gelo'], ['minecraft:lava', 'lava'], ['minecraft:quartz_block', 'marmore'], ['minecraft:diamond_ore', 'pedra'],
  ['olimpo:altar_do_olimpo', 'ouro'], ['minecraft:dirt_path', 'caminho'], ['minecraft:wheat', 'plantacao'], ['minecraft:white_wool', 'marmore'], ['minecraft:end_stone', 'end']]) {
  confere(`${id} → ${esperado}`, tipo(id) === esperado, tipo(id));
}

console.log('\nMapa na superfície');
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
await espera(12);
const leitura1 = TOPO.n;
confere(`cada atualização lê no máximo 110 colunas (${leitura1} na primeira)`, leitura1 > 0 && leitura1 <= 112);
let m = ultimoMapa();
confere('o mapa vai como título com a palavra-chave', !!m);
let d = decodifica(m);
confere('começa pelo meio: os cantos ainda estão sendo lidos', d.grade[MEIO][MEIO].icone === 'eu2' && d.grade[0][0].tipo === 'vazio');
await espera(30);
m = ultimoMapa(); d = decodifica(m);
confere(`tem ${LADO} linhas de ${LADO} quadradinhos`, d.grade.length === LADO && d.grade.every((l) => l.length === LADO), JSON.stringify(d.grade.map((l) => l.length)));
confere('em cima, o N do norte', d.topo === CHAVE + '§l§6N§r');
confere('covil de chefão: seta vermelha (ou ícone) no mapa e distância embaixo', d.grade.flat().some((c) => /^c(seta\d|ovil)$/.test(c.icone ?? '')) && /§cCovil: \d+/.test(d.rodape), JSON.stringify(d.rodape));
confere('chão plano de grama: tudo verde, mesmo tom', d.grade.flat().filter((c) => !c.icone).every((c) => c.tipo === 'grama' && c.tom === 1));
confere('você no meio (seta branca para o sul, olhando para +Z)', d.grade[MEIO][MEIO].icone === 'eu2' && d.grade[MEIO][MEIO].tipo === 'grama');
confere('título escondido: sem subtítulo, some na hora', LOG.filter((x) => x[0] === 'title').every((x) => x[3] === ''));
const leituras = TOPO.n;
confere(`o mapa inteiro precisou de ${leituras} leituras (17 x 18 colunas)`, leituras >= 300 && leituras <= 320);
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
const celula = (bx, bz) => d.grade[Math.floor(bz / 3) + MEIO][Math.floor(bx / 3) + MEIO];
confere('lago fundo aparece azul escuro a leste', celula(10, 0).tipo === 'agua_funda', JSON.stringify(celula(10, 0)));
confere('morro de pedra ao norte', celula(0, -12).tipo === 'pedra', JSON.stringify(celula(0, -12)));
confere('a borda norte do morro fica mais clara (mais alta que o vizinho do norte)', celula(0, -14).tom === 2, JSON.stringify(celula(0, -14)));
confere('logo ao sul do morro fica mais escuro (mais baixo)', celula(0, -8).tom === 0, JSON.stringify(celula(0, -8)));
confere('em cima do morro, plano: tom normal', celula(0, -11).tom === 1, JSON.stringify(celula(0, -11)));
confere('olhando para o norte: seta para cima', d.grade[MEIO][MEIO].icone === 'eu6');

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
confere('embaixo do mapa: a distância até o Monte', /§6Monte: 300(  §cCovil: \d+)?$/.test(d.rodape), JSON.stringify(d.rodape));
wdyn['olimpo:monte'] = JSON.stringify({ cx: -200, cz: -200 });
await espera(110);
d = decodifica(ultimoMapa());
confere('Monte a noroeste: seta no canto de cima à esquerda', d.grade[0][0].icone === 'seta5', JSON.stringify(d.grade[0][0]));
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
confere('desligado: manda só a palavra-chave (mapa vazio)', off && off[2] === CHAVE);
LOG.length = 0;
world.afterEvents.playerInteractWithBlock.fire({ player: p, itemStack: new ItemStack('minecraft:compass') });
confere('agachado + bússola num bloco: liga de novo', mapa.mapaLigado(p) && LOG.some((x) => x[0] === 'actionbar' && /ligado!/.test(x[2])));
await espera(12);
confere('ligado: o mapa volta', decodifica(ultimoMapa() ?? '').grade.length === LADO);
p.isSneaking = false;

console.log(`\n${ok} ok, ${falhou} falhou`);
process.exit(falhou ? 1 : 0);
