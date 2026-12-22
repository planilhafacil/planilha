// Em quem os golpes especiais pegam (2.5.1): monstros e animais sem dono, com as 10 armas da Arena, as armas dos deuses e
// as dos chefões. Bichos domados, com nome, na coleira, com sela ou montados, aldeões, povo das vilas e golens: nunca.
// As graças e o respingo do golpe comum continuam só em monstros.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }
const [AL, AR, AD, AC, H, P, Z] = await Promise.all(['alvos', 'armas_arena', 'armas_deuses', 'armas', 'hades', 'poseidon', 'zeus'].map((m) => import(`./${m}.js`)));
const COMP = {};
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } }, blockComponentRegistry: { registerCustomComponent: () => {} } });
let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) ok++; else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const levou = new Map();
/** cria um bicho que anota tudo que fazem com ele */
const mk = (id, x, z, fam, comps = {}, nome, y = 65) => {
  const e = new Entity(id, { x, y, z }, dim); e.families = fam; e.nameTag = nome ?? ''; ENTS.push(e); levou.set(e, 0);
  const conta = () => { levou.set(e, levou.get(e) + 1); return true; };
  e.applyDamage = conta; e.applyKnockback = conta;
  if (!fam.includes('olimpo_barco')) e.applyImpulse = conta;   // o barco se mexe sozinho na água (barcos.js)
  e.addEffect = conta; e.setOnFire = conta;
  const velho = e.getComponent.bind(e);
  e.getComponent = (c) => (c in comps ? comps[c] : velho(c));
  return e;
};
const limpar = () => { for (const e of [...ENTS]) e.remove(); levou.clear(); };
let nj = 0;
const jogador = (g) => { const p = new Player('J' + ++nj, { x: 0.5, y: 65, z: 0.5 }, dim); p.setDynamicProperty('olimpo:graca', g); p.isOnGround = true; ENTS.push(p);
  p.applyKnockback = (h) => { p.location = { ...p.location, x: p.location.x + h.x, z: p.location.z + h.z }; }; return p; };
const MOB = ['mob'];
const ANIMAIS = ['cow', 'sheep', 'chicken', 'pig', 'wolf', 'horse', 'salmon', 'camel', 'hoglin'];
const PROTEGIDOS = [
  ['lobo domado', 'minecraft:wolf', MOB, { 'minecraft:is_tamed': {} }], ['gato domado', 'minecraft:cat', MOB, { 'minecraft:tameable': { isTamed: true } }],
  ['cavalo com sela', 'minecraft:horse', MOB, { 'minecraft:is_saddled': {} }], ['cavalo domado', 'minecraft:horse', MOB, { 'minecraft:tamemount': { isTamed: true } }],
  ['porco montado', 'minecraft:pig', MOB, { 'minecraft:rideable': { getRiders: () => [{}] } }], ['vaca na coleira', 'minecraft:cow', MOB, { 'minecraft:leashable': { isLeashed: true } }],
  ['ovelha com nome', 'minecraft:sheep', MOB, {}, 'Dolly'], ['aldeão', 'minecraft:villager_v2', ['villager', 'mob']], ['vendedor', 'minecraft:wandering_trader', MOB],
  ['golem de ferro', 'minecraft:iron_golem', ['irongolem', 'mob']], ['povo da vila', 'olimpo:povo_campones', ['olimpo_grego', 'mob']],
  ['Pégaso', 'olimpo:pegaso', ['horse', 'mob']], ['Cerberinho', 'olimpo:cerberinho', ['wolf', 'mob']], ['barco', 'olimpo:trirreme', ['olimpo_barco', 'inanimate']],
  ['mochila', 'olimpo:mochila_aberta', ['olimpo_mochila', 'inanimate']], ['guerreiro aliado', 'olimpo:sombra_guerreiro', ['olimpo_aliado', 'mob']]];
const na = (p, id) => { const it = new ItemStack(id); p.slots[0] = it; p.selectedSlotIndex = 0; return it; };
/** [nome, graça, faz(p), quem está na frente e a que distância] */
const GOLPES = [
  ...AR.ARMAS.map((a) => ['Arena: ' + a, undefined, (p) => AR.aoUsar(p, na(p, `olimpo:arena_${a}_lendaria`))]),
  ['Machado do Minotauro', undefined, (p) => AC.ondaDeTerra(p)], ['Martelo do Ciclope', undefined, (p) => AC.terremoto(p)],
  ['Cabeça da Medusa', undefined, (p) => COMP['olimpo:cabeca_medusa'].onUse({ source: p })],
  ...['ares', 'atena', 'hermes', 'artemis', 'apolo'].map((g) => ['arma de ' + g, g, (p) => AD.aoUsar(p, na(p, Object.entries(AD.DEUS_DA_ARMA ?? {}).find(([, d]) => d === g)?.[0]))]),
  ['Bidente de Hades', 'hades', (p) => H.abrirTerra(p)], ['Tridente de Poseidon', 'poseidon', (p) => P.maremoto(p)], ['Raio Mestre', 'zeus', (p) => Z.arremessarRaioMestre(p)]];
