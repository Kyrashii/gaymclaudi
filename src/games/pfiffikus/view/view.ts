import { TAU, clamp, damp, ease, hash2 } from '@kit/math';
import { Renderer, rgb, type Rgb } from '@kit';
import { Cell, T, type WorldId } from '../sim/level';
import { spikeSide } from '../sim/hero';
import { TABLES, TOP, type Seat } from '../levels/gaeste';
import { BOSS_NAMES } from '../sim/bosses';
import { type Ev, type Foe, type World } from '../sim/world';
import { STEAMS, type SkinId, type SteamId } from '../ui/skins';
import type { Shade } from '../geist';
import { C, LOOKS, type Look } from './look';
import { HIGH, WIDE, paintCave, paintFar, type Strip } from './far';
import { CHUNK, PAD, Painter, paintCloth, paintSky } from './paint';
import type { Controls } from './controls';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; size: number; color: Rgb; kind: 'bit' | 'puff' | 'star' | 'heart'; drag: number }
interface Ring { x: number; y: number; r: number; age: number; life: number; color: Rgb }
interface Deco { sheet: string; x: number; y: number; flip: boolean; front: boolean; sway: number; light: boolean }
interface Ghost { x: number; y: number; frame: number; flip: boolean; age: number }
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const { sin, cos, abs, floor, round, max, min, hypot } = Math;
const mod = (v: number, n: number) => ((v % n) + n) % n;

export interface Frame { hud: boolean; controls: Controls | null; skin: SkinId; alpha: number; /** Extra text over the picture. */ hint?: string; /** Everybody at the long table. */ party?: Seat[]; /** Look of the guest that is lost in this level. */ guest?: string; /** Takes the place of the sugar count. */ note?: string | null; /** Game pixels at the bottom that a menu covers. */ panel?: number; /** Map screens: what every tea light stands for. */ nodes?: MapNode[]; steam?: SteamId; /** An earlier visit that runs along. */ shade?: Shade | null; /** Steam tower: height now, and the best climb. */ tower?: { metres: number; best: number; base: number } | null }
export interface MapNode { state: 'zu' | 'offen' | 'fertig'; here: boolean }

/** Draws a World and turns its events into sparkle. The rules never look in here. */
export class View {
  notes: { text: string; x: number; y: number; age: number; color: Rgb }[] = [];
  private steamId: SteamId = 'weiss';
  bits: Bit[] = []; rings: Ring[] = []; ghosts: Ghost[] = []; decor: Deco[][] = [];
  camX = 0; camY = 0; time = 0; shake = 0; freeze = 0; flash = 0; iris = 1;
  private lookX = 0; private lookY = 0;
  private world: World | null = null;
  private look: Look = LOOKS.wiese;
  private painter: Painter | null = null;
  private painted = new Map<string, boolean>();
  private skyFor = '';
  private anim = 'idle'; private animT = 0; private squash = 1; private squashV = 0;
  private fakeAlpha = 1; private lampPop = 0; private springs = new Map<number, number>(); private bubbles = new Map<number, number>();
  private trail: { x: number; y: number; ground: boolean }[] = [];
  private gunPop = new Map<number, number>();
  private bossShown = 0; private boundary = 0; private sugarPop = 0; private spoonPop = [0, 0, 0]; private heartPop = 0; private flame = 0;
  private hx = 0; private hy = 0; private px = 0; private py = 0;
  private cloth = '';

  constructor(readonly r: Renderer) {}

  /** A new level. Pictures of the old one are dropped. */
  open(w: World) {
    for (const k of this.painted.keys()) this.r.dropImage(k);
    this.painted.clear();
    this.world = w; this.look = LOOKS[w.def.world]; this.painter = new Painter(w.level); this.r.setImage('deep', this.painter.deep);
    this.bits = []; this.notes = []; this.rings = []; this.ghosts = []; this.shake = this.freeze = this.flash = 0; this.iris = 0; this.bossShown = 0; this.fakeAlpha = 1;
    this.plant(); this.snap(w);
    for (let i = floor(this.camX / 256) - 1; i <= floor((this.camX + 520) / 256); i++) this.paint(i);
  }
  /** Camera and memory of positions jump to the hero. */
  snap(w: World) { this.lookX = 0; this.px = this.hx = w.hero.x; this.py = this.hy = w.hero.y; this.lookY = w.hero.y; this.aim(w, 0, true); }
  /** Before every step of the rules, so that drawing can slide between two steps. */
  mark(w: World) { this.px = w.hero.x; this.py = w.hero.y; }

  private paint(i: number) {
    if (!this.painter || !this.world || i < 0 || i * CHUNK >= this.world.level.w) return false;
    let did = false;
    for (const fake of [false, true]) { const k = `${fake ? 'f' : 'c'}${i}`; if (this.painted.has(k)) continue; const p = this.painter.chunk(i, fake); this.painted.set(k, !!p); if (p) { this.r.setImage(k, p.color, p.normal); did = true; } }
    return did;
  }

  private plant() {
    const w = this.world!, l = w.level, lk = this.look, rnd = (x: number, y: number, s: number) => hash2(x, y, s + w.def.name.length);
    this.decor = Array.from({ length: Math.ceil(l.w / CHUNK) }, () => []);
    const busy = new Set<string>(), mark = (x: number, y: number, r = 0) => { for (let i = -r; i <= r; i++) busy.add(`${floor(x / T) + i},${floor((y - 1) / T)}`); };
    for (const s of [l.start, ...l.lamps, ...l.springs, ...l.signs, ...l.fans]) mark(s.x, s.y, 1);
    if (l.exit) mark(l.exit.x, l.exit.y, 2);
    for (const g of l.guns) for (let i = 0; i < 4; i++) mark(g.x, g.y + i * T, 1);
    for (const s of [...l.sugar, ...l.spoons, ...l.keys]) { mark(s.x, s.y); mark(s.x, s.y + T); mark(s.x, s.y + 2 * T); }
    const rock = (x: number, y: number) => { const c = l.at(x, y); return c === Cell.Solid || c === Cell.Ice || c === Cell.Honey; }, clear = (x: number, y: number) => l.at(x, y) === Cell.Air;
    let gap = 0;
    for (let x = 0; x < l.w; x++) { gap--; for (let y = 1; y < l.h; y++) {
      if (l.at(x, y) === Cell.Solid && clear(x, y - 1) && !busy.has(`${x},${y - 1}`)) {
        const q = rnd(x, y, 11), jit = (rnd(x, y, 12) - 0.5) * 8, X = x * T + 8 + jit, Y = y * T + 2, flat = rock(x - 1, y) && rock(x + 1, y) && clear(x - 1, y - 1) && clear(x + 1, y - 1), put = (list: string[], front: boolean, light = false) => { const s = list[floor(rnd(x, y, 13) * list.length)]; this.decor[floor(x / CHUNK)].push({ sheet: s, x: X, y: Y, flip: rnd(x, y, 14) > 0.5, front, sway: rnd(x, y, 15) * TAU, light: light || /fackel|pilz-2|kristall|anis/.test(s) }); };
        let room = 0; while (room < 6 && l.at(x, y - 1 - room) === Cell.Air) room++;
        if (flat && gap < 0 && q < 0.2 && room > 4) { put(lk.tall, false); gap = 5; } else if (flat && q < 0.4 && room > 1) put(lk.low, false); else if (q < 0.72) put(lk.grass, q > 0.62);
      }
      if (lk.hang.length && rock(x, y - 1) && clear(x, y) && clear(x, y + 1) && clear(x, y + 2) && rnd(x, y, 21) < 0.06) this.decor[floor(x / CHUNK)].push({ sheet: lk.hang[0], x: x * T + 8, y: y * T - 2, flip: false, front: false, sway: 0, light: false });
    } }
  }

