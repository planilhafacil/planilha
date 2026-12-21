// Lendas do Olimpo — Arena com ondas (pedido de 21/12; escolhas do usuário em NOTAS).
// - O Coliseu: um por mundo, num campo plano do mundo normal. Arena de areia oval, muro (pódio) com corrimão e
//   braseiros, arquibancada em dois andares (mármore embaixo, pedra de cor de travertino em cima), corredores e
//   fachada com três andares de arcos e colunas, portão principal (leste) e três portões de monstros com grades,
//   camarote dos nobres (norte), alçapão do subterrâneo no meio (os chefões sobem por ali), altar da arena e placar.
import { BlockPermutation, BlockVolume } from '@minecraft/server';

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }

/** semi-eixos da areia (leste-oeste e norte-sul) */
export const ARENA_A = 16;
export const ARENA_B = 11;
/** último anel (fachada) e as colunas de fora */
const FACHADA = 15;
const COLUNAS = 16;
/** quantos arcos a fachada tem em volta */
const ARCOS = 36;
/** altura do assento de cada anel da arquibancada (em cima do piso da arena) */
export function alturaAssento(k) {
  if (k < 3) return 4;
  if (k <= 7) return 4 + (k - 2); // 5..9: mármore (nobres)
  if (k === 8) return 9; // corredor entre os dois andares
  return 9 + (k - 8); // 10..14: travertino (povo)
}
/** Em que anel fica a coluna (dx, dz): 0 = areia, 1-2 = pódio, 3-13 = arquibancada, 14 = galeria, 15 = fachada. */
export function anelDe(dx, dz) {
  for (let k = 0; k <= COLUNAS + 1; k++) {
    const a = ARENA_A + k + 0.5, b = ARENA_B + k + 0.5;
    if ((dx * dx) / (a * a) + (dz * dz) / (b * b) <= 1) return k;
  }
  return 99;
}
/** Posição do arco na fachada: [número do arco, fração dentro do arco 0..1]. */
function arcoDe(dx, dz) {
  const t = (Math.atan2(dz / (ARENA_B + FACHADA), dx / (ARENA_A + FACHADA)) + Math.PI) / (Math.PI * 2) * ARCOS;
  return [Math.floor(t), t - Math.floor(t)];
}
/** Escada que sobe para fora (o assento olha para a arena). */
function dirFora(dx, dz) {
  const nx = dx / ((ARENA_A + 8) ** 2), nz = dz / ((ARENA_B + 8) ** 2); // normal da elipse
  if (Math.abs(nx) >= Math.abs(nz)) return nx > 0 ? 0 : 1;
  return nz > 0 ? 2 : 3;
}
/** portões: o principal (leste, +X) e os 3 dos monstros (oeste, norte e sul) */
export const PORTOES = [
  { nome: 'leste', principal: true, eixo: 'x', lado: 1 },
  { nome: 'oeste', eixo: 'x', lado: -1 },
  { nome: 'norte', eixo: 'z', lado: -1 },
  { nome: 'sul', eixo: 'z', lado: 1 },
];
/** a coluna está no túnel de um portão? (largura 3) */
function noTunel(dx, dz, k) {
  for (const g of PORTOES) {
    const ao = g.eixo === 'x' ? dx : dz, lado = g.eixo === 'x' ? dz : dx;
    if (Math.sign(ao) !== g.lado || Math.abs(lado) > 1) continue;
    if (g.principal ? k >= 1 && k <= COLUNAS : k >= 1 && k <= 6) return g;
  }
  return undefined;
}
/** Onde os monstros esperam, atrás das grades (relativo ao centro, no piso). */
export function celas() {
  return [
    { nome: 'oeste', x: -(ARENA_A + 4), z: 0, grade: { x: -(ARENA_A + 1), z: 0, eixo: 'z' } },
    { nome: 'norte', x: 0, z: -(ARENA_B + 4), grade: { x: 0, z: -(ARENA_B + 1), eixo: 'x' } },
    { nome: 'sul', x: 0, z: ARENA_B + 4, grade: { x: 0, z: ARENA_B + 1, eixo: 'x' } },
  ];
}
/** o altar da arena (pagar com ouro) e a pedra do placar, perto do portão principal */
export const ALTAR_ARENA = { x: ARENA_A - 3, y: 1, z: -4 };
export const PLACAR = { x: ARENA_A - 3, y: 1, z: 4 };
/** armadilhas: 8 grades de bronze no chão da areia (longe dos portões) */
export function armadilhas() {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (Math.PI / 4);
    out.push({ x: Math.round(Math.cos(a) * ARENA_A * 0.58), z: Math.round(Math.sin(a) * ARENA_B * 0.58) });
  }
  return out;
}
/** Lugares da plateia (em cima dos assentos), longe dos portões e do camarote. */
export function lugaresPlateia(n = 28) {
  const out = [];
  const aneis = [3, 4, 5, 6, 7, 9, 10, 11]; // mais gente embaixo, perto da luta
  for (let i = 0; out.length < n && i < 400; i++) {
    const k = aneis[i % aneis.length];
    const a = (i * 2.399963) % (Math.PI * 2); // ângulo de ouro: espalha bem
    const dx = Math.round(Math.cos(a) * (ARENA_A + k)), dz = Math.round(Math.sin(a) * (ARENA_B + k));
    if (anelDe(dx, dz) !== k || Math.abs(dz) <= 2 || Math.abs(dx) <= 2) continue;
    if (dz < 0 && Math.abs(dx) <= 5 && k <= 6) continue; // camarote
    if (out.some((p) => Math.abs(p.x - dx) + Math.abs(p.z - dz) < 3)) continue;
    out.push({ x: dx + 0.5, y: alturaAssento(k) + 0.5, z: dz + 0.5 });
  }
  return out;
}

