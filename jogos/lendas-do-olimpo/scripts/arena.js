// Lendas do Olimpo — Arena com ondas (pedido de 21/12; escolhas do usuário em NOTAS, prévia aprovada).
// - O Coliseu: um por mundo, num campo plano do mundo normal, perto de onde o jogador anda (como os templos) e no
//   mini mapa. Arena de areia oval, muro (pódio) com corrimão e braseiros, arquibancada em dois andares (mármore
//   embaixo, pedra cor de travertino em cima), corredores e fachada com três andares de arcos e colunas, portão
//   principal (leste) e três portões de monstros com grades, camarote dos nobres (norte), alçapão do subterrâneo no
//   meio (os chefões sobem por ali), Altar da Arena e placar.
// - No Altar da Arena: paga 10 lingotes de ouro e enfrenta 20 ondas, cada uma mais difícil (mais monstros, depois
//   mais rápidos, mais fortes e mais duros; armadilhas de fogo e lanças nas ondas altas). Chefões nas ondas 5, 10,
//   15 e 20. Cada onda vencida: baú com prêmios no meio da arena, a plateia torce e joga flores, e o placar guarda
//   o recorde. Quem vence a 20 ganha a Coroa de Louros e o título "Campeão da Arena".
// - Perde quem cai (morre) ou sai da areia (3 segundos para voltar). Os outros jogadores podem entrar e ajudar.
import { world, system, BlockPermutation, BlockVolume, ItemStack, GameMode } from '@minecraft/server';
import * as MC from '@minecraft/server';
import { MessageFormData } from '@minecraft/server-ui';
import { titulo } from './tela.js';
import { RAROS } from './missoes.js';
import { sitio, REGRAS } from './covis_jogo.js';
import { criarArma, sortearArma, nomeArma } from './armas_arena.js';
import { temVila } from './vilas.js';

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
  const AR = { blockFilter: { includeTypes: ['minecraft:air', 'minecraft:water', 'minecraft:short_grass', 'minecraft:tall_grass', 'minecraft:fern', 'minecraft:snow_layer'] } };
  const RX = ARENA_A + COLUNAS + 1, RZ = ARENA_B + COLUNAS + 1;
  const TRAV = 'minecraft:cut_sandstone'; // travertino em blocos
  const FAIXA = 'minecraft:sandstone'; // faixa com a grega (meandro)
  const MARMORE = 'minecraft:smooth_quartz';

  // 1) abre espaço e faz o alicerce (o Coliseu não fica flutuando nem enterrado)
  for (let dx = -RX; dx <= RX; dx++) {
    for (let dz = -RZ; dz <= RZ; dz++) {
      const k = anelDe(dx, dz);
      if (k > COLUNAS) continue;
      col(dx, dz, 1, 32, 'minecraft:air'); // até em cima das árvores
      encher(V(dx, -10, dz, dx, -1, dz), 'minecraft:stone', AR);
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

// ================================================================== o Coliseu no mundo (um por mundo)
export const KEY_COLISEU = 'olimpo:coliseu';         // {x, y, z, est}: y = piso da areia; est = 'construindo' | 'pronto'
export const KEY_RECORDES = 'olimpo:arena_recordes'; // os 5 melhores: [{n: nome, o: onda, c: campeão}]
export const KEY_RECORDE = 'olimpo:arena_recorde';   // jogador: a onda mais alta que já venceu
export const KEY_CAMPEAO = 'olimpo:campeao_arena';   // jogador: quantas vezes venceu as 20 ondas
export const TAG_ARENA = 'olimpo_arena';             // monstros e chefões da luta
export const ESPECTADOR = 'olimpo:espectador';
export const MARCA = 'olimpo:arena_marca';           // invisível: a barra "Onda 8 de 20 — 6 monstros"
export const LETREIRO = 'olimpo:letreiro';           // invisível: o nome flutuando (placar e altar)
export const COROA = 'olimpo:coroa_louros';
/** gente na plateia (escolha do usuário: cerca de 32) */
export const PLATEIA = 32;
/** o baú de prêmios (no meio da arena, ao lado do alçapão) */
export const BAU = { x: 3, y: 1, z: 0 };
/** onde o Coliseu pode aparecer */
export const LUGAR = { longeSpawn: 96, longeMonte: 170, longeAltar: 90, longeCovil: 110, longeTemplo: 120, distancias: [54, 62, 48], desnivel: 10, agua: 0.12, comecaDepois: 2400 };
const RAIO_X = ARENA_A + COLUNAS + 1, RAIO_Z = ARENA_B + COLUNAS + 1;
const OVER = 'minecraft:overworld';
const MIN = 20 * 60;

const valid = (e) => !!e && safe(() => e.isValid) === true;
const agora = () => system.currentTick;
function lerJSON(k) {
  const v = safe(() => world.getDynamicProperty(k));
  return typeof v === 'string' ? safe(() => JSON.parse(v)) : undefined;
}
function overworld() { return safe(() => world.getDimension('overworld')); }
/** O Coliseu do mundo (ou undefined se ainda não apareceu). */
export function coliseu() {
  const c = lerJSON(KEY_COLISEU);
  return c && Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.z) ? c : undefined;
}
/** ponto no meio da arena, dy blocos acima do piso */
export function centro(c, dy = 1) { return { x: c.x + 0.5, y: c.y + dy, z: c.z + 0.5 }; }
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Está pisando na areia da arena (e não voando por cima)? */
export function naAreia(c, l) { return anelDe(Math.floor(l.x) - c.x, Math.floor(l.z) - c.z) === 0 && l.y >= c.y - 1 && l.y <= c.y + 9; }
/** Ainda está dentro da arena (areia, pódio ou numa das celas)? */
function naArena(c, l) {
  if (l.y < c.y - 4 || l.y > c.y + 14) return false;
  const dx = Math.floor(l.x) - c.x, dz = Math.floor(l.z) - c.z;
  return anelDe(dx, dz) <= 2 || celas().some((cel) => Math.abs(dx - cel.x) <= 3 && Math.abs(dz - cel.z) <= 3);
}
function som(dim, nome, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(nome.includes('.') ? nome : 'mob.olimpo.arena.' + nome, loc, { volume, pitch })); }
function part(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function eff(e, id, ticks, amp = 0) { safe(() => e.addEffect(id, ticks, { amplifier: amp, showParticles: false })); }
function inventory(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
/** Põe no baú/mochila; devolve o que não coube (ou tudo, se der erro). */
function guardar(ct, it) { if (!ct) return it; try { return ct.addItem(it); } catch (e) { return it; } }
function dar(p, it) {
  const sobra = guardar(inventory(p), it);
  if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location));
}
function isCreative(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
const aleat = (a, b) => a + Math.random() * (b - a);
const sorteio = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/** jogadores no mundo normal perto do Coliseu */
function jogadoresPerto(c, r) {
  return world.getAllPlayers().filter((q) => valid(q) && safe(() => q.dimension.id) === OVER && dist2(q.location, centro(c)) <= r);
}
export function recordeDe(p) { const v = safe(() => p.getDynamicProperty(KEY_RECORDE)); return typeof v === 'number' ? v : 0; }
export function campeaoDe(p) { const v = safe(() => p.getDynamicProperty(KEY_CAMPEAO)); return typeof v === 'number' ? v : 0; }

// ------------------------------------------------------------------ achar o lugar (campo plano e natural)
const PLANTAS = /(short_grass|tall_grass|fern|flower|rose|tulip|dandelion|poppy|orchid|allium|bluet|daisy|cornflower|lily|bush|snow_layer|sapling|mushroom|deadbush|dead_bush|seagrass|vine|carpet|leaf_litter|petals|wildflowers|leaves|_log|_wood|stem|hyphae|bamboo|cactus|sugar_cane|azalea|dripleaf|kelp|coral|mangrove_roots|pumpkin|melon|sweet_berry|cocoa|bee_nest)/;
const CONSTRUIDO = /(planks|glass|brick|wool|concrete|door|bed$|chest|barrel|furnace|crafting|torch|lantern|fence|slab|stairs|_wall$|rail|bookshelf|ladder|sign|banner|hay_block|farmland|dirt_path|grass_path|composter|bell|smoker|anvil|lectern|cartography|fletching|grindstone|loom|stonecutter|smithing|scaffolding|shulker|polished|smooth_|cut_|chiseled|quartz|glazed|bars|chain|campfire|cauldron|beacon|olimpo:)/;
function medirChao(dim, x, z) {
  const topo = safe(() => dim.getTopmostBlock({ x, z }));
  if (!topo) return undefined;
  let b = topo, n = 0;
  while (b && n < 40 && (b.isAir || PLANTAS.test(b.typeId))) { b = safe(() => b.below()); n++; }
  if (!b) return undefined;
  return { y: b.y, id: b.isLiquid ? (/lava/.test(b.typeId) ? 'minecraft:lava' : 'minecraft:water') : b.typeId, topo: topo.typeId };
}
/** Longe do começo do mundo, do Monte, do Altar, dos covis e do Templo do Mar? */
export function longeDeTudo(x, z) {
  const spawn = safe(() => world.getDefaultSpawnLocation());
  if (spawn && Math.hypot(spawn.x - x, spawn.z - z) < LUGAR.longeSpawn) return false;
  const monte = lerJSON('olimpo:monte');
  if (monte && Number.isFinite(monte.cx) && Math.hypot(monte.cx - x, monte.cz - z) < LUGAR.longeMonte) return false;
  const altar = lerJSON('olimpo:altar');
  if (altar && Number.isFinite(altar.x) && Math.hypot(altar.x - x, altar.z - z) < LUGAR.longeAltar) return false;
  const mar = lerJSON('olimpo:templo_mar');
  if (mar && Number.isFinite(mar.x) && Math.hypot(mar.x - x, mar.z - z) < LUGAR.longeTemplo) return false;
  const R = REGRAS.regiao, rx0 = Math.floor(x / R), rz0 = Math.floor(z / R);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const s = safe(() => sitio(rx0 + a, rz0 + b));
    if (s && Math.hypot(s.x - x, s.z - z) < LUGAR.longeCovil) return false;
  }
  if (temVila(x, z, 60)) return false;   // nunca em cima de uma vila grega
  return true;
}
/** Mede o chão onde o Coliseu ficaria: {y, nota} (nota = desnível) ou {ruim} ou undefined (não carregou). */
export function avaliarLugar(dim, cx, cz) {
  const alturas = [];
  let agua = 0, total = 0;
  for (let dx = -30; dx <= 30; dx += 5) for (let dz = -25; dz <= 25; dz += 5) {
    if (anelDe(dx, dz) > COLUNAS) continue;
    const x = cx + dx, z = cz + dz;
    if (!safe(() => dim.isChunkLoaded({ x, y: 64, z }))) return undefined;
    const c = medirChao(dim, x, z);
    if (!c) return undefined;
    total++;
    if (CONSTRUIDO.test(c.topo) || CONSTRUIDO.test(c.id)) return { ruim: 'construcao' };
    if (c.id === 'minecraft:water' || c.id === 'minecraft:lava') { agua++; continue; }
    alturas.push(c.y);
  }
  if (!total || agua / total > LUGAR.agua || alturas.length < 10) return { ruim: 'agua' };
  alturas.sort((a, b) => a - b);
  const nota = alturas[alturas.length - 1] - alturas[0];
  if (nota > LUGAR.desnivel) return { ruim: 'morro', nota };
  const y = alturas[Math.floor(alturas.length / 2)];
  if (y < 50 || y > 200) return { ruim: 'altura' };
  return { y, nota };
}
/** Procura (aos pouquinhos) um lugar a 48-62 blocos do jogador; o melhor vai em saida.lugar. */
export function* gerarLugar(p, saida) {
  const dim = p.dimension, b = { ...p.location };
  let melhor;
  for (const d of LUGAR.distancias) {
    for (let a = 0; a < 360; a += 45) {
      const cx = Math.floor(b.x + Math.cos((a * Math.PI) / 180) * d), cz = Math.floor(b.z + Math.sin((a * Math.PI) / 180) * d);
      if (!longeDeTudo(cx, cz)) continue;
      const av = avaliarLugar(dim, cx, cz);
      yield;
      if (!av || av.ruim) continue;
      if (!melhor || av.nota < melhor.nota) melhor = { x: cx, y: av.y, z: cz, nota: av.nota };
    }
    if (melhor && melhor.nota <= 4) break;
  }
  saida.lugar = melhor;
}

