import type { Input, Touch } from '@kit/input';
import { clamp } from '@kit/math';
import type { Viewport } from '@kit/viewport';
import type { Race } from './sim/race';

/** All in CSS pixels. */
export const DEAD = 5, FULL = 50, DRIFT_AT = 70, REACH = 88, LET_GO = 14;

/** What one thumb means while it steers. Kept apart from the finger, so it can be tested. */
export class Thumb {
  steer = 0; drift: -1 | 0 | 1 = 0;
  /** Not again before the thumb came back to the middle. */
  private spent = false;
  /** `d` is the way from the resting point, `locked` whether the kart is drifting. */
  move(d: number, autoDrift: boolean) {
    const m = Math.abs(d), side = Math.sign(d) as -1 | 0 | 1;
    if (m < LET_GO) this.spent = false;
    if (this.drift) {
      const into = d * this.drift;
      if (into < LET_GO) { this.drift = 0; this.spent = true; } else { this.steer = this.drift * clamp(((into - LET_GO) / (REACH - 6 - LET_GO)) * 2 - 1, -1, 1); return; }
    } else if (autoDrift && m > DRIFT_AT && !this.spent) { this.drift = side || 1; this.steer = side; return; }
    this.steer = m < DEAD ? 0 : side * clamp((m - DEAD) / (FULL - DEAD)) ** 1.25;
  }
  rest() { this.steer = 0; this.drift = 0; this.spent = false; }
}

/** `since` is real time: a slow frame must not turn a tap into something else. */
type Finger = Touch & { far?: number; since?: number };
/** Thumbs, keys and pads in, one set of wishes for the kart out. */
export class Controls {
  readonly thumb = new Thumb();
  /** For drawing the stick, CSS pixels. */
  base: { x: number; y: number; k: number } | null = null;
  /** Two-thumb mode has its own buttons for drift and item. */
  two = false;
  on = false;
  drift = false;
  private steerer: Finger | null = null; private item = 0; private back = false; private wait = 0; private padItem = false;
  private off: (() => void)[];

  constructor(private input: Input, view: Viewport) {
    this.off = [
      input.on('down', (t: Finger) => { if (!this.on || t.owner) return; t.far = 0; t.since = performance.now(); if (!this.steerer) { t.owner = this; this.steerer = t; this.base = { x: t.x * view.css, y: t.y * view.css, k: 0 }; } }),
      input.on('move', (t: Finger) => {
        t.far = Math.max(t.far ?? 0, Math.hypot(t.x - t.startX, t.y - t.startY) * view.css);
        if (t !== this.steerer || !this.base) return;
        let d = t.x * view.css - this.base.x;
        if (Math.abs(d) > REACH) { this.base.x += d - Math.sign(d) * REACH; d = Math.sign(d) * REACH; }
        this.base.y = t.y * view.css; this.base.k = d; this.thumb.move(d, !this.two);
      }),
      input.on('up', (t: Finger) => {
        const age = (performance.now() - (t.since ?? 0)) / 1000, quick = age < 0.3, dy = (t.y - t.startY) * view.css, dx = Math.abs(t.x - t.startX) * view.css;
        if (t === this.steerer) { this.steerer = null; this.base = null; this.thumb.rest(); }
        if (!this.on) return;
        if (quick && (t.far ?? 0) < 11) this.use(false); else if (age < 0.45 && dy > 34 && dy > dx * 1.6) this.use(true); else if (age < 0.45 && dy < -34 && -dy > dx * 1.6) this.use(false);
      }),
      input.on('key', (k) => { if (this.on && (k === 'KeyE' || k === 'Enter' || k === 'KeyX')) this.use(input.keys.has('ArrowDown') || input.keys.has('KeyS')); }),
    ];
  }
  /** `back` throws behind the kart. The wish waits a moment, so a tap just before the item arrives still counts. */
  use(back: boolean) { this.item = 0.25; this.back = back; }
  release() { this.steerer = null; this.base = null; this.thumb.rest(); this.drift = false; this.item = 0; }

  feed(race: Race, dt: number) {
    const i = race.input, keys = this.input.keys, axis = this.input.axis(), pads = [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected), press = (...b: number[]) => pads.some((p) => b.some((n) => p!.buttons[n]?.pressed));
    const digital = Math.abs(axis.x) > 0.05;
    // Keys are all or nothing, so they turn in softly.
    this.wait = digital ? Math.min(1, this.wait + dt * 5) : 0;
    i.steer = this.steerer ? this.thumb.steer : digital ? axis.x * (0.45 + 0.55 * this.wait) : 0;
    i.drift = this.thumb.drift !== 0 || this.drift || keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight') || press(0, 5, 7);
    i.brake = keys.has('ArrowDown') || keys.has('KeyS') || press(1);
    const pad = press(2, 4); if (pad && !this.padItem) this.use(axis.y > 0.5); this.padItem = pad;
    race.held = !!this.steerer || this.drift || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || press(0);
    if (this.item > 0) { this.item -= dt; if (race.me.item && race.me.roll <= 0 && race.me.spin <= 0 && race.time > 0) { i.use = true; i.back = this.back; this.item = 0; } }
  }
  destroy() { this.off.forEach((f) => f()); }
}
