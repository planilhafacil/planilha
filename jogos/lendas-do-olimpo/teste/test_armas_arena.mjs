// Testa as Armas da Arena (mock): os 40 itens, o golpe especial de cada uma, o que voa e volta, a rede, o descanso,
// o escudo na segunda mão, os prêmios nas ondas dos chefões, o chefão da Arena sem arma lendária e as Sandálias Aladas.
import fs from 'node:fs';
import * as mc from '@minecraft/server';
const { world, system, advance, LOG, ENTS, dim, Player, Entity, ItemStack, BLOCKS } = mc;
const PARTICULAS = [];
dim.spawnParticle = (id, l, mv) => { PARTICULAS.push([id, { ...l }, mv?.v]); };
await import('./main.js');
{ const { REGRAS_VILA } = await import('./vilas.js'); REGRAS_VILA.chance = REGRAS_VILA.chanceMar = 0; }   // sem vilas no caminho (elas têm o teste delas)
const AA = await import('./armas_arena.js');
const AR = await import('./arena.js');
const MOV = await import('./movimentos.js');
const SA = await import('./sandalias.js');
const AD = await import('./armas_deuses.js');
const COMP = {};
system.beforeEvents.startup.fire({
  itemComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
  blockComponentRegistry: { registerCustomComponent: (n, c) => { COMP[n] = c; } },
});
const ADDON = '../olimpo/addon';
const BP = `${ADDON}/LendasDoOlimpo_BP`, RP = `${ADDON}/LendasDoOlimpo_RP`;
const lj = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

let ok = 0, falhou = 0;
const t = (cond, msg, extra = '') => { if (cond) { ok++; console.log('  ok  ', msg); } else { falhou++; console.log('  FALHOU', msg, extra); } };
const desde = (i) => LOG.slice(i);
const FIS = new Map();   // física simples: o monstro anda com o impulso, o ar e o chão freiam, a gravidade puxa
const espera = async (n) => {
  for (let i = 0; i < n; i++) {
    advance(1);
    for (const [e, v] of FIS) {
      if (!e.isValid) { FIS.delete(e); continue; }
      e.location = { x: e.location.x + v.x, y: Math.max(65, e.location.y + v.y), z: e.location.z + v.z };
      const chao = e.location.y <= 65.001;
      const k = chao ? 0.546 : 0.91;
      v.x *= k; v.z *= k; v.y = chao && v.y < 0 ? 0 : (v.y - 0.08) * 0.98;
    }
    await Promise.resolve(); await Promise.resolve();
  }
};
const mk = (id, x, z, fam = ['monster', 'mob'], y = 65) => {
  const e = new Entity(id, { x, y, z }, dim); e.families = fam; ENTS.push(e);
  const v = { x: 0, y: 0, z: 0 }; FIS.set(e, v);
  e.applyDamage = (a, o) => { LOG.push(['damage', e.typeId, a, o?.cause, o?.damagingEntity?.typeId, e.id]); return true; };
  e.applyImpulse = (d) => { v.x += d.x; v.y += d.y; v.z += d.z; LOG.push(['impulso', e.typeId, d.x, d.y, d.z, e.id]); };
  e.clearVelocity = () => { v.x = v.y = v.z = 0; };
  return e;
};
const limpar = () => { for (const e of [...ENTS]) if (!(e instanceof Player)) e.remove(); PARTICULAS.length = 0; };
let nj = 0;
const jogador = (x = 0.5, z = 0.5) => {
  for (const e of [...ENTS]) if (e instanceof Player) e.remove();
  const p = new Player('J' + ++nj, { x, y: 65, z }, dim); ENTS.push(p); p.isOnGround = true;
  p.applyKnockback = (h, v) => { LOG.push(['knock', p.typeId, h.x, h.z, v]); p.location = { ...p.location, x: p.location.x + h.x, z: p.location.z + h.z }; };
  return p;
};
const CHEFE = ['monster', 'mob', 'olimpo_chefe'];
const danos = (i, m) => desde(i).filter((l) => l[0] === 'damage' && (!m || l[5] === m.id));
const total = (i, m) => danos(i, m).reduce((n, l) => n + l[2], 0);
const anims = (i) => desde(i).filter((l) => l[0] === 'anim' && l[1] === 'minecraft:player').map((l) => l[2].split('.').pop());
const sons = (i) => desde(i).filter((l) => l[0] === 'som').map((l) => l[1].split('.').pop());
const cds = (i, a) => desde(i).filter((l) => l[0] === 'cooldown' && l[1] === 'olimpo_arena_' + a).map((l) => l[2]);
const barra = (i) => desde(i).filter((l) => l[0] === 'actionbar').map((l) => l[2]);
const usar = async (p, id) => { const it = new ItemStack('olimpo:' + id); p.slots[0] = it; p.selectedSlotIndex = 0; COMP['olimpo:arma_arena'].onUse({ source: p, itemStack: it }); await espera(1); };
const vivos = (id) => ENTS.filter((e) => e.typeId === id && e.isValid);
const antesHurt = (quem, alvo, dano = 5, causa = 'entityAttack') => { const ev = { hurtEntity: alvo, damageSource: { cause: causa, damagingEntity: quem }, damage: dano, cancel: false }; world.beforeEvents.entityHurt.fire(ev); return ev; };

