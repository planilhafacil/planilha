// Barcos gregos num mar simulado: física (arranque, vela, vento, curva, ondas, batida), esporão, piratas, Caríbdis, estaleiro, guardar, voz do Argo.
// Uso: node test_barcos.mjs [parte]   (mar, batida, esporao, piratas, caribdis, estaleiro, argo; sem nada = todas)
import { world, dim, ENTS, LOG, advance, Entity, Player, ItemStack, wdyn, system } from '@minecraft/server';
import { RESPOSTA } from '@minecraft/server-ui';
import { PLANTAS, PRAIA } from '../olimpo/gen/vilas/converte.mjs';
import { REGRAS as COVIL } from './covis_jogo.js';
import * as V from './vilas.js';
import * as B from './barcos.js';
COVIL.chance = 0; V.REGRAS_VILA.chance = V.REGRAS_VILA.chanceMar = 0;
let ok = 0, falhou = 0; const PARTE = process.argv[2];
const t = (c, n) => { if (c) ok++; else { falhou++; if (falhou < 60) console.log('FALHOU:', n); } };
const PERIGO = [B.REGRAS_MAR.piratas, B.REGRAS_MAR.caribdis];
const parte = async (n, f) => { if (!PARTE || PARTE === n) { [B.REGRAS_MAR.piratas, B.REGRAS_MAR.caribdis] = n === 'piratas' ? PERIGO : [0, 0]; limpar(); await f(); } };

// ---------------------------------------------------- mundo: mar até y=62 (fundo 40), com o que cada teste puser
let TERRA = () => 40;      // altura do último bloco sólido
let EXTRA = () => undefined;
const idDe = (x, y, z) => { const e = EXTRA(x, y, z); if (e) return e; const h = TERRA(x, z); return y <= h ? 'minecraft:stone' : y <= 62 ? 'minecraft:water' : 'minecraft:air'; };
let consultas = 0;
dim.getBlock = (l) => { consultas++; const x = Math.floor(l.x), y = Math.floor(l.y), z = Math.floor(l.z), id = idDe(x, y, z); return { x, y, z, typeId: id, isAir: id === 'minecraft:air', isLiquid: id === 'minecraft:water', dimension: dim }; };
dim.getTopmostBlock = (l) => { for (let y = 120; y > 0; y--) { const b = dim.getBlock({ x: l.x, y, z: l.z }); if (!b.isAir) return b; } };
const solido = (x, y, z) => { const i = idDe(Math.floor(x), Math.floor(y), Math.floor(z)); return i !== 'minecraft:water' && i !== 'minecraft:air'; };