// ------------------------------------------------------------------ construir (aos pouquinhos) e avisar
let construindo = false, procurando = false;
function trabalho(gerador) {
  return new Promise((res, rej) => {
    system.runJob((function* () { try { yield* gerador; res(undefined); } catch (e) { rej(e); } })());
  });
}
const esperar = (t) => new Promise((r) => system.runTimeout(() => r(undefined), t));
/** Segura a área carregada enquanto constrói (se o jogo deixar). */
async function prenderArea(dim, c) {
  const t = safe(() => world.tickingAreaManager);
  if (!t) return;
  try {
    if (t.hasTickingArea('olimpo_coliseu')) t.removeTickingArea('olimpo_coliseu');
    const pronto = t.createTickingArea('olimpo_coliseu', { dimension: dim, from: { x: c.x - RAIO_X, y: 0, z: c.z - RAIO_Z }, to: { x: c.x + RAIO_X, y: 0, z: c.z + RAIO_Z } });
    await Promise.race([pronto.then(() => true, () => false), esperar(400)]);
  } catch (e) { /* sem espaço: constrói com o que já está carregado */ }
}
function soltarArea() { safe(() => { const t = world.tickingAreaManager; if (t.hasTickingArea('olimpo_coliseu')) t.removeTickingArea('olimpo_coliseu'); }); }
export async function erguerColiseu(dim, c, anunciar = true) {
  if (construindo) return false;
  construindo = true;
  try {
    safe(() => world.setDynamicProperty(KEY_COLISEU, JSON.stringify({ x: c.x, y: c.y, z: c.z, est: 'construindo' })));
    await prenderArea(dim, c);
    await trabalho(construirColiseu(dim, c.x, c.y, c.z));
    safe(() => world.setDynamicProperty(KEY_COLISEU, JSON.stringify({ x: c.x, y: c.y, z: c.z, est: 'pronto' })));
    if (anunciar) anunciarColiseu(dim, c);
    return true;
  } finally {
    soltarArea();
    construindo = false;
  }
}
function anunciarColiseu(dim, c) {
  const a = centro(c);
  for (const q of world.getAllPlayers()) {
    if (!valid(q) || safe(() => q.dimension.id) !== OVER) continue;
    if (dist2(q.location, a) < 200) titulo(q, '§6O Coliseu surgiu!', { subtitle: `§fArena com ondas: X ${c.x}  Y ${c.y + 1}  Z ${c.z}`, stayDuration: 90 });
    q.sendMessage(`§6O Coliseu §fapareceu em §eX ${c.x}, Y ${c.y + 1}, Z ${c.z}§f.`);
    q.sendMessage(`§fEntre pelo §6portão do leste§f: no §6Altar da Arena§f pague §e${PRECO_ARENA} lingotes de ouro§f e enfrente §c20 ondas§f de monstros, cada uma mais difícil. Chefões nas ondas §c5, 10, 15 e 20§f.`);
  }
  som(dim, 'trombeta', centro(c, 6), 1.2);
  system.runTimeout(() => som(dim, 'gongo', centro(c, 6), 1.2), 50);
}
/** @type {Map<string, {x:number, z:number, ate:number}>} */
const TENTOU = new Map();
/** A cada 5 s: se o mundo ainda não tem Coliseu, procura um campo plano perto de quem está andando por aí. */
export function procurarColiseu() {
  if (procurando || construindo || coliseu()) return;
  if (agora() < LUGAR.comecaDepois) return;
  for (const p of world.getAllPlayers()) {
    if (!valid(p) || safe(() => p.dimension.id) !== OVER) continue;
    const l = p.location;
    const t = TENTOU.get(p.id);
    if (t && agora() < t.ate && Math.hypot(t.x - l.x, t.z - l.z) < 48) continue;
    const topo = safe(() => p.dimension.getTopmostBlock({ x: l.x, z: l.z }));
    if (!topo || l.y < topo.y - 3 || l.y > topo.y + 12 || safe(() => p.isInWater)) continue; // em caverna, no mar ou voando alto
    if (!longeDeTudo(l.x, l.z)) continue;
    TENTOU.set(p.id, { x: l.x, z: l.z, ate: agora() + 1200 });
    procurando = true;
    const saida = /** @type {any} */ ({});
    const dim = p.dimension;
    trabalho(gerarLugar(p, saida)).then(() => {
      procurando = false;
      if (saida.lugar && !coliseu()) erguerColiseu(dim, saida.lugar, true).catch(() => {});
    }, () => { procurando = false; });
    return;
  }
}
system.runInterval(() => safe(procurarColiseu), 100);