console.log('Itens no pacote');
{
  const BASE = AA.BASE;
  let certos = 0, erros = [];
  for (const a of AA.ARMAS) AA.NIVEIS.forEach((n, i) => {
    const id = `arena_${a}_${n}`;
    const c = lj(`${BP}/items/${id}.json`)['minecraft:item'].components;
    const att = lj(`${RP}/attachables/olimpo_mao_${id}.json`)['minecraft:attachable'].description;
    const bom = c['minecraft:damage'].value === BASE[a] + 2 * i && c['minecraft:cooldown'].duration * 20 === AA.DESCANSO[a] && c['minecraft:cooldown'].category === 'olimpo_arena_' + a
      && !!c['olimpo:arma_arena'] && !!c['minecraft:glint'] === (n === 'lendaria') && att.identifier === 'olimpo:' + id
      && fs.existsSync(`${RP}/${att.textures.default}.png`) && fs.existsSync(`${RP}/textures/items/olimpo_${id}.png`)
      && c['minecraft:display_name'].value.replace(/§./g, '') === AA.nomeArma(a, n);
    if (bom) certos++; else erros.push(id);
  });
  t(certos === 40, '40 itens: dano (+2 por nível), descanso, brilho só na Lendária, desenho, ícone e nome', erros.join(' '));
  t(Math.max(...AA.ARMAS.map((a) => BASE[a] + 6)) === 13, 'a mais forte (Lendária) dá 13, como as armas dos deuses');
  t(lj(`${BP}/items/arena_escudo_ferro.json`)['minecraft:item'].components['minecraft:allow_off_hand'] === true, 'o escudo entra na segunda mão');
  t(AA.nomeArma('escudo', 'campea') === 'Escudo Espartano Campeão' && AA.nomeArma('lanca', 'campea') === 'Lança Espartana Campeã' && AA.nomeArma('dardos', 'lendaria') === 'Dardos Lendários da Arena', 'nomes com o jeito certo (Campeã/Campeão/Lendários)');
  const texto = fs.readFileSync(`${RP}/texts/pt_BR.lang`, 'utf8');
  for (const k of ['lanca', 'dardo', 'machadinha', 'rede']) {
    const ce = lj(`${RP}/entity/olimpo_arena_${k}_voa.entity.json`)['minecraft:client_entity'].description;
    const bom = fs.existsSync(`${BP}/entities/olimpo_arena_${k}_voa.json`) && Object.values(ce.textures).every((x) => fs.existsSync(`${RP}/${x}.png`)) && Object.keys(ce.geometry).length === 4 && texto.includes(`arena_${k}_voa.name`);
    t(bom, `voando: ${k} com os 4 níveis`);
  }
  const an = lj(`${RP}/animations/olimpo_jogador.animation.json`).animations;
  const usa = ['bote', 'carga', 'corte_largo', 'giro_machado', 'puxao', 'lancar_rede', 'arremesso_curto', 'pulo_duplo'];
  t(usa.every((k) => an['animation.olimpo.jogador.' + k] && an['animation.olimpo.jogador.' + k + '_fp']) && an['animation.olimpo.jogador.voar'], 'movimentos novos existem (corpo e braço da tela)');
  const sd = lj(`${RP}/sounds/sound_definitions.json`).sound_definitions;
  t(['bote', 'corte', 'carga', 'escudada', 'clava', 'puxao', 'rede', 'rede_prende', 'rede_solta', 'dardo', 'dardo_acerto', 'machadinha', 'ricochete', 'asinha', 'pulo_asas'].every((k) => sd['mob.olimpo.armas.' + k]), 'os 15 sons novos estão no pacote');
}
t(['lanca', 'tridente'].every((a) => MOV.categoria(`olimpo:arena_${a}_ferro`) === 'haste') && ['machado', 'clava'].every((a) => MOV.categoria(`olimpo:arena_${a}_campea`) === 'pesada')
  && ['xifos', 'falx', 'machadinha', 'escudo', 'dardos'].every((a) => MOV.categoria(`olimpo:arena_${a}_lendaria`) === 'espada') && MOV.categoria('olimpo:arena_rede_bronze') === null, 'combo certo para cada arma (haste, pesada, espada; a rede não)');

