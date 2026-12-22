// Lendas do Olimpo — Etapa 2: Hades, o deus mais forte do add-on.
// - Graça de Hades (não vem no sorteio): Toque da Morte (relíquia, sem recarga longa) e Exército dos Mortos (agachado),
//   enxerga no escuro e não pega Wither. A força no escuro fica em armaduras_deuses.js (força do lugar).
// - Vitórias sobre Hades (só quem dá o último golpe): a cada 3 vitórias, uma Romã do Submundo, que troca a graça no
//   Altar do Submundo (sem volta). Com a graça de Hades, cada vitória dá um Selo de Hades: no altar ele vira capacete,
//   peitoral, calças, botas ou o Bidente (você escolhe).
// - Bidente de Hades (Ceifador de Almas): o golpe dá Wither; usar abre a terra na sua frente e joga os monstros para o
//   alto com fogo das almas; quem ele derrota volta como guerreiro do seu exército por 20 s.
// - Física: puxões e empurrões com peso (chefões quase não saem do lugar), guerreiros que saem do chão com tranco,
//   tremor de câmera, partículas de alma e sons.
import { world, system, ItemStack, ItemLockMode, EquipmentSlot, EntityDamageCause, GameMode } from '@minecraft/server';
import { alvos } from './alvos.js';
import { ActionFormData, MessageFormData } from '@minecraft/server-ui';
import { conjuntoDeus } from './armaduras_deuses.js';
import { arremessar } from './poderes_deuses.js';
import { titulo } from './tela.js';

const PLAYER = 'minecraft:player';
const KEY_GRACA = 'olimpo:graca';
/** vitórias sobre Hades que ainda contam para a próxima Romã (zera a cada Romã) */
export const KEY_VITORIAS = 'olimpo:vitorias_hades';
/** todas as vitórias sobre Hades do jogador */
export const KEY_VITORIAS_TOTAL = 'olimpo:vitorias_hades_total';
/** o Cérbero, guardião do templo, já foi vencido neste mundo (o altar de Hades fica aberto para sempre) */
export const KEY_CERBERO_VENCIDO = 'olimpo:cerbero_vencido';
/** alguém já venceu Hades neste mundo (aí Zeus desce no End) */
export const KEY_HADES_VENCIDO = 'olimpo:hades_vencido';
export const GUERREIRO = 'olimpo:sombra_guerreiro';
export const ROMA = 'olimpo:roma_submundo';
export const SELO = 'olimpo:selo_hades';
export const BIDENTE = 'olimpo:bidente_hades';
export const VITORIAS_ROMA = 3;
export const VIDA_GUERREIRO = 400;   // 20 s
export const CD_EXERCITO = 600;      // 30 s
export const MAX_GUERREIROS = 8;     // por jogador (exército + os que o Bidente levanta)
const CD_TERRA = 160;                // Abrir a Terra: 8 s
const DONO = 'olimpo:dono';
/** ordem dos Três Grandes: dá para subir (Poseidon -> Hades -> Zeus), nunca descer */
const ORDEM = { poseidon: 1, hades: 2, zeus: 3 };

/** main.js põe aqui: explicar a graça e trocar a relíquia (depois de comer a Romã). */
export const ganchosHades = { explicar: undefined, novaReliquia: undefined };

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function actionbar(p, t) { safe(() => p.onScreenDisplay.setActionBar(t)); }
function title(p, t, subtitle = '', stay = 60) { titulo(p, t, { stayDuration: stay, subtitle }); }
function ehJogador(e) { return safe(() => e.typeId) === PLAYER; }
function graca(p) { const g = safe(() => p.getDynamicProperty(KEY_GRACA)); return typeof g === 'string' ? g : undefined; }
function isCreative(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
function inventory(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
function hp(e) { return /** @type {any} */ (safe(() => e.getComponent('minecraft:health'))); }
function curar(e, n) { const h = hp(e); if (h && h.currentValue > 0 && h.currentValue < h.effectiveMax) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n))); }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
function aliado(e) { return !!safe(() => e.matches({ families: ['olimpo_aliado'] })); }
function tremor(p, forca = 0.2, tempo = 0.3) { safe(() => p.runCommand(`camerashake add @s ${forca} ${tempo} positional`)); }
const agora = () => system.currentTick;
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const flat = (a) => { const l = Math.hypot(a.x, a.z) || 1; return { x: a.x / l, y: 0, z: a.z / l }; };
const rotY = (v, a) => ({ x: v.x * Math.cos(a) - v.z * Math.sin(a), y: 0, z: v.x * Math.sin(a) + v.z * Math.cos(a) });
function monstros(dim, loc, r) {
  return (safe(() => dim.getEntities({ location: loc, maxDistance: r, families: ['monster'] })) ?? []).filter((m) => !aliado(m));
}
function jogador(id) { return world.getAllPlayers().find((q) => q.id === id); }

