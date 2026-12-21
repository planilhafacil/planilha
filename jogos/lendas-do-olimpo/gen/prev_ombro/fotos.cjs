// uso: node fotos.cjs <pasta> t1,t2,...   (tira uma foto da prévia em cada tempo)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [,, pasta, lista] = process.argv;
  fs.mkdirSync(pasta, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/ombro.html`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  console.log('total', await p.evaluate(() => window.TOTAL));
  for (const t of lista.split(',').map(Number)) {
    await p.evaluate((t) => window.quadro(t), t);
    await p.screenshot({ path: `${pasta}/f_${t.toFixed(2)}.png` });
  }
  await b.close();
})();
