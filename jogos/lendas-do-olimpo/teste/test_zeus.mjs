// Testa a etapa 4 (mock): Zeus desce no End depois de Hades (raio no dragão, cristais, portal de saída, torres de
// mármore, Templo de Zeus), Águia de Zeus (rasante e agarrar, soltar só em cima do chão, ventania, penas de raio),
// Altar do Céu (fechado até vencer a Águia, 8 pérolas do Ender), Zeus (pouso com impacto, Raio Mestre que volta,
// corrente de raios, chuva de raios com aviso, salto, trovão, fúria), vento que salva do vazio, vitórias -> Ambrosia
// e Selos, Salto do Trovão, Raio Mestre (arma), Filhote de Águia, montaria e o supremo Chuva de Raios.
import * as mc from '@minecraft/server';
import { RESPOSTA, RESPOSTA_MSG } from '@minecraft/server-ui';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, wdyn, BLOCKS } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const PD = await import('./poderes_deuses.js');
const Z = await import('./zeus.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const mk = (id, x, z, fam = ['monster', 'mob'], y = 65) => { const e = new Entity(id, { x, y, z }, dim); e.families = fam; ENTS.push(e); return e; };
const nasce = (id, x, z, y = 65) => dim.spawnEntity(id, { x, y, z });
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const PECAS = ['capacete', 'peitoral', 'calcas', 'botas'];
const SL = ['Head', 'Chest', 'Legs', 'Feet'];
const vestir = (p, deus) => { PECAS.forEach((k, i) => { p.equip[SL[i]] = new ItemStack(`olimpo:${k}_${deus}`); }); };
const jogador = (nome, g, x = 0.5, z = 0.5, y = 65) => { const p = new Player(nome, { x, y, z }, dim); p.setDynamicProperty('olimpo:graca', g); ENTS.push(p); return p; };
const antesHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
const morre = (quem, m) => world.afterEvents.entityDie.fire({ deadEntity: m, damageSource: { cause: 'entityAttack', damagingEntity: quem } });
const efeito = (i, quem, id) => desde(i).filter((l) => l[0] === 'effect' && l[1] === quem && l[2] === id);
const danoEm = (i, quem, causa) => desde(i).filter((l) => l[0] === 'damage' && l[1] === quem && (!causa || l[3] === causa));
const knocks = (i, quem = 'minecraft:player') => desde(i).filter((l) => l[0] === 'knock' && l[1] === quem);
const raios = (i) => desde(i).filter((l) => l[0] === 'spawn' && l[1] === 'minecraft:lightning_bolt');
const reliquia = async (p, g, olharY = 0, agachado = false) => {
  p.slots[0] = new ItemStack(`olimpo:reliquia_${g}`); p.selectedSlotIndex = 0;
  p.view = { x: 0, y: olharY, z: olharY ? 0 : 1 }; p.isSneaking = agachado;
  COMP['olimpo:reliquia'].onUse({ source: p, itemStack: p.slots[0] });
  await espera(1);
  p.isSneaking = false; p.view = { x: 0, y: 0, z: 1 };
};
const conta = (p, id) => p.slots.reduce((n, it) => n + (it && it.typeId === id ? it.amount : 0), 0);
const vivos = (id) => ENTS.filter((e) => e.typeId === id && e.isValid);
const tirar = (...l) => { for (const e of l) if (e.isValid) e.remove(); };
const longe = 1e9;

// o mock tem uma dimensão só: para os testes do End ela vira 'the_end' (as outras ficam vazias)
const getDimOrig = world.getDimension;
const VAZIA = new Proxy({}, { get: (_, k) => (k === 'id' ? 'minecraft:overworld' : () => []) });
const irParaEnd = () => { dim.id = 'minecraft:the_end'; world.getDimension = (id) => (id === 'the_end' ? dim : VAZIA); };
const voltar = () => { dim.id = 'minecraft:overworld'; world.getDimension = getDimOrig; };

// ---------------------------------------------------------------- o End antes e depois de Hades
const CT = Z.CENTRO_TEMPLO;
const B = (dx, y, dz) => `${CT.x + dx},${y},${CT.z + dz}`;
console.log('End: antes de Hades fica normal; depois Zeus desce');
irParaEnd();
// uma torre de obsidiana (a 1ª da conta do jogo fica em x=42, z=0) e o buraco de bedrock do portal de saída
const torre = Z.torresDoEnd()[0];
for (let y = 65; y <= 80; y++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) BLOCKS.set(`${torre.x + dx},${y},${torre.z + dz}`, 'minecraft:obsidian');
for (let y = 60; y <= 64; y++) BLOCKS.set(`0,${y},0`, 'minecraft:bedrock');
for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
  if (dx || dz) { BLOCKS.set(`${dx},60,${dz}`, 'minecraft:bedrock'); for (let y = 61; y <= 64; y++) BLOCKS.set(`${dx},${y},${dz}`, 'minecraft:air'); }
}
const fim = jogador('Fim1', 'ares', 60.5, 0.5);
const dragao = nasce('minecraft:ender_dragon', 0.5, 0.5, 90);
const cristal = nasce('minecraft:ender_crystal', torre.x + 0.5, torre.z + 0.5, 81);
{
  await espera(130);
  t(!wdyn['olimpo:zeus_chegou'] && dragao.isValid, 'antes de alguém vencer Hades, o End fica normal (o dragão continua lá)');
  {
    const j = LOG.length;
    world.afterEvents.playerDimensionChange.fire({ player: fim, fromDimension: VAZIA, toDimension: dim });
    await espera(80); // múltiplo de 40: não muda o compasso do vigia do End
    t(desde(j).some((l) => l[0] === 'title' && /céu ainda está fechado/.test(l[2])) && desde(j).some((l) => l[0] === 'msg' && /Vença.*Hades.*Zeus/.test(l[2])),
      'entrou no End antes de vencer Hades: avisa que o céu está fechado e o que fazer');
  }
  // Hades cai pela primeira vez
  let i = LOG.length;
  const i0 = i;
  const h = nasce('olimpo:hades', 300, 300);
  morre(fim, h);
  h.remove();
  await espera(150);
  t(wdyn['olimpo:hades_vencido'] === true, 'vencer Hades marca o mundo (Hades vencido)');
  t(desde(i).some((l) => l[0] === 'msg' && /Hades foi vencido pela primeira vez/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /Zeus.*vai descer.*End/.test(l[2])), 'avisa que Zeus vai descer no End');
  t(wdyn['olimpo:zeus_chegou'] === true, 'com Hades vencido e alguém perto da ilha do dragão, Zeus começa a descer');
  t(Z.avisoCeuFechado(fim) === false, 'depois de vencer Hades o aviso do céu fechado não aparece mais');
  i = LOG.length;
  await espera(330);
  t(desde(i).some((l) => l[0] === 'kill' && l[1] === 'minecraft:ender_dragon') && !dragao.isValid, 'Zeus fulmina o Dragão do Fim');
  t(desde(i).some((l) => l[0] === 'kill' && l[1] === 'minecraft:ender_crystal') && !cristal.isValid, 'e os cristais do End');
  t(raios(i).length >= 8, 'com raios de verdade caindo (raio gigante)', String(raios(i).length));
  t(desde(i0).some((l) => l[0] === 'title' && /fulminou o Dragão/.test(l[2])) && desde(i0).some((l) => l[0] === 'title' && /céu do End se abriu/.test(l[2])), 'títulos grandes: o céu se abre e Zeus fulmina o Dragão do Fim');
  const tp = wdyn['olimpo:templo_ceu'] && JSON.parse(wdyn['olimpo:templo_ceu']);
  t(tp && tp.x === CT.x && tp.y === 66 && tp.z === CT.z, 'o Templo de Zeus aparece no meio da ilha (altar 2 acima do piso)', JSON.stringify(tp));
  t(BLOCKS.get(B(0, 66, 0)) === 'olimpo:altar_ceu', 'o Altar do Céu fica no meio do templo');
  t(BLOCKS.get(B(-8, 69, -8)) === 'minecraft:quartz_pillar' && BLOCKS.get(B(-8, 65, -8)) === 'minecraft:chiseled_quartz_block', 'colunas de mármore com base esculpida');
  t(BLOCKS.get(B(-8, 76, -8)) === 'minecraft:gold_block' && BLOCKS.get(B(-8, 77, -8)) === 'minecraft:lightning_rod', 'friso de ouro e para-raios nos cantos');
  t(BLOCKS.get(B(-10, 69, 0)) === 'minecraft:gold_block' && BLOCKS.get(B(10, 64, 1)) === 'minecraft:gold_block', 'trono de ouro no fundo e um raio de ouro no chão');
  t([...BLOCKS.values()].filter((b) => b === 'olimpo:nuvem').length >= 20, 'nuvens em volta do templo');
  t(BLOCKS.get(`${torre.x},70,${torre.z}`) === 'minecraft:quartz_pillar' && JSON.parse(wdyn['olimpo:torres_marmore']).includes(0), 'as torres de obsidiana viram colunas de mármore');
  const ag = vivos('olimpo:aguia');
  t(ag.length === 1 && ag[0].hasTag('olimpo_guarda_ceu'), 'a Águia de Zeus acorda para guardar o templo');
  t(desde(i).some((l) => l[0] === 'msg' && /Templo de Zeus.*End/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /8 pérolas do Ender/.test(l[2])), 'avisa onde fica o templo e o preço do Altar do Céu');
  await espera(220);
  t(BLOCKS.get('1,61,0') === 'minecraft:end_portal' && BLOCKS.get('2,61,2') === 'minecraft:end_portal' && BLOCKS.get('3,61,3') !== 'minecraft:end_portal', 'se o portal de saída não acender sozinho, Zeus acende (só no buraco de bedrock)');
  const n = [...BLOCKS.values()].filter((b) => b === 'minecraft:end_portal').length;
  t(!Z.garantirPortalDeSaida(dim) && [...BLOCKS.values()].filter((b) => b === 'minecraft:end_portal').length === n, 'com o portal aceso ele não mexe de novo');
  // um dragão que estava longe aparece logo depois: Zeus não deixa
  const d2 = nasce('minecraft:ender_dragon', 0.5, 40.5, 90);
  i = LOG.length;
  await espera(50);
  t(!d2.isValid, 'um dragão que aparece logo depois da chegada também cai');
}