/** Uma trilha de almas indo de 'de' até 'para' (aparece aos poucos, como se viajasse). */
function trilhaDeAlmas(dim, de, para, passos = 8) {
  for (let k = 0; k <= passos; k++) {
    const f = k / passos;
    const pos = { x: de.x + (para.x - de.x) * f, y: de.y + (para.y - de.y) * f + Math.sin(f * Math.PI) * 0.6, z: de.z + (para.z - de.z) * f };
    system.runTimeout(() => particle(dim, 'minecraft:soul_particle', pos), k);
  }
}

// ------------------------------------------------------------------ Toque da Morte (relíquia)
/** Suga a vida dos monstros em volta e cura você. Os monstros são puxados para Hades (com peso). */
export function toqueDaMorte(p, forte) {
  const dim = p.dimension;
  const raio = forte ? 12 : 8;
  const dano = forte ? 6 : 4;
  const peito = add(p.location, { x: 0, y: 1.1, z: 0 });
  const alvos = monstros(dim, p.location, raio);
  if (!alvos.length) {
    actionbar(p, '§5Nenhuma alma por perto para colher...');
    return false;
  }
  let cura = 0;
  alvos.forEach((m, i) => {
    const boss = chefe(m);
    safe(() => m.applyDamage(boss ? Math.ceil(dano / 2) : dano, { cause: EntityDamageCause.magic, damagingEntity: p }));
    // a alma é arrancada: o corpo é puxado na direção de Hades (chefões quase nada) e fica lento
    if (dist(m.location, p.location) > 2.5) arremessar(m, p.location, forte ? -2.2 : -1.6, 0.15);
    eff(m, 'slowness', 30, 1);
    if (i < 12) trilhaDeAlmas(dim, add(m.location, { x: 0, y: 1, z: 0 }), peito);
    cura += forte ? 2 : 1;
  });
  curar(p, Math.min(forte ? 8 : 6, cura));
  sound(dim, 'particle.soul_escape', p.location, 1, 0.7);
  sound(dim, 'mob.olimpo.hades.almas', p.location, 0.5, 1.3);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    particle(dim, 'minecraft:soul_particle', add(p.location, { x: Math.cos(a) * 0.8, y: 0.3 + (i % 3) * 0.5, z: Math.sin(a) * 0.8 }));
  }
  tremor(p, 0.12, 0.25);
  actionbar(p, `§5Toque da Morte! §f${alvos.length} alma(s) colhida(s).`);
  return true;
}

// ------------------------------------------------------------------ Exército dos Mortos
/** @type {Map<string, {e: any, dono: string, ate: number}>} */
const EXERCITO = new Map();   // id do guerreiro -> dono e hora de sumir
/** @type {Map<string, number>} */
const RECARGA = new Map();     // id do jogador:poder -> tick em que pode usar de novo

function pronto(p, nome, ticks, texto) {
  const k = p.id + ':' + nome;
  const falta = (RECARGA.get(k) ?? 0) - agora();
  if (falta > 0) { actionbar(p, `§5${texto} descansando... §f${Math.ceil(falta / 20)}s`); return false; }
  RECARGA.set(k, agora() + ticks);
  return true;
}

