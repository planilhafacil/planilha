// Lendas do Olimpo — Missões dos deuses (pedido de 21/12; prévia previa/Previa-Missoes-dos-Deuses.png aprovada).
// - No Altar do Olimpo: tocar sem oferenda na mão abre a tela de missões do seu deus (sem graça: um deus sorteado).
//   Três missões por deus (fácil, média e difícil), uma de cada vez e sem limite. O botão "Ajuda do altar" mostra as
//   mensagens antigas (oferendas, armadura e arma do deus).
// - Tipos: caçar monstros (ex.: 10 hoplitas) e desafios e chefões (sem levar dano, defesas perfeitas, esquivas,
//   flechas de longe, na água, com o raio da relíquia, vencer um chefão).
// - O progresso aparece na barra de ação. Pronta: volte ao altar e a entrega é na hora (título, raio de luz, som e o
//   prêmio na mochila). Fácil: 1 Adamante + 8 ouro; média: 2 Adamantes + XP; difícil: 3 Adamantes + prêmio raro.
// - Favor dos deuses: cada missão cumprida dá 1. Títulos Herói (5), Semideus (15) e Lenda (30): a relíquia recarrega
//   mais rápido (10%, 20% e 30%).
// - Ceto e Cérbero só aparecem uma vez por mundo: depois de vencidos, eles voltam só para quem pegou a missão
//   difícil (sem filhote e sem abrir o altar de novo).
import { world, system, ItemStack, EntityDamageCause } from '@minecraft/server';
import { ActionFormData, MessageFormData } from '@minecraft/server-ui';
import { ouvir } from './eventos.js';
import { titulo } from './tela.js';
import { KEY_TEMPLO_MAR, KEY_CETO_VENCIDA, acordarCeto, lugarDaCeto } from './poseidon.js';
import { KEY_TEMPLO, acordarGuarda, lugarDaGuarda } from './submundo.js';
import { KEY_CERBERO_VENCIDO } from './hades.js';

const KEY_GRACA = 'olimpo:graca';
/** a missão de agora: { d: deus, n: nível (0 fácil, 1 média, 2 difícil), c: quantos já fez, ok: pronta } */
export const KEY_MISSAO = 'olimpo:missao';
/** quantas missões o jogador já cumpriu (o Favor dos deuses) */
export const KEY_FAVOR = 'olimpo:favor';
/** o deus sorteado para quem ainda não tem graça */
export const KEY_DEUS_MISSAO = 'olimpo:deus_missao';
/** tag do guardião (Ceto ou Cérbero) que voltou só para a missão */
export const TAG_REVANCHE = 'olimpo:revanche';

const OVERWORLD = 'minecraft:overworld';
const NETHER = 'minecraft:nether';
/** distância mínima (blocos) para a flecha "de longe" contar na missão de Ártemis */
export const LONGE_FLECHA = 10;
/** quem estiver até aqui do chefão quando ele cai também cumpre a missão de vencê-lo */
const RAIO_CHEFE = 64;

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function agora() { return system.currentTick; }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function inventory(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
function distH(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
function ehJogador(e) { return safe(() => e.typeId) === 'minecraft:player'; }
function lerJSON(k) { const v = safe(() => world.getDynamicProperty(k)); if (typeof v !== 'string') return undefined; return safe(() => JSON.parse(v)); }
function dar(p, it) {
  const c = inventory(p);
  const sobra = c ? safe(() => c.addItem(it)) : it;
  if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location));
}

