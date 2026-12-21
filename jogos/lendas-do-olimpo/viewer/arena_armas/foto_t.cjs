// uso: node foto.cjs <pagina.html?params> <saida.png> [w] [h]
const { chromium } = require('playwright');
(async () => {
  const [,, pag, out, w = 1600, h = 900] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/${pag}`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  await p.screenshot({ path: out, omitBackground: true });
  await b.close();
})();
