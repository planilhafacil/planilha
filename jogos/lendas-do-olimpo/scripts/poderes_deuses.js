// Lendas do Olimpo — reforço dos deuses do sorteio e poderes supremos (etapa 1b).
// - Poder supremo: só com a armadura completa do deus da sua graça. A barra enche sozinha em 20 s e lutando em 10 s;
//   cheia, use a relíquia olhando para o céu. Dura 10 s.
//   Ares Grito de Guerra, Atena Égide Divina, Hermes Tempo Lento, Ártemis Caçada da Lua, Apolo Invocar o Sol,
//   Hades Escuridão Eterna (a noite cai; os monstros ficam cegos e erram metade dos golpes).
// - Reforços: Ares cura ao derrotar monstros e a Fúria joga os monstros longe; Atena com escudo empurra quem bate;
//   Hermes atropela os monstros na disparada e tem sorte de ladrão; Ártemis tem flechas que perseguem, metade das
//   flechas volta e a Loba de Prata; Apolo tem flechas de sol (de dia) e a luz da relíquia queima os monstros.
// - Física: os empurrões usam peso (chefões quase não saem do lugar), com som, partículas e tremor de câmera.
import { world, system, ItemStack, EquipmentSlot, EntityDamageCause, GameMode, WeatherType } from '@minecraft/server';
import { conjuntoDeus, emBatalha, ceuTemporario, forcaDoLugar } from './armaduras_deuses.js';

const PLAYER = 'minecraft:player';
const KEY_GRACA = 'olimpo:graca';
const CARGA_MAX = 400;   // 20 s sozinha; lutando enche 2x mais rápido (10 s)
const DURACAO = 200;     // 10 s

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function eff(e, id, ticks, amplifier = 0, showParticles = true) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function ehJogador(e) { return safe(() => e.typeId) === PLAYER; }
function graca(p) { const g = safe(() => p.getDynamicProperty(KEY_GRACA)); return typeof g === 'string' ? g : undefined; }
function hp(e) { return /** @type {any} */ (safe(() => e.getComponent('minecraft:health'))); }
function curar(e, n) { const h = hp(e); if (h && h.currentValue > 0 && h.currentValue < h.effectiveMax) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n))); }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
const agora = () => system.currentTick;
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => { const l = Math.hypot(a.x, a.z) || 1; return { x: a.x / l, y: 0, z: a.z / l }; };
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
function monstros(dim, loc, r) { return safe(() => dim.getEntities({ location: loc, maxDistance: r, families: ['monster'] })) ?? []; }
function jogadoresPerto(dim, loc, r) { return safe(() => dim.getPlayers({ location: loc, maxDistance: r })) ?? []; }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
function tremor(p, forca = 0.2, tempo = 0.3) { safe(() => p.runCommand(`camerashake add @s ${forca} ${tempo} positional`)); }

/** Empurrão com física: o golpe joga para longe, com peso (chefões quase não saem do lugar). */
export function arremessar(e, de, forca, altura = 0.35) {
  if (!valid(e)) return;
  const d = flat(sub(e.location, de));
  if (ehJogador(e)) { safe(() => e.applyKnockback({ x: d.x * forca, z: d.z * forca }, altura)); return; }
  const peso = chefe(e) ? 0.15 : 1;
  safe(() => e.applyImpulse({ x: d.x * forca * 0.35 * peso, y: altura * peso, z: d.z * forca * 0.35 * peso }));
}

/** @type {Map<string, any>} */
const EST = new Map();
function E(p) {
  let s = EST.get(p.id);
  if (!s) {
    s = { carga: 0, cheioAvisado: false, supremo: undefined, supremoAte: 0, egideAte: 0, cacadaAte: 0,
      furiaAte: 0, dashAte: 0, dashAcertou: new Set(), guiadasAte: 0, lobaVolta: 0, barraEm: -999, escuridaoAte: 0, dono: undefined };
    EST.set(p.id, s);
  }
  return s;
}
world.afterEvents.playerLeave.subscribe((ev) => { EST.delete(ev.playerId); });
// saiu do jogo no meio da Chuva de Raios: o voo livre não fica para sempre
world.afterEvents.playerSpawn.subscribe((ev) => { if (ev.initialSpawn) safe(() => ev.player.removeTag('olimpo_voo_livre')); });

