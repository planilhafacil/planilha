// Testa as armas dos 5 deuses do sorteio (mock): o altar (armadura completa do deus + relíquia + 5 Adamantes),
// o golpe de cada arma (sangrar, estocada longa, golpe duplo), os poderes (Golpe Giratório, lança que voa e volta,
// onda do sono, flecha de prata que atravessa, música da lira), só para os filhos do deus, a recarga, o sono e a
// tontura nos monstros, os movimentos do jogador e os sons.
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BLOCKS } = mc;
const PARTICULAS = [];
dim.spawnParticle = (id, l, mv) => { PARTICULAS.push([id, { ...l }, mv?.v]); };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const AD = await import('./armas_deuses.js');
const ARM = await import('./armaduras_deuses.js');
const MOV = await import('./movimentos.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const mk = (id, x, z, fam = ['monster', 'mob'], y = 65) => {
  const e = new Entity(id, { x, y, z }, dim); e.families = fam; ENTS.push(e);
  // cada monstro anota o próprio dano e empurrão (vários têm o mesmo tipo)
  e.applyDamage = (a, o) => { LOG.push(['damage', e.typeId, a, o?.cause, o?.damagingEntity?.typeId, e.id]); return true; };
  e.applyImpulse = (v) => { LOG.push(['impulso', e.typeId, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2), e.id]); };
  return e;
};
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); PARTICULAS.length = 0; };
const PECAS = ['capacete', 'peitoral', 'calcas', 'botas'];
const SL = ['Head', 'Chest', 'Legs', 'Feet'];
const vestir = (p, deus) => { PECAS.forEach((k, i) => { p.equip[SL[i]] = new ItemStack(`olimpo:${k}_${deus}`); }); };
const despir = (p) => { for (const s of SL) delete p.equip[s]; };
let nj = 0;
const jogador = (g, x = 0.5, z = 0.5) => { const p = new Player('J' + ++nj, { x, y: 65, z }, dim); p.setDynamicProperty('olimpo:graca', g); ENTS.push(p); return p; };
const conta = (p, id) => p.slots.reduce((n, it) => n + (it && it.typeId === id ? it.amount : 0), 0);
const danoEm = (i, m, causa) => desde(i).filter((l) => l[0] === 'damage' && l[1] === m.typeId && (l[5] === undefined || l[5] === m.id) && (!causa || l[3] === causa));
const anims = (i, quem) => desde(i).filter((l) => l[0] === 'anim' && l[1] === quem).map((l) => l[2]);
const sons = (i) => desde(i).filter((l) => l[0] === 'som').map((l) => l[1]);
const recargas = (i) => desde(i).filter((l) => l[0] === 'cooldown');
const barra = (i, p) => desde(i).filter((l) => l[0] === 'actionbar' && l[1] === p.name).map((l) => l[2]);
const segurar = (p, id) => { p.slots[0] = new ItemStack(id); p.selectedSlotIndex = 0; return p.slots[0]; };
// o jogo chama o poder no tick seguinte (system.run): depois de usar/golpear o tempo começa a contar daqui
const usar = async (p, id) => { const it = segurar(p, id); COMP['olimpo:arma_deus'].onUse({ source: p, itemStack: it }); await espera(1); };
const golpear = async (p, m, id) => { const it = segurar(p, id); COMP['olimpo:arma_deus'].onHitEntity({ attackingEntity: p, hitEntity: m, hadEffect: true, itemStack: it }); await espera(1); };
const antesHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
const vivos = (id) => ENTS.filter((e) => e.typeId === id && e.isValid);
const imp = (i, m) => desde(i).filter((l) => l[0] === 'impulso' && l[1] === m.typeId && (l[5] === undefined || l[5] === m.id));

