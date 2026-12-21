// Vilas gregas no jogo simulado: construção nas 4 direções comparada com a planta, terreno, praia, moradores, baús, defesa e mapa do tesouro.
// Uso: node test_vilas.mjs [parte]   (partes: obra0, obra1, obra2, obra3, jogo; sem nada = todas)
import { world, dim, ENTS, LOG, advance, Player, ItemStack, BlockPermutation, wdyn, caixa, BIOMA, system } from '@minecraft/server';
import { real, girar, PLANTAS, PRAIA } from '../olimpo/gen/vilas/converte.mjs';
import { REGRAS as COVIL } from './covis_jogo.js';
import { VILAS, PERMS } from './vilas_dados.js';
import * as V from './vilas.js';
import fs from 'node:fs';
COVIL.chance = 0;   // sem covis por perto neste teste

let ok = 0, falhou = 0; const PARTE = process.argv[2];
const t = (c, n) => { if (c) ok++; else { falhou++; if (falhou < 40) console.log('FALHOU:', n); } };
const tick = async (n) => { for (let i = 0; i < n; i++) { advance(1); if (LOG.length > 5000) LOG.length = 0; await new Promise((r) => setImmediate(r)); } };
const ate = async (f, n) => { for (let i = 0; i < n; i += 5) { if (f()) return true; await tick(5); } return !!f(); };

