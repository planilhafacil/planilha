// Testa a etapa 1b (mock): reforço dos 5 deuses do sorteio, poderes supremos (barra e os 5 supremos),
// céu temporário sem mudar a contagem de dias, Loba de Prata, flechas guiadas, flechas de sol e altar principal.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const PD = await import('./poderes_deuses.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const mk = (id, x, z, fam = ['monster', 'mob']) => { const e = new Entity(id, { x, y: 65, z }, dim); e.families = fam; ENTS.push(e); return e; };
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const PECAS = ['capacete', 'peitoral', 'calcas', 'botas'];
const SL = ['Head', 'Chest', 'Legs', 'Feet'];
const vestir = (p, deus) => { PECAS.forEach((k, i) => { p.equip[SL[i]] = new ItemStack(`olimpo:${k}_${deus}`); }); };
const jogador = (nome, g, x = 0.5) => { const p = new Player(nome, { x, y: 65, z: 0.5 }, dim); p.setDynamicProperty('olimpo:graca', g); ENTS.push(p); return p; };
const antesHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
const depoisHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => world.afterEvents.entityHurt.fire({ hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano });
const morre = (quem, m) => world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: 'entityAttack', damagingEntity: quem } });
const efeito = (i, quem, id) => desde(i).filter((l) => l[0] === 'effect' && l[1] === quem && l[2] === id);
const RND = Math.random;
const sorte = (v) => { Math.random = () => v; };
const volta = () => { Math.random = RND; };
const reliquia = async (p, g, olharY = 0, agachado = false) => {
  p.slots[0] = new ItemStack(`olimpo:reliquia_${g}`); p.selectedSlotIndex = 0;
  p.view = { x: 0, y: olharY, z: olharY ? 0 : 1 }; p.isSneaking = agachado;
  COMP['olimpo:reliquia'].onUse({ source: p, itemStack: p.slots[0] });
  await espera(1);   // a relíquia age no próximo tique
  p.isSneaking = false; p.view = { x: 0, y: 0, z: 1 };
};
const flecha = (dono, vel = { x: 0, y: 0, z: 1 }) => {
  const f = new Entity('minecraft:arrow', { x: dono.location.x, y: 66.5, z: dono.location.z + 1 }, dim);
  f.families = []; f.proj = { owner: dono, shoot() {} }; f.vel = vel; ENTS.push(f);
  world.afterEvents.entitySpawn.fire({ entity: f, cause: 'Spawned' });
  return f;
};

// ---------------------------------------------------------------- barra do supremo
console.log('Barra do poder supremo');
{
  const p = jogador('Arão', 'ares');
  await espera(30);
  t(PD.cargaSupremo(p) === 0, 'sem a armadura, a barra não enche');
  vestir(p, 'ares');
  await espera(200);
  t(Math.abs(PD.cargaSupremo(p) - 0.5) < 0.05, 'com a armadura: em 10 s parado, meia barra', String(PD.cargaSupremo(p)));
  let i = LOG.length;
  await reliquia(p, 'ares', 1);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Poder supremo: .*▮/.test(l[2])) && !desde(i).some((l) => l[0] === 'cooldown'), 'olhando para o céu com a barra pela metade: mostra a barra e não gasta a relíquia');
  i = LOG.length;
  await espera(205);
  t(PD.cargaSupremo(p) === 1, 'em 20 s a barra enche sozinha');
  t(desde(i).some((l) => l[0] === 'actionbar' && /Poder supremo pronto/.test(l[2])), 'avisa: poder supremo pronto');
  p.remove();
  // lutando enche 2x mais rápido
  const q = jogador('Arinho', 'ares', 10.5);
  vestir(q, 'ares');
  const z = mk('minecraft:zombie', 12, 0.5);
  for (let k = 0; k < 20; k++) { depoisHurt(q, z, 1); await espera(10); }
  t(PD.cargaSupremo(q) >= 0.98, 'lutando: enche em 10 s', String(PD.cargaSupremo(q)));
  q.remove(); limpar();
}

