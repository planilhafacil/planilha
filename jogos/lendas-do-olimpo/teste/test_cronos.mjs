// Testa o Titã Cronos: oferenda (só no Altar do Monte), poderes, volta no tempo, derrota, Foice de Cronos e Ampulheta do Tempo.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, system, advance, LOG, ENTS, dim, Player, ItemStack, wdyn } = mc;
const comps = { item: {}, block: {} };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { comps.item[n] = c; } }, blockComponentRegistry: { registerCustomComponent: (n, c) => { comps.block[n] = c; } } });
const pega = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
function limpar() { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); LOG.length = 0; }
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
await espera(5); LOG.length = 0;

console.log('Arquivos do add-on');
const ADDON = process.env.ADDON || '../olimpo/addon';
const ler = (f) => JSON.parse(fs.readFileSync(`${ADDON}/${f}`, 'utf8'));
const rec = ler('LendasDoOlimpo_BP/recipes/oferenda_tita.json')['minecraft:recipe_shapeless'];
const ing = rec.ingredients.map((i) => i.item).sort();
confere('a Oferenda do Titã leva 1 item de cada um dos 6 chefões', JSON.stringify(ing) === JSON.stringify(['olimpo:cabeca_medusa', 'olimpo:chama_hades', 'olimpo:chifre_minotauro',
  'olimpo:dente_cerbero', 'olimpo:escama_hidra', 'olimpo:olho_ciclope']), JSON.stringify(ing));
const nomesLoot = (f) => ler(f).pools.filter((pl) => !pl.conditions).flatMap((pl) => pl.entries.map((e) => e.name));
confere('o Cérbero deixa cair o Dente (100%)', nomesLoot('LendasDoOlimpo_BP/loot_tables/entities/olimpo/cerbero.json').includes('olimpo:dente_cerbero'));
confere('o Hades deixa cair a Chama (100%)', nomesLoot('LendasDoOlimpo_BP/loot_tables/entities/olimpo/hades.json').includes('olimpo:chama_hades'));
const lc = nomesLoot('LendasDoOlimpo_BP/loot_tables/entities/olimpo/cronos.json');
confere('o Cronos deixa cair a Foice e a Ampulheta (100%)', lc.includes('olimpo:foice_cronos') && lc.includes('olimpo:ampulheta_tempo'), JSON.stringify(lc));
const ent = ler('LendasDoOlimpo_BP/entities/olimpo_cronos.json')['minecraft:entity'].components;
confere('o Cronos é gigante (5,4 blocos) e tem 600 de vida', ent['minecraft:collision_box'].height === 5.4 && ent['minecraft:health'].max === 600);
confere('a Foice é arma lendária com o poder do tempo', !!ler('LendasDoOlimpo_BP/items/foice_cronos.json')['minecraft:item'].components['olimpo:foice']);
confere('a Ampulheta tem recarga de 5 minutos', ler('LendasDoOlimpo_BP/items/ampulheta_tempo.json')['minecraft:item'].components['minecraft:cooldown'].duration === 300);

