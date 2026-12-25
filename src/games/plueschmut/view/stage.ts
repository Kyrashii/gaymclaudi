import { damp, ease, rgb, type Renderer, type Rgb } from '@kit';
import type { Who } from '../sim/types';

export type Room = 'keller' | 'kueche' | 'bad' | 'unterbett' | 'stube';
interface Lamp { x: number; y: number; r: number; c: Rgb; p: number; h?: number; flicker?: number }
interface Mood { ambient: Rgb; haze: Rgb; clear: Rgb; lamps: Lamp[]; key: Rgb; dust: Rgb }
/** Lamps sit where the rooms have them; x and y count from the middle of the floor line. */
const MOODS: Record<Room, Mood> = {
  keller: { ambient: [0.62, 0.62, 0.84], haze: [0.05, 0.04, 0.02], clear: rgb('#1f1b38'), key: rgb('#ffdca8'), dust: rgb('#ffe9b0'), lamps: [{ x: 0, y: -168, r: 190, c: rgb('#ffd58a'), p: 0.75, h: 0.7, flicker: 0.05 }, { x: 170, y: -90, r: 80, c: rgb('#8fb0ff'), p: 0.3 }] },
  kueche: { ambient: [0.66, 0.6, 0.78], haze: [0.05, 0.03, 0.03], clear: rgb('#2a1a33'), key: rgb('#ffd9b0'), dust: rgb('#ffd0a0'), lamps: [{ x: 88, y: -180, r: 180, c: rgb('#ffd08a'), p: 0.7, h: 0.7 }, { x: 15, y: -60, r: 85, c: rgb('#ff9a4a'), p: 0.55, flicker: 0.12 }, { x: -110, y: -195, r: 90, c: rgb('#9fb8ff'), p: 0.4 }] },
  bad: { ambient: [0.62, 0.64, 0.82], haze: [0.03, 0.05, 0.06], clear: rgb('#2b2440'), key: rgb('#ffe6c4'), dust: rgb('#dff4ff'), lamps: [{ x: -15, y: -170, r: 150, c: rgb('#ffe0a0'), p: 0.55, h: 0.7 }, { x: 94, y: -170, r: 150, c: rgb('#ffe0a0'), p: 0.55, h: 0.7 }, { x: -170, y: -70, r: 110, c: rgb('#9fd8ff'), p: 0.35 }] },
  unterbett: { ambient: [0.62, 0.56, 0.86], haze: [0.04, 0.03, 0.05], clear: rgb('#1b1430'), key: rgb('#ffd9a0'), dust: rgb('#cdbcff'), lamps: [{ x: 15, y: -100, r: 190, c: rgb('#ffd08a'), p: 0.8, h: 0.6 }, { x: -170, y: -90, r: 80, c: rgb('#8f7dff'), p: 0.35 }] },
  stube: { ambient: [0.72, 0.66, 0.86], haze: [0.05, 0.04, 0.03], clear: rgb('#33284f'), key: rgb('#ffe2b0'), dust: rgb('#ffe9b0'), lamps: [{ x: -212, y: -120, r: 170, c: rgb('#ffc97a'), p: 0.85, h: 0.6, flicker: 0.04 }, { x: -14, y: -180, r: 120, c: rgb('#a9c0ff'), p: 0.4 }, { x: 60, y: -70, r: 160, c: rgb('#ffdca8'), p: 0.35 }] },
};
/** Extra light some figures give off. */
const GLOWS: Record<string, [y: number, r: number, c: Rgb, p: number]> = { foehn: [-44, 55, rgb('#ff9a4a'), 0.5], mumie: [-62, 60, rgb('#ffe08a'), 0.35], blase: [-36, 45, rgb('#c9e8ff'), 0.35], toaster: [-34, 60, rgb('#ff9a4a'), 0.6], kerze: [-46, 70, rgb('#ffc86a'), 0.8], buegeleisen: [-20, 70, rgb('#ff8a5a'), 0.4], kessel: [-30, 90, rgb('#ff8a3a'), 0.7], schatten: [-24, 40, rgb('#a98aff'), 0.4], ding: [-50, 90, rgb('#8f7dff'), 0.4], kuehlschrank: [-50, 80, rgb('#a9dcff'), 0.4], sandmann: [-60, 90, rgb('#ffe08a'), 0.5] };