world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  const p = ev.player;
  system.runTimeout(() => {
    const c = coliseu();
    if (c && c.est === 'pronto' && valid(p)) p.sendMessage(`§6Coliseu (Arena com ondas): §eX ${c.x}, Y ${c.y + 1}, Z ${c.z}`);
  }, 220);
});

// ------------------------------------------------------------------ plateia e letreiros (só quando tem gente perto)
const ANIMA = { parado: 0, torce: 1, aplaude: 2, vaia: 3 };
/** @type {Map<string, number>} espectador -> tique em que volta a ficar parado */
const VOLTA = new Map();
function plateia(dim, c) { return safe(() => dim.getEntities({ type: ESPECTADOR, location: centro(c), maxDistance: 64 })) ?? []; }
/** ângulo para olhar na direção (dx, dz) */
function olharPara(dx, dz) { return (-Math.atan2(dx, dz) * 180) / Math.PI; }
export function garantirPlateia(dim, c) {
  const ja = plateia(dim, c);
  if (ja.length >= PLATEIA) return 0;
  let n = 0;
  lugaresPlateia(PLATEIA).forEach((l, i) => {
    if (n >= 8) return; // no máximo 8 por vez (não pesa)
    const pos = { x: c.x + l.x, y: c.y + l.y, z: c.z + l.z };
    if (ja.some((e) => Math.abs(e.location.x - pos.x) < 0.7 && Math.abs(e.location.z - pos.z) < 0.7)) return;
    if (!safe(() => dim.isChunkLoaded(pos))) return;
    const e = safe(() => dim.spawnEntity(ESPECTADOR, pos));
    if (!e) return;
    n++;
    safe(() => e.setProperty('olimpo:veste', i % 6));
    safe(() => e.setRotation({ x: 0, y: olharPara(0.5 - l.x, 0.5 - l.z) }));
  });
  return n;
}
/** A plateia faz algo por um tempo (torce, aplaude ou vaia); 'fracao' = parte da plateia. */
export function animarPlateia(dim, c, anima, ticks, fracao = 1) {
  for (const e of plateia(dim, c)) {
    if (fracao < 1 && Math.random() > fracao) continue;
    safe(() => e.setProperty('olimpo:anima', ANIMA[anima]));
    VOLTA.set(e.id, agora() + ticks + Math.floor(Math.random() * 20));
  }
}
function acalmarPlateia(dim, c) {
  for (const e of plateia(dim, c)) {
    const v = VOLTA.get(e.id);
    if (v === undefined || v > agora()) continue;
    VOLTA.delete(e.id);
    safe(() => e.setProperty('olimpo:anima', 0));
  }
}
function letreiros(dim, c) { return safe(() => dim.getEntities({ type: LETREIRO, location: centro(c), maxDistance: 40 })) ?? []; }
export function textoPlacar() {
  const r = recordes();
  let t = '§6Recordes da Arena';
  if (!r.length) t += '\n§7ninguém ainda: seja o primeiro!';
  r.forEach((x, i) => { t += `\n§f${i + 1}. ${x.n} §7— §eonda ${x.o}${x.c ? ' §6(Campeão)' : ''}`; });
  return t;
}
function textoAltar() {
  const L = LUTA;
  return L ? `§cLuta na arena!\n§f${L.nome}: onda ${Math.max(1, L.onda)} de 20` : `§6Altar da Arena\n§f${PRECO_ARENA} lingotes de ouro`;
}
export function garantirLetreiros(dim, c) {
  const ls = letreiros(dim, c);
  const quer = [
    ['olimpo_placar', { x: c.x + PLACAR.x + 0.5, y: c.y + 3.4, z: c.z + PLACAR.z + 0.5 }, textoPlacar()],
    ['olimpo_letreiro_altar', { x: c.x + ALTAR_ARENA.x + 0.5, y: c.y + 2.6, z: c.z + ALTAR_ARENA.z + 0.5 }, textoAltar()],
  ];
  for (const [tag, pos, txt] of quer) {
    let e = ls.find((x) => safe(() => x.hasTag(tag)));
    if (!e) {
      if (!safe(() => dim.isChunkLoaded(pos))) continue;
      e = safe(() => dim.spawnEntity(LETREIRO, pos));
      if (!e) continue;
      safe(() => e.addTag(tag));
    }
    if (safe(() => e.nameTag) !== txt) safe(() => { e.nameTag = txt; });
  }
}
function tirarTudo(dim, c) {
  for (const e of [...plateia(dim, c), ...letreiros(dim, c)]) safe(() => e.remove());
  VOLTA.clear();
}

