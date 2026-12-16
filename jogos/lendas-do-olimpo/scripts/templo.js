// Lendas do Olimpo — planta do Monte do Olimpo (montanha, escadaria e templo).
// Este arquivo só calcula ONDE vai cada bloco; quem coloca os blocos é o main.js.
// Não usa nada do Minecraft, então também roda fora do jogo (para a prévia).

// ------------------------------------------------------------------ medidas
export const MONTE = {
  A: 15,        // meia-largura do platô (eixo u)
  B: 25,        // meio-comprimento do platô (eixo v)
  VC: 2.5,      // centro do platô no eixo v
  ALTURA: 22,   // altura do platô acima do chão
  ENCOSTA: 18,  // largura da encosta (do platô até o chão)
  TV: 11,       // centro do templo no eixo v
  ALTAR_V: -9,  // altar na frente do templo
  ARENA_V: -16, // onde os chefões aparecem (no pátio)
};
const M = MONTE;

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

// ------------------------------------------------------------------ giro (a frente do templo olha para onde o jogador nasceu)
// rot 0: frente para -z | 1: frente para +x | 2: frente para +z | 3: frente para -x
function giro(rot, u, v) {
  switch (rot & 3) {
    case 0: return [u, v];
    case 1: return [-v, u];
    case 2: return [-u, -v];
    default: return [v, -u];
  }
}
// direção local (du,dv) -> weirdo_direction da escada (lado que sobe)
function dirEscada(rot, du, dv) {
  const [x, z] = giro(rot, du, dv);
  if (x > 0) return 0;
  if (x < 0) return 1;
  if (z > 0) return 2;
  return 3;
}
// eixo local 'u' ou 'v' -> eixo do mundo 'x' ou 'z'
function eixo(rot, e) {
  const impar = (rot & 1) === 1;
  if (e === 'u') return impar ? 'z' : 'x';
  return impar ? 'x' : 'z';
}

// ------------------------------------------------------------------ perfil da montanha
function noPlato(u, v) {
  const q = Math.pow(Math.pow(Math.abs(u) / M.A, 4) + Math.pow(Math.abs(v - M.VC) / M.B, 4), 0.25);
  return q;
}
// picos de rocha em volta do platô (fazem parecer uma montanha de verdade)
const PICOS = [
  { u: -19, v: 30, h: 13, r: 17 },
  { u: 21, v: 25, h: 9, r: 14 },
  { u: 2, v: 37, h: 16, r: 19 },
  { u: -24, v: 6, h: 5, r: 11 },
];
// limites (u,v) de tudo que a montanha pode ocupar
function limites() {
  const R = M.ENCOSTA + 4;
  let uMin = -M.A - R, uMax = M.A + R, vMin = Math.floor(M.VC - M.B - R), vMax = Math.ceil(M.VC + M.B + R);
  for (const p of PICOS) {
    uMin = Math.min(uMin, p.u - p.r - 3); uMax = Math.max(uMax, p.u + p.r + 3);
    vMin = Math.min(vMin, p.v - p.r - 3); vMax = Math.max(vMax, p.v + p.r + 3);
  }
  return { uMin, uMax, vMin, vMax };
}
function alturaPicos(u, v, semente) {
  let melhor = 0;
  for (const [i, p] of PICOS.entries()) {
    const d = Math.hypot(u - p.u, v - p.v) + (ruido(u, v, 4, semente + 20 + i) - 0.5) * 5;
    if (d >= p.r) continue;
    const t = d / p.r;
    melhor = Math.max(melhor, M.ALTURA + p.h - (M.ALTURA + p.h) * Math.pow(t, 0.8) * 0.85 - 0.15 * (M.ALTURA + p.h) * t * t);
  }
  return melhor;
}

