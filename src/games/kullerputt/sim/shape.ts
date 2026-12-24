/** Plan coordinates: x to the right, y up the screen ("north"). Heights are separate. */
export type P = [x: number, y: number];
export type Box = [x0: number, y0: number, x1: number, y1: number];
/** Signed distance in the plane: negative inside. */
export interface Shape { d(x: number, y: number): number; box: Box }

const { hypot, abs, min, max } = Math;

export function rect(x0: number, y0: number, x1: number, y1: number, r = 0.35): Shape {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = abs(x1 - x0) / 2, hy = abs(y1 - y0) / 2, k = min(r, hx, hy);
  return {
    d(x, y) { const u = abs(x - cx) - hx + k, v = abs(y - cy) - hy + k; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - k; },
    box: [cx - hx, cy - hy, cx + hx, cy + hy],
  };
}
export function disc(x0: number, y0: number, r: number): Shape {
  return { d: (x, y) => hypot(x - x0, y - y0) - r, box: [x0 - r, y0 - r, x0 + r, y0 + r] };
}
export function ring(x0: number, y0: number, r0: number, r1: number): Shape {
  const m = (r0 + r1) / 2, w = (r1 - r0) / 2;
  return { d: (x, y) => abs(hypot(x - x0, y - y0) - m) - w, box: [x0 - r1, y0 - r1, x0 + r1, y0 + r1] };
}
/** A band of the given width along the points, with round joints and ends. */
export function path(pts: P[], width: number): Shape {
  const r = width / 2, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return {
    d(x, y) {
      let best = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], dx = pts[i][0] - ax, dy = pts[i][1] - ay, t = min(1, max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        best = min(best, hypot(x - ax - t * dx, y - ay - t * dy));
      }
      return best - r;
    },
    box: [min(...xs) - r, min(...ys) - r, max(...xs) + r, max(...ys) + r],
  };
}
/** Any polygon, corners rounded by `r`. */
export function poly(pts: P[], r = 0): Shape {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return {
    d(x, y) {
      let best = Infinity, inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, t = min(1, max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
        best = min(best, hypot(x - ax - t * dx, y - ay - t * dy));
        if (ay > y !== by > y && x < (dx * (y - ay)) / dy + ax) inside = !inside;
      }
      return (inside ? -best : best) - r;
    },
    box: [min(...xs) - r, min(...ys) - r, max(...xs) + r, max(...ys) + r],
  };
}
export function turned(s: Shape, x0: number, y0: number, deg: number): Shape {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), [bx0, by0, bx1, by1] = s.box;
  const pts = [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]].map(([x, y]) => [x0 + (x - x0) * c - (y - y0) * n, y0 + (x - x0) * n + (y - y0) * c]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { d(x, y) { const u = x - x0, v = y - y0; return s.d(x0 + u * c + v * n, y0 - u * n + v * c); }, box: [min(...xs), min(...ys), max(...xs), max(...ys)] };
}
export const boxOf = (list: Box[]): Box => [min(...list.map((b) => b[0])), min(...list.map((b) => b[1])), max(...list.map((b) => b[2])), max(...list.map((b) => b[3]))];
export function join(...s: Shape[]): Shape {
  return { d(x, y) { let d = Infinity; for (const a of s) d = min(d, a.d(x, y)); return d; }, box: boxOf(s.map((a) => a.box)) };
}
export function cut(a: Shape, ...b: Shape[]): Shape {
  return { d(x, y) { let d = a.d(x, y); for (const c of b) d = max(d, -c.d(x, y)); return d; }, box: a.box };
}
export const grow = (s: Shape, by: number): Shape => ({ d: (x, y) => s.d(x, y) - by, box: [s.box[0] - by, s.box[1] - by, s.box[2] + by, s.box[3] + by] });

/* ------------------------------------------------ outlines */

/** A closed outline; the inside is on the left. */
export type Loop = P[];