// ------------------------------------------------------------------ barra do poder supremo
function barra(v, max) { const n = Math.round((v / max) * 10); return '§e' + '▮'.repeat(n) + '§8' + '▮'.repeat(10 - n); }
/** Carga da barra (0 a 1) — para os testes e para a explicação. */
export function cargaSupremo(p) { return E(p).carga / CARGA_MAX; }
export const NOME_SUPREMO = { ares: 'Grito de Guerra', atena: 'Égide Divina', hermes: 'Tempo Lento', artemis: 'Caçada da Lua', apolo: 'Invocar o Sol', hades: 'Escuridão Eterna', poseidon: 'Onda Devastadora', zeus: 'Chuva de Raios' };
const COR = { ares: '§c', atena: '§7', hermes: '§a', artemis: '§d', apolo: '§6', hades: '§5', poseidon: '§b', zeus: '§e' };
const RAIO_ESCURIDAO = 32;

system.runInterval(() => {
  const t = agora();
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    const s = E(p);
    if (s.supremo) { if (t >= s.supremoAte) fimSupremo(p, s); else passoSupremo(p, s, t); }
    const g = graca(p);
    if (!g || !NOME_SUPREMO[g] || conjuntoDeus(p) !== g || s.supremo) continue;
    if (s.carga < CARGA_MAX) {
      s.carga = Math.min(CARGA_MAX, s.carga + 5 * (emBatalha(p) ? 2 : 1));
      s.cheioAvisado = false;
    }
    if (s.carga >= CARGA_MAX && !s.cheioAvisado) {
      s.cheioAvisado = true;
      actionbar(p, `${COR[g]}§lPoder supremo pronto! §r§fOlhe para o céu e use a relíquia.`);
      sound(p.dimension, 'beacon.power', p.location, 0.6, 1.3);
    }
  }
}, 5);

/** Relíquia usada olhando para o céu: solta o poder supremo (se a armadura estiver completa). true = tratou. */
export function usarSupremo(p, g) {
  if (!NOME_SUPREMO[g] || conjuntoDeus(p) !== g) return false;
  const s = E(p);
  if (s.supremo) { actionbar(p, `${COR[g]}${NOME_SUPREMO[g]} já está ativo!`); return true; }
  if (s.carga < CARGA_MAX) {
    actionbar(p, `${COR[g]}Poder supremo: ${barra(s.carga, CARGA_MAX)} §7(enche sozinho, mais rápido lutando)`);
    return true;
  }
  s.carga = 0; s.cheioAvisado = false;
  s.supremo = g; s.supremoAte = agora() + DURACAO;
  INICIO[g](p, s);
  safe(() => p.onScreenDisplay.setTitle(`${COR[g]}§l${NOME_SUPREMO[g]}`, { subtitle: '§fpoder supremo', stayDuration: 30, fadeInDuration: 3, fadeOutDuration: 10 }));
  for (const q of jogadoresPerto(p.dimension, p.location, 24)) tremor(q, q.id === p.id ? 0.35 : 0.2, 0.5);
  return true;
}

function onda(dim, centro, raio, id, passos = 5) {
  for (let k = 1; k <= passos; k++) {
    system.runTimeout(() => {
      const r = (raio * k) / passos;
      const n = Math.max(8, Math.round(r * 5));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; particle(dim, id, add(centro, { x: Math.cos(a) * r, y: 0.3, z: Math.sin(a) * r })); }
    }, k * 2);
  }
}