// ---------------------------------------------------- física e assentos no simulador
const ASSENTOS = { 'olimpo:trirreme': [-3.28, -2.16, -1.28, 1.47], 'olimpo:argo': [-3.7, -2.44, -1.44, 1.69], 'olimpo:barquinho': [-0.55, 0.75], 'olimpo:navio_pirata': [-2.6, 1.6, 0, -1.4] };
const nasce0 = dim.spawnEntity; let erros = 0;
dim.spawnEntity = (id, l, op) => {
  const e = nasce0(id, l, op); if (!ENTS.includes(e)) ENTS.push(e);
  e.vel = { x: 0, y: 0, z: 0 };
  if (ASSENTOS[id]) { e.families = ['olimpo_barco']; const L = []; e.riders = L; e.ride = { seatCount: ASSENTOS[id].length, getRiders: () => L.slice(), addRider: (m) => { if (!m.isValid || L.length >= ASSENTOS[id].length || m.monta) return false; L.push(m); m.monta = e; return true; }, ejectRider: (m) => { const i = L.indexOf(m); if (i >= 0) L.splice(i, 1); m.monta = undefined; }, ejectRiders: () => { for (const m of L.splice(0)) m.monta = undefined; } }; }
  if (/pirata/.test(id) && !ASSENTOS[id]) e.families = ['olimpo_pirata', 'monster', 'mob'];
  return e;
};
const comp0 = Entity.prototype.getComponent;
Entity.prototype.getComponent = function (c) { if (c === 'minecraft:rideable') return this.ride; if (c === 'minecraft:riding') return this.monta?.isValid ? { entityRidingOn: this.monta } : undefined; if (c === 'minecraft:health' && (this.ride || /arrow|item/.test(this.typeId))) return this.ride ? { currentValue: 100 } : undefined; return comp0.call(this, c); };
Entity.prototype.applyImpulse = function (v) { if (![v.x, v.y, v.z].every(Number.isFinite)) { erros++; return; } if (this instanceof Player) throw new Error('jogador não aceita impulso'); this.vel ??= { x: 0, y: 0, z: 0 }; this.vel.x += v.x; this.vel.y += v.y; this.vel.z += v.z; };
Entity.prototype.applyKnockback = function (h, v) { this.vel ??= { x: 0, y: 0, z: 0 }; this.vel.x += h.x; this.vel.z += h.z; this.emp = { ...h, v }; LOG.push(['knock', this.typeId]); };
Entity.prototype.applyDamage = function (a, o) { this.dano = (this.dano ?? 0) + a; LOG.push(['damage', this.typeId, a, o?.cause, o?.damagingEntity?.typeId]); if (this.vida !== undefined) { this.vida -= a; if (this.vida <= 0) { this.monta?.ride.ejectRider(this); this.remove(); } } return true; };
Entity.prototype.clearVelocity = function () { this.vel = { x: 0, y: 0, z: 0 }; };
let ATRITO = 0.91;
const um = async () => {
  advance(1);
  for (const e of [...ENTS]) if (e.isValid && e.vel && !e.monta && (e.vel.x || e.vel.y || e.vel.z)) { e.location = { x: e.location.x + e.vel.x, y: e.location.y + e.vel.y, z: e.location.z + e.vel.z }; e.vel = { x: e.vel.x * ATRITO, y: e.vel.y * 0.98, z: e.vel.z * ATRITO }; }
  for (const e of ENTS) if (e.riders) e.riders.forEach((m, i) => { const y = (e.rot?.y ?? 0) * Math.PI / 180, z = ASSENTOS[e.typeId][i] ?? 0; m.location = { x: e.location.x - Math.sin(y) * z, y: e.location.y + 1, z: e.location.z + Math.cos(y) * z }; });
  world.hora = (world.hora + 1) % 24000; if (!world.hora) world.dia++;
};
const tick = async (n, f) => { for (let i = 0; i < n; i++) { await um(); if (f && f(i) === false) return i; if (LOG.length > 9000) LOG.splice(0, 5000); if (i % 20 === 0) await new Promise((r) => setImmediate(r)); } return n; };
function limpar() { for (const e of [...ENTS]) { e.monta = undefined; e.isValid = false; } ENTS.length = 0; LOG.length = 0; TERRA = () => 40; EXTRA = () => undefined; ATRITO = 0.91; B.zerarMar(); for (const k of Object.keys(wdyn)) delete wdyn[k]; for (const f of world.afterEvents.weatherChange.subs) f({ dimension: 'overworld', newWeather: 'Clear' }); }
const clima = (w) => { for (const f of world.afterEvents.weatherChange.subs) f({ dimension: 'minecraft:overworld', newWeather: w }); };
const gente = (n, l = { x: 0, y: 63, z: 0 }) => { const p = new Player(n, l, dim); if (!ENTS.includes(p)) ENTS.push(p); return p; };
function navio(tipo = 'olimpo:trirreme', l = { x: 0.5, y: 62.89, z: 0.5 }, yaw = 0) { const e = dim.spawnEntity(tipo, l); e.setRotation({ x: 0, y: yaw }); const p = gente('Teste' + Math.random().toString(36).slice(2, 6), l); e.ride.addRider(p); const s = B.registrar(e); s.yaw = yaw; return { e, p, s }; }
const vel = (s) => s.vel * 20;    // blocos por segundo
const achou = (f) => LOG.some(f);
const ventoFixo = (yaw, alvo) => { let m = [1e9, 0]; for (let h = 0; h < 200000; h += 50) { world.dia = Math.floor(h / 24000); world.hora = h % 24000; const w = B.vento(), d = Math.abs(((w.yaw - yaw - alvo + 540) % 360) - 180); if (d < m[0]) m = [d, h]; } world.dia = Math.floor(m[1] / 24000); world.hora = m[1] % 24000; };

