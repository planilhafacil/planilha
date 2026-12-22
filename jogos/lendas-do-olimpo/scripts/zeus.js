// Lendas do Olimpo — Etapa 4: Zeus, o rei dos deuses (o último dos Três Grandes).
// - Depois que alguém vence Hades, o céu se abre no End: quando um jogador chega perto da ilha do dragão, Zeus fulmina
//   o Dragão do Fim com um raio gigante (se ele ainda estiver vivo), as torres de obsidiana viram colunas de mármore e
//   o Templo de Zeus aparece na ilha, guardado pela Águia de Zeus.
// - Águia de Zeus (guardiã, só uma vez por mundo): Rasante (mergulha, agarra e sobe; 3 golpes nela e você se solta;
//   ela só solta em cima do chão), Ventania (as asas empurram para longe) e Penas de Raio. Vencida, o Altar do Céu
//   abre para sempre e ela deixa o Filhote de Águia (come carne, cresce e vira montaria).
// - Altar do Céu: 8 pérolas do Ender chamam Zeus; lá também se come a Ambrosia e se usam os Selos.
// - Zeus (chefão): Raio Mestre arremessado que volta para a mão, chuva de raios com aviso no chão, corrente de raios
//   que pula de um jogador para outro, Salto (sobe, paira e cai com tudo), Trovão (bate as mãos e joga todo mundo
//   longe) e, com pouca vida, fúria com raios caindo sem parar.
// - Vitórias (só quem dá o último golpe): 3 vitórias dão a Ambrosia, que troca a graça pela de Zeus (sem volta).
//   Com a graça de Zeus cada vitória dá um Selo (armadura ou o Raio Mestre).
// - Graça de Zeus, agachado: Salto do Trovão (pula alto, cai com tudo e solta um anel de raios onde cai).
// - Raio Mestre: o golpe dá choque que pula entre os monstros; usar arremessa o raio, que explode em trovão e volta.
// - Física: tudo com peso (chefões quase não saem do lugar), quedas com impacto, tremor de câmera, sons e partículas.
import { world, system, ItemStack, ItemLockMode, EquipmentSlot, EntityDamageCause, GameMode, BlockVolume } from '@minecraft/server';
import { alvos } from './alvos.js';
import { ActionFormData, MessageFormData } from '@minecraft/server-ui';
import { forcaDoLugar } from './armaduras_deuses.js';
import { arremessar } from './poderes_deuses.js';
import { golpe, somMob } from './fisica.js';
import { chefeEmAtaque } from './combate.js';
import { titulo } from './tela.js';
import { KEY_HADES_VENCIDO } from './hades.js';

const PLAYER = 'minecraft:player';
const KEY_GRACA = 'olimpo:graca';
const END = 'minecraft:the_end';
/** onde fica o altar do Templo de Zeus (JSON {x, y, z}) */
export const KEY_TEMPLO_CEU = 'olimpo:templo_ceu';
/** Zeus já desceu no End (fulminou o dragão) */
export const KEY_ZEUS_CHEGOU = 'olimpo:zeus_chegou';
/** a Águia, guardiã do templo, já foi vencida neste mundo (o Altar do Céu fica aberto para sempre) */
export const KEY_AGUIA_VENCIDA = 'olimpo:aguia_vencida';
/** alguém já venceu Zeus neste mundo */
export const KEY_ZEUS_VENCIDO = 'olimpo:zeus_vencido';
/** vitórias sobre Zeus que contam para a próxima Ambrosia (zera a cada Ambrosia) */
export const KEY_VITORIAS_ZEUS = 'olimpo:vitorias_zeus';
export const KEY_VITORIAS_ZEUS_TOTAL = 'olimpo:vitorias_zeus_total';
/** torres do End que já viraram mármore (JSON com os números das torres) */
export const KEY_TORRES = 'olimpo:torres_marmore';
export const AGUIA = 'olimpo:aguia';
export const ZEUS = 'olimpo:zeus';
export const RAIO_VOADOR = 'olimpo:raio_voador';
export const AMBROSIA = 'olimpo:ambrosia';
export const SELO = 'olimpo:selo_zeus';
export const RAIO_MESTRE = 'olimpo:raio_mestre';
export const FILHOTE = 'olimpo:filhote_aguia';     // o item e o bichinho têm o mesmo nome
export const MONTARIA = 'olimpo:aguia_montaria';
export const MOEDA = 'minecraft:ender_pearl';
export const PRECO_CEU = 8;
export const VITORIAS_AMBROSIA = 3;
export const CD_SALTO = 400;        // 20 s (com a armadura de Zeus: 14 s)
export const CD_RAIO_MESTRE = 120;  // 6 s
/** centro do templo no End: entre o portal de saída e o anel das torres, no meio de duas torres (não tampa a entrada),
 *  com a entrada virada para quem chega da plataforma de obsidiana (+X) */
export const CENTRO_TEMPLO = { x: 21, z: 7 };
const GUARDA = 'olimpo_guarda_ceu';
const DONO = 'olimpo:dono';
const GUERREIRO = 'olimpo:sombra_guerreiro';
/** ordem dos Três Grandes: dá para subir (Poseidon -> Hades -> Zeus), nunca descer */
const ORDEM = { poseidon: 1, hades: 2, zeus: 3 };

/** main.js põe aqui: explicar a graça, trocar a relíquia e as falas dos chefões. */
export const ganchosZeus = { explicar: undefined, novaReliquia: undefined, falar: undefined };

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function title(p, t, subtitle = '', stay = 60) { titulo(p, t, { stayDuration: stay, subtitle }); }
function ehJogador(e) { return safe(() => e.typeId) === PLAYER; }
function graca(p) { const g = safe(() => p.getDynamicProperty(KEY_GRACA)); return typeof g === 'string' ? g : undefined; }
function isCreative(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
function inventory(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
function hp(e) { return /** @type {any} */ (safe(() => e.getComponent('minecraft:health'))); }
function vida(e) { const h = hp(e); return h ? h.currentValue / (h.effectiveMax || 1) : 1; }
function curar(e, n) { const h = hp(e); if (h && h.currentValue > 0 && h.currentValue < h.effectiveMax) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n))); }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
function aliado(e) { return !!safe(() => e.matches({ families: ['olimpo_aliado'] })); }
function tremor(p, forca = 0.2, tempo = 0.3) { safe(() => p.runCommand(`camerashake add @s ${forca} ${tempo} positional`)); }
function ferir(e, n, quem, causa = EntityDamageCause.entityAttack) { safe(() => e.applyDamage(n, quem ? { cause: causa, damagingEntity: quem } : { cause: causa })); }
const agora = () => system.currentTick;
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const dist = (a, b) => len(sub(a, b));
const distH = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => { const l = Math.hypot(a.x, a.z) || 1; return { x: a.x / l, y: 0, z: a.z / l }; };
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const aleat = (a, b) => a + Math.random() * (b - a);
function monstros(dim, loc, r) {
  return (safe(() => dim.getEntities({ location: loc, maxDistance: r, families: ['monster'] })) ?? []).filter((m) => !aliado(m));
}
/** jogadores que podem ser alvo (no criativo ninguém é puxado nem machucado) */
function jogadoresPerto(dim, loc, r) { return (safe(() => dim.getPlayers({ location: loc, maxDistance: r })) ?? []).filter((q) => !isCreative(q)); }
function todosPerto(dim, loc, r) { return safe(() => dim.getPlayers({ location: loc, maxDistance: r })) ?? []; }
function jogador(id) { return world.getAllPlayers().find((q) => q.id === id); }
function tremorEm(dim, loc, r, forca, tempo) {
  for (const q of todosPerto(dim, loc, r)) tremor(q, Math.max(0.05, forca * (1 - dist(q.location, loc) / (r + 1))), tempo);
}
function falar(b, ev, opcoes = {}) { if (ganchosZeus.falar) safe(() => ganchosZeus.falar(b, ev, opcoes)); }
function lerJSON(k) {
  const s = safe(() => world.getDynamicProperty(k));
  return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined;
}
/** Empurrão com direção livre (jogador: knockback; o resto: impulso com peso). */
function empurrar(e, dir, forca, altura) {
  if (!valid(e)) return;
  const d = flat(dir);
  if (ehJogador(e)) { safe(() => e.applyKnockback({ x: d.x * forca, z: d.z * forca }, altura)); return; }
  const peso = chefe(e) ? 0.15 : 1;
  safe(() => e.applyImpulse({ x: d.x * forca * 0.35 * peso, y: altura * peso, z: d.z * forca * 0.35 * peso }));
}
const PASSA = /(air|torch|lantern|vine|carpet|grass$|short_grass|tall_grass|fern|flower|fire|snow_layer|nuvem|lightning_rod|end_rod)/;
function solido(dim, loc) {
  const b = safe(() => dim.getBlock(loc));
  if (!b) return true;
  return !PASSA.test(safe(() => b.typeId) ?? 'air');
}
function aVista(dim, de, para) {
  const v = sub(para, de);
  const d = len(v);
  if (d < 0.5) return true;
  const hit = safe(() => dim.getBlockFromRay(de, norm(v), { maxDistance: d - 0.3, includePassableBlocks: false, includeLiquidBlocks: false }));
  return !hit;
}
/** altura do chão embaixo de um ponto (undefined = vazio, sem chão até 48 blocos para baixo) */
function chaoEmbaixo(dim, loc, max = 48) {
  const hit = safe(() => dim.getBlockFromRay(loc, { x: 0, y: -1, z: 0 }, { maxDistance: max, includePassableBlocks: false, includeLiquidBlocks: true }));
  const b = hit && hit.block;
  return b ? b.y + 1 : undefined;
}
function maisPerto(b, r) {
  let melhor, md = Infinity;
  for (const q of jogadoresPerto(b.dimension, b.location, r)) {
    const d = dist(q.location, b.location);
    if (d < md) { md = d; melhor = q; }
  }
  return melhor ? { p: melhor, d: md } : undefined;
}
/** Uma lista de entidades de um tipo nas três dimensões. */
function listar(tipo) {
  const out = [];
  for (const id of ['overworld', 'nether', 'the_end']) {
    const dim = safe(() => world.getDimension(id));
    for (const e of (dim && safe(() => dim.getEntities({ type: tipo }))) ?? []) if (valid(e)) out.push(e);
  }
  return out;
}

/** @type {Map<string, number>} */
const RECARGA = new Map();
function pronto(p, nome, ticks, texto) {
  const k = p.id + ':' + nome;
  const falta = (RECARGA.get(k) ?? 0) - agora();
  if (falta > 0) { actionbar(p, `§e${texto} descansando... §f${Math.ceil(falta / 20)}s`); return false; }
  RECARGA.set(k, agora() + ticks);
  return true;
}

// ================================================================== raios: o de verdade e o desenhado
/** Raio de verdade (o do jogo: ilumina, troveja e machuca quem estiver em volta). */
function raio(dim, loc) { safe(() => dim.spawnEntity('minecraft:lightning_bolt', loc)); }
/** Faísca desenhada de um ponto a outro, em zigue-zague (não machuca: o dano é do script). */
export function faisca(dim, de, para, grossa = false) {
  const v = sub(para, de);
  const d = len(v);
  const n = Math.max(3, Math.round(d * (grossa ? 3 : 2)));
  const lado = norm({ x: -v.z, y: 0, z: v.x });
  for (let k = 0; k <= n; k++) {
    const f = k / n;
    const zig = k === 0 || k === n ? 0 : (k % 2 ? 1 : -1) * aleat(0.15, grossa ? 0.6 : 0.4);
    const l = add(add(de, mul(v, f)), add(mul(lado, zig), { x: 0, y: aleat(-0.2, 0.2), z: 0 }));
    particle(dim, 'minecraft:electric_spark_particle', l);
    if (grossa && k % 2 === 0) particle(dim, 'minecraft:critical_hit_emitter', l);
  }
}
/** Faíscas em volta de alguém (choque). */
function choqueEm(dim, loc, n = 6) {
  for (let i = 0; i < n; i++) particle(dim, 'minecraft:electric_spark_particle', add(loc, { x: aleat(-0.6, 0.6), y: aleat(0.2, 1.9), z: aleat(-0.6, 0.6) }));
}
/** Anel de aviso no chão (onde um raio vai cair). */
function anelAviso(dim, c, r, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + agora() * 0.1;
    particle(dim, 'minecraft:electric_spark_particle', add(c, { x: Math.cos(a) * r, y: 0.15, z: Math.sin(a) * r }));
  }
}
function somZeus(dim, ev, loc, volume = 1, pitch = 1) { sound(dim, 'mob.olimpo.zeus.' + ev, loc, volume, pitch); }

// ================================================================== o End: Zeus fulmina o dragão e levanta o templo
let chegando = false;
let construindo = false;
let guardaDragaoAte = 0;
/** as 10 torres de obsidiana da ilha do dragão (mesma conta do jogo) */
export function torresDoEnd() {
  const out = [];
  for (let i = 0; i < 10; i++) {
    const a = 2 * (-Math.PI + (Math.PI / 10) * i);
    out.push({ x: Math.floor(42 * Math.cos(a)), z: Math.floor(42 * Math.sin(a)) });
  }
  return out;
}
function jogadoresNoEnd() { return world.getAllPlayers().filter((q) => valid(q) && safe(() => q.dimension.id) === END); }
function dimEnd() { return safe(() => world.getDimension('the_end')); }

/** Altura do chão do templo: a mediana do topo da ilha em volta do centro. */
function alturaDoTemplo(dim) {
  const ys = [];
  for (const [dx, dz] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [8, 8], [-8, 8], [8, -8], [-8, -8]]) {
    const b = safe(() => dim.getTopmostBlock({ x: CENTRO_TEMPLO.x + dx, z: CENTRO_TEMPLO.z + dz }, 120));
    if (b && !b.isAir) ys.push(b.y);
  }
  if (ys.length < 4) return 62;
  ys.sort((a, b) => a - b);
  return ys[Math.floor(ys.length / 2)];
}

