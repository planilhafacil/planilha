// Testa os movimentos dos chefões dos covis (Parte 4 do realismo), no mock: qual movimento o script toca, quando,
// em qual controlador, se os golpes no meio de um movimento maior ficam só no som, e se todos existem no pacote.
import * as mc from '@minecraft/server';
import fs from 'fs';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const MV = await import('./movchefes.js');
const { DURACAO, REACAO, QUADROS } = await import('./movchefes_dados.js');
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: () => {} }, blockComponentRegistry: { registerCustomComponent: () => {} } });

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const CHEFES = ['minotauro', 'medusa', 'hidra', 'ciclope'];
const FAM = Object.fromEntries([...CHEFES, 'cerbero'].map((c) => [`olimpo:${c}`, [c, 'olimpo_chefe', 'monster', 'mob']]));
const mk = (id, x, z, view = { x: 0, y: 0, z: -1 }) => { const e = new Entity(id, { x, y: 65, z }, dim); e.families = FAM[id] || ['monster', 'mob']; e.view = view; ENTS.push(e); return e; };
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const bate = (quem, alvo, dano = 5, causa = 'entityAttack') => {
  const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false };
  world.beforeEvents.entityHurt.fire(ev);
  if (!ev.cancel) world.afterEvents.entityHurt.fire({ hurtEntity: alvo, damageSource: ev.damageSource, damage: ev.damage });
  return ev;
};
/** movimentos tocados por um chefão: { nome, ctl, stop, quando } */
const movs = (i, e) => {
  const P = `animation.olimpo.${e.typeId.slice(7)}.`;
  return desde(i).filter((l) => l[0] === 'anim' && l[1] === e.typeId && String(l[2]).startsWith(P)).map((l) => ({ nome: l[2].slice(P.length), ctl: l[3], stop: l[4] }));
};
const nomes = (i, e) => movs(i, e).map((m) => m.nome);
const sons = (i, re) => desde(i).filter((l) => l[0] === 'som' && re.test(l[1]));
/** espera até o chefão tocar o movimento (volta o índice do LOG logo antes dele, ou -1) */
async function esperaMov(e, nome, max = 300) {
  const i0 = LOG.length;
  for (let k = 0; k < max; k++) {
    await espera(1);
    const j = desde(i0).findIndex((l) => l[0] === 'anim' && l[1] === e.typeId && l[2] === `animation.olimpo.${e.typeId.slice(7)}.${nome}`);
    if (j >= 0) return i0 + j;
  }
  return -1;
}

// ---------------------------------------------------------------- pacote
console.log('Pacote: animações dos chefões');
for (const c of CHEFES) {
  const arq = `../olimpo/addon/LendasDoOlimpo_RP/animations/olimpo_${c}.animation.json`;
  const A = JSON.parse(fs.readFileSync(arq, 'utf8')).animations;
  const d = DURACAO[`olimpo:${c}`];
  const faltam = Object.keys(d).filter((n) => !A[`animation.olimpo.${c}.${n}`]);
  t(faltam.length === 0, `${c}: os ${Object.keys(d).length} movimentos existem no pacote`, faltam.join(','));
  const erradas = Object.entries(d).filter(([n, tq]) => {
    const a = A[`animation.olimpo.${c}.${n}`];
    if (!a) return true;
    if (tq < 0) return !(a.loop === true || a.loop === 'hold_on_last_frame');
    return a.loop || Math.round(a.animation_length * 20) !== tq;
  }).map(([n]) => n);
  t(erradas.length === 0, `${c}: duração e repetição de cada movimento batem com o script`, erradas.join(','));
  // o render controller e a geometria: a pedra na mão do Ciclope
  if (c === 'ciclope') {
    const rc = JSON.parse(fs.readFileSync('../olimpo/addon/LendasDoOlimpo_RP/render_controllers/olimpo.render_controllers.json', 'utf8'));
    const v = JSON.stringify(rc.render_controllers['controller.render.olimpo.ciclope'] ?? {});
    t(/pedra_mao/.test(v) && /olimpo:pedra_na_mao/.test(v), 'Ciclope: a pedra da mão só aparece com a propriedade pedra_na_mao');
  }
}
t(QUADROS.pisao === 24 && QUADROS.pegaPedra < QUADROS.soltaPedra && QUADROS.soltaPedra < DURACAO['olimpo:ciclope'].arremesso, 'quadros do pisão e do arremesso dentro dos movimentos');
{
  const bp = JSON.parse(fs.readFileSync('../olimpo/addon/LendasDoOlimpo_BP/entities/olimpo_ciclope.json', 'utf8'));
  t(bp['minecraft:entity'].description.properties?.['olimpo:pedra_na_mao']?.client_sync === true, 'Ciclope: propriedade pedra_na_mao (sincroniza com a tela)');
}

