import { Renderer, TAU, clamp, damp, ease, hash2, lerp, rgb, type Rgb } from '@kit';
import { nameOf, SKILLS, type Fx, type Item, type Kind, type Tile } from '../sim/data';
import { DIRS, type Battle, type Ev, type Omen, type Unit } from '../sim/battle';
import type { ChapterId } from '../sim/maps';
import { LIFT, PAD, TH, TW, blockAt, paint, puddle, type Painted } from './ground';
import { MARKS, paintMarks, type Mark } from './marks';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; size: number; color: Rgb; sheet?: string; spin?: number }
interface Label { x: number; y: number; text: string; age: number; life: number; color: Rgb; scale: number }
interface Wave { x: number; y: number; r: number; age: number; life: number; color: Rgb; fill: number }
/** Something drawn for a while: a flying needle, a bolt, a paw. */
interface Show { age: number; life: number; wait: number; draw(k: number): void; top?: boolean; end?(): void }
interface Tween { t: number; dur: number; wait: number; step(k: number): void; end?(): void }
export interface Actor {
  id: number; kind: Kind; side: Unit['side']; big: boolean; boss: boolean; x: number; y: number; /** Height of the ground it stands on. */ h: number; /** Extra height of a hop. */ z: number;
  hp: number; max: number; shield: number; face: number; clip: 'idle' | 'walk' | 'hit'; since: number; phase: number; dx: number; dy: number; flash: number; tint: Rgb; squash: number; alpha: number; scale: number; rot: number;
  fx: Partial<Record<Fx, boolean>>; done: boolean; level: number; at: number; leaving: boolean; loot?: Item; asleep: number; stuck: boolean; shownHp: number;
}
export interface Look {
  /** Screen edges covered by panels, in game pixels. */
  inset: { top: number; right: number; bottom: number; left: number };
  pick: number | null; walk: Set<number> | null; targets: number[]; good: boolean; area: number[]; threat: Set<number> | null;
  /** Planned place of the picked hero. */
  ghost: number | null; path: number[]; cursor: number | null;
  /** Watte after the planned blow, by unit. */
  forecast: Map<number, { hp: number; shield: number; to: number | null }> | null;
  soon: number[]; hint: number | null; focus: number | null;
  /** Riddles show watte as numbers. */ count: boolean;
}
export const emptyLook = (): Look => ({ inset: { top: 0, right: 0, bottom: 0, left: 0 }, pick: null, walk: null, targets: [], good: false, area: [], threat: null, ghost: null, path: [], cursor: null, forecast: null, soon: [], hint: null, focus: null, count: false });

const MOOD: Record<ChapterId, { ambient: Rgb; haze: Rgb; vignette: number; lamp: Rgb; clear: Rgb; mote: Rgb }> = {
  zimmer: { ambient: [0.82, 0.77, 0.96], haze: [0.03, 0.02, 0.01], vignette: 0.22, lamp: rgb('#ffcf8a'), clear: rgb('#1d1838'), mote: rgb('#ffe9b8') },
  bett: { ambient: [0.75, 0.72, 0.98], haze: [0.03, 0.02, 0.03], vignette: 0.3, lamp: rgb('#c9b6ff'), clear: rgb('#171330'), mote: rgb('#cfc4ea') },
  bad: { ambient: [0.78, 0.84, 0.97], haze: [0.01, 0.03, 0.04], vignette: 0.2, lamp: rgb('#d5f2ff'), clear: rgb('#1a2440'), mote: rgb('#e6fbff') },
  tisch: { ambient: [0.84, 0.76, 0.9], haze: [0.04, 0.03, 0.01], vignette: 0.24, lamp: rgb('#ffdc9a'), clear: rgb('#1d1838'), mote: rgb('#ffe9b8') },
  dach: { ambient: [0.78, 0.72, 0.96], haze: [0.03, 0.02, 0.03], vignette: 0.3, lamp: rgb('#b9c9ff'), clear: rgb('#17122b'), mote: rgb('#d6dcff') },
};
const C = {
  white: rgb('#ffffff'), cream: rgb('#fff3dc'), butter: rgb('#ffe08a'), gold: rgb('#ffcf4f'), coral: rgb('#ff8f7a'), red: rgb('#f2415e'), teal: rgb('#5fd3c6'), mint: rgb('#a6f0b0'), leaf: rgb('#7fd36f'), sky: rgb('#9fdcff'), blue: rgb('#6aa8ff'), lilac: rgb('#c9b6ff'), violet: rgb('#8a5fc9'),
  dust: rgb('#a9a0bd'), dust2: rgb('#d5cde2'), ink: rgb('#251d40'), pink: rgb('#ffa8c4'), water: rgb('#7cc8f2'), brown: rgb('#a9764a'), tent: rgb('#b05ab8'), tent2: rgb('#f0a8e0'), shade: rgb('#120c26'), grey: rgb('#8d87a8'),
};
/** Head height above the feet, for bars and speech. */
const TALL: Partial<Record<Kind, number>> = { wollmaus: 20, klammer: 19, spinne: 22, kreisel: 24, motte: 30, fussel: 46, krake: 42, sauger: 38, stecker: 18, spieluhr: 22, zug: 22, wecker: 31, brocken: 28 };
const FLOATS = new Set<Kind>(['motte', 'kiri', 'geist', 'luna']);
const DUSTY = new Set<Kind>(['wollmaus', 'geist', 'brocken', 'fussel']);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Shows a battle. It keeps its own copy of what is visible and catches up with the rules event by event. */
export class View {
  actors = new Map<number, Actor>();
  time = 0; shake = 0; /** Speeds everything up. */ pace = 1;
  pan = { x: 0, y: 0 };
  chapter: ChapterId = 'zimmer';
  private b!: Battle; private art!: Painted; private queue: Ev[] = []; private wait = 0; private hold = 0;
  private tiles: Tile[] = []; private items: (Item | null)[] = []; private omens: Omen[] = []; private captive: number | null = null;
  private bits: Bit[] = []; private labels: Label[] = []; private waves: Wave[] = []; private shows: Show[] = []; private tweens: Tween[] = [];
  private camX = 0; private camY = 0; private snap = true; private eye: { x: number; y: number } | null = null; private lift = new Map<number, number>();
  private motes = Array.from({ length: 26 }, (_, i) => ({ x: hash2(i, 1, 3), y: hash2(i, 2, 3), v: hash2(i, 3, 3) }));

  constructor(readonly r: Renderer, private cue: (name: string) => void) { const m = paintMarks(); r.setImage('marks', m.color, m.normal); }

  open(b: Battle, chapter: ChapterId) {
    this.b = b; this.chapter = chapter; this.art = paint(b, chapter); this.upload(); this.snap = true; this.pan = { x: 0, y: 0 }; this.eye = null;
    this.bits = []; this.labels = []; this.waves = []; this.shows = []; this.shake = 0;
    this.sync(b);
    // The first look goes to the own side of the map.
    const own = b.heroes; if (own.length) this.eye = this.foot(own.reduce((n, u) => n + u.c, 0) / own.length, Math.max(...own.map((u) => u.r)));
  }
  private upload() { const { floor, blocks } = this.art; this.r.setImage('floor', floor.color, floor.normal); this.r.setImage('blocks', blocks.color, blocks.normal); }
  /** Jumps to the state of the rules. */
  sync(b: Battle) {
    const before = this.tiles;
    this.b = b; this.queue = []; this.wait = 0; this.tweens = [];
    this.tiles = [...b.s.t]; this.items = [...b.s.item]; this.omens = [...b.s.omens]; this.captive = b.s.captive?.at ?? null;
    if (before.length === this.tiles.length && before.some((t, i) => (t === 'pfuetze') !== (this.tiles[i] === 'pfuetze'))) { this.art = paint(b, this.chapter); this.upload(); }
    this.actors.clear(); for (const u of b.s.units) this.add(u);
  }
  private add(u: Unit) {
    const p = this.foot(u.c, u.r, u.size), a: Actor = {
      id: u.id, kind: u.kind, side: u.side, big: u.size === 2, boss: !!u.boss, x: p.x, y: p.y, h: p.h, z: 0, hp: u.hp, shownHp: u.hp, max: u.max, shield: u.shield, face: u.face, clip: 'idle', since: 0, phase: hash2(u.id, 7, 1) * 3, dx: 0, dy: 0, flash: 0, tint: C.white, squash: 0, alpha: 1, scale: 1, rot: 0,
      fx: Object.fromEntries(Object.keys(u.fx).map((f) => [f, true])), done: u.acted && u.side === 'hero', level: u.level, at: this.b.i(u.c, u.r), leaving: false, loot: u.loot, asleep: 0, stuck: u.kind === 'tacker' && u.n < 0,
    };
    this.actors.set(u.id, a); return a;
  }

