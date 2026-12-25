import { S, THREE, seeded, type Kit } from '@sprites';
import { bild, blaetter, boden, buecher, dielen, fenster, haengelampe, kacheln, kiste, lichterkette, pflanze, pflaster, platt, raum, rausch, regal, rest, sack, stuhl, tapete, teppich, theke, tisch, tuer, wand } from './moebel';
import { PI, abs, cos, dreh, floor, hypot, kasten, seil, sin, type V } from './teile';

/** Pumpkin with ribs. */
export const kuerbis = (k: Kit, at: V, r = 0.45, c = '#f0913a') => k.group(at, k.sdf((x, y, z) => { const a = Math.atan2(z, x); return S.egg(0, r * 0.8, 0, r * (1 + 0.07 * cos(a * 8)), r * 0.8, r * (1 + 0.07 * cos(a * 8)))(x, y, z); }, k.mat(c), [[-r * 1.3, -0.1, -r * 1.3], [r * 1.3, r * 2, r * 1.3]], 0.05), dreh(k.tube(r * 0.16, r * 0.1, r * 0.5, k.mat('#6d8a45'), [0, r * 1.5, 0], 8), 0, 0, -0.3));
export const brot = (k: Kit, at: V, l = 0.42, c = '#d9964a') => k.sdf(S.egg(0, 0, 0, l, 0.17, 0.2), (x, y) => (y > 0.06 && abs(rest(x * 5 + y * 2, 1) - 0.5) < 0.17 ? k.mat('#f3cf90') : k.mat(c)), [[-l - 0.1, -0.25, -0.3], [l + 0.1, 0.25, 0.3]], 0.04, at);
const kuchen = (k: Kit, at: V, a: string, b: string, r = 0.4) => k.group(at, k.lathe([[0, 0], [r, 0.02], [r * 1.02, r], [r * 0.9, r * 1.15], [0, r * 1.15]], (x, y, z) => (y > r * 0.8 - 0.09 * abs(sin(Math.atan2(z, x) * 4)) ? k.mat(b) : k.mat(a)), [0, 0, 0], 32), k.ball(0.09, k.mat('#e0405a', { weight: 1.6 }), [0, r * 1.25, 0]));

const baeckerei = raum('baeckerei', (k, g, v) => {
  wand(k, g, tapete(k, '#f7d2b4', '#f3bfa0', { muster: 'punkte', holz: '#8fb8ac', holz2: '#74a094' })); boden(k, g, kacheln(k, '#e9c7a0', '#d59f80', '#c08c70'));
  const holz = k.mat('#b57a4e'), hell = k.mat('#f3d9ae'), dunkel = k.mat('#5b3a3c', platt), weiss = k.mat('#fff8ec');
  // Door and stairs on the left, window with the morning, oven, shelves.
  g.add(tuer(k, -7.6, { farbe: '#d9806a', glas: '#ffe9b8' }));
  g.add(fenster(k, -4.4, 3.5, 2.3, 2.4, { himmel: ['#ffe2ae', '#f9b98c'], vorhang: '#e8798a' }));
  const ziegel = [k.mat('#c97a62', platt), k.mat('#b96a58', platt)], fuge = k.mat('#8f5148', platt);
  g.add(kasten(k, 3.9, 5.2, 1.1, (x, y, z) => { if (z < 0.4) return ziegel[0]; const r = floor(y / 0.4), u = x / 0.8 + rest(r, 2) * 0.5; return rest(y, 0.4) < 0.06 || rest(u, 1) < 0.07 ? fuge : ziegel[rest(floor(u) + r, 2)]; }, [-0.4, 0, -3.6], 0.05, 0.05), kasten(k, 2.4, 4.6, 0.8, ziegel[1], [-0.4, 5.1, -3.7], 0.05, 0.1), k.box(4.3, 0.28, 1.4, holz, [-0.4, 4.05, -3.5]));
  const ofen = k.sdf(S.cut(S.box(0, 0, 0, 1.2, 1.05, 0.12), S.melt(0.1, S.ball(0, 0, 0, 0.75), S.box(0, -0.4, 0, 0.75, 0.4, 0.5))), k.mat('#8d6a62'), [[-1.4, -1.2, -0.3], [1.4, 1.2, 0.3]], 0.05, [-0.4, 2.1, -2.98]);
  g.add(ofen, k.box(1.7, 1.6, 0.05, k.mat('#ff9a3c', { flat: true, glow: 0.9 }), [-0.4, 2.0, -3.02]), k.ball(0.45, k.mat('#ffd76a', { flat: true, glow: 1 }), [-0.4, 1.6, -2.98], [1.2, 1, 0.1]), brot(k, [-0.75, 1.75, -2.85], 0.34), brot(k, [0.05, 1.75, -2.85], 0.34));
  for (const [x, c] of [[-1.7, '#f0c878'], [-1.1, '#8fc0b8'], [0.6, '#e08a8a'], [1.2, '#f0c878']] as const) g.add(k.lathe([[0.24, 0], [0.3, 0.45], [0.2, 0.6], [0.22, 0.68]], k.mat(c), [x, 4.2, -3.3], 20));
  g.add(regal(k, 3.9, -3.6, 3.2, 5.6, 4, '#b57a4e', (q, r, y) => { for (let i = 0; i < 4; i++) { const x = -1.15 + i * 0.77; if (r === 0) q.add(k.lathe([[0.2, 0], [0.32, 0.5], [0.24, 0.8]], k.mat(['#e8d2a8', '#f3e3c4'][i % 2]), [x, y, 0.05], 18)); else if (r === 3) q.add(kuchen(k, [x, y, 0.05], ['#f6d59a', '#a9643a', '#ffd9e2', '#f6d59a'][i], ['#f58fb0', '#fff6ee', '#c9608f', '#8fd3b0'][i], 0.28)); else q.add(brot(k, [x, y + 0.18, 0.05], 0.34, ['#d9964a', '#c07a3a', '#e5ad62'][(i + r) % 3])); } }));
  // Stairs up to the flat on the right.
  for (let i = 0; i < 7; i++) g.add(k.box(1.9, 0.5 + i * 0.5, 0.62, i % 2 ? holz : k.mat('#a56c46'), [7.4, (0.5 + i * 0.5) / 2, -1.2 - i * 0.45]));
  g.add(seil(k, [[6.45, 2, -0.9], [6.45, 3.6, -2.4], [6.45, 5, -3.7]], 0.08, holz), ...[0, 1, 2, 3].map((i) => k.tube(0.05, 0.05, 1.5, hell, [6.45, 0.5 + i * 1.05, -0.95 - i * 0.92], 8)), k.box(2.6, 9, 0.1, dunkel, [7.9, 7.8, -3.93]));
  g.add(bild(k, 6.0, 5.9, 0.9, 1.1, (x, y) => (hypot(x, y - 0.05) < 0.3 ? k.mat('#ffe08a', platt) : k.mat('#4a5a94', platt)), '#d9a55a'));
  g.add(haengelampe(k, -4.4, 8.2, -1.2, '#e8705a'), haengelampe(k, 3.4, 8.2, -1.2, '#e8705a'));
  for (const [x, z] of [[9.0, 1.2], [8.7, 2.6]] as const) g.add(sack(k, x, z, '#ecd6ae', 0.95)); g.add(k.box(0.5, 0.32, 0.03, k.mat('#c9626a', platt), [8.72, 0.55, 3.05]));
  for (let i = 0; i < 26; i++) { const r = rausch(i, 3) * 2; g.add(k.ball(0.09, weiss, [3 + sin(i * 7) * 2.4, 0.02, 1.6 + r * 0.6], [1.4, 0.12, 0.8])); }
  // The long table in front, on which the cake waits.
  const t = theke(k, -0.6, 2.75, 7.2, 1.35, 1.2, (x, y, z) => (z > 0.5 && rest(x, 1.2) < 0.08 ? k.mat('#6f9a90') : k.mat('#8fb8ac')), k.mat('#e8c08a')); v.add(t);
  v.add(k.lathe([[0.3, 0], [0.55, 0.35], [0.58, 0.38], [0.5, 0.36]], k.mat('#7fb7c9'), [-3.5, 1.4, 2.7], 26), k.ball(0.42, weiss, [-3.5, 1.72, 2.7], [1, 0.5, 1]), dreh(k.tube(0.11, 0.11, 1.1, hell, [-2.7, 1.52, 2.95], 14), 0, 0.35, -PI / 2), brot(k, [2.4, 1.56, 2.6]), brot(k, [2.0, 1.56, 3.0], 0.36), k.lathe([[0.16, 0], [0.2, 0.5], [0.12, 0.7]], k.mat('#fff3dc'), [1.4, 1.4, 2.5], 16));
});