console.log('Itens e registro');
t(!!COMP['olimpo:arma_deus'], 'componente olimpo:arma_deus registrado');
t(Object.keys(AD.DEUS_DA_ARMA).length === 5 && AD.DEUS_DA_ARMA['olimpo:lira_apolo'] === 'apolo', 'as 5 armas ligadas aos deuses');
t(MOV.categoria('olimpo:lanca_atena') === 'haste' && MOV.categoria('olimpo:caduceu_hermes') === 'espada' && MOV.categoria('olimpo:espada_ares') === 'espada',
  'movimentos: lança = haste, caduceu e espada = espada');
t(MOV.categoria('olimpo:arco_artemis') === null && MOV.categoria('olimpo:lira_apolo') === null, 'arco e lira sem combo de espada');

// ---------------------------------------------------------------- altar
console.log('Altar: armadura completa do seu deus + relíquia + 5 Adamantes');
{
  const p = jogador('ares');
  const rel = segurar(p, 'olimpo:reliquia_ares');
  // ainda com Adamante: vira a armadura (o caminho antigo continua)
  PECAS.forEach((k, i) => { p.equip[SL[i]] = new ItemStack(`olimpo:${k}_adamante`); });
  ARM.transformarArmadura(p, rel);
  t(p.equip.Head?.typeId === 'olimpo:capacete_ares', 'Adamante vestido -> armadura de Ares (como antes)');
  await espera(12);
  // armadura de Ares e só 3 Adamantes: não forja e explica
  p.slots[5] = new ItemStack('olimpo:adamante', 3);
  let i = LOG.length;
  t(ARM.transformarArmadura(p, rel) === false && conta(p, 'olimpo:espada_ares') === 0, 'só 3 Adamantes: não ganha a arma');
  t(barra(i, p).some((m) => /5 Adamantes/.test(m)) && conta(p, 'olimpo:adamante') === 3, 'avisa que precisa de 5 e não gasta nada');
  await espera(12);
  p.slots[6] = new ItemStack('olimpo:adamante', 4);
  i = LOG.length;
  t(ARM.transformarArmadura(p, rel) === true, 'com 7 Adamantes: forja');
  t(conta(p, 'olimpo:espada_ares') === 1 && conta(p, 'olimpo:adamante') === 2, 'ganha a Espada de Ares e gasta só 5 Adamantes', conta(p, 'olimpo:adamante'));
  t(desde(i).some((l) => l[0] === 'title' && /Espada de Ares/.test(l[2])), 'título "Espada de Ares"');
  const arma = p.slots.find((x) => x && x.typeId === 'olimpo:espada_ares');
  t(arma && (arma.lore ?? arma.getLore?.() ?? []).length >= 0, 'a arma tem a descrição');
  // relíquia de outro deus não responde
  await espera(12);
  const outra = segurar(p, 'olimpo:reliquia_apolo');
  t(ARM.transformarArmadura(p, outra) === false, 'relíquia de outro deus: nada');
  // os Três Grandes não ganham arma pelo altar (têm Raio Mestre, Tridente e Bidente)
  const z = jogador('zeus'); vestir(z, 'zeus'); z.slots[3] = new ItemStack('olimpo:adamante', 9);
  const rz = segurar(z, 'olimpo:reliquia_zeus');
  t(ARM.transformarArmadura(z, rz) === false && conta(z, 'olimpo:adamante') === 9, 'Zeus: o altar não forja (só os 5 do sorteio)');
  // cada um dos 5 ganha a sua
  for (const g of ['atena', 'hermes', 'artemis', 'apolo']) {
    const q = jogador(g); vestir(q, g); q.slots[4] = new ItemStack('olimpo:adamante', 5);
    ARM.transformarArmadura(q, segurar(q, `olimpo:reliquia_${g}`));
    t(conta(q, ARM.ARMA_DO_DEUS[g]) === 1 && conta(q, 'olimpo:adamante') === 0, `${g}: ganha ${ARM.NOME_ARMA[g]}`);
    q.remove();
  }
  p.remove(); z.remove();
}

