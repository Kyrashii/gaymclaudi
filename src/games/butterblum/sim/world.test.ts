import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { Rng } from '@kit/math';
import { BUILDS, CROPS, CROP_IDS, FEAST_DAY, ITEMS, MEALS, SEASONS, WILD, WISHES, WISH_IDS, build, crop, meal, wish, type BuildId, type Season, type WishId } from './data';
import { Catch } from './fishing';
import { FURNITURE_IDS, HOME, goodOf } from './home';
import { FIELDS, SEA_BRIDGE, SITES, SPOTS, START, W, at, fieldAt, nodes, wildSpots } from './map';
import { PARTIES } from './party';
import { route } from './path';
import { PEOPLE, PERSON_IDS, person } from './people';
import { World, type Target } from './world';

const DT = 1 / 60;
/** Runs until Pip has nothing left to do. */
function work(w: World, most = 60) { for (let i = 0; i < most * 60 && (w.jobs.length || w.act); i++) w.step(DT, 0, 0); return !w.jobs.length; }
const tileJob = (w: World, t: number) => w.pick((t % W) + 0.5, Math.floor(t / W) + 0.5);
const fieldTiles = (w: World) => Object.entries(FIELDS).filter(([id]) => w.fieldOpen(Number(id) as 1)).flatMap(([, f]) => Array.from({ length: f.w * f.h }, (_, i) => (f.y + Math.floor(i / f.w)) * W + f.x + (i % f.w)));

/** A decent player: works the field, sells, chops, meets people, builds what is next. */
class Farmer {
  constructor(readonly w: World) {}
  private go(j: Target | null) { if (!j) return; this.w.jobs = [j]; this.w.way = []; work(this.w, 30); }
  day() {
    const { w } = this, s = w.s;
    this.field();
    for (const h of [...w.herd]) this.go({ kind: 'animal', id: h.id, x: h.x, y: h.y });
    if (!w.herd.length) for (const a of s.animals) w.cuddle(a.id);
    w.takeHoney();
    // Village round: requests, a word, a present, the shops.
    for (const p of PERSON_IDS) { if (w.hour > 19) break; this.go({ kind: 'person', id: p, x: 0, y: 0 }); w.talk(p); if (w.requestOf(p)) w.deliver(p); const nice = Object.keys(s.bag).find((i) => w.taste(p, i) === 'love' || (w.taste(p, i) === 'like' && ITEMS[i].sell < 60)); if (nice && w.canGift(p)) w.gift(p, nice); }
    this.wishes(); this.invest();
    // The rest of the day belongs to the forest.
    for (const t of [...Object.keys(s.wild).map(Number).filter((t) => t < 20 * W), ...nodes.keys()]) { if (w.hour > 21 || s.energy < 8) break; if (t < 20 * W && t % W < 33 && (s.wild[t] || w.node(t))) this.go(tileJob(w, t)); }
    for (const m of Object.keys(MEALS)) if (w.has(m) < 2) w.cook(m as never);
    for (const [id, m] of Object.entries({ einmachkueche: CROP_IDS.filter((c) => crop(c).jam), kaeserei: ['milch', 'ei', 'trueffel'], webstuhl: ['wolle'] })) if (s.built[id]) { w.unload(id as never); const i = m.find((x) => w.has(x) > 1); if (i) w.load(id as never, i); }
    const keep = (i: string) => (s.day > 200 ? 0 : { ernte: 5, hof: 4, fisch: 6, wild: 3, glas: 1, gericht: 4 }[ITEMS[i].kind as 'ernte'] ?? 9999);
    for (const i of Object.keys(s.bag)) w.toBin(i, w.has(i) - keep(i));
    w.checkGoals(); w.sleep(); w.checkGoals();
  }
  private field() {
    const { w } = this, s = w.s;
    const best = CROP_IDS.filter((c) => crop(c).season === w.season && w.date + crop(c).days <= 12).sort((a, b) => worth(b, 12 - w.date) - worth(a, 12 - w.date));
    for (const pass of [0, 1, 2]) for (const t of fieldTiles(w)) {
      if (w.hour > 15 || (pass === 0 && Object.keys(s.plots).length > 14 + s.day * 2)) break;
      const wk = w.workAt(t);
      if (wk === 'saatwahl' || wk === 'saeen') { const c = best.find((b) => w.has(`saat-${b}`)) ?? best.find((b) => s.money > crop(b).seed * 2 + 20) ?? best[0]; if (!c) continue; if (!w.has(`saat-${c}`)) w.buy(`saat-${c}`, crop(c).seed, Math.min(6, Math.floor(s.money / crop(c).seed))); s.seed = c; }
      if (w.workAt(t) && w.workAt(t) !== 'saatwahl' && (w.workAt(t) !== 'hacken' || pass === 0)) this.go(tileJob(w, t)); else if (s.debris[t] && s.energy > 40) this.go(tileJob(w, t));
    }
  }
  private wishes() { const { w } = this; for (const id of WISH_IDS) { for (const n of Object.keys(wish(id).needs)) w.contribute(id, n); w.fulfil(id); } }
  private invest() {
    const { w } = this, s = w.s, next = (Object.keys(BUILDS) as BuildId[]).find((b) => !s.built[b] && (!build(b).after || s.built[build(b).after!]));
    if (next && !s.pending) w.order(next);
    for (const t of ['kanne', 'hacke', 'axt'] as const) if (s.money > 900) w.improve(t);
    if (s.built.huehnerstall && s.money > 700) w.adopt('huhn');
    if (s.built.stall && s.money > 1500) w.adopt((['schaf', 'kuh', 'schwein'] as const)[s.animals.length % 3]);
    if (w.has('heu') < 40 && s.money > 600 && w.season === 'herbst') w.buy('heu', 10, 20);
    if (s.money > 500) for (const [i, p] of [['mehl', 15], ['zucker', 18]] as const) if (w.has(i) < 3) w.buy(i, p, 3);
  }
}
const worth = (c: keyof typeof CROPS, left: number) => { const k = crop(c); return (k.sell * (1 + (k.again ? Math.floor((left - k.days) / k.again) : 0)) - k.seed) / (k.again ? left : k.days); };

