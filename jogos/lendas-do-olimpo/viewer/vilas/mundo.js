// Desenha os blocos das vilas (prévia): faces escondidas fora, luz de canto (AO), sombra do sol, mar e gente.
const P = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputEncoding = THREE.sRGBEncoding;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const TARDE = P.get('luz') === 'tarde', TEMPESTADE = P.get('luz') === 'tempestade';
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  if (TEMPESTADE) { gr.addColorStop(0, '#3d4c5e'); gr.addColorStop(.6, '#7c8b99'); gr.addColorStop(1, '#a9b4bb'); }
  else if (TARDE) { gr.addColorStop(0, '#4a7fc4'); gr.addColorStop(.55, '#9cc0e2'); gr.addColorStop(.8, '#f2dcb8'); gr.addColorStop(1, '#f7cf98'); }
  else { gr.addColorStop(0, '#3f86d8'); gr.addColorStop(.6, '#8ec4f0'); gr.addColorStop(1, '#dcedf8'); }
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; scene.background = t;
}
scene.fog = new THREE.Fog(TEMPESTADE ? 0x98a4ad : TARDE ? 0xe8d8bc : 0xcfe4f4, +(P.get('nevoa') || 110), 330);
function hash(a, b, s = 0) { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }

// ---------------------------------------------------------------- texturas
const IM = {}, TX = {};
const ruim = (x, y, s, f) => 1 + (hash(x, y, s) - .5) * f;
function pinta(nome, n, f) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = f(x, y) || [0, 0, 0, 0], i = (y * n + x) * 4; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = q[3] ?? 255; }
  g.putImageData(d, 0, 0); return c;
}
const tom = (c, k, a = 255) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k), a];
const la = (c) => (x, y) => tom(c, (.93 + .1 * Math.sin((x + y * .6) * 1.3) * .5) * ruim(x, y, 3, .12));
const folha = (c, furo, s) => (x, y) => { const h = hash(x >> 1, y >> 1, s), k = hash(x, y, s + 1); return h < furo ? null : tom(c, .62 + h * .45 + k * .18); };
const PROC = {
  red_wool: [16, la([168, 36, 34])], white_wool: [16, la([238, 236, 228])], blue_wool: [16, la([48, 84, 168])], yellow_wool: [16, la([238, 184, 52])], light_blue_wool: [16, la([94, 170, 214])], purple_wool: [16, la([122, 62, 150])], green_wool: [16, la([92, 122, 44])],
  azalea_leaves: [16, folha([134, 150, 104], .2, 21)], spruce_leaves: [16, folha([58, 92, 58], .12, 31)], oak_leaves: [16, folha([84, 132, 52], .18, 41)],
  parreira: [16, (x, y) => (y > 13 && x % 7 !== 3 ? null : folha([92, 146, 52], .25, 51)(x, y))],
  parreira_uva: [16, (x, y) => { const d = Math.min(Math.hypot(x - 4.5, (y - 9) * .8), Math.hypot(x - 11.5, (y - 11) * .8)); return d < 3 ? tom([104, 48, 128], .8 + hash(x, y, 3) * .5) : folha([92, 146, 52], .3, 52)(x, y); }],
  agua: [64, (x, y) => { const p = 6.28318 / 64, v = Math.sin(p * (2 * x + 3 * Math.sin(p * 2 * y) * 3)) * .4 + Math.sin(p * (5 * y + 4 * Math.sin(p * 3 * x))) * .35 + Math.sin(p * (3 * x - 4 * y)) * .25; return tom([42, 116, 172], 1 + v * .07 + (v > .68 ? .1 : 0), 212); }],
  gold_block: [16, (x, y) => tom([244, 200, 62], (x === 0 || y === 0 ? 1.12 : x === 15 || y === 15 ? .8 : 1 + ((x * 3 + y) % 7) * .012) * ruim(x, y, 5, .05))],
  bronze: [16, (x, y) => tom([176, 124, 62], (x === 0 || y === 0 ? 1.1 : x === 15 || y === 15 ? .78 : 1) * ruim(x, y, 6, .16))], ferro: [16, (x, y) => tom([176, 180, 186], ruim(x, y, 7, .12))], ferro_escuro: [16, (x, y) => tom([74, 76, 82], ruim(x, y, 7, .16))],
  marmore: [16, (x, y) => tom([236, 232, 224], ruim(x, y, 8, .06) * (hash((x + y) >> 1, 3, 2) < .12 ? .92 : 1))],
  dark_prismarine: [16, (x, y) => tom([50, 96, 82], (x % 8 === 0 || y % 8 === 0 ? .75 : 1) * ruim(x, y, 9, .15))],
  palha: [16, (x, y) => tom([206, 170, 62], (.82 + .25 * hash(x, y >> 2, 4)) * (y === 4 || y === 11 ? .62 : 1))], palha_topo: [16, (x, y) => tom([214, 180, 74], .8 + .3 * hash(x, y, 4))],
  terra_arada: [16, (x, y) => tom([96, 62, 36], (y % 4 === 0 ? .7 : 1) * ruim(x, y, 10, .25))], trilha: [32, (x, y) => tom([176, 146, 92], (hash(x >> 2, y >> 2, 3) < .14 ? .84 : 1) * ruim(x, y, 11, .12))],
  trigo: [16, (x, y) => (hash(x, 0, 12) < .3 || y < 2 + hash(x, 1, 12) * 5 ? null : tom(y < 9 ? [222, 186, 84] : [186, 164, 72], .82 + hash(x, y, 13) * .3))],
  capim: [16, (x, y) => (hash(x, 0, 14) < .45 || y < 5 + hash(x, 1, 14) * 8 ? null : tom([98, 146, 58], .7 + hash(x, y, 15) * .4))],
  alga: [16, (x, y) => ((x + (y >> 2)) % 5 ? null : tom([60, 120, 60], .8 + hash(x, y, 3) * .4))],
  poppy: [16, (x, y) => (Math.hypot(x - 7.5, y - 6) < 3 ? tom([210, 40, 32], .85 + hash(x, y, 1) * .3) : x === 7 && y > 8 ? [70, 120, 40] : null)], cornflower: [16, (x, y) => (Math.hypot(x - 7.5, y - 6) < 3 ? tom([84, 110, 226], .85 + hash(x, y, 1) * .3) : x === 7 && y > 8 ? [70, 120, 40] : null)], oxeye_daisy: [16, (x, y) => { const r = Math.hypot(x - 7.5, y - 6); return r < 1.4 ? [240, 200, 50] : r < 3.6 ? [246, 246, 240] : x === 7 && y > 8 ? [70, 120, 40] : null; }],
  porta: [16, (x, y) => tom([40, 104, 142], (x === 0 || x === 15 || y === 0 ? .7 : x % 5 === 0 ? .82 : 1) * ruim(x, y, 16, .1))], porta_v: [16, (x, y) => tom([128, 44, 40], (x === 0 || x === 15 || y === 0 ? .7 : x % 5 === 0 ? .82 : 1) * ruim(x, y, 16, .1))], porta_m: [16, (x, y) => tom([118, 82, 48], (x === 0 || x === 15 || y === 0 ? .7 : x % 5 === 0 ? .82 : 1) * ruim(x, y, 16, .1))],
  veneziana: [16, (x, y) => tom([46, 116, 158], (x < 2 || x > 13 || y < 2 || y > 13 ? .78 : y % 3 === 0 ? .66 : 1) * ruim(x, y, 17, .06))], veneziana_v: [16, (x, y) => tom([138, 50, 42], (x < 2 || x > 13 || y < 2 || y > 13 ? .78 : y % 3 === 0 ? .66 : 1))], veneziana_m: [16, (x, y) => tom([126, 88, 52], (x < 2 || x > 13 || y < 2 || y > 13 ? .78 : y % 3 === 0 ? .66 : 1))],
  barril: [16, (x, y) => tom([132, 94, 54], (y === 3 || y === 12 ? .5 : x % 4 === 0 ? .8 : 1) * ruim(x, y, 18, .1))], barril_topo: [16, (x, y) => tom([148, 108, 64], (x === 0 || y === 0 || x === 15 || y === 15 ? .6 : x % 4 === 0 ? .8 : 1))],
  bau: [16, (x, y) => tom([166, 116, 52], (x === 0 || y === 0 || x === 15 || y === 15 ? .55 : y === 6 ? .5 : 1) * ruim(x, y, 19, .1))], bancada: [16, (x, y) => tom([150, 104, 60], (x % 5 === 0 || y % 5 === 0 ? .7 : 1))],
  vaso: [32, (x, y) => { const f = y % 32; if (f < 3 || f > 28) return tom([40, 28, 24], 1); if (f < 7) return tom([196, 104, 56], (x + (f < 5 ? 0 : 4)) % 8 < 4 ? 1 : .42); if (f > 22 && f < 25) return tom([40, 28, 24], 1); const g = Math.abs((x % 16) - 8) + Math.abs(f - 14) * .8; return tom([200, 108, 58], g < 4.4 && g > 1.2 ? .28 : ruim(x, y, 4, .08)); }],
  cal_azul: [32, (x, y) => { if (y < 3 || y > 28) return tom([224, 178, 60], 1); const m = x % 16, f = y - 6; const homem = (Math.hypot(m - 8, f - 3) < 2.3) || (Math.abs(m - 8) < 2 && f > 4 && f < 13) || (Math.abs(m - 8 - (f - 12) * .3) < 1.2 && f >= 13 && f < 21) || (Math.abs(m - 8 + (f - 12) * .3) < 1.2 && f >= 13 && f < 21) || (m === 12 && f > -1 && f < 21); return homem ? tom([196, 96, 52], 1) : tom([42, 84, 142], ruim(x, y, 5, .08)); }],
  rede: [16, (x, y) => ((x + y) % 5 === 0 || (x - y + 20) % 5 === 0 ? tom([186, 160, 112], 1) : null)], corrente: [16, (x, y) => (Math.abs(x - 7.5) < 1.6 && y % 4 < 3 ? [92, 96, 108] : null)],
  brasa: [16, (x, y) => tom([220, 110, 30], .5 + hash(x, y, 20) * .8)], lanterna: [16, (x, y) => tom([255, 206, 110], x % 5 === 0 || y % 7 === 0 ? .55 : 1.1)], vidro: [32, (x, y) => (x < 2 || y < 2 || x > 29 || y > 29 || Math.abs(x - 15.5) < 1.5 || Math.abs(y - 15.5) < 1.5 ? [112, 84, 52] : [150, 196, 214, 210])],
  escudo: [32, (x, y) => { const r = Math.hypot(x - 15.5, y - 15.5); if (r > 15.6) return null; if (r > 13) return tom([198, 144, 66], r > 14.6 ? .75 : 1.05); const a = Math.abs(Math.abs(x - 15.5) - (y - 6) * .5); return y > 6 && y < 25 && a < 1.9 ? [236, 226, 206] : tom([150, 28, 28], ruim(x, y, 3, .1)); }],
  lambda: [32, (x, y) => { const a = Math.abs(Math.abs(x - 15.5) - (y - 5) * .42); if (x < 1 || x > 30) return [214, 170, 62]; return y > 5 && y < 25 && a < 1.8 ? [240, 226, 190] : tom([158, 26, 28], .92 + .1 * Math.sin(x * .9)); }], pano_v: [16, (x, y) => (x === 0 || x === 15 ? [214, 170, 62] : tom([158, 26, 28], .92 + .1 * Math.sin(x * 1.7)))],
  alvo: [32, (x, y) => { const r = Math.hypot(x - 15.5, y - 15.5); return r > 15.6 ? null : [[214, 54, 44], [240, 236, 224], [214, 54, 44], [240, 236, 224]][Math.min(3, r >> 2)]; }],
  rosto: [16, (x, y) => ((y === 6 || y === 7) && (Math.abs(x - 4.5) < 1.2 || Math.abs(x - 10.5) < 1.2) ? [70, 74, 90] : y > 4 && y < 11 && Math.abs(x - 7.5) < 1 ? [206, 200, 188] : y === 13 && Math.abs(x - 7.5) < 3 ? [180, 140, 128] : [240, 236, 228])],
  peixe: [16, (x, y) => tom([126, 160, 182], y > 9 ? 1.4 : .8 + hash(x, y, 2) * .3)], fruta: [16, (x, y) => [[206, 48, 38], [226, 150, 40], [120, 160, 50]][((x >> 2) + (y >> 2)) % 3]], couro: [16, (x, y) => tom([150, 110, 62], ruim(x, y, 2, .2) * ((x + y) % 4 === 0 ? .8 : 1))], cama: [16, (x, y) => tom([170, 40, 38], ruim(x, y, 2, .1))], lencol: [16, () => [240, 238, 230]], cimento: [16, (x, y) => tom([232, 228, 220], ruim(x, y, 5, .05))],
  grama_lado: [32, (x, y) => (y < 5 + hash(x >> 1, 0, 3) * 4 ? tom([104, 158, 66], ruim(x, y, 4, .2)) : tom([134, 92, 60], ruim(x, y, 5, .2)))],
};
const GRAMA = new THREE.Color(0.50, 0.86, 0.28);
function textura(n) {
  if (TX[n]) return TX[n];
  let t; if (IM[n]) { t = new THREE.Texture(IM[n]); t.needsUpdate = true; } else { const d = PROC[n]; if (!d) console.error('sem textura', n); t = new THREE.CanvasTexture(pinta(n, ...(d || [2, () => [255, 0, 255]]))); }
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.generateMipmaps = true; t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; TX[n] = t; return t;
}
// ---------------------------------------------------------------- blocos
const Q3 = (l, t, b) => ({ l, t: t || l, b: b || t || l });
const CHEIO = {
  smooth_quartz: Q3('quartz_block_bottom'), quartz_block: Q3('quartz_block_side', 'quartz_block_top'), chiseled_quartz_block: Q3('quartz_block_chiseled', 'quartz_block_chiseled_top'), stone_bricks: Q3('stonebrick'), chiseled_stone_bricks: Q3('stonebrick_carved'), cracked_stone_bricks: Q3('stonebrick_cracked'), mossy_stone_bricks: Q3('stonebrick_mossy'),
  smooth_stone: Q3('stone_slab_top'), smooth_stone_slab_cheio: Q3('stone_slab_side', 'stone_slab_top'), stone: Q3('stone'), andesite: Q3('stone_andesite'), polished_diorite: Q3('stone_diorite_smooth'), cobblestone: Q3('cobblestone'), mossy_cobblestone: Q3('cobblestone_mossy'),
  sand: Q3('sand'), gravel: Q3('gravel'), coarse_dirt: Q3('coarse_dirt'), dirt: Q3('dirt'), sandstone: Q3('sandstone_normal', 'sandstone_top', 'sandstone_bottom'), cut_sandstone: Q3('sandstone_smooth', 'sandstone_top'), chiseled_sandstone: Q3('sandstone_carved', 'sandstone_top'), smooth_sandstone: Q3('sandstone_top'),
  spruce_planks: Q3('planks_spruce'), oak_planks: Q3('planks_oak'), dark_oak_planks: Q3('planks_big_oak'), hardened_clay: Q3('hardened_clay'), brick_block: Q3('brick'), gold_block: Q3('gold_block'), dark_prismarine: Q3('dark_prismarine'), hay_block: Q3('palha', 'palha_topo'), crafting_table: Q3('bancada', 'barril_topo'), barrel: Q3('barril', 'barril_topo'),
  red_wool: Q3('red_wool'), white_wool: Q3('white_wool'), blue_wool: Q3('blue_wool'), yellow_wool: Q3('yellow_wool'), light_blue_wool: Q3('light_blue_wool'), purple_wool: Q3('purple_wool'), green_wool: Q3('green_wool'), painel_azul: Q3('cal_azul', 'quartz_block_top'), grass_block: { l: 'grama_lado', t: 'grass_top', b: 'dirt', grama: 1 },
};
const FOLHAS = { azalea_leaves: 'azalea_leaves', spruce_leaves: 'spruce_leaves', oak_leaves: 'oak_leaves' };
const COR_PORTA = (id) => (id.startsWith('mangrove') ? '_v' : id.startsWith('spruce') ? '_m' : '');
const T1 = (t) => ({ l: t, t, b: t });
// caixas de um bloco no sentido "frente para o sul"; [x0,y0,z0,x1,y1,z1,tex] em 1/16
function formas(id, st, viz) {
  const s = st || {}, c = (x0, y0, z0, x1, y1, z1, t) => [x0, y0, z0, x1, y1, z1, typeof t === 'string' ? T1(t) : t];
  if (id === 'telha') { const y = s.m ? 8 : 0, t = { l: 'hardened_clay', t: 'telha_' + s.eixo, b: 'planks_spruce' }, L = [c(0, y, 0, 16, y + 8, 16, t)]; for (let i = 0; i < 2; i++) L.push(s.eixo === 'z' ? c(2.2 + i * 8, y + 8, 0, 5.8 + i * 8, y + 9.6, 16, { l: 'hardened_clay', t: 'telha_z', b: 'telha_z' }) : c(0, y + 8, 2.2 + i * 8, 16, y + 9.6, 5.8 + i * 8, { l: 'hardened_clay', t: 'telha_x', b: 'telha_x' })); if (s.m === 2) L.push(c(0, 0, 0, 16, 8, 16, 'quartz_block_bottom')); return L; }
  if (/_stairs$/.test(id)) { const t = id.startsWith('smooth_quartz') ? 'quartz_block_bottom' : 'planks_spruce'; return [c(0, 0, 0, 16, 8, 16, t), [c(8, 8, 0, 16, 16, 16, t), c(0, 8, 0, 8, 16, 16, t), c(0, 8, 8, 16, 16, 16, t), c(0, 8, 0, 16, 16, 8, t)][s.d]]; }
  if (/_slab$/.test(id)) { const t = { stone_brick_slab: 'stonebrick', spruce_slab: 'planks_spruce', smooth_sandstone_slab: 'sandstone_top' }[id]; return [s.cima ? c(0, 8, 0, 16, 16, 16, t) : c(0, 0, 0, 16, 8, 16, t)]; }
  if (/_log$/.test(id)) return [c(0, 0, 0, 16, 16, 16, s.eixo === 'y' || !s.eixo ? Q3(id === 'oak_log' ? 'log_oak' : 'log_spruce', id === 'oak_log' ? 'log_oak_top' : 'log_spruce_top') : T1(id === 'oak_log' ? 'log_oak' : 'log_spruce'))];
  if (id === 'quartz_pillar') return [c(1.5, 0, 1.5, 14.5, 16, 14.5, Q3('quartz_block_lines', 'quartz_block_lines_top')), c(0.8, 0, 4, 15.2, 16, 12, Q3('quartz_block_lines', 'quartz_block_lines_top')), c(4, 0, 0.8, 12, 16, 15.2, Q3('quartz_block_lines', 'quartz_block_lines_top'))];
  if (/_fence$/.test(id)) { const t = id === 'oak_fence' ? 'planks_oak' : 'planks_spruce', L = [c(6, 0, 6, 10, 16, 10, t)]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = viz(dx, 0, dz); if (v && /_fence$/.test(v.id)) for (const y of [6, 12]) L.push(c(dx < 0 ? 0 : dx ? 10 : 7, y, dz < 0 ? 0 : dz ? 10 : 7, dx < 0 ? 6 : dx ? 16 : 9, y + 3, dz < 0 ? 6 : dz ? 16 : 9, t)); } return L; }
  if (/_door$/.test(id)) { const t = 'porta' + COR_PORTA(id); return s.lado === 'south' ? [c(0, 0, 11, 16, 16, 14, t)] : s.lado === 'north' ? [c(0, 0, 2, 16, 16, 5, t)] : s.lado === 'east' ? [c(11, 0, 0, 14, 16, 16, t)] : [c(2, 0, 0, 5, 16, 16, t)]; }
  if (/_trapdoor$/.test(id)) { const t = 'veneziana' + COR_PORTA(id); if (!s.aberto) return [c(0, 13, 0, 16, 16, 16, t)]; return [[c(0, 0, 1, 2.5, 16, 15, t)], [c(13.5, 0, 1, 16, 16, 15, t)], [c(1, 0, 0, 15, 16, 2.5, t)], [c(1, 0, 13.5, 15, 16, 16, t)]][s.d]; }
  if (id === 'glass_pane') return s.eixo === 'z' ? [c(0, 0, 6, 16, 16, 9, 'vidro')] : [c(6, 0, 0, 9, 16, 16, 'vidro')];
  if (id === 'grass_path') return [c(0, 0, 0, 16, 15, 16, { l: 'dirt', t: 'trilha', b: 'dirt' })]; if (id === 'farmland') return [c(0, 0, 0, 16, 15, 16, { l: 'dirt', t: 'terra_arada', b: 'dirt' })];
  if (id === 'lantern') return [c(5, s.cima ? 1 : 0, 5, 11, s.cima ? 8 : 7, 11, 'lanterna'), c(6, s.cima ? 8 : 7, 6, 10, s.cima ? 10 : 9, 10, 'ferro_escuro'), ...(s.cima ? [c(7.4, 10, 7.4, 8.6, 16, 8.6, 'ferro_escuro')] : [])];
  if (id === 'campfire') return [c(1, 0, 5, 15, 4, 8, 'planks_big_oak'), c(5, 2, 1, 8, 6, 15, 'planks_big_oak'), c(3, 3, 3, 13, 6, 13, 'brasa')];
  if (id === 'decorated_pot') return [c(4.5, 0, 4.5, 11.5, 2, 11.5, 'vaso'), c(2.5, 2, 2.5, 13.5, 11, 13.5, { l: 'vaso', t: 'hardened_clay', b: 'hardened_clay' }), c(5, 11, 5, 11, 14, 11, 'hardened_clay'), c(4, 14, 4, 12, 16, 12, 'hardened_clay')];
  if (id === 'chest') return [c(1, 0, 1, 15, 10, 15, 'bau'), c(1, 10, 1, 15, 14, 15, 'bau'), c(7, 7, 15, 9, 11, 16, 'gold_block')];
  if (id === 'bed') return [c(0, 3, 0, 16, 9, 16, s.pe ? 'cama' : 'cama'), ...(s.pe ? [] : [c(2, 9, 2, 14, 11, 8, 'lencol')])];
  if (id === 'anvil') return [c(2, 0, 2, 14, 4, 14, 'ferro_escuro'), c(5, 4, 5, 11, 10, 11, 'ferro_escuro'), c(3, 10, 0, 13, 16, 16, 'ferro_escuro')]; if (id === 'chain') return [c(7, 0, 7, 9, 16, 9, 'ferro_escuro')]; if (id === 'caldeirao') return [c(3, 0, 3, 13, 10, 13, { l: 'barril', t: 'agua', b: 'barril' })];
  if (id === 'gold_ponta') return [c(5, 0, 5, 11, 4, 11, 'gold_block'), c(6.5, 4, 6.5, 9.5, 11, 9.5, 'gold_block'), c(3, 4, 7, 13, 8, 9, 'gold_block')];
  if (id === 'cesto_peixe') return [c(1, 0, 1, 15, 5, 15, 'couro'), c(3, 5, 2, 6, 7, 14, 'peixe'), c(7, 5, 3, 10, 7.6, 13, 'peixe'), c(11, 5, 2, 14, 6.8, 14, 'peixe')]; if (id === 'cesto_fruta') return [c(1, 0, 1, 15, 5, 15, 'couro'), c(2, 5, 2, 7, 9, 7, 'fruta'), c(8, 5, 3, 13, 9, 8, 'fruta'), c(4, 5, 8, 9, 9.5, 13, 'fruta'), c(9, 5, 9, 14, 8.5, 14, 'fruta')];
  if (id === 'corda') return [c(2, 0, 2, 14, 3, 14, 'couro'), c(4, 3, 4, 12, 5, 12, 'couro')]; if (id === 'floreira') return [c(1, 9, 0, 15, 13, 5, 'planks_spruce'), ...[2, 5, 8, 11].map((x, i) => c(x, 13, 1, x + 3, 15.5, 4, ['red_wool', 'azalea_leaves', 'white_wool', 'red_wool'][i]))];
  if (id === 'boneco_treino') return [c(7, 0, 7, 9, 30, 9, 'planks_oak'), c(7, 17, 0, 9, 19, 16, 'planks_oak'), c(5, 10, 4, 11, 23, 12, 'palha'), c(5, 24, 5, 11, 30, 11, 'couro'), c(4.5, 27, 4.5, 11.5, 31, 11.5, 'bronze'), c(9, 12, 13, 11, 22, 20, 'planks_big_oak')]; if (id === 'alvo') return [c(0.5, 0, 0, 1.5, 16, 16, 'alvo')].map((q) => (s.d === 1 ? [0, 0, 0, 1.5, 16, 16, T1('alvo')] : q));
  if (id === 'cabide_lancas') { const L = [c(1, 0, 6, 3, 14, 9, 'planks_spruce'), c(13, 0, 6, 15, 14, 9, 'planks_spruce'), c(1, 11, 5, 15, 13, 7, 'planks_spruce')]; for (const x of [4, 8, 12]) L.push(c(x - .5, 0, 7, x + .5, 26, 8, 'planks_oak'), c(x - 1, 26, 7, x + 1, 31, 8, 'ferro')); return L; }
  if (id === 'parreira_teto') return [c(0, 2, 0, 16, 7, 16, 'parreira_uva')]; if (id === 'parreira' || id === 'parreira_uva') return [c(0, 0, 4, 16, 14, 12, id)];
  if (id === 'estatua') { const m = s.corpo === 'gold_block' ? 'gold_block' : 'marmore', o = s.enfeite === 'gold_block' ? 'gold_block' : 'marmore'; return [c(3, 0, 4, 13, 14, 12, m), c(4, 14, 5, 12, 25, 11, m), c(5.5, 26, 5, 10.5, 32, 10.5, m), c(5, 30, 4.5, 11, 33, 11, o), c(1.5, 15, 6, 4, 25, 10, m), c(12, 22, 6, 14.5, 34, 10, m), c(3.5, 13, 4.5, 12.5, 14.5, 11.5, o), c(13, 8, 11, 14, 42, 12, o)]; }
  if (id === 'estatua_rei') return [c(1, 0, 4, 7, 22, 12, 'bronze'), c(9, 0, 2, 15, 22, 10, 'bronze'), c(0, 20, 3, 16, 28, 13, 'red_wool'), c(1, 28, 3, 15, 46, 13, 'bronze'), c(4, 47, 4, 12, 57, 12, 'bronze'), c(3.4, 52, 3.4, 12.6, 58, 12.6, 'gold_block'), c(7, 58, 0, 9, 65, 16, 'red_wool'), c(-5, 27, 4, 0.5, 45, 11, 'bronze'), c(15.5, 40, 5, 21, 58, 11, 'bronze'), c(17.5, 0 + 14, 11, 19, 78, 12.5, 'planks_big_oak'), c(16.6, 78, 11, 19.9, 88, 12.5, 'gold_block'), c(-2, 26, -5, 18, 46, 2, 'red_wool'), c(-10, 22, 11, 4, 40, 14, 'bronze')];
  if (id === 'fumaca') return [];
  return null;
}
const DIR6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const FRESTA = /azalea|leaves|vidro|rede|trigo|capim|poppy|cornflower|daisy|parreira|alga|escudo|alvo|corrente/;
class Malha {
  constructor() { this.g = new Map(); }
  b(t, agua) { const k = (agua ? '~' : '') + t; if (!this.g.has(k)) this.g.set(k, { p: [], n: [], u: [], c: [], i: [], t, agua }); return this.g.get(k); }
  quad(t, ps, n, uv, cs, agua) { const B = this.b(t, agua), k = B.p.length / 3; ps.forEach((p, i) => { B.p.push(...p); B.n.push(...n); B.u.push(...uv[i]); B.c.push(...cs[i]); }); const vira = cs[0][0] + cs[2][0] < cs[1][0] + cs[3][0]; if (vira) B.i.push(k + 1, k + 2, k + 3, k + 1, k + 3, k); else B.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  fecha(sc) {
    for (const B of this.g.values()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i);
      const o = { map: textura(B.t), vertexColors: true }; if (FRESTA.test(B.t)) { o.alphaTest = .45; o.side = THREE.DoubleSide; } if (B.agua) { o.transparent = true; o.depthWrite = false; } if (/lanterna|brasa/.test(B.t)) { o.emissive = new THREE.Color(0xff9a30); o.emissiveIntensity = .55; o.emissiveMap = textura(B.t); }
      const m = new THREE.Mesh(g, B.agua ? new THREE.MeshPhongMaterial({ ...o, shininess: 90, specular: 0x99bbcc }) : new THREE.MeshLambertMaterial(o)); m.castShadow = !B.agua; m.receiveShadow = true; if (B.agua) m.renderOrder = 2; sc.add(m);
    }
  }
}
const LADO_D = { south: 2, north: 3, east: 0, west: 1 };
/** desenha um mapa de blocos; pega(x,y,z) → {id, st} */
function desenharBlocos(lista, pega, sc) {
  const M = new Malha(), AO = [.5, .68, .85, 1];
  const opaco = (b) => !!b && (!!CHEIO[b.id] || /_log$/.test(b.id));
  const op = (x, y, z) => opaco(pega(x, y, z));
  const face = (x, y, z, f, q, borda, tinta, agua) => {   // q: caixa em 1/16
    const [dx, dy, dz] = DIR6[f], [a0, b0, c0, a1, b1, c1, tx] = q, t = dy > 0 ? tx.t : dy < 0 ? tx.b : tx.l, X0 = a0 / 16, X1 = a1 / 16, Y0 = b0 / 16, Y1 = b1 / 16, Z0 = c0 / 16, Z1 = c1 / 16;
    const V = [[[X1, Y1, Z1], [X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0]], [[X0, Y1, Z0], [X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1]], [[X0, Y1, Z0], [X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0]], [[X0, Y0, Z1], [X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1]], [[X0, Y1, Z1], [X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1]], [[X1, Y1, Z0], [X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0]]][f];
    const uv = V.map(([a, b, c]) => (dy ? [a, 1 - c] : dx ? [dx > 0 ? 1 - c : c, b] : [dz > 0 ? a : 1 - a, b]));
    const cs = V.map(([a, b, c]) => {
      let k = 1; if (borda) { const u = dx ? [0, b > .5 ? 1 : -1, 0] : [a > .5 ? 1 : -1, 0, 0], w = dz ? [0, b > .5 ? 1 : -1, 0] : dy ? [0, 0, c > .5 ? 1 : -1] : [0, 0, c > .5 ? 1 : -1]; const o1 = op(x + dx + u[0], y + dy + u[1], z + dz + u[2]), o2 = op(x + dx + w[0], y + dy + w[1], z + dz + w[2]), o3 = op(x + dx + u[0] + w[0], y + dy + u[1] + w[1], z + dz + u[2] + w[2]); k = AO[o1 && o2 ? 0 : 3 - o1 - o2 - o3]; }
      k *= dy > 0 ? 1 : dy < 0 ? .62 : dx ? .86 : .94; return tinta ? [k * tinta.r, k * tinta.g, k * tinta.b] : [k, k, k];
    });
    M.quad(t, V.map(([a, b, c]) => [x + a, y + b, z + c]), DIR6[f], uv, cs, agua);
  };
  const cruz = (x, y, z, t, tinta) => { for (const [a, b] of [[[.1, .1], [.9, .9]], [[.1, .9], [.9, .1]]]) M.quad(t, [[x + a[0], y + 1, z + a[1]], [x + a[0], y, z + a[1]], [x + b[0], y, z + b[1]], [x + b[0], y + 1, z + b[1]]], [0, 1, 0], [[0, 1], [0, 0], [1, 0], [1, 1]], Array(4).fill(tinta || [1, 1, 1])); };
  const placaD = (x, y, z, d, t, x0, y0, x1, y1, fora = .06) => {   // quadro encostado na parede; d = para onde olha
    const pt = (a, b) => (d === 2 ? [x + a, y + b, z + fora] : d === 3 ? [x + 1 - a, y + b, z + 1 - fora] : d === 0 ? [x + fora, y + b, z + 1 - a] : [x + 1 - fora, y + b, z + a]); const n = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]][d];
    M.quad(t, [pt(x0, y1), pt(x0, y0), pt(x1, y0), pt(x1, y1)], n, [[0, 1], [0, 0], [1, 0], [1, 1]], Array(4).fill([1, 1, 1]));
  };
  for (const [x, y, z, b] of lista) {
    const { id, st } = b, C = CHEIO[id];
    if (C) { for (let f = 0; f < 6; f++) { const [dx, dy, dz] = DIR6[f]; if (op(x + dx, y + dy, z + dz)) continue; const v = pega(x + dx, y + dy, z + dz); if (f === 3 && !v && y <= 0) continue; face(x, y, z, f, [0, 0, 0, 16, 16, 16, C], true, C.grama && f === 2 ? GRAMA : null); } continue; }
    if (id === 'water') { for (let f = 0; f < 6; f++) { const [dx, dy, dz] = DIR6[f], v = pega(x + dx, y + dy, z + dz); if (f === 3 || (v && v.id === 'water') || opaco(v)) continue; if (f !== 2 && y < 0) continue; face(x, y, z, f, [0, 0, 0, 16, 14, 16, T1('agua')], false, null, true); } continue; }
    if (FOLHAS[id]) { for (let f = 0; f < 6; f++) { const [dx, dy, dz] = DIR6[f]; if (op(x + dx, y + dy, z + dz)) continue; face(x, y, z, f, [0, 0, 0, 16, 16, 16, T1(FOLHAS[id])], false, new THREE.Color().setScalar(.82 + .3 * hash(x + y * 7, z, 3))); } continue; }
    if (id === 'wheat') { cruz(x, y - .06, z, 'trigo'); cruz(x + .2, y - .06, z + .1, 'trigo'); continue; }
    if (id === 'short_grass') { cruz(x, y, z, 'capim'); continue; } if (id === 'alga') { cruz(x, y, z, 'alga'); continue; } if (PROC[id] && /poppy|cornflower|daisy/.test(id)) { cruz(x, y, z, id); continue; }
    if (id === 'rede_varal') { placaD(x, y, z, 2, 'rede', 0, 0, 1, 1, .5); continue; }
    if (id === 'escudo_parede') { placaD(x, y, z, st.d, 'escudo', -.35, -.35, 1.35, 1.35, .12); continue; }
    if (id === 'estandarte') { placaD(x, y, z, st.d, 'lambda', -.5, -1.2, 1.5, 1, .1); placaD(x, y - 2, z, st.d, 'pano_v', -.5, -.6, 1.5, .8, .1); continue; } if (id === 'placa') continue;
    if (id === 'rosto_atena') { placaD(x, y, z, st.d, 'rosto', -.45, .1, 1.45, 1.6, 1.02); continue; }
    if (id === 'toldo') {   // pano inclinado (sobe para o lado d)
      const o = st.m === 0 ? 0 : .5, d = st.d, alto = (a, c) => (st.m === 'f') ? .02 : o + .5 * (d === 3 ? 1 - c : d === 2 ? c : d === 0 ? a : 1 - a), q = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, c]) => [x + a, y + alto(a, c), z + c]);
      M.quad(st.cor, q, [0, 1, 0], [[0, 1], [0, 0], [1, 0], [1, 1]], Array(4).fill([1, 1, 1])); M.quad(st.cor, [q[3], q[2], q[1], q[0]].map(([a, h, c]) => [a, h - .03, c]), [0, -1, 0], [[0, 1], [0, 0], [1, 0], [1, 1]], Array(4).fill([.6, .6, .6]));
      if (st.m === undefined) { const e = d === 3 ? [[0, 1], [1, 1]] : d === 2 ? [[1, 0], [0, 0]] : d === 0 ? [[0, 0], [0, 1]] : [[1, 1], [1, 0]], n = [[-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]][d]; const f = (e0, h) => [x + e0[0], y + .5 + h, z + e0[1]]; for (const s of [1, -1]) { const p = [f(e[0], 0), f(e[0], -.3), f(e[1], -.3), f(e[1], 0)]; M.quad(st.cor, s > 0 ? p : p.reverse(), n.map((v) => v * s), [[0, 1], [0, .7], [1, .7], [1, 1]], Array(4).fill(s > 0 ? [1, 1, 1] : [.6, .6, .6])); } }
      continue;
    }
    if (id === 'fumaca') { for (let i = 0; i < 7; i++) { const s = .4 + i * .13, m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshLambertMaterial({ color: 0xe8e8e8, transparent: true, opacity: .55 - i * .06, depthWrite: false })); m.position.set(x + .5 + Math.sin(i * 1.4) * .3 + i * .16, y + .3 + i * .75, z + .5 + Math.cos(i) * .2); m.rotation.set(i, i * 2, 0); sc.add(m); } continue; }
    const fs = formas(id, st, (dx, dy, dz) => pega(x + dx, y + dy, z + dz)); if (!fs) { console.error('sem forma', id); continue; }
    for (const q of fs) for (let f = 0; f < 6; f++) { const [dx, dy, dz] = DIR6[f], borda = [q[3] >= 16, q[0] <= 0, q[4] >= 16, q[1] <= 0, q[5] >= 16, q[2] <= 0][f]; if (borda && op(x + dx, y + dy, z + dz)) continue; face(x, y, z, f, q, borda, null); }
    if (id === 'campfire') for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.42 - i * .06, .3, .42 - i * .06), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(.12 - i * .022, 1, .62 - i * .04), transparent: true, opacity: .92 - i * .12 })); m.position.set(x + .5 + Math.sin(i * 2) * .06, y + .45 + i * .2, z + .5 + Math.cos(i * 2) * .06); m.rotation.y = i * .7; sc.add(m); }
  }
  M.fecha(sc);
}
/** nuvens quadradas e sol */
function ceuELuz(cx, cz, raio, o = {}) {
  scene.add(new THREE.HemisphereLight(TEMPESTADE ? 0xb6c4d0 : 0xd6e9ff, 0x9a8a6c, TEMPESTADE ? .62 : .62));
  const sol = new THREE.DirectionalLight(TEMPESTADE ? 0xd5dde6 : TARDE ? 0xffd9a0 : 0xfff2da, TEMPESTADE ? .4 : .82), q = o.sol || [.55, .95, .62];
  sol.position.set(cx + q[0] * 160, q[1] * 160, cz + q[2] * 160); sol.target.position.set(cx, 0, cz); sol.castShadow = true; sol.shadow.mapSize.set(8192, 8192); Object.assign(sol.shadow.camera, { left: -raio, right: raio, top: raio, bottom: -raio, near: 1, far: 420 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = .04; scene.add(sol, sol.target);
  if (o.nuvens !== 0) { const m = new THREE.MeshBasicMaterial({ color: TEMPESTADE ? 0x8d99a4 : 0xffffff, transparent: true, opacity: .8, fog: false }); for (let i = 0; i < 90; i++) { const a = hash(i, 1, 3) * 6.283, r = 60 + hash(i, 2, 3) * 260; const b = new THREE.Mesh(new THREE.BoxGeometry(14 + hash(i, 3, 3) * 26, 3, 9 + hash(i, 4, 3) * 16), m); b.position.set(cx + Math.cos(a) * r, 74 + hash(i, 5, 3) * 8, cz + Math.sin(a) * r); scene.add(b); } }
}
function carregar(fim) {
  const L = [...Object.entries(window.TEX || {}).map(([k, v]) => [IM, k, v]), ...Object.entries(window.DATA || {}).map(([k, v]) => [IMGS, k, v.tex])]; let f = L.length;
  for (const [alvo, k, src] of L) { const im = new Image(); im.onload = () => { if (--f === 0) fim(); }; im.src = src; alvo[k] = im; }
}
