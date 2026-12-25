import { clamp, ease, rgb, type Atlas, type Renderer, type Rgb, type Touch, type Viewport } from '@kit';
import { DIG, type Dig, type Goal } from '../sim/dig';
import { TREASURES, zoneAt } from '../sim/data';
import type { SfxName } from '../sound';
import { CREAM, GOLD, box } from './bubble';
import { Field } from './field';
import { FIRE, PARTY, type Fx } from './fx';
import { paint, type Stone } from './paint';
import { menu } from './scale';

export interface MineHost {
  r: Renderer; atlas: Atlas; view: Viewport; fx: Fx;
  sound(name: SfxName, semi?: number): void;
  haptic(kind: 'tick' | 'bump' | 'thud' | 'cheer'): void;
  /** Something changed that belongs into the save and the buttons. */
  moved(): void;
  toast(text: string): void;
  /** Everything lies free. */
  solved(): void;
  /** The light is out and nothing goes together any more. */
  over(): void;
}
const DARK = rgb('#140d22'), RED = rgb('#ff8a7a'), WHITE = rgb('#fff6e0'), RAIL = rgb('#8a7f9a'), SLEEPER = rgb('#5a3a3e');
interface Zone { stone: Stone; tint: Rgb; ambient: Rgb; prop: string; glow: Rgb }
const ZONE: Zone[] = [
  { stone: { wall: ['#4a3b45', '#544347', '#5c4a4b'], gap: '#372b38', soil: [['#8f6d5c', '#9c7a66', '#7a5b50'], ['#84634f', '#917060', '#705347']] }, tint: [1, 0.93, 0.86], ambient: [0.84, 0.76, 0.8], prop: 'm-riesenpilz-0', glow: [0.8, 0.7, 1] },
  { stone: { wall: ['#5c4138', '#694b3d', '#745541'], gap: '#422e30', soil: [['#a87f4e', '#b58d5a', '#8f6a42'], ['#9b7347', '#aa8151', '#85613c']] }, tint: [1, 0.9, 0.74], ambient: [0.88, 0.76, 0.66], prop: 'm-hort-0', glow: [1, 0.8, 0.4] },
  { stone: { wall: ['#2f3f68', '#394d7a', '#465f8e'], gap: '#243052', soil: [['#5e7bab', '#6a89b8', '#4e6996'], ['#5672a2', '#6280b0', '#48628e']] }, tint: [0.86, 1, 1.14], ambient: [0.7, 0.8, 0.98], prop: 'm-kristalle-0', glow: [0.55, 0.85, 1] },
  { stone: { wall: ['#6a4668', '#7b5276', '#8e6085'], gap: '#4e3452', soil: [['#b27e9b', '#c08ba7', '#9b6b88'], ['#a6738f', '#b5809c', '#8f617d']] }, tint: [1.08, 0.94, 1], ambient: [0.92, 0.78, 0.88], prop: 'm-wolkenbett-1', glow: [1, 0.75, 0.85] },
  { stone: { wall: ['#2a2146', '#332953', '#3f3364'], gap: '#1c1532', soil: [['#5a4a86', '#665594', '#4b3d73'], ['#524280', '#5e4d8c', '#45376b']] }, tint: [0.84, 0.84, 1.05], ambient: [0.62, 0.58, 0.88], prop: 'm-planeten-0', glow: [0.7, 0.6, 1] },
];