// ------------------------------------------------------------------ os deuses e as missões
export const DEUSES = {
  zeus: { nome: 'Zeus', cor: '§e', fala: 'Mostre que é digno do céu, herói! Escolha a sua missão.' },
  poseidon: { nome: 'Poseidon', cor: '§b', fala: 'Os mares estão agitados. Prove o seu valor!' },
  ares: { nome: 'Ares', cor: '§c', fala: 'Quero ver monstros caindo, guerreiro! Escolha a sua missão.' },
  atena: { nome: 'Atena', cor: '§7', fala: 'A sabedoria vence a força bruta. Mostre a sua estratégia!' },
  hermes: { nome: 'Hermes', cor: '§a', fala: 'Rápido, mensageiro! Tenho tarefas para pés ligeiros.' },
  artemis: { nome: 'Ártemis', cor: '§d', fala: 'A caçada começa ao luar. Mire bem, caçador!' },
  apolo: { nome: 'Apolo', cor: '§6', fala: 'Leve a luz do sol até as sombras, herói!' },
  hades: { nome: 'Hades', cor: '§5', fala: 'O Submundo cobra os seus serviços. Não me decepcione.' },
};
/** deuses do sorteio (para quem ainda não tem graça) */
const SORTEIO = ['ares', 'atena', 'hermes', 'artemis', 'apolo'];

const SATIROS = ['olimpo:satiro', 'olimpo:satiro_bruto', 'olimpo:satiro_morto'];
/** Cada missão: tipo, alvos (ids) ou família, meta, texto da tela, nome curto da barra e o ícone. */
export const MISSOES = {
  ares: [
    { tipo: 'matar', alvos: ['olimpo:hoplita'], meta: 10, txt: 'Derrote 10 hoplitas', curto: 'hoplitas' },
    { tipo: 'semdano', meta: 3, txt: 'Vença 3 monstros sem levar dano', curto: 'sem dano' },
    { tipo: 'chefe', alvos: ['olimpo:minotauro'], meta: 1, txt: 'Vença o Minotauro', curto: 'Minotauro' },
  ],
  atena: [
    { tipo: 'matar', alvos: ['olimpo:automato'], meta: 6, txt: 'Derrote 6 autômatos', curto: 'autômatos' },
    { tipo: 'defesa', meta: 3, txt: 'Faça 3 defesas perfeitas', curto: 'defesas perfeitas' },
    { tipo: 'chefe', alvos: ['olimpo:medusa'], meta: 1, txt: 'Vença a Medusa', curto: 'Medusa' },
  ],
  hermes: [
    { tipo: 'matar', alvos: ['olimpo:harpia'], meta: 6, txt: 'Derrote 6 harpias', curto: 'harpias' },
    { tipo: 'esquiva', meta: 5, txt: 'Esquive de 5 golpes', curto: 'esquivas' },
    { tipo: 'chefe', alvos: ['olimpo:hidra'], meta: 1, txt: 'Vença a Hidra', curto: 'Hidra' },
  ],
  artemis: [
    { tipo: 'matar', alvos: ['olimpo:centauro'], meta: 5, txt: 'Derrote 5 centauros', curto: 'centauros' },
    { tipo: 'flecha', meta: 5, txt: 'Vença 5 monstros com flecha de longe', curto: 'com flecha de longe' },
    { tipo: 'chefe', alvos: ['olimpo:ciclope'], meta: 1, txt: 'Vença o Ciclope', curto: 'Ciclope' },
  ],
  apolo: [
    { tipo: 'matar', familia: 'undead', meta: 8, txt: 'Derrote 8 mortos-vivos', curto: 'mortos-vivos' },
    { tipo: 'matar', alvos: ['olimpo:sombra'], meta: 5, txt: 'Derrote 5 sombras', curto: 'sombras' },
    { tipo: 'chefe', alvos: ['olimpo:hidra'], meta: 1, txt: 'Vença a Hidra', curto: 'Hidra' },
  ],
  poseidon: [
    { tipo: 'matar', alvos: ['olimpo:tritao'], meta: 6, txt: 'Derrote 6 tritões', curto: 'tritões' },
    { tipo: 'agua', meta: 3, txt: 'Vença 3 monstros dentro da água', curto: 'na água' },
    { tipo: 'chefe', alvos: ['olimpo:ceto'], meta: 1, txt: 'Vença a Ceto', curto: 'Ceto' },
  ],
  zeus: [
    { tipo: 'matar', alvos: ['olimpo:harpia'], meta: 8, txt: 'Derrote 8 harpias', curto: 'harpias' },
    { tipo: 'raio', meta: 5, txt: 'Vença 5 monstros com o raio da relíquia', curto: 'com o raio' },
    { tipo: 'chefe', alvos: ['olimpo:ciclope'], meta: 1, txt: 'Vença o Ciclope', curto: 'Ciclope' },
  ],
  hades: [
    { tipo: 'matar', alvos: SATIROS, meta: 8, txt: 'Derrote 8 sátiros', curto: 'sátiros' },
    { tipo: 'matar', alvos: ['olimpo:guerreiro_tartaro'], meta: 5, txt: 'Derrote 5 guerreiros do Tártaro', curto: 'guerreiros do Tártaro' },
    { tipo: 'chefe', alvos: ['olimpo:cerbero'], meta: 1, txt: 'Vença o Cérbero', curto: 'Cérbero' },
  ],
};
export const NIVEIS = ['§aFácil', '§eMédia', '§cDifícil'];
/** ícone do chefão (botão da missão difícil) */
const ICONE_CHEFE = {
  'olimpo:minotauro': 'olimpo_chifre_minotauro', 'olimpo:medusa': 'olimpo_cabeca_medusa', 'olimpo:hidra': 'olimpo_escama_hidra',
  'olimpo:ciclope': 'olimpo_olho_ciclope', 'olimpo:ceto': 'olimpo_filhote_ceto', 'olimpo:cerbero': 'olimpo_dente_cerbero',
};
/** Como chamar cada chefão (aparece ao aceitar a missão difícil). */
const DICA_CHEFE = {
  'olimpo:minotauro': 'Chame o Minotauro no altar com a §fOferenda do Touro§7, ou ache o covil dele (o labirinto).',
  'olimpo:medusa': 'Chame a Medusa no altar com a §fOferenda da Pedra§7, ou ache o covil dela (o jardim de estátuas).',
  'olimpo:hidra': 'Chame a Hidra no altar com a §fOferenda do Pântano§7, ou ache o covil dela (o pântano).',
  'olimpo:ciclope': 'Chame o Ciclope no altar com a §fOferenda da Forja§7, ou ache o covil dele (a forja).',
};

