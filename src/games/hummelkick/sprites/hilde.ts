import { S, THREE, type Kit } from '@sprites';
import { eyesOn, type Rig } from './tiere';

/** Hilde, the bumblebee that is too round to fly. Rolls about x when kicked, buzzes when in the air. */
export function hilde(k: Kit): Rig {
  const y = k.mat('#ffc62e', { soft: true }), b = k.mat('#5a3d3a', { soft: true }), w = k.mat('#fff7e4', { soft: true, weight: 1.2 }), wing = k.mat(['#9fc4e8', '#c4def5', '#e4f3ff', '#ffffff', '#ffffff'], { glow: 0.25 }), feeler = k.mat('#4a3140', { weight: 1.5 });
  const ball = k.group([0, 0, 0], k.sdf(S.ball(0, 0, 0, 0.5), (_x, v, z) => { const d = v * 0.72 - z * 0.7; return d < 0.04 ? y : d < 0.17 ? b : d < 0.29 ? y : d < 0.4 ? b : w; }, [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]], 0.05));
  eyesOn(k, ball, { x: 0.17, y: 0.02, z: 0.44, r: 0.09, blush: false });
  const pink = k.mat('#ff8f7a', { weight: 1.6, soft: true }), smile = k.mat('#7a3f35', { flat: true, weight: 1.5, soft: true });
  for (const s of [-1, 1]) ball.add(k.ball(0.075, pink, [0.29 * s, -0.12, 0.38], [1, 0.65, 0.6]));
  ball.add(k.ball(0.05, smile, [0, -0.11, 0.47], [1.3, 0.7, 0.5]));
  for (const s of [-1, 1]) ball.add(k.sdf(S.limb([0.1 * s, 0.4, 0.25], [0.2 * s, 0.62, 0.34], 0.035), feeler, [[-0.35, 0.25, 0.1], [0.35, 0.75, 0.5]], 0.03), k.ball(0.055, feeler, [0.2 * s, 0.64, 0.34]));
  const wings = [-1, 1].map((s) => { const g = k.group([0.16 * s, 0.4, -0.08], k.ball(0.26, wing, [0.22 * s, 0.14, -0.05], [1, 0.32, 0.72])); ball.add(g); return g; });
  const root = k.group([0, 0, 0], k.group([0, 0.5, 0], ball));
  return { root, pose({ a, clip }) { ball.rotation.x = clip === 'roll' ? a : 0; wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (clip === 'flug' ? 0.25 + Math.sin(a) * 0.75 : 0.35); }); } };
}
export type { THREE };
