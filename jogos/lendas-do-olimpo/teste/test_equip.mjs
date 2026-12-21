// Testa espadas de poder, anéis, bônus das armaduras, Hoplitas armados e o raio do altar.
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
function mob(id, x, y, z) { const e = new Entity(id, { x, y, z }, dim); e.families = ['monster', 'mob']; ENTS.push(e); return e; }
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: true });
for (let i = 0; i < 4000 && !world.getDynamicProperty('olimpo:altar'); i++) { advance(1); await new Promise((r) => setImmediate(r)); }
advance(20); LOG.length = 0;
p.location = { x: 300.5, y: 65, z: 300.5 };

console.log('Espadas');
confere('componente registrado', !!comps.item['olimpo:espada_poder']);
const alvo = mob('olimpo:centauro', 301.5, 65, 300.5);
const golpe = (id) => { comps.item['olimpo:espada_poder'].onHitEntity({ attackingEntity: p, hitEntity: alvo, itemStack: new ItemStack(id), hadEffect: true }); advance(1); };
golpe('olimpo:espada_fogo');
confere('Fogo bota fogo', pega(tipos('fogo')).some((x) => x[1] === 'olimpo:centauro' && x[2] === 4));
golpe('olimpo:espada_gelo');
confere('Gelo deixa lento', pega(tipos('effect')).some((x) => x[2] === 'slowness' && x[4] === 1));
golpe('olimpo:espada_veneno');
confere('Veneno envenena', pega(tipos('effect')).some((x) => x[2] === 'poison'));
const rnd = Math.random; Math.random = () => 0.1;
golpe('olimpo:espada_raio');
let l = pega(tipos('damage', 'spawn'));
confere('Raio dá dano elétrico (sem raio de verdade)', l.some((x) => x[0] === 'damage' && x[2] === 4 && x[3] === 'lightning') && !l.some((x) => x[0] === 'spawn' && x[1] === 'minecraft:lightning_bolt'), JSON.stringify(l));
golpe('olimpo:espada_raio');
confere('Raio tem recarga', !pega(tipos('damage')).length);
Math.random = rnd;
alvo.remove(); LOG.length = 0;

console.log('Anéis');
p.setDynamicProperty('olimpo:graca', 'ares'); p.effects = []; advance(4); LOG.length = 0;
p.equip.Offhand = new ItemStack('olimpo:anel_coruja'); advance(6);
confere('Coruja: visão noturna', p.effects.some((x) => x[0] === 'night_vision'));
p.equip.Offhand = new ItemStack('olimpo:anel_mar'); advance(6);
l = pega(tipos('tira', 'effect'));
confere('trocar de anel tira o efeito antigo e põe o novo', l.some((x) => x[0] === 'tira' && x[2] === 'night_vision') && l.some((x) => x[2] === 'water_breathing'), JSON.stringify(l));
p.equip.Offhand = new ItemStack('olimpo:anel_chama'); advance(6);
confere('Chama: imune a fogo', pega(tipos('effect')).some((x) => x[2] === 'fire_resistance'));
p.equip.Offhand = new ItemStack('olimpo:anel_vento'); advance(6);
confere('Vento: pula mais alto', pega(tipos('effect')).some((x) => x[2] === 'jump_boost' && x[4] === 1));
p.vel = { x: 0, y: -0.9, z: 0 }; advance(6); p.vel = undefined;
confere('Vento: cai devagar em queda grande', pega(tipos('effect')).some((x) => x[2] === 'slow_falling'));
let ev = { hurtEntity: p, damageSource: { cause: 'fall' }, damage: 6, cancel: false }; world.beforeEvents.entityHurt.fire(ev);
confere('Vento: sem dano de queda', ev.cancel === true);
p.equip.Offhand = undefined; advance(6);
ev = { hurtEntity: p, damageSource: { cause: 'fall' }, damage: 6, cancel: false }; world.beforeEvents.entityHurt.fire(ev);
confere('sem anel volta a ter dano de queda', ev.cancel === false);
LOG.length = 0;

