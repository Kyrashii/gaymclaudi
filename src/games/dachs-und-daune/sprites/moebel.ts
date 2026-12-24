import { S, THREE, seeded, sheet, type Kit, type Mat } from '@sprites';
import { RAUM } from '../sim/masse';
import { PI, abs, cos, dreh, floor, hypot, kasten, seil, sin, type V } from './teile';

/** Furniture shared by the rooms. Units are those of the figures: a grown animal is about 2.3 high. */
export type P = Mat | ((x: number, y: number, z: number) => Mat);
export const platt = { flat: true, soft: true } as const;
export const rest = (a: number, n: number) => ((a % n) + n) % n;
export const rausch = (x: number, y: number) => sin(x * 3.1 + sin(y * 2.3) * 2) * sin(y * 2.7 + sin(x * 1.7) * 2);

/** `vorn` holds what stands in front of the figures; it is drawn a second time on top of them. */
export const raum = (name: string, build: (k: Kit, g: THREE.Group, vorn: THREE.Group) => void) => sheet({
  name: `raum-${name}`, standalone: true, scale: RAUM.scale, canvas: [RAUM.w, RAUM.h], pitch: RAUM.pitch, centerY: RAUM.centerY, outline: 'none', contrast: 0.85, light: [-0.35, 0.75, 0.56], clips: { bild: { frames: 2, fps: 1 } },
  build(k) { const g = k.group(), v = k.group(); build(k, g, v); return { root: k.group([0, 0, 0], g, v), pose: ({ frame }) => { g.visible = !frame; } }; },
});
export const wand = (k: Kit, g: THREE.Group, paint: (x: number, y: number) => Mat, y0 = 0, y1 = 9.6, z = -4) => { const h = y1 - y0; g.add(k.geo(new THREE.PlaneGeometry(20, h, 480, Math.round(h * 24)), (x, y) => paint(x, y + (y0 + y1) / 2), [0, (y0 + y1) / 2, z])); };
/** Paint gets x and depth, 0 is where the figures stand. */
export const boden = (k: Kit, g: THREE.Group, paint: (x: number, z: number) => Mat, y = 0) => { const m = k.geo(new THREE.PlaneGeometry(20, 9.4, 480, 230), (x, py) => paint(x, 0.6 - py), [0, y, 0.6]); m.rotation.x = -PI / 2; g.add(m); };

export const dielen = (k: Kit, a: string, b: string, fuge: string) => { const m = [k.mat(a, platt), k.mat(b, platt)], f = k.mat(fuge, platt); return (x: number, z: number) => { const r = floor(z / 0.9), u = x / 4.2 + r * 0.37; return rest(z, 0.9) < 0.07 || abs(u - Math.round(u)) < 0.008 ? f : abs(sin(z * 11 + sin(x * 0.9 + r) * 1.4)) < 0.06 ? f : m[rest(r * 3 + Math.round(u), 2)]; }; };
export const kacheln = (k: Kit, a: string, b: string, fuge: string, n = 1.1) => { const m = [k.mat(a, platt), k.mat(b, platt)], f = k.mat(fuge, platt); return (x: number, z: number) => (rest(x, n) < 0.05 || rest(z, n) < 0.06 ? f : m[rest(floor(x / n) + floor(z / n), 2)]); };
export const pflaster = (k: Kit, a: string, b: string, c: string, fuge: string) => { const m = [k.mat(a, platt), k.mat(b, platt), k.mat(c, platt)], f = k.mat(fuge, platt); return (x: number, z: number) => { const r = floor(z / 0.62), u = x / 0.92 + rest(r, 2) * 0.5 + sin(r * 5) * 0.12, i = floor(u), fx = u - i, fz = rest(z, 0.62) / 0.62; return hypot(Math.max(0, abs(fx - 0.5) - 0.34) * 1.5, Math.max(0, abs(fz - 0.5) - 0.3)) > 0.13 ? f : m[rest(i * 7 + r * 5 + floor(sin(i * 3 + r) * 3), 3)]; }; };
/** Wallpaper above a wooden panel. */
export const tapete = (k: Kit, a: string, b: string, o: { muster?: 'streifen' | 'punkte' | 'rauten' | 'glatt'; holz?: string; holz2?: string; hoch?: number } = {}) => {
  const A = k.mat(a, platt), B = k.mat(b, platt), h = k.mat(o.holz ?? '#8a5f4a', platt), h2 = k.mat(o.holz2 ?? '#744d40', platt), H = o.hoch ?? 2.3, art = o.muster ?? 'streifen';
  return (x: number, y: number) => {
    if (y < H) return y > H - 0.22 || y < 0.3 ? h2 : rest(x, 0.8) < 0.07 ? h2 : h;
    if (art === 'glatt') return rausch(x * 0.7, y * 0.7) > 0.72 ? B : A;
    if (art === 'streifen') return rest(x, 1.1) < 0.42 ? B : A;
    const u = x / 0.95, v = (y - H) / 0.95, ox = rest(floor(v), 2) * 0.5, fx = rest(u + ox, 1) - 0.5, fy = rest(v, 1) - 0.5;
    return (art === 'punkte' ? hypot(fx, fy) < 0.15 : abs(fx) + abs(fy) < 0.2) ? B : A;
  };
};
export const ziegel = (k: Kit, farben: string[], fuge: string, b = 0.95, h = 0.42) => { const m = farben.map((c) => k.mat(c, platt)), f = k.mat(fuge, platt); return (x: number, y: number) => { const r = floor(y / h), u = x / b + rest(r, 2) * 0.5; return rest(y, h) < 0.06 || rest(u, 1) < 0.06 ? f : m[rest(floor(u) * 7 + r * 3 + floor(sin(r * 9 + floor(u)) * 4), m.length)]; }; };