await parte('mar', async () => {
  const { e, p, s } = navio(); ventoFixo(0, 90);
  await tick(30); t(Math.hypot(e.location.x - 0.5, e.location.z - 0.5) < 0.05, 'parado, não anda sozinho'); t(Math.abs(e.location.y - 62.89) < 0.15, 'boia na linha da água ' + e.location.y);
  p.mov = { x: 0, y: 1 }; await tick(20); const v1 = vel(s); await tick(40); const v3 = vel(s); await tick(260); const v15 = vel(s);
  t(v1 > 0.5 && v1 < 3.2, 'começa devagar: ' + v1.toFixed(2)); t(v3 > v1 && v3 < 6.5, 'pega embalo: ' + v3.toFixed(2)); t(v15 > 8.8 && v15 < 12.5, 'vela cheia perto de 10 blocos/s: ' + v15.toFixed(2)); t(s.vela === 1 && e.props['olimpo:vela'] === 4 && e.props['olimpo:remo'] === 2, 'vela aberta aparece');
  const z0 = e.location.z; await tick(20); const real = e.location.z - z0; t(Math.abs(real - vel(s)) < 1.2, `anda o que o painel diz: ${real.toFixed(1)} de ${vel(s).toFixed(1)}`); t(Math.abs(e.location.x - 0.5) < 0.3, 'em linha reta');
  t(achou((l) => l[0] === 'actionbar' && /Vela cheia/.test(l[2])), 'painel do capitão'); t(achou((l) => l[0] === 'som' && /barco\.vela/.test(l[1])) && achou((l) => /barco\.remada/.test(l[1])), 'sons de vela e remo');
  // solta: desliza bastante antes de parar
  p.mov = { x: 0, y: 0 }; const zs = e.location.z; await tick(60); t(vel(s) > 3, 'continua deslizando: ' + vel(s).toFixed(1)); await tick(500); t(Math.abs(vel(s)) < 0.1, 'para sozinho: ' + vel(s).toFixed(2)); t(e.location.z - zs > 12, 'deslizou ' + (e.location.z - zs).toFixed(0)); t(s.vela === 0 && e.props['olimpo:vela'] === 0, 'vela recolhida');
  // freio e ré
  p.mov = { x: 0, y: 1 }; await tick(200); p.mov = { x: 0, y: -1 }; const n = await tick(400, () => s.vel > 0); t(n > 15 && n < 120, 'freia em ' + n + ' ticks'); await tick(80); t(s.vel < -0.05 && s.vel > -0.13 && e.props['olimpo:remo'] === 3, 'ré devagar ' + s.vel.toFixed(3));
  // curva: demora a começar, gira para o lado certo, inclina para fora, raio maior com a vela cheia
  for (const lado of [1, -1]) { p.mov = { x: 0, y: 1 }; await tick(300); const y0 = s.yaw; p.mov = { x: -lado, y: 1 }; await tick(4); const g1 = Math.abs(s.giro); await tick(60); const g2 = Math.abs(s.giro); const dy = ((s.yaw - y0 + 540) % 360) - 180; t(Math.sign(dy) === lado, 'vira para o lado certo'); t(g1 < 0.6 && g2 > 1.2, `curva pesada: ${g1.toFixed(2)} → ${g2.toFixed(2)}`); t(Math.sign(e.props['olimpo:inclina']) === lado && Math.abs(e.props['olimpo:inclina']) >= 5, 'inclina ' + e.props['olimpo:inclina']); const raio = s.vel / (g2 * Math.PI / 180); t(raio > 13 && raio < 30, 'raio da curva ' + raio.toFixed(1)); p.mov = { x: 0, y: 1 }; await tick(80); t(Math.abs(s.giro) < 0.05, 'endireita'); }
  // vento a favor é mais rápido que contra
  const V2 = []; for (const a of [0, 180]) { limpar(); const q = navio(); ventoFixo(0, a); q.p.mov = { x: 0, y: 1 }; await tick(420); V2.push(vel(q.s)); } t(V2[0] > V2[1] + 2, `vento a favor ${V2[0].toFixed(1)} e contra ${V2[1].toFixed(1)}`); t(V2[1] > 6.5, 'contra o vento ainda anda');
  // ondas: calmo quase nada, tempestade balança muito mais
  const alt = async (w) => { limpar(); const q = navio(); clima(w); q.p.mov = { x: 0, y: 1 }; await tick(140); let a = 99, b = -99; await tick(300, () => { a = Math.min(a, q.e.location.y); b = Math.max(b, q.e.location.y); }); return [b - a, q.e.props['olimpo:mar']]; };
  const c = await alt('Clear'), r = await alt('Rain'), T = await alt('Thunder'); t(c[0] < 0.15 && r[0] > c[0] && T[0] > 0.35 && T[0] < 0.9, `ondas: ${[c, r, T].map((x) => x[0].toFixed(2))}`); t(c[1] === 0 && r[1] === 1 && T[1] === 2, 'estado do mar ' + [c[1], r[1], T[1]]);
  // atrito da água diferente: o laço corrige
  limpar(); ATRITO = 0.6; const q = navio(); ventoFixo(0, 90); q.p.mov = { x: 0, y: 1 }; await tick(340); const zz = q.e.location.z; await tick(20); t(Math.abs(q.e.location.z - zz - vel(q.s)) < 1.2, 'mesma velocidade com outro atrito');
  // cada barco no seu ritmo; barquinho não tem vela
  const max = {}; for (const k of ['olimpo:trirreme', 'olimpo:argo', 'olimpo:barquinho']) { limpar(); const w = navio(k); ventoFixo(0, 90); w.p.mov = { x: 0, y: 1 }; await tick(500); max[k] = vel(w.s); } t(max['olimpo:trirreme'] > max['olimpo:argo'] && max['olimpo:argo'] > max['olimpo:barquinho'] && max['olimpo:barquinho'] > 4, 'velocidades ' + JSON.stringify(max));
  // capitão desce: o barco para e fica boiando; passageiro que fica não pilota errado
  limpar(); const w = navio(); w.p.mov = { x: 0, y: 1 }; await tick(200); w.e.ride.ejectRider(w.p); w.p.mov = { x: 0, y: 0 }; await tick(900); t(Math.abs(w.s.vel) < 0.01 && w.s.parado > 40 && Math.abs(w.e.location.y - 62.89) < 0.2, 'sem ninguém: para e boia'); consultas = 0; await tick(200); t(consultas < 200, 'parado quase não gasta: ' + consultas);
  // sinal do joystick trocado é descoberto andando a pé
  limpar(); const j = gente('Pe'); j.isOnGround = true; j.rot = { x: 0, y: 0 }; j.mov = { x: 1, y: 0 }; j.vel = { x: -0.2, y: 0, z: 0 }; for (let i = 0; i < 60; i++) { j.vel = { x: -0.2, y: 0, z: 0 }; await tick(1); } t(B.estadoDoMar().LADO === -1, 'aprende o lado do joystick'); for (let i = 0; i < 120; i++) { j.vel = { x: 0.2, y: 0, z: 0 }; await tick(1); } t(B.estadoDoMar().LADO === 1, 'e volta');
});