/** Um lugar livre perto de 'loc' (pés e cabeça no ar, chão firme). */
function lugarLivre(dim, loc) {
  for (const dy of [0, 1, -1, 2]) {
    const pe = { x: Math.floor(loc.x), y: Math.floor(loc.y) + dy, z: Math.floor(loc.z) };
    const b = safe(() => dim.getBlock(pe));
    const cima = safe(() => dim.getBlock(add(pe, { x: 0, y: 1, z: 0 })));
    const chao = safe(() => dim.getBlock(add(pe, { x: 0, y: -1, z: 0 })));
    if (b && cima && chao && safe(() => b.isAir) && safe(() => cima.isAir) && !safe(() => chao.isAir)) return { x: pe.x + 0.5, y: pe.y, z: pe.z + 0.5 };
  }
  return undefined;
}

/** Guerreiros vivos do jogador. */
export function guerreirosDe(p) {
  const lista = [];
  for (const [id, g] of EXERCITO) { if (g.dono === p.id && valid(g.e)) lista.push(id); }
  return lista;
}

/** O guerreiro some numa nuvem de almas. */
function desfazer(e) {
  if (!valid(e)) return;
  const dim = e.dimension;
  const l = e.location;
  for (let i = 0; i < 8; i++) particle(dim, i % 2 ? 'minecraft:soul_particle' : 'minecraft:basic_smoke_particle', add(l, { x: Math.random() - 0.5, y: Math.random() * 2, z: Math.random() - 0.5 }));
  sound(dim, 'particle.soul_escape', l, 0.8, 1.2);
  safe(() => e.remove());
}

/** Um guerreiro sai do chão em 'pos': tranco que empurra os monstros em volta, almas subindo e tremor. */
export function erguerGuerreiro(p, pos, ticks = VIDA_GUERREIRO) {
  const dim = p.dimension;
  // limite por jogador: o mais velho volta para o Submundo
  const meus = guerreirosDe(p);
  while (meus.length >= MAX_GUERREIROS) { const id = meus.shift(); const g = EXERCITO.get(id); EXERCITO.delete(id); if (g) desfazer(g.e); }
  // o chão racha: o tranco joga os monstros para trás e machuca um pouco
  for (const m of monstros(dim, pos, 3.5)) {
    arremessar(m, pos, 1.8, 0.45);
    safe(() => m.applyDamage(3, { cause: EntityDamageCause.magic, damagingEntity: p }));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    particle(dim, 'minecraft:soul_particle', add(pos, { x: Math.cos(a) * 1.1, y: 0.1, z: Math.sin(a) * 1.1 }));
  }
  particle(dim, 'minecraft:basic_smoke_particle', add(pos, { x: 0, y: 0.3, z: 0 }));
  sound(dim, 'mob.warden.emerge', pos, 0.6, 1.5);
  sound(dim, 'particle.soul_escape', pos, 1, 0.8);
  // ele nasce afundado e sobe do chão aos pouquinhos
  const e = safe(() => dim.spawnEntity(GUERREIRO, add(pos, { x: 0, y: -1.4, z: 0 })));
  if (!e) return undefined;
  safe(() => e.setDynamicProperty(DONO, p.id));
  EXERCITO.set(e.id, { e, dono: p.id, ate: agora() + ticks });
  const olhar = flat(p.getViewDirection());
  for (let k = 1; k <= 7; k++) {
    system.runTimeout(() => {
      if (!valid(e)) return;
      safe(() => e.teleport(add(pos, { x: 0, y: -1.4 + k * 0.2, z: 0 }), { facingLocation: add(pos, { x: olhar.x * 4, y: 1.5, z: olhar.z * 4 }) }));
      particle(dim, 'minecraft:soul_particle', add(pos, { x: Math.random() - 0.5, y: 0.2, z: Math.random() - 0.5 }));
    }, k);
  }
  return e;
}

