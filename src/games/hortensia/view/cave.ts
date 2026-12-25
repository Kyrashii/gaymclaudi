import { clamp, ease, rgb, type Atlas, type Renderer, type Touch, type Viewport } from '@kit';
import type { Event, Game } from '../sim/game';
import { SIZE } from '../sim/game';
import { CHAIN, CHESTS, TALER, type Kind } from '../sim/data';
import type { SfxName } from '../sound';
import { CREAM, GOLD, INK, LEAF, MINT, badge, box, bubble } from './bubble';
import { Field, TONE } from './field';
import { FIRE, PARTY, type Fx } from './fx';
import { menu } from './scale';
import { paint } from './paint';
import { ambientNow } from './light';
import { Weather, dress, outsideNow } from './outside';

export interface CaveHost {
  r: Renderer; atlas: Atlas; view: Viewport; fx: Fx; game: Game;
  sound(name: SfxName, semi?: number): void;
  haptic(kind: 'tick' | 'bump' | 'thud' | 'cheer'): void;
  /** Something changed that has to be written and shown in the bars. */
  changed(): void;
  /** Things the rules report that belong into the menus. */
  tell(e: Event): void;
  wish(i: number): void;
  select(i: number): void;
  sold(n: number, k: Kind, l: number): void;
  hatched(dragon: string, first: boolean): void;
  toast(text: string): void;
  /** The picture of the gate as it was painted: a summer day. */
  gate: ImageData;
  hatOf(): string;
}
interface Layout {
  W: number; H: number; wide: boolean; /** Little room above the board. */ tight: boolean;
  scene: { x: number; y: number; w: number; h: number }; floor: number;
  hort: { x: number; y: number }; guests: { x: number; y: number }[]; chests: { x: number; y: number }[];
  /** Middle of the money on the screen, where coins fly to. */
  purse: [number, number];
}
interface Guest { who: string; t: number; gone: number; happy: number }
type Mood = 'idle' | 'happy' | 'eat' | 'blow' | 'sleep';
const DARK = rgb('#1c1230'), PLANK = rgb('#96644f'), PLANK2 = rgb('#5a3a3e'), DIM = rgb('#6a6080'), WHITE = rgb('#ffffff');
/** Lanterns in the picture of the gate. */
const LAMPS: [number, number][] = [[51, 64], [88, 92], [136, 70]];

/** The cave entrance: visitors, the hoard, the board and the chests. */
export class Cave {
  readonly field: Field;
  l!: Layout;
  time = 0;
  /** Seconds without a touch. */
  still = 0;
  /** What the coach points at. */
  hand: { from: [number, number]; to?: [number, number] } | null = null;
  private guests: (Guest | null)[] = [null, null, null];
  private leaving: (Guest & { slot: number })[] = [];
  private mood: Mood = 'idle'; private moodT = 9; private open = CHESTS.map(() => 0); private hold: { touch: Touch; chest: number; next: number } | null = null; private press: { touch: Touch; what: 'guest' | 'hort'; i: number } | null = null;
  private gulp = 0;

  constructor(private o: CaveHost) {
    this.field = new Field(o.game.board, {
      fx: o.fx, look: (s) => this.look(s), sound: (n, p) => o.sound(n, n === 'legte' ? (p! - 2) * 2 : n === 'glut' ? p! * 3 : 0), haptic: o.haptic,
      quick: true, act: (a, b) => this.act(a, b), tap: (i) => this.tap(i), give: (i, x, y) => this.give(i, x, y),
    });
    this.guests = o.game.s.wishes.map((w) => w && { who: w.who, t: 9, gone: 0, happy: 0 });
  }
  private weather: Weather | null = null; private outside = ''; private checked = -99;
  /** Follows the seasons and the time of day, also when the game stays open for hours. */
  private window() {
    if (this.time - this.checked < 20 && this.weather) return;
    this.checked = this.time; const { season, phase } = outsideNow(), key = season + phase;
    if (key === this.outside) return;
    this.outside = key; this.weather = new Weather(season, phase); this.o.r.setImage('tor', dress(this.o.gate, season, phase));
  }
  private look(sheet: string, clip = 'idle', t = this.time) { return this.o.atlas.look(sheet, clip, t).frame; }