// ------------------------------------------------------------------ recordes (placar)
export function recordes() { const r = lerJSON(KEY_RECORDES); return Array.isArray(r) ? r : []; }
/** Anota a melhor onda de um jogador; devolve o lugar dele no placar (1 a 5) ou 0. */
export function anotarRecorde(nome, onda, campeao = false) {
  const r = recordes();
  const ja = r.find((x) => x.n === nome);
  if (ja) { ja.o = Math.max(ja.o, onda); ja.c = !!(ja.c || campeao); } else r.push({ n: nome, o: onda, c: !!campeao });
  r.sort((a, b) => b.o - a.o);
  const top = r.slice(0, 5);
  safe(() => world.setDynamicProperty(KEY_RECORDES, JSON.stringify(top)));
  return top.findIndex((x) => x.n === nome) + 1;
}

// ------------------------------------------------------------------ portões, alçapão e baú
const PERMS = new Map();
function perm(id, est) {
  const k = id + JSON.stringify(est || {});
  if (!PERMS.has(k)) PERMS.set(k, safe(() => BlockPermutation.resolve(id, est)) ?? safe(() => BlockPermutation.resolve(id)));
  return PERMS.get(k);
}
function bloco(dim, c, dx, dy, dz, id, est) {
  const l = { x: c.x + dx, y: c.y + dy, z: c.z + dz };
  if (est) { const pp = perm(id, est); if (pp) safe(() => dim.setBlockPermutation(l, pp)); } else safe(() => dim.setBlockType(l, id));
}
function tipoEm(dim, c, dx, dy, dz) { return safe(() => dim.getBlock({ x: c.x + dx, y: c.y + dy, z: c.z + dz })?.typeId); }
/** Grades das celas: abertas (ar) ou fechadas (barras de ferro). */
export function grades(dim, c, abertas) {
  for (const cel of celas()) {
    for (let s = -1; s <= 1; s++) {
      const gx = cel.grade.eixo === 'z' ? cel.grade.x : cel.grade.x + s, gz = cel.grade.eixo === 'z' ? cel.grade.z + s : cel.grade.z;
      for (let y = 1; y <= 4; y++) bloco(dim, c, gx, y, gz, abertas ? 'minecraft:air' : 'minecraft:iron_bars');
    }
  }
}
/** Alçapão do meio: aberto (buraco) ou fechado (tampa de madeira). */
export function alcapao(dim, c, aberto) {
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    if (aberto) bloco(dim, c, dx, 0, dz, 'minecraft:air');
    else bloco(dim, c, dx, 0, dz, 'minecraft:spruce_trapdoor', { upside_down_bit: true, open_bit: false, direction: 0 });
  }
}
function bauDe(dim, c) {
  const b = safe(() => dim.getBlock({ x: c.x + BAU.x, y: c.y + BAU.y, z: c.z + BAU.z }));
  return b ? safe(() => /** @type {any} */ (b.getComponent('minecraft:inventory'))?.container) : undefined;
}
/** Tira o baú vazio de uma luta antiga. */
function limparBau(dim, c) {
  if (tipoEm(dim, c, BAU.x, BAU.y, BAU.z) !== 'minecraft:chest') return;
  const ct = bauDe(dim, c);
  if (!ct) return;
  for (let i = 0; i < ct.size; i++) if (ct.getItem(i)) return;
  bloco(dim, c, BAU.x, BAU.y, BAU.z, 'minecraft:air');
}

// ------------------------------------------------------------------ prêmios de cada onda
/** [item, mínimo, máximo, nome]; 'cura', 'livro' e 'raro' são especiais */
export const PREMIOS_ARENA = {
  comum: [['minecraft:bread', 3, 5, 'pão'], ['minecraft:arrow', 8, 12, 'flechas'], ['minecraft:iron_ingot', 2, 4, 'ferro']],
  bom: [['minecraft:diamond', 1, 1, 'diamante'], ['minecraft:gold_ingot', 3, 5, 'ouro'], ['cura', 1, 1, 'poção de cura'], ['minecraft:cooked_beef', 3, 5, 'carne']],
  // cada chefão dá também uma Arma da Arena sorteada entre as 10 (pode repetir); o nível é o da onda
  chefe1: [['arma', 0, 0, 'bronze'], ['olimpo:adamante', 1, 1, 'Adamante'], ['minecraft:gold_ingot', 8, 8, 'ouro']],
  otimo: [['minecraft:diamond', 2, 3, 'diamantes'], ['minecraft:emerald', 3, 6, 'esmeraldas'], ['livro', 1, 1, 'livro encantado']],
  chefe2: [['arma', 1, 1, 'ferro'], ['olimpo:adamante', 2, 2, 'Adamantes'], ['minecraft:diamond', 2, 2, 'diamantes']],
  chefe3: [['arma', 2, 2, 'campea'], ['olimpo:adamante', 2, 2, 'Adamantes'], ['raro', 1, 1, 'prêmio raro']],
  raro: [['minecraft:diamond', 3, 4, 'diamantes'], ['minecraft:golden_apple', 1, 1, 'maçã dourada'], ['minecraft:netherite_scrap', 1, 2, 'netherite']],
  final: [['arma', 3, 3, 'lendaria'], ['olimpo:adamante', 5, 5, 'Adamantes'], ['raro', 1, 1, 'prêmio raro']],
};
const LIVROS = [['sharpness', 3], ['protection', 3], ['unbreaking', 3], ['power', 3], ['feather_falling', 3], ['efficiency', 3]];
function pocaoCura() {
  const P = /** @type {any} */ (MC).Potions;
  return (P && (safe(() => P.resolve('minecraft:healing', 'minecraft:consume')) ?? safe(() => P.resolve('Healing', 'Consume')))) ?? new ItemStack('minecraft:golden_carrot', 3);
}
function livroEncantado() {
  const [id, nv] = LIVROS[Math.floor(Math.random() * LIVROS.length)];
  const L = new ItemStack('minecraft:enchanted_book', 1);
  const ok = safe(() => { /** @type {any} */ (L.getComponent('minecraft:enchantable')).addEnchantment({ type: /** @type {any} */ (MC).EnchantmentTypes.get(id), level: nv }); return true; });
  return ok ? L : new ItemStack('minecraft:experience_bottle', 8);
}
/** Itens do prêmio: [{it: ItemStack, nome}] */
export function sortearPremio(nivel) {
  const out = [];
  for (const [id, a, b, nome] of PREMIOS_ARENA[nivel] ?? []) {
    const n = sorteio(a, b);
    if (id === 'arma') { const a = sortearArma(); out.push({ it: criarArma(a, nome), nome: nomeArma(a, nome) }); }
    else if (id === 'cura') out.push({ it: pocaoCura(), nome });
    else if (id === 'livro') out.push({ it: livroEncantado(), nome });
    else if (id === 'raro') { const [rid, rnome] = RAROS[Math.floor(Math.random() * RAROS.length)]; out.push({ it: new ItemStack(rid, 1), nome: rnome }); }
    else out.push({ it: new ItemStack(id, n), nome: n > 1 && !/s$/.test(nome) && /^(pão|ouro|ferro|carne|netherite)$/.test(nome) ? `${n} de ${nome}` : `${n} ${nome}` });
  }
  return out;
}
/** Põe o baú no meio da arena e enche com o prêmio; devolve o texto do que tem dentro. */
function encherBau(dim, c, nivel) {
  const lista = sortearPremio(nivel);
  if (tipoEm(dim, c, BAU.x, BAU.y, BAU.z) !== 'minecraft:chest') bloco(dim, c, BAU.x, BAU.y, BAU.z, 'minecraft:chest');
  const ct = bauDe(dim, c);
  const loc = { x: c.x + BAU.x + 0.5, y: c.y + BAU.y + 1, z: c.z + BAU.z + 0.5 };
  for (const { it } of lista) {
    const sobra = guardar(ct, it);
    if (sobra) safe(() => dim.spawnItem(sobra, loc));
  }
  for (let i = 0; i < 12; i++) part(dim, 'minecraft:villager_happy', { x: loc.x + aleat(-0.8, 0.8), y: loc.y + aleat(-0.4, 0.8), z: loc.z + aleat(-0.8, 0.8) });
  som(dim, 'random.chestopen', loc, 0.8, 1.1);
  return lista.map((x) => x.nome).join(', ');
}
/** Flores que a plateia joga (pétalas caindo das arquibancadas). */
function flores(dim, c, n = 90) {
  for (let k = 0; k < 3; k++) {
    system.runTimeout(() => {
      for (let i = 0; i < n / 3; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.95;
        part(dim, 'olimpo:petala', { x: c.x + 0.5 + Math.cos(a) * ARENA_A * r, y: c.y + aleat(6, 9), z: c.z + 0.5 + Math.sin(a) * ARENA_B * r });
      }
    }, k * 15);
  }
}

