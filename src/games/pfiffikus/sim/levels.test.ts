import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../levels';
import { BASIC, inDanger, newHero, stepHero, type Pad } from './hero';
import { Level, type Spot } from './level';
import { survey, type Way } from './solver';
import { Terrain } from './terrain';

/**
 * Every tea light, spoon and exit must be reachable from the light before it, with nothing but the basic moves.
 * wege.json holds a way to each of them, found by the solver. The test walks those ways. Only when a way no longer
 * works, because a level or the movement changed, the slow search runs again; `WEGE=1 npx vitest run pfiffikus` stores what it finds.
 */
const file = new URL('./wege.json', import.meta.url), ways: Record<string, Record<string, string>> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
/** `3a` = three frames of pad `a`. */
const pack = (pads: Pad[]) => { let out = '', n = 0, was = ''; for (const p of pads) { const c = String.fromCharCode(97 + (p.x + 1) + (p.y + 1) * 3 + (p.jump ? 9 : 0)) + (p.dash ? '!' : ''); if (c === was) n++; else { if (n) out += n + was; was = c; n = 1; } } return out + n + was; };
const unpack = (s: string): Pad[] => [...s.matchAll(/(\d+)([a-r])(!?)/g)].flatMap(([, n, c, d]) => { const v = c.charCodeAt(0) - 97, q = v % 9; return Array.from({ length: Number(n) }, () => ({ x: (q % 3) - 1, y: Math.floor(q / 3) - 1, jump: v > 8, dash: d === '!' })); });

function walk(l: Level, from: Spot, goal: Spot, pads: Pad[], tricks: boolean) {
  const h = newHero(from.x, from.y), t = new Terrain(l);
  for (const p of pads) { t.step(1 / 60); stepHero(h, p, t, { ...BASIC, tricks }, 1 / 60, () => {}); if (inDanger(h, t)) return false; }
  return Math.hypot(h.x - goal.x, h.y - goal.y) < 30;
}

describe.each(LEVELS)('$id $name', (def) => {
  const l = new Level(def);
  it('has what it needs', () => {
    expect(l.spoons).toHaveLength(def.boss ? 0 : 3);
    expect(l.signs).toHaveLength(def.signs?.length ?? 0);
    expect(def.boss ? l.boss : l.exit).not.toBeNull();
  });
  it('can be finished, with every spoon', () => {
    const stops = [l.start, ...l.lamps], goals: Record<string, Spot> = Object.fromEntries([...l.lamps.map((s, i) => [`lamp ${i + 1}`, s]), ...l.spoons.map((s, i) => [`spoon ${i + 1}`, s]), ['exit', l.exit ?? { x: (l.last + 3) * 16, y: l.boss!.y }]]);
    const known = ways[def.id], works = known && Object.entries(goals).every(([name, goal]) => { const m = /^(\d+) (.+)$/.exec(known[name] ?? ''); return m && walk(l, stops[Number(m[1])], goal, unpack(m[2]), name.startsWith('spoon')); });
    if (works) return;
    const { bad, ways: found } = survey(l, BASIC);
    expect(bad).toEqual([]);
    ways[def.id] = Object.fromEntries(found.map((w: Way) => [w.name, `${w.from} ${pack(w.pads)}`]));
    if (process.env.WEGE) writeFileSync(file, `${JSON.stringify(ways, null, 1)}\n`);
  }, 180000);
});
