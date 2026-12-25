import { sheet } from '@sprites';
import { ROOMS } from '../sim/data';
import { FURNITURE, TONES } from './moebel';

/** Every piece in its three colours, with the camera of the rooms. */
export default ROOMS.flatMap((r) => r.pieces.flatMap((p) => TONES[r.id].map((t, i) => sheet({
  name: `m-${p.id}-${i}`, scale: 20, canvas: [120, 130], pitch: 28, centerY: p.at[2] ? 0.4 : 1.5, light: [-0.35, 0.75, 0.56],
  build(k) { const a = k.mat(t.a), b = k.mat(t.b, { weight: 1.2 }); return { root: k.group([0, 0, 0], ...FURNITURE[p.id](k, a, b, t)) }; },
}))));
