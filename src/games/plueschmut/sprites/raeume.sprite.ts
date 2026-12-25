import { S, THREE, seeded, sheet, star, type Kit, type Mat } from '@sprites';
import { PI, abs, cos, rope, sin, type V } from './parts';

/** Rooms share the figures' camera, so a figure can stand anywhere on the floor. Everything is huge: the heroes are toys. */
const room = (name: string, build: (k: Kit, g: THREE.Group) => void) => sheet({
  name: `raum-${name}`, scale: 26, canvas: [520, 340], pitch: 16, centerY: 1.8, outline: 'none', contrast: 0.85, light: [-0.35, 0.75, 0.56],
  build(k) { const g = k.group(); build(k, g); return { root: g }; },
});
type Paint2 = (x: number, y: number) => Mat;
const wall = (k: Kit, g: THREE.Group, paint: Paint2, y0 = 0, y1 = 9, z = -6) => { const h = y1 - y0; g.add(k.geo(new THREE.PlaneGeometry(22, h, 420, Math.round(h * 19)), (x, y) => paint(x, y + (y0 + y1) / 2), [0, (y0 + y1) / 2, z])); };
/** Paint gets floor coordinates: x and depth, 0 at the figures. */
const floor = (k: Kit, g: THREE.Group, paint: Paint2) => { const m = k.geo(new THREE.PlaneGeometry(22, 26, 420, 300), (x, y) => paint(x, 7 - y), [0, 0, 7]); m.rotation.x = -PI / 2; g.add(m); };
const box = (k: Kit, w: number, h: number, d: number, m: Mat | ((x: number, y: number, z: number) => Mat), at: V, r = 0.1) => k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, r), m, [[-w / 2 - 0.2, -h / 2 - 0.2, -d / 2 - 0.2], [w / 2 + 0.2, h / 2 + 0.2, d / 2 + 0.2]], 0.09, [at[0], at[1] + h / 2, at[2]]);
const noise = (x: number, y: number) => sin(x * 3.1 + sin(y * 2.3) * 2) * sin(y * 2.7 + sin(x * 1.7) * 2);
const flat = { flat: true, soft: true } as const, soft = { soft: true } as const;

