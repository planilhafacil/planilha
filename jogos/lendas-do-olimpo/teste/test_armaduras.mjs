// Testa as armaduras dos deuses (mock): regra da graça, conjunto completo, poderes únicos,
// relíquia turbinada, altar (Adamante + relíquia), voo (Hermes e Zeus) e os baús dos covis (sem peças de Hades, mais ouro e Adamante).
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BAUS } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const A = await import('./armaduras_deuses.js');
const C = await import('./combate.js');
const CV = await import('./covis_jogo.js');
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
const despir = (p) => { for (const s of SL) p.equip[s] = undefined; };
const jogador = (nome, g, x = 0.5) => { const p = new Player(nome, { x, y: 65, z: 0.5 }, dim); p.setDynamicProperty('olimpo:graca', g); ENTS.push(p); return p; };
const antesHurt = (quem, alvo, dano = 5, causa = 'entityAttack', extra = {}) => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem, ...extra }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
const depoisHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => world.afterEvents.entityHurt.fire({ hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano });
const efeito = (i, quem, id) => desde(i).filter((l) => l[0] === 'effect' && l[1] === quem && l[2] === id);
const RND = Math.random;
const sorte = (v) => { Math.random = () => v; };
const volta = () => { Math.random = RND; };

// ---------------------------------------------------------------- regra da graça
console.log('Só veste a armadura do deus da sua graça');
const z = jogador('Zeca', 'zeus');
await espera(6);
{
  let i = LOG.length;
  z.equip.Head = new ItemStack('olimpo:capacete_poseidon');
  await espera(6);
  t(z.equip.Head === undefined, 'capacete de Poseidon sai da cabeça de um filho de Zeus');
  t(desde(i).some((l) => l[0] === 'give' && l[1] === 'Zeca' && l[2] === 'olimpo:capacete_poseidon'), 'e volta para a mochila');
  t(desde(i).some((l) => l[0] === 'actionbar' && /só aceita filhos de Poseidon/.test(l[2])), 'avisa: só aceita filhos de Poseidon');
  t(desde(i).some((l) => l[0] === 'msg' && /a sua é a Armadura de Zeus/.test(l[2])), 'e diz qual é a dele');
  z.equip.Head = new ItemStack('olimpo:capacete_hades');
  z.equip.Chest = new ItemStack('olimpo:peitoral_zeus');
  await espera(6);
  t(z.equip.Head === undefined, 'a de Hades também só aceita filhos de Hades');
  t(z.equip.Chest?.typeId === 'olimpo:peitoral_zeus', 'a do próprio deus fica');
  // mochila cheia: cai no chão
  for (let k = 0; k < 36; k++) if (!z.slots[k]) z.slots[k] = new ItemStack('minecraft:dirt');
  i = LOG.length;
  z.equip.Legs = new ItemStack('olimpo:calcas_ares');
  await espera(6);
  t(z.equip.Legs === undefined && desde(i).some((l) => l[0] === 'item' && l[1] === 'olimpo:calcas_ares'), 'mochila cheia: a peça cai no chão (não some)');
  for (let k = 0; k < 36; k++) if (z.slots[k]?.typeId === 'minecraft:dirt') z.slots[k] = undefined;
  despir(z);
}

// ---------------------------------------------------------------- conjunto completo
console.log('Conjunto completo');
{
  t(A.conjuntoDeus(z) === undefined, 'sem armadura: nenhum conjunto');
  let i = LOG.length;
  vestir(z, 'zeus');
  await espera(6);
  t(A.conjuntoDeus(z) === 'zeus', 'as 4 peças de Zeus: conjunto de Zeus');
  t(desde(i).some((l) => l[0] === 'actionbar' && /Armadura de Zeus completa/.test(l[2])), 'avisa que completou');
  t(desde(i).some((l) => l[0] === 'msg' && /Pele de Trovão/.test(l[2]) && /Relíquia turbinada/.test(l[2])), 'explica o poder e a relíquia turbinada');
  t(efeito(i, 'minecraft:player', 'resistance').length > 0, 'Resistência I igual ao Adamante');
  z.equip.Feet = new ItemStack('olimpo:botas_hades');
  t(A.conjuntoDeus(z) === undefined, 'misturado com Hades: não é conjunto');
  vestir(z, 'zeus');
  t(A.turbinada(z, 'zeus') && !A.turbinada(z, 'poseidon'), 'relíquia turbinada só a do mesmo deus');
}

