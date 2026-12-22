// Lendas do Olimpo — Etapa 3: Poseidon, o deus dos mares.
// - Templo de Poseidon: um por mundo, no fundo de um oceano fundo (aparece quando alguém passa por cima do mar fundo).
//   Colunas de mármore, prismarinho, um conduíte (todo mundo respira lá embaixo) e colunas de bolhas para subir.
// - Ceto, a serpente gigante, guarda o templo (só uma vez por mundo): mordida forte, enrolar e apertar (solta com
//   3 golpes nela), jato de tinta (cegueira) e investida pela água que joga longe quem estiver no caminho.
//   Vencida, o Altar do Mar abre para sempre e ela deixa o Filhote de Ceto (come peixe, cresce e vira montaria).
// - Altar do Mar: 16 fragmentos de prismarinho chamam Poseidon; lá também se sopra a Concha e se usam os Selos.
// - Poseidon (chefão): cura na água, redemoinho que puxa em espiral, tridente arremessado que volta, onda de choque
//   (pule ou nade por cima), terremoto com pedras caindo, chama 2 Tritões e, com pouca vida, um escudo de bolhas.
// - Vitórias (só quem dá o último golpe): 3 vitórias dão a Concha de Poseidon, que troca a graça (sem volta; só
//   sobe: Poseidon -> Hades -> Zeus). Com a graça de Poseidon cada vitória dá um Selo (armadura ou o Tridente).
// - Graça de Poseidon, agachado: Prisão de Água (monstros presos em bolhas que sobem, flutuam e estouram).
// - Tridente "Marés": o golpe solta um jato de água; usar levanta um Maremoto; na água ou na chuva bate 2x e a
//   correnteza te leva junto. Quem ele derrota vira espuma do mar.
// - Física: tudo com peso (chefões quase não saem do lugar), correnteza, queda com impacto, tremor e sons.
import { world, system, ItemStack, ItemLockMode, EquipmentSlot, EntityDamageCause, GameMode, BlockVolume } from '@minecraft/server';
import { alvos } from './alvos.js';
import { ActionFormData, MessageFormData } from '@minecraft/server-ui';
import { molhado } from './armaduras_deuses.js';
import { arremessar } from './poderes_deuses.js';
import { golpe, somMob } from './fisica.js';
import { chefeEmAtaque } from './combate.js';
import { titulo } from './tela.js';
import { vilaPronta } from './vilas.js';

const PLAYER = 'minecraft:player';
const KEY_GRACA = 'olimpo:graca';
const OVERWORLD = 'minecraft:overworld';
export const KEY_TEMPLO_MAR = 'olimpo:templo_mar';
/** a Ceto, guardiã do templo, já foi vencida neste mundo (o Altar do Mar fica aberto para sempre) */
export const KEY_CETO_VENCIDA = 'olimpo:ceto_vencida';
/** alguém já venceu Poseidon neste mundo (aí Hades aceita ser chamado) */
export const KEY_POSEIDON_VENCIDO = 'olimpo:poseidon_vencido';
/** vitórias sobre Poseidon que contam para a próxima Concha (zera a cada Concha) */
export const KEY_VITORIAS_POSEIDON = 'olimpo:vitorias_poseidon';
export const KEY_VITORIAS_POSEIDON_TOTAL = 'olimpo:vitorias_poseidon_total';
export const CETO = 'olimpo:ceto';
export const POSEIDON = 'olimpo:poseidon';
export const TRIDENTE_VOADOR = 'olimpo:tridente_voador';
export const BOLHA = 'olimpo:bolha';
export const TRITAO = 'olimpo:tritao';
export const CONCHA = 'olimpo:concha_poseidon';
export const SELO = 'olimpo:selo_poseidon';
export const TRIDENTE = 'olimpo:tridente_poseidon';
export const FILHOTE = 'olimpo:filhote_ceto';         // o item e o bichinho têm o mesmo nome
export const MONTARIA = 'olimpo:ceto_montaria';
export const MOEDA = 'minecraft:prismarine_shard';
export const PRECO_MAR = 16;
export const VITORIAS_CONCHA = 3;
export const CD_PRISAO = 500;     // 25 s
export const CD_MAREMOTO = 160;   // 8 s
const SERVO = 'olimpo_servo_poseidon';
const GUARDA = 'olimpo_guarda_mar';
const DONO = 'olimpo:dono';
const GUERREIRO = 'olimpo:sombra_guerreiro';
/** ordem dos Três Grandes: dá para subir (Poseidon -> Hades -> Zeus), nunca descer */
const ORDEM = { poseidon: 1, hades: 2, zeus: 3 };

/** main.js põe aqui: explicar a graça, trocar a relíquia e as falas dos chefões. */
export const ganchosPoseidon = { explicar: undefined, novaReliquia: undefined, falar: undefined };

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
function falar(b, ev, opcoes = {}) { if (ganchosPoseidon.falar) safe(() => ganchosPoseidon.falar(b, ev, opcoes)); }
function lerJSON(k) {
  const s = safe(() => world.getDynamicProperty(k));
  return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined;
}
/** Empurrão de água com direção livre (jogador: knockback; o resto: impulso com peso). */
function empurrar(e, dir, forca, altura) {
  if (!valid(e)) return;
  const d = flat(dir);
  if (ehJogador(e)) { safe(() => e.applyKnockback({ x: d.x * forca, z: d.z * forca }, altura)); return; }
  const peso = chefe(e) ? 0.15 : 1;
  safe(() => e.applyImpulse({ x: d.x * forca * 0.35 * peso, y: altura * peso, z: d.z * forca * 0.35 * peso }));
}
const PASSA = /(air|water|seagrass|kelp|coral_fan|sea_pickle|bubble_column|torch|lantern|vine|carpet)/;
function solido(dim, loc) {
  const b = safe(() => dim.getBlock(loc));
  if (!b) return true;
  return !PASSA.test(safe(() => b.typeId) ?? 'air');
}
function naAgua(dim, loc) { const b = safe(() => dim.getBlock(loc)); return /water|bubble_column|seagrass|kelp/.test(safe(() => b?.typeId) ?? ''); }
/** bolhas embaixo d'água, respingos no seco */
function agua(dim, loc) {
  if (naAgua(dim, loc)) { particle(dim, 'minecraft:basic_bubble_particle', loc); particle(dim, 'minecraft:bubble_column_up_particle', loc); }
  else particle(dim, 'minecraft:water_splash_particle', loc);
}
function aVista(dim, de, para) {
  const v = sub(para, de);
  const d = len(v);
  if (d < 0.5) return true;
  const hit = safe(() => dim.getBlockFromRay(de, norm(v), { maxDistance: d - 0.3, includePassableBlocks: false, includeLiquidBlocks: false }));
  return !hit;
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
  if (falta > 0) { actionbar(p, `§b${texto} descansando... §f${Math.ceil(falta / 20)}s`); return false; }
  RECARGA.set(k, agora() + ticks);
  return true;
}

// ================================================================== Templo de Poseidon (fundo do mar)
let construindo = false;
const MAR = /water|seagrass|kelp|bubble_column|coral_fan|sea_pickle/;
/** Fundo do mar em (x, z): a altura do chão e a profundidade da água (o mar fica em y = 62). */
export function fundoDoMar(dim, x, z) {
  const topo = safe(() => dim.getBlock({ x, y: 62, z }));
  if (!topo || !MAR.test(safe(() => topo.typeId) ?? '')) return undefined;
  for (let y = 61; y > -50; y--) {
    const b = safe(() => dim.getBlock({ x, y, z }));
    if (!b) return undefined;
    if (!MAR.test(safe(() => b.typeId) ?? '')) return { chao: y, prof: 62 - y };
  }
  return undefined;
}
function ehOceano(dim, loc) {
  const id = safe(() => dim.getBiome(loc)?.id);
  if (typeof id !== 'string') return true;   // sem bioma: decide só pela profundidade
  return id.includes('ocean');
}

/** Acha um lugar a uns 24-32 blocos do jogador, no fundo do mar, plano e fundo o bastante para o templo. */
function acharLugarMar(p) {
  const dim = p.dimension;
  const base = p.location;
  let melhor;
  for (const d of [24, 32, 16]) {
    for (let a = 0; a < 360; a += 45) {
      const cx = Math.floor(base.x + Math.cos((a * Math.PI) / 180) * d);
      const cz = Math.floor(base.z + Math.sin((a * Math.PI) / 180) * d);
      if (vilaPronta(cx, cz, 10)) continue;   // o cais da Vila do Litoral fica livre
      const cantos = [[-12, -12], [12, -12], [-12, 12], [12, 12]];
      if (!cantos.every(([dx, dz]) => safe(() => dim.isChunkLoaded({ x: cx + dx, y: 40, z: cz + dz })))) continue;
      const amostras = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [10, 10], [-10, 10], [10, -10], [-10, -10]];
      const chaos = [];
      let ok = true;
      for (const [dx, dz] of amostras) {
        const f = fundoDoMar(dim, cx + dx, cz + dz);
        if (!f || f.chao > 46 || f.chao < -40) { ok = false; break; }   // o templo (15 de altura) tem que caber embaixo d'água
        chaos.push(f.chao);
      }
      if (!ok) continue;
      const alto = Math.max(...chaos), baixo = Math.min(...chaos);
      if (alto - baixo > 9) continue;
      const nota = alto - baixo;
      if (!melhor || nota < melhor.nota) melhor = { x: cx, y: alto + 1, z: cz, nota };
    }
    if (melhor) break;
  }
  return melhor;
}

