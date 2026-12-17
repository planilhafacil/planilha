// Lendas do Olimpo — covis dos chefões espalhados pelo mundo.
// - O mundo é dividido em regiões; algumas têm um covil (sempre no mesmo lugar para o mesmo mundo).
// - Quando alguém chega perto, o covil é construído conforme o lugar:
//   campos e florestas = Labirinto do Minotauro | deserto e savana = Jardim da Medusa
//   pântano = Pântano da Hidra | montanhas = Forja do Ciclope.
// - Quem entra acorda o chefão e os guardas. Armadilhas: chão que cai na lava, flechas escondidas e areia movediça.
// - O baú tem tesouro. Vencido o chefão, ele volta depois de 3 dias e o baú enche de novo.
// A planta (onde vai cada bloco) fica em covis.js.
import { world, system, BlockPermutation, BlockVolume, ItemStack } from '@minecraft/server';
import { COVIS, planejarCovil, areaDoCovil } from './covis.js';
import { titulo } from './tela.js';

export const REGRAS = {
  regiao: 320,      // cada região do mundo pode ter um covil
  chance: 0.45,     // chance de uma região ter covil
  borda: 64,        // o covil fica longe da beira da região (covis nunca ficam colados)
  construir: 96,    // constrói quando alguém chega a essa distância
  dias: 3,          // o chefão volta depois de tantos dias
  longeSpawn: 140,  // não nasce perto de onde o mundo começa
  longeMonte: 170,  // nem perto do Monte do Olimpo
};
const OVER = 'minecraft:overworld';
const TAG_GUARDA = 'olimpo_guarda_covil';
const PROP = 'olimpo:covil';