// ---------------------------------------------------------------- Zeus
console.log('Zeus: Pele de Trovão, descarga, tempestade de 3 raios e voo');
{
  const m = mk('olimpo:hoplita', 2.5, 0.5);
  sorte(0.1);
  let i = LOG.length;
  depoisHurt(m, z, 4);
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita' && l[2] === 4 && l[3] === 'lightning'), 'quem bate leva um choque de raio');
  i = LOG.length;
  depoisHurt(m, z, 4);
  t(!desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita'), 'com recarga de 2 s');
  volta();
  // descarga ao pousar de uma queda alta
  await espera(60);
  z.isOnGround = false; z.location = { x: 0.5, y: 72, z: 0.5 };
  await espera(6);
  z.location = { x: 0.5, y: 65, z: 0.5 }; z.isOnGround = true;
  i = LOG.length;
  await espera(6);
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:hoplita' && l[3] === 'lightning' && l[2] === 5), 'pousou de 7 blocos: descarga nos monstros perto');
  t(antesHurt(undefined, z, 6, 'fall').cancel === true, 'sem dano de queda');
  // relíquia turbinada: 3 raios e recarga 30% menor
  z.slots[0] = new ItemStack('olimpo:reliquia_zeus');
  z.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: z, itemStack: z.slots[0] });
  await espera(15);
  const raios = desde(i).filter((l) => l[0] === 'spawn' && l[1] === 'minecraft:lightning_bolt');
  t(raios.length === 3, 'tempestade de 3 raios', JSON.stringify(raios));
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_zeus' && l[2] === 105), 'recarga: armadura 30% mais rápida e sempre no céu 2x (105 tiques em vez de 300)', JSON.stringify(desde(i).filter((l) => l[0] === 'cooldown')));
  // sem a armadura: 1 raio e recarga normal
  despir(z);
  await espera(320);
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: z, itemStack: z.slots[0] });
  await espera(15);
  t(desde(i).filter((l) => l[0] === 'spawn' && l[1] === 'minecraft:lightning_bolt').length === 1, 'sem a armadura: 1 raio só');
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_zeus' && l[2] === 300), 'e recarga normal');
  limpar();
}

// ---------------------------------------------------------------- voo
const pula = (p) => world.afterEvents.playerButtonInput.fire({ player: p, button: 'Jump', newButtonState: 'Pressed' });
const knocks = (i, p) => desde(i).filter((l) => l[0] === 'knock' && l[1] === 'minecraft:player' && l[4] !== 0.62);
console.log('Voo');
{
  // armadura de Zeus: 15 s de energia
  vestir(z, 'zeus');
  await espera(6);
  z.view = { x: 0, y: 0, z: 1 };
  let i = LOG.length;
  z.jumpHeld = true; pula(z);
  await espera(3);
  t(knocks(i, z).length === 0, 'pular do chão não voa (precisa apertar de novo no ar)');
  z.isOnGround = false; z.location = { x: 0.5, y: 70, z: 0.5 };
  pula(z);
  await espera(10);
  const k = knocks(i, z);
  t(k.length >= 9 && Math.abs(k[0][3] - 0.6) < 0.01, 'no ar, apertou e segurou: voa para onde olha (Zeus: 0,6 por tique)', JSON.stringify(k.slice(0, 2)));
  t(desde(i).some((l) => l[0] === 'actionbar' && /Voo de Zeus: .*▮/.test(l[2])), 'mostra a barra de energia');
  await espera(300);
  i = LOG.length;
  await espera(10);
  t(knocks(i, z).length === 0, 'Zeus: depois de 15 s acaba a energia');
  t(efeito(i, 'minecraft:player', 'slow_falling').length > 0, 'e plana até o chão');
  t(desde(i).some((l) => l[0] === 'actionbar' && /acabou a energia/.test(l[2])), 'avisa: pouse para recarregar');
  z.isOnGround = true;
  await espera(60);
  z.isOnGround = false;
  i = LOG.length;
  pula(z);
  await espera(5);
  t(knocks(i, z).length >= 4, 'pousou: recarregou e voa de novo');
  z.jumpHeld = false;
  i = LOG.length;
  await espera(5);
  t(knocks(i, z).length === 0 && efeito(i, 'minecraft:player', 'slow_falling').length > 0, 'soltou o PULAR: plana');
  z.isOnGround = true; despir(z);
  await espera(6);

  // graça de Hermes sem armadura: rápido, 20 s
  const h = jogador('Hermínia', 'hermes', 20.5);
  await espera(6);
  h.isOnGround = false; h.location = { x: 20.5, y: 70, z: 0.5 }; h.jumpHeld = true;
  i = LOG.length;
  pula(h);
  await espera(10);
  const kh = knocks(i, h);
  t(kh.length >= 9 && Math.abs(kh[0][3] - 1.0) < 0.01, 'graça de Hermes (sem armadura): voa bem rápido (1,0)', JSON.stringify(kh.slice(0, 1)));
  await espera(400);
  i = LOG.length;
  await espera(5);
  t(knocks(i, h).length >= 4, 'graça de Hermes: voo sem limite (depois de 20 s continua voando)');
  h.jumpHeld = false;
  await espera(3);
  t(antesHurt(undefined, h, 8, 'fall').cancel === true, 'voou: sem dano de queda ao cair');
  // com a armadura de Hermes: sem limite e mais rápido
  h.isOnGround = true;
  vestir(h, 'hermes');
  await espera(10);
  h.isOnGround = false; h.jumpHeld = true;
  i = LOG.length;
  pula(h);
  await espera(600);
  const kh2 = knocks(i, h);
  t(kh2.length >= 590 && Math.abs(kh2[0][3] - 1.3) < 0.01, 'armadura de Hermes: voo ainda mais rápido (1,3)', String(kh2.length) + ' ' + JSON.stringify(kh2[0]));
  t(desde(i).some((l) => l[0] === 'actionbar' && /sem limite/.test(l[2])), 'mostra "sem limite"');
  h.isOnGround = true; h.jumpHeld = false;
  t(efeito(i, 'minecraft:player', 'speed').some((l) => l[4] === 3), 'armadura de Hermes: Velocidade IV');
  // esquiva com metade da recarga
  const s = C.TEMPOS.esquivaRecarga;
  t(s === 24, 'recarga normal da esquiva é 24');
  h.remove();
}