/** Relíquia agachado: 3 guerreiros (5 com a armadura) por 20 s. */
export function exercitoDosMortos(p, forte) {
  if (!pronto(p, 'exercito', CD_EXERCITO, 'Exército dos Mortos')) return false;
  const dim = p.dimension;
  const n = forte ? 5 : 3;
  const dir = flat(p.getViewDirection());
  for (let i = 0; i < n; i++) {
    const d = rotY(dir, (i - (n - 1) / 2) * 0.6);   // em leque, na sua frente
    const alvo = add(p.location, { x: d.x * 2.6, y: 0, z: d.z * 2.6 });
    const pos = lugarLivre(dim, alvo) ?? { ...p.location };
    system.runTimeout(() => { if (valid(p)) erguerGuerreiro(p, pos); }, i * 4);
  }
  for (const q of safe(() => dim.getPlayers({ location: p.location, maxDistance: 16 })) ?? []) tremor(q, q.id === p.id ? 0.35 : 0.2, 0.6);
  sound(dim, 'mob.olimpo.hades.almas', p.location, 1, 0.8);
  title(p, '§5§lExército dos Mortos', `§f${n} guerreiros lutam por você por 20 s`, 30);
  return true;
}

// laço: o exército segue o dono, some na hora certa e solta almas
let volta = 0;
system.runInterval(() => {
  volta++;
  const t = agora();
  for (const [id, g] of EXERCITO) {
    const e = g.e;
    if (!valid(e)) { EXERCITO.delete(id); continue; }
    const dono = jogador(g.dono);
    if (t >= g.ate || !dono || !valid(dono)) { EXERCITO.delete(id); desfazer(e); continue; }
    const longe = dono.dimension.id !== e.dimension.id || dist(dono.location, e.location) > 16;
    if (longe) {
      const d = flat(dono.getViewDirection());
      const pos = lugarLivre(dono.dimension, add(dono.location, { x: -d.x * 2, y: 0, z: -d.z * 2 })) ?? dono.location;
      for (let i = 0; i < 4; i++) particle(e.dimension, 'minecraft:soul_particle', add(e.location, { x: 0, y: i * 0.5, z: 0 }));
      safe(() => e.teleport(pos, { dimension: dono.dimension }));
      particle(dono.dimension, 'minecraft:soul_particle', add(pos, { x: 0, y: 1, z: 0 }));
    }
    if (volta % 3 === 0) particle(e.dimension, 'minecraft:soul_particle', add(e.location, { x: Math.random() * 0.6 - 0.3, y: 0.2, z: Math.random() * 0.6 - 0.3 }));
  }
}, 5);

// golpe do guerreiro: anima, empurra (com peso) e solta almas
world.afterEvents.entityHitEntity.subscribe((ev) => {
  const g = ev.damagingEntity;
  if (safe(() => g.typeId) !== GUERREIRO) return;
  const alvo = ev.hitEntity;
  safe(() => g.playAnimation('animation.olimpo.sombra_guerreiro.golpe', { blendOutTime: 0.15 }));
  if (!valid(alvo)) return;
  arremessar(alvo, g.location, 1.2, 0.25);
  particle(alvo.dimension, 'minecraft:soul_particle', add(alvo.location, { x: 0, y: 1, z: 0 }));
  sound(alvo.dimension, 'mob.olimpo.combate.pancada', alvo.location, 0.6, 1.25);
});
world.afterEvents.entityDie.subscribe((ev) => {
  const e = ev.deadEntity;
  if (safe(() => e.typeId) !== GUERREIRO) return;
  EXERCITO.delete(e.id);
  const l = safe(() => e.location);
  if (l) for (let i = 0; i < 8; i++) particle(e.dimension, 'minecraft:soul_particle', add(l, { x: Math.random() - 0.5, y: Math.random() * 2, z: Math.random() - 0.5 }));
});

