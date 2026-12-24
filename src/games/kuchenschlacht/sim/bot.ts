import { Rng, hash2 } from '@kit/math';
import { ENCOUNTERS, ENCOUNTER_IDS } from './begegnungen';
import { mid } from './board';
import { COLS, ROWS, type TowerId } from './data';
import { COOKS } from './koch';
import { buy, drive, feastOf, feasted, heal, leave, pick, practise, restHeal, ways, type Run } from './tour';
import { World, type Tower } from './world';

export interface Taste { /** How much it likes each thing, 0 leaves it out. */ mix: Partial<Record<TowerId, number>>; /** Towers it wants before it starts upgrading, plus this many per wave. */ first: number; more: number; path: number; seed: number }
export const SENSIBLE: Taste = { mix: { toaster: 1, honig: 0.6, muffin: 1, pfeffer: 0.8, eis: 0.7, tee: 0.9, nuss: 0.7, dose: 0.4, popcorn: 0.8, pudding: 0.4 }, first: 3, more: 0.7, path: 0.5, seed: 1 };

/** A player that is decent but not clever: fills good spots, keeps a mix, upgrades steadily. Drives the tests and the title screen. */
export class Bot {
  private wait = 0; private walk = 0;
  constructor(readonly taste: Taste = SENSIBLE) {}

  private spot(w: World, kind: TowerId) {
    let best: [number, number] | null = null, top = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!w.canStand(c, r, kind)) continue;
      const x = mid(c), y = mid(r), range = w.figures(kind, 1, null, c, r).range;
      let score = 0;
      if (kind === 'dose') { for (const t of w.towers) if (Math.max(Math.abs(t.c - c), Math.abs(t.r - r)) === 1) score += t.kind === 'dose' ? -3 : 1; }
      else if (kind === 'pudding') { for (const t of w.towers) if ((t.x - x) ** 2 + (t.y - y) ** 2 < 58 ** 2) score += t.kind === 'pudding' ? -4 : 1; }
      else for (const way of w.board.ways) for (let i = 0; i < way.x.length; i += 2) {
        const q = (way.x[i] - x) ** 2 + (way.y[i] - y) ** 2;
        if (q < range * range && !way.hidden(i * 3)) score += (0.6 + i / way.x.length) / w.board.ways.length;
      }
      if (kind === 'honig' && score) { const near = w.towers.filter((t) => t.kind !== 'honig' && (t.x - x) ** 2 + (t.y - y) ** 2 < 60 ** 2).length; score *= 1 + near * 0.3; if (w.towers.some((t) => t.kind === 'honig' && (t.x - x) ** 2 + (t.y - y) ** 2 < 70 ** 2)) score *= 0.2; }
      score *= 0.9 + hash2(c, r, this.taste.seed) * 0.2;
      if (score > top) { top = score; best = [c, r]; }
    }
    return best;
  }
  private next(w: World): TowerId | null {
    const count = (k: TowerId) => w.towers.filter((t) => t.kind === k).length;
    let best: TowerId | null = null, low = Infinity;
    for (const [k, share] of Object.entries(this.taste.mix) as [TowerId, number][]) {
      if (!share || !w.allowed(k) || (k === 'dose' && w.towers.length < 4) || (k === 'pudding' && (w.towers.length < 3 || w.puddings >= w.mostPuddings))) continue;
      const v = (count(k) + 0.5 + hash2(k.length, count(k), this.taste.seed) * 0.4) / share;
      if (v < low) { low = v; best = k; }
    }
    return best;
  }

  /** Steps in front of whoever is closest to getting away with something, and stays a while. */
  private cook(w: World, g: World['guests']) {
    const c = w.cook!, def = COOKS[c.kind];
    if (g.filter((x) => (x.x - c.x) ** 2 + (x.y - c.y) ** 2 < def.skill.r ** 2).length > 3) w.cookSkill();
    if ((this.walk -= 0.4) > 0 || c.path.length) return;
    this.walk = 4;
    const list = g.filter((x) => def.air || w.wayOf(x) === w.board.ways[x.route]); if (!list.length) return;
    const t = list.reduce((a, b) => (Number(b.dir < 0) * 1e3 + b.d > Number(a.dir < 0) * 1e3 + a.d ? b : a)), way = w.wayOf(t), d = Math.max(20, Math.min(way.length - 40, t.d + t.dir * 34));
    w.send(way.px(d), way.py(d));
  }
  act(w: World, dt: number) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.4;
    for (const [c, r] of w.map.rocks ?? []) w.clearRock(c, r);
    const target = this.taste.first + w.wave * this.taste.more, kind = this.next(w), grow = w.towers.filter((t) => w.upgrades(t).length);
    let building = !!kind && (w.towers.length < target || !grow.length);
    if (building) { const at = w.buildPrice(kind!) <= w.coins ? this.spot(w, kind!) : null; if (at) w.build(kind!, ...at); else if (w.buildPrice(kind!) <= w.coins) building = false; }
    if (!building && grow.length) {
      const value = (t: Tower) => w.upgrades(t)[0].cost * (t.kind === 'dose' ? 1.6 : 1) * (0.8 + hash2(t.id, t.level, this.taste.seed) * 0.4);
      const t = grow.reduce((a, b) => (value(b) < value(a) ? b : a));
      w.upgrade(t, t.level === 3 ? (hash2(t.id, 5, this.taste.seed) < this.taste.path ? 1 : 0) : null);
    }
    if (w.wave === 0 && w.coins < 60) w.callWave();
    if (w.offer) { const like = ['butter', 'hefe', 'meister', 'trinkgeld', 'kombi', 'knall', 'muetze'], o = w.offer; w.take(o.find((id) => like.includes(id)) ?? o[0]); }
    const g = w.guests.filter((x) => !x.hidden);
    if (w.cook && !w.cook.nap) this.cook(w, g);
    if (g.length > 3 && w.spells.pfannkuchen <= 0) { const m = g.reduce((a, b) => (b.hunger / 100 + b.d > a.hunger / 100 + a.d ? b : a)); w.cast('pfannkuchen', m.x, m.y); }
    if (w.lever <= 0 && g.filter((x) => x.dir > 0 && w.wayOf(x).rolling(x.d)).length > 4) w.pullLever();
    if (g.length > 6 && w.spells.kaffee <= 0) w.cast('kaffee');
    if (w.spells.glocke <= 0 && g.some((x) => x.dir > 0 && x.d > w.wayOf(x).length - 40)) w.cast('glocke');
  }
}

