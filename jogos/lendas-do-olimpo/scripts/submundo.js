// Lendas do Olimpo — Parte 2: o Submundo.
// - Templo do Submundo: nasce perto do jogador na primeira vez que ele entra no Nether.
// - Cérbero, guardião do templo: espera no templo (só uma vez por mundo); vencido, abre o Altar do Submundo para sempre.
// - Altar do Submundo: paga 32 lingotes de ouro para chamar Hades; lá também se come a Romã e se usam os Selos (hades.js).
// - Prêmios: Coleira do Cérbero, Filhote de Cérbero (cresce com comida e vira o Cérbero Guardião),
//   Elmo de Hades e Coroa do Submundo.
import { world, system, BlockPermutation, BlockVolume, EquipmentSlot, GameMode, EntityDamageCause } from '@minecraft/server';
import { titulo } from './tela.js';
import { ActionFormData } from '@minecraft/server-ui';
import { anel } from './equipamentos.js';
import { golpe, somMob } from './fisica.js';
import { KEY_CERBERO_VENCIDO, KEY_VITORIAS, VITORIAS_ROMA, ROMA, SELO, quantos, comerRoma, usarSelo, podeVirarHades } from './hades.js';
import { KEY_POSEIDON_VENCIDO, KEY_TEMPLO_MAR } from './poseidon.js';

/** main.js põe aqui a função que chama o chefão (raio, partículas e o chefão aparecendo). */
export const ganchos = { invocar: undefined, explicar: undefined };

