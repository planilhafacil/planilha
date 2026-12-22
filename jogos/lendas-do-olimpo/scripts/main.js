// Lendas do Olimpo — parte 1
// Graças dos deuses, relíquias, troca dos monstros, Altar do Olimpo e chefões.
import {
  world, system, ItemStack, ItemLockMode, EquipmentSlot, GameMode, InputButton, ButtonState,
  EntityDamageCause, InputPermissionCategory, BlockPermutation, BlockVolume,
} from '@minecraft/server';
import { alvos } from './alvos.js';
import { planejarMonte, colunasNecessarias } from './templo.js';
import './mobs.js'; // poderes dos monstros comuns
import './equipamentos.js'; // espadas de poder, anéis e bônus das armaduras
import { ondaDeTerra, terremoto, golpeFoice, usarAmpulheta } from './armas.js'; // poderes especiais das armas dos chefões
import { golpe, somMob } from './fisica.js'; // física: golpes, empurrões e pedaços ao morrer
import { ganchos } from './submundo.js'; // Templo do Submundo, Cérbero (guardião), Hades e os prêmios deles
import './montarias.js'; // Pégaso, Grifo, Hipocampo e as Asas de Pégaso
import './covis_jogo.js'; // covis dos chefões espalhados pelo mundo (labirinto, jardim, pântano e forja)
import './armas_deuses.js'; // armas dos 5 deuses do sorteio (Espada de Ares, Lança de Atena, Caduceu de Hermes, Arco de Ártemis, Lira de Apolo)
import './armas_arena.js'; // Armas da Arena: 10 armas x 4 níveis, ganhas no baú das ondas dos chefões
import './sandalias.js'; // Sandálias Aladas: mais rápido, pulo duplo, sem dano de queda e voo curto
import { acao, reacao, manter, ultima, ocupado as movOcupado, quandoLivre, QUADROS } from './movchefes.js'; // movimentos dos chefões dos covis (Parte 4 do realismo)
import { chefeEmAtaque, definirChefeOcupado } from './combate.js'; // combate novo: esquiva, combo, defesa perfeita, golpes fortes dos monstros
import { titulo } from './tela.js'; // títulos
import { turbinada, transformarArmadura, PODER_ARMADURA, RELIQUIA_TURBINADA, FORCA_LUGAR, forcaDoLugar, apoloSemSol } from './armaduras_deuses.js';
import { usarSupremo, NOME_SUPREMO, cargaSupremo, furiaAres, disparadaHermes, flechasGuiadas, luzQueima, registrarFlecha, chamarLoba } from './poderes_deuses.js'; // reforço dos deuses e poderes supremos // armaduras dos deuses, poderes e voo
import { toqueDaMorte, exercitoDosMortos, ganchosHades, KEY_VITORIAS, VITORIAS_ROMA, podeVirarHades } from './hades.js'; // Etapa 2: graça de Hades, exército, Bidente, Romã e Selos
import { tocarAltarSubmundo } from './submundo.js';
import { tocarAltarMar, prisaoDeAgua, ganchosPoseidon, poseidonOcupado, podeVirarPoseidon, KEY_VITORIAS_POSEIDON, VITORIAS_CONCHA } from './poseidon.js'; // Etapa 3: Templo de Poseidon, Ceto, Poseidon, Tridente e Prisão de Água
import { abrirMissoes, marcarRaio, fatorFavor } from './missoes.js'; // Missões dos deuses no Altar do Olimpo e o Favor dos deuses
import { tocarAltarCeu, saltoDoTrovao, ganchosZeus, zeusOcupado, KEY_VITORIAS_ZEUS, VITORIAS_AMBROSIA } from './zeus.js'; // Etapa 4: Zeus no End, Águia de Zeus, Zeus, Raio Mestre e Salto do Trovão
import { tocarAltarArena } from './arena.js'; // Arena com ondas: o Coliseu, 20 ondas, chefões, plateia, armadilhas e placar
import { vilaPronta } from './vilas.js'; // Vilas gregas: plebeus, Esparta, litoral e Atenas; moradores, trocas em dracmas, baús escondidos e mapa do tesouro
import './barcos.js'; // Barcos gregos: Trirreme, Argo, estaleiro, vento, ondas, esporão, piratas e a Caríbdis
import './mochila.js'; // Mochila: 3 tamanhos, aberta no chão, guarda tudo, nas costas, só o dono abre

// ------------------------------------------------------------------ utilidades
const KEY_GRACA = 'olimpo:graca';
const KEY_ALTAR = 'olimpo:altar';
const KEY_MONTE = 'olimpo:monte';
const KEY_ARENA = 'olimpo:arena';
const PLAYER = 'minecraft:player';

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const flat = (a) => norm({ x: a.x, y: 0, z: a.z });
const rotY = (v, ang) => ({ x: v.x * Math.cos(ang) - v.z * Math.sin(ang), y: v.y, z: v.x * Math.sin(ang) + v.z * Math.cos(ang) });

/** @param {() => any} fn */
function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
/** @param {import('@minecraft/server').Dimension} dim */
function particle(dim, id, loc) { safe(() => dim.spawnParticle(id, loc)); }
/** @param {import('@minecraft/server').Dimension} dim */
function sound(dim, id, loc, volume = 1, pitch = 1) { safe(() => dim.playSound(id, loc, { volume, pitch })); }
/** @param {import('@minecraft/server').Entity} e */
function eff(e, id, ticks, amplifier = 0, showParticles = false) { safe(() => e.addEffect(id, ticks, { amplifier, showParticles })); }
/** @param {import('@minecraft/server').Entity} e */
function hp(e) { return /** @type {import('@minecraft/server').EntityHealthComponent | undefined} */ (safe(() => e.getComponent('minecraft:health'))); }
/** @param {import('@minecraft/server').Entity} e */
function heal(e, n) { const h = hp(e); if (h && h.currentValue > 0 && h.currentValue < h.effectiveMax) safe(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n))); }
/** @param {import('@minecraft/server').Player} p */
function isCreative(p) { return safe(() => { const g = p.getGameMode(); return g === GameMode.Creative || g === GameMode.Spectator; }) ?? false; }
/** @param {import('@minecraft/server').Player} p */
function actionbar(p, text) { safe(() => p.onScreenDisplay.setActionBar(text)); }
/** @param {import('@minecraft/server').Player} p */
function title(p, t, subtitle = '', stay = 50) { titulo(p, t, { stayDuration: stay, subtitle }); }
/** @param {import('@minecraft/server').Entity} e */
function hurt(e, amount, by, cause = EntityDamageCause.entityAttack) { safe(() => e.applyDamage(amount, by ? { cause, damagingEntity: by } : { cause })); }
/** @param {import('@minecraft/server').Entity} e */
function knock(e, dir, force, up) { safe(() => e.applyKnockback({ x: dir.x * force, z: dir.z * force }, up)); }
/** @param {import('@minecraft/server').Entity} p */
function equip(p, slot) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).getEquipment(slot)); }
/** @param {import('@minecraft/server').Entity} p */
function mainhand(p) { return equip(p, EquipmentSlot.Mainhand); }
/** @param {import('@minecraft/server').Player} p */
function inventory(p) { return safe(() => /** @type {any} */ (p.getComponent('minecraft:inventory')).container); }
/** @param {import('@minecraft/server').Entity} e */
function valid(e) { return !!e && safe(() => e.isValid) === true; }
function isPlayer(e) { return !!e && safe(() => e.typeId) === PLAYER; }
/** @param {import('@minecraft/server').Dimension} dim */
function nearbyPlayers(dim, loc, r) {
  return safe(() => dim.getPlayers({ location: loc, maxDistance: r, excludeGameModes: [GameMode.Creative, GameMode.Spectator] })) ?? [];
}
/** @param {import('@minecraft/server').Dimension} dim */
function nearbyMonsters(dim, loc, r) { return safe(() => dim.getEntities({ location: loc, maxDistance: r, families: ['monster'] })) ?? []; }
function bar(frac, n = 10) { const k = Math.max(0, Math.min(n, Math.round(frac * n))); return '§c' + '|'.repeat(k) + '§8' + '|'.repeat(n - k); }

// estado por jogador (só na memória)
/** @type {Map<string, any>} */
const STATE = new Map();
/** @param {import('@minecraft/server').Entity} p */
function S(p) {
  let s = STATE.get(p.id);
  if (!s) { s = { cd: {}, duplo: false, gaze: 0, gazeLivre: 0, pedraAte: 0, congelado: false, triploAte: 0, quintuplo: false, fogoSeguroAte: 0 }; STATE.set(p.id, s); }
  return s;
}
/** @param {import('@minecraft/server').Entity} p */
function graca(p) { const g = safe(() => p.getDynamicProperty(KEY_GRACA)); return typeof g === 'string' && GODS[g] ? g : undefined; }

// ------------------------------------------------------------------ deuses
const GODS = {
  zeus: { nome: 'Zeus', cor: '§e', peso: 0, cd: 15,
    poder: 'Raio onde você mirar (agachado: Salto do Trovão)', sempre: 'Imune a raios, pula mais alto e plana segurando PULAR no ar' },
  poseidon: { nome: 'Poseidon', cor: '§b', peso: 0, cd: 12,
    poder: 'Onda que empurra os inimigos (agachado: Prisão de Água)', sempre: 'Respira debaixo d\'água e nada mais rápido' },
  ares: { nome: 'Ares', cor: '§c', peso: 20, cd: 20,
    poder: 'Fúria de Ares: Força II, Velocidade II e Resistência por 12 s; os golpes jogam os monstros longe', sempre: 'Bate mais forte com pouca vida e cada monstro derrotado cura 1 coração' },
  atena: { nome: 'Atena', cor: '§7', peso: 20, cd: 25,
    poder: 'Égide de Atena: 6 corações extras e Resistência II por 10 s', sempre: 'Leva 20% menos dano' },
  hermes: { nome: 'Hermes', cor: '§a', peso: 20, cd: 6,
    poder: 'Disparada que atropela os monstros no caminho', sempre: 'Velocidade III, pulo duplo, voo sem limite bem rápido, menos dano de queda e sorte de ladrão' },
  artemis: { nome: 'Ártemis', cor: '§d', peso: 20, cd: 20,
    poder: '3 flechas que perseguem o alvo por 10 s (agachado: chama a Loba de Prata)', sempre: 'Visão noturna, vê os monstros marcados e metade das flechas volta' },
  apolo: { nome: 'Apolo', cor: '§6', peso: 20, cd: 25,
    poder: 'Luz que cura você e os amigos e queima os monstros em volta', sempre: 'Regeneração maior e flechas de sol (só com o sol)' },
  // Hades não vem no sorteio: a graça é ganha com a Romã do Submundo (3 vitórias sobre Hades)
  hades: { nome: 'Hades', cor: '§5', peso: 0, cd: 1,
    poder: 'Toque da Morte: suga a vida dos monstros em volta e cura você (agachado: Exército dos Mortos)', sempre: 'Enxerga no escuro e não pega Wither; no escuro ganha Força e Resistência' },
};
const RELIC = (g) => 'olimpo:reliquia_' + g;

function sortearDeus() {
  let r = Math.random() * 100;
  for (const [k, g] of Object.entries(GODS)) { r -= g.peso; if (r < 0) return k; }
  return 'apolo';
}

function itemReliquia(g) {
  const d = GODS[g];
  const it = new ItemStack(RELIC(g), 1);
  it.lockMode = ItemLockMode.inventory;
  it.keepOnDeath = true;
  safe(() => it.setLore([`§7Poder: §f${d.poder}`, `§7Recarga: §f${d.cd} segundo${d.cd > 1 ? 's' : ''}`, g === 'hades' ? '§8Olhe para o chão (ou toque no Altar do Submundo) para ver detalhes'
    : (g === 'artemis' || g === 'poseidon' || g === 'zeus') ? '§8Olhe para o chão e use para ver detalhes' : '§8Agache e use para ver detalhes']));
  return it;
}

/** @param {import('@minecraft/server').Player} p */
function temReliquia(p, g) {
  const c = inventory(p);
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === RELIC(g)) return true; }
  const off = equip(p, EquipmentSlot.Offhand);
  return !!off && off.typeId === RELIC(g);
}

/** @param {import('@minecraft/server').Player} p */
function garantirReliquia(p) {
  const g = graca(p);
  if (!g || S(p).revelando || temReliquia(p, g)) return;
  const c = inventory(p);
  if (!c) return;
  const sobra = c.addItem(itemReliquia(g));
  if (sobra) actionbar(p, `§eLibere um espaço no inventário para receber a Relíquia de ${GODS[g].nome}.`);
}

/** @param {import('@minecraft/server').Player} p */
function explicar(p) {
  const g = graca(p);
  if (!g) return;
  const d = GODS[g];
  const s = S(p);
  const falta = Math.max(0, Math.ceil(((s.cd[g] || 0) - system.currentTick) / 20));
  p.sendMessage(`${d.cor}§l== Graça de ${d.nome} ==`);
  p.sendMessage(`§6Poder (usar a relíquia): §f${d.poder} §7(recarga ${d.cd}s${falta ? `, faltam ${falta}s` : ', pronto!'})`);
  p.sendMessage(`§6Sempre ativo: §f${d.sempre}`);
  p.sendMessage('§6Todas as graças: §fregeneram meio coração a cada 4 segundos');
  if (g === 'hermes') p.sendMessage('§6Voo: §fpule e aperte PULAR de novo no ar, segurando. Voa sem limite e bem rápido.');
  const fl = FORCA_LUGAR[g];
  if (fl && g !== 'hermes') p.sendMessage(`§6Força do lugar: §f${fl.onde}: ${fl.ganha}. §7Com a armadura de ${d.nome}: ${fl.armadura}.${forcaDoLugar(p) ? ' §a(ativa agora)' : ''}`);
  if (g === 'apolo') p.sendMessage(`§6Voo de dia: §fpule e aperte PULAR de novo no ar, segurando (sem limite). §8${fl.fraco}`);
  if (g === 'artemis') p.sendMessage('§6Loba de Prata: §fagachado, use a relíquia: uma loba amiga caça com você (se cair, volta em 1 minuto).');
  if (g === 'hades') {
    p.sendMessage(`§6Exército dos Mortos: §fagachado, use a relíquia: ${turbinada(p, 'hades') ? 5 : 3} guerreiros fantasmas saem do chão e lutam por você por 20 s (recarga 30 s).`);
    p.sendMessage('§6Selos de Hades: §fcada vitória sobre Hades (dando o último golpe) dá um Selo; no §4Altar do Submundo§f ele vira capacete, peitoral, calças, botas ou o §5Bidente de Hades§f.');
  } else if (podeVirarHades(g)) {
    const v = /** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS))) ?? 0;
    if (v > 0) p.sendMessage(`§5Vitórias sobre Hades: §f${v}/${VITORIAS_ROMA} §7(com ${VITORIAS_ROMA} você ganha a Romã do Submundo, que troca a sua graça pela de Hades)`);
  }
  if (g === 'zeus') {
    p.sendMessage(`§6Salto do Trovão: §fagachado, use a relíquia: você pula bem alto, despenca com tudo e onde cair solta um anel de ${turbinada(p, 'zeus') ? 10 : 6} raios; os monstros a até ${turbinada(p, 'zeus') ? 12 : 8} blocos levam o choque e voam longe (recarga ${turbinada(p, 'zeus') ? 14 : 20} s). A queda não machuca.`);
    p.sendMessage('§6Selos de Zeus: §fcada vitória sobre Zeus (dando o último golpe) dá um Selo; no §eAltar do Céu§f ele vira capacete, peitoral, calças, botas ou o §eRaio Mestre§f.');
  } else {
    const v = /** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_ZEUS))) ?? 0;
    if (v > 0) p.sendMessage(`§eVitórias sobre Zeus: §f${v}/${VITORIAS_AMBROSIA} §7(com ${VITORIAS_AMBROSIA} você ganha a Ambrosia, que troca a sua graça pela de Zeus)`);
  }
  if (g === 'poseidon') {
    p.sendMessage(`§6Prisão de Água: §fagachado, use a relíquia: os monstros a até ${turbinada(p, 'poseidon') ? 12 : 8} blocos ficam presos em bolhas que sobem, flutuam 4 s e estouram (a queda machuca); chefões só ficam lentos (recarga 25 s).`);
    p.sendMessage('§6Selos de Poseidon: §fcada vitória sobre Poseidon (dando o último golpe) dá um Selo; no §bAltar do Mar§f ele vira capacete, peitoral, calças, botas ou o §bTridente de Poseidon§f.');
  } else if (podeVirarPoseidon(g)) {
    const v = /** @type {number} */ (safe(() => p.getDynamicProperty(KEY_VITORIAS_POSEIDON))) ?? 0;
    if (v > 0) p.sendMessage(`§bVitórias sobre Poseidon: §f${v}/${VITORIAS_CONCHA} §7(com ${VITORIAS_CONCHA} você ganha a Concha de Poseidon, que troca a sua graça pela de Poseidon)`);
  }
  if (NOME_SUPREMO[g]) p.sendMessage(`§6Poder supremo (com a armadura completa): §f${NOME_SUPREMO[g]}§7 — a barra enche sozinha em 20 s (lutando em 10 s); cheia, olhe para o céu e use a relíquia.${turbinada(p, g) ? ` Barra: ${Math.round(cargaSupremo(p) * 100)}%` : ''}`);
  if (turbinada(p, g)) p.sendMessage(`§6Armadura de ${d.nome}: §f${PODER_ARMADURA[g]}\n§6Relíquia turbinada: §f${RELIQUIA_TURBINADA[g]}, recarga 30% mais rápida.`);
  else if (g === 'hades') p.sendMessage('§6Armadura de Hades: §fnão nasce do Adamante: cada Selo de Hades vira uma peça no Altar do Submundo.');
  else if (g === 'poseidon') p.sendMessage('§6Armadura de Poseidon: §fnão nasce do Adamante: cada Selo de Poseidon vira uma peça no Altar do Mar.');
  else if (g === 'zeus') p.sendMessage('§6Armadura de Zeus: §fnão nasce do Adamante: cada Selo de Zeus vira uma peça no Altar do Céu (no End).');
  else p.sendMessage(`§6Armadura de ${d.nome}: §fvista as 4 peças de Adamante e toque no altar principal do Olimpo segurando a sua relíquia.`);
}