const CORNERS: P[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Outlines plus the filled cells, from one pass so floor and curb share every vertex. */
export function trace(s: Shape, cell: number): { loops: Loop[]; cells: P[][] } {
  const x0 = s.box[0] - cell * 1.37, y0 = s.box[1] - cell * 1.41, nx = Math.ceil((s.box[2] - x0) / cell) + 2, ny = Math.ceil((s.box[3] - y0) / cell) + 2;
  const v = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const d = s.d(x0 + i * cell, y0 + j * cell); v[j * (nx + 1) + i] = d === 0 ? 1e-9 : d; }
  const memo = new Map<number, P>();
  /** Exact crossing on a grid edge, found by bisection. */
  const cross = (i: number, j: number, vertical: boolean): P => {
    const key = (j * (nx + 1) + i) * 2 + (vertical ? 1 : 0), old = memo.get(key);
    if (old) return old;
    const ax = x0 + i * cell, ay = y0 + j * cell, bx = vertical ? ax : ax + cell, by = vertical ? ay + cell : ay, neg = s.d(ax, ay) < 0;
    let lo = 0, hi = 1;
    for (let n = 0; n < 22; n++) { const m = (lo + hi) / 2; if (s.d(ax + (bx - ax) * m, ay + (by - ay) * m) < 0 === neg) lo = m; else hi = m; }
    const t = (lo + hi) / 2, p: P = [ax + (bx - ax) * t, ay + (by - ay) * t];
    memo.set(key, p);
    return p;
  };
  const next = new Map<P, P>(), cells: P[][] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = CORNERS.map(([a, b]) => v[(j + b) * (nx + 1) + i + a] < 0), n = c.filter(Boolean).length;
    if (!n) continue;
    const at = (k: number): P => [x0 + (i + CORNERS[k][0]) * cell, y0 + (j + CORNERS[k][1]) * cell];
    if (n === 4) { cells.push([at(0), at(1), at(2), at(3)]); continue; }
    const edge = (k: number) => (k === 0 ? cross(i, j, false) : k === 1 ? cross(i + 1, j, true) : k === 2 ? cross(i, j + 1, false) : cross(i, j, true));
    const emit = (list: { p: P; out?: boolean }[]) => {
      cells.push(list.map((q) => q.p));
      list.forEach((q, k) => { if (q.out) next.set(q.p, list[(k + 1) % list.length].p); });
    };
    if (n === 2 && c[0] === c[2]) { for (let k = 0; k < 4; k++) if (c[k]) emit([{ p: at(k) }, { p: edge(k), out: true }, { p: edge((k + 3) % 4) }]); continue; }
    const list: { p: P; out?: boolean }[] = [];
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (c[k]) list.push({ p: at(k) }); if (c[k] !== c[m]) list.push({ p: edge(k), out: c[k] }); }
    emit(list);
  }
  const loops: Loop[] = [], seen = new Set<P>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: Loop = [];
    for (let p: P | undefined = start; p && !seen.has(p); p = next.get(p)) { seen.add(p); loop.push(p); }
    const clean = tidy(loop);
    if (clean.length > 2) loops.push(clean);
  }
  return { loops, cells };
}

/** Drops points that lie on a straight line, so long walls are one piece. */
function tidy(loop: Loop): Loop {
  const out: Loop = [], n = loop.length;
  for (let i = 0; i < n; i++) {
    const a = out.length ? out[out.length - 1] : loop[(i + n - 1) % n], b = loop[i], c = loop[(i + 1) % n];
    if (hypot(b[0] - a[0], b[1] - a[1]) < 0.012) continue;
    const area = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), l = hypot(c[0] - a[0], c[1] - a[1]);
    if (area > l * 0.0015) out.push(b);
  }
  return out;
}

/** Splits long edges, for smooth height changes along a curb. */
export function split(loop: Loop, most: number): Loop {
  return loop.flatMap((a, i) => {
    const b = loop[(i + 1) % loop.length], n = Math.max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / most));
    return Array.from({ length: n }, (_, k): P => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
}
