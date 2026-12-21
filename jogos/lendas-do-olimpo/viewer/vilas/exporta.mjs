import { VILAS } from '../../gen/vilas/plantas.js'; import fs from 'node:fs';
const T = new Set();
for (const [n, f] of Object.entries(VILAS)) { const P = f(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ymax = 0; const tipos = new Map(), b = [];
  for (const [k, v] of P.b) { const [x, y, z] = k.split(',').map(Number); if (![x, y, z].every(Number.isInteger)) throw Error('quebrado ' + k + v.id); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); ymax = Math.max(ymax, y); const t = JSON.stringify(v); if (!tipos.has(t)) tipos.set(t, tipos.size); b.push(x, y, z, tipos.get(t)); T.add(v.id); }
  fs.writeFileSync(`dados_${n}.js`, 'window.VILA=' + JSON.stringify({ nome: n, tipos: [...tipos.keys()].map((t) => JSON.parse(t)), b, gente: P.gente, baus: P.baus }) + ';'); console.log(n, P.b.size, 'blocos', x0, x1, z0, z1, 'alto', ymax, 'gente', P.gente.length, 'baús', P.baus.map((q) => q.onde).join(' | ')); }
console.log([...T].sort().join(' '));
