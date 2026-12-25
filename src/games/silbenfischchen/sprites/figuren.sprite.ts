import { sheet, type Kit, type SheetDef } from '@sprites';
import { Bench, beast, cos, hypot, INK, max, min, PI, put, ring, row, S, sin, star, THREE, type V } from './parts';

type O3 = THREE.Object3D;
/** 0 idle, 1 blink, 2 talk, 3 happy, 4 sad, 5 busy (Silbe chews, the others tilt their heads). */
const LOOKS = 6;
interface Doll { root: O3; look(n: number): void }

/** A face that can do all looks. */
function mimic(b: Bench, at: V, s: number, w: number, o: { cheeks?: string; ink?: string; muzzle?: number } = {}) {
  const ink = o.ink ?? `${INK}!`, g = b.g(at), m = -0.1 * s - (o.muzzle ?? 0), z = 0.02 + (o.muzzle ? 0.12 : 0), r = 0.075 * s;
  const curve = (up: boolean, x: number, y: number, rr: number, t: number) => b.arc(rr, t, PI, ink, [x, y, 0.02], up ? 0 : PI);
  const eyes = b.eyes(w * s, 0, 0, r, 0.15), joy = b.g([0, 0, 0], ...[-1, 1].map((q) => curve(true, q * w * s, -0.02 * s, r * 0.95, r * 0.3)));
  const smile = b.arc(0.06 * s, 0.021 * s, PI, ink, [0, m + 0.05 * s, z], PI), oh = b.egg(0, m, z, 0.05 * s, 0.065 * s, 0.03, ink), grin = b.g([0, m + 0.03 * s, z], b.cookie([[-0.085 * s, 0.02], [0.085 * s, 0.02], [0.05 * s, -0.085 * s], [-0.05 * s, -0.085 * s]], 0.02, ink, [0, 0, 0], 0.01), b.egg(0, -0.05 * s, 0.03, 0.045 * s, 0.03 * s, 0.02, '#ff8fa3!')), frown = b.arc(0.055 * s, 0.021 * s, PI, ink, [0, m - 0.04 * s, z], 0);
  const cheeks = [-1, 1].map((q) => b.ball(q * (w + 0.075) * s, -0.105 * s, -0.04 * s, 0.06 * s, `${o.cheeks ?? '#f58fa3'}!`, 1.15, 0.7, 0.5)), tear = b.egg((w + 0.05) * s, -0.13 * s, 0.03, 0.035 * s, 0.05 * s, 0.03, '#8fd4f7!');
  g.add(eyes, joy, smile, oh, grin, frown, ...cheeks, tear);
  return { g, look(n: number) { eyes.visible = n !== 3; joy.visible = n === 3; smile.visible = n < 2 || n === 5; oh.visible = n === 2; grin.visible = n === 3; frown.visible = n === 4; tear.visible = n === 4; for (const x of b.open) x.visible = n !== 1; for (const x of b.shut) x.visible = n === 1; } };
}

const SILVER = '#a9b8ea', PALE = '#e9eeff';
/** Silbe: a silverfish who sits up, with feelers, three tail threads and a round belly for letters. */
export function silbe(k: Kit): Doll {
  const b = new Bench(k), stripes = b.mix(SILVER, '#8c9cd8', (_x, y) => Math.abs(((y * 5.2 + 10) % 1) - 0.5) < 0.12);
  const body = b.g([0, 0, 0], b.sdf(S.melt(0.1, S.egg(0, 0.4, 0, 0.42, 0.42, 0.37), S.limb([0.15, 0.2, -0.12], [0.62, 0.14, -0.2], 0.22, 0.1), S.limb([0.62, 0.14, -0.2], [0.8, 0.26, -0.2], 0.1, 0.05)), stripes, [-0.6, -0.1, -0.7], [1, 1, 0.55], 0.045), b.egg(0, 0.38, 0.16, 0.29, 0.31, 0.25, PALE), ...([[0.8, 0.26, 1.02, 0.52], [0.8, 0.26, 1.08, 0.24], [0.78, 0.22, 1.0, 0.0]] as const).map(([x, y, X, Y]) => b.rope([[x, y, -0.2], [(x + X) / 2 + 0.03, (y + Y) / 2 - 0.02, -0.2], [X, Y, -0.2]], 0.022, '#7484c4')));
  const feet = [-1, 1].map((s) => b.egg(s * 0.2, 0.05, 0.24, 0.13, 0.08, 0.16, '#8c9cd8'));
  const arms = [-1, 1].map((s) => { const a = b.g([s * 0.34, 0.58, 0.12], b.limb([0, 0, 0], [s * 0.18, -0.2, 0.1], 0.075, 0.065, SILVER), b.ball(s * 0.19, -0.22, 0.11, 0.085, PALE)); return a; });
  const f = mimic(b, [0, 0.04, 0.44], 1.28, 0.18), puffs = [-1, 1].map((s) => b.ball(s * 0.33, -0.12, 0.2, 0.2, SILVER));
  const feelers = [-1, 1].map((s) => b.g([s * 0.16, 0.38, 0.05], b.rope([[0, 0, 0], [s * 0.1, 0.22, 0.02], [s * 0.3, 0.32, 0.05], [s * 0.42, 0.24, 0.08]], 0.03, '#7484c4'), b.ball(s * 0.42, 0.23, 0.08, 0.055, '#ffd27a')));
  const head = b.g([0, 1.1, 0.05], b.egg(0, 0, 0, 0.52, 0.45, 0.45, SILVER), b.egg(0, -0.1, 0.12, 0.42, 0.32, 0.35, PALE), f.g, ...feelers, ...puffs), scarf = b.g([0, 0.7, 0.03], put(b.torus(0.27, 0.085, '#ff7f8f'), [0, 0, 0], PI / 2), b.limb([0.16, -0.02, 0.27], [0.24, -0.26, 0.32], 0.075, 0.09, '#ff7f8f'));
  const root = b.g([0, 0, 0], body, ...feet, ...arms, scarf, head);
  return { root, look(n) {
    f.look(n); puffs.forEach((p) => { p.visible = n === 5; });
    arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = n === 3 ? s * 2.3 : n === 5 ? s * 1.1 : n === 2 ? (i ? 1.2 : 0) : 0; });
    head.rotation.z = n === 4 ? 0.1 : n === 2 ? -0.05 : 0; head.position.y = n === 3 ? 1.15 : n === 4 ? 1.05 : 1.1;
    feelers.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = n === 4 ? -s * 0.7 : n === 3 ? s * 0.35 : 0; });
  } };
}

