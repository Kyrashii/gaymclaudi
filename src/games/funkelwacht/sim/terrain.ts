import { clamp, hash2, lerp } from '@kit/math';
import type { StageId } from './data';

export const CELL = 44;
export interface Prop { sheet: string; x: number; y: number; flip: boolean; /** Radius of the trunk, 0 = walk through. */ solid: number; glow: number }
interface Kind { sheet: string; weight: number; solid?: number; glow?: number; /** Grows in groves or in meadows rather than anywhere. */ likes?: 'grove' | 'meadow' }

const KINDS: Record<StageId, Kind[]> = {
  garten: [
    { sheet: 'baum-a', weight: 5, solid: 7, likes: 'grove' }, { sheet: 'baum-b', weight: 3, solid: 6, likes: 'grove' }, { sheet: 'busch', weight: 5, likes: 'grove' }, { sheet: 'stein', weight: 3, solid: 8 }, { sheet: 'stumpf', weight: 1.5, solid: 7, likes: 'grove' }, { sheet: 'leuchtpilz', weight: 2.5, glow: 1 },
    { sheet: 'gras', weight: 18 }, { sheet: 'blume-a', weight: 9, likes: 'meadow' }, { sheet: 'blume-b', weight: 9, likes: 'meadow' },
  ],
  moor: [
    { sheet: 'baum-c', weight: 6, solid: 7, likes: 'grove' }, { sheet: 'tanne', weight: 3, solid: 7, likes: 'grove' }, { sheet: 'moorbusch', weight: 5 }, { sheet: 'moorstein', weight: 3, solid: 8 }, { sheet: 'stumpf', weight: 2, solid: 7, likes: 'grove' }, { sheet: 'schilf', weight: 9, likes: 'meadow' }, { sheet: 'leuchtpilz', weight: 5, glow: 1 },
    { sheet: 'moorgras', weight: 22 },
  ],
  gipfel: [
    { sheet: 'schneetanne', weight: 6, solid: 8, likes: 'grove' }, { sheet: 'schneetanne-klein', weight: 4, solid: 6, likes: 'grove' }, { sheet: 'schneebusch', weight: 5 }, { sheet: 'schneestein', weight: 4, solid: 8 }, { sheet: 'kristall', weight: 3.5, solid: 7, glow: 1, likes: 'meadow' }, { sheet: 'schneemann', weight: 0.8, solid: 7 },
    { sheet: 'frostgras', weight: 15 },
  ],
  strand: [
    { sheet: 'palme', weight: 6, solid: 6, likes: 'grove' }, { sheet: 'strandbusch', weight: 4, likes: 'grove' }, { sheet: 'strandstein', weight: 3, solid: 8 }, { sheet: 'koralle', weight: 3, glow: 1, likes: 'meadow' }, { sheet: 'sandburg', weight: 0.6, solid: 11 },
    { sheet: 'strandgras', weight: 14 }, { sheet: 'muschel-boden', weight: 8, likes: 'meadow' },
  ],
  wolken: [
    { sheet: 'wolkenbaum', weight: 5, solid: 6, likes: 'grove' }, { sheet: 'wolkenbaum-b', weight: 4, solid: 6, likes: 'grove' }, { sheet: 'wolkenbusch', weight: 5 }, { sheet: 'wolkenstein', weight: 2, solid: 8 }, { sheet: 'mondstein', weight: 1.4, solid: 9, glow: 1 }, { sheet: 'windrad', weight: 2.2 },
    { sheet: 'wolkengras', weight: 14 }, { sheet: 'sternblume', weight: 7, glow: 1, likes: 'meadow' },
  ],
  mond: [
    { sheet: 'mondbaum', weight: 5, solid: 6, likes: 'grove' }, { sheet: 'mondbaum-b', weight: 4, solid: 6, likes: 'grove' }, { sheet: 'kissen', weight: 2.2, solid: 9 }, { sheet: 'kissen-b', weight: 2.2, solid: 9 }, { sheet: 'kaesestein', weight: 2.4, solid: 9 }, { sheet: 'mondbrocken', weight: 2.5, solid: 8 },
    { sheet: 'mondgras', weight: 14 }, { sheet: 'traumblume', weight: 7, glow: 1, likes: 'meadow' },
  ],
};

