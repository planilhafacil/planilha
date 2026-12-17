// Lendas do Olimpo — planta dos covis dos chefões:
//   Labirinto do Minotauro, Jardim de Estátuas da Medusa, Pântano da Hidra e Forja do Ciclope.
// Este arquivo só calcula ONDE vai cada bloco e onde ficam o chefão, os guardas, o baú e as armadilhas.
// Não usa nada do Minecraft, então também roda fora do jogo (para a prévia e os testes).

export const COVIS = {
  minotauro: { nome: 'Labirinto do Minotauro', chefe: 'olimpo:minotauro', guarda: 'olimpo:hoplita', cor: '§6' },
  medusa: { nome: 'Jardim de Estátuas da Medusa', chefe: 'olimpo:medusa', guarda: 'olimpo:sombra', cor: '§a' },
  hidra: { nome: 'Pântano da Hidra', chefe: 'olimpo:hidra', guarda: 'olimpo:filhote_hidra', cor: '§2' },
  ciclope: { nome: 'Forja do Ciclope', chefe: 'olimpo:ciclope', guarda: 'olimpo:automato', cor: '§c' },
};

// ------------------------------------------------------------------ ruído (sempre igual para o mesmo lugar)
function hash(x, z, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function ruido(x, z, f, s) {
  const X = x / f, Z = z / f;
  const x0 = Math.floor(X), z0 = Math.floor(Z);
  const tx = X - x0, tz = Z - z0;
  const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash(x0, z0, s), b = hash(x0 + 1, z0, s), c = hash(x0, z0 + 1, s), d = hash(x0 + 1, z0 + 1, s);
  const ab = a + (b - a) * sx, cd = c + (d - c) * sx;
  return ab + (cd - ab) * sz;
}
/** Sorteio com semente (sempre a mesma sequência para a mesma semente). */
function sorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const suave = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ giro (a entrada olha para -v)
// rot 0: entrada para -z | 1: entrada para +x | 2: entrada para +z | 3: entrada para -x
function giro(rot, u, v) {
  switch (rot & 3) {
    case 0: return [u, v];
    case 1: return [-v, u];
    case 2: return [-u, -v];
    default: return [v, -u];
  }
}
/** Direção local (du,dv) -> lado do mundo. */
function lado(rot, du, dv) {
  const [x, z] = giro(rot, du, dv);
  if (x > 0) return 'east';
  if (x < 0) return 'west';
  if (z > 0) return 'south';
  return 'north';
}
/** Direção local (du,dv) -> weirdo_direction da escada (lado que sobe). */
function dirEscada(rot, du, dv) {
  const [x, z] = giro(rot, du, dv);
  if (x > 0) return 0;
  if (x < 0) return 1;
  if (z > 0) return 2;
  return 3;
}
/** Eixo do mundo de uma direção local. */
function eixo(rot, du, dv) {
  const [x] = giro(rot, du, dv);
  return x !== 0 ? 'x' : 'z';
}

// Blocos que caem quando não têm nada embaixo (não podem ficar em cima das armadilhas)
const CAI = /^minecraft:(sand|red_sand|gravel|.*concrete_powder|suspicious_sand|suspicious_gravel)$/;

// ------------------------------------------------------------------ base comum
function contexto(tipo, cfg, chao) {
  const { cx, cz, rot, y0 } = cfg;
  const semente = cfg.semente ?? ((Math.abs(cx * 73 + cz * 151) % 997) + 1);
  const blocos = new Map(); // "x,y,z" -> [x,y,z,id,estados|null]
  const enchimentos = []; // [x,y1,y2,z,id]  colunas inteiras de um bloco só
  const mundo = (u, v) => { const [dx, dz] = giro(rot, u, v); return [cx + dx, cz + dz]; };
  const pos = (u, y, v) => { const [x, z] = mundo(u, v); return { x, y, z }; };
  const por = (u, y, v, id, est = null) => {
    const [x, z] = mundo(u, v);
    blocos.set(x + ',' + y + ',' + z, [x, y, z, id, est]);
  };
  const ver = (u, y, v) => { const [x, z] = mundo(u, v); return blocos.get(x + ',' + y + ',' + z)?.[3]; };
  const caixa = (u1, u2, y1, y2, v1, v2, id, est = null) => {
    for (let u = Math.min(u1, u2); u <= Math.max(u1, u2); u++)
      for (let v = Math.min(v1, v2); v <= Math.max(v1, v2); v++)
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) por(u, y, v, typeof id === 'function' ? id(u, y, v) : id, est);
  };
  const chaoDe = new Map();
  const chaoLocal = (u, v) => {
    const k = u + ',' + v;
    if (chaoDe.has(k)) return chaoDe.get(k);
    const [x, z] = mundo(u, v);
    const c = chao(x, z) || { y: y0, raw: y0, id: 'minecraft:grass_block' };
    chaoDe.set(k, c);
    return c;
  };
  /** Caixa no mundo (mínimo e máximo) a partir de dois cantos locais. */
  const area = (u1, y1, v1, u2, y2, v2) => {
    const a = pos(u1, y1, v1), b = pos(u2, y2, v2);
    return {
      min: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), z: Math.min(a.z, b.z) },
      max: { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), z: Math.max(a.z, b.z) },
    };
  };
  const plano = {
    tipo, rot, semente, y0, blocos, enchimentos,
    centro: pos(0, y0, 0), chefe: null, bau: null, entrada: null, area: null,
    guardas: [], armadilhas: [],
  };
  return {
    tipo, cx, cz, rot, y0, semente, plano, mundo, pos, por, ver, caixa, area,
    chao: chaoLocal,
    h: (u, v, s) => hash(u, v, semente * 7 + s),
    r: (u, v, f, s) => ruido(u, v, f, semente * 7 + s),
    lado: (du, dv) => lado(rot, du, dv),
    escada: (du, dv) => ({ weirdo_direction: dirEscada(rot, du, dv), upside_down_bit: false }),
    eixo: (du, dv) => eixo(rot, du, dv),
    centro: (u, y, v) => { const p = pos(u, y, v); return { x: p.x + 0.5, y: p.y, z: p.z + 0.5 }; },
  };
}

/**
 * Aplaina o chão: núcleo (lim) fica na altura certa e a margem desce/sobe aos poucos até o chão natural.
 * alvo(u,v,c) pode trocar a altura (topo), o bloco do topo (id) e pôr água por cima (agua = altura da água).
 */
function terreno(ctx, lim, margem, solo, recheio, alvo) {
  const { y0, plano } = ctx;
  for (let u = lim.u1 - margem; u <= lim.u2 + margem; u++) {
    for (let v = lim.v1 - margem; v <= lim.v2 + margem; v++) {
      const du = Math.max(lim.u1 - u, 0, u - lim.u2), dv = Math.max(lim.v1 - v, 0, v - lim.v2);
      const d = Math.hypot(du, dv);
      if (d > margem) continue;
      const c = ctx.chao(u, v);
      const [x, z] = ctx.mundo(u, v);
      const molhado = c.id === 'minecraft:water';
      let topo, id, agua = null, fundo = recheio;
      if (d === 0) {
        const a = alvo ? alvo(u, v, c) : undefined;
        topo = a?.topo ?? y0;
        id = a?.id ?? solo;
        agua = a?.agua ?? null;
        if (a?.recheio) fundo = a.recheio;
      } else {
        const k = suave(d / margem);
        topo = Math.round(y0 + (c.y - y0) * k);
        id = molhado || CAI.test(c.id) && topo > c.y ? solo : c.id;
        if (k > 0.85 && topo === c.y && (c.raw ?? c.y) <= c.y) continue; // já está no jeito
      }
      const baixo = molhado ? c.y - 4 : c.y;
      if (topo > baixo) {
        if (topo - 4 > baixo) plano.enchimentos.push([x, baixo + 1, topo - 4, z, 'minecraft:stone']);
        plano.enchimentos.push([x, Math.max(baixo + 1, topo - 3), topo, z, fundo]);
      }
      const teto = Math.max(c.raw ?? c.y, c.y);
      const de = (agua ?? topo) + 1;
      if (teto >= de) plano.enchimentos.push([x, de, teto, z, 'minecraft:air']);
      if (agua !== null && agua > topo) plano.enchimentos.push([x, topo + 1, agua, z, 'minecraft:water']);
      plano.enchimentos.push([x, topo, topo, z, id]);
    }
  }
  const a = ctx.area(lim.u1 - margem, y0 - 8, lim.v1 - margem, lim.u2 + margem, y0 + 30, lim.v2 + margem);
  plano.area = a;
}

// ------------------------------------------------------------------ armadilhas
/**
 * Chão falso: some quando alguém pisa e volta depois de um tempo.
 * Embaixo tem lava rasa (1 bloco) e um degrau de pedra num canto para conseguir sair.
 */