const p = new Player('Ana', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
p.view = { x: 0, y: 0, z: 1 };
await espera(5);

// ---------------------------------------------------------------- golpe comum
console.log('Golpe comum');
{
  const b = mk('olimpo:minotauro', 0.5, 3.5);
  let i = LOG.length;
  bate(b, p);
  const m = movs(i, b);
  t(m.length === 1 && m[0].nome === 'golpe' && m[0].ctl === 'olimpo_acao', 'Minotauro bate: golpe no controlador de ação', JSON.stringify(m));
  t(sons(i, /minotauro\.ataque/).length === 1, 'com o som de ataque');
  limpar();
  const h = mk('olimpo:hidra', 0.5, 3.5);
  const vistos = new Set();
  for (let k = 0; k < 24; k++) { i = LOG.length; bate(h, p); for (const n of nomes(i, h)) vistos.add(n); await espera(16); }
  t(vistos.has('golpe') && vistos.has('golpe2') && vistos.has('golpe3') && vistos.size === 3, 'Hidra varia a cabeça que morde (golpe, golpe2, golpe3)', [...vistos].join(','));
  limpar();
  const cb = mk('olimpo:cerbero', 0.5, 3.5);
  i = LOG.length;
  bate(cb, p);
  const mc2 = movs(i, cb);
  t(mc2.length === 1 && mc2[0].nome === 'golpe' && mc2[0].ctl === undefined, 'Cérbero (não é de covil) continua com o golpe de antes', JSON.stringify(mc2));
  limpar();
}

// ---------------------------------------------------------------- combo
console.log('Combo dos chefões');
{
  await espera(20);
  const b = mk('olimpo:minotauro', 0.5, 3.5);
  const iC = await esperaMov(b, 'combo', 400);
  t(iC > 0 && movs(iC, b)[0].ctl === 'olimpo_acao', 'Minotauro: o combo toca o movimento inteiro');
  t(MV.ocupado(b), 'no combo ele fica ocupado');
  await espera(DURACAO['olimpo:minotauro'].combo + 2);
  const d = desde(iC).filter((l) => l[0] === 'damage' && l[1] === 'minecraft:player' && l[4] === 'olimpo:minotauro');
  t(d.length === 3, '3 golpes acertam', JSON.stringify(d));
  t(!nomes(iC, b).includes('golpe'), 'os golpes do combo não cortam o movimento (sem golpe solto por cima)', nomes(iC, b).join(','));
  t(sons(iC, /minotauro\.ataque/).length === 3, 'cada golpe do combo tem som de ataque', sons(iC, /minotauro\.ataque/).length);
  t(!MV.ocupado(b), 'acabou o combo: livre');
  // defesa perfeita: tonto curto
  p.equip.Offhand = new ItemStack('minecraft:shield');
  const iC2 = await esperaMov(b, 'combo', 500);
  await espera(14);
  const i = LOG.length;
  world.afterEvents.playerButtonInput.fire({ player: p, button: 'Sneak', newButtonState: 'Pressed' });
  await espera(10);
  t(iC2 > 0 && nomes(i, b).includes('tonto_curto'), 'defesa perfeita: o chefão leva o tranco (tonto_curto)', nomes(i, b).join(','));
  world.afterEvents.playerButtonInput.fire({ player: p, button: 'Sneak', newButtonState: 'Released' });
  p.equip.Offhand = undefined;
  limpar();
  for (const c of ['medusa', 'hidra', 'ciclope']) {
    const e = mk(`olimpo:${c}`, 0.5, 3.5);
    const k = await esperaMov(e, 'combo', 500);
    t(k > 0, `${c}: combo com movimento próprio`);
    limpar();
  }
}

// ---------------------------------------------------------------- investida do Minotauro
console.log('Investida do Minotauro');
{
  await espera(20);
  p.location = { x: 0.5, y: 65, z: 0.5 };
  const b = mk('olimpo:minotauro', 0.5, 12.5);
  const iI = await esperaMov(b, 'investida', 400);
  t(iI > 0, 'abaixa e raspa o pé (investida)');
  t(iI > 0 && movs(iI, b)[0].stop === '0', 'segura a pose até disparar');
  const iK = await esperaMov(b, 'carga', 40);
  t(iK > 0 && movs(iK, b)[0].stop === '0', 'dispara correndo (carga em loop)');
  const iR = await esperaMov(b, 'recupera', 60);
  t(iR > 0, 'no fim da corrida: recupera');
  t(desde(iI).filter((l) => l[0] === 'damage' && l[1] === 'minecraft:player').length === 1, 'acertou o jogador uma vez');
  t(!nomes(iI, b).includes('golpe'), 'a chifrada da investida não corta a corrida', nomes(iI, b).join(','));
  limpar();
  // parede: fica tonto
  p.location = { x: 0.5, y: 65, z: 0.5 };
  for (let x = -3; x <= 3; x++) for (let y = 65; y <= 68; y++) dim.setBlockType({ x, y, z: 6 }, 'minecraft:stone');
  const b2 = mk('olimpo:minotauro', 0.5, 12.5);
  await esperaMov(b2, 'carga', 500);
  const iT = await esperaMov(b2, 'tonto', 60);
  t(iT > 0, 'bateu na parede: tonto (3,5 s)');
  t(MV.ocupado(b2) && !nomes(iT, b2).includes('recupera'), 'tonto segura o corpo');
  await espera(75);
  t(!MV.ocupado(b2), 'passou o tonto: livre');
  for (let x = -3; x <= 3; x++) for (let y = 65; y <= 68; y++) dim.setBlockType({ x, y, z: 6 }, 'minecraft:air');
  limpar();
}

// ---------------------------------------------------------------- Ciclope: investida, pisão e pedra
console.log('Ciclope');
{
  await espera(20);
  p.location = { x: 0.5, y: 65, z: 0.5 };
  const c = mk('olimpo:ciclope', 0.5, 12.5);
  const iI = await esperaMov(c, 'investida', 600);
  t(iI > 0, 'investida: abaixa e mira');
  const iK = await esperaMov(c, 'carga', 40);
  t(iK > 0, 'dispara (carga)');
  const iR = await esperaMov(c, 'recupera', 60);
  t(iR > 0, 'recupera no fim');
  limpar();
  // pisão (5,8 blocos: longe do combo, perto do pisão)
  const c2 = mk('olimpo:ciclope', 0.5, 6.3);
  const iP = await esperaMov(c2, 'pisao', 400);
  t(iP > 0, 'pisão: ergue a perna');
  await espera(QUADROS.pisao + 4);
  const exp = desde(iP).findIndex((l) => l[0] === 'som' && l[1] === 'random.explode');
  t(exp > 0, 'o pé bate no chão no quadro certo (explosão)');
  t(!nomes(iP, c2).includes('golpe') && sons(iP, /ciclope\.ataque/).length >= 1, 'no pisão o golpe fica só no som');
  limpar();
  // pedra: o jogo atira do olho -> some, e o Ciclope pega, ergue e joga com a mão
  p.location = { x: 0.5, y: 65, z: 0.5 };
  const c3 = mk('olimpo:ciclope', 0.5, 16.5);
  await espera(2);
  let i = LOG.length;
  const pv = new Entity('olimpo:pedra', { x: 0.5, y: 68, z: 16 }, dim); pv.proj = { owner: c3, shoot() {} }; ENTS.push(pv);
  world.afterEvents.entitySpawn.fire({ entity: pv, cause: 'Spawned' });
  t(!pv.isValid, 'a pedra que sai do olho some');
  t(nomes(i, c3)[0] === 'arremesso', 'o Ciclope começa o arremesso');
  await espera(QUADROS.pegaPedra);
  t(c3.props['olimpo:pedra_na_mao'] === true, 'pegou a pedra do chão (aparece na mão)');
  await espera(QUADROS.soltaPedra - QUADROS.pegaPedra);
  const tiro = desde(i).filter((l) => l[0] === 'tiro' && l[1] === 'olimpo:pedra');
  t(c3.props['olimpo:pedra_na_mao'] === false, 'soltou: some da mão');
  t(tiro.length === 1 && tiro[0][2] === 'olimpo:ciclope', 'a pedra sai voando com o Ciclope de dono', JSON.stringify(tiro));
  t(tiro.length === 1 && tiro[0][5] < -1 && tiro[0][4] > 0, 'vai na direção do jogador, em arco (sobe e cai)', JSON.stringify(tiro));
  const nova = ENTS.find((e) => e.typeId === 'olimpo:pedra' && e.isValid);
  t(!!nova && nova.hasTag('olimpo_pedra_mao') && nova.location.y > c3.getHeadLocation().y + 0.5, 'a pedra nova sai do alto da mão (e não some)', JSON.stringify(nova?.location));
  t(sons(i, /ciclope\.arremesso/).length === 1, 'grito de esforço no arremesso');
  // ocupado (no pisão): não arremessa
  await espera(30);
  i = LOG.length;
  MV.acao(c3, 'pisao');
  const pv2 = new Entity('olimpo:pedra', { x: 0.5, y: 68, z: 16 }, dim); pv2.proj = { owner: c3, shoot() {} }; ENTS.push(pv2);
  world.afterEvents.entitySpawn.fire({ entity: pv2, cause: 'Spawned' });
  await espera(20);
  t(!pv2.isValid && !nomes(i, c3).includes('arremesso') && !desde(i).some((l) => l[0] === 'tiro'), 'no meio do pisão não arremessa');
  // cortado no meio (levou o tranco): a pedra cai da mão
  await espera(40);
  i = LOG.length;
  const pv3 = new Entity('olimpo:pedra', { x: 0.5, y: 68, z: 16 }, dim); pv3.proj = { owner: c3, shoot() {} }; ENTS.push(pv3);
  world.afterEvents.entitySpawn.fire({ entity: pv3, cause: 'Spawned' });
  await espera(8);
  MV.acao(c3, 'tonto_curto');
  await espera(10);
  t(nomes(i, c3).includes('arremesso') && !desde(i).some((l) => l[0] === 'tiro') && c3.props['olimpo:pedra_na_mao'] === false, 'arremesso cortado: não joga e a pedra sai da mão');
  limpar();
}

// ---------------------------------------------------------------- Medusa
console.log('Medusa');
{
  await espera(20);
  p.location = { x: 0.5, y: 65, z: 0.5 };
  p.view = { x: 0, y: 0, z: -1 }; // de costas
  const m = mk('olimpo:medusa', 0.5, 8.5);
  await espera(20);
  let i = LOG.length;
  p.view = { x: 0, y: 0, z: 1 }; // olha para ela
  const iO = await esperaMov(m, 'olhar', 20);
  t(iO > 0 && movs(iO, m)[0].stop === '0', 'olhou para ela: abre os braços e ergue as cobras (segura)');
  await espera(16);
  t(nomes(i, m).filter((n) => n === 'olhar').length === 1, 'continua encarando sem recomeçar o movimento');
  p.view = { x: 0, y: 0, z: -1 };
  const iF = await esperaMov(m, 'olhar_fim', 20);
  t(iF > 0, 'desviou o olhar: ela relaxa (olhar_fim)');
  // olha até virar pedra
  i = LOG.length;
  p.view = { x: 0, y: 0, z: 1 };
  const iP = await esperaMov(m, 'petrificar', 120);
  t(iP > 0, 'virou pedra: as cobras dão o bote (petrificar)');
  t(!nomes(iP, m).includes('golpe'), 'sem golpe solto por cima do bote');
  t(sons(iP, /medusa\.petrificar/).length === 1, 'som de virar pedra');
  p.view = { x: 0, y: 0, z: -1 };
  await espera(200);
  limpar();
}

// ---------------------------------------------------------------- Hidra
console.log('Hidra');
{
  p.location = { x: 0.5, y: 65, z: 0.5 };
  p.view = { x: 0, y: 0, z: 1 };
  const h = mk('olimpo:hidra', 0.5, 9.5);
  const iC = await esperaMov(h, 'cuspe', 300);
  t(iC > 0, 'empina a cabeça e cospe (cuspe)');
  const veneno = (i) => desde(i).findIndex((l) => l[0] === 'effect' && l[1] === 'minecraft:player' && l[2] === 'poison');
  t(iC > 0 && veneno(iC) < 0, 'o veneno ainda não saiu no começo do movimento');
  await espera(QUADROS.cuspe + 1);
  t(veneno(iC) > 0, `o veneno sai no quadro em que a boca vem para frente (${QUADROS.cuspe} tiques)`);
  t(sons(iC, /hidra\.cuspe/).length === 1, 'som do cuspe');
  // ferida sem fogo: cabeça nova nasce
  let i = LOG.length;
  for (let k = 0; k < 20 && h.props['olimpo:cabecas'] !== 4; k++) { bate(p, h, 3); await espera(64); }
  const r = desde(i).filter((l) => l[0] === 'anim' && l[1] === 'olimpo:hidra' && /nasce4/.test(l[2]));
  t(h.props['olimpo:cabecas'] === 4 && r.length === 1 && r[0][3] === 'olimpo_reacao', 'cabeça nova: nasce4 no controlador de reação', JSON.stringify(r));
  i = LOG.length;
  for (let k = 0; k < 20 && h.props['olimpo:cabecas'] !== 5; k++) { bate(p, h, 3); await espera(64); }
  t(h.props['olimpo:cabecas'] === 5 && desde(i).some((l) => l[0] === 'anim' && /hidra\.nasce5/.test(l[2])), 'quinta cabeça: nasce5');
  // fogo: queima uma cabeça e ela recua com medo
  i = LOG.length;
  h.onfire = { onFireTicksRemaining: 40 };
  bate(p, h, 3, 'fire');
  const md = desde(i).filter((l) => l[0] === 'anim' && /hidra\.medo/.test(l[2]));
  t(h.props['olimpo:cabecas'] === 4 && md.length === 1 && md[0][3] === 'olimpo_reacao', 'fogo queimou uma cabeça: medo (reação)', JSON.stringify(md));
  h.onfire = undefined;
  limpar();
}

// ---------------------------------------------------------------- fúria e o vigia
console.log('Fúria e vigia');
{
  const b = mk('olimpo:minotauro', 0.5, 30.5);
  await espera(4);
  let i = LOG.length;
  MV.acao(b, 'golpe');
  b.hp.currentValue = 8;
  await espera(8);
  t(!nomes(i, b).includes('furia') || nomes(i, b).indexOf('furia') > nomes(i, b).indexOf('golpe'), 'fúria espera o golpe acabar');
  await espera(20);
  t(nomes(i, b).filter((n) => n === 'furia').length === 1, 'metade da vida: ruge de fúria (uma vez)', nomes(i, b).join(','));
  t(sons(i, /minotauro\.grito/).length >= 1, 'com o grito');
  // movimento sem fim que ninguém renova termina sozinho
  i = LOG.length;
  MV.acao(b, 'carga', 8);
  await espera(14);
  t(nomes(i, b).join(',') === 'carga,recupera', 'carga esquecida termina sozinha com recupera', nomes(i, b).join(','));
  i = LOG.length;
  const m = mk('olimpo:medusa', 40.5, 40.5);
  MV.acao(m, 'olhar', 8);
  await espera(14);
  t(nomes(i, m).join(',') === 'olhar,olhar_fim', 'olhar esquecido termina com olhar_fim');
  t(MV.acao(mk('olimpo:cerbero', 60, 60), 'combo') === false && MV.reacao(m, 'golpe') === false && MV.acao(m, 'medo') === false, 'só toca o que cada chefão tem (e reação só no controlador de reação)');
  limpar();
}

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
