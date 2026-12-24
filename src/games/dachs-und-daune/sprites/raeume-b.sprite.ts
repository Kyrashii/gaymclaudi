import { S, THREE, seeded, star, type Kit } from '@sprites';
import { bild, boden, buecher, dielen, fenster, haengelampe, kacheln, kiste, pflanze, platt, raum, rausch, regal, rest, sack, stuhl, tapete, teppich, theke, tisch, tuer, wand, ziegel } from './moebel';
import { PI, abs, cos, dreh, floor, hypot, kasten, max, seil, sin, type V } from './teile';

const vorhang = (k: Kit, g: THREE.Group, x0: number, x1: number, y0: number, y1: number, z: number, farbe: string, unten?: (x: number) => number) => {
  const a = k.mat(farbe), n = Math.round((x1 - x0) * 26), geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, n, 60), p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2; let y = p.getY(i); if (unten) { const t = (y + (y1 - y0) / 2) / (y1 - y0), u = unten(x); y = u + t * (y1 - u) - (y0 + y1) / 2; } p.setXYZ(i, p.getX(i), y, sin(x * 7) * 0.13); }
  geo.computeVertexNormals(); g.add(k.geo(geo, a, [(x0 + x1) / 2, (y0 + y1) / 2, z]));
};

const theater = raum('theater', (k, g, v) => {
  const nacht = k.mat('#4a5a9c', platt), nacht2 = k.mat('#5b6cb0', platt), huegel = k.mat('#4f7f8a', platt), huegel2 = k.mat('#3f6a7a', platt), holz = k.mat('#a8694a'), gold = k.mat('#f0bd55');
  // Painted backdrop: a night with cardboard hills and a hanging moon.
  wand(k, g, (x, y) => (y < 2.3 + sin(x * 0.8) * 0.7 ? huegel2 : y < 3.4 + sin(x * 0.6 + 2) * 0.8 ? huegel : y > 5.6 + sin(x * 0.5) * 0.4 ? nacht : nacht2)); boden(k, g, dielen(k, '#c98f5f', '#bd8255', '#96633f'));
  const st = k.mat('#ffe9a0', { flat: true, glow: 0.7 }), r = seeded(5); for (let i = 0; i < 16; i++) g.add(k.cookie(star(5, 0.17, 0.08), 0.05, st, [-6 + r() * 12, 4.8 + r() * 3.4, -3.9], 0.01));
  g.add(k.sdf(S.cut(S.egg(0, 0, 0, 1.15, 1.15, 0.12), S.egg(0.55, 0.25, 0, 0.95, 0.95, 0.6)), k.mat('#ffe08a', { glow: 0.45 }), [[-1.4, -1.4, -0.3], [1.4, 1.4, 0.3]], 0.05, [-1.6, 6.5, -3.4]), k.box(0.03, 2, 0.03, k.mat('#2f2944', platt), [-1.7, 8.6, -3.4]));
  for (const [x, y, s] of [[3.0, 6.9, 1], [-4.9, 5.4, 0.8], [5.2, 5.6, 0.7]] as const) g.add(k.cookie(Array.from({ length: 40 }, (_, i): [number, number] => { const a = (i / 40) * PI * 2, q = 1 + 0.16 * abs(sin(a * 3)); return [cos(a) * 1.15 * s * q, sin(a) * 0.5 * s * q]; }), 0.1, k.mat('#f3eefc'), [x, y, -3.2], 0.03), k.box(0.03, 4, 0.03, k.mat('#2f2944', platt), [x, y + 2.3, -3.25]));
  // Cardboard tree and house front.
  g.add(k.box(0.35, 2.2, 0.12, k.mat('#7a5448'), [3.9, 1.1, -2.8]), k.cookie(Array.from({ length: 36 }, (_, i): [number, number] => { const a = (i / 36) * PI * 2, q = 1.25 + 0.13 * sin(a * 7); return [cos(a) * q, sin(a) * q * 0.9]; }), 0.12, k.mat('#6fae7f'), [3.9, 3.0, -2.75], 0.03));
  g.add(k.box(2.5, 2.8, 0.12, k.mat('#e8b08a'), [-4.6, 1.4, -2.9]), k.cookie([[-1.6, 0], [1.6, 0], [0, 1.5]], 0.14, k.mat('#c9605a'), [-4.6, 2.8, -2.85], 0.02), k.box(0.8, 0.8, 0.05, k.mat('#ffe08a', { ...platt, glow: 0.5 }), [-4.6, 1.7, -2.8]), k.box(0.1, 0.8, 0.06, holz, [-4.6, 1.7, -2.77]), k.box(0.8, 0.1, 0.06, holz, [-4.6, 1.7, -2.77]));
  // Curtains, gold fringe and stage edge with footlights.
  vorhang(k, v, -9.8, -7.0, 0.3, 9.8, 1.0, '#c94058'); vorhang(k, v, 7.0, 9.8, 0.3, 9.8, 1.0, '#c94058');
  vorhang(k, g, -9.8, 9.8, 8.2, 10.4, -1.0, '#b03550', (x) => 8.5 - abs(sin(x * 0.52)) * 0.75);
  for (const s of [-1, 1]) v.add(k.box(2.6, 0.18, 0.4, gold, [s * 8.4, 3.4, 1.05]), k.ball(0.22, gold, [s * 7.2, 3.2, 1.2]));
  for (let i = 0; i < 9; i++) g.add(k.ball(0.24, k.mat('#fff0b0', { flat: true, glow: 1 }), [-6.4 + i * 1.6, 0.16, 4.3], [1, 0.9, 0.6]), k.box(0.7, 0.3, 0.25, gold, [-6.4 + i * 1.6, 0.12, 4.6]));
  // Make-up table on the right, prompter's stool, grille in the floor on the left.
  g.add(tisch(k, 5.8, -2.0, 1.9, 0.9, 1.5, holz, k.mat('#7a4a3a')), k.torus(0.62, 0.09, gold, [5.8, 2.4, -2.3]), k.ball(0.58, k.mat('#bfe0f0', { ...platt, glow: 0.3 }), [5.8, 2.4, -2.3], [1, 1, 0.06]), ...[0, 1, 2, 3, 4].map((i) => k.ball(0.09, k.mat('#fff3c0', { flat: true, glow: 1 }), [5.8 + cos(i * PI / 4) * 0.74, 2.4 + sin(i * PI / 4) * 0.74, -2.2])), k.tube(0.12, 0.1, 0.3, k.mat('#e8705a'), [5.3, 1.5, -1.8], 12), k.ball(0.15, k.mat('#f5c0d0'), [6.3, 1.6, -1.75]));
  g.add(k.box(1.6, 0.04, 0.8, k.mat('#5a3a34', platt), [-1.2, 0.02, 1.0]), ...[0, 1, 2, 3, 4].map((i) => k.box(0.09, 0.06, 0.8, k.mat('#8a5a44'), [-1.85 + i * 0.33, 0.04, 1.0])), k.torus(0.13, 0.03, k.mat('#e0b04a'), [-0.55, 0.06, 1.3]));
  g.add(k.tube(0.07, 0.07, 2.4, k.mat('#5a5470'), [2.0, 0, -1.4], 8), k.box(1.0, 0.65, 0.06, k.mat('#5a5470'), [2.0, 2.4, -1.3]), k.box(0.42, 0.55, 0.05, k.mat('#fff8ea', platt), [1.78, 2.45, -1.24]), k.box(0.42, 0.55, 0.05, k.mat('#fff8ea', platt), [2.23, 2.45, -1.24]));
});