// ---------------------------------------------------------------- Ares
console.log('Ares: Fúria, cura e Grito de Guerra');
{
  const p = jogador('Aresildo', 'ares', 30.5);
  await espera(6);
  let i = LOG.length;
  await reliquia(p, 'ares');
  await espera(2);
  t(efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 1 && l[3] === 240), 'Fúria de Ares: Força II por 12 s');
  t(efeito(i, 'minecraft:player', 'speed').some((l) => l[4] === 1) && efeito(i, 'minecraft:player', 'resistance').length > 0, 'e Velocidade II e Resistência');
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_ares' && l[2] === 400), 'recarga 20 s');
  const z = mk('minecraft:zombie', 32, 0.5);
  i = LOG.length;
  depoisHurt(p, z, 5);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie' && l[2] > 0.7), 'na Fúria, o golpe joga o monstro longe', JSON.stringify(desde(i).filter((l) => l[0] === 'impulso')));
  p.hp.currentValue = 10;
  morre(p, z);
  t(p.hp.currentValue === 12, 'cada monstro derrotado cura 1 coração', String(p.hp.currentValue));
  p.hp.currentValue = 20;
  const boss = mk('olimpo:minotauro', 31, 2, ['minotauro', 'olimpo_chefe', 'monster', 'mob']);
  i = LOG.length;
  depoisHurt(p, boss, 5);
  await espera(2);
  const ib = desde(i).find((l) => l[0] === 'impulso' && l[1] === 'olimpo:minotauro');
  t(!!ib && Math.abs(ib[2]) + Math.abs(ib[4]) < 0.3, 'chefão é pesado: quase não sai do lugar', JSON.stringify(ib));
  boss.remove();
  // em batalha: Força II
  await espera(20);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 1), 'em batalha: Força II');
  // Grito de Guerra
  vestir(p, 'ares');
  await espera(420);
  const amigo = jogador('Amigão', 'atena', 33.5);
  const m1 = mk('olimpo:hoplita', 36, 0.5);
  i = LOG.length;
  await reliquia(p, 'ares', 1);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'title' && /Grito de Guerra/.test(l[2])), 'olhando para o céu: Grito de Guerra');
  t(efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 2 && l[3] === 200), 'Força III por 10 s');
  t(efeito(i, 'olimpo:hoplita', 'weakness').length > 0 && efeito(i, 'olimpo:hoplita', 'slowness').length > 0, 'monstros com medo: Fraqueza e Lentidão');
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:hoplita'), 'o grito empurra os monstros');
  t(efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 0), 'amigos perto ganham Força I');
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])), 'a câmera treme');
  t(!desde(i).some((l) => l[0] === 'cooldown'), 'não gasta a relíquia normal');
  t(PD.cargaSupremo(p) === 0, 'a barra esvazia');
  i = LOG.length;
  await espera(205);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Grito de Guerra acabou/.test(l[2])), 'depois de 10 s acaba');
  amigo.remove(); p.remove(); limpar();
}

// ---------------------------------------------------------------- Atena
console.log('Atena: Égide, escudo que empurra e Égide Divina');
{
  const p = jogador('Atenéia', 'atena', 60.5);
  await espera(6);
  let i = LOG.length;
  await reliquia(p, 'atena');
  await espera(2);
  t(efeito(i, 'minecraft:player', 'absorption').some((l) => l[4] === 2), 'relíquia: 6 corações extras');
  t(efeito(i, 'minecraft:player', 'resistance').some((l) => l[4] === 1), 'e Resistência II');
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_atena' && l[2] === 500), 'recarga 25 s');
  const z = mk('minecraft:zombie', 62, 0.5);
  p.equip.Offhand = new ItemStack('minecraft:shield');
  i = LOG.length;
  depoisHurt(z, p, 3);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie'), 'com escudo: quem bate é empurrado');
  p.equip.Offhand = undefined;
  vestir(p, 'atena');
  await espera(420);
  await reliquia(p, 'atena', 1);
  await espera(2);
  i = LOG.length;
  const ev = antesHurt(z, p, 7);
  await espera(2);
  t(ev.cancel === true, 'Égide Divina: não leva dano');
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'minecraft:zombie' && l[2] > 3 && l[3] === 'thorns'), 'o golpe volta para quem bateu', JSON.stringify(desde(i).filter((l) => l[0] === 'damage')));
  t(antesHurt(undefined, p, 5, 'fall').cancel === true, 'nem dano de queda');
  await espera(205);
  t(antesHurt(z, p, 7).cancel === false, 'depois de 10 s volta ao normal');
  p.remove(); limpar();
}

