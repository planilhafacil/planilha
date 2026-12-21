// Tira as fotos do Coliseu no visualizador (uso: node fotos.cjs vista1 vista2 ...)
const { chromium } = require('playwright');
require('fs').mkdirSync(__dirname + '/fotos_arena', { recursive: true });
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const html = 'file://' + path.resolve(__dirname, 'coliseu.html');
  for (const arg of process.argv.slice(2)) {
    const [vista, extra] = arg.split('+');
    await p.goto(html + '?vista=' + vista + (extra ? '&' + extra : ''));
    await p.waitForFunction(() => window.ready === true, null, { timeout: 180000 });
    await p.screenshot({ path: path.resolve(__dirname, `fotos_arena/v_${arg.replace(/[+&=]/g, '_')}.png`) });
    console.log('ok', arg);
  }
  await b.close();
})();