// ------------------------------------------------------------------ prêmios
export const PREMIOS = [
  { adamante: 1, ouro: 8, niveis: 0, raro: false, txt: '1 Adamante + 8 ouro', ganhou: '1 Adamante e 8 ouro' },
  { adamante: 2, ouro: 0, niveis: 3, raro: false, txt: '2 Adamantes + XP', ganhou: '2 Adamantes e 3 níveis de XP' },
  { adamante: 3, ouro: 0, niveis: 5, raro: true, txt: '3 Adamantes + prêmio raro', ganhou: '3 Adamantes, 5 níveis de XP' },
];
/** prêmios raros da missão difícil (um sorteado) */
export const RAROS = [
  ['olimpo:espada_fogo', '§6Espada de Fogo'], ['olimpo:espada_gelo', '§bEspada de Gelo'], ['olimpo:espada_raio', '§eEspada do Raio'],
  ['olimpo:espada_veneno', '§2Espada de Veneno'], ['olimpo:anel_mar', '§3Anel do Mar'], ['olimpo:anel_chama', '§cAnel da Chama'],
  ['olimpo:anel_coruja', '§9Anel da Coruja'], ['olimpo:anel_vento', '§fAnel do Vento'],
  ['minecraft:enchanted_golden_apple', '§dMaçã Dourada Encantada'], ['minecraft:totem_of_undying', '§eTotem da Imortalidade'],
];