function chaoFalso(ctx, u1, u2, v1, v2, y, id) {
  const tampa = CAI.test(id) ? 'minecraft:cut_sandstone' : id;
  const blocos = [];
  for (let u = u1 - 1; u <= u2 + 1; u++) {
    for (let v = v1 - 1; v <= v2 + 1; v++) {
      const dentro = u >= u1 && u <= u2 && v >= v1 && v <= v2;
      ctx.por(u, y - 2, v, 'minecraft:stone');
      if (!dentro) {
        const ja = ctx.ver(u, y - 1, v);
        if (!ja || ja === 'minecraft:air' || ja === 'minecraft:lava') ctx.por(u, y - 1, v, 'minecraft:stone');
        continue;
      }
      ctx.por(u, y, v, tampa);
      ctx.por(u, y - 1, v, u === u2 && v === v2 ? 'minecraft:stone' : 'minecraft:lava');
      const p = ctx.pos(u, y, v);
      blocos.push([p.x, p.y, p.z, tampa]);
    }
  }
  ctx.plano.armadilhas.push({ tipo: 'queda', blocos, gatilho: ctx.area(u1, y + 1, v1, u2, y + 2, v2) });
}
/** Flechas escondidas: quem entra no gatilho leva flechas saindo das paredes. */
function flechas(ctx, gat, atiradores) {
  const de = atiradores.map(([u, y, v, du, dv]) => {
    const c = ctx.centro(u, y, v);
    const [dx, dz] = giro(ctx.rot, du, dv);
    return { x: c.x + dx * 0.75, y: y + 0.5, z: c.z + dz * 0.75, dx, dz };
  });
  ctx.plano.armadilhas.push({ tipo: 'flechas', gatilho: ctx.area(gat[0], gat[4], gat[2], gat[1], gat[4] + 1, gat[3]), de });
}

// ------------------------------------------------------------------ peças comuns
function braseiro(ctx, u, y, v, pedestal = 'minecraft:chiseled_stone_bricks') {
  ctx.por(u, y, v, pedestal);
  ctx.por(u, y + 1, v, 'minecraft:campfire', { 'minecraft:cardinal_direction': 'south', extinguished: false });
}
function bau(ctx, u, y, v, du, dv) {
  ctx.por(u, y, v, 'minecraft:chest', { 'minecraft:cardinal_direction': ctx.lado(du, dv) });
  ctx.plano.bau = ctx.pos(u, y, v);
}
function guarda(ctx, u, y, v) { ctx.plano.guardas.push(ctx.centro(u, y, v)); }

// ================================================================== 1. LABIRINTO DO MINOTAURO
const LAB = { N: 13, PASSO: 4, L: -26, ALTURA: 6, MEIO0: 4, MEIO1: 8 };

