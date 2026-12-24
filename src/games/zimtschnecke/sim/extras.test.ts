import { describe, expect, it } from 'vitest';
import { Rng } from '@kit/math';
import { openSave } from '@kit/save';
import { FRESH, Progress, type Data } from '../progress';
import { STICKERS, makeWishes, wishHave } from './album';
import { Bot, SKILLS } from './bot';
import { Day, type DayState } from './day';
import { TALES, nextTale } from './geschichten';
import type { CharmId } from './nacht';

const cafe = (change: Partial<Data> = {}) => { const p = new Progress(openSave<Data>('t', FRESH, {}, null)); Object.assign(p.data, { day: 6, rep: 700, recipes: ['kaffee', 'schnecke'], menu: ['kaffee', 'schnecke'], toppings: ['sahne'] }, change); return p; };
const plate = (id: number, dish: 'kaffee' | 'schnecke', q: 1 | 2 | 3 = 3, tops: ['sahne'] | [] = []) => ({ id, dish, q, tops });
const withParcel = () => { const day = new Day(cafe().setup()); day.s.plan = []; day.s.post = []; day.s.parcel = { items: [{ dish: 'kaffee', q: 0 }, { dish: 'schnecke', q: 0 }], left: 20, max: 20 }; return day; };

describe('parcels', () => {
  it('take plain plates only, pay when full, and leave the tray free', () => {
    const day = withParcel();
    day.s.tray[0] = plate(1, 'kaffee', 3, ['sahne']);
    expect(day.packAll()).toBe(false);
    day.s.tray[0] = plate(2, 'kaffee');
    expect(day.missing('schnecke')).toBe(1);
    expect(day.serve(0)).toBe(true);
    expect(day.s.tray[0]).toBeNull();
    expect(day.s.stats.sales).toBe(0);
    day.s.tray[1] = plate(3, 'schnecke', 2);
    expect(day.packAll()).toBe(true);
    expect(day.s.parcel).toBeNull();
    expect(day.s.stats.parcels).toBe(1);
    expect(day.s.stats.sales).toBeGreaterThan(0);
  });
  it('do not keep the café open for ever', () => {
    const day = withParcel(); day.s.tray[0] = plate(1, 'kaffee'); day.serve(0);
    for (let i = 0; i < 60 * 22; i++) day.step(1 / 60);
    expect(day.s.parcel).toBeNull();
    expect(day.s.stats.parcels ?? 0).toBe(0);
    expect(day.s.stats.sales).toBeGreaterThan(0);
  });
});

describe('saves from before the post, the wishes and the album', () => {
  it('finish a day that was already running', () => {
    const p = cafe(), old = JSON.parse(JSON.stringify(new Day(p.setup()).snapshot())) as DayState;
    delete old.parcel; delete old.post;
    const day = new Day(p.setup(), old), bot = new Bot(SKILLS.casual, () => 0.5);
    for (let i = 0; i < 60 * 400 && !day.s.over; i++) { bot.step(day, 1 / 60); day.step(1 / 60); }
    expect(day.s.over).toBe(true);
    const r = p.finish(day.s.stats, new Rng(1));
    expect(Number.isFinite(p.data.coins + r.net + p.data.totals.parcels + p.data.totals.greeted)).toBe(true);
  });
  it('get new counters next to the old ones', () => {
    const old = JSON.parse(JSON.stringify({ ...FRESH, day: 9, coins: 77, totals: { served: 120, coins: 900 } })) as Partial<Data>;
    delete old.wishes; delete old.stickers; delete old.home;
    const box = new Map([['t', JSON.stringify({ v: 1, d: old })]]);
    const p = new Progress(openSave<Data>('t', FRESH, {}, { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } as unknown as Storage));
    expect(p.data.coins).toBe(77);
    expect(p.data.totals).toMatchObject({ served: 120, perfect: 0, parcels: 0 });
    expect(p.data.wishes).toHaveLength(3);
    expect(p.sticker('teller1')).toBe('ready');
    expect(p.glue('teller1')!.pay).toBeGreaterThan(0);
    expect(p.glue('teller1')).toBeNull();
  });
});

describe('wishes', () => {
  it('can be granted by a good day at every level', () => {
    for (const level of [2, 6, 12, 20, 30]) for (let seed = 1; seed < 30; seed++) for (const w of makeWishes(new Rng(seed), { day: 9, level, menu: ['kaffee', 'schnecke', 'waffel'], toppings: ['sahne'] })) {
      expect(w.n).toBeGreaterThan(0); expect(w.pay).toBeGreaterThan(0);
      expect(wishHave(w, { served: 99, perfect: 99, angry: 0, tops: 99, magic: 9, best: 99, tags: { [w.tag ?? 'warm']: 99 }, dishes: { [w.dish ?? 'kaffee']: 99 }, friends: {}, sales: 0, tips: 0, goods: 0, rep: 0, parcels: 9, greeted: 99 })).toBe(w.n);
    }
  });
  it('and stickers have unique names in the save', () => { expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length); });
});

describe('midnight', () => {
  const night = () => { const p = cafe({ rep: 9000, toppings: ['sahne'] }); return { p, day: new Day(p.midnight()) }; };
  it('gives a room for charms: one more plate, one more heart, and a mistake slept through', () => {
    const { day } = night(), n = day.s.night!, take = (id: CharmId) => { day.s.plan = []; day.s.guests = []; n.offer = [id]; expect(day.pick(id)).toBe(true); };
    const plates = day.s.tray.length;
    take('theke'); expect(day.s.tray).toHaveLength(plates + 1);
    take('herz'); expect(n.lives).toBe(4);
    take('muetze');
    const lose = () => { day.step(1 / 60); const g = day.s.guests[0]; Object.assign(g, { phase: 'wait', seat: 0, left: 0.001, max: 30 }); day.step(1 / 60); };
    day.s.plan = Array.from({ length: 9 }, () => ({ t: 0, kind: 'maus' as const }));
    lose(); expect(n.lives).toBe(4);
    day.s.guests = [{ ...day.s.guests[0] }]; lose(); expect(n.lives).toBe(3);
    const again = new Day(day.setup, day.snapshot());
    expect(again.k.tray).toBe(plates + 1);
  });
  it('keeps the till shut and hands out each present once', () => {
    const { p, day } = night(), coins = p.data.coins, n = { ...day.s.night!, round: 6, score: 900 };
    expect(p.dawn(n).won.map((w) => w.round)).toEqual([4, 6]);
    expect(p.data.coins).toBe(coins + 400);
    expect(p.data.store.nachtlaterne).toBe(1);
    expect(p.dawn(n).won).toHaveLength(0);
  });
});

describe('evening stories', () => {
  it('come one by one, only when both guests feel at home', () => {
    expect(nextTale([], () => 0)).toBeNull();
    expect(nextTale([], (k) => (k === 'maus' ? 4 : 0))).toBeNull();
    const told: string[] = []; for (let t; (t = nextTale(told, () => 4)); ) told.push(t.id);
    expect(new Set(told).size).toBe(TALES.length);
  });
});
