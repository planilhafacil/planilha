// Constrói o Templo de Poseidon no mundo de mentirinha (fundo do mar) e salva os blocos visíveis para o visualizador.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { BLOCKS, dim } = mc;
const P = await import('./poseidon.js');
const cx = 0, y = 40, cz = 0;
for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) for (let yy = 41; yy <= 62; yy++) BLOCKS.set(`${x},${yy},${z}`, 'minecraft:water');
const g = P.construirTemploMar(dim, cx, y, cz);
while (!g.next().done) { /* constrói tudo */ }
const id = (x, yy, z) => { const b = BLOCKS.get(`${x},${yy},${z}`); if (b) return b === 'minecraft:air' || b === 'minecraft:water' ? undefined : b; return yy <= 39 ? 'minecraft:sand' : undefined; };
const cheio = (b) => b && !/lantern|conduit|altar|coral/.test(b);
const out = [], tipos = new Map();
for (let x = -26; x <= 26; x++) for (let z = -26; z <= 26; z++) for (let yy = 30; yy <= 60; yy++) {
  const b = id(x, yy, z); if (!b) continue;
  let vis = false;
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!cheio(id(x + dx, yy + dy, z + dz))) { vis = true; break; }
  if (!vis) continue;
  if (!tipos.has(b)) tipos.set(b, tipos.size);
  out.push(x, yy, z, tipos.get(b));
}
fs.writeFileSync(process.argv[2], 'window.MONTE=' + JSON.stringify({ tipos: [...tipos.keys()], b: out, centro: [cx, y, cz], spawn: [0, 63, 0], rot: 0 }) + ';');
console.log('blocos visíveis', out.length / 4, [...tipos.keys()].join(' '));
