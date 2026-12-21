const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1640, height: 720 }, deviceScaleFactor: 1 });
  for (const c of ['1', '2', '2b', '3']) {
    await p.goto(`file://${__dirname}/missoes.html?cena=${c}`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${__dirname}/cena_${c}.png` });
  }
  await b.close();
})();
