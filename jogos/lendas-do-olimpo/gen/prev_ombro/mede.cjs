// mede a altura mais baixa do martelo (cabeça e cabo) em cada movimento: o chão é y = 0
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/ombro.html`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const out = {};
    for (const id of ['ciclope_antes', 'ciclope']) {
      const M = build(id); const g = new THREE.Group(); g.add(M.root);
      const v = new THREE.Vector3();
      const minY = () => {
        g.updateMatrixWorld(true); let m = 1e9;
        M.bones.martelo.traverse((o) => { if (!o.isMesh) return; const pos = o.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); m = Math.min(m, v.y); } });
        return m;
      };
      const ns = 'animation.olimpo.' + id + '.';
      out[id] = {};
      for (const nome of ['golpe', 'combo', 'pisao', 'investida', 'carga', 'recupera', 'arremesso', 'furia', 'tonto_curto']) {
        const a = M.anims[ns + nome]; const len = a.animation_length || 1; let pior = [1e9, 0];
        for (let t = 0; t <= len + 1e-6; t += 0.02) { pose(M, 0, [[nome, t]], [], {}); const y = minY(); if (y < pior[0]) pior = [y, t]; }
        out[id][nome] = pior.map((x) => +x.toFixed(2));
      }
      pose(M, 0, [], [], {}); out[id].parado = +minY().toFixed(2);
    }
    return out;
  });
  for (const nome of Object.keys(r.ciclope)) console.log(nome.padEnd(12), 'antes', JSON.stringify(r.ciclope_antes[nome]).padEnd(16), 'agora', JSON.stringify(r.ciclope[nome]));
  await b.close();
})();