await parte('batida', async () => {
  // ilha na frente: bate, não entra na pedra, dá para sair de ré
  TERRA = (x, z) => (z > 60 && z < 90 ? 66 : 40); const { e, p, s } = navio(); p.mov = { x: 0, y: 1 }; let dentro = 0; await tick(420, () => { if (solido(e.location.x, 63, e.location.z + 5.6)) dentro++; });
  t(dentro === 0, 'proa não entrou na pedra ' + dentro); t(e.location.z > 50 && e.location.z < 56, 'encostou ' + e.location.z.toFixed(1)); t(achou((l) => /barco\.encalha/.test(l[1])), 'som da batida'); t(s.casco < 120 && s.casco > 90, 'casco sente: ' + s.casco.toFixed(0)); p.mov = { x: 0, y: -1 }; const z = e.location.z; await tick(120); t(e.location.z < z - 5, 'sai de ré'); 
  p.mov = { x: 0, y: 0 }; await tick(1200); t(s.casco > 100, 'a tripulação remenda ' + s.casco.toFixed(0));
  // navegar às cegas no meio de ilhas: o casco nunca atravessa pedra
  let ruim = 0, passos = 0; for (let k = 0; k < 6; k++) { limpar(); const ilha = (x, z) => Math.sin(x / 9 + k) + Math.cos(z / 11 - k * 2) > 1.25; TERRA = (x, z) => (Math.hypot(x, z) > 16 && ilha(x, z) ? 65 : 40); const w = navio(k % 2 ? 'olimpo:argo' : 'olimpo:trirreme'); w.s.casco = 1e6; const F = w.s.F;
    await tick(1500, (i) => { if (i % 40 === 0) w.p.mov = { x: [-1, 0, 0, 1][Math.floor(Math.random() * 4)], y: Math.random() < 0.8 ? 1 : -1 }; passos++; const a = w.s.yaw * Math.PI / 180, l = w.e.location; for (const d of [-F.popa + 1, -2, 0, 2, F.proa - 1]) if (solido(l.x - Math.sin(a) * d, 63, l.z + Math.cos(a) * d)) { ruim++; break; } }); }
  t(ruim < passos * 0.01, `casco dentro da pedra em ${ruim} de ${passos}`);
  // encalhado na terra: não cai pelo chão, arrasta devagar; no ar: cai e para na água
  limpar(); TERRA = () => 63; const q = navio('olimpo:trirreme', { x: 0.5, y: 66, z: 0.5 }); await tick(80); t(q.e.location.y >= 63.9 && q.e.location.y < 64.4, 'pousou no chão ' + q.e.location.y); q.p.mov = { x: 0, y: 1 }; await tick(100); t(q.s.vel <= 0.051, 'encalhado'); t(achou((l) => l[0] === 'actionbar' && /Encalhado/.test(l[2])), 'avisa');
  limpar(); const a = navio('olimpo:argo', { x: 0.5, y: 66.5, z: 0.5 }); await tick(120); t(Math.abs(a.e.location.y - 62.89) < 0.3, 'caiu e boiou ' + a.e.location.y);
  t(erros === 0, 'nenhum número inválido');
});

await parte('esporao', async () => {
  for (const [v, d] of [[0.1, 4], [0.23, 10], [0.5, 20]]) { limpar(); const { e, p, s } = navio(); const m = dim.spawnEntity('minecraft:drowned', { x: 0.5, y: 62.9, z: 9 }); m.families = ['monster']; p.mov = { x: 0, y: 1 }; await tick(120, () => { s.vel = v; return !m.dano; }); t(m.dano === d, `esporão a ${v}: ${m.dano} (queria ${d})`); t(m.emp && m.emp.z > 0.4, 'empurra para a frente'); const x = m.dano; m.location = { ...e.location, z: e.location.z + 5.8 }; m.vel = { x: 0, y: 0, z: 0 }; await tick(5); t(m.dano === x, 'não machuca o mesmo alvo sem parar'); }
  limpar(); const { e, p, s } = navio(); const L = ['minecraft:villager_v2', 'olimpo:povo_pescador', 'olimpo:trirreme', 'minecraft:item', 'olimpo:cerbero_amigo'].map((id) => dim.spawnEntity(id, { x: 0.5, y: 62.9, z: 7 })); const am = gente('Amigo', { x: 0.5, y: 62.9, z: 7 }); s.vel = 0.5; p.mov = { x: 0, y: 1 }; await tick(6); t([...L, am].every((m) => !m.dano), 'não machuca amigos');
  t(erros === 0, 'nenhum número inválido');
});

