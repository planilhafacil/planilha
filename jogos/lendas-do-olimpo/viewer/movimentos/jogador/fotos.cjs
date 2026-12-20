// uso: node fotos.cjs lista.json pasta  (lista: [{nome, q:{...}}])
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [,, lista, pasta] = process.argv;
  const L = JSON.parse(fs.readFileSync(lista, 'utf8'));
  fs.mkdirSync(pasta, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
  await p.goto(`file://${__dirname}/sim_mov.html?w=960&h=540`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  let ult = '';
  for (const it of L) {
    const k = (it.q.main || '') + '|' + (it.q.off || '');
    await p.evaluate(([q, troca]) => { if (troca) window.pegar(q.main, q.off); window.quadro(q); }, [it.q, k !== ult]);
    ult = k;
    await p.screenshot({ path: `${pasta}/${it.nome}.png` });
  }
  await b.close();
})();
