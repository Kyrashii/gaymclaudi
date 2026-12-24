import { S, THREE, sheet, type Clip, type Kit, type Rig } from '@sprites';
import { DIRS, PI, abs, cos, eyes, max, sin, squash, stroke, type V } from './parts';

const foe = (name: string, build: (k: Kit) => Rig, o: { clips?: Record<string, Clip>; scale?: number; canvas?: number; centerY?: number; dirs?: number[] } = {}) =>
  sheet({ name, scale: o.scale ?? 12.5, canvas: o.canvas ?? 64, pitch: 32, centerY: o.centerY ?? 0.6, dirs: o.dirs ?? DIRS, contrast: 0.92, clips: o.clips ?? { move: { frames: 6, fps: 9 } }, build });

const tropf = foe('tropf', (k) => {
  const skin = k.mat(['#2f7fb8', '#46a5d8', '#6cc6ee', '#a8e6fa', '#ffffff']), leaf = k.mat('#6fbf59'), g = k.group();
  g.add(k.sdf(S.melt(0.25, S.egg(0, 0.38, 0, 0.52, 0.4, 0.5), S.limb([0, 0.65, 0], [0.04, 1.02, 0], 0.2, 0.05)), skin, [[-0.7, -0.15, -0.7], [0.7, 1.2, 0.7]]));
  g.add(eyes(k, { x: 0.19, y: 0.42, z: 0.45, r: 0.115, shine: true }), k.ball(0.07, k.mat('#ff9db0', { weight: 1.5 }), [0.36, 0.28, 0.38]), k.ball(0.07, k.mat('#ff9db0', { weight: 1.5 }), [-0.36, 0.28, 0.38]), k.ball(0.1, k.mat('#ffffff', { flat: true }), [-0.22, 0.68, 0.24]));
  const l = k.ball(0.17, leaf, [0.16, 1.02, 0], [1.3, 0.35, 0.8]); l.rotation.z = 0.4; g.add(l);
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a, t }) => squash(g, clip === 'hop' ? 1.22 - abs(t - 0.5) * 0.3 : 0.94 + sin(a) * 0.1) };
}, { clips: { move: { frames: 6, fps: 8 }, hop: { frames: 4, fps: 10 } } });

const spikes = (k: Kit, r: number, n: number, len: number, a: ReturnType<Kit['mat']>, b: ReturnType<Kit['mat']>, keep = (_: THREE.Vector3) => true) => {
  const g = k.group();
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(i * 2.39996) * q, y, sin(i * 2.39996) * q);
    if (!keep(d)) continue;
    const c = k.tube(0.11, 0.015, len, (_x, h) => (h > len * 0.6 ? b : a), [d.x * r, d.y * r, d.z * r], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c);
  }
  return g;
};
const distel = foe('distel', (k) => {
  const green = k.mat('#6d9c5a'), pale = k.mat('#d8e6a6'), bloom = k.mat('#c86adf', { weight: 1.3 }), hot = k.mat('#f2a4ff', { weight: 1.3 }), g = k.group([0, 0.45, 0]);
  g.add(k.ball(0.4, (_x, y, z) => (z > 0.3 && y < 0.12 ? pale : green)));
  const short = spikes(k, 0.33, 46, 0.2, green, pale, (d) => d.z < 0.55 && d.y < 0.7), long = spikes(k, 0.36, 60, 0.42, green, k.mat('#fff2c4'), (d) => d.y < 0.75);
  g.add(short, long, eyes(k, { x: 0.15, y: 0.08, z: 0.38, r: 0.09, lid: green }));
  const top = k.group([0, 0.36, 0]);
  for (let i = 0; i < 9; i++) { const p = k.tube(0.09, 0.02, 0.32, (_x, h) => (h > 0.2 ? hot : bloom), [0, 0, 0], 9); p.rotation.set(sin(i * 0.7) * 0.6, 0, cos(i * 0.7) * 0.6); top.add(p); }
  g.add(top);
  const feet = [-1, 1].map((s) => k.ball(0.12, k.mat('#4d6b43'), [0.16 * s, -0.38, 0.06], [1, 0.7, 1.3])); g.add(...feet);
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => { const puff = clip === 'puff'; long.visible = puff; short.visible = !puff; g.scale.setScalar(puff ? 1.12 + sin(a) * 0.03 : 1); g.rotation.z = puff ? 0 : sin(a) * 0.14; g.position.y = 0.45 + (puff ? 0 : abs(cos(a)) * 0.06); feet.forEach((f, i) => (f.position.z = 0.06 + sin(a + i * PI) * 0.12)); } };
}, { clips: { move: { frames: 6, fps: 9 }, puff: { frames: 3, fps: 12 } } });

