import { S, THREE, sheet, star, type Kit, type SheetDef } from '@sprites';
import type { FloorId, WallId } from '../sim/data';
import { pixels, type V3 } from './parts';

const { sin, cos, PI, abs, floor, hypot } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const noise = (x: number, y: number) => mod(Math.imul(x * 374761 + y * 668265 + 91, 1274126177) >>> 16, 97) / 97;

/* ------------------------------------------------ tiles: patterns repeat after two floor tiles, 48 px */
type P = (x: number, y: number) => string;
/** Every wall ends in a panel, a skirting board and a soft shadow. */
const panel = (body: P, wood: [string, string, string], from = 30): P => (x, y) => (y === from ? wood[2] : y > 42 ? wood[0] : y > from ? (x % 12 === 0 ? wood[0] : x % 12 === 1 ? wood[2] : wood[1]) : y < 2 ? wood[0] : body(x, y));
const WALL: Record<WallId, P> = {
  creme: panel((x) => (x % 12 < 6 ? '#fbe9c8' : '#f6dfb8'), ['#a86a46', '#cf9563', '#e6b581']),
  blumen: panel((x, y) => { const u = mod(x + (floor(y / 10) % 2) * 8, 16), v = y % 10, d = hypot(u - 5, v - 4.5); return d < 1 ? '#ffe08a' : d < 2.3 ? '#f08aa0' : abs(u - 9) < 1 && v === 6 ? '#8fc08a' : '#fde8ea'; }, ['#a5607a', '#e9a9b4', '#f8cdd2']),
  welle: panel((x, y) => { const w = floor(sin((x / 24) * PI * 2) * 2.2 + 0.5), v = mod(y + w, 9); return v < 2 ? '#8fd3dc' : v === 2 ? '#c6ecec' : '#e2f6f3'; }, ['#4f8fa0', '#eef4ec', '#ffffff']),
  lack: panel((x, y) => { const u = mod(x, 24) - 12, v = mod(y, 16) - 14, a = hypot(u, v), b = hypot(mod(x + 12, 24) - 12, mod(y + 8, 16) - 14), c = b < 10 && mod(y + 8, 16) < 14 ? b : a; return floor(c) % 4 === 0 ? '#e8a04c' : '#b8434a'; }, ['#4a2233', '#7d2f3f', '#a8464f']),
  holz: (x, y) => (y > 42 ? '#5b3a30' : y < 2 ? '#5b3a30' : y % 8 === 0 ? '#7a4d38' : y % 8 === 1 ? '#c98f63' : noise(floor(x / 5), floor(y / 8) * 3 + (y % 8 > 4 ? 1 : 0)) > 0.82 && y % 8 > 2 ? '#a06a48' : '#b57b53'),
  nacht: panel((x, y) => { const n = noise(floor(x / 3), floor(y / 3)); return n > 0.965 && x % 3 === 1 && y % 3 === 1 ? '#ffe9a0' : n > 0.92 && x % 3 === 1 && y % 3 === 1 ? '#a9a6ee' : y > 20 + sin((x / 48) * PI * 2) * 3 ? '#4a4596' : '#37347a'; }, ['#2a2560', '#6a62c9', '#938bea']),
  ranken: panel((x, y) => { const v = 24 + sin((y / 30) * PI * 2) * 5, d = abs(mod(x, 48) - v), u = mod(x + floor(y / 10) * 17, 24) - 12, w = mod(y, 10) - 5, r = hypot(u, w); return r < 1.1 ? '#ffe08a' : r < 2.9 ? (floor(y / 10) % 2 ? '#ff9dbd' : '#fff0f4') : r < 4.2 && u > 0 && w > 0 ? '#7cb86a' : d < 0.8 ? '#8fc47a' : '#e6f4dc'; }, ['#6f9a62', '#f4f7ea', '#ffffff']),
};
const FLOOR: Record<FloorId, P> = {
  dielen: (x, y) => { const r = floor(y / 6), s = mod(x + r * 17, 48); return y % 6 === 5 ? '#b0764a' : s === 0 ? '#b0764a' : noise(floor(s / 7), r * 7 + (y % 3)) > 0.86 ? '#cf9560' : r % 2 ? '#dda56e' : '#e3ae78'; },
  kachel: (x, y) => { const a = floor(x / 12) + floor(y / 9), e = x % 12 === 0 || y % 9 === 0; return a % 2 ? (e ? '#f3c4b6' : '#f7d2c4') : e ? '#fbeedd' : '#fff7ea'; },
  sand: (x, y) => { const r = floor(y / 9), s = mod(x + r * 21, 48); return y % 9 === 8 || s === 0 ? '#b7a98e' : noise(floor(s / 5), y) > 0.88 ? '#d6cab0' : r % 2 ? '#e6dcc4' : '#ede4cf'; },
  matte: (x, y) => { const mx = x % 24, b = floor(x / 24) % 2; return mx < 1 || mx > 22 ? '#5f7a4a' : y % 18 === 0 && b ? '#a9a566' : (x + y * (b ? 1 : 0)) % 2 ? '#d6cf8c' : '#cbc47e'; },
  stein: (x, y) => { const r = floor(y / 9), s = mod(x + (r % 2) * 9, 16), id = noise(floor((x + (r % 2) * 9) / 16) % 3, r % 4); return y % 9 === 0 || s === 0 ? '#7a7488' : y % 9 === 1 || s === 1 ? '#bdb7c6' : id > 0.6 ? '#a49eb0' : id > 0.3 ? '#aca6b8' : '#9a94a8'; },
  mond: (x, y) => { const a = floor(x / 24) + floor(y / 18), u = mod(x, 24) - 12, v = (mod(y, 18) - 9) * 1.3; return x % 24 === 0 || y % 18 === 0 ? '#8d88cc' : abs(u) + abs(v) < 2.2 ? '#ffe9a0' : a % 2 ? '#c9c4f2' : '#d8d4fa'; },
  wiese: (x, y) => { const n = noise(floor(x / 2), floor(y / 2)), a = mod(x + floor(y / 12) * 19, 24), b = mod(y, 12), d = abs(a - 9) + abs(b - 6); return d === 0 ? '#ffe08a' : d === 1 ? (floor((x + floor(y / 12) * 19) / 24) % 2 ? '#ffffff' : '#ffb3cb') : n > 0.86 ? '#a5d98a' : n < 0.12 ? '#7cc070' : '#8fce7c'; },
};
const tiles = [
  ...[0, 1].flatMap((n) => [
    ...(Object.keys(WALL) as WallId[]).map((id) => pixels(`w-${id}-${n}`, 24, 46, (x, y) => WALL[id](x + n * 24, y))),
    ...(Object.keys(FLOOR) as FloorId[]).map((id) => pixels(`b-${id}-${n}`, 24, 36, (x, y) => FLOOR[id](x + n * 24, y))),
  ]),
];
const AWN: [string, string, string, string][] = [['#d9573f', '#b8432f', '#fff3df', '#e2cdb4'], ['#3f9fb4', '#2f7f94', '#fffaf0', '#d5e2dc'], ['#8a3f8f', '#6b2f78', '#ffd58a', '#e0ad62'], ['#4f7fc4', '#3a62a0', '#ffffff', '#cddcf0'], ['#5a52b8', '#443d96', '#ffe9b0', '#d9bd86'], ['#f28bb0', '#d06a92', '#f4fbe8', '#cfe3bd']];
const awnings = AWN.flatMap(([a, a2, b, b2], i) => [true, false].map((l) => pixels(`awn-${i}-${l ? 0 : 1}`, 8, 13, (u, y) => { return y > 10 && (u === 0 || u === 7) ? null : y > 11 && (u < 2 || u > 5) ? null : y < 2 ? '#7a4a38' : y > 8 ? (l ? a2 : b2) : l ? a : b; })));

