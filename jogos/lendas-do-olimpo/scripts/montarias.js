// Montarias (Parte 2, Etapa 6): Pégaso, Grifo e Hipocampo, e as Asas de Pégaso (a élitra).
// - Pégaso e Grifo: no chão andam como cavalo; segurando PULAR (ou depois do pulo do cavalo) levantam voo.
//   No ar voam para onde você olha: PULAR sobe, olhar para baixo andando desce. Ao tocar o chão, pousam.
// - Grifo: enquanto você monta, ataca com as garras os monstros perto.
// - Hipocampo: na água nada para onde você olha, bem rápido, e quem monta respira embaixo d'água.
// - Asas de Pégaso: planando, toque PULAR para bater as asas (sobe e acelera).
// O voo/nado de verdade é do próprio jogo (grupo 'olimpo:voando' na entidade); o script só troca o grupo
// e dá um empurrão extra se a montaria estiver mais lenta do que deveria.
import { world, system, InputButton, ButtonState, EntityDamageCause, EquipmentSlot } from '@minecraft/server';
import { somMob } from './fisica.js';

const safe = (f) => { try { return f(); } catch { return undefined; } };

/** Velocidade no ar/água (blocos por tique) e força para subir. */
export const MONTARIAS = {
  'olimpo:pegaso': { vel: 0.9, sobe: 0.45, voa: true },
  'olimpo:grifo': { vel: 0.6, sobe: 0.35, voa: true },
  'olimpo:hipocampo': { vel: 0.75, sobe: 0.4, voa: false },
  'olimpo:ceto_montaria': { vel: 1.1, sobe: 0.45, voa: false },   // a serpente do mar (filhote de Ceto crescido)
  'olimpo:aguia_montaria': { vel: 1.0, sobe: 0.5, voa: true },     // a Águia de Zeus (filhote de Águia crescido): a mais rápida no ar
};
const GARRA = { raio: 4.5, dano: 6, cada: 20, max: 3 }; // ataque do Grifo
const CHOQUE = { raio: 6, dano: 7, cada: 30, max: 2 }; // garras de raio da Águia
const ASAS = { recarga: 15, frente: 0.6, cima: 0.5, max: 2.0 }; // bater as Asas de Pégaso

/** estado por jogador: o que monta, há quanto tempo no ar, pulo segurado... */
const EST = new Map();
const est = (p) => { let s = EST.get(p.id); if (!s) { s = { ar: 0, chao: 0, pulo: 0, ultPulo: -99, fora: 0, garra: 0, montaria: undefined, asas: 0 }; EST.set(p.id, s); } return s; };

const len = (v) => Math.hypot(v.x, v.y, v.z);

/** Está no modo voo/nado? (o grupo 'olimpo:voando' tem o componente can_fly) */
export function voando(m) { return !!safe(() => m.hasComponent('minecraft:can_fly')); }
const selado = (m) => !!safe(() => m.hasComponent('minecraft:is_saddled'));

function decolar(m, info) {
  safe(() => m.triggerEvent('olimpo:voar'));
  if (info.voa) {
    safe(() => m.applyImpulse({ x: 0, y: 0.45, z: 0 }));
    somMob(m, 'asas', 1);
  } else {
    somMob(m, 'agua', 0.8);
  }
}
function pousar(m) { safe(() => m.triggerEvent('olimpo:pousar')); }

/** Empurrão extra: só quando a montaria está bem mais lenta/fora da direção do que você pediu. */
function ajudar(p, m, info, frente, pulo) {
  const v = safe(() => m.getVelocity()) ?? { x: 0, y: 0, z: 0 };
  let alvo = { x: 0, y: 0, z: 0 };
  if (frente > 0.3) {
    const d = safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
    const k = info.vel * Math.min(1, frente);
    alvo = { x: d.x * k, y: d.y * k, z: d.z * k };
  }
  if (pulo) alvo.y = Math.max(alvo.y, info.sobe);
  if (frente <= 0.3 && !pulo) return; // parado no ar: o próprio jogo segura
  const dif = { x: alvo.x - v.x, y: alvo.y - v.y, z: alvo.z - v.z };
  if (len(dif) < info.vel * 0.45) return;
  safe(() => m.applyImpulse({ x: dif.x * 0.18, y: dif.y * 0.18, z: dif.z * 0.18 }));
}

function garras(p, m, s, t) {
  if (t < s.garra) return;
  const alvos = (safe(() => m.dimension.getEntities({ location: m.location, maxDistance: GARRA.raio, families: ['monster'] })) ?? [])
    .filter((e) => e.id !== m.id && e.id !== p.id).slice(0, GARRA.max);
  if (!alvos.length) return;
  s.garra = t + GARRA.cada;
  safe(() => m.playAnimation('animation.olimpo.grifo.golpe', { blendOutTime: 0.15 }));
  somMob(m, 'ataque', 0.9);
  for (const a of alvos) {
    safe(() => a.applyDamage(GARRA.dano, { cause: EntityDamageCause.entityAttack, damagingEntity: m }));
    safe(() => m.dimension.spawnParticle('minecraft:critical_hit_emitter', { x: a.location.x, y: a.location.y + 1, z: a.location.z }));
  }
}

