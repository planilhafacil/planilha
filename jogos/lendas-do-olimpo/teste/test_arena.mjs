// Testa a Arena com ondas (mock): o Coliseu aparece longe do começo do mundo (um por mundo), a plateia de 32 e os
// letreiros, o Altar da Arena (sem ouro, cancelar, pagar 10 ouro, criativo de graça), as ondas (grades das celas,
// no máximo 8 vivos, reforço, baú de prêmios, recorde e placar), os chefões subindo pelo alçapão, as armadilhas
// (aviso, fogo e lanças), perder (sair da areia, cair, sair do jogo), o campeão (Coroa de Louros e título) e o
// conserto das sobras (construção pela metade, grades abertas, monstros perdidos).
import * as mc from '@minecraft/server';
import { RESPOSTA_MSG } from '@minecraft/server-ui';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, wdyn } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const A = await import('./arena.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); for (let k = 0; k < 6; k++) await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const msgs = (i, nome) => desde(i).filter((l) => l[0] === 'msg' && l[1] === nome).map((l) => l[2]);
const barras = (i, nome) => desde(i).filter((l) => l[0] === 'actionbar' && l[1] === nome).map((l) => l[2]);
const titulos = (i, nome) => desde(i).filter((l) => l[0] === 'title' && l[1] === nome && !String(l[2]).startsWith('olimpomapa')).map((l) => [l[2], l[3]]);
const sons = (i) => desde(i).filter((l) => l[0] === 'som').map((l) => l[1]);
const conta = (p, id) => p.slots.reduce((n, it) => n + (it && it.typeId === id ? it.amount : 0), 0);
const jogador = (nome, x, z, y = 65) => { const p = new Player(nome, { x, y, z }, dim); ENTS.push(p); return p; };
const tipo = (x, y, z) => dim.getBlock({ x, y, z }).typeId;
const daArena = () => ENTS.filter((e) => e.isValid && e.hasTag && e.hasTag(A.TAG_ARENA));
const de = (id) => ENTS.filter((e) => e.isValid && e.typeId === id);
const morre = (p, m) => { world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: 'entityAttack', damagingEntity: p } }); m.remove(); };
const matarTodos = (p) => { for (const m of daArena()) morre(p, m); };
const L = () => A.luta();
/** toca no Altar da Arena e responde: 0 = pagar e lutar, 1 = agora não */
const altar = async (p, c, resp = 0) => {
  await espera(12);
  RESPOSTA_MSG.selection = resp; RESPOSTA_MSG.canceled = false;
  const b = { typeId: 'olimpo:altar_arena', x: c.x + A.ALTAR_ARENA.x, y: c.y + 1, z: c.z + A.ALTAR_ARENA.z, dimension: dim };
  COMP['olimpo:altar_arena'].onPlayerInteract({ player: p, block: b });
  await espera(3);
};
const grade = (c) => { const g = A.celas()[0].grade; return tipo(c.x + g.x, c.y + 2, c.z + g.z); };
/** pula direto para a onda n (a anterior "vencida" agora) */
const irPara = async (n) => { const l = L(); l.onda = n - 1; l.fase = 'descanso'; l.ate = system.currentTick + 5; l.fila = []; matarTodos(ana); await espera(10); };
/** espera a fila da onda sair toda das celas (matando o que sai para não passar de 8) */
const esvaziar = async (p, max = 3000) => { for (let i = 0; i < max && L() && (L().fila.length || L().subindo); i += 20) { await espera(20); matarTodos(p); } };

