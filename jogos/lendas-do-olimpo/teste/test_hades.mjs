// Testa a etapa 2 (mock): graça de Hades (Toque da Morte, Exército dos Mortos, visão no escuro, imune ao Wither),
// vitórias (último golpe) -> Romã e Selos, Altar do Submundo (comer a Romã, usar o Selo), Bidente (Wither, Abrir a Terra,
// a alma volta como guerreiro), armadura só para filhos de Hades e o supremo Escuridão Eterna.
import * as mc from '@minecraft/server';
import { RESPOSTA, RESPOSTA_MSG } from '@minecraft/server-ui';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, wdyn } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const PD = await import('./poderes_deuses.js');
const H = await import('./hades.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const mk = (id, x, z, fam = ['monster', 'mob']) => { const e = new Entity(id, { x, y: 65, z }, dim); e.families = fam; ENTS.push(e); return e; };
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const PECAS = ['capacete', 'peitoral', 'calcas', 'botas'];
const SL = ['Head', 'Chest', 'Legs', 'Feet'];
const vestir = (p, deus) => { PECAS.forEach((k, i) => { p.equip[SL[i]] = new ItemStack(`olimpo:${k}_${deus}`); }); };
const despir = (p) => { for (const s of SL) delete p.equip[s]; };
const jogador = (nome, g, x = 0.5, z = 0.5) => { const p = new Player(nome, { x, y: 65, z }, dim); p.setDynamicProperty('olimpo:graca', g); ENTS.push(p); return p; };
const antesHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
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
const conta = (p, id) => p.slots.reduce((n, it) => n + (it && it.typeId === id ? it.amount : 0), 0);
const guerreiros = () => ENTS.filter((e) => e.typeId === 'olimpo:sombra_guerreiro' && e.isValid);

// ---------------------------------------------------------------- Toque da Morte
console.log('Toque da Morte (relíquia)');
{
  const p = jogador('Hades1', 'hades');
  await espera(70);
  limpar();
  p.hp.currentValue = 10;
  let i = LOG.length;
  await reliquia(p, 'hades');
  t(desde(i).some((l) => l[0] === 'actionbar' && /Nenhuma alma/.test(l[2])) && !desde(i).some((l) => l[0] === 'cooldown'), 'sem monstros perto: avisa e não gasta a relíquia');
  const z1 = mk('minecraft:zombie', 0.5, 6.5);
  const z2 = mk('minecraft:zombie', 4.5, 0.5);
  const longe = mk('minecraft:zombie', 0.5, 11);
  i = LOG.length;
  await reliquia(p, 'hades');
  const danos = desde(i).filter((l) => l[0] === 'damage' && l[1] === 'minecraft:zombie' && l[3] === 'magic' && l[4] === 'minecraft:player');
  t(danos.length === 2 && danos.every((l) => l[2] === 4), 'suga 4 de vida de cada monstro até 8 blocos (o de 11 blocos escapa)', JSON.stringify(danos));
  const puxoes = desde(i).filter((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie');
  t(puxoes.some((l) => l[4] < 0) && puxoes.some((l) => l[2] < 0), 'física: os monstros são puxados na direção de Hades', JSON.stringify(puxoes));
  t(p.hp.currentValue === 12, 'cura 1 (meio coração) por alma colhida', String(p.hp.currentValue));
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_hades' && l[2] === 20), 'recarga de só 1 segundo');
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])) && desde(i).some((l) => l[0] === 'som' && l[1] === 'particle.soul_escape'), 'tremor de câmera e som das almas');
  // chefão leva metade
  limpar();
  const boss = mk('olimpo:minotauro', 0.5, 5, ['minotauro', 'olimpo_chefe', 'monster', 'mob']);
  await espera(25);
  i = LOG.length;
  await reliquia(p, 'hades');
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'olimpo:minotauro' && l[2] === 2), 'chefão perde só metade (2)');
  // com a armadura de Hades: 12 blocos, dano 6, recarga 30% menor
  limpar();
  vestir(p, 'hades');
  mk('minecraft:zombie', 0.5, 11);
  await espera(25);
  i = LOG.length;
  await reliquia(p, 'hades');
  t(desde(i).some((l) => l[0] === 'damage' && l[1] === 'minecraft:zombie' && l[2] === 6), 'com a armadura: alcança 12 blocos e tira 6');
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_hades' && l[2] === 14), 'com a armadura: recarga 30% menor', JSON.stringify(desde(i).filter((l) => l[0] === 'cooldown')));
  despir(p);
  limpar();
  p.remove();
}

