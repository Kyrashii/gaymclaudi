import { H, W } from './map';

type P = [number, number];
const DX = [0, 1, 0, -1, 1, 1, -1, -1], DY = [-1, 0, 1, 0, -1, 1, 1, -1];
const from = new Int32Array(W * H), queue = new Int32Array(W * H);

/** Shortest way over free tiles to the first one that `done` accepts. Returns points in tiles, or null. */
export function route(block: Uint8Array, x: number, y: number, done: (tile: number) => boolean): P[] | null {
  const s = Math.floor(y) * W + Math.floor(x);
  from.fill(-1); from[s] = s; queue[0] = s;
  let end = -1;
  for (let h = 0, n = 1; h < n; h++) {
    const c = queue[h], cx = c % W, cy = (c / W) | 0;
    if (done(c)) { end = c; break; }
    for (let k = 0; k < 8; k++) {
      const nx = cx + DX[k], ny = cy + DY[k], t = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || block[t] || from[t] >= 0) continue;
      if (k > 3 && (block[cy * W + nx] || block[ny * W + cx])) continue;
      from[t] = c; queue[n++] = t;
    }
  }
  if (end < 0) return null;
  const way: P[] = [];
  for (let c = end; c !== s; c = from[c]) way.push([(c % W) + 0.5, ((c / W) | 0) + 0.5]);
  way.reverse();
  // Straighten: skip every corner that can be cut without touching anything.
  const out: P[] = [];
  let a: P = [x, y], i = 0;
  while (i < way.length) {
    let j = Math.min(way.length - 1, i + 14);
    while (j > i && !clear(block, a, way[j])) j--;
    out.push((a = way[j])); i = j + 1;
  }
  return out;
}

function clear(block: Uint8Array, [ax, ay]: P, [bx, by]: P) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 5);
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n;
    for (const [ox, oy] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) if (block[Math.floor(y + oy) * W + Math.floor(x + ox)]) return false;
  }
  return true;
}
