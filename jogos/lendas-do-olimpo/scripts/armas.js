// Lendas do Olimpo — poderes especiais das armas dos chefões.
// Machado do Minotauro: Onda de Terra. Martelo do Ciclope: Terremoto.
// Arco da Hidra: nuvem de veneno onde a flecha cai. Égide: Reflexo de Atena.
// Foice de Cronos: deixa lento e, agachado, congela os monstros em volta. Ampulheta do Tempo: troca dia e noite.
import { world, system, EntityDamageCause, EquipmentSlot } from '@minecraft/server';

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => norm({ x: a.x, y: 0, z: a.z });
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
function eff(e, id, ticks, amplifier = 0, showParticles = true) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function chefe(e) { return !!safe(() => e.matches({ families: ['olimpo_chefe'] })); }
function monstros(dim, loc, r) { return safe(() => dim.getEntities({ location: loc, maxDistance: r, families: ['monster'] })) ?? []; }
function bater(alvo, dano, quem) { safe(() => alvo.applyDamage(dano, { cause: EntityDamageCause.entityAttack, damagingEntity: quem })); }

const RECARGA = new Map();
/** true se pode usar; senão mostra quanto falta */
function pronto(p, nome, ticks, item) {
  const k = p.id + ':' + nome;
  const falta = (RECARGA.get(k) ?? 0) - system.currentTick;
  if (falta > 0) { safe(() => p.onScreenDisplay.setActionBar(`§7Ainda descansando... §f${Math.ceil(falta / 20)}s`)); return false; }
  RECARGA.set(k, system.currentTick + ticks);
  safe(() => p.startItemCooldown(item, ticks));
  return true;
}

// ------------------------------------------------------------------ Machado do Minotauro: Onda de Terra
const TERRA = /(grass_block|dirt|stone|sand|gravel|deepslate|andesite|diorite|granite|tuff|podzol|mud|snow|terracotta|quartz|brick|calcite|netherrack|end_stone|mycelium|clay|basalt|blackstone)/;

/** levanta um bloco por um instante (só visual: depois volta a ser ar) */
function levantarBloco(dim, x, z, yRef) {
  let chao;
  for (let y = Math.floor(yRef) + 1; y >= Math.floor(yRef) - 2; y--) {
    const b = safe(() => dim.getBlock({ x, y, z }));
    if (b && !safe(() => b.isAir) && !safe(() => b.isLiquid)) { chao = b; break; }
  }
  if (!chao) return;
  const cima = safe(() => chao.above());
  if (!cima || !safe(() => cima.isAir)) return;
  const tipo = TERRA.test(chao.typeId) ? chao.permutation : 'minecraft:dirt';
  const colocado = typeof tipo === 'string' ? tipo : chao.typeId;
  const onde = { ...cima.location };
  safe(() => (typeof tipo === 'string' ? cima.setType(tipo) : cima.setPermutation(tipo)));
  particle(dim, 'minecraft:falling_dust_gravel_particle', add(onde, { x: 0.5, y: 1, z: 0.5 }));
  // volta a ser ar (só se ainda for o bloco que a onda colocou)
  system.runTimeout(() => {
    const agora = safe(() => dim.getBlock(onde));
    if (agora && safe(() => agora.typeId) === colocado) safe(() => agora.setType('minecraft:air'));
  }, 6);
}

export function ondaDeTerra(p) {
  if (!pronto(p, 'onda', 240, 'olimpo_onda')) return;
  const dim = p.dimension;
  const dir = flat(p.getViewDirection());
  const lado = { x: -dir.z, y: 0, z: dir.x };
  const base = { ...p.location };
  const atingidos = new Set();
  sound(dim, 'random.explode', base, 0.5, 0.6);
  safe(() => p.runCommand('camerashake add @s 0.3 0.4 positional'));
  for (let i = 2; i <= 9; i++) {
    system.runTimeout(() => {
      const ponto = add(base, { x: dir.x * i, y: 0, z: dir.z * i });
      for (const k of [-1, 0, 1]) levantarBloco(dim, Math.floor(ponto.x + lado.x * k), Math.floor(ponto.z + lado.z * k), base.y - 1);
      sound(dim, 'dig.stone', ponto, 1, 0.7);
      for (const m of monstros(dim, ponto, 2.2)) {
        if (atingidos.has(m.id)) continue;
        atingidos.add(m.id);
        bater(m, 8, p);
        const forca = chefe(m) ? 0.4 : 1.4;
        safe(() => m.applyKnockback({ x: dir.x * forca, z: dir.z * forca }, chefe(m) ? 0.2 : 0.6));
      }
    }, (i - 2) * 2);
  }
  safe(() => p.onScreenDisplay.setActionBar('§6Onda de Terra!'));
}

