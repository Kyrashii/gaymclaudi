/** The signal box: trains roll in, a tap turns a switch, everyone wants to go to the right door. */
export interface Weiche { cell: number; ways: number[]; on: number }
export interface Plan { w: number; h: number; start: number; dir: number; /** For every track cell: where a train goes on, or a switch. */ next: Map<number, number>; weichen: Map<number, Weiche>; homes: Map<number, number>; cells: number[]; entry: Map<number, number> }
export interface Schicht { name: string; plan: string; goal: number; speed: number; gap: number; express?: number }

/** `x,y d` then a track: `d2` two cells down, `[a|b]` a switch with its branches, a letter is the home at the end. */
export const SCHICHTEN: Schicht[] = [
  { name: 'Erste Weiche', plan: '3,0 d3 [l2 d3 A|r2 d3 B]', goal: 10, speed: 1.7, gap: 3.4 },
  { name: 'Drei Türen', plan: '3,0 d2 [l2 d4 A|d3 [d2 C|r2 d2 B]]', goal: 14, speed: 1.8, gap: 3.1 },
  { name: 'Links, rechts, links', plan: '0,1 r3 [d3 [l2 d2 B|d3 D]|r2 d2 [d3 E]]', goal: 16, speed: 1.9, gap: 2.9 },
  { name: 'Der Kamm', plan: '6,0 d1 l1 [d5 A|l2 [d5 C|l2 [d5 D|l1 d3 F]]]', goal: 18, speed: 2.0, gap: 2.8 },
  { name: 'Vier Ecken', plan: '3,0 d3 [l2 [u2 B|d3 E]|r2 [u2 A|d3 D]]', goal: 20, speed: 2.05, gap: 2.55 },
  { name: 'Eilzug', plan: '0,0 d2 r2 [d2 [l2 d3 C|d4 A]|r2 [d5 F|r1 u1 E]]', goal: 22, speed: 2.1, gap: 2.5, express: 0.2 },
  { name: 'Fünf Freunde', plan: '3,0 d2 [l2 d2 [l1 d2 A|d4 B]|d5 C|r2 d2 [d4 D|r1 d2 E]]', goal: 24, speed: 2.1, gap: 2.45, express: 0.15 },
  { name: 'Schneckenhaus', plan: '6,2 l5 [u1 B|d5 [d1 F|r4 [d1 C|u3 [r1 d1 E|l2 d1 A]]]]', goal: 24, speed: 2.6, gap: 2.5, express: 0.15 },
  { name: 'Feierabendverkehr', plan: '3,0 d2 [l2 [l1 u1 A|d2 [l1 d3 B|d4 C]]|r2 [r1 u1 D|d2 [r1 d3 E|d4 F]]]', goal: 28, speed: 2.25, gap: 2.1, express: 0.2 },
  { name: 'Großer Bahnhof', plan: '3,0 d2 [l2 [l1 d1 A|d3 [l1 d2 B|d3 C]]|d6 G|r2 [r1 d1 D|d3 [r1 d2 E|d3 F]]]', goal: 32, speed: 2.3, gap: 2.2, express: 0.25 },
];
export const W = 7, H = 10, HERZEN = 3;
const D = 'rdlu', X = [1, 0, -1, 0], Y = [0, 1, 0, -1];
export function plan(text: string): Plan {
  const [pos, ...rest] = text.split(' '), [x0, y0] = pos.split(',').map(Number), src = rest.join(' ').match(/[rdlu]\d+|[A-G]|\[|\]|\|/g)!, p: Plan = { w: W, h: H, start: y0 * W + x0, dir: D.indexOf(src[0][0]), next: new Map(), weichen: new Map(), homes: new Map(), cells: [y0 * W + x0], entry: new Map() };
  let i = 0;
  const walk = (x: number, y: number, d: number, sw: Weiche | null) => {
    for (; i < src.length; i++) {
      const t = src[i];
      if (/^[rdlu]\d/.test(t)) { const e = D.indexOf(t[0]); for (let n = Number(t.slice(1)); n; n--) { const c = y * W + x; if (sw) { sw.ways.push(e); sw = null; } else p.next.set(c, e); x += X[e]; y += Y[e]; const q = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || p.cells.includes(q)) throw new Error(`Track runs over itself at ${x},${y}: ${text}`); p.cells.push(q); p.entry.set(q, e); d = e; } }
      else if (t === '[') { const s: Weiche = { cell: y * W + x, ways: [], on: 0 }; p.weichen.set(s.cell, s); i++; for (;;) { walk(x, y, d, s); if (src[i] === '|') { i++; continue; } i++; break; } i--; if (s.ways.length === 1) { p.weichen.delete(s.cell); p.next.set(s.cell, s.ways[0]); } }
      else if (t === '|' || t === ']') return;
      else { const e = d, c = y * W + x; p.next.set(c, e); const hx = x + X[e], hy = y + Y[e], q = hy * W + hx; if (hx < 0 || hy < 0 || hx >= W || hy >= H || p.cells.includes(q) || p.homes.has(q)) throw new Error(`No room for a home at ${hx},${hy}: ${text}`); p.homes.set(q, t.charCodeAt(0) - 65); }
    }
  };
  walk(x0, y0, p.dir, null);
  return p;
}

