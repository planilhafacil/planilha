// Lendas do Olimpo — combate novo (só com os monstros gregos e os chefões; zumbis, esqueletos etc. continuam normais).
// Jogador:
//   - esquiva: 2 toques rápidos no agachar andando (um pulinho para o lado e um instante sem levar dano);
//   - combo de 3 golpes: o 3º é forte, empurra, treme a tela e quebra a defesa;
//   - defesa perfeita: com escudo, agachar bem na hora do golpe -> o monstro fica tonto e leva o dano;
//   - golpe para cima: bater agachado joga o monstro para cima;
//   - pancada no chão: bater caindo de um pulo -> estrondo que acerta todo mundo em volta.
// Monstros:
//   - avisam antes do golpe forte (grito, faísca e aviso na tela);
//   - os ágeis desviam; os de escudo bloqueiam (Hoplita fica em mobs.js; aqui o Guerreiro do Tártaro e o Autômato);
//   - os chefões fazem combos de 3 golpes e investidas.
import { world, system, EntityDamageCause, EquipmentSlot, GameMode, InputButton } from '@minecraft/server';
import { golpe, somMob } from './fisica.js';
import { conjuntoDeus } from './armaduras_deuses.js';
import { marcarGolpe, aoBalancar, aoMergulho, aoImpacto, aoEsquivar, aoDefender } from './movimentos.js'; // movimentos do jogador (Parte 3)
import { acao } from './movchefes.js'; // movimentos dos chefões dos covis (Parte 4)
import { emitir } from './eventos.js'; // avisos para as Missões dos deuses

