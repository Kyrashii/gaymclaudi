import { expect, test } from 'vitest';
import { world } from '../data/rooms';
import stored from '../data/ways.json';
import { arrive, backKey, doorKey, doors } from '../tools/ways';
import { newHero, type Pad } from './hero';
import { LOST_AT, type Lost } from './lost';
import type { Room, Skill } from './room';
import { solve, stand } from './solver';
import { fresh, skillsOf } from './state';
import { World } from './world';

/**
 * The whole adventure, played with the real World: from the first puddle through every door to every
 * wish, only ever with skills that were found before. The ways come from tools/ways.ts:
 *   WAYS=1 npx vitest run src/games/wuenschelunke/sim/ways.test.ts   after a change to rooms or movement
 */
const EDGES = (stored as string[][]).map(([room, from, to, skills, way]) => ({ room, from, to, skills: (skills ? skills.split('+') : []) as Skill[], way: way.split(' ').map((s) => s.split(',').map(Number)) }));
const { rooms } = world(false);
const born = (r: Room, from: string) => {
  if (from === 'start') return stand(r.start!.x, r.start!.y);
  for (const o of rooms.values()) for (const d of doors(o)) if (d.to === r.id && backKey(d) === from) return arrive(d);
  throw new Error(`${r.id} has no door ${from}`);
};
const ALL = skillsOf({ ...fresh(), skills: ['hook', 'wall', 'quak', 'flat', 'stone', 'bubble', 'glow'] }), met = new Set<string>();
/** Walks one way without foes and says where it ended: the next room, an item or a lily. */
function walk(e: (typeof EDGES)[number], mirror: boolean) {
  const s = { ...fresh(mirror), skills: [...e.skills], seen: [1] }, w = new World(s), r = world(mirror).rooms.get(e.room)!, h = born(rooms.get(e.room)!, e.from), flip = mirror ? -1 : 1;
  if (mirror) { h.x = r.w * 16 - h.x; h.face = -h.face as 1 | -1; }
  w.enter(r, Object.assign(newHero(0, 0), h)); w.boss = null; w.foes = []; w.shots = [];
  // Only what the way is meant to reach may be picked up.
  s.items.push(...[...r.items].filter((i) => i.id !== e.to).map((i) => i.id)); w.room = { ...r, jets: [] };
  for (const [x, y, b, n] of e.way) {
    if (b > 3) { w.hero.jumpWas = false; w.hero.tongueWas = false; w.hero.charge = 0; }
    const pad: Pad = { x: x * flip, y, jump: (b & 3) === 1, tongue: (b & 3) === 2 };
    for (let i = 0; i < n; i++) { w.step(1 / 60, pad); s.lost.forEach((q) => met.add(q)); if (w.room.id !== e.room) return w.room.id; if (w.thornT > 0) return 'dornen'; if (s.items.includes(e.to)) return e.to; }
    if (pad.tongue && !x && !y) w.step(1 / 60, { x: 0, y: 0, jump: false, tongue: false });
  }
  const l = [...r.lilies, ...r.buckets][0]; return l && Math.abs(l.x - w.hero.x) < 14 ? 'lily' : 'nirgends';
}
const goal = (e: (typeof EDGES)[number]) => doors(rooms.get(e.room)!).find((d) => doorKey(d) === e.to)?.to ?? e.to;

if (process.env.WAYS) test('look for the ways again', async () => {
  const { explore } = await import('../tools/ways'), { writeFileSync } = await import('node:fs'), found = explore((s) => console.log(s), 10000);
  expect(found.missing).toEqual([]); expect(found.dark).toEqual([]);
  writeFileSync(new URL('../data/ways.json', import.meta.url), `[\n${found.edges.map((e) => `  ${JSON.stringify([e.room, e.from, e.to, e.skills, e.way.map((q) => q.join(',')).join(' ')])}`).join(',\n')}\n]\n`);
}, 3e6);
else {
  test.each([['the well', false], ['the looking-glass well', true]])('every stored way still works in %s', (_, mirror) => {
    expect(EDGES.map((e) => [e, walk(e, mirror)] as const).filter(([e, end]) => end !== goal(e)).map(([e, end]) => `${e.room} ${e.from}>${e.to}: ${end}`)).toEqual([]);
  }, 60000);
  test('every big lost thing can be walked up to', () => {
    // Most of them lie on a way anyhow; the solver looks for the others, with everything she can learn (two lie under water).
    const far = (Object.keys(LOST_AT) as Lost[]).filter((q) => !met.has(q)).filter((q) => { const [room, x, y] = LOST_AT[q], r = rooms.get(room)!; return !EDGES.some((e) => e.room === room && solve(r, born(r, e.from), { x, y, r: 12 }, ALL, 6000)); });
    expect(far).toEqual([]);
  }, 60000);
  test('the ways join into one adventure that finds everything', () => {
    const at = new Set(['g1:start']), have = new Set<string>(), items = new Set<string>();
    for (let news = true; news; ) {
      news = false;
      for (const e of EDGES) {
        if (!at.has(`${e.room}:${e.from}`) || !e.skills.every((k) => have.has(k))) continue;
        const r = rooms.get(e.room)!, d = doors(r).find((q) => doorKey(q) === e.to), i = r.items.find((q) => q.id === e.to), next = d && `${d.to}:${backKey(d)}`;
        if (next && !at.has(next)) { at.add(next); news = true; }
        if (i && !items.has(i.id)) { items.add(i.id); if (i.kind === 'skill') have.add(i.what); news = true; }
      }
    }
    expect([...rooms.values()].flatMap((r) => r.items).filter((i) => !items.has(i.id))).toEqual([]);
    expect([...rooms.keys()].filter((id) => ![...at].some((k) => k.startsWith(`${id}:`)))).toEqual([]);
  });
}