export const KEY_TEMPLO = 'olimpo:templo_submundo';
const NETHER = 'minecraft:nether';
const PRECO = { hades: 32 };
const GUARDA = 'olimpo_guarda_templo';

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const flat = (a) => { const l = Math.hypot(a.x, a.z) || 1; return { x: a.x / l, y: 0, z: a.z / l }; };
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function title(p, t, subtitle = '', stay = 50) { titulo(p, t, { stayDuration: stay, subtitle }); }
function isCreative(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
function inventory(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
function graca(p) { const g = safe(() => p.getDynamicProperty('olimpo:graca')); return typeof g === 'string' ? g : undefined; }
function lerJSON(k) {
  const s = safe(() => world.getDynamicProperty(k));
  return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined;
}

// ------------------------------------------------------------------ Templo do Submundo
let construindo = false;

/** Acha um lugar a uns 22-26 blocos do jogador, na mesma altura, com pouca lava. */
function acharLugar(p) {
  const dim = p.dimension;
  const base = p.location;
  const y = Math.max(10, Math.min(105, Math.floor(base.y) - 1));
  let melhor;
  for (const dist of [22, 26]) {
    for (let a = 0; a < 360; a += 45) {
      const cx = Math.floor(base.x + Math.cos((a * Math.PI) / 180) * dist);
      const cz = Math.floor(base.z + Math.sin((a * Math.PI) / 180) * dist);
      const cantos = [[-12, -12], [12, -12], [-12, 12], [12, 12]];
      if (!cantos.every(([dx, dz]) => safe(() => dim.isChunkLoaded({ x: cx + dx, y, z: cz + dz })))) continue;
      let nota = 0;
      for (let dx = -10; dx <= 10; dx += 5) {
        for (let dz = -10; dz <= 10; dz += 5) {
          const chao = safe(() => dim.getBlock({ x: cx + dx, y, z: cz + dz }));
          if (!chao) { nota += 100; continue; }
          if (chao.isLiquid) nota += 3;
          const baixo = safe(() => dim.getBlock({ x: cx + dx, y: y - 1, z: cz + dz }));
          if (baixo && (baixo.isAir || baixo.isLiquid)) nota += 2;
          for (let dy = 1; dy <= 9; dy += 4) {
            const b = safe(() => dim.getBlock({ x: cx + dx, y: y + dy, z: cz + dz }));
            if (b && b.isLiquid) nota += 3;
          }
        }
      }
      if (!melhor || nota < melhor.nota) melhor = { x: cx, y, z: cz, nota };
    }
  }
  return melhor;
}

/** Constrói o templo aos pouquinhos (um pedaço por vez, sem travar o jogo). */
function* construirTemplo(dim, cx, y, cz, jogador) {
  const P = (dx, dy, dz) => ({ x: cx + dx, y: y + dy, z: cz + dz });
  const V = (x1, y1, z1, x2, y2, z2) => new BlockVolume(P(x1, y1, z1), P(x2, y2, z2));
  const encher = (vol, id, opcoes) => safe(() => dim.fillBlocks(vol, id, opcoes));
  const pos = (dx, dy, dz, id) => safe(() => dim.setBlockType(P(dx, dy, dz), id));
  const posP = (dx, dy, dz, id, est) => safe(() => dim.setBlockPermutation(P(dx, dy, dz), BlockPermutation.resolve(id, est)));
  const LAVA = { blockFilter: { includeTypes: ['minecraft:lava', 'minecraft:flowing_lava'] } };
  const VAZIO = { blockFilter: { includeTypes: ['minecraft:air', 'minecraft:lava', 'minecraft:flowing_lava', 'minecraft:fire', 'minecraft:soul_fire'] } };
  const sorte = (dx, dz) => Math.abs(Math.sin(dx * 12.9898 + dz * 78.233) * 43758.5453) % 1;

  // a lava em volta vira pedra (assim ela não escorre para dentro) e o salão fica vazio
  encher(V(-11, -2, -11, 11, 13, 11), 'minecraft:blackstone', LAVA);
  yield;
  encher(V(-10, 1, -10, 10, 12, 10), 'minecraft:air');
  yield;
  // piso de tijolos escuros, com a borda lisa
  encher(V(-10, -1, -10, 10, -1, 10), 'minecraft:blackstone', VAZIO);
  encher(V(-10, 0, -10, 10, 0, 10), 'minecraft:polished_blackstone_bricks');
  for (const borda of [V(-10, 0, -10, 10, 0, -10), V(-10, 0, 10, 10, 0, 10), V(-10, 0, -10, -10, 0, 10), V(10, 0, -10, 10, 0, 10)]) encher(borda, 'minecraft:polished_blackstone');
  yield;
  for (let dx = -9; dx <= 9; dx++) {
    for (let dz = -9; dz <= 9; dz++) {
      const r = sorte(dx, dz);
      if (r < 0.12) pos(dx, 0, dz, 'minecraft:cracked_polished_blackstone_bricks');
      else if (r < 0.16) pos(dx, 0, dz, 'minecraft:gilded_blackstone');
    }
    yield;
  }
  // pilares de basalto embaixo (o templo não fica flutuando no vazio)
  for (const [dx, dz] of [[-10, -10], [10, -10], [-10, 10], [10, 10], [0, -10], [0, 10], [-10, 0], [10, 0]]) {
    for (let dy = -2; dy > -40 && y + dy > 1; dy--) {
      const b = safe(() => dim.getBlock(P(dx, dy, dz)));
      if (!b || !(b.isAir || b.isLiquid)) break;
      pos(dx, dy, dz, 'minecraft:basalt');
    }
    yield;
  }
  // colunas de basalto com base e capitel esculpidos
  const COL = [[-8, -8], [-8, -3], [-8, 3], [-8, 8], [8, -8], [8, -3], [8, 3], [8, 8], [-3, -8], [3, -8], [-3, 8], [3, 8]];
  for (const [dx, dz] of COL) {
    pos(dx, 1, dz, 'minecraft:chiseled_polished_blackstone');
    encher(V(dx, 2, dz, dx, 8, dz), 'minecraft:basalt');
    pos(dx, 9, dz, 'minecraft:chiseled_polished_blackstone');
  }
  yield;
  // viga em cima das colunas, com ameias e cantos de ouro
  encher(V(-8, 10, -8, 8, 10, -8), 'minecraft:polished_blackstone_bricks');
  encher(V(-8, 10, 8, 8, 10, 8), 'minecraft:polished_blackstone_bricks');
  encher(V(-8, 10, -8, -8, 10, 8), 'minecraft:polished_blackstone_bricks');
  encher(V(8, 10, -8, 8, 10, 8), 'minecraft:polished_blackstone_bricks');
  for (let k = -8; k <= 8; k += 2) {
    pos(k, 11, -8, 'minecraft:polished_blackstone'); pos(k, 11, 8, 'minecraft:polished_blackstone');
    pos(-8, 11, k, 'minecraft:polished_blackstone'); pos(8, 11, k, 'minecraft:polished_blackstone');
  }
  for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) pos(dx, 10, dz, 'minecraft:gilded_blackstone');
  yield;
  // lanternas de alma penduradas na viga
  for (const [dx, dz] of [[-8, 0], [8, 0], [0, -8], [0, 8], [-8, -5], [-8, 5], [8, -5], [8, 5], [-5, -8], [5, -8], [-5, 8], [5, 8]]) {
    posP(dx, 9, dz, 'minecraft:soul_lantern', { hanging: true });
  }
  // braseiros de fogo azul
  for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) pos(dx, 1, dz, 'minecraft:soul_campfire');
  // ossos nos cantos
  for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) pos(dx, 1, dz, 'minecraft:bone_block');
  yield;
  // trono de Hades, no fundo, com obsidiana chorona
  encher(V(-2, 1, 9, 2, 4, 9), 'minecraft:crying_obsidian');
  pos(0, 5, 9, 'minecraft:gilded_blackstone');
  pos(-2, 5, 9, 'minecraft:polished_blackstone'); pos(2, 5, 9, 'minecraft:polished_blackstone');
  pos(0, 1, 8, 'minecraft:polished_blackstone');
  pos(-1, 1, 8, 'minecraft:polished_blackstone_bricks'); pos(1, 1, 8, 'minecraft:polished_blackstone_bricks');
  pos(-1, 2, 8, 'minecraft:polished_blackstone_bricks'); pos(1, 2, 8, 'minecraft:polished_blackstone_bricks');
  // o altar no meio, sobre um degrau
  encher(V(-2, 1, -2, 2, 1, 2), 'minecraft:polished_blackstone');
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) pos(dx, 1, dz, 'minecraft:gilded_blackstone');
  pos(0, 2, 0, 'olimpo:altar_submundo');
  yield;
  // corredor até o jogador (3 de largura, 4 de altura), para ninguém precisar cavar
  const dir = flat(sub(jogador, P(0, 0, 0)));
  const dist = Math.floor(Math.hypot(jogador.x - cx, jogador.z - cz));
  for (let t = 10; t <= dist - 4; t++) {
    const c = { x: Math.round(cx + dir.x * t), y, z: Math.round(cz + dir.z * t) };
    const v = (x1, y1, z1, x2, y2, z2) => new BlockVolume({ x: c.x + x1, y: c.y + y1, z: c.z + z1 }, { x: c.x + x2, y: c.y + y2, z: c.z + z2 });
    encher(v(-2, -1, -2, 2, 5, 2), 'minecraft:blackstone', LAVA);
    encher(v(-1, 1, -1, 1, 4, 1), 'minecraft:air');
    encher(v(-1, 0, -1, 1, 0, 1), 'minecraft:polished_blackstone_bricks', VAZIO);
    if (t % 4 === 0) safe(() => dim.setBlockPermutation({ x: c.x, y: c.y + 4, z: c.z }, BlockPermutation.resolve('minecraft:soul_lantern', { hanging: true })));
    yield;
  }
}

