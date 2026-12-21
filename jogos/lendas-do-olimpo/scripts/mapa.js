// Mini mapa desenhado no canto de cima, à direita.
// - 21 x 21 quadradinhos desenhados (árvores vistas de cima, água com ondinhas...), cada um vale 2 x 2 blocos
//   (vê 21 blocos em volta). Norte para cima.
// - Duas camadas: o mapa vai no TÍTULO (com a CHAVE) e o fundo só de terreno no SUBTÍTULO (com o FUNDO); o fundo é
//   desenhado por baixo e tapa o espaço que o jogo deixa entre as letras (as "listras" que o usuário viu em 21/12).
// - Só redesenha quando você muda de quadradinho ou vira (e a cada meio segundo para os monstros): anda liso e leve.
// - Na superfície: cor do bloco de cima; mais claro se for mais alto que o vizinho do norte, mais escuro se for mais baixo.
// - Em caverna, dentro de casa fechada e no Nether: mostra a altura dos seus pés (parede, chão, buraco).
// - Ícones: você (seta branca), monstros (vermelho), chefões (caveira roxa), outros jogadores (azul),
//   montarias (branco), Monte do Olimpo (templo dourado, ou seta dourada na borda quando está longe),
//   covil de chefão mais perto ainda não vencido (escudo vermelho, ou seta vermelha na borda), e os templos dos
//   Três Grandes na dimensão de cada um: Mar (azul), Submundo (roxo, no Nether) e Céu (branco, no End),
//   e o Coliseu da Arena com ondas (anel laranja).
// - Redondo (21/12): aro dourado com N, S, L e O; embaixo a sua posição (X Y Z) e o sol ou a lua.
// - Agache e use uma bússola para desligar ou ligar.
// O desenho das letras e a tela ficam em gen/mini_mapa.py; o mapa vai como título escondido com a CHAVE.
import { world, system } from '@minecraft/server';
import { CHAVE, FUNDO, LADO, BLOCOS, NV, TIPOS, ICONES, PECAS, TERRENO, ICONE, PAG_PECAS } from './mapa_dados.js';
import { tituloLivre } from './tela.js';
import { covilMaisPerto } from './covis_jogo.js';

const safe = (f) => { try { return f(); } catch { return undefined; } };
/** @type {Record<string, number>} */
const T = Object.fromEntries(TIPOS.map((n, i) => [n, i]));
/** @type {Record<string, number>} */
const I = Object.fromEntries(ICONES.map((n, i) => [n, i]));
/** peças soltas (vazio, aro, N, S, L, O, sol, lua) */
const PC = Object.fromEntries(PECAS.map((n, i) => [n, String.fromCharCode(PAG_PECAS + i)]));

