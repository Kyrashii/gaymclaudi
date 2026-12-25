import { hash2 } from '@kit/math';
import { FLOOR, H, W, type Build, type TableId } from '../sim/table';
import type { Pt } from '../sim/geom';
import { THEMES } from './theme';

/** Picture border around the table, for screens wider than it. */
export const EDGE = 88, FOOT = 120, TOP = 120;
const PW = W + EDGE * 2, PH = H + TOP + FOOT;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
type C3 = [number, number, number];
const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function noise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const BOW: C3[] = ['#ff7f96', '#ffb060', '#ffe27a', '#8fe0a8', '#7fc4ff', '#b48af0'].map(hex);
const clampDepth = (v: number) => Math.max(0, Math.min(1, v));
const cloud = (x: number, y: number, k: number, s: number) => noise(x / k, y / k, s) * 0.6 + noise((x / k) * 2.3, (y / k) * 2.3, s + 1) * 0.4;

export interface Painting { color: ImageData; normal: ImageData; rails: ImageData; /** Depth inside walls in pixels, for placing plants. */ depth(x: number, y: number): number }

/** Paints floor, walls and wires of a table from the very lines the ball bounces off. */
export function paint(t: Build, id: TableId): Painting {
  const th = THEMES[id], n = PW * PH, solid = new Uint8Array(n), dist = new Float32Array(n).fill(99), gx = new Float32Array(n), gy = new Float32Array(n);
  const px = (x: number) => x + EDGE, py = (y: number) => y + TOP;
  /* walls as a mask */
  const fill = (poly: Pt[]) => {
    const ys = poly.map((p) => p[1]), y0 = Math.max(-TOP, Math.floor(Math.min(...ys))), y1 = Math.min(H + FOOT - 1, Math.ceil(Math.max(...ys)));
    for (let y = y0; y <= y1; y++) {
      const cut: number[] = [], yy = y + 0.5;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j]; if (ay > yy !== by > yy) cut.push(((bx - ax) * (yy - ay)) / (by - ay) + ax); }
      cut.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i += 2) for (let x = Math.max(-EDGE, Math.round(cut[i])); x < Math.min(W + EDGE, Math.round(cut[i + 1])); x++) solid[py(y) * PW + px(x)] = 1;
    }
  };
  t.solids.forEach(fill);
  for (let y = -TOP; y < H + FOOT; y++) for (let x = -EDGE; x < W + EDGE; x++) if (x < 6 || x >= (y > FLOOR * 2 + 20 ? 204 : 202) || y < 4 || (y >= H + 14 && (x < 191 || y >= H + 22))) solid[py(y) * PW + px(x)] = 1;
  /* distance to the nearest edge, by growing outwards */
  const queue: number[] = [];
  for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const i = y * PW + x; if (solid[i] !== solid[i + 1] || solid[i] !== solid[i - 1] || solid[i] !== solid[i + PW] || solid[i] !== solid[i - PW]) { dist[i] = 0.5; queue.push(i); } }
  for (let q = 0; q < queue.length; q++) { const i = queue[q]; if (dist[i] > 22) continue; for (const [s, d] of [[1, 1], [-1, 1], [PW, 1], [-PW, 1], [PW + 1, 1.41], [PW - 1, 1.41], [-PW + 1, 1.41], [-PW - 1, 1.41]]) { const j = i + s; if (j >= 0 && j < n && solid[j] === solid[i] && dist[j] > dist[i] + d + 0.01) { dist[j] = dist[i] + d; queue.push(j); } } }
  for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const i = y * PW + x; if (dist[i] < 9) { const a = dist[i + 1] - dist[i - 1], b = dist[i + PW] - dist[i - PW], l = Math.hypot(a, b) || 1; gx[i] = a / l; gy[i] = b / l; } }

  const color = new ImageData(PW, PH), normal = new ImageData(PW, PH), cd = color.data, nd = normal.data;
  const put = (i: number, c: C3, nx = 0, ny = 0.6, glow = 0) => { const o = i * 4; cd[o] = c[0]; cd[o + 1] = c[1]; cd[o + 2] = c[2]; cd[o + 3] = 255; nd[o] = (nx * 0.5 + 0.5) * 255; nd[o + 1] = (ny * 0.5 + 0.5) * 255; nd[o + 2] = glow * 255; nd[o + 3] = 255; };
  const floor = th.floor.map(hex), fleck = th.fleck.map(hex), top = th.top.map(hex), rim = th.rim.map(hex), side = th.side.map(hex), step = (list: C3[], v: number, x: number, y: number) => list[Math.max(0, Math.min(list.length - 1, Math.floor(v * list.length + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.45)))];

  const ground = (x: number, y: number): { c: C3; glow?: number } => {
    const fl = 2 - Math.floor(Math.max(0, Math.min(H - 1, y)) / FLOOR), cy = (2 - fl) * FLOOR + (fl ? 150 : 140), cx = fl ? 104 : 96, dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), v = cloud(x, y, 34, 3);
    switch (id) {
      case 'wald': {
        // A path of flat stones winds up between the flippers.
        const way = Math.abs(x - cx - Math.sin(y / 38) * 26 - (noise(y / 13, 3, 5) - 0.5) * 8), sx = Math.floor((x + Math.floor(y / 11) * 6) / 15), sy = Math.floor(y / 11), ex = (x + Math.floor(y / 11) * 6) - sx * 15, ey = y - sy * 11;
        if (way < 19 && hash2(sx, sy, 8) > 0.22 && ex > 0 && ey > 0 && !((ex < 2 || ex > 13) && (ey < 2 || ey > 9))) return { c: mix(ey < 2 ? [150, 160, 128] : ey > 9 ? [92, 112, 98] : [126, 140, 116], floor[1], hash2(sx, sy, 9) * 0.35) };
        return { c: step(floor, (v - 0.2) * 1.65, x, y) };
      }
      case 'teich': {
        const w = Math.sin(y * 0.42 + Math.sin(x * 0.09 + y * 0.03) * 3 + noise(x / 20, y / 20, 2) * 5), deep = Math.min(1, r / 120);
        const c = step(floor, 0.95 - deep * 0.55 + (v - 0.5) * 0.9, x, y);
        return { c: w > 0.93 && noise(x / 9, y / 5, 6) > 0.52 ? mix(c, fleck[0], 0.55) : c };
      }
      case 'uhr': {
        // Planks with a brass dial let into every storey.
        if (r > 62 && r < 65) return { c: fleck[0] };
        const a = (Math.atan2(dy, dx) / Math.PI) * 6, tick = Math.abs(a - Math.round(a));
        if (r > 52 && r < 60 && tick < (Math.round(a) % 3 ? 0.09 : 0.17)) return { c: fleck[Math.round(a) % 3 ? 3 : 2] };
        const p = Math.floor((x + 300) / 13), e = (x + 300) % 13, off = Math.floor(hash2(p, 1, 4) * 60), q = Math.floor((y + off) / 58), end = (y + off + 580) % 58;
        if (e < 1 || end < 1) return { c: hex('#533840') };
        const c = step(floor, 0.25 + hash2(p, q, 5) * 0.42 + (noise(x / 2.5, y / 26, 7) - 0.5) * 0.5, x, y);
        return { c: r < 62 ? mix(c, fleck[2], 0.08) : c };
      }
      case 'spuk': {
        const s = 18, u = Math.floor((x + y) / s), w = Math.floor((x - y + 2000) / s), fu = (x + y) - u * s, fw = (x - y + 2000) - w * s, hall = Math.abs(x - 104 + 8 * clampDepth((y - 560) / 90));
        if (hall < 31 && y < H) { if (hall > 27) return { c: hex('#d8a45c') }; const c = hex('#7d3660'), o = Math.abs(((y + 900) % 40) - 20) + hall; return { c: o > 15 && o < 18 ? hex('#a84d78') : o < 5 ? hex('#d8a45c') : mix(c, [60, 28, 72], v * 0.5) }; }
        if (fu < 1 || fw < 1) return { c: floor[0] };
        return { c: mix((u + w) % 2 ? floor[1] : floor[3], floor[2], v * 0.8) };
      }
      case 'drache': {
        // Slabs of basalt; between some of them the mountain still glows.
        let d1 = 99, d2 = 99, idn = 0; const g = 25, xi = Math.floor(x / g), yi = Math.floor(y / g);
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const qx = (xi + i + 0.15 + hash2(xi + i, yi + j, 1) * 0.7) * g, qy = (yi + j + 0.15 + hash2(xi + i, yi + j, 2) * 0.7) * g, d = Math.hypot(x - qx, y - qy); if (d < d1) { d2 = d1; d1 = d; idn = hash2(xi + i, yi + j, 3); } else if (d < d2) d2 = d; }
        const gap = d2 - d1, hot = cloud(x + 90, y, 46, 11);
        if (gap < 1.9 && hot > 0.57) return { c: gap < 0.8 ? hex('#f7a850') : hex('#d8603a'), glow: 0.7 };
        if (gap < 1.9) return { c: hex('#36263c') };
        if (gap < 3.6 && hot > 0.57) return { c: mix(floor[1], hex('#c0503c'), 0.5), glow: 0.25 };
        return { c: step(floor, 0.18 + idn * 0.5 + (v - 0.5) * 0.7 + (gap < 3.4 ? 0.22 : 0), x, y) };
      }
      case 'himmel': {
        // Dawn below, night above; a golden compass star and thin clouds on every storey.
        const high = clampDepth(y / H), a = Math.atan2(dy, dx), ray = Math.abs(((a / Math.PI) * 4 + 8.5) % 1 - 0.5) * 2, big = 50 * (0.42 + 0.58 * ray ** 3);
        if (Math.abs(r - 58) < 0.7 || (Math.abs(r - 63) < 0.6 && Math.floor((a / Math.PI) * 24 + 48) % 2 === 0)) return { c: mix(floor[3], fleck[0], 0.6) };
        const wisp = noise(x / 26, y / 7, 14) * 0.7 + noise(x / 9, y / 4, 15) * 0.3, base = mix(mix(floor[0], floor[2], Math.min(1, high * 1.6)), [226, 140, 184], Math.max(0, high - 0.4) * 1.05);
        let c = mix(base, floor[BAYER[(x & 3) + (y & 3) * 4] > 7 ? 1 : 2], 0.22 + (v - 0.5) * 0.3);
        if (r < big) c = mix(c, fleck[0], r > big - 1.3 ? 0.42 : (((a / Math.PI) * 4 + 8) % 1 < 0.5 ? 0.2 : 0.1));
        if (wisp > 0.66) c = mix(c, [255, 226, 240], wisp > 0.72 ? 0.34 : 0.18);
        return { c };
      }
    }
  };
  const roof = (x: number, y: number, d: number): C3 => {
    const v = cloud(x, y, 12, 21);
    switch (id) {
      case 'wald': { const b = Math.sin(x * 0.9 + noise(x / 4, y / 4, 4) * 5) * Math.sin(y * 0.9 + noise(y / 4, x / 4, 5) * 5); return step(top, 0.35 + b * 0.32 + (v - 0.5) * 0.7, x, y); }
      case 'teich': { const s = noise(x / 1.6, y / 6, 8); return step(top, 0.4 + (s - 0.5) * 0.6 + (v - 0.5) * 0.8, x, y); }
      case 'uhr': { const r = Math.floor(y / 9), k = (x + (r % 2) * 8 + 400) % 16, e = ((y % 9) + 9) % 9; if (e < 1 || k < 1) return top[0]; if ((e === 4 || e === 5) && (k === 8 || k === 9) && d > 5) return rim[0]; return step(top, 0.4 + (v - 0.5) * 0.4 + (e < 3 ? 0.2 : 0), x, y); }
      case 'spuk': { const r = Math.floor(y / 7), k = (x + (r % 2) * 7 + 420) % 14, e = ((y % 7) + 7) % 7; if (e < 1 || k < 1) return mix(top[0], rim[1], 0.4); return step(top, 0.3 + hash2(Math.floor((x + (r % 2) * 7 + 420) / 14), r, 6) * 0.4 + (e < 2 ? 0.2 : 0), x, y); }
      case 'drache': { const s = Math.abs(noise(x / 9, y / 9, 8) - 0.5); return s < 0.035 ? mix(top[0], rim[1], 0.5) : step(top, 0.4 + (v - 0.5) * 1.2, x, y); }
      case 'himmel': { let best = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = Math.floor(x / 13) + i, w = Math.floor(y / 10) + j, qx = (u + 0.2 + hash2(u, w, 41) * 0.6) * 13, qy = (w + 0.2 + hash2(u, w, 42) * 0.6) * 10, k = 1 - Math.hypot(x - qx, (y - qy) * 1.15) / 11; if (k > 0) best = Math.max(best, k * 0.6 + (qy - y) * 0.035 + 0.35); } return step(top, best, x, y); }
    }
  };
  const FACE = 5;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x, tx = x - EDGE, ty = y - TOP;
    if (solid[i]) {
      const d = dist[i], up = gy[i];
      if (d < 1.2) put(i, up > 0.5 ? rim[0] : up < -0.5 ? mix(rim[0], rim[1], 0.35) : mix(rim[0], rim[1], 0.15), -gx[i] * 0.7, up * 0.7 + 0.2);
      else if (d < 2.6) put(i, mix(rim[1], top[0], 0.35), -gx[i] * 0.5, up * 0.5 + 0.3);
      else { const c = roof(tx, ty, d), far = Math.max(0, -tx - 24, tx - W - 24) / 52; put(i, mix(mix(c, top[0], d > 14 ? 0.25 : 0), rim[1], Math.min(1, far)), -gx[i] * 0.25, 0.55); }
      continue;
    }
    let face = 0;
    for (let k = 1; k <= FACE && !face; k++) if (y - k >= 0 && solid[i - k * PW]) face = k;
    if (face) { put(i, face === FACE ? mix(side[1], [20, 14, 34], 0.35) : face === 1 ? mix(side[0], rim[0], 0.3) : (id === 'uhr' || id === 'spuk') && tx % 7 === 0 ? side[1] : mix(side[0], side[1], (face - 1) / FACE), 0, -0.75); continue; }
    const g = ground(tx, ty);
    let c = g.c;
    // The gap between the flippers and the front board is bottomless.
    const deep = clampDepth((ty - H + 16) / 22);
    // The light stands top left, so walls throw their shadow to the lower right.
    let shade = 0;
    for (let k = 1; k <= 6; k++) { const j = i - (k + FACE) * PW - Math.round(k * 0.7), l = i - Math.round(k * 0.8) - k * PW; if ((j >= 0 && solid[j]) || (l >= 0 && solid[l])) { shade = 1; break; } }
    if (shade) c = mix(c, [22, 16, 48], 0.38); else if (dist[i] < 8) c = mix(c, [22, 16, 48], 0.12);
    if (deep && tx < 187) c = mix(c, [16, 10, 34], Math.min(0.94, Math.floor(deep * 5 + BAYER[(tx & 3) + (ty & 3) * 4] / 16) / 5));
    put(i, c, (hash2(tx, ty, 3) - 0.5) * 0.12, 0.62, deep ? 0 : (g.glow ?? 0));
  }
  /* flecks: flowers, bubbles, dust */
  for (let k = 0; k < 620; k++) {
    const x = Math.floor(hash2(k, 1, 12) * W), y = Math.floor(hash2(k, 2, 12) * H), i = py(y) * PW + px(x);
    if (solid[i] || dist[i] < 9 || id === 'uhr' || id === 'spuk') continue;
    const c = fleck[hash2(k, 3, 12) < 0.62 ? 0 : hash2(k, 4, 12) < 0.6 ? 1 : 2 + (k % 2)], dot = (dx: number, dy: number) => { if (!solid[i + dx + dy * PW]) put(i + dx + dy * PW, c, 0, 0.6); };
    dot(0, 0); if (id === 'wald') { if (c === fleck[2] || c === fleck[3]) { dot(1, 0); dot(-1, 0); dot(0, 1); dot(0, -1); put(i, [255, 246, 214], 0, 0.6); } else { dot(0, -1); dot(1, -2); dot(-1, -1); } } else if (id === 'himmel') { if (k % 4 === 0) { dot(1, 0); dot(-1, 0); dot(0, 1); dot(0, -1); } } else if (id === 'teich') { dot(1, 0); dot(2, 0); if (k % 3 === 0) dot(3, 1); } else dot(1, 0);
  }
  /* pits of the holes */
  for (const h of t.holes) for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
    const r = Math.hypot(x, y), i = py(Math.round(h.y) + y) * PW + px(Math.round(h.x) + x);
    if (r < 9.5) put(i, r > 7.8 ? (y < -2 ? hex(th.wire[2]) : hex(th.wire[1])) : r > 6.6 ? (y > 2 ? hex(th.wire[2]) : [26, 18, 44]) : mix([14, 9, 28], [48, 32, 70], y > 0 ? y / 14 : 0), 0, y / 12);
  }
  /* wires and rubber posts */
  const wire = th.wire.map(hex), rubber = th.rubber.map(hex);
  for (const g of t.guides) {
    const c = g.rubber ? rubber : wire, near = (x: number, y: number) => { let b = 99; for (let k = 0; k < Math.max(1, g.pts.length - 1); k++) { const [ax, ay] = g.pts[k], [bx, by] = g.pts[k + 1] ?? g.pts[k], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, s = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; b = Math.min(b, Math.hypot(x - ax - dx * s, y - ay - dy * s)); } return b; };
    const xs = g.pts.map((p) => p[0]), ys = g.pts.map((p) => p[1]), m = g.r + 9;
    for (let y = Math.floor(Math.min(...ys) - m); y <= Math.max(...ys) + m; y++) for (let x = Math.floor(Math.min(...xs) - m); x <= Math.max(...xs) + m; x++) {
      const i = py(y) * PW + px(x), d = near(x + 0.5, y + 0.5); if (i < 0 || i >= n || x < -EDGE || x >= W + EDGE) continue;
      const R = g.r + 0.35;
      if (d <= R) { const l = near(x - 0.5, y - 0.8); put(i, l > R ? c[0] : near(x + 1.5, y + 1.8) > R ? c[2] : g.rubber && d < g.r * 0.45 ? c[0] : c[1], 0, 0.5); }
      else if (near(x + 0.5, y - 2.5) <= R) put(i, mix(c[2], [20, 14, 34], 0.35), 0, -0.7);
      else if (near(x - 3, y - 5.5) <= R && !solid[i]) { const o = i * 4; if (cd[o] + cd[o + 1] > 90) for (let k = 0; k < 3; k++) cd[o + k] = cd[o + k] * 0.68 + [22, 16, 48][k] * 0.32; }
    }
  }

  /* tracks above the table, with their shadow on it */
  const rails = new ImageData(PW, PH), rd = rails.data, rc = th.rail.map(hex);
  for (const { rail } of t.rails) {
    const p = rail.path, dot = (x: number, y: number, c: C3, a: number) => { const X = px(Math.round(x)), Y = py(Math.round(y)); if (X < 0 || Y < 0 || X >= PW || Y >= PH) return; const o = (Y * PW + X) * 4; if (rd[o + 3] > a) return; rd[o] = c[0]; rd[o + 1] = c[1]; rd[o + 2] = c[2]; rd[o + 3] = a; };
    for (let s = 0; s < p.length; s += 0.33) { const q = p.point(s), k = Math.min(1, s / 30) * 6; for (let w = -4; w <= 4; w++) { const X = px(Math.round(q.x - q.ty * w + k * 0.5)), Y = py(Math.round(q.y + q.tx * w + k + 2)); if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue; const i = Y * PW + X; solid[i] |= 4; } }
    for (let s = 0; s < p.length; s += 0.33) {
      const q = p.point(s), tie = Math.floor(s) % 9 < 2;
      if (rail.id === 'regenbogen') { for (let w = -4; w <= 4; w += 0.5) dot(q.x - q.ty * w, q.y + q.tx * w, Math.abs(w) >= 3.6 ? [255, 250, 240] : BOW[Math.min(5, Math.floor((w + 3.6) / 1.2))], Math.abs(w) >= 3.6 ? 255 : 205); continue; }
      for (let w = -4; w <= 4; w += 0.5) { const e = Math.abs(w); if (e >= 3.6) dot(q.x - q.ty * w, q.y + q.tx * w, w < 0 === q.ty > 0 ? rc[0] : rc[1], 255); else dot(q.x - q.ty * w, q.y + q.tx * w, tie ? rc[2] : mix(rc[2], rc[1], 0.2), tie ? 235 : 88); }
    }
  }
  for (let i = 0; i < n; i++) if (solid[i] & 4) for (let k = 0; k < 3; k++) cd[i * 4 + k] = cd[i * 4 + k] * 0.66 + [22, 16, 48][k] * 0.34;
  return { color, normal, rails, depth: (x, y) => { const i = py(Math.round(y)) * PW + px(Math.round(x)); return solid[i] & 1 ? dist[i] : 0; } };
}
