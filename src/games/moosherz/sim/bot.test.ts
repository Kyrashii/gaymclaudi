import { describe, expect, it } from 'vitest';
import { makeArea } from '../data/maps';
import { T } from './area';
import { Bot } from './bot';
import { DREAMS, type DreamId } from './dreams';
import { PINS, ownsPin } from './pins';
import { BOOK, FRESH, MOOS_ALL, bookFull, flag, type State } from './state';
import { World } from './world';

describe('Moosherz', () => {
  it('can be played from the first needle to the last moss child', () => {
    const w = new World(structuredClone(FRESH), makeArea);
    w.enter('innen', { link: 'innen:o' }); w.events = [];
    const b = new Bot(w);
    let n = 0;
    while (n++ < 1100 && b.act());
    if (process.env.BOT) console.log(b.log.join('\n'), '\n', n, 'things done', Math.round(b.steps / 3600), 'min', JSON.stringify({ ...w.state, flags: 0 }));
    expect(b.log.filter((l) => l.startsWith('GAVE UP'))).toEqual([]);
    // Falling over happens, but a careful player should not see her bed all the time.
    expect(b.naps).toBeLessThanOrEqual(3);
    expect(['d1', 'd2', 'd3', 'd4', 'd5'].filter((d) => !flag(w.state, `boss:${d}`))).toEqual([]);
    const lost = ['welt', 'innen', 'd1', 'd2', 'd3', 'd4', 'd5'].flatMap((id) => makeArea(id).things.filter((t) => (t.k === 'moos' || ('moos' in t.s && t.s.moos)) && !flag(w.state, t.id)).map((t) => t.id));
    expect(lost).toEqual([]);
    expect(w.state.moos).toBe(MOOS_ALL);
    if (process.env.BOT) console.log('pins', PINS.filter((q) => ownsPin(w.state, q)).join(' '), 'book', BOOK.map((k) => flag(w.state, `foe:${k}`)).join(' '));
    // Everything that hangs in the valley is found; three badges wait in dreams, one in the shop, one for racers and one for the lantern feast.
    expect(PINS.filter((q) => !ownsPin(w.state, q))).toEqual(['klee', 'wabe', 'funke', 'krone', 'pfote', 'mond']);
    expect(bookFull(w.state)).toBe(true);

    // Nobody may get stuck: from wherever Mirle gets to, she finds back to the entrance.
    for (const id of ['d1', 'd2', 'd3', 'd4', 'd5', 'welt']) {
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
    ['d1', { max: 8, needle: 1 }], ['d2', { max: 12, needle: 1 }], ['d3', { max: 14, needle: 1 }], ['d4', { max: 18, needle: 2 }], ['d5', { max: 20, needle: 3, flags: { schirm: 1 } }],
  ])('has a fair boss in %s', (id, kit) => {
    const ends = Array.from({ length: 8 }, (_, k) => {
      const items = { nadel: true, ahorn: true, nuss: id !== 'd1', ranke: id !== 'd1', glut: id > 'd2' }, wide = id === 'd5' ? 100 : 60;
      const w = new World({ ...structuredClone(FRESH), ...structuredClone(kit), hp: kit.max!, items }, makeArea, k + 1);
      w.enter(id, { link: id }); w.events = [];
      const t = w.area.things.find((o) => o.k === 'boss')!; w.hero.x = t.x; w.hero.y = t.y + wide;
      const b = new Bot(w); b.brave = false; b.wait(1.5);
      return b.boss() ? w.state.hp / w.state.max : 0;
    });
    if (process.env.BOT) console.log(id, ends.map((e) => e.toFixed(2)).join(' '));
    expect(ends.filter((e) => e > 0).length).toBeGreaterThanOrEqual(5);
    expect(Math.min(...ends)).toBeLessThan(0.8);
  });

  it.each<[DreamId, Partial<State>]>([['schlummer', { max: 10, needle: 1 }], ['tief', { max: 16, needle: 2 }]])('has a dream that can be won: %s', (id, kit) => {
    const ends = Array.from({ length: 6 }, (_, k) => {
      const w = new World({ ...structuredClone(FRESH), ...kit, hp: kit.max!, items: { nadel: true, ahorn: true, nuss: true, ranke: id === 'tief', glut: id === 'tief' } }, makeArea, k + 1), b = new Bot(w);
      w.sleepIn(id); w.events = [];
      for (let i = 0; i < 400 && !w.dream!.done && w.hero.act !== 'dead'; i++) if (w.foes.length) b.fight(); else b.wait(0.2);
      return w.dream!.done ? w.state.hp / w.state.max : 0;
    });
    if (process.env.BOT) console.log(id, ends.map((e) => e.toFixed(2)).join(' '));
    expect(ends.filter((e) => e > 0).length).toBeGreaterThanOrEqual(3);
  });

  it('dreams of bosses without waking the valley, and spares the honey', () => {
    const w = new World({ ...structuredClone(FRESH), hp: 6, honey: 2, needle: 3, items: { nadel: true, ahorn: true, nuss: true, ranke: true, glut: true } }, makeArea), still = { x: 0, y: 0, held: false };
    w.sleepIn('vier');
    const met: string[] = [];
    for (let i = 0; i < 60 * 60 && !w.dream!.done; i++) { w.step(1 / 60, still); w.hero.safe = 1; if (w.boss && w.boss.t > 0) { met.push(w.boss.kind); (w as unknown as { bossDown(f: unknown): void }).bossDown(w.boss); } }
    expect(met).toEqual(DREAMS.vier.waves);
    expect(Object.keys(w.state.flags).filter((f) => f.startsWith('boss:'))).toEqual([]);
    w.hero.safe = 0; w.state.hp = 1; w.hurt(2, w.hero.x + 5, w.hero.y);
    expect([w.hero.act, w.state.honey]).toEqual(['dead', 2]);
  });

  it('rolls through a shot that would hit someone who stands', () => {
    const meet = (roll: boolean) => {
      const w = new World({ ...structuredClone(FRESH), items: { ...FRESH.items, nadel: true } }, makeArea); w.sleepIn('schlummer'); w.hero.safe = 0;
      w.shoot('samen', w.hero.x, w.hero.y - 34, Math.PI / 2, 92);
      for (let i = 0; i < 40; i++) { if (roll && i === 12) w.roll(); w.step(1 / 60, { x: 0, y: roll && i >= 11 ? -1 : 0, held: false }); }
      return w.state.hp;
    };
    expect(meet(false)).toBeLessThan(FRESH.hp); expect(meet(true)).toBe(FRESH.hp);
  });
});