const INICIO = {
  ares(p) {   // Grito de Guerra
    const dim = p.dimension;
    eff(p, 'strength', DURACAO, 2); eff(p, 'speed', DURACAO, 1);
    sound(dim, 'mob.ravager.roar', p.location, 1.2, 0.8);
    sound(dim, 'mob.olimpo.combate.forte', p.location, 1, 0.7);
    for (const m of monstros(dim, p.location, 16)) {
      eff(m, 'weakness', DURACAO, 1); eff(m, 'slowness', DURACAO, 1);
      arremessar(m, p.location, 1.6, 0.3);   // o grito empurra: os monstros recuam com medo
    }
    for (const q of jogadoresPerto(dim, p.location, 16)) if (q.id !== p.id) eff(q, 'strength', DURACAO, 0);
    onda(dim, p.location, 16, 'minecraft:critical_hit_emitter');
    actionbar(p, '§c§lGRITO DE GUERRA! §r§fForça III; os monstros tremem de medo.');
  },
  atena(p, s) {   // Égide Divina
    const dim = p.dimension;
    s.egideAte = agora() + DURACAO;
    for (const q of jogadoresPerto(dim, p.location, 12)) if (q.id !== p.id) eff(q, 'resistance', DURACAO, 1);
    sound(dim, 'beacon.activate', p.location, 1, 0.9);
    sound(dim, 'item.shield.block', p.location, 1, 0.6);
    onda(dim, p.location, 12, 'minecraft:villager_happy');
    actionbar(p, '§7§lÉGIDE DIVINA! §r§fNada te machuca: os golpes voltam para quem bateu.');
  },
  hermes(p) {   // Tempo Lento
    const dim = p.dimension;
    eff(p, 'speed', DURACAO, 3);
    for (const m of monstros(dim, p.location, 24)) eff(m, 'slowness', DURACAO, 3);
    sound(dim, 'mob.olimpo.combate.esquiva', p.location, 1, 0.5);
    sound(dim, 'beacon.deactivate', p.location, 0.8, 0.6);
    onda(dim, p.location, 24, 'minecraft:villager_happy', 6);
    actionbar(p, '§a§lTEMPO LENTO! §r§fO mundo ficou em câmera lenta.');
  },
  artemis(p, s) {   // Caçada da Lua
    s.cacadaAte = agora() + DURACAO;
    ceuTemporario('noite', DURACAO);
    sound(p.dimension, 'mob.wolf.bark', p.location, 1, 0.7);
    sound(p.dimension, 'random.bow', p.location, 1, 0.6);
    actionbar(p, '§d§lCAÇADA DA LUA! §r§fA noite chegou: todos os monstros marcados e flechas 2x.');
  },
  apolo(p) {   // Invocar o Sol
    const dim = p.dimension;
    ceuTemporario('dia', DURACAO);
    eff(p, 'strength', DURACAO, 1); eff(p, 'resistance', DURACAO, 1); eff(p, 'fire_resistance', DURACAO, 0);
    sound(dim, 'beacon.activate', p.location, 1.2, 1.5);
    onda(dim, p.location, 24, 'minecraft:basic_flame_particle', 6);
    actionbar(p, '§6§lINVOCAR O SOL! §r§fO sol nasceu: os monstros queimam e ficam cegos.');
  },
  hades(p, s) {   // Escuridão Eterna
    const dim = p.dimension;
    s.escuridaoAte = agora() + DURACAO;
    s.dono = p;
    ceuTemporario('noite', DURACAO);
    eff(p, 'strength', DURACAO, 1); eff(p, 'resistance', DURACAO, 1); eff(p, 'night_vision', DURACAO + 40, 0, false);
    // todo mundo em volta fica cego, menos os filhos de Hades e de Apolo (o oposto da escuridão)
    for (const q of jogadoresPerto(dim, p.location, RAIO_ESCURIDAO)) {
      const gq = graca(q);
      if (q.id === p.id || gq === 'hades' || gq === 'apolo') continue;
      eff(q, 'blindness', DURACAO, 0); eff(q, 'darkness', DURACAO, 0, false);
    }
    // onda de choque das sombras: os monstros são jogados para trás (com peso), ficam fracos e cegos
    for (const m of monstros(dim, p.location, RAIO_ESCURIDAO)) {
      eff(m, 'weakness', DURACAO, 1); eff(m, 'blindness', DURACAO, 0);
      const d = len(sub(m.location, p.location));
      arremessar(m, p.location, Math.max(0.6, 2.4 - d * 0.06), 0.45);
    }
    onda(dim, p.location, RAIO_ESCURIDAO, 'minecraft:soul_particle', 8);
    sound(dim, 'mob.wither.spawn', p.location, 0.7, 0.6);
    sound(dim, 'ambient.weather.thunder', p.location, 1, 0.5);
    for (const q of jogadoresPerto(dim, p.location, RAIO_ESCURIDAO)) tremor(q, q.id === p.id ? 0.5 : 0.35, 0.9);
    actionbar(p, '§5§lESCURIDÃO ETERNA! §r§fA noite caiu: os monstros ficam cegos e erram metade dos golpes.');
  },
};

