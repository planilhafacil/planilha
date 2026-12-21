// Transforma as plantas das vilas em blocos de verdade do Minecraft, já juntos em caixas grandes (o celular só preenche).
// Uso: node converte.mjs saida.js   (chamado por build_addon.py)
import fs from 'node:fs';
import { VILAS, PRAIA } from './plantas.js';

const DIR = ['east', 'west', 'south', 'north'], OPOSTO = { east: 'west', west: 'east', north: 'south', south: 'north' };
const GIRA = { south: 'west', west: 'north', north: 'east', east: 'south' }, GIRA_D = [2, 3, 1, 0];
const CARD = 'minecraft:cardinal_direction', LIGA = 'minecraft:connection_';
// porta: o jogo guarda a direção "girada" (porta encostada no sul = east)
const PORTA = { south: 'east', west: 'south', north: 'west', east: 'north' };
const CAMA = { south: 0, west: 1, north: 2, east: 3 };
const LAS = ['red_wool', 'blue_wool', 'yellow_wool', 'light_blue_wool', 'purple_wool', 'green_wool', 'white_wool'];

/** bloco da planta → [id do jogo, estados] */
function real(id, st = {}, viz) {
  const v = (n, e) => ['minecraft:' + n, e], o = (n, e) => ['olimpo:' + n, e];
  const frente = { [CARD]: DIR[st.d ?? 2] };
  if (/_(stairs)$/.test(id)) return v(id, { weirdo_direction: st.d, upside_down_bit: false });
  if (/_slab$/.test(id)) return v(id, { 'minecraft:vertical_half': st.cima ? 'top' : 'bottom' });
  if (id === 'smooth_stone_slab_cheio') return v('smooth_stone_double_slab');
  if (id === 'quartz_pillar' || /_log$/.test(id)) return v(id, { pillar_axis: st.eixo ?? 'y' });
  if (/_door$/.test(id)) return v(id, { [CARD]: PORTA[st.lado], upper_block_bit: !!st.cima, open_bit: false, door_hinge_bit: false });
  if (/_trapdoor$/.test(id)) return v(id, { direction: st.d, open_bit: !!st.aberto, upside_down_bit: true });
  if (id === 'bed') return v('bed', { direction: CAMA[st.lado], head_piece_bit: !st.pe, occupied_bit: false });
  if (id === 'chest') return v('chest', { [CARD]: st.lado });
  if (id === 'barrel') return v('barrel', { facing_direction: 1, open_bit: false });
  if (id === 'lantern') return v('lantern', { hanging: !!st.cima });
  if (id === 'chain') return v('iron_chain', { pillar_axis: 'y' });
  if (id === 'caldeirao') return v('cauldron', { cauldron_liquid: 'water', fill_level: 6 });
  if (id === 'alvo') return v('target');
  if (id === 'anvil') return v('anvil', { [CARD]: st.eixo === 'x' ? 'west' : 'south' });
  if (id === 'campfire') return v('campfire', { extinguished: false, [CARD]: 'south' });
  if (id === 'wheat') return v('wheat', { growth: 7 });
  if (id === 'farmland') return v('farmland', { moisturized_amount: 7 });
  if (/_leaves$/.test(id)) return v(id, { persistent_bit: true, update_bit: false });
  if (/_fence$/.test(id) || id === 'glass_pane') {
    const e = {}; for (const [n, dx, dz] of [['east', 1, 0], ['west', -1, 0], ['south', 0, 1], ['north', 0, -1]]) e[LIGA + n] = liga(id, viz(dx, 0, dz));
    if (id === 'glass_pane') { const z = st.eixo === 'z'; e[LIGA + 'east'] = e[LIGA + 'west'] = z; e[LIGA + 'north'] = e[LIGA + 'south'] = !z; }
    return v(id, e);
  }
  if (id === 'telha') return o('telha', { [CARD]: st.eixo === 'z' ? 'north' : 'east', 'olimpo:m': st.m });
  if (id === 'toldo') return o('toldo', { [CARD]: OPOSTO[DIR[st.d]], 'olimpo:cor': LAS.indexOf(st.cor), 'olimpo:plano': st.m === 'f' });
  if (id === 'estatua') return o('estatua', { ...frente, 'olimpo:ouro': st.corpo === 'gold_block', 'olimpo:parte': st.parte ?? 0 });
  if (id === 'estatua_rei') return o('estatua_rei', { ...frente, 'olimpo:parte': st.parte ?? 0 });
  if (id === 'decorated_pot') return o('vaso_grego');
  if (id === 'gold_ponta') return o('ponta_dourada', frente);
  if (/^(rosto_atena|escudo_parede|estandarte|boneco_treino|cabide_lancas|floreira|rede_varal|parreira|parreira_uva)$/.test(id)) return o(id, frente);
  if (/^(cesto_fruta|cesto_peixe|corda|painel_azul|parreira_teto)$/.test(id)) return o(id);
  return v(id);
}
const VAZADO = /^(air|water|wheat|short_grass|poppy|cornflower|oxeye_daisy|lantern|chain|campfire|glass_pane|decorated_pot|chest|bed|telha|toldo|estatua|gold_ponta|cesto|corda|floreira|escudo|estandarte|parreira|rede|boneco|cabide|alga|spruce_stairs|caldeirao)|_(leaves|slab|trapdoor|door|stairs|fence)$/;
function liga(id, b) { if (!b) return false; if (/_fence$/.test(b.id)) return /_fence$/.test(id); return !VAZADO.test(b.id); }

