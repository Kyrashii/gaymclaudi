import { clamp, damp, ease } from '@kit/math';
import type { World } from '../sim/world';
import type { Stage } from './gl';

const TILT = Math.sin(0.92);

/** Follows the ball, looks ahead to the cup and stays inside the hole where it can. All in plan units. */
export class Camera {
  private x = 0; private y = 0; private h = 0; private zoom = 40;
  private tour = 0; private kick = 0; private kx = 0; private ky = 0; private clock = 0;
  /** Player's own look-around by two fingers, forgotten with the next putt. */
  px = 0; py = 0; pinch = 1;
  /** Shows the whole hole. */
  overview = false;
  /** Aim direction and strength. */
  lead: { x: number; y: number } = { x: 0, y: 0 };
  /** Room taken by menus at the bottom and top, as shares of the screen. */
  low = 0.1; high = 0.09;
  /** The same for a panel on the right. */
  side = 0;
  /** Slow drift for the title. */
  idle = false;
  mirror = false;
  /** Closer than usual, for the slow-motion replay. */
  close = false;
  /** 0..1, leans in while the ball creeps towards the cup. */
  drama = 0; private lean = 0;

  constructor(private stage: Stage) {}

  start(w: World, fly: boolean) { this.tour = fly ? 1 : 0; this.free(); this.overview = this.close = false; this.drama = this.lean = 0; const g = this.goal(w); this.x = g.x; this.y = g.y; this.h = g.h; this.zoom = g.zoom; if (fly) { const [cx, cy] = w.c.def.cup; this.x = cx; this.y = cy; } }
  get flying() { return this.tour > 0; }
  skip() { this.tour = Math.min(this.tour, 0.25); }
  free() { this.px = this.py = 0; this.pinch = 1; this.lead = { x: 0, y: 0 }; }
  punch(k: number, dx = 0, dy = 0) { this.kick = Math.min(1, this.kick + k); this.kx = dx; this.ky = dy; }

  private fit(w: World) { const { w: sw, h: sh } = this.stage.size, b = w.c.box, room = 1 - this.low - this.high; return Math.min((sw * (1 - this.side)) / (b[2] - b[0] + 1.6), (sh * room) / ((b[3] - b[1] + 1.8) * TILT)); }
  private goal(w: World) {
    const { w: sw, h: sh } = this.stage.size, b = w.c.box, whole = this.fit(w), near = Math.min(sw / 8.2, sh / 9), zoom = this.overview || this.idle ? whole : Math.max(whole, clamp(sw / (b[2] - b[0] + 1.4), Math.min(near, sw / 9.6), Math.min(sw / 6.6, sh / 9))) * this.pinch * (this.close ? 1.3 : 1) * (1 + 0.32 * this.lean);
    const seeW = sw / zoom, seeH = (sh * (1 - this.low - this.high)) / zoom / TILT, [cx, cy] = w.c.def.cup, { ball } = w, dx = cx - ball.x, dy = cy - ball.y, l = Math.hypot(dx, dy) || 1, ahead = Math.min(l * 0.5, seeH * 0.24);
    let x = ball.x + (dx / l) * ahead * 0.6 + this.lead.x + this.px, y = ball.y + (dy / l) * ahead + this.lead.y + this.py;
    const lock = (v: number, lo: number, hi: number, see: number, pad: number) => (hi - lo + 2 * pad <= see ? (lo + hi) / 2 : clamp(v, lo - pad + see / 2, hi + pad - see / 2));
    if (this.lean > 0.02) { x += (cx - x) * 0.6 * this.lean; y += (cy - y) * 0.6 * this.lean; }
    x = lock(x, b[0], b[2], seeW, 0.7); y = lock(y, b[1], b[3], seeH, 0.9);
    // Never let the ball leave the picture.
    x = clamp(x, ball.x - seeW * 0.4, ball.x + seeW * 0.4); y = clamp(y, ball.y - seeH * 0.4, ball.y + seeH * 0.4);
    if (this.overview || this.idle) { x = (b[0] + b[2]) / 2; y = (b[1] + b[3]) / 2; }
    return { x, y, h: clamp(ball.h * 0.5, 0, 1.2), zoom };
  }

  update(w: World, dt: number) {
    this.clock += dt;
    this.lean += (this.drama - this.lean) * Math.min(1, dt * 6);
    const g = this.goal(w), s = this.stage;
    if (this.tour > 0) {
      this.tour = Math.max(0, this.tour - dt / 1.7);
      const [cx, cy] = w.c.def.cup, u = ease.inOut(clamp((1 - this.tour) * 1.25 - 0.2)), see = (s.size.h * 0.4) / g.zoom / TILT, y1 = Math.max(g.y, Math.min(cy, w.c.box[3] + 0.9 - see));
      this.x = (Math.abs(cx - g.x) > s.size.w / g.zoom / 3 ? cx : g.x) * (1 - u) + g.x * u; this.y = y1 * (1 - u) + g.y * u; this.zoom = g.zoom; this.h = g.h;
    } else {
      const fast = w.s.mode === 'play' && !w.ready ? 5 : 3.6;
      this.x = damp(this.x, g.x, fast, dt); this.y = damp(this.y, g.y, fast, dt); this.h = damp(this.h, g.h, 3, dt); this.zoom = damp(this.zoom, g.zoom, 6, dt);
      if (Math.abs(this.zoom - g.zoom) < 0.05) this.zoom = g.zoom;
    }
    s.zoom = this.zoom;
    const sway = this.idle ? Math.sin(this.clock * 0.35) * 0.35 : 0, shift = ((this.low - this.high) / 2) * s.size.h / this.zoom / TILT;
    s.target.set((this.x + sway) * (this.mirror ? -1 : 1) + ((this.side / 2) * s.size.w) / this.zoom, this.h, -(this.y - shift));
    this.kick = Math.max(0, this.kick - dt * 3.2);
    const k = this.kick * this.kick * 7; s.shake.set(Math.sin(this.clock * 61) * k + this.kx * k, Math.sin(this.clock * 53 + 1) * k + this.ky * k);
  }
}