/** Plays a map to the end and returns the world. */
export function play(w: World, taste: Taste = SENSIBLE, most = 1500, dt = 1 / 30) {
  const bot = new Bot(taste);
  for (let t = 0; t < most && w.phase === 'play'; t += dt) {
    bot.act(w, dt);
    if (w.wave === 0 && t > 8) w.callWave();
    w.step(dt); w.events.length = 0;
  }
  return w;
}

/** Plays a whole cake tour: feasts whenever it can, a rest when the cake is small, otherwise whatever comes. */
export function playTour(r: Run, seed: number, most = 700) {
  const rng = new Rng(seed);
  for (let i = 0; i < 200 && r.phase.t !== 'ende'; i++) {
    const p = r.phase;
    if (p.t === 'weg') { const like = (l: number) => { const k = r.legs[r.leg].rows[r.row + 1][l]!.kind; return (k === 'fein' ? (r.slices > r.size * 0.6 ? 3 : 0) : k === 'rast' ? 2 : k === 'fest' ? 2 : 1) + rng.next(); }, to = ways(r); drive(r, to.reduce((a, b) => (like(b) > like(a) ? b : a)), ENCOUNTER_IDS); }
    else if (p.t === 'kampf') feasted(r, play(new World(feastOf(r)), { mix: Object.fromEntries(r.kitchen.map((k) => [k, k === 'dose' ? 0.3 : k === 'pudding' ? 0.5 : 1])), first: 3, more: 0.9, path: rng.next(), seed: rng.int(1, 1e6) }, most));
    else if (p.t === 'beute' || p.t === 'funde') pick(r, rng.int(0, p.cards.length - 1));
    else if (p.t === 'markt') { p.wares.forEach((w, n) => { if (w.card.t !== 'torte' || r.slices < r.size - 2) buy(r, n); }); leave(r); }
    else if (p.t === 'rast') { if (p.cards) pick(r, 0); else if (r.slices < r.size * 0.75) { heal(r, restHeal(r)); leave(r); } else { practise(r); if (!p.cards!.length) leave(r); } }
    else if (p.t === 'frage') { const can = ENCOUNTERS[p.id].choices.filter((c) => !c.can || c.can(r)); rng.pick(can).go(r, rng); leave(r); }
  }
  return r;
}