const keller = room('keller', (k, g) => {
  const brick = ['#5d5a86', '#666391', '#54527c'].map((c) => k.mat(c, flat)), mortar = k.mat('#47456c', flat), base = k.mat('#4a4870', flat), tile = [k.mat('#5b6390', flat), k.mat('#666fa0', flat)], gap = k.mat('#464b74', flat);
  wall(k, g, (x, y) => { const row = Math.floor(y / 0.55), u = x / 1.15 + (row % 2) * 0.5; if (y < 0.5) return base; return y / 0.55 - row < 0.13 || u - Math.floor(u) < 0.065 ? mortar : brick[abs(Math.floor(u) * 7 + row * 3) % 3]; });
  floor(k, g, (x, z) => { const u = x / 1.9, v = z / 1.9; return u - Math.floor(u) < 0.045 || v - Math.floor(v) < 0.05 ? gap : tile[abs(Math.floor(u) + Math.floor(v)) % 2]; });
  // Pipes and the laundry chute everybody fell out of.
  const pipe = k.mat('#8d86b8'), copper = k.mat('#c98a6a'), dark = k.mat('#2f2a4d', flat), chute = k.mat('#a5a9cc');
  g.add(rope(k, [[-11, 6.4, -5.5], [-5, 6.4, -5.5], [-4.6, 6.2, -5.5], [-4.6, 0, -5.5]], 0.2, pipe, 90), rope(k, [[-11, 5.6, -5.4], [2.4, 5.6, -5.4], [2.8, 5.8, -5.4], [2.8, 9, -5.4]], 0.14, copper, 90));
  for (const y of [1.2, 3.6]) g.add(k.tube(0.28, 0.28, 0.25, copper, [-4.6, y, -5.5], 14)); const wheel = k.torus(0.42, 0.09, k.mat('#d9626a'), [-4.6, 2.5, -5.1]); g.add(wheel, k.box(0.8, 0.1, 0.08, k.mat('#d9626a'), [-4.6, 2.5, -5.1]), k.box(0.1, 0.8, 0.08, k.mat('#d9626a'), [-4.6, 2.5, -5.1]));
  g.add(box(k, 2.5, 2.1, 0.7, chute, [6.6, 4.2, -5.7]), k.box(1.9, 1.5, 0.1, dark, [6.6, 5.2, -5.3]));
  // Washing line.
  g.add(rope(k, [[-11, 5.1, -4.2], [-4, 4.45, -4.2], [3, 4.45, -4.2], [11, 5.1, -4.2]], 0.045, k.mat('#cfc8e8', soft), 80)); const peg = k.mat('#e0b070');
  const cloth = (x: number, y: number, pts: [number, number][], c: Mat) => { const m = k.cookie(pts, 0.1, c, [x, y, -4.15], 0.05); m.rotation.z = sin(x * 5) * 0.05; g.add(m); };
  const shirt: [number, number][] = [[-0.5, 0], [-1.05, -0.45], [-0.8, -0.85], [-0.55, -0.65], [-0.55, -1.75], [0.55, -1.75], [0.55, -0.65], [0.8, -0.85], [1.05, -0.45], [0.5, 0], [0.2, -0.12], [-0.2, -0.12]];
  const sock: [number, number][] = [[-0.22, 0], [0.22, 0], [0.22, -0.8], [0.62, -1.05], [0.55, -1.35], [0, -1.3], [-0.22, -1.05]];
  cloth(-2.2, 4.42, shirt, k.mat('#d77f93')); cloth(0.3, 4.38, sock, k.mat('#e8c37a')); cloth(1.35, 4.38, sock, k.mat('#8fbfa8')); cloth(4.6, 4.5, shirt.map(([x, y]) => [x * 1.15, y * 1.05]), k.mat('#7fa3d9')); cloth(-7.4, 4.75, [[-1, 0], [1, 0], [1, -2], [-1, -2]], k.mat('#cdb8e8')); cloth(8.6, 4.8, sock, k.mat('#d77f93'));
  for (const x of [-2.6, -1.8, 0.3, 1.35, 4.1, 5.1, -8.2, -6.6, 8.6]) g.add(k.box(0.13, 0.42, 0.13, peg, [x, 4.45 + abs(x) * 0.03, -4.05]));
  // Basket, detergent, bucket.
  const red = k.mat('#c95f7a');
  const wicker = k.mat('#c99a66'), wick2 = k.mat('#a87a4e');
  g.add(k.lathe([[1.0, 0], [1.25, 1.7], [1.35, 1.75], [1.33, 1.9], [1.2, 1.9]], (x, y, z) => (Math.floor(y * 5) + Math.floor(Math.atan2(z, x) * 5) & 1 ? wicker : wick2), [-7.8, 0, -3.6], 80), k.sdf(S.melt(0.2, S.ball(-0.5, 0, 0, 0.6), S.ball(0.4, 0.1, 0.1, 0.65), S.ball(0, 0.3, -0.2, 0.6)), k.mat('#e9dff5'), [[-1.3, -0.8, -1], [1.3, 1.1, 1]], 0.09, [-7.8, 1.9, -3.6]));
  g.add(box(k, 1.3, 2.0, 0.8, (_x, y) => (abs(y) < 0.35 ? wick2 : red), [8.4, 0, -4.2]), box(k, 1.1, 1.5, 0.7, k.mat('#6fa8c9'), [7.0, 0, -4.4]), k.cookie(star(8, 0.45, 0.3), 0.05, k.mat('#ffe08a', flat), [8.4, 1.45, -3.75], 0.02));
  g.add(k.lathe([[0.55, 0], [0.75, 1.1], [0.82, 1.12]], k.mat('#8f9ad0'), [4.9, 0, -4.7], 30));
  // Bulb. Its light comes from the game.
  g.add(rope(k, [[0, 9, -3], [0, 6.6, -3]], 0.05, dark), k.lathe([[0.12, 0.3], [0.75, -0.15], [0.7, -0.2]], k.mat('#5fa394'), [0, 6.4, -3], 30), k.ball(0.26, k.mat('#ffe9a8', { glow: 1, flat: true }), [0, 6.05, -3]));
});