/** @param {import('@minecraft/server').Player} p */
function revelarGraca(p) {
  const g = sortearDeus();
  p.setDynamicProperty(KEY_GRACA, g);
  S(p).revelando = true;
  const d = GODS[g];
  title(p, '§6Os deuses do Olimpo', '§fescolheram você...', 45);
  sound(p.dimension, 'ambient.weather.thunder', p.location, 0.6, 1.2);
  system.runTimeout(() => {
    if (!valid(p)) return;
    S(p).revelando = false;
    title(p, `${d.cor}§lGraça de ${d.nome}`, `§f${d.poder}`, 70);
    safe(() => p.playSound('random.totem', { volume: 0.7 }));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      particle(p.dimension, 'minecraft:villager_happy', add(p.location, { x: Math.cos(a) * 1.2, y: 1, z: Math.sin(a) * 1.2 }));
    }
    garantirReliquia(p);
    explicar(p);
    p.sendMessage('§7Dica: segure a relíquia e use (toque/clique direito) para soltar o poder. Ela nunca se perde, nem quando você morre.');
  }, 60);
}

// ------------------------------------------------------------------ poderes ativos
/** @type {Record<string, (p: import('@minecraft/server').Player) => boolean | void>} */
const PODERES = {
  zeus(p) {
    const dim = p.dimension;
    let alvo;
    const ents = safe(() => p.getEntitiesFromViewDirection({ maxDistance: 48 })) ?? [];
    for (const h of ents) {
      if (h.entity.id !== p.id && safe(() => h.entity.typeId) !== 'minecraft:item') { alvo = h.entity.location; break; }
    }
    if (!alvo) {
      const b = safe(() => p.getBlockFromViewDirection({ maxDistance: 64 }));
      if (b) alvo = { x: b.block.x + 0.5, y: b.block.y + 1, z: b.block.z + 0.5 };
    }
    if (!alvo) { actionbar(p, '§eMire em algum alvo (até 64 blocos).'); return false; }
    const forte = turbinada(p, 'zeus');
    S(p).fogoSeguroAte = system.currentTick + (forte ? 120 : 80);
    safe(() => dim.spawnEntity('minecraft:lightning_bolt', alvo));
    for (const m of nearbyMonsters(dim, alvo, 3.5)) { marcarRaio(p, m); hurt(m, 6, p); } // Missões: Zeus conta quem cai pelo raio
    if (forte) { // armadura de Zeus: tempestade de 3 raios em volta do alvo
      for (const [k, atraso] of [[0, 6], [1, 12]]) {
        const a = Math.random() * Math.PI * 2 + k * Math.PI;
        const l = { x: alvo.x + Math.cos(a) * 3, y: alvo.y, z: alvo.z + Math.sin(a) * 3 };
        system.runTimeout(() => {
          safe(() => dim.spawnEntity('minecraft:lightning_bolt', l));
          for (const m of nearbyMonsters(dim, l, 3.5)) { marcarRaio(p, m); hurt(m, 6, p); }
        }, atraso);
      }
    }
    return true;
  },
  poseidon(p) {
    const dim = p.dimension;
    const dir = flat(p.getViewDirection());
    const o = p.location;
    const forte = turbinada(p, 'poseidon'); // armadura de Poseidon: onda 2x mais longe e mais forte
    const ents = safe(() => dim.getEntities({ location: o, maxDistance: forte ? 16 : 8, excludeTypes: [PLAYER, 'minecraft:item', 'minecraft:xp_orb'], excludeFamilies: ['olimpo_efeito'] })) ?? [];
    for (const e of ents) {
      if (!safe(() => e.hasComponent('minecraft:health'))) continue;
      const to = sub(e.location, o);
      if (len(to) < 0.1) continue;
      const n = flat(to);
      if (dot(n, dir) < 0.2) continue;
      knock(e, n, forte ? 3.8 : 2.6, forte ? 0.7 : 0.55);
      if (safe(() => e.matches({ families: ['monster'] }))) hurt(e, forte ? 6 : 4, p);
      safe(() => e.extinguishFire());
    }
    for (let r = 1; r <= (forte ? 14 : 7); r++) {
      for (let a = -0.9; a <= 0.91; a += 0.3) {
        const d = rotY(dir, a);
        particle(dim, 'minecraft:water_splash_particle', add(o, { x: d.x * r, y: 0.4 + (r % 2) * 0.3, z: d.z * r }));
      }
    }
    sound(dim, 'random.splash', o, 1, 0.8);
    safe(() => p.extinguishFire());
    return true;
  },
  ares(p) {
    const forte = turbinada(p, 'ares'); // armadura de Ares: 20 s e Força III
    const ticks = forte ? 400 : 240;
    eff(p, 'strength', ticks, forte ? 2 : 1, true);
    eff(p, 'speed', ticks, 1, true);
    eff(p, 'resistance', ticks, 0, true);
    furiaAres(p, ticks); // os golpes jogam os monstros longe
    sound(p.dimension, 'mob.ravager.roar', p.location, 0.8, 1.3);
    actionbar(p, forte ? '§cFúria de Ares! Força III, Velocidade II e Resistência por 20 segundos.' : '§cFúria de Ares! Força II, Velocidade II e Resistência por 12 segundos.');
    return true;
  },
  atena(p) {
    const forte = turbinada(p, 'atena'); // armadura de Atena: 8 corações e protege os amigos perto
    eff(p, 'absorption', 200, forte ? 3 : 2, true);
    eff(p, 'resistance', 200, 1, true);
    if (forte) for (const q of safe(() => p.dimension.getPlayers({ location: p.location, maxDistance: 8 })) ?? []) if (q.id !== p.id) eff(q, 'absorption', 200, 1, true);
    sound(p.dimension, 'item.shield.block', p.location, 1, 0.8);
    actionbar(p, forte ? '§7Égide de Atena! +8 corações e Resistência II por 10 s (e +4 para os amigos perto).' : '§7Égide de Atena! +6 corações e Resistência II por 10 segundos.');
    return true;
  },
  hermes(p) {
    const dir = flat(p.getViewDirection());
    const forte = turbinada(p, 'hermes'); // armadura de Hermes: 2x mais longe e 3 s sem levar dano
    knock(p, dir, forte ? 6.4 : 3.2, forte ? 0.5 : 0.35);
    if (forte) eff(p, 'resistance', 60, 4, true);
    disparadaHermes(p, forte); // atropela os monstros no caminho
    for (let i = 0; i < 6; i++) particle(p.dimension, 'minecraft:villager_happy', add(p.location, { x: -dir.x * i * 0.5, y: 0.5, z: -dir.z * i * 0.5 }));
    sound(p.dimension, 'mob.phantom.flap', p.location, 1, 1.4);
    return true;
  },
  artemis(p) {
    S(p).triploAte = system.currentTick + 200;
    S(p).quintuplo = turbinada(p, 'artemis'); // armadura de Ártemis: 5 flechas por tiro
    flechasGuiadas(p, 200); // as flechas perseguem o alvo
    actionbar(p, S(p).quintuplo ? '§dChuva de Ártemis! 5 flechas por tiro durante 10 segundos.' : '§dChuva de Ártemis! 3 flechas por tiro durante 10 segundos.');
    sound(p.dimension, 'random.bow', p.location, 1, 1.5);
    return true;
  },
  hades(p) {
    return toqueDaMorte(p, turbinada(p, 'hades')); // suga a vida dos monstros (armadura: 12 blocos e mais forte)
  },
  apolo(p) {
    const dim = p.dimension;
    const amigos = safe(() => dim.getPlayers({ location: p.location, maxDistance: 10 })) ?? [p];
    for (const q of amigos) {
      eff(q, 'regeneration', 200, 1, true);
      for (let i = 0; i < 6; i++) particle(dim, 'minecraft:heart_particle', add(q.location, { x: Math.random() - 0.5, y: 1 + Math.random(), z: Math.random() - 0.5 }));
    }
    luzQueima(p, turbinada(p, 'apolo')); // a luz queima os monstros em volta (armadura: mais forte e mais longe)
    sound(dim, 'beacon.activate', p.location, 1, 1.4);
    actionbar(p, `§6Luz de Apolo! Curando ${amigos.length > 1 ? amigos.length + ' jogadores' : 'você'} por 10 segundos.`);
    return true;
  },
};

/** @param {import('@minecraft/server').Player} p @param {import('@minecraft/server').ItemStack | undefined} item */
function usarReliquia(p, item) {
  if (!item || !valid(p)) return;
  const tipo = item.typeId.replace('olimpo:reliquia_', '');
  const g = graca(p);
  if (tipo !== g) { actionbar(p, '§cEsta relíquia não responde a você.'); return; }
  // mirando no Altar do Olimpo: a relíquia transforma o Adamante na armadura do deus (não solta o poder)
  const mirado = safe(() => p.getBlockFromViewDirection({ maxDistance: 6 })?.block);
  if (mirado && mirado.typeId === 'olimpo:altar') { if (altarPrincipal(mirado, p)) transformarArmadura(p, item); return; }
  if (mirado && mirado.typeId === 'olimpo:altar_submundo') { tocarAltarSubmundo(mirado, p); return; } // Altar do Submundo (explicação de Hades e menu)
  if (mirado && mirado.typeId === 'olimpo:altar_mar') { tocarAltarMar(mirado, p); return; } // Altar do Mar (explicação de Poseidon e menu)
  if (mirado && mirado.typeId === 'olimpo:altar_ceu') { tocarAltarCeu(mirado, p); return; } // Altar do Céu (explicação de Zeus e menu)
  if (mirado && mirado.typeId === 'olimpo:altar_arena') { tocarAltarArena(mirado, p); return; } // Altar da Arena (pagar o ouro e lutar)
  const olhar = safe(() => p.getViewDirection().y) ?? 0;
  if (olhar > 0.75 && usarSupremo(p, g)) return; // olhando para o céu: poder supremo (armadura completa)
  if (olhar < -0.8) { explicar(p); return; }      // olhando para o chão: explicação da graça
  if (p.isSneaking) {
    if (g === 'artemis') chamarLoba(p);
    else if (g === 'hades') exercitoDosMortos(p, turbinada(p, 'hades')); // Exército dos Mortos (armadura: 5 guerreiros)
    else if (g === 'poseidon') prisaoDeAgua(p, turbinada(p, 'poseidon')); // Prisão de Água (armadura: 12 blocos)
    else if (g === 'zeus') saltoDoTrovao(p, turbinada(p, 'zeus')); // Salto do Trovão (armadura: anel maior e recarga menor)
    else explicar(p);
    return;
  }
  if (g === 'apolo' && apoloSemSol(p)) { actionbar(p, '§8☾ Sem o sol, a relíquia de Apolo não tem força. §7Espere o dia (ou vista a Armadura de Apolo).'); return; }
  const s = S(p);
  const t = system.currentTick;
  const falta = (s.cd[g] || 0) - t;
  if (falta > 0) { actionbar(p, `§7Recarregando... §f${Math.ceil(falta / 20)}s`); return; }
  const ok = safe(() => PODERES[g](p));
  if (ok === false || ok === undefined) return;
  // armadura do mesmo deus: recarga 30% mais rápida; Zeus no céu (ou na chuva): raio 2x mais rápido;
  // Favor dos deuses (missões): Herói 10%, Semideus 20% e Lenda 30% mais rápida
  const ticks = Math.round(GODS[g].cd * 20 * (turbinada(p, g) ? 0.7 : 1) * (g === 'zeus' && forcaDoLugar(p) ? 0.5 : 1) * fatorFavor(p));
  s.cd[g] = t + ticks;
  safe(() => p.startItemCooldown('olimpo_' + g, ticks));
}

// ------------------------------------------------------------------ poderes passivos (laço principal)
let tick = 0;
function passivos(p) {
  const g = graca(p);
  if (!g) return;
  const s = S(p);
  const t = tick;
  if (p.isOnGround) s.duplo = false;

  // regeneração de todas as graças (Apolo um pouco mais)
  if (t % (g === 'apolo' ? 50 : 80) === 0 && !(g === 'apolo' && apoloSemSol(p))) heal(p, 1);   // Apolo sem o sol: sem regeneração

  if (t % 100 === 0) {
    garantirReliquia(p);
    if (g === 'zeus') eff(p, 'jump_boost', 300, 1);
    if (g === 'hermes') eff(p, 'speed', 300, 2);   // Velocidade III
    if (g === 'poseidon') eff(p, 'water_breathing', 300, 0);
    if (g === 'artemis' || g === 'hades') eff(p, 'night_vision', 420, 0);
  }
  if (g === 'zeus' && !p.isOnGround && p.isFalling && !p.isInWater && !p.isGliding &&
      safe(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed) {
    eff(p, 'slow_falling', 8, 0);
  }
  if (g === 'poseidon' && p.isInWater) {
    if (t % 40 === 0) eff(p, 'conduit_power', 80, 0);
    if (p.isSwimming && t % 4 === 0) {
      const d = p.getViewDirection();
      safe(() => p.applyKnockback({ x: d.x * 0.5, z: d.z * 0.5 }, d.y * 0.5));
    }
  }
  if (g === 'artemis' && t % 20 === 0) {
    for (const m of nearbyMonsters(p.dimension, p.location, 24)) {
      const h = safe(() => m.getHeadLocation());
      if (h) safe(() => p.spawnParticle('minecraft:villager_angry', { x: h.x, y: h.y + 0.8, z: h.z }));
    }
  }
}

function soltarPedra(p, s) {
  if (s.congelado && tick >= s.pedraAte) {
    s.congelado = false;
    safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, true));
  }
}

