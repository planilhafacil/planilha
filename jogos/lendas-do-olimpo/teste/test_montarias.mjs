// Testa as montarias (Pégaso, Grifo, Hipocampo) e as Asas de Pégaso: arquivos do add-on e o script de voo/nado.
import * as mc from '@minecraft/server';
import fs from 'node:fs';
const { world, system, advance, LOG, ENTS, dim, Player, ItemStack, Entity } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: () => {} }, blockComponentRegistry: { registerCustomComponent: () => {} } });
const pega = (f) => { const out = LOG.filter(f); LOG.length = 0; return out; };
let ok = 0, falhou = 0;
function confere(nome, cond, extra = '') { if (cond) { ok++; console.log('  ok  ', nome); } else { falhou++; console.log('  FALHOU', nome, extra); } }
function limpar() { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); LOG.length = 0; }
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const p = new Player('Teste', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);
await espera(5); LOG.length = 0;

console.log('Arquivos do add-on');
const ADDON = process.env.ADDON || '../olimpo/addon';
const ler = (f) => JSON.parse(fs.readFileSync(`${ADDON}/${f}`, 'utf8'));
const existe = (f) => fs.existsSync(`${ADDON}/${f}`);
for (const m of ['pegaso', 'grifo', 'hipocampo']) {
  const e = ler(`LendasDoOlimpo_BP/entities/olimpo_${m}.json`)['minecraft:entity'];
  const g = e.component_groups, c = e.components;
  confere(`${m}: é um cavalo do jogo por dentro (domar, sela e pulo)`, e.description.runtime_identifier === 'minecraft:horse' && !!g['minecraft:horse_wild']['minecraft:tamemount']);
  confere(`${m}: só aceita sela (sem armadura de cavalo)`, c['minecraft:equippable'].slots.length === 1 && c['minecraft:equippable'].slots[0].item === 'saddle'
    && !JSON.stringify(g['minecraft:horse_tamed']).includes('horse_armor'));
  const voo = g['olimpo:voando'];
  confere(`${m}: modo voo/nado sem gravidade, controlado pelo olhar, PULAR sobe`, voo['minecraft:physics'].has_gravity === false && !!voo['minecraft:input_air_controlled']
    && voo['minecraft:vertical_movement_action'].vertical_velocity > 0 && !!voo['minecraft:can_fly']);
  confere(`${m}: no chão o controle é o do cavalo (num grupo separado)`, !!g['olimpo:controle_chao']['minecraft:input_ground_controlled'] && !g['minecraft:horse_saddled']['minecraft:input_ground_controlled']);
  confere(`${m}: ao descer, volta a ter gravidade`, g['minecraft:horse_tamed']['minecraft:rideable'].on_rider_exit_event === 'olimpo:pousar'
    && g['minecraft:horse_wild']['minecraft:rideable'].on_rider_exit_event === 'olimpo:pousar' && !!e.events['olimpo:pousar']);
  confere(`${m}: não toma dano de queda`, c['minecraft:damage_sensor'].triggers[0].cause === 'fall');
  confere(`${m}: nasce no mundo`, existe(`LendasDoOlimpo_BP/spawn_rules/olimpo_${m}.json`) && existe(`LendasDoOlimpo_BP/loot_tables/entities/olimpo/${m}.json`));
  const ce = ler(`LendasDoOlimpo_RP/entity/olimpo_${m}.entity.json`)['minecraft:client_entity'].description;
  confere(`${m}: sela aparece só com sela; asas/cauda mudam no ar/água`, ce.render_controllers[0] === 'controller.render.olimpo.montaria'
    && ce.scripts.pre_animation.some((x) => x.includes('variable.asa')));
}
const hip = ler('LendasDoOlimpo_BP/entities/olimpo_hipocampo.json')['minecraft:entity'].components;
confere('hipocampo respira na água e não boia', hip['minecraft:breathable'].breathes_water === true && !hip['minecraft:behavior.float'] && !hip['minecraft:buoyant']);
const regra = (m) => JSON.stringify(ler(`LendasDoOlimpo_BP/spawn_rules/olimpo_${m}.json`));
confere('Pégaso nas planícies, Grifo nas montanhas, Hipocampo no oceano', regra('pegaso').includes('"plains"') && regra('grifo').includes('"mountains"')
  && regra('hipocampo').includes('"ocean"') && regra('hipocampo').includes('spawns_underwater'));
