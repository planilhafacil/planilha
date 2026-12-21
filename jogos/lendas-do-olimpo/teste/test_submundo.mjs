// Testa o Submundo: templo no Nether, Cérbero guardião (abre o altar), altar pago com ouro (Hades), os prêmios e o filhote que cresce.
import * as mc from '@minecraft/server';
import { RESPOSTA } from '@minecraft/server-ui';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BLOCKS, wdyn } = mc;
const comps = { item: {}, block: {} };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: (n, c) => { comps.item[n] = c; } }, blockComponentRegistry: { registerCustomComponent: (n, c) => { comps.block[n] = c; } } });
const pega = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
function limpar() { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); LOG.length = 0; }
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
await espera(5); LOG.length = 0;
const ouro = (n) => { p.slots.fill(undefined); let k = 0; while (n > 0) { const a = Math.min(64, n); p.slots[k++] = new ItemStack('minecraft:gold_ingot', a); n -= a; } };
const contaOuro = () => p.slots.reduce((t, it) => t + (it && it.typeId === 'minecraft:gold_ingot' ? it.amount : 0), 0);

console.log('Templo do Submundo');
dim.id = 'minecraft:nether';
world.afterEvents.playerDimensionChange.fire({ player: p, toDimension: dim, fromDimension: { id: 'minecraft:overworld' } });
await espera(400);
const t = wdyn['olimpo:templo_submundo'] && JSON.parse(wdyn['olimpo:templo_submundo']);
confere('o templo foi salvo no mundo', !!t, JSON.stringify(wdyn));
confere('o altar foi colocado', t && BLOCKS.get(`${t.x},${t.y},${t.z}`) === 'olimpo:altar_submundo');
const dist = t ? Math.hypot(t.x - p.location.x, t.z - p.location.z) : 0;
confere('fica perto do jogador (20-30 blocos)', dist >= 20 && dist <= 30, String(dist));
const l1 = pega(() => true);
confere('avisa onde fica e que o Cérbero guarda o templo', l1.some((x) => x[0] === 'title' && /Templo do Submundo/.test(x[2])) && l1.some((x) => x[0] === 'msg' && /O Cérbero guarda o templo/.test(x[2]) && /32 lingotes/.test(x[2])));
const cer = ENTS.find((e) => e.typeId === 'olimpo:cerbero');
confere('o Cérbero, guardião, espera no templo (entre o altar e o trono)', !!cer && cer.hasTag('olimpo_guarda_templo') && Math.abs(cer.location.z - (t.z + 5.5)) < 0.01 && Math.abs(cer.location.y - (t.y - 1)) < 0.01, JSON.stringify(cer && cer.location));
confere('o guardião chega com uivo e tremor', l1.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cerbero.uivo') && l1.some((x) => x[0] === 'cmd' && /camerashake/.test(x[1])));
confere('o salão foi esvaziado e a lava em volta virou pedra', l1.some((x) => x[0] === 'encher' && x[1] === 'minecraft:air') && l1.some((x) => x[0] === 'encher' && x[1] === 'minecraft:blackstone'));
confere('tem lanternas de alma e braseiros', [...BLOCKS.values()].includes('minecraft:soul_lantern') && [...BLOCKS.values()].includes('minecraft:soul_campfire'));
// entrar de novo não constrói outro
p.location = { x: 300, y: 65, z: 300 };
world.afterEvents.playerDimensionChange.fire({ player: p, toDimension: dim, fromDimension: { id: 'minecraft:overworld' } });
await espera(200);
const l2 = pega(() => true);
confere('não constrói um segundo templo', !l2.some((x) => x[0] === 'wdyn' && x[1] === 'olimpo:templo_submundo'));
confere('lembra onde fica o templo quando está longe', l2.some((x) => x[0] === 'msg' && /Templo do Submundo: /.test(x[2])));
p.location = { x: 0.5, y: 65, z: 0.5 };

console.log('Altar do Submundo');
const altarBloco = dim.getBlock({ x: t.x, y: t.y, z: t.z });
const tocar = async () => { comps.block['olimpo:altar_submundo'].onPlayerInteract({ player: p, block: altarBloco }); await espera(3); };
LOG.length = 0; ouro(40); RESPOSTA.selection = 0;
await tocar(); await espera(80);
let l = pega(() => true);
confere('com o guardião vivo, o altar fica fechado (sem menu)', !l.some((x) => x[0] === 'menu') && l.some((x) => x[0] === 'actionbar' && /altar está fechado/.test(x[2])));
confere('não chama ninguém nem gasta ouro', !l.some((x) => x[0] === 'spawn' && x[1] === 'olimpo:hades') && contaOuro() === 40);
// o guardião foi longe e ninguém luta com ele: volta para o templo
cer.location = { x: t.x + 40, y: t.y - 1, z: t.z + 40 };
p.location = { x: t.x + 3, y: 65, z: t.z + 3 };
await espera(110);
confere('o guardião que foi longe volta para o templo', Math.abs(cer.location.z - (t.z + 5.5)) < 0.01 && Math.abs(cer.location.x - (t.x + 0.5)) < 0.01, JSON.stringify(cer.location));
p.location = { x: 0.5, y: 65, z: 0.5 };
LOG.length = 0;

console.log('Cérbero');
// mordida tripla de perto
cer.location = { x: 0.5, y: 65, z: 3 };
p.location = { x: 0.5, y: 65, z: 0.5 };
LOG.length = 0;
await espera(400);
l = pega(() => true);
const mordidas = l.filter((x) => x[0] === 'damage' && x[1] === 'minecraft:player' && x[2] === 4 && x[4] === 'olimpo:cerbero');
confere('morde três vezes seguidas', mordidas.length >= 3, String(mordidas.length));
confere('toca o som de ataque', l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cerbero.ataque'));
// sopro de fogo de longe
cer.location = { x: 0.5, y: 65, z: 9 };
const s0 = LOG.length;
await espera(400);
l = pega(() => true);
confere('sopra fogo de longe', l.some((x) => x[0] === 'damage' && x[1] === 'minecraft:player' && x[3] === 'fire') && l.some((x) => x[0] === 'fogo' && x[1] === 'minecraft:player'));
confere('avisa para sair da frente', l.some((x) => x[0] === 'actionbar' && /soprar fogo/.test(x[2])));
// fúria: uivo
cer.setDynamicProperty('olimpo:furia', true);
await espera(60);
l = pega(() => true);
confere('na fúria uiva e fica mais forte', l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.cerbero.uivo') && l.some((x) => x[0] === 'effect' && x[1] === 'olimpo:cerbero' && x[2] === 'strength'));
confere('o uivo deixa o jogador lento', l.some((x) => x[0] === 'effect' && x[1] === 'minecraft:player' && x[2] === 'slowness'));
world.afterEvents.entityDie.fire({ deadEntity: cer, damageSource: { cause: 'entityAttack', damagingEntity: p } });
await espera(5);
l = pega(() => true);
confere('derrota do Cérbero aparece na tela', l.some((x) => x[0] === 'title' && /O Cérbero foi derrotado/.test(x[2])));
confere('vencer o guardião abre o altar para sempre', wdyn['olimpo:cerbero_vencido'] === true && l.some((x) => x[0] === 'msg' && /Altar do Submundo.* está aberto/.test(x[2])));
cer.remove();
await espera(90);
confere('aviso grande: o guardião caiu', pega(() => true).some((x) => x[0] === 'title' && /O guardião caiu/.test(x[2])));
p.location = { x: t.x + 3, y: 65, z: t.z + 3 };
await espera(320);
confere('o guardião não volta mais (só uma vez por mundo)', !ENTS.some((e) => e.typeId === 'olimpo:cerbero'));
p.location = { x: 0.5, y: 65, z: 0.5 };

console.log('Hades');
wdyn['olimpo:poseidon_vencido'] = true;   // ordem dos Três Grandes: Hades só depois de alguém vencer Poseidon
limpar(); ouro(5); RESPOSTA.selection = 0;
await tocar(); await espera(80);
l = pega(() => true);
confere('altar aberto: o menu tem Chamar Hades (sem Cérbero)', l.some((x) => x[0] === 'menu' && x[4].length === 1 && /Chamar Hades/.test(x[4][0]) && /5 lingotes/.test(x[3]) && /Romã: .*0\/3/.test(x[3])), JSON.stringify(l.filter((x) => x[0] === 'menu')));
confere('sem ouro suficiente não chama', !l.some((x) => x[0] === 'spawn' && x[1] === 'olimpo:hades') && l.some((x) => x[0] === 'actionbar' && /Faltam 27/.test(x[2])));
confere('não gastou o ouro', contaOuro() === 5);
ouro(40);
await tocar(); await espera(80);
l = pega(() => true);
confere('com 32 de ouro chama o Hades', l.some((x) => x[0] === 'spawn' && x[1] === 'olimpo:hades'));
confere('sobram 8 lingotes', contaOuro() === 8, String(contaOuro()));
confere('o raio e o aviso da invocação', l.some((x) => x[0] === 'spawn' && x[1] === 'minecraft:lightning_bolt') && l.some((x) => x[0] === 'title' && /Hades, o deus do Submundo, chegou/.test(x[2])));
ouro(64);
await tocar(); await espera(80);
l = pega(() => true);
confere('com chefão lutando não chama outro', l.filter((x) => x[0] === 'spawn' && x[1] === 'olimpo:hades').length === 0 && l.some((x) => x[0] === 'actionbar' && /Já tem um chefão/.test(x[2])));
confere('e não gasta o ouro', contaOuro() === 64);
ouro(8);
const ha = ENTS.find((e) => e.typeId === 'olimpo:hades');
ha.location = { x: 0.5, y: 65, z: 12 };
await espera(700);
l = pega(() => true);
const servos = ENTS.filter((e) => e.typeId === 'olimpo:guerreiro_tartaro' && e.hasTag('olimpo_servo_hades'));
confere('chama guerreiros do Tártaro', servos.length >= 2, String(servos.length));
confere('joga lança de almas de longe', l.some((x) => x[0] === 'damage' && x[1] === 'minecraft:player' && x[2] === 7 && x[3] === 'magic'));
// pulso de sombras de perto
ha.location = { x: 0.5, y: 65, z: 4 };
await espera(500);
l = pega(() => true);
confere('pulso de sombras de perto (dano, empurrão e escuridão)', l.some((x) => x[0] === 'som' && x[1] === 'mob.olimpo.hades.pulso') &&
  l.some((x) => x[0] === 'effect' && x[1] === 'minecraft:player' && x[2] === 'darkness') && l.some((x) => x[0] === 'knock' && x[1] === 'minecraft:player'));
// some e aparece atrás do jogador quando ele foge para longe
ha.location = { x: 0.5, y: 65, z: 40 };
p.view = { x: 0, y: 0, z: 1 };
await espera(500);
l = pega(() => true);
// (ele também vira de frente para o jogador antes da lança: esse giro fica no mesmo lugar e não conta)
const tp = l.find((x) => x[0] === 'tp' && x[1] === 'olimpo:hades' && Math.abs(x[4] - 40) > 2);
console.log('DBG2', JSON.stringify(tp), JSON.stringify(p.location));
confere('some e aparece atrás do jogador', !!tp && tp[4] < p.location.z, JSON.stringify(tp));
const iSome = l.findIndex((x) => x[0] === 'anim' && /hades\.sumir$/.test(x[2]));
confere('primeiro afunda na sombra, depois sobe do chão do outro lado', iSome >= 0 && iSome < l.indexOf(tp) &&
  l.findIndex((x) => x[0] === 'anim' && /hades\.surgir$/.test(x[2])) > l.indexOf(tp));
world.afterEvents.entityDie.fire({ deadEntity: ha, damageSource: { cause: 'entityAttack', damagingEntity: p } });
await espera(5);
l = pega(() => true);
confere('derrota do Hades', l.some((x) => x[0] === 'title' && /Hades foi derrotado/.test(x[2])));
confere('os guerreiros chamados por ele somem junto', ENTS.filter((e) => e.typeId === 'olimpo:guerreiro_tartaro' && e.hasTag('olimpo_servo_hades')).length === 0);
ha.remove();

console.log('Filhote de Cérbero');
limpar();
p.slots.fill(undefined); p.slots[0] = new ItemStack('olimpo:filhote_cerbero'); p.selectedSlotIndex = 0;
comps.item['olimpo:filhote'].onUse({ source: p, itemStack: p.slots[0] });
await espera(5);
l = pega(() => true);
const fi = ENTS.find((e) => e.typeId === 'olimpo:cerberinho');
confere('o item chama o filhote, já adulto (não bebê de lobo)', !!fi && l.some((x) => x[0] === 'evento' && x[1] === 'olimpo:cerberinho' && x[2] === 'minecraft:spawn_wild_adult'));
confere('o filhote fica domado pelo jogador', fi && fi.tameable.tamedToPlayerId === p.id);
confere('o item foi gasto', !p.slots[0]);
const darComida = async (quem, carne = 'minecraft:beef') => {
  quem.slots[quem.selectedSlotIndex] = new ItemStack(carne, 5);
  const ev = { player: quem, target: ENTS.find((e) => e.typeId === 'olimpo:cerberinho' || e.typeId === 'olimpo:cerbero_amigo'), itemStack: quem.slots[quem.selectedSlotIndex], cancel: false };
  world.beforeEvents.playerInteractWithEntity.fire(ev);
  await espera(3);
  return ev;
};
let ev = await darComida(p);
confere('dar carne: o jogo não come (o script cuida)', ev.cancel === true);
confere('come 1 carne', p.slots[0].amount === 4);
confere('conta a refeição', fi.getDynamicProperty('olimpo:comida') === 1);
ev = await darComida(p);
l = pega(() => true);
confere('a cada 2 refeições fica maior', l.some((x) => x[0] === 'evento' && x[1] === 'olimpo:cerberinho' && x[2] === 'olimpo:tam_1'));
for (let k = 0; k < 6; k++) await darComida(p);
l = pega(() => true);
confere('continua crescendo (tamanho 4)', l.some((x) => x[0] === 'evento' && x[2] === 'olimpo:tam_4'));
// outro jogador não pode dar comida
const outro = new Player('Outro', { x: 2, y: 65, z: 0 }, dim); ENTS.push(outro);
ev = await darComida(outro);
l = pega(() => true);
confere('o filhote de outro jogador não aceita comida', l.some((x) => x[0] === 'actionbar' && x[1] === 'Outro' && /já tem dono/.test(x[2])) && fi.getDynamicProperty('olimpo:comida') === 8);
outro.remove();
fi.nameTag = 'Bolinha';
await darComida(p); await darComida(p);
await espera(20);
l = pega(() => true);
const gd = ENTS.find((e) => e.typeId === 'olimpo:cerbero_amigo');
confere('na 10ª refeição vira o Cérbero Guardião, grandão', !!gd && !fi.isValid);
confere('o Guardião continua sendo do jogador', gd && gd.tameable.tamedToPlayerId === p.id);
confere('mantém o nome', gd && gd.nameTag === 'Bolinha');
confere('avisa que cresceu', l.some((x) => x[0] === 'title' && /cresceu/.test(x[2])));
ev = await darComida(p);
confere('carne enche a vida do Guardião', ev.cancel === true && pega((x) => x[0] === 'actionbar').some((x) => /vida cheia/.test(x[2])));
// mordida de fogo
const zumbi = new Entity('olimpo:hoplita', { x: 3, y: 65, z: 3 }, dim); zumbi.families = ['undead', 'monster']; ENTS.push(zumbi);
world.afterEvents.entityHurt.fire({ hurtEntity: zumbi, damage: 12, damageSource: { cause: 'entityAttack', damagingEntity: gd } });
confere('a mordida do Guardião põe fogo', pega((x) => x[0] === 'fogo').some((x) => x[1] === 'olimpo:hoplita'));

console.log('Coleira, Elmo e Coroa');
limpar(); p.effects = []; p.equip = {};
p.equip.Offhand = new ItemStack('olimpo:coleira_cerbero');
await espera(20);
confere('Coleira: resistência ao fogo', p.effects.some((x) => x[0] === 'fire_resistance'));
BLOCKS.set(`0,65,0`, 'minecraft:lava'); p.mov = { x: 0, y: 1 }; p.view = { x: 0, y: 0, z: 1 };
await espera(6);
confere('Coleira: nada rápido na lava', pega((x) => x[0] === 'knock' && x[1] === 'minecraft:player').length > 0);
BLOCKS.delete(`0,65,0`); p.mov = undefined;
p.equip.Offhand = undefined;
await espera(4);
confere('tirou a Coleira: perde a resistência ao fogo', !p.effects.some((x) => x[0] === 'fire_resistance'));
p.equip.Head = new ItemStack('olimpo:elmo_hades');
await espera(10);
confere('Elmo sem agachar: nada acontece', !p.hasTag('olimpo_sombra'));
p.isSneaking = true;
await espera(12);
confere('Elmo agachado: fica invisível', p.effects.some((x) => x[0] === 'invisibility') && p.hasTag('olimpo_sombra'));
p.isSneaking = false;
await espera(4);
confere('levantou: aparece de novo', !p.hasTag('olimpo_sombra') && !p.effects.some((x) => x[0] === 'invisibility'));
p.equip.Head = new ItemStack('olimpo:coroa_submundo');
await espera(12);
confere('Coroa: visão no escuro', p.effects.some((x) => x[0] === 'night_vision') && p.hasTag('olimpo_coroa'));
const morto = new Entity('olimpo:guerreiro_tartaro', { x: 1, y: 65, z: 1 }, dim); morto.families = ['undead', 'monster', 'mob'];
const vivo = new Entity('olimpo:centauro', { x: 1, y: 65, z: 1 }, dim); vivo.families = ['monster', 'mob'];
let h1 = { hurtEntity: p, damage: 5, damageSource: { cause: 'entityAttack', damagingEntity: morto }, cancel: false };
world.beforeEvents.entityHurt.fire(h1);
let h2 = { hurtEntity: p, damage: 5, damageSource: { cause: 'entityAttack', damagingEntity: vivo }, cancel: false };
world.beforeEvents.entityHurt.fire(h2);
confere('Coroa: morto-vivo não machuca', h1.cancel === true);
confere('Coroa: outros monstros ainda machucam', h2.cancel === false);
p.equip.Head = undefined; p.equip.Offhand = new ItemStack('olimpo:coroa_submundo');
await espera(4);
confere('Coroa também funciona na mão esquerda', p.hasTag('olimpo_coroa'));
p.equip.Offhand = undefined;
await espera(4);
confere('tirou a Coroa: perde a visão no escuro', !p.hasTag('olimpo_coroa') && !p.effects.some((x) => x[0] === 'night_vision'));

console.log(`\nresultado: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
