// Testa a etapa 3 (mock): Templo de Poseidon no fundo do mar, Ceto (guardiã: enrolar, tinta, investida), Altar do Mar
// (fechado até vencer a Ceto, 16 fragmentos de prismarinho), Poseidon (cura na água, redemoinho, tridente que volta,
// onda de choque, terremoto, tritões, escudo de bolhas e fúria), vitórias -> Concha e Selos, ordem dos Três Grandes
// (Hades só depois de Poseidon), Prisão de Água, Tridente "Marés", Filhote de Ceto e o supremo Onda Devastadora.
import * as mc from '@minecraft/server';
import { RESPOSTA, RESPOSTA_MSG } from '@minecraft/server-ui';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, wdyn, BLOCKS, BIOMA } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const PD = await import('./poderes_deuses.js');
const P = await import('./poseidon.js');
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
const knocks = (i) => desde(i).filter((l) => l[0] === 'knock');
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

// ---------------------------------------------------------------- Templo no fundo do mar
console.log('Templo de Poseidon (fundo do mar)');
{
  // um oceano fundo: água de y=40 a 62, chão de pedra embaixo, ar em cima
  for (let x = -70; x <= 70; x++) for (let z = -70; z <= 70; z++) {
    for (let y = 40; y <= 62; y++) BLOCKS.set(`${x},${y},${z}`, 'minecraft:water');
    BLOCKS.set(`${x},63,${z}`, 'minecraft:air'); BLOCKS.set(`${x},64,${z}`, 'minecraft:air');
  }
  BIOMA.f = () => 'minecraft:plains';
  const p = jogador('Mar1', 'ares', 0.5, 0.5, 63);
  await espera(120);
  t(!wdyn['olimpo:templo_mar'], 'fora do oceano (bioma de planície) o templo não aparece');
  BIOMA.f = () => 'minecraft:deep_ocean';
  let i = LOG.length;
  await espera(130);
  const tp = wdyn['olimpo:templo_mar'] && JSON.parse(wdyn['olimpo:templo_mar']);
  t(!!tp, 'em cima do mar fundo: o Templo de Poseidon aparece', JSON.stringify(tp));
  if (tp) {
    const d = Math.hypot(tp.x - 0.5, tp.z - 0.5);
    t(d >= 14 && d <= 34 && tp.y === 40 + 2, 'no fundo do mar, a uns 16-32 blocos (altar 2 acima do piso)', JSON.stringify(tp) + ' d=' + d.toFixed(1));
    t(BLOCKS.get(`${tp.x},${tp.y},${tp.z}`) === 'olimpo:altar_mar', 'o Altar do Mar fica no meio');
    t(BLOCKS.get(`${tp.x},${tp.y + 5},${tp.z}`) === 'minecraft:conduit', 'conduíte pendurado em cima do altar');
    let moldura = 0;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) {
      const id = BLOCKS.get(`${tp.x + a},${tp.y + 5 + b},${tp.z + c}`);
      if (/prismarine/.test(id ?? '')) moldura++;
    }
    t(moldura >= 16 && moldura < 42, 'moldura do conduíte entre 16 e 41 blocos (ativo, mas sem atacar ninguém)', String(moldura));
    t(BLOCKS.get(`${tp.x + 1},${tp.y + 4},${tp.z + 1}`) === 'minecraft:water', 'o salão fica cheio de água (a luta é embaixo d\'água)');
    t(BLOCKS.get(`${tp.x - 9},${tp.y - 2},${tp.z - 9}`) === 'minecraft:soul_sand', 'areia das almas nos cantos (colunas de bolhas para subir)');
    t(BLOCKS.get(`${tp.x - 8},${tp.y + 3},${tp.z - 8}`) === 'minecraft:quartz_pillar', 'colunas de mármore gregas');
    t(BLOCKS.get(`${tp.x},${tp.y + 10},${tp.z - 8}`) === 'minecraft:smooth_quartz' && tp.y + 12 < 62, 'frontão grego embaixo da superfície do mar');
    t(desde(i).some((l) => l[0] === 'msg' && /Templo de Poseidon .*fundo do mar/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /16 fragmentos de prismarinho/.test(l[2])), 'avisa onde fica o templo e o preço do Altar do Mar');
    const cetos = vivos('olimpo:ceto');
    t(cetos.length === 1 && cetos[0].hasTag('olimpo_guarda_mar'), 'a Ceto acorda para guardar o templo');
    t(desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])), 'chão treme quando ela acorda');
  }
  const antes = wdyn['olimpo:templo_mar'];
  await espera(220);
  t(wdyn['olimpo:templo_mar'] === antes, 'só um templo por mundo');
  i = LOG.length;
  limpar();
  await espera(800);
  t(vivos('olimpo:ceto').length === 1, 'a guardiã volta se sumir (enquanto não for vencida)');
  limpar();
  p.remove();
  BLOCKS.clear();
  BIOMA.f = () => 'minecraft:plains';
}

