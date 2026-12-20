// Constrói o Templo de Zeus no mundo de mentirinha (ilha do End) e salva os blocos visíveis para o visualizador.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { BLOCKS, dim } = mc;
const Z = await import('./zeus.js');
const cx = 0, y = 64, cz = 0;
// a ilha: pedra do End até y=64 num círculo; fora disso, vazio
const C = Z.CENTRO_TEMPLO;
const ilha = (x, z) => Math.hypot(x + C.x, z + C.z) < 70;
const g = Z.construirTemploCeu(dim, cx, y, cz);
while (!g.next().done) { /* constrói tudo */ }
// as torres (já de mármore) em volta, na mesma conta do jogo
for (const t of Z.torresDoEnd()) {
  const tx = t.x - C.x, tz = t.z - C.z;
  if (Math.hypot(tx, tz) > 62) continue;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    if (dx * dx + dz * dz > 10) continue;
    for (let yy = 65; yy <= 95; yy++) BLOCKS.set(`${tx + dx},${yy},${tz + dz}`, 'minecraft:quartz_pillar');
  }
}
const id = (x, yy, z) => { const b = BLOCKS.get(`${x},${yy},${z}`); if (b) return b === 'minecraft:air' ? undefined : b; return yy <= 64 && yy >= 50 && ilha(x, z) ? 'minecraft:end_stone' : undefined; };
const cheio = (b) => b && !/glowstone|altar|nuvem|lightning_rod/.test(b);
const out = [], tipos = new Map();
for (let x = -60; x <= 60; x++) for (let z = -60; z <= 60; z++) for (let yy = 50; yy <= 96; yy++) {
  const b = id(x, yy, z); if (!b) continue;
  let vis = false;
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!cheio(id(x + dx, yy + dy, z + dz))) { vis = true; break; }
  if (!vis) continue;
  if (!tipos.has(b)) tipos.set(b, tipos.size);
  out.push(x, yy, z, tipos.get(b));
}
fs.writeFileSync(process.argv[2], 'window.MONTE=' + JSON.stringify({ tipos: [...tipos.keys()], b: out, centro: [cx, y, cz], spawn: [0, 65, 0], rot: 0 }) + ';');
console.log('blocos visíveis', out.length / 4, [...tipos.keys()].join(' '));
