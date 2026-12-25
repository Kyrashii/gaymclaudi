import { describe, expect, it } from 'vitest';
import { Rng } from '@kit/math';
import { openSave } from '@kit/save';
import { FRESH, Progress, type Data } from '../progress';
import { Bot, SKILLS, type Skill } from './bot';
import { DISH_IDS, FURNITURE_IDS, HELPER_IDS, PLACE_ORDER, TOPPING_IDS, dish, furniture, type PlaceId, type UpgradeId } from './data';
import { Day } from './day';
import { FEASTS, MEDALS } from './feste';
import { ownsPart, partKeys, partOf } from './haus';
import { cosiness, freeSpot } from './room';

const playDay = (p: Progress, skill: Skill, rng: Rng) => {
  const day = new Day(p.setup()), bot = new Bot(skill, () => rng.next());
  for (let i = 0; i < 60 * 400 && !day.s.over; i++) { bot.step(day, 1 / 60); day.step(1 / 60); day.events = []; }
  expect(day.s.over, `day ${p.data.day} never ends`).toBe(true);
  return day;
};
/** Shops like a sensible player: kitchen first, then chairs, then pretty things. */
function shop(p: Progress) {
  const keep = 15, can = (n: number) => p.data.coins - keep >= n;
  for (const u of ['karte', 'eisen', 'schuessel', 'raum', 'tablett', 'ofen', 'glut', 'team', 'platte', 'kanne', 'besen', 'zauber'] as UpgradeId[]) { const s = p.nextStep(u); if (s && can(s.cost)) p.upgrade(u); }
  for (const t of TOPPING_IDS) if (can(60)) p.buyTopping(t);
  const worth = (d: (typeof DISH_IDS)[number]) => dish(d).price + (dish(d).tags.includes(({ wald: 'warm', bucht: 'kalt', stadt: 'creme', berg: 'warm', sterne: 'zauber', blueten: 'frucht' } as const)[p.data.place]) ? 6 : 0);
  for (const d of DISH_IDS) if (can(dish(d).cost)) p.learn(d);
  // Best menu that uses every station.
  const best = [...p.data.recipes].sort((a, b) => worth(b) - worth(a)), menu: typeof best = [];
  for (const pass of [1, 2]) for (const d of best) if (!menu.includes(d) && menu.length < p.k.menu && menu.filter((m) => dish(m).station === dish(d).station).length < pass) menu.push(d);
  p.data.menu = menu;
  if (p.data.recipes.includes('haus')) for (const k of ['form', 'glaze', 'deco'] as const) for (const id of partKeys(k)) if (!ownsPart(p.data.house, k, id) && can(partOf(k, id).cost * 1.8)) { p.part(k, id); break; }
  for (const h of HELPER_IDS) { const c = p.helperCost(h); if (c !== null && can(c * 1.5)) p.hire(h); }
  const put = (id: (typeof FURNITURE_IDS)[number]) => { const at = freeSpot(p.data.room, id); if (!at || !p.data.store[id]) return false; p.data.room.items.push(at); p.data.store[id]!--; return true; };
  for (const id of FURNITURE_IDS) if (p.data.store[id]) put(id);
  const seats = p.data.room.items.reduce((n, i) => n + (furniture(i.id).seats?.length ?? 0), 0), want = Math.min(12, 3 + p.level * 0.7);
  if (seats < want && freeSpot(p.data.room, 'tisch_wald') && can(45) && p.buy('tisch_wald')) put('tisch_wald');
  for (const id of [...FURNITURE_IDS].reverse()) { const f = furniture(id); if (!f.seats && !f.gift && can(f.cost * 1.6) && !p.data.room.items.some((i) => i.id === id) && freeSpot(p.data.room, id) && p.buy(id)) put(id); }
  for (const id of PLACE_ORDER) { const c = p.pupilCost(id); if (c !== null && can(c * 1.5)) p.teach(id); }
  p.keepGoals();
}
function campaign(skill: Skill, days: number, seed = 1) {
  const p = new Progress(openSave<Data>('t', FRESH, {}, null)), rng = new Rng(seed), log: { day: number; level: number; coins: number; net: number; served: number; angry: number; place: PlaceId; cosy: number; perfect: number }[] = [];
  for (let i = 0; i < days; i++) {
    const { s } = playDay(p, skill, rng), r = p.finish(s.stats, rng);
    shop(p);
    log.push({ day: i + 1, level: p.level, coins: p.data.coins, net: r.net, served: s.stats.served, angry: s.stats.angry, place: p.data.place, cosy: cosiness(p.data.room).total, perfect: s.stats.perfect });
    if (p.next) { p.travel(p.next, rng); }
  }
  return { p, log };
}

/** Each of these plays weeks of café days, which takes long next to a row of busy browsers. */
const LONG = { timeout: 60000 };