// ------------------------------------------------------------------ graça de Hades: imune ao Wither
world.beforeEvents.effectAdd.subscribe((ev) => {
  const e = ev.entity;
  if (String(ev.effectType).replace('minecraft:', '') !== 'wither' || !ehJogador(e) || graca(e) !== 'hades') return;
  ev.cancel = true;
});
world.beforeEvents.entityHurt.subscribe((ev) => {
  if (ev.damageSource.cause !== EntityDamageCause.wither) return;
  const e = ev.hurtEntity;
  if (ehJogador(e) && graca(e) === 'hades') ev.cancel = true;
});

// ------------------------------------------------------------------ Bidente de Hades (Ceifador de Almas)
/** @type {Map<string, {dono: string, ate: number}>} */
const MARCA = new Map();   // monstro ferido pelo Bidente -> quem bateu (se morrer logo, vira guerreiro)

function filhoDeHades(p, avisar = true) {
  if (graca(p) === 'hades') return true;
  if (avisar) actionbar(p, '§5O Bidente só solta os poderes para os filhos de Hades.');
  return false;
}

/** Golpe do Bidente: Wither e um empurrão pesado. */
export function golpeBidente(p, alvo) {
  if (!valid(p) || !valid(alvo) || !filhoDeHades(p, false)) return;
  eff(alvo, 'wither', 100, 1, true);
  MARCA.set(alvo.id, { dono: p.id, ate: agora() + 100 });
  arremessar(alvo, p.location, 1.5, 0.3);
  const dim = alvo.dimension;
  for (let i = 0; i < 4; i++) particle(dim, 'minecraft:soul_particle', add(alvo.location, { x: Math.random() - 0.5, y: 0.6 + Math.random(), z: Math.random() - 0.5 }));
  sound(dim, 'mob.wither.hurt', alvo.location, 0.35, 1.6);
}

/** Abrir a Terra: uma rachadura anda na sua frente e joga os monstros para o alto com fogo das almas. */
export function abrirTerra(p) {
  if (!filhoDeHades(p)) return false;
  if (!pronto(p, 'terra', CD_TERRA, 'O Bidente está')) return false;
  safe(() => p.startItemCooldown('olimpo_bidente', CD_TERRA));
  const dim = p.dimension;
  const dir = flat(p.getViewDirection());
  const base = { ...p.location };
  const atingidos = new Set();
  sound(dim, 'random.explode', base, 0.5, 0.5);
  sound(dim, 'mob.warden.emerge', base, 0.7, 0.8);
  for (const q of safe(() => dim.getPlayers({ location: base, maxDistance: 16 })) ?? []) tremor(q, q.id === p.id ? 0.45 : 0.25, 0.7);
  for (let i = 2; i <= 11; i++) {
    system.runTimeout(() => {
      const ponto = add(base, { x: dir.x * i, y: 0, z: dir.z * i });
      for (const k of [-0.6, 0, 0.6]) {
        const l = add(ponto, { x: -dir.z * k, y: 0.1, z: dir.x * k });
        particle(dim, 'minecraft:soul_particle', l);
        particle(dim, 'minecraft:blue_flame_particle', add(l, { x: 0, y: 0.3, z: 0 }));
      }
      particle(dim, 'minecraft:basic_smoke_particle', ponto);
      sound(dim, 'dig.stone', ponto, 0.8, 0.5);
      for (const m of alvos(dim, ponto, 2.4)) {
        if (atingidos.has(m.id)) continue;
        atingidos.add(m.id);
        safe(() => m.applyDamage(8, { cause: EntityDamageCause.magic, damagingEntity: p }));
        safe(() => m.setOnFire(4, true));
        eff(m, 'wither', 60, 0, true);
        MARCA.set(m.id, { dono: p.id, ate: agora() + 100 });
        // a terra cospe o monstro para o alto (chefões quase não sobem)
        const peso = chefe(m) ? 0.15 : 1;
        safe(() => m.applyImpulse({ x: dir.x * 0.3 * peso, y: 1.0 * peso, z: dir.z * 0.3 * peso }));
        for (let j = 0; j < 4; j++) particle(dim, 'minecraft:soul_particle', add(m.location, { x: 0, y: j * 0.5, z: 0 }));
      }
    }, (i - 2) * 2);
  }
  actionbar(p, '§5Abrir a Terra!');
  return true;
}

