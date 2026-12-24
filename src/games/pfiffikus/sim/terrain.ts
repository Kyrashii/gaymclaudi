import { Cell, T, type Level } from './level';

export const BEAT = 1.5, CRUMBLE = 0.5, REGROW = 2.6, JET = 3, JET_ON = 1.1, JET_WARN = 0.6, SWING = 2.6;
export interface Mover { x: number; y: number; dx: number; dy: number; w: number }

/** The parts of a level that change: broken biscuits, crumbling wafers, platforms, bubbles, locks. */
export class Terrain {
  time = 0;
  gone = new Set<number>();
  /** Seconds since a wafer was stepped on. */
  crumbles = new Map<number, number>();
  /** Seconds until a bubble is back. */
  bubbles: number[];
  keys: boolean[];
  /** Keys carried and not used yet. */
  held = 0;
  movers: Mover[];
  /** Height of a rising flood, for the last boss. */
  flood = Infinity;

  constructor(readonly level: Level, from?: Terrain) {
    this.bubbles = from ? [...from.bubbles] : level.bubbles.map(() => 0);
    this.keys = from ? [...from.keys] : level.keys.map(() => false);
    this.movers = level.movers.map((m) => ({ x: m.ax, y: m.ay, dx: 0, dy: 0, w: m.w }));
    if (from) { this.time = from.time; this.gone = new Set(from.gone); this.crumbles = new Map(from.crumbles); this.held = from.held; this.flood = from.flood; }
    this.place();
  }
  clone() { return new Terrain(this.level, this); }

  private place() {
    this.level.movers.forEach((m, i) => {
      const o = this.movers[i], half = m.period / 2, u = (this.time % m.period) / half, k = u < 1 ? u : 2 - u;
      // Rests 0.4 s at both ends, then glides.
      const rest = 0.4 / half, q = Math.min(1, Math.max(0, (k - rest) / (1 - 2 * rest))), s = q * q * (3 - 2 * q) * 0.5 + q * 0.5;
      const x = m.ax + (m.bx - m.ax) * s, y = m.ay + (m.by - m.ay) * s;
      o.dx = x - o.x; o.dy = y - o.y; o.x = x; o.y = y;
    });
  }

  step(dt: number) {
    this.time += dt;
    this.place();
    for (const [i, t] of this.crumbles) if (t + dt > CRUMBLE + REGROW) this.crumbles.delete(i); else this.crumbles.set(i, t + dt);
    for (let i = 0; i < this.bubbles.length; i++) if (this.bubbles[i] > 0) this.bubbles[i] -= dt;
  }

  /** What a tile is right now. */
  at(tx: number, ty: number): Cell {
    const c = this.level.at(tx, ty);
    if (c < Cell.Biscuit) return c;
    if (c === Cell.Beat1 || c === Cell.Beat2) return this.beat(c) ? c : Cell.Air;
    const i = ty * this.level.w + tx;
    if (c === Cell.Biscuit || c === Cell.Lock) return this.gone.has(i) ? Cell.Air : c;
    if (c === Cell.Crumble) return (this.crumbles.get(i) ?? 0) > CRUMBLE ? Cell.Air : c;
    return c;
  }
  beat(c: Cell) { return (Math.floor(this.time / BEAT) % 2 === 0) === (c === Cell.Beat1); }

  solid(tx: number, ty: number) {
    const c = this.at(tx, ty);
    return c !== Cell.Air && c !== Cell.Plank && c !== Cell.Spike && c !== Cell.Liquid && c !== Cell.Fake && c !== Cell.Crumble && c !== Cell.WindRight && c !== Cell.WindLeft;
  }
  hits(x0: number, y0: number, x1: number, y1: number) {
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y1 - 0.001) / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.001) / T); tx++) if (this.solid(tx, ty)) return true;
    return false;
  }

  /** Clears a whole block of the same kind that hangs together. Returns the tiles. */
  clear(tx: number, ty: number, most = 99): number[] {
    const kind = this.at(tx, ty), out: number[] = [], todo: [number, number][] = [[tx, ty]];
    if (kind !== Cell.Biscuit && kind !== Cell.Lock) return out;
    while (todo.length && out.length < most) {
      const [x, y] = todo.pop()!;
      if (this.at(x, y) !== kind) continue;
      const i = y * this.level.w + x;
      this.gone.add(i); out.push(i);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return out;
  }

  /** Where a piping bag points right now, in radians, up is negative. */
  aim(g: { angle: number | null }) { return g.angle === null ? -Math.PI / 2 + Math.sin((this.time * Math.PI * 2) / SWING) * 1.2 : (-g.angle * Math.PI) / 180; }
  /** 0 = off, 0..1 = about to blow, 1 = blowing. */
  jet(f: { hot: boolean; phase: number }) {
    if (!f.hot) return 1;
    const t = (this.time + f.phase * JET) % JET;
    return t < JET_ON ? 1 : t > JET - JET_WARN ? (t - JET + JET_WARN) / JET_WARN * 0.99 : 0;
  }
}