export interface Zug { id: number; kind: number; express: boolean; s: number; steps: { cell: number; dir: number }[]; end: number; done: 0 | 1 | -1; age: number }
export type Meldung = { t: 'da' | 'falsch' | 'neu'; zug: Zug; home?: number } | { t: 'ende'; won: boolean };
/** Runs without drawing, so a test can work a whole shift. */
export class Stellwerk {
  readonly plan: Plan; zuege: Zug[] = []; score = 0; hearts = HERZEN; combo = 0; points = 0; time = 0; over = false; news: Meldung[] = [];
  private wait = 0.6; private id = 0; private last = -1;
  constructor(readonly def: Schicht, private rnd: () => number, readonly endless = false) { this.plan = plan(def.plan); }
  get kinds() { return [...this.plan.homes.values()]; }
  get pace() { return this.def.speed * (this.endless ? 1 + Math.min(0.9, this.score * 0.011) : 1 + Math.min(0.12, (this.score / this.def.goal) * 0.12)); }
  /** A train on the switch holds it. */
  busy(cell: number) { return this.zuege.some((z) => !z.done && z.steps.some((q, i) => q.cell === cell && z.s > i - 0.75 && z.s < i + 1.2)); }
  tap(cell: number) { const w = this.plan.weichen.get(cell); if (!w || this.over || this.busy(cell)) return false; w.on = (w.on + 1) % w.ways.length; return true; }
  update(dt: number) {
    if (this.over) return;
    this.time += dt; this.wait -= dt;
    const sent = this.score + (HERZEN - this.hearts) + this.zuege.filter((z) => !z.done).length;
    if (this.wait <= 0 && (this.endless || sent < this.def.goal + (HERZEN - this.hearts))) {
      const k = this.kinds; let kind = k[Math.floor(this.rnd() * k.length)]; if (kind === this.last && this.rnd() < 0.6) kind = k[Math.floor(this.rnd() * k.length)]; this.last = kind;
      const z: Zug = { id: this.id++, kind, express: this.rnd() < (this.def.express ?? (this.endless ? 0.12 : 0)), s: -2.6, steps: [{ cell: this.plan.start, dir: this.plan.dir }], end: -1, done: 0, age: 0 };
      this.zuege.push(z); this.news.push({ t: 'neu', zug: z }); this.wait = this.def.gap * (this.def.speed / this.pace) * (0.85 + this.rnd() * 0.3);
    }
    for (const z of this.zuege) {
      z.age += dt;
      if (z.done) continue;
      // Nobody runs into the train ahead: an express slows down behind a slow one.
      let v = this.pace * (z.express ? 1.55 : 1);
      for (const o of this.zuege) if (o !== z && !o.done && o.id < z.id) { const i = o.steps.findIndex((q) => q.cell === z.steps[z.steps.length - 1].cell); if (i >= 0) { const gap = o.s - i - (z.s - (z.steps.length - 1)); if (gap > 0 && gap < 4) v = Math.min(v, this.pace * (o.express ? 1.55 : 1) * Math.min(1, gap / 3.7)); } }
      z.s += v * dt;
      while (z.end < 0 && z.steps.length - 1 < z.s + 0.75) {
        const at = z.steps[z.steps.length - 1].cell, w = this.plan.weichen.get(at), d = w ? w.ways[w.on] : this.plan.next.get(at)!, n = at + X[d] + Y[d] * W;
        if (this.plan.homes.has(n)) { z.end = n; break; }
        z.steps.push({ cell: n, dir: d });
      }
      if (z.end >= 0 && z.s >= z.steps.length - 1) {
        z.s = z.steps.length - 1; const right = this.plan.homes.get(z.end) === z.kind; z.done = right ? 1 : -1; z.age = 0;
        if (right) { this.score++; this.combo++; this.points += (z.express ? 20 : 10) + Math.min(10, this.combo - 1); this.news.push({ t: 'da', zug: z, home: z.end }); } else { this.hearts--; this.combo = 0; this.news.push({ t: 'falsch', zug: z, home: z.end }); }
        if (this.hearts <= 0 || (!this.endless && this.score >= this.def.goal)) { this.over = true; this.news.push({ t: 'ende', won: this.hearts > 0 }); }
      }
    }
    this.zuege = this.zuege.filter((z) => !z.done || z.age < 1.4);
  }
  take() { const n = this.news; this.news = []; return n; }
}
