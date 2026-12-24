import { Rng } from '@kit/math';
import { describe, expect, it } from 'vitest';
import { Captain, SKILLS } from './bot';
import { CREATURES, GEAR, GUARDIANS, ISLANDS, LAIRS, REGIONS, REGION_IDS, harborOf, type RegionId } from './data';
import { Deep, pool, type Hour, type Spot } from './deep';
import { Sea, shore, regionAt } from './sea';

const LAIR_DEPTH: Record<RegionId, number> = { heimat: 29, koralle: 43, nebel: 58, eis: 77, glut: 97, stern: 120 };

describe('the story', () => {
  for (const [name, skill] of Object.entries(SKILLS)) it(`can be finished by a ${name} player without grinding`, () => {
    for (const seed of [1, 2, 3, 4]) {
      const c = new Captain(skill, seed);
      expect(c.play(6), `seed ${seed} is stuck at ${c.p.story?.id}`).toBe(true);
      const at = Object.fromEntries(c.log.map((l) => [l.quest, l.at / 60]));
      // The first guardian is what hooks people, so it has to come soon.
      expect(at.h5).toBeLessThan(15);
      expect(c.seconds / 3600).toBeGreaterThan(0.5);
      expect(c.seconds / 3600).toBeLessThan(3);
      // Beginners do lose some, but nobody hangs on one guardian for ever.
      if (skill === SKILLS.neu) expect(c.lost).toBeGreaterThan(2); else expect(c.lost).toBeLessThan(6);
      for (const id of Object.values(GUARDIANS)) expect(c.fails[id] ?? 0, `${id}, seed ${seed}`).toBeLessThan(18);
    }
  });
});

describe('under water', () => {
  it('has an hour, a depth and a line for every creature', () => {
    const hours: Hour[] = [false, true].flatMap((rain) => [{ night: false, dusk: false, rain }, { night: true, dusk: false, rain }, { night: false, dusk: true, rain }]), longest = GEAR.schnur.steps.at(-1)!;
    for (const c of CREATURES.filter((o) => o.rarity < 4)) {
      const { shallow, deep } = REGIONS[c.region], depths = Array.from({ length: deep - shallow + 1 }, (_, i) => shallow + i);
      const found = depths.filter((depth) => hours.some((h) => pool({ region: c.region, kind: 'schwarm', depth }, h, { luck: 0, lure: 'krume' }).some((o) => o.c === c)));
      expect(found.length, c.id).toBeGreaterThan(0);
      expect(Math.max(c.depth[0], c.ground ? found[0] : 0), c.id).toBeLessThan(longest);
    }
  });
  it('lets a guardian take a bait that hangs still beside it, on either side', () => {
    for (const region of REGION_IDS) for (const side of [-1, 1]) for (const seed of [1, 2, 3]) {
      const spot: Spot = { key: 'x', region, kind: 'waechter', depth: LAIR_DEPTH[region], seed, charge: 9 }, d = new Deep(spot, { line: 132, rod: 48, reel: 152, light: 114, luck: 0, lure: 'krume' }, { night: false, dusk: false, rain: false });
      for (let i = 0; i < 30; i++) d.step(1 / 30, { x: 0.01, y: 0 }, false);
      const boss = d.fish.find((f) => f.c.rarity === 4)!, playful = boss.c.temper === 'verspielt'; let bite = 0;
      d.hook.x = boss.x + side * 40; d.hook.y = boss.y - 12;
      for (let t = 0; t < 10 && !bite; t += 1 / 30) { d.step(1 / 30, { x: playful ? Math.sin(t * 7) : 0, y: 0 }, false); if (d.biting?.c.rarity === 4) bite = t; }
      expect(bite, `${boss.c.id}, side ${side}, seed ${seed}`).toBeGreaterThan(0);
    }
  });
});

describe('the sea', () => {
  it('lets a boat reach every island and every guardian through seas that are already open', () => {
    const gates = new Set<string>(), sea = new Sea({ x: 14, y: 146, heading: 0, clock: 0.1, empty: {} }, { speed: () => 68, has: (g) => gates.has(g), wanted: () => [] }), S = 18;
    const free = (x: number, y: number) => sea.open(regionAt(x, y)) && ISLANDS.every((i) => Math.abs(i.x - x) > 190 || Math.abs(i.y - y) > 170 || shore(i, x, y) > 15) && sea.rocks(x - 40, y - 40, x + 40, y + 40).every((o) => Math.hypot(o.x - x, (o.y - y) / 0.8) > 24);
    for (const region of ['heimat', 'koralle', 'nebel', 'eis', 'glut', 'stern'] as RegionId[]) {
      const { gate } = REGIONS[region]; if (gate) gates.add(gate.item);
      const seen = new Set<string>(['1,8']), queue: [number, number][] = [[1, 8]], isles = new Set(ISLANDS.filter((i) => i.region === region)), R = REGIONS[region]; let lair = false;
      for (let q = queue.pop(); q && (isles.size || !lair); q = queue.pop()) {
        const [a, b] = q, x = a * S, y = b * S;
        for (const i of isles) if (shore(i, x, y) < 44) isles.delete(i);
        lair ||= Math.hypot(x - R.x - LAIRS[region][0], y - R.y - LAIRS[region][1]) < 38;
        for (const [n, m] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]] as [number, number][]) { const k = `${n},${m}`; if (!seen.has(k) && Math.abs(n * S) < 3000 && Math.abs(m * S) < 2800 && free(n * S, m * S)) { seen.add(k); queue.push([n, m]); } }
      }
      expect([...isles].map((i) => i.id), region).toEqual([]); expect(lair, `lair in ${region}`).toBe(true);
      expect(harborOf(region)).toBeTruthy();
    }
  });
  it('always has places to fish near a harbour', () => {
    const rng = new Rng(4);
    for (let day = 0; day < 20; day++) for (const r of REGION_IDS) {
      const h = harborOf(r), sea = new Sea({ x: h.x, y: h.y, heading: 0, clock: day + rng.next(), empty: {} }, { speed: () => 68, has: () => true, wanted: () => [] });
      expect(sea.spots(h.x - 480, h.y - 480, h.x + 480, h.y + 480).filter((s) => s.region === r).length, `${r}, day ${day}`).toBeGreaterThan(2);
    }
  });
});
