import { S, type Kit, type Pose, type Rig, type THREE } from '@sprites';

const { sin, cos, abs, PI, max } = Math;
/** Outline of a crescent of radius `r` that opens to the right. */
export const moonShape = (r: number): [number, number][] => [
  ...Array.from({ length: 17 }, (_, i): [number, number] => { const q = 0.85 + (i / 16) * (2 * PI - 1.7); return [cos(q) * r, sin(q) * r]; }),
  ...Array.from({ length: 11 }, (_, i): [number, number] => { const q = -1.3 - (i / 10) * (2 * PI - 2.6); return [r * (0.45 + cos(q) * 0.76), sin(q) * 0.76 * r]; }),
];
export const CALF_CLIPS = {
  idle: { frames: 8, fps: 7 }, walk: { frames: 6, fps: 15 }, push: { frames: 6, fps: 13 }, scared: { frames: 4, fps: 14 },
  dive: { frames: 7, fps: 13, loop: false }, joy: { frames: 6, fps: 12 }, sleep: { frames: 6, fps: 4 },
};

/** The moon calf: cream coat with night-blue patches, two golden crescent horns, a star on its forehead. */
export function calf(k: Kit, small = false): Rig & { head: THREE.Object3D } {
  const fur = small ? k.mat(['#b88fb8', '#dcb9d8', '#fdeef4', '#fff8fb', '#ffffff']) : k.mat(['#7f7fb8', '#b3b4dc', '#e9e6f7', '#f8f4ff', '#ffffff']), spot = k.mat(small ? '#f58fb6' : '#5b63b8'), pink = k.mat('#f7a9bb', { weight: 1.3 }), blush = k.mat('#ff9db4', { weight: 1.2, soft: true });
  const eye = k.mat('#2a1f4a', { flat: true, weight: 3.4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 8, glow: 0.4, soft: true });
  const gold = k.mat(['#d98a2b', '#f3b23f', '#ffd566', '#ffeaa0', '#ffffff'], { glow: 0.55, weight: 1.6 }), hoof = k.mat('#6a4f7d'), scarf = k.mat(small ? '#6fc6ee' : '#ffb43f', { weight: 1.5 }), closed = k.mat('#2a1f4a', { flat: true, weight: 3.2, soft: true });

  const body = k.group([0, 0.36, 0]);
  body.add(k.sdf(S.melt(0.12, S.egg(0, 0, -0.05, 0.27, 0.25, 0.32), S.ball(0, -0.02, 0.1, 0.24)), (x, y, z) => ((x > 0.06 && z < -0.02 && y > -0.12 && z > -0.3) || (x < -0.14 && z < 0.14 && z > -0.08 && y > -0.05) ? spot : fur), [[-0.4, -0.35, -0.5], [0.4, 0.35, 0.45]], 0.035));
  const collar = k.torus(0.2, 0.065, scarf, [0, 0.17, 0.1]); collar.rotation.x = PI / 2; body.add(collar);
  const bell = k.ball(0.075, gold, [0, 0.08, 0.33]); body.add(bell);
  const tail = k.group([0, 0.08, -0.34], k.sdf(S.limb([0, 0, 0], [0, -0.16, -0.1], 0.03), fur, [[-0.1, -0.3, -0.25], [0.1, 0.1, 0.1]], 0.025), k.ball(0.07, spot, [0, -0.2, -0.12])); body.add(tail);

  const head = k.group([0, 0.72, 0.1]);
  head.add(k.sdf(S.melt(0.1, S.egg(0, 0.06, 0, 0.36, 0.31, 0.29), S.egg(0, -0.11, 0.2, 0.22, 0.14, 0.15)), (x, y, z) => (z > 0.17 && y < -0.03 ? pink : x > 0.09 && y > -0.05 && z < 0.4 ? spot : fur), [[-0.5, -0.4, -0.45], [0.5, 0.5, 0.5]], 0.035));
  const eyes = k.group(), lids = k.group();
  for (const s of [-1, 1]) {
    eyes.add(k.ball(0.07, eye, [0.165 * s, 0.06, 0.255], [0.9, 1.35, 0.5]), k.ball(0.02, shine, [0.165 * s - 0.02, 0.11, 0.295]));
    lids.add(k.box(0.13, 0.03, 0.05, closed, [0.165 * s, 0.04, 0.28]));
    head.add(k.ball(0.06, blush, [0.275 * s, -0.045, 0.2], [1, 0.65, 0.5]), k.ball(0.022, eye, [0.07 * s, -0.08, 0.345]));
    // Crescent horns, opening upwards.
    if (small) head.add(k.ball(0.075, gold, [0.2 * s, 0.34, 0], [1, 1.25, 1])); else head.add(k.sdf(S.melt(0.04, S.limb([0.17 * s, 0.32, 0], [0.27 * s, 0.42, 0], 0.062, 0.055), S.limb([0.27 * s, 0.42, 0], [0.235 * s, 0.57, 0], 0.055, 0.02)), gold, [[Math.min(0.08 * s, 0.4 * s), 0.2, -0.12], [Math.max(0.08 * s, 0.4 * s), 0.65, 0.12]], 0.025));
  }
  const ears = [-1, 1].map((s) => { const e = k.group([0.31 * s, 0.17, -0.02], k.sdf(S.egg(0.12 * s, -0.01, 0, 0.16, 0.085, 0.06), (_x, y, z) => (z > 0.02 && y < 0.03 ? pink : s > 0 ? spot : fur), [[-0.32, -0.15, -0.12], [0.32, 0.15, 0.12]], 0.03)); head.add(e); return e; });
  head.add(k.ball(0.05, gold, [0, 0.22, 0.255], [1, 1.2, 0.5]), eyes, lids);

  const legs = [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.2], [0.14, -0.2]].map(([x, z]) => k.group([x, 0.2, z], k.tube(0.075, 0.08, 0.2, (_x, y) => (y < 0.07 ? hoof : fur), [0, -0.2, 0], 12)));
  const inner = k.group([0, 0, 0], body, head, ...legs), root = k.group([0, 0, 0], inner);
  return {
    root, head,
    pose({ clip, a, t, frame }: Pose) {
      inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.set(1, 1, 1);
      head.position.set(0, 0.72, 0.1); head.rotation.set(-0.12, 0, 0); head.scale.setScalar(1); body.scale.set(1, 1, 1); body.position.y = 0.36;
      legs.forEach((l) => { l.rotation.set(0, 0, 0); l.position.y = 0.2; });
      ears.forEach((e, i) => e.rotation.set(0, 0, (i ? -1 : 1) * 0.15));
      tail.rotation.set(0.2, 0, sin(a) * 0.35);
      const blink = (clip === 'idle' && frame === 6) || clip === 'sleep' || (clip === 'joy');
      eyes.visible = !blink; lids.visible = blink;
      if (clip === 'idle') { const b = sin(a) * 0.02; body.scale.set(1 - b, 1 + b, 1 - b); head.position.y += b * 1.4; ears[0].rotation.z += max(0, sin(a * 2)) * 0.22; }
      else if (clip === 'walk' || clip === 'push') {
        const push = clip === 'push';
        inner.position.y = abs(sin(a)) * (push ? 0.02 : 0.07);
        legs.forEach((l, i) => { const q = a + (i === 0 || i === 3 ? 0 : PI); l.rotation.x = sin(q) * 0.75; l.position.y = 0.2 + max(0, cos(q)) * 0.05; });
        head.rotation.set(push ? 0.5 : -0.12 + sin(a * 2) * 0.05, 0, sin(a) * 0.06); if (push) { head.position.set(0, 0.62, 0.17); inner.rotation.x = 0.1; }
        ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.1 + abs(sin(a)) * 0.4)));
      } else if (clip === 'scared') {
        const j = frame % 2 ? 0.025 : -0.025;
        inner.position.x = j; inner.scale.set(1.08, 0.84, 1.08); head.position.y = 0.62; head.rotation.x = 0.12; ears.forEach((e, i) => (e.rotation.z = (i ? 1 : -1) * -0.75)); eyes.scale.set(1, 1, 1);
      } else if (clip === 'dive') {
        const up = sin(Math.min(1, t * 1.15) * PI); inner.position.y = up * 0.75; inner.rotation.x = t * 1.9; const s = t > 0.55 ? 1 - (t - 0.55) / 0.5 : 1; inner.scale.setScalar(max(0.12, s)); legs.forEach((l, i) => (l.rotation.x = i < 2 ? -0.9 : 0.9)); ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * -0.5));
      } else if (clip === 'joy') {
        inner.position.y = abs(sin(a)) * 0.24; inner.rotation.z = sin(a) * 0.12; ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (0.6 - abs(sin(a)) * 0.9)));
      } else if (clip === 'sleep') {
        const b = sin(a) * 0.03; body.position.y = 0.2; body.scale.set(1.08 - b, 0.86 + b, 1.05); head.position.set(-0.05, 0.37 + b * 0.5, 0.22); head.rotation.set(0.12, 0, 0.16); legs.forEach((l) => (l.position.y = 0.03)); ears.forEach((e, i) => (e.rotation.z = (i ? 1 : -1) * -0.45));
      }
    },
  };
}

