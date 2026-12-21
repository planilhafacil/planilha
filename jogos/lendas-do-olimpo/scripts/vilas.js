// Lendas do Olimpo — vilas gregas espalhadas pelo mundo.
// - Vila de Plebeus, Cidade de Esparta e Atenas nascem em campos, florestas e savanas; a Vila do Litoral nasce na praia.
// - A vila é construída aos pouquinhos quando alguém se aproxima: primeiro o chão (sem degrau feio nas bordas), depois os blocos
//   (já juntos em caixas por gen/vilas/converte.mjs) e, no fim, os moradores e os baús escondidos.
// - Moradores trocam por dracmas, os espartanos treinam de dia e defendem a vila, e quem morre volta no dia seguinte.
// - Mapa do Tesouro: na mão, mostra a direção; perto do lugar aparece um X no chão com um baú enterrado embaixo.
import { world, system, BlockPermutation, BlockVolume, ItemStack } from '@minecraft/server';
import { PERMS, VILAS } from './vilas_dados.js';
import { sitio as sitioCovil, REGRAS as COVIL } from './covis_jogo.js';
import { titulo } from './tela.js';

export const REGRAS_VILA = {
  regiao: 480,       // cada região do mundo pode ter uma vila de terra (e uma do litoral, se tiver praia boa)
  chance: 0.68,      // chance de a região ter vila de terra
  chanceMar: 0.7,    // chance de a região ter vila do litoral
  borda: 80,         // longe da beira da região (duas vilas nunca se encostam)
  construir: 150,    // começa a construir quando alguém chega a essa distância
  margem: 12,        // o chão da vila se mistura com o terreno em volta
  tentativas: 4,     // se o lugar for ruim, tenta outros pontos da mesma região
  longeSpawn: 130, longeMonte: 210, longeColiseu: 130, longeAltar: 100, longeTemplo: 110, longeCovil: 112,
};
const OVER = 'minecraft:overworld';
export const TAG_MORADOR = 'olimpo_vila';
const TAG_INIMIGO = 'olimpo_inimigo';
const PROP = 'olimpo:morador';
export const INFO = {
  plebeus: { nome: 'Vila de Plebeus', cor: '§e', raio: 40 },
  esparta: { nome: 'Cidade de Esparta', cor: '§c', raio: 54 },
  litoral: { nome: 'Vila do Litoral', cor: '§b', raio: 66 },
  atenas: { nome: 'Atenas', cor: '§6', raio: 70 },
};

const safe = (f) => { try { return f(); } catch (e) { return undefined; } };
const valid = (e) => !!e && safe(() => e.isValid) === true;
const esperar = (t) => new Promise((r) => system.runTimeout(() => r(undefined), t));
function trabalho(gerador) {
  return new Promise((res, rej) => { system.runJob((function* () { try { yield* gerador; res(undefined); } catch (e) { rej(e); } })()); });
}
function hash(x, z, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function lerJSON(k) { const s = safe(() => world.getDynamicProperty(k)); return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined; }
function dia() { return safe(() => world.getDay()) ?? Math.floor((safe(() => world.getAbsoluteTime()) ?? 0) / 24000); }
const deDia = () => { const h = safe(() => world.getTimeOfDay()) ?? 0; return h < 12500 || h > 23500; };
const sorteia = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// ------------------------------------------------------------------ onde ficam
let SAL;
function sal() {
  if (SAL !== undefined) return SAL;
  let s = safe(() => world.getDynamicProperty('olimpo:vila_sal'));
  if (typeof s !== 'number') { s = Math.floor(Math.random() * 1e9); safe(() => world.setDynamicProperty('olimpo:vila_sal', s)); }
  SAL = s; return s;
}
/** Lugar da vila de terra de uma região (tentativa k), ou undefined se a região não tem. O centro cai na quina de um chunk. */
export function sitioVila(rx, rz, k = 0) {
  const s = sal(), R = REGRAS_VILA.regiao, B = REGRAS_VILA.borda;
  if (hash(rx, rz, s) >= REGRAS_VILA.chance) return undefined;
  const p = (r, q) => Math.round((r * R + B + hash(rx, rz, s + q + k * 10) * (R - 2 * B)) / 16) * 16, h = hash(rx, rz, s + 3);
  return { id: rx + ',' + rz, x: p(rx, 1), z: p(rz, 2), t: h < 0.56 ? 'plebeus' : h < 0.83 ? 'esparta' : 'atenas' };
}
/** @type {Map<string, any>} */
const ESTADO = new Map();
const chave = (id) => 'olimpo:vila:' + id;
export function estadoVila(id) { if (!ESTADO.has(id)) ESTADO.set(id, lerJSON(chave(id)) ?? null); return ESTADO.get(id); }
function salvar(id, e) { ESTADO.set(id, e); safe(() => world.setDynamicProperty(chave(id), JSON.stringify(e))); }
const regiao = (v) => Math.floor(v / REGRAS_VILA.regiao);
/** Vilas já decididas (prontas ou em obra) em volta de um ponto: [[id, estado]] */
export function vilasPerto(x, z) {
  const L = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const pre of ['', 'm']) {
    const id = pre + (regiao(x) + a) + ',' + (regiao(z) + b), e = estadoVila(id);
    if (e && e.t && Number.isFinite(e.cx)) L.push([id, e]);
  }
  return L;
}

/** Tem vila (pronta, em obra ou marcada para nascer) a menos de `folga` blocos da borda? Os outros templos perguntam antes de nascer. */
export function temVila(x, z, folga = 40) {
  for (const [, e] of vilasPerto(x, z)) if (e.est !== 'nada' && Math.hypot(e.cx - x, e.cz - z) < INFO[e.t].raio + folga) return true;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const rx = regiao(x) + a, rz = regiao(z) + b, e = estadoVila(rx + ',' + rz); if (e && e.est !== 'tenta') continue;
    const s = sitioVila(rx, rz, e?.k ?? 0); if (s && Math.hypot(s.x - x, s.z - z) < INFO[s.t].raio + folga) return true;
  }
  return false;
}
/** A mesma pergunta, só para vilas que já existem (o Monte nasce onde o jogador escolhe e não pode cobrir uma vila). */
export function vilaPronta(x, z, folga = 40) { return vilasPerto(x, z).some(([, e]) => (e.est === 'pronta' || e.est === 'construindo') && Math.hypot(e.cx - x, e.cz - z) < INFO[e.t].raio + folga); }

// ------------------------------------------------------------------ girar a planta (g x 90 graus: frente para sul, oeste, norte, leste)
function celula(x, z, g) { for (let i = 0; i < g; i++) [x, z] = [-z - 1, x]; return [x, z]; }
function ponto(x, z, g) { for (let i = 0; i < g; i++) [x, z] = [-z, x]; return [x, z]; }
/** caixa da planta [x0, z0, x1, z1] no mundo */
function caixaNoMundo(e, c, folga = 0) {
  const [a, b] = celula(c[0] - folga, c[1] - folga, e.g), [d, f] = celula(c[2] + folga, c[3] + folga, e.g);
  return [e.cx + Math.min(a, d), e.cz + Math.min(b, f), e.cx + Math.max(a, d), e.cz + Math.max(b, f)];
}
export function dentroDaVila(e, l, folga = 0) {
  const [x0, z0, x1, z1] = caixaNoMundo(e, VILAS[e.t].caixa, folga);
  return l.x >= x0 && l.x < x1 + 1 && l.z >= z0 && l.z < z1 + 1 && l.y > e.y0 - 16 && l.y < e.y0 + 48;
}
/** ponto da planta (com fração) no mundo */
export function noMundo(e, x, y, z) { const [a, b] = ponto(x + 0.5, z + 0.5, e.g); return { x: e.cx + a, y: e.y0 + y, z: e.cz + b }; }
function blocoNoMundo(e, x, y, z) { const [a, b] = celula(x, z, e.g); return { x: e.cx + a, y: e.y0 + y, z: e.cz + b }; }

