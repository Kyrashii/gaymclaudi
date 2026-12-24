import { expect, test } from 'vitest';
import { PROPS } from './ground';
import { PERK_IDS, PERKS } from './perks';
import { STAGES, endless } from './stages';
import { Bot } from './bot';
import { W } from './data';
import { World, type PropKind, type Setup, type Stage } from './world';

const still = (): Stage => ({ theme: 'staub', sections: [{ waves: [{ at: 1e6, foe: 'wollmaus', n: 1, gap: 0, path: () => () => [0, -50] }] }] });
const make = (o: Partial<Setup> = {}) => { const w = new World(still(), { ship: 'wanda', scent: 'keiner', shelf: {}, rank: 0, seed: 1, ...o }); w.safe = 0; w.x = w.tx = 40; return w; };
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) w.step(1 / 60, 0, 0); };
const down = Math.PI / 2;

test('a ball of fluff keeps the bullets it catches and gives them back as stars', () => {
  const w = make(); w.prop('fluse', 150, 200);
  for (let i = 0; i < 6; i++) w.bullet(150, 170 - i * 8, down, 90);
  run(w, 1.2);
  expect(w.bullets).toHaveLength(0); expect(w.props[0].ate).toBe(6);
  w.x = w.tx = w.props[0].x; run(w, 1.5);
  expect(w.props).toHaveLength(0); expect(w.items.length + w.dust).toBeGreaterThanOrEqual(12);
});
test('fluff next to fluff bursts along', () => {
  const w = make(); w.prop('fluse', 40, 180); w.prop('fluse', 90, 180); w.prop('fluse', 190, 180); run(w, 1.6);
  expect(w.props).toHaveLength(1); expect(w.props[0].x).toBeGreaterThan(150);
});
test('bullets crawl through milk and are themselves again behind it', () => {
  const w = make(); w.prop('pfuetze', 150, 150); w.bullet(150, 150, down, 80); w.bullet(200, 150, down, 80); run(w, 0.5);
  const [inside, free] = w.bullets; expect(inside.y - 150).toBeLessThan((free.y - 150) * 0.6); expect(inside.sp).toBe(80);
});
test('scrap can be pushed into a foe, and it hurts there', () => {
  const w = make(); w.prop('schrott', 40, 200); const f = w.spawn('satellit', () => [40, 120]); run(w, 3);
  expect(f.hp).toBeLessThan(f.max * 0.7);
  // Nothing gets past it.
  const b = make(); b.prop('schrott', 40, 230); b.bullet(40, 180, down, 90); run(b, 1); expect([b.hits, b.bullets.length]).toEqual([0, 0]);
});
test('a glass drop turns one shot into three', () => {
  const hits = (drop: boolean) => { const w = make(); if (drop) w.prop('tropfen', 40, 220); run(w, 0.5); return w.shots.length; };
  expect(hits(true)).toBeGreaterThan(hits(false) * 1.4);
});
test('ice costs a heart to touch and breaks under the stream', () => {
  const w = make(); w.prop('eis', 40, 200); run(w, 2.5); expect([w.props.length, w.hits]).toEqual([0, 0]);
  const b = make(); b.prop('eis', b.x, b.y - 4); run(b, 0.1); expect(b.hits).toBe(1);
});
test('a whirl swallows dirt that passes and tugs at the ship', () => {
  const w = make(); w.x = w.tx = 90; w.prop('sog', 150, 290); w.bullet(170, 200, down, 60); const x = w.x; run(w, 2);
  expect(w.props[0].ate).toBe(1); expect(w.x).toBeGreaterThan(x + 3);
});
test('no wall of ice is closed, and nothing hangs over the edge', () => {
  for (const s of STAGES) for (const sec of s.sections) for (const p of sec.props ?? []) {
    if (p.kind === 'eis') expect(p.xs.length, s.id).toBeLessThan(7);
    for (const x of p.xs) { expect(x, s.id).toBeGreaterThan(PROPS[p.kind].r * 0.9); expect(x, s.id).toBeLessThan(W - PROPS[p.kind].r * 0.9); }
  }
  const kinds = new Set(STAGES.flatMap((s) => s.sections.flatMap((x) => (x.props ?? []).map((p) => p.kind))));
  expect(kinds.size).toBe((Object.keys(PROPS) as PropKind[]).length);
});

const flight = (seed: number, until: (w: World) => boolean) => {
  const w = new World(endless(seed), { ship: 'wanda', scent: 'keiner', shelf: {}, rank: 0, seed }), bot = new Bot(); w.hp = 99;
  while (!until(w) && w.time < 900) { const [x, y] = bot.move(w, 1 / 60); w.step(1 / 60, x, y); w.events = []; }
  return w;
};
test('an endless flight waits for a choice, and a killed tab does not ask twice', () => {
  const w = flight(4, (q) => !!q.choice), list = [...w.choice!];
  expect(w.section).toBe(2); expect(new Set(list).size).toBe(3);
  const t = w.time; run(w, 1); expect(w.time).toBe(t);
  w.choose(list[1]); expect([w.choice, w.section, w.perk(list[1])]).toEqual([null, 3, 1]);
  const stage = endless(4); for (let i = 1; i < 3; i++) stage.sections.push(stage.more!(i));
  const b = new World(stage, w.setup, JSON.parse(JSON.stringify(w.checkpoint))); run(b, 2);
  expect([b.choice, b.section, b.perk(list[1])]).toEqual([null, 3, 1]);
});
test('finds are never offered beyond their use, and the sky changes after a boss', () => {
  const w = make(); for (const id of PERK_IDS) w.perks[id] = PERKS[id].most; w.perks.heiss = 0;
  expect((w as unknown as { offer(): string[] }).offer()).toEqual(['heiss']);
  const s = endless(2); expect([s.themeAt!(6), s.themeAt!(7), s.themeAt!(42)]).toEqual(['staub', 'milch', 'staub']);
});
test('a sponge and a giant bubble turn dirt into stars, lasting shine holds', () => {
  const w = make(); w.perks = { schwamm: 3, riese: 1, glanz: 2 }; w.shine = 6;
  for (let i = 0; i < 60; i++) w.bullet(w.x + (i % 3) - 1, w.y - 60 - i * 6, down, 60);
  run(w, 5);
  expect(w.dust + w.items.length).toBeGreaterThan(15); expect(w.shine).toBeGreaterThanOrEqual(3);
});