function labirinto(ctx) {
  const { y0, por, h } = ctx;
  const { N, PASSO, L, ALTURA, MEIO0, MEIO1 } = LAB;
  const S = N * PASSO; // 52
  const PORTA = (N - 1) / 2; // célula da entrada (6)
  terreno(ctx, { u1: -29, u2: 29, v1: -37, v2: 29 }, 7, 'minecraft:grass_block', 'minecraft:dirt');

  // ---- 1. sorteia o labirinto ("cava" corredores voltando atrás quando não tem saída)
  const rand = sorteio(ctx.semente * 9973 + 17);
  const leste = [...Array(N)].map(() => Array(N).fill(true)); // parede no lado +u da célula (i,j)
  const tras = [...Array(N)].map(() => Array(N).fill(true)); // parede no lado +v da célula (i,j)
  const naArena = (i, j) => i >= MEIO0 && i <= MEIO1 && j >= MEIO0 && j <= MEIO1;
  const visto = [...Array(N)].map((_, i) => [...Array(N)].map((_, j) => naArena(i, j)));
  const pilha = [[PORTA, 0]];
  visto[PORTA][0] = true;
  while (pilha.length) {
    const [i, j] = pilha[pilha.length - 1];
    const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([a, b]) => [i + a, j + b, a, b])
      .filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N && !visto[a][b]);
    if (!viz.length) { pilha.pop(); continue; }
    const [a, b, da, db] = viz[Math.floor(rand() * viz.length)];
    if (da === 1) leste[i][j] = false;
    else if (da === -1) leste[a][b] = false;
    else if (db === 1) tras[i][j] = false;
    else tras[a][b] = false;
    visto[a][b] = true;
    pilha.push([a, b]);
  }
  // alguns atalhos (o labirinto fica com voltas, bom para os guardas cercarem)
  for (let k = 0; k < 14; k++) {
    const i = Math.floor(rand() * (N - 1)), j = Math.floor(rand() * (N - 1));
    if (naArena(i, j) || naArena(i + 1, j) || naArena(i, j + 1)) continue;
    if (rand() < 0.5) leste[i][j] = false; else tras[i][j] = false;
  }
  // arena do meio: sem paredes dentro, uma entrada só (do lado de trás)
  for (let i = MEIO0; i <= MEIO1; i++) for (let j = MEIO0; j <= MEIO1; j++) {
    if (i < MEIO1) leste[i][j] = false;
    if (j < MEIO1) tras[i][j] = false;
  }
  tras[PORTA][MEIO1] = false;

  // ---- 2. paredes
  const segV = (I, j) => (j < 0 || j >= N) ? false : (I === 0 || I === N) ? true : leste[I - 1][j];
  const segH = (i, J) => (i < 0 || i >= N) ? false : J === 0 ? i !== PORTA : J === N ? true : tras[i][J - 1];
  const parede = (a, b) => {
    const pa = a % PASSO === 0, pb = b % PASSO === 0;
    if (pa && pb) { const I = a / PASSO, J = b / PASSO; return segV(I, J - 1) || segV(I, J) || segH(I - 1, J) || segH(I, J); }
    if (pa) return segV(a / PASSO, Math.floor(b / PASSO));
    if (pb) return segH(Math.floor(a / PASSO), b / PASSO);
    return false;
  };
  const tijolo = (u, y, v, musgo) => {
    const k = h(u * 3 + y * 17, v * 5 - y, 11);
    if (k < musgo) return 'minecraft:mossy_stone_bricks';
    if (k < musgo + 0.1) return 'minecraft:cracked_stone_bricks';
    return 'minecraft:stone_bricks';
  };
  const chaoLab = (u, v) => {
    const n = ctx.r(u, v, 5, 1), k = h(u, v, 2);
    if (n < 0.3) return k < 0.5 ? 'minecraft:mossy_cobblestone' : 'minecraft:cobblestone';
    if (n > 0.72) return 'minecraft:coarse_dirt';
    return k < 0.25 ? 'minecraft:cracked_stone_bricks' : k < 0.4 ? 'minecraft:cobblestone' : 'minecraft:stone_bricks';
  };
  for (let a = 0; a <= S; a++) {
    for (let b = 0; b <= S; b++) {
      const u = L + a, v = L + b;
      const p = parede(a, b);
      por(u, y0, v, p ? 'minecraft:stone_bricks' : chaoLab(u, v));
      if (!p) continue;
      const fora = a === 0 || b === 0 || a === S || b === S;
      const poste = a % PASSO === 0 && b % PASSO === 0;
      let alto = ALTURA;
      if (!fora && !poste && h(u, v, 12) < 0.07) alto = ALTURA - 2; // pedaço caído
      for (let y = 1; y <= alto; y++) {
        let id = tijolo(u, y, v, y === 1 ? 0.3 : 0.12);
        if (y === ALTURA - 1) id = 'minecraft:chiseled_stone_bricks'; // faixa grega (meandro)
        if (y === ALTURA) id = 'minecraft:polished_andesite';
        por(u, y0 + y, v, id);
      }
      if (alto < ALTURA) por(u, y0 + alto + 1, v, 'minecraft:stone_brick_slab', { 'minecraft:vertical_half': 'bottom' });
      if (poste && fora && ((a + b) / PASSO) % 2 === 0) por(u, y0 + ALTURA + 1, v, 'minecraft:stone_bricks'); // ameias
      else if (poste && !fora && h(u, v, 13) < 0.2) por(u, y0 + ALTURA + 1, v, 'minecraft:lantern', { hanging: false });
    }
  }

  // ---- 3. células: becos sem saída (teias e ossos), armadilhas e guardas
  const aberturas = (i, j) => {
    const o = [];
    if (!segV(i + 1, j)) o.push('+u');
    if (!segV(i, j)) o.push('-u');
    if (!segH(i, j + 1)) o.push('+v');
    if (!segH(i, j)) o.push('-v');
    return o;
  };
  const meio = (i) => L + i * PASSO + 2; // centro da célula
  const livres = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (naArena(i, j)) continue;
    const o = aberturas(i, j);
    const u = meio(i), v = meio(j);
    if (o.length === 1 && !(i === PORTA && j === 0)) {
      // beco sem saída: teia num canto e ossos
      const cu = u + (h(i, j, 21) < 0.5 ? -1 : 1), cv = v + (h(i, j, 22) < 0.5 ? -1 : 1);
      por(cu, y0 + 1, cv, 'minecraft:web');
      if (h(i, j, 23) < 0.6) por(cu, y0 + 2, cv, 'minecraft:web');
      por(u, y0 + 1, v, 'minecraft:bone_block', { pillar_axis: h(i, j, 24) < 0.5 ? 'x' : 'z' });
      continue;
    }
    const reto = (o.length === 2) && ((o.includes('+u') && o.includes('-u')) || (o.includes('+v') && o.includes('-v')));
    if (j >= 2 && !(i === PORTA && j === MEIO1 + 1)) livres.push({ i, j, u, v, reto, o });
  }
  // embaralha com a semente
  for (let k = livres.length - 1; k > 0; k--) { const t = Math.floor(rand() * (k + 1)); [livres[k], livres[t]] = [livres[t], livres[k]]; }
  let quedas = 0, setas = 0, guardas = 0;
  for (const c of livres) {
    if (c.reto && quedas < 6) {
      quedas++;
      chaoFalso(ctx, c.u - 1, c.u + 1, c.v - 1, c.v + 1, y0, 'minecraft:stone_bricks');
      continue;
    }
    if (c.reto && setas < 6) {
      setas++;
      const lin = c.o.includes('+v'); // corredor ao longo de v: flechas vêm dos lados (u)
      const at = lin
        ? [[c.u - 2, y0 + 2, c.v, 1, 0], [c.u + 2, y0 + 2, c.v, -1, 0]]
        : [[c.u, y0 + 2, c.v - 2, 0, 1], [c.u, y0 + 2, c.v + 2, 0, -1]];
      for (const [u, y, v] of at) por(u, y, v, 'minecraft:cracked_stone_bricks'); // o buraco da flecha
      flechas(ctx, [c.u - 1, c.u + 1, c.v - 1, c.v + 1, y0 + 1], at);
      continue;
    }
    if (guardas < 10 && c.j >= 3) { guardas++; guarda(ctx, c.u, y0 + 1, c.v); }
  }
  guarda(ctx, -1, y0 + 1, meio(MEIO1 + 1));
  guarda(ctx, 1, y0 + 1, meio(MEIO1 + 1));

  // ---- 4. arena do Minotauro (meio)
  const A = (MEIO1 - MEIO0 + 1) * PASSO / 2 - 1; // 9
  for (let u = -A; u <= A; u++) for (let v = -A; v <= A; v++) {
    const d = Math.hypot(u, v);
    let id = 'minecraft:polished_andesite';
    if (d < 2.6) id = 'minecraft:waxed_copper';
    else if (d < 3.6 || (d >= 6 && d < 7)) id = 'minecraft:chiseled_stone_bricks';
    else if ((u + v) % 2 === 0) id = 'minecraft:smooth_stone';
    por(u, y0, v, id);
  }
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    for (let y = 1; y <= 8; y++) por(7 * su, y0 + y, 7 * sv, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    por(7 * su, y0 + 9, 7 * sv, 'minecraft:chiseled_quartz_block', { pillar_axis: 'y' });
    por(7 * su, y0 + 10, 7 * sv, 'minecraft:campfire', { 'minecraft:cardinal_direction': 'south', extinguished: false });
  }
  // estrado na frente (o Minotauro guarda o tesouro)
  for (let u = -5; u <= 5; u++) {
    for (let v = -9; v <= -7; v++) por(u, y0 + 1, v, 'minecraft:polished_andesite');
    por(u, y0 + 1, -6, 'minecraft:stone_brick_stairs', ctx.escada(0, -1));
  }
  // cabeça de touro de bronze
  ctx.caixa(-1, 1, y0 + 2, y0 + 3, -9, -8, 'minecraft:polished_andesite');
  ctx.caixa(-1, 1, y0 + 4, y0 + 6, -9, -8, 'minecraft:waxed_copper');
  ctx.caixa(-1, 1, y0 + 4, y0 + 4, -7, -7, 'minecraft:waxed_copper');
  por(-1, y0 + 6, -8, 'minecraft:redstone_block');
  por(1, y0 + 6, -8, 'minecraft:redstone_block');
  for (const s of [-1, 1]) {
    for (const [du, dy] of [[2, 6], [3, 7], [4, 8], [4, 9], [3, 10]]) por(du * s, y0 + dy, -8, 'minecraft:bone_block', { pillar_axis: 'y' });
    braseiro(ctx, 4 * s, y0 + 2, -8);
  }
  bau(ctx, 2, y0 + 2, -7, 0, 1);
  por(-2, y0 + 2, -7, 'minecraft:decorated_pot');
  ctx.plano.chefe = ctx.centro(0, y0 + 1, 1);

  // ---- 5. portão da entrada (colunas de mármore e chifres)
  const F = L; // linha da frente (-26)
  for (const s of [-1, 1]) {
    for (const v of [F - 1, F]) {
      for (let y = 1; y <= 8; y++) por(2 * s, y0 + y, v, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
      por(2 * s, y0 + 9, v, 'minecraft:chiseled_quartz_block', { pillar_axis: 'y' });
    }
    for (const [du, dy] of [[2, 12], [3, 12], [4, 13], [5, 14], [5, 15], [4, 16]]) por(du * s, y0 + dy, F - 1, 'minecraft:bone_block', { pillar_axis: 'y' });
  }
  ctx.caixa(-1, 1, y0 + 8, y0 + 8, F - 1, F, 'minecraft:smooth_quartz');
  ctx.caixa(-2, 2, y0 + 9, y0 + 9, F - 1, F, 'minecraft:smooth_quartz');
  for (let u = -1; u <= 1; u++) for (let y = 1; y <= 7; y++) { por(u, y0 + y, F - 1, 'minecraft:air'); por(u, y0 + y, F, 'minecraft:air'); }
  ctx.caixa(-1, 1, y0 + 10, y0 + 12, F - 1, F, 'minecraft:waxed_copper');
  ctx.caixa(-1, 1, y0 + 10, y0 + 10, F - 2, F - 2, 'minecraft:waxed_copper');
  por(-1, y0 + 12, F - 1, 'minecraft:redstone_block');
  por(1, y0 + 12, F - 1, 'minecraft:redstone_block');
  // praça na frente
  for (let u = -6; u <= 6; u++) for (let v = F - 9; v <= F - 1; v++) {
    const borda = Math.abs(u) === 6 || v === F - 9;
    if (Math.abs(u) <= 1 && v >= F - 1) continue;
    por(u, y0, v, borda ? 'minecraft:polished_andesite' : (h(u, v, 31) < 0.2 ? 'minecraft:cracked_stone_bricks' : 'minecraft:stone_bricks'));
  }
  for (const s of [-1, 1]) { braseiro(ctx, 5 * s, y0 + 1, F - 3); braseiro(ctx, 5 * s, y0 + 1, F - 8); }
  ctx.plano.entrada = ctx.centro(0, y0 + 1, F - 5);
}

// ================================================================== 2. JARDIM DE ESTÁTUAS DA MEDUSA
/** Guerreiro que virou pedra. (du,dv) = para onde ele olha. */
function estatua(ctx, u, y, v, du, dv, pose) {
  const { por, h } = ctx;
  const lu = -dv, lv = du; // lado (braço direito)
  const pedra = (k) => { const n = h(u * 7 + k, v * 3 - k, 41); return n < 0.2 ? 'minecraft:mossy_cobblestone' : n < 0.55 ? 'minecraft:stone' : n < 0.8 ? 'minecraft:andesite' : 'minecraft:cobblestone'; };
  if (pose === 4) { // caída: deitada no chão, cabeça solta
    for (let k = 0; k < 3; k++) por(u + du * k, y, v + dv * k, pedra(k));
    por(u + lu, y, v + lv, pedra(5));
    por(u + du * 4 + lu, y, v + dv * 4 + lv, 'minecraft:polished_andesite');
    return { cabeca: null };
  }
  let base = y;
  if (pose === 0 || pose === 2) { por(u, y, v, 'minecraft:chiseled_sandstone'); base = y + 1; } // pedestal
  const pernas = pose === 3 ? 1 : 2;
  for (let k = 0; k < pernas; k++) por(u, base + k, v, pedra(k));
  const tronco = base + pernas;
  por(u, tronco, v, pedra(3));
  por(u, tronco + 1, v, 'minecraft:polished_andesite'); // cabeça
  if (pose === 0) { // escudo levantado na frente, espada para cima
    por(u + du - lu, tronco, v + dv - lv, pedra(6));
    por(u + du - lu, tronco - 1, v + dv - lv, pedra(7));
    por(u + lu, tronco, v + lv, pedra(8));
    por(u + lu, tronco + 1, v + lv, pedra(9));
    por(u + lu, tronco + 2, v + lv, 'minecraft:iron_bars');
  } else if (pose === 1) { // braços abertos, assustado
    por(u + lu, tronco, v + lv, pedra(10));
    por(u - lu, tronco, v - lv, pedra(11));
    por(u - lu, tronco + 1, v - lv, pedra(12));
  } else if (pose === 2) { // lança apontada
    por(u + lu, tronco, v + lv, pedra(13));
    for (let k = 1; k <= 2; k++) por(u + lu + du * k, tronco, v + lv + dv * k, 'minecraft:iron_bars');
  } else { // ajoelhado, braço cobrindo os olhos
    por(u + du, tronco + 1, v + dv, pedra(14));
    por(u - lu, tronco, v - lv, pedra(15));
  }
  return { cabeca: [u, tronco + 1, v] };
}