console.log('Lança: atravessa quem estiver no caminho e volta');
{
  const p = jogador(); const a = mk('olimpo:satiro', 0.5, 7), b = mk('olimpo:hoplita', 0.5, 13), longe = mk('olimpo:satiro', 0.5, 40), lado = mk('olimpo:satiro', 6, 7);
  let i = LOG.length;
  await usar(p, 'arena_lanca_ferro');
  t(anims(i).includes('arremesso') && anims(i).includes('arremesso_fp'), 'movimento de arremesso');
  await espera(7);
  t(vivos('olimpo:arena_lanca_voa').length === 1 && vivos('olimpo:arena_lanca_voa')[0].props['olimpo:nivel'] === 1, 'a lança de Ferro está no ar');
  t(Math.max(...cds(i, 'lanca')) > 120, 'some da mão (recarga acima do descanso)');
  const j = LOG.length; await usar(p, 'arena_lanca_ferro');
  t(barra(j).some((x) => /ainda está voando/.test(x)) && vivos('olimpo:arena_lanca_voa').length === 1, 'não dá para lançar de novo enquanto ela voa');
  await espera(12);
  t(danos(i, a).length === 1 && danos(i, b).length === 1, 'acertou os dois que estavam no caminho, uma vez cada', JSON.stringify(danos(i)));
  t(Math.abs(danos(i, a)[0][2] - 9 * 1.2) < 0.01, 'dano: (7+2) x 1,2', danos(i, a)[0]?.[2]);
  t(!danos(i, longe).length && !danos(i, lado).length, 'quem está longe (40) ou de lado não leva');
  let n = 0; while (vivos('olimpo:arena_lanca_voa').length && n++ < 80) await espera(1);
  t(n < 60 && anims(i).includes('pegar') && sons(i).includes('lanca_pega'), 'voltou para a mão', n);
  t(cds(i, 'lanca').at(-1) <= 120, 'e descansa só o que falta dos 6 s', cds(i, 'lanca').at(-1));
  const k = LOG.length; await usar(p, 'arena_lanca_ferro');
  t(barra(k).some((x) => /descansando/.test(x)), 'descansando: ainda não');
  await espera(125); const q = LOG.length; await usar(p, 'arena_lanca_ferro'); await espera(8);
  t(vivos('olimpo:arena_lanca_voa').length === 1, 'depois do descanso arremessa de novo');
  await espera(60); limpar();
}
{
  const p = jogador(20.5, 0.5); const b = mk('olimpo:minotauro', 20.5, 8, CHEFE), at = mk('olimpo:satiro', 20.5, 12);
  let i = LOG.length; await usar(p, 'arena_lanca_bronze'); await espera(45);
  t(danos(i, b).length === 1 && !danos(i, at).length, 'num chefão ela para (não atravessa o gigante)');
  for (let y = 65; y < 70; y++) for (let x = 38; x < 44; x++) BLOCKS.set(`${x},${y},10`, 'minecraft:stone');
  const p2 = jogador(40.5, 0.5); i = LOG.length; await usar(p2, 'arena_lanca_bronze'); await espera(14);
  t(desde(i).some((l) => l[0] === 'prop' && l[2] === 'olimpo:tremor' && l[3] > 5), 'numa parede ela crava e treme');
  await espera(50); t(anims(i).includes('pegar'), 'e depois volta para a mão'); limpar();
}

