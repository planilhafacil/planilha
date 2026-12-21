// Lendas do Olimpo — Armas da Arena: 10 armas (espartanas, bárbaras, de gladiador e de arremesso) em 4 níveis.
// Cada chefão da Arena (ondas 5, 10, 15 e 20) põe UMA delas no baú, sorteada (pode repetir). O nível é o da onda:
// Bronze (dano normal), Ferro (+2), Campeã (+4) e Lendária da Arena (+6, com brilho).
// Qualquer jogador usa. Cada arma tem um golpe especial no "usar", e depois descansa:
// - Lança Espartana: arremesso que volta (até 20 blocos, acerta quem estiver no caminho). 6 s.
// - Espada Espartana: investida (5 blocos para a frente cortando). 5 s.
// - Escudo Espartano: carga (corre empurrando todo mundo); na segunda mão tira 25% do dano (main.js). 7 s.
// - Machado Bárbaro: giro (acerta todos em volta, 4 blocos). 7 s.
// - Clava com Pregos: pancada no chão (a terra treme; monstros perto ficam tontos 2 s). 8 s.
// - Espada Curva: corte que sangra (perde vida por 5 s). 6 s.
// - Tridente de Gladiador: puxão (fisga um monstro a até 8 blocos e traz para perto). 6 s.
// - Rede de Gladiador: prende (3, 4, 5 ou 6 s pelo nível; chefões só ficam lentos). 10 s.
// - Dardos: três de uma vez, em leque; não acabam (voltam para a mão). 3 s.
// - Machadinha: ricochete (acerta um, pula para outro perto e volta). 4 s.
// Física: tudo tem peso (lança, dardos, machadinha e rede caem no caminho; o empurrão usa o mesmo "arremessar" dos
// poderes; chefões quase não saem do lugar). Os números de descanso são os mesmos de gen/armas_arena_pacote.DESCANSO
// (o desenho some da mão enquanto a arma está fora: o script segura a recarga acima do descanso).
import { world, system, ItemStack, EquipmentSlot, EntityDamageCause, GameMode } from '@minecraft/server';
import { arremessar } from './poderes_deuses.js';
import { monstros, monstroNoCaminho, solido, bater, particula, som, mover, sangrar, atordoar, pontaGiro } from './armas_deuses.js';
import { tocarMovimento } from './movimentos.js';

const PLAYER = 'minecraft:player';
export const ARMAS = ['lanca', 'xifos', 'escudo', 'machado', 'clava', 'falx', 'tridente', 'rede', 'dardos', 'machadinha'];
export const NIVEIS = ['bronze', 'ferro', 'campea', 'lendaria'];
export const BASE = { lanca: 7, xifos: 6, escudo: 4, machado: 7, clava: 7, falx: 7, tridente: 7, rede: 2, dardos: 4, machadinha: 6 };
/** descanso depois do golpe especial, em ticks */
export const DESCANSO = { lanca: 120, xifos: 100, escudo: 140, machado: 140, clava: 160, falx: 120, tridente: 120, rede: 200, dardos: 60, machadinha: 80 };
export const NUM = {
  lanca: { solta: 6, vel: 1.5, grav: 0.02, alcance: 20, mult: 1.2, raio: 0.7, preso: 10 },
  xifos: { de: 2, ate: 7, vel: 0.95, alcance: 2.2, mult: 1.3 },
  escudo: { de: 2, ate: 13, vel: 0.55, alcance: 2.0, mult: 1.3, empurra: 3.4, altura: 0.38 },
  machado: { acerta: 6, raio: 4, mult: 1.2, empurra: 2.2, altura: 0.38 },
  clava: { acerta: 4, raio: 4.5, mult: 1.2, tonto: 40 },
  falx: { acerta: 4, alcance: 3.8, cone: 65, mult: 1.1, sangra: 100 },
  tridente: { acerta: 4, alcance: 8, mult: 0.8, puxa: 14, errou: 40 },
  rede: { solta: 6, vel: 1.05, grav: 0.045, alcance: 12, prende: [60, 80, 100, 120] },
  dardos: { solta: 4, vel: 1.9, grav: 0.035, alcance: 18, leque: 11, raio: 0.55, preso: 6 },
  machadinha: { solta: 4, vel: 1.35, grav: 0.025, alcance: 16, mult: 1.2, mult2: 1, pulo: 8, raio: 0.7 },
};
const NOME = { lanca: 'Lança Espartana', xifos: 'Espada Espartana', escudo: 'Escudo Espartano', machado: 'Machado Bárbaro', clava: 'Clava com Pregos',
  falx: 'Espada Curva', tridente: 'Tridente de Gladiador', rede: 'Rede de Gladiador', dardos: 'Dardos', machadinha: 'Machadinha' };
const FIM = { bronze: 'de Bronze', ferro: 'de Ferro', campea: 'Campeã', lendaria: 'Lendária da Arena' };
const MACHO = new Set(['escudo', 'machado', 'tridente', 'dardos']);
const GOLPE = {
  lanca: 'Arremesso que volta', xifos: 'Investida', escudo: 'Carga do escudo', machado: 'Giro', clava: 'Pancada no chão', falx: 'Corte que sangra',
  tridente: 'Puxão', rede: 'Prende na rede', dardos: 'Três de uma vez', machadinha: 'Ricochete',
};