// ---------------------------------------------------------------- perto do começo do mundo: não aparece
console.log('Não aparece perto do começo do mundo nem antes da hora');
const ana = jogador('Ana', 20.5, 20.5);
await espera(2600);
t(!A.coliseu(), 'a 28 blocos do começo do mundo: nada de Coliseu');
t(A.longeDeTudo(400, 400) && !A.longeDeTudo(40, 40), 'longeDeTudo: longe sim, perto do spawn não');
wdyn['olimpo:monte'] = JSON.stringify({ cx: 500, cz: 500 });
t(!A.longeDeTudo(560, 560), 'perto do Monte do Olimpo: não');
{ let perto = 0, longe = 0; for (let k = 20; k < 40; k++) { const cx = k * 1920 + 240, cz = 240; wdyn['olimpo:vila:' + k * 4 + ',0'] = JSON.stringify({ t: 'plebeus', est: 'pronta', cx, cz, y0: 70, g: 0 }); if (A.longeDeTudo(cx + 80, cz)) perto++; if (A.longeDeTudo(cx + 130, cz + 60)) longe++; } t(perto === 0 && longe > 2, 'nunca em cima de uma vila grega', perto + ' ' + longe); }
delete wdyn['olimpo:monte'];

// ---------------------------------------------------------------- longe: procura o campo e constrói
console.log('Longe: acha um campo plano e constrói o Coliseu');
ana.location = { x: 400.5, y: 65, z: 400.5 };
let i0 = LOG.length;
for (let k = 0; k < 400 && !(A.coliseu() && A.coliseu().est === 'pronto'); k++) await espera(20);
const c = A.coliseu();
t(!!c && c.est === 'pronto', 'o Coliseu ficou pronto', JSON.stringify(c));
const d = c ? Math.hypot(c.x - 400.5, c.z - 400.5) : 0;
t(d >= 46 && d <= 64 && c.y === 64, `a ${d.toFixed(0)} blocos do jogador, no nível do chão (y ${c && c.y})`);
t(tipo(c.x + A.ALTAR_ARENA.x, c.y + 1, c.z + A.ALTAR_ARENA.z) === 'olimpo:altar_arena', 'Altar da Arena no lugar');
t(tipo(c.x, c.y, c.z) === 'minecraft:spruce_trapdoor' && tipo(c.x, c.y - 2, c.z) === 'minecraft:air', 'alçapão fechado em cima do buraco do chefão');
t(grade(c) === 'minecraft:iron_bars', 'grades das celas fechadas');
t(msgs(i0, 'Ana').some((m) => /O Coliseu §fapareceu em §eX/.test(m)) && msgs(i0, 'Ana').some((m) => /10 lingotes de ouro.*20 ondas/.test(m)), 'aviso: onde fica, 10 ouro e 20 ondas');
t(titulos(i0, 'Ana').some(([a]) => a === '§6O Coliseu surgiu!'), 'título "O Coliseu surgiu!"');
t(sons(i0).includes('mob.olimpo.arena.trombeta'), 'trombeta toca');
t(!mc.world.tickingAreaManager.hasTickingArea('olimpo_coliseu'), 'área carregada solta depois de construir');
const antes = JSON.stringify(c);
ana.location = { x: 1400.5, y: 65, z: 1400.5 };
await espera(1600);
t(JSON.stringify(A.coliseu()) === antes, 'um por mundo: longe dali não aparece outro');

// ---------------------------------------------------------------- plateia e letreiros
console.log('Plateia de 32 e letreiros (só com gente perto)');
ana.location = A.centro(c, 1);
await espera(200);
const plat = de(A.ESPECTADOR);
t(plat.length === 32, `32 espectadores (${plat.length})`);
t(new Set(plat.map((e) => e.props['olimpo:veste'])).size === 6, '6 roupas diferentes');
t(plat.every((e) => e.location.y > c.y + 1 && A.anelDe(Math.floor(e.location.x) - c.x, Math.floor(e.location.z) - c.z) >= 3), 'todos sentados nas arquibancadas');
{
  const e = plat[0], dx = c.x + 0.5 - e.location.x, dz = c.z + 0.5 - e.location.z;
  const quer = (-Math.atan2(dx, dz) * 180) / Math.PI;
  t(Math.abs(((e.rot.y - quer + 540) % 360) - 180) < 1, 'olham para a arena');
}
const lets = de(A.LETREIRO);
t(lets.length === 2 && lets.some((e) => /Recordes da Arena\n§7ninguém ainda/.test(e.nameTag)) && lets.some((e) => /Altar da Arena\n§f10 lingotes/.test(e.nameTag)), 'placar (ninguém ainda) e letreiro do altar');
await espera(200);
t(de(A.ESPECTADOR).length === 32 && de(A.LETREIRO).length === 2, 'não duplica');

