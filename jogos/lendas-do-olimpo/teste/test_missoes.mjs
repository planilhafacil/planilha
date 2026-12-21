// Testa as Missões dos deuses (mock): tela no Altar do Olimpo (escolher, andamento, desistir, ajuda), contagem de cada
// tipo (caçar, sem dano, defesa perfeita, esquiva, flecha de longe, na água, raio da relíquia, chefão), entrega com
// prêmios, Favor dos deuses com títulos (recarga da relíquia mais rápida), deus sorteado para quem não tem graça e a
// revanche da Ceto e do Cérbero (voltam só para quem tem a missão difícil, sem o filhote).
import * as mc from '@minecraft/server';
import { RESPOSTA, RESPOSTA_MSG } from '@minecraft/server-ui';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, wdyn } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const MI = await import('./missoes.js');
const EV = await import('./eventos.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); for (let k = 0; k < 6; k++) await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const mk = (id, x, z, fam = ['monster', 'mob'], y = 65) => { const e = new Entity(id, { x, y, z }, dim); e.families = fam; ENTS.push(e); return e; };
const jogador = (nome, g, x = 0.5, z = 0.5, y = 65) => { const p = new Player(nome, { x, y, z }, dim); if (g) p.setDynamicProperty('olimpo:graca', g); ENTS.push(p); return p; };
const morre = (quem, m, causa = 'entityAttack') => world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: causa, damagingEntity: quem } });
const leva = (p, quem, causa = 'entityAttack') => world.afterEvents.entityHurt.fire({ hurtEntity: p, damageSource: { cause: causa, damagingEntity: quem }, damage: 3 });
const missao = (p) => MI.missaoDe(p);
const conta = (p, id) => p.slots.reduce((n, it) => n + (it && it.typeId === id ? it.amount : 0), 0);
const msgs = (i, nome) => desde(i).filter((l) => l[0] === 'msg' && l[1] === nome).map((l) => l[2]);
const barras = (i, nome) => desde(i).filter((l) => l[0] === 'actionbar' && l[1] === nome).map((l) => l[2]);
const titulos = (i, nome) => desde(i).filter((l) => l[0] === 'title' && l[1] === nome && !String(l[2]).startsWith('olimpomapa')); // sem o mini mapa
const menus = (i, nome) => desde(i).filter((l) => l[0] === 'menu' && l[1] === nome);
const ALTAR = { typeId: 'olimpo:altar', x: 0, y: 65, z: 8, dimension: dim, center: () => ({ x: 0.5, y: 65.5, z: 8.5 }) };
let relogio = 0;
/** toca no altar (sem nada na mão) e responde a tela com `resp` (número do botão, ou 'x' para fechar) */
const altar = async (p, resp, msg) => {
  await espera(12); // o altar ignora toques seguidos (menos de 10 ticks)
  if (resp === 'x') { RESPOSTA.canceled = true; RESPOSTA.fila = []; } else { RESPOSTA.canceled = false; RESPOSTA.fila = resp === undefined ? [] : [resp]; }
  if (msg !== undefined) RESPOSTA_MSG.selection = msg;
  p.selectedSlotIndex = p.slots.findIndex((x) => !x); // mão vazia (a relíquia fica na mochila)
  COMP['olimpo:altar'].onPlayerInteract({ player: p, block: ALTAR });
  await espera(3);
  RESPOSTA.canceled = false;
};
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };

// ---------------------------------------------------------------- tela e missão fácil de Ares
console.log('Altar sem oferenda abre as Missões do seu deus');
const ares = jogador('Ares1', 'ares');
{
  let i = LOG.length;
  await altar(ares, 'x');
  const m = menus(i, 'Ares1')[0];
  t(!!m && m[2] === 'Missões de Ares', 'título "Missões de Ares"', JSON.stringify(m));
  t(!!m && /Ares: §f"Quero ver monstros caindo/.test(m[3]) && /Favor dos deuses: §f0 missões.*faltam 5 para §eHerói/.test(m[3]), 'fala do deus e o Favor (faltam 5 para Herói)', m && m[3]);
  t(!!m && m[4].length === 4 && /Fácil §r— Derrote 10 hoplitas\n§8Prêmio: 1 Adamante \+ 8 ouro/.test(m[4][0]) && /Média §r— Vença 3 monstros sem levar dano\n§8Prêmio: 2 Adamantes \+ XP/.test(m[4][1])
    && /Difícil §r— Vença o Minotauro\n§8Prêmio: 3 Adamantes \+ prêmio raro/.test(m[4][2]) && /^Ajuda do altar/.test(m[4][3]), '3 missões com prêmio + Ajuda do altar', m && JSON.stringify(m[4]));
  t(!missao(ares), 'fechar a tela não pega missão');
  t(!msgs(i, 'Ares1').some((x) => /Oferendas/.test(x)), 'as mensagens antigas não aparecem sozinhas');

  i = LOG.length;
  await altar(ares, 3);
  t(msgs(i, 'Ares1').some((x) => /^§6Oferendas: §fTouro/.test(x)) && msgs(i, 'Ares1').some((x) => /^§6Armadura do seu deus/.test(x)) && msgs(i, 'Ares1').some((x) => /^§6Arma do seu deus/.test(x)),
    '"Ajuda do altar" mostra as 3 mensagens antigas');
  t(!missao(ares), 'a ajuda não pega missão');

  i = LOG.length;
  await altar(ares, 0);
  const mm = missao(ares);
  t(!!mm && mm.d === 'ares' && mm.n === 0 && mm.c === 0 && !mm.ok, 'escolheu a fácil: missão guardada', JSON.stringify(mm));
  t(msgs(i, 'Ares1').some((x) => /Missão de Ares.*Derrote 10 hoplitas/.test(x)), 'mensagem da missão aceita');
  t(barras(i, 'Ares1').some((x) => /Missão de Ares: §f0\/10 hoplitas/.test(x)), 'progresso na barra (0/10)');
}
console.log('Caçar: só os alvos certos e só quem venceu');
{
  const outro = jogador('Outro', 'ares', 5.5, 0.5);
  let i = LOG.length;
  morre(ares, mk('minecraft:zombie', 2, 2, ['zombie', 'undead', 'monster']));
  morre(outro, mk('olimpo:hoplita', 3, 2, ['hoplita', 'undead', 'monster']));
  morre(undefined, mk('olimpo:hoplita', 3, 3, ['hoplita', 'undead', 'monster']));
  t(missao(ares).c === 0, 'zumbi, hoplita de outro jogador e hoplita sem jogador não contam');
  for (let k = 0; k < 9; k++) morre(ares, mk('olimpo:hoplita', 2, 2 + k, ['hoplita', 'undead', 'monster']));
  t(missao(ares).c === 9 && barras(i, 'Ares1').some((x) => /7\/10 hoplitas/.test(x)), 'conta os hoplitas (7/10 na barra)');
  i = LOG.length;
  morre(ares, mk('olimpo:hoplita', 2, 12, ['hoplita', 'undead', 'monster']));
  t(missao(ares).ok === true && missao(ares).c === 10, 'com 10 a missão fica pronta');
  t(titulos(i, 'Ares1').some((l) => l[2] === '§6Missão pronta!' && /Volte ao Altar do Olimpo/.test(l[3])), 'título "Missão pronta! Volte ao Altar do Olimpo"');
  morre(ares, mk('olimpo:hoplita', 2, 13, ['hoplita', 'undead', 'monster']));
  t(missao(ares).c === 10, 'depois de pronta não conta mais');
  outro.remove();
}
console.log('Entrega no altar: prêmio, Favor e raio de luz');
{
  const i = LOG.length;
  await altar(ares, 0);
  t(menus(i, 'Ares1').length === 0, 'com a missão pronta, tocar no altar entrega direto (sem tela)');
  t(conta(ares, 'olimpo:adamante') === 1 && conta(ares, 'minecraft:gold_ingot') === 8, 'ganhou 1 Adamante + 8 ouro');
  t(!missao(ares) && MI.favor(ares) === 1, 'missão some e o Favor sobe para 1');
  t(titulos(i, 'Ares1').some((l) => l[2] === '§6Missão cumprida!' && /Ares§f está orgulhoso de você/.test(l[3])), 'título "Missão cumprida!" + "Ares está orgulhoso de você"');
  t(msgs(i, 'Ares1').some((x) => /Muito bem! Os deuses viram a sua força/.test(x)) && msgs(i, 'Ares1').some((x) => /Você ganhou: §f1 Adamante e 8 ouro/.test(x)), 'fala do deus e "Você ganhou"');
  t(MI.fatorFavor(ares) === 1, 'com 1 missão ainda não tem título (recarga normal)');
}

// ---------------------------------------------------------------- média de Ares: sem levar dano
console.log('Ares média: 3 monstros sem levar dano (dano zera)');
{
  await altar(ares, 1);
  t(missao(ares).n === 1, 'pegou a média');
  morre(ares, mk('olimpo:centauro', 2, 2));
  morre(ares, mk('minecraft:creeper', 2, 3));
  t(missao(ares).c === 2, 'qualquer monstro conta');
  morre(ares, mk('minecraft:cow', 2, 4, ['cow', 'mob']));
  t(missao(ares).c === 2, 'vaca não é monstro');
  let i = LOG.length;
  leva(ares, undefined, 'fall');
  t(missao(ares).c === 2, 'dano de queda não zera');
  leva(ares, mk('olimpo:hoplita', 1, 1));
  t(missao(ares).c === 0 && barras(i, 'Ares1').some((x) => /0\/3 sem dano §c— levou dano, começa de novo!/.test(x)), 'golpe de monstro zera (aviso "levou dano, começa de novo!")');
  for (let k = 0; k < 3; k++) morre(ares, mk('olimpo:harpia', 3, k));
  t(missao(ares).ok, '3 seguidos sem dano: pronta');
  i = LOG.length;
  await altar(ares);
  t(conta(ares, 'olimpo:adamante') === 3 && desde(i).some((l) => l[0] === 'niveis' && l[1] === 'Ares1' && l[2] === 3), 'ganhou 2 Adamantes + 3 níveis de XP');
  t(MI.favor(ares) === 2, 'Favor 2');
}

// ---------------------------------------------------------------- difícil de Ares: Minotauro (quem está perto também cumpre)
console.log('Ares difícil: Minotauro (todo mundo por perto com a missão)');
{
  await altar(ares, 2);
  const longe = jogador('Longe', 'ares', 300.5, 0.5);
  MI.aceitar(longe, 'ares', 2);
  let i = LOG.length;
  morre(undefined, mk('olimpo:minotauro', 20, 20, ['minotauro', 'olimpo_chefe', 'monster']));
  t(missao(ares).ok === true, 'o Minotauro caiu perto: missão pronta (mesmo sem dar o último golpe)');
  t(!missao(longe).ok, 'quem estava a 300 blocos não cumpre');
  morre(longe, mk('olimpo:minotauro', 20, 25, ['minotauro', 'olimpo_chefe', 'monster']));
  t(missao(longe).ok === true, 'quem deu o último golpe cumpre');
  i = LOG.length;
  await altar(ares);
  const raros = MI.RAROS.map((r) => r[0]);
  t(conta(ares, 'olimpo:adamante') === 6 && ares.slots.some((it) => it && raros.includes(it.typeId)), 'ganhou 3 Adamantes + um prêmio raro');
  t(desde(i).some((l) => l[0] === 'niveis' && l[1] === 'Ares1' && l[2] === 5) && msgs(i, 'Ares1').some((x) => /3 Adamantes, 5 níveis de XP e /.test(x)), '+5 níveis e o nome do prêmio raro na mensagem');
  longe.remove();
}
console.log('Dica do chefão ao aceitar');
{
  const p = jogador('Dica', 'atena', 40.5, 0.5);
  const i = LOG.length;
  MI.aceitar(p, 'ares', 2);
  t(msgs(i, 'Dica').some((x) => /Oferenda do Touro.*labirinto/.test(x)), 'Minotauro: Oferenda do Touro ou o covil (labirinto)');
  p.remove();
}

// ---------------------------------------------------------------- andamento e desistir
console.log('Missão em andamento: continuar, desistir (com confirmação)');
{
  await altar(ares, 0);
  morre(ares, mk('olimpo:hoplita', 2, 2, ['hoplita', 'undead', 'monster']));
  let i = LOG.length;
  await altar(ares, 0);
  const m = menus(i, 'Ares1')[0];
  t(!!m && /Ainda falta terminar/.test(m[3]) && /Progresso: §f1\/10 hoplitas/.test(m[3]), 'tela mostra o progresso (1/10)', m && m[3]);
  t(!!m && m[4][0] === 'Continuar a missão' && /Desistir da missão/.test(m[4][1]) && /^Ajuda do altar/.test(m[4][2]), 'botões Continuar / Desistir / Ajuda');
  t(missao(ares).c === 1, 'continuar mantém a missão');
  i = LOG.length;
  await altar(ares, 1, 1);
  t(desde(i).some((l) => l[0] === 'confirma' && l[2] === 'Desistir da missão?' && /1\/10 hoplitas/.test(l[3])), 'pergunta antes de desistir');
  t(missao(ares) && missao(ares).c === 1, '"Voltar" não desiste');
  await altar(ares, 1, 0);
  t(!missao(ares), '"Sim, desistir" apaga a missão');
  t(MI.favor(ares) === 3, 'desistir não tira Favor');
}

// ---------------------------------------------------------------- tipos de desafio
console.log('Atena: defesas perfeitas; Hermes: esquivas');
{
  const p = jogador('Atena1', 'atena', 60.5, 0.5);
  await altar(p, 1);
  t(missao(p).d === 'atena' && MI.info(missao(p)).tipo === 'defesa', 'Atena média = defesas perfeitas');
  const m = mk('olimpo:hoplita', 61, 1);
  EV.emitir('defesa', p, m); EV.emitir('defesa', p, m);
  EV.emitir('esquivou', p, m);
  await espera(1);
  t(missao(p).c === 2, 'conta as defesas (a esquiva não)');
  EV.emitir('defesa', p, jogador('PvP', 'ares', 62.5, 0.5));
  await espera(1);
  t(missao(p).c === 2, 'defesa contra jogador não conta');
  EV.emitir('defesa', p, m);
  await espera(1);
  t(missao(p).ok, '3 defesas: pronta');
  const h = jogador('Hermes1', 'hermes', 80.5, 0.5);
  await altar(h, 1);
  for (let k = 0; k < 4; k++) EV.emitir('esquivou', h, m);
  await espera(1);
  t(missao(h).c === 4 && !missao(h).ok, 'Hermes conta as esquivas (4/5)');
  EV.emitir('esquivou', h, m);
  await espera(1);
  t(missao(h).ok, '5 esquivas: pronta');
}
console.log('Ártemis: flecha de longe; Poseidon: na água; Apolo e Hades: alvos');
{
  const a = jogador('Artemis1', 'artemis', 100.5, 0.5);
  await altar(a, 1);
  morre(a, mk('olimpo:hoplita', 100.5, 5.5), 'projectile');
  morre(a, mk('olimpo:hoplita', 100.5, 14.5), 'entityAttack');
  t(missao(a).c === 0, 'flecha de perto (5 blocos) e golpe de longe não contam');
  morre(a, mk('olimpo:hoplita', 100.5, 14.5), 'projectile');
  t(missao(a).c === 1, `flecha a ${MI.LONGE_FLECHA}+ blocos conta`);
  const po = jogador('Pos1', 'poseidon', 120.5, 0.5);
  await altar(po, 1);
  morre(po, mk('olimpo:tritao', 121, 1));
  t(missao(po).c === 0, 'fora da água não conta');
  po.isInWater = true;
  morre(po, mk('olimpo:tritao', 121, 1));
  po.isInWater = false;
  const n = mk('minecraft:drowned', 121, 2, ['zombie', 'undead', 'monster']); n.isInWater = true;
  morre(po, n);
  t(missao(po).c === 2, 'você na água ou o monstro na água: conta');
  const ap = jogador('Apolo1', 'apolo', 140.5, 0.5);
  await altar(ap, 0);
  morre(ap, mk('minecraft:skeleton', 141, 1, ['skeleton', 'undead', 'monster']));
  morre(ap, mk('olimpo:hoplita', 141, 1, ['hoplita', 'undead', 'monster']));
  morre(ap, mk('minecraft:creeper', 141, 1));
  t(missao(ap).c === 2, 'Apolo fácil: mortos-vivos contam (creeper não)');
  const hd = jogador('Hades1', 'hades', 160.5, 0.5);
  await altar(hd, 0);
  morre(hd, mk('olimpo:satiro', 161, 1)); morre(hd, mk('olimpo:satiro_bruto', 161, 1)); morre(hd, mk('olimpo:satiro_morto', 161, 1)); morre(hd, mk('olimpo:harpia', 161, 1));
  t(missao(hd).c === 3, 'Hades fácil: os 3 tipos de sátiro contam (harpia não)');
  for (const p of [a, po, ap, hd]) p.remove();
}
console.log('Zeus: monstros que caem pelo raio da relíquia; Favor deixa a relíquia mais rápida');
{
  const z = jogador('Zeus1', 'zeus', 200.5, 0.5);
  await altar(z, 1);
  t(MI.info(missao(z)).tipo === 'raio', 'Zeus média = raio da relíquia');
  const alvo = mk('olimpo:harpia', 200.5, 10.5);
  z.lookEnts = [{ entity: alvo }];
  z.slots[0] = new ItemStack('olimpo:reliquia_zeus'); z.selectedSlotIndex = 0;
  let i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: z, itemStack: z.slots[0] });
  await espera(1);
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:harpia' && l[2] === 6), 'o raio acertou a harpia');
  const cd0 = desde(i).find((l) => l[0] === 'cooldown' && l[1] === 'olimpo_zeus');
  morre(undefined, alvo, 'lightning');
  t(missao(z).c === 1, 'a harpia caiu pelo raio (sem golpe do jogador): conta');
  morre(z, mk('olimpo:harpia', 200.5, 9.5));
  t(missao(z).c === 1, 'harpia vencida na espada não conta');
  z.slots[0] = undefined; z.lookEnts = [];
  // recarga: mesmo jogador, Favor 15 (Semideus) = 80%
  const z2 = jogador('Zeus2', 'zeus', 220.5, 0.5);
  z2.setDynamicProperty(MI.KEY_FAVOR, 15);
  z2.lookEnts = [{ entity: mk('olimpo:harpia', 220.5, 10.5) }];
  z2.slots[0] = new ItemStack('olimpo:reliquia_zeus'); z2.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:reliquia'].onUse({ source: z2, itemStack: z2.slots[0] });
  await espera(1);
  const cd1 = desde(i).find((l) => l[0] === 'cooldown' && l[1] === 'olimpo_zeus');
  t(!!cd0 && !!cd1 && Math.abs(cd1[2] / cd0[2] - 0.8) < 0.01, `Semideus: relíquia recarrega 20% mais rápido (${cd0 && cd0[2]} → ${cd1 && cd1[2]} ticks)`);
  z.remove(); z2.remove();
}