console.log('Altar do Monte do Olimpo');
world.setDynamicProperty('olimpo:altar', JSON.stringify({ x: 5, y: 64, z: 5 }));
world.setDynamicProperty('olimpo:arena', JSON.stringify({ x: 5.5, y: 65, z: 20.5 }));
limpar();
const tocar = async (pos) => { comps.block['olimpo:altar'].onPlayerInteract({ player: p, block: dim.getBlock(pos), dimension: dim, face: 'Up' }); await espera(3); };
p.slots[0] = new ItemStack('olimpo:oferenda_tita', 1); p.selectedSlotIndex = 0;
await tocar({ x: 100, y: 64, z: 100 }); await espera(80);
let l = pega(() => true);
confere('num altar qualquer o Cronos não desperta', !l.some((x) => x[0] === 'spawn' && x[1] === 'olimpo:cronos'));
confere('e avisa onde fica o Altar do Monte', l.some((x) => x[0] === 'msg' && /Altar do Monte do Olimpo: .*X 5, Y 64, Z 5/.test(x[2])), JSON.stringify(l.filter((x) => x[0] === 'msg')));
confere('não gasta a oferenda', p.slots[0] && p.slots[0].typeId === 'olimpo:oferenda_tita');
await tocar({ x: 5, y: 64, z: 5 }); await espera(80);
l = pega(() => true);
const spawn = l.find((x) => x[0] === 'spawn' && x[1] === 'olimpo:cronos');
confere('no Altar do Monte o Cronos desperta', !!spawn);
confere('aparece no meio do pátio (arena)', spawn && spawn[2] === 5.5 && spawn[4] === 20.5, JSON.stringify(spawn));
confere('gastou a oferenda', !p.slots[0]);
confere('aviso na tela', l.some((x) => x[0] === 'title' && /Titã Cronos despertou/.test(x[2])));
const cr = ENTS.find((e) => e.typeId === 'olimpo:cronos');
cr.hp.effectiveMax = 600; cr.hp.currentValue = 600;
await espera(40);
confere('fala ao chegar', pega(() => true).some((x) => x[0] === 'title' && /Cronos/.test(x[3] || '')));

