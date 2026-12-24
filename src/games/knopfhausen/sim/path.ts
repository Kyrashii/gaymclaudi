/** Shortest way over a square grid, eight directions. `cost` 0 means closed. */
export class Paths {
  private g: Float32Array; private from: Int32Array; private mark: Int32Array; private run = 0;
  private heap: number[] = []; private keys: number[] = [];
  constructor(readonly size: number) { const n = size * size; this.g = new Float32Array(n); this.from = new Int32Array(n); this.mark = new Int32Array(n); }

  private push(node: number, key: number) {
    const { heap, keys } = this; let i = heap.length; heap.push(node); keys.push(key);
    while (i) { const p = (i - 1) >> 1; if (keys[p] <= key) break; heap[i] = heap[p]; keys[i] = keys[p]; i = p; }
    heap[i] = node; keys[i] = key;
  }
  private pop() {
    const { heap, keys } = this, top = heap[0], node = heap.pop()!, key = keys.pop()!, n = heap.length;
    if (n) {
      let i = 0;
      for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && keys[c + 1] < keys[c]) c++; if (keys[c] >= key) break; heap[i] = heap[c]; keys[i] = keys[c]; i = c; }
      heap[i] = node; keys[i] = key;
    }
    return top;
  }

  /** Tiles from the one after `a` to `b`, or null. */
  find(a: number, b: number, cost: Float32Array, least = 0.55): number[] | null {
    if (a === b) return [];
    if (!cost[b]) return null;
    const { size, g, from, mark } = this, run = ++this.run, bx = b % size, by = Math.floor(b / size);
    const guess = (t: number) => { const dx = Math.abs((t % size) - bx), dy = Math.abs(Math.floor(t / size) - by); return (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)) * least; };
    this.heap.length = this.keys.length = 0;
    g[a] = 0; mark[a] = run; from[a] = -1; this.push(a, guess(a));
    while (this.heap.length) {
      const key = this.keys[0], t = this.pop();
      if (t === b) { const out: number[] = []; for (let i = b; i !== a; i = from[i]) out.push(i); return out.reverse(); }
      if (key > g[t] + guess(t) + 1e-3) continue;
      const x = t % size, y = Math.floor(t / size);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || y + dy < 0 || x + dx >= size || y + dy >= size) continue;
        const n = t + dy * size + dx, c = cost[n];
        if (!c || (dx && dy && (!cost[t + dx] || !cost[t + dy * size]))) continue;
        const q = g[t] + c * (dx && dy ? 1.414 : 1);
        if (mark[n] === run && g[n] <= q) continue;
        mark[n] = run; g[n] = q; from[n] = t; this.push(n, q + guess(n));
      }
    }
    return null;
  }
}