// ------------------------------------------------------------------ ajudantes
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function ehJogador(e) { return safe(() => e.typeId) === PLAYER; }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function mao(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(EquipmentSlot.Mainhand)); }
const agora = () => system.currentTick;
const rnd = (a, b) => a + Math.random() * (b - a);
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const distH = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const D2R = Math.PI / 180;
const frenteDe = (yaw) => ({ x: -Math.sin(yaw * D2R), y: 0, z: Math.cos(yaw * D2R) });
const direitaDe = (yaw) => ({ x: -Math.cos(yaw * D2R), y: 0, z: -Math.sin(yaw * D2R) });
function yawDe(p) { return safe(() => p.getRotation().y) ?? 0; }
function cabeca(e) { return safe(() => e.getHeadLocation()) ?? add(e.location, { x: 0, y: 1.62, z: 0 }); }
function olhar(p) { return safe(() => p.getViewDirection()) ?? frenteDe(yawDe(p)); }
const peito = (e) => { const l = e.location; return { x: l.x, y: (l.y + cabeca(e).y) / 2 + 0.2, z: l.z }; };
/** de onde sai o que é arremessado: ao lado da cabeça, na mão direita */
function daMao(p) { return add(add(cabeca(p), mul(olhar(p), 0.8)), add(mul(direitaDe(yawDe(p)), 0.35), { x: 0, y: 0.1, z: 0 })); }
const naMao = (p) => add(cabeca(p), { x: 0, y: -0.35, z: 0 });
/** gira uma direção para o lado (graus) */
function girar(d, g) { const a = g * D2R, c = Math.cos(a), s = Math.sin(a); return { x: d.x * c - d.z * s, y: d.y, z: d.x * s + d.z * c }; }
const poeira = (dim, l) => safe(() => dim.spawnParticle('minecraft:falling_dust_gravel_particle', l));
const tremer = (p, forca = 0.15, t = 0.25) => safe(() => p.runCommand(`camerashake add @s ${forca} ${t} positional`));

const RE = /^olimpo:arena_([a-z]+)_(bronze|ferro|campea|lendaria)$/;
/** 'olimpo:arena_lanca_ferro' -> { arma: 'lanca', n: 1, nivel: 'ferro' } */
export function qualArma(id) {
  const m = RE.exec(id ?? '');
  return m && BASE[m[1]] ? { arma: m[1], n: NIVEIS.indexOf(m[2]), nivel: m[2] } : undefined;
}
export function nomeArma(arma, nivel) {
  let fim = FIM[nivel];
  if (MACHO.has(arma)) fim = { campea: 'Campeão', lendaria: 'Lendário da Arena' }[nivel] ?? fim;
  if (arma === 'dardos') fim = { campea: 'Campeões', lendaria: 'Lendários da Arena' }[nivel] ?? fim;
  return `${NOME[arma]} ${fim}`;
}
/** Uma das 10, na sorte pura (pode repetir). */
export function sortearArma() { return ARMAS[Math.floor(Math.random() * ARMAS.length)]; }
/** O item da arma, com o golpe especial escrito embaixo do nome. */
export function criarArma(arma, nivel) {
  const it = new ItemStack(`olimpo:arena_${arma}_${nivel}`, 1);
  const lore = [`§7Golpe especial: §f${GOLPE[arma]}`, `§7Use a arma para soltar. Descanso: ${DESCANSO[arma] / 20} s`];
  if (arma === 'escudo') lore.push('§7Na segunda mão: tira 25% do dano');
  if (arma === 'rede') lore.push(`§7Prende por ${NUM.rede.prende[NIVEIS.indexOf(nivel)] / 20} s (chefões só ficam lentos)`);
  safe(() => it.setLore(lore));
  return it;
}

// ------------------------------------------------------------------ descanso, dano e desgaste
const CAT = (arma) => 'olimpo_arena_' + arma;
/** @type {Map<string, number>} 'jogador:arma' -> tick em que pode usar de novo */
const RECARGA = new Map();
const chave = (p, arma) => (p.pid ?? p.id) + ':' + arma;
export function falta(p, arma) { return (RECARGA.get(chave(p, arma)) ?? 0) - agora(); }
function descansar(p, arma, ticks = DESCANSO[arma]) {
  RECARGA.set(chave(p, arma), agora() + ticks);
  safe(() => p.startItemCooldown(CAT(arma), ticks));
}
/** a arma está fora da mão: a recarga fica acima do descanso (o desenho some) */
function foraDaMao(p, arma) { safe(() => p.startItemCooldown(CAT(arma), DESCANSO[arma] + 40)); }

