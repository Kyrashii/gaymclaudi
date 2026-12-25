import { S, THREE, type Kit, type Mat, type Pose } from '@sprites';
import type { Tier } from '../sim/typen';
import { INK, PI, abs, cos, dreh, floor, gesicht, hypot, kasten, max, seil, sin, type Gesicht, type GesichtO, type V } from './teile';

type Paint = Mat | ((x: number, y: number, z: number) => Mat);
/** Everybody shares one skeleton; what differs is listed per animal. */
interface Bau {
  s?: number;
  /** Radii of the body and the head. */
  rumpf?: V; kopf?: V;
  kleid: Paint; aermel: Mat; hand: Mat; fuss: Mat;
  fell: Paint; schnauze?: { at: V; r: V };
  gesicht: GesichtO;
  schmuck?(b: THREE.Group, h: THREE.Group, x: { armL: THREE.Group; armR: THREE.Group; wedel: THREE.Object3D[] }): void;
  beinlos?: boolean;
  /** Twigs instead of arms. */
  aeste?: boolean;
  kopfY?: number;
}
export interface Puppe { root: THREE.Group; gesicht: Gesicht; akt(p: Pose): void }

const flach = { flat: true, soft: true } as const;
const nase = (k: Kit, at: V, r = 0.075, c = INK) => k.group([0, 0, 0], k.ball(r, k.mat(c, { weight: 2.5 }), at, [1.25, 0.85, 0.8]), k.ball(r * 0.28, k.mat('#ffffff', { ...flach, weight: 4 }), [at[0] - r * 0.4, at[1] + r * 0.35, at[2] + r * 0.6]));
/** Pair of ears, mirrored. */
const ohren = (k: Kit, at: V, r: V, out: Mat, inn: Mat, tilt: number, seed = 0.62) => [-1, 1].map((s) => { const g = k.group([at[0] * s, at[1], at[2]], k.sdf(S.egg(0, 0, 0, ...r), (x, y, z) => (z > r[2] * 0.25 && hypot(x / r[0], (y + r[1] * 0.12) / r[1]) < seed ? inn : out), [[-r[0] - 0.1, -r[1] - 0.1, -r[2] - 0.1], [r[0] + 0.1, r[1] + 0.1, r[2] + 0.1]], 0.035)); g.rotation.z = -s * tilt; return g; });
const schal = (k: Kit, m: Mat, y = 1.18, r = 0.36) => dreh(k.torus(r, 0.11, m, [0, y, 0.02]), PI / 2);
const knopf = (k: Kit, m: Mat, y: number, z = 0.46) => k.ball(0.05, m, [0, y, z], [1, 1, 0.6]);
const brille = (k: Kit, m: Mat, x: number, y: number, z: number, r: number) => k.group([0, 0, 0], ...[-1, 1].map((s) => { const t = k.torus(r, 0.028, m, [x * s, y, z]); t.rotation.y = s * 0.22; return t; }), k.box(x * 2 - r * 2 + 0.06, 0.05, 0.05, m, [0, y + 0.02, z + 0.03]));
const vorn = (y: number, w: number, z: number) => abs(y) < w && z > 0.1;

