// Lendas do Olimpo — Mochila (ideia do usuário em 21/12; escolhas em NOTAS; prévia aprovada).
// - 3 tamanhos: Pequena (9 espaços), Média (18) e Grande (27). Receita da Pequena na bancada; a Média e a Grande vêm
//   da melhoria: segurando 4 lingotes de ferro (ou de ouro), toque na mochila aberta. Nada se perde.
// - Usar a mochila: ela aparece aberta no chão na sua frente; tocar nela abre a tela (igual baú). A tela do jogo sempre
//   tem 27 espaços: na Pequena e na Média os que sobram ficam com um cadeado ("Espaços com cadeado", escolha do usuário).
// - Fecha e volta para o inventário quando você usa de novo, toca nela agachado, se afasta, morre ou sai do jogo.
// - Os itens ficam guardados na própria mochila (até os encantados e com nome): o que tem dentro vai junto se você der
//   a mochila para alguém. Por dentro: a mochila aberta é uma entidade com inventário; fechada, ela é guardada numa
//   estrutura do mundo (olimpo:mochila_<id>), que guarda os itens inteiros.
// - Agachado + usar: guarda tudo do inventário, menos a barra de baixo. Não perde ao morrer. Só o dono abre.
// - Na segunda mão aparece nas costas; para abrir de lá: agache e pule.
// - Tela reserva (2.5.1): se a tela de baú do jogo não abrir ao tocar, aparece um menu para guardar e tirar os itens.
import { world, system, ItemStack, ItemLockMode, EquipmentSlot, StructureSaveMode, InputButton, ButtonState, GameMode } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { titulo } from './tela.js';

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }

export const TAMANHOS = ['pequena', 'media', 'grande'];
export const ESPACOS = { pequena: 9, media: 18, grande: 27 };
export const NOME = { pequena: 'Mochila Pequena', media: 'Mochila Média', grande: 'Mochila Grande' };
export const ENT = 'olimpo:mochila_aberta';
export const CADEADO = 'olimpo:espaco_trancado';
export const P_ID = 'olimpo:mochila_id';
export const P_USADOS = 'olimpo:mochila_usados';
export const KEY_ABERTAS = 'olimpo:mochilas_abertas';
/** a mochila fecha sozinha quando o dono fica mais longe que isto (blocos) */
export const LONGE = 7;
/** melhoria: o que segurar (4 lingotes) para passar de um tamanho para o outro */
export const MELHORA = { pequena: { metal: 'minecraft:iron_ingot', vira: 'media' }, media: { metal: 'minecraft:gold_ingot', vira: 'grande' } };
const QTD_METAL = 4;
const AREA_LONGE = 'olimpo_mochila';

/** @param {string | undefined} typeId */
export function tamanhoDe(typeId) {
  if (!typeId || !typeId.startsWith('olimpo:mochila_')) return undefined;
  const t = typeId.slice(15);
  return TAMANHOS.includes(t) ? t : undefined;
}
/** @param {ItemStack | undefined} it */
export const ehMochila = (it) => !!it && !!tamanhoDe(it.typeId);
/** @param {ItemStack} it @returns {string | undefined} */
export const idDe = (it) => { const v = safe(() => it.getDynamicProperty(P_ID)); return typeof v === 'string' ? v : undefined; };
const tagDe = (id) => 'mochila_' + id;
const nomeEstrutura = (id) => 'olimpo:mochila_' + id;
const valid = (e) => !!e && safe(() => e.isValid) === true;

// ------------------------------------------------------------------ mochilas abertas (guardadas no mundo)
/**
 * @typedef {{ id: string, dono: string, nome: string, dim: string, pos: { x: number, y: number, z: number }, t: string,
 *   desde: number, esconder?: boolean, fechando?: boolean, longe?: number, pronta?: boolean, ent?: any }} Aberta
 */
/** @type {Map<string, Aberta>} */
export const ABERTAS = new Map();
let carregou = false;

function salvarAbertas() {
  const lista = [...ABERTAS.values()].map(({ ent, fechando, ...r }) => r);
  safe(() => world.setDynamicProperty(KEY_ABERTAS, lista.length ? JSON.stringify(lista) : undefined));
}
function carregarAbertas() {
  if (carregou) return;
  carregou = true;
  const txt = safe(() => world.getDynamicProperty(KEY_ABERTAS));
  if (typeof txt !== 'string') return;
  for (const r of safe(() => JSON.parse(txt)) ?? []) if (r && r.id) ABERTAS.set(r.id, { ...r, longe: undefined });
}

