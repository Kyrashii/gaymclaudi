import { TAU, clamp, damp, ease, hash2, lerp, rgb, type Renderer, type Rgb } from '@kit';
import { PLACE_ORDER, SPECIES, dish, furniture, type DishId, type PlaceId, type ToppingId } from '../sim/data';
import { CUP_LINE, STATION_ORDER, stationOpen, type Day, type DayEvent, type DaySetup, type Guest, type Quality } from '../sim/day';
import { doorX, type Placed, type Room } from '../sim/room';
import { FORMS, look } from '../sim/haus';
import type { Pupils } from '../sim/lehrlinge';
import { FUN } from '../sim/trubel';
import { ROOF_H, TILE_H, TILE_W, WALL_H, layout, mid, slotX, type Box, type Layout } from './layout';
import { air, bunting, heat, notes, rain, type Air } from './air';
import { TOP } from './tops';

const C = Object.fromEntries(Object.entries({
  white: '#ffffff', cream: '#fff3df', paper: '#fffaf0', line: '#5b3a3f', wood: '#a5673f', woodDark: '#7a4a38', counter: '#d99a68', counterHi: '#eab788', counterLo: '#b87a50', tile: '#f6e3cc', tileLine: '#e6ccb0', tile2: '#efd5ba',
  green: '#6fc77a', orange: '#f5a03c', red: '#e2506a', gold: '#ffc93d', dark: '#4a2f3f', shade: '#3a2030', blue: '#8fc7d8', steam: '#fffaf2', smoke: '#6a5a68', pink: '#ff9dbd', chip: '#fff3df', chipLo: '#d9b48c', raw: '#f6e8c8', burnt: '#3a2a30', plum: '#4a3a68',
}).map(([k, v]) => [k, rgb(v)])) as Record<string, Rgb>;
const DRINK: Partial<Record<DishId, Rgb>> = { kaffee: rgb('#7a4a32'), kakao: rgb('#a0623f'), tee: rgb('#eaa93f'), limo: rgb('#ffd84f'), lampion: rgb('#f39a3c'), punsch: rgb('#c22f48'), mondmilch: rgb('#cfd2ff'), nektar: rgb('#ffd35e') };
const BATTER: Partial<Record<DishId, Rgb>> = { pudding: rgb('#f8dc8c'), shake: rgb('#ee8fb4'), eis: rgb('#fff0d0'), mochi: rgb('#ffd3e0'), schneeeis: rgb('#d8f0ff'), galaxie: rgb('#7a62d8'), regenbogen: rgb('#ffc4dc') };

const RAIL = ['kelle', 'pfanne', 'kraut', 'topf', 'tuch', 'zwiebel', 'heber', 'pfanne', 'kraut'];

