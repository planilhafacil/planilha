// As 4 vilas gregas (plantas). Cada função devolve uma Planta com blocos, gente e baús.
import { Planta, hash, CAL, telhado, coluna, vaso, flor, tocha, braseiro, oliveira, cipreste, parreiral, trigal, barraca, poco, casa, templo, estatuaPequena, caminho, praca, estoa } from './plantas_pecas.js';

// ================================================================================================ Vila de plebeus
export function vilaPlebeus() {
  const P = new Planta(11);
  praca(P, -7, -6, 7, 6); poco(P, 0, 0, true);
  // templinho de Deméter ao norte
  P.em(0, 1, -11, 0, () => templo(P, { l: 9, p: 11, alt: 5, estatua: (Q, x, y, z) => { Q.cx(x - 1, y, z - 1, x + 1, y, z, 'chiseled_quartz_block'); Q.p(x, y + 1, z, 'estatua', { corpo: 'quartz_block', enfeite: 'gold_block' }); } }));
  // casas em volta
  P.em(-15, 0, -8, 3, () => casa(P, { l: 7, p: 7, escondido: true }));
  P.em(-15, 0, 4, 3, () => casa(P, { l: 9, p: 7, varanda: true, cor: 'azul' }));
  P.em(15, 0, -8, 1, () => casa(P, { l: 9, p: 7, andar2: true }));
  P.em(15, 0, 4, 1, () => casa(P, { l: 7, p: 7, varanda: true, cor: 'madeira' }));
  P.em(-9, 0, 14, 2, () => casa(P, { l: 7, p: 7, cor: 'vermelha' }));
  P.em(9, 0, 14, 2, () => casa(P, { l: 9, p: 7, cor: 'azul', escondido: true }));
  // barracas da feira na ágora
  P.em(-4, 0, -4, 0, () => barraca(P, 'red_wool', ['fruta', 'decorated_pot'])); P.em(4, 0, -4, 0, () => barraca(P, 'blue_wool', ['peixe', 'barrel']));
  P.em(-5, 0, 5, 2, () => barraca(P, 'yellow_wool', ['decorated_pot', 'fruta']));
  // olaria (forno redondo) e forno de pão
  P.em(17, 0, 13, 0, () => { P.cx(-1, 1, -1, 1, 2, 1, 'hardened_clay').p(0, 3, 0, 'hardened_clay').p(0, 1, 1, 'campfire').p(0, 2, 1, 'air').p(0, 4, 0, 'fumaca'); for (const [x, z] of [[-3, 0], [-3, 1], [-2, 2], [2, 2], [3, 1]]) vaso(P, x, 1, z); });
  // plantações
  trigal(P, -24, 13, -15, 19); parreiral(P, 13, 18, 11, 4); trigal(P, 20, -22, 27, -17);
  // caminhos
  caminho(P, [[0, 7], [0, 27]], 1); caminho(P, [[-8, 0], [-26, 0]], 1); caminho(P, [[8, 0], [26, 0]], 1); caminho(P, [[-14, -8], [-8, -2]], 1); caminho(P, [[14, -8], [8, -2]], 1); caminho(P, [[-9, 13], [-6, 7]], 0); caminho(P, [[9, 13], [6, 7]], 0); caminho(P, [[-14, 4], [-8, 4]], 0); caminho(P, [[14, 4], [8, 4]], 0); caminho(P, [[0, -7], [0, -10]], 2, 'smooth_sandstone');
  // árvores e enfeites
  [[-9, -16], [9, -16], [-22, -14], [-25, -5], [-24, 6], [24, 5], [25, -9], [-3, 20], [4, 23], [-13, 24], [22, 14], [-10, -9]].forEach(([x, z], i) => oliveira(P, x, 1, z, i));
  [[-7, -21], [7, -21], [-2, 27], [2, 27]].forEach(([x, z]) => cipreste(P, x, 1, z, 7));
  for (const [x, z] of [[-7, -6], [7, -6], [-7, 6], [7, 6], [-2, 12], [2, 18], [-14, 1], [14, 1]]) tocha(P, x, 1, z);
  for (let i = 0; i < 70; i++) { const x = Math.round((P.r() - .5) * 54), z = Math.round((P.r() - .5) * 54); if (!P.tem(x, 0, z) && !P.tem(x, 1, z)) P.p(x, 1, z, ['poppy', 'cornflower', 'short_grass', 'short_grass', 'oxeye_daisy'][Math.floor(P.r() * 5)]); }
  // gente
  P.pessoa('mercador', -4, 1, -5, 0).pessoa('pescador', 4, 1, -5, 0).pessoa('camponesa', -2, 1, -2, 300).pessoa('oleiro', 15, 1, 15, 30).pessoa('campones', -18, 1, 15, 90).pessoa('mercadora', -5, 1, 6, 180).pessoa('filosofo', 3, 1, 3, 200).pessoa('camponesa', 6, 1, 1, 90, { v: 1 }).pessoa('crianca', -1, 1, 4, 20).pessoa('crianca', 1, 1, 5, 200, { v: 1 }).pessoa('sacerdotisa', 0, 1, -8, 0).pessoa('campones', 15, 1, 21, 10, { v: 1 }).pessoa('espartano', 2, 1, 9, 0);
  return P;
}