describe('the valley', () => {
  test('every door, spot, field and find can be walked to', () => {
    const w = new World(null, 1);
    for (const id of WISH_IDS) w.s.wishes[id] = { given: {}, done: 1 };
    for (const b of Object.keys(BUILDS)) w.s.built[b] = 1;
    w.refresh();
    const [x, y] = [w.s.x, w.s.y], can = (t: number, reach = 0) => !!route(w.block, x, y, (q) => Math.hypot((q % W) - (t % W), Math.floor(q / W) - Math.floor(t / W)) <= reach);
    for (const [n, p] of Object.entries(SPOTS)) expect(can(at(...p)), `spot ${n}`).toBe(true);
    for (const s of SITES) if (w.siteThere(s)) expect(can(at(s.x, s.y + 0.6), 0.5), `site ${s.id}`).toBe(true);
    for (const t of [...nodes.keys()]) expect(can(t, 1), `node ${t % W},${Math.floor(t / W)}`).toBe(true);
    const lost = (l: number[]) => l.filter((t) => !can(t, 1)).length;
    expect(lost(wildSpots.wald)).toBe(0);
    expect(lost(wildSpots.strand)).toBe(0);
    for (let t = 0; t < fieldAt.length; t++) if (fieldAt[t]) expect(can(t, 1)).toBe(true);
  });
  test('the beach and the quarry open only with their wish', () => {
    const w = new World(null, 1), can = (x: number, y: number) => !!route(w.block, w.s.x, w.s.y, (t) => t === at(x, y));
    expect(can(54, 54)).toBe(false); expect(can(61, 9)).toBe(false);
    w.s.wishes.bruecke = { given: {}, done: 1 }; w.s.wishes.steinbruch = { given: {}, done: 1 }; w.refresh();
    expect(can(54, 54)).toBe(true); expect(can(61, 9)).toBe(true);
    expect(SEA_BRIDGE.length).toBeGreaterThan(5);
  });
});

