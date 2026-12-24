/** Kettles to choose from; `spoons` opens them. */
export const SKINS = [
  { id: 'rot', name: 'Emaille', spoons: 0, body: '#e8504f', dot: '#fff1dc', trim: '#fff1dc', knob: '#ffc83d', cheek: '#ff9b8f', shoe: '#6b3a4a', plain: false },
  { id: 'minze', name: 'Minze', spoons: 6, body: '#5fc6a5', dot: '#e9fff2', trim: '#f5fff4', knob: '#ff9bb5', cheek: '#ffa9b4', shoe: '#3d6b70', plain: false },
  { id: 'delft', name: 'Porzellan', spoons: 14, body: '#f3f4ff', dot: '#4f7fd6', trim: '#5b86dd', knob: '#4f7fd6', cheek: '#ffb0b8', shoe: '#3f5a9c', plain: false },
  { id: 'kupfer', name: 'Kupfer', spoons: 24, body: '#d9824a', dot: '#ffd9a0', trim: '#8a4f3f', knob: '#fff0c8', cheek: '#ffb08a', shoe: '#5b3a3f', plain: true },
  { id: 'rose', name: 'Rosenzeit', spoons: 36, body: '#ffa8c4', dot: '#fff3f7', trim: '#c95c86', knob: '#ffe27a', cheek: '#ff7f9e', shoe: '#8a4570', plain: false },
  { id: 'nacht', name: 'Gusseisen', spoons: 50, body: '#6464a0', dot: '#ffd76e', trim: '#ffcf5c', knob: '#ffd76e', cheek: '#e0799a', shoe: '#2b2747', plain: false },
] as const;
export type SkinId = (typeof SKINS)[number]['id'];