// ------------------------------------------------------------------ Favor dos deuses
/** [missões, título, recarga da relíquia] (do maior para o menor) @type {[number, string, number][]} */
export const TITULOS = [[30, 'Lenda', 0.7], [15, 'Semideus', 0.8], [5, 'Herói', 0.9]];
/** @param {import('@minecraft/server').Player} p */
export function favor(p) { const v = safe(() => p.getDynamicProperty(KEY_FAVOR)); return typeof v === 'number' ? v : 0; }
/** @param {import('@minecraft/server').Player} p */
export function tituloDe(p) { const f = favor(p); const t = TITULOS.find((x) => f >= x[0]); return t ? t[1] : undefined; }
/** Quanto a recarga da relíquia fica (1 = normal; Herói 0,9; Semideus 0,8; Lenda 0,7). @param {import('@minecraft/server').Player} p */
export function fatorFavor(p) { const f = favor(p); const t = TITULOS.find((x) => f >= x[0]); return t ? t[2] : 1; }
function textoFavor(p) {
  const f = favor(p);
  const tit = tituloDe(p);
  const prox = [...TITULOS].reverse().find((x) => f < x[0]);
  const m = f === 1 ? '1 missão' : `${f} missões`;
  let t = `§6Favor dos deuses: §f${m}`;
  if (tit) t += ` §7(§e${tit}§7)`;
  if (prox) { const falta = prox[0] - f; t += ` §7— ${falta === 1 ? 'falta 1' : `faltam ${falta}`} para §e${prox[1]}`; }
  return t;
}

// ------------------------------------------------------------------ estado
/** O deus das missões do jogador: o da graça ou um sorteado (guardado). @param {import('@minecraft/server').Player} p */
export function deusDasMissoes(p) {
  const g = safe(() => p.getDynamicProperty(KEY_GRACA));
  if (typeof g === 'string' && DEUSES[g]) return g;
  const s = safe(() => p.getDynamicProperty(KEY_DEUS_MISSAO));
  if (typeof s === 'string' && DEUSES[s]) return s;
  const n = SORTEIO[Math.floor(Math.random() * SORTEIO.length)];
  safe(() => p.setDynamicProperty(KEY_DEUS_MISSAO, n));
  return n;
}
/** A missão de agora (ou undefined). @param {import('@minecraft/server').Player} p */
export function missaoDe(p) {
  const v = safe(() => p.getDynamicProperty(KEY_MISSAO));
  if (typeof v !== 'string') return undefined;
  const m = safe(() => JSON.parse(v));
  if (!m || !MISSOES[m.d] || !MISSOES[m.d][m.n]) return undefined;
  return m;
}
function guardar(p, m) { safe(() => p.setDynamicProperty(KEY_MISSAO, m ? JSON.stringify(m) : undefined)); }
/** a missão da tabela (texto, meta...) @param {{d: string, n: number}} m */
export function info(m) { return MISSOES[m.d][m.n]; }

function nomeMissao(m) { const d = DEUSES[m.d]; return `${d.cor}Missão de ${d.nome}`; }
function mostrarProgresso(p, m, extra = '') {
  const i = info(m);
  actionbar(p, `${nomeMissao(m)}: §f${m.c}/${i.meta} ${i.curto}${extra}`);
}

/** Conta +1 na missão de agora, se for do tipo pedido (e do alvo certo). */
function contar(p, m, n = 1) {
  if (m.ok) return;
  const i = info(m);
  m.c = Math.min(i.meta, m.c + n);
  if (m.c >= i.meta) {
    m.ok = true;
    guardar(p, m);
    const d = DEUSES[m.d];
    titulo(p, '§6Missão pronta!', { subtitle: '§fVolte ao Altar do Olimpo para receber o prêmio', stayDuration: 60 });
    actionbar(p, `${nomeMissao(m)}: §a${i.meta}/${i.meta} ${i.curto} — pronta!`);
    p.sendMessage(`§6Missão pronta! §f${i.txt}. ${d.cor}${d.nome}§f espera você no §6Altar do Olimpo§f.`);
    safe(() => p.playSound('random.levelup', { volume: 0.8, pitch: 1.2 }));
    return;
  }
  guardar(p, m);
  mostrarProgresso(p, m);
}

// ------------------------------------------------------------------ contando: monstros que caem
/** @type {Map<string, {pid: string, ate: number}>} monstros atingidos pelo raio da relíquia de Zeus */
const RAIO = new Map();
/** O raio da relíquia de Zeus atingiu o monstro (chamado pelo poder do Zeus). */
export function marcarRaio(p, m) {
  const id = safe(() => m.id);
  if (!id || !p) return;
  RAIO.set(id, { pid: p.id, ate: agora() + 60 });
  if (RAIO.size > 200) { const t = agora(); for (const [k, v] of RAIO) if (v.ate < t) RAIO.delete(k); }
}

