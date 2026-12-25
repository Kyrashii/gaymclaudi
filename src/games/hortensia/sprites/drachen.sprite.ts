import { sheet } from '@sprites';
import { HATS } from '../sim/data';
import { HAT, HORTENSIA, LITTLE, drake } from './parts';

const VIEW = { pitch: 14, light: [-0.5, 0.72, 0.52] as [number, number, number] };
const hero = HATS.map(([id]) => sheet({
  ...VIEW, name: `hort-${id || 'ohne'}`, scale: 21, canvas: [64, 76], centerY: 1.15,
  clips: { idle: { frames: 4, fps: 3 }, happy: { frames: 6, fps: 10 }, eat: { frames: 4, fps: 9 }, blow: { frames: 2, fps: 8 }, sleep: { frames: 4, fps: 2 } },
  build(k) { const d = drake(k, HORTENSIA); HAT[id]?.(k, d.head); const g = k.group([0, 0, 0], d.root); g.rotation.y = 0.34; return { root: g, pose: d.pose }; },
}));
const little = Object.entries(LITTLE).map(([id, look]) => sheet({
  ...VIEW, pitch: 24, name: `kind-${id}`, scale: 11.5, canvas: [40, 42], centerY: 1, clips: { idle: { frames: 4, fps: 3 }, walk: { frames: 6, fps: 9 }, happy: { frames: 6, fps: 10 }, sleep: { frames: 2, fps: 1.4 } },
  build(k) { const d = drake(k, look), g = k.group([0, 0, 0], d.root); g.rotation.y = 0.4; return { root: g, pose: d.pose }; },
}));
export default [...hero, ...little];
