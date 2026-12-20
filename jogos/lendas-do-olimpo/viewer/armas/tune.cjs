// uso: node tune.cjs <saida.png> <item> <fp 0/1> '<json lista de {rotation,position}>' [cam]
const { chromium } = require('playwright');
const { execSync } = require('child_process');
(async () => {
  const [,, out, item, fp, lista, cam] = process.argv;
  const [VW, VH] = (process.env.TAM || (fp === '1' ? '480x240' : '320x320')).split('x').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: VW, height: VH } });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/sim.html?w=${VW}&h=${VH}`);
  await p.waitForFunction(() => window.ready === true);
  const L = JSON.parse(lista); const fs = [];
  for (let i = 0; i < L.length; i++) {
    await p.evaluate(([item, ov, fp, i, cam]) => { window.OV = ov ? { [item]: ov } : null; window.pegar(item); window.quadro({ fp: +fp, tag: String(i), cam: cam ? JSON.parse(cam) : undefined, fov: 70 }); }, [item, L[i], fp, i, cam]);
    const f = `${__dirname}/tmp_tn_${i}.png`; await p.screenshot({ path: f }); fs.push(f);
  }
  await b.close();
  const cols = Math.min(4, fs.length);
  execSync(`python3 ${__dirname}/mosaico.py ${out} ${cols} ${fs.join(' ')}`);
})();