type Spot = [sheet: string, dx: number, dy: number, solid?: number];
/** Small scenes; every lantern stands next to one, so places can be told apart. */
const SCENES: Record<StageId, Spot[][]> = {
  garten: [
    [['brunnen', -66, 4, 13], ['blume-a', -44, 24], ['blume-b', -86, 26], ['busch', -90, -10]],
    [['bank', 0, -56, 9], ['wegweiser', 50, -38, 5], ['blume-b', -34, -46]],
    [['zelt', 70, -10, 15], ['zaun', 58, 34, 7], ['zaun', 92, 30, 7], ['leuchtpilz', 40, -40]],
    [['zaun', -52, -40, 7], ['zaun', -20, -46, 7], ['zaun', 12, -44, 7], ['blume-a', -40, -24], ['blume-b', -8, -30], ['blume-a', 24, -26]],
  ],
  moor: [
    [['zelt-moor', -70, -6, 15], ['stumpf', -44, 30, 7], ['wegweiser', 48, -32, 5]],
    [['zaun', 48, -34, 7], ['zaun', 80, -30, 7], ['schilf', 56, -14], ['schilf', 90, -8], ['leuchtpilz', 40, 34]],
    [['moorstein', -50, -38, 8], ['moorstein', 0, -60, 8], ['moorstein', 50, -38, 8], ['moorstein', 62, 14, 8], ['moorstein', -62, 14, 8], ['leuchtpilz', -30, -52], ['leuchtpilz', 30, -52]],
  ],
  gipfel: [
    [['iglu', -72, 2, 17], ['schneemann', -34, -44, 7]],
    [['bank-schnee', 0, -54, 9], ['kristall', 48, -36, 7]],
    [['zaun-schnee', 46, -36, 7], ['zaun-schnee', 78, -32, 7], ['schneetanne-klein', 104, -26, 6], ['schneemann', 62, 8, 7]],
  ],
  strand: [
    [['boot', -66, 0, 15], ['muschel-boden', -40, 28], ['strandgras', -92, 14]],
    [['sandburg', 62, 2, 13], ['muschel-boden', 44, 30], ['muschel-boden', 86, 24], ['zelt', 70, -52, 15]],
    [['bank', 0, -56, 9], ['palme', -48, -44, 6], ['palme', 48, -46, 6]],
  ],
  wolken: [
    [['wolkenschloss', -72, 0, 24], ['sternblume', -36, 30], ['wolkenbusch', -104, 22]],
    [['ballon', 66, -8, 9], ['windrad', 44, 26], ['sternblume', 92, 20]],
    [['mondstein', 0, -58, 9], ['sternblume', -34, -46], ['sternblume', 34, -46], ['windrad', -58, -22], ['windrad', 58, -22]],
  ],
  mond: [
    [['bett', -72, 0, 20], ['kissen', -40, 28, 9], ['traumblume', -104, 20]],
    [['rakete', 70, -6, 12], ['mondbrocken', 96, 16, 8], ['traumblume', 46, 26]],
    [['standuhr', 0, -58, 11], ['kissen-b', -38, -46, 9], ['traumblume', 34, -46], ['traumblume', 54, -30]],
    [['bett', 70, -8, 20], ['standuhr', 112, -20, 11], ['kissen-b', 44, 28, 9]],
  ],
};

export interface Pond { x: number; y: number; r: number; seed: number }
const POND = 390;

/** Smooth noise between 0 and 1 for groves, meadows and clearings. */
function patch(x: number, y: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j, seed), hash2(i + 1, j, seed), s), lerp(hash2(i, j + 1, seed), hash2(i + 1, j + 1, seed), s), t);
}

/** The place itself: trails, ponds, plants. Works everything out from the seed, so nothing needs storing. */
export class Land {
  /** Points along the trails, about 14 pixels apart. */
  readonly trail: { x: number; y: number }[] = [];
  readonly scenery: Prop[] = [];
  private props = new Map<number, Prop | null>();
  private ponds = new Map<number, Pond | null>();