/** a entidade da mochila aberta (se o pedaço do mundo onde ela está estiver carregado) @param {Aberta} rec */
function acharEnt(rec) {
  if (valid(rec.ent)) return rec.ent;
  const dim = safe(() => world.getDimension(rec.dim));
  const l = (dim && safe(() => dim.getEntities({ type: ENT, tags: [tagDe(rec.id)] }))) || [];
  rec.ent = l[0];
  return rec.ent;
}
/** @param {any} ent @returns {string | undefined} */
function idDaEnt(ent) {
  const tag = (safe(() => ent.getTags()) ?? []).find((t) => t.startsWith('mochila_'));
  return tag ? tag.slice(8) : undefined;
}
const containerDe = (ent) => safe(() => ent.getComponent('minecraft:inventory').container);

// ------------------------------------------------------------------ o item da mochila
const invDe = (p) => safe(() => p.getComponent('minecraft:inventory').container);
const equipDe = (p) => safe(() => p.getComponent('minecraft:equippable'));

/** dá um número para a mochila (o que tem dentro fica ligado a ele) e faz ela não cair quando morre @param {ItemStack} it */
export function prepararItem(it) {
  let novo = false;
  if (!idDe(it)) { it.setDynamicProperty(P_ID, system.currentTick.toString(36) + '_' + Math.floor(Math.random() * 2176782336).toString(36)); novo = true; }
  if (!it.keepOnDeath) { it.keepOnDeath = true; novo = true; }
  if (novo) escreverLore(it, false);
  return novo;
}
/** @param {ItemStack} it @param {boolean} aberta */
function escreverLore(it, aberta) {
  const t = tamanhoDe(it.typeId);
  const usados = Number(safe(() => it.getDynamicProperty(P_USADOS)) ?? 0);
  const L = [`§7${usados} de ${ESPACOS[t]} espaços usados`];
  L.push(aberta ? '§eAberta no chão: use de novo para fechar' : '§8Usar: abre no chão · agachado: guarda tudo');
  if (MELHORA[t]) L.push(`§8Melhora: 4 lingotes de ${t === 'pequena' ? 'ferro' : 'ouro'} na mochila aberta`);
  safe(() => it.setLore(L));
}

/** onde está a mochila com este número no jogador @returns {{ onde: number | 'off', it: ItemStack } | undefined} */
function acharItem(p, id) {
  const inv = invDe(p);
  if (inv) for (let i = 0; i < inv.size; i++) {
    const it = inv.getItem(i);
    if (ehMochila(it) && idDe(it) === id) return { onde: i, it };
  }
  const off = safe(() => equipDe(p).getEquipment(EquipmentSlot.Offhand));
  if (ehMochila(off) && idDe(off) === id) return { onde: 'off', it: off };
  return undefined;
}
function porItem(p, onde, it) {
  if (onde === 'off') safe(() => equipDe(p).setEquipment(EquipmentSlot.Offhand, it));
  else safe(() => invDe(p).setItem(onde, it));
}
/** depois de fechar: solta a mochila (pode mexer de novo) e escreve quantos espaços estão usados */
function destravar(id, usados) {
  for (const p of world.getAllPlayers()) {
    const f = acharItem(p, id);
    if (!f) continue;
    if (usados !== undefined) safe(() => f.it.setDynamicProperty(P_USADOS, usados));
    f.it.lockMode = ItemLockMode.none;
    escreverLore(f.it, false);
    porItem(p, f.onde, f.it);
  }
}

// ------------------------------------------------------------------ o cadeado (espaços que a mochila ainda não tem)
function cadeado() {
  const it = new ItemStack(CADEADO, 1);
  it.lockMode = ItemLockMode.slot;
  safe(() => it.setLore(['§8Este espaço abre quando a mochila', '§8crescer (4 lingotes de ferro ou de ouro)']));
  return it;
}

/** conta os espaços usados (sem os cadeados) */
function contar(c) {
  let n = 0;
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId !== CADEADO) n++; }
  return n;
}

/** devolve um item ao jogador (ou no chão, se não couber) */
function devolver(p, it, onde) {
  const sobra = p ? safe(() => invDe(p).addItem(it)) : it;
  if (sobra) safe(() => (p ? p.dimension : onde.dimension).spawnItem(sobra, p ? p.location : onde.location));
}