describe('a whole career', LONG, () => {
  it('lets a relaxed player see every place, but not in one evening', () => {
    const { p, log } = campaign(SKILLS.casual, 75);
    if (process.env.LOG) console.table(log);
    const reach = (pl: PlaceId) => log.findIndex((l) => l.place === pl) + 1;
    expect(p.data.far).toBe('blueten');
    expect(reach('bucht')).toBeGreaterThan(4);
    expect(reach('bucht')).toBeLessThan(13);
    expect(reach('sterne')).toBeGreaterThan(25);
    expect(PLACE_ORDER.every((pl) => pl === 'wald' || reach(pl) > 0)).toBe(true);
  });
  it('keeps coins worth earning until all six young snails carry a café', () => {
    const { p, log } = campaign(SKILLS.casual, 105), rich = log.findIndex((l) => l.coins > 60000);
    if (process.env.LOG) console.log('Schneckenkinder', p.data.pupils, 'reich ab Tag', rich + 1, 'Überraschungen', p.data.totals.fun, p.data.met);
    expect(p.allTaught).toBe(true);
    expect(log.slice(0, 75).every((l) => l.coins < 60000)).toBe(true);
    expect(p.reunite()).toBe('familienbild'); expect(p.reunite()).toBeNull();
  });
  it('never strands a beginner without money or guests', () => {
    const { log } = campaign(SKILLS.child, 16, 3);
    if (process.env.LOG) console.table(log);
    expect(log.filter((l) => l.net <= 0).length).toBeLessThan(2);
    expect(log.at(-1)!.level).toBeGreaterThan(3);
    expect(log[0].angry).toBe(0);
  });
  it('gives feasts that a child survives and only care turns to gold', () => {
    for (const [i, place] of PLACE_ORDER.entries()) {
      const { p } = campaign(SKILLS.casual, [9, 16, 24, 32, 42, 60][i], 2), medals = (skill: Skill) => [1, 2, 3, 4, 5].map((seed) => {
        Object.assign(p.data, { place }); p.data.tomorrow.seed = seed;
        const day = new Day({ ...p.setup(), event: 'normal', feast: true }), rng = new Rng(seed), bot = new Bot(skill, () => rng.next());
        for (let k = 0; k < 60 * 400 && !day.s.over; k++) { bot.step(day, 1 / 60); day.step(1 / 60); day.events = []; }
        expect(day.s.over, place).toBe(true);
        return (day.s.stats.points ?? 0) / (4 * day.s.stats.due!);
      }), mean = (a: number[]) => a.reduce((x, y) => x + y) / a.length, [child, casual, pro] = [SKILLS.child, SKILLS.casual, SKILLS.pro].map((s) => mean(medals(s)));
      expect(child, place).toBeLessThan(casual); expect(casual, place).toBeGreaterThan(MEDALS[0]); expect(child, place).toBeLessThan(MEDALS[2]); expect(pro, place).toBeGreaterThan(MEDALS[2]);
      if (process.env.LOG) console.log(FEASTS[place].name, p.level, child.toFixed(2), casual.toFixed(2), pro.toFixed(2));
    }
  });
  it('rewards skill', () => {
    const sum = (s: Skill) => campaign(s, 14, 5).log.reduce((n, l) => n + l.net, 0);
    expect(sum(SKILLS.pro)).toBeGreaterThan(sum(SKILLS.child) * 1.3);
  });
});

describe('the midnight café', LONG, () => {
  it('lasts longer in better hands, and ends for everybody', () => {
    const rows: string[] = [], nights = (days: number, skill: Skill) => {
      const { p } = campaign(SKILLS.casual, days, 2);
      return Array.from({ length: 10 }, (_, i) => i + 1).map((seed) => {
        const day = new Day({ ...p.midnight(), seed }), rng = new Rng(seed), bot = new Bot(skill, () => rng.next());
        for (let k = 0; k < 60 * 3600 && !day.s.over; k++) { const { offer } = day.s.night!; if (offer) day.pick(rng.pick(offer)); bot.step(day, 1 / 60); day.step(1 / 60); day.events = []; }
        expect(day.s.over).toBe(true);
        return { round: day.s.night!.round, score: day.s.night!.score, time: day.s.time };
      });
    }, mean = (a: number[]) => a.reduce((x, y) => x + y) / a.length;
    for (const days of [12, 45]) {
      const [child, casual, pro] = [SKILLS.child, SKILLS.casual, SKILLS.pro].map((s) => nights(days, s)), r = (l: typeof child) => mean(l.map((x) => x.round));
      rows.push(...[child, casual, pro].map((l) => `Nacht ${days}: ${l.map((x) => x.round).join(' ')}  Punkte ${Math.round(mean(l.map((x) => x.score)))}  ${Math.round(mean(l.map((x) => x.time)))} s`));
      if (process.env.LOG) continue;
      expect(r(child)).toBeGreaterThan(1.5); expect(r(casual)).toBeGreaterThan(r(child)); expect(r(pro)).toBeGreaterThan(r(casual) + 1);
    }
    if (process.env.LOG) console.log(rows.join('\n'));
  });
});