console.log('Dardos: três em leque');
{
  const p = jogador(60.5, 0.5); const s = Math.sin(11 * Math.PI / 180) * 9;
  const m = [mk('olimpo:satiro', 60.5, 9.5), mk('olimpo:satiro', 60.5 + s, 9.3), mk('olimpo:satiro', 60.5 - s, 9.3)];
  let i = LOG.length; await usar(p, 'arena_dardos_campea'); await espera(5);
  t(vivos('olimpo:arena_dardo_voa').length === 3, '3 dardos no ar');
  await espera(8);
  t(m.every((x) => danos(i, x).length === 1 && danos(i, x)[0][2] === 8), 'um em cada monstro, 8 de dano (Campeões)', JSON.stringify(danos(i)));
  await espera(40);
  t(!vivos('olimpo:arena_dardo_voa').length && anims(i).filter((x) => x === 'pegar').length === 1, 'os três voltaram e a mão pega uma vez só');
  const gasto = 5 + 8 + 40 + 1; t(cds(i, 'dardos').at(-1) <= 60 && AA.falta(p, 'dardos') <= 60 - 0, 'descanso de 3 s contando do arremesso');
  limpar();
}
{
  const p = jogador(80.5, 0.5); let i = LOG.length; await usar(p, 'arena_dardos_bronze'); await espera(5);
  p.isValid = false; await espera(3);
  t(!vivos('olimpo:arena_dardo_voa').length, 'se o jogador sai, os dardos somem'); p.isValid = true; limpar();
}

console.log('Machadinha: ricochete');
{
  const p = jogador(100.5, 0.5); const a = mk('olimpo:satiro', 100.5, 6.5), b = mk('olimpo:satiro', 104.5, 9.5), c = mk('olimpo:satiro', 100.5, 22);
  let i = LOG.length; await usar(p, 'arena_machadinha_lendaria'); await espera(24);
  t(danos(i, a).length === 1 && danos(i, b).length === 1 && !danos(i, c).length, 'acerta o primeiro, pula para o de perto e não pega o de longe', JSON.stringify(danos(i)));
  t(Math.abs(danos(i, a)[0][2] - 14.4) < 0.01 && danos(i, b)[0]?.[2] === 12, 'dano 14,4 no primeiro e 12 no segundo');
  await espera(40); t(!vivos('olimpo:arena_machadinha_voa').length && anims(i).includes('pegar'), 'volta para a mão'); limpar();
}
{
  const p = jogador(120.5, 0.5); const a = mk('olimpo:satiro', 120.5, 6.5), b = mk('olimpo:satiro', 126.5, 6.5);
  for (let y = 65; y < 69; y++) for (let z = 2; z < 12; z++) BLOCKS.set(`123,${y},${z}`, 'minecraft:stone');
  let i = LOG.length; await usar(p, 'arena_machadinha_bronze'); await espera(30);
  t(danos(i, a).length === 1 && !danos(i, b).length, 'não ricocheteia através de uma parede'); await espera(30); limpar();
}