const unterbuehne = raum('unterbuehne', (k, g, v) => {
  wand(k, g, ziegel(k, ['#7a6a94', '#706089', '#84739e'], '#574a70', 1.1, 0.5)); boden(k, g, dielen(k, '#7d6485', '#745b7c', '#584466'));
  const balken = k.mat('#8a6048'), dunkel = k.mat('#6a4840'), kupfer = k.mat('#d08a5a'), kupfer2 = k.mat('#e8ad72');
  g.add(k.box(20, 0.6, 0.7, balken, [0, 8.6, -3.6])); for (const x of [-8.2, -2.9, 3.3, 8.6]) g.add(k.box(0.5, 8.6, 0.5, balken, [x, 4.3, -3.6]), dreh(k.box(0.3, 1.8, 0.3, dunkel, [x + 0.65, 7.7, -3.6]), 0, 0, -0.8), dreh(k.box(0.3, 1.8, 0.3, dunkel, [x - 0.65, 7.7, -3.6]), 0, 0, 0.8));
  // The brass pipe that carries every sound up into the hall.
  g.add(seil(k, [[0.6, 2.7, -2.9], [0.6, 4.2, -3.1], [0.7, 5.4, -3.2], [2, 5.9, -3.2], [5.4, 5.9, -3.2], [6, 6.6, -3.2], [6, 10, -3.2]], 0.26, kupfer, 90), dreh(k.lathe([[0.26, 0], [0.34, 0.25], [0.8, 0.75], [0.86, 0.75], [0.8, 0.66]], kupfer2, [0.6, 2.9, -2.8], 32), 2.3), ...([[0.62, 4.3, -3.12], [3.6, 5.9, -3.2], [6, 7.6, -3.2]] as V[]).map((p, i) => dreh(k.torus(0.3, 0.09, kupfer2, p), i === 1 ? 0 : PI / 2, i === 1 ? PI / 2 : 0)));
  // Stairs under the trapdoor with light falling in.
  const hell = k.mat('#ffe9b0', { flat: true, glow: 0.9 }); g.add(k.box(2.2, 0.15, 1.6, hell, [-5.6, 9.3, -2.6])); for (let i = 0; i < 9; i++) g.add(k.box(1.6, 0.14, 0.5, k.mat('#a87a58'), [-5.6, 0.7 + i * 0.95, -1.4 - i * 0.25])); for (const s of [-1, 1]) g.add(dreh(k.box(0.14, 9.2, 0.16, dunkel, [-5.6 + s * 0.85, 4.4, -2.2]), -0.255));
  // Stage machinery: wheel with ropes, old props.
  const rad = k.mat('#a8744e'); g.add(k.torus(1.25, 0.13, rad, [-0.9 - 0.2, 2.2, -3.2]), ...[0, 1, 2, 3].map((i) => dreh(k.box(0.12, 2.5, 0.12, rad, [-1.1, 2.2, -3.2]), 0, 0, i * PI / 4)), k.ball(0.22, k.mat('#c5a05a'), [-1.1, 2.2, -3.05]), seil(k, [[-2.3, 2.2, -3.2], [-2.32, 5, -3.2], [-2.3, 9.5, -3.2]], 0.05, k.mat('#e0c49a')), seil(k, [[0.12, 2.2, -3.25], [0.1, 5, -3.25], [0.1, 9.5, -3.25]], 0.05, k.mat('#e0c49a')));
  g.add(kiste(k, 7.6, 0, -2.6, 1.9, 1.3, 1.1), kiste(k, 7.2, 1.3, -2.6, 1.3, 0.9, 1.0, '#a87a5a'), k.sdf(S.cut(S.egg(0, 0, 0, 0.8, 0.8, 0.1), S.egg(0.4, 0.18, 0, 0.66, 0.66, 0.5)), k.mat('#d9c98a'), [[-1, -1, -0.2], [1, 1, 0.2]], 0.05, [8.6, 2.2, -2.5]), k.box(0.2, 1.7, 0.2, k.mat('#c9626a'), [5.4, 0.85, -3.1]), k.ball(0.5, k.mat('#f0e0c8'), [5.4, 2.0, -3.1], [0.85, 1, 0.6]), k.ball(0.09, k.mat('#4a3548', platt), [5.25, 2.05, -2.8]), k.ball(0.09, k.mat('#4a3548', platt), [5.6, 2.05, -2.8]), k.cookie(star(5, 0.55, 0.26), 0.1, k.mat('#e8c05a'), [5.4, 2.75, -3.1], 0.02));
  g.add(haengelampe(k, 2.2, 7.2, -1.4, '#6fa08f', 0.55));
  for (let i = 0; i < 3; i++) g.add(dreh(k.tube(0.3, 0.3, 2.1, k.mat(['#c98a9a', '#8fa8c9', '#d9b87a'][i]), [-9.4 + i * 0.35, 0.3 + (i % 2) * 0.5, -2.7], 16), 0.0, 0, 0.06 * i));
  v.add(kiste(k, -8.9, 0, 3.1, 1.7, 1.0, 1.0, '#a87a5a'), seil(k, [[-8.9, 1.1, 3.1], [-8.3, 1.3, 3.3], [-8.0, 0.4, 3.9], [-7.4, 0.06, 4.0]], 0.07, k.mat('#e0c49a')));
  const wd = k.mat('#c9c0d8', { soft: true }); for (const [x, y] of [[-8.2, 8.3], [8.5, 8.3]] as const) for (let i = 0; i < 4; i++) g.add(seil(k, [[x, y, -3.3], [x + cos(i * 0.5 + (x > 0 ? 2 : -0.4)) * 0.9, y - 0.4 - i * 0.24, -3.3]], 0.018, wd, 6));
});

