import { S, THREE, sheet, type Kit } from '@sprites';
import { LOOKS, folk, type Look } from './leute.sprite';
import { loco, wagon } from './zug.sprite';
import { PI, abs, at, atan2, big, cos, floor, heart, hypot, rope, sin, turn } from './parts';

/** Frau Schlummer, engine driver and dormouse. */
export const SCHLUMMER: Look = {
  skin: '#c9a892', belly: '#fff3e4', coat: '#4a62a8', paint: (x, y, z, m) => (z > 0.1 && y < -0.02 ? m[1] : null),
  dress(k, h, b, m) {
    const p = k.mat('#ffb4b4', { weight: 1.3 }), n = k.mat('#5a3a4a', { flat: true, weight: 2 }), cap = k.mat('#e2435a'), peak = k.mat('#3a3054'), gold = k.mat('#ffcf4a', { weight: 1.6 }), fluff = k.mat('#a98775');
    for (const s of [-1, 1]) h.add(k.ball(0.27, m[0], [0.48 * s, 0.3, -0.05], [1, 1, 0.45]), k.ball(0.18, p, [0.48 * s, 0.3, 0.06], [1, 1, 0.35]));
    h.add(k.ball(0.07, n, [0, -0.06, 0.49], [1.2, 0.85, 0.6]));
    for (const s of [-1, 1]) for (const q of [0, 1]) h.add(rope(k, [[0.24 * s, -0.12 - q * 0.05, 0.44], [0.6 * s, -0.08 - q * 0.12, 0.42]], 0.014, k.mat('#8d7060'), 8));
    h.add(k.sdf((x, y, z) => Math.max(S.egg(0.02, 0.5, -0.02, 0.44, 0.3, 0.42)(x, y, z), 0.34 - y), cap, [[-0.6, 0.25, -0.6], [0.6, 0.9, 0.6]], 0.04), k.tube(0.42, 0.42, 0.1, (x, _y, z) => (abs(z) > 0 ? peak : x > 9 ? cap : peak), [0, 0.32, 0]), turn(k.ball(0.3, peak, [0, 0.33, 0.36], [1.1, 0.12, 0.7]), 0.2, 0, 0), k.ball(0.075, gold, [0, 0.52, 0.38]));
    for (const y of [0.08, -0.06]) for (const s of [-1, 1]) b.add(k.ball(0.04, gold, [0.24 * s, y, 0.27]));
    b.add(turn(k.torus(0.2, 0.06, k.mat('#ffcf6a'), [0, 0.28, 0.06]), PI / 2, 0, 0));
    b.add(k.sdf(S.melt(0.2, S.limb([0.1, -0.2, -0.25], [0.62, 0, -0.3], 0.1, 0.17), S.limb([0.62, 0, -0.3], [0.74, 0.62, -0.3], 0.19, 0.24)), (x, y) => (sin(x * 14 + y * 20) > 0.5 ? fluff : m[0]), [[-0.2, -0.5, -0.7], [1.15, 1.05, 0.1]], 0.05));
  },
};
const cover = (k: Kit) => {
  const flat = (c: string) => k.mat(c, { flat: true, soft: true }), sky = ['#ffd9a8', '#ffc2a8', '#f7a6b4', '#c993c9'].map(flat), sun = flat('#fff3cf'), hill = [k.mat('#8fd07a', { soft: true }), k.mat('#74bf72', { soft: true })], root = k.group();
  root.add(k.geo(new THREE.PlaneGeometry(9, 9, 220, 220), (x, y) => { const q = hypot(x + 1.15, y - 0.75); return q < 0.72 ? sun : sky[Math.min(3, Math.max(0, floor(q * 0.95 + 0.06 * sin(x * 20) * sin(y * 20) - 0.5)))]; }, [0, 1.9, -5]));
  root.add(k.ball(3.4, hill[1], [2.6, -2.35, -3.4], [1.1, 1, 0.4]), k.ball(3, hill[0], [-2.6, -2.1, -3], [1.1, 1, 0.4]));
  root.add(k.box(9, 0.1, 6, hill[0], [0, -0.12, 0]));
  const rail = k.mat('#a9aecb'), tie = k.mat('#9a6a4e'), tr = k.group([0.1, 0, 0.35]); tr.rotation.y = 0.62;
  for (const s of [-1, 1]) tr.add(k.box(0.1, 0.1, 14, rail, [0.42 * s, 0.05, 0])); for (let i = -12; i < 12; i++) tr.add(k.box(1.4, 0.08, 0.24, tie, [0, -0.02, i * 0.52]));
  const l = loco(k); l.root.position.set(0, 0.08, 0.95); big(l.root as THREE.Group, 1.42); tr.add(l.root);
  const w1 = wagon(k), w2 = wagon(k); big(at(w1, 0, 0.08, -1.75), 1.42); big(at(w2, 0, 0.08, -3.85), 1.42); tr.add(w1, w2);
  const a = folk(k, LOOKS[0]), b = folk(k, LOOKS[3]); big(at(a.root, 0, 1.45, -1.75), 1.35).rotation.y = -0.4; big(at(b.root, 0, 1.45, -3.85), 1.35).rotation.y = -0.4; tr.add(a.root, b.root); root.add(tr);
  const puff = k.mat('#ffffff', { soft: true }), pink = k.mat('#ff8fae', { soft: true }), puffs = [0, 1, 2, 3].map((i) => { const q = i === 1 ? k.cookie(heart(1), 0.2, pink) : k.ball(0.5, puff); root.add(q); return q; });
  return { root, pose(p: { t: number; a: number; clip: string; frame: number; yaw: number }) {
    l.spin(p.t); l.root.position.y = 0.08 + abs(sin(p.a)) * 0.04; a.pose({ ...p, clip: 'sitz' }); b.pose({ ...p, clip: 'sitz', a: p.a + 2 });
    puffs.forEach((q, i) => { const u = (i + p.t) / 4; q.position.set(1.42 + sin(u * 5) * 0.28, 2.5 + u * 2, 0.4); const s = (i === 1 ? 1.1 : 0.36) * (0.4 + u * 0.75); q.scale.set(s, s, s); });
  } };
};
export default [
  sheet({ name: 'schlummer', scale: 38, canvas: 112, pitch: 12, centerY: 0.95, clips: { idle: { frames: 4, fps: 4 }, redet: { frames: 4, fps: 7 }, froh: { frames: 6, fps: 11 }, winkt: { frames: 4, fps: 6 }, schlaf: { frames: 4, fps: 2 } }, build: (k) => folk(k, SCHLUMMER) }),
  sheet({ name: 'cover', standalone: true, scale: 25, canvas: 128, pitch: 20, centerY: 1.5, outline: 'none', light: [-0.4, 0.75, 0.52], clips: { idle: { frames: 6, fps: 6 } }, build: cover }),
];
