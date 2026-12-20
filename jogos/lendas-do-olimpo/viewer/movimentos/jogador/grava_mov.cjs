// Prévia da Parte 3 (movimentos do jogador): antes (Minecraft) x depois (com os movimentos novos), lado a lado.
// uso: node grava_mov.cjs <pasta> <fps> [só_estes_tempos]
const { chromium } = require('playwright');
const fs = require('fs');
const LAT = 0.05; // o nosso movimento chega ~1 tick depois do toque (vai pelo script)
const DUR = {}; // duração de cada animação nova (lida do data_mov.js)
const src = fs.readFileSync(__dirname + '/data_mov.js', 'utf8');
const MOV = JSON.parse(src.slice(src.indexOf('=') + 1, src.indexOf(';window.COMBO')));
for (const [k, v] of Object.entries(MOV)) DUR[k.replace('animation.olimpo.jogador.', '')] = v.loop === false ? (v.animation_length || 1) : null;
const CTL = (n) => (n.endsWith('_fp') ? 'fp' : ['pulo', 'queda', 'pouso_leve', 'pouso_forte', 'mergulho', 'pancada'].includes(n) ? 'corpo' : n === 'corrida' ? 'corrida' : 'golpe');

// ---------------------------------------------------------------- física (por tick, como o Minecraft)
function trajeto(y0, v0) {
  const ys = [y0]; let y = y0, v = v0;
  for (let i = 0; i < 200; i++) { y += v; v = (v - 0.08) * 0.98; if (y <= 0) { ys.push(0); break; } ys.push(y); }
  return ys; // altura em cada tick até tocar o chão
}
const naTraj = (ys, t) => { const k = t * 20; const i = Math.floor(k); if (i >= ys.length - 1) return { y: 0, fim: true }; const u = k - i; return { y: ys[i] + (ys[i + 1] - ys[i]) * u, fim: false }; };

// ---------------------------------------------------------------- roteiro
const CAM = [-46, 26, -52, 0, 15, 0, 40];
const S = [];
const seg = (o) => S.push(o);
const combo = (nomes, ts, extra = {}) => ({ golpes: ts.map((t, i) => [t, nomes[i]]), ...extra });
seg({ dur: 5, main: 'espada_bronze', vel: 0.86, orbita: [-75, -30], tit: 'Andar',
  sub: 'Passada mais curta e firme, os pés ficam no chão e o quadril e os ombros giram, como gente de verdade.' });
seg({ dur: 3, main: 'espada_bronze', vel: 0, orbita: [-30, -50], tit: 'Parado', sub: 'Respira e passa o peso de um pé para o outro, bem de leve.' });
seg({ dur: 5, main: 'espada_bronze', vel: 1.0, corre: true, orbita: [-80, -55], tit: 'Correr',
  sub: 'Inclina o corpo para a frente, os braços trabalham mais e a cabeça continua olhando para a frente.' });
seg({ dur: 4, main: 'machado_duplo', vel: 0.86, orbita: [-40, -15], tit: 'Andar com arma pesada',
  sub: 'Com machado ou martelo, o braço da arma quase não balança e o corpo compensa o peso.' });
seg({ dur: 3.2, main: 'espada_bronze', vel: 0, pulos: [0.35, 1.75], orbita: [-70, -70], tit: 'Pulo',
  sub: 'Pega impulso com os braços, encolhe as pernas no alto e amortece com os joelhos na volta.' });
seg({ dur: 5, main: 'espada_bronze', vel: 0.86, queda: { h: 10, borda: 1.2 }, tit: 'Queda alta',
  sub: 'De 3 blocos para cima: braços abertos se equilibrando e, no chão, o corpo afunda com uma perna à frente e volta a levantar.' });
seg({ dur: 3.2, main: 'espada_bronze', ...combo(['corte', 'volta', 'forte'], [0.35, 0.95, 1.55]), cam: [-40, 30, -56, 0, 14, 0, 40], tit: 'Combo de espada',
  sub: '1º corte da direita para a esquerda · 2º volta de costas de mão · 3º golpe forte de cima, com passo à frente.' });
