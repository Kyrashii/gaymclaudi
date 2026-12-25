import { describe, expect, it } from 'vitest';
import { openSave } from '@kit/save';
import { Rng } from '@kit/math';
import { FRESH, Progress } from './progress';
import { Bot } from './sim/bot';
import { INFO, TABLE_ORDER, dailyFor } from './sim/data';
import { World, type Setup } from './sim/world';
import type { TableId } from './sim/table';

const setup = (table: TableId, more: Partial<Setup> = {}): Setup => ({ table, armor: 'eisen', ups: {}, hard: false, done: [], seed: 3, ...more });
/** Plays until `stop` or `limit` seconds, with balls that never run out. */
function play(w: World, limit: number, errands: boolean, stop: (made: Set<string>) => boolean) {
  let turn = 0; const r = new Rng(7), bot = new Bot(0.8, () => r.next()), made = new Set<string>(); let rest = 0;
  while (w.time < limit && !stop(made)) {
    if (errands && w.phase === 'choose') { const list = w.offers().filter((o) => o !== 'boss'); w.choose(list[turn++ % list.length]); }
    bot.step(w, 1 / 60); w.step(1 / 60); w.balls = 3;
    for (const e of w.events.splice(0)) if (e.t === 'shot') made.add(e.id);
    for (const b of w.ph.balls) {
      if (b.x < 0 || b.x > 208 || b.y < -5 || !Number.isFinite(b.x + b.y)) throw new Error(`ball left the table at ${b.x}, ${b.y}`);
      rest = Math.max(rest, b.still);
    }
  }
  return { made, rest };
}

describe.each(TABLE_ORDER)('table %s', (table) => {
  it('lets every arrow be hit, keeps the ball inside and never traps it', () => {
    const w = new World(setup(table)), need = w.t.shots.map((s) => s.id);
    const { made, rest } = play(w, 2400, true, (seen) => w.done.length >= 5 && need.every((id) => id === 'boss' || seen.has(id)));
    // The boss lies on the arrow list, but is met by hitting him, not by a sensor.
    expect(need.filter((id) => id !== 'boss' && !made.has(id))).toEqual([]);
    expect(w.done.length).toBeGreaterThanOrEqual(5);
    expect(rest).toBeLessThan(9);
  }, 30000);
  it('has a boss who can be beaten', () => {
    const w = new World(setup(table, { done: INFO[table].missions.slice(0, 3).map((m) => m.id) }));
    expect(w.offers()[0]).toBe('boss');
    play(w, 1800, false, () => w.stats.bossWon);
    expect(w.stats.bossWon).toBe(true);
    const back = new World(w.setup, JSON.parse(JSON.stringify(w.snapshot())));
    expect([back.score, back.boss.gone, back.bossReady]).toEqual([w.score, true, false]);
  }, 30000);
});

describe('gifts', () => {
  it('are owed for an errand, offered at the next visit and kept in a saved game', () => {
    const w = new World(setup('wald')), r = new Rng(4), bot = new Bot(0.8, () => r.next());
    w.choose(w.offers()[0]);
    for (let i = 0; i < 200000 && !w.gifts; i++) { if (w.phase === 'choose') w.choose(w.offers()[0]); bot.step(w, 1 / 60); if (w.gifts) break; w.step(1 / 60); w.balls = 3; w.events = []; }
    expect(w.runDone.length).toBeGreaterThan(0);
    expect(new Set(w.gifts).size).toBe(3);
    const open = new World(w.setup, JSON.parse(JSON.stringify(w.snapshot())));
    expect(open.gifts?.length).toBe(3);
    const g = w.gifts![0]; w.pick(g);
    const back = new World(w.setup, JSON.parse(JSON.stringify(w.snapshot())));
    expect([back.boons, back.gifts]).toEqual([[g], null]);
  });
  it('sends a sister after every new ball', () => {
    const w = new World(setup('wald', { twists: ['familie', 'mond'] }));
    w.choose(w.offers()[0]); w.charge(true); for (let i = 0; i < 30; i++) w.step(1 / 60); w.charge(false);
    for (let i = 0; i < 70; i++) w.step(1 / 60);
    expect(w.ph.balls.filter((b) => !b.held).length).toBe(2);
  });
});

describe('roll of the day', () => {
  it('is the same all day, visits every table and pays its prize once, with a streak over days', () => {
    expect(dailyFor('2026-12-25')).toEqual(dailyFor('2026-12-25'));
    const month = Array.from({ length: 60 }, (_, i) => dailyFor(`2027-${1 + Math.floor(i / 28)}-${i % 28}`));
    expect(new Set(month.map((d) => d.table)).size).toBe(TABLE_ORDER.length);
    expect(month.every((d) => d.twists[0] !== d.twists[1])).toBe(true);
    const p = new Progress(openSave('t', FRESH, {}, null)), play1 = (day: Date, score: number) => { const w = new World(p.dailySetup(day)); w.score = score; w.runDone = ['x']; return p.finish(w.snapshot(), day); };
    const a = new Date(2026, 11, 31, 12), b = new Date(2027, 0, 1, 9), late = new Date(2027, 0, 4);
    expect([play1(a, 1e6).prize, play1(a, 2e6).prize, play1(b, 1e6).prize]).toEqual([70, 0, 80]);
    expect([p.today(b).streak, p.today(late).streak, p.today(late).won]).toEqual([2, 0, false]);
    expect(p.data.tables).toEqual({});
  });
});

describe('progress', () => {
  it('books a run once per crest, opens the next table and sells armour only for crests and coins', () => {
    const p = new Progress(openSave('t', FRESH, {}, null)), w = new World(setup('wald'));
    w.score = 500000; w.coins = 90; w.stats.bossWon = true; w.runDone = ['eicheln'];
    expect(p.open('teich')).toBe(false);
    expect(p.setup('wald', true).hard).toBe(false);
    const first = p.finish(w.snapshot());
    expect(first.crests.map((c) => c.id)).toEqual(['boss', 'punkte']);
    expect(p.data.coins).toBe(130);
    expect(p.finish(w.snapshot()).crests).toEqual([]);
    expect([p.open('teich'), p.open('uhr'), p.setup('wald', true).hard]).toEqual([true, false, true]);
    expect(p.wear('igel')).toBe(false);
    expect(p.wear('kupfer')).toBe(true);
    expect(p.data.coins).toBe(70);
    expect(p.buyUp('herz')).toBe(false);
  });
});
