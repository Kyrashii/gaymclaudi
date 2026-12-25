import { S, THREE, seeded, type Kit } from '@sprites';
import { bild, boden, dielen, fenster, haengelampe, kiste, lichterkette, platt, raum, rausch, rest, sack, stuhl, tapete, tuer, wand } from './moebel';
import { tanne } from './raeume-a.sprite';
import { PI, abs, cos, dreh, floor, hypot, kasten, seil, sin, type V } from './teile';

const eissee = raum('eissee', (k, g, v) => {
  const h1 = k.mat('#b9b4e0', platt), h2 = k.mat('#d9bfe2', platt), h3 = k.mat('#f3cfd6', platt), b1 = k.mat('#c5cdec', platt), b2 = k.mat('#dbe2f6', platt), wald = k.mat('#7f97b8', platt), w = k.mat('#f3f6ff'), blau = k.mat('#dbe5f7');
  // Evening sky, far hills with a row of tiny firs.
  wand(k, g, (x, y) => { const z = 3.4 + sin(x * 0.5 + 1) * 0.5; return y < 2.6 + sin(x * 0.8) * 0.25 ? b2 : y < z ? b1 : y < z + 0.75 * (1 - abs(rest(x, 0.62) - 0.31) / 0.31) * (0.5 + 0.5 * abs(sin(floor(x / 0.62) * 2.3))) ? wald : y < 5.6 + sin(x * 0.6) * 0.3 ? h3 : y < 7.2 + sin(x * 0.4 + 2) * 0.3 ? h2 : h1; }, -0.8, 9.6, -4.9);
  // Ice in the middle, snow around it.
  const e1 = k.mat('#a9d6ee', platt), e2 = k.mat('#bfe3f5', platt), e3 = k.mat('#e3f4fd', platt), s1 = k.mat('#eef2fd', platt), s2 = k.mat('#dfe8f8', platt), s3 = k.mat('#c6d6f0', platt);
  const ufer = (x: number, z: number) => hypot(x * 0.78 + 0.4, (z - 0.9) * 2.05) - 6.4 - sin(Math.atan2(z - 0.9, x) * 5) * 0.35;
  boden(k, g, (x, z) => { const u = ufer(x, z); if (u > 0.35) return rausch(x * 1.2, z * 1.6) > 0.5 ? s2 : s1; if (u > 0) return s3; const l = abs(sin(x * 0.8 - z * 1.7 + sin(z * 2) * 0.6)); return l > 0.985 || abs(hypot(x + 2.2, (z - 1.4) * 1.9) - 1.5) < 0.04 || abs(hypot(x - 1.2, (z - 1.5) * 1.9) - 1.7) < 0.04 ? e3 : rausch(x * 0.6 + 2, z * 1.1) > 0.35 ? e2 : e1; });
  tanne(k, g, [-8.6, 0, -2.8], 4.9); tanne(k, g, [-6.6, 0, -3.6], 3.7); tanne(k, g, [9.4, 0, -3.4], 5.2); tanne(k, g, [1.0, 0, -4.2], 2.6); tanne(k, g, [-1.0, 0, -4.4], 2.1);
  for (const [x, z, r] of [[-9, -1.4, 1.2], [-4.4, -3.2, 0.9], [2.6, -3.5, 0.8], [9.4, 0.4, 0.9]] as const) g.add(k.ball(r, w, [x, -0.05, z], [1.6, 0.5, 0.8]));
  // Olga's hut: cocoa on the counter, skates on hooks, a thick white roof.
  const holz = k.mat('#a8694c'), hell = k.mat('#c98a5a'), rot = k.mat('#d9535c'), creme = k.mat('#fff3dc'), dunkel = k.mat('#4a3340', platt), stahl = k.mat('#c5cad8');
  g.add(k.box(4.4, 3.9, 0.9, (_x, y) => (rest(y, 0.55) < 0.07 ? k.mat('#8a5440') : holz), [6.0, 1.95, -3.4]), k.box(3.2, 1.75, 0.1, dunkel, [6.0, 2.5, -2.93]), k.box(3.5, 0.18, 0.85, hell, [6.0, 1.55, -2.7]), k.box(3.2, 1.25, 0.12, (x) => (rest(x, 0.7) < 0.35 ? rot : creme), [6.0, 0.8, -2.86]));
  g.add(k.sdf(S.melt(0.25, S.box(0, 0, 0, 2.55, 0.18, 0.85, 0.15), S.egg(-1.1, 0.25, 0, 1.3, 0.35, 0.8), S.egg(1.0, 0.2, 0, 1.4, 0.32, 0.8)), (_x, y) => (y < -0.1 ? blau : w), [[-2.9, -0.4, -1.1], [2.9, 0.8, 1.1]], 0.08, [6.0, 4.05, -3.1]), ...Array.from({ length: 11 }, (_, i) => k.tube(0.01, 0.07, 0.25 + 0.3 * abs(sin(i * 2.1)), k.mat('#cfe6ff', { glow: 0.2 }), [3.75 + i * 0.45, 3.86 - 0.3 * abs(sin(i * 2.1)) - 0.2, -2.35], 6)));
  for (let i = 0; i < 3; i++) g.add(k.lathe([[0.13, 0], [0.17, 0.32], [0.15, 0.32]], k.mat(['#e8705a', '#8fc7e8', '#ffd06a'][i]), [5.0 + i * 0.45, 1.64, -2.6], 16), k.ball(0.12, creme, [5.0 + i * 0.45, 1.97, -2.6], [1, 0.45, 1]));
  g.add(k.lathe([[0.36, 0], [0.42, 0.5], [0.34, 0.6]], stahl, [6.9, 1.64, -2.65], 24), k.box(1.7, 0.5, 0.08, creme, [6.0, 4.95, -2.9]), k.lathe([[0.13, 0], [0.17, 0.26]], rot, [5.6, 4.82, -2.82], 14), k.box(0.6, 0.06, 0.05, k.mat('#8a5440', platt), [6.35, 5.03, -2.84]), k.box(0.42, 0.06, 0.05, k.mat('#8a5440', platt), [6.27, 4.87, -2.84]));
  for (let i = 0; i < 3; i++) { const x = 4.9 + i * 1.1; g.add(k.box(0.03, 0.4, 0.03, creme, [x, 3.1, -2.84]), k.sdf(S.melt(0.05, S.limb([0, 0.3, 0], [0, 0, 0], 0.11, 0.11), S.limb([0, 0, 0], [0.2, -0.04, 0], 0.11, 0.09)), k.mat(['#fff6ea', '#8fc7e8', '#f0a0b8'][i]), [[-0.2, -0.2, -0.2], [0.4, 0.5, 0.2]], 0.035, [x, 2.68, -2.8]), k.box(0.42, 0.04, 0.04, stahl, [x + 0.09, 2.5, -2.8])); }
  // Jetty with a lamp on the left, a sign, lights across the bay.
  const steg = k.mat('#a87a5c'), steg2 = k.mat('#8a6048'); for (let i = 0; i < 6; i++) g.add(k.box(0.5, 0.12, 1.5, i % 2 ? steg : k.mat('#b58868'), [-7.6 + i * 0.53, 0.42, -0.9])); for (const x of [-7.4, -5.1]) for (const z of [-1.5, -0.3]) g.add(k.tube(0.1, 0.1, 0.85, steg2, [x, 0, z], 10), k.ball(0.14, w, [x, 0.87, z], [1, 0.5, 1]));
  g.add(k.tube(0.09, 0.07, 3.3, k.mat('#4f5a6a'), [-4.6, 0, -2.2], 10), kasten(k, 0.55, 0.7, 0.55, k.mat('#ffe39a', { flat: true, glow: 1 }), [-4.6, 3.3, -2.2], 0.1, 0.07), k.ball(0.42, w, [-4.6, 4.1, -2.2], [1, 0.5, 1]));
  lichterkette(k, g, -4.6, 3.9, 3.8, 4.3, -2.6, 11, 1.0);
  g.add(k.tube(0.07, 0.07, 1.9, steg2, [-2.6, 0, -2.7], 8), dreh(k.box(1.7, 0.8, 0.1, hell, [-2.6, 1.9, -2.6]), 0, 0, 0.05), k.ball(0.85, w, [-2.6, 2.32, -2.6], [1, 0.13, 0.2]));
  // Snow bank and reeds in front.
  v.add(k.ball(2.0, w, [-8.6, -0.35, 4.1], [1.4, 0.55, 0.6]), k.ball(1.6, w, [9.0, -0.3, 4.2], [1.5, 0.5, 0.6])); for (let i = 0; i < 5; i++) v.add(dreh(k.tube(0.035, 0.03, 1.5 + (i % 3) * 0.3, k.mat('#b98a5a'), [-9.2 + i * 0.32, 0.3, 3.7], 6), 0, 0, 0.12 - i * 0.06), k.ball(0.1, k.mat('#8a5a44'), [-9.35 + i * 0.4, 1.85 + (i % 3) * 0.3, 3.7], [1, 2.4, 1]));
});

