import { expect, test } from 'vitest';
import { Bot } from './bot';
import { GAUGE, H, SHIP_IDS, W, type ShipId } from './data';
import { STAGES, endless } from './stages';
import { World, type Setup, type Stage } from './world';

const still: Stage = { theme: 'staub', sections: [{ waves: [{ at: 1e6, foe: 'wollmaus', n: 1, gap: 0, path: () => () => [0, -50] }] }] };
const make = (o: Partial<Setup> = {}, stage = still) => { const w = new World(stage, { ship: 'wanda', scent: 'keiner', shelf: {}, rank: 0, seed: 1, ...o }); w.safe = 0; return w; };
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) w.step(1 / 60, 0, 0); };

test('a near miss counts once and fills foam and shine', () => {
  const w = make(); w.gauge = 0;
  w.bullet(w.x + 9, w.y - 60, Math.PI / 2, 90); run(w, 1.5);
  expect([w.graze, w.hits]).toEqual([1, 0]); expect(w.gauge).toBeGreaterThan(1); expect(w.shine).toBeGreaterThan(1);
});
test('a hit costs a heart, shine and soap, and protects for a while', () => {
  const w = make(); w.power = 3; w.shine = 6;
  for (let i = 0; i < 4; i++) w.bullet(w.x, w.y - 30 - i * 25, Math.PI / 2, 90);
  run(w, 1.4);
  expect([w.hp, w.hits, w.power]).toEqual([2, 1, 2]); expect(w.shine).toBeLessThan(4);
});
test.each(SHIP_IDS)('the foam of %s turns bullets into stars', (ship: ShipId) => {
  const w = make({ ship });
  for (let i = 0; i < 40; i++) w.bullet(20 + (i % 8) * 24, w.y - 50 - Math.floor(i / 8) * 18, Math.PI / 2, 25);
  if (ship === 'okta') w.spawn('satellit', () => [W / 2, 180]);
  expect(w.releaseSpecial()).toBe(true); expect(w.gauge).toBe(0); run(w, 2.6);
  expect(w.swapped).toBeGreaterThan(5); expect(w.hits).toBe(0);
});
test('the ship stays on the field, however far the thumb goes', () => {
  const w = make(); for (let i = 0; i < 60; i++) w.step(1 / 60, 90, 90);
  expect(w.x).toBeLessThan(W); expect(w.y).toBeLessThan(H);
  w.step(1 / 60, -40, 0); w.step(1 / 60, 0, 0);
  // Pushing past the edge must not leave a dead zone on the way back.
  expect(w.x).toBeLessThan(W - 10);
});
test('scents bend their rule', () => {
  const salt = make({ scent: 'meersalz', shelf: { herz: 3 } }); expect(salt.maxHp).toBe(1);
  const mint = make({ scent: 'minze' }); mint.bullet(mint.x, mint.y - 20, Math.PI / 2, 90); run(mint, 0.5); expect(mint.zones.length + (GAUGE - mint.gauge)).toBeGreaterThan(0);
  const soap = make({ scent: 'kernseife' }); expect(soap.releaseSpecial()).toBe(false);
});
test('a killed tab goes on at the start of the section with everything earned', () => {
  for (const [stage, again] of [[{ theme: 'milch', sections: STAGES[5].sections }, { theme: 'milch', sections: STAGES[5].sections }], [endless(9), endless(9)]] as [Stage, Stage][]) {
    const w = make({ seed: 9 }, stage), bot = new Bot(); w.hp = 3;
    while (w.section < 3) { const [x, y] = bot.move(w, 1 / 60); w.step(1 / 60, x, y); }
    const at = JSON.parse(JSON.stringify(w.checkpoint));
    if (again.more) for (let i = 1; i < 3; i++) again.sections.push(again.more(i));
    const b = new World(again, w.setup, at); run(b, 1.5);
    expect(b.section).toBe(3); expect(b.score).toBeGreaterThanOrEqual(at.score); expect(b.hp).toBe(at.hp); expect(b.power).toBe(at.power);
    expect(again.sections[3].waves.map((x) => x.foe)).toEqual(stage.sections[3].waves.map((x) => x.foe));
  }
});
