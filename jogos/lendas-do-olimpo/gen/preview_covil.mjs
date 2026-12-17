// Gera um terreno de teste do tipo certo, aplica a planta de um covil e salva os blocos visíveis para o visualizador.
// uso: node gen/preview_covil.mjs <minotauro|medusa|hidra|ciclope> [rot] [saida]
import { planejarCovil } from '../scripts/covis.js';
import fs from 'node:fs';

const [tipo = 'minotauro', rot = '0', saidaArg] = process.argv.slice(2);
const ROT = +rot;
const saida = saidaArg || `viewer/covil_${tipo}.js`;
const cx = 0, cz = 0;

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
const MAR = 62;
// cada lugar tem um jeito de terreno
const BIOMA = {
  minotauro: { alt: (x, z) => 66 + Math.round((ruido(x, z, 30, 1) - 0.5) * 9 + (ruido(x, z, 9, 2) - 0.5) * 3), topo: () => 'minecraft:grass_block', baixo: 'minecraft:dirt', arvore: 0.012, tronco: 'minecraft:oak_log', folha: 'minecraft:oak_leaves' },
  medusa: { alt: (x, z) => 66 + Math.round((ruido(x, z, 26, 3) - 0.5) * 7 + (ruido(x, z, 8, 4) - 0.5) * 2), topo: () => 'minecraft:sand', baixo: 'minecraft:sandstone', arvore: 0, cacto: 0.004, mato: 0.01 },
  hidra: { alt: (x, z) => 62 + Math.round((ruido(x, z, 22, 5) - 0.45) * 5 + (ruido(x, z, 7, 6) - 0.5) * 2), topo: () => 'minecraft:grass_block', baixo: 'minecraft:dirt', arvore: 0.014, tronco: 'minecraft:oak_log', folha: 'minecraft:oak_leaves', larga: true },
  ciclope: { alt: (x, z) => 72 + Math.round((ruido(x, z, 34, 7) - 0.5) * 26 + (ruido(x, z, 11, 8) - 0.5) * 8 + Math.max(0, (z + x * 0.3) / 6)), topo: (h) => h > 84 ? 'minecraft:snow' : h > 74 ? 'minecraft:stone' : 'minecraft:grass_block', baixo: 'minecraft:stone', arvore: 0.01, tronco: 'minecraft:spruce_log', folha: 'minecraft:spruce_leaves', pinheiro: true },
}[tipo];

const W = new Map();
const K = (x, y, z) => x + ',' + y + ',' + z;
const raw = new Map();
const X1 = -62, X2 = 62, Z1 = -62, Z2 = 62;
for (let x = X1; x <= X2; x++) {
  for (let z = Z1; z <= Z2; z++) {
    const h = BIOMA.alt(x, z);
    for (let y = h - 5; y <= h; y++) W.set(K(x, y, z), y === h ? (h < MAR ? (tipo === 'hidra' ? 'minecraft:mud' : 'minecraft:sand') : BIOMA.topo(h)) : BIOMA.baixo);
    for (let y = h + 1; y <= MAR; y++) W.set(K(x, y, z), 'minecraft:water');
    raw.set(x + ',' + z, Math.max(h, MAR));
  }
}
// árvores, cactos e mato
for (let x = X1 + 3; x <= X2 - 3; x++) {
  for (let z = Z1 + 3; z <= Z2 - 3; z++) {
    const h = BIOMA.alt(x, z);
    if (h < MAR + 1) continue;
    const k = hash(x, z, 77);
    if (BIOMA.cacto && k < BIOMA.cacto) { for (let y = h + 1; y <= h + 3; y++) W.set(K(x, y, z), 'minecraft:cactus'); raw.set(x + ',' + z, h + 3); continue; }
    if (BIOMA.mato && k > 1 - BIOMA.mato) { W.set(K(x, h + 1, z), 'minecraft:deadbush'); continue; }
    if (k > BIOMA.arvore) continue;
    if (BIOMA.topo(h) === 'minecraft:snow') continue;
    const t = (BIOMA.pinheiro ? 6 : 4) + Math.floor(hash(x, z, 78) * 3);
    for (let y = h + 1; y <= h + t; y++) W.set(K(x, y, z), BIOMA.tronco);
    const R = BIOMA.larga ? 3 : 2;
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) for (let dy = BIOMA.pinheiro ? 2 : t - 1; dy <= t + 1; dy++) {
      const r = BIOMA.pinheiro ? Math.max(0, Math.round((t + 1 - dy) / 2.2)) : R;
      if (BIOMA.pinheiro ? Math.abs(dx) + Math.abs(dz) > r : Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - t) * 2 > R + 1) continue;
      const kk = K(x + dx, h + dy, z + dz);
      if (!W.has(kk)) W.set(kk, BIOMA.folha);
      raw.set((x + dx) + ',' + (z + dz), Math.max(raw.get((x + dx) + ',' + (z + dz)) || 0, h + dy));
    }
  }
}

const chao = (x, z) => {
  if (x < X1 || x > X2 || z < Z1 || z > Z2) return undefined;
  const h = BIOMA.alt(x, z);
  return { y: Math.max(h, MAR), raw: raw.get(x + ',' + z) ?? h, id: h < MAR ? 'minecraft:water' : W.get(K(x, h, z)) };
};
// altura base: mediana em volta do centro (igual ao jogo)
const amostras = [];
for (let dx = -16; dx <= 16; dx += 8) for (let dz = -16; dz <= 16; dz += 8) amostras.push(chao(cx + dx, cz + dz).y);
amostras.sort((a, b) => a - b);
let y0 = amostras[Math.floor(amostras.length / 2)];
if (tipo === 'hidra') y0 = Math.max(MAR, y0);

const t0 = Date.now();
const plano = planejarCovil(tipo, { cx, cz, rot: ROT, y0 }, chao);
const t1 = Date.now();
for (const [x, y1, y2, z, id] of plano.enchimentos) for (let y = y1; y <= y2; y++) { if (id === 'minecraft:air') W.delete(K(x, y, z)); else W.set(K(x, y, z), id); }
for (const [x, y, z, id, est] of plano.blocos.values()) {
  const k = K(x, y, z);
  if (id === 'minecraft:air') W.delete(k); else W.set(k, id + (est ? '|' + JSON.stringify(est) : ''));
}
const nArm = {};
for (const a of plano.armadilhas) nArm[a.tipo] = (nArm[a.tipo] || 0) + 1;
console.log(`${tipo}: ${plano.blocos.size} blocos, ${plano.enchimentos.length} colunas em ${t1 - t0} ms; y0 ${y0}; chefe`, plano.chefe, 'baú', plano.bau, 'guardas', plano.guardas.length, 'armadilhas', nArm);

// só os blocos visíveis
const cheio = (id) => id && !/air|water|lava|lantern|campfire|chain|pressure_plate|carpet|snow_layer|slab|stairs|leaves|decorated_pot|fence|iron_bars|web|deadbush|waterlily|chest|anvil|cauldron|mangrove_roots|cactus/.test(id);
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
const marcas = { chefe: plano.chefe, bau: plano.bau, guardas: plano.guardas, armadilhas: plano.armadilhas.map((a) => ({ tipo: a.tipo, gatilho: a.gatilho, n: (a.blocos || a.de || []).length })) };
fs.writeFileSync(saida, 'window.MONTE=' + JSON.stringify({ tipos: [...tipos.keys()], b: out, centro: [cx, y0, cz], rot: ROT, tipo, marcas }) + ';');
console.log('visíveis', out.length / 4, 'tipos', tipos.size);
