import { clamp, rgb, type Atlas, type Renderer, type Touch, type Viewport } from '@kit';
import { Puzzle, solve, type PuzzleDef } from '../sim/puzzle';
import type { SfxName } from '../sound';
import { Field } from './field';
import { PARTY, type Fx } from './fx';
import { menu } from './scale';
import { paint } from './paint';

export interface PuzzleHost {
  r: Renderer; atlas: Atlas; view: Viewport; fx: Fx;
  sound(name: SfxName, semi?: number): void;
  haptic(kind: 'tick' | 'bump' | 'thud' | 'cheer'): void;
  /** The number of moves changed. */
  moved(): void;
  solved(stars: number): void;
  toast(text: string): void;
  dragon(): string;
}
const DARK = rgb('#1c1230');

/** One riddle from the box. */
export class PuzzleView {
  puzzle: Puzzle;
  readonly field: Field;
  time = 0;
  private done = 0; private l = { x: 0, y: 0 }; private cheer = 9;
  constructor(private o: PuzzleHost, def: PuzzleDef) {
    this.puzzle = new Puzzle(def);
    this.field = new Field(this.puzzle.board, {
      fx: o.fx, look: (s) => o.atlas.look(s, 'idle', this.time).frame, sound: (n, p) => o.sound(n, n === 'legte' ? (p! - 2) * 2 : n === 'glut' ? p! * 3 : 0), haptic: o.haptic, tap: () => o.sound('tap'),
      act: (a, b) => this.act(a, b),
    });
  }
  layout() {
    const { view } = this.o, W = view.width, H = view.height, s = view.safe, wide = W > H * 1.15, b = this.puzzle.board, px = menu.zoom / view.css;
    // Head and buttons are HTML; the board gets what is left.
    const top = s.top + Math.ceil((wide ? 12 : 104) * px), bottom = s.bottom + Math.ceil((wide ? 12 : 84) * px), side = wide ? Math.ceil(134 * px) : 0, room = H - top - bottom - (wide ? 0 : 50), c = Math.min(44, Math.floor((W - side * 2 - 12) / b.w), Math.floor(room / b.h));
    const x = Math.floor((W - c * b.w) / 2), y = top + (wide ? 0 : 46) + Math.floor((room - c * b.h) / 2);
    this.l = { x: wide ? Math.floor(side / 2) + s.left : Math.floor(W / 2), y: wide ? H - bottom - 8 : y - 5 };
    this.field.layout(x, y, c);
    this.o.r.setImage('raetsel', paint(W, H, { x, y, w: b.w, h: b.h, c }));
  }
  private act(a: number, b: number) {
    if (this.done) return false;
    const k = this.puzzle.board.cells[a]!.k, web = !!this.puzzle.board.cells[b]?.web, from = this.field.mid(b), res = this.puzzle.move(a, b);
    if (!res) return false;
    let wait = 0;
    if (res.merge) { wait = this.field.play(res.merge, k, from); if (web) this.field.freed(b); } else this.o.sound('legen');
    this.o.moved();
    if (this.puzzle.solved) { this.done = 0.001; this.field.later(wait + 0.45, () => { const i = this.puzzle.board.cells.findIndex((c) => c), [x, y] = this.field.mid(i); this.cheer = 0; this.o.sound('fest'); this.o.haptic('cheer'); for (let j = 0; j < 4; j++) this.o.fx.burst(x + (j - 1.5) * 30, y - 20, 16, PARTY, 90, { life: 1 }); this.o.solved(this.puzzle.stars); }); }
    else if (this.puzzle.stuck) this.o.toast('So geht nichts mehr zusammen. Nimm einen Zug zurück.');
    return true;
  }
  undo() { if (this.done || !this.puzzle.undo()) { this.o.sound('nein'); return; } this.field.reset(this.puzzle.board); this.o.sound('zu'); this.o.moved(); }
  reset() { if (this.done) return; this.puzzle.reset(); this.field.reset(this.puzzle.board); this.layout(); this.o.sound('zu'); this.o.moved(); }
  /** Shows the next move of a shortest way. */
  hint() {
    if (this.done) return;
    const way = solve(this.puzzle.board, 60000);
    if (!way?.length) { this.o.toast('Von hier geht es nicht mehr auf. Nimm einen Zug zurück.'); return; }
    this.show = way[0]; this.showT = 4; this.o.sound('neu');
  }
  private show: [number, number] | null = null; private showT = 0;
  down(t: Touch) { if (!this.done) { this.show = null; this.field.down(t); } }
  move(t: Touch) { this.field.move(t); }
  up(t: Touch) { this.field.up(t); }
  update(dt: number) {
    this.time += dt; this.cheer += dt; this.field.update(dt); this.o.fx.update(dt);
    if ((this.showT -= dt) <= 0) this.show = null;
  }
  render(r: Renderer, shade = 0) {
    const { width: W, height: H } = r, f = this.field;
    r.begin(0, 0); r.imageAt('raetsel', 0, 0, W, H, 0, 0);
    r.light(this.l.x, this.l.y - 16, 110, [1, 0.75, 0.45], 0.8, 0.9); r.light(f.x + f.w / 2, f.y + f.h / 2, Math.max(f.w, 130), [0.9, 0.8, 1], 0.5, 1); f.lights(r);
    const d = `kind-${this.o.dragon()}`, happy = this.cheer < 3;
    r.disc(this.l.x, this.l.y, 11, 3, DARK, 0.4);
    r.spriteAt(this.o.atlas.look(d, happy ? 'happy' : 'idle', this.time).frame, this.l.x, this.l.y - (happy ? Math.round(Math.abs(Math.sin(this.time * 9)) * 6) : 0));
    const prop = (sheet: string, x: number) => { const q = this.o.atlas.look(sheet, 'idle', 0).frame; r.disc(x, this.l.y, 12, 3, DARK, 0.4); r.spriteAt(q, x, this.l.y); }, gap = Math.min(f.w / 2 - 16, 58);
    if (W < H * 1.15) { prop('g-licht-5', this.l.x - gap); prop('g-buch-6', this.l.x + gap); r.light(this.l.x - gap, this.l.y - 12, 70, [1, 0.7, 0.35], 0.9 + 0.08 * Math.sin(this.time * 4), 0.8); }
    r.onTop(() => {
      f.draw(r); this.o.fx.draw(r, this.time);
      if (this.show) { const [x0, y0] = f.mid(this.show[0]), [x1, y1] = f.mid(this.show[1]), k = (this.time % 1.4) / 1.4, m = clamp((k - 0.15) / 0.6); r.ring(x1, y1, 16, 16, PARTY[0], 0.9, 2); r.spriteAt(this.o.atlas.look('z-hand', 'idle', 0).frame, Math.round(x0 + (x1 - x0) * m + 6), Math.round(y0 + (y1 - y0) * m + 20)); }
      if (shade) r.rectAt(0, 0, W, H, DARK, shade);
    });
    r.end({ ambient: [0.92, 0.88, 0.98], vignette: 0.3 });
  }
}
