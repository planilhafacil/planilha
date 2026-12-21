// Física dos monstros (lado do script):
// - golpe: toca a animação de ataque quando o monstro bate;
// - empurrão forte: os golpes do jogador jogam o monstro longe (chefões bem menos);
// - pedaços: ao morrer, o monstro se desmancha em partes que voam, quicam e somem.
import { world, system, EntityDamageCause } from '@minecraft/server';
import { PEDACOS } from './pedacos_dados.js';
import { SONS } from './sons_dados.js';
import { golpeChefe } from './movchefes.js'; // chefões dos covis: golpe próprio e não corta o combo/investida

const safe = (f) => { try { return f(); } catch { return undefined; } };
const valid = (e) => !!e && safe(() => e.isValid) === true;
const norm = (v) => { const l = Math.hypot(v.x, v.y, v.z); return l > 1e-6 ? { x: v.x / l, y: v.y / l, z: v.z / l } : { x: 0, y: 0, z: 0 }; };
const rnd = (a, b) => a + Math.random() * (b - a);

const MAX_PEDACOS = 70;      // limite de pedaços no mundo ao mesmo tempo
const VIDA_PEDACO = 64;      // ticks (3,2 s)
const ATIVOS = new Map();    // id -> { e, fim, vy, quiques }
const ULT_GOLPE = new Map(); // id do monstro -> tick em que pode golpear de novo

/** Toca um som próprio do monstro (ex.: somMob(minotauro, 'grito')). Volta false se ele não tiver esse som. */
export function somMob(e, evento, volume = 1, pitch = 1, onde) {
  const id = safe(() => e.typeId);
  if (!id || !id.startsWith('olimpo:')) return false;
  const nome = `mob.olimpo.${id.slice(7)}.${evento}`;
  if (!SONS.has(nome)) return false;
  safe(() => e.dimension.playSound(nome, onde ?? e.location, { volume, pitch: pitch * rnd(0.94, 1.06) }));
  return true;
}

/** Animação (e som) de golpe do monstro, se ele tiver. comSom=false quando o jogo já toca o som (ex.: bola de fogo). */
export function golpe(e, comSom = true) {
  const id = safe(() => e.typeId);
  if (!id || !PEDACOS[id]) return;
  const t = system.currentTick;
  if ((ULT_GOLPE.get(e.id) ?? 0) > t) return;
  ULT_GOLPE.set(e.id, t + 8);
  // chefões dos covis: golpe no controlador deles (a Hidra varia a cabeça); no meio de um movimento maior fica só o som
  if (golpeChefe(e) === null) safe(() => e.playAnimation(`animation.olimpo.${id.slice(7)}.golpe`, { blendOutTime: 0.15 }));
  if (comSom) somMob(e, 'ataque', 0.9);
}

function chefe(e) {
  return !!safe(() => e.matches({ families: ['olimpo_chefe'] }));
}

function empurrar(e, atk, distancia) {
  const d = norm({ x: e.location.x - atk.location.x, y: 0, z: e.location.z - atk.location.z });
  const grande = chefe(e);
  const F = (grande ? 0.12 : 0.6) * (distancia ? 0.5 : 1);
  const U = grande ? 0.04 : (distancia ? 0.15 : 0.3);
  system.run(() => safe(() => {
    if (!valid(e)) return;
    const h = e.getComponent('minecraft:health');
    if (h && h.currentValue <= 0) return;
    e.applyImpulse({ x: d.x * F, y: U, z: d.z * F });
  }));
}

world.afterEvents.entityHurt.subscribe((ev) => {
  const e = ev.hurtEntity;
  const src = ev.damageSource;
  const atk = src.damagingEntity;
  if (!atk) return;
  const atkId = safe(() => atk.typeId);
  const corpo = src.cause === EntityDamageCause.entityAttack;
  // o monstro bateu: anima o golpe
  if (corpo && atkId && PEDACOS[atkId]) golpe(atk);
  // o jogador bateu num monstro: empurrão forte
  if (atkId === 'minecraft:player' && PEDACOS[safe(() => e.typeId)]) {
    if (corpo) empurrar(e, atk, false);
    else if (src.cause === EntityDamageCause.projectile) empurrar(e, atk, true);
  }
});