system.runInterval(() => {
  tick += 2;
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    safe(() => passivos(p));
    soltarPedra(p, S(p));
  }
  if (tick % 4 === 0) safe(chefoes);
}, 2);

// pulo duplo do Hermes
world.afterEvents.playerButtonInput.subscribe((ev) => {
  if (ev.button !== InputButton.Jump || ev.newButtonState !== ButtonState.Pressed) return;
  const p = ev.player;
  if (graca(p) !== 'hermes') return;
  const s = S(p);
  if (s.duplo || p.isOnGround || p.isInWater || p.isFlying || p.isGliding) return;
  s.duplo = true;
  const v = p.getVelocity();
  const d = flat(p.getViewDirection());
  safe(() => p.applyKnockback({ x: v.x * 1.1 + d.x * 0.2, z: v.z * 1.1 + d.z * 0.2 }, 0.62));
  particle(p.dimension, 'minecraft:villager_happy', p.location);
  sound(p.dimension, 'mob.phantom.flap', p.location, 0.6, 1.6);
});

// ------------------------------------------------------------------ dano: bônus e proteções
const FOGO = new Set([EntityDamageCause.fire, EntityDamageCause.fireTick, EntityDamageCause.lava]);

/** @param {import('@minecraft/server').Entity} p */
function temEgide(p) { const o = equip(p, EquipmentSlot.Offhand); return !!o && o.typeId === 'olimpo:egide'; }
/** Escudo Espartano (Arena) na segunda mão: tira 25% do dano, como a Égide. */
function temEscudoArena(p) { const o = equip(p, EquipmentSlot.Offhand); return !!o && o.typeId.startsWith('olimpo:arena_escudo_'); }
/** @param {import('@minecraft/server').Entity} p */
function armaduraEscamas(p) {
  const pecas = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet].map((s) => equip(p, s)?.typeId);
  return pecas.every((id) => id && id.endsWith('_escamas'));
}

world.beforeEvents.entityHurt.subscribe((ev) => {
  const e = ev.hurtEntity;
  const src = ev.damageSource;
  const cause = src.cause;
  const atk = src.damagingEntity;
  const eid = safe(() => e.typeId);
  if (eid === PLAYER) {
    const g = graca(e);
    const s = S(e);
    if (g === 'zeus' && (cause === EntityDamageCause.lightning || (FOGO.has(cause) && system.currentTick < s.fogoSeguroAte))) { ev.cancel = true; return; }
    if (g === 'atena') ev.damage *= 0.8;
    if (g === 'hermes' && cause === EntityDamageCause.fall) ev.damage *= 0.5;
    if (temEgide(e) || temEscudoArena(e)) ev.damage *= 0.75;
    if (atk && safe(() => atk.typeId) === 'olimpo:hidra') {
      const c = Number(safe(() => atk.getProperty('olimpo:cabecas')) ?? 3);
      ev.damage *= 1 + 0.15 * (c - 3);
    }
  }
  if (atk && isPlayer(atk) && graca(atk) === 'ares') {
    const h = hp(atk);
    if (h && h.currentValue <= h.effectiveMax * 0.4) ev.damage *= 1.5;
  }
  if (eid === 'olimpo:minotauro' && (BOSS.get(e.id)?.tontoAte ?? 0) > tick) ev.damage *= 1.5;
  if ((SEM_FOGO.get(e.id) ?? 0) > system.currentTick && (FOGO.has(cause) || cause === EntityDamageCause.lightning)) ev.cancel = true;
});

world.beforeEvents.effectAdd.subscribe((ev) => {
  if (!ev.effectType.endsWith('poison')) return;
  if (isPlayer(ev.entity) && armaduraEscamas(ev.entity)) ev.cancel = true;
});

world.afterEvents.entityHurt.subscribe((ev) => {
  const e = ev.hurtEntity;
  const id = safe(() => e.typeId);
  if (id === PLAYER && (temEgide(e) || temEscudoArena(e))) gastarEgide(/** @type {any} */ (e));
  if (id === 'olimpo:hidra') hidraFerida(e, ev.damageSource);
});

/** @param {import('@minecraft/server').Player} p */
function gastarEgide(p) {
  safe(() => {
    const eq = /** @type {any} */ (p.getComponent('minecraft:equippable'));
    const it = eq.getEquipment(EquipmentSlot.Offhand);
    const dur = it.getComponent('minecraft:durability');
    if (dur.damage + 1 >= dur.maxDurability) {
      eq.setEquipment(EquipmentSlot.Offhand, undefined);
      sound(p.dimension, 'random.break', p.location);
    } else {
      dur.damage += 1;
      eq.setEquipment(EquipmentSlot.Offhand, it);
    }
  });
}

// ------------------------------------------------------------------ flechas (Ártemis e Arco da Hidra)
/** @param {import('@minecraft/server').Entity} arrow */
function novaFlecha(arrow) {
  if (arrow.hasTag('olimpo_extra')) return;
  const proj = /** @type {any} */ (safe(() => arrow.getComponent('minecraft:projectile')));
  const dono = proj?.owner;
  if (!dono || !isPlayer(dono)) return;
  const arco = mainhand(dono);
  const venenosa = !!arco && arco.typeId === 'minecraft:bow' && (arco.nameTag ?? '').includes('Arco da Hidra');
  if (venenosa) arrow.addTag('olimpo_veneno');
  registrarFlecha(arrow, dono); // Ártemis (guiadas e devolução) e Apolo (flechas de sol)
  if (graca(dono) !== 'artemis' || S(dono).triploAte <= system.currentTick) return;
  system.run(() => {
    if (!valid(arrow)) return;
    const vel = arrow.getVelocity();
    if (len(vel) < 0.3) return;
    for (const ang of (S(dono).quintuplo ? [-0.3, -0.15, 0.15, 0.3] : [-0.15, 0.15])) {
      const extra = safe(() => arrow.dimension.spawnEntity('minecraft:arrow', arrow.location));
      if (!extra) continue;
      extra.addTag('olimpo_extra');
      if (venenosa) extra.addTag('olimpo_veneno');
      safe(() => {
        const pc = /** @type {any} */ (extra.getComponent('minecraft:projectile'));
        pc.owner = dono;
        pc.shoot(rotY(vel, ang), { uncertainty: 0 });
      });
      registrarFlecha(extra, dono, true);
      system.runTimeout(() => { if (valid(extra)) extra.remove(); }, 100);
    }
  });
}

world.afterEvents.projectileHitEntity.subscribe((ev) => {
  if (!safe(() => ev.projectile.hasTag('olimpo_veneno'))) return;
  const alvo = safe(() => ev.getEntityHit().entity);
  if (alvo) eff(alvo, 'poison', 100, 1, true);
});

// ------------------------------------------------------------------ troca dos monstros
const TROCA = {
  'minecraft:zombie': 'olimpo:hoplita', 'minecraft:husk': 'olimpo:hoplita',
  'minecraft:zombie_villager': 'olimpo:hoplita', 'minecraft:zombie_villager_v2': 'olimpo:hoplita',
  'minecraft:skeleton': 'olimpo:centauro', 'minecraft:stray': 'olimpo:centauro',
  'minecraft:bogged': 'olimpo:centauro', 'minecraft:parched': 'olimpo:centauro',
  'minecraft:spider': 'olimpo:aracne', 'minecraft:cave_spider': 'olimpo:aracne',
  'minecraft:creeper': 'olimpo:automato',
  'minecraft:enderman': 'olimpo:sombra',
  'minecraft:phantom': 'olimpo:harpia',
  'minecraft:witch': 'olimpo:feiticeira',
  'minecraft:drowned': 'olimpo:tritao',
  'minecraft:slime': 'olimpo:filhote_hidra',
  // Nether
  'minecraft:blaze': 'olimpo:furia', 'minecraft:ghast': 'olimpo:alma_penada', 'minecraft:wither_skeleton': 'olimpo:guerreiro_tartaro',
  'minecraft:magma_cube': 'olimpo:salamandra', 'minecraft:piglin': 'olimpo:satiro', 'minecraft:piglin_brute': 'olimpo:satiro_bruto',
  'minecraft:zombie_pigman': 'olimpo:satiro_morto', 'minecraft:hoglin': 'olimpo:javali', 'minecraft:zoglin': 'olimpo:javali_morto',
};
// evento de nascimento para manter filhote/adulto (e o tamanho da salamandra)
const IDADE = {
  'olimpo:satiro': ['spawn_adult', 'spawn_baby'], 'olimpo:satiro_morto': ['spawn_adult', 'spawn_baby'],
  'olimpo:javali': ['spawn_adult', 'spawn_baby'], 'olimpo:javali_morto': ['minecraft:as_adult', 'minecraft:as_baby'],
};
const TAMANHO_SALAMANDRA = { 4: 'olimpo:virar_grande', 2: 'olimpo:virar_media', 1: 'olimpo:virar_pequena' };
// no Nether os bandos são maiores (porcos zumbis andam em grupo)
const LIMITE = { 'olimpo:satiro_morto': 16, 'olimpo:satiro': 14, 'olimpo:javali': 12 };

/** Qual evento usar para o monstro novo nascer igual ao antigo (filhote, adulto, tamanho). */
function eventoDeNascimento(velho, novo) {
  if (novo === 'olimpo:salamandra') return TAMANHO_SALAMANDRA[Number(safe(() => velho.getComponent('minecraft:variant')?.value) ?? 0)];
  const ev = IDADE[novo];
  if (!ev) return undefined;
  return safe(() => velho.getComponent('minecraft:is_baby')) ? ev[1] : ev[0];
}
const REMOVER = new Set(['minecraft:silverfish', 'minecraft:endermite', 'minecraft:camel_husk', 'minecraft:zombie_nautilus']);

world.afterEvents.entitySpawn.subscribe((ev) => {
  const e = ev.entity;
  const id = safe(() => e.typeId);
  if (!id) return;
  if (id === 'minecraft:arrow') { safe(() => novaFlecha(e)); return; }
  if (FALAS[id] && ev.cause !== 'Loaded') { system.runTimeout(() => falar(e, 'chegada', { forcar: true }), 30); return; }
  const novo = TROCA[id];
  if (!novo && !REMOVER.has(id)) return;
  safe(() => {
    const dim = e.dimension;
    const loc = e.location;
    const nascer = novo ? eventoDeNascimento(e, novo) : undefined;
    e.remove();
    if (!novo) return;
    // evita acumular demais perto de geradores de monstros
    const perto = dim.getEntities({ type: novo, location: loc, maxDistance: 16 }).length;
    if (perto >= (LIMITE[novo] ?? 8)) return;
    if (nascer) dim.spawnEntity(novo, loc, { spawnEvent: nascer });
    else dim.spawnEntity(novo, loc);
  });
});

// ------------------------------------------------------------------ Altar do Olimpo (estrutura automática)
const PLANTAS = /(short_grass|tall_grass|fern|flower|rose|tulip|dandelion|poppy|orchid|allium|bluet|daisy|cornflower|lily|bush|snow_layer|sapling|mushroom|dead_bush|seagrass|vine|carpet|leaf_litter|petals|wildflowers)/;

/** @param {import('@minecraft/server').Dimension} dim */
function chao(dim, x, z) {
  let b = safe(() => dim.getTopmostBlock({ x, z }));
  let n = 0;
  while (b && n < 6 && (b.isAir || PLANTAS.test(b.typeId))) { b = safe(() => b.below()); n++; }
  return b;
}

/** @param {import('@minecraft/server').Dimension} dim */
function avaliar(dim, cx, cz) {
  const alturas = [];
  for (const [dx, dz] of [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3], [0, 3], [0, -3], [3, 0], [-3, 0]]) {
    const b = chao(dim, cx + dx, cz + dz);
    if (!b) return undefined;
    if (b.isLiquid || /leaves|log|wood|ice|lava|water/.test(b.typeId)) return undefined;
    alturas.push(b.y);
  }
  alturas.sort((a, b) => a - b);
  return { y: alturas[4], nota: alturas[alturas.length - 1] - alturas[0] };
}

/** plano B: se o monte não puder ser construído, faz a ruína pequena perto do jogador
 * @param {import('@minecraft/server').Player} p */
function criarRuina(p) {
  if (world.getDynamicProperty(KEY_ALTAR)) return;
  if (p.dimension.id !== 'minecraft:overworld') return;
  const dim = p.dimension;
  const base = p.location;
  let melhor;
  for (const r of [15, 13, 17, 11, 19, 21]) {
    for (let a = 0; a < 360; a += 30) {
      const cx = Math.floor(base.x + Math.cos((a * Math.PI) / 180) * r);
      const cz = Math.floor(base.z + Math.sin((a * Math.PI) / 180) * r);
      const av = avaliar(dim, cx, cz);
      if (av && (!melhor || av.nota < melhor.nota)) melhor = { x: cx, y: av.y, z: cz, nota: av.nota };
    }
    if (melhor && melhor.nota <= 1) break;
  }
  if (!melhor) return;
  const ok = safe(() => { construirRuina(dim, melhor.x, melhor.y, melhor.z); return true; });
  if (!ok) return;
  const pos = { x: melhor.x, y: melhor.y + 1, z: melhor.z };
  world.setDynamicProperty(KEY_ALTAR, JSON.stringify(pos));
  for (const q of world.getAllPlayers()) {
    title(q, '§6Um Altar do Olimpo surgiu!', `§fPerto de você: X ${pos.x}  Y ${pos.y}  Z ${pos.z}`, 80);
    q.sendMessage(`§6Um Altar do Olimpo apareceu numa ruína grega em §fX ${pos.x}, Y ${pos.y}, Z ${pos.z}§6. Leve uma oferenda e toque no altar para chamar um chefão.`);
  }
  sound(dim, 'ambient.weather.thunder', pos, 0.5, 1.4);
}

/** @param {import('@minecraft/server').Dimension} dim */
function construirRuina(dim, cx, y, cz) {
  const set = (dx, dy, dz, id) => safe(() => dim.setBlockType({ x: cx + dx, y: y + dy, z: cz + dz }, id));
  const setP = (dx, dy, dz, id, states) => safe(() => dim.setBlockPermutation({ x: cx + dx, y: y + dy, z: cz + dz }, BlockPermutation.resolve(id, states)));
  const sorte = (dx, dz) => Math.abs(Math.sin(dx * 12.9898 + dz * 78.233) * 43758.5453) % 1;
  // alicerce e piso
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      for (let dy = -1; dy >= -6; dy--) {
        const b = safe(() => dim.getBlock({ x: cx + dx, y: y + dy, z: cz + dz }));
        if (!b || !(b.isAir || b.isLiquid || PLANTAS.test(b.typeId))) break;
        set(dx, dy, dz, 'minecraft:stone_bricks');
      }
      const borda = Math.abs(dx) === 3 || Math.abs(dz) === 3;
      const r = sorte(dx, dz);
      let piso = borda ? 'minecraft:smooth_quartz' : 'minecraft:quartz_bricks';
      if (r < 0.12) piso = 'minecraft:cracked_stone_bricks';
      else if (r < 0.2) piso = 'minecraft:mossy_stone_bricks';
      set(dx, 0, dz, piso);
      for (let dy = 1; dy <= 7; dy++) set(dx, dy, dz, 'minecraft:air');
    }
  }
  // colunas (uma quebrada, como uma ruína)
  const colunas = [[-3, -3, 5], [3, -3, 5], [-3, 3, 3], [3, 3, 4]];
  for (const [dx, dz, h] of colunas) {
    for (let dy = 1; dy <= h; dy++) set(dx, dy, dz, 'minecraft:quartz_pillar');
    if (h === 5) set(dx, 6, dz, 'minecraft:chiseled_quartz_block');
  }
  // viga em cima das duas colunas inteiras (meio caída)
  for (let dx = -2; dx <= 1; dx++) set(dx, 6, -3, 'minecraft:smooth_quartz');
  // pedaço de coluna caído no chão
  setP(1, 1, 3, 'minecraft:quartz_pillar', { pillar_axis: 'x' });
  setP(0, 1, 3, 'minecraft:quartz_pillar', { pillar_axis: 'x' });
  // musgo e lanternas
  set(-2, 1, 1, 'minecraft:moss_carpet');
  set(2, 1, -1, 'minecraft:moss_carpet');
  set(-2, 1, -2, 'minecraft:lantern');
  set(2, 1, 2, 'minecraft:lantern');
  // o altar no centro, sobre um degrau de quartzo
  set(0, 0, 0, 'minecraft:chiseled_quartz_block');
  set(0, 1, 0, 'olimpo:altar');
}

