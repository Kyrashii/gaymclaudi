import { damp, ease, hash2, rgb, type Atlas, type Renderer, type Touch, type Viewport } from '@kit';
import { DRAGONS, ROOMS, VISITORS } from '../sim/data';
import type { Game } from '../sim/game';
import type { SfxName } from '../sound';
import { GOLD } from './bubble';
import { PARTY, type Fx } from './fx';
import { ambientNow } from './light';
import { menu } from './scale';
import { paint, pixels } from './paint';

const URLS = import.meta.glob<string>('../art/raum-*.png', { eager: true, query: '?url', import: 'default' });
/** Size of a room picture and where the middle of its floor lies in it. */
const PIC = { w: 320, h: 196, x: 160, y: 157 }, UNIT = { x: 20, z: 9.39, y: 17.66 };
/** Things that lie flat, so everybody walks over them. */
const FLAT = ['teppich', 'vorleger', 'sternteppich', 'teich'];
const DARK = rgb('#1c1230');

export interface RoomHost {
  r: Renderer; atlas: Atlas; view: Viewport; fx: Fx; game: Game;
  sound(name: SfxName, semi?: number): void;
  toast(text: string, sheet?: string): void;
  pick(piece: string): void;
  turn(by: number): void;
}
interface Kid { id: string; sheet: string; x: number; z: number; tx: number; tz: number; wait: number; hop: number; flip: boolean; asleep: boolean; friend: boolean; line: string }

/** One room as a little stage with everybody who lives in it. */
export class RoomView {
  room = 0;
  /** Piece that is being looked at, and the colour to show it in. */
  piece = ''; style = 0;
  time = 0;
  l = { W: 0, H: 0, x: 0, y: 0, w: 0, h: PIC.h, wide: false };
  private kids: Kid[] = []; private drops = new Map<string, number>(); private slide = 0; private loaded = new Set<string>(); private who = '';

  constructor(private o: RoomHost) {}
  async load(i: number) {
    const id = ROOMS[i]?.id;
    if (!id || this.loaded.has(id)) return;
    this.loaded.add(id);
    this.o.r.setImage(`raum-${id}`, await pixels(URLS[`../art/raum-${id}.png`]));
  }
  layout() {
    const { view } = this.o, W = view.width, H = view.height, s = view.safe, wide = W > H * 1.15, px = menu.zoom / view.css, panel = Math.min(Math.ceil(300 * px), Math.floor(W * 0.46)), free = wide ? W - panel - s.right : W, w = Math.min(PIC.w - 4, free), head = Math.ceil(50 * px);
    const y = wide ? Math.max(0, Math.floor((H - PIC.h) / 2)) : H - s.top > 415 ? s.top + head : s.top;
    this.l = { W, H, x: Math.floor((free - w) / 2), y, w, h: PIC.h - 4, wide };
    this.o.r.setImage('grund', paint(W, H, { x: 0, y: 0, w: 0, h: 0, c: 0 }));
  }
  show(i: number, by = 0) { this.room = i; this.piece = ''; this.slide = by; void this.load(i); void this.load(i + 1); void this.load(i - 1); this.people(); }
  /** Who is at home here. */
  people() {
    const { s, room } = this.o.game, own = DRAGONS.filter((d) => s.dragons[d.id]).filter((_, n) => n % (room + 1) === this.room).slice(0, 5), friends = VISITORS.filter((v) => (s.hearts[v.id] ?? 0) >= 12).filter((_, n) => n % (room + 1) === this.room).slice(0, 1);
    const who = [this.room, ...own.map((d) => d.id), ...friends.map((v) => v.id)].join();
    if (who === this.who) return;
    this.who = who;
    const kid = (id: string, sheet: string, line: string, n: number, friend: boolean): Kid => { const x = friend ? -4.2 : -3 + hash2(n, this.room) * 6.4, z = friend ? 2.1 : -0.6 + hash2(n, this.room, 2) * 2.6; return { id, sheet, line, x, z, tx: x, tz: z, wait: 1 + hash2(n, 3) * 5, hop: 0, flip: friend, asleep: !friend && hash2(n, this.room, 8) < 0.3, friend }; };
    this.kids = [...own.map((d, n) => kid(d.id, `kind-${d.id}`, `${d.name}: ${d.text}`, n, false)), ...friends.map((v, n) => kid(v.id, `gast-${v.id}`, `${v.name}: »${v.thanks[this.room % 2]}«`, n + 9, true))];
  }
  private spot(x: number, z: number, y = 0): [number, number] { return [this.l.x + this.l.w / 2 + x * UNIT.x + this.slide * 40, this.l.y + PIC.y + z * UNIT.z - y * UNIT.y]; }
  spotOf(piece: string): [number, number] { const p = ROOMS[this.room].pieces.find((q) => q.id === piece)!; return this.spot(...p.at); }
  bought(piece: string) {
    this.drops.set(piece, 0);
    for (const k of this.kids) if (!k.friend) { k.hop = 1.4; k.asleep = false; }
  }
  repaint(piece: string) { const [x, y] = this.spotOf(piece); this.o.fx.burst(x, y - 16, 18, PARTY, 60); }

