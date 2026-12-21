// Lendas do Olimpo — barcos gregos de verdade.
// - Trirreme (rápida, de guerra) e Argo (a proa que fala): construídos no estaleiro da Vila do Litoral, com madeira e ouro.
// - Física: rema, abre a vela, pega vento a favor ou contra, faz curva devagar, inclina, sobe e desce com as ondas, bate e encalha.
// - Esporão de bronze: quanto mais rápido, mais forte a pancada. Navio pirata pode afundar.
// - Piratas aparecem em alto-mar e invadem o barco; a Caríbdis puxa tudo para o meio e some (não dá para vencer, só fugir).
// Os barcos não têm gravidade: se o script parar ou o jogador sair, eles ficam boiando onde estão.
import { world, system, ItemStack, MolangVariableMap, GameMode, Difficulty, EntityDamageCause } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { vilasPerto, noMundo, dentroDaVila, tesourosPerto, ganchosVila, seta } from './vilas.js';
import { covilMaisPerto } from './covis_jogo.js';
import { titulo } from './tela.js';

const safe = (f) => { try { return f(); } catch (e) { return undefined; } };
const valid = (e) => !!e && safe(() => e.isValid) === true;
const rnd = (a, b) => a + Math.random() * (b - a);
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const ang180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const D2R = Math.PI / 180;
const frente = (yaw) => ({ x: -Math.sin(yaw * D2R), z: Math.cos(yaw * D2R) });   // para onde aponta a proa
const direita = (yaw) => ({ x: -Math.cos(yaw * D2R), z: -Math.sin(yaw * D2R) });
const yawPara = (dx, dz) => Math.atan2(-dx, dz) / D2R;
const OVER = 'minecraft:overworld';
const lerJSON = (k) => { const s = safe(() => world.getDynamicProperty(k)); return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined; };

// comprimento da proa e da popa até o meio, meia largura, velocidade remando e com a vela cheia (blocos por tick; 0,5 = 10 blocos por segundo),
// arranque, curva (graus por tick), vida do casco e altura do convés
export const FROTA = {
  'olimpo:trirreme': { nome: 'Trirreme', proa: 6.3, popa: 5.4, larg: 1.3, remo: 0.23, vela: 0.52, arranque: 0.006, giro: 1.6, casco: 120, conves: 0.95, esporao: 1, item: 'olimpo:barco_trirreme', madeira: 64, ouro: 12 },
  'olimpo:argo': { nome: 'Argo', proa: 6.6, popa: 6.2, larg: 1.7, remo: 0.2, vela: 0.46, arranque: 0.005, giro: 1.25, casco: 180, conves: 1.19, esporao: 0.8, item: 'olimpo:barco_argo', madeira: 96, ouro: 24 },
  'olimpo:barquinho': { nome: 'Barquinho', proa: 1.9, popa: 1.8, larg: 0.75, remo: 0.24, vela: 0, arranque: 0.012, giro: 3.2, casco: 30, conves: 0.42, esporao: 0 },
  'olimpo:navio_pirata': { nome: 'Navio Pirata', proa: 5.2, popa: 4.6, larg: 1.25, remo: 0.2, vela: 0.43, arranque: 0.006, giro: 1.7, casco: 110, conves: 0.95, esporao: 0 },
};
export const REGRAS_MAR = {
  piratas: 0.14, piratasIntervalo: 9600,     // chance a cada 5 s em alto-mar; no mínimo 8 minutos entre um navio e outro
  caribdis: 0.05, caribdisIntervalo: 14400,  // no mínimo 12 minutos
  esperaMar: 1500,                           // só depois de 75 s navegando em alto-mar
  caribdisDura: 800, caribdisRaio: 30,       // 40 segundos
  estaleiroRaio: 90,
};
const PIRATAS = new Set(['olimpo:pirata', 'olimpo:pirata_b', 'olimpo:capitao_pirata']);
const ehPirata = (e) => PIRATAS.has(safe(() => e.typeId) ?? '');

// ------------------------------------------------------------------ sons e partículas
const som = (dim, ev, l, volume = 1, pitch = 1) => safe(() => dim.playSound(ev.includes('.') ? ev : 'mob.olimpo.barco.' + ev, l, { volume, pitch: pitch * rnd(0.95, 1.05) }));
function particula(dim, nome, l, dir, vel = 0) {
  const m = new MolangVariableMap(); m.setVector3('variable.dir', dir ?? { x: 0, y: 1, z: 0 }); m.setFloat('variable.vel', vel);
  safe(() => dim.spawnParticle('olimpo:' + nome, l, m));
}
const tremer = (p, f, t) => safe(() => p.runCommand(`camerashake add @s ${f} ${t} positional`));
function espirrar(dim, l, n, forca) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; particula(dim, 'respingo', { x: l.x + Math.cos(a) * 0.5, y: l.y + 0.2, z: l.z + Math.sin(a) * 0.5 }, { x: Math.cos(a) * 0.5, y: 1, z: Math.sin(a) * 0.5 }, rnd(2, 5) * forca); } }
function lascas(dim, l, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; particula(dim, 'lasca', { x: l.x, y: l.y + 0.6, z: l.z }, { x: Math.cos(a) * 0.8, y: 0.9, z: Math.sin(a) * 0.8 }, rnd(2.5, 6)); } }

// ------------------------------------------------------------------ água e obstáculos
const PASSA = /^minecraft:(air|water|flowing_water|bubble_column|seagrass|tall_seagrass|kelp|waterlily|sea_pickle|light_block.*|structure_void)$/;
const passa = (b) => !b || PASSA.test(b.typeId);           // pedaço do mundo ainda não carregado não segura o barco
const ehAgua = (b) => !!b && (/water$|bubble_column|seagrass|kelp/.test(b.typeId));
/** Altura da água naquele ponto (a água cheia vai até 0,89 do bloco), ou undefined se não tem água. */
export function superficie(dim, x, y, z) {
  const bx = Math.floor(x), bz = Math.floor(z);
  for (let by = Math.floor(y) + 2; by >= Math.floor(y) - 4; by--) {
    const b = safe(() => dim.getBlock({ x: bx, y: by, z: bz })); if (!b) continue;
    if (ehAgua(b)) { const c = safe(() => dim.getBlock({ x: bx, y: by + 1, z: bz })); return ehAgua(c) ? undefined : by + 0.89; }
    if (!passa(b) && by < Math.floor(y)) return undefined;
  }
  return undefined;
}
const livre = (dim, x, z, sup) => { const y = Math.floor(sup); return passa(safe(() => dim.getBlock({ x: Math.floor(x), y, z: Math.floor(z) }))) && passa(safe(() => dim.getBlock({ x: Math.floor(x), y: y + 1, z: Math.floor(z) }))); };
/** a ponta do barco (d blocos à frente do meio) está livre? */
function pontaLivre(dim, l, yaw, d, larg, sup) {
  const f = frente(yaw), r = direita(yaw), k = larg * 0.7, rec = d > 0 ? d - 1.2 : d + 1.2;
  return livre(dim, l.x + f.x * d, l.z + f.z * d, sup) && livre(dim, l.x + f.x * rec + r.x * k, l.z + f.z * rec + r.z * k, sup) && livre(dim, l.x + f.x * rec - r.x * k, l.z + f.z * rec - r.z * k, sup);
}
/** quantos pontos do casco estariam dentro de um bloco sólido naquela posição */
function preso(dim, l, yaw, F, sup) {
  const f = frente(yaw), r = direita(yaw), y = Math.floor(sup), n = Math.ceil((F.proa + F.popa) / 0.95), passo = (F.proa + F.popa - 0.6) / n; let k = 0;
  for (let i = 0; i <= n; i++) { const d = -F.popa + 0.3 + i * passo, w = F.larg * (i === 0 || i === n ? 0.25 : 0.85); for (const q of [-w, 0, w]) if (!passa(safe(() => dim.getBlock({ x: Math.floor(l.x + f.x * d + r.x * q), y, z: Math.floor(l.z + f.z * d + r.z * q) })))) k++; }
  return k;
}
/** tem alguma coisa sólida por perto? olha 1 em cada 4 blocos por vez (em mar aberto as contas do casco nem são feitas) */
function olharEmVolta(s, dim, l, sup, t) {
  if (t % 4) return; const k = (t / 4) % 4, R = Math.ceil(s.F.proa + 2), y = Math.floor(sup), x0 = Math.floor(l.x) - R + (k & 1), z0 = Math.floor(l.z) - R + (k >> 1);
  for (let x = x0; x <= x0 + 2 * R; x += 2) for (let z = z0; z <= z0 + 2 * R; z += 2) if (!passa(safe(() => dim.getBlock({ x, y, z })))) { s.pertoAte = t + 26; return; }
}
/** o casco inteiro cabe ali, boiando? */
export function cabe(dim, tipo, x, z, yaw, sup) {
  const F = FROTA[tipo], f = frente(yaw), r = direita(yaw);
  for (let d = -F.popa; d <= F.proa; d += 0.9) for (const w of [-F.larg, 0, F.larg]) {
    const px = Math.floor(x + f.x * d + r.x * w), pz = Math.floor(z + f.z * d + r.z * w), y = Math.floor(sup);
    const a = safe(() => dim.getBlock({ x: px, y, z: pz })), c = safe(() => dim.getBlock({ x: px, y: y + 1, z: pz }));
    if (!a || !ehAgua(a) || !passa(c)) return false;
  }
  return true;
}
const temBarcoPerto = (dim, l, raio) => (safe(() => dim.getEntities({ families: ['olimpo_barco'], location: l, maxDistance: raio })) ?? []).some(valid);
/** água funda e larga em volta: alto-mar (olha dois anéis em volta do barco) */
function altoMar(dim, l) {
  let mar = 0, n = 0;
  for (const r of [26, 44]) for (let i = 0; i < 8; i++) {
    const x = Math.floor(l.x + Math.cos(i * 0.785) * r), z = Math.floor(l.z + Math.sin(i * 0.785) * r);
    const b = safe(() => dim.getBlock({ x, y: Math.floor(l.y - 0.4), z })); if (!b) continue; n++; if (ehAgua(b)) mar++;
  }
  return n >= 8 && mar / n >= 0.87;
}
function profundidade(dim, l) { let n = 0; for (let y = Math.floor(l.y - 0.4); n < 40; y--, n++) if (!ehAgua(safe(() => dim.getBlock({ x: Math.floor(l.x), y, z: Math.floor(l.z) })))) break; return n; }

