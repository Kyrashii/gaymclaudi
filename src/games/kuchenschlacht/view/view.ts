import { Renderer, TAU, clamp, damp, ease, hash2, lerp, rgb, type Rgb } from '@kit';
import type { CakeId } from '../orden';
import { inside, mid } from '../sim/board';
import { COLS, GUESTS, ROWS, SPELLS, TILE, type GuestId, type TowerId } from '../sim/data';
import { COOKS, NAP } from '../sim/koch';
import type { WorldId } from '../sim/maps';
import { BELT, DUCKS, LEVER, REVERSE, type Guest, type Shot, type SimEvent, type Tower, type World } from '../sim/world';
import { HIGH, WIDE, makeGround } from './ground';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; age: number; life: number; size: number; color: Rgb; heart?: boolean }
interface Label { x: number; y: number; z: number; text: string; age: number; color: Rgb; life: number }
interface Wave { x: number; y: number; r: number; age: number; life: number; color: Rgb; fill: number }
interface Leaving { x: number; y: number; z: number; kind: GuestId; heading: number; age: number; coins: number; boss: boolean }

export const MOOD: Record<WorldId, { ambient: Rgb; haze: Rgb; vignette: number; night: boolean }> = {
  wiese: { ambient: [1, 1, 0.97], haze: [0.02, 0.015, 0], vignette: 0.1, night: false },
  strand: { ambient: [1.02, 1, 0.95], haze: [0.02, 0.015, 0], vignette: 0.1, night: false },
  fest: { ambient: [0.66, 0.62, 0.92], haze: [0.06, 0.035, 0.01], vignette: 0.3, night: true },
  stube: { ambient: [0.9, 0.8, 0.86], haze: [0.05, 0.025, 0.01], vignette: 0.24, night: true },
  winter: { ambient: [0.92, 0.94, 1.02], haze: [0.02, 0.015, 0.01], vignette: 0.14, night: false },
};
export const C = {
  white: rgb('#ffffff'), cream: rgb('#fff6e4'), gold: rgb('#ffd05a'), ink: rgb('#4a2138'), red: rgb('#ef4f6a'), pink: rgb('#ff9fc0'), sky: rgb('#aee4ff'), leaf: rgb('#8fd873'), honey: rgb('#ffbe35'), honey2: rgb('#ffe28a'), caramel: rgb('#e07a2a'), caramel2: rgb('#ffb45a'), floss: rgb('#ffb3dc'), floss2: rgb('#ffe0f2'),
  tea: rgb('#e8a24a'), tea2: rgb('#ffe2a8'), cocoa: rgb('#8a5038'), cocoa2: rgb('#d9a578'), pepper: rgb('#6b4a44'), chili: rgb('#ff6a3a'), lilac: rgb('#c9b0f5'), dirt: rgb('#a5714c'), smoke: rgb('#6a5f86'), glass: rgb('#c8f0ff'), coffee: rgb('#b9764a'), cherry: rgb('#e23a52'), crumb: rgb('#e8b56a'), shade: rgb('#2f1f3a'),
};
export const PROPS: Record<WorldId, { tall: string[]; low: string[]; rock: string; edge: string[] }> = {
  wiese: { tall: ['apfelbaum', 'birke', 'fliederbaum'], low: ['picknickkorb'], rock: 'maulwurfshuegel', edge: ['apfelbaum', 'birke'] },
  strand: { tall: ['palme', 'palme', 'sonnenschirm'], low: ['sandburg'], rock: 'strandeimer', edge: ['palme', 'sonnenschirm'] },
  fest: { tall: ['laternenbaum', 'lampion', 'laternenbaum'], low: ['kuerbis'], rock: 'maulwurfshuegel', edge: ['laternenbaum', 'lampion'] },
  winter: { tall: ['zuckertanne', 'lolli-a', 'lolli-b'], low: ['lebkuchenhaus'], rock: 'schneehaufen', edge: ['zuckertanne', 'zuckertanne', 'lolli-a'] },
  stube: { tall: ['ofen', 'milchflasche', 'keksstapel'], low: ['mehlsack', 'teigschuessel'], rock: 'mehlhaufen', edge: ['ofen', 'mehlsack', 'milchflasche', 'teigschuessel', 'keksstapel'] },
};
export const TALL = new Set(['apfelbaum', 'birke', 'fliederbaum', 'palme', 'sonnenschirm', 'laternenbaum', 'lampion', 'zuckertanne', 'lolli-a', 'lolli-b']);
const ELITE = { eilig: C.sky, panzer: C.lilac, zaeh: C.leaf, gierig: C.red };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export interface Look {
  /** Tile that is looked at. */
  pick: { c: number; r: number } | null;
  /** Something about to be built there. */
  ghost: TowerId | null;
  /** Range of the next step of the picked tower. */
  next: number | null;
  /** Spell that waits for a place. */
  aiming: boolean;
  /** The cook waits to be told where to go. */
  sending: boolean;
  /** Screen edges that menus cover, in game pixels. */
  inset: { top: number; right: number; bottom: number; left: number };
  hint: { c: number; r: number } | null;
  hud: boolean;
  /** The ghost hangs on a finger; `bad` when it can not go where it is. */
  drag: boolean; bad: boolean;
}

/** Draws a World and turns its events into crumbs and hearts. Holds nothing the rules depend on. */
export class View {
  bits: Bit[] = []; labels: Label[] = []; waves: Wave[] = []; leaving: Leaving[] = [];
  time = 0; shake = 0; camX = WIDE / 2; camY = HIGH / 2;
  /** Seconds the rules stand still, for weight on big moments. */
  freeze = 0;
  /** Where the player dragged the picture to. */
  pan = { x: 0, y: 0 };
  flip = false;
  cake: CakeId = 'klassisch';
  private map = ''; private painted = false; private props: { x: number; y: number; sheet: string; flip: boolean; rock: number }[] = [];
  private puddles = new Map<string, { x: number; y: number; r: number }[]>();
  private cakePop = 0; private snap = true; private born = new Map<number, number>(); private beat = 0; private roll = 0; private rolled = 0;
  private ahead = { wave: -1, air: false };

  constructor(readonly r: Renderer) {}

  /** Somebody else painted the ground. */
  forget() { this.map = ''; this.bits = []; this.labels = []; this.waves = []; }
  reset(w: World) {
    this.bits = []; this.labels = []; this.waves = []; this.leaving = []; this.shake = this.freeze = 0; this.pan = { x: 0, y: 0 }; this.snap = true; this.born.clear(); this.puddles.clear(); this.ahead.wave = -1; this.rolled = w.time; this.beat = 0;
    this.paint(w, true);
  }
  /** Lays the map down on wide screens. */
  turn(w: World, wide: boolean) { if (wide !== this.flip) { this.flip = wide; this.snap = true; this.puddles.clear(); this.paint(w, true); } }

  private paint(w: World, force = false) {
    const key = `${w.map.id}${this.flip}`;
    if (this.map === key && this.painted && !force) return;
    if (this.map !== key) { this.r.setGround(makeGround(w.board, this.flip)); this.map = key; }
    this.painted = true;
    const look = PROPS[w.map.world], list: View['props'] = [], seed = w.map.id.charCodeAt(1), way = w.board.ways;
    const pick = (l: string[], a: number, b: number) => l[Math.floor(hash2(a, b, seed) * l.length)];
    for (let r = -5; r < ROWS + 5; r++) for (let c = -5; c < COLS + 5; c++) {
      const s = w.board.at(c, r), x = mid(c), y = mid(r);
      if (s === 'stein') list.push({ ...this.at(x, y + 5), sheet: look.rock, flip: false, rock: r * COLS + c });
      else if (s === 'baum') { const low = hash2(c, r, seed + 5) > 0.8; list.push({ ...this.at(x, y), sheet: pick(low ? look.low : look.tall, c, r), flip: hash2(c, r, 2) > 0.5, rock: -1 }); }
      else if (!inside(c, r) && hash2(c, r, seed + 9) < 0.42) {
        // Around the map: a loose wood that keeps the roads free.
        const jx = x + (hash2(c, r, 4) - 0.5) * 12, jy = y + (hash2(c, r, 6) - 0.5) * 12, p0 = way.map((q) => [q.px(0), q.py(0), q.px(20), q.py(20)]);
        if (p0.some(([ax, ay, bx, by]) => (Math.abs(ax - bx) < 2 ? Math.abs(jx - ax) < 24 && (jy - ay) * (by - ay) < 60 : Math.abs(jy - ay) < 24 && (jx - ax) * (bx - ax) < 60))) continue;
        list.push({ ...this.at(jx, jy), sheet: pick(look.edge, c, r), flip: hash2(c, r, 2) > 0.5, rock: -1 });
      }
    }
    this.props = list;
  }