const kueche = room('kueche', (k, g) => {
  const wallA = k.mat('#7d5a86', flat), wallB = k.mat('#87638f', flat), tiles = [k.mat('#8fb0b8', flat), k.mat('#9dbec2', flat)], gr = k.mat('#6f8f9e', flat), f1 = k.mat('#c9a68e', flat), f2 = k.mat('#8a5f6e', flat), dirt = k.mat('#b3907f', flat), blue = k.mat('#5f8fc0', flat);
  wall(k, g, (x, y) => { if (y > 4.6) { const u = x / 1.3, v = y / 1.3 + (Math.floor(u) % 2) * 0.5; return Math.hypot(u - Math.floor(u) - 0.5, v - Math.floor(v) - 0.5) < 0.16 ? wallB : abs(u - Math.round(u)) < 0.04 ? wallB : wallA; } const u = x / 0.8, v = y / 0.8; if (u - Math.floor(u) < 0.08 || v - Math.floor(v) < 0.08) return gr; return (abs(Math.floor(u)) * 5 + Math.floor(v) * 3) % 11 === 0 ? blue : tiles[abs(Math.floor(u) + Math.floor(v)) % 2]; });
  g.add(box(k, 22, 0.25, 0.3, k.mat('#d9b28a'), [0, 4.55, -5.9]));
  floor(k, g, (x, z) => { const u = Math.floor(x / 1.7), v = Math.floor(z / 1.7); return (u + v) & 1 ? f2 : noise(x, z) > 0.75 ? dirt : f1; });
  const wood = k.mat('#6fa39a'), wood2 = k.mat('#5b8c86'), top = k.mat('#e8c9a0'), knob = k.mat('#ffc86a'), dark = k.mat('#33284a', flat);
  // Cupboards left and right, a dark gap in between.
  for (const [x, w] of [[-7.6, 6.4], [7.8, 6]] as const) {
    g.add(box(k, w, 2.5, 1.6, wood, [x, 0.25, -5.1]), box(k, w + 0.3, 0.28, 1.9, top, [x, 2.75, -5]), k.box(w, 0.3, 1.3, dark, [x, 0.12, -5]));
    for (let i = 0; i < 3; i++) { const cx = x - w / 2 + (i + 0.5) * (w / 3); g.add(box(k, w / 3 - 0.25, 1.95, 0.15, wood2, [cx, 0.5, -4.28]), k.ball(0.12, knob, [cx + (i % 2 ? -0.6 : 0.6), 1.7, -4.1])); }
  }
  // Oven with a warm window.
  g.add(box(k, 3.3, 2.75, 1.7, k.mat('#e6dcee'), [0.6, 0.15, -5.1]), box(k, 2.4, 1.25, 0.12, k.mat('#ff9f5a', { glow: 0.8, flat: true }), [0.6, 0.55, -4.22]), k.box(2.6, 0.12, 0.2, k.mat('#a9a3c4'), [0.6, 2.05, -4.05])); for (let i = 0; i < 4; i++) g.add(k.ball(0.15, k.mat('#d9626a'), [-0.4 + i * 0.66, 2.5, -4.2])); for (const x of [0.15, 1.05]) g.add(k.box(0.09, 1.25, 0.05, dark, [x, 1.2, -4.12]));
  g.add(k.lathe([[0.7, 0], [0.75, 0.9], [0.8, 0.95]], k.mat('#c95f6a'), [1.2, 2.95, -5], 30), k.tube(0.78, 0.2, 0.3, k.mat('#c95f6a'), [1.2, 3.9, -5], 30), k.ball(0.13, dark, [1.2, 4.3, -5]));
  // Window with the night outside.
  const sky = k.mat('#2f3a7a', { flat: true, soft: true, glow: 0.5 }), sky2 = k.mat('#41509c', { flat: true, soft: true, glow: 0.5 }), frame = k.mat('#f0dcc4'), st = k.mat('#fff0b8', { flat: true, glow: 1 });
  g.add(k.geo(new THREE.PlaneGeometry(3.4, 2.7, 50, 40), (_x, y) => (y < -0.3 ? sky2 : sky), [-4.2, 6.6, -5.9]), k.ball(0.5, k.mat('#ffeeb8', { flat: true, glow: 1 }), [-3.3, 7.2, -5.8], [1, 1, 0.1])); for (const [x, y] of [[-5.3, 7.4], [-4.7, 6.7], [-5.5, 6.2], [-3.4, 6.1], [-4.2, 7.6]]) g.add(k.ball(0.05, st, [x, y, -5.8]));
  for (const [w, h, x, y] of [[3.8, 0.22, -4.2, 7.95], [4.1, 0.25, -4.2, 5.15], [0.22, 2.9, -6.0, 6.6], [0.22, 2.9, -2.4, 6.6], [0.14, 2.7, -4.2, 6.6], [3.4, 0.14, -4.2, 6.7]]) g.add(k.box(w, h, 0.25, frame, [x, y, -5.75]));
  const cur = k.mat('#e0838f'), cur2 = k.mat('#f0a8a8'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(k.sdf(S.limb([0, 0, 0], [s * (0.1 + i * 0.1), -1.9 - i * 0.16, 0], 0.17, 0.2), i % 2 ? cur : cur2, [[-0.8, -2.8, -0.3], [0.8, 0.3, 0.3]], 0.08, [-4.2 + s * (1.25 + i * 0.26), 7.8, -5.4]));
  // Pans on a rail.
  g.add(k.box(5, 0.1, 0.1, k.mat('#d9b27a'), [6.2, 6.6, -5.5])); for (const [x, r, c] of [[4.6, 0.55, '#c98a6a'], [6.1, 0.7, '#7d86b0'], [7.7, 0.48, '#c98a6a']] as const) { const m = k.mat(c), p = k.tube(r, r, 0.15, m, [x, 5.15, -5.6], 30); p.rotation.x = PI / 2; g.add(p, k.box(0.14, 0.9, 0.1, m, [x, 6.1, -5.5])); }
  g.add(k.lathe([[0.45, 0], [0.55, 0.9], [0.4, 1.2], [0.4, 1.3]], k.mat('#8fc0d0'), [-8.6, 3.03, -5], 24), k.lathe([[0.35, 0], [0.42, 0.7], [0.3, 0.95]], k.mat('#f0c878'), [-7.4, 3.03, -4.9], 24), k.lathe([[0.4, 0], [0.5, 0.6], [0.55, 0.62]], k.mat('#d98a5a'), [8.6, 3.03, -5], 24));
  for (let i = 0; i < 6; i++) { const l = k.sdf(S.limb([0, 0, 0], [cos(i * 1.05) * 0.5, 0.9, sin(i) * 0.3], 0.1, 0.03), k.mat(i % 2 ? '#6fae7a' : '#8fc987'), [[-0.8, -0.2, -0.6], [0.8, 1.1, 0.6]], 0.07, [8.6, 3.6, -5]); g.add(l); }
  g.add(rope(k, [[3.4, 9, -3], [3.4, 6.9, -3]], 0.05, dark), k.lathe([[0.15, 0.6], [0.4, 0.45], [0.95, -0.1], [0.9, -0.14]], k.mat('#f0b45a'), [3.4, 6.5, -3], 34), k.ball(0.28, k.mat('#fff0b8', { glow: 1, flat: true }), [3.4, 6.3, -3]));
});

const bad = room('bad', (k, g) => {
  const t1 = k.mat('#5f8fae', flat), t2 = k.mat('#6a9cb8', flat), gr = k.mat('#4d7896', flat), top1 = k.mat('#e09aa8', flat), top2 = k.mat('#d88c9c', flat), deco = k.mat('#ffd98a', flat), deco2 = k.mat('#8fd0c8', flat), f1 = k.mat('#d9cfe6', flat), f2 = k.mat('#a3b9d6', flat), fg = k.mat('#8f95bc', flat);
  wall(k, g, (x, y) => {
    if (y > 5) { const u = x / 1.1; return abs(u - Math.floor(u) - 0.5) < 0.23 ? top1 : top2; }
    const u = x / 0.95, v = y / 0.95, a = u - Math.floor(u), b = v - Math.floor(v);
    if (a < 0.07 || b < 0.07) return gr;
    const row = Math.floor(v); if (row === 4) return Math.hypot(a - 0.53, b - 0.53) < 0.2 ? deco : deco2;
    return (abs(Math.floor(u)) * 3 + row * 5) % 7 === 0 ? t1 : t2;
  });
  g.add(box(k, 22, 0.22, 0.3, k.mat('#fff0e4'), [0, 4.72, -5.9]));
  floor(k, g, (x, z) => { const u = x / 1.6, v = z / 1.6, a = u - Math.floor(u), b = v - Math.floor(v); return a < 0.04 || b < 0.05 ? fg : (Math.floor(u) + Math.floor(v)) & 1 ? f2 : f1; });
  const white = k.mat('#f4efff'), shade = k.mat('#c5bbe0'), gold = k.mat('#e8b85a'), foam = k.mat('#ffffff'), rose = k.mat('#e8788f'), rose2 = k.mat('#f7a9b4'), dark = k.mat('#2f3358', flat), steel = k.mat('#c3d3e6');
  // Tub on claw feet, full of foam, with a curtain.
  g.add(k.sdf(S.melt(0.12, S.box(0, 0.35, 0, 2.6, 0.75, 0.8, 0.6), S.box(0, 1.08, 0, 2.85, 0.12, 0.98, 0.12)), (_x, y) => (y > 0.95 ? white : y < -0.1 ? shade : white), [[-3.1, -0.6, -1.2], [3.1, 1.4, 1.2]], 0.1, [-6.4, 0.85, -4.6]));
  for (const x of [-8.3, -4.5]) g.add(k.ball(0.32, gold, [x, 0.25, -4], [1, 0.9, 1]));
  g.add(k.sdf(S.melt(0.14, ...[-1.9, -1.2, -0.5, 0.2, 0.95, 1.7].map((x, i) => S.ball(x, (i % 2) * 0.22, (i % 3) * 0.2 - 0.2, 0.5 + (i % 3) * 0.08))), foam, [[-2.7, -0.7, -1], [2.5, 1.1, 1]], 0.09, [-6.4, 2.05, -4.6]));
  g.add(rope(k, [[-11, 7.7, -4], [-3, 7.7, -4]], 0.08, gold, 20)); for (let i = 0; i < 7; i++) g.add(k.sdf(S.limb([0, 0, 0], [sin(i) * 0.08, -6.6, 0], 0.2, 0.27), i % 2 ? rose : rose2, [[-0.5, -7, -0.45], [0.5, 0.3, 0.45]], 0.1, [-10.6 + i * 0.36, 7.6, -3.9]));
  g.add(rope(k, [[-3.3, 1.9, -5.5], [-3.3, 3.6, -5.5], [-3.5, 3.9, -5.3], [-4.1, 3.75, -5], [-4.2, 3.4, -5]], 0.13, gold, 40), k.box(0.7, 0.13, 0.13, gold, [-3.3, 2.7, -5.3]));
  // Wash stand with a round mirror and a lamp.
  g.add(k.lathe([[0.55, 0], [0.4, 0.3], [0.33, 1.9], [0.5, 2.1]], white, [1.5, 0, -4.8], 30), k.sdf(S.cut(S.egg(0, 0, 0, 1.55, 0.6, 1), S.egg(0, 0.45, 0.1, 1.2, 0.5, 0.75), 0.05), white, [[-1.75, -0.8, -1.2], [1.75, 0.75, 1.2]], 0.09, [1.5, 2.55, -4.8]), rope(k, [[1.5, 2.9, -5.5], [1.5, 3.5, -5.4], [1.5, 3.55, -4.9], [1.5, 3.3, -4.8]], 0.1, gold, 24));
  const glass = k.mat('#9fc4e0', { flat: true, soft: true, glow: 0.35 }), glass2 = k.mat('#c4e0f2', { flat: true, soft: true, glow: 0.35 }), mirror = k.tube(1.35, 1.35, 0.08, glass, [1.5, 5.95, -5.9], 48), ring = k.torus(1.4, 0.15, gold, [1.5, 5.95, -5.8]); mirror.rotation.x = PI / 2; g.add(mirror, ring);
  for (const [x, l, w] of [[1.1, 1.7, 0.3], [1.7, 1.9, 0.12]]) { const m = k.box(w, l, 0.04, glass2, [x, 5.9, -5.72]); m.rotation.z = -0.6; g.add(m); }
  for (const x of [-0.6, 3.6]) g.add(k.ball(0.32, k.mat('#ffedb8', { glow: 1, flat: true }), [x, 6.1, -5.4]), k.box(0.12, 0.5, 0.3, gold, [x, 5.7, -5.7]));
  // Glass with a brush, a soap, a duck that watches.
  g.add(k.tube(0.2, 0.17, 0.5, k.mat('#8fd0c8'), [0.35, 3.35, -4.6], 18), rope(k, [[0.35, 3.4, -4.6], [0.2, 4.15, -4.6]], 0.05, rose, 6), k.ball(0.22, rose2, [2.6, 3.2, -4.6], [1.3, 0.6, 1]));
  // Shelf with towels and bottles, the toilet roll beside it.
  g.add(k.box(4.1, 0.16, 0.9, k.mat('#fff0e4'), [7.8, 4.05, -5.4])); for (const [x, c, y] of [[6.6, '#8fd0c8', 0], [6.6, '#ffd98a', 1], [6.6, '#e8788f', 2]] as const) g.add(box(k, 1.3, 0.42, 0.75, k.mat(c), [x, 4.15 + y * 0.42, -5.4], 0.18));
  for (const [x, h, c] of [[7.9, 1.1, '#7f8fe0'], [8.5, 0.8, '#f0a35a'], [9.1, 1.3, '#6fbf9a']] as const) g.add(k.lathe([[0.02, 0], [0.26, 0], [0.26, h * 0.7], [0.1, h * 0.85], [0.1, h], [0.02, h]], k.mat(c), [x, 4.14, -5.4], 20));
  const roll = k.tube(0.42, 0.42, 0.8, white, [6.0, 2.5, -5.5], 26); roll.rotation.z = PI / 2; g.add(roll, k.box(0.75, 1.1, 0.05, white, [5.6, 1.95, -5.05]), k.box(1.2, 0.1, 0.1, gold, [5.6, 2.5, -5.5]));
  // Laundry bin, plunger, bath mat.
  g.add(k.lathe([[0.95, 0], [1.1, 2.1], [1.18, 2.2]], (x, y, z) => (Math.floor(y * 4) + Math.floor(Math.atan2(z, x) * 4) & 1 ? k.mat('#d9b27a') : k.mat('#c0935f')), [8.2, 0, -4.4], 60), k.sdf(S.melt(0.2, S.ball(-0.4, 0, 0, 0.5), S.ball(0.35, 0.1, 0, 0.55)), k.mat('#a9bfe8'), [[-1.1, -0.7, -0.8], [1.1, 0.8, 0.8]], 0.09, [8.2, 2.2, -4.4]));
  g.add(k.tube(0.09, 0.09, 1.5, k.mat('#d9a05a'), [4.3, 0.35, -4.9], 10), k.lathe([[0.42, 0], [0.4, 0.25], [0.12, 0.45], [0.02, 0.46]], k.mat('#d95f5f'), [4.3, 0, -4.9], 24), k.ball(0.06, dark, [4.3, 1.88, -4.9]), rope(k, [[9.8, 0, -5.4], [9.8, 6, -5.4], [9.8, 9, -5.4]], 0.18, steel, 30));
});
const unterbett = room('unterbett', (k, g) => {
  const wallM = k.mat('#4d3f7a', flat), wallS = k.mat('#574887', flat), skirt = k.mat('#8d7ab8'), planks = ['#5a4478', '#634c84', '#53406f'].map((c) => k.mat(c, flat)), line = k.mat('#3b2d58', flat), grain = k.mat('#6d558f', flat), glowM = k.mat('#ffd98a', { flat: true, glow: 0.9 });
  wall(k, g, (x) => (abs(sin(x * 1.6)) < 0.18 ? wallS : wallM));
  g.add(box(k, 22, 1.0, 0.3, skirt, [0, 0, -5.9], 0.12));
  floor(k, g, (x, z) => { const row = Math.floor(z / 1.5), u = x / 6 + row * 0.37; return z / 1.5 - row < 0.05 || abs(u - Math.round(u)) < 0.008 ? line : abs(sin(z * 9 + sin(x * 0.8 + row) * 1.5)) < 0.07 ? grain : planks[((row % 3) + 3) % 3]; });
  // The bed: slats above, big legs, a blanket that hangs down behind.
  const wood = k.mat('#a8724e'), wood2 = k.mat('#8a5a44'), quiltA = k.mat('#6f86d0'), quiltB = k.mat('#c987b0'), quiltC = k.mat('#e8c38a'), fr = k.mat('#f0dcc4');
  g.add(box(k, 22, 0.9, 0.7, wood, [0, 7.0, -2.8]));
  for (let i = 0; i < 9; i++) g.add(k.box(1.5, 0.3, 4, wood2, [-9.6 + i * 2.4, 7.1, -4.6]));
  for (const x of [-7.6, 7.9]) g.add(k.lathe([[0.5, 0], [0.72, 0.3], [0.45, 0.8], [0.55, 1.4], [0.5, 4.8], [0.75, 5.4], [0.75, 7.2]], wood, [x, 0, -3.1], 30));
  const drape = k.geo(new THREE.PlaneGeometry(22, 2.6, 300, 50), (x, y) => { const u = Math.floor((x + 11) / 1.3), v = Math.floor((y + 1.3) / 1.3); return y < -1.12 ? fr : [quiltA, quiltB, quiltC][(u * 2 + v) % 3]; }, [0, 6.1, -5.2]); const p = drape.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) { p.setZ(i, sin(p.getX(i) * 2.4) * 0.16); p.setY(i, p.getY(i) + (p.getY(i) < 0 ? sin(p.getX(i) * 1.2) * 0.25 : 0)); } drape.geometry.computeVertexNormals(); g.add(drape);
  g.add(k.box(3.4, 3.4, 0.05, glowM, [0.6, 2.7, -5.75])); // the way out: light from the room
  g.add(k.geo(new THREE.PlaneGeometry(3.4, 3.4, 60, 60), (x, y) => (abs(x) < 0.08 || abs(y) < 0.08 ? wood2 : glowM), [0.6, 2.7, -5.7]), box(k, 3.9, 0.3, 0.3, skirt, [0.6, 4.35, -5.7]), box(k, 0.3, 3.6, 0.3, skirt, [-1.2, 0.95, -5.7]), box(k, 0.3, 3.6, 0.3, skirt, [2.4, 0.95, -5.7]));
  // Lost things.
  const ball = k.ball(1.15, (x, y, z) => [quiltC, quiltB, quiltA][Math.floor(((Math.atan2(z, x) + PI) / PI) * 3 + y * 0.6 + 6) % 3], [5.3, 1.15, -4.3]); ball.rotation.z = 0.4; g.add(ball);
  g.add(box(k, 2.6, 0.5, 1.8, k.mat('#c95f6a'), [-5, 0, -4.5]), box(k, 2.3, 0.45, 1.7, k.mat('#5fa394'), [-5.2, 0.5, -4.5]), box(k, 2.4, 0.4, 1.6, k.mat('#e0b04f'), [-4.8, 0.95, -4.5]));
  for (const [x, z, c, r] of [[3.2, -3.2, '#7fc0e8', 0.34], [-2.6, -3.9, '#8fd09a', 0.3], [9.4, -2.6, '#e88aa8', 0.36], [-9.6, -2.8, '#ffd06a', 0.32]] as const) g.add(k.ball(r, k.mat(c), [x, r, z]));
  const web = k.mat('#8a7cb8', soft); for (let i = 0; i < 5; i++) g.add(rope(k, [[-7.2, 6.9 - i * 0.05, -3], [-6.2 + i * 0.25, 6.3 - i * 0.35, -3], [-5.4 + i * 0.3, 6.9, -3]], 0.022, web, 20));
  const eyes = k.mat('#ffe88a', { flat: true, glow: 1 }); for (const [x, y] of [[-9.3, 3.4], [9.6, 4.6], [-3.4, 3.7]]) for (const s of [-0.22, 0.22]) g.add(k.ball(0.11, eyes, [x + s, y, -5.6], [0.8, 1.3, 0.4]));
});