console.log('Armaduras');
const vestir = (mat) => { for (const [s, pe] of [['Head', 'capacete'], ['Chest', 'peitoral'], ['Legs', 'calcas'], ['Feet', 'botas']]) p.equip[s] = new ItemStack(`olimpo:${pe}_${mat}`); };
vestir('ouro'); advance(6);
confere('Ouro Celestial: velocidade', pega(tipos('effect')).some((x) => x[2] === 'speed'));
for (const ef of ['darkness', 'weakness', 'poison']) { const e2 = { entity: p, effectType: ef, cancel: false }; world.beforeEvents.effectAdd.fire(e2); confere(`Ouro Celestial: ${ef} ${ef === 'poison' ? 'continua' : 'bloqueado'}`, e2.cancel === (ef !== 'poison')); }
p.equip.Feet = new ItemStack('olimpo:botas_bronze'); advance(6);
confere('armadura misturada não dá bônus', !pega(tipos('effect')).some((x) => x[2] === 'speed'));
vestir('adamante'); advance(6);
confere('Adamante: resistência', pega(tipos('effect')).some((x) => x[2] === 'resistance'));
for (const s of ['Head', 'Chest', 'Legs', 'Feet']) p.equip[s] = undefined;
LOG.length = 0;

console.log('Hoplitas armados');
Math.random = () => 0.05;
const h = dim.spawnEntity('olimpo:hoplita', { x: 302.5, y: 65, z: 300.5 });
Math.random = rnd;
const poder = h.getDynamicProperty('olimpo:espada');
confere('10% nascem com espada', ['fogo', 'gelo', 'raio', 'veneno'].includes(poder), String(poder));
h.setDynamicProperty('olimpo:espada', 'veneno');
world.afterEvents.entityHurt.fire({ hurtEntity: p, damageSource: { cause: 'entityAttack', damagingEntity: h }, damage: 4 });
confere('golpe do Hoplita usa o poder', pega(tipos('effect')).some((x) => x[1] === 'minecraft:player' && x[2] === 'poison'));
Math.random = () => 0.5;
const h2 = dim.spawnEntity('olimpo:hoplita', { x: 302.5, y: 65, z: 300.5 });
Math.random = rnd;
confere('90% nascem sem espada', h2.getDynamicProperty('olimpo:espada') === undefined);
Math.random = () => 0.05;
world.afterEvents.entityDie.fire({ deadEntity: h, damageSource: { cause: 'entityAttack', damagingEntity: p } });
Math.random = rnd;
confere('deixa a espada cair (8%)', pega(tipos('item')).some((x) => x[1] === 'olimpo:espada_veneno'));
LOG.length = 0;

console.log('Raio do altar');
p.location = { x: 0.5, y: 88, z: 58.5 };
const pos = JSON.parse(world.getDynamicProperty('olimpo:altar'));
const arena = JSON.parse(world.getDynamicProperty('olimpo:arena'));
p.slots[0] = new ItemStack('olimpo:oferenda_pantano', 1);
comps.block['olimpo:altar'].onPlayerInteract({ player: p, block: dim.getBlock(pos), dimension: dim, face: 'Up' });
advance(3);
// o raio deixou fogo no chão
for (const [dx, dz] of [[0, 0], [1, 0], [-2, 1]]) BLOCKS.set(`${Math.floor(arena.x) + dx},${Math.floor(arena.y)},${Math.floor(arena.z) + dz}`, 'minecraft:fire');
advance(60);
const fogoSobrou = [...BLOCKS.entries()].filter(([k, v]) => v === 'minecraft:fire');
confere('fogo do chão apagado', fogoSobrou.length === 0, JSON.stringify(fogoSobrou));
advance(10);
const hidra = ENTS.find((e) => e.typeId === 'olimpo:hidra');
confere('Hidra nasceu', !!hidra);
confere('chefão é apagado nos primeiros segundos', pega(tipos('apaga')).some((x) => x[1] === 'olimpo:hidra'));
for (const c of ['fire', 'fireTick', 'lightning']) { const e3 = { hurtEntity: hidra, damageSource: { cause: c }, damage: 5, cancel: false }; world.beforeEvents.entityHurt.fire(e3); confere(`sem dano de ${c} no começo`, e3.cancel === true); }
advance(110);
const e4 = { hurtEntity: hidra, damageSource: { cause: 'fireTick' }, damage: 5, cancel: false }; world.beforeEvents.entityHurt.fire(e4);
confere('depois de 5 s o fogo volta a funcionar (para usar contra a Hidra)', e4.cancel === false);

console.log(`\nresultado: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