  layout() {
    const { view } = this.o, W = view.width, H = view.height, s = view.safe, wide = W > H * 1.15, px = menu.zoom / view.css;
    this.o.r.setImage('wand', paint(W, 160, { x: 0, y: 0, w: 0, h: 0, c: 0 }, true));
    if (wide) {
      const c = Math.min(38, Math.floor((H - 8 - s.bottom - s.top) / SIZE), Math.floor((W - s.left - s.right - 184) / SIZE)), b = c * SIZE, room = W - b - s.left - s.right, left = Math.min(150, Math.max(92, Math.floor(room * 0.53))), rest = room - left, x0 = s.left + Math.max(0, Math.floor((rest - 130) / 3)), bx = x0 + left + 3, by = Math.floor((H - b) / 2);
      const top = 20 + s.top, hort = 58, row = Math.min(62, Math.floor((H - top - hort - s.bottom) / 3)), rx = bx + b, rw = W - s.right - rx, nav = Math.ceil(98 * px) + s.bottom, y0 = Math.ceil(54 / view.css) + s.top, ch = Math.min(48, Math.floor((H - nav - y0) / 3));
      this.l = { W, H, wide, tight: false, scene: { x: 0, y: 0, w: bx - 4, h: H }, floor: H - s.bottom - 7, hort: { x: x0 + left / 2 - 4, y: H - s.bottom - 7 }, guests: [0, 1, 2].map((i) => ({ x: x0 + 22, y: top + row * (i + 1) - 3 })), chests: CHESTS.map((_, i) => ({ x: Math.round(rx + rw * (i === 4 ? 0.5 : i % 2 ? 0.74 : 0.26)), y: y0 + ch * Math.floor(i / 2) + ch - 7 })), purse: [x0 + 12, s.top + 10] };
      this.field.layout(bx, by, c);
      this.o.r.setImage('grund', paint(W, H, { x: bx, y: by, w: SIZE, h: SIZE, c }));
    } else {
      const tight = H - s.top - s.bottom < 400, nav = Math.ceil((tight ? 52 : 60) * px) + s.bottom, dock = tight ? 40 : 44, c = Math.min(38, Math.floor((W - 4) / SIZE), Math.floor((H - nav - dock - 8 - 98 - s.top) / SIZE)), b = c * SIZE, bx = Math.floor((W - b) / 2), spare = H - nav - dock - b - 8 - s.top, scene = Math.min(spare, 205), gap = Math.floor((spare - scene) / 2), by = s.top + scene + 4 + gap, floor = s.top + scene - 6, dy = by + b + (tight ? 1 : 5) + Math.floor(gap / 2);
      const mid = W / 2, half = Math.min(mid - 2, 150), x0 = mid - half, step = Math.min(56, (half * 2 - 78) / 3);
      this.l = { W, H, wide, tight, scene: { x: 0, y: 0, w: W, h: s.top + scene }, floor, hort: { x: Math.round(x0 + 40), y: floor }, guests: [0, 1, 2].map((i) => ({ x: Math.round(mid + half - 22 - (2 - i) * step), y: floor + 1 })), chests: CHESTS.map((_, i) => ({ x: Math.round(mid + (i - 2) * Math.min(52, (W - 6) / 5)), y: dy + 33 })), purse: [14, s.top + 12] };
      this.field.layout(bx, by, c);
      this.o.r.setImage('grund', paint(W, H, { x: bx, y: by, w: SIZE, h: SIZE, c, shelf: { x: Math.max(2, bx - 3), y: dy + 34, w: Math.min(W - 4, b + 6), h: 6 } }));
    }
  }

  /* ------------------------------------------------ what the player does */
  private act(a: number, b: number) {
    const { game, fx } = this.o, it = game.board.cells[a]!, other = game.board.cells[b], web = !!other?.web, k = other?.k ?? it.k, from: [number, number] = this.field.mid(b), res = game.move(a, b);
    if (!res) { this.o.toast(web ? 'Das hängt im Netz. Leg etwas Gleiches drauf, dann ist es frei.' : 'Hier liegt Geröll. Leg daneben etwas zusammen.'); return false; }
    let wait = 0;
    if (res.merge) {
      wait = this.field.play(res.merge, k, from);
      if (web) this.field.freed(b);
      if (res.did === 'funke') this.o.sound('fauch');
      if (res.merge.steps.length) this.breathe(b);
    } else if (res.did === 'schere') { this.o.sound('schnipp'); const [x, y] = this.field.mid(b); fx.burst(x, y, 12, TONE[k] ?? PARTY, 50); this.field.appear(a, [x, y]); this.field.appear(b, null); }
    else this.o.sound('legen');
    this.flush(wait);
    return true;
  }
  private breathe(cell: number) { const { x, y } = this.mouth, [tx, ty] = this.field.mid(cell); this.feel('blow'); this.o.sound('fauch'); this.o.fx.breath(x, y, tx, ty); }
  private get mouth() { const h = this.throne; return { x: h.x + 12, y: h.y - 27 }; }
  feel(m: Mood) { this.mood = m; this.moodT = 0; }