const himmelHaus = (k: Kit, g: THREE.Group, x: number, w: number, h: number, c: string, dach: string, seed: number, schnee = false) => {
  const r = seeded(seed), m = k.mat(c), balken = k.mat('#8a5a4a'), d1 = k.mat(dach), weiss = k.mat('#f3f6ff'), blau = k.mat('#dbe5f7');
  g.add(k.box(w, h, 0.6, m, [x, h / 2, -4.2]));
  const p: [number, number][] = [[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, w * 0.62]];
  g.add(k.cookie(p, 0.8, (px, y) => (schnee && y > 0.24 + 0.12 * sin(px * 5 + seed) ? (rest(y + px * 0.2, 0.9) < 0.12 ? blau : weiss) : rest(y, 0.4) < 0.08 ? k.mat('#7a4450') : d1), [x, h, -4.1], 0.03));
  if (schnee) for (let i = 0; i < 9; i++) g.add(k.tube(0.01, 0.06, 0.18 + 0.22 * abs(sin(i * 2.3 + seed)), k.mat('#cfe6ff', { glow: 0.2 }), [x - w / 2 + (i * w) / 8, h - 0.2 - 0.2 * abs(sin(i * 2.3 + seed)), -3.72], 6));
  for (const y of [h * 0.52, h]) g.add(k.box(w + 0.1, 0.16, 0.7, balken, [x, y, -4.18])); for (const s of [-1, 1]) g.add(k.box(0.16, h, 0.7, balken, [x + s * (w / 2 - 0.05), h / 2, -4.18]));
  for (const s of [-1, 1]) if (w > 3) g.add(dreh(k.box(0.13, h * 0.5, 0.66, balken, [x + s * w * 0.36, h * 0.76, -4.17]), 0, 0, s * 0.35));
  const an = r() < 0.75; g.add(fenster(k, x, h * 0.6, 0.95, 1.1, { himmel: an ? ['#ffe6a0', '#ffc96a'] : ['#8fb0c8', '#7a9ab8'], glow: an ? 0.8 : 0.2, z: -3.88, rahmen: '#f3e2cc' })); g.add(k.box(1.3, 0.25, 0.3, k.mat('#b0603f'), [x, h * 0.6 - 0.2, -3.6]), ...[-0.4, 0, 0.4].map((q, i) => k.ball(0.17, schnee ? weiss : k.mat(['#f58fb0', '#ffd35e', '#e8604c'][(i + seed) % 3]), [x + q, h * 0.6 + 0.02, -3.55])));
};
/** Fir tree with snow on its branches; the big one wears lights. */
export const tanne = (k: Kit, g: THREE.Group, at: V, h: number, licht = false) => {
  const gr = k.mat('#3f8068'), g2 = k.mat('#2f6a5a'), w = k.mat('#f3f6ff'), n = Math.max(3, Math.round(h * 0.95)), t = k.group(at); t.add(k.tube(h * 0.05, h * 0.05, h * 0.16, k.mat('#7a5448'), [0, 0, 0], 10));
  const R = (i: number) => h * 0.3 * (1 - i / n) + h * 0.06, y0 = (i: number) => h * (0.1 + (0.82 * i) / n), H = (h * 1.5) / n;
  for (let i = 0; i < n; i++) t.add(k.lathe([[R(i), 0], [R(i) * 0.55, H * 0.42], [0.02, H * 0.86]], (x, y, z) => { const a = Math.atan2(z, x), q = y / H; return q > 0.2 + 0.16 * abs(sin(a * 4 + i)) && q < 0.42 + 0.1 * sin(a * 5 + i * 2) ? w : rest(a * 5 + q * 6, 1) < 0.3 ? g2 : gr; }, [0, y0(i), 0], 40));
  if (licht) { const f = ['#ffd66a', '#ff8f7a', '#8fd8f0', '#ffb0d0'].map((c) => k.mat(c, { flat: true, glow: 1, weight: 1.6 })); for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const a = 0.2 + (j / 6) * 2.75 + (i % 2) * 0.2; t.add(k.ball(0.13, f[(i + j) % 4], [cos(a) * R(i) * 0.93, y0(i) + 0.08 + 0.08 * sin(j * 2), sin(a) * R(i) * 0.93])); } }
  g.add(t);
};
/** The square, in autumn or under snow. In winter the big tree stands where the fountain was. */
const markt = (winter: boolean) => (k: Kit, g: THREE.Group, v: THREE.Group) => {
  const h1 = k.mat(winter ? '#c9d3f0' : '#ffd9b0', platt), h2 = k.mat(winter ? '#e6d3ea' : '#ffc9a4', platt), wo = k.mat(winter ? '#eef0fb' : '#ffe9cc', platt), weiss = k.mat('#f3f6ff'), blau = k.mat('#dbe5f7');
  wand(k, g, (x, y) => (sin(x * 0.7 + 1) * 0.6 + sin(x * 1.9) * 0.2 + 8 > y && sin(x * 0.7 + 1) * 0.6 + 7.2 < y + sin(x * 2.4) * 0.3 ? wo : y < 6 ? h2 : h1), -0.6, 9.6, -4.9);
  const stein = pflaster(k, '#c9a89c', '#bd9a92', '#d4b6a4', '#a07f80'), s1 = k.mat('#eef2fd', platt), s2 = k.mat('#dfe8f8', platt), s3 = k.mat('#cfdcf2', platt);
  boden(k, g, !winter ? stein : (x, z) => { const t = rausch(x * 0.55 + 3, z * 0.9 + 1); return t > 0.93 && z > -2 ? stein(x, z) : t > 0.8 && z > -2 ? s3 : rausch(x * 1.3, z * 1.6 + 4) > 0.45 ? s2 : s1; });
  himmelHaus(k, g, -8.3, 3.8, 4.6, '#f3d9b0', '#c9605a', 3, winter); himmelHaus(k, g, -4.2, 3.7, 5.3, '#e8b0a0', '#8a5f7a', 4, winter); himmelHaus(k, g, 4.4, 3.8, 5.0, '#b9cfae', '#c9605a', 5, winter); himmelHaus(k, g, 8.5, 3.9, 4.4, '#e9c08a', '#6f7fa8', 7, winter);
  g.add(tuer(k, -4.2, { farbe: '#d9806a', glas: '#ffe9b8', w: 1.3, h: 2.35, z: -3.85 }), tuer(k, 4.4, { farbe: '#5f8fa8', glas: '#ffe9b8', w: 1.3, h: 2.35, z: -3.85 }), tuer(k, 8.5, { farbe: '#7a9f6a', w: 1.2, h: 2.1, z: -3.85 }), tuer(k, -8.3, { farbe: '#8a6fa8', w: 1.2, h: 2.2, z: -3.85 }));
  // Striped awning of the bakery with a pretzel.
  for (let i = 0; i < 8; i++) g.add(dreh(k.box(0.42, 0.08, 1.0, (_x, _y, z) => (winter && z < 0.12 + 0.1 * sin(i * 2) ? weiss : k.mat(i % 2 ? '#fff3e2' : '#e8705a')), [-5.65 + i * 0.42, 2.75, -3.35]), 0.5));
  g.add(k.torus(0.3, 0.1, k.mat('#c98142'), [-2.6, 3.9, -3.5]), k.box(0.9, 0.06, 0.06, k.mat('#5b4350'), [-2.8, 4.3, -3.6]));
  // Town hall clock tower.
  g.add(k.box(3.1, 7.4, 0.7, k.mat('#e6cfc0'), [0.1, 3.7, -4.5]), k.cookie([[-1.85, 0], [1.85, 0], [0, 2.2]], 0.8, winter ? (px, y) => (y > 0.3 + 0.14 * sin(px * 5) ? weiss : k.mat('#7a5f8a')) : k.mat('#7a5f8a'), [0.1, 7.3, -4.45], 0.04), dreh(k.tube(0.85, 0.85, 0.12, k.mat('#fff8e6', { glow: 0.25 }), [0.1, 6.1, -4.14], 32), PI / 2), k.torus(0.88, 0.09, k.mat('#d9a55a'), [0.1, 6.1, -4.0]), k.box(0.07, 0.6, 0.05, k.mat('#4a3548', platt), [0.1, 6.35, -3.95]), k.box(0.42, 0.07, 0.05, k.mat('#4a3548', platt), [0.28, 6.1, -3.95]), tuer(k, 0.1, { farbe: '#a8604a', w: 1.7, h: 2.9, z: -4.1 }));
  for (const x of [-0.9, 1.1]) g.add(fenster(k, x, 3.7, 0.6, 1.1, { himmel: ['#ffe6a0', '#ffc96a'], glow: 0.7, z: -4.1 }));
  // Fountain with a stone fish.
  if (winter) tanne(k, g, [2.0, 0, -1.5], 6.3, true); else {
  const st = k.mat('#b9b4c4'), st2 = k.mat('#9d97ae'), wa = k.mat('#8fd3e6', { soft: true, glow: 0.15 });
  g.add(k.lathe([[2.0, 0], [2.05, 0.75], [1.9, 0.85], [1.75, 0.8], [1.7, 0.4]], (x, _y, z) => (rest(Math.atan2(z, x) * 3, 1) < 0.1 ? st2 : st), [0.2, 0, -0.9], 48), k.tube(1.72, 1.72, 0.05, wa, [0.2, 0.6, -0.9], 40), k.lathe([[0.4, 0], [0.25, 1.1], [0.9, 1.6], [0.95, 1.7], [0.5, 1.65]], st, [0.2, 0.5, -0.9], 30), k.tube(0.8, 0.8, 0.04, wa, [0.2, 2.1, -0.9], 30), k.sdf(S.melt(0.12, S.egg(0, 0.4, 0, 0.3, 0.42, 0.24), S.limb([0, 0.7, 0], [0.3, 1.1, 0], 0.13, 0.05), S.limb([0, 0.7, 0], [-0.25, 1.15, 0], 0.13, 0.05)), st2, [[-0.6, -0.1, -0.4], [0.6, 1.3, 0.4]], 0.05, [0.2, 2.1, -0.9]));
  for (const s of [-1, 1]) g.add(seil(k, [[0.2 + s * 0.3, 2.5, -0.7], [0.2 + s * 0.9, 2.7, -0.6], [0.2 + s * 1.3, 0.7, -0.5]], 0.05, wa));
  }
  // Lamps, tree, bench, pumpkins.
  for (const x of [-6.6, 6.7]) g.add(k.tube(0.1, 0.07, 3.5, k.mat('#4f5a6a'), [x, 0, -1.6], 10), k.tube(0.22, 0.12, 0.3, k.mat('#4f5a6a'), [x, 0, -1.6], 10), kasten(k, 0.6, 0.75, 0.6, k.mat('#ffe39a', { flat: true, glow: 1 }), [x, 3.5, -1.6], 0.1, 0.07), dreh(k.tube(0.5, 0.05, 0.4, k.mat('#4f5a6a'), [x, 4.22, -1.6], 6), 0));
  lichterkette(k, g, -6.6, 4.2, 0.2, 5.2, -1.9, 9); lichterkette(k, g, 0.2, 5.2, 6.7, 4.2, -1.9, 9);
  const bank = k.mat('#b0744e'); g.add(k.box(2.5, 0.12, 0.7, bank, [-4.4, 0.75, -1.2]), k.box(2.5, 0.35, 0.1, bank, [-4.4, 1.35, -1.55]), ...[-1, 1].map((s) => k.box(0.14, 0.75, 0.6, k.mat('#4f5a6a'), [-4.4 + s, 0.37, -1.2])));
  if (winter) { for (const [x, z, r] of [[-7.9, -1.8, 0.9], [5.4, -2.4, 0.8], [-2.2, -2.6, 0.7], [9.2, -1.6, 0.9]] as const) g.add(k.ball(r, weiss, [x, 0, z], [1.5, 0.55, 0.8])); g.add(k.ball(1.2, weiss, [-4.4, 0.86, -1.2], [1, 0.12, 0.28]), k.ball(1.2, weiss, [-4.4, 1.55, -1.55], [1, 0.1, 0.08])); for (const x of [-6.6, 6.7]) g.add(k.ball(0.42, weiss, [x, 4.5, -1.6], [1, 0.45, 1])); }
  else g.add(kuerbis(k, [3.3, 0, -1.6], 0.5), kuerbis(k, [4.1, 0, -1.2], 0.38, '#f5b04a'), kuerbis(k, [2.9, 0, -2.4], 0.34, '#e8783a'));
  const stamm = k.mat('#8a5f4e'); v.add(k.sdf(S.melt(0.2, S.limb([0, 0, 0], [0.1, 3, 0], 0.42, 0.28), S.limb([0.1, 3, 0], [-0.9, 5, 0], 0.26, 0.12), S.limb([0.1, 3, 0], [0.9, 5, 0], 0.24, 0.12)), stamm, [[-1.6, -0.1, -0.7], [1.6, 5.4, 0.7]], 0.09, [9.1, 0, 2.2]));
  const laub = (winter ? ['#eef2fd', '#dbe5f7', '#f8faff'] : ['#e8893a', '#f0a94a', '#d9603f']).map((c) => k.mat(c)); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt(i / 13) * 1.7; v.add(k.ball(0.85, laub[i % 3], [9.1 + cos(a) * q, 6 + sin(a) * q * 0.75, 2.2 + cos(i) * 0.4], [1, 0.85, 0.8])); }
  if (!winter) blaetter(k, g, 46, 9, ['#e8893a', '#f0b04a', '#c9553f', '#d98a5a'], -9.4, 9.4, -3, 4.6);
};
const marktplatz = raum('marktplatz', markt(false)), wintermarkt = raum('wintermarkt', markt(true));