// ------------------------------------------------------------------ Monte do Olimpo (montanha, escadaria e templo)
let construindoMonte = false;
const esperar = (t) => new Promise((r) => system.runTimeout(() => r(undefined), t));
/** roda um gerador aos pouquinhos, sem travar o jogo */
function trabalho(gerador) {
  return new Promise((res, rej) => {
    system.runJob((function* () { try { yield* gerador; res(undefined); } catch (e) { rej(e); } })());
  });
}
function lerJSON(k) {
  const s = safe(() => world.getDynamicProperty(k));
  return typeof s === 'string' ? safe(() => JSON.parse(s)) : undefined;
}
function ondeEsta(k) {
  const o = lerJSON(k);
  return o && Number.isFinite(o.x) && Number.isFinite(o.y) && Number.isFinite(o.z) ? o : undefined;
}

const PULAR = /(leaves|_log|_wood|stem|hyphae|vine|mushroom_block|bamboo|cactus|sugar_cane|torch|lantern|campfire|_pot|carpet|_sign|banner|fence|cobweb|azalea|dripleaf|kelp|seagrass|coral|nuvem)/;
/** chão natural de uma coluna: pula ar, plantas, folhas e troncos */
function medirChao(dim, x, z) {
  const topo = safe(() => dim.getTopmostBlock({ x, z }));
  if (!topo) return undefined;
  let b = topo;
  let n = 0;
  while (b && n < 40 && (b.isAir || PLANTAS.test(b.typeId) || PULAR.test(b.typeId))) { b = safe(() => b.below()); n++; }
  if (!b) return undefined;
  return { y: b.y, raw: topo.y, id: b.isLiquid ? 'minecraft:water' : b.typeId };
}

/** quantos blocos de lado cada pedaço pode ter (depende de quantos chunks o jogo deixa carregar) */
function ladoDoPedaco() {
  const t = safe(() => world.tickingAreaManager);
  const livre = t ? safe(() => t.maxChunkCount - t.chunkCount) ?? 0 : 0;
  const n = Math.floor(Math.sqrt(Math.max(1, livre))) - 1;
  return Math.max(1, Math.min(5, n)) * 16;
}

/** deixa uma área carregada (mesmo longe do jogador) */
async function carregarArea(dim, x1, z1, x2, z2, nome) {
  const t = safe(() => world.tickingAreaManager);
  if (t) {
    try {
      if (t.hasTickingArea(nome)) t.removeTickingArea(nome);
      const pronto = t.createTickingArea(nome, { dimension: dim, from: { x: x1, y: 0, z: z1 }, to: { x: x2, y: 0, z: z2 } });
      const ok = await Promise.race([pronto.then(() => true, () => false), esperar(600).then(() => false)]);
      if (ok) return true;
    } catch (e) { /* sem espaço: espera carregar normalmente */ }
  }
  for (let i = 0; i < 15; i++) {
    let tudo = true;
    for (let x = x1; x <= x2 + 15 && tudo; x += 16) for (let z = z1; z <= z2 + 15 && tudo; z += 16) {
      if (!safe(() => dim.isChunkLoaded({ x: Math.min(x, x2), y: 64, z: Math.min(z, z2) }))) tudo = false;
    }
    if (tudo) return true;
    await esperar(20);
  }
  return false;
}
function soltarArea(nome) {
  safe(() => { const t = world.tickingAreaManager; if (t.hasTickingArea(nome)) t.removeTickingArea(nome); });
}

/** escolhe onde o monte vai nascer: ~70 blocos do jogador, longe de água e em chão mais plano */
async function escolherLugar(dim, base) {
  let melhor;
  for (let rot = 0; rot < 4; rot++) {
    const [cx, cz] = centroDoMonte(base, rot);
    const av = await avaliarLugar(dim, cx, cz);
    if (av && vilaPronta(cx, cz, 75)) av.nota += 1000;   // o Monte não nasce em cima de uma vila grega
    if (av && (!melhor || av.nota < melhor.nota)) melhor = { cx, cz, rot, y0: av.y0, nota: av.nota };
  }
  if (melhor) melhor.y0 = Math.max(-40, Math.min(250, melhor.y0));
  return melhor;
}

/** centro do monte para que a frente (a escadaria) fique virada para o ponto base */
function centroDoMonte(base, rot) {
  const DIST = 70;
  const f = [[0, -1], [1, 0], [0, 1], [-1, 0]][rot];
  return [Math.floor(base.x - f[0] * DIST), Math.floor(base.z - f[1] * DIST)];
}

/** mede o chão em volta de um centro: altura do meio e uma nota (menor = melhor) */
async function avaliarLugar(dim, cx, cz) {
  const ok = await carregarArea(dim, cx - 16, cz - 16, cx + 16, cz + 16, 'olimpo_lugar');
  const alturas = [];
  let agua = 0;
  if (ok) {
    for (let dx = -16; dx <= 16; dx += 8) for (let dz = -16; dz <= 16; dz += 8) {
      const c = medirChao(dim, cx + dx, cz + dz);
      if (!c) continue;
      if (/water|lava|ice/.test(c.id)) agua++;
      alturas.push(c.y);
    }
  }
  soltarArea('olimpo_lugar');
  if (alturas.length < 5) return undefined;
  alturas.sort((a, b) => a - b);
  return { y0: alturas[Math.floor(alturas.length / 2)], nota: agua * 6 + (alturas[alturas.length - 1] - alturas[0]) };
}

// o chão medido fica salvo no mundo; assim, se o jogo fechar no meio, a construção continua igual
const ID_CHAO = ['minecraft:grass_block', 'minecraft:dirt', 'minecraft:sand', 'minecraft:snow', 'minecraft:water', 'minecraft:podzol', 'minecraft:red_sand', 'minecraft:gravel', 'minecraft:stone', 'minecraft:coarse_dirt', 'minecraft:mycelium', 'minecraft:mud'];
function salvarChao(cfg, cols, mapa) {
  let s = '';
  for (const [x, z] of cols) {
    const c = mapa.get(x + ',' + z);
    if (!c) { s += '~~~'; continue; }
    const dy = Math.max(0, Math.min(90, c.y - cfg.y0 + 45));
    const dr = Math.max(0, Math.min(90, c.raw - c.y));
    const i = ID_CHAO.indexOf(c.id);
    s += String.fromCharCode(35 + dy, 35 + dr, 48 + (i < 0 ? 40 : i));
  }
  const partes = Math.ceil(s.length / 12000);
  for (let i = 0; i < partes; i++) world.setDynamicProperty('olimpo:chao' + i, s.slice(i * 12000, (i + 1) * 12000));
  cfg.partesChao = partes;
  world.setDynamicProperty(KEY_MONTE, JSON.stringify(cfg));
}
function lerChao(cfg, cols) {
  if (!cfg.partesChao) return undefined;
  let s = '';
  for (let i = 0; i < cfg.partesChao; i++) {
    const p = world.getDynamicProperty('olimpo:chao' + i);
    if (typeof p !== 'string') return undefined;
    s += p;
  }
  if (s.length !== cols.length * 3) return undefined;
  const mapa = new Map();
  cols.forEach(([x, z], n) => {
    if (s[n * 3] === '~') return;
    const y = s.charCodeAt(n * 3) - 35 - 45 + cfg.y0;
    const raw = y + s.charCodeAt(n * 3 + 1) - 35;
    const i = s.charCodeAt(n * 3 + 2) - 48;
    mapa.set(x + ',' + z, { y, raw, id: ID_CHAO[i] ?? 'minecraft:stone' });
  });
  return mapa;
}
function apagarChao(cfg) {
  for (let i = 0; i < (cfg.partesChao || 0); i++) safe(() => world.setDynamicProperty('olimpo:chao' + i, undefined));
  delete cfg.partesChao;
}

function progresso(feito, total) {
  const pct = Math.min(100, Math.floor((feito / Math.max(1, total)) * 100));
  for (const q of world.getAllPlayers()) actionbar(q, `§6O Monte do Olimpo está surgindo... §f${pct}%`);
}

/** se alguém ficou preso dentro da pedra, sobe para cima */
function desentalar(dim, x1, z1, x2, z2) {
  for (const q of safe(() => dim.getPlayers()) ?? []) {
    const l = q.location;
    if (l.x < x1 - 1 || l.x > x2 + 2 || l.z < z1 - 1 || l.z > z2 + 2) continue;
    const pe = safe(() => dim.getBlock(l));
    const cabeca = safe(() => dim.getBlock({ x: l.x, y: l.y + 1, z: l.z }));
    const preso = (b) => b && !b.isAir && !b.isLiquid && !PLANTAS.test(b.typeId) && b.typeId !== 'olimpo:nuvem';
    if (!preso(pe) && !preso(cabeca)) continue;
    const topo = safe(() => dim.getTopmostBlock({ x: l.x, z: l.z }));
    if (topo) safe(() => q.teleport({ x: l.x, y: topo.y + 1, z: l.z }));
  }
}

const PERMS = new Map();
function permutacao(id, est) {
  const k = est ? id + JSON.stringify(est) : id;
  if (!PERMS.has(k)) PERMS.set(k, safe(() => BlockPermutation.resolve(id, est || undefined)));
  return PERMS.get(k);
}

/** mede o chão, faz a planta e constrói tudo, pedaço por pedaço */
async function construirMonte(dim, cfg) {
  const L = ladoDoPedaco();
  const cols = colunasNecessarias(cfg);
  const pedacoDe = (x, z) => Math.floor(x / L) + ',' + Math.floor(z / L);
  const caixaDo = (k) => { const [tx, tz] = k.split(',').map(Number); return [tx * L, tz * L, tx * L + L - 1, tz * L + L - 1]; };
  // 1. medir o chão
  let chao = lerChao(cfg, cols);
  const grupos = new Map();
  for (const c of cols) { const k = pedacoDe(c[0], c[1]); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); }
  const total = grupos.size * 2;
  let feito = 0;
  if (!chao) {
    const mapa = new Map();
    for (const [k, lista] of grupos) {
      const [x1, z1, x2, z2] = caixaDo(k);
      if (await carregarArea(dim, x1, z1, x2, z2, 'olimpo_monte')) {
        await trabalho((function* () {
          let n = 0;
          for (const [x, z] of lista) {
            const c = medirChao(dim, x, z);
            if (c) mapa.set(x + ',' + z, c);
            if (++n % 48 === 0) yield;
          }
        })());
      }
      soltarArea('olimpo_monte');
      progresso(++feito, total);
    }
    salvarChao(cfg, cols, mapa);
    chao = mapa;
  } else feito = grupos.size;
  // 2. a planta
  const plano = planejarMonte(cfg, (x, z) => chao.get(x + ',' + z));
  // 3. separa o trabalho por pedaço
  const obras = new Map();
  const obra = (x, z) => { const k = pedacoDe(x, z); if (!obras.has(k)) obras.set(k, { colunas: [], blocos: [] }); return obras.get(k); };
  for (const e of plano.enchimentos) obra(e[0], e[3]).colunas.push(e);
  for (const b of plano.blocos.values()) obra(b[0], b[2]).blocos.push(b);
  // 4. constrói (tenta de novo os pedaços que não carregaram)
  let pendentes = [...obras.keys()];
  for (let tentativa = 0; tentativa < 3 && pendentes.length; tentativa++) {
    const falhou = [];
    for (const k of pendentes) {
      const [x1, z1, x2, z2] = caixaDo(k);
      const o = obras.get(k);
      if (!(await carregarArea(dim, x1, z1, x2, z2, 'olimpo_monte'))) { falhou.push(k); soltarArea('olimpo_monte'); continue; }
      await trabalho((function* () {
        let n = 0;
        for (const [x, y1, y2, z, id] of o.colunas) {
          const a = Math.max(-63, y1), b = Math.min(318, y2);
          if (a <= b) safe(() => dim.fillBlocks(new BlockVolume({ x, y: a, z }, { x, y: b, z }), id));
          if (++n % 24 === 0) yield;
        }
        for (const [x, y, z, id, est, soAr] of o.blocos) {
          if (y < -63 || y > 318) continue;
          const loc = { x, y, z };
          if (soAr) {
            const atual = safe(() => dim.getBlock(loc));
            if (!atual || !atual.isAir) continue;
          }
          if (id === 'minecraft:air') safe(() => dim.setBlockType(loc, 'minecraft:air'));
          else {
            const pm = permutacao(id, est);
            if (pm) safe(() => dim.setBlockPermutation(loc, pm));
          }
          if (++n % 48 === 0) yield;
        }
      })());
      desentalar(dim, x1, z1, x2, z2);
      soltarArea('olimpo_monte');
      progresso(++feito, total);
    }
    pendentes = falhou;
    if (pendentes.length) await esperar(200);
  }
  return { plano, faltou: pendentes.length };
}

/** Semente do Olimpo: o jogador escolhe onde o monte nasce (serve também para mundos antigos)
 * @param {import('@minecraft/server').Player} p */
function usarSemente(p) {
  const cfg = lerJSON(KEY_MONTE);
  if (cfg && cfg.estado === 'pronto') {
    const e = cfg.entrada || {};
    p.sendMessage(`§6O Monte do Olimpo já existe neste mundo! A escadaria começa em §fX ${Math.floor(e.x)}, Z ${Math.floor(e.z)}§6.`);
    return;
  }
  if (construindoMonte || cfg) { actionbar(p, '§6O Monte do Olimpo já está surgindo...'); return; }
  if (p.dimension.id !== 'minecraft:overworld') { actionbar(p, '§cA Semente só funciona no mundo normal.'); return; }
  const v = p.getViewDirection();
  // olhando para +z, a frente do templo fica para -z (rot 0), e assim por diante
  const rot = Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? 3 : 1) : (v.z > 0 ? 0 : 2);
  const [mx, mz] = centroDoMonte(p.location, rot);
  if (vilaPronta(mx, mz, 65)) { actionbar(p, '§cTem uma vila grega nessa direção. Olhe para outro lado ou vá mais longe.'); return; }
  const s = S(p);
  if (!s.semente || system.currentTick - s.semente > 200) {
    s.semente = system.currentTick;
    title(p, '§6Use de novo para confirmar', '§fO monte nasce para onde você está olhando', 60);
    p.sendMessage('§6O Monte do Olimpo vai nascer na direção em que você está olhando: a escadaria começa uns 15 blocos à sua frente e a montanha ocupa uns 80 por 120 blocos. §cTudo o que estiver nesse lugar fica coberto.§6 Use a semente de novo em até 10 segundos para confirmar.');
    return;
  }
  s.semente = 0;
  gastarItemNaMao(p);
  construindoMonte = true;
  criarMonte(p, undefined, rot).catch(() => {}).finally(() => { construindoMonte = false; });
}