console.log('Rede: prende');
for (const [n, tk] of [['bronze', 60], ['lendaria', 120]]) {
  const p = jogador(140.5, 0.5); const m = mk('olimpo:satiro_bruto', 140.5, 6.5); m.isOnGround = true;
  let i = LOG.length; await usar(p, 'arena_rede_' + n);
  let k = 0; while (!AA.presoNaRede(m) && k++ < 30) await espera(1);
  t(k < 20 && sons(i).includes('rede_prende'), `rede (${n}) pegou o monstro`, k);
  const ef = desde(i).filter((l) => l[0] === 'effect' && l[1] === m.typeId && l[2] === 'slowness');
  t(ef.some((l) => l[3] === tk && l[4] >= 6), `não sai do lugar por ${tk / 20} s`);
  t(antesHurt(m, p).cancel === true, 'preso não consegue bater');
  await espera(10);
  const r = vivos('olimpo:arena_rede_voa')[0];
  t(r && Math.hypot(r.location.x - m.location.x, r.location.z - m.location.z) < 0.2 && Math.abs(r.location.y - m.location.y) < 0.05 && r.props['olimpo:incl'] === 0, 'a rede fica por cima dele, virada para baixo', JSON.stringify([r?.location, r?.props]));
  await espera(tk - 16); t(AA.presoNaRede(m) && Math.max(...cds(LOG.length - 40, 'rede'), 0) > 200, 'quase no fim: ainda preso e a rede fora da mão');
  await espera(12); t(!AA.presoNaRede(m) && !vivos('olimpo:arena_rede_voa').length && antesHurt(m, p).cancel !== true, 'soltou no tempo certo e voltou a bater');
  t(cds(i, 'rede').at(-1) <= 200 && cds(i, 'rede').at(-1) > 40, 'descansa o que falta dos 10 s', cds(i, 'rede').at(-1));
  limpar();
}
{
  const p = jogador(160.5, 0.5); const b = mk('olimpo:ciclope', 160.5, 6.5, CHEFE); b.getHeadLocation = () => ({ x: b.location.x, y: b.location.y + 3.6, z: b.location.z });
  let i = LOG.length; await usar(p, 'arena_rede_campea'); await espera(20);
  const ef = desde(i).filter((l) => l[0] === 'effect' && l[1] === b.typeId && l[2] === 'slowness');
  t(!AA.presoNaRede(b) && ef.some((l) => l[4] === 1) && antesHurt(b, p).cancel !== true, 'chefão: só fica lento e continua batendo');
  t(vivos('olimpo:arena_rede_voa')[0]?.props['olimpo:tam'] > 1.8, 'a rede estica no tamanho dele'); limpar(); await espera(5);
  const p2 = jogador(180.5, 0.5); i = LOG.length; await usar(p2, 'arena_rede_bronze'); await espera(70);
  t(!vivos('olimpo:arena_rede_voa').length && !danos(i).length && !AA.noAr(p2, 'rede'), 'errou: a rede cai no chão e volta para a mão'); limpar();
}