const waschsalon = raum('waschsalon', (k, g, v) => {
  wand(k, g, tapete(k, '#a9dfe0', '#94d0d6', { muster: 'punkte', holz: '#f6f0e4', holz2: '#7fc0c4', hoch: 3.0 })); boden(k, g, kacheln(k, '#f3ead9', '#8fc4c9', '#79aab4', 0.95));
  const weiss = k.mat('#fdf8f2'), grau = k.mat('#c5c0d4'), chrom = k.mat('#a5a3bd');
  const farb = ['#f58fa0', '#ffd06a', '#8fc7e8', '#a9d99a'];
  // Four washing machines, one of them running.
  for (let i = 0; i < 4; i++) { const x = -6.9 + i * 2.35, c = k.mat(farb[i]); g.add(kasten(k, 2.1, 2.6, 1.5, weiss, [x, 0, -3.0], 0.14, 0.08), k.box(2.0, 0.42, 0.06, c, [x, 2.25, -2.22]), dreh(k.tube(0.72, 0.72, 0.12, c, [x, 1.1, -2.24], 32), PI / 2), dreh(k.tube(0.55, 0.55, 0.05, k.mat(i === 2 ? '#7fc4f0' : '#5a5f86', { soft: true, glow: i === 2 ? 0.3 : 0.05 }), [x, 1.1, -2.1], 30), PI / 2), k.ball(0.1, k.mat('#fff3b0', { flat: true, glow: 0.9 }), [x + 0.7, 2.25, -2.15]), k.ball(0.13, chrom, [x - 0.65, 2.25, -2.15])); if (i === 2) for (let b = 0; b < 6; b++) g.add(k.ball(0.1 + (b % 3) * 0.05, weiss, [x + cos(b * 2) * 0.32, 1.05 + sin(b * 3) * 0.28, -2.03], [1, 1, 0.3])); }
  g.add(k.box(9.8, 0.16, 1.7, k.mat('#e8c08a'), [-3.4, 2.72, -3.0]));
  for (let i = 0; i < 3; i++) g.add(kasten(k, 0.85, 0.32, 0.8, k.mat(farb[(i + 1) % 4]), [-7.3 + i * 0.12, 2.8 + i * 0.32, -3], 0.12, 0.08)); g.add(k.lathe([[0.3, 0], [0.36, 0.6], [0.14, 0.85], [0.14, 1.0]], k.mat('#8a6fc4'), [-5.4, 2.8, -3], 20), kasten(k, 0.7, 1.0, 0.45, k.mat('#f5a04a'), [-4.4, 2.8, -3], 0.05, 0.08), k.ball(0.22, k.mat('#fff6e2', platt), [-4.4, 3.35, -2.76], [1, 1, 0.1]), pflanze(k, 0.6, 2.8, -3.0, { topf: '#e8705a', h: 0.8 }));
  // Round window, washing line, and a fan on the wall to the right.
  g.add(dreh(k.tube(1.15, 1.15, 0.08, k.mat('#ffe3b0', { ...platt, glow: 0.6 }), [-3.3, 6.2, -3.95], 40), PI / 2), k.torus(1.18, 0.14, weiss, [-3.3, 6.2, -3.85]), k.box(0.1, 2.2, 0.1, weiss, [-3.3, 6.2, -3.82]), k.box(2.2, 0.1, 0.1, weiss, [-3.3, 6.2, -3.82]));
  g.add(seil(k, [[-9.6, 8.0, -2.4], [-5, 7.3, -2.4], [0, 7.3, -2.4], [4, 8.2, -2.4]], 0.035, k.mat('#6f6a8a', platt), 60));
  const socke = (x: number, y: number, c: string, c2: string) => { const a = k.mat(c), b = k.mat(c2); g.add(k.cookie([[-0.2, 0], [0.2, 0], [0.2, -0.72], [0.55, -0.95], [0.48, -1.2], [0, -1.18], [-0.2, -0.95]], 0.08, (_x, py) => (py > -0.2 || rest(py, 0.3) < 0.12 ? b : a), [x, y, -2.35], 0.04), k.box(0.09, 0.26, 0.12, k.mat('#e8c08a'), [x, y + 0.03, -2.3])); };
  socke(-8.4, 7.72, '#e8705a', '#fff3dc'); socke(-7.2, 7.5, '#6fb0a0', '#ffe08a'); socke(-5.9, 7.36, '#8a6fc4', '#f5c0d8'); socke(-1.2, 7.28, '#f0a94a', '#c9553f'); socke(0.1, 7.32, '#5f8fc8', '#fff3dc'); socke(1.3, 7.5, '#e87f9f', '#a9d99a');
  const vent = k.group([4.2, 6.1, -3.6], k.torus(0.85, 0.07, chrom), dreh(k.tube(0.2, 0.2, 0.3, grau, [0, 0, 0], 16), PI / 2), ...[0, 1, 2, 3].map((i) => { const b = k.ball(0.34, k.mat('#8fc7e8'), [cos(i * PI / 2 + 0.4) * 0.45, sin(i * PI / 2 + 0.4) * 0.45, 0.05], [1, 1, 0.15]); return b; })); g.add(vent, k.box(0.5, 0.9, 0.3, weiss, [4.2, 4.6, -3.8]), k.ball(0.14, k.mat('#e8705a'), [4.2, 4.7, -3.6]), k.box(0.08, 0.6, 0.08, chrom, [4.2, 5.2, -3.8]));
  // Counter with till at the far right, basket stand in the middle right.
  g.add(theke(k, 7.8, -1.6, 3.0, 1.9, 1.2, (x, y) => (rest(y, 0.5) < 0.08 ? k.mat('#d9905a') : k.mat('#f0b070')), weiss)); g.add(kasten(k, 1.0, 0.7, 0.8, k.mat('#e8705a'), [8.3, 1.92, -1.6], 0.1, 0.08), k.box(0.8, 0.35, 0.05, k.mat('#3a4560', platt), [8.3, 2.75, -1.5]), k.ball(0.22, k.mat('#ffcf4a'), [7.0, 2.0, -1.5], [1, 0.7, 1]));
  g.add(regal(k, 7.8, -3.6, 3.0, 5.2, 4, '#e8c08a', (q, r, y) => { if (r < 1) return; for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + ((i + r) % 2); j++) q.add(kasten(k, 0.8, 0.24, 0.5, k.mat(farb[(i + j + r) % 4]), [-0.95 + i * 0.95, y + j * 0.24, 0], 0.09, 0.08)); }));
  g.add(k.box(1.7, 0.12, 0.9, k.mat('#c98a5a'), [4.2, 1.3, -2.6]), ...[-0.7, 0.7].map((q) => k.box(0.1, 1.3, 0.7, k.mat('#c98a5a'), [4.2 + q, 0.65, -2.6])));
  // Laundry cart in front.
  const korb = k.mat('#d9a86a'), korb2 = k.mat('#b98448'); v.add(k.lathe([[0.95, 0.35], [1.2, 1.5], [1.28, 1.52]], (x, y, z) => ((floor(y * 6) + floor(Math.atan2(z, x) * 6)) & 1 ? korb : korb2), [-7.6, 0, 2.9], 70), ...[0, 1, 2, 3, 4].map((i) => k.ball(0.62, k.mat(farb[i % 4]), [-7.6 + cos(i * 1.4) * 0.5, 1.5 + (i % 2) * 0.18, 2.9 + sin(i * 1.4) * 0.35], [1, 0.6, 0.8])), ...[-0.7, 0.7].map((q) => dreh(k.tube(0.2, 0.2, 0.12, chrom, [-7.6 + q, 0.2, 3.5], 14), PI / 2)));
  for (let i = 0; i < 9; i++) g.add(k.ball(0.13 + (i % 3) * 0.07, k.mat('#ffffff', { glow: 0.2 }), [-2.6 + sin(i * 5) * 0.9, 0.08, -1.7 + cos(i * 3) * 0.35], [1, 0.7, 1]));
});

