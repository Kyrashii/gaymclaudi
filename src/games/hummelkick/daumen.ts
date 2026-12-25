import { clamp, type Input, type Touch } from '@kit';

type Punkt = { x: number; y: number; t: number };
export interface Gesten { tipp(): void; /** Bend: positive curves to the right of the stroke. */ wisch(dx: number, dy: number, kraft: number, bogen: number): void; spur(x: number, y: number): void }

/** Reads one person's thumb: drag to run, tap to pass, flick to kick. Further fingers can tap and flick meanwhile. */
export class Daumen {
  finger: Touch | null = null;
  /** Set pieces give more time for a careful stroke. */
  geduldig = false;
  private zuege = new Map<number, Punkt[]>(); private bx = 0; private by = 0; private sx = 0; private sy = 0; private nach = 0;
  constructor(private css: () => number, private input: Input, private g: Gesten) {}

  hat(t: Touch) { return this.zuege.has(t.id); }
  los() { this.zuege.clear(); this.finger = null; this.nach = 0; }
  down(t: Touch) { this.zuege.set(t.id, [{ x: t.x, y: t.y, t: t.time }]); if (!this.finger) { this.finger = t; this.bx = t.x; this.by = t.y; } }
  move(t: Touch) {
    const z = this.zuege.get(t.id); if (!z) return; z.push({ x: t.x, y: t.y, t: t.time }); if (z.length > 40) z.shift(); if (t.age < 0.3) this.g.spur(t.x, t.y);
    if (t === this.finger) { const r = 40 / this.css(), dx = t.x - this.bx, dy = t.y - this.by, l = Math.hypot(dx, dy); if (l > r) { this.bx += dx * (1 - r / l); this.by += dy * (1 - r / l); } }
  }
  up(t: Touch) {
    const z = this.zuege.get(t.id); this.zuege.delete(t.id); const war = t === this.finger; if (war) { this.finger = null; const o = [...this.input.touches.values()].find((q) => this.zuege.has(q.id)); if (o) { this.finger = o; this.bx = o.x; this.by = o.y; } }
    if (!z) return;
    const k = this.css(), weg = Math.hypot(t.x - t.startX, t.y - t.startY) * k;
    if (t.age < 0.22 && weg < 14) { this.g.tipp(); this.nach = 0.3; return; }
    // A short stroke counts as a whole; at the end of a long drag only its last moments do.
    const kurz = t.age < (this.geduldig ? 0.8 : 0.32), pts = kurz ? z : z.filter((q) => q.t > t.time - 110), a = kurz ? { x: t.startX, y: t.startY, t: t.time - t.age * 1000 } : pts[0]; if (!a || pts.length < 2) { if (war) this.nach = 0.45; return; }
    const dx = t.x - a.x, dy = t.y - a.y, l = Math.hypot(dx, dy), ms = Math.max(16, t.time - a.t), tempo = (l * k) / ms;
    if (l * k < (kurz ? 24 : 46) || tempo < (kurz ? 0.12 : 0.75)) { if (war) this.nach = 0.45; return; }
    let bogen = 0; for (const q of pts) { const e = ((q.x - a.x) * -dy + (q.y - a.y) * dx) / l; if (Math.abs(e) > Math.abs(bogen)) bogen = e; }
    // Bend to the left of the stroke means: start left, curve back right.
    this.g.wisch(dx, dy, clamp((l * k - 30) / 190 + (tempo - 0.5) * 0.16), clamp((-bogen / l) * 3.4, -1, 1)); this.nach = 0.12;
  }
  /** The wanted direction, 0..1 long. `ball`: the player keeps going for a moment after the thumb has left. */
  richtung(dt: number, ball: boolean): [number, number] {
    const f = this.finger;
    if (f && !(f.age < 0.1 && Math.hypot(f.x - f.startX, f.y - f.startY) * this.css() < 60 && this.nach > 0)) { const r = 40 / this.css(), dx = f.x - this.bx, dy = f.y - this.by, l = Math.hypot(dx, dy), m = Math.min(1, l / r), k = m < 0.16 ? 0 : clamp((m - 0.16) / 0.4) / (l || 1); this.sx = dx * k; this.sy = dy * k; this.nach = 0.5; return [this.sx, this.sy]; }
    this.nach = Math.max(0, this.nach - dt); return this.nach > 0 && ball ? [this.sx * 0.85, this.sy * 0.85] : [0, 0];
  }
}