/** @param {import('@minecraft/server').Player} p */
function tentarCriarMonte(p) {
  if (construindoMonte) return;
  const cfg = lerJSON(KEY_MONTE);
  if (cfg && cfg.estado === 'pronto') return;
  if (!cfg && world.getDynamicProperty(KEY_ALTAR)) return; // mundo antigo: já tem a ruína
  if (!valid(p) || p.dimension.id !== 'minecraft:overworld') return;
  construindoMonte = true;
  criarMonte(p, cfg).catch(() => { safe(() => criarRuina(p)); }).finally(() => { construindoMonte = false; });
}

async function criarMonte(p, cfg, rotEscolhido) {
  const dim = world.getDimension('overworld');
  if (!cfg) {
    const base = { ...p.location };
    let lugar;
    if (rotEscolhido === undefined) lugar = await escolherLugar(dim, base);
    else {
      const [cx, cz] = centroDoMonte(base, rotEscolhido);
      const av = await avaliarLugar(dim, cx, cz);
      lugar = { cx, cz, rot: rotEscolhido, y0: Math.max(-40, Math.min(250, av ? av.y0 : Math.floor(base.y) - 1)) };
    }
    if (!lugar) { safe(() => criarRuina(p)); return; }
    cfg = { cx: lugar.cx, cz: lugar.cz, rot: lugar.rot, y0: lugar.y0, estado: 'construindo' };
    world.setDynamicProperty(KEY_MONTE, JSON.stringify(cfg));
    for (const q of world.getAllPlayers()) {
      title(q, '§6O chão está tremendo...', '§fO Monte do Olimpo está surgindo!', 70);
      safe(() => q.playSound('ambient.weather.thunder', { volume: 0.6, pitch: 0.6 }));
    }
  }
  const { plano } = await construirMonte(dim, cfg);
  progresso(1, 1);
  world.setDynamicProperty(KEY_ALTAR, JSON.stringify(plano.altar));
  world.setDynamicProperty(KEY_ARENA, JSON.stringify(plano.arena));
  apagarChao(cfg);
  cfg.estado = 'pronto';
  cfg.entrada = plano.entrada;
  world.setDynamicProperty(KEY_MONTE, JSON.stringify(cfg));
  const e = plano.entrada;
  const a = plano.altar;
  for (const q of world.getAllPlayers()) {
    title(q, '§6O Monte do Olimpo surgiu!', `§fEscadaria: X ${Math.floor(e.x)}  Z ${Math.floor(e.z)}`, 90);
    q.sendMessage(`§6O Monte do Olimpo surgiu! A escadaria começa em §fX ${Math.floor(e.x)}, Y ${Math.floor(e.y)}, Z ${Math.floor(e.z)}§6. Lá no alto fica o templo, e o §fAltar do Olimpo§6 está no pátio da frente (§fX ${a.x}, Y ${a.y}, Z ${a.z}§6). Leve uma oferenda e toque no altar para chamar um chefão.`);
    safe(() => q.playSound('ambient.weather.thunder', { volume: 0.8, pitch: 1.2 }));
  }
}

// ------------------------------------------------------------------ invocação dos chefões
const OFERENDAS = {
  'olimpo:oferenda_touro': { boss: 'olimpo:minotauro', msg: 'O Minotauro foi chamado!' },
  'olimpo:oferenda_pedra': { boss: 'olimpo:medusa', msg: 'A Medusa foi chamada!' },
  'olimpo:oferenda_pantano': { boss: 'olimpo:hidra', msg: 'A Hidra de Lerna foi chamada!' },
  'olimpo:oferenda_forja': { boss: 'olimpo:ciclope', msg: 'O Ciclope foi chamado!' },
  'olimpo:oferenda_tita': { boss: 'olimpo:cronos', msg: 'O Titã Cronos despertou!', soNoMonte: true },
};
const NOMES_CHEFE = { 'olimpo:minotauro': 'O Minotauro', 'olimpo:medusa': 'A Medusa', 'olimpo:hidra': 'A Hidra', 'olimpo:ciclope': 'O Ciclope',
  'olimpo:cerbero': 'O Cérbero', 'olimpo:hades': 'Hades', 'olimpo:cronos': 'O Titã Cronos', 'olimpo:ceto': 'A Ceto', 'olimpo:poseidon': 'Poseidon',
  'olimpo:aguia': 'A Águia de Zeus', 'olimpo:zeus': 'Zeus' };

/** @param {import('@minecraft/server').Player} p */
function gastarItemNaMao(p) {
  if (isCreative(p)) return;
  const c = inventory(p);
  if (!c) return;
  const slot = p.selectedSlotIndex;
  const it = c.getItem(slot);
  if (!it) return;
  if (it.amount > 1) { it.amount -= 1; c.setItem(slot, it); } else c.setItem(slot, undefined);
}

/** Armaduras (e armas) dos deuses só no altar principal (o que aparece quando entra no mundo). */
function altarPrincipal(block, p) {
  const a = ondeEsta(KEY_ALTAR);
  if (!a || Math.hypot(a.x - block.x, a.y - block.y, a.z - block.z) < 2) return true; // mundo sem altar principal: qualquer altar
  actionbar(p, '§6As armaduras dos deuses só nascem no altar principal do Olimpo.');
  p.sendMessage(`§6Leve a sua relíquia ao altar principal do Olimpo: §fX ${a.x}, Y ${a.y}, Z ${a.z}§6.`);
  return false;
}

/** O botão "Ajuda do altar" (as mensagens de antes das missões). @param {import('@minecraft/server').Player} p */
function ajudaAltar(p) {
  actionbar(p, '§6Segure uma oferenda e toque no altar.');
  p.sendMessage('§6Oferendas: §fTouro §7(Minotauro)§f, Pedra §7(Medusa)§f, Pântano §7(Hidra)§f, Forja §7(Ciclope)§f, Titã §7(Cronos)§f. Faça na mesa de trabalho.');
  p.sendMessage('§6Armadura do seu deus: §fvista as 4 peças de Adamante e toque no altar segurando a sua relíquia.');
  p.sendMessage('§6Arma do seu deus: §fcom a armadura completa do seu deus, toque no altar segurando a sua relíquia e com 5 Adamantes na mochila.');
}

/** @param {import('@minecraft/server').Block} block @param {import('@minecraft/server').Player} p */
function tocarAltar(block, p) {
  const dim = block.dimension;
  const item = mainhand(p);
  if (item && item.typeId.startsWith('olimpo:reliquia_')) { if (altarPrincipal(block, p)) transformarArmadura(p, item); return; } // Adamante -> armadura do deus (só no altar principal)
  const of = item ? OFERENDAS[item.typeId] : undefined;
  if (!of) { abrirMissoes(p, block.center(), ajudaAltar); return; } // sem oferenda: Missões dos deuses (e a ajuda do altar)
  // o Titã Cronos só desperta no Altar do Monte do Olimpo (é gigante e precisa do pátio)
  const altarMonte = ondeEsta(KEY_ALTAR);
  const ehMonte = !!altarMonte && Math.hypot(altarMonte.x - block.x, altarMonte.y - block.y, altarMonte.z - block.z) < 2;
  if (of.soNoMonte && !ehMonte) {
    actionbar(p, '§6O Titã Cronos só desperta no Altar do Monte do Olimpo.');
    if (altarMonte) p.sendMessage(`§6Leve a Oferenda do Titã ao Altar do Monte do Olimpo: §fX ${altarMonte.x}, Y ${altarMonte.y}, Z ${altarMonte.z}§6.`);
    else p.sendMessage('§6Leve a Oferenda do Titã ao Altar do Monte do Olimpo. Ainda não tem Monte? Plante a §fSemente do Olimpo§6.');
    return;
  }
  const c = block.center();
  const lutando = safe(() => dim.getEntities({ families: ['olimpo_chefe'], location: c, maxDistance: 80 })) ?? [];
  if (lutando.length) { actionbar(p, '§cJá tem um chefão lutando aqui perto!'); return; }
  gastarItemNaMao(p);
  let d = flat(sub(c, p.location));
  if (!Number.isFinite(d.x) || (d.x === 0 && d.z === 0)) d = { x: 1, y: 0, z: 0 };
  const sx = c.x + d.x * 6;
  const sz = c.z + d.z * 6;
  const g = chao(dim, Math.floor(sx), Math.floor(sz));
  let spot = { x: sx, y: g ? g.y + 1 : c.y, z: sz };
  // no Monte do Olimpo o chefão aparece no meio do pátio
  const arena = ondeEsta(KEY_ARENA);
  const altarDoMonte = ondeEsta(KEY_ALTAR);
  if (arena && altarDoMonte && Math.hypot(altarDoMonte.x - block.x, altarDoMonte.y - block.y, altarDoMonte.z - block.z) < 2) spot = arena;
  invocarChefe(dim, c, spot, of);
}

/** Raio, partículas e o chefão aparecendo. Usado pelo Altar do Olimpo e pelo Altar do Submundo.
 * @param {import('@minecraft/server').Dimension} dim */
function invocarChefe(dim, c, spot, of) {
  for (const q of safe(() => dim.getPlayers({ location: c, maxDistance: 64 })) ?? []) title(q, `§c${of.msg}`, '§fPrepare-se para a luta!', 60);
  safe(() => dim.spawnEntity('minecraft:lightning_bolt', spot));
  sound(dim, 'ambient.weather.thunder', c, 1, 0.8);
  let n = 0;
  const id = system.runInterval(() => {
    n++;
    for (let i = 0; i < 4; i++) particle(dim, 'minecraft:villager_angry', add(spot, { x: Math.random() * 2 - 1, y: Math.random() * 2, z: Math.random() * 2 - 1 }));
    if (n === 2 || n === 11) apagarFogoEmVolta(dim, spot); // o raio deixa fogo no chão
    if (n >= 12) {
      system.clearRun(id);
      const b = safe(() => dim.spawnEntity(of.boss, spot));
      if (b) {
        particle(dim, 'minecraft:huge_explosion_emitter', spot);
        if (!somMob(b, 'grito', 1.6)) sound(dim, 'mob.ravager.roar', spot, 1.5, 0.7);
        protegerDoFogo(b, 100);
      }
    }
  }, 5);
}
ganchos.invocar = invocarChefe;
ganchos.explicar = explicar; // relíquia de Hades no Altar do Submundo: explicação da graça
ganchosHades.explicar = explicar;
ganchosPoseidon.explicar = explicar;
ganchosPoseidon.falar = (b, ev, opcoes) => falar(b, ev, opcoes);
ganchosPoseidon.novaReliquia = (p) => ganchosHades.novaReliquia?.(p); // depois da Concha: mesma troca de relíquia
ganchosZeus.explicar = explicar;
ganchosZeus.falar = (b, ev, opcoes) => falar(b, ev, opcoes);
ganchosZeus.novaReliquia = (p) => ganchosHades.novaReliquia?.(p); // depois da Ambrosia: mesma troca de relíquia
ganchosHades.novaReliquia = (p) => { // depois da Romã (ou da Concha): a relíquia velha some e chega a nova
  const c = inventory(p);
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId.startsWith('olimpo:reliquia_') && it.typeId !== RELIC(graca(p))) c.setItem(i, undefined); }
  const off = equip(p, EquipmentSlot.Offhand);
  if (off && off.typeId.startsWith('olimpo:reliquia_') && off.typeId !== RELIC(graca(p))) safe(() => /** @type {any} */ (p.getComponent('minecraft:equippable')).setEquipment(EquipmentSlot.Offhand, undefined));
  garantirReliquia(p);
};

// o raio da invocação não pode queimar o chefão (na Hidra o fogo ainda atrapalharia as cabeças)
/** @type {Map<string, number>} */
const SEM_FOGO = new Map();
/** @param {import('@minecraft/server').Entity} b */
function protegerDoFogo(b, ticks) {
  const ate = system.currentTick + ticks;
  SEM_FOGO.set(b.id, ate);
  const id = system.runInterval(() => {
    if (!valid(b) || system.currentTick >= ate) { system.clearRun(id); SEM_FOGO.delete(b.id); return; }
    safe(() => b.extinguishFire(false));
    apagarFogoEmVolta(b.dimension, b.location);
  }, 5);
}
/** @param {import('@minecraft/server').Dimension} dim */
function apagarFogoEmVolta(dim, loc) {
  const x0 = Math.floor(loc.x), y0 = Math.floor(loc.y), z0 = Math.floor(loc.z);
  for (let x = x0 - 3; x <= x0 + 3; x++) for (let z = z0 - 3; z <= z0 + 3; z++) for (let y = y0 - 1; y <= y0 + 2; y++) {
    const bl = safe(() => dim.getBlock({ x, y, z }));
    const t = bl && safe(() => bl.typeId);
    if (t === 'minecraft:fire' || t === 'minecraft:soul_fire') safe(() => bl.setType('minecraft:air'));
  }
}