await parte('piratas', async () => {
  // não aparecem perto da praia, nem cedo demais; aparecem em alto-mar
  const { e, p, s } = navio(); p.mov = { x: 0, y: 1 }; const n = await tick(30000, () => { s.casco = 120; return !B.estadoDoMar().ATAQUE && !B.estadoDoMar().CARIBDIS; }); t(n > 1400 && n < 30000, 'perigo só depois de navegar bastante: ' + n);
  limpar(); { const q = navio(); q.p.mov = { x: 1, y: 1 }; TERRA = (x, z) => (Math.hypot(x, z) > 60 || (x > 25 && z > 0) ? 66 : 40); await tick(6000); t(!B.estadoDoMar().ATAQUE, 'perto da terra não vem pirata'); }
  // perseguem, encostam, invadem, batem; vencendo ganha o prêmio
  limpar(); { const q = navio(); await tick(10); const A = B.chamarPiratas(q.s); t(!!A, 'navio pirata apareceu'); const NP = A.n.e; t(NP.riders.length === 4, 'tripulação a bordo'); const d0 = Math.hypot(NP.location.x - q.e.location.x, NP.location.z - q.e.location.z); t(d0 > 30 && d0 < 60, 'nasce longe ' + d0.toFixed(0)); for (const m of A.gente) m.vida = 20;
    t(achou((l) => l[0] === 'title' && /Piratas/.test(l[2])), 'aviso'); const k = await tick(2400, () => !q.e.riders.some((m) => /pirata/.test(m.typeId))); t(k < 2000, 'chegaram e pularam a bordo em ' + k); t(q.e.riders.length <= 4, 'cabe'); let mx = 0, longe = 0; q.p.dano = 0; await tick(400, () => { longe = Math.max(longe, Math.hypot(NP.location.x - q.e.location.x, NP.location.z - q.e.location.z)); mx = Math.max(mx, q.e.riders.filter((m) => /pirata/.test(m.typeId)).length); }); t(q.p.dano > 0 && q.p.dano < 200, 'atacam o jogador: ' + q.p.dano); t(longe < 13, 'não se afasta durante a luta: ' + longe.toFixed(1)); t(mx === 2, 'no máximo 2 juntos: ' + mx); t(achou((l) => l[0] === 'anim' && /pirata\.golpe/.test(l[2])), 'movimento do golpe');
    let dist = Math.hypot(NP.location.x - q.e.location.x, NP.location.z - q.e.location.z); t(dist < 9 && dist > 1.8, 'navio encostado, sem atravessar: ' + dist.toFixed(1));
    q.p.slots.fill(undefined); const g = await tick(6000, (i) => { if (i % 60 === 0) { const m = q.e.riders.find((x) => /pirata/.test(x.typeId)); if (m) m.applyDamage(30); else if (i > 1500) NP.riders[0]?.applyDamage(30); } return !!B.estadoDoMar().ATAQUE; }); t(g < 6000, 'luta terminou em ' + g); t(achou((l) => l[0] === 'title' && /vencidos/.test(l[2])), 'vitória'); const dr = q.p.slots.filter((x) => x?.typeId === 'olimpo:dracma').reduce((a, x) => a + x.amount, 0); t(dr >= 12 && dr <= 20, 'dracmas ' + dr); await tick(120); t(!NP.isValid && !ENTS.some((m) => /pirata/.test(m.typeId)), 'navio afunda e some tudo'); t(q.e.isValid, 'meu barco fica'); }
  // afundar com o esporão
  limpar(); { const q = navio(); await tick(10); const A = B.chamarPiratas(q.s), NP = A.n; let bat = 0; for (const m of A.gente) m.vida = 20; for (let i = 0; i < 20 && !NP.afunda; i++) { const f = { x: -Math.sin(NP.yaw * Math.PI / 180), z: Math.cos(NP.yaw * Math.PI / 180) }, r = { x: -f.z, z: f.x }, c0 = NP.casco; q.e.location = { x: NP.e.location.x - r.x * 7.2, y: 62.89, z: NP.e.location.z - r.z * 7.2 }; q.s.yaw = Math.atan2(-r.x, r.z) * 180 / Math.PI; q.s.giro = 0; q.p.mov = { x: 0, y: 1 }; await tick(8, () => { if (NP.casco === c0) q.s.vel = 0.5; }); if (NP.casco < c0) bat++; await tick(40); } t(NP.afunda, 'afundou com o esporão'); t(bat >= 2 && bat <= 4, 'pancadas de vela cheia: ' + bat); await tick(900, (i) => { if (i % 30 === 0) q.e.riders.find((x) => /pirata/.test(x.typeId))?.applyDamage(99); return !!B.estadoDoMar().ATAQUE; }); t(achou((l) => l[0] === 'title' && /vencidos/.test(l[2])), 'vitória afundando'); await tick(100); t(!ENTS.some((m) => /pirata/.test(m.typeId)), 'não sobra pirata'); }
  // todos longe: vão embora sem prêmio. Navio esquecido (jogo fechou no meio) some
  limpar(); { const q = navio(); await tick(10); B.chamarPiratas(q.s); q.e.ride.ejectRiders(); q.p.location = { x: 900, y: 64, z: 900 }; q.e.location = { x: 900, y: 62.89, z: 900 }; await tick(60); t(!B.estadoDoMar().ATAQUE && !ENTS.some((m) => /pirata/.test(m.typeId)), 'vão embora'); t(!achou((l) => /vencidos/.test(l[2] ?? '')), 'sem prêmio');
    const x = dim.spawnEntity('olimpo:navio_pirata', { x: 890, y: 62.89, z: 890 }), y = dim.spawnEntity('olimpo:pirata', { x: 890, y: 63, z: 890 }), c = dim.spawnEntity('olimpo:caribdis', { x: 880, y: 62.89, z: 890 }); x.ride.addRider(y); await tick(41); t(!x.isValid && !y.isValid && !c.isValid, 'esquecidos somem'); }
  // meu barco afunda: ninguém trava
  limpar(); { const q = navio(); await tick(10); B.chamarPiratas(q.s); B.ferirCasco(q.s, 999); await tick(120); t(!q.e.isValid && !q.p.monta, 'afundou'); t(achou((l) => l[0] === 'item' && /planks/.test(l[1])), 'sobram tábuas'); await tick(300); t(!!B.estadoDoMar(), 'segue'); }
  t(erros === 0, 'nenhum número inválido');
});

