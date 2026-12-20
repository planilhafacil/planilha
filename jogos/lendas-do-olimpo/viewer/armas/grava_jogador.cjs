// Parte do jogador na prévia da Parte 2: armas e relíquias 3D na mão (1ª e 3ª pessoa).
// uso: node grava_jogador.cjs <pasta> <fps> [só_um_tempo]
const { chromium } = require('playwright');
const fs = require('fs');
const NOMES = {
  espada_bronze: 'Espada de Bronze', espada_fogo: 'Espada de Fogo', espada_gelo: 'Espada de Gelo', espada_raio: 'Espada do Raio',
  espada_veneno: 'Espada de Veneno', lanca_bronze: 'Lança de Bronze', machado_duplo: 'Machado Duplo do Minotauro',
  martelo_ciclope: 'Martelo do Ciclope', foice_cronos: 'Foice de Cronos', bidente_hades: 'Bidente de Hades',
  tridente_poseidon: 'Tridente de Poseidon', raio_mestre: 'Raio Mestre', egide: 'Escudo Égide',
};
const DEUS = { zeus: 'Zeus', poseidon: 'Poseidon', ares: 'Ares', atena: 'Atena', hermes: 'Hermes', artemis: 'Ártemis', apolo: 'Apolo', hades: 'Hades' };
const S = [];
const seg = (o) => { S.push(o); return o; };
// 1) de fora, andando, com espada e Égide
seg({ dur: 3.2, fp: 0, main: 'espada_fogo', off: 'egide', anda: 1, orbita: [-50, 30], tit: 'Você também segura armas de verdade',
  sub: 'Todas as armas e relíquias do Olimpo agora aparecem em 3D na sua mão. A Égide vai na mão esquerda, como o escudo do jogo.' });
// 2) 1ª pessoa: cada arma com um golpe
for (const it of ['espada_bronze', 'espada_fogo', 'espada_gelo', 'espada_raio', 'espada_veneno', 'lanca_bronze', 'machado_duplo',
  'martelo_ciclope', 'foice_cronos', 'bidente_hades', 'tridente_poseidon', 'raio_mestre']) {
  seg({ dur: 1.6, fp: 1, main: it, golpe: 0.7, tag: 'SUA VISÃO', tit: NOMES[it], sub: 'Do jeito que você vê na tela: parada, respirando e dando um golpe.' });
}
// 3) 1ª pessoa: relíquias
for (const d of Object.keys(DEUS)) {
  seg({ dur: 1.1, fp: 1, main: 'reliquia_' + d, tag: 'SUA VISÃO', tit: 'Relíquia de ' + DEUS[d], sub: 'Medalhão de ouro seguro pela argola, com o símbolo do deus virado para você.' });
}
// 4) de fora: cada uma andando
for (const it of ['espada_raio', 'lanca_bronze', 'machado_duplo', 'martelo_ciclope', 'foice_cronos', 'bidente_hades', 'tridente_poseidon', 'raio_mestre']) {
  seg({ dur: 1.4, fp: 0, main: it, off: 'egide', anda: 1, orbita: [-35, -10], golpe: 0.8, tag: 'DE FORA', tit: NOMES[it], sub: 'Como os outros jogadores veem você andando e atacando.' });
}
seg({ dur: 2.2, fp: 0, main: 'reliquia_zeus', off: 'egide', orbita: [-60, 40], tag: 'DE FORA', tit: 'Relíquia na mão', sub: 'O medalhão aparece na mão; a Égide de lado no braço, com a Górgona virada para fora.' });
let TOTAL = 0; for (const s of S) { s.ini = TOTAL; TOTAL += s.dur; }
function estado(T) {
  let k = 0; while (k < S.length - 1 && T >= S[k].ini + S[k].dur) k++;
  const s = S[k], t = T - s.ini, u = t / s.dur;
  const atk = s.golpe !== undefined && t >= s.golpe && t < s.golpe + 0.3 ? (t - s.golpe) / 0.3 : -1;
  const q = { main: s.main, off: s.off, fp: s.fp, t: T, atk, anda: s.anda, tag: s.tag || 'VOCÊ', tit: s.tit, sub: s.sub, fov: 70 };
  if (!s.fp) {
    const [a0, a1] = s.orbita || [-40, -40], a = (a0 + (a1 - a0) * u) * Math.PI / 180, r = 62;
    q.cam = [Math.sin(a) * r, 30, -Math.cos(a) * r, 0, 15, 0, 40];
  }
  return q;
}
(async () => {
  const [,, pasta, fps, so] = process.argv;
  fs.mkdirSync(pasta, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`file://${__dirname}/sim.html?w=960&h=540&quirk=-24`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const ts = so ? so.split(',').map(Number) : Array.from({ length: Math.floor(TOTAL * fps) }, (_, i) => i / fps);
  console.log('total', TOTAL.toFixed(2), 'quadros', ts.length);
  let i = 0, ult = '';
  for (const T of ts) {
    const q = estado(T);
    const chave = q.main + '|' + q.off;
    await p.evaluate(([q, troca]) => { if (troca) window.pegar(q.main, q.off); window.quadro(q); }, [q, chave !== ult]);
    ult = chave;
    await p.screenshot({ path: `${pasta}/q${String(i).padStart(5, '0')}.png` });
    i++;
  }
  await b.close();
})();