// ---------------------------------------------------------------- Altar do Mar e a ordem dos Três Grandes
console.log('Altar do Mar e a ordem dos Três Grandes');
const tp = JSON.parse(wdyn['olimpo:templo_mar'] ?? '{"x":0,"y":66,"z":20}');
const altar = { x: tp.x, y: tp.y, z: tp.z, typeId: 'olimpo:altar_mar', dimension: dim, center: () => ({ x: tp.x + 0.5, y: tp.y + 0.5, z: tp.z + 0.5 }) };
BLOCKS.set(`${tp.x},${tp.y},${tp.z}`, 'olimpo:altar_mar');
const tocar = async (q) => { COMP['olimpo:altar_mar'].onPlayerInteract({ player: q, block: altar }); await espera(15); };
{
  const p = jogador('Mar2', 'ares', tp.x + 0.5, tp.z - 3, tp.y);
  p.selectedSlotIndex = 5;
  let i = LOG.length;
  await tocar(p);
  t(!desde(i).some((l) => l[0] === 'menu') && desde(i).some((l) => l[0] === 'actionbar' && /altar está fechado/.test(l[2])), 'Altar do Mar fechado enquanto a Ceto guardiã não cai');
  // Hades: fechado até alguém vencer Poseidon
  wdyn['olimpo:cerbero_vencido'] = true;
  const altarH = { x: 0, y: 66, z: 40, typeId: 'olimpo:altar_submundo', dimension: dim, center: () => ({ x: 0.5, y: 66.5, z: 40.5 }) };
  BLOCKS.set('0,66,40', 'olimpo:altar_submundo');
  for (let k = 0; k < 4; k++) p.slots[10 + k] = new ItemStack('minecraft:gold_ingot', 16);
  RESPOSTA.selection = 0;
  i = LOG.length;
  COMP['olimpo:altar_submundo'].onPlayerInteract({ player: p, block: altarH });
  await espera(80);
  const menuH = desde(i).find((l) => l[0] === 'menu');
  t(menuH && /primeiro alguém tem que vencer Poseidon/.test(menuH[4][0]), 'Altar do Submundo: o botão de Hades avisa que falta vencer Poseidon', JSON.stringify(menuH && menuH[4]));
  t(desde(i).some((l) => l[0] === 'msg' && /Hades só aceita ser chamado depois que alguém vencer/.test(l[2]) && /fundo do mar/.test(l[2])) && !vivos('olimpo:hades').length && conta(p, 'minecraft:gold_ingot') === 64, 'Hades não vem (e o ouro não é gasto) antes de alguém vencer Poseidon; diz onde fica o templo');
  // a Ceto cai
  i = LOG.length;
  const c = nasce('olimpo:ceto', tp.x, tp.z - 6, tp.y);
  morre(p, c);
  c.remove();
  await espera(90);
  t(wdyn['olimpo:ceto_vencida'] === true, 'a Ceto caiu: o Altar do Mar abre para sempre');
  t(desde(i).some((l) => l[0] === 'title' && /guardiã caiu/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /Filhote de Ceto/.test(l[2])), 'aviso grande e dica do Filhote de Ceto');
  t(desde(i).some((l) => l[0] === 'title' && /A Ceto foi derrotada/.test(l[2])), 'título de chefão derrotado (no feminino)');
  // sem fragmentos
  RESPOSTA.selection = 0;
  i = LOG.length;
  await tocar(p);
  const menu = desde(i).find((l) => l[0] === 'menu');
  t(menu && /Altar do Mar/.test(menu[2]) && /Chamar Poseidon/.test(menu[4][0]) && /16 fragmentos/.test(menu[4][0]), 'menu do altar: Chamar Poseidon por 16 fragmentos de prismarinho', JSON.stringify(menu));
  t(desde(i).some((l) => l[0] === 'actionbar' && /Faltam 16 fragmentos/.test(l[2])) && !vivos('olimpo:poseidon').length, 'sem fragmentos: não chama');
  p.slots[2] = new ItemStack('minecraft:prismarine_shard', 10); p.slots[3] = new ItemStack('minecraft:prismarine_shard', 10);
  i = LOG.length;
  await tocar(p);
  await espera(70);
  t(conta(p, 'minecraft:prismarine_shard') === 4, 'gastou 16 fragmentos (sobraram 4)', String(conta(p, 'minecraft:prismarine_shard')));
  const bs = vivos('olimpo:poseidon');
  t(bs.length === 1, 'Poseidon sobe do fundo do mar');
  t(desde(i).some((l) => l[0] === 'title' && /Poseidon, o deus dos mares, chegou/.test(l[2])) && desde(i).filter((l) => l[0] === 'cmd' && /camerashake/.test(l[1])).length >= 2, 'aviso e tremor enquanto o redemoinho traz Poseidon');
  t(!desde(i).some((l) => l[0] === 'spawn' && l[1] === 'minecraft:lightning_bolt'), 'sem raio: quem manda aqui é o mar');
  await espera(40);
  t(desde(i).some((l) => l[0] === 'title' && /Poseidon.*Quem ousa|Poseidon.*mar inteiro/.test(l[3])), 'Poseidon fala quando chega');
  i = LOG.length;
  await tocar(p);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Já tem um chefão/.test(l[2])) && vivos('olimpo:poseidon').length === 1, 'com Poseidon lutando, não chama outro');
  limpar();
  p.remove();
}

