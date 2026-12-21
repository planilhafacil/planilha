const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 2 });
  for (const i of [1, 2, 3]) { await p.goto(`file://${__dirname}/p${i}.html`); await p.waitForTimeout(400); await p.screenshot({ path: `P${i}.png`, fullPage: true }); } await b.close(); })();