const garten = raum('garten', (k, g, v) => {
  const h1 = k.mat('#cfe6dc', platt), h2 = k.mat('#ffe9c0', platt), wald = k.mat('#8fb48f', platt), wald2 = k.mat('#a8c49a', platt), weiss = k.mat('#fff8ea', platt), wolke = (x: number, y: number) => [[-7, 8.3, 1], [1.5, 8.6, 1.3], [8, 8, 0.8]].some(([a, b, s]) => y > b - 0.35 * s && [[-0.9, 0, 0.45], [-0.2, 0.25, 0.65], [0.6, 0.05, 0.5]].some(([u, v, r]) => hypot((x - a - u * s * 1.3) * 0.8, y - b - v * s) < r * s));
  wand(k, g, (x, y) => (wolke(x, y) ? weiss : y < 4.2 + sin(x * 1.3) * 0.5 + abs(sin(x * 3.1)) * 0.4 ? wald : y < 5.4 + sin(x * 0.8 + 2) * 0.6 + abs(sin(x * 2.3)) * 0.4 ? wald2 : y < 7 ? h2 : h1), -0.6, 9.6, -4.9);
  const gr = [k.mat('#9cc46a', platt), k.mat('#8fb860', platt)], weg = k.mat('#e3c498', platt), weg2 = k.mat('#d4b084', platt); boden(k, g, (x, z) => (abs(z - 1.6 - sin(x * 0.6) * 0.4) < 0.9 ? (rausch(x * 2, z * 2) > 0.6 ? weg2 : weg) : gr[rausch(x * 1.7, z * 2.1) > 0.2 ? 0 : 1]));
  // Glass house on the left.
  const rahmen = k.mat('#f3efe2'), glas = k.mat('#bfe6dc', { ...platt, glow: 0.25 }), glas2 = k.mat('#a8d8cc', { ...platt, glow: 0.2 });
  g.add(k.geo(new THREE.PlaneGeometry(6.4, 4.2, 100, 70), (x, y) => (rest(x - y, 2.2) < 0.4 ? glas2 : glas), [-5.6, 2.1, -3.6]), k.cookie([[-3.3, 0], [3.3, 0], [0, 2.2]], 0.1, glas, [-5.6, 4.2, -3.65], 0)); for (const x of [-8.8, -6.7, -4.5, -2.4]) g.add(k.box(0.16, 4.2, 0.2, rahmen, [x, 2.1, -3.5])); g.add(k.box(6.7, 0.18, 0.25, rahmen, [-5.6, 4.2, -3.5]), k.box(6.6, 0.6, 0.3, k.mat('#c98a6a'), [-5.6, 0.3, -3.45]), dreh(k.box(4.1, 0.18, 0.2, rahmen, [-7.2, 5.3, -3.5]), 0, 0, 0.588), dreh(k.box(4.1, 0.18, 0.2, rahmen, [-4.0, 5.3, -3.5]), 0, 0, -0.588));
  g.add(pflanze(k, -7.8, 0.6, -3.1, { bluete: '#e8604c', h: 1.3 }), pflanze(k, -5.6, 0.6, -3.1, { bluete: '#ffd35e', h: 1.0, topf: '#8a6fa8' }), pflanze(k, -3.5, 0.6, -3.1, { h: 1.5, topf: '#5f8fa8' }));
  // Shed with calendar and thermometer.
  g.add(k.box(4.0, 4.4, 0.8, (x: number) => (rest(x, 0.62) < 0.07 ? k.mat('#8a5a48') : k.mat('#b8784f')), [5.4, 2.2, -4]), dreh(k.box(2.9, 0.22, 1.3, k.mat('#6f8f8a'), [4.2, 5.05, -3.8]), 0, 0, 0.5), dreh(k.box(2.9, 0.22, 1.3, k.mat('#6f8f8a'), [6.6, 5.05, -3.8]), 0, 0, -0.5), k.cookie([[-2, 0], [2, 0], [0, 1.15]], 0.6, k.mat('#b8784f'), [5.4, 4.35, -4], 0), tuer(k, 5.9, { farbe: '#6b8f4e', w: 1.4, h: 2.9, z: -3.55 }));
  const zaun = k.mat('#f6ecd8'); for (let i = 0; i < 7; i++) if (i < 1 || i > 5) g.add(k.cookie([[-0.17, 0], [0.17, 0], [0.17, 1.5], [0, 1.75], [-0.17, 1.5]], 0.1, zaun, [-1.9 + i * 0.7, 0, -3.6], 0.02)); for (let i = 0; i < 4; i++) g.add(k.cookie([[-0.17, 0], [0.17, 0], [0.17, 1.5], [0, 1.75], [-0.17, 1.5]], 0.1, zaun, [8 + i * 0.55, 0, -3.6], 0.02)); for (let i = 1; i < 6; i++) g.add(k.cookie([[-0.17, 0], [0.17, 0], [0.17, 1.5], [0, 1.75], [-0.17, 1.5]], 0.1, zaun, [-1.9 + i * 0.7, 0, -3.6], 0.02)); g.add(k.box(5.0, 0.16, 0.06, zaun, [0.3, 0.6, -3.65]), k.box(5.0, 0.16, 0.06, zaun, [0.3, 1.2, -3.65]));
  // Vegetable beds.
  const erde = k.mat('#7a5244'), erde2 = k.mat('#8c6150'), brett = k.mat('#c49a66'); const beet = (x: number, z: number, w: number) => { g.add(k.box(w, 0.34, 1.5, brett, [x, 0.17, z]), kasten(k, w - 0.25, 0.3, 1.25, (a: number, _y: number, c: number) => (rausch(a * 3, c * 3) > 0.3 ? erde2 : erde), [x, 0.16, z], 0.1, 0.07)); };
  beet(-6.3, -1.0, 5.0); beet(1.2, -1.4, 5.4);
  for (let i = 0; i < 5; i++) g.add(k.group([-8.1 + i * 0.9, 0.42, -1.0], ...[0, 1, 2, 3, 4].map((q) => k.ball(0.24, k.mat(q % 2 ? '#8ccf70' : '#6fb558'), [cos(q * 1.26) * 0.2, 0.12, sin(q * 1.26) * 0.16], [1, 0.75, 1]))));
  g.add(kuerbis(k, [7.9, 0, -1.6], 0.62), kuerbis(k, [8.9, 0, -0.9], 0.45, '#f5b04a'));
  // Watering can, scarecrow, wheelbarrow.
  const kn = k.mat('#6fa8c0'); v.add(k.lathe([[0.42, 0], [0.4, 0.75], [0.36, 0.78]], kn, [4.6, 0, 3.2], 24), dreh(k.tube(0.09, 0.06, 0.95, kn, [4.95, 0.25, 3.2], 10), 0, 0, -0.9), dreh(k.torus(0.34, 0.05, kn, [4.3, 0.75, 3.2]), 0, 0, 0));
  const holz = k.mat('#a87850'), jacke = k.mat('#c9626a'), stroh = k.mat('#f3cf78'); g.add(k.box(0.14, 3.0, 0.14, holz, [-1.9, 1.5, -2.4]), k.box(2.3, 0.14, 0.14, holz, [-1.9, 2.1, -2.4]), k.sdf(S.melt(0.1, S.egg(0, 0, 0, 0.45, 0.6, 0.25), S.limb([-0.3, 0.3, 0], [-0.95, 0.3, 0], 0.18, 0.2), S.limb([0.3, 0.3, 0], [0.95, 0.3, 0], 0.18, 0.2)), jacke, [[-1.3, -0.8, -0.4], [1.3, 0.8, 0.4]], 0.07, [-1.9, 1.8, -2.35]), k.ball(0.42, k.mat('#f3dcae'), [-1.9, 2.95, -2.35]), k.lathe([[0, 0.4], [0.25, 0.36], [0.32, 0.05], [0.7, 0]], stroh, [-1.9, 3.2, -2.35], 24), k.ball(0.06, k.mat('#4a3548', platt), [-2.05, 3.0, -1.94]), k.ball(0.06, k.mat('#4a3548', platt), [-1.75, 3.0, -1.94]), k.ball(0.17, stroh, [-3.0, 2.1, -2.35]), k.ball(0.17, stroh, [-0.8, 2.1, -2.35]));
  g.add(sack(k, 3.9, -3.0, '#c9a87a', 0.8)); blaetter(k, g, 26, 4, ['#e8893a', '#f0b04a', '#c9553f'], -9.4, 9.4, 0, 4.6);
});

