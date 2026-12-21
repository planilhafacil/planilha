// Lendas do Olimpo — armaduras dos deuses (Zeus, Poseidon, Ares, Atena, Hermes, Ártemis, Apolo e Hades).
// - Cada jogador só veste a armadura do deus da sua graça (a de Hades qualquer um veste).
// - Como pegar: 4 peças de Adamante vestidas + a sua relíquia, tocando no Altar do Olimpo
//   (Hades: as peças vêm nos baús dos covis, em covis_jogo.js).
// - Com as 4 peças: Resistência I (igual ao Adamante), um poder único e a relíquia turbinada (em main.js).
// - Voo: graça de Hermes (bem rápido, 20 s de energia), armadura de Hermes (sem limite, mais rápido),
//   armadura de Zeus (15 s de energia) e graça de Apolo (de dia, sem limite). Recarrega no chão.
// - Força do lugar: cada graça fica forte num lugar ou hora (Poseidon na água, Apolo de dia, Ártemis de noite,
//   Zeus no alto ou na chuva, Ares em batalha, Atena com escudo, Hades no escuro); a armadura completa tira o limite.
//   Apolo sem o sol perde tudo (sem poderes, sem relíquia, Fraqueza e +25% de dano).
// - Zeus, Poseidon e Hades (os Três Grandes) não saem no sorteio: a graça, a armadura e a arma deles
//   se conquistam vencendo o deus no altar dele.
import { world, system, ItemStack, EquipmentSlot, EntityDamageCause, InputButton, ButtonState } from '@minecraft/server';

import { temSandalias, puloDuplo, pousoMacio, penas } from './sandalias.js';
import { aoVoar } from './movimentos.js';