// ---------------------------------------------------------------- títulos
console.log('Títulos do Favor: Herói (5), Semideus (15), Lenda (30)');
{
  const p = jogador('Titulo1', 'ares', 240.5, 0.5);
  p.setDynamicProperty(MI.KEY_FAVOR, 4);
  let i = LOG.length;
  await altar(p, 'x');
  t(menus(i, 'Titulo1').some((m) => /4 missões §7— falta 1 para §eHerói/.test(m[3])), 'tela: "4 missões — falta 1 para Herói"');
  MI.aceitar(p, 'ares', 0);
  for (let k = 0; k < 10; k++) morre(p, mk('olimpo:hoplita', 241, k, ['hoplita', 'undead', 'monster']));
  i = LOG.length;
  await altar(p);
  t(MI.tituloDe(p) === 'Herói' && MI.fatorFavor(p) === 0.9, 'com 5: Herói (recarga 90%)');
  t(msgs(i, 'Titulo1').some((x) => /Novo título: §eHerói §7\(5 missões\).*10% mais rápido/.test(x)), 'mensagem "Novo título: Herói (5 missões) ... 10% mais rápido"');
  await espera(80);
  t(titulos(i, 'Titulo1').some((l) => l[2] === '§eHerói' && /Novo título/.test(l[3])), 'título na tela "Herói"');
  i = LOG.length;
  await altar(p, 'x');
  t(menus(i, 'Titulo1').some((m) => /5 missões §7\(§eHerói§7\) §7— faltam 10 para §eSemideus/.test(m[3])), 'tela: "5 missões (Herói) — faltam 10 para Semideus"');
  p.setDynamicProperty(MI.KEY_FAVOR, 30);
  t(MI.tituloDe(p) === 'Lenda' && MI.fatorFavor(p) === 0.7, 'com 30: Lenda (recarga 70%)');
  i = LOG.length;
  await altar(p, 'x');
  t(menus(i, 'Titulo1').some((m) => /30 missões §7\(§eLenda§7\)$/.test(m[3].split('\n').pop())), 'Lenda: sem "faltam"');
  p.remove();
}
console.log('Sem graça: deus sorteado (e fica o mesmo)');
{
  const p = jogador('SemGraca', undefined, 260.5, 0.5);
  let i = LOG.length;
  await altar(p, 'x');
  const m1 = menus(i, 'SemGraca')[0];
  const nomes = ['Ares', 'Atena', 'Hermes', 'Ártemis', 'Apolo'];
  t(!!m1 && nomes.some((n) => m1[2] === `Missões de ${n}`), `deus sorteado (${m1 && m1[2]})`);
  let iguais = true;
  for (let k = 0; k < 5; k++) { i = LOG.length; await altar(p, 'x'); const m = menus(i, 'SemGraca')[0]; if (!m || m[2] !== m1[2]) iguais = false; }
  t(iguais, 'o sorteado fica o mesmo nas próximas vezes');
  p.setDynamicProperty('olimpo:graca', 'hermes');
  i = LOG.length;
  await altar(p, 'x');
  t(menus(i, 'SemGraca')[0][2] === 'Missões de Hermes', 'quando ganha a graça, as missões passam a ser do seu deus');
  p.remove();
}