console.log('Investida e carga');
{
  const p = jogador(200.5, 0.5); const a = mk('olimpo:satiro', 200.5, 3.5), b = mk('olimpo:satiro', 200.9, 6), c = mk('olimpo:satiro', 200.5, -4), longe = mk('olimpo:satiro', 200.5, 14);
  let i = LOG.length; await usar(p, 'arena_xifos_bronze'); await espera(12);
  const andou = p.location.z - 0.5;
  t(andou > 4 && andou < 6.2, 'investida: avança uns 5 blocos', andou.toFixed(2));
  t(danos(i, a).length === 1 && danos(i, b).length === 1 && !danos(i, c).length && !danos(i, longe).length, 'corta quem está na frente, uma vez cada; atrás e longe não');
  t(anims(i).includes('bote') && sons(i).includes('bote'), 'movimento e som da investida'); limpar();
}
{
  const p = jogador(220.5, 0.5); const a = mk('olimpo:satiro', 220.5, 4);
  let i = LOG.length; await usar(p, 'arena_escudo_ferro'); await espera(16);
  const andou = p.location.z - 0.5;
  t(andou > 5 && andou < 7.5, 'carga: corre uns 6 blocos', andou.toFixed(2));
  t(danos(i, a).length === 1 && sons(i).includes('escudada') && a.location.z > 7, 'o monstro leva a pancada e voa longe', a.location.z.toFixed(2));
  limpar();
  const p2 = jogador(240.5, 0.5); const b = mk('olimpo:minotauro', 240.5, 4, CHEFE); i = LOG.length; await usar(p2, 'arena_escudo_ferro'); await espera(16);
  t(p2.location.z < 3 && Math.abs(b.location.z - 4) < 0.8, 'trombou num chefão: ele quase não sai do lugar e você para', [p2.location.z, b.location.z].map((x) => x.toFixed(2)).join(' ')); limpar();
}
{
  const p = jogador(260.5, 0.5); const z = mk('olimpo:satiro', 262, 0.5);
  const semNada = antesHurt(z, p, 10).damage; p.equip.Offhand = new ItemStack('olimpo:arena_escudo_bronze');
  const com = antesHurt(z, p, 10).damage; t(Math.abs(com / semNada - 0.75) < 0.01, 'escudo na segunda mão: 25% menos dano', `${semNada} -> ${com}`); delete p.equip.Offhand; limpar();
}

console.log('Giro, pancada e corte');
{
  const p = jogador(280.5, 0.5); const em = [[2, 0], [-2, 0], [0, 3], [0, -3]].map(([x, z]) => mk('olimpo:satiro', 280.5 + x, 0.5 + z)), longe = mk('olimpo:satiro', 288, 0.5);
  let i = LOG.length; await usar(p, 'arena_machado_campea'); await espera(10);
  t(em.every((m) => danos(i, m).length === 1 && Math.abs(danos(i, m)[0][2] - 13.2) < 0.01) && !danos(i, longe).length, 'giro acerta os 4 em volta (13,2), não o de longe');
  t(anims(i).includes('giro_machado') && em[0].location.x > 283, 'e joga para fora'); limpar();
}
{
  const p = jogador(300.5, 0.5); const a = mk('olimpo:satiro', 300.5, 3), longe = mk('olimpo:satiro', 300.5, 12), b = mk('olimpo:medusa', 303.5, 2, CHEFE);
  let i = LOG.length; await usar(p, 'arena_clava_bronze'); await espera(11);
  t(danos(i, a).length === 1 && danos(i, b).length === 1 && !danos(i, longe).length, 'pancada: pega quem está até 4,5 blocos');
  t(AD.tonto(a) && AD.tonto(b) && !AD.tonto(longe), 'e deixa tonto'); await espera(22); t(!AD.tonto(b) && AD.tonto(a), 'o chefão se recupera na metade do tempo');
  await espera(20); t(!AD.tonto(a), 'os outros em 2 s');
  t(anims(i).includes('esmaga') && anims(i).includes('forte_fp') && sons(i).includes('clava') && desde(i).some((l) => l[0] === 'cmd' && /camerashake/.test(l[1])), 'movimento, som e a tela treme'); limpar();
}
{
  const p = jogador(320.5, 0.5); const a = mk('olimpo:satiro', 320.5, 3), tras = mk('olimpo:satiro', 320.5, -2);
  let i = LOG.length; await usar(p, 'arena_falx_bronze'); await espera(8); const j = LOG.length;
  t(danos(i, a).length === 1 && !danos(i, tras).length, 'corte na frente'); await espera(105);
  t(danos(j, a).filter((l) => l[2] === 1).length === 5, 'sangra 1 por segundo durante 5 s', danos(j, a).length); limpar();
}