/** One dig in Grandmother's mine: the board, the cart with the finds and a dragon with a lamp. */
export class MineView {
  readonly field: Field;
  time = 0;
  private l = { W: 0, H: 0, wide: false, floor: 0, hort: [0, 0], cart: [0, 0], next: [0, 0], lamp: [0, 0], prop: null as [number, number] | null, free: 0, top: 0 };
  private carry: { touch: Touch; far: boolean } | null = null;
  private mood: 'idle' | 'happy' | 'blow' | 'eat' = 'idle'; private moodT = 9; private roll = 0; private away = new Set<Goal>(); private ended = false; private pulse = 0;
  /** Seconds without a touch. */
  still = 0;
  constructor(private o: MineHost, readonly dig: Dig) {
    this.field = new Field(dig.board, {
      fx: o.fx, look: (s) => this.look(s), sound: (n, p) => o.sound(n, n === 'legte' ? (p! - 2) * 2 : n === 'glut' ? p! * 3 : 0), haptic: o.haptic, tap: () => { o.sound('tap'); },
      act: (a, b) => this.act(a, b), give: (i, x, y) => this.give(i, x, y),
    });
    this.field.tint = this.zone.tint;
    for (const g of dig.s.goals) if (g.up) this.away.add(g);
    if (dig.solved) this.finish(0.6);
  }
  get depth() { return this.dig.s.depth; }
  private get zone() { return ZONE[zoneAt(this.depth)]; }
  private look(sheet: string, clip = 'idle', t = this.time) { return this.o.atlas.look(sheet, clip, t).frame; }

  layout() {
    const { view } = this.o, W = view.width, H = view.height, s = view.safe, wide = W > H * 1.15, px = menu.zoom / view.css, l = this.l;
    l.W = W; l.H = H; l.wide = wide;
    if (wide) {
      const c = Math.min(38, Math.floor((H - 10 - s.top - s.bottom) / DIG)), b = c * DIG, x = Math.floor((W - b) / 2), y = Math.floor((H - b) / 2), left = Math.floor((x + s.left) / 2), right = Math.floor(x + b + (W - s.right - x - b) / 2);
      this.field.layout(x, y, c); l.floor = Math.floor(H * 0.5) + 12;
      l.hort = [left, H - s.bottom - 10]; l.cart = [right, l.floor]; l.next = [right, l.floor - 58]; l.lamp = [right, l.floor + 14]; l.prop = null; l.free = 0;

      this.o.r.setImage('stollen', paint(W, H, { x, y, w: DIG, h: DIG, c }, false, this.zone.stone));
    } else {
      const top = s.top + Math.ceil(66 * px), bottom = s.bottom + Math.ceil(66 * px), c = Math.min(44, Math.floor((W - 6) / DIG), Math.floor((H - top - bottom - 78) / DIG)), b = c * DIG, x = Math.floor((W - b) / 2), spare = H - top - bottom - b - 8, scene = Math.min(150, spare), y = top + scene + Math.floor((spare - scene) / 2) + 3, half = Math.min(W / 2, 140), mid = W / 2;
      this.field.layout(x, y, c); l.floor = y - 9;
      l.hort = [Math.round(mid - half + 34), l.floor]; l.cart = [Math.round(mid + half - 38), l.floor - 2]; const high = scene > 118 ? 44 : 0; l.next = [Math.round(mid + 2), l.floor - 18 - high]; l.lamp = [Math.round(mid + 2), l.floor - 46 - high]; l.prop = high ? [Math.round(mid), l.floor] : null; l.top = top; l.free = l.floor - 74 - high - top;
      this.o.r.setImage('stollen', paint(W, H, { x, y, w: DIG, h: DIG, c }, false, this.zone.stone));
    }
  }