/* ------------------------------------------------ door */
const door = (open: boolean) => sheet({ name: open ? 'door-open' : 'door', scale: 24, canvas: [40, 56], pitch: 0, centerY: 0.9, build(k) {
  const w = k.mat('#8a4b35'), d = k.mat('#5fa394'), g = k.mat('#ffe9b8', { flat: true, glow: 0.6 }), n = k.mat('#ffc83d', { weight: 2 }), dark = k.mat(open ? '#ffe2a8' : '#5b3a3f', { flat: true, glow: open ? 0.5 : 0 });
  const kids = [k.box(1.02, 1.78, 0.04, dark, [0, 0.89, -0.1]), k.box(0.12, 1.8, 0.2, w, [-0.5, 0.9, 0]), k.box(0.12, 1.8, 0.2, w, [0.5, 0.9, 0]), k.sdf((x, y, z) => Math.max(abs(hypot(x, y * 1.2) - 0.52) - 0.07, -y, abs(z) - 0.1), w, [[-0.7, -0.1, -0.2], [0.7, 0.6, 0.2]], 0.03, [0, 1.72, 0]), k.geo(new THREE.CircleGeometry(0.5, 30, 0, PI), g, [0, 1.7, -0.05])];
  if (open) kids.push(k.box(0.14, 1.6, 0.06, d, [-0.4, 0.8, 0.05]));
  else kids.push(k.box(0.86, 1.66, 0.08, d, [0, 0.83, 0]), k.box(0.56, 0.62, 0.04, g, [0, 1.12, 0.05]), k.box(0.05, 0.62, 0.05, d, [0, 1.12, 0.07]), k.box(0.56, 0.4, 0.03, k.mat('#4b8a7d'), [0, 0.38, 0.05]), k.ball(0.06, n, [0.32, 0.7, 0.1]));
  return { root: k.group([0, 0, 0], ...kids) };
} });