/** Both railway carriages share walls, windows and the lamp row. */
const wagen = (k: Kit, g: THREE.Group, a: string, b: string, holz: string) => {
  const h = k.mat(holz, platt), h2 = k.mat('#6f3f3c', platt), m = k.mat('#f0bd55', platt), A = k.mat(a, platt), B = k.mat(b, platt);
  wand(k, g, (x, y) => (y < 2.4 ? (y > 2.2 || y < 0.25 ? h2 : rest(x, 1.6) < 0.09 || rest(x, 1.6) > 1.53 ? h2 : h) : y > 7.4 ? (y < 7.6 ? m : h) : abs(rest(x, 0.8) - 0.4) + abs(rest(y, 0.8) - 0.4) < 0.13 ? B : A));
  const d = k.mat('#f3e3cc', platt), d2 = k.mat('#e8d2b4', platt); g.add(dreh(k.geo(new THREE.PlaneGeometry(20, 3, 200, 30), (x) => (rest(x, 2.4) < 0.12 ? d2 : d), [0, 9.1, -2.9]), 0.9));
};
const zugfenster = (k: Kit, g: THREE.Group, x: number, w = 2.5) => { g.add(fenster(k, x, 3.0, w, 2.7, { himmel: ['#3f4a86', '#2f376a'], rahmen: '#8a4f42', kreuz: false, glow: 0.35, brett: false }), k.box(w + 0.6, 0.14, 0.4, k.mat('#f0bd55'), [x, 2.9, -3.75])); };
const speisewagen = raum('speisewagen', (k, g, v) => {
  wagen(k, g, '#c9566a', '#d96a78', '#9a5a46'); const rand = k.mat('#7a4a40', platt), t1 = k.mat('#6a4a8a', platt), t2 = k.mat('#7a589c', platt), t3 = k.mat('#e8b85a', platt); boden(k, g, (x, z) => (z > -1.6 && z < 3.7 ? (abs(z + 1.45) < 0.1 || abs(z - 3.55) < 0.1 ? t3 : rest(x + z, 1.4) < 0.7 !== rest(x - z, 1.4) < 0.7 ? t1 : t2) : rand));
  for (const x of [-6.6, -2.2, 2.2]) zugfenster(k, g, x);
  const weiss = k.mat('#fffaf0'), bein = k.mat('#8a4f42'), rot = k.mat('#e0909a'), lampe = (x: number, z: number, y: number) => g.add(k.tube(0.16, 0.08, 0.35, k.mat('#f0bd55'), [x, y, z], 12), k.lathe([[0.36, 0], [0.18, 0.4]], k.mat('#ffd98a', { flat: true, glow: 0.95 }), [x, y + 0.3, z], 20));
  for (const x of [-6.6, -2.2, 2.2]) {
    g.add(k.tube(0.12, 0.3, 0.2, bein, [x, 0, -2.6], 14), k.tube(0.1, 0.1, 1.4, bein, [x, 0, -2.6], 10), k.lathe([[1.0, -0.5], [1.05, -0.48], [0.98, 0], [0, 0.02]], (_a, y) => (y < -0.36 ? rot : weiss), [x, 1.55, -2.6], 36)); lampe(x, -2.9, 1.55);
    for (const s of [-1, 1]) g.add(k.group([x + s * 1.55, 0, -2.7], kasten(k, 0.85, 0.85, 1.0, k.mat('#5f7fb0'), [0, 0, 0], 0.12, 0.08), kasten(k, 0.35, 2.3, 1.1, k.mat('#4f6d9c'), [s * 0.4, 0, 0], 0.14, 0.08)));
    g.add(k.tube(0.26, 0.3, 0.05, k.mat('#e8f0f5'), [x - 0.4, 1.58, -2.3], 18), k.lathe([[0.1, 0], [0.16, 0.2]], k.mat('#bfe0f0'), [x + 0.45, 1.58, -2.4], 12));
  }
  // Kitchen hatch on the right.
  g.add(k.box(4.2, 7.4, 0.5, k.mat('#a8644c'), [7.6, 3.7, -3.7]), k.box(3.0, 2.3, 0.2, k.mat('#ffe0a0', { ...platt, glow: 0.6 }), [7.6, 3.9, -3.5]), k.box(3.6, 0.2, 1.0, k.mat('#f0d0a0'), [7.6, 2.7, -3.2]), k.lathe([[0.45, 0], [0.5, 0.55], [0.55, 0.57]], k.mat('#b5bace'), [6.8, 2.8, -3.1], 24), k.lathe([[0.5, 0], [0.42, 0.25], [0.08, 0.42]], k.mat('#d5d9e6'), [6.8, 3.38, -3.1], 24), k.tube(0.42, 0.42, 0.06, weiss, [8.4, 2.8, -3.1], 22), k.ball(0.32, k.mat('#c98142'), [8.4, 2.95, -3.1], [1, 0.7, 1]), k.box(3.6, 0.7, 0.12, k.mat('#5f7fb0'), [7.6, 5.8, -3.35]), k.box(2.9, 0.12, 0.05, k.mat('#ffe08a', platt), [7.6, 5.8, -3.27]));
  for (const x of [-9.3, -4.4, 0, 4.7]) g.add(k.lathe([[0.1, 0], [0.32, 0.25], [0.36, 0.6]], k.mat('#ffe3a0', { flat: true, glow: 0.9 }), [x, 5.4, -3.7], 16), k.box(0.12, 0.5, 0.2, k.mat('#f0bd55'), [x, 5.2, -3.8]));
  v.add(kasten(k, 1.1, 0.95, 1.2, k.mat('#5f7fb0'), [-9.2, 0, 3.3], 0.14, 0.09), kasten(k, 0.4, 2.2, 1.3, k.mat('#4f6d9c'), [-9.8, 0, 3.3], 0.14, 0.09)); void stuhl;
});
const schlafwagen = raum('schlafwagen', (k, g, v) => {
  wagen(k, g, '#5f8a86', '#6d9a94', '#8a5a4a'); const l = k.mat('#c9566a', platt), l2 = k.mat('#e8b85a', platt), dd = dielen(k, '#8a5a4a', '#7d5044', '#5f3c38'); boden(k, g, (x, z) => (abs(z - 1.0) < 1.4 ? (abs(abs(z - 1.0) - 1.2) < 0.08 ? l2 : l) : dd(x, z)));
  // Compartments with bunks and curtains.
  const holz = k.mat('#a8694c'), decke = ['#7f9fd0', '#e0a04a', '#c97f9f'], weiss = k.mat('#fff8ee');
  [-7.4, -3.2].forEach((x, i) => { g.add(k.box(3.7, 7.3, 0.1, k.mat('#4f3a4c', platt), [x, 3.7, -3.9])); for (const y of [0.7, 3.9]) { g.add(k.box(3.6, 0.22, 1.5, holz, [x, y, -3.2]), kasten(k, 3.4, 0.4, 1.35, weiss, [x, y + 0.1, -3.2], 0.14, 0.09), kasten(k, 2.3, 0.5, 1.45, k.mat(decke[(i + (y > 2 ? 1 : 0)) % 3]), [x + 0.55, y + 0.14, -3.18], 0.18, 0.09), kasten(k, 0.8, 0.35, 0.95, k.mat('#ffffff'), [x - 1.15, y + 0.45, -3.2], 0.15, 0.08)); } for (const s of [-1, 1]) g.add(k.box(0.2, 7.4, 1.6, holz, [x + s * 1.95, 3.7, -3.3])); vorhang(k, g, x - 1.85, x - 1.2, 3.6, 7.2, -2.45, '#d9626a'); vorhang(k, g, x + 1.15, x + 1.85, 0.3, 3.3, -2.45, '#d9626a'); });
  zugfenster(k, g, 1.0, 2.7);
  // Coat rack: a rail with numbered hooks. Coats are drawn by the game.
  g.add(k.box(5.0, 0.5, 0.18, holz, [6.4, 5.6, -3.8]), k.box(5.0, 0.12, 0.9, holz, [6.4, 6.3, -3.6])); for (let i = 0; i < 4; i++) g.add(seil(k, [[4.6 + i * 1.2, 5.55, -3.7], [4.6 + i * 1.2, 5.3, -3.4], [4.6 + i * 1.2, 5.45, -3.25]], 0.05, k.mat('#f0bd55'), 10), dreh(k.tube(0.15, 0.15, 0.05, weiss, [4.6 + i * 1.2, 5.75, -3.7], 14), PI / 2));
  g.add(kasten(k, 1.3, 0.85, 0.7, k.mat('#c98a4a'), [5.2, 6.4, -3.6], 0.1, 0.08), kasten(k, 1.0, 0.65, 0.6, k.mat('#5f7f8f'), [6.7, 6.4, -3.6], 0.1, 0.08), k.ball(0.42, k.mat('#d9a0b8'), [7.9, 6.7, -3.6], [1, 0.8, 0.8]));
  g.add(tuer(k, 9.2, { farbe: '#a8694c', glas: '#ffe3a0', w: 1.4, h: 3.8 }));
  for (const x of [-9.75, -5.3, 2.9]) g.add(k.lathe([[0.1, 0], [0.3, 0.2], [0.34, 0.5]], k.mat('#ffe3a0', { flat: true, glow: 0.9 }), [x, 5.9, -2.6], 16));
  v.add(kasten(k, 1.7, 1.2, 0.9, k.mat('#a86a48'), [-8.8, 0, 3.4], 0.12, 0.08), k.box(1.75, 0.14, 0.95, k.mat('#6d4038'), [-8.8, 0.75, 3.4]), kasten(k, 1.1, 0.75, 0.7, k.mat('#5f8f8a'), [-8.9, 1.2, 3.4], 0.12, 0.08));
});