// ---------------------------------------------------------------- Exército dos Mortos
console.log('Exército dos Mortos (relíquia agachado)');
{
  const p = jogador('Hades2', 'hades');
  await espera(70);
  limpar();
  const z = mk('minecraft:zombie', 0.5, 3.1);
  let i = LOG.length;
  await reliquia(p, 'hades', 0, true);
  await espera(20);
  t(guerreiros().length === 3, '3 guerreiros fantasmas saem do chão', String(guerreiros().length));
  t(guerreiros().every((g) => g.getDynamicProperty('olimpo:dono') === p.id), 'cada guerreiro sabe quem é o dono');
  t(desde(i).some((l) => l[0] === 'tp' && l[1] === 'olimpo:sombra_guerreiro'), 'física: eles sobem do chão aos poucos');
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie'), 'física: o tranco do chão empurra o monstro que estava perto');
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])) && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.warden.emerge'), 'tremor de câmera e som de algo saindo da terra');
  t(!desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_hades'), 'o Exército não trava o Toque da Morte');
  i = LOG.length;
  await reliquia(p, 'hades', 0, true);
  await espera(20);
  t(guerreiros().length === 3 && desde(i).some((l) => l[0] === 'actionbar' && /Exército dos Mortos descansando/.test(l[2])), 'recarga de 30 s: não chama de novo logo em seguida');
  // golpe do guerreiro: anima e empurra
  const g = guerreiros()[0];
  i = LOG.length;
  world.afterEvents.entityHitEntity.fire({ damagingEntity: g, hitEntity: z });
  t(desde(i).some((l) => l[0] === 'anim' && /sombra_guerreiro\.golpe/.test(l[2])) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie'), 'o golpe do guerreiro tem animação e empurrão');
  // ficou longe do dono: volta para perto
  g.location = { x: 60, y: 65, z: 60 };
  await espera(6);
  t(Math.hypot(g.location.x - p.location.x, g.location.z - p.location.z) < 4, 'longe do dono, o guerreiro volta para perto', JSON.stringify(g.location));
  // somem depois de 20 s
  i = LOG.length;
  await espera(400);
  t(guerreiros().length === 0 && desde(i).some((l) => l[0] === 'remove' && l[1] === 'olimpo:sombra_guerreiro'), 'depois de 20 s eles somem em fumaça de almas');
  // com a armadura: 5
  vestir(p, 'hades');
  await espera(200);
  await reliquia(p, 'hades', 0, true);
  await espera(25);
  t(guerreiros().length === 5, 'com a armadura de Hades: 5 guerreiros', String(guerreiros().length));
  // o dono saiu: somem
  p.remove();
  await espera(10);
  t(guerreiros().length === 0, 'o dono saiu do mundo: o exército some');
  limpar();
}

// ---------------------------------------------------------------- passivos da graça
console.log('Graça de Hades: sempre ativo');
{
  const p = jogador('Hades3', 'hades');
  const a = jogador('Ares3', 'ares', 5);
  let i = LOG.length;
  await espera(110);
  t(efeito(i, 'minecraft:player', 'night_vision').length >= 1, 'enxerga no escuro (visão noturna)');
  const ev = { entity: p, effectType: 'wither', duration: 100, cancel: false };
  world.beforeEvents.effectAdd.fire(ev);
  const ev2 = { entity: a, effectType: 'wither', duration: 100, cancel: false };
  world.beforeEvents.effectAdd.fire(ev2);
  t(ev.cancel === true && ev2.cancel === false, 'o Wither não pega no filho de Hades (nos outros pega)');
  t(antesHurt(undefined, p, 2, 'wither').cancel === true && antesHurt(undefined, a, 2, 'wither').cancel === false, 'dano de Wither também não machuca');
  // sem a graça de Hades a armadura dele não serve
  vestir(a, 'hades');
  vestir(p, 'hades');
  await espera(25);
  t(!a.equip.Head && a.slots.some((it) => it && it.typeId === 'olimpo:capacete_hades'), 'armadura de Hades sai do corpo de quem não é filho de Hades (volta para a mochila)');
  t(p.equip.Head && p.equip.Head.typeId === 'olimpo:capacete_hades', 'no filho de Hades ela fica');
  p.remove(); a.remove();
}

// ---------------------------------------------------------------- vitórias, Romã e Selos
console.log('Vitórias sobre Hades');
{
  const p = jogador('Ares4', 'ares');
  const outro = jogador('Atena4', 'atena', 3);
  const hades = () => mk('olimpo:hades', 0.5, 8, ['hades', 'olimpo_chefe', 'monster', 'mob']);
  let i = LOG.length;
  morre(p, hades());
  await espera(45);
  t(desde(i).some((l) => l[0] === 'msg' && l[1] === 'Ares4' && /Vitória sobre Hades: §f1\/3/.test(l[2])), '1ª vitória: conta 1/3');
  t(!desde(i).some((l) => l[0] === 'msg' && l[1] === 'Atena4' && /Vitória sobre Hades/.test(l[2])), 'quem não deu o último golpe não ganha');
  morre(p, hades()); await espera(45);
  i = LOG.length;
  morre(p, hades()); await espera(45);
  t(conta(p, 'olimpo:roma_submundo') === 1, '3ª vitória: ganha a Romã do Submundo');
  const roma = p.slots.find((it) => it && it.typeId === 'olimpo:roma_submundo');
  t(roma.lockMode === 'inventory' && roma.keepOnDeath === true, 'a Romã não sai da mochila e não cai quando morre (só serve para quem venceu)');
  t(p.getDynamicProperty('olimpo:vitorias_hades') === 0 && p.getDynamicProperty('olimpo:vitorias_hades_total') === 3, 'a contagem da próxima Romã volta a zero (o total fica guardado)');
  t(desde(i).some((l) => l[0] === 'title' && /Romã do Submundo/.test(l[2])), 'aviso grande da Romã');
  // o guerreiro do exército dá a vitória para o dono
  const h3 = jogador('Hades4', 'hades', -3);
  const g = mk('olimpo:sombra_guerreiro', 0, 6, ['sombra_guerreiro', 'olimpo_aliado', 'mob']);
  g.setDynamicProperty('olimpo:dono', h3.id);
  i = LOG.length;
  morre(g, hades()); await espera(45);
  t(conta(h3, 'olimpo:selo_hades') === 1, 'filho de Hades: cada vitória dá um Selo (o golpe do guerreiro conta para o dono)');
  t(desde(i).some((l) => l[0] === 'title' && /Selo de Hades/.test(l[2])), 'aviso grande do Selo');
  // Zeus não desce ao Submundo
  const z = jogador('Zeus4', 'zeus', 6);
  i = LOG.length;
  for (let k = 0; k < 3; k++) { morre(z, hades()); await espera(45); }
  t(conta(z, 'olimpo:roma_submundo') === 0 && desde(i).some((l) => l[0] === 'msg' && /Filhos de Zeus não descem/.test(l[2])), 'filho de Zeus não ganha Romã (não dá para descer)');
  t(!H.podeVirarHades('zeus') && H.podeVirarHades('poseidon') && H.podeVirarHades('apolo'), 'Três Grandes: dá para subir, nunca descer');
  limpar();

  // ---------------------------------------------------------------- Altar do Submundo: Romã
  console.log('Altar do Submundo: Romã e Selos');
  const altar = { x: 0, y: 66, z: 20, typeId: 'olimpo:altar_submundo', dimension: dim, center: () => ({ x: 0.5, y: 66.5, z: 20.5 }) };
  const tocar = async (q) => { q.slots[q.selectedSlotIndex] = q.slots[q.selectedSlotIndex]?.typeId?.startsWith('olimpo:reliquia_') ? undefined : q.slots[q.selectedSlotIndex]; COMP['olimpo:altar_submundo'].onPlayerInteract({ player: q, block: altar }); await espera(15); };
  delete wdyn['olimpo:cerbero_vencido'];
  i = LOG.length;
  await tocar(p);
  t(!desde(i).some((l) => l[0] === 'menu') && desde(i).some((l) => l[0] === 'actionbar' && /altar está fechado/.test(l[2])), 'altar fechado enquanto o Cérbero guardião não cai');
  world.afterEvents.entityDie.fire({ deadEntity: mk('olimpo:cerbero', 0, 30, ['cerbero', 'olimpo_chefe', 'monster', 'mob']), damageSource: { cause: 'entityAttack', damagingEntity: outro } });
  t(wdyn['olimpo:cerbero_vencido'] === true, 'o Cérbero caiu: o altar abre');
  p.slots[0] = new ItemStack('olimpo:reliquia_ares'); p.selectedSlotIndex = 3;
  RESPOSTA.selection = 1; RESPOSTA_MSG.selection = 1;
  i = LOG.length;
  await tocar(p);
  const menu = desde(i).find((l) => l[0] === 'menu');
  t(menu && menu[4].length === 2 && /Chamar Hades/.test(menu[4][0]) && /Comer a Romã/.test(menu[4][1]), 'com a Romã: o menu oferece comer a Romã', JSON.stringify(menu));
  t(desde(i).some((l) => l[0] === 'confirma' && /não tem volta/.test(l[3])), 'pede confirmação: a troca não tem volta');
  t(p.getDynamicProperty('olimpo:graca') === 'ares' && conta(p, 'olimpo:roma_submundo') === 1, 'disse "agora não": nada muda');
  RESPOSTA_MSG.selection = 0;
  i = LOG.length;
  await tocar(p); await espera(50);
  t(p.getDynamicProperty('olimpo:graca') === 'hades', 'comeu a Romã: agora é filho de Hades');
  t(conta(p, 'olimpo:roma_submundo') === 0, 'a Romã foi comida');
  t(conta(p, 'olimpo:reliquia_ares') === 0 && conta(p, 'olimpo:reliquia_hades') === 1, 'a relíquia de Ares some e chega a de Hades');
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])) && desde(i).some((l) => l[0] === 'title' && /Graça de Hades/.test(l[2])), 'tremor e aviso grande da nova graça');
  t(desde(i).some((l) => l[0] === 'msg' && /Exército dos Mortos/.test(l[2])), 'explica os poderes novos');

  // ---------------------------------------------------------------- Selo
  for (let k = 0; k < 2; k++) { morre(p, mk('olimpo:hades', 0.5, 8, ['hades', 'olimpo_chefe', 'monster', 'mob'])); await espera(45); }
  t(conta(p, 'olimpo:selo_hades') === 2, 'agora cada vitória dá um Selo (2 vitórias, 2 Selos)');
  RESPOSTA.selection = 1;   // botão 2 = usar o Selo (não tem mais Romã)
  const escolha = async (n) => {
    const antes = LOG.length;
    RESPOSTA.fila = [1, n];   // 1º menu (altar): usar o Selo; 2º menu: o prêmio
    COMP['olimpo:altar_submundo'].onPlayerInteract({ player: p, block: altar });
    await espera(15);
    return desde(antes);
  };
  let l = await escolha(4);
  const menuSelo = l.find((x) => x[0] === 'menu' && /Selo de Hades/.test(x[2]));
  t(menuSelo && menuSelo[4].length === 5 && /Capacete/.test(menuSelo[4][0]) && /Bidente/.test(menuSelo[4][4]), 'o Selo deixa escolher: capacete, peitoral, calças, botas ou o Bidente', JSON.stringify(menuSelo));
  t(conta(p, 'olimpo:bidente_hades') === 1 && conta(p, 'olimpo:selo_hades') === 1, 'escolheu o Bidente: ganhou e gastou 1 Selo');
  l = await escolha(0);
  t(conta(p, 'olimpo:capacete_hades') === 1 && conta(p, 'olimpo:selo_hades') === 0, 'o outro Selo virou o Capacete de Hades');
  const ultimo = l.find((x) => x[0] === 'title' && /Capacete de Hades/.test(x[2]));
  t(!!ultimo && l.some((x) => x[0] === 'cmd' && /camerashake/.test(x[1])), 'aviso e tremor quando o Selo se transforma');
  // relíquia de Hades no altar: explicação
  p.slots[0] = new ItemStack('olimpo:reliquia_hades'); p.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:altar_submundo'].onPlayerInteract({ player: p, block: altar });
  await espera(3);
  t(desde(i).some((l2) => l2[0] === 'msg' && /Graça de Hades/.test(l2[2])) && !desde(i).some((l2) => l2[0] === 'menu'), 'relíquia de Hades no altar: mostra a explicação da graça');

  // ---------------------------------------------------------------- Bidente
  console.log('Bidente de Hades');
  limpar();
  const alvo = mk('minecraft:zombie', 0.5, 2.5);
  i = LOG.length;
  COMP['olimpo:bidente'].onHitEntity({ attackingEntity: p, hitEntity: alvo, hadEffect: true });
  await espera(1);
  t(efeito(i, 'minecraft:zombie', 'wither').length === 1 && desde(i).some((x) => x[0] === 'impulso' && x[1] === 'minecraft:zombie' && x[4] > 0), 'golpe do Bidente: Wither e empurrão pesado');
  i = LOG.length;
  COMP['olimpo:bidente'].onHitEntity({ attackingEntity: outro, hitEntity: alvo, hadEffect: true });
  await espera(1);
  t(efeito(i, 'minecraft:zombie', 'wither').length === 0, 'nas mãos de quem não é filho de Hades, o Bidente não solta os poderes');
  // Abrir a Terra
  limpar();
  mk('minecraft:zombie', 0.5, 6);
  mk('olimpo:minotauro', 0.8, 9, ['minotauro', 'olimpo_chefe', 'monster', 'mob']);
  mk('minecraft:zombie', 6, 0.5);   // do lado: não é atingido
  p.view = { x: 0, y: 0, z: 1 };
  i = LOG.length;
  COMP['olimpo:bidente'].onUse({ source: p });
  await espera(30);
  const pulos = desde(i).filter((x) => x[0] === 'impulso');
  t(desde(i).filter((x) => x[0] === 'damage' && x[2] === 8 && x[3] === 'magic').length === 2, 'Abrir a Terra: a rachadura acerta os 2 monstros da frente (o do lado não)');
  t(pulos.some((x) => x[1] === 'minecraft:zombie' && x[3] === 1) && pulos.some((x) => x[1] === 'olimpo:minotauro' && x[3] === 0.15), 'física: joga o monstro para o alto; o chefão, pesado, quase não sobe', JSON.stringify(pulos));
  t(desde(i).some((x) => x[0] === 'fogo' && x[1] === 'minecraft:zombie'), 'fogo das almas');
  t(desde(i).some((x) => x[0] === 'cooldown' && x[1] === 'olimpo_bidente' && x[2] === 160) && desde(i).some((x) => x[0] === 'cmd' && /camerashake/.test(x[1])), 'recarga de 8 s e tremor de câmera');
  i = LOG.length;
  COMP['olimpo:bidente'].onUse({ source: p });
  await espera(3);
  t(desde(i).some((x) => x[0] === 'actionbar' && /descansando/.test(x[2])) && !desde(i).some((x) => x[0] === 'damage'), 'antes de 8 s não abre a terra de novo');
  // quem o Bidente derrota volta como guerreiro
  limpar();
  p.slots[0] = new ItemStack('olimpo:bidente_hades'); p.selectedSlotIndex = 0;
  const vitima = mk('minecraft:zombie', 0.5, 3);
  morre(p, vitima);
  await espera(15);
  t(guerreiros().length === 1 && guerreiros()[0].getDynamicProperty('olimpo:dono') === p.id, 'o monstro derrotado pelo Bidente volta como guerreiro do seu exército');
  limpar();
  p.remove(); outro.remove(); h3.remove(); z.remove();
}

