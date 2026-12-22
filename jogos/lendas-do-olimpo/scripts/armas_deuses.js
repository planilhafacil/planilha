// Lendas do Olimpo — as armas dos 5 deuses do sorteio (ganhas no Altar do Olimpo: armadura completa do seu deus,
// a sua relíquia na mão e 5 Adamantes na mochila). O golpe (com o efeito dele) funciona para todo mundo; o poder
// (usar) é só dos filhos do deus. As contas são as mesmas da prévia aprovada.
// - Espada de Ares: cada golpe faz SANGRAR (1 de dano por segundo, 4 s). Usar: Golpe Giratório (o corpo dá a volta
//   inteira e acerta todos em volta, 4 blocos: 9 de dano, 12 na hora de força; joga longe e faz sangrar). Recarga 8 s.
// - Lança de Atena: estocada longa (acerta também quem está logo atrás do monstro, até 2,5 blocos). Usar: arremessa;
//   ela voa em arco (tem peso), acerta forte (14; 18 na hora de força), crava nos blocos e VOLTA para a mão.
//   Recarga 1,5 s depois que volta.
// - Caduceu de Hermes: golpe duplo (meio segundo depois de cada golpe vem outro sozinho, com metade do dano).
//   Usar: onda do sono (o primeiro monstro que ela pega DORME 4 s; chefões 1,5 s; dormindo não machuca). Recarga 12 s.
// - Arco de Prata de Ártemis: não gasta flecha (usar: ele puxa e solta sozinho); a flecha de prata ATRAVESSA até 3
//   monstros; de noite (com a armadura de Ártemis, sempre) bate 50% mais. Recarga 1 s.
// - Lira de Apolo: usar: a música sai em leque na frente (8 blocos): machuca (9 de dia, 6 de noite), empurra e deixa
//   TONTO por 3 s (lento e erra metade dos golpes); quem está perto ganha Regeneração. Recarga 6 s.
// Física: tudo com peso (a lança e a flecha caem; o empurrão usa o mesmo arremessar dos poderes; chefões quase não saem
// do lugar). Os movimentos do jogador ficam em movimentos.js e os sons em gen/sons.py (mob.olimpo.armas.*).
import { world, system, EquipmentSlot, EntityDamageCause, MolangVariableMap } from '@minecraft/server';
import { alvos, ehAnimal } from './alvos.js';
import { arremessar } from './poderes_deuses.js';
import { forcaDoLugar, ARMA_DO_DEUS, NOME_ARMA, NOME_DEUS } from './armaduras_deuses.js';
import { tocarMovimento } from './movimentos.js';

const PLAYER = 'minecraft:player';
const KEY_GRACA = 'olimpo:graca';
export const LANCA_VOADORA = 'olimpo:lanca_voadora';
export const FLECHA_PRATA = 'olimpo:flecha_prata';
/** item -> deus */
export const DEUS_DA_ARMA = Object.fromEntries(Object.entries(ARMA_DO_DEUS).map(([g, id]) => [id, g]));
/** a recarga de cada arma (o desenho na mão lê esta recarga: a corda do arco estica, a lança some da mão) */
export const CATEGORIA = { ares: 'olimpo_espada_ares', atena: 'olimpo_lanca_atena', hermes: 'olimpo_caduceu_hermes', artemis: 'olimpo_arco_prata', apolo: 'olimpo_lira_apolo' };

// os números (em ticks e blocos) — os mesmos da prévia
export const ARMAS = {
  ares: { sangra: 80, giroDano: 9, giroForte: 12, giroRaio: 4, giroForca: 2.6, giroAltura: 0.45, recarga: 160, acertaEm: 6 },
  atena: { atras: 2.5, largura: 0.9, atrasDano: 6, vel: 1.5, grav: 0.03, lancaDano: 14, lancaForte: 18, maxIda: 30, recarga: 30, soltaEm: 6, preso: 12, voltaMax: 200 },
  hermes: { dano: 7, segundo: 0.5, segundoEm: 11, ondaVel: 1.0, ondaVida: 14, sono: 80, sonoChefe: 30, recarga: 240, soltaEm: 6 },
  artemis: { vel: 3.0, grav: 0.05, dano: 8, noite: 1.5, atravessa: 3, recarga: 20, soltaEm: 9, cravada: 70 },
  apolo: { raio: 8, cone: 45, dano: 6, danoDia: 9, tonto: 60, recarga: 120, soltaEm: 6, regen: 100 },
};