const PLAYER = 'minecraft:player';
const KEY_GRACA = 'olimpo:graca';
export const DEUSES_ARMADURA = ['zeus', 'poseidon', 'ares', 'atena', 'hermes', 'artemis', 'apolo', 'hades'];
export const NOME_DEUS = { zeus: 'Zeus', poseidon: 'Poseidon', ares: 'Ares', atena: 'Atena', hermes: 'Hermes', artemis: 'Ártemis', apolo: 'Apolo', hades: 'Hades' };
const COR = { zeus: '§e', poseidon: '§b', ares: '§c', atena: '§7', hermes: '§a', artemis: '§d', apolo: '§6', hades: '§5' };
const PECAS = ['capacete', 'peitoral', 'calcas', 'botas'];
export const TRES_GRANDES = new Set(['zeus', 'poseidon', 'hades']);
/** As armas dos 5 deuses do sorteio (os Três Grandes têm as deles: Raio Mestre, Tridente e Bidente). */
export const ARMA_DO_DEUS = { ares: 'olimpo:espada_ares', atena: 'olimpo:lanca_atena', hermes: 'olimpo:caduceu_hermes', artemis: 'olimpo:arco_artemis', apolo: 'olimpo:lira_apolo' };
export const NOME_ARMA = { ares: 'Espada de Ares', atena: 'Lança de Atena', hermes: 'Caduceu de Hermes', artemis: 'Arco de Prata de Ártemis', apolo: 'Lira de Apolo' };
/** Adamantes que o altar pede para forjar a arma do seu deus */
export const PRECO_ARMA = 5;
const ADAMANTE = 'olimpo:adamante';
const SLOTS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
const RE_PECA = /^olimpo:(capacete|peitoral|calcas|botas)_(zeus|poseidon|ares|atena|hermes|artemis|apolo|hades)$/;
export const PODER_ARMADURA = {
  zeus: 'Pele de Trovão: quem te bate pode levar um choque; ao pousar de uma queda alta, solta uma descarga. Voa 15 s (pule e aperte PULAR de novo no ar, segurando).',
  poseidon: 'Fúria das Marés: na água ou na chuva fica rápido e bate 30% mais forte; com pouca vida, solta uma onda sozinho.',
  ares: 'Sede de Batalha: cada monstro derrotado soma força (até Força III); com pouca vida, bate ainda mais forte.',
  atena: 'Escudo da Sabedoria: defesa perfeita 2x mais fácil e devolve o dobro do dano; às vezes bloqueia flechas de frente.',
  hermes: 'Pés Alados: Velocidade IV, esquiva com metade da recarga, sem dano de queda e voo ainda mais rápido.',
  artemis: 'Olhar da Caçadora: flechas 50% mais fortes; de longe (mais de 20 blocos), dano dobrado.',
  apolo: 'Luz do Sol: de dia você se cura aos poucos; mortos-vivos que chegam perto pegam fogo.',
  hades: 'Senhor dos Mortos: não queima no fogo nem na lava, cada golpe rouba um pouco de vida e você fica sempre forte, até no sol.',
};
export const RELIQUIA_TURBINADA = {
  zeus: 'tempestade de 3 raios', poseidon: 'onda 2x mais longe e mais forte e Prisão de Água de 12 blocos', ares: 'Fúria de 20 s com Força III',
  atena: '8 corações extras e protege os amigos perto', hermes: 'disparada 2x mais longe e 3 s sem levar dano',
  artemis: '5 flechas por tiro', apolo: 'a luz também queima os monstros em volta',
  hades: 'Toque da Morte até 12 blocos e mais forte; Exército com 5 guerreiros',
};
export const VOO = {
  graca_hermes: { vel: 1.0, energia: 0, cor: '§a', nome: 'Voo de Hermes', rastro: 'minecraft:villager_happy' },
  hermes: { vel: 1.3, energia: 0, cor: '§a', nome: 'Voo de Hermes', rastro: 'minecraft:villager_happy' },
  zeus: { vel: 0.6, energia: 300, cor: '§e', nome: 'Voo de Zeus', rastro: 'minecraft:critical_hit_emitter' },
  apolo: { vel: 0.8, energia: 0, cor: '§6', nome: 'Voo de Apolo', rastro: 'minecraft:basic_flame_particle' },
  // Sandálias Aladas (qualquer jogador, quando não tem um voo melhor): 5 s, mais fraco, e enche mais devagar no chão
  sandalias: { vel: 0.5, energia: 100, recarga: 2, cor: '§f', nome: 'Asas', segundos: true },
};
/** Força do lugar: cada graça fica forte num lugar ou hora; a armadura completa do mesmo deus tira o limite. */
export const FORCA_LUGAR = {
  zeus: { onde: 'no alto do céu (acima da altura 100) ou na chuva', ganha: 'Força, Velocidade e o raio recarrega 2x mais rápido', armadura: 'fica sempre como se estivesse no céu' },
  poseidon: { onde: 'encostado na água ou na chuva (e mais 10 s depois de sair)', ganha: 'nada muito rápido, Força, Resistência e Regeneração', armadura: 'o poder da água vale em todo lugar' },
  ares: { onde: 'em batalha (bateu ou apanhou nos últimos 10 s)', ganha: 'Força II e Velocidade', armadura: 'fica sempre em batalha' },
  atena: { onde: 'com escudo na mão', ganha: 'leva 40% menos dano e empurra quem bate', armadura: 'vale mesmo sem escudo' },
  hermes: { onde: 'no ar', ganha: 'voa sem limite e bem rápido', armadura: 'voa ainda mais rápido e Velocidade IV' },
  artemis: { onde: 'de noite', ganha: 'fica mais rápida e as flechas batem 30% mais forte', armadura: 'fica sempre como de noite' },
  apolo: { onde: 'de dia, no sol', ganha: 'Força II, Resistência, Regeneração, voo sem limite, não queima no fogo e flechas de sol', armadura: 'guarda o sol: de noite fica igual ao dia',
    fraco: 'De noite (e no Nether, no Submundo e no End) perde tudo: sem poderes, sem relíquia, com Fraqueza e leva 25% mais dano.' },
  hades: { onde: 'no escuro (de noite, debaixo da terra, no Nether, no Submundo e no End)', ganha: 'Força e Resistência', armadura: 'fica sempre forte, até no sol' },
};

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
/** Põe o efeito sem rebaixar um mais forte que já esteja ativo. */
function efMin(e, id, ticks, amplifier = 0) {
  const ja = safe(() => e.getEffect(id));
  if (ja && ja.amplifier > amplifier && ja.duration > 2) return;
  eff(e, id, ticks, amplifier);
}
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function hp(e) { return /** @type {any} */ (safe(() => e.getComponent('minecraft:health'))); }
function vida(e) { return hp(e)?.currentValue ?? 20; }
function curar(e, n) { const h = hp(e); if (h && h.currentValue > 0 && h.currentValue < h.effectiveMax) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n))); }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
function setEquip(p, slot, it) { return safe(() => { /** @type {any} */ (p.getComponent('minecraft:equippable')).setEquipment(slot, it); return true; }); }
function ehJogador(e) { return safe(() => e.typeId) === PLAYER; }
function graca(p) { const g = safe(() => p.getDynamicProperty(KEY_GRACA)); return typeof g === 'string' ? g : undefined; }
const agora = () => system.currentTick;
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function monstrosPerto(dim, loc, r, familia = 'monster') {
  return safe(() => dim.getEntities({ location: loc, maxDistance: r, families: [familia] })) ?? [];
}

/** @type {Map<string, any>} */
const EST = new Map();
function E(p) {
  let s = EST.get(p.id);
  if (!s) { s = { antes: undefined, avisoEm: -999, choqueProx: 0, descargaProx: 0, pico: undefined, ondaProx: 0, aresN: 0, aresAte: 0, voando: false, energia: -1, vooTipo: undefined, voouAte: 0, altarEm: -999, barraEm: 0, ventoEm: 0, aguaAte: -1, batalhaAte: -1, forte: undefined, forteAvisoEm: -999, semSolAvisoEm: -999 }; EST.set(p.id, s); }
  return s;
}
world.afterEvents.playerLeave.subscribe((ev) => { EST.delete(ev.playerId); });