// ------------------------------------------------------------------ Martelo do Ciclope: Terremoto
export function terremoto(p) {
  if (!pronto(p, 'terremoto', 300, 'olimpo_terremoto')) return;
  const dim = p.dimension;
  const c = { ...p.location };
  sound(dim, 'random.explode', c, 1, 0.5);
  sound(dim, 'random.anvil_land', c, 0.7, 0.5);
  safe(() => p.runCommand('camerashake add @a[r=12] 0.7 0.9 positional'));
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    for (const r of [2, 4]) particle(dim, 'minecraft:falling_dust_gravel_particle', add(c, { x: Math.cos(ang) * r, y: 0.3, z: Math.sin(ang) * r }));
  }
  particle(dim, 'minecraft:huge_explosion_emitter', c);
  let n = 0;
  for (const m of monstros(dim, c, 6)) {
    n++;
    bater(m, 6, p);
    eff(m, 'slowness', 60, 1);
    const d = flat(sub(m.location, c));
    const forca = chefe(m) ? 0.4 : 1.6;
    safe(() => m.applyKnockback({ x: d.x * forca, z: d.z * forca }, chefe(m) ? 0.2 : 0.55));
  }
  safe(() => p.onScreenDisplay.setActionBar(n ? `§eTerremoto! ${n} monstro(s) jogados longe.` : '§eTerremoto!'));
}

// ------------------------------------------------------------------ Foice de Cronos: o tempo para
/** cada golpe deixa o inimigo bem lento; agachado, congela os monstros em volta por 3 s (recarga 20 s) */
export function golpeFoice(p, alvo) {
  if (!valid(alvo)) return;
  eff(alvo, 'slowness', 60, chefe(alvo) ? 1 : 3);
  particle(alvo.dimension, 'minecraft:falling_dust_sand_particle', add(alvo.location, { x: 0, y: 1, z: 0 }));
  if (!safe(() => p.isSneaking)) return;
  if (!pronto(p, 'tempo', 400, 'olimpo_tempo')) return;
  congelarEmVolta(p);
}

function congelarEmVolta(p) {
  const dim = p.dimension;
  const c = { ...p.location };
  sound(dim, 'block.bell.hit', c, 1, 0.5);
  for (const r of [2, 4, 6]) {
    for (let a = 0; a < 360; a += 360 / (r * 4)) {
      const t = (a * Math.PI) / 180;
      particle(dim, 'minecraft:totem_particle', add(c, { x: Math.cos(t) * r, y: 0.3, z: Math.sin(t) * r }));
    }
  }
  let n = 0;
  for (const m of monstros(dim, c, 6)) {
    n++;
    if (chefe(m)) { eff(m, 'slowness', 60, 2); continue; } // os chefões só ficam lentos
    eff(m, 'slowness', 60, 10, false);
    eff(m, 'weakness', 60, 10, false);
    const onde = { ...m.location };
    let k = 0;
    const id = system.runInterval(() => {
      k++;
      if (!valid(m) || k > 30) { system.clearRun(id); return; }
      safe(() => m.teleport(onde));
      if (k % 5 === 0) particle(dim, 'minecraft:falling_dust_sand_particle', add(onde, { x: 0, y: 1.5, z: 0 }));
    }, 2);
  }
  safe(() => p.onScreenDisplay.setActionBar(n ? `§6O tempo parou! ${n} monstro(s) congelado(s) por 3s.` : '§6O tempo parou!'));
}