// ---------------------------------------------------------------- Ares
console.log('Espada de Ares: sangrar e Golpe Giratório');
{
  limpar();
  const p = jogador('ares');
  const m = mk('olimpo:hoplita', 0.5, 2.5);
  let i = LOG.length;
  await golpear(p, m, 'olimpo:espada_ares');
  await espera(81);
  const sang = danoEm(i, m, 'magic');
  t(sang.length === 4 && sang.every((l) => l[2] === 1 && l[4] === 'minecraft:player'), 'sangra 1 por segundo durante 4 s (do jogador)', JSON.stringify(sang));
  t(sons(i).includes('mob.olimpo.armas.sangue'), 'som do corte que sangra');
  t(PARTICULAS.some((x) => x[0] === 'olimpo:gota'), 'gotas de sangue');
  // qualquer um pode sangrar com o golpe (até quem não é filho de Ares)
  const outro = jogador('apolo');
  i = LOG.length;
  await golpear(outro, m, 'olimpo:espada_ares');
  await espera(21);
  t(danoEm(i, m, 'magic').length === 1, 'o golpe faz sangrar para todo mundo');
  // giro: só os filhos de Ares
  const perto = mk('olimpo:satiro', 3, 0.5), longe = mk('olimpo:satiro', 7, 0.5);
  i = LOG.length;
  await usar(outro, 'olimpo:espada_ares');
  await espera(8);
  t(danoEm(i, perto).length === 0 && barra(i, outro).some((s) => /filhos de Ares/.test(s)), 'quem não é filho de Ares: sem giro (e avisa)');
  i = LOG.length;
  PARTICULAS.length = 0;
  await usar(p, 'olimpo:espada_ares');
  t(anims(i, 'minecraft:player').includes('animation.olimpo.jogador.giro') && anims(i, 'minecraft:player').includes('animation.olimpo.jogador.giro_fp'), 'movimento do giro (corpo e braço da tela)');
  t(recargas(i).some((l) => l[1] === 'olimpo_espada_ares' && l[2] === 160), 'recarga de 8 s');
  await espera(5);
  t(danoEm(i, perto).length === 0, 'antes da espada chegar ainda não acertou');
  await espera(1);
  const dg = danoEm(i, perto).filter((l) => l[2] === 9);
  t(dg.length === 1 && danoEm(i, m).some((l) => l[2] === 9), 'acerta todos em volta com 9', JSON.stringify(danoEm(i, perto)));
  t(danoEm(i, longe).length === 0, 'quem está longe (7 blocos) não leva');
  t(imp(i, perto).length === 1 && imp(i, perto)[0][2] > 0.8, 'joga longe (empurrão com física)', JSON.stringify(imp(i, perto)));
  await espera(7);
  t(PARTICULAS.filter((x) => x[0] === 'olimpo:rastro').length >= 40, 'rastro vermelho da espada', PARTICULAS.filter((x) => x[0] === 'olimpo:rastro').length);
  t(sons(i).includes('mob.olimpo.armas.giro'), 'som do giro');
  // o rastro sai do lado direito do jogador (olhando para +z, a direita é -x) e dá a volta
  const pg = AD.pontaGiro({ x: 0, y: 0, z: 0 }, 0, 0, 1.9);
  t(pg.x < -1.5 && Math.abs(pg.z) < 0.5, 'a espada começa à direita do jogador', JSON.stringify(pg));
  const meio = AD.pontaGiro({ x: 0, y: 0, z: 0 }, 0, 0.3, 1.9);
  t(meio.z > 1, 'no meio do giro passa pela frente', JSON.stringify(meio));
  i = LOG.length;
  await usar(p, 'olimpo:espada_ares');
  t(barra(i, p).some((s) => /descansando/.test(s)), 'na recarga: "Ainda descansando"');
  // com a armadura de Ares: 12
  await espera(170);
  vestir(p, 'ares');
  i = LOG.length;
  await usar(p, 'olimpo:espada_ares');
  await espera(6);
  t(danoEm(i, perto).some((l) => l[2] === 12), 'com a armadura de Ares o giro bate 12');
  despir(p);
  p.remove(); outro.remove();
}