/** altura (acima do chão base) da montanha no ponto local (u,v); 0 = fora da montanha */
export function alturaMonte(u, v, semente) {
  const q = noPlato(u, v);
  if (q <= 1) return M.ALTURA;
  return Math.max(alturaBase(u, v, q, semente), alturaPicos(u, v, semente));
}
function alturaBase(u, v, q, semente) {
  const ang = Math.atan2(v - M.VC, u);
  const c = Math.cos(ang), s = Math.sin(ang);
  const raio = M.A * c * c + M.B * s * s;
  let d = (q - 1) * raio;
  // bordas irregulares e cristas descendo a encosta
  d += (ruido(u, v, 9, semente) - 0.5) * 7;
  d += Math.sin(ang * 5 + semente) * 2.2 * Math.min(1, Math.max(0, d) / 6);
  if (d <= 0) return M.ALTURA;
  const t = d / M.ENCOSTA;
  if (t >= 1) return 0;
  let h = M.ALTURA * Math.pow(1 - t, 1.6);
  h += (ruido(u, v, 5, semente + 7) - 0.5) * 4 * t * (1 - t) * 4;
  return Math.max(0, Math.min(M.ALTURA - 1, h));
}

// ------------------------------------------------------------------ materiais
const ROCHAS = ['minecraft:stone', 'minecraft:andesite', 'minecraft:stone', 'minecraft:calcite', 'minecraft:stone', 'minecraft:tuff', 'minecraft:andesite', 'minecraft:stone'];
function rocha(x, y, z, semente) {
  const camada = Math.floor((y + ruido(x, z, 11, semente + 3) * 4) / 2.5);
  const r = hash(x, y * 31 + z, semente + 5);
  if (r < 0.06) return 'minecraft:cobblestone';
  if (r < 0.1) return 'minecraft:gravel';
  return ROCHAS[((camada % ROCHAS.length) + ROCHAS.length) % ROCHAS.length];
}
const NATURAIS = /^minecraft:(grass_block|dirt|coarse_dirt|podzol|sand|red_sand|snow|mycelium|moss_block|mud|gravel|clay|dirt_with_roots|pale_moss_block)$/;

// ------------------------------------------------------------------ a planta
/**
 * @param {{cx:number, cz:number, rot:number, y0:number}} cfg  centro, giro e altura do chão
 * @param {(x:number, z:number) => ({y:number, raw:number, id:string}|undefined)} chao  chão natural de cada coluna
 */