const UNDEAD_VANILLA = new Set(['minecraft:zombie', 'minecraft:husk', 'minecraft:drowned', 'minecraft:zombie_villager', 'minecraft:zombie_villager_v2',
  'minecraft:skeleton', 'minecraft:stray', 'minecraft:bogged', 'minecraft:wither_skeleton', 'minecraft:zombie_pigman', 'minecraft:phantom',
  'minecraft:zoglin', 'minecraft:wither', 'olimpo:hoplita', 'olimpo:guerreiro_tartaro', 'olimpo:satiro_morto', 'olimpo:javali_morto']);
function temFamilia(e, f) { return safe(() => e.matches({ families: [f] })) === true; }
function ehMonstro(e) {
  if (temFamilia(e, 'olimpo_aliado')) return false;
  return temFamilia(e, 'monster');
}
function ehMortoVivo(e) { return temFamilia(e, 'undead') || UNDEAD_VANILLA.has(safe(() => e.typeId) ?? ''); }
function jogadorPorId(id) { return world.getAllPlayers().find((q) => q.id === id); }

world.afterEvents.entityDie.subscribe((ev) => {
  const morto = ev.deadEntity;
  const id = safe(() => morto.typeId);
  if (!id || id === 'minecraft:player') return;
  const src = /** @type {any} */ (ev.damageSource ?? {});
  const t = agora();
  // quem venceu: o jogador do golpe (ou da flecha) ou quem chamou o raio da relíquia
  let p = src.damagingEntity && ehJogador(src.damagingEntity) ? src.damagingEntity : undefined;
  let peloRaio = false;
  const r = RAIO.get(safe(() => morto.id) ?? '');
  if (r) {
    RAIO.delete(morto.id);
    if (r.ate >= t) { const q = jogadorPorId(r.pid); if (q && (!p || q.id === p.id)) { p = q; peloRaio = true; } }
  }
  const loc = safe(() => morto.location);
  // chefões: todo mundo por perto com essa missão cumpre
  if (ICONE_CHEFE[id] && loc) {
    const dimId = safe(() => morto.dimension.id);
    for (const q of world.getAllPlayers()) {
      const m = missaoDe(q);
      if (!m || m.ok) continue;
      const i = info(m);
      if (i.tipo !== 'chefe' || !i.alvos.includes(id)) continue;
      const perto = safe(() => q.dimension.id) === dimId && dist(q.location, loc) <= RAIO_CHEFE;
      if (perto || (p && q.id === p.id)) contar(q, m);
    }
    return;
  }
  if (!p) return;
  const m = missaoDe(p);
  if (!m || m.ok) return;
  const i = info(m);
  const monstro = ehMonstro(morto);
  switch (i.tipo) {
    case 'matar':
      if (i.alvos ? i.alvos.includes(id) : i.familia === 'undead' && ehMortoVivo(morto)) contar(p, m);
      break;
    case 'semdano':
      if (monstro) contar(p, m);
      break;
    case 'flecha':
      if (monstro && src.cause === EntityDamageCause.projectile && loc && dist(p.location, loc) >= LONGE_FLECHA) contar(p, m);
      break;
    case 'agua':
      if (monstro && (safe(() => p.isInWater) || safe(() => morto.isInWater))) contar(p, m);
      break;
    case 'raio':
      if (monstro && peloRaio) contar(p, m);
      break;
    default:
  }
});

// Ares: levar dano zera a missão "sem levar dano"
const DANO_DE_LUTA = new Set([EntityDamageCause.entityAttack, EntityDamageCause.projectile, EntityDamageCause.entityExplosion,
  EntityDamageCause.magic, EntityDamageCause.sonicBoom, EntityDamageCause.thorns]);