// ------------------------------------------------------------------ falas dos chefões (texto na tela)
const FALAS = {
  'olimpo:minotauro': { nome: 'Minotauro', cor: '§6',
    chegada: ['Quem ousa entrar no meu labirinto?'],
    investida: ['Saia da minha frente!', 'Vou te atropelar!'],
    tonto: ['Aaai... minha cabeça!'],
    furia: ['Agora você me deixou furioso!'],
    vitoria: ['Mais um perdido no labirinto!'],
    derrota: ['O labirinto... caiu...'] },
  'olimpo:medusa': { nome: 'Medusa', cor: '§a',
    chegada: ['Olhe nos meus olhos, mortal...'],
    petrificar: ['Agora você é só mais uma estátua.', 'Fique parado... para sempre.'],
    furia: ['Minhas serpentes estão com fome!'],
    vitoria: ['Que linda estátua você vai ser.'],
    derrota: ['Não... meus olhos... escureceram...'] },
  'olimpo:hidra': { nome: 'Hidra de Lerna', cor: '§2',
    chegada: ['Somos muitas... e você é só um!'],
    cabeca: ['Corte uma, e nasce outra!', 'Mais uma cabeça para te morder!'],
    fogo: ['Aaaah! Fogo não!'],
    furia: ['Nós nunca paramos de crescer!'],
    vitoria: ['Mais uma presa para o pântano.'],
    derrota: ['Todas... as cabeças... caíram...'] },
  'olimpo:ciclope': { nome: 'Ciclope', cor: '§e',
    chegada: ['Ciclope sente cheiro de herói!'],
    pisao: ['Ciclope... ESMAGA!', 'Chão vai tremer!'],
    furia: ['Você deixou Ciclope bravo!'],
    vitoria: ['Rá! Pequeno demais!'],
    derrota: ['Ciclope... não enxerga... mais nada...'] },
  'olimpo:cerbero': { nome: 'Cérbero', cor: '§4',
    chegada: ['GRRR! Ninguém passa pelo portão do Submundo!'],
    fogo: ['Três bocas... TRÊS CHAMAS!', 'Vou te assar!'],
    uivo: ['AUUUUUUUU!'],
    furia: ['Agora as três cabeças estão bravas!'],
    vitoria: ['Mais um que não passou pelo portão!'],
    derrota: ['Cain... cain... caaaain...'] },
  'olimpo:hades': { nome: 'Hades', cor: '§5',
    chegada: ['Quem ousa invadir o meu reino?'],
    almas: ['Levantem-se, guerreiros do Tártaro!', 'Meus soldados nunca descansam!'],
    pulso: ['Sinta o frio do Submundo!'],
    teleporte: ['Você não pode fugir de mim.', 'Aqui embaixo, eu estou em todo lugar.'],
    furia: ['Eu sou o senhor dos mortos!'],
    vitoria: ['Mais uma alma para o meu reino.'],
    derrota: ['Impossível... o Submundo... se curva a você...'] },
  'olimpo:ceto': { nome: 'Ceto', cor: '§3',
    chegada: ['SSSSHHH... ninguém toca no templo de Poseidon!'],
    enrolar: ['Vou te apertar até virar espuma!', 'Daqui você não sai!'],
    tinta: ['Agora você não vê nada!'],
    investida: ['SAIA DO MEU MAR!'],
    furia: ['GRRRAAAH! O mar vai ferver!'],
    vitoria: ['Mais um para o fundo do mar.'],
    derrota: ['O mar... ficou... quieto...'] },
  'olimpo:poseidon': { nome: 'Poseidon', cor: '§b',
    chegada: ['Quem ousa entrar no meu templo?', 'O mar inteiro obedece a mim!'],
    redemoinho: ['O mar vai te engolir!', 'Gire, gire... até o fundo!'],
    tridente: ['Meu tridente nunca erra!', 'Ele sempre volta para mim!'],
    onda: ['Sinta a força das marés!'],
    terremoto: ['Eu sou aquele que faz a terra tremer!', 'O fundo do mar vai desabar!'],
    tritoes: ['Tritões! Defendam o seu rei!'],
    escudo: ['As águas me protegem!'],
    furia: ['Agora você conhece a fúria do oceano!'],
    vitoria: ['Mais um afogado no meu reino.'],
    derrota: ['O mar... se acalma... você venceu...'] },
  'olimpo:aguia': { nome: 'Águia de Zeus', cor: '§6',
    chegada: ['KRIIIÊÊÊ! Ninguém sobe ao templo do meu senhor!'],
    rasante: ['Lá vou eu! Daqui de cima eu vejo tudo!', 'Você não tem onde se esconder!'],
    agarrar: ['Peguei! Vamos dar um passeio lá no alto!', 'Quer voar? Então voa!'],
    ventania: ['Sinta o vento das minhas asas!'],
    penas: ['Minhas penas cortam como raios!'],
    furia: ['KRIIIÊÊÊ! Agora você me irritou!'],
    furiosa: ['Pelo trovão de Zeus, você não passa!'],
    vitoria: ['Mais um que caiu lá de cima.'],
    derrota: ['Meu senhor... perdoe... eu caí...'] },
  'olimpo:zeus': { nome: 'Zeus', cor: '§e',
    chegada: ['Eu sou Zeus, o rei dos deuses!', 'Quem ousa me chamar ao meu próprio templo?'],
    raio: ['Meu raio nunca erra!', 'Ele sempre volta para mim!'],
    chuva: ['Que o céu desabe sobre você!', 'Chuva de raios!'],
    corrente: ['Sinta o choque do Olimpo!'],
    salto: ['Lá de cima eu vou te esmagar!', 'Ninguém foge do céu!'],
    trovao: ['Ouça o trovão!', 'Afaste-se do rei!'],
    furia: ['Você é forte... mas eu sou o céu!'],
    furioso: ['AGORA VOCÊ CONHECE A FÚRIA DE ZEUS!'],
    vitoria: ['Mais um que desafiou o céu.'],
    derrota: ['O céu... se cala... Você é digno do Olimpo.'] },
  'olimpo:cronos': { nome: 'Cronos', cor: '§6',
    chegada: ['Quem me acordou do meu sono de mil anos?', 'Eu sou Cronos, o senhor do tempo!'],
    parar: ['O tempo obedece a mim!', 'Pare... para sempre!'],
    volta: ['O tempo volta para mim!', 'Nenhuma ferida dura para quem manda no tempo!'],
    giro: ['Sinta o corte da minha foice!'],
    areia: ['A areia do tempo vai te enterrar!', 'Seu tempo está acabando!'],
    furia: ['Eu governei o mundo antes dos deuses!'],
    vitoria: ['Até os heróis viram pó com o tempo.'],
    derrota: ['Meu tempo... chegou ao fim...'] },
};
/** @type {Map<string, number>} */
const FALOU = new Map();

/** Mostra a fala do chefão na tela de quem está perto. @param {import('@minecraft/server').Dimension} dim */
function falarEm(dim, loc, tipo, ev, opcoes = {}) {
  const f = FALAS[tipo];
  const lista = f && f[ev];
  if (!lista) return undefined;
  const frase = lista[Math.floor(Math.random() * lista.length)];
  const texto = `${f.cor}§l${f.nome}§r§f: "${frase}"`;
  for (const q of safe(() => dim.getPlayers({ location: loc, maxDistance: 48 })) ?? []) {
    if (opcoes.exceto && q.id === opcoes.exceto.id) continue;
    if (opcoes.titulo) title(q, opcoes.titulo, texto, 70);
    else title(q, ' ', texto, 50);
  }
  return texto;
}

/** @param {import('@minecraft/server').Entity} b */
function falar(b, ev, opcoes = {}) {
  if (!valid(b)) return;
  const chave = b.id + ':' + ev;
  const espera = opcoes.espera ?? 160;
  if ((FALOU.get(chave) ?? -99999) + espera > tick) return;
  if ((FALOU.get(b.id) ?? -99999) + 50 > tick && !opcoes.forcar) return;
  FALOU.set(chave, tick);
  FALOU.set(b.id, tick);
  falarEm(b.dimension, b.location, b.typeId, ev, opcoes);
}

// ------------------------------------------------------------------ chefões
/** @type {Map<string, any>} */
const BOSS = new Map();
/** @param {import('@minecraft/server').Entity} b */
function BS(b) {
  let s = BOSS.get(b.id);
  if (!s) { s = { prox: tick + 100, tontoAte: 0, investida: null, cresce: 0, queima: 0, avisoFogo: 0, cuspe: tick + 80, pisao: tick + 120, pisarEm: 0 }; BOSS.set(b.id, s); }
  return s;
}
/** @param {import('@minecraft/server').Entity} b */
function maisPerto(b, r) {
  let melhor, md = Infinity;
  for (const p of nearbyPlayers(b.dimension, b.location, r)) {
    const d = len(sub(p.location, b.location));
    if (d < md) { md = d; melhor = p; }
  }
  return melhor ? { p: melhor, d: md } : undefined;
}
/** @param {import('@minecraft/server').Dimension} dim */
function aVista(dim, de, para) {
  const v = sub(para, de);
  const d = len(v);
  if (d < 0.5) return true;
  const hit = safe(() => dim.getBlockFromRay(de, norm(v), { maxDistance: d - 0.3, includePassableBlocks: false, includeLiquidBlocks: false }));
  return !hit;
}

function chefoes() {
  for (const id of ['overworld', 'nether', 'the_end']) {
    const dim = safe(() => world.getDimension(id));
    if (!dim) continue;
    const lista = safe(() => dim.getEntities({ families: ['olimpo_chefe'] })) ?? [];
    for (const b of lista) {
      if (!valid(b)) continue;
      const tid = b.typeId;
      safe(() => verificarFuria(b));
      if (chefeEmAtaque(b)) continue; // no meio do combo/investida do combate novo
      if (tid === 'olimpo:minotauro') safe(() => minotauro(b));
      else if (tid === 'olimpo:medusa') safe(() => medusa(b));
      else if (tid === 'olimpo:hidra') safe(() => hidra(b));
      else if (tid === 'olimpo:ciclope') safe(() => ciclope(b));
      else if (tid === 'olimpo:cerbero') safe(() => cerbero(b));
      else if (tid === 'olimpo:hades') safe(() => hades(b));
      else if (tid === 'olimpo:cronos') safe(() => cronos(b));
    }
  }
}

// o combate novo não começa combo/investida enquanto o chefão faz um poder dele
definirChefeOcupado((b) => {
  const s = BOSS.get(b.id);
  if (poseidonOcupado(b)) return true; // Poseidon e a Ceto (poseidon.js)
  if (zeusOcupado(b)) return true; // Zeus e a Águia (zeus.js)
  if (movOcupado(b)) return true; // chefões dos covis no meio de um movimento (fúria, arremesso, golpe...)
  return !!s && (!!s.investida || !!s.sopro || !!s.pisarEm || !!s.pulsoEm || !!s.giroEm || !!s.pararEm || s.tontoAte > tick || s.sumindoAte > tick);
});

/** @param {import('@minecraft/server').Entity} b */
function verificarFuria(b) {
  if (b.getDynamicProperty('olimpo:furia')) return;
  const h = hp(b);
  if (!h || h.currentValue > h.effectiveMax * 0.5) return;
  b.setDynamicProperty('olimpo:furia', true);
  falar(b, 'furia', { forcar: true });
  quandoLivre(b, 'furia'); // chefões dos covis: o rugido da fúria (espera acabar o golpe que estiver dando)
}

// Minotauro: investida; se bater na parede fica tonto
/** @param {import('@minecraft/server').Entity} b */
function minotauro(b) {
  const s = BS(b);
  const dim = b.dimension;
  if (s.tontoAte > tick) {
    if (tick % 8 === 0) particle(dim, 'minecraft:villager_angry', add(b.location, { x: 0, y: 3.2, z: 0 }));
    return;
  }
  if (s.investida) { passoInvestida(b, s); return; }
  if (tick < s.prox || movOcupado(b)) return;
  s.prox = tick + 120 + Math.floor(Math.random() * 60);
  const alvo = maisPerto(b, 24);
  if (!alvo || alvo.d < 4) return;
  s.investida = { alvo: alvo.p, preparo: 16, resta: 14, dir: null, acertou: false };
  acao(b, 'investida', 30); // abaixa a cabeça, raspa o casco no chão e mira os chifres
  falar(b, 'investida', { espera: 300 });
  somMob(b, 'grito', 1.5);
  eff(b, 'slowness', 16, 10);
  for (const q of nearbyPlayers(dim, b.location, 32)) actionbar(q, '§cO Minotauro vai investir! Fique perto de uma parede...');
}

/** @param {import('@minecraft/server').Entity} b */
function passoInvestida(b, s) {
  const inv = s.investida;
  const dim = b.dimension;
  if (inv.preparo > 0) {
    inv.preparo -= 4;
    if (valid(inv.alvo)) safe(() => b.lookAt(inv.alvo.location));
    particle(dim, 'minecraft:villager_angry', add(b.location, { x: 0, y: 2.8, z: 0 }));
    if (inv.preparo <= 0) {
      inv.dir = valid(inv.alvo) ? flat(sub(inv.alvo.location, b.location)) : flat(b.getViewDirection());
      acao(b, 'carga', inv.resta * 2 + 12); // dispara: corrida de chifres baixos
    }
    return;
  }
  const dir = inv.dir;
  for (let k = 0; k < 2; k++) {
    const loc = b.location;
    const peito = { x: loc.x, y: loc.y + 1.4, z: loc.z };
    if (safe(() => dim.getBlockFromRay(peito, dir, { maxDistance: 1.9, includePassableBlocks: false, includeLiquidBlocks: false }))) {
      atordoar(b, s);
      return;
    }
    let ny = loc.y;
    const pe = safe(() => dim.getBlockFromRay({ x: loc.x, y: loc.y + 0.4, z: loc.z }, dir, { maxDistance: 1.6, includePassableBlocks: false, includeLiquidBlocks: false }));
    if (pe) ny += 1;
    const prox = { x: loc.x + dir.x * 1.3, y: ny, z: loc.z + dir.z * 1.3 };
    const baixo = safe(() => dim.getBlock({ x: prox.x, y: prox.y - 1, z: prox.z }));
    if (baixo && baixo.isAir) prox.y -= 1;
    safe(() => b.teleport(prox, { facingLocation: add(prox, mul(dir, 5)), keepVelocity: false }));
    particle(dim, 'minecraft:villager_angry', loc);
    if (!inv.acertou) {
      for (const p of nearbyPlayers(dim, prox, 2.3)) {
        golpe(b);
        hurt(p, 10, b);
        knock(p, dir, 2.4, 0.6);
        inv.acertou = true;
      }
    }
    inv.resta -= 1;
    if (inv.resta <= 0) { s.investida = null; acao(b, 'recupera'); return; }
  }
}

/** @param {import('@minecraft/server').Entity} b */
function atordoar(b, s) {
  s.investida = null;
  s.tontoAte = tick + 70;
  s.prox = tick + 160;
  acao(b, 'tonto'); // leva o tranco da parede, cambaleia com a cabeça rodando e o machado arrastando
  const dim = b.dimension;
  somMob(b, 'tonto', 1.5);
  sound(dim, 'random.anvil_land', b.location, 0.8, 0.6);
  eff(b, 'slowness', 70, 10);
  eff(b, 'weakness', 70, 5);
  hurt(b, 8, undefined, EntityDamageCause.flyIntoWall);
  falar(b, 'tonto', { espera: 200, forcar: true });
  for (const q of nearbyPlayers(dim, b.location, 32)) actionbar(q, '§eO Minotauro bateu na parede e ficou tonto! Ataque agora!');
}

// Medusa: olhar para ela deixa lento e depois vira pedra
/** @param {import('@minecraft/server').Entity} b */
function medusa(b) {
  const dim = b.dimension;
  const cabeca = b.getHeadLocation();
  let encarada = false;
  for (const p of nearbyPlayers(dim, b.location, 24)) {
    const s = S(p);
    if (s.pedraAte > tick || s.gazeLivre > tick) continue;
    if (temEgide(p)) { s.gaze = 0; continue; }
    const olho = p.getHeadLocation();
    const v = sub(cabeca, olho);
    const olhando = dot(p.getViewDirection(), norm(v)) > 0.9 && aVista(dim, olho, cabeca);
    if (olhando) {
      encarada = true;
      s.gaze += 4;
      eff(p, 'slowness', 20, Math.min(3, Math.floor(s.gaze / 15)));
      actionbar(p, `§cNão olhe para a Medusa! ${bar(s.gaze / 60)}`);
      if (s.gaze >= 60) petrificar(p, b);
    } else if (s.gaze > 0) {
      s.gaze = Math.max(0, s.gaze - 2);
    }
  }
  // alguém olhando para ela: abre os braços e as cobras se erguem (para quando ninguém mais olha)
  if (encarada) manter(b, 'olhar', 12);
  else if (ultima(b) === 'olhar') acao(b, 'olhar_fim');
}

/** @param {import('@minecraft/server').Player} p @param {import('@minecraft/server').Entity} b */
function petrificar(p, b) {
  const s = S(p);
  s.gaze = 0;
  s.pedraAte = tick + 60;
  s.gazeLivre = tick + 160;
  s.congelado = true;
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, false));
  eff(p, 'slowness', 60, 9);
  eff(p, 'mining_fatigue', 60, 4);
  eff(p, 'weakness', 60, 9);
  acao(b, 'petrificar'); // as cobras dão o bote
  golpe(b);
  hurt(p, 4, b, EntityDamageCause.magic);
  title(p, '§7§lPETRIFICADO!', '§fNão olhe nos olhos da Medusa', 40);
  falar(b, 'petrificar', { espera: 200, exceto: p, forcar: true });
  somMob(b, 'petrificar', 1.3, 1, p.location);
}

// Hidra: cria cabeça quando ferida; o fogo impede e queima cabeças
/** @param {import('@minecraft/server').Entity} h */
function hidraFerida(h, src) {
  if (!valid(h)) return;
  const s = BS(h);
  const cabecas = Number(safe(() => h.getProperty('olimpo:cabecas')) ?? 3);
  const pegandoFogo = !!safe(() => h.getComponent('minecraft:onfire')) || FOGO.has(src.cause);
  const dim = h.dimension;
  if (pegandoFogo) {
    if (cabecas > 3 && tick >= s.queima) {
      s.queima = tick + 60;
      safe(() => h.setProperty('olimpo:cabecas', cabecas - 1));
      reacao(h, 'medo'); // recua as cabeças do fogo
      falar(h, 'fogo', { espera: 200 });
      for (const q of nearbyPlayers(dim, h.location, 32)) actionbar(q, '§6O fogo queimou uma cabeça da Hidra!');
      somMob(h, 'fogo', 1.3);
    } else if (cabecas < 5 && tick >= s.avisoFogo) {
      // avisa que o fogo está segurando as cabeças (senão parece que a Hidra não funciona)
      s.avisoFogo = tick + 80;
      for (const q of nearbyPlayers(dim, h.location, 32)) actionbar(q, '§6O fogo impede a Hidra de criar cabeças!');
    }
    return;
  }
  if (cabecas < 5 && tick >= s.cresce && Math.random() < 0.7) {
    s.cresce = tick + 60;
    safe(() => h.setProperty('olimpo:cabecas', cabecas + 1));
    reacao(h, cabecas + 1 === 4 ? 'nasce4' : 'nasce5'); // a cabeça nova brota do pescoço
    falar(h, 'cabeca', { espera: 240 });
    heal(h, 12);
    for (const q of nearbyPlayers(dim, h.location, 32)) actionbar(q, '§2A Hidra criou outra cabeça! Use FOGO para impedir.');
    somMob(h, 'cabeca', 1.4);
  }
}