const kaefer = foe('kaefer', (k) => {
  const shell = k.mat('#3f8f9a'), stripe = k.mat('#7fd0c4'), dark = k.mat('#3d3358'), gold = k.mat('#e8b04a'), red = k.mat('#d8505f'), star = k.mat('#ffe9c0', { weight: 1.5 }), g = k.group([0, 0.42, 0]);
  g.add(k.sdf(S.egg(0, 0.08, -0.1, 0.42, 0.36, 0.5), (x, _y, z) => (abs(x) < 0.05 ? dark : abs(abs(x) - 0.24) < 0.06 && z < 0.1 ? stripe : shell), [[-0.6, -0.4, -0.75], [0.6, 0.6, 0.5]]), k.ball(0.26, dark, [0, 0.08, 0.34]), eyes(k, { x: 0.12, y: 0.16, z: 0.56, r: 0.085, color: '#fff2b0', glow: 0.3 }));
  // The shield is a bottle cap held in front.
  const shield = k.group([0, 0.02, 0.62]);
  const cap = k.geo(new THREE.CylinderGeometry(0.4, 0.44, 0.12, 14), (x, _y, z) => (Math.hypot(x, z) < 0.2 ? star : red), [0, 0, 0]);
  cap.rotation.x = PI / 2; shield.add(cap, k.ball(0.17, star, [0, 0, 0.08], [1, 1, 0.3])); g.add(shield);
  for (const s of [-1, 1]) g.add(stroke(k, dark, [[0.08 * s, 0.3, 0.42], [0.2 * s, 0.56, 0.52], [0.32 * s, 0.6, 0.6]], 0.035, 0.045));
  const legs = [-1, 1].flatMap((s) => [-0.25, 0.05].map((z) => { const l = k.ball(0.1, gold, [0.34 * s, -0.34, z], [1, 0.8, 1.2]); g.add(l); return l; }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.42 + abs(sin(a)) * 0.05; g.rotation.z = sin(a) * 0.06; legs.forEach((l, i) => (l.position.y = -0.34 + max(0, sin(a + i * PI * 0.5)) * 0.12)); shield.position.y = 0.02 + sin(a) * 0.03; } };
}, { clips: { move: { frames: 6, fps: 10 } } });

const blume = foe('blume', (k) => {
  const petal = k.mat('#ff8a5c'), petal2 = k.mat('#ffc06a'), stem = k.mat('#4f9a55'), leaf = k.mat('#6fbf59'), face = k.mat('#ffe9a8'), mouth = k.mat('#7a2f4a', { flat: true, weight: 2 }), root = k.group();
  root.add(k.tube(0.1, 0.08, 0.5, stem, [0, 0.05, 0], 10));
  for (const s of [-1, 1]) { const l = k.ball(0.3, leaf, [0.32 * s, 0.1, 0.06], [1.1, 0.25, 0.65]); l.rotation.z = 0.35 * s; root.add(l); }
  const head = k.group([0, 0.72, 0]);
  const petals = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * PI * 2, p = k.group([0, 0, -0.02], k.ball(0.2, i % 2 ? petal : petal2, [0, 0.36, 0], [0.85, 1.25, 0.4])); p.rotation.z = a; head.add(p); return p; });
  head.add(k.ball(0.32, face, [0, 0, 0.05], [1, 1, 0.75]), eyes(k, { x: 0.13, y: 0.08, z: 0.28, r: 0.075, lid: face, tilt: 0.5 }));
  const lip = k.ball(0.1, mouth, [0, -0.1, 0.29], [1, 1, 0.5]); head.add(lip); root.add(head);
  return { root: k.group([0, 0, 0], root), pose: ({ a, clip, frame }) => { const spit = clip === 'spit'; head.rotation.set(spit ? -0.35 + frame * 0.2 : 0, 0, sin(a) * 0.12); head.position.y = 0.72 + sin(a * 2) * 0.03; petals.forEach((p) => (p.scale.y = spit ? 0.75 : 1)); lip.scale.setScalar(spit ? 0.17 : 0.08); } };
}, { clips: { move: { frames: 6, fps: 7 }, spit: { frames: 3, fps: 7, loop: false } } });

