const { chromium } = require('playwright');
(async () => {
  const [,, out, query, cols, cw, ch, n] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: cols * cw, height: Math.ceil(n / cols) * ch }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto(`file://${__dirname}/viewer_mov.html?${query}&cols=${cols}&cw=${cw}&ch=${ch}`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  await p.screenshot({ path: out });
  await b.close();
})();