export interface Actor {
  who: Who | string; sheet: string; x: number; y: number;
  /** Where it wants to stand; it slides there. */
  tx: number; ty: number;
  clip: string; t: number;
  flash: number; flashTo: Rgb; shake: number; squash: number; vel: number; alpha: number; leaving: 'fall' | 'fade' | null; gone: boolean; lunge: number; dir: number; pop: number; w: number; h: number;
}
interface Bit { clip: string; x: number; y: number; vx: number; vy: number; g: number; life: number; t: number; rot: number; spin: number; s: number; add?: boolean; still?: boolean }
interface Label { text: string; x: number; y: number; t: number; color: Rgb; scale: number; life: number; vx: number }
interface Hop { sheet: string; x0: number; y0: number; x1: number; y1: number; t: number; life: number; h: number }

const WHITE: Rgb = [1, 1, 1];
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The toy theatre behind the menus: a room, the figures in it and everything that flies about. */
export class Stage {
  room: Room = 'stube';
  actors: Actor[] = [];
  sheep: { k: string; x: number; y: number; tx: number; t: number; clip: string }[] = [];
  /** Screen y of the floor line the figures stand on, and the visible part of the stage, in game pixels. */
  floor = 200; field = { top: 0, bottom: 300, left: 0, right: 216 };
  /** Screen rows above the top of the room, in game pixels. */
  roof = 0;
  /** Places above the hero where dream sheep float. */
  pen: { x: number; y: number }[] = [];
  aim: Who | null = null; aimAll = false;
  private bits: Bit[] = []; private labels: Label[] = []; private hops: Hop[] = [];
  private motes = Array.from({ length: 16 }, (_, i) => ({ x: (i * 97) % 400, y: (i * 53) % 180, p: i * 1.7 }));
  private clock = 0; private quake = 0; private wipe = 0; private fade = 0; private flashAll = 0;
  constructor(readonly r: Renderer) {}

  /** Changes the room behind a short fade. */
  go(room: Room) { if (room !== this.room) this.wipe = 1; this.room = room; }
  clear() { this.actors = []; this.sheep = []; this.pen = []; this.bits = []; this.labels = []; this.hops = []; this.aim = null; this.aimAll = false; }
  actor(who: Who | string) { return this.actors.find((a) => a.who === who && !a.leaving); }

  add(who: Who | string, sheet: string, x: number, y: number, from: 'left' | 'right' | 'pop' | 'none' = 'none', dir = 1): Actor {
    const a = this.r.atlas, size = a.size(a.look(sheet, 'idle', 0).frame);
    const o: Actor = { who, sheet, tx: x, ty: y, x: from === 'left' ? x - 160 : from === 'right' ? x + 160 : x, y, clip: 'idle', t: Math.random() * 2, flash: 0, flashTo: WHITE, shake: 0, squash: from === 'pop' ? 0.2 : 1, vel: 0, alpha: 1, leaving: null, gone: false, lunge: 0, dir, pop: 0, w: size.w, h: size.oy };
    this.actors.push(o);
    return o;
  }
  play(a: Actor, clip: string) { a.clip = clip; a.t = 0; }
  /** Steps forward and strikes. */
  strike(a: Actor) { this.play(a, a.who === 'hero' ? 'hit' : 'act'); a.lunge = 1; }
  leave(a: Actor, how: 'fall' | 'fade' = 'fall') { a.leaving = how; a.t = 0; this.burst('watte', a.x, a.y - a.h * 0.4, 7, 70); this.burst('stern', a.x, a.y - a.h * 0.5, 4, 90); }