/** Tenta construir o templo perto do jogador (só uma vez por mundo). */
function tentarTemplo(p, tentativa = 0) {
  if (construindo || world.getDynamicProperty(KEY_TEMPLO)) return;
  if (!valid(p) || p.dimension.id !== NETHER) return;
  const lugar = acharLugar(p);
  if (!lugar) {
    // o pedaço do mundo ainda está carregando: tenta de novo daqui a pouco
    if (tentativa < 12) system.runTimeout(() => tentarTemplo(p, tentativa + 1), 100);
    return;
  }
  construindo = true;
  const dim = p.dimension;
  const jogador = { x: p.location.x, y: p.location.y, z: p.location.z };
  system.runJob((function* () {
    try {
      yield* construirTemplo(dim, lugar.x, lugar.y, lugar.z, jogador);
      const altar = { x: lugar.x, y: lugar.y + 2, z: lugar.z };
      world.setDynamicProperty(KEY_TEMPLO, JSON.stringify(altar));
      if (!world.getDynamicProperty(KEY_CERBERO_VENCIDO)) acordarGuarda(dim, altar);
      for (const q of world.getAllPlayers()) {
        if (q.dimension.id !== NETHER) continue;
        title(q, '§4O Templo do Submundo surgiu!', `§fPerto de você: X ${altar.x}  Y ${altar.y}  Z ${altar.z}`, 90);
        q.sendMessage(`§4O Templo do Submundo §fapareceu em §eX ${altar.x}, Y ${altar.y}, Z ${altar.z}§f (siga o corredor com lanternas azuis).`);
        q.sendMessage('§4O Cérbero guarda o templo! §fVença o guardião (só uma vez por mundo) e o §4Altar do Submundo§f abre: lá você chama §5Hades§f com §e32 lingotes de ouro§f (depois que alguém vencer §bPoseidon§f).');
      }
      sound(dim, 'ambient.weather.thunder', altar, 0.6, 0.6);
    } finally {
      construindo = false;
    }
  })());
}