describe('texts and tables fit together', () => {
  test('everything somebody wants or gives exists', () => {
    const known = (k: string) => k[0] === '#' || !!ITEMS[k], kinds = new Set(Object.values(ITEMS).map((i) => i.kind));
    for (const p of PERSON_IDS) { const d = person(p); for (const k of [...d.loves, ...d.likes, ...d.hates]) expect(known(k) || kinds.has(k as never), `${p}: ${k}`).toBe(true); for (const s of d.scenes) { for (const k of Object.keys(s.gift)) expect(known(k), k).toBe(true); if (s.recipe) expect(s.recipe in MEALS).toBe(true); } for (const [, s] of [...d.day, ...d.rain]) expect(s in SPOTS, s).toBe(true); }
    for (const l of [...Object.values(MEALS), ...Object.values(BUILDS), ...WISH_IDS.map((i) => wish(i))]) for (const k of Object.keys(l.needs)) expect(known(k), k).toBe(true);
    const taught = PERSON_IDS.flatMap((p) => person(p).scenes.map((s) => s.recipe));
    for (const [id, m] of Object.entries(MEALS)) if ('from' in m) expect(taught, id).toContain(id);
  });
  test('cooking and preserving never lose money', () => {
    for (const id of Object.keys(MEALS)) { const m = meal(id as never), cost = Object.entries(m.needs).reduce((n, [k, c]) => n + (k[0] === '#' ? 34 : ITEMS[k].sell) * c, 0); expect(m.sell, id).toBeGreaterThan(cost); }
    for (const c of CROP_IDS) { expect(crop(c).sell * (crop(c).again ? 3 : 1), c).toBeGreaterThan(crop(c).seed); if (crop(c).jam) expect(ITEMS[`glas-${c}`].sell).toBeGreaterThan(crop(c).sell); }
  });
});