// ------------------------------------------------------------------ ajudantes
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function ehJogador(e) { return safe(() => e.typeId) === PLAYER; }
function graca(p) { const g = safe(() => p.getDynamicProperty(KEY_GRACA)); return typeof g === 'string' ? g : undefined; }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
const agora = () => system.currentTick;
const rnd = (a, b) => a + Math.random() * (b - a);
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => { const l = Math.hypot(a.x, a.z) || 1; return { x: a.x / l, y: 0, z: a.z / l }; };
const distH = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const D2R = Math.PI / 180;
/** para onde o jogador olha no chão (frente) e o lado direito dele, pelo giro do corpo (yaw do Minecraft) */
const frenteDe = (yaw) => ({ x: -Math.sin(yaw * D2R), y: 0, z: Math.cos(yaw * D2R) });
const direitaDe = (yaw) => ({ x: -Math.cos(yaw * D2R), y: 0, z: -Math.sin(yaw * D2R) });
function yawDe(p) { return safe(() => p.getRotation().y) ?? 0; }
function cabeca(p) { return safe(() => p.getHeadLocation()) ?? add(p.location, { x: 0, y: 1.62, z: 0 }); }
function olhar(p) { return safe(() => p.getViewDirection()) ?? frenteDe(yawDe(p)); }

