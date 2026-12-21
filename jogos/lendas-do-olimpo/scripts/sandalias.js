// Lendas do Olimpo — Sandálias Aladas: qualquer jogador usa, com ou sem graça (nos pés, no lugar das outras botas).
// Receita: 4 penas nos cantos, 4 lingotes de ouro nos lados e 1 Adamante no meio.
// - Anda e corre 20% mais rápido; pulo duplo (aperte PULAR de novo no ar); não leva dano de queda (pousa macio).
// - Voo curto: segure PULAR no ar, até 5 s de energia (a barra enche de volta no chão). O voo usa o mesmo motor dos
//   voos dos deuses, em armaduras_deuses.js; a graça de Hermes continua melhor (sem limite e mais rápida).
// As asas batem sozinhas no desenho (gen/armas_arena_pacote.anim_sandalias): devagar no chão, forte no ar.
// (este arquivo não importa armas_deuses.js: armaduras_deuses.js precisa dele antes, e daria volta)
import { world, system, EquipmentSlot, MolangVariableMap } from '@minecraft/server';
import { tocarMovimento } from './movimentos.js';

export const SANDALIAS = 'olimpo:sandalias_aladas';
export const PULO = { sobe: 0.6, frente: 0.22 };

function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
const rnd = (a, b) => a + Math.random() * (b - a);
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

function particula(dim, nome, loc, dir, vel) {
  safe(() => {
    const mv = new MolangVariableMap();
    mv.setVector3('variable.dir', dir);
    mv.setFloat('variable.vel', vel);
    dim.spawnParticle('olimpo:' + nome, loc, mv);
  });
}
function som(dim, ev, loc, volume = 1, pitch = 1) { safe(() => dim.playSound('mob.olimpo.armas.' + ev, loc, { volume, pitch: pitch * rnd(0.95, 1.05) })); }

export function temSandalias(p) {
  return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(EquipmentSlot.Feet)?.typeId) === SANDALIAS;
}
/** peninhas soltando dos calcanhares */
export function penas(p, n, forca = 1) {
  const l = p.location;
  for (let k = 0; k < n; k++) {
    const a = rnd(0, Math.PI * 2);
    particula(p.dimension, 'pena', add(l, { x: Math.cos(a) * 0.3, y: rnd(0.1, 0.4), z: Math.sin(a) * 0.3 }), { x: Math.cos(a), y: rnd(-0.3, 0.5), z: Math.sin(a) }, forca * rnd(0.6, 1.4));
  }
}
/** O pulo no ar: as asinhas batem e o corpo sobe de novo, levado para onde ele já ia. */
export function puloDuplo(p) {
  const v = safe(() => p.getVelocity()) ?? { x: 0, y: 0, z: 0 };
  const d = safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const l = Math.hypot(d.x, d.z) || 1;
  safe(() => p.applyKnockback({ x: v.x * 1.1 + (d.x / l) * PULO.frente, z: v.z * 1.1 + (d.z / l) * PULO.frente }, PULO.sobe));
  tocarMovimento(p, 'pulo_duplo');
  som(p.dimension, 'pulo_asas', p.location, 0.9);
  penas(p, 8, 1.6);
}
/** Pousou de alto sem se machucar: as asas seguram a queda no fim. */
export function pousoMacio(p) {
  som(p.dimension, 'asinha', p.location, 0.9, 0.85);
  penas(p, 14, 2);
}

// 20% mais rápido (Velocidade I), sem tirar uma Velocidade melhor; e a explicação na primeira vez
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    if (!temSandalias(p)) continue;
    const ja = safe(() => p.getEffect('speed'));
    if (!ja || ja.amplifier === 0) safe(() => p.addEffect('speed', 30, { amplifier: 0, showParticles: false }));
    if (safe(() => p.isSprinting) && safe(() => p.isOnGround)) {   // correndo: uma pena de vez em quando
      if (Math.random() < 0.35) penas(p, 1, 0.8);
    }
    if (safe(() => p.getDynamicProperty('olimpo:dica_sandalias'))) continue;
    safe(() => p.setDynamicProperty('olimpo:dica_sandalias', true));
    safe(() => p.sendMessage('§fSandálias Aladas: §7você corre 20% mais rápido e não se machuca caindo. §fPulo duplo: §7aperte PULAR de novo no ar. §fVoo curto: §7segure PULAR no ar (até 5 s; recarrega no chão).'));
  }
}, 10);