  /* ------------------------------------------------ what the player does */
  private act(a: number, b: number) {
    const { dig } = this, it = dig.board.cells[a]!, other = dig.board.cells[b], web = !!other?.web, from = this.field.mid(b), res = dig.move(a, b);
    if (!res) { this.o.toast(web ? 'Das hängt im Netz. Leg etwas Gleiches drauf, dann ist es frei.' : dig.board.rubble[b] === 9 ? 'Fels! Den sprengt nur eine Glut mit drei Gliedern.' : 'Hier liegt Geröll. Leg daneben etwas zusammen.'); return false; }
    if (!res.merge) { this.o.sound('legen'); this.o.moved(); return true; }
    this.played(res.merge, b, other?.k ?? it.k, web, from);
    return true;
  }
  private played(m: NonNullable<ReturnType<Dig['put']>>['merge'] & object, at: number, k: Parameters<Field['play']>[1], web: boolean, from: [number, number]) {
    const wait = this.field.play(m, k, from);
    if (web) this.field.freed(at);
    if (m.steps.length) { const [x, y] = this.field.mid(at), [hx, hy] = this.l.hort; this.feel('blow'); this.o.sound('fauch'); this.o.fx.breath(hx + 12, hy - 27, x, y); }
    if (m.steps.length > 1) this.field.later(wait, () => { this.pulse = 0.35; this.o.sound('bruch', -5); });
    this.flush(wait);
  }
  private give(i: number, x: number, y: number) {
    const [hx, hy] = this.l.hort, it = this.dig.board.cells[i]!;
    if (Math.hypot(hx - x, hy - 30 - y) > 46 || !this.dig.drop(i)) return false;
    this.feel('eat'); this.o.sound('hort'); this.o.fx.fly(`g-${it.k}-${it.l}`, x, y, hx, hy - 20, { time: 0.35 }); this.flush(0.2);
    return true;
  }
  /** The next find out of the cart. Without a cell it lands near the last spot. */
  put(at?: number) {
    const { dig, o } = this, item = dig.next(), web = at !== undefined && !!dig.board.cells[at]?.web, other = at !== undefined ? dig.board.cells[at] : null, [cx, cy] = this.l.cart;
    if (dig.solved) return false;
    if (dig.s.left <= 0) { o.sound('nein'); o.toast('Das Licht ist aus. Leg zusammen, was noch geht.'); return false; }
    const got = dig.put(at);
    if (!got) { o.sound('nein'); o.toast(at === undefined ? 'Kein Platz mehr. Zieh etwas auf Hortensia, sie räumt es weg.' : dig.board.rubble[at] ? 'Da liegt noch Geröll.' : 'Das passt hier nicht drauf.'); return false; }
    this.roll = 0.3; o.sound('truhe'); o.haptic('tick');
    if (got.merge) this.played(got.merge, got.at, other!.k, web, this.field.mid(got.at));
    else { this.field.appear(got.at, at === undefined ? [cx, cy - 28] : null); o.sound('fund', item.l * 2); this.flush(0.2); }
    return true;
  }
  private feel(m: typeof this.mood) { this.mood = m; this.moodT = 0; }
  private flush(wait: number) {
    const { dig, o } = this, [hx, hy] = this.l.hort, [lx, ly] = this.l.lamp;
    for (const e of dig.take()) {
      if (e.t === 'land') this.field.appear(e.at, null, wait);
      else if (e.t === 'goal') this.field.later(wait + 0.15, () => this.lift(e.goal));
      else { const [x, y] = this.field.mid(e.at); this.field.later(wait, () => {
        if (e.t === 'licht') { o.fx.fly('z-licht', x, y + 8, lx, ly + 6, { time: 0.6, done: () => { o.sound('gluecksfund'); o.fx.burst(lx, ly, 14, [FIRE[0], FIRE[1]], 50); } }); o.fx.say(`+${e.n} Funde`, x, y - 12, GOLD); }
        else { for (let i = 0; i < 4; i++) o.fx.fly('m-taler-1', x + (Math.random() - 0.5) * 16, y, hx, hy - 20, { wait: i * 0.07, time: 0.5, done: () => o.sound('taler') }); o.fx.say(`+${e.n}`, x, y - 12, GOLD); }
      }); }
    }
    o.moved();
    if (dig.solved) this.finish(wait + 1.5); else if (dig.over && !this.ended) this.field.later(wait + 0.9, () => { if (dig.over) o.over(); });
  }
  private lift(g: Goal) {
    const { o } = this, [x, y] = this.centre(g), [hx, hy] = this.l.hort;
    this.away.add(g); o.sound('danke'); o.haptic('cheer'); this.feel('happy');
    o.fx.burst(x, y, 30, [WHITE, ...PARTY], 90, { life: 0.9 }); o.fx.wave(x, y, 44, GOLD, 0.5);
    o.fx.fly(`a-${g.id}`, x, y + g.h * this.field.c * 0.4, hx + 4, hy - 34, { time: 0.9, bend: 46, done: () => { o.fx.burst(hx, hy - 34, 16, PARTY, 60); } });
    o.moved();
  }
  private finish(wait: number) { if (this.ended) return; this.ended = true; this.field.later(wait, () => { this.o.sound('fest'); this.o.haptic('cheer'); this.o.solved(); }); }
  private centre(g: Goal): [number, number] { const f = this.field; return [f.x + (g.x + g.w / 2) * f.c, f.y + (g.y + g.h / 2) * f.c]; }
  /** Light was bought. */
  lit() { const [x, y] = this.l.lamp; this.o.fx.burst(x, y, 24, [FIRE[0], FIRE[1], WHITE], 70); this.o.sound('gluecksfund'); this.o.moved(); }