  constructor(readonly stage: StageId, readonly seed: number, readonly lanterns: { x: number; y: number }[]) {
    let from = { x: 0, y: 0 };
    lanterns.forEach((to, i) => {
      const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1, n = Math.ceil(d / 14), bend = (hash2(i, 1, seed) - 0.5) * 150, wave = (hash2(i, 2, seed) - 0.5) * 46;
      for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, off = Math.sin(t * Math.PI) * bend + Math.sin(t * Math.PI * 4) * wave * Math.sin(t * Math.PI); this.trail.push({ x: from.x + dx * t - (dy / d) * off, y: from.y + dy * t + (dx / d) * off }); }
      from = to;
      const all = SCENES[stage], pick = all[(Math.floor(hash2(0, 3, seed) * all.length) + i) % all.length], m = hash2(i, 4, seed) > 0.5 ? -1 : 1;
      for (const [sheet, x, y, solid = 0] of pick) this.scenery.push({ sheet, x: to.x + x * m, y: to.y + y, flip: m < 0, solid, glow: ['leuchtpilz', 'kristall', 'sternblume', 'mondstein', 'traumblume'].includes(sheet) ? 1 : 0 });
    });
  }

  toTrail(x: number, y: number) { let q = Infinity; for (const p of this.trail) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < q) q = d; } return Math.sqrt(q); }

  private pondIn(i: number, j: number): Pond | null {
    const key = i * 73856 + j;
    let p = this.ponds.get(key);
    if (p === undefined) {
      const { seed } = this;
      p = null;
      if (hash2(i, j, seed + 11) < 0.62) {
        const r = 34 + hash2(i, j, seed + 12) * 44, x = (i + 0.5 + (hash2(i, j, seed + 13) - 0.5) * 0.5) * POND, y = (j + 0.5 + (hash2(i, j, seed + 14) - 0.5) * 0.5) * POND;
        if (Math.hypot(x, y) > r + 80 && this.toTrail(x, y) > r + 26 && !this.lanterns.some((l) => Math.hypot(l.x - x, l.y - y) < r + 120)) p = { x, y, r, seed: hash2(i, j, seed + 15) * 6 };
      }
      this.ponds.set(key, p);
    }
    return p;
  }
  /** Ponds that may touch the rectangle. */
  pondsNear(x0: number, y0: number, x1: number, y1: number) {
    const out: Pond[] = [];
    for (let i = Math.floor((x0 - 90) / POND); i <= Math.floor((x1 + 90) / POND); i++) for (let j = Math.floor((y0 - 90) / POND); j <= Math.floor((y1 + 90) / POND); j++) { const p = this.pondIn(i, j); if (p) out.push(p); }
    return out;
  }
  /** How many pixels inside the water a point is; negative on land. */
  depth(p: Pond, x: number, y: number) { const dx = x - p.x, dy = (y - p.y) * 1.4, a = Math.atan2(dy, dx); return p.r * (1 + Math.sin(a * 2 + p.seed) * 0.16 + Math.sin(a * 3 + p.seed * 2.3) * 0.1 + Math.sin(a * 5 + p.seed * 4) * 0.04) - Math.hypot(dx, dy); }
  wet(x: number, y: number) { return this.pondsNear(x, y, x, y).some((p) => this.depth(p, x, y) > 0); }

  /** What grows in a grid cell. */
  prop(cx: number, cy: number): Prop | null {
    const key = cx * 73856 + cy, known = this.props.get(key);
    if (known !== undefined) return known;
    const p = this.grow(cx, cy);
    if (this.props.size > 6000) this.props.clear();
    this.props.set(key, p);
    return p;
  }
  private grow(cx: number, cy: number): Prop | null {
    const { seed } = this, x = (cx + 0.15 + hash2(cx, cy, seed + 1) * 0.7) * CELL, y = (cy + 0.15 + hash2(cx, cy, seed + 2) * 0.7) * CELL;
    const grove = clamp((patch(x / 210, y / 210, seed + 21) - 0.3) * 2.2), meadow = clamp((patch(x / 180, y / 180, seed + 22) - 0.35) * 2.4);
    if (hash2(cx, cy, seed) > 0.24 + grove * 0.3 + meadow * 0.24) return null;
    if (Math.hypot(x, y) < 70 || this.lanterns.some((l) => Math.abs(l.x - x) < 112 && Math.abs(l.y - y) < 72)) return null;
    const kinds = KINDS[this.stage], weigh = (k: Kind) => k.weight * (k.likes === 'grove' ? 0.25 + grove * 2.4 : k.likes === 'meadow' ? 0.25 + meadow * 3 : 1);
    let r = hash2(cx, cy, seed + 3) * kinds.reduce((s, k) => s + weigh(k), 0);
    const k = kinds.find((q) => (r -= weigh(q)) <= 0) ?? kinds[kinds.length - 1];
    if (this.toTrail(x, y) < (k.solid ? 26 : 13) || this.pondsNear(x, y, x, y).some((p) => this.depth(p, x, y) > (k.solid ? -12 : -5))) return null;
    return { sheet: k.sheet, x, y, flip: hash2(cx, cy, seed + 4) > 0.5, solid: k.solid ?? 0, glow: k.glow ?? 0 };
  }
}
