import { hash2 } from '@kit/math';
import type { StageId } from './data';

export const CELL = 44;
export interface Prop { sheet: string; x: number; y: number; flip: boolean; /** Radius of the trunk, 0 = walk through. */ solid: number; glow: number }
interface Kind { sheet: string; weight: number; solid?: number; glow?: number }

const KINDS: Record<StageId, Kind[]> = {
  garten: [
    { sheet: 'baum-a', weight: 5, solid: 7 }, { sheet: 'baum-b', weight: 3, solid: 6 }, { sheet: 'busch', weight: 5 }, { sheet: 'stein', weight: 3, solid: 8 }, { sheet: 'stumpf', weight: 1.5, solid: 7 }, { sheet: 'leuchtpilz', weight: 2.5, glow: 1 },
    { sheet: 'gras', weight: 22 }, { sheet: 'blume-a', weight: 9 }, { sheet: 'blume-b', weight: 9 },
  ],
  moor: [
    { sheet: 'baum-c', weight: 6, solid: 7 }, { sheet: 'tanne', weight: 3, solid: 7 }, { sheet: 'moorbusch', weight: 5 }, { sheet: 'moorstein', weight: 3, solid: 8 }, { sheet: 'stumpf', weight: 2, solid: 7 }, { sheet: 'schilf', weight: 9 }, { sheet: 'leuchtpilz', weight: 5, glow: 1 },
    { sheet: 'moorgras', weight: 26 },
  ],
  gipfel: [
    { sheet: 'schneetanne', weight: 6, solid: 8 }, { sheet: 'schneetanne-klein', weight: 4, solid: 6 }, { sheet: 'schneebusch', weight: 5 }, { sheet: 'schneestein', weight: 4, solid: 8 }, { sheet: 'kristall', weight: 3.5, solid: 7, glow: 1 }, { sheet: 'schneemann', weight: 0.8, solid: 7 },
    { sheet: 'frostgras', weight: 16 },
  ],
};
const totals = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.reduce((s, x) => s + x.weight, 0)])) as Record<StageId, number>;

/** What grows in a grid cell. The same answer every time, so nothing needs storing. */
export function propAt(stage: StageId, seed: number, cx: number, cy: number): Prop | null {
  if (hash2(cx, cy, seed) > 0.42) return null;
  const x = (cx + 0.15 + hash2(cx, cy, seed + 1) * 0.7) * CELL, y = (cy + 0.15 + hash2(cx, cy, seed + 2) * 0.7) * CELL;
  if (Math.hypot(x, y) < 70) return null;
  let r = hash2(cx, cy, seed + 3) * totals[stage];
  for (const k of KINDS[stage]) if ((r -= k.weight) <= 0) return { sheet: k.sheet, x, y, flip: hash2(cx, cy, seed + 4) > 0.5, solid: k.solid ?? 0, glow: k.glow ?? 0 };
  return null;
}