// ------------------------------------------------------------------ vento e tempo
let CLIMA = 'Clear';
world.afterEvents.weatherChange.subscribe((ev) => { if (String(ev.dimension).replace('minecraft:', '') === 'overworld') CLIMA = String(ev.newWeather); });
const tempoDoMundo = () => safe(() => world.getAbsoluteTime()) ?? system.currentTick;
/** O vento muda devagar de direção e de força; na chuva e na tempestade sopra mais. yaw = para onde ele empurra. */
export function vento() {
  const t = tempoDoMundo(), base = CLIMA === 'Thunder' ? 1.25 : CLIMA === 'Rain' ? 1.05 : 0.75;
  return { yaw: ang180(150 * Math.sin(t / 7300) + 95 * Math.sin(t / 2900 + 1.3) + 40 * Math.sin(t / 1100)), forca: base + 0.2 * Math.sin(t / 1900) };
}

// ------------------------------------------------------------------ cada barco
/** @type {Map<string, any>} */
export const BARCOS = new Map();
export function registrar(e) {
  let s = BARCOS.get(e.id); if (s) return s;
  const F = FROTA[e.typeId]; if (!F) return undefined;
  const l = e.location, c = safe(() => e.getDynamicProperty('olimpo:casco'));
  s = { e, F, tipo: e.typeId, yaw: safe(() => e.getRotation().y) ?? 0, vel: 0, giro: 0, vela: 0, remando: 0, parado: 0, sup: undefined, supEm: -99, casco: typeof c === 'number' ? c : F.casco, puxo: { x: 0, z: 0 }, queda: 0, fase: Math.random() * 100, props: {},
    aberto: false, abertoEm: -999, noMar: 0, feridoEm: -9999, x: l.x, z: l.z };
  BARCOS.set(e.id, s); return s;
}
const passageiros = (e) => (safe(() => e.getComponent('minecraft:rideable').getRiders()) ?? []).filter(valid);
const capitaoDe = (L) => L.find((r) => r.typeId === 'minecraft:player');
function mostrar(s, nome, v) { if (s.props[nome] === v) return; if (safe(() => { s.e.setProperty('olimpo:' + nome, v); return true; })) s.props[nome] = v; }

// O joystick manda (lado, frente). O sinal do lado é conferido vendo o jogador andar a pé, para a curva nunca sair trocada.
let LADO = 1, votos = 0;   // 1: x positivo = esquerda
function conferirLado(p) {
  const mv = safe(() => p.inputInfo.getMovementVector()); if (!mv || Math.abs(mv.x) < 0.6 || Math.abs(mv.y) > 0.5 || !safe(() => p.isOnGround)) return;
  const v = safe(() => p.getVelocity()), yaw = safe(() => p.getRotation().y); if (!v || yaw === undefined) return;
  const r = direita(yaw), lado = v.x * r.x + v.z * r.z; if (Math.abs(lado) < 0.08) return;
  votos = lim(votos + (lado * mv.x < 0 ? 1 : -1), -20, 20); LADO = votos >= 0 ? 1 : -1;
}

/** machuca o casco; em zero o barco afunda */
export function ferirCasco(s, dano, quem) {
  if (s.afunda || !(dano > 0)) return;
  s.casco -= dano; s.feridoEm = system.currentTick; if (quem) s.quem = quem;
  if (s.casco <= 0) { afundar(s); return; }
  safe(() => s.e.setDynamicProperty('olimpo:casco', Math.round(s.casco)));
}
function afundar(s) {
  const e = s.e, l = e.location, dim = e.dimension; s.afunda = system.currentTick; s.vela = 0;
  mostrar(s, 'afunda', true); mostrar(s, 'remo', 0);
  const gente = passageiros(e), cap = capitaoDe(gente); if (s.tipo !== 'olimpo:navio_pirata') safe(() => e.getComponent('minecraft:rideable').ejectRiders());
  som(dim, 'afunda', l, 1.4); lascas(dim, l, 24); espirrar(dim, l, 20, 1.3);
  if (s.F.madeira && cap) {
    titulo(cap, '§9Seu barco afundou!', { subtitle: '§fAlgumas tábuas boiaram até você.', stayDuration: 60 });
    safe(() => dim.spawnItem(new ItemStack('minecraft:oak_planks', Math.floor(s.F.madeira / 3)), cap.location)); safe(() => dim.spawnItem(new ItemStack('minecraft:gold_ingot', Math.floor(s.F.ouro / 3)), cap.location));
  }
  if (s.tipo === 'olimpo:navio_pirata') navioAfundou(s);
}
function descendo(s, t) {
  const e = s.e, l = e.location, k = t - s.afunda;
  const v = safe(() => e.getVelocity()) ?? { x: 0, y: 0, z: 0 }; safe(() => e.applyImpulse({ x: -v.x, y: -0.045 - v.y, z: -v.z }));
  if (k % 4 === 0) safe(() => e.dimension.spawnParticle('minecraft:basic_bubble_particle', { x: l.x + rnd(-2, 2), y: l.y + 0.5, z: l.z + rnd(-2, 2) }));
  if (k % 6 === 0) particula(e.dimension, 'espuma', { x: l.x + rnd(-3, 3), y: (s.sup ?? l.y) + 0.06, z: l.z + rnd(-3, 3) }, { x: rnd(-1, 1), y: 0, z: rnd(-1, 1) }, 0.6);
  if (k > 80) { for (const r of passageiros(e)) if (ehPirata(r)) safe(() => r.remove()); safe(() => e.remove()); BARCOS.delete(e.id); }
}