/** dano do golpe especial: o da arma (com o nível) vezes o do golpe, mais a Afiação */
function dano(p, A, mult = 1) {
  const af = safe(() => /** @type {any} */ (mao(p).getComponent('minecraft:enchantable')).getEnchantment('sharpness')?.level) ?? 0;
  return (BASE[A.arma] + 2 * A.n) * mult + 1.25 * af;
}
/** cada golpe especial gasta 1 da arma (como um golpe normal) */
function gastar(p) {
  safe(() => {
    if (p.getGameMode() === GameMode.Creative) return;
    const eq = /** @type {any} */ (p.getComponent('minecraft:equippable'));
    const it = eq.getEquipment(EquipmentSlot.Mainhand);
    if (!qualArma(it?.typeId)) return;
    const d = it.getComponent('minecraft:durability');
    if (d.damage + 1 >= d.maxDurability) return;   // no último golpe quem quebra a arma é o golpe normal
    d.damage += 1;
    eq.setEquipment(EquipmentSlot.Mainhand, it);
  });
}
/** acerta um monstro com um golpe especial: dano, som e faíscas */
function acertar(p, m, quanto, evento, causa = EntityDamageCause.entityAttack) {
  bater(m, quanto, p, causa);
  const c = peito(m);
  if (evento) som(m.dimension, evento, m.location);
  for (let k = 0; k < 6; k++) particula(m.dimension, 'prata', c, { x: rnd(-0.5, 0.5), y: rnd(-0.1, 0.7), z: rnd(-0.5, 0.5) }, 2.5);
}
/** monstros na frente do jogador (alcance em blocos; o corpo dos chefões é maior) */
function naFrente(p, alcance, cos) {
  const l = p.location, f = frenteDe(yawDe(p));
  return monstros(p.dimension, l, alcance + 3).filter((m) => {
    const d = sub(m.location, l), h = Math.hypot(d.x, d.z);
    if (h > alcance + (chefe(m) ? 1.4 : 0) || d.y > 3 || d.y < -2.5) return false;
    return h < 0.6 || (d.x * f.x + d.z * f.z) / h >= cos;
  });
}

