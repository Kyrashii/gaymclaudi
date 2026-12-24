import { S, THREE, sheet, type Kit, type Mat } from '@sprites';
import { DIRS, PI, abs, cos, eyes, needle, sin, stroke } from './parts';
import { goose, sapling } from './bosses.sprite';

type Dress = (k: Kit, head: THREE.Group, body: THREE.Group) => ((a: number, frame: number) => void) | void;
interface Look { fur: string; belly: string; paws?: string; eye?: { x?: number; y?: number; z?: number; r?: number }; bare?: boolean; size?: number; headless?: boolean; dress: Dress }

/** Villagers share one chubby body and differ in everything that sits on it. */
function villager(name: string, l: Look) {
  const make = (portrait: boolean) => sheet({
    ...(portrait ? { name: `kopf-${name}`, standalone: true, scale: 21, canvas: 48, pitch: 10, centerY: 1.22 * (l.size ?? 1) } : { name, scale: 12.6, canvas: 72, pitch: 28, centerY: 0.95, contrast: 0.92 }),
    clips: { idle: { frames: portrait ? 1 : 6, fps: 6 } },
    build(k: Kit) {
      const fur = k.mat(l.fur), belly = k.mat(l.belly), paws = k.mat(l.paws ?? '#6b4a4a'), body = k.group([0, 0.5, 0]), head = k.group([0, 1.05, 0.03]);
      body.add(k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.42, 0.42, 0.38), S.ball(0, -0.14, 0.03, 0.4)), (_x, y, z) => (z > 0.2 && y < 0.24 ? belly : fur), [[-0.65, -0.65, -0.65], [0.65, 0.6, 0.65]]));
      if (!l.headless) {
        head.add(k.sdf(S.melt(0.16, S.egg(0, 0.08, 0, 0.6, 0.5, 0.52), S.egg(0, -0.1, 0.34, 0.24, 0.17, 0.22)), (_x, y, z) => (y < 0.02 && z > 0.2 ? belly : fur), [[-0.8, -0.6, -0.75], [0.8, 0.8, 0.8]]));
        if (!l.bare) { head.add(eyes(k, { x: l.eye?.x ?? 0.24, y: l.eye?.y ?? 0.07, z: l.eye?.z ?? 0.45, r: l.eye?.r ?? 0.12, shine: true, weight: 3 }), k.ball(0.055, k.mat('#5b2f40', { flat: true, weight: 3 }), [0, -0.01, 0.57], [1.1, 0.8, 0.6])); for (const s of [-1, 1]) head.add(k.ball(0.08, k.mat('#f8a0a0', { weight: 1.4 }), [0.42 * s, -0.09, 0.34], [1, 0.6, 0.5])); }
      }
      const feet = [-1, 1].map((s) => k.ball(0.15, paws, [0.18 * s, 0.1, 0.08], [0.95, 0.75, 1.25])), arms = [-1, 1].map((s) => k.group([0.36 * s, 0.68, 0.08], k.sdf(S.limb([0, 0, 0], [0.09 * s, -0.24, 0.1], 0.11, 0.12), (_x, y) => (y < -0.2 ? paws : fur), [[-0.4, -0.5, -0.3], [0.4, 0.3, 0.4]])));
      const root = k.group([0, 0, 0], body, head, ...feet, ...arms), extra = l.dress(k, head, body); root.scale.setScalar(l.size ?? 1);
      return { root, pose({ a, frame }) { const b = sin(a) * 0.022; body.scale.set(1 - b, 1 + b, 1 - b); head.position.y = 1.05 + b * 2.2; head.rotation.z = cos(a) * 0.025; arms.forEach((m, i) => (m.rotation.z = (i ? -1 : 1) * b * 2)); extra?.(a, frame); } };
    },
  });
  return [make(false), make(true)];
}
const ears = (k: Kit, head: THREE.Group, m: Mat, inner: Mat, r = 0.25) => { for (const s of [-1, 1]) head.add(k.ball(r, m, [0.45 * s, 0.42, -0.02], [1, 1, 0.45]), k.ball(r * 0.65, inner, [0.45 * s, 0.41, 0.08], [1, 1, 0.35])); };
const quills = (k: Kit, on: THREE.Group, color: string, tip: string, r: number, n: number, y0: number, len = 0.3) => {
  const q = k.mat(color), t = k.mat(tip), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, w = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(i * 2.39996) * w, y, sin(i * 2.39996) * w); if (d.z > 0.25 || (d.z > -0.15 && d.y < 0.35) || d.y < -0.7) continue; const c = k.tube(0.13, 0.02, len, (_x, h) => (h > len * 0.6 ? t : q), [d.x * r, d.y * r * 0.9 + y0, d.z * r], 9); c.quaternion.setFromUnitVectors(up, d.clone().add(new THREE.Vector3(0, 0.1, -0.3)).normalize()); on.add(c); }
};
const cloth = (k: Kit, body: THREE.Group, color: string, color2 = color) => { const a = k.mat(color), b = k.mat(color2); body.add(k.sdf(S.cut(S.egg(0, -0.1, 0, 0.47, 0.5, 0.45), S.box(0, 0.5, 0, 1, 0.38, 1), 0.04), (x, y) => (abs(((x * 5 + 10) % 1) - 0.5) < 0.18 && y < 0.2 ? b : a), [[-0.65, -0.75, -0.65], [0.65, 0.35, 0.65]])); };

