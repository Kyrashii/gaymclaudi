import { sheet, type Rig as Any } from '@sprites';
import { TIERE, tier } from './tiere';
import { hilde } from './hilde';

const ids = Object.keys(TIERE);
const lauf = ids.map((id) => sheet({ name: id, scale: 14.5, canvas: 64, pitch: 28, centerY: 0.8, dirs: [0, 45, 90, 135, 180], contrast: 0.95, clips: { idle: { frames: 4, fps: 5 }, run: { frames: 6, fps: 13 }, kick: { frames: 4, fps: 15, loop: false }, dive: { frames: 2, fps: 9, loop: false } }, build: (k) => tier(k, id) }));
const froh = ids.map((id) => sheet({ name: `${id}-froh`, scale: 14.5, canvas: 64, pitch: 28, centerY: 0.9, dirs: [0], contrast: 0.95, clips: { jubel: { frames: 6, fps: 11 }, sturz: { frames: 4, fps: 7 }, traurig: { frames: 2, fps: 2 } }, build: (k) => tier(k, id) }));
/** One strip with everybody's face, in the order of TIERE, Hilde last. */
const koepfe = sheet({
  name: 'koepfe', standalone: true, scale: 27, canvas: 56, pitch: 12, centerY: 1.3, dirs: [14], clips: { idle: { frames: ids.length + 1, fps: 1 } },
  build(k): Any { const all = [...ids.map((id) => tier(k, id)), hilde(k)]; all[ids.length].root.scale.setScalar(1.45); all[ids.length].root.position.y = 0.3; const root = k.group([0, 0, 0], ...all.map((r) => r.root)); return { root, pose(p) { all.forEach((r, i) => { r.root.visible = i === p.frame; r.pose({ ...p, clip: i === ids.length ? 'flug' : 'idle', a: 0, t: 0 }); }); } }; },
});
export default [...lauf, ...froh, koepfe];
