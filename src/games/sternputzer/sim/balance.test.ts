import { expect, test } from 'vitest';
import { Bot } from './bot';
import { SHIP_IDS, WORLD_RANK, type ShipId } from './data';
import { MEDALS } from './medals';
import { STAGES, daily, endless, parade, type StageDef } from './stages';
import { World, type Stage } from './world';

function fly(stage: Stage, ship: ShipId, rank: number, o: ConstructorParameters<typeof Bot>[0] = {}, hearts = 3, most = 420) {
  const w = new World(stage, { ship, scent: 'keiner', shelf: {}, rank, seed: 3 }), bot = new Bot(o);
  w.hp = w.maxHp = hearts;
  while (w.phase === 'play' && w.time < most) { const [x, y] = bot.move(w, 1 / 60); w.step(1 / 60, x, y); w.events = []; }
  return w;
}
const of = (s: StageDef): Stage => ({ theme: s.world, sections: s.sections });
const results = new Map(STAGES.map((s) => [s.id, SHIP_IDS.map((ship) => fly(of(s), ship, WORLD_RANK[s.world]))]));

test('every flight can be won with three hearts by every ship', () => {
  const lost = STAGES.flatMap((s) => results.get(s.id)!.flatMap((w, i) => (w.phase === 'won' ? [] : [`${s.id} ${SHIP_IDS[i]} section ${w.section}`])));
  expect(lost).toEqual([]);
});
test('every star piece can be won', () => {
  const missing = STAGES.flatMap((s) => { const got = new Set(results.get(s.id)!.flatMap((w) => w.gold)); return Array.from({ length: s.pieces }, (_, i) => i).filter((i) => !got.has(i)).map((i) => `${s.id} piece ${i}`); });
  expect(missing).toEqual([]);
});
test('medals fit what a decent pilot scores: bronze is given, gold is not', () => {
  const odd = STAGES.flatMap((s) => { const mean = results.get(s.id)!.reduce((n, w) => n + w.score, 0) / SHIP_IDS.length, [bronze, , gold] = MEDALS[s.id]; return mean > bronze && mean < gold ? [] : [`${s.id} ${Math.round(mean)}`]; });
  expect(odd).toEqual([]);
});
test('a slow pilot who sees late still gets through the first world', () => {
  for (const s of STAGES.filter((x) => x.world === 'staub')) expect(fly(of(s), 'wanda', 0, { eyes: 0.3, every: 0.3, pace: 120 }).phase, s.id).toBe('won');
});
test('the shining round can be won too', () => {
  for (const s of STAGES.filter((x) => x.id.endsWith('-3') || x.boss)) expect(fly(of(s), 'wanda', WORLD_RANK[s.world] + 1, {}, 5).phase, s.id).toBe('won');
}, 30000);
test('flights of the day, the parade and the endless flight run through', () => {
  for (let d = 1; d <= 6; d++) expect(fly(daily(20270100 + d), SHIP_IDS[d % 5], 0.4, {}, 9).phase, `day ${d}`).toBe('won');
  expect(fly(parade(), 'wanda', 0.4, {}, 20, 900).phase).toBe('won');
  const w = fly(endless(5), 'okta', 0, {}, 99, 260);
  expect(w.phase).toBe('play'); expect(w.section).toBeGreaterThan(12);
}, 30000);
