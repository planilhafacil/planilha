// uso: node grava.cjs <pasta> <fps> [t1,t2,...]  (sem lista: grava tudo)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [,, pasta, fps, lista] = process.argv;
  fs.mkdirSync(pasta, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 720, height: 720 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/player.html`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const total = await p.evaluate(() => window.TOTAL);
  const ts = lista ? lista.split(',').map(Number) : Array.from({ length: Math.floor(total * fps) }, (_, i) => i / fps);
  console.log('total', total.toFixed(2), 's, quadros', ts.length);
  let i = 0;
  for (const t of ts) {
    await p.evaluate((t) => window.quadro(t), t);
    await p.screenshot({ path: `${pasta}/q${String(i).padStart(5, '0')}.png` });
    i++;
  }
  await b.close();
})();