// ------------------------------------------------------------------ consultas
/** Deus de uma peça ('olimpo:capacete_zeus' -> 'zeus'). */
export function deusDaPeca(id) { const m = RE_PECA.exec(id ?? ''); return m ? m[2] : undefined; }
/** Deus da armadura completa que o jogador veste (as 4 peças do mesmo deus), ou undefined. */
export function conjuntoDeus(p) {
  if (!p || !ehJogador(p)) return undefined;
  let d;
  for (let i = 0; i < 4; i++) {
    const m = RE_PECA.exec(equip(p, SLOTS[i])?.typeId ?? '');
    if (!m || m[1] !== PECAS[i] || (d && m[2] !== d)) return undefined;
    d = m[2];
  }
  return d;
}
/** A relíquia fica turbinada quando o jogador veste a armadura completa do mesmo deus. */
export function turbinada(p, g) { return !!g && conjuntoDeus(p) === g; }

// clima (a API estável não tem "está chovendo?"; guardamos o que o evento conta)
const CHUVA = new Map();
world.afterEvents.weatherChange.subscribe((ev) => { CHUVA.set(String(ev.dimension).replace('minecraft:', ''), String(ev.newWeather) !== 'Clear'); });
/** Na água ou na chuva (Poseidon fica mais forte; o Tridente bate 2x). */
export function molhado(p) {
  if (safe(() => p.isInWater)) return true;
  const d = String(safe(() => p.dimension.id) ?? '').replace('minecraft:', '');
  return d === 'overworld' && CHUVA.get('overworld') === true;
}
// céu temporário: os poderes supremos de Apolo (dia), Ártemis e Hades (noite) trocam o céu por 10 s.
// O Minecraft só tem um céu: muda para o mundo todo. Volta para a hora certa no fim (mesmo dia: a contagem de
// dias dos covis não muda).
const CEU = { tipo: undefined, ate: 0, real: 0, inicio: 0 };
export function ceuTemporario(tipo, ticks) {
  const t = agora();
  const abs = safe(() => world.getAbsoluteTime());
  if (abs === undefined) return;
  if (!CEU.tipo) { CEU.real = abs; CEU.inicio = t; }
  CEU.tipo = tipo;
  CEU.ate = Math.max(CEU.ate, t + ticks);
  const base = abs - (((abs % 24000) + 24000) % 24000);
  safe(() => world.setAbsoluteTime(base + (tipo === 'dia' ? 6000 : 18000)));
}
/** Hora de verdade (sem o céu temporário). */
export function horaReal() {
  if (CEU.tipo) return (((CEU.real + agora() - CEU.inicio) % 24000) + 24000) % 24000;
  return safe(() => world.getTimeOfDay()) ?? 6000;
}
export function ceuAgora() { return CEU.tipo; }
system.runInterval(() => {
  if (!CEU.tipo || agora() < CEU.ate) return;
  safe(() => world.setAbsoluteTime(CEU.real + (agora() - CEU.inicio)));
  CEU.tipo = undefined; CEU.ate = 0;
}, 5);
function diaPelaHora(h) { return h < 12500 || h > 23500; }
// Apolo: o sol dele (céu de dia) conta; a noite dos outros não tira o sol dele
function ehDia(p) {
  const d = String(safe(() => p.dimension.id) ?? '').replace('minecraft:', '');
  if (d !== 'overworld') return false;
  if (CEU.tipo === 'dia') return true;
  return diaPelaHora(horaReal());
}
function dimId(p) { return String(safe(() => p.dimension.id) ?? '').replace('minecraft:', ''); }
function chovendo(p) { return dimId(p) === 'overworld' && CHUVA.get('overworld') === true; }
function deNoite(p) {
  if (dimId(p) !== 'overworld') return false;
  if (CEU.tipo) return CEU.tipo === 'noite';
  return !diaPelaHora(horaReal());
}
function noEscuro(p) {
  if (dimId(p) !== 'overworld') return true;   // Nether, Submundo, End
  if (CEU.tipo === 'noite' || (!CEU.tipo && !diaPelaHora(horaReal()))) return true;   // noite
  const l = p.location;
  return l.y < 56 && safe(() => p.dimension.getSkyLightLevel({ x: l.x, y: l.y + 1, z: l.z })) === 0;   // debaixo da terra
}
function temEscudo(p) {
  for (const sl of [EquipmentSlot.Offhand, EquipmentSlot.Mainhand]) {
    const id = equip(p, sl)?.typeId;
    if (id === 'minecraft:shield' || id === 'olimpo:egide' || id?.startsWith('olimpo:arena_escudo_')) return true;
  }
  return false;
}
/** A graça está no lugar ou na hora de força? (a armadura completa do mesmo deus tira o limite) */
export function forcaDoLugar(p) {
  const g = graca(p);
  if (!g || !FORCA_LUGAR[g] || g === 'hermes') return false;
  if (conjuntoDeus(p) === g) return true;
  const s = E(p);
  switch (g) {
    case 'zeus': return (safe(() => p.location.y) ?? 0) > 100 || chovendo(p);
    case 'poseidon': return molhado(p) || agora() <= s.aguaAte;
    case 'ares': return agora() <= s.batalhaAte;
    case 'atena': return temEscudo(p);
    case 'artemis': return deNoite(p);
    case 'apolo': return ehDia(p);
    case 'hades': return noEscuro(p);
  }
  return false;
}
/** Bateu ou apanhou nos últimos 10 s. */
export function emBatalha(p) { return agora() <= E(p).batalhaAte; }
/** Apolo sem o sol (de noite ou fora do mundo normal, sem a armadura): perde tudo e fica fraco. */
export function apoloSemSol(p) { return graca(p) === 'apolo' && !forcaDoLugar(p); }