// ---------------------------------------------------------------- Ceto
console.log('Ceto: enrolar, tinta e investida');
{
  const b = nasce('olimpo:ceto', 0.5, 0.5);
  b.view = { x: 0, y: 0, z: 1 };
  const p = jogador('Mar3', 'ares', 0.5, 3.5);
  await espera(4);
  const s = P.estadoCeto(b);
  s.enrolar = 0; s.tinta = 1e9; s.investida = 1e9;
  let i = LOG.length;
  await espera(4);
  t(desde(i).some((l) => l[0] === 'anim' && l[1] === 'olimpo:ceto' && l[2] === 'animation.olimpo.ceto.enrolar'), 'perto dela: a Ceto se enrola (animação)');
  t(desde(i).some((l) => l[0] === 'title' && /te enrolou/.test(l[2])) && P.poseidonOcupado(b), 'aviso: bata 3 vezes para se soltar (e o combate novo espera)');
  await espera(20);
  const presa = desde(i).filter((l) => l[0] === 'tp' && l[1] === 'minecraft:player');
  t(presa.length >= 5 && presa.every((l) => Math.abs(l[4] - (0.5 - 2.2)) < 0.3), 'o jogador fica preso no meio das voltas da serpente', JSON.stringify(presa.slice(-2)));
  t(danoEm(i, 'minecraft:player').length >= 1, 'o aperto machuca');
  for (let k = 0; k < 3; k++) world.afterEvents.entityHurt.fire({ hurtEntity: b, damageSource: { cause: 'entityAttack', damagingEntity: p }, damage: 4 });
  i = LOG.length;
  await espera(4);
  t(!s.prende && knocks(i).some((l) => l[1] === 'minecraft:player'), '3 golpes nela: o jogador se solta e sai voando');
  t(desde(i).some((l) => l[0] === 'actionbar' && /se soltou/.test(l[2])) && efeito(i, 'olimpo:ceto', 'slowness').length === 1, 'ela fica lenta depois de soltar');
  // sem golpes: solta sozinha depois de 3 s
  s.enrolar = 0;
  p.location = { x: 0.5, y: 65, z: 3.5 };
  await espera(4);
  i = LOG.length;
  await espera(64);
  t(!s.prende && knocks(i).some((l) => l[1] === 'minecraft:player'), 'sem golpes, ela aperta 3 s e joga o jogador longe');
  // tinta
  p.location = { x: 0.5, y: 65, z: 8.5 };
  s.enrolar = 1e9; s.tinta = 0;
  i = LOG.length;
  await espera(12);
  t(efeito(i, 'minecraft:player', 'blindness').some((l) => l[3] === 80), 'jato de tinta: cegueira por 4 s em quem está na frente');
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.ceto.tinta'), 'som do jato de tinta');
  const lado = jogador('Mar3b', 'ares', 8.5, 0.5);
  s.tinta = 0;
  i = LOG.length;
  await espera(12);
  t(efeito(i, 'minecraft:player', 'blindness').length === 1, 'quem está do lado não leva tinta');
  lado.remove();
  // investida
  p.location = { x: 0.5, y: 65, z: 16.5 };
  s.tinta = 1e9; s.investida = 0;
  const z = mk('minecraft:zombie', 0.5, 9);
  i = LOG.length;
  await espera(60);
  const passos = desde(i).filter((l) => l[0] === 'tp' && l[1] === 'olimpo:ceto');
  t(desde(i).some((l) => l[0] === 'actionbar' && /Ceto vai avançar/.test(l[2])) && passos.length >= 5, 'investida: avisa e dispara pela água em linha reta', String(passos.length));
  t(danoEm(i, 'minecraft:player').some((l) => l[2] === 10) && knocks(i).some((l) => l[1] === 'minecraft:player' && l[4] >= 0.5), 'o jogador no caminho leva 10 e é jogado para o alto');
  t(danoEm(i, 'minecraft:zombie').some((l) => l[2] === 8) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie'), 'quem estiver no caminho é atropelado também');
  // mordida
  i = LOG.length;
  world.afterEvents.entityHitEntity.fire({ damagingEntity: b, hitEntity: p });
  t(desde(i).some((l) => l[0] === 'anim' && l[2] === 'animation.olimpo.ceto.golpe') && knocks(i).length === 1, 'mordida: bote com a cabeça e empurrão');
  limpar();
  p.remove();
}

// ---------------------------------------------------------------- Poseidon
console.log('Poseidon (chefão)');
{
  const b = nasce('olimpo:poseidon', 0.5, 0.5);
  b.hp = { currentValue: 700, effectiveMax: 700, setCurrentValue(v) { this.currentValue = v; } };
  b.view = { x: 0, y: 0, z: 1 };
  const p = jogador('Mar4', 'ares', 0.5, 10.5);
  const filho = jogador('Mar4b', 'poseidon', 10.5, 0.5);
  await espera(4);
  const s = P.estadoPoseidon(b);
  const parar = () => { s.red = s.tri = s.onda = s.terra = s.tritoes = 1e9; };
  parar();
  // cura na água
  b.hp.currentValue = 600;
  b.isInWater = true;
  await espera(60);
  t(b.hp.currentValue > 600, 'na água Poseidon se cura devagar', String(b.hp.currentValue));
  b.isInWater = false;
  // redemoinho
  s.red = 0;
  let i = LOG.length;
  await espera(30);
  const puxa = knocks(i).filter((l) => l[1] === 'minecraft:player');
  t(s.redemoinho && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.poseidon.redemoinho'), 'redemoinho: som do mar girando');
  t(puxa.length >= 10, 'puxa os jogadores de novo e de novo (correnteza)', String(puxa.length));
  const doP = puxa.filter((l) => Math.abs(l[3]) > Math.abs(l[2]) && l[3] < 0);   // o jogador de Ares está ao norte (+z): puxado para -z
  t(doP.length >= 1 && puxa.some((l) => Math.abs(l[2]) > 0.05 && Math.abs(l[3]) > 0.05), 'puxa em espiral (para dentro e girando)', JSON.stringify(puxa.slice(0, 3)));
  const fP = Math.max(...puxa.filter((l) => l[3] < -0.05 && Math.abs(l[2]) < Math.abs(l[3]) * 1.2).map((l) => Math.hypot(l[2], l[3])));
  const fF = Math.max(...puxa.filter((l) => l[2] < -0.05 && Math.abs(l[3]) < Math.abs(l[2]) * 1.2).map((l) => Math.hypot(l[2], l[3])));
  t(fF < fP, 'o filho de Poseidon aguenta melhor a correnteza', `${fP.toFixed(2)} x ${fF.toFixed(2)}`);
  await espera(50);
  t(!s.redemoinho, 'o redemoinho acaba sozinho');
  // tridente
  parar(); s.tri = 0;
  p.location = { x: 0.5, y: 65, z: 12.5 };
  filho.location = { x: 40, y: 65, z: 40 };
  i = LOG.length;
  await espera(3);
  t(!!s.armando && !vivos('olimpo:tridente_voador').length && P.poseidonOcupado(b) && desde(i).some((l) => l[0] === 'anim' && /poseidon\.arremesso$/.test(l[2])), 'ele arma o braço como quem joga um dardo (o tridente ainda na mão)');
  await espera(10);
  t(vivos('olimpo:tridente_voador').length === 1 && b.props['olimpo:sem_tridente'] === true, 'no fim do movimento ele solta o tridente (some da mão dele)');
  await espera(20);
  t(danoEm(i, 'minecraft:player', 'projectile').some((l) => l[2] === 8) && efeito(i, 'minecraft:player', 'slowness').length >= 1, 'o tridente voa e acerta (8 de dano e lentidão)');
  await espera(30);
  t(!vivos('olimpo:tridente_voador').length && b.props['olimpo:sem_tridente'] === false, 'o tridente volta para a mão dele');
  t(desde(i).some((l) => l[0] === 'anim' && /poseidon\.pegar$/.test(l[2])) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:poseidon'), 'ele estica o braço, pega o tridente e o tranco empurra ele para trás');
  t(desde(i).some((l) => l[0] === 'prop' && l[1] === 'olimpo:tridente_voador' && l[2] === 'olimpo:incl'), 'o tridente voa apontando para onde vai (inclina com o peso)');
  t(desde(i).filter((l) => l[0] === 'tp' && l[1] === 'olimpo:tridente_voador').length >= 8, 'o tridente voa de verdade (passo a passo)');
  // onda de choque
  parar(); s.onda = 0;
  p.location = { x: 0.5, y: 65, z: 5.5 };
  const pulou = jogador('Mar4c', 'ares', 5.5, 0.5, 67);
  i = LOG.length;
  await espera(6);
  t(!danoEm(i, 'minecraft:player').length && desde(i).some((l) => l[0] === 'anim' && /poseidon\.onda$/.test(l[2])), 'onda de choque: primeiro ele ergue o tridente (a onda ainda não saiu)');
  await espera(20);
  t(danoEm(i, 'minecraft:player').filter((l) => l[2] === 6).length === 1, 'onda de choque: quem está no chão leva 6 (quem pulou passa por cima)', JSON.stringify(danoEm(i, 'minecraft:player')));
  t(knocks(i).some((l) => l[1] === 'minecraft:player' && l[3] > 1), 'e é jogado para fora');
  pulou.remove();
  // terremoto
  parar(); s.terra = 0;
  i = LOG.length;
  await espera(50);
  t(desde(i).some((l) => l[0] === 'cmd' && /camerashake add @s 0.45 3/.test(l[1])) && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.poseidon.terremoto'), 'terremoto: o templo treme');
  t(danoEm(i, 'minecraft:player', 'fallingBlock').length >= 1, 'pedra caiu em quem ficou parado');
  t(!desde(i).some((l) => l[0] === 'bloco' || (l[0] === 'encher')), 'o templo não quebra (só efeito)');
  // tritões
  await espera(20);   // o terremoto termina
  parar(); s.tritoes = 0;
  i = LOG.length;
  await espera(22);
  const tritoes = vivos('olimpo:tritao').filter((e) => e.hasTag('olimpo_servo_poseidon'));
  t(tritoes.length === 2 && desde(i).some((l) => l[0] === 'som' && l[1] === 'mob.olimpo.poseidon.concha'), 'ele sopra a concha e 2 tritões saem do fundo');
  t(desde(i).filter((l) => l[0] === 'impulso' && l[1] === 'olimpo:tritao' && l[3] > 0).length === 2, 'os tritões saem do fundo com tranco');
  // escudo de bolhas
  parar();
  b.hp.currentValue = 200;
  i = LOG.length;
  await espera(4);
  const bolha = vivos('olimpo:bolha')[0];
  t(!!bolha && bolha.props['olimpo:tam'] > 3, 'com 30% de vida: escudo de bolhas em volta dele');
  const ev = antesHurt(p, b, 10);
  t(ev.cancel === true, 'no escudo os golpes escorregam');
  await espera(2);
  t(knocks(i).some((l) => l[1] === 'minecraft:player'), 'quem bate é empurrado para trás');
  await espera(100);
  t(!bolha.isValid && b.getDynamicProperty('olimpo:furia') === true && s.furioso, 'a bolha estoura e Poseidon fica furioso');
  t(antesHurt(p, b, 10).cancel === false, 'depois do escudo, os golpes voltam a pegar');
  t(desde(i).some((l) => l[0] === 'title' && /Poseidon ficou furioso/.test(l[3])), 'aviso da fúria');
  // morte: vitória, tritões somem, Poseidon vencido
  i = LOG.length;
  delete wdyn['olimpo:poseidon_vencido'];
  morre(p, b);
  await espera(110);
  t(wdyn['olimpo:poseidon_vencido'] === true, 'Poseidon vencido: o mundo guarda (Hades libera)');
  t(!vivos('olimpo:tritao').length, 'os tritões somem quando ele cai');
  t(desde(i).some((l) => l[0] === 'msg' && /Agora .*Hades.* aceita/.test(l[2])), 'avisa que Hades agora aceita ser chamado');
  t(p.getDynamicProperty('olimpo:vitorias_poseidon') === 1, 'vitória 1/3 para quem deu o último golpe');
  limpar();
  p.remove(); filho.remove();
}

// ---------------------------------------------------------------- vitórias, Concha e Selos
console.log('Vitórias, Concha e Selos');
{
  const p = jogador('Mar5', 'atena', tp.x + 0.5, tp.z - 3, tp.y);
  const h = jogador('Mar5h', 'hades', tp.x + 3, tp.z - 3, tp.y);
  p.slots[0] = new ItemStack('olimpo:reliquia_atena');
  const vence = async (q) => { const b = nasce('olimpo:poseidon', 0.5, 8); morre(q, b); b.remove(); await espera(45); };
  for (let k = 0; k < 3; k++) await vence(p);
  t(conta(p, 'olimpo:concha_poseidon') === 1 && p.getDynamicProperty('olimpo:vitorias_poseidon') === 0, '3 vitórias: Concha de Poseidon (a contagem zera)');
  let i = LOG.length;
  await vence(h);
  t(conta(h, 'olimpo:concha_poseidon') === 0 && desde(i).some((l) => l[0] === 'msg' && /só sobem/.test(l[2])), 'filho de Hades não ganha Concha (dos Três Grandes não se desce)');
  t(!P.podeVirarPoseidon('hades') && !P.podeVirarPoseidon('zeus') && P.podeVirarPoseidon('atena') && P.podeVirarPoseidon(undefined), 'ordem: Poseidon -> Hades -> Zeus');
  // soprar a Concha
  p.selectedSlotIndex = 5;
  RESPOSTA.selection = 1; RESPOSTA_MSG.selection = 1;
  i = LOG.length;
  await tocar(p);
  const menu = desde(i).find((l) => l[0] === 'menu');
  t(menu && /Soprar a Concha/.test(menu[4][1]), 'com a Concha: o menu oferece soprar', JSON.stringify(menu && menu[4]));
  t(desde(i).some((l) => l[0] === 'confirma' && /não tem volta/.test(l[3])) && p.getDynamicProperty('olimpo:graca') === 'atena', 'pede confirmação; "agora não" não muda nada');
  RESPOSTA_MSG.selection = 0;
  i = LOG.length;
  await tocar(p); await espera(50);
  t(p.getDynamicProperty('olimpo:graca') === 'poseidon' && conta(p, 'olimpo:concha_poseidon') === 0, 'soprou a Concha: agora é filho de Poseidon');
  t(conta(p, 'olimpo:reliquia_atena') === 0 && conta(p, 'olimpo:reliquia_poseidon') === 1, 'a relíquia de Atena some e chega a de Poseidon');
  t(desde(i).some((l) => l[0] === 'title' && /Graça de Poseidon/.test(l[2])) && desde(i).some((l) => l[0] === 'msg' && /Prisão de Água/.test(l[2])), 'aviso grande e explicação dos poderes novos');
  // Selos
  for (let k = 0; k < 2; k++) await vence(p);
  t(conta(p, 'olimpo:selo_poseidon') === 2, 'filho de Poseidon: cada vitória dá um Selo');
  const escolha = async (n) => { const antes = LOG.length; RESPOSTA.fila = [1, n]; COMP['olimpo:altar_mar'].onPlayerInteract({ player: p, block: altar }); await espera(15); return desde(antes); };
  let l = await escolha(4);
  const ms = l.find((x) => x[0] === 'menu' && /Selo de Poseidon/.test(x[2]));
  t(ms && ms[4].length === 5 && /Capacete/.test(ms[4][0]) && /Tridente/.test(ms[4][4]), 'o Selo deixa escolher: capacete, peitoral, calças, botas ou o Tridente', JSON.stringify(ms));
  t(conta(p, 'olimpo:tridente_poseidon') === 1 && conta(p, 'olimpo:selo_poseidon') === 1, 'escolheu o Tridente: ganhou e gastou 1 Selo');
  l = await escolha(1);
  t(conta(p, 'olimpo:peitoral_poseidon') === 1 && conta(p, 'olimpo:selo_poseidon') === 0, 'o outro Selo virou o Peitoral de Poseidon');
  // relíquia de Poseidon no altar
  p.slots[0] = new ItemStack('olimpo:reliquia_poseidon'); p.selectedSlotIndex = 0;
  i = LOG.length;
  COMP['olimpo:altar_mar'].onPlayerInteract({ player: p, block: altar });
  await espera(3);
  t(desde(i).some((x) => x[0] === 'msg' && /Graça de Poseidon/.test(x[2])) && !desde(i).some((x) => x[0] === 'menu'), 'relíquia de Poseidon no altar: explicação da graça');
  limpar();
  p.remove(); h.remove();
}

// ---------------------------------------------------------------- Prisão de Água
console.log('Prisão de Água (agachado)');
{
  const p = jogador('Mar6', 'poseidon');
  await espera(5);
  limpar();
  let i = LOG.length;
  await reliquia(p, 'poseidon', 0, true);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Nenhum monstro/.test(l[2])), 'sem monstros: avisa e não gasta');
  const z1 = mk('minecraft:zombie', 0.5, 5);
  const z2 = mk('minecraft:zombie', 6, 0.5);
  const longe = mk('minecraft:zombie', 0.5, 10);
  const boss = mk('olimpo:ciclope', -5, 0.5, ['ciclope', 'olimpo_chefe', 'monster', 'mob']);
  i = LOG.length;
  await reliquia(p, 'poseidon', 0, true);
  await espera(4);
  t(vivos('olimpo:bolha').length === 2, '2 monstros a até 8 blocos ficam presos em bolhas (o de 10 escapa)', String(vivos('olimpo:bolha').length));
  t(efeito(i, 'olimpo:ciclope', 'slowness').length === 1 && P.presos().size === 2, 'o chefão só fica lento (pesado demais para a bolha)');
  const y0 = 65;
  await espera(22);
  t(z1.location.y > y0 + 2.2, 'a bolha sobe com o monstro dentro', String(z1.location.y));
  const alto = z1.location.y;
  await espera(40);
  t(Math.abs(z1.location.y - alto) < 0.5 && P.presos().size === 2, 'flutua balançando por 4 s');
  i = LOG.length;
  await espera(40);
  t(!vivos('olimpo:bolha').length && desde(i).filter((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie' && l[3] < 0).length === 2, 'a bolha estoura e o monstro despenca');
  t(danoEm(i, 'minecraft:zombie', 'fall').length === 2, 'a queda machuca (impacto)');
  i = LOG.length;
  await reliquia(p, 'poseidon', 0, true);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Prisão de Água descansando/.test(l[2])), 'recarga de 25 s');
  // com a armadura: 12 blocos
  const q = jogador('Mar6b', 'poseidon', 40, 40);
  vestir(q, 'poseidon');
  mk('minecraft:zombie', 40, 51);
  i = LOG.length;
  await reliquia(q, 'poseidon', 0, true);
  await espera(4);
  t(desde(i).filter((l) => l[0] === 'spawn' && l[1] === 'olimpo:bolha').length === 1, 'com a armadura de Poseidon: pega até 12 blocos');
  await espera(150);
  limpar();
  p.remove(); q.remove();
  tirar(z1, z2, longe, boss);
}

// ---------------------------------------------------------------- Tridente
console.log('Tridente de Poseidon ("Marés")');
{
  const p = jogador('Mar7', 'poseidon');
  const a = jogador('Mar7b', 'ares', 20, 0.5);
  p.slots[0] = new ItemStack('olimpo:tridente_poseidon'); p.selectedSlotIndex = 0;
  a.slots[0] = new ItemStack('olimpo:tridente_poseidon'); a.selectedSlotIndex = 0;
  const z = mk('minecraft:zombie', 0.5, 2.5);
  let i = LOG.length;
  COMP['olimpo:tridente_mares'].onHitEntity({ attackingEntity: p, hitEntity: z, hadEffect: true });
  await espera(1);
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie' && l[4] > 0) && efeito(i, 'minecraft:zombie', 'slowness').some((l) => l[3] === 60), 'golpe: jato de água empurra e deixa lento por 3 s');
  i = LOG.length;
  COMP['olimpo:tridente_mares'].onHitEntity({ attackingEntity: a, hitEntity: z, hadEffect: true });
  await espera(1);
  t(!efeito(i, 'minecraft:zombie', 'slowness').length, 'nas mãos de quem não é filho de Poseidon, o Tridente não solta os poderes');
  // Maremoto
  limpar();
  const m1 = mk('minecraft:zombie', 0.5, 6);
  const chefao = mk('olimpo:minotauro', 0.5, 9, ['minotauro', 'olimpo_chefe', 'monster', 'mob']);
  p.view = { x: 0, y: 0, z: 1 };
  i = LOG.length;
  COMP['olimpo:tridente_mares'].onUse({ source: p });
  await espera(22);
  const sobe = desde(i).filter((l) => l[0] === 'impulso');
  t(danoEm(i, 'minecraft:zombie', 'magic').some((l) => l[2] === 8) && sobe.some((l) => l[1] === 'minecraft:zombie' && l[3] > 1), 'Maremoto: a coluna de água joga o monstro para o alto');
  t(sobe.some((l) => l[1] === 'olimpo:minotauro' && l[3] < 0.2 && l[3] > 0), 'o chefão, pesado, quase não sobe');
  t(desde(i).some((l) => l[0] === 'cooldown' && l[1] === 'olimpo_tridente' && l[2] === 160), 'recarga de 8 s');
  i = LOG.length;
  COMP['olimpo:tridente_mares'].onUse({ source: p });
  await espera(1);
  t(desde(i).some((l) => l[0] === 'actionbar' && /Tridente está descansando/.test(l[2])), 'durante a recarga não solta de novo');
  // na água: dano 2x e a correnteza leva junto
  await espera(170);
  p.isInWater = true;
  i = LOG.length;
  COMP['olimpo:tridente_mares'].onUse({ source: p });
  await espera(22);
  t(danoEm(i, 'minecraft:zombie', 'magic').some((l) => l[2] === 16), 'na água o Maremoto bate 2x (16)');
  t(knocks(i).some((l) => l[1] === 'minecraft:player' && l[3] > 1.5), 'a correnteza leva o jogador junto');
  const ev = antesHurt(p, m1, 7);
  t(ev.damage === 14, 'golpe do Tridente na água: dano 2x', String(ev.damage));
  p.isInWater = false;
  t(antesHurt(p, m1, 7).damage === 7, 'no seco (sem chuva) o golpe é normal');
  world.afterEvents.weatherChange.fire({ dimension: 'overworld', newWeather: 'Rain', previousWeather: 'Clear' });
  t(antesHurt(p, m1, 7).damage === 14, 'na chuva também bate 2x');
  world.afterEvents.weatherChange.fire({ dimension: 'overworld', newWeather: 'Clear', previousWeather: 'Rain' });
  // espuma do mar
  i = LOG.length;
  morre(p, m1);
  t(desde(i).some((l) => l[0] === 'som' && l[1] === 'random.splash'), 'quem o Tridente derrota vira espuma do mar');
  limpar();
  p.remove(); a.remove();
  tirar(chefao);
}

// ---------------------------------------------------------------- Filhote de Ceto
console.log('Filhote de Ceto');
{
  const p = jogador('Mar8', 'ares');
  p.slots[0] = new ItemStack('olimpo:filhote_ceto'); p.selectedSlotIndex = 0;
  p.view = { x: 0, y: 0, z: 1 };
  let i = LOG.length;
  COMP['olimpo:filhote_ceto'].onUse({ source: p });
  await espera(3);
  const f = vivos('olimpo:filhote_ceto')[0];
  t(!!f && desde(i).some((l) => l[0] === 'domou' && l[1] === 'olimpo:filhote_ceto'), 'o item vira o filhote, já domado');
  t(conta(p, 'olimpo:filhote_ceto') === 0, 'o item é gasto');
  const dar = (it) => { const ev = { target: f, player: p, itemStack: it, cancel: false }; world.beforeEvents.playerInteractWithEntity.fire(ev); return ev; };
  i = LOG.length;
  p.slots[0] = new ItemStack('minecraft:beef', 5);
  t(dar(p.slots[0]).cancel === false, 'carne não: ele só come peixe');
  p.slots[0] = new ItemStack('minecraft:cod', 20);
  let comeu = 0;
  for (let k = 0; k < 9; k++) { if (dar(p.slots[0]).cancel) comeu++; await espera(2); }
  t(comeu === 9, 'peixe: ele come (o jogo não usa o peixe para outra coisa)');
  const tams = desde(i).filter((l) => l[0] === 'evento' && l[1] === 'olimpo:filhote_ceto' && /tam_/.test(l[2])).map((l) => l[2]);
  t(JSON.stringify(tams) === '["olimpo:tam_1","olimpo:tam_2","olimpo:tam_3","olimpo:tam_4"]', 'a cada 2 peixes ele cresce', JSON.stringify(tams));
  i = LOG.length;
  dar(p.slots[0]);
  await espera(15);
  const g = vivos('olimpo:ceto_montaria')[0];
  t(!!g && !f.isValid, '10º peixe: vira uma Ceto de montar');
  t(desde(i).some((l) => l[0] === 'evento' && l[1] === 'olimpo:ceto_montaria' && l[2] === 'minecraft:spawn_tame_adult') && desde(i).some((l) => l[0] === 'domou' && l[1] === 'olimpo:ceto_montaria'), 'já nasce domada para o dono');
  t(conta(p, 'minecraft:saddle') === 1 && desde(i).some((l) => l[0] === 'msg' && /sela/.test(l[2])), 'ganha uma sela e a explicação de como montar');
  t(conta(p, 'minecraft:cod') === 10, 'os 10 peixes foram comidos', String(conta(p, 'minecraft:cod')));
  const M = await import('./montarias.js');
  t(!!M.MONTARIAS['olimpo:ceto_montaria'] && M.MONTARIAS['olimpo:ceto_montaria'].vel > M.MONTARIAS['olimpo:hipocampo'].vel, 'a Ceto nada mais rápido que o Hipocampo');
  limpar();
  p.remove();
}

// ---------------------------------------------------------------- Onda Devastadora
console.log('Onda Devastadora (supremo de Poseidon)');
{
  const p = jogador('Mar9', 'poseidon');
  const amigo = jogador('Mar9b', 'ares', 8.5, 0.5);
  const irmao = jogador('Mar9c', 'poseidon', -8.5, 0.5);
  vestir(p, 'poseidon');
  await espera(420);
  t(PD.cargaSupremo(p) === 1, 'com a armadura de Poseidon a barra do supremo enche');
  limpar();
  const m = mk('minecraft:zombie', 0.5, 12);
  const boss = mk('olimpo:ciclope', 0.5, 20, ['ciclope', 'olimpo_chefe', 'monster', 'mob']);
  const efe = nasce('olimpo:bolha', 3, 3);
  let i = LOG.length;
  await reliquia(p, 'poseidon', 1);
  await espera(28);
  t(desde(i).some((l) => l[0] === 'title' && /Onda Devastadora/.test(l[2])), 'poder supremo: Onda Devastadora');
  t(desde(i).some((l) => l[0] === 'clima' && l[1] === 'Rain'), 'a chuva vem junto');
  t(danoEm(i, 'minecraft:zombie', 'drowning').some((l) => l[2] === 8) && desde(i).some((l) => l[0] === 'impulso' && l[1] === 'minecraft:zombie' && l[3] > 0.5), 'a onda engole o monstro e joga para fora e para cima');
  t(desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:ciclope' && l[3] < 0.2), 'o chefão quase não sai do lugar');
  const pegos = danoEm(i, 'minecraft:player', 'drowning');
  t(pegos.length === 1 && efeito(i, 'minecraft:player', 'nausea').length === 1, 'pega o jogador de Ares (não o dono nem o outro filho de Poseidon)', JSON.stringify(pegos));
  t(!desde(i).some((l) => l[0] === 'impulso' && l[1] === 'olimpo:bolha'), 'efeitos (bolhas) não são empurrados');
  t(efeito(i, 'minecraft:player', 'water_breathing').length >= 1 && efeito(i, 'minecraft:player', 'resistance').some((l) => l[4] === 1), 'Poseidon fica com respiração e Resistência II');
  i = LOG.length;
  await espera(60);
  t(desde(i).filter((l) => l[0] === 'damage' && l[3] === 'drowning').length >= 1, 'ondas menores continuam saindo');
  await espera(200);
  limpar();
  p.remove(); amigo.remove(); irmao.remove();
  tirar(efe);
}

// ---------------------------------------------------------------- relíquia: a onda não empurra efeitos
console.log('Onda da relíquia');
{
  const p = jogador('Mar10', 'poseidon');
  await espera(5);
  limpar();
  nasce('olimpo:bolha', 0.5, 4);
  const z = mk('minecraft:zombie', 0.5, 4);
  const i = LOG.length;
  await reliquia(p, 'poseidon');
  t(knocks(i).some((l) => l[1] === 'minecraft:zombie') && !knocks(i).some((l) => l[1] === 'olimpo:bolha'), 'a onda da relíquia empurra o monstro, mas não as bolhas');
  limpar();
  p.remove(); tirar(z);
}

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