// ================================================================================================ Cidade de Esparta
export function esparta() {
  const P = new Planta(22), M = 27, muro = (x, y, z) => { const h = hash(x * 3 + y, z * 5 + y, 4); return h < .1 ? 'cracked_stone_bricks' : h < .2 ? 'cut_sandstone' : h < .24 ? 'mossy_stone_bricks' : 'stone_bricks'; };
  P.cx(-M + 2, 0, -M + 2, M - 2, 0, M - 2, (x, y, z) => { const n = Math.sin(x * .31 + 1) + Math.cos(z * .27) + Math.sin((x + z) * .19) + hash(x, z, 8) * .7; return n > 1.75 ? null : n < -1.3 ? 'gravel' : 'grass_path'; });
  // muralha com passarela e ameias
  for (const [a, b] of [[0, 1], [1, 0]]) for (const s of [-1, 1]) for (let i = -M; i <= M; i++) for (let k = 0; k < 2; k++) {
    const x = a ? i : s * (M - k), z = a ? s * (M - k) : i; P.cx(x, 0, z, x, 5, z, muro);
    if (k === 0) P.p(x, 6, z, i % 2 ? muro : 'stone_brick_slab').p(x, 5, z, 'chiseled_stone_bricks');
  }
  for (const [x, z] of [[-M, -M], [M, -M], [-M, M], [M, M]]) {   // torres
    P.cx(x - 2, 0, z - 2, x + 2, 8, z + 2, muro); P.cx(x - 3, 9, z - 3, x + 3, 9, z + 3, 'stone_bricks'); for (let i = -3; i <= 3; i++) for (const s of [-3, 3]) if ((i + 3) % 2 === 0) P.p(x + i, 10, z + s, 'stone_bricks').p(x + s, 10, z + i, 'stone_bricks');
    P.cx(x, 10, z, x, 14, z, 'oak_fence'); P.em(x, 0, z, 0, () => { for (let i = 1; i <= 3; i++) P.p(i, 14, 0, 'red_wool').p(i, 13, 0, i < 3 ? 'red_wool' : 'air'); });
  }
  // portão sul: duas torres, estandartes vermelhos com o Λ
  P.cx(-2, 1, M - 1, 2, 4, M, 'air').cx(-2, 0, M - 2, 2, 0, M + 1, 'smooth_stone');
  for (const s of [-1, 1]) { P.cx(s * 3, 0, M - 2, s * 6, 9, M + 1, muro).cx(s * 3, 10, M - 2, s * 6, 10, M + 1, 'chiseled_stone_bricks'); for (const x of [3, 6]) for (const z of [M - 2, M + 1]) P.p(s * x, 11, z, 'stone_bricks'); P.p(s * 4.5 - .5, 5, M + 2, 'estandarte', { d: 2 }); P.em(s * 4.5 + .5, 0, 0, 0, () => {}); }
  P.cx(-2, 5, M - 1, 2, 7, M, muro).cx(-2, 8, M - 1, 2, 8, M, 'chiseled_stone_bricks').p(-1, 9, M, 'stone_bricks').p(1, 9, M, 'stone_bricks').p(0, 6, M + 1, 'escudo_parede', { d: 2 });
  for (const x of [-7, 7]) braseiro(P, x, 1, M + 3);
  // quartel (norte): comprido, dois andares de janelas, camas em fila
  P.em(0, 0, -13, 0, () => {
    casa(P, { l: 23, p: 10, alt: 5, parede: 'cut_sandstone', cor: 'vermelha', base: 'stone_bricks', chao: 'smooth_stone' });
    for (let x = -10; x <= 10; x += 2) if (Math.abs(x) > 1) P.p(x, 1, -8, 'bed', { lado: 'north', cor: 'red' }).p(x, 1, -7, 'bed', { lado: 'north', cor: 'red', pe: 1 });
    for (let x = -12; x <= 12; x += 4) if (x) P.cx(x, 1, 2, x, 4, 2, 'quartz_pillar', { eixo: 'y' }); P.cx(-12, 0, 1, 12, 0, 3, 'smooth_stone'); for (let x = -12; x <= 12; x++) P.p(x, 5, 1, 'telha', { eixo: 'z', m: 1 }).p(x, 5, 2, 'telha', { eixo: 'z', m: 0 }).p(x, 4, 3, 'telha', { eixo: 'z', m: 1 });
    for (const x of [-6, 6]) P.p(x, 3, 1, 'escudo_parede', { d: 2 }); for (const x of [-9, 9, -3, 3]) P.p(x, 1, 1, 'cabide_lancas', { d: 2 });
    P.p(8, 0, -3, 'spruce_trapdoor', { d: 2, solto: 1 }); P.bau(8, -1, -3, 'debaixo do piso do quartel');
  });
  // campo de treino
  P.cx(-10, 0, -6, 10, 0, 6, (x, y, z) => (hash(x, z, 2) < .15 ? 'sandstone' : 'sand')); for (let x = -11; x <= 11; x++) for (const z of [-7, 7]) P.p(x, 0, z, 'stone_bricks').p(x, 1, z, x % 4 === 3 || Math.abs(x) < 2 ? 'air' : 'spruce_fence'); for (let z = -6; z <= 6; z++) for (const x of [-11, 11]) P.p(x, 0, z, 'stone_bricks').p(x, 1, z, Math.abs(z) < 2 ? 'air' : 'spruce_fence');
  for (const [x, z] of [[-8, -4], [-8, 0], [-8, 4]]) P.p(x, 1, z, 'boneco_treino', { d: 0 }); for (const z of [-4, 0, 4]) P.p(9, 1, z, 'hay_block').p(9, 2, z, 'alvo', { d: 1 });
  // casas de pedra (oeste e leste), refeitório comum e forja
  P.em(-18, 0, -8, 3, () => casa(P, { l: 7, p: 7, parede: 'cut_sandstone', cor: 'vermelha' }));
  P.em(-18, 0, 3, 3, () => casa(P, { l: 7, p: 7, parede: 'cut_sandstone', cor: 'madeira', escondido: true }));
  P.em(-18, 0, 14, 3, () => casa(P, { l: 9, p: 7, parede: 'cut_sandstone', cor: 'vermelha' }));
  P.em(18, 0, -4, 1, () => casa(P, { l: 13, p: 7, alt: 4, parede: 'cut_sandstone', cor: 'madeira' }));   // refeitório
  P.em(18, 0, 13, 1, () => {   // forja aberta
    P.cx(-4, 0, 0, 4, 0, -6, 'stone_bricks'); for (const x of [-4, 0, 4]) for (const z of [0, -6]) P.cx(x, 1, z, x, 3, z, 'spruce_log', { eixo: 'y' }); telhado(P, -5, -7, 5, 1, 4, 'x', 'spruce_planks', 1);
    P.cx(-3, 1, -5, -1, 1, -5, 'stone_bricks').p(-2, 1, -5, 'campfire').cx(-3, 2, -6, -1, 6, -6, 'brick_block').p(1, 1, -3, 'anvil', { eixo: 'x' }).p(3, 1, -5, 'barrel').p(3, 1, -4, 'caldeirao').p(3, 1, -1, 'cabide_lancas', { d: 1 }).p(-2, 7, -6, 'fumaca');
  });
  // estátua do rei no fim da rua
  P.em(0, 0, 13, 0, () => { P.cx(-2, 0, -2, 2, 0, 2, 'stone_bricks').cx(-1, 1, -1, 1, 1, 1, 'chiseled_stone_bricks').cx(-1, 2, -1, 1, 2, 1, 'quartz_block'); P.p(0, 3, 0, 'estatua_rei', { d: 2 }); });
  caminho(P, [[0, 26], [0, 16]], 1, 'smooth_stone'); caminho(P, [[-14, 10], [14, 10]], 0, 'smooth_stone'); caminho(P, [[0, 10], [0, 7]], 1, 'smooth_stone');
  for (const [x, z] of [[-13, -10], [13, -10], [-13, 9], [13, 9], [-4, 21], [4, 21]]) braseiro(P, x, 1, z);
  [[-34, 6], [-33, -14], [34, 10], [35, -8], [-12, 35], [14, 36], [-22, 34]].forEach(([x, z], i) => oliveira(P, x, 1, z, i)); [[-9, 33], [9, 33], [24, 34], [-31, 24], [33, 24]].forEach(([x, z]) => cipreste(P, x, 1, z, 8));
  caminho(P, [[0, 29], [0, 44]], 1);
  P.pessoa('espartano', -6, 1, -4, 90, { pose: 'estoca' }).pessoa('espartano', -6, 1, 0, 90, { pose: 'estoca' }).pessoa('espartano', -6, 1, 4, 90, { pose: 'estoca' });
  P.pessoa('espartano', 1, 1, -2, 270, { pose: 'guarda' }).pessoa('espartano', -1.4, 1, -2, 90, { pose: 'estoca' }).pessoa('espartana', 3, 1, 3, 270, { pose: 'arco' }).pessoa('capitao', 0, 1, 5, 180, { pose: 'aponta' });
  for (const x of [-3, 3]) P.pessoa('espartano', x, 1, 29, 0, { pose: 'guarda' }); for (const [x, z] of [[-12, 27], [12, 27], [-27, 5], [27, -5]]) P.pessoa('espartano', x, z === 27 ? 6 : 7, z, z === 27 ? 0 : x < 0 ? 90 : 270, { pose: 'parado' });
  P.pessoa('ferreiro', 17, 1, 14, 270).pessoa('espartana', -14, 1, 5, 200).pessoa('hilota', 12, 1, 12, 120).pessoa('crianca', -4, 1, 12, 160, { v: 2 });
  return P;
}