// ---------------------------------------------------------------- Poseidon
console.log('Poseidon: Fúria das Marés');
{
  const p = jogador('Posé', 'poseidon', 40.5);
  vestir(p, 'poseidon');
  await espera(6);
  const m = mk('olimpo:tritao', 42.5, 0.5);
  const zp = mk('minecraft:zombie', 41.5, 0.5);
  t(Math.abs(antesHurt(p, zp, 10).damage - 10) < 0.01, 'seco e sem chuva: dano normal');
  p.isInWater = true;
  t(Math.abs(antesHurt(p, zp, 10).damage - 13) < 0.01, 'na água: bate 30% mais forte');
  p.isInWater = false;
  world.afterEvents.weatherChange.fire({ dimension: 'minecraft:overworld', newWeather: 'Rain', previousWeather: 'Clear' });
  { const v = antesHurt(p, zp, 10).damage; t(Math.abs(v - 13) < 0.01, 'na chuva também', String(v)); }
  let i = LOG.length;
  await espera(6);
  t(efeito(i, 'minecraft:player', 'speed').length > 0, 'na chuva fica rápido');
  world.afterEvents.weatherChange.fire({ dimension: 'minecraft:overworld', newWeather: 'Clear', previousWeather: 'Rain' });
  p.hp.currentValue = 5;
  i = LOG.length;
  await espera(6);
  t(desde(i).some((l) => l[0] === 'knock' && l[1] === 'olimpo:tritao' && l[4] === 0.5), 'pouca vida: solta uma onda que empurra os monstros');
  t(desde(i).some((l) => l[0] === 'actionbar' && /Fúria das Marés/.test(l[2])), 'avisa a Fúria das Marés');
  i = LOG.length;
  await espera(30);
  t(!desde(i).some((l) => l[0] === 'knock' && l[1] === 'olimpo:tritao'), 'a onda sozinha tem recarga de 30 s');
  p.hp.currentValue = 20;
  p.remove(); limpar();
}