world.afterEvents.entityHurt.subscribe((ev) => {
  const p = ev.hurtEntity;
  if (!ehJogador(p)) return;
  const src = /** @type {any} */ (ev.damageSource ?? {});
  const quem = src.damagingEntity;
  if (!(quem && quem.id !== p.id) && !DANO_DE_LUTA.has(src.cause)) return;
  const m = missaoDe(/** @type {any} */ (p));
  if (!m || m.ok || info(m).tipo !== 'semdano' || m.c === 0) return;
  m.c = 0;
  guardar(p, m);
  mostrarProgresso(p, m, ' §c— levou dano, começa de novo!');
});

// Atena (defesa perfeita) e Hermes (esquiva): o combate avisa
ouvir('defesa', (p, monstro) => system.run(() => {
  if (!valid(p) || (monstro && ehJogador(monstro))) return;
  const m = missaoDe(p);
  if (m && !m.ok && info(m).tipo === 'defesa') contar(p, m);
}));
ouvir('esquivou', (p, quem) => system.run(() => {
  if (!valid(p) || (quem && ehJogador(quem))) return;
  const m = missaoDe(p);
  if (m && !m.ok && info(m).tipo === 'esquiva') contar(p, m);
}));

// ------------------------------------------------------------------ Ceto e Cérbero voltam para a missão
let revancheEm = -9999;
const GUARDIOES = [
  { alvo: 'olimpo:ceto', vencido: KEY_CETO_VENCIDA, templo: KEY_TEMPLO_MAR, dim: OVERWORLD, lugar: lugarDaCeto, acordar: acordarCeto,
    titulo: '§3A Ceto voltou!' },
  { alvo: 'olimpo:cerbero', vencido: KEY_CERBERO_VENCIDO, templo: KEY_TEMPLO, dim: NETHER, lugar: lugarDaGuarda, acordar: acordarGuarda,
    titulo: '§4O Cérbero voltou!' },
];
/** Quem tem a missão difícil da Ceto (ou do Cérbero) e chega no templo faz o guardião voltar, só para essa luta. */
export function vigiarRevanche() {
  for (const G of GUARDIOES) {
    if (!world.getDynamicProperty(G.vencido)) continue;
    const t = lerJSON(G.templo);
    if (!t) continue;
    const spot = G.lugar(t);
    let dimG;
    const quem = [];
    for (const q of world.getAllPlayers()) {
      if (safe(() => q.dimension.id) !== G.dim || distH(q.location, t) > 120) continue;
      dimG = q.dimension;
      const m = missaoDe(q);
      if (m && !m.ok && info(m).tipo === 'chefe' && info(m).alvos.includes(G.alvo) && distH(q.location, t) < 48) quem.push(q);
    }
    if (!dimG) continue;
    const ja = (safe(() => dimG.getEntities({ type: G.alvo, location: spot, maxDistance: 96 })) ?? []);
    if (ja.length || !quem.length || agora() - revancheEm < 400) continue;
    if (!safe(() => dimG.isChunkLoaded(spot))) continue;
    const g = G.acordar(dimG, t, true);
    if (!g) continue;
    revancheEm = agora();
    for (const q of quem) titulo(q, G.titulo, { subtitle: '§fSó para a sua missão', stayDuration: 60 });
  }
}
/** O guardião da revanche some se ninguém estiver por perto (não fica perdido pelo mundo). */
function limparRevanche() {
  for (const G of GUARDIOES) {
    const dim = safe(() => world.getDimension(G.dim.replace('minecraft:', '')));
    if (!dim) continue;
    for (const g of safe(() => dim.getEntities({ type: G.alvo, tags: [TAG_REVANCHE] })) ?? []) {
      const alguem = world.getAllPlayers().some((q) => safe(() => q.dimension.id) === G.dim && dist(q.location, g.location) < 96);
      if (!alguem) safe(() => g.remove());
    }
  }
}
system.runInterval(() => { safe(vigiarRevanche); safe(limparRevanche); }, 100);

// ------------------------------------------------------------------ o altar: tela, aceitar, desistir e entregar
const ABERTO = new Map();
/**
 * Tocar no Altar do Olimpo sem oferenda: entrega a missão pronta ou abre a tela de missões.
 * @param {import('@minecraft/server').Player} p
 * @param {{x:number,y:number,z:number}} altar centro do altar (para o raio de luz)
 * @param {(p: any) => void} ajuda mostra as mensagens antigas do altar
 */