/** só monstros: para o que acontece sozinho no golpe comum (os golpes especiais usam 'alvos': monstros e animais) */
export function monstros(dim, loc, r) { return safe(() => dim.getEntities({ location: loc, maxDistance: r, families: ['monster'], excludeFamilies: ['olimpo_efeito'] })) ?? []; }
function jogadoresPerto(dim, loc, r) { return safe(() => dim.getPlayers({ location: loc, maxDistance: r })) ?? []; }
/** blocos que a lança e a flecha atravessam (ar, plantas, tochas...) */
const PASSA = /(air|torch|lantern|vine|carpet|grass$|short_grass|tall_grass|fern|flower|fire|snow_layer|nuvem|lightning_rod|end_rod|sapling|button|rail|sign|banner|water|lava)/;
export function solido(dim, loc) {
  const b = safe(() => dim.getBlock(loc));
  if (!b) return true;   // fora do mundo carregado: para
  return !PASSA.test(safe(() => b.typeId) ?? 'air');
}
/** um monstro ou animal no caminho (pelo corpo todo; os chefões são grandes, a galinha é baixinha) */
export function monstroNoCaminho(dim, pos, raio, fora) {
  return alvos(dim, pos, 6).find((m) => {
    if (fora && fora.has(m.id)) return false;
    const grande = chefe(m);
    const l = m.location;
    return distH(l, pos) < (grande ? 1.8 : raio) && pos.y >= l.y - 0.2 && pos.y <= l.y + (grande ? 5 : ehAnimal(m) ? Math.min(2.6, cabeca(m).y - l.y + 0.7) : 2.0);
  });
}
/** dano do poder: conta como do jogador (vitórias, xp e o que cai do monstro), mas sem o empurrão do golpe normal */
export function bater(alvo, dano, p, causa = EntityDamageCause.magic) {
  /** @type {any} */
  const op = { cause: causa };
  if (p && valid(p)) op.damagingEntity = p;
  return !!safe(() => alvo.applyDamage(dano, op));
}
export function particula(dim, nome, loc, dir, vel = 0) {
  const id = nome.includes(':') ? nome : 'olimpo:' + nome;
  if (!dir) { safe(() => dim.spawnParticle(id, loc)); return; }
  const mv = new MolangVariableMap();
  mv.setVector3('variable.dir', dir);
  mv.setFloat('variable.vel', vel);
  safe(() => dim.spawnParticle(id, loc, mv));
}
export function som(dim, ev, loc, volume = 1, pitch = 1) {
  safe(() => dim.playSound(ev.includes('.') ? ev : 'mob.olimpo.armas.' + ev, loc, { volume, pitch: pitch * rnd(0.95, 1.05) }));
}
function animar(e, nome) { safe(() => e.playAnimation('animation.olimpo.efeito.' + nome, { blendOutTime: 0.3 })); }
/** inclinação da arma voando (o modelo aponta para onde ela vai) e o tremido quando crava */
function inclinar(e, dir) {
  const g = Math.max(-89, Math.min(89, (-Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI));
  safe(() => e.setProperty('olimpo:incl', Math.round(g * 10) / 10));
}
export function mover(e, pos, dir) {
  if (!valid(e)) return;
  safe(() => e.teleport(pos, { facingLocation: add(pos, { x: dir.x, y: 0, z: dir.z }), keepVelocity: false }));
  inclinar(e, dir);
}

// ------------------------------------------------------------------ recarga
const RECARGA = new Map();
function falta(p, g) { return (RECARGA.get(p.id + ':' + g) ?? 0) - agora(); }
function marcarRecarga(p, g, ticks) {
  RECARGA.set(p.id + ':' + g, agora() + ticks);
  safe(() => p.startItemCooldown(CATEGORIA[g], ticks));
}
/** true se pode usar o poder agora; senão mostra quanto falta (e por que não) */
function podeUsar(p, g) {
  if (graca(p) !== g) {
    actionbar(p, `§7Só os filhos de ${NOME_DEUS[g]} usam o poder da ${NOME_ARMA[g]}. §fO golpe funciona para todos.`);
    return false;
  }
  const f = falta(p, g);
  if (f > 0) { actionbar(p, `§7Ainda descansando... §f${Math.ceil(f / 20)}s`); return false; }
  return true;
}

// ================================================================== efeitos nos monstros: sangrar, dormir, tonto
/** @type {Map<string, {m: any, dono: any, de: number, ate: number}>} */
const SANGRA = new Map();
/** @type {Map<string, {m: any, de: number, ate: number}>} */
const SONO = new Map();
/** @type {Map<string, {m: any, ate: number}>} */
const TONTO = new Map();
export function sangrar(m, dono, dura = ARMAS.ares.sangra) {
  if (!valid(m) || ehJogador(m)) return;
  const t = agora();
  SANGRA.set(m.id, { m, dono, de: t, ate: t + dura });
}
export function dormir(m) {
  if (!valid(m)) return;
  const grande = chefe(m);
  const t = agora();
  const dur = grande ? ARMAS.hermes.sonoChefe : ARMAS.hermes.sono;
  SONO.set(m.id, { m, de: t, ate: t + dur });
  eff(m, 'slowness', dur, 10);
  eff(m, 'weakness', dur, 10);
  animar(m, grande ? 'sono_curto' : 'sono');
  som(m.dimension, 'dormiu', m.location);
}
export function atordoar(m, dura = ARMAS.apolo.tonto, forca = 1) {
  if (!valid(m)) return;
  TONTO.set(m.id, { m, ate: agora() + dura });
  eff(m, 'slowness', dura, forca);
  animar(m, 'tonto');
  som(m.dimension, 'mob.olimpo.combate.tonto', m.location, 0.45);
}
export function dormindo(m) { const s = m && SONO.get(m.id); return !!s && s.ate > agora(); }
export function tonto(m) { const s = m && TONTO.get(m.id); return !!s && s.ate > agora(); }
function passoEfeitos() {
  const t = agora();
  for (const [id, s] of SANGRA) {
    const m = s.m;
    if (!valid(m) || t >= s.ate) { SANGRA.delete(id); continue; }
    if ((t - s.de) % 20 === 19) bater(m, 1, valid(s.dono) ? s.dono : undefined);
    if (t % 3 === 0) particula(m.dimension, 'gota', add(m.location, { x: rnd(-0.2, 0.2), y: rnd(0.9, 1.5), z: rnd(-0.2, 0.2) }), { x: rnd(-0.5, 0.5), y: 0.2, z: rnd(-0.5, 0.5) }, 0.6);
  }
  for (const [id, s] of SONO) {
    const m = s.m;
    if (!valid(m) || t >= s.ate) { SONO.delete(id); continue; }
    if ((t - s.de) % 12 === 0) particula(m.dimension, 'zzz', add(cabeca(m), { x: 0.25, y: 0.45, z: 0 }), { x: 0.4, y: 1, z: 0 }, 0.5);
  }
  for (const [id, s] of TONTO) {
    const m = s.m;
    if (!valid(m) || t >= s.ate) { TONTO.delete(id); continue; }
    if (t % 2) continue;
    const h = cabeca(m);
    for (let k = 0; k < 3; k++) {
      const a = t * 0.5 + (k * Math.PI * 2) / 3;
      particula(m.dimension, 'estrela', { x: h.x + Math.cos(a) * 0.45, y: h.y + 0.5, z: h.z + Math.sin(a) * 0.45 });
    }
  }
}
// dormindo não machuca; tonto erra metade dos golpes (vale para flecha e bola de fogo: o dono delas está tonto)
world.beforeEvents.entityHurt.subscribe((ev) => {
  const quem = ev.damageSource.damagingEntity;
  if (!quem || (SONO.size === 0 && TONTO.size === 0)) return;
  if (dormindo(quem) || (tonto(quem) && Math.random() < 0.5)) ev.cancel = true;
});

// ================================================================== Ares
function giroAng(t) {   // o mesmo ângulo da animação 'giro' (raiz em Y)
  const K = [[0, 0], [0.14, 45], [0.3, -120], [0.46, -310], [0.56, -360]];
  if (t >= 0.56) return -360;
  for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return K[i][1] + (K[i + 1][1] - K[i][1]) * ((t - K[i][0]) / (K[i + 1][0] - K[i][0]));
  return 0;
}
/** a ponta da espada no giro: braço e espada esticados para a direita (78°), na altura do peito */
export function pontaGiro(pos, yaw, t, r = 1.9) {
  const d = (-giroAng(t) - 78) * D2R;
  const f = frenteDe(yaw), dir = direitaDe(yaw);
  return { x: pos.x + (f.x * Math.cos(d) - dir.x * Math.sin(d)) * r, y: pos.y + 1.2, z: pos.z + (f.z * Math.cos(d) - dir.z * Math.sin(d)) * r };
}
export function giroAres(p) {
  const A = ARMAS.ares;
  if (!podeUsar(p, 'ares')) return false;
  marcarRecarga(p, 'ares', A.recarga);
  tocarMovimento(p, 'giro');
  const forte = forcaDoLugar(p);
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'giro', p.location); }, 1);
  for (let k = 3; k <= 12; k++) system.runTimeout(() => {
    if (!valid(p)) return;
    const pos = p.location, yaw = yawDe(p);
    for (let s = 0; s < 2; s++) {
      const t = (k - 1 + s / 2) / 20;
      particula(p.dimension, 'rastro', pontaGiro(pos, yaw, t, 1.9));
      particula(p.dimension, 'rastro', pontaGiro(pos, yaw, t, 1.35));
    }
  }, k);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dim = p.dimension, l = p.location;
    let primeiro = true;
    for (const m of alvos(dim, l, A.giroRaio + 2)) {
      if (distH(m.location, l) > A.giroRaio || Math.abs(m.location.y - l.y) > 3) continue;
      if (primeiro) { som(dim, 'sangue', m.location); primeiro = false; }
      bater(m, forte ? A.giroForte : A.giroDano, p);
      arremessar(m, l, A.giroForca, A.giroAltura);
      sangrar(m, p);
      for (let i = 0; i < 6; i++) particula(dim, 'rastro', add(m.location, { x: rnd(-0.3, 0.3), y: rnd(0.8, 1.6), z: rnd(-0.3, 0.3) }), { x: rnd(-0.5, 0.5), y: 0.5, z: rnd(-0.5, 0.5) }, 2);
    }
    safe(() => p.runCommand('camerashake add @s 0.15 0.25 positional'));
  }, A.acertaEm);
  return true;
}