// ------------------------------------------------------------------ medir o chão
const PLANTAS = /(short_grass|tall_grass|fern|flower|rose|tulip|dandelion|poppy|orchid|allium|bluet|daisy|cornflower|lily|bush|snow_layer|sapling|mushroom|deadbush|dead_bush|seagrass|vine|carpet|leaf_litter|petals|wildflowers|leaves|_log|_wood|stem|hyphae|bamboo|cactus|sugar_cane|azalea|dripleaf|kelp|coral|mangrove_roots|pumpkin|melon|sweet_berry|cocoa|bee_nest|cobweb|web$|fire$)/;
const CONSTRUIDO = /(planks|glass|brick|wool|concrete|door|bed$|chest|barrel|furnace|crafting|torch|lantern|fence|slab|stairs|_wall$|rail|bookshelf|ladder|sign|banner|hay_block|farmland|dirt_path|grass_path|composter|bell|smoker|anvil|lectern|cartography|fletching|grindstone|loom|stonecutter|smithing|scaffolding|shulker|polished|smooth_|cut_|chiseled|quartz|glazed|bars|chain|campfire|cauldron|beacon|olimpo:|(white|orange|magenta|light_blue|yellow|lime|pink|gray|cyan|purple|blue|brown|green|red|black)_carpet)/;
const AGUA = /water/;
function medir(dim, x, z) {
  const topo = safe(() => dim.getTopmostBlock({ x, z }));
  if (!topo) return undefined;
  let b = topo, n = 0;
  while (b && n < 40 && (b.isAir || PLANTAS.test(b.typeId))) { b = safe(() => b.below()); n++; }
  if (!b) return undefined;
  return { y: b.y, raw: topo.y, id: b.typeId, topo: topo.typeId, agua: b.isLiquid };
}
/** primeiro bloco firme embaixo da água */
function fundo(dim, x, y, z) {
  for (let i = 0; i < 40; i++, y--) { const b = safe(() => dim.getBlock({ x, y, z })); if (!b) return y; if (!b.isLiquid && !b.isAir && !PLANTAS.test(b.typeId)) return y; }
  return y;
}

// ------------------------------------------------------------------ carregar um pedaço do mundo de cada vez
const NOME_AREA = 'olimpo_vila';
async function carregarArea(dim, x1, z1, x2, z2) {
  const t = safe(() => world.tickingAreaManager);
  if (t) {
    try {
      if (t.hasTickingArea(NOME_AREA)) t.removeTickingArea(NOME_AREA);
      const pronto = t.createTickingArea(NOME_AREA, { dimension: dim, from: { x: x1, y: 0, z: z1 }, to: { x: x2, y: 0, z: z2 } });
      if (await Promise.race([pronto.then(() => true, () => false), esperar(600).then(() => false)])) return true;
    } catch (e) { /* sem espaço: espera carregar normalmente */ }
  }
  for (let i = 0; i < 12; i++) {
    let tudo = true;
    for (let x = x1; x <= x2 && tudo; x += 16) for (let z = z1; z <= z2 && tudo; z += 16) if (!safe(() => dim.isChunkLoaded({ x, y: 64, z }))) tudo = false;
    if (tudo) return true;
    await esperar(20);
  }
  return false;
}
function soltarArea() { safe(() => { const t = world.tickingAreaManager; if (t.hasTickingArea(NOME_AREA)) t.removeTickingArea(NOME_AREA); }); }
function ladoDoPedaco() {
  const t = safe(() => world.tickingAreaManager), livre = t ? safe(() => t.maxChunkCount - t.chunkCount) ?? 0 : 0;
  return Math.max(1, Math.min(5, Math.floor(Math.sqrt(Math.max(1, livre))) - 1)) * 16;
}
/** mede o chão de 8 em 8 blocos numa área grande (carregando por pedaços) → Map "x,z" → medida */
async function amostrar(dim, x1, z1, x2, z2, passo = 8) {
  const M = new Map(), L = ladoDoPedaco();
  for (let a = Math.floor(x1 / L) * L; a <= x2; a += L) for (let b = Math.floor(z1 / L) * L; b <= z2; b += L) {
    const xa = Math.max(a, x1), za = Math.max(b, z1), xb = Math.min(a + L - 1, x2), zb = Math.min(b + L - 1, z2);
    if (await carregarArea(dim, xa, za, xb, zb)) {
      await trabalho((function* () {
        let n = 0;
        for (let x = Math.ceil(xa / passo) * passo; x <= xb; x += passo) for (let z = Math.ceil(za / passo) * passo; z <= zb; z += passo) { const c = medir(dim, x, z); if (c) M.set(x + ',' + z, c); if (++n % 24 === 0) yield; }
      })());
    }
    soltarArea();
  }
  return M;
}

// ------------------------------------------------------------------ escolher o lugar
/** Longe do começo do mundo, do Monte, do Altar, do Coliseu, dos templos, dos covis e das outras vilas? */
export function longeDeTudo(x, z, t, id) {
  const R = REGRAS_VILA, d = (o, cx = 'x', cz = 'z') => (o && Number.isFinite(o[cx]) ? Math.hypot(o[cx] - x, o[cz] - z) : 1e9);
  const extra = t === 'atenas' || t === 'litoral' ? 20 : 0;
  if (d(safe(() => world.getDefaultSpawnLocation())) < R.longeSpawn + extra) return false;
  if (d(lerJSON('olimpo:monte'), 'cx', 'cz') < R.longeMonte + extra) return false;
  if (d(lerJSON('olimpo:altar')) < R.longeAltar + extra || d(lerJSON('olimpo:coliseu')) < R.longeColiseu + extra || d(lerJSON('olimpo:templo_mar')) < R.longeTemplo + extra) return false;
  const c = COVIL.regiao, a0 = Math.floor(x / c), b0 = Math.floor(z / c);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const s = safe(() => sitioCovil(a0 + a, b0 + b));
    if (s && Math.hypot(s.x - x, s.z - z) < R.longeCovil + extra && lerJSON('olimpo:covil:' + s.id)?.est !== 'nada') return false;
  }
  for (const [q, e] of vilasPerto(x, z)) if (q !== id && e.est !== 'nada' && Math.hypot(e.cx - x, e.cz - z) < INFO[t].raio + INFO[e.t].raio + 24) return false;
  return true;
}
const BIOMA_BOM = /(plains|savanna|meadow|forest|birch|taiga|cherry|grove|garden)/, BIOMA_RUIM = /(ocean|river|beach|swamp|mangrove|desert|mesa|badlands|jungle|hills_|peaks|frozen|ice|cold|snow|mutated|extreme|mushroom|bamboo|roofed|dark|crags|slopes|windswept|stony)/;
export function biomaServe(id) { const n = String(id ?? 'plains').replace('minecraft:', ''); return BIOMA_BOM.test(n) && !BIOMA_RUIM.test(n); }

