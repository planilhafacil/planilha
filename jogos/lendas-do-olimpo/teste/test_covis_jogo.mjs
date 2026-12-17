// Testa os covis "no jogo" (mock): onde nascem, construção completa, baú, chefão, guardas,
// armadilhas, areia movediça, chefão vencido e volta em 3 dias, e quando o covil NÃO deve nascer.
import * as mc from '@minecraft/server';
import { planejarCovil, areaDoCovil, COVIS } from './covis.js';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, BLOCKS, BAUS, BIOMA, TOPO, wdyn, TA } = mc;

wdyn['olimpo:covil_sal'] = 12345;
const jogo = await import('./covis_jogo.js');
const { sitio, covilMaisPerto, REGRAS, tipoDoBioma } = jogo;

let ok = 0, falhou = 0;
const t = (cond, msg) => { if (cond) ok++; else { falhou++; console.log('FALHOU:', msg); } };
const tick = async (n) => { for (let i = 0; i < n; i++) { advance(1); await new Promise((r) => setImmediate(r)); } };
const ate = async (cond, max) => { for (let i = 0; i < max && !cond(); i++) await tick(1); return cond(); };
const est = (id) => { const s = wdyn['olimpo:covil:' + id]; return typeof s === 'string' ? JSON.parse(s) : undefined; };
const plano = (tipo, cx, cz, rot) => planejarCovil(tipo, { cx, cz, rot, y0: 64 }, () => ({ y: 64, raw: 64, id: 'minecraft:grass_block' }));
const k3 = (x, y, z) => `${x},${y},${z}`;

// ---------------------------------------------------------------- tipo pelo bioma
t(tipoDoBioma('minecraft:plains') === 'minotauro', 'planície = minotauro');
t(tipoDoBioma('minecraft:swampland') === 'hidra' && tipoDoBioma('minecraft:mangrove_swamp') === 'hidra', 'pântano = hidra');
t(tipoDoBioma('minecraft:desert') === 'medusa' && tipoDoBioma('minecraft:mesa') === 'medusa' && tipoDoBioma('minecraft:savanna') === 'medusa', 'deserto/mesa/savana = medusa');
t(tipoDoBioma('minecraft:extreme_hills') === 'ciclope' && tipoDoBioma('minecraft:jagged_peaks') === 'ciclope', 'montanha = ciclope');
t(tipoDoBioma('minecraft:ocean') === undefined && tipoDoBioma('minecraft:river') === undefined && tipoDoBioma('minecraft:deep_dark') === undefined, 'mar/rio/deep dark = nada');

// ---------------------------------------------------------------- onde ficam
const sitios = [];
for (let rx = -12; rx <= 12; rx++) for (let rz = -12; rz <= 12; rz++) { const s = sitio(rx, rz); if (s) sitios.push(s); }
const frac = sitios.length / 625;
t(frac > 0.33 && frac < 0.57, 'uns 45% das regiões têm covil: ' + frac.toFixed(2));
t(sitios.every((s) => s.x - s.rx * 320 >= 64 && s.x - s.rx * 320 < 256 && s.z - s.rz * 320 >= 64 && s.z - s.rz * 320 < 256), 'covil longe da beira da região');
const s2 = sitio(sitios[0].rx, sitios[0].rz);
t(s2 && s2.x === sitios[0].x && s2.z === sitios[0].z, 'mesmo mundo = mesmo lugar');
// covis bem isolados (nenhum outro a menos de 300) e longe do começo
const isolados = sitios.filter((s) => Math.hypot(s.x, s.z) > 400 && sitios.every((o) => o === s || Math.hypot(o.x - s.x, o.z - s.z) > 300))
  .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
t(isolados.length >= 12, 'achou covis isolados para o teste: ' + isolados.length);

// o jogo fechou no meio da construção: o mundo já tem o estado e o chão guardados
const RETOMAR = (() => {
  const s = isolados[10];
  const cols = [];
  const pl0 = plano('minotauro', s.x, s.z, 2);
  const ar = areaDoCovil('minotauro', { cx: s.x, cz: s.z, rot: 2, y0: 64 });
  for (let x = ar.min[0]; x <= ar.max[0]; x++) for (let z = ar.min[1]; z <= ar.max[1]; z++) cols.push([x, z]);
  const str = 'P#0'.repeat(cols.length); // chão em y0 (64), sem plantas, grama
  const partes = Math.ceil(str.length / 12000);
  for (let i = 0; i < partes; i++) wdyn[`olimpo:covil_chao:${s.id}:${i}`] = str.slice(i * 12000, (i + 1) * 12000);
  wdyn['olimpo:covil:' + s.id] = JSON.stringify({ t: 'minotauro', est: 'construindo', cx: s.x, cz: s.z, y0: 64, rot: 2, venc: null, partes });
  return { s, pl0 };
})();

