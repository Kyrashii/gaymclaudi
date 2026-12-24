import { describe, expect, it } from 'vitest';
import { Rng } from '@kit/math';
import { openSave } from '@kit/save';
import { FRESH, Progress, type Data } from '../progress';
import { makeWishes } from './album';
import { dish } from './data';
import { Day } from './day';
import { FEASTS, MEDALS } from './feste';

const cafe = (change: Partial<Data> = {}) => { const p = new Progress(openSave<Data>('t', FRESH, {}, null)); Object.assign(p.data, { day: 12, rep: 4000, coins: 5000, recipes: ['kaffee', 'schnecke', 'haus'], menu: ['kaffee', 'haus'], toppings: ['sahne'] }, change); return p; };

describe('the house cake', () => {
  it('takes its name, price and taste from the parts, and pays for a part once', () => {
    const p = cafe(), plain = dish('haus').price;
    expect(p.part('glaze', 'minze')).toBe(true);
    const left = p.data.coins;
    expect(left).toBeLessThan(5000);
    expect(dish('haus').price).toBeGreaterThan(plain);
    expect(dish('haus').tags).toContain('kalt');
    p.part('glaze', 'erdbeer'); p.part('glaze', 'minze');
    expect(p.data.coins).toBe(left);
    p.christen('   '); expect(dish('haus').name.trim()).not.toBe('');
    p.christen('x'.repeat(60)); expect(dish('haus').name.length).toBeLessThanOrEqual(18);
  });
});

describe('feasts', () => {
  it('cost their fee, count guests who never got in, and pay each medal once', () => {
    const p = cafe(), fee = p.feastCost, day = new Day(p.invite()!);
    expect(p.data.coins).toBe(5000 - fee);
    p.data.wishes = makeWishes(new Rng(1), { day: 12, level: p.level, menu: p.data.menu, toppings: p.data.toppings });
    expect(p.data.wishes).toHaveLength(3);
    Object.assign(day.s.stats, { due: 10, points: 40 });
    const early = p.finish(day.s.stats, undefined, 30);
    expect(early.feast!.medal).toBe(0);
    expect(early.wishes).toHaveLength(0);
    const gold = p.finish(day.s.stats, undefined, 0);
    expect(gold.feast).toMatchObject({ medal: 3, gift: FEASTS[p.data.place].prize });
    expect(gold.feast!.prize).toBeGreaterThan(0);
    expect(p.finish(day.s.stats, undefined, 0).feast).toMatchObject({ medal: 3, prize: 0, gift: null });
    expect(MEDALS).toEqual([...MEDALS].sort((a, b) => a - b));
  });
  it('hide orders in the dark until they are lit', () => {
    const p = cafe({ place: 'stadt' }), day = new Day(p.invite()!), dt = 1 / 60;
    let g; for (let i = 0; i < 60 * 40 && !(g = day.s.guests.find((q) => q.phase === 'wait' && !day.readable(q))); i++) day.step(dt);
    expect(g).toBeDefined();
    expect(day.light(g!.id)).toBe(true);
    expect(day.readable(g!)).toBe(true);
    expect(day.light(g!.id)).toBe(false);
  });
});
