import type { Input, Touch, Viewport } from '@kit';
import type { Pad } from '../sim/hero';

interface Spot { x: number; y: number; r: number }
type Button = 'jump' | 'tongue';

/**
 * Two thumbs: a cross on the left that reads where the thumb is, and jump and tongue on the
 * right, which share every touch on their half. Upright they sit on a panel below the picture;
 * lying down they float over it.
 */
export class Controls {
  panel = 0; touched = false;
  cross: Spot = { x: 0, y: 0, r: 0 }; jump: Spot = { x: 0, y: 0, r: 0 }; tongue: Spot = { x: 0, y: 0, r: 0 };
  /** Middle of the cross while a thumb is on it; it follows a thumb that wanders off. */
  private hub = { x: 0, y: 0 };
  thumb: Touch | null = null;
  private presses = new Map<Touch, Button>();
  /** A tap shorter than one step must still count. */
  private tapped = { jump: false, tongue: false };
  private off: (() => void)[];

  constructor(private input: Input, private view: Viewport, private active: () => boolean) {
    this.off = [
      view.onResize(() => this.layout()),
      input.on('down', (t) => { this.touched = true; if (!this.active()) return; if (t.x < view.width / 2) { if (!this.thumb) this.hold(t); } else { const b = this.nearest(t); t.owner = this; this.presses.set(t, b); this.tapped[b] = true; } }),
      input.on('move', (t) => { if (t === this.thumb) this.follow(t); else if (this.presses.has(t)) { const now = this.nearest(t); if (this.presses.get(t) !== now) { this.presses.set(t, now); this.tapped[now] = true; } } }),
      input.on('up', (t) => { if (t === this.thumb) this.thumb = null; this.presses.delete(t); }),
    ];
  }
  destroy() { this.off.forEach((f) => f()); }

  layout() {
    const v = this.view, k = 1 / v.css, s = v.safe, tall = v.height > v.width * 1.15;
    if (tall) {
      const h = Math.min(230, Math.max(164, v.height * v.css * 0.26)); this.panel = Math.round(h * k + s.bottom * 0.7);
      const mid = v.height - this.panel + (h * k) / 2;
      this.cross = { x: Math.max(74 * k, v.width * 0.235), y: mid, r: 60 * k };
      this.jump = { x: v.width - Math.max(58 * k, v.width * 0.155), y: mid + 16 * k, r: 42 * k }; this.tongue = { x: this.jump.x - 86 * k, y: mid - 8 * k, r: 36 * k };
    } else {
      this.panel = 0; const y = v.height - s.bottom - 74 * k;
      this.cross = { x: s.left + 88 * k, y, r: 62 * k }; this.jump = { x: v.width - s.right - 66 * k, y: y + 8 * k, r: 44 * k }; this.tongue = { x: this.jump.x - 90 * k, y: y - 10 * k, r: 37 * k };
    }
  }
  private hold(t: Touch) {
    this.thumb = t; t.owner = this; this.hub = { x: this.cross.x, y: this.cross.y };
    if (Math.hypot(t.x - this.hub.x, t.y - this.hub.y) > this.cross.r * 1.5) this.hub = { x: t.x - Math.sign(t.x - this.hub.x) * this.cross.r * 0.5, y: t.y };
  }
  private follow(t: Touch) { const h = this.hub, r = this.cross.r * 1.05, dx = t.x - h.x, dy = t.y - h.y, l = Math.hypot(dx, dy); if (l > r) { h.x += dx * (1 - r / l); h.y += dy * (1 - r / l); } }
  private nearest(t: { x: number; y: number }): Button { const q = (s: Spot) => Math.hypot(t.x - s.x, t.y - s.y) - s.r; return q(this.jump) <= q(this.tongue) ? 'jump' : 'tongue'; }

  /** Direction of the thumb: -1, 0 or 1 on each axis. */
  aim() {
    const t = this.thumb;
    if (!t) { const a = this.input.axis(); return { x: Math.abs(a.x) > 0.3 ? Math.sign(a.x) : 0, y: Math.abs(a.y) > 0.5 ? Math.sign(a.y) : 0 }; }
    const c = this.view.css, dx = (t.x - this.hub.x) * c, dy = (t.y - this.hub.y) * c, steep = Math.abs(dy) > Math.abs(dx) * 1.35 && Math.abs(dy) > 22;
    return { x: Math.abs(dx) > (steep ? 16 : 5) ? Math.sign(dx) : 0, y: Math.abs(dy) > 22 && Math.abs(dy) > Math.abs(dx) * 0.75 ? Math.sign(dy) : 0 };
  }
  read(): Pad {
    const k = this.input.keys, a = this.aim();
    let jump = this.isDown('jump') || this.tapped.jump || k.has('Space') || k.has('KeyZ') || k.has('KeyY') || k.has('KeyK'), tongue = this.isDown('tongue') || this.tapped.tongue || k.has('KeyX') || k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyJ');
    for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { jump ||= !!p.buttons[0]?.pressed; tongue ||= !!(p.buttons[2]?.pressed || p.buttons[1]?.pressed || p.buttons[7]?.pressed); }
    this.tapped.jump = this.tapped.tongue = false;
    return { x: a.x, y: a.y, jump, tongue };
  }
  isDown(b: Button) { for (const p of this.presses.values()) if (p === b) return true; return false; }
  release() { this.thumb = null; this.presses.clear(); this.tapped.jump = this.tapped.tongue = false; }
}
