// Tira as fotos da prévia da Mochila (uso: node fotos.cjs cena1 cena2 ...)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 1 });
  for (const arg of process.argv.slice(2)) {
    await p.goto('file://' + path.resolve(__dirname, 'mochila.html') + '?cena=' + arg);
    await p.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
    await p.screenshot({ path: path.resolve(__dirname, `f_${arg.replace(/[&=]/g, '_')}.png`) });
    console.log('ok', arg);
  }
  await b.close();
})();