world.afterEvents.entityDie.subscribe((ev) => {
  const e = ev.deadEntity;
  const id = safe(() => e.typeId);
  const info = id && PEDACOS[id];
  if (!info) return;
  safe(() => desmanchar(e, id, info, ev.damageSource));
});

function desmanchar(e, id, info, src) {
  const dim = e.dimension;
  const loc = e.location;
  const yaw = safe(() => e.getRotation().y) ?? 0;
  const esc = safe(() => e.getComponent('minecraft:scale')?.value) ?? 1;
  const cab = id === 'olimpo:hidra' ? Number(safe(() => e.getProperty('olimpo:cabecas')) ?? 3) : 5;
  const atk = src && src.damagingEntity;
  const dirAtk = atk && valid(atk) ? norm({ x: loc.x - atk.location.x, y: 0, z: loc.z - atk.location.z }) : null;
  const r = (yaw * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  for (const p of info.pecas) {
    if (p.cab && p.cab > cab) continue;
    if (ATIVOS.size >= MAX_PEDACOS) break;
    // posição do pedaço no mundo (o modelo gira junto com o monstro)
    const ox = (p.x * c + p.z * s) * esc;
    const oz = (p.x * s - p.z * c) * esc;
    const pe = safe(() => dim.spawnEntity('olimpo:pedaco', { x: loc.x + ox, y: loc.y + p.y * esc + 0.05, z: loc.z + oz }));
    if (!pe) continue;
    safe(() => {
      pe.setProperty('olimpo:peca', p.i);
      pe.setProperty('olimpo:tex', info.tex);
      pe.setProperty('olimpo:escala', Math.max(0.1, Math.min(4, esc)));
      pe.setRotation({ x: 0, y: yaw });
    });
    // voa para fora do corpo, para cima, e para longe de quem matou
    let fora = norm({ x: ox, y: 0, z: oz });
    if (fora.x === 0 && fora.z === 0) fora = norm({ x: rnd(-1, 1), y: 0, z: rnd(-1, 1) });
    const imp = {
      x: fora.x * 0.18 + rnd(-0.08, 0.08) + (dirAtk ? dirAtk.x * 0.22 : 0),
      y: 0.22 + Math.random() * 0.18 + Math.min(0.2, (p.y + p.h) * 0.04),
      z: fora.z * 0.18 + rnd(-0.08, 0.08) + (dirAtk ? dirAtk.z * 0.22 : 0),
    };
    safe(() => pe.applyImpulse(imp));
    ATIVOS.set(pe.id, { e: pe, fim: system.currentTick + VIDA_PEDACO, vy: imp.y, quiques: 0 });
  }
}

// pedaços quicam ao bater no chão e somem no fim
system.runInterval(() => {
  const t = system.currentTick;
  for (const [id, a] of ATIVOS) {
    if (!valid(a.e) || t >= a.fim) {
      safe(() => a.e.remove());
      ATIVOS.delete(id);
      continue;
    }
    const v = safe(() => a.e.getVelocity());
    if (!v) continue;
    if (a.quiques < 2 && a.vy < -0.22 && safe(() => a.e.isOnGround)) {
      safe(() => a.e.applyImpulse({ x: v.x * 0.4, y: -a.vy * 0.42, z: v.z * 0.4 }));
      a.quiques += 1;
      a.vy = 0;
      continue;
    }
    a.vy = v.y;
  }
}, 1);

// limpeza: pedaços que sobraram de antes (mundo fechado no meio) e golpes de monstros que já sumiram
system.runInterval(() => {
  for (const nome of ['overworld', 'nether', 'the_end']) {
    const dim = safe(() => world.getDimension(nome));
    const lista = dim ? safe(() => dim.getEntities({ type: 'olimpo:pedaco' })) ?? [] : [];
    for (const pe of lista) if (!ATIVOS.has(pe.id)) safe(() => pe.remove());
  }
  const t = system.currentTick;
  for (const [id, fim] of ULT_GOLPE) if (fim < t - 200) ULT_GOLPE.delete(id);
}, 200);