/** Constrói o templo aos pouquinhos (um pedaço por vez, sem travar o jogo). 'y' é o piso. */
export function* construirTemploCeu(dim, cx, y, cz) {
  const P = (dx, dy, dz) => ({ x: cx + dx, y: y + dy, z: cz + dz });
  const V = (x1, y1, z1, x2, y2, z2) => new BlockVolume(P(x1, y1, z1), P(x2, y2, z2));
  const encher = (vol, id, opcoes) => safe(() => dim.fillBlocks(vol, id, opcoes));
  const pos = (dx, dy, dz, id) => safe(() => dim.setBlockType(P(dx, dy, dz), id));
  const AR = { blockFilter: { includeTypes: ['minecraft:air'] } };

  // alicerce de pedra do End por baixo (o templo não fica flutuando onde a ilha é mais baixa)
  encher(V(-11, -8, -11, 11, -1, 11), 'minecraft:end_stone', AR);
  yield;
  // abre espaço em cima (morrinhos da ilha somem)
  encher(V(-11, 1, -11, 11, 16, 11), 'minecraft:air');
  yield;
  // piso de mármore liso com borda de tijolos de quartzo
  encher(V(-11, 0, -11, 11, 0, 11), 'minecraft:smooth_quartz');
  for (const borda of [V(-11, 0, -11, 11, 0, -11), V(-11, 0, 11, 11, 0, 11), V(-11, 0, -11, -11, 0, 11), V(11, 0, -11, 11, 0, 11)]) encher(borda, 'minecraft:quartz_bricks');
  yield;
  // um raio de ouro no chão, da entrada (+X) até o altar
  for (const [dx, dz] of [[10, 1], [9, 1], [8, 0], [7, 0], [7, -1], [6, -1], [5, 0], [5, 1], [4, 1], [3, 0]]) pos(dx, 0, dz, 'minecraft:gold_block');
  // luz no chão
  for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5], [-9, -4], [-9, 4], [9, -4], [9, 4], [-4, -9], [4, -9], [-4, 9], [4, 9]]) pos(dx, 0, dz, 'minecraft:glowstone');
  yield;
  // colunas de mármore com base e capitel esculpidos
  const COL = [[-8, -8], [-8, -3], [-8, 3], [-8, 8], [8, -8], [8, -3], [8, 3], [8, 8], [-3, -8], [3, -8], [-3, 8], [3, 8]];
  for (const [dx, dz] of COL) {
    pos(dx, 1, dz, 'minecraft:chiseled_quartz_block');
    encher(V(dx, 2, dz, dx, 9, dz), 'minecraft:quartz_pillar');
    pos(dx, 10, dz, 'minecraft:chiseled_quartz_block');
  }
  yield;
  // viga de mármore e friso de ouro e quartzo
  for (const [a, b] of [[V(-8, 11, -8, 8, 11, -8), V(-8, 12, -8, 8, 12, -8)], [V(-8, 11, 8, 8, 11, 8), V(-8, 12, 8, 8, 12, 8)],
    [V(-8, 11, -8, -8, 11, 8), V(-8, 12, -8, -8, 12, 8)], [V(8, 11, -8, 8, 11, 8), V(8, 12, -8, 8, 12, 8)]]) {
    encher(a, 'minecraft:smooth_quartz');
    encher(b, 'minecraft:quartz_bricks');
  }
  for (let k = -8; k <= 8; k += 2) { pos(k, 12, -8, 'minecraft:gold_block'); pos(k, 12, 8, 'minecraft:gold_block'); pos(-8, 12, k, 'minecraft:gold_block'); pos(8, 12, k, 'minecraft:gold_block'); }
  for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { pos(dx, 11, dz, 'minecraft:glowstone'); pos(dx, 13, dz, 'minecraft:lightning_rod'); }
  yield;
  // frontões gregos (triângulos) na frente e atrás; o meio fica aberto para o céu da tempestade
  for (const dx of [-8, 8]) {
    encher(V(dx, 13, -6, dx, 13, 6), 'minecraft:smooth_quartz');
    encher(V(dx, 14, -4, dx, 14, 4), 'minecraft:smooth_quartz');
    encher(V(dx, 15, -2, dx, 15, 2), 'minecraft:smooth_quartz');
    pos(dx, 14, 0, 'minecraft:gold_block');
    pos(dx, 16, 0, 'minecraft:lightning_rod');
  }
  yield;
  // trono de Zeus, no fundo (-X), olhando para a entrada
  encher(V(-10, 1, -2, -10, 4, 2), 'minecraft:quartz_bricks');
  pos(-10, 5, 0, 'minecraft:gold_block');
  pos(-10, 5, -2, 'minecraft:chiseled_quartz_block'); pos(-10, 5, 2, 'minecraft:chiseled_quartz_block');
  encher(V(-9, 1, -1, -9, 1, 1), 'minecraft:quartz_block');
  pos(-9, 2, -1, 'minecraft:gold_block'); pos(-9, 2, 1, 'minecraft:gold_block');
  yield;
  // nuvens em volta do templo (não seguram ninguém: são só nuvem)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 12.5 + (i % 3);
    for (let h = 0; h <= (i % 2); h++) {
      const l = P(Math.round(Math.cos(a) * r), 1 + h, Math.round(Math.sin(a) * r));
      if (safe(() => dim.getBlock(l)?.isAir)) safe(() => dim.setBlockType(l, 'olimpo:nuvem'));
    }
  }
  for (const [dx, dz] of [[-6, -12], [6, 12], [-13, 4], [13, -5]]) encher(V(dx - 1, 14, dz - 1, dx + 1, 14, dz + 1), 'olimpo:nuvem', AR);
  yield;
  // o altar no meio, sobre um degrau com cantos de ouro
  encher(V(-2, 1, -2, 2, 1, 2), 'minecraft:quartz_bricks');
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) pos(dx, 1, dz, 'minecraft:gold_block');
  pos(0, 2, 0, 'olimpo:altar_ceu');
}

/** Converte as torres de obsidiana em colunas de mármore (as que estiverem carregadas). true = todas prontas. */
export function marmorearTorres(dim) {
  const feitas = new Set(lerJSON(KEY_TORRES) ?? []);
  const torres = torresDoEnd();
  let mudou = false;
  torres.forEach((t, i) => {
    if (feitas.has(i)) return;
    const cantos = [[-6, -6], [6, -6], [-6, 6], [6, 6]];
    if (!cantos.every(([dx, dz]) => safe(() => dim.isChunkLoaded({ x: t.x + dx, y: 64, z: t.z + dz })))) return;
    const ok = safe(() => { dim.fillBlocks(new BlockVolume({ x: t.x - 6, y: 30, z: t.z - 6 }, { x: t.x + 6, y: 120, z: t.z + 6 }), 'minecraft:quartz_pillar', { blockFilter: { includeTypes: ['minecraft:obsidian'] } }); return true; });
    if (!ok) return;
    feitas.add(i);
    mudou = true;
    const topo = safe(() => dim.getTopmostBlock({ x: t.x, z: t.z }, 120));
    if (topo) {
      const l = { x: t.x + 0.5, y: topo.y + 1, z: t.z + 0.5 };
      for (let k = 0; k < 6; k++) particle(dim, 'minecraft:electric_spark_particle', add(l, { x: aleat(-2, 2), y: aleat(0, 2), z: aleat(-2, 2) }));
    }
  });
  if (mudou) safe(() => world.setDynamicProperty(KEY_TORRES, JSON.stringify([...feitas])));
  return feitas.size >= torres.length;
}

/** O raio gigante: uma coluna de raios do céu até o alvo, com explosão (só efeito). */
function raioGigante(dim, loc) {
  for (let k = 0; k < 5; k++) system.runTimeout(() => raio(dim, add(loc, { x: aleat(-1, 1), y: 0, z: aleat(-1, 1) })), k * 2);
  for (let h = 0; h < 40; h += 2) particle(dim, 'minecraft:electric_spark_particle', add(loc, { x: aleat(-0.5, 0.5), y: h, z: aleat(-0.5, 0.5) }));
  particle(dim, 'minecraft:huge_explosion_emitter', loc);
  somZeus(dim, 'trovao', loc, 3, 0.7);
  tremorEm(dim, loc, 160, 0.7, 2.0);
}

/** Fulmina o dragão e os cristais (se ainda estiverem lá). true = tinha dragão. */
function fulminarDragao(dim) {
  let tinha = false;
  for (const c of safe(() => dim.getEntities({ type: 'minecraft:ender_crystal' })) ?? []) {
    const l = { ...c.location };
    raio(dim, l);
    system.runTimeout(() => { if (valid(c)) safe(() => c.kill()); }, 4);
  }
  for (const d of safe(() => dim.getEntities({ type: 'minecraft:ender_dragon' })) ?? []) {
    tinha = true;
    raioGigante(dim, { ...d.location });
    system.runTimeout(() => { if (valid(d)) safe(() => d.kill()); }, 6);
  }
  return tinha;
}

/** Se o portal de saída não acender sozinho depois do dragão, Zeus acende (blocos de portal no buraco de bedrock). */
export function garantirPortalDeSaida(dim) {
  let topo;
  for (let y = 110; y > 0; y--) {
    if (safe(() => dim.getBlock({ x: 0, y, z: 0 })?.typeId) === 'minecraft:bedrock') { topo = y; break; }
  }
  if (topo === undefined) return false;
  let yb = topo;
  while (yb > 1 && safe(() => dim.getBlock({ x: 0, y: yb - 1, z: 0 })?.typeId) === 'minecraft:bedrock') yb--;
  const y = yb + 1;
  // já tem portal?
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (safe(() => dim.getBlock({ x: dx, y, z: dz })?.typeId) === 'minecraft:end_portal') return false;
  }
  let n = 0;
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      if ((dx === 0 && dz === 0) || dx * dx + dz * dz > 8) continue;
      const b = safe(() => dim.getBlock({ x: dx, y, z: dz }));
      const embaixo = safe(() => dim.getBlock({ x: dx, y: y - 1, z: dz })?.typeId);
      if (!b || !b.isAir || embaixo !== 'minecraft:bedrock') continue;
      safe(() => dim.setBlockType({ x: dx, y, z: dz }, 'minecraft:end_portal'));
      n++;
    }
  }
  return n > 0;
}

/** Zeus desce no End: trovões, raio no dragão, o templo, as torres de mármore e a Águia. */
export function chegadaNoEnd(dim) {
  if (chegando) return;
  chegando = true;
  world.setDynamicProperty(KEY_ZEUS_CHEGOU, true);
  const centro = { x: 0.5, y: 70, z: 0.5 };
  for (const q of jogadoresNoEnd()) {
    title(q, '§eO céu do End se abriu...', '§fAlguma coisa enorme está chegando', 70);
    somZeus(dim, 'trovao_longe', q.location, 1.5, 0.8);
    tremor(q, 0.25, 1.5);
  }
  // trovões em volta (sem cair em cima de ninguém)
  for (let k = 1; k <= 6; k++) {
    system.runTimeout(() => {
      for (const q of jogadoresNoEnd()) {
        const a = Math.random() * Math.PI * 2;
        const r = aleat(12, 26);
        const l = add(q.location, { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r });
        const y = chaoEmbaixo(dim, add(l, { x: 0, y: 20, z: 0 }), 60);
        if (y !== undefined) raio(dim, { x: l.x, y, z: l.z });
        somZeus(dim, 'trovao_longe', q.location, 1.2, aleat(0.8, 1.1));
      }
    }, 10 + k * 8);
  }
  system.runTimeout(() => {
    for (const q of jogadoresNoEnd()) title(q, '§e§lZEUS', '§f"Hades caiu. Agora o céu toma de volta o que é dele!"', 80);
  }, 70);
  system.runTimeout(() => {
    const tinha = fulminarDragao(dim);
    guardaDragaoAte = agora() + 1200;
    for (const q of jogadoresNoEnd()) {
      if (tinha) {
        title(q, '§eZeus fulminou o Dragão do Fim!', '§fUm raio só. O End agora é dele.', 80);
        q.sendMessage('§eZeus §fdesceu no End e fulminou o §5Dragão do Fim§f com um raio gigante!');
      } else q.sendMessage('§eZeus §fdesceu no End. O dragão já tinha caído: agora a ilha é dele.');
    }
    if (tinha) system.runTimeout(() => safe(() => garantirPortalDeSaida(dim)), 400);
    system.runTimeout(() => levantarTemplo(dim), 60);
  }, 120);
  system.runTimeout(() => { chegando = false; }, 400);
}

/** Levanta o Templo de Zeus no meio da ilha (só uma vez por mundo) e acorda a Águia. */
export function levantarTemplo(dim) {
  if (construindo || world.getDynamicProperty(KEY_TEMPLO_CEU)) return false;
  const cantos = [[-12, -12], [12, -12], [-12, 12], [12, 12]];
  if (!cantos.every(([dx, dz]) => safe(() => dim.isChunkLoaded({ x: CENTRO_TEMPLO.x + dx, y: 64, z: CENTRO_TEMPLO.z + dz })))) return false;
  construindo = true;
  const y = alturaDoTemplo(dim);
  system.runJob((function* () {
    try {
      raioGigante(dim, { x: CENTRO_TEMPLO.x + 0.5, y: y + 1, z: CENTRO_TEMPLO.z + 0.5 });
      yield* construirTemploCeu(dim, CENTRO_TEMPLO.x, y, CENTRO_TEMPLO.z);
      const altar = { x: CENTRO_TEMPLO.x, y: y + 2, z: CENTRO_TEMPLO.z };
      world.setDynamicProperty(KEY_TEMPLO_CEU, JSON.stringify(altar));
      safe(() => marmorearTorres(dim));
      if (!world.getDynamicProperty(KEY_AGUIA_VENCIDA)) acordarAguia(dim, altar);
      for (const q of world.getAllPlayers()) {
        if (safe(() => q.dimension.id) === END) title(q, '§eO Templo de Zeus surgiu!', `§fNo meio da ilha: X ${altar.x}  Y ${altar.y}  Z ${altar.z}`, 90);
        q.sendMessage(`§eO Templo de Zeus §fapareceu no §5End§f, na ilha do dragão, em §eX ${altar.x}, Y ${altar.y}, Z ${altar.z}§f. As torres de obsidiana viraram colunas de mármore.`);
        q.sendMessage(`§6A Águia de Zeus guarda o templo! §fVença a guardiã (só uma vez por mundo) e o §eAltar do Céu§f abre: lá você chama §eZeus§f com §e${PRECO_CEU} pérolas do Ender§f.`);
      }
    } finally {
      construindo = false;
    }
  })());
  return true;
}