/** Constrói o templo aos pouquinhos (um pedaço por vez, sem travar o jogo). 'y' é o piso. */
export function* construirTemploMar(dim, cx, y, cz) {
  const P = (dx, dy, dz) => ({ x: cx + dx, y: y + dy, z: cz + dz });
  const V = (x1, y1, z1, x2, y2, z2) => new BlockVolume(P(x1, y1, z1), P(x2, y2, z2));
  const encher = (vol, id, opcoes) => safe(() => dim.fillBlocks(vol, id, opcoes));
  const pos = (dx, dy, dz, id) => safe(() => dim.setBlockType(P(dx, dy, dz), id));
  const AGUA = { blockFilter: { includeTypes: ['minecraft:water', 'minecraft:flowing_water', 'minecraft:seagrass', 'minecraft:kelp', 'minecraft:air', 'minecraft:bubble_column'] } };

  // alicerce de prismarinho por baixo (o templo não fica flutuando onde o fundo é mais baixo)
  encher(V(-11, -7, -11, 11, -2, 11), 'minecraft:prismarine', AGUA);
  yield;
  encher(V(-11, -1, -11, 11, -1, 11), 'minecraft:dark_prismarine');
  yield;
  // o salão fica cheio de água (a luta é embaixo d'água): areia, pedra e algas somem
  encher(V(-11, 1, -11, 11, 15, 11), 'minecraft:water');
  yield;
  // piso de tijolos de prismarinho, borda escura e um caminho de mármore em cruz
  encher(V(-10, 0, -10, 10, 0, 10), 'minecraft:prismarine_bricks');
  for (const borda of [V(-10, 0, -10, 10, 0, -10), V(-10, 0, 10, 10, 0, 10), V(-10, 0, -10, -10, 0, 10), V(10, 0, -10, 10, 0, 10)]) encher(borda, 'minecraft:dark_prismarine');
  encher(V(-1, 0, -9, 1, 0, 9), 'minecraft:smooth_quartz');
  encher(V(-9, 0, -1, 9, 0, 1), 'minecraft:smooth_quartz');
  yield;
  // luz no chão
  for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5], [-9, -3], [9, -3], [-9, 3], [9, 3], [-3, -9], [3, -9]]) pos(dx, 0, dz, 'minecraft:sea_lantern');
  yield;
  // colunas de mármore com base e capitel esculpidos
  const COL = [[-8, -8], [-8, -3], [-8, 3], [-8, 8], [8, -8], [8, -3], [8, 3], [8, 8], [-3, -8], [3, -8], [-3, 8], [3, 8]];
  for (const [dx, dz] of COL) {
    pos(dx, 1, dz, 'minecraft:chiseled_quartz_block');
    encher(V(dx, 2, dz, dx, 8, dz), 'minecraft:quartz_pillar');
    pos(dx, 9, dz, 'minecraft:chiseled_quartz_block');
  }
  yield;
  // viga de mármore, friso de prismarinho e lanternas do mar nos cantos
  for (const [a, b] of [[V(-8, 10, -8, 8, 10, -8), V(-8, 11, -8, 8, 11, -8)], [V(-8, 10, 8, 8, 10, 8), V(-8, 11, 8, 8, 11, 8)],
    [V(-8, 10, -8, -8, 10, 8), V(-8, 11, -8, -8, 11, 8)], [V(8, 10, -8, 8, 10, 8), V(8, 11, -8, 8, 11, 8)]]) {
    encher(a, 'minecraft:smooth_quartz');
    encher(b, 'minecraft:prismarine_bricks');
  }
  for (let k = -8; k <= 8; k += 2) { pos(k, 11, -8, 'minecraft:dark_prismarine'); pos(k, 11, 8, 'minecraft:dark_prismarine'); pos(-8, 11, k, 'minecraft:dark_prismarine'); pos(8, 11, k, 'minecraft:dark_prismarine'); }
  for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) pos(dx, 10, dz, 'minecraft:sea_lantern');
  yield;
  // frontões gregos (triângulos) na frente e atrás; o meio fica aberto para a luz e para subir nadando
  for (const dz of [-8, 8]) {
    encher(V(-6, 12, dz, 6, 12, dz), 'minecraft:smooth_quartz');
    encher(V(-4, 13, dz, 4, 13, dz), 'minecraft:smooth_quartz');
    encher(V(-2, 14, dz, 2, 14, dz), 'minecraft:smooth_quartz');
    pos(0, 13, dz, 'minecraft:sea_lantern');
  }
  yield;
  // trono de Poseidon, no fundo, com ouro
  encher(V(-2, 1, 9, 2, 4, 9), 'minecraft:dark_prismarine');
  pos(0, 5, 9, 'minecraft:gold_block');
  pos(-2, 5, 9, 'minecraft:prismarine_bricks'); pos(2, 5, 9, 'minecraft:prismarine_bricks');
  pos(0, 1, 8, 'minecraft:prismarine_bricks');
  pos(-1, 1, 8, 'minecraft:dark_prismarine'); pos(1, 1, 8, 'minecraft:dark_prismarine');
  pos(-1, 2, 8, 'minecraft:dark_prismarine'); pos(1, 2, 8, 'minecraft:dark_prismarine');
  yield;
  // corais coloridos na borda
  const CORAIS = ['minecraft:tube_coral_block', 'minecraft:brain_coral_block', 'minecraft:bubble_coral_block', 'minecraft:fire_coral_block', 'minecraft:horn_coral_block'];
  let n = 0;
  for (const [dx, dz] of [[-10, -6], [-10, 6], [10, -6], [10, 6], [-6, -10], [6, -10], [-6, 10], [6, 10], [-10, 0], [10, 0]]) pos(dx, 1, dz, CORAIS[n++ % CORAIS.length]);
  yield;
  // colunas de bolhas nos cantos: levam você para cima (areia das almas embaixo)
  for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) pos(dx, 0, dz, 'minecraft:soul_sand');
  yield;
  // o altar no meio, sobre um degrau
  encher(V(-2, 1, -2, 2, 1, 2), 'minecraft:dark_prismarine');
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) pos(dx, 1, dz, 'minecraft:sea_lantern');
  pos(0, 2, 0, 'olimpo:altar_mar');
  yield;
  // conduíte pendurado em cima do altar, com moldura parcial (30 blocos): dá respiração para todos no templo,
  // mas não ataca ninguém (só atacaria com a moldura completa de 42)
  for (let a = -2; a <= 2; a++) {
    for (let b = -2; b <= 2; b++) {
      if (Math.abs(a) !== 2 && Math.abs(b) !== 2) continue;
      pos(a, 7, b, (a + b) % 2 === 0 ? 'minecraft:prismarine_bricks' : 'minecraft:prismarine');   // anel deitado
      pos(a, 7 + b, 0, (a + b) % 2 === 0 ? 'minecraft:prismarine_bricks' : 'minecraft:prismarine');   // anel em pé
    }
  }
  pos(0, 7, 0, 'minecraft:conduit');
}

/** Tenta construir o templo perto do jogador (só uma vez por mundo). */
export function tentarTemploMar(p, tentativa = 0) {
  if (construindo || world.getDynamicProperty(KEY_TEMPLO_MAR)) return false;
  if (!valid(p) || safe(() => p.dimension.id) !== OVERWORLD) return false;
  const lugar = acharLugarMar(p);
  if (!lugar) {
    if (tentativa < 3) system.runTimeout(() => tentarTemploMar(p, tentativa + 1), 100);
    return false;
  }
  construindo = true;
  const dim = p.dimension;
  system.runJob((function* () {
    try {
      yield* construirTemploMar(dim, lugar.x, lugar.y, lugar.z);
      const altar = { x: lugar.x, y: lugar.y + 2, z: lugar.z };
      world.setDynamicProperty(KEY_TEMPLO_MAR, JSON.stringify(altar));
      if (!world.getDynamicProperty(KEY_CETO_VENCIDA)) acordarCeto(dim, altar);
      for (const q of world.getAllPlayers()) {
        if (safe(() => q.dimension.id) !== OVERWORLD) continue;
        const perto = distH(q.location, altar) < 160;
        if (perto) title(q, '§bO Templo de Poseidon surgiu!', `§fNo fundo do mar: X ${altar.x}  Y ${altar.y}  Z ${altar.z}`, 90);
        q.sendMessage(`§bO Templo de Poseidon §fapareceu no fundo do mar em §eX ${altar.x}, Y ${altar.y}, Z ${altar.z}§f.`);
        q.sendMessage('§3A Ceto, serpente gigante, guarda o templo! §fVença a guardiã (só uma vez por mundo) e o §bAltar do Mar§f abre: lá você chama §bPoseidon§f com §e16 fragmentos de prismarinho§f.');
        q.sendMessage('§7Lá embaixo o conduíte deixa todo mundo respirar. As colunas de bolhas nos cantos levam você para cima.');
      }
      sound(dim, 'mob.olimpo.poseidon.concha', altar, 1, 0.7);
    } finally {
      construindo = false;
    }
  })());
  return true;
}

/** Procura o mar fundo embaixo de quem está no mundo normal (a cada 5 s). */
function procurarMar() {
  if (construindo || world.getDynamicProperty(KEY_TEMPLO_MAR)) return;
  for (const p of world.getAllPlayers()) {
    if (!valid(p) || safe(() => p.dimension.id) !== OVERWORLD) continue;
    const l = p.location;
    if (l.y < 30 || l.y > 140) continue;
    if (!ehOceano(p.dimension, l)) continue;
    const f = fundoDoMar(p.dimension, Math.floor(l.x), Math.floor(l.z));
    if (!f || f.prof < 16) continue;
    if (tentarTemploMar(p)) return;
  }
}
system.runInterval(() => safe(procurarMar), 100);

world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  const p = ev.player;
  system.runTimeout(() => {
    const t = lerJSON(KEY_TEMPLO_MAR);
    if (t && valid(p)) p.sendMessage(`§bTemplo de Poseidon: §eX ${t.x}, Y ${t.y}, Z ${t.z} §7(no fundo do mar)`);
  }, 200);
});

// ================================================================== Ceto, a guardiã do templo
let guardaEm = -9999;
let semGuarda = 0;
/** onde a Ceto espera: na frente do altar, nadando */
export function lugarDaCeto(t) { return { x: t.x + 0.5, y: t.y + 1, z: t.z - 6.5 }; }
/** A Ceto aparece no templo. Revanche (Missões dos deuses): ela volta só para a luta da missão, sem o filhote. */
export function acordarCeto(dim, t, revanche = false) {
  const spot = lugarDaCeto(t);
  const g = safe(() => dim.spawnEntity(CETO, spot));
  if (!g) return undefined;
  guardaEm = agora();
  safe(() => g.addTag(GUARDA));
  if (revanche) { safe(() => g.triggerEvent('olimpo:revanche')); safe(() => g.addTag('olimpo:revanche')); }
  for (let i = 0; i < 20; i++) agua(dim, add(spot, { x: aleat(-2, 2), y: aleat(0, 2.5), z: aleat(-3, 3) }));
  somMob(g, 'grito', 1.6);
  tremorEm(dim, spot, 48, 0.35, 1.2);
  return g;
}
export function vigiarMar() {
  if (world.getDynamicProperty(KEY_CETO_VENCIDA)) return;
  const t = lerJSON(KEY_TEMPLO_MAR);
  if (!t) return;
  const perto = world.getAllPlayers().find((q) => valid(q) && safe(() => q.dimension.id) === OVERWORLD && distH(q.location, t) < 64);
  if (!perto) { semGuarda = 0; return; }
  const dim = perto.dimension;
  const spot = lugarDaCeto(t);
  if (!safe(() => dim.isChunkLoaded(spot))) return;
  const g = (safe(() => dim.getEntities({ type: CETO, location: spot, maxDistance: 96 })) ?? [])[0];
  if (g) {
    semGuarda = 0;
    const longe = distH(g.location, spot) > 24;
    const lutando = jogadoresPerto(dim, g.location, 16).length > 0;
    if (longe && !lutando) {
      for (let i = 0; i < 8; i++) agua(dim, add(g.location, { x: aleat(-1, 1), y: i * 0.4, z: aleat(-1, 1) }));
      safe(() => g.teleport(spot));
    }
    return;
  }
  if (++semGuarda < 2 || agora() - guardaEm < 600) return;
  semGuarda = 0;
  acordarCeto(dim, t);
}
system.runInterval(() => safe(vigiarMar), 100);

