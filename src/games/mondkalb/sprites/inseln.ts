import { S, THREE, seeded, sheet, type Kit, type Mat, type Rig } from '@sprites';
import { LOOKS } from '../view/worlds';
import { flocke } from './calf';
import things from './things.sprite';

const { sin, PI } = Math;
type Spot = [thing: 1 | 2 | 3, x: number, z: number, size: number];
/** What stands on each island, back to front. */
const PLANS: Spot[][] = [
  [[3, -0.75, -0.55, 1.05], [3, 0.8, -0.35, 0.85], [2, 0.1, 0.1, 0.75], [1, -0.6, 0.65, 0.9], [1, 0.85, 0.6, 0.8]],
  [[3, 0.55, -0.6, 1.15], [2, -0.6, -0.35, 1.15], [1, 0.05, 0.6, 0.9], [1, 0.75, 0.5, 0.7], [1, -0.85, 0.55, 0.75]],
  [[3, -0.95, -0.4, 0.9], [3, -0.45, -0.75, 1], [2, 0.65, -0.3, 1], [1, -0.4, 0.45, 1.05], [1, 0.6, 0.65, 0.9]],
  [[3, 0, -0.55, 1.2], [2, -0.85, -0.1, 1], [2, 0.85, -0.1, 0.95], [1, -0.4, 0.7, 0.8], [1, 0.55, 0.7, 0.8]],
  [[3, -0.65, -0.5, 1.15], [2, 0.6, -0.45, 1.15], [2, -0.1, 0.25, 0.85], [1, 0.8, 0.6, 0.85], [1, -0.85, 0.6, 0.8]],
  [[3, 0.6, -0.55, 1.15], [2, -0.8, -0.4, 1.05], [1, -0.15, -0.05, 1.05], [1, 0.65, 0.6, 0.85], [2, -0.6, 0.7, 0.65]],
  [[3, -0.8, -0.3, 1.05], [2, 0.3, -0.6, 1.4], [3, 0.95, 0.05, 0.8], [1, -0.15, 0.6, 1], [1, 0.65, 0.75, 0.7]],
  [[3, 0.55, -0.55, 1.25], [2, -0.65, -0.35, 1.05], [1, 0, 0.35, 1], [2, 0.9, 0.5, 0.7], [1, -0.75, 0.65, 0.8]],
  [[3, -0.5, -0.5, 1.2], [2, 0.75, -0.3, 1.1], [1, 0.1, 0.55, 1.05], [2, -0.95, 0.4, 0.7], [1, 0.9, 0.65, 0.7]],
  [[3, 0.65, -0.45, 1.15], [2, -0.6, -0.35, 1.2], [1, 0.15, 0.55, 1], [1, -0.85, 0.6, 0.75]],
  [[3, -0.75, -0.55, 1.05], [2, 0.75, -0.45, 1.15], [1, -0.85, 0.5, 0.95], [1, 0.8, 0.65, 0.75]],
];
/** One world as a little island: a flat top, rock hanging down, and its scenery. */
function island(k: Kit, i: number): THREE.Object3D {
  const look = LOOKS[i], g = k.group(), rnd = seeded(i * 31 + 5), ground = k.mat(look.ground[0], { soft: true }), light = k.mat(look.ground[2], { soft: true }), rock = k.mat(look.cliff[0]), rock2 = k.mat(look.cliff[1]);
  const hang = Array.from({ length: 7 }, (_, q) => { const a = (q / 7) * PI * 2 + rnd(), r = q ? 0.55 + rnd() * 0.45 : 0; return S.limb([sin(a) * r, -0.35, Math.cos(a) * r * 0.85], [sin(a) * r * 0.8, -1.15 - (q ? rnd() * 0.6 : 1), Math.cos(a) * r * 0.7], 0.4, 0.07); });
  g.add(k.sdf(S.melt(0.12, S.egg(0, -0.5, 0, 1.36, 0.62, 1.15), ...hang), (x, y, z) => (sin(y * 15 + sin(x * 3 + z * 2)) > 0.1 ? rock : rock2), [[-1.6, -2.4, -1.4], [1.6, 0, 1.4]], 0.05));
  g.add(k.sdf(S.cut(S.melt(0.05, S.egg(0, -0.2, 0, 1.55, 0.34, 1.33)), S.box(0, 0.5, 0, 2, 0.5, 2, 0.01), 0.03), (x, _y, z) => (sin(x * 5 + i) * sin(z * 6 + 1) > 0.45 || Math.hypot(x / 1.5, z / 1.3) > 0.93 ? light : ground), [[-1.7, -0.6, -1.5], [1.7, 0.1, 1.5]], 0.045));
  for (const [t, x, z, size] of PLANS[i]) { const o = k.group([x, 0, z], things.find((d) => d.name === `${look.id}-${t}`)!.build(k).root); o.scale.setScalar(size * 0.9); g.add(o); }
  if (look.id === 'watte') { const f = flocke(k), at = k.group([0, 0, 0.35], f.root); f.pose?.({ clip: 'idle', a: 0, t: 0, frame: 0, yaw: 0 }); at.scale.setScalar(1.15); g.add(at); }
  return g;
}
const all = (k: Kit): Rig => { const list = LOOKS.map((_, i) => island(k, i)); return { root: k.group([0, 0, 0], ...list), pose: ({ frame }) => list.forEach((o, i) => (o.visible = i === frame)) }; };
const CLIP = { idle: { frames: LOOKS.length, fps: 1 } };

/** Large for the map. */
export const islands = sheet({ name: 'inseln', standalone: true, scale: 29, canvas: [104, 148], pitch: 30, centerY: 0.2, clips: CLIP, light: [-0.35, 0.8, 0.5], build: all });
/** Small, far away behind the board. */
export const distant = sheet({ name: 'insel', scale: 14, canvas: [54, 74], pitch: 26, centerY: 0.2, clips: CLIP, outline: 'none', contrast: 0.6, build: all });
