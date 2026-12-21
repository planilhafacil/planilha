// Lendas do Olimpo — movimentos do jogador (Parte 3 do realismo).
// As animações ficam em RP/animations/olimpo_jogador.animation.json (geradas por gen/anims_jogador.py) e são
// SOMADAS às do Minecraft: o add-on não troca o jogador, então funciona com qualquer skin e não briga com outros
// add-ons de animação. Aqui o script toca cada uma na hora certa:
//   - passo (sempre ligado): passada humana, pés no chão, quadril e ombros, peso das armas pesadas;
//   - corrida: quando começa a correr (sai sozinha, suave, quando para);
//   - pulo, queda (de 3 blocos para cima) e pouso (leve ou forte, pela velocidade da queda);
//   - golpes das armas em combo de 3 (espada, lança/tridente/bidente, machado/martelo, foice), golpe para cima,
//     pancada no chão, esquiva e defesa perfeita (combate.js chama as funções daqui).
// Na 1ª pessoa só valem as animações "_fp" (o braço da tela); as outras se desligam sozinhas (v.is_first_person).
import { world, system, EntitySwingSource } from '@minecraft/server';

const A = 'animation.olimpo.jogador.';
/** cada controlador toca uma animação por vez (uma nova no mesmo controlador troca a anterior) */
const CTL = { passo: 'olimpo_passo', corrida: 'olimpo_corrida', corpo: 'olimpo_corpo', golpe: 'olimpo_golpe', fp: 'olimpo_golpe_fp' };
const JANELA = 30; // 1,5 s entre um golpe e outro continua o combo (igual ao combate)
const CIMA_RECARGA = 30;

/** golpes de cada tipo de arma (o 3º é o forte) — igual a gen/anims_jogador.COMBO */
export const COMBO = {
  espada: ['corte', 'volta', 'forte'],
  haste: ['estocada', 'estocada', 'investida'],
  pesada: ['pesado', 'pesado2', 'esmaga'],
  foice: ['ceifa', 'ceifa2', 'esmaga'],
};
/** o braço da tela (1ª pessoa) para cada golpe — igual a gen/anims_jogador.FP_DE */
export const FP_DE = {
  corte: 'corte_fp', volta: 'volta_fp', forte: 'forte_fp', estocada: 'estocada_fp', investida: 'estocada_fp',
  pesado: 'corte_fp', pesado2: 'volta_fp', esmaga: 'forte_fp', ceifa: 'corte_fp', ceifa2: 'volta_fp',
  para_cima: 'cima_fp', defesa: 'defesa_fp', pancada: 'pancada_fp',
};

/** @template T @param {() => T} f @returns {T | undefined} */
function safe(f) { try { return f(); } catch (e) { return undefined; } }
const agora = () => system.currentTick;

/** Tipo de arma pelo item da mão (as lanças novas do Minecraft já têm movimentos próprios e ficam de fora). */
export function categoria(id) {
  if (!id) return null;
  if (id === 'olimpo:foice_cronos') return 'foice';
  if (/^olimpo:(lanca_bronze|lanca_atena|tridente_poseidon|bidente_hades|arena_(lanca|tridente)_[a-z]+)$/.test(id) || id === 'minecraft:trident') return 'haste';
  if (/^olimpo:(machado_duplo|martelo_ciclope|arena_(machado|clava)_[a-z]+)$/.test(id) || /^minecraft:[a-z_]+_axe$/.test(id) || id === 'minecraft:mace') return 'pesada';
  if (/^olimpo:(espada_[a-z_]+|raio_mestre|caduceu_hermes|arena_(xifos|falx|machadinha|escudo|dardos)_[a-z]+)$/.test(id) || /^minecraft:[a-z_]+_sword$/.test(id)) return 'espada';
  return null;
}

/** @type {Map<string, any>} */
const EST = new Map();
function E(p) {
  let s = EST.get(p.id);
  if (!s) {
    // o passo entra 2 s depois de o jogador aparecer (o jogo já carregou o boneco)
    s = { n: 0, ultimo: -1e9, cimaProx: 0, acerto: null, chao: true, vyMin: 0, caindo: false, corre: false, mergulho: -1e9, passoEm: agora() - 560 };
    EST.set(p.id, s);
  }
  return s;
}
function tocar(p, nome, ctl, opcoes = {}) {
  safe(() => p.playAnimation(A + nome, { controller: CTL[ctl], blendOutTime: 0.15, ...opcoes }));
}
function montado(p) { return !!safe(() => p.getComponent('minecraft:riding')?.entityRidingOn); }
function solto(p) { return !montado(p) && !safe(() => p.isInWater || p.isGliding || p.isFlying || p.isSwimming || p.isClimbing || p.isSleeping); }

// ------------------------------------------------------------------ golpes
/** O combate avisa qual golpe do combo acertou (1, 2 ou 3) e se foi o golpe para cima. */
export function marcarGolpe(p, n, cima) {
  E(p).acerto = { t: agora(), n: Math.max(1, Math.min(3, n)), cima: !!cima };
}
/** Toque de ataque com uma arma: escolhe o golpe do combo e toca o movimento (3ª pessoa e braço da tela). */
export function aoBalancar(p, item, fonte) {
  if (fonte !== EntitySwingSource.Attack && fonte !== EntitySwingSource.None) return;
  const cat = categoria(item?.typeId);
  if (!cat || !solto(p)) return;
  const s = E(p);
  const t = agora();
  let n, cima;
  if (s.acerto && t - s.acerto.t <= 1) ({ n, cima } = s.acerto);
  else {
    n = t - s.ultimo <= JANELA ? (s.n % 3) + 1 : 1;
    cima = !!safe(() => p.isSneaking) && t >= s.cimaProx;
  }
  s.n = n; s.ultimo = t;
  if (cima) s.cimaProx = t + CIMA_RECARGA;
  const nome = cima ? 'para_cima' : COMBO[cat][n - 1];
  tocar(p, nome, 'golpe');
  tocar(p, FP_DE[nome], 'fp');
  return nome;
}
/** Movimento de um poder de arma (armas dos deuses: giro, arremesso, pegar, erguer, puxar_arco, tocar_lira):
 *  o corpo (3ª pessoa) e o braço da tela (1ª pessoa) juntos. Armas da Arena: bote, carga, corte_largo, giro_machado,
 *  puxao, lancar_rede, arremesso_curto e esmaga; Sandálias Aladas: pulo_duplo. */
