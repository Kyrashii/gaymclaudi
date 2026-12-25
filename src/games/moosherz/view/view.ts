import { TAU, clamp, ease, hash2, lerp } from '@kit/math';
import { rgb, type FloatingStick, type Renderer, type Rgb } from '@kit';
import { regionAt } from '../data/valley';
import { STREAM, T, type Theme, type Thing } from '../sim/area';
import { DORNLING, GANS, KLAPP, KNURZ, WIDDER } from '../sim/bosses';
import type { Foe } from '../sim/foes';
import { flag, type State } from '../sim/state';
import { RUNS } from '../data/races';
import { dark, flight, glowing } from '../sim/day';
import type { Race, SimEvent, World } from '../sim/world';
import { ICONS, type Icon } from '../ui/icons';
import { Ground } from './ground';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; color: Rgb; add: boolean; floor: boolean }
interface Wave { x: number; y: number; r: number; age: number; life: number; color: Rgb }
interface Label { x: number; y: number; text: string; age: number; life: number; color: Rgb }
interface Ghost { x: number; y: number; sheet: string; heading: number; age: number; big: number }

const C = {
  glow: rgb('#e4fa6a'), moon: rgb('#cfe0ff'), lampe: rgb('#ffc873'), gold: rgb('#ffd76e'), cream: rgb('#fff3d6'), white: rgb('#ffffff'), red: rgb('#ff6b81'), pink: rgb('#ffb1d4'), blue: rgb('#8fd8ff'), ice: rgb('#d5effa'), green: rgb('#8fdc6a'), leaf: rgb('#5aa04b'), mint: rgb('#a9f5dd'), violet: rgb('#c58cf0'), ink: rgb('#1a1230'), earth: rgb('#8a6654'), dust: rgb('#e6cfae'), stone: rgb('#a89cac'), fire: rgb('#ffa03c'), wood: rgb('#b17f4f'), danger: rgb('#ff5a7a'), thorn: rgb('#8a4560'),
};
const LAMPION = ['#ff9a5c', '#ff86b0', '#8fd6ff'].map((c) => rgb(c));
const VOID: Record<Theme, Rgb> = { welt: rgb('#1c2a30'), wurzel: rgb('#1c141f'), muehle: rgb('#14202e'), frost: rgb('#171d3c'), dorn: rgb('#160e24'), haus: rgb('#241a2c'), hoehle: rgb('#17131f'), traum: rgb('#1b1842'), wolke: rgb('#7fc4ee') };
const LIGHT: Record<Exclude<Theme, 'welt'>, { ambient: Rgb; lamp: Rgb }> = {
  wurzel: { ambient: [0.66, 0.62, 0.72], lamp: rgb('#ffcf8a') }, muehle: { ambient: [0.62, 0.72, 0.8], lamp: rgb('#ffdc9a') }, frost: { ambient: [0.66, 0.7, 0.86], lamp: rgb('#ffd6a0') }, dorn: { ambient: [0.62, 0.54, 0.76], lamp: rgb('#ffb48a') }, haus: { ambient: [0.92, 0.86, 0.82], lamp: rgb('#ffd59a') }, hoehle: { ambient: [0.56, 0.55, 0.72], lamp: rgb('#ffcf8a') }, traum: { ambient: [0.84, 0.8, 0.98], lamp: rgb('#ffd6f0') }, wolke: { ambient: [0.9, 0.89, 0.97], lamp: rgb('#ffe6b0') },
};
/** The boss whose fall gives a region its colour back. */
export const HEALS: Record<string, string | null> = { Flüsterwald: 'd1', Buddelhügel: 'd1', Spiegelsee: 'd2', 'Dünen': 'd2', Schneegipfel: 'd3', Lindenwiese: 'd4', Haselgrund: null };
export const alive = (s: State, region: string) => { const d = HEALS[region]; return !d || flag(s, `boss:${d}`) > 0; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = (v: number, m: number) => ((v % m) + m) % m;
const DOWN = Math.PI / 2;

export interface DrawInput {
  stick: FloatingStick | null; hud: boolean;
  /** Looks here instead of at the hero, who stays out of the picture. */
  at?: { x: number; y: number };
  /** Where the story goes next, in pixels of this map. */
  goal: { x: number; y: number } | null;
  /** People with something new to say. */
  news: (who: string) => boolean;
}

/** Draws a World and turns its events into sparkle. Holds nothing the rules depend on. */
export class View {
  time = 0; shake = 0; flash = 0; freeze = 0; camX = 0; camY = 0;
  /** 0 is a closed curtain, 1 an open one. */
  iris = 1;
  /** Actors of a scene that the rules know nothing about. */
  guests: { sheet: string; clip: string; x: number; y: number }[] = [];
  private white = 0;
  private bolts: { x: number; y0: number; y1: number; age: number }[] = [];
  private rain = 0;
  /** How dark it is outside, 0 to 1. */
  private night = 0;
  /** Paper lanterns fill the sky. */
  party = false;
  private sniff: Thing | null = null;
  private chick = { x: 0, y: 0, a: 1.6, rest: 0, trail: [] as { x: number; y: number }[] };
  private bits: Bit[] = []; private waves: Wave[] = []; private labels: Label[] = []; private ghosts: Ghost[] = [];
  private ground: Ground | null = null;
  private dim = new Map<number, number>();
  private from = { x: 0, y: 0 };
  private clock = 0;
  private tone: [number, number, number] = [1, 1, 1];
  private moos: { x: number; y: number; age: number }[] = [];

  constructor(readonly r: Renderer) {}

  /** After the world loaded another map. */
  enter(w: World) {
    this.ground?.destroy();
    this.ground = new Ground(this.r, w.area, (region) => (alive(w.state, region) ? 1 : 0));
    this.bits = []; this.waves = []; this.labels = []; this.ghosts = []; this.moos = []; this.bolts = []; this.dim.clear(); this.shake = this.flash = 0;
    const c = this.camera(w, w.hero.x, w.hero.y); this.camX = c.x; this.camY = c.y;
    if (w.outdoors) this.tone = [...this.mood(w)];
  }
  recolor() { this.ground?.refresh(); }

  private camera(w: World, x: number, y: number) {
    const { r } = this, one = (v: number, lo: number, hi: number, size: number, bias: number) => (hi - lo <= size ? (lo + hi - size) / 2 + bias : clamp(v - size / 2 + bias, lo, hi - size));
    if (w.outdoors) return { x: one(x, 0, w.area.w * T, r.width, 0), y: one(y, 0, w.area.h * T, r.height, r.height > r.width ? 14 : 0) };
    const q = w.roomRect();
    // Held upright, a room sits as high as the hearts allow, so the buttons do not cover its corner.
    return { x: one(x, q.x0, q.x1, r.width, 0), y: one(y, q.y0, q.y1, r.height, r.height > r.width ? clamp((r.height - q.y1 + q.y0) / 2 - 40, 12, 46) : 0) };
  }

  burst(x: number, y: number, n: number, color: Rgb, o: { v?: number; size?: number; life?: number; up?: number; add?: boolean; z?: number } = {}) {
    const v = o.v ?? 60;
    for (let i = 0; i < n && this.bits.length < 420; i++) { const a = Math.random() * TAU, k = v * (0.35 + Math.random() * 0.75); this.bits.push({ x, y, z: o.z ?? 4, vx: Math.cos(a) * k, vy: Math.sin(a) * k * 0.7, vz: (o.up ?? 0) * (0.5 + Math.random() * 0.7), age: 0, life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.6), size: (o.size ?? 2) + (Math.random() < 0.3 ? 1 : 0), color, add: o.add ?? false, floor: !!o.up }); }
  }
  private wave(x: number, y: number, r: number, color: Rgb, life = 0.35) { this.waves.push({ x, y, r, age: 0, life, color }); }
  private jolt(k: number) { this.shake = Math.max(this.shake, k); }

  on(e: SimEvent, w: World) {
    const h = w.hero;
    switch (e.t) {
      case 'room': if (w.slide || !w.outdoors) this.from = { x: this.camX, y: this.camY }; break;
      case 'hit': this.freeze = 0.035; this.wave(e.x, e.y, 14, C.cream, 0.16); this.burst(e.x, e.y, 6, C.cream, { v: 95, life: 0.25, add: true }); break;
      case 'clink': this.burst(e.x, e.y, 5, C.blue, { v: 80, life: 0.22, size: 1, add: true }); this.wave(e.x, e.y, 8, C.white, 0.14); break;
      case 'stun': this.burst(e.x, e.y, 6, C.gold, { v: 50, life: 0.4, add: true }); break;
      case 'sleep': this.ghosts.push({ x: e.x, y: e.y, sheet: e.foe.kind === 'nebelkind' ? 'nebel' : e.foe.kind, heading: e.foe.heading, age: 0, big: e.foe.big ? 1.5 : 1 }); this.burst(e.x, e.y - 6, e.foe.big ? 26 : 9, C.cream, { v: 70, life: 0.4 }); break;
      case 'cut': this.burst(e.x, e.y - 4, e.look === 'grass' ? 7 : 12, C.green, { v: 55, up: 90, life: 0.6 }); this.burst(e.x, e.y - 4, 4, C.leaf, { v: 45, up: 110, life: 0.7, size: 3 }); break;
      case 'smash': { const c = e.look === 'pot' ? C.wood : C.stone; this.burst(e.x, e.y - 4, 12, c, { v: 70, up: 100, life: 0.6, size: 2 }); if (e.look === 'boulder') { this.burst(e.x, e.y, 8, C.dust, { v: 40, life: 0.7, size: 4 }); this.jolt(2.5); } break; }
      case 'burn': this.burst(e.x, e.y - 6, 8, C.fire, { v: 30, up: 60, life: 0.7, add: true }); break;
      case 'fire': this.burst(e.x, e.y - 14, 16, C.gold, { v: 60, life: 0.5, add: true }); this.wave(e.x, e.y - 12, 34, C.fire, 0.4); break;
      case 'melt': this.burst(e.x, e.y - 6, 16, C.ice, { v: 50, up: 60, life: 0.7 }); this.wave(e.x, e.y, 22, C.blue, 0.3); break;
      case 'freeze': this.burst(e.x, e.y - 12, 24, C.ice, { v: 90, life: 0.5 }); this.wave(e.x, e.y, 42, C.ice, 0.4); break;
      case 'boom': this.jolt(5); this.freeze = 0.05; this.wave(e.x, e.y, 40, C.cream, 0.28); this.wave(e.x, e.y, 28, C.fire, 0.36); this.burst(e.x, e.y - 4, 22, C.fire, { v: 130, life: 0.4, size: 3, add: true }); this.burst(e.x, e.y, 14, C.dust, { v: 55, life: 0.9, size: 4 }); break;
      case 'target': case 'switch': this.wave(e.x, e.y - 8, 26, C.gold, 0.35); this.burst(e.x, e.y - 10, 12, C.gold, { v: 70, life: 0.4, add: true }); break;
      case 'plate': this.wave(e.x, e.y, 16, C.green, 0.3); break;
      case 'hooked': this.burst(e.x, e.y - 8, 8, C.green, { v: 50, life: 0.3 }); break;
      case 'thud': if (w.area.theme === 'wolke') { this.jolt(2.5); this.bolts.push({ x: e.x, y0: e.y - 90, y1: e.y, age: 0 }); this.wave(e.x, e.y, 22, C.gold, 0.3); this.burst(e.x, e.y, 12, C.gold, { v: 80, life: 0.35, add: true }); break; } this.jolt(1.6); this.burst(e.x, e.y, 9, w.area.theme === 'frost' ? C.ice : C.thorn, { v: 60, up: 70, life: 0.4, size: 3 }); break;
      case 'rumble': this.jolt(1.5); this.burst(e.x, e.y, 10, C.earth, { v: 40, up: 70, life: 0.5 }); break;
      case 'land': this.jolt(6); this.wave(e.x, e.y, 42, C.dust, 0.35); this.burst(e.x, e.y, 20, w.area.theme === 'frost' ? C.ice : w.area.theme === 'wolke' ? C.white : C.earth, { v: 100, up: 90, life: 0.6, size: 3 }); break;
      case 'dash': this.burst(e.x, e.y, 6, C.dust, { v: 30, life: 0.5, size: 3 }); break;
      case 'blub': this.burst(e.x, e.y + 4, 5, C.blue, { v: 40, life: 0.4 }); break;
      case 'lid': this.jolt(4); this.freeze = 0.08; this.burst(e.x, e.y - 6, 18, C.wood, { v: 110, up: 110, life: 0.8, size: 3 }); this.wave(e.x, e.y, 34, C.cream, 0.3); break;
      case 'smite': this.jolt(1.2); break;
      case 'glide': this.wave(h.x, h.y - 14, 16, C.white, 0.3); this.burst(h.x, h.y - 18, 5, C.white, { v: 30, life: 0.7 }); break;
      case 'gust': this.wave(e.x, e.y - 8, 24, C.white, 0.3); break;
      case 'flap': this.burst(e.x, e.y - 34, 7, C.white, { v: 70, life: 0.8, size: 3 }); break;
      case 'zap': this.bolts.push({ x: e.x, y0: e.y - 90, y1: e.y - 4, age: 0 }); this.burst(e.x, e.y - 4, 9, C.gold, { v: 90, life: 0.3, add: true }); break;
      case 'crumble': this.burst(e.x, e.y + 4, 5, C.white, { v: 26, life: 0.6, size: 3 }); break;
      case 'splash': this.burst(e.x, e.y, 14, C.ice, { v: 60, up: 110, life: 0.6 }); this.wave(e.x, e.y, 18, C.white, 0.4); break;
      case 'sprout': this.jolt(5); this.wave(e.x, e.y, 60, C.green, 0.7); this.burst(e.x, e.y - 30, 50, C.green, { v: 90, up: 140, life: 1.2, size: 3 }); this.burst(e.x, e.y, 20, C.earth, { v: 70, up: 90, life: 0.8, size: 3 }); break;
      case 'roll': this.burst(h.x, h.y + 3, 7, C.dust, { v: 32, life: 0.4, size: 3 }); if (flag(w.state, 'goldpfote')) this.burst(h.x, h.y, 14, C.gold, { v: 60, up: 50, life: 0.8, add: true }); break;
      case 'glow': this.wave(e.x, e.y - 6, 40, C.glow, 0.5); this.burst(e.x, e.y - 6, 26, C.glow, { v: 70, life: 1, add: true }); break;
      case 'gate': this.wave(e.x, e.y, 30, C.gold, 0.35); this.burst(e.x, e.y - 4, 14, C.gold, { v: 80, up: 60, life: 0.6, add: true }); break;
      case 'finish': for (const k of [30, 60, 100]) this.wave(h.x, h.y - 6, k, C.gold, 0.4 + k / 200); this.burst(h.x, h.y - 14, 40, C.gold, { v: 130, up: 80, life: 1.1, size: 3 }); this.burst(h.x, h.y - 14, 24, C.pink, { v: 120, up: 90, life: 1.1, size: 3 }); break;
      case 'shield': this.wave(e.x, e.y - 8, 26, C.blue, 0.4); this.burst(e.x, e.y - 8, 16, C.ice, { v: 90, up: 40, life: 0.6 }); break;
      case 'comb': this.burst(h.x, h.y - 16, 12, C.gold, { v: 45, life: 0.6, add: true }); this.labels.push({ x: h.x, y: h.y - 26, text: '+½', age: 0, life: 0.9, color: C.gold }); break;
      // The bell throws a handful of light the way the moss child sits.
      case 'chime': { const a = Math.atan2(e.y - h.y, e.x - h.x); this.wave(h.x, h.y - 8, 16, C.green, 0.4); for (let i = 0; i < 8; i++) this.bits.push({ x: h.x + Math.cos(a) * 8, y: h.y - 8 + Math.sin(a) * 8, z: 0, vx: Math.cos(a + (Math.random() - 0.5) * 0.3) * (70 + i * 14), vy: Math.sin(a + (Math.random() - 0.5) * 0.3) * (70 + i * 14), vz: 0, age: 0, life: 0.9, size: 2, color: C.green, add: true, floor: false }); break; }
      case 'plop': if (w.dream) { this.wave(e.x, e.y - 4, 18, C.pink, 0.35); this.burst(e.x, e.y - 4, 12, C.cream, { v: 55, life: 0.5, size: 3 }); } break;
      case 'dreamwon': this.white = 0.5; for (const k of [40, 80, 130]) this.wave(h.x, h.y - 8, k, C.pink, 0.5 + k / 200); this.burst(h.x, h.y - 14, 60, C.gold, { v: 150, life: 1.3, size: 3, add: true }); break;
      case 'charge': this.wave(h.x, h.y - 8, 18, C.gold, 0.3); this.burst(h.x, h.y - 8, 8, C.gold, { v: 40, life: 0.35, add: true }); break;
      case 'spin': this.wave(h.x, h.y - 4, 36, C.cream, 0.3); break;
      case 'pushed': this.burst(h.x + Math.cos(h.aim) * 10, h.y + Math.sin(h.aim) * 8, 5, C.dust, { v: 22, life: 0.5, size: 2 }); break;
      case 'ouch': this.jolt(4); this.flash = 0.28; this.freeze = 0.06; this.burst(h.x, h.y - 8, 9, C.red, { v: 80, life: 0.4 }); break;
      case 'honey': this.wave(h.x, h.y - 6, 60, C.gold, 0.6); this.burst(h.x, h.y - 8, 40, C.gold, { v: 100, life: 0.8, add: true }); break;
      case 'fall': this.burst(h.x, h.y, 6, C.dust, { v: 30, life: 0.4 }); break;
      case 'pick': this.burst(h.x, h.y - 12, 5, e.kind === 'herz' ? C.red : e.kind === 'taler' ? C.gold : C.blue, { v: 40, life: 0.35, size: 1, add: true }); break;
      case 'gift': this.wave(h.x, h.y - 22, 44, C.gold, 0.6); this.burst(h.x, h.y - 26, 26, C.gold, { v: 80, life: 0.8, add: true }); break;
      case 'moos': this.moos.push({ x: e.x, y: e.y, age: 0 }); this.wave(e.x, e.y - 6, 34, C.green, 0.5); this.burst(e.x, e.y - 6, 22, C.green, { v: 80, up: 80, life: 0.8 }); break;
      case 'door': this.burst(e.x, e.y - 6, 12, e.how === 'crack' ? C.stone : e.how === 'cage' ? C.thorn : C.wood, { v: 60, up: 60, life: 0.6 }); if (e.how !== 'cage') this.wave(e.x, e.y - 4, 24, C.gold, 0.35); break;
      case 'solved': this.wave(h.x, h.y - 6, 90, C.gold, 0.7); for (const t of w.area.things) if (t.room === w.room && t.k === 'chest' && t.t < 0.1) this.burst(t.x, t.y - 4, 24, C.gold, { v: 70, life: 0.8, add: true }); this.ground?.refresh(); break;
      case 'bell': this.ground?.refresh(); this.jolt(2); break;
      case 'boss': this.jolt(5); break;
      case 'bossdown': this.freeze = 0.25; this.jolt(9); this.white = 0.8; for (const k of [50, 90, 150]) this.wave(e.x, e.y, k, C.gold, 0.5 + k / 200); this.burst(e.x, e.y - 14, 90, C.gold, { v: 170, life: 1.4, size: 3, add: true }); this.burst(e.x, e.y - 14, 40, C.green, { v: 120, up: 120, life: 1.6 }); break;
    }
  }

  private mood(w: World): [number, number, number] {
    const x = Math.floor(w.hero.x / T), y = Math.floor(w.hero.y / T), region = regionAt(x, y);
    const k: [number, number, number] = region === 'Schneegipfel' ? [0.94, 0.98, 1.08] : region === 'Flüsterwald' ? [0.86, 0.95, 0.92] : region === 'Dünen' ? [1.08, 1.0, 0.9] : region === 'Spiegelsee' ? [0.98, 1.02, 1.03] : [1.04, 1.02, 0.95];
    return alive(w.state, region) ? k : [k[0] * 0.9, k[1] * 0.91, k[2]];
  }

  /** `a` is the way between the last two rule steps, `dt` the real frame time. */
  draw(w: World, a: number, dt: number, o: DrawInput) {
    const { r } = this, look = r.atlas, h = w.hero, t = (this.time += dt), out = w.outdoors;
    const X = (b: { px: number; x: number }) => lerp(b.px, b.x, a), Y = (b: { py: number; y: number }) => lerp(b.py, b.y, a), hx = X(h), hy = Y(h);
    const want = o.at ? this.camera(w, o.at.x, o.at.y) : this.camera(w, hx, hy);
    if (w.slide) { const k = ease.inOut(clamp((w.slide.t + a / 60) / 0.5)); this.camX = lerp(this.from.x, want.x, k); this.camY = lerp(this.from.y, want.y, k); } else { this.camX = want.x; this.camY = want.y; }
    this.shake = Math.max(0, this.shake - dt * 14); this.flash = Math.max(0, this.flash - dt); this.white = Math.max(0, this.white - dt * 0.9);
    const sh = calm.matches ? 0 : this.shake * 0.6, theme = w.area.theme === 'haus' ? w.roomDef?.theme ?? 'haus' : w.area.theme;
    r.begin(this.camX + Math.sin(t * 71) * sh, this.camY + Math.cos(t * 83) * sh);
    this.night = out ? dark(w.state.tod) : 0;
    this.ground?.draw(r.camX, r.camY, r.width, r.height);

    const x0 = Math.floor(r.camX / T), x1 = Math.floor((r.camX + r.width) / T), y0 = Math.floor(r.camY / T), y1 = Math.floor((r.camY + r.height) / T);
    this.shimmer(w, x0, y0, x1, y1, t);
    const list: { y: number; d: () => void }[] = [], shadow = (x: number, y: number, s: number, k = 0.24) => r.disc(x, y, s, s * 0.42, C.ink, k);
    const lamp = theme === 'welt' ? C.gold : LIGHT[theme].lamp;

    /* things on the map, sorted by their feet */
    const done = new Set<Thing>();
    for (let ty = y0 - 1; ty <= y1 + 8; ty++) for (let tx = x0 - 4; tx <= x1 + 4; tx++) {
      if (out && w.area.g(tx, ty) === 'W') { this.tree(tx, ty, hx, hy, list, o.at !== undefined); continue; }
      const s = w.area.at(tx, ty);
      if (!s || done.has(s)) continue;
      done.add(s); this.thing(w, s, t, hx, hy, list, shadow, lamp, o);
    }
    for (const q of w.rollers) { const x = X(q), y = Y(q), l = look.look('roller', 'idle', t * (q.dx + q.dy), q.dx ? 0 : DOWN); shadow(x, y + 4, 9); list.push({ y: y + 6, d: () => r.sprite(l.frame, x, y + 6, { flip: l.flip }) }); }
    for (const z of w.zones) this.zone(z, t, list);
    for (const d of w.drops) { const x = X(d), y = Y(d), fade = d.age > 11 && Math.sin(t * 20) > 0; shadow(x, y + 1, 4); list.push({ y, d: () => r.sprite(look.look(`d-${d.kind}`, 'idle', t + x * 0.1).frame, x, y + 2 - d.z, { alpha: fade ? 0.3 : 1 }) }); }
    for (const g of this.ghosts) { g.age += dt; const k = clamp(g.age / 0.45), l = look.look(g.sheet, 'move', 0, g.heading); list.push({ y: g.y, d: () => r.sprite(l.frame, g.x, g.y, { flip: l.flip, sx: g.big * (1 + k * 0.35), sy: g.big * (1 - k * 0.8), alpha: 1 - k ** 3, tint: C.cream, flash: 0.7 }) }); }
    this.ghosts = this.ghosts.filter((g) => g.age < 0.9);
    for (const f of w.foes) if (f.boss) this.boss(f, X(f), Y(f), t, list, shadow); else this.foe(f, X(f), Y(f), t, list, shadow);
    for (const m of this.moos) { m.age += dt; const k = m.age, z = Math.abs(Math.sin(k * 7)) * 12; list.push({ y: m.y, d: () => r.sprite(look.look('moos', 'idle', k).frame, m.x, m.y - z - Math.max(0, k - 1.2) * 90, { alpha: clamp(2 - k), sx: 1.2, sy: 1.2 }) }); }
    this.moos = this.moos.filter((m) => m.age < 2);

    if (w.race) this.gates(w, w.race, t, list);
    if (!o.at && w.wears('mond')) for (const [i, p] of w.orbiters().entries()) { list.push({ y: p.y + 8, d: () => r.sprite(look.look('gluehwurm', 'idle', t + i * 0.1).frame, p.x, p.y - 4) }); r.light(p.x, p.y - 4, 26, C.glow, 0.5); }
    for (const g of this.guests) { shadow(g.x, g.y, 12); list.push({ y: g.y, d: () => r.sprite(look.look(g.sheet, g.clip, t).frame, g.x, g.y) }); }
    if (!o.at && w.area.id === 'welt' && flag(w.state, 'gossel')) this.gosling(w, hx, hy, dt, list, shadow);
    if (!o.at) this.hero(w, hx, hy, t, dt, list, shadow);
    this.tools(w, X, Y, hx, hy, t, dt, list, shadow);
    list.sort((p, q) => p.y - q.y);
    for (const d of list) d.d();

    /* rooms next door lie in the dark */
    if (!out) w.area.rooms.forEach((q, i) => {
      const goal = i === w.room ? 0 : flag(w.state, `seen:${w.area.id}:${q.key}`) && w.area.id !== 'innen' ? 0.76 : 1, was = this.dim.get(i) ?? goal, now = goal > was ? Math.min(goal, was + dt * 2.4) : Math.max(goal, was - dt * 2.6);
      this.dim.set(i, now);
      if (now <= 0) return;
      const c = w.area.rooms[w.room], top = q.y0 === c.y1 ? T : 0, end = q.y1 === c.y0 ? T : 0, px = q.x0 * T, py = q.y0 * T + top, pw = (q.x1 - q.x0) * T, ph = (q.y1 - q.y0) * T - top - end;
      if (px < r.camX + r.width && px + pw > r.camX && py < r.camY + r.height && py + ph > r.camY) r.rect(px + pw / 2, py + ph / 2, pw, ph, VOID[w.area.theme], now);
    });

    this.weather(w, t, out);
    this.effects(dt);
    r.onTop(() => {
      for (const l of this.labels) { l.age += dt; r.text(l.text, l.x, l.y - ease.out(clamp(l.age / l.life)) * 14, { color: l.color, alpha: clamp((l.life - l.age) * 4) }); }
      for (const g of this.ghosts) if (g.age > 0.08) { const k = g.age / 0.9; r.text(k > 0.5 ? 'Z' : 'z', g.x + 6 + Math.sin(g.age * 7) * 3, g.y - 18 - k * 20, { color: C.blue, alpha: 1 - k }); }
      if (o.hud) this.hud(w, hx, hy, t, o);
      if (this.flash > 0) r.rectAt(0, 0, r.width, r.height, C.danger, this.flash * 0.6);
      if (this.white > 0) r.rectAt(0, 0, r.width, r.height, C.cream, Math.min(1, this.white));
      if (this.iris < 1) { const big = Math.hypot(r.width, r.height) * 1.1, k = this.iris * big, X0 = o.at ? r.camX + r.width / 2 : hx, Y0 = o.at ? r.camY + r.height / 2 : hy - 8; if (k < 1) r.rectAt(0, 0, r.width, r.height, C.ink, 1); else r.ring(X0, Y0, big + k, big + k, C.ink, 1, big); }
    });
    this.labels = this.labels.filter((l) => l.age < l.life);

    /* light */
    if (out) {
      const m = this.mood(w), k = Math.min(1, dt * 1.4), n = this.night, g = glowing(w.state.tod); for (let i = 0; i < 3; i++) this.tone[i] += (m[i] - this.tone[i]) * k;
      if (n > 0 && !o.at) r.light(hx, hy - 8, 88, C.moon, 0.42 * n, 0.8);
      // Moonlight is blue and never so dark that a thumb loses its way.
      const [red, green, blue] = [lerp(1 + g * 0.1, 0.44, n), lerp(1 - g * 0.13, 0.5, n), lerp(1 - g * 0.3, regionAt(Math.floor(hx / T), Math.floor(hy / T)) === 'Schneegipfel' ? 0.72 : 0.86, n)];
      r.end({ ambient: [this.tone[0] * red * (1 - this.rain * 0.16), this.tone[1] * green * (1 - this.rain * 0.1), this.tone[2] * blue * (1 - this.rain * 0.02)], haze: [0.03, 0.025, 0.01], vignette: 0.16 });
    } else {
      const l = LIGHT[theme === 'welt' ? 'haus' : theme], dark = !!w.roomDef?.dark, k = dark ? 0.24 : 1;
      if (!o.at) r.light(hx, hy - 8, dark ? (w.state.items.glut ? 92 : 58) : 74, lamp, dark ? 0.8 : w.area.theme === 'wolke' ? 0.12 : 0.32, 0.6);
      r.end({ ambient: [l.ambient[0] * k, l.ambient[1] * k, l.ambient[2] * k], haze: [0.05, 0.035, 0.02], vignette: 0.28, clear: VOID[w.area.theme] });
    }
  }

  private tree(tx: number, ty: number, hx: number, hy: number, list: { y: number; d: () => void }[], free: boolean) {
    const { r } = this, k = hash2(tx, ty, 77);
    if ((tx + ty) % 2 && k > 0.35) return;
    const x = tx * T + 8 + (hash2(tx, ty, 5) - 0.5) * 7, y = ty * T + 13 + (hash2(tx, ty, 6) - 0.5) * 6, hide = !free && Math.abs(x - hx) < 24 && y > hy && y - hy < 46;
    const f = r.atlas.look(k > 0.18 ? 'waldbaum' : 'waldbaum-b', 'idle', 0).frame;
    list.push({ y, d: () => r.sprite(f, x, y, { flip: k * 10 % 1 > 0.5, alpha: hide ? 0.5 : 1 }) });
  }

  private thing(w: World, s: Thing, t: number, hx: number, hy: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void, lamp: Rgb, o: DrawInput) {
    const { r } = this, at = r.atlas, x = s.x, y = s.y, foot = s.ty * T + 13, pop = s.t < 0.4 ? Math.sin((s.t / 0.4) * Math.PI) : 0;
    const spr = (sheet: string, o2: { y?: number; sort?: number; heading?: number; time?: number; flip?: boolean; rot?: number; sx?: number; sy?: number; alpha?: number; glow?: number; x?: number } = {}) => { const l = at.look(sheet, 'idle', o2.time ?? t, o2.heading), Y = o2.y ?? foot; list.push({ y: o2.sort ?? Y, d: () => r.sprite(l.frame, o2.x ?? x, Y, { flip: o2.flip ?? l.flip, rot: o2.rot, sx: o2.sx, sy: o2.sy, alpha: o2.alpha, glow: o2.glow }) }); };
    const seed = hash2(s.tx, s.ty, 3), v = s.s;
    switch (v.k) {
      case 'tree': { const hide = !o.at && Math.abs(x - hx) < 22 && foot > hy && foot - hy < 44; shadow(x, foot, 13, 0.22); spr(v.look, { flip: seed > 0.5, alpha: hide ? 0.5 : 1 }); break; }
      case 'deco': {
        if (v.look === 'teppich') break;
        if (v.look === 'laterne') { r.light(x, foot - 20, 56 + this.night * 34, C.gold, 0.35 + this.night * 0.5, 0.6); shadow(x, foot, 5); }
        else if (v.look === 'ofen') r.light(x, foot, 60 + Math.sin(t * 9) * 3, C.fire, 0.7, 0.5);
        else if (v.look === 'brunnen') shadow(x, foot, 15);
        else if (v.look === 'nest') { r.sprite(at.look('nest', 'idle', 0).frame, x, foot + 2); if (!flag(w.state, 'boss:d5')) r.sprite(at.look('ei', 'idle', 0).frame, x + 1, foot - 1, { rot: Math.sin(t * 2) * 0.06 + 0.001 }); break; }
        const low = ['blume-rot', 'blume-blau', 'blume-gelb', 'klee', 'pilz', 'farn', 'schneegras', 'seerose', 'muschel', 'schneehaufen'].includes(v.look), away = low ? seed * 5 - 2.5 : 0, touch = low && Math.abs(x - hx) < 9 && Math.abs(y - hy) < 8;
        spr(v.look, { x: x + away, y: foot - (low ? seed * 5 : 0), flip: v.look !== 'zaun' && seed > 0.5, sort: low ? foot - 8 : foot, rot: touch ? Math.sin(t * 14) * 0.12 : 0 });
        if (v.look === 'seerose' && w.outdoors) break;
        break;
      }
      case 'house': {
        const X = x, Y = s.ty * T + 15, sheet = v.look === 'linde' ? (flag(w.state, 'ende') ? 'linde-an' : 'linde-aus') : v.look;
        shadow(X, Y - 4, v.w * 8 + 4, 0.26);
        const hide = !o.at && v.look !== 'linde' && Math.abs(X - hx) < v.w * 9 && hy < Y - v.h * T && Y - hy < 62;
        spr(sheet, { y: Y, alpha: hide ? 0.6 : 1 });
        if (this.night > 0 && v.look !== 'linde') { const flick = 0.92 + Math.sin(t * 7 + seed * 9) * 0.05; r.light(X, Y - 10, v.w * 11 + 34, C.lampe, this.night * 0.85 * flick, 0.6); }
        if (v.look === 'linde' && flag(w.state, 'ende')) r.light(X, Y - 60, 150, C.gold, 0.35, 0.9);
        break;
      }
      case 'bush': shadow(x, foot, 7); spr('bush', { flip: seed > 0.5, rot: v.moos && Math.sin(t * 1.3 + seed * 9) > 0.93 ? Math.sin(t * 40) * 0.09 : 0 }); break;
      case 'grass': spr('grass', { sort: foot - 3, rot: Math.abs(x - hx) < 9 && Math.abs(y - hy) < 8 ? Math.sin(t * 16) * 0.14 : 0, flip: seed > 0.5 }); break;
      case 'pot': shadow(x, foot, 6); spr('pot', { rot: v.moos && Math.sin(t * 1.3 + seed * 9) > 0.93 ? Math.sin(t * 40) * 0.09 : 0 }); break;
      case 'boulder': shadow(x, foot, 8); spr('boulder', { flip: seed > 0.5 }); break;
      case 'thorn': spr('thorn', { flip: seed > 0.5, sy: s.on ? 1 - clamp(s.t / 0.7) * 0.7 : 1 }); if (s.on) { r.light(x, y, 44, C.fire, 1, 0.5); if (Math.random() < 0.4) this.burst(x + (Math.random() - 0.5) * 12, y, 1, C.fire, { v: 10, up: 60, life: 0.5, add: true }); } break;
      case 'ice': spr('ice', { alpha: 0.94 }); break;
      case 'post': shadow(x, foot, 6); spr('post'); break;
      case 'torch': shadow(x, foot, 6); spr(s.on ? 'torch-an' : 'torch-aus', { time: t + seed }); if (s.on) r.light(x, foot - 14, (w.roomDef?.dark ? 78 : 66) + Math.sin(t * 9 + seed * 9) * 2, lamp, w.area.theme === 'wolke' ? 0.28 : 0.85, 0.5); break;
      case 'block': shadow(x, y + 7, 9); spr('block', { y: y + 7 }); break;
      case 'pillar': { const th = w.area.theme === 'haus' ? 'hoehle' : w.area.theme; shadow(x, foot, 9); spr(`pillar-${th === 'welt' ? 'hoehle' : th}`, { y: s.ty * T + 12 }); break; }
      case 'plate': r.sprite(at.look(s.on ? 'plate-an' : 'plate-aus', 'idle', 0).frame, x, y); if (s.on) r.light(x, y, 24, C.green, 0.4); break;
      case 'target': shadow(x, foot, 6); spr(s.on ? 'target-an' : 'target-aus'); if (s.on) r.light(x, foot - 10, 34, C.gold, 0.7); break;
      case 'switch': shadow(x, foot, 6); spr(w.flipped ? 'switch-blau' : 'switch-orange', { sy: 1 - pop * 0.3 }); r.light(x, foot - 10, 34, w.flipped ? C.blue : C.fire, 0.6); break;
      case 'peg': { const high = w.pegUp(s); spr(`peg-${v.blue ? 'blau' : 'orange'}-${high ? 'hoch' : 'tief'}`, { y: s.ty * T + 8 + (high ? 0 : 0), sort: high ? foot : s.ty * T - 4 }); break; }
      case 'chest': shadow(x, foot, 9); spr(s.on ? 'chest-auf' : 'chest', { sy: 1 - pop * 0.2, y: foot - 1 }); if (!s.on) r.light(x, foot - 6, 26, C.gold, 0.35); break;
      case 'door': spr(`door-${v.lock}`, { heading: v.side ? 0 : DOWN, y: s.ty * T + 15, sort: s.ty * T + 14 }); break;
      case 'portal':
        if (!v.look) { r.disc(x, y, 9, 5, C.cream, 0.4 + Math.sin(t * 3) * 0.1); r.light(x, y + 4, 44, C.cream, 0.7); }
        else if (v.look === 'ranke') { const up = s.t < 1.2 ? ease.back(clamp(s.t / 1.2)) : 1; shadow(x, foot, 12); spr('p-ranke', { y: foot + 1, sy: up, sx: 0.6 + up * 0.4, alpha: !o.at && Math.abs(x - hx) < 20 && hy < foot - 6 && foot - hy < 80 ? 0.5 : 1 }); r.light(x, foot - 70, 60, C.cream, 0.4); }
        else if (v.look !== 'tuer') { const f = v.look === 'wurzeltor'; spr(`p-${v.look}`, { y: s.ty * T + 15, sort: s.ty * T + (f ? 16 : 2) }); if (v.look === 'eistor') r.light(x, y, 40, C.blue, 0.3); }
        break;
      case 'sign': shadow(x, foot, 6); spr('sign'); break;
      case 'npc': { const face = hx < x - 3; shadow(x, foot, 8); spr(v.who, { flip: face, time: t + seed * 2 }); if (o.news(v.who)) r.onTop(() => { r.disc(x, foot - 31 + Math.sin(t * 5) * 1.5, 6, 6, C.gold, 1); r.text('!', x + 1, foot - 31 + Math.sin(t * 5) * 1.5, { color: C.ink, shadow: null }); }); break; }
      case 'puff': { const k = s.on === 2 ? 0 : s.on === 1 ? 1 - clamp((s.t - 0.35) / 0.35) * 0.35 : clamp(s.t / 0.3), q = s.on === 1 ? Math.sin(t * 50) * 1.2 : Math.sin(t * 1.6 + seed * 9) * 1.2; if (k > 0) list.push({ y: s.ty * T - 20, d: () => r.sprite(at.look(s.on ? 'puff-alt' : 'puff', 'idle', 0).frame, x + (s.on === 1 ? q : 0), y + 1 + (s.on === 1 ? 0 : q), { sx: k * 1.12, sy: k * 1.12, flip: seed > 0.5 }) }); else r.disc(x, y, 6, 3, C.white, 0.18 + 0.4 * clamp((s.t - 1.4) / 0.8)); break; }
      case 'leaf': { const z = 4 + Math.sin(t * 2.6) * 2; shadow(x, foot, 6); spr('leaf', { y: foot - z }); r.light(x, foot - 8, 40, C.green, 0.5); if (Math.random() < 0.05) this.burst(x, foot - 8, 1, C.green, { v: 20, life: 0.6, add: true }); break; }
      case 'moos': { const near = Math.hypot(hx - x, hy - y) < 60; shadow(x, foot, 5); spr('moos', { time: t * (near ? 2 : 1), y: foot - (near ? Math.abs(Math.sin(t * 9)) * 5 : 0) }); break; }
      case 'start': { shadow(x, foot, 7); spr('start', { sort: foot }); break; }
      case 'glow': {
        if (this.night < 0.05) break;
        const p = flight(x, y, w.time), k = this.night * (0.75 + Math.sin(t * 3 + seed * 20) * 0.25);
        r.disc(p.x, p.y + 9, 4, 2, C.ink, 0.25); r.light(p.x, p.y - 6, 52, C.glow, k, 0.7);
        r.onTop(() => { r.disc(p.x, p.y - 7, 10, 10, C.glow, 0.16 * k); r.sprite(at.look('gluehwurm', 'idle', t + seed).frame, p.x, p.y - 6, { alpha: Math.min(1, this.night * 2) }); });
        if (Math.random() < 0.06) this.burst(p.x, p.y, 1, C.glow, { v: 8, life: 0.9, size: 1, add: true });
        break;
      }
      case 'hole': spr(s.on ? 'hole-an' : 'hole-aus', { sort: s.ty * T - 4, y: y }); break;
      case 'bell': shadow(x, foot, 10); spr('bell', { time: s.on && s.t < 3 ? s.t * 1.6 : 0 }); break;
    }
  }

  /** Two flags and a ring of light: the next gate, and faintly the one behind it. */
  private gates(w: World, race: Race, t: number, list: { y: number; d: () => void }[]) {
    const { r } = this, { gates } = RUNS[race.id];
    for (const i of [race.n + 1, race.n]) {
      const g = gates[i]; if (!g) continue;
      const x = g[0] * T + 8, y = g[1] * T + 8, now = i === race.n, a = now ? 1 : 0.4, p = 1 + Math.sin(t * 6) * 0.06;
      r.disc(x, y, 20 * p, 14 * p, now ? C.gold : C.white, 0.22 * a); r.ring(x, y, 20 * p, 14 * p, now ? C.gold : C.white, 0.9 * a, now ? 2 : 1);
      if (now) { r.light(x, y - 6, 60, C.gold, 0.6, 0.5); r.onTop(() => { for (let q = 0; q < 6; q++) r.rect(x, y - 34 + Math.sin(t * 6) * 3 + q, 11 - q * 2, 1, C.gold, 1); }); }
      for (const s of [-1, 1]) list.push({ y: y + 2, d: () => r.sprite(r.atlas.look('fahne', 'idle', 0).frame, x + s * 20, y + 4, { flip: s < 0, alpha: a, rot: Math.sin(t * 5 + s) * 0.05 }) });
    }
  }

  /** Flaum walks in Mirle's footsteps, so it never needs to find a way of its own. */
  private gosling(w: World, hx: number, hy: number, dt: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const c = this.chick, { trail } = c, r = this.r, last = trail[trail.length - 1];
    if (!last || Math.hypot(last.x - hx, last.y - hy) > 60 || Math.hypot(c.x - hx, c.y - hy) > 170) { trail.length = 0; trail.push({ x: hx, y: hy }); c.x = hx; c.y = hy; }
    else if (Math.hypot(last.x - hx, last.y - hy) > 3) trail.push({ x: hx, y: hy });
    let far = 0; for (let i = 1; i < trail.length; i++) far += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y);
    let go = far > 22 ? Math.min(far - 22, (60 + far * 1.6) * dt) : 0; const runs = go > 0.05;
    while (go > 0 && trail.length > 1) { const p = trail[0], d = Math.hypot(p.x - c.x, p.y - c.y); if (d <= go) { go -= d; c.x = p.x; c.y = p.y; trail.shift(); continue; } c.a = Math.atan2(p.y - c.y, p.x - c.x); c.x += (p.x - c.x) / d * go; c.y += (p.y - c.y) / d * go; go = 0; }
    c.rest = runs ? 0 : c.rest + dt; if (!runs && c.rest > 0.4) c.a = Math.atan2(hy - c.y, hx - c.x);
    // Flaum smells moss people and peeps towards them.
    if (Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) { let near = 100; this.sniff = null; for (const s of w.around(c.x, c.y, 6)) if ((s.k === 'moos' || ('moos' in s.s && s.s.moos)) && !flag(w.state, s.id)) { const d = Math.hypot(s.x - c.x, s.y - c.y); if (d < near) { near = d; this.sniff = s; } } }
    const { sniff } = this; if (sniff && !runs) c.a = Math.atan2(sniff.y - c.y, sniff.x - c.x);
    if (sniff) r.onTop(() => { const yy = c.y - 25 + Math.sin(this.time * 9) * 2; r.disc(c.x, yy, 6, 6, C.green, 1); r.text('!', c.x + 1, yy, { color: C.ink, shadow: null }); });
    // Left waiting, it hops on the spot and peeps.
    const hop = c.rest > 2 && c.rest % 3 < 0.7 ? Math.abs(Math.sin((c.rest % 3) / 0.35 * Math.PI)) * 6 : 0, l = r.atlas.look('flaum', 'idle', runs ? this.time : c.rest % 3 < 0.7 && c.rest > 2 ? this.time : 0, c.a), { x, y } = c, wet = w.area.g(Math.floor(x / T), Math.floor(y / T)) === 'w';
    if (wet) { if (runs && Math.random() < 0.2) this.burst(x, y, 1, C.ice, { v: 24, up: 40, life: 0.4 }); } else shadow(x, y + 2, 5, 0.28);
    list.push({ y: y + 2, d: () => r.sprite(l.frame, x, y + 3 - hop, { flip: l.flip }) });
  }

  private hero(w: World, x: number, y: number, t: number, dt: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, h = w.hero, at = r.atlas;
    this.clock = h.moving ? this.clock + dt : t;
    if (h.act === 'fall') { const k = clamp(h.t / 0.55), l = at.look('mirle', 'idle', 0, h.aim); list.push({ y: y - 6, d: () => r.sprite(l.frame, x, y + 4 + k * 5, { sx: 1 - k, sy: 1 - k, rot: k * 5, alpha: 1 - k * k }) }); return; }
    const spin = h.act === 'spin', aim = spin ? h.aim + h.t * 18 : h.aim;
    const glide = h.act === 'glide', clip = glide ? 'hold' : h.act === 'roll' ? 'rolle' : spin || h.act === 'slash' ? 'slash' : h.act === 'use' || h.act === 'hook' || h.act === 'fly' ? 'use' : h.act === 'hold' ? 'hold' : h.act === 'dead' && h.t > 0.5 ? 'sleep' : h.pushing > 0.08 ? 'push' : h.moving ? 'run' : 'idle';
    const time = h.act === 'roll' ? h.t : h.act === 'slash' ? h.t : spin ? 0.12 : glide ? 1 : clip === 'use' || clip === 'hold' ? h.t : clip === 'sleep' ? t : this.clock, l = at.look('mirle', clip, time, clip === 'hold' && !glide ? DOWN : aim);
    const blink = h.safe > 0 && h.hurt <= 0 && h.act !== 'hold' && h.act !== 'dead' && h.act !== 'roll' && !w.slide && h.safe < 1.2 && Math.sin(t * 38) > 0.2, up = h.act === 'fly' ? 5 : glide ? 9 + Math.sin(t * 4) * 1.5 : 0;
    shadow(x, y + (glide ? 7 : 3), glide ? 5 : 7, glide ? 0.16 : 0.32);
    if (glide) { list.push({ y: y + 5, d: () => r.sprite(at.look('schirm', 'idle', t).frame, x, y - 25 - up, { rot: Math.cos(h.aim) * 0.16 + 0.001 }) }); if (Math.random() < 0.25) this.burst(x, y - 30, 1, C.white, { v: 14, life: 0.8 }); }
    const ready = h.charge > w.full && w.state.spin, bob = h.act === 'roll' ? Math.sin((h.t / 0.3) * Math.PI) * 4 : 0;
    if (h.act === 'roll' && Math.random() < 0.6) this.burst(x, y + 4, 1, w.wears('stachel') ? C.violet : C.dust, { v: 14, life: 0.35, size: 3 });
    if (w.shell) list.push({ y: y + 5, d: () => { const k = 0.4 + Math.sin(t * 3) * 0.12; r.ring(x, y - 6, 14, 14, C.blue, k, 1); r.disc(x, y - 6, 14, 14, C.blue, 0.1); r.rect(x - 7, y - 14, 2, 3, C.white, k + 0.2); } });
    const wading = w.area.g(Math.floor(x / T), Math.floor(y / T)) === 'w';
    list.push({ y: y + 4, d: () => {
      r.sprite(l.frame, x, y + 4 - up - bob, { flip: l.flip, alpha: blink ? 0.45 : 1, tint: h.hurt > 0 ? C.red : ready ? C.gold : C.white, flash: h.hurt > 0 ? 0.6 : ready ? 0.15 + Math.sin(t * 22) * 0.12 : 0 });
      if (wading) { r.ring(x, y + 3, 8 + Math.sin(t * 6), 4, C.white, 0.7, 1); }
    } });
    if (wading && h.moving && Math.random() < 0.2) this.burst(x, y + 2, 2, C.ice, { v: 25, up: 50, life: 0.35, size: 1 });
    else if (h.moving && Math.random() < dt * 5) this.burst(x, y + 4, 1, C.dust, { v: 8, life: 0.4, size: 2 });
    // The arc swings back on the second strike and grows on the third.
    if (h.act === 'slash' && h.t < (h.combo === 3 ? 0.26 : 0.2)) { const f = at.look('hieb', 'idle', h.combo === 3 ? h.t * 0.75 : h.t).frame, back = Math.sin(aim) < -0.3, s = (h.combo === 3 ? 1.35 : 1) * (w.wears('tatze') ? 1.25 : 1); list.push({ y: back ? y - 2 : y + 6, d: () => r.sprite(f, x + Math.cos(aim) * 1, y - 5 + Math.sin(aim) * 1, { rot: aim || 0.0001, glow: 0.8, sx: s, sy: h.combo === 2 ? -s : s, tint: h.combo === 3 ? C.gold : C.white }) }); }
    if (spin) list.push({ y: y + 8, d: () => { for (let i = 0; i < 4; i++) r.sprite(at.look('hieb', 'idle', 0.09).frame, x, y - 5, { rot: aim + (i * TAU) / 4 + 0.001, sx: w.wears('krone') ? 1.6 : 1.25, sy: w.wears('krone') ? 1.6 : 1.25, glow: 0.8, alpha: clamp(1.4 - h.t * 3) * (1 - i * 0.2) }); } });
    if (h.act === 'hold' && w.gift) {
      const g = w.gift.startsWith('taler') ? 'taler' : w.gift, i = ICONS.indexOf(g as Icon), k = ease.back(clamp(h.t / 0.3)), Y = y - 30 - k * 4 + Math.sin(t * 3) * 1.5;
      r.onTop(() => { for (let q = 0; q < 8; q++) { const a = t * 0.7 + (q / 8) * TAU; r.rect(x + Math.cos(a) * 19, Y + Math.sin(a) * 19, 12, 2, C.gold, 0.7, a); } if (i >= 0) r.sprite(at.look('ding', 'idle', i).frame, x, Y, { sx: k, sy: k }); });
      r.light(x, y - 24, 90, C.gold, 0.9, 0.7);
    }
    if (h.act === 'dead' && h.t > 0.5) r.onTop(() => { for (const s of [0, 0.5]) { const k = (h.t * 0.7 + s) % 1; r.text(k > 0.5 ? 'Z' : 'z', x + 8 + Math.sin(k * 6) * 3, y - 14 - k * 22, { color: C.blue, alpha: 1 - k }); } });
  }

  private tools(w: World, X: (b: { px: number; x: number }) => number, Y: (b: { py: number; y: number }) => number, hx: number, hy: number, t: number, dt: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, at = r.atlas;
    if (w.wing) { const x = X(w.wing), y = Y(w.wing), f = at.look('wing', 'idle', t).frame; shadow(x, y + 9, 6, 0.2); list.push({ y: y + 12, d: () => r.sprite(f, x, y, { sx: w.state.wing ? 1.25 : 1, sy: w.state.wing ? 1.25 : 1 }) }); if (Math.random() < dt * 20) this.bits.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.25, size: 1, color: C.gold, add: true, floor: false }); }
    const k = w.hook;
    if (k) { const x = k.post && w.hero.act === 'fly' ? k.x : X(k), y = k.post && w.hero.act === 'fly' ? k.y : Y(k), dx = x - hx, dy = y - (hy - 5), n = Math.max(1, Math.floor(Math.hypot(dx, dy) / 4)); list.push({ y: Math.max(hy, y) + 5, d: () => { for (let i = 1; i < n; i++) { const u = i / n, s = Math.sin(u * 14 + t * 20) * (w.hero.act === 'fly' ? 0.4 : 1.2); r.rect(hx + dx * u + s, hy - 5 + dy * u, 3, 2, i % 4 ? C.leaf : C.green, 1); } r.sprite(at.look('haken', 'idle', 0).frame, x, y, { rot: k.a || 0.0001 }); } }); }
    for (const b of w.bombs) { const x = X(b), y = Y(b), f = at.look('nuss', 'idle', t).frame, hot = b.age > 0.6 && Math.sin(b.age * 40) > 0, g = 1 + Math.max(0, b.age - 0.9) * 0.7; shadow(x, y + 2, 6); list.push({ y: y + 2, d: () => r.sprite(f, x, y + 4 - b.z, { sx: g, sy: g, tint: hot ? C.fire : C.white, flash: hot ? 0.6 : 0 }) }); r.light(x, y - 10 - b.z, 26, C.fire, 0.6); }
    for (const s of w.shots) {
      if (s.kind === 'funke') { const x = X(s), y = Y(s); list.push({ y: y + 6, d: () => r.sprite(at.look('ding', 'idle', ICONS.indexOf('pin:funke')).frame, x, y, { rot: s.age * 14 + 0.001, sx: 0.55, sy: 0.55, glow: 1 }) }); r.light(x, y, 34, C.gold, 0.8, 0.5); this.burst(x, y, 1, C.gold, { v: 12, life: 0.3, size: 1, add: true }); continue; }
      const x = X(s), y = Y(s), kind = s.kind === 'spiegel' ? 'samen' : s.kind, l = at.look(kind, 'idle', s.age + x * 0.01, kind === 'eis' || kind === 'feder' ? Math.atan2(s.vy, s.vx) : undefined);
      if (kind !== 'glut') shadow(x, y + 6, 4, 0.2);
      list.push({ y: y + 6, d: () => { if (s.foe) r.disc(x, y, 7, 7, C.danger, 0.22); r.sprite(l.frame, x, y, { flip: l.flip, glow: 0.6, sx: kind === 'glut' ? 1.2 : 1, sy: kind === 'glut' ? 1.2 : 1, tint: s.kind === 'spiegel' ? C.gold : C.white }); } });
      if (kind === 'glut') { r.light(x, y, 60, C.fire, 1, 0.5); this.burst(x, y, 1, C.fire, { v: 15, life: 0.3, add: true }); } else r.light(x, y, 20, kind === 'eis' ? C.blue : C.danger, 0.4);
    }
  }

  private foe(f: Foe, x: number, y: number, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, s = f.big ? 1.5 : f.kind === 'nebelkind' ? 0.68 : 1;
    if (f.kind === 'schaf' && f.mode === 2) for (let i = 0; i < 2; i++) { const a = f.heading + (Math.random() - 0.5) * 0.8, v = 150 + Math.random() * 60; this.bits.push({ x: x + Math.cos(a) * 12, y: y - 7 + Math.sin(a) * 9, z: 0, vx: Math.cos(a) * v * 1.6, vy: Math.sin(a) * v * 1.6, vz: 0, age: 0, life: 0.6, size: 2 + Math.random() * 2, color: C.white, add: false, floor: false }); }
    if (x < r.camX - 30 || y < r.camY - 30 || x > r.camX + r.width + 30 || y > r.camY + r.height + 40) return;
    const clip = f.kind === 'tropf' ? (f.mode ? 'hop' : 'move') : f.kind === 'distel' ? (f.mode ? 'puff' : 'move') : f.kind === 'blume' ? (f.mode ? 'spit' : 'move') : f.kind === 'assel' ? (f.mode ? 'roll' : 'move') : f.kind === 'flocke' ? (f.mode ? 'cast' : 'move') : f.kind === 'wicht' ? (f.mode === 2 ? 'leap' : 'move') : f.kind === 'schaf' ? (['move', 'luft', 'pusten'][f.mode]) : f.kind === 'donner' ? (f.mode ? 'laden' : 'move') : 'move', sheet = f.kind === 'nebelkind' ? 'nebel' : f.kind;
    const once = ['hop', 'spit'].includes(clip), time = f.stun > 0 ? 0 : clip === 'puff' ? (f.mode === 1 ? f.t * 0.6 : 0.2) : once ? Math.min(f.t, 0.38) : f.kind === 'krabbe' && !f.mode ? f.age * 0.3 : clip === 'roll' && f.mode === 1 ? 0 : clip === 'luft' ? f.t : f.age;
    const l = r.atlas.look(sheet, clip, time, f.heading), warn = (f.kind === 'assel' || f.kind === 'kaefer' || f.kind === 'wicht') && f.mode === 1, wob = warn ? Math.sin(t * 60) * 1.3 : 0;
    shadow(x, y + 3, f.def.r * s * (1 - f.z / 60), 0.28);
    list.push({ y: y + 4, d: () => {
      r.sprite(l.frame, x + wob, y + 4 - f.z, { flip: l.flip, sx: s, sy: s, tint: f.hurt > 0 ? C.white : f.stun > 0 ? C.blue : C.white, flash: f.hurt > 0 ? 0.8 : f.stun > 0 ? 0.2 : 0 });
      if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; r.rect(x + Math.cos(a) * 8 * s, y - 14 * s - f.z + Math.sin(a) * 3, 2, 2, C.gold, 1); }
      if (warn) r.text('!', x, y - 24 * s, { color: C.danger });
      if (f.big && f.hp < f.max) this.bar(x, y + 9, 24, f.hp / f.max);
    } });
    if (f.big) r.light(x, y - 8, 44, C.gold, 0.4);
  }
  private bar(x: number, y: number, w: number, k: number) { const { r } = this; r.rect(x, y, w + 2, 4, C.ink, 1); k = clamp(k); r.rect(x - (w * (1 - k)) / 2, y, w * k, 2, C.red, 1); }

  private boss(f: Foe, x: number, y: number, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, at = r.atlas, intro = f.t < 0 && f.age < 3;
    let sheet: string = f.kind, clip = 'move', time = f.age, wob = 0, open = false;
    if (f.kind === 'knurz') {
      if (f.mode === KNURZ.under || (f.mode === KNURZ.warn)) {
        if (!intro) {
          const s = f.mode === KNURZ.warn ? 1.4 : 1, q = Math.sin(t * 40) * (s > 1 ? 1.5 : 0.6);
          list.push({ y, d: () => { r.disc(x + q, y + 2, 17 * s, 8 * s, C.earth, 1); r.disc(x + q, y - 1, 13 * s, 6 * s, C.dust, 0.5); r.disc(x + q - 3, y - 2, 6 * s, 3 * s, C.earth, 1); } });
          if (s > 1) { r.ring(x, y, 25, 20, C.danger, 0.9, 1); r.disc(x, y, 25, 20, C.danger, 0.15); }
          if (Math.random() < 0.4) this.burst(x, y, 1, C.earth, { v: 40, up: 60, life: 0.4 });
          return;
        }
        clip = 'pop'; time = f.t + 1.6;
      } else { clip = f.mode === KNURZ.dizzy ? 'dizzy' : f.mode === KNURZ.up ? 'pop' : 'spin'; if (clip === 'pop') time = f.t; open = clip === 'dizzy'; }
    } else if (f.kind === 'klapp') { open = f.mode === KLAPP.open; clip = open ? 'bare' : f.mode === KLAPP.blow || f.mode === KLAPP.aim ? 'blow' : 'move'; if (f.mode === KLAPP.aim) wob = Math.sin(t * 60) * 2; }
    else if (f.kind === 'widder') { open = f.guard <= 0; sheet = open ? 'widder-nackt' : 'widder'; clip = f.mode === WIDDER.charge ? 'run' : f.mode === WIDDER.dazed || f.mode === WIDDER.bare ? 'dazed' : 'aim'; if (f.mode === WIDDER.aim && f.t >= 0) wob = Math.sin(t * 60) * 1.4; if (f.mode === WIDDER.charge && Math.random() < 0.5) this.burst(x, y, 1, C.ice, { v: 30, life: 0.5, size: 3 }); }
    else if (f.kind === 'gans') {
      open = f.mode === GANS.sit && f.n === 1; clip = open ? 'sitz' : f.mode === GANS.gust ? 'sturm' : f.mode === GANS.dive ? 'fall' : 'flug';
      if (f.mode === GANS.aim || f.mode === GANS.dive) { r.disc(x, y, 28, 22, C.danger, 0.16); r.ring(x, y, 28, 22, C.danger, 0.9, 1); }
    } else { open = f.mode === DORNLING.bare || f.mode === DORNLING.fallen || f.mode === DORNLING.cracked || f.mode === DORNLING.talk; clip = f.mode === DORNLING.armour ? 'dorn' : f.mode === DORNLING.fly ? 'flug' : f.mode === DORNLING.shell ? 'nuss' : 'offen'; }
    const l = at.look(sheet, clip, time, f.heading);
    shadow(x, y + 5, f.def.r * (1.1 - f.z / 90), 0.32);
    list.push({ y: y + 8, d: () => {
      r.sprite(l.frame, x + wob, y + 8 - f.z, { flip: l.flip, tint: C.white, flash: f.hurt > 0.1 ? 0.55 : 0 });
      if (open) for (let i = 0; i < 4; i++) { const a = t * 4 + (i * TAU) / 4; r.rect(x + Math.cos(a) * 15, y - 32 - f.z + Math.sin(a) * 4, 3, 3, C.gold, 1); }
    } });
    r.light(x, y - 16, 80, f.kind === 'klapp' ? C.blue : f.kind === 'widder' ? C.ice : f.kind === 'dornling' ? C.pink : f.kind === 'gans' ? C.white : C.gold, 0.45, 0.6);
  }

  private zone(z: World['zones'][number], t: number, list: { y: number; d: () => void }[]) {
    const { r } = this, k = clamp(z.age / z.life);
    r.disc(z.x, z.y, z.r, z.r * 0.8, C.danger, 0.16); r.disc(z.x, z.y, z.r * k, z.r * 0.8 * k, C.danger, 0.25); r.ring(z.x, z.y, z.r, z.r * 0.8, C.danger, 0.85, 1);
    const near = clamp((z.age - z.life + 0.22) / 0.22);
    if (near > 0 && z.kind === 'zapfen') { const f = r.atlas.look('eis', 'idle', 0, DOWN).frame; r.onTop(() => r.sprite(f, z.x, z.y - (1 - near) * 90, { sx: 2.4, sy: 2.6 })); }
    if (z.kind === 'blitz' && Math.sin(t * 40) > 0.3) r.disc(z.x, z.y, 3, 2, C.gold, 0.9);
    if (near > 0 && z.kind === 'wurzel') { const f = r.atlas.look('thorn', 'idle', t).frame; list.push({ y: z.y + 4, d: () => r.sprite(f, z.x, z.y + 6, { sy: near, sx: 0.8 + near * 0.2 }) }); }
  }

  /** Life on water and belts, so the painted ground can stay as it is. */
  private shimmer(w: World, x0: number, y0: number, x1: number, y1: number, t: number) {
    const { r } = this, a = w.area;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const g = a.g(x, y);
      if (g === '~' || g === 'w') {
        const h = hash2(x, y, 8), k = Math.sin(t * (0.9 + h * 0.8) + h * 40);
        if (k > 0.1 && a.g(x, y - 1) !== '.') { const W = Math.round(3 + k * 5); r.rect(x * T + 8 + Math.sin(t * 0.5 + h * 9) * 4, y * T + 3 + Math.floor(h * 10), W, 1, C.white, 0.38 * k); if (h > 0.6) r.rect(x * T + 5 + Math.sin(t * 0.5 + h * 9) * 4, y * T + 6 + Math.floor(h * 8), W * 0.6, 1, C.white, 0.25 * k); }
      } else if (g in STREAM) {
        // Long white strokes run with the wind.
        const [dx, dy] = STREAM[g];
        for (let i = 0; i < 4; i++) { const h = hash2(x * (dy ? 1 : 0) + i, y * (dx ? 1 : 0), 12), q = wrap(t * (70 + h * 40) + h * 48 - (dx * x + dy * y) * T, 48), off = -6 + i * 4 + h * 2, len = 9; if (q > T + len) continue; const a = Math.max(0, q - len), b = Math.min(T, q); if (b <= a) continue; const mid = (a + b) / 2, px = dx ? (dx > 0 ? x * T + mid : (x + 1) * T - mid) : x * T + 8 + off, py = dy ? (dy > 0 ? y * T + mid : (y + 1) * T - mid) : y * T + 8 + off; r.rect(px, py, dx ? b - a : 1 + (i % 2), dy ? b - a : 1 + (i % 2), C.white, 0.75); }
        r.rect(x * T + 8, y * T + 8, dx ? T : 13, dy ? T : 13, C.white, 0.16);
      } else if ('^v<>'.includes(g) && g !== ' ') {
        const dx = g === '>' ? 1 : g === '<' ? -1 : 0, dy = g === 'v' ? 1 : g === '^' ? -1 : 0, q = (t * 46) % 8;
        for (let i = -1; i < 1; i++) { const u = q + i * 8 + 4; for (let s = -3; s <= 3; s++) { const back = u - Math.abs(s); if (Math.abs(back) < 8) r.rect(x * T + 8 + dx * back + dy * s, y * T + 8 + dy * back + dx * s, 1, 1, C.gold, 0.55); } }
      }
    }
  }

  private effects(dt: number) {
    const { r } = this;
    for (const b of this.bits) {
      b.age += dt; const d = Math.exp(-3 * dt); b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.floor) { b.vz -= 330 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.4; b.vx *= 0.6; b.vy *= 0.6; } }
      const k = 1 - b.age / b.life, s = Math.max(1, Math.round(b.size * Math.min(1, k * 1.8))), draw = () => r.rect(b.x, b.y - b.z, s, s, b.color, Math.min(1, k * 2));
      if (b.add) r.onTop(draw, true); else draw();
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const w of this.waves) { w.age += dt; const k = clamp(w.age / w.life), R = w.r * ease.out(k); r.onTop(() => r.ring(w.x, w.y, R, R * 0.8, w.color, 1 - k, 3 * (1 - k) + 1)); r.light(w.x, w.y, R * 1.3, w.color, 0.6 * (1 - k), 0.7); }
    this.waves = this.waves.filter((w) => w.age < w.life);
    for (const b of this.bolts) { b.age += dt; const k = 1 - b.age / 0.28; if (k <= 0) continue; r.onTop(() => { let x = b.x; const n = 7, h = (b.y1 - b.y0) / n; for (let i = n - 1; i >= 0; i--) { const nx = b.x + (hash2(i, Math.floor(b.x + b.age * 25), 4) - 0.5) * 16 * (i ? 1 : 0.4), y = b.y0 + (i + 0.5) * h, a = Math.atan2(h, x - nx); r.rect((x + nx) / 2, y, Math.hypot(h, x - nx) + 1, 4 * k, C.gold, 0.8, a); r.rect((x + nx) / 2, y, Math.hypot(h, x - nx) + 1, 2 * k, C.white, 1, a); x = nx; } }, true); r.light(b.x, b.y1, 90, C.gold, k, 0.6); }
    this.bolts = this.bolts.filter((b) => b.age < 0.28);
  }

  private weather(w: World, t: number, out: boolean) {
    const { r } = this, W = r.width + 40, H = r.height + 40;
    if (!out) {
      if (w.wind) { const { x: wx, y: wy } = w.wind; r.onTop(() => { for (let i = 0; i < 26; i++) { const v = 230 + (i % 5) * 50, x = wrap(i * 67 + wx * t * v - r.camX, W) - 20, y = wrap(i * 103 + wy * t * v - r.camY, H) - 20, l = 14 + (i % 4) * 7; r.rectAt(Math.round(x), Math.round(y), wx ? l : 1, wy ? l : 1, C.white, 0.7); } }); }
      if (w.area.theme !== 'haus') r.onTop(() => { for (let i = 0; i < 10; i++) { const x = wrap(i * 97 + Math.sin(t * 0.3 + i) * 30 - r.camX, W) - 20, y = wrap(i * 151 - t * (4 + (i % 3) * 3) - r.camY, H) - 20; r.rectAt(Math.round(x), Math.round(y), w.dream ? 2 : 1, w.dream ? 2 : 1, w.dream ? (i % 2 ? C.pink : C.cream) : w.area.theme === 'frost' || w.area.theme === 'wolke' ? C.white : C.gold, 0.25 + 0.2 * Math.sin(t * 1.5 + i)); } });
      return;
    }
    // Clouds drag their shade over the land.
    for (let i = 0; i < 4; i++) { const x = wrap(i * 260 + t * 9 - r.camX, W + 260) - 130, y = wrap(i * 190 + t * 3 - r.camY, H + 200) - 100; for (const [dx, dy, s] of [[0, 0, 46], [34, 6, 34], [-32, 8, 30]]) r.disc(r.camX + x + dx, r.camY + y + dy, s * 1.3, s * 0.7, C.ink, 0.07 * (1 - this.night)); }
    const region = regionAt(Math.floor((r.camX + r.width / 2) / T), Math.floor((r.camY + r.height / 2) / T)), live = alive(w.state, region);
    // The clouds are back: a warm shower every now and then, with rings where the drops land.
    const wet = flag(w.state, 'boss:d5') && region !== 'Schneegipfel' && region !== 'Dünen' ? clamp(Math.sin(t * 0.075) * 4 - 1.6) : 0; this.rain += (wet - this.rain) * 0.02;
    if (this.rain > 0.02) {
      const k = this.rain;
      for (let i = 0; i < 26; i++) { const u = (t * 1.7 + i * 0.37) % 1, n = Math.floor(t * 1.7 + i * 0.37), x = r.camX + hash2(i, n, 21) * r.width, y = r.camY + hash2(i, n, 22) * r.height; r.ring(x, y, 1 + u * 4, 0.6 + u * 2, C.white, (1 - u) * 0.6 * k, 1); }
      r.onTop(() => { for (let i = 0; i < 84; i++) { const v = 260 + (i % 4) * 40; r.rectAt(Math.round(wrap(i * 47 - t * 40 - r.camX, W) - 20), Math.round(wrap(i * 83 + t * v - r.camY, H) - 20), 1, 7 + (i % 3) * 3, i % 3 ? C.ice : C.white, (0.55 + (i % 3) * 0.12) * k); } });
    }
    // Paper lanterns drift up on the feast, and a few over the village every night after it.
    const many = this.party ? 26 : flag(w.state, 'lichterfest') && region === 'Haselgrund' && this.night > 0.3 ? 5 : 0;
    for (let i = 0; i < many; i++) {
      const x = r.camX + wrap(i * 83 + Math.sin(t * 0.4 + i) * 16 - (this.party ? 0 : r.camX), W) - 20, y = r.camY + wrap(i * 137 - t * (9 + (i % 4) * 4) - (this.party ? 0 : r.camY), H + 40) - 30, s = 0.8 + (i % 3) * 0.22;
      r.light(x, y, 46 * s, LAMPION[i % 3], 0.55, 0.6); r.onTop(() => r.sprite(r.atlas.look(`lampion-${i % 3}`, 'idle', 0).frame, x, y, { sx: s, sy: s, rot: Math.sin(t * 0.9 + i) * 0.12 + 0.001 }));
    }
    // Northern lights over the snow.
    if (region === 'Schneegipfel' && this.night > 0.1) r.onTop(() => { for (let b = 0; b < 3; b++) for (let i = 0; i < W / 6; i++) { const u = i * 6, y = 22 + b * 20 + Math.sin(u * 0.021 + t * 0.35 + b * 2) * 13 + Math.sin(u * 0.05 - t * 0.2) * 5, h = 20 + Math.sin(u * 0.03 + t * 0.6 + b) * 8; r.rectAt(u - 6, Math.round(y), 6, Math.round(h), b === 1 ? C.pink : b ? C.blue : C.green, 0.24 * this.night * (0.6 + 0.4 * Math.sin(u * 0.04 + t * 0.8 + b * 1.7))); } }, true);
    r.onTop(() => {
      if (region === 'Schneegipfel') for (let i = 0; i < 44; i++) { const z = 0.6 + (i % 5) * 0.16, s = i % 5 === 4 ? 2 : 1; r.rectAt(Math.round(wrap(i * 53 + Math.sin(t * 0.8 + i) * 14 + t * 9 - r.camX * z, W) - 20), Math.round(wrap(i * 89 + t * (18 + (i % 4) * 9) - r.camY * z, H) - 20), s, s, C.white, 0.5 + (i % 5) * 0.12); }
      else if (region === 'Dünen') for (let i = 0; i < 12; i++) r.rectAt(Math.round(wrap(i * 71 + t * (40 + (i % 4) * 12) - r.camX, W) - 20), Math.round(wrap(i * 113 + Math.sin(t + i) * 8 - r.camY, H) - 20), 6 + (i % 3) * 4, 1, C.cream, 0.35);
      else if (!live) for (let i = 0; i < 10; i++) r.rectAt(Math.round(wrap(i * 83 + Math.sin(t * 0.9 + i) * 22 + t * 5 - r.camX, W) - 20), Math.round(wrap(i * 127 + t * (10 + (i % 3) * 5) - r.camY, H) - 20), Math.sin(t * 3 + i) > 0 ? 3 : 2, 2, i % 2 ? C.stone : C.earth, 0.75);
      else {
        for (let i = 0; i < 9; i++) r.rectAt(Math.round(wrap(i * 83 + Math.sin(t * 0.9 + i) * 22 + t * 7 - r.camX, W) - 20), Math.round(wrap(i * 127 + t * (9 + (i % 3) * 5) - r.camY, H) - 20), Math.sin(t * 3 + i) > 0 ? 2 : 1, 2, i % 3 ? C.pink : C.cream, 0.9);
        // Butterflies sleep at night.
        if (this.night < 0.4) for (let i = 0; i < 4; i++) { const x = Math.round(wrap(i * 137 + Math.sin(t * 0.5 + i * 3) * 50 + t * 4 - r.camX, W) - 20), y = Math.round(wrap(i * 191 + Math.sin(t * 0.8 + i) * 34 - r.camY, H) - 20), o = Math.sin(t * 16 + i) > 0 ? 2 : 1, c = [C.pink, C.gold, C.blue, C.white][i]; r.rectAt(x - o, y - 1, o, 2, c, 1); r.rectAt(x + 1, y - 1, o, 2, c, 1); r.rectAt(x, y - 1, 1, 3, C.ink, 1); }
      }
    });
  }

  private hud(w: World, hx: number, hy: number, t: number, o: DrawInput) {
    const { r } = this, f = w.focus();
    if (f && f.k !== 'npc') { const y = f.y - 22 + Math.sin(t * 5) * 1.5; for (let i = 0; i < 4; i++) r.rect(f.x, y + i, 7 - i * 2, 1, C.gold, 1); }
    if (o.goal && !w.boss) {
      const sx = o.goal.x - r.camX, sy = o.goal.y - r.camY - 20, inset = 14, top = 62, bottom = r.height > r.width ? 96 : 30;
      if (sx < 0 || sy < top - 20 || sx > r.width || sy > r.height) {
        const mx = r.width / 2, my = r.height / 2, dx = sx - mx, dy = sy - my, k = Math.min((mx - inset) / Math.abs(dx || 1e-6), (dy < 0 ? my - top : my - bottom) / Math.abs(dy || 1e-6)), a = Math.atan2(dy, dx), x = r.camX + mx + dx * k, y = r.camY + my + dy * k, b = Math.sin(t * 4) * 1.5;
        r.disc(x, y, 9, 9, C.ink, 0.45);
        for (let i = 0; i < 4; i++) r.rect(x + Math.cos(a) * (b + 4 - i * 2), y + Math.sin(a) * (b + 4 - i * 2), 2, 2 + i * 2.4, C.gold, 1, a);
      } else if (Math.hypot(o.goal.x - hx, o.goal.y - hy) > 30) { const y = o.goal.y - 34 + Math.sin(t * 4) * 2; for (let i = 0; i < 5; i++) r.rect(o.goal.x, y + i, 9 - i * 2, 1, C.gold, 1); }
    }
    const b = o.stick?.base;
    if (b) { const x = r.camX + b.x, y = r.camY + b.y, k = r.camX + b.kx, l = r.camY + b.ky; r.disc(x, y, 26, 26, C.cream, 0.1); r.ring(x, y, 26, 26, C.cream, 0.45, 1); r.disc(k, l, 11, 11, C.cream, 0.5); r.ring(k, l, 11, 11, C.white, 0.8, 1); }
  }
}