const fledder = foe('fledder', (k) => {
  const fur = k.mat('#6a5aa8'), wing = k.mat('#9a7fd0'), pink = k.mat('#f3a0c0', { weight: 1.4 }), g = k.group([0, 0.55, 0]);
  g.add(k.ball(0.36, fur), eyes(k, { x: 0.14, y: 0.06, z: 0.32, r: 0.1, shine: true }), k.ball(0.05, k.mat('#ffffff', { flat: true, weight: 4 }), [0.08, -0.12, 0.33], [0.6, 1.2, 0.5]), k.ball(0.05, k.mat('#ffffff', { flat: true, weight: 4 }), [-0.08, -0.12, 0.33], [0.6, 1.2, 0.5]));
  for (const s of [-1, 1]) g.add(k.tube(0.15, 0.02, 0.32, fur, [0.2 * s, 0.24, 0], 10), k.tube(0.09, 0.01, 0.2, pink, [0.2 * s, 0.27, 0.08], 9));
  const wings = [-1, 1].map((s) => { const w = k.group([0.24 * s, 0.05, -0.05]), m = k.cookie([[0, 0.12], [0.35, 0.3], [0.72, 0.16], [0.66, -0.14], [0.46, -0.04], [0.32, -0.2], [0.16, -0.06], [0, -0.14]].map(([x, y]) => [x * s, y] as [number, number]), 0.04, wing, [0, 0, 0], 0.03); w.add(m); g.add(w); return w; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((w, i) => (w.rotation.set(-0.5, (i ? -1 : 1) * sin(a) * 0.5, (i ? 1 : -1) * sin(a) * 0.65))); g.position.y = 0.55 - sin(a) * 0.08; } };
}, { clips: { move: { frames: 6, fps: 15 } } });

const krabbe = foe('krabbe', (k) => {
  const shell = k.mat('#f0705a'), pale = k.mat('#ffd2b0'), g = k.group([0, 0.36, 0]);
  g.add(k.sdf(S.egg(0, 0, 0, 0.5, 0.3, 0.38), (_x, y, z) => (y < -0.05 && z > 0.1 ? pale : shell), [[-0.65, -0.45, -0.55], [0.65, 0.45, 0.55]]));
  for (const s of [-1, 1]) g.add(k.tube(0.05, 0.05, 0.22, shell, [0.16 * s, 0.22, 0.14], 9), k.ball(0.12, k.mat('#ffffff', { weight: 1.5 }), [0.16 * s, 0.48, 0.16]), k.ball(0.065, k.mat('#2b1d33', { flat: true, weight: 4 }), [0.15 * s, 0.48, 0.27]));
  const claws = [-1, 1].map((s) => { const c = k.group([0.56 * s, 0.1, 0.22], k.sdf(S.cut(S.egg(0, 0.12, 0, 0.2, 0.26, 0.15), S.limb([0, 0.2, 0.05], [0, 0.6, 0.05], 0.05, 0.11)), shell, [[-0.35, -0.3, -0.3], [0.35, 0.5, 0.3]], 0.04)); g.add(c); return c; });
  const legs = [-1, 1].flatMap((s) => [-0.18, 0.05].map((z) => { const l = k.group([0.36 * s, -0.12, z], stroke(k, shell, [[0, 0, 0], [0.22 * s, 0.03, 0], [0.32 * s, -0.22, 0]], 0.06, 0.035)); g.add(l); return l; }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { claws.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (0.25 + sin(a + i) * 0.25); c.position.y = 0.1 + sin(a * 2) * 0.04; }); legs.forEach((l, i) => (l.rotation.z = sin(a + i * 1.6) * 0.35)); g.position.y = 0.36 + abs(sin(a)) * 0.05; } };
}, { dirs: [0], clips: { move: { frames: 6, fps: 14 } } });