t(!!AD.DEUS_DA_ARMA, 'lista das armas dos deuses');

// ---------------------------------------------------------------- cada golpe em cada um
const LONGE = 2.6;
for (const [nome, g, faz] of GOLPES) {
  for (const a of ['cow', 'sheep', 'chicken']) {
    limpar(); const p = jogador(g), m = mk('minecraft:' + a, 0.5, 0.5 + LONGE, MOB);
    m.getHeadLocation = () => ({ x: m.location.x, y: m.location.y + (a === 'chicken' ? 0.6 : 1.2), z: m.location.z });
    const d = { x: 0, y: (a === 'chicken' ? 65.4 : 65.8) - 66.6, z: LONGE }, l = Math.hypot(d.y, d.z); p.view = { x: 0, y: d.y / l, z: d.z / l };   // olha para o bicho
    faz(p); await espera(30);
    t(levou.get(m) > 0, `${nome} pega em ${a}`);
  }
  { limpar(); const p = jogador(g), m = mk('minecraft:zombie', 0.5, 0.5 + LONGE, ['monster', 'mob']); p.view = { x: 0, y: -0.2, z: 0.98 }; faz(p); await espera(30); t(levou.get(m) > 0, `${nome} continua pegando em monstro`); }
  for (const [quem, id, fam, comps, nm] of PROTEGIDOS) {
    limpar(); const p = jogador(g), m = mk(id, 0.5, 0.5 + LONGE, fam, comps, nm); p.view = { x: 0, y: -0.2, z: 0.98 };
    faz(p); await espera(30);
    t(levou.get(m) === 0, `${nome} não machuca: ${quem}`, levou.get(m));
  }
}
// ---------------------------------------------------------------- Foice agachado (para o tempo) e flecha da Hidra
for (const [m0, quer] of [[['minecraft:cow', MOB], true], [['minecraft:cow', MOB, {}, 'Mimosa'], false]]) {
  limpar(); const p = jogador(), z0 = mk('minecraft:zombie', 0.5, 2, ['monster', 'mob']), m = mk(m0[0], 2.5, 2, m0[1], m0[2] ?? {}, m0[3]); p.isSneaking = true; AC.golpeFoice(p, z0); await espera(5);
  t(levou.get(m) > 0 === quer, `Foice de Cronos ${quer ? 'congela' : 'não congela'} a vaca ${m0[3] ?? ''}`);
}
// ---------------------------------------------------------------- todos os animais e a galinha baixinha
for (const a of ANIMAIS) { limpar(); const m = mk('minecraft:' + a, 0.5, 2, MOB); t(AL.alvos(dim, { x: 0.5, y: 65, z: 0.5 }, 5).includes(m), `alvo: ${a}`); }
{ limpar(); const m = mk('minecraft:chicken', 0.5, 2, MOB); m.getHeadLocation = () => ({ x: 0.5, y: 65.6, z: 2 });
  t(!AD.monstroNoCaminho(dim, { x: 0.5, y: 66.6, z: 2 }, 0.7) && AD.monstroNoCaminho(dim, { x: 0.5, y: 65.6, z: 2 }, 0.7) === m, 'a lança que passa por cima da galinha não acerta; a que vai no corpo acerta'); }
{ limpar(); const v = mk('minecraft:cow', 0.5, 1.5, MOB), z = mk('minecraft:zombie', 0.5, 3, ['monster', 'mob']); t(AL.alvos(dim, { x: 0.5, y: 65, z: 0.5 }, 5)[0] === z && AL.alvos(dim, { x: 0.5, y: 65, z: 0.5 }, 5)[1] === v, 'monstros vêm primeiro'); }
// ---------------------------------------------------------------- o que continua só em monstros
{ limpar(); const p = jogador('hades'), v = mk('minecraft:cow', 0.5, 2.5, MOB); H.toqueDaMorte(p, true); await espera(10); t(levou.get(v) === 0, 'graça de Hades não pega na vaca'); }
{ limpar(); const p = jogador('poseidon'), v = mk('minecraft:cow', 0.5, 2.5, MOB); P.prisaoDeAgua(p, true); await espera(10); t(levou.get(v) === 0, 'graça de Poseidon não pega na vaca'); }
{ limpar(); const p = jogador('zeus'), v = mk('minecraft:cow', 0.5, 2.5, MOB); Z.pousoDoTrovao(p, true); await espera(20); t(levou.get(v) === 0, 'graça de Zeus não pega na vaca'); }
{ limpar(); const p = jogador('zeus'), a = mk('minecraft:cow', 0.5, 2.5, MOB), b = mk('minecraft:cow', 1.5, 3.5, MOB); Z.golpeRaioMestre(p, a); COMP['olimpo:machado_duplo'].onHitEntity({ hadEffect: true, attackingEntity: p, hitEntity: a }); await espera(12);
  t(levou.get(b) === 0, 'golpe comum numa vaca não respinga no resto do rebanho'); }
void world; void LOG;
console.log(`alvos: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