function jardim(ctx) {
  const { y0, por, h } = ctx;
  const R = 24, TC = 8; // muro em |u|=24 e |v|=24; centro do templo redondo em v=8
  terreno(ctx, { u1: -27, u2: 27, v1: -29, v2: 27 }, 7, 'minecraft:sand', 'minecraft:sandstone');
  // ---- chão do jardim
  for (let u = -R + 1; u <= R - 1; u++) for (let v = -R + 1; v <= R - 1; v++) {
    const n = ctx.r(u, v, 6, 51), k = h(u, v, 52);
    let id = 'minecraft:sand';
    if (n < 0.18) id = k < 0.5 ? 'minecraft:coarse_dirt' : 'minecraft:sand';
    else if (k < 0.05) id = 'minecraft:smooth_sandstone';
    por(u, y0, v, id);
    if (id === 'minecraft:sand' && k > 0.975) por(u, y0 + 1, v, 'minecraft:deadbush');
  }
  // ---- muro em ruínas
  for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) {
    if (Math.abs(u) !== R && Math.abs(v) !== R) continue;
    if (v === -R && Math.abs(u) <= 2) continue; // passagem do portão
    const ao = Math.abs(u) === R ? v : u;
    let alto = 2 + Math.round(ctx.r(u, v, 6, 53) * 3);
    if (ctx.r(u, v, 9, 54) < 0.3) alto = h(u, v, 55) < 0.5 ? 0 : 1;
    const pil = ((ao % 6) + 6) % 6 === 0;
    if (pil) alto = Math.max(alto, 4) + 1;
    por(u, y0, v, 'minecraft:sandstone');
    for (let y = 1; y <= alto; y++) {
      let id = y === 1 ? 'minecraft:sandstone' : (h(u, v + y, 56) < 0.3 ? 'minecraft:smooth_sandstone' : 'minecraft:cut_sandstone');
      if (pil && y === alto) id = 'minecraft:chiseled_sandstone';
      por(u, y0 + y, v, id);
    }
    if (alto <= 1 && h(u, v, 57) < 0.35) { // pedras caídas do lado de dentro
      const iu = u === R ? u - 1 : u === -R ? u + 1 : u, iv = v === R ? v - 1 : v === -R ? v + 1 : v;
      por(iu, y0 + 1, iv, 'minecraft:sandstone_slab', { 'minecraft:vertical_half': 'bottom' });
    }
  }
  // ---- portão (propileu) com o olho verde da Górgona
  for (const s of [-1, 1]) for (const v of [-R - 1, -R + 1]) {
    for (let y = 1; y <= 8; y++) por(3 * s, y0 + y, v, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    por(3 * s, y0 + 9, v, 'minecraft:chiseled_quartz_block', { pillar_axis: 'y' });
  }
  ctx.caixa(-4, 4, y0 + 10, y0 + 10, -R - 1, -R + 1, 'minecraft:smooth_quartz');
  ctx.caixa(-3, 3, y0 + 11, y0 + 11, -R - 1, -R + 1, 'minecraft:quartz_block');
  ctx.caixa(-1, 1, y0 + 12, y0 + 12, -R - 1, -R + 1, 'minecraft:quartz_block');
  por(0, y0 + 11, -R - 1, 'minecraft:verdant_froglight', { pillar_axis: 'y' });
  por(-2, y0 + 11, -R - 1, 'minecraft:green_terracotta');
  por(2, y0 + 11, -R - 1, 'minecraft:green_terracotta');
  for (let u = -4; u <= 4; u++) for (let v = -R - 4; v <= -R + 1; v++) por(u, y0, v, Math.abs(u) === 4 ? 'minecraft:smooth_sandstone' : 'minecraft:cut_sandstone');
  ctx.plano.entrada = ctx.centro(0, y0 + 1, -R - 3);

  // ---- caminhos e espelho d'água (Perseu viu a Medusa pelo reflexo)
  const caminho = (u1, u2, v1, v2) => {
    for (let u = u1; u <= u2; u++) for (let v = v1; v <= v2; v++) por(u, y0, v, h(u, v, 58) < 0.15 ? 'minecraft:smooth_sandstone' : 'minecraft:cut_sandstone');
  };
  caminho(-6, 6, -R + 1, -20);
  caminho(-6, -4, -19, -7);
  caminho(4, 6, -19, -7);
  caminho(-6, 6, -6, -3);
  for (let u = -3; u <= 3; u++) for (let v = -19; v <= -7; v++) {
    const borda = Math.abs(u) === 3 || v === -19 || v === -7;
    if (borda) { por(u, y0, v, 'minecraft:smooth_quartz'); por(u, y0 - 1, v, 'minecraft:smooth_quartz'); por(u, y0 - 2, v, 'minecraft:smooth_quartz'); continue; }
    por(u, y0, v, 'minecraft:water');
    por(u, y0 - 1, v, 'minecraft:water');
    por(u, y0 - 2, v, 'minecraft:dark_prismarine');
  }
  for (const s of [-1, 1]) { braseiro(ctx, 7 * s, y0 + 1, -21, 'minecraft:chiseled_sandstone'); braseiro(ctx, 7 * s, y0 + 1, -5, 'minecraft:chiseled_sandstone'); }

  // ---- ciprestes
  const cipreste = (u, v) => {
    const alto = 7 + Math.floor(h(u, v, 59) * 3);
    for (let y = 1; y <= alto - 2; y++) por(u, y0 + y, v, 'minecraft:spruce_log', { pillar_axis: 'y' });
    for (let y = 2; y <= alto; y++) {
      const raio = y >= alto - 1 ? 0 : 1;
      for (let a = -raio; a <= raio; a++) for (let b = -raio; b <= raio; b++) {
        if (Math.abs(a) + Math.abs(b) > 1 || (a === 0 && b === 0 && y <= alto - 2)) continue;
        por(u + a, y0 + y, v + b, 'minecraft:spruce_leaves', { persistent_bit: true, update_bit: false });
      }
    }
    por(u, y0 + alto + 1, v, 'minecraft:spruce_leaves', { persistent_bit: true, update_bit: false });
  };
  for (const s of [-1, 1]) for (const v of [-20, -7]) cipreste(10 * s, v);
  for (const s of [-1, 1]) cipreste(11 * s, -1);

  // ---- estátuas (guerreiros que olharam para a Medusa)
  const cabecas = [];
  const olhar = (u, v) => { const a = -u, b = TC - v; return Math.abs(a) > Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]; };
  for (const u0 of [-20, -15, 15, 20]) for (const v0 of [-20, -14, -8, -2]) {
    if (h(u0, v0, 61) < 0.22) continue;
    const u = u0 + Math.round((h(u0, v0, 62) - 0.5) * 2), v = v0 + Math.round((h(u0, v0, 63) - 0.5) * 2);
    const [du, dv] = olhar(u, v);
    const r = estatua(ctx, u, y0 + 1, v, du, dv, Math.floor(h(u0, v0, 64) * 5));
    if (r.cabeca) cabecas.push(r.cabeca);
  }
  for (const [u, v] of [[-16, 14], [16, 14], [-19, 6], [19, 6]]) {
    const [du, dv] = olhar(u, v);
    estatua(ctx, u, y0 + 1, v, du, dv, Math.floor(h(u, v, 65) * 4));
  }
  // estátuas-guardiãs dos caminhos: delas saem as flechas
  for (const s of [-1, 1]) for (const v of [-16, -10]) {
    const u = 8 * s;
    por(u, y0, v, 'minecraft:cut_sandstone');
    const r = estatua(ctx, u, y0 + 1, v, -s, 0, 0);
    const [cu, cy, cv] = r.cabeca;
    flechas(ctx, [s > 0 ? 4 : -6, s > 0 ? 6 : -4, v - 2, v + 2, y0 + 1], [[cu, cy, cv, -s, 0], [cu, cy - 1, cv, -s, 0]]);
  }

  // ---- cobras de pedra verde no chão
  for (const [u0, v0, s] of [[-18, -11, 1], [16, -17, -1], [-12, -22, 1], [18, -5, -1]]) {
    for (let k = 0; k < 8; k++) {
      const u = u0 + k * s, v = v0 + Math.round(Math.sin(k * 1.1) * 1.4);
      por(u, y0 + 1, v, k === 7 ? 'minecraft:lime_terracotta' : 'minecraft:green_terracotta');
      if (k === 7) por(u, y0 + 2, v, 'minecraft:lime_terracotta');
    }
  }

  // ---- templo redondo (tholos) onde a Medusa espera
  const RT = 10;
  for (let u = -12; u <= 12; u++) for (let v = TC - 12; v <= TC + 12; v++) {
    const d = Math.hypot(u, v - TC);
    if (d <= RT + 0.4) { por(u, y0, v, 'minecraft:sandstone'); por(u, y0 + 1, v, 'minecraft:smooth_sandstone'); }
    else if (d <= RT + 1.6) por(u, y0 + 1, v, 'minecraft:smooth_sandstone_slab', { 'minecraft:vertical_half': 'bottom' });
  }
  // mosaico da Górgona no chão do templo (o topo da cabeça aponta para o fundo)
  for (let u = -9; u <= 9; u++) for (let v = -9; v <= 9; v++) {
    const d = Math.hypot(u, v);
    if (d > 9) continue;
    let id = d > 8.3 ? 'minecraft:chiseled_sandstone' : 'minecraft:cut_sandstone';
    if (d <= 3.6) id = 'minecraft:smooth_quartz';
    por(u, y0 + 1, TC + v, id);
  }
  for (let k = 0; k < 8; k++) { // cabelo de cobras
    const ang = (k / 8) * Math.PI * 2 + 0.2;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let t = 4; t <= 7.6; t += 0.5) {
      const w = Math.sin(t * 1.7) * 0.9;
      const u = Math.round(ca * t - sa * w), v = Math.round(sa * t + ca * w);
      por(u, y0 + 1, TC + v, t > 7.2 ? 'minecraft:lime_terracotta' : 'minecraft:green_terracotta');
    }
  }
  por(-2, y0 + 1, TC + 1, 'minecraft:verdant_froglight', { pillar_axis: 'y' });
  por(2, y0 + 1, TC + 1, 'minecraft:verdant_froglight', { pillar_axis: 'y' });
  for (let u = -1; u <= 1; u++) por(u, y0 + 1, TC - 2, 'minecraft:red_terracotta');
  // colunas (algumas quebradas, com pedaços caídos)
  const inteira = [];
  for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * Math.PI * 2 + Math.PI / 12;
    const u = Math.round(Math.cos(ang) * 9.3), v = TC + Math.round(Math.sin(ang) * 9.3);
    const ok = h(k, 3, 66) > 0.33;
    inteira.push(ok);
    const alto = ok ? 7 : 1 + Math.floor(h(k, 4, 67) * 4);
    for (let y = 2; y <= alto + 1; y++) por(u, y0 + y, v, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    if (ok) por(u, y0 + 9, v, 'minecraft:chiseled_quartz_block', { pillar_axis: 'y' });
    else {
      const ax = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang)) ? ctx.eixo(1, 0) : ctx.eixo(0, 1);
      for (let t = 2; t <= 3 + Math.floor(h(k, 5, 68) * 2); t++) {
        const pu = Math.round(Math.cos(ang) * (9.3 + t)), pv = TC + Math.round(Math.sin(ang) * (9.3 + t));
        por(pu, y0 + (Math.hypot(pu, pv - TC) <= RT + 0.4 ? 2 : 1), pv, 'minecraft:quartz_pillar', { pillar_axis: ax });
      }
    }
  }
  for (let k = 0; k < 12; k++) { // vigas em cima das colunas inteiras vizinhas
    if (!inteira[k] || !inteira[(k + 1) % 12]) continue;
    for (let t = 0; t <= 1; t += 0.05) {
      const ang = ((k + t) / 12) * Math.PI * 2 + Math.PI / 12;
      por(Math.round(Math.cos(ang) * 9.3), y0 + 10, TC + Math.round(Math.sin(ang) * 9.3), 'minecraft:smooth_quartz');
    }
  }
  for (const s of [-1, 1]) braseiro(ctx, 6 * s, y0 + 2, TC - 4, 'minecraft:chiseled_sandstone');
  ctx.plano.chefe = ctx.centro(0, y0 + 2, TC);
  chaoFalso(ctx, -1, 1, -5, -4, y0, 'minecraft:cut_sandstone');

  // ---- santuário afundado (cripta embaixo do templo, com o tesouro)
  const V0 = TC + 4; // começo da escada (12)
  for (let k = 0; k <= 5; k++) {
    const v = V0 + k;
    for (let u = -2; u <= 2; u++) {
      if (Math.abs(u) === 2) { for (let y = y0 - k - 1; y <= y0 + 1; y++) por(u, y, v, 'minecraft:cut_sandstone'); por(u, y0 + 2, v, 'minecraft:smooth_quartz_slab', { 'minecraft:vertical_half': 'bottom' }); continue; }
      por(u, y0 - k - 1, v, 'minecraft:cut_sandstone');
      por(u, y0 - k, v, 'minecraft:sandstone_stairs', ctx.escada(0, -1));
      for (let y = y0 - k + 1; y <= y0 + 1; y++) por(u, y, v, 'minecraft:air');
    }
  }
  for (let u = -2; u <= 2; u++) por(u, y0 + 2, V0 + 6, 'minecraft:smooth_quartz_slab', { 'minecraft:vertical_half': 'bottom' });
  const C1 = V0 + 5, C2 = V0 + 11; // cripta de v=17 a v=23
  for (let u = -5; u <= 5; u++) for (let v = C1 - 1; v <= C2 + 1; v++) {
    const parede = Math.abs(u) === 5 || v === C1 - 1 || v === C2 + 1;
    if (v === C1 - 1 && Math.abs(u) <= 1) continue; // por onde a escada chega
    por(u, y0 - 6, v, 'minecraft:sandstone');
    por(u, y0 - 5, v, parede ? 'minecraft:cut_sandstone' : ((u + v) % 2 ? 'minecraft:smooth_quartz' : 'minecraft:chiseled_quartz_block'), parede ? null : ((u + v) % 2 ? null : { pillar_axis: 'y' }));
    for (let y = y0 - 4; y <= y0 - 1; y++) por(u, y, v, parede ? (y === y0 - 2 ? 'minecraft:chiseled_sandstone' : 'minecraft:cut_sandstone') : 'minecraft:air');
    if (v >= C1) por(u, y0, v, 'minecraft:cut_sandstone'); // teto (segura a areia de cima)
  }
  for (const su of [-1, 1]) for (const v of [C1 + 1, C2 - 1]) {
    for (let y = y0 - 4; y <= y0 - 1; y++) por(3 * su, y, v, 'minecraft:chiseled_sandstone');
    por(4 * su, y0 - 4, v, 'minecraft:soul_lantern', { hanging: false });
  }
  // rosto da Medusa na parede do fundo (cabelo de cobras e olhos amarelos)
  const ROSTO = ['gLgLg', 'gOqOg', 'gqrqg', '.gqg.'];
  const COR = { g: 'minecraft:green_terracotta', L: 'minecraft:lime_terracotta', O: 'minecraft:ochre_froglight', q: 'minecraft:smooth_quartz', r: 'minecraft:red_terracotta' };
  ROSTO.forEach((linha, k) => [...linha].forEach((c, i) => {
    if (COR[c]) por(i - 2, y0 - 1 - k, C2 + 1, COR[c], c === 'O' ? { pillar_axis: 'y' } : null);
  }));
  bau(ctx, 0, y0 - 4, C2, 0, -1);
  chaoFalso(ctx, -1, 1, C1, C1 + 1, y0 - 5, 'minecraft:smooth_quartz');
  guarda(ctx, -3, y0 - 4, C1 + 3);
  guarda(ctx, 3, y0 - 4, C1 + 3);
  // sombras no jardim
  for (const [u, v] of [[-12, -16], [12, -16], [-12, -4], [12, -4], [-18, 10], [18, 10]]) guarda(ctx, u, y0 + 1, v);
}

