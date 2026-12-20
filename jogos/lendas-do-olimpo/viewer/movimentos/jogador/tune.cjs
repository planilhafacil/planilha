// Ajuste de poses: cada pose (ossos -> rotação somada) vista de 3 lados, só o lado "DEPOIS".
// uso: node tune.cjs poses.json saida.png
const { chromium } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
(async () => {
  const [,, arq, saida] = process.argv;
  const L = JSON.parse(fs.readFileSync(arq, 'utf8'));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/sim_mov.html?w=960&h=540`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const cams = { frente: [-50, 28, -62, 0, 15, 0, 40], lado: [75, 24, -8, 0, 15, 0, 40], cima: [30, 80, -50, 0, 12, 0, 40] };
  const fotos = [];
  let i = 0;
  for (const it of L) {
    for (const [cn, cam] of Object.entries(it.cams ? Object.fromEntries(Object.entries(cams).filter(([k]) => it.cams.includes(k))) : cams)) {
      const f = `${__dirname}/tt/${String(i).padStart(3, '0')}_${it.nome}_${cn}.png`;
      fs.mkdirSync(require('path').dirname(f), { recursive: true });
      await p.evaluate(([it, cam]) => {
        const bones = {};
        for (const [k, v] of Object.entries(it.bones || {})) bones[k] = k.endsWith('_pos') ? { position: v } : { rotation: v };
        const bb = {};
        for (const [k, v] of Object.entries(bones)) { const n = k.replace(/_pos$/, ''); bb[n] = Object.assign(bb[n] || {}, v); }
        window.MOV['animation.olimpo.jogador.__t'] = { loop: true, bones: bb };
        window.pegar(it.main, it.off);
        window.quadro({ fp: it.fp || 0, t: 5, vel: 0, main: it.main, off: it.off, cam, atk: it.atk, novos: it.anim ? [[it.anim, it.at || 0, 1]] : [['__t', 0, 1]], tit: it.nome });
      }, [it, cam]);
      await p.screenshot({ path: f, clip: { x: 480, y: 0, width: 480, height: 540 } });
      fotos.push(f); i++;
    }
  }
  await b.close();
  fs.writeFileSync(__dirname + '/tt/lista.txt', fotos.join('\n'));
  execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
fs = open('${__dirname}/tt/lista.txt').read().split()
ims = [Image.open(f).convert('RGB') for f in fs]
w, h = ims[0].size
cols = 8
rows = (len(ims) + cols - 1) // cols
out = Image.new('RGB', (w * cols, h * rows))
d = ImageDraw.Draw(out)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * w, (i // cols) * h
    out.paste(im, (x, y)); d.text((x + 3, y + 3), f.split('/')[-1][4:-4], fill='black')
out.save('${saida}')
`]);
})();