/** Constrói o Coliseu aos pouquinhos (um pedaço por vez, sem travar o jogo). 'y' é o piso da areia. */
export function* construirColiseu(dim, cx, y, cz) {
  const P = (dx, dy, dz) => ({ x: cx + dx, y: y + dy, z: cz + dz });
  const V = (x1, y1, z1, x2, y2, z2) => new BlockVolume(P(x1, y1, z1), P(x2, y2, z2));
  const encher = (vol, id, opcoes) => safe(() => dim.fillBlocks(vol, id, opcoes));
  const col = (dx, dz, y1, y2, id) => { if (y2 >= y1) encher(V(dx, y1, dz, dx, y2, dz), id); };
  const pos = (dx, dy, dz, id) => safe(() => dim.setBlockType(P(dx, dy, dz), id));
  const posP = (dx, dy, dz, id, est) => safe(() => dim.setBlockPermutation(P(dx, dy, dz), BlockPermutation.resolve(id, est)));
  const AR = { blockFilter: { includeTypes: ['minecraft:air', 'minecraft:water', 'minecraft:short_grass', 'minecraft:tall_grass'] } };
  const RX = ARENA_A + COLUNAS + 1, RZ = ARENA_B + COLUNAS + 1;
  const TRAV = 'minecraft:cut_sandstone'; // travertino em blocos
  const FAIXA = 'minecraft:sandstone'; // faixa com a grega (meandro)
  const MARMORE = 'minecraft:smooth_quartz';

  // 1) abre espaço e faz o alicerce (o Coliseu não fica flutuando nem enterrado)
  for (let dx = -RX; dx <= RX; dx++) {
    for (let dz = -RZ; dz <= RZ; dz++) {
      const k = anelDe(dx, dz);
      if (k > COLUNAS) continue;
      col(dx, dz, 1, 26, 'minecraft:air');
      encher(V(dx, -6, dz, dx, -1, dz), 'minecraft:stone', AR);
    }
    if (dx % 4 === 0) yield;
  }
  // 2) piso: areia na arena, travertino no resto; galerias e fachada por coluna
  for (let dx = -RX; dx <= RX; dx++) {
    for (let dz = -RZ; dz <= RZ; dz++) {
      const k = anelDe(dx, dz);
      if (k > COLUNAS) continue;
      if (k === 0) { pos(dx, 0, dz, 'minecraft:sand'); pos(dx, -1, dz, 'minecraft:sandstone'); continue; }
      pos(dx, 0, dz, k >= COLUNAS ? FAIXA : TRAV);
      if (k <= 2) { // pódio: muro de 4 com o caminho de mármore em cima
        col(dx, dz, 1, 3, TRAV);
        if (k === 1) pos(dx, 3, dz, FAIXA);
        pos(dx, 4, dz, k === 2 ? MARMORE : TRAV);
        if (k === 1) pos(dx, 5, dz, 'minecraft:sandstone_wall');
      } else if (k <= 13) { // arquibancada: cheia por baixo, escada em cima (assento olhando para a arena)
        const s = alturaAssento(k);
        col(dx, dz, 1, s - 1, TRAV);
        if (k === 8) pos(dx, s, dz, MARMORE);
        else posP(dx, s, dz, k <= 7 ? 'minecraft:smooth_quartz_stairs' : 'minecraft:smooth_sandstone_stairs', { weirdo_direction: dirFora(dx, dz), upside_down_bit: false });
      } else if (k === 14) { // galeria de 3 andares atrás da fachada
        pos(dx, 6, dz, TRAV); pos(dx, 13, dz, TRAV); col(dx, dz, 19, 19, TRAV);
        if ((dx + dz) % 9 === 0) { pos(dx, 5, dz, 'minecraft:lantern'); pos(dx, 12, dz, 'minecraft:lantern'); pos(dx, 18, dz, 'minecraft:lantern'); }
      } else if (k === FACHADA) { // fachada: três andares de arcos e o ático
        const [, f] = arcoDe(dx, dz);
        const vao = f > 0.22 && f < 0.78; // vão do arco
        const topo = f > 0.32 && f < 0.68; // o meio do arco sobe mais (fica redondinho)
        col(dx, dz, 1, 21, TRAV);
        if (vao) for (const a of [1, 7, 13]) col(dx, dz, a, a + (topo ? 3 : 2), 'minecraft:air');
        for (const yy of [6, 12, 18, 21]) pos(dx, yy, dz, FAIXA); // faixas com a grega entre os andares
        if (f > 0.42 && f < 0.58) { for (const yy of [5, 11, 17]) pos(dx, yy, dz, 'minecraft:chiseled_sandstone'); pos(dx, 20, dz, 'minecraft:air'); } // pedra do arco e janelinha do ático
      } else { // colunas de mármore encostadas na fachada (entre os arcos) e os mastros do toldo
        const [, f] = arcoDe(dx, dz);
        for (const yy of [6, 12, 18]) pos(dx, yy, dz, FAIXA); // cornija que as colunas seguram
        if (f < 0.12 || f > 0.88) {
          for (const [a, b] of [[1, 5], [7, 11], [13, 17]]) { // base, fuste e capitel em cada andar
            pos(dx, a, dz, 'minecraft:chiseled_quartz_block');
            col(dx, dz, a + 1, b - 1, 'minecraft:quartz_pillar');
            pos(dx, b, dz, 'minecraft:chiseled_quartz_block');
          }
        }
      }
    }
    if (dx % 3 === 0) yield;
  }
  // mastros do toldo em cima do ático
  for (let i = 0; i < ARCOS; i++) {
    const t = (i / ARCOS) * Math.PI * 2 - Math.PI;
    const dx = Math.round(Math.cos(t) * (ARENA_A + FACHADA)), dz = Math.round(Math.sin(t) * (ARENA_B + FACHADA));
    if (anelDe(dx, dz) !== FACHADA) continue;
    col(dx, dz, 22, 24, 'minecraft:oak_fence');
  }
  yield;
  // braseiros no corrimão do pódio
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const dx = Math.round(Math.cos(t) * (ARENA_A + 1)), dz = Math.round(Math.sin(t) * (ARENA_B + 1));
    if (anelDe(dx, dz) !== 1) continue;
    pos(dx, 5, dz, 'minecraft:campfire');
  }
  yield;
  // 3) portões: túneis pelo pódio e pela arquibancada
  for (let dx = -RX; dx <= RX; dx++) {
    for (let dz = -RZ; dz <= RZ; dz++) {
      const k = anelDe(dx, dz);
      const g = noTunel(dx, dz, k);
      if (!g) continue;
      const alto = g.principal ? 5 : 4;
      col(dx, dz, 1, alto, 'minecraft:air');
      pos(dx, 0, dz, g.principal ? FAIXA : TRAV);
      pos(dx, alto + 1, dz, k === 1 || k === FACHADA ? 'minecraft:chiseled_sandstone' : TRAV);
      if (!g.principal && k === 6) col(dx, dz, 1, alto, TRAV); // fundo da cela
    }
  }
  // grades dos monstros e lanterna dentro das celas
  for (const c of celas()) {
    for (let s = -1; s <= 1; s++) {
      const gx = c.grade.eixo === 'z' ? c.grade.x : c.grade.x + s, gz = c.grade.eixo === 'z' ? c.grade.z + s : c.grade.z;
      col(gx, gz, 1, 4, 'minecraft:iron_bars');
    }
    pos(c.x, 4, c.z, 'minecraft:lantern');
  }
  // portão principal: arco de mármore e ouro por fora e por dentro
  for (const kx of [ARENA_A + 1, ARENA_A + FACHADA]) {
    const x0 = Math.round(kx);
    for (const s of [-2, 2]) col(x0, s, 1, 5, 'minecraft:quartz_pillar');
    for (let s = -2; s <= 2; s++) pos(x0, 6, s, 'minecraft:chiseled_quartz_block');
    pos(x0, 7, 0, 'minecraft:gold_block');
  }
  yield;
  // 4) camarote dos nobres (norte): plataforma de mármore, colunas, toldo vermelho e ouro
  for (let dx = -4; dx <= 4; dx++) {
    for (let dz = -(ARENA_B + 6); dz <= -(ARENA_B + 2); dz++) {
      const k = anelDe(dx, dz);
      if (k < 2 || k > 6) continue;
      col(dx, dz, 5, 12, 'minecraft:air');
      pos(dx, 4, dz, MARMORE);
      pos(dx, 11, dz, (dx + dz) % 2 ? 'minecraft:red_wool' : 'minecraft:white_wool');
      if (Math.abs(dx) === 4 && (k === 2 || k === 6)) { pos(dx, 5, dz, 'minecraft:chiseled_quartz_block'); col(dx, dz, 6, 9, 'minecraft:quartz_pillar'); pos(dx, 10, dz, 'minecraft:chiseled_quartz_block'); }
      if (k === 6) col(dx, dz, 5, 10, MARMORE);
    }
  }
  for (let dx = -4; dx <= 4; dx++) pos(dx, 5, -(ARENA_B + 1), dx % 2 ? 'minecraft:quartz_block' : 'minecraft:gold_block');
  posP(0, 5, -(ARENA_B + 5), 'minecraft:quartz_stairs', { weirdo_direction: 3, upside_down_bit: false }); // trono
  yield;
  // 5) meio da arena: alçapão do subterrâneo (os chefões sobem por aqui) e as grades das armadilhas
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    col(dx, dz, -3, -1, 'minecraft:air');
    posP(dx, 0, dz, 'minecraft:spruce_trapdoor', { upside_down_bit: true, open_bit: false, direction: 0 });
  }
  encher(V(-2, -4, -2, 2, -4, 2), 'minecraft:stone_bricks');
  for (const a of armadilhas()) { pos(a.x, 0, a.z, 'minecraft:waxed_copper_grate'); pos(a.x, -1, a.z, 'minecraft:magma'); }
  // altar da arena (pagar com ouro) e a pedra do placar, dos dois lados do portão
  pos(ALTAR_ARENA.x, 0, ALTAR_ARENA.z, FAIXA);
  pos(ALTAR_ARENA.x, 1, ALTAR_ARENA.z, 'olimpo:altar_arena');
  pos(PLACAR.x, 1, PLACAR.z, 'minecraft:chiseled_quartz_block');
  pos(PLACAR.x, 2, PLACAR.z, 'minecraft:quartz_bricks');
  yield;
}

