import { expect, test } from 'vitest';
import { think } from './bot';
import { TIERS } from './kart';
import { Race, type Setup } from './race';
import { TRACKS } from './tracks';

const setup = (o: Partial<Setup> = {}): Setup => ({ track: 'butterblume', cls: 'flott', racer: 'kruemel', body: 'seifenkiste', mode: 'race', seed: 11, ...o });
const go = (r: Race, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60; i++) { each?.(); r.step(1 / 60); } };
/** Lets a clever bot hold the player's wheel. */
const steer = (r: Race, drift = true) => () => { const d = think(r, r.me, 1 / 60); r.input = { ...d, drift: d.drift && drift, use: false }; };
const home = (r: Race, each: () => void) => { r.me.skill = 1; while (!r.me.finish && r.time < 300) { each(); r.step(1 / 60); } return r.me.finish; };

test('drifting beats driving straight on most tracks', () => {
  const won = TRACKS.map((t) => { const time = (drift: boolean) => { const r = new Race(setup({ track: t.id, mode: 'time' })); return home(r, steer(r, drift)); }; return time(false) - time(true); });
  expect(won.filter((s) => s > 1).length).toBeGreaterThanOrEqual(9);
}, 40000);

test('a stored race goes on exactly as it would have', () => {
  const a = new Race(setup()); go(a, 30, steer(a));
  const b = new Race(a.setup, JSON.parse(JSON.stringify(a.snapshot())));
  go(a, 15, steer(a)); go(b, 15, steer(b));
  expect(b.karts.map((k) => [k.prog, k.place, k.item])).toEqual(a.karts.map((k) => [k.prog, k.place, k.item]));
});

test('somebody who never touches the screen is helped home, but does not win', () => {
  const r = new Race(setup({ cls: 'ruhig' })); while (!r.me.finish && r.time < 300) r.step(1 / 60);
  expect(r.me.finish).toBeGreaterThan(0);
  expect(r.results().findIndex((x) => x.k.id === 0)).toBeGreaterThan(3);
});

test.each([[2.2, false], [0.9, true], [0.3, true]])('pressing %s s before the start gives a flying start: %s', (before, flying) => {
  const r = new Race(setup({ mode: 'time' })); while (r.time < 0.1) { r.held = r.time > -before; r.step(1 / 60); }
  expect(r.events.some((e) => e.t === 'rocketstart')).toBe(flying);
});

test('a turbo needs patience: letting go too early gives nothing', () => {
  const boost = (hold: number) => { const r = new Race(setup({ mode: 'time' })); go(r, 6, steer(r, false)); r.me.boost = 0; let t = 0; while (r.me.charge < hold && t++ < 400) { r.input = { steer: -0.4, drift: true, use: false, back: false, brake: false }; r.me.rough = 0; r.step(1 / 60); } r.input.drift = false; r.me.boost = 0; r.step(1 / 60); return r.me.boost; };
  expect(boost(TIERS[0] * 0.6)).toBe(0);
  expect(boost(TIERS[1] + 0.05)).toBeGreaterThan(boost(TIERS[0] + 0.05));
});

test('the bubble takes one hit, a second one counts', () => {
  const r = new Race(setup()); go(r, 8); const k = r.karts[3]; k.shield = 5; k.safe = k.star = k.rocket = k.rescue = 0;
  expect(r.hurt(k, 0, 'knaeuel')).toBe(false); expect(k.spin).toBe(0);
  k.safe = 0; expect(r.hurt(k, 0, 'knaeuel')).toBe(true); expect(k.spin).toBeGreaterThan(0);
});

test('strong items are for those who are behind', () => {
  const count = (id: number) => { const r = new Race(setup()); go(r, 12, steer(r)); const k = id ? r.order.at(-1)! : r.order[0]; let strong = 0; for (let i = 0; i < 600; i++) { r.give(k); if (['stern', 'karotte', 'wolke', 'biene'].includes(k.item!)) strong++; } return strong / 600; };
  expect(count(0)).toBe(0); expect(count(1)).toBeGreaterThan(0.25);
});

test('in the knockout the last one flies again and again until one is left', () => {
  const r = new Race(setup({ mode: 'knock' })), out: number[] = []; let last = -1, end = 0;
  while (r.left > 1 && r.time < 200) {
    last = r.order[r.left - 1].id; steer(r)(); r.step(1 / 60);
    for (const e of r.events) { if (e.t === 'out') { expect(e.k).toBe(last); out.push(e.k); } if (e.t === 'finish') end = e.place; }
    r.events.length = 0;
  }
  expect(new Set(out).size).toBe(7); expect(r.time).toBeLessThan(110);
  // Whoever flew last comes second, and the player hears about their own place.
  expect(r.results().map((x) => x.k.id)).toEqual([r.order[0].id, ...out.reverse()]);
  expect(end).toBe(r.results().findIndex((x) => x.k.id === 0) + 1);
  const b = new Race(r.setup, JSON.parse(JSON.stringify(r.snapshot()))); go(b, 5); expect(b.left).toBe(1);
});
test('two players each drive their own kart and both get a place', () => {
  const r = new Race({ track: 'butterblume', cls: 'ruhig', racer: 'kruemel', body: 'seifenkiste', mode: 'race', second: { racer: 'mochi', body: 'teetasse' }, seed: 5 }), done: number[] = [];
  expect(r.players.map((k) => k.racer)).toEqual(['kruemel', 'mochi']); expect(new Set(r.karts.map((k) => k.racer)).size).toBe(r.karts.length);
  while (r.time < 200 && done.length < 2) { r.players.forEach((k, i) => { if (!k.finish) r.inputs[i] = think(r, k, 1 / 60); }); r.step(1 / 60); for (const e of r.events) if (e.t === 'finish' && r.karts[e.k].human) done.push(e.k); r.events.length = 0; }
  expect([...done].sort()).toEqual([0, 1]); expect(r.players[0].place).not.toBe(r.players[1].place);
});