const PLAYER = 'minecraft:player';
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => norm({ x: a.x, y: 0, z: a.z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const agora = () => system.currentTick;
const sorte = (n) => Math.floor(Math.random() * n);
/** @template T @param {() => T} f @returns {T | undefined} */
function safe(f) { try { return f(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = true) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function criativo(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
function isPlayer(e) { return safe(() => e.typeId) === PLAYER; }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
/** som do combate (feito por código, gen/sons.py) */
function som(dim, ev, loc, volume = 1, pitch = 1) { sound(dim, 'mob.olimpo.combate.' + ev, loc, volume, pitch * (0.94 + Math.random() * 0.12)); }

/** mensagem na tela sem repetir demais (por jogador e tipo) */
const AVISOU = new Map();
function avisar(p, tipo, texto, intervalo = 160) {
  const k = p.id + ':' + tipo;
  if ((AVISOU.get(k) ?? -1e9) > agora()) return;
  AVISOU.set(k, agora() + intervalo);
  safe(() => p.onScreenDisplay.setActionBar(texto));
}
function nomeDe(m) {
  const id = safe(() => m.typeId) ?? '';
  return NOMES[id] ?? 'O monstro';
}
const NOMES = {
  'olimpo:hoplita': 'O Hoplita', 'olimpo:automato': 'O Autômato', 'olimpo:guerreiro_tartaro': 'O Guerreiro do Tártaro', 'olimpo:sombra': 'A Sombra',
  'olimpo:satiro': 'O Sátiro', 'olimpo:satiro_bruto': 'O Sátiro Bruto', 'olimpo:satiro_morto': 'O Sátiro Amaldiçoado', 'olimpo:tritao': 'O Tritão',
  'olimpo:aracne': 'A Aracne', 'olimpo:harpia': 'A Harpia', 'olimpo:filhote_hidra': 'O Filhote de Hidra', 'olimpo:javali': 'O Javali',
  'olimpo:javali_morto': 'O Javali Amaldiçoado', 'olimpo:salamandra': 'A Salamandra', 'olimpo:centauro': 'O Centauro', 'olimpo:feiticeira': 'A Feiticeira',
  'olimpo:minotauro': 'O Minotauro', 'olimpo:medusa': 'A Medusa', 'olimpo:hidra': 'A Hidra', 'olimpo:ciclope': 'O Ciclope',
  'olimpo:cerbero': 'O Cérbero', 'olimpo:hades': 'Hades', 'olimpo:cronos': 'Cronos',
};

// ------------------------------------------------------------------ quem faz o quê
/** golpe forte avisado dos monstros comuns: dano e alcance */
export const GOLPE_FORTE = {
  'olimpo:hoplita': { dano: 7, alcance: 3.2 }, 'olimpo:automato': { dano: 8, alcance: 3.2 }, 'olimpo:guerreiro_tartaro': { dano: 7, alcance: 3.2 },
  'olimpo:sombra': { dano: 10, alcance: 3.4 }, 'olimpo:satiro': { dano: 6, alcance: 3.0 }, 'olimpo:satiro_bruto': { dano: 12, alcance: 3.4 },
  'olimpo:satiro_morto': { dano: 8, alcance: 3.0 }, 'olimpo:tritao': { dano: 7, alcance: 3.2 }, 'olimpo:aracne': { dano: 6, alcance: 3.0 },
  'olimpo:harpia': { dano: 6, alcance: 3.0 }, 'olimpo:filhote_hidra': { dano: 5, alcance: 2.8 }, 'olimpo:javali': { dano: 10, alcance: 3.2 },
  'olimpo:javali_morto': { dano: 10, alcance: 3.2 }, 'olimpo:salamandra': { dano: 6, alcance: 2.8 },
};
/** só atacam forte quando já estão brigando (os outros são sempre bravos) */
const SO_NA_BRIGA = new Set(['olimpo:satiro', 'olimpo:satiro_morto']);
/** desviam de golpes normais */
export const AGEIS = new Set(['olimpo:sombra', 'olimpo:satiro', 'olimpo:harpia', 'olimpo:aracne', 'olimpo:centauro', 'olimpo:feiticeira']);
/** erguem a guarda de vez em quando (o Hoplita tem a dele em mobs.js) */
export const GUARDA = new Set(['olimpo:guerreiro_tartaro', 'olimpo:automato']);
/** chefões: combo de 3 golpes (dano de cada golpe e alcance) e investida */
export const CHEFOES = {
  'olimpo:minotauro': { dano: [7, 7, 12], alcance: 4.5, investida: false },
  'olimpo:medusa': { dano: [5, 5, 9], alcance: 4.2, investida: false },
  'olimpo:hidra': { dano: [6, 6, 10], alcance: 5.5, investida: false },
  'olimpo:ciclope': { dano: [7, 7, 12], alcance: 5.5, investida: true },
  'olimpo:cerbero': { dano: [7, 7, 12], alcance: 5.0, investida: true },
  'olimpo:hades': { dano: [7, 7, 12], alcance: 4.5, investida: false }, // de longe ele some e aparece atrás
  'olimpo:cronos': { dano: [9, 9, 15], alcance: 7.0, investida: false }, // de longe ele joga a areia do tempo
};
const AMIGOS = /^olimpo:(cerberinho|cerbero_amigo|pegaso|grifo|hipocampo|pedaco|pedra|filhote_ceto|ceto_montaria|tridente_voador|bolha|filhote_aguia|aguia_montaria|raio_voador|povo_\w+|trirreme|argo|barquinho|navio_pirata|caribdis)$/;
const ESCUDOS = new Set(['minecraft:shield', 'olimpo:egide', ...['bronze', 'ferro', 'campea', 'lendaria'].map((n) => 'olimpo:arena_escudo_' + n)]);
const GREGO = (e) => { const id = safe(() => e.typeId) ?? ''; return id.startsWith('olimpo:') && !AMIGOS.test(id); };

export const TEMPOS = {
  janelaToques: 8,     // 2 mudanças no agachar até 0,4 s = esquiva
  esquivaRecarga: 24,
  esquivaInvulneravel: 8,
  janelaDefesa: 8,     // agachou até 0,4 s antes do golpe = defesa perfeita
  janelaCombo: 30,     // 1,5 s entre um golpe e outro
  cimaRecarga: 30,
  pancadaRecarga: 60,
  aviso: 14,           // 0,7 s de aviso antes do golpe forte
  avisoChefe: 18,
  tonto: 50,
  tontoChefe: 30,
};

// ------------------------------------------------------------------ estado (só na memória)
/** @type {Map<string, any>} */
const JOG = new Map();
function J(p) {
  let s = JOG.get(p.id);
  if (!s) { s = { agacharEm: -1e9, mudancas: [], esquivaAte: 0, esquivaProx: 0, combo: { n: 0, ate: 0 }, cimaProx: 0, pancada: null, pancadaProx: 0, impactoEm: -1e9 }; JOG.set(p.id, s); }
  return s;
}
/** @type {Map<string, any>} */
const MOB = new Map();
function M(m) {
  let s = MOB.get(m.id);
  if (!s) {
    const t = agora();
    s = { forteProx: t + 40 + sorte(60), forte: null, tontoAte: 0, desvioProx: 0, guardaAte: 0, guardaProx: t + 30 + sorte(60), brigaAte: 0,
      comboProx: t + 80 + sorte(80), invProx: t + 200 + sorte(120), combo: null, investida: null, lancadoAte: 0 };
    MOB.set(m.id, s);
  }
  return s;
}
/** golpe do jogador que quebra defesa (3º do combo, para cima, pancada) — vale só no tick em que acontece */
const ESPECIAL = new Map();
/** dano que o próprio combate está aplicando (não conta como golpe normal) */
let aplicando = 0;

/** O golpe que o jogador está dando agora quebra a defesa (usado pelo escudo do Hoplita em mobs.js). */
export function quebraDefesa(p) {
  return aplicando > 0 || (!!p && ESPECIAL.get(p.id) === agora());
}
export function estaTonto(m) { return (MOB.get(m.id)?.tontoAte ?? 0) > agora(); }
/** O monstro está preparando ou dando o golpe forte (o Hoplita não ergue o escudo nessa hora). */
export function emGolpeForte(m) { return !!MOB.get(m.id)?.forte; }
/** O chefão está no combo ou na investida do combate (main.js não começa outro poder). */
export function chefeEmAtaque(b) {
  const s = MOB.get(b.id);
  if (!s) return false;
  // combo ou investida que ficou para trás (o jogador saiu de perto no meio e o passo parou de rodar):
  // acaba aqui, senão o chefão fica parado sem usar os poderes até o jogador voltar
  const t = agora();
  if (s.combo && t > s.combo.golpes[s.combo.golpes.length - 1] + 20) s.combo = null;
  if (s.investida && t > s.investida.preparo + 60) s.investida = null;
  return !!s.combo || !!s.investida;
}
/** main.js conta se o chefão está no meio de um poder dele (investida, sopro, pisão...). */
let ocupadoFora = (b) => false;
export function definirChefeOcupado(f) { ocupadoFora = f; }

function temEscudo(p) {
  const eq = /** @type {any} */ (safe(() => p.getComponent('minecraft:equippable')));
  if (!eq) return false;
  return [EquipmentSlot.Offhand, EquipmentSlot.Mainhand].some((s) => ESCUDOS.has(safe(() => eq.getEquipment(s)?.typeId) ?? ''));
}
function deFrente(quem, de, minimo = 0.2) {
  return dot(flat(safe(() => quem.getViewDirection()) ?? { x: 0, y: 0, z: 1 }), flat(sub(de.location, quem.location))) > minimo;
}
function montado(p) { return !!safe(() => p.getComponent('minecraft:riding')?.entityRidingOn); }
/** jogador travado (pedra da Medusa, tempo parado...): monstros não fazem golpe forte nele */
function travado(p) { return (safe(() => p.getEffect('slowness')?.amplifier) ?? 0) >= 9; }
/** monstro no meio de outro poder (preparando investida, pisão, tonto...) */
function ocupado(m) { return (safe(() => m.getEffect('slowness')?.amplifier) ?? 0) >= 9; }
function aVista(dim, de, para) {
  const v = sub(para, de);
  const d = len(v);
  if (d < 0.5) return true;
  return !safe(() => dim.getBlockFromRay(de, norm(v), { maxDistance: d - 0.3, includePassableBlocks: false, includeLiquidBlocks: false }));
}
function meio(e) { return add(e.location, { x: 0, y: 1, z: 0 }); }

/** O jogador defendeu na hora certa? (escudo na mão, agachou há pouco, monstro na frente) */
export function defesaPerfeita(p, m) {
  const s = J(p);
  const janela = TEMPOS.janelaDefesa * (conjuntoDeus(p) === 'atena' ? 2 : 1); // armadura de Atena: 2x mais fácil
  return temEscudo(p) && agora() - s.agacharEm <= janela && deFrente(p, m, 0.1);
}
/** Segurando o escudo (sem ser na hora): o golpe forte perde força. */
function segurandoEscudo(p, m) { return temEscudo(p) && !!safe(() => p.isSneaking) && deFrente(p, m, 0.1); }

/** Deixa o monstro tonto. */
function atordoar(m, ticks) {
  const s = M(m);
  s.tontoAte = agora() + ticks;
  s.forte = null; s.combo = null; s.investida = null;
  acao(m, 'tonto_curto'); // chefões dos covis: leva o tranco e cambaleia
  eff(m, 'slowness', ticks, 10, false);
  eff(m, 'weakness', ticks, 5, false);
  som(m.dimension, 'tonto', add(m.location, { x: 0, y: 2, z: 0 }), 0.9);
}

/** Defesa perfeita: o monstro fica tonto, leva o dano e é empurrado. */
function aparar(p, m, dano) {
  const dim = p.dimension;
  const grande = chefe(m);
  atordoar(m, grande ? TEMPOS.tontoChefe : TEMPOS.tonto);
  som(dim, 'defesa', meio(p), 1.2);
  particle(dim, 'minecraft:critical_hit_emitter', add(p.location, { x: 0, y: 1.2, z: 0 }));
  const d = flat(sub(m.location, p.location));
  aplicando++;
  const volta = Math.max(3, Math.min(grande ? 14 : 10, dano)) * (conjuntoDeus(p) === 'atena' ? 2 : 1); // Atena: devolve o dobro
  try { safe(() => m.applyDamage(volta, { cause: EntityDamageCause.entityAttack, damagingEntity: p })); } finally { aplicando--; }
  safe(() => m.applyImpulse({ x: d.x * (grande ? 0.15 : 0.7), y: grande ? 0.05 : 0.25, z: d.z * (grande ? 0.15 : 0.7) }));
  avisar(p, 'defesa', `§b§lDEFESA PERFEITA! §r§f${nomeDe(m)} ficou tonto. Ataque agora!`, 20);
  safe(() => aoDefender(p)); // firma atrás do escudo e aguenta o tranco
  emitir('defesa', p, m); // Missões: Atena conta as defesas perfeitas
}

// ------------------------------------------------------------------ jogador: esquiva (2 toques no agachar)
world.afterEvents.playerButtonInput.subscribe((ev) => {
  if (ev.button !== InputButton.Sneak) return;
  const p = ev.player;
  const s = J(p);
  const t = agora();
  if (String(ev.newButtonState) === 'Pressed') s.agacharEm = t;
  s.mudancas = s.mudancas.filter((x) => t - x <= TEMPOS.janelaToques);
  s.mudancas.push(t);
  if (s.mudancas.length < 2 || t < s.esquivaProx) return;
  if (criativo(p) || montado(p) || safe(() => p.isInWater || p.isGliding || p.isFlying || p.isSwimming)) return;
  const v = safe(() => p.getVelocity()) ?? { x: 0, y: 0, z: 0 };
  const andando = Math.hypot(v.x, v.z) > 0.05;
  const mv = safe(() => p.inputInfo.getMovementVector()) ?? { x: 0, y: 0 };
  if (!andando && Math.hypot(mv.x, mv.y) < 0.3) return;
  s.mudancas = [];
  esquivar(p, s, andando ? flat(v) : flat(safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 }));
});

function esquivar(p, s, d) {
  const t = agora();
  s.esquivaProx = t + TEMPOS.esquivaRecarga * (conjuntoDeus(p) === 'hermes' ? 0.5 : 1); // Hermes: metade da recarga
  s.esquivaAte = t + TEMPOS.esquivaInvulneravel;
  const noChao = !!safe(() => p.isOnGround);
  const F = noChao ? 1.6 : 0.9;
  safe(() => p.applyKnockback({ x: d.x * F, z: d.z * F }, noChao ? 0.12 : 0.05));
  safe(() => aoEsquivar(p, d)); // o corpo se joga para o lado da esquiva
  const dim = p.dimension;
  som(dim, 'esquiva', meio(p), 0.9);
  for (let i = 0; i < 4; i++) particle(dim, 'minecraft:basic_smoke_particle', add(p.location, { x: (Math.random() - 0.5) * 0.8, y: 0.2, z: (Math.random() - 0.5) * 0.8 }));
}

// ------------------------------------------------------------------ jogador: pancada no chão (bater caindo de um pulo)
/** @type {Set<any>} */
const CAINDO = new Set();
function alturaDoChao(p) {
  const l = p.location;
  const r = safe(() => p.dimension.getBlockFromRay({ x: l.x, y: l.y + 0.05, z: l.z }, { x: 0, y: -1, z: 0 }, { maxDistance: 30, includePassableBlocks: false, includeLiquidBlocks: true }));
  if (!r) return 30;
  return l.y - (r.block.y + 1);
}
function tentarPancada(p) {
  const s = J(p);
  const t = agora();
  if (s.pancada || t < s.pancadaProx || criativo(p) || montado(p)) return false;
  if (safe(() => p.isOnGround || p.isInWater || p.isGliding || p.isFlying || p.isSwimming || p.isClimbing)) return false;
  const v = safe(() => p.getVelocity()) ?? { x: 0, y: 0, z: 0 };
  if (v.y > -0.15) return false;
  const h = alturaDoChao(p);
  if (h < 1.0 || h > 20) return false;
  s.pancada = { desde: t, y0: p.location.y };
  s.pancadaProx = t + TEMPOS.pancadaRecarga;
  CAINDO.add(p);
  safe(() => p.applyKnockback({ x: v.x * 0.3, z: v.z * 0.3 }, -1.6));
  som(p.dimension, 'mergulho', meio(p), 0.9);
  safe(() => aoMergulho(p)); // ergue a arma com as duas mãos até o chão
  return true;
}
function impacto(p) {
  const s = J(p);
  const queda = Math.max(0, s.pancada.y0 - p.location.y);
  s.pancada = null;
  s.impactoEm = agora();
  safe(() => aoImpacto(p)); // crava a arma no chão com o corpo todo
  const dim = p.dimension;
  const raio = 3.5 + Math.min(2, queda * 0.25);
  const dano = 5 + Math.min(7, queda * 1.2);
  som(dim, 'pancada', p.location, 1.3);
  particle(dim, 'minecraft:large_explosion', p.location);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    particle(dim, 'minecraft:basic_smoke_particle', add(p.location, { x: Math.cos(a) * raio * 0.7, y: 0.2, z: Math.sin(a) * raio * 0.7 }));
  }
  safe(() => p.runCommand('camerashake add @s 0.4 0.35 positional'));
  let acertou = 0;
  for (const m of safe(() => dim.getEntities({ location: p.location, maxDistance: raio, excludeTypes: [PLAYER, 'minecraft:item', 'minecraft:xp_orb', 'minecraft:arrow'] })) ?? []) {
    if (!valid(m) || AMIGOS.test(m.typeId) || safe(() => m.getComponent('minecraft:tameable')?.isTamed)) continue;
    if (!safe(() => m.getComponent('minecraft:health'))) continue;
    const d = flat(sub(m.location, p.location));
    const grande = chefe(m);
    aplicando++;
    try { safe(() => m.applyDamage(dano, { cause: EntityDamageCause.entityAttack, damagingEntity: p })); } finally { aplicando--; }
    safe(() => m.applyImpulse({ x: d.x * (grande ? 0.1 : 0.8), y: grande ? 0.05 : 0.45, z: d.z * (grande ? 0.1 : 0.8) }));
    if (GREGO(m)) { const ms = M(m); ms.guardaAte = 0; if (!grande) ms.forte = null; }
    acertou++;
  }
  if (acertou) avisar(p, 'pancada', `§6§lPANCADA NO CHÃO! §r§facertou ${acertou}`, 20);
}
system.runInterval(() => {
  for (const p of [...CAINDO]) {
    const s = valid(p) ? J(p) : null;
    if (!s || !s.pancada) { CAINDO.delete(p); continue; }
    if (safe(() => p.isOnGround)) { CAINDO.delete(p); safe(() => impacto(p)); continue; }
    if (agora() - s.pancada.desde > 60 || safe(() => p.isInWater)) { s.pancada = null; CAINDO.delete(p); }
  }
}, 1);

world.afterEvents.playerSwingStart.subscribe((ev) => {
  const mergulhou = safe(() => tentarPancada(ev.player));
  // golpe do combo com a arma (a pancada no chão já tem o movimento dela)
  if (!mergulhou) safe(() => aoBalancar(ev.player, ev.heldItemStack, ev.swingSource));
});

// ------------------------------------------------------------------ dano: combo, para cima, defesa, desvio, guarda, esquiva
world.beforeEvents.entityHurt.subscribe((ev) => {
  const alvo = ev.hurtEntity;
  const src = ev.damageSource;
  const quem = src.damagingEntity;
  const causa = src.cause;
  const t = agora();
  const alvoJogador = isPlayer(alvo);

  // jogador levando dano
  if (alvoJogador) {
    const s = J(alvo);
    if (causa === EntityDamageCause.fall && (s.pancada || t - s.impactoEm <= 4)) { ev.cancel = true; return; }
    if (causa !== EntityDamageCause.entityAttack && causa !== EntityDamageCause.projectile) return;
    if (s.esquivaAte > t) {
      ev.cancel = true;
      system.run(() => avisar(alvo, 'esquivou', '§a§lESQUIVOU!', 10));
      if (quem && quem.id !== alvo.id) emitir('esquivou', alvo, quem); // Missões: Hermes conta as esquivas
      return;
    }
    if (!quem || !GREGO(quem) || aplicando > 0) return;
    M(quem).brigaAte = t + 400;
    if (causa === EntityDamageCause.entityAttack && defesaPerfeita(alvo, quem)) {
      ev.cancel = true;
      const dano = ev.damage;
      system.run(() => { if (valid(alvo) && valid(quem)) aparar(alvo, quem, dano); });
    }
    return;
  }

  // jogador batendo num monstro grego (corpo a corpo)
  if (!quem || !isPlayer(quem) || causa !== EntityDamageCause.entityAttack || !GREGO(alvo)) return;
  const ms = M(alvo);
  ms.brigaAte = t + 400;
  if (ms.tontoAte > t) ev.damage *= 1.5;
  if (aplicando > 0) return; // dano do próprio combate (pancada, defesa)
  const s = J(quem);
  const n = s.combo.ate >= t ? s.combo.n + 1 : 1;
  const cima = !!safe(() => quem.isSneaking) && t >= s.cimaProx;
  const especial = n >= 3 || cima;
  marcarGolpe(quem, n, cima); // o movimento do jogador segue o combo do combate (o 3º é o forte)
  if (especial) ESPECIAL.set(quem.id, t);
  const grande = chefe(alvo);
  const id = alvo.typeId;

  // monstro ágil desvia (o 3º golpe e o golpe para cima não dá para desviar)
  if (!especial && !grande && AGEIS.has(id) && ms.tontoAte <= t && t >= ms.desvioProx && Math.random() < 0.25) {
    ms.desvioProx = t + 60;
    ev.cancel = true;
    system.run(() => desviar(alvo, quem));
    return;
  }
  // combo: o golpe no escudo também conta (o 3º quebra a defesa)
  s.combo = n >= 3 ? { n: 0, ate: 0 } : { n, ate: t + TEMPOS.janelaCombo };
  if (n < 3) system.run(() => avisar(quem, 'combo', `§eCombo ${n === 1 ? '§6▮§7▮▮' : '§6▮▮§7▮'}`, 0));
  // guarda erguida (Guerreiro do Tártaro e Autômato)
  if (GUARDA.has(id) && ms.guardaAte > t && deFrente(alvo, quem, 0.35)) {
    if (!especial) {
      ev.cancel = true;
      system.run(() => {
        som(alvo.dimension, 'bloqueio', meio(alvo));
        particle(alvo.dimension, 'minecraft:critical_hit_emitter', add(alvo.location, { x: 0, y: 1.2, z: 0 }));
        avisar(quem, 'guarda', `§7${nomeDe(alvo)} bloqueou! §fBata por trás, agachado ou com o 3º golpe do combo.`, 200);
      });
      return;
    }
    ms.guardaAte = 0;
    system.run(() => {
      som(alvo.dimension, 'quebra', meio(alvo), 1.1);
      atordoar(alvo, 40);
      avisar(quem, 'guarda_quebrou', `§aVocê quebrou a defesa! ${nomeDe(alvo)} ficou tonto.`, 60);
    });
  }
  // 3º golpe do combo: forte
  if (n >= 3) {
    ev.damage *= 1.75;
    system.run(() => golpeForte(quem, alvo));
  }
  // golpe para cima
  if (cima) {
    s.cimaProx = t + TEMPOS.cimaRecarga;
    ev.damage *= 1.2;
    system.run(() => paraCima(quem, alvo));
  } else if (ms.lancadoAte > t && !safe(() => alvo.isOnGround)) {
    ev.damage *= 1.3; // bateu nele no ar
  }
});

function golpeForte(p, m) {
  if (!valid(m)) return;
  const dim = m.dimension;
  const d = flat(sub(m.location, p.location));
  const grande = chefe(m);
  safe(() => m.applyImpulse({ x: d.x * (grande ? 0.15 : 0.9), y: grande ? 0.05 : 0.3, z: d.z * (grande ? 0.15 : 0.9) }));
  som(dim, 'forte', meio(m), 1.1);
  particle(dim, 'minecraft:critical_hit_emitter', meio(m));
  safe(() => p.runCommand('camerashake add @s 0.25 0.25 positional'));
  avisar(p, 'combo', '§6§lCOMBO x3!', 0);
}
function paraCima(p, m) {
  if (!valid(m)) return;
  const dim = m.dimension;
  const grande = chefe(m);
  const d = flat(sub(m.location, p.location));
  M(m).lancadoAte = agora() + 30;
  safe(() => m.applyImpulse({ x: d.x * 0.12, y: grande ? 0.2 : 0.85, z: d.z * 0.12 }));
  som(dim, 'cima', meio(m), 1);
  particle(dim, 'minecraft:critical_hit_emitter', m.location);
  avisar(p, 'cima', '§eGolpe para cima!', 30);
}
function desviar(m, p) {
  if (!valid(m)) return;
  const d = flat(sub(m.location, p.location));
  const lado = Math.random() < 0.5 ? 1 : -1;
  const v = { x: -d.z * lado * 0.55 + d.x * 0.15, y: 0.18, z: d.x * lado * 0.55 + d.z * 0.15 };
  safe(() => m.applyImpulse(v));
  som(m.dimension, 'desvio', meio(m));
  particle(m.dimension, 'minecraft:basic_smoke_particle', m.location);
  avisar(p, 'desvio', `§7${nomeDe(m)} desviou! §fO 3º golpe do combo não dá para desviar.`, 300);
}

// monstro grego bateu ou apanhou: está na briga
world.afterEvents.entityHurt.subscribe((ev) => {
  const quem = ev.damageSource.damagingEntity;
  if (quem && isPlayer(ev.hurtEntity) && GREGO(quem)) M(quem).brigaAte = agora() + 400;
});

// ------------------------------------------------------------------ monstros: golpe forte avisado, guarda, combos e investidas
function avisoNaCabeca(m, alto = 0) {
  const dim = m.dimension;
  const topo = add(m.location, { x: 0, y: (chefe(m) ? 3.6 : 2.3) + alto, z: 0 });
  particle(dim, 'minecraft:villager_angry', topo);
  particle(dim, 'minecraft:critical_hit_emitter', topo);
}

/** O golpe chega no jogador: esquiva, defesa perfeita, escudo ou dano cheio. Volta true se acertou. */
function acertar(m, p, dano, empurra = 0.9) {
  const s = J(p);
  const dim = p.dimension;
  if (s.esquivaAte > agora()) { avisar(p, 'esquivou', '§a§lESQUIVOU!', 10); emitir('esquivou', p, m); return false; }
  if (defesaPerfeita(p, m)) { aparar(p, m, dano); return false; }
  let d = dano;
  if (segurandoEscudo(p, m)) { d = dano * 0.25; som(dim, 'bloqueio', meio(p), 0.8); }
  aplicando++;
  try { safe(() => p.applyDamage(d, { cause: EntityDamageCause.entityAttack, damagingEntity: m })); } finally { aplicando--; }
  const k = flat(sub(p.location, m.location));
  safe(() => p.applyKnockback({ x: k.x * empurra, z: k.z * empurra }, 0.35));
  return true;
}

function comecarForte(m, p, s) {
  const t = agora();
  s.forte = { em: t + TEMPOS.aviso, alvo: p };
  s.forteProx = t + 140 + sorte(100);
  if (!somMob(m, 'grito', 1.1)) som(m.dimension, 'aviso', meio(m));
  else som(m.dimension, 'aviso', meio(m), 0.7);
  eff(m, 'slowness', TEMPOS.aviso, 2, false);
  avisoNaCabeca(m);
  avisar(p, 'forte', `§c⚠ ${nomeDe(m)} vai dar um GOLPE FORTE! §7Esquive ou defenda com o escudo`, 100);
}
function passoForte(m, s) {
  const f = s.forte;
  const t = agora();
  if (t < f.em) { if ((f.em - t) % 4 === 0) avisoNaCabeca(m); return; }
  s.forte = null;
  const p = f.alvo;
  const info = GOLPE_FORTE[m.typeId];
  if (!valid(p) || !info) return;
  const d = sub(p.location, m.location);
  const k = flat(d);
  safe(() => m.applyImpulse({ x: k.x * 0.35, y: 0.05, z: k.z * 0.35 })); // dá um passo para frente
  golpe(m);
  if (len(d) > info.alcance + 0.8 || !deFrente(m, p, 0.2) || criativo(p)) return;
  acertar(m, p, info.dano, 1.0);
}

function passoGuarda(m, s, p) {
  const t = agora();
  if (s.guardaAte > t || t < s.guardaProx || s.tontoAte > t || len(sub(p.location, m.location)) > 6) return;
  s.guardaAte = t + 50;
  s.guardaProx = t + 180 + sorte(80);
  som(m.dimension, 'escudo', meio(m), 1);
  particle(m.dimension, 'minecraft:critical_hit_emitter', add(m.location, { x: 0, y: 1.2, z: 0 }));
  eff(m, 'slowness', 50, 1, false);
}

// chefões
function comecarCombo(b, p, s, info) {
  const t = agora();
  s.combo = { alvo: p, golpes: [t + TEMPOS.avisoChefe, t + TEMPOS.avisoChefe + 9, t + TEMPOS.avisoChefe + 18], i: 0 };
  s.comboProx = t + 220 + sorte(100);
  acao(b, 'combo'); // o corpo inteiro: aviso e os 3 golpes no tempo certo (0,9 s, 1,4 s e 1,8 s)
  somMob(b, 'grito', 1.4);
  som(b.dimension, 'aviso', meio(b), 1);
  eff(b, 'slowness', TEMPOS.avisoChefe, 3, false);
  avisoNaCabeca(b);
  for (const q of safe(() => b.dimension.getPlayers({ location: b.location, maxDistance: 20 })) ?? []) {
    avisar(q, 'combo_chefe', `§c⚠ COMBO de ${nomeDe(b)}! §f3 golpes: esquive ou defenda com o escudo`, 100);
  }
}
function passoCombo(b, s, info) {
  const c = s.combo;
  const t = agora();
  const em = c.golpes[c.i];
  if (t < em) { if (c.i === 0 && (em - t) % 4 === 0) avisoNaCabeca(b); return; }
  const p = c.alvo;
  const dano = info.dano[c.i];
  c.i++;
  if (c.i >= c.golpes.length) s.combo = null;
  if (!valid(p)) { s.combo = null; return; }
  const d = sub(p.location, b.location);
  const k = flat(d);
  safe(() => b.teleport(b.location, { facingLocation: p.location }));
  safe(() => b.applyImpulse({ x: k.x * 0.3, y: 0, z: k.z * 0.3 }));
  golpe(b);
  if (c.i === 3) safe(() => b.runCommand('camerashake add @a[r=10] 0.3 0.3 positional'));
  if (len(d) > info.alcance + 1 || criativo(p)) return;
  if (!acertar(b, p, dano, c.i === 3 ? 1.6 : 0.6) && estaTonto(b)) s.combo = null; // defesa perfeita quebra o combo
}

function comecarInvestida(b, p, s) {
  const t = agora();
  s.investida = { alvo: p, preparo: t + 20, dir: null, passos: 12, acertou: false };
  s.invProx = t + 320 + sorte(120);
  acao(b, 'investida', 30); // abaixa, raspa o pé e mira
  somMob(b, 'grito', 1.5);
  som(b.dimension, 'aviso', meio(b), 1);
  eff(b, 'slowness', 20, 3, false);
  for (const q of safe(() => b.dimension.getPlayers({ location: b.location, maxDistance: 32 })) ?? []) {
    avisar(q, 'investida', `§c⚠ ${nomeDe(b)} vai INVESTIR! §fEsquive para o lado`, 100);
  }
}
function passoInvestida(b, s, info) {
  const inv = s.investida;
  const dim = b.dimension;
  const t = agora();
  if (t < inv.preparo) {
    if (valid(inv.alvo)) safe(() => b.teleport(b.location, { facingLocation: inv.alvo.location }));
    if ((inv.preparo - t) % 4 === 0) avisoNaCabeca(b);
    return;
  }
  if (!inv.dir) {
    inv.dir = valid(inv.alvo) ? flat(sub(inv.alvo.location, b.location)) : flat(b.getViewDirection());
    acao(b, 'carga', inv.passos * 2 + 10); // a corrida
  }
  const dir = inv.dir;
  const loc = b.location;
  const peito = { x: loc.x, y: loc.y + 1.4, z: loc.z };
  if (safe(() => dim.getBlockFromRay(peito, dir, { maxDistance: 2.2, includePassableBlocks: false, includeLiquidBlocks: false }))) { s.investida = null; acao(b, 'recupera'); return; }
  let ny = loc.y;
  if (safe(() => dim.getBlockFromRay({ x: loc.x, y: loc.y + 0.4, z: loc.z }, dir, { maxDistance: 1.8, includePassableBlocks: false, includeLiquidBlocks: false }))) ny += 1;
  const prox = { x: loc.x + dir.x * 1.4, y: ny, z: loc.z + dir.z * 1.4 };
  const baixo = safe(() => dim.getBlock({ x: prox.x, y: prox.y - 1, z: prox.z }));
  if (baixo && baixo.isAir) prox.y -= 1;
  safe(() => b.teleport(prox, { facingLocation: add(prox, { x: dir.x * 5, y: 0, z: dir.z * 5 }), keepVelocity: false }));
  particle(dim, 'minecraft:basic_smoke_particle', loc);
  if (!inv.acertou) {
    for (const p of safe(() => dim.getPlayers({ location: prox, maxDistance: 2.6 })) ?? []) {
      if (criativo(p)) continue;
      inv.acertou = true;
      golpe(b);
      if (acertar(b, p, info.dano[2], 2.2) === false && estaTonto(b)) { s.investida = null; return; }
    }
  }
  inv.passos--;
  if (inv.passos <= 0) { s.investida = null; acao(b, 'recupera'); }
}

function passoMonstro(m, p) {
  const s = M(m);
  const t = agora();
  if (s.tontoAte > t) { if (t % 8 === 0) particle(m.dimension, 'minecraft:villager_angry', add(m.location, { x: 0, y: chefe(m) ? 3.4 : 2.2, z: 0 })); return; }
  const id = m.typeId;
  const info = CHEFOES[id];
  if (info) {
    if (s.combo) { passoCombo(m, s, info); return; }
    if (s.investida) { passoInvestida(m, s, info); return; }
    if (ocupado(m) || safe(() => ocupadoFora(m)) || travado(p) || criativo(p)) return;
    const d = len(sub(p.location, m.location));
    if (t >= s.comboProx && d <= info.alcance && aVista(m.dimension, add(m.location, { x: 0, y: 1.5, z: 0 }), meio(p))) { comecarCombo(m, p, s, info); return; }
    if (info.investida && t >= s.invProx && d >= 7 && d <= 20 && aVista(m.dimension, add(m.location, { x: 0, y: 1.5, z: 0 }), meio(p))) comecarInvestida(m, p, s);
    return;
  }
  if (GUARDA.has(id)) passoGuarda(m, s, p);
  if (s.forte) { passoForte(m, s); return; }
  const forte = GOLPE_FORTE[id];
  if (!forte || t < s.forteProx || ocupado(m) || travado(p) || criativo(p)) return;
  if (SO_NA_BRIGA.has(id) && s.brigaAte <= t) return;
  if (s.guardaAte > t) return;
  const d = len(sub(p.location, m.location));
  if (d > forte.alcance || !aVista(m.dimension, meio(m), meio(p))) return;
  comecarForte(m, p, s);
}

// procura os monstros perto dos jogadores a cada meio segundo; os achados andam a cada 2 tiques
/** @type {Map<string, { m: any, p: any }>} */
const PERTO = new Map();
system.runInterval(() => {
  PERTO.clear();
  for (const p of world.getAllPlayers()) {
    if (!valid(p) || criativo(p)) continue;
    for (const m of safe(() => p.dimension.getEntities({ location: p.location, maxDistance: 24, families: ['monster'] })) ?? []) {
      if (PERTO.has(m.id) || !GREGO(m)) continue;
      const s = MOB.get(m.id);
      if (len(sub(m.location, p.location)) > 8 && !CHEFOES[m.typeId] && !(s && s.forte)) continue;
      PERTO.set(m.id, { m, p });
    }
  }
}, 10);
system.runInterval(() => {
  for (const [id, { m, p }] of PERTO) {
    if (!valid(m) || !valid(p)) { PERTO.delete(id); continue; }
    safe(() => passoMonstro(m, p));
  }
}, 2);

world.afterEvents.entityRemove.subscribe((ev) => { MOB.delete(ev.removedEntityId); });
world.afterEvents.playerLeave.subscribe((ev) => { JOG.delete(ev.playerId); });

// ------------------------------------------------------------------ dica para quem entra
const DICA = 'olimpo:dica_combate';
function dica(p) {
  if (!valid(p) || safe(() => p.getDynamicProperty(DICA))) return;
  safe(() => p.setDynamicProperty(DICA, 1));
  safe(() => p.sendMessage('§6§lCombate novo!§r §7(contra os monstros gregos e os chefões)\n'
    + '§e• Esquiva:§f toque 2x rápido no agachar andando\n'
    + '§e• Combo:§f 3 golpes seguidos, o 3º é forte e quebra a defesa\n'
    + '§e• Defesa perfeita:§f com escudo, agache bem na hora do golpe forte\n'
    + '§e• Golpe para cima:§f bata agachado\n'
    + '§e• Pancada no chão:§f pule e bata enquanto cai\n'
    + '§7Quando aparecer §c⚠§7, o monstro vai dar um golpe forte!'));
}
world.afterEvents.playerSpawn.subscribe((ev) => { const p = ev.player; system.runTimeout(() => dica(p), 400); });
