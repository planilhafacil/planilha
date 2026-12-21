// Lendas do Olimpo — poderes dos monstros comuns.
// Força média: cada poder tem tempo de recarga e dá um sinal antes (som e partículas).
import { world, system, EntityDamageCause, EquipmentSlot, GameMode, ItemStack } from '@minecraft/server';
import { aplicarPoderEspada, PODERES_ESPADA } from './equipamentos.js';
import { golpe, somMob } from './fisica.js';
import { titulo } from './tela.js';
import { quebraDefesa, emGolpeForte } from './combate.js';
import { acao, ultima, ocupado as movOcupado, QUADROS } from './movchefes.js'; // movimentos dos chefões dos covis (Parte 4)

const PLAYER = 'minecraft:player';
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => norm({ x: a.x, y: 0, z: a.z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const rotY = (v, ang) => ({ x: v.x * Math.cos(ang) - v.z * Math.sin(ang), y: v.y, z: v.x * Math.sin(ang) + v.z * Math.cos(ang) });
const agora = () => system.currentTick;
const sorte = (n) => Math.floor(Math.random() * n);

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = true) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function hurt(e, amount, by) { safe(() => e.applyDamage(amount, { cause: EntityDamageCause.entityAttack, damagingEntity: by })); }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function criativo(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
function meio(e) { return add(e.location, { x: 0, y: 1, z: 0 }); }

/** mensagem na tela sem repetir demais (por jogador e tipo) */
const AVISOU = new Map();
function avisar(p, tipo, texto, intervalo = 160) {
  const k = p.id + ':' + tipo;
  if ((AVISOU.get(k) ?? -1e9) > agora()) return;
  AVISOU.set(k, agora() + intervalo);
  safe(() => p.onScreenDisplay.setActionBar(texto));
}

/** o jogador (sobrevivência) mais perto, dentro do raio */
function alvo(m, raio) {
  let melhor, md = Infinity;
  for (const p of safe(() => m.dimension.getPlayers({ location: m.location, maxDistance: raio })) ?? []) {
    if (criativo(p)) continue;
    const d = len(sub(p.location, m.location));
    if (d < md) { md = d; melhor = p; }
  }
  return melhor ? { p: melhor, d: md } : undefined;
}

/** nada sólido entre os dois pontos */
function aVista(dim, de, para) {
  const v = sub(para, de);
  const d = len(v);
  if (d < 0.5) return true;
  return !safe(() => dim.getBlockFromRay(de, norm(v), { maxDistance: d - 0.3, includePassableBlocks: false, includeLiquidBlocks: false }));
}

// estado de cada monstro (só na memória; recomeça quando o mundo abre)
/** @type {Map<string, any>} */
const ESTADO = new Map();
function E(m) {
  let s = ESTADO.get(m.id);
  if (!s) {
    const t = agora();
    s = { leque: t + 60 + sorte(80), coice: t, teia: t, brasa: t, rasante: t + 40 + sorte(60), feitico: t + 60 + sorte(80),
          tridente: t + 40 + sorte(60), puxao: t, picada: t, escudo: t + 20 + sorte(60), escudoAte: 0, tontoAte: 0, avisoTeia: 0 };
    ESTADO.set(m.id, s);
  }
  return s;
}

// ------------------------------------------------------------------ Centauro: flechas em leque + coice
function atirar(m, tipo, destino, vel, angulo, tag) {
  const dim = m.dimension;
  const olho = safe(() => m.getHeadLocation()) ?? meio(m);
  const v = sub(destino, olho);
  const dir0 = flat(v);
  const saida = add(olho, { x: dir0.x * 0.9, y: -0.1, z: dir0.z * 0.9 });
  const h = Math.hypot(v.x, v.z);
  const t = h / vel;
  const dy = v.y + 0.5 * 0.05 * t * t; // compensa a queda
  const dir = rotY(norm({ x: v.x, y: dy, z: v.z }), angulo);
  const p = safe(() => dim.spawnEntity(tipo, saida));
  if (!p) return;
  safe(() => p.addTag(tag));
  safe(() => {
    const pc = /** @type {any} */ (p.getComponent('minecraft:projectile'));
    pc.owner = m;
    pc.shoot({ x: dir.x * vel, y: dir.y * vel, z: dir.z * vel }, { uncertainty: 0 });
  });
  system.runTimeout(() => { if (valid(p)) p.remove(); }, 100);
}

function centauro(m, s) {
  const t = agora();
  const a = alvo(m, 18);
  if (!a) return;
  const dim = m.dimension;
  // coice: se chegar muito perto
  if (!s.coiceEm && a.d < 2.4 && t >= s.coice) {
    s.coiceEm = t + 10;
    somMob(m, 'grito', 1, 1.1);
    particle(dim, 'minecraft:villager_angry', add(m.location, { x: 0, y: 2.4, z: 0 }));
  }
  if (s.coiceEm && t >= s.coiceEm) {
    s.coiceEm = 0; s.coice = t + 100;
    golpe(m);
    const b = alvo(m, 3.3);
    if (b) {
      hurt(b.p, 3, m);
      safe(() => b.p.applyKnockback({ x: flat(sub(b.p.location, m.location)).x * 1.7, z: flat(sub(b.p.location, m.location)).z * 1.7 }, 0.5));
      sound(dim, 'mob.irongolem.throw', b.p.location, 1, 0.8);
      avisar(b.p, 'coice', '§6O Centauro te deu um coice!');
    }
  }
  // três flechas em leque
  if (!s.lequeEm && t >= s.leque && a.d >= 4 && a.d <= 16 && aVista(dim, safe(() => m.getHeadLocation()) ?? meio(m), meio(a.p))) {
    s.lequeEm = t + 16; s.lequeAlvo = a.p;
    somMob(m, 'grito', 0.9, 0.9);
    for (let i = 0; i < 3; i++) particle(dim, 'minecraft:crop_growth_emitter', add(m.location, { x: 0, y: 2 + i * 0.3, z: 0 }));
  }
  if (s.lequeEm && t >= s.lequeEm) {
    s.lequeEm = 0; s.leque = t + 140 + sorte(60);
    const p = s.lequeAlvo;
    if (valid(p)) {
      for (const ang of [-0.17, 0, 0.17]) atirar(m, 'minecraft:arrow', meio(p), 1.6, ang, 'olimpo_flecha_mob');
      sound(dim, 'random.bow', m.location, 1, 0.8);
    }
  }
}

// ------------------------------------------------------------------ Aracne: teia
const TEIAS = new Map();
function prenderNaTeia(p) {
  const dim = p.dimension;
  const pe = { x: Math.floor(p.location.x), y: Math.floor(p.location.y), z: Math.floor(p.location.z) };
  const b = safe(() => dim.getBlock(pe));
  if (!b || safe(() => b.typeId) !== 'minecraft:air') return false;
  safe(() => b.setType('minecraft:cobweb'));
  const k = `${dim.id}:${pe.x},${pe.y},${pe.z}`;
  TEIAS.set(k, true);
  system.runTimeout(() => {
    TEIAS.delete(k);
    const bb = safe(() => dim.getBlock(pe));
    if (bb && safe(() => bb.typeId) === 'minecraft:cobweb') safe(() => bb.setType('minecraft:air'));
  }, 60);
  return true;
}

function aracne(m, s) {
  // aviso: chia quando a teia está pronta e tem gente perto
  const t = agora();
  if (t < s.teia || t < s.avisoTeia) return;
  const a = alvo(m, 5);
  if (!a) return;
  s.avisoTeia = t + 100;
  somMob(m, 'grito');
  particle(m.dimension, 'minecraft:white_smoke_particle', add(m.location, { x: 0, y: 1.2, z: 0 }));
}

// ------------------------------------------------------------------ Autômato: corpo em brasa
function automato(m, s) {
  const t = agora();
  const a = alvo(m, 6);
  if (!a) return;
  const dim = m.dimension;
  // brilha em brasa quando tem gente perto (é o aviso)
  if (t % 10 < 5) {
    particle(dim, 'minecraft:basic_flame_particle', add(m.location, { x: (Math.random() - 0.5) * 0.6, y: 0.6 + Math.random() * 1.2, z: (Math.random() - 0.5) * 0.6 }));
    particle(dim, 'minecraft:lava_particle', add(m.location, { x: 0, y: 1.6, z: 0 }));
  }
  if (a.d < 1.8 && t >= s.brasa) {
    s.brasa = t + 40;
    safe(() => a.p.setOnFire(3, true));
    sound(dim, 'mob.blaze.shoot', a.p.location, 0.6, 1.4);
    avisar(a.p, 'brasa', '§6O Autômato está em brasa! Não fique colado nele!');
  }
}

// ------------------------------------------------------------------ Harpia: rasante e roubo
function harpia(m, s) {
  const t = agora();
  const a = alvo(m, 14);
  if (!a) return;
  const dim = m.dimension;
  if (!s.rasanteEm && t >= s.rasante && m.location.y - a.p.location.y >= 1.5 && aVista(dim, meio(m), meio(a.p))) {
    s.rasanteEm = t + 12; s.rasanteAlvo = a.p;
    somMob(m, 'grito', 1.2);
  }
  if (s.rasanteEm && t >= s.rasanteEm) {
    s.rasanteEm = 0; s.rasante = t + 120 + sorte(60);
    const p = s.rasanteAlvo;
    if (valid(p)) {
      const d = norm(sub(meio(p), m.location));
      safe(() => { m.clearVelocity(); m.applyImpulse({ x: d.x * 1.1, y: d.y * 1.1, z: d.z * 1.1 }); });
      golpe(m);
    }
  }
}

function harpiaRouba(m, p) {
  if (safe(() => m.getDynamicProperty('olimpo:roubo'))) return;
  if (Math.random() >= 0.3) return;
  const eq = /** @type {any} */ (safe(() => p.getComponent('minecraft:equippable')));
  const item = safe(() => eq.getEquipment(EquipmentSlot.Mainhand));
  if (!item || !safe(() => item.getComponent('minecraft:food'))) return;
  const nome = item.localizationKey;
  safe(() => {
    if (item.amount > 1) { item.amount -= 1; eq.setEquipment(EquipmentSlot.Mainhand, item); }
    else eq.setEquipment(EquipmentSlot.Mainhand, undefined);
  });
  safe(() => m.setDynamicProperty('olimpo:roubo', item.typeId));
  somMob(m, 'asas', 1, 1.1);
  safe(() => p.onScreenDisplay.setActionBar({ rawtext: [{ text: '§eA Harpia roubou ' }, { translate: nome }, { text: '§e! Mate ela para pegar de volta.' }] }));
  // foge para o alto
  const d = flat(sub(m.location, p.location));
  safe(() => { m.clearVelocity(); m.applyImpulse({ x: d.x * 0.7, y: 0.8, z: d.z * 0.7 }); });
}

// ------------------------------------------------------------------ Feiticeira: feitiço de Circe
function feiticeira(m, s) {
  const t = agora();
  const dim = m.dimension;
  if (!s.feiticoEm) {
    if (t < s.feitico) return;
    const a = alvo(m, 10);
    if (!a || !aVista(dim, safe(() => m.getHeadLocation()) ?? meio(m), meio(a.p))) return;
    s.feiticoEm = t + 25; s.feiticoAlvo = a.p;
    somMob(m, 'feitico');
    safe(() => a.p.onScreenDisplay.setActionBar('§5A Feiticeira de Circe está lançando um feitiço! Fuja da vista dela!'));
    return;
  }
  // partículas enquanto prepara
  particle(dim, 'minecraft:witchspell_emitter', add(m.location, { x: 0, y: 2.1, z: 0 }));
  if (t < s.feiticoEm) return;
  s.feiticoEm = 0; s.feitico = t + 240 + sorte(80);
  golpe(m);
  const p = s.feiticoAlvo;
  if (!valid(p)) return;
  const d = len(sub(p.location, m.location));
  if (d > 12 || !aVista(dim, safe(() => m.getHeadLocation()) ?? meio(m), meio(p))) {
    safe(() => p.onScreenDisplay.setActionBar('§7Ufa! Você escapou do feitiço.'));
    return;
  }
  eff(p, 'slowness', 100, 1);
  eff(p, 'weakness', 100, 0);
  sound(dim, 'mob.pig.say', p.location, 1, 0.9);
  system.runTimeout(() => { if (valid(p)) sound(p.dimension, 'mob.pig.say', p.location, 1, 1.1); }, 12);
  for (let i = 0; i < 6; i++) particle(dim, 'minecraft:heart_particle', add(p.location, { x: (Math.random() - 0.5), y: 1 + Math.random(), z: (Math.random() - 0.5) }));
  titulo(p, '§dOinc!', { fadeInDuration: 5, stayDuration: 30, fadeOutDuration: 10, subtitle: '§dVocê virou um porco por 5 segundos!' });
}

// ------------------------------------------------------------------ Tritão: tridente + puxão
function tritao(m, s) {
  const t = agora();
  const dim = m.dimension;
  if (!s.tridenteEm) {
    if (t < s.tridente) return;
    const a = alvo(m, 16);
    if (!a || a.d < 5 || !aVista(dim, safe(() => m.getHeadLocation()) ?? meio(m), meio(a.p))) return;
    s.tridenteEm = t + 15; s.tridenteAlvo = a.p;
    somMob(m, 'concha');
    particle(dim, 'minecraft:water_splash_particle', add(m.location, { x: 0, y: 2, z: 0 }));
    return;
  }
  if (t < s.tridenteEm) return;
  s.tridenteEm = 0; s.tridente = t + 120 + sorte(60);
  const p = s.tridenteAlvo;
  if (!valid(p) || len(sub(p.location, m.location)) > 20) return;
  golpe(m);
  atirar(m, 'minecraft:thrown_trident', meio(p), 1.8, 0, 'olimpo_tridente');
  sound(dim, 'item.trident.throw', m.location, 1, 1);
}

// ------------------------------------------------------------------ Ciclope: arremesso de pedra pela mão
const TAG_PEDRA = 'olimpo_pedra_mao';
const GRAVIDADE_PEDRA = 0.04; // igual ao projétil olimpo:pedra (BP)
const VEL_PEDRA = 1.3;        // blocos por tique na horizontal
let lancandoPedra = 0;

/** O Ciclope abaixa, arranca a pedra do chão, ergue por cima da cabeça e joga (a pedra aparece na mão dele). */
function arremessarPedra(b) {
  if (movOcupado(b)) return; // no meio de outro movimento (combo, pisão, tonto...): não joga desta vez
  acao(b, 'arremesso');
  system.runTimeout(() => { if (valid(b)) safe(() => b.setProperty('olimpo:pedra_na_mao', true)); }, QUADROS.pegaPedra);
  system.runTimeout(() => {
    if (!valid(b)) return;
    safe(() => b.setProperty('olimpo:pedra_na_mao', false));
    if (ultima(b) !== 'arremesso') return; // o arremesso foi cortado (levou o tranco): a pedra cai da mão
    somMob(b, 'arremesso', 1.3);
    safe(() => soltarPedra(b));
  }, QUADROS.soltaPedra);
}

/** A pedra sai da mão erguida e faz um arco (com a queda compensada) até o alvo. */
function soltarPedra(b) {
  const dim = b.dimension;
  let alvo = safe(() => b.target);
  if (!valid(alvo)) {
    let md = 24;
    for (const p of safe(() => dim.getPlayers({ location: b.location, maxDistance: 24 })) ?? []) {
      const d = len(sub(p.location, b.location));
      if (d < md) { md = d; alvo = p; }
    }
  }
  if (!valid(alvo)) return;
  const frente = flat(sub(alvo.location, b.location));
  const esquerda = { x: frente.z, y: 0, z: -frente.x };
  const cabeca = safe(() => b.getHeadLocation()) ?? add(b.location, { x: 0, y: 3.4, z: 0 });
  const saida = add(cabeca, { x: frente.x * 0.6 + esquerda.x * 0.7, y: 0.9, z: frente.z * 0.6 + esquerda.z * 0.7 });
  const v = sub(meio(alvo), saida);
  const h = Math.hypot(v.x, v.z);
  const t = Math.max(1, h / VEL_PEDRA);
  const vy = Math.max(-1.5, Math.min(1.5, (v.y + 0.5 * GRAVIDADE_PEDRA * t * t) / t));
  const dir = flat(v);
  lancandoPedra++;
  let p;
  try { p = safe(() => dim.spawnEntity('olimpo:pedra', saida)); } finally { lancandoPedra--; }
  if (!p) return;
  safe(() => p.addTag(TAG_PEDRA));
  safe(() => {
    const pc = /** @type {any} */ (p.getComponent('minecraft:projectile'));
    pc.owner = b;
    pc.shoot({ x: dir.x * VEL_PEDRA, y: vy, z: dir.z * VEL_PEDRA }, { uncertainty: 0 });
  });
  system.runTimeout(() => { if (valid(p)) p.remove(); }, 100);
}

// ------------------------------------------------------------------ Hoplita: escudo (e alguns com espada de poder)
const AURA = { fogo: 'minecraft:basic_flame_particle', gelo: 'minecraft:snowflake_particle', raio: 'minecraft:electric_spark_particle', veneno: 'minecraft:villager_happy' };
function espadaDoHoplita(m) { const v = safe(() => m.getDynamicProperty('olimpo:espada')); return typeof v === 'string' && AURA[v] ? v : undefined; }

world.afterEvents.entitySpawn.subscribe((ev) => {
  const m = ev.entity;
  if (ev.cause === 'Loaded') return;
  const tid = safe(() => m.typeId);
  if (tid === 'olimpo:pedra') {
    if (lancandoPedra > 0 || safe(() => m.hasTag(TAG_PEDRA))) return; // a que saiu da mão do Ciclope
    // o jogo atira a pedra do olho do Ciclope: ela some e o Ciclope faz o arremesso de verdade (pega, ergue e joga)
    const dono = safe(() => m.getComponent('minecraft:projectile')?.owner);
    if (safe(() => dono.typeId) !== 'olimpo:ciclope' || !valid(dono)) return;
    safe(() => m.remove());
    arremessarPedra(dono);
    return;
  }
  if (tid === 'minecraft:small_fireball' || tid === 'minecraft:fireball') {
    // Fúria / Alma Penada atirando fogo: só a animação (o som de fogo o jogo já toca)
    const dono = safe(() => m.getComponent('minecraft:projectile')?.owner);
    if (valid(dono) && safe(() => dono.typeId.startsWith('olimpo:'))) golpe(dono, false);
    return;
  }
  if (safe(() => m.typeId) !== 'olimpo:hoplita') return;
  if (Math.random() < 0.1) safe(() => m.setDynamicProperty('olimpo:espada', PODERES_ESPADA[sorte(PODERES_ESPADA.length)]));
});

function hoplita(m, s) {
  const t = agora();
  const poder = espadaDoHoplita(m);
  if (poder) particle(m.dimension, AURA[poder], add(m.location, { x: (Math.random() - 0.5) * 0.8, y: 0.4 + Math.random() * 1.5, z: (Math.random() - 0.5) * 0.8 }));
  if (t < s.escudo || t < s.tontoAte || emGolpeForte(m)) return;
  const a = alvo(m, 6);
  if (!a) return;
  s.escudoAte = t + 50; s.escudo = t + 160 + sorte(80);
  sound(m.dimension, 'mob.olimpo.combate.escudo', m.location, 1, 0.95 + Math.random() * 0.1);
  particle(m.dimension, 'minecraft:critical_hit_emitter', add(m.location, { x: 0, y: 1.2, z: 0 }));
  eff(m, 'slowness', 50, 1, false);
}

const PODER = {
  'olimpo:hoplita': hoplita, 'olimpo:centauro': centauro, 'olimpo:aracne': aracne, 'olimpo:automato': automato,
  'olimpo:harpia': harpia, 'olimpo:feiticeira': feiticeira, 'olimpo:tritao': tritao,
};

system.runInterval(() => {
  const vistos = new Set();
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    for (const m of safe(() => p.dimension.getEntities({ location: p.location, maxDistance: 40, families: ['monster'] })) ?? []) {
      if (vistos.has(m.id)) continue;
      vistos.add(m.id);
      const f = PODER[safe(() => m.typeId)];
      if (f) safe(() => f(m, E(m)));
    }
  }
}, 5);

// ------------------------------------------------------------------ golpes (o que acontece quando o monstro acerta)
world.afterEvents.entityHurt.subscribe((ev) => {
  const p = ev.hurtEntity;
  if (safe(() => p.typeId) !== PLAYER) return;
  const m = ev.damageSource.damagingEntity;
  const mid = safe(() => m && m.typeId);
  if (!mid || !mid.startsWith('olimpo:')) return;
  const corpo = ev.damageSource.cause === EntityDamageCause.entityAttack;
  const t = agora();
  if (mid === 'olimpo:salamandra' && corpo) {
    safe(() => p.setOnFire(3, true));
    avisar(p, 'salamandra', '§6A Salamandra de Lava queima! Água ou poção de resistência ao fogo ajudam.', 400);
    return;
  }
  if (mid === 'olimpo:aracne' && corpo) {
    const s = E(m);
    if (t < s.teia) return;
    s.teia = t + 200;
    eff(p, 'poison', 60, 0);
    if (prenderNaTeia(p)) avisar(p, 'teia', '§7Você ficou preso na teia da Aracne!', 40);
  } else if (mid === 'olimpo:hoplita' && corpo) {
    const poder = espadaDoHoplita(m);
    if (poder) aplicarPoderEspada(poder, p, m);
  } else if (mid === 'olimpo:sombra' && corpo) {
    eff(p, 'darkness', 80, 0);
    eff(p, 'weakness', 80, 0);
    avisar(p, 'sombra', '§8O toque do Hades escurece sua visão!');
  } else if (mid === 'olimpo:harpia' && corpo) {
    harpiaRouba(m, p);
  } else if (mid === 'olimpo:filhote_hidra' && corpo) {
    const s = E(m);
    if (t < s.picada) return;
    s.picada = t + 80;
    eff(p, 'poison', 60, 0);
  } else if (mid === 'olimpo:tritao' && corpo) {
    const s = E(m);
    if (t < s.puxao || !safe(() => p.isInWater)) return;
    s.puxao = t + 60;
    const d = flat(sub(m.location, p.location));
    safe(() => p.applyKnockback({ x: d.x * 0.4, z: d.z * 0.4 }, -0.6));
    avisar(p, 'puxao', '§3O Tritão te puxa para o fundo!');
  }
});

// tridente do Tritão: dano médio, e some quando bate (ninguém pega ele)
world.beforeEvents.entityHurt.subscribe((ev) => {
  const proj = ev.damageSource.damagingProjectile;
  if (proj && safe(() => proj.hasTag('olimpo_tridente'))) ev.damage = Math.min(ev.damage, 5);
  // escudo do Hoplita
  const h = ev.hurtEntity;
  if (safe(() => h.typeId) !== 'olimpo:hoplita') return;
  const s = ESTADO.get(h.id);
  if (!s || agora() >= s.escudoAte) return;
  const c = ev.damageSource.cause;
  if (c !== EntityDamageCause.entityAttack && c !== EntityDamageCause.projectile) return;
  const quem = ev.damageSource.damagingEntity;
  if (!quem) return;
  const frente = flat(h.getViewDirection());
  const deOnde = flat(sub(quem.location, h.location));
  if (dot(frente, deOnde) < 0.35) return; // pelo lado ou por trás passa
  const eq = /** @type {any} */ (safe(() => quem.getComponent('minecraft:equippable')));
  const arma = safe(() => eq.getEquipment(EquipmentSlot.Mainhand)?.typeId) ?? '';
  if (c === EntityDamageCause.entityAttack && (arma.endsWith('_axe') || arma === 'olimpo:machado_duplo' || /^olimpo:arena_(machado|machadinha)_/.test(arma) || quebraDefesa(quem))) {
    // machado (ou o 3º golpe do combo, golpe para cima e pancada no chão) quebra a defesa e deixa o Hoplita tonto
    s.escudoAte = 0; s.tontoAte = agora() + 60;
    system.run(() => {
      sound(h.dimension, 'mob.olimpo.combate.quebra', h.location, 1.1, 0.95 + Math.random() * 0.1);
      eff(h, 'slowness', 60, 3, false);
      if (quem.typeId === PLAYER) avisar(/** @type {any} */ (quem), 'escudo_quebrou', '§aVocê quebrou a defesa do Hoplita!', 60);
    });
    return;
  }
  ev.cancel = true;
  system.run(() => {
    somMob(h, 'escudo');
    particle(h.dimension, 'minecraft:critical_hit_emitter', add(h.location, { x: 0, y: 1.2, z: 0 }));
    if (safe(() => quem.typeId) === PLAYER) avisar(/** @type {any} */ (quem), 'escudo', '§7O Hoplita bloqueou com o escudo! Bata por trás, use um machado ou o 3º golpe do combo.');
  });
});

for (const sinal of ['projectileHitBlock', 'projectileHitEntity']) {
  /** @type {any} */ (world.afterEvents)[sinal].subscribe((ev) => {
    const pr = ev.projectile;
    if (!safe(() => pr.hasTag('olimpo_tridente') || pr.hasTag('olimpo_flecha_mob'))) return;
    system.runTimeout(() => { if (valid(pr)) pr.remove(); }, 2);
  });
}

// estilhaços do Autômato: a explosão deixa lento
world.beforeEvents.explosion.subscribe((ev) => {
  const src = ev.source;
  if (!src || safe(() => src.typeId) !== 'olimpo:automato') return;
  const loc = { ...src.location };
  const dim = ev.dimension;
  system.run(() => {
    for (const p of safe(() => dim.getPlayers({ location: loc, maxDistance: 5 })) ?? []) {
      if (criativo(p)) continue;
      eff(p, 'slowness', 80, 1);
      avisar(p, 'estilhaco', '§6Os estilhaços quentes do Autômato te deixaram lento!', 40);
    }
  });
});

// ------------------------------------------------------------------ mortes
world.afterEvents.entityDie.subscribe((ev) => {
  const m = ev.deadEntity;
  const id = safe(() => m.typeId);
  if (!id || !id.startsWith('olimpo:')) return;
  const loc = safe(() => ({ ...m.location }));
  const dim = safe(() => m.dimension);
  ESTADO.delete(m.id);
  if (!loc || !dim) return;
  if (id === 'olimpo:hoplita') {
    // Hoplita armado: 8% de chance de deixar a espada (só se um jogador matou)
    const poder = espadaDoHoplita(m);
    const matador = ev.damageSource.damagingEntity;
    if (poder && safe(() => matador && matador.typeId) === PLAYER && Math.random() < 0.08) safe(() => dim.spawnItem(new ItemStack('olimpo:espada_' + poder, 1), loc));
  } else if (id === 'olimpo:harpia') {
    const roubo = safe(() => m.getDynamicProperty('olimpo:roubo'));
    if (typeof roubo === 'string') safe(() => dim.spawnItem(new ItemStack(roubo, 1), loc));
  } else if (id === 'olimpo:filhote_hidra') {
    // corta um, nascem dois (os pequenos não se dividem)
    if (safe(() => m.hasTag('olimpo_pequeno')) || Math.random() >= 0.4) return;
    for (const dx of [-0.4, 0.4]) {
      const f = safe(() => dim.spawnEntity('olimpo:filhote_hidra', add(loc, { x: dx, y: 0.2, z: 0 }), { spawnEvent: 'olimpo:virar_pequeno' }));
      if (f) safe(() => f.addTag('olimpo_pequeno'));
    }
    sound(dim, 'mob.olimpo.filhote_hidra.divide', loc, 1, 1);
    particle(dim, 'minecraft:villager_angry', add(loc, { x: 0, y: 0.8, z: 0 }));
    for (const p of safe(() => dim.getPlayers({ location: loc, maxDistance: 12 })) ?? []) avisar(p, 'divide', '§2Corta um, nascem dois! (igual à Hidra)', 200);
  } else if (id === 'olimpo:salamandra') {
    // grande vira duas médias, média vira duas pequenas (como o cubo de magma)
    const v = Number(safe(() => m.getComponent('minecraft:variant')?.value) ?? 0);
    const filho = v >= 4 ? 'olimpo:virar_media' : v === 2 ? 'olimpo:virar_pequena' : undefined;
    if (!filho) return;
    for (const dx of [-0.35, 0.35]) safe(() => dim.spawnEntity('olimpo:salamandra', add(loc, { x: dx, y: 0.2, z: 0 }), { spawnEvent: filho }));
    particle(dim, 'minecraft:lava_particle', add(loc, { x: 0, y: 0.5, z: 0 }));
  }
});

world.afterEvents.entityRemove.subscribe((ev) => { ESTADO.delete(ev.removedEntityId); });
