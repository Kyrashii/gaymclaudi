import { clamp, damp, ease, rgb, type Renderer, type Rgb, type Touch } from '@kit';
import { ROCK, type Board, type Item, type Merge } from '../sim/board';
import { topOf } from '../sim/data';
import { FIRE, type Fx } from './fx';

/** How a thing looks right now. The rules are already further ahead. */
interface Pose { x: number; y: number; /** Seconds since it popped, for the squash. */ pop: number; /** Seconds until it can be seen. */ wait: number; /** Level on screen while a glow is still running. */ l: number; arc: number }
interface Ghost { item: Item; x: number; y: number; to: Item; wait: number; t: number; time: number }
export interface FieldHooks {
  fx: Fx;
  look(sheet: string): number;
  /** Lays one cell on another. False sends the thing back. */
  act(from: number, to: number): boolean;
  /** Let go outside the board. True when somebody took it. */
  give?(from: number, x: number, y: number): boolean;
  tap(i: number): void;
  /** A second tap on the same thing fetches its nearest twin. */
  quick?: boolean;
  sound(name: 'nehmen' | 'legen' | 'nein' | 'legte' | 'glut' | 'geroell' | 'bruch', pitch?: number): void;
  haptic(kind: 'tick' | 'bump' | 'thud'): void;
}
const GOLD = rgb('#ffd66a'), WHITE = rgb('#fff6e0'), GREEN = rgb('#a8f08a'), SHADE = rgb('#1c1230'), DUST = ['#8f86a0', '#6f6684', '#b0a8bc'].map(rgb), WEB = ['#ffffff', '#d8d8ec'].map(rgb);
export const TONE: Partial<Record<Item['k'], Rgb[]>> = Object.fromEntries(Object.entries({
  wolle: ['#ff8fa8', '#fff0e0', '#e8687a'], tee: ['#7fd0d8', '#fff6e0', '#d89a5a'], gruen: ['#8fe07a', '#ff9ac0', '#c8f0a0'], spiel: ['#ffcf5a', '#ff8a5a', '#8fc8ff'], licht: ['#fff0a0', '#ffc04a', '#ffe8c0'],
  buch: ['#e8a878', '#fff0d8', '#c86a6a'], meer: ['#7fc8f0', '#ffe0c0', '#ffa8a0'], uhr: ['#e8c070', '#b0c0d0', '#fff0c0'], zauber: ['#d0a0ff', '#8fe8ff', '#ffb0f0'], musik: ['#ffc070', '#ff90b0', '#a0b0ff'],
}).map(([k, c]) => [k, c.map(rgb)]));

/** A board on screen: things, rubble, dragging and the glow that runs from cell to cell. */
export class Field {
  x = 0; y = 0; c = 30;
  /** Cell that was tapped and waits for a second tap. */
  sel = -1;
  hint: [number, number] | null = null;
  /** Cells that visitors are waiting for. */
  wanted = new Set<number>();
  drag: { touch: Touch; from: number; x: number; y: number; far: boolean } | null = null;
  /** Something in the hand that is not on the board yet. */
  cargo: { item: Item; x: number; y: number } | null = null;
  private poses = new WeakMap<Item, Pose>(); private ghosts: Ghost[] = []; private plan: { t: number; run(): void }[] = [];
  private rubble: number[]; private shake: number[];
  private preview: { key: string; steps: number[] } = { key: '', steps: [] };
  time = 0;
  /** Colour of the rubble. */
  tint: Rgb | undefined;

  constructor(public board: Board, private on: FieldHooks) { this.rubble = [...board.rubble]; this.shake = board.rubble.map(() => 0); }
  /** Another board, or the same one after an undo. */
  reset(board: Board) { this.board = board; this.rubble = [...board.rubble]; this.shake = board.rubble.map(() => 0); this.ghosts = []; this.plan = []; this.sel = -1; this.drag = null; this.cargo = null; this.hint = null; this.poses = new WeakMap(); }
  layout(x: number, y: number, c: number) { const moved = this.x !== x || this.y !== y || this.c !== c; this.x = x; this.y = y; this.c = c; if (moved) this.poses = new WeakMap(); }
  get w() { return this.board.w * this.c; }
  get h() { return this.board.h * this.c; }
  get busy() { return this.plan.length > 0 || this.ghosts.length > 0; }