// Onda Devastadora (Poseidon): uma onda gigante sai de você e engole tudo em volta — monstros e jogadores,
// menos os filhos de Poseidon. Quem a onda pega é arrastado para fora e para cima, se machuca e fica tonto.
const RAIO_ONDA = 24;
function ondaGigante(p, raio, forca) {
  const dim = p.dimension;
  const centro = { ...p.location };
  const pegos = new Set([p.id]);
  for (let k = 1; k <= raio; k++) {
    system.runTimeout(() => {
      if (!valid(p)) return;
      const r = k;
      const n = Math.max(10, Math.round(r * 3));
      for (let i = 0; i < n; i++) {   // a parede de água: mais alta no começo, baixa no fim
        const a = (i / n) * Math.PI * 2;
        const alto = Math.max(1, 5 - r * 0.15);
        for (let h = 0; h < alto; h += 1.2) particle(dim, 'minecraft:water_splash_particle', add(centro, { x: Math.cos(a) * r, y: h, z: Math.sin(a) * r }));
      }
      const quem = (safe(() => dim.getEntities({ location: centro, maxDistance: r + 1.5, excludeTypes: ['minecraft:item', 'minecraft:xp_orb'], excludeFamilies: ['olimpo_efeito', 'inanimate'] })) ?? []);
      for (const e of quem) {
        if (pegos.has(e.id) || !safe(() => e.hasComponent('minecraft:health'))) continue;
        const d = Math.hypot(e.location.x - centro.x, e.location.z - centro.z);
        if (d < r - 1.5) continue;
        if (ehJogador(e) && (graca(e) === 'poseidon' || safe(() => e.getGameMode()) === GameMode.Creative)) continue;
        const monstro = !!safe(() => e.matches({ families: ['monster'] }));
        if (!monstro && !ehJogador(e)) continue;   // bichos e amigos não
        pegos.add(e.id);
        safe(() => e.applyDamage(monstro ? 8 * forca : 4 * forca, { cause: EntityDamageCause.drowning, damagingEntity: p }));
        safe(() => e.extinguishFire());
        arremessar(e, centro, 2.6 * forca, 0.7 * forca);   // arrastado para fora e para cima (chefões quase nada)
        if (ehJogador(e)) { eff(e, 'nausea', 100, 0, false); tremor(e, 0.5, 0.8); } else eff(e, 'slowness', 60, 2);
      }
    }, k);
  }
}
INICIO.poseidon = (p, s) => {   // Onda Devastadora
  const dim = p.dimension;
  s.proxOnda = agora() + 50;
  eff(p, 'water_breathing', DURACAO + 200, 0); eff(p, 'resistance', DURACAO, 1); eff(p, 'strength', DURACAO, 1);
  safe(() => dim.setWeather(WeatherType.Rain, DURACAO * 3));   // a chuva vem junto (e na chuva Poseidon fica mais forte)
  ondaGigante(p, RAIO_ONDA, 1);
  sound(dim, 'mob.olimpo.poseidon.onda', p.location, 1.5, 0.7);
  sound(dim, 'mob.olimpo.poseidon.concha', p.location, 1.2, 0.9);
  sound(dim, 'ambient.weather.thunder', p.location, 0.7, 0.6);
  for (const q of jogadoresPerto(dim, p.location, RAIO_ONDA + 8)) tremor(q, q.id === p.id ? 0.5 : 0.4, 1.2);
  actionbar(p, '§b§lONDA DEVASTADORA! §r§fO mar engole tudo em volta (os filhos de Poseidon ficam de pé).');
};

/** tag do voo de Zeus sem gastar energia (durante a Chuva de Raios) */
export const VOO_LIVRE = 'olimpo_voo_livre';
/** Raio de verdade em cima de um monstro (não cai perto de outros jogadores que não sejam filhos de Zeus). */
function raioNoMonstro(p, m, dano) {
  const dim = p.dimension;
  const l = m.location;
  const outros = (safe(() => dim.getPlayers({ location: l, maxDistance: 4 })) ?? []).filter((q) => q.id !== p.id && graca(q) !== 'zeus');
  if (outros.length) return false;
  safe(() => dim.spawnEntity('minecraft:lightning_bolt', l));
  safe(() => m.applyDamage(dano, { cause: EntityDamageCause.lightning, damagingEntity: p }));
  arremessar(m, add(l, { x: Math.random() - 0.5, y: 0, z: Math.random() - 0.5 }), 0.8, 0.5);
  return true;
}
INICIO.zeus = (p, s) => {   // Chuva de Raios
  const dim = p.dimension;
  s.proxRaio = agora() + 10;
  eff(p, 'fire_resistance', DURACAO + 200, 0, false); eff(p, 'resistance', DURACAO, 1); eff(p, 'strength', DURACAO, 1);
  safe(() => p.addTag(VOO_LIVRE));   // voa sem gastar energia enquanto durar
  safe(() => dim.setWeather(WeatherType.Thunder, DURACAO * 3));   // a tempestade vem junto (e na chuva Zeus fica mais forte)
  sound(dim, 'mob.olimpo.zeus.trovao', p.location, 1.6, 0.8);
  for (let i = 0; i < 8; i++) {   // um anel de raios abre em volta
    const a = (i / 8) * Math.PI * 2;
    const l = add(p.location, { x: Math.cos(a) * 6, y: 0, z: Math.sin(a) * 6 });
    system.runTimeout(() => {
      if ((safe(() => dim.getPlayers({ location: l, maxDistance: 3.5 })) ?? []).some((q) => q.id !== p.id && graca(q) !== 'zeus')) return;
      safe(() => dim.spawnEntity('minecraft:lightning_bolt', l));
    }, 2 + i * 2);
  }
  for (const m of monstros(dim, p.location, 10)) { safe(() => m.applyDamage(6, { cause: EntityDamageCause.lightning, damagingEntity: p })); arremessar(m, p.location, 2.0, 0.6); }
  actionbar(p, '§e§lCHUVA DE RAIOS! §r§fOs raios caçam os monstros em volta e você voa sem cansar.');
};

