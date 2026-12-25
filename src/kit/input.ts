import type { Viewport } from './viewport';
import { clamp } from './math';

export interface Touch {
  id: number;
  /** Game pixels. */
  x: number; y: number;
  startX: number; startY: number;
  /** Seconds since the finger went down. */
  age: number;
  /** When the last event of this finger really happened, on the clock of performance.now(). */
  time: number;
  /** Set by whoever uses this finger, so others leave it alone. */
  owner?: unknown;
}
export type Swipe = 'left' | 'right' | 'up' | 'down';
interface Events { down: Touch; move: Touch; up: Touch; tap: Touch; swipe: Touch & { dir: Swipe }; key: string }

const MOVE_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

/** Pointer, keyboard and gamepad on the canvas. Coordinates are game pixels. */
export class Input {
  readonly touches = new Map<number, Touch>();
  readonly keys = new Set<string>();
  private handlers: { [K in keyof Events]?: Set<(e: Events[K]) => void> } = {};
  private stop = new AbortController();
  private mouse = false;

  constructor(private canvas: HTMLElement, private view: Viewport) {
    const signal = this.stop.signal, on = (t: EventTarget, name: string, f: (e: any) => void) => t.addEventListener(name, f, { signal, passive: false });
    const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / view.css, y: (e.clientY - r.top) / view.css }; };
    // Events wait for the main thread; their own stamp is what a rhythm game has to judge.
    const when = (e: PointerEvent) => { const now = performance.now(); return e.timeStamp > now - 1000 && e.timeStamp <= now ? e.timeStamp : now; };
    on(canvas, 'pointerdown', (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button) return;
      e.preventDefault();
      this.mouse = e.pointerType === 'mouse';
      const p = at(e), t: Touch = { id: e.pointerId, ...p, startX: p.x, startY: p.y, age: 0, time: when(e) };
      this.touches.set(t.id, t);
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
      this.emit('down', t);
    });
    on(canvas, 'pointermove', (e: PointerEvent) => {
      const t = this.touches.get(e.pointerId);
      if (!t) return;
      Object.assign(t, at(e), { time: when(e) });
      this.emit('move', t);
    });
    const end = (cancelled: boolean) => (e: PointerEvent) => {
      const t = this.touches.get(e.pointerId);
      if (!t) return;
      t.time = when(e);
      this.touches.delete(t.id);
      this.emit('up', t);
      if (cancelled || t.age > 0.45) return;
      const dx = t.x - t.startX, dy = t.y - t.startY, moved = Math.hypot(dx, dy) * view.css;
      if (moved < 12) this.emit('tap', t);
      else if (moved > 28) this.emit('swipe', { ...t, dir: Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down' });
    };
    on(canvas, 'pointerup', end(false));
    on(canvas, 'pointercancel', end(true));
    on(canvas, 'contextmenu', (e: Event) => e.preventDefault());
    // Chrome hands a touch near a button to that button, unless the thing under the finger listens for clicks itself.
    // Without this, a strip of about 10 px around every button on top of the canvas is dead for the game.
    on(canvas, 'click', () => {});
    // iOS still zooms on double tap and pinch in places where touch-action does not reach.
    on(canvas, 'touchstart', (e: Event) => e.preventDefault());
    on(document, 'gesturestart', (e: Event) => e.preventDefault());
    on(window, 'keydown', (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.code.startsWith('Arrow') || (e.code === 'Space' && !(e.target instanceof HTMLButtonElement))) e.preventDefault();
      if (!e.repeat) this.emit('key', e.code);
      this.keys.add(e.code);
    });
    on(window, 'keyup', (e: KeyboardEvent) => this.keys.delete(e.code));
    on(window, 'blur', () => this.release());
    // Some browsers swallow a pointerup when several fingers are down; no touches left means nobody steers.
    // The check may run late on a busy phone, so it only lifts fingers from before, never one that landed since.
    for (const name of ['touchend', 'touchcancel']) on(window, name, (e: TouchEvent) => { if (e.touches.length || this.mouse) return; const old = [...this.touches.values()]; if (old.length) setTimeout(() => old.forEach((t) => this.lift(t))); });
  }

  on<K extends keyof Events>(name: K, f: (e: Events[K]) => void) {
    const set = (this.handlers[name] ??= new Set() as any) as Set<(e: Events[K]) => void>;
    set.add(f);
    return () => void set.delete(f);
  }

  private emit<K extends keyof Events>(name: K, e: Events[K]) { this.handlers[name]?.forEach((f) => f(e)); }

  /** Direction from keyboard or gamepad, length 0..1. */
  axis(): { x: number; y: number } {
    let x = 0, y = 0;
    for (const k of this.keys) { const d = MOVE_KEYS[k]; if (d) { x += d[0]; y += d[1]; } }
    for (const pad of navigator.getGamepads?.() ?? []) if (pad?.connected) {
      const [ax = 0, ay = 0] = pad.axes;
      if (Math.hypot(ax, ay) > 0.2) { x += ax; y += ay; }
      x += Number(pad.buttons[15]?.pressed ?? 0) - Number(pad.buttons[14]?.pressed ?? 0);
      y += Number(pad.buttons[13]?.pressed ?? 0) - Number(pad.buttons[12]?.pressed ?? 0);
    }
    const l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }

  tick(dt: number) { for (const t of this.touches.values()) t.age += dt; }

  /** Forgets every finger and key, for example when a menu opens. */
  release() {
    for (const t of [...this.touches.values()]) this.lift(t);
    this.keys.clear();
  }
  private lift(t: Touch) { if (this.touches.get(t.id) === t) { this.touches.delete(t.id); this.emit('up', t); } }

  destroy() { this.stop.abort(); this.touches.clear(); this.handlers = {}; }
}

/**
 * One-thumb joystick that appears wherever the thumb lands and trails behind it,
 * so a long drag never leaves the player stuck at the edge.
 */
export class FloatingStick {
  x = 0; y = 0;
  /** For drawing. `null` while no finger steers. */
  base: { x: number; y: number; kx: number; ky: number } | null = null;
  private touch: Touch | null = null;
  private off: (() => void)[];

  constructor(private input: Input, private view: Viewport, private o: { radius?: number; dead?: number; accepts?: (t: Touch) => boolean } = {}) {
    this.off = [
      input.on('down', (t) => {
        if (this.touch || t.owner || (o.accepts && !o.accepts(t))) return;
        t.owner = this; this.touch = t;
        this.base = { x: t.x, y: t.y, kx: t.x, ky: t.y };
      }),
      input.on('move', (t) => { if (t === this.touch) this.follow(t); }),
      input.on('up', (t) => { if (t === this.touch) { this.touch = null; this.base = null; this.x = this.y = 0; } }),
    ];
  }

  private follow(t: Touch) {
    const b = this.base!, r = (this.o.radius ?? 44) / this.view.css, dead = this.o.dead ?? 0.14;
    let dx = t.x - b.x, dy = t.y - b.y;
    const l = Math.hypot(dx, dy);
    if (l > r) { b.x += dx * (1 - r / l); b.y += dy * (1 - r / l); dx *= r / l; dy *= r / l; }
    b.kx = b.x + dx; b.ky = b.y + dy;
    const m = Math.min(1, l / r), k = m < dead ? 0 : clamp((m - dead) / (0.6 - dead)) / (m * r || 1);
    this.x = dx * k; this.y = dy * k;
  }

  /** Stick, keyboard or gamepad, whichever is in use. */
  read(): { x: number; y: number } {
    return this.touch ? { x: this.x, y: this.y } : this.input.axis();
  }

  destroy() { this.off.forEach((f) => f()); }
}