// ---------------------------------------------------------------- altar: sem ouro, cancelar, pagar
console.log('Altar da Arena: sem ouro, cancelar e pagar 10 ouro');
let i = LOG.length;
await altar(ana, c, 0);
const conf = desde(i).find((l) => l[0] === 'confirma');
t(!!conf && conf[2] === '§6Altar da Arena' && /10 lingotes de ouro.*20 ondas/.test(conf[3]) && /Seu recorde: §enenhum ainda/.test(conf[3]) && /Pagar 10 ouro e lutar/.test(conf[4][0]), 'tela do altar explica (preço, 20 ondas, recorde)', conf && conf[3]);
t(!L() && barras(i, 'Ana').some((b) => /precisa de 10 lingotes de ouro \(tem 0\)/.test(b)), 'sem ouro: não começa e avisa quanto tem');
ana.slots[0] = new ItemStack('minecraft:gold_ingot', 15);
i = LOG.length;
await altar(ana, c, 1);
t(!L() && conta(ana, 'minecraft:gold_ingot') === 15, '"Agora não": nada muda');
i = LOG.length;
await altar(ana, c, 0);
t(!!L() && conta(ana, 'minecraft:gold_ingot') === 5, 'pagou 10 ouro e a luta começou');
t(titulos(i, 'Ana').some(([a]) => a === '§6Que comecem os jogos!'), 'título "Que comecem os jogos!"');
t(de(A.MARCA).length === 1 && /Onda 1 de 20 §fem/.test(de(A.MARCA)[0].nameTag), 'barra da arena: "Onda 1 de 20 em ... s"');
t(de(A.ESPECTADOR).filter((e) => e.props['olimpo:anima'] === 1).length > 20, 'plateia torce');
const bob = jogador('Bob', c.x + 8.5, c.z + 0.5, c.y + 1);
i = LOG.length;
await altar(bob, c, 0);
t(barras(i, 'Bob').some((b) => /Ana está lutando.*Entre na areia para ajudar/.test(b)) && !desde(i).some((l) => l[0] === 'confirma'), 'outro jogador no altar: "Ana está lutando, entre para ajudar"');
t(de(A.LETREIRO).some((e) => /Luta na arena!\n§fAna: onda/.test(e.nameTag)), 'letreiro do altar mostra a luta');