/* ------------------------------------------------ kitchen */
/** Machines come in two sizes, for tall phones and for short ones. */
const big = (name: string, canvas: [number, number], build: SheetDef['build'], o: Partial<SheetDef> = {}): SheetDef[] => [24, 17].map((scale) => sheet({ name: scale === 24 ? name : `${name}-k`, scale, canvas, pitch: 24, centerY: 0.7, build, ...o }));
const round = (k: Kit, w: number, h: number, d: number, m: ReturnType<Kit['mat']>, at: V3, r = 0.14) => k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, r), m, [[-w / 2 - 0.1, -h / 2 - 0.1, -d / 2 - 0.1], [w / 2 + 0.1, h / 2 + 0.1, d / 2 + 0.1]], 0.05, at);
const kitchen = [
  ...big('st-tasse', [76, 70], (k) => {
    const cu = k.mat(['#7a3a2c', '#a8543a', '#d47a4e', '#f0a273', '#ffd9b0']), dark = k.mat('#4a3245'), br = k.mat('#f0bd4f'), cream = k.mat('#fff0d8');
    return { root: k.group([0, 0, 0], round(k, 2.5, 0.22, 1, dark, [0, 0.1, 0.1]), round(k, 2.3, 0.62, 0.8, cu, [0, 1.62, -0.05], 0.2), round(k, 0.62, 1.5, 0.7, cu, [-0.86, 0.9, -0.1], 0.18), round(k, 0.3, 1.5, 0.6, cu, [1.0, 0.9, -0.1], 0.12), k.ball(0.42, cu, [0.02, 1.98, -0.05], [1.2, 0.7, 0.9]), k.ball(0.1, br, [0.02, 2.32, -0.05]), k.tube(0.17, 0.17, 0.05, cream, [-0.86, 1.6, 0.36], 20).rotateX(PI / 2), k.box(0.03, 0.12, 0.03, k.mat('#e2454f', { weight: 3 }), [-0.84, 1.62, 0.44]), k.tube(0.09, 0.13, 0.24, br, [0.12, 1.14, 0.16], 14), k.ball(0.09, k.mat('#e2454f'), [-0.98, 0.9, 0.3]), k.ball(0.09, k.mat('#7fd08a'), [-0.72, 0.9, 0.3]), k.box(0.9, 0.05, 0.5, k.mat('#8a7a90'), [0.12, 0.23, 0.25])) };
  }),
  ...big('st-ofen', [84, 70], (k) => {
    const b = k.mat('#c96f56'), b2 = k.mat('#a5523f'), s = k.mat('#f0dcc2'), d = k.mat('#3a2030', { flat: true });
    const brick = (x: number, y: number) => (abs(mod(y * 3.6, 1) - 0.5) > 0.42 || abs(mod(x * 1.8 + (floor(y * 3.6) % 2) * 0.5, 1) - 0.5) > 0.45 ? b2 : b);
    return { root: k.group([0, 0, 0], k.sdf(S.cut(S.melt(0.2, S.box(0, 0.85, 0, 1.52, 0.88, 0.5, 0.16), S.egg(0, 1.5, 0, 1.36, 0.55, 0.5)), S.box(0, 0.86, 0.5, 1.26, 0.56, 0.5, 0.14)), brick, [[-1.8, -0.2, -0.7], [1.8, 2.3, 0.8]], 0.05), k.box(2.6, 1.2, 0.05, d, [0, 0.86, 0.02]), round(k, 3.1, 0.16, 1.1, s, [0, 0.06, 0.1]), k.tube(0.26, 0.22, 0.5, b2, [0.95, 1.85, -0.1], 14), k.tube(0.32, 0.32, 0.1, s, [0.95, 2.3, -0.1], 14)) };
  }, { centerY: 1.05 }),
  ...big('st-platte', [46, 40], (k) => {
    const i = k.mat('#4a4560'), l = k.mat('#6d6788'), h = k.mat('#c98a52');
    return { root: k.group([0, 0, 0], k.lathe([[0, 0], [0.66, 0], [0.76, 0.12], [0.74, 0.22], [0.62, 0.16], [0, 0.16]], (x, y, z) => (y < 0.18 && hypot(x, z) < 0.6 && (abs(mod(x * 4, 1) - 0.5) < 0.14 || abs(mod(z * 4, 1) - 0.5) < 0.14) ? l : i), [0, 0, 0], 40), k.tube(0.08, 0.1, 0.36, h, [0, 0.08, 0.72], 10).rotateX(PI / 2)) };
  }, { pitch: 48, centerY: 0.1 }),
  ...big('st-schuessel', [60, 48], (k) => {
    const b = k.mat('#8fc7d8'), w = k.mat('#fffaf0');
    return { root: k.group([0, 0, 0], k.lathe([[0, 0], [0.42, 0], [0.5, 0.06], [0.96, 0.62], [1.0, 0.76], [0.9, 0.76], [0.84, 0.62], [0, 0.5]], (_x, y) => (y > 0.66 || (y > 0.36 && y < 0.44) ? w : b), [0, 0, 0], 44)) };
  }, { pitch: 30, centerY: 0.35 }),
  ...big('besen', [30, 44], (k) => { const m = k.mat('#e4e8f2'), h = k.mat('#e5735f'); const g = k.group([0, 0, 0], k.tube(0.085, 0.07, 0.7, h, [0, 0.62, 0], 10), k.sdf((x, y, z) => { const r = hypot(x, z), rad = 0.24 * Math.sqrt(Math.max(0, 1 - ((y - 0.32) / 0.36) ** 2)); return Math.max(abs(r - rad) - 0.03, abs(sin(Math.atan2(z, x) * 2.5)) * r - 0.05, abs(y - 0.32) - 0.36); }, m, [[-0.4, -0.1, -0.4], [0.4, 0.8, 0.4]], 0.03)); g.rotation.z = -0.35; return { root: g }; }, { pitch: 20, centerY: 0.6 }),
  // An empty glass; the drink is drawn into it live.
  pixels('glas', 22, 26, (x, y) => { const l = floor(y * 0.12), r = 21 - l; if (y > 24) return x > 3 && x < 18 ? '#b9d8e2' : null; if (x < l || x > r) return null; return x === l || x === r ? '#d8f0f6' : y === 0 ? '#ffffff' : y === 24 ? '#d8f0f6' : null; }),
];