/** Um passo da física do barco. ordem = { avante: -1..1, lado: -1..1 (1 = direita), forcaVela } */
function navegar(s, t, ordem) {
  const { e, F } = s, l = e.location, dim = e.dimension;
  // 1) a água
  if (t - s.supEm >= 4) { s.sup = superficie(dim, l.x, l.y, l.z); s.supEm = t; }
  const boiando = s.sup !== undefined, W = vento(), mar = s.redemoinho > t ? 3 : CLIMA === 'Thunder' && s.aberto ? 2 : CLIMA !== 'Clear' ? 1 : 0;
  mostrar(s, 'mar', mar);
  // 2) remos e vela
  const a = ordem.avante;
  if (a > 0.3) { s.remando++; s.solto = 0; } else { s.solto = (s.solto ?? 0) + 1; if (a < -0.3) { s.remando = 0; s.vela = Math.max(0, s.vela - 0.04); } else if (s.solto > 30) { s.remando = 0; s.vela = Math.max(0, s.vela - 0.012); } }
  if (F.vela && boiando && s.remando > 40) { if (s.vela === 0) som(dim, 'vela', l, 1.1); s.vela = Math.min(1, s.vela + 0.011); }
  if (!boiando) s.vela = Math.max(0, s.vela - 0.03);
  s.vento = Math.cos(ang180(W.yaw - s.yaw) * D2R) * W.forca;                              // 1 = a favor, -1 = contra
  const cheia = F.vela * (1 + 0.24 * s.vento);
  let alvo = 0;
  if (a > 0.3) alvo = F.remo * a + Math.max(0, cheia - F.remo) * s.vela; else if (a < -0.3) alvo = -F.remo * 0.42; else if (s.vela > 0) alvo = cheia * s.vela * 0.7;
  if (!boiando) alvo = lim(alvo, -0.05, 0.05);                                            // encalhado: só dá para arrastar devagar
  const passo = alvo > s.vel ? F.arranque * (s.vel < 0 ? 2.5 : 1) : a < -0.3 ? 0.011 : boiando ? 0.0035 : 0.03;   // pesado: demora a pegar embalo e a parar
  s.vel += lim(alvo - s.vel, -passo, passo);
  // 3) leme: a curva começa e termina devagar, e é mais fechada remando do que com a vela cheia
  const forcaLeme = (0.34 + 0.66 * Math.min(1, Math.abs(s.vel) / F.remo)) * (s.vel < -0.02 ? -0.7 : 1);
  s.giro += (ordem.lado * F.giro * forcaLeme * (boiando ? 1 : 0.3) - s.giro) * 0.07;
  if (Math.abs(s.giro) < 0.01) s.giro = 0;
  const supRef = s.sup ?? Math.floor(l.y) + 0.5;
  let yaw = ang180(s.yaw + s.giro);
  s.pertoAte ??= t + 20; olharEmVolta(s, dim, l, supRef, t); const perto = t < s.pertoAte;
  if (perto && s.giro && preso(dim, l, yaw, F, supRef) > preso(dim, l, s.yaw, F, supRef)) { s.giro = 0; yaw = s.yaw; }   // o casco não atravessa pedra nem o cais na curva (mas dá para sair se já estiver encostado)
  // 4) batida: terra, gelo, cais ou pedra na frente
  const total = s.vel;
  if (Math.abs(total) > 0.004) {
    const d = total > 0 ? F.proa + total * 2 + 0.25 : -F.popa + total * 2 - 0.25;
    const g = frente(yaw); if (!pontaLivre(dim, l, yaw, d, F.larg, supRef) || (perto && preso(dim, { x: l.x + g.x * total * 2, z: l.z + g.z * total * 2 }, yaw, F, supRef) > preso(dim, l, yaw, F, supRef))) {
      if (Math.abs(total) > 0.13) { bateu(s, t, Math.abs(total)); s.vel = -total * 0.22; } else s.vel = 0;
      s.vela = Math.max(0, s.vela - 0.35); s.remando = 0;
    }
  }
  s.yaw = yaw;
  // 5) sobe e desce com as ondas; fora da água, cai
  let vy;
  if (boiando) {
    const amp = [0.045, 0.1, 0.3, 0.16][mar] * (F.proa > 3 ? 1 : 0.8), k = t * 0.085 + s.fase + (l.x + l.z) * 0.12;
    const y = s.sup + amp * (Math.sin(k) * 0.7 + Math.sin(k * 1.7 + 2) * 0.3) - (s.vela > 0 ? 0.03 * s.vela : 0); vy = lim((y - l.y) * 0.28, -0.3, 0.3); s.queda = 0;
  } else { const b = safe(() => dim.getBlock({ x: Math.floor(l.x), y: Math.floor(l.y - 0.06), z: Math.floor(l.z) })); s.queda = b && passa(b) && !ehAgua(b) ? Math.min(0.9, s.queda + 0.06) : 0; vy = -s.queda;
    const c = s.queda && safe(() => dim.getBlock({ x: Math.floor(l.x), y: Math.floor(l.y - s.queda - 0.02), z: Math.floor(l.z) })); if (c && !passa(c)) vy = -Math.max(0, l.y - c.y - 1); }
  // 6) aplica: o impulso completa a diferença entre a velocidade que ele tem e a que deve ter
  const f = frente(yaw), v = safe(() => e.getVelocity()) ?? { x: 0, y: 0, z: 0 };
  let vx = f.x * s.vel + s.puxo.x, vz = f.z * s.vel + s.puxo.z;
  if (perto && (s.puxo.x || s.puxo.z) && preso(dim, { x: l.x + vx * 2, z: l.z + vz * 2 }, yaw, F, supRef) > preso(dim, l, yaw, F, supRef)) { vx = 0; vz = 0; s.vel *= 0.8; }
  safe(() => e.applyImpulse({ x: vx - v.x, y: vy - v.y, z: vz - v.z })); safe(() => e.setRotation({ x: 0, y: yaw }));
  s.puxo.x *= 0.9; s.puxo.z *= 0.9; if (Math.abs(s.puxo.x) + Math.abs(s.puxo.z) < 0.003) s.puxo = { x: 0, z: 0 };
  // 7) o que se vê e se ouve
  mostrar(s, 'remo', a > 0.3 ? (s.vela > 0.3 || s.remando > 40 ? 2 : 1) : a < -0.3 ? 3 : 0); mostrar(s, 'inclina', lim(Math.round(s.giro * Math.abs(s.vel) * 15), -12, 12)); if (F.vela) mostrar(s, 'vela', Math.round(s.vela * 4));
  if (boiando) rastro(s, t, l, f, a, mar);
  if (F.esporao && s.vel > 0.05 && t % 2 === 0) esporao(s, t, l, f);
  s.parado = Math.abs(s.vel) < 0.004 && !s.giro && !a && !ordem.lado && s.vela === 0 && !s.puxo.x ? s.parado + 1 : 0;
}
function rastro(s, t, l, f, a, mar) {
  const { F, e } = s, dim = e.dimension, y = s.sup + 0.05, r = direita(s.yaw), v = Math.abs(s.vel);
  if (a > 0.3 || a < -0.3) { const passo = F.proa < 3 ? 46 : s.vela > 0.3 || s.remando > 40 ? 34 : 55; if (t - (s.remadaEm ?? -99) >= passo) { s.remadaEm = t; som(dim, 'remada', l, F.proa < 3 ? 0.45 : 0.8, F.proa < 3 ? 1.2 : 1); } }
  if (v > 0.05 && t >= (s.rangeEm ?? 0)) { s.rangeEm = t + rnd(110, 260) / (mar === 2 ? 2 : 1); som(dim, 'range', l, 0.55); }
  if (mar >= 2 && t >= (s.ondaEm ?? 0)) { s.ondaEm = t + rnd(50, 90); som(dim, 'onda', l, 0.9); espirrar(dim, { x: l.x + f.x * F.proa * 0.8, y, z: l.z + f.z * F.proa * 0.8 }, 12, 1.2); }
  if (v < 0.05 || t % 2) return;
  const lado = t % 4 ? 1 : -1, w = F.larg * 0.55, d = F.proa * 0.72;
  particula(dim, 'espuma', { x: l.x + f.x * d + r.x * w * lado, y, z: l.z + f.z * d + r.z * w * lado }, { x: r.x * lado - f.x * 0.4, y: 0.05, z: r.z * lado - f.z * 0.4 }, 0.5 + v * 2.4);
  if (t % 4 === 0) particula(dim, 'espuma', { x: l.x - f.x * F.popa + r.x * rnd(-0.6, 0.6), y, z: l.z - f.z * F.popa + r.z * rnd(-0.6, 0.6) }, { x: r.x * lado * 0.6, y: 0, z: r.z * lado * 0.6 }, 0.35);
  if (v > 0.3) particula(dim, 'respingo', { x: l.x + f.x * F.proa * 0.86 + r.x * 0.3 * lado, y, z: l.z + f.z * F.proa * 0.86 + r.z * 0.3 * lado }, { x: r.x * lado * 0.7 + f.x * 0.3, y: 0.9, z: r.z * lado * 0.7 + f.z * 0.3 }, 2 + v * 4);
}
function bateu(s, t, v) {
  if (t - (s.batidaEm ?? -99) < 12) return;
  s.batidaEm = t; const l = s.e.location, f = frente(s.yaw), b = { x: l.x + f.x * s.F.proa * Math.sign(s.vel), y: l.y, z: l.z + f.z * s.F.proa * Math.sign(s.vel) };
  som(s.e.dimension, 'encalha', b, 0.7 + v); espirrar(s.e.dimension, b, 8, 0.6 + v); if (v > 0.3) lascas(s.e.dimension, b, 6);
  for (const p of passageiros(s.e)) if (p.typeId === 'minecraft:player') tremer(p, 0.12 + v * 0.5, 0.35);
  if (v > 0.3) ferirCasco(s, (v - 0.25) * 40);
}