const folk = [
  ...villager('oma', { fur: '#d9b48c', belly: '#fff1da', paws: '#a5704a', dress(k, head, body) {
    ears(k, head, k.mat('#d9b48c'), k.mat('#f5a3a0', { weight: 1.4 })); cloth(k, body, '#7a6fc0', '#9d94dc');
    const glass = k.mat('#ffd35c', { weight: 2 }), white = k.mat('#ffffff'); for (const s of [-1, 1]) head.add(k.torus(0.17, 0.028, glass, [0.24 * s, 0.05, 0.53]));
    head.add(k.sdf(S.melt(0.1, S.ball(0, 0.52, -0.1, 0.24), S.egg(0, 0.4, -0.08, 0.44, 0.2, 0.4)), white, [[-0.6, 0.1, -0.6], [0.6, 0.9, 0.5]])); const pin = needle(k, 0.7); pin.position.set(-0.3, 0.62, 0); pin.rotation.z = -1.4; head.add(pin); } }),
  ...villager('stups', { fur: '#e8b98a', belly: '#fbe6c4', size: 0.74, dress(k, head, body) { quills(k, head, '#8a5a52', '#c99a78', 0.55, 80, 0.1); body.add(k.torus(0.32, 0.12, k.mat('#58b0e0'), [0, 0.24, 0.04])); (body.children.at(-1) as THREE.Mesh).rotation.x = PI / 2; const p = k.group([0, 0.62, 0.05], k.tube(0.4, 0.3, 0.14, k.mat('#ff9d4a'), [0, 0, 0], 16), k.ball(0.09, k.mat('#ffffff'), [0, 0.2, 0])); head.add(p); return (a) => { p.rotation.y = a; p.position.y = 0.62 + abs(sin(a)) * 0.03; }; } }),
  ...villager('igelin', { fur: '#e8b98a', belly: '#fbe6c4', dress(k, head, body) { quills(k, head, '#7a4a48', '#b98466', 0.58, 90, 0.1, 0.34); quills(k, body, '#7a4a48', '#b98466', 0.38, 50, 0); cloth(k, body, '#ffffff', '#ffd9e0'); const f = k.group([-0.36, 0.5, 0.2]); for (let i = 0; i < 5; i++) f.add(k.ball(0.09, k.mat('#ff8fb0', { weight: 1.5 }), [cos(i * 1.257) * 0.12, sin(i * 1.257) * 0.12, 0])); f.add(k.ball(0.07, k.mat('#ffe27a', { weight: 3 }), [0, 0, 0.06])); head.add(f); } }),
  ...villager('meister', { fur: '#c9a888', belly: '#f3e6d6', dress(k, head, body) { quills(k, head, '#8d8a9a', '#dcdce8', 0.58, 90, 0.1, 0.36); const w = k.mat('#ffffff'); for (const s of [-1, 1]) head.add(stroke(k, w, [[0.03 * s, -0.09, 0.56], [0.2 * s, -0.15, 0.52], [0.36 * s, -0.05, 0.46]], 0.075, 0.03), stroke(k, w, [[0.14 * s, 0.27, 0.48], [0.36 * s, 0.24, 0.42]], 0.055, 0.045)); const b = k.torus(0.44, 0.07, k.mat('#c8424f'), [0, -0.05, 0.02]); b.rotation.x = PI / 2; body.add(b); const n = needle(k, 1.3); n.position.set(0.55, -0.35, 0.15); body.add(n); } }),
  ...villager('buddel', { fur: '#5c5678', belly: '#8a80a8', paws: '#f2a0a0', bare: true, dress(k, head, body) {
    head.add(k.ball(0.11, k.mat('#ff8a9a', { weight: 2 }), [0, 0.0, 0.6]), eyes(k, { x: 0.26, y: 0.13, z: 0.44, r: 0.055, tall: 1 }));
    const hat = k.mat('#ffc53d'), lamp = k.mat(['#ffb347', '#ffd76e', '#fff0a8', '#ffffff', '#ffffff'], { glow: 1 }); head.add(k.sdf(S.cut(S.egg(0, 0.28, -0.02, 0.6, 0.42, 0.56), S.box(0, -0.25, 0, 1, 0.5, 1), 0.04), hat, [[-0.8, 0.1, -0.8], [0.8, 0.85, 0.8]]), k.tube(0.66, 0.66, 0.06, hat, [0, 0.26, 0.03], 24), k.ball(0.14, lamp, [0, 0.46, 0.5])); const v = k.mat('#4f8fc0'); body.add(k.sdf(S.cut(S.egg(0, -0.1, 0, 0.46, 0.46, 0.44), S.box(0, 0.45, 0, 1, 0.42, 1), 0.04), v, [[-0.65, -0.75, -0.65], [0.65, 0.35, 0.65]])); } }),
  ...villager('uhu', { fur: '#8d7a9c', belly: '#f0e2cf', paws: '#e8a040', bare: true, dress(k, head, body) {
    const disc = k.mat('#e6d4e8'), beak = k.mat('#ffb340', { weight: 2 }), dark = k.mat('#6a587c'); for (const s of [-1, 1]) { head.add(k.ball(0.27, disc, [0.24 * s, 0.1, 0.38], [1, 1.05, 0.5]), k.ball(0.15, k.mat('#ffd35c', { flat: true }), [0.23 * s, 0.1, 0.5], [1, 1.1, 0.4]), k.ball(0.085, k.mat('#2b1d33', { flat: true, weight: 4 }), [0.22 * s, 0.1, 0.57], [1, 1.2, 0.4])); const e = k.tube(0.16, 0.02, 0.36, dark, [0.36 * s, 0.44, -0.02], 10); e.rotation.z = -0.4 * s; head.add(e); const w = k.ball(0.38, dark, [0.42 * s, -0.02, -0.05], [0.4, 1.05, 0.85]); body.add(w); }
    head.add(k.tube(0.09, 0.01, 0.2, beak, [0, 0.04, 0.55], 9)); (head.children.at(-1) as THREE.Mesh).rotation.x = 2.4; const hat = k.group([0, 0.5, 0], k.tube(0.42, 0.42, 0.04, k.mat('#3f3a6e'), [0, 0, 0], 4), k.ball(0.06, k.mat('#ffd35c', { weight: 2 }), [0.3, 0.02, 0.2])); hat.rotation.y = PI / 4; head.add(hat); } }),
  ...villager('frosch', { fur: '#7ac95f', belly: '#eef7bc', paws: '#4d9a58', bare: true, dress(k, head, body) {
    const g = k.mat('#7ac95f'), w = k.mat('#ffffff', { weight: 1.4 }); for (const s of [-1, 1]) head.add(k.group([0.33 * s, 0.46, 0.12], k.ball(0.24, g), k.ball(0.18, w, [0, 0.02, 0.11]), k.ball(0.1, k.mat('#2b1d33', { flat: true, weight: 3.5 }), [0, 0.0, 0.25], [0.9, 1.2, 0.5])), k.ball(0.08, k.mat('#ff9da0', { weight: 1.5 }), [0.44 * s, -0.04, 0.36], [1, 0.6, 0.5])); head.add(stroke(k, k.mat('#3f7a48', { weight: 1.6 }), [[-0.24, -0.07, 0.53], [0, -0.13, 0.6], [0.24, -0.07, 0.53]], 0.03)); cloth(k, body, '#e8e0f5', '#7aa0e0'); } }),
  ...villager('moosmutter', { fur: '#6fae5a', belly: '#c4e08a', paws: '#4f7f48', size: 1.12, dress(k, head, body) {
    const moss = k.mat('#8fd06a'), m2 = k.mat('#5b9a50'); head.add(k.sdf(S.melt(0.1, ...Array.from({ length: 11 }, (_, i) => S.ball(cos(i * 0.6) * 0.42, 0.36 + (i % 3) * 0.1, sin(i * 0.6) * 0.4 - 0.1, 0.24))), (x, y, z) => (sin(x * 12) * sin(y * 11) * sin(z * 12) > 0.3 ? moss : m2), [[-0.9, 0, -0.9], [0.9, 0.95, 0.6]], 0.06)); for (const [x, y, c] of [[-0.35, 0.66, '#ff9dbd'], [0.2, 0.78, '#ffe27a'], [0.45, 0.5, '#ffffff']] as const) head.add(k.ball(0.09, k.mat(c, { weight: 2 }), [x, y, 0.18])); cloth(k, body, '#5b9a50', '#8fd06a'); } }),
  ...villager('biene', { fur: '#ffc53d', belly: '#fff0c0', paws: '#4a3a4e', size: 0.72, dress(k, head, body) {
    const d = k.mat('#4a3a4e'); for (const y of [-0.02, -0.26]) { const r = k.torus(0.4, 0.075, d, [0, y, 0]); r.rotation.x = PI / 2; body.add(r); } for (const s of [-1, 1]) head.add(stroke(k, d, [[0.14 * s, 0.5, 0.1], [0.26 * s, 0.8, 0.16]], 0.035, 0.07)); const wings = [-1, 1].map((s) => { const w = k.group([0.2 * s, 0.25, -0.3], k.ball(0.36, k.mat('#dff3ff'), [0.26 * s, 0.16, 0], [1, 0.75, 0.15])); body.add(w); return w; }); return (a) => wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (0.3 + sin(a * 3) * 0.5))); } }),
];