// ================================================================== 3. PÂNTANO DA HIDRA
function pantano(ctx) {
  const { y0, por, h } = ctx;
  const W = y0; // nível da água
  const IV = 5; // centro da ilha
  const lago = (u, v) => Math.hypot(u, v * 1.08) + (ctx.r(u, v, 7, 71) - 0.5) * 7;
  const ilha = (u, v) => Math.hypot(u, (v - IV) * 1.15) + (ctx.r(u, v, 5, 72) - 0.5) * 4;
  const tipoIlha = (u, v) => { const n = ctx.r(u, v, 4, 73); return n < 0.35 ? 'minecraft:moss_block' : n < 0.6 ? 'minecraft:grass_block' : n < 0.8 ? 'minecraft:podzol' : 'minecraft:mud'; };
  const tipoMargem = (u, v) => { const n = ctx.r(u, v, 5, 74); return n < 0.3 ? 'minecraft:mud' : n < 0.75 ? 'minecraft:grass_block' : 'minecraft:podzol'; };
  const fundoDe = (u, v) => W - 1 - Math.round(3 * suave((20 - lago(u, v)) / 9));
  terreno(ctx, { u1: -26, u2: 26, v1: -28, v2: 26 }, 7, 'minecraft:grass_block', 'minecraft:dirt', (u, v) => {
    if (ilha(u, v) < 10.5) return { topo: W + 1, id: tipoIlha(u, v) };
    if (lago(u, v) < 20) return { topo: fundoDe(u, v), id: h(u, v, 75) < 0.3 ? 'minecraft:clay' : 'minecraft:mud', agua: W };
    return { topo: W, id: tipoMargem(u, v) };
  });
  const naIlha = (u, v) => ilha(u, v) < 10.5;
  const naAgua = (u, v) => !naIlha(u, v) && lago(u, v) < 20 && Math.abs(u) <= 26 && v >= -28 && v <= 26;
  const solo = (u, v) => naIlha(u, v) ? W + 1 : naAgua(u, v) ? fundoDe(u, v) : W;

  // ---- vida do pântano: musgo, vitórias-régias, raízes
  for (let u = -26; u <= 26; u++) for (let v = -28; v <= 26; v++) {
    const k = h(u, v, 76);
    if (naAgua(u, v)) {
      if (k < 0.07) por(u, W + 1, v, 'minecraft:waterlily');
      else if (k > 0.985 && lago(u, v) > 16) { por(u, W, v, 'minecraft:mangrove_roots'); por(u, W + 1, v, 'minecraft:mangrove_roots'); }
    } else if (naIlha(u, v) && k < 0.12) por(u, W + 2, v, 'minecraft:moss_carpet');
  }
  // árvores mortas
  for (const [u, v] of [[-21, -12], [20, -14], [-19, 14], [22, 9], [-9, -1], [10, 13], [14, -22]]) {
    const base = solo(u, v);
    const alto = 5 + Math.floor(h(u, v, 77) * 3);
    for (let y = 1; y <= alto; y++) por(u, base + y, v, 'minecraft:oak_log', { pillar_axis: 'y' });
    const s = h(u, v, 78) < 0.5 ? 1 : -1;
    por(u + s, base + alto - 1, v, 'minecraft:oak_log', { pillar_axis: ctx.eixo(1, 0) });
    por(u + 2 * s, base + alto, v, 'minecraft:oak_log', { pillar_axis: 'y' });
    por(u, base + alto - 2, v - s, 'minecraft:oak_log', { pillar_axis: ctx.eixo(0, 1) });
    por(u, base + alto - 1, v - 2 * s, 'minecraft:oak_log', { pillar_axis: 'y' });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (h(u + a, v + b, 79) < 0.6) por(u + a, base + 1, v + b, 'minecraft:mangrove_roots');
  }

  // ---- serpente de pedra saindo da água (dois arcos e a cabeça de boca aberta)
  const SU = -12;
  for (const vc of [-10, -2]) {
    for (let v = vc - 4; v <= vc + 4; v++) {
      const t = 16 - (v - vc) ** 2;
      if (t < 0) continue;
      const topo = W + Math.round(Math.sqrt(t) * 1.4);
      for (const u of [SU - 1, SU]) {
        por(u, topo, v, h(u, v, 81) < 0.4 ? 'minecraft:moss_block' : 'minecraft:mossy_stone_bricks');
        por(u, topo - 1, v, 'minecraft:mossy_stone_bricks');
        if (topo - 2 > W) por(u, topo - 2, v, 'minecraft:mossy_cobblestone');
      }
    }
  }
  for (let y = fundoDe(SU, 6) + 1; y <= W + 7; y++) for (const u of [SU - 1, SU]) for (const v of [5, 6]) por(u, y, v, h(u, y, 82) < 0.3 ? 'minecraft:mossy_cobblestone' : 'minecraft:mossy_stone_bricks');
  ctx.caixa(SU - 1, SU, W + 8, W + 8, 6, 7, 'minecraft:mossy_stone_bricks'); // nuca
  ctx.caixa(SU - 2, SU + 1, W + 7, W + 9, 2, 5, 'minecraft:mossy_stone_bricks'); // cabeça (olha para a passarela)
  ctx.caixa(SU - 1, SU, W + 10, W + 10, 3, 5, 'minecraft:moss_block');
  ctx.caixa(SU - 2, SU + 1, W + 8, W + 9, 1, 1, 'minecraft:mossy_stone_bricks'); // focinho
  ctx.caixa(SU - 2, SU + 1, W + 6, W + 6, 0, 3, 'minecraft:mossy_stone_bricks'); // queixo aberto
  ctx.caixa(SU - 1, SU, W + 7, W + 7, 0, 2, 'minecraft:air'); // boca
  por(SU - 2, W + 7, 0, 'minecraft:bone_block', { pillar_axis: 'y' }); // presas
  por(SU + 1, W + 7, 0, 'minecraft:bone_block', { pillar_axis: 'y' });
  por(SU - 2, W + 9, 2, 'minecraft:ochre_froglight', { pillar_axis: 'y' }); // olhos
  por(SU + 1, W + 9, 2, 'minecraft:ochre_froglight', { pillar_axis: 'y' });

  // ---- passarela de madeira até a ilha (com buracos para pular)
  let fimV = -28;
  for (let v = -27; v <= 2; v++) { if (naIlha(0, v)) { fimV = v; break; } }
  for (let v = -27; v < fimV; v++) {
    const buraco = v === -15 || v === -14 || v === -8;
    for (let u = -1; u <= 1; u++) if (!buraco || (v === -8 && u === 1)) por(u, W + 1, v, 'minecraft:mangrove_planks');
    for (const s of [-1, 1]) {
      const poste = ((v + 27) % 4) === 0;
      if (poste) {
        for (let y = solo(2 * s, v) + 1; y <= W + 2; y++) por(2 * s, y, v, 'minecraft:mangrove_log', { pillar_axis: 'y' });
        if (((v + 27) / 4) % 2 === 0) por(2 * s, W + 3, v, 'minecraft:soul_lantern', { hanging: false });
      } else if (!buraco && h(v, s, 83) > 0.2) {
        por(2 * s, W + 1, v, 'minecraft:mangrove_planks');
        por(2 * s, W + 2, v, 'minecraft:mangrove_fence');
      }
    }
  }
  ctx.plano.entrada = ctx.centro(0, W + 1, -27);

  // ---- areia movediça (manchas na margem e na beira da ilha)
  const movedica = [];
  for (const [u0, v0, raio] of [[-5, -24, 2.2], [6, -22, 1.8], [-14, -19, 2.4], [15, -11, 2], [0, fimV + 1, 1.6], [8, 2, 1.8], [-7, 9, 1.6]]) {
    for (let u = Math.floor(u0 - raio); u <= Math.ceil(u0 + raio); u++) for (let v = Math.floor(v0 - raio); v <= Math.ceil(v0 + raio); v++) {
      if (Math.hypot(u - u0, v - v0) + (h(u, v, 84) - 0.5) * 0.8 > raio) continue;
      if (naAgua(u, v) || (Math.abs(u) <= 2 && v < fimV)) continue;
      const y = solo(u, v);
      por(u, y, v, 'olimpo:areia_movedica');
      por(u, y - 1, v, 'olimpo:areia_movedica');
      const p = ctx.pos(u, y, v);
      movedica.push([p.x, p.y, p.z]);
    }
  }
  ctx.plano.armadilhas.push({ tipo: 'movedica', blocos: movedica });

  // ---- templo meio afundado no fundo da ilha
  const T1 = 7, T2 = 18;
  const musgo = (u, y, v) => { const n = h(u * 5 + y, v * 3 - y, 85); return n < 0.45 ? 'minecraft:mossy_stone_bricks' : n < 0.65 ? 'minecraft:mossy_cobblestone' : n < 0.8 ? 'minecraft:cracked_stone_bricks' : 'minecraft:stone_bricks'; };
  const piso = W + 2;
  for (let u = -7; u <= 7; u++) for (let v = T1; v <= T2; v++) {
    const afundado = u >= 2 && v >= T2 - 4; // canto de trás que afundou na água
    if (afundado) continue;
    for (let y = solo(u, v) + 1; y <= piso; y++) por(u, y, v, musgo(u, y, v));
  }
  // colunas em volta
  const cols = [];
  for (const u of [-7, -4, -1, 2, 5, 7]) { cols.push([u, T1]); cols.push([u, T2]); }
  for (const v of [10, 13, 16]) { cols.push([-7, v]); cols.push([7, v]); }
  for (const [u, v] of cols) {
    const afundado = u >= 2 && v >= T2 - 4;
    const frente = v === T1 && u >= -1;
    const alto = frente ? 7 : 2 + Math.floor(h(u, v, 86) * 6);
    const de = afundado ? solo(u, v) + 1 : piso + 1;
    for (let y = de; y <= piso + alto; y++) por(u, y, v, musgo(u, y, v));
    if (alto >= 7) por(u, piso + 8, v, 'minecraft:chiseled_stone_bricks');
  }
  // frontão quebrado (só o lado direito ficou de pé)
  for (let u = -1; u <= 7; u++) por(u, piso + 9, T1, musgo(u, 9, T1));
  for (let u = 0; u <= 5; u++) por(u, piso + 10, T1, musgo(u, 10, T1));
  for (let u = 1; u <= 3; u++) por(u, piso + 11, T1, musgo(u, 11, T1));
  por(3, piso + 10, T1, 'minecraft:ochre_froglight', { pillar_axis: 'y' });
  // cela (sala do tesouro)
  for (let u = -4; u <= 4; u++) for (let v = T1 + 2; v <= T2 - 2; v++) {
    const parede = Math.abs(u) === 4 || v === T1 + 2 || v === T2 - 2;
    if (!parede) continue;
    if (v === T1 + 2 && Math.abs(u) <= 1) continue; // porta
    if (u >= 2 && v >= T2 - 4) continue;
    const alto = 5 + Math.round(ctx.r(u, v, 3, 87) * 2);
    for (let y = 1; y <= alto; y++) por(u, piso + y, v, musgo(u, y, v));
  }
  for (const s of [-1, 1]) por(4 * s, piso + 3, 12, 'minecraft:ochre_froglight', { pillar_axis: 'y' });
  por(0, piso + 4, T2 - 2, 'minecraft:pearlescent_froglight', { pillar_axis: 'y' });
  por(-2, piso + 1, T2 - 3, 'minecraft:bone_block', { pillar_axis: 'x' });
  bau(ctx, 0, piso + 1, T2 - 3, 0, -1);
  chaoFalso(ctx, -1, 1, T1 + 3, T1 + 4, piso, 'minecraft:mossy_stone_bricks');
  flechas(ctx, [-3, 3, T1 + 5, T1 + 6, piso + 1], [[-4, piso + 2, T1 + 5, 1, 0], [4, piso + 2, T1 + 6, -1, 0]]);
  // uma coluna caída dentro da água, na frente
  for (let k = 0; k < 6; k++) por(-10 + k, W, -3 + Math.round(k * 0.4), 'minecraft:mossy_stone_bricks');
  // ossos no pátio da ilha
  for (const [u, v] of [[-4, -1], [5, 1], [-2, 3], [3, -3]]) por(u, W + 2, v, 'minecraft:bone_block', { pillar_axis: h(u, v, 88) < 0.5 ? 'x' : 'z' });

  ctx.plano.chefe = ctx.centro(0, W + 2, 1);
  for (const [u, v] of [[-8, -8], [11, -4], [-12, 12], [13, 10], [-6, -12], [7, -12], [0, 21], [-20, 2]]) {
    guarda(ctx, u, naAgua(u, v) ? W : solo(u, v) + 1, v);
  }
}

