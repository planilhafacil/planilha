// Teste da física: empurrão, golpe, pedaços ao morrer, quique e limpeza.
import { world, system, advance, LOG, ENTS, Player } from '@minecraft/server';
import { somMob } from './fisica.js';
const dim = world.getDimension('overworld');
let ok = 0, falhou = 0;
const checa = (nome, cond, extra = '') => { if (cond) ok++; else { falhou++; console.log('FALHOU:', nome, extra); } };
const so = (f) => { const o = LOG.filter(f); LOG.length = 0; return o; };
const p = new Player('Teste', { x: 0, y: 65, z: 0 }, dim); ENTS.push(p);
advance(1); LOG.length = 0;

// 1) empurrão forte num monstro comum
const h = dim.spawnEntity('olimpo:hoplita', { x: 2, y: 65, z: 0 }); LOG.length = 0;
world.afterEvents.entityHurt.fire({ hurtEntity: h, damage: 4, damageSource: { cause: 'entityAttack', damagingEntity: p } });
advance(1);
let imp = so((l) => l[0] === 'impulso');
checa('empurrão comum', imp.length === 1 && imp[0][2] === 0.6 && imp[0][3] === 0.3, JSON.stringify(imp));
// 2) chefão é empurrado bem menos
const mino = dim.spawnEntity('olimpo:minotauro', { x: 0, y: 65, z: 3 }); mino.families = ['olimpo_chefe', 'monster', 'mob']; LOG.length = 0;
world.afterEvents.entityHurt.fire({ hurtEntity: mino, damage: 4, damageSource: { cause: 'entityAttack', damagingEntity: p } });
advance(1);
imp = so((l) => l[0] === 'impulso');
checa('empurrão chefão', imp.length === 1 && imp[0][4] === 0.12 && imp[0][3] === 0.04, JSON.stringify(imp));
// 3) flecha empurra metade
world.afterEvents.entityHurt.fire({ hurtEntity: h, damage: 4, damageSource: { cause: 'projectile', damagingEntity: p } });
advance(1);
imp = so((l) => l[0] === 'impulso');
checa('empurrão flecha', imp.length === 1 && imp[0][2] === 0.3, JSON.stringify(imp));
// 4) golpe: monstro bate no jogador -> animação, e não repete em seguida
world.afterEvents.entityHurt.fire({ hurtEntity: p, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: h } });
world.afterEvents.entityHurt.fire({ hurtEntity: p, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: h } });
let an = so((l) => l[0] === 'anim');
checa('golpe toca 1 vez', an.length === 1 && an[0][2] === 'animation.olimpo.hoplita.golpe', JSON.stringify(an));
advance(10);
world.afterEvents.entityHurt.fire({ hurtEntity: p, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: h } });
checa('golpe de novo depois', so((l) => l[0] === 'anim').length === 1);
// 5) monstro morre virado para o oeste: 6 pedaços, braço direito para o norte
h.setRotation({ x: 0, y: 90 }); h.location = { x: 10, y: 65, z: 10 };
world.afterEvents.entityDie.fire({ deadEntity: h, damageSource: { cause: 'entityAttack', damagingEntity: p } });
const sp = so((l) => l[0] === 'spawn' || l[0] === 'prop' || l[0] === 'impulso');
const pecas = ENTS.filter((e) => e.typeId === 'olimpo:pedaco');
checa('6 pedaços', pecas.length === 6, String(pecas.length));
const braco = pecas.find((e) => e.props['olimpo:peca'] === 2);
checa('braço direito ao norte', braco && Math.abs(braco.location.z - (10 - 0.344)) < 0.01 && Math.abs(braco.location.x - 10) < 0.01, JSON.stringify(braco?.location));
checa('pedaço virado igual', braco && braco.rot && braco.rot.y === 90);
checa('textura do hoplita', pecas.every((e) => e.props['olimpo:tex'] === 0));
checa('todos voam', sp.filter((l) => l[0] === 'impulso').length === 6);
// 6) quique: cai rápido, bate no chão, sobe um pouco (no máximo 2 vezes)
const q = pecas[0]; q.isOnGround = false; q.vel = { x: 0.1, y: -0.5, z: 0 }; advance(1);
q.isOnGround = true; q.vel = { x: 0.1, y: 0, z: 0 }; advance(1);
imp = so((l) => l[0] === 'impulso');
checa('quica', imp.length === 1 && imp[0][3] === 0.21, JSON.stringify(imp));
// 7) somem sozinhos
advance(70);
checa('pedaços somem', ENTS.filter((e) => e.typeId === 'olimpo:pedaco').length === 0);
// 8) Hidra com 3 cabeças: não solta as cabeças 4 e 5
const hid = dim.spawnEntity('olimpo:hidra', { x: 30, y: 65, z: 0 }); LOG.length = 0;
world.afterEvents.entityDie.fire({ deadEntity: hid, damageSource: { cause: 'entityAttack', damagingEntity: p } });
checa('hidra 3 cabeças = 5 pedaços', ENTS.filter((e) => e.typeId === 'olimpo:pedaco').length === 5);
advance(70); LOG.length = 0;
hid.props['olimpo:cabecas'] = 5;
world.afterEvents.entityDie.fire({ deadEntity: hid, damageSource: { cause: 'fireTick' } });
checa('hidra 5 cabeças = 7 pedaços', ENTS.filter((e) => e.typeId === 'olimpo:pedaco').length === 7);
advance(70); LOG.length = 0;
// 9) filhote pequeno: pedaços pequenos
const fi = dim.spawnEntity('olimpo:filhote_hidra', { x: 40, y: 65, z: 0 }); fi.scale = { value: 0.6 };
world.afterEvents.entityDie.fire({ deadEntity: fi, damageSource: { cause: 'entityAttack', damagingEntity: p } });
const pf = ENTS.filter((e) => e.typeId === 'olimpo:pedaco');
checa('filhote pequeno', pf.length === 4 && pf.every((e) => e.props['olimpo:escala'] === 0.6));
advance(70); LOG.length = 0;
// 10) limite de pedaços quando morre muita coisa junto
for (let i = 0; i < 20; i++) {
  const m = dim.spawnEntity('olimpo:hoplita', { x: 50 + i, y: 65, z: 0 });
  world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: 'entityExplosion' } });
}
const n = ENTS.filter((e) => e.typeId === 'olimpo:pedaco').length;
checa('limite de 70', n === 70, String(n));
advance(70);
// 11) pedaço esquecido (mundo fechado no meio) é limpo
const velho = dim.spawnEntity('olimpo:pedaco', { x: 0, y: 65, z: 0 }); advance(210);
checa('limpa pedaço esquecido', !velho.isValid);
// 12) monstro do Minecraft não vira pedaço
const z = dim.spawnEntity('minecraft:cow', { x: 0, y: 65, z: 0 }); LOG.length = 0;
world.afterEvents.entityDie.fire({ deadEntity: z, damageSource: { cause: 'entityAttack', damagingEntity: p } });
checa('vaca não desmancha', ENTS.filter((e) => e.typeId === 'olimpo:pedaco').length === 0);
// 13) sons próprios: golpe toca o som de ataque do monstro; som que não existe não toca
const c = dim.spawnEntity('olimpo:ciclope', { x: 0, y: 65, z: 5 }); advance(20); LOG.length = 0;
world.afterEvents.entityHurt.fire({ hurtEntity: p, damage: 3, damageSource: { cause: 'entityAttack', damagingEntity: c } });
let sons = so((l) => l[0] === 'som');
checa('golpe com som próprio', sons.length === 1 && sons[0][1] === 'mob.olimpo.ciclope.ataque', JSON.stringify(sons));
checa('grito do ciclope existe', somMob(c, 'grito') === true && so((l) => l[0] === 'som')[0][1] === 'mob.olimpo.ciclope.grito');
checa('som inexistente não toca', somMob(c, 'miau') === false && so((l) => l[0] === 'som').length === 0);
checa('vaca não usa nossos sons', somMob(z, 'ataque') === false);
console.log(`resultado: ${ok} ok, ${falhou} falharam`);
