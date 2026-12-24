import { S, THREE, sheet, type Kit } from '@sprites';
import { ARMORS, type ArmorId } from '../sim/data';
import { face } from './parts';

const { sin, cos, PI } = Math;
/** Ritter Rollo unrolled: a woodlouse whose shell is his armour. */
export function rollo(k: Kit, colors: [string, string, string], o: { ghost?: boolean } = {}) {
  const base = k.mat(colors[0], { glow: o.ghost ? 0.25 : 0 }), band = k.mat(colors[1], { glow: o.ghost ? 0.25 : 0 }), trim = k.mat(colors[2], { weight: 1.4 }), skin = k.mat('#ffe2be'), belly = k.mat('#f2c89a'), boot = k.mat('#6b4a5c'), gold = k.mat('#f4c04a', { weight: 1.8 });
  const body = k.group([0, 0.62, 0]);
  body.add(k.sdf(S.egg(0, 0, 0.06, 0.4, 0.5, 0.34), (_x, y) => (Math.abs(((y * 6 + 9) % 1) - 0.5) < 0.12 ? skin : belly), [[-0.5, -0.6, -0.4], [0.5, 0.6, 0.5]]));
  // Five plates that overlap like tiles down the back.
  for (let i = 0; i < 5; i++) {
    const y = 0.4 - i * 0.2, w = 0.5 + sin((i / 4) * PI) * 0.12;
    body.add(k.sdf(S.cut(S.egg(0, y, -0.06, w, 0.2, w * 0.95), S.box(0, y, 0.75, 0.42 - i * 0.02, 0.6, 0.62), 0.05), (_x, q) => (q < y - 0.07 ? band : base), [[-0.75, y - 0.25, -0.75], [0.75, y + 0.25, 0.75]], 0.045));
  }
  const buckle = k.ball(0.09, gold, [0, -0.12, 0.42], [1.2, 1, 0.5]); body.add(buckle);
  const head = k.group([0, 1.3, 0.05]);
  head.add(k.ball(0.47, skin, [0, 0, 0], [1.05, 0.95, 0.95]));
  head.add(face(k, { x: 0.19, y: -0.02, z: 0.42, r: 0.125, mouth: 'smile' }));
  // Helmet with the visor pushed up.
  head.add(k.sdf(S.cut(S.egg(0, 0.05, -0.04, 0.56, 0.54, 0.54), S.box(0, -0.2, 0.55, 0.36, 0.4, 0.5, 0.15), 0.05), (_x, y) => (y < -0.28 || Math.abs(y - 0.2) < 0.05 ? band : base), [[-0.75, -0.65, -0.75], [0.75, 0.75, 0.75]], 0.045));
  // A slim visor sits above the eyes like a raised eyebrow.
  const visor = k.torus(0.5, 0.07, band, [0, 0.25, 0.03]); visor.rotation.x = PI / 2 - 0.22; visor.scale.set(1.08, 1.06, 1.3); head.add(visor, k.ball(0.1, gold, [0, 0.34, 0.55], [1, 1, 0.5]));
  const plume = k.group([0, 0.56, 0]); for (let i = 0; i < 5; i++) plume.add(k.ball(0.17 - i * 0.012, trim, [-0.04 - i * 0.12, 0.05 + sin(i * 0.75) * 0.16, -0.03 - i * 0.05], [1.05, 0.95, 0.8])); head.add(plume);
  const feelers = [-1, 1].map((s) => { const f = k.group([0.2 * s, 0.46, 0.22], k.sdf(S.melt(0.03, S.limb([0, 0, 0], [0.12 * s, 0.26, 0.08], 0.035, 0.03), S.ball(0.13 * s, 0.3, 0.09, 0.07)), band, [[-0.3, -0.1, -0.1], [0.3, 0.45, 0.25]], 0.03)); head.add(f); return f; });
  const feet = [-1, 1].map((s) => k.group([0.2 * s, 0.1, 0.08], k.ball(0.15, boot, [0, 0, 0.05], [1, 0.8, 1.35])));
  const arms = [-1, 1].map((s) => k.group([0.42 * s, 0.85, 0.12], k.sdf(S.limb([0, 0, 0], [0.12 * s, -0.24, 0.1], 0.09, 0.11), (_x, y) => (y < -0.13 ? boot : skin), [[-0.35, -0.45, -0.2], [0.35, 0.2, 0.35]], 0.04)));
  // Shield on one arm, sword in the other hand.
  const crest: [number, number][] = [[-0.3, 0.3], [0, 0.36], [0.3, 0.3], [0.28, 0], [0.16, -0.24], [0, -0.38], [-0.16, -0.24], [-0.28, 0]], shield = k.group([0.17, -0.2, 0.26], k.cookie(crest, 0.09, gold), k.cookie(crest.map(([x, y]) => [x * 0.76, y * 0.76]), 0.07, trim, [0, 0, 0.07], 0), k.ball(0.08, gold, [0, 0.03, 0.13], [1, 1, 0.5]));
  shield.rotation.y = 0.2; arms[1].add(shield);
  const sword = k.group([-0.14, -0.26, 0.2], k.tube(0.045, 0.045, 0.2, boot, [0, -0.12, 0], 8), k.box(0.3, 0.07, 0.1, gold, [0, 0.1, 0]), k.box(0.12, 0.62, 0.05, k.mat('#e6eef8', { weight: 1.6 }), [0, 0.44, 0]), k.geo(new THREE.ConeGeometry(0.075, 0.14, 4), k.mat('#e6eef8', { weight: 1.6 }), [0, 0.82, 0]));
  sword.rotation.z = 0.35; arms[0].add(sword);
  const root = k.group([0, 0, 0], body, head, ...feet, ...arms);
  return { root, pose: (a: number) => { const up = sin(a) * 0.025; body.position.y = 0.62 + up; head.position.y = 1.3 + up * 1.8; head.rotation.z = sin(a) * 0.05; plume.rotation.x = cos(a) * 0.12; feelers.forEach((f, i) => { f.rotation.z = sin(a + i * 1.4) * 0.16; }); arms.forEach((m, i) => { m.rotation.x = -0.15 + sin(a + i * PI) * 0.12; }); }, arms, head, body };
}

export default (Object.keys(ARMORS) as ArmorId[]).map((id) => sheet({
  name: `rollo-${id}`, standalone: true, scale: 26, canvas: 72, pitch: 14, centerY: 1.12, contrast: 0.95, clips: { idle: { frames: 6, fps: 6 } },
  build(k) { const r = rollo(k, ARMORS[id].colors, { ghost: id === 'geist' }); const spin = k.group([0, 0, 0], r.root); spin.rotation.y = 0.32; return { root: spin, pose: ({ a }) => r.pose(a) }; },
}));