  /** Dragged off the board: onto Hortensia or to a visitor. */
  private give(i: number, x: number, y: number) {
    const { game } = this.o, l = this.l, slot = l.guests.findIndex((g) => Math.abs(g.x - x) < 26 && y > g.y - 74 && y < g.y + 8);
    if (slot >= 0 && game.s.wishes[slot]) {
      const w = game.s.wishes[slot]!, it = game.board.cells[i]!;
      if (w.glow) { this.o.toast(`Hier ist Feuer gewünscht: eine Kettenglut mit ${w.glow} Gliedern.`); return false; }
      if (!w.need.some((n) => n.k === it.k && n.l === it.l)) { this.o.toast('Das ist lieb, aber gewünscht war etwas anderes.'); return false; }
      if (!game.ready(slot)) { this.o.toast('Da fehlt noch etwas.'); return false; }
      this.serve(slot); return true;
    }
    if (Math.hypot(l.hort.x - x, l.hort.y - 34 - y) < 46) { this.hoard(i); return true; }
    return false;
  }
  hoard(i: number) {
    const { game, fx } = this.o, it = game.board.cells[i];
    if (!it) return;
    const [x, y] = this.field.mid(i), d = this.field.drag, n = game.hoard(i), t = this.throne;
    if (n === null) { this.o.toast('Das hängt im Netz. Leg etwas Gleiches drauf, dann ist es frei.'); return; }
    this.field.sel = -1; this.feel('eat'); this.o.sound('hort');
    fx.fly(`g-${it.k}-${it.l}`, d ? d.x : x, d ? d.y : y, t.x, t.y - 6, { time: 0.4, done: () => { this.gulp = 0.3; fx.burst(t.x, t.y - 4, 8, TONE[it.k] ?? PARTY, 40); } });
    this.o.sold(n, it.k, it.l);
    this.flush(0.35);
  }
  bringBack() {
    const at = this.o.game.undo();
    if (at < 0) return;
    this.field.appear(at, [this.throne.x, this.throne.y - 20]); this.o.sound('fund'); this.o.changed();
  }
  private tap(i: number) {
    const { game, fx } = this.o, it = game.board.cells[i];
    if (!it) { this.o.select(-1); return; }
    const egg = it.k === 'ei', [x, y] = this.field.mid(i), n = it.k === 'taler' ? TALER[it.l] : 0, use = game.use(i);
    if (!use) { this.o.sound('tap'); this.o.select(this.field.sel); return; }
    this.field.sel = -1; this.o.select(-1);
    if (n) { fx.burst(x, y, 8, [FIRE[1], FIRE[0]], 46); }
    if (use.did === 'kissen') { this.o.sound('gaehn'); this.o.toast('Alle Truhen sind ausgeruht.'); this.l.chests.forEach((c) => fx.burst(c.x, c.y - 14, 8, PARTY, 40)); }
    if (egg && use.did === 'ei') { this.o.sound('knack'); this.o.haptic('cheer'); fx.burst(x, y, 34, [WHITE, ...PARTY], 90, { size: 2 }); this.o.hatched(use.dragon, use.first); }
    this.flush(0);
  }
  /** Gives a visitor everything that was asked for. */
  serve(i: number) {
    const { game, fx } = this.o, done = game.fulfil(i);
    if (!done) return false;
    const g = this.guests[i], to = this.l.guests[i];
    done.wish.need.forEach((n, j) => { const [x, y] = this.field.mid(done.from[j]); fx.fly(`g-${n.k}-${n.l}`, x, y, to.x, to.y - 18, { wait: j * 0.12, time: 0.45, done: () => { fx.burst(to.x, to.y - 20, 12, PARTY, 60); if (!j) { this.o.sound('danke'); this.o.haptic('cheer'); } } }); });
    if (g) { this.guests[i] = null; this.leaving.push({ ...g, happy: 0.001, gone: 0, slot: i }); }
    fx.say(done.wish.fan ? '+2' : '+1', to.x, to.y - 44, rgb('#ff8fb0'), { wait: 0.6 }); fx.fly('z-herz', to.x, to.y - 30, to.x, to.y - 58, { wait: 0.5, time: 0.7, bend: 0 });
    this.feel('happy'); this.field.sel = -1; this.o.select(-1);
    this.flush(0.5, to);
    return true;
  }
  send(i: number) { const g = this.guests[i]; this.o.game.later(i); if (g) { this.guests[i] = null; this.leaving.push({ ...g, slot: i }); } this.o.sound('zu'); this.o.changed(); }