  down(_t: Touch) {}
  up(t: Touch) {
    const dx = t.x - t.startX, l = this.l;
    if (t.y > l.y + l.h || (l.wide && t.x > l.x + l.w)) return;
    if (Math.abs(dx) > 34) { this.o.turn(dx < 0 ? 1 : -1); return; }
    const k = [...this.kids].sort((a, b) => b.z - a.z).find((q) => { const [x, y] = this.spot(q.x, q.z), h = q.friend ? 42 : 28; return Math.abs(x - t.x) < 14 && t.y > y - h && t.y < y + 5; });
    if (k) { k.hop = 0.9; k.asleep = false; k.wait = 3; const [x, y] = this.spot(k.x, k.z); this.o.fx.fly('z-herz', x, y - 26, x + 4, y - 54, { time: 0.8, bend: 0 }); this.o.sound('quiek', k.friend ? -5 : 0); this.o.toast(k.line, k.sheet); return; }
    // The nearest piece whose picture is under the finger.
    const hit = ROOMS[this.room].pieces.filter((p) => { const [x, y] = this.spot(...p.at), z = this.o.atlas.size(this.look(`m-${p.id}-0`)); return t.x > x - z.ox - 2 && t.x < x + z.w - z.ox + 2 && t.y > y - z.oy - 2 && t.y < y + z.h - z.oy + 2; }).sort((a, b) => Number(FLAT.includes(a.id)) - Number(FLAT.includes(b.id)) || b.at[1] - a.at[1])[0];
    if (hit) this.o.pick(hit.id);
  }
  private look(sheet: string, clip = 'idle', t = 0) { return this.o.atlas.look(sheet, clip, t).frame; }