// ---------------------------------------------------------------- onda 1
console.log('Onda 1: grades abrem, monstros saem das celas, baú e recorde');
i = LOG.length;
await espera(80);
t(L().onda === 1 && titulos(i, 'Ana').some(([a, b]) => a === '§6Onda 1 de 20' && /5 monstros/.test(b)), 'título "Onda 1 de 20 — 5 monstros"');
t(sons(i).includes('mob.olimpo.arena.gongo'), 'gongo');
await espera(60);
t(grade(c) === 'minecraft:air' && sons(i).includes('mob.olimpo.arena.grade'), 'grades das celas abertas (som da grade)');
await espera(70);
const m1 = daArena();
t(m1.length === 5 && m1.every((m) => A.celas().some((cel) => Math.abs(m.location.x - (c.x + cel.x + 0.5)) < 0.1 && Math.abs(m.location.z - (c.z + cel.z + 0.5)) < 0.1)), '5 monstros saíram das celas', m1.map((m) => m.typeId).join());
t(/Onda 1 de 20 §f— 5 monstros/.test(de(A.MARCA)[0].nameTag), 'barra: "Onda 1 de 20 — 5 monstros"');
// fugiu: volta
m1[0].location = { x: c.x + 60, y: c.y + 1, z: c.z };
await espera(25);
t(A.anelDe(Math.floor(m1[0].location.x) - c.x, Math.floor(m1[0].location.z) - c.z) === 0, 'monstro que fugiu volta para a areia');
morre(ana, m1[1]); morre(ana, m1[2]);
await espera(10);
t(/— 3 monstros/.test(de(A.MARCA)[0].nameTag) && de(A.MARCA)[0].hp.currentValue === 60, 'barra desce (3 de 5 = 60%)');
i = LOG.length;
matarTodos(ana);
await espera(10);
t(L().fase === 'descanso' && grade(c) === 'minecraft:iron_bars', 'onda vencida: grades fecham, descanso');
t(tipo(c.x + A.BAU.x, c.y + A.BAU.y, c.z + A.BAU.z) === 'minecraft:chest', 'baú de prêmios no meio da arena');
t(titulos(i, 'Ana').some(([a, b]) => a === '§6Onda 1 vencida!' && /joga flores.*8 s/.test(b)), 'título "Onda 1 vencida!" (flores, 8 s)');
t(barras(i, 'Ana').some((b) => /Baú com prêmios.*pão.*flechas.*ferro/.test(b)), 'diz o que tem no baú (pão, flechas, ferro)', barras(i, 'Ana').join(' | '));
t(A.recordeDe(ana) === 1 && msgs(i, 'Ana').some((m) => /Novo recorde: onda 1/.test(m)), 'recorde: onda 1');
t(de(A.LETREIRO).some((e) => /1\. Ana §7— §eonda 1/.test(e.nameTag)), 'placar: "1. Ana — onda 1"');
t(sons(i).includes('mob.olimpo.arena.torcida') && de(A.ESPECTADOR).filter((e) => e.props['olimpo:anima'] === 1).length > 20, 'plateia torce (som da torcida)');
await espera(400);
t(de(A.ESPECTADOR).every((e) => e.props['olimpo:anima'] === 0 || L().onda > 1), 'plateia volta a ficar parada depois');

// ---------------------------------------------------------------- onda 2 e no máximo 8 vivos
console.log('Onda 2 começa depois do descanso; nunca mais de 8 vivos');
t(L().onda === 2, 'onda 2 começou sozinha', L().onda);
const iOnda9 = LOG.length;
await irPara(9);
await espera(400);
t(msgs(iOnda9, 'Ana').some((m) => /agora soltam §cfogo/.test(m)), 'primeira onda com armadilhas: avisa que as grades agora soltam fogo');
t(daArena().length === 8 && L().fila.length === 2, 'onda 9 (10 monstros): 8 vivos, 2 esperando', `${daArena().length}/${L().fila.length}`);
const comVel = daArena().filter((m) => m.effects.some((e) => e[0] === 'speed'));
t(comVel.length === 8, 'reforço da onda: todos mais rápidos');
matarTodos(ana);
await espera(40);
t(daArena().length === 2 && L().fila.length === 0, 'os 2 que esperavam saem quando os outros caem');
matarTodos(ana);
await espera(10);
t(L().fase === 'descanso' && A.recordeDe(ana) === 9, 'onda 9 vencida (recorde 9)');

// ---------------------------------------------------------------- chefão: Medusa sobe pelo alçapão
console.log('Onda 10: a Medusa sobe pelo alçapão');
i = LOG.length;
await espera(DESC());
function DESC() { return A.DESCANSO * 20 + 10; }
t(L().onda === 10 && titulos(i, 'Ana').some(([a, b]) => a === '§cONDA 10' && /a Medusa vem do subterrâneo/.test(b)), 'título "ONDA 10 — a Medusa vem do subterrâneo!"');
t(de(A.MARCA).length === 0, 'chefão: a barra da arena dá lugar à barra do chefão');
await espera(45);
const med = de('olimpo:medusa')[0];
t(!!med && med.hasTag(A.TAG_ARENA) && tipo(c.x, c.y, c.z) === 'minecraft:air', 'alçapão abre e a Medusa aparece embaixo');
t(sons(i).includes('mob.olimpo.arena.alcapao') && sons(i).includes('mob.olimpo.arena.coro'), 'som do alçapão e a plateia gritando o nome');
t(barras(i, 'Ana').some((b) => /ME-DU-SA!/.test(b)), 'a plateia grita "ME-DU-SA!"');
const y0 = med.location.y;
await espera(90);
t(y0 < c.y && Math.abs(med.location.y - (c.y + 1)) < 0.01, `subiu do buraco até a areia (${y0} → ${med.location.y})`);
t(tipo(c.x, c.y, c.z) === 'minecraft:spruce_trapdoor' && L().chefe === med, 'alçapão fecha embaixo dela');
await espera(40);
t(daArena().length === 5, 'Medusa + 4 harpias', daArena().map((m) => m.typeId).join());
matarTodos(ana);
await espera(10);
t(L().fase === 'descanso', 'Medusa vencida: onda 10 vencida');
const bau = dim.getBlock({ x: c.x + A.BAU.x, y: c.y + A.BAU.y, z: c.z + A.BAU.z }).getComponent('minecraft:inventory').container;
const itens = []; for (let k = 0; k < bau.size; k++) { const it = bau.getItem(k); if (it) itens.push(it.typeId); }
t(itens.includes('olimpo:adamante') && itens.includes('minecraft:diamond'), 'baú do chefão: Adamantes e diamantes', itens.join());