/** Quem está no End perto da ilha do dragão? (a cada 2 s) */
export function vigiarEnd() {
  const dim = dimEnd();
  if (!dim) return;
  const noEnd = jogadoresNoEnd();
  if (!noEnd.length) return;
  const perto = noEnd.find((q) => distH(q.location, { x: 0, z: 0 }) < 120);
  if (!world.getDynamicProperty(KEY_ZEUS_CHEGOU)) {
    if (!world.getDynamicProperty(KEY_HADES_VENCIDO) || !perto || chegando) return;
    if (!safe(() => dim.isChunkLoaded({ x: 0, y: 64, z: 0 })) || !safe(() => dim.isChunkLoaded({ x: CENTRO_TEMPLO.x, y: 64, z: CENTRO_TEMPLO.z }))) return;
    chegadaNoEnd(dim);
    return;
  }
  if (!perto) return;
  // o templo ainda não ficou pronto (o jogo fechou no meio): tenta de novo
  if (!world.getDynamicProperty(KEY_TEMPLO_CEU) && !chegando) { levantarTemplo(dim); return; }
  // torres que estavam longe e só agora carregaram
  const feitas = lerJSON(KEY_TORRES) ?? [];
  if (feitas.length < 10 && agora() % 100 < 40) safe(() => marmorearTorres(dim));
  // logo depois da chegada, Zeus não deixa o dragão (que estava longe) voltar
  if (agora() < guardaDragaoAte) {
    for (const d of safe(() => dim.getEntities({ type: 'minecraft:ender_dragon' })) ?? []) {
      raioGigante(dim, { ...d.location });
      system.runTimeout(() => { if (valid(d)) safe(() => d.kill()); }, 6);
    }
  }
}
system.runInterval(() => safe(vigiarEnd), 40);

/** Entrou no End antes de vencer Hades: avisa que o céu ainda está fechado (pedido do usuário em 21/12). */
export function avisoCeuFechado(p) {
  if (!valid(p) || world.getDynamicProperty(KEY_ZEUS_CHEGOU) || world.getDynamicProperty(KEY_HADES_VENCIDO)) return false;
  if (safe(() => p.dimension.id) !== END) return false;
  titulo(p, '§7O céu ainda está fechado', { fadeInDuration: 10, stayDuration: 60, fadeOutDuration: 20,
    subtitle: '§fvença §5Hades§f no Submundo para §eZeus§f descer' });
  safe(() => p.sendMessage('§eO céu ainda está fechado. §fVença §5Hades§f no Templo do Submundo (no Nether) e §eZeus§f vai descer aqui no End, acabar com o dragão e levantar o templo dele.'));
  return true;
}
world.afterEvents.playerDimensionChange.subscribe((ev) => {
  if (safe(() => ev.toDimension.id) !== END) return;
  const p = ev.player;
  system.runTimeout(() => safe(() => avisoCeuFechado(p)), 60);
});

world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  const p = ev.player;
  system.runTimeout(() => {
    const t = lerJSON(KEY_TEMPLO_CEU);
    if (t && valid(p)) p.sendMessage(`§eTemplo de Zeus: §eX ${t.x}, Y ${t.y}, Z ${t.z} §7(no End, na ilha do dragão)`);
  }, 220);
});
// Hades acabou de cair pela primeira vez: avisa onde Zeus vai aparecer
world.afterEvents.entityDie.subscribe((ev) => {
  if (safe(() => ev.deadEntity.typeId) !== 'olimpo:hades' || world.getDynamicProperty(KEY_ZEUS_CHEGOU)) return;
  system.runTimeout(() => {
    for (const q of world.getAllPlayers()) {
      q.sendMessage('§eUm trovão ecoa lá no alto... §fCom Hades vencido, §eZeus§f vai descer. Vá até o §5End§f (a ilha do dragão) e veja com os próprios olhos.');
      somZeus(q.dimension, 'trovao_longe', q.location, 1, 0.8);
    }
  }, 140);
});

// ================================================================== Águia de Zeus, a guardiã do templo
let guardaEm = -9999;
let semGuarda = 0;
/** onde a Águia espera: em cima da entrada do templo */
export function lugarDaAguia(t) { return { x: t.x + 5.5, y: t.y + 8, z: t.z + 0.5 }; }
export function acordarAguia(dim, t) {
  const spot = lugarDaAguia(t);
  const g = safe(() => dim.spawnEntity(AGUIA, spot));
  if (!g) return undefined;
  guardaEm = agora();
  safe(() => g.addTag(GUARDA));
  raio(dim, add(spot, { x: 0, y: -8, z: 0 }));
  for (let i = 0; i < 16; i++) particle(dim, i % 2 ? 'minecraft:white_smoke_particle' : 'minecraft:electric_spark_particle', add(spot, { x: aleat(-3, 3), y: aleat(-1, 2), z: aleat(-3, 3) }));
  somMob(g, 'grito', 1.8);
  tremorEm(dim, spot, 48, 0.3, 1.0);
  return g;
}
export function vigiarCeu() {
  if (world.getDynamicProperty(KEY_AGUIA_VENCIDA)) return;
  const t = lerJSON(KEY_TEMPLO_CEU);
  if (!t) return;
  const perto = jogadoresNoEnd().find((q) => distH(q.location, t) < 72);
  if (!perto) { semGuarda = 0; return; }
  const dim = perto.dimension;
  const spot = lugarDaAguia(t);
  if (!safe(() => dim.isChunkLoaded(spot))) return;
  const g = (safe(() => dim.getEntities({ type: AGUIA, location: spot, maxDistance: 128 })) ?? [])[0];
  if (g) {
    semGuarda = 0;
    const longe = distH(g.location, spot) > 40;
    const lutando = jogadoresPerto(dim, g.location, 24).length > 0;
    if (longe && !lutando && !AS.get(g.id)?.agarra) {
      for (let i = 0; i < 8; i++) particle(dim, 'minecraft:white_smoke_particle', add(g.location, { x: aleat(-1, 1), y: i * 0.4, z: aleat(-1, 1) }));
      safe(() => g.teleport(spot));
    }
    return;
  }
  if (++semGuarda < 2 || agora() - guardaEm < 600) return;
  semGuarda = 0;
  acordarAguia(dim, t);
}
system.runInterval(() => safe(vigiarCeu), 100);

/** @type {Map<string, any>} */
const AS = new Map();
function estAguia(b) {
  let s = AS.get(b.id);
  if (!s) { const t = agora(); s = { rasanteEm: t + 120, ventaniaEm: t + 80, penasEm: t + 60, preparo: null, carga: null, agarra: null, ventania: null, penas: [], furiosa: false }; AS.set(b.id, s); }
  return s;
}
/** a Águia está no meio de um poder (o combate novo espera) */
export function aguiaOcupada(b) { const s = AS.get(b.id); return !!s && (!!s.preparo || !!s.carga || !!s.agarra || !!s.ventania); }
/** Para os testes: o estado da Águia. */
export function estadoAguia(b) { return AS.get(b.id); }

function aguiaDecide(b, t) {
  const s = estAguia(b);
  if (s.preparo || s.carga || s.agarra || s.ventania) return;
  if (!s.furiosa && vida(b) <= 0.4) {
    s.furiosa = true;
    safe(() => b.setDynamicProperty('olimpo:furia', true));
    eff(b, 'speed', 20 * 600, 1);
    somMob(b, 'grito', 2, 0.85);
    falar(b, 'furiosa', { forcar: true });
    for (const q of todosPerto(b.dimension, b.location, 48)) title(q, ' ', '§6A Águia de Zeus ficou furiosa!', 40);
  }
  if (chefeEmAtaque(b)) return;
  const alvo = maisPerto(b, 40);
  if (!alvo) return;
  const k = s.furiosa ? 0.65 : 1;
  if (alvo.d <= 12 && t >= s.ventaniaEm) { s.ventaniaEm = t + Math.round(260 * k); comecarVentania(b, s, alvo.p); return; }
  if (alvo.d >= 5 && alvo.d <= 28 && t >= s.rasanteEm) { s.rasanteEm = t + Math.round(340 * k); prepararRasante(b, s, alvo.p); return; }
  if (alvo.d >= 7 && alvo.d <= 30 && t >= s.penasEm && aVista(b.dimension, b.location, add(alvo.p.location, { x: 0, y: 1, z: 0 }))) {
    s.penasEm = t + Math.round(180 * k);
    penasDeRaio(b, s, alvo.p);
  }
}
function aguiaPasso(b, t) {
  const s = estAguia(b);
  if (s.penas.length) passoPenas(b, s);
  if (s.agarra) { passoAgarra(b, s, t); return; }
  if (s.carga) { passoRasante(b, s); return; }
  if (s.preparo) {
    if (t >= s.preparo.em) iniciarRasante(b, s);
    else {
      // sobe um pouco antes de mergulhar, batendo as asas
      const l = add(b.location, { x: 0, y: 0.25, z: 0 });
      if (!solido(b.dimension, add(l, { x: 0, y: 2.2, z: 0 }))) safe(() => b.teleport(l, { keepVelocity: false, facingLocation: s.preparo.alvo.location }));
      if (t % 3 === 0) particle(b.dimension, 'minecraft:white_smoke_particle', add(b.location, { x: aleat(-1.5, 1.5), y: 0.5, z: aleat(-1.5, 1.5) }));
    }
    return;
  }
  if (s.ventania) { passoVentania(b, s, t); return; }
  if (t % 2 === 0) aguiaDecide(b, t);
}

// --- Rasante: grita, sobe, mergulha em linha reta e agarra quem estiver no fim do mergulho
function prepararRasante(b, s, p) {
  s.preparo = { em: agora() + 16, alvo: p };
  somMob(b, 'grito', 1.4);
  falar(b, 'rasante', { espera: 300 });
  for (const q of jogadoresPerto(b.dimension, b.location, 32)) actionbar(q, '§6A Águia vai mergulhar! §fSaia da frente!');
}
function iniciarRasante(b, s) {
  const alvo = s.preparo.alvo;
  s.preparo = null;
  if (!valid(alvo)) return;
  const d = dist(add(alvo.location, { x: 0, y: 1, z: 0 }), b.location);
  s.carga = { alvo, passo: 0, max: Math.ceil(d / 1.3) + 6, atingidos: new Set(), dir: norm(sub(add(alvo.location, { x: 0, y: 0.5, z: 0 }), b.location)) };
  somMob(b, 'rasante', 1.6);
  golpe(b, false);
}
function passoRasante(b, s) {
  const c = s.carga;
  const dim = b.dimension;
  c.passo++;
  // corrige um pouquinho a mira (como uma ave de verdade), mas não muito: dá para desviar
  if (valid(c.alvo)) c.dir = norm(add(mul(c.dir, 0.85), mul(norm(sub(add(c.alvo.location, { x: 0, y: 0.5, z: 0 }), b.location)), 0.15)));
  const prox = add(b.location, mul(c.dir, 1.3));
  if (solido(dim, add(prox, { x: 0, y: 0.5, z: 0 })) || c.passo > c.max) {
    s.carga = null;
    if (c.passo <= c.max) {   // bateu no chão ou na parede: fica tonta
      eff(b, 'slowness', 50, 4);
      sound(dim, 'damage.fallbig', prox, 1, 0.7);
      tremorEm(dim, prox, 14, 0.3, 0.5);
      for (let i = 0; i < 8; i++) particle(dim, 'minecraft:basic_smoke_particle', add(prox, { x: aleat(-1, 1), y: aleat(0, 1), z: aleat(-1, 1) }));
    }
    return;
  }
  safe(() => b.teleport(prox, { facingLocation: add(prox, mul(c.dir, 4)), keepVelocity: false }));
  particle(dim, 'minecraft:white_smoke_particle', add(b.location, mul(c.dir, -2)));
  if (valid(c.alvo) && !isCreative(c.alvo) && dist(b.location, add(c.alvo.location, { x: 0, y: 1.2, z: 0 })) < 2.8) { s.carga = null; agarrar(b, s, c.alvo); return; }
  for (const q of jogadoresPerto(dim, prox, 2.4)) {   // quem estiver no caminho leva a pancada das asas
    if (c.atingidos.has(q.id) || (valid(c.alvo) && q.id === c.alvo.id)) continue;
    c.atingidos.add(q.id);
    ferir(q, 6, b);
    empurrar(q, add(c.dir, flat(sub(q.location, b.location))), 2.0, 0.45);
    tremor(q, 0.35, 0.4);
  }
}