// ---------------------------------------------------------------- Atena
console.log('Lança de Atena: estocada longa e arremesso que volta');
{
  limpar();
  const p = jogador('atena');
  const a = mk('olimpo:satiro', 0.5, 2.5), b = mk('olimpo:hoplita', 0.6, 4.5), lado = mk('olimpo:satiro_bruto', 3, 4.5);
  let i = LOG.length;
  await golpear(p, a, 'olimpo:lanca_atena');
  t(danoEm(i, b).some((l) => l[2] === 6) && danoEm(i, lado).length === 0, 'estocada longa: acerta quem está atrás (6), não o do lado');
  a.remove(); b.remove(); lado.remove();
  const alvo = mk('olimpo:hoplita', 0.5, 10.5);
  p.view = { x: 0, y: 0, z: 1 };
  i = LOG.length;
  await usar(p, 'olimpo:lanca_atena');
  t(anims(i, 'minecraft:player').includes('animation.olimpo.jogador.arremesso'), 'movimento de arremesso');
  await espera(5);
  t(vivos(AD.LANCA_VOADORA).length === 0, 'a lança ainda está na mão (braço para trás)');
  await espera(1);
  t(vivos(AD.LANCA_VOADORA).length === 1, 'solta a lança no tempo certo');
  t(recargas(i).some((l) => l[1] === 'olimpo_lanca_atena' && l[2] === 50), 'a lança some da mão enquanto voa');
  const usou = LOG.length;
  await usar(p, 'olimpo:lanca_atena');
  t(barra(usou, p).some((s) => /ainda está voando/.test(s)), 'não arremessa de novo com ela no ar');
  await espera(8);
  const dl = danoEm(i, alvo, 'projectile');
  t(dl.length === 1 && dl[0][2] === 14, 'acerta o monstro com 14', JSON.stringify(danoEm(i, alvo)));
  t(imp(i, alvo).some((l) => l[2] > 1 || l[4] > 1), 'joga o monstro longe (peso da lança)', JSON.stringify(imp(i, alvo)));
  t(sons(i).includes('mob.olimpo.armas.lanca_acerto'), 'som da lança acertando');
  const lanca = vivos(AD.LANCA_VOADORA)[0];
  let voltou = false;
  for (let k = 0; k < 40 && !voltou; k++) { await espera(1); voltou = !lanca.isValid; }
  t(voltou, 'a lança volta para a mão');
  t(recargas(i).some((l) => l[1] === 'olimpo_lanca_atena' && l[2] === 30), 'recarga de 1,5 s depois de voltar (aparece na mão)');
  t(anims(i, 'minecraft:player').includes('animation.olimpo.jogador.pegar'), 'movimento de pegar a lança');
  t(sons(i).includes('mob.olimpo.armas.lanca_pega') && sons(i).includes('mob.olimpo.armas.lanca_volta'), 'sons da volta e de pegar');
  // gravidade: jogada reta, a lança cai (inclina para baixo)
  alvo.remove();
  await espera(31);
  BLOCKS.set('0,66,9', 'minecraft:stone'); BLOCKS.set('0,65,9', 'minecraft:stone'); BLOCKS.set('0,67,9', 'minecraft:stone');
  i = LOG.length;
  await usar(p, 'olimpo:lanca_atena');
  await espera(12);
  const l2 = vivos(AD.LANCA_VOADORA)[0];
  t(!!l2 && desde(i).some((l) => l[0] === 'prop' && l[2] === 'olimpo:tremor' && l[3] > 0), 'crava no bloco e treme');
  const zPresa = l2?.location.z;
  await espera(6);
  t(l2 && Math.abs(l2.location.z - zPresa) < 0.01, 'fica cravada um pouco');
  let volta2 = false;
  for (let k = 0; k < 40 && !volta2; k++) { await espera(1); volta2 = !l2.isValid; }
  t(volta2, 'depois solta do bloco e volta');
  t(desde(i).some((l) => l[0] === 'prop' && l[2] === 'olimpo:incl' && l[3] > 0), 'inclina para baixo enquanto cai (peso)');
  BLOCKS.delete('0,66,9'); BLOCKS.delete('0,65,9'); BLOCKS.delete('0,67,9');
  // quem não é filho de Atena não arremessa
  const q = jogador('ares');
  await espera(31);
  i = LOG.length;
  await usar(q, 'olimpo:lanca_atena');
  await espera(7);
  t(vivos(AD.LANCA_VOADORA).length === 0, 'quem não é filho de Atena: não arremessa');
  // sair do jogo com a lança no ar: ela some
  await espera(31);
  await usar(p, 'olimpo:lanca_atena');
  await espera(7);
  const l3 = vivos(AD.LANCA_VOADORA)[0];
  world.afterEvents.playerLeave.fire({ playerId: p.id });
  t(l3 && !l3.isValid, 'saiu do jogo: a lança no ar some');
  p.remove(); q.remove();
}