// ------------------------------------------------------------------ esporão de bronze
const NAO_BATE = /^(minecraft:(player|item|xp_orb|arrow|thrown_trident|fishing_hook|boat|chest_boat|leash_knot|painting|villager_v2|villager|wandering_trader|iron_golem|armor_stand|ender_dragon|minecart.*)|olimpo:(povo_\w+|trirreme|argo|barquinho|navio_pirata|caribdis|mochila_aberta|espectador\w*|marca\w*|letreiro\w*|cerberinho|cerbero_amigo|pegaso|grifo|hipocampo|filhote_ceto|ceto_montaria|filhote_aguia|aguia_montaria|\w*voador\w*|bolha|pedra|pedaco))$/;
/** dano do esporão pela velocidade: devagar 2 corações, remando 5, vela cheia 10 */
export const danoDoEsporao = (v) => (v > 0.36 ? 20 : v > 0.15 ? 10 : 4);
function esporao(s, t, l, f) {
  const { F, e } = s, dim = e.dimension, bico = { x: l.x + f.x * (F.proa - 0.6), y: l.y + 0.3, z: l.z + f.z * (F.proa - 0.6) }, cap = capitaoDe(passageiros(e)), dano = Math.round(danoDoEsporao(s.vel) * F.esporao);
  s.bateuEm ??= new Map(); for (const [k, q] of s.bateuEm) if (t - q > 40) s.bateuEm.delete(k);
  let bateuEm;
  // navio pirata: olha a distância do bico até a linha do casco dele
  for (const n of BARCOS.values()) {
    if (n.tipo !== 'olimpo:navio_pirata' || n.afunda || !valid(n.e) || s.bateuEm.has(n.e.id)) continue;
    const q = n.e.location, g = frente(n.yaw), dx = bico.x - q.x, dz = bico.z - q.z, k = lim(dx * g.x + dz * g.z, -n.F.popa, n.F.proa); if (Math.hypot(dx - g.x * k, dz - g.z * k) > n.F.larg + 0.9) continue;
    s.bateuEm.set(n.e.id, t); bateuEm = n; n.puxo = { x: f.x * s.vel * 0.7, z: f.z * s.vel * 0.7 }; n.vel *= 0.4; n.giro += (Math.random() < 0.5 ? -1 : 1) * 1.2;
    ferirCasco(n, dano * 2.2, cap); lascas(dim, bico, 16);
    if (cap && !n.afunda) safe(() => cap.onScreenDisplay.setActionBar(`§6⚔ Esporão! §fCasco do navio pirata: §c${Math.max(1, Math.round((100 * n.casco) / n.F.casco))}%`));
    s.calarAte = t + 30;
  }
  for (const m of safe(() => dim.getEntities({ location: bico, maxDistance: 2.4 })) ?? []) {
    if (!valid(m) || m.id === e.id || NAO_BATE.test(m.typeId) || s.bateuEm.has(m.id) || safe(() => m.getComponent('minecraft:tameable')?.isTamed) || safe(() => m.getComponent('minecraft:is_tamed')) || safe(() => m.getComponent('minecraft:riding')?.entityRidingOn)) continue;
    if (!safe(() => m.getComponent('minecraft:health'))) continue;
    s.bateuEm.set(m.id, t); bateuEm ??= m;
    safe(() => m.applyDamage(dano, cap ? { cause: EntityDamageCause.entityAttack, damagingEntity: cap } : { cause: EntityDamageCause.contact }));
    safe(() => m.applyKnockback({ x: f.x * (0.5 + s.vel * 2.6), z: f.z * (0.5 + s.vel * 2.6) }, 0.18 + s.vel * 0.5));
  }
  if (!bateuEm) return;
  som(dim, 'batida', bico, 0.7 + s.vel, bateuEm.F ? 0.9 : 1.1); espirrar(dim, bico, 14, 0.8 + s.vel);
  if (cap) tremer(cap, 0.1 + s.vel * 0.6, 0.3);
  s.vel *= bateuEm.F ? 0.15 : 0.6;   // o casco sente o tranco
}

// ------------------------------------------------------------------ painel do capitão
function painel(s, p, t) {
  if ((s.calarAte ?? 0) > t) return;
  const v = Math.abs(s.vel), n = lim(Math.round((v / 0.55) * 8), 0, 8), modo = s.sup === undefined ? '§7Encalhado' : s.vela > 0.75 ? '§eVela cheia' : s.vela > 0.05 ? '§fAbrindo a vela' : s.vel < -0.02 ? '§7De ré' : v > 0.02 ? '§fRemando' : '§7Parado';
  const w = vento(), a = s.F.vela ? ` §8| ${s.vento > 0.35 ? '§aVento a favor' : s.vento < -0.35 ? '§cVento contra' : '§7Vento de lado'} ${seta(s.yaw, frente(w.yaw).x, frente(w.yaw).z)}` : '', c = s.casco < s.F.casco * 0.98 ? ` §8| §c❤ ${Math.max(1, Math.round((100 * s.casco) / s.F.casco))}%` : '';
  safe(() => p.onScreenDisplay.setActionBar(`${modo} §b${'▮'.repeat(n)}§8${'▮'.repeat(8 - n)}${a}${c}`));
}
function dica(p, F) {
  if (safe(() => p.getDynamicProperty('olimpo:dica_barco')) === true) return; safe(() => p.setDynamicProperty('olimpo:dica_barco', true));
  safe(() => p.sendMessage(`§6${F.nome}: §fpara a frente rema${F.vela ? '; segure uns 2 segundos e a vela abre' : ''}. Para os lados faz a curva. Para trás freia.${F.item ? ' §7Para guardar o barco: desça, agache e toque nele.' : ''}`));
}

// ------------------------------------------------------------------ a voz do Argo (Atena na proa)
const LUGARES = [['olimpo:monte', 'o Monte do Olimpo'], ['olimpo:templo_mar', 'o templo de Poseidon'], ['olimpo:coliseu', 'o Coliseu'], ['olimpo:altar', 'um altar dos deuses']];
export function rumo(dx, dz) { return ['ao sul', 'a sudoeste', 'a oeste', 'a noroeste', 'ao norte', 'a nordeste', 'a leste', 'a sudeste'][((Math.round(yawPara(dx, dz) / 45) % 8) + 8) % 8]; }
const ladoDoBarco = (yaw, dx, dz) => { const a = ang180(yawPara(dx, dz) - yaw); return Math.abs(a) < 45 ? 'à frente' : Math.abs(a) > 135 ? 'atrás de nós' : a > 0 ? 'à direita' : 'à esquerda'; };
const CONVERSA = ['O mar está calmo. Aproveite, isso não dura.', 'Eu fui cortada de um carvalho sagrado. Por isso eu falo.', 'Jasão também sentava aí. Você rema melhor.', 'Segure firme o leme e confie em mim.', 'As estrelas do norte nunca mentem. Os marinheiros, sim.', 'Sinto cheiro de terra… ou é o seu almoço?'];
function falar(s, t, frase) {
  const l = s.e.location; s.falaAte = t + 55; mostrar(s, 'fala', true); som(s.e.dimension, 'atena', l, 0.9);
  for (const p of passageiros(s.e)) if (p.typeId === 'minecraft:player') safe(() => p.sendMessage(`§b§lAtena, a proa do Argo§r§f: ${frase}`));
}
function vozDoArgo(s, t) {
  if (s.falaAte && t > s.falaAte) { s.falaAte = 0; mostrar(s, 'fala', false); }
  if (t % 40 || (s.falaAte ?? 0) > t || t < (s.falaProx ?? 0)) return;
  const l = s.e.location, dim = s.e.dimension; s.disse ??= {}; const pode = (k, espera) => t - (s.disse[k] ?? -99999) >= espera, diz = (k, f) => { s.disse[k] = t; s.falaProx = t + 160; falar(s, t, f); };
  if (CARIBDIS && valid(CARIBDIS.e) && Math.hypot(CARIBDIS.x - l.x, CARIBDIS.z - l.z) < 80 && pode('caribdis', 400)) { diz('caribdis', `É a Caríbdis, ${ladoDoBarco(s.yaw, CARIBDIS.x - l.x, CARIBDIS.z - l.z)}! Vela cheia para longe dela!`); return; }
  for (const n of BARCOS.values()) if (n.tipo === 'olimpo:navio_pirata' && !n.afunda && valid(n.e)) { const q = n.e.location; if (Math.hypot(q.x - l.x, q.z - l.z) < 90 && pode('piratas', 700)) { diz('piratas', `Piratas ${ladoDoBarco(s.yaw, q.x - l.x, q.z - l.z)}! Mire o casco deles com o esporão!`); return; } }
  if (pode('monstros', 700)) {
    const f = frente(s.yaw), m = (safe(() => dim.getEntities({ families: ['monster'], location: { x: l.x + f.x * 16, y: l.y, z: l.z + f.z * 16 }, maxDistance: 18 })) ?? []).filter((x) => valid(x) && !ehPirata(x) && x.location.y > l.y - 9);
    if (m.length) { diz('monstros', m.length > 1 ? 'Monstros à frente!' : 'Um monstro à frente!'); return; }
  }
  if (pode('tesouro', 1500)) {
    const [q] = tesourosPerto(l.x, l.z, 700);
    if (q) { diz('tesouro', q.d < 50 ? 'O tesouro está muito perto! Procure por aqui.' : `Sinto um tesouro ${rumo(q.x - l.x, q.z - l.z)}.`); return; }
  }
  if (pode('templo', 1800)) {
    for (const [k, nome] of LUGARES) { const c = lerJSON(k); if (c && Number.isFinite(c.x)) { const d = Math.hypot(c.x - l.x, c.z - l.z); if (d < 260 && d > 24) { diz('templo', `Há um templo por perto: ${nome}, ${rumo(c.x - l.x, c.z - l.z)}.`); return; } } }
    const c = safe(() => covilMaisPerto(l.x, l.z)); if (c && c.d < 260 && c.d > 30) { diz('templo', `Há um covil antigo ${rumo(c.x - l.x, c.z - l.z)}. Cuidado com quem mora lá.`); return; }
  }
  if (pode('conversa', 3600) && Math.random() < 0.3) diz('conversa', CONVERSA[Math.floor(Math.random() * CONVERSA.length)]);
}