/** @type {Map<string, any>} */
const CS = new Map();
function estCeto(b) {
  let s = CS.get(b.id);
  if (!s) { const t = agora(); s = { enrolar: t + 160, tinta: t + 100, investida: t + 220, prende: null, carga: null, preparo: null }; CS.set(b.id, s); }
  return s;
}
/** a Ceto está no meio de um poder (o combate novo espera) */
export function cetoOcupada(b) { const s = CS.get(b.id); return !!s && (!!s.prende || !!s.carga || !!s.preparo); }
/** Para os testes: o estado da Ceto. */
export function estadoCeto(b) { return CS.get(b.id); }

function cetoPasso(b, t) {
  const s = estCeto(b);
  const furia = !!b.getDynamicProperty('olimpo:furia');
  if (s.prende) { passoEnrolar(b, s, t); return; }
  if (s.carga) { passoInvestida(b, s, t); return; }
  if (s.preparo) {
    if (t >= s.preparo.em) iniciarInvestida(b, s);
    else for (let i = 0; i < 3; i++) agua(b.dimension, add(b.location, { x: aleat(-1.5, 1.5), y: aleat(0, 1.6), z: aleat(-1.5, 1.5) }));
    return;
  }
  if (chefeEmAtaque(b)) return;
  const alvo = maisPerto(b, 32);
  if (!alvo) return;
  if (alvo.d <= 4.5 && t >= s.enrolar) { comecarEnrolar(b, s, alvo.p, furia); return; }
  if (alvo.d <= 12 && t >= s.tinta && aVista(b.dimension, b.getHeadLocation(), add(alvo.p.location, { x: 0, y: 1, z: 0 }))) { jatoDeTinta(b, s, alvo.p, furia); return; }
  if (alvo.d >= 6 && alvo.d <= 26 && t >= s.investida) prepararInvestida(b, s, alvo.p, furia);
}

// --- Enrolar: agarra, aperta por 3 s; 3 golpes nela e você se solta
function comecarEnrolar(b, s, p, furia) {
  s.enrolar = agora() + (furia ? 260 : 340);
  s.prende = { p, ate: agora() + 60, golpes: 0, aperto: agora() + 16 };
  safe(() => b.playAnimation('animation.olimpo.ceto.enrolar', { blendOutTime: 0.3 }));
  somMob(b, 'enrolar', 1.4);
  falar(b, 'enrolar', { espera: 300 });
  eff(b, 'slowness', 60, 10);
  title(p, '§3A Ceto te enrolou!', '§fBata nela 3 vezes para se soltar!', 40);
  tremor(p, 0.35, 0.5);
}
function pontoDoAperto(b) {
  const v = flat(b.getViewDirection());
  return add(b.location, { x: -v.x * 2.2, y: 0.7, z: -v.z * 2.2 });
}
function passoEnrolar(b, s, t) {
  const pr = s.prende;
  const p = pr.p;
  if (!valid(p) || (hp(p)?.currentValue ?? 1) <= 0 || isCreative(p)) { s.prende = null; return; }
  if (pr.golpes >= 3 || t >= pr.ate) { soltar(b, s, pr.golpes >= 3); return; }
  // o corpo da serpente segura o jogador no meio das voltas (ele balança junto com ela)
  const c = pontoDoAperto(b);
  safe(() => p.teleport(add(c, { x: Math.sin(t * 0.5) * 0.08, y: 0, z: Math.cos(t * 0.5) * 0.08 }), { keepVelocity: false }));
  if (t >= pr.aperto) {
    pr.aperto = t + 20;
    ferir(p, 3, b);
    tremor(p, 0.3, 0.4);
    sound(b.dimension, 'random.hurt', p.location, 0.6, 0.6);
    for (let i = 0; i < 4; i++) agua(b.dimension, add(p.location, { x: aleat(-0.6, 0.6), y: aleat(0.5, 1.8), z: aleat(-0.6, 0.6) }));
  }
  actionbar(p, `§3Apertando! §fGolpes para se soltar: §b${'■'.repeat(pr.golpes)}§8${'■'.repeat(3 - pr.golpes)}`);
}
function soltar(b, s, porGolpes) {
  const p = s.prende && s.prende.p;
  s.prende = null;
  if (!valid(p)) return;
  // ela solta e o corpo desenrola com força: o jogador sai voando
  arremessar(p, b.location, porGolpes ? 1.6 : 2.4, porGolpes ? 0.45 : 0.6);
  for (let i = 0; i < 10; i++) agua(b.dimension, add(p.location, { x: aleat(-1, 1), y: aleat(0, 2), z: aleat(-1, 1) }));
  if (porGolpes) {
    eff(b, 'slowness', 40, 3);
    somMob(b, 'hurt', 1.3);
    actionbar(p, '§bVocê se soltou da Ceto!');
  } else {
    actionbar(p, '§3A Ceto te jogou longe!');
  }
}

// --- Jato de tinta: cegueira por 4 s em quem estiver na frente
function jatoDeTinta(b, s, p, furia) {
  s.tinta = agora() + (furia ? 150 : 220);
  const dim = b.dimension;
  const boca = b.getHeadLocation();
  const dir = norm(sub(add(p.location, { x: 0, y: 1, z: 0 }), boca));
  somMob(b, 'tinta', 1.3);
  golpe(b, false);
  falar(b, 'tinta', { espera: 300 });
  for (let k = 1; k <= 13; k++) {
    system.runTimeout(() => {
      const c = add(boca, mul(dir, k));
      const abre = k * 0.12;   // a nuvem de tinta abre como um cone
      for (let i = 0; i < 3; i++) {
        const l = add(c, { x: aleat(-abre, abre), y: aleat(-abre, abre), z: aleat(-abre, abre) });
        particle(dim, 'minecraft:squid_ink_bubble', l);
        particle(dim, 'minecraft:basic_smoke_particle', l);
      }
    }, Math.floor(k / 2));
  }
  for (const q of jogadoresPerto(dim, boca, 13)) {
    const to = sub(add(q.location, { x: 0, y: 1, z: 0 }), boca);
    if (dot(norm(to), dir) < 0.8) continue;
    const atraso = Math.max(1, Math.floor(len(to) / 2));
    system.runTimeout(() => {
      if (!valid(q)) return;
      eff(q, 'blindness', 80, 0, true);
      eff(q, 'slowness', 40, 1);
      empurrar(q, dir, 0.6, 0.1);   // a pressão do jato
      actionbar(q, '§8Tinta! Você não enxerga nada por 4 s!');
    }, atraso);
  }
}

// --- Investida: avisa, dispara pela água em linha reta e joga longe quem estiver no caminho
function prepararInvestida(b, s, p, furia) {
  s.investida = agora() + (furia ? 200 : 280);
  s.preparo = { em: agora() + 16, alvo: p };
  somMob(b, 'grito', 1.2);
  falar(b, 'investida', { espera: 300 });
  eff(b, 'slowness', 16, 10);
  for (const q of jogadoresPerto(b.dimension, b.location, 28)) actionbar(q, '§3A Ceto vai avançar! §fSaia da frente!');
}
function iniciarInvestida(b, s) {
  const alvo = s.preparo.alvo;
  s.preparo = null;
  const mira = valid(alvo) ? add(alvo.location, { x: 0, y: 0.5, z: 0 }) : add(b.location, mul(flat(b.getViewDirection()), 10));
  const d = sub(mira, b.location);
  const dir = norm({ x: d.x, y: Math.max(-0.5, Math.min(0.5, d.y / (len(d) || 1))) * (len(d) || 1), z: d.z });
  s.carga = { dir, passo: 0, max: 18, atingidos: new Set() };
  somMob(b, 'investida', 1.6);
  golpe(b, false);
}
function passoInvestida(b, s, t) {
  const c = s.carga;
  const dim = b.dimension;
  c.passo++;
  const prox = add(b.location, mul(c.dir, 1.6));
  const cabeca = add(prox, { x: c.dir.x * 1.5, y: 1, z: c.dir.z * 1.5 });
  if (solido(dim, cabeca) || c.passo > c.max) {
    s.carga = null;
    if (c.passo <= c.max) {   // bateu na pedra: estrondo e fica tonta
      eff(b, 'slowness', 50, 4);
      sound(dim, 'random.explode', cabeca, 0.5, 0.6);
      tremorEm(dim, cabeca, 16, 0.35, 0.6);
      for (let i = 0; i < 8; i++) particle(dim, 'minecraft:basic_smoke_particle', add(cabeca, { x: aleat(-1, 1), y: aleat(-0.5, 1), z: aleat(-1, 1) }));
    }
    return;
  }
  safe(() => b.teleport(prox, { facingLocation: add(prox, mul(c.dir, 4)), keepVelocity: false }));
  // esteira de bolhas atrás dela
  for (let i = 0; i < 4; i++) agua(dim, add(b.location, { x: -c.dir.x * i + aleat(-0.6, 0.6), y: aleat(0.3, 1.5), z: -c.dir.z * i + aleat(-0.6, 0.6) }));
  for (const e of safe(() => dim.getEntities({ location: add(prox, { x: 0, y: 0.8, z: 0 }), maxDistance: 2.8 })) ?? []) {
    if (e.id === b.id || c.atingidos.has(e.id) || !safe(() => e.hasComponent('minecraft:health'))) continue;
    const tid = safe(() => e.typeId);
    if (tid === 'minecraft:item' || tid === 'minecraft:xp_orb' || safe(() => e.matches({ families: ['olimpo_efeito'] }))) continue;
    if (ehJogador(e) && isCreative(e)) continue;
    c.atingidos.add(e.id);
    ferir(e, ehJogador(e) ? 10 : 8, b);
    // a serpente passa por cima: joga para o lado e para cima
    const lado = flat(sub(e.location, b.location));
    empurrar(e, add(mul(c.dir, 0.7), mul(lado, 0.6)), 2.8, 0.6);
    if (ehJogador(e)) tremor(e, 0.45, 0.5);
    sound(dim, 'mob.olimpo.combate.pancada', e.location, 1, 0.7);
  }
}

// mordida forte: o golpe da Ceto sacode e empurra (com peso)
world.afterEvents.entityHitEntity.subscribe((ev) => {
  const b = ev.damagingEntity;
  const id = safe(() => b.typeId);
  if (id !== CETO && id !== POSEIDON) return;
  const alvo = ev.hitEntity;
  golpe(b, true);
  if (!valid(alvo)) return;
  arremessar(alvo, b.location, id === CETO ? 1.4 : 1.2, 0.3);
  if (ehJogador(alvo)) tremor(alvo, 0.25, 0.3);
  for (let i = 0; i < 4; i++) agua(alvo.dimension, add(alvo.location, { x: aleat(-0.5, 0.5), y: aleat(0.5, 1.5), z: aleat(-0.5, 0.5) }));
});

// 3 golpes na Ceto soltam quem ela enrolou
world.afterEvents.entityHurt.subscribe((ev) => {
  const b = ev.hurtEntity;
  if (safe(() => b.typeId) !== CETO) return;
  const s = CS.get(b.id);
  const quem = ev.damageSource.damagingEntity;
  if (!s || !s.prende || !quem || quem.id !== s.prende.p.id) return;
  s.prende.golpes++;
  sound(b.dimension, 'mob.olimpo.combate.pancada', b.location, 0.8, 1.2);
});