/** Olha o lugar de uma vila de terra. Devolve o estado novo, {est:'nada'} se não serve, ou undefined se não carregou. */
async function avaliar(dim, s, p) {
  if (!longeDeTudo(s.x, s.z, s.t, s.id)) return { est: 'nada', por: 'perto' };
  // a frente da vila fica virada para quem chega
  const dx = p.location.x - s.x, dz = p.location.z - s.z, g = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 3 : 1) : (dz > 0 ? 0 : 2);
  const e = { t: s.t, est: 'construindo', cx: s.x, cz: s.z, y0: 64, g, feitos: '' };
  const [x0, z0, x1, z1] = caixaNoMundo(e, VILAS[s.t].caixa, 4), M = await amostrar(dim, x0, z0, x1, z1);
  const espera = Math.floor((x1 - x0) / 8) * Math.floor((z1 - z0) / 8);
  if (M.size < espera * 0.9) return undefined;
  const ys = []; let agua = 0;
  for (const c of M.values()) { if (CONSTRUIDO.test(c.topo) || CONSTRUIDO.test(c.id)) return { est: 'nada', por: 'construcao' }; if (c.agua) agua++; else ys.push(c.y); }
  if (agua / M.size > 0.14) return { est: 'nada', por: 'agua' };
  ys.sort((a, b) => a - b);
  const q = (f) => ys[Math.min(ys.length - 1, Math.floor(ys.length * f))];
  if (q(0.92) - q(0.08) > 13 || ys[ys.length - 1] - ys[0] > 30) return { est: 'nada', por: 'morro' };
  if (await carregarArea(dim, s.x - 1, s.z - 1, s.x, s.z)) { const b = safe(() => dim.getBiome({ x: s.x, y: q(0.5), z: s.z })); soltarArea(); if (b && !biomaServe(b.id)) return { est: 'nada', por: 'bioma ' + b.id }; } else soltarArea();
  e.y0 = Math.max(63, Math.min(240, q(0.5)));
  return e;
}

/** Procura uma praia reta em volta do jogador para a Vila do Litoral (terra atrás, mar na frente). */
export async function procurarPraia(dim, p, id) {
  const px = Math.round(p.location.x / 16) * 16, pz = Math.round(p.location.z / 16) * 16, R = 160;
  const M = await amostrar(dim, px - R, pz - R, px + R, pz + R);
  /** @type {any} */ let melhor;
  await trabalho((function* () {
    let n = 0;
    for (let cx = px - 96; cx <= px + 96; cx += 16) for (let cz = pz - 96; cz <= pz + 96; cz += 16) {
      if (Math.hypot(cx - px, cz - pz) < 40) continue;
      const c = M.get(cx + ',' + cz); if (!c) continue;
      if (!longeDeTudo(cx, cz, 'litoral', id)) continue;
      for (let g = 0; g < 4; g++) {
        let terra = 0, mar = 0, ruim = false;
        for (let lx = -40; lx <= 40 && !ruim; lx += 16) {
          for (let lz = -28; lz <= -4; lz += 8) { const [a, b] = ponto(lx, lz, g), q = M.get((cx + a - (((cx + a) % 8) + 8) % 8) + ',' + (cz + b - (((cz + b) % 8) + 8) % 8)); if (!q) { ruim = true; break; } if (CONSTRUIDO.test(q.topo) || CONSTRUIDO.test(q.id)) { ruim = true; break; } if (!q.agua && q.y >= 61 && q.y <= 76) terra++; }
          for (let lz = 16; lz <= 56 && !ruim; lz += 8) { const [a, b] = ponto(lx, lz, g), q = M.get((cx + a) + ',' + (cz + b)); if (!q) { ruim = true; break; } if (CONSTRUIDO.test(q.topo)) { ruim = true; break; } if (q.agua && q.y >= 60 && q.y <= 63) mar++; }
        }
        if (ruim || terra < 17 || mar < 27) continue;                                  // 24 pontos de terra e 36 de mar
        const nota = terra / 24 + mar / 36 - Math.hypot(cx - px, cz - pz) / 600;
        if (!melhor || nota > melhor.nota) melhor = { cx, cz, g, nota };
      }
      if (++n % 4 === 0) yield;
    }
  })());
  if (!melhor) return undefined;
  return { t: 'litoral', est: 'construindo', cx: melhor.cx, cz: melhor.cz, y0: 63, g: melhor.g, feitos: '' };
}

// ------------------------------------------------------------------ construir
const PRAIA = (x) => Math.round(6 + 2.2 * Math.sin(x * 0.13) + 1.4 * Math.sin(x * 0.31 + 2));   // igual à planta (gen/vilas/plantas.js)
const GI = new Map();
/** bloco da tabela já girado; se um estado não existir nesta versão do jogo, tenta sem as ligações de cerca e depois sem nada */
export function permutacao(i, g) {
  const k = i * 4 + g;
  if (!GI.has(k)) {
    /** @type {any[]} */ const linha = PERMS[i]; const [id, ...s] = linha, st = s.length > 1 ? s[g] : s[0];
    let q = safe(() => BlockPermutation.resolve(id, st ?? undefined));
    if (!q && st) { const l = Object.fromEntries(Object.entries(st).filter(([n]) => !n.startsWith('minecraft:connection'))); q = safe(() => BlockPermutation.resolve(id, l)) ?? safe(() => BlockPermutation.resolve(id)); }
    if (!q && id === 'minecraft:iron_chain') q = safe(() => BlockPermutation.resolve('minecraft:chain'));
    GI.set(k, q);
  }
  return GI.get(k);
}
/** @returns {Generator<number[]>} */
function* caixasDe(txt) {
  for (let i = 0; i < txt.length; i += 8) { const n = (j) => txt.charCodeAt(i + j) - 35; yield [n(0) * 90 + n(1), n(2), n(3) - 12, n(4), n(5) + 1, n(6) + 1, n(7) + 1]; }
}
const TOPOS = /^minecraft:(grass_block|sand|red_sand|podzol|coarse_dirt|dirt|gravel|stone|snow|mycelium|moss_block|sandstone)$/;
const suave = (t) => t * t * (3 - 2 * t);