const assel = foe('assel', (k) => {
  const plate = k.mat('#8f8fd0'), plate2 = k.mat('#f0a860'), edge = k.mat('#5a5596'), belly = k.mat('#d9b8a0'), g = k.group(), ball = k.group([0, 0.42, 0]);
  const seg = Array.from({ length: 6 }, (_, i) => { const z = 0.38 - i * 0.16, r = 0.36 - abs(i - 2.5) * 0.035; const m = k.sdf(S.cut(S.egg(0, 0, 0, r, r * 0.95, 0.15), S.box(0, -0.5, 0, 1, 0.45, 1), 0.04), (_x, _y, q) => (q < -0.04 ? edge : i % 2 ? plate2 : plate), [[-0.5, -0.2, -0.25], [0.5, 0.5, 0.25]], 0.045); m.position.set(0, 0.2, z); g.add(m); return m; });
  g.add(k.ball(0.22, belly, [0, 0.24, 0.5]), eyes(k, { x: 0.1, y: 0.3, z: 0.68, r: 0.07, shine: false }));
  for (const s of [-1, 1]) { g.add(stroke(k, edge, [[0.07 * s, 0.42, 0.6], [0.18 * s, 0.62, 0.74]], 0.03, 0.035)); for (const z of [-0.2, 0.05, 0.3]) g.add(k.ball(0.07, belly, [0.3 * s, 0.06, z])); }
  ball.add(k.sdf(S.ball(0, 0, 0, 0.44), (x, y, z) => (abs(((Math.atan2(y, z) / PI) * 5 + 10) % 1 - 0.5) < 0.12 && abs(x) < 0.4 ? edge : Math.floor((Math.atan2(y, z) / PI) * 5 + 10) % 2 ? plate2 : plate), [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]]));
  return { root: k.group([0, 0, 0], g, ball), pose: ({ clip, a }) => { const roll = clip === 'roll'; g.visible = !roll; ball.visible = roll; ball.rotation.x = a / 5 * 2; seg.forEach((m, i) => (m.position.y = 0.2 + sin(a - i * 0.8) * 0.04)); } };
}, { clips: { move: { frames: 6, fps: 10 }, roll: { frames: 4, fps: 18 } } });

const flocke = foe('flocke', (k) => {
  const snow = k.mat(['#7fa8dc', '#a8cdf0', '#d6ecfb', '#f4fbff', '#ffffff']), ice = k.mat(['#4a7fd0', '#74aef0', '#a8dcfa', '#e0f6ff', '#ffffff'], { glow: 0.3 }), scarf = k.mat('#e0637a', { weight: 1.4 }), g = k.group([0, 0.55, 0]);
  g.add(k.sdf(S.melt(0.2, S.ball(0, 0, 0, 0.38), S.limb([0, -0.2, -0.05], [0, -0.52, -0.16], 0.24, 0.04)), snow, [[-0.55, -0.75, -0.55], [0.55, 0.55, 0.55]]), eyes(k, { x: 0.15, y: 0.03, z: 0.33, r: 0.095, shine: true }), k.ball(0.05, k.mat('#ff9db0', { weight: 1.5 }), [0.28, -0.1, 0.28]), k.ball(0.05, k.mat('#ff9db0', { weight: 1.5 }), [-0.28, -0.1, 0.28]));
  const col = k.torus(0.27, 0.075, scarf, [0, -0.22, 0]); col.rotation.x = PI / 2; g.add(col);
  const crown = k.group([0, 0.3, 0]); for (let i = 0; i < 5; i++) { const c = k.tube(0.09, 0.01, i === 2 ? 0.42 : 0.3, ice, [(i - 2) * 0.13, 0, 0], 6); c.rotation.z = -(i - 2) * 0.28; crown.add(c); } g.add(crown);
  const arms = [-1, 1].map((s) => { const c = k.tube(0.08, 0.01, 0.34, ice, [0.36 * s, -0.05, 0.05], 6); g.add(c); return c; });
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => { const cast = clip === 'cast'; arms.forEach((c, i) => (c.rotation.z = (i ? -1 : 1) * (cast ? 0.1 : 1.9 + sin(a) * 0.3))); g.rotation.z = sin(a) * 0.09; crown.scale.setScalar(cast ? 1.25 : 1); } };
}, { clips: { move: { frames: 6, fps: 7 }, cast: { frames: 2, fps: 10 } } });