/** Lembra onde fica o templo quando o jogador volta ao Nether longe dele. */
function lembrarTemplo(p) {
  const t = lerJSON(KEY_TEMPLO);
  if (!t || !valid(p) || p.dimension.id !== NETHER) return;
  if (Math.hypot(p.location.x - t.x, p.location.z - t.z) < 48) return;
  p.sendMessage(`§4Templo do Submundo: §eX ${t.x}, Y ${t.y}, Z ${t.z}`);
}

// ------------------------------------------------------------------ Cérbero, guardião do templo (só uma vez por mundo)
let guardaEm = -9999;
let semGuarda = 0;
/** onde o guardião espera: entre o altar e o trono */
export function lugarDaGuarda(t) { return { x: t.x + 0.5, y: t.y - 1, z: t.z + 5.5 }; }
/** O Cérbero aparece no templo para guardar o altar (com fogo, uivo e tremor).
 *  Revanche (Missões dos deuses): ele volta só para a luta da missão, sem o filhote. */
export function acordarGuarda(dim, t, revanche = false) {
  const spot = lugarDaGuarda(t);
  const g = safe(() => dim.spawnEntity('olimpo:cerbero', spot));
  if (!g) return undefined;
  guardaEm = system.currentTick;
  safe(() => g.addTag(GUARDA));
  if (revanche) { safe(() => g.triggerEvent('olimpo:revanche')); safe(() => g.addTag('olimpo:revanche')); }
  for (let i = 0; i < 16; i++) particle(dim, i % 2 ? 'minecraft:basic_flame_particle' : 'minecraft:soul_particle', add(spot, { x: Math.random() * 3 - 1.5, y: Math.random() * 2.5, z: Math.random() * 3 - 1.5 }));
  somMob(g, 'uivo', 1.6);
  safe(() => g.runCommand('camerashake add @a[r=24] 0.3 1.0 positional'));
  return g;
}
/** Se o guardião ainda não foi vencido, ele fica no templo: aparece se faltar e volta se for longe demais. */
export function vigiarTemplo() {
  if (world.getDynamicProperty(KEY_CERBERO_VENCIDO)) return;
  const t = lerJSON(KEY_TEMPLO);
  if (!t) return;
  const perto = world.getAllPlayers().find((q) => valid(q) && safe(() => q.dimension.id) === NETHER && Math.hypot(q.location.x - t.x, q.location.z - t.z) < 48);
  if (!perto) { semGuarda = 0; return; }
  const dim = perto.dimension;
  const spot = lugarDaGuarda(t);
  if (!safe(() => dim.isChunkLoaded(spot))) return;
  const g = (safe(() => dim.getEntities({ type: 'olimpo:cerbero', location: spot, maxDistance: 96 })) ?? [])[0];
  if (g) {
    semGuarda = 0;
    // foi longe e ninguém está lutando com ele: volta para o templo
    const longe = Math.hypot(g.location.x - spot.x, g.location.z - spot.z) > 20;
    const lutando = (safe(() => dim.getPlayers({ location: g.location, maxDistance: 14 })) ?? []).length > 0;
    if (longe && !lutando) {
      for (let i = 0; i < 6; i++) particle(dim, 'minecraft:soul_particle', add(g.location, { x: 0, y: i * 0.4, z: 0 }));
      safe(() => g.teleport(spot));
    }
    return;
  }
  // dois avisos seguidos sem ver o guardião (dá tempo de as criaturas do pedaço carregarem)
  if (++semGuarda < 2 || system.currentTick - guardaEm < 600) return;
  semGuarda = 0;
  acordarGuarda(dim, t);
}
system.runInterval(() => safe(vigiarTemplo), 100);

world.afterEvents.playerDimensionChange.subscribe((ev) => {
  if (ev.toDimension.id !== NETHER) return;
  const p = ev.player;
  if (world.getDynamicProperty(KEY_TEMPLO)) system.runTimeout(() => lembrarTemplo(p), 60);
  else system.runTimeout(() => safe(() => tentarTemplo(p)), 100);
});
world.afterEvents.playerSpawn.subscribe((ev) => {
  const p = ev.player;
  system.runTimeout(() => {
    if (valid(p) && p.dimension.id === NETHER && !world.getDynamicProperty(KEY_TEMPLO)) safe(() => tentarTemplo(p));
  }, 140);
});