const safe = (f) => { try { return f(); } catch (e) { return undefined; } };
const valid = (e) => !!e && safe(() => e.isValid) === true;
const esperar = (t) => new Promise((r) => system.runTimeout(() => r(undefined), t));
function trabalho(gerador) {
  return new Promise((res, rej) => {
    system.runJob((function* () { try { yield* gerador; res(undefined); } catch (e) { rej(e); } })());
  });
}
function hash(x, z, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function lerJSON(k) {
  const s = safe(() => world.getDynamicProperty(k));
  return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined;
}
function dia() { return safe(() => world.getDay()) ?? Math.floor((safe(() => world.getAbsoluteTime()) ?? 0) / 24000); }

// ------------------------------------------------------------------ onde ficam os covis
let SAL;
function sal() {
  if (SAL !== undefined) return SAL;
  let s = safe(() => world.getDynamicProperty('olimpo:covil_sal'));
  if (typeof s !== 'number') { s = Math.floor(Math.random() * 1e9); safe(() => world.setDynamicProperty('olimpo:covil_sal', s)); }
  SAL = s;
  return s;
}
/** Lugar do covil de uma região (ou undefined se a região não tem). */
export function sitio(rx, rz) {
  const s = sal();
  if (hash(rx, rz, s) >= REGRAS.chance) return undefined;
  const R = REGRAS.regiao, B = REGRAS.borda;
  const x = rx * R + B + Math.floor(hash(rx, rz, s + 1) * (R - 2 * B));
  const z = rz * R + B + Math.floor(hash(rx, rz, s + 2) * (R - 2 * B));
  return { id: rx + ',' + rz, rx, rz, x, z };
}
/** Covis em volta de um ponto (raio em regiões). */
function sitiosPerto(x, z, raio = 1) {
  const R = REGRAS.regiao;
  const rx0 = Math.floor(x / R), rz0 = Math.floor(z / R);
  const lista = [];
  for (let a = -raio; a <= raio; a++) for (let b = -raio; b <= raio; b++) { const s = sitio(rx0 + a, rz0 + b); if (s) lista.push(s); }
  return lista;
}

// ------------------------------------------------------------------ o que se sabe de cada covil (salvo no mundo)
/** @type {Map<string, any>} */
const ESTADO = new Map();
const chave = (id) => 'olimpo:covil:' + id;
function estado(id) {
  if (!ESTADO.has(id)) ESTADO.set(id, lerJSON(chave(id)) ?? null);
  return ESTADO.get(id);
}
function salvar(id, e) {
  ESTADO.set(id, e);
  safe(() => world.setDynamicProperty(chave(id), JSON.stringify(e)));
}
/** O covil está esperando alguém (chefão vivo ou já voltou). */
function ativo(e) { return !!e && e.est === 'pronto' && (e.venc == null || dia() >= e.venc + REGRAS.dias); }

/** Planta guardada em memória (refeita com o chão plano: armadilhas, guardas e baú não dependem do chão). */
const PLANOS = new Map();
function planoDe(id, e) {
  let p = PLANOS.get(id);
  if (!p) {
    p = planejarCovil(e.t, { cx: e.cx, cz: e.cz, rot: e.rot, y0: e.y0 }, () => ({ y: e.y0, raw: e.y0, id: 'minecraft:stone' }));
    p.blocos = undefined; p.enchimentos = undefined; // só precisa do resto
    PLANOS.set(id, p);
  }
  return p;
}
function dentro(a, l, folga = 0) {
  return l.x >= a.min.x - folga && l.x < a.max.x + 1 + folga && l.z >= a.min.z - folga && l.z < a.max.z + 1 + folga;
}

// ------------------------------------------------------------------ escolher o tipo pelo lugar
export function tipoDoBioma(id) {
  const n = String(id || '').replace('minecraft:', '');
  if (/ocean|river|beach|mushroom|deep_dark|stony_shore|the_end|hell|nether/.test(n)) return undefined;
  if (/swamp/.test(n)) return 'hidra';
  if (/desert|savanna|mesa|badlands/.test(n)) return 'medusa';
  if (/extreme_hills|windswept|peaks|slopes|grove|stony|mountain/.test(n)) return 'ciclope';
  return 'minotauro';
}
const PLANTAS = /(short_grass|tall_grass|fern|flower|rose|tulip|dandelion|poppy|orchid|allium|bluet|daisy|cornflower|lily|bush|snow_layer|sapling|mushroom|deadbush|dead_bush|seagrass|vine|carpet|leaf_litter|petals|wildflowers|leaves|_log|_wood|stem|hyphae|bamboo|cactus|sugar_cane|azalea|dripleaf|kelp|coral|mangrove_roots|pumpkin|melon|sweet_berry|cocoa|bee_nest)/;
// blocos que só aparecem em coisa construída (casas, vilas, templos): ali o covil não nasce
const CONSTRUIDO = /(planks|glass|brick|wool|concrete|door|bed$|chest|barrel|furnace|crafting|torch|lantern|fence|slab|stairs|_wall$|rail|bookshelf|ladder|sign|banner|hay_block|farmland|dirt_path|grass_path|composter|bell|smoker|anvil|lectern|cartography|fletching|grindstone|loom|stonecutter|smithing|scaffolding|shulker|polished|smooth_|cut_|chiseled|quartz|glazed|bars|chain|campfire|cauldron|beacon|olimpo:|(white|orange|magenta|light_blue|yellow|lime|pink|gray|cyan|purple|blue|brown|green|red|black)_carpet)/;

function medirChao(dim, x, z) {
  const topo = safe(() => dim.getTopmostBlock({ x, z }));
  if (!topo) return undefined;
  let b = topo, n = 0;
  while (b && n < 40 && (b.isAir || PLANTAS.test(b.typeId))) { b = safe(() => b.below()); n++; }
  if (!b) return undefined;
  return { y: b.y, raw: topo.y, id: b.isLiquid ? 'minecraft:water' : b.typeId, topo: topo.typeId };
}

// ------------------------------------------------------------------ carregar a área (igual ao Monte)
async function carregarArea(dim, x1, z1, x2, z2, nome) {
  const t = safe(() => world.tickingAreaManager);
  if (t) {
    try {
      if (t.hasTickingArea(nome)) t.removeTickingArea(nome);
      const pronto = t.createTickingArea(nome, { dimension: dim, from: { x: x1, y: 0, z: z1 }, to: { x: x2, y: 0, z: z2 } });
      const ok = await Promise.race([pronto.then(() => true, () => false), esperar(600).then(() => false)]);
      if (ok) return true;
    } catch (e) { /* sem espaço: espera carregar normalmente */ }
  }
  for (let i = 0; i < 15; i++) {
    let tudo = true;
    for (let x = x1; x <= x2 + 15 && tudo; x += 16) for (let z = z1; z <= z2 + 15 && tudo; z += 16) {
      if (!safe(() => dim.isChunkLoaded({ x: Math.min(x, x2), y: 64, z: Math.min(z, z2) }))) tudo = false;
    }
    if (tudo) return true;
    await esperar(20);
  }
  return false;
}
function soltarArea(nome) {
  safe(() => { const t = world.tickingAreaManager; if (t.hasTickingArea(nome)) t.removeTickingArea(nome); });
}
function ladoDoPedaco() {
  const t = safe(() => world.tickingAreaManager);
  const livre = t ? safe(() => t.maxChunkCount - t.chunkCount) ?? 0 : 0;
  const n = Math.floor(Math.sqrt(Math.max(1, livre))) - 1;
  return Math.max(1, Math.min(5, n)) * 16;
}
const PERMS = new Map();
/** Bloco com os estados; se algum estado não existir nesta versão, usa o bloco sem estados. */
function permutacao(id, est) {
  const k = est ? id + JSON.stringify(est) : id;
  if (!PERMS.has(k)) PERMS.set(k, safe(() => BlockPermutation.resolve(id, est || undefined)) ?? (est ? safe(() => BlockPermutation.resolve(id)) : undefined));
  return PERMS.get(k);
}
const LIQUIDO = /^minecraft:(water|lava)$/;
const PRESO = (b) => b && !b.isAir && !b.isLiquid && !PLANTAS.test(b.typeId) && b.typeId !== 'olimpo:areia_movedica';
function desentalar(dim, a) {
  for (const q of safe(() => dim.getPlayers()) ?? []) {
    const l = q.location;
    if (!dentro(a, l, 2)) continue;
    const pe = safe(() => dim.getBlock(l));
    const cabeca = safe(() => dim.getBlock({ x: l.x, y: l.y + 1, z: l.z }));
    if (!PRESO(pe) && !PRESO(cabeca)) continue;
    const topo = safe(() => dim.getTopmostBlock({ x: l.x, z: l.z }));
    if (topo) safe(() => q.teleport({ x: l.x, y: topo.y + 1, z: l.z }));
  }
}

// o chão medido fica salvo; se o jogo fechar no meio, a construção continua igual
const ID_CHAO = ['minecraft:grass_block', 'minecraft:dirt', 'minecraft:sand', 'minecraft:snow', 'minecraft:water', 'minecraft:podzol', 'minecraft:red_sand', 'minecraft:gravel',
  'minecraft:stone', 'minecraft:coarse_dirt', 'minecraft:mycelium', 'minecraft:mud', 'minecraft:sandstone', 'minecraft:red_sandstone', 'minecraft:hardened_clay', 'minecraft:clay',
  'minecraft:andesite', 'minecraft:granite', 'minecraft:diorite', 'minecraft:tuff', 'minecraft:calcite', 'minecraft:moss_block', 'minecraft:packed_ice', 'minecraft:powder_snow'];
function colunas(t, cfg) {
  const a = areaDoCovil(t, cfg);
  const cols = [];
  for (let x = a.min[0]; x <= a.max[0]; x++) for (let z = a.min[1]; z <= a.max[1]; z++) cols.push([x, z]);
  return cols;
}
function salvarChao(id, e, cols, mapa) {
  let s = '';
  for (const [x, z] of cols) {
    const c = mapa.get(x + ',' + z);
    if (!c) { s += '~~~'; continue; }
    const dy = Math.max(0, Math.min(90, c.y - e.y0 + 45));
    const dr = Math.max(0, Math.min(90, c.raw - c.y));
    const i = ID_CHAO.indexOf(c.id);
    s += String.fromCharCode(35 + dy, 35 + dr, 48 + (i < 0 ? 8 : i));
  }
  const partes = Math.ceil(s.length / 12000);
  for (let i = 0; i < partes; i++) safe(() => world.setDynamicProperty(`olimpo:covil_chao:${id}:${i}`, s.slice(i * 12000, (i + 1) * 12000)));
  e.partes = partes;
  salvar(id, e);
}
function lerChao(id, e, cols) {
  if (!e.partes) return undefined;
  let s = '';
  for (let i = 0; i < e.partes; i++) {
    const p = safe(() => world.getDynamicProperty(`olimpo:covil_chao:${id}:${i}`));
    if (typeof p !== 'string') return undefined;
    s += p;
  }
  if (s.length !== cols.length * 3) return undefined;
  const mapa = new Map();
  cols.forEach(([x, z], n) => {
    if (s[n * 3] === '~') return;
    const y = s.charCodeAt(n * 3) - 35 - 45 + e.y0;
    const raw = y + s.charCodeAt(n * 3 + 1) - 35;
    mapa.set(x + ',' + z, { y, raw, id: ID_CHAO[s.charCodeAt(n * 3 + 2) - 48] ?? 'minecraft:stone' });
  });
  return mapa;
}
function apagarChao(id, e) {
  for (let i = 0; i < (e.partes || 0); i++) safe(() => world.setDynamicProperty(`olimpo:covil_chao:${id}:${i}`, undefined));
  delete e.partes;
}

// ------------------------------------------------------------------ avaliar o lugar e construir
let ocupado = false;
const TENTOU = new Map(); // covil -> tick em que pode tentar de novo (quando o lugar não carregou)

/** Olha o lugar: tipo pelo bioma, altura do chão e se é natural. Devolve o covil ou {est:'nada'}. */
async function avaliar(dim, s, p) {
  const spawn = safe(() => world.getDefaultSpawnLocation());
  if (spawn && Math.hypot(spawn.x - s.x, spawn.z - s.z) < REGRAS.longeSpawn) return { est: 'nada', por: 'spawn' };
  const monte = lerJSON('olimpo:monte');
  if (monte && Number.isFinite(monte.cx) && Math.hypot(monte.cx - s.x, monte.cz - s.z) < REGRAS.longeMonte) return { est: 'nada', por: 'monte' };
  const altar = lerJSON('olimpo:altar');
  if (altar && Number.isFinite(altar.x) && Math.hypot(altar.x - s.x, altar.z - s.z) < 70) return { est: 'nada', por: 'altar' };
  if (!(await carregarArea(dim, s.x - 32, s.z - 32, s.x + 32, s.z + 32, 'olimpo_covil'))) { soltarArea('olimpo_covil'); return undefined; }
  const alturas = [];
  let agua = 0, total = 0, feito = false;
  for (let dx = -30; dx <= 30; dx += 6) for (let dz = -30; dz <= 30; dz += 6) {
    const c = medirChao(dim, s.x + dx, s.z + dz);
    if (!c) continue;
    total++;
    if (CONSTRUIDO.test(c.topo) || CONSTRUIDO.test(c.id)) feito = true;
    if (c.id === 'minecraft:water') agua++;
    if (Math.abs(dx) <= 18 && Math.abs(dz) <= 18) alturas.push(c.y);
  }
  const bioma = safe(() => dim.getBiome({ x: s.x, y: alturas.length ? alturas[0] : 64, z: s.z }));
  soltarArea('olimpo_covil');
  if (total < 60 || alturas.length < 10) return undefined; // não carregou direito: tenta depois
  if (feito) return { est: 'nada', por: 'construcao' };
  const t = tipoDoBioma(bioma?.id ?? 'minecraft:plains');
  if (!t) return { est: 'nada', por: 'bioma' };
  alturas.sort((a, b) => a - b);
  const desnivel = alturas[alturas.length - 1] - alturas[0];
  if (agua / total > (t === 'hidra' ? 0.7 : 0.3)) return { est: 'nada', por: 'agua' };
  if (desnivel > (t === 'ciclope' ? 34 : 18)) return { est: 'nada', por: 'morro' };
  let y0 = alturas[Math.floor(alturas.length / 2)];
  if (t === 'hidra') y0 = Math.max(y0, 62);
  y0 = Math.max(-40, Math.min(250, y0));
  // a entrada fica virada para quem chegou
  const dx = p.location.x - s.x, dz = p.location.z - s.z;
  const rot = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz < 0 ? 0 : 2);
  return { t, est: 'construindo', cx: s.x, cz: s.z, y0, rot, venc: null };
}

