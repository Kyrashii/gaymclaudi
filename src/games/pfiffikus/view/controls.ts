import type { Input, Touch, Viewport } from '@kit';
import type { Pad } from '../sim/hero';

interface Spot { x: number; y: number; r: number }

/**
 * Two thumbs: a cross on the left that reacts to where the thumb is, not to how far it slid,
 * and two buttons on the right that catch every touch on their half. In portrait they sit on
 * a panel below the picture; lying down they float over it.
 */
export class Controls {
  panel = 0;
  cross: Spot = { x: 0, y: 0, r: 0 }; jump: Spot = { x: 0, y: 0, r: 0 }; dash: Spot = { x: 0, y: 0, r: 0 };
  /** Middle of the cross while a thumb is on it; it follows a thumb that wanders off. */
  hub = { x: 0, y: 0 };
  thumb: Touch | null = null;
  private presses = new Map<Touch, 'jump' | 'dash'>();
  /** A tap shorter than one step must still count. */
  private tapped = { jump: false, dash: false };
  touched = false;
  private off: (() => void)[];

  constructor(private input: Input, private view: Viewport, private active: () => boolean) {
    this.off = [
      view.onResize(() => this.layout()),
      input.on('down', (t) => {
        this.touched = true;
        if (!this.active()) return;
        if (t.x < view.width / 2) { if (!this.thumb) { this.thumb = t; t.owner = this; this.hub = { x: this.cross.x, y: this.cross.y }; const far = Math.hypot(t.x - this.hub.x, t.y - this.hub.y) - this.cross.r * 1.5; if (far > 0) this.hub = { x: t.x - Math.sign(t.x - this.hub.x) * this.cross.r * 0.5, y: t.y }; } }
        else this.press(t);
      }),
      input.on('move', (t) => { if (t === this.thumb) this.follow(t); else if (this.presses.has(t)) { const was = this.presses.get(t), now = this.nearest(t); if (was !== now) { this.presses.set(t, now); this.tapped[now] = true; } } }),
      input.on('up', (t) => { if (t === this.thumb) this.thumb = null; this.presses.delete(t); }),
    ];
  }
  destroy() { this.off.forEach((f) => f()); }

  layout() {
    const v = this.view, k = 1 / v.css, tall = v.height > v.width * 1.15, b = v.safe.bottom, l = v.safe.left, r = v.safe.right;
    if (tall) {
      const css = v.height * v.css, h = Math.min(236, Math.max(166, css * 0.27));
      this.panel = Math.round(h * k + b * 0.7);
      const top = v.height - this.panel, mid = top + (h * k) / 2;
      this.cross = { x: Math.max(74 * k, v.width * 0.235), y: mid, r: 60 * k };
      this.jump = { x: v.width - Math.max(58 * k, v.width * 0.155), y: mid + 14 * k, r: 42 * k };
      this.dash = { x: this.jump.x - 86 * k, y: mid - 20 * k + 14 * k, r: 35 * k };
    } else {
      this.panel = 0;
      const y = v.height - b - 74 * k;
      this.cross = { x: l + 88 * k, y, r: 62 * k };
      this.jump = { x: v.width - r - 66 * k, y: y + 8 * k, r: 44 * k };
      this.dash = { x: this.jump.x - 90 * k, y: y - 10 * k, r: 36 * k };
    }
  }

  private nearest(t: { x: number; y: number }) { const q = (s: Spot) => Math.hypot(t.x - s.x, t.y - s.y) - s.r; return q(this.jump) <= q(this.dash) ? 'jump' : 'dash'; }
  private press(t: Touch) { const b = this.nearest(t); t.owner = this; this.presses.set(t, b); this.tapped[b] = true; }
  private follow(t: Touch) {
    const h = this.hub, r = this.cross.r * 1.05, dx = t.x - h.x, dy = t.y - h.y, l = Math.hypot(dx, dy);
    if (l > r) { h.x += dx * (1 - r / l); h.y += dy * (1 - r / l); }
  }

  /** Direction of the thumb: -1, 0 or 1 per axis. */
  private aim() {
    const t = this.thumb;
    if (!t) return this.input.axis();
    const c = this.view.css, dx = (t.x - this.hub.x) * c, dy = (t.y - this.hub.y) * c, steep = Math.abs(dy) > Math.abs(dx) * 1.35 && Math.abs(dy) > 22;
    return { x: Math.abs(dx) > (steep ? 16 : 5) ? Math.sign(dx) : 0, y: Math.abs(dy) > 22 && Math.abs(dy) > Math.abs(dx) * 0.75 ? Math.sign(dy) : 0 };
  }

  /** For drawing only. */
  read0() { return this.aim(); }

  read(): Pad {
    const k = this.input.keys, a = this.aim(), held = [...this.presses.values()];
    let jump = held.includes('jump') || this.tapped.jump || k.has('Space') || k.has('KeyZ') || k.has('KeyY') || k.has('KeyK'), dash = held.includes('dash') || this.tapped.dash || k.has('KeyX') || k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyJ');
    for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { jump ||= !!p.buttons[0]?.pressed; dash ||= !!(p.buttons[2]?.pressed || p.buttons[1]?.pressed || p.buttons[5]?.pressed || p.buttons[7]?.pressed); }
    this.tapped.jump = this.tapped.dash = false;
    return { x: a.x, y: a.y, jump, dash };
  }
  isDown(b: 'jump' | 'dash') { return [...this.presses.values()].includes(b); }
  release() { this.thumb = null; this.presses.clear(); this.tapped.jump = this.tapped.dash = false; }
}