  /** Rules place to picture place. */
  at(x: number, y: number) { return this.flip ? { x: y, y: x } : { x, y }; }
  /** Screen place in game pixels to a tile. */
  tileAt(sx: number, sy: number) { const x = sx + this.r.camX, y = sy + this.r.camY, p = this.flip ? { x: y, y: x } : { x, y }; return { c: Math.floor(p.x / TILE), r: Math.floor(p.y / TILE), x: p.x, y: p.y }; }
  /** Rules place to screen place, in game pixels. */
  screen(x: number, y: number) { const p = this.at(x, y); return { x: p.x - this.r.camX, y: p.y - this.r.camY }; }

  burst(x: number, y: number, z: number, n: number, color: Rgb, speed = 40, size = 2, life = 0.5, g = 90, heart = false) {
    for (let i = 0; i < n && this.bits.length < 420; i++) { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.8); this.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: v * (0.4 + Math.random() * 0.8), g, age: 0, life: life * (0.6 + Math.random() * 0.6), size: Math.random() < 0.35 ? size + 1 : size, color, heart }); }
  }
  ring(x: number, y: number, r: number, color: Rgb, life = 0.35, fill = 0) { this.waves.push({ x, y, r, age: 0, life, color, fill }); }
  say(x: number, y: number, z: number, text: string, color: Rgb, life = 0.8) { if (this.labels.length < 26) this.labels.push({ x, y, z, text, age: 0, color, life }); }

  on(e: SimEvent, w: World) {
    const p = 'x' in e ? this.at(e.x, e.y) : { x: 0, y: 0 }, of = (t: Tower) => this.at(t.x, t.y);
    switch (e.t) {
      case 'hit':
        if (e.loved && Math.random() < 0.5) this.burst(p.x, p.y, e.up + 4, 1, C.pink, 16, 1, 0.6, -30, true);
        if (e.combo) {
          // Two things that work together: a burst in both colours, and now and then the word for it.
          const [a, b] = e.taste === 'scharf' ? [C.chili, C.honey] : [C.sky, C.white];
          this.burst(p.x, p.y, e.up, 3, a, 58, 2, 0.4); this.burst(p.x, p.y, e.up, 3, b, 58, 2, 0.4);
          if (this.time - this.beat > 0.7) { this.beat = this.time; this.ring(p.x, p.y - e.up, 15, b, 0.3); this.say(p.x, p.y, e.up + 12, 'Kombi!', a, 0.9); }
        }
        if (e.crit || e.dmg >= 90) this.say(p.x + (Math.random() - 0.5) * 8, p.y, e.up + 8, String(e.dmg), e.crit ? C.gold : C.cream);
        if (Math.random() < 0.6) this.burst(p.x, p.y, e.up, 2, e.taste === 'scharf' ? C.chili : e.taste === 'suess' ? C.pink : C.crumb, 34, 1, 0.35);
        break;
      case 'blocked': if (Math.random() < 0.4) this.burst(p.x, p.y, e.up, 2, C.sky, 40, 1, 0.25); break;
      case 'splash': {
        const c = { muffin: C.crumb, kirsche: C.cherry, sahne: C.cream, pfannkuchen: C.honey }[e.kind];
        this.ring(p.x, p.y, e.r, c, 0.32, 0.35); this.burst(p.x, p.y, 2, e.kind === 'pfannkuchen' ? 34 : e.kind === 'kirsche' ? 5 : 11, c, e.r * 2.6, 2, 0.5);
        if (e.kind === 'pfannkuchen') { this.shake = 5; this.freeze = 0.05; this.ring(p.x, p.y, e.r * 1.35, C.cream, 0.45); }
        break;
      }
      case 'puff': { const t = of(e.tower), c = e.tower.path === 0 ? C.chili : e.tower.path === 1 ? C.lilac : C.pepper; this.ring(t.x, t.y, e.r, e.sneeze ? C.cream : c, 0.35, e.sneeze ? 0.2 : 0.1); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + Math.random() * 0.4, v = e.r * 2.6; this.bits.push({ x: t.x, y: t.y, z: 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 10, g: 40, age: 0, life: 0.42, size: 3, color: i % 3 ? c : C.cream }); } if (e.sneeze) this.say(t.x, t.y, 40, 'Hatschi!', C.white, 0.9); break; }
      case 'storm': { const t = of(e.tower); this.ring(t.x, t.y, e.r, C.sky, 0.45, 0.35); this.ring(t.x, t.y, e.r * 0.7, C.white, 0.35); this.burst(t.x, t.y, 14, 24, C.white, e.r * 2.2, 2, 0.6, 30); break; }
      case 'full': {
        const g = e.guest, boss = !!GUESTS[g.kind].boss;
        this.leaving.push({ x: p.x, y: p.y, z: g.z, kind: g.kind, heading: this.head(g.heading), age: 0, coins: e.coins, boss });
        this.burst(p.x, p.y, 12, boss ? 40 : 3, C.pink, boss ? 80 : 24, 2, boss ? 1.4 : 0.8, -20, true);
        if (e.coins) this.say(p.x, p.y, GUESTS[g.kind].h + 6, `+${e.coins}`, C.gold);
        if (boss) { this.freeze = 0.2; this.shake = 8; for (const r of [50, 90, 140]) this.ring(p.x, p.y, r, C.gold, 0.5 + r / 220); this.burst(p.x, p.y, 20, 70, C.gold, 150, 2, 1.3); }
        break;
      }
      case 'freeze': this.burst(p.x, p.y, 8, 5, C.white, 34, 1, 0.4); break;
      case 'wrap': this.burst(p.x, p.y, 10, 7, C.floss, 36, 2, 0.45, 20); break;
      case 'steal': this.cakePop = 1; this.shake = Math.max(this.shake, 3); this.burst(p.x, p.y, 20, 12, C.pink, 60, 2, 0.6); this.say(p.x, p.y, 40, `-${e.n}`, C.red, 1); break;
      case 'lost': { const q = { x: clamp(p.x, this.r.camX + 16, this.r.camX + this.r.width - 16), y: clamp(p.y, this.r.camY + 40, this.r.camY + this.r.height - 60) }; this.say(q.x, q.y, 16, e.n > 1 ? `${e.n} Stücke weg` : 'Stück weg', C.red, 1.4); this.shake = 4; break; }
      case 'back': { const t = this.at(w.board.cake.x, w.board.cake.y); this.cakePop = 1; this.burst(t.x, t.y, 24, 10, C.gold, 50, 2, 0.6); this.say(t.x, t.y, 42, 'Gerettet!', C.leaf, 1); break; }
      case 'built': { const t = of(e.tower); this.born.set(e.tower.id, this.time); this.burst(t.x, t.y, 0, 12, C.cream, 60, 2, 0.4, 20); this.ring(t.x, t.y, 20, C.cream, 0.3, 0.3); break; }
      case 'upgraded': { const t = of(e.tower); this.born.set(e.tower.id, this.time); const big = e.tower.level === 4; this.burst(t.x, t.y, 10, big ? 40 : 18, C.gold, big ? 90 : 55, 2, big ? 0.9 : 0.6, 40); this.ring(t.x, t.y, big ? 46 : 26, C.gold, 0.45, 0.25); if (big) { this.ring(t.x, t.y, 70, C.cream, 0.6); this.shake = 3; } break; }
      case 'sold': this.burst(p.x, p.y, 8, 14, C.gold, 60, 2, 0.6); this.say(p.x, p.y, 20, `+${e.coins}`, C.gold); break;
      case 'cleared': this.burst(p.x, p.y, 4, 16, w.map.world === 'winter' ? C.white : C.dirt, 60, 2, 0.5); this.say(p.x, p.y, 14, `+${e.coins}`, C.gold); break;
      case 'income': this.burst(p.x, p.y, 26, 6, C.gold, 34, 2, 0.6); this.say(p.x, p.y, 34, `+${e.coins}`, C.gold, 1.1); break;
      case 'spell': if (e.id === 'kaffee') for (const t of w.towers) { const q = of(t); this.burst(q.x, q.y, 20, 5, C.coffee, 26, 2, 0.7, -20); } if (e.id === 'glocke') { const q = this.at(w.board.cake.x, w.board.cake.y); this.ring(q.x, q.y, 40, C.glass, 0.5, 0.3); } break;
      case 'boing': { const t = of(e.tower); this.ring(t.x, t.y, 26, C.sky, 0.35, 0.3); this.burst(t.x, t.y, 8, 12, C.sky, 80, 2, 0.5); this.say(t.x, t.y, 30, 'Boing!', C.white, 0.8); break; }
      case 'gone': { const t = of(e.tower); this.burst(t.x, t.y, 6, 14, C.pink, 50, 2, 0.5); break; }
      case 'set': { const t = of(e.tower); this.born.set(e.tower.id, this.time); this.burst(t.x, t.y, 6, 10, C.white, 40, 1, 0.5, 10); break; }
      case 'show': { const t = of(e.tower); this.ring(t.x, t.y, e.r, C.gold, 0.6, 0.25); this.burst(t.x, t.y, 20, 26, C.cream, e.r * 2, 2, 0.8, 60); this.say(t.x, t.y, 44, 'Film ab!', C.gold, 1.1); break; }
      case 'lever': if (w.map.lever) { const q = this.at(mid(w.map.lever[0]), mid(w.map.lever[1])); this.burst(q.x, q.y, 14, 14, C.gold, 60, 2, 0.5); this.ring(q.x, q.y, 24, C.gold, 0.4); this.shake = 3; } break;
      case 'rally': this.ring(p.x, p.y, e.r, C.lilac, 0.5, 0.2); this.say(p.x, p.y, 46, 'Wachen!', C.lilac, 1); break;
      case 'fade': this.burst(p.x, p.y, 10, 7, C.lilac, 30, 2, 0.5, -10); break;
      case 'unplug': { const t = of(e.tower); this.burst(t.x, t.y, 12, 6, C.gold, 50, 1, 0.3); break; }
      case 'dig': this.burst(p.x, p.y, 2, 22, C.dirt, 70, 2, 0.6); this.ring(p.x, p.y, 22, C.dirt, 0.35); this.shake = 3; break;
      case 'roar': this.shake = 9; for (const r of [40, 66, 92]) this.ring(p.x, p.y, r, C.cream, 0.3 + r / 200); break;
      case 'smoke': this.ring(p.x, p.y, e.r, C.smoke, 0.7, 0.55); this.burst(p.x, p.y, 10, 40, C.smoke, 90, 3, 1, -10); break;
      case 'guard': this.ring(p.x, p.y, 24, C.sky, 0.4); break;
      case 'curl': this.burst(p.x, p.y, 6, 5, C.crumb, 34, 1, 0.3); break;
      case 'cookHit': if (e.cook.kind !== 'flora') this.burst(p.x, p.y, 10, 3, e.cook.kind === 'minka' ? C.gold : C.pink, 44, 2, 0.35); break;
      case 'cookSkill': {
        const q = this.at(e.cook.x, e.cook.y), c = { minka: C.gold, bruno: C.cream, flora: C.leaf }[e.cook.kind]; this.shake = 3;
        for (const k of [0.6, 0.85, 1]) this.ring(q.x, q.y, e.r * k, c, 0.3 + k * 0.25, k === 1 ? 0.28 : 0);
        this.burst(q.x, q.y, 12, 26, c, e.r * 2.2, 2, 0.6, 40); this.say(q.x, q.y, 40, { minka: 'Hepp!', bruno: 'Wuff!', flora: 'Eilt!' }[e.cook.kind], C.white, 1);
        break;
      }
      case 'cookNap': { const q = this.at(e.cook.x, e.cook.y); this.say(q.x, q.y, 34, 'Puh!', C.sky, 1.2); break; }
      case 'cookBack': { const q = this.at(e.cook.x, e.cook.y); this.ring(q.x, q.y, 20, C.leaf, 0.4); this.burst(q.x, q.y, 12, 10, C.leaf, 40, 2, 0.6, 20); break; }
      case 'cookUp': { const q = this.at(e.cook.x, e.cook.y); this.ring(q.x, q.y, 30, C.gold, 0.5, 0.3); this.burst(q.x, q.y, 14, 24, C.gold, 70, 2, 0.8, 40); this.say(q.x, q.y, 38, `Stufe ${e.cook.level}!`, C.gold, 1.3); break; }
      case 'bang': this.ring(p.x, p.y, e.r, C.pink, 0.28, 0.2); this.burst(p.x, p.y, 8, 7, Math.random() < 0.5 ? C.gold : C.sky, 60, 2, 0.45); break;
      case 'caught': this.ring(p.x, p.y, 24, C.lilac, 0.5, 0.3); this.say(p.x, p.y, 40, 'Finger weg!', C.white, 1.3); break;
      case 'lucky': this.burst(p.x, p.y, 20, 14, C.gold, 60, 2, 0.8); this.say(p.x, p.y, 34, `Glück! +${e.coins}`, C.gold, 1.3); break;
      case 'perk': for (const o of w.towers) { const q = of(o); this.burst(q.x, q.y, 14, 6, C.pink, 40, 2, 0.7, 10); } break;
      case 'won': { const q = this.at(w.board.cake.x, w.board.cake.y); for (const c of [C.pink, C.gold, C.leaf, C.sky]) this.burst(q.x, q.y, 34, 34, c, 130, 2, 1.8, 60); this.burst(q.x, q.y, 40, 20, C.pink, 60, 2, 1.8, -20, true); break; }
      case 'over': this.shake = 6; break;
    }
  }
  private head(h: number) { return this.flip ? Math.PI / 2 - h : h; }

  /** Honey lies on the road inside a pot's reach. */
  private puddle(w: World, t: Tower) {
    const range = w.level(t).range, key = `${t.id}:${range.toFixed(1)}`;
    let p = this.puddles.get(key);
    if (!p) {
      p = [];
      const seen = new Set<string>();
      for (const way of w.board.ways) for (let i = 0; i < way.x.length; i += 2) {
        const x = way.x[i], y = way.y[i];
        if ((x - t.x) ** 2 + (y - t.y) ** 2 > range * range || way.hidden(i * 3) || !inside(Math.floor(x / TILE), Math.floor(y / TILE))) continue;
        const id = `${Math.round(x / 4)},${Math.round(y / 4)}`; if (seen.has(id)) continue; seen.add(id);
        const k = hash2(i, t.id, 1), q = this.at(x + (hash2(i, t.id, 2) - 0.5) * 7, y + (hash2(i, t.id, 3) - 0.5) * 7);
        p.push({ ...q, r: 5.5 + k * 3 });
      }
      for (const k of this.puddles.keys()) if (k.startsWith(`${t.id}:`)) this.puddles.delete(k);
      this.puddles.set(key, p);
    }
    return p;
  }

  private camera(w: World, look: Look, dt: number) {
    const { r } = this, { inset } = look, W = this.flip ? HIGH : WIDE, H = this.flip ? WIDE : HIGH, fw = r.width - inset.left - inset.right, fh = r.height - inset.top - inset.bottom;
    // Room that is left over on each axis; negative room can be dragged.
    const sx = Math.max(0, (W - fw) / 2), sy = Math.max(0, (H - fh) / 2 + 4);
    this.pan.x = clamp(this.pan.x, -sx, sx); // A little further down, so that the cake can come out from behind the cook's buttons.
    this.pan.y = clamp(this.pan.y, -sy, sy + (sy && !this.flip && w.cook ? 30 : 0));
    let cx = W / 2 + this.pan.x, cy = H / 2 + this.pan.y;
    if (look.pick && !look.drag) { const p = this.at(mid(look.pick.c), mid(look.pick.r)); cx = clamp(cx, p.x - fw / 2 + 34, p.x + fw / 2 - 34); cy = clamp(cy, p.y - fh / 2 + 34, p.y + fh / 2 - 46); }
    cx += (inset.right - inset.left) / 2; cy += (inset.bottom - inset.top) / 2;
    if (this.snap) { this.camX = cx; this.camY = cy; this.snap = false; } else { this.camX = damp(this.camX, cx, 11, dt); this.camY = damp(this.camY, cy, 11, dt); }
  }

  draw(w: World, a: number, dt: number, look: Look) {
    const { r } = this, at = r.atlas, mood = MOOD[w.map.world], t = (this.time += dt), still = calm.matches;
    if (!r.width || r.width < 2) { r.begin(0, 0); r.end({ ambient: mood.ambient }); return; }
    this.camera(w, look, dt);
    this.shake = Math.max(0, this.shake - dt * 14); this.cakePop = Math.max(0, this.cakePop - dt * 3.5);
    const sh = still ? 0 : this.shake;
    r.begin(this.camX - r.width / 2 + Math.sin(t * 71) * sh * 0.5, this.camY - r.height / 2 + Math.cos(t * 83) * sh * 0.5); r.ground();
    const shadow = (x: number, y: number, s: number, k = 0.22) => r.disc(x, y, s, s * 0.45, C.shade, k);
    const list: { y: number; d: () => void }[] = [], put = (y: number, d: () => void) => list.push({ y, d });
    const { cake } = w.board, cp = this.at(cake.x, cake.y);

    /* on the ground */
    this.water(w, t); this.belts(w);
    for (const o of w.towers) if (o.kind === 'honig') {
      const p = this.puddle(w, o), off = o.off > 0 ? 0.4 : 1, [c1, c2] = o.path === 0 ? [C.caramel, C.caramel2] : o.path === 1 ? [C.floss, C.floss2] : [C.honey, C.honey2];
      for (const q of p) r.disc(q.x, q.y + 1, q.r + 1, q.r + 0.5, C.shade, 0.1);
      for (const q of p) r.disc(q.x, q.y, q.r, q.r - 0.5, c1, 0.95 * off);
      p.forEach((q, i) => { if (i % 3 === 0) r.disc(q.x - 1, q.y - 1, q.r * 0.45, q.r * 0.3, c2, 0.9 * off); });
      if (o.path === 0 && !still) for (let i = 0; i < 3; i++) { const q = p[Math.floor(hash2(Math.floor(t * 2.2 + i * 0.33), i, o.id) * p.length)], k = (t * 2.2 + i * 0.33) % 1; if (q) r.disc(q.x, q.y, 1 + k * 2.6, 1 + k * 2, c2, 1 - k); }
    }
    for (const way of w.board.ways) if (way.tunnel) for (const [i, d] of way.tunnel.entries()) { const p = this.at(way.px(d + (i ? 2 : -2)), way.py(d + (i ? 2 : -2))); r.sprite(at.look('erdloch', 'idle', 0).frame, p.x, p.y); }

    /* scenery */
    for (const p of this.props) {
      if (p.rock >= 0 && w.cleared.includes(p.rock)) continue;
      const tall = TALL.has(p.sheet), sway = still || !tall ? 0 : Math.sin(t * 1.1 + p.x * 0.05) * 0.014;
      shadow(p.x + 1, p.y, tall ? 10 : 9, 0.2);
      put(p.y, () => r.sprite(at.look(p.sheet, 'idle', 0).frame, p.x, p.y, { flip: p.flip && p.sheet !== 'lampion', rot: sway }));
      if (p.sheet === 'lampion') r.light(p.x + 7, p.y - 15, mood.night ? 74 : 24, rgb('#ffb066'), mood.night ? 1.05 + Math.sin(t * 3 + p.x) * 0.06 : 0.1, 0.6);
      else if (p.sheet === 'ofen') r.light(p.x, p.y - 2, 46, rgb('#ffa04d'), 0.9 + Math.sin(t * 5 + p.x) * 0.1, 0.7);
      else if (p.sheet === 'lebkuchenhaus') r.light(p.x, p.y - 4, 24, C.gold, 0.25);
      if (p.rock >= 0 && look.hud && !w.wave && Math.sin(t * 3) > 0) r.onTop(() => r.rect(p.x + 7, p.y - 11, 2, 2, C.gold, 0.9));
    }

    /* the cake */
    if (w.map.lever) {
      const p = this.at(mid(w.map.lever[0]), mid(w.map.lever[1])), ready = w.lever <= 0;
      shadow(p.x, p.y + 6, 11); put(p.y + 6, () => r.sprite(at.look('hebel', w.backwards > 0 ? 'zurueck' : 'vor', 0).frame, p.x, p.y + 6, { flash: ready && look.hud ? 0.12 + Math.sin(t * 4) * 0.12 : 0 }));
      if (!ready) r.onTop(() => { r.rect(p.x, p.y + 11, 20, 4, C.ink, 0.9); r.rect(p.x - 9 * (w.lever / LEVER.wait), p.y + 11, 18 * (1 - w.lever / LEVER.wait), 2, C.gold, 1); });
      r.light(p.x, p.y, 34, ready ? C.gold : C.lilac, 0.5);
    }
    const size = w.cakeSize, gone = clamp(size - w.slices, 0, size), pop = 1 + Math.sin(this.cakePop * Math.PI) * 0.1, of = this.cake === 'klassisch' && size <= 10 ? 10 : 12, cut = gone < size ? Math.min(of - 1, Math.round((gone * of) / size)) : of;
    shadow(cp.x, cp.y + 3, 21, 0.25);
    put(cp.y + 6, () => {
      r.sprite(at.look(this.cake === 'klassisch' ? `torte-${of}` : `torte-12-${this.cake}`, 'idle', cut).frame, cp.x, cp.y + 6, { sx: pop, sy: 2 - pop });
      if (w.dome > 0) { const k = clamp(w.dome * 2) * clamp((SPELLS.glocke.time - w.dome) * 5); r.disc(cp.x, cp.y - 9, 23, 22, C.glass, 0.3 * k); r.sprite(at.look('haube', 'idle', 0).frame, cp.x, cp.y + 6, { alpha: w.dome < 2 && Math.sin(t * 16) > 0.2 ? 0.45 : k }); }
    });
    if (mood.night) r.light(cp.x, cp.y - 14, 70, C.gold, 0.85 + Math.sin(t * 8) * 0.04, 0.6);

    /* towers */
    const chosen = look.pick && w.towerAt(look.pick.c, look.pick.r);
    for (const o of w.towers) this.tower(w, o, t, put, shadow, mood.night, o === chosen);
    if (w.cook) this.cook(w, w.cook, a, t, look, put, shadow, mood.night);
    /* guests */
    for (const g of w.guests) this.guest(w, g, a, t, put, shadow, mood.night);
    for (const l of this.leaving) {
      l.age += dt; const k = l.age / (l.boss ? 1.5 : 0.75), hop = Math.sin(clamp(k * 2) * Math.PI) * 8, s = 1 + Math.sin(clamp(k * 3) * Math.PI) * 0.15;
      shadow(l.x, l.y, GUESTS[l.kind].r * (1 - k * 0.4), 0.2 * (1 - k));
      put(l.y, () => r.sprite(at.look(l.kind, 'satt', 0, Math.PI / 2).frame, l.x, l.y - l.z - hop - (k > 0.5 ? (k - 0.5) * 24 : 0), { sx: s, sy: 2 - s, alpha: clamp((1 - k) * 2.5) }));
    }
    this.leaving = this.leaving.filter((l) => l.age < (l.boss ? 1.5 : 0.75));

    /* what flies */
    for (const s of w.shots) this.shot(s, a, t, put, shadow);
    if (w.pancake) { const p = this.at(w.pancake.x, w.pancake.y), k = clamp(w.pancake.t / SPELLS.pfannkuchen.time), h = (1 - k * k) * 190; r.disc(p.x, p.y, SPELLS.pfannkuchen.r * k, SPELLS.pfannkuchen.r * 0.72 * k, C.shade, 0.28); r.onTop(() => r.sprite(at.look('pfannkuchen', 'idle', 0).frame, p.x, p.y - h, { rot: (1 - k) * 2.4 })); }
    for (const s of w.flying) if (s.t > 0) { const p = this.at(s.x, s.y), k = ease.inOut(clamp(s.t)), x = lerp(p.x, cp.x, k), y = lerp(p.y - 14, cp.y - 14, k) - Math.sin(k * Math.PI) * 34; r.onTop(() => r.sprite(at.look('stueck', 'idle', 0).frame, x, y, { rot: Math.sin(t * 9) * 0.2 })); if (Math.random() < 0.5) this.bits.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, g: 0, age: 0, life: 0.4, size: 2, color: C.gold }); }

    list.sort((p, q) => p.y - q.y);
    for (const d of list) d.d();
    for (const o of w.towers) if (o.kind === 'tee' && o.heat > 0 && o.target) this.stream(w, o, a, t);
    if (look.hud) this.marks(w, look, t);
    this.weather(w.map.world, t, still);
    this.effects(dt);
    if (w.coffee > 0) for (const o of w.towers) if (Math.random() < dt * 5) { const p = this.at(o.x, o.y); this.bits.push({ x: p.x + (Math.random() - 0.5) * 12, y: p.y, z: 24, vx: 0, vy: 0, vz: 18, g: -10, age: 0, life: 0.7, size: 2, color: Math.random() < 0.5 ? C.coffee : C.cream }); }
    r.end({ ambient: w.coffee > 0 ? [mood.ambient[0] * 1.05, mood.ambient[1], mood.ambient[2] * 0.92] : mood.ambient, haze: mood.haze, vignette: mood.vignette });
  }

  private tower(w: World, o: Tower, t: number, put: (y: number, d: () => void) => void, shadow: (x: number, y: number, s: number, k?: number) => void, night: boolean, chosen: boolean) {
    const { r } = this, at = r.atlas, p = this.at(o.x, o.y), stage = o.level <= 3 ? o.level - 1 : 3 + o.path!, sheet = `${o.kind}-${stage}`, since = t - (this.born.get(o.id) ?? -9), fast = w.coffee > 0;
    const serving = o.kind === 'tee' ? o.heat > 0.02 && o.target > 0 && o.off <= 0 : at.json.sheets[sheet].clips.serve && o.since < at.duration(sheet, 'serve');
    const frame = serving ? at.look(sheet, 'serve', o.kind === 'tee' ? (t * (1 + o.heat)) % at.duration(sheet, 'serve') : o.since).frame : at.look(sheet, 'idle', o.off > 0 ? 0 : t * (fast ? 2 : 1) + o.id * 0.37).frame;
    let sx = 1, sy = 1, lift = 0;
    if (since < 0.45) { const k = since / 0.45, b = ease.back(clamp(k)); sy = 0.4 + 0.6 * b; sx = 2 - sy; lift = (1 - k) ** 2 * 26; }
    if (w.phase === 'won') lift += Math.abs(Math.sin(t * 7 + o.id)) * 7;
    if (o.kind === 'pudding') { this.pudding(w, o, t, p, put, shadow, sy, lift, chosen); if (night) r.light(p.x, p.y - 6, 26, C.pink, 0.4); return; }
    if (o.level === 5) { r.disc(p.x, p.y + 5, 14, 8, C.gold, 0.25 + Math.sin(t * 3) * 0.06); if (Math.random() < 0.02) this.bits.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y + 4, z: Math.random() * 18, vx: 0, vy: 0, vz: 12, g: 0, age: 0, life: 0.6, size: 1, color: C.gold }); }
    shadow(p.x + 1, p.y + 7, 12, 0.24);
    put(p.y + 6, () => r.sprite(frame, p.x, p.y + 6 - lift, { sx, sy, flip: o.face < 0 && o.kind !== 'nuss' && o.kind !== 'dose', tint: o.off > 0 ? C.smoke : C.white, flash: o.off > 0 ? 0.45 : chosen ? 0.12 + Math.sin(t * 6) * 0.08 : 0 }));
    if (o.quick! > 0) { r.ring(p.x, p.y + 5, 13, 8, C.leaf, 0.7 + Math.sin(t * 9) * 0.3, 1); if (Math.random() < 0.12) this.bits.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y, z: 6, vx: 0, vy: 0, vz: 34, g: 0, age: 0, life: 0.5, size: 2, color: C.leaf }); }
    if (o.off > 0) r.onTop(() => r.sprite(at.look('schlaf', 'idle', t).frame, p.x + 2, p.y - 26));
    if (night) r.light(p.x, p.y - 10, o.kind === 'tee' || o.path === 0 ? 44 : 34, o.kind === 'eis' ? C.sky : C.gold, 0.55, 0.6);
    else if (o.kind === 'honig' && o.path === 0) r.light(p.x, p.y - 8, 26, C.honey, 0.2);
  }

  private cook(w: World, c: NonNullable<World['cook']>, a: number, t: number, look: Look, put: (y: number, d: () => void) => void, shadow: (x: number, y: number, s: number, k?: number) => void, night: boolean) {
    const { r } = this, at = r.atlas, p = this.at(lerp(c.px, c.x, a), lerp(c.py, c.y, a)), sheet = `koch-${c.kind}`, going = c.path.length > 0;
    const clip = w.phase === 'won' ? 'jubel' : c.nap > 0 ? 'schlaf' : c.since < at.duration(sheet, 'schlag') ? 'schlag' : going ? 'lauf' : 'steht';
    // Standing around, a cook faces us.
    const l = at.look(sheet, clip, clip === 'schlag' ? c.since : t, clip === 'schlaf' || clip === 'jubel' || (clip === 'steht' && c.since > 1.5) ? Math.PI / 2 : this.head(c.heading)), picked = look.sending;
    if (look.hud && !c.nap) { r.disc(p.x, p.y + 1, 12, 7, picked ? C.white : C.leaf, picked ? 0.45 : 0.28); r.ring(p.x, p.y + 1, 12, 7, picked ? C.white : C.leaf, 0.9, 1); }
    shadow(p.x, p.y + 1, 9);
    put(p.y + 2, () => {
      r.sprite(l.frame, p.x, p.y + 2, { flip: l.flip, flash: picked ? 0.12 + Math.sin(t * 6) * 0.1 : 0 });
      if (c.nap > 0) for (let i = 0; i < 2; i++) { const k = (t * 0.5 + i * 0.5) % 1; r.text('z', p.x + 8 + k * 7, p.y - 24 - k * 14, { color: C.white, shadow: C.ink, alpha: 1 - k }); }
    });
    if (!look.hud) return;
    const full = c.nap > 0 ? 1 - c.nap / NAP : c.stamina, shown = COOKS[c.kind].block > 0 && (c.nap > 0 || full < 0.99);
    r.onTop(() => {
      if (shown) { r.rect(p.x, p.y + 7, 20, 4, C.ink, 0.9); r.rect(p.x - 9 * (1 - full), p.y + 7, 18 * full, 2, c.nap > 0 ? C.sky : full < 0.3 ? C.red : C.leaf, 1); }
      for (let i = 1; i < c.level; i++) r.rect(p.x - (c.level - 2) * 2 + (i - 1) * 4, p.y + (shown ? 11 : 7), 2, 2, C.gold, 1);
    });
    if (going) { const [x, y] = c.path.at(-1)!, q = this.at(x, y); put(q.y + 1, () => r.sprite(at.look('fahne', 'idle', t).frame, q.x, q.y + 1)); }
    if (night) r.light(p.x, p.y - 10, 40, C.cream, 0.6);
  }

  /** Shrinks with every bite. An empty plate waits until the next one has set. */
  private pudding(w: World, o: Tower, t: number, p: { x: number; y: number }, put: (y: number, d: () => void) => void, shadow: (x: number, y: number, s: number, k?: number) => void, grow: number, lift: number, chosen: boolean) {
    const { r } = this, at = r.atlas, l = w.level(o), full = (o.bites ?? 0) / l.bites!, sheet = `pudding-${o.level <= 3 ? o.level - 1 : 3 + o.path!}`, eaten = o.heat > 0 && full > 0;
    shadow(p.x + 1, p.y + 6, 11, 0.24);
    if (!o.bites) {
      const k = clamp(1 - o.cool / l.again!);
      put(p.y + 5, () => { r.sprite(at.look('puddingteller', 'idle', 0).frame, p.x, p.y + 6); if (k > 0.05) r.sprite(at.look(sheet, 'idle', 0).frame, p.x, p.y + 6, { sx: 0.3 + k * 0.5, sy: 0.2 + k * 0.5, alpha: 0.35 + k * 0.3 }); });
      return;
    }
    const s = 0.62 + full * 0.38;
    put(p.y + 6, () => r.sprite(at.look(sheet, eaten ? 'serve' : 'idle', eaten ? t % at.duration(sheet, 'serve') : t + o.id).frame, p.x, p.y + 6 - lift, { sx: s * (2 - grow), sy: s * grow, flash: chosen ? 0.12 + Math.sin(t * 6) * 0.08 : 0 }));
    if (full < 0.98) r.onTop(() => { r.rect(p.x, p.y + 11, 18, 4, C.ink, 0.85); r.rect(p.x - 8 * (1 - full), p.y + 11, 16 * full, 2, C.pink, 1); });
    if (eaten && Math.random() < 0.25) this.burst(p.x, p.y, 10, 1, C.pink, 40, 2, 0.4);
  }

  private guest(w: World, g: Guest, a: number, t: number, put: (y: number, d: () => void) => void, shadow: (x: number, y: number, s: number, k?: number) => void, night: boolean) {
    const { r } = this, at = r.atlas, def = GUESTS[g.kind], p = this.at(lerp(g.px, g.x, a), lerp(g.py, g.y, a)), stuck = g.frozen > 0 || g.held > 0;
    if (g.kind === 'dachs' && g.mode === 1) { if (Math.random() < 0.4) this.burst(p.x, p.y, 0, 1, C.dirt, 40, 2, 0.4); r.disc(p.x, p.y, 13, 8, C.dirt, 0.9); r.disc(p.x, p.y - 2, 9, 5, C.crumb, 0.5); return; }
    if (g.hidden) return;
    const slow = (1 - g.slow) * (1 - g.chill), clip = g.kind === 'igel' && g.mode === 2 ? 'kugel' : g.kind === 'pinguin' && g.pace > 1.5 ? 'rutsch' : g.kind === 'krebsbaron' && g.mode === 2 ? 'schild' : g.kind === 'brummbaer' && g.held > 0 && g.mode > 0 ? 'bruell' : g.kind === 'koenigin' && g.timer > 5.7 ? 'ruf' : 'lauf', faint = g.ghost ? 0.3 : 1;
    const look = at.look(g.kind, clip, stuck && clip !== 'bruell' ? 0 : g.kind === 'frosch' ? g.age : g.age * lerp(0.55, 1, slow) * Math.min(1.5, g.pace), this.head(g.heading + (g.scare! > 0 ? Math.PI : 0)));
    const flash = g.hurt > 0 ? (def.boss ? 0.12 : 0.35) : g.frozen > 0 ? 0.4 : g.chillFor > 0 ? 0.28 : g.creamFor > 0 ? 0.3 : 0, tint = g.hurt > 0 ? C.white : g.frozen > 0 || g.chillFor > 0 ? C.sky : C.cream;
    shadow(p.x, p.y + 1, def.r * (def.air ? 0.8 : 1), (def.air ? 0.16 : 0.24) * faint);
    if (g.kind === 'ente') { r.disc(p.x, p.y, DUCKS, DUCKS, C.cream, 0.08); r.ring(p.x, p.y, DUCKS, DUCKS, C.cream, 0.3, 1); }
    if (g.rush && g.rush > 0 && Math.random() < 0.2) this.bits.push({ x: p.x, y: p.y, z: 2, vx: 0, vy: 0, vz: 10, g: 0, age: 0, life: 0.35, size: 2, color: C.cream });
    if (g.elite) { const q = 0.5 + Math.sin(t * 5 + g.id) * 0.12; r.disc(p.x, p.y, def.r + 5, def.r * 0.6 + 3, ELITE[g.elite], q); if (Math.random() < 0.06) this.bits.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y, z: Math.random() * 14, vx: 0, vy: 0, vz: 12, g: 0, age: 0, life: 0.5, size: 1, color: C.gold }); }
    const big = g.elite ? 1.18 : 1;
    put(p.y + (def.air ? 6 : 1), () => {
      r.sprite(look.frame, p.x, p.y - g.z, { sx: big, sy: big, flip: look.flip, tint: flash ? tint : C.white, flash, alpha: faint });
      const top = p.y - g.z - def.h - (def.air ? 4 : 0);
      if (g.elite) r.sprite(at.look('krone', 'idle', 0).frame, p.x, top + 7 - (g.carry ? 8 : 0));
      if (g.scare! > 0) r.text('?!', p.x, top - 8, { color: C.white, shadow: C.ink });
      if (g.frozen > 0) r.sprite(at.look('eisblock', 'idle', 0).frame, p.x, p.y - g.z - (def.air ? 12 : 0) + 1, { alpha: 0.7, sx: def.r / 9, sy: def.r / 9 });
      else if (g.held > 0 && clip !== 'bruell') r.sprite(at.look('wattehuelle', 'idle', 0).frame, p.x, p.y - g.z - (def.air ? 12 : 0) + 1, { sx: def.r / 9, sy: def.r / 9, alpha: 0.92 });
      if (g.carry) { const bob = Math.abs(Math.sin(g.age * 9)) * 2; for (let i = 0; i < Math.min(3, g.carry); i++) r.sprite(at.look('stueck', 'idle', 0).frame, p.x + (i - (Math.min(3, g.carry) - 1) / 2) * 7, top + 4 - bob - (i % 2) * 2); }
      if (g.hunger < g.max || def.boss) { const W = def.boss ? 34 : g.kind === 'elch' ? 22 : 13, y = top - (g.carry ? 9 : 1), k = clamp(g.hunger / g.max); r.rect(p.x, y, W + 2, 4, C.ink, 0.9); r.rect(p.x - (W * (1 - k)) / 2, y, W * k, 2, k > 0.5 ? C.honey : k > 0.25 ? C.caramel : C.red, 1); if (g.shell > 0) r.rect(p.x - W / 2 - 3, y, 3, 4, C.sky, 1); }
      if (g.carry && Math.sin(t * 10) > -0.2) r.text('!', p.x + def.r + 3, top - 6, { color: C.red });
    });
    if (g.burnFor > 0 && Math.random() < 0.3) this.bits.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y, z: g.z + def.h * 0.6, vx: 0, vy: 0, vz: 24, g: 0, age: 0, life: 0.4, size: 2, color: Math.random() < 0.5 ? C.chili : C.gold });
    if (night && def.boss) r.light(p.x, p.y - 14, 60, C.lilac, 0.6);
    else if (night) r.light(p.x, p.y - 8, 20, C.cream, 0.3);
    void w;
  }

  private shot(s: Shot, a: number, t: number, put: (y: number, d: () => void) => void, shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, at = r.atlas, p = this.at(lerp(s.px, s.x, a), lerp(s.py, s.y, a)), z = lerp(s.pz, s.z, a), y = p.y - z;
    const sheet = { toast: 'toast', waffel: 'waffel', muffin: 'muffinschuss', kirsche: 'kirsche', eis: 'eiskugel', zapfen: 'zapfen', nuss: 'nuss', watte: 'watte', popcorn: 'popcorn', radieschen: 'radieschen' }[s.kind], q = this.at(s.tx - s.sx, s.ty - s.sy);
    const look = at.look(sheet, 'idle', t + s.id * 0.1, s.kind === 'zapfen' ? Math.atan2(q.y - (s.tz - s.sz), q.x) : undefined), big = s.kind === 'muffin' && s.path !== null ? 1.35 : s.crit ? 1.6 : 1;
    if (s.kind === 'muffin' || s.kind === 'kirsche') shadow(p.x, p.y, 6, 0.2);
    put(p.y + 8, () => r.sprite(look.frame, p.x, y, { flip: look.flip, sx: big, sy: big, tint: s.kind === 'muffin' && s.path === 1 ? C.cream : s.crit ? C.gold : s.level.glue ? C.caramel2 : C.white, flash: s.kind === 'muffin' && s.path === 1 ? 0.55 : s.crit ? 0.4 : s.level.glue ? 0.45 : 0 }));
    if (s.kind === 'nuss' || s.kind === 'waffel' || s.kind === 'zapfen') this.bits.push({ x: p.x, y: p.y, z, vx: 0, vy: 0, vz: 0, g: 0, age: 0, life: 0.2, size: 2, color: s.kind === 'zapfen' ? C.sky : s.crit ? C.gold : C.crumb });
  }

  private stream(w: World, o: Tower, a: number, t: number) {
    const g = w.guests.find((x) => x.id === o.target); if (!g || o.off > 0) return;
    if (g.sticky && Math.random() < 0.25) { const p = this.at(g.x, g.y); this.burst(p.x, p.y, g.z + 8, 2, Math.random() < 0.5 ? C.chili : C.honey, 58, 2, 0.4); }
    const { r } = this, l = w.level(o), from = this.at(o.x, o.y), [c1, c2] = o.path === 1 ? [C.cocoa, C.cocoa2] : [C.tea, C.tea2], wide = 2 + Math.round(o.heat * (o.path === 0 ? 5 : 2.5));
    const put = (x0: number, y0: number, x1: number, y1: number, bow: number, width: number) => {
      const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)); let px = x0, py = y0;
      r.onTop(() => { for (let i = 1; i <= n; i++) { const k = i / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * bow + Math.sin(t * 22 - i * 1.6) * 0.8, an = Math.atan2(y - py, x - px), len = Math.hypot(x - px, y - py) + 1.5; r.rect((x + px) / 2, (y + py) / 2, len, width + 2, c1, 1, an); px = x; py = y; } px = x0; py = y0; for (let i = 1; i <= n; i++) { const k = i / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * bow + Math.sin(t * 22 - i * 1.6) * 0.8, an = Math.atan2(y - py, x - px), len = Math.hypot(x - px, y - py) + 1; r.rect((x + px) / 2, (y + py) / 2, len, Math.max(1, width - 1), c2, 1, an); px = x; py = y; } });
      if (Math.random() < 0.5) this.bits.push({ x: x1 + (Math.random() - 0.5) * 8, y: y1, z: 0, vx: (Math.random() - 0.5) * 30, vy: 0, vz: 24, g: 60, age: 0, life: 0.35, size: 2, color: Math.random() < 0.4 ? C.white : c2 });
    };
    const spot = (x: Guest) => { const p = this.at(lerp(x.px, x.x, a), lerp(x.py, x.y, a)); return { x: p.x, y: p.y - x.z - GUESTS[x.kind].h * 0.5 }; };
    let p = spot(g); put(from.x + 13 * o.face, from.y - 12, p.x, p.y, 7, wide);
    if (l.chain) for (const n of w.chained(g, l.chain)) { const q = spot(n); put(p.x, p.y, q.x, q.y, 9, Math.max(1, wide - 2)); p = q; }
  }

  /** Rings for whatever the player looks at. */
  private marks(w: World, look: Look, t: number) {
    const { r } = this, at = r.atlas;
    const reach = (x: number, y: number, R: number, c: Rgb, k = 1) => { r.disc(x, y, R, R, c, 0.16 * k); r.ring(x, y, R, R, C.white, 0.9 * k, 1); };
    if (look.pick) {
      const { c, r: row } = look.pick, p = this.at(mid(c), mid(row)), o = w.towerAt(c, row);
      r.onTop(() => {
        if (o) { const l = w.level(o); if (look.next && look.next > l.range + 1) r.ring(p.x, p.y, look.next, look.next, C.leaf, 0.9, 1); reach(p.x, p.y, l.range, o.kind === 'dose' ? C.pink : C.gold, 0.8); }
        else if (look.ghost) { const l = w.figures(look.ghost, 1, null, c, row); reach(p.x, p.y, l.range, look.bad ? C.red : C.gold); r.sprite(at.look(`${look.ghost}-0`, 'idle', t).frame, p.x, p.y + 6 - (look.drag ? 5 : Math.abs(Math.sin(t * 4)) * 2), { alpha: look.bad ? 0.5 : 0.85, tint: look.bad ? C.red : C.white, flash: look.bad ? 0.4 : 0 }); }
        if (!o) { const s = 11 + Math.sin(t * 6) * 0.8; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { r.rect(p.x + a * s - a * 2.5, p.y + b * s, 6, 2, C.white, 1); r.rect(p.x + a * s, p.y + b * s - b * 2.5, 2, 6, C.white, 1); } }
      });
    }
    // Where a pudding could stand.
    if (look.ghost === 'pudding') r.onTop(() => { for (let r0 = 0; r0 < ROWS; r0++) for (let c = 0; c < COLS; c++) if (w.canStand(c, r0, 'pudding')) { const p = this.at(mid(c), mid(r0)); r.disc(p.x, p.y, 4 + Math.sin(t * 5 + c + r0), 4 + Math.sin(t * 5 + c + r0), C.pink, 0.75); } });
    this.paths(w, look, t);
    if (look.hint && !look.pick) { const p = this.at(mid(look.hint.c), mid(look.hint.r)), k = (t * 0.9) % 1; r.onTop(() => { r.ring(p.x, p.y, 10 + k * 12, 10 + k * 12, C.white, 1 - k, 2); r.ring(p.x, p.y, 12, 12, C.gold, 1, 2); }); }
    if (look.sending && w.cook) r.onTop(() => {
      const c = w.cook!, q = this.at(c.x, c.y), def = COOKS[c.kind];
      reach(q.x, q.y, def.range, C.leaf, 0.7);
      for (const way of w.board.ways) for (let d = (t * 20) % 18; d < way.length; d += 18) if (!way.hidden(d)) { const p = this.at(way.px(d), way.py(d)); r.disc(p.x, p.y, 2, 2, C.leaf, 0.95); }
    });
    if (look.aiming) r.onTop(() => { for (const way of w.board.ways) for (let d = (t * 20) % 16; d < way.length; d += 16) if (!way.hidden(d)) { const p = this.at(way.px(d), way.py(d)); r.disc(p.x, p.y, 2, 2, C.white, 0.85); } });
  }

  /** While nobody is on the road yet: where they will come from, and which way the next fliers take. */
  private paths(w: World, look: Look, t: number) {
    if (this.ahead.wave !== w.wave) this.ahead = { wave: w.wave, air: w.wave < w.waves && w.plan(w.wave).some((g) => GUESTS[g.kind].air) };
    if (!w.canCall || look.aiming || look.drag || (w.wave > 0 && (!this.ahead.air || w.guests.length))) return;
    const { r } = this, run = (list: World['board']['ways'], c: Rgb, s: number) => { for (const way of list) for (let i = 0, d = (t * 46) % 60; d < way.length; d += 60, i++) for (let k = 0; k < 4; k++) { const q = d - k * 5; if (q < 0 || way.hidden(q)) continue; const p = this.at(way.px(q), way.py(q)); r.disc(p.x, p.y, s - k * 0.5, s - k * 0.5, c, 0.8 - k * 0.18); } };
    r.onTop(() => { if (!w.wave) run(w.board.ways, C.cream, 2.6); if (this.ahead.air) run(w.board.air, C.sky, 2.6); });
  }

  /** Arrows that run along the belts, backwards while the lever is pulled. */
  private belts(w: World) {
    const { r } = this, back = w.backwards > 0, speed = back ? -REVERSE : BELT;
    this.roll = (this.roll + (w.time - this.rolled) * speed + 1200) % 12; this.rolled = w.time;
    for (const way of w.board.ways) for (const [a, b] of way.belt) for (let d = a + 4 + this.roll; d < b - 3; d += 12) {
      const p = this.at(way.px(d), way.py(d)), h = this.head(way.heading(d)) + (back ? Math.PI : 0), x = Math.cos(h), y = Math.sin(h), c = back ? C.leaf : C.honey;
      for (const s of [-1, 1]) r.rect(p.x - x * 1.6 - y * s * 2.6, p.y - y * 1.6 + x * s * 2.6, 7, 2, c, back ? 0.95 : 0.7, h - s * 0.75);
    }
  }

  private water(w: World, t: number) {
    const { r } = this;
    for (const [c, row, wd, h] of w.map.water ?? []) for (let i = 0; i < wd * h * 2; i++) {
      const x = (c + hash2(i, c, 3) * (wd - 0.5) + 0.1) * TILE, y = (row + hash2(i, row, 7) * (h - 0.4) + 0.2) * TILE, k = Math.sin(t * 1.3 + i * 2.1);
      if (k > 0.2) { const p = this.at(x + Math.sin(t * 0.6 + i) * 3, y); r.rect(p.x, p.y, 3 + k * 4, 1, C.white, 0.75 * k); }
    }
  }

  effects(dt: number) {
    const { r } = this;
    for (const b of this.bits) {
      b.age += dt; const d = Math.exp(-2.6 * dt); b.vx *= d; b.vy *= d; b.vz = b.vz - b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z < 0 && b.g > 0) { b.z = 0; b.vz *= -0.4; }
      const k = 1 - b.age / b.life, s = Math.max(1, Math.round(b.size * Math.min(1, k * 1.8))), y = b.y - b.z, al = Math.min(1, k * 2.4);
      r.onTop(() => { if (b.heart) { r.rect(b.x - 1.5, y, 2, 2, b.color, al); r.rect(b.x + 1.5, y, 2, 2, b.color, al); r.rect(b.x, y + 1, 3, 2, b.color, al); r.rect(b.x, y + 2.5, 1, 1, b.color, al); } else r.rect(b.x, y, s, s, b.color, al); });
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const v of this.waves) { v.age += dt; const k = clamp(v.age / v.life), R = v.r * ease.out(k); r.onTop(() => { if (v.fill) r.disc(v.x, v.y, R, R, v.color, v.fill * (1 - k)); r.ring(v.x, v.y, R, R, v.color, 1 - k, 3 * (1 - k) + 1); }); }
    this.waves = this.waves.filter((v) => v.age < v.life);
    r.onTop(() => { for (const l of this.labels) { l.age += dt; const k = l.age / l.life; r.text(l.text, l.x, l.y - l.z - ease.out(clamp(k)) * 11 - 8, { color: l.color, shadow: C.ink, alpha: k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1 }); } });
    this.labels = this.labels.filter((l) => l.age < l.life);
  }

  weather(kind: WorldId, t: number, still: boolean) {
    const { r } = this, W = r.width + 40, H = r.height + 40, wrap = (v: number, m: number) => ((v % m) + m) % m;
    if (still) return;
    if (kind === 'winter') r.onTop(() => { for (let i = 0; i < 38; i++) { const z = 0.7 + (i % 5) * 0.12; r.rectAt(Math.round(wrap(i * 53 + Math.sin(t * 0.8 + i) * 12 + t * 6 - r.camX * z, W) - 20), Math.round(wrap(i * 89 + t * (14 + (i % 4) * 7) - r.camY * z, H) - 20), i % 4 === 3 ? 2 : 1, i % 4 === 3 ? 2 : 1, C.white, 0.9); } });
    else if (kind === 'stube') r.onTop(() => { for (let i = 0; i < 22; i++) { const x = wrap(i * 67 + Math.sin(t * 0.5 + i) * 18 - r.camX, W) - 20, y = wrap(i * 101 - t * (3 + (i % 3) * 2) - r.camY, H) - 20; r.rectAt(Math.round(x), Math.round(y), 1, 1, C.cream, 0.35 + 0.3 * Math.sin(t + i * 2)); } });
    else if (kind === 'fest') for (let i = 0; i < 9; i++) { const x = wrap(i * 97 + Math.sin(t * 0.4 + i) * 40 - r.camX, W) - 20 + r.camX, y = wrap(i * 151 + Math.cos(t * 0.33 + i * 2) * 40 - r.camY, H) - 20 + r.camY, k = Math.max(0, Math.sin(t * 1.6 + i * 1.7)); if (k > 0.05) { r.onTop(() => r.rect(x, y, 2, 2, C.gold, k)); r.light(x, y, 16, C.gold, 0.35 * k); } }
    else {
      // Shadows of slow clouds, and petals on the wind.
      for (let i = 0; i < 2; i++) { const x = wrap(i * 260 + t * 7 - r.camX, W + 240) - 120 + r.camX, y = wrap(i * 190 + 60 + t * 2 - r.camY, H + 120) - 60 + r.camY; for (const [a, b, s] of [[0, 0, 40], [34, 6, 28], [-34, 8, 26]]) r.disc(x + a, y + b, s, s * 0.55, C.shade, 0.045); }
      if (kind === 'wiese') r.onTop(() => { for (let i = 0; i < 9; i++) { const x = wrap(i * 71 + t * (9 + (i % 3) * 4) + Math.sin(t + i) * 10 - r.camX, W) - 20, y = wrap(i * 113 + t * 7 + Math.sin(t * 1.3 + i * 2) * 9 - r.camY, H) - 20; r.rectAt(Math.round(x), Math.round(y), 2, Math.sin(t * 5 + i) > 0 ? 2 : 1, i % 3 ? C.white : C.pink, 0.8); } });
    }
  }
}