  /** What is left of the rubble as far as the screen has got. */
  cover(i: number) { return this.rubble[i]; }
  mid(i: number): [number, number] { return [this.x + ((i % this.board.w) + 0.5) * this.c, this.y + (Math.floor(i / this.board.w) + 0.5) * this.c]; }
  at(x: number, y: number) { const cx = Math.floor((x - this.x) / this.c), cy = Math.floor((y - this.y) / this.c); return cx < 0 || cy < 0 || cx >= this.board.w || cy >= this.board.h ? -1 : cy * this.board.w + cx; }
  private pose(item: Item, i: number) {
    let p = this.poses.get(item);
    if (!p) { const [x, y] = this.mid(i); this.poses.set(item, (p = { x, y, pop: 9, wait: 0, l: item.l, arc: 0 })); }
    return p;
  }

  /* what the rules did */
  /** A new thing flies in from somewhere. */
  appear(i: number, from: [number, number] | null, wait = 0) {
    const it = this.board.cells[i];
    if (!it) return;
    const [x, y] = from ?? this.mid(i);
    this.poses.set(it, { x, y, pop: from ? 9 : 0, wait, l: it.l, arc: from ? 1 : 0 });
  }
  /** Plays a merge that has already happened. `was` are the things that were pulled in. Returns the seconds it takes. */
  play(m: Merge, k: Item['k'], from: [number, number]) {
    const item = this.board.cells[m.at]!, [x, y] = this.mid(m.at), first = item.l - m.steps.length, tones = TONE[k] ?? FIRE;
    const pose: Pose = { x, y, pop: 0, wait: 0, l: first, arc: 0 };
    this.poses.set(item, pose);
    this.on.fx.burst(from[0], from[1], 4, tones, 30);
    this.on.fx.burst(x, y, 9 + first * 2, tones, 58 + first * 5); this.on.fx.wave(x, y, this.c * 0.8, WHITE, 0.3);
    this.on.sound('legte', first); this.on.haptic('tick');
    const step = 0.26, group = (n: number) => m.hits.filter((h) => h.n === n);
    this.crack(group(0));
    m.steps.forEach((s, n) => {
      const g: Item = { k, l: s.l - 1 }, [gx, gy] = this.mid(s.from);
      this.ghosts.push({ item: g, x: gx, y: gy, to: item, wait: step * n + 0.12, t: 0, time: step - 0.12 });
      this.plan.push({ t: step * (n + 1), run: () => {
        pose.l = s.l; pose.pop = 0;
        const [px, py] = [pose.x, pose.y];
        this.on.fx.burst(px, py, 14 + n * 6, [...FIRE, ...tones], 80 + n * 18, { life: 0.7 }); this.on.fx.wave(px, py, this.c * (1 + n * 0.25), GOLD, 0.35);
        this.on.fx.say(`${n + 2}×`, px, py - this.c * 0.5, FIRE[Math.min(3, n)], { scale: n > 1 ? 2 : 1, time: 0.6 });
        this.on.sound('glut', n); this.on.haptic(n > 1 ? 'thud' : 'bump');
        this.crack(group(n + 1));
      } });
    });
    return step * m.steps.length;
  }
  private crack(hits: Merge['hits']) {
    for (const h of hits) { const [x, y] = this.mid(h.i); this.rubble[h.i] = h.left; this.shake[h.i] = 0.3; this.on.fx.burst(x, y, h.left ? 6 : 16, DUST, h.left ? 34 : 62, { size: 2 }); this.on.sound(h.left ? 'geroell' : 'bruch'); }
  }
  freed(i: number) { const [x, y] = this.mid(i); this.on.fx.burst(x, y, 10, WEB, 44, { g: 40 }); }
  later(t: number, run: () => void) { this.plan.push({ t, run }); }

