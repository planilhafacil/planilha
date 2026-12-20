const { chromium } = require('playwright');
(async () => {
  const [,, out, ts] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/video_mobs.html`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  let i = 0; for (const t of ts.split(',')) { await p.evaluate((t) => window.quadro(t), +t); await p.screenshot({ path: `${out}_${i++}.png` }); }
  await b.close();
})();
