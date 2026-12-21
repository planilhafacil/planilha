// uso: node fotos.cjs <saida_prefixo> '<json lista de quadros>'
const { chromium } = require('playwright');
(async () => {
  const [,, pre, lista] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const [VW, VH] = (process.env.TAM || '480x480').split('x').map(Number);
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.ESC || 1) });
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/sim.html?w=${VW}&h=${VH}&quirk=${process.env.QUIRK || -24}&fundo=${process.env.FUNDO || ''}`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const qs = JSON.parse(lista.startsWith('@') ? require('fs').readFileSync(lista.slice(1), 'utf8') : lista); let i = 0;
  for (const q of qs) { await p.evaluate((q) => { window.pegar(q.main, q.off); window.quadro(q); }, q); await p.screenshot({ path: `${pre}${i}.png` }); i++; }
  await b.close();
})();
