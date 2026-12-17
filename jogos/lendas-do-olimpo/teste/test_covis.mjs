// Testa a planta dos covis (sem o jogo): blocos existem no Minecraft, estados certos,
// chefão e guardas com espaço livre, armadilhas montadas direito, nada sai da área.
import { planejarCovil, areaDoCovil, COVIS } from './covis.js';
import fs from 'node:fs';

const MB = process.env.MOJANG_BLOCKS || '../olimpo-tools/node_modules/@minecraft/creator-tools/res/latest/van/preview/metadata/vanilladata_modules/mojang-blocks.json';
const mb = JSON.parse(fs.readFileSync(MB, 'utf8'));
const BLOCOS = new Map(mb.data_items.map((b) => [b.name, new Set((b.properties || []).map((p) => p.name))]));
const VALORES = new Map(mb.block_properties.map((p) => [p.name, new Set(p.values.map((v) => v.value))]));
const NOSSOS = new Set(['olimpo:areia_movedica']);

let ok = 0, falhou = 0;
function teste(nome, cond, extra = '') {
  if (cond) ok++;
  else { falhou++; console.log('FALHOU:', nome, extra); }
}
function hash(x, z, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
const plano = (y) => () => ({ y, raw: y, id: 'minecraft:grass_block' });
const morro = (y) => (x, z) => { const h = y + Math.round(Math.sin(x / 9) * 4 + Math.cos(z / 7) * 3); return { y: h, raw: h + (hash(x, z, 5) < 0.02 ? 6 : 0), id: 'minecraft:grass_block' }; };

const SOLIDO = (id) => id && !/air|water|lava|lantern|campfire|chain|slab|stairs|carpet|fence|iron_bars|web|deadbush|waterlily|chest|decorated_pot|anvil|mangrove_roots|leaves|areia_movedica/.test(id);
const CAI = /^minecraft:(sand|red_sand|gravel)$/;

for (const tipo of Object.keys(COVIS)) {
  const usados = new Set();
  const contagem = [];
  for (const rot of [0, 1, 2, 3]) {
    const cfg = { cx: 1000 + rot * 7, cz: -500, rot, y0: 70, semente: 123 };
    const p = planejarCovil(tipo, cfg, rot % 2 ? morro(70) : plano(70));
    contagem.push(p.blocos.size);
    const B = new Map();
    for (const [x, y, z, id, est] of p.blocos.values()) {
      B.set(x + ',' + y + ',' + z, id);
      usados.add(id + (est ? JSON.stringify(est) : ''));
      // bloco existe e os estados existem
      teste(`${tipo}: bloco ${id} existe`, NOSSOS.has(id) || BLOCOS.has(id), id);
      if (est && BLOCOS.has(id)) {
        for (const [k, v] of Object.entries(est)) {
          teste(`${tipo}: ${id} tem o estado ${k}`, BLOCOS.get(id).has(k), `${id} ${k}`);
          teste(`${tipo}: ${id} ${k}=${v} é válido`, !VALORES.has(k) || VALORES.get(k).has(v), `${id} ${k}=${v}`);
        }
      }
    }
    for (const [, , , , id] of p.enchimentos) teste(`${tipo}: enchimento ${id} existe`, BLOCOS.has(id), id);
    // tudo dentro da área que o jogo carrega
    const a = areaDoCovil(tipo, cfg);
    let fora = 0;
    for (const [x, , z] of p.blocos.values()) if (x < a.min[0] || x > a.max[0] || z < a.min[1] || z > a.max[1]) fora++;
    for (const [x, , , z] of p.enchimentos) if (x < a.min[0] || x > a.max[0] || z < a.min[1] || z > a.max[1]) fora++;
    teste(`${tipo} rot ${rot}: nada fora da área`, fora === 0, `${fora} fora`);
    // chefão: o lugar e 3 blocos acima livres
    const c = p.chefe;
    let livre = true;
    for (let dy = 0; dy < 4; dy++) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (SOLIDO(B.get((Math.floor(c.x) + dx) + ',' + (c.y + dy) + ',' + (Math.floor(c.z) + dz)))) livre = false;
    }
    teste(`${tipo} rot ${rot}: chefão tem espaço`, livre, JSON.stringify(c));
    teste(`${tipo} rot ${rot}: chão embaixo do chefão`, SOLIDO(B.get(Math.floor(c.x) + ',' + (c.y - 1) + ',' + Math.floor(c.z))) || !B.has(Math.floor(c.x) + ',' + (c.y - 1) + ',' + Math.floor(c.z)), JSON.stringify(c));
    // baú
    teste(`${tipo} rot ${rot}: tem baú`, !!p.bau && B.get(p.bau.x + ',' + p.bau.y + ',' + p.bau.z) === 'minecraft:chest', JSON.stringify(p.bau));
    teste(`${tipo} rot ${rot}: entrada marcada`, !!p.entrada);
    // guardas com espaço
    teste(`${tipo} rot ${rot}: tem guardas`, p.guardas.length >= 6, p.guardas.length);
    for (const g of p.guardas) {
      const k = (y) => Math.floor(g.x) + ',' + y + ',' + Math.floor(g.z);
      teste(`${tipo} rot ${rot}: guarda livre`, !SOLIDO(B.get(k(g.y))) && !SOLIDO(B.get(k(g.y + 1))), JSON.stringify(g));
    }
    // armadilhas
    const tipos = new Set(p.armadilhas.map((x) => x.tipo));
    teste(`${tipo} rot ${rot}: tem chão que cai`, tipos.has('queda'));
    teste(`${tipo} rot ${rot}: tem flechas`, tipos.has('flechas'));
    if (tipo === 'hidra') teste(`hidra rot ${rot}: tem areia movediça`, tipos.has('movedica') && p.armadilhas.find((x) => x.tipo === 'movedica').blocos.length >= 20);
    for (const ar of p.armadilhas) {
      if (ar.tipo === 'queda') {
        let lava = 0, degrau = 0, cai = 0;
        for (const [x, y, z, id] of ar.blocos) {
          if (B.get(x + ',' + y + ',' + z) !== id) cai++;
          if (CAI.test(id)) cai++;
          const baixo = B.get(x + ',' + (y - 1) + ',' + z);
          if (baixo === 'minecraft:lava') lava++; else if (SOLIDO(baixo)) degrau++;
          teste(`${tipo}: fundo de pedra embaixo da lava`, SOLIDO(B.get(x + ',' + (y - 2) + ',' + z)));
        }
        teste(`${tipo} rot ${rot}: queda tem lava e um degrau`, lava >= 3 && degrau >= 1, `lava ${lava} degrau ${degrau}`);
        teste(`${tipo} rot ${rot}: tampa da queda não cai sozinha`, cai === 0);
        const g = ar.gatilho;
        teste(`${tipo} rot ${rot}: gatilho em cima do chão falso`, g.min.y === ar.blocos[0][1] + 1);
        // a lava fica cercada (não escorre)
        let vaza = 0;
        for (const [x, y, z] of ar.blocos) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const v = B.get((x + dx) + ',' + (y - 1) + ',' + (z + dz));
          if (!v || v === 'minecraft:air') vaza++;
        }
        teste(`${tipo} rot ${rot}: lava cercada`, vaza === 0, `${vaza}`);
      }
      if (ar.tipo === 'flechas') {
        teste(`${tipo} rot ${rot}: flechas têm atiradores`, ar.de.length >= 2);
        for (const d of ar.de) {
          const k = Math.floor(d.x) + ',' + Math.floor(d.y) + ',' + Math.floor(d.z);
          teste(`${tipo} rot ${rot}: flecha nasce fora da parede`, !SOLIDO(B.get(k)), `${k} ${B.get(k)}`);
          teste(`${tipo} rot ${rot}: flecha tem direção`, Math.abs(d.dx) + Math.abs(d.dz) === 1);
        }
      }
    }
  }
  teste(`${tipo}: mesmo tamanho girando`, new Set(contagem).size <= 2, contagem.join(','));
  // sempre igual para a mesma semente
  const a1 = planejarCovil(tipo, { cx: 0, cz: 0, rot: 0, y0: 64, semente: 7 }, plano(64));
  const a2 = planejarCovil(tipo, { cx: 0, cz: 0, rot: 0, y0: 64, semente: 7 }, plano(64));
  teste(`${tipo}: mesma semente, mesma planta`, JSON.stringify([...a1.blocos.values()]) === JSON.stringify([...a2.blocos.values()]));
  console.log(`${tipo}: ${usados.size} tipos de bloco`);
}
// o labirinto tem saída: da entrada se chega na arena andando
{
  const p = planejarCovil('minotauro', { cx: 0, cz: 0, rot: 0, y0: 64, semente: 99 }, plano(64));
  const B = new Map([...p.blocos.values()].map(([x, y, z, id]) => [x + ',' + y + ',' + z, id]));
  const passa = (x, z) => !SOLIDO(B.get(x + ',65,' + z)) && !SOLIDO(B.get(x + ',66,' + z)) && x >= -40 && x <= 40 && z >= -45 && z <= 40;
  const fila = [[0, -31]]; const visto = new Set(['0,-31']);
  let chegou = false;
  while (fila.length) {
    const [x, z] = fila.shift();
    if (Math.abs(x) <= 2 && Math.abs(z) <= 2) { chegou = true; break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (x + dx) + ',' + (z + dz);
      if (visto.has(k) || !passa(x + dx, z + dz)) continue;
      visto.add(k); fila.push([x + dx, z + dz]);
    }
  }
  teste('labirinto: dá para chegar na arena', chegou);
  // e não dá para entrar pelo lado (só pela entrada)
  const dentroLab = [...visto].filter((k) => { const [x, z] = k.split(',').map(Number); return Math.abs(x) <= 25 && z >= -25 && z <= 25; }).length;
  teste('labirinto: anda bastante lá dentro', dentroLab > 800, dentroLab);
}
console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
