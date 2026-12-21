import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack } = mc;
const comps = { item: {}, block: {} };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { comps.item[n] = c; } }, blockComponentRegistry: { registerCustomComponent: (n, c) => { comps.block[n] = c; } } });
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: true }); advance(400); LOG.length = 0;
const falas = () => { const o = LOG.filter((l) => l[0] === 'title' && String(l[3]).includes('"')).map((l) => l[3].replace(/§./g, '')); LOG.length = 0; return o; };
// Minotauro: chegada, investida, fúria, tonto
const m = dim.spawnEntity('olimpo:minotauro', { x: 20.5, y: 65, z: 0.5 }); advance(40); console.log('chegada:', falas());
p.location = { x: 20.5, y: 65, z: 12 }; advance(160); console.log('investida:', falas());
m.hp.currentValue = 9; advance(10); console.log('fúria:', falas()); advance(10); console.log('fúria de novo (não deve repetir):', falas());
// vitória: jogador morre pelo Minotauro
world.afterEvents.entityDie.fire({ deadEntity: p, damageSource: { cause: 'entityAttack', damagingEntity: m } }); advance(2); console.log('vitória:', falas());
// derrota
m.isValid = true; world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: 'entityAttack', damagingEntity: p } }); advance(80);
console.log('derrota:', LOG.filter((l) => l[0] === 'title').map((l) => [l[2], l[3]].map((x) => String(x).replace(/§./g, '')))); LOG.length = 0;
// Hidra cresce cabeça e queima
const h = dim.spawnEntity('olimpo:hidra', { x: 100, y: 65, z: 100 }); p.location = { x: 104, y: 65, z: 100 }; advance(40); falas();
for (let i = 0; i < 20; i++) { world.afterEvents.entityHurt.fire({ hurtEntity: h, damage: 2, damageSource: { cause: 'entityAttack', damagingEntity: p } }); advance(20); }
console.log('hidra cabeça:', falas());
h.onfire = {}; for (let i = 0; i < 4; i++) { world.afterEvents.entityHurt.fire({ hurtEntity: h, damage: 2, damageSource: { cause: 'fireTick' } }); advance(70); }
console.log('hidra fogo:', falas());
// Ciclope pisão
const c = dim.spawnEntity('olimpo:ciclope', { x: 200, y: 65, z: 200 }); p.location = { x: 203, y: 65, z: 200 }; advance(220);
console.log('ciclope:', falas());
// Medusa petrifica
const md = dim.spawnEntity('olimpo:medusa', { x: 300, y: 65, z: 300 }); const p2 = new Player('Amigo', { x: 300, y: 65, z: 294 }, dim); ENTS.push(p2); p.location = { x: 300, y: 65, z: 292 }; p.view = { x: 0, y: 0.05, z: 1 }; p2.view = { x: 0, y: -1, z: 0 };
advance(140); console.log('medusa:', LOG.filter((l) => l[0] === 'title').map((l) => [l[1], String(l[2]).replace(/§./g, ''), String(l[3]).replace(/§./g, '')]));