/** arruma a mochila aberta: cadeados no lugar certo e nada de mochila dentro de mochila @param {Aberta} rec */
function arrumar(ent, rec, p) {
  const c = containerDe(ent);
  if (!c) return;
  const cap = ESPACOS[rec.t];
  const soltos = [];
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i);
    if (i >= cap) {
      if (it && it.typeId === CADEADO) continue;
      if (it) soltos.push(it);
      c.setItem(i, cadeado());
    } else if (it && it.typeId === CADEADO) {
      c.setItem(i, undefined);
    } else if (ehMochila(it)) {
      c.setItem(i, undefined);
      devolver(p, it, ent);
      if (p) safe(() => p.onScreenDisplay.setActionBar('§cNão dá para guardar uma mochila dentro da outra.'));
    }
  }
  // o que foi parar num espaço trancado volta para um espaço livre (ou para o dono)
  for (const it of soltos) {
    let guardou = false;
    for (let i = 0; i < cap && !guardou; i++) if (!c.getItem(i)) { c.setItem(i, it); guardou = true; }
    if (!guardou) devolver(p, it, ent);
  }
}

/** apaga cadeados que saíram da mochila (inventário, segunda mão, cursor e no chão) */
function limparCadeados(p) {
  const inv = invDe(p);
  if (inv) for (let i = 0; i < inv.size; i++) { const it = inv.getItem(i); if (it && it.typeId === CADEADO) inv.setItem(i, undefined); }
  const off = safe(() => equipDe(p).getEquipment(EquipmentSlot.Offhand));
  if (off && off.typeId === CADEADO) safe(() => equipDe(p).setEquipment(EquipmentSlot.Offhand, undefined));
  const cur = safe(() => p.getComponent('minecraft:cursor_inventory'));
  if (cur && safe(() => cur.item?.typeId) === CADEADO) safe(() => cur.clear());
  for (const e of safe(() => p.dimension.getEntities({ type: 'minecraft:item', location: p.location, maxDistance: 12 })) ?? []) {
    if (safe(() => e.getComponent('minecraft:item').itemStack.typeId) === CADEADO) safe(() => e.remove());
  }
}

// ------------------------------------------------------------------ abrir
const PASSA = /air|grass|fern|flower|dandelion|poppy|tulip|orchid|allium|bluet|daisy|cornflower|lily|rose|bush|sapling|snow_layer|vine|carpet|torch|button|pressure_plate|rail|sign|leaf_litter|petals|dead_bush|seagrass|water/;
function livre(dim, x, y, z) {
  const b = safe(() => dim.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }));
  return !!b && (safe(() => b.isAir) || safe(() => b.isLiquid) || PASSA.test(b.typeId));
}
/** um lugar no chão, 1,6 bloco na frente do jogador (ou onde ele está, se a frente for parede) */
function lugarNaFrente(p) {
  const L = p.location;
  const d = safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const n = Math.hypot(d.x, d.z) || 1;
  const x = L.x + (d.x / n) * 1.6, z = L.z + (d.z / n) * 1.6;
  if (livre(p.dimension, x, L.y, z) && livre(p.dimension, x, L.y + 0.8, z)) return { x, y: L.y, z };
  return { x: L.x, y: L.y, z: L.z };
}
/** lugar escondido no alto (mesma coluna): onde a mochila é guardada e de onde ela volta */
function alto(dim, x, z) {
  const max = safe(() => dim.heightRange.max) ?? 320;
  return { x: Math.floor(x) + 0.5, y: max - 1.5, z: Math.floor(z) + 0.5, base: { x: Math.floor(x), y: max - 5, z: Math.floor(z) }, topo: { x: Math.floor(x), y: max - 1, z: Math.floor(z) } };
}

/** mochilas guardadas antes da 2.5.1 têm o baú com a opção que impedia abrir: passa tudo para uma nova */
const TAG_NOVA = 'mochila2';
function renovar(ent, rec) {
  if (safe(() => ent.hasTag(TAG_NOVA))) return ent;
  const de = containerDe(ent);
  const nova = safe(() => ent.dimension.spawnEntity(ENT, ent.location)), para = nova && containerDe(nova);
  if (!de || !para) { if (nova) safe(() => nova.remove()); return ent; }
  for (let i = 0; i < de.size; i++) { const it = de.getItem(i); if (it) { para.setItem(i, it); de.setItem(i, undefined); } }
  safe(() => nova.addTag(TAG_NOVA));
  safe(() => ent.remove());
  return nova;
}

/** põe a entidade no lugar, com o tamanho certo @param {Aberta} rec */
function prepararEnt(velha, rec) {
  const ent = renovar(velha, rec);
  rec.ent = ent;
  safe(() => ent.addTag(tagDe(rec.id)));
  safe(() => ent.setProperty('olimpo:tamanho', TAMANHOS.indexOf(rec.t)));
  safe(() => { ent.nameTag = ''; });   // sem nome flutuando: de perto ele cobria a tela
  safe(() => ent.teleport(rec.pos));
  arrumar(ent, rec, world.getEntity ? safe(() => world.getEntity(rec.dono)) : undefined);
}