const hafen = raum('hafen', (k, g, v) => {
  const m1 = k.mat('#bcd6dc', platt), m2 = k.mat('#cfe2e2', platt), m3 = k.mat('#e6ece0', platt), see = k.mat('#6fa9bd', platt), see2 = k.mat('#85bccb', platt), see3 = k.mat('#a5d2da', platt), sand = k.mat('#ecd8ac', platt);
  wand(k, g, (x, y) => (y < 2.7 ? (hypot((x - 2.4) * 0.3, (y - 1.6) * 2) < 0.75 ? sand : sin(x * 2 + floor(y * 5) * 1.7) > 0.72 ? see3 : y > 1.9 ? see2 : see) : y < 4.4 + sin(x * 0.7) * 0.35 ? m3 : y < 6.4 + sin(x * 0.5 + 1) * 0.5 ? m2 : m1), -0.8, 9.6, -4.9); boden(k, g, dielen(k, '#c0a08a', '#b39380', '#8a6f68'));
  // Lighthouse on its rock at the left.
  const w = k.mat('#fdf6ec'), rot = k.mat('#d9535c'), fels = k.mat('#8f8a9c'), eisen = k.mat('#4f5570');
  g.add(k.sdf(S.melt(0.4, S.egg(0, 0, 0, 2.5, 1.5, 0.9), S.egg(-1.5, 0.3, 0, 1.3, 1.1, 0.7), S.egg(1.6, 0, 0, 1.2, 0.9, 0.7)), fels, [[-3.2, -1.6, -1.2], [3.2, 1.8, 1.2]], 0.1, [-6.6, 0.3, -4.4]), k.lathe([[1.25, 0], [0.8, 5.6], [0.82, 5.7]], (_x, y) => (rest(y, 1.9) < 0.95 ? rot : w), [-6.6, 1.2, -4.4], 40), k.tube(1.15, 1.15, 0.22, eisen, [-6.6, 6.85, -4.4], 30), k.tube(0.68, 0.68, 1.2, k.mat('#ffe9a8', { flat: true, glow: 0.7 }), [-6.6, 7.05, -4.4], 26), k.tube(0.95, 0.05, 0.9, rot, [-6.6, 8.2, -4.4], 26), ...[0, 1, 2, 3, 4, 5, 6].map((i) => k.box(0.05, 0.6, 0.05, eisen, [-7.7 + i * 0.36, 7.3, -3.5])), k.box(2.3, 0.05, 0.05, eisen, [-6.6, 7.6, -3.5]), tuer(k, -6.6, { farbe: '#5f8fa8', w: 0.8, h: 1.5, z: -3.35 }));
  for (const y of [3.4, 5.2]) g.add(k.box(0.35, 0.5, 0.06, k.mat('#5a6a8a', platt), [-6.5, y + 0.2, -3.35]));
  // The Dicke Berta, a little askew on her sandbank.
  const rumpf = k.mat('#c9525a'), deck = k.mat('#f3e0bc'), kabine = k.mat('#fff6e8'); const schiff = k.group([2.6, 2.0, -4.3], k.sdf(S.cut(S.egg(0, 0.4, 0, 2.7, 1.15, 0.6), S.box(0, 1.25, 0, 3.4, 0.65, 1)), (_x, y) => (y < -0.2 ? k.mat('#4f5570') : y > 0.35 ? deck : rumpf), [[-3, -1, -0.9], [3, 0.8, 0.9]], 0.07), k.box(1.9, 1.0, 0.7, kabine, [-0.3, 1.0, 0]), k.box(2.1, 0.12, 0.8, k.mat('#5f8fa8'), [-0.3, 1.55, 0]), k.tube(0.32, 0.28, 1.0, k.mat('#f0a94a'), [0.1, 1.6, 0], 18), k.tube(0.33, 0.33, 0.22, k.mat('#4f5570'), [0.1, 2.35, 0], 18), ...[-0.9, -0.3, 0.3].map((x) => dreh(k.tube(0.17, 0.17, 0.06, k.mat('#8fc7e8', platt), [x, 1.05, 0.36], 14), PI / 2)), k.box(0.05, 1.6, 0.05, deck, [1.8, 1.2, 0]), k.cookie([[0, 0], [-0.8, 0.25], [0, 0.5]], 0.04, k.mat('#ffd35e'), [1.8, 1.5, 0], 0)); schiff.rotation.z = -0.13; g.add(schiff);
  // Fish-roll stall, posts, nets.
  const holz = k.mat('#a8785a'); g.add(k.box(3.0, 1.6, 0.9, (x: number) => (rest(x, 0.6) < 0.08 ? k.mat('#4f8a9a') : k.mat('#6fb0ba')), [7.8, 0.8, -2.9]), k.box(3.3, 0.16, 1.2, k.mat('#f3e0bc'), [7.8, 1.65, -2.9]), ...[-1, 1].map((s) => k.box(0.14, 4.0, 0.14, holz, [7.8 + s * 1.45, 2.0, -3.2]))); for (let i = 0; i < 7; i++) g.add(dreh(k.box(0.48, 0.09, 1.5, k.mat(i % 2 ? '#fff6e8' : '#e8705a'), [6.36 + i * 0.48, 4.1, -2.8]), 0.45)); g.add(k.sdf(S.melt(0.06, S.egg(0, 0, 0, 0.5, 0.24, 0.1), S.limb([0.4, 0, 0], [0.72, 0.2, 0], 0.08, 0.09), S.limb([0.4, 0, 0], [0.72, -0.2, 0], 0.08, 0.09)), k.mat('#8fc7e8'), [[-0.7, -0.4, -0.2], [0.95, 0.4, 0.2]], 0.04, [7.7, 5.1, -2.8]));
  for (let i = 0; i < 4; i++) g.add(k.sdf(S.egg(0, 0, 0, 0.32, 0.14, 0.2), k.mat('#e5ad62'), [[-0.4, -0.2, -0.3], [0.4, 0.2, 0.3]], 0.05, [6.9 + i * 0.6, 1.86, -2.7]));
  for (const x of [-3.6, 0.2, 4.3]) g.add(k.tube(0.26, 0.24, 1.25, holz, [x, 0, -3.2], 16), k.tube(0.29, 0.29, 0.14, k.mat('#fff6e8'), [x, 1.2, -3.2], 16)); for (const [a, b] of [[-3.6, 0.2], [0.2, 4.3]]) g.add(seil(k, [[a, 1.0, -3.0], [(a + b) / 2, 0.45, -2.9], [b, 1.0, -3.0]], 0.07, k.mat('#ecd8ac')));
  v.add(k.tube(0.55, 0.62, 1.2, holz, [-8.8, 0, 3.0], 20), ...[0.25, 0.9].map((y) => dreh(k.torus(0.62, 0.05, eisen, [-8.8, y, 3.0]), PI / 2)), k.torus(0.55, 0.17, rot, [-7.6, 0.68, 3.4]), ...[0, 1, 2, 3].map((i) => k.ball(0.2, w, [-7.6 + cos(i * PI / 2 + 0.78) * 0.55, 0.68 + sin(i * PI / 2 + 0.78) * 0.55, 3.45])));
  g.add(kiste(k, -1.9, 0, -2.7, 1.4, 0.8, 0.9), kiste(k, -1.7, 0.8, -2.7, 1.0, 0.65, 0.8, '#b98a5a'));
});

