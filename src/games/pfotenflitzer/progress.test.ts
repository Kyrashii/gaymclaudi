import { beforeEach, expect, test } from 'vitest';
import { openSave } from '@kit/save';
import { Book, hatOpen, medalTimes, Tape } from './progress';
import { Race } from './sim/race';

let store: Map<string, string>;
const open = () => new Book({ save: (key, defaults, o) => openSave(key, defaults, o, { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) }) });
beforeEach(() => { store = new Map(); });
/** A race that ends with the player on the given place. */
function ended(setup: Race['setup'], place: number, time = 90) { const r = new Race(setup); r.karts.forEach((k, i) => { k.laps = [30, 30, 30]; k.finish = i === 0 ? time : time + (i < place ? -i : i); }); return r; }

test('three good races win the cup, open the next one and survive a closed tab in between', () => {
  let b = open(), run = b.startCup('wiese', 'ruhig'); b.store('cup', null, run);
  expect(b.cupOpen('kueste')).toBe(false);
  for (let i = 0; i < 3; i++) {
    b = open(); run = b.running.data.cup!; expect(run.round).toBe(i);
    const out = b.finish(ended(b.cupSetup(run), 1), 'cup', run);
    expect(out.place).toBe(1); expect(out.opened).toEqual(i === 2 ? ['Muschel-Cup'] : []);
  }
  b = open(); expect(b.p.cups['ruhig:wiese']).toBe(1); expect(b.cupOpen('kueste')).toBe(true); expect(b.running.data.cup).toBeNull(); expect(b.p.taler).toBeGreaterThan(80);
});
test('a worse cup later does not take the trophy away', () => {
  const b = open(); b.p.cups['ruhig:wiese'] = 1; const run = b.startCup('wiese', 'ruhig');
  for (let i = 0; i < 3; i++) b.finish(ended(b.cupSetup(run), 8), 'cup', run);
  expect(b.p.cups['ruhig:wiese']).toBe(1);
});
test('medals pay once each', () => {
  const b = open(), [gold, silver] = medalTimes('butterblume'), go = (t: number) => { const o = b.finish(ended({ track: 'butterblume', cls: 'flott', racer: 'kruemel', body: 'seifenkiste', mode: 'time' }, 1, t), 'time', null); return { medal: o.medal, pay: o.pay.filter((p) => /medaille/.test(p.what)).reduce((a, p) => a + p.n, 0) }; };
  expect(go(silver)).toEqual({ medal: 2, pay: 30 }); expect(go(silver - 0.1)).toEqual({ medal: 2, pay: 0 }); expect(go(gold)).toEqual({ medal: 1, pay: 40 });
});
test('the race of the day is the same all day and pays its bonus once', () => {
  const b = open(), { day: _d, ...s } = b.daily(); expect(b.daily('2026-12-24')).toEqual(open().daily('2026-12-24'));
  const bonus = () => b.finish(ended(s, 4), 'daily', null).pay.some((p) => p.what === 'Rennen des Tages');
  expect([bonus(), bonus()]).toEqual([true, false]);
});
test('racers cost what they cost', () => {
  const b = open(); b.p.taler = 200; expect(b.buy('racer', 'wanda')).toBe(false); expect(b.buy('racer', 'lotte')).toBe(true); expect(b.p.taler).toBe(50); expect(b.buy('racer', 'lotte')).toBe(true); expect(b.p.taler).toBe(50);
});
test('the ghost drives where the tape says, also across a full turn', () => {
  const t = new Tape(); for (let i = 0; i < 60; i++) t.add(i / 6, 0, 0, i < 30 ? 3.1 : -3.1, 1 / 60);
  const g = Tape.at(t.path, 0.45)!; expect(g.x).toBeCloseTo(4.5, 0); expect(Math.cos(g.a)).toBeLessThan(-0.99); expect(Tape.at(t.path, 50)).toBeNull();
});
test('a save from before the dragon cup keeps everything it had', () => {
  const gold = Object.fromEntries(['wiese', 'kueste', 'naschi', 'sterne'].map((c) => [`rasant:${c}`, 1]));
  store.set('progress', JSON.stringify({ v: 1, d: { taler: 77, racers: ['kruemel', 'lotte'], bodies: ['seifenkiste'], racer: 'lotte', body: 'seifenkiste', cls: 'spiegel', cups: gold, tasks: ['trick'], stats: { races: 40, wins: 20 } } }));
  const b = open(); expect(b.p.taler).toBe(77); expect(b.p.racer).toBe('lotte'); expect(b.p.stats).toMatchObject({ races: 40, knock: 0 });
  expect(b.classOpen('spiegel')).toBe(true); expect(b.cupOpen('drachen')).toBe(true);
  // Tasks done long ago hand out their hats as well.
  expect([hatOpen(b.p, 'flieger'), hatOpen(b.p, 'krone'), hatOpen(b.p, 'party')]).toEqual([true, false, false]);
  expect(b.buy('hat', 'krone')).toBe(false); expect(b.buy('hat', 'party')).toBe(true); expect(hatOpen(open().p, 'party')).toBe(true);
});
test('exam stars only grow, pay once, and a lost duel brings nobody along', () => {
  const b = open(), run = (id: string, set: (r: Race) => void) => { const r = new Race(b.examSetup(id)); set(r); return b.finish(r, 'exam', null); };
  const coins = (n: number) => run('wiese-taler', (r) => { r.job!.coins = n; r.me.finish = 45; });
  const [one, , three] = [30, 55, 75];
  expect(coins(one).exam!.stars).toBe(1); expect(coins(three).pay[0].n).toBe(24); expect(coins(one).pay[0].what).toBe('Geübt'); expect(open().p.exams['wiese-taler']).toBe(3);
  const duel = (lead: number) => run('kueste-duell', (r) => { r.me.finish = 80; r.karts[1].finish = 80 + lead; });
  expect(duel(-1).joined).toBeUndefined(); expect(b.p.racers).not.toContain('frack');
  expect(duel(1).joined).toBe('frack'); expect(open().p.racers).toContain('frack'); expect(duel(5).joined).toBeUndefined();
});
test('an exam or a time trial leaves a cup under way alone', () => {
  const b = open(); b.store('cup', null, b.startCup('wiese', 'ruhig'));
  const r = new Race(b.examSetup('wiese-tore')); r.me.finish = 50; b.finish(r, 'exam', null);
  b.finish(ended({ track: 'butterblume', cls: 'flott', racer: 'kruemel', body: 'seifenkiste', mode: 'time' }, 1), 'time', null);
  expect(open().running.data.cup?.cup).toBe('wiese');
});
test('rivals ease off after two bad races, and one good race ends it', () => {
  const b = open(), single = { track: 'butterblume', cls: 'flott', racer: 'kruemel', body: 'seifenkiste', mode: 'race' } as const, go = (place: number) => { b.finish(ended(single, place), 'single', null); return b.ease; };
  expect([go(7), go(6), go(8), go(8), go(3)]).toEqual([0, 1, 2, 2, 0]);
});
test('a race for two pays, but touches no record, no cup under way and no streak', () => {
  const b = open(), run = b.startCup('wiese', 'ruhig'); b.store('cup', null, run); b.p.unlucky = 2; const had = structuredClone({ best: b.p.best, wins: b.p.stats.wins, taler: b.p.taler });
  b.together(ended({ track: 'butterblume', cls: 'ruhig', racer: 'fauch', body: 'komet', mode: 'race', second: { racer: 'pips', body: 'wanne' } }, 1));
  expect(b.p.taler).toBeGreaterThan(had.taler); expect({ best: b.p.best, wins: b.p.stats.wins }).toEqual({ best: had.best, wins: had.wins }); expect(b.p.unlucky).toBe(2); expect(open().running.data.cup).not.toBeNull(); expect(b.p.racers).not.toContain('fauch');
});