/** Mede o chão, faz a planta e constrói: primeiro tudo que é sólido, depois água e lava. */
async function construir(dim, id, e) {
  const L = ladoDoPedaco();
  const cfg = { cx: e.cx, cz: e.cz, rot: e.rot, y0: e.y0 };
  const cols = colunas(e.t, cfg);
  const pedacoDe = (x, z) => Math.floor(x / L) + ',' + Math.floor(z / L);
  const caixaDo = (k) => { const [tx, tz] = k.split(',').map(Number); return [tx * L, tz * L, tx * L + L - 1, tz * L + L - 1]; };
  const grupos = new Map();
  for (const c of cols) { const k = pedacoDe(c[0], c[1]); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); }
  // 1. chão
  let chao = lerChao(id, e, cols);
  if (!chao) {
    const mapa = new Map();
    for (const [k, lista] of grupos) {
      const [x1, z1, x2, z2] = caixaDo(k);
      if (await carregarArea(dim, x1, z1, x2, z2, 'olimpo_covil')) {
        await trabalho((function* () {
          let n = 0;
          for (const [x, z] of lista) {
            const c = medirChao(dim, x, z);
            if (c) mapa.set(x + ',' + z, c);
            if (++n % 48 === 0) yield;
          }
        })());
      }
      soltarArea('olimpo_covil');
    }
    salvarChao(id, e, cols, mapa);
    chao = mapa;
  }
  // 2. planta
  const plano = planejarCovil(e.t, cfg, (x, z) => chao.get(x + ',' + z));
  // 3. trabalho por pedaço
  const obras = new Map();
  const obra = (x, z) => { const k = pedacoDe(x, z); if (!obras.has(k)) obras.set(k, { colunas: [], blocos: [], liq: [], liqCol: [] }); return obras.get(k); };
  // água e lava vão por último (para não vazar), mas sem cobrir os blocos da planta que ficam dentro delas
  /** @type {Map<string, number[]>} */
  const ocupados = new Map();
  for (const b of plano.blocos.values()) { const k = b[0] + ',' + b[2]; if (!ocupados.has(k)) ocupados.set(k, []); /** @type {number[]} */ (ocupados.get(k)).push(b[1]); }
  for (const c of plano.enchimentos) {
    const o = obra(c[0], c[3]);
    if (!LIQUIDO.test(c[4])) { o.colunas.push(c); continue; }
    const ys = (ocupados.get(c[0] + ',' + c[3]) ?? []).filter((y) => y >= c[1] && y <= c[2]).sort((a, b) => a - b);
    let ini = c[1];
    for (const y of ys) { if (y > ini) o.liqCol.push([c[0], ini, y - 1, c[3], c[4]]); ini = Math.max(ini, y + 1); }
    if (ini <= c[2]) o.liqCol.push([c[0], ini, c[2], c[3], c[4]]);
  }
  for (const b of plano.blocos.values()) { const o = obra(b[0], b[2]); (LIQUIDO.test(b[3]) ? o.liq : o.blocos).push(b); }
  const ordem = [...obras.keys()];
  for (const fase of ['solido', 'liquido']) {
    let pendentes = ordem;
    for (let tentativa = 0; tentativa < 3 && pendentes.length; tentativa++) {
      const falhou = [];
      for (const k of pendentes) {
        const [x1, z1, x2, z2] = caixaDo(k);
        const o = obras.get(k);
        const cols2 = fase === 'solido' ? o.colunas : o.liqCol;
        const blocos = fase === 'solido' ? o.blocos : o.liq;
        if (!cols2.length && !blocos.length) continue;
        if (!(await carregarArea(dim, x1, z1, x2, z2, 'olimpo_covil'))) { falhou.push(k); soltarArea('olimpo_covil'); continue; }
        await trabalho((function* () {
          let n = 0;
          for (const [x, y1, y2, z, bid] of cols2) {
            const a = Math.max(-63, y1), b = Math.min(318, y2);
            if (a <= b) safe(() => dim.fillBlocks(new BlockVolume({ x, y: a, z }, { x, y: b, z }), bid));
            if (++n % 24 === 0) yield;
          }
          for (const [x, y, z, bid, est] of blocos) {
            if (y < -63 || y > 318) continue;
            if (bid === 'minecraft:air') safe(() => dim.setBlockType({ x, y, z }, 'minecraft:air'));
            else { const pm = permutacao(bid, est); if (pm) safe(() => dim.setBlockPermutation({ x, y, z }, pm)); }
            if (++n % 48 === 0) yield;
          }
        })());
        soltarArea('olimpo_covil');
      }
      pendentes = falhou;
      if (pendentes.length) await esperar(200);
    }
  }
  desentalar(dim, plano.area);
  return plano;
}