  /* ------------------------------------------------------------- places */
  private ground(i: number) { return this.b.s.h[i] * LIFT + (this.tiles[i] === 'kissen' ? 3 : 0); }
  foot(c: number, r: number, size = 1) { return size === 2 ? { x: (c + 1) * TW, y: (r + 1.62) * TH, h: 0 } : { x: (c + 0.5) * TW, y: (r + 0.74) * TH, h: this.ground(this.b.i(Math.round(c), r)) }; }
  place(i: number) { return this.foot(i % this.b.s.cols, Math.floor(i / this.b.s.cols)); }
  /** Screen position in game pixels, of a tile's middle. */
  screen(i: number) { const c = i % this.b.s.cols, r = Math.floor(i / this.b.s.cols); return { x: (c + 0.5) * TW - this.r.camX, y: (r + 0.5) * TH - this.b.s.h[i] * LIFT - this.r.camY }; }
  /** Tile under a finger. The one in front wins. `figure` is the tile of a unit whose body is there. */
  pick(sx: number, sy: number): { tile: number | null; figure: number | null } {
    const x = sx + this.r.camX, y = sy + this.r.camY, { cols, rows } = this.b.s, c = Math.floor(x / TW);
    let tile: number | null = null;
    if (c >= 0 && c < cols) for (let r = rows - 1; r >= 0; r--) if (y >= r * TH - this.b.s.h[this.b.i(c, r)] * LIFT && y < (r + 1) * TH) { tile = this.b.i(c, r); break; }
    let figure: number | null = null, best = Infinity;
    for (const a of this.actors.values()) { const top = TALL[a.kind] ?? 27, w = a.big ? 24 : 11, d = Math.abs(x - a.x); if (d < w && y < a.y - a.h + 5 && y > a.y - a.h - top && d < best) { best = d; figure = a.at; } }
    return { tile, figure };
  }
  look(i: number) { const p = this.place(i); this.eye = { x: p.x, y: p.y }; }
  free() { this.eye = null; }

