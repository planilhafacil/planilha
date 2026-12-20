// Prévia da Parte 2: cada monstro com a arma 3D nova (gira devagar e dá dois golpes)
const G = (a = 1.9, b = 2.8) => [['golpe', a], ['golpe', b]];
window.SEGS = [
  { id: 'hoplita', dur: 3.8, tag: 'MONSTROS', tit: 'Hoplita', sub: 'Lança de bronze com ponta em folha e anéis, e o escudo redondo grego (aspis) com o Λ espartano.', clips: G() },
  { id: 'centauro', dur: 3.8, yaw0: 40, tag: 'MONSTROS', tit: 'Centauro', sub: 'Arco recurvo de madeira, com as pontas de ouro voltando para fora e a corda esticada.', clips: G() },
  { id: 'feiticeira', dur: 3.8, tag: 'MONSTROS', tit: 'Feiticeira', sub: 'Cajado com nós na madeira e uma garra segurando a pedra verde que brilha.', clips: G() },
  { id: 'tritao', dur: 3.8, tag: 'MONSTROS', tit: 'Tritão', sub: 'Tridente de ouro com cabo de madeira, dentes com farpas para fora.', clips: G() },
  { id: 'minotauro', dur: 3.8, tag: 'MONSTROS', tit: 'Minotauro', sub: 'Machado duplo (lábris) de ferro, lâminas em meia-lua, cabo com anéis de bronze e ouro.', clips: G() },
  { id: 'ciclope', dur: 4.2, tag: 'MONSTROS', novo: 'NOVO', tit: 'Ciclope', sub: 'Agora tem um martelo de forja pesado: segura pela ponta do cabo, a cabeça de pedra perto do chão, com o olho gravado.', clips: G(2.2, 3.1) },
  { id: 'furia', dur: 3.8, tag: 'MONSTROS', tit: 'Fúria', sub: 'Chicote de fogo com cabo enrolado em couro e uma tocha de bronze acesa na outra mão.', clips: G() },
  { id: 'guerreiro_tartaro', dur: 3.8, tag: 'MONSTROS', tit: 'Guerreiro do Tártaro', sub: 'Espada escura com fio azul e escudo redondo com um anel de fogo.', clips: G() },
  { id: 'satiro', dur: 3.2, tag: 'MONSTROS', tit: 'Sátiro', sub: 'Espada curta grega de bronze (o sátiro morto leva uma velha e gasta).', clips: G(1.6, 2.4) },
  { id: 'satiro_bruto', dur: 3.2, tag: 'MONSTROS', tit: 'Sátiro bruto', sub: 'Machado duplo de ouro.', clips: G(1.6, 2.4) },
  { id: 'sombra_guerreiro', dur: 3.8, tag: 'MONSTROS', tit: 'Guerreiro do Exército dos Mortos', sub: 'Espada de sombra com fio roxo e escudo de alma.', clips: G() },
  { id: 'hades', dur: 4.0, tag: 'DEUSES', tit: 'Hades', sub: 'Bidente escuro com o brilho roxo das almas subindo pelos dentes. O cabo agora encosta no chão.', clips: G(2.0, 3.0) },
  { id: 'poseidon', dur: 4.0, tag: 'DEUSES', tit: 'Poseidon', sub: 'Tridente de ouro com a luz do mar no meio. O tridente que ele joga é o mesmo da mão.', clips: G(2.0, 3.0) },
  { id: 'cronos', dur: 4.2, tag: 'TITÃ', tit: 'Cronos', sub: 'Foice gigante de titã: lâmina curva para fora do corpo, com o fio brilhando.', clips: G(2.1, 3.1) },
  { id: 'zeus', dur: 3.4, tag: 'DEUSES', tit: 'Zeus', sub: 'O Raio Mestre continua o mesmo (já era 3D).', clips: G(1.8, 2.6) },
];