  draw(i: number) {
    const { game, fx } = this.o, c = this.l.chests[i], open = game.chestOpen(i);
    if (!open) { this.o.sound('nein'); const from = Math.min(...CHESTS[i].chains.map((k) => CHAIN[k].from)); this.o.toast(`${CHESTS[i].name}: geht ab ${from} Möbelstücken auf.`); return false; }
    const got = game.draw(i);
    if (!got) { this.o.sound('nein'); this.o.toast(game.board.pair() ? 'Alles voll. Leg etwas zusammen oder gib Hortensia etwas für ihren Hort.' : 'Alles voll. Zieh etwas auf Hortensia, sie hortet es gern.'); return false; }
    this.open[i] = 0.3; this.field.appear(got.at, [c.x, c.y - 16]);
    this.o.sound('truhe'); this.o.sound(got.lucky && got.item.l > 1 ? 'gluecksfund' : 'fund', got.item.l * 2); this.o.haptic('tick');
    fx.burst(c.x, c.y - 18, got.lucky ? 9 : 4, got.lucky ? PARTY : TONE[got.item.k] ?? PARTY, 44);
    this.flush(0.2);
    return true;
  }
  unpack() {
    const at = this.o.game.unpack();
    if (at === null) { this.o.sound('nein'); this.o.toast('Auf dem Brett ist gerade kein Platz.'); return; }
    this.field.appear(at, [this.l.hort.x + 30, this.l.floor - 10]); this.o.sound('fund', 3); this.o.changed();
  }

  /** Plays back what the rules report. */
  flush(wait: number, near?: { x: number; y: number }) {
    const { game, fx } = this.o; let coins = 0;
    for (const e of game.take()) {
      if (e.t === 'land') this.field.appear(e.at, near ? [near.x, near.y - 20] : null, wait);
      else if (e.t === 'taler') {
        const [x, y] = e.at !== undefined ? this.field.mid(e.at) : near ? [near.x, near.y - 20] : [this.throne.x, this.throne.y - 10], [px, py] = this.l.purse;
        fx.say(`+${e.n}`, x, y - 12, GOLD, { wait });
        for (let i = Math.min(6, 1 + Math.floor(e.n / 8)); i > 0; i--) fx.fly('m-taler-1', x + (Math.random() - 0.5) * 16, y, px, py, { wait: wait + coins++ * 0.06, time: 0.5, bend: 20, done: () => this.o.sound('taler') });
      } else if (e.t === 'sack') { const { x, y } = this.l.hort; fx.fly(`g-${e.k}-${e.l}`, near?.x ?? this.l.W / 2, near?.y ?? this.field.y, x + 34, y - 8, { wait }); }
      // News waits until the glow has got there.
      if (wait && (e.t === 'new' || e.t === 'medal')) this.field.later(wait, () => this.o.tell(e)); else this.o.tell(e);
    }
    this.o.changed();
  }

