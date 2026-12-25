import { S, THREE, sheet, star, type Kit, type SheetDef } from '@sprites';
import { HEADINGS, KEY, PI, SCALE, abs, at, atan2, big, cos, eyes, flower, hypot, max, rbox, rope, sin, turn, type O, type V } from './parts';

/** Dampfnudel: a steam dumpling on wheels, with a face where others have a smokebox. */
export function loco(k: Kit) {
  const body = k.mat(KEY.body), trim = k.mat(KEY.trim, { weight: 1.2 }), cream = k.mat(['#d9a58f', '#f3cdb0', '#fff1dc', '#fff8ea', '#ffffff']), dark = k.mat('#5b4a6e'), steel = k.mat('#a9aecb'), glow = k.mat('#ffeeb0', { glow: 0.9, weight: 1.8 }), pink = k.mat('#ff8f9c', { weight: 2, soft: true }), { eye, shine } = eyes(k);
  const g = k.group();
  g.add(rbox(k, 0.98, 0.22, 1.9, dark, [0, 0.2, -0.02], 0.08));
  g.add(k.sdf(S.melt(0.25, S.egg(0, 0.86, 0.3, 0.56, 0.56, 0.7), S.egg(0, 0.8, 0.62, 0.52, 0.5, 0.42)), (x, y, z) => (z > 0.72 && hypot(x, y - 0.82) < 0.46 ? cream : abs(z - 0.02) < 0.06 ? trim : body), [[-0.75, 0.15, -0.6], [0.75, 1.6, 1.25]], 0.05));
  // Cab with a big round roof.
  g.add(rbox(k, 1.02, 0.86, 0.66, (x, y, z) => (y > 0 && y < 0.3 && (abs(x) > 0.45 ? abs(z) < 0.2 : abs(x) < 0.3) ? glow : body), [0, 0.38, -0.6], 0.1));
  g.add(k.sdf(S.egg(0, 1.27, -0.6, 0.62, 0.15, 0.46), trim, [[-0.8, 1, -1.2], [0.8, 1.6, 0]], 0.05));
  g.add(k.tube(0.15, 0.15, 0.3, dark, [0, 1.32, 0.42]), k.lathe([[0.001, 0], [0.16, 0], [0.27, 0.2], [0.27, 0.27], [0.18, 0.27], [0.17, 0.12], [0.001, 0.12]], trim, [0, 1.56, 0.42]));
  g.add(k.ball(0.15, trim, [0, 1.42, -0.02], [1, 0.9, 1]));
  for (const s of [-1, 1]) g.add(k.ball(0.135, eye, [0.23 * s, 0.93, 1.0], [0.85, 1.3, 0.5]), k.ball(0.055, shine, [0.23 * s - 0.045, 1.02, 1.07]), k.ball(0.1, pink, [0.36 * s, 0.72, 0.96], [1, 0.65, 0.5]));
  g.add(k.ball(0.055, eye, [0, 0.76, 1.05], [1.7, 0.6, 0.5]));
  g.add(rbox(k, 1.0, 0.16, 0.12, trim, [0, 0.2, 0.98], 0.05));
  const wheels: O[] = [], rods: O[] = [];
  for (const s of [-1, 1]) {
    for (const [z, r] of [[0.55, 0.25], [0, 0.25], [-0.6, 0.31]] as const) { const w = k.group([0.52 * s, r, z], turn(k.tube(r, r, 0.12, (x, _y, q) => (hypot(x, q) < r * 0.45 ? trim : steel), [-0.06, 0, 0], 20), 0, 0, -PI / 2), k.box(0.16, r * 1.5, 0.06, dark), k.box(0.16, 0.06, r * 1.5, dark)); wheels.push(w); g.add(w); }
    const rod = k.box(0.06, 0.08, 0.9, cream, [0.62 * s, 0.25, 0.1]); rods.push(rod); g.add(rod);
  }
  return { root: g, spin(t: number) { wheels.forEach((w) => { w.rotation.x = t * PI / 2; }); rods.forEach((r) => { r.position.y = 0.25 + sin(t * PI * 2) * 0.08; r.position.z = 0.1 + cos(t * PI * 2) * 0.08; }); } };
}
/** An open tub on wheels. The passenger is drawn on top of it. */
export function wagon(k: Kit) {
  const body = k.mat(KEY.wagon), trim = k.mat(KEY.trim, { weight: 1.2 }), dark = k.mat('#5b4a6e'), steel = k.mat('#a9aecb'), seat = k.mat('#8d5a6b');
  const g = k.group();
  g.add(rbox(k, 0.92, 0.16, 1.24, dark, [0, 0.2, 0], 0.06));
  g.add(k.sdf(S.cut(S.box(0, 0.62, 0, 0.55, 0.32, 0.64, 0.2), S.box(0, 0.86, 0, 0.42, 0.36, 0.5, 0.14)), (x, y, z) => (abs(x) < 0.44 && abs(z) < 0.52 && y < 0.92 ? seat : y > 0.8 ? trim : body), [[-0.7, 0.2, -0.8], [0.7, 1.1, 0.8]], 0.045));
  for (const s of [-1, 1]) { for (const z of [0.38, -0.38]) g.add(turn(k.tube(0.2, 0.2, 0.12, (x, _y, q) => (hypot(x, q) < 0.09 ? trim : steel), [0.44 * s + 0.06, 0.2, z], 18), 0, 0, PI / 2)); g.add(k.cookie(star(5, 0.17, 0.08), 0.05, trim, [0, 0, 0], 0.01)); const c = g.children[g.children.length - 1]; at(turn(c as O, 0, PI / 2, 0), 0.56 * s, 0.58, 0); }
  g.add(k.ball(0.08, dark, [0, 0.3, 0.74]), k.ball(0.08, dark, [0, 0.3, -0.74]));
  return g;
}
const base = { scale: SCALE, canvas: 60, pitch: 50, dirs: HEADINGS, centerY: 0.7 } as const;