export function abrirMissoes(p, altar, ajuda) {
  const t = agora();
  if (t - (ABERTO.get(p.id) ?? -99) < 10) return;
  ABERTO.set(p.id, t);
  const m = missaoDe(p);
  if (m && m.ok) { entregar(p, m, altar); return; }
  if (m) { telaAndamento(p, m, ajuda); return; }
  telaEscolha(p, ajuda);
}

function telaEscolha(p, ajuda) {
  const g = deusDasMissoes(p);
  const d = DEUSES[g];
  const form = new ActionFormData()
    .title(`Missões de ${d.nome}`)
    .body(`${d.cor}${d.nome}: §f"${d.fala}"\n\n${textoFavor(p)}`);
  MISSOES[g].forEach((x, n) => {
    const icone = n === 0 ? 'textures/items/olimpo_espada_bronze' : n === 1 ? `textures/items/olimpo_reliquia_${g}` : `textures/items/${ICONE_CHEFE[x.alvos[0]]}`;
    form.button(`${NIVEIS[n]} §r— ${x.txt}\n§8Prêmio: ${PREMIOS[n].txt}`, icone);
  });
  form.button('Ajuda do altar\n§8(oferendas e armaduras)');
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    if (r.selection === 3) { ajuda(p); return; }
    if (missaoDe(p)) return; // pegou outra no meio do caminho
    aceitar(p, g, r.selection);
  }).catch(() => {});
}

/** Começa a missão. @param {import('@minecraft/server').Player} p @param {string} g @param {number} n */
export function aceitar(p, g, n) {
  const x = MISSOES[g][n];
  if (!x) return;
  const m = { d: g, n, c: 0, ok: false };
  guardar(p, m);
  const d = DEUSES[g];
  p.sendMessage(`${d.cor}Missão de ${d.nome} §f(${NIVEIS[n]}§f): §e${x.txt}§f. Prêmio: ${PREMIOS[n].txt}. §7Volte ao altar quando terminar.`);
  if (x.tipo === 'chefe') dicaChefe(p, x.alvos[0]);
  if (x.tipo === 'semdano') p.sendMessage('§7Se levar dano de um monstro, a conta começa de novo.');
  if (x.tipo === 'defesa') p.sendMessage('§7Defesa perfeita: segure o escudo (ou agache) bem na hora em que o golpe chega.');
  if (x.tipo === 'esquiva') p.sendMessage('§7Esquiva: toque 2 vezes no agachar bem na hora do golpe.');
  if (x.tipo === 'flecha') p.sendMessage(`§7Conta quando a flecha vence o monstro a ${LONGE_FLECHA} blocos ou mais de você.`);
  if (x.tipo === 'agua') p.sendMessage('§7Conta quando você (ou o monstro) está dentro da água.');
  if (x.tipo === 'raio') p.sendMessage('§7Use a relíquia de Zeus: conta o monstro que cair pelo raio.');
  safe(() => p.playSound('random.orb', { volume: 0.8, pitch: 0.8 }));
  mostrarProgresso(p, m);
}

function dicaChefe(p, alvo) {
  if (DICA_CHEFE[alvo]) { p.sendMessage('§7' + DICA_CHEFE[alvo]); return; }
  const G = GUARDIOES.find((x) => x.alvo === alvo);
  if (!G) return;
  const t = lerJSON(G.templo);
  const onde = t ? ` §eX ${t.x}, Y ${t.y}, Z ${t.z}` : '';
  const ceto = alvo === 'olimpo:ceto';
  if (world.getDynamicProperty(G.vencido)) {
    p.sendMessage(ceto ? `§7A Ceto volta ao §bTemplo de Poseidon§7 (no fundo do mar) só para a sua luta: vá até lá.${onde}`
      : `§7O Cérbero volta ao §4Templo do Submundo§7 (no Nether) só para a sua luta: vá até lá.${onde}`);
  } else {
    p.sendMessage(ceto ? `§7A Ceto guarda o §bTemplo de Poseidon§7, no fundo de um mar bem fundo.${onde}`
      : `§7O Cérbero guarda o §4Templo do Submundo§7, no Nether.${onde}`);
  }
}