/** deixa o chão da vila plano e mistura a borda com o terreno; no litoral cava o mar só onde falta */
function* terreno(dim, e, tx, tz) {
  const V = VILAS[e.t], [x0, z0, x1, z1] = V.caixa, M = REGRAS_VILA.margem, y0 = e.y0, lit = e.t === 'litoral';
  const encher = (a, b, c, d, f, h, id) => { if (b <= f) safe(() => dim.fillBlocks(new BlockVolume({ x: a, y: Math.max(-60, b), z: c }, { x: d, y: Math.min(318, f), z: h }), id)); };
  const X = tx * 16, Z = tz * 16, dentro = X >= x0 && X + 15 <= x1 && Z >= z0 && Z + 15 <= z1 && (!lit || Z + 15 < 2);
  let n = 0;
  if (dentro) {
    let alto = y0; const furos = [];
    for (let i = 0; i < 256; i++) {
      const [a, b] = celula(X + (i & 15), Z + (i >> 4), e.g), x = e.cx + a, z = e.cz + b, c = medir(dim, x, z);
      if (c) { alto = Math.max(alto, c.raw); const pe = c.agua ? fundo(dim, x, c.y, z) : c.y; if (pe < y0 - 1) furos.push([x, pe, z]); }
      if (++n % 48 === 0) yield;
    }
    const [a, b] = celula(X, Z, e.g), [c, d] = celula(X + 15, Z + 15, e.g), xa = e.cx + Math.min(a, c), xb = e.cx + Math.max(a, c), za = e.cz + Math.min(b, d), zb = e.cz + Math.max(b, d);
    for (let y = y0 + 1; y <= alto; y += 100) { encher(xa, y, za, xb, Math.min(alto, y + 99), zb, 'minecraft:air'); yield; }
    for (const [x, pe, z] of furos) { encher(x, pe + 1, z, x, y0 - 1, z, 'minecraft:dirt'); if (++n % 32 === 0) yield; }
    encher(xa, y0 - 2, za, xb, y0 - 1, zb, 'minecraft:dirt'); encher(xa, y0, za, xb, y0, zb, 'minecraft:grass_block');
    yield; return;
  }
  for (let i = 0; i < 256; i++) {
    if (i % 24 === 23) yield;
    const lx = X + (i & 15), lz = Z + (i >> 4), [a, b] = celula(lx, lz, e.g), x = e.cx + a, z = e.cz + b;
    if (lit && lz >= PRAIA(Math.max(-46, Math.min(46, lx)))) {
      if (Math.abs(lx) > 46 || lz > 60) continue;
      const c = medir(dim, x, z); if (!c || (c.agua && c.y === y0 - 1)) continue;                       // já é mar
      const f = y0 - 1 - Math.min(5, Math.floor((lz - PRAIA(lx)) / 2.2));
      encher(x, y0, z, x, c.raw, z, 'minecraft:air'); encher(x, f - 2, z, x, f - 2, z, 'minecraft:sandstone'); encher(x, f - 1, z, x, f - 1, z, 'minecraft:sand'); encher(x, f, z, x, y0 - 1, z, 'minecraft:water');
      continue;
    }
    const d = Math.hypot(Math.max(0, x0 - lx, lx - x1), Math.max(0, z0 - lz, lz - z1));
    if (d > M) continue;
    const c = medir(dim, x, z); if (!c) continue;
    if (c.agua && d > 3) continue;                                                                        // lago ou rio na borda fica
    const nat = c.y, alvo = d === 0 ? y0 : Math.round(y0 + (nat - y0) * suave(d / (M + 1)));
    if (alvo === nat && !c.agua && d > 0) { if (d <= 2 && c.raw > nat) encher(x, nat + 1, z, x, c.raw, z, 'minecraft:air'); continue; }
    const topo = d > 0 && TOPOS.test(c.id) && c.id !== 'minecraft:dirt' ? c.id : 'minecraft:grass_block', pe = c.agua ? fundo(dim, x, nat, z) : nat;
    encher(x, alvo + 1, z, x, Math.max(c.raw, alvo), z, 'minecraft:air');
    encher(x, Math.min(pe + 1, alvo - 2), z, x, alvo - 1, z, topo === 'minecraft:grass_block' ? 'minecraft:dirt' : topo === 'minecraft:sand' ? 'minecraft:sandstone' : topo);
    encher(x, alvo, z, x, alvo, z, topo);
  }
}
/** coloca os blocos de um pedaço de 16x16 da planta */
function* blocos(dim, e, tx, tz) {
  const V = VILAS[e.t], T = V.pedacos[tx + ',' + tz]; if (!T) return;
  let n = 0;
  const poe = (/** @type {number[]} */ caixa) => {
    const [p, x, y, z, sx, sy, sz] = caixa;
    const q = permutacao(p, e.g); if (!q) return;
    const [a, b] = celula(tx * 16 + x, tz * 16 + z, e.g);
    if (sx * sy * sz === 1) { safe(() => dim.setBlockPermutation({ x: e.cx + a, y: e.y0 + y, z: e.cz + b }, q)); return; }
    const [c, d] = celula(tx * 16 + x + sx - 1, tz * 16 + z + sz - 1, e.g);
    safe(() => dim.fillBlocks(new BlockVolume({ x: e.cx + Math.min(a, c), y: e.y0 + y, z: e.cz + Math.min(b, d) }, { x: e.cx + Math.max(a, c), y: e.y0 + y + sy - 1, z: e.cz + Math.max(b, d) }), q));
  };
  for (const c of caixasDe(T.s ?? '')) { poe(c); if (++n % 24 === 0) yield; }
  // postes do cais e pedras do farol descem até o fundo do mar de verdade
  for (const [x, y, z, p] of V.estacas ?? []) {
    if (Math.floor(x / 16) !== tx || Math.floor(z / 16) !== tz) continue;
    const l = blocoNoMundo(e, x, y, z), pe = fundo(dim, l.x, l.y - 1, l.z), q = permutacao(p, e.g);
    if (q && pe + 1 < l.y) safe(() => dim.fillBlocks(new BlockVolume({ x: l.x, y: pe + 1, z: l.z }, { x: l.x, y: l.y - 1, z: l.z }), q));
    if (++n % 24 === 0) yield;
  }
  yield;
  const pares = [...caixasDe(T.p ?? '')];
  for (let i = 0; i < pares.length; i += 2) { poe(pares[i]); if (pares[i + 1]) poe(pares[i + 1]); if (i % 16 === 14) yield; }   // as duas metades da porta e da cama juntas
  for (const c of caixasDe(T.a ?? '')) { poe(c); if (++n % 24 === 0) yield; }
  for (const c of caixasDe(T.f ?? '')) { poe(c); if (++n % 24 === 0) yield; }
}
/** pedaços de 16x16 da planta (com a borda) */
export function pedacosDe(e) {
  const [x0, z0, x1, z1] = VILAS[e.t].caixa, M = REGRAS_VILA.margem, L = [], z2 = e.t === 'litoral' ? 60 : z1 + M;
  for (let tx = Math.floor((x0 - M) / 16); tx <= Math.floor((x1 + M) / 16); tx++) for (let tz = Math.floor((z0 - M) / 16); tz <= Math.floor(z2 / 16); tz++) L.push([tx, tz]);
  return L;
}
/** agrupa pontos do mundo em pedaços que cabem numa área carregada: Map chave → {caixa, itens} */
function agrupar(lista, onde) {
  const L = ladoDoPedaco(), G = new Map();
  for (const it of lista) { const [x, z] = onde(it), a = Math.floor(x / L), b = Math.floor(z / L), k = a + ',' + b; if (!G.has(k)) G.set(k, { c: [a * L, b * L, a * L + L - 1, b * L + L - 1], itens: [] }); G.get(k).itens.push(it); }
  return G;
}
function preso(b) { return b && !b.isAir && !b.isLiquid && !PLANTAS.test(b.typeId); }
function desentalar(dim, e) {
  for (const q of safe(() => dim.getPlayers()) ?? []) {
    const l = q.location; if (!dentroDaVila(e, l, REGRAS_VILA.margem)) continue;
    if (!preso(safe(() => dim.getBlock(l))) && !preso(safe(() => dim.getBlock({ x: l.x, y: l.y + 1, z: l.z })))) continue;
    const topo = safe(() => dim.getTopmostBlock({ x: l.x, z: l.z })); if (topo) safe(() => q.teleport({ x: l.x, y: topo.y + 1, z: l.z }));
  }
}
/** Constrói a vila (continua de onde parou se o jogo fechar). Devolve true quando terminou. */
export async function construir(dim, id, e) {
  const feitos = new Set(e.feitos ? e.feitos.split(' ') : []);
  for (let vez = 0; vez < 3; vez++) {
    const falta = pedacosDe(e).filter(([a, b]) => !feitos.has(a + ',' + b));
    if (!falta.length) break;
    if (vez) await esperar(200);
    const G = agrupar(falta, ([a, b]) => { const [x, z] = celula(a * 16, b * 16, e.g), [c, d] = celula(a * 16 + 15, b * 16 + 15, e.g); return [e.cx + Math.min(x, c), e.cz + Math.min(z, d)]; });
    for (const { c, itens } of G.values()) {
      if (!(await carregarArea(dim, c[0], c[1], c[2], c[3]))) { soltarArea(); continue; }
      for (const [a, b] of itens) { await trabalho(terreno(dim, e, a, b)); await trabalho(blocos(dim, e, a, b)); feitos.add(a + ',' + b); }
      soltarArea(); desentalar(dim, e);
      e.feitos = [...feitos].join(' '); salvar(id, e);
    }
  }
  if (pedacosDe(e).some(([a, b]) => !feitos.has(a + ',' + b))) return false;
  // moradores e baús
  const V = VILAS[e.t], coisas = [...V.gente.map((g, i) => ({ g, i, l: noMundo(e, g[1], g[2], g[3]) })), ...V.baus.map((b) => ({ b, l: blocoNoMundo(e, b[0], b[1], b[2]) }))];
  const prontos = new Set(e.povo ?? []);
  for (const { c, itens } of agrupar(coisas, (q) => [q.l.x, q.l.z]).values()) {
    const k = c[0] + ',' + c[1]; if (prontos.has(k)) continue;
    if (!(await carregarArea(dim, c[0], c[1], c[2], c[3]))) { soltarArea(); return false; }
    for (const q of itens) { if (q.b) encherBau(dim, q.l, e.t); else nascer(dim, id, e, q.i); }
    prontos.add(k); e.povo = [...prontos]; salvar(id, e);
    await esperar(5); soltarArea();
  }
  delete e.feitos; delete e.povo; e.est = 'pronta'; e.achados = []; salvar(id, e);
  return true;
}

