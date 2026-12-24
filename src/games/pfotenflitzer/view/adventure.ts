import { mixHex, starOutline, type Clay, type V3 } from './clay';
import { CREAM, INK, faceOn, pick } from './face';
import type { Landmark, Prop } from './props';

/* What stands around on the three tracks of the dragon cup: playroom, reef and volcano. */
const { sin, cos, PI, floor } = Math;
const TOYS = ['#ff6f61', '#ffc23c', '#4fb8e0', '#7ccf6a', '#b48bf0', '#ff9fc0'] as const;
const CORAL = ['#ff7f8f', '#ff9f5e', '#ffd060', '#c98bf0', '#ff8fd0'] as const;

const teddy = (c: Clay, fur: string, light: string) => {
  c.ball([0.95, 1.05, 0.85], fur, [0, 1, 0]); c.ball([0.62, 0.7, 0.3], light, [0, 0.95, 0.62]); c.ball([0.85, 0.76, 0.78], fur, [0, 2.45, 0.05]); c.ball([0.4, 0.3, 0.25], light, [0, 2.25, 0.72]); c.ball([0.13, 0.09, 0.08], INK, [0, 2.38, 0.95]);
  c.both((s) => { c.ball(0.32, fur, [0.62 * s, 3.05, 0]); c.ball([0.18, 0.18, 0.1], light, [0.62 * s, 3.05, 0.26]); c.ball([0.1, 0.13, 0.06], INK, [0.32 * s, 2.62, 0.74]); c.ball([0.34, 0.3, 0.75], fur, [0.6 * s, 0.32, 0.8]); c.ball([0.24, 0.24, 0.08], light, [0.6 * s, 0.34, 1.5]); c.ball([0.28, 0.62, 0.3], fur, [0.98 * s, 1.35, 0.25], [-0.5, 0, 0.45 * s]); });
  c.both((s) => c.ball([0.3, 0.2, 0.13], '#ff6f61', [0.26 * s, 1.78, 0.68], [0, 0, 0.35 * s])); c.ball(0.12, '#ffc23c', [0, 1.78, 0.76]);
};
const brick = (c: Clay, w: number, col: string, at: V3, turn = 0) => c.at(at, () => { c.box(w, 0.9, 1.2, col, [0, 0.45, 0], undefined, 0.08); for (let i = 0; i < Math.round(w / 0.6); i++) for (const z of [-0.3, 0.3]) c.tube(0.19, 0.19, 0.2, col, [-w / 2 + 0.3 + i * 0.6, 0.88, z], undefined, 9); }, [0, turn, 0]);
const cube = (c: Clay, s: number, col: string, at: V3, turn: number, sign: number) => c.at(at, () => {
  c.box(s, s, s, '#f6dfb4', [0, s / 2, 0], undefined, s * 0.1);
  for (let k = 0; k < 4; k++) c.at([0, s / 2, 0], () => { const z = s / 2; c.box(s * 0.8, s * 0.8, 0.06, col, [0, 0, z], undefined, 0.02); if (sign === 0) c.cookie(starOutline(5, s * 0.32, s * 0.16), 0.08, CREAM, [0, 0, z + 0.03]); else if (sign === 1) c.ring(s * 0.2, s * 0.06, CREAM, [0, 0, z + 0.03], [PI / 2, 0, 0]); else c.both((q) => c.box(s * 0.13, s * 0.6, 0.1, CREAM, [0, 0, z + 0.03], [0, 0, (PI / 4) * q], 0.03)); }, [0, k * PI / 2, 0]);
}, [0, turn, 0]);
const egg = (c: Clay, s: number, col: string, spot: string, at: V3) => c.at(at, () => { c.ball([s * 0.78, s, s * 0.78], col, [0, s * 0.85, 0]); for (let i = 0; i < 5; i++) { const a = i * 2.4, y = -0.3 + i * 0.22, q = Math.sqrt(1 - y * y); c.ball([s * 0.16, s * 0.18, s * 0.16], spot, [cos(a) * q * s * 0.7, s * (0.85 + y * 0.92), sin(a) * q * s * 0.7], undefined, 0.6); } });
/** A sitting baby dragon, one metre and a half tall, looking along +z. */
export const babyDragon = (c: Clay, skin = '#7fd08a', belly = '#fff0b8') => {
  c.ball([0.55, 0.62, 0.58], skin, [0, 0.68, 0]); c.ball([0.38, 0.46, 0.2], belly, [0, 0.62, 0.42]); c.ball([0.56, 0.5, 0.52], skin, [0, 1.5, 0.12]); c.ball([0.34, 0.24, 0.26], skin, [0, 1.36, 0.55]);
  c.pipe([[0, 0.4, -0.4], [0.1, 0.25, -0.95], [0.25, 0.5, -1.35]], (t) => 0.26 * (1 - t * 0.75), skin, 7); for (let i = 0; i < 4; i++) c.lathe([[0.14, 0], [0, 0.3]], '#ff9f5e', [0, 1.95 - i * 0.36, -0.12 - i * 0.18 - (i === 3 ? 0.1 : 0)], [-0.6 - i * 0.2, 0, 0], 5);
  c.both((s) => { c.ball([0.1, 0.15, 0.06], INK, [0.27 * s, 1.62, 0.56]); c.ball([0.035, 0.05, 0.03], '#ffffff', [0.25 * s, 1.68, 0.615]); c.ball(0.035, INK, [0.1 * s, 1.44, 0.79]); c.ball([0.1, 0.06, 0.04], '#ff9aa2', [0.42 * s, 1.42, 0.5]); c.lathe([[0.1, 0], [0, 0.34]], belly, [0.28 * s, 1.88, 0], [-0.3, 0, -0.3 * s], 7); c.ball([0.2, 0.16, 0.3], skin, [0.32 * s, 0.14, 0.25]); c.sway = 0.25; c.cookie([[0, 0], [0.75, 0.55], [0.7, 0.1], [0.5, 0.12], [0.42, -0.14], [0.2, -0.05]].map(([x, y]) => [x * s, y] as [number, number]), 0.07, '#ffb35e', [0.4 * s, 0.95, -0.3]); c.sway = 0; });
};