/** @param {import('@minecraft/server').Entity} h */
function hidra(h) {
  const s = BS(h);
  if (tick < s.cuspe || movOcupado(h)) return;
  const cabecas = Number(safe(() => h.getProperty('olimpo:cabecas')) ?? 3);
  s.cuspe = tick + 120 - 15 * (cabecas - 3);
  const alvo = maisPerto(h, 14);
  if (!alvo) return;
  // empina a cabeça para trás e cospe: o veneno sai no quadro em que a boca vem para frente
  acao(h, 'cuspe');
  system.runTimeout(() => safe(() => cuspir(h, alvo.p)), QUADROS.cuspe);
}

/** @param {import('@minecraft/server').Entity} h @param {import('@minecraft/server').Player} p */
function cuspir(h, p) {
  if (!valid(h) || !valid(p)) return;
  const alvo = { p };
  const dim = h.dimension;
  const de = add(h.location, { x: 0, y: 2.6, z: 0 });
  const para = alvo.p.getHeadLocation();
  const v = sub(para, de);
  const d = len(v);
  const n = norm(v);
  for (let i = 1; i < d; i += 0.7) particle(dim, 'minecraft:villager_happy', add(de, mul(n, i)));
  somMob(h, 'cuspe', 1.2, 1, de);
  golpe(h);
  if (aVista(dim, de, para)) {
    eff(alvo.p, 'poison', 80, 1, true);
    hurt(alvo.p, 2, h, EntityDamageCause.magic);
  }
}

// Ciclope: além das pedras, dá um pisão que joga todo mundo longe
/** @param {import('@minecraft/server').Entity} b */
function ciclope(b) {
  const s = BS(b);
  const dim = b.dimension;
  if (s.pisarEm && tick >= s.pisarEm) {
    s.pisarEm = 0;
    golpe(b);
    particle(dim, 'minecraft:huge_explosion_emitter', b.location);
    sound(dim, 'random.explode', b.location, 1, 0.6);
    safe(() => b.runCommand('camerashake add @a[r=14] 0.6 0.8 positional'));
    for (const p of nearbyPlayers(dim, b.location, 7)) {
      if (!p.isOnGround) continue;
      hurt(p, 8, b);
      knock(p, flat(sub(p.location, b.location)), 1.6, 0.75);
    }
    return;
  }
  if (tick < s.pisao || movOcupado(b)) return;
  const alvo = maisPerto(b, 6);
  if (!alvo) return;
  s.pisao = tick + 160;
  s.pisarEm = tick + QUADROS.pisao; // o pé bate no chão nesse quadro do movimento
  acao(b, 'pisao'); // ergue a perna bem alto, segura tremendo e desce
  falar(b, 'pisao', { espera: 300, forcar: true });
  eff(b, 'slowness', QUADROS.pisao, 10);
  somMob(b, 'grito', 1.6);
  for (const q of nearbyPlayers(dim, b.location, 20)) actionbar(q, '§eO Ciclope vai pisar forte! PULE ou se afaste!');
}

// ------------------------------------------------------------------ Cérbero: mordida tripla, sopro de fogo e uivo
/** @param {import('@minecraft/server').Entity} b */
function cerbero(b) {
  const s = BS(b);
  const dim = b.dimension;
  if (s.sopro) { passoSopro(b, s); return; }
  if (b.getDynamicProperty('olimpo:furia') && tick >= (s.uivo ?? 0)) { s.uivo = tick + 440; uivar(b); return; }
  if (tick < s.prox) return;
  const alvo = maisPerto(b, 18);
  if (!alvo) return;
  if (alvo.d <= 4.5) {
    s.prox = tick + 90 + Math.floor(Math.random() * 40);
    mordidaTripla(b, alvo.p);
  } else if (alvo.d <= 13 && aVista(dim, b.getHeadLocation(), alvo.p.getHeadLocation())) {
    s.prox = tick + 150 + Math.floor(Math.random() * 60);
    s.sopro = { resta: 40, alvo: alvo.p, dir: null };
    falar(b, 'fogo', { espera: 300 });
    somMob(b, 'fogo', 1.6);
    eff(b, 'slowness', 44, 10);
    for (const q of nearbyPlayers(dim, b.location, 24)) actionbar(q, '§6O Cérbero vai soprar fogo! Saia da frente dele!');
  }
}

/** três mordidas seguidas, uma de cada cabeça */
function mordidaTripla(b, p) {
  somMob(b, 'ataque', 1.4);
  for (let i = 0; i < 3; i++) {
    system.runTimeout(() => {
      if (!valid(b) || !valid(p)) return;
      golpe(b, false);
      if (len(sub(p.location, b.location)) > 5) return;
      hurt(p, 4, b);
      knock(p, flat(sub(p.location, b.location)), 0.5, 0.2);
      particle(b.dimension, 'minecraft:critical_hit_emitter', add(p.location, { x: 0, y: 1, z: 0 }));
    }, i * 6);
  }
}

/** sopro de fogo em cone; vira devagar atrás do alvo. Resistência ao fogo protege. */
function passoSopro(b, s) {
  const dim = b.dimension;
  s.sopro.resta -= 4;
  if (s.sopro.resta <= 0 || !valid(s.sopro.alvo)) { s.sopro = null; return; }
  const quer = flat(sub(s.sopro.alvo.location, b.location));
  const dir = s.sopro.dir ? norm(add(mul(s.sopro.dir, 0.75), mul(quer, 0.25))) : quer;
  s.sopro.dir = dir;
  safe(() => b.setRotation({ x: 0, y: (Math.atan2(-dir.x, dir.z) * 180) / Math.PI }));
  const cab = b.getHeadLocation();
  for (let i = 1; i <= 9; i++) {
    const abre = i * 0.2;
    for (let k = 0; k < 2; k++) {
      particle(dim, i % 3 === 0 ? 'minecraft:lava_particle' : 'minecraft:basic_flame_particle',
        add(cab, { x: dir.x * i + (Math.random() - 0.5) * abre, y: -0.3 - i * 0.06 + (Math.random() - 0.5) * abre, z: dir.z * i + (Math.random() - 0.5) * abre }));
    }
  }
  for (const p of nearbyPlayers(dim, b.location, 11)) {
    const v = sub(p.location, b.location);
    if (len(v) > 10 || dot(flat(v), dir) < 0.88) continue;
    hurt(p, 3, b, EntityDamageCause.fire);
    safe(() => p.setOnFire(4, true));
  }
}

/** na fúria: uiva, fica mais rápido e mais forte e deixa quem está perto lento */
function uivar(b) {
  const dim = b.dimension;
  falar(b, 'uivo', { forcar: true });
  somMob(b, 'uivo', 2.0);
  golpe(b, false);
  eff(b, 'speed', 200, 1);
  eff(b, 'strength', 200, 1);
  for (let a = 0; a < 360; a += 30) {
    const r = (a * Math.PI) / 180;
    particle(dim, 'minecraft:lava_particle', add(b.location, { x: Math.cos(r) * 2, y: 1, z: Math.sin(r) * 2 }));
  }
  safe(() => b.runCommand('camerashake add @a[r=16] 0.3 1.5 rotational'));
  for (const p of nearbyPlayers(dim, b.location, 16)) {
    eff(p, 'slowness', 60, 1, true);
    actionbar(p, '§cO uivo do Cérbero te deixou lento!');
  }
}

// ------------------------------------------------------------------ Hades: lança de almas, pulso de sombras, guerreiros e sumiço
/** toca um movimento do chefão (animation.olimpo.<nome do bicho>.<nome>) */
function animar(e, nome, blend = 0.2) {
  const id = safe(() => e.typeId);
  if (id) safe(() => e.playAnimation(`animation.olimpo.${id.slice(7)}.${nome}`, { blendOutTime: blend }));
}
/** @param {import('@minecraft/server').Entity} b */
function hades(b) {
  const s = BS(b);
  const dim = b.dimension;
  const furia = !!b.getDynamicProperty('olimpo:furia');
  if (s.sumindoAte > tick) return; // afundando na sombra (some e aparece do outro lado)
  if (s.pulsoEm) {
    if (tick >= s.pulsoEm) { s.pulsoEm = 0; pulsoDeSombras(b); }
    else for (let i = 0; i < 4; i++) particle(dim, 'minecraft:soul_particle', add(b.location, { x: Math.random() * 3 - 1.5, y: Math.random() * 3, z: Math.random() * 3 - 1.5 }));
    return;
  }
  s.almas ??= tick + 100; s.lanca ??= tick + 60; s.pulso ??= tick + 200; s.sumir ??= tick + 300;
  const alvo = maisPerto(b, 48);
  if (!alvo) return;
  if (tick >= s.almas) { s.almas = tick + (furia ? 320 : 440); chamarAlmas(b, furia ? 3 : 2, furia ? 6 : 4); return; }
  if (alvo.d <= 7 && tick >= s.pulso) {
    s.pulso = tick + (furia ? 180 : 260);
    s.pulsoEm = tick + 28;
    animar(b, 'pulso'); // se encolhe tremendo e explode com os braços abertos no quadro 28
    falar(b, 'pulso', { espera: 300 });
    eff(b, 'slowness', 28, 10);
    for (const q of nearbyPlayers(dim, b.location, 20)) actionbar(q, '§5Hades vai soltar um pulso de sombras! Afaste-se!');
    return;
  }
  if (tick >= s.sumir && (alvo.d > 18 || (furia && alvo.d > 6))) { s.sumir = tick + (furia ? 220 : 400); sumirEAparecer(b, alvo.p); return; }
  if (alvo.d > 5 && tick >= s.lanca) { s.lanca = tick + (furia ? 50 : 80) + Math.floor(Math.random() * 30); lancaDeAlmas(b, alvo.p); }
}

function chamarAlmas(b, n, max) {
  const dim = b.dimension;
  const ja = (safe(() => dim.getEntities({ tags: ['olimpo_servo_hades'], location: b.location, maxDistance: 40 })) ?? []).length;
  const quantos = Math.min(n, max - ja);
  if (quantos <= 0) return;
  falar(b, 'almas', { espera: 300 });
  somMob(b, 'almas', 1.6);
  animar(b, 'almas'); // ergue os dois braços; os guerreiros saem do chão quando as mãos chegam lá em cima
  for (let i = 0; i < quantos; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3 + Math.random() * 2;
    const pos = { x: b.location.x + Math.cos(a) * r, y: b.location.y, z: b.location.z + Math.sin(a) * r };
    for (let k = 0; k < 6; k++) particle(dim, 'minecraft:soul_particle', add(pos, { x: Math.random() - 0.5, y: Math.random() * 2, z: Math.random() - 0.5 }));
    system.runTimeout(() => {
      const g = safe(() => dim.spawnEntity('olimpo:guerreiro_tartaro', pos));
      if (g) safe(() => g.addTag('olimpo_servo_hades'));
    }, 12);
  }
}

const PASSA_LANCA = /(air|fire|grass|fern|lantern|chain|torch|carpet|vine|roots|fungus|button|sign)/;
function lancaDeAlmas(b, p) {
  // aponta o bidente e empurra com a outra mão: a chama só sai no quadro do empurrão (6 ticks)
  animar(b, 'lanca');
  safe(() => b.teleport(b.location, { facingLocation: p.location }));
  system.runTimeout(() => { if (valid(b) && valid(p)) soltarLanca(b, p); }, 6);
}
function soltarLanca(b, p) {
  const dim = b.dimension;
  somMob(b, 'lanca', 1.3);
  let pos = add(b.getHeadLocation(), { x: 0, y: -0.4, z: 0 });
  const dir = norm(sub(add(p.location, { x: 0, y: 1, z: 0 }), pos));
  let n = 0;
  const id = system.runInterval(() => {
    n++;
    let fim = n > 22 || !valid(b);
    for (let k = 0; k < 3 && !fim; k++) {
      pos = add(pos, mul(dir, 0.6));
      particle(dim, 'minecraft:blue_flame_particle', pos);
      const bl = safe(() => dim.getBlock(pos));
      if (!bl || (!bl.isAir && !bl.isLiquid && !PASSA_LANCA.test(bl.typeId))) { fim = true; break; }
      for (const q of nearbyPlayers(dim, pos, 1.4)) {
        hurt(q, 7, b, EntityDamageCause.magic);
        eff(q, 'slowness', 40, 1, true);
        particle(dim, 'minecraft:soul_particle', q.location);
        fim = true;
      }
    }
    particle(dim, 'minecraft:soul_particle', pos);
    if (fim) system.clearRun(id);
  }, 1);
}

function pulsoDeSombras(b) {
  const dim = b.dimension;
  somMob(b, 'pulso', 2.0);
  for (const r of [2, 4, 6, 8]) {
    for (let a = 0; a < 360; a += 360 / (r * 4)) {
      const t = (a * Math.PI) / 180;
      particle(dim, 'minecraft:soul_particle', add(b.location, { x: Math.cos(t) * r, y: 0.3, z: Math.sin(t) * r }));
    }
  }
  safe(() => b.runCommand('camerashake add @a[r=14] 0.5 0.8 positional'));
  for (const p of nearbyPlayers(dim, b.location, 9)) {
    hurt(p, 7, b, EntityDamageCause.magic);
    knock(p, flat(sub(p.location, b.location)), 1.8, 0.5);
    eff(p, 'darkness', 80, 0, true);
  }
}

/** afunda numa nuvem de almas e sobe do chão atrás do jogador */
function sumirEAparecer(b, p) {
  const dim = b.dimension;
  const costas = mul(flat(p.getViewDirection()), -3);
  const lados = [costas, rotY(costas, Math.PI / 2), rotY(costas, -Math.PI / 2)];
  for (const l of lados) {
    const d = add(p.location, l);
    const pe = safe(() => dim.getBlock(d));
    const cima = safe(() => dim.getBlock(add(d, { x: 0, y: 1, z: 0 })));
    const cima2 = safe(() => dim.getBlock(add(d, { x: 0, y: 2, z: 0 })));
    const chaoB = safe(() => dim.getBlock(add(d, { x: 0, y: -1, z: 0 })));
    if (!pe || !cima || !cima2 || !chaoB || !pe.isAir || !cima.isAir || !cima2.isAir || chaoB.isAir || chaoB.isLiquid) continue;
    // afunda girando na sombra (0,8 s) e só então troca de lugar
    const s = BS(b);
    s.sumindoAte = tick + 30; // 16 afundando + 14 subindo do chão: nada de poder no meio
    s.lanca = Math.max(s.lanca ?? 0, tick + 40);
    animar(b, 'sumir');
    somMob(b, 'teleporte', 1.4);
    eff(b, 'slowness', 16, 10);
    for (let k = 0; k < 10; k++) particle(dim, 'minecraft:soul_particle', add(b.location, { x: Math.random() - 0.5, y: Math.random() * 3, z: Math.random() - 0.5 }));
    system.runTimeout(() => {
      if (!valid(b)) return;
      for (let k = 0; k < 6; k++) particle(dim, 'minecraft:basic_smoke_particle', add(b.location, { x: Math.random() - 0.5, y: Math.random() * 0.5, z: Math.random() - 0.5 }));
      safe(() => b.teleport(d, { facingLocation: valid(p) ? p.location : d }));
      animar(b, 'surgir'); // sobe do chão do outro lado
      for (let k = 0; k < 10; k++) particle(dim, 'minecraft:soul_particle', add(d, { x: Math.random() - 0.5, y: Math.random() * 3, z: Math.random() - 0.5 }));
      falar(b, 'teleporte', { espera: 400 });
    }, 16);
    return;
  }
}

