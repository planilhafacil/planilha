// Constrói o Coliseu (Arena com ondas) no mundo de mentirinha e salva os blocos visíveis para o visualizador.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { BLOCKS, dim } = mc;
// guarda o estado das escadas/alçapões junto com o nome (o visualizador usa "id|json")
dim.setBlockPermutation = (l, p) => { BLOCKS.set(`${Math.floor(l.x)},${Math.floor(l.y)},${Math.floor(l.z)}`, p.st ? `${p.id}|${JSON.stringify(p.st)}` : p.id); };
const A = await import('./arena.js');
const cx = 0, y = 64, cz = 0;
const g = A.construirColiseu(dim, cx, y, cz);
while (!g.next().done) { /* constrói tudo */ }
const id = (x, yy, z) => { const b = BLOCKS.get(`${x},${yy},${z}`); if (b) return b === 'minecraft:air' ? undefined : b; return yy <= 64 && yy >= 58 ? 'minecraft:grass_block' : undefined; };
const cheio = (b) => b && !/lantern|campfire|fence|wall|bars|stairs|trapdoor|grate|altar/.test(b);
const out = [], tipos = new Map();
for (let x = -70; x <= 70; x++) for (let z = -60; z <= 60; z++) for (let yy = 58; yy <= 92; yy++) {
  const b = id(x, yy, z); if (!b) continue;
  let vis = false;
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!cheio(id(x + dx, yy + dy, z + dz))) { vis = true; break; }
  if (!vis) continue;
  if (!tipos.has(b)) tipos.set(b, tipos.size);
  out.push(x, yy, z, tipos.get(b));
}
const plateia = A.lugaresPlateia(60).map((p) => [p.x, y + p.y, p.z]);
fs.writeFileSync(process.argv[2], 'window.MONTE=' + JSON.stringify({ tipos: [...tipos.keys()], b: out, centro: [cx, y, cz], spawn: [0, 65, 0], rot: 0, plateia, armadilhas: A.armadilhas(), celas: A.celas(), altar: A.ALTAR_ARENA, placar: A.PLACAR }) + ';');
console.log('blocos visíveis', out.length / 4, [...tipos.keys()].map((t) => t.split('|')[0]).filter((v, i, a) => a.indexOf(v) === i).join(' '));
