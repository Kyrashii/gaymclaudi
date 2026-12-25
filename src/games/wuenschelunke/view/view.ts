import { Renderer, rgb, type Rgb } from '@kit';
import { TAU, clamp, damp, ease, hash2 } from '@kit/math';
import { LOST, ZONES, isQuest } from '../data/talk';
import { WORLD_W, roomAt } from '../data/rooms';
import { BOSSES, type Boss } from '../sim/bosses';
import { KINDS, type Foe } from '../sim/foes';
import { CHARGE, LASH, REACH, STILL, hookFor, thornSide, type Hero } from '../sim/hero';
import { CH, CW, Cell, T, type Item, type Room } from '../sim/room';
import { FRESH, VILLAGE, folkOf, maxHp, need, type Tad } from '../sim/state';
import type { Ev, Shot, World } from '../sim/world';
import type { Controls } from './controls';
import { C, LOOKS, type Look } from './look';
import { paintNight, paintPanel } from './paint';
import { Painter } from './painter';

type Kind = 'bit' | 'puff' | 'star' | 'drop' | 'bubble';
interface Bit { x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; size: number; color: Rgb; kind: Kind; drag: number }
interface Ring { x: number; y: number; r: number; age: number; life: number; color: Rgb }
interface Deco { sheet: string; x: number; y: number; flip: boolean; front: boolean; sway: number; glow: Rgb | null }
interface Note { text: string; x: number; y: number; age: number; color: Rgb }
/** A foe that was just licked up flies along the tongue. */
interface Morsel { sheet: string; x: number; y: number; age: number; flip: boolean }
export interface Frame { alpha: number; hud: boolean; controls: Controls | null; /** Pixels at the bottom that a menu covers. */ panel?: number; pose?: 'rest' | 'cheer' | 'quak' | null; prompt?: string | null; /** Ulla in the middle, even at the edge of a room. */ free?: boolean; ending?: number; /** A line under the hearts, for the dream of all bosses. */ note?: string }

const { sin, cos, abs, floor, round, max, min, hypot, PI } = Math;
const mod = (v: number, n: number) => ((v % n) + n) % n;
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const SQ_W = CW * T, SQ_H = CH * T;
const GLOWING = /kristall|klunker-(hoch|tief|hang)|tiefe-|himmel-hoch-2|pumpe-hang-1|pumpe-hoch-1/;
const FOE_TINT: Record<string, Rgb> = { tropf: C.blue, assel: C.violet, motte: C.cream, wicht: rgb('#8fcb74'), pilz: C.pink, kaefer: C.blue, fleder: C.violet, schwamm: C.gold, ente: C.gold, ventil: C.red, zahnrad: C.ember, irrlicht: C.mint, angler: C.blue, feder: C.white };
const SHOT_TINT: Record<string, Rgb> = { spore: C.violet, kern: C.brown, seife: C.white, dampf: C.white, erde: C.brown, splitter: C.blue, tropfen: C.blue, kueken: C.gold, licht: C.violet, klapp: C.ember, daune: C.white, mutter: C.cream, rad: C.cream, welle: C.cream };
export const SHEET_OF: Record<string, string> = { 'krämer': 'kraemer' };

/** Draws a World and turns its events into sparkle. The rules never look in here. */
export class View {
  bits: Bit[] = []; rings: Ring[] = []; notes: Note[] = []; private morsels: Morsel[] = [];
  camX = 0; camY = 0; time = 0; shake = 0; freeze = 0; flash = 0; safeTop = 0; safeLeft = 0; safeRight = 0; viewH = 300;
  /** How far down the picture goes: behind a menu it goes on. */
  private full = 300; private free = false;
  private veil = 1; private room: Room | null = null; private look: Look = LOOKS.grund; private zone = '';
  private painted = new Map<string, boolean>(); private decor = new Map<string, Deco[]>();
  private px = 0; private py = 0; private hx = 0; private hy = 0; private lookX = 0; private lookY = 0;
  private anim = 'idle'; private animT = 0; private squash = 1; private squashV = 0; private trail: { x: number; y: number; flip: boolean }[] = [];
  private springT = new Map<string, number>(); private bossBar = 0; private bossMood = ''; private bossT = 0; private dark = 0;
  private pops = { heart: 0, coin: 0, funke: 0 }; /** A new zone, a room with a name or a boss: words for the big letters over the picture. */ onTitle: (big: string, small: string) => void = () => {}; private panelFor = 0; private nightFor = 0; private gulp = 0; /** Frames that Ulla has stood still in front of something. */ private muse = 0;

  constructor(readonly r: Renderer) {}

  /* ------------------------------------------------------------ rooms */
  /** The room changed: other pictures, other plants, camera jumps. */
  enter(w: World, quiet = false) {
    const r = w.room; this.room = r; this.look = LOOKS[r.zone]; this.veil = 1; this.bits = []; this.rings = []; this.notes = []; this.morsels = []; this.bossBar = 0; this.shake = 0;
    if (this.zone !== r.zone) {
      const a = this.painter.zone(r.zone); this.r.setImage('deep', a.deep); this.r.setImage('far', a.far); this.r.setImage('near', a.near, a.light);
      if (!quiet) this.onTitle(ZONES[r.zone], r.def.name ?? ''); this.zone = r.zone;
    } else if (!quiet && r.def.name) this.onTitle('', r.def.name);
    if (!this.decor.has(r.id + w.s.mirror)) this.decor.set(r.id + w.s.mirror, this.plant(r));
    this.px = this.hx = w.hero.x; this.py = this.hy = w.hero.y; this.lookX = 0; this.lookY = w.hero.y; this.trail = w.s.wear.map((_, i) => ({ x: w.hero.x - w.hero.face * (12 + i * 11), y: w.hero.y - 12, flip: w.hero.face < 0 })); this.aim(w, 0, true);
    for (const [sx, sy] of this.visible()) this.paint(sx, sy);
    // Old pictures go, the newest rooms stay ready.
    for (const k of this.painted.keys()) { if (this.painted.size <= 60) break; if (k.startsWith(`${r.id}/`)) continue; this.r.dropImage(k); this.painted.delete(k); }
    this.ahead(r);
  }
  private painter = new Painter();
  /** Has this room and the ones around it painted before anybody walks in. */
  private ahead(r: Room) {
    const m = this.mirror, all = [r]; for (let y = -1; y <= r.ch; y++) for (let x = -1; x <= r.cw; x++) if ((x < 0 || x >= r.cw) !== (y < 0 || y >= r.ch)) { const q = roomAt(r.cx + x, r.cy + y, m); if (q && !all.includes(q)) all.push(q); }
    for (const q of all) { this.painter.zoneSoon(q.zone); for (let y = 0; y < q.ch; y++) for (let x = 0; x < q.cw; x++) { const k = this.key(x, y, q); if (!this.painted.has(k)) this.painter.squareSoon(k, q, m, x, y); } }
  }
  destroy() { this.painter.destroy(); this.r.destroy(); }
  forget() { for (const k of this.painted.keys()) this.r.dropImage(k); this.painted.clear(); this.zone = ''; }
  private visible() { const r = this.room!, W = this.r.gl.canvas.width, out: [number, number][] = []; for (let y = max(0, floor(this.camY / SQ_H)); y <= min(r.ch - 1, floor((this.camY + this.full) / SQ_H)); y++) for (let x = max(0, floor(this.camX / SQ_W)); x <= min(r.cw - 1, floor((this.camX + W) / SQ_W)); x++) out.push([x, y]); return out; }
  private key(x: number, y: number, r = this.room!) { return `${r.id}/${this.mirror ? 'm' : ''}${x},${y}`; }
  private mirror = false;
  private paint(x: number, y: number) { const k = this.key(x, y); if (this.painted.has(k)) return false; const p = this.painter.square(k, this.room!, x, y); this.painted.set(k, !!p); if (p) this.r.setImage(k, p.color, p.normal); return true; }

  private plant(r: Room): Deco[] {
    const out: Deco[] = [], busy = new Set<number>(), z = r.zone, seed = [...r.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 3) % 997, rnd = (x: number, y: number, s: number) => hash2(x, y, seed + s), at = (x: number, y: number) => (x < 0 || y < 0 || x >= r.w || y >= r.h ? Cell.Solid : r.cells[y * r.w + x]);
    const mark = (p: { x: number; y: number }, n = 1) => { for (let i = -n; i <= n; i++) busy.add(floor((p.y - 1) / T) * r.w + floor(p.x / T) + i); };
    for (const p of [...r.lilies, ...r.buckets, ...r.folk]) mark(p, 2); if (r.id === VILLAGE) for (const p of folkOf(r, { ...FRESH, mirror: this.mirror, talk: { ringel: 2, fledi: 2, quacki: 2, schraub: 2, luzi: 2 } })) mark(p, 1); for (const p of [...r.signs, ...r.springs, ...r.fans, ...r.jets, ...r.items]) mark(p, 1); for (const p of r.pots) mark(p, 0); if (r.start) mark(r.start, 1); if (r.id === 'h7') for (let i = 0; i < 16; i++) mark({ x: 104 + i * 32, y: 192 }, 1);
    let gap = 0;
    for (let x = 1; x < r.w - 1; x++) { gap--; for (let y = 1; y < r.h; y++) {
      const c = at(x, y - 1), wet = c === Cell.Water;
      if (at(x, y) === Cell.Solid && (c === Cell.Air || wet) && !busy.has((y - 1) * r.w + x)) {
        const q = rnd(x, y, 11), flat = at(x - 1, y) === Cell.Solid && at(x + 1, y) === Cell.Solid && at(x - 1, y - 1) === c && at(x + 1, y - 1) === c, n = 1 + floor(rnd(x, y, 13) * 3); let high = 0; while (high < 6 && at(x, y - 1 - high) === c) high++;
        const put = (sheet: string, front: boolean) => out.push({ sheet: `${wet && z !== 'tiefe' && z !== 'bad' ? 'bad' : z}-${sheet}`, x: x * T + 8 + (rnd(x, y, 12) - 0.5) * 8, y: y * T + 2, flip: rnd(x, y, 14) > 0.5, front, sway: rnd(x, y, 15) * TAU, glow: null });
        if (flat && gap < 0 && q < 0.26 && high > 4 && !wet) { put(`hoch-${n}`, false); gap = 5; } else if (flat && q < 0.42 && high > 1 && !wet) put(`tief-${n}`, false); else if (q < 0.76) put(`gras-${wet ? 2 : 1 + (n % 2)}`, q > 0.6);
      }
      if (at(x, y - 1) === Cell.Solid && at(x, y) === Cell.Air && [1, 2, 3].every((k) => at(x, y + k) === Cell.Air) && at(x - 1, y - 1) === Cell.Solid && at(x + 1, y - 1) === Cell.Solid && rnd(x, y, 21) < 0.13) out.push({ sheet: `${z}-hang-${1 + floor(rnd(x, y, 22) * 2)}`, x: x * T + 8, y: y * T - 3, flip: rnd(x, y, 23) > 0.5, front: false, sway: rnd(x, y, 24) * TAU, glow: null });
    } }
    for (const d of out) if (GLOWING.test(d.sheet) && !d.sheet.includes('gras')) d.glow = d.sheet.startsWith('klunker') ? C.violet : /himmel|pumpe/.test(d.sheet) ? C.ember : C.mint;
    return out;
  }

