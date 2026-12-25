import { describe, expect, it } from 'vitest';
import { makeArea } from '../data/maps';
import { RUNS, RUN_IDS, type RunId } from '../data/races';
import { T, type ItemId } from './area';
import { dark, night } from './day';
import { FRESH, GLOW_ALL } from './state';
import { World } from './world';

const LATE: ItemId[] = ['nadel', 'ahorn', 'nuss', 'ranke', 'glut'];
function world() { const w = new World({ ...structuredClone(FRESH), items: Object.fromEntries(LATE.map((i) => [i, true])) as Record<ItemId, boolean> }, makeArea); w.enter('welt', { link: 'innen:o' }); w.events = []; return w; }
/** Shortest way over open tiles. */
function way(w: World, tx: number, ty: number): [number, number][] {
  const a = w.area, ok = (x: number, y: number) => !a.wall(x, y) && !a.water(x, y) && !a.pit(x, y) && !a.at(x, y)?.solid, k = (x: number, y: number) => y * 1000 + x;
  const sx = Math.floor(w.hero.x / T), sy = Math.floor(w.hero.y / T), from = new Map([[k(tx, ty), -1]]), todo = [[tx, ty]];
  for (let i = 0; i < todo.length; i++) { const [x, y] = todo[i]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (!from.has(k(x + dx, y + dy)) && ok(x + dx, y + dy) && ok(x + dx, y) && ok(x, y + dy)) { from.set(k(x + dx, y + dy), k(x, y)); todo.push([x + dx, y + dy]); } }
  const out: [number, number][] = []; for (let c = from.get(k(sx, sy)); c !== undefined && c >= 0; c = from.get(c)) out.push([c % 1000, Math.floor(c / 1000)]);
  return out;
}
/** Runs a course and says how long it took. */
function run(id: RunId, rolls: boolean) {
  const w = world(); w.startRace(id);
  let at = -1, path: [number, number][] = [];
  for (let i = 0; i < 60 * 90; i++) {
    const r = w.race; if (!r) return Infinity;
    if (at !== r.n || !path.length) { at = r.n; path = way(w, ...RUNS[id].gates[at]); if (!path.length) path = [RUNS[id].gates[at]]; }
    while (path.length > 1 && Math.hypot(path[0][0] * T + 8 - w.hero.x, path[0][1] * T + 8 - w.hero.y) < 9) path.shift();
    const [x, y] = path[0], dx = x * T + 8 - w.hero.x, dy = y * T + 8 - w.hero.y, d = Math.hypot(dx, dy) || 1;
    w.hero.safe = 1; if (rolls && r.time > 0) w.roll();
    w.step(1 / 60, { x: dx / d, y: dy / d, held: false });
    const done = w.events.find((e) => e.t === 'finish'); w.events = []; if (done?.t === 'finish') return done.time;
  }
  return Infinity;
}

describe('races', () => {
  it.each(RUN_IDS)('can be won in %s, but gold leaves little time to waste', (id) => {
    const walk = run(id, false), roll = run(id, true), [gold, silver, bronze] = RUNS[id].par;
    if (process.env.BOT) console.log(id, walk.toFixed(1), roll.toFixed(1));
    const best = Math.min(walk, roll);
    expect(best).toBeLessThan(gold * 0.95); expect(best).toBeGreaterThan(gold * 0.8);
    expect(Math.max(walk, roll)).toBeLessThan(silver); expect(silver).toBeLessThan(bronze);
  });
});

describe('nights', () => {
  it('lets Mirle catch every firefly once, and only after dark', () => {
    const w = world(), all = w.area.things.filter((t) => t.k === 'glow'); expect(all.length).toBe(GLOW_ALL);
    const visit = () => { for (const t of all) { w.hero.x = t.x; w.hero.y = t.y; for (let i = 0; i < 180; i++) { w.hero.safe = 1; w.foes = []; w.step(1 / 60, { x: 0, y: 0 }); } } };
    w.state.tod = 0.1; visit(); expect(w.state.glow).toBe(0);
    w.state.tod = 0.7; expect(night(w.state.tod)).toBe(true); visit(); expect(w.state.glow).toBe(GLOW_ALL);
    visit(); expect(w.state.glow).toBe(GLOW_ALL);
  });
  it('brings the sun back', () => { expect(dark(0)).toBe(0); expect(dark(0.8)).toBe(1); expect(dark(0.999)).toBe(0); });
});