function telaAndamento(p, m, ajuda) {
  const d = DEUSES[m.d];
  const i = info(m);
  const form = new ActionFormData()
    .title(`Missões de ${d.nome}`)
    .body(`${d.cor}${d.nome}: §f"Ainda falta terminar a sua missão."\n\n§eMissão (${NIVEIS[m.n]}§e): §f${i.txt}\n§eProgresso: §f${m.c}/${i.meta} ${i.curto}\n§ePrêmio: §f${PREMIOS[m.n].txt}\n\n${textoFavor(p)}`)
    .button('Continuar a missão')
    .button('§cDesistir da missão')
    .button('Ajuda do altar\n§8(oferendas e armaduras)');
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    if (r.selection === 0) { mostrarProgresso(p, m); return; }
    if (r.selection === 2) { ajuda(p); return; }
    const conf = new MessageFormData()
      .title('Desistir da missão?')
      .body(`Você perde o progresso (§e${m.c}/${i.meta} ${i.curto}§r).\n\nDepois pode pegar outra missão no altar.`)
      .button1('§cSim, desistir')
      .button2('Voltar');
    conf.show(p).then((c) => {
      if (c.canceled || c.selection !== 0 || !valid(p)) return;
      guardar(p, undefined);
      actionbar(p, `${nomeMissao(m)}: §7você desistiu.`);
      p.sendMessage('§7Você desistiu da missão. Toque no altar para pegar outra.');
    }).catch(() => {});
  }).catch(() => {});
}

/** Entrega a missão pronta: prêmio, Favor, título, raio de luz e som. */
function entregar(p, m, altar) {
  const d = DEUSES[m.d];
  const pr = PREMIOS[m.n];
  guardar(p, undefined);
  dar(p, new ItemStack('olimpo:adamante', pr.adamante));
  if (pr.ouro) dar(p, new ItemStack('minecraft:gold_ingot', pr.ouro));
  if (pr.niveis) safe(() => p.addLevels(pr.niveis));
  let ganhou = pr.ganhou;
  if (pr.raro) {
    const [id, nome] = RAROS[Math.floor(Math.random() * RAROS.length)];
    dar(p, new ItemStack(id, 1));
    ganhou += ` e ${nome}`;
  }
  const antes = tituloDe(p);
  const f = favor(p) + 1;
  safe(() => p.setDynamicProperty(KEY_FAVOR, f));
  const depois = tituloDe(p);
  titulo(p, '§6Missão cumprida!', { subtitle: `${d.cor}${d.nome}§f está orgulhoso de você`, stayDuration: 60 });
  p.sendMessage(`${d.cor}${d.nome}: §f"Muito bem! Os deuses viram a sua força."`);
  p.sendMessage(`§6Você ganhou: §f${ganhou}§f.`);
  if (depois && depois !== antes) {
    const fator = Math.round((1 - fatorFavor(p)) * 100);
    p.sendMessage(`§6Novo título: §e${depois} §7(${f} missões) §f— a sua relíquia recarrega ${fator}% mais rápido.`);
    system.runTimeout(() => { if (valid(p)) titulo(p, `§e${depois}`, { subtitle: '§fNovo título dos deuses', stayDuration: 50 }); }, 75);
  }
  // raio de luz no altar
  const dim = p.dimension;
  const c = altar ?? p.location;
  for (let y = 0; y < 14; y += 0.5) particle(dim, 'minecraft:totem_particle', { x: c.x, y: c.y + 0.5 + y, z: c.z });
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    particle(dim, 'minecraft:villager_happy', { x: c.x + Math.cos(a) * 1.5, y: c.y + 1, z: c.z + Math.sin(a) * 1.5 });
  }
  sound(dim, 'random.totem', c, 0.6, 1.2);
  safe(() => p.playSound('random.levelup', { volume: 1, pitch: 1 }));
}