// ------------------------------------------------------------------ regra: só a armadura do deus da sua graça
function choquinho(p) {
  const h = add(p.location, { x: 0, y: 1.2, z: 0 });
  particle(p.dimension, 'minecraft:critical_hit_emitter', h);
  sound(p.dimension, 'ambient.weather.lightning.impact', p.location, 0.25, 1.9);
}
function conferirPecas(p) {
  const g = graca(p);
  const s = E(p);
  for (let i = 0; i < 4; i++) {
    const it = equip(p, SLOTS[i]);
    const d = deusDaPeca(it?.typeId);
    if (!d || d === g) continue;
    if (!setEquip(p, SLOTS[i], undefined)) continue;
    let sobra = it;
    const inv = safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container);
    if (inv) { try { sobra = inv.addItem(it); } catch (e) { sobra = it; } }
    if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location));
    choquinho(p);
    if (agora() - s.avisoEm > 60) {
      s.avisoEm = agora();
      actionbar(p, `§cA armadura de ${NOME_DEUS[d]} só aceita filhos de ${NOME_DEUS[d]}!`);
      safe(() => p.sendMessage(`§cA armadura de ${NOME_DEUS[d]} só aceita filhos de ${NOME_DEUS[d]}.${g && NOME_DEUS[g] ? ` §7Você tem a graça de ${NOME_DEUS[g]}: a sua é a Armadura de ${NOME_DEUS[g]}.` : ''}`));
    }
  }
}

// ------------------------------------------------------------------ poderes da armadura completa
function descargaZeus(p) {
  const dim = p.dimension;
  for (const m of monstrosPerto(dim, p.location, 4.5)) {
    safe(() => m.applyDamage(5, { cause: EntityDamageCause.lightning, damagingEntity: p }));
    const d = { x: m.location.x - p.location.x, z: m.location.z - p.location.z };
    const n = Math.hypot(d.x, d.z) || 1;
    safe(() => m.applyKnockback({ x: (d.x / n) * 0.8, z: (d.z / n) * 0.8 }, 0.3));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    particle(dim, 'minecraft:critical_hit_emitter', add(p.location, { x: Math.cos(a) * 2, y: 0.3, z: Math.sin(a) * 2 }));
  }
  sound(dim, 'ambient.weather.lightning.impact', p.location, 0.5, 1.4);
}
function choqueEm(alvo, p) {
  safe(() => alvo.applyDamage(4, { cause: EntityDamageCause.lightning, damagingEntity: p }));
  const h = add(alvo.location, { x: 0, y: 1, z: 0 });
  for (let i = 0; i < 3; i++) particle(alvo.dimension, 'minecraft:critical_hit_emitter', h);
  sound(alvo.dimension, 'ambient.weather.lightning.impact', alvo.location, 0.4, 1.7);
}
function ondaPoseidon(p) {
  const dim = p.dimension;
  for (const m of monstrosPerto(dim, p.location, 6)) {
    const d = { x: m.location.x - p.location.x, z: m.location.z - p.location.z };
    const n = Math.hypot(d.x, d.z) || 1;
    safe(() => m.applyKnockback({ x: (d.x / n) * 2.2, z: (d.z / n) * 2.2 }, 0.5));
    safe(() => m.applyDamage(3, { cause: EntityDamageCause.entityAttack, damagingEntity: p }));
  }
  for (let r = 1; r <= 5; r++) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      particle(dim, 'minecraft:water_splash_particle', add(p.location, { x: Math.cos(a) * r, y: 0.4, z: Math.sin(a) * r }));
    }
  }
  sound(dim, 'random.splash', p.location, 1, 0.8);
  actionbar(p, '§bFúria das Marés! Uma onda empurrou os monstros.');
}

function passivos(p, d, t, n) {
  const s = E(p);
  eff(p, 'resistance', 30, 0);   // igual ao Adamante
  if (d === 'hades') eff(p, 'fire_resistance', 30, 0);
  if (d === 'hermes') eff(p, 'speed', 30, 3);   // Velocidade IV
  if (d === 'poseidon') {
    if (molhado(p)) {
      eff(p, 'speed', 30, 0);
      if (safe(() => p.isInWater)) eff(p, 'dolphins_grace', 30, 0);
    }
    if (vida(p) <= 6 && t >= s.ondaProx) { s.ondaProx = t + 600; ondaPoseidon(p); }
  }
  if (d === 'apolo') {
    if (n % 12 === 0 && ehDia(p)) curar(p, 1);
    if (n % 8 === 0) for (const m of monstrosPerto(p.dimension, p.location, 4, 'undead')) safe(() => m.setOnFire(4, true));
  }
  if (d === 'zeus') {   // descarga ao pousar de uma queda alta
    const y = p.location.y;
    if (!safe(() => p.isOnGround)) s.pico = Math.max(s.pico ?? y, y);
    else {
      if (s.pico !== undefined && s.pico - y >= 4 && t >= s.descargaProx) { s.descargaProx = t + 60; descargaZeus(p); }
      s.pico = undefined;
    }
  }
}