/**
 * Abre a mochila: ela aparece aberta no chão (ou escondida no alto, para "guardar tudo" sem abrir na frente).
 * @param {import('@minecraft/server').Player} p @param {number | 'off'} onde @param {ItemStack} it
 */
export function abrir(p, onde, it, esconder = false) {
  carregarAbertas();
  prepararItem(it);
  const id = idDe(it), t = tamanhoDe(it.typeId);
  if (!id || !t || ABERTAS.has(id)) return undefined;
  const dim = p.dimension;
  const pos = esconder ? alto(dim, p.location.x, p.location.z) : lugarNaFrente(p);
  /** @type {Aberta} */
  const rec = { id, dono: p.id, nome: p.name, dim: dim.id, pos: { x: pos.x, y: pos.y, z: pos.z }, t, desde: system.currentTick, esconder };
  // primeiro marca como aberta: assim ela nunca é tirada da estrutura duas vezes
  ABERTAS.set(id, rec);
  salvarAbertas();
  const est = safe(() => world.structureManager.get(nomeEstrutura(id)));
  let ent;
  if (est) {
    const bl = { x: Math.floor(pos.x), y: Math.floor(pos.y) - (esconder ? 3 : 0), z: Math.floor(pos.z) };
    safe(() => world.structureManager.place(est, dim, bl, { includeBlocks: false, includeEntities: true }));
    ent = acharEnt(rec);
  } else {
    ent = safe(() => dim.spawnEntity(ENT, rec.pos));
    if (ent) safe(() => ent.addTag(TAG_NOVA));
  }
  if (ent) prepararEnt(ent, rec);
  // a mochila fica presa no lugar enquanto está aberta (e mostra isso no texto dela)
  it.lockMode = ItemLockMode.slot;
  escreverLore(it, true);
  porItem(p, onde, it);
  if (!esconder) {
    safe(() => dim.playSound('armor.equip_leather', rec.pos, { volume: 1, pitch: 0.9 }));
    safe(() => p.onScreenDisplay.setActionBar(`§6${NOME[t]} §faberta: toque nela para mexer · agachado + toque: pega de volta`));
  }
  return rec;
}

/** espera a mochila aparecer (a estrutura pode demorar um tique) e faz fn com ela */
function quandoPronta(rec, fn, tentativas = 10) {
  const ent = acharEnt(rec);
  if (ent) { if (!valid(rec.ent) || rec.ent !== ent || !rec.pronta) { prepararEnt(ent, rec); rec.pronta = true; } fn(rec.ent); return; }
  if (tentativas <= 0) return;
  system.runTimeout(() => quandoPronta(rec, fn, tentativas - 1), 1);
}

// ------------------------------------------------------------------ fechar
let salvando = false;

/** fecha a mochila: guarda o que tem dentro (estrutura no alto da mesma coluna), tira do chão e solta o item */
export function fechar(id) {
  const rec = ABERTAS.get(id);
  if (!rec || rec.fechando) return;
  const ent = acharEnt(rec);
  if (!ent) { buscarDeLonge(rec); return; }
  if (salvando) { system.runTimeout(() => fechar(id), 3); return; }
  salvando = true;
  rec.fechando = true;
  const dono = safe(() => world.getEntity(rec.dono));
  arrumar(ent, rec, dono);
  const usados = contar(containerDe(ent));
  const dim = ent.dimension, antes = { ...ent.location };
  const A = alto(dim, antes.x, antes.z);
  if (!rec.esconder) safe(() => dim.playSound('armor.equip_leather', antes, { volume: 1, pitch: 1.1 }));
  safe(() => ent.teleport({ x: A.x, y: A.y, z: A.z }));
  system.runTimeout(() => {
    const ok = safe(() => {
      const nome = nomeEstrutura(id);
      safe(() => world.structureManager.delete(nome));
      world.structureManager.createFromWorld(nome, dim, A.base, A.topo, { includeBlocks: false, includeEntities: true, saveMode: StructureSaveMode.World });
      return true;
    });
    salvando = false;
    if (!ok) {
      // não deu para guardar: a mochila volta para o chão (nada se perde) e tenta de novo depois
      rec.fechando = false;
      safe(() => ent.teleport(antes));
      return;
    }
    safe(() => ent.remove());
    ABERTAS.delete(id);
    salvarAbertas();
    destravar(id, usados);
    if (rec.longe !== undefined) soltarLonge();
  }, 2);
}

