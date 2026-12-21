// Lendas do Olimpo — recadinhos entre as partes do jogo (sem importar nada, para não dar laço de importação).
// Uma parte avisa ("emitir") e outra escuta ("ouvir"). Ex.: o combate avisa "defesa" e as missões contam.

/** @type {Map<string, Function[]>} */
const OUVINTES = new Map();

/** Escuta um aviso. @param {string} nome @param {(...args: any[]) => void} fn */
export function ouvir(nome, fn) {
  const l = OUVINTES.get(nome) ?? [];
  l.push(fn);
  OUVINTES.set(nome, l);
}

/** Avisa quem estiver escutando (um erro em quem escuta não atrapalha quem avisou). @param {string} nome @param {...any} args */
export function emitir(nome, ...args) {
  for (const fn of OUVINTES.get(nome) ?? []) {
    try { fn(...args); } catch (e) { /* quem escuta se vira */ }
  }
}