async function criarCovil(dim, s, p) {
  let e = estado(s.id);
  if (!e) {
    e = await avaliar(dim, s, p);
    if (!e) { TENTOU.set(s.id, system.currentTick + 400); return; } // tenta de novo daqui a pouco
    salvar(s.id, e);
    if (e.est !== 'construindo') return;
  }
  const plano = await construir(dim, s.id, e);
  apagarChao(s.id, e);
  e.est = 'pronto';
  e.bau = plano.bau;
  e.entrada = plano.entrada;
  salvar(s.id, e);
  PLANOS.delete(s.id);
  encherBau(dim, e);
}

// ------------------------------------------------------------------ tesouro
const TESOURO = {
  comum: [['minecraft:gold_ingot', 3, 8], ['minecraft:iron_ingot', 4, 10], ['olimpo:bronze', 6, 12], ['minecraft:emerald', 2, 5],
    ['minecraft:golden_apple', 1, 2], ['minecraft:experience_bottle', 5, 10], ['minecraft:arrow', 8, 16]],
  minotauro: [['olimpo:oferenda_touro', 1, 1], ['minecraft:leather', 4, 8]],
  medusa: [['olimpo:pena_harpia', 2, 4], ['minecraft:spider_eye', 2, 4]],
  hidra: [['olimpo:oferenda_pantano', 1, 1], ['minecraft:slime_ball', 3, 6]],
  ciclope: [['olimpo:adamante', 1, 2], ['minecraft:iron_block', 1, 2], ['minecraft:coal_block', 2, 4]],
};
/** A armadura de Hades saiu dos baús (agora só vem dos Selos de Hades): no lugar, mais ouro e Adamante. */
export const TESOURO_EXTRA = [['minecraft:gold_ingot', 4, 8]];
export const CHANCE_ADAMANTE = 0.5;
export function encherBau(dim, e) {
  if (!e.bau) return false;
  const loc = e.bau;
  let b = safe(() => dim.getBlock(loc));
  if (!b) return false;
  if (b.typeId !== 'minecraft:chest') { safe(() => b.setType('minecraft:chest')); b = safe(() => dim.getBlock(loc)); }
  const c = safe(() => /** @type {any} */ (b.getComponent('minecraft:inventory')).container);
  if (!c) return false;
  safe(() => c.clearAll());
  const itens = [...TESOURO.comum, ...(TESOURO[e.t] || [])];
  if (Math.random() < 0.5) itens.push(['minecraft:diamond', 1, 2]);
  // mais ouro, e metade das vezes um Lingote de Adamante (era onde ficava a peça de Hades)
  itens.push(...TESOURO_EXTRA);
  if (Math.random() < CHANCE_ADAMANTE) itens.push(['olimpo:adamante', 1, 1]);
  const vagas = [...Array(safe(() => c.size) ?? 27).keys()].sort(() => Math.random() - 0.5);
  itens.forEach(([iid, a, z], i) => {
    const n = a + Math.floor(Math.random() * (z - a + 1));
    const it = safe(() => new ItemStack(iid, n));
    if (it) safe(() => c.setItem(vagas[i % vagas.length], it));
  });
  return true;
}

