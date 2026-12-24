export type Pt = [x: number, y: number];
const RAD = Math.PI / 180;

/** Points along a circle, angles in degrees: 0 is right, 90 is down. */
export function arc(cx: number, cy: number, r: number, from: number, to: number, ry = r): Pt[] {
  const n = Math.max(3, Math.ceil((Math.abs(to - from) * RAD * Math.max(r, ry)) / 5));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * RAD; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });
}

/** Smooth curve through all points, about one point every `step` pixels. */
export function curve(p: Pt[], step = 4): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** Swaps left and right around `axis`. Keeps the winding of polygons irrelevant, nothing here depends on it. */
export const mirror = (p: Pt[], axis: number): Pt[] => p.map(([x, y]) => [axis * 2 - x, y]);
export const shift = (p: Pt[], dx: number, dy: number): Pt[] => p.map(([x, y]) => [x + dx, y + dy]);

export function inside(p: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[i], [bx, by] = p[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** Polyline with its length, for rails and walking paths. */
export class Path {
  readonly at: number[] = [0];
  readonly length: number;
  constructor(readonly pts: Pt[]) {
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.length = this.at[this.at.length - 1];
  }
  /** Position and direction after `s` pixels. */
  point(s: number) {
    let lo = 0, hi = this.pts.length - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.at[m] <= s) lo = m; else hi = m - 1; }
    const a = this.pts[lo], b = this.pts[lo + 1], l = this.at[lo + 1] - this.at[lo] || 1, t = Math.min(1, Math.max(0, (s - this.at[lo]) / l));
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l };
  }
}
