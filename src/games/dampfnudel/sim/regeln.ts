/** The rules of a line. No drawing in here. A level is a grid of letters:
 *  `.` free  `#` scenery  `S` shed  `Z` station  `a`-`g` waiting  `A`-`G` their homes  `w` wagon on the track
 *  `+` crossing  `1` `2` tunnel mouths  `~` ice  `x` lever  `u` raft, sunk at first  `o` raft, up at first  `T` water tower  `*` stamp
 *  `=` cloud, carries only an empty train  `^` rainbow, carries only a full one */
export interface Level {
  w: number; h: number; map: string;
  /** Wagons at the start, one seat each. */
  seats: number;
  /** Tank size in rails; 0 means steam does not matter. */
  steam?: number;
  /** Sleeping car: only whoever got on last can get off. */
  stack?: boolean;
  /** Shortest possible track. */
  par: number;
  /** A shortest track, and one that brings the stamp along, as moves `rdlu`. */
  sol: string; gold: string;
}
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], DIRS = 'rdlu';
export const SKUNK = 6;
export const at = (l: { map: string }, c: number) => l.map[c];
export const isAnimal = (ch: string) => ch >= 'a' && ch <= 'g';
export const isHome = (ch: string) => ch >= 'A' && ch <= 'G';
export const kindOf = (ch: string) => ch.toLowerCase().charCodeAt(0) - 97;
/** Cells a track may use. */
export const isTrack = (ch: string) => '.SZw+12~xuo*=^'.includes(ch);
export function near(l: { w: number; h: number }, c: number, d: number) {
  const x = (c % l.w) + DX[d], y = Math.floor(c / l.w) + DY[d];
  return x < 0 || y < 0 || x >= l.w || y >= l.h ? -1 : y * l.w + x;
}
/** The other mouth of a tunnel, or -1. */
export function mate(l: { map: string }, c: number) { const ch = l.map[c]; if (ch !== '1' && ch !== '2') return -1; const a = l.map.indexOf(ch); return a === c ? l.map.indexOf(ch, c + 1) : a; }

export interface Step { cell: number; /** Direction of travel into this cell. */ dir: number; /** Came out of a tunnel, so it costs no rail. */ jump?: boolean }
export interface Happening { step: number; t: 'on' | 'off' | 'wagon' | 'lever' | 'steam' | 'stamp'; cell: number; kind?: number; seat?: number }
export type Why = 'rand' | 'voll' | 'belegt' | 'eis' | 'kreuz' | 'dampf' | 'floss' | 'wolke' | 'bogen' | 'warten' | 'fertig' | 'weg';

/** The state after the last rail. Everything follows from the steps, so taking rails back is just a shorter list. */
export class Track {
  steps: Step[] = [];
  seats: number[] = [];
  /** Cell of whoever sits in each seat, -1 for free. */
  riders: number[] = [];
  gone = new Set<number>();
  home: number[] = [];
  steam = 0; flips = 0; stamp = false;
  log: Happening[] = [];
  private used = new Map<number, number>();
  readonly start: number; readonly goal: number; readonly waiting: number[];

  constructor(readonly l: Level) {
    this.start = l.map.indexOf('S'); this.goal = l.map.indexOf('Z');
    this.waiting = [...l.map].flatMap((ch, i) => (isAnimal(ch) ? [i] : []));
    this.reset();
  }
  reset() { this.steps = [{ cell: this.start, dir: -1 }]; this.riders = Array(this.l.seats).fill(-1); this.gone = new Set(); this.home = []; this.steam = this.l.steam ?? 0; this.flips = 0; this.stamp = false; this.log = []; this.used = new Map([[this.start, 1]]); }
  get tip() { return this.steps[this.steps.length - 1]; }
  get rails() { return this.steps.reduce((n, s) => n + (s.jump ? 0 : 1), -1); }
  get done() { return this.tip.cell === this.goal; }
  get moves() { return this.steps.slice(1).filter((s) => !s.jump).map((s) => DIRS[s.dir]).join(''); }
  /** Whether the raft on this cell carries a train right now. */
  up(cell: number, flips = this.flips) { const ch = this.l.map[cell]; return ch === 'o' ? flips % 2 === 0 : ch === 'u' ? flips % 2 === 1 : true; }