// ---------------------------------------------------------------- Ares
console.log('Ares: Sede de Batalha');
{
  const p = jogador('Aristeu', 'ares', 60.5);
  vestir(p, 'ares');
  await espera(6);
  const morre = () => { const m = mk('olimpo:hoplita', 62, 0.5); world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: 'entityAttack', damagingEntity: p } }); };
  let i = LOG.length;
  morre(); morre(); morre(); morre();
  const f = efeito(i, 'minecraft:player', 'strength').map((l) => l[4]);
  t(JSON.stringify(f) === '[0,1,2,2]', 'cada monstro soma força: I, II, III (para no III)', JSON.stringify(f));
  await espera(210);
  i = LOG.length;
  morre();
  t(efeito(i, 'minecraft:player', 'strength')[0]?.[4] === 0, 'depois de 10 s sem derrotar ninguém, volta para Força I');
  const m = mk('minecraft:zombie', 62, 0.5);
  t(Math.abs(antesHurt(p, m, 10).damage - 10) < 0.01, 'vida cheia: dano normal');
  p.hp.currentValue = 6;
  { const v = antesHurt(p, m, 10).damage; t(Math.abs(v - 19.5) < 0.01, 'pouca vida: bate ainda mais forte (armadura x1,3 e graça x1,5)', String(v)); }
  p.hp.currentValue = 20;
  p.remove(); limpar();
}

// ---------------------------------------------------------------- Atena
console.log('Atena: Escudo da Sabedoria');
{
  const p = jogador('Atenilde', 'atena', 80.5);
  vestir(p, 'atena');
  p.equip.Offhand = new ItemStack('minecraft:shield');
  p.view = { x: 0, y: 0, z: 1 };
  await espera(6);
  const m = mk('olimpo:hoplita', 80.5, 2.5);
  world.afterEvents.playerButtonInput.fire({ player: p, button: 'Sneak', newButtonState: 'Pressed' });
  await espera(12);
  t(C.defesaPerfeita(p, m) === true, 'defesa perfeita 2x mais fácil (agachou 0,6 s antes e ainda vale)');
  despir(p);
  t(C.defesaPerfeita(p, m) === false, 'sem a armadura, 0,6 s antes já não vale');
  vestir(p, 'atena');
  sorte(0.1);
  t(antesHurt(m, p, 5, 'projectile', { damagingProjectile: { location: { x: 80.5, y: 66, z: 6 } } }).cancel === true, 'flecha de frente: bloqueada');
  t(antesHurt(m, p, 5, 'projectile', { damagingProjectile: { location: { x: 80.5, y: 66, z: -6 } } }).cancel === false, 'flecha por trás: passa');
  sorte(0.9);
  t(antesHurt(m, p, 5, 'projectile', { damagingProjectile: { location: { x: 80.5, y: 66, z: 6 } } }).cancel === false, 'nem toda flecha é bloqueada (30%)');
  volta();
  p.remove(); limpar();
}

// ---------------------------------------------------------------- Ártemis, Apolo e Hades
console.log('Ártemis, Apolo e Hades');
{
  const p = jogador('Ártemis', 'artemis', 100.5);
  vestir(p, 'artemis');
  await espera(6);
  const perto = mk('olimpo:harpia', 100.5, 10), longe = mk('olimpo:harpia', 100.5, 30);
  { const v = antesHurt(p, perto, 8, 'projectile').damage; t(Math.abs(v - 15.6) < 0.01, 'flecha: 50% mais forte (e a armadura deixa a Força da Lua sempre ligada: x1,3)', String(v)); }
  { const v = antesHurt(p, longe, 8, 'projectile').damage; t(Math.abs(v - 20.8) < 0.01, 'de longe (mais de 20 blocos): dano dobrado', String(v)); }
  t(Math.abs(antesHurt(p, perto, 8, 'entityAttack').damage - 8) < 0.01, 'golpe de espada: normal');
  p.remove(); limpar();

  const a = jogador('Apolônio', 'apolo', 120.5);
  vestir(a, 'apolo');
  const zumbi = mk('minecraft:zombie', 122, 0.5, ['undead', 'monster', 'mob']);
  const aranha = mk('minecraft:spider', 122, 1.5, ['arthropod', 'monster', 'mob']);
  a.hp.currentValue = 10;
  world.hora = 6000;
  let i = LOG.length;
  await espera(125);
  t(desde(i).some((l) => l[0] === 'fogo' && l[1] === 'minecraft:zombie'), 'morto-vivo perto pega fogo');
  t(!desde(i).some((l) => l[0] === 'fogo' && l[1] === 'minecraft:spider'), 'aranha (não é morto-vivo) não');
  t(a.hp.currentValue > 10, 'de dia se cura aos poucos', String(a.hp.currentValue));
  world.hora = 18000;
  a.hp.currentValue = 10;
  i = LOG.length;
  await espera(125);
  t(a.hp.currentValue > 10, 'com a armadura, de noite continua se curando (ela guarda o sol)', String(a.hp.currentValue));
  t(efeito(i, 'minecraft:player', 'weakness').length === 0, 'e não fica fraco');
  world.hora = 6000;
  a.remove(); limpar();

  const hd = jogador('Hadeu', 'hades', 140.5);
  vestir(hd, 'hades');
  i = LOG.length;
  await espera(6);
  t(hd.equip.Head?.typeId === 'olimpo:capacete_hades', 'filho de Hades veste a de Hades');
  t(efeito(i, 'minecraft:player', 'fire_resistance').length > 0, 'Hades: não queima');
  hd.hp.currentValue = 10;
  const m = mk('olimpo:hoplita', 142, 0.5);
  depoisHurt(hd, m, 10);
  t(Math.abs(hd.hp.currentValue - 12) < 0.01, 'cada golpe rouba vida (20% do dano)', String(hd.hp.currentValue));
  depoisHurt(hd, m, 10, 'projectile');
  t(Math.abs(hd.hp.currentValue - 12) < 0.01, 'flecha não rouba vida');
  hd.remove(); limpar();
}


