// Testa os movimentos do jogador (Parte 3 do realismo), no mock: qual animação o script toca e quando,
// e se todas existem no arquivo de animações do pacote (com Molang só de coisas que o jogo conhece).
import * as mc from '@minecraft/server';
import fs from 'fs';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack } = mc;
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const MV = await import('./movimentos.js');
system.beforeEvents.startup.fire({ itemComponentRegistry: { registerCustomComponent: () => {} }, blockComponentRegistry: { registerCustomComponent: () => {} } });

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const espera = async (n) => { for (let i = 0; i < n; i++) { advance(1); await Promise.resolve(); } };
const desde = (i) => LOG.slice(i);
const P = 'animation.olimpo.jogador.';
const anims = (i, quem = 'minecraft:player') => desde(i).filter((l) => l[0] === 'anim' && l[1] === quem && String(l[2]).startsWith(P)).map((l) => ({ nome: l[2].slice(P.length), ctl: l[3], stop: l[4], blend: l[5] }));
const nomes = (i) => anims(i).map((a) => a.nome);
const FAM = { 'olimpo:minotauro': ['minotauro', 'olimpo_chefe', 'monster', 'mob'] };
const mk = (id, x, z, view = { x: 0, y: 0, z: 1 }) => { const e = new Entity(id, { x, y: 65, z }, dim); e.families = FAM[id] || ['monster', 'mob']; e.view = view; ENTS.push(e); return e; };
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); };
const bate = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };
const balanca = (p, item, fonte = 'Attack') => world.afterEvents.playerSwingStart.fire({ player: p, heldItemStack: item ? new ItemStack(item) : undefined, swingSource: fonte });
const sneak = (p, estado) => world.afterEvents.playerButtonInput.fire({ player: p, button: 'Sneak', newButtonState: estado });

