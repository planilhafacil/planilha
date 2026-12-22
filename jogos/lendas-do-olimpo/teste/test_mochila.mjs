// Testa a Mochila (scripts/mochila.js) com o mock: abrir no chão, guardar os itens (estrutura), fechar, reabrir,
// só o dono abre, cadeados, mochila dentro de mochila, melhorar com ferro/ouro, guardar tudo, costas, morte e sair.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, system, advance, LOG, ENTS, dim, Player, ItemStack, Entity, ESTRUTURAS, wdyn, TA } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const M = await import('./mochila.js');
const COMP = {};
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } }, blockComponentRegistry: { registerCustomComponent: () => {} } });
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const ultimo = (tipo, quem) => LOG.filter((l) => l[0] === tipo && (!quem || l[1] === quem)).pop();
const mochilas = () => ENTS.filter((e) => e.typeId === M.ENT && e.isValid);
let BAU_ABRE = true;   // o jogo abre a tela de baú
const toca = (p, ent, mao) => { const ev = { player: p, target: ent, itemStack: mao, cancel: false }; world.beforeEvents.playerInteractWithEntity.fire(ev); if (!ev.cancel && BAU_ABRE) world.afterEvents.entityContainerOpened.fire({ entity: ent, openSource: { entity: p } }); return ev.cancel; };
const usa = async (p) => { COMP['olimpo:mochila'].onUse({ source: p, itemStack: p.inv.container.getItem(p.selectedSlotIndex) }); await espera(1); };
const caixaDe = (e) => e.getComponent('minecraft:inventory').container;

confere('componente olimpo:mochila registrado', !!COMP['olimpo:mochila']);

