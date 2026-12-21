// Peças das vilas gregas (casa, templo, colunas, barraca, oliveira…), bloco por bloco.
// Só dados: não usa nada do jogo. y = 0 é o chão (a grama); y = 1 é o primeiro bloco em cima do chão.
// Direções das escadas e alçapões (Bedrock): 0 leste, 1 oeste, 2 sul, 3 norte (para onde a escada sobe).

export function sorteio(semente) { let s = semente >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function hash(a, b, s = 0) { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }

const GIRA_DIR = [2, 3, 1, 0];                      // 90 graus: leste→sul, oeste→norte, sul→oeste, norte→leste
const GIRA_LADO = { south: 'west', west: 'north', north: 'east', east: 'south' };
export class Planta {
  constructor(semente = 1) { this.b = new Map(); this.gente = []; this.baus = []; this.textos = []; this.r = sorteio(semente); this.t = { x: 0, y: 0, z: 0, g: 0 }; }
  /** desenha fn com a origem em (x, y, z), girado g x 90 graus (g 0: frente para o sul; 1 oeste; 2 norte; 3 leste) */
  em(x, y, z, g, fn) {
    const a = this.t, o = this.mundo(x, y, z);
    this.t = { x: o[0], y: o[1], z: o[2], g: (a.g + g) % 4 }; fn(this); this.t = a; return this;
  }
  mundo(x, y, z) { const t = this.t; let a = x, c = z; for (let i = 0; i < t.g; i++) [a, c] = [-c, a]; return [t.x + a, t.y + y, t.z + c]; }
  p(x, y, z, id, st) {
    if (typeof id === 'function') { id = id(x, y, z); if (Array.isArray(id)) [id, st] = id; }
    const [a, b, c] = this.mundo(x, y, z), k = `${a},${b},${c}`;
    if (!id) return this;
    if (id === 'air') { this.b.set(k, { id }); return this; }
    if (st && this.t.g) {
      st = { ...st };
      for (let i = 0; i < this.t.g; i++) {
        if (st.d !== undefined) st.d = GIRA_DIR[st.d];
        if (st.lado) st.lado = GIRA_LADO[st.lado];
        if (st.eixo && st.eixo !== 'y') st.eixo = st.eixo === 'x' ? 'z' : 'x';
      }
    }
    this.b.set(k, st ? { id, st } : { id }); return this;
  }
  tem(x, y, z) { const [a, b, c] = this.mundo(x, y, z); return this.b.get(`${a},${b},${c}`); }
  cx(x0, y0, z0, x1, y1, z1, id, st) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.p(x, y, z, id, st); return this; }
  paredes(x0, y0, z0, x1, y1, z1, id) { this.cx(x0, y0, z0, x1, y1, z0, id); this.cx(x0, y0, z1, x1, y1, z1, id); this.cx(x0, y0, z0, x0, y1, z1, id); this.cx(x1, y0, z0, x1, y1, z1, id); return this; }
  pessoa(tipo, x, y, z, vira = 0, extra) { const [a, b, c] = this.mundo(x, y, z); this.gente.push({ tipo, x: a, y: b, z: c, vira: (vira + this.t.g * 90) % 360, ...extra }); return this; }
  bau(x, y, z, onde) { this.p(x, y, z, 'chest', { lado: 'south' }); const [a, b, c] = this.mundo(x, y, z); this.baus.push({ x: a, y: b, z: c, onde }); return this; }
}