// ================================================================== Atena
/** estocada longa: quem está logo atrás do monstro (na linha da lança) também leva */
function estocadaLonga(p, alvo) {
  const A = ARMAS.atena;
  const d = flat(sub(alvo.location, p.location));
  const dim = p.dimension;
  for (const m of monstros(dim, alvo.location, A.atras + 1)) {
    if (m.id === alvo.id) continue;
    const r = sub(m.location, alvo.location);
    const ao = r.x * d.x + r.z * d.z, lado = Math.abs(r.x * d.z - r.z * d.x);
    if (ao <= 0 || ao > A.atras || lado > A.largura) continue;
    bater(m, A.atrasDano, p);
    arremessar(m, alvo.location, 1.6, 0.3);
    som(dim, 'mob.olimpo.combate.pancada', m.location, 0.7);
    for (let k = 1; k <= 6; k++) particula(dim, 'ouro', add(alvo.location, { x: d.x * (ao * k) / 6, y: 1.1, z: d.z * (ao * k) / 6 }), d, 1);
  }
}
/** @type {Map<string, any>} lanças no ar (uma por jogador) */
const LANCAS = new Map();
export function lancaNoAr(p) { return LANCAS.get(p.id); }
export function arremessoAtena(p) {
  const A = ARMAS.atena;
  if (LANCAS.has(p.id)) { actionbar(p, '§7A lança ainda está voando!'); return false; }
  if (!podeUsar(p, 'atena')) return false;
  RECARGA.set(p.id + ':atena', agora() + A.soltaEm + 2);   // não arremessa duas vezes no mesmo movimento
  LANCAS.set(p.id, { p, pid: p.id, fase: 'mao' });
  tocarMovimento(p, 'arremesso');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'arremesso', p.location); }, A.soltaEm - 2);
  system.runTimeout(() => {
    if (!valid(p)) { LANCAS.delete(p.id); return; }
    const dir = olhar(p), yaw = yawDe(p);
    const pos = add(add(cabeca(p), mul(dir, 0.8)), add(mul(direitaDe(yaw), 0.35), { x: 0, y: 0.15, z: 0 }));
    const e = safe(() => p.dimension.spawnEntity(LANCA_VOADORA, pos));
    LANCAS.set(p.id, { p, pid: p.id, e, dim: p.dimension, pos, vel: mul(dir, A.vel), fase: 'ida', n: 0, preso: 0, forte: forcaDoLugar(p) });
    mover(e, pos, dir);
    safe(() => p.startItemCooldown(CATEGORIA.atena, 50));   // some da mão enquanto voa
  }, A.soltaEm);
  return true;
}
function pegarLanca(L, ok) {
  const p = L.p;
  if (valid(L.e)) safe(() => L.e.remove());
  LANCAS.delete(L.pid);
  if (!valid(p)) return;
  marcarRecarga(p, 'atena', ARMAS.atena.recarga);   // volta para a mão (aparece) e descansa 1,5 s
  if (!ok) return;
  tocarMovimento(p, 'pegar');
  som(p.dimension, 'lanca_pega', p.location);
  for (let k = 0; k < 8; k++) particula(p.dimension, 'ouro', add(cabeca(p), { x: 0, y: -0.35, z: 0 }), { x: rnd(-0.5, 0.5), y: rnd(0, 1), z: rnd(-0.5, 0.5) }, 1.5);
}
function passoLancas() {
  const A = ARMAS.atena;
  for (const L of [...LANCAS.values()]) {
    if (L.fase === 'mao') continue;
    const p = L.p;
    if (!valid(p) || safe(() => p.dimension.id) !== safe(() => L.dim.id)) { pegarLanca(L, false); continue; }
    if (!valid(L.e)) { pegarLanca(L, false); continue; }
    const dim = L.dim;
    L.n++;
    if (agora() % 2 === 0) safe(() => p.startItemCooldown(CATEGORIA.atena, 50));   // continua escondida da mão
    if (L.fase === 'ida') {
      L.vel.y -= A.grav; L.vel = mul(L.vel, 0.99);
      for (let s = 0; s < 4; s++) {
        L.pos = add(L.pos, mul(L.vel, 0.25));
        const m = monstroNoCaminho(dim, L.pos, 0.6);
        if (m) {
          bater(m, L.forte ? A.lancaForte : A.lancaDano, p, EntityDamageCause.projectile);
          arremessar(m, sub(L.pos, L.vel), 3.6, 0.4);
          for (let k = 0; k < 14; k++) particula(dim, 'ouro', L.pos, { x: rnd(-0.5, 0.5), y: rnd(-0.2, 0.8), z: rnd(-0.5, 0.5) }, 3);
          som(dim, 'lanca_acerto', L.pos, 1.2);
          const onde = { ...L.pos };
          system.runTimeout(() => som(dim, 'lanca_volta', onde), 4);
          L.fase = 'volta'; L.n = 0;
          break;
        }
        if (solido(dim, L.pos)) {
          L.pos = sub(L.pos, mul(L.vel, 0.12));   // a ponta entra um pouco no bloco
          L.fase = 'presa'; L.preso = A.preso;
          som(dim, 'lanca_acerto', L.pos, 0.8, 1.1);
          particula(dim, 'minecraft:critical_hit_emitter', L.pos);
          safe(() => L.e.setProperty('olimpo:tremor', 12));
          break;
        }
      }
      if (L.fase === 'ida' && L.n > A.maxIda) { L.fase = 'volta'; L.n = 0; som(dim, 'lanca_volta', L.pos); }
      if (L.fase !== 'volta') mover(L.e, L.pos, norm(L.vel));
      if (L.fase === 'ida') particula(dim, 'ouro', L.pos);
    } else if (L.fase === 'presa') {
      safe(() => L.e.setProperty('olimpo:tremor', Math.max(0, L.preso - 2)));
      if (--L.preso <= 0) { L.fase = 'volta'; L.n = 0; som(dim, 'lanca_volta', L.pos); }
    } else {
      const alvo = add(cabeca(p), { x: 0, y: -0.35, z: 0 });
      const d = sub(alvo, L.pos), dist = len(d);
      if (dist < 1.0 || L.n > A.voltaMax) { pegarLanca(L, true); continue; }
      const vel = Math.min(1.7, 0.35 + L.n * 0.12);
      const u = mul(d, 1 / dist);
      L.pos = add(L.pos, mul(u, Math.min(vel, dist)));
      mover(L.e, L.pos, mul(u, -1));   // volta com o cabo na frente (cai certinho na mão)
      if (L.n % 2 === 0) particula(dim, 'ouro', L.pos);
    }
  }
}