// ------------------------------------------------------------------ Ampulheta do Tempo: troca o dia pela noite (e a noite pelo dia)
export function usarAmpulheta(p) {
  if (!pronto(p, 'ampulheta', 6000, 'olimpo_ampulheta')) return;
  const t = world.getTimeOfDay();
  const eraDia = t < 12500 || t >= 23000;
  world.setTimeOfDay(eraDia ? 13000 : 1000);
  const dim = p.dimension;
  sound(dim, 'block.bell.hit', p.location, 1, eraDia ? 0.6 : 1.2);
  for (let i = 0; i < 20; i++) {
    const a = i * 0.6;
    particle(dim, 'minecraft:totem_particle', add(p.location, { x: Math.cos(a) * 1.2, y: i * 0.12, z: Math.sin(a) * 1.2 }));
  }
  const msg = eraDia ? '§9A Ampulheta do Tempo trouxe a noite.' : '§eA Ampulheta do Tempo trouxe o dia.';
  for (const q of world.getAllPlayers()) safe(() => q.onScreenDisplay.setActionBar(msg));
}

// ------------------------------------------------------------------ Arco da Hidra: nuvem de veneno
function nuvemDeVeneno(dim, loc, dono) {
  sound(dim, 'random.fizz', loc, 0.6, 0.7);
  let n = 0;
  const id = system.runInterval(() => {
    n++;
    for (let i = 0; i < 4; i++) particle(dim, 'minecraft:villager_happy', add(loc, { x: (Math.random() - 0.5) * 4, y: 0.2 + Math.random(), z: (Math.random() - 0.5) * 4 }));
    particle(dim, 'minecraft:basic_smoke_particle', add(loc, { x: 0, y: 0.5, z: 0 }));
    for (const m of monstros(dim, loc, 2.5)) eff(m, 'poison', 40, 0);
    if (n >= 10) system.clearRun(id);
  }, 10);
}

for (const sinal of ['projectileHitBlock', 'projectileHitEntity']) {
  /** @type {any} */ (world.afterEvents)[sinal].subscribe((ev) => {
    const pr = ev.projectile;
    if (!safe(() => pr.hasTag('olimpo_veneno')) || safe(() => pr.hasTag('olimpo_nuvem'))) return;
    safe(() => pr.addTag('olimpo_nuvem')); // uma nuvem por flecha
    const loc = safe(() => ({ ...ev.location })) ?? safe(() => ({ ...pr.location }));
    if (loc) nuvemDeVeneno(ev.dimension ?? pr.dimension, loc);
  });
}

// ------------------------------------------------------------------ Égide: Reflexo de Atena
world.afterEvents.entityHurt.subscribe((ev) => {
  const p = ev.hurtEntity;
  if (safe(() => p.typeId) !== 'minecraft:player') return;
  const src = ev.damageSource;
  if (src.cause === EntityDamageCause.thorns) return;
  const quem = src.damagingEntity;
  if (!quem || quem.id === p.id || !valid(quem)) return;
  const of = safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(EquipmentSlot.Offhand));
  if (!of || of.typeId !== 'olimpo:egide') return;
  const volta = Math.max(1, Math.round(ev.damage * 0.3));
  safe(() => quem.applyDamage(volta, { cause: EntityDamageCause.thorns, damagingEntity: p }));
  particle(p.dimension, 'minecraft:critical_hit_emitter', add(quem.location, { x: 0, y: 1, z: 0 }));
});

// ------------------------------------------------------------------ explica o poder na primeira vez que segura a arma
const DICAS = {
  'olimpo:machado_duplo': '§6Machado Duplo do Minotauro: §fuse (como uma relíquia) para soltar a §6Onda de Terra§f, que joga os monstros para a frente. Recarga 12s.',
  'olimpo:martelo_ciclope': '§6Martelo do Ciclope: §fuse para dar um §6Terremoto§f que joga longe os monstros em volta. Recarga 15s.',
  'olimpo:foice_cronos': '§6Foice de Cronos: §fcada golpe deixa o inimigo bem lento. §6Agache e golpeie§f para parar o tempo: os monstros em volta ficam congelados por 3s. Recarga 20s.',
  'olimpo:ampulheta_tempo': '§6Ampulheta do Tempo: §fuse para trocar o dia pela noite (ou a noite pelo dia). Recarga 5 minutos.',
};
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    const it = safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(EquipmentSlot.Mainhand));
    const dica = it && DICAS[it.typeId];
    if (!dica) continue;
    const k = 'olimpo:dica_' + it.typeId.split(':')[1];
    if (safe(() => p.getDynamicProperty(k))) continue;
    safe(() => p.setDynamicProperty(k, true));
    safe(() => p.sendMessage(dica));
  }
}, 20);
