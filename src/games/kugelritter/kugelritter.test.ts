import { describe, expect, it } from 'vitest';
import { openSave } from '@kit/save';
import { Rng } from '@kit/math';
import { FRESH, Progress } from './progress';
import { Bot } from './sim/bot';
import { INFO, TABLE_ORDER } from './sim/data';
import { World, type Setup } from './sim/world';
import type { TableId } from './sim/table';

const setup = (table: TableId, more: Partial<Setup> = {}): Setup => ({ table, armor: 'eisen', ups: {}, hard: false, done: [], seed: 3, ...more });
/** Plays until `stop` or `limit` seconds, with balls that never run out. */
function play(w: World, limit: number, errands: boolean, stop: () => boolean) {
  let turn = 0; const r = new Rng(7), bot = new Bot(0.8, () => r.next()), made = new Set<string>(); let rest = 0;
  while (w.time < limit && !stop()) {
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
    const { made, rest } = play(w, 2400, true, () => w.done.length >= 5);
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