const leuchtturm = raum('leuchtturm', (k, g, v) => {
  const n1 = k.mat('#5a6f9c', { ...platt, glow: 0.2 }), n2 = k.mat('#7089b0', { ...platt, glow: 0.2 }), n3 = k.mat('#8ba3c0', { ...platt, glow: 0.2 }), wd = k.mat('#e8e0d4', platt), wd2 = k.mat('#d5c9c0', platt), rot = k.mat('#c9525a', platt), rahmen = k.mat('#4f5570', platt);
  // Glass all around, the misty sea outside.
  wand(k, g, (x, y) => (y < 2.5 ? (y > 2.2 ? rot : rest(x, 2.2) < 0.08 ? wd2 : wd) : y > 8.7 ? rot : rest(x + 1.2, 2.4) < 0.14 || abs(y - 5.7) < 0.06 ? rahmen : y < 4.2 + sin(x * 0.6) * 0.3 ? n3 : y < 6.4 + sin(x * 0.45 + 1) * 0.6 ? n2 : n1)); boden(k, g, kacheln(k, '#c9b8b4', '#b09ea6', '#8f7f8f', 1.3));
  // The great lamp.
  const gold = k.mat('#f0bd55'), eisen = k.mat('#5a5f7c'), glas = k.mat('#fff3c8', { flat: true, glow: 0.75 }), glas2 = k.mat('#ffe29a', { flat: true, glow: 0.7 });
  g.add(k.lathe([[1.7, 0], [1.6, 0.3], [0.9, 0.5], [0.8, 1.7], [1.5, 1.95], [1.55, 2.15]], eisen, [0, 0, -2.0], 40), k.lathe([[0.95, 0], [1.45, 0.8], [1.6, 1.7], [1.45, 2.6], [0.95, 3.4]], (_x, y) => (rest(y, 0.42) < 0.12 ? glas2 : glas), [0, 2.15, -2.0], 40), k.lathe([[1.05, 0], [1.1, 0.2], [0.5, 0.75], [0.12, 0.85], [0.12, 1.2]], gold, [0, 5.5, -2.0], 36), ...[0, 1, 2, 3, 4].map((i) => { const a = 0.3 + i * 0.64; return seil(k, [[cos(a) * 1.0, 2.15, -2 + sin(a) * 1.0], [cos(a) * 1.66, 3.8, -2 + sin(a) * 1.66], [cos(a) * 1.0, 5.55, -2 + sin(a) * 1.0]], 0.05, gold); }));
  g.add(k.box(0.9, 1.1, 0.25, k.mat('#6fa08f'), [-2.7, 1.5, -3.8]), dreh(k.box(0.1, 0.6, 0.1, k.mat('#d9535c'), [-2.7, 1.8, -3.55]), 0.3), k.ball(0.12, k.mat('#ffe08a', { flat: true, glow: 1 }), [-2.45, 1.2, -3.62]));
  // Hatch with ladder, keeper's armchair, table, telescope.
  g.add(k.tube(1.0, 1.0, 0.06, k.mat('#4a3f55', platt), [-7.3, 0.01, 0.9], 30), k.torus(1.02, 0.1, eisen, [-7.3, 0.06, 0.9])); g.children.at(-1)!.rotation.x = PI / 2; for (const s of [-1, 1]) g.add(k.box(0.1, 2.2, 0.1, gold, [-7.3 + s * 0.5, 1.0, 0.2])); for (const y of [0.4, 0.95, 1.5]) g.add(k.box(1.0, 0.1, 0.1, gold, [-7.3, y, 0.2]));
  const sm = k.mat('#7a94b8'); g.add(k.sdf(S.melt(0.14, S.box(0, 0.62, 0, 0.9, 0.35, 0.75, 0.2), S.box(0, 1.45, -0.6, 0.85, 1.05, 0.24, 0.24), S.limb([-0.88, 1.0, -0.4], [-0.88, 1.0, 0.55], 0.24), S.limb([0.88, 1.0, -0.4], [0.88, 1.0, 0.55], 0.24)), sm, [[-1.4, 0, -1.2], [1.4, 2.8, 1.1]], 0.08, [5.7, 0, -2.0]), k.sdf(S.egg(0, 0, 0, 0.75, 0.1, 0.65), (x, y, z) => { void y; return (floor(x * 4) + floor(z * 4)) & 1 ? k.mat('#e8705a') : k.mat('#ffe0b0'); }, [[-0.9, -0.2, -0.8], [0.9, 0.2, 0.8]], 0.05, [5.7, 1.08, -1.8]), k.tube(0.5, 0.55, 0.08, k.mat('#a8694c'), [7.6, 1.3, -2.2], 24), k.tube(0.07, 0.07, 1.3, eisen, [7.6, 0, -2.2], 8));
  g.add(...[0, 1, 2].map((i) => dreh(k.tube(0.05, 0.05, 2.3, k.mat('#a8694c'), [-5.0, 0, -2.6], 8), 0.15, i * 2.1, 0.22)), dreh(k.tube(0.2, 0.28, 1.9, gold, [-5.5, 2.0, -2.6], 18), 0, 0, -1.2), pflanze(k, 9.0, 0, -2.6, { h: 1.2, topf: '#5f8fa8' }));
  g.add(k.box(1.3, 0.08, 0.5, k.mat('#c98a5a'), [-8.6, 3.6, -3.7]), buecher(k, -8.6, 3.64, -3.7, 1.2, 4, 0.6));
  v.add(k.lathe([[0.4, 0], [0.5, 0.9], [0.55, 0.92]], k.mat('#d9535c'), [8.6, 0, 3.0], 26), dreh(k.tube(0.06, 0.06, 1.9, k.mat('#c98a5a'), [8.75, 0.3, 3.0], 8), 0, 0, -0.25)); void max;
});

