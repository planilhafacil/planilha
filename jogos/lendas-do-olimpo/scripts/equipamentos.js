// Lendas do Olimpo — espadas de poder, anéis (mão esquerda) e bônus das armaduras completas.
import { world, system, EntityDamageCause, EquipmentSlot } from '@minecraft/server';

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }

// ------------------------------------------------------------------ espadas de poder
export const PODERES_ESPADA = ['fogo', 'gelo', 'raio', 'veneno'];
const RECARGA_RAIO = new Map();

/** aplica o poder da espada no alvo (usado pelo jogador e pelos Hoplitas armados) */
export function aplicarPoderEspada(poder, alvo, quem) {
  if (!valid(alvo)) return;
  const dim = alvo.dimension;
  const meio = add(alvo.location, { x: 0, y: 1, z: 0 });
  if (poder === 'fogo') {
    safe(() => alvo.setOnFire(4, true));
    particle(dim, 'minecraft:basic_flame_particle', meio);
  } else if (poder === 'gelo') {
    eff(alvo, 'slowness', 60, 1, true);
    for (let i = 0; i < 4; i++) particle(dim, 'minecraft:snowflake_particle', add(meio, { x: Math.random() - 0.5, y: Math.random(), z: Math.random() - 0.5 }));
    sound(dim, 'random.glass', meio, 0.5, 1.6);
  } else if (poder === 'raio') {
    const k = quem ? quem.id : 'x';
    if ((RECARGA_RAIO.get(k) ?? 0) > system.currentTick || Math.random() >= 0.25) return;
    RECARGA_RAIO.set(k, system.currentTick + 80);
    // raio "elétrico": dano extra, faíscas e trovão, sem botar fogo em volta
    safe(() => alvo.applyDamage(4, quem ? { cause: EntityDamageCause.lightning, damagingEntity: quem } : { cause: EntityDamageCause.lightning }));
    for (let i = 0; i < 8; i++) particle(dim, 'minecraft:electric_spark_particle', add(meio, { x: Math.random() - 0.5, y: Math.random() * 1.5 - 0.5, z: Math.random() - 0.5 }));
    particle(dim, 'minecraft:huge_explosion_emitter', meio);
    sound(dim, 'ambient.weather.thunder', meio, 0.8, 1.4);
  } else if (poder === 'veneno') {
    eff(alvo, 'poison', 80, 0, true);
  }
}

function poderDaEspada(typeId) {
  const m = /^olimpo:espada_(fogo|gelo|raio|veneno)$/.exec(typeId ?? '');
  return m ? m[1] : undefined;
}

system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:espada_poder', {
    onHitEntity(e) {
      const poder = poderDaEspada(e.itemStack?.typeId);
      const quem = e.attackingEntity; const alvo = e.hitEntity;
      if (poder && e.hadEffect) system.run(() => safe(() => aplicarPoderEspada(poder, alvo, quem)));
    },
  });
});

// ------------------------------------------------------------------ anéis e armaduras completas
const PECAS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
/** devolve 'ouro', 'adamante'... se as 4 peças forem do mesmo material */
export function armaduraCompleta(p) {
  const ids = PECAS.map((s) => equip(p, s)?.typeId ?? '');
  const m = /^olimpo:capacete_(\w+)$/.exec(ids[0]);
  if (!m) return undefined;
  const mat = m[1];
  return ids.every((id, i) => id === `olimpo:${['capacete', 'peitoral', 'calcas', 'botas'][i]}_${mat}`) ? mat : undefined;
}
export function anel(p) {
  const id = equip(p, EquipmentSlot.Offhand)?.typeId ?? '';
  const m = /^olimpo:anel_(mar|chama|coruja|vento)$/.exec(id);
  return m ? m[1] : undefined;
}
const EFEITO_ANEL = { mar: 'water_breathing', chama: 'fire_resistance', coruja: 'night_vision' };
const ANTES = new Map();

function efeitoLongo(p, id, ticks) {
  // só renova quando está acabando (visão noturna pisca quando falta pouco)
  const atual = safe(() => p.getEffect(id));
  if (atual && atual.duration > ticks - 160) return;
  eff(p, id, ticks);
}

system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    const a = anel(p);
    const antes = ANTES.get(p.id);
    if (antes && antes !== a && EFEITO_ANEL[antes]) safe(() => p.removeEffect(EFEITO_ANEL[antes]));
    ANTES.set(p.id, a);
    if (a === 'coruja') efeitoLongo(p, 'night_vision', 420);
    else if (a === 'mar' || a === 'chama') efeitoLongo(p, EFEITO_ANEL[a], 300);
    else if (a === 'vento') {
      eff(p, 'jump_boost', 20, 1);
      const v = safe(() => p.getVelocity());
      if (v && v.y < -0.6 && !safe(() => p.isGliding) && !safe(() => p.isFlying)) eff(p, 'slow_falling', 10, 0);
    }
    const mat = armaduraCompleta(p);
    if (mat === 'ouro') eff(p, 'speed', 30, 0);
    else if (mat === 'adamante') eff(p, 'resistance', 30, 0);
  }
}, 5);

world.afterEvents.playerLeave.subscribe((ev) => { ANTES.delete(ev.playerId); });

// Anel do Vento: sem dano de queda
world.beforeEvents.entityHurt.subscribe((ev) => {
  if (ev.damageSource.cause !== EntityDamageCause.fall) return;
  const p = ev.hurtEntity;
  if (safe(() => p.typeId) === 'minecraft:player' && anel(p) === 'vento') ev.cancel = true;
});

// Ouro Celestial completo: imune à escuridão e à fraqueza (Sombra e Feiticeira)
const BLOQUEADOS_OURO = new Set(['minecraft:darkness', 'minecraft:blindness', 'minecraft:weakness', 'minecraft:nausea', 'darkness', 'blindness', 'weakness', 'nausea']);
world.beforeEvents.effectAdd.subscribe((ev) => {
  if (!BLOQUEADOS_OURO.has(ev.effectType)) return;
  const p = ev.entity;
  if (safe(() => p.typeId) === 'minecraft:player' && armaduraCompleta(p) === 'ouro') ev.cancel = true;
});