  /* fingers */
  down(t: Touch) {
    const i = this.at(t.x, t.y);
    if (i < 0 || this.drag) return false;
    t.owner = this;
    const can = this.board.movable(i);
    this.drag = { touch: t, from: can ? i : -1 - i, x: t.x, y: t.y, far: false };
    if (can) this.on.haptic('tick');
    return true;
  }
  private target(a: number, b: number) { const g = this.board; return a !== b && g.movable(a) && !g.rubble[b]; }
  move(t: Touch) {
    const d = this.drag;
    if (d?.touch !== t) return;
    d.x = t.x; d.y = t.y;
    if (!d.far && d.from >= 0 && Math.hypot(t.x - t.startX, t.y - t.startY) > 5) { d.far = true; this.sel = -1; this.on.sound('nehmen'); }
  }
  up(t: Touch) {
    const d = this.drag;
    if (d?.touch !== t) return;
    this.drag = null;
    if (d.from < 0) { this.poke(-1 - d.from); return; }
    if (!d.far) { this.poke(d.from); return; }
    const to = this.at(d.x, d.y), it = this.board.cells[d.from];
    if (!it) return;
    const p = this.pose(it, d.from); p.x = d.x; p.y = d.y - this.lift;
    if (to === d.from) return;
    if (to >= 0 ? this.on.act(d.from, to) : this.on.give?.(d.from, d.x, d.y)) return;
    this.on.sound('nein');
  }
  /** Lets go without doing anything. */
  cancel() { this.drag = null; this.cargo = null; }
  private get lift() { return 9; }
  /** Two taps do the same as one drag. */
  private poke(i: number) {
    const s = this.sel;
    if (s >= 0 && s !== i && this.target(s, i)) { this.sel = -1; if (!this.board.cells[i]) { this.on.act(s, i); return; } if (this.board.canMerge(s, i) || this.special(s)) { this.on.act(s, i); return; } }
    const twin = s === i && this.on.quick ? this.twin(i) : null;
    if (twin) { this.sel = -1; this.on.act(...twin); return; }
    this.sel = s === i || !this.board.cells[i] ? -1 : i;
    this.on.tap(i);
  }
  /** The nearest thing that goes with this one, brought here; if it hangs in a web, this one goes there. */
  private twin(i: number): [number, number] | null {
    const b = this.board, w = b.w, d = (j: number) => Math.hypot((j % w) - (i % w), Math.floor(j / w) - Math.floor(i / w)), best = (list: number[]) => list.sort((p, q) => d(p) - d(q))[0], all = b.cells.map((_, j) => j), here = best(all.filter((j) => b.canMerge(j, i))), there = best(all.filter((j) => b.canMerge(i, j)));
    return here !== undefined ? [here, i] : there !== undefined ? [i, there] : null;
  }
  private special(i: number) { const k = this.board.cells[i]?.k; return k === 'funke' || k === 'schere'; }

  update(dt: number) {
    this.time += dt;
    for (const p of [...this.plan]) if ((p.t -= dt) <= 0) { this.plan.splice(this.plan.indexOf(p), 1); p.run(); }
    for (const g of this.ghosts) if ((g.wait -= dt) <= 0) g.t += dt;
    this.ghosts = this.ghosts.filter((g) => g.t < g.time);
    this.shake = this.shake.map((s) => Math.max(0, s - dt));
    this.board.cells.forEach((it, i) => {
      if (!it) return;
      const p = this.pose(it, i), [x, y] = this.mid(i);
      if (p.wait > 0) { if ((p.wait -= dt) <= 0) p.pop = p.arc ? 9 : 0; return; }
      p.pop += dt;
      const far = Math.hypot(p.x - x, p.y - y);
      p.x = damp(p.x, x, 16, dt); p.y = damp(p.y, y, 16, dt);
      if (p.arc && far < 5) { p.arc = 0; p.pop = 0; }
      if (!this.busy) p.l = it.l;
    });
    if (this.sel >= 0 && !this.board.cells[this.sel]) this.sel = -1;
  }

  /** The glow that would run if the thing were dropped here. */
  private look(from: number, to: number) {
    const key = `${from}>${to}`;
    if (this.preview.key !== key) this.preview = { key, steps: this.board.canMerge(from, to) ? this.board.copy().merge(from, to).steps.map((s) => s.from) : [] };
    return this.preview.steps;
  }
  private lookFor(item: Item, to: number) {
    const key = `${item.k}${item.l}>${to}`, t = this.board.cells[to];
    if (this.preview.key !== key) this.preview = { key, steps: t && this.board.fits(item, t) ? this.board.copy().lay(item, to).steps.map((s) => s.from) : [] };
    return this.preview.steps;
  }

