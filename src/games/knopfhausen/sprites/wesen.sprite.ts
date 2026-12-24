import { sheet, type Kit, type Pose } from '@sprites';
import { S, abs, button, cos, sin, turn } from './parts';
import { FURS, HATS, hat, wusel } from './wusel';

const dirs = [0, 45, 90, 135, 180];
function crow(k: Kit) {
  const a = k.mat('#4d4c74'), b = k.mat('#37365a'), o = k.mat('#ffb03a', { weight: 1.4 }), e = k.mat('#2b1d33', { flat: true, weight: 3 }), w = k.mat('#ffffff', { flat: true, weight: 2.4 }), sc = k.mat('#e2574f');
  const body = k.group([0, 0.75, 0], k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.62, 0.5, 0.48), S.ball(-0.42, 0.55, 0.05, 0.4), S.limb([0.4, 0.05, 0], [1.05, -0.1, 0], 0.25, 0.12)), a, [[-1.1, -0.7, -0.7], [1.4, 1.15, 0.7]], 0.05), k.sdf(S.limb([-0.75, 0.52, 0.12], [-1.2, 0.42, 0.16], 0.14, 0.04), o, [[-1.4, 0.2, -0.1], [-0.6, 0.8, 0.4]], 0.04), k.ball(0.13, w, [-0.52, 0.66, 0.36], [1, 1.1, 0.5]), k.ball(0.07, e, [-0.55, 0.66, 0.43]), turn(k.torus(0.36, 0.09, sc, [-0.34, 0.24, 0.03]), 1.35, 0.25, 0));
  const wing = (s: number) => k.group([0.05, 0.12, 0.38 * s], k.sdf(S.melt(0.1, S.egg(0.15, 0, 0.42 * s, 0.4, 0.09, 0.5), S.egg(0.45, 0, 0.55 * s, 0.3, 0.07, 0.35)), b, [[-0.5, -0.3, -1.2], [1, 0.3, 1.2]], 0.05)), wings = [wing(1), wing(-1)], legs = k.group([0, 0, 0], k.tube(0.05, 0.05, 0.35, o, [-0.12, 0, 0.12], 8), k.tube(0.05, 0.05, 0.35, o, [0.15, 0, 0.12], 8), k.ball(0.1, o, [-0.18, 0.04, 0.15], [1.6, 0.5, 1]), k.ball(0.1, o, [0.09, 0.04, 0.15], [1.6, 0.5, 1]));
  body.add(...wings); const root = k.group([0, 0, 0], body, legs);
  return { root, pose({ clip, a: q }: Pose) { const f = clip === 'fly'; legs.visible = !f; wings.forEach((g, i) => { g.rotation.x = f ? (i ? 1 : -1) * sin(q) * 0.9 : (i ? 1 : -1) * -1.25; }); body.position.y = 0.75 + (f ? -sin(q) * 0.1 : abs(sin(q)) * 0.05); body.rotation.z = f ? -0.1 : sin(q) * 0.05; } };
}
export default [
  ...FURS.map((c, i) => sheet({ name: `wusel-${i}`, scale: 13.5, canvas: 40, pitch: 28, dirs, centerY: 0.6, contrast: 0.9, clips: { idle: { frames: 4, fps: 3 }, walk: { frames: 6, fps: 11 }, work: { frames: 4, fps: 7 }, dance: { frames: 6, fps: 8 }, sit: { frames: 2, fps: 1 } }, build: (k) => wusel(k, c) })),
  ...HATS.map((h) => sheet({ name: `hut-${h}`, scale: 13.5, canvas: 40, pitch: 28, dirs, centerY: 0.6, contrast: 0.9, build: (k) => ({ root: hat(k, h) }) })),
  sheet({ name: 'kraehe', scale: 15, canvas: 60, pitch: 26, centerY: 0.8, contrast: 0.9, clips: { idle: { frames: 4, fps: 3 }, fly: { frames: 6, fps: 11 } }, build: crow }),
  sheet({ name: 'hummel', scale: 11, canvas: 20, pitch: 25, centerY: 0, clips: { idle: { frames: 2, fps: 16 } }, build(k) { const y = k.mat('#ffc83c'), b = k.mat('#4a3038'), w = k.mat('#ffffff', { weight: 0.8 }), ws = [-1, 1].map((s) => k.ball(0.26, w, [0.1, 0.42, 0.2 * s], [0.8, 1, 0.3])); return { root: k.group([0, 0, 0], k.sdf(S.egg(0, 0, 0, 0.55, 0.42, 0.4), (x) => (abs(x) < 0.12 || x < -0.36 ? b : y), [[-0.7, -0.6, -0.6], [0.7, 0.6, 0.6]], 0.05), ...ws), pose: ({ frame }) => ws.forEach((o, i) => { o.rotation.x = (i ? 1 : -1) * (frame ? 0.9 : 0.1); }) }; } }),
  /** Speakers for the story, four frames: calm, talking, talking, blink. */
  sheet({ name: 'held-trudi', standalone: true, scale: 66, canvas: 112, pitch: 8, centerY: 0.62, clips: { idle: { frames: 4, fps: 4 } }, build(k) {
    const w = wusel(k, '#ffb07a', true), m = k.mat('#7a3a44', { flat: true, weight: 2.4 }), t = k.mat('#ff7f8f', { weight: 2, flat: true }), mouth = k.group([0, -0.16, 0.43], k.ball(0.07, m, [0, 0, 0], [1, 0.8, 0.4]), k.ball(0.045, t, [0, -0.025, 0.02], [1, 0.6, 0.4])), h = hat(k, 'trudi'); h.position.y -= 0.5; h.scale.set(0.74, 0.95, 0.8); h.rotation.set(-0.06, 0, 0.1); w.body.add(h, mouth);
    const p = button(k, 0.13, '#6fc3e8'); p.position.set(0, -0.33, 0.4); p.rotation.x = 0.4; w.body.add(p);
    return { root: w.root, pose(q) { w.pose({ ...q, clip: 'idle', frame: q.frame }); mouth.scale.y = [0.35, 1.2, 0.7, 0.35][q.frame]; w.arms[1].rotation.z = [0, 0.5, 0.8, 0][q.frame]; w.body.rotation.z = [0, 0.03, -0.03, 0][q.frame]; } };
  } }),
  sheet({ name: 'held-kora', standalone: true, scale: 58, canvas: 112, pitch: 8, centerY: 0.95, clips: { idle: { frames: 4, fps: 4 } }, build(k) {
    const a = k.mat('#4d4c74'), b = k.mat('#37365a'), o = k.mat('#ffb03a'), o2 = k.mat('#e08a2a'), e = k.mat('#2b1d33', { flat: true, weight: 3 }), w = k.mat('#ffffff', { flat: true, weight: 2 }), sc = k.mat('#e2574f');
    const head = k.group([0, 1.12, 0.05], k.sdf(S.melt(0.08, S.egg(0, 0, 0, 0.52, 0.48, 0.45), S.limb([0, 0.42, 0], [0.16, 0.72, -0.05], 0.1, 0.03), S.limb([-0.06, 0.42, 0], [-0.08, 0.64, -0.05], 0.09, 0.03)), a, [[-0.8, -0.7, -0.7], [0.8, 0.9, 0.7]], 0.04), k.sdf(S.limb([0, -0.05, 0.4], [0, -0.13, 0.85], 0.15, 0.03), o, [[-0.3, -0.4, 0.2], [0.3, 0.2, 1]], 0.035)), jaw = k.sdf(S.limb([0, -0.16, 0.38], [0, -0.22, 0.7], 0.1, 0.03), o2, [[-0.3, -0.4, 0.2], [0.3, 0.1, 0.9]], 0.035), eyes: ReturnType<Kit['group']>[] = [];
    for (const s of [-1, 1]) { const g = k.group([0.21 * s, 0.1, 0.38], k.ball(0.13, w, [0, 0, 0], [1, 1.2, 0.5]), k.ball(0.07, e, [0.02 * -s, -0.01, 0.06], [1, 1.2, 0.6])); eyes.push(g); head.add(g); } head.add(jaw);
    const wing = (s: number) => k.group([0.5 * s, 0.75, 0], k.sdf(S.melt(0.1, S.egg(0.05 * s, -0.25, 0.05, 0.16, 0.42, 0.3)), b, [[-0.4, -0.8, -0.4], [0.4, 0.3, 0.5]], 0.04)), wg = [wing(-1), wing(1)], coin = button(k, 0.17, '#ffcf5a'); coin.position.set(0.12, -0.62, 0.3); wg[1].add(coin);
    const root = k.group([0, 0, 0], k.sdf(S.egg(0, 0.45, 0, 0.6, 0.62, 0.5), a, [[-0.8, -0.3, -0.7], [0.8, 1.2, 0.7]], 0.045), turn(k.torus(0.42, 0.13, sc, [0, 0.8, 0.04]), 1.5, 0, 0), k.box(0.2, 0.42, 0.08, sc, [-0.24, 0.52, 0.5]), head, ...wg);
    return { root, pose({ frame, a: q }) { jaw.position.y = [0, -0.1, -0.05, 0][frame]; head.rotation.z = [0, 0.09, -0.06, 0][frame]; for (const g of eyes) g.scale.y = frame === 3 ? 0.2 : 1; wg[1].rotation.z = [0, 0.14, 0.07, 0][frame]; wg[1].rotation.x = -0.3; root.position.y = cos(q) * 0.01; } };
  } }),
];