  /** Before every step of the rules, so that drawing can slide between two steps. */
  mark(w: World) { this.px = w.hero.x; this.py = w.hero.y; }
  private aim(w: World, dt: number, now = false) {
    const h = w.hero, r = w.room, W = this.r.gl.canvas.width || 240, H = this.viewH, b = w.boss?.awake && !w.boss.dead ? w.boss : null;
    this.lookX = now ? h.face * W * 0.08 : damp(this.lookX, clamp(h.face * W * 0.1 + h.vx * 0.24, -W * 0.27, W * 0.27), 2.8, dt);
    const top = this.lookY - H * 0.2, low = this.lookY + H * 0.1; if (h.ground || h.water || h.slide) this.lookY = now ? this.hy : damp(this.lookY, this.hy, 6, dt); else if (this.hy < top) this.lookY += this.hy - top; else if (this.hy > low) this.lookY += this.hy - low;
    let x = this.hx + this.lookX - W / 2, y = this.lookY - H * 0.56; if (b) { x = this.hx * 0.62 + b.x * 0.38 - W / 2; y = this.lookY - H * 0.64; }
    const rw = r.w * T, rh = r.h * T; x = this.free ? this.hx - W / 2 : rw <= W ? (rw - W) / 2 : clamp(x, -6, rw - W + 6); y = rh <= H ? (rh - H) * 0.5 : clamp(y, -8, rh - H + 8);
    if (now) { this.camX = x; this.camY = y; } else { this.camX = damp(this.camX, x, b ? 4 : 10, dt); this.camY = damp(this.camY, y, 10, dt); }
  }