// ------------------------------------------------ mundo rápido, com estados dos blocos
const PAL = ['minecraft:air|', 'minecraft:grass_block|', 'minecraft:dirt|', 'minecraft:stone|', 'minecraft:water|', 'minecraft:sand|'], IPAL = new Map(PAL.map((p, i) => [p, i]));
const idx = (id, st) => { const e = st && Object.keys(st).length ? JSON.stringify(Object.fromEntries(Object.entries(st).sort(([a], [b]) => (a < b ? -1 : 1)))) : '', k = id + '|' + e; if (!IPAL.has(k)) { IPAL.set(k, PAL.length); PAL.push(k); } return IPAL.get(k); };
let CH = new Map(), ALTURA = () => 70, EXTRA = null, CARREGADO = () => true, chamadas = 0, foraDaArea = 0;
const Y0 = -64, NY = 384;
function chunk(cx, cz) {
  const k = cx * 100003 + cz; let c = CH.get(k);
  if (!c) { c = new Uint16Array(256 * NY); CH.set(k, c);
    for (let i = 0; i < 256; i++) { const x = cx * 16 + (i & 15), z = cz * 16 + (i >> 4), h = ALTURA(x, z), o = i * NY; c.fill(3, o, o + h - 3 - Y0); c.fill(h < 63 ? 5 : 2, o + h - 3 - Y0, o + h - Y0); c[o + h - Y0] = h < 63 ? 5 : 1; if (h < 62) c.fill(4, o + h + 1 - Y0, o + 63 - Y0); if (EXTRA) EXTRA(x, z, h, (y, id) => { c[o + y - Y0] = idx(id); }); } }
  return c;
}
const ler = (x, y, z) => (y < Y0 || y >= Y0 + NY ? 0 : chunk(x >> 4, z >> 4)[((x & 15) + (z & 15) * 16) * NY + y - Y0]);
const por = (x, y, z, v) => { chunk(x >> 4, z >> 4)[((x & 15) + (z & 15) * 16) * NY + y - Y0] = v; };
const areas = new Map(); const carregado = (x, z) => { if (CARREGADO(x, z)) return true; for (const a of areas.values()) if (x >> 4 >= a[0] && x >> 4 <= a[2] && z >> 4 >= a[1] && z >> 4 <= a[3]) return true; return false; };
const TAM = world.tickingAreaManager, criar0 = TAM.createTickingArea, tirar0 = TAM.removeTickingArea; let areaMax = 0;
TAM.createTickingArea = (n, o) => { const r = criar0(n, o); return r.then((v) => { areas.set(n, [o.from.x >> 4, o.from.z >> 4, o.to.x >> 4, o.to.z >> 4]); areaMax = Math.max(areaMax, TAM.chunkCount); return v; }); };
TAM.removeTickingArea = (n) => { areas.delete(n); return tirar0(n); };
const BAUS = new Map();
const permObj = (i) => { const [id, e] = [PAL[i].slice(0, PAL[i].indexOf('|')), PAL[i].slice(PAL[i].indexOf('|') + 1)], st = e ? JSON.parse(e) : {}; return { id, st, i, type: { id }, getState: (k) => st[k], withState: (k, v) => permObj(idx(id, { ...st, [k]: v })) }; };
const RUINS = new Set();
BlockPermutation.resolve = (id, st) => { if (RUINS.has(id)) throw new Error('bloco não existe ' + id); return permObj(idx(id, st)); };
function bloco(l) {
  const x = Math.floor(l.x), y = Math.floor(l.y), z = Math.floor(l.z); if (!carregado(x, z)) { foraDaArea++; return undefined; }
  const i = ler(x, y, z), id = PAL[i].slice(0, PAL[i].indexOf('|'));
  return { x, y, z, location: { x, y, z }, typeId: id, isAir: id === 'minecraft:air', isLiquid: /water|lava/.test(id), dimension: dim, permutation: permObj(i), below: () => bloco({ x, y: y - 1, z }), above: () => bloco({ x, y: y + 1, z }),
    getComponent: (c) => { if (c !== 'minecraft:inventory' || !/chest|barrel/.test(id)) return undefined; const k = x + ',' + y + ',' + z; if (!BAUS.has(k)) { const q = caixa(27); q.clearAll = () => q.itens.fill(undefined); BAUS.set(k, q); } return { container: BAUS.get(k) }; } };
}
Object.assign(dim, {
  getBlock: bloco, isChunkLoaded: (l) => carregado(Math.floor(l.x), Math.floor(l.z)),
  getTopmostBlock: (l) => { const x = Math.floor(l.x), z = Math.floor(l.z); if (!carregado(x, z)) return undefined; for (let y = 319; y > Y0; y--) if (ler(x, y, z)) return bloco({ x, y, z }); },
  setBlockType: (l, id) => { if (!carregado(l.x, l.z)) throw new Error('fora'); por(l.x, l.y, l.z, idx(id)); chamadas++; },
  setBlockPermutation: (l, p) => { if (!carregado(l.x, l.z)) { foraDaArea++; throw new Error('fora'); } por(l.x, l.y, l.z, p.i ?? idx(p.id, p.st)); chamadas++; },
  fillBlocks: (v, q) => { const a = v.from, b = v.to, i = typeof q === 'string' ? idx(q) : q.i; chamadas++; let n = 0;
    const [x0, x1, y0, y1, z0, z1] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y), Math.min(a.z, b.z), Math.max(a.z, b.z)]; n = (x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1); if (n > 32768) { t(false, 'caixa grande demais ' + n); throw new Error('grande'); }
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { if (!carregado(x, z)) { foraDaArea++; throw new Error('fora'); } for (let y = y0; y <= y1; y++) por(x, y, z, i); } },
});
const cel = (x, z, g) => { for (let i = 0; i < g; i++) [x, z] = [-z - 1, x]; return [x, z]; };
const novo = (alt, extra) => { CH = new Map(); BAUS.clear(); ALTURA = alt; EXTRA = extra ?? null; for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const morros = (x, z) => 70 + Math.round(3 * Math.sin(x / 17) + 3 * Math.cos(z / 21));
const VAZIO = /^minecraft:(air|water|short_grass|poppy|cornflower|oxeye_daisy|wheat|.*_carpet|light_block.*)$|_pressure_plate$|_button$/;
const BAIXO = /_slab$|_carpet$|_stairs$|farmland|bed$|_trapdoor$|chest$|campfire|cauldron|olimpo:/;

/** compara o mundo com a planta original (não com os dados já convertidos) */
function comparar(nome, e) {
  const P = PLANTAS[nome](), lit = nome === 'litoral'; let errados = 0, vistos = 0; const ex = [];
  for (const [k, b] of [...P.b]) { const n = b.id === 'estatua' ? 3 : b.id === 'estatua_rei' ? 6 : 0; if (n) { const [x, y, z] = k.split(',').map(Number); for (let i = 0; i < n; i++) P.b.set(`${x},${y + i},${z}`, { id: b.id, st: { ...b.st, parte: i } }); } }
  for (const [k, b] of P.b) {
    const [x, y, z] = k.split(',').map(Number); if (/^(fumaca|placa)$/.test(b.id)) continue;
    const mar = lit && z >= PRAIA(x); if (mar && (/^(water|alga|air)$/.test(b.id) || (y < 0 && /^(sand|gravel)$/.test(b.id)))) continue;
    if (b.id === 'air' && y > 0) { const [a, c] = cel(x, z, e.g), q = PAL[ler(e.cx + a, e.y0 + y, e.cz + c)]; if (q !== 'minecraft:air|') { errados++; if (ex.length < 4) ex.push('devia ser ar ' + k + ' ' + q); } continue; }
    let [id, st] = real(b.id, b.st, (dx, dy, dz) => P.b.get(`${x + dx},${y + dy},${z + dz}`)); for (let i = 0; i < e.g; i++) st = girar(id, st);
    const [a, c] = cel(x, z, e.g), tem = ler(e.cx + a, e.y0 + y, e.cz + c); vistos++;
    if (tem !== idx(id, st)) { errados++; if (ex.length < 4) ex.push(`${k} quer ${id}${JSON.stringify(st ?? '')} tem ${PAL[tem]}`); }
  }
  return { errados, vistos, ex };
}
/** moradores em pé, sem estar dentro da parede nem no ar */
function conferirPovo(nome, e) {
  let ruim = 0; const ex = [];
  VILAS[nome].gente.forEach((g, i) => {
    const m = ENTS.find((q) => q.isValid && q.dyn['olimpo:morador']?.endsWith('#' + i)); if (!m) { ruim++; ex.push('sem ' + g[0] + i); return; }
    const l = m.location, x = Math.floor(l.x), z = Math.floor(l.z), y = Math.floor(l.y + 0.01), n = (yy) => PAL[ler(x, yy, z)].split('|')[0];
    if (m.typeId !== 'olimpo:povo_' + g[0]) { ruim++; ex.push('tipo'); }
    const pe = n(y), cab = n(y + 1), chao = n(y - 1), meio = l.y % 1 !== 0;
    if ((!VAZIO.test(pe) && !BAIXO.test(pe) && !meio) || (!VAZIO.test(cab) && !/lantern|chain|toldo|parreira/.test(cab))) { ruim++; ex.push(`${g[0]}#${i} preso em ${pe}/${cab} ${g.slice(1, 4)}`); }
    if (VAZIO.test(pe) && VAZIO.test(chao)) { ruim++; ex.push(`${g[0]}#${i} no ar ${g.slice(1, 4)}`); }
  });
  return { ruim, ex };
}
const pessoa = (n, l) => { const p = new Player(n, l, dim); ENTS.push(p); return p; };

async function obra(g) {
  for (const nome of Object.keys(VILAS)) {
    const lit = nome === 'litoral';
    // terra: morros suaves; praia torta de verdade no litoral, com o mar para o lado da frente
    const giraInv = (x, z) => { for (let i = 0; i < (4 - g) % 4; i++) [x, z] = [-z - 1, x]; return [x, z]; };
    const e = { t: nome, est: 'construindo', cx: 1600 - 320 * g, cz: -3200 + 160 * g, y0: lit ? 63 : 70, g, feitos: '' };
    novo(lit ? (x, z) => { const [, lz] = giraInv(x - e.cx, z - e.cz), d = lz - 5 - 4 * Math.sin((x + z) / 13); return d < 0 ? Math.round(63 + Math.min(6, -d / 6)) : Math.max(48, Math.round(62 - d / 3)); } : morros,
      (x, z, h, p) => { if (h > 62 && (x * 7 + z * 13) % 23 === 0) p(h + 1, 'minecraft:short_grass'); if (h > 62 && (x * 31 + z * 17) % 97 === 0) { for (let i = 1; i < 6; i++) p(h + i, 'minecraft:oak_log'); } });
    CARREGADO = () => false; areaMax = 0; foraDaArea = 0; chamadas = 0;    // ninguém por perto: só a área que o script carrega
    const t0 = system.currentTick; let fim; V.construir(dim, 'teste' + g, e).then((r) => { fim = r; }, (x) => { fim = String(x.stack); });
    await ate(() => fim !== undefined, 60000); const n = `${nome} giro ${g}`;
    t(fim === true, `${n}: terminou (${fim})`); t(e.est === 'pronta', n + ': estado pronta'); t(TAM.chunkCount === 0, n + ': soltou a área'); t(areaMax <= 40, n + ': área grande ' + areaMax);
    const q = comparar(nome, e); t(q.errados === 0, `${n}: ${q.errados} de ${q.vistos} blocos errados :: ${q.ex.join(' ; ')}`);
    const r = conferirPovo(nome, e); t(r.ruim === 0, `${n}: moradores ${r.ex.slice(0, 6).join(' ; ')}`);
    t(ENTS.filter((m) => m.typeId.startsWith('olimpo:povo_')).length === VILAS[nome].gente.length, n + ': todos os moradores uma vez só');
    VILAS[nome].baus.forEach((b, i) => { const [a, c] = cel(b[0], b[2], g), k = `${e.cx + a},${e.y0 + b[1]},${e.cz + c}`, B = BAUS.get(k); t(B && B.itens.filter(Boolean).length >= 5 && B.itens.some((x) => x?.typeId === 'olimpo:dracma'), `${n}: baú ${i} cheio`); });
    // terreno: degrau da borda suave e nenhum buraco embaixo da vila
    const [x0, z0, x1, z1] = VILAS[nome].caixa, topo = (lx, lz) => { const [a, c] = cel(lx, lz, g); for (let y = 130; y > 40; y--) { const s = PAL[ler(e.cx + a, y, e.cz + c)].split('|')[0]; if (s !== 'minecraft:air' && !/log|short_grass/.test(s)) return y; } };
    let degrau = 0, furos = 0;
    if (!lit) for (const lx of [x0 + 5, 0, x1 - 5]) for (let d = 0; d < 16; d++) { degrau = Math.max(degrau, Math.abs(topo(lx, z0 - 1 - d) - topo(lx, z0 - 2 - d)), Math.abs(topo(lx, z1 + 1 + d) - topo(lx, z1 + 2 + d))); }
    t(degrau <= 2, `${n}: degrau de ${degrau} na borda`);
    const cavado = new Set([...PLANTAS[nome]().b].filter(([k, b]) => /^(air|water|chest)$/.test(b.id) && +k.split(',')[1] < 0).map(([k]) => k.split(',')[0] + ',' + k.split(',')[2]));   // poço, porão e baús são buracos de propósito
    for (let lx = x0; lx <= x1; lx++) for (let lz = z0; lz <= z1; lz++) { if (cavado.has(lx + ',' + lz) || (lit && lz >= PRAIA(lx) - 1)) continue; const [a, c] = cel(lx, lz, g); for (let y = e.y0 - 1; y > e.y0 - 6; y--) if (/air|water/.test(PAL[ler(e.cx + a, y, e.cz + c)])) furos++; }
    t(furos === 0, `${n}: ${furos} buracos embaixo do chão`);
    console.log(`  ${n}: ${q.vistos} blocos, ${chamadas} chamadas, ${system.currentTick - t0} ticks (${Math.round((system.currentTick - t0) / 20)} s), área máx ${areaMax}, fora ${foraDaArea}`);
  }
}

/** todo bloco e todo estado existe no Minecraft (ou no nosso pacote) */
function blocosExistem() {
  const MB = process.env.MOJANG_BLOCKS || '../olimpo-tools/node_modules/@minecraft/creator-tools/res/latest/van/preview/metadata/vanilladata_modules/mojang-blocks.json', mb = JSON.parse(fs.readFileSync(MB, 'utf8'));
  const B = new Map(mb.data_items.map((b) => [b.name, new Set((b.properties || []).map((p) => p.name))])), VAL = new Map(mb.block_properties.map((p) => [p.name, new Set(p.values.map((v) => v.value))])), BP = '../olimpo/addon/LendasDoOlimpo_BP/blocks/';
  const nossos = new Map(fs.readdirSync(BP).map((f) => JSON.parse(fs.readFileSync(BP + f, 'utf8'))['minecraft:block'].description).map((d) => [d.identifier, d]));
  for (const [id, ...sts] of PERMS) {
    if (id.startsWith('olimpo:')) { const d = nossos.get(id); t(d, 'bloco nosso ' + id); if (d) for (const st of sts) for (const [k, v] of Object.entries(st ?? {})) { const x = d.states?.[k], q = k === 'minecraft:cardinal_direction' ? !!d.traits?.['minecraft:placement_direction'] : Array.isArray(x) ? x.includes(v) : x && v >= x.values.min && v <= x.values.max; t(q, `${id} ${k}=${v}`); } continue; }
    t(B.has(id), 'bloco ' + id); if (B.has(id)) for (const st of sts) for (const [k, v] of Object.entries(st ?? {})) { t(B.get(id).has(k), `${id} não tem ${k}`); t(!VAL.has(k) || VAL.get(k).has(v), `${id} ${k}=${v}`); }
  }
}
async function jogo() {
  blocosExistem();
  CARREGADO = () => true; const p = pessoa('Ana', { x: 0, y: 71, z: 0 }), ir = (x, y, z) => { p.location = { x, y, z }; };
  wdyn['olimpo:vila_sal'] = 12345; novo(morros);
  world.getDefaultSpawnLocation = () => ({ x: 0, y: 70, z: 0 });
  // espalhadas: quantas de cada tipo, e nunca coladas
  const cont = {}, S = []; for (let a = -20; a < 20; a++) for (let b = -20; b < 20; b++) { const s = V.sitioVila(a, b); if (!s) continue; cont[s.t] = (cont[s.t] ?? 0) + 1; S.push(s); t(s.x % 16 === 0 && s.z % 16 === 0, 'centro na quina do chunk'); }
  let perto = 1e9; for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) perto = Math.min(perto, Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z));
  console.log('  1600 regiões:', cont, 'mais próximas', Math.round(perto)); t(cont.plebeus > cont.esparta && cont.esparta > cont.atenas && cont.atenas > 60, 'proporção dos tipos'); t(perto >= 145, 'vilas nunca coladas ' + perto);
  // chegar perto constrói; frente virada para quem chega
  const longe = S.filter((s) => Math.hypot(s.x, s.z) > 600), s1 = longe.find((s) => s.t === 'plebeus');
  ir(s1.x + 140, 71, s1.z); t(await ate(() => V.estadoVila(s1.id)?.est === 'pronta', 30000), 'plebeus: nasceu ao chegar perto ' + JSON.stringify(V.estadoVila(s1.id)));
  const e = V.estadoVila(s1.id); t(e.g === 3, 'frente virada para o leste, de onde veio (' + e.g + ')'); t(comparar('plebeus', e).errados === 0, 'plebeus: igual à planta');
  LOG.length = 0; ir(...Object.values(V.noMundo(e, 0, 1, 20))); await tick(45);
  t(LOG.some((l) => l[0] === 'title' && /Vila de Plebeus/.test(l[2]) && /baús escondidos/.test(l[3] ?? '')), 'nome da vila ao entrar ' + JSON.stringify(LOG.filter((l) => l[0] === 'title')));
  // moradores: quem morre volta no dia seguinte, um só de cada
  const povo = () => ENTS.filter((m) => m.isValid && m.typeId.startsWith('olimpo:povo_')); const n0 = povo().length; await tick(220);
  t(povo().length === n0, 'ninguém duplicado'); povo()[0].remove(); await tick(220); t(povo().length === n0 - 1, 'morto não volta no mesmo dia'); world.dia++; await tick(220); t(povo().length === n0, 'volta no outro dia');
  // baús
  const B = VILAS.plebeus.baus; LOG.length = 0;
  for (const b of B) { const [a, c] = cel(b[0], b[2], e.g), l = { x: e.cx + a, y: e.y0 + b[1], z: e.cz + c }; for (let v = 0; v < 2; v++) world.afterEvents.playerInteractWithBlock.fire({ player: p, block: bloco(l) }); }
  t(LOG.filter((l) => l[0] === 'title' && /Baú escondido/.test(l[2])).length === B.length, 'cada baú avisa uma vez'); t(LOG.some((l) => l[0] === 'item' && l[1] === 'olimpo:dracma'), 'prêmio por achar todos');
  // defesa: bicho que ataca o jogador vira alvo; pose de luta
  const g = povo().find((m) => /espartano/.test(m.typeId)), z = dim.spawnEntity('minecraft:wolf', { ...p.location }); world.afterEvents.entityHurt.fire({ hurtEntity: p, damage: 2, damageSource: { damagingEntity: z, cause: 'entityAttack' } });
  t(z.hasTag('olimpo_inimigo'), 'quem ataca o jogador na vila fica marcado'); g.target = z; await tick(25); t(g.props['olimpo:pose'] === 2, 'espartano em pose de luta'); g.target = undefined; await tick(25); t(g.props['olimpo:pose'] !== 2, 'volta ao normal'); await tick(640); t(!z.hasTag('olimpo_inimigo'), 'marca sai depois');
  const amigo = povo()[1]; world.afterEvents.entityHurt.fire({ hurtEntity: p, damage: 2, damageSource: { damagingEntity: amigo } }); t(!amigo.hasTag('olimpo_inimigo'), 'morador nunca vira alvo');
  // conversa
  LOG.length = 0; const cr = povo().find((m) => /crianca/.test(m.typeId)); world.afterEvents.playerInteractWithEntity.fire({ player: p, target: cr }); t(LOG.some((l) => l[0] === 'msg' && /Criança/.test(l[2])), 'criança conversa');
  // soldado perdido (preso atrás da muralha) volta para o posto; Esparta treina de dia e guarda à noite
  const s2 = longe.find((s) => s.t === 'esparta'); ir(s2.x, 71, s2.z + 140); t(await ate(() => V.estadoVila(s2.id)?.est === 'pronta', 40000), 'esparta nasceu'); const e2 = V.estadoVila(s2.id); ir(e2.cx, 71, e2.cz); world.hora = 6000; await tick(130);
  const tr = VILAS.esparta.gente.findIndex((q) => q[5] === 'estoca'), m2 = povo().find((m) => m.dyn['olimpo:morador'] === s2.id + '#' + tr); t(m2 && m2.props['olimpo:pose'] === 1, 'espartano treina de dia'); world.hora = 18000; await tick(30); t(m2.props['olimpo:pose'] === 0, 'à noite para de treinar'); world.hora = 6000;
  const l0 = { ...m2.location }; m2.location = { x: l0.x + 9, y: l0.y, z: l0.z }; await tick(560); t(Math.hypot(m2.location.x - l0.x, m2.location.z - l0.z) < 0.1, 'volta para o posto');
  // explosão de creeper não quebra as casas; a de TNT quebra
  { const ex = (id, l) => { let imp = 'tudo'; world.beforeEvents.explosion.fire({ source: { typeId: id, location: l }, dimension: dim, getImpactedBlocks: () => [], setImpactedBlocks: (b) => { imp = b.length; } }); return imp; }; const c = { x: e2.cx, y: e2.y0 + 1, z: e2.cz };
    t(ex('minecraft:creeper', c) === 0, 'creeper não quebra a vila'); t(ex('minecraft:tnt', c) === 'tudo', 'TNT continua normal'); t(ex('minecraft:creeper', { ...c, x: c.x + 300 }) === 'tudo', 'longe da vila tudo normal'); }
  t(V.temVila(e2.cx + 90, e2.cz, 60) && V.vilaPronta(e2.cx + 90, e2.cz, 60) && !V.vilaPronta(e2.cx + 200, e2.cz, 60), 'os outros templos sabem que tem vila');
  // recusas
  const usa = (tipo, i) => longe.filter((s) => s.t === tipo && !V.estadoVila(s.id))[i];
  const recusa = async (alt, bioma, extra, por, i) => { const s = usa('plebeus', i); novo(alt, extra); BIOMA.f = () => bioma; V.REGRAS_VILA.tentativas = 1; ir(s.x + 100, 71, s.z); await ate(() => V.estadoVila(s.id)?.est === 'nada', 3000); const q = V.estadoVila(s.id); t(q?.est === 'nada' && q.por.startsWith(por), `não nasce: ${por} (${JSON.stringify(q)})`); t(chamadas === c0, por + ': nada mexido no mundo'); };
  let c0 = chamadas; await recusa(() => 50, 'minecraft:plains', null, 'agua', 3); c0 = chamadas; await recusa((x, zz) => 70 + Math.round(18 * Math.sin(x / 30)), 'minecraft:plains', null, 'morro', 6);
  c0 = chamadas; await recusa(() => 70, 'minecraft:desert', null, 'bioma', 9); c0 = chamadas; await recusa(() => 70, 'minecraft:plains', (x, zz, h, q) => { if (x % 8 === 0 && zz % 8 === 0) q(h + 1, 'minecraft:oak_planks'); }, 'construcao', 12);
  BIOMA.f = () => 'minecraft:plains'; V.REGRAS_VILA.tentativas = 4;
  // jogo fechou no meio: continua e fica igual
  { const s = usa('atenas', 2); novo(morros); ir(s.x, 71, s.z - 140); await ate(() => (V.estadoVila(s.id)?.feitos ?? '').split(' ').length > 8, 20000); const meio = V.estadoVila(s.id); t(meio?.est === 'construindo', 'no meio da obra'); t(await ate(() => V.estadoVila(s.id).est === 'pronta', 40000), 'atenas terminou'); const c = comparar('atenas', V.estadoVila(s.id)); t(c.errados === 0, 'atenas: ' + c.errados + ' ' + c.ex.join(';')); t(meio.g === 2, 'frente para o norte'); }
  // litoral: 4 lados do mar
  for (let g2 = 0; g2 < 4; g2++) {
    const bx = 40000 + g2 * 5000, bz = 9600, d = (x, z2) => [z2 - bz, -(x - bx), -(z2 - bz), x - bx][g2] - 3 * Math.sin((x + z2) / 19);
    novo((x, z2) => { const q = d(x, z2); return q < 0 ? Math.round(63 + Math.min(5, -q / 12)) : Math.max(46, Math.round(62 - q / 3)); }); V.REGRAS_VILA.chanceMar = 0; ir(bx, 64, bz); await tick(5);
    let r; V.procurarPraia(dim, p, 'mx' + g2).then((v) => { r = v ?? null; }); await ate(() => r !== undefined, 3000);
    t(r && r.g === g2, `praia lado ${g2}: ${JSON.stringify(r)}`); if (!r) continue;
    let fim; V.construir(dim, 'mx' + g2, r).then((v) => { fim = v; }); await ate(() => fim !== undefined, 40000); const c = comparar('litoral', r); t(fim && c.errados === 0, `litoral lado ${g2}: ${c.errados} errados ${c.ex.join(';')}`);
    // o mar chega até o cais e os postes tocam o fundo
    let secos = 0, soltos = 0; for (const [x, y, z2] of VILAS.litoral.estacas) { const [a, b] = cel(x, z2, r.g); let yy = r.y0 + y - 1; while (/water/.test(PAL[ler(r.cx + a, yy, r.cz + b)])) yy--; if (yy < r.y0 + y - 1) soltos++; } for (let lx = -40; lx <= 40; lx += 4) { const [a, b] = cel(lx, 40, r.g); if (!/water/.test(PAL[ler(r.cx + a, 62, r.cz + b)]) && !PLANTAS.litoral().b.has(`${lx},-1,40`)) secos++; }
    t(soltos === 0, `litoral lado ${g2}: ${soltos} postes soltos`); t(secos === 0, `litoral lado ${g2}: ${secos} lugares secos na frente do cais`);
  }
  // mapa do tesouro
  novo(morros); ir(-30000, 71, -30000); const mapa = new ItemStack('olimpo:mapa_tesouro', 1); p.slots[0] = mapa; p.selectedSlotIndex = 0; LOG.length = 0; await tick(12);
  const id = mapa.getDynamicProperty('olimpo:tesouro'); t(typeof id === 'string', 'mapa ganhou um destino'); t(LOG.some((l) => l[0] === 'actionbar' && /Tesouro a/.test(l[2])), 'mostra direção e distância'); let T = JSON.parse(wdyn['olimpo:tesouro:' + id]); const dist = Math.hypot(T.x + 30000, T.z + 30000); t(dist > 170 && dist < 390, 'distância ' + dist);
  ir(T.x + 30, 71, T.z); t(await ate(() => JSON.parse(wdyn['olimpo:tesouro:' + id]).est === 'pronto', 400), 'tesouro enterrado ao chegar perto'); T = JSON.parse(wdyn['olimpo:tesouro:' + id]);
  t(PAL[ler(T.x, T.y + 1, T.z)].startsWith('olimpo:marca_x'), 'X no chão'); t(PAL[ler(T.x, T.y - 3, T.z)].startsWith('minecraft:chest'), 'baú 3 blocos embaixo'); t(!/air/.test(PAL[ler(T.x, T.y - 1, T.z)]), 'terra em cima do baú');
  LOG.length = 0; ir(T.x + 0.5, T.y + 1, T.z + 0.5); await tick(12); t(LOG.some((l) => l[0] === 'actionbar' && /Cave/.test(l[2])), 'avisa para cavar'); world.afterEvents.playerInteractWithBlock.fire({ player: p, block: bloco({ x: T.x, y: T.y - 3, z: T.z }) });
  t(LOG.some((l) => l[0] === 'title' && /Tesouro encontrado/.test(l[2])), 'tesouro encontrado'); t(p.slots[0] === undefined, 'mapa gasto'); t(wdyn['olimpo:tesouro:' + id] === undefined, 'não sobra registro'); t(PAL[ler(T.x, T.y + 1, T.z)] === 'minecraft:air|', 'X sai');
  t(V.seta(0, 0, 10) === '↑' && V.seta(0, -10, 0) === '→' && V.seta(0, 10, 0) === '←' && V.seta(90, -10, 0) === '↑' && V.seta(180, 0, 10) === '↓', 'setas certas');
  // tesouro no mar
  novo(() => 45); ir(-60000, 63, -60000); const mapa2 = new ItemStack('olimpo:mapa_tesouro', 1); p.slots[0] = mapa2; await tick(12); const id2 = mapa2.getDynamicProperty('olimpo:tesouro'); let T2 = JSON.parse(wdyn['olimpo:tesouro:' + id2]); ir(T2.x, 63, T2.z); await ate(() => JSON.parse(wdyn['olimpo:tesouro:' + id2]).est === 'pronto', 600); T2 = JSON.parse(wdyn['olimpo:tesouro:' + id2]); t(T2.mar && PAL[ler(T2.x, T2.y, T2.z)].startsWith('minecraft:chest'), 'no mar: baú no fundo ' + JSON.stringify(T2));
  // estátua: quebrar um pedaço tira tudo; colocar uma levanta inteira
  p.slots[0] = undefined; dim.setBlockPermutation({ x: 5, y: 80, z: 5 }, BlockPermutation.resolve('olimpo:estatua_rei', { 'minecraft:cardinal_direction': 'south', 'olimpo:parte': 0 })); world.afterEvents.playerPlaceBlock.fire({ player: p, block: bloco({ x: 5, y: 80, z: 5 }) });
  t([0, 1, 2, 3, 4, 5].every((i) => PAL[ler(5, 80 + i, 5)].includes('estatua_rei') && PAL[ler(5, 80 + i, 5)].includes('"olimpo:parte":' + i)), 'estátua sobe inteira'); const q = permObj(ler(5, 83, 5)); por(5, 83, 5, 0); world.afterEvents.playerBreakBlock.fire({ player: p, block: bloco({ x: 5, y: 83, z: 5 }), brokenBlockPermutation: q }); t([0, 1, 2, 3, 4, 5].every((i) => ler(5, 80 + i, 5) === 0), 'estátua sai inteira');
}
for (let g = 0; g < 4; g++) if (!PARTE || PARTE === 'obra' + g) await obra(g);
if (!PARTE || PARTE === 'jogo') await jogo();
console.log(`\nvilas${PARTE ? ' ' + PARTE : ''}: ${ok} ok, ${falhou} falharam`); process.exit(falhou ? 1 : 0);