/** Eckbert the donkey: grey paper with one folded corner for an ear. */
function eckbert(k: Kit): Doll {
  const b = new Bench(k), g = '#9a93ad', f = mimic(b, [0, 1.12, 0.42], 1.1, 0.2, { muzzle: 0.12 });
  const root = b.g([0, 0, 0], ...beast(new Bench(k), { c: g, belly: '#c9c3d6', ears: 'keine', snout: '#e6e0ee', snoutR: 0.24, tail: 'quaste', tailTip: '#5b5470', legs: '#6b6480', head: 0.44, mouth: 'none' }).filter((_o, i) => i !== 6),
    ...[-1, 1].map((s) => b.egg(s * 0.09, 0.93, 0.6, 0.03, 0.04, 0.02, '#8a7f9c!')), ...row(4, (i) => b.egg((i % 2) * 0.1 - 0.05, 1.5 - i * 0.02, 0.12 - i * 0.12, 0.1, 0.14, 0.1, '#5b5470')), f.g,
    put(b.egg(0, 0.28, 0, 0.12, 0.36, 0.08, g), [-0.26, 1.38, -0.02], 0, 0, 0.3), put(b.egg(0, 0.28, 0.06, 0.06, 0.26, 0.05, '#f0c3cc'), [-0.26, 1.38, -0.02], 0, 0, 0.3),
    // The folded one.
    put(b.egg(0, 0.16, 0, 0.12, 0.22, 0.08, g), [0.26, 1.38, -0.02], 0, 0, -0.3), b.cookie([[-0.12, 0.05], [0.3, -0.04], [0.02, -0.3]], 0.07, '#fff2d0', [0.33, 1.68, 0.06], 0.03));
  return { root, look(n) { f.look(n); root.rotation.z = n === 5 ? 0.09 : 0; } };
}
/** Frau Bindestrich: a dachshund, long and level like a hyphen. */
function dackel(k: Kit): Doll {
  const b = new Bench(k), c = '#b5683f', d = '#8a4a30', f = mimic(b, [0, 0.05, 0.36], 1.05, 0.17, { muzzle: 0.1 });
  const head = b.g([-0.5, 0.86, 0.2], b.egg(0, 0, 0, 0.4, 0.36, 0.36, c), b.egg(0, -0.1, 0.32, 0.2, 0.14, 0.17, '#f0c79a'), b.egg(0, -0.03, 0.47, 0.065, 0.045, 0.03, `${INK}!`), f.g, ...[-1, 1].map((s) => put(b.egg(0, -0.2, 0, 0.13, 0.3, 0.1, d), [s * 0.36, 0.16, 0.02], 0, 0, s * 0.25)), b.lathe([[0, 0], [0.24, 0], [0.24, 0.03], [0.15, 0.05], [0.13, 0.17], [0, 0.2]], '#6fb3b8', [0.05, 0.3, 0]), b.ball(0.18, 0.37, 0.1, 0.06, '#ff8fa8'));
  const tail = b.g([0.82, 0.55, 0], b.limb([0, 0, 0], [0.16, 0.24, 0], 0.07, 0.03, c));
  const root = b.g([0, 0, 0], b.sdf(S.limb([-0.45, 0.42, 0], [0.66, 0.42, 0], 0.3, 0.28), b.mix(c, '#e8b58a', (_x, y, z) => y < 0.3 && z > -0.1), [-0.85, 0.05, -0.4], [1.05, 0.8, 0.4], 0.05), ...[-0.42, -0.2, 0.42, 0.64].map((x, i) => b.egg(x, 0.08, i % 2 ? -0.05 : 0.18, 0.1, 0.12, 0.12, d)), put(b.torus(0.25, 0.05, '#ff8fa8'), [-0.42, 0.62, 0.1], PI / 2), tail, head);
  return { root, look(n) { f.look(n); head.rotation.z = n === 5 ? 0.16 : 0; tail.rotation.z = n === 3 ? 0.6 : n === 4 ? -1.3 : 0; } };
}
/** Fragolin: a seahorse in the shape of a question mark. */
function pferdchen(k: Kit): Doll {
  const b = new Bench(k), c = '#ffb04d', f = mimic(b, [-0.12, 1.36, 0.32], 1.05, 0.15);
  const root = b.g([0, 0, 0], b.sdf(S.melt(0.09, S.egg(-0.12, 1.34, 0, 0.36, 0.33, 0.32), S.limb([0.05, 1.3, -0.02], [0.36, 1.02, -0.02], 0.27, 0.24), S.limb([0.36, 1.02, -0.02], [0.12, 0.7, 0], 0.24, 0.18), S.limb([0.12, 0.7, 0], [0.02, 0.42, 0], 0.18, 0.09)), b.mix(c, '#ffd694', (x, y) => Math.abs(((y * 6 + x * 2 + 10) % 1) - 0.5) < 0.14 && y < 1.2), [-0.65, 0.25, -0.45], [0.75, 1.8, 0.45], 0.045),
    b.ball(0.02, 0.16, 0, 0.16, c), b.limb([-0.12, 1.2, 0.3], [-0.12, 1.16, 0.46], 0.075, 0.06, '#ffd694'), ...row(4, (i) => put(b.tube(0.09, 0.005, 0.2, '#ff7f6b', [0, 0, 0], 8), [-0.2 + i * 0.2, 1.62 - i * i * 0.03, -0.05], 0, 0, 0.2 - i * 0.35)), put(b.egg(0.14, 0, 0, 0.2, 0.13, 0.05, '#ff7f6b'), [0.5, 0.92, -0.05], 0, 0, 0.3), f.g, b.torus(0.13, 0.022, '#7f6fc0', [0.04, 1.36, 0.37]), b.rope([[0.16, 1.32, 0.34], [0.3, 1.1, 0.3], [0.26, 0.9, 0.25]], 0.012, '#7f6fc0'));
  return { root, look(n) { f.look(n); root.rotation.z = n === 5 ? 0.12 : n === 3 ? -0.06 : 0; } };
}
/** Rufus: a meerkat as straight as an exclamation mark, standing on his dot. */
function rufus(k: Kit): Doll {
  const b = new Bench(k), c = '#d9a566', f = mimic(b, [0, 1.42, 0.27], 1.05, 0.14, { muzzle: 0.03 });
  const arms = [-1, 1].map((s) => b.g([s * 0.2, 1.0, 0.1], b.limb([0, 0, 0], [s * 0.1, -0.24, 0.14], 0.06, 0.05, c)));
  const root = b.g([0, 0, 0], b.ball(0, 0.17, 0, 0.19, '#e8505c'), b.sdf(S.melt(0.1, S.limb([0, 0.52, 0], [0, 1.1, 0], 0.17, 0.25), S.egg(0, 1.42, 0, 0.33, 0.29, 0.29)), c, [-0.5, 0.25, -0.45], [0.5, 1.8, 0.45], 0.045), b.egg(0, 0.85, 0.12, 0.15, 0.3, 0.14, '#fbe6bd'), ...[-1, 1].flatMap((s) => [b.egg(s * 0.147, 1.42, 0.2, 0.12, 0.11, 0.1, '#7a4f3a'), b.ball(s * 0.147, 1.43, 0.225, 0.085, '#fff6e6!', 1, 1.1, 0.8), b.ball(s * 0.29, 1.62, -0.03, 0.09, '#7a4f3a'), b.egg(s * 0.09, 0.38, 0.1, 0.08, 0.05, 0.12, c)]), b.egg(0, 1.32, 0.29, 0.1, 0.07, 0.08, '#fbe6bd'), b.egg(0, 1.355, 0.37, 0.045, 0.03, 0.03, `${INK}!`), f.g, ...arms, b.rope([[0.05, 0.45, -0.12], [0.35, 0.3, -0.1], [0.45, 0.55, -0.1]], 0.045, '#b57f45'));
  return { root, look(n) { f.look(n); arms.forEach((a, i) => { a.rotation.z = n === 3 || (n === 2 && i) ? (i ? 2.4 : -2.4) : 0; }); root.rotation.z = n === 5 ? 0.1 : 0; } };
}
/** Punkt: a small round ladybird. Says little. */
function punkt(k: Kit): Doll {
  const b = new Bench(k), f = mimic(b, [-0.02, 0.55, 0.5], 1.2, 0.17);
  const root = b.g([0, 0, 0], b.egg(0, 0.56, 0, 0.6, 0.52, 0.5, b.mix('#ef4f5c', '#3f3450', (x, y, z) => [[0.55, 0.75, 0.35], [-0.55, 0.75, 0.35], [0.85, 0.05, 0.4], [-0.88, 0.05, 0.4]].some(([a, c, d]) => (x * a + y * c + z * d) / hypot(a, c, d) / max(hypot(x, y, z), 0.01) > 0.94) || (Math.abs(x) < 0.07 && y > 0.4))), b.egg(0, 0.5, 0.17, 0.42, 0.34, 0.36, '#ffd9c4'), f.g, ...[-1, 1].flatMap((s) => [b.rope([[s * 0.15, 1.02, 0.05], [s * 0.2, 1.25, 0.08], [s * 0.33, 1.3, 0.1]], 0.03, '#3f3450'), b.ball(s * 0.34, 1.3, 0.1, 0.06, '#3f3450'), b.egg(s * 0.24, 0.06, 0.2, 0.13, 0.08, 0.15, '#3f3450')]));
  return { root, look(n) { f.look(n); root.rotation.z = n === 5 ? 0.14 : 0; } };
}
/** Komma: a tadpole, always a bit bent, never finished. */
function komma(k: Kit): Doll {
  const b = new Bench(k), c = '#6fc4a0', f = mimic(b, [-0.08, 1.02, 0.5], 1.2, 0.17);
  const root = b.g([0, 0, 0], b.sdf(S.melt(0.12, S.ball(0, 1.0, 0, 0.5), S.limb([0.28, 0.75, -0.05], [0.24, 0.4, 0], 0.24, 0.15), S.limb([0.24, 0.4, 0], [-0.12, 0.1, 0.02], 0.15, 0.03)), b.mix(c, '#4fa384', (x, y, z) => sin(x * 9) * sin(y * 8 + 1) * cos(z * 8) > 0.42), [-0.7, -0.05, -0.65], [0.75, 1.65, 0.65], 0.05), b.egg(-0.05, 0.9, 0.18, 0.36, 0.32, 0.34, '#d9f5e0'), f.g, ...[-1, 1].map((s) => put(b.egg(0, 0, 0, 0.09, 0.17, 0.05, c), [s * 0.5, 0.82, 0.1], 0, 0, s * 0.9)), b.egg(0.05, 1.56, 0, 0.19, 0.07, 0.17, '#ffe08a'), b.ball(0.05, 1.64, 0, 0.05, '#ff9d5c'));
  return { root, look(n) { f.look(n); root.rotation.z = n === 5 ? 0.14 : n === 4 ? -0.08 : 0; } };
}
/** Klammer: a crab (who whispers) with brackets for claws. */
function klammer(k: Kit): Doll {
  const b = new Bench(k), c = '#ff8a5c', f = mimic(b, [0, 0.62, 0.42], 1.2, 0.17);
  const claws = [-1, 1].map((s) => b.g([s * 0.5, 0.62, 0.1], b.limb([0, 0, 0], [s * 0.18, 0.12, 0], 0.07, 0.07, '#e0683f'), put(b.arc(0.36, 0.095, PI * 0.95, '#ff8a5c', [s * -0.02, 0.36, 0]), [s * -0.06, 0.44, 0], 0, 0, s > 0 ? -PI * 0.475 : PI * 0.525)));
  const root = b.g([0, 0, 0], b.egg(0, 0.56, 0, 0.55, 0.42, 0.42, c), b.egg(0, 0.46, 0.14, 0.42, 0.28, 0.33, '#ffd9b8'), f.g, ...claws, ...[-1, 1].flatMap((s) => row(3, (i) => b.rope([[s * 0.35, 0.3, 0.05], [s * (0.5 + i * 0.08), 0.26 - i * 0.02, 0.1 - i * 0.1], [s * (0.46 + i * 0.12), 0.03, 0.15 - i * 0.1]], 0.045, '#e0683f'))), ...[-0.2, 0, 0.2].map((x) => b.ball(x, 0.94 - Math.abs(x) * 0.2, 0.1, 0.05, '#ffb58a')));
  return { root, look(n) { f.look(n); claws.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = n === 3 ? -s * 0.35 : n === 2 ? s * 0.55 : n === 4 ? -s * 0.55 : 0; }); root.rotation.z = n === 5 ? 0.1 : 0; } };
}
/** Gerda the goose keeps her two little feet, and her words, in quotation marks. */
function gerda(k: Kit): Doll {
  const b = new Bench(k), f = mimic(b, [-0.05, 1.42, 0.27], 1.05, 0.15, { muzzle: 0.4 });
  const beak = b.g([-0.05, 1.32, 0.3], b.egg(0, 0, 0.08, 0.13, 0.06, 0.17, '#ff9d3c')), jaw = b.egg(-0.05, 1.23, 0.36, 0.1, 0.045, 0.13, '#e87f2e');
  const wings = [-1, 1].map((s) => b.g([s * 0.42, 0.66, 0.05], put(b.egg(0, -0.12, 0, 0.12, 0.3, 0.24, '#e3e6f2'), [0, 0, 0], 0, 0, s * 0.25)));
  const mark = (x: number, y: number, s: number) => b.sdf(S.melt(0.03, S.ball(x, y, 0, 0.07), S.limb([x, y, 0], [x + s * 0.04, y - s * 0.15, 0], 0.05, 0.015)), '#ffcb4d', [x - 0.15, y - 0.25, -0.12], [x + 0.15, y + 0.25, 0.12], 0.03);
  const root = b.g([0, 0, 0], b.sdf(S.melt(0.14, S.egg(0, 0.48, -0.05, 0.47, 0.38, 0.42), S.limb([-0.02, 0.6, 0.05], [-0.05, 1.3, 0], 0.22, 0.17), S.egg(-0.05, 1.4, 0.02, 0.32, 0.29, 0.29)), '#fdfdff', [-0.65, 0.02, -0.6], [0.65, 1.8, 0.5], 0.05), ...wings, beak, jaw, f.g, ...[-1, 1].map((s) => b.egg(s * 0.17, 0.04, 0.18, 0.13, 0.05, 0.17, '#ff9d3c')), put(b.torus(0.21, 0.055, '#8f7fe0'), [-0.04, 0.98, 0.02], PI / 2 - 0.1), mark(-0.62, 1.02, -1), mark(-0.48, 1.02, -1), mark(0.46, 1.62, 1), mark(0.6, 1.62, 1));
  return { root, look(n) { f.look(n); jaw.visible = n === 2 || n === 3; wings.forEach((a, i) => { a.rotation.z = n === 3 ? (i ? 1.5 : -1.5) : 0; }); root.rotation.z = n === 5 ? 0.09 : 0; } };
}