// ================================================================== a luta (uma por vez)
/** @type {any} */
let LUTA = null;
/** A luta de agora (ou null). */
export function luta() { return LUTA; }
function contarOuro(p) {
  const c = inventory(p);
  if (!c) return 0;
  let n = 0;
  for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === 'minecraft:gold_ingot') n += it.amount; }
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
const NOME_CHEFE = { 'olimpo:minotauro': 'o Minotauro', 'olimpo:medusa': 'a Medusa', 'olimpo:hidra': 'a Hidra', 'olimpo:ciclope': 'o Ciclope' };
const CORO = { 'olimpo:minotauro': 'MI-NO-TAU-RO!', 'olimpo:medusa': 'ME-DU-SA!', 'olimpo:hidra': 'HI-DRA! HI-DRA!', 'olimpo:ciclope': 'CI-CLO-PE!' };
function reforcoTexto(o) {
  const r = o.r || {};
  const t = [];
  if (r.v) t.push(r.v > 1 ? 'muito mais rápidos' : 'mais rápidos');
  if (r.f) t.push(r.f > 1 ? 'muito mais fortes' : 'mais fortes');
  if (r.r) t.push('mais duros');
  if (o.campeoes) t.push('com campeões');
  return t.join(', ');
}

/** @type {Map<string, number>} */
const VISTO = new Map();
/** Tocar no Altar da Arena: explica e pergunta se quer pagar o ouro e lutar. */
export function tocarAltarArena(block, p) {
  const t = agora();
  if ((VISTO.get(p.id) ?? -99) > t - 10) return;
  VISTO.set(p.id, t);
  const c = coliseu();
  if (!c || c.est !== 'pronto' || Math.hypot(block.x - (c.x + ALTAR_ARENA.x), block.z - (c.z + ALTAR_ARENA.z)) > 2) {
    actionbar(p, '§6O Altar da Arena só funciona dentro do Coliseu.');
    return;
  }
  if (LUTA) {
    if (LUTA.donoId === p.id) actionbar(p, `§6Você está na onda §e${Math.max(1, LUTA.onda)}§6 de 20. Lute!`);
    else actionbar(p, `§c${LUTA.nome} está lutando (onda ${Math.max(1, LUTA.onda)} de 20). §fEntre na areia para ajudar!`);
    return;
  }
  const criativo = isCreative(p);
  const ouro = contarOuro(p), rec = recordeDe(p), camp = campeaoDe(p);
  let corpo = `Pague §e${PRECO_ARENA} lingotes de ouro§r e enfrente §e20 ondas§r de monstros, cada uma mais difícil.\n` +
    'Chefões nas ondas §c5, 10, 15 e 20§r. Cada onda vencida solta um baú com prêmios.\n' +
    '§6O baú de cada chefão tem uma arma da Arena§r, sorteada: Bronze, Ferro, Campeã e Lendária!\n' +
    '§7Se você cair ou sair da areia, a luta acaba (o ouro não volta).§r\n\n' +
    `Seu recorde: §e${rec ? 'onda ' + rec : 'nenhum ainda'}§r  ·  Ouro na mochila: §e${ouro}§r`;
  if (camp) corpo += `\n§6Campeão da Arena (${camp}x)`;
  if (criativo) corpo += '\n§7(modo criativo: não precisa pagar)';
  const f = new MessageFormData().title('§6Altar da Arena').body(corpo).button1(`§6Pagar ${PRECO_ARENA} ouro e lutar!`).button2('Agora não');
  f.show(p).then((r) => {
    if (r.canceled || r.selection !== 0 || !valid(p)) return;
    if (LUTA) { actionbar(p, '§cAlguém começou a luta antes de você.'); return; }
    if (!criativo) {
      const tem = contarOuro(p);
      if (tem < PRECO_ARENA) {
        actionbar(p, `§cVocê precisa de ${PRECO_ARENA} lingotes de ouro (tem ${tem}).`);
        p.sendMessage(`§6Altar da Arena: §ftraga §e${PRECO_ARENA} lingotes de ouro§f para lutar (você tem ${tem}).`);
        return;
      }
      gastarOuro(p, PRECO_ARENA);
    }
    comecarLuta(p, c);
  }).catch(() => {});
}

export function comecarLuta(p, c) {
  const dim = p.dimension;
  LUTA = {
    donoId: p.id, dono: p, nome: p.name, c, dim, onda: 0, fase: 'inicio', ate: agora() + 80, fila: [], vivos: new Map(),
    chefe: undefined, subindo: null, total: 0, fora: 0, passos: 0, proxSolta: 0, celaVez: 0,
    armadilhaEm: 0, armada: null, vezArmadilha: 0, avisou: {}, ooh: 0, palmas: 0, murmurio: 0, marca: undefined,
  };
  limparBau(dim, c);
  grades(dim, c, false);
  alcapao(dim, c, false);
  if (!naAreia(c, p.location)) safe(() => p.teleport({ x: c.x + ALTAR_ARENA.x - 1.5, y: c.y + 1, z: c.z + ALTAR_ARENA.z + 0.5 }));
  for (const q of jogadoresPerto(c, 60)) {
    titulo(q, '§6Que comecem os jogos!', { subtitle: q.id === p.id ? '§fOnda 1 de 20 em 4 segundos' : `§f${p.name} vai enfrentar as 20 ondas`, stayDuration: 60 });
    if (q.id !== p.id) q.sendMessage(`§6${p.name} §fcomeçou a luta na Arena! Entre na areia para ajudar.`);
  }
  som(dim, 'trombeta', centro(c, 5), 1.2);
  som(dim, 'torcida', centro(c, 6), 1);
  animarPlateia(dim, c, 'torce', 70);
  criarMarca();
  garantirLetreiros(dim, c);
}