// ================================================================================================ Vila do litoral
export const PRAIA = (x) => Math.round(6 + 2.2 * Math.sin(x * .13) + 1.4 * Math.sin(x * .31 + 2));   // onde a areia encontra o mar
export function litoral() {
  const P = new Planta(33);
  // praia, fundo do mar e água (a água fica 1 bloco abaixo do chão)
  for (let x = -46; x <= 46; x++) for (let z = -3; z <= 60; z++) {
    const b = PRAIA(x), d = z - b;
    if (d < -5) continue;
    if (d < 0) P.p(x, 0, z, d < -4 && hash(x, z, 1) < .4 ? 'grass_block' : 'sand');
    else { const f = -1 - Math.min(5, Math.floor(d / 2.2)); P.p(x, 0, z, 'air').cx(x, f - 1, z, x, f - 1, z, hash(x, z, 2) < .15 ? 'gravel' : 'sand'); for (let y = f; y <= -1; y++) P.p(x, y, z, 'water'); if (d < 2) P.p(x, -1, z, d < 1 ? 'sand' : 'water'); if (d > 6 && hash(x, z, 7) < .08) P.p(x, f, z, 'alga'); }
  }
  // cais em T com postes
  const cais = (x0, z0, x1, z1) => { P.cx(x0, 0, z0, x1, 0, z1, 'spruce_planks'); };
  cais(-8, 2, -5, 30); cais(-16, 28, 3, 32);
  for (let z = 6; z <= 30; z += 4) for (const x of [-9, -4]) P.cx(x, -7, z, x, 1, z, 'oak_log', { eixo: 'y' }); for (const [x, z] of [[-17, 28], [-17, 32], [4, 28], [4, 32], [-9, 33], [-4, 33]]) P.cx(x, -7, z, x, 1, z, 'oak_log', { eixo: 'y' }).p(x, 2, z, 'lantern');
  for (const [x, z] of [[-9, 10], [-4, 18], [-9, 26]]) P.p(x, 2, z, 'lantern'); P.p(-15, 1, 29, 'barrel').p(-15, 1, 30, 'barrel').p(-15, 2, 29, 'cesto_peixe').p(2, 1, 31, 'barrel').p(1, 1, 31, 'cesto_peixe').p(-13, 1, 32, 'corda');
  // estaleiro: rampa, casco pela metade, guindaste e galpão
  P.em(20, 0, 2, 0, () => {
    P.cx(-7, 0, -12, 7, 0, -1, 'gravel'); for (const x of [-7, 0, 7]) for (const z of [-12, -6]) P.cx(x, 1, z, x, 6, z, 'spruce_log', { eixo: 'y' });
    telhado(P, -8, -13, 8, -4, 7, 'x', null); P.cx(-6, 1, -11, -4, 2, -11, 'oak_log', { eixo: 'x' }).cx(-6, 3, -11, -5, 3, -11, 'oak_log', { eixo: 'x' }).cx(4, 1, -11, 6, 1, -10, 'spruce_planks').p(4, 2, -11, 'spruce_planks').p(2, 1, -11, 'crafting_table').p(1, 1, -11, 'barrel').p(-1, 1, -11, 'chest', { lado: 'south' });
    for (let z = -4; z <= 13; z++) { const y = z < 3 ? 0 : -Math.floor((z - 3) / 3) - 0; P.cx(-4, Math.min(0, y), z, -4, Math.min(0, y), z, 'spruce_planks').cx(4, Math.min(0, y), z, 4, Math.min(0, y), z, 'spruce_planks'); if (z % 3 === 0) P.cx(-3, Math.min(0, y), z, 3, Math.min(0, y), z, 'spruce_log', { eixo: 'x' }); }
    // esqueleto do navio: quilha e cavernas (costelas)
    for (let z = -3; z <= 10; z++) {
      const f = (z + 3) / 13, larg = Math.round(3.4 * Math.sin(Math.PI * Math.min(1, f * .92 + .08)) ** .6), sobe = z >= 9 ? z - 8 : z <= -2 ? -2 - z + 1 : 0;
      P.p(0, 1 + sobe, z, 'dark_oak_planks'); if (z % 2 === 0) for (let k = 1; k <= larg; k++) { const h = Math.round(k * k / (larg * larg) * 3); for (const s of [-1, 1]) for (let y = 1 + (k > 1 ? Math.round((k - 1) ** 2 / (larg * larg) * 3) : 0); y <= 1 + h; y++) P.p(s * k, y, z, 'spruce_planks'); }
      if (z < 6) for (const s of [-1, 1]) for (let k = 1; k <= Math.min(2, larg); k++) P.p(s * k, 1 + Math.round(k * k / (larg * larg || 1) * 3), z, 'oak_planks');
    }
    P.cx(6, 1, 3, 6, 7, 3, 'spruce_log', { eixo: 'y' }).cx(1, 7, 3, 6, 7, 3, 'spruce_log', { eixo: 'x' }).cx(1, 5, 3, 1, 6, 3, 'chain').p(1, 4, 3, 'oak_log', { eixo: 'z' });
    P.p(-6, 1, 0, 'corda').p(-6, 1, 1, 'barrel');
  });
  // farol na ponta de pedras
  P.em(-30, 0, 12, 0, () => {
    for (let x = -6; x <= 6; x++) for (let z = -9; z <= 6; z++) { const r = Math.hypot(x, z + 1) + hash(x, z, 6) * 2; if (r < 7.5) P.cx(x, -5, z, x, r < 4.5 ? 1 : r < 6 ? 0 : -1, z, (a, y, c) => (hash(a + y, c, 3) < .4 ? 'andesite' : hash(a, c + y, 5) < .3 ? 'mossy_cobblestone' : 'cobblestone')); }
    P.cx(-2, 2, -2, 2, 3, 2, 'stone_bricks'); for (let y = 4; y <= 12; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) + Math.abs(z) < (y < 8 ? 4 : 3)) P.p(x, y, z, y === 8 ? 'chiseled_stone_bricks' : CAL); P.cx(-2, 13, -2, 2, 13, 2, 'chiseled_stone_bricks');
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) P.cx(x, 14, z, x, 16, z, 'quartz_pillar', { eixo: 'y' }); P.p(0, 14, 0, 'gold_block').p(0, 15, 0, 'campfire'); telhado(P, -3, -3, 3, 3, 17, 'x', null); P.p(0, 2, 2, 'spruce_door', { lado: 'south' }).p(0, 3, 2, 'spruce_door', { lado: 'south', cima: 1 });
  });
  // casas dos pescadores, templinho de Poseidon, praça do peixe
  P.em(-20, 0, -6, 0, () => casa(P, { l: 7, p: 7 })); P.em(-10, 0, -8, 0, () => casa(P, { l: 9, p: 7, varanda: true, escondido: true })); P.em(8, 0, -8, 0, () => casa(P, { l: 7, p: 7, cor: 'azul' })); P.em(-30, 0, -9, 0, () => casa(P, { l: 7, p: 7, cor: 'madeira' })); P.em(-20, 0, -20, 0, () => casa(P, { l: 9, p: 7, andar2: true })); P.em(12, 0, -20, 0, () => casa(P, { l: 9, p: 7, andar2: true, varanda: false })); P.em(32, 0, -14, 0, () => casa(P, { l: 7, p: 7 }));
  P.em(-4, 1, -20, 0, () => templo(P, { l: 9, p: 11, alt: 5, cor: 'dark_prismarine' }));
  P.cx(-4, 0, -6, 4, 0, 1, (x, y, z) => (hash(x, z, 2) < .5 ? 'smooth_stone' : 'smooth_sandstone')); P.em(-1, 0, -4, 0, () => barraca(P, 'light_blue_wool', ['peixe', 'peixe'])); P.em(2, 0, 1, 2, () => barraca(P, 'blue_wool', ['peixe', 'barrel']));
  // redes secando, barquinhos na areia
  for (const [x, z] of [[-24, 1], [-18, 2], [9, 2]]) P.cx(x, 1, z, x, 2, z, 'oak_fence').cx(x + 4, 1, z, x + 4, 2, z, 'oak_fence').cx(x + 1, 1, z, x + 3, 2, z, 'rede_varal');
  caminho(P, [[-30, -4], [30, -7]], 1); caminho(P, [[-3, -8], [-3, -18]], 1); caminho(P, [[-20, -12], [12, -12]], 0);
  [[-36, -14], [-14, -16], [4, -14], [22, -20], [38, -8], [28, -24], [-28, -22]].forEach(([x, z], i) => oliveira(P, x, 1, z, i)); [[-11, -26], [4, -26], [18, -28], [-36, -4]].forEach(([x, z]) => cipreste(P, x, 1, z, 7));
  for (const [x, z] of [[-14, -4], [6, -5], [13, -5], [-26, -4]]) tocha(P, x, 1, z);
  P.pessoa('pescador', -6, 1, 24, 180).pessoa('pescador', -12, 1, 31, 0, { v: 1, pose: 'pesca' }).pessoa('pescador', -1, 1, -5, 0).pessoa('mercadora', 2, 1, 2, 180).pessoa('camponesa', 0, 1, -1, 20, { v: 1 }).pessoa('construtor', 17, 1, 1, 60).pessoa('construtor', 24, 1, 6, 270, { v: 1 }).pessoa('marinheiro', -7, 1, 14, 0).pessoa('crianca', -14, 1, 1, 40).pessoa('sacerdotisa', -4, 1, -16, 0).pessoa('espartano', -3, 1, 4, 180);
  return P;
}

