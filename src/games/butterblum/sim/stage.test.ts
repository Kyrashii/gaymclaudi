import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import atlas from '../art/atlas.json';
import { SFX, SONGS } from '../sound';
import { ICONS } from '../ui/icons';
import { ITEMS, WISH_IDS } from './data';
import { W, isWater } from './map';
import { PERSON_IDS } from './people';
import { Stage } from './stage';
import { BIRTHDAY, STORIES } from './stories';
import { World, type State } from './world';

const old = () => JSON.parse(readFileSync(new URL('./old-save.json', import.meta.url), 'utf8')) as State;

for (const t of STORIES) test(`"${t.title}" plays to its end with either answer, and nobody walks through a house`, () => {
  const w = new World(old()); for (const i of WISH_IDS) w.s.wishes[i] = { given: {}, done: 1 }; w.refresh();
  const sheets = atlas.sheets as Record<string, unknown>;
  for (const choice of [1, 2]) {
    const g = new Stage(t.id); let time = 0, lines = 0, asked = 0; const walls = new Set<string>();
    while (!g.done && time < 240) {
      g.step(1 / 30); time += 1 / 30;
      for (const c of g.cues.splice(0)) { if (c.t === 'sfx') expect(SFX).toHaveProperty(c.name); if (c.t === 'song') expect(SONGS).toHaveProperty(c.name); }
      for (const a of g.actors.values()) {
        expect(sheets, a.sheet).toHaveProperty(a.sheet); if (a.hat) expect(sheets).toHaveProperty(`${a.sheet}-muetze`); if (a.emo) expect(ICONS).toContain(a.emo.sign);
        const k = Math.floor(a.y) * W + Math.floor(a.x); if (w.block[k] && !a.hidden && !a.to?.leap && !a.follow?.startsWith('*') && !(isWater(k) && a.id !== 'pip')) walls.add(`${a.id} ${a.x.toFixed(1)} ${a.y.toFixed(1)}`);
      }
      for (const p of g.props.values()) expect(sheets).toHaveProperty(p.sheet);
      if (g.line && g.t > 0.5) { lines++; if (g.line.choices.length) asked++; g.next(choice); }
    }
    expect([...walls].slice(0, 5).join(), "walked").toBe("");
    expect(g.done).toBe(true); expect(asked).toBe(1); expect(lines).toBeGreaterThan(6); expect(time).toBeLessThan(110);
  }
  for (const id of Object.keys(t.gift)) expect(ITEMS).toHaveProperty(id);
  expect(w.block[Math.floor(t.at[1]) * W + Math.floor(t.at[0])], 'the letter lies where Pip can stand').toBe(0);
});

test('A villager who plays every day is invited to every scene within two years, one at a time', () => {
  const w = new World(null, 5), seen: string[] = [];
  for (const i of WISH_IDS) w.s.wishes[i] = { given: {}, done: 1 };
  for (let d = 0; d < 96; d++) {
    const r = w.sleep(); for (const p of PERSON_IDS) { w.talk(p); w.s.people[p].p += 8; } if (w.s.cat) w.s.cat.met = 1;
    if (w.s.invite && r.invite) expect(r.invite.id).toBe(w.s.invite);
    if (w.meeting && d % 2) {
      const id = w.s.invite!, before = JSON.stringify(w.snapshot()), money = w.s.day; w.play(id);
      for (let i = 0; i < 100; i++) w.step(1 / 30, 1, 0);
      // Whoever closes the page in the middle of a scene has lost nothing: it still waits.
      expect(JSON.stringify(w.snapshot())).toBe(before); expect(w.s.day).toBe(money);
      expect(w.finish().first).toBe(true); expect(w.s.invite).toBe(null); seen.push(id);
      expect(w.block[Math.floor(w.s.y) * W + Math.floor(w.s.x)]).toBe(0);
    }
  }
  expect([...seen].sort()).toEqual(STORIES.map((s) => s.id).sort());
  // Seen again it gives nothing.
  const bag = JSON.stringify(w.s.bag); w.play('foto', true); expect(w.finish().first).toBe(false); expect(JSON.stringify(w.s.bag)).toBe(bag);
});

test('Everybody has a birthday once a year, never on a feast, and a present counts three times', () => {
  const w = new World(null, 2), days: string[] = [];
  for (let d = 0; d < 48; d++) { const b = w.birthday; if (b) { days.push(b); expect(w.feast).toBe(false); w.s.people[b].met = 1; w.s.bag.honig = 1; const p = w.s.people[b].p, g = w.gift(b, 'honig')!; expect(g.party).toBe(true); expect(w.s.people[b].p - p).toBeGreaterThanOrEqual(6); } w.sleep(); }
  expect(days.sort()).toEqual(Object.keys(BIRTHDAY).sort());
});