// ---------------------------------------------------------------- Escuridão Eterna
console.log('Escuridão Eterna (supremo de Hades)');
{
  const p = jogador('Hades5', 'hades');
  const amigo = jogador('Ares5', 'ares', 6);
  const solar = jogador('Apolo5', 'apolo', -6);
  vestir(p, 'hades');
  await espera(420);
  t(PD.cargaSupremo(p) === 1, 'com a armadura de Hades a barra do supremo enche');
  limpar();
  const m = mk('minecraft:zombie', 0.5, 10);
  const boss = mk('olimpo:ciclope', 0.5, 20, ['ciclope', 'olimpo_chefe', 'monster', 'mob']);
  world.hora = 6000;
  let i = LOG.length;
  await reliquia(p, 'hades', 1);
  await espera(2);
  t(desde(i).some((l) => l[0] === 'tempo') && world.hora === 18000, 'a noite cai (sem mudar o dia do mundo)', String(world.hora));
  t(efeito(i, 'minecraft:player', 'strength').some((l) => l[4] === 1) && efeito(i, 'minecraft:player', 'resistance').some((l) => l[4] === 1), 'Hades fica com Força II e Resistência II');
  const cegos = desde(i).filter((l) => l[0] === 'effect' && l[2] === 'blindness');
  t(cegos.filter((l) => l[1] === 'minecraft:player').length === 1, 'só o jogador de Ares fica cego (Hades e Apolo não)', JSON.stringify(cegos));
  t(cegos.some((l) => l[1] === 'minecraft:zombie') && cegos.some((l) => l[1] === 'olimpo:ciclope') && efeito(i, 'olimpo:ciclope', 'weakness').length === 1, 'monstros e chefões ficam cegos e fracos');
  const choque = desde(i).filter((l) => l[0] === 'impulso');
  t(choque.some((l) => l[1] === 'minecraft:zombie' && l[4] > 0) && choque.some((l) => l[1] === 'olimpo:ciclope' && Math.abs(l[4]) < 0.2), 'onda de choque: os monstros voam para trás; o chefão, pesado, quase não sai do lugar', JSON.stringify(choque));
  t(desde(i).filter((l) => l[0] === 'cmd' && /camerashake/.test(l[1])).length >= 3, 'tremor de câmera em todo mundo perto');
  // os monstros erram metade dos golpes
  sorte(0.1);
  t(antesHurt(m, amigo).cancel === true, 'monstro perto da escuridão: errou o golpe (sorte baixa)');
  sorte(0.9);
  t(antesHurt(m, amigo).cancel === false, 'e acerta na outra metade das vezes');
  sorte(0.1);
  t(antesHurt(amigo, m).cancel === false, 'os golpes dos jogadores não erram');
  const longe = mk('minecraft:zombie', 0.5, 60);
  t(antesHurt(longe, amigo).cancel === false, 'monstro longe da escuridão (mais de 32 blocos) não erra');
  await espera(210);
  t(antesHurt(m, amigo).cancel === false, 'depois de 10 s a escuridão acaba e os monstros voltam a acertar');
  volta();
  t(world.hora !== 18000, 'o céu volta ao normal', String(world.hora));
  limpar();
  p.remove(); amigo.remove(); solar.remove();
}

console.log(`\nresultado: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