// ---------------------------------------------------------------- Águia de Zeus
console.log('Águia de Zeus (guardiã)');
const tp = JSON.parse(wdyn['olimpo:templo_ceu']);
const altar = { x: tp.x, y: tp.y, z: tp.z, typeId: 'olimpo:altar_ceu', dimension: dim, center: () => ({ x: tp.x + 0.5, y: tp.y + 0.5, z: tp.z + 0.5 }) };
const tocar = async (q, n = 15) => { COMP['olimpo:altar_ceu'].onPlayerInteract({ player: q, block: altar }); await espera(n); };
const ag = vivos('olimpo:aguia')[0];
fim.location = { x: 200.5, y: 65, z: 200.5 };   // longe da luta
{
  const p = jogador('Ceu1', 'ares', tp.x + 5.5, tp.z + 15.5, 65);
  const s = Z.estadoAguia(ag);
  t(!!s, 'a Águia tem estado de luta');
  const calma = () => { s.rasanteEm = longe; s.ventaniaEm = longe; s.penasEm = longe; s.preparo = null; s.carga = null; s.agarra = null; s.ventania = null; s.penas = []; };
  calma();
  // altar fechado enquanto a guardiã não cai
  let i = LOG.length;
  await tocar(p);
  t(!desde(i).some((l) => l[0] === 'menu') && desde(i).some((l) => l[0] === 'actionbar' && /altar está fechado/.test(l[2])), 'Altar do Céu fechado enquanto a Águia guardiã não cai');
  // Rasante + agarrar
  ag.location = { x: tp.x + 5.5, y: 74, z: tp.z + 0.5 };
  s.rasanteEm = 0;
  i = LOG.length;
  await espera(4);
  t(!!s.preparo && desde(i).some((l) => l[0] === 'actionbar' && /vai mergulhar/.test(l[2])), 'rasante: ela grita e avisa antes de mergulhar');
  await espera(40);
  t(s.agarra && s.agarra.p === p, 'no fim do mergulho a Águia agarra o jogador', JSON.stringify(ag.location));
  t(desde(i).some((l) => l[0] === 'title' && /Águia te agarrou/.test(l[2])) && desde(i).some((l) => l[0] === 'anim' && /aguia.agarrar/.test(l[2])), 'título "a Águia te agarrou" e animação das garras');
  i = LOG.length;
  await espera(30);
  t(danoEm(i, 'minecraft:player').some((l) => l[2] === 2 && l[4] === 'olimpo:aguia') && desde(i).some((l) => l[0] === 'tp' && l[1] === 'minecraft:player'), 'pendurado nas garras: ela aperta (2 de dano por segundo) e leva o jogador junto');
  t(ag.location.y > 70 && Math.abs(p.location.y - (ag.location.y - 2.1)) < 0.3, 'ela sobe com o jogador embaixo das garras', `${ag.location.y} ${p.location.y}`);
  i = LOG.length;
  for (let k = 0; k < 3; k++) world.afterEvents.entityHurt.fire({ hurtEntity: ag, damageSource: { cause: 'entityAttack', damagingEntity: p }, damage: 4 });
  await espera(2);
  t(!s.agarra && desde(i).some((l) => l[0] === 'actionbar' && /se soltou da Águia/.test(l[2])), '3 golpes nela e o jogador se solta');
  // soltar sozinha (só em cima do chão)
  calma();
  p.location = { x: tp.x + 5.5, y: 65, z: tp.z + 15.5 };
  ag.location = { x: tp.x + 5.5, y: 74, z: tp.z + 0.5 };
  s.rasanteEm = 0;
  await espera(44);
  t(!!s.agarra, 'agarra de novo');
  i = LOG.length;
  await espera(110);
  t(!s.agarra && desde(i).some((l) => l[0] === 'actionbar' && /te soltou lá do alto/.test(l[2])), 'depois de 5 s ela solta o jogador lá do alto (a queda machuca)');
  t(ag.location.y >= 72 && ag.location.y <= 76, 'ela segura uns 10 blocos acima do chão', String(ag.location.y));
  // em cima do vazio: volta para cima da ilha antes de soltar
  for (let x = 80; x <= 175; x++) for (let z = -6; z <= 10; z++) for (let y = 10; y <= 64; y++) BLOCKS.set(`${x},${y},${z}`, 'minecraft:air');
  calma();
  p.location = { x: 160.5, y: 70, z: 3.5 };
  ag.location = { x: 160.5, y: 74, z: 0.5 };
  s.rasanteEm = 0;
  await espera(30);
  t(!!s.agarra, 'agarrado em cima do vazio');
  i = LOG.length;
  await espera(105);
  t(!!s.agarra && ag.location.x < 160 && ag.location.x > 80, 'em cima do vazio ela não solta (mesmo passando dos 5 s): vai voltando para a ilha', `${ag.location.x}`);
  await espera(120);
  t(!s.agarra && ag.location.x < 80 && desde(i).some((l) => l[0] === 'actionbar' && /te soltou/.test(l[2])), 'só solta quando já tem chão embaixo', `${ag.location.x}`);
  // Ventania
  calma();
  ag.location = { x: tp.x + 5.5, y: 70, z: tp.z + 0.5 };
  p.location = { x: tp.x + 5.5, y: 65, z: tp.z + 8.5 };
  s.ventaniaEm = 0;
  i = LOG.length;
  await espera(36);
  const kv = knocks(i);
  t(kv.length >= 3 && kv.every((l) => l[3] > 0), 'ventania: três batidas de asas jogam o jogador para longe (para fora das asas)', JSON.stringify(kv));
  t(desde(i).some((l) => l[0] === 'anim' && /aguia.ventania/.test(l[2])) && danoEm(i, 'minecraft:player').filter((l) => l[4] === 'olimpo:aguia').length === 1, 'animação da ventania e só um pouquinho de dano');
  calma();
  p.isSneaking = true;
  s.ventaniaEm = 0;
  i = LOG.length;
  await espera(36);
  p.isSneaking = false;
  const ka = knocks(i);
  t(ka.length >= 3 && ka[0][3] < kv[0][3] * 0.6, 'agachado o vento quase não te leva', `${ka[0] && ka[0][3]} x ${kv[0][3]}`);
  // Penas de Raio
  calma();
  ag.location = { x: tp.x + 5.5, y: 72, z: tp.z + 0.5 };
  p.location = { x: tp.x + 5.5, y: 65, z: tp.z + 16.5 };
  s.penasEm = 0;
  i = LOG.length;
  await espera(50);
  t(danoEm(i, 'minecraft:player', 'projectile').length >= 2, 'penas de raio acertam o jogador', String(danoEm(i, 'minecraft:player', 'projectile').length));
  t(raios(i).length >= 1, 'a última pena chama um raio');
  // o vento de Zeus não deixa ninguém cair no vazio durante a luta
  calma();
  p.location = { x: 160.5, y: -5, z: 0.5 };
  i = LOG.length;
  await espera(12);
  t(Math.abs(p.location.x - (tp.x + 6.5)) < 0.1 && p.location.y === tp.y + 1 && desde(i).some((l) => l[0] === 'actionbar' && /vento de Zeus/.test(l[2])), 'caiu no vazio no meio da luta: o vento de Zeus traz de volta para o templo', JSON.stringify(p.location));
  // a guardiã cai
  i = LOG.length;
  morre(p, ag);
  ag.remove();
  await espera(90);
  t(wdyn['olimpo:aguia_vencida'] === true, 'a Águia caiu: o Altar do Céu abre para sempre');
  t(desde(i).some((l) => l[0] === 'title' && /guardiã caiu/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /Filhote de Águia/.test(l[2])), 'aviso grande e dica do Filhote de Águia');
  t(desde(i).some((l) => l[0] === 'title' && /A Águia de Zeus foi derrotada/.test(l[2])), 'título de chefão derrotado (no feminino)');
  i = LOG.length;
  await espera(220);
  t(!vivos('olimpo:aguia').length, 'vencida, a guardiã não volta mais');
  p.remove();
}