  /* ------------------------------------------------------------ little things that fly */
  private add(b: Partial<Bit> & { x: number; y: number }) { if (this.bits.length < 420) this.bits.push({ vx: 0, vy: 0, g: 0, age: 0, life: 0.5, size: 2, color: C.white, kind: 'bit', drag: 3, ...b }); }
  burst(x: number, y: number, n: number, color: Rgb, speed = 70, o: Partial<Bit> = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.8); this.add({ x, y, vx: cos(a) * v, vy: sin(a) * v, color, size: Math.random() < 0.4 ? 3 : 2, ...o, life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.6) }); } }
  puff(x: number, y: number, n: number, vx = 0, vy = 0, size = 5, spread = 20) { const { colors, shape } = STEAMS[this.steamId]; for (let i = 0; i < n; i++) { const c = rgb(colors.length ? colors[floor(Math.random() * colors.length)] : this.look.steam); if (shape !== 'puff' && i % 2 === 0) { this.add({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: vx * 0.5 + (Math.random() - 0.5) * spread, vy: vy * 0.5 + (Math.random() - 0.5) * spread, g: -20, size: 3, life: 0.5 + Math.random() * 0.4, color: c, kind: shape, drag: 4 }); continue; } this.add({ x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 5, vx: vx * (0.4 + Math.random() * 0.8) + (Math.random() - 0.5) * spread, vy: vy * (0.4 + Math.random() * 0.8) + (Math.random() - 0.5) * spread, g: -14, size: size * (0.6 + Math.random() * 0.7), life: 0.35 + Math.random() * 0.3, color: c, kind: 'puff', drag: 5 }); } }
  /** Words that float up for a moment. */
  note(text: string, x: number, y: number, color: Rgb = C.cream) { this.notes.push({ text, x, y, age: 0, color }); }
  private kick(v: number) { this.squashV = v; }
  private rumble(v: number) { this.shake = max(this.shake, v); }

  on(e: Ev, w: World) {
    const h = w.hero, crumbs = rgb('#e0a862'), body = rgb(this.look.cap[1]);
    switch (e.t) {
      case 'jump': this.puff(h.x, h.y, 4, 0, 10, 4, 34); this.kick(5); break;
      case 'walljump': this.puff(h.x - h.face * 6, h.y - 6, 5, -h.face * 40, 0, 4); this.kick(4); break;
      case 'land': this.puff(h.x - 5, h.y, 2, -40, 0, 3, 8); this.puff(h.x + 5, h.y, 2, 40, 0, 3, 8); this.burst(h.x, h.y - 1, 3, body, 40, { g: 200, life: 0.35 }); this.kick(-4.5); break;
      case 'thud': this.rumble(4); this.freeze = 0.04; this.rings.push({ x: h.x, y: h.y, r: 26, age: 0, life: 0.3, color: C.white }); this.puff(h.x - 6, h.y - 1, 5, -110, -6, 5, 20); this.puff(h.x + 6, h.y - 1, 5, 110, -6, 5, 20); this.kick(-8); break;
      case 'dash': this.puff(h.x - h.face * 8, h.y - 8, 9, -h.face * 130, 0, 6); this.rumble(1.5); this.freeze = 0.03; break;
      case 'updash': this.puff(h.x, h.y - 2, 10, 0, 130, 6); this.rumble(1.5); this.freeze = 0.03; this.kick(6); break;
      case 'pound': this.puff(h.x, h.y - 16, 4, 0, -40, 4); break;
      case 'chain': this.note(`${e.n === 5 ? 'Riesenkette' : `${e.n}er-Kette`}! +${e.n}`, e.x, e.y, C.gold); this.sugarPop = 1; this.burst(e.x, e.y, 6 + (e.n ?? 0) * 3, C.white, 110, { g: 300, life: 0.7 }); break;
      case 'gast': this.trail = []; this.burst(e.x, e.y, 22, C.pink, 120, { life: 0.9, kind: 'star' }); this.puff(e.x, e.y, 8, 0, -10, 6, 60); this.rings.push({ x: e.x, y: e.y, r: 34, age: 0, life: 0.4, color: C.cream }); break;
      case 'load': this.gunPop.set(w.level.guns.findIndex((g) => g.x === e.x && g.y === e.y), this.time); this.puff(e.x, e.y, 4, 0, 0, 3, 40); break;
      case 'cannon': { this.rumble(3); this.freeze = 0.03; const dx = h.vx / 335, dy = h.vy / 335; this.puff(e.x + dx * 14, e.y + dy * 14, 12, dx * 90, dy * 90, 6, 60); this.burst(e.x + dx * 14, e.y + dy * 14, 12, C.pink, 120, { kind: 'star', life: 0.6 }); this.rings.push({ x: e.x, y: e.y, r: 28, age: 0, life: 0.3, color: C.cream }); break; }
      case 'spring': { const i = w.level.springs.findIndex((s) => s.x === e.x && s.y === e.y); this.springs.set(i, this.time); this.kick(9); this.burst(e.x, e.y - 10, 8, C.pink, 80); break; }
      case 'bubble': this.burst(e.x, e.y - 8, 12, C.white, 80, { kind: 'puff', size: 4, life: 0.4 }); this.rings.push({ x: e.x, y: e.y - 8, r: 20, age: 0, life: 0.3, color: C.white }); this.freeze = 0.03; break;
      case 'crumble': if (e.tiles?.length) { this.rumble(3); this.freeze = 0.045; for (const i of e.tiles) this.burst((i % w.level.w) * T + 8, floor(i / w.level.w) * T + 8, 8, i % 2 ? crumbs : C.brown, 95, { g: 320, life: 0.7, drag: 1.2 }); } else this.burst(e.x, e.y, 3, crumbs, 30, { g: 200 }); break;
      case 'key': this.burst(e.x, e.y - 8, 16, C.blue, 90, { kind: 'star' }); this.rings.push({ x: e.x, y: e.y - 8, r: 30, age: 0, life: 0.4, color: C.blue }); break;
      case 'unlock': this.rumble(4); for (const i of e.tiles ?? []) this.burst((i % w.level.w) * T + 8, floor(i / w.level.w) * T + 8, 8, i % 2 ? C.gold : C.blue, 90, { g: 260, life: 0.7 }); break;
      case 'sugar': this.sugarPop = 1; this.burst(e.x, e.y, 4, C.white, 55, { life: 0.35, kind: 'star' }); break;
      case 'spoon': this.spoonPop[e.n ?? 0] = 1; this.freeze = 0.1; this.burst(e.x, e.y, 28, C.gold, 130, { life: 0.9, kind: 'star' }); this.rings.push({ x: e.x, y: e.y, r: 46, age: 0, life: 0.5, color: C.gold }, { x: e.x, y: e.y, r: 28, age: 0, life: 0.35, color: C.white }); break;
      case 'lamp': this.lampPop = 1; this.heartPop = 1; this.burst(e.x, e.y - 12, 20, C.ember, 80, { g: -60, life: 0.9 }); this.rings.push({ x: e.x, y: e.y - 8, r: 40, age: 0, life: 0.5, color: C.gold }); break;
      case 'pop': this.rumble(3); this.freeze = 0.055; this.burst(e.x, e.y, 14, crumbs, 120, { g: 260, life: 0.6 }); this.puff(e.x, e.y, 6, 0, 0, 6, 70); this.rings.push({ x: e.x, y: e.y, r: 22, age: 0, life: 0.22, color: C.white }); break;
      case 'squish': this.kick(9); this.burst(e.x, e.y, 6, C.pink, 70); break;
      case 'splat': { const c = { schnee: C.white, honig: rgb('#ffb52e'), toast: crumbs, tasse: C.cream, bohne: C.brown, zapfen: C.blue, wiese: rgb('#e0466a'), eis: C.blue, kakao: rgb('#ee7a34'), stachel: C.violet, pfeffer: C.brown, sahne: C.pink, makro: C.violet, kirsche: C.red, blitz: C.gold }[e.kind ?? ''] ?? C.white; this.burst(e.x, e.y, e.kind === 'pfeffer' ? 4 : 8, c, 75, { g: 220, life: 0.45 }); break; }
      case 'clank': this.burst(e.x, e.y, 6, C.white, 90, { life: 0.25 }); this.rumble(1.5); break;
      case 'ouch': this.rumble(6); this.flash = 0.25; this.freeze = 0.09; this.heartPop = 1; this.burst(e.x, e.y - 8, 12, C.red, 110); break;
      case 'poof': this.rumble(5); this.freeze = 0.05; this.heartPop = 1; if (e.kind === 'liquid') this.burst(h.x, h.y - 4, 22, rgb(this.look.liquid[1]), 130, { g: 380, vy: -90, life: 0.7 }); this.puff(h.x, h.y - 8, 12, 0, -30, 7, 80); break;
      case 'back': this.snapSoft(w); this.puff(h.x, h.y - 8, 10, 0, -20, 6, 60); this.iris = min(this.iris, 0.35); break;
      case 'dead': this.puff(h.x, h.y - 8, 16, 0, -30, 7, 110); break;
      case 'won': this.burst(h.x, h.y - 12, 40, C.gold, 150, { kind: 'star', life: 1.2, g: 60 }); this.rings.push({ x: h.x, y: h.y - 10, r: 70, age: 0, life: 0.7, color: C.gold }); break;
      case 'bosswake': this.bossShown = 0.01; this.rumble(5); break;
      case 'bosshit': this.rumble(8); this.freeze = 0.13; this.burst(e.x, e.y, 26, C.gold, 170, { life: 0.8, kind: 'star' }); this.rings.push({ x: e.x, y: e.y, r: 60, age: 0, life: 0.4, color: C.white }); break;
      case 'bossdown': this.rumble(12); this.freeze = 0.35; this.flash = 0.2; for (const q of [40, 80, 130]) this.rings.push({ x: e.x, y: e.y, r: q, age: 0, life: 0.4 + q / 200, color: C.gold }); this.burst(e.x, e.y, 90, C.gold, 210, { life: 1.6, kind: 'star', g: 50 }); break;
      case 'bossland': this.rumble(6); this.puff(e.x - 14, e.y - 2, 6, -120, -6, 6); this.puff(e.x + 14, e.y - 2, 6, 120, -6, 6); break;
      case 'jet': this.rumble(3); break;
      case 'charge': this.burst(e.x, e.y - 14, 6, C.red, 60); break;
    }
  }
  private snapSoft(w: World) { this.px = this.hx = w.hero.x; this.py = this.hy = w.hero.y; }

  private aim(w: World, dt: number, now = false) {
    const { r } = this, h = w.hero, W = r.width || 300, H = this.viewH, l = w.level, boss = w.boss?.awake ? w.boss : null;
    this.lookX = now ? 0 : damp(this.lookX, clamp(h.face * W * 0.12 + h.vx * 0.16, -W * 0.22, W * 0.22), 3.2, dt);
    // The picture only moves up when the kettle lands somewhere or leaves the middle.
    const top = this.lookY - H * 0.24, low = this.lookY + H * 0.1;
    if (h.ground || h.fan) this.lookY = now ? this.hy : damp(this.lookY, this.hy, 6, dt); else if (this.hy < top) this.lookY += this.hy - top; else if (this.hy > low) this.lookY += this.hy - low;
    let x = this.hx + this.lookX - W / 2, y = this.lookY - H * (w.def.tower ? 0.66 : 0.6);
    if (boss) { const a = boss.arena, mid = (a.x0 + a.x1) / 2, room = max(0, (a.x1 - a.x0 + 24 - W) / 2); x = clamp(this.hx * 0.6 + boss.x * 0.4 - W / 2, mid - room - W / 2, mid + room - W / 2); }
    const lw = l.w * T; x = lw < W ? (lw - W) / 2 : clamp(x, 0, lw - W);
    y = min(y, l.h * T + 26 - H);
    if (now) { this.camX = x; this.camY = y; } else { this.camX = damp(this.camX, x, boss ? 4 : 11, dt); this.camY = damp(this.camY, y, 11, dt); }
  }
  viewH = 300;
  private farFor = ''; private strips: Strip[] = [];

  draw(w: World, dt: number, f: Frame) {
    const { r } = this, h = w.hero, t = (this.time += dt), at = r.atlas, lk = this.look, l = w.level;
    // The renderer takes its size over in end(), so ask the canvas.
    const VW = r.gl.canvas.width, VH = r.gl.canvas.height;
    this.viewH = max(90, VH - (f.controls?.panel ?? f.panel ?? 0));
    const a = f.alpha; this.hx = this.px + (h.x - this.px) * a; this.hy = this.py + (h.y - this.py) * a; if (hypot(h.x - this.px, h.y - this.py) > 24) { this.hx = h.x; this.hy = h.y; }
    this.aim(w, dt); this.steamId = f.steam ?? 'weiss';
    this.shake = max(0, this.shake - dt * 18); this.flash = max(0, this.flash - dt); this.iris = min(1, this.iris + dt * 2.2);
    for (const k of ['lampPop', 'sugarPop', 'heartPop'] as const) this[k] = max(0, this[k] - dt * 3.5);
    this.spoonPop = this.spoonPop.map((v) => max(0, v - dt * 1.4));
    const sh = calm?.matches ? 0 : this.shake, cx = round(this.camX + sin(t * 71) * sh * 0.5), cy = round(this.camY + cos(t * 83) * sh * 0.5);
    r.begin(cx, cy);
    const i0 = floor(cx / 256), i1 = floor((cx + VW) / 256);
    for (let i = i0; i <= i1; i++) this.paint(i);
    if (!this.paint(i1 + 1)) this.paint(i0 - 1);

    this.backdrop(w, t, cx, cy, VW);
    const x0 = floor(cx / T) - 1, x1 = floor((cx + VW) / T) + 1, y0 = max(-1, floor(cy / T) - 1), y1 = min(l.h, floor((cy + this.viewH) / T) + 1);

    /* scenery behind */
    const decor = (front: boolean) => { for (let i = i0 - 1; i <= i1 + 1; i++) for (const d of this.decor[i] ?? []) if (d.front === front) { if (d.x < cx - 60 || d.x > cx + VW + 60) continue; const near = abs(d.x - h.x) < 14 && abs(d.y - h.y) < 12 ? clamp(h.vx / 160, -0.5, 0.5) : 0; r.sprite(at.look(d.sheet, 'idle', 0).frame, d.x, d.y, { flip: d.flip, rot: d.sheet.includes('gras') || d.sheet.includes('-ei-') ? sin(t * 1.6 + d.sway) * 0.07 + near : 0 }); if (d.light) r.light(d.x, d.y - 12, 34 + sin(t * 6 + d.sway) * 2, d.sheet.includes('fackel') || d.sheet.includes('anis') ? C.ember : C.mint, 0.6, 0.5); } };
    decor(false);
    for (const s of l.signs) r.sprite(at.look('schild', 'idle', 0).frame, s.x, s.y);
    for (const q of l.fans) this.fan(q, w, t);

    /* rock */
    for (let i = i0; i <= i1; i++) if (this.painted.get(`c${i}`)) r.image(`c${i}`, 0, 0, min(CHUNK, l.w - i * CHUNK) * T, (l.h + PAD) * T, i * 256, 0);
    this.beyond(w, x0, x1, cy);
    this.tiles(w, t, x0, x1, y0, y1);
    w.terrain.movers.forEach((m, i) => { if (m.x < cx - 40 || m.x > cx + VW + 40) return; const d = l.movers[i]; for (let q = 0; q <= 1; q += 1 / max(1, floor(hypot(d.bx - d.ax, d.by - d.ay) / 10))) r.rect(d.ax + (d.bx - d.ax) * q, d.ay + (d.by - d.ay) * q + 5, 2, 2, C.white, 0.35); r.sprite(at.look('keksflug', 'idle', 0).frame, m.x, m.y, {}); });

    if (f.party) this.party(f.party, w, t, cx, VW);
    if (f.guest) this.guest(f.guest, w, t);
    this.guns(w, t, cx, VW); this.wind(w, t, x0, x1, y0, y1);
    /* things */
    l.lamps.forEach((s, i) => { const node = f.nodes?.[i], on = node ? node.state === 'fertig' : i <= w.lamp, pop = i === w.lamp ? this.lampPop : 0; r.sprite(at.look(on ? 'stoevchen-an' : 'stoevchen-aus', 'idle', t + i).frame, s.x, s.y, { sy: 1 + sin(pop * 9) * pop * 0.25, sx: 1 - sin(pop * 9) * pop * 0.2 }); if (on) { r.light(s.x, s.y - 9, 62 + sin(t * 8 + i) * 2, C.ember, 0.85, 0.5); if (Math.random() < dt * 2) this.add({ x: s.x, y: s.y - 14, vy: -18, color: C.gold, size: 1, life: 0.9, drag: 0 }); } if (node && !node.here) { if (node.state === 'zu') r.onTop(() => r.sprite(at.look('schloss', 'idle', 0).frame, s.x, s.y - 24, { sx: 0.75, sy: 0.75 })); else if (node.state === 'offen') this.arrow(s.x, s.y - 26 + sin(t * 4) * 3, C.gold); } });
    if (l.exit) { r.sprite(at.look('tasse-ziel', 'idle', t).frame, l.exit.x, l.exit.y); r.light(l.exit.x, l.exit.y - 14, 56, C.gold, 0.6, 0.6); if (Math.random() < dt * 7) this.add({ x: l.exit.x + (Math.random() - 0.5) * 18, y: l.exit.y - 20, vy: -22, vx: sin(t * 3) * 6, size: 4, life: 0.9, kind: 'puff', color: C.cream, drag: 0.6 }); if (w.phase !== 'won') this.arrow(l.exit.x, l.exit.y - 40 + sin(t * 4) * 3, C.gold); }
    l.sugar.forEach((s, i) => { if (w.gotSugar.has(i)) return; const p = w.pulled.get(i), x = p?.x ?? s.x, y = p ? p.y + 5 : s.y - 3 + sin(t * 3 + s.x * 0.05) * 1.5; if (x < cx - 9 || x > cx + VW + 9) return; r.sprite(at.look('zucker', 'idle', t + s.x * 0.013).frame, x, y); });
    l.spoons.forEach((s, i) => { if (w.gotSpoons.has(i) || s.x < cx - 40 || s.x > cx + VW + 40) return; const y = s.y - 2 + sin(t * 2.4) * 2; r.light(s.x, y - 9, 44 + sin(t * 4) * 4, C.gold, 0.8, 0.6); r.disc(s.x, y - 9, 13 + sin(t * 4), 13 + sin(t * 4), C.gold, 0.16); r.sprite(at.look('loeffel', 'idle', t).frame, s.x, y, {}); if (Math.random() < dt * 4) this.add({ x: s.x + (Math.random() - 0.5) * 20, y: y - 9 + (Math.random() - 0.5) * 20, color: C.gold, kind: 'star', size: 2, life: 0.5, vy: -8 }); });
    l.keys.forEach((s, i) => { if (!w.terrain.keys[i]) { r.light(s.x, s.y - 8, 36, C.blue, 0.6); r.sprite(at.look('zange', 'idle', t).frame, s.x, s.y); } });
    for (let i = 0; i < w.terrain.held; i++) { const q = t * 2 + i * 2.1; r.sprite(at.look('zange', 'idle', t + i).frame, this.hx - h.face * 13 + cos(q) * 3, this.hy - 12 + sin(q) * 3 - i * 8); }
    l.springs.forEach((s, i) => { const since = t - (this.springs.get(i) ?? -9); r.sprite(at.look('feder', since < 0.3 ? 'boing' : 'idle', since).frame, s.x, s.y); });
    l.bubbles.forEach((s, i) => { const wait = w.terrain.bubbles[i], y = s.y - 8 + sin(t * 2.2 + i) * 2; if (wait > 0) { r.ring(s.x, y, 8, 8, C.white, 0.25, 1); return; } const q = 8 + sin(t * 4 + i) * 0.6; r.disc(s.x, y, q + 2, q + 2, C.white, 0.2); r.disc(s.x, y, q, q, C.cream, 0.45); r.ring(s.x, y, q, q, C.white, 0.95, 1); r.rect(s.x - 3, y - 3, 3, 2, C.white, 1); r.light(s.x, y, 28, C.white, 0.35); });
    if (w.boss) this.boss(w, t, dt);
    for (const e of w.foes) if (!e.gone && e.x > cx - 40 && e.x < cx + VW + 40) this.foe(e, w, t);
    for (const j of w.jets) this.jet(j, w, t);
    for (const p of w.puddles) { const k = min(1, p.life * 2); r.disc(p.x, p.y, p.w * k, 3, rgb('#c97a1c')); r.disc(p.x, p.y - 1, (p.w - 2) * k, 2, rgb('#ffc94f')); }
    if (f.shade) { const g = f.shade; r.sprite(at.look(`held-${f.skin}`, g.pose, t).frame, g.x, g.y + 0.5, { flip: g.flip, tint: C.blue, flash: 0.5, alpha: 0.52 }); }
    if (f.tower) this.record(w, f.tower);
    this.hero(w, t, dt, f.skin);
    for (const s of w.shots) this.shot(s, w, t);
    this.liquids(w, t, x0, x1, y0, y1);

    /* walls that are not there */
    const inFake = [0, 6, 12].some((q) => l.at(floor(h.x / T), floor((h.y - q) / T)) === Cell.Fake); this.fakeAlpha = damp(this.fakeAlpha, inFake ? 0.22 : 1, 10, dt);
    for (let i = i0; i <= i1; i++) if (this.painted.get(`f${i}`)) r.image(`f${i}`, 0, 0, min(CHUNK, l.w - i * CHUNK) * T, (l.h + PAD) * T, i * 256, 0, { alpha: this.fakeAlpha });
    decor(true);
    this.particles(dt);
    this.weather(t, VW);
    if (f.hud) for (const s of l.signs) if (abs(s.x - h.x) < 34 && abs(s.y - h.y) < 40) this.bubble(s.text, s.x, s.y - 30);

    r.onTop(() => {
      if (this.flash > 0) r.rectAt(0, 0, VW, this.viewH, C.red, this.flash * 0.9);
      if (this.iris < 1) this.curtain(VW);
      if (f.controls) this.controls(f.controls, w, VW, VH, t);
      if (f.hud) this.hud(w, t, VW, f);
    });
    const dim = w.def.dark ? lk.dark : lk.ambient;
    r.end({ ambient: dim, haze: lk.haze, vignette: lk.vignette + (w.def.dark ? 0.2 : 0), clear: rgb(lk.sky[0]) });
  }

  /* ------------------------------------------------------------ parts */
  private backdrop(w: World, t: number, cx: number, cy: number, VW: number) {
    const { r } = this, lk = this.look, at = r.atlas, H = this.viewH, key = `${w.def.world}${H}`;
    if (this.skyFor !== key) { this.skyFor = key; r.setImage('sky', paintSky(w.def.world, H)); }
    if (w.def.dark) {
      if (this.farFor !== `${w.def.world}-innen`) { this.farFor = `${w.def.world}-innen`; r.setImage('cave', paintCave(w.def.world)); }
      // Inside: the same rock, further back.
      const q = 0.5, ox = mod(cx * q, 256), oy = mod(cy * q, 256);
      for (let y = -oy; y < H; y += 256) for (let x = -ox; x < VW; x += 256) r.imageAt('deep', 0, 0, 256, 256, round(x), round(y), { tint: [0.62, 0.6, 0.72] });
      for (const [k, tint] of [[0.62, 0.72], [0.78, 1]] as const) { const dy = k < 0.7 ? 60 : 0, X = mod(cx * k + dy * 3, WIDE), Y = mod(cy * k + dy, 256); for (let y = -Y; y < H; y += 256) for (let x = -X; x < VW; x += WIDE) r.imageAt('cave', 0, 0, WIDE, 256, round(x), round(y), { tint: [tint, tint, tint] }); }
      return;
    }
    if (this.farFor !== w.def.world) { this.farFor = w.def.world; this.strips = [paintFar(w.def.world, 0), paintFar(w.def.world, 1)]; this.strips.forEach((q, i) => r.setImage(`far${i}`, q.image)); }
    for (let x = 0; x < VW; x += 32) r.imageAt('sky', 0, 0, 32, H, x, 0, { glow: 0.5 });
    if (w.def.world === 'eis' || w.def.world === 'kakao') for (let i = 0; i < 40; i++) { const x = mod(hash2(i, 1, 5) * 700 - cx * 0.02, VW + 10), y = hash2(i, 2, 5) * H * 0.5; r.rectAt(round(x), round(y), 1, 1, C.white, 0.35 + 0.5 * abs(sin(t * 1.3 + i))); }
    if (w.def.world === 'wiese') { const x = VW * 0.24, y = H * 0.2; r.disc(cx + x, cy + y, 26, 26, C.cream, 0.4); r.disc(cx + x, cy + y, 19, 19, rgb('#fff6c8'), 1); }
    if (w.def.world === 'eis') for (let q = 0; q < 3; q++) for (let x = 0; x < VW; x += 4) { const y = H * (0.16 + q * 0.07) + sin(x * 0.02 + t * 0.4 + q * 2 + cx * 0.001) * 14, k = 0.1 + 0.08 * sin(x * 0.05 + t + q); r.rectAt(x, round(y), 4, 26 + q * 6, [C.mint, C.blue, C.violet][q], max(0, k)); }
    const bright = w.def.world === 'wiese' || w.def.world === 'sahne' ? 0.95 : 0.35;
    if (w.def.world !== 'honig') for (let i = 0; i < 5; i++) { const gap = 150, sp = 0.05 + (i % 2) * 0.03, x = mod(i * gap + hash2(i, 3, 1) * 60 - cx * sp + t * (2 + i % 3), gap * 5) - 90, y = H * (0.1 + hash2(i, 4, 1) * 0.3); r.spriteAt(at.look(`wolke-${1 + (i % 2)}`, 'idle', 0).frame, round(x), round(y), { alpha: bright, sx: i % 3 ? 1 : -1 }); }
    // Rows of hills. The horizon follows the camera only a little.
    const base = H * 0.7, off = (w.level.h * T + 26 - H - cy);
    lk.far.forEach((f, n) => {
      const strip = this.strips[n], y = round(base - f.lift + off * f.speed * 0.8 + n * 30), ox = round(cx * f.speed), first = floor((cx * f.speed - 120) / f.gap), haze = rgb(f.tint);
      for (let i = first; i <= first + Math.ceil((VW + 240) / f.gap); i++) { const s = f.sheets[floor(hash2(i, n, 31) * f.sheets.length)], X = round(i * f.gap + hash2(i, n, 32) * f.gap * 0.4); r.spriteAt(at.look(s, 'idle', 0).frame, X - ox, round(y - strip.rise(X)) + 5, { flip: hash2(i, n, 34) > 0.5, tint: haze, flash: f.haze }); }
      for (let x = -mod(ox, WIDE); x < VW; x += WIDE) r.imageAt(`far${n}`, 0, 0, WIDE, HIGH, x, y - strip.head);
      r.rectAt(0, y - strip.head + HIGH, VW, max(0, H - y + strip.head - HIGH), [strip.floor[0] / 255, strip.floor[1] / 255, strip.floor[2] / 255], 1);
    });
    // Sunbeams between the trees.
    if (w.def.world === 'honig') for (let i = 0; i < 4; i++) { const x = mod(i * 97 - cx * 0.2, VW + 120) - 60, k = 0.05 + 0.03 * sin(t * 0.5 + i * 2); for (let y = 0; y < H * 0.85; y += 3) r.rectAt(round(x - y * 0.3), y, 22 + i * 5, 3, C.gold, k * (1 - y / (H * 0.85))); }
  }

  /** Rock and depth outside the map. */
  private beyond(w: World, x0: number, x1: number, cy: number) {
    const { r } = this, l = w.level, bottom = (l.h + PAD) * T, end = cy + r.height, ink = rgb(this.look.ink);
    const solid = (c: Cell) => c === Cell.Solid || c === Cell.Ice || c === Cell.Honey;
    for (let x = x0; x <= x1; x++) {
      const c = clamp(x, 0, l.w - 1), px = x * T, u = mod(px, 256);
      // The walls of the tower are as thick as the screen is wide.
      if (x < 0 || x >= l.w) { if (w.def.tower) for (let y = floor(cy / T) * T; y < end; y += T) r.image('deep', u, mod(y, 256), T, T, px, y); continue; }
      if (solid(l.at(c, l.h))) for (let y = bottom; y < end; y += T) r.image('deep', u, mod(y, 256), T, T, px, y);
      if (solid(l.at(c, -1))) for (let y = -T; y > cy - T; y -= T) r.image('deep', u, mod(y, 256), T, T, px, y);
    }
    for (let i = 0; i < 7; i++) r.rectAt(0, l.h * T - 4 + i * 10 - r.camY, r.width, 400, ink, 0.16);
  }

  private tiles(w: World, t: number, x0: number, x1: number, y0: number, y1: number) {
    const { r } = this, at = r.atlas, l = w.level, wo = w.def.world, tr = w.terrain, spr = (s: string, x: number, y: number, o = {}, time = 0) => r.sprite(at.look(s, 'idle', time).frame, x * T + 8, y * T + 8, o);
    for (let y = max(0, y0); y <= min(l.h - 1, y1); y++) for (let x = max(0, x0); x <= min(l.w - 1, x1); x++) {
      const c = l.cells[y * l.w + x];
      if (c < Cell.Plank) continue;
      switch (c) {
        case Cell.Plank: spr(`steg-${wo}`, x, y); break;
        case Cell.Biscuit: if (tr.at(x, y) === c) spr('keks', x, y); break;
        case Cell.Lock: if (tr.at(x, y) === c) spr('schloss', x, y); break;
        case Cell.Crumble: { const q = tr.crumbles.get(y * l.w + x) ?? 0; if (tr.at(x, y) === c) r.sprite(at.look('waffel', 'idle', 0).frame, x * T + 8 + (q > 0 ? sin(t * 60) * 1.2 : 0), y * T + 8 + q * 3); else if (q > 2.7) spr('waffel', x, y, { alpha: 0.35 }); break; }
        case Cell.Spike: r.sprite(at.look(`stachel-${wo}`, 'idle', 0).frame, x * T + 8, y * T + 8, { rot: (spikeSide(tr, x, y) * Math.PI) / 2 }); break;
        case Cell.Beat1: case Cell.Beat2: { const n = c === Cell.Beat1 ? 'salz' : 'pfeffer-block', on = tr.beat(c), left = 1.5 - (tr.time % 1.5), soon = left < 0.4 && floor(left * 14) % 2 === 0; spr(on ? n : `${n}-aus`, x, y, on && soon ? { alpha: 0.6 } : {}); if (on) r.light(x * T + 8, y * T + 8, 26, c === Cell.Beat1 ? C.blue : C.pink, 0.25); break; }
        case Cell.Right: case Cell.Left: spr('band', x, y, { flip: c === Cell.Left }, t); break;
      }
    }
  }

  /** The lost guest: asleep until found, then hopping along behind the kettle. */
  private guest(look: string, w: World, t: number) {
    const { r } = this, at = r.atlas, h = w.hero, s = w.o.guest, name = `gast-${look}`;
    if (!s) return;
    if (!w.gotGuest) {
      const k = mod(t * 0.5, 1);
      r.light(s.x, s.y - 9, 46, C.pink, 0.6, 0.6); r.sprite(at.look(name, 'schlaf', t).frame, s.x, s.y, { flip: h.x < s.x });
      r.onTop(() => r.text('z', s.x + 10 + sin(k * 6) * 3, s.y - 22 - k * 14, { color: C.cream, alpha: 1 - k }));
      return;
    }
    // Follows in the kettle's own footsteps, so it never needs to find a way.
    const last = this.trail[this.trail.length - 1];
    if (!last || hypot(last.x - this.hx, last.y - this.hy) > 60) this.trail = [{ x: this.hx, y: this.hy, ground: true }]; else if (hypot(last.x - this.hx, last.y - this.hy) > 2) this.trail.push({ x: this.hx, y: this.hy, ground: h.ground });
    if (this.trail.length > 11) this.trail.splice(0, this.trail.length - 11);
    if (w.phase === 'dead' || w.phase === 'poof') return;
    const p = this.trail[0], moving = abs(h.vx) > 14 || !h.ground; r.sprite(at.look(name, 'froh', moving ? t * 1.4 : t * 0.7).frame, p.x, p.y, { flip: h.x < p.x });
  }

  /** The long table with everybody who came. */
  private party(list: Seat[], w: World, t: number, cx: number, VW: number) {
    const { r } = this, at = r.atlas, h = w.hero, floor = 12 * T, seen = (x: number, m = 60) => x > cx - m && x < cx + VW + m, spr = (n: string, x: number, y: number, o = {}) => r.sprite(at.look(n, 'idle', t).frame, x, y, o);
    let near: Seat | null = null, best = 22;
    for (const s of list) { const d = abs(s.x - h.x); if (d < best) { best = d; near = s; } }
    // Lanterns on a string from table to table.
    for (let x = Math.floor((cx - 40) / 28) * 28; x < cx + VW + 40; x += 28) { const y = 3.6 * T + sin((x / 224) * Math.PI) ** 2 * 26, y2 = 3.6 * T + sin(((x + 28) / 224) * Math.PI) ** 2 * 26, c = [C.gold, C.pink, C.blue, C.mint][mod(x / 28, 4)]; for (let q = 0; q < 14; q++) r.rect(x + q * 2, y + ((y2 - y) * q) / 14, 2, 1, C.ink, 0.8); const sway = sin(t * 1.5 + x) * 1.2; r.rect(x + sway * 0.5, y + 4, 1, 5, C.ink); r.disc(x + sway, y + 12, 5, 6, c, 1); r.rect(x + sway, y + 6, 5, 2, C.ink); r.disc(x + sway - 1, y + 10, 2, 2, C.white, 0.7); r.light(x + sway, y + 12, 34, c, 0.55, 0.4); }
    for (const s of list) {
      if (!seen(s.x)) continue;
      const wide = s.boss ? 30 : 20, back = floor - TOP + (s.boss ? 44 : 27), wood = rgb('#a8643f'), lit = rgb('#c98458'), tall = back - floor + TOP + 16, mid = floor - back + tall / 2; for (const q of [-1, 1]) r.rect(s.x + q * (wide / 2 - 2), floor - back / 2, 3, back, wood); r.rect(s.x, mid, wide, tall, wood); r.rect(s.x, mid - 1, wide - 4, tall - 4, lit); for (const q of [-0.25, 0.25]) r.rect(s.x + wide * q, mid, 2, tall - 6, wood); r.rect(s.x, floor - 12, wide - 4, 2, wood); r.disc(s.x, floor - back, wide / 2, 4, wood); r.disc(s.x, floor - back - 1, 2, 2, s.here ? C.pink : C.cream);
      if (!s.here) { r.onTop(() => r.text('?', s.x, floor - back - 12 + sin(t * 2 + s.x) * 1.5, { color: C.cream, alpha: 0.8 })); continue; }
      const hop = s === near ? abs(sin(t * 7)) * 5 : 0, lean = h.x < s.x;
      if (s.boss) r.sprite(at.look(s.look, s.look === 'baiser' ? 'move' : 'idle', t * 0.6).frame, s.x, TOP + 4 - hop, { flip: lean }); else r.sprite(at.look(s.look, 'froh', (s === near ? t : t * 0.35) + s.x * 0.07).frame, s.x, TOP + 3 - hop, { flip: lean });
    }
    const CLOTH: Record<WorldId, [string, string]> = { wiese: ['#fff1e0', '#f0a3a8'], honig: ['#fff0c4', '#f2b552'], eis: ['#f4f8ff', '#a9bdf0'], kakao: ['#f3d9c0', '#b06a58'], sahne: ['#fff4fa', '#c9a6e8'] }, FOOD: Record<WorldId, string[]> = { wiese: ['wiese-hoernchen', 'wiese-erdbeere', 'wiese-korb'], honig: ['honig-topf', 'honig-wabe', 'honig-topf'], eis: ['eis-haufen', 'eis-stange', 'eis-kristall'], kakao: ['kakao-mello', 'kakao-anis', 'kakao-brocken'], sahne: ['sahne-macaron', 'sahne-kirsche', 'sahne-himbeere'] };
    for (const q of TABLES) {
      if (q.x > cx + VW || q.x + q.w < cx) continue;
      const [a, b] = CLOTH[q.world].map(rgb), there = list.filter((s) => s.world === q.world && s.here).length;
      // The more guests, the more there is to eat.
      FOOD[q.world].forEach((n, i) => { if (there > i * 2) spr(n, q.x + 41 + i * 76, TOP + 1); }); if (there > 1) spr('stoevchen-an', q.x + 79, TOP + 1);
      for (const s of list) if (s.world === q.world && s.here) { r.rect(s.x + (s.boss ? -24 : 17), TOP - 3, 7, 6, C.white); r.rect(s.x + (s.boss ? -24 : 17), TOP - 5, 5, 1, rgb('#b8643a')); r.rect(s.x + (s.boss ? -20 : 21), TOP - 3, 2, 3, C.white); }
      r.rect(q.x + q.w / 2, TOP + 11, q.w + 4, 22, a);
      for (let x = 0; x < q.w; x += 16) { r.rect(q.x + x + 4, TOP + 11, 8, 22, b, 0.5); r.disc(q.x + x + 8, TOP + 22, 8, 5, x % 32 ? a : b); }
      for (let y = 0; y < 22; y += 14) r.rect(q.x + q.w / 2, TOP + 4 + y, q.w + 4, 7, b, 0.5);
      r.rect(q.x + q.w / 2, TOP + 1, q.w + 6, 2, C.white); r.rect(q.x + q.w / 2, TOP + 3, q.w + 4, 1, C.ink, 0.25);
      for (const x of [10, q.w - 10]) r.rect(q.x + x, TOP + 38, 5, 22, rgb('#8a4f38'));
    }
    if (near) { const s = near as Seat; this.bubble(s.text, s.x, TOP - (s.boss ? 58 : 36)); }
  }

  /** Piping bags, with a dotted line that shows where the flight goes. */
  private guns(w: World, t: number, cx: number, VW: number) {
    const { r } = this;
    w.level.guns.forEach((g, i) => {
      if (g.x < cx - 160 || g.x > cx + VW + 160) return;
      const a = w.terrain.aim(g), full = w.hero.gun === i, pop = clamp(1 - (t - (this.gunPop.get(i) ?? -9)) * 4), shake = full && g.angle !== null ? sin(t * 70) * min(1.6, w.hero.loaded * 3) : 0;
      for (let q = 1; q < 8; q++) { const d = 14 + ((q + mod(t * 1.6, 1)) * 17), k = clamp(1.15 - d / 150); r.rect(g.x + cos(a) * d, g.y + sin(a) * d, 2, 2, full ? C.gold : C.white, k * (full ? 0.95 : 0.55)); }
      r.light(g.x, g.y, 34, C.pink, full ? 0.7 : 0.3);
      r.sprite(r.atlas.look('spritztuete', full ? 'voll' : 'idle', t).frame, g.x + shake, g.y, { rot: a + Math.PI / 2, sx: 1 + pop * 0.25, sy: 1 - pop * 0.15 });
    });
  }
  /** Streaks and sprinkles that fly with the wind. */
  private wind(w: World, t: number, x0: number, x1: number, y0: number, y1: number) {
    const { r } = this, l = w.level;
    if (!w.gust && !l.cells.includes(Cell.WindRight) && !l.cells.includes(Cell.WindLeft)) return;
    for (let y = max(0, y0); y <= min(l.h - 1, y1); y++) for (let x = max(0, x0); x <= min(l.w - 1, x1); x++) {
      const c = l.cells[y * l.w + x], d = c === Cell.WindRight ? 1 : c === Cell.WindLeft ? -1 : 0;
      if (!d) continue;
      const px = x * T + 8, py = y * T + 8; r.rect(px, py, T, T, C.white, 0.07);
      const u = mod(t * 1.5 + hash2(x >> 1, y, 7), 1), len = 9 + hash2(x, y, 8) * 9;
      if (hash2(x, y, 9) < 0.34) { const X = px + d * (u * 44 - 22), Y = py + (hash2(x, y, 10) - 0.5) * 12 + sin(u * 6) * 1.5; r.rect(X, Y, len, 1, C.white, 0.75 * sin(u * Math.PI)); r.rect(X + (d * len) / 2, Y - 1, 2, 1, C.white, 0.75 * sin(u * Math.PI)); }
      if (hash2(x, y, 12) < 0.07) { const X = px + d * (mod(t * 1.1 + hash2(x, y, 13), 1) * 60 - 30), k = mod(t * 1.1 + hash2(x, y, 13), 1); r.rect(X, py + sin(k * 9) * 4, 3, 1, [C.pink, C.gold, C.blue, C.mint][floor(hash2(x, y, 14) * 4)], sin(k * Math.PI)); }
    }
    if (w.gust && w.boss) { const d = Math.sign(w.gust), A = w.boss.arena; for (let i = 0; i < 26; i++) { const u = mod(t * (1 + (i % 4) * 0.2) + i * 0.17, 1), X = d > 0 ? A.x0 + u * (A.x1 - A.x0) : A.x1 - u * (A.x1 - A.x0); r.rect(X, A.floor - 8 - hash2(i, 2, 3) * 150 + sin(u * 8 + i) * 4, 14, 1, C.white, 0.7 * sin(u * Math.PI)); } }
  }

  private fan(q: World['level']['fans'][number], w: World, t: number) {
    const { r } = this, on = w.terrain.jet(q), warm = q.hot ? C.ember : C.white, tall = q.y - q.top;
    if (q.x < r.camX - 30 || q.x > r.camX + r.width + 30) return;
    r.sprite(r.atlas.look('duese', 'idle', 0).frame, q.x + (q.hot && on > 0 && on < 1 ? sin(t * 60) : 0), q.y);
    if (on === 1) for (let i = 0; i < tall; i += 7) { const u = mod(i + t * (q.hot ? 190 : 95), tall), k = 1 - u / tall, s = 4 + (u / tall) * (q.hot ? 3 : 6); r.disc(q.x + sin(u * 0.12 + t * 5 + i) * (2 + u * 0.05), q.y - 5 - u, s, s, warm, (q.hot ? 0.65 : 0.34) * min(1, k * 1.6)); }
    else if (on > 0) for (let i = 0; i < 3; i++) r.disc(q.x + sin(t * 30 + i * 2) * 4, q.y - 6 - i * 3 * on, 3, 3, warm, 0.5);
    if (q.hot && on === 1) r.light(q.x, q.y - tall / 2, tall * 0.6, C.ember, 0.6);
  }

  private liquids(w: World, t: number, x0: number, x1: number, y0: number, y1: number) {
    const { r } = this, l = w.level, [a, b, c] = this.look.liquid.map(rgb), glow = this.look.liquidGlow;
    const top = (x: number, y: number) => { for (let i = 0; i < T; i += 2) { const X = x * T + i, s = round(sin(X * 0.09 + t * 2.2) * 1.4 + sin(X * 0.23 - t * 1.7) * 0.8), h = y * T + 4 + s; r.rect(X + 1, h + (y * T + T - h) / 2, 2, y * T + T - h, b, 0.94); r.rect(X + 1, h + 0.5, 2, 1, c, 1); if (mod(X * 7 + floor(t * 3) * 13, 97) < 3) r.rect(X + 1, h + 4, 2, 1, c, 0.8); } };
    for (let x = max(0, x0); x <= min(l.w - 1, x1); x++) for (let y = max(0, y0); y <= y1; y++) {
      if (l.at(x, y) !== Cell.Liquid) continue;
      if (l.at(x, y - 1) !== Cell.Liquid) { top(x, y); if (glow > 0.15 && x % 3 === 0) r.light(x * T + 8, y * T + 6, 52, c, glow * 0.55, 0.6); if (hash2(x, floor(t * 1.4 + hash2(x, 1, 1) * 9), 3) < 0.05 && Math.random() < 0.2) this.add({ x: x * T + 8, y: y * T + 4, vy: -30, g: 80, color: c, size: 2, life: 0.5 }); }
      else r.rect(x * T + 8, y * T + 8, T, T, l.at(x, y - 2) !== Cell.Liquid ? b : a, 0.94);
    }
    // Liquid below the map.
    for (let x = max(0, x0); x <= min(l.w - 1, x1); x++) if (l.at(x, l.h) === Cell.Liquid && y1 >= l.h) r.rect(x * T + 8, l.h * T + 100, T, 200, a, 0.94);
    if (w.terrain.flood < Infinity && w.def.tower) {
      const y = w.terrain.flood, W = l.w * T, end = r.camY + this.viewH + 20;
      // It comes through the floor, between the walls.
      if (y < end + 10 && y < (l.h - 2) * T + 3) {
        for (let X = T; X < W - T; X += 2) { const h = round(y + sin(X * 0.07 + t * 3) * 2.4 + sin(X * 0.19 - t * 2.1) * 1.4), tall = end - h; if (tall <= 0) continue; r.rect(X + 1, h + tall / 2, 2, tall, b, 0.93); r.rect(X + 1, h + 0.5, 2, 2, c, 1); }
        r.rect(W / 2, y + 34 + 200, W - 2 * T, 400, a, 0.45);
        for (let i = 0; i < 5; i++) r.light(((i + 0.5) * W) / 5, y, 64, c, glow > 0.15 ? 0.7 : 0.35, 0.6);
        // It boils: bubbles that pop at the top, and steam.
        for (let i = 0; i < 12; i++) { const k = mod(t * (0.35 + (i % 4) * 0.1) + i * 0.37, 1), x = mod(i * 47 + floor(t * (0.35 + (i % 4) * 0.1) + i * 0.37) * 31, W - 3 * T) + 1.5 * T, q = 2 + (i % 3); r.disc(x, y + 34 - k * 34, q, q, c, 0.55); }
        if (Math.random() < 0.25) this.add({ x: T + Math.random() * (W - 2 * T), y: y - 2, vy: -34, size: 6, life: 0.9, kind: 'puff', color: c, drag: 0.8 });
      }
    } else if (w.terrain.flood < Infinity && w.boss) { const y = w.terrain.flood, A = w.boss.arena; for (let X = A.x0 - 8; X < A.x1 + 8; X += 2) { const h = y + sin(X * 0.08 + t * 3) * 2; r.rect(X + 1, h + 40, 2, 80, b, 0.9); r.rect(X + 1, h, 2, 2, c, 1); } for (let i = 0; i < 6; i++) r.light(A.x0 + ((i + 0.5) * (A.x1 - A.x0)) / 6, y, 70, c, 0.7); }
  }

  pose(w: World): string {
    const h = w.hero;
    if (w.phase === 'won') return 'cheer';
    if (w.safe > 1.1 && w.hits && h.lock > 0) return 'ouch';
    if (h.pound) return 'pound';
    if (h.fly > 0) return h.vy < -120 ? 'updash' : 'dash';
    if (h.dash > 0) return h.dashKind ? 'updash' : 'dash';
    if (!h.ground) return h.slide ? 'slide' : h.vy < 20 ? 'jump' : 'fall';
    return abs(h.vx) > 14 ? 'run' : 'idle';
  }
  private hero(w: World, t: number, dt: number, skin: SkinId) {
    const { r } = this, h = w.hero, at = r.atlas, p = this.pose(w);
    if (p !== this.anim) { this.anim = p; this.animT = 0; }
    this.animT += dt * (p === 'run' ? 0.5 + abs(h.vx) / 190 : 1);
    this.squashV += (1 - this.squash) * 420 * dt - this.squashV * 16 * dt; this.squash = clamp(this.squash + this.squashV * dt, 0.6, 1.45);
    if (w.phase === 'dead' || w.phase === 'poof' || h.gun >= 0) return;
    let x = this.hx, y = this.hy, s = 1, rot = 0;
    if (h.fly > 0) { this.puff(x, y - 7, 1, -h.vx * 0.2, -h.vy * 0.2, 4, 14); if (Math.random() < 0.5) this.add({ x, y: y - 7, vx: -h.vx * 0.15, vy: -h.vy * 0.15, size: 3, life: 0.5, kind: 'star', color: Math.random() < 0.5 ? C.pink : C.gold, drag: 2 }); }
    if (w.phase === 'won' && w.level.exit) { const k = clamp(w.since / 0.6), e = w.level.exit; x += (e.x - x) * k; y = e.y - 14 - sin(k * Math.PI) * 26 + (w.since > 0.6 ? sin(w.since * 6) * 1 : 0); s = 1; }
    const f = at.look(`held-${skin}`, p, this.animT).frame, blink = w.safe > 0 && w.phase === 'play' && sin(t * 40) > 0.1 && w.since > 0.05 && !(w.boss && w.boss.dying > 0);
    if ((h.dash > 0 || h.fly > 0) && Math.random() < 0.9) this.ghosts.push({ x, y, frame: f, flip: h.face < 0, age: 0 });
    const steam = rgb(this.look.steam);
    for (const g of this.ghosts) { g.age += dt; r.sprite(g.frame, g.x, g.y, { flip: g.flip, tint: steam, flash: 0.85, alpha: 0.5 * (1 - g.age / 0.22) }); }
    this.ghosts = this.ghosts.filter((g) => g.age < 0.22);
    if (h.slide && h.vy > 20 && Math.random() < dt * 16) this.puff(x + h.wall * 6, y - 4, 1, -h.wall * 10, -10, 3, 8);
    if (p === 'run' && Math.random() < dt * 7) this.puff(x - h.face * 5, y - 1, 1, -h.face * 20, -4, 3, 6);
    if (this.world?.skills.glide && !h.ground && h.jumpWas && h.vy > 40 && h.vy < 75 && Math.random() < dt * 24) this.puff(x, y, 1, 0, 60, 4, 14);
    // An idle kettle steams from its spout; without steam left it does not.
    if (h.dashes > 0 && Math.random() < dt * (h.ground ? 2.6 : 1)) { const { colors, shape } = STEAMS[this.steamId]; this.add({ x: x + h.face * 12, y: y - 15, vx: h.face * 5, vy: -14, size: 3, life: shape === 'puff' ? 0.7 : 1, kind: shape, color: colors.length ? rgb(colors[floor(Math.random() * colors.length)]) : steam, drag: 0.6 }); }
    r.sprite(f, x, y + 0.5, { flip: h.face < 0, sx: s * (2 - this.squash), sy: s * this.squash, rot, alpha: blink ? 0.45 : 1, tint: h.dashes > 0 ? C.white : [0.78, 0.8, 0.95] });
    this.flame = damp(this.flame, h.dashes > 0 ? 1 : 0.45, 8, dt);
    r.light(x, y - 6, (w.def.dark ? 104 : 46) + sin(t * 9) * 2 + this.flame * 10, C.ember, (w.def.dark ? 1.15 : 0.32) * (0.6 + this.flame * 0.4), 0.55);
  }

  private foe(e: Foe, w: World, t: number) {
    const { r } = this, at = r.atlas, wo = w.def.world;
    let clip = 'move', x = e.x, y = e.y, time = e.age, o: { sx?: number; sy?: number; rot?: number; alpha?: number } = {};
    switch (e.kind) {
      case 'toast': clip = e.mode ? 'air' : 'move'; if (e.squash > 0) o = { sx: 1.2, sy: 0.8 }; break;
      case 'pfeffer': clip = e.mode ? 'cast' : 'move'; break;
      case 'makrone': clip = e.mode ? 'auf' : 'move'; if (e.mode && e.t < 0.3) this.bang(x, y - 28); break;
      case 'wolke': clip = e.mode ? 'cast' : 'move'; if (e.mode) r.light(x, y, 30, C.gold, 0.7); break;
      case 'zitrone': clip = ['move', 'cast', 'roll', 'dizzy'][e.mode]; if (e.mode === 1) this.bang(x, y - 26); break;
      case 'mello': if (e.squash > 0) { clip = 'flat'; time = 0.35 - e.squash; } break;
      case 'geist': clip = e.mode ? 'shy' : 'move'; o.alpha = 0.88; r.light(x, y - 9, 40, C.mint, 0.55); break;
      case 'tropfen': { if (e.mode === 3) return; const grow = e.mode === 0 ? min(1, 0.3 + e.t) : 1; r.sprite(at.look(`tropfen-${wo}`, 'idle', 0).frame, x + (e.mode === 1 ? sin(t * 60) * 1.4 : 0), y - (e.mode === 2 ? 0 : 3), { sx: grow, sy: grow }); return; }
    }
    r.sprite(at.look(e.kind, clip, time).frame, x, y + (e.kind === 'wespe' || e.kind === 'geist' ? 0 : 1), { flip: e.face < 0, ...o });
    if (w.def.dark && e.kind !== 'geist') r.light(x, y - 8, 30, C.red, 0.3);
  }
  private bang(x: number, y: number) { this.r.onTop(() => this.r.text('!', x, y, { color: C.red, scale: 1 })); }

  private shot(s: World['shots'][number], w: World, t: number) {
    const { r } = this, at = r.atlas;
    if (s.wait > 0) {
      // Where it will come down.
      const y = w.boss?.arena.floor ?? s.y, k = 1 - s.wait / 1.2;
      r.disc(s.x, y, 9 * k + 3, 2.5, C.red, 0.5); r.rect(s.x, y - 60, 1, 120, C.red, 0.16 + 0.12 * sin(t * 24)); return;
    }
    if (s.kind === 'hitze') { r.disc(s.x, s.y - 6, 8, 7, C.white, 0.6); r.disc(s.x, s.y - 4, 5, 4, C.ember, 0.8); return; }
    if (s.kind === 'zapfen') { r.sprite(at.look('tropfen-eis', 'idle', 0).frame, s.x, s.y + 6); return; }
    if (s.g && w.boss && s.vy > 0) r.disc(s.x, w.boss.arena.floor, 6, 2, C.ink, 0.25);
    r.sprite(at.look(`s-${s.kind}`, 'idle', s.age).frame, s.x, s.y, { flip: s.vx < 0, rot: s.kind === 'stachel' ? Math.atan2(s.vy, s.vx) + Math.PI / 2 : 0 });
    if (s.kind === 'pfeffer') r.light(s.x, s.y, 18, C.violet, 0.5); if (s.kind === 'blitz') r.light(s.x, s.y, 26, C.gold, 0.9);
  }
  private jet(j: World['jets'][number], w: World, t: number) {
    const { r } = this, y = w.boss?.arena.floor ?? 0;
    if (j.t < j.warn) { const k = j.t / j.warn; r.rect(j.x, y - 1, j.w, 3, C.red, 0.4 + 0.4 * sin(t * 26)); r.rect(j.x, y - 90, j.w, 180, C.red, 0.06 + 0.1 * k); for (let i = 0; i < 3; i++) r.disc(j.x + sin(t * 20 + i * 2) * j.w * 0.3, y - 4 - k * 8 * i, 3, 3, C.white, 0.6); return; }
    const k = clamp((j.t - j.warn) / 0.08), out = clamp((j.warn + j.blow - j.t) / 0.12);
    r.rect(j.x, y - 110 * k, j.w * out, 220 * k, C.cream, 0.62); r.rect(j.x, y - 110 * k, j.w * 0.55 * out, 220 * k, C.white, 0.85);
    for (let i = 0; i < 9; i++) { const u = mod(i * 25 + t * 320, 220); r.disc(j.x + sin(i * 9 + t * 8) * j.w * 0.4, y - u, 7, 7, C.white, 0.7 * out); }
    r.light(j.x, y - 50, 90, C.ember, 0.7);
  }

  private boss(w: World, t: number, dt: number) {
    const b = w.boss!, { r } = this, at = r.atlas;
    let clip = 'idle', name: string = b.kind, y = b.y;
    if (b.kind === 'toaster') clip = { duck: 'duck', hop: 'hop', glut: 'glut', werfen: 'glut', leer: 'leer' }[b.mode] ?? 'idle';
    if (b.kind === 'summsel') { clip = { zielen: 'aim', halt: 'aim', sturz: 'dive', fest: 'stuck' }[b.mode] ?? 'move'; }
    if (b.kind === 'gustl') { name = `gustl-${(b as unknown as { scoops: number }).scoops}`; clip = { werfen: 'cast', sprung: 'cast', luft: 'cast', rollen: 'cast', kugel: 'roll', duselig: 'dizzy' }[b.mode] ?? 'idle'; }
    if (b.kind === 'espresso') clip = b.open ? 'offen' : { dampf: 'cast', flut: 'cast' }[b.mode] ?? 'idle';
    if (b.kind === 'baiser') { clip = { makro: 'cast', wirbel: 'cast', sturm: 'cast', faellt: 'fall', fest: 'stuck' }[b.mode] ?? 'move'; if (b.awake && b.mode === 'lockt') { const a = t * 2; for (let i = 0; i < 6; i++) this.star(b.x + cos(a + i) * 34, b.y - 22 + sin(a + i) * 30, 1, C.pink, 0.8); } }
    if (!b.awake) { r.sprite(at.look(name, b.kind === 'summsel' ? 'stuck' : 'idle', 0).frame, b.x, y, { flip: true }); const k = mod(t * 0.6, 1); r.onTop(() => r.text('z', b.x + 16 + sin(k * 6) * 3, b.y - b.tall - 12 - k * 16, { color: C.blue, alpha: 1 - k })); return; }
    if (b.dying > 0) { if (Math.random() < dt * 22) { const x = b.x + (Math.random() - 0.5) * 40, yy = b.y - Math.random() * b.tall; this.burst(x, yy, 9, C.gold, 110, { kind: 'star', life: 0.8 }); this.puff(x, yy, 4, 0, -20, 7, 60); this.rumble(4); } y += sin(b.dying * 50) * 1; }
    const fade = b.dying > 0 ? clamp(1 - (b.dying - 1.4) / 0.6) : 1, turn = b.mode === 'kugel' ? b.vx < 0 : b.face < 0, hot = b.kind === 'toaster' && (b.mode === 'glut' || b.mode === 'werfen');
    r.sprite(at.look(name, clip, b.age).frame, b.x + (b.hurt > 0.4 ? sin(t * 90) * 2 : 0), y + 1, { flip: turn, tint: C.white, flash: b.hurt > 0.5 ? 0.85 : b.hurt > 0 && sin(t * 40) > 0 ? 0.3 : 0, alpha: fade, sx: b.dying > 0 ? 1 + b.dying * 0.05 : 1, sy: b.dying > 0 ? 1 - b.dying * 0.12 : 1 });
    if (hot) r.light(b.x, b.y - 40, 90, C.ember, 0.9);
    if (b.open) { r.light(b.x, b.y - b.tall / 2, 70, C.gold, 0.6 + 0.3 * sin(t * 8)); r.onTop(() => { for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; this.star(b.x + cos(a) * 20, b.y - b.tall - 9 + sin(a) * 4, 2, C.gold, 1); } }); this.arrow(b.x, b.y - b.tall - 22 + sin(t * 7) * 3, C.gold); }
    this.boundary = b.arena.x0;
  }

  private arrow(x: number, y: number, c: Rgb) { this.r.onTop(() => { for (let i = 0; i < 5; i++) { this.r.rect(x, y + i, 11 - i * 2, 1, C.ink, 1); } for (let i = 0; i < 4; i++) this.r.rect(x, y + i, 7 - i * 2, 1, c, 1); }); }
  private star(x: number, y: number, s: number, c: Rgb, a: number) { const { r } = this; r.rect(x, y, s * 2 + 1, 1, c, a); r.rect(x, y, 1, s * 2 + 1, c, a); }

  private particles(dt: number) {
    const { r } = this;
    for (const b of this.bits) {
      b.age += dt; const d = Math.exp(-b.drag * dt); b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const k = 1 - b.age / b.life;
      if (k <= 0) continue;
      if (b.kind === 'heart') { const q = max(1, round(b.size * 0.5 * min(1, k * 2))); r.onTop(() => { r.rect(b.x - q, b.y - q * 0.5, q * 1.6, q * 1.6, b.color, min(1, k * 2)); r.rect(b.x + q, b.y - q * 0.5, q * 1.6, q * 1.6, b.color, min(1, k * 2)); r.rect(b.x, b.y + q * 0.4, q * 2.4, q * 1.6, b.color, min(1, k * 2)); r.rect(b.x, b.y + q * 1.6, q, q, b.color, min(1, k * 2)); }); }
      else if (b.kind === 'puff') { const s = b.size * (0.55 + 0.75 * ease.out(1 - k)); r.disc(b.x, b.y, s, s, b.color, min(0.75, k * 1.3)); }
      else r.onTop(() => { if (b.kind === 'star') this.star(b.x, b.y, max(0, round(b.size * k)), b.color, min(1, k * 2)); else { const s = max(1, round(b.size * k)); r.rect(b.x, b.y, s, s, b.color, min(1, k * 2)); } });
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const g of this.rings) { g.age += dt; const k = clamp(g.age / g.life); r.onTop(() => r.ring(g.x, g.y, g.r * ease.out(k), g.r * ease.out(k), g.color, 1 - k, 3 * (1 - k) + 1)); r.light(g.x, g.y, g.r * 1.6, g.color, 0.7 * (1 - k)); }
    this.rings = this.rings.filter((g) => g.age < g.life);
    for (const n of this.notes) { n.age += dt; r.onTop(() => r.text(n.text, n.x, n.y - 14 * ease.out(clamp(n.age / 0.5)), { color: n.color, alpha: clamp((1.5 - n.age) * 3) })); }
    this.notes = this.notes.filter((n) => n.age < 1.5);
  }

  private weather(t: number, VW: number) {
    const { r } = this, W = VW + 30, H = this.viewH + 30, k = this.look.weather, n = k === 'schnee' ? 44 : k === 'streusel' ? 26 : k === 'glut' ? 22 : 14;
    r.onTop(() => { for (let i = 0; i < n; i++) {
      const z = 0.7 + (i % 4) * 0.2; let x = i * 71.3, y = i * 113.7, c: Rgb = C.white, s = 1, a = 0.7;
      if (k === 'schnee') { x += sin(t * 0.8 + i) * 12 - t * 14; y += t * (20 + (i % 4) * 10); s = i % 5 === 4 ? 2 : 1; a = 0.5 + (i % 3) * 0.2; }
      else if (k === 'streusel') { x += sin(t * 0.7 + i) * 16 + t * 5; y += t * (9 + (i % 4) * 5); c = [C.pink, C.gold, C.blue, C.mint, C.white][i % 5]; a = 0.8; r.rectAt(round(mod(x - r.camX * z, W) - 15), round(mod(y - r.camY * z, H) - 15), sin(t * 3 + i) > 0 ? 3 : 1, sin(t * 3 + i) > 0 ? 1 : 3, c, a); continue; }
      else if (k === 'glut') { x += sin(t + i) * 14; y -= t * (12 + (i % 4) * 8); c = i % 2 ? C.ember : C.gold; a = 0.4 + 0.5 * abs(sin(t * 3 + i)); }
      else if (k === 'pollen') { x += sin(t * 0.5 + i) * 26 + t * 6; y += cos(t * 0.4 + i * 2) * 20; c = i % 3 ? C.cream : C.pink; s = i % 3 ? 1 : 2; a = 0.75; }
      else { x += sin(t * 0.6 + i) * 36; y += cos(t * 0.5 + i * 2) * 28; c = C.gold; a = max(0, sin(t * 1.7 + i * 1.7)); s = 2; }
      r.rectAt(round(mod(x - r.camX * z, W) - 15), round(mod(y - r.camY * z, H) - 15), s, s, c, a);
    } });
  }

  private wrapText(s: string, most: number) { const out: string[] = []; let line = ''; for (const w of s.split(' ')) { const next = line ? `${line} ${w}` : w; if (this.r.measure(next) > most && line) { out.push(line); line = w; } else line = next; } out.push(line); return out; }
  private bubble(s: string, x: number, y: number) {
    const { r } = this, lines = this.wrapText(s, 150), w = max(...lines.map((q) => r.measure(q))) + 14, h = lines.length * 13 + 8, X = clamp(x, r.camX + w / 2 + 6, r.camX + r.width - w / 2 - 6), Y = max(y - h, r.camY + 60);
    r.onTop(() => { r.rect(X, Y + h / 2, w, h - 4, C.ink); r.rect(X, Y + h / 2, w - 4, h, C.ink); r.rect(X, Y + h / 2, w - 4, h - 4, C.cream); for (let i = 0; i < 4; i++) r.rect(x, Y + h + i - 1, 8 - i * 2, 1, C.cream); lines.forEach((q, i) => r.text(q, X, Y + 11 + i * 13, { color: rgb('#4a2f45'), shadow: null })); });
  }

  private hud(w: World, t: number, VW: number, f: Frame) {
    const { r } = this, at = r.atlas, v = f.controls, top = (v ? this.safeTop : 0) + 13, spr = (s: string, x: number, y: number, k = 1) => r.spriteAt(at.look(s, 'idle', 0).frame, x, y, { sx: k, sy: k });
    for (let i = 0; i < w.maxHp; i++) { const full = i < w.hp, pop = this.heartPop * (i === w.hp || (full && this.lampPop > 0) ? 1 : 0); spr(full ? 'h-herz' : 'h-herz-leer', this.safeLeft + 14 + i * 15, top + (w.hp === 1 && full ? sin(t * 8) * 1.2 : 0), 1 + pop * 0.5); }
    const y = top + 19;
    if (f.note) r.text(f.note, this.safeLeft + 8, y + 1, { align: 0, screen: true });
    else { r.spriteAt(at.look('zucker', 'idle', 0).frame, this.safeLeft + 14, y + 6, { sx: 1 + this.sugarPop * 0.35, sy: 1 + this.sugarPop * 0.35 }); r.text(String(w.sugar), this.safeLeft + 24, y + 1, { align: 0, screen: true }); }
    if (w.shield > 0) for (let i = 0; i < w.shield; i++) spr('h-lappen', this.safeLeft + 14 + (w.maxHp + i) * 15, top);
    if (f.tower) this.towerHud(w, t, VW, f.tower, top);
    const n = w.level.spoons.length; for (let i = 0; i < n; i++) spr(w.gotSpoons.has(i) ? 'h-loeffel' : 'h-loeffel-leer', this.safeLeft + 56 + i * 15, y, 1 + sin(this.spoonPop[i] * 6) * this.spoonPop[i] * 0.8);
    const b = w.boss;
    if (b?.awake && b.dying === 0) {
      this.bossShown = min(1, this.bossShown + 0.03);
      const W = min(170, VW - 60) * ease.out(this.bossShown), Y = top + (VW > 400 ? 6 : 42), X = VW / 2;
      r.text(BOSS_NAMES[b.kind], X, Y, { screen: true, color: C.cream, alpha: this.bossShown });
      r.rectAt(X - W / 2 - 2, Y + 9, W + 4, 9, C.ink); for (let i = 0; i < b.maxHp; i++) r.rectAt(round(X - W / 2 + (i * W) / b.maxHp) + 1, Y + 11, floor(W / b.maxHp) - 2, 5, i < b.hp ? C.red : rgb('#5a4a72')); for (let i = 0; i < b.hp; i++) r.rectAt(round(X - W / 2 + (i * W) / b.maxHp) + 1, Y + 11, floor(W / b.maxHp) - 2, 2, C.pink);
    }
    if (f.hint) r.text(f.hint, VW / 2, this.viewH * 0.28, { screen: true });
  }
  private towerHud(w: World, t: number, VW: number, q: NonNullable<Frame['tower']>, top: number) {
    const { r } = this, gold = q.metres > q.best && q.best > 0;
    r.text(`${q.metres} m`, VW / 2, top + 5, { screen: true, scale: 2, color: gold ? C.gold : C.cream });
    // Where the flood is while it is out of sight.
    const away = w.terrain.flood - (r.camY + this.viewH);
    if (away > 0 && w.time > 2.5) { const y = this.viewH - 16, c = away < 60 ? C.red : C.cream; r.text(`${Math.ceil((w.terrain.flood - w.hero.y) / T)} m`, VW / 2, y - 3, { screen: true, color: c }); for (let i = 0; i < 4; i++) r.rectAt(VW / 2 - i, round(y + 3 + i + sin(t * 6) * 1.5), i * 2 + 1, 1, c); }
  }
  /** The best climb so far, as a line across the tower. */
  private record(w: World, q: NonNullable<Frame['tower']>) {
    const { r } = this, y = (w.level.h - 2 - (q.best - q.base)) * T;
    if (q.best <= q.base || y < r.camY + 44 || y > r.camY + this.viewH) return;
    r.onTop(() => { for (let x = T; x < (w.level.w - 1) * T; x += 8) r.rect(x + 2, y, 4, 1, C.gold, 0.8); r.text(`Rekord ${q.best} m`, w.level.w * T - 58, y - 6, { color: C.gold }); });
  }
  safeTop = 0; safeLeft = 0;

  /** Round wipe when a level opens or the kettle comes back. */
  private curtain(VW: number) {
    const { r } = this, H = this.viewH, k = ease.inOut(this.iris), R = k * hypot(VW, H) * 0.75, x = this.hx - r.camX, y = this.hy - 8 - r.camY, c = rgb(this.look.ink);
    for (let Y = 0; Y < H; Y += 4) { const d = abs(Y + 2 - y), half = d < R ? Math.sqrt(R * R - d * d) : 0, l = clamp(x - half, 0, VW), q = clamp(x + half, 0, VW); if (half === 0) { r.rectAt(0, Y, VW, 4, c); continue; } if (l > 0) r.rectAt(0, Y, l, 4, c); if (q < VW) r.rectAt(q, Y, VW - q, 4, c); }
  }

  private controls(c: Controls, w: World, VW: number, VH: number, t: number) {
    const { r } = this, over = !c.panel, dim = over ? 0.55 : 1, ink = rgb('#3a2546'), face = (s: { x: number; y: number; r: number }, col: Rgb, edge: Rgb, down: boolean) => { const X = s.x + r.camX, Y = s.y + r.camY, q = down ? 3 : 0; r.disc(X, Y + 5, s.r + 2, s.r + 2, ink, over ? 0.35 : 0.5); r.disc(X, Y + 4, s.r, s.r, edge, dim); r.disc(X, Y + q, s.r, s.r, col, dim); r.disc(X - s.r * 0.3, Y + q - s.r * 0.45, s.r * 0.35, s.r * 0.2, C.white, 0.35 * dim); return Y + q; };
    if (c.panel) {
      const key = `${w.def.world}${c.panel}`, y = VH - c.panel;
      if (this.cloth !== key) { this.cloth = key; const [p, q] = { wiese: ['#fff1e0', '#f0a3a8'], honig: ['#fff0c4', '#f2b552'], eis: ['#f4f8ff', '#a9bdf0'], kakao: ['#f3d9c0', '#b06a58'], sahne: ['#fff4fa', '#c9a6e8'] }[w.def.world]; r.setImage('cloth', paintCloth(p, q, c.panel)); }
      for (let x = 0; x < VW; x += 64) r.imageAt('cloth', 0, 0, 64, c.panel, x, y);
      r.rectAt(0, y - 3, VW, 3, ink); r.rectAt(0, y, VW, 1, C.white, 0.7);
    } else if (!c.touched) return;
    // Cross
    const X = c.cross, aim = c.thumb ? c.read0() : { x: 0, y: 0 }, ox = X.x + r.camX, oy = X.y + r.camY, R = X.r;
    r.disc(ox, oy + 4, R + 2, R + 2, ink, over ? 0.3 : 0.5); r.disc(ox, oy + 2, R, R, rgb('#c99a78'), dim); r.disc(ox, oy, R, R, rgb('#fbe9d0'), dim); r.disc(ox, oy, R * 0.94, R * 0.94, rgb('#f2d6b6'), dim * 0.8);
    const tri = (dx: number, dy: number, on: boolean, big: number) => { const n = round(R * 0.26 * big), px = ox + dx * R * (0.56 + (on ? 0.04 : 0)), py = oy + dy * R * 0.62, col = on ? rgb('#e8504f') : rgb('#8d6a72'); for (let i = 0; i < n; i++) { if (dx) r.rect(px + dx * (n / 2 - i), py, 1.01, i * 2 + 1, col); else r.rect(px, py + dy * (n / 2 - i), i * 2 + 1, 1.01, col, 0.75); } };
    tri(-1, 0, aim.x < 0, 1.25); tri(1, 0, aim.x > 0, 1.25); tri(0, -1, aim.y < 0, 0.6); tri(0, 1, aim.y > 0, 0.6);
    if (c.thumb) r.disc(clamp(c.thumb.x, X.x - R, X.x + R) + r.camX, clamp(c.thumb.y, X.y - R, X.y + R) + r.camY, R * 0.24, R * 0.24, C.white, 0.5);
    // Buttons
    let y = face(c.jump, rgb('#ff7f86'), rgb('#b8405c'), c.isDown('jump')); const jx = c.jump.x + r.camX, n = round(c.jump.r * 0.36);
    for (let i = 0; i < n; i++) r.rect(jx, y - n * 0.55 + i, i * 2 + 1, 1.01, C.cream); r.rect(jx, y + n * 0.75, n * 0.8, n * 0.7, C.cream);
    const ready = w.hero.dashes > 0; y = face(c.dash, ready ? rgb('#8fd3f0') : rgb('#a79fb8'), ready ? rgb('#4b7fb8') : rgb('#6f6787'), c.isDown('dash'));
    const dx = c.dash.x + r.camX, q = c.dash.r * 0.3, wob = ready ? sin(t * 5) * 0.8 : 0;
    for (const [a, b, s] of [[-0.9, 0.3, 0.7], [0, -0.2 , 1], [0.95, 0.25, 0.75], [0.05, 0.5, 0.8]]) r.disc(dx + a * q, y + b * q + wob * (a || 0.5), q * s, q * s, C.white, ready ? 1 : 0.6);
  }
}