// ---------------------------------------------------------------- força do lugar (graças sem a armadura)
console.log('Força do lugar: cada graça fica forte num lugar ou hora');
{
  const nether = Object.assign(Object.create(dim), { id: 'minecraft:nether' });
  // Poseidon: na água (e mais 10 s depois de sair)
  const po = jogador('Poseida', 'poseidon', 200.5);
  await espera(6);
  let i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length === 0, 'Poseidon seco: sem Força da Água');
  po.isInWater = true;
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0 && efeito(i, 'minecraft:player', 'resistance').length > 0, 'Poseidon na água: Força e Resistência');
  t(efeito(i, 'minecraft:player', 'dolphins_grace').length > 0, 'e nada muito rápido');
  t(desde(i).some((l) => l[0] === 'actionbar' && /Força da Água/.test(l[2])), 'avisa: Força da Água!');
  po.isInWater = false;
  await espera(150);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0, 'saiu da água: dura mais um pouco');
  await espera(60);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length === 0, 'depois de 10 s fora da água, acaba');
  po.hp.currentValue = 10; po.isInWater = true;
  await espera(80);
  t(po.hp.currentValue >= 12, 'na água regenera mais', String(po.hp.currentValue));
  po.isInWater = false; po.hp.currentValue = 20;
  po.remove();

  // Apolo: de dia forte e voa sem limite; de noite perde tudo
  world.hora = 6000;
  const ap = jogador('Apolinário', 'apolo', 220.5);
  await espera(6);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0 && efeito(i, 'minecraft:player', 'resistance').length > 0, 'Apolo de dia: Força e Resistência');
  t(efeito(i, 'minecraft:player', 'weakness').length === 0, 'de dia não fica fraco');
  ap.isOnGround = false; ap.location = { x: 220.5, y: 75, z: 0.5 }; ap.jumpHeld = true; ap.view = { x: 0, y: 0, z: 1 };
  i = LOG.length;
  pula(ap);
  await espera(500);
  const ka = knocks(i, ap);
  t(ka.length >= 490 && Math.abs(ka[0][3] - 0.8) < 0.01, 'Apolo de dia voa sem limite', String(ka.length));
  t(desde(i).some((l) => l[0] === 'actionbar' && /Voo de Apolo: §fsem limite/.test(l[2])), 'mostra: Voo de Apolo sem limite');
  // o sol se põe no meio do voo: desce devagar e sem dano de queda
  world.hora = 13000;
  i = LOG.length;
  await espera(10);
  t(knocks(i, ap).length === 0, 'o sol se pôs: parou de voar');
  t(efeito(i, 'minecraft:player', 'slow_falling').some((l) => l[3] >= 200), 'e desce devagar até o chão');
  t(desde(i).some((l) => l[0] === 'msg' && /Sem o sol, a graça de Apolo some/.test(l[2])), 'avisa que ficou sem o sol');
  t(antesHurt(undefined, ap, 6, 'fall').cancel === true, 'sem dano de queda ao cair');
  ap.isOnGround = true; ap.jumpHeld = false; ap.location = { x: 220.5, y: 65, z: 0.5 };
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'weakness').length > 0, 'de noite: Fraqueza');
  t(efeito(i, 'minecraft:player', 'strength').length === 0, 'e sem Força');
  const z1 = mk('minecraft:zombie', 222, 0.5);
  { const v = antesHurt(z1, ap, 8).damage; t(Math.abs(v - 10) < 0.01, 'de noite leva 25% mais dano', String(v)); }
  ap.slots[0] = new ItemStack('olimpo:reliquia_apolo'); ap.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: ap, itemStack: ap.slots[0] });
  await espera(2);
  t(!desde(i).some((l) => l[0] === 'cooldown') && desde(i).some((l) => l[0] === 'actionbar' && /Sem o sol, a relíquia de Apolo/.test(l[2])), 'de noite a relíquia não funciona');
  ap.hp.currentValue = 10;
  await espera(200);
  t(ap.hp.currentValue === 10, 'de noite não regenera', String(ap.hp.currentValue));
  ap.isOnGround = false; ap.location = { x: 220.5, y: 75, z: 0.5 };
  i = LOG.length;
  pula(ap); ap.jumpHeld = true;
  await espera(10);
  t(knocks(i, ap).length === 0 && desde(i).some((l) => l[0] === 'actionbar' && /Sem o sol, Apolo não voa/.test(l[2])), 'de noite não voa');
  ap.isOnGround = true; ap.jumpHeld = false; ap.location = { x: 220.5, y: 65, z: 0.5 };
  // amanhece
  world.hora = 24000 - 200;
  i = LOG.length;
  await espera(10);
  t(desde(i).some((l) => l[0] === 'msg' && /O sol voltou/.test(l[2])), 'amanheceu: os poderes voltam');
  world.hora = 6000;
  // no Nether não tem sol
  ap.dimension = nether;
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'weakness').length > 0, 'no Nether (sem sol) fica fraco');
  ap.dimension = dim;
  { const v = antesHurt(z1, ap, 8).damage; t(Math.abs(v - 8) < 0.01, 'de dia o dano é normal', String(v)); }
  ap.hp.currentValue = 20;
  ap.remove(); limpar();

  // Ártemis: de noite
  const ar = jogador('Artemísia', 'artemis', 240.5);
  const alvoA = mk('minecraft:zombie', 240.5, 10);
  await espera(6);
  { const v = antesHurt(ar, alvoA, 10, 'projectile').damage; t(Math.abs(v - 10) < 0.01, 'Ártemis de dia: flecha normal', String(v)); }
  world.hora = 18000;
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'speed').length > 0, 'Ártemis de noite: mais rápida');
  { const v = antesHurt(ar, alvoA, 10, 'projectile').damage; t(Math.abs(v - 13) < 0.01, 'e a flecha bate 30% mais forte', String(v)); }
  world.hora = 6000;
  vestir(ar, 'artemis');
  await espera(6);
  { const v = antesHurt(ar, alvoA, 10, 'projectile').damage; t(Math.abs(v - 19.5) < 0.01, 'com a armadura: de dia também (x1,3) mais o poder da armadura (x1,5)', String(v)); }
  ar.remove(); limpar();

  // Zeus: no alto do céu
  const ze = jogador('Zeferino', 'zeus', 260.5);
  await espera(6);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length === 0, 'Zeus no chão (altura 65): normal');
  ze.location = { x: 260.5, y: 120, z: 0.5 };
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0 && efeito(i, 'minecraft:player', 'speed').length > 0, 'Zeus acima da altura 100: Força e Velocidade');
  ze.slots[0] = new ItemStack('olimpo:reliquia_zeus'); ze.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: ze, itemStack: ze.slots[0] });
  await espera(15);
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_zeus' && l[2] === 150), 'no céu o raio recarrega 2x mais rápido (150 em vez de 300)', JSON.stringify(desde(i).filter((l) => l[0] === 'cooldown')));
  ze.location = { x: 260.5, y: 65, z: 0.5 };
  world.afterEvents.weatherChange.fire({ dimension: 'minecraft:overworld', newWeather: 'Thunder', previousWeather: 'Clear' });
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0, 'na chuva (tempestade) também');
  world.afterEvents.weatherChange.fire({ dimension: 'minecraft:overworld', newWeather: 'Clear', previousWeather: 'Thunder' });
  ze.remove();

  // Ares: em batalha
  const as = jogador('Arestides', 'ares', 280.5);
  const za = mk('minecraft:zombie', 282, 0.5);
  await espera(6);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length === 0, 'Ares fora de batalha: normal');
  depoisHurt(as, za, 3);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0 && efeito(i, 'minecraft:player', 'speed').length > 0, 'Ares bateu num monstro: em batalha (Força e Velocidade)');
  await espera(200);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length === 0, '10 s sem lutar: acaba');
  depoisHurt(za, as, 3);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'strength').length > 0, 'apanhou: em batalha de novo');
  vestir(as, 'ares');
  await espera(260);
  i = LOG.length;
  await espera(10);
  t(efeito(i, 'minecraft:player', 'speed').length > 0, 'com a armadura: sempre em batalha');
  // Força III da Sede de Batalha não é rebaixada para Força I
  as.addEffect('strength', 200, { amplifier: 2 });
  i = LOG.length;
  await espera(10);
  t(!efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 0), 'não rebaixa uma Força mais forte');
  as.remove(); limpar();

  // Atena: com escudo na mão
  const at = jogador('Atanásia', 'atena', 300.5);
  const zt = mk('minecraft:zombie', 302, 0.5);
  await espera(6);
  { const v = antesHurt(zt, at, 10).damage; t(Math.abs(v - 8) < 0.01, 'Atena sem escudo: só a graça (20% menos)', String(v)); }
  at.equip.Offhand = new ItemStack('minecraft:shield');
  { const v = antesHurt(zt, at, 10).damage; t(Math.abs(v - 4.8) < 0.01, 'com escudo na mão: 40% menos ainda', String(v)); }
  at.equip.Offhand = undefined;
  vestir(at, 'atena');
  { const v = antesHurt(zt, at, 10).damage; t(Math.abs(v - 4.8) < 0.01, 'com a armadura vale sem escudo', String(v)); }
  at.remove(); limpar();

  // explicação da graça (agachado com a relíquia)
  const ex = jogador('Explicadinho', 'poseidon', 320.5);
  ex.slots[0] = new ItemStack('olimpo:reliquia_poseidon'); ex.selectedSlotIndex = 0; ex.view = { x: 0, y: -1, z: 0 };   // olhando para o chão (agachado agora é a Prisão de Água)
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: ex, itemStack: ex.slots[0] });
  await espera(2);
  t(desde(i).some((l) => l[0] === 'msg' && /Força do lugar: §fencostado na água/.test(l[2])), 'a explicação da graça fala da força do lugar');
  ex.remove();
}