function cetoVencida(loc) {
  if (world.getDynamicProperty(KEY_CETO_VENCIDA)) return;
  world.setDynamicProperty(KEY_CETO_VENCIDA, true);
  for (const q of world.getAllPlayers()) {
    if (safe(() => q.dimension.id) !== OVERWORLD) continue;
    if (loc && distH(q.location, loc) < 96) system.runTimeout(() => { if (valid(q)) title(q, '§3A guardiã caiu!', '§fO Altar do Mar está aberto para sempre', 90); }, 80);
    q.sendMessage('§3A Ceto foi vencida! §fO §bAltar do Mar§f está aberto: lá você chama §bPoseidon§f (§e16 fragmentos de prismarinho§f) e usa as Conchas e os Selos.');
    q.sendMessage('§7Ela deixou o §bFilhote de Ceto§7: use o item, dê peixe para ele 10 vezes e ele vira uma serpente de montar.');
  }
}

// ================================================================== Poseidon (chefão)
/** @type {Map<string, any>} */
const PS = new Map();
function estPoseidon(b) {
  let s = PS.get(b.id);
  if (!s) {
    const t = agora();
    s = { red: t + 160, tri: t + 60, onda: t + 120, terra: t + 260, tritoes: t + 200, redemoinho: null, ondaAtiva: null, terremoto: null, tridente: null,
      escudoUsado: false, escudoAte: 0, bolha: undefined, furioso: false };
    PS.set(b.id, s);
  }
  return s;
}
/** Poseidon no meio de um poder (o combate novo espera) */
export function poseidonOcupado(b) {
  const s = PS.get(b.id);
  if (s) return !!s.redemoinho || !!s.ondaAtiva || !!s.terremoto || !!s.armando;
  return cetoOcupada(b);
}
/** Para os testes: o estado do chefão. */
export function estadoPoseidon(b) { return PS.get(b.id); }
function mao(b) {
  const v = flat(b.getViewDirection());
  return add(b.location, { x: -v.z * 0.8, y: 2.7, z: v.x * 0.8 });
}
/** Toca um movimento do chefão (as animações ficam em gen/anims_deuses.py). */
function anim(e, nome, blend = 0.2) {
  const id = safe(() => e.typeId);
  if (id) safe(() => e.playAnimation(`animation.olimpo.${id.slice(7)}.${nome}`, { blendOutTime: blend }));
}
/** Inclinação do tridente voando (a ponta aponta para onde ele vai). */
function inclinar(e, dir) {
  const g = Math.max(-89, Math.min(89, (-Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI));
  safe(() => e.setProperty('olimpo:incl', Math.round(g * 10) / 10));
}
// tridente voando: velocidade (blocos por tick, a água segura), peso (quanto cai por tick) e a volta (acelera)
const VEL_TRI = 1.3, VEL_TRI_AGUA = 0.95, PESO_TRI = 0.03, VOLTA_TRI = 1.5;

function poseidonPasso(b, t) {
  const s = estPoseidon(b);
  const dim = b.dimension;
  // o mar cura Poseidon devagar
  if (t % 20 === 0 && safe(() => b.isInWater)) {
    curar(b, 1);
    if (t % 60 === 0) particle(dim, 'minecraft:villager_happy', add(b.location, { x: 0, y: 3.6, z: 0 }));
  }
  if (!s.escudoUsado && vida(b) <= 0.3) escudoDeBolhas(b, s);
  if (s.escudoAte) passoEscudo(b, s, t);
  if (s.redemoinho) { passoRedemoinho(b, s, t); return; }
  if (s.ondaAtiva) { passoOnda(b, s); return; }
  if (s.terremoto) { passoTerremoto(b, s, t); return; }
  if (s.armando) {
    // braço armado: vira para o alvo e só solta no fim do movimento
    const al = s.armando.alvo;
    if (valid(al) && t % 2 === 0) safe(() => b.teleport(b.location, { facingLocation: al.location, keepVelocity: true }));
    if (t >= s.armando.ate) soltarTridente(b, s);
    return;
  }
  if (chefeEmAtaque(b)) return;
  const alvo = maisPerto(b, 40);
  if (!alvo) return;
  const k = s.furioso ? 0.6 : (b.getDynamicProperty('olimpo:furia') ? 0.8 : 1);   // furioso: tudo mais rápido
  if (t >= s.tritoes) { s.tritoes = t + Math.round(520 * k); chamarTritoes(b); return; }
  if (alvo.d <= 9 && t >= s.onda) { s.onda = t + Math.round(180 * k); comecarOnda(b, s); return; }
  if (alvo.d <= 16 && t >= s.red) { s.red = t + Math.round(320 * k); comecarRedemoinho(b, s); return; }
  if (t >= s.terra) { s.terra = t + Math.round(420 * k); comecarTerremoto(b, s); return; }
  if (!s.tridente && alvo.d >= 6 && alvo.d <= 28 && t >= s.tri && aVista(dim, mao(b), add(alvo.p.location, { x: 0, y: 1, z: 0 }))) {
    s.tri = t + Math.round(130 * k);
    arremessarTridente(b, s, alvo.p);
  }
}

// --- Redemoinho: puxa em espiral para perto dele (os filhos de Poseidon aguentam melhor)
const RAIO_REDEMOINHO = 14;
function comecarRedemoinho(b, s) {
  s.redemoinho = { ate: agora() + 70 };
  somMob(b, 'redemoinho', 1.6);
  falar(b, 'redemoinho', { espera: 300 });
  anim(b, 'redemoinho');
  eff(b, 'slowness', 70, 10);
  for (const q of jogadoresPerto(b.dimension, b.location, RAIO_REDEMOINHO + 4)) actionbar(q, '§bRedemoinho! §fNade para longe de Poseidon!');
}
function passoRedemoinho(b, s, t) {
  const dim = b.dimension;
  const c = b.location;
  if (t >= s.redemoinho.ate) { s.redemoinho = null; return; }
  // os braços do redemoinho (bolhas girando e subindo)
  for (let braco = 0; braco < 3; braco++) {
    for (let r = 1.5; r <= RAIO_REDEMOINHO; r += 2.5) {
      const a = t * 0.3 + braco * 2.094 + r * 0.35;
      agua(dim, add(c, { x: Math.cos(a) * r, y: 0.3 + r * 0.12, z: Math.sin(a) * r }));
    }
  }
  if (t % 30 === 0) somMob(b, 'redemoinho', 1.2);
  for (const q of jogadoresPerto(dim, c, RAIO_REDEMOINHO)) {
    const v = sub(c, q.location);
    const d = Math.hypot(v.x, v.z);
    const dentro = flat(v);
    const giro = { x: -dentro.z, y: 0, z: dentro.x };
    let forca = 0.22 + 0.28 * (1 - d / RAIO_REDEMOINHO);
    if (graca(q) === 'poseidon') forca *= 0.4;
    const dir = norm(add(mul(dentro, 0.75), mul(giro, 0.65)));
    const vertical = q.location.y > c.y + 1 ? -0.08 : 0.04;   // a água suga para baixo
    safe(() => q.applyKnockback({ x: dir.x * forca, z: dir.z * forca }, vertical));
    if (d < 2.4 && t % 10 === 0) { ferir(q, 2, b); tremor(q, 0.2, 0.3); }
  }
}

// --- Tridente arremessado: voa, acerta e volta para a mão dele
function arremessarTridente(b, s, p) {
  // arma o braço como quem joga um dardo (0,5 s); o tridente sai no fim do movimento
  s.armando = { ate: agora() + 10, alvo: p };
  anim(b, 'arremesso');
  eff(b, 'slowness', 12, 10);
  falar(b, 'tridente', { espera: 400 });
}
function soltarTridente(b, s) {
  const p = s.armando?.alvo;
  s.armando = null;
  const dim = b.dimension;
  const olhar = safe(() => b.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const peito = valid(p) ? add(p.location, { x: 0, y: 1, z: 0 }) : add(mao(b), mul(olhar, 12));
  const de = add(mao(b), mul(norm({ x: peito.x - b.location.x, y: 0, z: peito.z - b.location.z }), 0.8));
  const dir = norm(sub(peito, de));
  const v0 = naAgua(dim, de) ? VEL_TRI_AGUA : VEL_TRI;
  // mira um pouco para cima: o tridente é pesado e cai no caminho
  const vel = mul(dir, v0);
  vel.y += 0.5 * PESO_TRI * (dist(de, peito) / v0);
  const e = safe(() => dim.spawnEntity(TRIDENTE_VOADOR, de));
  if (!e) return;
  safe(() => b.setProperty('olimpo:sem_tridente', true));
  somMob(b, 'tridente', 1.4);
  s.tridente = { e, pos: de, vel, dir: norm(vel), fase: 'ida', n: 0, espera: 0, atingidos: new Set() };
  inclinar(e, s.tridente.dir);
  safe(() => e.teleport(de, { facingLocation: add(de, s.tridente.dir), keepVelocity: false }));
}
function devolverTridente(b, s, pegou = false) {
  const tr = s.tridente;
  s.tridente = null;
  if (tr && valid(tr.e)) safe(() => tr.e.remove());
  if (valid(b)) {
    safe(() => b.setProperty('olimpo:sem_tridente', false));
    // o tridente bate na mão com o peso dele: o braço e o corpo vão um pouco para trás
    if (pegou && tr) safe(() => b.applyImpulse({ x: tr.dir.x * 0.25, y: 0, z: tr.dir.z * 0.25 }));
    sound(b.dimension, 'item.trident.return', b.location, 1, 0.8);
  }
}
function passoTridente(b, s) {
  const tr = s.tridente;
  if (!valid(b)) { if (valid(tr.e)) safe(() => tr.e.remove()); s.tridente = null; return; }
  if (!valid(tr.e)) { devolverTridente(b, s); return; }
  const dim = b.dimension;
  tr.n++;
  if (tr.fase === 'preso') {
    // cravado: treme e vai parando
    tr.tremor = (tr.tremor ?? 12) * 0.74;
    safe(() => tr.e.setProperty('olimpo:tremor', Math.round(tr.tremor * 10) / 10));
    if (--tr.espera <= 0) { tr.fase = 'volta'; tr.atingidos.clear(); tr.vv = 0.3; somMob(b, 'tridente', 0.8, 1.3); safe(() => tr.e.setProperty('olimpo:tremor', 0)); }
    return;
  }
  if (tr.fase === 'ida') {
    // a água segura o tridente (mais devagar dentro dela)
    const freio = naAgua(dim, tr.pos) ? VEL_TRI_AGUA / VEL_TRI : 1;
    for (let k = 0; k < 3; k++) {
      tr.pos = add(tr.pos, mul(tr.vel, freio / 3));
      if (solido(dim, tr.pos)) {
        tr.fase = 'preso'; tr.espera = 10; tr.tremor = 12;
        safe(() => tr.e.teleport(tr.pos, { facingLocation: add(tr.pos, tr.dir), keepVelocity: false }));
        sound(dim, 'item.trident.hit_ground', tr.pos, 1, 0.8);
        for (let i = 0; i < 5; i++) particle(dim, 'minecraft:basic_smoke_particle', tr.pos);
        break;
      }
      for (const q of jogadoresPerto(dim, tr.pos, 1.4)) {
        if (tr.atingidos.has(q.id)) continue;
        tr.atingidos.add(q.id);
        ferir(q, 8, b, EntityDamageCause.projectile);
        empurrar(q, tr.dir, 1.6, 0.35);
        eff(q, 'slowness', 40, 1);
        tremor(q, 0.3, 0.4);
        sound(dim, 'item.trident.hit', q.location, 1, 0.8);
        tr.fase = 'volta'; tr.atingidos.clear(); tr.vv = 0.5;
      }
      if (tr.fase !== 'ida') break;
    }
    if (tr.fase === 'preso') return;
    // o peso puxa para baixo: a ponta vai virando para o chão
    tr.vel = { x: tr.vel.x, y: tr.vel.y - PESO_TRI * freio, z: tr.vel.z };
    tr.dir = norm(tr.vel);
    if (tr.fase === 'ida' && tr.n > 26) { tr.fase = 'volta'; tr.atingidos.clear(); tr.vv = 0.5; }
  } else {
    const alvo = mao(b);
    const v = sub(alvo, tr.pos);
    // Poseidon estica o braço um pouco antes de o tridente chegar
    if (!tr.pegando && len(v) < 4.5) { tr.pegando = true; anim(b, 'pegar', 0.15); }
    tr.dir = norm(v);
    if (len(v) < 1.6) { devolverTridente(b, s, true); return; }
    tr.vv = Math.min(VOLTA_TRI, (tr.vv ?? 0.5) + 0.25);   // sai da pedra devagar e vai acelerando
    tr.pos = add(tr.pos, mul(tr.dir, Math.min(tr.vv, len(v))));
    for (const q of jogadoresPerto(dim, tr.pos, 1.3)) {   // na volta também machuca quem estiver no caminho
      if (tr.atingidos.has(q.id)) continue;
      tr.atingidos.add(q.id);
      ferir(q, 5, b, EntityDamageCause.projectile);
      empurrar(q, tr.dir, 1.0, 0.25);
    }
    if (tr.n > 90) { devolverTridente(b, s); return; }
  }
  // na ida a ponta vai na frente; na volta vem o cabo na frente (a ponta continua para fora, pronta na mão)
  const frente = tr.fase === 'volta' ? mul(tr.dir, -1) : tr.dir;
  safe(() => tr.e.teleport(tr.pos, { facingLocation: add(tr.pos, frente), keepVelocity: false }));
  inclinar(tr.e, frente);
  agua(dim, tr.pos);
}

// --- Onda de choque: um anel de água que se espalha pelo chão (pule ou nade por cima!)
function comecarOnda(b, s) {
  const dim = b.dimension;
  // ergue o tridente com as duas mãos; a onda só sai quando o cabo bate no chão
  // (10 ticks = 5 passos, porque o laço dos chefões roda a cada 2 ticks)
  s.ondaAtiva = { r: 0.5, centro: { ...b.location }, atingidos: new Set(), espera: 5 };
  anim(b, 'onda');
  eff(b, 'slowness', 14, 10);
  falar(b, 'onda', { espera: 300 });
  for (const q of jogadoresPerto(dim, b.location, 16)) actionbar(q, '§bOnda de choque! §fPule (ou nade para cima) para passar por cima!');
}
function passoOnda(b, s) {
  const o = s.ondaAtiva;
  const dim = b.dimension;
  if (o.espera > 0) {
    if (--o.espera > 0) return;
    // a batida no chão
    o.centro = { ...b.location };
    somMob(b, 'onda', 1.6);
    tremorEm(dim, b.location, 22, 0.4, 0.6);
    for (let i = 0; i < 12; i++) particle(dim, 'minecraft:water_splash_particle', add(b.location, { x: aleat(-1, 1), y: 0.2, z: aleat(-1, 1) }));
    return;
  }
  o.r += 1.5;
  if (o.r > 15) { s.ondaAtiva = null; return; }
  const n = Math.max(10, Math.round(o.r * 4));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const l = add(o.centro, { x: Math.cos(a) * o.r, y: 0.2, z: Math.sin(a) * o.r });
    particle(dim, 'minecraft:water_splash_particle', l);
    if (i % 3 === 0) agua(dim, add(l, { x: 0, y: 0.6, z: 0 }));
  }
  for (const q of jogadoresPerto(dim, o.centro, o.r + 1.5)) {
    if (o.atingidos.has(q.id)) continue;
    const d = distH(q.location, o.centro);
    if (Math.abs(d - o.r) > 1.3) continue;
    if (q.location.y - o.centro.y > 1.4) continue;   // pulou ou nadou por cima: a onda passa embaixo
    o.atingidos.add(q.id);
    ferir(q, 6, b);
    arremessar(q, o.centro, 2.0, 0.45);
    tremor(q, 0.35, 0.4);
  }
}

// --- Terremoto: o templo treme e pedras caem do alto (só efeito: o templo não quebra)
function comecarTerremoto(b, s) {
  const dim = b.dimension;
  const t = agora();
  const quedas = [];
  somMob(b, 'terremoto', 1.8);
  falar(b, 'terremoto', { espera: 400 });
  anim(b, 'terremoto');
  for (const q of todosPerto(dim, b.location, 32)) tremor(q, 0.45, 3);
  // as três batidas do cabo no chão (no mesmo quadro do movimento)
  for (const em of [9, 29, 49]) {
    system.runTimeout(() => {
      if (!valid(b)) return;
      const l = b.location;
      sound(dim, 'random.explode', l, 0.4, 0.5);
      for (let i = 0; i < 8; i++) particle(dim, 'minecraft:falling_dust_gravel_particle', add(l, { x: aleat(-1.5, 1.5), y: 0.2, z: aleat(-1.5, 1.5) }));
      tremorEm(dim, l, 24, 0.5, 0.4);
    }, em);
  }
  let i = 0;
  for (const q of jogadoresPerto(dim, b.location, 24).slice(0, 4)) {
    actionbar(q, '§bTerremoto! §fCuidado com as pedras que caem!');
    for (let k = 0; k < 3; k++) {
      const l = k === 0 ? { ...q.location } : add(q.location, { x: aleat(-4, 4), y: 0, z: aleat(-4, 4) });
      quedas.push({ l, em: t + 18 + (i++) * 7, feito: false });
    }
  }
  s.terremoto = { ate: t + 18 + i * 7 + 10, quedas };
}
function passoTerremoto(b, s, t) {
  const dim = b.dimension;
  const tm = s.terremoto;
  for (const qd of tm.quedas) {
    if (qd.feito) continue;
    if (t < qd.em) {   // aviso: poeira caindo do alto em cima do lugar
      particle(dim, 'minecraft:falling_dust_gravel_particle', add(qd.l, { x: aleat(-0.7, 0.7), y: aleat(4, 8), z: aleat(-0.7, 0.7) }));
      if (t % 4 === 0) particle(dim, 'minecraft:basic_smoke_particle', add(qd.l, { x: 0, y: 0.1, z: 0 }));
      continue;
    }
    qd.feito = true;
    for (let i = 0; i < 10; i++) particle(dim, 'minecraft:falling_dust_gravel_particle', add(qd.l, { x: aleat(-1, 1), y: aleat(0, 1.5), z: aleat(-1, 1) }));
    particle(dim, 'minecraft:basic_smoke_particle', add(qd.l, { x: 0, y: 0.4, z: 0 }));
    sound(dim, 'dig.gravel', qd.l, 1, 0.6);
    sound(dim, 'random.explode', qd.l, 0.3, 0.5);
    for (const q of jogadoresPerto(dim, qd.l, 1.9)) {
      ferir(q, 6, b, EntityDamageCause.fallingBlock);
      eff(q, 'slowness', 40, 1);
      arremessar(q, qd.l, 0.6, 0.15);
      tremor(q, 0.4, 0.4);
    }
  }
  if (t >= tm.ate) s.terremoto = null;
}

// --- Tritões: ele sopra a concha e 2 tritões saem do fundo
function chamarTritoes(b) {
  const dim = b.dimension;
  const ja = (safe(() => dim.getEntities({ tags: [SERVO], location: b.location, maxDistance: 40 })) ?? []).length;
  const n = Math.min(2, 4 - ja);
  if (n <= 0) return;
  anim(b, 'concha');
  system.runTimeout(() => { if (valid(b)) somMob(b, 'concha', 1.6); }, 7);   // o som sai quando a concha chega na boca
  falar(b, 'tritoes', { espera: 400 });
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const pos = add(b.location, { x: Math.cos(a) * 4, y: 0, z: Math.sin(a) * 4 });
    for (let k = 0; k < 8; k++) agua(dim, add(pos, { x: aleat(-0.6, 0.6), y: k * 0.35, z: aleat(-0.6, 0.6) }));
    system.runTimeout(() => {
      const g = safe(() => dim.spawnEntity(TRITAO, pos));
      if (!g) return;
      safe(() => g.addTag(SERVO));
      safe(() => g.applyImpulse({ x: 0, y: 0.45, z: 0 }));   // sai do fundo com tranco
      sound(dim, 'random.splash', pos, 0.8, 0.8);
    }, 16);
  }
}