export function planejarMonte(cfg, chao) {
  const { cx, cz, rot, y0 } = cfg;
  const semente = (Math.abs(cx * 73 + cz * 151) % 997) + 1;
  const YT = y0 + M.ALTURA; // topo do platô
  const blocos = new Map(); // "x,y,z" -> [x,y,z,id,estados|null,soNoAr]
  const enchimentos = []; // [x,y1,y2,z,id]  colunas inteiras de um bloco só
  const mundo = (u, v) => { const [dx, dz] = giro(rot, u, v); return [cx + dx, cz + dz]; };
  const por = (u, y, v, id, est = null, soAr = false) => {
    const [x, z] = mundo(u, v);
    blocos.set(x + ',' + y + ',' + z, [x, y, z, id, est, soAr]);
  };
  const tira = (u, y, v) => {
    const [x, z] = mundo(u, v);
    blocos.delete(x + ',' + y + ',' + z);
  };
  const caixa = (u1, u2, y1, y2, v1, v2, id, est = null) => {
    for (let u = u1; u <= u2; u++) for (let v = v1; v <= v2; v++) for (let y = y1; y <= y2; y++) por(u, y, v, id, est);
  };

  // ---------------- 1. altura final de cada coluna
  const { uMin, uMax, vMin, vMax } = limites();
  const colunas = new Map(); // "u,v" -> {g, raw, id, topo, monte}
  const chaoDe = new Map();
  const pegarChao = (u, v) => {
    const k = u + ',' + v;
    if (chaoDe.has(k)) return chaoDe.get(k);
    const [x, z] = mundo(u, v);
    const c = chao(x, z) || { y: y0, raw: y0, id: 'minecraft:grass_block' };
    chaoDe.set(k, c);
    return c;
  };
  for (let u = uMin; u <= uMax; u++) {
    for (let v = vMin; v <= vMax; v++) {
      const h = alturaMonte(u, v, semente);
      const c = pegarChao(u, v);
      const monte = h > 0 ? y0 + Math.round(h) : -9999;
      const plato = noPlato(u, v) <= 1 || (h === M.ALTURA && alturaPicos(u, v, semente) < M.ALTURA) || (Math.abs(u) <= 14 && v >= -22 && v <= M.TV + 17);
      colunas.set(u + ',' + v, { g: c.y, raw: c.raw, id: c.id, topo: plato ? YT : Math.max(monte, c.y), monte: plato ? YT : monte, plato });
    }
  }
  const sup = (u, v) => { const c = colunas.get(u + ',' + v); return c ? c.topo : pegarChao(u, v).y; };

  // ---------------- 2. montanha (pedra por dentro, camadas de rocha nas paredes, neve no alto)
  for (const [k, c] of colunas) {
    if (c.monte <= c.g && !c.plato) continue; // o chão natural já é mais alto aqui
    const [u, v] = k.split(',').map(Number);
    const [x, z] = mundo(u, v);
    const T = c.plato ? YT : c.monte;
    const minViz = Math.min(sup(u + 1, v), sup(u - 1, v), sup(u, v + 1), sup(u, v - 1), T);
    if (T > c.g) {
      const base = Math.max(c.g + 1, y0 - 30);
      if (minViz - 1 >= base) enchimentos.push([x, base, minViz - 1, z, 'minecraft:stone']);
      for (let y = Math.max(base, minViz); y < T; y++) blocos.set(x + ',' + y + ',' + z, [x, y, z, rocha(x, y, z, semente), null, false]);
    }
    // limpa árvores e terra acima (no platô, abre espaço para o templo)
    const limparAte = c.plato ? Math.max(c.raw, T + 24) : c.raw;
    if (limparAte > T) enchimentos.push([x, T + 1, limparAte, z, 'minecraft:air']);
    // bloco do topo
    const rel = T - y0;
    const linhaNeve = M.ALTURA - 3 + Math.round((ruido(u, v, 6, semente + 9) - 0.5) * 8);
    const mancha = ruido(u, v, 5, semente + 19) > 0.62 && rel >= M.ALTURA - 9;
    let topo;
    if (c.plato || rel >= linhaNeve || (mancha && T - minViz <= 1)) topo = 'minecraft:snow';
    else if (rel < 4) topo = NATURAIS.test(c.id) ? c.id : 'minecraft:grass_block';
    else if (rel < 10 && T - minViz <= 1 && hash(x, z, semente + 11) < 0.55) topo = 'minecraft:grass_block';
    else topo = rocha(x, T, z, semente);
    blocos.set(x + ',' + T + ',' + z, [x, T, z, topo, null, false]);
    if (topo === 'minecraft:grass_block' && T > c.g) {
      for (let y = T - 1; y >= Math.max(T - 2, c.g + 1); y--) blocos.set(x + ',' + y + ',' + z, [x, y, z, 'minecraft:dirt', null, false]);
    }
    if (topo === 'minecraft:snow' && hash(x, z, semente + 13) < 0.5) {
      blocos.set(x + ',' + (T + 1) + ',' + z, [x, T + 1, z, 'minecraft:snow_layer', { height: hash(x, z, semente + 17) < 0.6 ? 0 : 1 }, true]);
    }
  }

  // ---------------- 3. pátio (arena) na frente do templo
  const TV = M.TV;
  const PATIO = { u: 13, v1: -20, v2: TV - 16 };
  for (let u = -PATIO.u; u <= PATIO.u; u++) {
    for (let v = PATIO.v1; v <= PATIO.v2; v++) {
      const borda = Math.abs(u) === PATIO.u || v === PATIO.v1;
      let id = 'minecraft:smooth_stone';
      if (borda) id = 'minecraft:quartz_bricks';
      else if (Math.abs(u) <= 2) id = 'minecraft:smooth_quartz';
      else if ((u + v) % 4 === 0) id = 'minecraft:polished_andesite';
      por(u, YT, v, id);
      tira(u, YT + 1, v);
    }
  }
  // calçada em volta do templo
  for (let u = -12; u <= 12; u++) {
    for (let v = TV - 16; v <= TV + 16; v++) {
      if (Math.abs(u) <= 10 && Math.abs(v - TV) <= 14) continue;
      por(u, YT, v, Math.abs(u) === 12 || v === TV + 16 ? 'minecraft:quartz_bricks' : 'minecraft:smooth_stone');
      tira(u, YT + 1, v);
    }
  }
  // mureta do pátio, com lanternas (abertura no meio para a escadaria)
  for (let v = PATIO.v1; v <= PATIO.v2; v++) {
    for (const u of [-PATIO.u, PATIO.u]) {
      por(u, YT + 1, v, 'minecraft:quartz_bricks');
      if ((v - PATIO.v1) % 4 === 0) por(u, YT + 2, v, 'minecraft:lantern', { hanging: false });
    }
  }
  for (let u = -PATIO.u; u <= PATIO.u; u++) {
    if (Math.abs(u) <= 3) continue;
    por(u, YT + 1, PATIO.v1, 'minecraft:quartz_bricks');
    if (Math.abs(u) % 4 === 1) por(u, YT + 2, PATIO.v1, 'minecraft:lantern', { hanging: false });
  }
  // braseiros (fogo em cima de ouro)
  const braseiro = (u, y, v) => { por(u, y, v, 'minecraft:gold_block'); por(u, y + 1, v, 'minecraft:campfire', { extinguished: false }); };
  braseiro(-PATIO.u + 1, YT + 1, PATIO.v1 + 1);
  braseiro(PATIO.u - 1, YT + 1, PATIO.v1 + 1);
  braseiro(-PATIO.u + 1, YT + 1, PATIO.v2);
  braseiro(PATIO.u - 1, YT + 1, PATIO.v2);

  // altar de sacrifício na frente do templo (como nos templos gregos de verdade)
  const AV = M.ALTAR_V;
  caixa(-1, 1, YT + 1, YT + 1, AV - 1, AV + 1, 'minecraft:quartz_block');
  por(0, YT + 1, AV, 'minecraft:chiseled_quartz_block');
  por(0, YT + 2, AV, 'olimpo:altar');
  for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) por(du, YT + 2, AV + dv, 'minecraft:light_weighted_pressure_plate', { redstone_signal: 0 });
  braseiro(-3, YT + 1, AV);
  braseiro(3, YT + 1, AV);

  // estátuas de guerreiros guardando a entrada do pátio
  const guerreiro = (u, v, lado) => {
    por(u, YT + 1, v, 'minecraft:chiseled_quartz_block');
    por(u, YT + 2, v, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    por(u, YT + 3, v, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    por(u, YT + 4, v, 'minecraft:smooth_quartz');
    por(u, YT + 5, v, 'minecraft:chiseled_quartz_block');
    por(u, YT + 6, v, 'minecraft:light_weighted_pressure_plate', { redstone_signal: 0 });
    por(u + lado, YT + 4, v, 'minecraft:gold_block'); // escudo
    por(u - lado, YT + 3, v, 'minecraft:end_rod', { facing_direction: 1 }); // lança
    por(u - lado, YT + 4, v, 'minecraft:end_rod', { facing_direction: 1 });
    por(u - lado, YT + 5, v, 'minecraft:end_rod', { facing_direction: 1 });
  };
  guerreiro(-5, PATIO.v1 + 2, -1);
  guerreiro(5, PATIO.v1 + 2, 1);

  // ---------------- 4. o templo (8 colunas na frente, como o Partenon)
  const F = YT + 3; // piso do templo
  // três degraus (crepidoma)
  caixa(-10, 10, YT + 1, YT + 1, TV - 14, TV + 14, 'minecraft:smooth_quartz');
  caixa(-9, 9, YT + 2, YT + 2, TV - 13, TV + 13, 'minecraft:smooth_quartz');
  caixa(-8, 8, YT + 3, YT + 3, TV - 12, TV + 12, 'minecraft:quartz_block');
  // escadinha de entrada no meio da frente
  const sobeTemplo = dirEscada(rot, 0, 1);
  for (let u = -2; u <= 2; u++) {
    por(u, YT + 1, TV - 15, 'minecraft:smooth_quartz_stairs', { weirdo_direction: sobeTemplo, upside_down_bit: false });
    por(u, YT + 2, TV - 14, 'minecraft:smooth_quartz_stairs', { weirdo_direction: sobeTemplo, upside_down_bit: false });
    por(u, YT + 3, TV - 13, 'minecraft:smooth_quartz_stairs', { weirdo_direction: sobeTemplo, upside_down_bit: false });
  }
  // colunas
  const posColunas = [];
  for (let u = -7; u <= 7; u += 2) { posColunas.push([u, TV - 11]); posColunas.push([u, TV + 11]); }
  for (let t = -9; t <= 9; t += 2) { posColunas.push([-7, TV + t]); posColunas.push([7, TV + t]); }
  for (const [u, v] of posColunas) {
    por(u, F + 1, v, 'minecraft:chiseled_quartz_block');
    for (let y = F + 2; y <= F + 7; y++) por(u, y, v, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    por(u, F + 8, v, 'minecraft:chiseled_quartz_block');
  }
  // arquitrave (teto) e friso com ouro
  caixa(-8, 8, F + 9, F + 9, TV - 12, TV + 12, 'minecraft:smooth_quartz');
  caixa(-8, 8, F + 10, F + 10, TV - 12, TV + 12, 'minecraft:quartz_block');
  for (let u = -8; u <= 8; u++) {
    for (const v of [TV - 12, TV + 12]) por(u, F + 10, v, Math.abs(u) % 2 === 1 ? 'minecraft:chiseled_quartz_block' : 'minecraft:gold_block');
  }
  for (let t = -11; t <= 11; t++) {
    for (const u of [-8, 8]) por(u, F + 10, TV + t, Math.abs(t) % 2 === 1 ? 'minecraft:chiseled_quartz_block' : 'minecraft:gold_block');
  }
  // cornija e telhado de duas águas (inclinação baixa, como os templos gregos)
  const RT = F + 11;
  caixa(-9, 9, RT, RT, TV - 13, TV + 13, 'minecraft:smooth_quartz');
  for (let u = -9; u <= 9; u++) {
    const e = 9 - Math.abs(u); // meios-blocos acima da cornija
    const cheios = Math.floor(e / 2);
    for (let v = TV - 13; v <= TV + 13; v++) {
      for (let y = RT + 1; y <= RT + cheios; y++) por(u, y, v, 'minecraft:smooth_quartz');
      if (e % 2 === 1) por(u, RT + cheios + 1, v, 'minecraft:smooth_quartz_slab', { 'minecraft:vertical_half': 'bottom' });
    }
  }
  // cumeeira e enfeites de ouro (acrotérios)
  for (let v = TV - 13; v <= TV + 13; v++) por(0, RT + 5, v, 'minecraft:smooth_quartz_slab', { 'minecraft:vertical_half': 'bottom' });
  for (const v of [TV - 13, TV + 13]) {
    por(0, RT + 5, v, 'minecraft:gold_block');
    por(0, RT + 6, v, 'minecraft:light_weighted_pressure_plate', { redstone_signal: 0 });
    por(-9, RT + 1, v, 'minecraft:gold_block');
    por(9, RT + 1, v, 'minecraft:gold_block');
    // frontão: fundo azul com figuras de ouro
    for (let u = -6; u <= 6; u++) {
      const e = 9 - Math.abs(u);
      const alto = Math.floor(e / 2);
      for (let y = RT + 1; y <= RT + alto - 1; y++) por(u, y, v, 'minecraft:lapis_block');
    }
    for (const [u, y] of [[0, RT + 1], [0, RT + 2], [0, RT + 3], [-3, RT + 1], [3, RT + 1], [-3, RT + 2], [3, RT + 2]]) por(u, y, v, 'minecraft:gold_block');
  }
  // cela (sala interna) com porta
  for (let u = -5; u <= 5; u++) {
    for (let t = -8; t <= 8; t++) {
      const parede = Math.abs(u) === 5 || Math.abs(t) === 8;
      for (let y = F + 1; y <= F + 8; y++) {
        if (parede) por(u, y, TV + t, y === F + 1 ? 'minecraft:chiseled_quartz_block' : 'minecraft:quartz_bricks');
        else tira(u, y, TV + t);
      }
    }
  }
  for (let u = -1; u <= 1; u++) for (let y = F + 1; y <= F + 5; y++) tira(u, y, TV - 8);
  for (let u = -1; u <= 1; u++) por(u, F + 6, TV - 8, 'minecraft:gold_block');
  // chão da cela: xadrez com tapete vermelho até a estátua
  for (let u = -4; u <= 4; u++) {
    for (let t = -7; t <= 7; t++) por(u, F, TV + t, (u + t) % 2 === 0 ? 'minecraft:quartz_block' : 'minecraft:polished_diorite');
  }
  for (let t = -8; t <= 3; t++) for (let u = -1; u <= 1; u++) por(u, F + 1, TV + t, 'minecraft:red_carpet');
  // estátua de Zeus sentado no trono (ouro e marfim, como a de Olímpia)
  const ZV = TV + 6;
  caixa(-3, 3, F + 1, F + 1, ZV - 2, ZV + 1, 'minecraft:chiseled_quartz_block'); // pedestal
  caixa(-2, 2, F + 2, F + 7, ZV + 1, ZV + 1, 'minecraft:gold_block'); // encosto do trono
  por(-2, F + 8, ZV + 1, 'minecraft:light_weighted_pressure_plate', { redstone_signal: 0 });
  por(2, F + 8, ZV + 1, 'minecraft:light_weighted_pressure_plate', { redstone_signal: 0 });
  for (const u of [-2, 2]) { por(u, F + 2, ZV, 'minecraft:gold_block'); por(u, F + 3, ZV, 'minecraft:gold_block'); } // braços do trono
  caixa(-1, 1, F + 2, F + 2, ZV - 1, ZV - 1, 'minecraft:gold_block'); // pernas (manto de ouro)
  caixa(-1, 1, F + 3, F + 3, ZV - 1, ZV, 'minecraft:gold_block'); // colo
  caixa(-1, 1, F + 4, F + 5, ZV, ZV, 'minecraft:quartz_block'); // corpo
  por(-2, F + 4, ZV - 1, 'minecraft:quartz_block'); // braço apoiado
  por(2, F + 5, ZV, 'minecraft:quartz_block'); // braço do cetro
  por(0, F + 6, ZV, 'minecraft:chiseled_quartz_block'); // cabeça
  por(0, F + 7, ZV, 'minecraft:light_weighted_pressure_plate', { redstone_signal: 0 }); // coroa
  for (let y = F + 2; y <= F + 7; y++) por(3, y, ZV - 1, 'minecraft:end_rod', { facing_direction: 1 }); // cetro
  por(3, F + 8, ZV - 1, 'minecraft:gold_block');
  por(-2, F + 5, ZV - 1, 'minecraft:end_rod', { facing_direction: 1 }); // raio na mão
  braseiro(-4, F + 1, ZV - 3);
  braseiro(4, F + 1, ZV - 3);
  // luzes penduradas
  for (const [u, t] of [[-3, -5], [3, -5], [-3, 1], [3, 1]]) por(u, F + 8, TV + t, 'minecraft:lantern', { hanging: true });
  for (const [u, t] of [[-6, -10], [6, -10], [-6, 10], [6, 10], [0, -10], [-6, 0], [6, 0]]) por(u, F + 8, TV + t, 'minecraft:lantern', { hanging: true });
  // vasos gregos (ânforas) na varanda da frente
  for (const u of [-4, 4]) por(u, F + 1, TV - 10, 'minecraft:decorated_pot');
  for (const u of [-4, 4]) por(u, F + 1, TV + 10, 'minecraft:decorated_pot');

  // ---------------- 5. escadaria até lá em cima
  const sobe = dirEscada(rot, 0, 1);
  const escada = [];
  let v = Math.floor(M.VC - M.B) - 1;
  let y = YT;
  let degraus = 0;
  while (degraus < 80) {
    const c = pegarChao(0, v);
    if (y <= c.y) break;
    escada.push({ v, y, tipo: 'degrau' });
    degraus++;
    v--; y--;
    if (degraus % 9 === 0) {
      for (let i = 0; i < 3; i++) { escada.push({ v, y, tipo: 'patamar', meio: i === 1 }); v--; }
    }
  }
  const fundo = escada.length ? escada[escada.length - 1] : { v, y };
  for (const [i, e] of escada.entries()) {
    for (let u = -3; u <= 3; u++) {
      const s = sup(u, e.v);
      for (let yy = e.y - 1; yy > s; yy--) por(u, yy, e.v, 'minecraft:stone_bricks'); // apoio por baixo
      for (let yy = e.y + 1; yy <= Math.max(e.y + 5, s + 1); yy++) por(u, yy, e.v, 'minecraft:air'); // abre caminho na rocha
    }
    for (let u = -2; u <= 2; u++) {
      if (e.tipo === 'degrau') por(u, e.y, e.v, 'minecraft:smooth_quartz_stairs', { weirdo_direction: sobe, upside_down_bit: false });
      else por(u, e.y, e.v, Math.abs(u) <= 1 ? 'minecraft:smooth_quartz' : 'minecraft:quartz_bricks');
    }
    for (const u of [-3, 3]) {
      por(u, e.y, e.v, 'minecraft:quartz_bricks');
      por(u, e.y + 1, e.v, 'minecraft:quartz_bricks');
      if (e.meio) braseiro(u, e.y + 2, e.v);
      else if (e.tipo === 'degrau' && i % 4 === 0) por(u, e.y + 2, e.v, 'minecraft:lantern', { hanging: false });
    }
  }
  // portal na base da escadaria
  const PV = fundo.v - 1;
  const PY = fundo.y;
  for (let u = -3; u <= 3; u++) {
    const s = sup(u, PV);
    for (let yy = PY - 1; yy > s; yy--) por(u, yy, PV, 'minecraft:stone_bricks');
    por(u, PY, PV, Math.abs(u) <= 2 ? 'minecraft:smooth_quartz' : 'minecraft:chiseled_quartz_block');
    for (let yy = PY + 1; yy <= PY + 7; yy++) por(u, yy, PV, 'minecraft:air');
  }
  for (const u of [-4, 4]) {
    for (let yy = sup(u, PV) + 1; yy < PY; yy++) por(u, yy, PV, 'minecraft:stone_bricks');
    por(u, PY, PV, 'minecraft:chiseled_quartz_block');
    for (let yy = PY + 1; yy <= PY + 5; yy++) por(u, yy, PV, 'minecraft:quartz_pillar', { pillar_axis: 'y' });
    por(u, PY + 6, PV, 'minecraft:chiseled_quartz_block');
  }
  for (let u = -5; u <= 5; u++) por(u, PY + 7, PV, 'minecraft:smooth_quartz');
  por(0, PY + 7, PV, 'minecraft:gold_block');
  por(-2, PY + 7, PV, 'minecraft:gold_block');
  por(2, PY + 7, PV, 'minecraft:gold_block');
  for (let u = -4; u <= 4; u++) por(u, PY + 8, PV, 'minecraft:smooth_quartz_slab', { 'minecraft:vertical_half': 'bottom' });
  braseiro(-6, sup(-6, PV) + 1, PV);
  braseiro(6, sup(6, PV) + 1, PV);

  // ---------------- 6. nuvens em volta da montanha
  const nuvens = 8;
  for (let i = 0; i < nuvens; i++) {
    const a = (i / nuvens) * Math.PI * 2 + hash(i, 1, semente) * 0.5;
    if (Math.abs(Math.cos(a) - 0) < 0.35 && Math.sin(a) < 0) continue; // não tampa a escadaria
    const raio = 1.08 + hash(i, 2, semente) * 0.2;
    const nu = Math.round(Math.cos(a) * (M.A + 9) * raio);
    const nv = Math.round(M.VC + Math.sin(a) * (M.B + 7) * raio);
    const ny = y0 + 11 + Math.floor(hash(i, 3, semente) * 8);
    const rx = 4 + Math.floor(hash(i, 4, semente) * 4);
    const rz = 3 + Math.floor(hash(i, 5, semente) * 3);
    for (let du = -rx; du <= rx; du++) {
      for (let dv = -rz; dv <= rz; dv++) {
        for (let dy = -1; dy <= 2; dy++) {
          const d = (du * du) / (rx * rx) + (dv * dv) / (rz * rz) + ((dy - 0.3) * (dy - 0.3)) / 2.2;
          const borda = (ruido(nu + du, nv + dv + dy * 7, 2.5, semente + i) - 0.5) * 0.6;
          if (d > 1 + borda) continue;
          const uu = nu + du, vv = nv + dv;
          if (sup(uu, vv) >= ny + dy - 1) continue;
          if (Math.abs(uu) <= 6 && vv < M.VC - M.B + 2) continue;
          por(uu, ny + dy, vv, 'olimpo:nuvem', null, true);
        }
      }
    }
  }

  // ---------------- resultado
  const [ax, az] = mundo(0, AV);
  const [rx, rz] = mundo(0, M.ARENA_V);
  const [ex, ez] = mundo(0, PV - 2);
  let min = [Infinity, Infinity], max = [-Infinity, -Infinity];
  for (const u of [uMin, uMax]) for (const vv of [vMin, vMax]) {
    const [x, z] = mundo(u, vv);
    min = [Math.min(min[0], x), Math.min(min[1], z)];
    max = [Math.max(max[0], x), Math.max(max[1], z)];
  }
  // a escadaria pode passar do limite da montanha
  for (const e of [fundo, { v: PV - 2 }]) {
    for (const u of [-7, 7]) {
      const [x, z] = mundo(u, e.v);
      min = [Math.min(min[0], x), Math.min(min[1], z)];
      max = [Math.max(max[0], x), Math.max(max[1], z)];
    }
  }
  return {
    blocos,
    enchimentos,
    altar: { x: ax, y: YT + 2, z: az },
    arena: { x: rx + 0.5, y: YT + 1, z: rz + 0.5 },
    entrada: { x: ex + 0.5, y: PY + 1, z: ez + 0.5 },
    topo: YT,
    caixa: { min, max },
  };
}

/** colunas do mundo [x,z] onde a planta precisa conhecer o chão (montanha + corredor da escadaria) */
export function colunasNecessarias(cfg) {
  const l = limites();
  const out = [];
  const add = (u, v) => { const [dx, dz] = giro(cfg.rot, u, v); out.push([cfg.cx + dx, cfg.cz + dz]); };
  for (let u = l.uMin; u <= l.uMax; u++) for (let v = l.vMin; v <= l.vMax; v++) add(u, v);
  for (let u = -8; u <= 8; u++) for (let v = l.vMin - 45; v < l.vMin; v++) add(u, v);
  return out;
}

/** retângulo do mundo que a construção ocupa */
export function areaDoMonte(cfg) {
  let min = [Infinity, Infinity], max = [-Infinity, -Infinity];
  for (const [x, z] of colunasNecessarias(cfg)) {
    if (x < min[0]) min[0] = x; if (z < min[1]) min[1] = z;
    if (x > max[0]) max[0] = x; if (z > max[1]) max[1] = z;
  }
  return { min, max };
}