export const CAST: [string, (k: Kit) => Doll][] = [['silbe', silbe], ['eckbert', eckbert], ['dackel', dackel], ['frage', pferdchen], ['ausruf', rufus], ['punkt', punkt], ['komma', komma], ['klammer', klammer], ['gans', gerda]];

/** One strip: six looks per character. */
const figuren: SheetDef = sheet({
  name: 'figuren', standalone: true, scale: 32, canvas: 72, pitch: 12, centerY: 0.98, dirs: [8], clips: { alle: { frames: CAST.length * LOOKS, fps: 1 } },
  build(k) { const dolls = CAST.map(([, make]) => make(k)); return { root: k.group([0, 0, 0], ...dolls.map((d) => d.root)), pose: ({ frame }) => dolls.forEach((d, i) => { d.root.visible = i === Math.floor(frame / LOOKS); d.look(frame % LOOKS); }) }; },
});

/** Hats sit on Silbe's head: same canvas, same place. The order is the order in the shop, append only. */
const HATS: ((b: Bench) => O3[])[] = [
  (b) => [b.sdf(S.melt(0.1, S.limb([0, 1.42, 0], [0.3, 1.78, -0.05], 0.3, 0.13), S.limb([0.3, 1.78, -0.05], [0.58, 1.55, 0], 0.13, 0.05)), b.mix('#6f8fe0', '#ffe08a', (x, y) => sin(x * 19) * sin(y * 19) > 0.6), [-0.45, 1.05, -0.45], [0.8, 2.05, 0.45], 0.045), put(b.torus(0.33, 0.075, '#ffffff'), [0, 1.42, 0.03], PI / 2 - 0.1), b.ball(0.6, 1.5, 0, 0.1, '#ffffff')],
  (b) => [...ring(7, (i, a) => b.g([cos(a) * 0.36, 1.46, 0.05 + sin(a) * 0.32], ...ring(5, (_j, c) => b.ball(cos(c) * 0.07, sin(c) * 0.07, 0, 0.055, ['#ff9fb5', '#ffffff', '#c9a5f0'][i % 3])), b.ball(0, 0, 0.05, 0.05, '#ffcb4d'))), put(b.torus(0.36, 0.04, '#6fae5a'), [0, 1.44, 0.05], PI / 2)],
  (b) => [b.cookie([[-0.3, 0], [0.3, 0], [0.34, 0.34], [0.16, 0.16], [0, 0.4], [-0.16, 0.16], [-0.34, 0.34]], 0.34, '#ffcb4d', [0, 1.44, 0.03], 0.03), ...([[0, '#e8505c'], [-0.2, '#6fc4e8'], [0.2, '#6fc4e8']] as const).map(([x, c]) => b.ball(x, 1.53, 0.24, 0.05, c))],
  (b) => [b.tube(0.27, 0.3, 0.42, '#4a4668', [0, 1.46, 0]), b.tube(0.5, 0.5, 0.06, '#4a4668', [0, 1.42, 0]), b.tube(0.285, 0.285, 0.1, '#e8586a', [0, 1.5, 0]), b.ball(-0.24, 1.62, 0.18, 0.05, '#ffcb4d')],
  (b) => [b.sdf(S.cut(S.egg(0, 1.36, 0, 0.5, 0.44, 0.46), S.box(0, 0.9, 0, 1, 0.52, 1)), '#6fc4e8', [-0.65, 1.35, -0.6], [0.65, 1.95, 0.6], 0.045), ...[-1, 1].flatMap((s) => [b.ball(s * 0.22, 1.72, 0.18, 0.15, '#6fc4e8'), b.ball(s * 0.22, 1.74, 0.27, 0.1, '#ffffff!'), b.ball(s * 0.22, 1.74, 0.36, 0.045, `${INK}!`)]), b.arc(0.17, 0.025, PI, '#3a83b0!', [0, 1.6, 0.42], PI)],
  (b) => [b.tube(0.36, 0.01, 0.56, b.mix('#7f6fc0', '#ffe08a', (x, y, z) => sin(x * 17 + 1) * sin(y * 15) * cos(z * 13) > 0.5), [0.02, 1.44, 0]), b.tube(0.56, 0.56, 0.05, '#5f4fa0', [0, 1.42, 0]), b.cookie(star(5, 0.13, 0.06), 0.04, '#ffcb4d', [0.02, 1.98, 0], 0.01)],
  (b) => [b.box(0.62, 0.3, 0.55, '#fffdf8', [0, 1.4, 0], 0.08), ...[[-0.2, 0], [0.2, 0], [0, 0.08]].map(([x, z]) => b.ball(x, 1.78, z, 0.23, '#fffdf8'))],
  (b) => [b.sdf(S.cut(S.egg(0, 1.38, 0, 0.42, 0.4, 0.4), S.box(0, 0.92, 0, 1, 0.5, 1)), '#ef8f45', [-0.55, 1.35, -0.5], [0.55, 1.9, 0.5], 0.045), b.tube(0.72, 0.74, 0.05, '#ef8f45', [0, 1.4, 0]), ...ring(8, (_i, a) => b.ball(cos(a) * 0.38, 1.5, sin(a) * 0.36, 0.05, '#fff2d0')), b.ball(0.3, 1.6, 0.22, 0.11, '#ff8fa8')],
  (b) => [b.sdf(S.cut(S.egg(0, 1.35, 0, 0.5, 0.42, 0.46), S.box(0, 0.88, 0, 1, 0.52, 1)), '#e8434f', [-0.65, 1.33, -0.6], [0.65, 1.9, 0.6], 0.045), ...([[-0.25, 1.63, 0.28], [0.1, 1.72, 0.2], [0.33, 1.56, 0.26], [-0.02, 1.55, 0.42]] as V[]).map((p, i) => b.ball(...p, 0.07 + (i % 2) * 0.02, '#ffffff', 1, 1, 0.6))],
  (b) => [b.arc(0.53, 0.055, PI, '#4a4668', [0, 1.14, 0.02]), ...[-1, 1].map((s) => b.egg(s * 0.54, 1.12, 0.05, 0.11, 0.19, 0.18, '#ff7f8f'))],
  (b) => [b.sdf(S.cut(S.egg(0, 1.36, 0, 0.46, 0.42, 0.43), S.box(0, 0.9, 0, 1, 0.52, 1)), '#3f3a55', [-0.6, 1.35, -0.55], [0.6, 1.9, 0.55], 0.045), b.cookie([[-0.62, 0], [0.62, 0], [0.42, 0.3], [0, 0.42], [-0.42, 0.3]], 0.1, '#3f3a55', [0, 1.42, 0.3], 0.03), b.egg(0, 1.62, 0.39, 0.1, 0.09, 0.05, '#fffaf0'), ...[-1, 1].flatMap((s) => [b.ball(s * 0.04, 1.63, 0.44, 0.025, `${INK}!`), b.limb([-0.12, 1.5 + s * 0.02, 0.4], [0.12, 1.5 - s * 0.02, 0.4], 0.02, 0.02, '#fffaf0')])],
  (b) => [put(b.g([0, 0, 0], b.cookie([[-0.42, 0], [0, 0.08], [0.42, 0], [0.42, 0.34], [0, 0.42], [-0.42, 0.34]], 0.09, '#fffaf0', [0, 0, 0], 0.02), b.cookie([[-0.46, -0.05], [0, 0.03], [0.46, -0.05], [0.46, 0.33], [0, 0.4], [-0.46, 0.33]], 0.06, '#e8586a', [0, 0, 0.07], 0.02)), [0, 1.52, 0.05], -1.05)],
  (b) => [b.lathe([[0, 0], [0.34, 0], [0.3, 0.07], [0.36, 0.2], [0.2, 0.36], [0, 0.4]], '#ff9fb5', [0, 1.4, 0]), b.sdf(S.melt(0.05, S.egg(0, 1.76, 0, 0.27, 0.1, 0.27), S.egg(0, 1.88, 0, 0.17, 0.1, 0.17)), '#fffaf0', [-0.4, 1.6, -0.4], [0.4, 2.1, 0.4], 0.04), b.ball(0, 2.02, 0, 0.085, '#e8303f'), ...([[-0.2, 1.68, 0.2, '#6fc4e8'], [0.14, 1.72, 0.22, '#ffcb4d'], [0.02, 1.8, 0.18, '#8fcf62']] as const).map(([x, y, z, c]) => b.ball(x, y, z, 0.035, `${c}!`))],
  (b) => [...[-1, 1].map((s) => put(b.egg(0, 0.28, 0, 0.12, 0.34, 0.08, b.mix('#fff2d0', '#e8586a', (_x, y) => y > 0.45)), [s * 0.22, 1.4, 0], 0, 0, -s * 0.2)), b.cookie(star(5, 0.24, 0.12), 0.08, '#ffcb4d', [0, 1.52, 0.3], 0.02)],
];
const huete: SheetDef = sheet({
  name: 'huete', standalone: true, scale: 32, canvas: 72, pitch: 12, centerY: 0.98, dirs: [8], clips: { alle: { frames: HATS.length, fps: 1 } },
  build(k) { const b = new Bench(k), all = HATS.map((h) => k.group([0, 0, 0], ...h(b))); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((g, i) => { g.visible = i === frame; }) }; },
});

