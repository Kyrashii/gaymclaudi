import { S, THREE, seeded, sheet, type Kit, type Mat, type SheetDef } from '@sprites';
import type { PlaceId } from '../data';
import type { V3 } from './parts';

/**
 * One wide and tall picture per place. The drums hang at y = 0, which is row 400 of 600: phones
 * show the middle 220 columns, wide screens all 512 around the same row.
 */
const { sin, cos, PI, abs, max, min } = Math;
const W = 25.6, TOP = 20, LOW = -10;

type Paint = (x: number, y: number) => Mat;
/** Sky or water in steps, dithered at the edges like the lights in the game. */
function sky(k: Kit, stops: [number, string][], z = -14, o: { y0?: number; y1?: number; wave?: number } = {}) {
  const mats = stops.map(([, c]) => k.mat(c, { flat: true, soft: true })), y0 = o.y0 ?? LOW - 2, y1 = o.y1 ?? TOP + 4, h = y1 - y0, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const paint: Paint = (x, y) => { const Y = y + (y0 + y1) / 2 + sin(x * 0.7) * (o.wave ?? 0.25), i = Math.floor((x + 20) * 10), j = Math.floor((y + 40) * 10), d = (B[(i & 3) + (j & 3) * 4] + 0.5) / 16; for (let s = 0; s < stops.length - 1; s++) if (Y >= stops[s + 1][0]) { const u = (stops[s][0] - Y) / (stops[s][0] - stops[s + 1][0]); return mats[u > 0.35 + d * 0.65 ? s + 1 : s]; } return mats[mats.length - 1]; };
  return k.geo(new THREE.PlaneGeometry(W + 1, h, 266, Math.round(h * 10)), paint, [0, (y0 + y1) / 2, z]);
}
const puffs = (k: Kit, m: Mat, at: V3, s: number, seed: number, n = 6) => { const r = seeded(seed), parts = Array.from({ length: n }, (_, i) => S.ball((i - (n - 1) / 2) * 0.62 + (r() - 0.5) * 0.3, r() * 0.35 + (1 - abs(i - (n - 1) / 2) / n) * 0.5, 0, 0.42 + r() * 0.28)); const g = k.sdf(S.melt(0.12, ...parts, S.egg(0, -0.1, 0, n * 0.32, 0.25, 0.4)), m, [[-n * 0.45 - 0.5, -0.5, -1], [n * 0.45 + 0.5, 1.8, 1]], 0.09, at); g.scale.setScalar(s); return g; };
function bush(k: Kit, at: V3, s: number, a: Mat, b: Mat, seed: number) {
  const r = seeded(seed), parts = Array.from({ length: 9 }, () => S.ball((r() - 0.5) * 2, r() * 1.1, (r() - 0.5) * 0.8, 0.45 + r() * 0.25)), g = k.sdf(S.melt(0.12, ...parts), (x, y, z) => (sin(x * 9 + seed) * sin(y * 10) * sin(z * 9 + 1) > 0.32 ? b : a), [[-1.9, -0.8, -1.3], [1.9, 2, 1.3]], 0.085, at);
  g.scale.setScalar(s); return g;
}
const leaf = (k: Kit, m: Mat, vein: Mat, at: V3, s: number, turn: number) => { const g = k.sdf(S.egg(0, 1, 0, 0.62, 1.1, 0.09), (x, y) => (abs(x) < 0.05 || abs(sin(y * 7 + abs(x) * 5)) < 0.13 ? vein : m), [[-0.8, -0.2, -0.2], [0.8, 2.2, 0.2]], 0.06, at); g.scale.setScalar(s); g.rotation.z = turn; g.rotation.x = 0.25; return g; };
const planks = (k: Kit, w: number, d: number, y: number, m: Mat, m2: Mat, gap: Mat, z = 0) => { const g = k.group([0, y, z]); const n = Math.round(w / 0.9); for (let i = 0; i < n; i++) g.add(k.box(w / n - 0.07, 0.3, d + sin(i * 2.7) * 0.18, i % 3 === 1 ? m2 : m, [(i - (n - 1) / 2) * (w / n), 0, 0])); g.add(k.box(w - 0.1, 0.2, d - 0.3, gap, [0, -0.08, 0])); return g; };
/** A string of lamps between two points. */
function lamps(k: Kit, a: V3, b: V3, sag: number, n: number, colors: Mat[], cord: Mat) {
  const g = k.group(); let last: THREE.Vector3 | null = null;
  for (let i = 0; i <= n * 3; i++) { const t = i / (n * 3), p = new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t); if (last) { const d = p.clone().sub(last), c = k.tube(0.035, 0.035, d.length(), cord, [last.x, last.y, last.z], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); } last = p; if (colors.length && i % 3 === 1) g.add(k.ball(0.16, colors[Math.floor(i / 3) % colors.length], [p.x, p.y - 0.17, p.z], [1, 1.2, 1])); }
  return g;
}
/** Extra points along a profile, so painted bands get straight edges. */
const fine = (p: [number, number][], step = 0.12) => p.flatMap(([x, y], i): [number, number][] => { const q = p[i + 1]; if (!q) return [[x, y]]; const n = max(1, Math.ceil(Math.hypot(q[0] - x, q[1] - y) / step)); return Array.from({ length: n }, (_, j) => [x + ((q[0] - x) * j) / n, y + ((q[1] - y) * j) / n]); });
const bulbs = (k: Kit) => ['#ffd76e', '#ff9fb4', '#a8e6cf', '#ffcf9f'].map((c) => k.mat(c, { glow: 0.9 }));