function girar(id, e) {
  if (!e) return e; const n = { ...e };
  for (const [k, v] of Object.entries(e)) {
    if (k === CARD) n[k] = GIRA[v];
    else if (k === 'weirdo_direction') n[k] = GIRA_D[v];
    else if (k === 'direction') n[k] = id === 'minecraft:bed' ? (v + 1) % 4 : GIRA_D[v];
    else if (k === 'pillar_axis') n[k] = v === 'x' ? 'z' : v === 'z' ? 'x' : v;
    else if (k.startsWith(LIGA)) n[LIGA + GIRA[k.slice(LIGA.length)]] = v;
  }
  return n;
}
// blocos que dependem do vizinho: vão por último, um de cada vez (portas e camas em pares, sem parar no meio)
const PAR = /_door$|^bed$/, FIM = /^(lantern|chain|wheat|short_grass|poppy|cornflower|oxeye_daisy|campfire)$|_trapdoor$/;
const PERMS = [], IP = new Map();
function perm(id, e) { const k = id + JSON.stringify(e ?? null); if (!IP.has(k)) { let q = e; const L = [id]; if (e) { for (let g = 0; g < 4; g++) { L.push(q); q = girar(id, q); } if (L.slice(2).every((s) => JSON.stringify(s) === JSON.stringify(L[1]))) L.length = 2; } IP.set(k, PERMS.length); PERMS.push(L); } return IP.get(k); }
const ch = (n) => { if (!(n >= 0 && n < 90)) throw Error('fora da faixa ' + n); return String.fromCharCode(35 + n); };
const cod = (p, x, y, z, sx, sy, sz) => ch(Math.floor(p / 90)) + ch(p % 90) + ch(x) + ch(y + 12) + ch(z) + ch(sx - 1) + ch(sy - 1) + ch(sz - 1);