const stube = room('stube', (k, g) => {
  const paper = k.mat('#5b6bb0', flat), paper2 = k.mat('#6a7bc2', flat), starM = k.mat('#8d9ade', flat), skirt = k.mat('#e6d3ec'), pl = ['#b07f78', '#a87670', '#b98a80'].map((c) => k.mat(c, flat)), line = k.mat('#8a5c62', flat);
  wall(k, g, (x, y) => { const u = x / 1.7, v = y / 1.7 + (Math.floor(u) & 1) * 0.5, a = u - Math.floor(u) - 0.5, b = v - Math.floor(v) - 0.5; return abs(a) + abs(b) < 0.1 || (abs(a) < 0.03 && abs(b) < 0.17) || (abs(b) < 0.03 && abs(a) < 0.17) ? starM : Math.floor(u) & 1 ? paper : paper2; });
  g.add(box(k, 22, 0.8, 0.3, skirt, [0, 0, -5.9], 0.12));
  floor(k, g, (x, z) => { const row = Math.floor(z / 1.4), u = x / 5 + row * 0.43; return z / 1.4 - row < 0.05 || abs(u - Math.round(u)) < 0.01 ? line : pl[((row % 3) + 3) % 3]; });
  // Rug.
  const r1 = k.mat('#e8a0a8', soft), r2 = k.mat('#fbe0c8', soft), r3 = k.mat('#c97a94', soft); const rug = k.geo(new THREE.CylinderGeometry(4.6, 4.6, 0.1, 80, 1), r1, [0, 0.03, 1.6]); g.add(rug);
  const disc = k.geo(new THREE.CircleGeometry(4.55, 140, 0, PI * 2), r2, [0, 0.1, 1.6]); disc.rotation.x = -PI / 2; g.add(disc); for (const [r, m] of [[4.3, r1], [3.7, r3], [2.9, r2], [2.2, r1], [1.3, r3], [0.8, r2]] as const) { const d = k.geo(new THREE.CircleGeometry(r, 90), m, [0, 0.1 + (5 - r) * 0.012, 1.6]); d.rotation.x = -PI / 2; g.add(d); }
  // Bed with a patchwork quilt.
  const wood = k.mat('#c98a5f'), sheetM = k.mat('#fff4e6'), q = ['#e87f8f', '#ffd58a', '#7fb8c9', '#b794d9', '#8fc994'].map((c) => k.mat(c)), sew = k.mat('#fff4e6', { flat: true, soft: true });
  g.add(box(k, 0.7, 4.6, 3.6, wood, [9.6, 0, -4.2], 0.25), box(k, 0.6, 2.8, 3.6, wood, [2.6, 0, -4.2], 0.25), box(k, 6.8, 1.1, 3.4, wood, [6.1, 0.4, -4.2]));
  g.add(k.sdf(S.box(0, 0, 0, 3.35, 0.62, 1.72, 0.5), (x, _y, z) => { const u = (x + 4) / 0.95, v = (z + 4 + _y) / 0.95; return u - Math.floor(u) < 0.08 || v - Math.floor(v) < 0.08 ? sew : q[(Math.floor(u) * 2 + Math.floor(v) * 3) % 5]; }, [[-3.6, -0.9, -2], [3.6, 0.9, 2]], 0.08, [5.9, 2.0, -4.15]), k.sdf(S.egg(0, 0, 0, 1.0, 0.55, 1.3), sheetM, [[-1.3, -0.8, -1.6], [1.3, 0.8, 1.6]], 0.09, [8.3, 2.95, -4.2]));
  // Window with moon.
  const sky = k.mat('#27306a', { flat: true, soft: true, glow: 0.5 }), sky2 = k.mat('#3a4690', { flat: true, soft: true, glow: 0.5 }), frame = k.mat('#fff0dc'), st = k.mat('#fff0b8', { flat: true, glow: 1 });
  g.add(k.geo(new THREE.CircleGeometry(1.75, 90), sky, [-0.6, 5.6, -5.9]), k.geo(new THREE.CircleGeometry(1.3, 60), sky2, [-0.6, 5.2, -5.88]), k.ball(0.62, k.mat('#ffeeb8', { flat: true, glow: 1 }), [-0.1, 6.0, -5.8], [1, 1, 0.1]), k.torus(1.8, 0.17, frame, [-0.6, 5.6, -5.75]), k.box(0.13, 3.5, 0.15, frame, [-0.6, 5.6, -5.75]), k.box(3.5, 0.13, 0.15, frame, [-0.6, 5.6, -5.75]));
  for (const [x, y] of [[-1.6, 6.3], [-1.3, 5.1], [-1.9, 5.7], [0.4, 4.9], [-0.9, 6.7]]) g.add(k.cookie(star(4, 0.11, 0.04), 0.03, st, [x, y, -5.75], 0));
  // Shelf, books, lamp, blocks.
  g.add(box(k, 4.6, 0.25, 0.9, wood, [-6.6, 4.4, -5.5])); let x = -8.6; const rnd = seeded(11); for (let i = 0; i < 7; i++) { const w = 0.28 + rnd() * 0.22, h = 0.9 + rnd() * 0.6; g.add(box(k, w, h, 0.6, q[i % 5], [x + w / 2, 4.65, -5.5], 0.04)); x += w + 0.03; }
  g.add(k.ball(0.45, q[1], [-5.0, 5.1, -5.4]), k.box(0.6, 0.6, 0.5, q[2], [-5.9 + 0.1, 4.95, -5.4]));
  g.add(box(k, 1.9, 1.9, 1.5, wood, [-8.2, 0, -4.6]), k.tube(0.14, 0.14, 1.1, sheetM, [-8.2, 1.9, -4.6], 12), k.lathe([[0.95, 0], [0.5, 1.0], [0.48, 1.0]], k.mat(['#e89a4a', '#ffbf6a', '#ffd88f', '#ffeebf', '#ffffff'], { glow: 0.9 }), [-8.2, 2.75, -4.6], 30));
  for (const [bx, by, m] of [[-5.3, 0, 0], [-4.35, 0, 2], [-4.85, 0.9, 1]] as const) g.add(box(k, 0.88, 0.88, 0.88, q[m], [bx, by, -4.4], 0.08));
});
export default [keller, kueche, bad, unterbett, stube];