// ---------------------------------------------------------------- arquivo de animações
console.log('Arquivo de animações');
const ARQ = JSON.parse(fs.readFileSync('../olimpo/addon/LendasDoOlimpo_RP/animations/olimpo_jogador.animation.json', 'utf8'));
const TODAS = Object.keys(ARQ.animations).map((k) => k.slice(P.length));
{
  const usadas = new Set(['passo', 'corrida', 'pulo', 'queda', 'pouso_leve', 'pouso_forte', 'mergulho', 'pancada', 'pancada_fp', 'esquiva_dir', 'esquiva_esq',
    'esquiva_frente', 'esquiva_tras', 'defesa', 'defesa_fp', 'para_cima', ...Object.values(MV.COMBO).flat(), ...Object.values(MV.FP_DE)]);
  const faltam = [...usadas].filter((n) => !TODAS.includes(n));
  t(faltam.length === 0, `todas as ${usadas.size} animações que o script toca existem no pacote`, faltam.join(','));
  t(Object.keys(ARQ.animations).every((k) => k.startsWith(P)), 'todas com o nome animation.olimpo.jogador.*');
  // Molang: só consultas e variáveis que o jogo tem, parênteses fechando
  const CONHECIDAS = new Set(['q.anim_time', 'q.life_time', 'q.modified_move_speed', 'q.is_riding', 'q.is_swimming', 'q.is_gliding', 'q.is_sleeping', 'q.is_sneaking',
    'q.is_crawling', 'q.is_emoting', 'q.is_item_name_any', 'q.equipped_item_any_tag', 'v.is_first_person', 'v.is_paperdoll', 'v.tcos0',
    'math.clamp', 'math.cos', 'math.sin',
    'q.target_x_rotation']);   // para onde o jogador olha (o arco do jogo usa a mesma)
  const ruins = new Set(); let parenteses = 0, expr = 0, pesada = 0;
  const olha = (x) => {
    if (typeof x === 'string') {
      expr++;
      for (const m of x.matchAll(/\b(q|v|math|query|variable)\.[a-z_0-9]+/g)) if (!CONHECIDAS.has(m[0])) ruins.add(m[0]);
      let d = 0; for (const c of x) { if (c === '(') d++; if (c === ')') d--; if (d < 0) break; } if (d !== 0) parenteses++;
      if (x.includes("'olimpo:machado_duplo'")) pesada++;
    } else if (Array.isArray(x)) x.forEach(olha); else if (x && typeof x === 'object') Object.values(x).forEach(olha);
  };
  olha(ARQ);
  t(ruins.size === 0, `Molang só com o que o jogo conhece (${expr} expressões)`, [...ruins].join(','));
  t(parenteses === 0, 'parênteses fechados em todas as expressões', parenteses);
  t(pesada > 0, 'o passo sabe quando a arma é pesada (machado e martelo)');
  // 3ª pessoa se desliga na 1ª pessoa, e a 1ª pessoa se desliga na 3ª
  const a = ARQ.animations;
  const tudo = (n) => JSON.stringify(a[P + n]);
  t(['corte', 'volta', 'forte', 'estocada', 'pesado', 'ceifa', 'esquiva_dir', 'defesa', 'pulo', 'pouso_forte', 'passo', 'corrida', 'queda'].every((n) => tudo(n).includes('(1 - v.is_first_person)')),
    'movimentos de 3ª pessoa somem na 1ª pessoa');
  t(['corte_fp', 'volta_fp', 'forte_fp', 'estocada_fp', 'defesa_fp', 'pancada_fp'].every((n) => tudo(n).includes('v.is_first_person') && !tudo(n).includes('(1 - v.is_first_person)')),
    'braço da tela (1ª pessoa) só na 1ª pessoa');
  t(['passo', 'corrida'].every((n) => tudo(n).includes('(1 - q.is_riding)') && tudo(n).includes('(1 - q.is_sneaking)')), 'andar/correr desligam montado e agachado (o Minecraft cuida)');
  t(tudo('corte').includes('rightItem') && tudo('forte').includes('rightItem'), 'o pulso gira a arma no golpe (osso rightItem)');
  t(a[P + 'passo'].loop === true && a[P + 'corrida'].loop === 'hold_on_last_frame' && a[P + 'corte'].loop === false, 'passo em loop, corrida segura, golpe uma vez');
  // nenhum osso fora dos do jogador do Minecraft
  const OSSOS = new Set(['root', 'waist', 'body', 'head', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg', 'rightItem', 'leftItem']);
  const fora = new Set(); for (const an of Object.values(a)) for (const b of Object.keys(an.bones)) if (!OSSOS.has(b)) fora.add(b);
  t(fora.size === 0, 'só ossos que todo jogador tem (qualquer skin)', [...fora].join(','));
}

const p = new Player('Ana', { x: 0.5, y: 65, z: 0.5 }, dim); ENTS.push(p);

// ---------------------------------------------------------------- passo (sempre ligado)
console.log('Passo');
{
  let i = LOG.length;
  await espera(30);
  t(!nomes(i).includes('passo'), 'não toca no primeiro instante (o boneco ainda está carregando)');
  await espera(20);
  const ps = anims(i).filter((a) => a.nome === 'passo');
  t(ps.length === 1 && ps[0].ctl === 'olimpo_passo' && ps[0].stop === '0', '2 s depois: passo ligado, sem fim, no controlador dele', JSON.stringify(ps));
  i = LOG.length;
  await espera(590);
  t(anims(i).filter((a) => a.nome === 'passo').length === 0, 'não fica tocando de novo à toa');
  await espera(20);
  t(anims(i).filter((a) => a.nome === 'passo').length === 1, 'de 30 em 30 s toca de novo (se o jogo tiver limpado)');
  i = LOG.length;
  world.afterEvents.playerSpawn.fire({ player: p, initialSpawn: false });
  await espera(45);
  t(anims(i).filter((a) => a.nome === 'passo').length === 1, 'renasceu: o passo volta 2 s depois');
}

// ---------------------------------------------------------------- corrida
console.log('Corrida');
{
  let i = LOG.length;
  p.isSprinting = true;
  await espera(5);
  const c = anims(i).filter((a) => a.nome === 'corrida');
  t(c.length === 1 && c[0].ctl === 'olimpo_corrida' && /!q\.is_sprinting/.test(c[0].stop) && c[0].blend >= 0.2, 'começou a correr: corrida (sai sozinha e suave quando para)', JSON.stringify(c));
  await espera(40);
  t(anims(i).filter((a) => a.nome === 'corrida').length === 1, 'correndo não repete');
  p.isSprinting = false; await espera(5);
  i = LOG.length;
  p.isSprinting = true; await espera(2);
  t(nomes(i).includes('corrida'), 'parou e voltou a correr: toca de novo');
  p.isSprinting = false;
  i = LOG.length;
  p.isSprinting = true; p.riding = true;
  const orig = p.getComponent.bind(p);
  p.getComponent = (c) => (c === 'minecraft:riding' ? { entityRidingOn: {} } : orig(c));
  await espera(3);
  t(!nomes(i).includes('corrida'), 'montado: não (o cavalo corre, não você)');
  p.getComponent = orig; p.isSprinting = false;
  await espera(3);
}

// ---------------------------------------------------------------- pulo, queda e pouso
console.log('Pulo, queda e pouso');
async function voo(vys) { for (const vy of vys) { p.isOnGround = false; p.vel = { x: 0, y: vy, z: 0 }; await espera(1); } p.isOnGround = true; p.vel = { x: 0, y: 0, z: 0 }; await espera(1); }
{
  let i = LOG.length;
  await voo([0.42, 0.33, 0.25, 0.17, 0.09, 0.01, -0.07, -0.15, -0.22, -0.3, -0.37, -0.4]);
  t(nomes(i).filter((n) => n === 'pulo').length === 1 && anims(i).find((a) => a.nome === 'pulo').ctl === 'olimpo_corpo', 'pulo comum: impulso ao sair do chão');
  t(!nomes(i).includes('queda'), 'pulo comum não é queda');
  t(nomes(i).includes('pouso_leve') && !nomes(i).includes('pouso_forte'), 'pulo comum: pouso leve (amortece)');
  await espera(10);
  i = LOG.length;
  const vs = []; let v = 0; for (let k = 0; k < 16; k++) { v = (v - 0.08) * 0.98; vs.push(v); } // cai uns 10 blocos
  await voo(vs);
  const q = anims(i).filter((a) => a.nome === 'queda');
  t(!nomes(i).includes('pulo'), 'caiu de um degrau (sem pular): não é pulo');
  t(q.length === 1 && /q\.is_on_ground/.test(q[0].stop), 'queda alta: braços se equilibrando até o chão (uma vez)', JSON.stringify(q));
  t(nomes(i).includes('pouso_forte') && !nomes(i).includes('pouso_leve'), 'queda alta: pouso forte');
  t(nomes(i).indexOf('queda') < nomes(i).indexOf('pouso_forte'), 'primeiro a queda, depois o pouso');
  await espera(10);
  i = LOG.length;
  await voo([-0.08, -0.15]);
  t(nomes(i).length === 0, 'descer um degrauzinho: nada (normal)');
  i = LOG.length;
  p.isInWater = true;
  await voo([0.42, 0.2, -0.1, -0.6, -0.7]);
  p.isInWater = false;
  await espera(2);
  t(nomes(i).length === 0, 'na água: nada (o Minecraft nada)');
  i = LOG.length;
  await voo([-0.62, -0.7, -0.78]);
  t(nomes(i).includes('pouso_forte'), 'saiu da água e caiu alto: conta só a queda nova');
}

// ---------------------------------------------------------------- golpes das armas
console.log('Golpes das armas (combo)');
{
  await espera(40);
  const combo = async (item, n = 3, pausa = 10) => { const i = LOG.length; for (let k = 0; k < n; k++) { balanca(p, item); await espera(pausa); } return anims(i); };
  let g = await combo('olimpo:espada_bronze');
  t(g.filter((a) => a.ctl === 'olimpo_golpe').map((a) => a.nome).join() === 'corte,volta,forte', 'espada: corte, volta e golpe forte', g.map((a) => a.nome).join());
  t(g.filter((a) => a.ctl === 'olimpo_golpe_fp').map((a) => a.nome).join() === 'corte_fp,volta_fp,forte_fp', 'e o braço da tela acompanha (1ª pessoa)');
  g = await combo('olimpo:espada_bronze', 1);
  t(g[0]?.nome === 'corte', 'depois do 3º começa de novo');
  await espera(40);
  g = await combo('olimpo:lanca_bronze');
  t(g.filter((a) => a.ctl === 'olimpo_golpe').map((a) => a.nome).join() === 'estocada,estocada,investida', 'lança: estoca, estoca e investida', g.map((a) => a.nome).join());
  await espera(40);
  g = await combo('olimpo:tridente_poseidon'); t(g[0]?.nome === 'estocada', 'tridente de Poseidon: estocada');
  await espera(40);
  g = await combo('olimpo:bidente_hades'); t(g[0]?.nome === 'estocada', 'bidente de Hades: estocada');
  await espera(40);
  g = await combo('olimpo:machado_duplo');
  t(g.filter((a) => a.ctl === 'olimpo_golpe').map((a) => a.nome).join() === 'pesado,pesado2,esmaga', 'machado: diagonal, diagonal de volta e esmaga', g.map((a) => a.nome).join());
  await espera(40);
  g = await combo('olimpo:martelo_ciclope', 1); t(g[0]?.nome === 'pesado', 'martelo do Ciclope: golpe pesado');
  await espera(40);
  g = await combo('olimpo:foice_cronos');
  t(g.filter((a) => a.ctl === 'olimpo_golpe').map((a) => a.nome).join() === 'ceifa,ceifa2,esmaga', 'foice: varre, volta e golpe de cima', g.map((a) => a.nome).join());
  await espera(40);
  g = await combo('olimpo:raio_mestre', 1); t(g[0]?.nome === 'corte', 'Raio Mestre na mão: golpe de espada');
  await espera(40);
  g = await combo('minecraft:diamond_sword', 1); t(g[0]?.nome === 'corte', 'espada do Minecraft também');
  await espera(40);
  g = await combo('minecraft:iron_axe', 1); t(g[0]?.nome === 'pesado', 'machado do Minecraft também');
  await espera(40);
  g = await combo('minecraft:trident', 1); t(g[0]?.nome === 'estocada', 'tridente do Minecraft também');
  await espera(40);
  g = await combo('minecraft:iron_spear', 1); t(g.length === 0, 'lança nova do Minecraft: não (ela já tem movimentos próprios)');
  g = await combo('minecraft:stick', 1); t(g.length === 0, 'graveto ou mão vazia: não');
  g = await combo(undefined, 1); t(g.length === 0, 'mão vazia: não');
  let i = LOG.length;
  balanca(p, 'olimpo:espada_bronze', 'Mine'); balanca(p, 'olimpo:espada_bronze', 'Build'); balanca(p, 'olimpo:espada_bronze', 'Interact');
  await espera(2);
  t(nomes(i).length === 0, 'quebrando ou colocando bloco: não');
  await espera(40);
  i = LOG.length;
  balanca(p, 'olimpo:espada_bronze'); await espera(40); balanca(p, 'olimpo:espada_bronze');
  t(nomes(i).filter((n) => !n.endsWith('_fp')).join() === 'corte,corte', 'esperou mais de 1,5 s: o combo recomeça');
}

console.log('Combo junto com o combate');
{
  await espera(40);
  const m = mk('olimpo:tritao', 0.5, 2);
  let i = LOG.length;
  // golpe que acerta: o combate conta o combo e o movimento segue a conta dele
  for (let k = 0; k < 3; k++) { bate(p, m); balanca(p, 'olimpo:espada_bronze'); await espera(10); }
  t(nomes(i).filter((n) => !n.endsWith('_fp')).join() === 'corte,volta,forte', '3 acertos no monstro: corte, volta e o forte no 3º (o que quebra a defesa)');
  await espera(40);
  i = LOG.length;
  balanca(p, 'olimpo:espada_bronze'); await espera(5); // errou o ar
  bate(p, m); balanca(p, 'olimpo:espada_bronze'); await espera(5); // acertou: 1º do combate
  t(nomes(i).filter((n) => !n.endsWith('_fp')).join() === 'corte,corte', 'balançou no ar e depois acertou: segue o combate (1º golpe dele)');
  await espera(40);
  i = LOG.length;
  p.isSneaking = true;
  bate(p, m); balanca(p, 'olimpo:espada_bronze'); await espera(5);
  t(nomes(i).includes('para_cima') && nomes(i).includes('cima_fp'), 'agachado: golpe para cima');
  i = LOG.length;
  balanca(p, 'olimpo:espada_bronze'); await espera(5);
  t(!nomes(i).includes('para_cima'), 'golpe para cima tem recarga');
  p.isSneaking = false;
  limpar();
}

// ---------------------------------------------------------------- esquiva e defesa
console.log('Esquiva');
{
  await espera(60);
  p.view = { x: 0, y: 0, z: 1 }; // olhando para o sul: a direita é o oeste (-x)
  const esquiva = async (vel) => { const i = LOG.length; p.vel = vel; sneak(p, 'Pressed'); await espera(2); sneak(p, 'Released'); await espera(1); p.vel = { x: 0, y: 0, z: 0 }; await espera(40); return nomes(i); };
  t((await esquiva({ x: -0.2, y: 0, z: 0 })).includes('esquiva_dir'), 'andando para a direita: o corpo se joga para a direita');
  t((await esquiva({ x: 0.2, y: 0, z: 0 })).includes('esquiva_esq'), 'para a esquerda');
  t((await esquiva({ x: 0, y: 0, z: -0.25 })).includes('esquiva_tras'), 'para trás');
  t((await esquiva({ x: 0, y: 0, z: 0.25 })).includes('esquiva_frente'), 'para a frente');
  p.view = { x: 1, y: 0, z: 0 }; // olhando para o leste: a direita é o sul (+z)
  t((await esquiva({ x: 0, y: 0, z: 0.2 })).includes('esquiva_dir'), 'vale para qualquer lado que você olha');
  p.view = { x: 0, y: 0, z: 1 };
}

console.log('Defesa perfeita');
{
  await espera(40);
  const m = mk('olimpo:tritao', 0.5, 3, { x: 0, y: 0, z: -1 });
  p.equip.Offhand = new ItemStack('olimpo:egide');
  sneak(p, 'Pressed');
  await espera(4);
  let i = LOG.length;
  const e = bate(m, p, 6);
  await espera(2);
  t(e.cancel === true, '(defesa perfeita funcionou)');
  t(nomes(i).includes('defesa') && nomes(i).includes('defesa_fp'), 'firma atrás do escudo e aguenta o tranco (e na sua tela)');
  sneak(p, 'Released');
  p.equip.Offhand = undefined;
  await espera(20);
  i = LOG.length;
  const e2 = bate(m, p, 6);
  t(e2.cancel === false && !nomes(i).includes('defesa'), 'sem defesa perfeita: nada');
  limpar();
}

console.log('Pancada no chão');
{
  await espera(70);
  p.location = { x: 0.5, y: 70, z: 0.5 }; p.isOnGround = false; p.vel = { x: 0, y: -0.5, z: 0 };
  let i = LOG.length;
  balanca(p, 'olimpo:martelo_ciclope');
  const m = anims(i).filter((a) => a.nome === 'mergulho');
  t(m.length === 1 && m[0].ctl === 'olimpo_corpo' && /q\.is_on_ground/.test(m[0].stop), 'bateu caindo: ergue a arma com as duas mãos até o chão');
  t(!nomes(i).includes('pesado'), 'não faz o golpe comum junto');
  await espera(3);
  p.location = { x: 0.5, y: 65, z: 0.5 }; p.isOnGround = true; p.vel = { x: 0, y: 0, z: 0 };
  await espera(3);
  t(nomes(i).includes('pancada') && nomes(i).includes('pancada_fp'), 'chegou no chão: crava a arma (e na sua tela)');
  t(!nomes(i).includes('pouso_forte') && !nomes(i).includes('pouso_leve') && !nomes(i).includes('queda'), 'sem pouso nem queda por cima da pancada');
}

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