  /** Whether a cloud or a rainbow carries the train as it is loaded now. Everything else always does. */
  bears(ch: string) { return ch === '=' ? this.riders.every((r) => r < 0) : ch === '^' ? this.riders.length > 0 && this.riders.every((r) => r >= 0) : true; }
  /** Why the next rail cannot go this way, or null. */
  why(dir: number): Why | null {
    const { l, tip } = this, here = l.map[tip.cell], c = near(l, tip.cell, dir);
    if (this.done) return 'fertig';
    if (c < 0) return 'rand';
    if (tip.dir >= 0 && (dir + 2) % 4 === tip.dir) return 'weg';
    if (dir !== tip.dir && here === '~') return 'eis';
    if (dir !== tip.dir && here === '+') return 'kreuz';
    if (dir !== tip.dir && (here === '1' || here === '2')) return 'eis';
    const ch = l.map[c];
    if (!isTrack(ch) || c === this.start) return 'voll';
    const u = this.used.get(c) ?? 0;
    if (u && !(ch === '+' && u < 2 && this.crossable(c, dir))) return 'belegt';
    if (l.steam && this.steam < 1) return 'dampf';
    if (!this.up(c)) return 'floss';
    if (!this.bears(ch)) return ch === '=' ? 'wolke' : 'bogen';
    if (ch === 'Z' && this.home.length < this.waiting.length) return 'warten';
    if ((ch === '1' || ch === '2') && this.used.get(mate(l, c))) return 'belegt';
    return null;
  }
  private crossable(c: number, dir: number) { const first = this.steps.find((s) => s.cell === c)!; return first.dir % 2 !== dir % 2; }

  push(dir: number): boolean {
    if (this.why(dir)) return false;
    const { l } = this, c = near(l, this.tip.cell, dir), ch = l.map[c];
    this.steps.push({ cell: c, dir }); this.used.set(c, (this.used.get(c) ?? 0) + 1);
    if (l.steam) this.steam--;
    const m = mate(l, c);
    if (m >= 0) { this.steps.push({ cell: m, dir, jump: true }); this.used.set(m, 1); return true; }
    const step = this.steps.length - 1, say = (t: Happening['t'], cell: number, kind?: number, seat?: number) => this.log.push({ step, t, cell, kind, seat }), first = this.used.get(c) === 1;
    if (ch === 'w' && first) { this.riders.push(-1); say('wagon', c, undefined, this.riders.length - 1); }
    if (ch === 'x') { this.flips++; say('lever', c); }
    if (ch === '*') { this.stamp = true; say('stamp', c); }
    if (ch === 'Z') return true;
    for (let d = 0; d < 4; d++) { const n = near(l, c, d); if (n >= 0 && l.map[n] === 'T' && l.steam && this.steam < l.steam) { this.steam = l.steam; say('steam', n); } }
    for (let again = true; again; ) {
      again = false;
      for (let d = 0; d < 4; d++) {
        const n = near(l, c, d); if (n < 0) continue;
        const q = l.map[n];
        if (isHome(q)) {
          const k = kindOf(q);
          for (let i = this.riders.length - 1; i >= 0; i--) {
            const r = this.riders[i]; if (r < 0) continue;
            if (kindOf(l.map[r]) === k) { this.riders[i] = -1; this.home.push(r); say('off', r, k, i); again = true; }
            else if (l.stack) break;
          }
        }
      }
      for (let d = 0; d < 4; d++) {
        const n = near(l, c, d); if (n < 0 || !isAnimal(l.map[n]) || this.gone.has(n)) continue;
        const k = kindOf(l.map[n]), free = this.riders.indexOf(-1);
        if (free < 0 || (k === SKUNK && this.riders.some((r) => r >= 0)) || this.riders.some((r) => r >= 0 && kindOf(l.map[r]) === SKUNK)) continue;
        this.riders[free] = n; this.gone.add(n); say('on', n, k, free); again = true;
      }
    }
    return true;
  }
  /** Keeps the first `n` steps after the shed. Cannot end inside a tunnel. */
  cut(n: number) {
    if (this.steps[n + 1]?.jump) n--;
    const keep = this.steps.slice(1, n + 1).filter((s) => !s.jump).map((s) => s.dir);
    this.reset(); keep.forEach((d) => this.push(d));
  }
  play(moves: string) { for (const m of moves) if (!this.push(DIRS.indexOf(m))) return false; return true; }
}