  /* ------------------------------------------------ fingers */
  down(t: Touch) {
    this.still = 0;
    if (t.owner) return;
    const l = this.l, chest = l.chests.findIndex((c) => Math.abs(c.x - t.x) < 20 && t.y > c.y - 34 && t.y < c.y + 12);
    if (chest >= 0) { t.owner = this; this.hold = { touch: t, chest, next: 0.42 }; if (!this.draw(chest)) this.hold = null; return; }
    if (this.field.down(t)) return;
    const g = l.guests.findIndex((s, i) => this.guests[i] && Math.abs(s.x + (l.wide ? 18 : 0) - t.x) < (l.wide ? 42 : 24) && t.y > s.y - (l.wide ? 44 : 74) && t.y < s.y + 6);
    if (g >= 0) { this.press = { touch: t, what: 'guest', i: g }; return; }
    if (Math.hypot(l.hort.x - t.x, this.throne.y - 24 - t.y) < 32) this.press = { touch: t, what: 'hort', i: 0 };
  }
  move(t: Touch) { this.field.move(t); }
  up(t: Touch) {
    this.still = 0; this.field.up(t);
    if (this.hold?.touch === t) this.hold = null;
    const p = this.press;
    if (p?.touch !== t) return;
    this.press = null;
    if (Math.hypot(t.x - t.startX, t.y - t.startY) > 14) return;
    if (p.what === 'hort') { this.o.sound('quiek', -5); this.feel('happy'); this.o.fx.fly('z-herz', this.throne.x, this.throne.y - 40, this.throne.x + 6, this.throne.y - 66, { time: 0.8, bend: 0 }); return; }
    // A thing in hand goes to the visitor, a wish that can be met is met, everything else opens the card.
    if (this.o.game.ready(p.i)) this.serve(p.i); else { this.o.sound('tap'); this.o.wish(p.i); }
  }

  /* ------------------------------------------------ time */
  update(dt: number) {
    const { game } = this.o;
    this.time += dt; this.still += dt; this.moodT += dt; this.gulp = Math.max(0, this.gulp - dt);
    this.open = this.open.map((o) => Math.max(0, o - dt));
    this.field.update(dt); this.o.fx.update(dt);
    if (this.hold && this.hold.touch.age > this.hold.next) { this.hold.next += 0.17; if (!this.draw(this.hold.chest)) this.hold = null; }
    game.s.wishes.forEach((w, i) => { if (w && this.guests[i]?.who !== w.who && !this.leaving.some((x) => x.slot === i)) { this.guests[i] = { who: w.who, t: 0, gone: 0, happy: 0 }; this.o.sound('quiek', -8); this.o.changed(); } });
    for (const g of this.guests) if (g) g.t += dt;
    for (const g of this.leaving) { if (g.happy) g.happy += dt; if (!g.happy || g.happy > 1.3) g.gone += dt; }
    this.leaving = this.leaving.filter((g) => g.gone < 0.6);
    if (this.moodT > (this.mood === 'blow' ? 0.7 : 1.3) && this.mood !== 'idle' && this.mood !== 'sleep') this.mood = 'idle';
    if (this.still > 45 && this.mood === 'idle') this.mood = 'sleep'; else if (this.still < 1 && this.mood === 'sleep') this.mood = 'idle';
    this.field.wanted = new Set(game.s.wishes.flatMap((w) => (w ? game.match(w).filter((x): x is number => x !== null) : [])));
    this.field.hint = this.still > 7 && !this.field.busy ? this.field.hint ?? game.board.pair() : null;
  }

  private get stage() { return clamp(1 + Math.floor(this.o.game.count / 10), 1, 6); }
  /** Where Hortensia sits. */
  private get throne() { const z = this.o.atlas.size(this.look(`hort-${this.stage}`)); return { x: this.l.hort.x, y: this.l.hort.y - Math.round(z.oy * 0.42) }; }