// --- Escudo de bolhas: com 30% de vida, 5 s em que os golpes escorregam; depois fica furioso
/** @type {Map<string, number>} */
const ESCUDO = new Map();
function escudoDeBolhas(b, s) {
  s.escudoUsado = true;
  s.escudoAte = agora() + 100;
  ESCUDO.set(b.id, s.escudoAte);
  const dim = b.dimension;
  const e = safe(() => dim.spawnEntity(BOLHA, b.location));
  if (e) { safe(() => e.setProperty('olimpo:tam', 3.8)); s.bolha = e; }
  somMob(b, 'escudo', 1.6);
  anim(b, 'escudo');
  falar(b, 'escudo', { forcar: true });
  for (const q of jogadoresPerto(dim, b.location, 24)) actionbar(q, '§bEscudo de bolhas! §fOs golpes escorregam por 5 s...');
}
function passoEscudo(b, s, t) {
  if (s.bolha && valid(s.bolha)) safe(() => s.bolha.teleport(add(b.location, { x: 0, y: -0.1, z: 0 }), { keepVelocity: false }));
  if (t % 6 === 0) agua(b.dimension, add(b.location, { x: aleat(-1.8, 1.8), y: aleat(0, 3.6), z: aleat(-1.8, 1.8) }));
  if (t < s.escudoAte) return;
  // a bolha estoura: empurra todo mundo em volta, e Poseidon fica furioso
  s.escudoAte = 0;
  ESCUDO.delete(b.id);
  const dim = b.dimension;
  if (s.bolha && valid(s.bolha)) safe(() => s.bolha.remove());
  s.bolha = undefined;
  for (let i = 0; i < 20; i++) particle(dim, 'minecraft:water_splash_particle', add(b.location, { x: aleat(-2, 2), y: aleat(0, 3.5), z: aleat(-2, 2) }));
  sound(dim, 'bubble.pop', b.location, 1.2, 0.5);
  for (const q of jogadoresPerto(dim, b.location, 6)) { arremessar(q, b.location, 2.0, 0.5); tremor(q, 0.3, 0.4); }
  s.furioso = true;
  safe(() => b.setDynamicProperty('olimpo:furia', true));
  eff(b, 'speed', 20 * 600, 0);
  eff(b, 'strength', 20 * 600, 0);
  falar(b, 'furia', { forcar: true });
  for (const q of todosPerto(dim, b.location, 48)) title(q, ' ', '§bPoseidon ficou furioso!', 40);
}
// na bolha os golpes escorregam (e quem bateu é empurrado para trás)
world.beforeEvents.entityHurt.subscribe((ev) => {
  const b = ev.hurtEntity;
  const ate = ESCUDO.get(b.id);
  if (!ate || ate <= agora()) return;
  ev.cancel = true;
  const quem = ev.damageSource.damagingEntity;
  system.run(() => {
    if (!valid(b)) return;
    sound(b.dimension, 'bubble.pop', b.location, 0.7, 1.4);
    if (quem && valid(quem) && dist(quem.location, b.location) < 8) arremessar(quem, b.location, 1.4, 0.3);
  });
});

