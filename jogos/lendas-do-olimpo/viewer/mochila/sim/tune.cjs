const { chromium } = require('playwright');
(async () => {
  const [,, pre, lista] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/sim.html?w=480&h=480`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const qs = JSON.parse(lista); let i = 0;
  for (const q of qs) { await p.evaluate((q) => { window.OV = q.ov ? { [q.main]: q.ov } : undefined; window.OVC = !!q.ov; window.pegar(q.main, q.off); window.quadro(q); }, q); await p.screenshot({ path: `${pre}${i}.png` }); i++; }
  await b.close();
})();