export const MAPA = {
  meio: (LADO - 1) >> 1,
  cada: 10,        // monstros e o que falta ler: a cada meio segundo
  olha: 2,         // confere a cada 2 tiques se você mudou de quadradinho ou virou (aí redesenha na hora)
  leituras: 110,   // no máximo tantas colunas lidas por atualização de cada jogador
  vale: { s: 600, c: 160 }, // uma leitura vale 30 s na superfície, 8 s em caverna
  alturaIcone: 24, // monstros até 24 blocos acima ou abaixo
};
const MEIO = MAPA.meio;
const NT = TIPOS.length;
/** letra do terreno (tipo, tom 0..2, desenho 0..NV-1) e do ícone em cima do terreno */
export const letraTerreno = (t, tom, v) => String.fromCharCode(TERRENO + (t * 3 + tom) * NV + v);
export const letraIcone = (i, t) => String.fromCharCode(ICONE + i * NT + t);
/** desenho do quadradinho: muda de um lugar para outro, mas é sempre o mesmo no mesmo lugar */
export function desenhoDe(cx, cz) { return ((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 4) % NV; }
const KEY_DESLIGADO = 'olimpo:mapa_desligado';
const PRIORIDADE = { eu: 9, chefe: 6, jogador: 5, monstro: 4, montaria: 3, templo: 2, covil: 2, mar: 2, submundo: 2, ceu: 2, arena: 2, seta: 1, cseta: 1, mseta: 1, sseta: 1, useta: 1, aseta: 1 };
/** o mapa é redondo: só os quadradinhos dentro do círculo mostram o terreno */
const RAIO2 = (MAPA.meio + 0.5) ** 2;
export function noCirculo(c, r) { return (c - MAPA.meio) ** 2 + (r - MAPA.meio) ** 2 <= RAIO2; }
/** aro: os quadradinhos de fora que encostam no círculo (uma volta fina de contas douradas) */
function noAro(c, r) {
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const cc = c + dc, rr = r + dr;
    if (cc >= 0 && rr >= 0 && cc < LADO && rr < LADO && noCirculo(cc, rr)) return true;
  }
  return false;
}
/** templos dos Três Grandes: chave do mundo, dimensão, ícone, seta, cor e nome no rodapé */
const TEMPLOS = [
  { chave: 'olimpo:templo_mar', dim: 'minecraft:overworld', icone: 'mar', seta: 'mseta', cor: '§b', nome: 'Mar' },
  { chave: 'olimpo:templo_submundo', dim: 'minecraft:nether', icone: 'submundo', seta: 'sseta', cor: '§d', nome: 'Submundo' },
  { chave: 'olimpo:templo_ceu', dim: 'minecraft:the_end', icone: 'ceu', seta: 'useta', cor: '§f', nome: 'Céu' },
  { chave: 'olimpo:coliseu', dim: 'minecraft:overworld', icone: 'arena', seta: 'aseta', cor: '§6', nome: 'Arena' },
];
const templos = { ate: -1, pos: /** @type {Record<string, {x:number,z:number}|undefined>} */ ({}) };
function posTemplos(agora) {
  if (templos.ate > agora) return templos.pos;
  const pos = {};
  for (const t of TEMPLOS) {
    const a = safe(() => JSON.parse(String(world.getDynamicProperty(t.chave))));
    if (a && typeof a.x === 'number' && typeof a.z === 'number') pos[t.chave] = { x: a.x, z: a.z };
  }
  templos.ate = agora + 100; templos.pos = pos;
  return pos;
}
/** dia (sol) ou noite (lua), pela hora do mundo */
export function deDia() {
  const h = safe(() => world.getTimeOfDay()) ?? 6000;
  return h < 12500 || h >= 23500;
}

/** Que cor (tipo) um bloco tem no mapa. @param {string} id */
export function tipoDoBloco(id) {
  if (id.startsWith('olimpo:')) return T.ouro;
  const n = id.startsWith('minecraft:') ? id.slice(10) : id;
  if (/water|bubble_column|kelp|seagrass|sea_pickle/.test(n)) return T.agua;
  if (/lava|magma/.test(n)) return T.lava;
  if (/soul_(sand|soil)/.test(n)) return T.almas;
  if (/crimson|nether_wart_block|weeping/.test(n)) return T.carmesim;
  if (/warped|twisting/.test(n)) return T.distorcido;
  if (/netherrack|nether_brick|nether_gold_ore|quartz_ore|nether_sprouts|nether_wart/.test(n)) return T.netherrack;
  if (/basalt|blackstone/.test(n)) return T.basalto;
  if (/glowstone|shroomlight|gold_block/.test(n)) return T.ouro;
  if (/end_stone|purpur|chorus/.test(n)) return T.end;
  if (/obsidian|bedrock/.test(n)) return T.obsidiana;
  if (/cherry_leaves/.test(n)) return T.cerejeira;
  if (/birch_leaves|azalea_leaves/.test(n)) return T.folhas_claras;
  if (/(spruce|dark_oak|pale_oak)_leaves/.test(n)) return T.folhas_escuras;
  if (/leaves|vine|azalea|mangrove_roots|cactus|dripleaf|lily_pad/.test(n)) return T.folhas;
  if (/snow/.test(n)) return T.neve;
  if (/ice/.test(n)) return T.gelo;
  if (/dirt_path/.test(n)) return T.caminho;
  if (/farmland|wheat|carrots|potatoes|beetroot|melon|pumpkin|hay_block|sweet_berry/.test(n)) return T.plantacao;
  if (/mycelium|podzol|mushroom/.test(n)) return T.micelio;
  if (/grass|fern|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|lilac|peony|rose|bush|sapling|sugar_cane|bamboo|moss_block|moss_carpet|pink_petals|leaf_litter/.test(n)) return T.grama;
  if (/red_sand/.test(n)) return T.areia_vermelha;
  if (/^mud$|mud_bricks|packed_mud|muddy/.test(n)) return T.barro;
  if (n === 'clay') return T.argila;
  if (/terracotta|hardened_clay/.test(n) || n === 'brick_block' || n === 'bricks' || /^brick_/.test(n)) return T.terracota;
  if (/sand/.test(n)) return T.areia;
  if (/gravel/.test(n)) return T.cascalho;
  if (/dirt|mud/.test(n)) return T.terra;
  if (/quartz|diorite|calcite|bone_block|white|smooth_stone/.test(n)) return T.marmore;
  if (/log|wood|planks|stem|hyphae|fence|door|bookshelf|crafting_table|chest|barrel|oak|spruce|birch|jungle|acacia|cherry|mangrove/.test(n)) return T.madeira;
  if (/stone|cobble|andesite|granite|deepslate|tuff|ore|dripstone|clay|brick/.test(n)) return T.pedra;
  return T.construcao;
}

