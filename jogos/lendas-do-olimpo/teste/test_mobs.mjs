// Testa os poderes dos monstros comuns (mobs.js) no simulador.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BLOCKS } = mc;
await import('./mobs.js');
const pega = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
const tipos = (...t) => (l) => t.includes(l[0]);
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
function mob(id, x, y, z) { const e = new Entity(id, { x, y, z }, dim); e.families = ['monster', 'mob']; ENTS.push(e); return e; }
function limpar() { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); LOG.length = 0; }
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
const hurtDepois = (alvo, quem, cause = 'entityAttack') => world.afterEvents.entityHurt.fire({ hurtEntity: alvo, damageSource: { cause, damagingEntity: quem }, damage: 3 });
const hurtAntes = (alvo, quem, cause = 'entityAttack', proj) => { const ev = { hurtEntity: alvo, damageSource: { cause, damagingEntity: quem, damagingProjectile: proj }, damage: 8, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };

console.log('Centauro');
let c = mob('olimpo:centauro', 0.5, 65, 9.5);
advance(260);
let l = pega(tipos('tiro', 'som'));
const tiros = l.filter((x) => x[0] === 'tiro');
confere('atira 3 flechas em leque', tiros.length >= 3 && tiros.slice(0, 3).every((t) => t[1] === 'minecraft:arrow' && t[2] === 'olimpo:centauro'), JSON.stringify(tiros));
confere('avisa antes (grito do centauro)', l.some((x) => x[1] === 'mob.olimpo.centauro.grito'));
p.location = { x: 0.5, y: 65, z: 100.5 }; // sai de perto para não vir outra rajada
advance(110);
confere('flechas somem depois', !ENTS.some((e) => e.typeId === 'minecraft:arrow' && e.isValid));
p.location = { x: 0.5, y: 65, z: 0.5 };
LOG.length = 0;
c.location = { x: 0.5, y: 65, z: 2.3 };
advance(40);
l = pega(tipos('damage', 'knock', 'actionbar'));
confere('coice: dano e empurrão', l.some((x) => x[0] === 'damage' && x[2] === 3) && l.some((x) => x[0] === 'knock' && x[1] === PLAYER_ID()), JSON.stringify(l));
function PLAYER_ID() { return 'minecraft:player'; }
limpar();

console.log('Aracne');
let a = mob('olimpo:aracne', 1.5, 65, 0.5);
hurtDepois(p, a);
l = pega(tipos('bloco', 'effect', 'actionbar'));
confere('teia no pé do jogador', l.some((x) => x[0] === 'bloco' && x[1] === 'minecraft:cobweb' && x[3] === 65), JSON.stringify(l));
confere('veneno fraco', l.some((x) => x[0] === 'effect' && x[2] === 'poison' && x[4] === 0));
hurtDepois(p, a);
confere('não prende de novo logo em seguida', !pega(tipos('bloco')).length);
advance(61);
confere('teia some depois de 3 s', BLOCKS.get('0,65,0') === 'minecraft:air');
limpar();

console.log('Autômato');
let au = mob('olimpo:automato', 1.5, 65, 0.5);
advance(10);
l = pega(tipos('fogo', 'actionbar'));
confere('quem fica colado pega fogo', l.some((x) => x[0] === 'fogo' && x[1] === 'minecraft:player'), JSON.stringify(l));
world.beforeEvents.explosion.fire({ source: au, dimension: dim });
advance(1);
l = pega(tipos('effect'));
confere('explosão deixa lento', l.some((x) => x[1] === 'minecraft:player' && x[2] === 'slowness'), JSON.stringify(l));
limpar();

console.log('Sombra');
let so = mob('olimpo:sombra', 1.5, 65, 0.5);
hurtDepois(p, so);
l = pega(tipos('effect'));
confere('escuridão e fraqueza', l.some((x) => x[2] === 'darkness') && l.some((x) => x[2] === 'weakness'), JSON.stringify(l));
limpar();

console.log('Harpia');
let h = mob('olimpo:harpia', 0.5, 69, 6.5);
advance(140);
l = pega(tipos('impulso', 'som'));
confere('rasante (avisa e mergulha)', l.some((x) => x[1] === 'mob.olimpo.harpia.grito') && l.some((x) => x[0] === 'impulso' && x[1] === 'olimpo:harpia'), JSON.stringify(l));
p.slots[0] = new ItemStack('minecraft:bread', 3);
const rnd = Math.random; Math.random = () => 0.1;
hurtDepois(p, h);
Math.random = rnd;
l = pega(tipos('actionbar', 'impulso'));
confere('rouba 1 pão', p.slots[0]?.amount === 2 && h.getDynamicProperty('olimpo:roubo') === 'minecraft:bread', JSON.stringify(l));
Math.random = () => 0.1; hurtDepois(p, h); Math.random = rnd;
confere('não rouba duas vezes', p.slots[0]?.amount === 2);
p.slots[0] = new ItemStack('minecraft:diamond_sword', 1);
const h2 = mob('olimpo:harpia', 0.5, 69, 6.5);
Math.random = () => 0.1; hurtDepois(p, h2); Math.random = rnd;
confere('não rouba o que não é comida', p.slots[0]?.typeId === 'minecraft:diamond_sword' && !h2.getDynamicProperty('olimpo:roubo'));
LOG.length = 0;
world.afterEvents.entityDie.fire({ deadEntity: h, damageSource: { cause: 'entityAttack', damagingEntity: p } });
l = pega(tipos('item'));
confere('devolve o pão quando morre', l.some((x) => x[1] === 'minecraft:bread' && x[2] === 1), JSON.stringify(l));
limpar();

console.log('Feiticeira');
let f = mob('olimpo:feiticeira', 0.5, 65, 6.5);
advance(170);
l = pega(tipos('actionbar', 'effect', 'title', 'som'));
confere('avisa antes do feitiço', l.some((x) => x[0] === 'actionbar' && String(x[2]).includes('feitiço')), JSON.stringify(l));
confere('vira porco: lento, fraco e Oinc', l.some((x) => x[0] === 'effect' && x[2] === 'slowness' && x[3] === 100) && l.some((x) => x[0] === 'effect' && x[2] === 'weakness') && l.some((x) => x[0] === 'title' && x[2].includes('Oinc')) && l.some((x) => x[1] === 'mob.pig.say'), JSON.stringify(l));
// fugir da vista: o feitiço falha
const fs = [...ENTS].find((e) => e.typeId === 'olimpo:feiticeira');
let fugiu = false;
for (let i = 0; i < 400 && !fugiu; i++) {
  advance(1);
  if (LOG.some((x) => x[0] === 'actionbar' && String(x[2]).includes('lançando'))) { p.location = { x: 0.5, y: 65, z: 30.5 }; fugiu = true; }
}
advance(30);
l = pega(tipos('actionbar', 'effect'));
confere('se fugir, escapa do feitiço', l.some((x) => String(x[2]).includes('escapou')) && !l.some((x) => x[0] === 'effect'), JSON.stringify(l));
p.location = { x: 0.5, y: 65, z: 0.5 };
limpar();

console.log('Tritão');
let t = mob('olimpo:tritao', 0.5, 65, 10.5);
advance(140);
l = pega(tipos('tiro', 'som'));
confere('joga tridente (com aviso)', l.some((x) => x[0] === 'tiro' && x[1] === 'minecraft:thrown_trident') && l.some((x) => x[1] === 'mob.olimpo.tritao.concha'), JSON.stringify(l));
const tri = [...ENTS].find((e) => e.typeId === 'minecraft:thrown_trident');
confere('tridente tem dano médio (máx. 5)', hurtAntes(p, t, 'projectile', tri).damage === 5);
world.afterEvents.projectileHitBlock.fire({ projectile: tri });
advance(3);
confere('tridente some quando bate (ninguém pega)', !tri.isValid);
p.isInWater = true;
t.location = { x: 0.5, y: 65, z: 2 };
hurtDepois(p, t);
l = pega(tipos('knock'));
confere('debaixo d\'água puxa para o fundo', l.some((x) => x[1] === 'minecraft:player' && x[4] < 0), JSON.stringify(l));
p.isInWater = false;
limpar();

console.log('Filhote de Hidra');
let fi = mob('olimpo:filhote_hidra', 1.5, 65, 0.5);
hurtDepois(p, fi);
confere('mordida venenosa', pega(tipos('effect')).some((x) => x[2] === 'poison'));
Math.random = () => 0.1;
world.afterEvents.entityDie.fire({ deadEntity: fi, damageSource: { cause: 'entityAttack', damagingEntity: p } });
Math.random = rnd;
l = pega(tipos('spawn', 'evento', 'actionbar'));
const novos = ENTS.filter((e) => e.typeId === 'olimpo:filhote_hidra' && e.isValid && e !== fi);
confere('nascem 2 pequenos', novos.length === 2 && novos.every((e) => e.hasTag('olimpo_pequeno')) && l.filter((x) => x[0] === 'evento' && x[2] === 'olimpo:virar_pequeno').length === 2, JSON.stringify(l));
Math.random = () => 0.1;
world.afterEvents.entityDie.fire({ deadEntity: novos[0], damageSource: { cause: 'entityAttack', damagingEntity: p } });
Math.random = rnd;
confere('os pequenos não se dividem', !pega(tipos('spawn')).filter((x) => x[1] === 'olimpo:filhote_hidra').length);
limpar();

console.log('Hoplita');
let ho = mob('olimpo:hoplita', 0.5, 65, 3.5);
ho.view = { x: 0, y: 0, z: -1 }; // olhando para o jogador
for (let i = 0; i < 200 && !LOG.some((x) => x[1] === 'mob.olimpo.combate.escudo'); i++) advance(1);
l = pega(tipos('effect', 'som'));
confere('levanta o escudo (com som)', l.some((x) => x[0] === 'effect' && x[1] === 'olimpo:hoplita' && x[2] === 'slowness') && l.some((x) => x[1] === 'mob.olimpo.combate.escudo'), JSON.stringify(l));
p.slots[0] = undefined;
let ev = hurtAntes(ho, p);
confere('bloqueia golpe de frente', ev.cancel === true);
advance(1);
confere('mostra o aviso do escudo', pega(tipos('actionbar')).some((x) => String(x[2]).includes('escudo')));
p.location = { x: 0.5, y: 65, z: 6.5 }; // por trás
confere('golpe por trás passa', hurtAntes(ho, p).cancel === false);
p.location = { x: 0.5, y: 65, z: 0.5 };
p.slots[0] = new ItemStack('minecraft:iron_axe', 1);
ev = hurtAntes(ho, p);
advance(1);
confere('machado quebra a defesa', ev.cancel === false && hurtAntes(ho, p).cancel === false);
p.slots[0] = undefined;
limpar();

console.log(`\nresultado: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