// ------------------------------------------------------------------ baús escondidos
const PREMIO = {
  sempre: [['olimpo:dracma', 4, 9], ['minecraft:gold_ingot', 2, 5], ['minecraft:iron_ingot', 3, 7], ['minecraft:bread', 3, 6], ['olimpo:bronze', 3, 7]],
  talvez: [['minecraft:golden_apple', 1, 1, 0.5], ['minecraft:diamond', 1, 2, 0.3], ['minecraft:emerald', 1, 3, 0.5], ['minecraft:experience_bottle', 3, 8, 0.6], ['olimpo:mapa_tesouro', 1, 1, 0.3]],
  esparta: [['minecraft:iron_sword', 1, 1, 0.6], ['minecraft:arrow', 8, 20, 0.8]], litoral: [['minecraft:cod', 3, 8, 0.8], ['olimpo:mapa_tesouro', 1, 1, 0.5]],
  plebeus: [['minecraft:apple', 2, 5, 0.8]], atenas: [['olimpo:dracma', 4, 8, 1], ['olimpo:adamante', 1, 1, 0.4], ['minecraft:book', 1, 3, 0.7]],
};
const TESOURO = [['olimpo:dracma', 10, 16], ['minecraft:gold_ingot', 5, 10], ['minecraft:diamond', 1, 3], ['minecraft:emerald', 3, 6], ['minecraft:golden_apple', 1, 2], ['olimpo:bronze', 6, 12], ['minecraft:experience_bottle', 6, 12], ['olimpo:adamante', 1, 1, 0.5]];
function guardar(dim, l, itens) {
  let b = safe(() => dim.getBlock(l)); if (!b) return false;
  if (b.typeId !== 'minecraft:chest') { safe(() => dim.setBlockType(l, 'minecraft:chest')); b = safe(() => dim.getBlock(l)); }
  const c = safe(() => /** @type {any} */ (b.getComponent('minecraft:inventory')).container); if (!c) return false;
  safe(() => c.clearAll());
  const vagas = [...Array(safe(() => c.size) ?? 27).keys()].sort(() => Math.random() - 0.5); let i = 0;
  for (const [iid, a, z, chance = 1] of itens) { if (Math.random() >= chance) continue; const it = safe(() => new ItemStack(iid, sorteia(a, z))); if (it) safe(() => c.setItem(vagas[i++ % vagas.length], it)); }
  return true;
}
function encherBau(dim, l, t) { return guardar(dim, l, [...PREMIO.sempre, ...PREMIO.talvez, ...(PREMIO[t] ?? [])]); }

// ------------------------------------------------------------------ moradores
const SOLDADO = /^(espartano|espartana|capitao|hoplita_atenas)$/;
const TROCA = /^(mercador|mercadora|campones|camponesa|pescador|oleiro|filosofo|sacerdotisa|ferreiro|marinheiro)$/;
const PASSEIA = /^(campones|camponesa|filosofo|crianca)$/, TRABALHA = /^(ferreiro|construtor|pescador|mercador|mercadora|ator)$/;
/** quem fica no posto (barraca, muralha, treino) e quem passeia pela vila */
function ficaNoPosto(g) { return g[5] ? true : SOLDADO.test(g[0]) ? false : !PASSEIA.test(g[0]); }
function poseDe(g) { return g[5] === 'sentado' ? 3 : TRABALHA.test(g[0]) ? 1 : 0; }
function nascer(dim, id, e, i) {
  const g = VILAS[e.t].gente[i], l = noMundo(e, g[1], g[2], g[3]);
  const m = safe(() => dim.spawnEntity('olimpo:povo_' + g[0], l)); if (!m) return undefined;
  safe(() => m.setDynamicProperty(PROP, id + '#' + i)); safe(() => m.addTag(TAG_MORADOR));
  safe(() => m.triggerEvent(ficaNoPosto(g) ? 'olimpo:fica' : 'olimpo:passeia'));
  safe(() => m.setProperty('olimpo:cor', Math.abs(Math.round(i * 7 + e.cx / 16)) % 3)); safe(() => m.setProperty('olimpo:pose', poseDe(g)));
  safe(() => m.setRotation({ x: 0, y: angulo(g[4] + e.g * 90) }));
  return m;
}
const angulo = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const LONGE = new Map();   // morador fora do posto → quantas vezes seguidas
/** @type {Map<string, any[]>} moradores vistos por último em cada vila: [entidade, planta] */
const VISTOS = new Map();
function cuidarDaVila(dim, id, e, jogadores) {
  const V = VILAS[e.t], vistos = new Map(), L = [], centro = { x: e.cx, y: e.y0 + 8, z: e.cz };
  for (const m of safe(() => dim.getEntities({ tags: [TAG_MORADOR], location: centro, maxDistance: 130 })) ?? []) {
    const q = safe(() => m.getDynamicProperty(PROP)); if (typeof q !== 'string' || !q.startsWith(id + '#')) continue;
    const i = +q.slice(id.length + 1); if (vistos.has(i)) { safe(() => m.remove()); continue; }
    vistos.set(i, m); L.push([m, V.gente[i], i]);
  }
  VISTOS.set(id, L);
  let mudou = false; const falta = e.falta ?? {};
  V.gente.forEach((g, i) => {
    const posto = noMundo(e, g[1], g[2], g[3]), m = vistos.get(i);
    if (!m) {
      // só conta como perdido se alguém estiver perto o bastante para o lugar estar carregado
      if (!jogadores.some((p) => Math.hypot(p.location.x - posto.x, p.location.z - posto.z) < 40)) return;
      if (falta[i] === undefined) { falta[i] = dia(); mudou = true; } else if (dia() > falta[i]) { if (nascer(dim, id, e, i)) { delete falta[i]; mudou = true; } }
      return;
    }
    if (falta[i] !== undefined) { delete falta[i]; mudou = true; }
    const alvo = safe(() => m.target), l = m.location, d = Math.hypot(l.x - posto.x, l.z - posto.z, (l.y - posto.y) * 0.7), soldado = SOLDADO.test(g[0]);
    if (valid(alvo)) { LONGE.delete(m.id); return; }
    if (soldado) { const h = safe(() => /** @type {any} */ (m.getComponent('minecraft:health'))); if (h && h.currentValue < h.effectiveMax) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + 2))); }
    if (!ficaNoPosto(g)) return;
    if (d > 2.5) {
      const n = (LONGE.get(m.id) ?? 0) + 1; LONGE.set(m.id, n);
      if (n >= 4) { safe(() => m.teleport(posto, { rotation: { x: 0, y: angulo(g[4] + e.g * 90) } })); LONGE.delete(m.id); }   // não achou o caminho (muralha, cais): volta para o posto
      return;
    }
    LONGE.delete(m.id);
    if (!jogadores.some((p) => Math.hypot(p.location.x - l.x, p.location.z - l.z) < 5) || g[5] === 'estoca') safe(() => m.setRotation({ x: 0, y: angulo(g[4] + e.g * 90) }));
    if (g[5] === 'estoca' && deDia() && jogadores.some((p) => Math.hypot(p.location.x - l.x, p.location.z - l.z) < 24)) {   // a lança bate no boneco
      const a = ((g[4] + e.g * 90) * Math.PI) / 180, b = { x: l.x - Math.sin(a) * 1.9, y: l.y + 1.3, z: l.z + Math.cos(a) * 1.9 };
      safe(() => dim.spawnParticle('minecraft:critical_hit_emitter', b)); safe(() => dim.playSound('hit.wood', b, { volume: 0.5, pitch: 0.9 + Math.random() * 0.3 }));
    }
  });
  if (mudou) { e.falta = falta; salvar(id, e); }
}
/** espartanos: lança em posição de luta quando têm inimigo, treino de dia, guarda à noite */
function posesDosSoldados() {
  for (const [id, L] of VISTOS) {
    for (const [m, g] of L) {
      if (!SOLDADO.test(g[0]) || !valid(m)) continue;
      const alvo = safe(() => m.target), treina = /^(estoca|arco|aponta)$/.test(g[5] ?? '') && deDia() && !LONGE.has(m.id);
      const pose = valid(alvo) ? 2 : treina ? 1 : 0;
      if (safe(() => m.getProperty('olimpo:pose')) !== pose) safe(() => m.setProperty('olimpo:pose', pose));
    }
    if (!L.some(([m]) => valid(m))) VISTOS.delete(id);
  }
}