const werkstatt = raum('werkstatt', (k, g, v) => {
  const a = k.mat('#a8a0b0', platt), b = k.mat('#b8b0bc', platt), c = k.mat('#8f8799', platt);
  wand(k, g, ziegel(k, ['#d9a07a', '#cf9470', '#e0aa85'], '#b07a60', 1.0, 0.45)); boden(k, g, (x, z) => { const r = rausch(x * 0.8, z); return r > 0.7 ? a : rest(x, 2.4) < 0.05 || rest(z, 2.0) < 0.06 ? c : b; });
  const stahl = k.mat('#b5bace'), holz = k.mat('#b57a4e'), gold = k.mat('#f0bd55'), kupfer = k.mat('#d9885a'), rot = k.mat('#e0605a'), tk = k.mat('#4f9a9a');
  g.add(fenster(k, 6.7, 3.0, 2.5, 2.6, { himmel: ['#ffe2ae', '#f9c49c'], rahmen: '#6fa08f' }));
  // Tool wall with outlines.
  g.add(k.box(4.2, 2.6, 0.1, k.mat('#8fb0a8'), [-6.9, 5.4, -3.9])); const t = (x: number, y: number, ...o: THREE.Object3D[]) => g.add(k.group([x, y, -3.75], ...o));
  t(-8.4, 5.4, k.box(0.14, 1.3, 0.1, holz), k.box(0.6, 0.3, 0.2, stahl, [0, 0.7, 0])); t(-7.5, 5.4, k.box(0.13, 1.4, 0.08, stahl), k.torus(0.2, 0.08, stahl, [0, 0.8, 0])); t(-6.6, 5.4, dreh(k.box(0.12, 1.2, 0.1, rot), 0, 0, 0.18), dreh(k.box(0.12, 1.2, 0.1, rot), 0, 0, -0.18), k.box(0.35, 0.4, 0.08, stahl, [0, 0.75, 0])); t(-5.6, 5.4, k.cookie([[-0.2, 0.8], [0.35, 0.8], [0.15, -0.8], [-0.15, -0.8]], 0.05, stahl), k.box(0.4, 0.35, 0.14, holz, [0.05, 0.9, 0]));
  // The breakfast machine "Morgenröte 3000".
  const m = k.mat('#f0a07a'), m2 = k.mat('#fff0d8'); g.add(kasten(k, 4.6, 3.3, 1.5, m, [0.3, 0.3, -2.9], 0.24, 0.08), k.box(4.9, 0.3, 1.7, tk, [0.3, 0.25, -2.9]), ...[-1.6, 2.2].map((x) => k.tube(0.2, 0.25, 0.3, tk, [x, 0, -2.4], 12)), kasten(k, 1.9, 1.5, 0.12, m2, [-0.8, 1.6, -2.15], 0.12, 0.06), k.lathe([[0.9, 0.9], [0.35, 0.25], [0.3, 0]], stahl, [-0.9, 3.7, -2.9], 26), k.tube(0.2, 0.2, 1.2, kupfer, [1.0, 3.6, -3.0], 16), dreh(k.lathe([[0.2, 0], [0.5, 0.5], [0.55, 0.5]], kupfer, [1.0, 4.7, -3.0], 24), 0, 0, -0.7), seil(k, [[2.5, 1.2, -2.7], [3.3, 1.3, -2.6], [3.3, 2.8, -2.7], [2.6, 3.2, -2.8]], 0.12, kupfer), k.ball(0.45, k.mat('#bfe6f0', { glow: 0.25 }), [2.0, 3.9, -2.8]), k.tube(0.35, 0.35, 0.12, gold, [2.0, 3.5, -2.8], 20), k.box(1.5, 0.12, 0.8, stahl, [1.6, 0.95, -1.9]));
  for (let i = 0; i < 4; i++) g.add(k.ball(0.13, k.mat(['#7fd08a', '#ffd35e', '#e8604c', '#8fc7e8'][i], { flat: true, glow: 0.7 }), [1.0 + i * 0.42, 2.7, -2.1])); g.add(dreh(k.tube(0.42, 0.42, 0.1, m2, [1.65, 2.0, -2.12], 24), PI / 2), dreh(k.box(0.06, 0.34, 0.05, rot, [1.72, 2.07, -2.0]), 0, 0, -0.6));
  // The place where the great gear belongs.
  g.add(dreh(k.tube(0.6, 0.6, 0.08, k.mat('#5a4050', platt), [-0.8, 2.35, -2.08], 30), PI / 2), k.ball(0.13, stahl, [-0.8, 2.35, -1.98]));
  // Bench on the left.
  g.add(k.box(4.0, 0.22, 1.2, holz, [-7.2, 1.6, -3.1]), ...[-1.8, 1.8].map((x) => k.box(0.2, 1.6, 1.0, k.mat('#8a5a40'), [-7.2 + x, 0.8, -3.1])), k.box(0.9, 0.5, 0.5, k.mat('#5f7fb0'), [-8.6, 1.95, -3.1]), k.box(0.3, 0.7, 0.4, stahl, [-8.6, 2.4, -3.1]), ...[0, 1, 2].map((i) => k.torus(0.2 - i * 0.04, 0.07, gold, [-7.1 + i * 0.5, 1.95 - i * 0.03, -3.0])), k.lathe([[0.18, 0], [0.2, 0.5], [0.22, 0.5]], k.mat('#c9e6e8'), [-5.7, 1.7, -3.1], 14), dreh(k.box(0.05, 0.6, 0.05, rot, [-5.65, 2.1, -3.1]), 0, 0, 0.2));
  g.add(k.box(3.8, 0.12, 0.8, holz, [-7.2, 0.5, -3.1]), kiste(k, -8.2, 0.56, -3.1, 1.0, 0.7, 0.7, '#c98a5a'), k.tube(0.3, 0.3, 0.5, tk, [-6.5, 0.56, -3.1], 16));
  g.add(haengelampe(k, -7.0, 8.0, -1.6, '#4f9a9a', 0.7), haengelampe(k, 1.0, 8.0, -1.6, '#4f9a9a', 0.7));
  g.add(k.box(1.6, 2.0, 0.08, k.mat('#4f7fb0', platt), [3.9, 6.2, -3.92]), k.torus(0.4, 0.03, k.mat('#d5e6f5', platt), [3.9, 6.4, -3.86]), k.box(1.1, 0.04, 0.03, k.mat('#d5e6f5', platt), [3.9, 5.6, -3.86]), k.box(0.8, 0.04, 0.03, k.mat('#d5e6f5', platt), [3.8, 5.45, -3.86]));
  g.add(k.box(1.9, 1.2, 0.8, k.mat('#8a5a40'), [6.8, 0.6, -3.4]), k.box(2.1, 0.14, 1.0, holz, [6.8, 1.25, -3.4]));
  for (const x of [8.7, 9.3]) g.add(dreh(k.box(0.12, 5.6, 0.12, k.mat('#e0b070'), [x, 2.8, -3.2]), -0.14)); for (let i = 0; i < 7; i++) g.add(k.box(0.7, 0.1, 0.1, k.mat('#e0b070'), [9.0, 0.6 + i * 0.75, -2.85 - i * 0.1]));
  v.add(k.torus(0.75, 0.24, k.mat('#4f4a60'), [-8.7, 0.95, 3.2]), kiste(k, 8.8, 0, 3.0, 1.5, 0.9, 1.0, '#6fa08f'), dreh(k.tube(0.09, 0.09, 1.4, stahl, [8.9, 0.6, 3.0], 10), 0, 0, 0.4), k.torus(0.3, 0.1, gold, [8.4, 1.1, 3.0]));
});