// quem o Bidente derrota volta como guerreiro (por 20 s)
world.afterEvents.entityDie.subscribe((ev) => {
  const morto = ev.deadEntity;
  const id = safe(() => morto.id);
  const marca = id && MARCA.get(id);
  if (id) MARCA.delete(id);
  if (safe(() => morto.typeId) === PLAYER || safe(() => morto.matches({ families: ['monster'] })) !== true || aliado(morto)) return;
  const k = ev.damageSource.damagingEntity;
  let dono;
  if (k && ehJogador(k) && equip(k, EquipmentSlot.Mainhand)?.typeId === BIDENTE) dono = k;
  else if (marca && marca.ate >= agora()) dono = jogador(marca.dono);
  if (!dono || !valid(dono) || !filhoDeHades(dono, false)) return;
  const l = safe(() => morto.location);
  if (!l) return;
  const pos = lugarLivre(morto.dimension, l) ?? l;
  system.runTimeout(() => { if (valid(dono)) erguerGuerreiro(dono, pos); }, 10);
  actionbar(dono, '§5A alma voltou para lutar por você!');
});

// limpeza das marcas velhas
system.runInterval(() => { const t = agora(); for (const [id, m] of MARCA) if (m.ate < t) MARCA.delete(id); }, 200);

// ------------------------------------------------------------------ vitórias sobre Hades (só o último golpe)
function itemTrancado(id, lore) {
  const it = new ItemStack(id, 1);
  safe(() => { it.lockMode = ItemLockMode.inventory; });
  safe(() => { it.keepOnDeath = true; });
  safe(() => it.setLore(lore));
  return it;
}
function dar(p, it) {
  const c = inventory(p);
  const sobra = c ? safe(() => c.addItem(it)) : it;
  if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location));
}
export function quantos(p, id) {
  const c = inventory(p);
  let n = 0;
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) n += it.amount; }
  return n;
}
function gastar(p, id) {
  const c = inventory(p);
  if (!c) return false;
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i);
    if (!it || it.typeId !== id) continue;
    if (it.amount > 1) { it.amount -= 1; c.setItem(i, it); } else c.setItem(i, undefined);
    return true;
  }
  return false;
}
/** Pode trocar a graça pela de Hades? (dá para subir entre os Três Grandes, nunca descer) */
export function podeVirarHades(g) { return (ORDEM[g] ?? 0) < ORDEM.hades; }

function festa(p, cor = 'minecraft:soul_particle') {
  const dim = p.dimension;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particle(dim, cor, add(p.location, { x: Math.cos(a) * 1.3, y: 0.2 + (i % 4) * 0.5, z: Math.sin(a) * 1.3 }));
  }
}