const SCENES: Record<PlaceId, (k: Kit) => THREE.Object3D> = {
  tonne(k) {
    const root = k.group(), wood = k.mat('#b57f58'), wood2 = k.mat('#a26d4e'), dark = k.mat('#6d4640'), iron = k.mat('#6f7f98'), g1 = k.mat('#5fa869'), g2 = k.mat('#8fcb72'), far = k.mat('#7cc0a8', { soft: true }), far2 = k.mat('#62ab9a', { soft: true });
    root.add(sky(k, [[24, '#6fb3c9'], [15, '#82c4cf'], [10, '#9ad4d2'], [6, '#b7e2d2'], [2, '#d3eecf']]));
    const c1 = k.mat(['#9cc7d0', '#bfe0e0', '#dcf1ea', '#f3fbf2', '#ffffff'], { soft: true }), c2 = k.mat(['#86b3c4', '#9cc7d0', '#b5d8da', '#cfe9e4', '#e0f3ec'], { soft: true });
    root.add(puffs(k, c2, [-3, 16.4, -12], 2.2, 3, 7), puffs(k, c1, [4.2, 14.2, -11.5], 1.5, 5, 6), puffs(k, c1, [-9.5, 13, -11.5], 1.9, 9, 7), puffs(k, c2, [10, 17, -12], 2, 2, 6));
    root.add(k.ball(7, far, [-6, -0.6, -11], [1.3, 0.75, 0.2]), k.ball(7, far2, [7, -1.4, -10.5], [1.3, 0.72, 0.2]), k.ball(4, far, [0.5, 0.4, -11], [1.5, 0.7, 0.2]));
    for (const [x, y, s, n] of [[-9, 4.2, 1.1, 1], [-1.6, 3, 0.8, 2], [2.4, 3, 0.7, 3], [10.6, 3.2, 1.2, 4]]) root.add(bush(k, [x, y, -9.5], s, k.mat('#4f9f78'), k.mat('#74bd84'), n));
    // The shed with its gutter; the pipe ends above the barrel.
    const wall = k.mat('#c98f6b'), wall2 = k.mat('#b87c5c'), roof = k.mat('#d9695a'), roof2 = k.mat('#c25250'), tin = k.mat('#a9bfd0'), shed = k.group([6.6, 0, -6]);
    for (let i = 0; i < 9; i++) shed.add(k.box(0.86, 9.6, 0.4, i % 2 ? wall : wall2, [-2.2 + i * 0.9, 3.4, 0]));
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) shed.add(k.ball(0.62, (i + r) % 3 ? roof : roof2, [-3.4 + i * 0.94 + (r % 2) * 0.47, 8.3 + r * 0.66, 0.9 - r * 0.45], [0.86, 0.72, 0.5]));
    const pane = k.mat('#ffe9a8', { glow: 0.5 }), frame = k.mat('#fff3d6'); shed.add(k.box(2.1, 2.4, 0.3, frame, [1, 4.4, 0.2]), k.box(0.8, 0.95, 0.3, pane, [0.52, 4.95, 0.28]), k.box(0.8, 0.95, 0.3, pane, [1.48, 4.95, 0.28]), k.box(0.8, 0.85, 0.3, pane, [0.52, 3.85, 0.28]), k.box(0.8, 0.85, 0.3, pane, [1.48, 3.85, 0.28]), k.box(2.3, 0.4, 0.6, wood, [1, 3, 0.4])); [-0.6, 0, 0.6].forEach((x, i) => shed.add(k.ball(0.26, k.mat(['#ff8fb0', '#ffd35e', '#ff8fb0'][i]), [1 + x, 3.45, 0.6]), k.ball(0.2, g2, [1 + x + 0.25, 3.25, 0.6])));
    const gutter = k.tube(0.24, 0.24, 10.2, tin, [-3.9, 7.7, 1.5], 14); gutter.rotation.z = -PI / 2; const pipe = k.tube(0.24, 0.24, 4.4, tin, [-2.9, 3.4, 1.4], 14), elbow = k.tube(0.24, 0.26, 1.5, tin, [-2.9, 3.6, 1.4], 14); elbow.rotation.z = 2.2; shed.add(gutter, pipe, elbow); root.add(shed);
    root.add(k.ball(13, k.mat('#83c98a'), [0, -9.6, -7.5], [1.3, 0.72, 0.2]));
    // Sunflowers on the left.
    const petal = k.mat('#ffcf4d'), seed = k.mat('#8a5648'), stem = k.mat('#4f9259');
    for (const [x, h, z, t] of [[-4.3, 7.6, -4, 0.1], [-6.4, 5.8, -3.6, -0.12], [-8.8, 8.4, -4.4, 0.06], [-10.9, 6.6, -4, -0.1]]) { const f = k.group([x, -1, z], k.tube(0.16, 0.11, h, stem, [0, 0, 0], 10), leaf(k, g1, stem, [0, h * 0.42, 0.1], 0.8, -1.1), leaf(k, g2, stem, [0, h * 0.6, 0.1], 0.7, 1.1)), head = k.group([0, h, 0.2]); for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2; const p = k.ball(0.34, petal, [cos(a) * 0.86, sin(a) * 0.86, 0], [1.25, 0.6, 0.3]); p.rotation.z = a; head.add(p); } head.add(k.ball(0.62, seed, [0, 0, 0.1], [1, 1, 0.4])); f.add(head); f.rotation.z = t; root.add(f); }
    root.add(leaf(k, g1, stem, [-5.4, -3.6, 1], 2.4, 0.5), leaf(k, g2, stem, [-7.4, -4, 0.4], 2.6, 0.15), leaf(k, g1, stem, [6.2, -3.8, 1], 2.3, -0.5), leaf(k, g2, stem, [8.2, -4, 0.4], 2.7, -0.1), leaf(k, g1, stem, [11, -4, 0.4], 2.4, -0.5), leaf(k, g1, stem, [-10.4, -4, 0.4], 2.5, 0.5));
    // The barrel is the stage.
    const staves = k.lathe(fine([[0, 0], [6.3, 0], [6.5, 0.15], [6.45, -0.5], [6.95, -3.5], [6.6, -7], [6, -9]]), (x, y, z) => { const a = Math.atan2(z, x); return y < -0.45 && ((y < -1 && y > -1.9) || (y < -6 && y > -6.9)) ? iron : y > -0.05 ? (abs(((x + 20) % 1.1) - 0.55) > 0.48 ? dark : Math.floor((x + 20) / 1.1) % 3 ? wood : wood2) : abs(sin(a * 13)) < 0.12 ? dark : Math.floor(((a + 7) * 13) / PI) % 3 ? wood : wood2; }, [0, -2.3, 0], 200); staves.scale.z = 0.62;
    for (let i = 0; i < 14; i++) { const x = (i - 6.5) * 0.92, half = Math.sqrt(max(0, 6.35 ** 2 - x * x)) * 0.62; root.add(k.box(0.84, 0.12, half * 2, i % 3 ? wood : wood2, [x, -2.24, 0])); }
    root.add(staves);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) root.add(k.ball(0.09, k.mat('#cfd9ea', { weight: 2 }), [s * (0.4 + i * 0.75), -3.76, 4.25 - i * i * 0.05]));
    const grass = k.mat('#6db86a'); root.add(k.ball(13, grass, [0, -11.6, 1], [1.4, 0.33, 0.6])); for (let i = 0; i < 26; i++) root.add(bush(k, [-12.5 + i, -8.2 - sin(i * 1.7) * 0.4, 5], 0.55, g1, g2, i + 20));
    return root;
  },

  daecher(k) {
    const root = k.group(), rnd = seeded(12), ink = k.mat('#2b2a5e', { flat: true, soft: true }), far = k.mat('#39397c', { flat: true, soft: true }), lit = k.mat('#ffd98a', { glow: 0.9, flat: true }), lit2 = k.mat('#ffb36b', { glow: 0.8, flat: true }), off = k.mat('#4a4a94', { flat: true });
    root.add(sky(k, [[24, '#1f1f4f'], [16, '#2a2a68'], [11, '#383a85'], [7, '#5450a0'], [3, '#8a64ad'], [0, '#c57fae']]));
    const st = k.mat('#fff0c0', { flat: true, glow: 1, soft: true }); for (let i = 0; i < 70; i++) root.add(k.ball(rnd() < 0.2 ? 0.11 : 0.06, st, [rnd() * W - W / 2, 6 + rnd() * 14, -13.5]));
    const moon = k.mat('#fff0c0', { flat: true, glow: 0.6, soft: true }), md = k.mat('#f3d79a', { flat: true, glow: 0.5, soft: true }); root.add(k.ball(1.9, (x, y) => (Math.hypot(x + 0.3, y - 0.3) < 0.24 || Math.hypot(x - 0.4, y + 0.2) < 0.18 || Math.hypot(x + 0.1, y + 0.5) < 0.14 ? md : moon), [-3, 15.4, -13], [1, 1, 0.2]));
    const cl = k.mat(['#4a4590', '#5d56a6', '#746ab8', '#8d80c8', '#a898d8'], { soft: true }); root.add(puffs(k, cl, [2.6, 13.6, -12.6], 1.5, 4, 7), puffs(k, cl, [-9, 11.8, -12.6], 1.7, 8, 7), puffs(k, cl, [9.5, 15.6, -12.6], 1.8, 6, 7));
    const house = (x: number, w: number, h: number, z: number, wall: Mat, roof: Mat, win: Mat[], step = 1.35) => { const g = k.group([x, -4, z], k.box(w, h, 1.2, wall, [0, h / 2, 0]), k.cookie([[-w / 2 - 0.35, 0], [w / 2 + 0.35, 0], [w * 0.16, w * 0.5], [-w * 0.16, w * 0.5]], 1.4, roof, [0, h, 0], 0.05), k.box(0.6, 1.5, 0.6, wall, [w * 0.24, h + w * 0.42, 0.1])); for (let yy = h - 1.1; yy > 1; yy -= step + 0.3) for (let xx = -w / 2 + 0.8; xx < w / 2 - 0.4; xx += step) g.add(k.box(0.62, 0.86, 0.1, win[Math.floor(rnd() * win.length)], [xx, yy, 0.62])); return g; };
    for (let i = 0; i < 9; i++) root.add(house(-12 + i * 3, 3, 8 + rnd() * 3.4, -11, i % 2 ? ink : far, ink, [off, off, lit2, off], 1));
    const w1 = k.mat('#7a5a8f'), w2 = k.mat('#4f6a9c'), w3 = k.mat('#a86a7e'), r1 = k.mat('#c25a62'), r2 = k.mat('#4a4a86'), r3 = k.mat('#6b5aa8'), wins = [lit, off, lit2, lit];
    root.add(house(-5.6, 4.2, 9.6, -7, w1, r2, wins), house(5.6, 4.4, 8.4, -7, w2, r1, wins), house(-10.6, 4.6, 11.4, -7.4, w3, r3, wins), house(10.8, 4.8, 11, -7.4, w1, r1, wins), house(0.1, 4, 5.6, -8.4, w3, r2, wins));
    // Socks on the line, because everything is about wet feet.
    const cord = k.mat('#d9cfe8'), sock = (x: number, y: number, a: string, b: string) => { const m = k.mat(a), n = k.mat(b); return k.group([x, y, -5], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, -0.85, 0], 0.24, 0.23), S.limb([0, -0.85, 0], [0.42, -1, 0], 0.24, 0.2)), (_x, h) => (sin(h * 13) > 0.2 ? n : m), [[-0.5, -1.5, -0.4], [0.9, 0.4, 0.4]], 0.05), k.box(0.09, 0.3, 0.1, k.mat('#ffd35e'), [0, 0.24, 0.2])); };
    root.add(lamps(k, [-5.6, 9.4, -5], [5.8, 8.4, -5], 1.4, 8, [], cord));
    [['#ff8fa3', '#fff3d6'], ['#7fd9c9', '#3f8f9f'], ['#ffd35e', '#e8904a'], ['#c9a8f0', '#7a5ac0'], ['#ff8fa3', '#d8436d']].forEach(([a, b], i) => { const t = 0.14 + i * 0.18; root.add(sock(-5.6 + 11.4 * t, 9.1 - t - sin(t * PI) * 1.4, a, b)); });
    root.add(lamps(k, [-12.6, 6.4, -4], [-4, 4.6, -4], 1.4, 7, bulbs(k), cord), lamps(k, [4, 4.6, -4], [12.6, 6.6, -4], 1.4, 7, bulbs(k), cord));
    // Tiled roof as the stage.
    const t1 = k.mat('#c96a66'), t2 = k.mat('#b45560'), t3 = k.mat('#d98274'), tin = k.mat('#8fa3c9'), deck = k.mat('#8a6a86'), deck2 = k.mat('#7a5a7a'), gap = k.mat('#4a3560');
    root.add(planks(k, 14, 5.4, -2.5, deck, deck2, gap)); for (let r = 0; r < 9; r++) for (let i = 0; i < 28; i++) root.add(k.ball(0.62, [t1, t2, t1, t3][(i * 7 + r * 3) % 4], [-13 + i * 0.96 + (r % 2) * 0.48, -3.9 - r * 0.78, 2.6 + r * 0.36], [0.84, 0.74, 0.5]));
    const gut = k.tube(0.3, 0.3, 27, tin, [-13.5, -3.45, 3], 14); gut.rotation.z = -PI / 2; root.add(gut);
    for (const x of [-8.4, 8.8]) root.add(k.group([x, -2.4, 0.4], k.box(1.5, 3.4, 1.3, k.mat('#a86a6a'), [0, 1.7, 0]), k.box(1.8, 0.4, 1.6, k.mat('#8a5060'), [0, 3.5, 0]), k.tube(0.36, 0.3, 0.8, r1, [0, 3.7, 0], 16)));
    return root;
  },

  teich(k) {
    const root = k.group(), rnd = seeded(5), g1 = k.mat('#2f7a68'), g2 = k.mat('#4fa07a'), g3 = k.mat('#256058'), stem = k.mat('#3f8a5f'), brown = k.mat('#8a5648');
    root.add(sky(k, [[24, '#173f56'], [16, '#1f5a68'], [11, '#2f7a7a'], [7, '#58a088'], [4, '#9cc894'], [2.4, '#dfe3a0']]));
    const moon = k.mat('#fbf6c9', { flat: true, glow: 0.7, soft: true }); root.add(k.ball(1.5, moon, [2.6, 14.6, -13], [1, 1, 0.2])); const st = k.mat('#e9f7d0', { flat: true, glow: 1, soft: true }); for (let i = 0; i < 40; i++) root.add(k.ball(0.06, st, [rnd() * W - W / 2, 9 + rnd() * 11, -13.5]));
    for (let i = 0; i < 14; i++) root.add(bush(k, [-13 + i * 2, 2.6 + sin(i * 2.1) * 0.7, -11], 1.35, g3, g1, i + 3)); for (let i = 0; i < 6; i++) root.add(bush(k, [-11.4 + i * 4.6, 2.2, -10], 1 + (i % 2) * 0.3, g1, g2, i + 40));
    root.add(sky(k, [[2.2, '#8fc79a'], [1, '#5faa92'], [-0.8, '#3f8f88'], [-3.6, '#2f7a7f'], [-7, '#23636f'], [-10, '#1c4f60']], -9, { y0: -12, y1: 2.2, wave: 0.12 }));
    const gl = k.mat('#e6f0b0', { flat: true, glow: 0.3, soft: true }), glow2 = k.mat('#a8dcb0', { flat: true, soft: true }); for (let i = 0; i < 34; i++) { const y = 1.7 - (i % 17) * 0.62, w = 0.5 + rnd() * 0.9; root.add(k.box(w, 0.09, 0.05, i < 17 ? gl : glow2, [(i < 17 ? 2.6 : -4) + (rnd() - 0.5) * (i < 17 ? 1.8 : 14), y, -8.8])); }
    // Willow branches hang in from above.
    for (let i = 0; i < 17; i++) { const x = -12.6 + i * 1.58 + rnd() * 0.5, len = 2.4 + rnd() * 2.6 + min(5, abs(x) * 0.62), g = k.group([x, 20.6, -4 + (i % 3)]); for (let j = 0; j < len / 0.42; j++) { const l = k.ball(0.23, j % 3 ? g1 : g2, [sin(j * 0.35 + i) * 0.24 + (j % 2 ? 0.17 : -0.17), -j * 0.42, 0], [0.62, 1.35, 0.4]); l.rotation.z = j % 2 ? 0.6 : -0.6; g.add(l); } root.add(g); }
    for (const [x, h, z] of [[-4.9, 7.4, -2], [-5.8, 5.6, -1.6], [-6.8, 8.6, -2.4], [-8.4, 6.6, -2], [-10.2, 9, -2.4], [-11.8, 6, -2], [5, 6.4, -2], [6, 8.2, -2.4], [7.2, 5.6, -1.6], [8.8, 8.8, -2.2], [10.4, 6.6, -2], [11.9, 8, -2.4]]) { const r = k.group([x, -3, z], k.tube(0.1, 0.07, h, stem, [0, 0, 0], 9), k.sdf(S.limb([0, h - 0.4, 0], [0, h + 0.9, 0], 0.26, 0.24), brown, [[-0.4, h - 0.9, -0.4], [0.4, h + 1.4, 0.4]], 0.07), k.tube(0.05, 0.02, 0.6, stem, [0, h + 1.1, 0], 8)); for (const s of [-1, 1]) { const b = k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.4 * s, h * 0.42, 0], 0.14, 0.12), S.limb([0.4 * s, h * 0.42, 0], [1.2 * s, h * 0.66, 0], 0.12, 0.03)), s > 0 ? g2 : g1, [[-1.5, -0.3, -0.3], [1.5, h * 0.7 + 0.3, 0.3]], 0.08); r.add(b); } r.rotation.z = sin(x) * 0.07; root.add(r); }
    const pad = k.mat('#6dbf72'), vein = k.mat('#8fd68a'), rim = k.mat('#4a9a62'), lily = (x: number, y: number, z: number, r: number, turn = 0, fl?: string) => { const g = k.group([x, y, z], k.lathe([[0, 0.02], [r * 0.93, 0.02], [r, 0.22], [r * 1.02, 0.02], [r * 0.9, -0.12]], (a, _b, c) => { const an = Math.atan2(c, a), q = Math.hypot(a, c) / r; return q > 0.92 ? rim : abs(sin(an * 6)) < 0.07 + 0.05 * q && q > 0.12 ? vein : pad; }, [0, 0, 0], 72)); if (fl) { const p1 = k.mat(fl), p2 = k.mat('#fff0f6'); for (let q = 0; q < 2; q++) for (let i = 0; i < 8; i++) { const a = (i / 8 + q / 16) * PI * 2, p = k.ball(0.3, q ? p2 : p1, [cos(a) * (0.5 - q * 0.2), 0.3 + q * 0.2, sin(a) * (0.5 - q * 0.2)], [0.8, 1.2, 0.8]); g.add(p); } g.add(k.ball(0.2, k.mat('#ffd35e', { glow: 0.3 }), [0, 0.75, 0.1])); } g.rotation.y = turn; return g; };
    root.add(lily(0, -2.5, 0, 6.8, 0.3), lily(-9.6, -3.2, 1, 2.1, 1, '#ff9fc4'), lily(9.6, -2.6, 0, 2.2, 2, '#ff9fc4'), lily(-3.2, -6.6, 6, 1.6, 2, '#ffb7d2'), lily(3.6, -7.4, 6, 1.4, 1), lily(-7.4, -7.6, 6, 1.8, 0.4), lily(8, -7, 6, 1.7, 0.9, '#ffb7d2'));
    root.add(...[[-5.6, -2.3, 0.6], [5.7, -2.3, 0.4]].map(([x, y, z], i) => { const g = lily(x, y, z, 0.01, i, '#ff9fc4'); g.scale.setScalar(1.1); return g; }));
    return root;
  },

  bucht(k) {
    const root = k.group(), rnd = seeded(8), wood = k.mat('#c08a5f'), wood2 = k.mat('#a97350'), dark = k.mat('#6d4640');
    root.add(sky(k, [[24, '#5b4a8f'], [17, '#8a5a9c'], [13, '#c46a94'], [10, '#ec8478'], [7, '#ffa869'], [4.6, '#ffcf7a']]));
    const sun = k.mat('#fff0b0', { flat: true, glow: 0.8, soft: true }), sun2 = k.mat('#ffdf8a', { flat: true, glow: 0.7, soft: true }); root.add(k.ball(3.4, (_x, y) => (y < -0.12 && sin(y * 46) > 0.1 ? sun2 : sun), [0.6, 5.6, -13], [1, 1, 0.1]));
    const c = k.mat(['#a85a90', '#d06f8f', '#f08f8a', '#ffb58a', '#ffd9a0'], { soft: true }); root.add(puffs(k, c, [-4, 12.6, -12.6], 1.4, 5, 7), puffs(k, c, [5, 15.4, -12.6], 1.7, 3, 8), puffs(k, c, [-10, 16.6, -12.6], 2, 7, 7), puffs(k, c, [10.4, 10.6, -12.6], 1.5, 9, 7));
    root.add(sky(k, [[4.2, '#ffb976'], [3.4, '#e98a86'], [2, '#b56c98'], [0, '#7a62a0'], [-2.4, '#56679f'], [-6, '#468fa8'], [-8, '#7cc4b8']], -9, { y0: -12, y1: 4.2, wave: 0.1 }));
    const gl = k.mat('#ffe6a0', { flat: true, glow: 0.6, soft: true }), gl2 = k.mat('#d98fa8', { flat: true, soft: true }); for (let i = 0; i < 50; i++) { const y = 3.9 - (i % 25) * 0.36, near = i < 25, w = near ? 0.6 + (4 - y) * 0.16 + rnd() * 0.6 : 0.5 + rnd(); root.add(k.box(w, 0.09, 0.05, near ? gl : gl2, [near ? 0.6 + (rnd() - 0.5) * 1.8 : (rnd() - 0.5) * 24, y, -8.8])); }
    const hull = k.mat('#8a4a5a'), sail = k.mat('#fff0dc'); root.add(k.group([-4.4, 4, -8.6], k.sdf(S.cut(S.egg(0, 0, 0, 1.1, 0.55, 0.4), S.box(0, 0.5, 0, 2, 0.5, 1)), hull, [[-1.4, -0.8, -0.6], [1.4, 0.3, 0.6]], 0.07), k.tube(0.05, 0.04, 2.3, dark, [0, 0, 0], 8), k.cookie([[0.1, 0.3], [1, 0.4], [0.1, 2.2]], 0.05, sail), k.cookie([[-0.1, 0.4], [-0.75, 0.5], [-0.1, 1.9]], 0.05, k.mat('#ff9f8a'))));
    const rock = k.mat('#6d5a86', { soft: true }), g3 = k.mat('#5f8a7a'); root.add(k.ball(2.6, rock, [9.8, 3.6, -9], [1.3, 0.9, 0.5]), k.ball(1.6, rock, [7.2, 3.6, -9], [1.1, 0.7, 0.5]), bush(k, [10, 5.6, -8.8], 0.9, g3, k.mat('#83a88a'), 5)); root.add(k.group([8.3, 4.8, -8.5], k.tube(0.42, 0.3, 3, (_x, y) => (Math.floor(y / 0.6) % 2 ? k0 : k1), [0, 0, 0], 16), k.tube(0.42, 0.42, 0.18, dark, [0, 3, 0], 16), k.ball(0.3, k.mat('#ffe9a0', { glow: 1 }), [0, 3.4, 0]), k.tube(0.42, 0.02, 0.5, k0h(k), [0, 3.65, 0], 16)));
    // Palms frame the view.
    const bark = k.mat('#a5714f'), bark2 = k.mat('#8a5a45'), f1 = k.mat('#4f9f6d'), f2 = k.mat('#7cc27a'), palm = (x: number, y: number, h: number, bend: number, s: number) => { const g = k.group([x, y, -3]); for (let i = 0; i < 46; i++) { const t = i / 45; g.add(k.ball(0.36 - t * 0.12 + (i % 4 === 0 ? 0.05 : 0), i % 4 ? bark : bark2, [bend * t * t, h * t, 0], [1, 1.1, 1])); } const top = k.group([bend, h, 0]); for (let i = 0; i < 9; i++) { const a = -0.5 + (i / 8) * (PI + 1); for (let j = 1; j < 10; j++) { const u = j / 9, l = k.ball(0.33 * (1.15 - u * 0.7), (i + (j % 3 === 0 ? 1 : 0)) % 2 ? f1 : f2, [cos(a) * u * 3.1, sin(a) * u * 1.7 - u * u * 1.8, (i % 3) * 0.3 - 0.3], [1.35, 0.6, 0.6]); l.rotation.z = a - u * 1.1 * Math.sign(cos(a)); top.add(l); } } top.add(...[-0.3, 0.2].map((q) => k.ball(0.33, k.mat('#8a5648'), [q, -0.3, 0.3]))); g.add(top); g.scale.setScalar(s); return g; };
    root.add(palm(-6.6, -3, 12.4, 1.6, 1.05), palm(-11.6, -3, 9, -0.6, 1), palm(7.4, -3, 10.6, -1.1, 1.05), palm(11.8, -3, 13, -0.6, 1));
    // A raft on the sand as the stage.
    const sand = k.mat('#f2cf96'), sand2 = k.mat('#e3b67e'); root.add(k.sdf(S.melt(0.6, S.egg(0, -7, 1, 15, 3.6, 5), S.egg(-9, -4.4, -1, 5, 1.6, 2.4), S.egg(9.4, -4.6, -1, 5, 1.7, 2.4)), (x, y, z) => (sin(x * 1.3 + sin(z * 2 + y * 3) * 0.8) > 0.86 ? sand2 : sand), [[-15, -11, -4], [15, -2, 6]], 0.2));
    root.add(planks(k, 13.4, 5.4, -2.5, wood, wood2, dark)); for (let i = 0; i < 7; i++) { const l = k.tube(0.42, 0.42, 1.4, i % 2 ? wood : wood2, [-6 + i * 2, -3.2, 2.2], 14); l.rotation.x = PI / 2; root.add(l); }
    root.add(lamps(k, [-6.4, 3.4, 0], [-12.6, 5.4, 0], 0.9, 6, bulbs(k), dark), lamps(k, [6.4, 3.4, 0], [12.6, 5.4, 0], 0.9, 6, bulbs(k), dark), k.tube(0.12, 0.1, 5.8, dark, [-6.4, -2.4, 0], 9), k.tube(0.12, 0.1, 5.8, dark, [6.4, -2.4, 0], 9));
    const shell = (x: number, y: number, col: string) => k.ball(0.45, (a, b) => (sin(Math.atan2(b + 0.6, a) * 14) > 0.3 ? k.mats[k.mats.length - 1] : k.mats[k.mats.length - 2]), [x, y, 5.4], [1, 0.8, 0.5]); for (const [x, y, a, b] of [[-4.2, -6.4, '#ff9fb4', '#ffd0d8'], [4.6, -7.2, '#c9a8f0', '#e6d6ff'], [-8.4, -5.8, '#ffb36b', '#ffe0b0'], [8.8, -5.9, '#ff9fb4', '#ffd0d8']] as const) { k.mat(a); k.mat(b); root.add(shell(x, y, a)); }
    root.add(k.cookie(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? 0.28 : 0.6; return [cos(a) * q, sin(a) * q] as [number, number]; }), 0.2, k.mat('#ff8a5e'), [1, -8, 5.4], 0.09));
    return root;
  },

  wolken(k) {
    const root = k.group(), rnd = seeded(21);
    root.add(sky(k, [[24, '#2f2f6d'], [16, '#454590'], [11, '#6563b5'], [6, '#8f86d0'], [2, '#bda6e0'], [-2, '#e3c4e6'], [-6, '#f6dfe6']]));
    const st = k.mat('#fff6d0', { flat: true, glow: 1, soft: true }); for (let i = 0; i < 60; i++) root.add(k.ball(rnd() < 0.2 ? 0.11 : 0.06, st, [rnd() * W - W / 2, 7 + rnd() * 13, -13.5]));
    const bow = ['#ff8f9f', '#ffb87a', '#ffe08a', '#9fe0a8', '#8fc8f5', '#b9a0ee'].map((c) => k.mat(c, { flat: true, glow: 0.25, soft: true })); bow.forEach((m, i) => root.add(k.geo(new THREE.TorusGeometry(11.2 - i * 0.46, 0.25, 8, 90, PI), m, [0, 1, -12.8 + i * 0.01])));
    const a = k.mat(['#8a80c4', '#a99ddb', '#cbbdf0', '#e9dcfa', '#fffaff'], { soft: true }), b = k.mat(['#6f69b3', '#8b82ca', '#a89cdc', '#c5b6ec', '#ddcff5'], { soft: true }), d = k.mat(['#575399', '#6d67b0', '#857cc4', '#9d92d4', '#b5a8e0'], { soft: true });
    root.add(puffs(k, d, [-7.6, 9.2, -12], 2, 4, 7), puffs(k, d, [8, 11.6, -12], 2.2, 5, 7), puffs(k, d, [0.4, 6, -12], 1.6, 9, 8));
    // The castle: towers with pointed roofs, half hidden in cloud.
    const wall = k.mat('#e6dcfa'), wall2 = k.mat('#cfc2ee'), roof = k.mat('#7a6ad0'), roof2 = k.mat('#ff9fc4'), win = k.mat('#ffe39a', { glow: 0.8 }), flag = k.mat('#ffd23f');
    const tower = (x: number, y: number, z: number, r: number, h: number, m: Mat) => k.group([x, y, z], k.tube(r * 1.06, r, h, wall, [0, 0, 0], 22), ...[0.3, 0.5].map((q) => k.tube(r * 1.07, r * 1.07, 0.3, wall2, [0, h * q, 0], 22)), k.tube(r * 1.3, r * 1.25, 0.4, wall2, [0, h, 0], 22), k.tube(r * 1.36, 0.02, r * 2.6, m, [0, h + 0.4, 0], 22), k.tube(0.05, 0.05, 1, wall2, [0, h + r * 2.9, 0], 8), k.cookie([[0, 0], [0.9, 0.25], [0, 0.5]], 0.05, flag, [0.05, h + r * 2.9 + 0.45, 0], 0.02), k.sdf(S.melt(0.05, S.ball(0, 0.22, 0, 0.24), S.box(0, -0.08, 0, 0.24, 0.3, 0.2)), win, [[-0.4, -0.5, -0.4], [0.4, 0.6, 0.4]], 0.06, [0, h * 0.72, r * 0.9]));
    root.add(tower(-5.4, 1, -8, 1.15, 7.6, roof), tower(-3.5, 1, -8.6, 0.85, 5.4, roof2), tower(5.6, 1, -8, 1.2, 6.4, roof2), tower(3.8, 1, -8.6, 0.85, 8.2, roof), tower(-9, 1, -8.4, 1.25, 9.6, roof2), tower(9.4, 1, -8.4, 1.3, 9, roof), k.box(9, 3.4, 1, wall, [0, 2.4, -9.2]), ...Array.from({ length: 8 }, (_, i) => k.box(0.6, 0.6, 1, wall2, [-3.9 + i * 1.12, 4.3, -9.2])));
    for (let i = 0; i < 9; i++) root.add(puffs(k, i % 2 ? a : b, [-12 + i * 3, 0.3 + sin(i * 2) * 0.5, -6.4 + (i % 2)], 1.2, i + 11, 6));
    root.add(puffs(k, a, [-8.6, -1.8, -2], 1.7, 31, 7), puffs(k, a, [8.8, -1.8, -2], 1.7, 32, 7));
    // Cloud stage.
    const parts = Array.from({ length: 13 }, (_, i) => S.ball(-6.4 + i * 1.07, -3.6 - sin((i / 12) * PI) * 0.5, 1.5 + sin((i / 12) * PI) * 1.2, 1 + rnd() * 0.25)); root.add(k.sdf(S.melt(0.35, S.egg(0, -3.2, 0, 7.3, 0.95, 3), ...parts), a, [[-8.6, -6.1, -3.4], [8.6, -1.9, 5]], 0.14));
    for (let i = 0; i < 10; i++) root.add(puffs(k, i % 3 ? b : a, [-12.6 + i * 2.8, -6.2 - (i % 2) * 1.4, 4], 1.5, i + 50, 6)); for (let i = 0; i < 10; i++) root.add(puffs(k, a, [-13 + i * 2.9, -9.4, 5], 1.7, i + 70, 6));
    root.add(lamps(k, [-7.4, 4, -3], [-13, 6.4, -3], 1, 5, bulbs(k), wall2), lamps(k, [7.4, 4, -3], [13, 6.4, -3], 1, 5, bulbs(k), wall2));
    return root;
  },
};
let k0: Mat, k1: Mat;
const k0h = (k: Kit) => k.mat('#d8606a');

export default (Object.keys(SCENES) as PlaceId[]).map((id): SheetDef => sheet({
  name: `ort-${id}`, standalone: true, scale: 20, canvas: [512, 600], pitch: 7, centerY: 5, outline: 'none', contrast: 0.9, light: [-0.4, 0.75, 0.55],
  build(k) { k0 = k.mat('#e8707a'); k1 = k.mat('#fff0e0'); return { root: SCENES[id](k) }; },
}));