console.log('Tridente: puxão');
for (const z0 of [4, 8]) {
  const p = jogador(340.5, 0.5); const m = mk('olimpo:hoplita', 340.5, 0.5 + z0 - 0.2);
  let i = LOG.length; await usar(p, 'arena_tridente_ferro'); await espera(20);
  const d = m.location.z - p.location.z;
  t(danos(i, m).length === 1 && d > 0.8 && d < 2.8, `de ${z0} blocos veio parar na sua frente`, d.toFixed(2)); limpar(); await espera(125);
}
{
  const p = jogador(360.5, 0.5); const b = mk('olimpo:ciclope', 360.5, 6, CHEFE); let i = LOG.length; await usar(p, 'arena_tridente_bronze'); await espera(20);
  t(danos(i, b).length === 1 && b.location.z > 4.5, 'chefão quase não se mexe', b.location.z.toFixed(2)); limpar();
  const p2 = jogador(380.5, 0.5); i = LOG.length; await usar(p2, 'arena_tridente_bronze'); await espera(6);
  t(cds(i, 'tridente').at(-1) === 40 && barra(i).some((x) => /Não fisgou/.test(x)), 'não fisgou ninguém: descansa só 2 s'); limpar();
}

console.log('Arena: prêmio dos chefões');
{
  const N = { chefe1: 'bronze', chefe2: 'ferro', chefe3: 'campea', final: 'lendaria' };
  for (const [k, n] of Object.entries(N)) {
    const vistos = new Set();
    let sempre = true;
    for (let i = 0; i < 400; i++) { const w = AR.sortearPremio(k).filter((x) => /^olimpo:arena_/.test(x.it.typeId)); if (w.length !== 1 || !w[0].it.typeId.endsWith('_' + n)) sempre = false; else vistos.add(w[0].it.typeId); }
    t(sempre && vistos.size === 10, `${k}: sempre UMA arma ${n}, e as 10 podem sair`, vistos.size);
  }
  t(['comum', 'bom', 'otimo', 'raro'].every((k) => AR.sortearPremio(k).every((x) => !/olimpo:arena_/.test(x.it.typeId))), 'nas ondas comuns não vem arma');
  const it = AA.criarArma('rede', 'campea'); t((it.lore ?? []).some((x) => /Prende na rede/.test(x)) && it.lore.some((x) => /5 s/.test(x)), 'a arma vem com o golpe escrito', JSON.stringify(it.lore));
  for (const b of ['minotauro', 'medusa', 'hidra', 'ciclope']) {
    const e = lj(`${BP}/entities/olimpo_${b}.json`)['minecraft:entity'];
    const tab = e.component_groups['olimpo:da_arena']['minecraft:loot'].table;
    const arena = JSON.stringify(lj(`${BP}/${tab}`)), covil = JSON.stringify(lj(`${BP}/${e.components['minecraft:loot'].table}`));
    const lend = /machado_duplo|"olimpo:egide|Arco da Hidra|martelo_ciclope/;
    t(e.events['olimpo:da_arena'].add.component_groups[0] === 'olimpo:da_arena' && !lend.test(arena) && lend.test(covil) && JSON.parse(arena).pools.length === JSON.parse(covil).pools.length - 1, `${b}: na Arena sem arma lendária; no covil continua`);
  }
}