function passoSupremo(p, s, t) {
  const dim = p.dimension;
  switch (s.supremo) {
    case 'apolo':
      if (t % 10 === 0) curar(p, 1);   // Regeneração II
      if (t % 20 === 0) {
        for (const m of monstros(dim, p.location, 24)) {
          safe(() => m.applyDamage(2, { cause: EntityDamageCause.fire, damagingEntity: p }));
          safe(() => m.setOnFire(3, true));
          eff(m, 'blindness', 60, 0, false);
          particle(dim, 'minecraft:basic_flame_particle', add(m.location, { x: 0, y: 1.2, z: 0 }));
        }
      }
      break;
    case 'artemis':
      if (t % 10 === 0) for (const m of monstros(dim, p.location, 48)) particle(dim, 'minecraft:villager_angry', add(m.location, { x: 0, y: 2.4, z: 0 }));
      break;
    case 'atena':
      if (t % 10 === 0) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t * 0.05; particle(dim, 'minecraft:villager_happy', add(p.location, { x: Math.cos(a) * 1.2, y: 1 + Math.sin(t * 0.2 + i) * 0.5, z: Math.sin(a) * 1.2 })); }
      break;
    case 'hermes':
      if (t % 10 === 0) for (const m of monstros(dim, p.location, 24)) particle(dim, 'minecraft:villager_happy', add(m.location, { x: 0, y: 1, z: 0 }));
      break;
    case 'poseidon':
      if (t >= (s.proxOnda ?? 0)) { s.proxOnda = t + 50; ondaGigante(p, 16, 0.6); sound(p.dimension, 'random.splash', p.location, 1, 0.6); }   // ondas menores a cada 2,5 s
      break;
    case 'zeus':
      if (t >= (s.proxRaio ?? 0)) {   // a cada segundo, raios nos 2 monstros mais perto (até 24 blocos)
        s.proxRaio = t + 20;
        const perto = monstros(dim, p.location, 24).sort((a, b) => len(sub(a.location, p.location)) - len(sub(b.location, p.location)));
        let n = 0;
        for (const m of perto) { if (n >= 2) break; if (raioNoMonstro(p, m, forcaDoLugar(p) ? 10 : 7)) n++; }
      }
      if (t % 10 === 0) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + t * 0.08; particle(dim, 'minecraft:electric_spark_particle', add(p.location, { x: Math.cos(a) * 1.3, y: 0.3 + (i % 3) * 0.6, z: Math.sin(a) * 1.3 })); }
      break;
    case 'hades':
      if (t % 20 === 0) {   // quem chega depois também fica cego e fraco
        const resta = Math.max(20, s.supremoAte - t);
        for (const m of monstros(dim, p.location, RAIO_ESCURIDAO)) { eff(m, 'weakness', resta, 1); eff(m, 'blindness', resta, 0); }
      }
      if (t % 10 === 0) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - t * 0.05; particle(dim, 'minecraft:soul_particle', add(p.location, { x: Math.cos(a) * 1.4, y: 0.2 + (i % 4) * 0.5, z: Math.sin(a) * 1.4 })); }
      break;
  }
}
function fimSupremo(p, s) {
  const g = s.supremo;
  s.supremo = undefined;
  if (g === 'zeus') safe(() => p.removeTag(VOO_LIVRE));
  actionbar(p, `${COR[g]}${NOME_SUPREMO[g]} acabou. §7A barra começa a encher de novo.`);
}

// Atena: na Égide Divina nada machuca, e o golpe volta para quem bateu
world.beforeEvents.entityHurt.subscribe((ev) => {
  const alvo = ev.hurtEntity;
  if (!ehJogador(alvo)) return;
  const s = EST.get(alvo.id);
  if (!s || s.egideAte <= agora()) return;
  ev.cancel = true;
  const quem = ev.damageSource.damagingEntity;
  const dano = ev.damage;
  if (ev.damageSource.cause === EntityDamageCause.thorns) return;   // o golpe que volta não volta de novo
  system.run(() => {
    sound(alvo.dimension, 'item.shield.block', alvo.location, 1, 1.2);
    if (!quem || !valid(quem) || quem.id === alvo.id) return;
    safe(() => quem.applyDamage(dano, { cause: EntityDamageCause.thorns, damagingEntity: alvo }));
    arremessar(quem, alvo.location, 1.4, 0.3);
  });
});

