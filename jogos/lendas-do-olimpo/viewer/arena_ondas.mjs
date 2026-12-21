// Gera a tabela das 20 ondas (prévia) a partir da lista ONDAS do jogo (scripts/arena.js).
import fs from 'node:fs';
const A = await import(process.argv[2]);
const NOME = { hoplita: 'hoplitas', centauro: 'centauros', aracne: 'aracnes', javali: 'javalis', harpia: 'harpias', automato: 'autômatos', satiro: 'sátiros',
  satiro_bruto: 'sátiros brutos', feiticeira: 'feiticeiras', sombra: 'sombras', salamandra: 'salamandras', furia: 'fúrias', alma_penada: 'almas penadas', guerreiro_tartaro: 'guerreiros do Tártaro' };
const SING = { hoplitas: 'hoplita', aracnes: 'aracne', centauros: 'centauro', javalis: 'javali', harpias: 'harpia', 'autômatos': 'autômato', 'sátiros': 'sátiro', 'sátiros brutos': 'sátiro bruto', feiticeiras: 'feiticeira', sombras: 'sombra', salamandras: 'salamandra', 'fúrias': 'fúria', 'almas penadas': 'alma penada', 'guerreiros do Tártaro': 'guerreiro do Tártaro' };
const CHEFE = { 'olimpo:minotauro': 'Minotauro', 'olimpo:medusa': 'Medusa', 'olimpo:hidra': 'Hidra', 'olimpo:ciclope': 'Ciclope' };
const PREMIO = { comum: 'pão, flechas e ferro', chefe1: '<b>1 Adamante</b> + 8 ouro', bom: 'diamante, ouro e poção de cura', chefe2: '<b>2 Adamantes</b> + 2 diamantes',
  otimo: 'diamantes, esmeraldas e livro encantado', chefe3: '<b>2 Adamantes</b> + prêmio raro', raro: 'diamantes, maçã dourada e netherite',
  final: '<b>5 Adamantes</b> + prêmio raro + <b>Coroa de Louros</b>' };
const ARM = { fogo: 'fogo', fogo_lancas: 'fogo e lanças', rapidas: 'fogo e lanças <i>(mais rápidas)</i>' };
const reforco = (r, o) => {
  if (o.chefe) return o.furioso ? 'chefão furioso' : '—';
  if (!r) return '—';
  const t = [];
  if (r.v) t.push(r.v > 1 ? 'muito mais rápidos' : 'mais rápidos');
  if (r.f) t.push(r.f > 1 ? 'muito mais fortes' : 'mais fortes');
  if (r.r) t.push('mais duros');
  if (o.campeoes) t.push('<b>campeões</b>');
  return t.join(', ');
};
let linhas = '';
A.ONDAS.forEach((o, i) => {
  const n = i + 1;
  const ms = o.m.map(([id, q]) => `${q} ${q === 1 ? SING[NOME[id.replace('olimpo:', '')]] : NOME[id.replace('olimpo:', '')]}`).join(', ');
  const total = o.m.reduce((s, x) => s + x[1], 0);
  const quem = o.chefe ? `<b class="ch">CHEFÃO: ${CHEFE[o.chefe]}${o.furioso ? ' (furioso)' : ''}</b> + ${ms}` : `${ms} <span class="t">(${total})</span>`;
  const larg = Math.round(14 + (n / 20) * 86);
  linhas += `<tr class="${o.chefe ? 'chefe' : ''}"><td class="n">${n}</td><td><div class="dif"><i style="width:${larg}%"></i></div></td><td>${quem}</td><td>${reforco(o.r, o)}</td><td>${o.armadilhas ? ARM[o.armadilhas] : '—'}</td><td>${PREMIO[o.premio]}</td></tr>\n`;
});
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#2b2118;font-family:'DejaVu Sans',sans-serif;width:1600px}
.pg{margin:18px;background:#efe2c2;border:6px solid #8a6a2a;box-shadow:inset 0 0 0 3px #d9b75a;padding:18px 22px 16px}
h1{margin:0 0 4px;font-size:34px;color:#5a3a10;text-align:center}
.s{text-align:center;color:#6a5030;font-size:18px;margin-bottom:12px}
table{width:100%;border-collapse:collapse;font-size:16.5px;color:#2a1c0c}
th{background:#8a6a2a;color:#fff6dc;padding:7px 8px;text-align:left;font-size:17px}
td{padding:5px 8px;border-bottom:1px solid #cdb88a;vertical-align:middle}
td.n{font-weight:bold;font-size:20px;text-align:center;width:38px}
tr.chefe td{background:#f6c9b8}
b.ch{color:#a01010}
.t{color:#7a6040}
.dif{width:110px;height:12px;background:#d8c49a;border:1px solid #8a6a2a}.dif i{display:block;height:100%;background:linear-gradient(90deg,#3c9a3c,#e2c020,#d0301a)}
.pe{margin-top:12px;font-size:17px;color:#4a3418;line-height:1.5}
</style></head><body><div class="pg">
<h1>Arena com ondas — as 20 ondas</h1>
<div class="s">Cada onda é mais difícil que a anterior: mais monstros, monstros mais fortes e, nas ondas altas, armadilhas no chão.</div>
<table><tr><th>Onda</th><th>Dificuldade</th><th>Monstros</th><th>Reforço</th><th>Armadilhas</th><th>Prêmio do baú</th></tr>
${linhas}</table>
<div class="pe"><b>Para começar:</b> ${A.PRECO_ARENA} lingotes de ouro no Altar da Arena. &nbsp;<b>Ao mesmo tempo:</b> no máximo ${A.MAX_VIVOS} monstros vivos (o resto vem quando esses caem).
&nbsp;<b>Descanso:</b> ${A.DESCANSO} s entre as ondas.<br>
<b>Armadilhas:</b> a grade de bronze solta fumaça e faz barulho antes (dá tempo de sair). &nbsp;<b>Placar:</b> guarda a melhor onda de cada jogador.<br>
<b>Coroa de Louros</b> (só quem vence a onda 20): coroa de campeão para a cabeça. &nbsp;Os chefões da arena também contam para as Missões dos deuses.</div>
</div></body></html>`;
fs.writeFileSync(process.argv[3], html);
console.log('ok');