/** Signs for buttons and rewards, 26 px. Order: SIGNS in view/art.ts. */
const SIGNS: ((b: Bench) => O3[])[] = [
  (b) => [b.arc(0.42, 0.13, 4.2, '#6f8fe0', [0.02, 0.5, 0], -1.0), put(b.cookie([[0, 0.3], [0.3, -0.2], [-0.3, -0.2]], 0.16, '#6f8fe0'), [-0.36, 0.26, 0], 0, 0, 2.4)],
  (b) => [b.sdf(S.melt(0.1, S.ball(0, 0.65, 0, 0.38), S.limb([0, 0.4, 0], [0, 0.2, 0], 0.2, 0.17)), '#ffe066', [-0.5, 0, -0.5], [0.5, 1.15, 0.5], 0.045), ...[0, 0.12].map((y) => put(b.torus(0.15, 0.06, '#8d96b3'), [0, y, 0], PI / 2)), b.face(0, 0.64, 0.37, 1.1)],
  (b) => [b.cookie(star(5, 0.62, 0.34), 0.2, '#ffcb4d', [0, 0.45, 0], 0.06)],
  (b) => [b.cookie(star(5, 0.62, 0.34), 0.2, '#cdb692', [0, 0.45, 0], 0.06)],
  (b) => [b.cookie([[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5]], 0.1, '#ffcb4d', [0, 0.5, 0], 0.05), b.cookie([[-0.42, 0.42], [0.36, 0.3], [0.1, -0.12]], 0.1, '#ffe9a8', [-0.12, 0.38, 0.1], 0.03)],
  (b) => [b.cookie([[-0.5, 0], [0.5, 0], [0.6, 0.62], [0.26, 0.32], [0, 0.78], [-0.26, 0.32], [-0.6, 0.62]], 0.2, '#ffcb4d', [0, 0.1, 0], 0.04), b.ball(0, 0.28, 0.18, 0.1, '#e8505c')],
  (b) => [b.box(0.85, 0.66, 0.3, '#ffcb4d', [0, 0, 0], 0.1), b.arc(0.26, 0.09, PI, '#8d96b3', [0, 0.66, 0]), b.ball(0, 0.38, 0.16, 0.1, `${INK}!`), b.box(0.09, 0.2, 0.06, `${INK}!`, [0, 0.16, 0.15], 0.02)],
  (b) => [b.box(0.9, 1.05, 0.26, '#8f5ac4', [0, 0, 0], 0.05), b.box(0.8, 0.98, 0.22, '#fffaf0', [0.08, 0.035, 0], 0.02), b.box(0.86, 1.05, 0.06, '#8f5ac4', [-0.02, 0, 0.13], 0.03), b.cookie(star(5, 0.24, 0.12), 0.05, '#ffcb4d', [0, 0.55, 0.18], 0.01)],
  (b) => [...[-0.3, 0.3].map((x) => b.tube(0.085, 0.085, 1.15, '#c08a5c', [x, -0.05, 0], 12)), ...row(4, (i) => b.box(0.66, 0.11, 0.1, '#e0b07f', [0, 0.07 + i * 0.27, 0.03], 0.03))],
  (b) => [b.box(1.0, 0.95, 0.2, '#fffaf0', [0, 0, 0], 0.06), b.box(1.02, 0.3, 0.24, '#e8586a', [0, 0.7, 0], 0.06), ...[-0.25, 0.25].map((x) => b.tube(0.07, 0.07, 0.24, '#8d96b3', [x, 0.88, 0.05], 10)), ...row(6, (i) => b.box(0.17, 0.15, 0.06, i === 4 ? '#ffcb4d' : '#cfd6ea', [-0.27 + (i % 3) * 0.27, 0.38 - Math.floor(i / 3) * 0.24, 0.1], 0.02))],
  (b) => [b.tube(0.32, 0.34, 0.55, '#5f4f9a', [0, 0.25, 0]), b.tube(0.62, 0.62, 0.09, '#5f4f9a', [0, 0.2, 0]), b.tube(0.35, 0.35, 0.14, '#ff8fa8', [0, 0.32, 0])],
  (b) => [put(b.g([0, 0, 0], b.box(0.75, 0.98, 0.08, '#fffaf0', [0, 0, 0], 0.03), ...row(3, (i) => b.box(0.5, 0.07, 0.04, '#b5a5d6', [0, 0.24 + i * 0.22, 0.05], 0.01))), [0.1, 0, 0], 0, 0, -0.18), put(b.box(0.7, 0.9, 0.06, '#ffe9b8', [0, 0, 0], 0.03), [-0.14, 0.05, -0.12], 0, 0, 0.2)],
  (b) => [b.box(1.05, 0.72, 0.08, '#8fd0ee', [0, 0.15, -0.1], 0.04), b.egg(-0.05, 0.22, 0, 0.5, 0.16, 0.1, '#8fce73'), b.ball(-0.24, 0.66, 0, 0.12, '#ffe066'), put(b.limb([0, 0, 0], [0, 0.7, 0], 0.1, 0.1, '#e8586a'), [0.52, 0.05, 0.15], 0, 0, 0.4), put(b.tube(0.1, 0.01, 0.18, '#fff2d0', [0, 0, 0], 8), [0.52, 0.06, 0.15], 0, 0, PI + 0.4)],
  (b) => [...[-1, 1].flatMap((s) => [put(b.torus(0.17, 0.075, '#e8586a'), [s * 0.24, 0.16, 0]), put(b.box(0.13, 0.85, 0.07, '#c4cbdd', [0, 0, 0], 0.04), [s * 0.16, 0.28, s * 0.05], 0, 0, s * 0.42)]), b.ball(0, 0.6, 0.1, 0.06, '#8d96b3')],
  (b) => [...[-1, 1].map((s) => b.g([0, 0, 0], b.arc(0.42, 0.1, 1.7, '#8f7fe0', [0, 0.52, 0], s > 0 ? -0.55 : 2.6), put(b.cookie([[0, 0.24], [0.24, -0.12], [-0.24, -0.12]], 0.14, '#8f7fe0'), [s * 0.16, 0.52 + s * 0.38, 0], 0, 0, s > 0 ? 1.35 : -1.8))), b.ball(0, 0.52, 0, 0.16, '#ffcb4d')],
  (b) => [b.box(0.9, 0.5, 0.5, '#ffeccd', [0, 0, 0], 0.03), b.cookie([[-0.65, 0], [0.65, 0], [0, 0.55]], 0.55, '#e8586a', [0, 0.48, 0], 0.03), b.box(0.24, 0.34, 0.06, '#8a5a44', [0, 0, 0.25], 0.06)],
  (b) => [put(b.g([0, 0, 0], b.box(0.52, 0.66, 0.34, '#ffcb4d', [0, 0, 0], 0.12), b.box(0.54, 0.26, 0.36, '#e8586a', [0, 0.18, 0], 0.03), b.tube(0.2, 0.09, 0.26, '#6f8fe0', [0, 0.64, 0], 12), b.ball(0, 0.98, 0, 0.09, '#fffaf0!')), [0.34, 0.92, 0], 0, 0, 2.5), b.egg(-0.32, 0.03, 0.05, 0.3, 0.09, 0.2, '#fffaf0!')],
  (b) => [b.sdf(S.melt(0.05, S.ball(-0.23, 0.68, 0, 0.32), S.ball(0.23, 0.68, 0, 0.32), S.limb([-0.18, 0.56, 0], [0, 0.12, 0], 0.3, 0.07), S.limb([0.18, 0.56, 0], [0, 0.12, 0], 0.3, 0.07)), '#ff7f8f', [-0.65, -0.05, -0.4], [0.65, 1.1, 0.4], 0.045)],
  (b) => [b.tube(0.34, 0.34, 0.12, '#8d96b3', [0, 0.85, 0]), b.tube(0.12, 0.01, 0.85, '#aab3cc', [0, 0, 0], 10).rotateX(PI).translateY(-0.86)],
  (b) => [b.sdf(S.melt(0.12, S.egg(0, 0.42, 0, 0.2, 0.3, 0.2), S.limb([0, 0.6, 0], [0.02, 0.95, 0], 0.13, 0.02)), '#ff9d3c!', [-0.4, 0, -0.4], [0.4, 1.15, 0.4], 0.04), b.sdf(S.melt(0.12, S.ball(0, 0.4, -0.1, 0.38), S.limb([-0.12, 0.6, -0.1], [-0.02, 1.15, -0.1], 0.25, 0.03)), '#ff6f5c', [-0.6, -0.1, -0.6], [0.6, 1.3, 0.3], 0.045), b.egg(0, 0.32, 0.22, 0.13, 0.2, 0.08, '#ffe680!')],
];
const zeichen: SheetDef = sheet({
  name: 'zeichen', standalone: true, scale: 17, canvas: 26, pitch: 12, centerY: 0.5, dirs: [12], clips: { alle: { frames: SIGNS.length, fps: 1 } },
  build(k) { const b = new Bench(k), all = SIGNS.map((h) => k.group([0, 0, 0], ...h(b))); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((g, i) => { g.visible = i === frame; }) }; },
});