// ---------------------------------------------------------------- sorteio
console.log('Sorteio da graça');
{
  const vistos = {};
  const novos = [];
  for (let k = 0; k < 200; k++) {
    const q = new Player('Sorteado' + k, { x: 400.5, y: 65, z: 0.5 }, dim); ENTS.push(q); novos.push(q);
    world.afterEvents.playerSpawn.fire({ player: q, initialSpawn: true });
  }
  await espera(65);
  for (const q of novos) { const g = String(q.getDynamicProperty('olimpo:graca')); vistos[g] = (vistos[g] ?? 0) + 1; q.remove(); }
  t(!vistos.zeus && !vistos.poseidon && !vistos.hades, 'Zeus, Poseidon e Hades não saem no sorteio', JSON.stringify(vistos));
  t(['ares', 'atena', 'hermes', 'artemis', 'apolo'].every((g) => vistos[g] > 20), 'os outros 5 saem com chances parecidas', JSON.stringify(vistos));
  await espera(100);
}

// ---------------------------------------------------------------- altar
console.log('Altar: Adamante + relíquia vira a armadura do deus');
{
  const p = jogador('Hermes', 'hermes', 160.5);
  await espera(6);
  const altar = { typeId: 'olimpo:altar', x: 160, y: 65, z: 3, dimension: dim, center: () => ({ x: 160.5, y: 65.5, z: 3.5 }) };
  p.slots[0] = new ItemStack('olimpo:reliquia_hermes'); p.selectedSlotIndex = 0;
  let i = LOG.length;
  COMP['olimpo:altar'].onPlayerInteract({ player: p, block: altar });
  await espera(2);
  t(desde(i).some((l) => l[0] === 'msg' && /Falta vestir: Capacete, Peitoral, Calças, Botas de Adamante/.test(l[2])), 'sem o Adamante: explica o que falta');
  PECAS.forEach((k, n) => { p.equip[SL[n]] = new ItemStack(`olimpo:${k}_adamante`); });
  p.equip.Chest.getComponent('minecraft:enchantable').addEnchantments([{ type: { id: 'protection' }, level: 4 }]);
  await espera(12);
  i = LOG.length;
  COMP['olimpo:altar'].onPlayerInteract({ player: p, block: altar });
  await espera(2);
  t(PECAS.every((k, n) => p.equip[SL[n]]?.typeId === `olimpo:${k}_hermes`), 'as 4 peças viraram a Armadura de Hermes');
  t(p.equip.Chest.getComponent('minecraft:enchantable').getEnchantments()[0]?.level === 4, 'os encantamentos continuam');
  t(/filhos de Hermes/.test(p.equip.Head.lore?.[0] ?? ''), 'a peça diz de quem é');
  t(desde(i).some((l) => l[0] === 'title' && /Armadura de Hermes/.test(l[2])), 'título na tela');
  t(!desde(i).some((l) => l[0] === 'spawn' && /olimpo:/.test(l[1])), 'não invoca chefão');
  // relíquia de outro deus
  despir(p);
  PECAS.forEach((k, n) => { p.equip[SL[n]] = new ItemStack(`olimpo:${k}_adamante`); });
  p.slots[0] = new ItemStack('olimpo:reliquia_zeus');
  await espera(12);
  i = LOG.length;
  COMP['olimpo:altar'].onPlayerInteract({ player: p, block: altar });
  await espera(2);
  t(p.equip.Head?.typeId === 'olimpo:capacete_adamante' && desde(i).some((l) => l[0] === 'actionbar' && /não responde/.test(l[2])), 'relíquia de outro deus: nada acontece');
  // usar a relíquia mirando no altar também funciona (e não solta o poder)
  p.slots[0] = new ItemStack('olimpo:reliquia_hermes');
  p.getBlockFromViewDirection = () => ({ block: altar });
  await espera(12);
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: p, itemStack: p.slots[0] });
  await espera(2);
  t(p.equip.Feet?.typeId === 'olimpo:botas_hermes', 'usar a relíquia mirando no altar também transforma');
  t(!desde(i).some((l) => l[0] === 'cooldown'), 'e não gasta o poder da relíquia');
  p.remove(); limpar();
  // Zeus e Poseidon (Três Grandes): a armadura não nasce do Adamante
  const zz = jogador('Zelão', 'zeus', 170.5);
  PECAS.forEach((k, n) => { zz.equip[SL[n]] = new ItemStack(`olimpo:${k}_adamante`); });
  zz.slots[0] = new ItemStack('olimpo:reliquia_zeus'); zz.selectedSlotIndex = 0;
  await espera(12);
  i = LOG.length;
  COMP['olimpo:altar'].onPlayerInteract({ player: zz, block: { ...altar, x: 170 } });
  await espera(2);
  t(zz.equip.Head?.typeId === 'olimpo:capacete_adamante' && desde(i).some((l) => l[0] === 'msg' && /Três Grandes/.test(l[2])), 'Zeus: a armadura não nasce do Adamante (vença o Zeus no altar dele)');
  zz.remove();
}

