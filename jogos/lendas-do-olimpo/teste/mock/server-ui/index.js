// Mock dos menus (ActionFormData e MessageFormData): a resposta vem de RESPOSTA.selection (e RESPOSTA_MSG na confirmação)
import { LOG } from '@minecraft/server';
export const RESPOSTA = { selection: 0, canceled: false, fila: [] }; // fila: respostas, uma por menu, na ordem
export class ActionFormData {
  constructor() { this.botoes = []; }
  title(t) { this.t = t; return this; }
  body(b) { this.b = b; return this; }
  button(t, icone) { this.botoes.push([t, icone]); return this; }
  show(p) { LOG.push(['menu', p.name, this.t, this.b, this.botoes.map((x) => x[0])]); const sel = RESPOSTA.fila && RESPOSTA.fila.length ? RESPOSTA.fila.shift() : RESPOSTA.selection; return Promise.resolve({ canceled: RESPOSTA.canceled, selection: sel }); }
}
export const RESPOSTA_MSG = { selection: 0, canceled: false };
export class MessageFormData {
  title(t) { this.t = t; return this; }
  body(b) { this.b = b; return this; }
  button1(t) { this.b1 = t; return this; }
  button2(t) { this.b2 = t; return this; }
  show(p) { LOG.push(['confirma', p.name, this.t, this.b, [this.b1, this.b2]]); return Promise.resolve({ canceled: RESPOSTA_MSG.canceled, selection: RESPOSTA_MSG.selection }); }
}