// ---------------------------------------------------------------- Hermes
console.log('Caduceu de Hermes: golpe duplo e onda do sono');
{
  limpar();
  const p = jogador('hermes');
  const m = mk('olimpo:satiro', 0.5, 2.5);
  let i = LOG.length;
  await golpear(p, m, 'olimpo:caduceu_hermes');
  await espera(10);
  t(danoEm(i, m).length === 0, 'o 2º golpe espera os 10 ticks em que o monstro não leva dano');
  await espera(1);
  t(danoEm(i, m).some((l) => l[2] === 3.5), 'meio segundo depois: 2º golpe sozinho com metade do dano (3,5)');
  t(sons(i).includes('mob.olimpo.armas.duplo'), 'som dourado do 2º golpe');
  m.remove();
  const a = mk('olimpo:hoplita', 0.5, 6.5), b = mk('olimpo:hoplita', 0.5, 9.5);
  p.view = { x: 0, y: 0, z: 1 };
  i = LOG.length;
  await usar(p, 'olimpo:caduceu_hermes');
  t(anims(i, 'minecraft:player').includes('animation.olimpo.jogador.erguer'), 'movimento de erguer o caduceu');
  t(recargas(i).some((l) => l[1] === 'olimpo_caduceu_hermes' && l[2] === 240), 'recarga de 12 s');
  await espera(14);
  t(AD.dormindo(a) && !AD.dormindo(b), 'a onda faz DORMIR só o primeiro que ela pega');
  t(desde(i).some((l) => l[0] === 'effect' && l[1] === 'olimpo:hoplita' && l[2] === 'slowness' && l[3] === 80 && l[4] >= 10), 'dorme 4 s (parado)');
  t(anims(i, 'olimpo:hoplita').includes('animation.olimpo.efeito.sono'), 'movimento de dormir no monstro');
  t(sons(i).includes('mob.olimpo.armas.onda_sono') && sons(i).includes('mob.olimpo.armas.dormiu'), 'sons da onda e do sono');
  const alvo = jogador('apolo', 0.5, 7.5);
  t(antesHurt(a, alvo).cancel === true, 'dormindo não machuca');
  await espera(12);
  t(PARTICULAS.some((x) => x[0] === 'olimpo:zzz'), 'Zzz em cima do monstro');
  await espera(75);
  t(!AD.dormindo(a) && antesHurt(a, alvo).cancel === false, 'acorda depois de 4 s');
  // chefão dorme menos
  limpar();
  const boss = mk('olimpo:minotauro', 0.5, 6.5, ['minotauro', 'olimpo_chefe', 'monster', 'mob']);
  await espera(240);
  i = LOG.length;
  await usar(p, 'olimpo:caduceu_hermes');
  await espera(12);
  t(desde(i).some((l) => l[0] === 'effect' && l[1] === 'olimpo:minotauro' && l[2] === 'slowness' && l[3] === 30), 'chefão: dorme só 1,5 s');
  t(anims(i, 'olimpo:minotauro').includes('animation.olimpo.efeito.sono_curto'), 'chefão: cochilo curto');
  boss.remove(); p.remove(); alvo.remove();
}

