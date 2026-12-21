// Constrói o Templo do Submundo no mundo de mentirinha e salva os blocos visíveis para o visualizador.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, advance, ENTS, dim, Player, BLOCKS } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
// um lago de lava perto, como no Nether
for (let x = 14; x <= 30; x++) for (let z = -8; z <= 8; z++) if (Math.hypot(x - 22, z) < 7) BLOCKS.set(`${x},64,${z}`, 'minecraft:lava');
dim.id = 'minecraft:nether';
world.afterEvents.playerDimensionChange.fire({ player: p, toDimension: dim });
for (let i = 0; i < 400; i++) advance(1);
const t = JSON.parse(world.getDynamicProperty('olimpo:templo_submundo'));
const id = (x, y, z) => { const b = BLOCKS.get(`${x},${y},${z}`); if (b) return b === 'minecraft:air' ? undefined : b; return y <= 64 ? 'minecraft:netherrack' : undefined; };
const cheio = (b) => b && !/lantern|campfire|chain|altar|lava/.test(b);
const out = [], tipos = new Map();
const X1 = Math.min(t.x, 0) - 16, X2 = Math.max(t.x, 0) + 16, Z1 = Math.min(t.z, 0) - 16, Z2 = Math.max(t.z, 0) + 16;
for (let x = X1; x <= X2; x++) for (let z = Z1; z <= Z2; z++) for (let y = 55; y <= 80; y++) {
  const b = id(x, y, z); if (!b) continue;
  let vis = false;
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!cheio(id(x + dx, y + dy, z + dz))) { vis = true; break; }
  if (!vis) continue;
  const k = b === 'minecraft:soul_lantern' && y > t.y + 4 ? b + '|{"hanging":true}' : b;
  if (!tipos.has(k)) tipos.set(k, tipos.size);
  out.push(x, y, z, tipos.get(k));
}
fs.writeFileSync(process.argv[2], 'window.MONTE=' + JSON.stringify({ tipos: [...tipos.keys()], b: out, centro: [t.x, t.y - 2, t.z], spawn: [0, 65, 0], rot: 0 }) + ';');
console.log('templo em', t, 'blocos visíveis', out.length / 4, [...tipos.keys()].join(' '));
