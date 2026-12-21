// Testa o combate novo (mock): esquiva, combo, golpe para cima, defesa perfeita, pancada no chão,
// golpe forte avisado dos monstros, desvio, guarda (e o escudo do Hoplita), combo e investida dos chefões.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const C = await import('./combate.js');
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: () => {} }, blockComponentRegistry: { registerCustomComponent: () => {} } });

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const FAM = { 'olimpo:minotauro': ['minotauro', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:ciclope': ['ciclope', 'olimpo_chefe', 'monster', 'mob'] };
const mk = (id, x, z, view = { x: 0, y: 0, z: 1 }) => { const e = new Entity(id, { x, y: 65, z }, dim); e.families = FAM[id] || (id.startsWith('olimpo:') ? ['monster', 'mob'] : ['monster', 'mob']); e.view = view; ENTS.push(e); return e; };
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const bate = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
const sneak = (p, estado) => world.afterEvents.playerButtonInput.fire({ player: p, button: 'Sneak', newButtonState: estado, newButtonState2: estado });
const actionbars = (i, re) => desde(i).filter((l) => l[0] === 'actionbar' && re.test(l[2]));
const danos = (i, tipo) => desde(i).filter((l) => l[0] === 'damage' && l[1] === tipo);

const p = new Player('Ana', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
await espera(5);

// ---------------------------------------------------------------- esquiva
console.log('Esquiva');
{
  p.vel = { x: 0.2, y: 0, z: 0 };
  let i = LOG.length;
  sneak(p, 'Pressed'); await espera(3); sneak(p, 'Released');
  const k = desde(i).filter((l) => l[0] === 'knock' && l[1] === 'minecraft:player');
  t(k.length === 1 && k[0][2] > 1 && Math.abs(k[0][3]) < 0.1, 'agachar 2x andando: pulo para o lado em que anda', JSON.stringify(k));
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.esquiva'), 'som da esquiva');
  const m = mk('olimpo:satiro_bruto', 0.5, 3);
  t(bate(m, p).cancel === true, 'não leva dano logo depois de esquivar');
  t(bate(m, p, 5, 'projectile').cancel === true, 'nem de flecha');
  t(bate(m, p, 5, 'fall').cancel === false, 'mas queda conta normal');
  await espera(10);
  t(bate(m, p).cancel === false, 'depois de um instante leva dano de novo');
  i = LOG.length;
  sneak(p, 'Pressed'); await espera(2); sneak(p, 'Released');
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player'), 'tem recarga (não esquiva de novo na hora)');
  await espera(30);
  p.vel = { x: 0, y: 0, z: 0 }; p.mov = { x: 0, y: 0 };
  i = LOG.length;
  sneak(p, 'Pressed'); await espera(2); sneak(p, 'Released');
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player'), 'parado não esquiva (agachar normal)');
  await espera(10);
  p.vel = { x: 0, y: 0, z: 0.25 };
  i = LOG.length;
  sneak(p, 'Pressed'); await espera(20); sneak(p, 'Released');
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player'), 'agachar devagar (segurar) não esquiva');
  p.vel = { x: 0, y: 0, z: 0 };
  limpar();
}

// ---------------------------------------------------------------- combo
console.log('Combo de 3 golpes');
{
  await espera(40);
  const m = mk('olimpo:tritao', 0.5, 3);
  let i = LOG.length;
  const a = bate(p, m), b = bate(p, m); await espera(1);
  const c = bate(p, m); await espera(1);
  t(a.damage === 5 && b.damage === 5, '1º e 2º golpes normais');
  t(Math.abs(c.damage - 8.75) < 0.01, '3º golpe forte (dano x1,75)', c.damage);
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:tritao' && l[4] > 0.5), '3º golpe empurra o monstro');
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake add @s/.test(l[1])), '3º golpe treme a tela');
  t(actionbars(i, /COMBO x3/).length === 1 && actionbars(i, /Combo|COMBO/).length >= 3, 'mostra o combo na tela');
  t(bate(p, m).damage === 5, 'depois do 3º começa de novo');
  await espera(35);
  t(bate(p, m).damage === 5 && bate(p, m).damage === 5, 'demorou demais: o combo reinicia');
  await espera(40);
  const z = mk('minecraft:zombie', 2, 3);
  const zs = [bate(p, z), bate(p, z), bate(p, z)];
  t(zs.every((e) => e.damage === 5 && !e.cancel), 'zumbi (não grego): sem combo');
  limpar();
}

// ---------------------------------------------------------------- golpe para cima
console.log('Golpe para cima');
{
  await espera(40);
  const m = mk('olimpo:tritao', 0.5, 3);
  p.isSneaking = true;
  let i = LOG.length;
  const a = bate(p, m); await espera(1);
  t(Math.abs(a.damage - 6) < 0.01, 'agachado: golpe para cima (dano x1,2)', a.damage);
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:tritao' && l[3] >= 0.8), 'joga o monstro para cima');
  p.isSneaking = false;
  m.isOnGround = false;
  await espera(10);
  const b = bate(p, m);
  t(Math.abs(b.damage - 6.5) < 0.01, 'bater nele no ar: dano x1,3', b.damage);
  m.isOnGround = true;
  p.isSneaking = true;
  i = LOG.length;
  await espera(1);
  bate(p, m); await espera(1);
  t(!desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:tritao' && l[3] >= 0.8), 'golpe para cima tem recarga');
  p.isSneaking = false;
  const chefe = mk('olimpo:minotauro', 4, 3);
  await espera(40);
  p.isSneaking = true;
  i = LOG.length;
  bate(p, chefe); await espera(1);
  const imp = desde(i).filter((l) => l[0] === 'impulso' && l[1] === 'olimpo:minotauro');
  t(imp.length === 1 && imp[0][3] <= 0.25, 'chefão sobe bem pouco', JSON.stringify(imp));
  p.isSneaking = false;
  limpar();
}

// ---------------------------------------------------------------- defesa perfeita (golpes normais)
console.log('Defesa perfeita');
{
  await espera(40);
  p.view = { x: 0, y: 0, z: 1 };
  const m = mk('olimpo:tritao', 0.5, 3, { x: 0, y: 0, z: -1 });
  p.equip.Offhand = new ItemStack('minecraft:shield');
  sneak(p, 'Pressed');
  await espera(4);
  let i = LOG.length;
  const e1 = bate(m, p, 6);
  await espera(1);
  t(e1.cancel === true, 'escudo + agachar na hora: não leva dano');
  t(danos(i, 'olimpo:tritao').some((l) => l[2] === 6 && l[4] === 'minecraft:player'), 'o monstro leva o dano de volta');
  t(desde(i).some((l) => l[0] === 'effect' && l[1] === 'olimpo:tritao' && l[2] === 'slowness' && l[4] === 10), 'o monstro fica tonto');
  t(C.estaTonto(m), 'estado: tonto');
  t(actionbars(i, /DEFESA PERFEITA/).length === 1, 'aviso de defesa perfeita');
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.defesa'), 'som da defesa');
  sneak(p, 'Released');
  const e2 = bate(p, m);
  t(Math.abs(e2.damage - 7.5) < 0.01, 'monstro tonto leva dano x1,5', e2.damage);
  await espera(20);
  const m2 = mk('olimpo:tritao', 2.5, 3, { x: 0, y: 0, z: -1 });
  t(bate(m2, p).cancel === false, 'agachou faz tempo: não é defesa perfeita');
  sneak(p, 'Pressed');
  const m3 = mk('olimpo:tritao', 0.5, -3);
  t(bate(m3, p).cancel === false, 'monstro atrás: não defende');
  sneak(p, 'Released');
  p.equip.Offhand = undefined;
  await espera(20);
  sneak(p, 'Pressed');
  t(bate(m2, p).cancel === false, 'sem escudo: não defende');
  sneak(p, 'Released');
  limpar();
}

// ---------------------------------------------------------------- pancada no chão
console.log('Pancada no chão');
{
  await espera(70);
  p.location = { x: 0.5, y: 70, z: 0.5 }; p.isOnGround = false; p.vel = { x: 0, y: -0.5, z: 0 };
  const perto1 = mk('olimpo:tritao', 2.5, 0.5), perto2 = mk('minecraft:zombie', 0.5, -2.5), longe = mk('olimpo:tritao', 12, 0.5), amigo = mk('olimpo:pegaso', -2, 0.5);
  let i = LOG.length;
  world.afterEvents.playerSwingStart.fire({ player: p, swingSource: 'Attack' });
  t(desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player' && l[4] <= -1.5), 'bater caindo: desce rápido');
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.mergulho'), 'som do mergulho');
  await espera(3);
  t(danos(i, 'olimpo:tritao').length === 0, 'só acerta quando chega no chão');
  p.location = { x: 0.5, y: 65, z: 0.5 }; p.isOnGround = true; p.vel = { x: 0, y: 0, z: 0 };
  await espera(2);
  t(danos(i, 'olimpo:tritao').length === 1 && danos(i, 'olimpo:tritao')[0][2] === 11, 'acerta o monstro perto (dano pela altura: 11)', JSON.stringify(danos(i, 'olimpo:tritao')));
  t(danos(i, 'minecraft:zombie').length === 1, 'acerta qualquer monstro em volta');
  t(danos(i, 'olimpo:pegaso').length === 0, 'não acerta montaria');
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:tritao' && l[2] > 0.5), 'joga para longe');
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.pancada'), 'estrondo');
  t(bate(undefined, p, 4, 'fall').cancel === true, 'não leva dano de queda');
  t(actionbars(i, /PANCADA NO CHÃO/).length === 1, 'aviso na tela');
  // pulo pequeno (menos de 1 bloco) não vale, e tem recarga
  await espera(5);
  p.location = { x: 0.5, y: 65.6, z: 0.5 }; p.isOnGround = false; p.vel = { x: 0, y: -0.3, z: 0 };
  i = LOG.length;
  world.afterEvents.playerSwingStart.fire({ player: p, swingSource: 'Attack' });
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player'), 'muito perto do chão: golpe normal');
  p.location = { x: 0.5, y: 69, z: 0.5 };
  world.afterEvents.playerSwingStart.fire({ player: p, swingSource: 'Attack' });
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player'), 'tem recarga');
  p.vel = { x: 0, y: 0.4, z: 0 };
  await espera(70);
  world.afterEvents.playerSwingStart.fire({ player: p, swingSource: 'Attack' });
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:player'), 'subindo no pulo: ainda não');
  p.location = { x: 0.5, y: 65, z: 0.5 }; p.isOnGround = true; p.vel = { x: 0, y: 0, z: 0 };
  limpar();
}

// ---------------------------------------------------------------- golpe forte avisado
console.log('Golpe forte dos monstros');
async function esperaAviso(re, max = 200) { const i = LOG.length; for (let k = 0; k < max; k++) { await espera(1); if (actionbars(i, re).length) return LOG.length; } return -1; }
{
  p.view = { x: 0, y: 0, z: -1 };
  const m = mk('olimpo:satiro_bruto', 0.5, -2, { x: 0, y: 0, z: 1 });
  let iA = await esperaAviso(/Sátiro Bruto vai dar um GOLPE FORTE/);
  t(iA > 0, 'avisa antes do golpe forte');
  t(LOG.slice(0, iA).slice(-30).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.aviso'), 'som de aviso');
  t(danos(iA, 'minecraft:player').length === 0, 'o golpe ainda não veio');
  await espera(16);
  const d = danos(iA, 'minecraft:player');
  t(d.length === 1 && d[0][2] === 12 && d[0][4] === 'olimpo:satiro_bruto', 'golpe forte acerta (12)', JSON.stringify(d));
  // esquiva durante o aviso
  iA = await esperaAviso(/GOLPE FORTE/, 300);
  await espera(8); // esquiva bem na hora
  p.vel = { x: 0.2, y: 0, z: 0 };
  sneak(p, 'Pressed'); sneak(p, 'Released');
  p.vel = { x: 0, y: 0, z: 0 };
  await espera(8);
  t(iA > 0 && danos(iA, 'minecraft:player').length === 0 && actionbars(iA, /ESQUIVOU/).length === 1, 'esquivou do golpe forte');
  // defesa perfeita
  p.equip.Offhand = new ItemStack('olimpo:egide');
  iA = await esperaAviso(/GOLPE FORTE/, 300);
  await espera(10);
  sneak(p, 'Pressed');
  await espera(6);
  t(iA > 0 && danos(iA, 'minecraft:player').length === 0, 'defesa perfeita (Égide também vale): sem dano');
  t(danos(iA, 'olimpo:satiro_bruto').length === 1, 'o monstro leva o golpe de volta');
  t(C.estaTonto(m), 'e fica tonto');
  sneak(p, 'Released');
  // segurando o escudo faz tempo: dano reduzido
  sneak(p, 'Pressed');
  p.isSneaking = true;
  iA = await esperaAviso(/GOLPE FORTE/, 400);
  await espera(16);
  const r = danos(iA, 'minecraft:player');
  t(iA > 0 && r.length === 1 && r[0][2] === 3, 'só segurando o escudo: dano reduzido (3)', JSON.stringify(r));
  p.isSneaking = false; sneak(p, 'Released');
  p.equip.Offhand = undefined;
  // criativo: nada
  p.mode = 'Creative';
  iA = await esperaAviso(/GOLPE FORTE/, 300);
  t(iA < 0, 'criativo: sem golpe forte');
  p.mode = 'Survival';
  limpar();
  // sátiro comum só ataca forte depois de brigar
  const s = mk('olimpo:satiro', 0.5, -2, { x: 0, y: 0, z: 1 });
  iA = await esperaAviso(/GOLPE FORTE/, 260);
  t(iA < 0, 'sátiro calmo: não ataca forte');
  bate(p, s);
  iA = await esperaAviso(/Sátiro vai dar um GOLPE FORTE/, 260);
  t(iA > 0, 'depois de apanhar: ataca forte');
  limpar();
  // atrás de parede não ataca
  for (let y = 65; y <= 67; y++) for (let x = -2; x <= 3; x++) mc.BLOCKS.set(`${x},${y},-1`, 'minecraft:stone');
  mk('olimpo:satiro_bruto', 0.5, -2.5, { x: 0, y: 0, z: 1 });
  iA = await esperaAviso(/GOLPE FORTE/, 260);
  t(iA < 0, 'com parede no meio: não ataca');
  for (let y = 65; y <= 67; y++) for (let x = -2; x <= 3; x++) mc.BLOCKS.delete(`${x},${y},-1`);
  limpar();
}

// ---------------------------------------------------------------- desvio
console.log('Monstros ágeis desviam');
{
  await espera(40);
  const r0 = Math.random;
  Math.random = () => 0.1;
  const m = mk('olimpo:sombra', 0.5, 3, { x: 0, y: 0, z: -1 });
  let i = LOG.length;
  const a = bate(p, m); await espera(1);
  t(a.cancel === true, 'a Sombra desviou');
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:sombra' && Math.abs(l[2]) > 0.3), 'pulou para o lado');
  t(actionbars(i, /desviou/).length === 1, 'aviso de que desviou');
  t(bate(p, m).cancel === false, 'não desvia duas vezes seguidas');
  await espera(70);
  Math.random = () => 0.9; // os dois primeiros acertam
  bate(p, m); await espera(1); bate(p, m); await espera(1);
  Math.random = () => 0.1; // o 3º "tentaria" desviar
  const c3 = bate(p, m);
  t(c3.cancel === false && Math.abs(c3.damage - 8.75) < 0.01, '3º golpe do combo não dá para desviar', JSON.stringify([c3.cancel, c3.damage]));
  Math.random = r0;
  limpar();
}

// ---------------------------------------------------------------- guarda
console.log('Guarda e escudo');
{
  await espera(40);
  const g = mk('olimpo:guerreiro_tartaro', 0.5, 2.5, { x: 0, y: 0, z: -1 });
  let i = LOG.length;
  for (let k = 0; k < 150 && !desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.escudo'); k++) await espera(1);
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.escudo'), 'Guerreiro do Tártaro ergue a guarda');
  i = LOG.length;
  const a = bate(p, g); await espera(1);
  t(a.cancel === true && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.bloqueio'), 'golpe de frente: bloqueado');
  const b = bate(p, g); await espera(1);
  const c = bate(p, g); await espera(1);
  t(b.cancel === true && c.cancel === false && Math.abs(c.damage - 8.75) < 0.01, '3º golpe do combo quebra a guarda', JSON.stringify([b.cancel, c.cancel, c.damage]));
  t(C.estaTonto(g), 'e deixa tonto');
  t(actionbars(i, /quebrou a defesa/).length === 1, 'aviso: quebrou a defesa (mesmo logo depois do aviso de bloqueio)');
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.quebra'), 'som da guarda quebrando');
  t(!desde(i).some((l) => l[0] === 'som' && /^(random|item)\./.test(l[1])), 'nenhum som do Minecraft no combate');
  limpar();
  // por trás passa
  const g2 = mk('olimpo:guerreiro_tartaro', 0.5, 2.5, { x: 0, y: 0, z: 1 });
  i = LOG.length;
  for (let k = 0; k < 150 && !desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.escudo'); k++) await espera(1);
  await espera(32);
  t(bate(p, g2).cancel === false, 'golpe por trás passa');
  limpar();
  // escudo do Hoplita (mobs.js): o 3º golpe do combo também quebra
  await espera(40);
  const h = mk('olimpo:hoplita', 0.5, 2.5, { x: 0, y: 0, z: -1 });
  p.location = { x: 0.5, y: 65, z: 0.5 };
  i = LOG.length;
  let ergueu = false;
  for (let k = 0; k < 200 && !ergueu; k++) { await espera(1); ergueu = desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.escudo'); }
  t(ergueu, 'Hoplita ergue o escudo');
  i = LOG.length;
  const h1 = bate(p, h), h2 = bate(p, h); await espera(1);
  const h3 = bate(p, h); await espera(1);
  t(h1.cancel && h2.cancel && !h3.cancel, 'Hoplita: 2 bloqueados, o 3º do combo passa', JSON.stringify([h1.cancel, h2.cancel, h3.cancel]));
  t(actionbars(i, /quebrou a defesa do Hoplita/).length === 1, 'aviso: quebrou a defesa do Hoplita');
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.combate.quebra'), 'som do escudo do Hoplita quebrando');
  limpar();
}

// ---------------------------------------------------------------- chefões
console.log('Chefões: combo e investida');
{
  await espera(40);
  p.view = { x: 0, y: 0, z: 1 };
  const b = mk('olimpo:minotauro', 0.5, 3.5, { x: 0, y: 0, z: -1 });
  let iA = await esperaAviso(/COMBO de O Minotauro/, 300);
  t(iA > 0, 'Minotauro avisa o combo');
  await espera(45);
  const d = danos(iA, 'minecraft:player').filter((l) => l[4] === 'olimpo:minotauro');
  t(d.length === 3 && d[0][2] === 7 && d[1][2] === 7 && d[2][2] === 12, 'combo de 3 golpes (7, 7, 12)', JSON.stringify(d));
  t(C.chefeEmAtaque(b) === false, 'terminou o combo');
  // defesa perfeita no 1º golpe: fica tonto e o combo acaba
  p.equip.Offhand = new ItemStack('minecraft:shield');
  iA = await esperaAviso(/COMBO de O Minotauro/, 400);
  await espera(14);
  sneak(p, 'Pressed');
  await espera(30);
  const d2 = danos(iA, 'minecraft:player').filter((l) => l[4] === 'olimpo:minotauro');
  t(iA > 0 && d2.length === 0 && danos(iA, 'olimpo:minotauro').length >= 1 && desde(iA).some((l) => l[0] === 'effect' && l[1] === 'olimpo:minotauro' && l[2] === 'slowness' && l[4] === 10), 'defesa perfeita para o combo e machuca o chefão', JSON.stringify(d2));
  sneak(p, 'Released');
  p.equip.Offhand = undefined;
  limpar();
  // investida do Ciclope
  const c = mk('olimpo:ciclope', 0.5, 12.5, { x: 0, y: 0, z: -1 });
  iA = await esperaAviso(/Ciclope vai INVESTIR/, 500);
  t(iA > 0, 'Ciclope avisa a investida');
  for (let k = 0; k < 60 && !danos(iA, 'minecraft:player').length; k++) await espera(1);
  const di = danos(iA, 'minecraft:player');
  t(di.length === 1 && di[0][2] === 12 && di[0][4] === 'olimpo:ciclope', 'investida acerta uma vez (12)', JSON.stringify(di));
  t(c.location.z < 10, 'o Ciclope avançou', c.location.z);
  limpar();
  // combo que fica para trás: o jogador foge para longe no meio do combo -> o chefão não fica travado
  const b2 = mk('olimpo:minotauro', 0.5, 3.5, { x: 0, y: 0, z: -1 });
  iA = await esperaAviso(/COMBO de O Minotauro/, 400);
  t(iA > 0 && C.chefeEmAtaque(b2) === true, 'combo começou');
  b2.location = { x: 0.5, y: b2.location.y, z: 60 };
  await espera(80);
  t(C.chefeEmAtaque(b2) === false, 'longe no meio do combo: o combo acaba e o chefão volta a usar os poderes');
  limpar();
}

// ---------------------------------------------------------------- dica
console.log('Dica');
{
  let i = LOG.length;
  world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: false });
  await espera(410);
  t(desde(i).filter((l) => l[0] === 'msg' && /Combate novo/.test(l[2])).length === 1, 'explica os golpes ao entrar');
  i = LOG.length;
  world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: false });
  await espera(410);
  t(!desde(i).some((l) => l[0] === 'msg' && /Combate novo/.test(l[2])), 'só uma vez');
}

console.log(`\ncombate: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