// ---------------------------------------------------------------- baús dos covis
console.log('Baús dos covis: sem peças de Hades, mais ouro e Adamante');
{
  const loc = { x: 500, y: 60, z: 500 };
  const conteudo = () => (BAUS.get('500,60,500')?.itens ?? []).filter(Boolean);
  for (const tipo of ['minotauro', 'medusa', 'hidra', 'ciclope']) {
    for (const v of [0.1, 0.9]) {
      sorte(v);
      CV.encherBau(dim, { bau: loc, t: tipo });
      volta();
      t(!conteudo().some((x) => /_hades$/.test(x.typeId)), `covil ${tipo}: nenhuma peça de Hades no baú`);
    }
  }
  sorte(0.1);
  CV.encherBau(dim, { bau: loc, t: 'medusa' });
  volta();
  const ouro = conteudo().filter((x) => x.typeId === 'minecraft:gold_ingot').reduce((n, x) => n + x.amount, 0);
  t(conteudo().filter((x) => x.typeId === 'minecraft:gold_ingot').length >= 2 && ouro >= 7, 'mais ouro no lugar da peça', String(ouro));
  t(conteudo().some((x) => x.typeId === 'olimpo:adamante'), 'com sorte, um Lingote de Adamante');
  sorte(0.9);
  CV.encherBau(dim, { bau: loc, t: 'medusa' });
  volta();
  t(!conteudo().some((x) => x.typeId === 'olimpo:adamante'), 'sem sorte, sem Adamante (no covil da Medusa)');
}

console.log(`\narmaduras: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
