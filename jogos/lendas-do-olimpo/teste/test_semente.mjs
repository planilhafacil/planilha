import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, BLOCKS, wdyn, ItemStack } = mc;
// mundo antigo: já tem a ruína
wdyn['olimpo:altar'] = JSON.stringify({ x: 15, y: 65, z: 0 });
const comps = {};
wdyn['olimpo:vila:0,0'] = JSON.stringify({ t: 'plebeus', est: 'pronta', cx: 96, cz: 0, y0: 64, g: 1, achados: [] });   // vila grega do lado de +x
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent(n, c) { comps[n] = c; } }, blockComponentRegistry: { registerCustomComponent() {} } });
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: true });
const tick = async (n) => { for (let i = 0; i < n; i++) { advance(1); await new Promise((r) => setImmediate(r)); } };
await tick(400);
const msgs = () => { const m = LOG.filter((l) => ['msg', 'title', 'actionbar'].includes(l[0])).map((l) => l[2] + (l[3] ? ' / ' + l[3] : '')); LOG.length = 0; return m; };
console.log('monte criado sozinho no mundo antigo?', !!wdyn['olimpo:monte']);
console.log('aviso:', msgs().filter((t) => /Semente/.test(t)));
// usa a semente olhando para -x
p.slots[0] = new ItemStack('olimpo:semente_olimpo', 2);
const usar = () => comps['olimpo:semente'].onUse({ source: p, itemStack: p.slots[0] });
p.view = { x: 1, y: 0, z: 0.1 }; msgs(); usar(); await tick(2); usar(); await tick(2);
if (!msgs().some((m) => /vila grega nessa direção/.test(m)) || p.slots[0].amount !== 2 || wdyn['olimpo:monte']) { console.log('FALHOU: o Monte não pode nascer em cima da vila'); process.exitCode = 1; } else console.log('para o lado da vila: não deixa, e não gasta a semente');
p.view = { x: -1, y: 0, z: 0.1 };
usar(); await tick(2);
console.log('1º uso:', msgs(), 'sementes:', p.slots[0]?.amount);
await tick(250); usar(); await tick(2);
console.log('depois de 12 s (deve pedir de novo):', msgs().length > 0, 'sementes:', p.slots[0]?.amount);
usar(); await tick(2);
console.log('confirmou; sementes:', p.slots[0]?.amount);
for (let i = 0; i < 6000; i++) { await tick(1); const m = wdyn['olimpo:monte'] && JSON.parse(wdyn['olimpo:monte']); if (m && m.estado === 'pronto') break; }
const m = JSON.parse(wdyn['olimpo:monte']);
console.log('monte:', JSON.stringify(m));
console.log('altar novo:', wdyn['olimpo:altar'], '->', BLOCKS.get(Object.values(JSON.parse(wdyn['olimpo:altar'])).join(',')));
console.log('final:', msgs().filter((t) => /surgiu/.test(t)).slice(0, 2));
usar(); await tick(2);
console.log('usar de novo:', msgs(), 'sementes:', p.slots[0]?.amount);
