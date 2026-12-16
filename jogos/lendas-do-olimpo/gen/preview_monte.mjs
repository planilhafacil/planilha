// Gera um terreno de teste, aplica a planta do Monte do Olimpo e salva os blocos visíveis para o visualizador.
import { planejarMonte, areaDoMonte } from '../scripts/templo.js';
import fs from 'node:fs';

const [rot = '0', saida = 'viewer/monte_data.js', terreno = 'colinas'] = process.argv.slice(2);
const ROT = +rot;
// jogador nasce em (0,0); o monte fica a ~60 blocos na direção certa para a frente olhar para ele
const DIST = 70;
const frente = [[0, -1], [1, 0], [0, 1], [-1, 0]][ROT]; // direção da frente do templo
const cx = -frente[0] * DIST, cz = -frente[1] * DIST;

function hash(x, z, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
function ruido(x, z, f, s) {
  const X = x / f, Z = z / f, x0 = Math.floor(X), z0 = Math.floor(Z), tx = X - x0, tz = Z - z0;
  const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash(x0, z0, s), b = hash(x0 + 1, z0, s), c = hash(x0, z0 + 1, s), d = hash(x0 + 1, z0 + 1, s);
  const ab = a + (b - a) * sx, cd = c + (d - c) * sx; return ab + (cd - ab) * sz;
}
const altura = (x, z) => terreno === 'plano' ? 64 : 64 + Math.round((ruido(x, z, 28, 1) - 0.5) * 8 + (ruido(x, z, 9, 2) - 0.5) * 3);
const MAR = 62;

const W = new Map();
const K = (x, y, z) => x + ',' + y + ',' + z;
const area = areaDoMonte({ cx, cz, rot: ROT });
const X1 = Math.min(area.min[0], -20) - 12, X2 = Math.max(area.max[0], 20) + 12;
const Z1 = Math.min(area.min[1], -20) - 12, Z2 = Math.max(area.max[1], 20) + 12;
const raw = new Map();
// terreno
for (let x = X1; x <= X2; x++) {
  for (let z = Z1; z <= Z2; z++) {
    const h = altura(x, z);
    for (let y = h - 4; y <= h; y++) W.set(K(x, y, z), y === h ? (h < MAR ? 'minecraft:sand' : 'minecraft:grass_block') : 'minecraft:dirt');
    for (let y = h + 1; y <= MAR; y++) W.set(K(x, y, z), 'minecraft:water');
    raw.set(x + ',' + z, Math.max(h, MAR));
  }
}
// árvores
for (let x = X1 + 3; x <= X2 - 3; x++) {
  for (let z = Z1 + 3; z <= Z2 - 3; z++) {
    if (hash(x, z, 77) > 0.012) continue;
    const h = altura(x, z);
    if (h < MAR + 1) continue;
    const t = 4 + Math.floor(hash(x, z, 78) * 3);
    for (let y = h + 1; y <= h + t; y++) W.set(K(x, y, z), 'minecraft:oak_log');
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = t - 1; dy <= t + 1; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - t) * 2 > 3) continue;
      const k = K(x + dx, h + dy, z + dz);
      if (!W.has(k)) W.set(k, 'minecraft:oak_leaves');
      raw.set((x + dx) + ',' + (z + dz), Math.max(raw.get((x + dx) + ',' + (z + dz)) || 0, h + dy));
    }
  }
}

const chao = (x, z) => {
  if (x < X1 || x > X2 || z < Z1 || z > Z2) return undefined;
  const h = altura(x, z);
  return { y: Math.max(h, MAR), raw: raw.get(x + ',' + z) ?? h, id: h < MAR ? 'minecraft:water' : 'minecraft:grass_block' };
};
// altura base: mediana em volta do centro (igual ao jogo)
const amostras = [];
for (let dx = -12; dx <= 12; dx += 6) for (let dz = -12; dz <= 12; dz += 6) amostras.push(chao(cx + dx, cz + dz).y);
amostras.sort((a, b) => a - b);
const y0 = amostras[Math.floor(amostras.length / 2)];

const t0 = Date.now();
const plano = planejarMonte({ cx, cz, rot: ROT, y0 }, chao);
const t1 = Date.now();
for (const [x, y1, y2, z, id] of plano.enchimentos) for (let y = y1; y <= y2; y++) { if (id === 'minecraft:air') W.delete(K(x, y, z)); else W.set(K(x, y, z), id); }
let soAr = 0;
for (const [x, y, z, id, est, ar] of plano.blocos.values()) {
  const k = K(x, y, z);
  if (ar && W.has(k) && W.get(k) !== 'minecraft:water') { soAr++; continue; }
  if (id === 'minecraft:air') W.delete(k); else W.set(k, id + (est ? '|' + JSON.stringify(est) : ''));
}
console.log(`planta: ${plano.blocos.size} blocos, ${plano.enchimentos.length} colunas em ${t1 - t0} ms; altar`, plano.altar, 'arena', plano.arena, 'entrada', plano.entrada, 'caixa', plano.caixa, 'y0', y0);

// só os blocos visíveis
const cheio = (id) => id && !/air|water|lantern|campfire|end_rod|pressure_plate|carpet|snow_layer|slab|stairs|nuvem|leaves|decorated_pot|altar/.test(id);
const out = [];
const tipos = new Map();
for (const [k, id] of W) {
  const [x, y, z] = k.split(',').map(Number);
  let vis = false;
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
    if (!cheio(W.get(K(x + dx, y + dy, z + dz)))) { vis = true; break; }
  }
  if (!vis) continue;
  if (!tipos.has(id)) tipos.set(id, tipos.size);
  out.push(x, y, z, tipos.get(id));
}
fs.writeFileSync(saida, 'window.MONTE=' + JSON.stringify({ tipos: [...tipos.keys()], b: out, centro: [cx, plano.topo, cz], spawn: [0, altura(0, 0), 0], rot: ROT, altar: plano.altar, entrada: plano.entrada }) + ';');
console.log('visíveis', out.length / 4, 'tipos', tipos.size, 'ignorados (só no ar)', soAr);