describe('farm work', () => {
  const start = () => { const w = new World(null, 3), t = 32 * W + 9; w.s.debris = {}; w.refresh(); return { w, t }; };
  test('a tap tills, sows, waters, and after enough nights harvests', () => {
    const { w, t } = start(), did: string[] = [];
    for (let day = 0; day < 4; day++) {
      for (let k = 0; k < 4 && w.workAt(t); k++) { if (w.s.day && w.workAt(t) === 'hacken') break; did.push(w.workAt(t)!); w.tap((t % W) + 0.5, Math.floor(t / W) + 0.5); expect(work(w)).toBe(true); if (did.at(-1) === 'ernten') break; }
      if (did.at(-1) === 'ernten') break;
      w.s.sky = w.s.sky.map(() => 'sonne'); w.sleep();
    }
    expect(did).toEqual(['hacken', 'saeen', 'giessen', 'giessen', 'ernten']);
    expect(w.has('radieschen')).toBeGreaterThanOrEqual(1);
  });
  test('a stroke works a whole row and better tools need fewer moves', () => {
    const time = (lvl: number) => { const { w } = start(); w.s.tools.hacke = lvl; for (let x = 7; x < 15; x++) for (let y = 32; y < 35; y++) w.stroke(y * W + x, 'hacken'); const m = w.s.minute; expect(work(w)).toBe(true); expect(Object.keys(w.s.plots).length).toBeGreaterThanOrEqual(24); return w.s.minute - m; };
    const [a, b, c] = [0, 1, 2].map(time);
    expect(b).toBeLessThan(a * 0.75); expect(c).toBeLessThan(b);
  });
  test('crops of the old season go, ripe ones are saved, glass keeps everything', () => {
    const { w, t } = start(); w.s.built.glasgarten = 1; w.s.built.feld2 = 1;
    const g = 41 * W + 19;
    w.s.day = 11; w.s.plots = { [t]: { c: 'tulpe', g: 3 }, [t + 1]: { c: 'tulpe', g: 1 }, [g]: { c: 'tulpe', g: 1 } };
    const r = w.sleep();
    expect(r.season).toBe('sommer'); expect(w.has('tulpe')).toBe(1);
    expect(w.s.plots[t].c).toBeUndefined(); expect(w.s.plots[t + 1].c).toBeUndefined(); expect(w.s.plots[g].c).toBe('tulpe');
  });
  test('an old save continues exactly where it stopped', () => {
    const { w } = start(); const f = new Farmer(w); for (let i = 0; i < 3; i++) f.day();
    const copy = new World(JSON.parse(JSON.stringify(w.snapshot())));
    expect(copy.s).toEqual(w.s);
    const a = w.sleep(), b = copy.sleep();
    expect(b).toEqual(a); expect(copy.s).toEqual(w.s);
  });
  test('a farm from the first version moves in complete and plays on', () => {
    const old = JSON.parse(readFileSync(new URL('./old-save.json', import.meta.url), 'utf8')), w = new World(structuredClone(old));
    for (const k of ['day', 'money', 'bag', 'plots', 'animals', 'built', 'tools', 'skills', 'wishes', 'album', 'goals', 'decor'] as const) expect(w.s[k], k).toEqual(old[k]);
    const f = new Farmer(w), known = Object.keys(old.goals).length;
    for (let i = 0; i < 14; i++) f.day();
    expect(w.s.stats.earned).toBeGreaterThan(old.stats.earned); expect(Object.keys(w.s.goals).length).toBeGreaterThanOrEqual(known); expect(w.s.cat).not.toBeNull();
  });
  test('nine ripe pumpkins may become one that takes three heaves and leaves nine beds', () => {
    const { w } = start(), mid = 34 * W + 10, square = [-W, 0, W].flatMap((y) => [-1, 0, 1].map((x) => mid + y + x));
    w.s.day = 26; let nights = 0;
    for (; !Object.keys(w.s.giants).length && nights < 80; nights++) { w.s.day = 26; for (const t of square) w.s.plots[t] = { c: 'kuerbis', g: 7 }; w.sleep(); }
    expect(nights).toBeGreaterThan(0); expect(nights).toBeLessThan(80); expect(w.s.giants[mid]).toBe('kuerbis');
    for (const t of square) { expect(w.block[t]).toBe(1); expect(w.workAt(t)).toBeNull(); }
    const had = w.has('kuerbis'); w.jobs = [w.pick(10.5, 34.5)!]; expect(work(w)).toBe(true);
    expect(w.has('kuerbis') - had).toBeGreaterThanOrEqual(15); expect(w.s.giants).toEqual({}); for (const t of square) expect(w.block[t]).toBe(0);
  });
  test('a fruit tree grows, bears only in its season, and keeps its age when it is moved', () => {
    const { w } = start(), a = 30 * W + 12, b = 30 * W + 14; w.s.gone[a] = w.s.gone[b] = 99999; w.gain('kirschbaum');
    expect(w.place('kirschbaum', a)).toBe(true); for (let i = 0; i < 5; i++) w.sleep();
    w.lift(a); expect(w.place('kirschbaum', b)).toBe(true); expect(w.s.trees[b].age).toBe(5);
    for (let i = 0; i < 4; i++) w.sleep();
    expect(w.s.trees[b].n).toBeGreaterThan(0); w.jobs = [{ kind: 'baumobst', tile: b, x: 14.5, y: 30.5 }]; expect(work(w)).toBe(true);
    expect(w.has('kirsche')).toBeGreaterThan(0); expect(w.s.recipes).toContain('kirschkuchen');
    w.s.day = 14; w.s.trees[b].n = 0; w.sleep(); expect(w.s.trees[b].n).toBe(0);
  });
  test('the cat keeps up with Pip and never leaves the ground Pip could walk on', () => {
    const { w } = start(); w.s.day = 3; w.sleep(); const r = new Rng(4), c = w.cat!; let d = [1, 0], far = 0;
    for (let i = 0; i < 60 * 200; i++) { if (i % 50 === 0) { const a = r.range(0, 6.28); d = [Math.cos(a), Math.sin(a)]; } w.s.minute = 600; w.step(DT, d[0], d[1]); far = Math.max(far, Math.hypot(c.x - w.s.x, c.y - w.s.y)); expect(w.block[at(c.x, c.y)]).toBe(0); }
    expect(far).toBeLessThan(12);
  });
  test('walking never ends inside something solid', () => {
    const w = new World(null, 5), r = new Rng(8);
    for (let i = 0; i < 60 * 240; i++) { if (i % 40 === 0) { const a = r.range(0, 6.28); (w as any).d = [Math.cos(a), Math.sin(a)]; } w.s.minute = 600; w.step(DT, (w as any).d[0], (w as any).d[1]); expect(w.block[at(w.s.x, w.s.y)]).toBe(0); }
  });
});