// ------------------------------------------------------------------------------------------------ peças pequenas
export const CAL = 'smooth_quartz';   // parede caiada de branco
/** telhado de duas águas com telha grega, bem deitado (sobe meio bloco por vez). eixo = direção da cumeeira */
export function telhado(P, x0, z0, x1, z1, y, eixo = 'x', parede = CAL, recuo = 1) {
  const n = eixo === 'x' ? z1 - z0 + 1 : x1 - x0 + 1, [a0, a1] = eixo === 'x' ? [x0, x1] : [z0, z1];
  for (let i = 0; i < n; i++) {
    const k = Math.min(i, n - 1 - i), yy = y + (k >> 1), alta = k % 2 === 1;
    for (let a = a0; a <= a1; a++) {
      const naParede = (a === a0 + recuo || a === a1 - recuo) && parede && k >= 1;
      const [x, z] = eixo === 'x' ? [a, z0 + i] : [x0 + i, a];
      P.p(x, yy, z, 'telha', { eixo: eixo === 'x' ? 'z' : 'x', m: alta ? (naParede ? 2 : 1) : 0 });
      if (naParede) for (let h = y; h < yy; h++) P.p(x, h, z, parede);
    }
  }
}
export function coluna(P, x, y, z, h, fuste = 'quartz_pillar', topo = 'chiseled_quartz_block') { P.p(x, y, z, 'quartz_block'); for (let i = 1; i < h - 1; i++) P.p(x, y + i, z, fuste, { eixo: 'y' }); P.p(x, y + h - 1, z, topo); }
export function vaso(P, x, y, z) { P.p(x, y, z, 'decorated_pot'); }
export function flor(P, x, y, z, id = 'poppy') { P.p(x, y, z, 'flower_pot', { flor: id }); }
export function tocha(P, x, y, z) { P.p(x, y, z, 'oak_fence').p(x, y + 1, z, 'lantern'); }
export function braseiro(P, x, y, z) { P.p(x, y, z, 'chiseled_stone_bricks').p(x, y + 1, z, 'campfire'); }

/** oliveira: tronco torto, copa baixa e cinzenta */
export function oliveira(P, x, y, z, s = 0) {
  const d = [[1, 0], [0, 1], [-1, 0], [0, -1]][s % 4];
  P.p(x, y, z, 'oak_log', { eixo: 'y' }).p(x, y + 1, z, 'oak_log', { eixo: 'y' }).p(x + d[0], y + 2, z + d[1], 'oak_log', { eixo: 'y' }).p(x - d[0], y + 2, z - d[1], 'oak_fence');
  const cx = x + d[0], cz = z + d[1];
  for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (let h = 2; h <= 4; h++) {
    const r = a * a + c * c + (h - 3) * (h - 3) * 1.8;
    if (r <= 4.6 + hash(x + a, z + c, h + s) * 1.8 - (h === 4 ? 1.4 : 0) && !P.tem(cx + a, y + h, cz + c)) P.p(cx + a, y + h, cz + c, 'azalea_leaves');
  }
  for (const [a, c] of [[1, 1], [-1, 1], [1, -1]]) if (!P.tem(x - d[0] + a, y + 3, z - d[1] + c)) P.p(x - d[0] + a, y + 3, z - d[1] + c, 'azalea_leaves');
}
export function cipreste(P, x, y, z, h = 8) {
  P.p(x, y, z, 'spruce_log', { eixo: 'y' });
  for (let i = 1; i <= h; i++) { P.p(x, y + i, z, 'spruce_leaves'); if (i > 1 && i < h - 1) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (i < h - 3 || (a + c + i) % 2) P.p(x + a, y + i, z + c, 'spruce_leaves'); }
}
/** fileiras de parreira com uvas: estacas, arame e folhas */
export function parreiral(P, x0, z0, comp, filas) {
  for (let f = 0; f < filas; f++) for (let i = 0; i < comp; i++) {
    const x = x0 + i, z = z0 + f * 2;
    P.p(x, 0, z, 'coarse_dirt').p(x, 0, z + 1, 'grass_block');
    P.p(x, 1, z, 'oak_fence').p(x, 2, z, i % 3 === 1 ? 'parreira_uva' : 'parreira');
  }
}
export function trigal(P, x0, z0, x1, z1) {
  const m = (z0 + z1) >> 1;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (z === m) P.p(x, 0, z, 'water'); else P.p(x, 0, z, 'farmland').p(x, 1, z, 'wheat');
}
/** barraca da feira: 4 estacas, balcão e toldo listrado */
export function barraca(P, cor = 'red_wool', mercadoria = ['barrel', 'decorated_pot']) {
  for (const [x, z] of [[-2, 0], [2, 0], [-2, -2], [2, -2]]) P.cx(x, 1, z, x, 2, z, 'oak_fence');
  for (let x = -2; x <= 2; x++) { const w = x % 2 ? 'white_wool' : cor; P.p(x, 3, 0, 'toldo', { cor: w, d: 3 }).p(x, 4, -1, 'toldo', { cor: w, d: 3, m: 'f' }).p(x, 3, -2, 'toldo', { cor: w, d: 2 }); }
  P.p(-1, 1, 0, 'spruce_slab', { cima: 1 }).p(0, 1, 0, 'spruce_slab', { cima: 1 }).p(1, 1, 0, 'spruce_slab', { cima: 1 });
  P.p(-1, 2, 0, mercadoria[0] === 'peixe' ? 'cesto_peixe' : mercadoria[0] === 'fruta' ? 'cesto_fruta' : mercadoria[0]).p(1, 2, 0, mercadoria[1] === 'fruta' ? 'cesto_fruta' : mercadoria[1] === 'peixe' ? 'cesto_peixe' : mercadoria[1]);
  P.p(-1, 1, -2, 'barrel').p(1, 1, -2, 'barrel');
}
/** poço redondo com cobertura de telha e baú escondido no fundo */
export function poco(P, x, z, tesouro) {
  P.em(x, 0, z, 0, () => {
    P.cx(-1, -5, -1, 1, 0, 1, 'stone_bricks').cx(0, -4, 0, 0, 0, 0, 'water');
    P.paredes(-1, 1, -1, 1, 1, 1, 'stone_bricks').p(0, 1, 0, 'air');
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.cx(a, 1, c, a, 1, c, 'chiseled_stone_bricks').cx(a, 2, c, a, 3, c, 'quartz_pillar', { eixo: 'y' });
    P.cx(-1, 4, -1, 1, 4, 1, 'quartz_block').p(0, 4, 0, 'spruce_planks'); telhado(P, -2, -2, 2, 2, 5, 'x', CAL, 1); P.p(0, 3, 0, 'chain').p(0, 2, 0, 'caldeirao');
    if (tesouro) { P.cx(0, -5, 0, 1, -5, 0, 'air'); P.p(0, -5, 0, 'stone_bricks'); P.bau(1, -4, 0, 'fundo do poço'); }
  });
}