/* ------------------------------------------------ little things */
const tiny = (name: string, build: (k: Kit) => THREE.Object3D[], o: Partial<SheetDef> = {}) => sheet({ name, scale: 16, canvas: 32, pitch: 15, centerY: 0, ...o, build: (k) => ({ root: k.group([0, 0, 0], ...build(k)) }) });
const heartPts = (s: number): [number, number][] => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * PI * 2; return [sin(t) ** 3 * s, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * (s / 16)]; });
const coin = (k: Kit) => k.geo(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 28).rotateX(PI / 2), (x, y) => (hypot(x, y) > 0.27 ? a(k) : b(k)));
const memo = new WeakMap<Kit, ReturnType<Kit['mat']>[]>();
const gold = (k: Kit) => { if (!memo.has(k)) memo.set(k, [k.mat('#f7b52c'), k.mat('#ffd84f')]); return memo.get(k)!; };
const a = (k: Kit) => gold(k)[0], b = (k: Kit) => gold(k)[1];
const things = [
  sheet({ name: 'taler', scale: 15, canvas: 20, pitch: 0, centerY: 0, clips: { idle: { frames: 6, fps: 10 } }, build: (k) => { const c = coin(k); return { root: k.group([0, 0, 0], c), pose: (p) => { c.rotation.y = p.a / 2; } }; } }),
  tiny('talerberg', (k) => [[-0.34, 0, 0.1], [0.32, 0, 0.12], [0, 0, 0.3], [-0.05, 0.12, 0.1], [0.12, 0.24, 0.12]].map(([x, y, z]) => k.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 24), (px, _y, pz) => (hypot(px, pz) > 0.2 ? a(k) : b(k)), [x, y, z])), { pitch: 38 }),
  tiny('herz', (k) => [k.cookie(heartPts(0.38), 0.16, k.mat('#ff6f86'), [0, 0, 0], 0.06), k.ball(0.07, k.mat('#ffffff', { flat: true, weight: 4 }), [-0.17, 0.12, 0.17])]),
  tiny('herzleer', (k) => [k.cookie(heartPts(0.38), 0.16, k.mat('#6a5a80'), [0, 0, 0], 0.06)]),
  tiny('herzbruch', (k) => [-1, 1].map((s) => { const m = k.cookie(heartPts(0.36).map(([x, y]) => [s * Math.max(s * x, 0.05 + sin(y * 24) * 0.04), y]), 0.12, k.mat('#8a7a9e'), [0.06 * s, 0, 0], 0.03); m.rotation.z = -s * 0.2; return m; })),
  tiny('stern', (k) => [k.cookie(star(5, 0.42, 0.2), 0.14, k.mat('#ffc93d'), [0, 0, 0], 0.05)]),
  tiny('sternleer', (k) => [k.cookie(star(5, 0.42, 0.2), 0.14, k.mat('#6a5a80'), [0, 0, 0], 0.05)]),
  tiny('funkel', (k) => [k.cookie(star(4, 0.34, 0.1), 0.06, k.mat('#fff3b0', { flat: true, glow: 1 }))], { outline: 'none' }),
  tiny('note', (k) => [k.ball(0.15, k.mat('#fff0d0'), [-0.12, -0.24, 0], [1.2, 0.9, 0.6]), k.box(0.06, 0.5, 0.06, k.mat('#fff0d0'), [0.03, 0, 0]), k.box(0.24, 0.12, 0.06, k.mat('#fff0d0'), [0.13, 0.22, 0])]),
  tiny('schloss', (k) => [round(k, 0.62, 0.5, 0.2, k.mat('#f0bd4f'), [0, -0.14, 0]), (() => { const t = k.torus(0.18, 0.06, k.mat('#c9ccd8'), [0, 0.14, 0]); return t; })(), k.ball(0.07, k.mat('#5b3a3f', { weight: 2, flat: true }), [0, -0.12, 0.12])]),
  tiny('haken', (k) => [k.sdf(S.melt(0.03, S.limb([-0.3, 0, 0], [-0.08, -0.24, 0], 0.1), S.limb([-0.08, -0.24, 0], [0.34, 0.28, 0], 0.1)), k.mat('#6fc77a'), [[-0.5, -0.5, -0.2], [0.5, 0.5, 0.2]], 0.03)]),
  tiny('hand', (k) => { const paw = k.mat('#f0b36a'), cuff = k.mat('#c9573f'); return [k.sdf(S.melt(0.08, S.box(0, -0.2, 0, 0.26, 0.22, 0.14, 0.1), S.limb([-0.1, -0.1, 0], [-0.1, 0.46, 0], 0.1), S.limb([0.08, -0.05, 0.02], [0.08, 0.1, 0.06], 0.1), S.limb([0.22, -0.05, 0.02], [0.22, 0.05, 0.06], 0.09), S.limb([-0.22, -0.2, 0], [-0.38, 0.0, 0], 0.09)), (_x, y) => (y < -0.36 ? cuff : paw), [[-0.6, -0.6, -0.3], [0.5, 0.7, 0.3]], 0.035)]; }, { scale: 20 }),
  tiny('eimer', (k) => [k.lathe([[0, -0.34], [0.24, -0.34], [0.32, 0.22], [0.26, 0.22], [0, 0.1]], k.mat('#8f9ab8')), k.tube(0.36, 0.32, 0.09, k.mat('#b9c3da'), [0, 0.2, 0], 20), k.ball(0.07, k.mat('#b9c3da'), [0, 0.34, 0])]),
  ...['sessel:#e5735f', 'karte:#fff3df', 'koffer:#c98a52', 'werk:#8fa6c8'].map((t) => { const [n, c] = t.split(':'); return tiny(`ic-${n}`, (k) => {
    const m = k.mat(c), w = k.mat('#8a5638');
    if (n === 'sessel') return [round(k, 0.7, 0.24, 0.5, m, [0, -0.12, 0.05]), round(k, 0.64, 0.66, 0.16, m, [0, 0.12, -0.18]), round(k, 0.16, 0.4, 0.5, m, [-0.38, 0, 0.05], 0.07), round(k, 0.16, 0.4, 0.5, m, [0.38, 0, 0.05], 0.07), k.box(0.08, 0.14, 0.08, w, [-0.28, -0.3, 0.2]), k.box(0.08, 0.14, 0.08, w, [0.28, -0.3, 0.2])];
    if (n === 'karte') return [k.box(0.66, 0.84, 0.05, w, [0, 0, -0.04]), k.box(0.56, 0.74, 0.04, m), k.box(0.36, 0.06, 0.03, k.mat('#d9573f', { flat: true }), [0, 0.22, 0.04]), ...[0.06, -0.08, -0.22].map((y) => k.box(0.4, 0.05, 0.03, k.mat('#b99a80', { flat: true }), [0, y, 0.04]))];
    if (n === 'koffer') return [round(k, 0.84, 0.56, 0.28, m, [0, -0.08, 0]), k.box(0.1, 0.58, 0.3, w, [-0.22, -0.08, 0]), k.box(0.1, 0.58, 0.3, w, [0.22, -0.08, 0]), k.sdf(S.melt(0.03, S.limb([-0.13, 0.2, 0], [-0.13, 0.34, 0], 0.045), S.limb([-0.13, 0.34, 0], [0.13, 0.34, 0], 0.045), S.limb([0.13, 0.34, 0], [0.13, 0.2, 0], 0.045)), w, [[-0.3, 0, -0.1], [0.3, 0.5, 0.1]], 0.03)];
    const h = k.group([0, 0, 0], k.box(0.12, 0.7, 0.1, w, [0, -0.08, 0]), round(k, 0.52, 0.24, 0.2, m, [0, 0.3, 0], 0.05)); h.rotation.z = -0.6; return [h];
  }); }),
  // Post and visitors
  sheet({ name: 'paket', scale: 22, canvas: [60, 48], pitch: 34, centerY: 0.3, build: (k) => { const c = k.mat('#dba36a'), i = k.mat('#a8713f'), t = k.mat('#c98a52'); const flap = (x: number, z: number, rx: number, rz: number, w: number, d: number) => { const g = k.group([x, 0.6, z], k.box(w, 0.05, d, t, [Math.sign(x) * w * 0.45, 0, Math.sign(z) * d * 0.45])); g.rotation.set(rx, 0, rz); return g; }; return { root: k.group([0, 0, 0], k.box(1.7, 0.6, 0.07, c, [0, 0.3, 0.5]), k.box(1.7, 0.6, 0.07, i, [0, 0.3, -0.5]), k.box(0.07, 0.6, 1, i, [-0.82, 0.3, 0]), k.box(0.07, 0.6, 1, i, [0.82, 0.3, 0]), k.box(1.6, 0.06, 1, i, [0, 0.03, 0]), flap(-0.85, 0, 0, 0.5, 0.4, 0.96), flap(0.85, 0, 0, -0.5, 0.4, 0.96), k.cookie(heartPts(0.17), 0.03, k.mat('#e2604f', { weight: 2 }), [0, 0.28, 0.55], 0.01)) }; } }),
  sheet({ name: 'paketzu', scale: 16, canvas: 40, pitch: 28, centerY: 0.4, build: (k) => { const c = k.mat('#dba36a'), r = k.mat('#e2604f', { weight: 1.5 }); return { root: k.group([0, 0, 0], k.box(1.3, 0.8, 0.95, c, [0, 0.4, 0]), k.box(0.2, 0.83, 0.98, r, [0, 0.4, 0]), k.box(1.33, 0.83, 0.2, r, [0, 0.4, 0]), k.ball(0.2, r, [-0.2, 0.92, 0], [1.2, 0.7, 0.6]), k.ball(0.2, r, [0.2, 0.92, 0], [1.2, 0.7, 0.6])) }; } }),
  sheet({ name: 'taube', scale: 16, canvas: 48, pitch: 12, centerY: 0, clips: { idle: { frames: 4, fps: 12 } }, build(k) {
    const w = k.mat('#f4f6ff'), g = k.mat('#c3cbe6'), wing = [-1, 1].map((s) => k.group([0, 0.12, 0.1 * s], k.sdf(S.limb([0, 0, 0], [-0.2, 0.06, 0.62 * s], 0.2, 0.08), g, [[-0.6, -0.3, -0.9], [0.4, 0.4, 0.9]], 0.05)));
    const cap = k.ball(0.17, k.mat('#4f7fc4'), [0.46, 0.44, 0], [1.1, 0.5, 1]), beak = k.tube(0.07, 0.01, 0.2, k.mat('#f5a13d', { weight: 2 }), [0.62, 0.26, 0.02], 10); beak.rotation.z = -PI / 2;
    const root = k.group([0, 0, 0], k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.46, 0.27, 0.27), S.ball(0.42, 0.26, 0, 0.23), S.limb([-0.4, 0.02, 0], [-0.8, 0.1, 0], 0.12, 0.16)), w, [[-1.1, -0.4, -0.5], [0.8, 0.7, 0.5]], 0.045), ...wing, cap, beak, k.ball(0.05, k.mat('#2b1d33', { flat: true, weight: 6 }), [0.5, 0.3, 0.2]));
    return { root, pose: ({ a }) => { wing.forEach((m, i) => { m.rotation.x = (i ? -1 : 1) * sin(a) * 0.9; }); root.position.y = -sin(a) * 0.05; } };
  } }),
  sheet({ name: 'moewe', scale: 13, canvas: 40, pitch: 8, centerY: 0, clips: { idle: { frames: 4, fps: 6 } }, build(k) {
    const w = k.mat('#ffffff'), g = k.mat('#a9b8cc'), wing = [-1, 1].map((s) => k.group([0.05, 0.08, 0.05 * s], k.sdf(S.limb([0, 0, 0], [-0.1, 0.03, 0.85 * s], 0.15, 0.05), (_x, _y, z) => (abs(z) > 0.6 ? k.mats[1] : g), [[-0.5, -0.3, -1.1], [0.4, 0.4, 1.1]], 0.05)));
    const root = k.group([0, 0, 0], k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.4, 0.16, 0.17), S.ball(0.38, 0.1, 0, 0.15)), w, [[-0.7, -0.3, -0.4], [0.7, 0.4, 0.4]], 0.04), ...wing, k.ball(0.06, k.mat('#f5a13d', { weight: 3 }), [0.55, 0.07, 0], [1.6, 0.7, 0.7])); root.rotation.y = 0.3;
    return { root, pose: ({ a }) => wing.forEach((m, i) => { m.rotation.x = (i ? -1 : 1) * (0.25 + sin(a) * 0.5); }) };
  } }),
  ...[['#ff9dbd', '#e8638f'], ['#8fc4ff', '#5a8fe0'], ['#ffd35e', '#f0973c']].map(([a1, b1], i) => sheet({ name: `falter-${i}`, scale: 12, canvas: 20, pitch: 30, centerY: 0, clips: { idle: { frames: 4, fps: 11 } }, build(k) {
    const wing = [-1, 1].map((s) => k.group([0, 0, 0], k.ball(0.3, k.mat(a1), [0.28 * s, 0.14, 0], [1, 0.9, 0.2]), k.ball(0.2, k.mat(b1), [0.22 * s, -0.16, 0], [1, 0.9, 0.2])));
    return { root: k.group([0, 0, 0], ...wing, k.box(0.07, 0.5, 0.07, k.mat('#4a3245', { weight: 2 }))), pose: ({ a }) => wing.forEach((m, j) => { m.rotation.y = (j ? 1 : -1) * (0.5 + sin(a) * 0.65); }) };
  } })),
  ...['#ff7f92', '#ffc93d', '#6fb8f0'].map((c, i) => sheet({ name: `ballon-${i}`, scale: 16, canvas: [24, 44], pitch: 4, centerY: 0.3, build: (k) => ({ root: k.group([0, 0, 0], k.ball(0.4, k.mat(c), [0, 1, 0], [1, 1.2, 1]), k.ball(0.09, k.mat('#ffffff', { flat: true, weight: 3 }), [-0.14, 1.2, 0.36]), k.box(0.05, 1.3, 0.05, k.mat('#fff3df', { flat: true, weight: 2 }), [0, -0.1, 0])) }) })),
  tiny('ic-album', (k) => [round(k, 0.76, 0.84, 0.18, k.mat('#5fa394'), [0, 0, 0], 0.05), k.box(0.08, 0.8, 0.2, k.mat('#fff3df'), [0.36, 0, -0.01]), k.cookie(star(5, 0.24, 0.12), 0.05, k.mat('#ffd35e'), [-0.04, 0.02, 0.1], 0.02)]),
  tiny('ic-freunde', (k) => { const m = k.mat('#e58aa6'), p = k.mat('#fff3df'); return [round(k, 0.7, 0.84, 0.16, m, [0, 0, 0], 0.05), k.box(0.06, 0.8, 0.18, p, [0.33, 0, -0.01]), k.cookie(heartPts(0.17), 0.04, p, [-0.03, 0.02, 0.1], 0.02)]; }),
];
export default [...tiles, ...awnings, door(false), door(true), ...kitchen, ...things];
