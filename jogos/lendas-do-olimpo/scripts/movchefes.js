// Lendas do Olimpo — movimentos dos chefões dos covis (Parte 4 do realismo).
// As animações ficam em RP/animations (geradas por gen/anims_covis.py) e a duração de cada uma vem de
// movchefes_dados.js (gerado pelo build). Aqui só se escolhe QUAL movimento toca e QUANDO:
//   - controlador "olimpo_acao": um movimento por vez (golpe, combo, investida, tonto, fúria, pisão, arremesso...);
//     um novo troca o anterior, como um corpo de verdade que larga um gesto para começar outro;
//   - controlador "olimpo_reacao": reações que se somam ao que estiver tocando (cabeça nova da Hidra, medo do fogo).
// Movimentos sem fim (o Minotauro raspando o chão, a corrida da investida, a Medusa encarando) valem por um prazo que
// quem chamou renova; se ninguém renovar (o chefão saiu do combate, a investida foi cancelada), eles terminam sozinhos
// com o movimento de saída (recupera / olhar_fim) e o chefão nunca fica travado numa pose.
import { world, system } from '@minecraft/server';
import { DURACAO, REACAO, QUADROS } from './movchefes_dados.js';
import { SONS } from './sons_dados.js';

export { QUADROS };

const CTL_ACAO = 'olimpo_acao';
const CTL_REACAO = 'olimpo_reacao';
/** movimento de saída de cada movimento sem fim */
const FIM = { investida: 'recupera', carga: 'recupera', olhar: 'olhar_fim' };
/** movimentos que não seguram o chefão (um golpe comum pode cortar) */
const LEVES = new Set(['olhar', 'olhar_fim', 'recupera']);
const HIDRA = ['golpe', 'golpe2', 'golpe3'];

/** @template T @param {() => T} f @returns {T | undefined} */
function safe(f) { try { return f(); } catch (e) { return undefined; } }
const valid = (e) => !!e && safe(() => e.isValid) === true;
const agora = () => system.currentTick;

/** @type {Map<string, { e: any, nome: string, ate: number, semFim: boolean }>} */
const EST = new Map();
/** @type {Map<string, { e: any, nome: string, ate: number }>} */
const PENDENTE = new Map();

/** O chefão tem esse movimento? (só os 4 chefões dos covis têm; para os outros tudo aqui não faz nada) */
export function temMov(e, nome) {
  const d = DURACAO[safe(() => e.typeId)];
  return !!d && d[nome] !== undefined && !REACAO.has(nome);
}

/**
 * Toca um movimento de ação (troca o que estiver tocando).
 * @param {number} [por] para os movimentos sem fim: por quantos tiques valem sem ser renovados
 */
export function acao(e, nome, por = 40) {
  const id = safe(() => e.typeId);
  const d = id && DURACAO[id];
  if (!d || d[nome] === undefined || REACAO.has(nome)) return false;
  const dur = d[nome];
  const semFim = dur < 0;
  const opcoes = { controller: CTL_ACAO, blendOutTime: 0.2 };
  if (semFim) opcoes.stopExpression = '0'; // segura a pose até o script trocar
  safe(() => e.playAnimation(`animation.olimpo.${id.slice(7)}.${nome}`, opcoes));
  EST.set(e.id, { e, nome, ate: agora() + (semFim ? por : dur), semFim });
  if (nome === 'furia') rugir(e, id);
  return true;
}

/** O rugido da fúria: o grito do chefão mais forte e mais grave. */
function rugir(e, id) {
  const som = `mob.olimpo.${id.slice(7)}.grito`;
  if (SONS.has(som)) safe(() => e.dimension.playSound(som, e.location, { volume: 2, pitch: 0.8 }));
}

/** Reação que se soma ao movimento atual (Hidra: cabeça nascendo, medo do fogo). */
export function reacao(e, nome) {
  const id = safe(() => e.typeId);
  if (!id || !REACAO.has(nome) || DURACAO[id]?.[nome] === undefined) return false;
  safe(() => e.playAnimation(`animation.olimpo.${id.slice(7)}.${nome}`, { controller: CTL_REACAO, blendOutTime: 0.2 }));
  return true;
}

/** Nome do movimento tocando agora (ou undefined). */
export function ultima(e) {
  const s = EST.get(e.id);
  return s && s.ate > agora() ? s.nome : undefined;
}

/** O chefão está no meio de um movimento que segura o corpo (combo, investida, tonto, pisão...). */
export function ocupado(e) {
  const s = EST.get(e.id);
  return !!s && s.ate > agora() && !LEVES.has(s.nome);
}

/** Renova um movimento sem fim (ex.: a Medusa encarando): só toca de novo se ele não for o atual. */
export function manter(e, nome, por) {
  const s = EST.get(e.id);
  if (s && s.nome === nome && s.ate > agora()) { s.ate = agora() + por; return true; }
  if (ocupado(e)) return false;
  return acao(e, nome, por);
}

/** Toca assim que o chefão estiver livre (ex.: o rugido da fúria não corta o combo no meio). */
export function quandoLivre(e, nome, espera = 200) {
  if (!temMov(e, nome)) return false;
  if (!ocupado(e)) return acao(e, nome);
  PENDENTE.set(e.id, { e, nome, ate: agora() + espera });
  return true;
}

/**
 * Golpe comum do chefão (fisica.golpe chama). Volta:
 *  null  - não é chefão de covil (a física toca o golpe dela);
 *  true  - tocou o golpe;
 *  false - o chefão está num movimento maior (combo, investida, pisão...): fica só o som, o movimento já mostra o golpe.
 */
export function golpeChefe(e) {
  const id = safe(() => e.typeId);
  if (!id || !DURACAO[id]) return null;
  if (ocupado(e)) return false;
  const nome = id === 'olimpo:hidra' ? HIDRA[Math.floor(Math.random() * HIDRA.length)] : 'golpe';
  return acao(e, nome);
}

// vigia: termina os movimentos sem fim que ninguém renovou e toca os que esperavam o chefão ficar livre
system.runInterval(() => {
  const t = agora();
  for (const [id, s] of EST) {
    if (!valid(s.e)) { EST.delete(id); PENDENTE.delete(id); continue; }
    if (!s.semFim || s.ate > t) continue;
    const fim = FIM[s.nome];
    if (fim && temMov(s.e, fim)) acao(s.e, fim);
    else EST.delete(id);
  }
  for (const [id, p] of PENDENTE) {
    if (!valid(p.e) || p.ate <= t) { PENDENTE.delete(id); continue; }
    if (!ocupado(p.e)) { PENDENTE.delete(id); acao(p.e, p.nome); }
  }
}, 4);

world.afterEvents.entityRemove.subscribe((ev) => { EST.delete(ev.removedEntityId); PENDENTE.delete(ev.removedEntityId); });