// ------------------------------------------------------------------ piratas
/** @type {any} */
let ATAQUE;            // um navio pirata de cada vez
let ultimoAtaque = -99999, ultimaCaribdis = -99999;
const ULT_GOLPE = new Map(), NADANDO = new Map();   // último golpe de cada pirata; há quanto tempo está perdido na água
/** procura um lugar de água livre a uns 46 blocos do barco, de preferência na frente */
function lugarNoMar(dim, s, tipo, dist) {
  const l = s.e.location, sup = s.sup; if (sup === undefined) return undefined;
  for (let i = 0; i < 14; i++) {
    const a = s.yaw + rnd(-70, 70) * (i < 7 ? 1 : 2.4), d = dist + rnd(-6, 4), f = frente(a), x = l.x + f.x * d, z = l.z + f.z * d, y = yawPara(l.x - x, l.z - z);
    if (tipo ? cabe(dim, tipo, x, z, y, sup) : [0, 1, 2, 3, 4, 5, 6, 7].every((k) => ehAgua(safe(() => dim.getBlock({ x: Math.floor(x + Math.cos(k * 0.785) * 11), y: Math.floor(sup), z: Math.floor(z + Math.sin(k * 0.785) * 11) }))))) return { x, z, y: sup, yaw: y };
  }
  return undefined;
}
export function chamarPiratas(s) {
  if (ATAQUE) return undefined; const dim = s.e.dimension, q = lugarNoMar(dim, s, 'olimpo:navio_pirata', 46); if (!q) return undefined;
  const e = safe(() => dim.spawnEntity('olimpo:navio_pirata', { x: q.x, y: q.y, z: q.z }, { initialRotation: q.yaw })); if (!e) return undefined;
  safe(() => e.setRotation({ x: 0, y: q.yaw })); const n = registrar(e); n.yaw = q.yaw; n.sup = q.y;
  const gente = []; for (const id of ['olimpo:capitao_pirata', 'olimpo:pirata', 'olimpo:pirata', 'olimpo:pirata_b']) { const m = safe(() => dim.spawnEntity(id, { x: q.x, y: q.y + 1.2, z: q.z })); if (!m) continue; gente.push(m); safe(() => e.getComponent('minecraft:rideable').addRider(m)); }
  ATAQUE = { n, alvo: s, gente, t0: system.currentTick, fase: 'caca', lado: 1, pulo: 0, abordo: new Set() }; ultimoAtaque = system.currentTick;
  som(dim, 'piratas', q, 2.6);
  for (const p of jogadoresPerto(dim, s.e.location, 40)) { titulo(p, '§8☠ §cPiratas!', { subtitle: `§fUm navio de vela negra vem ${rumo(q.x - p.location.x, q.z - p.location.z)}`, stayDuration: 60 }); som(dim, 'piratas', p.location, 0.7); }
  return ATAQUE;
}
const jogadoresPerto = (dim, l, r) => (safe(() => dim.getPlayers({ location: l, maxDistance: r })) ?? []).filter(valid);
function navioAfundou(n) { if (ATAQUE && ATAQUE.n === n) { ATAQUE.afundou = true; for (const m of passageiros(n.e)) if (ehPirata(m)) ATAQUE.gente = ATAQUE.gente.filter((x) => x.id !== m.id); } }
/** acabou: quem lutou ganha dracmas, ouro e às vezes um mapa do tesouro, direto na bolsa (no mar os itens se perdem) */
function vitoria(A) {
  const l = valid(A.alvo.e) ? A.alvo.e.location : A.onde; if (!l) return; const dim = world.getDimension('overworld');
  for (const p of jogadoresPerto(dim, l, 60)) {
    const premio = [new ItemStack('olimpo:dracma', Math.floor(rnd(12, 21))), new ItemStack('minecraft:gold_ingot', Math.floor(rnd(4, 9)))]; if (Math.random() < 0.4) premio.push(new ItemStack('olimpo:mapa_tesouro', 1)); if (Math.random() < 0.3) premio.push(new ItemStack('minecraft:diamond', Math.floor(rnd(1, 3))));
    dar(p, premio); titulo(p, '§6Piratas vencidos!', { subtitle: `§f+${premio[0].amount} dracmas e o tesouro do navio`, stayDuration: 60 }); safe(() => dim.playSound('random.levelup', p.location, { volume: 1, pitch: 0.9 }));
  }
}
function dar(p, itens) { const c = safe(() => p.getComponent('minecraft:inventory').container); for (const it of itens) { const sobra = c ? safe(() => c.addItem(it)) : it; if (sobra) safe(() => p.dimension.spawnItem(sobra, p.location)); } }
function fimDoAtaque(vencido) {
  const A = ATAQUE; ATAQUE = undefined; if (!A) return; ultimoAtaque = system.currentTick;
  if (vencido) { vitoria(A); if (valid(A.n.e) && !A.n.afunda) afundar(A.n); return; }
  for (const m of A.gente) if (valid(m)) safe(() => m.remove());
  if (valid(A.n.e)) { safe(() => A.n.e.remove()); BARCOS.delete(A.n.e.id); }
}
function cuidarDosPiratas(t) {
  const A = ATAQUE; if (!A) return; const { n } = A, b = A.alvo; A.gente = A.gente.filter(valid);
  if (valid(b.e)) A.onde = { ...b.e.location };
  if (!A.gente.length) { fimDoAtaque(true); return; }
  const temNavio = valid(n.e) && !n.afunda, gente = valid(b.e) && !b.afunda ? passageiros(b.e) : [], jog = gente.filter((r) => r.typeId === 'minecraft:player');
  const l = temNavio ? n.e.location : A.onde ?? A.gente[0].location, dim = A.gente[0].dimension, perto = jogadoresPerto(dim, l, 90);
  if (!perto.length || t - A.t0 > 7200) { fimDoAtaque(false); return; }   // ninguém por perto, ou já faz 6 minutos: vão embora
  // a luta no convés: quem subiu ataca o tripulante mais perto (e espera a vez)
  for (const m of gente) {
    if (!ehPirata(m)) continue; const alvo = jog.map((p) => [Math.hypot(p.location.x - m.location.x, p.location.z - m.location.z), p]).sort((x, y) => x[0] - y[0])[0]; if (!alvo) continue;
    const p = alvo[1]; safe(() => m.setRotation({ x: 0, y: yawPara(p.location.x - m.location.x, p.location.z - m.location.z) }));
    const chefe = m.typeId === 'olimpo:capitao_pirata', espera = chefe ? 38 : 32;
    if (alvo[0] > 3.4 || t - (ULT_GOLPE.get(m.id) ?? 0) < espera) continue;
    ULT_GOLPE.set(m.id, t); safe(() => m.playAnimation('animation.olimpo.pirata.golpe')); safe(() => dim.playSound('mob.vindicator.idle', m.location, { volume: 0.8, pitch: chefe ? 0.7 : 1 }));
    system.runTimeout(() => { if (!valid(m) || !valid(p) || Math.hypot(p.location.x - m.location.x, p.location.z - m.location.z) > 3.8) return; safe(() => p.applyDamage(chefe ? 7 : 4, { cause: EntityDamageCause.entityAttack, damagingEntity: m })); }, 6);
  }
  if (!temNavio) { if (!gente.some(ehPirata) && t - A.t0 > 100 && t % 20 === 0) for (const m of A.gente) if (!safe(() => m.getComponent('minecraft:riding')?.entityRidingOn)) { const k = (NADANDO.get(m.id) ?? 0) + 20; NADANDO.set(m.id, k); if (k > 500) { NADANDO.delete(m.id); safe(() => m.remove()); } } return; }
  // o navio: persegue e encosta do lado
  const q = valid(b.e) ? b.e.location : perto[0].location, yb = valid(b.e) ? b.yaw : n.yaw, r = direita(yb), fb = frente(yb), dx = l.x - q.x, dz = l.z - q.z, d = Math.hypot(dx, dz);
  if (t % 40 === 0) A.lado = dx * r.x + dz * r.z >= 0 ? 1 : -1;
  const lado = b.F.larg + n.F.larg + 1.5, alvoP = { x: q.x + r.x * lado * A.lado + fb.x * (d > 16 ? 6 : 1), z: q.z + r.z * lado * A.lado + fb.z * (d > 16 ? 6 : 1) }, ax = alvoP.x - l.x, az = alvoP.z - l.z, da = Math.hypot(ax, az);
  const quer = da > 5 ? yawPara(ax, az) : yb, dif = ang180(quer - n.yaw), avanteDele = ax * frente(n.yaw).x + az * frente(n.yaw).z;
  let avante = da < 5 ? (Math.abs(b.vel) > 0.05 ? lim((b.vel + avanteDele * 0.03 - n.vel) * 12, -1, 1) : avanteDele > 1.5 ? 0.5 : 0) : Math.abs(dif) > 100 ? 0.45 : 1;
  if (da < 5) { n.puxo = { x: lim(ax * 0.02, -0.07, 0.07), z: lim(az * 0.02, -0.07, 0.07) }; if (n.vela > 0.4 && Math.abs(b.vel) < 0.3) n.vela = Math.max(0, n.vela - 0.03); }
  if (da < 20) { const teto = Math.max(0, b.vel) + Math.max(0.05, da * 0.018); if (n.vel > teto) n.vel = Math.max(teto, n.vel - 0.02); if (n.vel > teto * 0.9) n.vela = Math.max(0, n.vela - 0.02); }   // chegando: recolhe a vela para não passar direto
  navegar(n, t, { avante, lado: lim(dif / 25, -1, 1) });
  // abordagem: pulam para o seu barco, um de cada vez (no máximo 2 juntos; o capitão vai por último)
  if (d < 8.5 && jog.length && t >= A.pulo && gente.filter(ehPirata).length < 2) {
    const fila = passageiros(n.e).filter((m) => ehPirata(m) && m.typeId !== 'olimpo:pirata_b').sort((x, y) => (x.typeId === 'olimpo:capitao_pirata' ? 1 : 0) - (y.typeId === 'olimpo:capitao_pirata' ? 1 : 0)), m = fila[0];
    if (m && gente.length < lugares(b.e)) {
      A.pulo = t + 50; safe(() => n.e.getComponent('minecraft:rideable').ejectRider(m)); som(dim, 'range', q, 1);
      system.runTimeout(() => { if (!valid(m) || !valid(b.e) || b.afunda) return; if (safe(() => b.e.getComponent('minecraft:rideable').addRider(m))) ULT_GOLPE.set(m.id, system.currentTick); }, 2);
      if (!A.aviso) { A.aviso = true; for (const p of jog) titulo(p, '§cInvasão!', { subtitle: '§fEles pularam no seu barco. Defenda-se!', stayDuration: 40 }); }
    } else A.pulo = t + 20;
  }
}
const lugares = (e) => safe(() => e.getComponent('minecraft:rideable').seatCount) ?? 4;
// espada e flecha do jogador também machucam o navio pirata (pouco: o que afunda mesmo é o esporão)
world.afterEvents.entityHitEntity.subscribe((ev) => { const n = BARCOS.get(safe(() => ev.hitEntity.id)); if (n && n.tipo === 'olimpo:navio_pirata' && ev.damagingEntity?.typeId === 'minecraft:player') { ferirCasco(n, 2, ev.damagingEntity); lascas(n.e.dimension, n.e.location, 2); } });
world.afterEvents.projectileHitEntity.subscribe((ev) => { const h = safe(() => ev.getEntityHit()?.entity), n = h && BARCOS.get(h.id); if (n && n.tipo === 'olimpo:navio_pirata' && ev.source?.typeId === 'minecraft:player') { ferirCasco(n, 3, ev.source); lascas(n.e.dimension, n.e.location, 2); } });
// se o golpe já veio da inteligência do próprio bicho, o script não bate de novo na mesma hora
world.afterEvents.entityHurt.subscribe((ev) => { const m = ev.damageSource?.damagingEntity; if (m && ehPirata(m)) ULT_GOLPE.set(m.id, system.currentTick); });