  update(dt: number) {
    this.time += dt; this.o.fx.update(dt); this.slide = damp(this.slide, 0, 12, dt);
    for (const [id, t] of this.drops) {
      if (t < 0.34 && t + dt >= 0.34) { const [x, y] = this.spotOf(id); this.o.fx.burst(x, y, 20, [rgb('#d8c8e0'), rgb('#b0a0c0')], 70, { size: 2, up: 5 }); this.o.fx.burst(x, y - 24, 26, PARTY, 90, { life: 1 }); }
      if (t + dt > 0.9) this.drops.delete(id); else this.drops.set(id, t + dt);
    }
    for (const k of this.kids) {
      k.hop = Math.max(0, k.hop - dt);
      if (k.friend || k.asleep || k.hop) continue;
      if (Math.hypot(k.tx - k.x, k.tz - k.z) > 0.08) { const d = Math.hypot(k.tx - k.x, k.tz - k.z), v = Math.min(d, 1.1 * dt); k.x += ((k.tx - k.x) / d) * v; k.z += ((k.tz - k.z) / d) * v; if (Math.abs(k.tx - k.x) > 0.1) k.flip = k.tx < k.x; }
      else if ((k.wait -= dt) <= 0) { k.wait = 2 + Math.random() * 6; k.tx = -4.2 + Math.random() * 8.4; k.tz = -1.4 + Math.random() * 3.6; }
    }
  }
  render(r: Renderer, shade = 0) {
    const { l, room, time } = this, { game, fx } = this.o, def = ROOMS[room], amb = ambientNow(), placed = game.s.placed;
    r.begin(0, 0); r.imageAt('grund', 0, 0, l.W, l.H, 0, 0, { tint: [0.8, 0.8, 0.8] });
    r.rectAt(l.x - 2, l.y - 2, l.w + 4, l.h + 4, DARK);
    r.imageAt(`raum-${def.id}`, Math.floor((PIC.w - l.w) / 2), 2, l.w, l.h, l.x, l.y);
    const items: { z: number; draw(): void }[] = [];
    let glow = 0;
    for (const p of def.pieces) {
      const own = p.id in placed, chosen = this.piece === p.id;
      if (!own && !chosen) continue;
      const [x, y] = this.spot(...p.at), f = this.look(`m-${p.id}-${chosen ? this.style : placed[p.id]}`), t = this.drops.get(p.id) ?? 9, fall = t < 0.34 ? (1 - ease.inOut(t / 0.34)) * 90 : 0, sq = t >= 0.34 && t < 0.9 ? 1 + Math.sin((t - 0.34) * 24) * 0.14 * (1 - (t - 0.34) / 0.56) : 1;
      const order = FLAT.includes(p.id) ? -99 : p.at[2] !== undefined && p.at[2] < 4 ? -50 : p.at[2] ? 50 : p.at[1];
      if (own && p.lamp) glow += p.lamp;
      items.push({ z: order, draw: () => {
        if (order > -40 && order < 40 && !fall) r.disc(x, y, 16, 5, DARK, 0.25);
        r.spriteAt(f, Math.round(x), Math.round(y - fall), { sy: sq, sx: 2 - sq, alpha: own ? 1 : 0.55 + 0.25 * Math.sin(time * 4), flash: chosen && own ? 0.08 + 0.08 * Math.sin(time * 6) : 0, tint: chosen && own ? GOLD : undefined });
        if (own && p.lamp) r.light(x, y - (p.at[2] ? 0 : 26), 105, [1, 0.74, 0.42], p.lamp * amb.lamp * (0.94 + 0.06 * Math.sin(time * 5 + x)), 0.8);
      } });
    }
    for (const k of this.kids) items.push({ z: k.z, draw: () => {
      const [x, y] = this.spot(k.x, k.z), walk = !k.asleep && !k.hop && Math.hypot(k.tx - k.x, k.tz - k.z) > 0.08, clip = k.hop ? 'happy' : k.asleep ? 'sleep' : walk ? 'walk' : 'idle';
      r.disc(x, y, 10, 3, DARK, 0.3);
      r.spriteAt(this.look(k.sheet, clip, time + k.x), Math.round(x), Math.round(y - (k.hop ? Math.abs(Math.sin(k.hop * 10)) * 7 : 0)), { flip: k.flip !== k.friend });
    } });
    r.light(l.x + l.w / 2, l.y + 120, 190, [1, 0.86, 0.66], 0.28, 1);
    items.sort((a, b) => a.z - b.z).forEach((i) => i.draw());
    const dim = 0.94 + Math.min(0.06, glow * 0.03);
    r.onTop(() => { fx.draw(r, time); if (shade) r.rectAt(0, 0, l.W, l.H, DARK, shade); });
    r.end({ ambient: [Math.max(0.86, amb.rgb[0]) * dim, Math.max(0.82, amb.rgb[1]) * dim, Math.max(0.92, amb.rgb[2]) * dim], vignette: 0.1 });
  }
}