  private thing(r: Renderer, k: Item['k'], l: number, x: number, y: number, s = 1, o: { sy?: number; rot?: number; alpha?: number } = {}) {
    const f = this.on.look(`g-${k}-${l}`), z = r.atlas.size(f);
    // Pivots sit on the ground; the middle of the picture belongs in the middle of the cell.
    r.spriteAt(f, Math.round(x + (z.ox - z.w / 2) * s), Math.round(y + (z.oy - z.h / 2) * s * (o.sy ?? 1)), { sx: s, sy: s * (o.sy ?? 1), rot: o.rot, alpha: o.alpha });
  }
  /** Everything on the board. Draw inside `onTop`. */
  draw(r: Renderer) {
    const { board: b, c, time } = this, d = this.drag, q = this.cargo, over = q ? this.at(q.x, q.y) : d?.far ? this.at(d.x, d.y) : -1, held = q ? q.item : d?.far ? b.cells[d.from] : null, from = q ? -1 : (d?.from ?? -1);
    const blink = 0.5 + 0.5 * Math.sin(time * 5);
    for (const i of this.wanted) if (b.cells[i] && i !== from) { const [x, y] = this.mid(i); r.rectAt(x - c / 2 + 2, y - c / 2 + 2, c - 4, c - 4, GREEN, 0.16 + 0.12 * blink); }
    if (held && over >= 0 && over !== from) {
      const [x, y] = this.mid(over), t = b.cells[over], ok = !!t && (b.fits(held, t) || ((held.k === 'funke' || held.k === 'schere') && t.k !== held.k)), steps = q ? this.lookFor(held, over) : this.look(from, over);
      if (!b.rubble[over]) r.rectAt(x - c / 2 + 1, y - c / 2 + 1, c - 2, c - 2, ok ? GOLD : WHITE, ok ? 0.42 : 0.16);
      steps.forEach((s, n) => { const [sx, sy] = this.mid(s); r.rectAt(sx - c / 2 + 1, sy - c / 2 + 1, c - 2, c - 2, FIRE[Math.min(3, n + 1)], 0.3 + 0.14 * blink); });
    }
    if (this.sel >= 0) { const [x, y] = this.mid(this.sel), q = c / 2 - 1; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { r.rectAt(x + dx * q - (dx > 0 ? 6 : 0), y + dy * q - (dy > 0 ? 2 : 0), 6, 2, GOLD); r.rectAt(x + dx * q - (dx > 0 ? 2 : 0), y + dy * q - (dy > 0 ? 6 : 0), 2, 6, GOLD); } }
    for (let i = 0; i < b.cells.length; i++) {
      const [x, y] = this.mid(i), it = b.cells[i], rub = this.rubble[i];
      if (rub) {
        const f = this.on.look(rub === ROCK ? 'fels' : `schutt-${Math.min(3, rub)}`), z = r.atlas.size(f), q = this.shake[i] > 0 ? Math.round(Math.sin(this.shake[i] * 60) * 1.6) : 0;
        r.spriteAt(f, Math.round(x + z.ox - z.w / 2) + q, Math.round(y + z.oy - z.h / 2 + (rub === ROCK ? 0 : 2)), { flip: rub !== ROCK && (i * 7 + (i >> 2)) % 2 > 0, tint: this.tint });
      }
      if (!it || (held && i === from)) continue;
      const p = this.pose(it, i);
      if (p.wait > 0) continue;
      const pop = p.pop < 0.4 ? ease.back(clamp(p.pop / 0.28)) : 1, squash = p.pop < 0.5 ? 1 + Math.sin(p.pop * 26) * 0.16 * (1 - p.pop / 0.5) : 1;
      const wiggle = this.hint && (this.hint[0] === i || this.hint[1] === i) && time % 1.8 < 0.5 ? Math.sin((time % 1.8) * 38) * 0.14 : 0;
      const hop = it.k === 'ei' && it.l === topOf('ei') ? Math.abs(Math.sin(time * 6)) * (time % 2 < 1 ? 2.5 : 0) : 0, up = p.arc ? Math.min(14, Math.hypot(p.x - x, p.y - y) * 0.2) : 0;
      if (p.arc === 0 && !it.web) r.disc(p.x, p.y + c * 0.36, c * 0.32, c * 0.1, SHADE, 0.28);
      this.thing(r, it.k, p.l, p.x, p.y - hop - up, p.pop < 0.28 ? 0.55 + 0.45 * pop : 1, { sy: squash, rot: wiggle || undefined });
      if (it.web) { const f = this.on.look('netz'), z = r.atlas.size(f); r.spriteAt(f, Math.round(x + z.ox - z.w / 2), Math.round(y + z.oy - z.h / 2), { alpha: 0.9 }); }
      if (it.l === topOf(it.k) && it.k !== 'ei' && it.k !== 'funke' && it.k !== 'schere' && it.k !== 'kissen' && Math.random() < 0.02) this.on.fx.ember(x + (Math.random() - 0.5) * c * 0.7, y, GOLD);
      if (it.k === 'funke' && Math.random() < 0.05) this.on.fx.ember(x + (Math.random() - 0.5) * 8, y - 4, FIRE[1]);
    }
    for (const g of this.ghosts) {
      const p = this.poses.get(g.to), k = g.wait > 0 ? 0 : (g.t / g.time) ** 2, tx = p?.x ?? g.x, ty = p?.y ?? g.y, heat = g.wait > 0 && g.wait < 0.16 ? 1.12 : 1;
      this.thing(r, g.item.k, g.item.l, g.x + (tx - g.x) * k, g.y + (ty - g.y) * k, heat);
    }
    if (held) this.thing(r, held.k, held.l, (q ?? d)!.x, (q ?? d)!.y - this.lift, 1.2);
  }
  /** Warm light where the glow runs, for the lit layer. */
  lights(r: Renderer) {
    for (const g of this.ghosts) { const p = this.poses.get(g.to); if (p) r.light(p.x, p.y, 62, [1, 0.62, 0.25], 1.1, 0.7); }
  }
}