const GLYPHS: Record<string, string> = { H: '1001100110011111100110011001', O: '0110100110011001100110010110', S: '0111100010000110000100011110', E: '1111100010001110100010001111', R: '1110100110011110101010011001', D: '1110100110011001100110011110', N: '1001110111011011101110011001', A: '0110100110011111100110011001', M: '1001111111111001100110011001', U: '1001100110011001100110010110' };
/** Silbe swaps the first letter: hose, dose, rose. The thing on the page follows. */
const cover: SheetDef = sheet({
  name: 'cover', standalone: true, scale: 24, canvas: 128, pitch: 12, centerY: 2.62, clips: { idle: { frames: 8, fps: 3 } }, outline: 'none', light: [-0.4, 0.72, 0.55],
  build(k) {
    const b = new Bench(k), sky = ['#ffe9c4!', '#ffdcae!', '#ffcf9f!'].map((c) => b.m(c)), root = k.group();
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 70, 70), (x, y) => sky[max(0, min(2, Math.floor((hypot(x + 0.2, y - 1.6) + 0) / 1.75)))], [0, 1.6, -6]));
    // The open book.
    const page = (s: number, c: string, dy: number) => b.sdf((x, y, z) => max(Math.abs(x * s - 1.7) - 1.66, Math.abs(z) - 1.35, Math.abs(y - dy - 0.34 * sin(min(1, max(0, (x * s) / 3.3)) * PI) * 0.9) - 0.09) * 0.7, c, s > 0 ? [-0.1, -0.5, -1.5] : [-3.5, -0.5, -1.5], s > 0 ? [3.5, 0.9, 1.5] : [0.1, 0.9, 1.5], 0.07);
    const book = b.g([0, 0.2, 0.4], ...[-1, 1].flatMap((s) => [page(s, '#fff6e0', 0.12), page(s, '#f0dcb4', -0.04), b.box(3.3, 0.14, 2.9, '#8f5ac4', [s * 1.68, -0.3, 0], 0.05)])); book.add(b.box(0.2, 0.34, 2.7, '#e6cfa2', [0, -0.22, 0], 0.08)); book.rotation.x = 0.22; root.add(book);
    const hill = b.egg(0, 0.35, -1.1, 2.6, 0.95, 0.4, '#9fd67f'), hill2 = b.egg(-1.6, 0.4, -1.4, 1.6, 1.35, 0.3, '#7cc268'); root.add(hill, hill2, ...[[-2.2, 4.6, 1], [2.1, 4.75, 0.8]].map(([x, y, s]) => b.sdf(S.melt(0.1, S.ball(x, y, -3, 0.42 * s), S.ball(x - 0.45 * s, y - 0.08, -3, 0.28 * s), S.ball(x + 0.45 * s, y - 0.08, -3, 0.3 * s)), '#ffffff', [x - 1, y - 0.7, -3.6], [x + 1, y + 0.7, -2.4], 0.07)));
    const hero = silbe(k); hero.root.scale.setScalar(1.55); hero.root.position.set(-1.05, 0.95, 0.5); hero.root.rotation.y = 0.12; root.add(hero.root);
    const pic = (w: string) => { const g = k.group([1.35, 1.15, 0.3]); const bb = new Bench(k); g.add(...PICS[w](bb)); for (const o of bb.shut) o.visible = false; g.scale.setScalar(1.35); root.add(g); return g; };
    const pics = ['HOSE', 'ROSE', 'DOSE'].map(pic);
    const tile = (ch: string, c: string) => { const g = k.group([0, 0, 0], b.box(0.92, 1.02, 0.22, '#d9a566', [0, -0.08, -0.06], 0.12), b.box(0.92, 0.98, 0.24, c, [0, 0, 0], 0.12)); [...GLYPHS[ch]].forEach((v, i) => { if (v === '1') g.add(b.box(0.115, 0.1, 0.05, '#5b3a4f!', [-0.165 + (i % 4) * 0.11, 0.78 - Math.floor(i / 4) * 0.098, 0.12], 0.005)); }); return g; };
    ['O', 'S', 'E'].forEach((c, i) => { const g = tile(c, '#fff6e0'); g.position.set(-0.42 + i * 1.0, 4.05, 1); g.rotation.z = (i - 1) * -0.03; root.add(g); });
    const first = ['H', 'R', 'D'].map((c, i) => { const g = tile(c, ['#a9d4f7', '#ffb0bd', '#ffe08a'][i]); root.add(g); return g; });
    return { root, pose({ frame, a }) {
      const at = [0, 0, 0, 1, 1, 1, 2, 2][frame], hop = frame === 3 || frame === 6 || frame === 0;
      pics.forEach((p, i) => { p.visible = i === at; p.scale.setScalar(hop ? 1.5 : 1.35); });
      first.forEach((g, i) => { g.visible = i === at; g.position.set(-1.44, 4.05 + (hop ? 0.22 : 0), 1); g.rotation.z = hop ? 0.16 : 0.03; });
      hero.look(hop ? 3 : frame === 5 ? 1 : frame === 2 || frame === 7 ? 2 : 0); hero.root.position.y = 0.95 + (hop ? 0.14 : 0) + sin(a) * 0.02;
    } };
  },
});
import { THINGS_1 } from './dinge-1';
import { THINGS_2 } from './dinge-2';
import { THINGS_3 } from './dinge-3';
const PICS = { ...THINGS_1, ...THINGS_2, ...THINGS_3 };

export default [figuren, huete, zeichen, cover];
