import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { apart, ladderAt, wayTo } from './leiter/leiter';
import { EARS_NEEDED, FRESH, NEEDED, Progress } from './progress';
import { APPENDIX, CHAPTERS, EARS, PAGES } from './seiten/seiten';
import { CLOUDS, COMPOUNDS, PICTURES } from './sim/lists';
import { LEVELS, roll } from './sim/dice';
import { BELLY, COMPOUND, PICTURE, granted, known, play, solve, solved, spell, type State } from './sim/rules';
import { ENTRY, GROUPS } from './sim/texts';

const letters = (s: State) => [...s.words.join('').replaceAll('+', ''), ...s.belly].sort().join('');
/** Plays the whole page the shortest way, wave after wave. */
const run = (p: (typeof PAGES)[number]) => { let s: State = { words: p.words, belly: p.belly }; return p.waves.map((w) => { const way = solve(s, p.rules, (x) => solved(x.words, w.wants)); for (const m of way ?? []) s = play(s, p.rules, m)!; return way?.length; }); };

describe('the book', () => {
  it('every page can be solved, and the stars ask for exactly the shortest way', () => {
    for (const p of PAGES) expect(run(p), p.id).toEqual(p.waves.map((w) => w.par));
  }, 60000);
  it('every folded corner can be reached, and enough of them open the appendix', () => {
    for (const p of PAGES) if (p.secret) {
      expect(p.words, p.id).not.toContain(p.secret);
      expect(solve(p, p.rules, (s) => s.words.includes(p.secret!)), p.id).toBeTruthy();
    }
    expect(PAGES.filter((p) => p.secret && p.chapter < APPENDIX).length).toBeGreaterThan(EARS_NEEDED + 10);
    expect(EARS).toBeLessThanOrEqual(PAGES.length);
  }, 60000);
  it('starts with known words and drawable wishes', () => {
    for (const p of PAGES) { expect(p.words.every(known), p.id).toBe(true); expect(p.belly.length).toBeLessThanOrEqual(BELLY); for (const w of p.waves) for (const list of w.wants) for (const t of list) expect(PICTURE.has(t) || COMPOUND.has(t), `${p.id} ${t}`).toBe(true); }
  });
  it('opens to the end for somebody who solves what is open', () => {
    const save = { data: structuredClone(FRESH), write() {}, reset() {} }, me = new Progress(save);
    for (let i = 0; i < PAGES.length; i++) { const p = me.next(); expect(me.stars(p.id), p.id).toBe(0); me.finish(p.id, 1); if (p.secret) save.data.ears.push(p.id); }
    expect(PAGES.every((p) => me.stars(p.id))).toBe(true);
    const lazy = new Progress({ data: structuredClone(FRESH), write() {}, reset() {} });
    for (const p of CHAPTERS[0].slice(0, NEEDED - 1)) lazy.finish(p.id, 3);
    expect(lazy.chapterOpen(1)).toBe(false);
  });
});

describe('letters', () => {
  it('are never lost, and every move can be taken back', () => {
    const r = { grow: true, shake: true, glue: true };
    for (const p of PAGES.slice(60).filter((q) => !/[?*]/.test(q.belly))) {
      const start: State = { words: p.words, belly: p.belly }, way = solve(start, r, (s) => solved(s.words, p.waves[0].wants))!;
      let s = start;
      for (const m of way) { const next = play(s, r, m)!; expect(letters(next)).toBe(letters(start)); s = next; }
      expect(solve(s, r, (x) => [...x.words].sort().join() === [...start.words].sort().join()), p.id).toBeTruthy();
    }
  }, 60000);
  it('leave nails and a full belly alone', () => {
    const s = { words: ['HOSE', 'HAND'], belly: 'RRRRRRR' };
    expect(spell(s, { nails: { 0: [0] } }, { kind: 'swap', slot: 0, at: 0, letter: 'R' })).toBeNull();
    expect(play(s, { grow: true }, { kind: 'eat', slot: 1, at: 0 })).toBeNull();
    expect(play(s, {}, { kind: 'swap', slot: 0, at: 0, letter: 'R' })).toEqual({ words: ['ROSE', 'HAND'], belly: 'HRRRRRR' });
  });
  it('odd tiles work once: a question mark becomes a letter, quotation marks copy one, even a nailed one', () => {
    const s = { words: ['HASE', 'HOSE'], belly: '*?' }, r = { nails: { 1: [0] } };
    const a = play(s, r, { kind: 'swap', slot: 0, at: 0, letter: '?', as: 'N' })!; expect(a).toEqual({ words: ['NASE', 'HOSE'], belly: '*H' });
    expect(play(a, r, { kind: 'swap', slot: 0, at: 0, letter: '?', as: 'V' })).toBeNull();
    expect(play(s, r, { kind: 'swap', slot: 0, at: 0, letter: '?', as: 'X' })).toBeNull();
    expect(play(a, r, { kind: 'quote', slot: 1, at: 2 })).toEqual({ words: ['NASE', 'HOSE'], belly: 'HS' });
  });
  it('one thing cannot grant two wishes', () => {
    expect(solved(['HUND', 'HAND'], [GROUPS.fell.words, ['HUND']])).toBe(false);
    expect(granted(['HUND', 'HASE'], [GROUPS.fell.words, ['HUND']])).toEqual([1, 0]);
  });
});

describe('texts and lists', () => {
  it('has a wish and a note for every thing, no word twice', () => {
    const all = [...PICTURES, ...COMPOUNDS];
    expect(all.filter((w) => !ENTRY.has(w))).toEqual([]);
    expect(new Set([...all, ...CLOUDS]).size).toBe(all.length + CLOUDS.length);
    for (const c of COMPOUNDS) for (const part of c.split('+')) expect(PICTURE.has(part), c).toBe(true);
  });
});

describe('endless modes', () => {
  it('rolls pages that keep their promise, the same ones for everybody', () => {
    LEVELS.slice(0, 3).forEach((l, i) => { const p = roll(100 + i, l.recipe, 1); expect(roll(100 + i, l.recipe, 1)).toEqual(p); expect(solve(p, l.recipe.skills, (s) => p.wants.every((w) => s.words.includes(w)))?.length).toBe(p.par); });
  }, 60000);
  it('builds ladders whose hint way is a real one', () => {
    const dict = new Set(readFileSync(new URL('./leiter/woerter.txt', import.meta.url), 'utf8').split('\n'));
    for (let n = 0; n < 150; n++) { const l = ladderAt(n), way = wayTo(l.from, l.to)!; expect(way.length - 1).toBe(l.par); for (let i = 1; i < way.length; i++) { expect(apart(way[i - 1], way[i])).toBe(1); expect(dict.has(way[i]), way[i]).toBe(true); } }
  });
});