// Hades na Escuridão Eterna: os monstros perto dele erram metade dos golpes
world.beforeEvents.entityHurt.subscribe((ev) => {
  const quem = ev.damageSource.damagingEntity;
  if (!quem || ehJogador(quem)) return;
  const t = agora();
  for (const s of EST.values()) {
    if (!(s.escuridaoAte > t) || !s.dono) continue;
    const dono = s.dono;
    if (!valid(dono) || safe(() => dono.dimension.id) !== safe(() => quem.dimension.id)) continue;
    if (len(sub(quem.location, dono.location)) > RAIO_ESCURIDAO) continue;
    if (Math.random() < 0.5) {
      ev.cancel = true;
      const alvo = ev.hurtEntity;
      system.run(() => { if (valid(alvo)) { particle(alvo.dimension, 'minecraft:soul_particle', add(alvo.location, { x: 0, y: 1.2, z: 0 })); sound(alvo.dimension, 'mob.olimpo.combate.esquiva', alvo.location, 0.5, 0.8); } });
    }
    return;
  }
});

// Ártemis na Caçada da Lua: flecha 2x
world.beforeEvents.entityHurt.subscribe((ev) => {
  const quem = ev.damageSource.damagingEntity;
  if (ev.damageSource.cause !== EntityDamageCause.projectile || !quem || !ehJogador(quem)) return;
  const s = EST.get(quem.id);
  if (s && s.cacadaAte > agora()) ev.damage *= 2;
});

// ------------------------------------------------------------------ reforços dos golpes
world.afterEvents.entityHurt.subscribe((ev) => {
  const alvo = ev.hurtEntity;
  const quem = ev.damageSource.damagingEntity;
  if (!quem || !valid(quem) || !valid(alvo) || quem.id === alvo.id) return;
  const t = agora();
  // Ares na Fúria: cada golpe joga o monstro longe
  if (ehJogador(quem) && !ehJogador(alvo) && ev.damageSource.cause === EntityDamageCause.entityAttack) {
    const s = EST.get(quem.id);
    if (s && s.furiaAte > t) {
      arremessar(alvo, quem.location, 2.4, 0.4);
      particle(alvo.dimension, 'minecraft:critical_hit_emitter', add(alvo.location, { x: 0, y: 1, z: 0 }));
      sound(alvo.dimension, 'mob.olimpo.combate.pancada', alvo.location, 0.8, 0.9);
    }
  }
  // Atena com escudo (ou com a armadura): quem bate é empurrado para longe
  if (ehJogador(alvo) && !ehJogador(quem) && graca(alvo) === 'atena' && ev.damageSource.cause === EntityDamageCause.entityAttack && forcaDoLugar(alvo)) {
    arremessar(quem, alvo.location, 1.8, 0.3);
    sound(alvo.dimension, 'item.shield.block', alvo.location, 0.8, 0.9);
  }
});

world.afterEvents.entityDie.subscribe((ev) => {
  const k = ev.damageSource.damagingEntity;
  if (!k || !valid(k) || !ehJogador(k)) return;
  const morto = ev.deadEntity;
  if (safe(() => morto.typeId) === PLAYER || safe(() => morto.matches({ families: ['monster'] })) === false) return;
  const g = graca(k);
  if (g === 'ares') {   // Ares: cada monstro derrotado cura 1 coração
    curar(k, 2);
    particle(k.dimension, 'minecraft:heart_particle', add(k.location, { x: 0, y: 2, z: 0 }));
  }
  if (g === 'hermes' && Math.random() < 0.3) {   // Hermes: sorte de ladrão
    const loc = safe(() => morto.location) ?? k.location;
    const item = Math.random() < 0.25 ? new ItemStack('minecraft:emerald', 1) : new ItemStack('minecraft:gold_nugget', 1 + Math.floor(Math.random() * 3));
    safe(() => k.dimension.spawnItem(item, add(loc, { x: 0, y: 0.5, z: 0 })));
    sound(k.dimension, 'random.orb', loc, 0.7, 1.6);
    particle(k.dimension, 'minecraft:villager_happy', add(loc, { x: 0, y: 0.8, z: 0 }));
  }
});

// ------------------------------------------------------------------ relíquias reforçadas (chamadas por main.js)
/** Ares: Fúria (os golpes jogam os monstros longe enquanto dura). */
export function furiaAres(p, ticks) { E(p).furiaAte = agora() + ticks; }