// ------------------------------------------------------------------ chefão e guardas
/** @type {Map<string, any>} */
const CHEFES = new Map(); // id do covil -> entidade
const NOMES = { minotauro: 'O Minotauro', medusa: 'A Medusa', hidra: 'A Hidra', ciclope: 'O Ciclope' };
function acharChefe(dim, id, plano) {
  const e = CHEFES.get(id);
  if (valid(e)) return e;
  for (const b of safe(() => dim.getEntities({ families: ['olimpo_chefe'], location: plano.centro, maxDistance: 96 })) ?? []) {
    if (safe(() => b.getDynamicProperty(PROP)) === id) { CHEFES.set(id, b); return b; }
  }
  return undefined;
}
function acordarChefe(dim, id, e, plano) {
  const spot = plano.chefe;
  for (let i = 0; i < 20; i++) safe(() => dim.spawnParticle('minecraft:villager_angry', { x: spot.x + Math.random() * 3 - 1.5, y: spot.y + Math.random() * 2, z: spot.z + Math.random() * 3 - 1.5 }));
  safe(() => dim.playSound('ambient.weather.thunder', spot, { volume: 1, pitch: 0.7 }));
  const b = safe(() => dim.spawnEntity(COVIS[e.t].chefe, spot));
  if (!b) return undefined;
  safe(() => b.setDynamicProperty(PROP, id));
  safe(() => b.addTag('olimpo_covil'));
  CHEFES.set(id, b);
  safe(() => dim.spawnParticle('minecraft:huge_explosion_emitter', spot));
  return b;
}
function chamarGuardas(dim, id, e, plano) {
  const tipo = COVIS[e.t].guarda;
  const ja = (safe(() => dim.getEntities({ type: tipo, tags: [TAG_GUARDA], location: plano.centro, maxDistance: 80 })) ?? []).length;
  let falta = Math.min(plano.guardas.length, 12) - ja;
  for (const g of plano.guardas) {
    if (falta <= 0) break;
    const m = safe(() => dim.spawnEntity(tipo, g));
    if (m) { safe(() => m.addTag(TAG_GUARDA)); falta--; }
  }
}