/** Águia montada: garras de raio nos monstros perto (choque desenhado, sem raio de verdade perto de quem monta). */
function garrasDeRaio(p, m, s, t) {
  if (t < s.garra) return;
  const dim = m.dimension;
  const alvos = (safe(() => dim.getEntities({ location: m.location, maxDistance: CHOQUE.raio, families: ['monster'] })) ?? [])
    .filter((e) => e.id !== m.id && e.id !== p.id && !safe(() => e.matches({ families: ['olimpo_aliado'] }))).slice(0, CHOQUE.max);
  if (!alvos.length) return;
  s.garra = t + CHOQUE.cada;
  safe(() => m.playAnimation('animation.olimpo.aguia_montaria.golpe', { blendOutTime: 0.15 }));
  somMob(m, 'ataque', 0.9);
  safe(() => dim.playSound('mob.olimpo.zeus.zap', m.location, { volume: 0.8, pitch: 1.3 }));
  for (const a of alvos) {
    safe(() => a.applyDamage(CHOQUE.dano, { cause: EntityDamageCause.lightning, damagingEntity: p }));
    safe(() => a.addEffect('slowness', 20, { amplifier: 1, showParticles: false }));
    const de = m.location, para = a.location;
    for (let k = 0; k <= 6; k++) {
      const f = k / 6;
      safe(() => dim.spawnParticle('minecraft:electric_spark_particle', { x: de.x + (para.x - de.x) * f + (Math.random() - 0.5) * 0.5, y: de.y + 0.8 + (para.y - de.y) * f + Math.random() * 0.5, z: de.z + (para.z - de.z) * f + (Math.random() - 0.5) * 0.5 }));
    }
    // o choque empurra o monstro para longe (com peso: chefões quase não saem do lugar)
    const dx = para.x - de.x, dz = para.z - de.z, l = Math.hypot(dx, dz) || 1;
    const peso = safe(() => a.matches({ families: ['olimpo_chefe'] })) ? 0.15 : 1;
    safe(() => a.applyImpulse({ x: (dx / l) * 0.5 * peso, y: 0.3 * peso, z: (dz / l) * 0.5 * peso }));
  }
}

function montado(p, m, s, t) {
  const info = MONTARIAS[m.typeId];
  const pulo = safe(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed;
  const frente = safe(() => p.inputInfo.getMovementVector().y) ?? 0;
  if (pulo) { s.pulo++; s.ultPulo = t; } else s.pulo = 0;
  const noChao = !!safe(() => m.isOnGround);
  s.ar = noChao ? 0 : s.ar + 1;
  s.chao = noChao ? s.chao + 1 : 0;
  const modo = voando(m);

  if (info.voa) {
    if (!selado(m)) { if (modo) pousar(m); return; }
    if (!modo) {
      // decola: segurando PULAR no chão, logo depois do pulo do cavalo, ou caindo de um lugar alto
      if (s.pulo >= 6 || (s.ar >= 3 && t - s.ultPulo <= 20) || s.ar >= 12) decolar(m, info);
    } else {
      if (s.chao >= 8 && !pulo) { pousar(m); return; }
      ajudar(p, m, info, frente, pulo);
    }
    if (m.typeId === 'olimpo:grifo') garras(p, m, s, t);
    else if (m.typeId === 'olimpo:aguia_montaria') garrasDeRaio(p, m, s, t);
    return;
  }
  // Hipocampo: quem monta respira embaixo d'água
  const ef = safe(() => p.getEffect('water_breathing'));
  if (!ef || ef.duration < 100) safe(() => p.addEffect('water_breathing', 300, { showParticles: false }));
  const naAgua = !!safe(() => m.isInWater);
  s.fora = naAgua ? 0 : s.fora + 1;
  if (!selado(m)) { if (modo) pousar(m); return; }
  if (!modo && naAgua) decolar(m, info);
  else if (modo && s.fora >= 4) pousar(m);
  else if (modo) ajudar(p, m, info, frente, pulo);
}

system.runInterval(() => {
  const t = system.currentTick;
  for (const p of world.getAllPlayers()) {
    const s = est(p);
    const m = safe(() => p.getComponent('minecraft:riding')?.entityRidingOn);
    if (m && MONTARIAS[m.typeId]) {
      s.montaria = m.typeId;
      montado(p, m, s, t);
      continue;
    }
    // desceu de uma montaria que voa, ainda no ar: cai devagar
    if (s.montaria && MONTARIAS[s.montaria]?.voa && !safe(() => p.isOnGround)) safe(() => p.addEffect('slow_falling', 160, { showParticles: false }));
    s.montaria = undefined; s.ar = 0; s.chao = 0; s.pulo = 0; s.fora = 0;
  }
}, 1);

// Asas de Pégaso: planando, toque PULAR para bater as asas
world.afterEvents.playerButtonInput.subscribe((ev) => {
  if (ev.button !== InputButton.Jump || ev.newButtonState !== ButtonState.Pressed) return;
  const p = ev.player;
  if (!safe(() => p.isGliding)) return;
  const peito = safe(() => p.getComponent('minecraft:equippable').getEquipment(EquipmentSlot.Chest));
  if (!peito || peito.typeId !== 'minecraft:elytra') return;
  const s = est(p);
  const t = system.currentTick;
  if (t < s.asas) return;
  s.asas = t + ASAS.recarga;
  const d = safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const v = safe(() => p.getVelocity()) ?? { x: 0, y: 0, z: 0 };
  const h = { x: v.x + d.x * ASAS.frente, z: v.z + d.z * ASAS.frente };
  const hl = Math.hypot(h.x, h.z);
  if (hl > ASAS.max) { h.x *= ASAS.max / hl; h.z *= ASAS.max / hl; }
  safe(() => p.applyKnockback(h, ASAS.cima + Math.max(0, d.y) * 0.3));
  safe(() => p.dimension.playSound('mob.olimpo.pegaso.asas', p.location, { volume: 0.8, pitch: 1.15 }));
  safe(() => p.dimension.spawnParticle('minecraft:white_smoke_particle', p.location));
});

world.afterEvents.playerLeave?.subscribe?.((ev) => EST.delete(ev.playerId));
