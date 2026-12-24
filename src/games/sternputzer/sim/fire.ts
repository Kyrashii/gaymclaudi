import { TAU } from '@kit/math';
import type { BulletOptions, Script } from './world';

/** Fire patterns for ordinary foes. Times in seconds, speeds in pixels per second. */

/** Fan at the ship every `every` seconds, `times` times. */
export const aim = (n = 1, every = 1.8, sp = 80, spread = 0.5, first = 0.7, times = 9, o?: BulletOptions): Script => function* (w, f) {
  yield first;
  for (let k = 0; k < times; k++) { w.fan(f, n === 1 ? 1 + Math.round(w.rank) : w.many(n), n === 1 ? 0.3 * w.rank : spread, sp, undefined, o); yield every; }
};
/** Line of shots in the direction the ship had at the first one. */
export const chain = (len = 4, every = 2, sp = 100, first = 0.8, o?: BulletOptions): Script => function* (w, f) {
  yield first;
  for (;;) { const a = w.aim(f.x, f.y); for (let i = 0; i < w.many(len); i++) { w.bullet(f.x, f.y, a, sp, { kind: 'nadel', c: 1, ...o }); yield 0.09; } yield every; }
};
export const ring = (n = 10, every = 2, sp = 60, first = 0.9, o?: BulletOptions): Script => function* (w, f) {
  yield first;
  for (let k = 0; ; k++) { const m = w.many(n); w.ring(f, m, sp, k % 2 ? Math.PI / m : 0, o); yield every; }
};
/** Turning arms. */
export const spiral = (arms = 2, every = 0.12, turn = 0.24, sp = 65, len = 14, rest = 1.4, o?: BulletOptions): Script => function* (w, f) {
  yield 0.9;
  for (let a = f.id; ; ) { for (let i = 0; i < len; i++) { w.ring(f, w.many(arms), sp, (a += turn), { c: 4, ...o }); yield every; } yield rest; }
};
/** Lets drops fall while it flies by. */
export const drip = (every = 0.55, sp = 55, o?: BulletOptions): Script => function* (w, f) { yield 0.35; for (;;) { w.bullet(f.x, f.y, Math.PI / 2, sp, { c: 1, ...o }); yield every / (1 + w.rank * 0.3); } };
/** Big ones that burst into a ring. */
export const burst = (n = 8, after = 1.1, every = 2.6, sp = 70, first = 0.9, o?: BulletOptions): Script => function* (w, f) { yield first; for (;;) { w.bullet(f.x, f.y, w.aim(f.x, f.y), sp, { kind: 'gross', c: 2, split: after, n: w.many(n), ...o }); yield every; } };
/** One shot at a random moment, for swarms that should not fire in step. */
export const once = (sp = 80, late = 1.5, o?: BulletOptions): Script => function* (w, f) { yield w.rng.range(0.4, late); w.fan(f, 1 + Math.round(w.rank), 0.35, sp, undefined, o); };
/** Slows to a halt, looks for the ship and flies on. */
export const stare = (n = 6, every = 2.8, first = 0.9): Script => function* (w, f) { yield first; for (;;) { w.ring(f, w.many(n), 95, w.rng.range(0, TAU), { acc: -85, lo: 6, look: 1.15, c: 4 }); yield 1.2; for (const b of w.bullets) if (b.c === 4 && b.look === 0 && b.sp < 20) { b.acc = 120; b.hi = 105 * (1 + w.rank * 0.15); } yield every - 1.2; } };
/** Curved petals, half turning left and half right. */
export const petal = (n = 7, every = 2.2, sp = 62, first = 0.9, c = 2): Script => function* (w, f) { yield first; for (let k = 0; ; k++) { const m = w.many(n), s = k % 2 ? 1 : -1; w.ring(f, m, sp, k * 0.3, { turn: 0.7 * s, turnFor: 1.6, c }); yield every; } };
/** Wall with a gap around the ship's column. */
export const curtain = (n = 9, every = 2.6, sp = 58): Script => function* (w, f) { yield 1; for (;;) { const g = w.rng.range(-0.5, 0.5); const m = w.many(n); for (let i = 0; i < m; i++) { const u = (i / (m - 1)) * 2 - 1; if (Math.abs(u - g) < 0.17) continue; w.bullet(f.x, f.y, Math.PI / 2 + u * 1.15, sp, { kind: 'ring', c: 1 }); } yield every; } };