  /* ------------------------------------------------ fingers */
  down(t: Touch) {
    this.still = 0;
    const [cx, cy] = this.l.cart;
    if (!this.carry && Math.abs(t.x - cx) < 36 && t.y > cy - 58 && t.y < cy + 12) {
      if (this.dig.s.left <= 0) { this.put(); return; }
      t.owner = this; this.carry = { touch: t, far: false }; this.o.haptic('tick'); return;
    }
    this.field.down(t);
  }
  move(t: Touch) {
    const c = this.carry;
    if (c?.touch !== t) { this.field.move(t); return; }
    if (!c.far && Math.hypot(t.x - t.startX, t.y - t.startY) > 6) { c.far = true; this.field.sel = -1; this.o.sound('nehmen'); }
    if (c.far) this.field.cargo = { item: this.dig.next(), x: t.x, y: t.y };
  }
  up(t: Touch) {
    this.still = 0; const c = this.carry;
    if (c?.touch !== t) { this.field.up(t); return; }
    this.carry = null; this.field.cargo = null;
    if (!c.far) { this.put(); return; }
    const at = this.field.at(t.x, t.y);
    if (at >= 0) this.put(at);
  }
  cancel() { this.carry = null; this.field.cancel(); }

  update(dt: number) {
    this.time += dt; this.still += dt; this.moodT += dt; this.roll = Math.max(0, this.roll - dt); this.pulse = Math.max(0, this.pulse - dt);
    this.field.update(dt); this.o.fx.update(dt);
    if (this.moodT > (this.mood === 'blow' ? 0.7 : 1.3)) this.mood = 'idle';
    this.field.hint = this.still > 9 && !this.field.busy ? this.field.hint ?? this.dig.board.pair() : null;
  }
  /** Empty wall between the head and the figures, in game pixels. */
  get free() { return this.l.free; }
  get top() { return this.l.top; }
  cartAt(): [number, number] { return [this.l.cart[0], this.l.cart[1] - 28]; }