  hurt(a: Actor, heavy: number) {
    a.flash = 1; a.flashTo = WHITE; a.shake = Math.min(7, 2.5 + heavy * 5); a.vel -= 3 + heavy * 4;
    if (a.who === 'hero') this.play(a, 'ouch');
    this.quake = Math.max(this.quake, calm() ? 0 : heavy * 5);
  }
  glow(a: Actor, c: string) { a.flash = 0.7; a.flashTo = rgb(c); a.vel += 2.4; }
  shake(n: number) { if (!calm()) this.quake = Math.max(this.quake, n); }
  flash(n = 0.5) { if (!calm()) this.flashAll = Math.max(this.flashAll, n); }

  burst(clip: string, x: number, y: number, n: number, speed = 60, o: Partial<Bit> = {}) {
    for (let i = 0; i < n && this.bits.length < 260; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
      this.bits.push({ clip, x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: 140, life: 0.6 + Math.random() * 0.4, t: Math.random() * 0.1, rot: 0, spin: 0, s: 1, ...o });
    }
  }
  rise(clip: string, a: Actor, n = 6) { for (let i = 0; i < n; i++) this.bits.push({ clip, x: a.x + (Math.random() - 0.5) * a.w * 0.8, y: a.y - Math.random() * a.h * 0.5, vx: (Math.random() - 0.5) * 12, vy: -28 - Math.random() * 30, g: 0, life: 0.7 + Math.random() * 0.4, t: -i * 0.05, rot: 0, spin: 0, s: 1 }); }
  bang(x: number, y: number, s = 1) { this.bits.push({ clip: 'bums', x, y, vx: 0, vy: 0, g: 0, life: 0.2, t: 0, rot: Math.random() * 6, spin: 0, s, still: true }); }
  swing(x: number, y: number, s = 1) { this.bits.push({ clip: 'schwung', x, y, vx: 0, vy: 0, g: 0, life: 0.2, t: 0, rot: 0, spin: 0, s, still: true }); }
  /** A bit that flies from one point to another. */
  throw(clip: string, x0: number, y0: number, x1: number, y1: number, life = 0.25) { const g = 220; this.bits.push({ clip, x: x0, y: y0, vx: (x1 - x0) / life, vy: (y1 - y0) / life - (g * life) / 2, g, life, t: 0, rot: 0, spin: 9, s: 1 }); }
  label(text: string, x: number, y: number, color: string, scale = 1, life = 0.95) {
    // Numbers that land on each other step aside.
    const near = this.labels.filter((l) => l.t < 0.35 && Math.abs(l.x - x) < 22 && Math.abs(l.y - y) < 26).length;
    this.labels.push({ text, x: x + (near % 2 ? 11 : near ? -11 : 0), y: y - near * 9, t: 0, color: rgb(color), scale, life, vx: near % 2 ? 9 : near ? -9 : 0 });
  }
  hop(kind: string, x0: number, y0: number, x1: number, y1: number) { this.hops.push({ sheet: `schaf-${kind}`, x0, y0, x1, y1, t: 0, life: 0.42, h: 46 }); }
  setSheep(kinds: string[]) {
    const old = [...this.sheep];
    this.sheep = kinds.map((k, i) => { const p = this.pen[i] ?? { x: 0, y: 0 }, j = old.findIndex((o) => o.k === k), was = j < 0 ? null : old.splice(j, 1)[0]; return was ? { ...was, tx: p.x, y: p.y } : { k, x: p.x, y: p.y, tx: p.x, t: 0, clip: 'baa' }; });
  }
  baa(i: number) { const s = this.sheep[i]; if (s) { s.clip = 'baa'; s.t = 0; } }