// ------------------------------------------------------------------ força do lugar (graças)
const AVISO_FORTE = {
  zeus: '§eForça do Céu! §fForça, Velocidade e raio mais rápido.',
  poseidon: '§bForça da Água! §fNado rápido, Força, Resistência e Regeneração.',
  artemis: '§dA lua apareceu: Força da Lua! §fMais rápida e flechas mais fortes.',
  apolo: '§6☀ O sol está com você! §fForça II, Resistência, Regeneração, voo e não queima.',
  hades: '§5Força das Sombras! §fForça e Resistência no escuro.',
};
function forcaGraca(p, g, t, n) {
  const s = E(p);
  if (g === 'poseidon' && molhado(p)) s.aguaAte = t + 200;
  const forte = forcaDoLugar(p);
  if (forte !== s.forte) {
    const antes = s.forte;
    s.forte = forte;
    if (antes !== undefined) {
      if (g === 'apolo') {
        if (forte) { actionbar(p, AVISO_FORTE.apolo); safe(() => p.sendMessage('§6☀ O sol voltou! Seus poderes de Apolo estão de volta.')); sound(p.dimension, 'random.levelup', p.location, 0.6, 1.4); }
        else {
          actionbar(p, '§8☾ Sem o sol... você está fraco.');
          safe(() => p.sendMessage('§8☾ Sem o sol, a graça de Apolo some: sem poderes, sem relíquia, com Fraqueza e levando mais dano. §7A Armadura de Apolo guarda o sol (de noite fica igual ao dia).'));
          sound(p.dimension, 'mob.olimpo.combate.tonto', p.location, 0.5, 0.8);
        }
      } else if (forte && AVISO_FORTE[g] && t - s.forteAvisoEm > 400) { s.forteAvisoEm = t; actionbar(p, AVISO_FORTE[g]); }
    }
  }
  if (g === 'apolo' && !forte) { eff(p, 'weakness', 30, 0); return; }
  if (!forte) return;
  switch (g) {
    case 'zeus': efMin(p, 'strength', 30, 0); efMin(p, 'speed', 30, 0); break;
    case 'poseidon':
      efMin(p, 'strength', 30, 0); efMin(p, 'resistance', 30, 0);
      if (safe(() => p.isInWater)) efMin(p, 'dolphins_grace', 30, 0);
      if (n % 8 === 0) curar(p, 1);
      break;
    case 'ares': efMin(p, 'strength', 30, 1); efMin(p, 'speed', 30, 0); break;
    case 'artemis': efMin(p, 'speed', 30, 0); break;
    case 'apolo': efMin(p, 'strength', 30, 1); efMin(p, 'resistance', 30, 0); efMin(p, 'fire_resistance', 30, 0); if (n % 8 === 0) curar(p, 1); break;
    case 'hades': efMin(p, 'strength', 30, 0); efMin(p, 'resistance', 30, 0); break;
  }
}

let ciclo = 0;
system.runInterval(() => {
  const t = agora();
  const n = ++ciclo;
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    conferirPecas(p);
    const d = conjuntoDeus(p);
    const s = E(p);
    if (d !== s.antes) {
      s.antes = d;
      if (d) {
        actionbar(p, `${COR[d]}§lArmadura de ${NOME_DEUS[d]} completa!`);
        safe(() => p.sendMessage(`${COR[d]}§lArmadura de ${NOME_DEUS[d]}: §r§f${PODER_ARMADURA[d]}${RELIQUIA_TURBINADA[d] ? `\n§6Relíquia turbinada: §f${RELIQUIA_TURBINADA[d]} e recarga 30% mais rápida.` : ''}${FORCA_LUGAR[d]?.armadura ? `\n§6Graça sem limite: §f${FORCA_LUGAR[d].armadura}.` : ''}`));
      }
    }
    if (d) passivos(p, d, t, n);
    const g = graca(p);
    if (g) forcaGraca(p, g, t, n);
    if (s.aresAte < t) s.aresN = 0;
  }
}, 5);