// ------------------------------------------------------------------ armadilhas
const ABERTO = new Map(); // armadilha de chão aberta -> tick para fechar
const ESPERA = new Map(); // armadilha de flecha -> próximo tick que pode atirar
function cair(dim, a, k) {
  safe(() => dim.playSound('dig.stone', { x: a.blocos[0][0], y: a.blocos[0][1], z: a.blocos[0][2] }, { volume: 1, pitch: 0.6 }));
  system.runTimeout(() => {
    for (const [x, y, z] of a.blocos) {
      safe(() => dim.spawnParticle('minecraft:large_explosion', { x: x + 0.5, y: y + 0.5, z: z + 0.5 }));
      safe(() => dim.setBlockType({ x, y, z }, 'minecraft:air'));
    }
    safe(() => dim.playSound('random.explode', { x: a.blocos[0][0], y: a.blocos[0][1], z: a.blocos[0][2] }, { volume: 0.4, pitch: 1.6 }));
  }, 6);
  ABERTO.set(k, system.currentTick + 200);
}
function fechar(dim, a, k) {
  const g = a.gatilho;
  const alguem = (safe(() => dim.getEntities({ location: { x: g.min.x, y: g.min.y - 3, z: g.min.z }, volume: { x: g.max.x - g.min.x + 1, y: 5, z: g.max.z - g.min.z + 1 } })) ?? [])
    .some((m) => !/item|xp_orb|arrow/.test(m.typeId));
  if (alguem) { ABERTO.set(k, system.currentTick + 40); return; }
  for (const [x, y, z, bid] of a.blocos) safe(() => dim.setBlockType({ x, y, z }, bid));
  ABERTO.delete(k);
}
function atirar(dim, a, p) {
  const alvo = { x: p.location.x, y: p.location.y + 1.2, z: p.location.z };
  for (const d of a.de) {
    const de = { x: d.x, y: d.y, z: d.z };
    let vx = alvo.x - de.x, vy = alvo.y - de.y, vz = alvo.z - de.z;
    const l = Math.hypot(vx, vy, vz) || 1;
    if (l > 9) { vx = d.dx; vy = 0; vz = d.dz; } else { vx /= l; vy /= l; vz /= l; }
    const f = safe(() => dim.spawnEntity('minecraft:arrow', de));
    if (!f) continue;
    const v = { x: vx * 1.7 + (Math.random() - 0.5) * 0.08, y: vy * 1.7 + 0.05, z: vz * 1.7 + (Math.random() - 0.5) * 0.08 };
    const pc = safe(() => /** @type {any} */ (f.getComponent('minecraft:projectile')));
    let ok = false;
    if (pc) { try { pc.shoot(v); ok = true; } catch (err) { ok = false; } }
    if (!ok) safe(() => f.applyImpulse(v));
    safe(() => dim.playSound('random.bow', de, { volume: 0.8, pitch: 1.2 }));
  }
}
function noGatilho(g, l) {
  const x = Math.floor(l.x), y = Math.floor(l.y + 0.01), z = Math.floor(l.z);
  return x >= g.min.x && x <= g.max.x && z >= g.min.z && z <= g.max.z && y >= g.min.y - 1 && y <= g.max.y;
}
function armadilhas(dim, id, plano, jogadores) {
  plano.armadilhas.forEach((a, i) => {
    const k = id + '#' + i;
    if (a.tipo === 'queda') {
      const fim = ABERTO.get(k);
      if (fim !== undefined) { if (system.currentTick >= fim) fechar(dim, a, k); return; }
      if (jogadores.some((p) => noGatilho(a.gatilho, p.location))) cair(dim, a, k);
    } else if (a.tipo === 'flechas') {
      if ((ESPERA.get(k) ?? 0) > system.currentTick) return;
      const p = jogadores.find((q) => noGatilho(a.gatilho, q.location));
      if (!p) return;
      ESPERA.set(k, system.currentTick + 50);
      atirar(dim, a, p);
    }
  });
}