/** Hermes: a disparada atropela os monstros no caminho. */
export function disparadaHermes(p, forte) { const s = E(p); s.dashAte = agora() + (forte ? 16 : 10); s.dashAcertou = new Set(); }
system.runInterval(() => {
  const t = agora();
  for (const [id, s] of EST) {
    if (s.dashAte <= t) continue;
    const p = world.getAllPlayers().find((q) => q.id === id);
    if (!valid(p)) continue;
    for (const m of safe(() => p.dimension.getEntities({ location: p.location, maxDistance: 2.2, excludeTypes: [PLAYER, 'minecraft:item', 'minecraft:xp_orb', 'minecraft:arrow'] })) ?? []) {
      if (s.dashAcertou.has(m.id) || !safe(() => m.hasComponent('minecraft:health'))) continue;
      if (safe(() => m.matches({ families: ['monster'] })) === false) continue;
      s.dashAcertou.add(m.id);
      safe(() => m.applyDamage(6, { cause: EntityDamageCause.entityAttack, damagingEntity: p }));
      arremessar(m, p.location, 2.2, 0.45);
      particle(p.dimension, 'minecraft:critical_hit_emitter', add(m.location, { x: 0, y: 1, z: 0 }));
      sound(p.dimension, 'mob.olimpo.combate.pancada', m.location, 0.9, 1.2);
    }
  }
}, 1);

/** Ártemis: flechas que perseguem o alvo enquanto dura. */
export function flechasGuiadas(p, ticks) { E(p).guiadasAte = agora() + ticks; }

/** Apolo: a luz da relíquia queima os monstros em volta (com a armadura, mais forte e mais longe). */
export function luzQueima(p, forte) {
  const dim = p.dimension;
  const r = forte ? 10 : 6;
  for (const m of monstros(dim, p.location, r)) {
    safe(() => m.setOnFire(forte ? 8 : 5, true));
    safe(() => m.applyDamage(forte ? 6 : 3, { cause: EntityDamageCause.fire, damagingEntity: p }));
    arremessar(m, p.location, 0.8, 0.2);
  }
  onda(dim, p.location, r, 'minecraft:basic_flame_particle', 4);
}

// ------------------------------------------------------------------ flechas (Ártemis e Apolo)
/** @type {Map<string, {flecha: any, dono: any, ate: number}>} */
const GUIADAS = new Map();
function infinito(arco) { return !!safe(() => /** @type {any} */ (arco.getComponent('minecraft:enchantable')).getEnchantment('infinity')); }
/** Chamada por main.js quando uma flecha de jogador nasce (extra = flecha a mais da Chuva de Ártemis). */
export function registrarFlecha(flecha, dono, extra = false) {
  if (!valid(flecha) || !ehJogador(dono)) return;
  const g = graca(dono);
  const s = E(dono);
  const t = agora();
  if (g === 'artemis') {
    if (s.guiadasAte > t) GUIADAS.set(flecha.id, { flecha, dono, ate: t + 100 });
    // metade das flechas volta para a aljava (não vale para as flechas a mais, nem com Infinidade, nem no criativo)
    const arco = equip(dono, EquipmentSlot.Mainhand);
    const criativo = safe(() => dono.getGameMode()) === GameMode.Creative;
    if (!extra && !criativo && !infinito(arco) && Math.random() < 0.5) {
      system.run(() => {
        const inv = safe(() => /** @type {any} */ (dono.getComponent('minecraft:inventory')).container);
        const sobra = inv ? safe(() => inv.addItem(new ItemStack('minecraft:arrow', 1))) : undefined;
        if (sobra) safe(() => dono.dimension.spawnItem(sobra, dono.location));
      });
    }
  }
  // Apolo de dia: flecha de sol (pega fogo e explode em luz quando acerta)
  if (g === 'apolo' && forcaDoLugar(dono)) {
    safe(() => flecha.addTag('olimpo_sol'));
    safe(() => flecha.setOnFire(10, false));
  }
}
// as flechas guiadas viram para o monstro mais perto na frente delas
system.runInterval(() => {
  const t = agora();
  for (const [id, g] of GUIADAS) {
    const f = g.flecha;
    if (!valid(f) || t > g.ate) { GUIADAS.delete(id); continue; }
    const v = safe(() => f.getVelocity());
    if (!v) continue;
    const vel = len(v);
    if (vel < 0.25) { GUIADAS.delete(id); continue; }   // parou (cravou)
    const dir = norm(v);
    let alvo, melhor = 1e9;
    for (const m of monstros(f.dimension, f.location, 20)) {
      const to = sub(add(m.location, { x: 0, y: 1, z: 0 }), f.location);
      const d = len(to);
      if (d < 0.5 || dot(norm(to), dir) < 0.3) continue;
      if (d < melhor) { melhor = d; alvo = to; }
    }
    if (!alvo) continue;
    const novo = norm(add({ x: dir.x * 0.55, y: dir.y * 0.55, z: dir.z * 0.55 }, { x: norm(alvo).x * 0.45, y: norm(alvo).y * 0.45, z: norm(alvo).z * 0.45 }));
    safe(() => { f.clearVelocity(); f.applyImpulse({ x: novo.x * vel, y: novo.y * vel, z: novo.z * vel }); });
    if (t % 2 === 0) particle(f.dimension, 'minecraft:villager_happy', f.location);
  }
}, 2);
function explosaoDeLuz(f, dono) {
  const dim = f.dimension;
  const loc = f.location;
  for (const m of monstros(dim, loc, 2.8)) {
    safe(() => m.applyDamage(3, { cause: EntityDamageCause.fire, damagingEntity: dono }));
    safe(() => m.setOnFire(3, true));
    arremessar(m, loc, 1, 0.25);
  }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; particle(dim, 'minecraft:basic_flame_particle', add(loc, { x: Math.cos(a) * 1.5, y: 0.4, z: Math.sin(a) * 1.5 })); }
  sound(dim, 'random.explode', loc, 0.4, 1.8);
}
world.afterEvents.projectileHitEntity.subscribe((ev) => {
  const f = ev.projectile;
  if (!safe(() => f.hasTag('olimpo_sol'))) return;
  safe(() => explosaoDeLuz(f, ev.source));
  safe(() => f.removeTag('olimpo_sol'));
});
world.afterEvents.projectileHitBlock.subscribe((ev) => {
  const f = ev.projectile;
  if (!safe(() => f.hasTag('olimpo_sol'))) return;
  safe(() => explosaoDeLuz(f, ev.source));
  safe(() => f.removeTag('olimpo_sol'));
});