// ================================================================== 4. FORJA DO CICLOPE
function forja(ctx) {
  const { y0, por, h } = ctx;
  const FR = -6, FUNDO = 21; // parede da frente (penhasco) e do fundo do salão
  terreno(ctx, { u1: -28, u2: 28, v1: -29, v2: 31 }, 7, 'minecraft:stone', 'minecraft:stone', (u, v) => {
    if (v < FR - 1 && Math.abs(u) <= 16) {
      const n = ctx.r(u, v, 4, 91);
      return { topo: y0, id: n < 0.3 ? 'minecraft:blackstone' : n < 0.55 ? 'minecraft:gravel' : n < 0.8 ? 'minecraft:coarse_dirt' : 'minecraft:basalt' };
    }
    return { topo: y0, id: 'minecraft:stone' };
  });
  // ---- o morro (a forja fica escavada dentro dele)
  const altM = (u, v) => {
    if (v < FR) return 0;
    const e = 1 - (u / 25) ** 2 - ((v - 7) / 17) ** 2;
    let a = e > 0 ? 24 * Math.sqrt(e) : 0;
    const cobre = 17 - 2 * Math.max(0, Math.abs(u) - 12) - 2 * Math.max(0, v - FUNDO - 1);
    a = Math.max(a, cobre);
    if (Math.abs(u) <= 9 && v <= FR + 3) a = Math.max(a, 21 - Math.abs(u) * 0.5); // testa em cima do olho
    a += (ctx.r(u, v, 6, 92) - 0.5) * 4;
    return Math.max(0, Math.round(a));
  };
  const rocha = (u, y, v) => {
    const faixa = Math.floor((y + ctx.r(u, v, 9, 93) * 4) / 3) % 4;
    if (h(u * 3 + y, v, 94) < 0.08) return 'minecraft:cobblestone';
    return ['minecraft:stone', 'minecraft:andesite', 'minecraft:tuff', 'minecraft:stone'][faixa];
  };
  for (let u = -30; u <= 30; u++) for (let v = FR; v <= 34; v++) {
    const a = altM(u, v);
    if (a <= 0) continue;
    const [x, z] = ctx.mundo(u, v);
    if (a > 2) ctx.plano.enchimentos.push([x, y0 + 1, y0 + a - 2, z, 'minecraft:stone']);
    const viz = Math.min(altM(u + 1, v), altM(u - 1, v), altM(u, v + 1), altM(u, v - 1));
    for (let y = Math.max(1, Math.min(a - 1, viz + 1)); y <= a; y++) por(u, y0 + y, v, rocha(u, y, v));
    if (a >= 21 && h(u, v, 100) < 0.85) por(u, y0 + a, v, 'minecraft:snow');
    else if (a <= 6 && h(u, v, 95) < 0.5) por(u, y0 + a, v, 'minecraft:coarse_dirt');
  }

  // ---- salão escavado
  const teto = (u) => Math.abs(u) <= 4 ? y0 + 13 : Math.abs(u) <= 7 ? y0 + 12 : y0 + 11;
  const tijoloP = (u, y, v) => h(u * 7 + y, v * 3, 96) < 0.15 ? 'minecraft:cracked_polished_blackstone_bricks' : 'minecraft:polished_blackstone_bricks';
  for (let u = -11; u <= 11; u++) for (let v = FR; v <= FUNDO; v++) {
    const parede = Math.abs(u) === 11 || v === FR || v === FUNDO;
    const t = teto(Math.abs(u) === 11 ? 10 : u);
    if (parede) {
      for (let y = y0; y <= y0 + 14; y++) if (y <= t || v === FR) por(u, y, v, tijoloP(u, y, v));
      continue;
    }
    por(u, y0, v, h(u, v, 97) < 0.15 ? 'minecraft:cracked_polished_blackstone_bricks' : 'minecraft:polished_blackstone_bricks');
    for (let y = y0 + 1; y < t; y++) por(u, y, v, 'minecraft:air');
    por(u, t, v, tijoloP(u, t, v));
  }
  // luzes no teto
  for (let v = -2; v <= FUNDO - 2; v += 6) { por(0, y0 + 13, v, 'minecraft:shroomlight'); for (const s of [-1, 1]) por(6 * s, y0 + 12, v + 3, 'minecraft:shroomlight'); }
  // correntes com lanternas
  for (const s of [-1, 1]) for (const v of [1, 7, 13]) {
    const u = 4 * s;
    for (let y = y0 + 10; y <= y0 + 12; y++) por(u, y, v, 'minecraft:iron_chain', { pillar_axis: 'y' });
    por(u, y0 + 9, v, 'minecraft:lantern', { hanging: true });
  }
  // canais de lava dos dois lados
  for (const s of [-1, 1]) for (let v = -3; v <= 15; v++) {
    por(7 * s, y0, v, 'minecraft:lava');
    por(7 * s, y0 - 1, v, 'minecraft:polished_blackstone');
    for (const k of [6, 8]) por(k * s, y0 + 1, v, 'minecraft:polished_blackstone_brick_slab', { 'minecraft:vertical_half': 'bottom' });
  }
  // nichos dos autômatos nas paredes
  for (const s of [-1, 1]) for (const v of [-1, 5, 11, 17]) {
    for (let y = y0 + 1; y <= y0 + 3; y++) { por(11 * s, y, v, 'minecraft:air'); por(12 * s, y, v, 'minecraft:polished_blackstone_bricks'); }
    por(11 * s, y0, v, 'minecraft:polished_blackstone');
    por(11 * s, y0 + 4, v, 'minecraft:chiseled_polished_blackstone');
    por(12 * s, y0 + 1, v - 1, 'minecraft:polished_blackstone_bricks'); por(12 * s, y0 + 1, v + 1, 'minecraft:polished_blackstone_bricks');
    guarda(ctx, 11 * s, y0 + 1, v);
  }
  // oficina nos corredores do lado
  for (const s of [-1, 1]) {
    por(9 * s, y0 + 1, 2, 'minecraft:anvil', { 'minecraft:cardinal_direction': ctx.lado(0, 1) });
    por(10 * s, y0 + 1, 8, 'minecraft:smithing_table');
    por(10 * s, y0 + 1, 14, 'minecraft:lit_blast_furnace', { 'minecraft:cardinal_direction': ctx.lado(-s, 0) });
    por(10 * s, y0 + 2, 14, 'minecraft:lit_blast_furnace', { 'minecraft:cardinal_direction': ctx.lado(-s, 0) });
    por(9 * s, y0 + 1, 18, 'minecraft:cauldron');
  }
  // bigorna gigante
  ctx.caixa(-2, 2, y0 + 1, y0 + 1, -1, 1, 'minecraft:polished_blackstone');
  ctx.caixa(-1, 1, y0 + 2, y0 + 2, 0, 0, 'minecraft:iron_block');
  ctx.caixa(-3, 3, y0 + 3, y0 + 3, -1, 1, 'minecraft:iron_block');
  por(4, y0 + 3, 0, 'minecraft:iron_block');
  // fornalha gigante no meio, com coifa e chaminé que sai lá em cima
  const HV = 13; // centro da fornalha
  for (let u = -2; u <= 2; u++) for (let v = HV - 2; v <= HV + 2; v++) {
    const dentro = Math.abs(u) <= 1 && Math.abs(v - HV) <= 1;
    por(u, y0 + 1, v, dentro ? 'minecraft:lava' : 'minecraft:polished_blackstone_bricks');
    if (dentro) por(u, y0, v, 'minecraft:polished_blackstone');
  }
  for (const su of [-2, 2]) for (const sv of [-2, 2]) for (let y = y0 + 2; y <= y0 + 6; y++) por(su, y, HV + sv, 'minecraft:polished_basalt', { pillar_axis: 'y' });
  const topoChamine = y0 + altM(0, HV) + 4;
  for (let y = y0 + 7; y <= topoChamine; y++) for (let u = -2; u <= 2; u++) for (let v = HV - 2; v <= HV + 2; v++) {
    const ext = Math.abs(u) === 2 || Math.abs(v - HV) === 2;
    const meio = u === 0 && v === HV;
    if (y <= y0 + 9) por(u, y, v, ext ? 'minecraft:brick_block' : 'minecraft:air'); // coifa
    else if (y === y0 + 10) por(u, y, v, meio ? 'minecraft:air' : 'minecraft:brick_block');
    else if (!ext) por(u, y, v, meio && y < topoChamine ? 'minecraft:air' : 'minecraft:brick_block'); // chaminé
  }
  por(0, topoChamine + 1, HV, 'minecraft:campfire', { 'minecraft:cardinal_direction': 'south', extinguished: false });
  // chaminés menores
  for (const s of [-1, 1]) {
    const u = 9 * s, v = 18, top = y0 + altM(u, v) + 4;
    for (let y = y0 + altM(u, v) - 1; y <= top; y++) ctx.caixa(u - 1, u + 1, y, y, v - 1, v + 1, 'minecraft:brick_block');
    por(u, top + 1, v, 'minecraft:campfire', { 'minecraft:cardinal_direction': 'south', extinguished: false });
  }
  // estrado do tesouro no fundo
  for (let u = -5; u <= 5; u++) {
    for (let v = 18; v <= FUNDO - 1; v++) por(u, y0 + 1, v, 'minecraft:polished_blackstone');
    por(u, y0 + 1, 17, 'minecraft:polished_blackstone_brick_stairs', ctx.escada(0, 1));
  }
  bau(ctx, 0, y0 + 2, FUNDO - 1, 0, -1);
  for (const s of [-1, 1]) {
    por(2 * s, y0 + 2, FUNDO - 1, 'minecraft:lit_blast_furnace', { 'minecraft:cardinal_direction': ctx.lado(0, -1) });
    por(4 * s, y0 + 2, FUNDO - 1, 'minecraft:raw_iron_block');
    por(4 * s, y0 + 3, FUNDO - 1, 'minecraft:gold_block');
  }
  chaoFalso(ctx, -5, -3, 4, 6, y0, 'minecraft:polished_blackstone_bricks');
  chaoFalso(ctx, 3, 5, 8, 10, y0, 'minecraft:polished_blackstone_bricks');
  ctx.plano.chefe = ctx.centro(0, y0 + 1, 6);

  // ---- fachada: boca com dentes e o olho gigante
  for (let u = -3; u <= 3; u++) for (let y = y0 + 1; y <= y0 + 7; y++) {
    const borda = Math.abs(u) === 3 || y === y0 + 7;
    if (borda) { por(u, y, FR - 1, 'minecraft:polished_blackstone_bricks'); por(u, y, FR, 'minecraft:polished_blackstone_bricks'); }
    else { por(u, y, FR - 1, 'minecraft:air'); por(u, y, FR, 'minecraft:air'); }
  }
  for (const u of [-2, 0, 2]) por(u, y0 + 6, FR - 1, 'minecraft:bone_block', { pillar_axis: 'y' });
  const OY = y0 + 13;
  for (let u = -6; u <= 6; u++) for (let y = OY - 6; y <= OY + 6; y++) {
    const d = Math.hypot(u, y - OY);
    if (d <= 1.5) por(u, y, FR, 'minecraft:obsidian');
    else if (d <= 2.9) por(u, y, FR, 'minecraft:shroomlight');
    else if (d <= 4.2) por(u, y, FR, 'minecraft:smooth_quartz');
    else if (d <= 5.1 && y >= OY - 3) por(u, y, FR - 1, 'minecraft:polished_blackstone_bricks');
  }
  for (let u = -7; u <= 7; u++) por(u, OY + 6 - Math.floor(Math.abs(u) / 3), FR - 1, 'minecraft:polished_blackstone_bricks'); // sobrancelha
  for (const s of [-1, 1]) for (let y = y0 + 1; y <= y0 + 9; y++) por(5 * s, y, FR - 1, 'minecraft:polished_basalt', { pillar_axis: 'y' });
  flechas(ctx, [-2, 2, FR - 1, FR, y0 + 1], [[-3, y0 + 2, FR, 1, 0], [3, y0 + 2, FR - 1, -1, 0]]);

  // ---- pátio da forja
  for (let v = -29; v <= FR - 2; v++) for (let u = -2; u <= 2; u++) por(u, y0, v, Math.abs(u) === 2 ? 'minecraft:polished_blackstone' : 'minecraft:polished_blackstone_bricks');
  for (const s of [-1, 1]) {
    // martelos gigantes
    for (let y = 1; y <= 5; y++) por(7 * s, y0 + y, -9, 'minecraft:dark_oak_log', { pillar_axis: 'y' });
    ctx.caixa(7 * s, 7 * s, y0 + 6, y0 + 7, -10, -8, 'minecraft:iron_block');
    // montes de minério e carvão
    /** @type {[number, number, string, string][]} */
    const montes = [[11 * s, -20, 'minecraft:raw_iron_block', 'minecraft:iron_ore'], [12 * s, -13, 'minecraft:coal_block', 'minecraft:coal_ore']];
    for (const [u0, v0, id1, id2] of montes) {
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const alt = Math.round(2.4 - Math.hypot(a, b) + h(a, b + u0, 98) * 0.8);
        for (let y = 1; y <= alt; y++) por(u0 + a, y0 + y, v0 + b, h(a * 3 + y, b + v0, 99) < 0.6 ? id1 : id2);
      }
    }
    // tanque de água para esfriar o metal
    for (let u = 4; u <= 6; u++) for (let v = -19; v <= -14; v++) {
      const borda = u === 4 || u === 6 || v === -19 || v === -14;
      por(u * s, y0 + 1, v, borda ? 'minecraft:polished_blackstone' : 'minecraft:water');
    }
    por(5 * s, y0 + 1, -12, 'minecraft:anvil', { 'minecraft:cardinal_direction': ctx.lado(1, 0) });
    braseiro(ctx, 3 * s, y0 + 1, -25, 'minecraft:polished_blackstone');
    braseiro(ctx, 3 * s, y0 + 1, -13, 'minecraft:polished_blackstone');
    guarda(ctx, 9 * s, y0 + 1, -16);
  }
  ctx.plano.entrada = ctx.centro(0, y0 + 1, -27);
}

