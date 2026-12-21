const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 1 });
  for (const q of process.argv.slice(2)) {
    await p.goto('file://' + path.resolve(__dirname, 'hud.html') + '?q=' + q);
    await p.waitForFunction(() => window.ready === true);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.resolve(__dirname, `h_${q}.png`) });
    console.log('ok', q);
  }
  await b.close();
})();