// ------------------------------------------------------------------ Altar do Submundo
function contarOuro(p) {
  const c = inventory(p);
  if (!c) return 0;
  let n = 0;
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i);
    if (it && it.typeId === 'minecraft:gold_ingot') n += it.amount;
  }
  return n;
}
function gastarOuro(p, n) {
  const c = inventory(p);
  if (!c) return;
  for (let i = 0; i < c.size && n > 0; i++) {
    const it = c.getItem(i);
    if (!it || it.typeId !== 'minecraft:gold_ingot') continue;
    const tira = Math.min(n, it.amount);
    n -= tira;
    if (tira >= it.amount) c.setItem(i, undefined);
    else { it.amount -= tira; c.setItem(i, it); }
  }
}

function chefeLutando(dim, c) {
  return (safe(() => dim.getEntities({ families: ['olimpo_chefe'], location: c, maxDistance: 80 })) ?? []).length > 0;
}

/** Hades ainda não aceita: falta vencer Poseidon (e onde fica o templo dele). */
function avisarOrdem(p) {
  actionbar(p, '§5Hades só aceita ser chamado depois que alguém vencer Poseidon.');
  const t = lerJSON(KEY_TEMPLO_MAR);
  if (t) p.sendMessage(`§5Hades só aceita ser chamado depois que alguém vencer §bPoseidon§5. §fO Templo de Poseidon fica no fundo do mar: §eX ${t.x}, Y ${t.y}, Z ${t.z}§f (mundo normal).`);
  else p.sendMessage('§5Hades só aceita ser chamado depois que alguém vencer §bPoseidon§5. §fO Templo de Poseidon aparece no fundo de um §boceano fundo§f: navegue por cima do mar fundo no mundo normal.');
}

/** O toque pode chegar duas vezes (o bloco e o item): só vale um a cada meio segundo. */
const TOQUE = new Map();
/** @param {import('@minecraft/server').Block} block @param {import('@minecraft/server').Player} p */
export function tocarAltarSubmundo(block, p) {
  const t = system.currentTick;
  if (t - (TOQUE.get(p.id) ?? -99) < 10) return;
  TOQUE.set(p.id, t);
  const dim = block.dimension;
  const c = block.center();
  const onde = { x: block.x, y: block.y, z: block.z };
  const g = graca(p);
  // relíquia de Hades no altar: a explicação da graça
  const mao = equip(p, EquipmentSlot.Mainhand);
  if (mao && mao.typeId === 'olimpo:reliquia_hades' && g === 'hades' && ganchos.explicar) { ganchos.explicar(p); return; }
  if (!world.getDynamicProperty(KEY_CERBERO_VENCIDO)) {
    actionbar(p, '§4O altar está fechado: vença o Cérbero, guardião do templo.');
    p.sendMessage('§4O Altar do Submundo está fechado. §fO §4Cérbero§f guarda o templo: vença o guardião (só uma vez por mundo) e o altar de §5Hades§f abre para sempre.');
    return;
  }
  const criativo = isCreative(p);
  const ouro = contarOuro(p);
  const romas = quantos(p, ROMA);
  const selos = quantos(p, SELO);
  const v = /** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS))) ?? 0;
  const ordemOk = !!world.getDynamicProperty(KEY_POSEIDON_VENCIDO);
  const opcoes = [['hades', ordemOk ? `§5Chamar Hades\n§8${PRECO.hades} lingotes de ouro` : '§8Chamar Hades\n§8primeiro alguém tem que vencer Poseidon', 'textures/items/olimpo_coroa_submundo']];
  if (romas > 0 && g !== 'hades') opcoes.push(['roma', '§5Comer a Romã do Submundo\n§8troca a sua graça pela de Hades', 'textures/items/olimpo_roma_submundo']);
  if (selos > 0) opcoes.push(['selo', `§5Usar um Selo de Hades\n§8você tem ${selos}`, 'textures/items/olimpo_selo_hades']);
  const progresso = g === 'hades' ? '§5Filho de Hades:§r cada vitória sobre Hades (último golpe) dá um Selo de Hades.'
    : podeVirarHades(g) ? `Vitórias para a próxima Romã: §5${v}/${VITORIAS_ROMA}§r (só conta quem dá o último golpe).`
      : '§eFilhos de Zeus não trocam a graça pela de Hades.';
  const form = new ActionFormData()
    .title('§4Altar do Submundo')
    .body(`Pague em lingotes de ouro para chamar Hades.\n\nVocê tem: §e${criativo ? 'modo criativo (grátis)' : ouro + ' lingotes de ouro'}§r\n${progresso}`);
  for (const [, txt, icone] of opcoes) form.button(txt, icone);
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    const acao = opcoes[r.selection]?.[0];
    if (acao === 'roma') { comerRoma(p); return; }
    if (acao === 'selo') { usarSelo(p); return; }
    if (acao !== 'hades') return;
    // ordem dos Três Grandes: Hades só aceita ser chamado depois que alguém vencer Poseidon
    if (!world.getDynamicProperty(KEY_POSEIDON_VENCIDO)) { avisarOrdem(p); return; }
    const preco = PRECO.hades;
    const bloco = safe(() => dim.getBlock(onde));
    if (!bloco || bloco.typeId !== 'olimpo:altar_submundo') return;
    if (chefeLutando(dim, c)) { actionbar(p, '§cJá tem um chefão lutando aqui perto!'); return; }
    if (!criativo) {
      const tem = contarOuro(p);
      if (tem < preco) {
        actionbar(p, `§cFaltam ${preco - tem} lingotes de ouro!`);
        p.sendMessage(`§fPara chamar §5Hades§f você precisa de §e${preco} lingotes de ouro§f (você tem ${tem}).`);
        return;
      }
      gastarOuro(p, preco);
    }
    sound(dim, 'random.orb', c, 1, 0.6);
    // o chefão aparece do outro lado do altar, no chão do templo
    const d = flat(sub(c, p.location));
    const spot = { x: c.x + d.x * 6, y: block.y - 1, z: c.z + d.z * 6 };
    if (ganchos.invocar) ganchos.invocar(dim, c, spot, { boss: 'olimpo:hades', msg: 'Hades, o deus do Submundo, chegou!' });
  }).catch(() => {});
}

// ------------------------------------------------------------------ Filhote de Cérbero (cresce com comida)
const COMIDAS = new Set(['minecraft:beef', 'minecraft:cooked_beef', 'minecraft:porkchop', 'minecraft:cooked_porkchop', 'minecraft:chicken',
  'minecraft:cooked_chicken', 'minecraft:mutton', 'minecraft:cooked_mutton', 'minecraft:rabbit', 'minecraft:cooked_rabbit', 'minecraft:rotten_flesh']);
const REFEICOES = 10; // comidas para virar o Cérbero Guardião (a cada 2 ele fica maior)
const FILHOTE = 'olimpo:cerberinho';
const GUARDIAO = 'olimpo:cerbero_amigo';

function domar(e, p, tentativa = 0) {
  const t = safe(() => /** @type {any} */ (e.getComponent('minecraft:tameable')));
  const ok = t && (safe(() => t.isTamed && t.tamedToPlayerId === p.id) || safe(() => t.tame(p)));
  if (!ok && tentativa < 5) system.runTimeout(() => { if (valid(e) && valid(p)) domar(e, p, tentativa + 1); }, 2);
}

