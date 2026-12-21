import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, system, advance, LOG, ENTS, dim, Player, BLOCKS, wdyn, TA } = mc;
const MODO = process.argv[2] || 'novo';
if (MODO === 'retomar') Object.assign(wdyn, JSON.parse(fs.readFileSync('estado_meio.json', 'utf8')));
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent() {} }, blockComponentRegistry: { registerCustomComponent() {} } });
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: true });
const tick = async (n) => { for (let i = 0; i < n; i++) { advance(1); await new Promise((r) => setImmediate(r)); } };
let salvouMeio = false;
const t0 = Date.now();
for (let i = 0; i < 20000; i++) {
  await tick(1);
  const m = wdyn['olimpo:monte'] && JSON.parse(wdyn['olimpo:monte']);
  if (MODO === 'novo' && m && m.partesChao && !salvouMeio) { fs.writeFileSync('estado_meio.json', JSON.stringify(wdyn)); salvouMeio = true; }
  if (m && m.estado === 'pronto') { console.log('pronto no tick', i, 'em', Date.now() - t0, 'ms'); break; }
}
const m = JSON.parse(wdyn['olimpo:monte']);
console.log('monte:', m);
console.log('altar:', wdyn['olimpo:altar'], '-> bloco:', BLOCKS.get(Object.values(JSON.parse(wdyn['olimpo:altar'])).join(',')));
console.log('arena:', wdyn['olimpo:arena']);
console.log('áreas carregadas criadas:', TA.criadas, 'máx chunks ao mesmo tempo:', TA.max, 'sobrou área?', world.tickingAreaManager.chunkCount);
console.log('chão apagado?', Object.keys(wdyn).filter((k) => k.startsWith('olimpo:chao')));
const cont = {}; for (const v of BLOCKS.values()) cont[v] = (cont[v] || 0) + 1;
console.log('blocos:', BLOCKS.size, JSON.stringify(cont));
console.log('títulos:', JSON.stringify(LOG.filter((l) => l[0] === 'title').map((l) => l[2] + ' / ' + l[3])));
console.log('progresso:', [...new Set(LOG.filter((l) => l[0] === 'actionbar').map((l) => l[2]))].slice(-3));
console.log('msgs:', LOG.filter((l) => l[0] === 'msg').map((l) => l[2]).filter((t) => /Monte/.test(t)));
console.log('tp:', LOG.filter((l) => l[0] === 'tp'));
const hash = [...BLOCKS.entries()].sort().map((e) => e.join('=')).join(';');
fs.writeFileSync('blocos_' + MODO + '.txt', hash);
// chefão aparece na arena
const altar = JSON.parse(wdyn['olimpo:altar']);
LOG.length = 0;
mc.ItemStack && (p.slots[0] = new mc.ItemStack('olimpo:oferenda_touro'));
p.location = { x: altar.x + 0.5, y: altar.y, z: altar.z - 3 };
const blk = dim.getBlock(altar);
const comps = {};
