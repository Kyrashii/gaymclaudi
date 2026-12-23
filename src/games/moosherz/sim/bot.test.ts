import { describe, expect, it } from 'vitest';
import { makeArea } from '../data/maps';
import { T } from './area';
import { Bot } from './bot';
import { FRESH, MOOS_ALL, flag, type State } from './state';
import { World } from './world';

describe('Moosherz', () => {
  it('can be played from the first needle to the last moss child', () => {
    const w = new World(structuredClone(FRESH), makeArea);
    w.enter('innen', { link: 'innen:o' }); w.events = [];
    const b = new Bot(w);
    let n = 0;
    while (n++ < 900 && b.act());
    if (process.env.BOT) console.log(b.log.join('\n'), '\n', n, 'things done', Math.round(b.steps / 3600), 'min', JSON.stringify({ ...w.state, flags: 0 }));
    expect(b.log.filter((l) => l.startsWith('GAVE UP'))).toEqual([]);
    expect(['d1', 'd2', 'd3', 'd4'].filter((d) => !flag(w.state, `boss:${d}`))).toEqual([]);
    const lost = ['welt', 'innen', 'd1', 'd2', 'd3', 'd4'].flatMap((id) => makeArea(id).things.filter((t) => (t.k === 'moos' || ('moos' in t.s && t.s.moos)) && !flag(w.state, t.id)).map((t) => t.id));
    expect(lost).toEqual([]);
    expect(w.state.moos).toBe(MOOS_ALL);

    // Nobody may get stuck: from wherever Mirle gets to, she finds back to the entrance.
    for (const id of ['d1', 'd2', 'd3', 'd4', 'welt']) {
      w.enter(id, { link: id === 'welt' ? 'innen:o' : id }); w.events = [];
      const home = `${b.tx()},${b.ty()}`, all = b.reach(), fine = new Set<string>(), stuck: string[] = [];
      for (const at of all) {
        if (fine.has(at)) continue;
        const [x, y] = at.split(',').map(Number); w.hero.x = x * T + 8; w.hero.y = y * T + 8;
        const from = b.reach();
        if (!from.has(home)) stuck.push(`${id}/${w.area.rooms[w.area.room(x, y)].key} ${at}`);
        // Plain floor connects both ways, so one tile speaks for its neighbours.
        for (const todo = [[x, y]]; todo.length; ) { const [cx, cy] = todo.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${cx + dx},${cy + dy}`; if (!fine.has(k) && from.has(k) && all.has(k)) { fine.add(k); todo.push([cx + dx, cy + dy]); } } }
      }
      expect(stuck).toEqual([]);
    }
  }, 120000);

  // The bot dodges clumsily, so a boss it beats without honey is fair, and one it beats unhurt every time is too easy.
  it.each<[string, Partial<State>]>([
    ['d1', { max: 8, needle: 1 }], ['d2', { max: 12, needle: 1 }], ['d3', { max: 14, needle: 1 }], ['d4', { max: 18, needle: 2 }],
  ])('has a fair boss in %s', (id, kit) => {
    const ends = Array.from({ length: 8 }, (_, k) => {
      const items = { nadel: true, ahorn: true, nuss: id !== 'd1', ranke: id !== 'd1', glut: id > 'd2' };
      const w = new World({ ...structuredClone(FRESH), ...kit, hp: kit.max!, items }, makeArea, k + 1);
      w.enter(id, { link: id }); w.events = [];
      const t = w.area.things.find((o) => o.k === 'boss')!; w.hero.x = t.x; w.hero.y = t.y + 60;
      const b = new Bot(w); b.brave = false; b.wait(1.5);
      return b.boss() ? w.state.hp / w.state.max : 0;
    });
    if (process.env.BOT) console.log(id, ends.map((e) => e.toFixed(2)).join(' '));
    expect(ends.filter((e) => e > 0).length).toBeGreaterThanOrEqual(5);
    expect(Math.min(...ends)).toBeLessThan(0.8);
  });
});