// ------------------------------------------------------------------ as 20 ondas (cada uma mais difícil)
/** preço para começar (lingotes de ouro no Altar da Arena) */
export const PRECO_ARENA = 10;
/** no máximo tantos monstros vivos ao mesmo tempo (o resto vem quando esses caem) */
export const MAX_VIVOS = 8;
/** segundos de descanso entre as ondas */
export const DESCANSO = 8;
const H = 'olimpo:hoplita', CE = 'olimpo:centauro', AR = 'olimpo:aracne', JA = 'olimpo:javali', HA = 'olimpo:harpia', AU = 'olimpo:automato',
  SA = 'olimpo:satiro', SB = 'olimpo:satiro_bruto', FE = 'olimpo:feiticeira', SO = 'olimpo:sombra', SL = 'olimpo:salamandra', FU = 'olimpo:furia',
  AP = 'olimpo:alma_penada', GT = 'olimpo:guerreiro_tartaro';
/**
 * Cada onda: monstros [id, quantos], chefão (se tiver), reforço (efeitos em todos), armadilhas e o prêmio do baú.
 * reforço: v = velocidade, f = força, r = resistência (nível 1 ou 2)
 */
export const ONDAS = [
  { m: [[H, 4], [AR, 1]], premio: 'comum' },
  { m: [[H, 4], [AR, 2]], premio: 'comum' },
  { m: [[H, 3], [CE, 2], [AR, 2]], premio: 'comum' },
  { m: [[H, 4], [CE, 2], [JA, 2]], premio: 'comum' },
  { chefe: 'olimpo:minotauro', m: [[H, 2]], premio: 'chefe1' },
  { m: [[H, 4], [CE, 2], [HA, 2]], r: { v: 1 }, premio: 'bom' },
  { m: [[H, 3], [AU, 2], [HA, 2], [SA, 2]], r: { v: 1 }, premio: 'bom' },
  { m: [[SA, 4], [CE, 2], [AU, 2], [FE, 1]], r: { v: 1 }, armadilhas: 'fogo', premio: 'bom' },
  { m: [[H, 3], [HA, 3], [AU, 2], [FE, 2]], r: { v: 1 }, armadilhas: 'fogo', premio: 'bom' },
  { chefe: 'olimpo:medusa', m: [[HA, 4]], armadilhas: 'fogo', premio: 'chefe2' },
  { m: [[SA, 4], [SB, 2], [SO, 2], [FE, 2]], r: { v: 1, f: 1 }, armadilhas: 'fogo', premio: 'otimo' },
  { m: [[SO, 3], [CE, 3], [SL, 2], [SB, 2]], r: { v: 1, f: 1 }, armadilhas: 'fogo', premio: 'otimo' },
  { m: [[H, 4], [SO, 3], [SL, 2], [AU, 2]], r: { v: 1, f: 1, r: 1 }, armadilhas: 'fogo_lancas', premio: 'otimo' },
  { m: [[SB, 3], [FE, 3], [SO, 3], [FU, 2]], r: { v: 1, f: 1, r: 1 }, armadilhas: 'fogo_lancas', premio: 'otimo' },
  { chefe: 'olimpo:hidra', m: [[SL, 3]], armadilhas: 'fogo_lancas', premio: 'chefe3' },
  { m: [[GT, 4], [FU, 3], [CE, 3], [AP, 2]], r: { v: 2, f: 2, r: 1 }, armadilhas: 'fogo_lancas', premio: 'raro' },
  { m: [[GT, 4], [SB, 3], [SO, 3], [AP, 2]], r: { v: 2, f: 2, r: 1 }, armadilhas: 'rapidas', premio: 'raro' },
  { m: [[GT, 5], [FU, 3], [FE, 3], [AU, 2]], r: { v: 2, f: 2, r: 1 }, armadilhas: 'rapidas', premio: 'raro' },
  { m: [[GT, 5], [SB, 4], [AP, 2], [FU, 3]], r: { v: 2, f: 2, r: 1 }, campeoes: true, armadilhas: 'rapidas', premio: 'raro' },
  { chefe: 'olimpo:ciclope', furioso: true, m: [[AU, 2], [GT, 2]], armadilhas: 'rapidas', premio: 'final' },
];