// ------------------------------------------------------------------ dano
world.beforeEvents.entityHurt.subscribe((ev) => {
  const alvo = ev.hurtEntity;
  const src = ev.damageSource;
  const causa = src.cause;
  if (ehJogador(alvo)) {
    const d = conjuntoDeus(alvo);
    const s = E(alvo);
    const ga = graca(alvo);
    if (ga === 'apolo' && causa !== EntityDamageCause.void && !forcaDoLugar(alvo)) ev.damage *= 1.25;   // sem o sol: vulnerável
    if (ga === 'atena' && causa !== EntityDamageCause.void && forcaDoLugar(alvo)) ev.damage *= 0.6;     // escudo na mão (ou a armadura)
    if (causa === EntityDamageCause.fall && temSandalias(alvo)) { ev.cancel = true; system.run(() => pousoMacio(alvo)); return; }
    if (causa === EntityDamageCause.fall && (d === 'hermes' || d === 'zeus' || agora() <= s.voouAte)) { ev.cancel = true; return; }
    if (d === 'atena' && causa === EntityDamageCause.projectile && Math.random() < 0.3) {
      const de = src.damagingProjectile?.location ?? src.damagingEntity?.location;
      const v = safe(() => alvo.getViewDirection());
      if (de && v) {
        const k = { x: de.x - alvo.location.x, z: de.z - alvo.location.z };
        const n = Math.hypot(k.x, k.z) || 1;
        if ((v.x * k.x + v.z * k.z) / (n * (Math.hypot(v.x, v.z) || 1)) > 0.3) {
          ev.cancel = true;
          system.run(() => { sound(alvo.dimension, 'item.shield.block', alvo.location, 1, 1.1); actionbar(alvo, '§7Escudo da Sabedoria: flecha bloqueada!'); });
          return;
        }
      }
    }
  }
  const quem = src.damagingEntity;
  if (!quem || !ehJogador(quem) || quem === alvo) return;
  if (causa === EntityDamageCause.projectile && graca(quem) === 'artemis' && forcaDoLugar(quem)) ev.damage *= 1.3;   // Força da Lua
  const d = conjuntoDeus(quem);
  if (!d) return;
  if (d === 'poseidon' && molhado(quem)) ev.damage *= 1.3;
  if (d === 'ares' && vida(quem) <= 8) ev.damage *= 1.3;
  if (d === 'artemis' && causa === EntityDamageCause.projectile) ev.damage *= dist(quem.location, alvo.location) > 20 ? 2 : 1.5;
});

world.afterEvents.entityHurt.subscribe((ev) => {
  const alvo = ev.hurtEntity;
  const quem = ev.damageSource.damagingEntity;
  const t = agora();
  // em batalha: bateu ou apanhou de alguém (Força do Ares dura 10 s)
  if (quem && valid(quem) && quem.id !== alvo.id) {
    if (ehJogador(quem)) E(quem).batalhaAte = t + 200;
    if (ehJogador(alvo)) E(alvo).batalhaAte = t + 200;
  }
  // Zeus: quem te bate pode levar um choque
  if (quem && valid(quem) && valid(alvo) && ehJogador(alvo) && quem.id !== alvo.id && conjuntoDeus(alvo) === 'zeus') {
    const s = E(alvo);
    if (t >= s.choqueProx && Math.random() < 0.25) { s.choqueProx = t + 40; choqueEm(quem, alvo); }
  }
  // Hades: cada golpe rouba um pouco de vida
  if (quem && valid(quem) && ehJogador(quem) && alvo.id !== quem.id && ev.damageSource.cause === EntityDamageCause.entityAttack && conjuntoDeus(quem) === 'hades') {
    curar(quem, Math.max(0.5, ev.damage * 0.2));
  }
});

// Ares: cada monstro derrotado soma força
world.afterEvents.entityDie.subscribe((ev) => {
  const k = ev.damageSource.damagingEntity;
  if (!k || !valid(k) || !ehJogador(k) || conjuntoDeus(k) !== 'ares') return;
  const morto = ev.deadEntity;
  if (safe(() => morto.typeId) === PLAYER) return;
  if (safe(() => morto.matches({ families: ['monster'] })) === false) return;
  const s = E(k);
  const t = agora();
  s.aresN = Math.min(3, (s.aresAte >= t ? s.aresN : 0) + 1);
  s.aresAte = t + 200;
  eff(k, 'strength', 200, s.aresN - 1, true);
  actionbar(k, `§cSede de Batalha: Força ${'I'.repeat(s.aresN)}!`);
});

// ------------------------------------------------------------------ voo (graça de Hermes, armaduras de Hermes e de Zeus)
function tipoDeVoo(p) {
  const d = conjuntoDeus(p);
  if (d === 'hermes' || d === 'zeus') return d;
  const g = graca(p);
  if (g === 'hermes') return 'graca_hermes';
  if (g === 'apolo' && forcaDoLugar(p)) return 'apolo';
  if (temSandalias(p)) return 'sandalias';
  return undefined;
}
// começa: pular e apertar PULAR de novo no ar (como no criativo); continua enquanto segura
world.afterEvents.playerButtonInput.subscribe((ev) => {
  if (ev.button !== InputButton.Jump || ev.newButtonState !== ButtonState.Pressed) return;
  const p = ev.player;
  if (safe(() => p.isOnGround) || safe(() => p.isInWater) || safe(() => p.isGliding) || safe(() => p.isFlying)) return;
  const tipo = tipoDeVoo(p);
  const s = E(p);
  if (!tipo) {
    if (graca(p) === 'apolo' && agora() - s.semSolAvisoEm > 100) { s.semSolAvisoEm = agora(); actionbar(p, '§8☾ Sem o sol, Apolo não voa.'); }
    return;
  }
  if (s.vooTipo !== tipo) { s.vooTipo = tipo; s.energia = VOO[tipo].energia; }
  // sandálias: o primeiro toque no ar é o pulo duplo; continuando a segurar (ou no toque seguinte) ele voa
  s.vooEm = 0;
  if (tipo === 'sandalias' && !s.voando) { s.vooEm = agora() + 8; s.planar = false; puloDuplo(p); }
  s.voando = true;
});