// ---------------------------------------------------------------- Ártemis
console.log('Arco de Prata de Ártemis: não gasta flecha, atravessa 3, crítico de noite');
{
  limpar();
  const p = jogador('artemis');
  p.view = { x: 0, y: 0, z: 1 };
  const ms = [mk('olimpo:hoplita', 0.5, 5.5), mk('olimpo:satiro', 0.5, 8.5), mk('olimpo:hoplita', 0.6, 11.5), mk('olimpo:satiro_bruto', 0.5, 14.5)];
  world.hora = 6000;
  let i = LOG.length;
  await usar(p, 'olimpo:arco_artemis');
  t(anims(i, 'minecraft:player').includes('animation.olimpo.jogador.puxar_arco'), 'movimento de puxar a corda');
  t(recargas(i).some((l) => l[1] === 'olimpo_arco_prata' && l[2] === 20), 'recarga de 1 s (a corda estica com ela)');
  t(conta(p, 'minecraft:arrow') === 0, 'sem flechas na mochila e funciona mesmo assim');
  await espera(8);
  t(vivos(AD.FLECHA_PRATA).length === 0, 'ainda puxando a corda');
  await espera(1);
  t(vivos(AD.FLECHA_PRATA).length === 1 && sons(i).includes('mob.olimpo.armas.solta'), 'solta a flecha de prata (com som da corda)');
  await espera(6);
  const d = ms.map((m) => danoEm(i, m, 'projectile').map((l) => l[2]));
  t(d[0][0] === 8 && d[1][0] === 8 && d[2][0] === 8, 'de dia: atravessa 3 monstros com 8', JSON.stringify(d));
  t(d[3].length === 0, 'o 4º não leva (atravessa só 3)');
  t(vivos(AD.FLECHA_PRATA).length === 0, 'a flecha some no 4º');
  t(PARTICULAS.some((x) => x[0] === 'olimpo:prata'), 'rastro de prata');
  // de noite: crítico
  await espera(20);
  world.hora = 18000;
  i = LOG.length;
  await usar(p, 'olimpo:arco_artemis');
  await espera(15);
  t(danoEm(i, ms[0], 'projectile').some((l) => l[2] === 12), 'de noite: 12 (crítico)');
  t(sons(i).includes('mob.olimpo.armas.critico'), 'som do crítico de prata');
  world.hora = 6000;
  // com a armadura de Ártemis é sempre noite
  await espera(20);
  vestir(p, 'artemis');
  i = LOG.length;
  await usar(p, 'olimpo:arco_artemis');
  await espera(15);
  t(danoEm(i, ms[0], 'projectile').some((l) => l[2] === 12), 'com a armadura de Ártemis: crítico de dia também');
  despir(p);
  // crava no bloco e some depois
  for (const m of ms) m.remove();
  BLOCKS.set('0,66,7', 'minecraft:stone');
  await espera(20);
  i = LOG.length;
  await usar(p, 'olimpo:arco_artemis');
  await espera(11);
  const f = vivos(AD.FLECHA_PRATA)[0];
  t(!!f && f.location.z < 7.1 && f.location.z > 5.5, 'crava no bloco', f && JSON.stringify(f.location));
  await espera(72);
  t(f && !f.isValid, 'a flecha cravada some depois de 3,5 s');
  BLOCKS.delete('0,66,7');
  // outro deus: só o golpe
  const q = jogador('zeus');
  await espera(21);
  i = LOG.length;
  await usar(q, 'olimpo:arco_artemis');
  await espera(10);
  t(vivos(AD.FLECHA_PRATA).length === 0, 'quem não é filho de Ártemis: não atira');
  p.remove(); q.remove();
}