// laço dos chefões do mar (a cada 2 tiques) e do tridente voador (todo tique)
let volta = 0;
system.runInterval(() => {
  volta++;
  const t = agora();
  for (const b of listar(POSEIDON)) {
    const s = estPoseidon(b);
    if (s.tridente) safe(() => passoTridente(b, s));
    if (volta % 2 === 0) safe(() => poseidonPasso(b, t));
  }
  if (volta % 2 === 0) for (const b of listar(CETO)) safe(() => cetoPasso(b, t));
}, 1);

// Poseidon e a Ceto caíram
world.afterEvents.entityDie.subscribe((ev) => {
  const morto = ev.deadEntity;
  const id = safe(() => morto.typeId);
  if (id === CETO) {
    const s = CS.get(morto.id);
    if (s && s.prende) s.prende = null;
    CS.delete(morto.id);
    cetoVencida(safe(() => morto.location));
    return;
  }
  if (id !== POSEIDON) return;
  const s = PS.get(morto.id);
  PS.delete(morto.id);
  ESCUDO.delete(morto.id);
  if (s && s.tridente && valid(s.tridente.e)) safe(() => s.tridente.e.remove());
  if (s && s.bolha && valid(s.bolha)) safe(() => s.bolha.remove());
  const dim = safe(() => morto.dimension);
  if (dim) {
    for (const g of safe(() => dim.getEntities({ tags: [SERVO] })) ?? []) {
      safe(() => { for (let i = 0; i < 4; i++) agua(dim, add(g.location, { x: 0, y: i * 0.5, z: 0 })); g.remove(); });
    }
  }
  if (!world.getDynamicProperty(KEY_POSEIDON_VENCIDO)) {
    world.setDynamicProperty(KEY_POSEIDON_VENCIDO, true);
    system.runTimeout(() => {
      for (const q of world.getAllPlayers()) q.sendMessage('§bPoseidon foi vencido pela primeira vez! §fAgora §5Hades§f aceita ser chamado no §4Altar do Submundo§f (no Nether).');
    }, 100);
  }
  const k = ev.damageSource.damagingEntity;
  let p;
  if (k && ehJogador(k)) p = k;
  else if (k && safe(() => k.typeId) === GUERREIRO) p = jogador(/** @type {string} */ (safe(() => k.getDynamicProperty(DONO))) ?? '');
  if (p) system.runTimeout(() => vitoriaSobrePoseidon(p), 40);
});

// ================================================================== vitórias, Concha e Selos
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
export function quantosMar(p, id) {
  const c = inventory(p);
  let n = 0;
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) n += it.amount; }
  return n;
}
function gastar(p, id, n = 1) {
  const c = inventory(p);
  if (!c) return false;
  if (quantosMar(p, id) < n) return false;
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
/** Pode trocar a graça pela de Poseidon? (só os 5 deuses do sorteio: dos Três Grandes não se desce) */
export function podeVirarPoseidon(g) { return (ORDEM[g] ?? 0) < ORDEM.poseidon; }

function festa(p) {
  const dim = p.dimension;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    agua(dim, add(p.location, { x: Math.cos(a) * 1.3, y: 0.2 + (i % 4) * 0.5, z: Math.sin(a) * 1.3 }));
  }
}