// explosão de monstro perto da vila machuca, mas não quebra as casas
world.beforeEvents.explosion.subscribe((ev) => {
  const m = ev.source; if (!m || safe(() => m.typeId) === 'minecraft:player' || safe(() => ev.dimension.id) !== OVER) return;
  const l = safe(() => m.location); if (!l || /tnt|crystal/.test(m.typeId)) return;
  if (vilasPerto(l.x, l.z).some(([, e]) => e.est === 'pronta' && dentroDaVila(e, l, 8))) safe(() => ev.setImpactedBlocks([]));
});

// quem machuca o jogador perto da vila vira alvo dos espartanos
const MARCADOS = new Map();
world.afterEvents.entityHurt.subscribe((ev) => {
  const p = ev.hurtEntity, m = ev.damageSource?.damagingEntity;
  if (!VISTOS.size || !valid(p) || !valid(m) || p.typeId !== 'minecraft:player' || m.typeId === 'minecraft:player' || m.typeId.startsWith('olimpo:povo_')) return;
  if (safe(() => p.dimension.id) !== OVER) return;
  if (!vilasPerto(p.location.x, p.location.z).some(([, e]) => e.est === 'pronta' && dentroDaVila(e, p.location, 24))) return;
  if (!MARCADOS.has(m.id)) safe(() => m.addTag(TAG_INIMIGO));
  MARCADOS.set(m.id, { m, fim: system.currentTick + 600 });
});

// ------------------------------------------------------------------ conversas (quem não faz trocas)
const FALAS = {
  crianca: ['Você viu o tamanho da estátua do rei em Esparta?', 'Minha mãe disse que tem um baú escondido por aqui…', 'Um dia eu vou ser um herói igual ao Hércules!', 'O poço é muito fundo. Eu juro que vi algo brilhar lá embaixo.'],
  construtor: ['Navio bom se faz com madeira boa e paciência.', 'Está vendo o casco na rampa? Um dia ele vai cruzar o mar inteiro.', 'O mar anda bravo. Só saio daqui num barco bem feito.'],
  ator: ['Silêncio! A tragédia vai começar.', 'Hoje eu sou o rei Édipo. Ontem eu era uma nuvem.', 'A máscara é para o pessoal lá de cima conseguir me ver.'],
  espartano: ['Com o escudo ou sobre ele.', 'Enquanto eu estiver aqui, nenhum monstro passa.', 'Treine todo dia. O inimigo não avisa quando vem.'],
  espartana: ['Em Esparta, todos lutam.', 'Acerto uma maçã a cinquenta passos.', 'Se aparecer uma harpia, deixe comigo.'],
  capitao: ['Homens! Lanças em posição!', 'Você luta bem. Já pensou em ficar em Esparta?', 'Fique perto de nós e nada vai te acontecer.'],
  hoplita_atenas: ['Bem-vindo a Atenas. Respeite o templo.', 'A deusa Atena protege esta cidade. E eu também.', 'O teatro fica a leste. Hoje tem peça.'],
};
const NOME = { crianca: 'Criança', construtor: 'Construtor', ator: 'Ator', espartano: 'Espartano', espartana: 'Espartana', capitao: 'Capitão', hoplita_atenas: 'Hoplita' };
const CALADO = new Map();
/** o estaleiro (barcos.js) se liga aqui: recebe (jogador, construtor, frase) e devolve true quando abriu o menu dele */
export const ganchosVila = { /** @type {any} */ construtor: undefined };
world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
  const p = ev.player, m = ev.target, t = String(safe(() => m.typeId)).replace('olimpo:povo_', '');
  if (!FALAS[t] || (CALADO.get(p.id) ?? 0) > system.currentTick) return;
  CALADO.set(p.id, system.currentTick + 15);
  if (t === 'construtor' && safe(() => ganchosVila.construtor?.(p, m, FALAS.construtor[Math.floor(Math.random() * FALAS.construtor.length)]))) return;
  const L = FALAS[t]; safe(() => p.sendMessage(`§6${NOME[t]}: §f${L[Math.floor(Math.random() * L.length)]}`));
  if (t === 'crianca') safe(() => m.dimension.playSound('mob.villager.yes', m.location, { volume: 0.7, pitch: 1.7 }));
});