// ================================================================== Hermes
function golpeDuplo(p, m) {
  const A = ARMAS.hermes;
  system.runTimeout(() => {   // depois dos 10 ticks em que o monstro não leva dano de novo
    if (!valid(m) || !valid(p)) return;
    const h = safe(() => /** @type {any} */ (m.getComponent('minecraft:health')).currentValue) ?? 0;
    if (h <= 0) return;
    bater(m, A.dano * A.segundo, p);
    arremessar(m, p.location, 0.7, 0.15);
    som(m.dimension, 'duplo', m.location);
    for (let k = 0; k < 10; k++) particula(m.dimension, 'ouro', add(m.location, { x: 0, y: 1.1, z: 0 }), { x: rnd(-0.5, 0.5), y: rnd(-0.3, 0.7), z: rnd(-0.5, 0.5) }, 2.5);
  }, A.segundoEm);
}
const ONDAS = [];
export function ondaHermes(p) {
  const A = ARMAS.hermes;
  if (!podeUsar(p, 'hermes')) return false;
  marcarRecarga(p, 'hermes', A.recarga);
  tocarMovimento(p, 'erguer');
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dir = olhar(p);
    som(p.dimension, 'onda_sono', p.location);
    ONDAS.push({ p, dim: p.dimension, pos: add(cabeca(p), dir), dir, n: 0 });
  }, A.soltaEm);
  return true;
}
function anelOuro(o, raio, n, velFora) {
  const a1 = Math.abs(o.dir.y) > 0.9 ? { x: 1, y: 0, z: 0 } : norm({ x: -o.dir.z, y: 0, z: o.dir.x });
  const a2 = { x: o.dir.y * a1.z - o.dir.z * a1.y, y: o.dir.z * a1.x - o.dir.x * a1.z, z: o.dir.x * a1.y - o.dir.y * a1.x };
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + o.n * 0.4, r = add(mul(a1, Math.cos(a)), mul(a2, Math.sin(a)));
    particula(o.dim, 'ouro', add(o.pos, mul(r, raio)), r, velFora);
  }
}
function passoOndas() {
  const A = ARMAS.hermes;
  for (let i = ONDAS.length - 1; i >= 0; i--) {
    const o = ONDAS[i];
    o.n++;
    let fim = false;
    for (let s = 0; s < 4 && !fim; s++) {
      o.pos = add(o.pos, mul(o.dir, A.ondaVel * 0.25));
      const m = alvos(o.dim, o.pos, 6).find((x) => {
        const grande = chefe(x);
        const c = add(x.location, { x: 0, y: grande ? 2 : 1, z: 0 });
        return len(sub(c, o.pos)) < (grande ? 2.4 : 1.1);
      });
      if (m) {
        dormir(m);
        for (let k = 0; k < 16; k++) particula(o.dim, 'ouro', o.pos, { x: rnd(-0.5, 0.5), y: rnd(-0.5, 0.5), z: rnd(-0.5, 0.5) }, 3);
        fim = true;
      } else if (solido(o.dim, o.pos)) fim = true;
    }
    anelOuro(o, 0.55, 10, 0.3);
    if (fim || o.n > A.ondaVida) ONDAS.splice(i, 1);
  }
}