/** @typedef {{ t: number, y: number, tom?: number, ate: number }} Celula */

/** @param {import('@minecraft/server').Dimension} dim */
function lerSuperficie(dim, x, z) {
  const b = safe(() => dim.getTopmostBlock({ x, z }));
  if (!b) return { t: T.vazio, y: -999 };
  let t = tipoDoBloco(b.typeId);
  if (t === T.agua) {
    const fundo = safe(() => dim.getBlock({ x, y: b.y - 4, z }));
    if (fundo && /water/.test(fundo.typeId)) t = T.agua_funda;
  }
  return { t, y: b.y };
}

/** Caverna / Nether: o que tem na altura dos pés. @param {import('@minecraft/server').Dimension} dim */
function lerCaverna(dim, x, z, py) {
  const b = safe(() => dim.getTopmostBlock({ x, z }, py + 1));
  if (!b) return { t: T.vazio, y: -999 };
  const t = tipoDoBloco(b.typeId);
  if (b.y >= py) return { t: (t === T.agua || t === T.lava) ? t : T.parede, y: b.y, tom: 1 };
  const fundo = py - 1 - b.y;
  if (fundo > 6) return { t: T.vazio, y: b.y };
  return { t, y: b.y, tom: fundo <= 1 ? 1 : 0 };
}

/** 's' = superfície; 'c<altura>' = caverna. @param {import('@minecraft/server').Player} p */
export function modo(p) {
  const dim = p.dimension;
  const py = Math.floor(p.location.y);
  if (dim.id === 'minecraft:nether') return 'c' + py;
  if (dim.id === 'minecraft:overworld') {
    const luz = safe(() => dim.getSkyLightLevel({ x: p.location.x, y: py + 1, z: p.location.z }));
    if (luz !== undefined && luz <= 4) {
      const topo = safe(() => dim.getTopmostBlock({ x: p.location.x, z: p.location.z }));
      if (topo && topo.y > py + 2) return 'c' + py;
    }
  }
  return 's';
}

/** @type {Map<string, Celula>} */
const memoria = new Map();
/** @type {Map<string, string>} */
const ultimo = new Map();
const travaBussola = new Map();
let monte = { ate: -1, pos: undefined };