function barra(v, max) {
  const n = Math.round((v / max) * 10);
  return '▮'.repeat(n) + '§8' + '▮'.repeat(10 - n);
}
/** quanto falta de voo, em segundos (só nas sandálias) */
function segundos(V, energia) { return V.segundos ? ` §f${(energia / 20).toFixed(1).replace('.', ',')} s` : ''; }
system.runInterval(() => {
  const t = agora();
  for (const p of world.getAllPlayers()) {
    const s = EST.get(p.id);
    if (!s || s.vooTipo === undefined) continue;
    if (!s.voando && (s.energia < 0 || s.energia >= (VOO[s.vooTipo]?.energia ?? 0))) continue;   // parado no chão e cheio
    if (!valid(p)) continue;
    const tipo = tipoDeVoo(p);
    if (tipo !== s.vooTipo) {
      const voava = s.voando && !(safe(() => p.isOnGround));
      s.vooTipo = tipo; s.energia = tipo ? VOO[tipo].energia : -1;
      if (!tipo) {
        s.voando = false;
        if (voava) { eff(p, 'slow_falling', 200, 0); s.voouAte = t + 400; }   // perdeu o voo no ar (ex.: Apolo quando o sol se põe): desce devagar
        continue;
      }
    }
    const V = VOO[tipo];
    const chao = safe(() => p.isOnGround) || safe(() => p.isInWater);
    if (chao) {
      s.voando = false;
      if (V.energia && s.energia < V.energia) {
        s.energia = Math.min(V.energia, s.energia + (V.recarga ?? 8));
        if (t - s.barraEm >= 5) { s.barraEm = t; actionbar(p, `${V.cor}${V.nome}: ${barra(s.energia, V.energia)}${segundos(V, s.energia)} §7recarregando`); }
      }
      continue;
    }
    if (!s.voando || safe(() => p.isGliding) || safe(() => p.isFlying)) continue;
    s.voouAte = t + 60;
    const segura = safe(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed;
    const temEnergia = !V.energia || s.energia > 0;
    if (tipo === 'sandalias' && t < s.vooEm) continue;   // ainda subindo do pulo duplo
    if (segura && temEnergia) {
      if (tipo === 'sandalias' && !s.planar) { s.planar = true; aoVoar(p); }
      const v = safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
      safe(() => p.applyKnockback({ x: v.x * V.vel, z: v.z * V.vel }, v.y * V.vel + 0.06));
      if (V.energia && !safe(() => p.hasTag('olimpo_voo_livre'))) s.energia--;   // na Chuva de Raios de Zeus o voo não cansa
      if (V.rastro) { if (t % 2 === 0) particle(p.dimension, V.rastro, add(p.location, { x: -v.x, y: 0.3, z: -v.z })); }
      else if (t % 3 === 0) penas(p, 1, 0.7);
      if (t - s.ventoEm >= (V.rastro ? 12 : 6)) { s.ventoEm = t; sound(p.dimension, V.rastro ? 'mob.olimpo.combate.mergulho' : 'mob.olimpo.armas.asinha', p.location, V.rastro ? 0.35 : 0.6, V.rastro ? 1.2 : 0.95 + Math.random() * 0.1); }
      if (t - s.barraEm >= 5) {
        s.barraEm = t;
        actionbar(p, V.energia && !safe(() => p.hasTag('olimpo_voo_livre')) ? `${V.cor}${V.nome}: ${barra(s.energia, V.energia)}${segundos(V, s.energia)}` : `${V.cor}${V.nome}: §fsem limite`);
      }
    } else if (tipo !== 'sandalias' || s.planar) {   // só o pulo duplo, sem voar: cai normal
      eff(p, 'slow_falling', 6, 0);   // soltou (ou acabou a energia): plana até o chão
      if (V.energia && s.energia <= 0 && t - s.barraEm >= 20) { s.barraEm = t; actionbar(p, `${V.cor}${V.nome}: §cacabou a energia! §7Pouse para recarregar.`); }
    }
  }
}, 1);

// ------------------------------------------------------------------ altar: Adamante + relíquia vira a armadura do seu deus
/** Toque no Altar do Olimpo segurando a sua relíquia, com as 4 peças de Adamante vestidas. */
export function transformarArmadura(p, item) {
  if (!valid(p) || !item) return false;
  const s = E(p);
  const t = agora();
  if (t - s.altarEm < 10) return true;   // o toque pode chegar duas vezes (bloco e item)
  s.altarEm = t;
  const tipo = String(item.typeId).replace('olimpo:reliquia_', '');
  const g = graca(p);
  if (tipo !== g) { actionbar(p, '§cEsta relíquia não responde a você.'); return false; }
  if (TRES_GRANDES.has(g)) {
    actionbar(p, `§6A Armadura de ${NOME_DEUS[g]} não nasce do Adamante.`);
    safe(() => p.sendMessage(`§6A Armadura de ${NOME_DEUS[g]} é dos Três Grandes: §fvença ${NOME_DEUS[g]} no altar dele. Cada vitória dá um Selo, que vira uma peça (ou a arma).`));
    return false;
  }
  // já veste a armadura completa do seu deus: os Adamantes da mochila viram a arma do deus
  if (conjuntoDeus(p) === g && ARMA_DO_DEUS[g]) return forjarArma(p, g);
  const faltam = [];
  for (let i = 0; i < 4; i++) if (equip(p, SLOTS[i])?.typeId !== `olimpo:${PECAS[i]}_adamante`) faltam.push(['Capacete', 'Peitoral', 'Calças', 'Botas'][i]);
  if (faltam.length) {
    actionbar(p, `§6Vista as 4 peças de Adamante para receber a Armadura de ${NOME_DEUS[g]}.`);
    safe(() => p.sendMessage(`§6Para ganhar a §fArmadura de ${NOME_DEUS[g]}§6: vista as 4 peças de Adamante e toque no altar segurando a sua relíquia. §7Falta vestir: ${faltam.join(', ')} de Adamante.`));
    return false;
  }
  for (let i = 0; i < 4; i++) {
    const velho = equip(p, SLOTS[i]);
    const novo = safe(() => new ItemStack(`olimpo:${PECAS[i]}_${g}`, 1));
    if (!novo) continue;
    const ench = safe(() => /** @type {any} */ (velho.getComponent('minecraft:enchantable')).getEnchantments()) ?? [];
    if (ench.length) safe(() => /** @type {any} */ (novo.getComponent('minecraft:enchantable')).addEnchantments(ench));
    safe(() => novo.setLore([`§7Só os filhos de ${NOME_DEUS[g]} podem usar`]));
    setEquip(p, SLOTS[i], novo);
  }
  const dim = p.dimension;
  sound(dim, 'ambient.weather.thunder', p.location, 0.8, 1.2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particle(dim, 'minecraft:villager_happy', add(p.location, { x: Math.cos(a) * 1.3, y: 0.2 + (i % 4) * 0.5, z: Math.sin(a) * 1.3 }));
  }
  safe(() => p.onScreenDisplay.setTitle(`${COR[g]}§lArmadura de ${NOME_DEUS[g]}`, { subtitle: '§fos deuses abençoaram o seu Adamante', stayDuration: 60, fadeInDuration: 5, fadeOutDuration: 10 }));
  return true;
}

// ------------------------------------------------------------------ altar: armadura do deus + relíquia + 5 Adamantes = a arma do deus
function mochila(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
function contarItem(p, id) {
  const c = mochila(p);
  let n = 0;
  if (c) for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it && it.typeId === id) n += it.amount; }
  return n;
}
function gastarItem(p, id, n) {
  const c = mochila(p);
  if (!c) return;
  for (let i = 0; i < c.size && n > 0; i++) {
    const it = safe(() => c.getItem(i));
    if (!it || it.typeId !== id) continue;
    const tira = Math.min(n, it.amount);
    n -= tira;
    if (tira >= it.amount) safe(() => c.setItem(i, undefined));
    else { it.amount -= tira; safe(() => c.setItem(i, it)); }
  }
}
/** Com a armadura completa do seu deus, a relíquia na mão e 5 Adamantes na mochila: o altar forja a arma do deus. */
export function forjarArma(p, g) {
  const nome = NOME_ARMA[g];
  const tem = contarItem(p, ADAMANTE);
  if (tem < PRECO_ARMA) {
    actionbar(p, `§6Traga ${PRECO_ARMA} Adamantes para receber a ${nome}. §7(você tem ${tem})`);
    safe(() => p.sendMessage(`§6A §f${nome}§6 nasce de ${PRECO_ARMA} Adamantes: §fvista a armadura de ${NOME_DEUS[g]}, segure a sua relíquia e toque no altar com os Adamantes na mochila. §7Você tem ${tem}.`));
    return false;
  }
  const arma = safe(() => new ItemStack(ARMA_DO_DEUS[g], 1));
  if (!arma) return false;
  gastarItem(p, ADAMANTE, PRECO_ARMA);
  safe(() => arma.setLore([`§7Arma de ${NOME_DEUS[g]}`, `§7O poder (usar) é só dos filhos de ${NOME_DEUS[g]}`]));
  const c = mochila(p);
  const sobra = c ? safe(() => c.addItem(arma)) : arma;
  if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location));
  const dim = p.dimension;
  sound(dim, 'ambient.weather.thunder', p.location, 0.8, 1.2);
  sound(dim, 'random.anvil_use', p.location, 0.7, 0.8);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    particle(dim, 'minecraft:villager_happy', add(p.location, { x: Math.cos(a) * 1.3, y: 0.2 + (i % 5) * 0.45, z: Math.sin(a) * 1.3 }));
  }
  safe(() => p.onScreenDisplay.setTitle(`${COR[g]}§l${nome}`, { subtitle: '§fos deuses forjaram a sua arma', stayDuration: 60, fadeInDuration: 5, fadeOutDuration: 10 }));
  return true;
}
