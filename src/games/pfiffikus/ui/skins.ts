interface Skin { id: string; name: string; need: 'loeffel' | 'uhr' | 'turm' | 'torte' | 'gast'; much: number; body: string; dot: string; trim: string; knob: string; cheek: string; shoe: string; plain: boolean }
/** Kettles to choose from. Golden spoons, clock medals or metres in the steam tower open them. */
export const SKINS = [
  { id: 'rot', name: 'Emaille', need: 'loeffel', much: 0, body: '#e8504f', dot: '#fff1dc', trim: '#fff1dc', knob: '#ffc83d', cheek: '#ff9b8f', shoe: '#6b3a4a', plain: false },
  { id: 'minze', name: 'Minze', need: 'loeffel', much: 6, body: '#5fc6a5', dot: '#e9fff2', trim: '#f5fff4', knob: '#ff9bb5', cheek: '#ffa9b4', shoe: '#3d6b70', plain: false },
  { id: 'delft', name: 'Porzellan', need: 'loeffel', much: 14, body: '#f3f4ff', dot: '#4f7fd6', trim: '#5b86dd', knob: '#4f7fd6', cheek: '#ffb0b8', shoe: '#3f5a9c', plain: false },
  { id: 'kupfer', name: 'Kupfer', need: 'loeffel', much: 24, body: '#d9824a', dot: '#ffd9a0', trim: '#8a4f3f', knob: '#fff0c8', cheek: '#ffb08a', shoe: '#5b3a3f', plain: true },
  { id: 'rose', name: 'Rosenzeit', need: 'loeffel', much: 36, body: '#ffa8c4', dot: '#fff3f7', trim: '#c95c86', knob: '#ffe27a', cheek: '#ff7f9e', shoe: '#8a4570', plain: false },
  { id: 'nacht', name: 'Gusseisen', need: 'loeffel', much: 50, body: '#6464a0', dot: '#ffd76e', trim: '#ffcf5c', knob: '#ffd76e', cheek: '#e0799a', shoe: '#2b2747', plain: false },
  { id: 'hummel', name: 'Hummel', need: 'turm', much: 100, body: '#ffc93f', dot: '#5b3b33', trim: '#5b3b33', knob: '#fff4d0', cheek: '#ff9a5c', shoe: '#4a2f35', plain: false },
  { id: 'lok', name: 'Dampflok', need: 'turm', much: 250, body: '#3f8f6b', dot: '#ffd76e', trim: '#e8504f', knob: '#ffd76e', cheek: '#ffab8f', shoe: '#2f3a44', plain: true },
  { id: 'taube', name: 'Fliederblau', need: 'uhr', much: 8, body: '#8fa6f0', dot: '#ffe9f4', trim: '#fff6e0', knob: '#ffb14f', cheek: '#ffa3bd', shoe: '#4b4f8f', plain: false },
  { id: 'guss', name: 'Zuckerguss', need: 'loeffel', much: 70, body: '#fff0f4', dot: '#ff8fb4', trim: '#c9a8f0', knob: '#e23b57', cheek: '#ff9bb5', shoe: '#9a6fb0', plain: false },
  { id: 'gold', name: 'Goldkanne', need: 'torte', much: 1, body: '#ffcb4a', dot: '#fff6d0', trim: '#fff3c4', knob: '#e8506f', cheek: '#ff9f6b', shoe: '#a8643a', plain: true },
  { id: 'marmelade', name: 'Marmelade', need: 'gast', much: 10, body: '#c8315c', dot: '#ffd9e2', trim: '#ffd35c', knob: '#8fd06f', cheek: '#ff93a6', shoe: '#7a2347', plain: false },
  { id: 'fest', name: 'Festtag', need: 'gast', much: 30, body: '#8fdcd0', dot: '#ff7f9e', trim: '#fff6e0', knob: '#ffc83d', cheek: '#ffa3b5', shoe: '#7f5ac0', plain: false },
] as const satisfies readonly Skin[];
export type SkinId = (typeof SKINS)[number]['id'];

/** What comes out of the spout. Bought with sugar. */
export const STEAMS = {
  weiss: { name: 'Weißer Dampf', price: 0, colors: [], shape: 'puff' },
  erdbeere: { name: 'Erdbeerdampf', price: 100, colors: ['#ffa8c0', '#ffd0dc'], shape: 'puff' },
  waldmeister: { name: 'Waldmeister', price: 160, colors: ['#8fe0a0', '#d2f7c8'], shape: 'puff' },
  herzen: { name: 'Herzchen', price: 280, colors: ['#ff7f9e', '#ffc4d4'], shape: 'heart' },
  sterne: { name: 'Sternchen', price: 400, colors: ['#ffd84f', '#fff3b8'], shape: 'star' },
  regenbogen: { name: 'Regenbogen', price: 650, colors: ['#ff8a8a', '#ffc86b', '#fff08a', '#93e29b', '#8fc9ff', '#c9a3ff'], shape: 'puff' },
} as const;
export type SteamId = keyof typeof STEAMS;