  /** Treasures under the rubble: a rim of glitter says where, the shape shows bit by bit. */
  private treasures(r: Renderer) {
    const f = this.field, { c } = f, blink = 0.5 + 0.5 * Math.sin(this.time * 2.4);
    for (const g of this.dig.s.goals) {
      if (this.away.has(g)) continue;
      const [x, y] = this.centre(g), s = this.look(`a-${g.id}`), z = r.atlas.size(s);
      r.rectAt(f.x + g.x * c, f.y + g.y * c, g.w * c, g.h * c, DARK, 0.3);
      r.spriteAt(s, Math.round(x + z.ox - z.w / 2), Math.round(y + z.oy - z.h / 2));
    }
    for (let i = 0; i < DIG * DIG; i++) if (f.cover(i)) { const [x, y] = f.mid(i); r.rectAt(x - c / 2, y - c / 2, c, c, this.soil, 1); }
    for (const g of this.dig.s.goals) {
      if (this.away.has(g)) continue;
      const x0 = f.x + g.x * c, y0 = f.y + g.y * c, w = g.w * c, h = g.h * c, a = 0.45 + 0.4 * blink, n = 7;
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) { r.rectAt(sx > 0 ? x : x - n, sy > 0 ? y : y - 2, n, 2, GOLD, a); r.rectAt(sx > 0 ? x : x - 2, sy > 0 ? y : y - n, 2, n, GOLD, a); }
      if (Math.random() < 0.05) this.o.fx.ember(x0 + Math.random() * w, y0 + Math.random() * h, GOLD, 8);
    }
  }
  private get soil() { return rgb(this.zone.stone.gap); }

  render(r: Renderer, shade = 0) {
    const l = this.l, { s } = this.dig, z = this.zone, f = this.field, [hx, hy] = l.hort, [cx, cy] = l.cart, jolt = this.pulse > 0 ? Math.round(Math.sin(this.pulse * 70) * 3 * this.pulse / 0.35) : 0, low = s.left <= 3 && !this.dig.solved;
    r.begin(0, 0);
    r.imageAt('stollen', 0, 0, l.W, l.H, jolt, 0);
    const edge = l.wide ? 0 : f.y - 8;
    if (!l.wide) { r.rectAt(0, edge - 5, l.W, 5, SLEEPER); r.rectAt(0, edge, l.W, 3, DARK, 0.6); r.rectAt(Math.round(l.W / 2 - 6), edge - 7, l.W, 2, RAIL); }
    else { r.rectAt(cx - 46, cy, 92, 2, RAIL); r.rectAt(cx - 46, cy + 2, 92, 5, SLEEPER); r.rectAt(0, hy, f.x - 6, 6, SLEEPER); }
    if (l.prop) { const p = this.look(z.prop); r.spriteAt(p, l.prop[0], edge - 6); r.light(l.prop[0], edge - 26, 60, z.glow, 0.7, 0.8); }
    r.disc(hx, hy, 17, 5, DARK, 0.45);
    r.spriteAt(this.look('hort-lampe', this.mood, this.mood === 'idle' ? this.time : this.moodT), hx, hy);
    r.light(hx + 6, hy - 44, 120, [1, 0.86, 0.6], 1.15 + 0.05 * Math.sin(this.time * 7), 0.9);
    const shake = this.roll > 0 ? Math.round(Math.sin(this.roll * 50) * 1.5) : 0;
    r.spriteAt(this.look('lore'), cx + shake, cy);
    r.light(cx, cy - 26, 80, [1, 0.8, 0.5], low ? 0.5 + 0.2 * Math.sin(this.time * 9) : 0.95, 0.9);
    r.light(f.x + f.w / 2, f.y + f.h / 2, f.w * 0.9, z.glow, 0.5, 1); f.lights(r);
    r.onTop(() => {
      this.treasures(r);
      // The next find sits in the cart, the ones after it wait in a row.
      const carried = !!f.cargo, show = (sheet: string, x: number, y: number, k = 1) => { const q = this.look(sheet), o = r.atlas.size(q); r.spriteAt(q, Math.round(x + (o.ox - o.w / 2) * k), Math.round(y + (o.oy - o.h / 2) * k), { sx: k, sy: k }); };
      const left = s.left - (carried ? 1 : 0), first = this.dig.next(carried ? 1 : 0), row = Math.min(3, left - 1);
      if (left > 0) show(`g-${first.k}-${first.l}`, cx + shake, cy - 34 + Math.round(Math.sin(this.time * 2.5) * 1.5), this.roll > 0 ? ease.back(clamp(1 - this.roll / 0.3)) : 1);
      if (row > 0) { const [nx, ny] = l.next, w = row * 19 + 5; box(r, nx - w / 2, ny - 11, w, 22, CREAM); for (let i = 0; i < row; i++) { const n = this.dig.next(i + 1 + (carried ? 1 : 0)); show(`m-${n.k}-${n.l}`, nx + (((l.wide ? i : row - 1 - i) - (row - 1) / 2) * 19), ny); } }
      const [lx, ly] = l.lamp, beat = low ? 1 + 0.12 * Math.sin(this.time * 8) : 1; half = r.measure(String(left)); show('z-licht', lx - half - 5, ly, beat); r.text(String(left), lx + 8, ly + 1, { color: low ? RED : CREAM, scale: 2, screen: true });
      f.draw(r); this.o.fx.draw(r, this.time);
      if (f.drag?.far && f.drag.from >= 0) r.ring(hx, hy - 28, 26, 26, WHITE, 0.35 + 0.2 * Math.sin(this.time * 6), 2);
      if (shade) r.rectAt(0, 0, l.W, l.H, DARK, shade);
    });
    r.end({ ambient: z.ambient, vignette: 0.32 });
  }
}
export const goalsOf = (d: Dig) => d.s.goals.map((g) => ({ id: g.id, name: TREASURES[g.id].name, up: !!g.up }));