test('fishing: a steady thumb wins the easy ones, an idle thumb never', () => {
  const play = (hard: number, size: number, thumb: (c: Catch) => boolean) => { let won = 0; for (let i = 0; i < 60; i++) { const c = new Catch('barsch', hard, size, new Rng(i)); let held = false; for (let k = 0; k < 60 * 90 && c.state === 'on'; k++) { if (k % 9 === 0) held = thumb(c); c.step(DT, held); } if (c.state === 'won') won++; } return won / 60; };
  const aim = (c: Catch) => c.fish > c.net + c.size * 0.5 + c.speed * 0.3;
  expect(play(0.1, 0.24, aim)).toBeGreaterThan(0.95);
  expect(play(0.6, 0.24, aim)).toBeGreaterThan(0.6);
  expect(play(0.6, 0.34, aim)).toBeGreaterThanOrEqual(play(0.6, 0.24, aim));
  expect(play(0.25, 0.24, () => false)).toBeLessThan(0.1);
});

test('a decent player gets through a year: growing, never broke, always something left to do', () => {
  const w = new World(null, 11), f = new Farmer(w), log: string[] = [];
  for (let d = 0; d < 48; d++) { f.day(); if (d % 6 === 5) log.push(`day ${d + 1}: ${w.s.money} T, earned ${w.s.stats.earned ?? 0}, plots ${Object.keys(w.s.plots).length}, built ${Object.keys(w.s.built).length}, animals ${w.s.animals.length}, wishes ${w.wishes()}, goals ${Object.keys(w.s.goals).length}, hearts ${PERSON_IDS.map((p) => w.hearts(p)).join('')}`); }
  if (process.env.LOG) console.log(log.join('\n'), JSON.stringify(w.s.bag));
  expect(w.s.stats.earned).toBeGreaterThan(12000);
  expect(w.s.stats.earned).toBeLessThan(160000);
  expect(Object.keys(w.s.built).length).toBeGreaterThan(5);
  expect(w.wishes()).toBeGreaterThanOrEqual(2);
  expect(w.goal(), 'the goals should outlast the first year').not.toBeNull();
}, 120000);
void PEOPLE; void SEASONS; void WILD; void WISHES; export type _ = Season | WishId;