interface Mood { sky: [string, string, string]; dusk: [string, string, string]; ground: string; day: Rgb; night: Rgb }
const MOOD: Record<PlaceId, Mood> = {
  wald: { sky: ['#8fd3f0', '#b5e6f2', '#e2f6e8'], dusk: ['#5a5a9e', '#c98aa8', '#ffc9a0'], ground: '#7cc474', day: [1, 0.99, 0.96], night: [0.62, 0.55, 0.72] },
  bucht: { sky: ['#6fc8f0', '#a5e2f7', '#dff8f8'], dusk: ['#4f5fa8', '#e08f9a', '#ffd39a'], ground: '#f2d9a0', day: [1, 1, 0.98], night: [0.6, 0.56, 0.74] },
  stadt: { sky: ['#4a4a92', '#7a62a8', '#d98aa0'], dusk: ['#25225a', '#4a3a80', '#8a5a90'], ground: '#6a5a86', day: [0.9, 0.82, 0.9], night: [0.5, 0.44, 0.68] },
  berg: { sky: ['#9fc4ee', '#c5def7', '#eef7ff'], dusk: ['#4a5a9e', '#8f8fc8', '#f0c0c8'], ground: '#eef6ff', day: [0.98, 0.99, 1], night: [0.58, 0.58, 0.8] },
  sterne: { sky: ['#2a2560', '#4a4090', '#8a70c0'], dusk: ['#1a1848', '#322c74', '#5a4a9a'], ground: '#e2dcff', day: [0.86, 0.84, 0.98], night: [0.56, 0.52, 0.8] },
  blueten: { sky: ['#9fd8f4', '#cfeaf2', '#fff0f0'], dusk: ['#6a5a9e', '#e08fa8', '#ffd0b4'], ground: '#8fd07f', day: [1, 0.99, 0.98], night: [0.64, 0.56, 0.72] },
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const same = (a: ToppingId[], b: ToppingId[]) => a.length === b.length && a.every((t) => b.includes(t));

interface Bit { kind: 'steam' | 'smoke' | 'text' | 'sprite'; x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; text?: string; color?: Rgb; sprite?: string; size: number }
interface Flight { x0: number; y0: number; x1: number; y1: number; lift: number; t: number; dur: number; wait: number; draw(x: number, y: number, k: number): void; done?(): void }

export interface Scene {
  day: Day; place: PlaceId;
  /** 'play' shows the kitchen, 'room' only the café, 'world' only the landscape. */
  mode: 'play' | 'room' | 'world';
  /** Pixels at the bottom that a menu covers. */
  covered?: number;
  edit?: { item: Placed; ok: boolean; skip: number } | null;
  /** Finger on a dish button or jar. */
  pressed?: string | null; hold?: { plate: number; t: number } | null; hint?: { x: number; y: number } | null;
  /** Fireworks for the reunion. */
  party?: boolean;
}

export class View {
  l!: Layout; time = 0; shake = 0;
  private bits: Bit[] = []; private flights: Flight[] = []; private pops = new Map<string, number>(); private flips = new Map<number, number>();
  private knownSlips: number[] = []; private slipX = new Map<number, number>(); private besen = 0; private joy = 0; private moved = new Map<number, { x: number; y: number }>();
  private flashMagic = 0;
  /** HUD coin counter in game pixels, target of flying coins. */
  purse = { x: 20, y: 16 };
  onCoin: (n: number) => void = () => {};
  ox = 0; oy = 0;

  constructor(readonly r: Renderer) {}
  reset() { this.bits = []; this.flights = []; this.pops.clear(); this.flips.clear(); this.knownSlips = []; this.slipX.clear(); this.moved.clear(); this.flashMagic = 0; }
  get busy() { return this.flights.length > 0; }

  /* ------------------------------------------------ helpers */
  private f(name: string, clip = 'idle', t = this.time, heading?: number) { return this.r.atlas.look(name, clip, t, heading); }
  private put(name: string, x: number, y: number, o: Parameters<Renderer['sprite']>[3] = {}, clip = 'idle', t = this.time) {
    // The house cake is two pictures: the glazed body and the crown on top.
    if (name === 'd-haus' || name === 'm-haus') { const z = name[0]; this.put(`${z}h-${look.form}-${look.glaze}`, x, y, o); this.put(`${z}k-${look.deco}`, x, y - FORMS[look.form].top * 0.83 * (z === 'd' ? 19 : 11) * (o?.sy ?? 1), o); return; }
    this.r.spriteAt(this.f(name, clip, t).frame, Math.round(x), Math.round(y), o); }
  private box(b: Box, c: Rgb, a = 1) { this.r.rectAt(Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h), c, a); }
  /** Rounded by leaving out the corners, with a darker lower lip. */
  private pad(x: number, y: number, w: number, h: number, c: Rgb, lip: Rgb | null = null, line: Rgb | null = C.line, a = 1) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const { r } = this;
    if (line) { r.rectAt(x + 1, y - 1, w - 2, h + 2, line, a); r.rectAt(x - 1, y + 1, w + 2, h - 2, line, a); r.rectAt(x, y, w, h, line, a); }
    r.rectAt(x + 1, y, w - 2, h, c, a); r.rectAt(x, y + 1, 1, h - 2, c, a); r.rectAt(x + w - 1, y + 1, 1, h - 2, c, a);
    if (lip) { r.rectAt(x + 1, y + h - 2, w - 2, 2, lip, a); r.rectAt(x, y + h - 3, 1, 2, lip, a); r.rectAt(x + w - 1, y + h - 3, 1, 2, lip, a); }
  }
  private bar(x: number, y: number, w: number, share: number, c: Rgb) { const { r } = this; x = Math.round(x); y = Math.round(y); r.rectAt(x - 1, y - 1, w + 2, 5, C.line); r.rectAt(x, y, w, 3, C.shade); r.rectAt(x, y, Math.round(w * clamp(share)), 3, c); r.rectAt(x, y, Math.round(w * clamp(share)), 1, mix(c, C.white, 0.4)); }
  private pop(key: string) { this.pops.set(key, 1); }
  private bounce(key: string) { const p = this.pops.get(key) ?? 0; return 1 + Math.sin(p * Math.PI) * 0.28; }

  /** A dish with whatever lies on it. */
  food(id: DishId, tops: ToppingId[], x: number, y: number, o: { small?: boolean; s?: number; tint?: Rgb; flash?: number; sy?: number; alpha?: number } = {}) {
    const k = o.small ? 11 : 19, s = o.s ?? 1, opt = { sx: s, sy: s * (o.sy ?? 1), tint: o.tint, flash: o.flash, alpha: o.alpha };
    this.put(`${o.small ? 'm' : 'd'}-${id}`, x, y, opt);
    const h = TOP[id] * 0.83 * k * s;
    tops.forEach((t, i) => this.put(`${o.small ? 'u' : 't'}-${t}`, x + (tops.length > 1 ? (i ? 1 : -1) * k * 0.17 * s : 0), y - h + (i ? 1 : 0), opt));
  }
  tile(x: number, y: number) { return { x: this.ox + (x + 0.5) * TILE_W, y: this.oy + (y + 0.5) * TILE_H }; }
  toTile(x: number, y: number) { return { x: (x - this.ox) / TILE_W, y: (y - this.oy) / TILE_H }; }

  /* ------------------------------------------------ events */
  spark(x: number, y: number, n: number, sprite = 'funkel', power = 40) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(); this.bits.push({ kind: 'sprite', sprite, x, y, vx: Math.cos(a) * power * (0.5 + Math.random() * 0.7), vy: Math.sin(a) * power * (0.5 + Math.random() * 0.7) - 12, g: 60, t: 0, life: 0.55 + Math.random() * 0.35, size: 0.6 + Math.random() * 0.5 }); } }
  private say(text: string, x: number, y: number, color: Rgb) { this.bits.push({ kind: 'text', text, x, y, vx: 0, vy: -20, g: 14, t: 0, life: 1.1, color, size: 1 }); }
  private puff(x: number, y: number, kind: 'steam' | 'smoke' = 'steam') { this.bits.push({ kind, x, y, vx: (Math.random() - 0.5) * 6, vy: -14 - Math.random() * 6, g: 0, t: 0, life: 0.8 + Math.random() * 0.5, size: 1.6 + Math.random() * 1.6 }); }
  private guestAt(id: number, day: Day) { const g = day.s.guests.find((q) => q.id === id); return g ? this.tile(g.x, g.y) : { x: this.l.roomX, y: this.l.floorY - 40 }; }
  slotAt(st: string, slot: number, day: Day) {
    const s = this.l.stations[st as keyof Layout['stations']], m = mid(s.machine), k = s.small ? 0.71 : 1;
    if (st === 'ofen') return { x: slotX(s.machine, day.k.ovens, slot, 'ofen'), y: this.base(s.box, s.small) - 13 * k };
    if (st === 'eisen') return { x: slotX(s.machine, day.k.irons || 1, slot, 'eisen'), y: m.y + 4 };
    return { x: m.x, y: m.y + 4 };
  }
  private base(b: Box, small: boolean) { return Math.round(b.y + b.h / 2 + (small ? 18 : 24)); }

  on(e: DayEvent, day: Day) {
    const { l } = this, play = this.showKitchen;
    switch (e.t) {
      case 'start': this.pop(`chip-${e.dish}`); break;
      case 'done': {
        if (!play) break;
        const from = this.slotAt(e.st, e.slot, day), to = mid(l.plates[e.tray]), { plate } = e;
        this.hide(plate.id, 0.26);
        this.flights.push({ x0: from.x, y0: from.y, x1: to.x, y1: to.y + 9, lift: 18, t: 0, dur: 0.26, wait: 0, draw: (x, y) => this.food(plate.dish, plate.tops, x, y), done: () => { this.pop(`plate-${e.tray}`); } });
        if (!e.by || e.by !== 'barista') this.say(['', 'Na ja', 'Gut', 'Perfekt!'][plate.q], from.x, from.y - 16, [C.white, C.cream, C.cream, C.gold][plate.q]);
        if (plate.q === 3) this.spark(from.x, from.y - 6, 7);
        break;
      }
      case 'golden': if (play) { const p = this.slotAt(e.st, e.slot, day); this.pop(`${e.st}-${e.slot}`); this.spark(p.x, p.y - 6, 3); } break;
      case 'burnt': if (play) { const p = this.slotAt(e.st, e.slot, day); for (let i = 0; i < 7; i++) this.puff(p.x + (Math.random() - 0.5) * 10, p.y - 6, 'smoke'); } break;
      case 'flip': this.flips.set(e.slot, 1); if (e.q === 3) { const p = this.slotAt('eisen', e.slot, day); this.spark(p.x, p.y - 6, 4); } break;
      case 'spill': this.shake = Math.max(this.shake, 1.5); break;
      case 'top': if (play) {
        const jar = l.jars.find((j) => j.id === e.top), to = mid(l.plates[e.tray]), from = jar && !e.by ? mid(jar.box) : { x: to.x + 14, y: to.y - 20 };
        this.pop(`jar-${e.top}`);
        this.flights.push({ x0: from.x, y0: from.y, x1: to.x, y1: to.y, lift: 14, t: 0, dur: 0.18, wait: 0, draw: (x, y) => this.put(`t-${e.top}`, x, y), done: () => this.pop(`plate-${e.tray}`) });
      } break;
      case 'serve': {
        if (e.by) break;
        const g = day.s.guests.find((q) => q.id === e.guest); if (!g) break;
        const from = play ? mid(l.plates[e.tray]) : { x: l.roomX, y: l.floorY }, seat = day.seats[g.seat], to = this.tile(seat.px, seat.py), { plate } = e;
        this.flights.push({ x0: from.x, y0: from.y + 8, x1: to.x, y1: to.y - 8, lift: 34, t: 0, dur: 0.42, wait: 0, draw: (x, y, k) => this.food(plate.dish, plate.tops, x, y, { small: k > 0.5 }) });
        break;
      }
      case 'served': {
        const p = this.guestAt(e.guest, day);
        this.say(`+${e.pay}`, p.x, p.y - 34, e.q === 3 ? C.gold : C.cream);
        for (let i = 0; i < e.mood; i++) this.bits.push({ kind: 'sprite', sprite: 'herz', x: p.x + (i - (e.mood - 1) / 2) * 9, y: p.y - 24, vx: (i - (e.mood - 1) / 2) * 5, vy: -26 - i * 3, g: 12, t: -i * 0.07, life: 1, size: 0.7 });
        this.joy = 0.9;
        break;
      }
      case 'collect': {
        const seat = day.seats[e.seat], p = this.tile(seat.px, seat.py), n = Math.min(8, 2 + Math.floor(e.coins / 12));
        for (let i = 0; i < n; i++) this.flights.push({ x0: p.x + (Math.random() - 0.5) * 12, y0: p.y - 8, x1: this.purse.x, y1: this.purse.y, lift: 10 + Math.random() * 16, t: 0, dur: 0.42 + Math.random() * 0.12, wait: i * 0.035, draw: (x, y) => this.put('taler', x, y, { sx: 0.8, sy: 0.8 }, 'idle', this.time + i * 0.2), done: i === n - 1 ? () => this.onCoin(e.coins) : undefined });
        break;
      }
      case 'angry': { const p = this.guestAt(e.guest, day); this.bits.push({ kind: 'sprite', sprite: 'herzbruch', x: p.x, y: p.y - 30, vx: 0, vy: -16, g: 0, t: 0, life: 1.3, size: 1 }); break; }
      case 'turned': { const p = this.tile(day.door, 0); this.say('Voll!', p.x, p.y - 40, C.cream); break; }
      case 'magic': this.flashMagic = 1; this.shake = 2; for (let i = 0; i < 5; i++) this.spark(l.roomX + (Math.random() - 0.5) * 150, l.floorY - Math.random() * 90, 6, i % 2 ? 'stern' : 'funkel', 60); break;
      case 'parcel': this.post = 1.2; break;
      case 'pack': if (play) { const from = mid(l.plates[e.tray]), to = mid(this.parcelBox()), { plate } = e; this.flights.push({ x0: from.x, y0: from.y + 8, x1: to.x, y1: to.y + 4, lift: 16, t: 0, dur: 0.3, wait: 0, draw: (x, y, k) => this.food(plate.dish, [], x, y, { small: k > 0.6 }), done: () => this.pop('parcel') }); } break;
      case 'packed': {
        const from = mid(this.parcelBox());
        this.say(`+${e.pay}`, from.x - 6, from.y - 14, C.gold); this.spark(from.x, from.y, 9, 'herz', 46);
        this.flights.push({ x0: from.x, y0: from.y, x1: l.W + 40, y1: Math.max(20, from.y - 190), lift: -30, t: 0, dur: 1.5, wait: 0.3, draw: (x, y) => { this.put('paketzu', x, y + 16); this.put('taube', x, y - 14); } });
        break;
      }
      case 'parcelLost': { const from = mid(this.parcelBox()); this.flights.push({ x0: from.x, y0: from.y - 20, x1: l.W + 40, y1: Math.max(20, from.y - 150), lift: -20, t: 0, dur: 1.4, wait: 0, draw: (x, y) => this.put('taube', x, y) }); break; }
      case 'streak': this.pop('streak'); if (play) { const p = mid(l.chef); this.spark(p.x, p.y, 14, 'stern', 70); this.say(`${e.n} in Folge!`, p.x + 26, p.y - 16, C.gold); } break;
      case 'combo': { const p = this.guestAt(e.guest, day); this.say(e.n > 2 ? `Schwung ×${e.n}!` : 'Schwung!', p.x, p.y - 48, e.n > 3 ? C.gold : C.pink); this.spark(p.x, p.y - 20, Math.min(12, 3 + e.n * 2), 'funkel', 46); break; }
      case 'lit': { const p = this.guestAt(e.guest, day); this.spark(p.x, p.y - 34, 4, 'funkel', 24); break; }
      case 'life': this.shake = 3; this.say('Ein Leben weg', this.l.roomX, this.oy + 20, C.red); break;
      case 'dozed': { const p = this.guestAt(e.guest, day); this.say('Zzz … macht nichts', p.x, p.y - 44, C.cream); break; }
      case 'greet': { const p = this.guestAt(e.guest, day); this.hop.set(e.guest, 1); this.bits.push({ kind: 'sprite', sprite: 'herz', x: p.x + 9, y: p.y - 26, vx: 5, vy: -24, g: 10, t: 0, life: 0.9, size: 0.7 }); break; }
      case 'fun': if (e.id === 'hickser') this.hick = 1; break;
      case 'hick': this.hick = 1; this.say('Hicks!', this.peek.x - 26, this.peek.y + 4, C.cream); break;
      case 'funTap': {
        if (e.id === 'hickser') { this.stroke(); break; }
        if (!day.s.fun) break;
        const p = this.funAt(day, e.bit); this.spark(p.x, p.y - 4, 7, 'funkel', 44); this.bits.push({ kind: 'sprite', sprite: 'herz', x: p.x, y: p.y - 14, vx: 0, vy: -24, g: 10, t: 0, life: 0.8, size: 0.7 }); break;
      }
      case 'funDone': {
        const q = e.id === 'hickser' ? this.peek : this.tile(e.x, e.y), x = clamp(q.x, 34, l.W - 34), y = Math.max(q.y, l.roomTop + 44);
        this.say(FUN[e.id].done, x, y - 16, C.gold); this.spark(x, y, 16, e.id === 'schnuppe' ? 'stern' : 'funkel', 70);
        for (let i = 0; i < 5; i++) this.flights.push({ x0: x, y0: y, x1: this.purse.x, y1: this.purse.y, lift: 8 + i * 4, t: 0, dur: 0.5, wait: 0.15 + i * 0.05, draw: (px, py) => this.put('taler', px, py, { sx: 0.8, sy: 0.8 }, 'idle', this.time + i * 0.2), done: i === 4 ? () => this.onCoin(e.pay) : undefined });
        break;
      }
      case 'funMissed': { const q = this.tile(e.x, e.y); if (e.id === 'schnuppe' || e.id === 'falter') this.spark(clamp(q.x, 10, l.W - 10), Math.max(q.y, l.roomTop + 44), 5, 'funkel', 24); break; }
      case 'nope': if (e.tray !== undefined) this.pop(`no-${e.tray}`); if (e.st) this.pop(`no-${e.st}`); break;
      case 'toss': if (e.tray >= 0 && play) { const p = mid(l.plates[e.tray]); for (let i = 0; i < 5; i++) this.puff(p.x, p.y); } break;
    }
  }
  /** Hearts from Zimta when somebody strokes her head. */
  stroke() { const { x, y } = this.bend > 0 ? this.peek : this.zimta; this.nuzzle = 1; for (let i = 0; i < 4; i++) this.bits.push({ kind: 'sprite', sprite: 'herz', x: x - 10 + i * 7, y: y - 24, vx: (i - 1.5) * 9, vy: -28, g: 14, t: -i * 0.06, life: 1, size: 0.8 }); }
  poke(i: number, p: { x: number; y: number }) { this.pop(`item-${i}`); this.spark(p.x, p.y, 5, 'funkel', 30); }
  /** Where the thing with this number is on the screen; never under the clock. */
  funAt(day: Day, i: number) { const f = day.s.fun!, b = f.bits[i]; if (f.id === 'hickser') return this.peek; const q = this.tile(b.x, b.y); return { x: q.x, y: f.id === 'schnuppe' || f.id === 'ballon' ? Math.max(q.y, this.l.roomTop + 44) : q.y }; }
  /** The nearest surprise under a thumb, or -1. */
  funNear(x: number, y: number, day: Day) {
    let best = -1, d = 27;
    day.s.fun?.bits.forEach((b, i) => { if (b.got) return; const q = this.funAt(day, i), up = day.s.fun!.id === 'kueken' ? 2 : day.s.fun!.id === 'elster' ? 8 : day.s.fun!.id === 'ballon' ? 12 : 0, n = Math.hypot(q.x - x, q.y - up - y); if (n < d) { d = n; best = i; } });
    return best;
  }
  private hick = 0;
  /** Her head as far as it is in sight: above a deep room it bends down over the roof. */
  private get peek() { return { x: this.zimta.x, y: Math.max(this.zimta.y, this.l.roomTop + 94) }; }
  private bend = 0; private hat: PlaceId = 'wald';
  zimta = { x: 0, y: 0 }; private nuzzle = 0; private post = 0; private hop = new Map<number, number>();
  private hidden = new Map<number, number>();
  private hide(id: number, s: number) { this.hidden.set(id, s); }
  private showKitchen = false;

  /* ------------------------------------------------ frame */
  draw(scene: Scene, dt: number) {
    const { r } = this, { day, mode } = scene, room = day.setup.room;
    this.time += dt; this.showKitchen = mode === 'play';
    this.hick = Math.max(0, this.hick - dt * 2.6); if (scene.party && Math.random() < dt * 2.2) { const x = Math.random() * this.l.W, y = 40 + Math.random() * this.l.H * 0.3; this.spark(x, y, 16, Math.random() < 0.5 ? 'stern' : Math.random() < 0.5 ? 'herz' : 'funkel', 80); }
    this.nuzzle = Math.max(0, this.nuzzle - dt * 0.9); this.post = Math.max(0, this.post - dt);
    for (const m of [this.pops, this.hidden, this.flips, this.hop] as Map<unknown, number>[]) for (const [k, v] of m) { const n = v - dt * (m === this.hidden ? 1 : m === this.flips ? 3.4 : m === this.hop ? 1.6 : 5); if (n <= 0) m.delete(k); else m.set(k, n); }
    this.shake = damp(this.shake, 0, 9, dt); this.joy = Math.max(0, this.joy - dt); this.flashMagic = Math.max(0, this.flashMagic - dt * 1.6);
    const l = this.l, covered = scene.covered ?? 0, floorY = mode === 'play' ? l.floorY : Math.round(Math.min(l.H - covered - 8, l.H - covered - (l.H - covered - l.roomTop - room.d * TILE_H - WALL_H - ROOF_H) * 0.28));
    const cx = mode === 'play' ? l.roomX : l.portrait ? l.W / 2 : l.roomX;
    this.ox = Math.round(cx - (room.w * TILE_W) / 2 + Math.sin(this.time * 71) * this.shake); this.oy = Math.round(floorY - room.d * TILE_H + Math.cos(this.time * 83) * this.shake - Math.abs(Math.sin(this.hick * Math.PI)) * 4);
    this.bend = clamp(this.bend + (mode === 'play' && day.s.fun?.id === 'hickser' && this.oy - WALL_H - 34 < l.roomTop + 46 ? dt : -dt) * 3);
    // Morning is bright, the lamps take over in the evening.
    const late = mode === 'play' && !!day.s.night, p = late ? 0.72 : mode === 'play' ? clamp(day.s.time / day.s.length) : 0.42, dusk = late ? 1 : ease.inOut(clamp((p - 0.6) / 0.4)), mood = MOOD[scene.place];
    r.begin(0, 0);
    this.sky(scene.place, dusk, p, mode === 'world' ? l.H - covered : this.oy - 14, mode === 'world', mode === 'play' ? day.setup.event : 'normal', mode === 'play' && !!day.setup.feast, late);
    this.pupils(day.setup.pupils ?? {}, scene.place, mode === 'world', mode === 'world' ? l.H - covered : this.oy - 14, scene.party);
    if (mode !== 'world') { this.building(room, scene.place, day, mode === 'play'); this.inside(scene); }
    const lamp = 0.25 + dusk * 0.75;
    if (mode !== 'world') {
      for (const f of [0.28, 0.72]) r.light(this.ox + room.w * TILE_W * f, this.oy + room.d * TILE_H * 0.4, 130, [1, 0.8, 0.55], 0.15 + dusk * 0.62, 0.8);
      for (const it of room.items) { const { light, w, d } = furniture(it.id); if (light) { const q = this.tile(it.x + w / 2 - 0.5, d ? it.y + d / 2 - 0.5 : -0.6); r.light(q.x, q.y - light[2] - (d ? 0 : 8), light[1] * (0.96 + Math.sin(this.time * 7 + it.x) * 0.03), rgb(light[0]), it.id === 'fenster' ? 0.5 * (1 - dusk) : lamp, 0.5); } }
    }
    if (mode === 'play') r.onTop(() => { this.kitchen(scene); });
    r.onTop(() => { if (mode !== 'world') this.bubbles(scene); if (mode === 'play') this.surprise(day); this.flying(dt); this.particles(dt); if (scene.hint) this.hand(scene.hint); });
    if (day.s.magic > 0 && mode === 'play') r.onTop(() => { const a = 0.05 + Math.sin(this.time * 6) * 0.02; r.rectAt(0, 0, l.W, l.H, C.gold, a); if (Math.random() < 0.4) this.bits.push({ kind: 'sprite', sprite: 'funkel', x: Math.random() * l.W, y: Math.random() * l.kitchen.y, vx: 0, vy: 14, g: 0, t: 0, life: 0.8, size: 0.9 }); }, true);
    if (this.flashMagic > 0) r.onTop(() => r.rectAt(0, 0, l.W, l.H, C.gold, this.flashMagic * 0.6), true);
    const ambient = mix(mood.day, mood.night, mode === 'play' && day.rule?.dark ? 1 : dusk);
    r.end({ ambient, vignette: 0.1 + dusk * 0.14, haze: [0.02, 0.015, 0.01] });
  }

  private sky(place: PlaceId, dusk: number, p: number, horizon: number, world: boolean, event: DaySetup['event'], feast: boolean, late: boolean) {
    const { r, l } = this, m = MOOD[place], at = (i: number) => mix(rgb(m.sky[i]), rgb(m.dusk[i]), dusk), base = world ? horizon : horizon - 2, bands = 14;
    for (let i = 0; i < bands; i++) { const t = i / (bands - 1), c = t < 0.5 ? mix(at(0), at(1), t * 2) : mix(at(1), at(2), t * 2 - 1); r.rectAt(0, Math.floor((base * i) / bands), l.W, Math.ceil(base / bands) + 1, c); }
    if (place !== 'sterne') { const sx = lerp(l.W * 0.12, l.W * 0.9, p), sy = base - 60 - Math.sin(p * Math.PI) * 50; r.disc(sx, sy, 15, 15, late ? rgb('#f4f0ff') : mix(rgb('#fff3c4'), rgb('#ffb98a'), dusk)); r.disc(sx, sy, 20, 20, rgb('#fff3c4'), 0.18); if (late) for (const [dx, dy, q] of [[-5, -3, 3], [4, 4, 4], [5, -6, 2]]) r.disc(sx + dx, sy + dy, q, q, rgb('#d9d2f0'), 0.8); if (event === 'hitze') heat(this.air(dusk), sx, sy); }
    if (dusk > 0.3 || place === 'sterne' || place === 'stadt') for (let i = 0; i < 26; i++) if (Math.sin(this.time * 1.5 + i * 2) > -0.4) r.rectAt(Math.floor(hash2(i, 3) * l.W), Math.floor(hash2(i, 9) * base * 0.6), 1, 1, rgb('#fff0b0'), place === 'sterne' ? 0.9 : dusk);
    // Slow clouds
    if (place !== 'sterne') for (let i = 0; i < 4; i++) { const w = 26 + hash2(i, 1) * 22, x = ((hash2(i, 2) * l.W + this.time * (1.5 + i * 0.7)) % (l.W + 90)) - 45, y = 26 + hash2(i, 5) * base * 0.35, c = mix(C.white, at(2), 0.25 + dusk * 0.5); r.disc(x, y, w / 2, 5, c, 0.9); r.disc(x - w * 0.15, y - 4, w / 4, 5, c, 0.9); r.disc(x + w * 0.14, y - 3, w / 5, 4, c, 0.9); }
    r.rectAt(0, Math.floor(base) - 1, l.W, l.H - base + 2, rgb(m.ground));
    const name = `sz-${place}`, n = Math.ceil(l.W / 270 / 2) * 2 + 1;
    for (let i = 0; i < n; i++) this.put(name, l.W / 2 + (i - (n - 1) / 2) * 270, base + 2, { flip: Math.abs(i - (n - 1) / 2) % 2 === 1 });
    air({ ...this.air(dusk), H: base }, place, event, feast);
  }
  /** On the title they all crawl past; behind the café only the one who lives here. */
  private pupils(all: Pupils, place: PlaceId, world: boolean, base: number, party = false) {
    const list = PLACE_ORDER.filter((id) => all[id] !== undefined && (world || id === place)), { W } = this.l, gap = 58, span = Math.max(W + 80, list.length * gap + 30);
    list.forEach((id, i) => {
      const x = ((((this.time * (party ? 9 : 5) - i * gap + W * 0.72) % span) + span) % span) - 40, y = Math.round(base + (party ? 48 + (i % 2) * 5 : world ? (this.l.portrait ? 1 : 16) + (i % 2) * 4 : 22));
      this.r.disc(x + 1, y, 26, 4, C.shade, 0.16); this.put(`kl-${id}-${all[id]}`, x, y - (party ? Math.abs(Math.sin(this.time * 5 + i)) * 4 : 0), {}, 'idle', this.time + i * 0.3);
    });
  }
  private air(dusk: number): Air { return { r: this.r, W: this.l.W, H: this.showKitchen && this.l.portrait ? this.l.kitchen.y : this.l.H, time: this.time, dusk, put: (n, x, y, o) => this.put(n, x, y, o) }; }

  private building(room: Room, place: PlaceId, day: Day, open_: boolean) {
    const { r, ox, oy } = this, w = room.w * TILE_W, h = room.d * TILE_H, roof = oy - WALL_H;
    // The café sits in Zimta's shell; her head looks over the roof.
    this.put('haus', ox + w * 0.42, roof + 44, {});
    this.hat = room.hat ?? place;
    const nod = Math.sin(this.time * 1.4) * 1.5;
    this.zimta = { x: ox + w - 24, y: roof - 34 };
    if (!this.bend) this.put(`z-${room.hat ?? place}`, ox + w - 24 + Math.sin(this.nuzzle * 18) * this.nuzzle * 3, roof - 34 + nod - Math.abs(Math.sin(this.hick * Math.PI)) * 9 + (day.s.magic > 0 ? Math.sin(this.time * 12) * 3 : 0), {});
    const { event, team, feast } = day.setup, sky = this.air(0);
    if (team.some(([t]) => t === 'musik')) { this.put('musik', ox + 26, roof + 3, {}, 'work'); notes(sky, ox + 26, roof - 22); }
    r.rectAt(ox - 5, roof, w + 10, h + WALL_H + 4, rgb('#7a4a38')); r.rectAt(ox - 4, roof, 2, h + WALL_H + 3, rgb('#cf9563'));
    r.rectAt(ox + w + 2, roof, 2, h + WALL_H + 3, rgb('#a86a46'));
    for (let x = 0; x < room.w; x++) this.put(`w-${room.wall}-${x % 2}`, ox + x * TILE_W + TILE_W / 2, oy);
    for (let y = 0; y < room.d; y += 2) for (let x = 0; x < room.w; x++) this.put(`b-${room.floor}-${x % 2}`, ox + x * TILE_W + TILE_W / 2, oy + (y + 2) * TILE_H);
    // Odd rooms end in the middle of a floor sprite.
    if (room.d % 2) r.rectAt(ox - 5, oy + h, w + 10, TILE_H, rgb(MOOD[place].ground));
    r.rectAt(ox, oy, w, 2, C.shade, 0.22); r.rectAt(ox, oy + 2, w, 2, C.shade, 0.1);
    r.rectAt(ox - 5, oy + h, w + 10, 4, rgb('#a5673f')); r.rectAt(ox - 5, oy + h, w + 10, 1, rgb('#d99a68')); r.rectAt(ox - 5, oy + h + 4, w + 10, 2, C.shade, 0.25);
    const n = PLACE_ORDER.indexOf(room.awning ?? place);
    for (let i = 0; i < (w + 16) / 8; i++) this.put(`awn-${n}-${i % 2}`, ox - 8 + i * 8 + 4, roof + 7);
    const dx = doorX(room), open = day.s.guests.some((g) => g.y < 0.35 && Math.abs(g.x - dx) < 0.6);
    this.put(open ? 'door-open' : 'door', ox + (dx + 0.5) * TILE_W, oy + 1);
    if (open_ && event === 'regen') rain(sky, { x: ox - 6, y: roof, w: w + 12 });
    if (open_ && (event === 'markt' || event === 'geburtstag' || event === 'gruppe' || feast)) bunting(sky, ox - 4, roof + 13, w + 8);
    if (open_ && (event === 'geburtstag' || feast)) for (let i = 0; i < 6; i++) this.put(`ballon-${i % 3}`, (i < 3 ? ox - 2 : ox + w - 10) + (i % 3) * 6, roof + 12 - (i % 3 === 1 ? 7 : 0) + Math.sin(this.time * 1.7 + i) * 2);
  }

  item(p: Placed, o: { tint?: Rgb; alpha?: number; flash?: number; sx?: number; sy?: number } = {}) {
    const f = furniture(p.id), q = f.at === 'wall' ? { x: this.ox + (p.x + f.w / 2) * TILE_W, y: this.oy - 29 } : this.tile(p.x + f.w / 2 - 0.5, p.y + f.d / 2 - 0.5);
    this.put(`i-${p.id}`, q.x, q.y + (f.at === 'floor' ? 4 : 0), { flip: p.flip, ...o });
  }

  private inside(scene: Scene) {
    const { r } = this, { day, edit } = scene, { room } = day.setup, list: { y: number; draw(): void }[] = [];
    const items = room.items.filter((_, i) => i !== edit?.skip);
    const nudge = (p: Placed) => { const k = this.pops.get(`item-${room.items.indexOf(p)}`) ?? 0, q = Math.sin(k * Math.PI) * 0.12; return k ? { sx: 1 - q * 0.6, sy: 1 + q } : {}; };
    for (const at of ['wall', 'rug'] as const) for (const p of items) if (furniture(p.id).at === at) this.item(p, nudge(p));
    if (edit && furniture(edit.item.id).at !== 'floor') this.item(edit.item, edit.ok ? {} : { tint: C.red, flash: 0.45 });
    for (const p of items) { const f = furniture(p.id); if (f.at !== 'floor') continue; list.push({ y: p.y + f.d - 1, draw: () => { const q = this.tile(p.x + f.w / 2 - 0.5, p.y + f.d - 1); r.disc(q.x, q.y + 6, (f.w * TILE_W) / 2 - 2, 5, C.shade, 0.13); this.item(p, nudge(p)); } }); }
    if (edit && furniture(edit.item.id).at === 'floor') { const f = furniture(edit.item.id), e = edit; list.push({ y: e.item.y + f.d - 0.9, draw: () => { const q = this.tile(e.item.x - 0.5, e.item.y - 0.5); r.rectAt(q.x, q.y, f.w * TILE_W, f.d * TILE_H, e.ok ? C.green : C.red, 0.5); this.item(e.item, e.ok ? {} : { tint: C.red, flash: 0.45 }); } }); }
    for (const g of day.s.guests) list.push({ y: g.y + 0.1, draw: () => this.guest(g, day) });
    const fun = day.s.fun;
    // Small visitors stay in front of tables and shelves, or nobody would ever find them.
    if (fun?.id === 'kueken' || fun?.id === 'elster') for (const [i, b] of fun.bits.entries()) list.push({ y: 50 + b.y, draw: () => {
      const q = this.tile(b.x, b.y), fade = clamp((b.y + 1.1) * 4), small = fun.id === 'kueken', hop = Math.abs(Math.sin(this.time * (b.got ? 12 : 6) + i)) * (b.got ? 5 : small ? 1 : 2), look = this.f(fun.id, 'walk', this.time + i * 0.2, b.heading);
      r.disc(q.x, q.y + 6, small ? 5 : 8, 3, C.shade, 0.2 * fade); r.spriteAt(look.frame, q.x, q.y + 7 - hop, { flip: look.flip, alpha: fade }); if (fun.loot) this.put('taler', q.x + (Math.cos(b.heading) >= 0 ? 7 : -7), q.y - 9 - hop, { sx: 0.8, sy: 0.8 });
    } });
    const w = day.s.waiter;
    if (w) list.push({ y: w.y + 0.12, draw: () => {
      const q = this.tile(w.x, w.y), moving = w.i < w.path.length, look = this.f('kellner', moving ? 'walk' : 'idle', this.time * 1.3, moving || w.job ? w.heading : Math.PI / 2);
      r.disc(q.x, q.y + 6, 8, 3, C.shade, 0.2); r.spriteAt(look.frame, q.x, q.y + 7, { flip: look.flip });
      if (w.job?.plate) this.food(w.job.plate.dish, w.job.plate.tops, q.x + (Math.cos(w.heading) > 0 ? 8 : -8), q.y - 6, { small: true });
    } });
    day.s.coins.forEach((n, i) => { if (n) { const s = day.seats[i], q = this.tile(s.px, s.py); list.push({ y: s.py + 0.3, draw: () => { this.put('talerberg', q.x, q.y - 8 - Math.abs(Math.sin(this.time * 4 + i)) * 2); } }); } });
    for (const g of day.s.guests) if (g.phase === 'eat') { const s = day.seats[g.seat], q = this.tile(s.px, s.py); list.push({ y: s.py + 0.25, draw: () => this.food(g.dish, g.tops, q.x, q.y - 7, { small: true, s: clamp(0.55 + g.t / 6, 0.6, 1) }) }); }
    list.sort((a, b) => a.y - b.y).forEach((e) => e.draw());
  }

  private guest(g: Guest, day: Day) {
    const { r } = this, q = this.tile(g.x, g.y), name = g.friend || g.critic ? `${g.kind}-f` : g.kind, seated = g.phase === 'think' || g.phase === 'wait' || g.phase === 'served' || g.phase === 'eat';
    if (!seated) {
      const was = this.moved.get(g.id), still = was && was.x === g.x && was.y === g.y; this.moved.set(g.id, { x: g.x, y: g.y });
      const fade = clamp((g.y + 0.95) * 4), look = this.f(name, 'walk', still ? 0 : this.time + g.id * 0.13, g.heading);
      r.disc(q.x, q.y + 6, 8, 3, C.shade, 0.2 * fade); r.spriteAt(look.frame, q.x, q.y + 7, { flip: look.flip, alpha: fade, tint: g.phase === 'out' && !g.mood ? [0.85, 0.75, 0.85] : undefined });
      return;
    }
    const { face } = day.seats[g.seat], hop = this.hop.get(g.id) ?? 0, clip = hop ? 'joy' : g.phase === 'eat' ? (g.t > 4.6 * SPECIES[g.kind].eat - 0.9 ? 'joy' : 'eat') : 'sit', cross = g.phase === 'wait' && g.left < g.max * 0.25;
    const look = this.f(`${name}-s`, clip, this.time + g.id * 0.37, face === 0 ? Math.PI / 2 : face > 0 ? 0 : Math.PI);
    r.spriteAt(look.frame, q.x + (cross ? Math.round(Math.sin(this.time * 30)) : 0) + face, q.y + 2 - (face === 0 ? 2 : 0), { flip: look.flip, tint: cross ? [1, 0.8, 0.78] : undefined });
  }

  /** Surprises in the air, and an arrow over everything that wants a tap. */
  private surprise(day: Day) {
    const { r } = this, f = day.s.fun;
    if (this.bend > 0) { const k = ease.inOut(this.bend); this.put(`z-${this.hat}`, this.zimta.x + Math.sin(this.nuzzle * 18) * this.nuzzle * 3, lerp(this.zimta.y, this.peek.y, k) + Math.sin(this.time * 1.4) * 1.5 - Math.abs(Math.sin(this.hick * Math.PI)) * 9); }
    if (!f) return;
    f.bits.forEach((b, i) => {
      if (b.got) return;
      const q = this.funAt(day, i), t = this.time; let up = 18;
      if (f.id === 'falter') { this.put('goldfalter', q.x, q.y); if (Math.random() < 0.25) this.bits.push({ kind: 'sprite', sprite: 'funkel', x: q.x, y: q.y + 4, vx: 0, vy: 8, g: 0, t: 0, life: 0.7, size: 0.5 }); }
      if (f.id === 'ballon') { this.put('ballon-0', q.x, q.y + 6, { sx: 1.25, sy: 1.25 }); up = 38; }
      if (f.id === 'schnuppe') { for (let n = 1; n < 16; n++) r.rectAt(Math.round(q.x - n * 3.4), Math.round(q.y - n * 1.1), 3, n < 6 ? 2 : 1, C.gold, (1 - n / 16) * 0.8); r.disc(q.x, q.y, 11, 11, C.gold, 0.28); this.put('stern', q.x, q.y, { sx: 1 + Math.sin(t * 12) * 0.12, sy: 1 }); up = 15; }
      if (f.id === 'hickser') up = 34; if (f.id === 'elster') up = 28;
      const y = Math.round(q.y - up - Math.abs(Math.sin(t * 6 + i)) * 3), x = Math.round(q.x);
      for (const [o, c] of [[1, C.line], [0, C.gold]] as const) { r.rectAt(x - 2 - o, y - 5 - o, 5 + o * 2, 5 + o * 2, c); for (let k = 0; k < 6; k++) r.rectAt(x - 5 + k - o, y + k, 11 - k * 2 + o * 2, 1 + o, c); }
    });
  }

  private bubbles({ day, mode }: Scene) {
    const { r } = this, ready = new Set<number>();
    if (mode === 'play') for (const [i, g] of day.assignment()) if (same(day.s.tray[i]!.tops, g.tops) && day.readable(g)) ready.add(g.id);
    for (const g of day.s.guests) {
      const q = this.tile(g.x, g.y);
      if (g.phase === 'think') { const n = 1 + (Math.floor(this.time * 5) % 3); this.pad(q.x - 8, q.y - 40, 16, 9, C.paper); for (let i = 0; i < n; i++) r.rectAt(Math.round(q.x) - 5 + i * 4, Math.round(q.y) - 36, 2, 2, C.line); continue; }
      // Between two bites somebody has something to say.
      if (g.phase === 'eat') { const k = (this.time + g.id * 1.9) / 2.4, n = Math.floor(k), s = hash2(g.id, n), u = k - n; if (s < 0.34 && u < 0.55) { const z = Math.round(Math.min(1, u * 14) * 3), icon = s < 0.1 ? 'herz' : s < 0.16 ? 'stern' : s < 0.24 ? 'herz' : `m-${g.dish}`, small = icon[0] !== 'm' ? 0.75 : 0.9; this.pad(q.x + 3, q.y - 37 - z, 15, 13, C.paper); r.rectAt(Math.round(q.x) + 5, Math.round(q.y) - 23 - z, 3, 2, C.paper); this.put(icon, q.x + 10.5, q.y - 30 - z + (icon[0] === 'm' ? 4 : 0), { sx: small, sy: small }); } }
      if (g.phase !== 'wait') { if (g.friend && g.phase === 'in') this.put('herz', q.x, q.y - 34, { sx: 0.7, sy: 0.7 }); continue; }
      const on = ready.has(g.id), y = q.y - 45 - (on ? Math.abs(Math.sin(this.time * 6)) * 3 : 0), share = g.left / g.max;
      r.rectAt(Math.round(q.x) - 1, Math.round(y) + 19, 3, 3, C.line); this.pad(q.x - 10, y, 20, 19, on ? rgb('#ffe9a0') : C.paper); r.rectAt(Math.round(q.x) - 1, Math.round(y) + 18, 3, 2, on ? rgb('#ffe9a0') : C.paper);
      const clear = day.readable(g); if (clear) this.put(`m-${g.dish}`, q.x, y + 13); else r.text('?', q.x + 0.5, y + 8, { color: C.plum, shadow: null });
      r.rectAt(Math.round(q.x) - 8, Math.round(y) + 15, 16, 2, C.tileLine); r.rectAt(Math.round(q.x) - 8, Math.round(y) + 15, Math.round(16 * share), 2, share > 0.5 ? C.green : share > 0.25 ? C.orange : C.red);
      if (g.friend) this.put('herz', q.x + 10, y + 1, { sx: 0.6, sy: 0.6 }); if (g.critic) this.put('stern', q.x + 10, y + 1, { sx: 0.7, sy: 0.7 });
    }
    const queue = day.s.guests.filter((g) => g.phase === 'queue').length;
    if (queue > 1) { const q = this.tile(day.door, 0); r.text(`+${queue - 1}`, q.x, q.y - 58, { color: C.cream }); }
  }

  /* ------------------------------------------------ kitchen */
  private kitchen(scene: Scene) {
    const { r, l } = this, { day } = scene, { s } = day, k = l.kitchen, full = { x: l.portrait ? 0 : k.x - 4, y: k.y, w: l.portrait ? l.W : l.W - k.x + 4, h: l.H - k.y };
    if (!l.portrait) this.box({ x: k.x - 6, y: 0, w: l.W - k.x + 6, h: l.H }, C.woodDark), this.box({ x: k.x - 4, y: 0, w: l.W - k.x + 4, h: l.H }, C.tile2);
    // Tiles above, wooden counter below.
    this.box(full, C.tile);
    for (let y = full.y, i = 0; y < l.H; y += 12, i++) { r.rectAt(full.x, y, full.w, 1, C.tileLine); for (let x = full.x + (i % 2) * 9; x < full.x + full.w; x += 18) r.rectAt(Math.round(x), y, 1, 12, C.tileLine); }
    this.box({ x: full.x, y: l.tickets.y, w: full.w, h: 4 }, C.woodDark); this.box({ x: full.x, y: l.tickets.y, w: full.w, h: 1 }, C.counterHi);
    const cy = l.tray.y + l.tray.h - 9; this.box({ x: full.x, y: cy, w: full.w, h: l.H - cy }, C.counterLo); this.box({ x: full.x, y: cy, w: full.w, h: 2 }, C.counterHi);
    for (let y = cy + 12; y < l.H; y += 13) this.box({ x: full.x, y, w: full.w, h: 1 }, C.wood, 0.5);
    // Pans and herbs hang on the rail; the order slips cover them when it gets busy.
    for (let i = 0; i < RAIL.length && 16 + i * 29 < full.w - 8; i++) { const a = Math.sin(this.time * 0.9 + i * 1.7) * 0.6; this.put(`rg-${RAIL[i]}`, full.x + 16 + i * 29 + a, l.tickets.y + 5); }
    this.slips(scene); this.parcel(scene); this.chef(scene);
    this.trayRow(scene);
    const wanted = new Set<ToppingId>(); for (const [i, g] of day.assignment()) if (day.readable(g)) for (const t of g.tops) if (!s.tray[i]!.tops.includes(t)) wanted.add(t);
    for (const { id, box } of l.jars) {
      const want = wanted.has(id), b = this.bounce(`jar-${id}`), m = mid(box), down = scene.pressed === `jar-${id}`;
      this.pad(box.x + 1, box.y + 1 + (down ? 1 : 0), box.w - 2, box.h - 3, want ? rgb('#ffe9a0') : C.chip, want ? C.gold : C.chipLo);
      this.put(`jar-${id}`, m.x, box.y + box.h - 5 + (down ? 1 : 0) - (want ? Math.abs(Math.sin(this.time * 5 + box.x)) * 2 : 0), { sx: b, sy: b });
    }
    for (const st of STATION_ORDER) this.station(st, scene);
  }

  private slips({ day }: Scene) {
    const { l, r } = this, list = day.s.guests.filter((g) => g.phase === 'wait').sort((a, b) => a.id - b.id), x0 = l.tickets.x + 3, wide = l.tickets.w - 6 - (day.s.parcel ? 48 : 0), w = 35, most = Math.floor(wide / w), shown = list.slice(0, most), ready = new Map([...day.assignment()].map(([i, g]) => [g.id, day.readable(g) && same(day.s.tray[i]!.tops, g.tops)]));
    this.slips_ = shown.map((g, i) => {
      const goal = x0 + i * w, from = this.slipX.get(g.id) ?? x0 + wide, x = damp(from, goal, 14, 1 / 60); this.slipX.set(g.id, x);
      const share = g.left / g.max, hot = share < 0.25, on = ready.get(g.id), y = l.tickets.y + 2 + (hot ? Math.round(Math.sin(this.time * 24)) : 0), h = l.tickets.h - 5;
      this.pad(x + 1, y, w - 4, h, on ? rgb('#ffe9a0') : g.critic ? rgb('#e8dcff') : g.friend ? rgb('#ffe3ea') : C.paper, null); r.rectAt(Math.round(x) + 13, y - 2, 6, 4, C.red);
      const cx = x + w / 2 - 1, clear = day.readable(g); if (clear) this.food(g.dish, [], cx, y + 20 + (h > 38 ? 1 : 0)); else { r.disc(cx, y + 15, 9, 9, rgb('#ffe0a0'), 0.7); r.text('?', cx + 0.5, y + 15, { color: C.plum, shadow: null }); }
      if (clear) g.tops.forEach((t, n) => this.put(`c-${t}`, cx + (g.tops.length > 1 ? (n ? 7 : -7) : 0), y + h - 10));
      if (!g.tops.length) r.rectAt(Math.round(cx) - 4, y + h - 10, 8, 1, C.tileLine);
      this.bar(x + 3, y + h - 4, w - 8, share, share > 0.5 ? C.green : share > 0.25 ? C.orange : C.red);
      return { id: g.id, box: { x, y: l.tickets.y, w, h: l.tickets.h } };
    });
    for (const id of this.slipX.keys()) if (!list.some((g) => g.id === id)) this.slipX.delete(id);
    if (list.length > most) r.text(`+${list.length - most}`, x0 + wide - 7, l.tickets.y + l.tickets.h - 12, { color: C.cream });
  }
  slips_: { id: number; box: Box }[] = [];
  parcelBox(): Box { const { x, y, w, h } = this.l.tickets; return { x: x + w - 48, y, w: 46, h }; }
  /** The open parcel at the end of the row, and the pigeon that waits for it. */
  private parcel({ day }: Scene) {
    const p = day.s.parcel; if (!p) return;
    const { r } = this, b = this.parcelBox(), share = p.left / p.max, hot = share < 0.2, can = day.s.tray.some((_, i) => day.packs(i) >= 0), k = ease.inOut(clamp(this.post / 1.2)), grow = Math.sin((this.pops.get('parcel') ?? 0) * Math.PI) * 3;
    const x = b.x + k * 70, y = b.y + 2 + (hot ? Math.round(Math.sin(this.time * 24)) : 0) - grow, h = b.h - 5;
    this.pad(x, y, b.w - 2, h, can ? rgb('#ffe9a0') : rgb('#e9bd86'), null, can ? C.gold : C.line);
    p.items.forEach((it, i) => {
      const two = p.items.length > 2, cx = x + 11 + (i % 2) * 22, cy = y + (two ? 16 + Math.floor(i / 2) * 16 : 25);
      this.put(`m-${it.dish}`, cx, cy, { alpha: it.q ? 1 : 0.55 }); if (it.q) this.put('haken', cx + 6, cy, { sx: 0.7, sy: 0.7 });
    });
    this.bar(x + 4, y + h - 4, b.w - 10, share, share > 0.5 ? C.green : share > 0.2 ? C.orange : C.red);
    this.put('taube', x + b.w - 14 + k * 30, y - 9 - k * 60, { sx: 0.8, sy: 0.8, flip: true }, 'idle', k > 0.02 || Math.sin(this.time * 1.7) > 0.8 ? this.time : 0);
  }

  private chef({ day }: Scene) {
    const { l, r } = this, { s } = day, c = l.chef, full = s.flow >= 1, x = c.x + c.w / 2, y = l.tray.y + l.tray.h - 6;
    if (full || s.magic > 0) { const p = 1 + Math.sin(this.time * 6) * 0.08; r.disc(x, y - 16, 20 * p, 20 * p, C.gold, 0.55); r.disc(x, y - 16, 15 * p, 15 * p, rgb('#fff3b8'), 0.7); if (Math.random() < 0.12) this.spark(x, y - 18, 2, 'funkel', 24); }
    const busy = !!s.cup?.held || (s.bowl?.turns ?? 0) > 0 || this.pops.size > 0, clip = this.joy > 0 || s.magic > 0 ? 'joy' : busy ? 'work' : 'idle';
    this.put('nelke', x, y + 2, {}, clip);
    if (s.streak > 2) { const z = this.bounce('streak') + Math.min(0.3, s.streak / 100); const w = s.streak > 9 ? 24 : 18, tx = c.x + c.w - 9, ty = l.tray.y; this.pad(tx, ty, w, 11, s.streak > 9 ? C.gold : C.paper); r.text(`×${s.streak}`, tx + w / 2, ty + 5 - (z > 1.35 ? 1 : 0), { color: s.streak > 9 ? C.dark : C.red, shadow: null }); }
    this.pad(c.x + 2, y + 2, c.w - 4, 5, C.shade, null); const w = c.w - 6, share = s.magic > 0 ? s.magic / day.k.magic : s.flow;
    r.rectAt(c.x + 3, Math.round(y) + 3, Math.round(w * share), 3, full || s.magic > 0 ? C.gold : C.pink); r.rectAt(c.x + 3, Math.round(y) + 3, Math.round(w * share), 1, C.white, 0.5);
  }

  private trayRow(scene: Scene) {
    const { l, r } = this, { day } = scene, { s } = day, plan = day.assignment();
    this.pad(l.tray.x + 1, l.tray.y + l.tray.h - 12, l.tray.w - 2, 9, rgb('#c9d3e2'), rgb('#94a2ba'));
    s.tray.forEach((p, i) => {
      const b = l.plates[i], m = mid(b), y = b.y + b.h - 7;
      if (!p) { r.disc(m.x, y - 1, 10, 3, rgb('#94a2ba'), 0.8); return; }
      if (this.hidden.has(p.id)) return;
      const g = [plan.get(i)].find((q) => q && day.readable(q)), box = !g && day.packs(i) >= 0, on = box || (g && same(p.tops, g.tops)), z = this.bounce(`plate-${i}`), no = this.pops.get(`no-${i}`) ?? 0, hold = scene.hold?.plate === i ? clamp(scene.hold.t / 0.55) : 0;
      if (on) { const q = Math.sin(this.time * 6); r.disc(m.x, y - 5, 16 + q, 11 + q, C.gold, 0.55); r.disc(m.x, y - 5, 13 + q, 8 + q, rgb('#fff6cf'), 0.8); }
      this.food(p.dish, p.tops, m.x + Math.sin(no * 30) * 2, y, { s: z * (1 - hold * 0.5), alpha: g || box || s.guests.every((q) => q.phase !== 'wait') ? 1 : 0.8 });
      if (p.q < 3) r.rectAt(Math.round(m.x) + 9, y - 2, 3, 3, p.q === 2 ? rgb('#cfd6e6') : rgb('#b98a68'));
      if (g && !on) g.tops.filter((t) => !p.tops.includes(t)).forEach((t, n, a) => { const cx = m.x + (n - (a.length - 1) / 2) * 12, cy = b.y - 1; this.pad(cx - 6, cy - 6, 12, 12, C.paper); this.put(`c-${t}`, cx, cy + 2, { alpha: 0.6 + Math.sin(this.time * 6) * 0.3 }); });
      if (hold > 0) { this.put('eimer', m.x + 12, b.y + 6); this.bar(m.x - 9, b.y + 1, 18, hold, C.red); }
    });
  }

  private station(st: (typeof STATION_ORDER)[number], scene: Scene) {
    const { l, r } = this, { day } = scene, { s } = day, a = l.stations[st], b = a.box, m = mid(a.machine), suffix = a.small ? '-k' : '', z = a.small ? 0.71 : 1, base = this.base(b, a.small);
    const no = this.pops.get(`no-${st}`) ?? 0, sx = Math.sin(no * 30) * 2;
    this.pad(b.x, b.y, b.w, b.h, C.counter, C.counterLo, C.woodDark); r.rectAt(b.x + 1, b.y, b.w - 2, 1, C.counterHi);
    if (!stationOpen(day.setup.up, st)) {
      // Not bought yet: its outline waits on the counter.
      const x = b.x + b.w / 2, y = b.y + b.h / 2;
      this.put(`${st === 'eisen' ? 'st-platte' : 'st-schuessel'}${suffix}`, x, y + (st === 'eisen' ? -2 : 7), { tint: C.woodDark, flash: 0.85, alpha: 0.35 });
      this.put('schloss', x, y + 5); r.text(st === 'eisen' ? 'Waffeleisen' : 'Schüssel', x, b.y + b.h - 11, { color: C.cream, shadow: C.woodDark }); return;
    }
    if (st === 'tasse') {
      this.put(`st-tasse${suffix}`, m.x + sx, base, {});
      const c = s.cup, gx = Math.round(m.x + 3 * z) - 11, gy = base - 25 - Math.round(3 * z);
      if (c) {
        // The liquid sits behind the glass, with the target band drawn on it.
        const h = 23, line = CUP_LINE, band = day.k.band, fill = Math.min(1.08, c.fill), col = DRINK[c.dish] ?? C.wood, y = (v: number) => gy + 24 - v * h;
        r.rectAt(gx + 1, gy, 20, 24, rgb('#e4f4f8'), 0.55);
        for (let i = 0; i < fill * h; i++) { const in_ = Math.floor((24 - i) * 0.12); r.rectAt(gx + 1 + in_, Math.round(gy + 23 - i), 20 - in_ * 2, 1, i > fill * h - 3 ? mix(col, C.white, 0.35) : col); }
        r.rectAt(gx + 1, Math.round(y(line + band)), 20, Math.round(band * h), C.green, 0.42 + Math.sin(this.time * 8) * 0.12); r.rectAt(gx - 3, Math.round(y(line + band)), 4, Math.round(band * h) + 1, C.green); r.rectAt(gx + 21, Math.round(y(line + band)), 4, Math.round(band * h) + 1, C.green);
        this.put('glas', gx + 11, gy + 26);
        if (c.held) { r.rectAt(gx + 9, gy - Math.round(8 * z), 4, Math.max(1, Math.round(gy + 24 - fill * h - gy + 8 * z)), mix(col, C.white, 0.12)); if (Math.random() < 0.3) this.puff(gx + 11, gy); }
        if (fill > 1.03) { r.rectAt(gx - 2, gy + 6, 3, 19, col); r.rectAt(gx + 21, gy + 3, 3, 22, col); }
      }
    } else if (st === 'ofen') {
      this.put(`st-ofen${suffix}`, m.x + sx, base, {});
      const hot = s.oven.some(Boolean), w = Math.round(58 * z), wy = base - Math.round(28 * z);
      if (hot) r.rectAt(Math.round(m.x - w / 2), wy - 1, w, Math.round(23 * z), rgb('#ff8a34'), 0.32 + Math.sin(this.time * 7) * 0.06);
      s.oven.forEach((o, i) => { const p = this.slotAt('ofen', i, day); r.rectAt(Math.round(p.x) - 6, Math.round(p.y) + 4, 12, 1, rgb('#8a6a78')); if (o) this.baked(o, 'ofen', i, p.x, p.y + 3, day); });
      if (hot && Math.random() < 0.05) this.puff(m.x + 23 * z, base - 54 * z);
    } else if (st === 'eisen') {
      s.iron.forEach((o, i) => {
        const p = this.slotAt('eisen', i, day), two = s.iron.length > 1, k = two && !a.small ? '-k' : suffix;
        this.put(`st-platte${k}`, p.x + sx, p.y, {});
        if (!o) return;
        if (Math.random() < 0.06) this.puff(p.x, p.y - 6);
        this.baked(o, 'eisen', i, p.x, p.y + 3, day, !two);
      });
    } else {
      const bowl = s.bowl, y = m.y + (a.small ? 11 : 15);
      this.put(`st-schuessel${suffix}`, m.x + sx, y, {});
      if (bowl) {
        const col = BATTER[bowl.dish] ?? C.cream, cy = y - 16 * z, share = bowl.turns / bowl.need;
        r.disc(m.x, cy, 21 * z, 7.5 * z, col); r.disc(m.x, cy, 14 * z, 5 * z, mix(col, C.white, 0.25)); const q = bowl.turns * TAU;
        for (let i = 1; i < 7; i++) r.rectAt(Math.round(m.x + Math.cos(q - i * 0.35) * 13 * z), Math.round(cy + Math.sin(q - i * 0.35) * 5 * z), 2, 1, C.white, 0.7 - i * 0.1);
        this.put(`besen${suffix}`, m.x + Math.cos(q) * 12 * z, cy + Math.sin(q) * 4.5 * z + 1);
        this.bar(m.x - 17, b.y + b.h - 8, 34, share, C.pink);
        if (!bowl.turns) { const t = this.time * 3.5; for (let i = 0; i < 9; i++) r.rectAt(Math.round(m.x + Math.cos(t - i * 0.25) * 25 * z), Math.round(cy + Math.sin(t - i * 0.25) * 12 * z), i ? 2 : 4, i ? 2 : 4, C.white, 1 - i * 0.1); }
      }
    }
    for (const { id, box } of a.chips) {
      const need = day.rule?.dark ? 0 : day.missing(id), down = scene.pressed === `chip-${id}`, busy = st === 'tasse' ? !!s.cup && s.cup.dish !== id : st === 'schuessel' ? !!s.bowl : !(st === 'ofen' ? s.oven : s.iron).includes(null), z2 = this.bounce(`chip-${id}`), dy = down ? 1 : 0;
      this.pad(box.x, box.y + dy, box.w, box.h - 2, busy ? rgb('#e3cdb6') : need ? rgb('#fff0b8') : C.chip, busy ? rgb('#c9a98c') : need ? C.gold : C.chipLo);
      this.food(id, [], box.x + box.w / 2 - 1, box.y + dy + Math.min(box.h - 5, box.h / 2 + 9), { s: Math.min(1, z2), alpha: busy ? 0.6 : 1 });
      if (need) { this.pad(box.x + box.w - 9, box.y - 1 + dy, 10, 10, C.red, null, C.line); r.text(String(need), box.x + box.w - 3.5, box.y + 4 + dy, { shadow: null }); }
    }
    if (day.setup.team.length) for (const [id, home] of [['baecker', 'ofen'], ['barista', 'tasse']] as const) if (st === home && day.setup.team.some(([t]) => t === id)) this.put(id, b.x + 8, b.y + b.h - 1, { sx: 0.8, sy: 0.8 }, (s.timers[id] ?? 0) > 1 ? 'work' : 'idle');
    if (st === 'schuessel' && day.setup.team.some(([t]) => t === 'konditor')) this.put('konditor', b.x + 8, b.y + b.h - 1, { sx: 0.8, sy: 0.8 }, (s.timers.konditor ?? 0) > 1 ? 'work' : 'idle');
  }

  /** Dough turns golden, then dark. The bar says how long it stays perfect. */
  private baked(o: { dish: DishId; t: number; side: 0 | 1; q: Quality }, st: 'ofen' | 'eisen', slot: number, x: number, y: number, day: Day, big = false) {
    const need = dish(o.dish).time, w = st === 'ofen' ? day.k.oven : day.k.iron, over = o.t - need, raw = clamp(1 - o.t / need), q = day.done(o, st), flip = st === 'eisen' ? (this.flips.get(slot) ?? 0) : 0;
    const tint: Rgb | undefined = q === 0 ? C.burnt : q === 1 ? [0.55, 0.42, 0.4] : q === 2 ? [0.82, 0.7, 0.62] : raw > 0 ? C.raw : undefined, flash = q === 0 ? 0.75 : raw > 0 && !(st === 'eisen' && o.side) ? 0.25 + raw * 0.5 : raw > 0 ? raw * 0.3 : 0;
    this.food(o.dish, [], x, y - Math.sin(flip * Math.PI) * 14, { small: !big, tint, flash: tint && q ? 0 : flash, s: this.bounce(`${st}-${slot}`), sy: flip ? Math.abs(Math.cos(flip * Math.PI)) + 0.1 : 1 });
    if (q === 0) { if (Math.random() < 0.12) this.puff(x, y - 8, 'smoke'); return; }
    const by = y + (st === 'ofen' ? 3 : 5), wide = st === 'ofen' ? 11 : 20;
    if (over < 0) this.bar(x - wide / 2, by, wide, o.t / need, C.cream);
    else { this.bar(x - wide / 2, by, wide, over < w.perfect ? 1 - over / w.perfect : 1 - (over - w.perfect) / (w.burnt - w.perfect), over < w.perfect ? C.green : over < w.good ? C.orange : C.red); if (st === 'eisen' && !o.side) this.turn(x + (big ? 19 : 13), y - (big ? 22 : 17)); else if (over < w.perfect || this.time % 0.3 < 0.18) this.r.text('!', x, y - (big ? 40 : 30) - Math.abs(Math.sin(this.time * 7)) * 2, { color: over < w.perfect ? C.gold : C.red }); }
  }
  /** Round arrow: time to flip. */
  private turn(x: number, y: number) {
    y = Math.round(y - Math.abs(Math.sin(this.time * 7)) * 2); x = Math.round(x);
    this.pad(x - 7, y - 7, 14, 13, C.gold);
    ['..####.#', '.#....##', '#....###', '#.......', '#......#', '.#....#.', '..####..'].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') this.r.rectAt(x - 4 + i, y - 4 + j, 1, 1, C.line); }));
  }

  /* ------------------------------------------------ on top */
  private flying(dt: number) {
    for (const f of this.flights) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.t += dt / f.dur;
      const k = Math.min(1, f.t), e = ease.inOut(k) * 0.5 + k * 0.5;
      f.draw(lerp(f.x0, f.x1, e), lerp(f.y0, f.y1, e) - Math.sin(k * Math.PI) * f.lift, k);
      if (f.t >= 1) f.done?.();
    }
    this.flights = this.flights.filter((f) => f.t < 1);
  }
  private particles(dt: number) {
    const { r } = this;
    for (const b of this.bits) {
      b.t += dt; if (b.t < 0) continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 1 - dt * 1.5;
      const k = b.t / b.life, a = clamp((1 - k) * 2.5);
      if (b.kind === 'text') r.text(b.text!, b.x, b.y - 6, { color: b.color, alpha: a });
      else if (b.kind === 'sprite') this.put(b.sprite!, b.x, b.y, { sx: b.size * Math.min(1, k * 8 + 0.3), sy: b.size * Math.min(1, k * 8 + 0.3), alpha: a });
      else r.disc(b.x, b.y, b.size + k * 3, b.size + k * 3, b.kind === 'steam' ? C.steam : C.smoke, a * (b.kind === 'steam' ? 0.45 : 0.7));
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
    if (this.bits.length > 220) this.bits.splice(0, this.bits.length - 220);
  }
  private hand(h: { x: number; y: number }) { const q = Math.abs(Math.sin(this.time * 4)) * 4; this.r.ring(h.x, h.y, 13 + q, 13 + q, C.white, 0.8, 2); this.put('hand', h.x + 5, h.y + 13 + q); }
  /** Plate, coin pile or chair next to a point in the room. */
  seatNear(x: number, y: number, day: Day, ok: (i: number) => boolean, reach = 24) {
    let best = -1, d = reach;
    day.seats.forEach((s, i) => { if (!ok(i)) return; for (const [px, py] of [[s.x, s.y], [s.px, s.py]]) { const q = this.tile(px, py), n = Math.hypot(q.x - x, q.y - 12 - y); if (n < d) { d = n; best = i; } } });
    return best;
  }
  resize(v: Parameters<typeof layout>[0], day: Day) { this.l = layout(v, day.setup.menu, day.setup.toppings, day.k.tray, day.setup.room.d); }
}