export const MORE_PROPS = {
  /* playroom */
  bauklotz: (c, r) => { const s = 1.3 + r() * 0.5; cube(c, s, pick(r, TOYS), [0, 0, 0], r(), floor(r() * 3)); if (r() < 0.65) cube(c, s * 0.9, pick(r, TOYS), [s * 1.2, 0, 0.3], r() * 2, floor(r() * 3)); if (r() < 0.6) cube(c, s * 0.8, pick(r, TOYS), [s * 0.5, s, 0.1], r() * 3, floor(r() * 3)); },
  stecksteine: (c, r) => { const n = 2 + floor(r() * 3); for (let i = 0; i < n; i++) brick(c, i % 2 ? 1.8 : 2.4, pick(r, TOYS), [(r() - 0.5) * 0.6, i * 0.9, 0], floor(r() * 2) * 0.12); if (r() < 0.6) brick(c, 1.2, pick(r, TOYS), [2, 0, 0.8], r() * 3); },
  buntstift: (c, r) => { for (let i = 0; i < 2; i++) { const col = pick(r, TOYS), h = 3.4 + r() * 2.4; c.at([i * 0.95, 0, i * 0.3], () => { c.tube(0.36, 0.36, h, col, [0, 0, 0], undefined, 6); c.lathe([[0.36, 0], [0.13, 0.62]], '#f6dfb4', [0, h, 0], undefined, 6); c.lathe([[0.14, 0], [0, 0.26]], col, [0, h + 0.6, 0], undefined, 6); }, [(r() - 0.5) * 0.18, 0, (r() - 0.5) * 0.18]); } },
  teddy: (c, r) => { const p = pick(r, [['#c98f58', '#f3d9ae'], ['#f5a9c4', '#fff0f4'], ['#8fb8e8', '#eef6ff']] as const); teddy(c, p[0], p[1]); },
  ball: (c, r) => { const col = pick(r, TOYS), s = 0.9 + r() * 0.5; c.ball(s, (x, y, z) => (y > s * 0.8 || y < -s * 0.8 ? CREAM : floor((Math.atan2(x, z) / PI) * 3 + 6) % 2 ? col : CREAM), [0, s, 0], [0.4, r() * 6, 0.2], 1.6); },
  kreisel: (c, r) => { const col = pick(r, TOYS); c.at([0, 0, 0], () => { c.lathe([[0, 0], [0.12, 0.1], [1.1, 1.1], [1.15, 1.3], [0.9, 1.55], [0.2, 1.75], [0.12, 2.4], [0, 2.42]], (_x, y) => (y > 1.75 ? '#f6dfb4' : y > 1.4 ? CREAM : y > 0.75 ? col : '#ffc23c'), [0, 0, 0], undefined, 18); }, [0.14, 0, 0.1]); },
  ringe: (c) => { c.tube(1, 1, 0.25, '#f6dfb4', [0, 0, 0], undefined, 18); c.tube(0.16, 0.14, 2.6, '#f6dfb4', [0, 0.2, 0], undefined, 8); TOYS.slice(0, 5).forEach((col, i) => c.ring(0.72 - i * 0.1, 0.25, col, [0, 0.5 + i * 0.44, 0])); c.ball(0.26, '#ff6f61', [0, 2.8, 0]); },
  /* reef */
  astkoralle: (c, r) => { const col = pick(r, CORAL), tip = mixHex(col, '#ffffff', 0.45), n = 4; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + r(), h = 1.6 + r() * 1.6, q = 0.7 + r() * 0.5; const top: V3 = [cos(a) * q, h, sin(a) * q]; c.pipe([[0, -0.1, 0], [cos(a) * q * 0.35, h * 0.45, sin(a) * q * 0.35], top], (t) => 0.27 - t * 0.09, (_x, y) => mixHex(col, tip, Math.min(1, Math.max(0, y / h))), 5, false); c.ball(0.24, tip, top, undefined, 0.6); const b = a + 0.9, m: V3 = [cos(a) * q * 0.45, h * 0.55, sin(a) * q * 0.45], e: V3 = [m[0] + cos(b) * 0.7, h * 0.85, m[2] + sin(b) * 0.7]; c.pipe([m, e], 0.15, col, 5, false); c.ball(0.19, tip, e, undefined, 0.6); } },
  faecher: (c, r) => { const col = pick(r, ['#c98bf0', '#ff7fa8', '#ffb04a']); c.at([0, 0, 0], () => { c.tube(0.16, 0.12, 0.7, col, [0, -0.1, 0], undefined, 6); c.sway = 0.15; for (let i = -3; i <= 3; i++) { const a = i * 0.35, h = 2.7 - Math.abs(i) * 0.13; c.pipe([[0, 0.4, 0], [sin(a) * h * 0.55, 0.4 + cos(a) * h * 0.55, 0.06], [sin(a * 1.08) * h, 0.4 + cos(a * 1.08) * h, 0]], (t) => 0.15 - t * 0.05, col, 5, false); } for (const q of [1.1, 1.75, 2.35]) c.pipe(Array.from({ length: 5 }, (_, k) => { const a = (k - 2) * 0.52; return [sin(a) * q, 0.4 + cos(a) * q, 0] as V3; }), 0.08, mixHex(col, '#ffffff', 0.3), 5, false); c.sway = 0; }, [0, r() * 6, 0]); },
  seegras: (c, r) => { c.sway = 0.75; for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 1.7, z = (r() - 0.5) * 1.7, h = 1.8 + r() * 2.8, b = r() * 6; c.pipe([[x, -0.1, z], [x + sin(b) * 0.3, h * 0.35, z + cos(b) * 0.2], [x - sin(b) * 0.3, h * 0.7, z], [x + sin(b) * 0.25, h, z]], (t) => 0.17 * (1 - t * 0.85), (_x, y) => mixHex('#2f9a7a', '#b5ec7a', Math.min(1, Math.max(0, y / h))), 5); } c.sway = 0; },
  anemone: (c, r) => { const col = pick(r, ['#ff8fc0', '#b48bf0', '#ffb35e']); c.lathe([[0.95, 0], [0.75, 0.5], [0.95, 0.85], [0, 0.9]], mixHex(col, '#5a3a7a', 0.3), [0, 0, 0], undefined, 12); c.sway = 0.5; for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.17 + 0.2 * Math.sqrt(i), h = 0.8 + r() * 0.5, e: V3 = [cos(a) * q * 1.4, 0.8 + h, sin(a) * q * 1.4]; c.pipe([[cos(a) * q, 0.7, sin(a) * q], e], 0.12, col, 5, false); c.ball(0.17, CREAM, e, undefined, 0.5); } c.sway = 0; },
  schwamm: (c, r) => { const col = pick(r, ['#ffd060', '#ff9f8a', '#9fd8e8']); for (let i = 0; i < 4; i++) { const h = 0.9 + r() * 1.8, s = 0.36 + r() * 0.16, a = i * 1.7; c.lathe([[s * 0.8, 0], [s, h * 0.6], [s * 1.12, h], [s * 0.7, h + 0.04], [s * 0.55, h - 0.35], [0, h - 0.4]], (x, y, z) => (Math.hypot(x, z) < s * 0.72 && y > h * 0.5 ? mixHex(col, '#5a3a6a', 0.45) : col), [cos(a) * 0.62, -0.05, sin(a) * 0.62], undefined, 11); } },
  perlmuschel: (c, r) => c.at([0, 0.1, 0], () => { const col = pick(r, ['#ffb3c8', '#c9b3f0', '#a8dcf0']); for (let i = -3; i <= 3; i++) { c.ball([0.24, 0.16, 1.05 - Math.abs(i) * 0.1], i % 2 ? col : CREAM, [sin(i * 0.3) * 0.75, 0.15, 0.1 + cos(i * 0.3) * 0.4], [0, i * 0.3, 0], 0.7); c.ball([0.24, 1.05 - Math.abs(i) * 0.1, 0.16], i % 2 ? col : CREAM, [sin(i * 0.3) * 0.75, 0.55 + cos(i * 0.3) * 0.5, -0.5], [-0.35, 0, -i * 0.3], 0.7); } c.glow = 0.5; c.ball(0.36, '#fffaf4', [0, 0.52, 0.35]); c.glow = 0; }, [0, r() * 6, 0], 1.25),
  seeigel: (c, r) => { const col = pick(r, ['#5a4a9a', '#8a4a8a']); c.ball(0.5, col, [0, 0.4, 0]); for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 10, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)); c.pipe([[cos(a) * q * 0.4, 0.4 + y * 0.4, sin(a) * q * 0.4], [cos(a) * q * 0.95, 0.4 + y * 0.95, sin(a) * q * 0.95]], (t) => 0.08 * (1 - t * 0.9), mixHex(col, '#ffffff', 0.25), 5, false); } c.both((s) => { c.ball([0.13, 0.15, 0.06], CREAM, [0.17 * s, 0.5, 0.46]); c.ball([0.07, 0.09, 0.05], INK, [0.17 * s, 0.5, 0.51]); }); },
  /* volcano */
  basalt: (c, r) => { for (let i = 0; i < 7; i++) { const a = i * 1.05, q = i ? 0.95 : 0, h = 0.7 + r() * (i ? 2.2 : 3.6); c.tube(0.56, 0.54, h, (_x, y) => (y > h - 0.06 ? '#9a7f9c' : '#5f4a68'), [cos(a) * q, -0.1, sin(a) * q], undefined, 6); } },
  glutstein: (c, r) => { c.ball([1.2, 0.85, 1.05], '#54405c', [0, 0.35, 0], [0, r() * 6, 0], 0.7); c.ball([0.7, 0.6, 0.7], '#644c68', [1, 0.25, 0.3], undefined, 0.7); c.glow = 1; for (let i = 0; i < 3; i++) { const a = r() * 6; c.pipe([[cos(a) * 0.2, 1.17, sin(a) * 0.2], [cos(a) * 0.75, 0.98, sin(a) * 0.65], [cos(a + 0.4) * 1.12, 0.55, sin(a + 0.4) * 0.98]], (t) => 0.1 - t * 0.05, '#ffae42', 5); } c.glow = 0; },
  feuerblume: (c, r) => { for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 1.6, z = (r() - 0.5) * 1.6, h = 0.8 + r() * 0.9; c.sway = 0.35; c.tube(0.08, 0.06, h, '#4f8a6a', [x, 0, z], undefined, 5); c.glow = 0.55; for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; c.ball([0.14, 0.36, 0.1], k % 2 ? '#ff7a3c' : '#ffb340', [x + cos(a) * 0.23, h + 0.22, z + sin(a) * 0.23], [sin(a) * 0.6, 0, -cos(a) * 0.6], 0.6); } c.ball(0.16, '#fff0a0', [x, h + 0.2, z], undefined, 0.6); c.glow = 0; c.sway = 0; } },
  dornbaum: (c, r) => { const h = 2.6 + r(); c.pipe([[0, -0.1, 0], [0.25, h * 0.4, 0.1], [-0.15, h * 0.75, 0], [0.1, h, 0]], (t) => 0.38 - t * 0.2, '#4a3450', 8); for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), y = h * (0.55 + i * 0.13), e: V3 = [cos(a) * 1.25, y + 0.6, sin(a) * 1.25]; c.pipe([[0, y, 0], e], (t) => 0.17 - t * 0.08, '#4a3450', 6); c.sway = 0.3; c.ball([0.7, 0.5, 0.7], (_x, yy) => mixHex('#a8324a', '#ff9a50', Math.min(1, Math.max(0, yy + 0.6))), [e[0], e[1] + 0.2, e[2]], undefined, 0.8); c.sway = 0; } c.sway = 0.3; c.ball([0.95, 0.68, 0.95], (_x, y) => mixHex('#a8324a', '#ffb060', Math.min(1, Math.max(0, y + 0.55))), [0.1, h + 0.35, 0]); c.sway = 0; },
  dracheneier: (c, r) => { c.ring(1.05, 0.32, '#7a5a50', [0, 0.25, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; c.pipe([[cos(a) * 0.9, 0.3, sin(a) * 0.9], [cos(a + 0.6) * 1.35, 0.42 + r() * 0.3, sin(a + 0.6) * 1.35]], 0.08, '#a07a5e', 5, false); } [['#8fd8b0', '#4fa888'], ['#ffc46a', '#f08a4a'], ['#c9a8f5', '#8f6fd0']].forEach(([a, b], i) => egg(c, 0.62 + r() * 0.12, a, b, [cos(i * 2.1) * 0.48, 0.12, sin(i * 2.1) * 0.48])); },
  glutkristall: (c, r) => { c.glow = 0.5; for (let i = 0; i < 4; i++) { const h = 0.9 + r() * 1.7; c.lathe([[0.26, 0], [0.34, h * 0.7], [0, h]], i % 2 ? '#ff9a6a' : '#ff6fa0', [(r() - 0.5) * 1.2, -0.1, (r() - 0.5) * 1.2], [(r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8], 6); } c.glow = 0; },
} satisfies Record<string, Prop>;

const NONE = () => {};
export const MORE_MARKS = {
  /** A teddy as big as a house. */
  riesenteddy: { room: 9, still(c) { c.detail = 1; c.at([0, 0, 0], () => teddy(c, '#c98f58', '#f3d9ae'), [0, 0, 0], 4.6); } },
  klotzburg: {
    room: 11,
    still(c) {
      const tower = (x: number, z: number, h: number, col: string) => { for (let i = 0; i < h; i++) cube(c, 3, TOYS[(i + floor(x + 20)) % 6], [x, i * 3, z], (i % 2) * 0.09, i % 3); c.lathe([[2.3, 0], [0, 3.4]], col, [x, h * 3, z], undefined, 4); };
      tower(-6, 0, 3, '#ff6f61'); tower(6, 0, 3, '#4fb8e0'); tower(0, -4, 4, '#ffc23c');
      c.box(9, 2.2, 2.2, '#7ccf6a', [0, 7.4, 0], undefined, 0.2); c.lathe([[1.6, 0], [1.5, 1.8], [0, 2.6]], '#ff9fc0', [0, 8.4, 0], undefined, 16);
      c.tube(0.09, 0.09, 3, CREAM, [0, 14.6, -4], undefined, 6); c.sway = 0.4; c.cookie([[0, 0], [2.2, 0.7], [0, 1.4]], 0.12, '#ff6f61', [0, 16, -4]); c.sway = 0;
    },
  },
  rakete: { room: 5, still(c) { c.lathe([[1.5, 1.6], [2.4, 4], [2.5, 7], [1.7, 10.4], [0, 13]], (_x, y) => (y > 9.6 ? '#ff6f61' : CREAM), [0, 0, 0], undefined, 20); c.tube(1.1, 1.4, 1, '#8f86b8', [0, 0.8, 0], undefined, 14); for (let i = 0; i < 3; i++) c.at([0, 0, 0], () => c.cookie([[1.8, 5], [4, 1.6], [4, 0], [1.5, 2.2]], 0.4, '#ff6f61'), [0, (i * PI * 2) / 3 + 0.5, 0]); c.glow = 0.4; c.ball([1, 1, 0.4], '#8fd8f5', [0, 7, 2.35]); c.glow = 0; c.ring(1, 0.2, '#ffc23c', [0, 7, 2.4], [PI / 2, 0, 0]); } },
  buecher: { room: 7, still(c) { let y = 0; TOYS.forEach((col, i) => { const w = 9 - (i % 3) * 0.7, d = 6.6 - (i % 2) * 0.6, h = 1.2 + (i % 3) * 0.35; c.at([sin(i * 2) * 0.5, y, 0], () => { c.box(w, h, d, col, [0, h / 2, 0], undefined, 0.12); c.box(w - 0.3, h * 0.66, d, '#fff6e0', [0.3, h / 2, 0.12], undefined, 0.05); c.box(0.1, h * 0.7, d * 0.4, CREAM, [-w / 2 - 0.01, h / 2, 0], undefined, 0.02); }, [0, sin(i * 5) * 0.16, 0]); y += h; }); c.at([0, y, 0], () => { c.tube(1.5, 1.7, 2.6, '#fffaf0', [0, 0, 0], undefined, 18); c.ring(0.8, 0.22, '#fffaf0', [1.9, 1.4, 0], [PI / 2, 0, 0]); c.tube(1.4, 1.4, 0.1, '#8d583b', [0, 2.42, 0], undefined, 18); faceOn(c, 1.4, 1.62, 1.7); }); } },
  wrack: {
    room: 10,
    still(c) {
      c.at([0, 1.6, 0], () => { c.ball([3.4, 2.9, 8.5], (_x, y) => (floor(y * 1.6 + 20) % 2 ? '#a8744f' : '#8f5f45'), [0, 1, 0]); c.box(5.6, 0.6, 12, '#c99a68', [0, 2.4, 0]); c.box(4.8, 3, 3.6, '#a8744f', [0, 4, -4.6]); c.box(5.2, 0.4, 4, '#c99a68', [0, 5.6, -4.6]); c.glow = 0.7; for (const x of [-1.3, 0, 1.3]) c.ball([0.45, 0.55, 0.2], '#ffe08a', [x, 4, -2.75]); c.glow = 0; c.tube(0.32, 0.24, 9, '#8f5f45', [0, 2, 1], [0.12, 0, 0.1], 8); c.tube(0.14, 0.14, 5, '#8f5f45', [-2.6, 8.4, 2], [0, 0, -PI / 2 + 0.1], 7); c.sway = 0.4; c.cookie([[-2.2, 0], [2.2, 0.2], [1.8, -3.4], [0.6, -2.7], [-0.6, -3.8], [-1.9, -2.8]], 0.12, '#f3e4c8', [-0.3, 8.3, 2.2]); c.sway = 0; for (const [x, z] of [[2.9, 3], [-2.9, 1], [3.1, -1.5]]) c.ball([0.3, 0.8, 0.8], '#4a3450', [x, 1.4, z]); }, [0.06, 0, 0.2]);
      for (let i = 0; i < 3; i++) c.at([cos(i * 2.2) * 6.5, 0, sin(i * 2.2) * 8], () => MORE_PROPS.astkoralle(c, () => 0.3 + i * 0.25));
      c.at([5.4, 0, 4.5], () => { c.box(2.2, 1.2, 1.5, '#a8703f', [0, 0.6, 0]); c.at([0, 1.2, -0.7], () => c.box(2.2, 0.5, 1.5, '#c98f58', [0, 0.1, 0.7]), [-0.7, 0, 0]); c.glow = 0.5; for (let i = 0; i < 9; i++) c.ball(0.26, '#ffd24a', [-0.8 + (i % 5) * 0.4, 1.25, -0.2 + floor(i / 5) * 0.4], undefined, 0.6); c.glow = 0; }, [0, 0.6, 0]);
    },
    lamps: [[[0, 5.6, -2.4], '#ffd070', 4]],
  },
  qualle: { room: 0, float: 15, still: NONE, move: { at: [0, 0, 0], kind: 'bob', speed: 0.9, build(c) { c.glow = 0.35; c.lathe([[0, 3.2], [1.6, 2.9], [2.9, 1.6], [3.2, 0.2], [2.9, -0.2], [0, 0.3]], (_x, y) => mixHex('#ff9fd8', '#d9c3ff', Math.min(1, Math.max(0, y / 3))), [0, 0, 0], undefined, 22); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; c.ball(0.5, '#ffb8e4', [cos(a) * 2.9, 0, sin(a) * 2.9], undefined, 0.7); c.sway = 0.9; c.pipe([[cos(a) * 2, 0, sin(a) * 2], [cos(a) * 2.4, -2, sin(a) * 2], [cos(a) * 1.7, -4, sin(a) * 2.3], [cos(a) * 2.2, -6 - (i % 3), sin(a) * 1.8]], (t) => 0.24 * (1 - t * 0.7), i % 2 ? '#ffc3ec' : '#cdb3ff', 6); c.sway = 0; } c.glow = 0.1; faceOn(c, 1.3, 2.95, 3); c.glow = 0; } } },
  schildkroete: { room: 0, float: 10, still: NONE, move: { at: [0, 0, 0], kind: 'bob', speed: 0.6, build(c) { c.ball([3, 1.7, 3.6], (x, y, z) => (y < -0.1 ? '#f6e6b0' : (floor(x * 0.75 + 20) + floor(z * 0.62 + 20)) % 2 ? '#4f9a7a' : '#6fbf8a'), [0, 0, 0], undefined, 1.5); c.ring(2.9, 0.34, '#e6c98a', [0, -0.15, 0], undefined, 1); c.ball([1.15, 1.05, 1.3], '#a8dc8a', [0, 0.4, 4.3]); c.both((s) => { c.ball([0.17, 0.24, 0.12], INK, [0.6 * s, 0.7, 5.35]); c.ball([0.2, 0.12, 0.08], '#ff9aa2', [0.85 * s, 0.35, 5.1]); c.sway = 0.3; c.ball([2.2, 0.26, 0.85], '#a8dc8a', [3.6 * s, -0.3, 1.7], [0, 0.5 * s, -0.25 * s]); c.ball([1.1, 0.22, 0.6], '#a8dc8a', [2.2 * s, -0.3, -3.1], [0, -0.7 * s, -0.2 * s]); c.sway = 0; }); c.ring(0.25, 0.06, INK, [0, 0.25, 5.5], [PI / 2, 0, 0], 0.5, 8); } } },
  riffbogen: { room: 9, still(c) { c.pipe([[-7, -1, 0], [-6, 6, 0.6], [0, 9.6, 0], [6, 6.4, -0.6], [7.4, -1, 0]], (t) => 2.5 - sin(t * PI) * 0.9, (_x, y) => mixHex('#7f6fb8', '#d99ad0', Math.min(1, Math.max(0, y / 9))), 12); for (let i = 0; i < 7; i++) { const a = (i / 6) * PI; c.at([-cos(a) * 6.4, sin(a) * 9.2 + 0.6, 0.8], () => (i % 2 ? MORE_PROPS.schwamm : MORE_PROPS.astkoralle)(c, () => ((i * 0.37) % 1)), [0, i, cos(a) * 0.9], 0.8); } } },
  vulkan: {
    room: 26,
    still(c) {
      c.detail = 1; c.lathe([[27, -4], [20, 5], [13, 15], [8, 25], [6.6, 29], [5.2, 28.6], [4.6, 26], [0, 26]], (x, y, z) => mixHex(mixHex('#54405c', '#8a6078', Math.min(1, Math.max(0, y / 28))), '#443048', 0.35 + 0.35 * sin(Math.atan2(x, z) * 9 + y * 0.3)), [0, 0, 0], undefined, 34);
      c.glow = 1; c.tube(4.9, 4.9, 0.4, '#ffb340', [0, 27, 0], undefined, 20);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, l = 0.45 + ((i * 37) % 5) * 0.11, pts: V3[] = []; for (let k = 0; k <= 7; k++) { const t = (k / 7) * l, y = 29.2 - t * 29, rad = y > 25 ? 6.6 + (29.2 - y) * 0.36 : y > 15 ? 8 + (25 - y) * 0.5 : y > 5 ? 13 + (15 - y) * 0.7 : 20 + (5 - y) * 0.78, q = a + sin(k * 1.3 + i) * 0.07; pts.push([cos(q) * rad, y, sin(q) * rad]); } c.pipe(pts, (t) => 1.15 - t * 0.55, (_x, y) => mixHex('#ff6a2a', '#ffd050', Math.min(1, Math.max(0, y / 28))), 7); }
      c.glow = 0;
    },
    move: { at: [0, 34, 0], kind: 'bob', speed: 0.8, build(c) { for (let i = 0; i < 9; i++) c.ball(2.4 + (i % 3) * 0.9 + i * 0.35, (_x, y) => mixHex('#8a5a78', '#e8b0a8', Math.min(1, Math.max(0, y * 0.2 + 0.4))), [sin(i * 2.2) * (1.2 + i * 0.3), i * 2.6, cos(i * 2.6) * (1 + i * 0.25)], undefined, 0.8); } },
    lamps: [[[0, 28, 0], '#ff9040', 16]],
  },
  /** Fast asleep, and it had better stay that way. */
  drache: {
    room: 13,
    still(c) {
      const skin = '#4fae98', belly = '#ffe6a0'; c.detail = 1;
      c.pipe([[-3, 2, -2], [-9, 1.8, -1], [-10.5, 1.4, 5], [-5, 1, 9.5], [0.5, 0.7, 9.8]], (t) => 2.5 * (1 - t * 0.86), skin, 12); c.ball([6.2, 4.4, 5], skin, [0, 2.6, -1]); c.ball([4.6, 2.8, 2], belly, [0, 1.6, 2.6]);
      c.pipe([[4, 3.4, -1], [8.4, 3.6, 0], [9.4, 2.4, 4], [7, 1.8, 7]], (t) => 2.4 - t * 0.7, skin, 12); c.ball([2.7, 2, 2.9], skin, [5, 2, 8.2], [0, -0.5, 0]); c.ball([1.8, 1.15, 1.7], skin, [3.9, 1.5, 10.2], [0, -0.5, 0]);
      c.at([5, 2, 8.2], () => c.both((s) => { c.ring(0.52, 0.11, INK, [1.3 * s, 0.75, 2.35], [PI / 2 - 0.3, 0, PI], 0.5, 10); c.ball([0.2, 0.15, 0.12], INK, [0.55 * s, 0.1, 3.85]); c.ball([0.5, 0.28, 0.2], '#ff9aa2', [1.75 * s, -0.1, 2.1]); c.lathe([[0.5, 0], [0.3, 1.2], [0, 2.4]], belly, [1.3 * s, 1.4, -0.4], [-0.8, 0, -0.3 * s], 9); c.ball([0.4, 1.1, 0.8], skin, [2.5 * s, 0.9, -0.4], [0, 0, -0.9 * s]); }), [0, -0.5, 0]);
      for (let i = 0; i < 8; i++) { const a = -1.5 + i * 0.42; c.lathe([[0.75, 0], [0, 1.6]], '#ff9f5e', [sin(a) * 6 + 0.2, 2.5 + cos(a) * 4.3, -1.6], [0, 0, -a], 6); }
      c.both((s) => { c.ball([1.6, 1, 2.2], skin, [3.4 * s - 0.5, 0.8, 3.4]); for (let k = -1; k <= 1; k++) c.lathe([[0.3, 0], [0, 0.8]], belly, [3.4 * s - 0.5 + k * 0.8, 0.6, 5.2], [PI / 2, 0, 0], 6); });
      c.sway = 0.12; c.at([-1, 5.4, -3], () => c.cookie([[0, 0], [-3, 6], [-6.2, 4.6], [-9.4, 5], [-8, 1.8], [-5.6, 1.6], [-4.2, -0.6]], 0.5, '#ff9f5e'), [-0.55, 0, 0]); c.sway = 0;
      c.at([-3, 0, 12.5], () => babyDragon(c, '#8fdc9a'), [0, 0.5, 0], 1.5);
    },
    lamps: [[[3.6, 2, 13], '#ff9040', 3]],
  },
} satisfies Record<string, Landmark>;

export type MoreMark = keyof typeof MORE_MARKS;