function posMonte(agora) {
  if (monte.ate > agora) return monte.pos;
  let pos;
  const m = safe(() => JSON.parse(String(world.getDynamicProperty('olimpo:monte'))));
  if (m && typeof m.cx === 'number') pos = { x: m.cx, z: m.cz };
  else {
    const a = safe(() => JSON.parse(String(world.getDynamicProperty('olimpo:altar'))));
    if (a && typeof a.x === 'number') pos = { x: a.x, z: a.z };
  }
  monte = { ate: agora + 100, pos };
  return pos;
}

/** Direção 0..7 (0 = direita/leste, 2 = baixo/sul, 4 = esquerda/oeste, 6 = cima/norte). */
export function direcao(dx, dz) {
  return ((Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) % 8) + 8) % 8;
}

/** Para onde o jogador olha (0..7). @param {import('@minecraft/server').Player} p */
function direcaoDoJogador(p) {
  const yaw = (safe(() => p.getRotation().y) ?? 0) * Math.PI / 180;
  return direcao(-Math.sin(yaw), Math.cos(yaw));
}

/** @param {import('@minecraft/server').Entity} e */
function iconeDe(e, p) {
  if (e.typeId === 'minecraft:player') return e.id === p.id ? undefined : 'jogador';
  if (e.typeId === 'minecraft:wither' || e.typeId === 'minecraft:ender_dragon') return 'chefe';
  if (safe(() => e.matches({ families: ['olimpo_chefe'] }))) return 'chefe';
  if (safe(() => e.matches({ families: ['olimpo_montaria'] }))) return 'montaria';
  if (safe(() => e.matches({ families: ['monster'] }))) return 'monstro';
  return undefined;
}

/**
 * Monta o texto do mapa de um jogador (só a camada de cima).
 * @param {import('@minecraft/server').Player} p
 */
export function montarMapa(p, agora = system.currentTick) { return montarCamadas(p, agora).mapa; }

/**
 * Monta as duas camadas do mapa: `mapa` (título) e `fundo` (subtítulo, só terreno, vai por baixo).
 * @param {import('@minecraft/server').Player} p
 */