console.log('Poderes do Cronos');
// giro da foice de perto
cr.location = { x: 0.5, y: 65, z: 4 };
p.location = { x: 0.5, y: 65, z: 0.5 };
await espera(150);
l = pega(() => true);
const lGiro = l;
confere('ergue a foice e avisa', l.some((x) => x[0] === 'actionbar' && /ergueu a foice/.test(x[2])));
confere('giro da foice: dano 10 e empurrão', l.some((x) => x[0] === 'damage' && x[1] === 'minecraft:player' && x[2] === 10 && x[4] === 'olimpo:cronos') &&
  l.some((x) => x[0] === 'knock' && x[1] === 'minecraft:player') && l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cronos.giro'));
confere('gira o corpo', cr.rot && cr.rot.y !== 0, JSON.stringify(cr.rot));
// parar o tempo
await espera(200);
l = lGiro.concat(pega(() => true));
confere('avisa que vai parar o tempo (tique-taque)', l.some((x) => x[0] === 'actionbar' && /parar o tempo/.test(x[2])) && l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cronos.tique'));
confere('o tempo para: o jogador não se mexe', l.some((x) => x[0] === 'perm' && x[3] === false) && l.some((x) => x[0] === 'title' && /O TEMPO PAROU/.test(x[2])));
confere('o sino do tempo toca', l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cronos.parar'));
confere('o jogador volta a se mexer depois', l.some((x) => x[0] === 'perm' && x[3] === true));
// areia do tempo de longe
cr.location = { x: 0.5, y: 65, z: 14 };
await espera(300);
l = pega(() => true);
confere('areia do tempo cai em volta do jogador', l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cronos.areia') &&
  l.some((x) => x[0] === 'damage' && x[1] === 'minecraft:player' && x[2] === 7 && x[3] === 'magic'));
confere('avisa para sair das marcas', l.some((x) => x[0] === 'actionbar' && /areia do tempo vai cair/.test(x[2])));
const areias = l.filter((x) => x[0] === 'damage' && x[1] === 'minecraft:player' && x[2] === 7);
confere('cada chuva machuca só uma vez', areias.length <= 2, String(areias.length));
// fúria e volta no tempo
cr.hp.currentValue = 290;
await espera(20);
l = pega(() => true);
confere('fúria com metade da vida', l.some((x) => x[0] === 'title' && /Cronos/.test(x[3] || '')) && cr.getDynamicProperty('olimpo:furia') === true);
cr.hp.currentValue = 150;
await espera(10);
l = pega(() => true);
confere('volta no tempo: recupera a vida', cr.hp.currentValue >= 360, String(cr.hp.currentValue));
confere('volta para onde estava antes', l.some((x) => x[0] === 'tp' && x[1] === 'olimpo:cronos'));
confere('aviso e som de volta no tempo', l.some((x) => x[0] === 'title' && /voltou no tempo/.test(x[2])) && l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cronos.volta'));
cr.hp.currentValue = 100;
await espera(10);
confere('só volta no tempo uma vez', cr.hp.currentValue === 100 && !pega(() => true).some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cronos.volta'));
world.afterEvents.entityDie.fire({ deadEntity: cr, damageSource: { cause: 'entityAttack', damagingEntity: p } });
await espera(80);
l = pega(() => true);
confere('derrota do Cronos', l.some((x) => x[0] === 'title' && /O Titã Cronos foi derrotado/.test(x[2])) && l.some((x) => x[0] === 'title' && /Meu tempo/.test(x[3] || '')));
cr.remove();

console.log('Foice de Cronos');
limpar();
const m1 = dim.spawnEntity('olimpo:hoplita', { x: 2, y: 65, z: 0.5 });
const m2 = dim.spawnEntity('olimpo:hoplita', { x: -2, y: 65, z: 2 });
const ch = dim.spawnEntity('olimpo:minotauro', { x: 0.5, y: 65, z: -3 });
LOG.length = 0;
const bater = async (alvo) => { comps.item['olimpo:foice'].onHitEntity({ attackingEntity: p, hitEntity: alvo, hadEffect: true }); await espera(2); };
p.isSneaking = false;
await bater(m1);
l = pega(() => true);
confere('cada golpe deixa o inimigo bem lento', l.some((x) => x[0] === 'effect' && x[1] === 'olimpo:hoplita' && x[2] === 'slowness' && x[4] === 3));
confere('sem agachar não para o tempo', !l.some((x) => x[0] === 'cooldown'));
p.isSneaking = true;
await bater(m1);
await espera(10);
l = pega(() => true);
confere('agachado: para o tempo dos monstros em volta', l.filter((x) => x[0] === 'effect' && x[1] === 'olimpo:hoplita' && x[2] === 'slowness' && x[4] === 10).length >= 2);
confere('os monstros ficam presos no lugar', l.some((x) => x[0] === 'tp' && x[1] === 'olimpo:hoplita'));
confere('o chefão só fica lento', l.some((x) => x[0] === 'effect' && x[1] === 'olimpo:minotauro' && x[2] === 'slowness' && x[4] === 2) && !l.some((x) => x[0] === 'tp' && x[1] === 'olimpo:minotauro'));
confere('recarga de 20 s', l.some((x) => x[0] === 'cooldown' && x[1] === 'olimpo_tempo' && x[2] === 400));
await bater(m2);
l = pega(() => true);
confere('na recarga não congela de novo', !l.some((x) => x[0] === 'cooldown') && l.some((x) => x[0] === 'actionbar' && /descansando/.test(x[2])));
await espera(80);
const n0 = LOG.filter((x) => x[0] === 'tp' && x[1] === 'olimpo:hoplita').length;
await espera(20);
confere('depois de 3 s os monstros se soltam', LOG.filter((x) => x[0] === 'tp' && x[1] === 'olimpo:hoplita').length === n0);
p.isSneaking = false;

console.log('Ampulheta do Tempo');
limpar();
world.hora = 6000;
comps.item['olimpo:ampulheta'].onUse({ source: p }); await espera(2);
l = pega(() => true);
confere('de dia, a ampulheta traz a noite', world.hora === 13000 && l.some((x) => x[0] === 'actionbar' && /trouxe a noite/.test(x[2])));
confere('recarga de 5 minutos', l.some((x) => x[0] === 'cooldown' && x[1] === 'olimpo_ampulheta' && x[2] === 6000));
comps.item['olimpo:ampulheta'].onUse({ source: p }); await espera(2);
l = pega(() => true);
confere('na recarga não troca de novo', world.hora === 13000 && l.some((x) => x[0] === 'actionbar' && /descansando/.test(x[2])));
const p2 = new Player('Outro', { x: 3, y: 65, z: 3 }, dim); ENTS.push(p2);
world.hora = 18000;
comps.item['olimpo:ampulheta'].onUse({ source: p2 }); await espera(2);
confere('de noite, a ampulheta traz o dia', world.hora === 1000);

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