seg({ dur: 6.6, lento: 0.3, main: 'espada_bronze', ...combo(['corte', 'volta', 'forte'], [0.15, 0.75, 1.35]), cam: [-12, 52, -58, 0, 12, 0, 40], tag: 'CÂMERA LENTA',
  tit: 'Combo de espada (câmera lenta)', sub: 'O pulso gira e a lâmina deita: o corte varre de verdade, e o corpo todo vai junto.' });
seg({ dur: 3.3, main: 'lanca_bronze', ...combo(['estocada', 'estocada', 'investida'], [0.35, 0.95, 1.6]), cam: [-62, 24, -30, 0, 15, -6, 40], tit: 'Lança, tridente e bidente',
  sub: 'Puxa e estoca para a frente com o corpo indo junto; o 3º golpe é uma investida mais longa.' });
seg({ dur: 3.8, main: 'machado_duplo', ...combo(['pesado', 'pesado2', 'esmaga'], [0.35, 1.15, 1.95]), cam: [-44, 30, -56, 0, 15, 0, 40], tit: 'Machado e martelo',
  sub: 'Golpes em diagonal por cima do ombro, com o peso do corpo. O 3º esmaga de cima.' });
seg({ dur: 3.8, main: 'foice_cronos', ...combo(['ceifa', 'ceifa2', 'esmaga'], [0.35, 1.15, 1.95]), cam: [-20, 48, -62, 0, 13, 0, 40], tit: 'Foice de Cronos',
  sub: 'Varre largo com as duas mãos no cabo, volta, e termina com um golpe de cima.' });
seg({ dur: 2.0, main: 'espada_bronze', ...combo(['para_cima'], [0.4]), cam: [-56, 22, -40, 0, 16, 0, 40], tit: 'Golpe para cima (agachado)',
  sub: 'Abaixa e sobe a arma de baixo para cima, jogando o monstro para o alto.' });
seg({ dur: 3.2, main: 'martelo_ciclope', pancada: { pulo: 0.35, golpe: 0.62 }, cam: [-52, 30, -58, 0, 18, 0, 40], tit: 'Pancada no chão',
  sub: 'Bateu caindo de um pulo: ergue a arma com as duas mãos e crava no chão com o corpo todo.' });
seg({ dur: 4.8, main: 'espada_bronze', esquivas: [[0.3, 'dir'], [1.9, 'esq'], [3.4, 'tras']], cam: [0, 34, -78, 0, 14, 0, 44], tit: 'Esquiva',
  sub: 'Dois toques no agachar andando: o corpo se joga para o lado, a perna de fora empurra e os braços equilibram.' });
seg({ dur: 3.2, main: 'espada_bronze', off: 'egide', defesas: [0.5, 1.9], cam: [-50, 26, -50, 0, 15, 0, 40], tit: 'Defesa perfeita',
  sub: 'Com escudo, agachar na hora do golpe: firma atrás do escudo, aguenta o tranco e já volta pronto para atacar.' });
seg({ dur: 3.4, fp: 1, main: 'espada_bronze', ...combo(['corte_fp', 'volta_fp', 'forte_fp'], [0.35, 1.05, 1.75]), tag: 'SUA VISÃO', tit: 'Sua visão: combo de espada',
  sub: 'O Minecraft faz o golpe dele; o nosso completa: a lâmina termina o corte do lado certo e sente o peso.' });
seg({ dur: 3.2, fp: 1, main: 'lanca_bronze', ...combo(['estocada_fp'], [0.35]), defesasFp: [1.7], tag: 'SUA VISÃO', tit: 'Sua visão: estocada e defesa',
  sub: 'A lança vai para a frente com o corpo; na defesa perfeita a arma atravessa na frente do rosto.' });
seg({ dur: 3.6, main: 'espada_fogo', off: 'egide', vel: 0.86, orbita: [-140, -40], tit: 'Tudo somado ao Minecraft',
  sub: 'Não troca o seu personagem: funciona com qualquer skin e não briga com outros add-ons de animação.' });
let TOTAL = 0; for (const s of S) { s.ini = TOTAL; TOTAL += s.dur; }