/* Hats sit where the dome is, right behind the chimney. */
const HATS: Record<string, (k: Kit) => O[]> = {
  schleife: (k) => { const m = k.mat('#ff5f86', { weight: 1.6 }); return [k.ball(0.26, m, [-0.24, 0.1, 0], [1.1, 0.95, 0.5]), k.ball(0.26, m, [0.24, 0.1, 0], [1.1, 0.95, 0.5]), k.ball(0.12, k.mat('#ffb3c4', { weight: 2 }), [0, 0.1, 0.05])]; },
  kirsche: (k) => { const c = k.mat('#fff6ea'), r = k.mat('#e8344e', { weight: 1.5 }), g = k.mat('#5f9a4a', { weight: 2 }); return [k.ball(0.34, c, [0, 0, 0], [1, 0.5, 1]), k.ball(0.25, c, [0, 0.15, 0], [1, 0.6, 1]), k.ball(0.18, r, [0, 0.36, 0]), rope(k, [[0, 0.5, 0], [0.04, 0.64, 0], [0.16, 0.76, 0]], 0.03, g)]; },
  blumen: (k) => { const c = ['#ffffff', '#ffb0d0', '#ffe27a', '#b9a0f5'].map((x) => k.mat(x, { weight: 1.4 })), y = k.mat('#f5a13d', { weight: 2 }); return Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * PI * 2, f = flower(k, c[i % 4], y, 0.19); f.position.set(cos(a) * 0.36, 0.06, sin(a) * 0.36); f.lookAt(new THREE.Vector3(cos(a) * 2, 1.6, sin(a) * 2)); return f; }); },
  zylinder: (k) => { const b = k.mat('#45395f'), r = k.mat('#ff9a3c', { weight: 1.6 }); return [k.tube(0.4, 0.4, 0.06, b, [0, -0.02, 0]), k.tube(0.26, 0.3, 0.46, (_x, y) => (y < 0.14 ? r : b), [0, 0.03, 0])]; },
  muetze: (k) => { const r = k.mat('#e2435a'), w = k.mat('#fff6ea'); return [k.sdf(S.melt(0.1, S.limb([0, 0.05, 0], [0.1, 0.4, -0.05], 0.28, 0.13), S.limb([0.1, 0.4, -0.05], [0.4, 0.36, -0.1], 0.13, 0.05)), r, [[-0.45, -0.2, -0.45], [0.6, 0.7, 0.45]], 0.045), turn(k.torus(0.28, 0.09, w, [0, 0.02, 0]), PI / 2, 0, 0), k.ball(0.12, w, [0.46, 0.34, -0.1])]; },
  krone: (k) => { const g = k.mat('#ffc93c', { weight: 1.4 }), r = k.mat('#f0566e', { weight: 2.5 }), b = k.mat('#6fd0f0', { weight: 2.5 }), out: O[] = [k.tube(0.28, 0.33, 0.2, g)]; for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; out.push(k.tube(0.1, 0.01, 0.24, g, [cos(a) * 0.29, 0.16, sin(a) * 0.29], 8), k.ball(0.055, i % 2 ? r : b, [cos(a) * 0.33, 0.1, sin(a) * 0.33])); } return out; },
  ohren: (k) => { const w = k.mat('#fff4f0'), p = k.mat('#ff9fb4', { weight: 1.5 }); return [-1, 1].map((s) => turn(k.sdf(S.egg(0, 0.32, 0, 0.13, 0.4, 0.09), (_x, y, z) => (z > 0.045 && y > 0.05 && y < 0.6 ? p : w), [[-0.25, -0.2, -0.2], [0.25, 0.85, 0.2]], 0.035, [0.2 * s, 0, 0]), -0.15, 0, -0.18 * s)); },
  propeller: (k) => { const c = ['#f0566e', '#ffd35e', '#5fb0e8', '#7fd08a'].map((x) => k.mat(x)), d = k.mat('#5b4a6e'); return [k.sdf(S.cut(S.ball(0, 0, 0, 0.36), S.box(0, -0.5, 0, 1, 0.5, 1, 0.01)), (x, _y, z) => c[Math.floor((atan2(z, x) / PI + 1) * 2.99) % 4], [[-0.45, -0.1, -0.45], [0.45, 0.45, 0.45]], 0.04), k.tube(0.04, 0.04, 0.2, d, [0, 0.34, 0]), k.box(0.8, 0.05, 0.14, c[1], [0, 0.54, 0])]; },
  einhorn: (k) => { const w = k.mat('#fff3fb'), p = k.mat('#e3a2f0', { weight: 1.5 }), m = ['#ff9fc4', '#a8c8ff', '#b8f0d0'].map((x) => k.mat(x)); return [k.sdf(S.limb([0, 0, 0.1], [0, 0.72, 0.28], 0.15, 0.02), (_x, y) => ((y * 6 + 9) % 1 < 0.35 ? p : w), [[-0.25, -0.15, -0.15], [0.25, 0.85, 0.45]], 0.035), ...m.map((c, i) => k.ball(0.17 - i * 0.01, c, [0, 0.06 - i * 0.03, -0.12 - i * 0.2]))]; },
  stern: (k) => { const y = k.mat('#ffe27a', { glow: 0.9, weight: 1.4 }), b = k.mat('#5a68c8'); return [k.tube(0.2, 0.12, 0.12, b, [0, -0.02, 0]), k.tube(0.03, 0.03, 0.2, b, [0, 0.1, 0]), at(k.cookie(star(5, 0.3, 0.14), 0.12, y), 0, 0.5, 0)]; },
};
export default [
  sheet({ ...base, name: 'lok', clips: { rollt: { frames: 3, fps: 10 } }, build(k) { const l = loco(k); return { root: l.root, pose: ({ t }) => l.spin(t) }; } }),
  sheet({ ...base, name: 'wagen', build: (k) => ({ root: wagon(k) }) }),
  ...Object.entries(HATS).map(([name, make]) => sheet({ ...base, name: `hut-${name}`, build(k) { const g = k.group([0, 1.5, -0.02], ...make(k)); return { root: k.group([0, 0, 0], g) }; } })),
  // For the menus: hats alone, larger.
  ...Object.entries(HATS).map(([name, make]): SheetDef => sheet({ name: `i-${name}`, scale: 24, canvas: 48, pitch: 25, centerY: 0.3, build: (k) => ({ root: turn(k.group([0, 0, 0], ...make(k)), 0, 0.3, 0) }) })),
];
void max; void big; void ({} as V);