function usarFilhote(p) {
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
    if (it && it.typeId === 'olimpo:filhote_cerbero') c.setItem(slot, undefined);
  }
  for (let i = 0; i < 6; i++) particle(dim, 'minecraft:heart_particle', add(loc, { x: Math.random() - 0.5, y: 0.6 + Math.random() * 0.6, z: Math.random() - 0.5 }));
  somMob(f, 'ambient', 1);
  title(p, '§6Filhote de Cérbero!', '§fEle é seu: dê carne para ele crescer', 70);
  p.sendMessage('§6Seu Filhote de Cérbero §fte segue e te defende. Toque nele para ele sentar ou levantar.');
  p.sendMessage(`§fDê §ecarne§f para ele (${REFEICOES} vezes) e ele cresce até virar o §4Cérbero Guardião§f, grandão!`);
}

function barra(n, total) { return '§6' + '■'.repeat(n) + '§8' + '■'.repeat(Math.max(0, total - n)); }

/** @param {import('@minecraft/server').Player} p @param {import('@minecraft/server').Entity} e */
function alimentar(p, e, comida) {
  if (!valid(p) || !valid(e)) return;
  const t = safe(() => /** @type {any} */ (e.getComponent('minecraft:tameable')));
  const dono = t && safe(() => t.tamedToPlayerId);
  if (dono && dono !== p.id) { actionbar(p, '§cEsse Cérbero já tem dono!'); return; }
  if (!dono) domar(e, p);
  // come a comida
  if (!isCreative(p)) {
    const c = inventory(p);
    const slot = p.selectedSlotIndex;
    const it = c && c.getItem(slot);
    if (!it || it.typeId !== comida) return;
    if (it.amount > 1) { it.amount -= 1; c.setItem(slot, it); } else c.setItem(slot, undefined);
  }
  const dim = e.dimension;
  const h = safe(() => /** @type {any} */ (e.getComponent('minecraft:health')));
  if (h) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + (e.typeId === GUARDIAO ? 20 : 8))));
  sound(dim, 'random.eat', e.location, 1, e.typeId === GUARDIAO ? 0.6 : 1.3);
  for (let i = 0; i < 4; i++) particle(dim, 'minecraft:heart_particle', add(e.location, { x: Math.random() - 0.5, y: 0.8 + Math.random(), z: Math.random() - 0.5 }));
  if (e.typeId === GUARDIAO) { actionbar(p, '§4Cérbero Guardião §fcomeu e ficou com a vida cheia de novo!'); return; }
  // filhote: conta as refeições e cresce
  const n = Math.min(REFEICOES, ((/** @type {number} */ (e.getDynamicProperty('olimpo:comida'))) ?? 0) + 1);
  e.setDynamicProperty('olimpo:comida', n);
  if (n >= REFEICOES) { system.runTimeout(() => crescerDeVez(p, e), 10); return; }
  const tam = Math.floor(n / 2);
  if (n % 2 === 0 && tam >= 1) {
    safe(() => e.triggerEvent('olimpo:tam_' + tam));
    for (let i = 0; i < 8; i++) particle(dim, 'minecraft:villager_happy', add(e.location, { x: Math.random() * 2 - 1, y: Math.random() * 1.5, z: Math.random() * 2 - 1 }));
    somMob(e, 'ambient', 1);
    actionbar(p, `§6O filhote cresceu! ${barra(n, REFEICOES)}`);
  } else {
    actionbar(p, `§6Filhote de Cérbero ${barra(n, REFEICOES)} §f${n}/${REFEICOES}`);
  }
}