// ------------------------------------------------------------------ Caríbdis
/** @type {any} */
let CARIBDIS;
export function abrirCaribdis(dim, q) {
  if (CARIBDIS) return undefined; const e = safe(() => dim.spawnEntity('olimpo:caribdis', { x: q.x, y: q.y, z: q.z })); if (!e) return undefined;
  const t = system.currentTick; CARIBDIS = { e, x: q.x, z: q.z, y: q.y, dim, t0: t, fim: t + REGRAS_MAR.caribdisDura }; ultimaCaribdis = t;
  for (const p of jogadoresPerto(dim, q, 80)) titulo(p, '§3Caríbdis', { subtitle: '§fO mar está girando! Fuja com a vela cheia!', stayDuration: 70 });
  som(dim, 'redemoinho', q, 3); return CARIBDIS;
}
/** empurrão da água num ponto: gira em volta e puxa para o meio, mais forte perto dela */
export function correnteza(C, l) {
  const dx = C.x - l.x, dz = C.z - l.z, d = Math.hypot(dx, dz), R = REGRAS_MAR.caribdisRaio; if (d > R || d < 0.01) return undefined;
  const f = 0.34 * Math.pow(1 - d / R, 0.75), ux = dx / d, uz = dz / d, dentro = 0.62, volta = d < 4 ? 0.3 : 0.75;
  return { x: (ux * dentro - uz * volta) * f, z: (uz * dentro + ux * volta) * f, d };
}
function cuidarDaCaribdis(t) {
  const C = CARIBDIS; if (!C) return; const k = t - C.t0;
  if (!valid(C.e) || t > C.fim + 60) { if (valid(C.e)) safe(() => C.e.remove()); CARIBDIS = undefined; return; }
  if (t >= C.fim) { if (!C.some) { C.some = true; safe(() => C.e.setProperty('olimpo:some', true)); for (const p of jogadoresPerto(C.dim, C, 60)) safe(() => p.sendMessage('§3A Caríbdis voltou para o fundo do mar.')); } return; }
  if (k % 56 === 0) som(C.dim, 'redemoinho', C, 2.4);
  if (k % 2 === 0) for (let i = 0; i < 3; i++) { const r = rnd(5, 20), a = Math.random() * 6.283; particula(C.dim, 'espuma', { x: C.x + Math.cos(a) * r, y: C.y + 0.12, z: C.z + Math.sin(a) * r }, { x: Math.sin(a) - Math.cos(a) * 0.5, y: 0, z: -Math.cos(a) - Math.sin(a) * 0.5 }, 2.5); }
  if (k % 6 === 0) espirrar(C.dim, { x: C.x + rnd(-3, 3), y: C.y, z: C.z + rnd(-3, 3) }, 4, 1.3);
  if (k < 30) return;   // dá tempo de ver antes de puxar
  for (const s of BARCOS.values()) {
    if (!valid(s.e) || s.afunda) continue; const c = correnteza(C, s.e.location); if (!c) continue;
    s.puxo = { x: c.x, z: c.z }; s.redemoinho = t + 10; s.giro -= 0.05 * (1 - c.d / REGRAS_MAR.caribdisRaio); s.parado = 0; s.solta = t + 40;
    if (c.d < 6 && k % 20 === 0) { ferirCasco(s, 14); lascas(C.dim, s.e.location, 8); som(C.dim, 'batida', s.e.location, 0.8, 0.8); for (const p of passageiros(s.e)) { safe(() => p.applyDamage(3, { cause: EntityDamageCause.contact })); if (p.typeId === 'minecraft:player') tremer(p, 0.4, 0.5); } }
  }
  if (k % 4 === 0) for (const m of safe(() => C.dim.getEntities({ location: C, maxDistance: 22 })) ?? []) {   // quem está nadando também é puxado
    if (!valid(m) || FROTA[m.typeId] || m.typeId === 'olimpo:caribdis' || !safe(() => m.isInWater) || safe(() => m.getComponent('minecraft:riding')?.entityRidingOn)) continue;
    if (m.typeId === 'minecraft:player' && [GameMode.Creative, GameMode.Spectator].includes(safe(() => m.getGameMode()))) continue;
    const c = correnteza(C, m.location); if (!c) continue;
    if (m.typeId === 'minecraft:player') safe(() => m.applyKnockback({ x: c.x * 1.5, z: c.z * 1.5 }, 0)); else safe(() => m.applyImpulse({ x: c.x * 0.7, y: 0, z: c.z * 0.7 }));
    if (c.d < 5 && k % 20 === 0) safe(() => m.applyDamage(4, { cause: EntityDamageCause.contact }));
  }
}

