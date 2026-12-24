import { TAU, clamp, damp, ease, hash2, rgb } from '@kit';
import { mid } from '../sim/board';
import { TILE } from '../sim/data';
import { ROWS_PER_LEG, ways, type Run, type Stop } from '../sim/tour';
import type { MapDef } from '../sim/maps';
import { HIGH, WIDE, makeGround } from './ground';
import { C, MOOD, PROPS, TALL, calm, type View } from './view';

type P = readonly [x: number, y: number];
const NIGHT = rgb('#ffcf7a');

/** The travel map: one leg of a tour with its stops, and the van that drives along the roads between them. */
export class TourView {
  private key = ''; private wide = false; private time = 0; private camX = 0; private camY = 0; private snap = true;
  private props: { x: number; y: number; sheet: string; flip: boolean }[] = [];
  private van = { x: 0, y: 0, head: -Math.PI / 2 };
  private trip: { lane: number; path: P[]; t: number; done: () => void } | null = null;
  pan = { x: 0, y: 0 };
  constructor(private view: View) {}
  get moving() { return !!this.trip; }

  /** Where a stop is, in game pixels. Row -1 is the start. */
  private place(r: Run, row: number, lane: number): P {
    const seed = r.seed % 997 + r.leg * 13, far = row < 0 ? 0.2 : row === ROWS_PER_LEG - 1 ? 11.3 : 2.1 + row * 1.74, side = row < 0 || row === ROWS_PER_LEG - 1 ? 4 : 1.25 + lane * 2.75 + (hash2(row, lane, seed) - 0.5) * 0.9, up = far + (row >= 0 && row < ROWS_PER_LEG - 1 ? (hash2(row, lane, seed + 5) - 0.5) * 0.7 : 0);
    // Upwards on a phone, to the right on a wide screen.
    return this.wide ? [mid(up), mid(side)] : [mid(side), mid(12 - up)];
  }
  private road([ax, ay]: P, [bx, by]: P): P[] {
    const w = this.wide, out: P[] = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5, s = t * t * (3 - 2 * t); out.push(w ? [ax + (bx - ax) * t, ay + (by - ay) * s] : [ax + (bx - ax) * s, ay + (by - ay) * t]); }
    return out;
  }
  private roads(r: Run) {
    const list: { from: [number, number]; to: number; path: P[] }[] = [], rows = r.legs[r.leg].rows;
    rows[0].forEach((s, i) => { if (s) list.push({ from: [-1, 1], to: i, path: this.road(this.place(r, -1, 1), this.place(r, 0, i)) }); });
    rows.forEach((row, n) => row.forEach((s, i) => s?.to.forEach((l) => list.push({ from: [n, i], to: l, path: this.road(this.place(r, n, i), this.place(r, n + 1, l)) }))));
    return list;
  }

  /** Paints the leg the van is in. */
  set(r: Run, wide: boolean, force = false) {
    const key = `${r.seed}.${r.leg}.${wide}`; if (key === this.key && !force) return;
    this.key = key; this.wide = wide; this.snap = true; this.pan = { x: 0, y: 0 }; this.view.forget();
    // Turning the phone does not stop the van.
    if (force) this.trip = null; else if (this.trip) this.trip.path = this.way(r, this.trip.lane);
    const leg = r.legs[r.leg], roads = this.roads(r), tile = (v: number) => v / TILE - 0.5, boss = this.place(r, ROWS_PER_LEG - 1, 1), seed = r.seed % 991 + r.leg;
    const [sx, sy] = this.place(r, -1, 1), out: P = wide ? [sx - 200, sy] : [sx, sy + 200];
    // The first corner twice: only then the road does not run on beyond it.
    const routes = [[out, [sx, sy] as P], ...roads.map((q) => q.path)].map((path) => ({ at: [path[0], ...path].map(([x, y]) => (wide ? [tile(y), tile(x)] : [tile(x), tile(y)]) as [number, number]) }));
    this.view.r.setGround(makeGround({ map: { id: `t${leg.world}`, world: leg.world, routes } as unknown as MapDef, cake: { c: 0, r: 0, x: wide ? boss[1] + 2 : boss[0], y: wide ? boss[0] : boss[1] + 2 }, at: () => 'baum' }, wide, 1.7));
    // Woods wherever there is no road and no stop.
    const look = PROPS[leg.world], dots = [...roads.flatMap((q) => q.path), [sx, sy] as P, out, [(sx + out[0]) / 2, (sy + out[1]) / 2] as P, [(sx * 3 + out[0]) / 4, (sy * 3 + out[1]) / 4] as P];
    const W = wide ? HIGH : WIDE, H = wide ? WIDE : HIGH; this.props = [];
    for (let y = -132; y < H + 132; y += 21) for (let x = -132; x < W + 132; x += 21) {
      const px = x + hash2(x, y, seed) * 16, py = y + hash2(y, x, seed) * 16;
      if (hash2(x, y, seed + 3) < 0.3 || dots.some(([a, b]) => Math.hypot(a - px, (b - py + 6) * 0.9) < 27) || Math.hypot(boss[0] - px, boss[1] - py) < 46) continue;
      const list = hash2(x, y, seed + 7) > 0.88 ? look.low : look.edge; this.props.push({ x: px, y: py, sheet: list[Math.floor(hash2(y, x, seed + 1) * list.length)], flip: hash2(x, y, 5) > 0.5 });
    }
    const [vx, vy] = this.place(r, r.row, r.lane); this.van = { x: vx, y: vy, head: wide ? 0 : -Math.PI / 2 };
  }
  /** Sends the van off to a lane of the next row. */
  go(r: Run, lane: number, done: () => void) { this.pan = { x: 0, y: 0 }; this.trip = { lane, path: this.way(r, lane), t: 0, done }; }
  private way(r: Run, lane: number) { return this.road(this.place(r, r.row, r.lane), this.place(r, r.row + 1, lane)); }

  /** Stop of the next row under a finger. */
  hit(r: Run, sx: number, sy: number): number | null {
    const x = sx + this.view.r.camX, y = sy + this.view.r.camY; let best: number | null = null, d = 26;
    for (const l of ways(r)) { const [a, b] = this.place(r, r.row + 1, l), q = Math.hypot(a - x, b - 9 - y); if (q < d) { d = q; best = l; } }
    return best;
  }
  /** For the checks: where a lane of the next row is on the screen. */
  spot(r: Run, lane: number) { const [x, y] = this.place(r, r.row + 1, lane); return { x: x - this.view.r.camX, y: y - 9 - this.view.r.camY }; }

  draw(run: Run, dt: number, pick: number | null, inset: { top: number; right: number; bottom: number; left: number }) {
    const { r } = this.view, at = r.atlas, leg = run.legs[run.leg], mood = MOOD[leg.world], still = calm.matches, t = (this.time += dt);
    if (!r.width || r.width < 2) { r.begin(0, 0); r.end({ ambient: mood.ambient }); return; }
    let turn = 0;
    if (this.trip) {
      const q = this.trip, n = q.path.length - 1; q.t = Math.min(1, q.t + dt / 1.5);
      const k = ease.inOut(q.t) * n, i = Math.min(n - 1, Math.floor(k)), [ax, ay] = q.path[i], [bx, by] = q.path[i + 1], h = Math.atan2(by - ay, bx - ax);
      this.van = { x: ax + (bx - ax) * (k - i), y: ay + (by - ay) * (k - i), head: h }; turn = 1;
      if (Math.random() < 0.5) this.view.bits.push({ x: this.van.x - Math.cos(h) * 12 + (Math.random() - 0.5) * 8, y: this.van.y - Math.sin(h) * 9 + 3, z: 1, vx: -Math.cos(h) * 10, vy: -Math.sin(h) * 6, vz: 12, g: 0, age: 0, life: 0.6, size: 3, color: leg.world === 'winter' ? C.white : C.cream });
      if (q.t >= 1) { this.trip = null; q.done(); }
    }
    const W = this.wide ? HIGH : WIDE, H = this.wide ? WIDE : HIGH, fw = r.width - inset.left - inset.right, fh = r.height - inset.top - inset.bottom, room = (size: number, free: number, v: number, pan: number) => { const s = Math.max(0, (size + 26 - free) / 2); return clamp(v + pan, size / 2 - s, size / 2 + s); };
    // The van keeps to the near end, so that the road ahead is in view.
    let cx = room(W, fw, this.van.x + (this.wide ? fw * 0.26 : 0), this.pan.x), cy = room(H, fh, this.van.y - (this.wide ? 0 : fh * 0.26), this.pan.y);
    cx += (inset.right - inset.left) / 2; cy += (inset.bottom - inset.top) / 2;
    if (this.snap) { this.camX = cx; this.camY = cy; this.snap = false; } else { this.camX = damp(this.camX, cx, 7, dt); this.camY = damp(this.camY, cy, 7, dt); }
    r.begin(this.camX - r.width / 2, this.camY - r.height / 2); r.ground();
    const list: { y: number; d: () => void }[] = [], put = (y: number, d: () => void) => list.push({ y, d }), shadow = (x: number, y: number, s: number, k = 0.22) => r.disc(x, y, s, s * 0.45, C.shade, k), open = this.trip ? [] : ways(run);

    for (const p of this.props) {
      const tall = TALL.has(p.sheet); shadow(p.x + 1, p.y, tall ? 10 : 9, 0.18);
      put(p.y, () => r.sprite(at.look(p.sheet, 'idle', 0).frame, p.x, p.y, { flip: p.flip && p.sheet !== 'lampion', rot: still || !tall ? 0 : Math.sin(t * 1.1 + p.x * 0.05) * 0.014 }));
      if (p.sheet === 'lampion') r.light(p.x + 7, p.y - 15, 60, rgb('#ffb066'), 1, 0.6); else if (p.sheet === 'ofen') r.light(p.x, p.y - 2, 46, rgb('#ffa04d'), 0.9, 0.7);
    }
    // Dots run along the roads that can be taken now.
    for (const q of this.roads(run)) if (q.from[0] === run.row && q.from[1] === run.lane && open.includes(q.to)) {
      const n = q.path.length - 1, on = pick === null || pick === q.to;
      for (let k = (t * 0.45) % 0.14; k < 1; k += 0.14) { const f = k * n, i = Math.min(n - 1, Math.floor(f)), [ax, ay] = q.path[i], [bx, by] = q.path[i + 1]; r.disc(ax + (bx - ax) * (f - i), ay + (by - ay) * (f - i), on ? 2.4 : 1.6, on ? 2 : 1.4, C.white, on ? 0.95 : 0.5); }
    }
    leg.rows.forEach((row, n) => row.forEach((s, l) => { if (s) this.stop(run, s, n, l, t, open, pick, put, shadow, mood.night); }));
    const v = this.van, look = at.look('wagen', turn ? 'faehrt' : 'steht', t, v.head);
    shadow(v.x, v.y + 2, 15, 0.26); put(v.y + 5, () => r.sprite(look.frame, v.x, v.y + 4, { flip: look.flip }));
    if (mood.night) { r.light(v.x, v.y - 8, 54, NIGHT, 0.9, 0.6); r.light(v.x + Math.cos(v.head) * 24, v.y + Math.sin(v.head) * 18, 40, C.cream, 0.7); }
    list.sort((a, b) => a.y - b.y); for (const d of list) d.d();
    this.view.weather(leg.world, t, still); this.view.effects(dt);
    r.end({ ambient: mood.ambient, haze: mood.haze, vignette: mood.vignette });
  }

  private stop(run: Run, s: Stop, row: number, lane: number, t: number, open: number[], pick: number | null, put: (y: number, d: () => void) => void, shadow: (x: number, y: number, s: number, k?: number) => void, night: boolean) {
    const { r } = this.view, at = r.atlas, [x, y] = this.place(run, row, lane), been = row <= run.row, here = been && run.trail[row] === lane, near = row === run.row + 1 && open.includes(lane), on = near && pick === lane, boss = s.kind === 'boss';
    const size = boss ? 22 : 16;
    if (near) { const k = (t * 0.8 + lane * 0.3) % 1; r.disc(x, y + 1, size + 1, (size + 1) * 0.6, on ? C.gold : C.cream, on ? 0.9 : 0.55); r.ring(x, y + 1, size + 2 + k * 7, (size + 2 + k * 7) * 0.6, C.white, 1 - k, 2); r.ring(x, y + 1, size + 1, (size + 1) * 0.6, C.white, 1, on ? 2 : 1); }
    else r.disc(x, y + 1, size - 2, (size - 2) * 0.55, C.cream, been ? 0.15 : 0.3);
    if (row === run.row && lane === run.lane && !this.trip) return;
    const hop = near && !calm.matches ? Math.abs(Math.sin(t * 3.4 + lane)) * (on ? 4 : 2) : 0, past = been && !here;
    shadow(x, y + 2, size - 2, past ? 0.08 : 0.2);
    put(y + 3, () => {
      r.sprite(at.look(`halt-${s.kind}`, 'idle', 0).frame, x, y + 4 - hop, { alpha: past ? 0.4 : 1, flash: on ? 0.12 : 0 });
      if (here) r.sprite(at.look('fahne', 'idle', t + lane).frame, x + 10, y + 2);
    });
    if (night) r.light(x, y - 8, near ? 50 : 34, NIGHT, near ? 1 : 0.6, 0.6);
    if (near && Math.random() < 0.04) { const a = Math.random() * TAU; this.view.bits.push({ x: x + Math.cos(a) * size, y: y + Math.sin(a) * size * 0.6, z: 4, vx: 0, vy: 0, vz: 16, g: 0, age: 0, life: 0.7, size: 2, color: C.gold }); }
  }
}