const buero = raum('buero', (k, g, v) => {
  wand(k, g, tapete(k, '#7f9a94', '#8ba59c', { muster: 'rauten', holz: '#8a5a48', holz2: '#6f4640', hoch: 2.6 })); boden(k, g, dielen(k, '#b98058', '#ad744f', '#8f5c44'));
  // Rain at the window, armchair, cork board, bookshelf, stove.
  g.add(fenster(k, -5.4, 3.3, 3.0, 3.0, { himmel: ['#7f94b8', '#6a7ca6'], vorhang: '#c9626a', glow: 0.4 }));
  g.add(regal(k, -8.6, -3.6, 1.9, 6.6, 5, '#8a5a40', (q, r, y) => q.add(buecher(k, 0, y, 0.05, 1.7, r + 3, 0.95))));
  const kork = k.mat('#d9a76c', platt), kork2 = k.mat('#cb965c', platt); g.add(bild(k, 0.6, 5.3, 4.6, 2.9, (x, y) => (rausch(x * 40, y * 30) > 0.5 ? kork2 : kork), '#8a5a40'));
  g.add(regal(k, 5.9, -3.6, 3.6, 5.8, 4, '#a06a48', undefined, 0.8));
  // Desk with typewriter.
  const holz = k.mat('#9a6244'), dunk = k.mat('#7a4a38'), gold = k.mat('#ffcf5a', { weight: 1.5 });
  g.add(kasten(k, 5.0, 0.24, 1.9, holz, [0.6, 1.62, -2.2], 0.07, 0.08), ...[-1, 1].map((s) => kasten(k, 1.3, 1.65, 1.6, (x, y, z) => (z > 0.7 && rest(y + 0.05, 0.55) < 0.06 ? dunk : holz), [0.6 + s * 1.7, 0, -2.2], 0.05, 0.06)), ...[-1, 1].flatMap((s) => [0.35, 0.9, 1.4].map((y) => k.ball(0.07, gold, [0.6 + s * 1.7, y, -1.35]))));
  const tm = k.mat('#4f7f7a'), pap = k.mat('#fff8ea'); g.add(kasten(k, 1.2, 0.4, 0.9, tm, [0.2, 1.86, -2.1], 0.1, 0.06), k.box(0.8, 0.6, 0.05, pap, [0.2, 2.5, -2.35]), dreh(k.tube(0.12, 0.12, 1.3, k.mat('#3b3a4c'), [0.85, 2.3, -2.3], 12), 0, 0, PI / 2), ...[0, 1, 2, 3, 4, 5].map((i) => k.ball(0.06, pap, [-0.2 + (i % 3) * 0.38 + (i > 2 ? 0.1 : 0), 2.24 - (i > 2 ? 0.05 : 0), -1.85 + (i > 2 ? 0.17 : 0)])));
  g.add(k.tube(0.3, 0.3, 0.06, gold, [2.5, 1.86, -2.4], 20), k.tube(0.05, 0.05, 0.8, gold, [2.5, 1.9, -2.4], 8), k.sdf(S.cut(S.egg(0, 0, 0, 0.62, 0.34, 0.36), S.box(0, -0.35, 0, 1, 0.35, 1)), k.mat('#4f9a6f', { glow: 0.3 }), [[-0.75, -0.1, -0.5], [0.75, 0.45, 0.5]], 0.05, [2.5, 2.6, -2.4]), k.ball(0.18, k.mat('#fff0b8', { flat: true, glow: 1 }), [2.5, 2.6, -2.25]));
  for (let i = 0; i < 4; i++) g.add(k.box(0.95 - i * 0.05, 0.08, 0.7, i % 2 ? pap : k.mat('#e8c38a'), [-1.2, 1.9 + i * 0.09, -2.3]));
  // Stove with a kettle.
  g.add(kasten(k, 1.5, 2.2, 1.1, k.mat('#5a5470'), [8.8, 0.2, -3.0], 0.14, 0.08), k.box(0.8, 0.7, 0.05, k.mat('#ff9a3c', { flat: true, glow: 0.95 }), [8.8, 1.2, -2.42]), k.tube(0.2, 0.2, 7, k.mat('#4a4560'), [8.8, 2.4, -3.3], 14), k.sdf(S.melt(0.08, S.egg(0, 0.3, 0, 0.4, 0.34, 0.36), S.limb([0.3, 0.3, 0], [0.62, 0.55, 0], 0.09, 0.06)), k.mat('#e8705a'), [[-0.55, -0.1, -0.5], [0.8, 0.8, 0.5]], 0.05, [8.7, 2.4, -2.8]));
  const m1 = k.mat('#c9626a', platt), m2 = k.mat('#f3d9a8', platt), m3 = k.mat('#4f7f8a', platt); g.add(teppich(k, -0.2, 1.6, 6.2, 2.0, (r, a) => (r > 0.93 ? m2 : r > 0.8 ? m1 : r > 0.74 ? m2 : rest(a * 12 / PI, 2) < 1 && r > 0.4 ? m3 : r > 0.36 && r < 0.42 ? m2 : m1)));
  // Two armchairs, one big, one small.
  const sessel = (x: number, z: number, s: number, c: string, ry: number) => { const m = k.mat(c), q = k.group([x, 0, z], k.sdf(S.melt(0.14, S.box(0, 0.62, 0, 0.95, 0.35, 0.8, 0.2), S.box(0, 1.45, -0.62, 0.9, 1.1, 0.25, 0.24), S.limb([-0.92, 1.02, -0.4], [-0.92, 1.02, 0.6], 0.25), S.limb([0.92, 1.02, -0.4], [0.92, 1.02, 0.6], 0.25)), m, [[-1.4, 0, -1.2], [1.4, 2.8, 1.2]], 0.08), ...[-0.7, 0.7].map((a) => k.tube(0.08, 0.1, 0.35, dunk, [a, 0, 0.6], 8))); q.scale.setScalar(s); q.rotation.y = ry; return q; };
  g.add(sessel(-6.9, -0.9, 1.05, '#7a5f8f', 0.45), sessel(5.4, -1.0, 0.8, '#e0a44a', -0.4));
  g.add(k.tube(0.45, 0.5, 0.08, holz, [-4.9, 1.0, -0.9], 24), k.tube(0.07, 0.07, 1.0, dunk, [-4.9, 0, -0.9], 8));
  g.add(k.tube(0.06, 0.08, 3.6, dunk, [3.5, 0, -3.2], 8), ...[0, 1, 2].map((i) => dreh(k.tube(0.05, 0.03, 0.5, dunk, [3.5, 3.2 - i * 0.12, -3.2], 8), 0, i * 2.1, 0.9)));
  v.add(k.lathe([[0.4, 0], [0.5, 0.9], [0.55, 0.92]], k.mat('#5f7f8f'), [9.1, 0, 2.9], 26), ...[-0.2, 0.15].map((q, i) => dreh(k.tube(0.05, 0.05, 1.7, k.mat(i ? '#c9626a' : '#4a3f5a'), [9.1 + q, 0.3, 2.9], 8), 0, 0, -q)), kiste(k, -9.2, 0, 3.0, 1.4, 0.9, 1.0));
  void stuhl; void tisch;
});
export default [baeckerei, marktplatz, wintermarkt, waschsalon, garten, buero];