const domar = (m) => ler(`LendasDoOlimpo_BP/entities/olimpo_${m}.json`)['minecraft:entity'].component_groups['minecraft:horse_wild']['minecraft:tamemount'].feed_items.map((x) => x.item);
confere('cada uma se doma com a sua comida (maçã / carne / peixe)', domar('pegaso').includes('apple') && domar('grifo').includes('beef') && domar('hipocampo').includes('tropical_fish'));
confere('Asas de Pégaso: textura nova da élitra e o nome', existe('LendasDoOlimpo_RP/textures/models/armor/elytra.png') && existe('LendasDoOlimpo_RP/textures/items/elytra.png')
  && fs.readFileSync(`${ADDON}/LendasDoOlimpo_RP/texts/pt_BR.lang`, 'utf8').includes('item.elytra.name=Asas de Pégaso'));
const snd = ler('LendasDoOlimpo_RP/sounds/sound_definitions.json').sound_definitions;
confere('sons próprios (relincho, grito de águia, água, asas)', !!snd['mob.olimpo.pegaso.asas'] && !!snd['mob.olimpo.grifo.ataque'] && !!snd['mob.olimpo.hipocampo.agua']
  && snd['mob.olimpo.pegaso.ambient'].category === 'neutral');

// ------------------------------------------------------------------ script
function montaria(tipo, selada = true) {
  const m = new Entity(tipo, { x: 0.5, y: 65, z: 0.5 }, dim);
  m.families = [tipo.slice(7), 'olimpo_montaria', 'mob'];
  m.comps = new Set(selada ? ['minecraft:is_saddled'] : []);
  ENTS.push(m);
  p.riding = { entityRidingOn: m };
  return m;
}
const descer = () => { p.riding = undefined; };
const evs = (l, ev) => l.filter((x) => x[0] === 'evento' && x[2] === ev);

console.log('Pégaso: decolar, voar e pousar');
limpar();
let pg = montaria('olimpo:pegaso');
p.jumpHeld = true;
await espera(3);
confere('segurando PULAR pouco tempo ainda não voa', evs(pega(() => true), 'olimpo:voar').length === 0);
await espera(6);
let l = pega(() => true);
confere('segurando PULAR levanta voo', evs(l, 'olimpo:voar').length === 1);
confere('dá um impulso para cima ao decolar', l.some((x) => x[0] === 'impulso' && x[1] === 'olimpo:pegaso' && x[3] > 0.3));
p.jumpHeld = false; pg.isOnGround = false;
p.view = { x: 0, y: -0.5, z: 0.866 }; p.mov = { x: 0, y: 1 }; pg.vel = { x: 0, y: 0, z: 0 };
await espera(2);
l = pega((x) => x[0] === 'impulso');
confere('voando devagar: empurra para onde você olha (para frente e para baixo)', l.length > 0 && l[0][4] > 0.05 && l[0][3] < 0, JSON.stringify(l[0]));
pg.vel = { x: 0, y: -0.45, z: 0.78 };
await espera(4);
confere('já na velocidade certa: não empurra mais (o jogo controla)', pega((x) => x[0] === 'impulso').length === 0);
p.mov = { x: 0, y: 0 }; pg.vel = { x: 0, y: 0, z: 0 };
await espera(4);
confere('parado no ar: não empurra', pega((x) => x[0] === 'impulso').length === 0);
pg.isOnGround = true;
await espera(5);
confere('encostou no chão: ainda não pousa na hora', evs(pega(() => true), 'olimpo:pousar').length === 0);
await espera(5);
confere('no chão um pouquinho: pousa (anda como cavalo)', evs(pega(() => true), 'olimpo:pousar').length === 1);

console.log('Pégaso: pulo do cavalo e queda');
pg.isOnGround = true;
p.jumpHeld = true; await espera(2); p.jumpHeld = false;
pg.isOnGround = false; await espera(4);
confere('logo depois do pulo do cavalo, já sai voando', evs(pega(() => true), 'olimpo:voar').length === 1);
pg.triggerEvent('olimpo:pousar'); pg.isOnGround = true; await espera(30); LOG.length = 0;
pg.isOnGround = false; await espera(8);
confere('caindo pouquinho (descendo um degrau) não vira voo', evs(pega(() => true), 'olimpo:voar').length === 0);
await espera(6);
confere('caindo de um lugar alto: abre as asas sozinho', evs(pega(() => true), 'olimpo:voar').length === 1);
descer(); p.isOnGround = false;
await espera(2);
l = pega(() => true);
confere('desceu no ar: você cai devagar', l.some((x) => x[0] === 'effect' && x[1] === 'minecraft:player' && x[2] === 'slow_falling'));
p.isOnGround = true; p.effects = [];

console.log('Pégaso sem sela (ainda domando)');
limpar();
pg = montaria('olimpo:pegaso', false);
p.jumpHeld = true; pg.isOnGround = false;
await espera(20); p.jumpHeld = false;
confere('sem sela não voa', evs(pega(() => true), 'olimpo:voar').length === 0);
descer();