await parte('caribdis', async () => {
  const cena = async (mov, d0 = 14) => { limpar(); const q = navio('olimpo:trirreme', { x: 0.5, y: 62.89, z: 0.5 }, 180); ventoFixo(180, 90); q.s.casco = 120; await tick(5); B.abrirCaribdis(dim, { x: 0.5, y: 62.89, z: 0.5 + d0 }); q.p.mov = mov; let perto = 99, giro = 0, a0; await tick(700, () => { if (!q.e.isValid) return false; const dx = q.e.location.x - 0.5, dz = q.e.location.z - 0.5 - d0; perto = Math.min(perto, Math.hypot(dx, dz)); const a = Math.atan2(dz, dx); if (a0 !== undefined) { let k = a - a0; if (k > Math.PI) k -= 2 * Math.PI; if (k < -Math.PI) k += 2 * Math.PI; giro += k; } a0 = a; }); const l = q.e.location; return { q, perto, giro, longe: Math.hypot(l.x - 0.5, l.z - 0.5 - d0), casco: q.s.casco }; };
  const parado = await cena({ x: 0, y: 0 }); t(parado.perto < 6, 'parado: puxa até o meio ' + parado.perto.toFixed(1)); t(Math.abs(parado.giro) > 2, 'girando em volta ' + parado.giro.toFixed(1)); t(parado.casco < 120, 'machuca o casco ' + parado.casco);
  const foge = await cena({ x: 0, y: 1 }); t(foge.longe > 30 && foge.casco > 100, `com a vela cheia escapa: ${foge.longe.toFixed(0)} casco ${foge.casco}`);
  // some sozinha, e não dá para machucar
  limpar(); const p = gente('Nada', { x: 12, y: 62.5, z: 0 }); p.isInWater = true; const C = B.abrirCaribdis(dim, { x: 0, y: 62.89, z: 0 }); await tick(60); t(p.emp && p.emp.x < 0, 'puxa quem está nadando'); await tick(820); t(!C.e.isValid && !B.estadoDoMar().CARIBDIS, 'some em uns 40 segundos'); t(C.e.props['olimpo:some'] === true && achou((l) => l[0] === 'msg' && /fundo do mar/.test(l[2])), 'afunda antes de sumir'); t(!achou((l) => l[0] === 'item' || l[0] === 'give'), 'sem prêmio'); t(erros === 0, 'nenhum número inválido');
});