// areia movediça: funciona em qualquer lugar (o bloco é nosso)
const AFUNDANDO = new Map();
function areiaMovedica(p) {
  const l = p.location;
  const b = safe(() => p.dimension.getBlock({ x: l.x, y: l.y + 0.1, z: l.z }));
  if (!b || b.typeId !== 'olimpo:areia_movedica') { AFUNDANDO.delete(p.id); return; }
  const n = (AFUNDANDO.get(p.id) ?? 0) + 1;
  AFUNDANDO.set(p.id, n);
  safe(() => p.addEffect('slowness', 20, { amplifier: 3, showParticles: false }));
  if (n % 4 === 0) safe(() => p.dimension.spawnParticle('minecraft:basic_smoke_particle', { x: l.x, y: l.y + 0.3, z: l.z }));
  if (n === 1 || n % 20 === 0) safe(() => p.onScreenDisplay.setActionBar('§6Areia movediça! §fPule para sair!'));
  if (n > 20 && n % 10 === 0) safe(() => p.applyDamage(1));
}

// ------------------------------------------------------------------ o laço principal
const AVISADO = new Map(); // jogador+covil -> tick do último aviso de chegada
function passo() {
  const dim = safe(() => world.getDimension('overworld'));
  if (!dim) return;
  const jogadores = (safe(() => dim.getPlayers()) ?? []).filter(valid);
  if (!jogadores.length) return;
  const monte = lerJSON('olimpo:monte');
  const monteOcupado = !!monte && monte.estado === 'construindo';
  const vistos = new Map();
  for (const p of jogadores) {
    for (const s of sitiosPerto(p.location.x, p.location.z)) {
      const d = Math.hypot(s.x - p.location.x, s.z - p.location.z);
      const e = estado(s.id);
      if ((!e || e.est === 'construindo') && d < REGRAS.construir && !ocupado && !monteOcupado && (TENTOU.get(s.id) ?? 0) <= system.currentTick) {
        ocupado = true;
        criarCovil(dim, s, p).catch(() => {}).finally(() => { ocupado = false; });
        continue;
      }
      if (!e || e.est !== 'pronto') continue;
      if (!vistos.has(s.id)) vistos.set(s.id, { s, e, jogadores: [] });
      vistos.get(s.id).jogadores.push(p);
    }
  }
  for (const [id, { e, jogadores: js }] of vistos) {
    const plano = planoDe(id, e);
    const perto = js.filter((p) => dentro(plano.area, p.location, -6));
    // chefão longe do covil e ninguém por perto: volta para casa
    const b = acharChefe(dim, id, plano);
    if (b && !perto.length) {
      const d = Math.hypot(b.location.x - plano.chefe.x, b.location.z - plano.chefe.z);
      if (d > 30) safe(() => b.teleport(plano.chefe));
    }
    if (!perto.length) continue;
    for (const p of perto) {
      const k = p.id + '|' + id;
      if ((AVISADO.get(k) ?? -99999) + 2400 > system.currentTick) continue;
      AVISADO.set(k, system.currentTick);
      const nome = COVIS[e.t];
      if (ativo(e)) titulo(p, `${nome.cor}${nome.nome}`, { subtitle: '§fCuidado com as armadilhas!', stayDuration: 60 });
      else titulo(p, `${nome.cor}${nome.nome}`, { subtitle: `§7Vencido! O chefão volta em ${Math.max(1, e.venc + REGRAS.dias - dia())} dia(s).`, stayDuration: 60 });
    }
    if (ativo(e)) {
      if (e.venc != null) { e.venc = null; salvar(id, e); encherBau(dim, e); } // voltou depois de 3 dias
      if (!b) { acordarChefe(dim, id, e, plano); chamarGuardas(dim, id, e, plano); }
      else if (system.currentTick % 1200 < 20) chamarGuardas(dim, id, e, plano);
    }
  }
}
function passoArmadilhas() {
  const dim = safe(() => world.getDimension('overworld'));
  if (!dim) return;
  const jogadores = (safe(() => dim.getPlayers()) ?? []).filter(valid);
  for (const p of jogadores) areiaMovedica(p);
  const porCovil = new Map();
  for (const p of jogadores) {
    for (const s of sitiosPerto(p.location.x, p.location.z)) {
      const e = estado(s.id);
      if (!e || e.est !== 'pronto') continue;
      const plano = planoDe(s.id, e);
      if (!dentro(plano.area, p.location)) continue;
      if (!porCovil.has(s.id)) porCovil.set(s.id, { plano, js: [] });
      porCovil.get(s.id).js.push(p);
    }
  }
  for (const [id, { plano, js }] of porCovil) armadilhas(dim, id, plano, js);
  // fecha os chãos que ficaram abertos mesmo sem ninguém perto
  for (const [k, fim] of ABERTO) {
    if (system.currentTick < fim) continue;
    const [id, i] = k.split('#');
    const e = estado(id);
    if (e) fechar(dim, planoDe(id, e).armadilhas[+i], k);
  }
}