export function montarCamadas(p, agora = system.currentTick) {
  const dim = p.dimension;
  const m = modo(p);
  const caverna = m !== 's';
  const py = Math.floor(p.location.y);
  const cx0 = Math.floor(p.location.x / BLOCOS), cz0 = Math.floor(p.location.z / BLOCOS);
  const centro = (c) => c * BLOCOS + (BLOCOS >> 1);
  // 1) terreno: o que já está na memória; lê o que falta (o mais perto do meio primeiro)
  const faltam = [];
  /** @type {(Celula | undefined)[][]} */
  const grade = [];
  for (let r = -1; r < LADO; r++) {
    const linha = [];
    for (let c = 0; c < LADO; c++) {
      // redondo: só lê o que aparece (e a linha de cima, só para o tom da primeira linha)
      if (!noCirculo(c, Math.max(0, r))) { linha.push(undefined); continue; }
      const cx = cx0 + c - MEIO, cz = cz0 + r - MEIO;
      const k = `${dim.id}|${m}|${cx}|${cz}`;
      const v = memoria.get(k);
      if (!v || v.ate < agora) faltam.push({ k, cx, cz, r, c, velho: !!v, d: Math.abs(c - MEIO) + Math.abs(r - MEIO) });
      linha.push(v);
    }
    grade.push(linha);
  }
  faltam.sort((a, b) => (a.velho - b.velho) || (a.d - b.d));
  for (const f of faltam.slice(0, MAPA.leituras)) {
    const x = centro(f.cx), z = centro(f.cz);
    const v = caverna ? lerCaverna(dim, x, z, py) : lerSuperficie(dim, x, z);
    const cel = { ...v, ate: agora + (v.y === -999 ? 100 : MAPA.vale[caverna ? 'c' : 's']) };
    memoria.set(f.k, cel);
    grade[f.r + 1][f.c] = cel;
  }
  // 2) ícones
  /** @type {Map<number, string>} */
  const icones = new Map();
  const por = (c, r, nome) => {
    if (c < 0 || r < 0 || c >= LADO || r >= LADO || !noCirculo(c, r)) return;
    const k = r * LADO + c, atual = icones.get(k);
    const pri = (n) => PRIORIDADE[n.replace(/\d$/, '')] ?? 0;
    if (!atual || pri(nome) > pri(atual)) icones.set(k, nome);
  };
  por(MEIO, MEIO, 'eu' + direcaoDoJogador(p));
  const raio = (MEIO + 1) * BLOCOS * 1.42;
  for (const e of safe(() => dim.getEntities({ location: p.location, maxDistance: raio })) ?? []) {
    const nome = iconeDe(e, p);
    if (!nome || Math.abs(e.location.y - p.location.y) > MAPA.alturaIcone) continue;
    por(Math.floor(e.location.x / BLOCOS) - cx0 + MEIO, Math.floor(e.location.z / BLOCOS) - cz0 + MEIO, nome);
  }
  // lugares: o ícone no mapa quando está perto; longe, uma seta na borda do círculo; e a distância embaixo
  const distancias = [];
  const lugar = (pos, icone, setaNome, texto) => {
    const dx = pos.x - p.location.x, dz = pos.z - p.location.z;
    const mc = Math.floor(pos.x / BLOCOS) - cx0 + MEIO, mr = Math.floor(pos.z / BLOCOS) - cz0 + MEIO;
    if (mc >= 0 && mr >= 0 && mc < LADO && mr < LADO && noCirculo(mc, mr)) por(mc, mr, icone);
    else {
      // a seta vai no último quadradinho de dentro do círculo, na direção do lugar
      const n = Math.max(1e-6, Math.hypot(dx, dz));
      for (let t = MEIO + 0.5; t > 0; t -= 0.25) {
        const sc = MEIO + Math.round(dx / n * t), sr = MEIO + Math.round(dz / n * t);
        if (noCirculo(sc, sr)) { por(sc, sr, setaNome + direcao(dx, dz)); break; }
      }
    }
    distancias.push(`${texto}: ${Math.round(Math.hypot(dx, dz))}`);
  };
  const mt = dim.id === 'minecraft:overworld' ? posMonte(agora) : undefined;
  if (mt) lugar(mt, 'templo', 'seta', '§6Monte');
  const cv = dim.id === 'minecraft:overworld' ? safe(() => covilMaisPerto(p.location.x, p.location.z)) : undefined;
  if (cv) lugar(cv, 'covil', 'cseta', '§cCovil');
  const tps = posTemplos(agora);
  for (const t of TEMPLOS) if (t.dim === dim.id && tps[t.chave]) lugar(tps[t.chave], t.icone, t.seta, t.cor + t.nome);
  // embaixo: sua posição e o sol ou a lua (só no mundo normal: no Nether e no End não tem dia e noite)
  const L = p.location;
  let rodape = `\n§fX ${Math.floor(L.x)} Y ${Math.floor(L.y)} Z ${Math.floor(L.z)}`;
  if (dim.id === 'minecraft:overworld') rodape += ' ' + (deDia() ? PC.sol : PC.lua);
  for (let i = 0; i < distancias.length; i += 2) rodape += '\n' + distancias.slice(i, i + 2).join('  ');
  // 3) texto: cada quadradinho é uma letra da nossa fonte
  // redondo: uma volta a mais em cada lado para o aro dourado e as letras N (cima), S (baixo), O (esquerda), L (direita)
  let txt = CHAVE, fundo = FUNDO;
  for (let r = -1; r <= LADO; r++) {
    txt += '\n'; fundo += '\n';
    for (let c = -1; c <= LADO; c++) {
      if (!(r >= 0 && c >= 0 && r < LADO && c < LADO && noCirculo(c, r))) {
        if (r === -1 && c === MEIO) txt += PC.N;
        else if (r === LADO && c === MEIO) txt += PC.S;
        else if (c === -1 && r === MEIO) txt += PC.O;
        else if (c === LADO && r === MEIO) txt += PC.L;
        else txt += noAro(c, r) ? PC.aro : PC.vazio;
        fundo += PC.vazio;
        continue;
      }
      const cel = grade[r + 1][c];
      const norte = grade[r][c];
      const t = cel ? cel.t : T.vazio;
      let tom = cel?.tom ?? 1;
      if (cel && !caverna && cel.tom === undefined && norte && norte.y !== -999 && cel.y !== -999) tom = cel.y > norte.y ? 2 : cel.y < norte.y ? 0 : 1;
      const ic = icones.get(r * LADO + c);
      const chao = letraTerreno(t, tom, desenhoDe(cx0 + c - MEIO, cz0 + r - MEIO));
      txt += ic ? letraIcone(I[ic], t) : chao;
      fundo += chao;
    }
  }
  return { mapa: txt + rodape, fundo };
}