export function vitoriaSobrePoseidon(p) {
  if (!valid(p)) return;
  const total = ((/** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_POSEIDON_TOTAL)))) ?? 0) + 1;
  safe(() => p.setDynamicProperty(KEY_VITORIAS_POSEIDON_TOTAL, total));
  const g = graca(p);
  if (g === 'poseidon') {
    dar(p, itemTrancado(SELO, ['§7Toque no Altar do Mar e escolha:', '§7capacete, peitoral, calças, botas ou o Tridente']));
    festa(p);
    title(p, '§bSelo de Poseidon!', '§fLeve ao Altar do Mar e escolha o prêmio', 70);
    p.sendMessage(`§bSelo de Poseidon! §f(vitória nº ${total}) No §bAltar do Mar§f, o selo vira §ecapacete, peitoral, calças, botas§f ou o §bTridente de Poseidon§f — você escolhe.`);
    return;
  }
  if (!podeVirarPoseidon(g)) {
    p.sendMessage('§eOs Três Grandes só sobem: a graça de Hades ou de Zeus não pode virar a de Poseidon.');
    return;
  }
  const v = ((/** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_POSEIDON)))) ?? 0) + 1;
  if (v >= VITORIAS_CONCHA) {
    safe(() => p.setDynamicProperty(KEY_VITORIAS_POSEIDON, 0));
    dar(p, itemTrancado(CONCHA, ['§7Sopre no Altar do Mar para trocar', '§7a sua graça pela de Poseidon (sem volta)']));
    festa(p);
    title(p, '§bConcha de Poseidon!', '§fO deus dos mares reconhece a sua força', 80);
    p.sendMessage('§bConcha de Poseidon! §fNo §bAltar do Mar§f, sopre a concha para trocar a sua graça pela de §bPoseidon§f. §cA troca não tem volta.');
  } else {
    safe(() => p.setDynamicProperty(KEY_VITORIAS_POSEIDON, v));
    p.sendMessage(`§bVitória sobre Poseidon: §f${v}/${VITORIAS_CONCHA}. §7Com ${VITORIAS_CONCHA} vitórias (dando o último golpe) você ganha a Concha de Poseidon.`);
  }
}

/** Soprar a Concha: troca a graça pela de Poseidon (pede confirmação, porque não tem volta). */
export function soprarConcha(p) {
  const g = graca(p);
  if (g === 'poseidon') { actionbar(p, '§bVocê já é filho de Poseidon.'); return; }
  if (!podeVirarPoseidon(g)) { actionbar(p, '§eDos Três Grandes não se desce: a sua graça não vira a de Poseidon.'); return; }
  const form = new MessageFormData()
    .title('§bConcha de Poseidon')
    .body('Soprar a Concha troca a sua graça pela de §bPoseidon§r.\n\n§cA troca não tem volta:§r a graça de agora some para sempre e a armadura dela não serve mais.\n\nQuer soprar a Concha?')
    .button1('§bSim, soprar a Concha')
    .button2('Agora não');
  form.show(p).then((r) => {
    if (r.canceled || r.selection !== 0 || !valid(p)) return;
    if (graca(p) === 'poseidon' || !podeVirarPoseidon(graca(p))) return;
    if (!isCreative(p) && !gastar(p, CONCHA)) { actionbar(p, '§cCadê a Concha?'); return; }
    virarPoseidon(p);
  }).catch(() => {});
}

/** A troca: a graça vira a de Poseidon, com a concha soando, uma coluna de água e tremor. */
export function virarPoseidon(p) {
  safe(() => p.setDynamicProperty(KEY_GRACA, 'poseidon'));
  safe(() => p.setDynamicProperty(KEY_VITORIAS_POSEIDON, 0));
  const dim = p.dimension;
  eff(p, 'water_breathing', 600, 0);
  tremor(p, 0.5, 1.0);
  sound(dim, 'mob.olimpo.poseidon.concha', p.location, 1, 1);
  sound(dim, 'random.splash', p.location, 1, 0.6);
  for (let k = 0; k < 8; k++) system.runTimeout(() => { if (valid(p)) { festa(p); for (let i = 0; i < 4; i++) agua(dim, add(p.location, { x: 0, y: k * 0.4 + i * 0.2, z: 0 })); } }, k * 3);
  if (ganchosPoseidon.novaReliquia) safe(() => ganchosPoseidon.novaReliquia(p));
  system.runTimeout(() => {
    if (!valid(p)) return;
    title(p, '§b§lGraça de Poseidon', '§fOs mares agora são seus', 90);
    if (ganchosPoseidon.explicar) safe(() => ganchosPoseidon.explicar(p));
  }, 40);
}

const PREMIOS = [
  { id: 'olimpo:capacete_poseidon', nome: 'Capacete de Poseidon' }, { id: 'olimpo:peitoral_poseidon', nome: 'Peitoral de Poseidon' },
  { id: 'olimpo:calcas_poseidon', nome: 'Calças de Poseidon' }, { id: 'olimpo:botas_poseidon', nome: 'Botas de Poseidon' },
  { id: TRIDENTE, nome: 'Tridente de Poseidon' },
];
function jaTem(p, id) {
  if (quantosMar(p, id) > 0) return true;
  for (const s of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
    if (equip(p, s)?.typeId === id) return true;
  }
  return false;
}
/** Usar um Selo: o jogador escolhe a peça (ou o Tridente). */
export function usarSeloMar(p) {
  if (graca(p) !== 'poseidon') { actionbar(p, '§bOs Selos de Poseidon só respondem aos filhos de Poseidon.'); return; }
  const n = quantosMar(p, SELO);
  const form = new ActionFormData()
    .title('§bSelo de Poseidon')
    .body(`Escolha o que o Selo vira (gasta 1 Selo).\nVocê tem: §b${n} Selo(s)§r`);
  for (const pr of PREMIOS) form.button(`§3${pr.nome}${jaTem(p, pr.id) ? '\n§8(você já tem um)' : ''}`, `textures/items/${pr.id.replace(':', '_')}`);
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    const pr = PREMIOS[r.selection];
    if (!pr || graca(p) !== 'poseidon') return;
    if (!isCreative(p) && !gastar(p, SELO)) { actionbar(p, '§cVocê não tem Selo de Poseidon.'); return; }
    const it = new ItemStack(pr.id, 1);
    safe(() => it.setLore(pr.id === TRIDENTE ? ['§7Marés', '§7Golpe: jato de água. Usar: Maremoto', '§7Na água ou na chuva: 2x mais forte', '§7Só os filhos de Poseidon soltam os poderes'] : ['§7Só os filhos de Poseidon podem usar']));
    dar(p, it);
    festa(p);
    tremor(p, 0.3, 0.5);
    sound(p.dimension, 'random.anvil_use', p.location, 0.6, 0.8);
    sound(p.dimension, 'random.splash', p.location, 1, 0.9);
    title(p, `§b${pr.nome}`, '§fo Selo de Poseidon se transformou', 60);
  }).catch(() => {});
}

// ================================================================== Altar do Mar
function chefeLutando(dim, c) {
  return (safe(() => dim.getEntities({ families: ['olimpo_chefe'], location: c, maxDistance: 80 })) ?? []).length > 0;
}
/** Poseidon sobe do fundo num redemoinho (sem raio: aqui quem manda é o mar). */
export function chegadaPoseidon(dim, c, spot) {
  for (const q of todosPerto(dim, c, 64)) title(q, '§bPoseidon, o deus dos mares, chegou!', '§fPrepare-se para a luta!', 60);
  sound(dim, 'mob.olimpo.poseidon.concha', c, 1.4, 0.8);
  let n = 0;
  const id = system.runInterval(() => {
    n++;
    for (let i = 0; i < 10; i++) {
      const a = n * 0.6 + i * 0.63;
      const r = 2.5 - n * 0.15;
      agua(dim, add(spot, { x: Math.cos(a) * r, y: (i % 5) * 0.7, z: Math.sin(a) * r }));
    }
    if (n % 4 === 0) tremorEm(dim, spot, 24, 0.25, 0.4);
    if (n >= 12) {
      system.clearRun(id);
      const b = safe(() => dim.spawnEntity(POSEIDON, spot));
      if (b) {
        for (let i = 0; i < 24; i++) particle(dim, 'minecraft:water_splash_particle', add(spot, { x: aleat(-2, 2), y: aleat(0, 4), z: aleat(-2, 2) }));
        somMob(b, 'grito', 1.8);
        tremorEm(dim, spot, 32, 0.5, 1.0);
      }
    }
  }, 5);
}

const TOQUE = new Map();
/** @param {import('@minecraft/server').Block} block @param {import('@minecraft/server').Player} p */
export function tocarAltarMar(block, p) {
  const t = agora();
  if (t - (TOQUE.get(p.id) ?? -99) < 10) return;
  TOQUE.set(p.id, t);
  const dim = block.dimension;
  const c = block.center();
  const onde = { x: block.x, y: block.y, z: block.z };
  const g = graca(p);
  const naMao = equip(p, EquipmentSlot.Mainhand);
  if (naMao && naMao.typeId === 'olimpo:reliquia_poseidon' && g === 'poseidon' && ganchosPoseidon.explicar) { ganchosPoseidon.explicar(p); return; }
  if (!world.getDynamicProperty(KEY_CETO_VENCIDA)) {
    actionbar(p, '§3O altar está fechado: vença a Ceto, guardiã do templo.');
    p.sendMessage('§3O Altar do Mar está fechado. §fA §3Ceto§f guarda o templo: vença a guardiã (só uma vez por mundo) e o altar de §bPoseidon§f abre para sempre.');
    return;
  }
  const criativo = isCreative(p);
  const moedas = quantosMar(p, MOEDA);
  const conchas = quantosMar(p, CONCHA);
  const selos = quantosMar(p, SELO);
  const v = /** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_POSEIDON))) ?? 0;
  const opcoes = [['poseidon', `§3Chamar Poseidon\n§8${PRECO_MAR} fragmentos de prismarinho`, 'textures/items/olimpo_tridente_poseidon']];
  if (conchas > 0 && g !== 'poseidon') opcoes.push(['concha', '§3Soprar a Concha de Poseidon\n§8troca a sua graça pela de Poseidon', 'textures/items/olimpo_concha_poseidon']);
  if (selos > 0) opcoes.push(['selo', `§3Usar um Selo de Poseidon\n§8você tem ${selos}`, 'textures/items/olimpo_selo_poseidon']);
  const progresso = g === 'poseidon' ? '§bFilho de Poseidon:§r cada vitória sobre Poseidon (último golpe) dá um Selo de Poseidon.'
    : podeVirarPoseidon(g) ? `Vitórias para a próxima Concha: §b${v}/${VITORIAS_CONCHA}§r (só conta quem dá o último golpe).`
      : '§eFilhos de Hades e de Zeus não descem para a graça de Poseidon.';
  const form = new ActionFormData()
    .title('§bAltar do Mar')
    .body(`Pague em fragmentos de prismarinho para chamar Poseidon.\n\nVocê tem: §e${criativo ? 'modo criativo (grátis)' : moedas + ' fragmentos de prismarinho'}§r\n${progresso}`);
  for (const [, txt, icone] of opcoes) form.button(txt, icone);
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    const acao = opcoes[r.selection]?.[0];
    if (acao === 'concha') { soprarConcha(p); return; }
    if (acao === 'selo') { usarSeloMar(p); return; }
    if (acao !== 'poseidon') return;
    const bloco = safe(() => dim.getBlock(onde));
    if (!bloco || bloco.typeId !== 'olimpo:altar_mar') return;
    if (chefeLutando(dim, c)) { actionbar(p, '§cJá tem um chefão lutando aqui perto!'); return; }
    if (!criativo) {
      const tem = quantosMar(p, MOEDA);
      if (tem < PRECO_MAR) {
        actionbar(p, `§cFaltam ${PRECO_MAR - tem} fragmentos de prismarinho!`);
        p.sendMessage(`§fPara chamar §bPoseidon§f você precisa de §e${PRECO_MAR} fragmentos de prismarinho§f (você tem ${tem}). §7Os guardiões do oceano deixam fragmentos.`);
        return;
      }
      gastar(p, MOEDA, PRECO_MAR);
    }
    // o chefão sobe do outro lado do altar, no chão do templo
    let d = flat(sub(c, p.location));
    if (!Number.isFinite(d.x) || (d.x === 0 && d.z === 0)) d = { x: 0, y: 0, z: 1 };
    chegadaPoseidon(dim, c, { x: c.x + d.x * 6, y: block.y - 1, z: c.z + d.z * 6 });
  }).catch(() => {});
}

// ================================================================== Prisão de Água (graça de Poseidon, agachado)
/** @type {Map<string, any>} */
const PRESOS = new Map();
/** @type {Map<string, any>} */
const CAINDO = new Map();
export function presos() { return PRESOS; }

/** Monstros em volta ficam presos em bolhas que sobem, flutuam 4 s e estouram (a queda machuca). Chefões só ficam lentos. */
export function prisaoDeAgua(p, forte) {
  const dim = p.dimension;
  const raio = forte ? 12 : 8;
  const alvos = monstros(dim, p.location, raio).filter((m) => !PRESOS.has(m.id) && !safe(() => m.matches({ families: ['olimpo_efeito'] })));
  if (!alvos.length) { actionbar(p, '§bNenhum monstro por perto para prender.'); return false; }
  if (!pronto(p, 'prisao', Math.round(CD_PRISAO * (forte ? 0.7 : 1)), 'Prisão de Água')) return false;
  let n = 0;
  alvos.slice(0, 12).forEach((m, i) => {
    if (chefe(m)) {   // chefões são pesados demais: só ficam lentos dentro de um anel de bolhas
      eff(m, 'slowness', 100, 2, true);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; agua(dim, add(m.location, { x: Math.cos(a) * 1.6, y: 0.3 + (k % 3) * 0.8, z: Math.sin(a) * 1.6 })); }
      return;
    }
    n++;
    system.runTimeout(() => { if (valid(m) && valid(p)) prender(m, p); }, i * 2);
  });
  sound(dim, 'bubble.upinside', p.location, 1, 0.8);
  sound(dim, 'random.splash', p.location, 1, 0.7);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; agua(dim, add(p.location, { x: Math.cos(a) * 1.4, y: 0.4, z: Math.sin(a) * 1.4 })); }
  tremor(p, 0.2, 0.4);
  actionbar(p, `§bPrisão de Água! §f${n} monstro(s) preso(s) em bolhas.`);
  return true;
}
function prender(m, p) {
  const dim = m.dimension;
  const l = { ...m.location };
  const bolha = safe(() => dim.spawnEntity(BOLHA, l));
  if (bolha) safe(() => bolha.setProperty('olimpo:tam', 2.0));
  PRESOS.set(m.id, { m, bolha, dono: p.id, inicio: agora(), base: l, giro: safe(() => m.getRotation().y) ?? 0 });
  sound(dim, 'bubble.upinside', l, 0.8, 1.2);
}
function passoPresos(t) {
  for (const [id, pr] of PRESOS) {
    const m = pr.m;
    if (!valid(m)) { PRESOS.delete(id); if (valid(pr.bolha)) safe(() => pr.bolha.remove()); continue; }
    const idade = t - pr.inicio;
    if (idade >= 100) { estourar(pr); PRESOS.delete(id); continue; }
    // sobe devagar (a água freia), depois boia balançando e girando
    const f = Math.min(1, idade / 20);
    const h = 2.6 * (1 - (1 - f) * (1 - f)) + (idade > 20 ? Math.sin(idade * 0.15) * 0.15 : 0);
    const pos = add(pr.base, { x: 0, y: h, z: 0 });
    pr.giro += 4;
    safe(() => m.teleport(pos, { keepVelocity: false, rotation: { x: 0, y: pr.giro } }));
    if (valid(pr.bolha)) safe(() => pr.bolha.teleport(add(pos, { x: 0, y: -0.25, z: 0 }), { keepVelocity: false }));
    if (idade % 10 === 0) agua(m.dimension, add(pos, { x: aleat(-0.6, 0.6), y: aleat(0.2, 1.8), z: aleat(-0.6, 0.6) }));
  }
  for (const [id, c] of CAINDO) {
    const m = c.m;
    if (!valid(m)) { CAINDO.delete(id); continue; }
    if (t < c.desde + 3) continue;
    if (safe(() => m.isOnGround) || (safe(() => m.isInWater) && t > c.desde + 20) || t > c.ate) { CAINDO.delete(id); impacto(m, c); }
  }
}
function estourar(pr) {
  const m = pr.m;
  const dim = m.dimension;
  if (valid(pr.bolha)) safe(() => pr.bolha.remove());
  for (let i = 0; i < 12; i++) particle(dim, 'minecraft:water_splash_particle', add(m.location, { x: aleat(-1, 1), y: aleat(0, 2), z: aleat(-1, 1) }));
  sound(dim, 'bubble.pop', m.location, 1, 0.8);
  // a bolha estoura e o monstro despenca com peso
  safe(() => m.applyImpulse({ x: 0, y: -0.6, z: 0 }));
  CAINDO.set(m.id, { m, dono: pr.dono, desde: agora(), ate: agora() + 40 });
}
function impacto(m, c) {
  const dim = m.dimension;
  const dono = jogador(c.dono);
  ferir(m, 5, dono, EntityDamageCause.fall);
  for (let i = 0; i < 8; i++) particle(dim, i % 2 ? 'minecraft:water_splash_particle' : 'minecraft:basic_smoke_particle', add(m.location, { x: aleat(-0.8, 0.8), y: 0.1, z: aleat(-0.8, 0.8) }));
  sound(dim, 'damage.fallbig', m.location, 0.9, 0.9);
  for (const o of monstros(dim, m.location, 2.2)) if (o.id !== m.id && !chefe(o)) { ferir(o, 2, dono); arremessar(o, m.location, 0.8, 0.25); }
  tremorEm(dim, m.location, 10, 0.15, 0.2);
}
system.runInterval(() => safe(() => passoPresos(agora())), 1);