  /* ------------------------------------------------------------- effects */
  private burst(x: number, y: number, n: number, color: Rgb | Rgb[], speed = 40, size = 2, life = 0.5, g = 110, sheet?: string) {
    for (let i = 0; i < n && this.bits.length < 420; i++) { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.8); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - speed * 0.5, g, age: 0, life: life * (0.6 + Math.random() * 0.7), size: Math.random() < 0.35 ? size + 1 : size, color: Array.isArray(color[0]) ? (color as Rgb[])[i % color.length] : (color as Rgb), sheet, spin: sheet ? (Math.random() - 0.5) * 8 : 0 }); }
  }
  private ring(x: number, y: number, r: number, color: Rgb, life = 0.35, fill = 0) { this.waves.push({ x, y, r, age: 0, life, color, fill }); }
  say(x: number, y: number, text: string, color: Rgb, life = 0.9, scale = 1) { this.labels.push({ x, y, text, age: 0, life, color, scale }); }
  private tween(dur: number, step: (k: number) => void, end?: () => void, wait = 0) { this.tweens.push({ t: 0, dur, wait, step, end }); }
  private show(life: number, draw: (k: number) => void, o: { wait?: number; top?: boolean; end?(): void } = {}) { this.shows.push({ age: 0, life, wait: o.wait ?? 0, draw, top: o.top, end: o.end }); }
  private sprite(name: string, x: number, y: number, o: Parameters<Renderer['sprite']>[3] = {}, t = 0) { this.r.sprite(this.r.atlas.look(name, 'idle', t).frame, x, y, o); }
  private clip(a: Actor, c: Actor['clip']) { a.clip = c; a.since = 0; }
  cheer(id: number) { const a = this.actors.get(id); if (a) this.hop(a, 8, 0.3); }
  private hop(a: Actor, high: number, dur: number, wait = 0) { this.tween(dur, (k) => { a.z = Math.sin(k * Math.PI) * high; a.squash = k > 0.85 ? 0.12 : 0; }, () => { a.z = 0; a.squash = 0; }, wait); }

  /* ------------------------------------------------------------- playing */
  play(list: Ev[]) { this.queue.push(...list); list.length = 0; }
  get busy() { return this.queue.length > 0 || this.wait > 0 || this.hold > 0; }
  /** Plays the rest at once. */
  skip() { this.pace = 4; }
  private advance(dt: number) {
    const d = dt * this.pace;
    for (const w of [...this.tweens]) { if (w.wait > 0) { w.wait -= d; continue; } w.t += d; const k = clamp(w.t / w.dur); w.step(k); if (k >= 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.end?.(); } }
    this.hold = Math.max(0, this.hold - d);
    this.wait -= d;
    while (this.wait <= 0 && this.queue.length) this.wait += this.start(this.queue.shift()!);
    if (this.wait < 0) this.wait = 0;
  }
  private center(a: Actor) { return { x: a.x, y: a.y - a.h - a.z - (TALL[a.kind] ?? 26) / 2 }; }

  /** Begins one event and says how long the next one has to wait. */
  private start(e: Ev): number {
    const a = 'id' in e ? this.actors.get(e.id) : undefined;
    switch (e.t) {
      case 'walk': return a ? this.walk(a, e.path, !!e.sled) : 0;
      case 'act': return a ? this.act(a, e.skill, e.at, e.cells) : 0;
      case 'hurt': return a ? this.hurt(a, e.n, e.hp, e.how) : 0;
      case 'heal': if (!a) return 0; { a.hp = e.hp; const p = this.center(a); this.say(p.x, p.y - 12, `+${e.n}`, C.mint); this.burst(p.x, p.y, 7, C.mint, 30, 2, 0.7, -50, 'herzchen'); this.cue('heilen'); return 0.3; }
      case 'shield': if (!a) return 0; a.shield = e.n; a.flash = 0.6; a.tint = C.sky; { const p = this.center(a); this.ring(p.x, p.y, 20, C.sky, 0.4, 0.25); this.say(p.x, p.y - 12, `Polster ${e.n}`, C.sky); } this.cue('schild'); return 0.28;
      case 'slide': {
        if (!a) return 0;
        const p = this.place(e.to), x0 = a.x, y0 = a.y, h0 = a.h, far = Math.hypot(p.x - x0, p.y - y0), dir = this.b.dist(e.from, e.to) ? { x: Math.sign(p.x - x0), y: Math.sign(p.y - y0) } : { x: 0, y: 0 }, dur = 0.08 + far / 320;
        a.at = e.to; this.cue('rutsch'); if (far > 1) this.burst(x0, y0 - h0, 6, C.cream, 36, 2, 0.35);
        this.tween(dur, (k) => { const q = ease.out(k); a.x = lerp(x0, p.x, q); a.y = lerp(y0, p.y, q); a.h = lerp(h0, p.h, q); a.rot = -dir.x * Math.sin(k * Math.PI) * 0.35; }, () => { a.rot = 0; a.x = p.x; a.y = p.y; a.h = p.h; if (e.stop === 'bump') { this.shake = 3; this.burst(a.x + dir.x * 9, a.y - a.h - 9 + dir.y * 7, 6, C.butter, 55, 2, 0.3); } });
        if (e.stop === 'fall') { this.tween(0.5, (k) => { a.z = -k * k * 60; a.scale = 1 - k * 0.6; a.alpha = 1 - k; a.rot = k * 5; }, undefined, dur); this.cue('fallen'); return dur + 0.45; }
        return dur + 0.04;
      }
      case 'leap': {
        if (!a) return 0;
        const p = this.place(e.to), x0 = a.x, y0 = a.y, h0 = a.h; a.at = e.to; this.cue('sprung');
        this.tween(0.42, (k) => { a.x = lerp(x0, p.x, k); a.y = lerp(y0, p.y, k); a.h = lerp(h0, p.h, k); a.z = Math.sin(k * Math.PI) * 34; a.squash = -Math.sin(k * Math.PI) * 0.12; }, () => { a.z = 0; this.shake = 5; this.squash(a, 0.3); this.ring(p.x, p.y - p.h, 40, C.cream, 0.35, 0.25); this.burst(p.x, p.y - p.h, 14, C.cream, 70, 2, 0.4); this.cue('wumms'); });
        return 0.46;
      }
      case 'ko': return a ? this.ko(a) : 0;
      case 'spawn': {
        const n = this.add(e.unit), p = this.center(n); n.scale = 0;
        this.tween(0.32, (k) => { n.scale = ease.back(k); }, () => { n.scale = 1; });
        this.hop(n, 10, 0.32); this.burst(p.x, p.y + 6, 12, n.side === 'foe' ? [C.dust, C.dust2] : [C.gold, C.cream], 46, 3, 0.5); this.ring(n.x, n.y - n.h, 18, n.side === 'foe' ? C.dust2 : C.gold, 0.35); this.cue(n.side === 'foe' ? 'puff' : 'freude'); this.eyeOn(n);
        return 0.3;
      }
      case 'fx': {
        if (!a) return 0;
        const was = a.fx[e.fx]; a.fx[e.fx] = e.on; if (!e.on || was) return 0;
        const p = this.center(a), t: Record<Fx, [string, Rgb]> = { wurzel: ['Klebt fest!', C.cream], schlaf: ['Schläft ein', C.lilac], nass: ['Nass', C.water], mut: ['Mutig!', C.butter], schwach: ['Eingeschüchtert', C.lilac], flink: ['Flink!', C.mint], spott: ['Genervt!', C.coral] };
        this.say(p.x, p.y - 14, ...t[e.fx]); this.cue(e.fx === 'schlaf' ? 'schlaf' : e.fx === 'mut' || e.fx === 'flink' ? 'freude' : 'plopp'); return 0.22;
      }
      case 'omen': { const more = e.list.length > this.omens.length; this.omens = e.list; if (more) { this.cue('warnung'); return 0.35; } return 0; }
      case 'strike': return this.strike(e.omen);
      case 'topple': {
        const p = this.place(e.at), far = e.cells[e.cells.length - 1] ?? e.at, q = this.place(far), dx = Math.sign(q.x - p.x), dy = Math.sign(q.y - p.y); this.tiles[e.at] = 'boden'; this.cue('kippen');
        this.show(0.42, (k) => { const s = k * k; if (dx) this.sprite('turm', p.x + dx * s * 6, p.y - p.h, { rot: dx * s * (Math.PI / 2) }); else this.sprite('turm', p.x, p.y - p.h + dy * s * 14, { sy: Math.max(0.1, 1 - s * 0.9) * (dy < 0 ? 1 : 1) }); });
        this.tween(0.01, () => {}, () => { this.shake = 5; this.cue('wumms'); for (const i of e.cells) { const z = this.place(i); this.burst(z.x, z.y - z.h, 9, [C.coral, C.butter, C.blue, C.leaf], 60, 3, 0.6); this.ring(z.x, z.y - z.h, 16, C.cream, 0.3); } }, 0.4);
        return 0.46;
      }
      case 'tile': { this.tiles[e.at] = e.tile; if (e.tile === 'pfuetze') { puddle(this.art.floor, this.b, e.at); this.upload(); const p = this.place(e.at); this.burst(p.x, p.y, 7, C.water, 40, 2, 0.4); } if (e.at === this.captive && e.tile === 'boden') this.captive = null; return 0; }
      case 'pick': {
        this.items[e.at] = null; const p = this.place(e.at), t: Record<Item, string> = { keks: 'Keks!', knopf: '+1 Knopf', batterie: 'Batterie!', puzzle: 'Puzzleteil!' };
        this.show(0.6, (k) => this.sprite(e.item, p.x, p.y - p.h - 16 - ease.out(k) * 18, { alpha: clamp((1 - k) * 3) }), { top: true }); this.say(p.x, p.y - p.h - 30, t[e.item], C.gold); this.burst(p.x, p.y - p.h - 8, 10, C.gold, 44, 2, 0.6, 60); this.cue('fund'); return 0.25;
      }
      case 'drop': { this.items[e.at] = e.item; const p = this.place(e.at); this.ring(p.x, p.y - p.h, 14, C.gold); return 0.1; }
      case 'steal': { const p = this.place(e.at); if (a) a.loot = this.items[e.at] ?? undefined; this.items[e.at] = null; this.say(p.x, p.y - p.h - 26, 'Stibitzt!', C.coral, 1.2); this.cue('diebstahl'); return 0.4; }
      case 'round': this.omensPulse(); for (const o of this.actors.values()) if (o.side === 'hero' && e.phase === 'hero') o.done = !!o.fx.schlaf; this.onRound?.(e.n, e.phase); this.cue(e.phase === 'hero' ? 'runde' : 'gegner'); this.eye = null; return e.phase === 'hero' ? 0.35 : 0.5;
      case 'level': { if (!a) return 0; a.level = e.level; const u = this.b.unit(e.id); if (u) { a.max = u.max; a.hp = Math.min(u.max, a.hp + Math.round(u.max * 0.15)); } const p = this.center(a); this.say(p.x, p.y - 18, `Stufe ${e.level}!`, C.gold, 1.5); this.ring(p.x, p.y, 30, C.gold, 0.6, 0.3); this.burst(p.x, p.y, 18, C.gold, 70, 2, 0.9, 60, 'sternchen'); this.hop(a, 12, 0.4); this.cue('stufe'); return 0.65; }
      case 'xp': { if (a && e.n >= 10) { const p = this.center(a); this.tween(0.01, () => {}, () => this.say(p.x, p.y - 20, `+${e.n} EP`, C.lilac, 0.8), 0.15); } return 0; }
      case 'free': { const at = this.captive; this.captive = null; if (at !== null) { const p = this.place(at); this.tiles[at] = 'boden'; this.burst(p.x, p.y - 10, 26, [C.gold, C.cream, C.coral], 90, 3, 0.9); this.shake = 4; } this.cue('befreit'); return 0.1; }
      case 'again': { if (!a) return 0; a.done = false; const p = this.center(a); this.say(p.x, p.y - 14, 'Noch mal!', C.butter); this.ring(p.x, p.y, 22, C.butter, 0.4, 0.2); this.hop(a, 8, 0.28); this.cue('freude'); return 0.3; }
      case 'duo': { const w = this.actors.get(e.by); if (!a || !w) return 0; const p = this.center(a); this.hop(a, 7, 0.22); this.say(p.x, p.y - 14, 'Zu zweit!', C.pink, 1); for (const o of [a, w]) { const q = this.center(o); this.burst(q.x, q.y - 4, 5, C.pink, 34, 2, 0.8, -40, 'herzchen'); } this.cue('freude'); return 0.24; }
      case 'back': { if (!a) return 0; const p = this.place(e.at); Object.assign(a, { x: p.x, y: p.y, h: p.h, at: e.at, z: 0, scale: 1, rot: 0, alpha: 1 }); this.hop(a, 14, 0.35); this.burst(p.x, p.y - p.h, 8, C.cream, 40, 2, 0.4); this.cue('plopp'); return 0.3; }
      case 'jam': { if (!a) return 0; a.stuck = true; const p = this.center(a); this.say(p.x, p.y - 16, 'Klemmt!', C.gold, 1.5); this.shake = 4; this.cue('klemmt'); return 0.6; }
      case 'plug': { if (!a) return 0; const p = this.center(a); this.say(p.x, p.y - 26, 'Kein Strom!', C.gold, 1.8); this.burst(p.x, p.y, 24, [C.gold, C.white], 90, 2, 0.7); this.shake = 6; this.cue('stromweg'); return 0.8; }
      case 'eat': {
        const w = this.actors.get(e.prey); if (!a || !w) return 0;
        const x0 = w.x, y0 = w.y; w.leaving = true; this.cue('mampf');
        this.tween(0.35, (k) => { w.x = lerp(x0, a.x, k); w.y = lerp(y0, a.y, k); w.z = Math.sin(k * Math.PI) * 20 + k * 14; w.scale = 1 - k * 0.7; }, () => { this.actors.delete(w.id); this.squash(a, 0.25); });
        this.say(a.x, a.y - 60, 'Mampf!', C.pink, 1.1); return 0.4;
      }
      case 'gone': { if (!a) return 0; this.say(a.x, a.y - 36, 'Entwischt!', C.coral, 1.3); a.leaving = true; this.tween(0.5, (k) => { a.z = k * 40; a.alpha = 1 - k; }, () => this.actors.delete(a.id)); this.cue('diebstahl'); return 0.5; }
      case 'end': this.eye = null; if (e.won) { let n = 0; for (const o of this.actors.values()) if (o.side !== 'foe') for (let k = 0; k < 4; k++) this.hop(o, 12, 0.34, 0.12 * (n % 3) + k * 0.4), n++; const w = this.b.s.cols * TW, h = this.b.s.rows * TH; for (let k = 0; k < 5; k++) this.tween(0.01, () => {}, () => this.burst(w * (0.2 + 0.6 * Math.random()), h * (0.25 + 0.5 * Math.random()), 24, [C.gold, C.pink, C.teal, C.cream], 110, 3, 1.4, 90), k * 0.22); } return 1.1;
    }
  }
  onRound?: (n: number, phase: 'hero' | 'foe') => void;
  private omensPulse() { this.shake = Math.max(this.shake, 0); }
  private eyeOn(a: Actor) { this.eye = { x: a.x, y: a.y }; }
  private squash(a: Actor, n: number) { this.tween(0.24, (k) => { a.squash = n * (1 - k) * Math.cos(k * 7); }, () => { a.squash = 0; }); }

  private walk(a: Actor, path: number[], sled: boolean) {
    const each = sled ? (a.kind === 'zug' ? 0.32 : 0.075) : a.side === 'foe' ? 0.13 : 0.12, last = path[path.length - 1];
    this.eyeOn(a); if (!sled || a.kind === 'zug') this.clip(a, 'walk');
    path.slice(1).forEach((to, n) => {
      const from = this.place(path[n]), p = this.place(to), flies = FLOATS.has(a.kind), up = !flies && Math.abs(p.h - from.h) > 4;
      this.tween(each, (k) => { a.x = lerp(from.x, p.x, k); a.y = lerp(from.y, p.y, k); a.h = up ? lerp(from.h, p.h, ease.out(k)) : lerp(from.h, p.h, k); if (!sled) a.z = up ? Math.sin(k * Math.PI) * 9 : Math.abs(Math.sin(k * Math.PI)) * (flies ? 1 : 2.5); if (k < 0.5) a.face = DIRS.findIndex(([x, y]) => x === Math.sign(Math.round(p.x - from.x)) && y === Math.sign(Math.round(p.y - from.y))); this.eye = { x: a.x, y: a.y }; }, () => { a.z = 0; a.at = to; if (sled && a.kind !== 'zug') this.burst(a.x, a.y - a.h, 3, C.cream, 30, 2, 0.3); else if (n % 2 === 0) this.cue(this.tiles[to] === 'pfuetze' ? 'platsch-klein' : 'schritt'); if (to === last) { this.clip(a, 'idle'); a.x = p.x; a.y = p.y; a.h = p.h; } }, n * each);
    });
    if (a.kind === 'zug') this.cue('tuut');
    return (path.length - 1) * each + (sled ? 0.05 : 0.1);
  }

  private hurt(a: Actor, n: number, hp: number, how: 'hit' | 'bump' | 'fall' | 'spike' | 'block') {
    const p = this.center(a);
    if (how === 'block') { const u = this.b.unit(a.id); a.shield = u ? Math.min(a.shield, u.shield) : 0; a.flash = 0.7; a.tint = C.sky; this.ring(p.x, p.y, 18, C.sky, 0.3, 0.3); this.say(p.x, p.y - 12, 'Abgefangen', C.sky); this.cue('block'); return 0.2; }
    if (a.shield) a.shield = Math.min(a.shield, this.b.unit(a.id)?.shield ?? 0);
    a.hp = hp; a.flash = 1; a.tint = C.white; this.squash(a, 0.24);
    const hero = a.side !== 'foe', fluff = DUSTY.has(a.kind) ? [C.dust, C.dust2] : [C.white, C.cream];
    this.say(p.x + (Math.random() - 0.5) * 6, p.y - 12, how === 'bump' ? `Rums! ${n}` : how === 'spike' ? `Autsch! ${n}` : String(n), hero ? C.coral : C.butter, 0.95);
    this.burst(p.x, p.y, 4, fluff, 50, 3, 0.6); this.burst(p.x, p.y, 3, C.white, 42, 1, 0.8, 60, DUSTY.has(a.kind) ? 'staub' : 'watte');
    if (n / a.max > 0.3) this.shake = Math.max(this.shake, 4); this.shake = Math.max(this.shake, hero ? 3 : 2);
    this.cue(hero ? 'au' : how === 'bump' ? 'bump' : 'treffer');
    return 0.17;
  }
  private ko(a: Actor) {
    a.leaving = true; const p = this.center(a), hero = a.side !== 'foe'; this.shake = a.boss ? 9 : 4;
    if (hero) this.say(p.x, p.y - 16, `${nameOf(a.kind)} muss ausruhen`, C.coral, 1.7);
    this.tween(a.boss ? 0.9 : 0.32, (k) => { a.scale = a.boss ? 1 + Math.sin(k * 40) * 0.05 : 1 - k; a.alpha = 1 - k * k; a.rot = a.boss ? Math.sin(k * 50) * 0.06 : k * (a.id % 2 ? 1 : -1) * 1.2; a.z = a.boss ? 0 : Math.sin(k * Math.PI) * 14; if (a.boss && Math.random() < 0.5) this.burst(a.x + (Math.random() - 0.5) * 40, a.y - Math.random() * 40, 3, [C.gold, C.cream], 60, 3, 0.6); }, () => { this.actors.delete(a.id); const m = a.boss ? 60 : 16; this.burst(p.x, p.y, m, DUSTY.has(a.kind) ? [C.dust, C.dust2, C.white] : [C.cream, C.butter, C.white], a.boss ? 130 : 66, 3, a.boss ? 1.3 : 0.7); this.burst(p.x, p.y, a.boss ? 20 : 5, C.white, 60, 1, 1, 30, hero ? 'watte' : 'sternchen'); this.ring(p.x, p.y, a.boss ? 80 : 22, C.cream, 0.4, 0.2); });
    this.cue(hero ? 'ausruhen' : a.boss ? 'bossweg' : 'erledigt');
    return a.boss ? 1.1 : 0.36;
  }

  /* -------------------------------------------------------------- skills */
  private act(a: Actor, id: string, at: number, cells: number[]) {
    const k = SKILLS[id], u = this.b.unit(a.id), t = this.place(at), from = { x: a.x, y: a.y - a.h - 12 }, to = { x: t.x, y: t.y - t.h - 11 }, self = k.range[1] === 0, d = Math.hypot(t.x - a.x, t.y - a.y) || 1, nx = (t.x - a.x) / d, ny = (t.y - a.y) / d;
    if (!self && d > 2) a.face = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 0 : 2) : ny > 0 ? 1 : 3;
    if (a.side === 'hero') a.done = this.b.unit(a.id)?.acted ?? true;
    this.eye = { x: (a.x + t.x) / 2, y: (a.y + t.y) / 2 };
    if (k.cd || a.side === 'foe' && u && u.skills[0] !== id) this.say(a.x, a.y - a.h + 20, k.name, a.side === 'foe' ? C.coral : C.cream, 1.1);
    this.clip(a, 'hit'); this.tween(0.42, () => {}, () => { if (a.clip === 'hit') this.clip(a, 'idle'); });
    const hitAll = (c: Rgb | Rgb[], n = 7) => { for (const i of cells) { const p = this.place(i); this.burst(p.x, p.y - p.h - 6, n, c, 50, 2, 0.45); } };
    const later = (s: number, f: () => void) => this.tween(0.01, () => {}, f, s);
    switch (k.look) {
      case 'wurf': case 'faden': case 'netz': case 'papier': case 'blase': case 'staub': case 'stern': case 'strahl': {
        if (k.look === 'faden') {
          this.cue('faden'); const pull = !!k.pull, c = a.side === 'foe' ? C.tent2 : C.pink;
          this.show(pull ? 0.5 : 0.36, (q) => { const e = clamp(q * 3), x = lerp(from.x, to.x, e), y = lerp(from.y, to.y, e), n = Math.ceil(Math.hypot(x - from.x, y - from.y) / 2.5); for (let i = 0; i <= n; i++) { const s = i / Math.max(1, n); this.r.rect(lerp(from.x, x, s), lerp(from.y, y, s) + Math.sin(s * Math.PI) * 5 * (1 - e * 0.6), 2, 2, i % 3 ? c : C.white, 1); } if (a.kind === 'lotte') this.sprite('nadel', x, y, { rot: Math.atan2(to.y - from.y, to.x - from.x) + Math.PI, }); }, { top: true });
          later(0.14, () => hitAll(k.on === 'friend' ? C.mint : C.pink, 4)); return 0.17;
        }
        if (k.look === 'strahl') {
          this.cue('strom'); const ends = k.shape === 'line' ? cells.map((i) => this.place(i)) : [t], z = ends[ends.length - 1] ?? t;
          this.show(0.34, (q) => { for (let l = 0; l < 2; l++) { let x = from.x, y = from.y; const n = Math.max(3, Math.round(Math.hypot(z.x - from.x, z.y - z.h - 11 - from.y) / 9)); for (let i = 1; i <= n; i++) { const s = i / n, f = Math.floor(q * 9), jx = i === n ? 0 : (hash2(i, f, l) - 0.5) * 12, jy = i === n ? 0 : (hash2(i, f, l + 5) - 0.5) * 12, bx = lerp(from.x, z.x, s) + jx, by = lerp(from.y, z.y - z.h - 11, s) + jy, m = Math.ceil(Math.hypot(bx - x, by - y) / 1.6); for (let j = 0; j < m; j++) this.r.rect(lerp(x, bx, j / m), lerp(y, by, j / m), l ? 1 : 3, l ? 1 : 3, l ? C.white : C.gold, 1 - q * 0.6); x = bx; y = by; } } }, { top: true });
          hitAll([C.gold, C.white], 6); this.shake = 2; return 0.14;
        }
        if (k.look === 'stern' && k.shape === 'cross') {
          this.cue('sterne'); for (const [n, i] of cells.entries()) { const p = this.place(i); for (let s = 0; s < 2; s++) this.show(0.36, (q) => this.sprite('sternchen', p.x + (s ? 5 : -4) + (1 - q) * 34, p.y - p.h - 4 - (1 - q) * 90, { rot: q * 6 }), { top: true, wait: n * 0.05 + s * 0.1, end: () => { this.burst(p.x, p.y - p.h - 4, 5, [C.gold, C.white], 46, 2, 0.4); this.ring(p.x, p.y - p.h - 3, 12, C.gold, 0.25); } }); } return 0.42;
        }
        if (k.look === 'papier' && k.shape === 'square') { this.cue('schwarm'); for (let n = 0; n < 16; n++) { const i = cells[n % cells.length], p = this.place(i); this.show(0.4, (q) => this.sprite('flieger', lerp(from.x - 60 + n * 8, p.x, q), lerp(from.y - 70, p.y - p.h - 6, q * q), { flip: p.x < from.x, rot: 0.5 }), { top: true, wait: n * 0.025, end: () => this.burst(p.x, p.y - p.h - 6, 3, [C.pink, C.white], 40, 2, 0.35) }); } return 0.5; }
        if (k.look === 'blase' && (k.shape === 'wave' || k.shape === 'cross')) {
          this.cue('welle'); if (k.shape === 'cross') this.show(0.3, (q) => this.sprite('blase', lerp(from.x, to.x, q), lerp(from.y, to.y, q) - Math.sin(q * Math.PI) * 34, {}), { top: true });
          for (const i of cells) { const p = this.place(i), w = k.shape === 'wave' ? this.b.dist(a.at, i) * 0.07 : 0.28; later(w, () => { this.burst(p.x, p.y - p.h - 4, 12, [C.water, C.white, C.sky], 66, 2, 0.55); this.ring(p.x, p.y - p.h, 15, C.white, 0.3, 0.25); }); } return 0.34;
        }
        const sheet = k.look === 'wurf' ? (a.kind === 'tacker' ? 'heftklammer' : 'mine') : k.look === 'netz' ? 'netz' : k.look === 'papier' ? 'flieger' : k.look === 'stern' ? 'sternchen' : k.look === 'blase' ? (k.shield ? 'blase' : 'tropfen') : 'staub', n = k.look === 'staub' ? 6 : k.look === 'blase' && !k.shield ? 6 : 1, dur = 0.12 + d / 420, rot = Math.atan2(to.y - from.y, to.x - from.x);
        this.cue({ wurf: 'wurf', netz: 'wurf', papier: 'papier', stern: 'zauber', blase: k.shield ? 'blase' : 'spritz', staub: 'puff' }[k.look as string] ?? 'wurf');
        const aim = sheet === 'mine' || sheet === 'flieger' || sheet === 'heftklammer';
        for (let i = 0; i < n; i++) this.show(dur, (q) => { this.sprite(sheet, lerp(from.x, to.x, q) + (n > 1 ? Math.sin(i * 2.4) * 4 : 0), lerp(from.y, to.y, q) - Math.sin(q * Math.PI) * (sheet === 'staub' ? 8 : 10) + (n > 1 ? Math.cos(i * 3.1) * 4 : 0), { rot: aim ? rot + (sheet === 'mine' ? Math.PI : 0) : k.look === 'stern' ? q * 7 : 0 }); if (k.look === 'stern' && Math.random() < 0.7) this.burst(lerp(from.x, to.x, q), lerp(from.y, to.y, q), 1, C.gold, 10, 1, 0.4, 0); }, { top: true, wait: i * 0.025 });
        const c = k.look === 'blase' ? [C.water, C.white] : k.look === 'staub' ? [C.dust, C.dust2] : k.look === 'stern' ? [C.gold, C.lilac] : [C.cream, C.pink];
        later(dur + n * 0.02, () => this.burst(to.x, to.y, 9, c, 50, 2, 0.45)); return dur + n * 0.02;
      }
      case 'ring': {
        const self2 = { x: a.x, y: a.y - a.h - 4 }, rad = ((k.radius ?? 1) + 0.6) * TW, c = k.heal || k.id === 'aufziehen' ? C.mint : k.kind === 'strom' ? C.gold : k.id === 'gutenacht' ? C.lilac : k.shield ? C.sky : C.cream;
        this.cue(k.id === 'gebruell' ? 'gebruell' : k.id === 'gutenacht' ? 'schlaf' : k.heal ? 'heilen' : k.id === 'magnet' ? 'strom' : k.id === 'aufziehen' ? 'aufziehen' : k.id === 'schwanz' ? 'wusch' : 'sprung');
        if (k.id === 'plumps') { this.hop(a, 26, 0.34); later(0.34, () => { this.shake = 6; this.cue('wumms'); this.ring(self2.x, self2.y, rad, C.cream, 0.35, 0.3); this.burst(self2.x, self2.y, 18, C.cream, 90, 3, 0.4); }); return 0.38; }
        if (k.id === 'schwanz') { const f0 = a.face; this.tween(0.3, (q) => { a.face = Math.floor(f0 + q * 4) % 4; }, () => { a.face = f0; }); }
        if (k.extra === 'leap') return 0.05;
        for (const s of [0.6, 1]) this.ring(self2.x, self2.y, rad * s, c, 0.4 + s * 0.12, 0.16); if (k.id === 'gebruell') this.shake = 6;
        later(0.12, () => hitAll(c, 4)); return 0.24;
      }
      default: {
        if (k.extra === 'dash' || k.extra === 'through') { this.cue('galopp'); return 0.1; }
        const far = 11; this.cue('wusch'); this.tween(0.3, (q) => { const e = q < 0.4 ? -Math.sin((q / 0.4) * Math.PI) * 0.25 + (q / 0.4) ** 3 : 1 - (q - 0.4) / 0.6; a.dx = nx * far * e; a.dy = ny * far * e; }, () => { a.dx = a.dy = 0; });
        later(0.13, () => { const x = to.x - nx * 4, y = to.y - ny * 4; for (let s = -1; s < 2; s++) this.show(0.16, (q) => { for (let i = 0; i < 9; i++) { const l = (i / 8 - 0.5) * 18, w = clamp(1 - Math.abs(i / 8 - q) * 2.4); if (w > 0) this.r.rect(x + (-ny * l) + nx * (s * 5 + Math.cos(l / 6) * 3), y + nx * l + ny * (s * 5) + (Math.abs(ny) < 0.5 ? 0 : 0), 2, 2, C.white, w); } }, { top: true }); }); return 0.15;
      }
    }
  }

  private strike(o: Omen) {
    const { r } = this, p = this.place(o.from), by = this.actors.get(o.by); if (by && !by.big) this.eyeOn(by); else this.eye = { x: p.x, y: p.y };
    const each = (f: (x: number, y: number, n: number, i: number) => void) => o.cells.forEach((i, n) => { const q = this.place(i); f(q.x, q.y - q.h, n, i); }), later = (s: number, f: () => void) => this.tween(0.01, () => {}, f, s);
    switch (o.kind) {
      case 'pfote': { this.cue('katze'); this.show(0.75, (k) => { const down = k < 0.35 ? (k / 0.35) ** 3 : k < 0.6 ? 1 : 1 - ((k - 0.6) / 0.4) ** 3; this.r.disc(p.x, p.y, 34 * down, 22 * down, C.shade, 0.35 * down); this.sprite('pfote', p.x, p.y + 12 - (1 - down) * 260); }, { top: true }); later(0.26, () => { this.shake = 10; this.cue('wumms'); this.ring(p.x, p.y, 50, C.cream, 0.4, 0.3); this.burst(p.x, p.y, 26, [C.cream, C.butter], 110, 3, 0.6); }); return 0.34; }
      case 'klingel': { this.cue('klingel'); if (by) this.tween(0.5, (k) => { by.rot = Math.sin(k * 60) * 0.14; }, () => { by.rot = 0; }); for (let n = 0; n < 4; n++) later(n * 0.09, () => { this.ring(p.x, p.y - 12, 30 + n * 16, C.butter, 0.4, 0.12); this.burst(p.x, p.y - 20, 3, C.white, 90, 1, 0.7, 0, 'note'); }); this.shake = 8; return 0.4; }
      case 'staub': each((x, y, n) => later(n * 0.02, () => this.burst(x, y - 4, 6, [C.dust, C.dust2], 46, 3, 0.7, 20))); this.ring(p.x, p.y, 46, C.dust2, 0.4, 0.3); this.cue('puff'); this.shake = 5; return 0.26;
      case 'arm': {
        const a = this.place(o.cells[0]), z = this.place(o.cells[o.cells.length - 1]), n = Math.ceil(Math.hypot(z.x - a.x, z.y - a.y) / 5); this.cue('welle');
        this.show(0.6, (k) => { const grow = clamp(k * 4), fade = clamp((1 - k) * 4); for (let i = 0; i <= n * grow; i++) { const s = i / n, x = lerp(a.x, z.x, s), y = lerp(a.y, z.y, s) - 6 - Math.abs(Math.sin(s * 3 + k * 5)) * 9 * (1 - k * 0.6), w = 12 - s * 7; r.disc(x, y + 4, w, w * 0.8, C.violet, fade); r.disc(x, y, w, w * 0.8, C.tent, fade); if (i % 2 === 0) r.disc(x, y + 3, 2.4 - s, 2 - s * 0.8, C.tent2, fade); } }, { top: true });
        each((x, y, m) => later(0.05 + m * 0.012, () => this.burst(x, y, 4, [C.water, C.white], 60, 2, 0.5))); later(0.15, () => { this.shake = 7; this.cue('wumms'); }); return 0.24;
      }
      case 'sturm': this.cue('sturm'); each((x, y, n) => later(n * 0.02, () => this.burst(x, y, 4, C.cream, 50, 2, 0.4))); this.shake = 6; return 0.14;
      case 'sog': { this.cue('sog'); const c = by ? { x: by.x + 14, y: by.y - 6 } : p; for (let n = 0; n < 34; n++) { const i = o.cells[n % o.cells.length], q = this.place(i), x0 = q.x + Math.sin(n * 7) * 10, y0 = q.y - q.h + Math.cos(n * 5) * 8; this.show(0.45, (k) => { const s = k * k; r.disc(lerp(x0, c.x, s), lerp(y0, c.y, s), 2.5 - k, 2 - k * 0.8, n % 2 ? C.dust2 : C.white, 0.9); }, { top: true, wait: (n % 8) * 0.03 }); } if (by) this.tween(0.6, (k) => { by.squash = Math.sin(k * 40) * 0.05; }, () => { by.squash = 0; }); this.shake = 6; return 0.5; }
    }
  }

  /* -------------------------------------------------------------- picture */
  private camera(look: Look, dt: number) {
    const { r } = this, { inset } = look, W = this.b.s.cols * TW, H = this.b.s.rows * TH, fw = r.width - inset.left - inset.right, fh = r.height - inset.top - inset.bottom;
    // Raised books and figures in the first row need some room above.
    const top = -16, h = H - top, sx = Math.max(0, (W - fw) / 2 + 2), sy = Math.max(0, (h - fh) / 2 + 2);
    this.pan.x = clamp(this.pan.x, -sx, sx); this.pan.y = clamp(this.pan.y, -sy, sy);
    const eye = this.eye ?? (look.focus !== null ? this.place(look.focus) : null);
    if (eye) { const mx = Math.min(50, fw / 2 - 1), my = Math.min(62, fh / 2 - 1), cx = W / 2 + this.pan.x, cy = top + h / 2 + this.pan.y; this.pan.x = clamp(clamp(cx, eye.x - fw / 2 + mx, eye.x + fw / 2 - mx) - W / 2, -sx, sx); this.pan.y = clamp(clamp(cy, eye.y - fh / 2 + my, eye.y + fh / 2 - my) - top - h / 2, -sy, sy); }
    const cx = W / 2 + this.pan.x + (inset.right - inset.left) / 2, cy = top + h / 2 + this.pan.y + (inset.bottom - inset.top) / 2;
    if (this.snap) { this.camX = cx; this.camY = cy; this.snap = false; } else { this.camX = damp(this.camX, cx, 9, dt); this.camY = damp(this.camY, cy, 9, dt); }
  }

  draw(dt: number, look: Look) {
    const { r, b } = this, { cols, rows, h } = b.s, at = r.atlas, mood = MOOD[this.chapter], t = (this.time += dt), still = calm.matches;
    this.advance(dt);
    if (!b) { r.begin(0, 0); r.end({ ambient: mood.ambient }); return; }
    this.camera(look, dt);
    this.shake = Math.max(0, this.shake - dt * 16); const sh = still ? 0 : this.shake;
    r.begin(this.camX - r.width / 2 + Math.sin(t * 71) * sh * 0.5, this.camY - r.height / 2 + Math.cos(t * 83) * sh * 0.5);
    r.image('floor', 0, 0, this.art.floor.w, this.art.floor.h, -PAD * TW, -PAD * TH);

    const beat = Math.floor(t * 2.6) % 2, mark = (m: Mark, i: number, o: { alpha?: number; step?: number } = {}) => r.image('marks', MARKS.indexOf(m) * TW, (o.step ?? beat) * TH, TW, TH, (i % cols) * TW, Math.floor(i / cols) * TH - h[i] * LIFT, { alpha: o.alpha ?? 1 });
    const edge = (n: number, i: number) => r.image('marks', n * TW, 2 * TH, TW, TH, (i % cols) * TW, Math.floor(i / cols) * TH - h[i] * LIFT, {});
    const danger = new Set<number>(), paw = new Set<number>(); for (const o of this.omens) for (const i of o.cells) (o.kind === 'pfote' ? paw : danger).add(i);
    const byRow: Actor[][] = Array.from({ length: rows + 1 }, () => []);
    for (const a of this.actors.values()) byRow[clamp(Math.floor((a.y - 1) / TH), 0, rows)].push(a);
    const under = this.shows.filter((s) => !s.top && s.wait <= 0);

    for (let row = 0; row <= rows; row++) {
      if (row < rows) {
        for (let c = 0; c < cols; c++) { const i = b.i(c, row), n = h[i]; if (!n) continue; const p = blockAt(c, row); r.rect((c + 0.5) * TW, (row + 1) * TH + 1, TW, 3, C.shade, 0.28); r.image('blocks', p.u, p.v, TW, TH + n * LIFT, c * TW, row * TH - n * LIFT); }
        for (let c = 0; c < cols; c++) {
          const i = b.i(c, row), tile = this.tiles[i];
          if (tile === 'leer') continue;
          if (look.soon.includes(i)) mark('neu', i, { alpha: 0.9 });
          if (look.walk?.has(i)) { mark('weg', i, { step: 0 }); const w = look.walk; if (!row || !w.has(i - cols)) edge(0, i); if (row === rows - 1 || !w.has(i + cols)) edge(1, i); if (!c || !w.has(i - 1)) edge(2, i); if (c === cols - 1 || !w.has(i + 1)) edge(3, i); }
          if (look.threat?.has(i)) mark('droht', i);
          if (paw.has(i)) mark('pfote', i, { alpha: 0.75 + Math.sin(t * 5) * 0.2 }); if (danger.has(i)) mark('gefahr', i, { alpha: 0.8 + Math.sin(t * 5) * 0.2 });
          if (look.area.includes(i)) mark(look.good ? 'hilfe' : 'flaeche', i); else if (look.targets.includes(i)) mark(look.good ? 'hilfe' : 'ziel', i, { alpha: look.area.length ? 0.45 : 1 });
          if (look.hint === i) mark('wahl', i);
          if (look.cursor === i || (look.ghost ?? look.pick) === i) mark('wahl', i);
        }
        if (look.path.length > 1) for (const [n, i] of look.path.entries()) if (Math.floor(i / cols) === row && n) { const p = this.place(i), q = this.place(look.path[n - 1]); for (let k = 0; k < 3; k++) { const s = (k + (t * 2) % 1) / 3; r.disc(lerp(q.x, p.x, s), lerp(q.y - q.h, p.y - p.h, s) - 3, 1.8, 1.5, C.white, 0.95); } }
      }
      const list: { y: number; d: () => void }[] = [];
      if (row < rows) for (let c = 0; c < cols; c++) this.prop(b.i(c, row), c, row, t, list);
      for (const a of byRow[row]) list.push({ y: a.y + (a.big ? 6 : 0.5), d: () => this.actor(a, t, look) });
      list.sort((p, q) => p.y - q.y); for (const d of list) d.d();
    }
    for (const s of under) s.draw(clamp(s.age / s.life));
    if (look.ghost !== null && look.pick !== null && look.ghost !== look.pick) {
      const a = [...this.actors.values()].find((x) => x.at === look.pick), p = this.place(look.ghost);
      if (a) { const f = at.look(a.kind, 'idle', t, (a.face * Math.PI) / 2); r.onTop(() => r.sprite(f.frame, p.x, p.y - p.h, { flip: f.flip, alpha: 0.72 + Math.sin(t * 6) * 0.12 })); }
    }
    r.onTop(() => { for (const a of this.actors.values()) this.badge(a, t, look); });
    this.effects(dt, look);
    this.lights(mood, t, still);
    r.end({ ambient: mood.ambient, haze: mood.haze, vignette: mood.vignette, clear: mood.clear });
  }

  private prop(i: number, c: number, row: number, t: number, list: { y: number; d: () => void }[]) {
    const { r } = this, tile = this.tiles[i], x = (c + 0.5) * TW, y0 = (row + 0.62) * TH, y = y0 - this.b.s.h[i] * LIFT, v = 1 + Math.floor(hash2(c, row, 77) * 3), still = (name: string, dy: number, z: number) => list.push({ y: y0 + z, d: () => this.sprite(name, x, y + dy) });
    if (i === this.captive) { r.disc(x, y + 3, 11, 5, C.shade, 0.3); list.push({ y: y0 + 3, d: () => this.sprite('kiste', x, y + 4, { rot: Math.sin(t * 9) * (Math.sin(t * 1.7) > 0.4 ? 0.06 : 0) }, t) }); return; }
    if (tile === 'wand') { r.disc(x, y + 3, 12, 6, C.shade, 0.3); still(`${this.chapter}-${v}`, 4, 3); }
    else if (tile === 'turm') { r.disc(x, y + 4, 8, 4, C.shade, 0.3); list.push({ y: y0 + 3, d: () => this.sprite('turm', x, y + 5, { rot: Math.sin(t * 1.6 + c) * 0.035 }) }); }
    else if (tile === 'kissen') this.sprite(`kissen-${v}`, x, y + 5);
    else if (tile === 'spitz') this.sprite('spitz', x, y + 5);
    else if (tile === 'schalter') this.sprite('stoepsel', x, y + 2);
    const it = this.items[i];
    if (it) { r.disc(x, y + 3, 5, 2.5, C.shade, 0.3); list.push({ y: y0 + 1, d: () => this.sprite(it, x, y + 2 + Math.sin(t * 2.4 + c) * 1.5, {}, t) }); r.light(x, y - 5, 22, C.gold, 0.5, 0.7); if (hash2(Math.floor(t * 3), i, 4) > 0.8) { const k = (t * 3) % 1; r.onTop(() => this.sprite('funkel', x + (hash2(Math.floor(t * 3), i, 5) - 0.5) * 14, y - 6 + (hash2(Math.floor(t * 3), i, 6) - 0.5) * 12, { sx: Math.sin(k * Math.PI), sy: Math.sin(k * Math.PI) })); } }
  }

  private actor(a: Actor, t: number, look: Look) {
    const { r } = this, still = a.fx.schlaf || a.stuck, f = r.atlas.look(a.kind, a.clip, a.clip === 'idle' ? (still ? 0 : t + a.phase) : a.since, a.big || a.kind === 'stecker' || a.kind === 'spieluhr' ? undefined : (a.face * Math.PI) / 2), hover = FLOATS.has(a.kind), x = a.x + a.dx, y = a.y + a.dy - a.h, planned = look.pick === a.at && look.ghost !== null && look.ghost !== look.pick;
    r.disc(x, y + 1, (a.big ? 24 : hover ? 7 : 9) * a.scale, (a.big ? 10 : hover ? 3 : 4) * a.scale, C.shade, 0.34 * a.alpha * (a.z > 0 ? 0.7 : 1));
    if (a.fx.wurzel) this.sprite('netz', x, y + 3);
    const breath = still ? Math.sin(t * 2) * 0.04 : 0, s = a.squash + breath, dim = a.done && a.side === 'hero' && !a.leaving, tint: Rgb = a.flash > 0 ? a.tint : dim ? [0.66, 0.66, 0.8] : a.fx.nass ? [0.82, 0.93, 1.1] : C.white;
    r.sprite(f.frame, x, y - a.z + 1, { flip: f.flip, sx: a.scale * (1 + s), sy: a.scale * (1 - s), rot: a.rot + (still && !a.big ? 0.12 : 0), alpha: a.alpha * (planned ? 0.4 : 1), tint, flash: a.flash > 0 ? Math.min(0.85, a.flash) : 0, glow: a.kind === 'luna' ? 0.5 : 0 });
    if (a.loot) { const it = a.loot; r.onTop(() => this.sprite(it, x, y - a.z - 24, {}, t)); }
    if (a.shield > 0) r.onTop(() => { r.ring(x, y - a.z - 12, 15, 15, C.sky, 0.5 + Math.sin(t * 3) * 0.1, 2); r.disc(x, y - a.z - 12, 14, 14, C.sky, 0.1); r.disc(x - 6, y - a.z - 18, 2, 2, C.white, 0.7); });
    if (a.kind === 'luna') r.light(a.x, y - 14, 74, rgb('#ffe08a'), 0.95, 0.6); else if (a.side === 'hero' && !dim) r.light(a.x, y - 8, 30, C.butter, 0.42, 0.7);
    if (a.kind === 'spieluhr') { r.light(a.x, y - 8, 60, C.pink, 0.8, 0.6); if (hash2(Math.floor(t * 2), 3, 1) > 0.5 && Math.random() < 0.03) this.burst(a.x, y - 22, 1, C.white, 14, 1, 1.4, -14, 'note'); }
  }

  /** Watte bar and little signs above a figure. */
  private badge(a: Actor, t: number, look: Look) {
    if (a.leaving || a.scale < 0.5) return;
    const { r } = this, g = look.ghost !== null && look.pick === a.at ? this.place(look.ghost) : null, x = Math.round(g ? g.x : a.x + a.dx), top = (g ? g.y - g.h : a.y + a.dy - a.h - a.z) - (TALL[a.kind] ?? 27), w = a.big ? 34 : a.boss ? 26 : 18, y = Math.round(top - 3), f = look.forecast?.get(a.id), px = (v: number) => clamp(Math.round((v / a.max) * w), v > 0 ? 1 : 0, w);
    a.shownHp = Math.abs(a.shownHp - a.hp) < 0.3 ? a.hp : damp(a.shownHp, a.hp, 7, 1 / 60);
    if (a.kind !== 'stecker' || a.hp < a.max || f) {
      r.rect(x, y, w + 2, 5, C.ink, 0.92); r.rect(x - w / 2 + px(a.shownHp) / 2, y, px(a.shownHp), 3, C.white, 0.9);
      const c = a.side === 'foe' ? (a.boss ? C.red : C.coral) : a.side === 'ally' ? C.pink : a.hp / a.max < 0.35 ? C.gold : C.leaf; r.rect(x - w / 2 + px(a.hp) / 2, y, px(a.hp), 3, c, 1); r.rect(x - w / 2 + px(a.hp) / 2, y - 1, px(a.hp), 1, C.white, 0.35);
      if (f) { const now = px(a.hp), then = px(f.hp), lo = Math.min(now, then), d = Math.abs(now - then); if (d) r.rect(x - w / 2 + lo + d / 2, y, d, 3, f.hp < a.hp ? C.white : C.mint, 0.55 + Math.sin(t * 9) * 0.4); }
    }
    if (f) { const d = f.hp - a.hp, out = f.hp <= 0; if (d || out) r.text(out ? (a.side === 'foe' ? 'Weg!' : 'K. o.!') : d > 0 ? `+${d}` : String(d), x, y - 9 + Math.sin(t * 5) * 1, { color: d > 0 ? C.mint : a.side === 'foe' ? C.butter : C.coral }); if (f.to !== null) { const p = this.place(f.to); r.ring(p.x, p.y - p.h - 1, 9, 5, C.white, 0.6 + Math.sin(t * 6) * 0.3, 2); const q = { x: a.x, y: a.y - a.h - 2 }; for (let k = 0; k < 4; k++) { const s = (k + (t * 3) % 1) / 4; r.rect(lerp(q.x, p.x, s), lerp(q.y, p.y - p.h - 1, s), 2, 2, C.white, 0.9); } } return; }
    if (look.count && a.side === 'foe') r.text(String(Math.round(a.shownHp)), x, y - 8, { color: look.targets.includes(a.at) && !look.good ? C.butter : C.white });
    else if (!look.good && !look.area.length && look.targets.includes(a.at) && a.side !== 'hero') { const q = y - 7 - Math.abs(Math.sin(t * 4)) * 3; for (let k = 0; k < 7; k++) r.rect(x, q - k, Math.min(3 + k * 2, 11), 1, C.ink, 1); for (let k = 0; k < 5; k++) r.rect(x, q - 1 - k, 1 + k * 2, 1, k > 3 ? C.cream : C.red, 1); }
    if (a.fx.schlaf || a.stuck) for (let k = 0; k < 2; k++) { const s = (t * 0.6 + k * 0.5) % 1; if (a.stuck) this.sprite('sternchen', x + Math.cos(t * 4 + k * 3) * 11, top + Math.sin(t * 4 + k * 3) * 3); else this.sprite('zzz', x + 6 + s * 8, top - s * 14, { alpha: Math.sin(s * Math.PI), sx: 0.6 + s * 0.4, sy: 0.6 + s * 0.4 }); }
    let n = 0; const sign = (d: (sx: number, sy: number) => void) => { d(x + w / 2 + 5 + n * 7, y); n++; };
    const arrow = (sx: number, sy: number, up: boolean, c: Rgb) => { for (let k = 0; k < 3; k++) r.rect(sx, sy + (up ? k - 2 : 2 - k), 1 + k * 2, 1, c, 1); r.rect(sx, sy + (up ? 2 : -2), 1, 3, c, 1); };
    if (a.fx.mut) sign((sx, sy) => { r.rect(sx, sy, 7, 8, C.ink, 0.85); arrow(sx, sy - 1, true, C.gold); }); if (a.fx.schwach) sign((sx, sy) => { r.rect(sx, sy, 7, 8, C.ink, 0.85); arrow(sx, sy + 1, false, C.lilac); }); if (a.fx.spott) sign((sx, sy) => r.text('!', sx, sy - 1, { color: C.coral })); if (a.fx.nass) sign((sx, sy) => this.sprite('tropfen', sx, sy + 1));
    if (a.boss && this.omens.some((o) => o.by === a.id)) r.text('!', x, y - 10 - Math.abs(Math.sin(t * 5)) * 3, { color: C.red, scale: 2 });
  }

  private effects(dt: number, look: Look) {
    const { r } = this, d = dt * Math.max(1, this.pace * 0.7);
    r.onTop(() => {
      for (const w of this.waves) { w.age += d; const k = clamp(w.age / w.life), q = ease.out(k) * w.r; if (w.fill) r.disc(w.x, w.y, q, q * 0.72, w.color, w.fill * (1 - k)); r.ring(w.x, w.y, q, q * 0.72, w.color, 1 - k, 2); }
      for (const s of this.shows) { if (s.wait > 0) { s.wait -= d; continue; } s.age += d; if (s.top && s.age < s.life) s.draw(s.age / s.life); }
      for (const p of this.bits) { p.age += d; p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; p.vx *= 1 - 1.6 * d; const k = p.age / p.life; if (p.sheet) this.sprite(p.sheet, p.x, p.y, { alpha: clamp((1 - k) * 2.5), rot: (p.spin ?? 0) * p.age * 0.4 }); else { const s = k > 0.6 ? Math.max(1, p.size - 1) : p.size; r.rect(p.x, p.y, s, s, p.color, clamp((1 - k) * 3)); } }
      if (look.hint !== null && !this.busy) { const p = this.place(look.hint), w = this.b.unitAt(look.hint), y = p.y - p.h - (w ? (TALL[w.kind] ?? 27) + (look.count && w.side === 'foe' ? 20 : 8) : 6) - Math.abs(Math.sin(this.time * 4)) * 5; for (let k = 0; k < 9; k++) r.rect(p.x, y - k, Math.min(3 + k * 2, 17), 1, C.ink, 1); r.rect(p.x, y - 12, 9, 8, C.ink, 1); for (let k = 0; k < 7; k++) r.rect(p.x, y - 1 - k, 1 + k * 2, 1, C.butter, 1); r.rect(p.x, y - 12, 7, 8, C.butter, 1); }
      for (const l of this.labels) { l.age += d; const k = l.age / l.life, pop = l.age < 0.12 ? l.age / 0.12 : 1, w = r.measure(l.text) / 2 + 3, x = clamp(l.x, r.camX + w, r.camX + r.width - w); r.text(l.text, x, l.y - ease.out(clamp(k)) * 15 + (1 - pop) * 6, { color: l.color, alpha: clamp((1 - k) * 4), scale: l.scale }); }
    });
    for (const s of this.shows) if (s.age >= s.life) s.end?.();
    this.shows = this.shows.filter((s) => s.age < s.life); this.waves = this.waves.filter((w) => w.age < w.life); this.bits = this.bits.filter((p) => p.age < p.life); this.labels = this.labels.filter((l) => l.age < l.life);
    for (const a of this.actors.values()) { a.since += d; a.flash = Math.max(0, a.flash - d * 5); }
  }

  private lights(mood: (typeof MOOD)[ChapterId], t: number, still: boolean) {
    const { r, b } = this, W = b.s.cols * TW, H = b.s.rows * TH;
    r.light(W * 0.5, H * 0.5, Math.max(W, H) * 0.72, mood.lamp, 0.5 + (still ? 0 : Math.sin(t * 0.9) * 0.02), 1.1);
    if (this.chapter === 'zimmer' || this.chapter === 'dach') r.light(W * 0.86, H * 0.12, 110, rgb('#a9c4ff'), 0.5, 0.8);
    if (this.chapter === 'tisch') r.light(W * 0.24, H * 0.2, 130, rgb('#ffd27a'), 0.7, 0.8);
    this.tiles.forEach((k, i) => { if (k === 'ziel') r.light((i % b.s.cols + 0.5) * TW, (Math.floor(i / b.s.cols) + 0.4) * TH, 34, C.gold, 0.5 + Math.sin(t * 3) * 0.12, 0.6); });
    for (const o of this.omens) { const p = this.place(o.from); r.light(p.x, p.y, 56, C.red, 0.35 + Math.sin(t * 5) * 0.12, 0.7); }
    if (!still) r.onTop(() => { for (const m of this.motes) { const x = ((m.x * 400 + Math.sin(t * 0.3 + m.y * 9) * 20 + t * (3 + m.v * 4)) % (r.width + 20)) - 10, y = ((m.y * 700 + t * (this.chapter === 'bad' ? -9 : 5) * (0.5 + m.v) + 7000) % (r.height + 20)) - 10, a = 0.16 + Math.sin(t * 1.4 + m.v * 20) * 0.13; if (this.chapter === 'bad' && m.v > 0.55) { r.ring(x + r.camX, y + r.camY, 3 + m.v * 2, 3 + m.v * 2, mood.mote, a + 0.1, 1); } else r.rectAt(x, y, m.v > 0.7 ? 2 : 1, m.v > 0.7 ? 2 : 1, mood.mote, a + 0.1); } });
  }
}