// ---------------------------------------------------------------- Hermes
console.log('Hermes: disparada que atropela, ladrão e Tempo Lento');
{
  const p = jogador('Hermínio', 'hermes', 90.5);
  await espera(6);
  const m = mk('olimpo:hoplita', 90.5, 1.5);
  let i = LOG.length;
  await reliquia(p, 'hermes');
  await espera(3);
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita' && l[2] === 6), 'a disparada acerta o monstro no caminho (dano 6)');
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:hoplita'), 'e joga ele longe');
  i = LOG.length;
  await espera(5);
  t(!desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita'), 'só uma vez por disparada');
  i = LOG.length;
  sorte(0.1); morre(p, m); volta();
  t(desde(i).some((l) => l[0] === 'item' && /emerald|gold_nugget/.test(l[1])), 'sorte de ladrão: o monstro solta ouro ou esmeralda');
  i = LOG.length;
  sorte(0.9); morre(p, m); volta();
  t(!desde(i).some((l) => l[0] === 'item'), 'nem sempre');
  i = LOG.length;
  await espera(100);
  t(efeito(i, 'minecraft:player', 'speed').some((l) => l[4] === 2), 'graça: Velocidade III');
  vestir(p, 'hermes');
  await espera(420);
  const m2 = mk('olimpo:harpia', 100.5, 0.5);
  i = LOG.length;
  await reliquia(p, 'hermes', 1);
  await espera(2);
  t(efeito(i, 'olimpo:harpia', 'slowness').some((l) => l[4] === 3), 'Tempo Lento: monstros com Lentidão IV');
  t(efeito(i, 'minecraft:player', 'speed').some((l) => l[4] === 3 && l[3] === 200), 'Hermes com Velocidade IV');
  p.remove(); limpar();
}

// ---------------------------------------------------------------- Ártemis
console.log('Ártemis: flechas que perseguem, flechas que voltam, Loba de Prata e Caçada da Lua');
{
  const p = jogador('Artemiza', 'artemis', 120.5);
  p.slots[1] = new ItemStack('minecraft:bow');
  await espera(6);
  // flecha comum: metade volta
  let i = LOG.length;
  sorte(0.1);
  flecha(p);
  await espera(2);
  volta();
  t(desde(i).some((l) => l[0] === 'give' && l[2] === 'minecraft:arrow'), 'metade das flechas volta para a aljava');
  i = LOG.length;
  sorte(0.9); flecha(p); await espera(2); volta();
  t(!desde(i).some((l) => l[0] === 'give' && l[2] === 'minecraft:arrow'), 'a outra metade não');
  // relíquia: flechas guiadas
  await reliquia(p, 'artemis');
  await espera(2);
  const alvo = mk('olimpo:harpia', 124.5, 8);
  i = LOG.length;
  const f = flecha(p, { x: 0, y: 0, z: 1.5 });
  await espera(4);
  const imp = desde(i).filter((l) => l[0] === 'impulso' && l[1] === 'minecraft:arrow');
  t(imp.length > 0 && imp[0][2] > 0, 'a flecha vira na direção do monstro', JSON.stringify(imp.slice(0, 2)));
  f.remove(); alvo.remove();
  // Loba de Prata
  i = LOG.length;
  await reliquia(p, 'artemis', 0, true);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'spawn' && l[1] === 'minecraft:wolf') && desde(i).some((l) => l[0] === 'domou' && l[1] === 'minecraft:wolf'), 'agachado: chama a Loba de Prata (amiga)');
  const loba = ENTS.find((e) => e.typeId === 'minecraft:wolf' && e.isValid);
  t(loba?.nameTag === '§fLoba de Prata', 'com o nome Loba de Prata');
  t(efeito(i, 'minecraft:wolf', 'strength').length > 0 && efeito(i, 'minecraft:wolf', 'health_boost').length > 0, 'a loba é mais forte que um lobo comum');
  loba.location = { x: 300, y: 65, z: 300 };
  i = LOG.length;
  await reliquia(p, 'artemis', 0, true);
  await espera(2);
  t(!desde(i).some((l) => l[0] === 'spawn' && l[1] === 'minecraft:wolf') && Math.abs(loba.location.x - p.location.x) < 3, 'chamar de novo: a mesma loba vem até você (não nasce outra)');
  world.afterEvents.entityDie.fire({ deadEntity: loba, damageSource: { cause: 'entityAttack' } });
  loba.remove();
  i = LOG.length;
  await reliquia(p, 'artemis', 0, true);
  await espera(2);
  t(!desde(i).some((l) => l[0] === 'spawn' && l[1] === 'minecraft:wolf') && desde(i).some((l) => l[0] === 'actionbar' && /descansando/.test(l[2])), 'se a loba cair, volta só depois de 1 minuto');
  await espera(1210);
  i = LOG.length;
  await reliquia(p, 'artemis', 0, true);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'spawn' && l[1] === 'minecraft:wolf'), 'depois de 1 minuto ela volta');
  for (const e of ENTS) if (e.typeId === 'minecraft:wolf') e.remove();
  // explicação olhando para o chão
  i = LOG.length;
  await reliquia(p, 'artemis', -1);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'msg' && /Graça de Ártemis/.test(l[2])), 'olhando para o chão: explicação da graça');
  // Caçada da Lua (sem mudar a contagem de dias)
  vestir(p, 'artemis');
  world.hora = 6000; const diaAntes = world.dia;
  await espera(420);
  const z = mk('minecraft:zombie', 120.5, 10);
  i = LOG.length;
  await reliquia(p, 'artemis', 1);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'title' && /Caçada da Lua/.test(l[2])), 'Caçada da Lua');
  t(world.hora === 18000 && world.dia === diaAntes, 'vira noite (sem mudar o dia do mundo)', `${world.hora} ${world.dia}`);
  { const v = antesHurt(p, z, 10, 'projectile').damage; t(Math.abs(v - 39) < 0.01, 'flecha 2x (armadura x1,5, lua x1,3, caçada x2)', String(v)); }
  await espera(205);
  t(world.hora >= 6000 && world.hora < 6500 && world.dia === diaAntes, 'depois de 10 s volta para a hora certa', `${world.hora} ${world.dia}`);
  p.remove(); limpar();
}