// ================================================================== Tridente de Poseidon ("Marés")
function filhoDePoseidon(p, avisar = true) {
  if (graca(p) === 'poseidon') return true;
  if (avisar) actionbar(p, '§bO Tridente só solta os poderes para os filhos de Poseidon.');
  return false;
}
/** Golpe: um jato de água empurra o monstro (com peso); ele fica molhado e lento por 3 s. */
export function golpeTridente(p, alvo) {
  if (!valid(p) || !valid(alvo) || !filhoDePoseidon(p, false)) return;
  const dim = alvo.dimension;
  const de = add(p.location, { x: 0, y: 1.3, z: 0 });
  const para = add(alvo.location, { x: 0, y: 1, z: 0 });
  for (let k = 0; k <= 6; k++) agua(dim, add(de, mul(sub(para, de), k / 6)));
  arremessar(alvo, p.location, 2.2, 0.35);
  eff(alvo, 'slowness', 60, 1, true);
  safe(() => alvo.extinguishFire());
  sound(dim, 'random.splash', alvo.location, 0.8, 1.2);
  for (let k = 1; k <= 6; k++) system.runTimeout(() => { if (valid(alvo)) particle(dim, 'minecraft:water_splash_particle', add(alvo.location, { x: aleat(-0.4, 0.4), y: aleat(0.6, 1.8), z: aleat(-0.4, 0.4) })); }, k * 10);
}
/** Usar: MAREMOTO. Uma coluna de água anda na sua frente e joga os monstros para o alto (chefões quase não sobem). */
export function maremoto(p) {
  if (!filhoDePoseidon(p)) return false;
  if (!pronto(p, 'maremoto', CD_MAREMOTO, 'O Tridente está')) return false;
  safe(() => p.startItemCooldown('olimpo_tridente', CD_MAREMOTO));
  const dim = p.dimension;
  const dir = flat(p.getViewDirection());
  const base = { ...p.location };
  const molh = molhado(p);
  const dano = molh ? 16 : 8;
  const atingidos = new Set();
  sound(dim, 'mob.olimpo.poseidon.onda', base, 1, 1.1);
  sound(dim, 'random.splash', base, 1, 0.6);
  tremor(p, 0.3, 0.5);
  for (let i = 3; i <= 11; i++) {
    system.runTimeout(() => {
      const c = add(base, { x: dir.x * i, y: 0, z: dir.z * i });
      for (let h = 0; h <= 5; h++) {
        agua(dim, add(c, { x: aleat(-0.5, 0.5), y: h, z: aleat(-0.5, 0.5) }));
        particle(dim, 'minecraft:water_splash_particle', add(c, { x: aleat(-0.8, 0.8), y: h * 0.8, z: aleat(-0.8, 0.8) }));
      }
      for (const m of alvos(dim, c, 2.4)) {
        if (atingidos.has(m.id)) continue;
        atingidos.add(m.id);
        safe(() => m.applyDamage(dano, { cause: EntityDamageCause.magic, damagingEntity: p }));
        safe(() => m.extinguishFire());
        const peso = chefe(m) ? 0.15 : 1;
        safe(() => m.applyImpulse({ x: dir.x * 0.25 * peso, y: 1.15 * peso, z: dir.z * 0.25 * peso }));
      }
    }, (i - 3) * 2);
  }
  if (molh) {   // na água ou na chuva: a correnteza leva você junto
    const v = p.getViewDirection();
    safe(() => p.applyKnockback({ x: dir.x * 1.8, z: dir.z * 1.8 }, Math.max(-0.4, v.y * 0.6) + 0.1));
    actionbar(p, '§bMAREMOTO! §fA correnteza te leva junto (dano 2x na água/chuva).');
  } else actionbar(p, '§bMAREMOTO!');
  return true;
}
function comTridente(p) { return equip(p, EquipmentSlot.Mainhand)?.typeId === TRIDENTE; }
// na água ou na chuva o Tridente bate 2x
world.beforeEvents.entityHurt.subscribe((ev) => {
  const p = ev.damageSource.damagingEntity;
  if (!p || ev.damageSource.cause !== EntityDamageCause.entityAttack || !ehJogador(p)) return;
  if (!comTridente(p) || graca(p) !== 'poseidon' || !molhado(p)) return;
  ev.damage = ev.damage * 2;
});
// quem o Tridente derrota vira espuma do mar
world.afterEvents.entityDie.subscribe((ev) => {
  const k = ev.damageSource.damagingEntity;
  if (!k || !ehJogador(k) || !comTridente(k) || graca(k) !== 'poseidon') return;
  const morto = ev.deadEntity;
  const l = safe(() => morto.location);
  const dim = safe(() => morto.dimension);
  if (!l || !dim || ehJogador(morto)) return;
  for (let i = 0; i < 14; i++) {
    const pos = add(l, { x: aleat(-0.7, 0.7), y: aleat(0, 1.8), z: aleat(-0.7, 0.7) });
    particle(dim, i % 3 === 0 ? 'minecraft:white_smoke_particle' : 'minecraft:water_splash_particle', pos);
    if (i % 2 === 0) agua(dim, pos);
  }
  sound(dim, 'random.splash', l, 0.8, 1.4);
});

// ================================================================== Filhote de Ceto (come peixe e cresce até virar montaria)
const PEIXES = new Set(['minecraft:cod', 'minecraft:salmon', 'minecraft:cooked_cod', 'minecraft:cooked_salmon', 'minecraft:tropical_fish']);
export const REFEICOES_CETO = 10;   // a cada 2 ele fica maior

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
function usarFilhoteCeto(p) {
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
  for (let i = 0; i < 6; i++) agua(dim, add(loc, { x: aleat(-0.5, 0.5), y: aleat(0, 0.8), z: aleat(-0.5, 0.5) }));
  somMob(f, 'ambient', 1);
  title(p, '§bFilhote de Ceto!', '§fEle é seu: dê peixe para ele crescer', 70);
  p.sendMessage('§bSeu Filhote de Ceto §fte segue, nada e te defende. Toque nele para ele sentar ou levantar.');
  p.sendMessage(`§fDê §epeixe§f para ele (${REFEICOES_CETO} vezes) e ele cresce até virar uma §3serpente de montar§f, rápida embaixo d'água!`);
}
function barra(n, total) { return '§b' + '■'.repeat(n) + '§8' + '■'.repeat(Math.max(0, total - n)); }
function alimentarCeto(p, e, comida) {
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
  if (ehMontaria) { actionbar(p, '§3A sua Ceto §fcomeu e ficou com a vida cheia de novo!'); return; }
  const n = Math.min(REFEICOES_CETO, ((/** @type {number} */ (e.getDynamicProperty('olimpo:comida'))) ?? 0) + 1);
  e.setDynamicProperty('olimpo:comida', n);
  if (n >= REFEICOES_CETO) { system.runTimeout(() => crescerCeto(p, e), 10); return; }
  const tam = Math.floor(n / 2);
  if (n % 2 === 0 && tam >= 1) {
    safe(() => e.triggerEvent('olimpo:tam_' + tam));
    for (let i = 0; i < 8; i++) agua(dim, add(e.location, { x: aleat(-1, 1), y: aleat(0, 1.5), z: aleat(-1, 1) }));
    somMob(e, 'ambient', 1);
    actionbar(p, `§bO filhote cresceu! ${barra(n, REFEICOES_CETO)}`);
  } else {
    actionbar(p, `§bFilhote de Ceto ${barra(n, REFEICOES_CETO)} §f${n}/${REFEICOES_CETO}`);
  }
}
/** a última refeição: o filhote vira uma Ceto de montar */
function crescerCeto(p, e) {
  if (!valid(e)) return;
  const dim = e.dimension;
  const loc = e.location;
  const nome = safe(() => e.nameTag);
  for (let i = 0; i < 24; i++) agua(dim, add(loc, { x: aleat(-2, 2), y: aleat(0, 2.5), z: aleat(-2, 2) }));
  for (let i = 0; i < 12; i++) particle(dim, 'minecraft:water_splash_particle', add(loc, { x: aleat(-2, 2), y: aleat(0, 2), z: aleat(-2, 2) }));
  const g = safe(() => dim.spawnEntity(MONTARIA, loc, { spawnEvent: 'minecraft:spawn_tame_adult' }));
  if (!g) return;
  safe(() => e.remove());
  if (nome) safe(() => { g.nameTag = nome; });
  if (valid(p)) domarMontaria(g, p);
  somMob(g, 'grito', 1.4);
  tremorEm(dim, loc, 12, 0.25, 0.5);
  if (valid(p)) {
    dar(p, new ItemStack('minecraft:saddle', 1));
    title(p, '§3Sua Ceto cresceu!', '§fAgora ela é uma serpente de montar', 80);
    p.sendMessage('§3Ceto de montar§f: coloque a §esela§f (você ganhou uma) e toque nela para montar. Na água ela nada para onde você olha, bem rápido, e você respira embaixo d\'água. Peixe enche a vida dela.');
  }
}
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
  const e = ev.target;
  const id = e.typeId;
  if (id !== FILHOTE && id !== MONTARIA) return;
  const it = ev.itemStack;
  if (!it || !PEIXES.has(it.typeId)) return;
  ev.cancel = true;
  const p = ev.player;
  const comida = it.typeId;
  system.run(() => safe(() => alimentarCeto(p, e, comida)));
});

// ================================================================== registro
system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:tridente_mares', {
    onHitEntity(e) { const quem = e.attackingEntity; const alvo = e.hitEntity; if (e.hadEffect && ehJogador(quem)) system.run(() => safe(() => golpeTridente(quem, alvo))); },
    onUse(e) { const p = e.source; system.run(() => safe(() => maremoto(p))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:filhote_ceto', {
    onUse(e) { const p = e.source; system.run(() => safe(() => usarFilhoteCeto(p))); },
  });
  ev.blockComponentRegistry.registerCustomComponent('olimpo:altar_mar', {
    onPlayerInteract(e) {
      const p = e.player;
      const block = e.block;
      if (p) system.run(() => safe(() => tocarAltarMar(block, p)));
    },
  });
});

world.afterEvents.playerLeave.subscribe((ev) => {
  for (const k of RECARGA.keys()) if (k.startsWith(ev.playerId + ':')) RECARGA.delete(k);
});