// ================================================================================================ Atenas
function estatuaAtena(P) {   // 17 blocos: pedestal, túnica de mármore com pregas, égide, elmo de ouro com penacho, lança e escudo
  const M = 'smooth_quartz', O = 'gold_block';
  P.cx(-4, 0, -3, 4, 0, 3, 'polished_diorite').cx(-3, 1, -2, 3, 1, 2, 'chiseled_stone_bricks').cx(-3, 2, -2, 3, 2, 2, 'quartz_block');
  P.cx(-1, 3, -1, 1, 8, 1, 'quartz_pillar', { eixo: 'y' }).cx(-2, 3, 0, 2, 5, 0, 'quartz_pillar', { eixo: 'y' }).cx(-1, 3, 2, 1, 3, 2, 'smooth_quartz_stairs', { d: 3 });   // saia de pregas
  P.cx(-1, 9, -1, 1, 9, 1, O).cx(-1, 10, -1, 1, 12, 1, M).cx(-1, 12, 1, 1, 12, 1, O).p(0, 11, 1, 'chiseled_quartz_block');                                             // cinto, peito e égide
  P.cx(-2, 10, 0, -2, 12, 0, M).p(-2, 9, 0, M).p(-2, 8, 1, M).cx(2, 12, 0, 3, 12, 0, M).p(3, 12, 1, M).p(3, 11, 2, M);                                                     // braços
  P.cx(-1, 13, -1, 1, 14, 1, M).p(0, 13, 1, 'rosto_atena', { d: 2 });
  P.cx(-1, 15, -1, 1, 15, 1, O).cx(-1, 13, -1, 1, 14, -1, O).p(-1, 14, 0, O).p(1, 14, 0, O);                                                                               // elmo
  P.cx(0, 16, -2, 0, 17, 1, 'red_wool').cx(0, 13, -3, 0, 16, -2, 'red_wool').p(0, 13, -2, 'air');
  P.cx(3, 3, 3, 3, 17, 3, 'spruce_fence').p(3, 18, 3, 'gold_ponta');                                                                                                      // lança
  for (let a = -2; a <= 2; a++) for (let h = 3; h <= 7; h++) { const r = Math.hypot(a, h - 5); if (r < 2.6) P.p(-4, h, a, r > 1.9 ? O : r < .5 ? O : 'chiseled_quartz_block'); }   // escudo no chão
}
export function atenas() {
  const P = new Planta(44);
  // colina da Acrópole
  const topo = 7;
  for (let x = -25; x <= 25; x++) for (let z = -50; z <= -11; z++) {
    const bx = Math.max(0, Math.abs(x) - 21), bz = Math.max(0, -z - 46, z + 15), d = Math.hypot(bx, bz) + hash(x >> 1, z >> 1, 6) * 1.6;
    const h = d < 1.2 ? topo : Math.round(topo - d * 1.9 - hash(x, z, 3)); if (h < 1) continue;
    P.cx(x, 1, z, x, h, z, (a, y, c) => (y === topo && d < 1 ? 'smooth_stone' : hash(a + y * 3, c, 2) < .3 ? 'andesite' : hash(a, c + y * 5, 9) < .22 ? 'mossy_cobblestone' : y === h && h < topo ? 'grass_block' : 'stone'));
  }
  P.cx(-21, topo, -46, 21, topo, -15, (x, y, z) => { const h = hash(x, z, 13); return h < .55 ? 'smooth_stone' : h < .85 ? 'stone_bricks' : 'polished_diorite'; });
  // escadaria
  for (let i = 0; i <= topo; i++) { P.cx(-5, 1, -14 + (topo - i), 5, i, -14 + (topo - i), 'stone_bricks'); for (let x = -4; x <= 4; x++) if (i) P.p(x, i, -14 + (topo - i), 'smooth_quartz_stairs', { d: 3 }); for (const x of [-5, 5]) P.p(x, i + 1, -14 + (topo - i), 'chiseled_stone_bricks'); }
  for (const x of [-5, 5]) { P.cx(x, topo + 1, -15, x, topo + 1, -15, 'chiseled_stone_bricks'); coluna(P, x, topo + 1, -16, 6); coluna(P, x > 0 ? 2 : -2, topo + 1, -16, 6); } P.cx(-6, topo + 7, -17, 6, topo + 7, -15, 'chiseled_stone_bricks'); telhado(P, -7, -18, 7, -14, topo + 8, 'x', 'quartz_block');   // propileu
  // Partenon
  P.em(5, topo + 1, -22, 0, () => templo(P, { l: 19, p: 23, alt: 8, degraus: 3, estatua: (Q, x, y, z) => { Q.cx(x - 1, y, z - 1, x + 1, y, z + 1, 'gold_block').p(x, y + 1, z, 'estatua', { corpo: 'gold_block', enfeite: 'quartz_block' }); } }));
  P.em(-14, topo + 1, -22, 0, () => estatuaAtena(P));
  P.em(-14, topo + 1, -34, 0, () => templo(P, { l: 9, p: 11, alt: 5 }));
  for (const [x, z] of [[-9, -18], [9, -18], [-19, -18], [18, -17]]) braseiro(P, x, topo + 1, z);
  // ágora com duas estoas e feira
  praca(P, -19, 0, 19, 27); P.em(-20, 0, 13, 3, () => estoa(P, 25)); P.em(20, 0, 13, 1, () => estoa(P, 25));
  const cores = ['red_wool', 'blue_wool', 'yellow_wool', 'light_blue_wool', 'purple_wool', 'green_wool'];
  [[-11, 6], [-4, 6], [4, 6], [11, 6]].forEach(([x, z], i) => P.em(x, 0, z, 0, () => barraca(P, cores[i], [['fruta', 'decorated_pot'], ['peixe', 'barrel'], ['decorated_pot', 'fruta'], ['barrel', 'decorated_pot']][i])));
  [[-11, 21], [11, 21]].forEach(([x, z], i) => P.em(x, 0, z, 2, () => barraca(P, cores[i + 4], [['decorated_pot', 'fruta'], ['fruta', 'peixe']][i])));
  P.em(0, 0, 14, 0, () => {   // fonte
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const r = Math.hypot(x, z); if (r < 3.7) P.p(x, 0, z, 'polished_diorite').p(x, 1, z, r > 2.6 ? 'smooth_quartz' : 'water'); }
    P.cx(0, 1, 0, 0, 3, 0, 'quartz_pillar', { eixo: 'y' }).p(0, 4, 0, 'chiseled_quartz_block').p(0, 5, 0, 'estatua', { corpo: 'quartz_block', enfeite: 'gold_block' });
  });
  P.bau(-14, 7, -40, 'atrás da estátua');
  // teatro (meia-lua) encostado na colina, a leste
  P.em(38, 0, -20, 0, () => {
    for (let x = -17; x <= 17; x++) for (let z = -17; z <= 6; z++) {
      const r = Math.hypot(x, z); if (r < 6.4) { P.p(x, 0, z, r < 1.2 ? 'gold_block' : (Math.round(r) % 3 === 0 ? 'polished_diorite' : 'smooth_sandstone')); continue; }
      if (z > 0 || r > 16.5) continue;
      const n = Math.floor(r - 6), escada = Math.abs(x) < 1 || Math.abs(Math.abs(x) - Math.abs(z) * 1) < .8, h = Math.floor(n * .8) + 1;
      P.cx(x, 0, z, x, h - 1, z, 'cut_sandstone').p(x, h, z, escada ? 'smooth_quartz' : n % 2 ? 'smooth_sandstone_slab' : 'cut_sandstone');
      if (r > 15.4) P.cx(x, h, z, x, h + 1, z, 'chiseled_sandstone');
    }
    P.cx(-9, 0, 5, 9, 0, 8, 'spruce_planks').cx(-9, 1, 5, 9, 1, 8, 'spruce_planks').cx(-9, 2, 8, 9, 6, 8, CAL); for (const x of [-9, -5, -2, 2, 5, 9]) P.cx(x, 2, 7, x, 5, 7, 'quartz_pillar', { eixo: 'y' }); P.cx(-9, 6, 7, 9, 6, 7, 'chiseled_stone_bricks').cx(-1, 2, 8, 1, 4, 8, 'red_wool'); telhado(P, -10, 6, 10, 10, 7, 'x', CAL);
  });
  // bairros de casas
  [[-32, 4, 3, 7], [-32, 14, 3, 9], [-32, 25, 3, 7], [32, 5, 1, 9], [32, 16, 1, 7], [32, 26, 1, 9]].forEach(([x, z, g, l], i) => P.em(x, 0, z, g, () => casa(P, { l, p: 7, andar2: i % 2 === 0, varanda: i % 2 === 1, cor: ['azul', 'vermelha', 'madeira'][i % 3], escondido: i === 1 })));
  [[-14, 34, 2, 9], [-24, 35, 2, 7], [14, 34, 2, 9], [24, 35, 2, 7]].forEach(([x, z, g, l], i) => P.em(x, 0, z, g, () => casa(P, { l, p: 7, andar2: i % 2 === 0, cor: ['azul', 'madeira', 'azul', 'vermelha'][i] })));
  P.em(-34, 0, -10, 3, () => casa(P, { l: 9, p: 7, andar2: true, cor: 'azul' })); P.em(-34, 0, -24, 3, () => casa(P, { l: 9, p: 7, varanda: true }));
  // porta da cidade ao sul
  for (const s of [-1, 1]) { P.cx(s * 4, 0, 44, s * 6, 7, 46, 'stone_bricks').cx(s * 4, 8, 44, s * 6, 8, 46, 'chiseled_stone_bricks'); telhado(P, s === 1 ? 3 : -7, 43, s === 1 ? 7 : -3, 47, 9, 'x', null); P.cx(s * 7, 0, 45, s * 34, 3, 45, 'stone_bricks'); for (let i = 7; i <= 34; i += 2) P.p(s * i, 4, 45, 'stone_bricks'); } P.cx(-3, 6, 44, 3, 7, 46, 'stone_bricks').cx(-3, 8, 45, 3, 8, 45, 'chiseled_stone_bricks');
  caminho(P, [[0, 27], [0, 50]], 2, 'smooth_stone'); caminho(P, [[-27, -28], [-27, 32]], 1, 'smooth_stone'); caminho(P, [[27, 0], [27, 32]], 1, 'smooth_stone'); caminho(P, [[-27, 30], [27, 30]], 1, 'smooth_stone'); caminho(P, [[0, -5], [0, 0]], 3, 'smooth_stone'); caminho(P, [[-27, -3], [30, -3]], 1, 'smooth_stone'); caminho(P, [[36, -3], [36, -10]], 1, 'smooth_stone');
  [[-28, -36], [-32, -34], [24, 41], [-21, 41], [40, 14], [-41, 10], [-41, -2], [41, 24], [44, 0], [-7, 40], [7, 40]].forEach(([x, z], i) => oliveira(P, x, 1, z, i)); [[-9, -8], [9, -8], [-14, -7], [14, -7], [-3, 41], [3, 41], [55, -20], [21, -8]].forEach(([x, z]) => cipreste(P, x, 1, z, 8));
  for (const [x, z] of [[-7, 1], [7, 1], [-7, 26], [7, 26], [-3, 33], [3, 33], [-27, 9], [27, 10]]) tocha(P, x, 1, z);
  P.pessoa('mercador', -11, 1, 5, 0).pessoa('pescador', -4, 1, 5, 0).pessoa('mercadora', 4, 1, 5, 0).pessoa('oleiro', 11, 1, 5, 0).pessoa('mercadora', -11, 1, 22, 180, { v: 1 }).pessoa('campones', 11, 1, 22, 180).pessoa('filosofo', -4, 1, 10, 60).pessoa('filosofo', -6, 1, 10, 270, { v: 1 }).pessoa('camponesa', 6, 1, 9, 200).pessoa('crianca', 8, 1, 14, 30).pessoa('sacerdotisa', 0, 8, -18, 0).pessoa('espartano', -6, 1, 1, 0, { pose: 'guarda' }).pessoa('hoplita_atenas', 6, 1, -5, 0, { pose: 'guarda' }).pessoa('hoplita_atenas', -6, 1, -5, 0, { pose: 'guarda' }).pessoa('ator', 38, 2, -14, 180).pessoa('ator', 40, 2, -14, 200, { v: 1 }).pessoa('campones', -8, 1, 12, 120, { v: 1 }).pessoa('camponesa', 9, 1, 18, 140, { v: 1 });
  [[34, -30], [36, -31], [40, -31], [42, -30], [38, -33], [31, -27], [45, -27], [44, -31]].forEach(([x, z], i) => { const r = Math.hypot(x - 38, z + 20), h = Math.floor(Math.floor(r - 6) * .8) + 1; P.pessoa(['camponesa', 'campones', 'mercador', 'filosofo'][i % 4], x, h + 1, z, 0, { v: i % 2, pose: 'sentado' }); });
  return P;
}
export const VILAS = { plebeus: vilaPlebeus, esparta, litoral, atenas };
