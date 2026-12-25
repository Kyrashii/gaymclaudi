import { FloatingStick, type Input, type Viewport } from '@kit';
import type { Pad } from '../sim/world';

/**
 * One thumb steers from anywhere: a small push sneaks, a wide one runs. The buttons lie on top
 * of the canvas; the spit button can be pulled to aim, like a slingshot the other way round.
 */
export class Controls {
  private stick: FloatingStick; private cup = false; private throwTo: { x: number; y: number } | null = null; private off: () => void;
  /** Pull on the spit button in CSS pixels, null while nobody holds it. */
  pull: { x: number; y: number } | null = null;
  constructor(private input: Input, private view: Viewport, private on: () => boolean) {
    this.stick = new FloatingStick(input, view, { radius: 56, dead: 0.12, accepts: () => on() });
    this.off = input.on('key', (k) => { if (!on()) return; if (k === 'KeyE' || k === 'KeyC') this.cup = true; if (k === 'Space') this.throwTo = { x: 0, y: 0 }; });
  }
  bindCup(b: HTMLElement) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.on()) this.cup = true; }); }
  bindSpit(b: HTMLElement) {
    let id = -1, x = 0, y = 0;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!this.on() || id >= 0) return; id = e.pointerId; x = e.clientX; y = e.clientY; this.pull = { x: 0, y: 0 }; try { b.setPointerCapture(id); } catch { /* synthetic */ } });
    b.addEventListener('pointermove', (e) => { if (e.pointerId === id) this.pull = { x: e.clientX - x, y: e.clientY - y }; });
    const end = (go: boolean) => (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (go && this.pull && this.on()) this.throwTo = this.aimed(); this.pull = null; };
    b.addEventListener('pointerup', end(true)); b.addEventListener('pointercancel', end(false));
  }
  /** Offset from Bommel in game pixels; zero means straight ahead. */
  aimed() { const p = this.pull; if (!p || Math.hypot(p.x, p.y) < 14) return { x: 0, y: 0 }; const k = 2.1 / this.view.css; return { x: p.x * k, y: p.y * k }; }
  get base() { const b = this.stick.base; return b && { x: b.x, y: b.y, kx: b.kx, ky: b.ky, run: this.running }; }
  private runs = false;
  /** Measured by hand, because the stick itself is at full tilt after half the way, far too soon for somebody who wants to sneak. */
  private get running() { const b = this.stick.base; if (!b) return (this.runs = false); const m = (Math.hypot(b.kx - b.x, b.ky - b.y) * this.view.css) / 56; return (this.runs = m > (this.runs ? 0.58 : 0.7)); }
  read(hero: { x: number; y: number; h: number }): Pad {
    const s = this.stick.read(), keys = !this.stick.base && this.input.keys.size > 0, shift = this.input.keys.has('ShiftLeft') || this.input.keys.has('ShiftRight'), m = Math.hypot(s.x, s.y), k = !m ? 0 : this.stick.base ? (this.running ? 1 : 0.6) / m : keys && !shift ? 0.6 : 1;
    const pad: Pad = { x: s.x * k, y: s.y * k, cup: this.cup, spit: null };
    if (this.throwTo) { const t = this.throwTo; pad.spit = t.x || t.y ? { x: hero.x + t.x, y: hero.y + t.y } : { x: hero.x + Math.cos(hero.h) * 66, y: hero.y + Math.sin(hero.h) * 66 }; }
    this.cup = false; this.throwTo = null;
    return pad;
  }
  release() { this.cup = false; this.throwTo = null; this.pull = null; }
  destroy() { this.off(); this.stick.destroy(); }
}