system.runInterval(() => safe(passo), 20);
system.runInterval(() => safe(passoArmadilhas), 3);

// chefão do covil vencido: anota o dia
world.afterEvents.entityDie.subscribe((ev) => {
  const m = ev.deadEntity;
  const id = safe(() => m.getDynamicProperty(PROP));
  if (typeof id !== 'string') return;
  CHEFES.delete(id);
  const e = estado(id);
  if (!e) return;
  e.venc = dia();
  salvar(id, e);
  const dim = safe(() => m.dimension);
  const loc = safe(() => m.location);
  if (!dim || !loc) return;
  system.runTimeout(() => {
    for (const q of safe(() => dim.getPlayers({ location: loc, maxDistance: 80 })) ?? []) {
      safe(() => q.sendMessage(`§6Covil vencido! §fO tesouro do baú é seu. ${NOMES[e.t] ?? 'O chefão'} volta em ${REGRAS.dias} dias.`));
    }
  }, 100);
});

// ------------------------------------------------------------------ para o mini mapa
let cacheMapa = { ate: -1, x: 0, z: 0, r: undefined };
/** Covil mais perto ainda não vencido (até umas 1000 blocos). */
export function covilMaisPerto(x, z) {
  if (cacheMapa.ate > system.currentTick && Math.hypot(cacheMapa.x - x, cacheMapa.z - z) < 16) return cacheMapa.r;
  let melhor;
  for (const s of sitiosPerto(x, z, 3)) {
    const e = estado(s.id);
    if (e && (e.est === 'nada' || (e.est === 'pronto' && !ativo(e)))) continue;
    const d = Math.hypot(s.x - x, s.z - z);
    if (!melhor || d < melhor.d) melhor = { x: s.x, z: s.z, d, t: e?.t };
  }
  cacheMapa = { ate: system.currentTick + 40, x, z, r: melhor };
  return melhor;
}