function criarMarca() {
  const L = LUTA;
  if (!L) return;
  removerMarca();
  L.marca = safe(() => L.dim.spawnEntity(MARCA, centro(L.c, 9)));
  atualizarMarca();
}
function removerMarca() {
  const L = LUTA;
  if (L && valid(L.marca)) safe(() => L.marca.remove());
  if (L) L.marca = undefined;
}
function restam(L) { return L.fila.length + L.vivos.size + (L.chefe ? 1 : 0) + (L.subindo ? 1 : 0); }
export function atualizarMarca() {
  const L = LUTA;
  if (!L || !valid(L.marca)) return;
  let nome, frac;
  if (L.fase === 'inicio' || L.fase === 'descanso') {
    nome = `§6Onda ${L.onda + 1} de 20 §fem ${Math.max(0, Math.ceil((L.ate - agora()) / 20))} s`;
    frac = 1;
  } else {
    const n = restam(L);
    nome = `§eOnda ${L.onda} de 20 §f— ${n} ${n === 1 ? 'monstro' : 'monstros'}`;
    frac = L.total ? n / L.total : 0;
  }
  if (safe(() => L.marca.nameTag) !== nome) safe(() => { L.marca.nameTag = nome; });
  safe(() => /** @type {any} */ (L.marca.getComponent('minecraft:health')).setCurrentValue(Math.max(1, Math.round(frac * 100))));
}

/** Mostra para quem está na arena (e em volta). */
function paraTodos(L, f) { for (const q of jogadoresPerto(L.c, 60)) f(q); }

function iniciarOnda(n) {
  const L = LUTA;
  const o = ONDAS[n - 1];
  const t = agora();
  L.onda = n;
  L.fase = 'chamando';
  L.ate = t + 50;
  L.fila = [];
  for (const [id, q] of o.m) for (let i = 0; i < Number(q); i++) L.fila.push(id);
  for (let i = L.fila.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L.fila[i], L.fila[j]] = [L.fila[j], L.fila[i]]; }
  L.total = L.fila.length + (o.chefe ? 1 : 0);
  L.armadilhaEm = t + 220;
  L.armada = null;
  const ref = reforcoTexto(o);
  const qtd = L.fila.length;
  if (o.chefe) {
    removerMarca();
    paraTodos(L, (q) => titulo(q, `§cONDA ${n}`, { subtitle: `§f${NOME_CHEFE[o.chefe]}${o.furioso ? ' §cfurioso§f' : ''} vem do subterrâneo!`, stayDuration: 50 }));
    system.runTimeout(() => { if (LUTA === L) subirChefe(o); }, 40);
  } else {
    if (!valid(L.marca)) criarMarca();
    paraTodos(L, (q) => titulo(q, `§6Onda ${n} de 20`, { subtitle: `§f${qtd} monstros${ref ? ' §e' + ref : ''}`, stayDuration: 45 }));
  }
  if (o.armadilhas && !L.avisou[o.armadilhas]) {
    L.avisou[o.armadilhas] = true;
    const txt = { fogo: '§eAs grades de bronze no chão agora soltam §cfogo§e! Quando saírem fumaça e chiado, saia de cima.',
      fogo_lancas: '§eAgora as grades soltam §cfogo e lanças§e! Quando saírem fumaça e chiado, saia de cima.',
      rapidas: '§cAs armadilhas ficaram mais rápidas!' }[o.armadilhas];
    system.runTimeout(() => { if (LUTA === L) paraTodos(L, (q) => q.sendMessage(txt)); }, 30);
  }
  som(L.dim, 'gongo', centro(L.c, 5), 1.2);
  atualizarMarca();
  garantirLetreiros(L.dim, L.c);
}

function reforcar(m, o) {
  const r = o.r || {};
  const dur = 20 * MIN;
  if (r.v) eff(m, 'speed', dur, r.v - 1);
  if (r.f) eff(m, 'strength', dur, r.f - 1);
  if (r.r) eff(m, 'resistance', dur, r.r - 1);
  if (o.campeoes && Math.random() < 0.5) {
    safe(() => { m.nameTag = '§cCampeão'; });
    eff(m, 'absorption', dur, 3);
    eff(m, 'fire_resistance', dur, 0);
  }
}
/** Um monstro sai da cela (as celas se revezam). */
function soltar(id) {
  const L = LUTA;
  const o = ONDAS[L.onda - 1];
  const cel = celas()[L.celaVez++ % 3];
  const pos = { x: L.c.x + cel.x + 0.5, y: L.c.y + 1, z: L.c.z + cel.z + 0.5 };
  const m = safe(() => L.dim.spawnEntity(id, pos));
  if (!m) { L.total = Math.max(0, L.total - 1); return; }
  safe(() => m.addTag(TAG_ARENA));
  reforcar(m, o);
  L.vivos.set(m.id, m);
  for (let i = 0; i < 4; i++) part(L.dim, 'minecraft:basic_smoke_particle', { x: pos.x + aleat(-0.6, 0.6), y: pos.y + aleat(0, 1.6), z: pos.z + aleat(-0.6, 0.6) });
}
/** O chefão sobe pelo alçapão do meio. */
function subirChefe(o) {
  const L = LUTA;
  const { c, dim } = L;
  alcapao(dim, c, true);
  som(dim, 'alcapao', centro(c, 0), 1.2);
  const b = safe(() => dim.spawnEntity(o.chefe, { x: c.x + 0.5, y: c.y - 3, z: c.z + 0.5 }));
  if (!b) { L.total = Math.max(0, L.total - 1); alcapao(dim, c, false); return; }
  safe(() => b.addTag(TAG_ARENA));
  safe(() => b.triggerEvent('olimpo:da_arena'));   // na Arena o chefão não deixa a arma lendária dele (o prêmio é a Arma da Arena)
  if (o.furioso) {
    safe(() => b.setDynamicProperty('olimpo:furia', true));
    eff(b, 'strength', 20 * MIN, 1);
    eff(b, 'speed', 20 * MIN, 0);
  }
  L.subindo = { b, passo: 0 };
  animarPlateia(dim, c, 'torce', 110);
  som(dim, 'coro', centro(c, 6), 1.3);
  const nome = NOME_CHEFE[o.chefe];
  paraTodos(L, (q) => {
    titulo(q, `§cONDA ${L.onda}`, { subtitle: `§f${nome[0].toUpperCase() + nome.slice(1)} subiu do subterrâneo!`, stayDuration: 60 });
    actionbar(q, `§fA plateia grita: §e"${CORO[o.chefe]}"`);
  });
}
function passoSubida(L) {
  const s = L.subindo;
  const { c, dim } = L;
  if (!valid(s.b)) { L.subindo = null; alcapao(dim, c, false); return; }
  s.passo++;
  const y = c.y - 3 + Math.min(4, s.passo * 0.25);
  safe(() => s.b.teleport({ x: c.x + 0.5, y, z: c.z + 0.5 }));
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2;
    part(dim, 'minecraft:falling_dust_sand_particle', { x: c.x + 0.5 + Math.cos(a) * aleat(1, 2.6), y: c.y + 1.1, z: c.z + 0.5 + Math.sin(a) * aleat(1, 2.6) });
  }
  if (s.passo >= 16) {
    alcapao(dim, c, false);
    part(dim, 'minecraft:large_explosion', centro(c, 1.2));
    L.chefe = s.b;
    L.subindo = null;
  }
}
/** Monstro que fugiu da arena (voou, pulou o muro) volta para a areia. */
function voltar(L, m) {
  const a = Math.random() * Math.PI * 2;
  const pos = { x: L.c.x + 0.5 + Math.cos(a) * ARENA_A * 0.6, y: L.c.y + 1, z: L.c.z + 0.5 + Math.sin(a) * ARENA_B * 0.6 };
  part(L.dim, 'minecraft:basic_smoke_particle', m.location);
  safe(() => m.teleport(pos));
}