describe('the mine', () => {
  const hit = (w: World, t: number) => { w.jobs = [tileJob(w, t)!]; w.way = []; return work(w, 25); };
  test('every floor can be finished, and a day of food lasts for a handful of them', () => {
    const w = new World(null, 11); let day = 0;
    for (let floor = 1; floor <= 31; floor++) {
      w.descend(floor); const c = w.cave!;
      // Somebody without a nose: knocks on the nearest rock until the ladder shows up.
      for (let i = 0; i < 200 && !c.ladder.open; i++) {
        const near = [...c.rocks.keys()].sort((a, b) => Math.hypot(a % W - w.s.x, Math.floor(a / W) - w.s.y) - Math.hypot(b % W - w.s.x, Math.floor(b / W) - w.s.y));
        const t = near.find((q) => route(w.block, w.s.x, w.s.y, (k) => Math.hypot((k % W) - (q % W), Math.floor(k / W) - Math.floor(q / W)) < 1.3));
        expect(t, `a rock in reach on floor ${floor}`).toBeDefined(); hit(w, t!);
        if (w.s.energy < 5) { w.s.energy = w.maxEnergy; day++; } w.s.minute = 600;
      }
      expect(c.ladder.open, `ladder on floor ${floor}`).toBe(true);
      expect(route(w.block, w.s.x, w.s.y, (k) => k === c.ladder.tile), `way to the ladder on floor ${floor}`).not.toBeNull();
      if (c.chest && !c.chest.open && c.camp) { hit(w, c.chest.tile); expect(c.chest.open).toBe(true); }
      w.events = [];
    }
    expect(day).toBeGreaterThan(2); expect(day).toBeLessThan(12);
    expect(w.s.deep).toBe(31); expect(w.lifts()).toHaveLength(6); expect(w.has('bergherz')).toBe(1);
    w.s.daily = {}; w.descend(30); expect(w.cave!.chest!.heart).toBeUndefined();
  });
  test('the cat leads to the ladder', () => {
    const w = new World({ ...new World(null, 5).snapshot(), day: 4, cat: { love: 0, met: 1 } });
    for (let seed = 0; seed < 12; seed++) {
      w.descend(3 + (seed % 2)); const [x, y] = [w.s.x, w.s.y];
      w.cave!.critters.length = 0;
      for (let i = 0; i < 60 * 24; i++) w.step(DT, 0, 0);
      expect(w.cat!.mood).toBe('buddelt'); const t = w.cave!.ladder.tile;
      expect(Math.hypot(w.cat!.x - (t % W) - 0.5, w.cat!.y - Math.floor(t / W) - 0.5)).toBeLessThan(1.6);
      expect([w.s.x, w.s.y]).toEqual([x, y]);
    }
  });
  test('one tap on something behind rocks digs a way to it', () => {
    const w = new World(null, 21);
    for (let i = 0; i < 20; i++) {
      w.s.energy = w.maxEnergy; w.s.minute = 600; w.descend(7); const c = w.cave!, goal = [...c.shrooms.keys()][0]; c.critters.length = 0;
      w.tap((goal % W) + 0.5, Math.floor(goal / W) + 0.5); work(w, 40);
      expect(c.shrooms.has(goal), `mushroom of try ${i}`).toBe(false);
    }
  });
  test('whoever saves down there wakes up at the entrance with everything in the bag', () => {
    const w = new World(null, 3); w.descend(7); w.gain('rubin', 2);
    const b = new World(structuredClone(w.snapshot()));
    expect(b.cave).toBeNull(); expect(b.block[at(b.s.x, b.s.y)]).toBe(0); expect(b.has('rubin')).toBe(2); expect(b.s.deep).toBe(7);
    const [x, y] = [b.s.x, b.s.y]; w.surface(); expect([w.s.x, w.s.y]).toEqual([x, y]);
    expect(route(b.block, x, y, (t) => t === at(...START))).not.toBeNull();
  });
  test('a rolling louse costs breath, tickling her ends it', () => {
    const w = new World(null, 8); w.descend(4); const c = w.cave!;
    for (const t of c.rocks.keys()) c.block[t] = 0; c.rocks.clear(); c.critters.length = 0;
    const k = { kind: 'assel' as const, x: w.s.x, y: w.s.y + 4, face: 0, t: 0, wait: 0, mood: 'geht' as const, dx: 0, dy: 0, aim: [], moving: false }; c.critters.push(k);
    const e = w.s.energy; for (let i = 0; i < 240 && w.s.energy === e; i++) w.step(DT, 0, 0);
    expect(w.s.energy).toBe(e - 7);
    for (let i = 0; i < 600 && (k.mood as string) !== 'froh'; i++) { const t = w.look(); if (t?.kind === 'tier' && !w.act) w.press(); w.step(DT, 0, 0); if (!w.look() && !w.jobs.length) w.jobs = [{ kind: 'tier', who: k, x: k.x, y: k.y }]; }
    expect(k.mood).toBe('froh');
    for (let i = 0; i < 600; i++) w.step(DT, 0, 0);
    expect(w.s.energy).toBeGreaterThanOrEqual(e - 14);
  });
});