await parte('estaleiro', async () => {
  const P = PLANTAS.litoral(); const cont = (p, id) => p.slots.filter((x) => x?.typeId === id).reduce((a, x) => a + x.amount, 0);
  const encher = (p, L) => { p.slots.fill(undefined); L.forEach(([id, n], i) => { p.slots[i] = new ItemStack(id, n); }); };
  for (let g = 0; g < 4; g++) {
    limpar(); const v = { t: 'litoral', est: 'pronta', cx: 160 + 480 * (40 + 3 * g), cz: -320, y0: 63, g, achados: [] }, ID = `m${40 + 3 * g},-1`;
    const inv = (x, z) => { x -= v.cx; z -= v.cz; for (let i = 0; i < (4 - g) % 4; i++) [x, z] = [-z - 1, x]; return [x, z]; };
    EXTRA = (x, y, z) => { const [a, c] = inv(x, z), b = P.b.get(`${a},${y - 63},${c}`); if (b) return /^(water|alga)$/.test(b.id) ? 'minecraft:water' : b.id === 'air' ? (y <= 62 ? undefined : 'minecraft:air') : 'minecraft:oak_planks'; return c >= PRAIA(a) ? (y <= 62 ? (y < 63 - Math.min(9, 2 + (c - PRAIA(a)) / 3) ? 'minecraft:sand' : 'minecraft:water') : 'minecraft:air') : y <= 62 ? 'minecraft:sand' : 'minecraft:air'; };
    world.setDynamicProperty('olimpo:vila:' + ID, JSON.stringify(v)); V.estadoVila(ID) ?? 0; 
    if (!V.vilasPerto(v.cx, v.cz).length) { const s = V.estadoVila(ID); t(false, 'vila simulada ' + JSON.stringify(s)); continue; }
    Object.assign(V.vilasPerto(v.cx, v.cz)[0][1], v);
    const lc = V.noMundo(v, 17, 1, 1), p = gente('Cap', lc), m = dim.spawnEntity('olimpo:povo_construtor', lc); const falar = async (sel) => { RESPOSTA.selection = sel; for (const f of world.afterEvents.playerInteractWithEntity.subs) f({ player: p, target: m }); await tick(20); };
    encher(p, [['minecraft:oak_planks', 30], ['minecraft:gold_ingot', 12]]); await falar(0); t(!ENTS.some((e) => e.typeId === 'olimpo:trirreme') && cont(p, 'minecraft:oak_planks') === 30, 'sem madeira não constrói nem cobra'); t(achou((l) => l[0] === 'msg' && /faltam 34 madeiras\./.test(l[2])), 'diz o que falta');
    encher(p, [['minecraft:oak_planks', 30], ['minecraft:spruce_log', 20], ['minecraft:gold_ingot', 40]]); await falar(0); const T = ENTS.find((e) => e.typeId === 'olimpo:trirreme'); t(!!T, `giro ${g}: Trirreme na água`); t(cont(p, 'minecraft:oak_planks') === 0 && cont(p, 'minecraft:spruce_log') === 11 && cont(p, 'minecraft:spruce_planks') === 2 && cont(p, 'minecraft:gold_ingot') === 28, `giro ${g}: pagou certo (tora vale 4, com troco) ${p.slots.filter(Boolean).map((x) => x.typeId + x.amount)}`);
    encher(p, [['minecraft:oak_log', 24], ['minecraft:gold_ingot', 24]]); await falar(1); const A = ENTS.find((e) => e.typeId === 'olimpo:argo'); t(!!A, `giro ${g}: Argo na água`); t(p.slots.filter(Boolean).length === 0, 'pagou só com toras');
    for (const e of [T, A]) if (e) { const F = B.FROTA[e.typeId], y = e.rot.y; t(B.cabe(dim, e.typeId, e.location.x, e.location.z, y, 62.89), `giro ${g}: casco todo na água`); const d = Math.hypot(e.location.x - p.location.x, e.location.z - p.location.z); t(d < 60, 'perto do cais ' + d.toFixed(0)); const w = gente('X'); e.ride.addRider(w); w.mov = { x: 0, y: 1 }; const l0 = { ...e.location }; await tick(140); t(Math.hypot(e.location.x - l0.x, e.location.z - l0.z) > 8, `giro ${g}: ${F.nome} consegue sair do cais ${Math.hypot(e.location.x - l0.x, e.location.z - l0.z).toFixed(1)}`); }
    if (T && A) t(Math.hypot(T.location.x - A.location.x, T.location.z - A.location.z) > 8, 'um não nasce em cima do outro');
    await falar(2); await tick(101); const bq = ENTS.filter((e) => e.typeId === 'olimpo:barquinho'); t(bq.length === 3, `giro ${g}: barquinhos no cais ${bq.length}`); await tick(300); t(ENTS.filter((e) => e.typeId === 'olimpo:barquinho').length === 3, 'não ficam multiplicando');
    if (g === 0) { p.mode = 'Creative'; p.slots.fill(undefined); for (let i = 0; i < 9; i++) await falar(0); const n = ENTS.filter((e) => e.typeId === 'olimpo:trirreme').length, it = p.slots.filter((x) => x?.typeId === 'olimpo:barco_trirreme').length; t(it >= 1 && n + it === 10, `cais cheio: vira item (${n} na água, ${it} na bolsa)`); p.mode = 'Survival'; }
    t(!achou((l) => l[0] === 'msg' && /Construtor: §f(Navio bom|Está vendo|O mar anda)/.test(l[2])), 'a frase vai no menu, não repete no chat');
  }
  // guardar e pôr na água
  limpar(); { const { e, p, s } = navio(); e.ride.ejectRiders(); s.casco = 60; e.nameTag = 'Relâmpago'; const usa = (f) => { for (const h of world.afterEvents.playerInteractWithEntity.subs) h({ player: p, target: f }); }; usa(e); t(e.isValid, 'sem agachar não guarda'); p.isSneaking = true; const am = gente('Outro'); e.ride.addRider(am); usa(e); t(e.isValid, 'com gente dentro não guarda'); e.ride.ejectRiders(); usa(e); usa(e); const its = p.slots.filter(Boolean); t(!e.isValid && its.length === 1 && its[0].typeId === 'olimpo:barco_trirreme', 'guardou uma vez só'); p.isSneaking = false;
    p.location = { x: 200, y: 63, z: 0 }; p.rot = { x: 30, y: 90 }; p.getBlockFromViewDirection = () => ({ block: dim.getBlock({ x: 196, y: 62, z: 0 }) }); p.selectedSlotIndex = p.slots.findIndex(Boolean); const usar = () => { for (const h of world.afterEvents.itemUse.subs) h({ source: p, itemStack: p.slots[p.selectedSlotIndex] }); }; usar(); usar(); await tick(12); const N = ENTS.filter((x) => x.typeId === 'olimpo:trirreme'); t(N.length === 1 && !p.slots.some(Boolean), 'voltou para a água e gastou o item'); t(N[0]?.nameTag === 'Relâmpago' && [60, 62].includes(B.BARCOS.get(N[0].id).casco), 'com o mesmo nome e o mesmo casco');
    TERRA = () => 66; p.slots[0] = new ItemStack('olimpo:barco_argo', 1); p.selectedSlotIndex = 0; p.getBlockFromViewDirection = () => ({ block: dim.getBlock({ x: 196, y: 66, z: 0 }) }); await tick(12); usar(); await tick(5); t(p.slots[0] && achou((l) => l[0] === 'actionbar' && /Olhe para a água/.test(l[2])), 'na terra não gasta'); TERRA = (x) => (x > 190 && x < 194 ? 40 : 66); p.getBlockFromViewDirection = () => ({ block: dim.getBlock({ x: 192, y: 62, z: 0 }) }); await tick(12); usar(); await tick(5); t(p.slots[0] && achou((l) => /Não cabe aqui/.test(l[2] ?? '')), 'em rio estreito demais avisa'); }
});

