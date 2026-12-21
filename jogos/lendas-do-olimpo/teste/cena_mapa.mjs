// Monta 3 cenas de exemplo (superfície, caverna, Nether) e guarda as duas camadas do mapa de cada uma ({mapa, fundo}).
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { ENTS, dim, Player, Entity, BLOCKS, wdyn, world } = mc;
const mapa = await import('./mapa.js');
const B = (x, y, z, id) => BLOCKS.set(`${x},${y},${z}`, id);
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
const mk = (id, x, z, fam, y = 65) => { const e = new Entity(id, { x, y, z }, dim); e.families = fam; ENTS.push(e); return e; };
const saida = {};

// 1) superfície: rio, praia, floresta, morro, caminho, casa, monstros, chefão, Pégaso, amigo, Monte a nordeste
for (let z = -30; z <= 30; z++) {
  const meio = 12 + Math.round(3 * Math.sin(z / 6));
  for (let x = meio - 4; x <= meio + 4; x++) { const fundo = Math.abs(x - meio) <= 2 ? 58 : 62; for (let y = fundo; y <= 64; y++) B(x, y, z, 'minecraft:water'); }
  for (const x of [meio - 6, meio - 5, meio + 5, meio + 6]) B(x, 64, z, 'minecraft:sand');
}
for (let x = -26; x <= -6; x++) for (let z = -26; z <= -8; z++) if ((x * 7 + z * 13) % 5 !== 0) { const f = x < -16 ? 'minecraft:spruce_leaves' : z > -14 ? 'minecraft:birch_leaves' : 'minecraft:oak_leaves'; for (let y = 65; y <= 69; y++) B(x, y, z, y >= 68 ? f : 'minecraft:oak_log'); }
for (let x = 14; x <= 26; x++) for (let z = -26; z <= -14; z++) if (Math.hypot(x - 20, z - 20) < 6 && (x + z) % 4 !== 0) for (let y = 65; y <= 68; y++) B(x, y, z, y === 68 ? 'minecraft:cherry_leaves' : 'minecraft:cherry_log');
for (let x = -6; x <= 4; x++) for (let z = -28; z <= -16; z++) { const h = 64 + Math.max(0, 6 - Math.round(Math.hypot(x + 1, z + 22) / 1.3)); for (let y = 65; y <= h; y++) B(x, y, z, y === h && h > 66 ? 'minecraft:snow_layer' : 'minecraft:stone'); }
for (let x = -26; x <= 6; x++) B(x, 64, 4, 'minecraft:dirt_path');
for (let x = -14; x <= -8; x++) for (let z = 8; z <= 14; z++) for (let y = 65; y <= 68; y++) B(x, y, z, y === 68 ? 'minecraft:oak_planks' : 'minecraft:cobblestone');
for (let x = 22; x <= 26; x++) for (let z = 14; z <= 22; z++) B(x, 64, z, 'minecraft:farmland');
mk('minecraft:zombie', -2.5, 14.5, ['zombie', 'monster']); mk('minecraft:skeleton', 18.5, -17.5, ['skeleton', 'monster']); mk('minecraft:spider', 5.5, 22.5, ['spider', 'monster']);
mk('olimpo:minotauro', -20.5, 20.5, ['minotauro', 'olimpo_chefe', 'monster']);
mk('olimpo:pegaso', 6.5, -6.5, ['pegaso', 'olimpo_montaria']);
const amigo = new Player('Amigo', { x: -5.5, y: 65, z: 3.5 }, dim); ENTS.push(amigo);
wdyn['olimpo:monte'] = JSON.stringify({ cx: 260, cz: -310 });
wdyn['olimpo:templo_mar'] = JSON.stringify({ x: 19, y: 60, z: 13 }); // Templo do Mar perto, no rio
wdyn['olimpo:templo_submundo'] = JSON.stringify({ x: -400, y: 70, z: 900 });
world.hora = 6000;
p.setRotation({ x: 0, y: -135 }); // olhando para nordeste
saida.superficie = mapa.montarCamadas(p, 1); for (let i = 2; i < 6; i++) saida.superficie = mapa.montarCamadas(p, i);

// 2) caverna: túneis cavados numa pedra cheia, com lava e água
for (const e of [...ENTS]) if (e !== p) e.remove();
BLOCKS.clear(); delete wdyn['olimpo:monte'];
p.location = { x: 0.5, y: 105, z: 0.5 };
for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) for (let y = 100; y <= 111; y++) B(x, y, z, (x * x + z * 3) % 23 === 0 ? 'minecraft:iron_ore' : 'minecraft:stone');
const cava = (x, z) => { for (let y = 104; y <= 107; y++) BLOCKS.set(`${x},${y},${z}`, 'minecraft:air'); };
for (let t = -30; t <= 30; t++) { for (let w = -2; w <= 2; w++) { cava(t, Math.round(4 * Math.sin(t / 7)) + w); cava(Math.round(5 * Math.cos(t / 9)) + w - 6, t); } }
for (let x = 8; x <= 20; x++) for (let z = 8; z <= 18; z++) if (Math.hypot(x - 14, z - 13) < 6) { cava(x, z); for (let y = 100; y <= 103; y++) B(x, y, z, 'minecraft:lava'); }
for (let x = -20; x <= -12; x++) for (let z = -16; z <= -10; z++) { cava(x, z); B(x, 103, z, 'minecraft:water'); }
mk('minecraft:creeper', 9.5, 2.5, ['creeper', 'monster'], 105); mk('minecraft:zombie', -6.5, -14.5, ['zombie', 'monster'], 105);
world.hora = 18000; // de noite
p.setRotation({ x: 0, y: 90 });
saida.caverna = mapa.montarCamadas(p, 100); for (let i = 101; i < 105; i++) saida.caverna = mapa.montarCamadas(p, i);

// 3) Nether: netherrack, lago de lava, vale de areia das almas, floresta carmesim, Cérbero
for (const e of [...ENTS]) if (e !== p) e.remove();
BLOCKS.clear();
dim.id = 'minecraft:nether';
p.location = { x: 0.5, y: 70, z: 0.5 };
for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) {
  const parede = Math.sin(x / 5) + Math.cos(z / 4) > 1.1;
  for (let y = 60; y <= 90; y++) B(x, y, z, y <= 68 || y >= 85 || parede ? 'minecraft:netherrack' : 'minecraft:air');
  if (x > 8 && z > 6 && Math.hypot(x - 18, z - 18) < 10) { for (let y = 69; y <= 90; y++) if (y < 85) BLOCKS.set(`${x},${y},${z}`, 'minecraft:air'); B(x, 66, z, 'minecraft:lava'); B(x, 67, z, 'minecraft:air'); B(x, 68, z, 'minecraft:air'); }
  if (x < -6 && z > 4) B(x, 68, z, 'minecraft:soul_sand');
  if (x < -4 && z < -6) B(x, 68, z, 'minecraft:crimson_nylium');
}
mk('olimpo:cerbero', -14.5, 14.5, ['cerbero', 'olimpo_chefe', 'monster'], 69); mk('minecraft:ghast', 16.5, 18.5, ['ghast', 'monster'], 75);
p.setRotation({ x: 0, y: 0 });
saida.nether = mapa.montarCamadas(p, 200); for (let i = 201; i < 205; i++) saida.nether = mapa.montarCamadas(p, i);
fs.writeFileSync(process.argv[2], JSON.stringify(saida));
console.log(Object.keys(saida).map((k) => k + ' ' + saida[k].mapa.length + '+' + saida[k].fundo.length).join(', '));
process.exit(0);