describe('feast games', () => {
  /** Runs for the nearest thing it can see, thinks again four times a second, and sometimes dawdles. */
  const round = (kind: Season, seed: number, lazy: number) => {
    const w = new World({ ...new World(null, seed).snapshot(), day: 40, party: { [kind]: 0 } }, seed), rng = new Rng(seed); expect(w.startParty(kind)).toBe(true);
    const p = w.party!; let m: [number, number] = [0, 0];
    for (let i = 0; i < 60 * 60 && !p.done; i++) {
      if (i % 15 === 0) {
        const { x, y } = w.s, see = p.prey.filter((q) => (kind === 'fruehling' ? q.up > 0 || q.id % 3 === Math.floor(i / 90) % 3 : true)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0], way = see && route(w.block, x, y, (t) => Math.hypot((t % W) + 0.5 - see.x, Math.floor(t / W) + 0.5 - see.y) < 0.9);
        if (!see || rng.chance(lazy)) m = [0, 0]; else { const [a, b] = way?.[0] ?? [see.x, see.y], l = Math.hypot(a - x, b - y) || 1; m = l < 0.15 ? [0, 0] : [(a - x) / l, (b - y) / l]; }
      }
      w.step(DT, ...m); w.events = [];
    }
    return { score: p.score, w };
  };
  test.each(SEASONS)('%s: an idle player gets nothing much, a keen one gold, a slow one still a medal', (kind) => {
    const goals = PARTIES[kind].goals, mean = (lazy: number) => { let n = 0; for (let s = 1; s <= 8; s++) n += round(kind, s, lazy).score; return n / 8; }, keen = mean(0), slow = mean(0.55), idle = mean(1);
    expect(idle).toBeLessThan(goals[0]); expect(slow).toBeGreaterThan(goals[0]); expect(slow).toBeLessThan(goals[2]); expect(keen).toBeGreaterThan(goals[2]);
  });
  test('the first gold brings a cup, and the feast day pays every medal only once', () => {
    const day = FEAST_DAY - 1, w = new World({ ...new World(null, 4).snapshot(), day, minute: 720 });
    expect(w.games()).toEqual(['fruehling']);
    const play = (score: number) => { w.startParty('fruehling'); w.party!.score = score; w.party!.done = true; const m = w.s.minute, r = w.prize(); expect(w.s.minute).toBe(m); return r; };
    expect(play(9).money).toBe(60); expect(play(9).money).toBe(0); expect(play(17).money).toBe(100);
    const gold = play(30); expect(gold.money).toBe(160); expect(w.has('pokal')).toBe(1);
    expect(play(40)).toMatchObject({ money: 0, record: true }); expect(w.has('pokal')).toBe(1);
    w.s.day = day + 1; expect(w.games()).toEqual(['fruehling']); expect(play(41)).toMatchObject({ money: 0, real: false });
  });
});