  render(r: Renderer, shade = 0) {
    this.window();
    const l = this.l, { game, fx } = this.o, amb = ambientNow();
    r.begin(0, 0);
    r.imageAt('grund', 0, 0, l.W, l.H, 0, 0);
    // The gate, cut so that its floor meets ours.
    const s = l.scene, gx = l.wide ? 128 : 60 - Math.max(0, Math.floor((l.W - 250) / 2)), gy = 214 - (l.floor - s.y), u = clamp(gx, 0, Math.max(0, 420 - s.w)), v = Math.max(0, gy), w = Math.min(s.w, 420), h = Math.min(s.h - Math.max(0, -gy), 245 - v);
    if (gy < 0) for (let y = -gy - 160; y > -160; y -= 160) r.imageAt('wand', 0, 0, s.w, 160, 0, y);
    r.imageAt('tor', u, v, w, h, s.x + Math.max(0, Math.floor((s.w - 420) / 2)), s.y + Math.max(0, -gy));
    const ox = s.x + Math.max(0, Math.floor((s.w - 420) / 2)) - u, oy = s.y + Math.max(0, -gy) - v;
    this.weather!.each(this.time, (x, y, q, c, a) => { if (x + ox < s.x + s.w - 1) r.rectAt(Math.round(x + ox), Math.round(y + oy), q, q, c, a); });
    r.rectAt(s.x, s.y + s.h, s.w, 2, DARK);
    if (l.wide) { r.rectAt(s.w, 0, 2, l.H, DARK); for (const g of l.guests) { r.rectAt(g.x - 20, g.y - 1, Math.min(84, s.w - g.x + 14), 4, PLANK); r.rectAt(g.x - 20, g.y + 3, Math.min(84, s.w - g.x + 14), 2, PLANK2); } }
    for (const [x, y] of LAMPS) r.light(x - u + s.x, y - v, 66, [1, 0.72, 0.36], amb.lamp * (0.9 + 0.1 * Math.sin(this.time * 3 + x)), 0.7);
    this.field.lights(r);
    // The hoard and its owner.
    const t = this.throne, hat = this.o.hatOf(), sheet = `hort-${hat || 'ohne'}`, press = this.gulp > 0 ? 1 - Math.sin((this.gulp / 0.3) * Math.PI) * 0.12 : 1;
    r.spriteAt(this.look(`hort-${this.stage}`), l.hort.x, l.hort.y, { sy: press, sx: 2 - press });
    r.spriteAt(this.look(sheet, this.mood, this.mood === 'idle' || this.mood === 'sleep' ? this.time : this.moodT), t.x, t.y + Math.round((1 - press) * 20));
    r.light(t.x, t.y - 20, 60, [1, 0.75, 0.5], amb.lamp * 0.8 + (this.mood === 'blow' ? 0.9 : 0), 0.9);
    this.guests.forEach((g, i) => { if (g) this.guest(r, g, i); });
    for (const g of this.leaving) this.guest(r, g, g.slot);

    r.onTop(() => {
      this.guests.forEach((g, i) => { if (g && g.t > 0.55) this.wish(r, g, i); });
      for (const g of this.leaving) if (g.happy > 0.4 && g.gone < 0.1) { const p = l.guests[g.slot]; r.spriteAt(this.look('z-herz'), p.x + 10, p.y - 46 - Math.sin(g.happy * 8) * 2); }
      if (this.mood === 'sleep') r.text('z', t.x + 16 + Math.sin(this.time) * 2, t.y - 44 - ((this.time * 8) % 12), { alpha: 0.8, screen: true });
      this.chests(r);
      const d = this.field.drag;
      if (d?.far && d.from >= 0 && !this.hand) { const it = game.board.cells[d.from]; if (it) { const near = Math.hypot(l.hort.x - d.x, l.hort.y - 34 - d.y) < 46, n = game.worth(it), y = Math.max(l.purse[1] + 18, t.y - 48); badge(r, l.hort.x, y, near ? `+${n}` : 'Horten?', near ? GOLD : CREAM); } }
      this.field.draw(r);
      fx.draw(r, this.time);
      this.point(r);
      if (shade) r.rectAt(0, 0, l.W, l.H, DARK, shade);
    });
    r.end({ ambient: amb.rgb, haze: [0.05, 0.04, 0.03], vignette: 0.18 });
  }

