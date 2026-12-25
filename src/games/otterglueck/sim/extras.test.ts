import { Rng } from '@kit/math';
import { describe, expect, it } from 'vitest';
import { FRESH, Progress, type Data } from '../progress';
import { Angler, SKILLS, type Skill } from './bot';
import { REGION_IDS, type RegionId } from './data';
import { Deep } from './deep';
import { CUPS, Pokal, lent, prize, water } from './pokal';

/** Plays one cup the way the game runs it. */
function cup(region: RegionId, skill: Skill, seed: number) {
  const c = new Pokal(region), d = new Deep(water(region, seed * 77), lent(region), { night: region === 'stern', dusk: false, rain: false }), bot = new Angler(skill, new Rng(seed)), dt = 1 / 30; let golden = false;
  for (let i = 0; i < 9000; i++) {
    bot.step(d, dt); d.step(dt, bot.stick, bot.held); c.tick(dt, d);
    for (const e of d.events) { if (e.t === 'hook') golden = e.fish.id === c.gold; if (e.t === 'lost') c.lose(); if (e.t === 'landed' && e.catch) c.land(e.catch, golden); }
    const again = d.events.some((e) => e.t === 'end') || (d.phase === 'leap' && d.t > 0.95); d.events = [];
    if (c.over && d.phase !== 'fight') return c; if (again) d.again();
  }
  throw new Error('the cup never ends');
}
const fresh = (change: (d: Data) => void = () => {}) => { const data = structuredClone(FRESH); change(data); return new Progress({ data, write() {}, reset() {} }); };

describe('the cups', () => {
  /** Somebody who needs a second to see what is going on. */
  const slow: Skill = { react: 0.8, lean: 0.2, careful: 0.8 };
  for (const region of REGION_IDS) it(`${CUPS[region].name} gives bronze to the slow and keeps gold for the quick`, () => {
    const mean = (s: Skill) => [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => cup(region, s, seed).points).reduce((a, b) => a + b) / 8, [[, bronze], , [, gold]] = CUPS[region].rivals;
    expect(mean(slow)).toBeGreaterThan(bronze);
    // The bot never waits and never looks around, which people do.
    expect(mean(SKILLS.geuebt)).toBeGreaterThan(gold); expect(mean(SKILLS.geuebt)).toBeLessThan(gold * 1.6);
  });
  it('pay for every medal once', () => {
    const p = fresh();
    expect(p.noteCup('heimat', 520, 2).won).toBe(prize('heimat', 1) + prize('heimat', 2));
    expect(p.noteCup('heimat', 900, 3).won).toBe(prize('heimat', 3));
    expect(p.noteCup('heimat', 950, 3).won).toBe(0);
    expect(p.noteCup('heimat', 10, 0)).toEqual({ won: 0, record: false });
    expect(p.data.cups.heimat).toEqual({ best: 950, medal: 3 }); expect(p.data.pearls).toBe(prize('heimat', 1) + prize('heimat', 2) + prize('heimat', 3));
  });
});

describe('the hotel', () => {
  it('sells a piece once, moves it on its floor and hangs only what can hang', () => {
    const p = fresh((d) => { d.pearls = 200; });
    expect(p.furnish('heimat', 0, 'anker')).toBe(true); expect(p.data.pearls).toBe(20);
    expect(p.furnish('heimat', 2, 'anker')).toBe(true); expect(p.floor('heimat')).toEqual([null, null, 'anker', null, null]);
    expect(p.furnish('koralle', 1, 'anker')).toBe(true); expect(p.data.pearls).toBe(20);
    expect(p.furnish('heimat', 3, 'ananas')).toBe(false); expect(p.furnish('heimat', 0, 'wimpel')).toBe(false);
    expect(p.furnish('heimat', 1, 'stiefel')).toBe(false); expect(p.furnish('heimat', 1, 'sofa')).toBe(false);
    expect(p.data.pearls).toBe(20);
  });
  it('earns more tips with furniture, most with what the guests love', () => {
    const p = fresh((d) => { d.guests = { silberling: 1, gurkenaal: 1, pantoffel: 1, ringelbarsch: 1 }; d.things.push('anker'); }), bare = p.tipsPerDay;
    p.furnish('heimat', 0, 'anker'); expect(p.tipsPerDay).toBeGreaterThan(bare);
    p.furnish('koralle', 0, 'anker'); const same = p.tipsPerDay; p.furnish('koralle', 1, 'ananas'); expect(p.tipsPerDay).toBe(same);
  });
});