const troedel = raum('troedel', (k, g, v) => {
  wand(k, g, tapete(k, '#a07ab8', '#ad88c4', { muster: 'rauten', holz: '#7a4f6a', holz2: '#62405a', hoch: 1.9 })); boden(k, g, dielen(k, '#b98a6a', '#ae7f62', '#8a6150'));
  const gold = k.mat('#f0bd55'), holz = k.mat('#9a6244');
  g.add(tuer(k, -8.0, { farbe: '#4f9a9a', glas: '#ffe3b0', w: 1.8, h: 3.9 }), k.ball(0.17, gold, [-8.0, 4.7, -3.4]), fenster(k, -4.7, 2.7, 2.9, 3.2, { himmel: ['#cfe6e8', '#ffe0b8'], rahmen: '#f0d8b8', vorhang: '#6fb0a8' }));
  // The big shelf; what stands on it is drawn by the game when it matters.
  g.add(regal(k, 1.6, -3.5, 6.2, 6.6, 3, '#9a6244', undefined, 0.9));
  // Grandfather clock, gramophone, mirror, chandelier.
  g.add(kasten(k, 1.2, 5.4, 0.8, holz, [6.1, 0, -3.5], 0.08, 0.08), dreh(k.tube(0.45, 0.45, 0.08, k.mat('#fff6e0'), [6.1, 4.6, -3.05], 26), PI / 2), k.torus(0.46, 0.05, gold, [6.1, 4.6, -3.0]), k.box(0.05, 0.3, 0.04, k.mat('#4a3548', platt), [6.1, 4.72, -2.95]), k.box(0.25, 0.05, 0.04, k.mat('#4a3548', platt), [6.2, 4.6, -2.95]), k.box(0.7, 2.4, 0.06, k.mat('#4a3548', platt), [6.1, 2.3, -3.07]), k.ball(0.22, gold, [6.1, 1.6, -3.0], [1, 1, 0.3]), k.box(0.05, 1.6, 0.04, gold, [6.1, 2.5, -3.0]));
  g.add(k.box(1.8, 1.4, 1.0, k.mat('#a86a5a'), [8.5, 0.7, -3.0]), k.box(1.0, 0.4, 0.8, holz, [8.4, 1.6, -3.0]), k.tube(0.4, 0.4, 0.05, k.mat('#3b3450'), [8.4, 1.8, -3.0], 24), dreh(k.lathe([[0.06, 0], [0.15, 0.6], [0.85, 1.4], [0.9, 1.4]], gold, [8.5, 2.0, -3.3], 32), 0.5, 0, 0.25));
  g.add(k.sdf((x, y, z) => abs(hypot(x / 0.8, y / 1.1) - 1) * 0.8 - 0.13 + max(0, abs(z) - 0.1), gold, [[-1.2, -1.5, -0.2], [1.2, 1.5, 0.2]], 0.06, [8.4, 6.0, -3.85]), k.ball(1, k.mat('#c9e6f0', { ...platt, glow: 0.2 }), [8.4, 6.0, -3.9], [0.78, 1.08, 0.03]));
  const kr = k.group([-1.0, 8.0, -1.4], k.torus(0.9, 0.06, gold), k.box(0.05, 3, 0.05, gold, [0, 1.5, 0])); kr.children[0].rotation.x = PI / 2; for (let i = 0; i < 7; i++) { const w = i * 0.9; kr.add(k.tube(0.07, 0.06, 0.3, k.mat('#fff3e0'), [cos(w) * 0.9, 0, sin(w) * 0.9], 8), k.ball(0.11, k.mat('#ffe08a', { flat: true, glow: 1 }), [cos(w) * 0.9, 0.42, sin(w) * 0.9], [0.8, 1.4, 0.8]), k.ball(0.07, k.mat('#bfe6f5', { glow: 0.4 }), [cos(w + 0.4) * 0.9, -0.2, sin(w + 0.4) * 0.9])); } g.add(kr);
  // Umbrella stand, flower pot by the door, stuffed chair, globe.
  g.add(pflanze(k, -6.4, 0, -3.0, { topf: '#e8705a', bluete: '#f58fb0', h: 0.9 }), k.tube(0.06, 0.06, 1.0, holz, [-2.4, 0, -2.9], 8), k.ball(0.62, (x: number, y: number) => (rausch(x * 5, y * 5) > 0.15 ? k.mat('#8fc07a') : k.mat('#6fa9d0')), [-2.4, 1.6, -2.9]), k.torus(0.72, 0.05, gold, [-2.4, 1.6, -2.9]));
  const m1 = k.mat('#4f8a9a', platt), m2 = k.mat('#f0d0a0', platt), m3 = k.mat('#c9566a', platt); g.add(teppich(k, 0.8, 1.2, 5.4, 1.7, (_r, _a, x, z) => (max(abs(x), abs(z)) > 0.93 ? m2 : max(abs(x), abs(z)) > 0.82 ? m3 : abs(rest(x * 5, 1) - 0.5) + abs(rest(z * 2, 1) - 0.5) < 0.3 ? m2 : m1), true));
  v.add(k.lathe([[0.35, 0], [0.7, 0.6], [0.55, 1.4], [0.3, 1.8], [0.42, 2.1]], (x, y, z) => (abs(y - 0.8) < 0.2 && sin(Math.atan2(z, x) * 8) > 0 ? k.mat('#fff3e0') : k.mat('#5f8fc8')), [9.0, 0, 3.0], 40), kasten(k, 1.5, 0.9, 1.0, k.mat('#a86a48'), [-9.0, 0, 3.2], 0.1, 0.08), k.box(1.55, 0.1, 1.05, gold, [-9.0, 0.6, 3.2]));
});