await parte('argo', async () => {
  const { e, p, s } = navio('olimpo:argo'); const disse = (r) => achou((l) => l[0] === 'msg' && /Atena/.test(l[2]) && r.test(l[2]));
  t(B.rumo(0, -10) === 'ao norte' && B.rumo(10, 0) === 'a leste' && B.rumo(0, 10) === 'ao sul' && B.rumo(-10, 0) === 'a oeste' && B.rumo(10, -10) === 'a nordeste', 'rumos');
  world.setDynamicProperty('olimpo:tesouro:abc', JSON.stringify({ x: 0, z: -300, est: 'longe' })); await tick(60); t(disse(/tesouro ao norte/), 'sente o tesouro'); t(achou((l) => l[0] === 'prop' && l[2] === 'olimpo:fala' && l[3] === true), 'a cabeça mexe'); await tick(60); t(e.props['olimpo:fala'] === false, 'e para'); t(achou((l) => /barco\.atena/.test(l[1])), 'voz');
  const m = dim.spawnEntity('minecraft:guardian', { x: 0, y: 60, z: 14 }); m.families = ['monster']; await tick(260); t(disse(/onstro à frente|onstros à frente/), 'avisa monstro'); m.remove(); world.setDynamicProperty('olimpo:templo_mar', JSON.stringify({ x: 120, y: 50, z: 0 })); await tick(400); t(disse(/templo por perto.*a leste/), 'avisa templo');
  B.chamarPiratas(s); await tick(400); t(disse(/Piratas/), 'avisa piratas'); const n = LOG.filter((l) => l[0] === 'msg').length; t(n < 12, 'não fala demais: ' + n);
  limpar(); const q = navio('olimpo:trirreme'); await tick(400); t(!achou((l) => l[0] === 'msg' && /Atena/.test(l[2])), 'a Trirreme não fala'); t(LOG.filter((l) => l[0] === 'msg').length === 1, 'dica uma vez só');
});
console.log(`barcos ${PARTE ?? 'tudo'}: ok ${ok}, falhas ${falhou}`); process.exit(falhou ? 1 : 0);