const wicht = foe('wicht', (k) => {
  const bark = k.mat('#6d4a6e'), light = k.mat('#a06f94'), leaf = k.mat('#c4456a'), thorn = k.mat('#f0d8b0'), g = k.group([0, 0.5, 0]);
  g.add(k.sdf(S.melt(0.14, S.egg(0, 0.12, 0, 0.38, 0.36, 0.34), S.ball(0, -0.2, 0, 0.24)), (_x, y, z) => (z > 0.2 && y < 0.2 && y > -0.12 ? light : bark), [[-0.55, -0.55, -0.5], [0.55, 0.6, 0.5]]), eyes(k, { x: 0.15, y: 0.12, z: 0.32, r: 0.1, color: '#ffe27a', lid: bark, tilt: 0.55, glow: 0.6 }));
  for (const [x, z, r] of [[-0.24, 0, 0.5], [0, -0.05, 0], [0.24, 0, -0.5]] as V[]) { const t = k.tube(0.09, 0.01, 0.38, (_x, y) => (y > 0.2 ? thorn : bark), [x, 0.38, z], 9); t.rotation.z = r; g.add(t); }
  const scarf = k.ball(0.28, leaf, [0, -0.14, -0.02], [1.15, 0.35, 1.05]); g.add(scarf);
  const hands = [-1, 1].map((s) => { const h = k.group([0.36 * s, -0.12, 0.1], k.ball(0.11, bark), k.tube(0.07, 0.01, 0.28, thorn, [0, 0, 0.05], 9)); g.add(h); return h; });
  const feet = [-1, 1].map((s) => { const f = k.ball(0.11, bark, [0.15 * s, -0.42, 0.05], [1, 0.7, 1.3]); g.add(f); return f; });
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => { const leap = clip === 'leap'; hands.forEach((h, i) => { h.rotation.set(leap ? 1.4 : 0.6, 0, (i ? -1 : 1) * (0.4 + sin(a) * 0.2)); h.position.y = leap ? 0.1 : -0.12 + sin(a + i * PI) * 0.05; }); feet.forEach((f, i) => (f.position.z = 0.05 + sin(a + i * PI) * 0.16)); g.rotation.set(leap ? 0.5 : 0.05, 0, sin(a) * 0.08); } };
}, { clips: { move: { frames: 6, fps: 12 }, leap: { frames: 1, fps: 1 } } });

/** A cloud that thinks it is a sheep, or the other way round. */
const schaf = foe('schaf', (k) => {
  const wool = k.mat(['#a9b6e4', '#cfd8f6', '#eef2ff', '#ffffff', '#ffffff']), face = k.mat('#6b5f92'), pink = k.mat('#ffa5bd', { weight: 1.5 }), mouth = k.mat('#4a3566', { flat: true, weight: 2 }), g = k.group([0, 0.58, 0]);
  const curls = Array.from({ length: 13 }, (_, i) => { const y = 1 - ((i + 0.5) / 13) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; return S.ball(cos(a) * q * 0.38, y * 0.3, sin(a) * q * 0.36 - 0.06, 0.24); });
  const body = k.sdf(S.melt(0.05, S.egg(0, 0, -0.06, 0.44, 0.38, 0.42), ...curls), wool, [[-0.8, -0.7, -0.85], [0.8, 0.7, 0.7]], 0.05); g.add(body);
  const head = k.group([0, 0.02, 0.4], k.ball(0.27, face, [0, 0, 0], [1, 0.95, 0.85]), k.ball(0.2, wool, [0, 0.24, -0.02], [1.3, 0.75, 0.9]), eyes(k, { x: 0.12, y: 0.03, z: 0.19, r: 0.075, color: '#ffffff', weight: 3 })), lips = k.ball(0.07, mouth, [0, -0.12, 0.23], [1, 1, 0.5]); head.add(lips);
  for (const s of [-1, 1]) { const e = k.ball(0.12, face, [0.3 * s, 0.08, -0.02], [1.4, 0.6, 0.5]); e.rotation.z = -0.4 * s; head.add(e, k.ball(0.055, pink, [0.2 * s, -0.08, 0.17], [1, 0.7, 0.5])); } g.add(head);
  const feet = [[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.25], [0.2, -0.25]].map(([x, z]) => { const f = k.ball(0.085, face, [x, -0.44, z], [0.9, 1.3, 0.9]); g.add(f); return f; });
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a, t }) => { const breath = clip === 'luft', blow = clip === 'pusten'; body.scale.setScalar(breath ? 1.05 + t * 0.22 : blow ? 0.92 + sin(a * 2) * 0.03 : 1 + sin(a) * 0.02); head.position.z = blow ? 0.5 : 0.4 + (breath ? 0.05 : 0); head.rotation.x = breath ? -0.35 : 0; lips.scale.setScalar(blow ? 0.11 : breath ? 0.09 : 0.05); feet.forEach((f, i) => (f.position.z = [0.2, 0.2, -0.25, -0.25][i] + sin(a + i * 1.6) * 0.06)); g.position.y = 0.58 + sin(a) * 0.03; } };
}, { clips: { move: { frames: 6, fps: 7 }, luft: { frames: 4, fps: 6, loop: false }, pusten: { frames: 4, fps: 14 } } });