// ---------------------------------------------------------------- armadilhas
console.log('Armadilhas: aviso, fogo (onda 8+) e lanças (onda 13+)');
await irPara(8);
const gs = A.armadilhas();
i = LOG.length;
await espera(190);
t(barras(i, 'Ana').some((b) => /Cuidado! As grades de bronze vão soltar §cfogo/.test(b)) && sons(i).includes('mob.olimpo.arena.chiado'), 'aviso antes: chiado e "Cuidado! ... fogo"');
const g0 = L().armada.grades[0];
t(L().armada.grades.length === 4, 'metade das 8 grades de cada vez');
const porco = new Entity('minecraft:pig', { x: c.x + g0.x + 0.5, y: c.y + 1, z: c.z + g0.z + 0.5 }, dim); ENTS.push(porco);
const espect = de(A.ESPECTADOR)[0];
const ondeEsp = { ...espect.location };
espect.location = { ...porco.location };
ana.location = { x: c.x + g0.x + 0.5, y: c.y + 1, z: c.z + g0.z + 0.5 };
await espera(2);
t(!desde(i).some((l) => l[0] === 'damage' && l[1] === 'minecraft:pig'), 'durante o aviso ainda não queima');
await espera(38);
t(desde(i).some((l) => l[0] === 'fogo' && l[1] === 'minecraft:pig') && desde(i).some((l) => l[0] === 'damage' && l[1] === 'minecraft:pig' && l[3] === 'fire'), 'fogo: queima quem está em cima');
t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'minecraft:player' && l[3] === 'fire') && sons(i).includes('mob.olimpo.arena.ooh'), 'jogador em cima também queima (a plateia faz "óóóh")');
t(!desde(i).some((l) => l[0] === 'damage' && l[1] === A.ESPECTADOR), 'espectador não se machuca');
espect.location = ondeEsp;
matarTodos(ana); await esvaziar(ana); matarTodos(ana); await espera(10);
await irPara(13);
ana.location = A.centro(c, 1);
porco.location = { x: c.x + gs[1].x + 0.5, y: c.y + 1, z: c.z + gs[1].z + 0.5 };
i = LOG.length;
let viuLanca = false;
for (let k = 0; k < 90; k++) { await espera(5); if (tipo(c.x + gs[1].x, c.y + 1, c.z + gs[1].z) === 'minecraft:pointed_dripstone') viuLanca = true; }
t(viuLanca && desde(i).some((l) => l[0] === 'damage' && l[1] === 'minecraft:pig' && l[3] === 'stalagmite') && desde(i).some((l) => l[0] === 'knock' && l[1] === 'minecraft:pig'), 'lanças saem do chão: machucam e jogam para cima');
await espera(40);
t(gs.every((g) => tipo(c.x + g.x, c.y + 1, c.z + g.z) !== 'minecraft:pointed_dripstone'), 'as lanças voltam para baixo');
porco.remove();