console.log('Grifo: garras nos monstros perto');
limpar();
const gr = montaria('olimpo:grifo');
const z1 = dim.spawnEntity('minecraft:zombie', { x: 2, y: 65, z: 2 }); z1.families = ['monster', 'mob'];
const z2 = dim.spawnEntity('minecraft:skeleton', { x: -2, y: 65, z: 1 }); z2.families = ['monster', 'mob'];
const longe = dim.spawnEntity('minecraft:zombie', { x: 20, y: 65, z: 20 }); longe.families = ['monster', 'mob'];
const vaca = dim.spawnEntity('minecraft:cow', { x: 1, y: 65, z: 1 }); vaca.families = ['mob'];
LOG.length = 0;
await espera(2);
l = pega(() => true);
const danos = l.filter((x) => x[0] === 'damage');
confere('ataca os 2 monstros perto (6 de dano cada)', danos.length === 2 && danos.every((x) => x[2] === 6 && x[4] === 'olimpo:grifo'), JSON.stringify(danos));
confere('não ataca a vaca nem o monstro longe', !danos.some((x) => x[1] === 'minecraft:cow'));
confere('anima o golpe (bicada) do Grifo', l.some((x) => x[0] === 'anim' && x[2] === 'animation.olimpo.grifo.golpe'));
await espera(10);
confere('espera 1 segundo entre os ataques', pega((x) => x[0] === 'damage').length === 0);
await espera(12);
confere('e ataca de novo', pega((x) => x[0] === 'damage').length === 2);
descer();
await espera(25);
confere('sem ninguém montado, não ataca', pega((x) => x[0] === 'damage').length === 0);

console.log('Hipocampo: nadar e respirar');
limpar();
const hp = montaria('olimpo:hipocampo');
await espera(2);
l = pega(() => true);
confere('quem monta respira embaixo d\'água', l.some((x) => x[0] === 'effect' && x[1] === 'minecraft:player' && x[2] === 'water_breathing'));
hp.isInWater = true;
await espera(2);
confere('entrou na água: modo nado', evs(pega(() => true), 'olimpo:voar').length === 1);
p.view = { x: 0, y: -0.7, z: 0.71 }; p.mov = { x: 0, y: 1 }; hp.vel = { x: 0, y: 0, z: 0 };
await espera(2);
l = pega((x) => x[0] === 'impulso');
confere('nadando para onde você olha (pode mergulhar)', l.length > 0 && l[0][3] < 0 && l[0][4] > 0, JSON.stringify(l[0]));
p.mov = { x: 0, y: 0 };
hp.isInWater = false;
await espera(3);
confere('saiu da água pouco tempo: continua', evs(pega(() => true), 'olimpo:pousar').length === 0);
await espera(3);
confere('na terra: volta a andar como cavalo', evs(pega(() => true), 'olimpo:pousar').length === 1);
descer();
limpar();
const pgx = montaria('olimpo:pegaso');
await espera(3);
confere('montar o Pégaso não dá respirar na água', !pega(() => true).some((x) => x[0] === 'effect' && x[2] === 'water_breathing'));
descer();

console.log('Asas de Pégaso (élitra)');
limpar();
const pular = () => world.afterEvents.playerButtonInput.fire({ player: p, button: 'Jump', newButtonState: 'Pressed' });
p.equip.Chest = new ItemStack('minecraft:elytra');
p.isGliding = true; p.view = { x: 0, y: 0.2, z: 0.98 }; p.vel = { x: 0, y: -0.2, z: 1.5 };
pular();
l = pega(() => true);
let k = l.find((x) => x[0] === 'knock');
confere('planando, PULAR bate as asas (sobe e acelera)', !!k && k[3] > 1.5 && k[4] > 0.5, JSON.stringify(k));
confere('a velocidade tem limite', !!k && Math.hypot(k[2], k[3]) <= 2.001);
pular();
confere('espera um pouquinho entre as batidas', !pega((x) => x[0] === 'knock').length);
await espera(16);
pular();
confere('e bate de novo', pega((x) => x[0] === 'knock').length === 1);
await espera(16);
p.isGliding = false; pular();
confere('sem planar, PULAR é só pulo', !pega((x) => x[0] === 'knock').length);
p.isGliding = true; p.equip.Chest = new ItemStack('minecraft:diamond_chestplate'); await espera(16); pular();
confere('sem as asas no peito, nada acontece', !pega((x) => x[0] === 'knock').length);
p.isGliding = false; p.equip.Chest = undefined;

console.log(`\n${ok} ok, ${falhou} falhou`);
process.exit(falhou ? 1 : 0);