// ================================================================== Ártemis
const FLECHAS = [];
export function tiroArtemis(p) {
  const A = ARMAS.artemis;
  if (!podeUsar(p, 'artemis')) return false;
  marcarRecarga(p, 'artemis', A.recarga);   // a corda do arco estica com esta recarga (attachable)
  tocarMovimento(p, 'puxar_arco');
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'puxa', p.location); }, 2);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dir = olhar(p);
    const pos = add(add(cabeca(p), mul(dir, 0.9)), { x: 0, y: -0.12, z: 0 });
    som(p.dimension, 'solta', p.location);
    const e = safe(() => p.dimension.spawnEntity(FLECHA_PRATA, pos));
    // o encantamento Força do arco também vale (+25% por nível, como no arco do jogo)
    const arco = equip(p, EquipmentSlot.Mainhand);
    const forca = safe(() => /** @type {any} */ (arco.getComponent('minecraft:enchantable')).getEnchantment('power')?.level) ?? 0;
    FLECHAS.push({ p, e, dim: p.dimension, pos, vel: mul(dir, A.vel), acertos: new Set(), presa: 0, noite: forcaDoLugar(p), bonus: 1 + 0.25 * forca });
    mover(e, pos, dir);
  }, A.soltaEm);
  return true;
}
function passoFlechas() {
  const A = ARMAS.artemis;
  for (let i = FLECHAS.length - 1; i >= 0; i--) {
    const f = FLECHAS[i];
    const dim = f.dim;
    if (!valid(f.e)) { FLECHAS.splice(i, 1); continue; }
    if (f.presa) {   // cravada no bloco: treme um pouco e some
      f.presa++;
      if (f.presa === 6) safe(() => f.e.setProperty('olimpo:tremor', 0));
      if (f.presa % 12 === 0) particula(dim, 'prata', f.pos);
      if (f.presa > A.cravada) { safe(() => f.e.remove()); FLECHAS.splice(i, 1); }
      continue;
    }
    f.vel.y -= A.grav; f.vel = mul(f.vel, 0.99);
    let parou = false;
    for (let s = 0; s < 8 && !parou; s++) {
      f.pos = add(f.pos, mul(f.vel, 1 / 8));
      if (s % 2 === 0) particula(dim, 'prata', f.pos);
      const m = monstroNoCaminho(dim, f.pos, 0.5, f.acertos);
      if (m) {
        if (f.acertos.size >= A.atravessa) {   // já atravessou 3: fica no 4º e some
          for (let k = 0; k < 6; k++) particula(dim, 'prata', f.pos, { x: rnd(-0.5, 0.5), y: rnd(0, 1), z: rnd(-0.5, 0.5) }, 2);
          safe(() => f.e.remove()); parou = true; f.fim = true;
          break;
        }
        const crit = f.noite;
        bater(m, A.dano * (crit ? A.noite : 1) * f.bonus, f.p, EntityDamageCause.projectile);
        arremessar(m, sub(f.pos, f.vel), 1.3, 0.2);
        f.acertos.add(m.id);
        f.vel = mul(f.vel, 0.85);
        som(dim, crit ? 'critico' : 'mob.olimpo.combate.pancada', m.location, crit ? 1 : 0.8);
        if (crit) particula(dim, 'minecraft:critical_hit_emitter', add(m.location, { x: 0, y: 1.3, z: 0 }));
        for (let k = 0; k < 5; k++) particula(dim, 'prata', add(m.location, { x: 0, y: 1.3, z: 0 }), { x: rnd(-0.5, 0.5), y: rnd(0, 1), z: rnd(-0.5, 0.5) }, 3);
      }
      if (solido(dim, f.pos)) {
        f.pos = sub(f.pos, mul(norm(f.vel), 0.25));   // crava com a ponta dentro do bloco
        f.presa = 1; parou = true;
        som(dim, 'mob.olimpo.combate.bloqueio', f.pos, 0.5, 1.4);
        safe(() => f.e.setProperty('olimpo:tremor', 10));
      }
    }
    if (f.fim) { FLECHAS.splice(i, 1); continue; }
    mover(f.e, f.pos, norm(f.vel));
    const dono = safe(() => f.p.location);
    if (!f.presa && (!dono || len(sub(f.pos, dono)) > 96)) { safe(() => f.e.remove()); FLECHAS.splice(i, 1); }   // longe demais: some
  }
}