/** A snail does not fit into the common body. */
const snail = (portrait: boolean) => sheet({
  ...(portrait ? { name: 'kopf-schneck', standalone: true, scale: 19, canvas: 48, pitch: 10, centerY: 0.95 } : { name: 'schneck', scale: 13, canvas: 72, pitch: 28, centerY: 0.8 }), clips: { idle: { frames: portrait ? 1 : 6, fps: 5 } },
  build(k: Kit) {
    const skin = k.mat('#f0c49a'), shell = k.mat('#e0709a'), swirl = k.mat('#ffc0cf'), lip = k.mat('#c04a6a', { flat: true, weight: 2 }), g = k.group();
    const house = k.group([0.08, 0.72, -0.3], k.sdf(S.egg(0, 0, 0, 0.62, 0.62, 0.42), (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return ((r * 5.2 - a / (PI * 2) + 10) % 1) < 0.34 ? swirl : shell; }, [[-0.8, -0.8, -0.6], [0.8, 0.8, 0.6]], 0.045));
    g.add(k.sdf(S.melt(0.2, S.limb([0, 0.12, -0.6], [0, 0.14, 0.4], 0.16, 0.24), S.limb([0, 0.2, 0.4], [0, 0.72, 0.5], 0.24, 0.27)), skin, [[-0.5, -0.15, -0.95], [0.5, 1.15, 0.9]]), house);
    const stalks = [-1, 1].map((s) => { const t = k.group([0.13 * s, 0.9, 0.5], stroke(k, skin, [[0, 0, 0], [0.07 * s, 0.34, 0.04]], 0.05, 0.05), k.ball(0.11, k.mat('#ffffff', { weight: 1.6 }), [0.08 * s, 0.42, 0.05]), k.ball(0.065, k.mat('#2b1d33', { flat: true, weight: 4 }), [0.08 * s, 0.41, 0.15])); g.add(t); return t; });
    g.add(k.ball(0.06, lip, [0, 0.66, 0.77], [1.4, 0.7, 0.5]), k.ball(0.07, k.mat('#ff9d9d', { weight: 1.5 }), [0.18, 0.72, 0.68]), k.ball(0.07, k.mat('#ff9d9d', { weight: 1.5 }), [-0.18, 0.72, 0.68])); const bow = k.mat('#6fb6e8', { weight: 1.4 }); g.add(k.ball(0.12, bow, [0.13, 0.42, 0.72], [1.2, 0.9, 0.5]), k.ball(0.12, bow, [-0.13, 0.42, 0.72], [1.2, 0.9, 0.5]));
    return { root: k.group([0, 0, 0], g), pose: ({ a }) => { stalks.forEach((t, i) => (t.rotation.z = sin(a + i) * 0.12)); house.position.y = 0.72 + sin(a) * 0.025; } };
  },
});
const moos = sheet({ name: 'moos', scale: 12, canvas: 40, pitch: 28, centerY: 0.4, clips: { idle: { frames: 6, fps: 8 } }, build(k) {
  const m = k.mat('#7fc75c'), l = k.mat('#c0ee82'), g = k.group(); g.add(k.sdf(S.melt(0.12, S.egg(0, 0.32, 0, 0.36, 0.34, 0.33), S.ball(0.2, 0.52, -0.05, 0.17), S.ball(-0.18, 0.55, -0.05, 0.16), S.ball(0, 0.64, -0.05, 0.15)), (x, y, z) => (sin(x * 14) * sin(y * 13) * sin(z * 13) > 0.35 ? l : m), [[-0.55, -0.1, -0.5], [0.55, 0.95, 0.5]]), eyes(k, { x: 0.14, y: 0.33, z: 0.3, r: 0.085, shine: true }), k.ball(0.06, k.mat('#ff9dbd', { weight: 2 }), [0.12, 0.8, 0.02]), k.tube(0.03, 0.03, 0.14, m, [0.1, 0.68, 0], 8));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = abs(sin(a)) * 0.14; g.rotation.z = sin(a) * 0.2; } }; } });
