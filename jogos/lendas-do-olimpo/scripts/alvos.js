// Lendas do Olimpo — em quem os golpes ESPECIAIS das armas pegam (escolha do usuário em 22/12: "Monstros e animais").
// Vale para as armas da Arena, as dos deuses e as dos chefões. As graças (poderes de área) e o respingo do golpe comum
// continuam só em monstros, para ninguém perder a fazenda sem querer.
// Ficam protegidos: bichos domados, com nome, na coleira, com sela ou com alguém montado; aldeões, o povo das vilas,
// golens, jogadores, barcos, mochilas e as montarias dos deuses.
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }

/** os animais do jogo (o Javali é o hoglin grego: ataca, mas o jogo não conta como monstro) */
const ANIMAIS = new Set(['armadillo', 'axolotl', 'bat', 'bee', 'camel', 'camel_husk', 'cat', 'chicken', 'cod', 'cow', 'dolphin', 'donkey', 'fox',
  'frog', 'glow_squid', 'goat', 'happy_ghast', 'hoglin', 'horse', 'llama', 'mooshroom', 'mule', 'nautilus', 'ocelot', 'panda', 'parrot', 'pig',
  'polar_bear', 'pufferfish', 'rabbit', 'salmon', 'sheep', 'skeleton_horse', 'sniffer', 'squid', 'strider', 'sulfur_cube', 'tadpole', 'trader_llama',
  'tropicalfish', 'turtle', 'wolf', 'zombie_horse'].map((n) => 'minecraft:' + n).concat('olimpo:javali'));

/** é de alguém? (domado, com nome, na coleira, com sela ou com alguém montado) */
export function temDono(e) {
  const c = (id) => safe(() => /** @type {any} */ (e.getComponent('minecraft:' + id)));
  if (c('is_tamed') || c('is_saddled')) return true;
  if (safe(() => c('tameable').isTamed) || safe(() => c('tamemount').isTamed) || safe(() => c('leashable').isLeashed)) return true;
  if (safe(() => c('rideable').getRiders().length) > 0) return true;
  return !!safe(() => e.nameTag);
}
export function ehAnimal(e) { return ANIMAIS.has(safe(() => e.typeId) ?? '') && !temDono(e); }

/** os alvos dos golpes especiais: primeiro os monstros, depois os animais sem dono */
export function alvos(dim, loc, r) {
  const perto = { location: loc, maxDistance: r };
  const M = safe(() => dim.getEntities({ ...perto, families: ['monster'], excludeFamilies: ['olimpo_efeito', 'olimpo_aliado'] })) ?? [];
  const A = (safe(() => dim.getEntities({ ...perto, excludeFamilies: ['monster', 'player', 'inanimate', 'villager'] })) ?? []).filter(ehAnimal);
  return A.length ? M.concat(A) : M;
}