export function fenster(k: Kit, x: number, y: number, w: number, h: number, o: { himmel?: [string, string]; rahmen?: string; vorhang?: string; z?: number; kreuz?: boolean; mond?: boolean; glow?: number; brett?: boolean } = {}) {
  const z = o.z ?? -3.95, r = k.mat(o.rahmen ?? '#f0dcc4'), [a, b] = o.himmel ?? ['#f7d9a8', '#f2b98a'], gl = o.glow ?? 0.5, A = k.mat(a, { ...platt, glow: gl }), B = k.mat(b, { ...platt, glow: gl }), g = k.group([x, y, z]);
  g.add(k.geo(new THREE.PlaneGeometry(w, h, Math.round(w * 16), Math.round(h * 16)), (px, py) => (py + sin(px * 2.2 + x) * 0.18 < -h * 0.12 ? B : A), [0, h / 2, 0.02]));
  if (o.mond) g.add(k.ball(Math.min(w, h) * 0.16, k.mat('#fff3c4', { ...platt, glow: 1 }), [w * 0.2, h * 0.72, 0.05], [1, 1, 0.1]));
  for (const s of [-1, 1]) g.add(k.box(0.16, h + 0.3, 0.2, r, [(w / 2 + 0.04) * s, h / 2, 0.1]));
  g.add(k.box(w + 0.35, 0.18, 0.2, r, [0, h + 0.04, 0.1]));
  if (o.brett !== false) g.add(k.box(w + 0.6, 0.16, 0.5, r, [0, -0.06, 0.2]));
  if (o.kreuz !== false) g.add(k.box(0.09, h, 0.1, r, [0, h / 2, 0.08]), k.box(w, 0.09, 0.1, r, [0, h * 0.55, 0.08]));
  if (o.vorhang) { const v = k.mat(o.vorhang), stange = k.mat('#a8744e'); g.add(k.box(w + 1.3, 0.1, 0.1, stange, [0, h + 0.42, 0.35])); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(k.sdf(S.limb([0, 0, 0], [s * (0.08 + i * 0.07), -h * 0.95, 0], 0.13, 0.17), v, [[-0.5, -h - 0.3, -0.25], [0.5, 0.25, 0.25]], 0.08, [s * (w / 2 - 0.12 + i * 0.24), h + 0.35, 0.36])); }
  return g;
}
export function tuer(k: Kit, x: number, o: { farbe?: string; rahmen?: string; w?: number; h?: number; glas?: string; z?: number; rund?: boolean } = {}) {
  const w = o.w ?? 1.9, h = o.h ?? 3.7, m = k.mat(o.farbe ?? '#7fa58c'), d = k.mat(o.rahmen ?? '#6d4a40'), g = k.group([x, 0, o.z ?? -3.95]), kn = k.mat('#ffcf5a', { weight: 1.6 });
  g.add(k.box(w + 0.5, h + 0.25, 0.14, d, [0, (h + 0.25) / 2, 0]), kasten(k, w, h, 0.16, m, [0, 0.02, 0.12], 0.05, 0.1));
  if (o.glas) g.add(k.box(w * 0.62, h * 0.34, 0.06, k.mat(o.glas, { ...platt, glow: 0.6 }), [0, h * 0.7, 0.22]), k.box(0.07, h * 0.34, 0.07, m, [0, h * 0.7, 0.24])); else g.add(k.box(w * 0.66, h * 0.36, 0.05, d, [0, h * 0.7, 0.2]), k.box(w * 0.58, h * 0.32, 0.07, m, [0, h * 0.7, 0.21]));
  g.add(k.box(w * 0.66, h * 0.32, 0.05, d, [0, h * 0.24, 0.2]), k.box(w * 0.58, h * 0.28, 0.07, m, [0, h * 0.24, 0.21]), k.ball(0.11, kn, [w * 0.38, h * 0.46, 0.3]));
  return g;
}
const BUNT = ['#c9626a', '#5f8fa8', '#d9a55a', '#7a9f6a', '#8a6fa8', '#d98a6a', '#e8d2a8', '#4f7f8a'];
export function buecher(k: Kit, x: number, y: number, z: number, w: number, seed = 1, h = 0.75) {
  const r = seeded(seed), g = k.group([x - w / 2, y, z]), m = BUNT.map((c) => k.mat(c)); let at = 0;
  while (at < w - 0.12) { const b = 0.12 + r() * 0.13, bh = h * (0.72 + r() * 0.28), lean = r() < 0.12 ? 0.18 : 0; const q = k.box(b - 0.015, bh, 0.42, m[floor(r() * m.length)], [at + b / 2 + lean * 0.3, bh / 2, 0]); q.rotation.z = -lean; g.add(q); at += b + lean * 0.7; if (r() < 0.06) at += 0.25; }
  return g;
}
export function regal(k: Kit, x: number, z: number, w: number, h: number, n: number, farbe = '#a8744e', fuell?: (g: THREE.Group, row: number, y: number) => void, d = 0.6) {
  const m = k.mat(farbe), g = k.group([x, 0, z]);
  const dunkel = k.mat('#4a3340', platt); g.add(k.box(w, h, 0.05, dunkel, [0, h / 2, -d / 2]));
  for (const s of [-1, 1]) g.add(k.box(0.14, h, d, m, [s * (w / 2), h / 2, 0]));
  for (let i = 0; i <= n; i++) { const y = 0.12 + (i * (h - 0.2)) / n; g.add(k.box(w, 0.12, d, m, [0, y, 0])); if (i < n) fuell?.(g, i, y + 0.06); }
  g.add(k.box(w + 0.3, 0.16, d + 0.15, m, [0, h, 0]));
  return g;
}
export function tisch(k: Kit, x: number, z: number, w: number, d: number, h: number, platte: P, bein: Mat, y = 0) {
  const g = k.group([x, y, z], kasten(k, w, 0.18, d, platte, [0, h - 0.18, 0], 0.06, 0.08));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(k.tube(0.07, 0.1, h - 0.15, bein, [a * (w / 2 - 0.2), 0, b * (d / 2 - 0.18)], 10));
  return g;
}
export function theke(k: Kit, x: number, z: number, w: number, h: number, d: number, holz: P, platte: P) { return k.group([x, 0, z], kasten(k, w, h - 0.15, d, holz, [0, 0, 0], 0.06, 0.1), kasten(k, w + 0.35, 0.2, d + 0.3, platte, [0, h - 0.17, 0], 0.08, 0.08)); }
export function haengelampe(k: Kit, x: number, y: number, z: number, farbe: string, r = 0.6) { return k.group([x, y, z], k.box(0.05, 6, 0.05, k.mat('#3b2d40', platt), [0, 3.3, 0]), k.lathe([[0.1, 0.5], [r * 0.45, 0.36], [r, -0.1], [r * 0.93, -0.13]], k.mat(farbe), [0, 0, 0], 32), k.ball(r * 0.34, k.mat('#fff0b8', { flat: true, glow: 1 }), [0, -0.12, 0])); }
export function bild(k: Kit, x: number, y: number, w: number, h: number, paint: (x: number, y: number) => Mat, rahmen = '#d9a55a', z = -3.92, kipp = 0) { const g = k.group([x, y, z], k.box(w + 0.24, h + 0.24, 0.1, k.mat(rahmen)), k.geo(new THREE.PlaneGeometry(w, h, Math.round(w * 28), Math.round(h * 28)), (a, b) => paint(a / w, b / h), [0, 0, 0.06])); g.rotation.z = kipp; return g; }
export function pflanze(k: Kit, x: number, y: number, z: number, o: { topf?: string; blatt?: string; n?: number; h?: number; bluete?: string } = {}) {
  const g = k.group([x, y, z]), h = o.h ?? 1, m = [k.mat(o.blatt ?? '#6fae62'), k.mat('#8cc774')], n = o.n ?? 8;
  g.add(k.lathe([[0.22, 0], [0.34, 0.46], [0.4, 0.48], [0.4, 0.58], [0, 0.55]], k.mat(o.topf ?? '#c9785a'), [0, 0, 0], 24));
  for (let i = 0; i < n; i++) { const a = i * 2.4, s = 0.5 + (i % 3) * 0.2; g.add(k.sdf(S.limb([0, 0, 0], [cos(a) * 0.5 * s, h * (0.6 + s * 0.5), sin(a) * 0.4 * s], 0.05, 0.13), m[i % 2], [[-0.8, -0.2, -0.7], [0.8, h * 1.6, 0.7]], 0.07, [0, 0.5, 0])); if (o.bluete && i % 2) g.add(k.ball(0.15, k.mat(o.bluete), [cos(a) * 0.55 * s, 0.55 + h * (0.65 + s * 0.5), sin(a) * 0.4 * s])); }
  return g;
}
/** Rug on the floor, round or with corners. Paint gets -1..1 in both directions. */
export const teppich = (k: Kit, x: number, z: number, rx: number, rz: number, paint: (r: number, a: number, x: number, z: number) => Mat, eckig = false) => { const m = k.geo(eckig ? new THREE.PlaneGeometry(2, 2, Math.round(rx * 50), Math.round(rz * 50)) : new THREE.RingGeometry(0, 1, 90, 40), (a, b) => paint(hypot(a, b), Math.atan2(b, a), a, b), [x, 0.02, z]); m.scale.set(rx, rz, 1); m.rotation.x = -PI / 2; return m; };
export const kiste = (k: Kit, x: number, y: number, z: number, w = 1.1, h = 0.8, d = 0.8, farbe = '#c49a66') => { const m = k.mat(farbe), g = k.group([x, y, z], k.box(w - 0.08, h - 0.08, d - 0.08, k.mat('#7a5540'), [0, h / 2, 0])); for (let i = 0; i < 3; i++) g.add(k.box(w, h / 3 - 0.05, d, m, [0, (i + 0.5) * (h / 3), 0])); for (const s of [-1, 1]) g.add(k.box(0.12, h, d + 0.05, m, [s * (w / 2 - 0.08), h / 2, 0])); return g; };
export const sack = (k: Kit, x: number, z: number, farbe = '#e0c49a', s = 1) => k.sdf(S.melt(0.12 * s, S.egg(0, 0.5 * s, 0, 0.55 * s, 0.55 * s, 0.45 * s), S.ball(0, 1.08 * s, 0, 0.17 * s), S.egg(0, 1.25 * s, 0, 0.27 * s, 0.1 * s, 0.2 * s)), k.mat(farbe), [[-0.7 * s, -0.05, -0.6 * s], [0.7 * s, 1.5 * s, 0.6 * s]], 0.08, [x, 0, z]);
export const stuhl = (k: Kit, x: number, z: number, m: Mat, kissen: Mat, ry = 0) => { const g = k.group([x, 0, z], kasten(k, 0.9, 0.14, 0.85, m, [0, 0.72, 0], 0.05, 0.08), kasten(k, 0.8, 0.14, 0.75, kissen, [0, 0.84, 0], 0.07, 0.07), k.box(0.9, 0.3, 0.1, m, [0, 1.75, -0.4])); for (const a of [-1, 1]) { g.add(k.tube(0.05, 0.06, 0.75, m, [a * 0.36, 0, 0.34], 8), k.tube(0.05, 0.05, 1.9, m, [a * 0.4, 0, -0.4], 8)); } g.rotation.y = ry; return g; };
export const blaetter = (k: Kit, g: THREE.Group, n: number, seed: number, farben: string[], x0: number, x1: number, z0: number, z1: number, y = 0.03) => { const r = seeded(seed), m = farben.map((c) => k.mat(c, { weight: 1.3 })); for (let i = 0; i < n; i++) g.add(dreh(k.ball(0.13, m[i % m.length], [x0 + r() * (x1 - x0), y, z0 + r() * (z1 - z0)], [1.3, 0.2, 0.8]), 0, r() * 3)); };
export const lichterkette = (k: Kit, g: THREE.Group, x0: number, y0: number, x1: number, y1: number, z: number, n: number, durch = 0.8, farben = ['#ffd66a', '#ff9a6a', '#8fd0e0', '#f58fb0']) => { const p = (t: number): V => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sin(t * PI) * durch, z]; g.add(seil(k, Array.from({ length: 13 }, (_, i) => p(i / 12)), 0.03, k.mat('#4a3548', platt), 60)); for (let i = 0; i < n; i++) { const [x, y] = p((i + 0.5) / n); g.add(k.ball(0.13, k.mat(farben[i % farben.length], { flat: true, glow: 0.9 }), [x, y - 0.13, z], [0.85, 1.2, 0.85])); } };