const BAU: Record<Tier, (k: Kit) => Bau> = {
  dachs(k) {
    const weiss = k.mat('#fbf1e2'), streif = k.mat('#4d4152'), grau = k.mat('#8d8391'), mantel = k.mat('#b98a5a'), dunkel = k.mat('#8f6440'), rot = k.mat('#c94f57'), gold = k.mat('#f3c14f', { weight: 1.6 }), hut = k.mat('#6b4a5c'), band = k.mat('#c94f57', { weight: 1.5 });
    return {
      s: 1.06, rumpf: [0.56, 0.6, 0.48], kopf: [0.6, 0.54, 0.54], aermel: mantel, hand: streif, fuss: k.mat('#5a3c3a'),
      kleid: (x, y, z) => (z > 0.2 && abs(x) < 0.035 ? dunkel : y < -0.47 ? dunkel : mantel),
      fell: (x, y, z) => (abs(abs(x) - 0.26 - max(0, -z) * 0.1) < 0.125 && z > -0.3 && y > -0.36 ? streif : z < -0.1 ? grau : weiss),
      schnauze: { at: [0, -0.16, 0.42], r: [0.24, 0.19, 0.28] },
      gesicht: { x: 0.25, y: 0.05, z: 0.49, r: 0.085, rand: '#fff6e6', braue: '#4d4152', wange: '#f3a49c', mund: [0, -0.27, 0.62], breit: 1.1 },
      schmuck(b, h) {
        h.add(nase(k, [0, -0.1, 0.71], 0.095), ...ohren(k, [0.44, 0.4, -0.08], [0.16, 0.16, 0.1], streif, weiss, 0.4));
        // Bowler hat and a scarf somebody knitted for him.
        const m = k.group([0, 0.47, -0.02], k.lathe([[0, 0.38], [0.2, 0.36], [0.36, 0.24], [0.4, 0.05], [0.62, 0.0], [0.64, 0.05], [0.6, 0.07]], (_x, y) => (y > 0.06 && y < 0.15 ? band : hut), [0, 0, 0], 36)); m.rotation.set(-0.1, 0, 0.09); h.add(m);
        b.add(schal(k, rot, 0.5, 0.4), k.sdf(S.limb([0.16, 0.42, 0.4], [0.24, 0.02, 0.5], 0.09, 0.11), (_x, y) => (floor(y * 9) % 2 ? rot : k.mat('#f0d9a8')), [[-0.05, -0.2, 0.2], [0.45, 0.6, 0.7]], 0.04));
        for (const s of [-1, 1]) b.add(dreh(k.box(0.2, 0.3, 0.05, dunkel, [0.17 * s, 0.25, 0.45]), -0.3, 0, s * 0.45), k.ball(0.045, gold, [0.15 * s, -0.08, 0.49]), k.ball(0.045, gold, [0.15 * s, -0.3, 0.46]));
      },
    };
  },
  daune(k) {
    const gelb = k.mat('#ffd95c'), hell = k.mat('#fff0a8'), karo = k.mat('#a8745a'), karo2 = k.mat('#7f5348'), karo3 = k.mat('#c99a72'), rot = k.mat('#e2596a'), glas = k.mat('#c9f0ff', { weight: 1.4 }), gold = k.mat('#f3c14f', { weight: 1.6 });
    return {
      s: 0.8, rumpf: [0.5, 0.48, 0.46], kopf: [0.6, 0.56, 0.54], kleid: (x, y, z) => (z > 0.24 && hypot(x, y + 0.05) < 0.27 ? hell : gelb), aermel: gelb, hand: gelb, fuss: k.mat('#f39237'), fell: gelb, kopfY: 1.5,
      gesicht: { x: 0.26, y: 0.0, z: 0.48, r: 0.115, mund: [0, -0.2, 0.55], wange: '#ffab6b', schnabel: { farbe: '#f58a2e', at: [0, -0.17, 0.47], w: 0.21, h: 0.095, l: 0.26 } },
      schmuck(b, h, x) {
        // A deerstalker, two sizes too big.
        const f = (px: number, _y: number, z: number) => { const a = floor((px + 5) * 5.5) % 2, c = floor((z + _y * 0.7 + 5) * 5.5) % 2; return a && c ? karo2 : a || c ? karo : karo3; };
        const cap = k.group([0, 0.24, -0.02], k.sdf(S.melt(0.05, S.cut(S.egg(0, 0, 0, 0.66, 0.52, 0.62), S.box(0, -0.5, 0, 1, 0.5, 1)), S.egg(0, 0.02, 0.62, 0.34, 0.05, 0.24), S.egg(0, 0.02, -0.62, 0.34, 0.05, 0.22)), f, [[-0.8, -0.15, -1], [0.8, 0.65, 1]], 0.04), k.ball(0.07, rot, [0, 0.53, 0]));
        for (const s of [-1, 1]) cap.add(dreh(k.sdf(S.egg(0, 0, 0, 0.09, 0.27, 0.2), f, [[-0.2, -0.4, -0.35], [0.2, 0.4, 0.35]], 0.04, [0.64 * s, 0.02, -0.02]), 0, 0, s * 0.25));
        cap.rotation.set(-0.06, 0, -0.1); h.add(cap);
        b.add(schal(k, rot, 0.4, 0.36), k.sdf(S.limb([-0.14, 0.32, 0.36], [-0.2, 0.06, 0.45], 0.07, 0.09), rot, [[-0.4, -0.1, 0.2], [0.05, 0.5, 0.6]], 0.04));
        x.wedel.push(b.children[b.children.push(k.group([0, -0.1, -0.42], k.sdf(S.limb([0, 0, 0], [0, 0.22, -0.2], 0.17, 0.06), gelb, [[-0.3, -0.3, -0.4], [0.3, 0.4, 0.3]], 0.04))) - 1]);
        const lupe = k.group([0.12, -0.42, 0.16], k.tube(0.03, 0.035, 0.24, karo2, [0, -0.1, 0], 10), k.torus(0.15, 0.035, gold, [0, 0.29, 0]), k.ball(0.14, glas, [0, 0.29, 0], [1, 1, 0.15])); lupe.rotation.set(-0.2, 0, -0.35); x.armR.add(lupe);
      },
    };
  },
  pauline(k) {
    const creme = k.mat('#fbe0bd'), stachel = k.mat('#8a5b49'), spitze = k.mat('#c99a78'), rosa = k.mat('#f08fa6'), weiss = k.mat('#fff9f0'), haube = k.mat('#ffffff');
    return {
      rumpf: [0.58, 0.58, 0.5], kopf: [0.55, 0.5, 0.5], kleid: (x, y, z) => (z > 0.12 && abs(x) < 0.36 - max(0, y) * 0.4 && y < 0.34 ? weiss : rosa), aermel: rosa, hand: creme, fuss: k.mat('#b06a5a'), fell: creme, schnauze: { at: [0, -0.1, 0.42], r: [0.19, 0.15, 0.26] },
      gesicht: { x: 0.24, y: 0.05, z: 0.44, r: 0.095, mund: [0, -0.23, 0.54], wange: '#f59a94', wimpern: true },
      schmuck(b, h) {
        h.add(nase(k, [0, -0.05, 0.68], 0.075), ...ohren(k, [0.42, 0.22, 0.1], [0.14, 0.14, 0.08], creme, k.mat('#f2a08f'), 0.5));
        const dorn = (g: THREE.Group, n: number, R: V, c: V, l: number, ok: (d: V) => boolean) => { for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d: V = [cos(a) * q, y, sin(a) * q]; if (!ok(d)) continue; const m = k.tube(0.1, 0.012, l, (_x, h2) => (h2 > l * 0.66 ? spitze : stachel), [c[0] + d[0] * R[0], c[1] + d[1] * R[1], c[2] + d[2] * R[2]], 9); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[0], d[1] + 0.25, d[2] - 0.35).normalize()); g.add(m); } };
        dorn(h, 90, [0.5, 0.46, 0.46], [0, 0.04, -0.06], 0.34, (d) => d[2] < 0.25 && d[1] > -0.5 - d[2] && !(d[1] > 0.72)); dorn(b, 80, [0.52, 0.52, 0.42], [0, 0, -0.06], 0.32, (d) => d[2] < -0.12);
        const t = k.group([0, 0.42, 0.06], k.tube(0.3, 0.31, 0.16, haube, [0, 0, 0], 24), k.sdf(S.melt(0.1, S.ball(-0.18, 0.28, 0, 0.22), S.ball(0.18, 0.28, 0, 0.22), S.ball(0, 0.36, 0.05, 0.24), S.ball(0, 0.28, -0.15, 0.2)), haube, [[-0.5, 0, -0.45], [0.5, 0.7, 0.4]], 0.04)); t.rotation.z = -0.12; h.add(t);
        b.add(k.box(0.24, 0.16, 0.03, rosa, [0.02, -0.1, 0.51]));
      },
    };
  },
  fridolin(k) {
    const gruen = k.mat('#7cc25e'), hell = k.mat('#d9efa4'), blau = k.mat('#4f7fd0'), dunkel = k.mat('#37568f'), gold = k.mat('#ffd35e', { weight: 1.8 }), leder = k.mat('#a8693f'), papier = k.mat('#fff6e2');
    return {
      rumpf: [0.5, 0.54, 0.44], kopf: [0.66, 0.44, 0.52], kleid: (_x, y) => (y < -0.4 ? dunkel : blau), aermel: blau, hand: gruen, fuss: gruen, fell: (_x, y, z) => (y < -0.14 && z > 0.05 ? hell : gruen),
      gesicht: { x: 0.33, y: 0.4, z: 0.3, r: 0.13, rand: '#fffdf0', mund: [0, -0.08, 0.53], breit: 2.1, wange: '#f5a37e', dreh: 0.15, braue: '#3f7a3a' },
      schmuck(b, h) {
        for (const s of [-1, 1]) h.add(k.ball(0.23, gruen, [0.33 * s, 0.38, 0.12]));
        const cap = k.group([0, 0.42, -0.14], k.lathe([[0, 0.3], [0.3, 0.29], [0.36, 0.2], [0.27, 0.05], [0.27, 0]], (_x, y) => (y < 0.09 ? dunkel : blau), [0, 0, 0], 30), dreh(k.ball(0.28, dunkel, [0, 0.03, 0.2], [1, 0.1, 0.7]), 0.15), k.ball(0.06, gold, [0, 0.16, 0.32], [1, 1, 0.4])); cap.rotation.x = -0.06; h.add(cap);
        for (const y of [0.18, -0.05, -0.28]) b.add(knopf(k, gold, y, 0.44));
        b.add(seil(k, [[-0.42, 0.42, 0.1], [0, 0.12, 0.47], [0.4, -0.2, 0.3], [0.5, -0.24, 0]], 0.04, leder), kasten(k, 0.24, 0.42, 0.5, leder, [0.6, -0.55, 0.05], 0.06, 0.05), dreh(k.box(0.04, 0.26, 0.34, papier, [0.58, -0.05, 0.06]), 0, 0, 0.1), dreh(k.box(0.04, 0.24, 0.3, k.mat('#ffd9e0'), [0.66, -0.08, 0.0]), 0.2));
      },
    };
  },
  estella(k) {
    const schwarz = k.mat('#3c3a5c'), glanz = k.mat('#4f6fb8'), weiss = k.mat('#fdf6f0'), lila = k.mat('#b06ac0'), lila2 = k.mat('#8a4c9c'), perle = k.mat('#fff3dc', { weight: 2 }), gold = k.mat('#ffd35e', { weight: 2, glow: 0.25 });
    return {
      rumpf: [0.48, 0.56, 0.44], kopf: [0.52, 0.5, 0.48], kleid: (x, y, z) => (y > 0.12 && z > 0 && abs(x) < 0.3 ? weiss : y < -0.42 ? lila2 : lila), aermel: schwarz, hand: glanz, fuss: k.mat('#3a3148'), fell: (_x, y, z) => (z < -0.18 && y > 0 ? glanz : schwarz),
      gesicht: { x: 0.24, y: 0.05, z: 0.4, r: 0.095, rand: '#fdf6f0', mund: [0, -0.1, 0.5], wange: '#c77fb0', wimpern: true, braue: '#fdf6f0', schnabel: { farbe: '#f0b04a', at: [0, -0.1, 0.42], w: 0.13, h: 0.1, l: 0.34 } },
      schmuck(b, h, x) {
        for (let i = 0; i < 13; i++) { const a = -1.5 + i * 0.25; b.add(k.ball(0.058, perle, [sin(a) * 0.36, 0.42 - cos(a) * 0.14, cos(a) * 0.34 + 0.06])); }
        b.add(k.ball(0.08, gold, [0, 0.22, 0.46]));
        const hut = k.group([0.1, 0.42, 0], dreh(k.lathe([[0, 0.16], [0.24, 0.15], [0.27, 0.02], [0.5, 0], [0.5, 0.04]], (_x, y) => (y > 0.03 && y < 0.09 ? k.mat('#ffd35e') : lila), [0, 0, 0], 30)), k.sdf(S.melt(0.05, S.limb([0.12, 0.1, -0.05], [0.3, 0.5, -0.2], 0.05, 0.1), S.limb([0.3, 0.5, -0.2], [0.55, 0.55, -0.35], 0.1, 0.04)), k.mat('#7fd0d8'), [[-0.1, -0.05, -0.55], [0.75, 0.8, 0.15]], 0.04)); hut.rotation.z = -0.2; h.add(hut);
        const tail = k.group([0, -0.25, -0.38], k.sdf(S.limb([0, 0, 0], [0, 0.1, -0.85], 0.17, 0.1), (px) => (abs(px) < 0.07 ? glanz : schwarz), [[-0.3, -0.25, -1.1], [0.3, 0.35, 0.25]], 0.04)); b.add(tail); x.wedel.push(tail);
        for (const s of [-1, 1]) h.add(k.ball(0.055, gold, [0.49 * s, -0.16, 0.08]));
      },
    };
  },
  pips(k) {
    const grau = k.mat('#b9b0c4'), hell = k.mat('#f3e9ee'), rosa = k.mat('#f5a9b8'), rot = k.mat('#e8604c'), weiss = k.mat('#fff6e8'), blau = k.mat('#4c78b8');
    return {
      s: 0.72, rumpf: [0.46, 0.46, 0.42], kopf: [0.56, 0.52, 0.5], kleid: (_x, y) => (y < -0.2 ? blau : floor((y + 2) * 8) % 2 ? rot : weiss), aermel: rot, hand: grau, fuss: k.mat('#8a5a48'), fell: (x, y, z) => (hypot(x, y + 0.2) < 0.25 && z > 0.2 ? hell : grau), schnauze: { at: [0, -0.16, 0.38], r: [0.18, 0.14, 0.2] }, kopfY: 1.46,
      gesicht: { x: 0.23, y: 0.02, z: 0.45, r: 0.11, mund: [0, -0.27, 0.52], wange: '#f79aa8' },
      schmuck(b, h, x) {
        h.add(...ohren(k, [0.5, 0.42, -0.08], [0.33, 0.34, 0.08], grau, rosa, 0.3, 0.72), nase(k, [0, -0.12, 0.6], 0.07, '#e06a80'));
        const cap = k.group([0, 0.4, 0.02], k.sdf(S.cut(S.egg(0, 0, 0, 0.36, 0.28, 0.36), S.box(0, -0.3, 0, 1, 0.3, 1)), blau, [[-0.5, -0.1, -0.5], [0.5, 0.4, 0.5]], 0.035), dreh(k.ball(0.27, blau, [0, 0.03, 0.34], [1, 0.12, 0.8]), 0.1), k.ball(0.045, rot, [0, 0.28, 0])); cap.rotation.z = 0.14; h.add(cap);
        b.add(kasten(k, 0.5, 0.5, 0.24, k.mat('#5fa88a'), [0, -0.2, -0.5], 0.09, 0.05), ...[-1, 1].map((s) => seil(k, [[0.22 * s, 0.34, -0.3], [0.27 * s, 0.34, 0.2], [0.27 * s, -0.05, 0.36]], 0.045, k.mat('#4a8a72'), 14)));
        const tail = k.group([0.06, -0.3, -0.36], seil(k, [[0, 0, 0], [0.3, 0.05, -0.25], [0.55, 0.3, -0.2], [0.6, 0.55, -0.05]], 0.04, rosa)); b.add(tail); x.wedel.push(tail);
      },
    };
  },
  kasimir(k) {
    const fell = k.mat('#8f7fb0'), dunkel = k.mat('#6d5c92'), hell = k.mat('#f2e8f5'), frack = k.mat('#3b3458'), rot = k.mat('#d04a62'), rosa = k.mat('#e59ab8'), gold = k.mat('#ffd35e', { weight: 1.8 });
    return {
      s: 1.03, rumpf: [0.55, 0.62, 0.48], kopf: [0.62, 0.52, 0.52], kleid: (x, y, z) => (z > 0.1 && abs(x) < 0.2 + y * 0.1 ? hell : frack), aermel: frack, hand: hell, fuss: k.mat('#2f2944'),
      fell: (x, y, z) => (y > 0.2 && abs(x) < 0.3 && abs(sin(x * 16)) > 0.8 ? dunkel : hypot(x, y + 0.22) < 0.24 && z > 0.2 ? hell : fell), schnauze: { at: [0, -0.16, 0.42], r: [0.22, 0.15, 0.17] },
      gesicht: { x: 0.26, y: 0.03, z: 0.48, r: 0.1, mund: [0, -0.27, 0.56], wange: '#d98ab0', braue: '#4b3d70' },
      schmuck(b, h, x) {
        for (const s of [-1, 1]) {
          h.add(k.sdf(S.limb([0.36 * s, 0.32, -0.02], [0.5 * s, 0.68, -0.04], 0.2, 0.03), (_x, _y, z) => (z > 0.07 ? rosa : fell), [[-0.8, 0, -0.35], [0.8, 0.85, 0.35]], 0.04));
          for (const y of [0, 1]) h.add(dreh(k.box(0.4, 0.022, 0.022, k.mat('#fffaf0', { weight: 1.6, soft: true }), [0.5 * s, -0.16 - y * 0.08, 0.42]), 0, -s * 0.4, s * (0.12 - y * 0.24)));
          b.add(k.sdf(S.melt(0.04, S.limb([0, 0, 0], [0.2 * s, 0.07, 0], 0.04, 0.09), S.limb([0, 0, 0], [0.2 * s, -0.07, 0], 0.04, 0.09)), rot, [[-0.4, -0.25, -0.15], [0.4, 0.25, 0.15]], 0.03, [0, 0.42, 0.44]));
        }
        h.add(nase(k, [0, -0.09, 0.59], 0.06, '#c4567c')); b.add(k.ball(0.06, rot, [0, 0.42, 0.48]), knopf(k, gold, 0.12, 0.5), knopf(k, gold, -0.1, 0.52));
        b.add(k.sdf((X, Y, Z) => abs(hypot(X * 0.95, Z + 0.02) - 0.56 - max(0, 0.3 - Y) * 0.16) - 0.035 + (Z > -0.05 ? 1 : 0), (_x, _y, z) => (hypot(_x, z) < 0.58 + max(0, 0.3 - _y) * 0.16 ? rot : frack), [[-1, -0.75, -1], [1, 0.45, 0.1]], 0.05));
        const tail = k.group([0.1, -0.4, -0.5], seil(k, [[0, 0, 0], [0.45, 0, -0.2], [0.75, 0.35, -0.1], [0.7, 0.8, 0], [0.9, 1, 0.05]], 0.085, fell)); b.add(tail); x.wedel.push(tail);
      },
    };
  },
  ottilie(k) {
    const braun = k.mat('#a87a5c'), dunkel = k.mat('#7a5446'), hell = k.mat('#f7e3c4'), tuch = k.mat('#4f9a8f'), tuch2 = k.mat('#f0c56a', { weight: 1.3 }), gold = k.mat('#e8b04a', { weight: 1.8 });
    return {
      rumpf: [0.58, 0.62, 0.5], kopf: [0.66, 0.54, 0.5], beinlos: true, kleid: (x, y, z) => (z > 0.15 && hypot(x * 0.9, y + 0.12) < 0.4 ? (sin(y * 22) * cos(x * 16) > 0.45 ? braun : hell) : braun), aermel: dunkel, hand: braun, fuss: k.mat('#eaa13c'), fell: (x, y, z) => (z > 0.1 && (hypot(x - 0.25, y) < 0.27 || hypot(x + 0.25, y) < 0.27) ? hell : braun),
      gesicht: { x: 0.25, y: 0.02, z: 0.47, r: 0.13, mund: [0, -0.2, 0.5], wange: null, braue: '#7a5446', schnabel: { farbe: '#eaa13c', at: [0, -0.18, 0.46], w: 0.085, h: 0.11, l: 0.17 } },
      schmuck(b, h) {
        for (const s of [-1, 1]) h.add(k.sdf(S.limb([0.32 * s, 0.36, 0.05], [0.56 * s, 0.74, 0], 0.16, 0.03), dunkel, [[-0.85, 0.1, -0.3], [0.85, 0.9, 0.35]], 0.04));
        h.add(brille(k, gold, 0.255, 0.01, 0.54, 0.225));
        b.add(k.sdf(S.egg(0, 0.36, 0, 0.56, 0.24, 0.5), (x, y, z) => (sin(Math.atan2(z, x) * 14) > 0.6 && y < 0.34 ? tuch2 : tuch), [[-0.7, 0.05, -0.65], [0.7, 0.7, 0.65]], 0.045), k.ball(0.08, k.mat('#e0607a', { weight: 1.6 }), [0, 0.28, 0.5]));
      },
    };
  },
  wendelin(k) {
    const haut = k.mat('#a88f86'), hell = k.mat('#d9c2ae'), zahn = k.mat('#fffaf0'), frack = k.mat('#4a5c86'), weste = k.mat('#e8c27a'), gold = k.mat('#ffcf4a', { weight: 1.8, glow: 0.2 }), hut = k.mat('#3d3a55'), rot = k.mat('#c94f57', { weight: 1.4 });
    return {
      s: 1.14, rumpf: [0.74, 0.66, 0.62], kopf: [0.58, 0.52, 0.52], kleid: (x, y, z) => (z > 0.25 && abs(x) < 0.33 ? weste : y < -0.5 ? hut : frack), aermel: frack, hand: haut, fuss: k.mat('#2f2b42'), fell: haut,
      gesicht: { x: 0.24, y: 0.1, z: 0.46, r: 0.085, mund: [0, -0.34, 0.5], wange: '#e8968c', braue: '#6d5750', breit: 1 },
      schmuck(b, h) {
        for (const s of [-1, 1]) h.add(k.sdf(S.egg(0.14 * s, -0.14, 0.46, 0.2, 0.15, 0.17), hell, [[-0.4, -0.35, 0.2], [0.4, 0.1, 0.7]], 0.035), k.sdf(S.limb([0.15 * s, -0.24, 0.52], [0.17 * s, -0.62, 0.5], 0.06, 0.025), zahn, [[-0.3, -0.75, 0.35], [0.3, -0.1, 0.65]], 0.03), ...[0, 1, 2].map((i) => dreh(k.box(0.26, 0.022, 0.022, k.mat('#6d5750', { weight: 1.5, soft: true }), [0.36 * s, -0.1 - i * 0.07, 0.52]), 0, -s * 0.4, s * (0.2 - i * 0.2))));
        h.add(nase(k, [0, -0.02, 0.6], 0.08));
        const z = k.group([0.04, 0.42, -0.04], k.lathe([[0, 0.5], [0.32, 0.5], [0.3, 0.05], [0.5, 0], [0.52, 0.05]], (_x, y) => (y > 0.06 && y < 0.17 ? rot : hut), [0, 0, 0], 32)); z.rotation.z = -0.1; h.add(z);
        for (let i = 0; i < 13; i++) { const a = -1.5 + i * 0.25; b.add(k.ball(0.065, gold, [sin(a) * 0.52, 0.34 - cos(a) * 0.24, cos(a) * 0.5 + 0.1])); }
        b.add(dreh(k.tube(0.14, 0.14, 0.05, gold, [0, 0.0, 0.62], 20), PI / 2), knopf(k, gold, -0.25, 0.62));
      },
    };
  },
  finja(k) {
    const orange = k.mat('#ee8440'), weiss = k.mat('#fff3e2'), dunkel = k.mat('#5a3a44'), blau = k.mat('#4aa0a6'), gelb = k.mat('#ffd76a'), glas = k.mat('#bff0f5', { weight: 1.5 }), leder = k.mat('#8a5a4a'), stahl = k.mat('#c5cad8');
    return {
      rumpf: [0.48, 0.55, 0.42], kopf: [0.62, 0.5, 0.52], kleid: (x, y, z) => (y > 0.16 && !(z > 0.1 && abs(x) < 0.28 && y < 0.34) ? gelb : blau), aermel: gelb, hand: dunkel, fuss: leder, fell: (x, y, z) => (y < -0.1 && z > 0 && abs(x) > 0.1 ? weiss : orange), schnauze: { at: [0, -0.17, 0.44], r: [0.17, 0.13, 0.27] },
      gesicht: { x: 0.25, y: 0.03, z: 0.46, r: 0.1, mund: [0, -0.27, 0.57], wange: '#f7a07a', wimpern: true, braue: '#8a4226' },
      schmuck(b, h, x) {
        h.add(nase(k, [0, -0.11, 0.71], 0.07));
        for (const s of [-1, 1]) h.add(k.sdf(S.limb([0.36 * s, 0.32, -0.02], [0.52 * s, 0.76, -0.04], 0.21, 0.03), (_x, y, z) => (y > 0.6 ? dunkel : z > 0.07 ? weiss : orange), [[-0.8, 0, -0.35], [0.8, 0.9, 0.35]], 0.04), dreh(k.tube(0.15, 0.15, 0.1, leder, [0.18 * s, 0.36, 0.37], 20), 1.05), dreh(k.tube(0.115, 0.115, 0.03, glas, [0.18 * s, 0.4, 0.45], 20), 1.05));
        h.add(dreh(k.torus(0.56, 0.035, leder, [0, 0.28, 0]), PI / 2 - 0.25));
        for (const s of [-1, 1]) b.add(seil(k, [[0.24 * s, 0.24, 0.38], [0.28 * s, 0.46, 0.2], [0.24 * s, 0.4, -0.25]], 0.05, blau, 14), k.ball(0.05, k.mat('#ffcf4a', { weight: 2 }), [0.23 * s, 0.24, 0.41]));
        b.add(k.box(0.26, 0.2, 0.04, k.mat('#3c868e'), [0, -0.08, 0.44]));
        const tail = k.group([0.05, -0.3, -0.35], k.sdf(S.melt(0.15, S.limb([0, 0, 0], [0.4, 0.1, -0.35], 0.12, 0.24), S.limb([0.4, 0.1, -0.35], [0.72, 0.62, -0.35], 0.24, 0.06)), (_x, y) => (y > 0.36 ? weiss : orange), [[-0.25, -0.3, -0.8], [1, 0.9, 0.2]], 0.045)); b.add(tail); x.wedel.push(tail);
        const w = k.group([0.1, -0.42, 0.14], k.box(0.07, 0.42, 0.05, stahl, [0, 0.02, 0]), k.sdf(S.cut(S.ball(0, 0, 0, 0.12), S.box(0, 0.12, 0, 0.05, 0.13, 0.3)), stahl, [[-0.2, -0.2, -0.05], [0.2, 0.2, 0.05]], 0.025, [0, 0.28, 0])); w.rotation.z = -0.4; x.armR.add(w);
      },
    };
  },
  hanno(k) {
    const fell = k.mat('#d8b890'), hell = k.mat('#fdf0dc'), rosa = k.mat('#f3a9a5'), latz = k.mat('#6b8f4e'), hemd = k.mat('#f2d06b'), stroh = k.mat('#f3cf78'), stroh2 = k.mat('#d9a94f'), moehre = k.mat('#f5832f', { weight: 1.4 }), kraut = k.mat('#6cb552', { weight: 1.6 });
    return {
      rumpf: [0.5, 0.56, 0.44], kopf: [0.54, 0.52, 0.48], kleid: (x, y, z) => (y > 0.12 && !(z > 0.1 && abs(x) < 0.28 && y < 0.34) ? hemd : latz), aermel: hemd, hand: fell, fuss: k.mat('#8a6a4a'), fell: (x, y, z) => (hypot(x, y + 0.22) < 0.24 && z > 0.15 ? hell : fell), schnauze: { at: [0, -0.17, 0.38], r: [0.2, 0.15, 0.16] },
      gesicht: { x: 0.24, y: 0.02, z: 0.42, r: 0.1, mund: [0, -0.28, 0.5], wange: '#f5a08e', braue: '#8f6b48' },
      schmuck(b, h, x) {
        h.add(nase(k, [0, -0.11, 0.54], 0.055, '#d9687a'), ...[-0.045, 0.045].map((q) => k.box(0.075, 0.11, 0.03, k.mat('#ffffff', { ...flach, weight: 2.4 }), [q, -0.36, 0.5])));
        const o = [-1, 1].map((s) => { const g = k.group([0.22 * s, 0.42, -0.08], k.sdf(S.egg(0, 0.42, 0, 0.13, 0.5, 0.09), (X, y, z) => (z > 0.03 && abs(X) < 0.07 && y < 0.8 ? rosa : fell), [[-0.25, -0.2, -0.2], [0.25, 1.05, 0.2]], 0.035)); g.rotation.z = -s * 0.2; h.add(g); return g; }); o[1].rotation.z = -0.75; x.wedel.push(o[0]);
        const hut = k.group([0, 0.38, 0], k.lathe([[0, 0.24], [0.26, 0.22], [0.34, 0.04], [0.74, -0.06], [0.75, 0], [0.34, 0.08]], (X, y, z) => (y > 0.05 && y < 0.13 && hypot(X, z) < 0.36 ? k.mat('#d9626a') : floor(Math.atan2(z, X) * 9) % 2 ? stroh : stroh2), [0, 0, 0], 72)); hut.rotation.set(-0.16, 0, 0.08); h.add(hut);
        for (const s of [-1, 1]) b.add(seil(k, [[0.24 * s, 0.24, 0.38], [0.28 * s, 0.46, 0.2], [0.24 * s, 0.42, -0.25]], 0.05, latz, 14));
        b.add(k.box(0.28, 0.2, 0.05, k.mat('#5a7a42'), [0.02, -0.02, 0.44]), dreh(k.tube(0.05, 0.09, 0.26, moehre, [0.06, 0.0, 0.48], 12), 0.1, 0, -0.2), ...[-1, 0, 1].map((i) => dreh(k.tube(0.03, 0.012, 0.2, kraut, [0.1 + i * 0.03, 0.24, 0.48], 8), 0.1, 0, -0.2 - i * 0.4)));
        b.add(k.ball(0.17, hell, [0, -0.32, -0.46]));
      },
    };
  },
  schorsch(k) {
    const haut = k.mat('#8fb878'), hell = k.mat('#dbe6a6'), panzer = k.mat('#8a6a4c'), platte = k.mat('#b08a5c'), blau = k.mat('#3f5f8f'), gold = k.mat('#ffcf4a', { weight: 1.8 }), bart = k.mat('#fff8ee');
    return {
      rumpf: [0.54, 0.56, 0.42], kopf: [0.5, 0.48, 0.48], kleid: (x, _y, z) => (z > 0.1 && abs(x) < 0.05 ? k.mat('#2f466c') : blau), aermel: blau, hand: haut, fuss: haut, fell: (_x, y, z) => (y < -0.1 && z > 0.05 ? hell : haut), schnauze: { at: [0, -0.12, 0.36], r: [0.25, 0.17, 0.2] },
      gesicht: { x: 0.24, y: 0.07, z: 0.41, r: 0.085, mund: [0, -0.33, 0.47], wange: '#eda488', braue: '#fff8ee' },
      schmuck(b, h) {
        // Bushy moustache, station cap and the shell that never leaves him.
        for (const s of [-1, 1]) h.add(k.sdf(S.limb([0.05 * s, -0.17, 0.55], [0.3 * s, -0.27, 0.42], 0.1, 0.05), bart, [[-0.5, -0.45, 0.2], [0.5, 0, 0.75]], 0.035));
        h.add(brille(k, gold, 0.24, 0.05, 0.48, 0.15));
        const cap = k.group([0, 0.36, -0.02], k.lathe([[0, 0.27], [0.42, 0.25], [0.44, 0.17], [0.4, 0.12], [0.4, 0]], (_x, y) => (y < 0.11 ? k.mat('#c94f57') : blau), [0, 0, 0], 32), dreh(k.ball(0.3, k.mat('#2b2d45'), [0, 0, 0.34], [1, 0.1, 0.7]), 0.2), k.ball(0.07, gold, [0, 0.17, 0.4], [1, 1, 0.4])); cap.rotation.x = -0.08; h.add(cap);
        b.add(k.sdf(S.egg(0, -0.02, -0.34, 0.72, 0.72, 0.42), (x, y, z) => { if (z > -0.18) return hell; const u = x * 2.3 + (floor(y * 2.4 + 9) % 2) * 0.5, v = y * 2.4; return abs(u - Math.round(u)) < 0.1 || abs(v - floor(v) - 0.5) > 0.42 ? panzer : platte; }, [[-0.9, -0.9, -0.95], [0.9, 0.85, 0.2]], 0.045));
        for (const s of [-1, 1]) for (const y of [0.16, -0.08, -0.32]) b.add(k.ball(0.045, gold, [0.16 * s, y, 0.42]));
      },
    };
  },
  rocco(k) {
    const grau = k.mat('#9a94a6'), maske = k.mat('#4a4358'), hell = k.mat('#f0eaf0'), hemd = k.mat('#7fc4e0'), schuerze = k.mat('#fff3d9'), tuch = k.mat('#e8705a'), punkt = k.mat('#fff3d9', { weight: 2 });
    return {
      rumpf: [0.56, 0.58, 0.48], kopf: [0.62, 0.5, 0.52], kleid: (x, y, z) => (z > 0.08 && abs(x) < 0.34 && y < 0.2 ? schuerze : floor((x + 5) * 7) % 2 ? hemd : k.mat('#a5d9ec')), aermel: hemd, hand: maske, fuss: k.mat('#5d4a52'),
      fell: (x, y, z) => { const d = hypot(abs(x) - 0.25, (y - 0.02) * 1.35 + (abs(x) - 0.25) * 0.4); return z > 0 && d < 0.19 ? maske : z > 0 && d < 0.29 ? hell : hypot(x, y + 0.24) < 0.22 && z > 0.2 ? hell : grau; }, schnauze: { at: [0, -0.17, 0.42], r: [0.18, 0.13, 0.2] },
      gesicht: { x: 0.25, y: 0.02, z: 0.48, r: 0.085, rand: '#fffaf5', mund: [0, -0.29, 0.52], wange: '#d9a0b8', braue: '#f0eaf0' },
      schmuck(b, h, x) {
        h.add(nase(k, [0, -0.11, 0.62], 0.075), ...ohren(k, [0.45, 0.4, -0.05], [0.19, 0.2, 0.09], grau, hell, 0.4));
        h.add(k.sdf((X, Y, Z) => abs(S.egg(0, 0, 0, 0.64, 0.53, 0.54)(X, Y, Z)) - 0.035 + (Y < 0.24 || Y > 0.4 ? 0.2 : 0), (X, _y, Z) => (sin(Math.atan2(Z, X) * 13) > 0.55 ? punkt : tuch), [[-0.75, 0.15, -0.7], [0.75, 0.5, 0.7]], 0.04), k.sdf(S.melt(0.04, S.limb([0.5, 0.32, -0.3], [0.78, 0.42, -0.34], 0.05, 0.09), S.limb([0.5, 0.32, -0.3], [0.76, 0.2, -0.34], 0.05, 0.08)), tuch, [[0.35, 0, -0.55], [0.95, 0.6, -0.1]], 0.035));
        const tail = k.group([0.05, -0.32, -0.42], k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0.42, 0.08, -0.28], 0.13, 0.2), S.limb([0.42, 0.08, -0.28], [0.74, 0.6, -0.28], 0.2, 0.1)), (X, y) => (floor((X + y) * 4.4) % 2 ? maske : grau), [[-0.25, -0.25, -0.65], [1, 0.85, 0.2]], 0.045)); b.add(tail); x.wedel.push(tail);
        b.add(k.box(0.3, 0.2, 0.04, hemd, [0, -0.16, 0.48]));
      },
    };
  },
  olga(k) {
    const fell = k.mat('#9a6a4c'), dunkel = k.mat('#7a5040'), hell = k.mat('#f7e2c6'), pulli = k.mat('#c9505f'), weiss = k.mat('#fff6ea', { weight: 1.4 }), mz = k.mat('#4f9a9a'), mz2 = k.mat('#fff3dc');
    return {
      rumpf: [0.52, 0.6, 0.46], kopf: [0.6, 0.47, 0.5], aermel: pulli, hand: dunkel, fuss: k.mat('#5a4452'),
      kleid: (x, y) => { const u = rest(x, 0.24) - 0.12, w = rest(y - 0.02, 0.4) - 0.2; return y < -0.44 ? mz : abs(w) > 0.155 && abs(w) < 0.19 ? weiss : abs(u) + abs(w) < 0.075 ? weiss : pulli; },
      fell: (x, y, z) => (z > 0 && y < 0.02 && hypot(x, (y + 0.2) * 1.2) < 0.36 ? hell : fell), schnauze: { at: [0, -0.13, 0.38], r: [0.27, 0.17, 0.2] },
      gesicht: { x: 0.26, y: 0.06, z: 0.43, r: 0.1, mund: [0, -0.24, 0.54], breit: 1.2, wange: '#f59a88', wimpern: true, braue: '#5f3d30' },
      schmuck(b, h, x) {
        h.add(nase(k, [0, -0.04, 0.6], 0.095), ...ohren(k, [0.55, 0.12, -0.04], [0.12, 0.12, 0.08], dunkel, hell, 0.5));
        for (const s of [-1, 1]) for (const y of [0, 1]) h.add(dreh(k.box(0.26, 0.022, 0.022, k.mat('#fff6ea', { ...flach, weight: 1.6 }), [0.36 * s, -0.14 - y * 0.07, 0.47]), 0, -s * 0.4, s * (0.12 - y * 0.24)));
        // Knitted hat with a bobble.
        const m = k.group([0, 0.2, -0.02], k.sdf(S.cut(S.egg(0, 0, 0, 0.62, 0.52, 0.55), S.box(0, -0.5, 0, 1, 0.5, 1)), (X, y, z) => (y < 0.13 ? mz2 : sin(Math.atan2(z, X) * 12) * 0.05 + y > 0.24 && sin(Math.atan2(z, X) * 12) * 0.05 + y < 0.33 ? mz2 : mz), [[-0.75, -0.1, -0.7], [0.75, 0.65, 0.7]], 0.04), k.ball(0.17, mz2, [0, 0.57, 0])); m.rotation.set(-0.12, 0, 0.1); h.add(m);
        const tail = k.group([0.05, -0.36, -0.36], k.sdf(S.limb([0, 0, 0], [0.62, 0.02, -0.45], 0.2, 0.07), fell, [[-0.3, -0.3, -0.8], [0.9, 0.3, 0.25]], 0.045)); b.add(tail); x.wedel.push(tail);
      },
    };
  },
  schneemann(k) {
    const weiss = k.mat('#f5f8ff'), blau = k.mat('#dfe9fa'), kohle = k.mat('#3c3850', { weight: 1.6 }), topf = k.mat('#5f6f9a'), rand = k.mat('#7f90ba'), ast = k.mat('#7a5448'), rot = k.mat('#d9535c'), gruen = k.mat('#5fa88a'), moehre = k.mat('#f5832f', { weight: 1.6 });
    return {
      s: 1.08, rumpf: [0.74, 0.64, 0.68], kopf: [0.52, 0.5, 0.5], beinlos: true, aeste: true, kleid: (_x, y) => (y < -0.4 ? blau : weiss), aermel: ast, hand: ast, fuss: blau, fell: weiss,
      gesicht: { x: 0.2, y: 0.07, z: 0.45, r: 0.085, mund: [0, -0.22, 0.47], breit: 1.3, wange: '#f7b8c4' },
      schmuck(b, h) {
        h.add(dreh(k.tube(0.09, 0.015, 0.42, moehre, [0, -0.04, 0.44], 14), PI / 2 + 0.06), k.group([0.03, 0.36, -0.02], k.lathe([[0, 0.42], [0.36, 0.41], [0.31, 0.02], [0.35, 0], [0.37, 0.05]], (_x, y) => (y < 0.09 ? rand : topf), [0, 0, 0], 32), k.torus(0.1, 0.03, rand, [0.4, 0.24, 0])));
        b.add(dreh(k.torus(0.4, 0.13, rot, [0, 0.52, 0.02]), PI / 2), k.sdf(S.limb([0.2, 0.46, 0.42], [0.3, 0.0, 0.62], 0.1, 0.12), (_x, y) => (rest(y, 0.2) < 0.1 ? gruen : rot), [[-0.05, -0.2, 0.2], [0.55, 0.65, 0.85]], 0.04), ...[0.18, -0.06, -0.3].map((y) => k.ball(0.07, kohle, [-0.04, y, 0.6 + (y < 0 ? 0.05 : 0)], [1, 1, 0.6])));
      },
    };
  },
};
const rest = (a: number, n: number) => ((a % n) + n) % n;
const GANG = 6;