// ---------------------------------------------------------------- simulação quadro a quadro
function simular(fps) {
  const Q = [];
  let pos = 0, chao = 0, vel = 0, ativos = [], corria = false;
  const dt = 1 / fps;
  const tocar = (nome, T, extra = {}) => {
    const c = CTL(nome);
    ativos = ativos.filter((a) => a.ctl !== c || a.fim !== undefined);
    for (const a of ativos) if (a.ctl === c && a.fim === undefined) a.fim = T;
    ativos = ativos.filter((a) => a.ctl !== c);
    ativos.push({ nome, ini: T, ctl: c, blend: extra.blend ?? 0.15, ...extra });
  };
  const parar = (ctl, T) => { for (const a of ativos) if (a.ctl === ctl && a.fim === undefined) a.fim = T; };
  let k = 0, segAtual = -1, st = {};
  for (let i = 0; i < Math.floor(TOTAL * fps); i++) {
    const T = i / fps;
    while (k < S.length - 1 && T >= S[k].ini + S[k].dur) k++;
    const s = S[k];
    if (k !== segAtual) { segAtual = k; ativos = ativos.filter((a) => a.ctl === 'corrida'); st = { feitos: new Set() }; }
    const lr = s.lento || 1; // câmera lenta
    const t = (T - s.ini) * lr; // tempo do segmento (lento)
    const q = { fp: s.fp || 0, main: s.main, off: s.off, tit: s.tit, sub: s.sub, vis: s.tag || '', fov: 70 };
    const Tg = s.ini + t; // relógio das animações
    // velocidade (o Minecraft aproxima 40% por tick)
    let alvo = s.vel || 0;
    let ar = { y: 0, noAr: false };
    // ---- queda do degrau
    if (s.queda) {
      const { h, borda } = s.queda;
      if (st.chao0 === undefined) st.chao0 = chao;
      const andou = chao - st.chao0;
      if (!st.caiu && andou < borda) { q.y = h; alvo = 0.86; }
      else {
        if (!st.caiu) { st.caiu = t; st.ys = trajeto(h, 0); }
        const r = naTraj(st.ys, t - st.caiu);
        q.y = r.y; alvo = r.fim ? 0 : 0.86;
        const vy = (st.ys[Math.min(st.ys.length - 1, Math.floor((t - st.caiu) * 20) + 1)] - st.ys[Math.floor((t - st.caiu) * 20)]);
        if (!r.fim && vy < -0.55 && !st.feitos.has('queda')) { st.feitos.add('queda'); tocar('queda', Tg + LAT, { blend: 0.08 }); }
        if (r.fim && !st.feitos.has('pouso')) { st.feitos.add('pouso'); tocar('pouso_forte', Tg + LAT); }
      }
      if (st.chao0 === undefined) st.chao0 = chao;
      q.degrau = h; q.degrauZ = -borda + (chao - st.chao0);
      const yc = (q.y || 0) * 16;
      q.cam = [-70, yc + 34, -96, 0, yc + 10, -10, 40];
    }
    // ---- pulos
    for (const tp of s.pulos || []) {
      if (t >= tp) {
        const ys = trajeto(0, 0.42); const r = naTraj(ys, t - tp);
        if (!r.fim) { q.y = r.y; if (!st.feitos.has('p' + tp)) { st.feitos.add('p' + tp); tocar('pulo', s.ini + tp + LAT, { blend: 0.2 }); } }
        else if (!st.feitos.has('l' + tp)) { st.feitos.add('l' + tp); tocar('pouso_leve', Tg + LAT); }
      }
    }
    // ---- pancada no chão
    if (s.pancada) {
      const { pulo, golpe } = s.pancada;
      if (t >= pulo) {
        if (!st.ys) st.ys = trajeto(0, 0.42);
        if (t >= golpe && !st.mergulho) {
          st.mergulho = t; const r = naTraj(st.ys, golpe - pulo); st.ys2 = trajeto(r.y, -1.6); st.atk = golpe;
          tocar('mergulho', Tg + LAT, { blend: 0.05 });
        }
        if (!st.mergulho) { q.y = naTraj(st.ys, t - pulo).y; }
        else {
          const r = naTraj(st.ys2, t - st.mergulho); q.y = r.y;
          if (r.fim && !st.feitos.has('impacto')) { st.feitos.add('impacto'); st.impacto = t; tocar('pancada', Tg + LAT); tocar('pancada_fp', Tg + LAT); }
        }
      }
      if (st.atk !== undefined && t - st.atk < 0.3) q.atk = (t - st.atk) / 0.3;
      if (st.impacto !== undefined) { const u = (t - st.impacto) / 0.6; if (u < 1) q.poeira = 0.8 * (1 - u); }
    }
    // ---- golpes (combo)
    for (const [tg, nome] of s.golpes || []) {
      if (t >= tg && !st.feitos.has('g' + tg)) { st.feitos.add('g' + tg); tocar(nome, s.ini + tg + LAT); }
      if (t >= tg && t - tg < 0.3) q.atk = (t - tg) / 0.3;
    }
    // ---- esquivas (o corpo vai mesmo para o lado: empurrão do script)
    let dx = 0, dz = 0;
    for (const [te, lado] of s.esquivas || []) {
      if (t >= te) {
        if (!st.feitos.has('e' + te)) { st.feitos.add('e' + te); tocar('esquiva_' + lado, Tg + LAT); }
        const d = 2.4 * (1 - Math.exp(-(t - te) / 0.14));
        if (lado === 'dir') dx -= d; if (lado === 'esq') dx += d; if (lado === 'tras') dz += d;
      }
    }
    if (s.esquivas) { q.x = dx; q.z = dz; }
    for (const td of s.defesas || []) if (t >= td && !st.feitos.has('d' + td)) { st.feitos.add('d' + td); tocar('defesa', Tg + LAT); }
    for (const td of s.defesasFp || []) if (t >= td && !st.feitos.has('f' + td)) { st.feitos.add('f' + td); tocar('defesa_fp', Tg + LAT); }
    // ---- corrida
    const corre = !!s.corre;
    if (corre && !corria) tocar('corrida', T, { blend: 0.3 });
    if (!corre && corria) parar('corrida', T);
    corria = corre;
    // ---- passada
    vel += (alvo - vel) * (1 - Math.pow(0.6, 20 * dt * lr));
    pos += vel * 20 * dt * lr;
    chao += (corre ? vel * 5.6 : vel * 5.02) * dt * lr;
    q.vel = vel; q.dist = pos; q.chao = chao; q.corre = corre; q.t = Tg;
    // ---- animações novas ativas (só no lado DEPOIS)
    q.novos = [];
    ativos = ativos.filter((a) => {
      const lt = Tg - a.ini;
      if (lt < 0) { q.novos.push([a.nome, 0, 0]); return true; }
      const d = DUR[a.nome];
      let fimEm = a.fim !== undefined ? a.fim - a.ini : (d !== null ? d : Infinity);
      if (lt <= fimEm) { q.novos.push([a.nome, lt, 1]); return true; }
      const w = 1 - (lt - fimEm) / (a.blend || 0.0001);
      if (w > 0) { q.novos.push([a.nome, Math.min(lt, d ?? lt), w]); return true; }
      return false;
    });
    // ---- câmera
    if (!q.cam && !q.fp) {
      if (s.orbita) { const u = t / (s.dur * lr), [a0, a1] = s.orbita, a = (a0 + (a1 - a0) * u) * Math.PI / 180, r = 64; q.cam = [Math.sin(a) * r, 26, -Math.cos(a) * r, 0, 15 + (q.y || 0) * 16, 0, 40]; }
      else q.cam = s.cam || CAM;
      if (q.y && !s.queda) { q.cam = q.cam.slice(); q.cam[4] = 15 + q.y * 8; }
      if (s.esquivas) { q.cam = q.cam.slice(); q.cam[3] = -dx * 8; }
    }
    Q.push(q);
  }
  return Q;
}

(async () => {
  const [,, pasta, fps0, so] = process.argv;
  const fps = +fps0;
  fs.mkdirSync(pasta, { recursive: true });
  const Q = simular(fps);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)); });
  await p.goto(`file://${__dirname}/sim_mov.html?w=960&h=540`);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  const idx = so ? so.split(',').map((x) => Math.min(Q.length - 1, Math.round(+x * fps))) : Q.map((_, i) => i);
  console.log('total', TOTAL.toFixed(2), 's, quadros', idx.length);
  let ult = '';
  for (const i of idx) {
    const q = Q[i];
    const chave = q.main + '|' + q.off;
    await p.evaluate(([q, troca]) => { if (troca) window.pegar(q.main, q.off); window.quadro(q); }, [q, chave !== ult]);
    ult = chave;
    await p.screenshot({ path: `${pasta}/q${String(so ? idx.indexOf(i) : i).padStart(5, '0')}.png` });
  }
  await b.close();
})();