/** a última refeição: o filhote vira o Cérbero Guardião, grandão */
function crescerDeVez(p, e) {
  if (!valid(e)) return;
  const dim = e.dimension;
  const loc = e.location;
  const nome = safe(() => e.nameTag);
  for (let i = 0; i < 20; i++) particle(dim, i % 2 ? 'minecraft:basic_flame_particle' : 'minecraft:lava_particle', add(loc, { x: Math.random() * 3 - 1.5, y: Math.random() * 2.5, z: Math.random() * 3 - 1.5 }));
  particle(dim, 'minecraft:huge_explosion_emitter', add(loc, { x: 0, y: 1, z: 0 }));
  const g = safe(() => dim.spawnEntity(GUARDIAO, loc, { spawnEvent: 'minecraft:spawn_wild_adult' }));
  if (!g) return;
  safe(() => e.remove());
  if (nome) safe(() => { g.nameTag = nome; });
  if (valid(p)) domar(g, p);
  somMob(g, 'uivo', 1.6);
  golpe(g, false);
  if (valid(p)) {
    title(p, '§4Seu Cérbero cresceu!', '§fAgora ele é o Cérbero Guardião', 80);
    p.sendMessage('§4Cérbero Guardião§f: três cabeças, mordida de fogo e muita vida. Ele te segue e te defende. Carne enche a vida dele.');
  }
}

world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
  const e = ev.target;
  const id = e.typeId;
  if (id !== FILHOTE && id !== GUARDIAO) return;
  const it = ev.itemStack;
  if (!it || !COMIDAS.has(it.typeId)) return;
  ev.cancel = true; // a comida é nossa (o lobo normal comeria e ia querer namorar)
  const p = ev.player;
  const comida = it.typeId;
  system.run(() => safe(() => alimentar(p, e, comida)));
});

// mordida de fogo dos bichinhos
world.afterEvents.entityHurt.subscribe((ev) => {
  const quem = ev.damageSource.damagingEntity;
  const id = quem && safe(() => quem.typeId);
  if (id !== FILHOTE && id !== GUARDIAO) return;
  const alvo = ev.hurtEntity;
  if (!valid(alvo)) return;
  safe(() => alvo.setOnFire(id === GUARDIAO ? 4 : 2, true));
  particle(alvo.dimension, 'minecraft:basic_flame_particle', add(alvo.location, { x: 0, y: 1, z: 0 }));
  if (id === GUARDIAO) {
    golpe(quem, false);
    // as outras duas cabeças mordem quem estiver do lado
    for (const m of safe(() => alvo.dimension.getEntities({ families: ['monster'], location: alvo.location, maxDistance: 3.5 })) ?? []) {
      if (m.id === alvo.id) continue;
      safe(() => m.applyDamage(4, { cause: EntityDamageCause.entityAttack, damagingEntity: quem }));
    }
  }
});