  /** Behind the logo: the same cave, seen from a few steps back. */
  renderTitle(r: Renderer, shade = 0) {
    this.window();
    const { W, H, wide } = this.l, amb = ambientNow(), floor = Math.round(wide ? H * 0.86 : H * 0.6), x0 = wide ? Math.round(W * 0.7 - 247) : Math.max(0, Math.floor((W - 420) / 2)), u = wide ? 0 : clamp(Math.round(60 - (W - 214) / 2), 0, Math.max(0, 420 - W)), top = floor - 214, w = Math.min(420, W - Math.min(0, x0)), t = this.time;
    r.begin(0, 0);
    if (wide && (x0 > 0 || x0 + 420 < W)) for (let y = floor - 5; y > -160; y -= 160) r.imageAt('wand', 0, 0, W, 160, 0, y - 160);
    if (top > 0) { r.imageAt('wand', 0, 0, W, 160, 0, Math.max(0, top - 160)); for (const [x] of LAMPS) r.rectAt(x - u + x0 - 1, 0, 1, top, DARK, 0.8); }
    r.imageAt('tor', u, Math.max(0, -top), w, 245 - Math.max(0, -top), x0, Math.max(0, top));
    this.weather!.each(t, (x, y, q, c, a) => r.rectAt(Math.round(x - u + x0), Math.round(y + top), q, q, c, a));
    for (let y = floor + 31; y < H; y += 26) r.imageAt('tor', u, 218, w, 26, x0, y);
    if (x0 > 0) for (let y = floor - 5; y < H; y += 36) for (const x of [x0 - 420, x0 + 420]) if (x < W) r.imageAt('tor', 0, 209, 420, 36, x, y);
    for (const [x, y] of LAMPS) r.light(x - u + x0, y + top, 70, [1, 0.72, 0.36], amb.lamp + 0.2, 0.7);
    const hx = Math.round(wide ? W * 0.68 : W / 2), hy = floor + (wide ? 12 : 34), z = r.atlas.size(this.look('hort-6')), sheet = `hort-${this.o.hatOf() || 'ohne'}`;
    const figure = (id: string, x: number, y: number, clip: string, flip = false) => { r.disc(x, y, 12, 4, DARK, 0.3); r.spriteAt(this.look(id, clip, t + x), Math.round(x), Math.round(y), { flip }); };
    figure('gast-ritter', hx + 62, hy - 22, 'idle'); figure('gast-schwammerl', hx + 84, hy + 6, 'idle'); if (wide) figure('gast-berta', hx - 78, hy - 20, 'idle', true);
    r.spriteAt(this.look('hort-6'), hx, hy); r.spriteAt(this.look(sheet, t % 9 < 1.2 ? 'happy' : 'idle', t), hx, hy - Math.round(z.oy * 0.42));
    figure('kind-minze', hx - 62, hy + 10, 'happy', true); figure('kind-krumel', hx - 34, hy + 22, 'idle', true); figure('kind-himbeer', hx + 36, hy + 24, 'sleep');
    r.light(hx, hy - 30, 110, [1, 0.75, 0.5], 0.7, 0.9);
    if (Math.random() < 0.06) this.o.fx.ember(Math.random() * W, floor - Math.random() * 120, GOLD, 6);
    r.onTop(() => {
      this.o.fx.draw(r, t);
      const fadeTo = wide ? 40 : Math.max(120, top + 70); for (let y = 0; y < fadeTo; y += 4) r.rectAt(0, y, W, 4, DARK, 0.8 * (1 - y / fadeTo) ** 1.3);
      for (let i = 0; i < 16; i++) r.rectAt(0, H - (i + 1) * 5, W, 5, DARK, 0.75 * (1 - i / 16));
      if (shade) r.rectAt(0, 0, W, H, DARK, shade);
    });
    r.end({ ambient: amb.rgb, vignette: 0.2 });
  }