// ================================================================== o que voa e volta: lança, dardos e machadinha
const ENT = { lanca: 'olimpo:arena_lanca_voa', dardos: 'olimpo:arena_dardo_voa', machadinha: 'olimpo:arena_machadinha_voa', rede: 'olimpo:arena_rede_voa' };
/** @type {any[]} */
const VOANDO = [];
/** @type {Map<string, any>} 'jogador:arma' -> { p, arma, faltam, de } (o que ainda está fora da mão) */
const FORA = new Map();
export function noAr(p, arma) { return FORA.get(chave(p, arma)); }
function criar(p, A, tipo, pos, dir) {
  const e = safe(() => p.dimension.spawnEntity(ENT[tipo], pos));
  if (e) { safe(() => e.setProperty('olimpo:nivel', A.n)); mover(e, pos, dir); }
  return e;
}
/** voltou para a mão: quando chega o último, a arma aparece e descansa o que falta */
function chegou(G, ok) {
  if (--G.faltam > 0) return;
  FORA.delete(G.k);
  const p = G.p;
  if (!valid(p)) return;
  descansar(p, G.arma, Math.max(10, DESCANSO[G.arma] - (agora() - G.de)));
  if (!ok || qualArma(mao(p)?.typeId)?.arma !== G.arma) return;
  tocarMovimento(p, 'pegar');
  som(p.dimension, 'lanca_pega', p.location, 0.8, G.arma === 'dardos' ? 1.3 : 1);
}
function lancar(p, A, tipo, dirs) {
  const N = NUM[tipo];
  const G = FORA.get(chave(p, tipo));
  if (!G) return;
  G.faltam = dirs.length;
  for (const dir of dirs) {
    const pos = daMao(p);
    const e = criar(p, A, tipo, pos, dir);
    const o = { G, p, A, tipo, e, dim: p.dimension, pos, vel: mul(dir, N.vel), fase: 'ida', andou: 0, n: 0, ja: new Set(), preso: 0 };
    if (!e) { chegou(G, false); continue; }
    VOANDO.push(o);
  }
  foraDaMao(p, tipo);
}
function comecar(p, A) {
  const G = { k: chave(p, A.arma), p, arma: A.arma, faltam: 1, de: agora() };
  FORA.set(G.k, G);
  RECARGA.set(G.k, agora() + DESCANSO[A.arma]);
  return G;
}
function voltar(o, quando = 0) { o.fase = 'volta'; o.n = -quando; }
/** outro monstro perto para o ricochete (com o caminho livre de blocos) */
function proximoAlvo(o, r) {
  let melhor, md = r;
  for (const m of monstros(o.dim, o.pos, r)) {
    if (o.ja.has(m.id)) continue;
    const c = peito(m), v = sub(c, o.pos), d = len(v);
    if (d >= md) continue;
    let livre = true;
    for (let k = 0.5; k < d && livre; k += 0.5) if (solido(o.dim, add(o.pos, mul(v, k / d)))) livre = false;
    if (livre) { md = d; melhor = c; }
  }
  return melhor;
}
function bateuEm(o, m) {
  const { p, A, tipo } = o, N = NUM[tipo];
  o.ja.add(m.id);
  if (tipo === 'lanca') {   // atravessa: acerta todo mundo que estiver no caminho (num chefão ela para)
    acertar(p, m, dano(p, A, N.mult), 'lanca_acerto', EntityDamageCause.projectile);
    arremessar(m, sub(o.pos, o.vel), 2.4, 0.32);
    if (chefe(m)) voltar(o, 2); else o.vel = mul(o.vel, 0.88);
  } else if (tipo === 'dardos') {
    acertar(p, m, dano(p, A), 'dardo_acerto', EntityDamageCause.projectile);
    arremessar(m, sub(o.pos, o.vel), 1.1, 0.18);
    voltar(o, 4);
  } else {
    const primeiro = o.ja.size === 1;
    acertar(p, m, dano(p, A, primeiro ? N.mult : N.mult2), 'ricochete', EntityDamageCause.projectile);
    arremessar(m, sub(o.pos, o.vel), 1.5, 0.25);
    particula(o.dim, 'minecraft:critical_hit_emitter', o.pos);
    const alvo = primeiro ? proximoAlvo(o, N.pulo) : undefined;
    if (alvo) { o.vel = add(mul(norm(sub(alvo, o.pos)), N.vel), { x: 0, y: 0.06, z: 0 }); o.andou = 0; }   // pula para o próximo
    else voltar(o);
  }
}
function passoVoando() {
  const t = agora();
  for (const G of FORA.values()) if (t % 2 === 0 && t - G.de > (G.solta ?? 0) && valid(G.p)) foraDaMao(G.p, G.arma);
  for (let i = VOANDO.length - 1; i >= 0; i--) {
    const o = VOANDO[i], p = o.p, N = NUM[o.tipo];
    if (!valid(p) || !valid(o.e) || safe(() => p.dimension.id) !== safe(() => o.dim.id)) {
      if (valid(o.e)) safe(() => o.e.remove());
      VOANDO.splice(i, 1); chegou(o.G, false);
      continue;
    }
    o.n++;
    const fx = o.A.n >= 2 ? 'ouro' : 'prata';
    if (o.fase === 'ida') {
      o.vel = mul(o.vel, 0.99); o.vel.y -= N.grav;
      for (let s = 0; s < 6 && o.fase === 'ida'; s++) {
        o.pos = add(o.pos, mul(o.vel, 1 / 6));
        o.andou += len(o.vel) / 6;
        const m = monstroNoCaminho(o.dim, o.pos, N.raio, o.ja);
        if (m) { bateuEm(o, m); continue; }
        if (solido(o.dim, o.pos)) {
          o.pos = sub(o.pos, mul(o.vel, 0.15));
          particula(o.dim, 'minecraft:critical_hit_emitter', o.pos);
          if (o.tipo === 'machadinha') { som(o.dim, 'ricochete', o.pos, 0.6, 1.2); voltar(o); }   // bate e volta girando
          else {
            som(o.dim, o.tipo === 'lanca' ? 'lanca_acerto' : 'dardo_acerto', o.pos, 0.7, 1.15);   // crava e treme
            o.fase = 'presa'; o.preso = N.preso;
            safe(() => o.e.setProperty('olimpo:tremor', 10));
          }
        }
      }
      if (o.fase === 'ida' && o.andou >= N.alcance) voltar(o);
      mover(o.e, o.pos, norm(o.vel));
      if (o.tipo !== 'dardos' || o.n % 2 === 0) particula(o.dim, fx, o.pos);
      if (o.fase === 'volta' && o.tipo === 'lanca') som(o.dim, 'lanca_volta', o.pos, 0.8);
    } else if (o.fase === 'presa') {
      safe(() => o.e.setProperty('olimpo:tremor', Math.max(0, o.preso - 2)));
      if (--o.preso <= 0) { voltar(o); if (o.tipo === 'lanca') som(o.dim, 'lanca_volta', o.pos, 0.8); }
    } else {
      if (o.n <= 0) continue;   // acabou de acertar: fica um instante no lugar
      const alvo = naMao(p), d0 = len(sub(alvo, o.pos));
      if (d0 < 1.1 || o.n > 120) { safe(() => o.e.remove()); VOANDO.splice(i, 1); chegou(o.G, true); continue; }
      // volta fazendo um arco por cima (sobe no meio do caminho e desce certinho na mão), cada vez mais rápida
      const d = sub(add(alvo, { x: 0, y: Math.min(3, Math.max(0, d0 - 2) * 0.22), z: 0 }), o.pos), dist = len(d);
      const vel = Math.min(o.tipo === 'dardos' ? 2.1 : 1.7, 0.4 + o.n * 0.13);
      const u = mul(d, 1 / dist);
      o.pos = add(o.pos, mul(u, Math.min(vel, dist)));
      mover(o.e, o.pos, o.tipo === 'machadinha' ? u : mul(u, -1));   // a lança e os dardos voltam com o cabo na frente
      if (o.n % 2 === 0) particula(o.dim, fx, o.pos);
    }
  }
}

function arremessoLanca(p, A) {
  const G = comecar(p, A); G.solta = NUM.lanca.solta;
  tocarMovimento(p, 'arremesso');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'arremesso', p.location); }, NUM.lanca.solta - 2);
  system.runTimeout(() => { if (valid(p)) lancar(p, A, 'lanca', [olhar(p)]); else FORA.delete(G.k); }, NUM.lanca.solta);
}
function tresDardos(p, A) {
  const N = NUM.dardos;
  const G = comecar(p, A); G.solta = N.solta;
  tocarMovimento(p, 'arremesso_curto');
  system.runTimeout(() => {
    if (!valid(p)) { FORA.delete(G.k); return; }
    som(p.dimension, 'dardo', p.location);
    const d = olhar(p);
    lancar(p, A, 'dardos', [girar(d, -N.leque), d, girar(d, N.leque)]);
  }, N.solta);
}
function ricochete(p, A) {
  const N = NUM.machadinha;
  const G = comecar(p, A); G.solta = N.solta;
  tocarMovimento(p, 'arremesso_curto');
  system.runTimeout(() => {
    if (!valid(p)) { FORA.delete(G.k); return; }
    som(p.dimension, 'machadinha', p.location);
    lancar(p, A, 'machadinha', [olhar(p)]);
  }, N.solta);
}