// --- armadilhas: aviso (fumaça e chiado), depois fogo ou lanças nas grades de bronze
export const RITMO = { fogo: [240, 40], fogo_lancas: [200, 40], rapidas: [140, 30] }; // [a cada quantos tiques, aviso antes]
const NAO_ALVO = [ESPECTADOR, MARCA, LETREIRO, 'minecraft:item', 'minecraft:xp_orb', 'olimpo:pedaco'];
function passoArmadilhas(L, t) {
  const o = ONDAS[L.onda - 1];
  if (!o.armadilhas) return;
  const [cada, aviso] = RITMO[o.armadilhas];
  const { c, dim } = L;
  if (!L.armada && t >= L.armadilhaEm - aviso) {
    const metade = L.vezArmadilha % 2;
    const tipo = o.armadilhas === 'fogo' || L.vezArmadilha % 2 === 0 ? 'fogo' : 'lancas';
    L.vezArmadilha++;
    L.armada = { grades: armadilhas().filter((_, i) => i % 2 === metade), tipo };
    for (const g of L.armada.grades) som(dim, 'chiado', { x: c.x + g.x + 0.5, y: c.y + 1, z: c.z + g.z + 0.5 }, 0.9);
    for (const q of jogadoresPerto(c, 40)) if (naAreia(c, q.location)) actionbar(q, `§e⚠ Cuidado! As grades de bronze vão soltar ${tipo === 'fogo' ? '§cfogo' : '§clanças'}§e!`);
  }
  if (L.armada) {
    for (const g of L.armada.grades) part(dim, 'minecraft:basic_smoke_particle', { x: c.x + g.x + aleat(0.2, 0.8), y: c.y + 1.1, z: c.z + g.z + aleat(0.2, 0.8) });
    if (t >= L.armadilhaEm) { dispararArmadilha(L, L.armada); L.armada = null; L.armadilhaEm = t + cada; }
  }
}
function dispararArmadilha(L, a) {
  const { c, dim } = L;
  for (const g of a.grades) {
    const pos = { x: c.x + g.x + 0.5, y: c.y + 1, z: c.z + g.z + 0.5 };
    if (a.tipo === 'fogo') {
      for (let k = 0; k < 10; k++) part(dim, 'minecraft:basic_flame_particle', { x: pos.x + aleat(-0.4, 0.4), y: pos.y + k * 0.25, z: pos.z + aleat(-0.4, 0.4) });
      part(dim, 'minecraft:lava_particle', pos);
      som(dim, 'fogo', pos, 1);
    } else {
      if (tipoEm(dim, c, g.x, 1, g.z) === 'minecraft:air') {
        bloco(dim, c, g.x, 1, g.z, 'minecraft:pointed_dripstone', { dripstone_thickness: 'tip', hanging: false });
        system.runTimeout(() => { if (tipoEm(dim, c, g.x, 1, g.z) === 'minecraft:pointed_dripstone') bloco(dim, c, g.x, 1, g.z, 'minecraft:air'); }, 30);
      }
      part(dim, 'minecraft:critical_hit_emitter', pos);
      som(dim, 'lancas', pos, 1);
    }
    const alvos = safe(() => dim.getEntities({ location: pos, maxDistance: 1.5, excludeTypes: NAO_ALVO })) ?? [];
    for (const e of alvos) {
      if (Math.abs(e.location.y - pos.y) > 1.8) continue;
      if (a.tipo === 'fogo') { safe(() => e.setOnFire(4, true)); safe(() => e.applyDamage(3, { cause: 'fire' })); }
      else { safe(() => e.applyDamage(5, { cause: 'stalagmite' })); safe(() => e.applyKnockback({ x: 0, z: 0 }, 0.55)); }
      if (e.id === L.donoId && agora() - L.ooh > 60) { L.ooh = agora(); som(dim, 'ooh', centro(c, 6), 1); }
    }
  }
}

function vencerOnda() {
  const L = LUTA;
  const { c, dim } = L;
  const n = L.onda;
  const o = ONDAS[n - 1];
  const p = L.dono;
  grades(dim, c, false);
  L.armada = null;
  const tem = encherBau(dim, c, o.premio);
  // recorde
  const antes = recordeDe(p);
  if (n > antes) safe(() => p.setDynamicProperty(KEY_RECORDE, n));
  const lugar = anotarRecorde(L.nome, n);
  garantirLetreiros(dim, c);
  animarPlateia(dim, c, 'torce', 90);
  som(dim, 'torcida', centro(c, 6), 1.2);
  flores(dim, c, n === 20 ? 240 : 90);
  if (n === 20) { campeao(tem); return; }
  L.fase = 'descanso';
  L.ate = agora() + DESCANSO * 20;
  if (!valid(L.marca)) criarMarca();
  paraTodos(L, (q) => {
    titulo(q, `§6Onda ${n} vencida!`, { subtitle: `§fA plateia joga flores · próxima onda em §e${DESCANSO} s`, stayDuration: 50 });
    actionbar(q, `§fBaú com prêmios no meio da arena: §e${tem}`);
  });
  if (valid(p)) {
    if (n > antes) p.sendMessage(`§6Arena: §fOnda ${n} vencida! §aNovo recorde: onda ${n}`);
    if (lugar) p.sendMessage(`§6Placar: §fvocê está em §e${lugar}º lugar`);
  }
}

function campeao(tem) {
  const L = LUTA;
  const p = L.dono;
  const { c, dim } = L;
  const vezes = campeaoDe(p) + 1;
  safe(() => p.setDynamicProperty(KEY_CAMPEAO, vezes));
  anotarRecorde(L.nome, 20, true);
  dar(p, new ItemStack(COROA, 1));
  titulo(p, '§6CAMPEÃO DA ARENA!', { subtitle: '§fVocê venceu as 20 ondas e ganhou a §aCoroa de Louros', stayDuration: 110 });
  p.sendMessage(`§6Novo título: §eCampeão da Arena§f${vezes > 1 ? ` (${vezes}x)` : ''}. A §aCoroa de Louros§f foi para a sua mochila. No baú: §e${tem}§f.`);
  for (const q of world.getAllPlayers()) if (valid(q) && q.id !== p.id) q.sendMessage(`§6${L.nome} §fvenceu as 20 ondas e é o novo §6Campeão da Arena§f!`);
  som(dim, 'trombeta', centro(c, 5), 1.3);
  system.runTimeout(() => som(dim, 'torcida', centro(c, 6), 1.3), 40);
  animarPlateia(dim, c, 'torce', 200);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    system.runTimeout(() => safe(() => dim.spawnEntity('minecraft:fireworks_rocket', { x: c.x + 0.5 + Math.cos(a) * 10, y: c.y + 2, z: c.z + 0.5 + Math.sin(a) * 7 })), i * 8);
  }
  terminarLuta();
}