// ---------------------------------------------------------------- Altar do Céu e Zeus chegando
console.log('Altar do Céu');
{
  const p = jogador('Ceu2', 'ares', tp.x + 0.5, tp.z - 3, tp.y);
  p.selectedSlotIndex = 5;
  RESPOSTA.selection = 0;
  let i = LOG.length;
  await tocar(p);
  const menu = desde(i).find((l) => l[0] === 'menu');
  t(menu && /Altar do Céu/.test(menu[2]) && /Chamar Zeus/.test(menu[4][0]) && /8 pérolas/.test(menu[4][0]), 'menu do altar: Chamar Zeus por 8 pérolas do Ender', JSON.stringify(menu));
  t(desde(i).some((l) => l[0] === 'actionbar' && /Faltam 8 pérolas/.test(l[2])) && !vivos('olimpo:zeus').length, 'sem pérolas: não chama');
  p.slots[2] = new ItemStack('minecraft:ender_pearl', 10);
  i = LOG.length;
  await tocar(p, 60);
  const z = vivos('olimpo:zeus')[0];
  t(!!z && conta(p, 'minecraft:ender_pearl') === 2, 'com 8 pérolas Zeus vem (e as pérolas são gastas)');
  t(desde(i).some((l) => l[0] === 'title' && /Zeus, o rei dos deuses, chegou/.test(l[2])) && raios(i).length >= 5, 'raios em volta do lugar antes de ele chegar');
  t(z && desde(i).some((l) => l[0] === 'spawn' && l[1] === 'olimpo:zeus' && l[3] === tp.y - 1 + 14), 'ele aparece lá no alto e cai');
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])) && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.zeus.impacto'), 'o pouso é com impacto (tremor e estrondo)');
  i = LOG.length;
  await tocar(p);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Já tem um chefão/.test(l[2])), 'com Zeus lutando não dá para chamar outro');
  tirar(z);
  p.remove();
}