// ------------------------------------------------------------------ entrada principal
const PLANTAS = { minotauro: labirinto, medusa: jardim, hidra: pantano, ciclope: forja };

/**
 * Planta de um covil.
 * cfg = { cx, cz, rot, y0, semente? }  (y0 = altura do chão do covil)
 * chao(x,z) -> { y: topo do chão, raw: topo com árvores, id: bloco do topo }
 */
export function planejarCovil(tipo, cfg, chao) {
  const plantar = PLANTAS[tipo];
  if (!plantar) throw new Error('covil desconhecido: ' + tipo);
  const ctx = contexto(tipo, cfg, chao);
  plantar(ctx);
  return ctx.plano;
}

/** Tamanho que o covil ocupa (para carregar a área antes de construir). */
export function areaDoCovil(tipo, cfg) {
  const m = { minotauro: [-36, 36, -44, 36], medusa: [-34, 34, -36, 34], hidra: [-33, 33, -35, 33], ciclope: [-35, 35, -36, 38] }[tipo];
  const pts = [[m[0], m[2]], [m[1], m[2]], [m[0], m[3]], [m[1], m[3]]].map(([u, v]) => giro(cfg.rot, u, v));
  const xs = pts.map((p) => cfg.cx + p[0]), zs = pts.map((p) => cfg.cz + p[1]);
  return { min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
}