// ---------------------------------------------------------------- Apolo
console.log('Apolo: luz que queima, flechas de sol, não queima de dia e Invocar o Sol');
{
  world.hora = 6000;
  const p = jogador('Apolônio', 'apolo', 150.5);
  await espera(10);
  const m = mk('olimpo:hoplita', 153, 0.5);
  let i = LOG.length;
  await reliquia(p, 'apolo');
  await espera(2);
  t(desde(i).some((l) => l[0] === 'fogo' && l[1] === 'olimpo:hoplita') && desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita' && l[3] === 'fire'), 'a luz da relíquia queima os monstros em volta');
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 1), 'de dia: Força II');
  t(efeito(i, 'minecraft:player', 'fire_resistance').length > 0, 'de dia não queima no fogo');
  // flecha de sol
  i = LOG.length;
  const f = flecha(p);
  await espera(2);
  t(f.hasTag('olimpo_sol') && desde(i).some((l) => l[0] === 'fogo' && l[1] === 'minecraft:arrow'), 'de dia a flecha pega fogo (flecha de sol)');
  const alvo = mk('olimpo:harpia', 150.5, 8);
  const perto = mk('olimpo:hoplita', 151.5, 8);
  f.location = { x: 150.5, y: 65.5, z: 8 };
  i = LOG.length;
  world.afterEvents.projectileHitEntity.fire({ projectile: f, source: p, getEntityHit: () => ({ entity: alvo }) });
  await espera(2);
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita' && l[3] === 'fire'), 'explode em luz: acerta quem está perto');
  // de noite: flecha comum
  world.hora = 18000;
  await espera(10);
  const f2 = flecha(p);
  await espera(2);
  t(!f2.hasTag('olimpo_sol'), 'de noite a flecha é comum');
  world.hora = 6000;
  limpar();
  // Invocar o Sol de noite (com a armadura)
  vestir(p, 'apolo');
  world.hora = 18000; const diaAntes = world.dia;
  await espera(420);
  const z = mk('olimpo:hoplita', 155, 0.5);
  i = LOG.length;
  await reliquia(p, 'apolo', 1);
  await espera(25);
  t(world.hora < 12500 && world.dia === diaAntes, 'Invocar o Sol: vira dia (sem mudar o dia do mundo)', `${world.hora}`);
  t(efeito(i, 'minecraft:player', 'resistance').some((l) => l[4] === 1) && efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 1), 'Apolo com Força II e Resistência II');
  t(desde(i).filter((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita' && l[3] === 'fire').length >= 1, 'os monstros levam dano do sol');
  t(efeito(i, 'olimpo:hoplita', 'blindness').length > 0, 'e ficam cegos');
  await espera(190);
  t(world.hora >= 18000 && world.dia === diaAntes, 'depois de 10 s volta a ser noite', `${world.hora}`);
  world.hora = 6000;
  p.remove(); limpar();
}

// ---------------------------------------------------------------- altar principal
console.log('Armaduras só no altar principal');
{
  world.setDynamicProperty('olimpo:altar', JSON.stringify({ x: 500, y: 65, z: 500 }));
  const p = jogador('Altarina', 'hermes', 180.5);
  PECAS.forEach((k, n) => { p.equip[SL[n]] = new ItemStack(`olimpo:${k}_adamante`); });
  p.slots[0] = new ItemStack('olimpo:reliquia_hermes'); p.selectedSlotIndex = 0;
  await espera(12);
  let i = LOG.length;
  COMP['olimpo:altar'].onPlayerInteract({ player: p, block: { typeId: 'olimpo:altar', x: 180, y: 65, z: 3, dimension: dim } });
  await espera(2);
  t(p.equip.Head?.typeId === 'olimpo:capacete_adamante' && desde(i).some((l) => l[0] === 'msg' && /X 500, Y 65, Z 500/.test(l[2])), 'em outro altar: não transforma e mostra onde fica o principal');
  await espera(12);
  COMP['olimpo:altar'].onPlayerInteract({ player: p, block: { typeId: 'olimpo:altar', x: 500, y: 65, z: 500, dimension: dim } });
  await espera(2);
  t(p.equip.Head?.typeId === 'olimpo:capacete_hermes', 'no altar principal: vira a Armadura de Hermes');
  p.remove();
}

console.log(`\npoderes: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