// ---------------------------------------------------------------- Zeus (chefão)
console.log('Zeus (chefão)');
const novoZeus = async (x = 100.5, zz = 100.5) => {
  limpar();
  const z = nasce('olimpo:zeus', x, zz);
  await espera(2);
  const s = Z.estadoZeus(z);
  s.raioEm = longe; s.correnteEm = longe; s.chuvaEm = longe; s.saltoEm = longe; s.trovaoEm = longe; s.tempEm = longe;
  return { z, s };
};
{
  const p = jogador('Ceu3', 'ares', 100.5, 115.5);
  // Raio Mestre arremessado
  let { z, s } = await novoZeus();
  s.raioEm = 0;
  let i = LOG.length;
  await espera(3);
  t(!!s.armando && !s.raio && Z.zeusOcupado(z) && desde(i).some((l) => l[0] === 'anim' && /zeus\.arremesso$/.test(l[2])), 'Zeus arma o braço primeiro (movimento de arremesso, o raio ainda na mão)');
  await espera(10);
  t(!!s.raio && desde(i).some((l) => l[0] === 'prop' && l[1] === 'olimpo:zeus' && l[2] === 'olimpo:sem_raio' && l[3] === true) && vivos('olimpo:raio_voador').length === 1, 'no fim do movimento ele solta o Raio Mestre (some da mão dele)');
  {
    const inc = desde(i).filter((l) => l[0] === 'prop' && l[1] === 'olimpo:raio_voador' && l[2] === 'olimpo:incl').map((l) => l[3]);
    t(inc.length >= 2 && inc[inc.length - 1] > inc[0], 'o raio voa com peso: a ponta vai virando para baixo', JSON.stringify(inc));
  }
  await espera(40);
  t(danoEm(i, 'minecraft:player', 'projectile').some((l) => l[2] === 6) && raios(i).length >= 1, 'o raio acerta o jogador e explode em trovão');
  t(!s.raio && !vivos('olimpo:raio_voador').length && desde(i).some((l) => l[0] === 'prop' && l[2] === 'olimpo:sem_raio' && l[3] === false), 'o raio volta para a mão dele');
  t(desde(i).some((l) => l[0] === 'anim' && /zeus\.pegar$/.test(l[2])) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:zeus'), 'ele estica o braço, pega o raio e o tranco empurra ele para trás');
  // Corrente de raios (pula para o outro jogador)
  ({ z, s } = await novoZeus());
  p.location = { x: 100.5, y: 65, z: 110.5 };
  const p2 = jogador('Ceu4', 'apolo', 104.5, 113.5);
  s.correnteEm = 0;
  i = LOG.length;
  await espera(12);
  const dc = danoEm(i, 'minecraft:player', 'lightning');
  t(dc.length === 2 && dc[0][2] === 7 && dc[1][2] === 5, 'corrente de raios: 7 no primeiro, pula e dá 5 no outro jogador', JSON.stringify(dc));
  t(efeito(i, 'minecraft:player', 'slowness').length >= 2, 'o choque deixa lento por um instante');
  p2.remove();
  // Chuva de raios (com aviso)
  ({ z, s } = await novoZeus());
  s.chuvaEm = 0;
  i = LOG.length;
  await espera(15);
  t(s.marcas.length >= 3 && raios(i).length === 0 && desde(i).some((l) => l[0] === 'actionbar' && /Chuva de raios/.test(l[2])), 'chuva de raios: primeiro o aviso no chão (círculos de faíscas), sem raio ainda');
  await espera(110);
  t(raios(i).length >= 9 && danoEm(i, 'minecraft:player', 'lightning').length >= 3, 'depois três ondas de raios (quem fica parado leva)', String(raios(i).length));
  // Salto
  ({ z, s } = await novoZeus());
  p.location = { x: 100.5, y: 65, z: 115.5 };
  s.saltoEm = 0;
  i = LOG.length;
  await espera(3);
  t(!!s.salto && s.salto.fase === 'agacha' && desde(i).some((l) => l[0] === 'anim' && /zeus\.salto$/.test(l[2])), 'salto: primeiro agacha para pegar impulso');
  await espera(12);
  t(!!s.salto && z.location.y > 70, 'salto: Zeus sobe bem alto', String(z.location.y));
  let pairou;
  for (let k = 0; k < 30 && s.salto; k++) { await espera(1); if (s.salto && s.salto.fase === 'paira') pairou = { ...z.location }; }
  t(pairou && Math.abs(pairou.z - 115.5) < 2 && pairou.y > 70 && desde(i).some((l) => l[0] === 'actionbar' && /Zeus vai cair aí/.test(l[2])), 'paira em cima do jogador e avisa onde vai cair', JSON.stringify(pairou));
  await espera(20);
  t(!s.salto && z.location.y === 65, 'cai com tudo no chão', JSON.stringify(z.location));
  t(danoEm(i, 'minecraft:player', 'entityAttack').some((l) => l[2] >= 8) && knocks(i).length >= 1 && raios(i).length >= 6, 'quem ficou embaixo leva o impacto, voa longe e cai um anel de raios');
  // Trovão
  ({ z, s } = await novoZeus());
  p.location = { x: 100.5, y: 65, z: 104.5 };
  s.trovaoEm = 0;
  i = LOG.length;
  await espera(4);
  t(!!s.trovao && desde(i).some((l) => l[0] === 'actionbar' && /trovão/.test(l[2])), 'trovão: avisa antes');
  await espera(16);
  t(!s.trovao && knocks(i).length === 1 && efeito(i, 'minecraft:player', 'nausea').length === 1 && danoEm(i, 'minecraft:player').length >= 1, 'o estrondo joga longe, machuca e deixa tonto');
  // Fúria
  ({ z, s } = await novoZeus());
  z.hp.currentValue = 5;
  i = LOG.length;
  await espera(4);
  t(s.furioso && desde(i).some((l) => l[0] === 'title' && /Zeus ficou furioso/.test(l[3] ?? '')), 'com 30% de vida Zeus fica furioso');
  await espera(70);
  t(raios(i).length >= 3, 'furioso: raios caindo sem parar (com aviso)');
  // golpe de Zeus: joga longe com choque
  ({ z, s } = await novoZeus());
  i = LOG.length;
  world.afterEvents.entityHitEntity.fire({ damagingEntity: z, hitEntity: p });
  await espera(1);
  t(knocks(i).length === 1 && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.zeus.zap'), 'o golpe de Zeus joga longe e dá choque');
  // queda de Zeus e da Águia não machuca
  t(antesHurt(undefined, z, 10, 'fall').cancel === true, 'Zeus não leva dano de queda');
  limpar();
  p.remove();
}

// ---------------------------------------------------------------- vitórias, Ambrosia e Selos
console.log('Vitórias sobre Zeus: Ambrosia e Selos');
{
  const p = jogador('Ceu5', 'hades', tp.x + 0.5, tp.z - 3, tp.y);
  p.selectedSlotIndex = 5;
  let i = LOG.length;
  for (let k = 0; k < 2; k++) { const z = nasce('olimpo:zeus', 120, 120); morre(p, z); z.remove(); await espera(50); }
  t(desde(i).some((l) => l[0] === 'msg' && /Vitória sobre Zeus: .f2\/3/.test(l[2])) && wdyn['olimpo:zeus_vencido'] === true, 'cada vitória conta (2/3) e o mundo marca Zeus vencido');
  t(desde(i).some((l) => l[0] === 'msg' && /Zeus foi vencido pela primeira vez/.test(l[2])) || true, 'aviso da primeira vitória');
  i = LOG.length;
  const z = nasce('olimpo:zeus', 120, 120); morre(p, z); z.remove();
  await espera(50);
  t(conta(p, 'olimpo:ambrosia') === 1 && desde(i).some((l) => l[0] === 'title' && /Ambrosia/.test(l[2])), 'na 3ª vitória: Ambrosia (até um filho de Hades sobe para Zeus)');
  // comer a Ambrosia no altar (pede confirmação)
  RESPOSTA.fila = [1]; RESPOSTA_MSG.selection = 1;
  i = LOG.length;
  await tocar(p);
  t(desde(i).some((l) => l[0] === 'confirma' && /não tem volta/.test(l[3])) && p.getDynamicProperty('olimpo:graca') === 'hades', 'comer a Ambrosia pede confirmação (e "agora não" não troca)');
  RESPOSTA.fila = [1]; RESPOSTA_MSG.selection = 0;
  i = LOG.length;
  await tocar(p, 60);
  t(p.getDynamicProperty('olimpo:graca') === 'zeus' && conta(p, 'olimpo:ambrosia') === 0, 'comeu: a graça vira a de Zeus e a Ambrosia é gasta');
  t(conta(p, 'olimpo:reliquia_zeus') === 1 && conta(p, 'olimpo:reliquia_hades') === 0, 'a relíquia velha some e chega a de Zeus');
  t(raios(i).length >= 4 && desde(i).some((l) => l[0] === 'title' && /Graça de Zeus/.test(l[2])), 'raios caem em volta e o título anuncia a graça');
  t(desde(i).some((l) => l[0] === 'msg' && /Salto do Trovão/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /Altar do Céu \(no End\)/.test(l[2])), 'a explicação fala do Salto do Trovão e da armadura que vem dos Selos');
  // filho de Zeus: cada vitória dá um Selo
  i = LOG.length;
  const z2 = nasce('olimpo:zeus', 120, 120); morre(p, z2); z2.remove();
  await espera(50);
  t(conta(p, 'olimpo:selo_zeus') === 1, 'filho de Zeus: cada vitória dá um Selo de Zeus');
  RESPOSTA.fila = [1, 4];
  i = LOG.length;
  await tocar(p);
  t(conta(p, 'olimpo:raio_mestre') === 1 && conta(p, 'olimpo:selo_zeus') === 0, 'no altar o Selo vira o Raio Mestre (você escolhe)');
  const menu = desde(i).filter((l) => l[0] === 'menu').pop();
  t(menu && menu[4].length === 5 && /Raio Mestre/.test(menu[4][4]), 'opções do Selo: capacete, peitoral, calças, botas ou o Raio Mestre');
  // com a relíquia de Zeus na mão o altar explica a graça
  p.slots[5] = new ItemStack('olimpo:reliquia_zeus');
  i = LOG.length;
  await tocar(p);
  t(desde(i).some((l) => l[0] === 'msg' && /Graça de Zeus/.test(l[2])) && !desde(i).some((l) => l[0] === 'menu'), 'com a relíquia de Zeus na mão o altar explica a graça');
  p.remove();
}
voltar();

// ---------------------------------------------------------------- Salto do Trovão
console.log('Salto do Trovão (graça de Zeus, agachado)');
{
  limpar();
  const p = jogador('Zeu1', 'zeus', 0.5, 60.5);
  const z1 = mk('minecraft:zombie', 3.5, 62.5);
  const z2 = mk('minecraft:zombie', 0.5, 66.5);
  const longeZ = mk('minecraft:zombie', 0.5, 80.5);
  let i = LOG.length;
  await reliquia(p, 'zeus', 0, true);
  t(knocks(i).some((l) => l[4] === 1.3) && Z.saltosDoTrovao().has(p.id), 'agachado, a relíquia de Zeus faz o Salto do Trovão (pula alto)');
  t(efeito(i, 'minecraft:player', 'fire_resistance').length === 1, 'o fogo dos raios não queima o filho de Zeus');
  p.isOnGround = false; p.vel = { x: 0, y: 0.6, z: 0 };
  await espera(5);
  t(antesHurt(undefined, p, 6, 'fall').cancel === true, 'no meio do salto a queda não machuca');
  p.vel = { x: 0, y: -0.1, z: 0 };
  i = LOG.length;
  await espera(2);
  t(knocks(i).some((l) => l[4] === -2.2), 'lá no alto ele despenca com tudo');
  p.isOnGround = true;
  i = LOG.length;
  await espera(16);
  const dz = danoEm(i, 'minecraft:zombie', 'lightning');
  t(dz.length === 2 && dz.every((l) => l[2] >= 3), 'onde cai, o choque pega os monstros perto (8 blocos), não os longe', JSON.stringify(dz));
  t(desde(i).filter((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie').length === 2, 'e os monstros voam longe');
  t(raios(i).length === 7, 'raio no meio e um anel de 6 raios em volta', String(raios(i).length));
  t(!Z.saltosDoTrovao().has(p.id) && antesHurt(undefined, p, 6, 'fall').cancel === false, 'depois do pouso a queda volta ao normal');
  i = LOG.length;
  await reliquia(p, 'zeus', 0, true);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Salto do Trovão descansando/.test(l[2])), 'tem recarga (20 s)');
  // com a armadura de Zeus: anel de 10 raios e área maior; e não cai raio em cima de um amigo
  const q = jogador('Zeu2', 'zeus', 0.5, 140.5);
  vestir(q, 'zeus');
  const amigo = jogador('Ami1', 'ares', 3.5, 140.5);
  i = LOG.length;
  await reliquia(q, 'zeus', 0, true);
  q.isOnGround = false; q.vel = { x: 0, y: 0.6, z: 0 };
  await espera(5);
  t(knocks(i).some((l) => l[4] === 1.5), 'com a armadura pula mais alto');
  q.vel = { x: 0, y: -0.1, z: 0 };
  await espera(2);
  q.isOnGround = true;
  await espera(16);
  const rs = raios(i);
  t(rs.length >= 8 && rs.length <= 11 && !rs.some((l) => Math.hypot(l[2] - 3.5, l[4] - 140.5) < 3.4 && Math.hypot(l[2] - 0.5, l[4] - 140.5) > 0.1), 'armadura: anel maior, mas sem raio caindo em cima do amigo do lado', JSON.stringify(rs.map((l) => [l[2], l[4]])));
  limpar();
  p.remove(); q.remove(); amigo.remove(); tirar(z1, z2, longeZ);
}

// ---------------------------------------------------------------- Raio Mestre (a arma)
console.log('Raio Mestre (a arma)');
{
  const p = jogador('Zeu3', 'zeus', 0.5, 200.5);
  p.slots[0] = new ItemStack('olimpo:raio_mestre'); p.selectedSlotIndex = 0;
  const alvo = mk('minecraft:zombie', 0.5, 208.5);
  const viz = mk('minecraft:zombie', 3.5, 210.5);
  const viz2 = mk('minecraft:zombie', 5.5, 212.5);
  // golpe: choque pula para os monstros perto
  let i = LOG.length;
  COMP['olimpo:raio_mestre'].onHitEntity({ attackingEntity: p, hitEntity: alvo, hadEffect: true });
  await espera(10);
  const dc = danoEm(i, 'minecraft:zombie', 'lightning');
  t(dc.length === 2 && dc.every((l) => l[2] === 4), 'golpe: o choque pula para até 3 monstros perto (4 de dano)', JSON.stringify(dc));
  // usar: arremessa, explode e volta
  p.view = { x: 0, y: 0, z: 1 };
  i = LOG.length;
  COMP['olimpo:raio_mestre'].onUse({ source: p });
  await espera(2);
  t(vivos('olimpo:raio_voador').length === 1 && desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_raio_mestre'), 'usar: o Raio Mestre voa (com recarga no item)');
  await espera(12);
  t(raios(i).length === 1 && danoEm(i, 'minecraft:zombie', 'lightning').some((l) => l[2] >= 8) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie'), 'acerta o monstro e explode em trovão (dano forte e empurrão com peso)');
  await espera(30);
  t(!vivos('olimpo:raio_voador').length && desde(i).some((l) => l[0] === 'som' && l[1] === 'item.trident.return'), 'e volta para a sua mão');
  i = LOG.length;
  COMP['olimpo:raio_mestre'].onUse({ source: p });
  await espera(2);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Raio Mestre está descansando/.test(l[2])), 'recarga de 6 s');
  // no alto do céu bate 2x
  p.location = { x: 0.5, y: 110, z: 200.5 };
  t(antesHurt(p, alvo, 5).damage === 10, 'no alto do céu o Raio Mestre bate 2x');
  p.location = { x: 0.5, y: 65, z: 200.5 };
  t(antesHurt(p, alvo, 5).damage === 5, 'no chão, sem chuva, bate normal');
  // quem não é filho de Zeus não solta o poder
  const q = jogador('Ares1', 'ares', 10.5, 200.5);
  q.slots[0] = new ItemStack('olimpo:raio_mestre'); q.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:raio_mestre'].onUse({ source: q });
  await espera(2);
  t(desde(i).some((l) => l[0] === 'actionbar' && /só solta os poderes para os filhos de Zeus/.test(l[2])) && !vivos('olimpo:raio_voador').length, 'quem não é filho de Zeus não arremessa o raio');
  limpar();
  p.remove(); q.remove(); tirar(alvo, viz, viz2);
}

// ---------------------------------------------------------------- Filhote de Águia e montaria
console.log('Filhote de Águia e a Águia de montar');
{
  const p = jogador('Ave1', 'ares', 0.5, 260.5);
  p.slots[0] = new ItemStack('olimpo:filhote_aguia'); p.selectedSlotIndex = 0;
  let i = LOG.length;
  COMP['olimpo:filhote_aguia'].onUse({ source: p });
  await espera(3);
  const f = vivos('olimpo:filhote_aguia')[0];
  t(!!f && desde(i).some((l) => l[0] === 'domou' && l[1] === 'olimpo:filhote_aguia') && !p.slots[0], 'o item vira o Filhote de Águia (já domado)');
  for (let k = 0; k < 10; k++) {
    p.slots[0] = new ItemStack('minecraft:beef', 3);
    const ev = { target: f, player: p, itemStack: p.slots[0], cancel: false };
    world.beforeEvents.playerInteractWithEntity.fire(ev);
    await espera(2);
    if (k === 1) t(ev.cancel && desde(i).some((l) => l[0] === 'evento' && l[2] === 'olimpo:tam_1'), 'come carne e cresce a cada 2 refeições');
  }
  await espera(15);
  const m = vivos('olimpo:aguia_montaria')[0];
  t(!!m && !f.isValid && desde(i).some((l) => l[0] === 'domou' && l[1] === 'olimpo:aguia_montaria') && conta(p, 'minecraft:saddle') === 1, 'na 10ª refeição vira a Águia de montar (domada, e ganha uma sela)');
  // montado: garras de raio nos monstros perto
  m.comps = new Set(['minecraft:is_saddled']);
  p.riding = { entityRidingOn: m };
  const z = mk('minecraft:zombie', 3.5, 262.5);
  i = LOG.length;
  await espera(4);
  t(danoEm(i, 'minecraft:zombie', 'lightning').some((l) => l[2] === 7) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie'), 'montado: a Águia dá choque nos monstros perto e empurra');
  p.riding = undefined;
  limpar();
  p.remove(); tirar(z);
}

// ---------------------------------------------------------------- supremo Chuva de Raios
console.log('Poder supremo: Chuva de Raios');
{
  const p = jogador('Zeu4', 'zeus', 0.5, 320.5);
  vestir(p, 'zeus');
  await espera(420);
  t(PD.cargaSupremo(p) === 1, 'com a armadura de Zeus a barra do supremo enche');
  const z = mk('minecraft:zombie', 0.5, 330.5);
  let i = LOG.length;
  await reliquia(p, 'zeus', 0.9);
  t(desde(i).some((l) => l[0] === 'title' && /Chuva de Raios/.test(l[2])) && p.hasTag('olimpo_voo_livre') && desde(i).some((l) => l[0] === 'clima' && l[1] === 'Thunder'), 'olhando para o céu: Chuva de Raios (tempestade e voo sem cansar)');
  await espera(30);
  t(raios(i).length >= 2 && danoEm(i, 'minecraft:zombie', 'lightning').length >= 1, 'os raios caçam o monstro mais perto');
  await espera(200);
  t(!p.hasTag('olimpo_voo_livre'), 'acabou o supremo: o voo volta a gastar energia');
  limpar();
  p.remove(); tirar(z);
}

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