// ------------------------------------------------------------------ Mapa do Tesouro
const MAPA = 'olimpo:mapa_tesouro', P_MAPA = 'olimpo:tesouro';
/** @type {Map<string, any>} */
const TES = new Map();
const kTes = (id) => 'olimpo:tesouro:' + id;
function lerTesouro(id) { if (!TES.has(id)) TES.set(id, lerJSON(kTes(id)) ?? null); return TES.get(id); }
function salvarTesouro(id, t) { TES.set(id, t); safe(() => world.setDynamicProperty(kTes(id), t ? JSON.stringify(t) : undefined)); }
const SETAS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
/** seta para o alvo, em relação a para onde o jogador olha */
export function seta(yaw, dx, dz) { const a = (Math.atan2(-dx, dz) * 180) / Math.PI; return SETAS[((Math.round(angulo(a - yaw) / 45) % 8) + 8) % 8]; }
let enterrando = false;
/** Perto do lugar: acha um chão bom, enterra o baú e pinta o X. */
function* enterrar(dim, id, t) {
  let lugar;
  for (let r = 0; r <= 48 && !lugar; r += 6) for (let i = 0; i < (r ? 8 : 1) && !lugar; i++) {
    const x = Math.floor(t.x + Math.cos((i * Math.PI) / 4) * r), z = Math.floor(t.z + Math.sin((i * Math.PI) / 4) * r);
    if (!safe(() => dim.isChunkLoaded({ x, y: 64, z }))) continue;
    const c = medir(dim, x, z); yield;
    if (!c || c.agua || CONSTRUIDO.test(c.topo) || CONSTRUIDO.test(c.id) || c.raw > c.y + 1) continue;                     // nada de água, casa ou árvore em cima
    if (vilasPerto(x, z).some(([, e]) => e.t && dentroDaVila(e, { x, y: e.y0, z }, 4))) continue;
    lugar = { x, y: c.y, z };
  }
  if (lugar) {
    Object.assign(t, lugar, { est: 'pronto' });
    safe(() => dim.setBlockType({ x: t.x, y: t.y + 1, z: t.z }, 'olimpo:marca_x'));
  } else {   // só tem mar em volta: o baú fica no fundo
    if (!safe(() => dim.isChunkLoaded({ x: t.x, y: 64, z: t.z }))) { enterrando = false; return; }
    const c = medir(dim, t.x, t.z); if (!c) { enterrando = false; return; }
    Object.assign(t, { y: c.agua ? fundo(dim, t.x, c.y, t.z) : c.y, est: 'pronto', mar: !!c.agua });
  }
  guardar(dim, bauDe(t), TESOURO); salvarTesouro(id, t); enterrando = false;
}
const bauDe = (t) => ({ x: t.x, y: t.mar ? t.y : t.y - 3, z: t.z });
function olharMapa(p) {
  const c = safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container), i = p.selectedSlotIndex, it = c && safe(() => c.getItem(i));
  if (!it || it.typeId !== MAPA) return;
  const barra = (s) => safe(() => p.onScreenDisplay.setActionBar(s));
  if (safe(() => p.dimension.id) !== OVER) { barra('§7O mapa mostra um lugar do mundo normal.'); return; }
  let id = safe(() => it.getDynamicProperty(P_MAPA));
  if (typeof id !== 'string') {
    id = Math.floor(Math.random() * 1e9).toString(36) + system.currentTick.toString(36);
    const a = Math.random() * Math.PI * 2, d = 180 + Math.random() * 200, t = { x: Math.floor(p.location.x + Math.cos(a) * d), z: Math.floor(p.location.z + Math.sin(a) * d), est: 'longe' };
    safe(() => it.setDynamicProperty(P_MAPA, id)); safe(() => it.setLore(['§7Segure na mão e siga a seta', '§7até o X. Depois é só cavar!'])); safe(() => c.setItem(i, it));
    salvarTesouro(id, t);
  }
  const t = lerTesouro(id);
  if (!t) { barra('§7Este tesouro já foi encontrado.'); return; }
  const dx = t.x + 0.5 - p.location.x, dz = t.z + 0.5 - p.location.z, d = Math.round(Math.hypot(dx, dz));
  if (t.est === 'longe') { if (d < 64 && !enterrando) { enterrando = true; system.runJob(enterrar(p.dimension, id, t)); } }
  else if (d < 40) safe(() => p.dimension.spawnParticle('minecraft:villager_happy', { x: t.x + Math.random(), y: t.y + 1.2 + Math.random() * 1.5, z: t.z + Math.random() }));
  const yaw = safe(() => p.getRotation().y) ?? 0;
  if (t.est === 'pronto' && d <= 2) barra(t.mar ? '§aO baú está bem aqui, no fundo do mar!' : '§aO X está bem aqui! §fCave embaixo dele.');
  else barra(`§6${seta(yaw, dx, dz)} §fTesouro a §e${d}§f blocos`);
}
function acharTesouro(p, l) {
  for (const id of tesourosConhecidos()) {
    const t = lerTesouro(id); if (!t || t.est !== 'pronto') continue;
    const b = bauDe(t); if (b.x !== l.x || b.y !== l.y || b.z !== l.z) continue;
    salvarTesouro(id, undefined); TES.set(id, null);
    if (!t.mar) { const x = { x: t.x, y: t.y + 1, z: t.z }; if (safe(() => p.dimension.getBlock(x)?.typeId) === 'olimpo:marca_x') safe(() => p.dimension.setBlockType(x, 'minecraft:air')); }
    for (const q of safe(() => world.getAllPlayers()) ?? []) {
      const c = safe(() => /** @type {any} */ (q.getComponent('minecraft:inventory')).container); if (!c) continue;
      for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it && it.typeId === MAPA && safe(() => it.getDynamicProperty(P_MAPA)) === id) safe(() => c.setItem(i, undefined)); }
    }
    titulo(p, '§6Tesouro encontrado!', { subtitle: '§fO mapa cumpriu a promessa.', stayDuration: 60 });
    safe(() => p.dimension.playSound('random.levelup', l, { volume: 1, pitch: 1.1 })); safe(() => p.dimension.spawnParticle('minecraft:totem_particle', { x: l.x + 0.5, y: l.y + 1.5, z: l.z + 0.5 }));
    return true;
  }
  return false;
}
/** Tesouros que a proa do Argo sente: mapas do tesouro abertos e vilas com baús ainda escondidos. */
export function tesourosPerto(x, z, raio) {
  const L = [];
  for (const id of tesourosConhecidos()) { const t = lerTesouro(id); if (t) L.push({ x: t.x + 0.5, z: t.z + 0.5, mapa: true }); }
  for (const [, e] of vilasPerto(x, z)) if (e.est === 'pronta' && VILAS[e.t].baus.length > (e.achados?.length ?? 0)) L.push({ x: e.cx, z: e.cz, mapa: false });
  return L.map((t) => ({ ...t, d: Math.hypot(t.x - x, t.z - z) })).filter((t) => t.d <= raio).sort((a, b) => a.d - b.d);
}
function tesourosConhecidos() { return safe(() => world.getDynamicPropertyIds())?.filter((k) => k.startsWith('olimpo:tesouro:')).map((k) => k.slice(15)) ?? [...TES.keys()]; }