  update(dt: number) {
    this.clock += dt;
    this.quake = Math.max(0, this.quake - dt * 22); this.wipe = Math.max(0, this.wipe - dt * 2.6); this.flashAll = Math.max(0, this.flashAll - dt * 3.5);
    for (const a of this.actors) {
      a.t += dt; a.flash = Math.max(0, a.flash - dt * 5); a.shake = Math.max(0, a.shake - dt * 24); a.lunge = Math.max(0, a.lunge - dt * 3.2);
      a.x = damp(a.x, a.tx, 7, dt); a.y = damp(a.y, a.ty, 7, dt);
      a.vel += (1 - a.squash) * 420 * dt; a.vel *= Math.exp(-11 * dt); a.squash = Math.max(0.5, Math.min(1.5, a.squash + a.vel * dt * 2.2));
      if (a.leaving) { a.alpha = Math.max(0, 1 - Math.max(0, a.t - 0.12) * 2.6); if (a.alpha <= 0) a.gone = true; }
      else if (a.clip !== 'idle' && a.clip !== 'win' && a.clip !== 'down' && a.clip !== 'zu' && a.clip !== 'auf' && a.t > this.r.atlas.duration(a.sheet, a.clip)) this.play(a, 'idle');
    }
    this.actors = this.actors.filter((a) => !a.gone);
    for (const s of this.sheep) { s.t += dt; s.x = damp(s.x, s.tx, 9, dt); if (s.clip === 'baa' && s.t > 0.36) { s.clip = 'idle'; s.t = 0; } }
    for (const b of this.bits) { b.t += dt; if (b.t < 0) continue; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt; if (!b.still) b.vx *= Math.exp(-1.2 * dt); }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const l of this.labels) l.t += dt;
    this.labels = this.labels.filter((l) => l.t < l.life);
    for (const h of this.hops) { h.t += dt; if (h.t >= h.life) { this.bang(h.x1, h.y1, 0.8); this.burst('watte', h.x1, h.y1, 3, 40); } }
    this.hops = this.hops.filter((h) => h.t < h.life);
  }

  draw() {
    const { r } = this, m = MOODS[this.room], W = r.gl.canvas.width, H = r.gl.canvas.height, at = r.atlas, k = this.clock;
    const q = this.quake > 0.2 ? this.quake : 0, cx = q ? Math.sin(k * 71) * q : 0, cy = q ? Math.cos(k * 57) * q * 0.6 : 0;
    r.begin(cx, cy);
    const mid = Math.round((this.field.left + this.field.right) / 2), F = Math.round(this.floor), f = at.look(`raum-${this.room}`, 'idle', 0).frame, size = at.size(f);
    this.roof = Math.max(0, F - size.oy);
    r.sprite(f, mid, F);
    // Wide screens see the room go on, mirrored.
    if (mid - size.ox > 0) r.sprite(f, mid - size.w + 1, F, { flip: true });
    if (mid + size.w - size.ox < W) r.sprite(f, mid + size.w - 1, F, { flip: true });
    for (const l of m.lamps) r.light(mid + l.x, F + l.y, l.r, l.c, l.p * (1 + (l.flicker ?? 0) * Math.sin(k * 9 + Math.sin(k * 5) * 3)), l.h);
    const shadow: Rgb = [0.09, 0.05, 0.16];
    for (const a of this.actors) if (a.sheet !== 'schatten') r.disc(a.x, a.y + 1, a.w * 0.36 * (a.leaving ? a.alpha : 1), Math.max(3, a.w * 0.09), shadow, 0.34 * a.alpha);
    this.pen.forEach((p, i) => r.sprite(at.look('kram', 'watte', 0).frame, p.x, p.y + 1 + Math.sin(k * 1.6 + i) * 1.4, { sx: 1.5, sy: 1.1, alpha: i < this.sheep.length ? 0.95 : 0.4, glow: 0.4 }));

    const list: { y: number; run(): void }[] = this.actors.map((a) => ({ y: a.y, run: () => {
      const { frame } = at.look(a.sheet, a.clip, a.t), jab = a.lunge > 0 ? Math.sin(a.lunge * Math.PI) * 13 * a.dir : 0;
      const x = a.x + jab + (a.shake ? Math.sin(a.t * 60) * a.shake * 0.5 : 0), lift = a.leaving === 'fall' ? -Math.sin(Math.min(1, a.t * 2.4) * Math.PI) * 14 : 0;
      r.sprite(frame, x, a.y + lift, { sy: a.squash, sx: 1 / Math.sqrt(a.squash), alpha: a.alpha, flash: a.flash * 0.8, tint: a.flash > 0.02 ? a.flashTo : WHITE, rot: a.leaving === 'fall' ? a.t * 1.6 * -a.dir : 0 });
      const g = GLOWS[a.sheet];
      if (g && !a.leaving) r.light(a.x, a.y + g[0], g[1], g[2], g[3] * (0.92 + 0.08 * Math.sin(k * 11 + a.x)));
    } }));
    for (const s of this.sheep) list.push({ y: s.y - 1, run: () => r.sprite(at.look(`schaf-${s.k}`, s.clip, s.t).frame, s.x, s.y + Math.sin(k * 1.6 + this.sheep.indexOf(s)) * 1.4) });
    list.sort((a, b) => a.y - b.y).forEach((x) => x.run());
    for (const a of this.actors) if (!a.leaving) r.light(a.x, a.y - a.h * 0.7, 62, m.key, 0.34, 0.8);

    // Dust in the lamplight.
    for (const d of this.motes) { const x = mid - 200 + ((d.x + k * 5 + Math.sin(k * 0.4 + d.p) * 14) % 400), y = F - 190 + ((d.y + k * 3.2) % 190); r.disc(x, y, 0.7, 0.7, m.dust, 0.35 + 0.3 * Math.sin(k * 1.3 + d.p)); }

    r.onTop(() => {
      const mark = (a: Actor) => { const p = Math.sin(k * 7) * 1.5, w = a.w * 0.42 + 5 + p, h = 5 + p * 0.4; r.ring(a.x, a.y + 1, w, h, rgb('#ffe07a'), 0.95, 2); };
      for (const a of this.actors) if (typeof a.who === 'number' && !a.leaving && (this.aimAll || this.aim === a.who)) mark(a);
      for (const h of this.hops) { const t = h.t / h.life, x = h.x0 + (h.x1 - h.x0) * t, y = h.y0 + (h.y1 - h.y0) * t - Math.sin(t * Math.PI) * h.h; r.sprite(at.look(h.sheet, 'baa', 0.1).frame, x, y, { rot: t * 2.2 }); }
      for (const b of this.bits) {
        if (b.t < 0) continue;
        const left = 1 - b.t / b.life, fr = b.still ? at.look('kram', b.clip, (b.t / b.life) * 0.29).frame : at.look('kram', b.clip, b.t + b.x * 0.01).frame;
        r.sprite(fr, b.x, b.y, { rot: b.rot, sx: b.s, sy: b.s, alpha: b.still ? 1 : Math.min(1, left * 3) });
      }
      for (const l of this.labels) { const t = l.t / l.life, up = ease.out(Math.min(1, l.t * 2.4)) * 22, big = l.t < 0.09 ? l.scale + 1 : l.scale; r.text(l.text, l.x + l.vx * l.t * 2, l.y - up, { color: l.color, scale: big, alpha: t > 0.7 ? (1 - t) / 0.3 : 1 }); }
      if (this.flashAll > 0.01) r.rectAt(0, 0, W, H, WHITE, this.flashAll * 0.55);
    });
    this.fade = this.wipe > 0 ? Math.min(1, this.wipe * 1.6) : 0;
    r.end({ ambient: m.ambient, haze: m.haze, clear: m.clear, vignette: 0.42, fade: this.fade, fadeTo: m.clear });
  }
}