// ------------------------------------------------------------------ perigos do alto-mar (um de cada vez, com bastante tempo entre eles)
function perigos(s, t) {
  if (s.tipo === 'olimpo:barquinho' || ATAQUE || CARIBDIS || !s.aberto || s.noMar < REGRAS_MAR.esperaMar) return;
  const l = s.e.location, dim = s.e.dimension; if (safe(() => world.getDifficulty()) === Difficulty.Peaceful) return;
  if (vilasPerto(l.x, l.z).some(([, e]) => dentroDaVila(e, { x: l.x, y: e.y0, z: l.z }, 70))) return;
  if (t - ultimoAtaque > REGRAS_MAR.piratasIntervalo && Math.random() < REGRAS_MAR.piratas) { if (chamarPiratas(s)) return; }
  if (t - ultimaCaribdis > REGRAS_MAR.caribdisIntervalo && Math.random() < REGRAS_MAR.caribdis) { const q = lugarNoMar(dim, s, undefined, 40); if (q && profundidade(dim, q) >= 12) abrirCaribdis(dim, q); }
}

// ------------------------------------------------------------------ estaleiro
const MADEIRA = /^minecraft:\w+_planks$/, TORA = /^minecraft:(stripped_)?(\w+?)_(log|wood|stem|hyphae)$/;
export function contarMadeira(c) { let n = 0; for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it) n += MADEIRA.test(it.typeId) ? it.amount : TORA.test(it.typeId) ? it.amount * 4 : 0; } return n; }
const contar = (c, id) => { let n = 0; for (let i = 0; i < c.size; i++) { const it = safe(() => c.getItem(i)); if (it && it.typeId === id) n += it.amount; } return n; };
function tirar(c, teste, n) { for (let i = 0; i < c.size && n > 0; i++) { const it = safe(() => c.getItem(i)); if (!it || !teste.test(it.typeId)) continue; const k = Math.min(n, it.amount); n -= k; if (k === it.amount) c.setItem(i, undefined); else { it.amount -= k; c.setItem(i, it); } } return n; }
/** paga em tábuas primeiro; se faltar, usa toras (1 tora = 4 tábuas) e devolve o troco em tábuas */
export function pagarMadeira(p, c, n) {
  const falta = tirar(c, MADEIRA, n); if (falta <= 0) return;
  const toras = Math.ceil(falta / 4); let tipo = 'oak'; for (let i = 0; i < c.size; i++) { const m = safe(() => c.getItem(i))?.typeId.match(TORA); if (m) { tipo = m[2]; break; } }
  tirar(c, TORA, toras); const troco = toras * 4 - falta; if (troco > 0) dar(p, [safe(() => new ItemStack(`minecraft:${tipo}_planks`, troco)) ?? new ItemStack('minecraft:oak_planks', troco)]);
}
// lugares na água em volta do cais (na planta da vila): x, z e para onde a proa aponta na planta
const VAGAS = [[-13.5, 38.5, -1, 0], [12.6, 25, 0, 1], [11, 38.5, 1, 0], [-22, 26, 0, 1], [4, 46, 1, 0], [-20, 48, -1, 0], [24, 36, 0, 1]];
function naVaga(dim, tipo, v) {
  for (const [x, z, bx, bz] of VAGAS) {
    const a = noMundo(v, x, 0, z), b = noMundo(v, x + bx * 4, 0, z + bz * 4), yaw = yawPara(b.x - a.x, b.z - a.z), sup = superficie(dim, a.x, v.y0 - 0.5, a.z);
    if (sup === undefined || !cabe(dim, tipo, a.x, a.z, yaw, sup) || temBarcoPerto(dim, { x: a.x, y: sup, z: a.z }, 9)) continue;
    return { x: a.x, y: sup, z: a.z, yaw };
  }
  return undefined;
}
export function porNaAgua(dim, tipo, q, casco) {
  const e = safe(() => dim.spawnEntity(tipo, { x: q.x, y: q.y, z: q.z }, { initialRotation: q.yaw })); if (!e) return undefined;
  safe(() => e.setRotation({ x: 0, y: q.yaw })); if (typeof casco === 'number') safe(() => e.setDynamicProperty('olimpo:casco', casco));
  const s = registrar(e); s.yaw = q.yaw; s.sup = q.y; espirrar(dim, q, 18, 1.1); som(dim, 'onda', q, 1); return s;
}
export async function abrirEstaleiro(p, v, frase) {
  const c = safe(() => p.getComponent('minecraft:inventory').container); if (!c) return;
  const criativo = safe(() => p.getGameMode()) === GameMode.Creative, T = ['olimpo:trirreme', 'olimpo:argo'], tem = { m: contarMadeira(c), o: contar(c, 'minecraft:gold_ingot') };
  const custo = (F) => `${F.madeira} madeiras e ${F.ouro} barras de ouro`, cor = (F) => (criativo || (tem.m >= F.madeira && tem.o >= F.ouro) ? '§2' : '§4');
  const f = new ActionFormData().title('Estaleiro do Litoral').body(`§o"${frase}"§r\n\n§6Trirreme§r: rápida e de guerra, com esporão de bronze.\n§bArgo§r: maior e mais forte, com Atena na proa avisando os perigos.\n\nVocê tem: ${tem.m} madeiras e ${tem.o} barras de ouro.\n§7(1 tora vale 4 madeiras)`);
  for (const t of T) f.button(`${FROTA[t].nome}\n${cor(FROTA[t])}${custo(FROTA[t])}`, `textures/items/${FROTA[t].item.replace(':', '_')}`);
  f.button('Só conversar');
  const r = await f.show(p); if (r.canceled || r.selection === undefined || r.selection > 1 || !valid(p)) return;
  const tipo = T[r.selection], F = FROTA[tipo], dim = p.dimension, fala = (s) => safe(() => p.sendMessage('§6Construtor: §f' + s));
  if (!criativo) {
    const m = contarMadeira(c), o = contar(c, 'minecraft:gold_ingot');
    if (m < F.madeira || o < F.ouro) { fala(`Para ${tipo === T[0] ? 'a Trirreme' : 'o Argo'} faltam ${[m < F.madeira ? `${F.madeira - m} madeiras` : '', o < F.ouro ? `${F.ouro - o} barras de ouro` : ''].filter(Boolean).join(' e ')}. Volte quando juntar.`); return; }
  }
  const q = v && naVaga(dim, tipo, v);
  if (!criativo) { pagarMadeira(p, c, F.madeira); tirar(c, /^minecraft:gold_ingot$/, F.ouro); }
  if (q && porNaAgua(dim, tipo, q)) {
    titulo(p, tipo === T[0] ? '§6Trirreme pronta!' : '§bO Argo está pronto!', { subtitle: '§fEle está na água, perto do cais', stayDuration: 70 }); safe(() => dim.playSound('random.anvil_use', p.location, { volume: 0.6, pitch: 0.8 })); safe(() => dim.playSound('random.levelup', p.location, { volume: 1, pitch: 0.8 }));
    fala(`Está na água, ${rumo(q.x - p.location.x, q.z - p.location.z)} daqui. Bons ventos!`);
  } else { dar(p, [new ItemStack(F.item, 1)]); fala('O cais está cheio, então desmontei para você levar. Toque na água com ele na mão e o barco aparece.'); }
}
ganchosVila.construtor = (p, m, frase) => {
  const l = m.location, v = vilasPerto(l.x, l.z).find(([, e]) => e.t === 'litoral' && e.est === 'pronta' && Math.hypot(e.cx - l.x, e.cz - l.z) < REGRAS_MAR.estaleiroRaio);
  system.run(() => { abrirEstaleiro(p, v?.[1], frase).catch(() => {}); }); return true;
};

