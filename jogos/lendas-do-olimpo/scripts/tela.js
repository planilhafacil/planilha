// Títulos na tela. O mini mapa também usa o título (escondido), então ele espera
// um título de verdade (aviso, nome de chefão...) terminar antes de atualizar.
import { system } from '@minecraft/server';

/** @type {Map<string, number>} */
const ocupado = new Map();

/**
 * Mostra um título de verdade.
 * @param {import('@minecraft/server').Player} p
 * @param {string} texto
 * @param {{ fadeInDuration?: number, stayDuration?: number, fadeOutDuration?: number, subtitle?: string }} [opcoes]
 */
export function titulo(p, texto, opcoes = {}) {
  const o = { fadeInDuration: 8, stayDuration: 50, fadeOutDuration: 15, subtitle: '', ...opcoes };
  ocupado.set(p.id, system.currentTick + o.fadeInDuration + o.stayDuration + o.fadeOutDuration + 2);
  try { p.onScreenDisplay.setTitle(texto, o); } catch (e) { /* jogador saiu */ }
}

/** O mini mapa pode mandar o título agora? @param {import('@minecraft/server').Player} p */
export function tituloLivre(p) {
  return (ocupado.get(p.id) ?? 0) <= system.currentTick;
}