// ------------------------------------------------------------------ Loba de Prata (relíquia de Ártemis agachada)
const TAG_LOBA = (p) => `olimpo_loba_${p.id}`;
function acharLoba(p) {
  for (const d of ['overworld', 'nether', 'the_end']) {
    const dim = safe(() => world.getDimension(d));
    const l = safe(() => dim.getEntities({ type: 'minecraft:wolf', tags: [TAG_LOBA(p)] }))?.[0];
    if (l) return l;
  }
  return undefined;
}
function fortalecerLoba(l) {
  eff(l, 'strength', 20000000, 1, false);
  eff(l, 'resistance', 20000000, 0, false);
  eff(l, 'speed', 20000000, 0, false);
  eff(l, 'health_boost', 20000000, 2, false);
  eff(l, 'regeneration', 20000000, 0, false);
}
export function chamarLoba(p) {
  const s = E(p);
  const t = agora();
  const velha = acharLoba(p);
  if (velha) {
    safe(() => velha.teleport(add(p.location, { x: 1, y: 0, z: 1 }), { dimension: p.dimension }));
    actionbar(p, '§fA Loba de Prata veio até você.');
    sound(p.dimension, 'mob.wolf.bark', p.location, 0.8, 1.2);
    return true;
  }
  if (s.lobaVolta > t) { actionbar(p, `§7A Loba de Prata está descansando... volta em §f${Math.ceil((s.lobaVolta - t) / 20)}s§7.`); return false; }
  const dim = p.dimension;
  const loc = add(p.location, { x: 1, y: 0, z: 1 });
  const l = safe(() => dim.spawnEntity('minecraft:wolf', loc));
  if (!l) return false;
  safe(() => /** @type {any} */ (l.getComponent('minecraft:tameable')).tame(p));
  safe(() => l.addTag(TAG_LOBA(p)));
  safe(() => l.addTag('olimpo_loba'));
  safe(() => { l.nameTag = '§fLoba de Prata'; });
  fortalecerLoba(l);
  for (let i = 0; i < 12; i++) particle(dim, 'minecraft:white_smoke_particle', add(loc, { x: Math.random() - 0.5, y: Math.random() * 1.5, z: Math.random() - 0.5 }));
  sound(dim, 'mob.wolf.bark', loc, 1, 0.9);
  actionbar(p, '§fA Loba de Prata atendeu ao seu chamado!');
  return true;
}
world.afterEvents.entityDie.subscribe((ev) => {
  const l = ev.deadEntity;
  if (!safe(() => l.hasTag('olimpo_loba'))) return;
  for (const p of world.getAllPlayers()) {
    if (!safe(() => l.hasTag(TAG_LOBA(p)))) continue;
    E(p).lobaVolta = agora() + 1200;
    actionbar(p, '§7A Loba de Prata caiu... ela volta em 1 minuto.');
  }
});