// ================================================================== Rede: abre no ar, cai por cima e segura
/** @type {any[]} */
const REDES = [];
/** @type {Map<string, number>} monstros presos (não conseguem bater) */
const PRESOS = new Map();
export function presoNaRede(m) { return !!m && (PRESOS.get(m.id) ?? 0) > agora(); }
/** bichos mais largos do que altos precisam de uma rede maior do que a altura deles pede */
const LARGOS = { 'olimpo:aracne': 1.35, 'olimpo:centauro': 1.45, 'olimpo:javali': 1.3, 'olimpo:javali_morto': 1.3, 'olimpo:salamandra': 1.2, 'olimpo:furia': 1.2 };
function tamanhoDaRede(m) {
  const alto = Math.max(0.6, cabeca(m).y - m.location.y + 0.45);
  return Math.min(3.2, Math.max(alto / 1.7, LARGOS[safe(() => m.typeId)] ?? 0.8));
}
function jogarRede(p, A) {
  const N = NUM.rede;
  const G = comecar(p, A); G.solta = N.solta;
  tocarMovimento(p, 'lancar_rede');
  system.runTimeout(() => {
    if (!valid(p)) { FORA.delete(G.k); return; }
    const dir = olhar(p), pos = daMao(p);
    som(p.dimension, 'rede', p.location);
    const e = criar(p, A, 'rede', pos, dir);
    if (!e) { chegou(G, false); return; }
    safe(() => e.setProperty('olimpo:tam', 0.35));
    REDES.push({ G, p, A, e, dim: p.dimension, pos, vel: add(mul(dir, N.vel), { x: 0, y: 0.1, z: 0 }), fase: 'voa', n: 0, andou: 0 });
    foraDaMao(p, 'rede');
  }, N.solta);
}
function virarRede(R, incl) { safe(() => R.e.setProperty('olimpo:incl', Math.round(incl * 10) / 10)); }
function fimDaRede(R, i, ok) {
  if (valid(R.e)) safe(() => R.e.remove());
  if (R.m) PRESOS.delete(R.mid);
  REDES.splice(i, 1);
  chegou(R.G, ok);
}
function prender(R, m) {
  const p = R.p, grande = chefe(m), dura = NUM.rede.prende[R.A.n];
  R.fase = 'segura'; R.m = m; R.mid = m.id; R.n = 0; R.ate = dura; R.grande = grande;
  R.tam = tamanhoDaRede(m);
  bater(m, dano(p, R.A, 1), p, EntityDamageCause.projectile);
  som(m.dimension, 'rede_prende', m.location);
  safe(() => R.e.setProperty('olimpo:tam', R.tam));
  if (grande) { eff(m, 'slowness', dura, 1); actionbar(p, '§7Chefão é forte demais para a rede: §fsó ficou lento.'); }
  else { eff(m, 'slowness', dura, 10); PRESOS.set(m.id, agora() + dura); }
}
function passoRedes() {
  const N = NUM.rede;
  for (let i = REDES.length - 1; i >= 0; i--) {
    const R = REDES[i];
    if (!valid(R.e) || !valid(R.p) || safe(() => R.p.dimension.id) !== safe(() => R.dim.id)) { fimDaRede(R, i, false); continue; }
    R.n++;
    if (R.fase === 'voa') {
      R.vel = mul(R.vel, 0.985); R.vel.y -= N.grav;
      const tam = Math.min(1.1, 0.35 + R.n * 0.13);   // vai abrindo enquanto voa
      safe(() => R.e.setProperty('olimpo:tam', Math.round(tam * 100) / 100));
      for (let s = 0; s < 5 && R.fase === 'voa'; s++) {
        R.pos = add(R.pos, mul(R.vel, 1 / 5));
        R.andou += len(R.vel) / 5;
        const m = monstroNoCaminho(R.dim, R.pos, 1.0);
        if (m) { prender(R, m); break; }
        if (solido(R.dim, R.pos)) { R.pos = sub(R.pos, mul(R.vel, 0.2)); R.fase = 'chao'; R.n = 0; som(R.dim, 'rede_solta', R.pos, 0.6); }
      }
      if (R.fase !== 'voa') continue;
      const d = norm(R.vel);
      safe(() => R.e.teleport(add(R.pos, { x: 0, y: -0.85 * tam, z: 0 }), { facingLocation: add(R.pos, { x: d.x, y: -0.85 * tam, z: d.z }), keepVelocity: false }));
      virarRede(R, -90 - (Math.asin(Math.max(-1, Math.min(1, d.y))) * 180) / Math.PI);   // a boca aberta para a frente
      if (R.andou > N.alcance * 2) { R.fase = 'chao'; R.n = 0; }
    } else if (R.fase === 'chao') {   // errou: cai, murcha no chão e volta para a mão
      const k = R.n / 14;
      virarRede(R, 0);
      safe(() => R.e.teleport(add(R.pos, { x: 0, y: -0.2 - k * 1.3, z: 0 })));
      if (R.n >= 14) fimDaRede(R, i, true);
    } else {   // por cima do monstro, que se debate
      const m = R.m;
      if (!valid(m) || R.n >= R.ate || (safe(() => /** @type {any} */ (m.getComponent('minecraft:health')).currentValue) ?? 1) <= 0) {
        som(R.dim, 'rede_solta', R.pos);
        for (let k = 0; k < 8; k++) particula(R.dim, 'prata', add(R.pos, { x: rnd(-0.6, 0.6), y: rnd(0.2, 1.8) * R.tam, z: rnd(-0.6, 0.6) }), { x: rnd(-0.5, 0.5), y: 0.3, z: rnd(-0.5, 0.5) }, 1.2);
        fimDaRede(R, i, true);
        continue;
      }
      R.pos = { ...m.location };
      virarRede(R, R.n < 4 ? -90 + 22 * R.n : 0);   // vira e desce por cima dele
      const cai = R.n < 4 ? (4 - R.n) * 0.25 : 0;
      safe(() => R.e.teleport(add(R.pos, { x: 0, y: cai, z: 0 })));
      safe(() => R.e.setProperty('olimpo:tremor', R.n % 24 < 10 ? 3.5 : 0.6));
      if (!R.grande) {
        if (safe(() => m.isOnGround) === false) safe(() => m.applyImpulse({ x: 0, y: -0.12, z: 0 }));   // quem voa é puxado para o chão pelo peso
        if (R.n % 24 === 1 && R.n > 6) som(R.dim, 'puxa', R.pos, 0.5, 1.2);
      }
    }
  }
  for (const [id, ate] of PRESOS) if (ate <= agora()) PRESOS.delete(id);
}
// preso na rede não consegue bater
world.beforeEvents.entityHurt.subscribe((ev) => {
  const quem = ev.damageSource.damagingEntity;
  if (quem && PRESOS.size && presoNaRede(quem)) ev.cancel = true;
});