const BIOMAS = new Map();
BIOMA.f = (l) => { for (const [s, b] of BIOMAS) if (Math.hypot(l.x - s.x, l.z - s.z) < 100) return b; return 'minecraft:plains'; };
const p = new Player('Ana', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
const ir = (x, y, z) => { p.location = { x, y, z }; };

// ---------------------------------------------------------------- os 4 covis
const TIPOS = [['minotauro', 'minecraft:plains'], ['medusa', 'minecraft:desert'], ['hidra', 'minecraft:swampland'], ['ciclope', 'minecraft:extreme_hills']];
const feitos = {};
for (const [i, [tipo, bioma]] of TIPOS.entries()) {
  const s = isolados[i];
  BIOMAS.set(s, bioma);
  const antes = new Set(BLOCKS.keys());
  const topo0 = TOPO.n;
  ir(s.x + 0.5, 65, s.z - 80); // chega pelo norte (-z): entrada virada para lá (rot 0)
  await tick(2);
  t(covilMaisPerto(s.x, s.z - 80)?.d < 81, tipo + ': mini mapa já mostra o covil antes de construir');
  const pronto = await ate(() => est(s.id)?.est === 'pronto', 8000);
  t(pronto, tipo + ': construiu');
  if (!pronto) { console.log(est(s.id)); continue; }
  const e = est(s.id);
  t(e.t === tipo, tipo + ': tipo pelo bioma (' + e.t + ')');
  t(e.y0 === 64 && e.rot === 0 && e.cx === s.x && e.cz === s.z, tipo + ': altura/rotação/lugar');
  t(e.partes === undefined && !Object.keys(wdyn).some((k) => k.startsWith('olimpo:covil_chao:' + s.id + ':')), tipo + ': apagou o chão guardado');
  t(world.tickingAreaManager.chunkCount === 0 && TA.max <= 40, tipo + ': soltou a área carregada (máx ' + TA.max + ')');
  t(TOPO.n - topo0 >= 4000, tipo + ': mediu o chão');
  // todos os blocos da planta foram colocados
  const pl = plano(tipo, s.x, s.z, 0);
  let errados = 0, exemplo = '';
  for (const [k, b] of pl.blocos) { const tem = BLOCKS.get(k) ?? (b[1] <= 64 ? 'minecraft:grass_block' : 'minecraft:air'); if (tem !== b[3]) { errados++; if (!exemplo) exemplo = k + ' ' + tem + ' != ' + b[3]; } }
  t(errados === 0, tipo + ': todos os ' + pl.blocos.size + ' blocos no lugar (' + errados + ' errados) ' + exemplo);
  const esperado = new Map(); // colunas na ordem da planta; os blocos ganham das colunas
  for (const [x, y1, y2, z, bid] of pl.enchimentos) for (let y = Math.max(-63, y1); y <= y2; y++) esperado.set(k3(x, y, z), bid);
  for (const k of pl.blocos.keys()) esperado.delete(k);
  let colErr = 0, ex2 = '';
  for (const [k, bid] of esperado) if (BLOCKS.get(k) !== bid) { colErr++; if (!ex2) ex2 = k + ' ' + BLOCKS.get(k) + ' != ' + bid; }
  t(colErr === 0, tipo + ': colunas cheias (' + colErr + ' erradas) ' + ex2);
  const fora = [...BLOCKS.keys()].filter((k) => !antes.has(k)).filter((k) => { const [x, , z] = k.split(',').map(Number); return x < pl.area.min.x || x > pl.area.max.x || z < pl.area.min.z || z > pl.area.max.z; });
  t(fora.length === 0, tipo + ': nada fora da área (' + fora.length + ')');
  // baú
  t(e.bau && BLOCKS.get(k3(e.bau.x, e.bau.y, e.bau.z)) === 'minecraft:chest', tipo + ': baú no lugar');
  const bau = BAUS.get(k3(e.bau.x, e.bau.y, e.bau.z));
  const itens = bau ? bau.itens.filter(Boolean) : [];
  t(itens.length >= 9 && itens.some((x) => x.typeId === 'minecraft:gold_ingot'), tipo + ': baú com tesouro (' + itens.length + ' itens)');
  t(e.entrada && Number.isFinite(e.entrada.x), tipo + ': entrada guardada');
  feitos[tipo] = { s, pl };
}

// ---------------------------------------------------------------- entrar: chefão, guardas, título
for (const [tipo, { s, pl }] of Object.entries(feitos)) {
  const n0 = LOG.length;
  ir(pl.chefe.x + 3, pl.chefe.y, pl.chefe.z);
  await tick(25);
  const novos = LOG.slice(n0);
  const chefes = novos.filter((l) => l[0] === 'spawn' && l[1] === COVIS[tipo].chefe);
  t(chefes.length === 1, tipo + ': chefão apareceu (' + chefes.length + ')');
  const guardas = ENTS.filter((m) => m.typeId === COVIS[tipo].guarda && m.hasTag('olimpo_guarda_covil'));
  t(guardas.length === Math.min(pl.guardas.length, 12), tipo + ': guardas (' + guardas.length + ')');
  t(novos.some((l) => l[0] === 'title' && l[2].includes(COVIS[tipo].nome) && /armadilhas/.test(l[3])), tipo + ': título de chegada');
  const chefe = ENTS.find((m) => m.typeId === COVIS[tipo].chefe && m.dyn['olimpo:covil'] === s.id);
  t(chefe && chefe.hasTag('olimpo_covil'), tipo + ': chefão marcado com o covil');
  await tick(60);
  t(LOG.slice(n0).filter((l) => l[0] === 'spawn' && l[1] === COVIS[tipo].chefe).length === 1, tipo + ': não aparece outro chefão');
  t(LOG.slice(n0).filter((l) => l[0] === 'title').length === 1, tipo + ': título só uma vez');
  feitos[tipo].chefe = chefe;
}

// ---------------------------------------------------------------- armadilhas
for (const [tipo, { s, pl }] of Object.entries(feitos)) {
  const quedas = pl.armadilhas.filter((a) => a.tipo === 'queda');
  const flechas = pl.armadilhas.filter((a) => a.tipo === 'flechas');
  t(quedas.length >= 1 && flechas.length >= 1, tipo + ': tem chão falso e flechas');
  // chão que cai
  const a = quedas[0], g = a.gatilho;
  const cx = (g.min.x + g.max.x) / 2 + 0.5, cz = (g.min.z + g.max.z) / 2 + 0.5;
  ir(cx, g.max.y, cz);
  await tick(12);
  t(a.blocos.every(([x, y, z]) => BLOCKS.get(k3(x, y, z)) === 'minecraft:air'), tipo + ': chão caiu');
  const lava = a.blocos.some(([x, y, z]) => /lava/.test(BLOCKS.get(k3(x, y - 1, z)) ?? ''));
  t(lava, tipo + ': lava embaixo');
  // um guarda caído no buraco segura o chão aberto
  const caido = new Entity(COVIS[tipo].guarda, { x: cx, y: g.min.y - 1, z: cz }, dim); ENTS.push(caido);
  ir(pl.chefe.x + 3, pl.chefe.y, pl.chefe.z);
  await tick(220);
  t(a.blocos.every(([x, y, z]) => BLOCKS.get(k3(x, y, z)) === 'minecraft:air'), tipo + ': não fecha com alguém dentro');
  caido.remove();
  await tick(60);
  t(a.blocos.every(([x, y, z, bid]) => BLOCKS.get(k3(x, y, z)) === bid), tipo + ': chão voltou');
  // flechas
  const f = flechas[0], h = f.gatilho;
  const n0 = LOG.length;
  ir((h.min.x + h.max.x) / 2 + 0.5, h.max.y, (h.min.z + h.max.z) / 2 + 0.5);
  await tick(4);
  const tiros = () => LOG.slice(n0).filter((l) => l[0] === 'tiro').length;
  t(tiros() === f.de.length, tipo + ': flechas atiraram (' + tiros() + '/' + f.de.length + ')');
  t(LOG.slice(n0).filter((l) => l[0] === 'spawn' && l[1] === 'minecraft:arrow').every((l) => f.de.some((d) => Math.abs(d.x - l[2]) < 0.6 && Math.abs(d.z - l[4]) < 0.6)), tipo + ': flechas saem dos buracos');
  await tick(20);
  t(tiros() === f.de.length, tipo + ': espera antes de atirar de novo');
  await tick(40);
  t(tiros() === 2 * f.de.length, tipo + ': atira de novo depois');
  ir(pl.chefe.x + 3, pl.chefe.y, pl.chefe.z);
}

// ---------------------------------------------------------------- areia movediça (hidra tem de verdade)
{
  const { pl } = feitos.hidra;
  const mov = pl.armadilhas.filter((a) => a.tipo === 'movedica');
  t(mov.length >= 1 && mov[0].blocos.every(([x, y, z]) => BLOCKS.get(k3(x, y, z)) === 'olimpo:areia_movedica'), 'hidra: areia movediça no lugar');
  const [x, y, z] = mov[0].blocos[0];
  const n0 = LOG.length;
  p.effects = [];
  ir(x + 0.5, y + 0.4, z + 0.5);
  await tick(100);
  const novos = LOG.slice(n0);
  t(novos.some((l) => l[0] === 'effect' && l[2] === 'slowness' && l[4] === 3), 'areia: deixa lento');
  t(novos.some((l) => l[0] === 'actionbar' && /Areia movedi/.test(l[2])), 'areia: aviso na tela');
  t(novos.some((l) => l[0] === 'damage' && l[1] === 'minecraft:player'), 'areia: machuca se ficar muito');
  ir(pl.chefe.x + 3, pl.chefe.y, pl.chefe.z);
  const n1 = LOG.length;
  await tick(30);
  t(!LOG.slice(n1).some((l) => l[0] === 'effect' && l[2] === 'slowness'), 'areia: saiu, para');
}

// ---------------------------------------------------------------- chefão foge e volta para casa
{
  const { pl, chefe } = feitos.minotauro;
  ir(pl.area.max.x + 40, 65, pl.area.max.z + 40);
  chefe.location = { x: pl.chefe.x + 50, y: 65, z: pl.chefe.z };
  await tick(25);
  t(Math.hypot(chefe.location.x - pl.chefe.x, chefe.location.z - pl.chefe.z) < 1, 'chefão longe e sem ninguém: volta para o covil');
}

// ---------------------------------------------------------------- vencer o chefão
{
  const { s, pl, chefe } = feitos.minotauro;
  ir(pl.chefe.x + 3, pl.chefe.y, pl.chefe.z);
  world.dia = 10;
  const n0 = LOG.length;
  chefe.remove();
  world.afterEvents.entityDie.fire({ deadEntity: chefe });
  t(est(s.id).venc === 10, 'vencido: anota o dia');
  await tick(110);
  t(LOG.slice(n0).some((l) => l[0] === 'msg' && /Covil vencido/.test(l[2]) && /3 dias/.test(l[2])), 'vencido: mensagem');
  t(!LOG.slice(n0).some((l) => l[0] === 'spawn' && l[1] === 'olimpo:minotauro'), 'vencido: não volta logo');
  await tick(50);
  const m = covilMaisPerto(s.x, s.z);
  t(!m || m.x !== s.x || m.z !== s.z, 'vencido: some do mini mapa');
  // título ao voltar mostra quantos dias faltam
  ir(pl.area.max.x + 60, 65, pl.area.max.z + 60); await tick(2500);
  world.dia = 11;
  const n1 = LOG.length;
  ir(pl.chefe.x + 3, pl.chefe.y, pl.chefe.z); await tick(25);
  t(LOG.slice(n1).some((l) => l[0] === 'title' && /volta em 2 dia/.test(l[3] ?? '')), 'vencido: título diz quantos dias faltam');
  // 3 dias depois
  world.dia = 13;
  const n2 = LOG.length;
  await tick(25);
  const novos = LOG.slice(n2);
  t(novos.filter((l) => l[0] === 'spawn' && l[1] === 'olimpo:minotauro').length === 1, '3 dias: chefão voltou');
  t(novos.some((l) => l[0] === 'bau_limpo'), '3 dias: baú encheu de novo');
  const e = est(s.id);
  t(e.venc === null, '3 dias: covil ativo de novo');
  const bau = BAUS.get(k3(e.bau.x, e.bau.y, e.bau.z));
  t(bau.itens.filter(Boolean).length >= 9, '3 dias: baú cheio');
  await tick(50);
  t(covilMaisPerto(s.x, s.z)?.x === s.x, '3 dias: volta no mini mapa');
}

// ---------------------------------------------------------------- quando NÃO nasce
const recusas = [
  ['spawn', (s) => { world.getDefaultSpawnLocation = () => ({ x: s.x + 20, y: 64, z: s.z }); }, () => { world.getDefaultSpawnLocation = () => ({ x: 0, y: 64, z: 0 }); }],
  ['monte', (s) => { wdyn['olimpo:monte'] = JSON.stringify({ cx: s.x + 100, cz: s.z, estado: 'pronto' }); }, () => { delete wdyn['olimpo:monte']; }],
  ['construcao', (s) => { BLOCKS.set(k3(s.x + 6, 65, s.z + 6), 'minecraft:oak_planks'); }, () => {}],
  ['bioma', (s) => { BIOMAS.set(s, 'minecraft:ocean'); }, () => {}],
  ['agua', (s) => { for (let x = s.x - 30; x <= s.x + 30; x++) for (let z = s.z - 30; z <= s.z; z++) BLOCKS.set(k3(x, 64, z), 'minecraft:water'); }, () => {}],
  ['morro', (s) => { for (let x = s.x; x <= s.x + 30; x++) for (let z = s.z - 30; z <= s.z + 30; z++) for (let y = 65; y <= 64 + 25; y++) BLOCKS.set(k3(x, y, z), 'minecraft:stone'); }, () => {}],
];
for (const [i, [por, prep, desfaz]] of recusas.entries()) {
  const s = isolados[4 + i];
  prep(s);
  const n0 = BLOCKS.size;
  ir(s.x + 0.5, 65, s.z - 80);
  const fim = await ate(() => !!est(s.id), 2000);
  await tick(40);
  const e = est(s.id);
  t(fim && e.est === 'nada' && e.por === por, por + ': não nasce (' + JSON.stringify(e) + ')');
  t(BLOCKS.size === n0, por + ': nada construído');
  desfaz();
  await tick(50);
  const m = covilMaisPerto(s.x, s.z - 80);
  t(!m || m.x !== s.x || m.z !== s.z, por + ': não aparece no mini mapa');
}
t(world.tickingAreaManager.chunkCount === 0, 'recusas: soltou a área carregada');

// ---------------------------------------------------------------- jogo fechou no meio: continua com o chão guardado
{
  const { s, pl0 } = RETOMAR;
  ir(s.x + 0.5, 65, s.z - 80); // chega pelo norte, mas a entrada já estava escolhida (sul)
  const topo0 = TOPO.n;
  const pronto = await ate(() => est(s.id)?.est === 'pronto', 8000);
  t(pronto, 'retomar: terminou');
  t(TOPO.n - topo0 < 50, 'retomar: usou o chão guardado (' + (TOPO.n - topo0) + ' medidas)');
  t(est(s.id).rot === 2, 'retomar: manteve a entrada');
  let errados = 0;
  for (const [k, b] of pl0.blocos) { const tem = BLOCKS.get(k) ?? (b[1] <= 64 ? 'minecraft:grass_block' : 'minecraft:air'); if (tem !== b[3]) errados++; }
  t(errados === 0, 'retomar: todos os blocos no lugar (' + errados + ' errados)');
  t(!Object.keys(wdyn).some((k) => k.startsWith('olimpo:covil_chao:' + s.id + ':')), 'retomar: apagou o chão guardado');
}

// ---------------------------------------------------------------- jogador preso dentro de bloco é solto
{
  const s = isolados[11];
  const pl0 = plano('minotauro', s.x, s.z, 0);
  // algum bloco sólido da parede do labirinto
  const parede = [...pl0.blocos.values()].find((b) => b[1] === 66 && /stone_bricks/.test(b[3]) && b[2] - s.z < -12 && Math.abs(b[2] - s.z) > Math.abs(b[0] - s.x) + 1);
  ir(parede[0] + 0.5, 66, parede[2] + 0.5);
  const pronto = await ate(() => est(s.id)?.est === 'pronto', 8000);
  t(pronto, 'preso: construiu com o jogador dentro');
  t(p.location.y > 66, 'preso: jogador foi para cima (' + p.location.y + ')');
}

console.log(`\ncovis no jogo: ${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