// ------------------------------------------------------------------------------------------------ casas
const PORTAS = { azul: 'warped', verde: 'warped', madeira: 'spruce', vermelha: 'mangrove' };
/** casa grega: parede branca, base de pedra, porta e janelas azuis, telhado de telha. Frente em z = 0 (sul). */
export function casa(P, o = {}) {
  const { l = 7, p = 7, alt = 3, cor = 'azul', eixo = 'x', parede = CAL, base = 'stone_bricks', varanda = false, andar2 = false, escondido = false, chao = 'spruce_planks', loja = false } = o;
  const h = l >> 1, tra = PORTAS[cor] + '_trapdoor', porta = PORTAS[cor] + '_door', H = andar2 ? alt * 2 + 1 : alt;
  P.cx(-h, 0, 0, h, 0, -(p - 1), base).cx(-h + 1, 0, -1, h - 1, 0, -(p - 2), chao).cx(-h + 1, 1, -1, h - 1, H, -(p - 2), 'air');
  P.paredes(-h, 1, 0, h, H, -(p - 1), parede).paredes(-h, 1, 0, h, 1, -(p - 1), (x, y, z) => (hash(x, z, 3) < .25 ? 'cracked_stone_bricks' : base));
  if (andar2) { P.cx(-h, alt + 1, 0, h, alt + 1, -(p - 1), parede).cx(-h + 1, alt + 1, -1, h - 1, alt + 1, -(p - 2), 'spruce_planks').cx(-h, alt + 1, 0, h, alt + 1, 0, 'chiseled_stone_bricks'); }
  // porta com moldura e degrau
  P.cx(-1, 1, 0, 1, 3, 0, parede).p(-1, 1, 0, base).p(1, 1, 0, base).p(0, 1, 0, porta, { lado: 'south' }).p(0, 2, 0, porta, { lado: 'south', cima: 1 }).p(0, 0, 1, 'smooth_stone_slab_cheio');
  const janela = (x, y, z, d, dx, dz) => {   // vidro com duas venezianas abertas
    P.p(x, y, z, 'glass_pane', { eixo: dz ? 'z' : 'x' });
    const lado = [0, 1, 2, 3].find((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]][q][0] === dx && [[1, 0], [-1, 0], [0, 1], [0, -1]][q][1] === dz);
    for (const s of [-1, 1]) P.p(x + dx + (dz ? s : 0), y, z + dz + (dx ? s : 0), tra, { d: lado, aberto: 1 });
  };
  const ys = andar2 ? [2, alt + 3] : [2];
  for (const y of ys) {
    for (const x of h >= 4 ? [-3, 3] : [-h + 1, h - 1]) if (!(y === 2 && Math.abs(x) <= 1) && (h >= 4 || h === 3)) P.p(x, y, 0, 'glass_pane', { eixo: 'z' }).p(x, y - 1, 1, 'floreira', { d: 2 });
    if (y > 2) janela(0, y, 0, 2, 0, 1);
    janela(-h, y, -(p >> 1), 1, -1, 0); janela(h, y, -(p >> 1), 0, 1, 0);
  }
  telhado(P, -h - 1, -p, h + 1, 1, H + 1, eixo, parede);
  if (varanda) {   // alpendre com parreira na frente
    for (const x of [-h, h]) P.cx(x, 1, 3, x, 3, 3, 'quartz_pillar', { eixo: 'y' });
    P.cx(-h, 0, 1, h, 0, 3, 'smooth_sandstone').cx(-h, 4, 3, h, 4, 3, 'spruce_log', { eixo: 'x' });
    for (let x = -h; x <= h; x++) for (let z = 1; z <= 2; z++) if (H >= 3) P.p(x, 4, z, (x + z) % 2 ? 'parreira_teto' : 'spruce_fence');
    P.p(-h + 1, 1, 2, 'spruce_stairs', { d: 3 }); vaso(P, h - 1, 1, 2);
  }
  // por dentro
  P.p(-h + 1, 1, -(p - 2), 'bed', { lado: 'north', cor: 'red' }).p(-h + 1, 1, -(p - 3), 'bed', { lado: 'north', cor: 'red', pe: 1 });
  P.p(h - 1, 1, -(p - 2), 'crafting_table').p(h - 1, 1, -(p - 3), 'barrel').p(0, H, -(p >> 1), 'lantern', { cima: 1 });
  vaso(P, 0, 1, -(p - 2));
  if (escondido) { P.p(1, 0, -(p - 3), 'spruce_trapdoor', { d: 2, solto: 1 }); P.bau(1, -1, -(p - 3), 'debaixo do piso'); }
  if (loja) P.p(h + 1, 3, 1, 'placa', { arte: loja });
}
/** templo: degraus, colunas em volta, sala fechada, frontão. Frente para o sul em z = 0. */
export function templo(P, o = {}) {
  const { l = 9, p = 13, alt = 6, cada = 2, estatua, cor = 'gold_block', degraus = 2, piso = 'polished_diorite', dentro = true } = o, h = l >> 1;
  for (let d = 0; d < degraus; d++) { const e = degraus - 1 - d; P.cx(-h - e, d, e, h + e, d, -(p - 1) - e, 'quartz_block'); for (let x = -h - e; x <= h + e; x++) if (d) P.p(x, d, e + 0, 'smooth_quartz_stairs', { d: 3 }); }
  const y = degraus; P.cx(-h, y - 1, 0, h, y - 1, -(p - 1), piso); for (let x = -h; x <= h; x++) P.p(x, y - 1, 0, 'smooth_quartz_stairs', { d: 3 });
  P.cx(-h, y - 1, -1, h, y - 1, -(p - 1), piso);
  for (let x = -h; x <= h; x += cada) { coluna(P, x, y, -1, alt); coluna(P, x, y, -(p - 1), alt); }
  for (let z = -1; z >= -(p - 1); z -= cada) { coluna(P, -h, y, z, alt); coluna(P, h, y, z, alt); }
  coluna(P, h, y, -(p - 1), alt); coluna(P, -h, y, -(p - 1), alt);
  if (dentro) {
    P.paredes(-h + 2, y, -4, h - 2, y + alt - 1, -(p - 3), 'quartz_block').cx(-h + 3, y, -5, h - 3, y + alt - 1, -(p - 4), 'air').cx(l > 11 ? -1 : 0, y, -4, l > 11 ? 1 : 0, y + (l > 11 ? 3 : 2), -4, 'air');
    if (estatua) estatua(P, 0, y, -(p - 5));
  }
  P.paredes(-h, y + alt, -1, h, y + alt, -(p - 1), 'chiseled_stone_bricks').cx(-h + 1, y + alt, -2, h - 1, y + alt, -(p - 2), 'quartz_block');
  telhado(P, -h - 1, -p, h + 1, 0, y + alt + 1, 'z', 'smooth_quartz', 1);
  P.p(0, y + alt + 1, -1, cor);
  if (l > 11) P.cx(-1, y + alt + 1, -1, 1, y + alt + 1, -1, cor).p(0, y + alt + 2, -1, cor);
  for (const x of [-h - 1, h + 1]) P.p(x, y + alt + 2, 0, 'gold_ponta');
  P.p(0, y + alt + 1 + ((h + 1) >> 1) + 1, 0, 'gold_ponta');
}
/** estátua de bronze ou mármore de gente (3 blocos), em cima de um pedestal */
export function estatuaPequena(P, x, y, z, corpo = 'quartz_block', enfeite = 'gold_block') {
  P.p(x, y, z, 'chiseled_quartz_block').p(x, y + 1, z, 'estatua', { corpo, enfeite });
}
export function caminho(P, pts, larg = 1, id = 'grass_path') {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0));
    for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / (n || 1)), z = Math.round(z0 + (z1 - z0) * k / (n || 1)); for (let a = -larg; a <= larg; a++) for (let c = -larg; c <= larg; c++) if (!P.tem(x + a, 0, z + c) && (Math.abs(a) + Math.abs(c) < larg * 2 || hash(x + a, z + c, 5) < .5)) P.p(x + a, 0, z + c, hash(x + a, z + c, 9) < .22 ? 'gravel' : id); }
  }
}
export function praca(P, x0, z0, x1, z1, borda = 'chiseled_stone_bricks') {
  P.cx(x0, 0, z0, x1, 0, z1, (x, y, z) => { const h = hash(x, z, 11); return h < .5 ? 'smooth_stone' : h < .8 ? 'stone_bricks' : h < .9 ? 'cracked_stone_bricks' : 'polished_diorite'; });
  P.cx(x0, 0, z0, x1, 0, z0, borda).cx(x0, 0, z1, x1, 0, z1, borda).cx(x0, 0, z0, x0, 0, z1, borda).cx(x1, 0, z0, x1, 0, z1, borda);
}
/** estoa: galeria comprida de colunas com lojas atrás. Frente para o sul em z = 0. */
export function estoa(P, comp, o = {}) {
  const h = comp >> 1, { alt = 4, fundo = 5 } = o;
  P.cx(-h, 0, 0, h, 0, -(fundo - 1), 'polished_diorite');
  for (let x = -h; x <= h; x += 3) coluna(P, x, 1, 0, alt);
  P.cx(-h, 1, -(fundo - 1), h, alt, -(fundo - 1), (x, y) => (y === 1 ? 'stone_bricks' : y === 2 ? 'painel_azul' : CAL)).cx(-h, 1, 0, -h, alt, -(fundo - 1), CAL).cx(h, 1, 0, h, alt, -(fundo - 1), CAL);
  P.cx(-h, alt + 1, 0, h, alt + 1, -(fundo - 1), 'quartz_block').cx(-h, alt + 1, 0, h, alt + 1, 0, 'chiseled_stone_bricks');
  telhado(P, -h - 1, -fundo, h + 1, 1, alt + 2, 'x');
  for (let x = -h + 2; x <= h - 2; x += 3) { P.p(x, 1, -(fundo - 2), x % 2 ? 'barrel' : 'decorated_pot'); if ((x + h) % 6 === 2) P.p(x, alt, -2, 'lantern', { cima: 1 }); }
}