const dornkind = (portrait: boolean) => sheet({ ...(portrait ? { name: 'kopf-dornling', standalone: true, scale: 21, canvas: 48, pitch: 10, centerY: 0.85 } : { name: 'dornkind', scale: 13, canvas: 60, pitch: 28, centerY: 0.8 }), clips: { idle: { frames: portrait ? 1 : 6, fps: 6 } }, build(k: Kit) { const { g, crown } = sapling(k, true); return { root: k.group([0, 0, 0], g), pose: ({ a }) => { crown.rotation.z = sin(a) * 0.12; g.scale.set(1 - sin(a) * 0.02, 1 + sin(a) * 0.03, 1); } }; } });
const lindenHead = sheet({ name: 'kopf-linde', standalone: true, scale: 20, canvas: 48, pitch: 5, centerY: 0.9, clips: { idle: { frames: 1, fps: 1 } }, build(k) {
  const bark = k.mat('#9a6b4a'), leaf = k.mat('#6fbf59'), leaf2 = k.mat('#b6e87a'), g = k.group(); g.add(k.sdf(S.melt(0.2, S.egg(0, 0.7, 0, 0.72, 0.8, 0.5), S.ball(0, 0.62, 0.45, 0.16)), bark, [[-1, -0.3, -0.8], [1, 1.8, 0.8]], 0.05)); g.add(eyes(k, { x: 0.3, y: 0.85, z: 0.44, r: 0.1, tall: 0.5 }), stroke(k, k.mat('#5b3a33', { weight: 1.5 }), [[-0.2, 0.36, 0.46], [0, 0.29, 0.5], [0.2, 0.36, 0.46]], 0.035)); for (const s of [-1, 1]) g.add(stroke(k, leaf, [[0.14 * s, 1.04, 0.46], [0.46 * s, 1.08, 0.4]], 0.07, 0.05), k.ball(0.1, k.mat('#f0a080', { weight: 1.4 }), [0.45 * s, 0.6, 0.42], [1, 0.6, 0.5])); g.add(k.sdf(S.melt(0.1, ...Array.from({ length: 9 }, (_, i) => S.ball((i - 4) * 0.22, 1.5 + (i % 2) * 0.16, -0.05 - (i % 3) * 0.05, 0.3))), (x, y, z) => (sin(x * 11) * sin(y * 12) * sin(z * 10 + 1) > 0.25 ? leaf2 : leaf), [[-1.4, 1, -0.6], [1.4, 2.2, 0.5]], 0.06)); return { root: g }; } });