describe('the house', () => {
  const old = () => new World(JSON.parse(readFileSync(new URL('./old-save.json', import.meta.url), 'utf8')));
  const opened = (w: World) => { const e = w.events.filter((x) => x.t === 'open').map((x) => ('id' in x ? x.id : '')); w.events = []; return e; };
  const use = (w: World, id: string) => { const p = w.stube!.s.put.find((q) => q[0] === id)!; w.jobs = [w.pick((p[1] % W) + 0.5, Math.floor(p[1] / W) + 0.5)!]; w.way = []; return work(w, 20); };

  test('an old save has a room with a bed, and saving in there wakes Pip outside', () => {
    const w = old(); w.enter(); opened(w);
    expect(use(w, 'bett')).toBe(true); expect(opened(w)).toEqual(['bett']);
    const again = new World(JSON.parse(JSON.stringify(w.snapshot())));
    expect(again.stube).toBeNull(); expect([again.s.x, again.s.y]).toEqual(START);
  });

  test.each([1, 2, 3, 4, 5, 6])('however someone furnishes it (%i), bed, stove and door stay in reach', (seed) => {
    const w = old(), rng = new Rng(seed); if (seed % 2) w.s.built.haus2 = 1; w.enter();
    for (let i = 0; i < 400; i++) { const id = rng.pick(FURNITURE_IDS); w.s.bag[goodOf(id)] = 1; const some = rng.pick(w.stube!.s.put)[1]; if (rng.chance(0.06) && !['bett', 'herd'].includes(w.stube!.piece(some)![0])) w.takeUp(some); w.putUp(id, w.stube!.snap(id, HOME.x + rng.next() * w.stube!.w, HOME.y + rng.next() * w.stube!.h)); }
    expect(w.s.home.put.length).toBeGreaterThan(12);
    for (const id of ['bett', 'herd']) { opened(w); expect(use(w, id), id).toBe(true); expect(opened(w)).toEqual([id]); }
    w.tap((w.stube!.exit % W) + 0.5, Math.floor(w.stube!.exit / W) + 0.6); for (let i = 0; i < 900 && !w.events.some((e) => e.t === 'open'); i++) w.step(DT, 0, 0);
    expect(w.events.some((e) => e.t === 'open' && e.what === 'hinaus')).toBe(true);
  });

  test('ten chairs are not cosier than one, and cosiness gives breath', () => {
    const w = old(); w.enter(); const before = w.cozy, breath = w.maxEnergy; w.s.bag['m-stuhl'] = 10; w.s.bag['m-klavier'] = 1;
    for (let i = 0; i < 10; i++) w.putUp('stuhl', w.stube!.spot('stuhl', at(w.s.x, w.s.y)));
    expect(w.cozy - before).toBe(2); expect(w.putUp('klavier', w.stube!.spot('klavier', at(w.s.x, w.s.y)))).toBe(true); expect(w.maxEnergy).toBe(breath + 6);
  });

  test('a guest is inside instead of in the village, brings one present, and loves one piece once', () => {
    const w = old(), wilma = () => w.people.find((p) => p.id === 'wilma')!; w.s.people.wilma.met = 1; w.s.daily = { gast: PERSON_IDS.indexOf('wilma') }; w.s.minute = 15 * 60; w.settle();
    expect(wilma().home).toBe(true); w.enter(); expect(wilma().home).toBe(false); expect(w.block[at(wilma().x, wilma().y)]).toBe(0);
    w.s.bag['m-sofa'] = 1; w.putUp('sofa', w.stube!.spot('sofa', at(w.s.x, w.s.y)));
    const love = w.s.people.wilma.p; const first = w.talk('wilma'); expect(first.gift).toBeDefined(); const jump = w.s.people.wilma.p - love; expect(w.talk('wilma').gift).toBeUndefined();
    w.surface(); expect(wilma().home).toBe(true);
    w.s.daily = { gast: PERSON_IDS.indexOf('wilma') }; w.enter(); const p = w.s.people.wilma.p; w.talk('wilma'); expect(w.s.people.wilma.p - p).toBeLessThan(jump);
  });
});