/** a mochila ficou num lugar que não está carregado (o dono foi para longe de repente): carrega aquele lugar e fecha */
let buscando;
function soltarLonge() {
  safe(() => { const t = world.tickingAreaManager; if (t.hasTickingArea(AREA_LONGE)) t.removeTickingArea(AREA_LONGE); });
  buscando = undefined;
}
function buscarDeLonge(rec) {
  const dim = safe(() => world.getDimension(rec.dim));
  if (!dim) return;
  const carregado = !!safe(() => dim.getBlock({ x: Math.floor(rec.pos.x), y: Math.floor(rec.pos.y), z: Math.floor(rec.pos.z) }));
  if (carregado && (rec.pronta || system.currentTick - rec.desde > 40)) {
    // o lugar está carregado e a mochila não está lá: ela sumiu (comando /kill...). Volta como estava da última vez.
    ABERTAS.delete(rec.id);
    salvarAbertas();
    destravar(rec.id, undefined);
    return;
  }
  if (carregado) return;   // acabou de abrir: espera ela aparecer
  if (buscando && buscando !== rec.id) return;   // uma de cada vez
  if (rec.longe === undefined) {
    buscando = rec.id;
    rec.longe = system.currentTick;
    const x = Math.floor(rec.pos.x), z = Math.floor(rec.pos.z);
    safe(() => {
      const t = world.tickingAreaManager;
      if (t.hasTickingArea(AREA_LONGE)) t.removeTickingArea(AREA_LONGE);
      t.createTickingArea(AREA_LONGE, { dimension: dim, from: { x, y: 0, z }, to: { x, y: 0, z } }).catch(() => {});
    });
  } else if (system.currentTick - rec.longe > 400) {
    // não carregou em 20 s: desiste por agora (tenta de novo mais tarde)
    soltarLonge();
    rec.longe = undefined;
  }
}

// ------------------------------------------------------------------ guardar tudo (agachado + usar)
/** passa tudo do inventário (menos a barra de baixo) para a mochila */
function guardarTudo(p, ent, rec) {
  const c = containerDe(ent), inv = invDe(p);
  if (!c || !inv) return;
  arrumar(ent, rec, p);
  let n = 0;
  for (let i = 9; i < inv.size; i++) {
    const it = inv.getItem(i);
    if (!it || ehMochila(it) || it.typeId === CADEADO || it.lockMode !== ItemLockMode.none) continue;
    const sobra = c.addItem(it);
    if (sobra && sobra.amount === it.amount) continue;
    inv.setItem(i, sobra);
    n++;
  }
  const usados = contar(c), cap = ESPACOS[rec.t];
  const cheia = usados >= cap ? ' §e(cheia!)' : '';
  safe(() => p.onScreenDisplay.setActionBar(n
    ? `§aGuardou ${n} ${n === 1 ? 'item' : 'itens'} na ${NOME[rec.t]} §7(${usados} de ${cap} espaços usados)${cheia}`
    : `§7Nada para guardar (a barra de baixo fica com você) · ${usados} de ${cap} espaços usados`));
  if (n) safe(() => p.dimension.playSound('armor.equip_leather', p.location, { volume: 0.8, pitch: 1.3 }));
}

// ------------------------------------------------------------------ usar
const espera = new Map();

/** usar a mochila que está na mão (ou na segunda mão, pelas costas) @param {import('@minecraft/server').Player} p */
export function usar(p, costas = false) {
  carregarAbertas();
  if ((espera.get(p.id) ?? 0) > system.currentTick) return;
  espera.set(p.id, system.currentTick + 8);
  let onde, it;
  if (costas) { onde = 'off'; it = safe(() => equipDe(p).getEquipment(EquipmentSlot.Offhand)); }
  else { onde = p.selectedSlotIndex; it = safe(() => invDe(p).getItem(onde)); }
  if (!ehMochila(it)) return;
  if (prepararItem(it)) porItem(p, onde, it);
  const id = idDe(it);
  const rec = id ? ABERTAS.get(id) : undefined;
  if (rec) {
    if (p.isSneaking && !costas) { const ent = acharEnt(rec); if (ent && rec.dono === p.id) { guardarTudo(p, ent, rec); return; } }
    fechar(id);
    return;
  }
  if (p.isSneaking && !costas) {
    // fechada: abre escondida, guarda e fecha de novo
    const r = abrir(p, onde, it, true);
    if (r) quandoPronta(r, (ent) => { guardarTudo(p, ent, r); fechar(r.id); });
    return;
  }
  const r = abrir(p, onde, it);
  if (r) quandoPronta(r, () => {});
}