const postamt = raum('postamt', (k, g, v) => {
  wand(k, g, tapete(k, '#f3d58f', '#edc877', { muster: 'rauten', holz: '#4f7f8a', holz2: '#3f6a78' })); boden(k, g, dielen(k, '#c0875c', '#b37a52', '#8a5a42'));
  const holz = k.mat('#a8694c'), hell = k.mat('#d9a56a'), creme = k.mat('#fff3dc'), rot = k.mat('#d9535c'), gold = k.mat('#f0bd55'), eisen = k.mat('#4f5570'), eisen2 = k.mat('#6a7090'), r = seeded(12);
  // Pigeonholes full of letters.
  const F = ['#fff6e6', '#ffd9e0', '#cfe6f5', '#ffe9b0', '#d5ecc9'].map((c) => k.mat(c)), x0 = -1.9, dunkel = k.mat('#5a3c3a', platt);
  g.add(k.box(6.4, 4.7, 0.05, dunkel, [x0 + 2.9, 4.1, -3.9]));
  for (let i = 0; i <= 7; i++) g.add(k.box(0.12, 4.7, 0.6, holz, [x0 - 0.3 + (i * 6.4) / 7, 4.1, -3.62])); for (let j = 0; j <= 5; j++) g.add(k.box(6.5, 0.12, 0.6, holz, [x0 + 2.9, 1.78 + j * 0.93, -3.62])); g.add(k.box(6.9, 0.2, 0.8, hell, [x0 + 2.9, 6.55, -3.6]));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const n = floor(r() * 4), x = x0 + 0.16 + (i * 6.4) / 7, y = 1.84 + j * 0.93; for (let q = 0; q < n; q++) g.add(dreh(k.box(0.09, 0.42 + r() * 0.2, 0.4, F[floor(r() * 5)], [x - 0.22 + q * 0.17, y + 0.3, -3.5]), 0, 0, (r() - 0.5) * 0.5)); if (!n && r() < 0.6) g.add(k.box(0.5, 0.32, 0.35, k.mat('#d9a56a'), [x, y + 0.16, -3.5]), k.box(0.07, 0.34, 0.37, rot, [x, y + 0.16, -3.5])); }
  // Post horn over the shelf.
  const horn = k.group([1.0, 7.7, -3.7], k.torus(0.42, 0.09, gold, [0, 0, 0]), dreh(k.lathe([[0.08, 0], [0.12, 0.5], [0.4, 0.9]], gold, [0.3, -0.36, 0], 22), 0, 0, -1.5), seil(k, [[-0.35, 0.25, 0.1], [-0.6, -0.2, 0.1], [-0.4, -0.6, 0.1]], 0.05, rot)); g.add(horn);
  // The iron stove on the left, much too hot.
  g.add(k.lathe([[0.95, 0], [1.05, 0.2], [0.9, 0.35], [0.95, 1.9], [1.05, 2.05], [0.75, 2.25], [0.3, 2.35]], (_x, y) => (y > 1.85 && y < 2.08 ? eisen2 : eisen), [-5.1, 0.2, -2.6], 34), ...[-0.6, 0.6].map((x) => k.box(0.2, 0.35, 0.2, eisen, [-5.1 + x, 0.15, -2.1])), k.tube(0.26, 0.26, 8, eisen2, [-5.1, 2.4, -2.9], 18), k.torus(0.3, 0.07, eisen, [-5.1, 6.6, -2.65]), k.torus(0.3, 0.07, eisen, [-5.1, 4.3, -2.65]));
  g.add(k.box(0.95, 0.75, 0.1, eisen2, [-5.1, 1.35, -1.66]), k.box(0.74, 0.54, 0.05, k.mat('#ff9a3c', { flat: true, glow: 1 }), [-5.1, 1.35, -1.6]), k.ball(0.22, k.mat('#ffd76a', { flat: true, glow: 1 }), [-5.1, 1.25, -1.57], [1.2, 1, 0.1]), ...[-0.2, 0, 0.2].map((x) => k.box(0.05, 0.56, 0.04, eisen, [-5.1 + x, 1.35, -1.54])));
  g.add(tuer(k, -8.0, { farbe: '#d9a05a', glas: '#dfe9ff' }));
  // Window with snow, clock, map.
  g.add(fenster(k, 6.6, 3.4, 2.5, 2.7, { himmel: ['#cfd9f3', '#b9c6ea'], vorhang: '#4f9a9a' }), k.ball(1.3, k.mat('#f3f6ff'), [6.6, 3.45, -3.6], [1, 0.16, 0.2]));
  g.add(dreh(k.tube(0.6, 0.6, 0.14, creme, [3.95 + 0.3, 7.6, -3.85], 30), PI / 2), k.torus(0.62, 0.08, holz, [4.25, 7.6, -3.7]), k.box(0.06, 0.4, 0.05, eisen, [4.25, 7.75, -3.66]), k.box(0.3, 0.06, 0.05, eisen, [4.38, 7.6, -3.66]));
  g.add(bild(k, -3.2, 5.7, 1.4, 1.1, (x, y) => (sin(x * 9 + sin(y * 7)) * cos(y * 8 + 1) > 0.2 ? k.mat('#9fc98a', platt) : k.mat('#a8d4e6', platt)), '#a8694c'));
  // A mountain of parcels on the right, sacks, a cart.
  const P = ['#d9a56a', '#c98a5a', '#e0b98a', '#8fb8c9', '#d98a9a'], B = ['#e0556a', '#4f9a9a', '#fff3dc', '#f0bd55'];
  const paket = (q: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, i: number) => q.add(k.box(w, h, d, k.mat(P[i % 5]), [x, y + h / 2, z]), k.box(0.13, h + 0.03, d + 0.03, k.mat(B[i % 4]), [x, y + h / 2, z]), k.box(w + 0.03, 0.05, 0.13, k.mat(B[i % 4]), [x, y + h, z]), k.ball(0.13, k.mat(B[i % 4]), [x - 0.12, y + h + 0.06, z], [1.3, 0.7, 0.8]), k.ball(0.13, k.mat(B[i % 4]), [x + 0.12, y + h + 0.06, z], [1.3, 0.7, 0.8]));
  ([[5.2, 0, -2.6, 1.5, 1.1, 1.1, 0], [6.8, 0, -2.6, 1.4, 1.3, 1.1, 1], [8.4, 0, -2.6, 1.6, 1.2, 1.2, 3], [6.0, 1.15, -2.7, 1.3, 0.9, 1.0, 4], [7.6, 1.3, -2.7, 1.5, 1.0, 1.0, 2], [9.1, 1.2, -2.8, 1.0, 1.3, 0.9, 0], [8.9, 0, -1.2, 1.3, 0.8, 0.9, 4]] as [number, number, number, number, number, number, number][]).forEach((p) => paket(g, ...p));
  g.add(sack(k, -6.9, -2.9, '#d9c08a', 1.1), sack(k, 3.6, -3.0, '#d9c08a', 1.0), k.box(0.5, 0.3, 0.04, k.mat('#4f7f8a', platt), [3.6, 0.6, -2.52]), haengelampe(k, -2.4, 8.0, -1.0, '#4f9a9a'), haengelampe(k, 5.0, 8.0, -1.0, '#4f9a9a'), stuhl(k, 8.3, 0.4, holz, rot, -0.5));
  // Counter in front with scales, stamps and a bell.
  const t = k.group([-1.4, 0, 2.8], kasten(k, 6.2, 1.2, 1.0, (x, _y, z) => (z > 0.42 && rest(x, 1.5) < 0.09 ? k.mat('#3f6a78') : k.mat('#4f7f8a')), [0, 0, 0], 0.06, 0.1), kasten(k, 6.5, 0.2, 1.3, hell, [0, 1.18, 0], 0.08, 0.08)); v.add(t, k.cookie([[-0.4, -0.25], [0.4, -0.25], [0.4, 0.25], [-0.4, 0.25]], 0.05, creme, [-1.4, 0.68, 3.36], 0.01), dreh(k.box(0.5, 0.05, 0.04, rot, [-1.4, 0.62, 3.42]), 0, 0, 0.6), dreh(k.box(0.5, 0.05, 0.04, rot, [-1.4, 0.62, 3.42]), 0, 0, -0.6));
  v.add(k.box(0.8, 0.14, 0.5, eisen2, [-3.7, 1.45, 2.8]), k.tube(0.05, 0.05, 0.5, eisen2, [-3.7, 1.5, 2.8], 8), k.lathe([[0.1, 0], [0.45, 0.1], [0.5, 0.18]], gold, [-3.7, 1.98, 2.8], 26), k.ball(0.18, gold, [1.2, 1.45, 3.0], [1, 0.75, 1]), k.ball(0.05, eisen, [1.2, 1.63, 3.0]), k.box(0.55, 0.12, 0.35, k.mat('#5b3f66'), [0.4, 1.45, 2.8]), k.tube(0.08, 0.13, 0.4, holz, [-0.3, 1.39, 2.9], 12)); void kiste;
});
export default [eissee, postamt];