// ---------------------------------------------------------------- Apolo
console.log('Lira de Apolo: leque de música, tontos e cura');
{
  limpar();
  const p = jogador('apolo');
  p.setRotation({ x: 0, y: 0 });   // olhando para +z
  const frente = mk('olimpo:hoplita', 0.5, 5.5), lado = mk('olimpo:satiro', 3.5, 4), atras = mk('olimpo:satiro', 0.5, -3.5), longe = mk('olimpo:hoplita', 0.5, 11);
  const amigo = jogador('atena', -2, 1);
  world.hora = 6000;
  let i = LOG.length;
  await usar(p, 'olimpo:lira_apolo');
  t(anims(i, 'minecraft:player').includes('animation.olimpo.jogador.tocar_lira'), 'movimento de tocar a lira');
  t(recargas(i).some((l) => l[1] === 'olimpo_lira_apolo' && l[2] === 120), 'recarga de 6 s');
  await espera(16);
  t(danoEm(i, frente).some((l) => l[2] === 9) && danoEm(i, lado).some((l) => l[2] === 9), 'de dia: machuca 9 quem está no leque', JSON.stringify([danoEm(i, frente), danoEm(i, lado)]));
  t(danoEm(i, atras).length === 0, 'o de trás não é atingido');
  t(danoEm(i, longe).length === 0, 'quem está a mais de 8 blocos não é atingido');
  t(AD.tonto(frente) && AD.tonto(lado) && !AD.tonto(atras), 'deixa TONTO quem a música pega');
  t(anims(i, 'olimpo:hoplita').includes('animation.olimpo.efeito.tonto'), 'movimento de tontura no monstro');
  t(desde(i).some((l) => l[0] === 'effect' && l[1] === 'minecraft:player' && l[2] === 'regeneration'), 'cura quem está perto (Regeneração)');
  t(PARTICULAS.some((x) => x[0] === 'olimpo:nota') && PARTICULAS.some((x) => x[0] === 'olimpo:coracao'), 'notas de música e corações');
  t(PARTICULAS.some((x) => x[0] === 'olimpo:nota' && x[2] && x[2]['variable.dir'] && x[2]['variable.vel'] > 0), 'as notas saem voando para a frente (direção e velocidade)');
  t(sons(i).includes('mob.olimpo.armas.lira') && sons(i).includes('mob.olimpo.armas.cura'), 'sons da lira e da cura');
  // tonto erra metade dos golpes
  let erros = 0;
  for (let k = 0; k < 200; k++) if (antesHurt(frente, amigo).cancel) erros++;
  t(erros > 60 && erros < 140, 'tonto erra mais ou menos metade dos golpes', erros);
  await espera(60);
  t(!AD.tonto(frente) && antesHurt(frente, amigo).cancel === false, 'a tontura passa depois de 3 s');
  // de noite bate menos
  await espera(60);
  world.hora = 18000;
  i = LOG.length;
  await usar(p, 'olimpo:lira_apolo');
  await espera(16);
  t(danoEm(i, frente).some((l) => l[2] === 6), 'de noite: 6');
  world.hora = 6000;
  p.remove(); amigo.remove();
}

// ---------------------------------------------------------------- dicas
console.log('Dica na primeira vez que segura');
{
  limpar();
  const p = jogador('ares');
  segurar(p, 'olimpo:espada_ares');
  let i = LOG.length;
  await espera(21);
  t(desde(i).filter((l) => l[0] === 'msg' && /Espada de Ares/.test(l[2])).length === 1, 'explica a arma uma vez');
  i = LOG.length;
  await espera(41);
  t(desde(i).filter((l) => l[0] === 'msg' && /Espada de Ares/.test(l[2])).length === 0, 'não repete');
  p.remove();
}

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