/** @param {import('@minecraft/server').Player} p @param {{ mapa: string, fundo: string }} c */
function enviar(p, c) {
  const chave = c.mapa + c.fundo;
  if (ultimo.get(p.id) === chave || !tituloLivre(p)) return;
  ultimo.set(p.id, chave);
  safe(() => p.onScreenDisplay.setTitle(c.mapa, { fadeInDuration: 0, stayDuration: 1, fadeOutDuration: 0, subtitle: c.fundo }));
}

/** O que muda o desenho na hora: dimensão, quadradinho onde você está e para onde olha. */
function estado(p) {
  const L = p.location;
  return `${p.dimension.id}|${Math.floor(L.x / BLOCOS)}|${Math.floor(L.z / BLOCOS)}|${direcaoDoJogador(p)}`;
}
/** @type {Map<string, { e: string, t: number }>} */
const visto = new Map();

/** @param {import('@minecraft/server').Player} p */
export function mapaLigado(p) { return !safe(() => p.getDynamicProperty(KEY_DESLIGADO)); }

system.runInterval(() => {
  const agora = system.currentTick;
  const jogadores = world.getAllPlayers();
  jogadores.forEach((p, i) => {
    if ((agora + i) % MAPA.olha !== 0 || !p.isValid) return;
    if (!mapaLigado(p)) { enviar(p, { mapa: CHAVE, fundo: FUNDO }); return; }
    // redesenha na hora quando você muda de quadradinho ou vira; senão, a cada meio segundo (monstros andando)
    const e = safe(() => estado(p)) ?? '';
    const v = visto.get(p.id);
    if (v && v.e === e && agora - v.t < MAPA.cada) return;
    visto.set(p.id, { e, t: agora });
    const c = safe(() => montarCamadas(p, agora));
    if (c) enviar(p, c);
  });
  if (agora % 200 === 0 && memoria.size > 9000) memoria.clear();
}, 1);

/** Agachado + bússola: liga ou desliga. @param {import('@minecraft/server').Player} p */
function alternar(p, item) {
  if (item?.typeId !== 'minecraft:compass' || !p.isSneaking) return;
  const agora = system.currentTick;
  if ((travaBussola.get(p.id) ?? -99) > agora) return;
  travaBussola.set(p.id, agora + 10);
  const desligar = mapaLigado(p);
  safe(() => p.setDynamicProperty(KEY_DESLIGADO, desligar));
  ultimo.delete(p.id); visto.delete(p.id);
  safe(() => p.onScreenDisplay.setActionBar(desligar
    ? '§7Mini mapa desligado. Agache e use a bússola para ligar de novo.'
    : '§aMini mapa ligado!'));
}
world.afterEvents.itemUse.subscribe((ev) => alternar(ev.source, ev.itemStack));
world.afterEvents.playerInteractWithBlock.subscribe((ev) => alternar(ev.player, ev.itemStack));
// a tela pode ser recriada ao nascer ou trocar de mundo: manda o mapa de novo
world.afterEvents.playerSpawn.subscribe((ev) => { ultimo.delete(ev.player.id); visto.delete(ev.player.id); });
world.afterEvents.playerDimensionChange.subscribe((ev) => { ultimo.delete(ev.player.id); visto.delete(ev.player.id); });