const ana = new Player('Ana', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(ana);
const beto = new Player('Beto', { x: 2.5, y: 65, z: 0.5 }, dim); ENTS.push(beto);
ana.inv.container.setItem(0, new ItemStack('olimpo:mochila_pequena'));

// ------------------------------------------------------------------ abrir pela primeira vez
await usa(ana);
let it = ana.inv.container.getItem(0);
const id = M.idDe(it);
confere('a mochila ganhou um número', typeof id === 'string' && id.length > 3, id);
confere('não perde ao morrer', it.keepOnDeath === true);
confere('fica presa no lugar enquanto aberta', it.lockMode === 'slot');
confere('texto diz que está aberta', (it.lore ?? []).some((l) => l.includes('Aberta no chão')), JSON.stringify(it.lore));
let ent = mochilas()[0];
confere('aparece aberta no chão na frente', !!ent && Math.abs(ent.location.z - 2.1) < 0.05 && Math.abs(ent.location.x - 0.5) < 0.05, JSON.stringify(ent?.location));
confere('sem nome flutuando na frente da tela', !ent?.nameTag, ent?.nameTag);
confere('tamanho 0 (pequena)', ent?.props['olimpo:tamanho'] === 0);
confere('marcada com o número', ent?.tags.has('mochila_' + id));
let cx = caixaDe(ent);
confere('9 espaços livres e 18 com cadeado', [...Array(27).keys()].every((i) => (i < 9 ? !cx.getItem(i) : cx.getItem(i)?.typeId === M.CADEADO)));
confere('cadeado preso no espaço', cx.getItem(20)?.lockMode === 'slot');
confere('guardada no mundo como aberta', typeof wdyn[M.KEY_ABERTAS] === 'string' && wdyn[M.KEY_ABERTAS].includes(id));
confere('aviso na barra', (ultimo('actionbar', 'Ana')?.[2] ?? '').includes('aberta'));

// ------------------------------------------------------------------ só o dono abre
confere('a dona abre (a tela do jogo abre)', toca(ana, ent) === false);
confere('outro jogador não abre', toca(beto, ent) === true);
await espera(1);
confere('aviso: só o dono', (ultimo('actionbar', 'Beto')?.[2] ?? '').includes('Esta mochila é de Ana'));

// ------------------------------------------------------------------ guardar itens (encantado e com nome)
const espada = new ItemStack('minecraft:diamond_sword'); espada.nameTag = 'Excalibur';
espada.getComponent('minecraft:enchantable').addEnchantments([{ type: { id: 'sharpness' }, level: 5 }]);
cx.setItem(0, espada); cx.setItem(1, new ItemStack('minecraft:bread', 10)); cx.setItem(2, new ItemStack('minecraft:diamond', 5));
// trapaças: tirar o cadeado e pôr algo no lugar; cadeado no inventário e no cursor; mochila dentro da mochila
cx.setItem(20, new ItemStack('minecraft:dirt', 3));
ana.inv.container.setItem(5, new ItemStack(M.CADEADO));
ana.cursor.item = new ItemStack(M.CADEADO);
cx.setItem(3, new ItemStack('olimpo:mochila_media'));
await espera(11);
confere('cadeado volta ao espaço trancado', cx.getItem(20)?.typeId === M.CADEADO);
confere('o que estava no espaço trancado vai para um livre', [...Array(9).keys()].some((i) => cx.getItem(i)?.typeId === 'minecraft:dirt'));
confere('cadeado some do inventário', !ana.inv.container.getItem(5));
confere('cadeado some do cursor', !ana.cursor.item);
confere('mochila dentro da mochila volta para a dona', ana.slots.some((x) => x?.typeId === 'olimpo:mochila_media') && ![...Array(27).keys()].some((i) => cx.getItem(i)?.typeId === 'olimpo:mochila_media'));
confere('aviso de mochila dentro da outra', LOG.some((l) => l[0] === 'actionbar' && l[1] === 'Ana' && String(l[2]).includes('dentro da outra')));
ana.inv.container.setItem(ana.slots.findIndex((x) => x?.typeId === 'olimpo:mochila_media'), undefined);

// ------------------------------------------------------------------ fechar usando de novo
await espera(8);
await usa(ana);
await espera(3);
confere('fechou: saiu do chão', mochilas().length === 0, mochilas().length);
const est = ESTRUTURAS.get('olimpo:mochila_' + id);
confere('guardada numa estrutura do mundo', !!est && est.modo === 'World' && est.ents.length === 1, JSON.stringify(est && { n: est.ents.length, modo: est.modo }));
confere('estrutura guardada no alto (mesma coluna)', !!est && LOG.some((l) => l[0] === 'tp' && l[1] === M.ENT && l[2] === 0.5 && l[3] === 318.5 && l[4] === 2.5));
it = ana.inv.container.getItem(0);
confere('item solto de novo', it.lockMode === 'none');
confere('texto: 4 de 9 espaços usados', (it.lore ?? [])[0]?.includes('4 de 9'), JSON.stringify(it.lore));
confere('mundo não marca mais como aberta', wdyn[M.KEY_ABERTAS] === undefined);

// ------------------------------------------------------------------ reabrir: tudo voltou
await espera(8);
await usa(ana);
await espera(1);
ent = mochilas()[0];
cx = ent && caixaDe(ent);
confere('reabriu na frente', !!ent && Math.abs(ent.location.z - 2.1) < 0.05 && Math.abs(ent.location.y - 65) < 0.05, JSON.stringify(ent?.location));
confere('a espada voltou com nome e encantamento', cx?.getItem(0)?.nameTag === 'Excalibur' && cx.getItem(0).getComponent('minecraft:enchantable').getEnchantments().length === 1);
confere('pão e diamantes voltaram', cx?.getItem(1)?.amount === 10 && cx?.getItem(2)?.amount === 5);
confere('só uma mochila no chão', mochilas().length === 1);

// ------------------------------------------------------------------ fecha sozinha ao se afastar
ana.location = { x: 12.5, y: 65, z: 0.5 };
await espera(14);
confere('fechou ao se afastar', mochilas().length === 0 && ana.inv.container.getItem(0).lockMode === 'none');
ana.location = { x: 0.5, y: 65, z: 0.5 };

// ------------------------------------------------------------------ melhorar: ferro na Pequena, ouro na Média
await espera(8);
await usa(ana);
await espera(1);
ent = mochilas()[0];
ana.inv.container.setItem(1, new ItemStack('minecraft:gold_ingot', 4));
ana.selectedSlotIndex = 1;
confere('ouro na Pequena: não abre a tela', toca(ana, ent, ana.inv.container.getItem(1)) === true);
await espera(1);
confere('aviso: primeiro ferro', (ultimo('actionbar', 'Ana')?.[2] ?? '').includes('Primeiro melhore com 4 lingotes de ferro'));
ana.inv.container.setItem(1, new ItemStack('minecraft:iron_ingot', 3));
toca(ana, ent, ana.inv.container.getItem(1)); await espera(1);
confere('aviso: precisa de 4', (ultimo('actionbar', 'Ana')?.[2] ?? '').includes('você tem 3'));
ana.inv.container.setItem(1, new ItemStack('minecraft:iron_ingot', 6));
confere('ferro na Pequena: melhora (não abre a tela)', toca(ana, ent, ana.inv.container.getItem(1)) === true);
await espera(1);
confere('gastou 4 lingotes de ferro', ana.inv.container.getItem(1)?.amount === 2);
it = ana.inv.container.getItem(0);
confere('virou Mochila Média com o mesmo número', it?.typeId === 'olimpo:mochila_media' && M.idDe(it) === id);
confere('continua presa e sem perder ao morrer', it?.lockMode === 'slot' && it?.keepOnDeath === true);
confere('no chão virou a Média', ent.props['olimpo:tamanho'] === 1 && !ent.nameTag);
cx = caixaDe(ent);
confere('18 livres e 9 com cadeado; nada se perdeu', [...Array(27).keys()].every((i) => (i < 18 ? cx.getItem(i)?.typeId !== M.CADEADO : cx.getItem(i)?.typeId === M.CADEADO)) && cx.getItem(0)?.nameTag === 'Excalibur');
confere('título: A mochila cresceu!', (ultimo('title', 'Ana')?.[2] ?? '').includes('A mochila cresceu'));
toca(ana, ent, ana.inv.container.getItem(1)); await espera(1);
confere('ferro na Média: aviso do ouro', (ultimo('actionbar', 'Ana')?.[2] ?? '').includes('use 4 lingotes de ouro'));
ana.inv.container.setItem(1, new ItemStack('minecraft:gold_ingot', 4));
toca(ana, ent, ana.inv.container.getItem(1)); await espera(1);
it = ana.inv.container.getItem(0);
confere('ouro na Média: virou a Grande', it?.typeId === 'olimpo:mochila_grande' && ent.props['olimpo:tamanho'] === 2);
confere('gastou os 4 de ouro', !ana.inv.container.getItem(1));
confere('Grande: 27 livres', [...Array(27).keys()].every((i) => cx.getItem(i)?.typeId !== M.CADEADO));
ana.inv.container.setItem(1, new ItemStack('minecraft:iron_ingot', 4));
confere('lingote na Grande: abre a tela normal', toca(ana, ent, ana.inv.container.getItem(1)) === false);
ana.inv.container.setItem(1, undefined);
ana.selectedSlotIndex = 0;

// ------------------------------------------------------------------ agachado + tocar: pega de volta
ana.isSneaking = true;
confere('agachada + toque: não abre a tela', toca(ana, ent) === true);
await espera(4);
ana.isSneaking = false;
confere('pegou de volta (fechou)', mochilas().length === 0 && ana.inv.container.getItem(0).lockMode === 'none');
confere('texto da Grande', (ana.inv.container.getItem(0).lore ?? [])[0]?.includes('de 27'), JSON.stringify(ana.inv.container.getItem(0).lore));

// ------------------------------------------------------------------ guardar tudo (fechada): menos a barra de baixo
for (let i = 9; i < 15; i++) ana.inv.container.setItem(i, new ItemStack('minecraft:cobblestone', 64));
ana.inv.container.setItem(15, new ItemStack('minecraft:diamond', 2));
const reliquia = new ItemStack('olimpo:reliquia_zeus'); reliquia.lockMode = 'inventory'; ana.inv.container.setItem(16, reliquia);
ana.inv.container.setItem(3, new ItemStack('minecraft:torch', 20));
await espera(8);
ana.isSneaking = true;
await usa(ana);
await espera(6);
ana.isSneaking = false;
confere('guardou tudo de cima', [9, 10, 11, 12, 13, 14, 15].every((i) => !ana.inv.container.getItem(i)));
confere('a barra de baixo fica', ana.inv.container.getItem(3)?.typeId === 'minecraft:torch');
confere('relíquia presa não vai para a mochila', ana.inv.container.getItem(16)?.typeId === 'olimpo:reliquia_zeus');
confere('aviso: guardou N itens', (LOG.filter((l) => l[0] === 'actionbar' && l[1] === 'Ana' && String(l[2]).includes('Guardou')).pop()?.[2] ?? '').includes('Guardou 7 itens'));
confere('fechou de novo sozinha (escondida)', mochilas().length === 0 && ana.inv.container.getItem(0).lockMode === 'none');
confere('diamantes juntaram com os que já estavam', ESTRUTURAS.get('olimpo:mochila_' + id).ents[0].itens.filter((x) => x?.typeId === 'minecraft:diamond').reduce((s, x) => s + x.amount, 0) === 7);
confere('texto: usados contados', (ana.inv.container.getItem(0).lore ?? [])[0]?.includes('10 de 27'), JSON.stringify(ana.inv.container.getItem(0).lore));

// ------------------------------------------------------------------ guardar tudo com ela aberta
await espera(8);
await usa(ana);
await espera(1);
ent = mochilas()[0];
ana.inv.container.setItem(20, new ItemStack('minecraft:apple', 3));
await espera(8);
ana.isSneaking = true;
await usa(ana);
ana.isSneaking = false;
confere('aberta: guardou direto nela e continua aberta', !ana.inv.container.getItem(20) && mochilas().length === 1 && [...Array(27).keys()].some((i) => caixaDe(ent).getItem(i)?.typeId === 'minecraft:apple'));

// ------------------------------------------------------------------ morrer e sair fecham
world.afterEvents.entityDie.fire({ deadEntity: ana, damageSource: { cause: 'entityAttack' } });
await espera(4);
confere('morreu: a mochila fecha', mochilas().length === 0);
await espera(8);
await usa(ana); await espera(1);
world.afterEvents.playerLeave.fire({ playerId: ana.id, playerName: 'Ana' });
await espera(4);
confere('saiu do jogo: a mochila fecha', mochilas().length === 0);

// ------------------------------------------------------------------ nas costas (segunda mão): agachar e pular
const daMao = ana.inv.container.getItem(0);
ana.inv.container.setItem(0, undefined);
ana.equip.Offhand = daMao;
await espera(8);
ana.isSneaking = true;
world.afterEvents.playerButtonInput.fire({ player: ana, button: 'Jump', newButtonState: 'Pressed' });
await espera(2);
confere('agachar e pular abre a das costas', mochilas().length === 1 && ana.equip.Offhand.lockMode === 'slot');
ana.isSneaking = false;
world.afterEvents.playerButtonInput.fire({ player: ana, button: 'Jump', newButtonState: 'Pressed' });
await espera(9);
confere('pular sem agachar não faz nada', mochilas().length === 1);
ana.isSneaking = true;
world.afterEvents.playerButtonInput.fire({ player: ana, button: 'Jump', newButtonState: 'Pressed' });
await espera(4);
ana.isSneaking = false;
confere('agachar e pular de novo fecha', mochilas().length === 0 && ana.equip.Offhand.lockMode === 'none');
world.afterEvents.playerButtonInput.fire({ player: ana, button: 'Sneak', newButtonState: 'Pressed' });
await espera(9);
world.afterEvents.playerButtonInput.fire({ player: ana, button: 'Jump', newButtonState: 'Pressed' });
await espera(2);
confere('agachar (botão) e pular logo depois também abre', mochilas().length === 1);
await espera(8);
ana.isSneaking = true;
world.afterEvents.playerButtonInput.fire({ player: ana, button: 'Jump', newButtonState: 'Pressed' });
await espera(4);
ana.isSneaking = false;
ana.inv.container.setItem(0, ana.equip.Offhand); ana.equip.Offhand = undefined;

// ------------------------------------------------------------------ nova mochila: outra estrutura
ana.inv.container.setItem(2, new ItemStack('olimpo:mochila_pequena'));
ana.selectedSlotIndex = 2;
await espera(8);
await usa(ana); await espera(1);
const id2 = M.idDe(ana.inv.container.getItem(2));
confere('mochila nova tem outro número', id2 && id2 !== id);
confere('mochila nova começa vazia', mochilas().length === 1 && [...Array(9).keys()].every((i) => !caixaDe(mochilas()[0]).getItem(i)));
await espera(8);
await usa(ana); await espera(4);
confere('as duas guardadas separadas', ESTRUTURAS.has('olimpo:mochila_' + id) && ESTRUTURAS.has('olimpo:mochila_' + id2));
ana.selectedSlotIndex = 0;

// ------------------------------------------------------------------ mundo fechou no meio: item preso, mochila sobrando
const presa = new ItemStack('olimpo:mochila_pequena'); presa.setDynamicProperty(M.P_ID, 'zzz'); presa.lockMode = 'slot'; presa.keepOnDeath = true;
ana.inv.container.setItem(7, presa);
const sobra = dim.spawnEntity(M.ENT, { x: 5.5, y: 65, z: 5.5 }); sobra.addTag('mochila_zzz'); caixaDe(sobra).setItem(0, new ItemStack('minecraft:emerald', 9));
const semNumero = dim.spawnEntity(M.ENT, { x: 6.5, y: 65, z: 5.5 });
confere('tocar na mochila sobrando não abre', toca(ana, sobra) === true);
await espera(45);
confere('mochila sobrando foi guardada', ESTRUTURAS.get('olimpo:mochila_zzz')?.ents[0]?.itens[0]?.typeId === 'minecraft:emerald' && !sobra.isValid);
confere('mochila sem número some', !semNumero.isValid);
confere('item preso foi solto', ana.inv.container.getItem(7).lockMode === 'none');

// ------------------------------------------------------------------ dona foi para longe de repente (lugar não carregado)
await espera(8);
await usa(ana); await espera(1);
ent = mochilas()[0];
const getBlock = dim.getBlock;
dim.getBlock = () => undefined;              // o lugar da mochila não está carregado
const i = ENTS.indexOf(ent); ENTS.splice(i, 1); ent.isValid = false; // e ela não aparece na lista
ana.location = { x: 500.5, y: 65, z: 0.5 };
const antes = TA.criadas;
await espera(12);
confere('pede para carregar o lugar da mochila', TA.criadas > antes && world.tickingAreaManager.hasTickingArea('olimpo_mochila'));
ENTS.push(ent); ent.isValid = true; dim.getBlock = getBlock;      // carregou
await espera(14);
confere('carregou e fechou', !ent.isValid && ana.inv.container.getItem(0).lockMode === 'none');
confere('solta o lugar carregado', !world.tickingAreaManager.hasTickingArea('olimpo_mochila'));
ana.location = { x: 0.5, y: 65, z: 0.5 };

// ------------------------------------------------------------------ tela reserva: a tela de baú não abre no celular
{
  const { RESPOSTA } = await import('@minecraft/server-ui');
  const menus = () => LOG.filter((l) => l[0] === 'menu' && l[3].includes('espaços usados'));
  const novo = async (nome, tam = 'pequena') => {
    const p = new Player(nome, { x: 30.5 + ENTS.length, y: 65, z: 40.5 }, dim); ENTS.push(p);
    p.inv.container.setItem(0, new ItemStack('olimpo:mochila_' + tam)); await usa(p); await espera(2);
    return { p, id: M.idDe(p.inv.container.getItem(0)), e: mochilas().find((x) => x.tags.has('mochila_' + M.idDe(p.inv.container.getItem(0)))) };
  };
  const bate = (p, e) => world.afterEvents.entityHitEntity.fire({ damagingEntity: p, hitEntity: e });
  const responde = (...r) => { RESPOSTA.fila = r; };
  // 1) a tela de baú abre: nenhum menu
  const c = await novo('Caio'); let n0 = menus().length;
  toca(c.p, c.e); await espera(15);
  confere('tela de baú abriu: o menu reserva não aparece', menus().length === n0);
  bate(c.p, c.e); await espera(3);
  confere('tela de baú já funcionou: bater não abre menu', menus().length === n0);
  // 2) a tela não abre: meio segundo depois vem o menu
  BAU_ABRE = false;
  const d = await novo('Davi'); n0 = menus().length;
  d.p.selectedSlotIndex = 2; d.p.slots[2] = new ItemStack('minecraft:bread', 7); d.p.slots[12] = new ItemStack('minecraft:diamond', 3);
  const cd = () => caixaDe(d.e), nd = () => [...Array(9).keys()].filter((i) => cd().getItem(i)).length;
  RESPOSTA.canceled = false; responde();
  toca(d.p, d.e); await espera(5);
  confere('ainda não: espera meio segundo', menus().length === n0);
  responde(0, 0, 3);   // guarda o da mão; guarda tudo; tira o segundo item da lista
  await espera(12);
  const M1 = menus().slice(n0);
  confere('sem a tela de baú, aparece o menu', M1.length >= 1, M1.length);
  confere('primeiro botão: guardar o que está na mão, com o nome do item', JSON.stringify(M1[0][4][0]).includes('item.bread.name') && JSON.stringify(M1[0][4][0]).includes('x7'), JSON.stringify(M1[0][4]));
  confere('guardou o pão da mão', !d.p.slots[2] && M1[1] && JSON.stringify(M1[1][4]).includes('Tirar: ') && JSON.stringify(M1[1][4]).includes('item.bread.name'), JSON.stringify(M1[1]?.[4]));
  confere('guardou a bolsa (o diamante)', M1[2] && JSON.stringify(M1[2][4]).includes('item.diamond.name') && M1[2][3].startsWith('§f2 de 9'), JSON.stringify(M1[2]?.[3]));
  confere('tirou um item pelo menu e nada se duplicou', nd() === 1 && d.p.slots.filter((x) => x && x.typeId !== 'olimpo:mochila_pequena').length === 1, nd());
  // 3) o toque virou pancada (sem botão de abrir): também abre o menu; fecha pelo menu
  await espera(5); RESPOSTA.fila = []; RESPOSTA.canceled = true; await espera(3); n0 = menus().length;
  RESPOSTA.canceled = false; RESPOSTA.selection = 0;
  d.p.selectedSlotIndex = 20; d.p.slots[20] = undefined;
  responde(3);   // tudo, tirar tudo, item, fechar
  bate(d.p, d.e); await espera(8);
  confere('tocar como pancada abre o menu; o botão Fechar guarda a mochila', menus().length === n0 + 1 && !d.e.isValid && d.p.slots[0].lockMode === 'none', menus().length - n0);
  // 4) outra pessoa, agachado e lingotes pela pancada
  const g = await novo('Gabi'); n0 = menus().length;
  bate(beto, g.e); await espera(2);
  confere('pancada de outra pessoa: aviso, sem menu', menus().length === n0 && (ultimo('actionbar', 'Beto')?.[2] ?? '').includes('Gabi'));
  g.p.selectedSlotIndex = 3; g.p.slots[3] = new ItemStack('minecraft:iron_ingot', 4);
  bate(g.p, g.e); await espera(3);
  confere('pancada com 4 ferros melhora a mochila', g.p.slots[0].typeId === 'olimpo:mochila_media' && menus().length === n0);
  g.p.isSneaking = true; bate(g.p, g.e); await espera(8); g.p.isSneaking = false;
  confere('pancada agachado pega de volta', !g.e.isValid && g.p.slots[0].lockMode === 'none');
  // 5) o menu aberto e a mochila fechando ao mesmo tempo: não mexe em nada
  const h = await novo('Hugo'); caixaDe(h.e).setItem(0, new ItemStack('minecraft:emerald', 5)); await espera(1);
  const show = (await import('@minecraft/server-ui')).ActionFormData.prototype; const antes = show.show; let solta;
  show.show = function () { return new Promise((ok2) => { solta = () => ok2({ canceled: false, selection: 1 }); }); };
  h.p.selectedSlotIndex = 20; bate(h.p, h.e); await espera(2);
  M.fechar(h.id); await espera(6); solta(); await espera(3); show.show = antes;
  confere('a mochila fechou com o menu aberto: o item não sai nem duplica', !h.p.slots.some((x) => x?.typeId === 'minecraft:emerald') && ESTRUTURAS.has('olimpo:mochila_' + h.id));
  // 6) bolsa cheia: não perde nada
  h.p.selectedSlotIndex = 0; await espera(8); await usa(h.p); await espera(4);
  const he = mochilas().find((x) => x.tags.has('mochila_' + h.id));
  for (let i = 1; i < 36; i++) h.p.slots[i] = new ItemStack('minecraft:dirt', 64);
  RESPOSTA.fila = []; let nm = 0; show.show = function () { nm++; return Promise.resolve(nm === 1 ? { canceled: false, selection: this.botoes.findIndex((x) => String(x[0]).includes('Tirar tudo')) } : { canceled: true }); };
  h.p.selectedSlotIndex = 5; if (he) bate(h.p, he); await espera(4); show.show = antes;
  confere('bolsa cheia: o item continua na mochila', !!he && nm === 2 && caixaDe(he).getItem(0)?.amount === 5, JSON.stringify({ he: !!he, nm }));
  BAU_ABRE = true;
}

// ------------------------------------------------------------------ mochila guardada na 2.5.0 (com a opção errada): vira uma nova, com tudo
{
  const p = new Player('Iara', { x: 90.5, y: 65, z: 40.5 }, dim); ENTS.push(p);
  p.inv.container.setItem(0, new ItemStack('olimpo:mochila_grande')); await usa(p); await espera(2);
  const idI = M.idDe(p.slots[0]); let e1 = mochilas().find((x) => x.tags.has('mochila_' + idI));
  e1.tags.delete('mochila2'); e1.nameTag = 'Mochila Grande de Iara';
  const esp = new ItemStack('minecraft:diamond_sword'); esp.nameTag = 'Raio'; caixaDe(e1).setItem(4, esp); caixaDe(e1).setItem(26, new ItemStack('minecraft:bread', 9));
  await espera(8); await usa(p); await espera(5);
  await espera(8); await usa(p); await espera(4);
  const L = mochilas().filter((x) => x.tags.has('mochila_' + idI)), e2 = L[0];
  confere('a antiga vira uma nova (só uma no chão) com os mesmos itens nos mesmos lugares', L.length === 1 && e2 !== e1 && e2.tags.has('mochila2') && !e2.nameTag && caixaDe(e2).getItem(4)?.nameTag === 'Raio' && caixaDe(e2).getItem(26)?.amount === 9,
    JSON.stringify({ n: L.length, tag: e2?.tags.has('mochila2') }));
}

// ------------------------------------------------------------------ pacote: itens, entidade, receita, visual e textos
const BP = '../olimpo/addon/LendasDoOlimpo_BP', RP = '../olimpo/addon/LendasDoOlimpo_RP';
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
for (const t of M.TAMANHOS) {
  const item = J(`${BP}/items/mochila_${t}.json`)['minecraft:item'];
  confere(`item ${t}: 1 por espaço, segunda mão, componente`, item.components['minecraft:max_stack_size'] === 1 && item.components['minecraft:allow_off_hand'] === true && 'olimpo:mochila' in item.components);
  const at = J(`${RP}/attachables/olimpo_mochila_${t}.json`)['minecraft:attachable'].description;
  const geo = J(`${RP}/models/entity/olimpo_mochila_${t}.geo.json`)['minecraft:geometry'][0];
  confere(`nas costas e na mão (${t})`, at.geometry.default === geo.description.identifier && geo.bones.find((b) => b.name === 'costas')?.binding === "'body'" && geo.bones.find((b) => b.name === 'mao')?.binding.includes('item_slot_to_bone_name'));
  confere(`modelo aberto no chão (${t})`, fs.existsSync(`${RP}/models/entity/olimpo_mochila_aberta_${t}.geo.json`) && fs.existsSync(`${RP}/textures/entity/olimpo_mochila_aberta_${t}.png`));
}
const anim = J(`${RP}/animations/olimpo_mochila.animation.json`).animations['animation.olimpo.mochila.mostrar'].bones;
confere('costas só na segunda mão e fora da primeira pessoa', anim.costas.scale.includes("'off_hand'") && anim.costas.scale.includes('!c.is_first_person') && anim.mao.scale.includes("'off_hand' ? 0"));
const e = J(`${BP}/entities/olimpo_mochila_aberta.json`)['minecraft:entity'];
confere('a tela de baú pode abrir (sem a opção private, igual ao carrinho com baú do jogo)', !e.components['minecraft:inventory'].private && !e.components['minecraft:inventory'].restrict_to_owner && !e.components['minecraft:nameable']);
confere('entidade: 27 espaços, não leva dano, não some', e.components['minecraft:inventory'].inventory_size === 27 && e.components['minecraft:damage_sensor'].triggers[0].deals_damage === 'no' && 'minecraft:persistent' in e.components);
const r = J(`${BP}/recipes/mochila_pequena.json`)['minecraft:recipe_shaped'];
const conta = (id) => r.pattern.join('').split('').filter((ch) => r.key[ch]?.item === id).length;
confere('receita: 6 couros + 2 barbantes + 1 baú', conta('minecraft:leather') === 6 && conta('minecraft:string') === 2 && conta('minecraft:chest') === 1);
const tex = J(`${RP}/textures/item_texture.json`).texture_data;
confere('ícones das 3 e do cadeado', ['mochila_pequena', 'mochila_media', 'mochila_grande', 'espaco_trancado'].every((k) => tex['olimpo_' + k] && fs.existsSync(`${RP}/textures/items/olimpo_${k}.png`)));
confere('nome da entidade nos textos', fs.readFileSync(`${RP}/texts/pt_BR.lang`, 'utf8').includes('entity.olimpo:mochila_aberta.name=Mochila'));
const cad = J(`${BP}/items/espaco_trancado.json`)['minecraft:item'];
confere('cadeado fora do menu do criativo', cad.description.menu_category.category === 'none');

console.log(`\nmochila: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
