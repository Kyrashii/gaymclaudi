import { describe, expect, it } from 'vitest';
import { GH, GW, ITEMS, beside, spot, way } from './garden';
import { LETTERS } from './letters';
import { WORLDS } from './levels/index';
import { parse } from './sim/parse';
import { solve } from './sim/solver';
import { BRICKS } from './ui/bricks';
import { blank, decode, encode, put, toSketch } from './workshop';

describe('home-made puzzles', () => {
  it('start from a board that can be solved, and survive the way through a link', () => {
    const b = blank(), back = decode(encode(b))!, l = parse(toSketch(back));
    expect(back).toEqual(b); expect(solve(l, l.start, { cheap: true })?.turns).toBe(2);
  });
  it('carry every brick of the palette through a link', () => {
    let b = blank(); BRICKS.forEach((k, i) => { b = put(b, i, k.ch); }); b = put(b, 41, 'h');
    expect(decode(encode(b))?.cells).toEqual(b.cells); expect(() => toSketch(b)).not.toThrow();
  });
  it('refuse links that somebody has tampered with', () => {
    const code = encode(blank());
    for (const bad of ['', code.slice(1), code + 'a', code.replace(/.$/, 'z'), code.replace('d', 'a'), code.replace(/^./, 'x'), '<b>' + code.slice(3)]) expect(decode(bad), bad).toBeNull();
    expect(decode(encode(put(blank(), 0, 'h'))), 'a moon hole without its twin').toBeNull();
  });
  it('never lose the calf or the puddle while painting', () => {
    let b = blank(); const calf = b.cells.indexOf('@');
    for (const k of BRICKS) for (let c = 0; c < b.cells.length; c++) { b = put(b, c, k.ch); expect(b.cells.filter((q) => q === '@')).toHaveLength(1); expect(b.cells.filter((q) => q === 'x')).toHaveLength(1); }
    b = put(blank(), calf, 'x'); expect(b.cells.filter((q) => '@x'.includes(q)).sort()).toEqual(['@', 'x']);
  });
});

describe('moon garden', () => {
  it('has room for every piece and still lets the calf reach each of them', () => {
    const taken = new Set([GW + 5]); for (const _ of ITEMS) { const c = spot([...taken, GW * GH - 5]); expect(c).toBeGreaterThanOrEqual(0); taken.add(c); }
    for (const c of taken) expect(beside(c).some((n) => !taken.has(n) && way(GW * GH - 5, n, taken)), `cell ${c}`).toBe(true);
  });
  it('knows no way through furniture', () => { const wall = new Set(Array.from({ length: GW }, (_, x) => 3 * GW + x)); expect(way(0, GW * GH - 1, wall)).toBeNull(); wall.delete(3 * GW); expect(way(0, GW * GH - 1, wall)).toHaveLength(GW + GH - 2); });
});
it('Mama writes for every world', () => { expect(LETTERS).toHaveLength(WORLDS.length); });
