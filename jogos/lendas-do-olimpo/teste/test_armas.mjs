// Testa os poderes especiais das armas dos chefões.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BLOCKS } = mc;
const comps = { item: {}, block: {} };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { comps.item[n] = c; } }, blockComponentRegistry: { registerCustomComponent: (n, c) => { comps.block[n] = c; } } });
const pega = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
const tipos = (...t) => (l) => t.includes(l[0]);
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
function mob(id, x, y, z, fam = ['monster', 'mob']) { const e = new Entity(id, { x, y, z }, dim); e.families = fam; ENTS.push(e); return e; }
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: true });
for (let i = 0; i < 4000 && !world.getDynamicProperty('olimpo:altar'); i++) { advance(1); await new Promise((r) => setImmediate(r)); }
advance(20); LOG.length = 0;
p.location = { x: 400.5, y: 65, z: 400.5 }; p.view = { x: 0, y: 0, z: 1 };
p.setDynamicProperty('olimpo:graca', 'ares');

console.log('Machado: Onda de Terra');
const m1 = mob('olimpo:hoplita', 400.5, 65, 405.5);
const chefe = mob('olimpo:minotauro', 400.5, 65, 409.5, ['minotauro', 'olimpo_chefe', 'monster', 'mob']);
const atras = mob('olimpo:hoplita', 400.5, 65, 395.5);
p.slots[0] = new ItemStack('olimpo:machado_duplo');
advance(21);
confere('explica o poder na primeira vez que segura', pega(tipos('msg')).some((x) => String(x[2]).includes('Onda de Terra')));
comps.item['olimpo:machado_duplo'].onUse({ source: p, itemStack: p.slots[0] }); advance(1);
advance(20);
let l = pega(tipos('damage', 'knock', 'bloco', 'cooldown', 'cmd'));
const dano = (id) => l.filter((x) => x[0] === 'damage' && x[1] === id);
confere('acerta o monstro à frente (8 de dano)', dano('olimpo:hoplita').length === 1 && dano('olimpo:hoplita')[0][2] === 8, JSON.stringify(l.filter((x) => x[0] !== 'bloco')));
confere('joga para a frente e para cima', l.some((x) => x[0] === 'knock' && x[1] === 'olimpo:hoplita' && x[3] > 1 && x[4] === 0.6));
confere('chefão toma dano mas é pouco empurrado', dano('olimpo:minotauro').length === 1 && l.some((x) => x[0] === 'knock' && x[1] === 'olimpo:minotauro' && x[3] < 0.5));
confere('não acerta quem está atrás', l.filter((x) => x[0] === 'damage').length === 2);
const subiram = l.filter((x) => x[0] === 'bloco' && x[1] !== 'minecraft:air');
const voltaram = l.filter((x) => x[0] === 'bloco' && x[1] === 'minecraft:air');
confere('blocos sobem e depois voltam (não estraga o chão)', subiram.length >= 20 && voltaram.length === subiram.length && [...BLOCKS.entries()].filter(([k, v]) => k.endsWith(',65,' + k.split(',')[2]) && v !== 'minecraft:air' && +k.split(',')[2] > 400).length === 0, `${subiram.length}/${voltaram.length}`);
confere('recarga de 12 s', l.some((x) => x[0] === 'cooldown' && x[1] === 'olimpo_onda' && x[2] === 240));
comps.item['olimpo:machado_duplo'].onUse({ source: p, itemStack: p.slots[0] }); advance(2);
l = pega(tipos('damage', 'actionbar'));
confere('não usa de novo durante a recarga', !l.some((x) => x[0] === 'damage') && l.some((x) => String(x[2]).includes('descansando')));
for (const e of [m1, chefe, atras]) e.remove();

console.log('Martelo: Terremoto');
const perto = [mob('olimpo:centauro', 403.5, 65, 400.5), mob('olimpo:aracne', 400.5, 65, 397.5)];
const longe = mob('olimpo:sombra', 410.5, 65, 400.5);
p.slots[0] = new ItemStack('olimpo:martelo_ciclope');
advance(21); LOG.length = 0;
comps.item['olimpo:martelo'].onUse({ source: p, itemStack: p.slots[0] }); advance(2);
l = pega(tipos('damage', 'knock', 'effect', 'cmd', 'cooldown'));
confere('monstros em volta: dano, lentos e jogados longe', perto.every((m) => l.some((x) => x[0] === 'damage' && x[1] === m.typeId) && l.some((x) => x[0] === 'effect' && x[1] === m.typeId && x[2] === 'slowness') && l.some((x) => x[0] === 'knock' && x[1] === m.typeId)), JSON.stringify(l));
confere('quem está longe não é atingido', !l.some((x) => x[1] === 'olimpo:sombra'));
confere('tela treme', l.some((x) => x[0] === 'cmd' && String(x[1]).includes('camerashake')));
confere('recarga de 15 s', l.some((x) => x[0] === 'cooldown' && x[1] === 'olimpo_terremoto' && x[2] === 300));
for (const e of [...perto, longe]) e.remove();

console.log('Arco da Hidra: nuvem de veneno');
const alvoN = mob('olimpo:hoplita', 420.5, 65, 420.5);
const flecha = new Entity('minecraft:arrow', { x: 420.5, y: 65, z: 421 }, dim); flecha.addTag('olimpo_veneno'); ENTS.push(flecha);
world.afterEvents.projectileHitBlock.fire({ projectile: flecha, location: { x: 421, y: 65, z: 421 }, dimension: dim });
world.afterEvents.projectileHitBlock.fire({ projectile: flecha, location: { x: 421, y: 65, z: 421 }, dimension: dim });
advance(40);
l = pega(tipos('effect'));
confere('nuvem envenena monstros por perto', l.filter((x) => x[1] === 'olimpo:hoplita' && x[2] === 'poison').length >= 3, JSON.stringify(l));
confere('não envenena o jogador', !l.some((x) => x[1] === 'minecraft:player' && x[2] === 'poison'));
advance(100); LOG.length = 0; advance(30);
confere('nuvem acaba depois de uns 5 s', !pega(tipos('effect')).some((x) => x[1] === 'olimpo:hoplita'));
const normal = new Entity('minecraft:arrow', { x: 420.5, y: 65, z: 421 }, dim); ENTS.push(normal);
world.afterEvents.projectileHitBlock.fire({ projectile: normal, location: { x: 421, y: 65, z: 421 }, dimension: dim }); advance(15);
confere('flecha normal não faz nuvem', !pega(tipos('effect')).length);
alvoN.remove();

console.log('Égide: Reflexo de Atena');
const atk = mob('olimpo:hoplita', 401.5, 65, 400.5);
p.equip.Offhand = new ItemStack('olimpo:egide');
world.afterEvents.entityHurt.fire({ hurtEntity: p, damageSource: { cause: 'entityAttack', damagingEntity: atk }, damage: 10 });
l = pega(tipos('damage'));
confere('30% do dano volta para o monstro', l.some((x) => x[1] === 'olimpo:hoplita' && x[2] === 3 && x[3] === 'thorns'), JSON.stringify(l));
p.equip.Offhand = undefined;
world.afterEvents.entityHurt.fire({ hurtEntity: p, damageSource: { cause: 'entityAttack', damagingEntity: atk }, damage: 10 });
confere('sem a Égide não devolve', !pega(tipos('damage')).some((x) => x[1] === 'olimpo:hoplita'));

console.log(`\nresultado: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