// ================================================================== Apolo
export function liraApolo(p) {
  const A = ARMAS.apolo;
  if (!podeUsar(p, 'apolo')) return false;
  marcarRecarga(p, 'apolo', A.recarga);
  tocarMovimento(p, 'tocar_lira');
  const forte = forcaDoLugar(p);
  system.runTimeout(() => { if (valid(p)) som(p.dimension, 'lira', p.location, 1.1); }, A.soltaEm - 1);
  system.runTimeout(() => {
    if (!valid(p)) return;
    const dim = p.dimension, centro = { ...p.location }, yaw = yawDe(p);
    const ja = new Set();
    for (let r = 1; r <= A.raio; r++) system.runTimeout(() => ondaLira(p, dim, centro, yaw, r, ja, forte), r - 1);
    // a música cura quem está perto (você e os amigos)
    for (const a of jogadoresPerto(dim, centro, A.raio)) {
      eff(a, 'regeneration', A.regen, 1, true);
      for (let k = 0; k < 8; k++) particula(dim, 'coracao', add(a.location, { x: rnd(-0.45, 0.45), y: rnd(0.6, 2.0), z: rnd(-0.45, 0.45) }), { x: 0, y: 1, z: 0 }, 0.4);
      if (a.id !== p.id) som(dim, 'cura', a.location, 0.8);
    }
    som(dim, 'cura', p.location, 0.5);
  }, A.soltaEm);
  return true;
}
function ondaLira(p, dim, centro, yaw, r, ja, forte) {
  const A = ARMAS.apolo, n = Math.round(r * 2.2);
  for (let k = 0; k <= n; k++) {
    const d = frenteDe(yaw + (-A.cone + (2 * A.cone * k) / n));
    particula(dim, 'nota', add(centro, { x: d.x * r + rnd(-0.15, 0.15), y: rnd(0.9, 1.6), z: d.z * r + rnd(-0.15, 0.15) }), { x: d.x, y: 0.25, z: d.z }, 1.2);
  }
  const f = frenteDe(yaw);
  for (const m of alvos(dim, centro, r + 1)) {
    if (ja.has(m.id)) continue;
    const v = { x: m.location.x - centro.x, y: 0, z: m.location.z - centro.z }, dist = Math.hypot(v.x, v.z);
    if (dist > r || dist <= r - 1.0001 || Math.abs(m.location.y - centro.y) > 4) continue;
    if (dist > 0.3 && Math.acos(Math.max(-1, Math.min(1, dot(norm(v), f)))) / D2R > A.cone + 8) continue;
    ja.add(m.id);
    bater(m, forte ? A.danoDia : A.dano, valid(p) ? p : undefined);
    arremessar(m, centro, 1.7, 0.25);
    atordoar(m);
  }
}

