import type { Build } from './table';
import { MATS, segment, type Part } from './physics';

/** Solid things the rules act on: bumpers, targets, crystals and wheels. The tag is the id of the thing. */
export function extras(t: Build): Part[] {
  return [
    ...t.bumpers.map((b) => segment([b.x, b.y], [b.x, b.y], MATS.rubber, b.r, { tag: b.id })),
    ...t.slings.map((s) => segment(s.a, s.b, MATS.rubber, 1, { tag: s.id })),
    ...t.targets.map((s) => segment(s.a, s.b, MATS.wall, 1.5, { tag: s.id })),
    ...t.crystals.map((c) => segment([c.x, c.y], [c.x, c.y], MATS.wall, c.r, { tag: c.id })),
    ...t.wheels.map((w) => segment([w.x, w.y], [w.x, w.y], { e: 0.35, fall: 0, mu: 0.9 }, w.r, { spin: w.speed, tag: 'rad' })),
  ];
}