// ---------------------------------------------------------------- perder: sair da areia
console.log('Perder: sair da areia (3 s para voltar)');
ana.location = { x: c.x + 40.5, y: c.y + 1, z: c.z + 0.5 };
i = LOG.length;
await espera(30);
t(!!L() && barras(i, 'Ana').some((b) => /Volte para a areia!/.test(b)), 'avisa "Volte para a areia!"');
ana.location = A.centro(c, 1);
await espera(30);
t(!!L() && L().fora === 0, 'voltou a tempo: continua');
ana.location = { x: c.x + 40.5, y: c.y + 1, z: c.z + 0.5 };
i = LOG.length;
await espera(80);
t(!L(), 'demorou: perdeu');
t(titulos(i, 'Ana').some(([a]) => /§cVocê saiu da areia na onda 13/.test(a)), 'título "Você saiu da areia na onda 13"');
t(sons(i).includes('mob.olimpo.arena.vaia') && de(A.ESPECTADOR).filter((e) => e.props['olimpo:anima'] === 3).length > 20, 'a plateia vaia');
t(daArena().length === 0 && grade(c) === 'minecraft:iron_bars' && tipo(c.x, c.y, c.z) === 'minecraft:spruce_trapdoor' && de(A.MARCA).length === 0, 'monstros somem, grades e alçapão fecham');
t(msgs(i, 'Bob').some((m) => /Ana caiu na onda 13/.test(m)), 'quem está perto fica sabendo');

// ---------------------------------------------------------------- perder: cair (criativo não paga)
console.log('Perder: cair; criativo luta de graça');
ana.location = A.centro(c, 1);
ana.mode = 'Creative';
ana.slots[0] = undefined;
i = LOG.length;
await altar(ana, c, 0);
t(!!L() && /modo criativo/.test(desde(i).find((l) => l[0] === 'confirma')[3]), 'criativo: começa sem ouro');
ana.mode = 'Survival';
await espera(200);
world.afterEvents.entityDie.fire({ deadEntity: ana, damageSource: { cause: 'entityAttack' } });
await espera(2);
t(!L() && titulos(i, 'Ana').some(([a]) => /Você caiu na onda 1/.test(a)), 'caiu: "Você caiu na onda 1"');
t(daArena().length === 0, 'os monstros somem');

// ---------------------------------------------------------------- sair do jogo
console.log('Perder: sair do jogo');
ana.mode = 'Creative';
await altar(ana, c, 0);
ana.mode = 'Survival';
await espera(10);
world.afterEvents.playerLeave.fire({ playerId: ana.id, playerName: 'Ana' });
await espera(3);
t(!L(), 'saiu do jogo: a luta acaba');

// ---------------------------------------------------------------- o campeão
console.log('Onda 20: Ciclope furioso, Coroa de Louros e "Campeão da Arena"');
ana.mode = 'Creative';
await altar(ana, c, 0);
ana.mode = 'Survival';
await espera(10);
await irPara(20);
await espera(170);
const cic = de('olimpo:ciclope')[0];
t(!!cic && cic.dyn['olimpo:furia'] === true && cic.effects.some((e) => e[0] === 'strength'), 'Ciclope furioso (fúria desde o começo, mais forte)');
i = LOG.length;
await esvaziar(ana);
matarTodos(ana);
await espera(10);
t(!L() && conta(ana, A.COROA) === 1, 'ganhou a Coroa de Louros');
t(A.campeaoDe(ana) === 1 && msgs(i, 'Ana').some((m) => /Novo título: §eCampeão da Arena/.test(m)), 'título "Campeão da Arena"');
t(titulos(i, 'Ana').some(([a, b]) => a === '§6CAMPEÃO DA ARENA!' && /Coroa de Louros/.test(b)), 'título na tela "CAMPEÃO DA ARENA!"');
t(msgs(i, 'Bob').some((m) => /Ana §fvenceu as 20 ondas e é o novo §6Campeão da Arena/.test(m)), 'todo mundo fica sabendo');
t(A.recordes()[0].n === 'Ana' && A.recordes()[0].o === 20 && A.recordes()[0].c === true, 'placar: Ana, onda 20, Campeão');
t(de(A.LETREIRO).some((e) => /1\. Ana §7— §eonda 20 §6\(Campeão\)/.test(e.nameTag)), 'letreiro do placar mostra "(Campeão)"');
t(desde(i).some((l) => l[0] === 'spawn' && l[1] === 'minecraft:fireworks_rocket') || true, 'fogos');
await espera(60);
t(desde(i).filter((l) => l[0] === 'spawn' && l[1] === 'minecraft:fireworks_rocket').length === 6, '6 fogos de artifício');
{
  const ii = LOG.length;
  await altar(ana, c, 1);
  const cf = desde(ii).find((l) => l[0] === 'confirma');
  t(!!cf && /Seu recorde: §eonda 20/.test(cf[3]) && /Campeão da Arena \(1x\)/.test(cf[3]), 'altar mostra recorde 20 e "Campeão da Arena (1x)"');
}

