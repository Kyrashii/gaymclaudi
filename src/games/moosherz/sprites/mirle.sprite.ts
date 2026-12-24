import { S, sheet, type SheetDef } from '@sprites';
import { DIRS, PI, abs, cos, eyes, max, needle, sin, stroke } from './parts';

/** Mirle the dormouse: acorn cap, leaf cape, a tail bigger than her courage. */
function mirle(portrait = false): SheetDef {
  return sheet({
    ...(portrait
      ? { name: 'held', scale: 26, canvas: 72, pitch: 12, centerY: 1.12, clips: { idle: { frames: 6, fps: 7 } }, standalone: true }
      : { name: 'mirle', scale: 12.6, canvas: 72, pitch: 28, centerY: 0.95, dirs: DIRS, contrast: 0.92, clips: { idle: { frames: 6, fps: 7 }, run: { frames: 8, fps: 14 }, slash: { frames: 5, fps: 21, loop: false }, use: { frames: 2, fps: 10, loop: false }, push: { frames: 6, fps: 8 }, rolle: { frames: 6, fps: 20 }, hold: { frames: 2, fps: 3 }, sleep: { frames: 2, fps: 2 } } }),
    build(k) {
      const fur = k.mat('#eba052'), belly = k.mat('#fff1da'), dark = k.mat('#a5603a'), pink = k.mat('#f59a9a', { weight: 1.4 }), leaf = k.mat('#4fa35b'), vein = k.mat('#9ad66b', { weight: 1.4 }), cap = k.mat('#8a5638'), cap2 = k.mat('#a97048'), stem = k.mat('#5f3a2c');

      const body = k.group([0, 0.5, 0]);
      body.add(k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.37, 0.4, 0.33), S.ball(0, -0.12, 0.03, 0.35)), (_x, y, z) => (z > 0.18 && y < 0.24 ? belly : fur), [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]]));
      // Cape: a leaf wrapped around the shoulders, open in front.
      const cape = k.group([0, 0.2, -0.04]);
      cape.add(k.sdf(S.cut(S.cut(S.egg(0, -0.24, -0.06, 0.5, 0.58, 0.46), S.egg(0, -0.3, -0.02, 0.42, 0.55, 0.38), 0.02), S.box(0, -0.3, 0.52, 0.27, 0.9, 0.4), 0.05), (x, y) => (abs(x) < 0.05 || abs(abs(x) * 0.8 + ((y * 5 + 40) % 1) * 0.2 - 0.2) < 0.03 ? vein : leaf), [[-0.65, -0.62, -0.7], [0.65, 0.45, 0.6]], 0.04));
      cape.add(k.ball(0.08, k.mat('#ffd35c', { weight: 2 }), [0, 0.06, 0.4]));
      body.add(cape);

      const head = k.group([0, 1.05, 0.03]);
      head.add(k.sdf(S.melt(0.16, S.egg(0, 0.08, 0, 0.6, 0.5, 0.52), S.egg(0, -0.1, 0.36, 0.22, 0.16, 0.22)), (_x, y, z) => (y < 0.0 && z > 0.2 ? belly : fur), [[-0.8, -0.6, -0.75], [0.8, 0.8, 0.8]]));
      head.add(eyes(k, { x: 0.25, y: 0.06, z: 0.44, r: 0.135, shine: true, weight: 3 }));
      head.add(k.ball(0.055, k.mat('#6b3040', { flat: true, weight: 3, soft: true }), [0, -0.02, 0.59], [1.1, 0.8, 0.6]));
      for (const s of [-1, 1]) {
        head.add(k.ball(0.08, pink, [0.42 * s, -0.09, 0.36], [1, 0.6, 0.5]));
        const ear = k.group([0.46 * s, 0.42, -0.02], k.ball(0.27, fur, [0, 0, 0], [1, 1, 0.45]), k.ball(0.18, pink, [0, -0.01, 0.09], [1, 1, 0.35]));
        ear.rotation.z = -0.3 * s; head.add(ear);
      }
      const hat = k.group([0, 0.42, -0.04]);
      hat.add(k.sdf(S.cut(S.egg(0, 0, 0, 0.45, 0.34, 0.43), S.box(0, -0.42, 0, 1, 0.38, 1), 0.06), (x, y, z) => ((Math.floor((Math.atan2(z, x) / PI) * 9 + 20) + Math.floor(y * 11 + 9)) % 2 ? cap : cap2), [[-0.6, -0.2, -0.6], [0.6, 0.5, 0.6]], 0.04), stroke(k, stem, [[0, 0.3, 0], [0.02, 0.44, 0], [0.12, 0.54, 0]], 0.06, 0.05));
      hat.rotation.z = 0.07; head.add(hat);

      const foot = (s: number) => k.group([0.17 * s, 0.14, 0.02], k.ball(0.15, dark, [0, -0.02, 0.05], [0.95, 0.8, 1.3]));
      const feet = [foot(-1), foot(1)];
      const arm = (s: number) => k.group([0.32 * s, 0.68, 0.06], k.sdf(S.limb([0, 0, 0], [0.09 * s, -0.24, 0.08], 0.11, 0.12), fur, [[-0.4, -0.5, -0.3], [0.4, 0.3, 0.4]]));
      const arms = [arm(-1), arm(1)];
      const blade = k.group([0.09, -0.26, 0.1], needle(k, 1.15)); arms[1].add(blade);
      const tail = k.group([0, -0.2, -0.26], k.sdf(S.melt(0.18, S.limb([0, 0, 0], [0, 0.06, -0.38], 0.12, 0.23), S.limb([0, 0.06, -0.38], [0, 0.5, -0.56], 0.25, 0.27), S.limb([0, 0.5, -0.56], [0, 0.78, -0.42], 0.24, 0.12)), (_x, y, z) => (y > 0.5 && z > -0.7 ? belly : fur), [[-0.5, -0.4, -1], [0.5, 1.1, 0.3]]));
      body.add(tail);

      const root = k.group([0, 0, 0], body, head, ...feet, ...arms);
      return {
        root,
        pose({ a, clip, t, frame }) {
          const run = clip === 'run', push = clip === 'push', s = sin(a), c = cos(a), breathe = run ? 0 : s * 0.018, hop = run ? abs(s) * 0.12 : 0;
          root.position.set(0, hop, 0); root.rotation.set(run ? 0.13 : push ? 0.28 : 0, 0, run ? s * 0.05 : 0);
          body.scale.set(1 - breathe, 1 + breathe, 1 - breathe); body.rotation.set(0, 0, 0);
          head.position.y = 1.05 + (run ? -abs(c) * 0.05 : breathe * 2.2); head.rotation.set(run ? -0.06 : 0, 0, run ? -s * 0.06 : c * 0.02);
          feet.forEach((f, i) => { const q = a + i * PI, m = run ? 1 : push ? 0.6 : 0; f.position.z = 0.02 + sin(q) * 0.26 * m; f.position.y = 0.14 + max(0, cos(q)) * 0.19 * m - hop; f.rotation.x = -cos(q) * 0.5 * m; });
          arms[0].rotation.set(run ? -s * 0.8 : 0, 0, run ? -0.2 : breathe * 2); arms[1].rotation.set(run ? s * 0.8 : 0, 0, run ? 0.2 : -breathe * 2);
          cape.rotation.set(run ? 0.3 + sin(a * 2) * 0.12 : 0.02 + c * 0.02, 0, run ? s * 0.08 : 0);
          tail.rotation.set(run ? -0.25 + sin(a * 2) * 0.12 : 0.02, s * (run ? 0.4 : 0.2), 0);
          for (const m of arms) m.position.y = clip === 'hold' ? 1.12 : 0.68;
          blade.visible = clip === 'slash';
          if (push) for (const m of arms) m.rotation.set(-1.45, 0, 0);
          if (clip === 'use') { arms[1].rotation.set(-1.6 + frame * 0.3, 0, 0); arms[0].rotation.set(0.5, 0, -0.3); root.rotation.x = 0.1; }
          if (clip === 'hold') { for (const m of arms) m.rotation.set(-2.9, 0, 0); arms[0].rotation.z = -0.5; arms[1].rotation.z = 0.5; head.rotation.x = -0.15; root.position.y = frame * 0.04; }
          if (clip === 'slash') {
            // Swing from the right shoulder across to the left, low and wide.
            const u = 1 - (1 - t) ** 2, y = 1.5 - u * 2.9;
            root.rotation.set(0.12, y * 0.42, 0); root.position.z = sin(t * PI) * 0.12;
            arms[1].rotation.set(-1.45, 0, 0); arms[1].rotation.order = 'YXZ'; arms[1].rotation.y = y * 0.55; blade.rotation.set(0.1, 0, 0); blade.rotation.x = PI - 0.05;
            arms[0].rotation.set(0.6, 0, -0.5); feet[1].position.z = 0.2; feet[0].position.z = -0.16;
          } else { arms[1].rotation.order = 'XYZ'; }
          tail.position.set(0, -0.2, -0.26); tail.scale.setScalar(1);
          if (clip === 'rolle') {
            // Curled up into a ball that turns around its own middle.
            const u = t * PI * 2, mid = 0.62;
            root.rotation.set(u, 0, 0); root.position.set(0, 0.6 - cos(u) * mid, -sin(u) * mid);
            head.position.y = 0.86; head.rotation.x = 0.75; body.scale.set(1.06, 0.86, 1.06); cape.rotation.x = 0.1; tail.rotation.set(0.9, 0, 0); tail.position.set(0, -0.1, -0.2); tail.scale.setScalar(0.85);
            feet.forEach((f) => { f.position.set(f.position.x, 0.32, 0.3); f.rotation.x = -1; }); for (const m of arms) m.rotation.set(-1.7, 0, 0);
          }
          if (clip === 'sleep') { root.rotation.set(-1.2, 0, 0); root.position.set(0, 0.3, 0.4); head.position.y = 1.05 + frame * 0.02; }
        },
      };
    },
  });
}
export default [mirle(), mirle(true)];