// --- Agarrar: sobe com o jogador nas garras; 3 golpes nela e você se solta; ela só solta em cima do chão
function agarrar(b, s, p) {
  s.agarra = { p, ate: agora() + 100, limite: agora() + 300, golpes: 0, aperto: agora() + 20 };
  safe(() => b.playAnimation('animation.olimpo.aguia.agarrar', { blendOutTime: 0.3 }));
  somMob(b, 'grito', 1.6);
  sound(b.dimension, 'mob.olimpo.combate.pancada', p.location, 1, 0.8);
  falar(b, 'agarrar', { espera: 300 });
  title(p, '§6A Águia te agarrou!', '§fBata nela 3 vezes para se soltar!', 40);
  tremor(p, 0.4, 0.5);
}
function passoAgarra(b, s, t) {
  const ag = s.agarra;
  const p = ag.p;
  const dim = b.dimension;
  if (!valid(p) || (hp(p)?.currentValue ?? 1) <= 0 || isCreative(p)) { s.agarra = null; return; }
  if (ag.golpes >= 3) { soltarAgarrado(b, s, true); return; }
  const chao = chaoEmbaixo(dim, b.location);
  const t0 = lerJSON(KEY_TEMPLO_CEU);
  let mov = { x: 0, y: 0, z: 0 };
  if (chao === undefined) {
    // em cima do vazio: volta para cima da ilha antes de soltar
    const casa = t0 ? { x: t0.x, y: b.location.y, z: t0.z } : add(b.location, { x: 0, y: 0, z: 0 });
    const v = sub(casa, b.location);
    if (Math.hypot(v.x, v.z) > 1) mov = mul(flat(v), 0.5);
    if (t >= ag.limite) {   // demorou demais: aparece em cima do templo
      if (t0) safe(() => b.teleport({ x: t0.x + 0.5, y: t0.y + 10, z: t0.z + 0.5 }, { keepVelocity: false }));
      ag.ate = t;
    }
  } else {
    const subir = chao + 10 - b.location.y;
    mov = { x: 0, y: Math.max(-0.3, Math.min(0.3, subir)), z: 0 };
    const v = flat(b.getViewDirection());
    mov = add(mov, mul(v, 0.12));   // vai planando devagar para a frente
    if (t >= ag.ate) { soltarAgarrado(b, s, false); return; }
  }
  const prox = add(b.location, mov);
  if (!solido(dim, add(prox, { x: 0, y: 2, z: 0 })) && !solido(dim, add(prox, { x: 0, y: -2.2, z: 0 }))) safe(() => b.teleport(prox, { keepVelocity: false }));
  // o jogador fica pendurado nas garras, balançando
  safe(() => p.teleport(add(b.location, { x: Math.sin(t * 0.3) * 0.12, y: -2.1, z: Math.cos(t * 0.3) * 0.12 }), { keepVelocity: false }));
  if (t >= ag.aperto) {
    ag.aperto = t + 20;
    ferir(p, 2, b);
    tremor(p, 0.25, 0.3);
    for (let i = 0; i < 3; i++) particle(dim, 'minecraft:critical_hit_emitter', add(p.location, { x: 0, y: 1.6, z: 0 }));
  }
  if (t % 15 === 0) somMob(b, 'asas', 0.9);
  actionbar(p, `§6Nas garras da Águia! §fGolpes para se soltar: §e${'■'.repeat(ag.golpes)}§8${'■'.repeat(3 - ag.golpes)}`);
}
function soltarAgarrado(b, s, porGolpes) {
  const p = s.agarra && s.agarra.p;
  s.agarra = null;
  if (!valid(p)) return;
  // o jogador cai com o próprio peso (a queda machuca, como de verdade)
  safe(() => p.applyKnockback({ x: 0, z: 0 }, -0.2));
  for (let i = 0; i < 8; i++) particle(b.dimension, 'minecraft:white_smoke_particle', add(p.location, { x: aleat(-0.6, 0.6), y: aleat(0.5, 2), z: aleat(-0.6, 0.6) }));
  if (porGolpes) {
    eff(b, 'slowness', 60, 3);
    somMob(b, 'hurt', 1.3);
    actionbar(p, '§eVocê se soltou da Águia! §fCuidado com a queda!');
  } else {
    somMob(b, 'grito', 1.4);
    actionbar(p, '§6A Águia te soltou lá do alto!');
  }
}

// --- Ventania: três batidas de asas em cone que jogam para longe
function comecarVentania(b, s, p) {
  s.ventania = { batidas: [agora() + 6, agora() + 16, agora() + 26], i: 0, dir: flat(sub(p.location, b.location)) };
  safe(() => b.playAnimation('animation.olimpo.aguia.ventania', { blendOutTime: 0.3 }));
  somMob(b, 'ventania', 1.6);
  falar(b, 'ventania', { espera: 300 });
  for (const q of jogadoresPerto(b.dimension, b.location, 16)) actionbar(q, '§6Ventania! §fSegure-se (agache) ou saia da frente das asas!');
}
function passoVentania(b, s, t) {
  const v = s.ventania;
  if (v.i >= v.batidas.length) { s.ventania = null; return; }
  if (t < v.batidas[v.i]) return;
  v.i++;
  const dim = b.dimension;
  const c = b.location;
  somMob(b, 'asas', 1.4, 0.8);
  for (let r = 2; r <= 14; r += 2) {
    for (let a = -0.6; a <= 0.61; a += 0.3) {
      const d = { x: v.dir.x * Math.cos(a) - v.dir.z * Math.sin(a), y: 0, z: v.dir.x * Math.sin(a) + v.dir.z * Math.cos(a) };
      particle(dim, 'minecraft:white_smoke_particle', add(c, { x: d.x * r, y: aleat(-1.5, 0.5), z: d.z * r }));
    }
  }
  for (const q of jogadoresPerto(dim, c, 15)) {
    const to = sub(q.location, c);
    if (dot(flat(to), v.dir) < 0.45) continue;
    const d = Math.hypot(to.x, to.z);
    let forca = 1.7 * (1 - d / 17);
    if (safe(() => q.isSneaking)) forca *= 0.4;   // agachado, o vento quase não te leva
    empurrar(q, v.dir, Math.max(0.3, forca), 0.3);
    if (v.i === 1) ferir(q, 2, b);
    tremor(q, 0.2, 0.3);
  }
}

// --- Penas de Raio: cinco penas eletrificadas; a última chama um raio onde cair
function penasDeRaio(b, s, p) {
  golpe(b, false);
  somMob(b, 'penas', 1.4);
  falar(b, 'penas', { espera: 400 });
  for (let i = 0; i < 5; i++) {
    system.runTimeout(() => {
      if (!valid(b) || !valid(p)) return;
      const de = add(b.location, { x: aleat(-1.2, 1.2), y: 1.2, z: aleat(-1.2, 1.2) });
      const mira = add(p.location, { x: aleat(-0.8, 0.8), y: 0.9, z: aleat(-0.8, 0.8) });
      s.penas.push({ pos: de, dir: norm(sub(mira, de)), n: 0, ultima: i === 4 });
      sound(b.dimension, 'mob.olimpo.zeus.zap', de, 0.6, 1.4);
    }, i * 3);
  }
}
function passoPenas(b, s) {
  const dim = b.dimension;
  s.penas = s.penas.filter((pe) => {
    for (let k = 0; k < 2; k++) {
      pe.pos = add(pe.pos, mul(pe.dir, 0.7));
      pe.n++;
      particle(dim, 'minecraft:electric_spark_particle', pe.pos);
      if (pe.n % 2 === 0) particle(dim, 'minecraft:white_smoke_particle', pe.pos);
      if (solido(dim, pe.pos)) { if (pe.ultima) raio(dim, pe.pos); choqueEm(dim, pe.pos, 3); return false; }
      for (const q of jogadoresPerto(dim, add(pe.pos, { x: 0, y: -0.9, z: 0 }), 1.3)) {   // perto do corpo (não só dos pés)
        ferir(q, 4, b, EntityDamageCause.projectile);
        empurrar(q, pe.dir, 0.5, 0.15);
        eff(q, 'slowness', 20, 1);
        choqueEm(dim, q.location, 4);
        if (pe.ultima) raio(dim, q.location);
        return false;
      }
    }
    return pe.n < 48;
  });
}

// 3 golpes na Águia soltam quem ela agarrou
world.afterEvents.entityHurt.subscribe((ev) => {
  const b = ev.hurtEntity;
  if (safe(() => b.typeId) !== AGUIA) return;
  const s = AS.get(b.id);
  const quem = ev.damageSource.damagingEntity;
  if (!s || !s.agarra || !quem || quem.id !== s.agarra.p.id) return;
  s.agarra.golpes++;
  sound(b.dimension, 'mob.olimpo.combate.pancada', b.location, 0.8, 1.2);
});

function aguiaVencida(loc) {
  if (world.getDynamicProperty(KEY_AGUIA_VENCIDA)) return;
  world.setDynamicProperty(KEY_AGUIA_VENCIDA, true);
  for (const q of world.getAllPlayers()) {
    if (loc && safe(() => q.dimension.id) === END && distH(q.location, loc) < 96) system.runTimeout(() => { if (valid(q)) title(q, '§6A guardiã caiu!', '§fO Altar do Céu está aberto para sempre', 90); }, 80);
    q.sendMessage(`§6A Águia de Zeus foi vencida! §fO §eAltar do Céu§f está aberto: lá você chama §eZeus§f (§e${PRECO_CEU} pérolas do Ender§f) e usa a Ambrosia e os Selos.`);
    q.sendMessage('§7Ela deixou o §eFilhote de Águia§7: use o item, dê carne para ele 10 vezes e ele vira uma águia de montar.');
  }
}