// ------------------------------------------------------------------ Titã Cronos (chefão final, no Monte do Olimpo)
// Para o tempo (congela quem está perto), volta no tempo (uma vez, se cura), giro da foice e chuva de areia do tempo.
/** @param {import('@minecraft/server').Entity} b */
function cronos(b) {
  const s = BS(b);
  const dim = b.dimension;
  const furia = !!b.getDynamicProperty('olimpo:furia');
  // guarda onde ele estava e quanta vida tinha, a cada segundo (para voltar no tempo)
  if (tick % 20 === 0) {
    const h = hp(b);
    s.hist ??= [];
    s.hist.push({ loc: { ...b.location }, vida: h ? h.currentValue : 0 });
    if (s.hist.length > 8) s.hist.shift();
  }
  if (!b.getDynamicProperty('olimpo:voltou')) {
    const h = hp(b);
    if (h && h.currentValue <= h.effectiveMax * 0.3) { voltaNoTempo(b, s); return; }
  }
  if (s.giroEm) {
    if (tick >= s.giroEm) { s.giroEm = 0; giroDaFoice(b); }
    else particle(dim, 'minecraft:electric_spark_particle', add(b.location, { x: Math.random() * 4 - 2, y: 3 + Math.random() * 3, z: Math.random() * 4 - 2 }));
    return;
  }
  if (s.pararEm) {
    if (tick >= s.pararEm) { s.pararEm = 0; pararOTempo(b, furia); }
    else relogioNoChao(dim, b.location, 4 + (s.pararEm - tick) / 6, 'minecraft:villager_happy');
    return;
  }
  s.parar ??= tick + 160; s.giro ??= tick + 60; s.areia ??= tick + 120;
  const alvo = maisPerto(b, 48);
  if (!alvo) return;
  if (tick >= s.parar && alvo.d <= 22) {
    s.parar = tick + (furia ? 300 : 420);
    s.pararEm = tick + 30;
    falar(b, 'parar', { espera: 300, forcar: true });
    somMob(b, 'tique', 1.6);
    eff(b, 'slowness', 30, 10);
    for (const q of nearbyPlayers(dim, b.location, 24)) actionbar(q, '§6Cronos vai parar o tempo! Corra para longe dele!');
    return;
  }
  if (alvo.d <= 6 && tick >= s.giro) {
    s.giro = tick + (furia ? 80 : 120);
    s.giroEm = tick + 16;
    eff(b, 'slowness', 16, 10);
    falar(b, 'giro', { espera: 400 });
    for (const q of nearbyPlayers(dim, b.location, 12)) actionbar(q, '§eCronos ergueu a foice! Saia de perto!');
    return;
  }
  if (alvo.d > 7 && tick >= s.areia) {
    s.areia = tick + (furia ? 160 : 240);
    areiaDoTempo(b, alvo.p, furia ? 7 : 5);
  }
}

/** círculo de partículas no chão, como o mostrador de um relógio @param {import('@minecraft/server').Dimension} dim */
function relogioNoChao(dim, c, r, id) {
  const n = Math.max(12, Math.round(r * 4));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    particle(dim, id, add(c, { x: Math.cos(a) * r, y: 0.3, z: Math.sin(a) * r }));
  }
}

/** congela todo mundo perto por 2 s (2,5 s na fúria), e ele fica mais rápido enquanto isso */
function pararOTempo(b, furia) {
  const dim = b.dimension;
  const ticks = furia ? 50 : 40;
  somMob(b, 'parar', 2.0);
  golpe(b, false);
  for (const r of [3, 7, 11, 15]) relogioNoChao(dim, b.location, r, 'minecraft:totem_particle');
  safe(() => b.runCommand('camerashake add @a[r=20] 0.25 0.6 positional'));
  for (const p of nearbyPlayers(dim, b.location, 20)) {
    const s = S(p);
    s.pedraAte = Math.max(s.pedraAte, tick + ticks);
    s.congelado = true;
    safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, false));
    eff(p, 'slowness', ticks, 9);
    eff(p, 'mining_fatigue', ticks, 4);
    title(p, '§6§lO TEMPO PAROU!', '§fVocê não consegue se mexer...', ticks);
  }
  eff(b, 'speed', ticks, 2);
}

/** gira com a foice: acerta e joga longe todo mundo em volta */
function giroDaFoice(b) {
  const dim = b.dimension;
  somMob(b, 'giro', 1.8);
  golpe(b, false);
  const rot = safe(() => b.getRotation()) ?? { x: 0, y: 0 };
  for (let i = 1; i <= 8; i++) system.runTimeout(() => { if (valid(b)) safe(() => b.setRotation({ x: rot.x, y: rot.y + i * 45 })); }, i);
  for (const r of [2.5, 4.5, 6]) relogioNoChao(dim, b.location, r, 'minecraft:critical_hit_emitter');
  safe(() => b.runCommand('camerashake add @a[r=10] 0.3 0.4 positional'));
  for (const p of nearbyPlayers(dim, b.location, 6.5)) {
    hurt(p, 10, b);
    knock(p, flat(sub(p.location, b.location)), 1.6, 0.45);
  }
}

/** marca uns pontos em volta do jogador; a areia do tempo cai neles e machuca quem ficar em cima */
function areiaDoTempo(b, p, n) {
  const dim = b.dimension;
  falar(b, 'areia', { espera: 300 });
  somMob(b, 'areia', 1.6);
  golpe(b, false);
  const base = { ...p.location };
  const pontos = [base];
  for (let i = 1; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.5 + Math.random() * 3;
    pontos.push({ x: base.x + Math.cos(a) * r, y: base.y, z: base.z + Math.sin(a) * r });
  }
  actionbar(p, '§eA areia do tempo vai cair! Saia das marcas douradas!');
  let k = 0;
  const id = system.runInterval(() => {
    k++;
    for (const pt of pontos) {
      relogioNoChao(dim, pt, 1.3, 'minecraft:villager_happy');
      particle(dim, 'minecraft:falling_dust_sand_particle', add(pt, { x: Math.random() - 0.5, y: 4 + Math.random() * 2, z: Math.random() - 0.5 }));
    }
    if (k < 8) return;
    system.clearRun(id);
    const atingidos = new Set();
    for (const pt of pontos) {
      for (let j = 0; j < 6; j++) particle(dim, 'minecraft:falling_dust_sand_particle', add(pt, { x: Math.random() * 2 - 1, y: Math.random() * 1.5, z: Math.random() * 2 - 1 }));
      particle(dim, 'minecraft:critical_hit_emitter', pt);
      for (const q of nearbyPlayers(dim, pt, 1.8)) {
        if (atingidos.has(q.id)) continue;
        atingidos.add(q.id);
        hurt(q, 7, valid(b) ? b : undefined, EntityDamageCause.magic);
        eff(q, 'slowness', 60, 2, true);
      }
    }
    sound(dim, 'dig.sand', base, 1.5, 0.6);
  }, 4);
}

/** uma vez por luta: com pouca vida, volta para onde estava uns segundos antes e recupera a vida */
function voltaNoTempo(b, s) {
  safe(() => b.setDynamicProperty('olimpo:voltou', true));
  const dim = b.dimension;
  const h = hp(b);
  const antes = s.hist && s.hist.length ? s.hist[0] : undefined;
  somMob(b, 'volta', 2.0);
  for (let i = 0; i < 30; i++) {
    const a = i * 0.55;
    particle(dim, 'minecraft:totem_particle', add(b.location, { x: Math.cos(a) * 2.2, y: i * 0.2, z: Math.sin(a) * 2.2 }));
  }
  if (antes && len(sub(antes.loc, b.location)) < 24) safe(() => b.teleport(antes.loc));
  if (h) {
    const max = h.effectiveMax;
    safe(() => h.setCurrentValue(Math.min(max * 0.75, Math.max(antes ? antes.vida : 0, max * 0.6))));
  }
  falar(b, 'volta', { forcar: true, titulo: '§6Cronos voltou no tempo!' });
}

world.afterEvents.entityDie.subscribe((ev) => {
  const e = ev.deadEntity;
  const id = safe(() => e.typeId);
  if (id === PLAYER) {
    const quem = ev.damageSource.damagingEntity;
    const qid = safe(() => quem && quem.typeId);
    if (qid && FALAS[qid]) falar(/** @type {any} */ (quem), 'vitoria', { espera: 100, forcar: true });
    return;
  }
  if (!id || !NOMES_CHEFE[id]) return;
  BOSS.delete(e.id);
  const loc = safe(() => e.location);
  const dim = safe(() => e.dimension);
  if (!loc || !dim) return;
  if (id === 'olimpo:hades') {
    for (const g of safe(() => dim.getEntities({ tags: ['olimpo_servo_hades'] })) ?? []) {
      safe(() => { particle(dim, 'minecraft:soul_particle', g.location); particle(dim, 'minecraft:basic_smoke_particle', g.location); g.remove(); });
    }
  }
  for (const q of safe(() => dim.getPlayers({ location: loc, maxDistance: 64 })) ?? []) {
    title(q, `§6${NOMES_CHEFE[id]} foi derrotad${id === 'olimpo:medusa' || id === 'olimpo:hidra' || id === 'olimpo:ceto' || id === 'olimpo:aguia' ? 'a' : 'o'}!`, '§fPegue os prêmios!', 60);
  }
  system.runTimeout(() => falarEm(dim, loc, id, 'derrota'), 70);
  sound(dim, 'random.totem', loc, 1, 1);
});

// ------------------------------------------------------------------ armas lendárias e Cabeça da Medusa
/** @param {import('@minecraft/server').Entity} quem @param {import('@minecraft/server').Entity} alvo */
function golpeMachado(quem, alvo) {
  const dim = alvo.dimension;
  for (const m of nearbyMonsters(dim, alvo.location, 3)) if (m.id !== alvo.id) hurt(m, 5, quem);
  particle(dim, 'minecraft:critical_hit_emitter', add(alvo.location, { x: 0, y: 1, z: 0 }));
}

/** @param {import('@minecraft/server').Entity} quem @param {import('@minecraft/server').Entity} alvo */
function golpeMartelo(quem, alvo) {
  const dim = alvo.dimension;
  const chefe = safe(() => alvo.matches({ families: ['olimpo_chefe'] }));
  if (!chefe) {
    knock(alvo, flat(sub(alvo.location, quem.location)), 0.8, 0.65);
    eff(alvo, 'slowness', 40, 1);
  }
  for (const m of nearbyMonsters(dim, alvo.location, 2.5)) if (m.id !== alvo.id) hurt(m, 3, quem);
  sound(dim, 'random.anvil_land', alvo.location, 0.4, 1.4);
}

/** @param {import('@minecraft/server').Player} p */
function usarCabecaMedusa(p) {
  const s = S(p);
  const falta = (s.cd.medusa || 0) - system.currentTick;
  if (falta > 0) { actionbar(p, `§7A Cabeça da Medusa está descansando... §f${Math.ceil(falta / 20)}s`); return; }
  const dim = p.dimension;
  const olho = p.getHeadLocation();
  const dir = p.getViewDirection();
  let n = 0;
  for (const m of alvos(dim, p.location, 14)) {
    const alvo = add(m.location, { x: 0, y: 1, z: 0 });
    const v = norm(sub(alvo, olho));
    if (dot(v, dir) < 0.7 || !aVista(dim, olho, alvo)) continue;
    n++;
    if (safe(() => m.matches({ families: ['olimpo_chefe'] }))) eff(m, 'slowness', 60, 2, true);
    else { eff(m, 'slowness', 100, 9, true); eff(m, 'weakness', 100, 9); hurt(m, 4, p, EntityDamageCause.magic); }
  }
  s.cd.medusa = system.currentTick + 600;
  safe(() => p.startItemCooldown('olimpo_medusa', 600));
  sound(dim, 'mob.olimpo.medusa.petrificar', p.location, 1, 1.15);
  actionbar(p, n ? `§7${n} ${n === 1 ? 'virou' : 'viraram'} pedra!` : '§7Ninguém olhou para a Cabeça...');
}

// ------------------------------------------------------------------ registro dos componentes
system.beforeEvents.startup.subscribe((ev) => {
  ev.itemComponentRegistry.registerCustomComponent('olimpo:reliquia', {
    onUse(e) { const it = e.itemStack; system.run(() => usarReliquia(e.source, it)); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:semente', {
    onUse(e) { const p = e.source; system.run(() => safe(() => usarSemente(p))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:arma', {
    onBeforeDurabilityDamage(e) { e.durabilityDamage = 1; },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:machado_duplo', {
    onHitEntity(e) { if (e.hadEffect) system.run(() => safe(() => golpeMachado(e.attackingEntity, e.hitEntity))); },
    onUse(e) { const p = e.source; system.run(() => safe(() => ondaDeTerra(p))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:martelo', {
    onHitEntity(e) { if (e.hadEffect) system.run(() => safe(() => golpeMartelo(e.attackingEntity, e.hitEntity))); },
    onUse(e) { const p = e.source; system.run(() => safe(() => terremoto(p))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:foice', {
    onHitEntity(e) { if (e.hadEffect) system.run(() => safe(() => golpeFoice(e.attackingEntity, e.hitEntity))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:ampulheta', {
    onUse(e) { const p = e.source; system.run(() => safe(() => usarAmpulheta(p))); },
  });
  ev.itemComponentRegistry.registerCustomComponent('olimpo:cabeca_medusa', {
    onUse(e) { system.run(() => safe(() => usarCabecaMedusa(e.source))); },
  });
  ev.blockComponentRegistry.registerCustomComponent('olimpo:altar', {
    onPlayerInteract(e) {
      const p = e.player;
      const block = e.block;
      if (p) system.run(() => safe(() => tocarAltar(block, p)));
    },
  });
});

// ------------------------------------------------------------------ entrada no mundo
/** @param {import('@minecraft/server').Player} p */
function aoEntrar(p, primeiraVez) {
  if (!valid(p)) return;
  const s = S(p);
  s.congelado = false;
  safe(() => p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, true));
  if (!graca(p)) revelarGraca(p);
  else garantirReliquia(p);
  if (primeiraVez) system.runTimeout(() => { if (valid(p)) safe(() => tentarCriarMonte(p)); }, 100);
  // mundo antigo (já tinha a ruína): conta que agora dá para fazer o Monte com a Semente
  system.runTimeout(() => {
    if (!valid(p) || lerJSON(KEY_MONTE) || !world.getDynamicProperty(KEY_ALTAR) || p.getDynamicProperty('olimpo:aviso_semente')) return;
    p.setDynamicProperty('olimpo:aviso_semente', true);
    p.sendMessage('§6Novidade: agora existe o §fMonte do Olimpo§6, com um templo enorme no alto! Faça a §fSemente do Olimpo§6 na bancada (4 lingotes de ouro, 4 lingotes de bronze e 1 semente de trigo) e use num lugar livre para ele nascer.');
  }, 300);
}

world.afterEvents.playerSpawn.subscribe((ev) => {
  const p = ev.player;
  system.runTimeout(() => aoEntrar(p, ev.initialSpawn), ev.initialSpawn ? 60 : 10);
});

world.afterEvents.worldLoad.subscribe(() => {
  system.runTimeout(() => { for (const p of world.getAllPlayers()) aoEntrar(p, true); }, 40);
});

world.afterEvents.playerLeave.subscribe((ev) => { STATE.delete(ev.playerId); });
