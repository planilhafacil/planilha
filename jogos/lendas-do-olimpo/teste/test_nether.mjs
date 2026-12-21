// Testa os monstros gregos do Nether: troca, filhotes, tamanho da salamandra, fogo e bolas de fogo.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const pega = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
function limpar() { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); LOG.length = 0; }
/** cria um monstro "do jogo" e avisa o script, como quando ele nasce no mundo */
function nasce(id, x, z, extra = {}) { const e = new Entity(id, { x, y: 65, z }, dim); Object.assign(e, extra); ENTS.push(e); world.afterEvents.entitySpawn.fire({ entity: e, cause: 'Spawned' }); return e; }
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
advance(2); LOG.length = 0;

console.log('Troca dos monstros do Nether');
const TROCA = { 'minecraft:blaze': 'olimpo:furia', 'minecraft:ghast': 'olimpo:alma_penada', 'minecraft:wither_skeleton': 'olimpo:guerreiro_tartaro',
  'minecraft:magma_cube': 'olimpo:salamandra', 'minecraft:piglin': 'olimpo:satiro', 'minecraft:piglin_brute': 'olimpo:satiro_bruto',
  'minecraft:zombie_pigman': 'olimpo:satiro_morto', 'minecraft:hoglin': 'olimpo:javali', 'minecraft:zoglin': 'olimpo:javali_morto' };
let i = 0;
for (const [velho, novo] of Object.entries(TROCA)) {
  limpar();
  nasce(velho, 100 + 40 * i++, 100);
  const l = pega((x) => ['spawn', 'remove'].includes(x[0]));
  confere(`${velho} vira ${novo}`, l.some((x) => x[0] === 'remove' && x[1] === velho) && l.some((x) => x[0] === 'spawn' && x[1] === novo), JSON.stringify(l));
}
console.log('Filhotes e tamanhos');
limpar(); nasce('minecraft:piglin', 0, 50, { baby: {} });
confere('piglin filhote vira sátiro filhote', pega((x) => x[0] === 'evento').some((x) => x[1] === 'olimpo:satiro' && x[2] === 'spawn_baby'));
limpar(); nasce('minecraft:piglin', 0, 50);
confere('piglin adulto vira sátiro adulto', pega((x) => x[0] === 'evento').some((x) => x[1] === 'olimpo:satiro' && x[2] === 'spawn_adult'));
limpar(); nasce('minecraft:zoglin', 0, 50, { baby: {} });
confere('zoglin filhote', pega((x) => x[0] === 'evento').some((x) => x[1] === 'olimpo:javali_morto' && x[2] === 'minecraft:as_baby'));
for (const [v, ev] of [[4, 'olimpo:virar_grande'], [2, 'olimpo:virar_media'], [1, 'olimpo:virar_pequena']]) {
  limpar(); nasce('minecraft:magma_cube', 0, 50, { variant: { value: v } });
  confere(`cubo de magma tamanho ${v} -> ${ev}`, pega((x) => x[0] === 'evento').some((x) => x[1] === 'olimpo:salamandra' && x[2] === ev));
}
console.log('Bando de porcos zumbis não some');
limpar();
for (let k = 0; k < 12; k++) nasce('minecraft:zombie_pigman', 0.5 * k, 80);
confere('12 sátiros amaldiçoados juntos', ENTS.filter((e) => e.typeId === 'olimpo:satiro_morto').length === 12, String(ENTS.filter((e) => e.typeId === 'olimpo:satiro_morto').length));

console.log('Salamandra');
limpar();
const s1 = new Entity('olimpo:salamandra', { x: 3, y: 65, z: 0 }, dim); s1.families = ['monster', 'mob']; ENTS.push(s1);
world.afterEvents.entityHurt.fire({ hurtEntity: p, damageSource: { cause: 'entityAttack', damagingEntity: s1 }, damage: 3 });
confere('mordida põe fogo no jogador', pega((x) => x[0] === 'fogo').some((x) => x[1] === 'minecraft:player'));
s1.variant = { value: 4 };
world.afterEvents.entityDie.fire({ deadEntity: s1, damageSource: { cause: 'entityAttack', damagingEntity: p } });
let l = pega((x) => x[0] === 'evento' && x[1] === 'olimpo:salamandra');
confere('grande vira 2 médias', l.length === 2 && l.every((x) => x[2] === 'olimpo:virar_media'), JSON.stringify(l));
const s2 = new Entity('olimpo:salamandra', { x: 3, y: 65, z: 0 }, dim); s2.variant = { value: 2 }; ENTS.push(s2);
world.afterEvents.entityDie.fire({ deadEntity: s2, damageSource: { cause: 'entityAttack', damagingEntity: p } });
l = pega((x) => x[0] === 'evento' && x[1] === 'olimpo:salamandra');
confere('média vira 2 pequenas', l.length === 2 && l.every((x) => x[2] === 'olimpo:virar_pequena'), JSON.stringify(l));
const s3 = new Entity('olimpo:salamandra', { x: 3, y: 65, z: 0 }, dim); s3.variant = { value: 1 }; ENTS.push(s3);
world.afterEvents.entityDie.fire({ deadEntity: s3, damageSource: { cause: 'entityAttack', damagingEntity: p } });
confere('pequena não se divide', pega((x) => x[0] === 'evento' && x[1] === 'olimpo:salamandra').length === 0);

console.log('Bola de fogo e golpes');
limpar();
const f = new Entity('olimpo:furia', { x: 5, y: 66, z: 0 }, dim); f.families = ['monster', 'mob']; ENTS.push(f);
advance(20); LOG.length = 0;
const bola = new Entity('minecraft:small_fireball', { x: 5, y: 67, z: 0 }, dim); bola.proj = { owner: f }; ENTS.push(bola);
world.afterEvents.entitySpawn.fire({ entity: bola, cause: 'Spawned' });
l = pega((x) => x[0] === 'anim' || x[0] === 'som');
confere('Fúria atira: animação sem som repetido', l.some((x) => x[0] === 'anim' && x[2] === 'animation.olimpo.furia.golpe') && !l.some((x) => x[0] === 'som'), JSON.stringify(l));
const jv = new Entity('olimpo:javali', { x: 2, y: 65, z: 0 }, dim); jv.families = ['monster', 'mob']; ENTS.push(jv);
world.afterEvents.entityHurt.fire({ hurtEntity: p, damageSource: { cause: 'entityAttack', damagingEntity: jv }, damage: 3 });
l = pega((x) => x[0] === 'anim' || x[0] === 'som');
confere('Javali dá chifrada com som próprio', l.some((x) => x[2] === 'animation.olimpo.javali.golpe') && l.some((x) => x[1] === 'mob.olimpo.javali.ataque'), JSON.stringify(l));
const { SONS } = await import('./sons_dados.js');
confere('sátiro toca flauta', SONS.has('mob.olimpo.satiro.flauta'));
confere('variantes têm sons', SONS.has('mob.olimpo.satiro_morto.grito') && SONS.has('mob.olimpo.javali_morto.ataque') && SONS.has('mob.olimpo.satiro_bruto.hurt'));
const { PEDACOS } = await import('./pedacos_dados.js');
confere('todos do Nether se desmancham', ['furia', 'alma_penada', 'guerreiro_tartaro', 'salamandra', 'satiro', 'satiro_bruto', 'satiro_morto', 'javali', 'javali_morto'].every((m) => PEDACOS['olimpo:' + m]));
console.log(`\nresultado: ${ok} ok, ${falhou} falharam`);
process.exit(0);