/** Small, dark, easily upset. */
const donner = foe('donner', (k) => {
  const dark = k.mat(['#3a3768', '#57538e', '#7a77b4', '#a5a4d8', '#d6d8f6']), bolt = k.mat(['#e8a020', '#ffd24a', '#fff08a', '#ffffff', '#ffffff'], { glow: 0.9, weight: 1.5 }), blush = k.mat('#ff9dc0', { weight: 1.4 }), g = k.group([0, 0.55, 0]);
  g.add(k.sdf(S.melt(0.1, S.egg(0, -0.05, 0, 0.52, 0.27, 0.36), S.ball(-0.22, 0.17, 0, 0.27), S.ball(0.14, 0.26, 0, 0.32), S.ball(0.4, 0.02, 0, 0.2)), dark, [[-0.8, -0.5, -0.6], [0.8, 0.8, 0.6]], 0.05));
  g.add(eyes(k, { x: 0.16, y: 0.02, z: 0.33, r: 0.085, color: '#fff6b8', lid: dark, tilt: 0.5, glow: 0.5 }), k.ball(0.06, blush, [0.32, -0.1, 0.28]), k.ball(0.06, blush, [-0.32, -0.1, 0.28]));
  const z = k.cookie([[0.02, 0], [0.16, 0], [0.06, -0.18], [0.17, -0.18], [-0.08, -0.52], [-0.01, -0.27], [-0.13, -0.27]], 0.08, bolt, [0, -0.28, 0.1], 0.02); g.add(z);
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => { const mad = clip === 'laden'; squash(g, 1 + sin(a * (mad ? 2 : 1)) * (mad ? 0.1 : 0.04)); z.scale.setScalar(mad ? 1.35 + sin(a) * 0.2 : 0.75); g.rotation.z = sin(a) * (mad ? 0.05 : 0.1); } };
}, { dirs: [0], clips: { move: { frames: 6, fps: 7 }, laden: { frames: 4, fps: 16 } } });

/** A shy bit of fog with a bow, always about to fall apart. */
const nebel = foe('nebel', (k) => {
  const fog = k.mat(['#8fb8c8', '#b2dbdf', '#d6f3ec', '#f4fffa', '#ffffff']), bow = k.mat('#ff9a6a', { weight: 1.4 }), g = k.group([0, 0.5, 0]);
  g.add(k.sdf(S.melt(0.16, S.ball(-0.2, 0.08, 0, 0.33), S.ball(0.22, 0.02, 0, 0.31), S.ball(0, 0.26, 0, 0.27), S.egg(0, -0.16, 0, 0.48, 0.2, 0.34)), fog, [[-0.75, -0.55, -0.6], [0.75, 0.75, 0.6]], 0.05), eyes(k, { x: 0.17, y: 0.06, z: 0.34, r: 0.085, shine: true }), k.ball(0.055, k.mat('#ffb0c4', { weight: 1.5 }), [0.33, -0.07, 0.3]), k.ball(0.055, k.mat('#ffb0c4', { weight: 1.5 }), [-0.33, -0.07, 0.3]));
  for (const s of [-1, 1]) { const b = k.ball(0.13, bow, [0.13 * s + 0.05, 0.52, 0.12], [1.1, 0.75, 0.5]); b.rotation.z = 0.35 * s; g.add(b); } g.add(k.ball(0.07, bow, [0.05, 0.52, 0.17]));
  const wisps = [-1, 1].map((s) => { const w = k.ball(0.15, fog, [0.42 * s, -0.24, -0.05], [1.5, 0.6, 0.8]); g.add(w); return w; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.scale.set(1 + sin(a) * 0.09, 1 - sin(a) * 0.07, 1); wisps.forEach((w, i) => (w.position.x = (i ? 1 : -1) * (0.42 + sin(a + i * 2) * 0.09))); g.rotation.z = cos(a) * 0.08; } };
}, { clips: { move: { frames: 6, fps: 7 } } });

export default [schaf, donner, nebel, tropf, distel, kaefer, blume, fledder, krabbe, assel, flocke, wicht];