// ---------------------------------------------------------------- revanche: Ceto e Cérbero
console.log('Ceto volta só para quem tem a missão (depois de vencida)');
{
  limpar();
  const T = { x: 600, y: 40, z: 600 };
  world.setDynamicProperty('olimpo:templo_mar', JSON.stringify(T));
  world.setDynamicProperty('olimpo:ceto_vencida', true);
  const semM = jogador('Visita', 'poseidon', 600.5, 606.5, 41);
  await espera(220);
  t(ENTS.filter((e) => e.typeId === 'olimpo:ceto').length === 0, 'sem a missão, a Ceto não volta');
  const p = jogador('Pos2', 'poseidon', 600.5, 606.5, 41);
  let i = LOG.length;
  MI.aceitar(p, 'poseidon', 2);
  t(msgs(i, 'Pos2').some((x) => /A Ceto volta ao §bTemplo de Poseidon.*X 600, Y 40, Z 600/.test(x)), 'dica: a Ceto volta ao Templo de Poseidon (com as coordenadas)');
  i = LOG.length;
  await espera(110);
  const ceto = ENTS.filter((e) => e.typeId === 'olimpo:ceto');
  t(ceto.length === 1, 'a Ceto voltou', ceto.length);
  t(desde(i).some((l) => l[0] === 'evento' && l[1] === 'olimpo:ceto' && l[2] === 'olimpo:revanche') && ceto[0] && ceto[0].hasTag('olimpo:revanche'), 'ela volta no modo revanche (prêmio sem filhote)');
  t(titulos(i, 'Pos2').some((l) => l[2] === '§3A Ceto voltou!' && /Só para a sua missão/.test(l[3])), 'título "A Ceto voltou! Só para a sua missão"');
  t(!titulos(i, 'Visita').some((l) => /voltou/.test(l[2])), 'quem não tem a missão não vê o título (só a fala da Ceto)', JSON.stringify(titulos(i, 'Visita')));
  await espera(110);
  t(ENTS.filter((e) => e.typeId === 'olimpo:ceto').length === 1, 'não nasce outra enquanto ela estiver lá');
  i = LOG.length;
  morre(p, ceto[0]);
  t(missao(p).ok, 'vencer a Ceto cumpre a missão');
  t(!msgs(i, 'Pos2').some((x) => /A Ceto foi vencida/.test(x)), 'não repete o aviso de "Ceto vencida" (o altar já estava aberto)');
  // a revanche some se ninguém estiver perto
  MI.aceitar(p, 'poseidon', 2);
  await espera(420);
  const c2 = ENTS.filter((e) => e.typeId === 'olimpo:ceto');
  t(c2.length === 1, 'pegou a missão de novo: ela volta de novo');
  p.teleport({ x: 0.5, y: 65, z: 0.5 }); semM.teleport({ x: 0.5, y: 65, z: 0.5 });
  await espera(110);
  t(ENTS.filter((e) => e.typeId === 'olimpo:ceto').length === 0, 'ninguém por perto: a Ceto da revanche vai embora');
  semM.remove(); p.remove();
}
console.log('Cérbero volta só para quem tem a missão (no Nether)');
{
  limpar();
  const T = { x: -300, y: 50, z: 80 };
  world.setDynamicProperty('olimpo:templo_submundo', JSON.stringify(T));
  world.setDynamicProperty('olimpo:cerbero_vencido', true);
  dim.id = 'minecraft:nether';
  const p = jogador('Hades2', 'hades', -299.5, 85.5, 50);
  const i = LOG.length;
  MI.aceitar(p, 'hades', 2);
  t(msgs(i, 'Hades2').some((x) => /O Cérbero volta ao §4Templo do Submundo/.test(x)), 'dica: o Cérbero volta ao Templo do Submundo');
  await espera(110);
  const c = ENTS.filter((e) => e.typeId === 'olimpo:cerbero');
  t(c.length === 1 && c[0].hasTag('olimpo:revanche') && desde(i).some((l) => l[0] === 'evento' && l[1] === 'olimpo:cerbero' && l[2] === 'olimpo:revanche'), 'o Cérbero voltou no modo revanche');
  t(titulos(i, 'Hades2').some((l) => l[2] === '§4O Cérbero voltou!'), 'título "O Cérbero voltou!"');
  morre(p, c[0]);
  t(missao(p).ok, 'vencer o Cérbero cumpre a missão');
  dim.id = 'minecraft:overworld';
  p.remove();
}

console.log(`\n${ok} ok, ${falhou} falhou`);
process.exit(falhou ? 1 : 0);