// ------------------------------------------------------------------ melhorar (4 lingotes na mochila aberta)
/** @param {import('@minecraft/server').Player} p @param {Aberta} rec */
function melhorar(p, rec, ent) {
  const m = MELHORA[rec.t];
  if (!m) return;
  const inv = invDe(p), s = p.selectedSlotIndex;
  const mao = inv && inv.getItem(s);
  if (!mao || mao.typeId !== m.metal || mao.amount < QTD_METAL) return;
  const f = acharItem(p, rec.id);
  if (!f) return;
  const antes = rec.t;
  // gasta os lingotes (no criativo também, para ficar igual)
  if (mao.amount === QTD_METAL) inv.setItem(s, undefined);
  else { mao.amount -= QTD_METAL; inv.setItem(s, mao); }
  rec.t = m.vira;
  salvarAbertas();
  // o item vira a mochila maior, com o mesmo número (o que tem dentro continua ligado a ela)
  const novo = new ItemStack('olimpo:mochila_' + m.vira, 1);
  for (const k of safe(() => f.it.getDynamicPropertyIds()) ?? [P_ID, P_USADOS]) safe(() => novo.setDynamicProperty(k, f.it.getDynamicProperty(k)));
  novo.keepOnDeath = true;
  novo.lockMode = ItemLockMode.slot;
  if (f.it.nameTag) novo.nameTag = f.it.nameTag;
  escreverLore(novo, true);
  porItem(p, f.onde, novo);
  safe(() => ent.setProperty('olimpo:tamanho', TAMANHOS.indexOf(m.vira)));
  arrumar(ent, rec, p);
  titulo(p, '§6A mochila cresceu!', { subtitle: `§f${NOME[antes]} → ${NOME[m.vira]}: ${ESPACOS[m.vira]} espaços (nada se perdeu)`, stayDuration: 60 });
  safe(() => p.dimension.playSound('random.anvil_use', ent.location, { volume: 0.7, pitch: 1.2 }));
  safe(() => p.dimension.playSound('random.levelup', ent.location, { volume: 0.6, pitch: 1.4 }));
  for (let i = 0; i < 8; i++) safe(() => p.dimension.spawnParticle('minecraft:villager_happy', { x: ent.location.x + Math.random() - 0.5, y: ent.location.y + 0.4 + Math.random() * 0.6, z: ent.location.z + Math.random() - 0.5 }));
}

// tocar na mochila aberta: só o dono abre; agachado pega de volta; com lingotes, melhora
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
  const ent = ev.target;
  if (!ent || ent.typeId !== ENT) return;
  carregarAbertas();
  const p = ev.player;
  const id = idDaEnt(ent);
  const rec = id ? ABERTAS.get(id) : undefined;
  if (!rec) { ev.cancel = true; system.run(() => fecharSobrando(ent)); return; }
  if (rec.fechando) { ev.cancel = true; return; }
  if (rec.dono !== p.id) {
    ev.cancel = true;
    system.run(() => safe(() => p.onScreenDisplay.setActionBar(`§cEsta mochila é de ${rec.nome}. Só o dono dela pode abrir.`)));
    return;
  }
  if (p.isSneaking) { ev.cancel = true; system.run(() => fechar(id)); return; }
  if (tocarComMetal(p, rec, ent, ev.itemStack)) { ev.cancel = true; return; }
  // abre a tela de baú normalmente; se ela não abrir em meio segundo, vem o menu reserva
  const t = system.currentTick;
  system.runTimeout(() => { if ((BAU.get(p.id) ?? -1) < t) menuReserva(p, id); }, 10);
});

/** segurando lingote: melhora a mochila (ou explica o que falta). Volta true se cuidou do toque. */
function tocarComMetal(p, rec, ent, mao) {
  const metal = mao && (mao.typeId === 'minecraft:iron_ingot' || mao.typeId === 'minecraft:gold_ingot') ? mao.typeId : undefined;
  if (!metal || rec.t === 'grande') return false;
  const m = MELHORA[rec.t];
  let aviso;
  if (metal !== m.metal) aviso = rec.t === 'pequena' ? '§ePrimeiro melhore com 4 lingotes de ferro (vira a Média).' : '§ePara virar a Grande, use 4 lingotes de ouro.';
  else if (mao.amount < QTD_METAL) aviso = `§eSegure ${QTD_METAL} lingotes de ${rec.t === 'pequena' ? 'ferro' : 'ouro'} (você tem ${mao.amount}).`;
  system.run(() => { if (aviso) safe(() => p.onScreenDisplay.setActionBar(aviso)); else melhorar(p, rec, ent); });
  return true;
}