// ================================================================== Zeus (chefão)
/** @type {Map<string, any>} */
const ZS = new Map();
function estZeus(b) {
  let s = ZS.get(b.id);
  if (!s) {
    const t = agora();
    s = { raioEm: t + 60, correnteEm: t + 100, chuvaEm: t + 200, saltoEm: t + 160, trovaoEm: t + 80, tempEm: t + 60, furiaEm: 0,
      raio: null, salto: null, trovao: null, pouso: null, marcas: [], furioso: false };
    ZS.set(b.id, s);
    safe(() => b.setProperty('olimpo:sem_raio', false));
  }
  return s;
}
/** Zeus no meio de um poder (o combate novo espera) */
export function zeusOcupado(b) {
  const s = ZS.get(b.id);
  if (s) return !!s.salto || !!s.trovao || !!s.pouso || !!s.armando;
  return aguiaOcupada(b);
}
/** Para os testes: o estado do chefão. */
export function estadoZeus(b) { return ZS.get(b.id); }
/** Toca um movimento do chefão (as animações ficam em gen/anims_deuses.py). */
function anim(e, nome, blend = 0.2) {
  const id = safe(() => e.typeId);
  if (id) safe(() => e.playAnimation(`animation.olimpo.${id.slice(7)}.${nome}`, { blendOutTime: blend }));
}
/** Inclinação da arma voando (o modelo aponta para onde ela vai) e o tremido quando crava. */
function inclinar(e, dir) {
  const g = Math.max(-89, Math.min(89, (-Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI));
  safe(() => e.setProperty('olimpo:incl', Math.round(g * 10) / 10));
}
// Raio Mestre de Zeus voando: velocidade (blocos por tick), peso (quanto cai por tick) e a volta (acelera)
const VEL_RAIO = 1.5, PESO_RAIO = 0.035, VOLTA_RAIO = 1.8;
function mao(b) {
  const v = flat(b.getViewDirection());
  return add(b.location, { x: -v.z * 0.9, y: 3.1, z: v.x * 0.9 });
}

function zeusPasso(b, t) {
  const s = estZeus(b);
  const dim = b.dimension;
  if (s.raio) passoRaioZeus(b, s);
  if (s.marcas.length) passoMarcas(b, s, t);
  if (s.pouso) { passoPouso(b, s, t); return; }
  if (s.salto) { passoSalto(b, s, t); return; }
  if (s.trovao) { if (t >= s.trovao.em) trovao(b, s); else if (t % 2 === 0) choqueEm(dim, add(b.location, { x: 0, y: 1, z: 0 }), 4); return; }
  if (s.armando) {
    // braço armado: vira para o alvo e só solta no fim do movimento
    const al = s.armando.alvo;
    if (valid(al) && t % 2 === 0) safe(() => b.teleport(b.location, { facingLocation: al.location, keepVelocity: true }));
    if (t >= s.armando.ate) soltarRaio(b, s);
    return;
  }
  if (t % 2 !== 0) return;
  // a tempestade em volta da luta (raios longe de todo mundo, só para assustar)
  if (t >= s.tempEm) {
    s.tempEm = t + Math.round(aleat(60, 110));
    const a = Math.random() * Math.PI * 2;
    const r = aleat(18, 32);
    const l = add(b.location, { x: Math.cos(a) * r, y: 12, z: Math.sin(a) * r });
    const y = chaoEmbaixo(dim, l, 40);
    if (y !== undefined && !todosPerto(dim, { x: l.x, y, z: l.z }, 7).length) raio(dim, { x: l.x, y, z: l.z });
    somZeus(dim, 'trovao_longe', b.location, 1.2, aleat(0.8, 1.1));
  }
  if (!s.furioso && vida(b) <= 0.3) furiaDeZeus(b, s);
  if (s.furioso && t >= s.furiaEm) {   // furioso: raios caindo sem parar (com aviso no chão)
    s.furiaEm = t + 40;
    for (const q of jogadoresPerto(dim, b.location, 32).slice(0, 4)) marcar(s, add(q.location, { x: aleat(-2, 2), y: 0, z: aleat(-2, 2) }), t + 16);
  }
  if (chefeEmAtaque(b)) return;
  const alvo = maisPerto(b, 40);
  if (!alvo) return;
  const k = s.furioso ? 0.6 : (b.getDynamicProperty('olimpo:furia') ? 0.8 : 1);
  if (alvo.d <= 6 && t >= s.trovaoEm) { s.trovaoEm = t + Math.round(240 * k); prepararTrovao(b, s); return; }
  if (t >= s.chuvaEm) { s.chuvaEm = t + Math.round(420 * k); chuvaDeRaios(b, s); return; }
  if (alvo.d >= 8 && alvo.d <= 26 && t >= s.saltoEm) { s.saltoEm = t + Math.round(320 * k); comecarSalto(b, s, alvo.p); return; }
  const olho = add(b.location, { x: 0, y: 3.2, z: 0 });
  const peito = add(alvo.p.location, { x: 0, y: 1, z: 0 });
  if (alvo.d <= 14 && t >= s.correnteEm && aVista(dim, olho, peito)) { s.correnteEm = t + Math.round(220 * k); correnteDeRaios(b, alvo.p); return; }
  if (!s.raio && alvo.d >= 6 && alvo.d <= 30 && t >= s.raioEm && aVista(dim, mao(b), peito)) {
    s.raioEm = t + Math.round(140 * k);
    arremessarRaio(b, s, alvo.p);
  }
}

// --- Marcas: avisos no chão onde um raio vai cair
function marcar(s, l, em) { s.marcas.push({ l, em }); }
function passoMarcas(b, s, t) {
  const dim = b.dimension;
  s.marcas = s.marcas.filter((m) => {
    if (t < m.em) {
      if (t % 2 === 0) anelAviso(dim, m.l, 1.6, 8);
      if (t % 6 === 0) particle(dim, 'minecraft:electric_spark_particle', add(m.l, { x: 0, y: aleat(3, 7), z: 0 }));
      return true;
    }
    raio(dim, m.l);
    for (const q of jogadoresPerto(dim, m.l, 2.6)) {
      ferir(q, 2, b, EntityDamageCause.lightning);
      arremessar(q, m.l, 0.8, 0.45);
      tremor(q, 0.4, 0.4);
    }
    return false;
  });
}

// --- Chuva de raios: três ondas; cada raio avisa no chão um segundo antes
function chuvaDeRaios(b, s) {
  const dim = b.dimension;
  const t = agora();
  somZeus(dim, 'trovao', b.location, 1.6, 0.9);
  falar(b, 'chuva', { espera: 300 });
  anim(b, 'chuva');
  const alvos = jogadoresPerto(dim, b.location, 30).slice(0, 4);
  for (const q of alvos) actionbar(q, '§eChuva de raios! §fSaia dos círculos de faíscas!');
  for (let onda = 0; onda < 3; onda++) {
    system.runTimeout(() => {
      if (!valid(b)) return;
      for (const q of alvos) {
        if (!valid(q)) continue;
        marcar(s, { ...q.location }, agora() + 20);
        for (let k = 0; k < 2; k++) marcar(s, add(q.location, { x: aleat(-4, 4), y: 0, z: aleat(-4, 4) }), agora() + 20 + k * 3);
      }
    }, onda * 26);
  }
  s.chuvaAte = t + 3 * 26 + 24;
}

// --- Raio Mestre arremessado: voa, explode em trovão onde acertar e volta para a mão dele
function arremessarRaio(b, s, p) {
  // arma o braço (0,5 s): inclina para trás, mira com a outra mão; o raio sai no fim do movimento
  s.armando = { ate: agora() + 10, alvo: p };
  anim(b, 'arremesso');
  eff(b, 'slowness', 12, 10);
  somZeus(b.dimension, 'choque', mao(b), 0.8, 1.3);
  falar(b, 'raio', { espera: 400 });
}
function soltarRaio(b, s) {
  const p = s.armando?.alvo;
  s.armando = null;
  const dim = b.dimension;
  const olhar = safe(() => b.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const peito = valid(p) ? add(p.location, { x: 0, y: 1, z: 0 }) : add(mao(b), mul(olhar, 12));
  const de = add(mao(b), mul(norm({ x: peito.x - b.location.x, y: 0, z: peito.z - b.location.z }), 0.8));
  const dir = norm(sub(peito, de));
  // mira um pouco para cima: o raio tem peso e cai no caminho
  const vel = mul(dir, VEL_RAIO);
  vel.y += 0.5 * PESO_RAIO * (dist(de, peito) / VEL_RAIO);
  const e = safe(() => dim.spawnEntity(RAIO_VOADOR, de));
  if (!e) return;
  safe(() => b.setProperty('olimpo:sem_raio', true));
  somZeus(dim, 'raio', de, 1.4, 1);
  s.raio = { e, pos: de, vel, dir: norm(vel), fase: 'ida', n: 0, espera: 0, atingidos: new Set() };
  inclinar(e, s.raio.dir);
  safe(() => e.teleport(de, { facingLocation: add(de, s.raio.dir), keepVelocity: false }));
}
function devolverRaio(b, s, pegou = false) {
  const r = s.raio;
  s.raio = null;
  if (r && valid(r.e)) safe(() => r.e.remove());
  if (valid(b)) {
    safe(() => b.setProperty('olimpo:sem_raio', false));
    // o raio bate na mão com força: o braço e o corpo vão um pouco para trás
    if (pegou && r) safe(() => b.applyImpulse({ x: r.dir.x * 0.28, y: 0, z: r.dir.z * 0.28 }));
    somZeus(b.dimension, 'zap', b.location, 1, 0.8);
    choqueEm(b.dimension, mao(b), 5);
  }
}
function explodirRaio(b, l) {
  const dim = b.dimension;
  raio(dim, l);
  particle(dim, 'minecraft:huge_explosion_emitter', l);
  somZeus(dim, 'impacto', l, 1.4, 1);
  for (const q of jogadoresPerto(dim, l, 3.5)) {
    ferir(q, 4, b, EntityDamageCause.lightning);
    arremessar(q, l, 1.4, 0.45);
    tremor(q, 0.45, 0.5);
  }
}
function passoRaioZeus(b, s) {
  const r = s.raio;
  if (!valid(b)) { if (valid(r.e)) safe(() => r.e.remove()); s.raio = null; return; }
  if (!valid(r.e)) { devolverRaio(b, s); return; }
  const dim = b.dimension;
  r.n++;
  if (r.fase === 'preso') {
    // cravado: treme e vai parando
    r.tremor = (r.tremor ?? 10) * 0.72;
    safe(() => r.e.setProperty('olimpo:tremor', Math.round(r.tremor * 10) / 10));
    if (--r.espera <= 0) { r.fase = 'volta'; r.atingidos.clear(); r.vv = 0.35; safe(() => r.e.setProperty('olimpo:tremor', 0)); }
    return;
  }
  if (r.fase === 'ida') {
    for (let k = 0; k < 3; k++) {
      r.pos = add(r.pos, mul(r.vel, 1 / 3));
      if (solido(dim, r.pos)) {
        r.fase = 'preso'; r.espera = 8; r.tremor = 10;
        explodirRaio(b, r.pos);
        safe(() => r.e.teleport(r.pos, { facingLocation: add(r.pos, r.dir), keepVelocity: false }));
        break;
      }
      for (const q of jogadoresPerto(dim, r.pos, 1.5)) {
        if (r.atingidos.has(q.id)) continue;
        r.atingidos.add(q.id);
        ferir(q, 6, b, EntityDamageCause.projectile);
        empurrar(q, r.dir, 1.6, 0.4);
        eff(q, 'slowness', 30, 1);
        explodirRaio(b, { ...q.location });
        r.fase = 'volta'; r.atingidos.clear(); r.vv = 0.6;
      }
      if (r.fase !== 'ida') break;
    }
    if (r.fase === 'preso') return;
    // o peso puxa para baixo: a ponta vai virando para o chão
    r.vel = { x: r.vel.x, y: r.vel.y - PESO_RAIO, z: r.vel.z };
    r.dir = norm(r.vel);
    if (r.fase === 'ida' && r.n > 22) { r.fase = 'volta'; r.atingidos.clear(); r.vv = 0.6; }
  } else {
    const alvo = mao(b);
    const v = sub(alvo, r.pos);
    // Zeus estica o braço um pouco antes de o raio chegar
    if (!r.pegando && len(v) < 4.5) { r.pegando = true; anim(b, 'pegar', 0.15); }
    r.dir = norm(v);
    if (len(v) < 1.6) { devolverRaio(b, s, true); return; }
    r.vv = Math.min(VOLTA_RAIO, (r.vv ?? 0.6) + 0.3);   // sai do chão devagar e vai acelerando
    r.pos = add(r.pos, mul(r.dir, Math.min(r.vv, len(v))));
    for (const q of jogadoresPerto(dim, r.pos, 1.3)) {   // na volta também machuca quem estiver no caminho
      if (r.atingidos.has(q.id)) continue;
      r.atingidos.add(q.id);
      ferir(q, 4, b, EntityDamageCause.projectile);
      empurrar(q, r.dir, 1.0, 0.25);
      choqueEm(dim, q.location, 4);
    }
    if (r.n > 90) { devolverRaio(b, s); return; }
  }
  safe(() => r.e.teleport(r.pos, { facingLocation: add(r.pos, r.dir), keepVelocity: false }));
  inclinar(r.e, r.dir);
  particle(dim, 'minecraft:electric_spark_particle', r.pos);
}

// --- Corrente de raios: sai da mão dele e pula de um em um (cada pulo mais fraco)
const DANO_CORRENTE = [7, 5, 3, 2];
function correnteDeRaios(b, p) {
  const dim = b.dimension;
  anim(b, 'corrente');
  somZeus(dim, 'choque', b.location, 1.4, 1);
  falar(b, 'corrente', { espera: 400 });
  const atingidos = new Set();
  let de = mao(b);
  let alvo = p;
  for (let i = 0; i < DANO_CORRENTE.length && alvo; i++) {
    const a = alvo;
    atingidos.add(a.id);
    const para = add(a.location, { x: 0, y: 1, z: 0 });
    const origem = de;
    system.runTimeout(() => {
      if (!valid(a)) return;
      faisca(dim, origem, para, i === 0);
      ferir(a, DANO_CORRENTE[i], b, EntityDamageCause.lightning);
      eff(a, 'slowness', 20, 2);
      empurrar(a, sub(a.location, origem), 0.5, 0.2);
      choqueEm(dim, a.location, 6);
      somZeus(dim, 'zap', a.location, 1, 1 + i * 0.1);
      if (ehJogador(a)) tremor(a, 0.3, 0.3);
    }, 3 + i * 3);
    de = para;
    // próximo: outro jogador (ou um bicho domado) a até 8 blocos
    let prox, md = 8;
    for (const e of safe(() => dim.getEntities({ location: a.location, maxDistance: 8, excludeFamilies: ['monster', 'olimpo_efeito', 'inanimate'] })) ?? []) {
      if (atingidos.has(e.id) || !safe(() => e.hasComponent('minecraft:health'))) continue;
      if (ehJogador(e) ? isCreative(e) : !safe(() => e.getComponent('minecraft:tameable')?.isTamed)) continue;
      const d = dist(e.location, a.location);
      if (d < md) { md = d; prox = e; }
    }
    alvo = prox;
  }
}

// --- Salto: sobe, paira em cima de quem ele quer esmagar (anel de aviso no chão) e cai com tudo
function comecarSalto(b, s, p) {
  const l = b.location;
  s.salto = { fase: 'agacha', ateFase: agora() + 5, alvo: p, mira: { ...p.location }, pico: l.y + 9, ate: agora() + 125 };
  anim(b, 'salto');
  somZeus(b.dimension, 'trovao', l, 1.2, 1.2);
  falar(b, 'salto', { espera: 300 });
  for (let i = 0; i < 10; i++) particle(b.dimension, 'minecraft:basic_smoke_particle', add(l, { x: aleat(-1.5, 1.5), y: 0.1, z: aleat(-1.5, 1.5) }));
  tremorEm(b.dimension, l, 16, 0.25, 0.3);
}
function passoSalto(b, s, t) {
  const sa = s.salto;
  const dim = b.dimension;
  const l = b.location;
  if (t >= sa.ate) { s.salto = null; return; }
  if (sa.fase === 'agacha') {
    // agachado pegando impulso (o chão racha embaixo dele)
    if (t >= sa.ateFase) sa.fase = 'sobe';
    return;
  }
  if (sa.fase === 'sobe') {
    if (valid(sa.alvo)) sa.mira = { ...sa.alvo.location };
    const h = sub({ x: sa.mira.x, y: l.y, z: sa.mira.z }, l);
    const prox = add(l, { x: h.x * 0.12, y: 0.9, z: h.z * 0.12 });
    if (prox.y >= sa.pico || solido(dim, add(prox, { x: 0, y: 4.2, z: 0 }))) { sa.fase = 'paira'; sa.ateFase = t + 14; return; }
    safe(() => b.teleport(prox, { keepVelocity: false, facingLocation: sa.mira }));
    return;
  }
  if (sa.fase === 'paira') {
    // vai para cima do alvo e mostra no chão onde vai cair
    const sobre = { x: sa.mira.x, y: l.y, z: sa.mira.z };
    const v = sub(sobre, l);
    if (Math.hypot(v.x, v.z) > 0.3) safe(() => b.teleport(add(l, mul(v, 0.35)), { keepVelocity: false }));
    const chao = chaoEmbaixo(dim, sobre, 40);
    if (chao !== undefined && t % 2 === 0) { anelAviso(dim, { x: sobre.x, y: chao, z: sobre.z }, 7, 20); anelAviso(dim, { x: sobre.x, y: chao, z: sobre.z }, 3.5, 10); }
    if (t % 4 === 0) for (const q of jogadoresPerto(dim, sobre, 20)) actionbar(q, '§eZeus vai cair aí! §fSaia do círculo!');
    if (t >= sa.ateFase) { sa.fase = 'desce'; sa.chao = chao; anim(b, 'mergulho', 0.1); }
    return;
  }
  // desce com tudo
  const prox = add(l, { x: 0, y: -1.8, z: 0 });
  const chao = sa.chao;
  if ((chao !== undefined && prox.y <= chao) || solido(dim, prox)) {
    const pouso = chao !== undefined ? { x: l.x, y: chao, z: l.z } : l;
    safe(() => b.teleport(pouso, { keepVelocity: false }));
    s.salto = null;
    anim(b, 'pouso', 0.1);
    impactoDeZeus(b, pouso, 7, 10);
    return;
  }
  if (chao === undefined && l.y < -40) { s.salto = null; return; }
  safe(() => b.teleport(prox, { keepVelocity: false }));
  particle(dim, 'minecraft:electric_spark_particle', add(l, { x: 0, y: 2, z: 0 }));
}
/** A queda de Zeus: estrondo, anel de raios e todo mundo perto vai longe (com peso). */
function impactoDeZeus(b, l, raioArea, dano) {
  const dim = b.dimension;
  somZeus(dim, 'impacto', l, 2, 0.8);
  sound(dim, 'random.explode', l, 0.8, 0.6);
  particle(dim, 'minecraft:huge_explosion_emitter', l);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particle(dim, 'minecraft:basic_smoke_particle', add(l, { x: Math.cos(a) * 2.5, y: 0.2, z: Math.sin(a) * 2.5 }));
  }
  for (const q of jogadoresPerto(dim, l, raioArea)) {
    const d = dist(q.location, l);
    ferir(q, Math.max(2, Math.round(dano * (1 - d / (raioArea + 1)))), b);
    arremessar(q, l, 2.2 * (1 - d / (raioArea + 3)) + 0.6, 0.55);
    tremor(q, 0.6, 0.7);
  }
  tremorEm(dim, l, 28, 0.4, 0.6);
  // anel de raios em volta de onde caiu (abrindo)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.3;
    system.runTimeout(() => raio(dim, add(l, { x: Math.cos(a) * 5, y: 0, z: Math.sin(a) * 5 })), 2 + i * 2);
  }
}