// ================================================================== de perto: investida, carga, giro, pancada, corte e puxão
/** @type {any[]} investidas e cargas em andamento */
const CORRIDAS = [];
function correr(p, A) {
  const espada = A.arma === 'xifos';
  tocarMovimento(p, espada ? 'bote' : 'carga');
  som(p.dimension, espada ? 'bote' : 'carga', p.location);
  if (!espada) eff(p, 'resistance', 16, 1);   // atrás do escudo
  CORRIDAS.push({ p, A, n: 0, ja: new Set(), d: frenteDe(yawDe(p)) });
}
function passoCorridas() {
  for (let i = CORRIDAS.length - 1; i >= 0; i--) {
    const c = CORRIDAS[i], p = c.p, espada = c.A.arma === 'xifos', N = NUM[c.A.arma];
    c.n++;
    if (!valid(p) || c.n > N.ate || c.parou) { CORRIDAS.splice(i, 1); continue; }
    if (c.n < N.de) continue;
    // o corpo inteiro vai junto: a cada tick ele ganha velocidade para a frente (parede e degrau param do jeito do jogo)
    const chao = safe(() => p.isOnGround);
    const vy = safe(() => p.getVelocity().y) ?? 0;
    const forca = N.vel * (c.n >= N.ate - 1 ? 0.6 : 1);
    safe(() => p.applyKnockback({ x: c.d.x * forca, z: c.d.z * forca }, chao ? 0.02 : Math.min(0, vy)));
    const l = p.location;
    if (chao) for (let k = 0; k < 2; k++) poeira(p.dimension, add(l, { x: rnd(-0.4, 0.4) - c.d.x * 0.5, y: 0.15, z: rnd(-0.4, 0.4) - c.d.z * 0.5 }));
    particula(p.dimension, c.A.n >= 2 ? 'ouro' : 'prata', add(l, { x: c.d.x * 0.4 + rnd(-0.3, 0.3), y: rnd(0.7, 1.4), z: c.d.z * 0.4 + rnd(-0.3, 0.3) }));
    for (const m of naFrente(p, N.alcance, espada ? 0.2 : 0)) {
      if (c.ja.has(m.id)) continue;
      c.ja.add(m.id);
      if (espada) {
        acertar(p, m, dano(p, c.A, N.mult), 'corte');
        arremessar(m, l, 1.2, 0.22);
        for (let k = 0; k < 5; k++) particula(p.dimension, 'rastro', add(peito(m), { x: rnd(-0.4, 0.4), y: rnd(-0.4, 0.4), z: rnd(-0.4, 0.4) }));
      } else {
        acertar(p, m, dano(p, c.A, N.mult), 'escudada');
        arremessar(m, sub(l, c.d), N.empurra, N.altura);
        tremer(p, 0.18, 0.2);
      }
      if (chefe(m)) {   // trombou num gigante: ele nem sai do lugar, quem volta é você
        c.parou = true;
        safe(() => p.applyKnockback({ x: -c.d.x * 0.45, z: -c.d.z * 0.45 }, 0.2));
        break;
      }
    }
  }
}
function giroMachado(p, A) {
  const N = NUM.machado;
  tocarMovimento(p, 'giro_machado');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'giro', p.location, 1.1, 0.85); }, 1);
  for (let k = 3; k <= 12; k++) system.runTimeout(() => {   // o risco da lâmina no ar
    if (!valid(p)) return;
    const pos = p.location, yaw = yawDe(p);
    for (let s = 0; s < 2; s++) for (const r of [1.9, 2.5]) particula(p.dimension, A.n >= 2 ? 'ouro' : 'prata', pontaGiro(pos, yaw, (k - 1 + s / 2) / 20, r));
  }, k);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const l = p.location;
    let tem = false;
    for (const m of monstros(p.dimension, l, N.raio + 2)) {
      if (distH(m.location, l) > N.raio + (chefe(m) ? 1 : 0) || Math.abs(m.location.y - l.y) > 3) continue;
      acertar(p, m, dano(p, A, N.mult), tem ? undefined : 'corte');
      arremessar(m, l, N.empurra, N.altura);
      tem = true;
    }
    if (tem) tremer(p, 0.15, 0.25);
  }, N.acerta);
}
function pancadaClava(p, A) {
  const N = NUM.clava;
  tocarMovimento(p, 'esmaga');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'mob.olimpo.combate.mergulho', p.location, 0.5, 0.9); }, 1);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dim = p.dimension, f = frenteDe(yawDe(p)), c = add(p.location, mul(f, 1.4)), ja = new Set();
    som(dim, 'clava', c, 1.2);
    for (const q of safe(() => dim.getPlayers({ location: c, maxDistance: 10 })) ?? []) tremer(q, q.id === p.id ? 0.45 : 0.25, 0.4);
    particula(dim, 'minecraft:critical_hit_emitter', add(c, { x: 0, y: 0.2, z: 0 }));
    // a onda anda pelo chão: quem está mais longe leva um instante depois
    for (let k = 1; k <= 5; k++) system.runTimeout(() => {
      const r = (N.raio * k) / 5, n = 6 + k * 4;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; poeira(dim, { x: c.x + Math.cos(a) * r, y: c.y + 0.25, z: c.z + Math.sin(a) * r }); }
      if (!valid(p)) return;
      for (const m of monstros(dim, c, r + 2)) {
        const grande = chefe(m);
        if (ja.has(m.id) || distH(m.location, c) > r + (grande ? 1.2 : 0.3) || Math.abs(m.location.y - c.y) > 2) continue;
        ja.add(m.id);
        acertar(p, m, dano(p, A, N.mult * (r < 2 ? 1.15 : 0.9)));
        arremessar(m, c, 0.9, 0.42);
        atordoar(m, grande ? N.tonto / 2 : N.tonto, grande ? 1 : 3);
      }
    }, k);
  }, N.acerta);
}
function corteFalx(p, A) {
  const N = NUM.falx;
  tocarMovimento(p, 'corte_largo');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'bote', p.location, 0.8, 1.15); }, 1);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dim = p.dimension, l = p.location, yaw = yawDe(p);
    for (let k = 0; k <= 12; k++) {   // o arco do fio: de cima, à direita, para baixo, à esquerda
      const d = frenteDe(yaw + 55 - (110 * k) / 12);
      for (const r of [1.8, 2.5]) particula(dim, 'rastro', { x: l.x + d.x * r, y: l.y + 1.75 - (0.95 * k) / 12, z: l.z + d.z * r });
    }
    let tem = false;
    for (const m of naFrente(p, N.alcance, Math.cos(N.cone * D2R))) {
      acertar(p, m, dano(p, A, N.mult), tem ? undefined : 'sangue');
      arremessar(m, l, 0.8, 0.15);
      sangrar(m, p, N.sangra);
      for (let k = 0; k < 8; k++) particula(dim, 'gota', peito(m), { x: rnd(-0.6, 0.6), y: rnd(0.2, 1), z: rnd(-0.6, 0.6) }, 2.4);
      tem = true;
    }
  }, N.acerta);
}
/** @type {any[]} */
const PUXANDO = [];
function puxao(p, A) {
  const N = NUM.tridente;
  tocarMovimento(p, 'puxao');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'arremesso', p.location, 0.7, 1.1); }, 1);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dim = p.dimension, d = olhar(p), de = add(cabeca(p), { x: 0, y: -0.3, z: 0 });
    let m, r = 0.6;
    for (; r <= N.alcance && !m; r += 0.4) {
      const pos = add(de, mul(d, r));
      m = monstroNoCaminho(dim, pos, 0.9);
      if (!m && solido(dim, pos)) break;
    }
    const ate = Math.min(r, N.alcance);
    for (let k = 1; k < ate * 2; k++) particula(dim, A.n >= 2 ? 'ouro' : 'prata', add(de, mul(d, k / 2)));   // o risco das três pontas
    if (!m) { descansar(p, 'tridente', N.errou); actionbar(p, '§7Não fisgou ninguém.'); return; }
    acertar(p, m, dano(p, A, N.mult), 'puxao');
    PUXANDO.push({ p, m, n: 0, grande: chefe(m), fx: A.n >= 2 ? 'ouro' : 'prata' });
  }, N.acerta);
}
function passoPuxao() {
  for (let i = PUXANDO.length - 1; i >= 0; i--) {
    const u = PUXANDO[i], { p, m } = u;
    u.n++;
    if (!valid(p) || !valid(m) || u.n > NUM.tridente.puxa || safe(() => m.dimension.id) !== safe(() => p.dimension.id)) { PUXANDO.splice(i, 1); continue; }
    if (u.n < 2) continue;   // o corpo joga o peso para trás e só então ele vem
    const f = frenteDe(yawDe(p)), alvo = add(p.location, mul(f, 1.7)), v = sub(alvo, m.location), d = Math.hypot(v.x, v.z);
    const a = add(cabeca(p), { x: 0, y: -0.45, z: 0 }), b = peito(m), linha = sub(b, a), L = len(linha);
    for (let k = 1; k < L * 1.5; k++) particula(p.dimension, u.fx, add(a, mul(linha, k / (L * 1.5))));
    if (u.grande) {   // o gigante mal se mexe: um tranco só
      safe(() => m.applyImpulse({ x: (v.x / (d || 1)) * 0.12, y: 0, z: (v.z / (d || 1)) * 0.12 }));
      if (u.n > 5) PUXANDO.splice(i, 1);
      continue;
    }
    if (d < 0.7) { eff(m, 'slowness', 25, 3); PUXANDO.splice(i, 1); continue; }   // chegou: tropeça na sua frente
    const forca = Math.min(0.95, 0.2 + d * 0.16);
    safe(() => m.clearVelocity());
    safe(() => m.applyImpulse({ x: (v.x / d) * forca, y: u.n === 2 ? 0.28 : Math.max(-0.05, Math.min(0.2, v.y * 0.15)), z: (v.z / d) * forca }));
    if (u.n % 2 === 0) poeira(p.dimension, add(m.location, { x: 0, y: 0.15, z: 0 }));
  }
}