// ------------------------------------------------------------------ tela reserva (menu), se a tela de baú não abrir
/** @type {Map<string, number>} jogador -> último tique em que a tela de baú da mochila abriu */
const BAU = new Map();
safe(() => world.afterEvents.entityContainerOpened.subscribe((ev) => {
  if (safe(() => ev.entity.typeId) !== ENT) return;
  const q = safe(() => ev.openSource.entity);
  if (q) BAU.set(q.id, system.currentTick);
}));

// no celular, quando o jogo não oferece o botão de abrir, o toque vale como uma pancada: a mochila entende do mesmo jeito
world.afterEvents.entityHitEntity.subscribe((ev) => {
  const p = /** @type {import('@minecraft/server').Player} */ (ev.damagingEntity), ent = ev.hitEntity;
  if (safe(() => ent.typeId) !== ENT || safe(() => p.typeId) !== 'minecraft:player') return;
  carregarAbertas();
  const id = idDaEnt(ent), rec = id ? ABERTAS.get(id) : undefined;
  if (!rec || rec.fechando) return;
  if (rec.dono !== p.id) { safe(() => p.onScreenDisplay.setActionBar(`§cEsta mochila é de ${rec.nome}. Só o dono dela pode abrir.`)); return; }
  if (p.isSneaking) { fechar(id); return; }
  if (tocarComMetal(p, rec, ent, safe(() => invDe(p).getItem(p.selectedSlotIndex)))) return;
  if (!BAU.has(p.id)) menuReserva(p, id);   // se a tela de baú já funcionou para a pessoa, bater não abre nada
});

/** @type {Set<string>} */
const NO_MENU = new Set();
const nomeItem = (it) => (it.nameTag ? { text: it.nameTag } : { translate: it.localizationKey });
/** Menu com o que tem dentro: tocar num item tira; também guarda o que está na mão ou a bolsa toda. */
export async function menuReserva(p, id) {
  if (NO_MENU.has(p.id)) return;
  NO_MENU.add(p.id);
  try {
    for (let volta = 0; volta < 200; volta++) {
      const rec = ABERTAS.get(id), ent = rec && !rec.fechando && valid(p) ? acharEnt(rec) : undefined;
      const c = ent && containerDe(ent), inv = c && invDe(p);
      if (!inv) return;
      const naMao = inv.getItem(p.selectedSlotIndex), podeMao = !!naMao && !ehMochila(naMao) && naMao.typeId !== CADEADO && naMao.lockMode === ItemLockMode.none;
      const lista = [];
      for (let i = 0; i < ESPACOS[rec.t]; i++) { const it = c.getItem(i); if (it && it.typeId !== CADEADO) lista.push({ i, tipo: it.typeId, n: it.amount, it }); }
      const f = new ActionFormData().title(NOME[rec.t]).body(`§f${lista.length} de ${ESPACOS[rec.t]} espaços usados.\n${lista.length ? '§7Toque num item da lista para tirar.' : '§7Está vazia.'}`);
      const faz = [];
      if (podeMao) { f.button({ rawtext: [{ text: '§2Guardar o que está na mão§r\n' }, nomeItem(naMao), { text: ` x${naMao.amount}` }] }); faz.push('mao'); }
      f.button('§2Guardar tudo da bolsa§r\n(a barra de baixo fica com você)'); faz.push('tudo');
      if (lista.length) { f.button('§4Tirar tudo'); faz.push('tirar'); }
      for (const o of lista) { f.button({ rawtext: [{ text: 'Tirar: ' }, nomeItem(o.it), { text: ` x${o.n}` }] }); faz.push(o); }
      f.button('Fechar a mochila'); faz.push('fechar');
      const r = await f.show(p);
      if (r.canceled || r.selection === undefined || !valid(p)) return;
      const agora = ABERTAS.get(id), o = faz[r.selection];
      if (!agora || agora.fechando || !valid(ent)) return;   // a mochila fechou enquanto o menu estava aberto
      if (o === 'fechar') { fechar(id); return; }
      if (o === 'tudo') guardarTudo(p, ent, agora);
      else if (o === 'mao') guardarDaMao(p, c);
      else for (const x of o === 'tirar' ? lista : [o]) if (!tirar(p, c, x)) break;
    }
  } finally { NO_MENU.delete(p.id); }
}
function guardarDaMao(p, c) {
  const inv = invDe(p), s = p.selectedSlotIndex, it = inv.getItem(s);
  if (!it || ehMochila(it) || it.typeId === CADEADO || it.lockMode !== ItemLockMode.none) return;
  const sobra = c.addItem(it);
  inv.setItem(s, sobra);
  safe(() => p.onScreenDisplay.setActionBar(sobra ? '§eA mochila está cheia.' : '§aGuardado na mochila.'));
}
/** tira um item (só se ainda for o mesmo que estava na lista); volta false se a bolsa encheu */
function tirar(p, c, x) {
  const it = c.getItem(x.i);
  if (!it || it.typeId !== x.tipo || it.amount !== x.n) return true;
  const sobra = invDe(p).addItem(it);
  c.setItem(x.i, sobra);
  if (sobra) safe(() => p.onScreenDisplay.setActionBar('§eSua bolsa está cheia.'));
  return !sobra;
}