  /* ------------------------------------------------------------ little things that fly */
  add(b: Partial<Bit> & { x: number; y: number }) { if (this.bits.length < 420) this.bits.push({ vx: 0, vy: 0, g: 0, age: 0, life: 0.5, size: 2, color: C.white, kind: 'bit', drag: 3, ...b }); }
  burst(x: number, y: number, n: number, color: Rgb, speed = 70, o: Partial<Bit> = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.8); this.add({ x, y, vx: cos(a) * v, vy: sin(a) * v, color, size: Math.random() < 0.4 ? 3 : 2, ...o, life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.6) }); } }
  puff(x: number, y: number, n: number, vx = 0, vy = 0, size = 5, spread = 20, color: Rgb = C.cream) { for (let i = 0; i < n; i++) this.add({ x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 5, vx: vx * (0.4 + Math.random() * 0.8) + (Math.random() - 0.5) * spread, vy: vy * (0.4 + Math.random() * 0.8) + (Math.random() - 0.5) * spread, g: -14, size: size * (0.6 + Math.random() * 0.7), life: 0.35 + Math.random() * 0.3, color, kind: 'puff', drag: 5 }); }
  ring(x: number, y: number, r: number, color: Rgb, life = 0.35) { this.rings.push({ x, y, r, age: 0, life, color }); }
  note(text: string, x: number, y: number, color: Rgb = C.cream) { this.notes.push({ text, x, y, age: 0, color }); }
  private rumble(v: number) { this.shake = max(this.shake, v); }

  on(e: Ev, w: World) {
    const h = w.hero, dust = rgb(this.look.cap[1]), tiles = e.tiles ?? [];
    switch (e.t) {
      case 'room': this.mirror = w.s.mirror; this.enter(w); break;
      case 'jump': this.puff(h.x, h.y, 3, 0, 8, 3, 30, dust); this.squashV = 5; break;
      case 'walljump': this.puff(h.x - h.face * 6, h.y - 6, 4, -h.face * 30, 0, 3, 20, dust); this.squashV = 4; break;
      case 'bubble': for (let i = 0; i < 9; i++) this.add({ x: h.x + (Math.random() - 0.5) * 14, y: h.y, vx: (Math.random() - 0.5) * 70, vy: 20 + Math.random() * 50, size: 2 + Math.random() * 3, life: 0.6, kind: 'bubble', color: C.blue, drag: 4 }); this.ring(h.x, h.y, 16, C.blue, 0.3); this.squashV = 6; break;
      case 'land': this.puff(h.x - 5, h.y, 2, -36, 0, 3, 8, dust); this.puff(h.x + 5, h.y, 2, 36, 0, 3, 8, dust); this.squashV = -4.5; break;
      case 'thud': this.rumble(4); this.freeze = 0.04; this.ring(h.x, h.y, 28, C.cream, 0.3); this.puff(h.x - 6, h.y - 1, 5, -110, -6, 5, 20, dust); this.puff(h.x + 6, h.y - 1, 5, 110, -6, 5, 20, dust); this.squashV = -8; break;
      case 'splash': { const y = this.surface(w, e.x, e.y); for (let i = 0; i < 12; i++) this.add({ x: e.x + (Math.random() - 0.5) * 12, y, vx: (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 90, g: 380, size: 2, life: 0.7, kind: 'drop', color: rgb(this.look.water[2]), drag: 0.6 }); break; }
      case 'stroke': for (let i = 0; i < 4; i++) this.add({ x: h.x, y: h.y - 6, vx: (Math.random() - 0.5) * 30, vy: -10, g: -60, size: 2 + Math.random() * 2, life: 0.8, kind: 'bubble', color: C.white, drag: 1 }); break;
      case 'fling': this.ring(e.x, e.y, 18, C.gold, 0.28); this.burst(e.x, e.y, 8, C.gold, 90, { kind: 'star' }); this.squashV = 7; break;
      case 'spring': this.springT.set(`${e.x},${e.y}`, this.time); this.squashV = 9; this.burst(e.x, e.y - 10, 8, C.pink, 80); break;
      case 'ready': this.ring(h.x, h.y - 9, 14, C.gold, 0.25); break;
      case 'quak': this.rumble(4); this.freeze = 0.035; for (const [q, l] of [[66, 0.42], [48, 0.34], [30, 0.26]]) this.ring(e.x, e.y, q, q === 66 ? C.gold : C.cream, l); break;
      case 'shatter': { this.rumble(4); this.freeze = 0.05; const c = e.kind === 'C' ? [C.pink, C.violet, C.white] : [rgb('#b08a78'), rgb('#7a5a58'), rgb('#dcc0a8')]; tiles.slice(0, 40).forEach((i, n) => this.burst((i % w.room.w) * T + 8, floor(i / w.room.w) * T + 8, tiles.length > 16 ? 5 : 8, c[n % 3], 105, { g: 330, life: 0.8, drag: 1.1, size: 3 })); break; }
      case 'gulp': case 'burst': { const c = FOE_TINT[e.kind ?? ''] ?? C.cream; this.freeze = 0.045; this.burst(e.x, e.y, 9, c, 95, { life: 0.45 }); this.burst(e.x, e.y, 5, C.gold, 60, { kind: 'star', g: -50, life: 0.9 }); this.ring(e.x, e.y, 18, C.cream, 0.22); if (e.t === 'gulp') { this.morsels.push({ sheet: e.kind!, x: e.x, y: e.y + 8, age: 0, flip: h.face > 0 }); this.gulp = 0.4; } else this.puff(e.x, e.y, 5, 0, -10, 6, 60); break; }
      case 'hit': this.freeze = 0.035; this.burst(e.x, e.y, 6, FOE_TINT[e.kind ?? ''] ?? C.white, 80, { life: 0.3 }); this.ring(e.x, e.y, 11, C.white, 0.16); break;
      case 'clank': this.burst(e.x, e.y, 6, C.white, 90, { life: 0.22, kind: 'star' }); this.rumble(1.2); break;
      case 'ouch': case 'thorn': this.rumble(6); this.flash = 0.22; this.freeze = 0.08; this.pops.heart = 1; this.burst(h.x, h.y - 9, 10, C.red, 110); break;
      case 'dead': this.puff(h.x, h.y - 8, 14, 0, -30, 7, 100); this.burst(h.x, h.y - 8, 20, C.gold, 100, { kind: 'star', g: -40, life: 1.3 }); this.freeze = 0.15; break;
      case 'back': this.veil = max(this.veil, 0.75); this.px = this.hx = h.x; this.py = this.hy = h.y; this.puff(h.x, h.y - 8, 8, 0, -20, 5, 60); break;
      case 'coin': this.pops.coin = 1; this.burst(e.x, e.y - 3, 3, C.gold, 50, { life: 0.3, kind: 'star' }); break;
      case 'funke': this.pops.funke = 1; break;
      case 'heal': this.pops.heart = 1; this.pops.funke = 1; this.burst(h.x, h.y - 10, 12, C.red, 70, { g: -60, life: 0.8 }); this.ring(h.x, h.y - 9, 24, C.pink); break;
      case 'pot': this.burst(e.x, e.y, 12, rgb('#c9764f'), 105, { g: 330, life: 0.6, size: 3 }); this.puff(e.x, e.y, 3, 0, -10, 4, 30); this.freeze = 0.025; break;
      case 'item': this.freeze = 0.09; this.flash = 0; for (const q of [26, 46]) this.ring(e.x, e.y - 8, q, C.gold, 0.5); this.burst(e.x, e.y - 8, 30, C.gold, 130, { kind: 'star', life: 1, g: -20 }); break;
      case 'rest': this.pops.heart = 1; this.ring(e.x, e.y - 8, 44, C.pink, 0.6); this.burst(e.x, e.y - 8, 22, C.gold, 75, { g: -60, life: 1.1, kind: 'star' }); break;
      case 'bucket': this.puff(e.x, e.y - 6, 8, 0, -10, 6, 60); break;
      case 'popped': this.burst(e.x, e.y, 6, SHOT_TINT[e.kind ?? ''] ?? C.white, 60, { g: e.kind === 'seife' ? 0 : 200, life: 0.35 }); break;
      case 'spore': this.puff(e.x, e.y - 4, 8, 0, -16, 5, 80, C.violet); break;
      case 'pop': this.burst(e.x, e.y - 4, 7, rgb('#8a5f48'), 70, { g: 260 }); break;
      case 'steam': this.puff(e.x, e.y - 14, 5, 0, -10, 5, 50, C.white); break;
      case 'dig': this.burst(e.x, e.y, 14, rgb('#a9714e'), 100, { g: 300, vy: -70 }); this.puff(e.x, e.y, 5, 0, -10, 6, 60, C.brown); break;
      case 'bosswake': this.rumble(5); this.bossBar = -3; /* first the big letters, then the bar */ this.onTitle(BOSSES[w.boss!.kind].name, BOSSES[w.boss!.kind].title); break;
      case 'bossjump': this.burst(e.x, e.y, 12, this.look.shape === 'wurzeln' ? C.brown : C.cream, 100, { g: 300 }); break;
      case 'bossland': this.rumble(6); this.puff(e.x - 14, e.y - 2, 6, -120, -6, 6, 20, dust); this.puff(e.x + 14, e.y - 2, 6, 120, -6, 6, 20, dust); break;
      case 'splashbig': this.rumble(5); for (let i = 0; i < 26; i++) this.add({ x: e.x + (Math.random() - 0.5) * 50, y: e.y, vx: (Math.random() - 0.5) * 170, vy: -90 - Math.random() * 150, g: 400, size: 3, life: 0.9, kind: 'drop', color: rgb(this.look.water[2]), drag: 0.6 }); break;
      case 'bosscast': this.ring(e.x, e.y, 20, C.red, 0.3); break;
      case 'orb': this.ring(e.x, e.y - 16, 30, C.violet, 0.4); break;
      case 'lost': this.ring(e.x, e.y, 40, C.gold, 0.5); this.burst(e.x, e.y, 18, C.gold, 90, { kind: 'star', life: 1, g: -20 }); break;
      case 'glint': this.burst(e.x, e.y, 8, C.gold, 50, { kind: 'star' }); this.ring(e.x, e.y, 16, C.gold, 0.4); break;
      case 'suck': if (Math.random() < 0.6) { const a = Math.random() * TAU, d = 50 + Math.random() * 40; this.add({ x: e.x + cos(a) * d, y: e.y + sin(a) * d * 0.5, vx: -cos(a) * d * 2.4, vy: -sin(a) * d * 1.2, life: 0.4, color: C.mint, drag: 0 }); } break;
      case 'peck': this.rumble(3); this.burst(e.x, e.y - 2, 10, C.cream, 90, { g: 250 }); break;
      case 'gust': if (Math.random() < 0.5) this.add({ x: h.x - w.boss!.face * 120 + Math.random() * 60, y: h.y - Math.random() * 70, vx: w.boss!.face * 330, life: 0.6, size: 2, color: C.white, drag: 0 }); break;
      case 'dizzy': this.burst(e.x, e.y, 8, C.gold, 50, { kind: 'star' }); break;
      case 'bosshit': this.rumble(3); this.freeze = 0.05; this.burst(e.x, e.y, 10, C.gold, 120, { life: 0.5, kind: 'star' }); this.ring(e.x, e.y, 20, C.white, 0.2); break;
      case 'bossdown': this.rumble(10); this.freeze = 0.35; for (const q of [40, 80, 130]) this.ring(e.x, e.y, q, C.gold, 0.4 + q / 200); this.burst(e.x, e.y, 70, C.gold, 200, { life: 1.5, kind: 'star', g: -20 }); break;
      case 'bossend': this.burst(e.x, e.y - 20, 40, C.gold, 110, { life: 1.6, kind: 'star', g: -70 }); this.puff(e.x, e.y - 14, 16, 0, -20, 8, 90); break;
    }
  }
  private surface(w: World, x: number, y: number) { let ty = floor(y / T); while (ty > 0 && w.terrain.at(floor(x / T), ty - 1) === Cell.Water) ty--; return ty * T + 4; }

  /* ------------------------------------------------------------ one picture */
  draw(w: World, dt: number, f: Frame) {
    const { r } = this, s = w.s, h = w.hero, t = (this.time += dt), at = r.atlas, lk = this.look, room = w.room, VW = r.gl.canvas.width, VH = r.gl.canvas.height;
    const was = this.viewH; this.viewH = max(90, VH - (f.controls?.panel ?? f.panel ?? 0)); this.full = f.controls ? this.viewH : VH; this.free = !!f.free;
    if (this.room !== room) { this.mirror = s.mirror; this.enter(w, true); }
    this.hx = this.px + (h.x - this.px) * f.alpha; this.hy = this.py + (h.y - this.py) * f.alpha; if (hypot(h.x - this.px, h.y - this.py) > 30) { this.hx = h.x; this.hy = h.y; }
    this.aim(w, dt, was !== this.viewH);
    this.shake = max(0, this.shake - dt * 18); this.flash = max(0, this.flash - dt); this.veil = max(0, this.veil - dt * 4); this.gulp -= dt;
    for (const k of ['heart', 'coin', 'funke'] as const) this.pops[k] = max(0, this.pops[k] - dt * 3.5);
    const sh = calm?.matches ? 0 : this.shake, cx = round(this.camX + sin(t * 71) * sh * 0.5), cy = round(this.camY + cos(t * 83) * sh * 0.5);
    r.begin(cx, cy);
    let busy = false; for (const [x, y] of this.visible()) if (this.paint(x, y)) { busy = true; break; }
    const k0 = busy ? undefined : this.painter.ready; if (k0) { const p = this.painter.pick(k0); if (!this.painted.has(k0)) { this.painted.set(k0, !!p); if (p) r.setImage(k0, p.color, p.normal); } }
    const x0 = floor(cx / T) - 1, x1 = floor((cx + VW) / T) + 1, y0 = floor(cy / T) - 1, y1 = floor((cy + this.full) / T) + 1, seen = (x: number, y: number, m = 48) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + this.viewH + m + 30;
    this.backdrop(cx, cy, VW, t, f);

    /* scenery */
    const list = this.decor.get(room.id + s.mirror) ?? [];
    const decor = (front: boolean) => { for (const d of list) if (d.front === front && seen(d.x, d.y, 60)) { const soft = /gras|hang|hoch-2|wurzel-hoch|tiefe-hoch/.test(d.sheet), near = abs(d.x - h.x) < 14 && abs(d.y - h.y) < 14 && d.sheet.includes('gras') ? clamp(h.vx / 160, -0.5, 0.5) : 0; r.sprite(at.look(d.sheet, 'idle', 0).frame, d.x, d.y, { flip: d.flip, rot: soft ? sin(t * 1.4 + d.sway) * (d.sheet.includes('hang') ? 0.05 : 0.04) + near : 0 }); if (d.glow) r.light(d.x, d.y + (d.sheet.includes('hang') ? 16 : -14), 44 + sin(t * 2 + d.sway) * 4, d.glow, 0.7, 0.5); } };
    const [, back] = lk.back.map(rgb), big = w.lost; if (big && seen(big.x, big.y, 90)) { r.sprite(at.look(`alt-${big.what}`, 'idle', 0).frame, big.x, big.y + 5, { flip: s.mirror, tint: [0.42 + back[0] * 0.75, 0.42 + back[1] * 0.75, 0.42 + back[2] * 0.75], glow: 0.1 }); r.light(big.x, big.y - 34, 62, lk.lamp, s.lost.includes(big.what) ? 0.35 : 0.6 + 0.15 * sin(t * 2)); }
    decor(false);
    this.furniture(w, t, seen, f);
    for (const q of w.foes) if (q.kind === 'wicht' && seen(q.x, q.y)) this.foe(q, w, t);
    if (w.boss?.kind === 'maulwurf') this.boss(w.boss, w, t, dt);

    /* rock */
    for (const [x, y] of this.visible()) if (this.painted.get(this.key(x, y))) r.image(this.key(x, y), 0, 0, SQ_W, SQ_H, x * SQ_W, y * SQ_H);
    this.beyond(w, x0, x1, y0, y1);
    this.tiles(w, t, x0, x1, y0, y1);
    this.items(w, t, dt, seen);

    /* the living */
    if (w.boss && w.boss.kind !== 'maulwurf') this.boss(w.boss, w, t, dt);
    for (const q of w.foes) if (q.kind !== 'wicht' && seen(q.x, q.y)) this.foe(q, w, t);
    for (const c of w.coins) r.sprite(at.look('muenze', 'idle', t * (c.rest ? 0.7 : 1.5) + c.x * 0.03).frame, c.x, c.y - 5 + (c.rest ? sin(t * 4 + c.x) : 0), c.n > 1 ? { sx: 1.35, sy: 1.35 } : {});
    this.friends(w, t, dt);
    this.hero(w, t, dt, f);
    for (const q of w.shots) if (seen(q.x, q.y)) this.shot(q, w, t);
    this.steam(w, t);
    this.water(w, t, x0, x1, y0, y1);
    decor(true);
    this.particles(dt, h);
    this.weather(t, VW);
    if (f.hud) this.speech(w, t, f);

    /* light */
    const gloom = room.def.dark ? 0.62 : 1, off = w.boss?.kind === 'laterne' && w.boss.awake && w.boss.mood === 'dunkel' ? 1 : 0; this.dark = damp(this.dark, off, 6, dt);
    const glow = w.skills.glow, power = room.def.dark ? 1 : 0.55; r.light(this.hx, this.hy - 9, (glow ? 118 : room.def.dark ? 76 : 58) + sin(t * 3) * 2, glow ? C.glow : lk.lamp, (glow ? 1 : 0.62) * power, 0.5);
    r.onTop(() => {
      if (this.flash > 0) r.rectAt(0, 0, VW, this.full, C.red, this.flash * 0.8);
      if (w.dead) r.rectAt(0, 0, VW, this.full, rgb(lk.ink), clamp((w.dead - 0.7) * 1.8));
      if (this.veil > 0) r.rectAt(0, 0, VW, this.full, rgb(lk.ink), min(1, this.veil * 1.4));
      if (f.hud) { this.hud(w, t, VW); if (f.note) r.text(f.note, this.safeLeft + 10, this.safeTop + 44 + (maxHp(s) > (VW > 300 ? 12 : 7) ? 12 : 0), { align: 0, screen: true, color: C.gold }); if (w.boss?.awake) this.bar(w.boss, VW); }
      if (f.controls) this.buttons(f.controls, w, VW, VH, t, f);
    });
    const k = gloom * (1 - this.dark * 0.85); r.end({ ambient: [lk.ambient[0] * k, lk.ambient[1] * k, lk.ambient[2] * k], haze: lk.haze, vignette: lk.vignette, clear: rgb(lk.ink) });
  }

  private backdrop(cx: number, cy: number, VW: number, t: number, f: Frame) {
    const { r } = this, H = this.full, lk = this.look, layer = (name: string, k: number, o: object) => { const ox = mod(cx * k, 256), oy = mod(cy * k, 256); for (let y = -oy; y < H; y += 256) for (let x = -ox; x < VW; x += 256) r.imageAt(name, 0, 0, 256, 256, round(x), round(y), o); };
    if (this.look.shape === 'nacht') {
      if (this.nightFor !== H) { this.nightFor = H; r.setImage('night', paintNight(H)); }
      for (let x = 0; x < VW; x += 32) r.imageAt('night', 0, 0, 32, H, x, 0, { glow: 0.75 });
      for (let i = 0; i < 60; i++) { const x = mod(hash2(i, 1, 5) * 700 - cx * 0.03, VW + 10), y = hash2(i, 2, 5) * H * 0.8; r.rectAt(round(x), round(y), i % 9 ? 1 : 2, i % 9 ? 1 : 2, C.white, 0.35 + 0.6 * abs(sin(t * 1.3 + i))); }
      const mx = VW * 0.72 - cx * 0.02, my = H * 0.24; r.disc(cx + mx, cy + my, 32, 32, C.cream, 0.14); r.disc(cx + mx, cy + my, 21, 21, rgb('#fff3cf')); for (const [a, b, q] of [[-6, -5, 4], [7, 3, 5], [-3, 9, 3]]) r.disc(cx + mx + a, cy + my + b, q, q, rgb('#ecd9a8')); r.light(cx + mx, cy + my, 120, C.cream, 0.6);
      layer('near', 0.45, { tint: [0.9, 0.9, 1.1] });
    } else { layer('far', 0.25, { glow: 0.12 }); layer('near', 0.5, { glow: 0.06 }); }
    // Light that falls into the well.
    if (lk.shape === 'saeulen' || f.ending) r.onTop(() => { for (let i = 0; i < 3; i++) { const x = mod(i * 170 - cx * 0.4 + 40, VW + 160) - 60, w = 26 + (i % 2) * 16, a = 0.045 + 0.02 * sin(t * 0.7 + i * 2); for (let y = 0; y < H; y += 8) r.rectAt(round(x + y * 0.22), y, w + round(y * 0.05), 8, C.mint, a * (1 - (y / H) * 0.7)); } }, true);
    if (f.ending) r.onTop(() => { for (let i = 0; i < 50; i++) { const u = mod(t * (0.09 + (i % 5) * 0.02) + hash2(i, 1, 9), 1), x = hash2(i, 2, 9) * VW + sin(t + i) * 10; this.star(cx + x, cy + H * (1.05 - u * 1.15), i % 4 ? 1 : 2, i % 3 ? C.gold : C.white, sin(u * PI) * f.ending!); } });
  }

  /** Outside the room the rock goes on and gets darker; open doors lead into the dark. */
  private beyond(w: World, x0: number, x1: number, y0: number, y1: number) {
    const { r } = this, m = w.room, ink = rgb(this.look.ink), wx = m.cx * SQ_W, wy = m.cy * SQ_H;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ox = x < 0 ? -x : x >= m.w ? x - m.w + 1 : 0, oy = y < 0 ? -y : y >= m.h ? y - m.h + 1 : 0, d = max(ox, oy);
      if (!d) continue;
      if (w.terrain.at(x, y) === Cell.Solid) { const k = max(0.42, 1 - d * 0.06); r.image('deep', mod(wx + x * T, 256), mod(wy + y * T, 256), T, T, x * T, y * T, { tint: [k, k, k] }); }
      else r.rect(x * T + 8, y * T + 8, T, T, ink, min(0.97, 0.3 + d * 0.22));
    }
  }

  private tiles(w: World, t: number, x0: number, x1: number, y0: number, y1: number) {
    const { r } = this, at = r.atlas, m = w.room, z = m.zone, c = w.terrain.cells, spr = (s: string, x: number, y: number, o = {}, time = 0) => r.sprite(at.look(s, 'idle', time).frame, x * T + 8, y * T + 8, o);
    for (let y = max(0, y0); y <= min(m.h - 1, y1); y++) for (let x = max(0, x0); x <= min(m.w - 1, x1); x++) switch (c[y * m.w + x]) {
      case Cell.Plank: spr(`steg-${z}`, x, y); break;
      case Cell.Spike: r.sprite(at.look(`dorn-${z}`, 'idle', 0).frame, x * T + 8, y * T + 8, { rot: (thornSide(w.terrain, x, y) * PI) / 2 }); break;
      case Cell.Crack: spr('riss', x, y); break;
      case Cell.Crystal: spr('kristall', x, y); if ((x + y) % 2) r.light(x * T + 8, y * T + 8, 26, C.pink, 0.4 + 0.15 * sin(t * 2 + x)); if (hash2(x, y, floor(t * 3)) > 0.985) this.star(x * T + hash2(x, y, 1) * 16, y * T + hash2(x, y, 2) * 16, 2, C.white, 1); break;
      case Cell.Dream: { const on = w.terrain.glow, bob = on ? 0 : sin(t * 2 + x + y) * 1; r.sprite(at.look(on ? 'traum-an' : 'traum', 'idle', 0).frame, x * T + 8, y * T + 8 + bob, on ? {} : { alpha: 0.5 + 0.25 * sin(t * 2 + x) }); if (on) r.light(x * T + 8, y * T + 8, 28, C.blue, 0.45); break; }
      case Cell.Left: case Cell.Right: spr('band', x, y, { flip: c[y * m.w + x] === Cell.Left }, t); break;
    }
  }

  private furniture(w: World, t: number, seen: (x: number, y: number) => boolean, f: Frame) {
    const { r } = this, at = r.atlas, m = w.room, s = w.s, h = w.hero, put = (sheet: string, x: number, y: number, time = 0, o = {}, clip = 'idle') => r.sprite(at.look(sheet, clip, time).frame, x, y, o);
    if (m.id === 'h7') { const over = s.bosses.includes('storch'), x = over ? 168 : (m.w * T) / 2; put(over && s.done ? 'nest-kueken' : 'nest', x, 193, t); r.light(x, 176, 60, C.gold, 0.7); if (over && s.done) { put('storch', 214, 193, t, { flip: true }, 'geh'); } }
    m.lilies.forEach((l, i) => { const on = s.lily.room === m.id && s.lily.n === i; put(on ? 'seerose-an' : 'seerose', l.x, l.y + 1, t); if (on) { r.light(l.x, l.y - 10, 72 + sin(t * 2.4) * 4, C.pink, 0.95, 0.5); if (Math.random() < 0.05) this.add({ x: l.x + (Math.random() - 0.5) * 20, y: l.y - 8, vy: -16, color: C.gold, size: 1, life: 1.4, drag: 0 }); } });
    for (const b of m.buckets) put('eimer', b.x, b.y + 1, t);
    for (const p of m.fans) { put('geblaese', p.x, p.y + 1, t); for (let i = 0; i < 9; i++) { const u = mod(t * 0.9 + i / 9, 1), y = p.y - 6 - u * (p.y - p.top - 6); r.onTop(() => r.rect(p.x + sin(i * 5 + t * 3) * 9, y, 1, 7, C.white, 0.5 * sin(u * PI))); } if (Math.random() < 0.25) this.add({ x: p.x + (Math.random() - 0.5) * 12, y: p.y - 8, vy: -130, size: 4, life: 0.7, kind: 'puff', color: C.white, drag: 0.4 }); }
    for (const p of m.jets) put('rohr', p.x, p.y + 1);
    for (const p of m.springs) { const q = t - (this.springT.get(`${p.x},${p.y}`) ?? -9); put('huepfpilz', p.x, p.y + 1, q, {}, q < 0.35 ? 'boing' : 'idle'); r.light(p.x, p.y - 10, 40, C.pink, 0.6); }
    for (const p of m.signs) put('schild', p.x, p.y + 1);
    for (const p of w.pots) put('topf', p.x, p.y + 1);
    if (m.id === VILLAGE) this.village(w, t);
    for (const p of w.folk) { if (!seen(p.x, p.y)) continue; const sheet = p.who === 'luzi' && (s.talk.luzi ?? 0) > 1 ? 'luzi-an' : SHEET_OF[p.who] ?? p.who; put(sheet, p.x, p.y + 1 - (s.done && isQuest(p.who) ? max(0, sin(t * 5 + p.x)) * 3 : 0), t, { flip: !/baum|teich|krämer/.test(p.who) && h.x < p.x }); if (p.who === 'baum') r.light(p.x, p.y - 52, 88, C.gold, 0.85); if (sheet === 'luzi-an') r.light(p.x, p.y - 12, 100, C.ember, 1); if (p.who === 'teich') r.light(p.x, p.y - 4, 40, C.blue, 0.5); }
    const target = w.skills.hook && f.hud && h.zip < 0 ? hookFor(h, STILL, w.terrain) : -1;
    m.hooks.forEach((p, i) => { if (!seen(p.x, p.y)) return; const busy = h.zip === i; r.rect(p.x, p.y - 20, 1, 22, rgb('#6d5578')); put('haken', p.x, p.y, t + i, { rot: busy ? sin(t * 30) * 0.15 : 0 }); r.light(p.x, p.y, 62 + sin(t * 5 + i) * 3, C.ember, w.skills.hook ? 0.9 : 0.55, 0.5); if (i === target) r.onTop(() => r.ring(p.x, p.y, 12 + sin(t * 7), 12 + sin(t * 7), C.gold, 0.9, 1)); });
  }

  /** The village gets brighter with every sigh that is gone, and the tadpoles she found swim over the pond. */
  private village(w: World, t: number) {
    const { r } = this, n = w.s.bosses.length, wide = w.room.w * T, lamps = [C.gold, C.pink, C.mint, C.blue];
    for (let k = 0; k < n; k++) {
      const x0 = 40 + k * 158, x1 = min(wide - 30, x0 + 150), len = x1 - x0; if (x1 < r.camX - 40 || x0 > r.camX + r.gl.canvas.width + 40) continue;
      for (let i = 0; i <= len; i += 2) { const u = i / len; r.rect(x0 + i, 74 + (k % 2) * 8 + sin(u * PI) * 20, 2, 1, rgb('#5a4a68')); }
      for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, x = x0 + u * len + sin(t * 1.1 + i) * 0.8, y = 78 + (k % 2) * 8 + sin(u * PI) * 20, c = lamps[(i + k) % 4], on = 0.75 + 0.25 * sin(t * 2.2 + i * 1.7 + k); r.rect(x, y - 2, 3, 1, C.ink); r.disc(x, y + 1, 2.6, 3, c, on); r.rect(x - 1, y, 1, 1, C.white, on); r.light(x, y, 34, c, 0.42 * on); }
    }
    const p = w.folk.find((q) => q.who === 'teich'); if (!p) return;
    w.s.tads.filter((q) => !w.s.wear.includes(q)).forEach((q, i) => { const a = t * 0.7 + i * 2.4, X = p.x + cos(a) * (17 - (i % 3) * 3), hop = max(0, sin(t * 1.6 + i * 2)) ** 6 * 12; r.sprite(r.atlas.look(`tad-${q}`, 'idle', t + i).frame, X, p.y - 4 + sin(a) * 2 - hop, { flip: sin(a) > 0, sx: 0.75, sy: 0.75 }); });
  }

  private items(w: World, t: number, dt: number, seen: (x: number, y: number) => boolean) {
    const { r } = this, at = r.atlas;
    for (const i of w.room.items) {
      if (w.s.items.includes(i.id) || !seen(i.x, i.y)) { if (i.kind === 'skill' && seen(i.x, i.y)) r.sprite(at.look('schrein', 'idle', 0).frame, i.x, i.y + 1); continue; }
      const y = i.y - 8 + sin(t * 2.4 + i.x) * 2, c = i.kind === 'heart' ? C.pink : i.kind === 'skill' || i.kind === 'wish' ? C.gold : C.blue;
      if (i.kind === 'skill') { r.sprite(at.look('schrein', 'idle', 0).frame, i.x, i.y + 1); const Y = i.y - 28 + sin(t * 2) * 3; r.light(i.x, Y, 96, C.gold, 1.1, 0.5); r.onTop(() => { for (let k = 0; k < 8; k++) { const a = t * 0.5 + (k * TAU) / 8; r.rect(i.x + cos(a) * 24, Y + sin(a) * 24, 12, 2, C.gold, 0.35, a); } }); r.sprite(at.look(`i-${i.what}`, 'idle', t).frame, i.x, Y); if (Math.random() < dt * 7) this.add({ x: i.x + (Math.random() - 0.5) * 44, y: Y + (Math.random() - 0.5) * 40, kind: 'star', color: C.gold, life: 0.7, vy: -10 }); continue; }
      r.light(i.x, y, 48 + sin(t * 4) * 4, c, 0.85, 0.6); r.disc(i.x, y, 12, 12, c, 0.13);
      if (i.kind === 'tad') { r.sprite(at.look(`tad-${i.what}`, 'idle', t).frame, i.x, y + 5); r.disc(i.x, y, 11, 11, C.blue, 0.2); r.ring(i.x, y, 11, 11, C.white, 0.8, 1); r.rect(i.x - 5, y - 5, 3, 2, C.white); }
      else r.sprite(at.look(sheetOf(i), 'idle', t).frame, i.x, y);
      if (Math.random() < dt * 3) this.add({ x: i.x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 18, color: c, kind: 'star', life: 0.6, vy: -8 });
    }
  }

  /* ------------------------------------------------------------ Ulla */
  pose(w: World, f: Frame): string {
    const h = w.hero;
    if (f.pose) return f.pose;
    if (w.thornT > 0 || (w.inv > 0.95 && h.lock > 0)) return 'ouch';
    if (h.zip >= 0) return 'zip'; if (h.pound) return 'pound'; if (h.flat) return 'flat';
    if (w.quakT < 0.3) return 'quak'; if (h.lash > 0) return h.lashY < 0 ? 'lickup' : h.lashY > 0 ? 'lickdown' : 'lick';
    if (h.charge > 0.16) return 'puff'; if (h.slide) return 'wall'; if (h.water && !h.ground) return 'swim';
    if (!h.ground) return h.vy < 20 ? 'jump' : 'fall';
    return abs(h.vx) > 12 ? 'run' : h.duck ? 'rest' : 'idle';
  }
  private hero(w: World, t: number, dt: number, f: Frame) {
    const { r } = this, h = w.hero, at = r.atlas, p = this.pose(w, f), x = this.hx, y = this.hy;
    if (p !== this.anim) { this.anim = p; this.animT = 0; }
    const flat = p === 'flat'; this.animT += dt * (p === 'run' ? 0.45 + abs(h.vx) / 180 : flat ? min(1, abs(h.vx) / 40) : p === 'swim' ? 0.5 + hypot(h.vx, h.vy) / 160 : 1);
    this.squashV += (1 - this.squash) * 420 * dt - this.squashV * 16 * dt; this.squash = clamp(this.squash + this.squashV * dt, 0.6, 1.45);
    if (w.dead) return;
    const frame = at.look('ulla', p, this.animT).frame, blink = w.inv > 0 && w.inv < 1.1 && !w.thornT && sin(t * 42) > 0.2, k = this.gulp > 0 ? 1 + sin(this.gulp * 16) * 0.08 : 1, full = h.charge / (w.has('echo') ? 0.34 : CHARGE);
    if (w.has('flitz') && p === 'run' && Math.random() < dt * 12) this.add({ x: x - h.face * 8, y: y - 4 - Math.random() * 10, vx: -h.face * 40, color: C.blue, life: 0.25, size: 2 });
    if (h.slide && h.vy > 20 && Math.random() < dt * 14) this.puff(x + h.wall * 6, y - 4, 1, 0, -10, 3, 8, rgb(this.look.cap[1]));
    if (p === 'run' && Math.random() < dt * 6) this.puff(x - h.face * 5, y - 1, 1, -h.face * 18, -4, 3, 6, rgb(this.look.cap[1]));
    if (h.under && Math.random() < dt * 2.4) this.add({ x: x + h.face * 6, y: y - 14, vx: h.face * 4, vy: -16, g: -30, size: 2 + Math.random() * 2, life: 1.2, kind: 'bubble', color: C.white, drag: 0.5 });
    if (full > 0.25) { r.light(x, y - 8, 40 + full * 14, C.gold, min(1, full)); if (full >= 1) { r.onTop(() => r.ring(x, y - 9, 13 + sin(t * 18), 13 + sin(t * 18), C.gold, 0.75, 1)); if (Math.random() < dt * 14) { const a = Math.random() * TAU; this.add({ x: x + cos(a) * 18, y: y - 9 + sin(a) * 18, vx: -cos(a) * 40, vy: -sin(a) * 40, life: 0.4, color: C.gold, drag: 0, kind: 'star' }); } } }
    // The belly glows from inside.
    if (w.skills.glow) r.disc(x, y - 8, 13, 13, C.glow, 0.12 + 0.05 * sin(t * 3));
    r.sprite(frame, x + (full >= 1 ? sin(t * 60) * 0.6 : 0), y + 1, { flip: h.face < 0, sx: (2 - this.squash) * k, sy: this.squash * (2 - k), alpha: blink ? 0.4 : 1, glow: w.skills.glow ? 0.25 : 0.05 });
    if (w.s.gifts >= 6 && !flat && p !== 'ouch' && p !== 'pound') r.sprite(at.look('krone', 'idle', 0).frame, x + (p === 'run' || p === 'lick' ? h.face * 2 : 0), y + 4 - at.size(frame).oy * this.squash, { rot: sin(t * 3) * 0.05 });
    this.tongue(w, x, y);
  }
  private tongue(w: World, x: number, y: number) {
    const { r } = this, h = w.hero; let tx = 0, ty = 0, mx = x + h.face * 8, my = y - 11;
    if (h.zip >= 0) { const g = w.room.hooks[h.zip], k = min(1, h.zipT / 0.06); my = y - 17; mx = x + h.face * 3; tx = mx + (g.x - mx) * k; ty = my + (g.y - my) * k; }
    else if (h.lash > 0) { const u = 1 - h.lash / LASH, k = u < 0.35 ? ease.out(u / 0.35) : 1 - ((u - 0.35) / 0.65) ** 2, reach = REACH * (w.has('schlacks') ? 1.4 : 1); if (h.lashX) { tx = mx + h.face * (reach - 8) * k; ty = my + sin(u * 9) * 1.5; } else if (h.lashY < 0) { mx = x + h.face * 2; my = y - 18; tx = mx; ty = my - (reach - 4) * k; } else { mx = x + h.face * 3; my = y - 4; tx = mx; ty = my + reach * 0.62 * k; } }
    else return;
    const d = hypot(tx - mx, ty - my), n = max(1, round(d / 2)); if (d < 2) return;
    for (const [c, q] of [[C.tongueDark, 1.4], [C.tongue, 0]] as const) { for (let i = 0; i <= n; i++) { const u = i / n; r.disc(mx + (tx - mx) * u, my + (ty - my) * u, 1.5 + q - (u > 0.3 && u < 0.7 ? 0.4 : 0), 1.5 + q - (u > 0.3 && u < 0.7 ? 0.4 : 0), c); } r.disc(tx, ty, 3.4 + q, 3.4 + q, c); }
    r.disc(tx - 1, ty - 1.4, 1, 1, C.pink); r.light(tx, ty, 26, C.pink, 0.4);
  }
  /** Tadpoles swim through the air behind her. */
  private friends(w: World, t: number, dt: number) {
    const { r } = this, h = w.hero, wear = w.s.wear; let lx = this.hx, ly = this.hy - 12;
    while (this.trail.length < wear.length) this.trail.push({ x: this.hx, y: this.hy - 12, flip: false }); this.trail.length = wear.length;
    wear.forEach((id: Tad, i) => { const p = this.trail[i], gx = lx - (i ? (lx > p.x ? 10 : -10) : h.face * 15), gy = ly - (i ? 0 : 3), ox = p.x; p.x = damp(p.x, gx, 6 - i, dt); p.y = damp(p.y, gy, 6 - i, dt); if (abs(p.x - ox) > 0.15) p.flip = p.x < ox; else p.flip = h.face < 0; lx = p.x; ly = p.y; if (!w.dead) { r.sprite(r.atlas.look(`tad-${id}`, 'idle', t + i * 0.3).frame, p.x, p.y + 4 + sin(t * 4 + i * 1.7) * 2.5, { flip: p.flip, sx: 0.9, sy: 0.9 }); if (w.room.def.dark) r.light(p.x, p.y, 24, C.blue, 0.4); } });
  }

  /* ------------------------------------------------------------ sighs and bosses */
  private foe(q: Foe, w: World, t: number) {
    const { r } = this, at = r.atlas, k = KINDS[q.kind]; let clip = q.mood, y = q.y + 1, x = q.x, time = t + q.seed * 0.13, sx = 1, sy = 1, rot = 0;
    if (q.kind === 'tropf' || q.kind === 'pilz') { clip = q.ground ? 'geh' : 'luft'; }
    if (q.kind === 'wicht') { if (q.mood === 'unten') { r.sprite(at.look('wicht', 'unten', time).frame, x, y); return; } time = q.t; }
    if (q.kind === 'kaefer' && q.stun > 0) clip = 'wirr';
    if (q.mood === 'ziel') { x += sin(t * 70) * 1; clip = 'geh'; }
    if (q.kind === 'fleder' && q.mood === 'heim') clip = 'geh';
    if (q.kind === 'fleder' && q.mood === 'hang') y -= 1;
    if (q.kind === 'irrlicht') r.light(q.x, q.y - 7, 56, C.mint, 0.9);
    if (q.kind === 'angler') r.light(q.x + q.face * 12, q.y - 18, 40, C.gold, 0.9);
    if (q.hurt > 0) { sx = 1.12; sy = 0.88; } if (q.stun > 0 && k.air) rot = sin(t * 9) * 0.25;
    r.sprite(at.look(q.kind, clip, time).frame, x, y, { flip: q.face < 0, tint: C.white, flash: q.hurt > 0 ? 0.8 : 0, sx, sy, rot });
    if (q.stun > 0) this.stars(q.x, q.y - k.h - 6, 9, t);
    if ((q.mood === 'ziel' || (q.kind === 'ente' && q.mood === 'zisch' && q.t < 0.3) || (q.kind === 'assel' && q.mood === 'roll' && q.t < 0.25))) r.onTop(() => r.text('!', q.x, q.y - k.h - 10, { color: C.red }));
    if (w.room.def.dark && q.kind !== 'irrlicht') r.light(q.x, q.y - 8, 30, C.pink, 0.4);
  }
  private stars(x: number, y: number, rad: number, t: number) { this.r.onTop(() => { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; this.star(x + cos(a) * rad, y + sin(a) * 3, 1, C.gold, 1); } }); }

  private boss(b: Boss, w: World, t: number, dt: number) {
    const { r } = this, at = r.atlas, k = BOSSES[b.kind], floorY = 12 * T; let clip = 'geh', x = b.x, y = b.y, alpha = 1, flip = b.face < 0, time = b.t;
    if (b.mood !== this.bossMood) { this.bossMood = b.mood; this.bossT = 0; } this.bossT += dt;
    if (b.kind === 'maulwurf' && b.awake && !b.dead && (b.mood === 'grab' || b.mood === 'warn')) {
      const warn = b.mood === 'warn', q = warn ? 1.5 : 1, s = sin(t * (warn ? 60 : 30)) * (warn ? 2 : 1); r.disc(x + s, floorY + 1, 20 * q, 8 * q, rgb('#5f3830')); r.disc(x + s, floorY, 17 * q, 7 * q, rgb('#8a5540')); r.disc(x + s - 4, floorY - 3 * q, 8 * q, 3 * q, rgb('#ad7450')); if (Math.random() < dt * 24) this.add({ x: x + (Math.random() - 0.5) * 24, y: floorY - 4, vx: (Math.random() - 0.5) * 50, vy: -60 - Math.random() * 50, g: 300, color: rgb('#ad7450'), life: 0.5, size: 3 }); if (warn) r.onTop(() => r.text('!', x, floorY - 26, { color: C.red, scale: 2 })); return;
    }
    if (!b.awake) { clip = { maulwurf: 'wirr', krabbe: 'geh', quietsch: 'geh', schnecke: 'geh', laterne: 'geh', storch: 'muede' }[b.kind]; const u = mod(t * 0.6, 1); r.onTop(() => r.text('z', x + 16 + sin(u * 6) * 3, y - k.h - 8 - u * 16, { color: C.blue, alpha: 1 - u })); time = t * 0.4; }
    else if (b.stun > 0) { clip = b.kind === 'krabbe' || b.kind === 'schnecke' ? 'wirr' : 'geh'; time = t; }
    else switch (b.kind) {
      case 'maulwurf': clip = b.mood === 'sprung' || b.mood === 'wirr' ? b.mood : 'geh'; break;
      case 'krabbe': clip = b.mood === 'klopf' ? 'klopf' : b.mood === 'funkel' ? 'klopf' : b.mood === 'kreisel' ? 'kreisel' : 'geh'; if (b.mood === 'funkel') time = b.t % 0.5; break;
      case 'quietsch': clip = b.mood === 'hops' ? (b.t < 0.45 ? 'ducken' : 'sprung') : b.mood === 'kueken' ? 'blasen' : b.mood === 'blasen' || b.mood === 'welle' ? b.mood : 'geh'; if (b.mood === 'welle' && b.t > 0.6 && Math.random() < dt * 40) this.add({ x: x - b.face * 24, y: y - 2, vx: -b.face * 60, vy: -90 - Math.random() * 60, g: 380, kind: 'drop', color: C.white, size: 3, life: 0.6 }); break;
      case 'schnecke': clip = b.mood === 'rolle' ? 'rolle' : b.mood === 'pause' ? 'geh' : 'schuss'; if (b.mood === 'rolle' && b.t < 0.65) { x += sin(t * 60) * 1.5; } if (b.mood === 'rolle') { flip = b.vx < 0; time = t; } if (Math.random() < dt * 5) this.puff(x - b.face * 6, y - 52, 1, 0, -26, 4, 8, C.white); break;
      case 'laterne': clip = (b.mood === 'dunkel' && b.t > 0.7) || b.mood === 'sog' || b.mood === 'kreis' ? 'auf' : 'geh'; time = t; if (b.mood === 'dunkel') { alpha = b.t < 0.7 ? clamp(1 - b.t * 2) : 1; } break;
      case 'storch': clip = b.mood === 'pick2' ? 'pick' : b.mood === 'pause' ? 'geh' : b.mood === 'sturz' ? (b.t < 0.5 ? 'flug' : 'sturz') : b.mood; if (b.mood === 'flug' || b.mood === 'sturz') time = t; break;
    }
    if (b.kind === 'laterne') r.light(x + (flip ? -1 : 1) * 16, y - 42, 100 + sin(t * 4) * 6, C.gold, 1.1 * alpha + 0.2);
    if (b.dead) { x += sin(t * 60) * 1.6; alpha = clamp((1.8 - b.dead) * 2); if (Math.random() < dt * 26) { const px = x + (Math.random() - 0.5) * k.w * 2, py = y - Math.random() * k.h; this.burst(px, py, 7, C.gold, 90, { kind: 'star', life: 1, g: -50 }); this.puff(px, py, 3, 0, -20, 6, 50); this.rumble(3); } clip = { maulwurf: 'wirr', krabbe: 'wirr', quietsch: 'ducken', schnecke: 'wirr', laterne: 'geh', storch: 'muede' }[b.kind]; time = t; }
    r.sprite(at.look(b.kind, clip, time).frame, x, y + 1, { flip, tint: C.white, flash: b.hurt > 0 ? 0.75 : 0, alpha, sx: b.hurt > 0 ? 1.05 : 1, sy: b.hurt > 0 ? 0.95 : 1 });
    r.light(x, y - k.h / 2, 70, this.look.lamp, 0.45);
    if (b.awake && !b.dead && (b.stun > 0 || b.mood === 'wirr' || b.mood === 'muede')) this.stars(x, y - k.h - 12, 16, t);
    // Where the stork comes down.
    if (b.kind === 'storch' && b.mood === 'sturz' && b.t < 0.75) { r.disc(b.t < 0.5 ? w.hero.x : b.tx, floorY, 14, 3, C.red, 0.5); }
  }
  private shot(q: Shot, w: World, t: number) {
    const { r } = this;
    if (q.wait && q.wait > 0) { const y = 12 * T; r.disc(q.x, y, 8, 2.5, C.red, 0.45); r.rect(q.x, y - 70, 1, 140, C.red, 0.14 + 0.1 * sin(t * 24)); return; }
    if (q.g && q.vy > 0 && w.boss) r.disc(q.x, 12 * T, 6, 2, C.ink, 0.25);
    r.sprite(r.atlas.look(`s-${q.kind}`, 'idle', q.age).frame, q.x, q.y, { flip: q.vx < 0, sx: q.r > 7 ? 1.2 : 1, sy: q.r > 7 ? 1.2 : 1 });
    if (/licht|splitter|welle|klapp/.test(q.kind)) r.light(q.x, q.y, 28, SHOT_TINT[q.kind], 0.8);
  }
  private steam(w: World, t: number) {
    const { r } = this, column = (x: number, y: number, high: number, k: number) => { r.rect(x, y - (high * k) / 2, 15 * k, high * k, C.cream, 0.5); r.rect(x, y - (high * k) / 2, 8 * k, high * k, C.white, 0.85); for (let i = 0; i < 8; i++) { const u = mod(i / 8 + t * 2.6, 1); r.disc(x + sin(i * 9 + t * 8) * 7, y - u * high * k, 5 + u * 4, 5 + u * 4, C.white, 0.65 * k); } r.light(x, y - high / 2, 60, C.ember, 0.6 * k); };
    const p = w.time % 2.6; for (const j of w.room.jets) { if (p > 1.6 && p < 2.35) column(j.x, j.y - 6, 58, clamp(min((p - 1.6) * 9, (2.35 - p) * 9))); else if (p > 1.05 && p < 1.6 && Math.random() < 0.3) this.puff(j.x, j.y - 8, 1, 0, -30, 3, 14, C.white); }
    for (const j of w.jets) { if (j.age < j.wait) { r.rect(j.x, j.y, 22, 3, C.red, 0.4 + 0.4 * sin(t * 26)); r.rect(j.x, j.y - 60, 20, 120, C.red, 0.05 + 0.1 * (j.age / j.wait)); } else column(j.x, j.y, 120, clamp(min((j.age - j.wait) * 10, (j.wait + 0.65 - j.age) * 7))); }
  }

  private water(w: World, t: number, x0: number, x1: number, y0: number, y1: number) {
    const { r } = this, m = w.room, c = w.terrain.cells, [a, b, d] = this.look.water.map(rgb), ax = max(0, x0), bx = min(m.w - 1, x1), wet = (x: number, y: number) => y >= 0 && c[y * m.w + x] === Cell.Water, h = w.hero;
    for (let y = max(0, y0); y <= min(m.h - 1, y1); y++) { let from = -1; for (let x = ax; x <= bx + 1; x++) { const on = x <= bx && wet(x, y); if (on && from < 0) from = x; if (!on && from >= 0) {
      const top = !wet(from, y - 1) && w.terrain.at(from, y - 1) !== Cell.Solid, W = (x - from) * T, X = from * T; let deep = 0; while (deep < 6 && wet(from, y - 1 - deep)) deep++;
      const Y = y * T + (top ? 5 : 0), H = T - (top ? 5 : 0); r.rect(X + W / 2, Y + H / 2, W, H, a, 0.36 + deep * 0.03); r.rect(X + W / 2, Y + H / 2, W, H, b, 0.13);
      if (top) for (let q = X; q < X + W; q += 2) { const near = abs(q - h.x) < 16 && h.water && !h.under ? cos((q - h.x) * 0.3) * 1.2 : 0, v = y * T + 4 + sin(q * 0.09 + t * 2.4) * 1.2 + sin(q * 0.21 - t * 1.7) * 0.8 + near; r.rect(q + 1, (v + Y) / 2 + 0.5, 2, max(1, Y - v + 1), a, 0.4); r.rect(q + 1, v, 2, 1, d, 0.95); r.rect(q + 1, v + 1, 2, 1, b, 0.7); }
      from = -1;
    } } }
    r.onTop(() => { for (let i = 0; i < 26; i++) { const x = x0 * T + mod(i * 53 + sin(t * 0.4 + i) * 14 - x0 * T, (x1 - x0) * T), y = y0 * T + mod(i * 37 + t * (i % 3 ? -9 : 0) - y0 * T, (y1 - y0) * T), tx = floor(x / T), ty = floor(y / T); if (tx >= 0 && tx < m.w && ty >= 0 && ty < m.h && wet(tx, ty) && wet(tx, ty - 1)) { if (i % 3) r.ring(x, y, 2, 2, d, 0.4, 1); else r.rect(x, y, 8 + (i % 4) * 3, 1, d, 0.18 + 0.12 * sin(t * 2 + i)); } } });
  }

  private star(x: number, y: number, s: number, c: Rgb, a: number) { const { r } = this; r.rect(x, y, s * 2 + 1, 1, c, a); r.rect(x, y, 1, s * 2 + 1, c, a); }
  private particles(dt: number, h: Hero) {
    const { r } = this;
    for (const b of this.bits) {
      b.age += dt; const d = Math.exp(-b.drag * dt); b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life; if (k <= 0) continue;
      if (b.kind === 'puff') { const s = b.size * (0.55 + 0.75 * ease.out(1 - k)); r.disc(b.x, b.y, s, s, b.color, min(0.7, k * 1.2)); }
      else if (b.kind === 'bubble') r.onTop(() => { r.ring(b.x, b.y, b.size, b.size, C.white, min(0.9, k * 2), 1); r.disc(b.x, b.y, b.size, b.size, b.color, 0.2 * k); });
      else if (b.kind === 'drop') r.rect(b.x, b.y, max(1, round(b.size * 0.6)), b.size, b.color, min(1, k * 2));
      else r.onTop(() => { if (b.kind === 'star') this.star(b.x, b.y, max(0, round(b.size * k)), b.color, min(1, k * 2)); else { const s = max(1, round(b.size * k)); r.rect(b.x, b.y, s, s, b.color, min(1, k * 2)); } });
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const g of this.rings) { g.age += dt; const k = clamp(g.age / g.life); r.onTop(() => r.ring(g.x, g.y, g.r * ease.out(k), g.r * ease.out(k), g.color, 1 - k, 3 * (1 - k) + 1)); r.light(g.x, g.y, g.r * 1.6, g.color, 0.6 * (1 - k)); } this.rings = this.rings.filter((g) => g.age < g.life);
    for (const m of this.morsels) { m.age += dt; const u = clamp(m.age / 0.13), s = 1 - u * 0.75; r.sprite(r.atlas.look(m.sheet, 'geh', 0).frame, m.x + (h.x + h.face * 8 - m.x) * u, m.y + (h.y - 8 - m.y) * u, { sx: s, sy: s, rot: u * 4, flip: m.flip }); } this.morsels = this.morsels.filter((m) => m.age < 0.13);
    for (const n of this.notes) { n.age += dt; r.onTop(() => r.text(n.text, n.x, n.y - 16 * ease.out(clamp(n.age / 0.5)), { color: n.color, alpha: clamp((1.6 - n.age) * 3) })); } this.notes = this.notes.filter((n) => n.age < 1.6);
  }
  private weather(t: number, VW: number) {
    const { r } = this, W = VW + 30, H = this.viewH + 30, k = this.look.weather, n = k === 'sporen' ? 26 : 15;
    r.onTop(() => { for (let i = 0; i < n; i++) {
      const z = 0.7 + (i % 4) * 0.2; let x = i * 71.3, y = i * 113.7, c: Rgb = C.white, s = 1, a = 0.6;
      if (k === 'funken') { x += sin(t * 0.5 + i) * 18; y -= t * (5 + (i % 4) * 3); c = i % 3 ? C.gold : C.mint; a = 0.25 + 0.5 * abs(sin(t * 1.4 + i)); }
      else if (k === 'pollen') { x += sin(t * 0.5 + i) * 26 + t * 6; y += cos(t * 0.4 + i * 2) * 20; c = i % 3 ? C.cream : rgb('#c3e873'); s = i % 3 ? 1 : 2; }
      else if (k === 'glitzer') { a = max(0, sin(t * 1.6 + i * 1.7)) ** 3; c = i % 2 ? C.pink : C.violet; const X = mod(x - r.camX * z, W) - 15 + r.camX, Y = mod(y - r.camY * z, H) - 15 + r.camY; this.star(round(X), round(Y), a > 0.6 ? 2 : 1, c, a); continue; }
      else if (k === 'blasen') { x += sin(t * 0.8 + i) * 14; y -= t * (9 + (i % 4) * 4); const X = mod(x - r.camX * z, W) - 15 + r.camX, Y = mod(y - r.camY * z, H) - 15 + r.camY, q = 2 + (i % 4); r.ring(X, Y, q, q, C.white, 0.35, 1); r.rect(X - q * 0.4, Y - q * 0.4, 1, 1, C.white, 0.7); continue; }
      else if (k === 'dampf') { x += sin(t + i) * 14; y -= t * (10 + (i % 4) * 7); c = i % 2 ? C.ember : C.cream; a = 0.2 + 0.4 * abs(sin(t * 3 + i)); }
      else if (k === 'sporen') { x += sin(t * 0.5 + i) * 24; y -= t * (3 + (i % 4) * 2); c = i % 2 ? C.mint : C.violet; s = i % 5 === 0 ? 2 : 1; a = 0.25 + 0.55 * abs(sin(t * 0.9 + i)); }
      else { x += t * (22 + (i % 4) * 9); y += sin(t * 0.9 + i) * 16; c = i % 3 ? C.pink : C.white; s = i % 3 ? 2 : 1; a = 0.65; }
      r.rectAt(round(mod(x - r.camX * z, W) - 15), round(mod(y - r.camY * z, H) - 15), s, s, c, a);
    } });
  }

  /* ------------------------------------------------------------ words over the picture */
  private wrap(s: string, most: number) { const out: string[] = []; let line = ''; for (const w of s.split(' ')) { const next = line ? `${line} ${w}` : w; if (this.r.measure(next) > most && line) { out.push(line); line = w; } else line = next; } out.push(line); return out; }
  private speech(w: World, t: number, f: Frame) {
    const { r } = this, h = w.hero, sign = h.water || w.boss?.awake ? null : w.room.signs.find((s) => abs(s.x - h.x) < 30 && abs(s.y - h.y) < 40);
    if (sign) this.bubble(sign.text, sign.x, sign.y - 28);
    else if (!w.near && h.ground && w.lost) { const q = w.lost; this.muse = abs(q.x - h.x) < 24 && abs(q.y - h.y) < 20 && abs(h.vx) < 12 ? this.muse + 1 : 0; if (this.muse > 14) this.bubble(LOST[q.what], q.x, q.y - 62); }
    const n = f.prompt ? w.near : null; if (!n || !f.prompt) return;
    const high = n.t === 'folk' ? ({ baum: 26, gustav: 40, teich: 26 } as Record<string, number>)[w.folk[n.n].who] ?? 36 : n.t === 'bucket' ? 48 : 30, W = r.measure(f.prompt) + 24, X = clamp(n.x, r.camX + W / 2 + 4, r.camX + r.gl.canvas.width - W / 2 - 4), Y = n.y - high - 8 + sin(t * 4) * 1.5;
    r.onTop(() => { r.rect(X, Y, W, 15, C.ink, 0.92); r.rect(X, Y, W - 4, 17, C.ink, 0.92); r.text(f.prompt!, X + 6, Y, { color: C.cream, shadow: null }); for (let i = 0; i < 4; i++) r.rect(X - W / 2 + 10, Y - 2 + i, i * 2 + 1, 1, C.gold); r.rect(X - W / 2 + 10, Y + 3, 3, 3, C.gold); });
  }
  private bubble(s: string, x: number, y: number) {
    const { r } = this, lines = this.wrap(s, 150), w = max(...lines.map((q) => r.measure(q))) + 14, h = lines.length * 13 + 8, X = clamp(x, r.camX + w / 2 + 4, r.camX + r.gl.canvas.width - w / 2 - 4), Y = max(y - h, r.camY + 44);
    r.onTop(() => { r.rect(X, Y + h / 2, w, h - 4, C.ink); r.rect(X, Y + h / 2, w - 4, h, C.ink); r.rect(X, Y + h / 2, w - 4, h - 4, C.cream); for (let i = 0; i < 4; i++) r.rect(x, Y + h + i - 1, 8 - i * 2, 1, C.cream); lines.forEach((q, i) => r.text(q, X, Y + 10 + i * 13, { color: rgb('#2f3550'), shadow: null })); });
  }
  /** A sprite of the menu size on the screen. */
  private icon(sheet: string, x: number, y: number, k = 1, o = {}) { this.r.spriteAt(this.r.atlas.look(sheet, 'idle', 0).frame, x, y, { sx: k, sy: k, ...o }); }
  private hud(w: World, t: number, VW: number) {
    const { r } = this, s = w.s, x0 = this.safeLeft + 14, top = this.safeTop + 13, full = maxHp(s), row = VW > 300 ? 12 : 7;
    for (let i = 0; i < full; i++) { const on = i < s.hp, X = x0 + (i % row) * 14, Y = top + floor(i / row) * 12, pop = this.pops.heart > 0 && (i === s.hp || i === s.hp - 1) ? sin(this.pops.heart * 9) * this.pops.heart * 0.35 : 0; this.icon('i-herz', X, Y + (s.hp === 1 && on ? sin(t * 8) : 0), 1 + pop, on ? {} : { tint: rgb('#2c3254'), flash: 0.88 }); }
    const y = top + 14 + (full > row ? 12 : 0), n = need(s);
    for (let i = 0; i < n; i++) { const on = i < s.funken, X = x0 - 4 + i * 7; r.rectAt(X - 2, y - 3, 6, 6, C.ink, 0.75); r.rectAt(X - 1, y - 2, 4, 4, on ? C.gold : rgb('#3c4570')); if (on) r.rectAt(X - 1, y - 2, 2, 2, C.white); }
    this.icon('muenze', x0 + n * 7 + 8, y + 1, 1 + this.pops.coin * 0.4); r.text(String(s.coins), x0 + n * 7 + 17, y + 1, { align: 0, screen: true, color: C.cream });
    this.minimap(w, t, VW - this.safeRight - round(56 / this.css) - 47, this.safeTop + 6);
  }
  css = 1.5;
  private minimap(w: World, t: number, X: number, Y: number) {
    const { r } = this, m = w.room, h = w.hero, cx = m.cx + clamp(floor(h.x / SQ_W), 0, m.cw - 1), cy = m.cy + clamp(floor((h.y - 4) / SQ_H), 0, m.ch - 1), W = 9, H = 7;
    r.rectAt(X - 1, Y - 1, 47, 37, C.ink, 0.6);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const q = roomAt(cx + i, cy + j, w.s.mirror), x = X + (i + 2) * W, y = Y + (j + 2) * H; if (!q || !w.s.seen.includes((cy + j) * WORLD_W + cx + i)) continue;
      const here = !i && !j, c = rgb(LOOKS[q.zone].cap[1]), same = (a: number, b: number) => roomAt(cx + i + a, cy + j + b, w.s.mirror) === q, l = same(-1, 0) ? 0 : 1, u = same(0, -1) ? 0 : 1;
      r.rectAt(x + l, y + u, W - l - (same(1, 0) ? 0 : 0), H - u, here ? (sin(t * 6) > 0 ? C.cream : C.gold) : c, here ? 1 : 0.8); if (q.lilies.length && !here) r.rectAt(x + 4, y + 3, 2, 2, C.pink);
    }
  }
  private bar(b: Boss, VW: number) {
    const { r } = this; this.bossBar = min(1, this.bossBar + 0.02); if (this.bossBar <= 0) return; const W = round(min(190, VW - 40) * ease.out(this.bossBar)), X = round(VW / 2 - W / 2), Y = this.safeTop + (VW > 400 ? 12 : 58);
    r.text(BOSSES[b.kind].name, VW / 2, Y + 3, { screen: true, color: C.cream, alpha: this.bossBar }); r.rectAt(X - 2, Y + 11, W + 4, 9, C.ink); r.rectAt(X, Y + 13, W, 5, rgb('#4a3f66')); const k = round((W * max(0, b.hp)) / b.max); r.rectAt(X, Y + 13, k, 5, C.red); r.rectAt(X, Y + 13, k, 2, C.pink); r.rectAt(X + W / 2, Y + 13, 1, 5, C.ink, 0.6);
  }

  private buttons(c: Controls, w: World, VW: number, VH: number, t: number, f: Frame) {
    const { r } = this, over = !c.panel, dim = over ? 0.5 : 1, ink = rgb('#101d2c');
    if (c.panel) { const y = VH - c.panel; if (this.panelFor !== c.panel) { this.panelFor = c.panel; r.setImage('panel', paintPanel(c.panel)); } for (let x = 0; x < VW; x += 256) r.imageAt('panel', 0, 0, 256, c.panel, x, y); r.rectAt(0, y - 2, VW, 2, ink); }
    else if (!c.touched) return;
    // A lily pad to steer with.
    const X = c.cross, a = c.aim(), ox = X.x + r.camX, oy = X.y + r.camY, R = X.r; r.disc(ox, oy + 4, R + 2, R + 2, ink, over ? 0.3 : 0.55); r.disc(ox, oy + 2, R, R, rgb('#2f7a55'), dim); r.disc(ox, oy, R, R, rgb('#5cb56a'), dim); r.disc(ox, oy, R * 0.9, R * 0.9, rgb('#6fc873'), dim); r.disc(ox, oy, R * 0.24, R * 0.24, rgb('#4f9f5f'), dim);
    for (let i = 0; i < 8; i++) { const q = (i * TAU) / 8 + 0.39; r.rect(ox + cos(q) * R * 0.52, oy + sin(q) * R * 0.52, R * 0.55, 1, rgb('#4f9f5f'), dim, q); }
    const tri = (dx: number, dy: number, on: boolean, big: number) => { const n = round(R * 0.24 * big), px = ox + dx * R * (0.6 + (on ? 0.04 : 0)), py = oy + dy * R * 0.64, col = on ? C.gold : rgb('#22543f'); for (let i = 0; i < n; i++) { if (dx) r.rect(px + dx * (n / 2 - i), py, 1.01, i * 2 + 1, col, over ? 0.85 : 1); else r.rect(px, py + dy * (n / 2 - i), i * 2 + 1, 1.01, col, over ? 0.85 : 1); } };
    tri(-1, 0, a.x < 0, 1.25); tri(1, 0, a.x > 0, 1.25); tri(0, -1, a.y < 0, 0.75); tri(0, 1, a.y > 0, 0.75);
    if (c.thumb) r.disc(clamp(c.thumb.x, X.x - R, X.x + R) + r.camX, clamp(c.thumb.y, X.y - R, X.y + R) + r.camY, R * 0.24, R * 0.24, C.white, 0.45);
    const face = (s: { x: number; y: number; r: number }, col: string, edge: string, down: boolean) => { const x = s.x + r.camX, y = s.y + r.camY, q = down ? 3 : 0; r.disc(x, y + 5, s.r + 2, s.r + 2, ink, over ? 0.3 : 0.55); r.disc(x, y + 4, s.r, s.r, rgb(edge), dim); r.disc(x, y + q, s.r, s.r, rgb(col), dim); r.disc(x - s.r * 0.3, y + q - s.r * 0.45, s.r * 0.35, s.r * 0.2, C.white, 0.3 * dim); return y + q; };
    let y = face(c.jump, '#ffc64a', '#b9762c', c.isDown('jump')); const jx = c.jump.x + r.camX, n = round(c.jump.r * 0.36), dive = a.y > 0 && !w.hero.ground && w.skills.stone; if (dive) { r.rect(jx, y - n * 0.35, n * 0.8, n * 0.7, C.cream); for (let i = 0; i < n; i++) r.rect(jx, y + n * 0.9 - i, i * 2 + 1, 1.01, C.cream); } else { for (let i = 0; i < n; i++) r.rect(jx, y - n * 0.55 + i, i * 2 + 1, 1.01, C.cream); r.rect(jx, y + n * 0.75, n * 0.8, n * 0.7, C.cream); }
    const talk = f.prompt && w.near; y = face(c.tongue, talk ? '#8fd3f0' : '#ff8fa3', talk ? '#3f7fa8' : '#b03f62', c.isDown('tongue')); const tx = c.tongue.x + r.camX, q = c.tongue.r;
    if (talk) { r.rect(tx, y - q * 0.08, q * 0.95, q * 0.6, C.white); r.rect(tx, y - q * 0.08, q * 0.8, q * 0.75, C.white); for (let i = 0; i < 4; i++) r.rect(tx - q * 0.2, y + q * 0.3 + i, 5 - i, 1, C.white); for (const i of [-1, 0, 1]) r.disc(tx + i * q * 0.24, y - q * 0.08, 1.4, 1.4, rgb('#3f7fa8')); }
    else { r.disc(tx, y - q * 0.12, q * 0.42, q * 0.26, rgb('#7a2446')); r.rect(tx, y + q * 0.14, q * 0.36, q * 0.5, C.tongue); r.disc(tx, y + q * 0.38, q * 0.18, q * 0.18, C.tongue); r.rect(tx, y + q * 0.14, 1, q * 0.4, C.tongueDark, 0.8); }
    // The croak fills a ring.
    const k = clamp(w.hero.charge / (w.has('echo') ? 0.34 : CHARGE)); if (w.skills.quak && k > 0.1) for (let i = 0; i < 28 * k; i++) { const g = -PI / 2 + (i / 28) * TAU; r.disc(tx + cos(g) * (q + 3), y + sin(g) * (q + 3), 2, 2, k >= 1 && sin(t * 30) > 0 ? C.white : C.gold); }
  }
}
export const sheetOf = (i: Item) => (i.kind === 'wish' ? 'i-wunsch' : i.kind === 'heart' ? 'i-herzblatt' : i.kind === 'pepper' ? 'i-pfeffer' : `i-${i.what}`);