/** Hades caiu: quem deu o último golpe ganha a vitória (o guerreiro do exército conta para o dono). */
export function vitoriaSobreHades(p) {
  if (!valid(p)) return;
  const total = ((/** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_TOTAL)))) ?? 0) + 1;
  safe(() => p.setDynamicProperty(KEY_VITORIAS_TOTAL, total));
  const g = graca(p);
  if (g === 'hades') {
    dar(p, itemTrancado(SELO, ['§7Toque no Altar do Submundo e escolha:', '§7capacete, peitoral, calças, botas ou o Bidente']));
    festa(p);
    title(p, '§5Selo de Hades!', '§fLeve ao Altar do Submundo e escolha o prêmio', 70);
    p.sendMessage(`§5Selo de Hades! §f(vitória nº ${total}) No §4Altar do Submundo§f, o selo vira §ecapacete, peitoral, calças, botas§f ou o §5Bidente de Hades§f — você escolhe.`);
    return;
  }
  if (!podeVirarHades(g)) {
    p.sendMessage('§eFilhos de Zeus não descem ao Submundo: a graça de Zeus não pode ser trocada pela de Hades.');
    return;
  }
  const v = ((/** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS)))) ?? 0) + 1;
  if (v >= VITORIAS_ROMA) {
    safe(() => p.setDynamicProperty(KEY_VITORIAS, 0));
    dar(p, itemTrancado(ROMA, ['§7Toque no Altar do Submundo para trocar', '§7a sua graça pela de Hades (sem volta)']));
    festa(p);
    title(p, '§5Romã do Submundo!', '§fHades reconhece a sua força', 80);
    p.sendMessage('§5Romã do Submundo! §fNo §4Altar do Submundo§f ela troca a sua graça pela de §5Hades§f, o deus mais forte. §cA troca não tem volta.');
  } else {
    safe(() => p.setDynamicProperty(KEY_VITORIAS, v));
    p.sendMessage(`§5Vitória sobre Hades: §f${v}/${VITORIAS_ROMA}. §7Com ${VITORIAS_ROMA} vitórias (dando o último golpe) você ganha a Romã do Submundo.`);
  }
}

world.afterEvents.entityDie.subscribe((ev) => {
  const morto = ev.deadEntity;
  const id = safe(() => morto.typeId);
  if (id === 'olimpo:cerbero') { cerberoVencido(); return; }
  if (id !== 'olimpo:hades') return;
  if (!world.getDynamicProperty(KEY_HADES_VENCIDO)) {
    world.setDynamicProperty(KEY_HADES_VENCIDO, true);
    system.runTimeout(() => {
      for (const q of world.getAllPlayers()) q.sendMessage('§5Hades foi vencido pela primeira vez! §fO Submundo se curvou. Agora falta só o rei dos deuses...');
    }, 100);
  }
  const k = ev.damageSource.damagingEntity;
  let p;
  if (k && ehJogador(k)) p = k;
  else if (k && safe(() => k.typeId) === GUERREIRO) p = jogador(/** @type {string} */ (safe(() => k.getDynamicProperty(DONO))) ?? '');
  if (p) system.runTimeout(() => vitoriaSobreHades(p), 40);
});

// ------------------------------------------------------------------ Cérbero, o guardião do templo
function cerberoVencido() {
  if (world.getDynamicProperty(KEY_CERBERO_VENCIDO)) return;
  world.setDynamicProperty(KEY_CERBERO_VENCIDO, true);
  for (const q of world.getAllPlayers()) {
    if (safe(() => q.dimension.id) !== 'minecraft:nether') continue;
    system.runTimeout(() => { if (valid(q)) title(q, '§4O guardião caiu!', '§fO Altar do Submundo está aberto para sempre', 90); }, 80);
    q.sendMessage('§4O Cérbero foi vencido! §fO §4Altar do Submundo§f está aberto: lá você chama §5Hades§f (32 lingotes de ouro) e usa as Romãs e os Selos.');
  }
}

// ------------------------------------------------------------------ Altar do Submundo: Romã e Selos
/** Comer a Romã: troca a graça pela de Hades (pede confirmação, porque não tem volta). */
export function comerRoma(p) {
  const g = graca(p);
  if (g === 'hades') { actionbar(p, '§5Você já é filho de Hades.'); return; }
  if (!podeVirarHades(g)) { actionbar(p, '§eA graça de Zeus não desce ao Submundo.'); return; }
  const form = new MessageFormData()
    .title('§5Romã do Submundo')
    .body('Comer a Romã troca a sua graça pela de §5Hades§r.\n\n§cA troca não tem volta:§r a graça de agora some para sempre e a armadura dela não serve mais.\n\nQuer comer a Romã?')
    .button1('§5Sim, comer a Romã')
    .button2('Agora não');
  form.show(p).then((r) => {
    if (r.canceled || r.selection !== 0 || !valid(p)) return;
    if (graca(p) === 'hades' || !podeVirarHades(graca(p))) return;
    if (!isCreative(p) && !gastar(p, ROMA)) { actionbar(p, '§cCadê a Romã?'); return; }
    virarHades(p);
  }).catch(() => {});
}