console.log('Sandálias Aladas');
{
  const rec = lj(`${BP}/recipes/sandalias_aladas.json`)['minecraft:recipe_shaped'];
  t(JSON.stringify(rec.pattern) === '["POP","OAO","POP"]' && rec.key.P.item === 'minecraft:feather' && rec.key.O.item === 'minecraft:gold_ingot' && rec.key.A.item === 'olimpo:adamante', 'receita: 4 penas, 4 ouros e 1 Adamante');
  const c = lj(`${BP}/items/sandalias_aladas.json`)['minecraft:item'].components;
  t(c['minecraft:wearable'].slot === 'slot.armor.feet' && c['minecraft:wearable'].protection === 1, 'nos pés, protege como a bota de ouro');
  const pula = (p) => world.afterEvents.playerButtonInput.fire({ player: p, button: 'Jump', newButtonState: 'Pressed' });
  const p = jogador(400.5, 0.5); const kn = (i) => desde(i).filter((l) => l[0] === 'knock');
  let i = LOG.length; p.isOnGround = false; pula(p); t(!kn(i).length, 'sem as sandálias: nada de pulo duplo'); p.isOnGround = true;
  t(antesHurt(undefined, p, 8, 'fall').cancel !== true, 'sem as sandálias: a queda machuca');
  p.equip.Feet = new ItemStack(SA.SANDALIAS); await espera(12);
  t(desde(i).some((l) => l[0] === 'effect' && l[1] === 'minecraft:player' && l[2] === 'speed' && l[4] === 0), 'Velocidade I (20% mais rápido)');
  t(desde(i).some((l) => l[0] === 'msg' && /Sandálias Aladas/.test(l[2])), 'explica na primeira vez');
  t(antesHurt(undefined, p, 8, 'fall').cancel === true, 'queda não machuca');
  // só o pulo duplo (aperta e solta)
  p.isOnGround = false; p.jumpHeld = true; i = LOG.length; pula(p); await espera(3); p.jumpHeld = false; await espera(20);
  t(kn(i).length === 1 && Math.abs(kn(i)[0][4] - 0.6) < 0.01 && anims(i).includes('pulo_duplo'), 'apertou e soltou: só o pulo duplo', kn(i).length);
  t(!desde(i).some((l) => l[0] === 'effect' && l[2] === 'slow_falling'), 'e cai normal (não plana)');
  p.isOnGround = true; await espera(3);
  // segurando: pulo duplo e depois voa até acabar a energia
  p.isOnGround = false; p.jumpHeld = true; i = LOG.length; pula(p); await espera(160);
  const voo = kn(i).length - 1; t(voo >= 98 && voo <= 101, 'segurando: voa 5 s (100 ticks) e acaba', voo);
  t(anims(i).includes('voar') && barra(i).some((x) => /^§fAsas: .*5,0 s|4,9 s/.test(x)) && barra(i).some((x) => /acabou a energia/.test(x)), 'corpo de voo, barra "Asas" com os segundos e o aviso no fim', barra(i)[0]);
  t(desde(i).some((l) => l[0] === 'effect' && l[2] === 'slow_falling'), 'acabou: plana até o chão');
  p.jumpHeld = false; p.isOnGround = true; i = LOG.length; await espera(60);
  t(barra(i).some((x) => /recarregando/.test(x)), 'no chão a barra enche de volta');
  p.isOnGround = false; p.jumpHeld = true; i = LOG.length; pula(p); await espera(40); t(kn(i).length > 25, 'voa de novo'); p.jumpHeld = false; p.isOnGround = true; await espera(60);
  // com graça de Hermes: o voo dele é melhor e continua valendo
  p.setDynamicProperty('olimpo:graca', 'hermes'); p.isOnGround = false; p.jumpHeld = true; i = LOG.length; pula(p); await espera(150);
  t(!anims(i).includes('pulo_duplo') && kn(i).length > 140, 'com a graça de Hermes vale o voo dele (sem limite)', kn(i).length); p.jumpHeld = false; p.isOnGround = true;
}
console.log(`\n${ok} ok, ${falhou} falhou`);
process.exit(falhou ? 1 : 0);
