import { Rng, hash2 } from '@kit/math';
import type { NodeKind } from './data';

/** Kinds of ground. */
export const T = { Wiese: 0, Wasser: 1, Sand: 2, Dickicht: 3, Erde: 4 } as const;
type Blob = readonly [x: number, y: number, r: number];
/** Groups of plants: how many groups, how many in each, nearest and farthest distance from the boot. */
type Group = readonly [kind: NodeKind, groups: number, each: number, near: number, far: number];

export interface Place {
  size: number; seed: number;
  /** 'wasser' starts with a lake and puts `land` into it, everything else is a meadow with `lakes`. */
  base?: 'wiese' | 'wasser' | 'sand';
  land?: Blob[]; lakes?: Blob[]; soil?: Blob[]; sand?: Blob[]; grass?: Blob[];
  groups: Group[];
  /** Where the old boot stands. */ start?: [number, number];
}
export interface Land { size: number; ground: Uint8Array; nodes: [tile: number, kind: NodeKind][]; start: [number, number] }

/** Soft noise around 0, about -0.5 to 0.5. */
export function wobble(x: number, y: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  const p = hash2(xi, yi, seed), q = hash2(xi + 1, yi, seed), r = hash2(xi, yi + 1, seed), s = hash2(xi + 1, yi + 1, seed);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b - 0.5;
}

export function makeLand(p: Place): Land {
  const { size, seed } = p, rng = new Rng(seed * 7919 + 13), ground = new Uint8Array(size * size), start = p.start ?? [Math.floor(size / 2) - 1, Math.floor(size / 2) - 1];
  const inside = (list: Blob[] | undefined, x: number, y: number, s: number) => !!list?.some(([a, b, r]) => Math.hypot(x - a, y - b) + wobble(x * 0.42, y * 0.42, seed + s) * r * 0.55 < r);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const edge = Math.min(x, y, size - 1 - x, size - 1 - y) + wobble(x * 0.5, y * 0.5, seed) * 2.2;
    let g: number = p.base === 'wasser' ? (inside(p.land, x, y, 1) ? T.Wiese : T.Wasser) : p.base === 'sand' ? T.Sand : T.Wiese;
    if (inside(p.sand, x, y, 4)) g = g === T.Wasser ? g : T.Sand;
    if (inside(p.grass, x, y, 5)) g = T.Wiese;
    if (inside(p.soil, x, y, 2) && g === T.Wiese) g = T.Erde;
    if (inside(p.lakes, x, y, 3)) g = T.Wasser;
    if (p.base !== 'wasser' && edge < 2.2) g = T.Dickicht;
    ground[y * size + x] = g;
  }
  // Every puddle gets a rim of sand here and there.
  const shore = ground.slice();
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    const i = y * size + x;
    if (shore[i] === T.Wiese && [i - 1, i + 1, i - size, i + size].some((j) => shore[j] === T.Wasser) && wobble(x * 0.3, y * 0.3, seed + 9) > -0.08) ground[i] = T.Sand;
  }
  const taken = new Set<number>(), nodes: Land['nodes'] = [];
  for (let y = -2; y < 5; y++) for (let x = -2; x < 5; x++) taken.add((start[1] + y) * size + start[0] + x);
  for (const [kind, groups, each, near, far] of p.groups) for (let g = 0; g < groups; g++) {
    for (let tries = 0; tries < 220; tries++) {
      // Groups spread around the boot like the hours on a clock.
      const a = ((g + rng.next() * 0.8) / groups) * 6.283 + seed + kind.length * 1.7, d = rng.range(near, far), cx = start[0] + 1.5 + Math.cos(a) * d, cy = start[1] + 1 + Math.sin(a) * d;
      const spots: number[] = [];
      for (let y = Math.floor(cy - 3); y <= cy + 3; y++) for (let x = Math.floor(cx - 3); x <= cx + 3; x++) {
        const i = y * size + x, k = ground[i];
        if (x < 1 || y < 1 || x >= size - 1 || y >= size - 1 || taken.has(i) || k === T.Wasser || k === T.Dickicht || (k === T.Sand && kind !== 'fels' && kind !== 'fund') || (k === T.Erde && kind !== 'fund')) continue;
        spots.push(i);
      }
      if (spots.length < each * 1.3) continue;
      const want = spots.map((i) => [Math.hypot((i % size) - cx, Math.floor(i / size) - cy) + rng.next() * 1.6, i] as const).sort((q, r) => q[0] - r[0]).slice(0, each);
      for (const [, i] of want) { taken.add(i); nodes.push([i, kind]); }
      break;
    }
  }
  return { size, ground, nodes, start };
}