/** mochila aberta que ninguém está usando (o mundo fechou com ela aberta): guarda e tira do chão */
function fecharSobrando(ent) {
  const id = idDaEnt(ent);
  if (!id || !valid(ent)) return;
  if (!ABERTAS.has(id)) {
    const t = TAMANHOS[Number(safe(() => ent.getProperty('olimpo:tamanho')) ?? 0)] ?? 'pequena';
    ABERTAS.set(id, { id, dono: '', nome: '', dim: ent.dimension.id, pos: { ...ent.location }, t, desde: system.currentTick, ent });
  }
  fechar(id);
}

// ------------------------------------------------------------------ registro, costas e vigia
system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:mochila', {
    onUse(e) { const p = e.source; system.run(() => safe(() => usar(p))); },
  });
});

// na segunda mão (nas costas): agache e pule para abrir (ou fechar)
const agachou = new Map();
world.afterEvents.playerButtonInput.subscribe((ev) => {
  const p = ev.player;
  if (ev.newButtonState !== ButtonState.Pressed) return;
  if (ev.button === InputButton.Sneak) { agachou.set(p.id, system.currentTick); return; }
  if (ev.button !== InputButton.Jump) return;
  if (!p.isSneaking && system.currentTick - (agachou.get(p.id) ?? -99) > 10) return;
  const off = safe(() => equipDe(p).getEquipment(EquipmentSlot.Offhand));
  if (!ehMochila(off)) return;
  system.run(() => safe(() => usar(p, true)));
});

world.afterEvents.entityDie.subscribe((ev) => {
  const e = ev.deadEntity;
  if (!e || e.typeId !== 'minecraft:player') return;
  for (const rec of ABERTAS.values()) if (rec.dono === e.id) fechar(rec.id);
});
world.afterEvents.playerLeave.subscribe((ev) => {
  for (const rec of ABERTAS.values()) if (rec.dono === ev.playerId) fechar(rec.id);
});

let tick = 0;
system.runInterval(() => {
  tick++;
  carregarAbertas();
  for (const rec of [...ABERTAS.values()]) {
    if (rec.fechando) continue;
    const ent = acharEnt(rec);
    if (ent && !rec.pronta) { prepararEnt(ent, rec); rec.pronta = true; }
    const dono = safe(() => world.getEntity(rec.dono));
    if (!ent) { if (!dono || rec.pronta || rec.longe !== undefined || system.currentTick - rec.desde > 40) buscarDeLonge(rec); continue; }
    const longe = !valid(dono) || dono.dimension.id !== ent.dimension.id
      || Math.hypot(dono.location.x - ent.location.x, dono.location.y - ent.location.y, dono.location.z - ent.location.z) > LONGE;
    if (longe) { fechar(rec.id); continue; }
    arrumar(ent, rec, dono);
  }
  const players = world.getAllPlayers();
  if (ABERTAS.size) for (const p of players) limparCadeados(p);
  if (tick % 4 === 0) {
    // mochilas presas sem estarem abertas (o mundo fechou no meio): solta; mochilas no chão sem dono: guarda
    for (const p of players) {
      const inv = invDe(p);
      const vistos = [];
      if (inv) for (let i = 0; i < inv.size; i++) vistos.push([i, inv.getItem(i)]);
      vistos.push(['off', safe(() => equipDe(p).getEquipment(EquipmentSlot.Offhand))]);
      for (const [onde, it] of vistos) {
        if (!ehMochila(it)) continue;
        const id = idDe(it);
        if (it.lockMode !== ItemLockMode.none && (!id || !ABERTAS.has(id))) { it.lockMode = ItemLockMode.none; escreverLore(it, false); porItem(p, onde, it); }
        else if (!id || !it.keepOnDeath) { prepararItem(it); porItem(p, onde, it); }
      }
    }
    for (const nome of ['overworld', 'nether', 'the_end']) {
      const dim = safe(() => world.getDimension(nome));
      for (const e of (dim && safe(() => dim.getEntities({ type: ENT }))) || []) {
        const id = idDaEnt(e);
        if (!id) { safe(() => e.remove()); continue; }   // mochila sem número (chamada por comando): não guarda nada
        if (!ABERTAS.has(id)) fecharSobrando(e);
      }
    }
  }
}, 10);