// --- Chegada pelo Altar: cai do céu (pouso com impacto)
function passoPouso(b, s, t) {
  const po = s.pouso;
  if (t < po.desde + 3) return;
  if (!po.anim) { po.anim = true; anim(b, 'mergulho', 0.1); }
  if (safe(() => b.isOnGround) || t >= po.ate) {
    s.pouso = null;
    anim(b, 'pouso', 0.1);
    impactoDeZeus(b, { ...b.location }, 6, 6);
    falar(b, 'chegada', { forcar: true });
  } else if (t % 2 === 0) particle(b.dimension, 'minecraft:electric_spark_particle', add(b.location, { x: aleat(-1, 1), y: aleat(0, 3), z: aleat(-1, 1) }));
}

// --- Trovão: junta as mãos (aviso) e o estrondo joga todo mundo longe
function prepararTrovao(b, s) {
  s.trovao = { em: agora() + 16 };
  anim(b, 'trovao');
  eff(b, 'slowness', 16, 10);
  somZeus(b.dimension, 'choque', b.location, 1, 0.7);
  falar(b, 'trovao', { espera: 300 });
  for (const q of jogadoresPerto(b.dimension, b.location, 12)) actionbar(q, '§eZeus vai soltar um trovão! §fAfaste-se!');
}
function trovao(b, s) {
  s.trovao = null;
  const dim = b.dimension;
  const c = { ...b.location };
  somZeus(dim, 'trovao', c, 2, 0.8);
  sound(dim, 'random.explode', c, 0.5, 0.7);
  for (let k = 1; k <= 5; k++) {
    system.runTimeout(() => {
      const r = k * 2;
      const n = Math.max(10, r * 4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const l = add(c, { x: Math.cos(a) * r, y: 0.4, z: Math.sin(a) * r });
        particle(dim, i % 2 ? 'minecraft:white_smoke_particle' : 'minecraft:electric_spark_particle', l);
      }
    }, k);
  }
  for (const q of jogadoresPerto(dim, c, 10)) {
    const d = dist(q.location, c);
    ferir(q, Math.max(2, Math.round(7 * (1 - d / 12))), b);
    arremessar(q, c, 2.4 * (1 - d / 12) + 0.6, 0.5);
    eff(q, 'nausea', 60, 0);
    tremor(q, 0.6, 0.8);
  }
}

// --- Fúria: com 30% de vida o céu inteiro desaba
function furiaDeZeus(b, s) {
  s.furioso = true;
  s.furiaEm = agora() + 20;
  safe(() => b.setDynamicProperty('olimpo:furia', true));
  eff(b, 'speed', 20 * 600, 0);
  eff(b, 'strength', 20 * 600, 0);
  raioGigante(b.dimension, { ...b.location });
  falar(b, 'furioso', { forcar: true });
  for (const q of todosPerto(b.dimension, b.location, 48)) title(q, ' ', '§eZeus ficou furioso! §fO céu inteiro desaba!', 50);
}

// o golpe de Zeus e as garras da Águia jogam longe (com peso) e dão choque
world.afterEvents.entityHitEntity.subscribe((ev) => {
  const b = ev.damagingEntity;
  const id = safe(() => b.typeId);
  if (id !== ZEUS && id !== AGUIA) return;
  const alvo = ev.hitEntity;
  golpe(b, true);
  if (!valid(alvo)) return;
  arremessar(alvo, b.location, id === ZEUS ? 1.5 : 1.2, 0.35);
  if (ehJogador(alvo)) tremor(alvo, 0.3, 0.3);
  if (id === ZEUS) { choqueEm(alvo.dimension, alvo.location, 5); somZeus(alvo.dimension, 'zap', alvo.location, 0.8, 1.2); }
});

// laço dos chefões do céu (todo tique: o mergulho, o raio e as penas andam lisinho)
system.runInterval(() => {
  const t = agora();
  for (const b of listar(ZEUS)) safe(() => zeusPasso(b, t));
  for (const b of listar(AGUIA)) safe(() => aguiaPasso(b, t));
}, 1);

// Zeus e a Águia caíram
world.afterEvents.entityDie.subscribe((ev) => {
  const morto = ev.deadEntity;
  const id = safe(() => morto.typeId);
  if (id === AGUIA) {
    const s = AS.get(morto.id);
    if (s && s.agarra) s.agarra = null;
    AS.delete(morto.id);
    aguiaVencida(safe(() => morto.location));
    return;
  }
  if (id !== ZEUS) return;
  const s = ZS.get(morto.id);
  ZS.delete(morto.id);
  if (s && s.raio && valid(s.raio.e)) safe(() => s.raio.e.remove());
  if (!world.getDynamicProperty(KEY_ZEUS_VENCIDO)) {
    world.setDynamicProperty(KEY_ZEUS_VENCIDO, true);
    system.runTimeout(() => {
      for (const q of world.getAllPlayers()) q.sendMessage('§eZeus foi vencido pela primeira vez! §fOs Três Grandes caíram diante de vocês. O Olimpo inteiro fala do seu nome.');
    }, 100);
  }
  const k = ev.damageSource.damagingEntity;
  let p;
  if (k && ehJogador(k)) p = k;
  else if (k && safe(() => k.typeId) === GUERREIRO) p = jogador(/** @type {string} */ (safe(() => k.getDynamicProperty(DONO))) ?? '');
  if (p) system.runTimeout(() => vitoriaSobreZeus(p), 40);
});

// Ninguém cai no vazio no meio da luta: o vento de Zeus traz de volta para o templo
system.runInterval(() => {
  const t0 = lerJSON(KEY_TEMPLO_CEU);
  if (!t0) return;
  for (const q of jogadoresNoEnd()) {
    if (q.location.y > 0 || distH(q.location, t0) > 200 || isCreative(q)) continue;
    const luta = (safe(() => q.dimension.getEntities({ families: ['olimpo_chefe'], location: { x: t0.x, y: t0.y, z: t0.z }, maxDistance: 220 })) ?? [])
      .some((e) => e.typeId === ZEUS || e.typeId === AGUIA);
    if (!luta) continue;
    safe(() => q.teleport({ x: t0.x + 6.5, y: t0.y + 1, z: t0.z + 0.5 }, { keepVelocity: false }));
    eff(q, 'slow_falling', 60, 0);
    ferir(q, 4, undefined, EntityDamageCause.fall);
    tremor(q, 0.3, 0.5);
    for (let i = 0; i < 10; i++) particle(q.dimension, 'minecraft:white_smoke_particle', add(q.location, { x: aleat(-1, 1), y: aleat(0, 2), z: aleat(-1, 1) }));
    actionbar(q, '§eO vento de Zeus te trouxe de volta! §fA luta é no templo, não no vazio.');
  }
}, 10);

// ================================================================== vitórias, Ambrosia e Selos
function itemTrancado(id, lore) {
  const it = new ItemStack(id, 1);
  safe(() => { it.lockMode = ItemLockMode.inventory; });
  safe(() => { it.keepOnDeath = true; });
  safe(() => it.setLore(lore));
  return it;
}
function dar(p, it) {
  const c = inventory(p);
  const sobra = c ? safe(() => c.addItem(it)) : it;
  if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location));
}
export function quantosCeu(p, id) {
  const c = inventory(p);
  let n = 0;
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) n += it.amount; }
  return n;
}
function gastar(p, id, n = 1) {
  const c = inventory(p);
  if (!c) return false;
  if (quantosCeu(p, id) < n) return false;
  for (let i = 0; i < c.size && n > 0; i++) {
    const it = c.getItem(i);
    if (!it || it.typeId !== id) continue;
    const tira = Math.min(n, it.amount);
    n -= tira;
    if (tira >= it.amount) c.setItem(i, undefined);
    else { it.amount -= tira; c.setItem(i, it); }
  }
  return true;
}
/** Pode trocar a graça pela de Zeus? (todo mundo que ainda não é filho de Zeus: ele é o topo) */
export function podeVirarZeus(g) { return (ORDEM[g] ?? 0) < ORDEM.zeus; }

function festa(p) {
  const dim = p.dimension;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particle(dim, i % 2 ? 'minecraft:electric_spark_particle' : 'minecraft:villager_happy', add(p.location, { x: Math.cos(a) * 1.3, y: 0.2 + (i % 4) * 0.5, z: Math.sin(a) * 1.3 }));
  }
}

