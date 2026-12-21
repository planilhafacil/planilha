const { chromium } = require('playwright');
require('fs').mkdirSync(__dirname + '/fotos_arena', { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  for (const c of ['altar', 'onda', 'chefe', 'vitoria']) {
    await p.goto(`file://${__dirname}/arena_hud.html?cena=${c}`); await p.waitForTimeout(400);
    await p.screenshot({ path: `${__dirname}/fotos_arena/hud_${c}.png` });
  }
  const q = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await q.goto(`file://${__dirname}/fotos_arena/ondas.html`); await q.waitForTimeout(300);
  await q.screenshot({ path: `${__dirname}/fotos_arena/ondas.png`, fullPage: true });
  await b.close();
})();