// ================================================================== golpe (todos) e usar (filhos do deus)
export function aoGolpear(p, alvo, item) {
  const g = DEUS_DA_ARMA[safe(() => item.typeId) ?? ''];
  if (!g || !valid(alvo) || !ehJogador(p) || ehJogador(alvo)) return;
  if (g === 'ares') { sangrar(alvo, p); som(alvo.dimension, 'sangue', alvo.location, 0.8); }
  else if (g === 'atena') estocadaLonga(p, alvo);
  else if (g === 'hermes') golpeDuplo(p, alvo);
}
export function aoUsar(p, item) {
  const g = DEUS_DA_ARMA[safe(() => item.typeId) ?? ''];
  if (!g || !valid(p)) return false;
  if (g === 'ares') return giroAres(p);
  if (g === 'atena') return arremessoAtena(p);
  if (g === 'hermes') return ondaHermes(p);
  if (g === 'artemis') return tiroArtemis(p);
  if (g === 'apolo') return liraApolo(p);
  return false;
}

system.runInterval(() => {
  safe(passoLancas);
  safe(passoFlechas);
  safe(passoOndas);
  safe(passoEfeitos);
}, 1);

// explica a arma na primeira vez que segura
const DICAS = {
  ares: '§cEspada de Ares: §fcada golpe faz o monstro §csangrar§f. Filhos de Ares: use para o §cGolpe Giratório§f (acerta todos em volta). Recarga 8s.',
  atena: '§7Lança de Atena: §fa estocada acerta também quem está atrás. Filhos de Atena: use para §7arremessar§f; ela volta para a sua mão. Recarga 1,5s.',
  hermes: '§aCaduceu de Hermes: §fcada golpe vem com um §asegundo golpe§f sozinho. Filhos de Hermes: use para a §aonda do sono§f (o monstro dorme 4s). Recarga 12s.',
  artemis: '§dArco de Prata de Ártemis: §fnão gasta flecha. Filhos de Ártemis: use e ele puxa e solta sozinho; a flecha §datravessa 3 monstros§f e de noite bate mais.',
  apolo: '§6Lira de Apolo: §ffilhos de Apolo: use para tocar; a música machuca e deixa os monstros §6tontos§f, e cura quem está perto. De dia é mais forte. Recarga 6s.',
};
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    const g = DEUS_DA_ARMA[equip(p, EquipmentSlot.Mainhand)?.typeId ?? ''];
    if (!g) continue;
    const k = 'olimpo:dica_arma_' + g;
    if (safe(() => p.getDynamicProperty(k))) continue;
    safe(() => p.setDynamicProperty(k, true));
    safe(() => p.sendMessage(DICAS[g]));
  }
}, 20);

system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:arma_deus', {
    onHitEntity(e) {
      const p = e.attackingEntity, alvo = e.hitEntity, item = e.itemStack;
      if (e.hadEffect && ehJogador(p)) system.run(() => safe(() => aoGolpear(p, alvo, item)));
    },
    onUse(e) {
      const p = e.source, item = e.itemStack;
      system.run(() => safe(() => aoUsar(p, item)));
    },
  });
});

world.afterEvents.playerLeave.subscribe((ev) => {
  for (const k of RECARGA.keys()) if (k.startsWith(ev.playerId + ':')) RECARGA.delete(k);
  const L = LANCAS.get(ev.playerId);
  if (L && valid(L.e)) safe(() => L.e.remove());
  LANCAS.delete(ev.playerId);
});