/** Perdeu: caiu, saiu da areia ou saiu do jogo. */
export function perder(motivo) {
  const L = LUTA;
  if (!L) return;
  const { c, dim } = L;
  const p = L.dono;
  const venceu = Math.max(0, L.onda - 1);
  const o = Math.max(1, L.onda);
  const txt = motivo === 'caiu' ? 'Você caiu' : motivo === 'saiu' ? 'Você saiu da areia' : 'A luta acabou';
  if (valid(p)) {
    titulo(p, `§c${txt} na onda ${o}`, { subtitle: venceu ? `§fVocê venceu ${venceu} ${venceu === 1 ? 'onda' : 'ondas'}. §7A plateia vaia...` : '§7A plateia vaia...', stayDuration: 70 });
    p.sendMessage(`§6Arena: §f${txt.toLowerCase().replace('você', 'você')} na onda ${o}. Seu recorde: §eonda ${recordeDe(p) || 0}§f. Pague de novo no altar para tentar outra vez.`);
  }
  for (const q of jogadoresPerto(c, 60)) if (q.id !== L.donoId) q.sendMessage(`§6Arena: §f${L.nome} caiu na onda ${o}.`);
  animarPlateia(dim, c, 'vaia', 90);
  som(dim, 'vaia', centro(c, 6), 1.2);
  terminarLuta();
}

function terminarLuta() {
  const L = LUTA;
  if (!L) return;
  const { c, dim } = L;
  const sumir = (m) => { if (!valid(m)) return; part(dim, 'minecraft:basic_smoke_particle', m.location); safe(() => m.remove()); };
  for (const m of L.vivos.values()) sumir(m);
  if (L.chefe) sumir(L.chefe);
  if (L.subindo) sumir(L.subindo.b);
  for (const m of safe(() => dim.getEntities({ tags: [TAG_ARENA], location: centro(c), maxDistance: 80 })) ?? []) sumir(m);
  grades(dim, c, false);
  alcapao(dim, c, false);
  removerMarca();
  LUTA = null;
  garantirLetreiros(dim, c);
}

/** A luta, a cada 5 tiques. */
export function passoLuta() {
  const L = LUTA;
  if (!L) return;
  const t = agora();
  L.passos++;
  const p = L.dono;
  const { c, dim } = L;
  if (!valid(p) || safe(() => p.dimension.id) !== OVER) { perder('sumiu'); return; }
  // fora da areia: 3 segundos para voltar
  if (!naAreia(c, p.location)) {
    L.fora += 5;
    if (L.fora >= 60) { perder('saiu'); return; }
    actionbar(p, `§cVolte para a areia! §f${Math.ceil((60 - L.fora) / 20)}...`);
  } else L.fora = 0;
  // monstros: tira os que caíram, traz de volta os que fugiram
  for (const [id, m] of L.vivos) {
    if (!valid(m)) { L.vivos.delete(id); continue; }
    if (L.passos % 4 === 0 && !naArena(c, m.location)) voltar(L, m);
  }
  if (L.chefe && !valid(L.chefe)) L.chefe = undefined;
  if (L.chefe && L.passos % 4 === 0 && !naArena(c, L.chefe.location)) voltar(L, L.chefe);
  if (L.subindo) passoSubida(L);
  if (L.fase === 'inicio' || L.fase === 'descanso') {
    if (t >= L.ate) { iniciarOnda(L.onda + 1); return; }
    if (L.passos % 4 === 0) atualizarMarca();
    return;
  }
  if (L.fase === 'chamando') {
    if (t < L.ate) return;
    L.fase = 'onda';
    if (L.fila.length) { grades(dim, c, true); som(dim, 'grade', centro(c, 2), 1.2); }
  }
  // soltar da fila (no máximo MAX_VIVOS vivos ao mesmo tempo)
  if (L.fila.length && L.vivos.size < MAX_VIVOS && t >= L.proxSolta) { soltar(L.fila.shift()); L.proxSolta = t + 10; }
  passoArmadilhas(L, t);
  // plateia: murmúrio de fundo e alguns torcendo
  if (t - L.murmurio > 110) {
    L.murmurio = t;
    som(dim, 'murmurio', centro(c, 6), 0.6);
    animarPlateia(dim, c, Math.random() < 0.5 ? 'torce' : 'aplaude', 40, 0.2);
  }
  if (!L.fila.length && !L.vivos.size && !L.chefe && !L.subindo) { vencerOnda(); return; }
  atualizarMarca();
}
system.runInterval(() => safe(passoLuta), 5);

world.afterEvents.entityDie.subscribe((ev) => {
  const L = LUTA;
  if (!L) return;
  const e = ev.deadEntity;
  const id = safe(() => e.id);
  if (id === L.donoId) { perder('caiu'); return; }
  if (!safe(() => e.hasTag(TAG_ARENA))) return;
  L.vivos.delete(id);
  if (L.chefe && safe(() => L.chefe.id) === id) L.chefe = undefined;
  animarPlateia(L.dim, L.c, 'aplaude', 40, 0.3);
  if (agora() - L.palmas > 60) { L.palmas = agora(); som(L.dim, 'aplauso', centro(L.c, 6), 0.7); }
});
world.afterEvents.entityHurt.subscribe((ev) => {
  const L = LUTA;
  if (!L || ev.damage < 5 || safe(() => ev.hurtEntity.id) !== L.donoId) return;
  if (agora() - L.ooh < 100) return;
  L.ooh = agora();
  som(L.dim, 'ooh', centro(L.c, 6), 1);
});
world.afterEvents.playerLeave.subscribe((ev) => { if (LUTA && ev.playerId === LUTA.donoId) system.run(() => perder('sumiu')); });

// ------------------------------------------------------------------ vigia (a cada 2 s): plateia, letreiros, construção pela metade, sobras
export function vigiarColiseu() {
  const c = coliseu();
  if (!c) return;
  const dim = overworld();
  if (!dim) return;
  const perto = jogadoresPerto(c, 90);
  if (c.est !== 'pronto') {
    // o jogo fechou no meio da construção: termina quando alguém chegar perto
    if (!construindo && perto.length && safe(() => dim.isChunkLoaded(centro(c)))) erguerColiseu(dim, c, true).catch(() => {});
    return;
  }
  if (!perto.length) {
    if (!LUTA && !jogadoresPerto(c, 130).length) tirarTudo(dim, c);
    return;
  }
  if (!safe(() => dim.isChunkLoaded(centro(c)))) return;
  garantirPlateia(dim, c);
  garantirLetreiros(dim, c);
  acalmarPlateia(dim, c);
  if (!LUTA) {
    // sobras de uma luta de quando o jogo fechou
    for (const m of safe(() => dim.getEntities({ tags: [TAG_ARENA], location: centro(c), maxDistance: 80 })) ?? []) safe(() => m.remove());
    for (const m of safe(() => dim.getEntities({ type: MARCA, location: centro(c), maxDistance: 80 })) ?? []) safe(() => m.remove());
    const g = celas()[0].grade;
    if (tipoEm(dim, c, g.x, 2, g.z) === 'minecraft:air') grades(dim, c, false);
    if (tipoEm(dim, c, 0, 0, 0) === 'minecraft:air') alcapao(dim, c, false);
  }
}
system.runInterval(() => safe(vigiarColiseu), 40);

system.beforeEvents.startup.subscribe((ev) => {
  ev.blockComponentRegistry.registerCustomComponent('olimpo:altar_arena', {
    onPlayerInteract(e) {
      const p = e.player;
      const block = e.block;
      if (p) system.run(() => safe(() => tocarAltarArena(block, p)));
    },
  });
});