const bibliothek = raum('bibliothek', (k, g, v) => {
  wand(k, g, tapete(k, '#5f8a7a', '#6a9685', { muster: 'streifen', holz: '#8a5a44', holz2: '#6d4438' })); boden(k, g, dielen(k, '#a8704e', '#9c6547', '#7a4c3c'));
  const holz = k.mat('#8f5c42'), gold = k.mat('#f0bd55');
  const reihe = (x: number, w: number, h: number, s: number) => g.add(regal(k, x, -3.5, w, h, 6, '#8f5c42', (q, r, y) => q.add(buecher(k, 0, y, 0.05, w - 0.25, s + r * 7, 1.05))));
  reihe(-7.7, 3.8, 8.4, 1); reihe(-3.7, 3.8, 8.4, 31); reihe(7.7, 3.8, 8.4, 61);
  // Round window with a reading seat.
  g.add(dreh(k.tube(1.7, 1.7, 0.08, k.mat('#ffe3b0', { ...platt, glow: 0.6 }), [2.0, 5.6, -3.95], 44), PI / 2), k.torus(1.74, 0.17, holz, [2.0, 5.6, -3.85]), ...[0, 1, 2, 3].map((i) => dreh(k.box(0.08, 3.4, 0.08, holz, [2.0, 5.6, -3.85]), 0, 0, i * PI / 4)), k.torus(0.55, 0.06, holz, [2.0, 5.6, -3.82]));
  g.add(kasten(k, 4.3, 1.1, 1.3, holz, [2.0, 0, -3.3], 0.06, 0.1), kasten(k, 4.1, 0.35, 1.2, k.mat('#d9626a'), [2.0, 1.1, -3.25], 0.14, 0.09), kasten(k, 0.95, 0.8, 0.35, k.mat('#f0c56a'), [0.7, 1.45, -3.6], 0.15, 0.08), kasten(k, 0.95, 0.8, 0.35, k.mat('#6fa8b8'), [3.3, 1.45, -3.6], 0.15, 0.08));
  // Ladder on rails, desk with lamp and card box.
  for (const x of [-6.1, -5.2]) g.add(dreh(k.box(0.12, 7.4, 0.12, k.mat('#d9a05a'), [x, 3.7, -2.5]), -0.13)); for (let i = 0; i < 9; i++) g.add(k.box(0.9, 0.1, 0.12, k.mat('#d9a05a'), [-5.65, 0.6 + i * 0.78, -2.1 - i * 0.1])); g.add(k.box(8, 0.1, 0.1, gold, [-5.7, 7.5, -3.0]));
  g.add(theke(k, 6.6, -1.2, 3.8, 1.8, 1.2, (x, y, z) => (z > 0.5 && (rest(x + 0.1, 1.2) < 0.08 || abs(y) > 0.7) ? k.mat('#6d4438') : holz), k.mat('#c98a5a')), k.tube(0.26, 0.26, 0.06, gold, [8.0, 1.82, -1.3], 18), k.tube(0.05, 0.05, 0.75, gold, [8.0, 1.86, -1.3], 8), k.sdf(S.cut(S.egg(0, 0, 0, 0.55, 0.3, 0.32), S.box(0, -0.3, 0, 1, 0.3, 1)), k.mat('#4f9a6f', { glow: 0.3 }), [[-0.7, -0.1, -0.5], [0.7, 0.4, 0.5]], 0.05, [8.0, 2.5, -1.3]), k.ball(0.15, k.mat('#fff0b8', { flat: true, glow: 1 }), [8.0, 2.52, -1.15]), k.box(0.9, 0.5, 0.6, k.mat('#c49a66'), [6.6, 2.05, -1.2]), ...[0, 1, 2, 3, 4].map((i) => k.box(0.8, 0.12, 0.03, k.mat('#fff8ea'), [6.6, 2.34, -1.4 + i * 0.1])), ...[0, 1, 2].map((i) => k.box(0.8 - i * 0.06, 0.16, 0.6, k.mat(['#c9626a', '#5f8fa8', '#d9a55a'][i]), [5.3, 1.9 + i * 0.16, -1.2])));
  const a = k.mat('#4f7f8a', platt), b = k.mat('#f0d0a0', platt), c = k.mat('#6a99a0', platt); g.add(teppich(k, -1.6, 1.4, 5.6, 1.8, (r, w) => (r > 0.92 ? b : r > 0.84 ? a : r < 0.2 ? b : rest(w * 8 / PI, 2) < 1 ? a : c)));
  g.add(tisch(k, -2.0, -0.7, 2.6, 1.2, 1.35, k.mat('#c98a5a'), holz), k.box(0.95, 0.06, 0.7, k.mat('#fff8ea', platt), [-2.4, 1.4, -0.6]), k.box(0.04, 0.09, 0.7, holz, [-2.4, 1.42, -0.6]), stuhl(k, -3.9, -0.8, holz, k.mat('#d9626a'), 1.2));
  for (const x of [-1.6, 5.5]) g.add(haengelampe(k, x, 8.0, -1.6, '#e0a44a', 0.6));
  v.add(...[0, 1, 2, 3, 4, 5].map((i) => k.box(1.3 - (i % 3) * 0.12, 0.24, 0.9, k.mat(['#c9626a', '#5f8fa8', '#d9a55a', '#7a9f6a', '#8a6fa8', '#e8d2a8'][i]), [-8.8 + (i % 2) * 0.1, 0.12 + i * 0.24, 3.1]))); void sack; void bild;
});

export default [theater, unterbuehne, speisewagen, schlafwagen, hafen, leuchtturm, werkstatt, troedel, bibliothek];