/** junta blocos iguais em caixas dentro de um pedaço de 16x16 */
function caixas(m) {
  const usado = new Set(), L = [], K = [...m.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
  const livre = (x, y, z, p) => { const k = x + ',' + y + ',' + z; return m.get(k) === p && !usado.has(k); };
  for (const [x, y, z] of K) {
    const p = m.get(x + ',' + y + ',' + z); if (usado.has(x + ',' + y + ',' + z)) continue;
    let sx = 1, sz = 1, sy = 1;
    while (livre(x + sx, y, z, p)) sx++;
    const fila = (yy, zz) => { for (let a = 0; a < sx; a++) if (!livre(x + a, yy, zz, p)) return false; return true; };
    while (fila(y, z + sz)) sz++;
    const andar = (yy) => { for (let c = 0; c < sz; c++) if (!fila(yy, z + c)) return false; return true; };
    while (andar(y + sy)) sy++;
    for (let a = 0; a < sx; a++) for (let b = 0; b < sy; b++) for (let c = 0; c < sz; c++) usado.add((x + a) + ',' + (y + b) + ',' + (z + c));
    L.push([p, x, y, z, sx, sy, sz]);
  }
  return L;
}

const SAI = {}; let total = 0;
for (const [nome, f] of Object.entries(VILAS)) {
  const P = f(), T = new Map(), lit = nome === 'litoral';
  // estátuas altas: cada pedaço de 1 bloco é um bloco de verdade, um em cima do outro
  for (const [k, b] of [...P.b]) { const n = b.id === 'estatua' ? 3 : b.id === 'estatua_rei' ? 6 : 0; if (!n) continue; const [x, y, z] = k.split(',').map(Number); for (let i = 1; i < n; i++) { const kk = `${x},${y + i},${z}`; if (P.b.has(kk) && P.b.get(kk).id !== 'air') throw Error('estátua sem espaço ' + nome + ' ' + kk + ' ' + P.b.get(kk).id); P.b.set(kk, { id: b.id, st: { ...b.st, parte: i } }); } }
  const caixa = [1e9, 1e9, -1e9, -1e9], estacas = [], fundo = new Map();
  const pega = (x, y, z) => P.b.get(`${x},${y},${z}`);
  for (const [k, b] of P.b) {
    const [x, y, z] = k.split(',').map(Number), id = b.id;
    if (/^(fumaca|placa)$/.test(id)) continue;
    const mar = lit && z >= PRAIA(x);
    if (mar && (/^(water|alga|air)$/.test(id) || (y < 0 && /^(sand|gravel)$/.test(id)))) continue;   // o mar é o do mundo (o jogo cava só onde faltar)
    if (id === 'air' && y > 0) continue;                                                           // acima do chão já está limpo
    if (!mar) { caixa[0] = Math.min(caixa[0], x); caixa[1] = Math.min(caixa[1], z); caixa[2] = Math.max(caixa[2], x); caixa[3] = Math.max(caixa[3], z); }
    const [rid, est] = real(id, b.st, (dx, dy, dz) => pega(x + dx, y + dy, z + dz)), p = perm(rid, est);
    if (mar && y <= -5) { const q = fundo.get(x + ',' + z); if (!q || y < q[1]) fundo.set(x + ',' + z, [x, y, z, p]); }
    const tx = Math.floor(x / 16), tz = Math.floor(z / 16), kt = tx + ',' + tz;
    if (!T.has(kt)) T.set(kt, { s: new Map(), l: new Map(), par: [], f: [] });
    const t = T.get(kt), kl = `${x - tx * 16},${y},${z - tz * 16}`;
    if (PAR.test(id)) t.par.push([p, x - tx * 16, y, z - tz * 16, id, x, z, b.st]);
    else if (FIM.test(id)) t.f.push([p, x - tx * 16, y, z - tz * 16]);
    else if (id === 'water') t.l.set(kl, p); else t.s.set(kl, p);
  }
  for (const q of fundo.values()) estacas.push(q);
  const pedacos = {}; let nc = 0;
  for (const [k, t] of T) {
    // pares: metade de baixo e metade de cima (ou pé e cabeceira) seguidas
    const par = []; const falta = [...t.par];
    while (falta.length) {
      const a = falta.shift(); let i;
      if (a[4] === 'bed') i = falta.findIndex((b) => b[4] === 'bed' && b[2] === a[2] && !!b[7].pe !== !!a[7].pe && Math.abs(b[1] - a[1]) + Math.abs(b[3] - a[3]) === 1);
      else i = falta.findIndex((b) => b[4] === a[4] && b[1] === a[1] && b[3] === a[3] && Math.abs(b[2] - a[2]) === 1);
      if (i < 0) { if (a[4] === 'bed') { const oz = a[7].pe ? -1 : 1; throw Error('cama cortada no meio ' + nome + k + JSON.stringify(a)); } throw Error('porta sem par ' + nome + JSON.stringify(a)); }
      const b = falta.splice(i, 1)[0]; for (const q of a[4] === 'bed' ? (a[7].pe ? [a, b] : [b, a]) : (a[2] < b[2] ? [a, b] : [b, a])) par.push(cod(q[0], q[1], q[2], q[3], 1, 1, 1));
    }
    const S = caixas(t.s), L = caixas(t.l); t.f.sort((a, b) => (PERMS[a[0]][0] === 'minecraft:iron_chain' ? -1 : 0) - (PERMS[b[0]][0] === 'minecraft:iron_chain' ? -1 : 0) || b[2] - a[2]); nc += S.length + L.length + par.length + t.f.length;
    const o = {}; if (S.length) o.s = S.map((c) => cod(...c)).join(''); if (L.length) o.a = L.map((c) => cod(...c)).join(''); if (par.length) o.p = par.join(''); if (t.f.length) o.f = t.f.map((c) => cod(...c, 1, 1, 1)).join('');
    pedacos[k] = o;
  }
  SAI[nome] = { caixa, gente: P.gente.map((g) => [g.tipo === 'hilota' ? 'campones' : g.tipo, g.x, g.y, g.z, Math.round(g.vira), ...(g.pose ? [g.pose] : [])]), baus: P.baus.map((b) => [b.x, b.y, b.z, b.onde]), ...(estacas.length ? { estacas } : {}), pedacos };
  total += nc; console.log(nome, 'chão', caixa.join(' '), '| pedaços', T.size, '| chamadas', nc, '| estacas', estacas.length);
}
export { real, girar, SAI, PERMS, VILAS as PLANTAS, PRAIA };
if (process.argv[1]?.endsWith('converte.mjs')) {
  const saida = process.argv[2] ?? 'vilas_dados.js';
  fs.writeFileSync(saida, '// Gerado por gen/vilas/converte.mjs a partir das plantas (gen/vilas/plantas.js). Não editar à mão.\n'
    + '// PERMS: [bloco, estados sem girar, girado 90, 180, 270]. Pedaços de 16x16: s = sólidos, p = pares (portas e camas), f = por último, a = água.\n'
    + '// Cada caixa tem 8 letras: bloco (2), x, y + 12, z, largura - 1, altura - 1, fundo - 1 (letra = 35 + número).\n'
    + 'export const PERMS = ' + JSON.stringify(PERMS) + ';\nexport const VILAS = ' + JSON.stringify(SAI) + ';\n');
  console.log('blocos diferentes', PERMS.length, '| total de chamadas', total, '|', Math.round(fs.statSync(saida).size / 1024), 'KB');
}