export function vitoriaSobreZeus(p) {
  if (!valid(p)) return;
  const total = ((/** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_ZEUS_TOTAL)))) ?? 0) + 1;
  safe(() => p.setDynamicProperty(KEY_VITORIAS_ZEUS_TOTAL, total));
  const g = graca(p);
  if (g === 'zeus') {
    dar(p, itemTrancado(SELO, ['§7Toque no Altar do Céu e escolha:', '§7capacete, peitoral, calças, botas ou o Raio Mestre']));
    festa(p);
    title(p, '§eSelo de Zeus!', '§fLeve ao Altar do Céu e escolha o prêmio', 70);
    p.sendMessage(`§eSelo de Zeus! §f(vitória nº ${total}) No §eAltar do Céu§f, o selo vira §ecapacete, peitoral, calças, botas§f ou o §eRaio Mestre§f — você escolhe.`);
    return;
  }
  const v = ((/** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_ZEUS)))) ?? 0) + 1;
  if (v >= VITORIAS_AMBROSIA) {
    safe(() => p.setDynamicProperty(KEY_VITORIAS_ZEUS, 0));
    dar(p, itemTrancado(AMBROSIA, ['§7Coma no Altar do Céu para trocar', '§7a sua graça pela de Zeus (sem volta)']));
    festa(p);
    title(p, '§eAmbrosia!', '§fO rei dos deuses reconhece a sua força', 80);
    p.sendMessage('§eAmbrosia! §fNo §eAltar do Céu§f, coma a Ambrosia (a comida dos deuses) para trocar a sua graça pela de §eZeus§f. §cA troca não tem volta.');
  } else {
    safe(() => p.setDynamicProperty(KEY_VITORIAS_ZEUS, v));
    p.sendMessage(`§eVitória sobre Zeus: §f${v}/${VITORIAS_AMBROSIA}. §7Com ${VITORIAS_AMBROSIA} vitórias (dando o último golpe) você ganha a Ambrosia.`);
  }
}

/** Comer a Ambrosia: troca a graça pela de Zeus (pede confirmação, porque não tem volta). */
export function comerAmbrosia(p) {
  const g = graca(p);
  if (g === 'zeus') { actionbar(p, '§eVocê já é filho de Zeus.'); return; }
  const form = new MessageFormData()
    .title('§eAmbrosia')
    .body('Comer a Ambrosia troca a sua graça pela de §eZeus§r, o rei dos deuses.\n\n§cA troca não tem volta:§r a graça de agora some para sempre e a armadura dela não serve mais.\n\nQuer comer a Ambrosia?')
    .button1('§eSim, comer a Ambrosia')
    .button2('Agora não');
  form.show(p).then((r) => {
    if (r.canceled || r.selection !== 0 || !valid(p)) return;
    if (graca(p) === 'zeus') return;
    if (!isCreative(p) && !gastar(p, AMBROSIA)) { actionbar(p, '§cCadê a Ambrosia?'); return; }
    virarZeus(p);
  }).catch(() => {});
}

/** A troca: a graça vira a de Zeus, com raios caindo em volta (sem machucar o novo filho de Zeus). */
export function virarZeus(p) {
  safe(() => p.setDynamicProperty(KEY_GRACA, 'zeus'));
  safe(() => p.setDynamicProperty(KEY_VITORIAS_ZEUS, 0));
  const dim = p.dimension;
  eff(p, 'fire_resistance', 400, 0);
  eff(p, 'resistance', 100, 4);
  tremor(p, 0.5, 1.0);
  sound(dim, 'random.eat', p.location, 1, 0.8);
  somZeus(dim, 'trovao', p.location, 1.4, 1);
  for (let k = 0; k < 4; k++) {
    system.runTimeout(() => {
      if (!valid(p)) return;
      festa(p);
      const a = (k / 4) * Math.PI * 2;
      raio(dim, add(p.location, { x: Math.cos(a) * 4, y: 0, z: Math.sin(a) * 4 }));
    }, 6 + k * 6);
  }
  if (ganchosZeus.novaReliquia) safe(() => ganchosZeus.novaReliquia(p));
  system.runTimeout(() => {
    if (!valid(p)) return;
    title(p, '§e§lGraça de Zeus', '§fO céu agora é seu', 90);
    if (ganchosZeus.explicar) safe(() => ganchosZeus.explicar(p));
  }, 40);
}

const PREMIOS = [
  { id: 'olimpo:capacete_zeus', nome: 'Capacete de Zeus' }, { id: 'olimpo:peitoral_zeus', nome: 'Peitoral de Zeus' },
  { id: 'olimpo:calcas_zeus', nome: 'Calças de Zeus' }, { id: 'olimpo:botas_zeus', nome: 'Botas de Zeus' },
  { id: RAIO_MESTRE, nome: 'Raio Mestre' },
];
function jaTem(p, id) {
  if (quantosCeu(p, id) > 0) return true;
  for (const s of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
    if (equip(p, s)?.typeId === id) return true;
  }
  return false;
}
/** Usar um Selo: o jogador escolhe a peça (ou o Raio Mestre). */
export function usarSeloCeu(p) {
  if (graca(p) !== 'zeus') { actionbar(p, '§eOs Selos de Zeus só respondem aos filhos de Zeus.'); return; }
  const n = quantosCeu(p, SELO);
  const form = new ActionFormData()
    .title('§eSelo de Zeus')
    .body(`Escolha o que o Selo vira (gasta 1 Selo).\nVocê tem: §e${n} Selo(s)§r`);
  for (const pr of PREMIOS) form.button(`§6${pr.nome}${jaTem(p, pr.id) ? '\n§8(você já tem um)' : ''}`, `textures/items/${pr.id.replace(':', '_')}`);
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    const pr = PREMIOS[r.selection];
    if (!pr || graca(p) !== 'zeus') return;
    if (!isCreative(p) && !gastar(p, SELO)) { actionbar(p, '§cVocê não tem Selo de Zeus.'); return; }
    const it = new ItemStack(pr.id, 1);
    safe(() => it.setLore(pr.id === RAIO_MESTRE ? ['§7O raio do rei dos deuses', '§7Golpe: choque que pula entre os monstros', '§7Usar: arremessa o raio (explode e volta)', '§7No alto do céu ou na chuva: 2x mais forte', '§7Só os filhos de Zeus soltam os poderes'] : ['§7Só os filhos de Zeus podem usar']));
    dar(p, it);
    festa(p);
    tremor(p, 0.3, 0.5);
    sound(p.dimension, 'random.anvil_use', p.location, 0.6, 0.8);
    somZeus(p.dimension, 'zap', p.location, 1, 1);
    title(p, `§e${pr.nome}`, '§fo Selo de Zeus se transformou', 60);
  }).catch(() => {});
}

// ================================================================== Altar do Céu
function chefeLutando(dim, c) {
  return (safe(() => dim.getEntities({ families: ['olimpo_chefe'], location: c, maxDistance: 80 })) ?? []).length > 0;
}
/** Zeus desce do céu: raios em volta do lugar e ele cai com impacto. */
export function chegadaZeus(dim, c, spot) {
  for (const q of todosPerto(dim, c, 64)) { title(q, '§eZeus, o rei dos deuses, chegou!', '§fPrepare-se para a luta!', 60); tremor(q, 0.3, 1.2); }
  somZeus(dim, 'trovao', c, 2, 0.8);
  let n = 0;
  const id = system.runInterval(() => {
    n++;
    const a = n * 1.3;
    const l = add(spot, { x: Math.cos(a) * aleat(3, 6), y: 0, z: Math.sin(a) * aleat(3, 6) });
    if (!jogadoresPerto(dim, l, 3).length) raio(dim, l);
    for (let i = 0; i < 6; i++) particle(dim, 'minecraft:electric_spark_particle', add(spot, { x: aleat(-1, 1), y: aleat(0, 14), z: aleat(-1, 1) }));
    if (n >= 6) {
      system.clearRun(id);
      const b = safe(() => dim.spawnEntity(ZEUS, add(spot, { x: 0, y: 14, z: 0 })));
      if (b) {
        const s = estZeus(b);
        s.pouso = { desde: agora(), ate: agora() + 80 };
        raio(dim, spot);
        somMob(b, 'grito', 1.8);
      }
    }
  }, 5);
}

const TOQUE = new Map();
/** @param {import('@minecraft/server').Block} block @param {import('@minecraft/server').Player} p */
export function tocarAltarCeu(block, p) {
  const t = agora();
  if (t - (TOQUE.get(p.id) ?? -99) < 10) return;
  TOQUE.set(p.id, t);
  const dim = block.dimension;
  const c = block.center();
  const onde = { x: block.x, y: block.y, z: block.z };
  const g = graca(p);
  const naMao = equip(p, EquipmentSlot.Mainhand);
  if (naMao && naMao.typeId === 'olimpo:reliquia_zeus' && g === 'zeus' && ganchosZeus.explicar) { ganchosZeus.explicar(p); return; }
  if (!world.getDynamicProperty(KEY_AGUIA_VENCIDA)) {
    actionbar(p, '§6O altar está fechado: vença a Águia de Zeus, guardiã do templo.');
    p.sendMessage('§6O Altar do Céu está fechado. §fA §6Águia de Zeus§f guarda o templo: vença a guardiã (só uma vez por mundo) e o altar de §eZeus§f abre para sempre.');
    return;
  }
  const criativo = isCreative(p);
  const moedas = quantosCeu(p, MOEDA);
  const ambrosias = quantosCeu(p, AMBROSIA);
  const selos = quantosCeu(p, SELO);
  const v = /** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_ZEUS))) ?? 0;
  const opcoes = [['zeus', `§6Chamar Zeus\n§8${PRECO_CEU} pérolas do Ender`, 'textures/items/olimpo_raio_mestre']];
  if (ambrosias > 0 && g !== 'zeus') opcoes.push(['ambrosia', '§6Comer a Ambrosia\n§8troca a sua graça pela de Zeus', 'textures/items/olimpo_ambrosia']);
  if (selos > 0) opcoes.push(['selo', `§6Usar um Selo de Zeus\n§8você tem ${selos}`, 'textures/items/olimpo_selo_zeus']);
  const progresso = g === 'zeus' ? '§eFilho de Zeus:§r cada vitória sobre Zeus (último golpe) dá um Selo de Zeus.'
    : `Vitórias para a próxima Ambrosia: §e${v}/${VITORIAS_AMBROSIA}§r (só conta quem dá o último golpe).`;
  const form = new ActionFormData()
    .title('§eAltar do Céu')
    .body(`Pague em pérolas do Ender para chamar Zeus.\n\nVocê tem: §e${criativo ? 'modo criativo (grátis)' : moedas + ' pérolas do Ender'}§r\n${progresso}`);
  for (const [, txt, icone] of opcoes) form.button(txt, icone);
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    const acao = opcoes[r.selection]?.[0];
    if (acao === 'ambrosia') { comerAmbrosia(p); return; }
    if (acao === 'selo') { usarSeloCeu(p); return; }
    if (acao !== 'zeus') return;
    const bloco = safe(() => dim.getBlock(onde));
    if (!bloco || bloco.typeId !== 'olimpo:altar_ceu') return;
    if (chefeLutando(dim, c)) { actionbar(p, '§cJá tem um chefão lutando aqui perto!'); return; }
    if (!criativo) {
      const tem = quantosCeu(p, MOEDA);
      if (tem < PRECO_CEU) {
        actionbar(p, `§cFaltam ${PRECO_CEU - tem} pérolas do Ender!`);
        p.sendMessage(`§fPara chamar §eZeus§f você precisa de §e${PRECO_CEU} pérolas do Ender§f (você tem ${tem}). §7Os Endermen deixam pérolas.`);
        return;
      }
      gastar(p, MOEDA, PRECO_CEU);
    }
    // Zeus cai do céu do outro lado do altar
    let d = flat(sub(c, p.location));
    if (!Number.isFinite(d.x) || (d.x === 0 && d.z === 0)) d = { x: 0, y: 0, z: 1 };
    chegadaZeus(dim, c, { x: c.x + d.x * 7, y: block.y - 1, z: c.z + d.z * 7 });
  }).catch(() => {});
}

// ================================================================== Salto do Trovão (graça de Zeus, agachado)
/** @type {Map<string, any>} */
const SALTOS = new Map();
export function saltosDoTrovao() { return SALTOS; }

/** Pula bem alto; lá em cima despenca com tudo e, onde cair, solta um anel de raios que joga os monstros longe. */
export function saltoDoTrovao(p, forte) {
  if (SALTOS.has(p.id)) { actionbar(p, '§eVocê já está no Salto do Trovão!'); return false; }
  if (!pronto(p, 'salto', Math.round(CD_SALTO * (forte ? 0.7 : 1)), 'Salto do Trovão')) return false;
  const dim = p.dimension;
  const v = flat(p.getViewDirection());
  safe(() => p.applyKnockback({ x: v.x * 0.5, z: v.z * 0.5 }, forte ? 1.5 : 1.3));
  eff(p, 'fire_resistance', 200, 0);
  SALTOS.set(p.id, { p, forte, inicio: agora(), subiu: false, caindo: false });
  somZeus(dim, 'trovao', p.location, 0.9, 1.4);
  sound(dim, 'mob.olimpo.combate.mergulho', p.location, 1, 0.8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    particle(dim, i % 2 ? 'minecraft:electric_spark_particle' : 'minecraft:basic_smoke_particle', add(p.location, { x: Math.cos(a) * 1.2, y: 0.1, z: Math.sin(a) * 1.2 }));
  }
  tremor(p, 0.25, 0.3);
  actionbar(p, '§eSalto do Trovão!');
  return true;
}
function passoSaltos(t) {
  for (const [id, sa] of SALTOS) {
    const p = sa.p;
    if (!valid(p) || t - sa.inicio > 140) { SALTOS.delete(id); continue; }
    const dim = p.dimension;
    const vel = safe(() => p.getVelocity()) ?? { x: 0, y: 0, z: 0 };
    const noChao = !!safe(() => p.isOnGround) || !!safe(() => p.isInWater);
    if (!sa.subiu) {
      if (t - sa.inicio >= 3 && !noChao) sa.subiu = true;
      else if (t - sa.inicio > 10) { SALTOS.delete(id); continue; }   // não saiu do chão (teto em cima)
      continue;
    }
    if (!sa.caindo) {
      if (t % 2 === 0) particle(dim, 'minecraft:electric_spark_particle', p.location);
      if (vel.y <= 0.05 || t - sa.inicio > 30) {
        // lá no alto: despenca com tudo para onde está olhando
        sa.caindo = true;
        const v = flat(p.getViewDirection());
        safe(() => p.applyKnockback({ x: v.x * 0.6, z: v.z * 0.6 }, -2.2));
        somZeus(dim, 'zap', p.location, 1, 0.7);
      }
      if (!noChao) continue;
    }
    if (!noChao) {
      particle(dim, 'minecraft:electric_spark_particle', add(p.location, { x: aleat(-0.3, 0.3), y: 1, z: aleat(-0.3, 0.3) }));
      particle(dim, 'minecraft:white_smoke_particle', add(p.location, { x: 0, y: 1.8, z: 0 }));
      continue;
    }
    SALTOS.delete(id);
    pousoDoTrovao(p, sa.forte);
  }
}
/** O pouso: raio no meio, anel de raios abrindo e os monstros voam longe (chefões quase nada). */
export function pousoDoTrovao(p, forte) {
  const dim = p.dimension;
  const c = { ...p.location };
  const area = forte ? 12 : 8;
  const dano = forte ? 12 : 8;
  const outros = (safe(() => dim.getPlayers({ location: c, maxDistance: area + 4 })) ?? []).filter((q) => q.id !== p.id && graca(q) !== 'zeus');
  const livre = (l) => !outros.some((q) => distH(q.location, l) < 3.5);
  raio(dim, c);
  particle(dim, 'minecraft:huge_explosion_emitter', c);
  somZeus(dim, 'impacto', c, 1.6, 0.9);
  sound(dim, 'random.explode', c, 0.6, 0.7);
  tremor(p, 0.6, 0.8);
  for (const q of outros) tremor(q, 0.3, 0.5);
  for (const m of monstros(dim, c, area)) {
    if (m.id === p.id || safe(() => m.matches({ families: ['olimpo_efeito'] }))) continue;
    const d = dist(m.location, c);
    safe(() => m.applyDamage(Math.max(3, Math.round(dano * (1 - d / (area + 2)))), { cause: EntityDamageCause.lightning, damagingEntity: p }));
    arremessar(m, c, 2.4 * (1 - d / (area + 4)) + 0.6, 0.8);
    choqueEm(dim, m.location, 4);
  }
  // anel de raios: o de dentro primeiro, depois o de fora (como uma onda)
  const n = forte ? 10 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = i % 2 ? (forte ? 7 : 6) : 3;
    const l = add(c, { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r });
    system.runTimeout(() => { if (livre(l)) raio(dim, l); }, 2 + (i % 2) * 4 + Math.floor(i / 2));
  }
  for (let k = 1; k <= 4; k++) {
    system.runTimeout(() => {
      const r = k * (area / 4);
      const m = Math.max(10, Math.round(r * 4));
      for (let i = 0; i < m; i++) {
        const a = (i / m) * Math.PI * 2;
        particle(dim, i % 2 ? 'minecraft:electric_spark_particle' : 'minecraft:basic_smoke_particle', add(c, { x: Math.cos(a) * r, y: 0.2, z: Math.sin(a) * r }));
      }
    }, k);
  }
  actionbar(p, '§e§lTROVÃO!');
}
system.runInterval(() => safe(() => passoSaltos(agora())), 1);
// no Salto do Trovão a queda não machuca (o chão é que sente)
world.beforeEvents.entityHurt.subscribe((ev) => {
  const p = ev.hurtEntity;
  if (ev.damageSource.cause !== EntityDamageCause.fall) return;
  if (SALTOS.has(p.id) || (safe(() => p.typeId) === ZEUS) || (safe(() => p.typeId) === AGUIA)) ev.cancel = true;
});

// ================================================================== Raio Mestre (a arma)
function filhoDeZeus(p, avisar = true) {
  if (graca(p) === 'zeus') return true;
  if (avisar) actionbar(p, '§eO Raio Mestre só solta os poderes para os filhos de Zeus.');
  return false;
}
/** Golpe: o choque pula do monstro atingido para até 3 monstros perto. */
export function golpeRaioMestre(p, alvo) {
  if (!valid(p) || !valid(alvo) || !filhoDeZeus(p, false)) return;
  const dim = alvo.dimension;
  choqueEm(dim, alvo.location, 6);
  somZeus(dim, 'zap', alvo.location, 0.8, 1.3);
  const pegos = new Set([alvo.id]);
  let de = add(alvo.location, { x: 0, y: 1, z: 0 });
  let atual = alvo;
  for (let i = 0; i < 3; i++) {
    let prox, md = 6;
    for (const m of monstros(dim, atual.location, 6)) {
      if (pegos.has(m.id)) continue;
      const d = dist(m.location, atual.location);
      if (d < md) { md = d; prox = m; }
    }
    if (!prox) break;
    pegos.add(prox.id);
    const para = add(prox.location, { x: 0, y: 1, z: 0 });
    const origem = de;
    const m = prox;
    system.runTimeout(() => {
      if (!valid(m)) return;
      faisca(dim, origem, para);
      safe(() => m.applyDamage(4, { cause: EntityDamageCause.lightning, damagingEntity: p }));
      eff(m, 'slowness', 20, 1);
      choqueEm(dim, m.location, 4);
    }, (i + 1) * 2);
    de = para;
    atual = prox;
  }
}
/** @type {Map<string, any>} */
const VOANDO = new Map();
/** Usar: arremessa o raio para onde você olha; ele explode em trovão e volta para a sua mão. */
export function arremessarRaioMestre(p) {
  if (!filhoDeZeus(p)) return false;
  if (VOANDO.has(p.id)) { actionbar(p, '§eO Raio Mestre ainda está voando!'); return false; }
  if (!pronto(p, 'raio_mestre', CD_RAIO_MESTRE, 'O Raio Mestre está')) return false;
  safe(() => p.startItemCooldown('olimpo_raio_mestre', CD_RAIO_MESTRE));
  const dim = p.dimension;
  const dir = p.getViewDirection();
  const de = add(p.getHeadLocation(), mul(dir, 1.2));
  const e = safe(() => dim.spawnEntity(RAIO_VOADOR, de));
  VOANDO.set(p.id, { p, e, pos: de, dir, fase: 'ida', n: 0, forte: forcaDoLugar(p) });
  inclinar(e, dir);
  somZeus(dim, 'raio', de, 1, 1.2);
  tremor(p, 0.15, 0.2);
  return true;
}
function explosaoRaioMestre(v, acertado) {
  const p = v.p;
  const dim = p.dimension;
  const l = v.pos;
  const dano = v.forte ? 20 : 10;
  raio(dim, l);
  particle(dim, 'minecraft:huge_explosion_emitter', l);
  somZeus(dim, 'impacto', l, 1.4, 1);
  for (const m of alvos(dim, l, 4)) {
    if (safe(() => m.matches({ families: ['olimpo_efeito'] }))) continue;
    const d = dist(m.location, l);
    const cheio = acertado && m.id === acertado.id;   // quem levou o raio direto leva o dano todo; em volta, menos
    safe(() => m.applyDamage(cheio ? dano : Math.max(4, Math.round(dano * (1 - d / 6))), { cause: EntityDamageCause.lightning, damagingEntity: p }));
    arremessar(m, l, cheio ? 2.2 : 2.2 * (1 - d / 6) + 0.5, 0.6);
    choqueEm(dim, m.location, 4);
  }
  tremorEm(dim, l, 16, 0.3, 0.4);
}
/** Um monstro na frente do raio? (pelo corpo todo: os chefões são altos) */
function monstroNoCaminho(dim, pos) {
  return alvos(dim, pos, 6).find((m) => {
    if (safe(() => m.matches({ families: ['olimpo_efeito'] }))) return false;
    const grande = chefe(m);
    const l = m.location;
    return distH(l, pos) < (grande ? 2.2 : 1.2) && pos.y >= l.y - 0.5 && pos.y <= l.y + (grande ? 5 : 2.2);
  });
}
function passoRaiosMestres() {
  for (const [id, v] of VOANDO) {
    const p = v.p;
    if (!valid(p)) { if (valid(v.e)) safe(() => v.e.remove()); VOANDO.delete(id); continue; }
    const dim = p.dimension;
    v.n++;
    if (v.fase === 'ida') {
      for (let k = 0; k < 3; k++) {
        v.pos = add(v.pos, mul(v.dir, 0.55));
        const bateu = solido(dim, v.pos);
        const monstro = !bateu && monstroNoCaminho(dim, v.pos);
        if (bateu || monstro) { explosaoRaioMestre(v, monstro); v.fase = 'volta'; break; }
      }
      if (v.fase === 'ida' && v.n > 40) v.fase = 'volta';
    } else {
      const alvo = add(p.location, { x: 0, y: 1.2, z: 0 });
      const d = sub(alvo, v.pos);
      if (len(d) < 1.6 || v.n > 140) {
        if (valid(v.e)) safe(() => v.e.remove());
        VOANDO.delete(id);
        somZeus(dim, 'zap', p.location, 0.8, 1.2);
        sound(dim, 'item.trident.return', p.location, 0.8, 1.2);
        continue;
      }
      v.dir = norm(d);
      v.pos = add(v.pos, mul(v.dir, Math.min(1.8, len(d))));
    }
    if (valid(v.e)) safe(() => v.e.teleport(v.pos, { facingLocation: add(v.pos, v.dir), keepVelocity: false }));
    inclinar(v.e, v.dir);   // a ponta aponta para onde ele vai (para cima, para baixo ou de volta para você)
    particle(dim, 'minecraft:electric_spark_particle', v.pos);
  }
}
system.runInterval(() => safe(passoRaiosMestres), 1);
function comRaioMestre(p) { return equip(p, EquipmentSlot.Mainhand)?.typeId === RAIO_MESTRE; }
// no alto do céu ou na chuva o Raio Mestre bate 2x (com a armadura de Zeus é sempre "no céu")
world.beforeEvents.entityHurt.subscribe((ev) => {
  const p = ev.damageSource.damagingEntity;
  if (!p || ev.damageSource.cause !== EntityDamageCause.entityAttack || !ehJogador(p)) return;
  if (!comRaioMestre(p) || graca(p) !== 'zeus' || !forcaDoLugar(p)) return;
  ev.damage = ev.damage * 2;
});

// ================================================================== Filhote de Águia (come carne e cresce até virar montaria)
const CARNES = new Set(['minecraft:beef', 'minecraft:porkchop', 'minecraft:chicken', 'minecraft:mutton', 'minecraft:rabbit', 'minecraft:cooked_beef',
  'minecraft:cooked_porkchop', 'minecraft:cooked_chicken', 'minecraft:cooked_mutton', 'minecraft:cooked_rabbit', 'minecraft:rotten_flesh']);
export const REFEICOES_AGUIA = 10;   // a cada 2 ela fica maior

function domar(e, p, tentativa = 0) {
  const t = safe(() => /** @type {any} */ (e.getComponent('minecraft:tameable')));
  const ok = t && (safe(() => t.isTamed && t.tamedToPlayerId === p.id) || safe(() => t.tame(p)));
  if (!ok && tentativa < 5) system.runTimeout(() => { if (valid(e) && valid(p)) domar(e, p, tentativa + 1); }, 2);
}
function domarMontaria(e, p, tentativa = 0) {
  const t = safe(() => /** @type {any} */ (e.getComponent('minecraft:tamemount')));
  const ok = t && (safe(() => t.isTamed) || safe(() => t.tameToPlayer(true, p)));
  if (!ok && tentativa < 5) system.runTimeout(() => { if (valid(e) && valid(p)) domarMontaria(e, p, tentativa + 1); }, 2);
}
function usarFilhoteAguia(p) {
  const dim = p.dimension;
  const v = flat(p.getViewDirection());
  const loc = add(p.location, mul(v, 1.5));
  const f = safe(() => dim.spawnEntity(FILHOTE, loc, { spawnEvent: 'minecraft:spawn_wild_adult' }));
  if (!f) return;
  domar(f, p);
  if (!isCreative(p)) {
    const c = inventory(p);
    const slot = p.selectedSlotIndex;
    const it = c && c.getItem(slot);
    if (it && it.typeId === FILHOTE) c.setItem(slot, undefined);
  }
  for (let i = 0; i < 6; i++) particle(dim, 'minecraft:heart_particle', add(loc, { x: aleat(-0.5, 0.5), y: aleat(0.4, 1), z: aleat(-0.5, 0.5) }));
  for (let i = 0; i < 6; i++) particle(dim, 'minecraft:white_smoke_particle', add(loc, { x: aleat(-0.5, 0.5), y: aleat(0, 0.8), z: aleat(-0.5, 0.5) }));
  somMob(f, 'ambient', 1);
  title(p, '§eFilhote de Águia!', '§fEle é seu: dê carne para ele crescer', 70);
  p.sendMessage('§eSeu Filhote de Águia §fte segue e te defende. Toque nele para ele sentar ou levantar.');
  p.sendMessage(`§fDê §ecarne§f para ele (${REFEICOES_AGUIA} vezes) e ele cresce até virar uma §6águia de montar§f, que voa mais rápido que o Pégaso e não leva dano de raio!`);
}
function barra(n, total) { return '§e' + '■'.repeat(n) + '§8' + '■'.repeat(Math.max(0, total - n)); }
function alimentarAguia(p, e, comida) {
  if (!valid(p) || !valid(e)) return;
  const ehMontaria = e.typeId === MONTARIA;
  if (!ehMontaria) {
    const t = safe(() => /** @type {any} */ (e.getComponent('minecraft:tameable')));
    const dono = t && safe(() => t.tamedToPlayerId);
    if (dono && dono !== p.id) { actionbar(p, '§cEsse filhote já tem dono!'); return; }
    if (!dono) domar(e, p);
  }
  if (!isCreative(p)) {
    const c = inventory(p);
    const slot = p.selectedSlotIndex;
    const it = c && c.getItem(slot);
    if (!it || it.typeId !== comida) return;
    if (it.amount > 1) { it.amount -= 1; c.setItem(slot, it); } else c.setItem(slot, undefined);
  }
  const dim = e.dimension;
  curar(e, ehMontaria ? 20 : 8);
  sound(dim, 'random.eat', e.location, 1, ehMontaria ? 0.7 : 1.3);
  for (let i = 0; i < 4; i++) particle(dim, 'minecraft:heart_particle', add(e.location, { x: aleat(-0.5, 0.5), y: aleat(0.6, 1.4), z: aleat(-0.5, 0.5) }));
  if (ehMontaria) { actionbar(p, '§6A sua Águia §fcomeu e ficou com a vida cheia de novo!'); return; }
  const n = Math.min(REFEICOES_AGUIA, ((/** @type {number} */ (e.getDynamicProperty('olimpo:comida'))) ?? 0) + 1);
  e.setDynamicProperty('olimpo:comida', n);
  if (n >= REFEICOES_AGUIA) { system.runTimeout(() => crescerAguia(p, e), 10); return; }
  const tam = Math.floor(n / 2);
  if (n % 2 === 0 && tam >= 1) {
    safe(() => e.triggerEvent('olimpo:tam_' + tam));
    for (let i = 0; i < 8; i++) particle(dim, 'minecraft:white_smoke_particle', add(e.location, { x: aleat(-1, 1), y: aleat(0, 1.5), z: aleat(-1, 1) }));
    somMob(e, 'ambient', 1);
    actionbar(p, `§eO filhote cresceu! ${barra(n, REFEICOES_AGUIA)}`);
  } else {
    actionbar(p, `§eFilhote de Águia ${barra(n, REFEICOES_AGUIA)} §f${n}/${REFEICOES_AGUIA}`);
  }
}
/** a última refeição: o filhote vira uma Águia de montar */
function crescerAguia(p, e) {
  if (!valid(e)) return;
  const dim = e.dimension;
  const loc = e.location;
  const nome = safe(() => e.nameTag);
  for (let i = 0; i < 24; i++) particle(dim, i % 3 ? 'minecraft:white_smoke_particle' : 'minecraft:electric_spark_particle', add(loc, { x: aleat(-2, 2), y: aleat(0, 2.5), z: aleat(-2, 2) }));
  const g = safe(() => dim.spawnEntity(MONTARIA, loc, { spawnEvent: 'minecraft:spawn_tame_adult' }));
  if (!g) return;
  safe(() => e.remove());
  if (nome) safe(() => { g.nameTag = nome; });
  if (valid(p)) domarMontaria(g, p);
  somMob(g, 'grito', 1.4);
  tremorEm(dim, loc, 12, 0.25, 0.5);
  if (valid(p)) {
    dar(p, new ItemStack('minecraft:saddle', 1));
    title(p, '§6Sua Águia cresceu!', '§fAgora ela é uma águia de montar', 80);
    p.sendMessage('§6Águia de montar§f: coloque a §esela§f (você ganhou uma) e toque nela para montar. Segure PULAR para levantar voo; no ar ela voa para onde você olha e dá choque nos monstros perto. Carne enche a vida dela.');
  }
}
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
  const e = ev.target;
  const id = e.typeId;
  if (id !== FILHOTE && id !== MONTARIA) return;
  const it = ev.itemStack;
  if (!it || !CARNES.has(it.typeId)) return;
  // a montaria ainda sem dono aceita carne do jeito do jogo (para domar); depois disso, carne só cura
  if (id === MONTARIA && !safe(() => /** @type {any} */ (e.getComponent('minecraft:is_tamed')))) return;
  ev.cancel = true;
  const p = ev.player;
  const comida = it.typeId;
  system.run(() => safe(() => alimentarAguia(p, e, comida)));
});

// ================================================================== registro
system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:raio_mestre', {
    onHitEntity(e) { const quem = e.attackingEntity; const alvo = e.hitEntity; if (e.hadEffect && ehJogador(quem)) system.run(() => safe(() => golpeRaioMestre(quem, alvo))); },
    onUse(e) { const p = e.source; system.run(() => safe(() => arremessarRaioMestre(p))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:filhote_aguia', {
    onUse(e) { const p = e.source; system.run(() => safe(() => usarFilhoteAguia(p))); },
  });
  ev.blockComponentRegistry.registerCustomComponent('olimpo:altar_ceu', {
    onPlayerInteract(e) {
      const p = e.player;
      const block = e.block;
      if (p) system.run(() => safe(() => tocarAltarCeu(block, p)));
    },
  });
});

world.afterEvents.playerLeave.subscribe((ev) => {
  for (const k of RECARGA.keys()) if (k.startsWith(ev.playerId + ':')) RECARGA.delete(k);
  SALTOS.delete(ev.playerId);
  const v = VOANDO.get(ev.playerId);
  if (v && valid(v.e)) safe(() => v.e.remove());
  VOANDO.delete(ev.playerId);
});