/** Flocke, the calf's little sister: smaller, strawberry patches, buds for horns and a big bow. */
export function flocke(k: Kit): Rig {
  const c = calf(k, true), bow = k.mat('#6fc6ee', { weight: 1.6 }), knot = k.mat('#ffe27a', { weight: 1.6 }), tie = k.group([0.02, 0.41, 0.06], k.ball(0.065, knot));
  for (const s of [-1, 1]) tie.add(k.sdf(S.limb([0.05 * s, 0, 0], [0.19 * s, 0.04, 0], 0.04, 0.105), bow, [[Math.min(0, 0.34 * s), -0.15, -0.14], [Math.max(0, 0.34 * s), 0.2, 0.14]], 0.028));
  c.head.add(tie); const root = k.group([0, 0, 0], c.root); root.scale.setScalar(0.8);
  return { root, pose: c.pose };
}

/** Sun-loving house cat; the box's own Krümel. */
export function cat(k: Kit): Rig {
  const fur = k.mat('#fbe7c8'), patch = k.mat('#e08f4c'), dark = k.mat('#a85f3c'), pink = k.mat('#f79aa6', { weight: 2.2 }), eye = k.mat('#33243f', { flat: true, weight: 3.6, soft: true });
  const coat = (x: number, y: number, z: number) => (sin(z * 9 + 1) > 0.35 && y > 0.02 ? patch : x > 0.1 && z < 0.1 ? patch : fur);
  const body = k.group([0, 0.24, 0], k.sdf(S.melt(0.1, S.egg(0, 0, -0.06, 0.24, 0.2, 0.33), S.ball(0, 0.02, 0.12, 0.19)), coat, [[-0.35, -0.3, -0.5], [0.35, 0.3, 0.42]], 0.035));
  const head = k.group([0, 0.46, 0.24], k.sdf(S.egg(0, 0, 0, 0.27, 0.23, 0.21), (x, y) => (y > 0.08 && abs(x) > 0.05 ? patch : fur), [[-0.35, -0.3, -0.3], [0.35, 0.3, 0.3]], 0.035));
  for (const s of [-1, 1]) head.add(k.sdf(S.limb([0.15 * s, 0.13, 0], [0.2 * s, 0.31, 0], 0.09, 0.015), patch, [[Math.min(0, 0.35 * s), 0, -0.15], [Math.max(0, 0.35 * s), 0.4, 0.15]], 0.028));
  head.add(k.ball(0.032, pink, [0, -0.02, 0.215]));
  const open = k.group(), shut = k.group();
  for (const s of [-1, 1]) { open.add(k.ball(0.045, eye, [0.115 * s, 0.035, 0.185], [0.85, 1.3, 0.5])); shut.add(k.box(0.1, 0.028, 0.04, eye, [0.115 * s, 0.025, 0.2])); }
  head.add(open, shut);
  const tail = k.group([0, 0.26, -0.34], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0, 0.1, -0.16], 0.055), S.limb([0, 0.1, -0.16], [0.02, 0.32, -0.18], 0.055, 0.045)), (_x, y) => (y > 0.24 ? dark : patch), [[-0.15, -0.12, -0.35], [0.15, 0.45, 0.12]], 0.03));
  const legs = [[-0.12, 0.16], [0.12, 0.16], [-0.12, -0.22], [0.12, -0.22]].map(([x, z]) => k.group([x, 0.14, z], k.tube(0.06, 0.06, 0.16, fur, [0, -0.15, 0], 10)));
  head.scale.setScalar(1.12);
  const root = k.group([0, 0, 0], body, head, tail, ...legs);
  return {
    root,
    pose({ clip, a }: Pose) {
      const nap = clip === 'nap'; open.visible = !nap; shut.visible = nap;
      body.position.y = nap ? 0.17 : 0.24; head.position.set(0, nap ? 0.3 : 0.46, 0.24); head.rotation.set(nap ? -0.3 : -0.25, 0, nap ? 0.1 : 0);
      const b = sin(a) * 0.035; body.scale.set(1 + (nap ? 0.1 : 0) - b, 1 + b, 1);
      tail.rotation.set(nap ? -1.1 : 0, 0, sin(a) * (nap ? 0.15 : 0.4));
      legs.forEach((l, i) => { l.visible = !nap; l.rotation.x = clip === 'walk' ? sin(a + (i === 0 || i === 3 ? 0 : PI)) * 0.7 : 0; });
      if (clip === 'walk') { body.position.y += abs(sin(a)) * 0.03; head.position.y += abs(cos(a)) * 0.03; }
    },
  };
}