  private guest(r: Renderer, g: Guest, i: number) {
    const p = this.l.guests[i], come = ease.out(clamp(g.t / 0.55)), go = ease.inOut(clamp(g.gone / 0.6)), hop = (come < 1 ? Math.abs(Math.sin(g.t * 14)) * 5 : 0) + (go > 0 ? Math.abs(Math.sin(g.gone * 14)) * 5 : 0), side = this.l.wide ? -60 : 70;
    r.disc(p.x + (1 - come + go) * side, p.y, 13, 4, DARK, 0.3);
    r.spriteAt(this.look(`gast-${g.who}`, g.happy ? 'happy' : 'idle', this.time + i), Math.round(p.x + (1 - come + go) * side), Math.round(p.y - hop), { flip: go > 0 !== this.l.wide });
  }
  private wish(r: Renderer, g: Guest, i: number) {
    const { game } = this.o, w = game.s.wishes[i], p = this.l.guests[i];
    if (!w || w.who !== g.who) return;
    const found = game.match(w), ready = game.ready(i), n = w.need.length, bw = w.glow ? 38 : n * 20 + 4, pop = ease.back(clamp((g.t - 0.55) / 0.25)), bob = ready ? Math.round(Math.abs(Math.sin(this.time * 4)) * -2) : 0;
    if (pop < 0.3) return;
    const x = this.l.wide ? p.x + 20 + bw / 2 : p.x, y = this.l.wide ? p.y - 8 : p.y - (this.l.tight ? 40 : 43) + bob, edge = this.l.tight && i === 2 ? 14 : 2;
    if (this.l.wide) { box(r, x - bw / 2, y - 23 + bob, bw, 23, ready ? MINT : CREAM); r.rectAt(x - bw / 2 - 3, y - 12 + bob, 3, 3, INK); r.rectAt(x - bw / 2 - 2, y - 12 + bob, 3, 2, ready ? MINT : CREAM); }
    else { const over = Math.max(0, x + bw / 2 + edge - this.l.W); bubble(r, x, y, bw, 23, ready ? MINT : CREAM, -over); }
    const y0 = this.l.wide ? y - 11 + bob : y - 15, shift = this.l.wide ? 0 : -Math.max(0, x + bw / 2 + edge - this.l.W);
    if (w.glow) {
      const f = this.look('z-glut'), z = r.atlas.size(f), flick = 1 + 0.06 * Math.sin(this.time * 11 + i);
      r.spriteAt(f, Math.round(x + shift - 9 + z.ox - z.w / 2), Math.round(y0 + z.oy - z.h / 2), { sy: flick });
      if (ready) this.tick(r, x + shift + 9, y0); else r.text(`${w.glow}×`, Math.round(x + shift + 9), Math.round(y0), { color: INK, shadow: null, screen: true });
    }
    w.need.forEach((q, j) => {
      const f = this.look(`m-${q.k}-${q.l}`), z = r.atlas.size(f), cx = x + shift + (j - (n - 1) / 2) * 20;
      r.spriteAt(f, Math.round(cx + z.ox - z.w / 2), Math.round(y0 + z.oy - z.h / 2));
      if (found[j] !== null) this.tick(r, cx + 5, y0 + 5);
    });
  }
  private tick(r: Renderer, x: number, y: number) { x = Math.round(x); y = Math.round(y); r.disc(x, y, 5, 5, WHITE); r.disc(x, y, 4, 4, LEAF); r.rectAt(x - 2, y, 1, 1, WHITE); r.rectAt(x - 1, y + 1, 1, 1, WHITE); r.rectAt(x, y, 1, 1, WHITE); r.rectAt(x + 1, y - 1, 1, 1, WHITE); }
  private chests(r: Renderer) {
    const { game } = this.o;
    CHESTS.forEach((c, i) => {
      const p = this.l.chests[i], open = game.chestOpen(i), st = game.s.chests[i], a = this.open[i], q = a > 0 ? 1 + Math.sin((a / 0.3) * Math.PI) * 0.12 : 1;
      r.disc(p.x, p.y, 15, 4, DARK, 0.35);
      r.spriteAt(a > 0 ? this.look(`truhe-${c.id}`, 'auf', 0.3 - a) : this.look(`truhe-${c.id}`, 'zu'), p.x, p.y, { sy: q, sx: 2 - q, ...(open ? {} : { tint: DIM }) });
      if (!open) { const f = this.look('z-schloss'), z = r.atlas.size(f); r.spriteAt(f, p.x + z.ox - Math.round(z.w / 2), p.y - 12 + z.oy - Math.round(z.h / 2)); return; }
      if (st.rest > 0) { badge(r, p.x + 11, p.y - 1, String(st.rest), GOLD); if (Math.random() < 0.02) this.o.fx.ember(p.x + (Math.random() - 0.5) * 24, p.y - 20, GOLD, 10); }
      const cost = game.chestCost(i);
      if (cost !== null && cost <= game.s.taler) { const f = this.look('z-hoch'), z = r.atlas.size(f); r.spriteAt(f, p.x - 13, p.y - 18 + z.oy - z.h / 2 - Math.round(Math.abs(Math.sin(this.time * 3)) * 2), { sx: 0.7, sy: 0.7 }); }
    });
  }
  /** The coach's hand. */
  private point(r: Renderer) {
    const h = this.hand;
    if (!h || this.field.busy || this.field.drag?.far) return;
    const f = this.look('z-hand');
    if (h.to) { const k = (this.time % 1.6) / 1.6, m = ease.inOut(clamp((k - 0.15) / 0.55)), x = h.from[0] + (h.to[0] - h.from[0]) * m, y = h.from[1] + (h.to[1] - h.from[1]) * m; r.ring(h.to[0], h.to[1], 15, 15, GOLD, 0.8, 2); r.spriteAt(f, Math.round(x + 6), Math.round(y + 20), { alpha: k > 0.9 ? 0.4 : 1 }); }
    else { const b = Math.abs(Math.sin(this.time * 4)) * 4; r.ring(h.from[0], h.from[1], 14 + b, 14 + b, GOLD, 0.8, 2); r.spriteAt(f, h.from[0] + 6, Math.round(h.from[1] + 20 + b)); }
  }
  guestAt(i: number): [number, number] { const p = this.l.guests[i]; return [p.x, p.y - 20]; }
  chestAt(i: number): [number, number] { const p = this.l.chests[i]; return [p.x, p.y - 14]; }
}