export function tocarMovimento(p, nome) {
  if (!solto(p)) return false;
  tocar(p, nome, 'golpe');
  tocar(p, FP_DE[nome] ?? nome + '_fp', 'fp');
  return true;
}
/** Sandálias Aladas: o corpo deitado para a frente enquanto voa (sai sozinho quando pousa). */
export function aoVoar(p) {
  tocar(p, 'voar', 'corpo', { stopExpression: 'q.is_on_ground || q.is_in_water || q.is_gliding || q.is_riding', blendOutTime: 0.25 });
}
/** Pancada no chão: bateu caindo -> ergue a arma com as duas mãos até o chão. */
export function aoMergulho(p) {
  const s = E(p);
  s.mergulho = agora();
  tocar(p, 'mergulho', 'corpo', { stopExpression: 'q.is_on_ground || q.is_in_water || q.is_riding', blendOutTime: 0.05 });
}
export function aoImpacto(p) {
  E(p).mergulho = agora();
  tocar(p, 'pancada', 'corpo');
  tocar(p, 'pancada_fp', 'fp');
}
/** Esquiva: o corpo se joga para o lado para onde ela vai (d = direção no chão). */
export function aoEsquivar(p, d) {
  const f = safe(() => p.getViewDirection()) ?? { x: 0, y: 0, z: 1 };
  const l = Math.hypot(f.x, f.z) || 1;
  const fx = f.x / l, fz = f.z / l;
  const frente = d.x * fx + d.z * fz;
  const lado = d.x * -fz + d.z * fx; // + = direita de quem olha
  const nome = Math.abs(lado) >= Math.abs(frente) ? (lado > 0 ? 'esquiva_dir' : 'esquiva_esq') : (frente > 0 ? 'esquiva_frente' : 'esquiva_tras');
  tocar(p, nome, 'golpe');
  return nome;
}
/** Defesa perfeita: firma atrás do escudo e aguenta o tranco. */
export function aoDefender(p) {
  tocar(p, 'defesa', 'golpe');
  tocar(p, 'defesa_fp', 'fp');
}

// ------------------------------------------------------------------ andar, correr, pulo, queda e pouso
system.runInterval(() => {
  const t = agora();
  for (const p of world.getAllPlayers()) {
    if (!safe(() => p.isValid)) continue;
    const s = E(p);
    // o passo fica sempre ligado; de 30 em 30 s ele é tocado de novo (se o jogo tiver limpado ao renascer etc.)
    if (t - s.passoEm >= 600) { s.passoEm = t; tocar(p, 'passo', 'passo', { stopExpression: '0', blendOutTime: 0 }); }
    const livre = solto(p);
    const corre = livre && !!safe(() => p.isSprinting);
    if (corre && !s.corre) {
      tocar(p, 'corrida', 'corrida', { stopExpression: '!q.is_sprinting || q.is_riding || q.is_swimming || q.is_gliding || q.is_sneaking', blendOutTime: 0.3 });
    }
    s.corre = corre;
    const chao = !!safe(() => p.isOnGround);
    const v = safe(() => p.getVelocity()) ?? { x: 0, y: 0, z: 0 };
    if (!livre) { s.chao = chao; s.vyMin = 0; s.caindo = false; continue; }
    if (!chao) {
      // saiu do chão subindo: pulo
      if (s.chao && v.y > 0.25 && t - s.mergulho > 2) tocar(p, 'pulo', 'corpo', { blendOutTime: 0.2 });
      s.vyMin = Math.min(s.vyMin, v.y);
      // caindo de verdade (já caiu ~2,5 blocos): braços abertos se equilibrando
      if (!s.caindo && v.y < -0.55 && t - s.mergulho > 80) {
        s.caindo = true;
        tocar(p, 'queda', 'corpo', { stopExpression: 'q.is_on_ground || q.is_in_water || q.is_gliding || q.is_riding', blendOutTime: 0.08 });
      }
    } else if (!s.chao) {
      // pousou (a pancada no chão tem o movimento dela)
      if (t - s.mergulho > 80) {
        if (s.vyMin < -0.62) tocar(p, 'pouso_forte', 'corpo');   // 3 blocos ou mais (já machuca)
        else if (s.vyMin < -0.3) tocar(p, 'pouso_leve', 'corpo'); // pulo comum ou degrau
      }
      s.vyMin = 0; s.caindo = false;
    }
    s.chao = chao;
  }
}, 1);

// renasceu ou mudou de dimensão: toca o passo de novo 2 s depois
world.afterEvents.playerSpawn.subscribe((ev) => { E(ev.player).passoEm = agora() - 560; });
world.afterEvents.playerDimensionChange.subscribe((ev) => { E(ev.player).passoEm = agora() - 560; });
world.afterEvents.playerLeave.subscribe((ev) => { EST.delete(ev.playerId); });
