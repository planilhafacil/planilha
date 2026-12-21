// uso: node grava_covis.cjs <pasta> <fps>   (grava todos os quadros da prévia dos chefões dos covis)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [,, pasta, fps] = process.argv;
  fs.mkdirSync(pasta, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/ombro.html`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const total = await p.evaluate(() => window.TOTAL);
  const n = Math.floor(total * fps);
  console.log('total', total.toFixed(2), 's, quadros', n);
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => window.quadro(t), i / fps);
    await p.screenshot({ path: `${pasta}/q${String(i).padStart(5, '0')}.png` });
  }
  await b.close();
})();