/** The gosling that hatched and never left. */
const gossel = (portrait: boolean, runs = false) => sheet({ ...(runs ? { name: 'flaum', scale: 12, canvas: 48, centerY: 0.6, dirs: DIRS } : portrait ? { name: 'kopf-gossel', standalone: true, scale: 25, canvas: 48, pitch: 10, centerY: 0.72 } : { name: 'gossel', scale: 12, canvas: 48, pitch: 28, centerY: 0.6 }), clips: { idle: { frames: portrait ? 1 : 6, fps: runs ? 14 : 7 } }, build(k: Kit) {
  const y = k.mat(['#e89a30', '#ffc53d', '#ffe07a', '#fff6c4', '#ffffff']), b = k.mat('#ff8a3f', { weight: 1.5 }), shell = k.mat('#e8ecff'), g = k.group();
  g.add(k.sdf(S.melt(0.12, S.egg(0, 0.32, -0.04, 0.34, 0.3, 0.34), S.egg(0, 0.82, 0.04, 0.33, 0.3, 0.31), S.limb([0, 0.34, -0.3], [0, 0.46, -0.44], 0.1, 0.03)), y, [[-0.55, -0.1, -0.6], [0.55, 1.3, 0.55]], 0.045), eyes(k, { x: 0.15, y: 0.86, z: 0.31, r: 0.08, shine: true }), k.ball(0.09, b, [0, 0.76, 0.36], [1.1, 0.6, 1.3]));
  for (const s of [-1, 1]) g.add(k.ball(0.06, k.mat('#ff9d8a', { weight: 1.4 }), [0.24 * s, 0.75, 0.27], [1, 0.7, 0.5]), k.ball(0.1, b, [0.14 * s, 0.03, 0.08], [1, 0.4, 1.4]));
  const wings = [-1, 1].map((s) => { const w = k.group([0.3 * s, 0.42, 0], k.ball(0.17, y, [0.03 * s, -0.08, 0], [0.5, 1, 0.9])); g.add(w); return w; });
  g.add(k.sdf(S.cut(S.cut(S.ball(0, 0.86, 0.02, 0.37), S.ball(0, 0.8, 0.02, 0.33)), S.box(0, 0.6, 0, 1, 0.4, 1)), shell, [[-0.5, 0.8, -0.5], [0.5, 1.35, 0.5]], 0.035));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = abs(sin(a)) * 0.06; g.rotation.z = sin(a) * 0.07; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.2 + abs(sin(a * 2)) * 0.5))); } }; } });
const gooseHead = sheet({ name: 'kopf-gans', standalone: true, scale: 20, canvas: 48, pitch: 5, centerY: 2.05, clips: { idle: { frames: 1, fps: 1 } }, build(k) { const o = goose(k); o.sleepy.visible = false; o.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * -0.8)); return { root: o.g }; } });

export default [gossel(false), gossel(false, true), gossel(true), gooseHead, ...folk, snail(false), snail(true), moos, dornkind(false), dornkind(true), lindenHead];