// ================================================================== usar
const FAZ = { lanca: arremessoLanca, xifos: correr, escudo: correr, machado: giroMachado, clava: pancadaClava, falx: corteFalx, tridente: puxao,
  rede: jogarRede, dardos: tresDardos, machadinha: ricochete };
const FORA_MSG = { lanca: 'A lança ainda está voando!', rede: 'A rede ainda está lá!', dardos: 'Os dardos ainda não voltaram!', machadinha: 'A machadinha ainda está voando!' };
export function aoUsar(p, item) {
  const A = qualArma(safe(() => item.typeId));
  if (!A || !valid(p) || !ehJogador(p)) return false;
  if (FORA.has(chave(p, A.arma))) { actionbar(p, `§7${FORA_MSG[A.arma]}`); return false; }
  const f = falta(p, A.arma);
  if (f > 0) { actionbar(p, `§7Ainda descansando... §f${Math.ceil(f / 20)}s`); return false; }
  gastar(p);
  if (!FORA_MSG[A.arma]) descansar(p, A.arma);   // as que saem da mão descansam quando voltam
  FAZ[A.arma](p, A);
  return true;
}

system.runInterval(() => {
  safe(passoCorridas);
  safe(passoVoando);
  safe(passoRedes);
  safe(passoPuxao);
}, 1);

