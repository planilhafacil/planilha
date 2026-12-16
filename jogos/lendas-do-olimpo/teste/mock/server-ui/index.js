// Mock do menu (ActionFormData): a resposta vem de RESPOSTA.selection
import { LOG } from '@minecraft/server';
export const RESPOSTA = { selection: 0, canceled: false };
export class ActionFormData {
  constructor() { this.botoes = []; }
  title(t) { this.t = t; return this; }
  body(b) { this.b = b; return this; }
  button(t, icone) { this.botoes.push([t, icone]); return this; }
  show(p) { LOG.push(['menu', p.name, this.t, this.b, this.botoes.map((x) => x[0])]); return Promise.resolve({ canceled: RESPOSTA.canceled, selection: RESPOSTA.selection }); }
}
