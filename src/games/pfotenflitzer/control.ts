import type { Input, Touch } from '@kit/input';
import { clamp } from '@kit/math';
import type { Viewport } from '@kit/viewport';
import { panes, within, type Pane } from './pane';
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

/** Two players share the keyboard: the left hand's keys and the arrows. */
const HALVES = [
  { left: 'KeyA', right: 'KeyD', down: 'KeyS', hold: ['KeyW', 'Space', 'ShiftLeft'], drift: ['Space', 'ShiftLeft'], item: ['KeyE', 'KeyQ'] },
  { left: 'ArrowLeft', right: 'ArrowRight', down: 'ArrowDown', hold: ['ArrowUp', 'ShiftRight', 'Numpad0'], drift: ['ArrowUp', 'ShiftRight', 'Numpad0'], item: ['Enter', 'NumpadEnter'] },
];

type Finger = Touch & { far?: number; /** Real time, a slow frame must not turn a tap into something else. */ since?: number };
/** Thumbs, keys and pads in, one set of wishes for the kart out. */
export class Controls {
  readonly thumb = new Thumb();
  /** For drawing the stick, CSS pixels. */
  base: { x: number; y: number; k: number } | null = null;
  /** Two-thumb mode has its own buttons for drift and item. */
  two = false;
  on = false;
  /** Two players on one phone: only this one's half of the screen and of the keys counts. */
  shared = false;
  drift = false;
  private steerer: Finger | null = null; private item = 0; private back = false; private wait = 0; private padItem = false;
  private off: (() => void)[];

  constructor(private input: Input, private view: Viewport, readonly id = 0) {
    this.off = [
      input.on('down', (t: Finger) => { if (!this.on || t.owner) return; const p = this.local(t.x, t.y); if (!p) return; t.far = 0; t.since = t.time; if (!this.steerer) { t.owner = this; this.steerer = t; this.base = { ...p, k: 0 }; } }),
      input.on('move', (t: Finger) => {
        if (t !== this.steerer && !this.local(t.startX, t.startY)) return;
        t.far = Math.max(t.far ?? 0, Math.hypot(t.x - t.startX, t.y - t.startY) * view.css);
        if (t !== this.steerer || !this.base) return;
        const p = this.local(t.x, t.y, true)!; let d = p.x - this.base.x;
        if (Math.abs(d) > REACH) { this.base.x += d - Math.sign(d) * REACH; d = Math.sign(d) * REACH; }
        this.base.y = p.y; this.base.k = d; this.thumb.move(d, !this.two);
      }),
      input.on('up', (t: Finger) => {
        const from = this.local(t.startX, t.startY); if (t !== this.steerer && !from) return;
        const to = this.local(t.x, t.y, true)!, a = from ?? to, age = (t.time - (t.since ?? t.time)) / 1000, quick = age < 0.3, dy = to.y - a.y, dx = Math.abs(to.x - a.x);
        if (t === this.steerer) { this.steerer = null; this.base = null; this.thumb.rest(); }
        if (!this.on) return;
        if (quick && (t.far ?? 0) < 11) this.use(false); else if (age < 0.45 && dy > 34 && dy > dx * 1.6) this.use(true); else if (age < 0.45 && dy < -34 && -dy > dx * 1.6) this.use(false);
      }),
      input.on('key', (k) => { if (!this.on) return; if (this.shared) { const h = HALVES[this.id]; if (h.item.includes(k)) this.use(input.keys.has(h.down)); } else if ((k === 'KeyE' || k === 'Enter' || k === 'KeyX')) this.use(input.keys.has('ArrowDown') || input.keys.has('KeyS')); }),
    ];
  }
  /** The second player has none while one drives alone. */
  private get pane(): Pane | undefined { return panes(this.shared ? 2 : 1, this.view.width, this.view.height)[this.id]; }
  /** Game pixels on the screen to CSS pixels in this player's own half. */
  private local(x: number, y: number, anywhere = false) { const { css, width, height } = this.view, p = this.pane; return p ? within(p, x * css, y * css, width * css, height * css, anywhere) : null; }
  /** `back` throws behind the kart. The wish waits a moment, so a tap just before the item arrives still counts. */
  use(back: boolean) { this.item = 0.25; this.back = back; }
  release() { this.steerer = null; this.base = null; this.thumb.rest(); this.drift = false; this.item = 0; }

  feed(race: Race, dt: number) {
    const i = race.inputs[this.id], me = race.karts[this.id], all = this.input.keys, h = HALVES[this.id], pads = [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected).filter((_, n) => !this.shared || n === this.id);
    const own = this.shared ? pads[0]?.axes[0] ?? 0 : 0, axis = this.shared ? { x: clamp(Number(all.has(h.right)) - Number(all.has(h.left)) + (Math.abs(own) > 0.2 ? own : 0), -1, 1), y: Math.max(Number(all.has(h.down)), pads[0]?.axes[1] ?? 0) } : this.input.axis();
    const key = (mine: string[], ...any: string[]) => (this.shared ? mine : any).some((k) => all.has(k)), press = (...b: number[]) => pads.some((p) => b.some((n) => p!.buttons[n]?.pressed));
    const digital = Math.abs(axis.x) > 0.05;
    // Keys are all or nothing, so they turn in softly.
    this.wait = digital ? Math.min(1, this.wait + dt * 5) : 0;
    i.steer = this.steerer ? this.thumb.steer : digital ? axis.x * (0.45 + 0.55 * this.wait) : 0;
    i.drift = this.thumb.drift !== 0 || this.drift || key(h.drift, 'Space', 'ShiftLeft', 'ShiftRight') || press(0, 5, 7);
    i.brake = key([h.down], 'ArrowDown', 'KeyS') || press(1);
    const pad = press(2, 4); if (pad && !this.padItem) this.use(axis.y > 0.5); this.padItem = pad;
    race.holds[this.id] = !!this.steerer || this.drift || key(h.hold, 'Space', 'ArrowUp', 'KeyW') || press(0);
    if (this.item > 0) { this.item -= dt; if (me.item && me.roll <= 0 && me.spin <= 0 && race.time > 0) { i.use = true; i.back = this.back; this.item = 0; } }
  }
  destroy() { this.off.forEach((f) => f()); }
}