// explica a arma na primeira vez que segura
const DICAS = {
  lanca: 'use para §earremessar§f: ela acerta quem estiver no caminho (até 20 blocos) e volta para a sua mão.',
  xifos: 'use para a §einvestida§f: você avança 5 blocos cortando quem estiver na frente.',
  escudo: 'use para a §ecarga§f: você corre empurrando todo mundo. Na §esegunda mão§f ele tira 25% do dano. Agache com ele para defender.',
  machado: 'use para o §egiro§f: acerta todos os monstros em volta.',
  clava: 'use para a §epancada no chão§f: a terra treme e os monstros perto ficam tontos por 2 s.',
  falx: 'use para o §ecorte que sangra§f: o monstro perde vida por 5 s.',
  tridente: 'use para o §epuxão§f: fisga um monstro a até 8 blocos e traz para perto.',
  rede: 'use para §ejogar a rede§f: o monstro fica preso (chefões só ficam lentos).',
  dardos: 'use para jogar §etrês dardos§f de uma vez, em leque. Eles não acabam: voltam para a sua mão.',
  machadinha: 'use para §earremessar§f: ela acerta um monstro, pula para outro perto e volta.',
};
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    const A = qualArma(mao(p)?.typeId);
    if (!A) continue;
    const k = 'olimpo:dica_arena_' + A.arma;
    if (safe(() => p.getDynamicProperty(k))) continue;
    safe(() => p.setDynamicProperty(k, true));
    safe(() => p.sendMessage(`§6${nomeArma(A.arma, A.nivel)}: §f${DICAS[A.arma]} §7Descanso: ${DESCANSO[A.arma] / 20} s.`));
  }
}, 20);

system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:arma_arena', {
    onUse(e) {
      const p = e.source, item = e.itemStack;
      system.run(() => safe(() => aoUsar(p, item)));
    },
  });
});

world.afterEvents.playerLeave.subscribe((ev) => {
  for (const k of [...RECARGA.keys()]) if (k.startsWith(ev.playerId + ':')) RECARGA.delete(k);
  for (const k of [...FORA.keys()]) if (k.startsWith(ev.playerId + ':')) FORA.delete(k);
});