/** A troca: a graça vira a de Hades, com escuridão, almas e tremor. */
export function virarHades(p) {
  safe(() => p.setDynamicProperty(KEY_GRACA, 'hades'));
  safe(() => p.setDynamicProperty(KEY_VITORIAS, 0));
  const dim = p.dimension;
  eff(p, 'darkness', 60, 0);
  tremor(p, 0.6, 1.2);
  sound(dim, 'mob.wither.spawn', p.location, 0.6, 0.6);
  sound(dim, 'random.eat', p.location, 1, 0.7);
  for (let k = 0; k < 6; k++) system.runTimeout(() => { if (valid(p)) festa(p); }, k * 4);
  if (ganchosHades.novaReliquia) safe(() => ganchosHades.novaReliquia(p));
  system.runTimeout(() => {
    if (!valid(p)) return;
    title(p, '§5§lGraça de Hades', '§fO Submundo agora é seu', 90);
    if (ganchosHades.explicar) safe(() => ganchosHades.explicar(p));
  }, 40);
}

const PREMIOS = [
  { id: 'olimpo:capacete_hades', nome: 'Capacete de Hades' }, { id: 'olimpo:peitoral_hades', nome: 'Peitoral de Hades' },
  { id: 'olimpo:calcas_hades', nome: 'Calças de Hades' }, { id: 'olimpo:botas_hades', nome: 'Botas de Hades' },
  { id: BIDENTE, nome: 'Bidente de Hades' },
];
function jaTem(p, id) {
  if (quantos(p, id) > 0) return true;
  for (const s of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
    if (equip(p, s)?.typeId === id) return true;
  }
  return false;
}

/** Usar um Selo: o jogador escolhe a peça (ou o Bidente). */
export function usarSelo(p) {
  if (graca(p) !== 'hades') { actionbar(p, '§5Os Selos de Hades só respondem aos filhos de Hades.'); return; }
  const n = quantos(p, SELO);
  const form = new ActionFormData()
    .title('§5Selo de Hades')
    .body(`Escolha o que o Selo vira (gasta 1 Selo).\nVocê tem: §5${n} Selo(s)§r`);
  for (const pr of PREMIOS) form.button(`§5${pr.nome}${jaTem(p, pr.id) ? '\n§8(você já tem um)' : ''}`, `textures/items/${pr.id.replace(':', '_')}`);
  form.show(p).then((r) => {
    if (r.canceled || r.selection === undefined || !valid(p)) return;
    const pr = PREMIOS[r.selection];
    if (!pr || graca(p) !== 'hades') return;
    if (!isCreative(p) && !gastar(p, SELO)) { actionbar(p, '§cVocê não tem Selo de Hades.'); return; }
    const it = new ItemStack(pr.id, 1);
    safe(() => it.setLore(pr.id === BIDENTE ? ['§7Ceifador de Almas', '§7Golpe: Wither. Usar: Abrir a Terra', '§7Só os filhos de Hades soltam os poderes'] : ['§7Só os filhos de Hades podem usar']));
    dar(p, it);
    const dim = p.dimension;
    festa(p);
    tremor(p, 0.3, 0.5);
    sound(dim, 'random.anvil_use', p.location, 0.6, 0.6);
    sound(dim, 'particle.soul_escape', p.location, 1, 0.9);
    title(p, `§5${pr.nome}`, '§fo Selo de Hades se transformou', 60);
  }).catch(() => {});
}

// ------------------------------------------------------------------ registro do Bidente
system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:bidente', {
    onHitEntity(e) { const quem = e.attackingEntity; const alvo = e.hitEntity; if (e.hadEffect && ehJogador(quem)) system.run(() => safe(() => golpeBidente(quem, alvo))); },
    onUse(e) { const p = e.source; system.run(() => safe(() => abrirTerra(p))); },
  });
});

world.afterEvents.playerLeave.subscribe((ev) => {
  for (const k of RECARGA.keys()) if (k.startsWith(ev.playerId + ':')) RECARGA.delete(k);
});