// ------------------------------------------------------------------ Coleira, Elmo e Coroa
const VEZ = new Map(); // estado por jogador

function efeitoLongo(p, id, ticks) {
  const atual = safe(() => p.getEffect(id));
  if (atual && atual.duration > ticks - 160) return;
  eff(p, id, ticks);
}
function temColeira(p) { return equip(p, EquipmentSlot.Offhand)?.typeId === 'olimpo:coleira_cerbero'; }
function temElmo(p) { return equip(p, EquipmentSlot.Head)?.typeId === 'olimpo:elmo_hades'; }
function temCoroa(p) { return equip(p, EquipmentSlot.Head)?.typeId === 'olimpo:coroa_submundo' || equip(p, EquipmentSlot.Offhand)?.typeId === 'olimpo:coroa_submundo'; }
function naLava(p) {
  const b = safe(() => p.dimension.getBlock(p.location));
  const id = b && safe(() => b.typeId);
  return id === 'minecraft:lava' || id === 'minecraft:flowing_lava';
}

system.runInterval(() => {
  const t = system.currentTick;
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    let s = VEZ.get(p.id);
    if (!s) { s = { coleira: false, sombra: false, coroa: false }; VEZ.set(p.id, s); }
    // Coleira do Cérbero: não pega fogo; na lava, nada rápido para onde olha
    const coleira = temColeira(p);
    if (coleira) {
      if (t % 10 === 0) efeitoLongo(p, 'fire_resistance', 300);
      if (naLava(p)) {
        const mv = safe(() => p.inputInfo.getMovementVector());
        if (mv && Math.hypot(mv.x, mv.y) > 0.1) {
          const d = p.getViewDirection();
          safe(() => p.applyKnockback({ x: d.x * 0.45, z: d.z * 0.45 }, Math.max(-0.2, d.y * 0.4) + 0.04));
        }
        if (t % 10 === 0) particle(p.dimension, 'minecraft:lava_particle', p.location);
      }
    } else if (s.coleira && anel(p) !== 'chama') safe(() => p.removeEffect('fire_resistance'));
    s.coleira = coleira;
    // Elmo de Hades: agachado = invisível, e os monstros do Olimpo não te perseguem
    const sombra = temElmo(p) && p.isSneaking;
    if (sombra) {
      if (t % 10 === 0) eff(p, 'invisibility', 30);
      if (!s.sombra) {
        safe(() => p.addTag('olimpo_sombra'));
        actionbar(p, '§5Você sumiu nas sombras de Hades...');
        for (let i = 0; i < 6; i++) particle(p.dimension, 'minecraft:soul_particle', add(p.location, { x: Math.random() - 0.5, y: Math.random() * 2, z: Math.random() - 0.5 }));
      }
    } else if (s.sombra) {
      safe(() => p.removeTag('olimpo_sombra'));
      safe(() => p.removeEffect('invisibility'));
    }
    s.sombra = sombra;
    // Coroa do Submundo: enxerga no escuro e os mortos-vivos não te machucam
    const coroa = temCoroa(p);
    if (coroa) {
      if (t % 10 === 0) efeitoLongo(p, 'night_vision', 420);
      if (!s.coroa) safe(() => p.addTag('olimpo_coroa'));
    } else if (s.coroa) {
      safe(() => p.removeTag('olimpo_coroa'));
      if (anel(p) !== 'coruja') safe(() => p.removeEffect('night_vision'));
    }
    s.coroa = coroa;
  }
}, 2);

world.afterEvents.playerLeave.subscribe((ev) => { VEZ.delete(ev.playerId); });

// Coroa do Submundo: mortos-vivos (zumbis, esqueletos, guerreiros do Tártaro...) não machucam
world.beforeEvents.entityHurt.subscribe((ev) => {
  const p = ev.hurtEntity;
  if (p.typeId !== 'minecraft:player' || !p.hasTag('olimpo_coroa')) return;
  const quem = ev.damageSource.damagingEntity;
  if (quem && safe(() => quem.matches({ families: ['undead'] }))) ev.cancel = true;
});

// ------------------------------------------------------------------ registro do altar e do filhote
system.beforeEvents.startup.subscribe((ev) => {
  ev.blockComponentRegistry.registerCustomComponent('olimpo:altar_submundo', {
    onPlayerInteract(e) {
      const p = e.player;
      const block = e.block;
      if (p) system.run(() => safe(() => tocarAltarSubmundo(block, p)));
    },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:filhote', {
    onUse(e) { const p = e.source; system.run(() => safe(() => usarFilhote(p))); },
  });
});
