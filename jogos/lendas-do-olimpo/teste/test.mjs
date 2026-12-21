import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BLOCKS } = mc;
const comps = { item: {}, block: {} };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { comps.item[n] = c; } }, blockComponentRegistry: { registerCustomComponent: (n, c) => { comps.block[n] = c; } } });
console.log('componentes:', Object.keys(comps.item), Object.keys(comps.block));
const show = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
// jogador entra
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: true });
for (let i = 0; i < 4000 && !world.getDynamicProperty('olimpo:altar'); i++) { advance(1); await new Promise((r) => setImmediate(r)); }
advance(20);
const g = p.getDynamicProperty('olimpo:graca');
console.log('graça:', g);
for (const l of show((l) => ['title', 'give', 'msg'].includes(l[0]))) console.log('  ', JSON.stringify(l));
// estrutura do altar
const counts = {}; for (const v of BLOCKS.values()) counts[v] = (counts[v] || 0) + 1;
console.log('altar salvo em:', world.getDynamicProperty('olimpo:altar'), 'arena:', world.getDynamicProperty('olimpo:arena'), 'blocos:', BLOCKS.size, 'altar:', counts['olimpo:altar']);
// sorteio: distribuição
const { } = {};
// troca de monstros
for (const id of ['minecraft:zombie', 'minecraft:skeleton', 'minecraft:creeper', 'minecraft:silverfish', 'minecraft:cow', 'minecraft:phantom', 'minecraft:parched']) dim.spawnEntity(id, { x: 30, y: 65, z: 30 });
console.log('troca:', JSON.stringify(show((l) => ['spawn', 'remove'].includes(l[0])).map((l) => l.slice(0, 2))));
// usar cada relíquia
for (const god of ['zeus', 'poseidon', 'ares', 'atena', 'hermes', 'artemis', 'apolo']) {
  p.setDynamicProperty('olimpo:graca', god);
  const it = new ItemStack('olimpo:reliquia_' + god);
  comps.item['olimpo:reliquia'].onUse({ source: p, itemStack: it }); advance(1);
  comps.item['olimpo:reliquia'].onUse({ source: p, itemStack: it }); advance(1);
  console.log(god, JSON.stringify(show((l) => ['spawn', 'effect', 'knock', 'cooldown', 'actionbar', 'damage'].includes(l[0]))));
}
// relíquia errada / agachado
p.setDynamicProperty('olimpo:graca', 'ares'); advance(600);
comps.item['olimpo:reliquia'].onUse({ source: p, itemStack: new ItemStack('olimpo:reliquia_zeus') }); advance(1);
p.isSneaking = true; comps.item['olimpo:reliquia'].onUse({ source: p, itemStack: new ItemStack('olimpo:reliquia_ares') }); advance(1); p.isSneaking = false;
console.log('errada/agachado:', JSON.stringify(show((l) => ['actionbar', 'msg'].includes(l[0])).map((l) => l[2])));
// passivos com o tempo
for (const god of ['zeus', 'hermes', 'poseidon', 'artemis']) { p.setDynamicProperty('olimpo:graca', god); p.hp.currentValue = 10; advance(200); console.log('passivo', god, 'vida', p.hp.currentValue, JSON.stringify([...new Set(show((l) => l[0] === 'effect' && l[1] === 'minecraft:player').map((l) => l[2]))])); }
// dano: before hurt
const evh = (target, dmg, cause, atk) => { const ev = { hurtEntity: target, damage: dmg, damageSource: { cause, damagingEntity: atk }, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return [ev.damage, ev.cancel]; };
p.setDynamicProperty('olimpo:graca', 'zeus'); console.log('zeus raio:', evh(p, 5, 'lightning'));
p.setDynamicProperty('olimpo:graca', 'atena'); console.log('atena dano 10:', evh(p, 10, 'entityAttack'));
p.setDynamicProperty('olimpo:graca', 'ares'); p.hp.currentValue = 5; const z = new Entity('olimpo:hoplita', { x: 1, y: 65, z: 1 }, dim); console.log('ares pouca vida bate 6 =>', evh(z, 6, 'entityAttack', p)); p.hp.currentValue = 20; console.log('ares vida cheia bate 6 =>', evh(z, 6, 'entityAttack', p));
// altar: oferenda
const pos = JSON.parse(world.getDynamicProperty('olimpo:altar'));
p.location = { x: pos.x + 0.5, y: pos.y, z: pos.z - 2.5 };
p.slots[0] = new ItemStack('olimpo:oferenda_touro', 2);
comps.block['olimpo:altar'].onPlayerInteract({ player: p, block: dim.getBlock(pos), dimension: dim, face: 'Up' }); advance(80);
console.log('altar:', JSON.stringify(show((l) => ['spawn', 'title'].includes(l[0]))), 'oferendas restantes', p.slots[0]?.amount);
comps.block['olimpo:altar'].onPlayerInteract({ player: p, block: dim.getBlock(pos), dimension: dim, face: 'Up' }); advance(2);
console.log('2a vez:', JSON.stringify(show((l) => ['actionbar'].includes(l[0])).map((l) => l[2])));
// minotauro: investida em campo aberto, depois contra parede
const mino = ENTS.find((e) => e.typeId === 'olimpo:minotauro');
mino.location = { x: 200.5, y: 65, z: 200.5 }; // luta num campo aberto (o teste usa chão plano)
p.location = { x: mino.location.x, y: 65, z: mino.location.z + 12 };
advance(200);
console.log('minotauro:', JSON.stringify(show((l) => ['tp', 'damage', 'knock', 'actionbar'].includes(l[0])).slice(0, 14)));
for (let y = 65; y < 70; y++) for (let x = 170; x < 230; x++) BLOCKS.set(`${x},${y},${Math.floor(mino.location.z) - 3}`, 'minecraft:stone');
p.location = { x: mino.location.x, y: 65, z: mino.location.z - 1.2 - 12 };
p.location = { x: mino.location.x, y: 65, z: mino.location.z + 10 };
// coloca a parede entre os dois
for (let y = 65; y < 70; y++) for (let x = 170; x < 230; x++) BLOCKS.set(`${x},${y},${Math.floor(mino.location.z) + 4}`, 'minecraft:stone');
advance(300);
console.log('minotauro parede:', JSON.stringify(show((l) => ['actionbar', 'damage'].includes(l[0])).slice(0, 8)));
// medusa
p.slots[0] = new ItemStack('olimpo:oferenda_pedra', 1);
mino.remove(); BLOCKS.clear();
p.location = { x: pos.x + 0.5, y: pos.y, z: pos.z - 2.5 };
comps.block['olimpo:altar'].onPlayerInteract({ player: p, block: dim.getBlock(pos), dimension: dim, face: 'Up' }); advance(80);
const med = ENTS.find((e) => e.typeId === 'olimpo:medusa');
p.location = { x: med.location.x, y: med.location.y, z: med.location.z - 8 }; p.view = { x: 0, y: 0.05, z: 1 };
advance(100);
console.log('medusa:', JSON.stringify(show((l) => ['perm', 'title', 'damage'].includes(l[0]))));
advance(100);
console.log('medusa depois:', JSON.stringify(show((l) => ['perm'].includes(l[0]))));
// hidra
const hid = dim.spawnEntity('olimpo:hidra', { x: 100, y: 65, z: 100 });
let grew = 0; for (let i = 0; i < 30; i++) { world.afterEvents.entityHurt.fire({ hurtEntity: hid, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: p } }); advance(20); }
console.log('hidra cabeças após golpes:', hid.getProperty('olimpo:cabecas'));
hid.onfire = {}; for (let i = 0; i < 5; i++) { world.afterEvents.entityHurt.fire({ hurtEntity: hid, damage: 3, damageSource: { cause: 'fireTick' } }); advance(70); }
console.log('hidra cabeças com fogo:', hid.getProperty('olimpo:cabecas'));
// hidra nova pegando fogo: não cria cabeça e avisa; sem fogo, cresce rápido
const hid2 = dim.spawnEntity('olimpo:hidra', { x: 110, y: 65, z: 100 }); p.location = { x: 112, y: 65, z: 100 }; LOG.length = 0;
const golpe = () => world.afterEvents.entityHurt.fire({ hurtEntity: hid2, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: p } });
hid2.onfire = {}; for (let i = 0; i < 6; i++) { golpe(); advance(20); }
console.log('hidra2 com fogo:', hid2.getProperty('olimpo:cabecas'), JSON.stringify(show((l) => l[0] === 'actionbar').map((l) => l[2])));
hid2.onfire = undefined; let ng = 0; while (hid2.getProperty('olimpo:cabecas') < 5 && ng < 40) { golpe(); advance(10); ng++; }
console.log('hidra2 sem fogo: chegou a', hid2.getProperty('olimpo:cabecas'), 'cabeças em', ng, 'golpes (um a cada meio segundo)');
// ciclope
const cic = dim.spawnEntity('olimpo:ciclope', { x: 200, y: 65, z: 200 }); p.location = { x: 203, y: 65, z: 200 }; LOG.length = 0;
advance(200);
console.log('ciclope:', JSON.stringify(show((l) => ['damage', 'knock', 'cmd', 'actionbar'].includes(l[0]))));
// sorteio
const cnt = {}; for (let i = 0; i < 20000; i++) { const q = new Player('x' + i, { x: 0, y: 65, z: 0 }, dim); ENTS.push(q); world.afterEvents.playerSpawn.fire({ player: q, initialSpawn: false }); }
advance(20); for (const q of world.getAllPlayers()) { const gg = q.getDynamicProperty('olimpo:graca'); cnt[gg] = (cnt[gg] || 0) + 1; }
console.log('sorteio (%):', Object.fromEntries(Object.entries(cnt).map(([k, v]) => [k, (100 * v / 20001).toFixed(1)])));