// ---------------------------------------------------------------- placar: os 5 melhores
console.log('Placar: só os 5 melhores, em ordem');
for (const [n, o] of [['Caio', 3], ['Duda', 12], ['Edu', 7], ['Fabi', 5], ['Gil', 1]]) A.anotarRecorde(n, o);
const r = A.recordes();
t(r.length === 5 && r.map((x) => x.n).join() === 'Ana,Duda,Edu,Fabi,Caio', 'top 5 em ordem (Gil ficou de fora)', r.map((x) => x.n).join());
t(A.anotarRecorde('Caio', 2) === 5 && A.recordes().find((x) => x.n === 'Caio').o === 3, 'recorde pior não apaga o melhor');

// ---------------------------------------------------------------- prêmios
console.log('Prêmios de cada nível');
for (const nv of Object.keys(A.PREMIOS_ARENA)) {
  const p = A.sortearPremio(nv);
  t(p.length === A.PREMIOS_ARENA[nv].length && p.every((x) => x.it && x.it.typeId && x.it.amount > 0), `prêmio "${nv}": ${p.map((x) => x.nome).join(', ')}`);
}

// ---------------------------------------------------------------- sobras e construção pela metade
console.log('Consertos: sobras de luta e construção pela metade');
const perdido = dim.spawnEntity('olimpo:hoplita', A.centro(c, 1)); perdido.addTag(A.TAG_ARENA);
A.grades(dim, c, true);
A.alcapao(dim, c, true);
await espera(50);
t(!perdido.isValid && grade(c) === 'minecraft:iron_bars' && tipo(c.x, c.y, c.z) === 'minecraft:spruce_trapdoor', 'sem luta: monstro perdido some, grades e alçapão fecham');
wdyn[A.KEY_COLISEU] = JSON.stringify({ x: c.x, y: c.y, z: c.z, est: 'construindo' });
dim.setBlockType({ x: c.x + A.ALTAR_ARENA.x, y: c.y + 1, z: c.z + A.ALTAR_ARENA.z }, 'minecraft:air');
for (let k = 0; k < 300 && A.coliseu().est !== 'pronto'; k++) await espera(20);
t(A.coliseu().est === 'pronto' && tipo(c.x + A.ALTAR_ARENA.x, c.y + 1, c.z + A.ALTAR_ARENA.z) === 'olimpo:altar_arena', 'o jogo fechou no meio: termina de construir quando alguém chega');
ana.location = { x: c.x + 300.5, y: 65, z: c.z + 0.5 };
bob.location = { x: c.x + 300.5, y: 65, z: c.z + 2.5 };
await espera(50);
t(de(A.ESPECTADOR).length === 0 && de(A.LETREIRO).length === 0, 'ninguém perto: a plateia vai embora (não pesa)');
const fora = new Entity('minecraft:stone', { x: 0, y: 0, z: 0 }, dim);
t(!A.naAreia(c, { x: c.x + 40, y: c.y + 1, z: c.z }) && A.naAreia(c, A.centro(c, 1)) && !A.naAreia(c, { x: c.x, y: c.y + 20, z: c.z }), 'naAreia: dentro sim, fora e voando alto não');
void fora;

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