export function puppe(k: Kit, id: Tier): Puppe {
  const d = BAU[id](k), R = d.rumpf ?? [0.52, 0.56, 0.46], H = d.kopf ?? [0.6, 0.54, 0.52], hy = d.kopfY ?? 1.66;
  const body = k.group([0, 0.82, 0], k.sdf(S.melt(0.18, S.egg(0, -0.06, 0, R[0], R[1] * 0.92, R[2]), S.egg(0, R[1] * 0.45, 0, R[0] * 0.7, R[1] * 0.55, R[2] * 0.75)), d.kleid, [[-R[0] - 0.15, -R[1] - 0.2, -R[2] - 0.15], [R[0] + 0.15, R[1] + 0.25, R[2] + 0.15]], 0.045));
  const skull = d.schnauze ? S.melt(0.12, S.egg(0, 0, 0, ...H), S.egg(...d.schnauze.at, ...d.schnauze.r)) : S.egg(0, 0, 0, ...H);
  const head = k.group([0, hy, 0.04], k.sdf(skull, d.fell, [[-H[0] - 0.15, -H[1] - 0.15, -H[2] - 0.15], [H[0] + 0.15, H[1] + 0.15, H[2] + 0.35]], 0.04)), f = gesicht(k, d.gesicht);
  head.add(f.g);
  const arm = (s: number) => d.aeste ? k.group([R[0] * 0.8 * s, 1.0, 0.1], k.tube(0.05, 0.035, 0.62, d.aermel, [0, 0, 0], 8), dreh(k.tube(0.03, 0.02, 0.22, d.aermel, [0, 0.42, 0], 6), 0, 0, 0.7), dreh(k.tube(0.03, 0.02, 0.2, d.aermel, [0, 0.36, 0], 6), 0, 0, -0.8)) : k.group([R[0] * 0.72 * s, 1.08, 0.04], k.sdf(S.limb([0, 0, 0], [0.2 * s, -0.42, 0.08], 0.135, 0.145), (_x, y) => (y < -0.36 ? d.hand : d.aermel), [[-0.5, -0.7, -0.3], [0.5, 0.3, 0.35]], 0.045)), armL = arm(-1), armR = arm(1);
  const leg = (s: number) => k.group([R[0] * 0.45 * s, 0.32, 0.02], ...(d.beinlos ? [] : [k.tube(0.13, 0.13, 0.26, d.fuss, [0, -0.22, 0], 14)]), k.sdf(S.egg(0.02 * s, -0.22, 0.09, 0.17, 0.115, 0.25), d.fuss, [[-0.3, -0.4, -0.3], [0.3, 0, 0.45]], 0.04)), beine = [leg(-1), leg(1)];
  const wedel: THREE.Object3D[] = []; d.schmuck?.(body, head, { armL, armR, wedel });
  if (d.aeste) { for (const [a, s] of [[armL, -1], [armR, 1]] as const) a.children.forEach((c) => { const q = c.position.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -s * 1.15); c.position.copy(q); c.rotation.z -= s * 1.15; }); }
  const w0 = wedel.map((w) => w.rotation.clone()), oben = k.group([0, 0, 0], body, head, armL, armR), root = k.group([0, 0, 0], oben, ...beine), z = d.s ?? 1; root.scale.setScalar(z);
  const schwer = id === 'wendelin' || id === 'schorsch' || id === 'schneemann' ? 0.6 : id === 'daune' || id === 'pips' ? 1.5 : 1;
  return {
    root, gesicht: f,
    akt({ clip, a, frame }) {
      const s = sin(a), c = cos(a);
      oben.position.set(0, 0, 0); oben.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); head.position.y = hy; body.scale.set(1, 1, 1); armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0); beine.forEach((b) => { b.rotation.set(0, 0, 0); b.position.y = 0.32; }); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
      wedel.forEach((w, i) => { w.rotation.copy(w0[i]); w.rotation.z += s * 0.1; });
      if (clip === 'ruhe') { body.scale.set(1 + s * 0.014, 1 - s * 0.02, 1 + s * 0.014); head.position.y = hy - s * 0.028; head.rotation.z = c * 0.02; armL.rotation.z = -s * 0.05; armR.rotation.z = s * 0.05; f.zeig('ruhig', false, frame === 5); }
      if (clip === 'rede') { head.rotation.set(s * 0.06, 0, c * 0.06); armR.rotation.set(-0.9 + s * 0.28, 0, 0.35); armL.rotation.z = -0.1 - c * 0.08; head.position.y = hy + abs(s) * 0.03; f.zeig('ruhig', frame % 2 === 0, false); }
      if (clip === 'geh') { root.rotation.y = 0.75; beine[0].rotation.x = s * 0.6 * Math.min(1.1, schwer); beine[1].rotation.x = -s * 0.6 * Math.min(1.1, schwer); oben.position.y = abs(c) * 0.06 * schwer; oben.rotation.z = s * 0.06 * schwer; armL.rotation.x = -s * 0.6; armR.rotation.x = s * 0.6; f.zeig('ruhig', false, false); }
      if (clip === 'froh') { root.position.y = max(0, s) * 0.28 * schwer; armL.rotation.z = -2.2 - c * 0.2; armR.rotation.z = 2.2 + c * 0.2; head.rotation.z = c * 0.08; f.zeig('froh', false, false); }
      if (clip === 'schreck') { oben.rotation.x = -0.12; armL.rotation.z = -0.9 - s * 0.1; armR.rotation.z = 0.9 + s * 0.1; root.position.y = frame ? 0 : 0.1; head.position.y = hy + 0.05; f.zeig('schreck', false, false); }
      if (clip === 'kleinlaut') { head.rotation.x = 0.16; head.position.y = hy - 0.05; oben.position.y = -0.02 + s * 0.01; armL.rotation.set(-0.5, 0, 0.5); armR.rotation.set(-0.5, 0, -0.5); f.zeig('verlegen', false, frame === 3); }
    },
  };
}
export const CLIPS = { ruhe: { frames: 6, fps: 6 }, rede: { frames: 4, fps: 7 }, geh: { frames: GANG, fps: 9 }, froh: { frames: 6, fps: 10 }, schreck: { frames: 2, fps: 5 }, kleinlaut: { frames: 4, fps: 4 } };