// ------------------------------------------------------------------ guardar e pôr na água com o item
world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
  const p = ev.player, e = ev.target, F = FROTA[safe(() => e.typeId) ?? '']; if (!F?.item || !safe(() => p.isSneaking) || !valid(e)) return;
  const s = registrar(e); if (s.guardado || s.afunda || passageiros(e).length) return; s.guardado = true;
  const it = new ItemStack(F.item, 1); if (s.casco < F.casco) { safe(() => it.setDynamicProperty('olimpo:casco', Math.round(s.casco))); safe(() => it.setLore([`§7Casco: ${Math.round((100 * s.casco) / F.casco)}%`])); } if (e.nameTag) it.nameTag = e.nameTag;
  const l = { ...e.location }, dim = e.dimension; BARCOS.delete(e.id); safe(() => e.remove()); dar(p, [it]); espirrar(dim, l, 16, 1); som(dim, 'range', l, 0.9);
});
const USOU = new Map();
world.afterEvents.itemUse.subscribe((ev) => {
  const p = ev.source, it = ev.itemStack, tipo = Object.keys(FROTA).find((k) => FROTA[k].item && FROTA[k].item === it?.typeId); if (!tipo || !valid(p)) return;
  if ((USOU.get(p.id) ?? 0) > system.currentTick) return; USOU.set(p.id, system.currentTick + 10);
  const dim = p.dimension, r = safe(() => p.getBlockFromViewDirection({ includeLiquidBlocks: true, includePassableBlocks: true, maxDistance: 16 })), diz = (m) => safe(() => p.onScreenDisplay.setActionBar(m));
  if (!r || !ehAgua(r.block)) { diz('§eOlhe para a água e toque de novo.'); return; }
  const F = FROTA[tipo], yaw = safe(() => p.getRotation().y) ?? 0, sup = superficie(dim, r.block.x + 0.5, r.block.y + 0.5, r.block.z + 0.5);
  // tenta de frente para o jogador e, se não couber, vai girando
  for (const g of [0, 90, -90, 45, -45, 180]) for (const d of [F.popa, 2, 0]) {
    if (sup === undefined) break; const y = ang180(yaw + g), f = frente(yaw), x = r.block.x + 0.5 + f.x * d, z = r.block.z + 0.5 + f.z * d;
    if (!cabe(dim, tipo, x, z, y, sup) || temBarcoPerto(dim, { x, y: sup, z }, 8)) continue;
    const casco = safe(() => it.getDynamicProperty('olimpo:casco')), s = porNaAgua(dim, tipo, { x, y: sup, z, yaw: y }, casco); if (!s) return; if (it.nameTag) safe(() => { s.e.nameTag = it.nameTag; });
    const c = safe(() => p.getComponent('minecraft:inventory').container); if (c && safe(() => c.getItem(p.selectedSlotIndex))?.typeId === F.item) safe(() => c.setItem(p.selectedSlotIndex, undefined));
    return;
  }
  diz('§eNão cabe aqui: o barco precisa de mais água livre.');
});

// ------------------------------------------------------------------ barquinhos dos pescadores no cais
const BOIAS = [[-12.5, 15, 1], [-1.2, 14, -1], [-19.5, 20, 1]];
function barquinhosDoCais(p) {
  const l = p.location;
  for (const [id, v] of vilasPerto(l.x, l.z)) {
    if (v.t !== 'litoral' || v.est !== 'pronta' || Math.hypot(v.cx - l.x, v.cz - l.z) > 70) continue;
    const k = 'olimpo:barquinhos:' + id, dia = safe(() => world.getDay()) ?? 0; if (safe(() => world.getDynamicProperty(k)) === dia) continue;   // confere uma vez por dia
    const dim = p.dimension, meio = noMundo(v, -8, 0, 18); if (!safe(() => dim.isChunkLoaded(meio))) continue;
    const ja = (safe(() => dim.getEntities({ type: 'olimpo:barquinho', location: meio, maxDistance: 45 })) ?? []).length; let n = ja;
    for (const [x, z, s] of BOIAS) { if (n >= BOIAS.length) break; const a = noMundo(v, x, 0, z), b = noMundo(v, x, 0, z + 3 * s), sup = superficie(dim, a.x, v.y0 - 0.5, a.z), yaw = yawPara(b.x - a.x, b.z - a.z); if (sup === undefined || !cabe(dim, 'olimpo:barquinho', a.x, a.z, yaw, sup) || temBarcoPerto(dim, { x: a.x, y: sup, z: a.z }, 4)) continue; if (porNaAgua(dim, 'olimpo:barquinho', { x: a.x, y: sup, z: a.z, yaw })) n++; }
    safe(() => world.setDynamicProperty(k, dia));
  }
}

// ------------------------------------------------------------------ o relógio
function procurar() {   // barcos que entraram no pedaço carregado do mundo; navio pirata e Caríbdis esquecidos (o jogo fechou no meio) somem
  const dims = new Set(); for (const p of safe(() => world.getAllPlayers()) ?? []) if (valid(p)) dims.add(p.dimension);
  for (const d of dims) {
    for (const e of safe(() => d.getEntities({ families: ['olimpo_barco'] })) ?? []) if (valid(e)) {
      if (e.typeId === 'olimpo:navio_pirata' && !BARCOS.has(e.id) && ATAQUE?.n.e.id !== e.id) { for (const r of passageiros(e)) safe(() => r.remove()); safe(() => e.remove()); continue; }
      registrar(e);
    }
    for (const e of safe(() => d.getEntities({ type: 'olimpo:caribdis' })) ?? []) if (valid(e) && CARIBDIS?.e.id !== e.id) safe(() => e.remove());
  }
}
export function passoDoMar() {
  const t = system.currentTick;
  if (t % 20 === 0) procurar();
  if (t % 4 === 0) for (const p of safe(() => world.getAllPlayers()) ?? []) if (valid(p) && !safe(() => p.getComponent('minecraft:riding')?.entityRidingOn)) conferirLado(p);
  cuidarDaCaribdis(t);
  for (const [id, s] of BARCOS) {
    if (!valid(s.e)) { BARCOS.delete(id); continue; }
    if (s.afunda) { descendo(s, t); continue; }
    if (s.tipo === 'olimpo:navio_pirata') { if (!ATAQUE || ATAQUE.n !== s) navegar(s, t, { avante: 0, lado: 0 }); continue; }
    const gente = s.parado > 40 && t % 5 ? s.gente ?? [] : passageiros(s.e), cap = capitaoDe(gente.filter(valid)); s.gente = gente;
    if (s.casco < s.F.casco && t - s.feridoEm > 400 && t % 100 === 0) { s.casco = Math.min(s.F.casco, s.casco + 2); safe(() => s.e.setDynamicProperty('olimpo:casco', Math.round(s.casco))); }   // a tripulação remenda o casco
    if (!cap && s.parado > 40) {   // parado e vazio: quase não gasta (só confere a água de vez em quando)
      if (t % 10) continue; const l = s.e.location; s.sup = superficie(s.e.dimension, l.x, l.y, l.z); s.supEm = t;
      if (s.sup !== undefined && Math.abs(l.y - s.sup) < 0.2) { safe(() => s.e.clearVelocity()); mostrar(s, 'mar', CLIMA === 'Clear' ? 0 : 1); continue; }
      s.parado = 0;
    }
    const mv = cap ? safe(() => cap.inputInfo.getMovementVector()) ?? { x: 0, y: 0 } : { x: 0, y: 0 };
    navegar(s, t, { avante: Math.abs(mv.y) > 0.3 ? lim(mv.y, -1, 1) : 0, lado: Math.abs(mv.x) > 0.2 ? lim(-mv.x * LADO, -1, 1) : 0 });
    if (s.afunda || !cap) { if (s.props.fala) mostrar(s, 'fala', false); continue; }
    if (s.cap !== cap.id) { s.cap = cap.id; dica(cap, s.F); }
    if (t % 100 === 0) { s.aberto = s.sup !== undefined && altoMar(s.e.dimension, s.e.location); s.noMar = s.aberto ? s.noMar + (Math.abs(s.vel) > 0.08 ? 100 : 0) : Math.max(0, s.noMar - 300); if (safe(() => s.e.dimension.id) === OVER) perigos(s, t); }
    if (t % 5 === 0) painel(s, cap, t);
    if (s.tipo === 'olimpo:argo') vozDoArgo(s, t);
  }
  cuidarDosPiratas(t);
  if (t % 100 === 40) for (const p of safe(() => world.getAllPlayers()) ?? []) if (valid(p) && safe(() => p.dimension.id) === OVER) barquinhosDoCais(p);
  if (t % 1200 === 0) for (const [k, q] of ULT_GOLPE) if (t - q > 1200) ULT_GOLPE.delete(k);
}
system.runInterval(() => safe(passoDoMar), 1);
world.afterEvents.playerLeave.subscribe((ev) => { USOU.delete(ev.playerId); });
export const estadoDoMar = () => ({ ATAQUE, CARIBDIS, LADO });
export function zerarMar() { ATAQUE = undefined; CARIBDIS = undefined; ultimoAtaque = -99999; ultimaCaribdis = -99999; BARCOS.clear(); }
