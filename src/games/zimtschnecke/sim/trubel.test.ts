import { describe, expect, it } from 'vitest';
import { Rng } from '@kit/math';
import { openSave } from '@kit/save';
import { FRESH, Progress, type Data } from '../progress';
import { PLACE_ORDER } from './data';
import { Day, type DayState } from './day';
import { FUN, FUN_IDS, pickFun, type FunId } from './trubel';

const cafe = (change: Partial<Data> = {}) => { const p = new Progress(openSave<Data>('t', FRESH, {}, null)); Object.assign(p.data, { day: 6, rep: 700, met: FUN_IDS }, change); return p; };
/** A quiet room with one guest who waits, one full purse on the other table, and a surprise that starts right now. */
const at = (id: FunId) => {
  const setup = cafe().setup(), only = { ...setup, known: FUN_IDS.filter((f) => f !== id) };
  for (let seed = 1; seed < 400; seed++) {
    const day = new Day({ ...only, seed });
    day.s.plan = [{ t: 0, kind: 'maus' }]; day.s.post = []; day.s.funs = [];
    for (let i = 0; i < 60 * 6; i++) day.step(1 / 60);
    const free = day.seats.findIndex((_, i) => i !== day.s.guests[0].seat);
    day.s.coins[free] = 40; day.s.stats.sales = 100; day.s.time = day.s.length * 0.7; day.s.funs = [0]; day.s.guests[0].left = day.s.guests[0].max = 200;
    day.step(1 / 60);
    if (day.s.fun?.id === id) { day.events = []; return { day, free }; }
  }
  throw new Error(`${id} never happens`);
};
const run = (day: Day, s: number) => { for (let i = 0; i < s * 60; i++) day.step(1 / 60); };

describe('surprises', () => {
  it.each(FUN_IDS)('%s can be mastered, and goes away by itself without harm', (id) => {
    const won = at(id).day, tips = won.s.stats.tips;
    if (id === 'elster') run(won, 1);
    for (let i = 0; i < FUN[id].taps; i++) expect(won.tapFun(id === 'kueken' ? i : 0)).toBe(true);
    run(won, 8);
    expect(won.s.fun).toBeNull(); expect(won.s.stats.fun).toBe(1); expect(won.s.stats.tips).toBeGreaterThan(tips);
    const missed = at(id).day; run(missed, 40);
    expect(missed.s.fun).toBeNull(); expect(missed.s.stats.fun ?? 0).toBe(0); expect(missed.s.stats.angry).toBe(0);
  });
  it('lets the magpie keep the coins only when nobody stops her', () => {
    const lost = at('elster'); run(lost.day, 40);
    expect(lost.day.s.stats.sales + lost.day.s.stats.tips).toBe(60);
    const saved = at('elster'); while (!saved.day.s.fun!.loot) saved.day.step(1 / 60);
    expect(saved.day.s.coins[saved.free]).toBe(0);
    saved.day.tapFun(0);
    expect(saved.day.s.stats.sales).toBe(100);
    expect(saved.day.events.find((e) => e.t === 'funDone')).toMatchObject({ pay: 40 + saved.day.s.stats.tips });
  });
  it('survives a closed tab, and leaves days from older saves alone', () => {
    const { day } = at('kueken'); day.tapFun(1);
    const again = new Day(day.setup, JSON.parse(JSON.stringify(day.snapshot())) as DayState);
    expect(again.s.fun!.hits).toBe(1); run(again, 30); expect(again.s.fun).toBeNull();
    const old = JSON.parse(JSON.stringify(new Day(cafe().setup()).snapshot())) as DayState; delete old.fun; delete old.funs;
    const calm = new Day(cafe().setup(), old); run(calm, 100); expect(calm.s.stats.met).toBeUndefined();
  });
  it('shows something new first', () => { for (let i = 1; i < 40; i++) expect(pickFun(new Rng(i), 'wald', true, ['hickser', 'elster', 'falter', 'ballon', 'schnuppe'], () => true)).toBe('kueken'); });
  it('stays away from the first days, feasts and midnight', () => {
    const p = cafe({ rep: 9000, coins: 9000 });
    expect(new Day({ ...p.setup(), day: 2 }).s.funs).toHaveLength(0); expect(new Day(p.invite()!).s.funs).toHaveLength(0); expect(new Day(p.midnight()).s.funs).toHaveLength(0);
    expect(new Day(p.setup()).s.funs!.length).toBeGreaterThan(0);
  });
});

describe('the young snails', () => {
  it('wait until the journey moves on, cost coins, and help at home but not at midnight', () => {
    const p = cafe({ rep: 9000, coins: 3000 }), base = new Day(p.setup());
    expect(p.teach('wald')).toBe(0);
    p.data.far = p.data.place = 'berg';
    expect(PLACE_ORDER.filter((id) => p.pupilOpen(id))).toEqual(['wald', 'bucht', 'stadt']);
    expect(p.teach('berg')).toBe(0); expect(p.teach('wald')).toBe(1); expect(p.data.coins).toBe(2750);
    expect(p.teach('wald')).toBe(2); expect(p.teach('wald')).toBe(0); expect(p.data.coins).toBe(950);
    Object.assign(p.data, { far: 'blueten', pupils: { berg: 3, sterne: 2 } });
    const day = new Day(p.setup()), night = new Day(p.midnight());
    expect(day.k.oven.perfect).toBeCloseTo(base.k.oven.perfect * 1.24); expect(day.k.magic).toBe(base.k.magic + 2);
    expect(night.k.oven.perfect).toBe(base.k.oven.perfect);
    expect(p.reunite()).toBeNull();
  });
});