// ------------------------------------------------------------------ baús achados e estátuas inteiras
function acharBau(p, l) {
  for (const [id, e] of vilasPerto(l.x, l.z)) {
    if (e.est !== 'pronta') continue;
    const B = VILAS[e.t].baus, i = B.findIndex((b) => { const q = blocoNoMundo(e, b[0], b[1], b[2]); return q.x === l.x && q.y === l.y && q.z === l.z; });
    if (i < 0) continue;
    e.achados ??= []; if (e.achados.includes(i)) return true;
    e.achados.push(i); salvar(id, e);
    const todos = e.achados.length === B.length;
    titulo(p, '§6Baú escondido!', { subtitle: `§f${B[i][3][0].toUpperCase() + B[i][3].slice(1)} §7(${e.achados.length} de ${B.length})`, stayDuration: 50 });
    safe(() => p.dimension.playSound('random.levelup', l, { volume: 0.8, pitch: 1.3 }));
    if (todos && B.length > 1) { safe(() => p.sendMessage(`§aVocê achou todos os baús escondidos: ${INFO[e.t].nome}! §f+6 dracmas`)); safe(() => p.dimension.spawnItem(new ItemStack('olimpo:dracma', 6), p.location)); }
    return true;
  }
  return false;
}
world.afterEvents.playerInteractWithBlock.subscribe((ev) => {
  const b = ev.block; if (!b || safe(() => b.typeId) !== 'minecraft:chest' || safe(() => b.dimension.id) !== OVER) return;
  const l = { x: b.x, y: b.y, z: b.z }; if (!acharBau(ev.player, l)) acharTesouro(ev.player, l);
});
world.afterEvents.playerBreakBlock.subscribe((ev) => {
  const q = ev.brokenBlockPermutation, tipo = safe(() => q.type.id), b = ev.block; if (!tipo || !b) return;
  const l = { x: b.x, y: b.y, z: b.z };
  if (tipo === 'minecraft:chest') { if (safe(() => b.dimension.id) === OVER && !acharBau(ev.player, l)) acharTesouro(ev.player, l); return; }
  const n = tipo === 'olimpo:estatua' ? 3 : tipo === 'olimpo:estatua_rei' ? 6 : 0; if (!n) return;   // quebrou um pedaço: a estátua inteira sai
  const parte = Number(safe(() => q.getState(/** @type {any} */ ('olimpo:parte'))) ?? 0);
  for (let i = 0; i < n; i++) { const o = { x: l.x, y: l.y - parte + i, z: l.z }; if (i !== parte && safe(() => b.dimension.getBlock(o)?.typeId) === tipo) safe(() => b.dimension.setBlockType(o, 'minecraft:air')); }
});
// colocar uma estátua da mão: o jogo põe só a base; o resto sobe sozinho
world.afterEvents.playerPlaceBlock.subscribe((ev) => {
  const b = ev.block, tipo = safe(() => b.typeId), n = tipo === 'olimpo:estatua' ? 3 : tipo === 'olimpo:estatua_rei' ? 6 : 0; if (!n) return;
  const q = safe(() => b.permutation); if (!q || Number(safe(() => q.getState(/** @type {any} */ ('olimpo:parte'))) ?? 0) !== 0) return;
  for (let i = 1; i < n; i++) { const o = { x: b.x, y: b.y + i, z: b.z }; if (!safe(() => b.dimension.getBlock(o)?.isAir)) break; safe(() => b.dimension.setBlockPermutation(o, q.withState(/** @type {any} */ ('olimpo:parte'), i))); }
});

// ------------------------------------------------------------------ o laço principal
let ocupado = false;
const TENTOU = new Map(), PRAIAS = new Map(), AVISADO = new Map();
async function criarVila(dim, id, s, p) {
  let e = estadoVila(id);
  if (!e || !e.t) {
    const novo = await avaliar(dim, s, p);
    if (!novo) { TENTOU.set(id, system.currentTick + 600); return; }
    if (novo.est === 'nada') { const k = (e?.k ?? 0) + 1; salvar(id, k >= REGRAS_VILA.tentativas ? { est: 'nada', por: novo.por } : { est: 'tenta', k }); return; }
    e = novo; salvar(id, e);
  }
  if (!(await construir(dim, id, e))) TENTOU.set(id, system.currentTick + 600);
}
async function criarLitoral(dim, id, p) {
  const e = await procurarPraia(dim, p, id); if (!e) return;
  salvar(id, e); if (!(await construir(dim, id, e))) TENTOU.set(id, system.currentTick + 600);
}
/** tem terra e mar em volta do jogador? */
function pertoDaPraia(dim, l) {
  let mar = 0, terra = 0;
  for (let i = 0; i < 8; i++) { const x = Math.floor(l.x + Math.cos((i * Math.PI) / 4) * 40), z = Math.floor(l.z + Math.sin((i * Math.PI) / 4) * 40); const b = safe(() => dim.getTopmostBlock({ x, z })); if (!b) continue; if (b.y === 62 && AGUA.test(b.typeId)) mar++; else terra++; }
  return mar >= 2 && terra >= 2;
}
function fazer(promessa) { ocupado = true; promessa.catch(() => {}).finally(() => { ocupado = false; }); }
export function passo() {
  const dim = safe(() => world.getDimension('overworld')); if (!dim) return;
  const jogadores = (safe(() => dim.getPlayers()) ?? []).filter(valid); if (!jogadores.length) return;
  const agora = system.currentTick, monte = lerJSON('olimpo:monte'), livre = !ocupado && monte?.estado !== 'construindo';
  const ativas = new Map();
  for (const p of jogadores) {
    const { x, z } = p.location;
    for (const [id, e] of vilasPerto(x, z)) {
      const d = Math.hypot(e.cx - x, e.cz - z);
      if (e.est === 'construindo') { if (!ocupado && livre && d < REGRAS_VILA.construir + 40 && (TENTOU.get(id) ?? 0) <= agora) fazer(criarVila(dim, id, undefined, p)); continue; }
      if (e.est !== 'pronta' || d > 130) continue;
      if (!ativas.has(id)) ativas.set(id, { e, js: [] }); ativas.get(id).js.push(p);
      const k = p.id + '|' + id;
      if (dentroDaVila(e, p.location) && (AVISADO.get(k) ?? -99999) + 6000 < agora) {
        const falta = VILAS[e.t].baus.length - (e.achados?.length ?? 0), I = INFO[e.t];
        titulo(p, `${I.cor}${I.nome}`, { subtitle: falta > 0 ? `§fDizem que há ${falta === 1 ? 'um baú escondido' : falta + ' baús escondidos'} por aqui…` : '§fBem-vindo de volta!', stayDuration: 60 });
      }
      if (dentroDaVila(e, p.location)) AVISADO.set(k, agora);
    }
    if (ocupado || !livre) continue;
    // vila de terra: algum lugar marcado por perto?
    for (let a = -1; a <= 1 && !ocupado; a++) for (let b = -1; b <= 1 && !ocupado; b++) {
      const rx = regiao(x) + a, rz = regiao(z) + b, id = rx + ',' + rz, e = estadoVila(id);
      if (e && e.est !== 'tenta') continue;
      const s = sitioVila(rx, rz, e?.k ?? 0); if (!s || Math.hypot(s.x - x, s.z - z) > REGRAS_VILA.construir || (TENTOU.get(id) ?? 0) > agora) continue;
      fazer(criarVila(dim, id, s, p));
    }
    // vila do litoral: procura praia uma vez em cada trecho por onde o jogador passa
    if (ocupado) continue;
    const rx = regiao(x), rz = regiao(z), idm = 'm' + rx + ',' + rz, trecho = Math.floor(x / 80) + ',' + Math.floor(z / 80);
    if (!estadoVila(idm) && !PRAIAS.has(trecho) && hash(rx, rz, sal() + 7) < REGRAS_VILA.chanceMar && p.location.y > 50 && pertoDaPraia(dim, p.location)) { PRAIAS.set(trecho, 1); fazer(criarLitoral(dim, idm, p)); }
  }
  for (const id of [...VISTOS.keys()]) if (!ativas.has(id)) VISTOS.delete(id);
  if (agora % 100 < 20) for (const [id, { e, js }] of ativas) cuidarDaVila(dim, id, e, js);
  for (const [k, q] of MARCADOS) if (q.fim <= agora || !valid(q.m)) { safe(() => q.m.removeTag(TAG_INIMIGO)); MARCADOS.delete(k); }
}
system.runInterval(() => safe(passo), 20);
system.runInterval(() => { safe(posesDosSoldados); for (const p of safe(() => world.getAllPlayers()) ?? []) if (valid(p)) safe(() => olharMapa(p)); }, 10);
