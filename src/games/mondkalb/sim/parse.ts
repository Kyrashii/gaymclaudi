import { look, T, type Dir, type Level } from './rules';

/** How a level is written down. See `parse` for the letters. */
export interface Sketch {
  name: string;
  map: string;
  /** Side where the sun starts: n, e, s or w. */
  sun: 'n' | 'e' | 's' | 'w';
  /** Clouds as `x,y`, because they float above other things. */
  clouds?: [number, number][];
  /** The sun can be lowered here. `low` starts that way. */
  dusk?: boolean; low?: boolean;
  /** Fewest moves of the sun that lead home. Checked by the tests. */
  par: number;
  /** Shown above the board, for new ideas. */
  tip?: string;
}

/**
 * `.` meadow, space nothing, `~` water, `1`-`3` things of that height, `a` crate, `b` churn (2 high),
 * `f` sunflower, `m` moon rune, `s` sun rune, `=` gate, `c` cat, `o` bean, `@` calf, `x` puddle, `*` clover,
 * `Z` and `N` crystals leaning like the middle stroke of the letter, `h` and `j` moon holes, each letter twice,
 * `g` the little sister Flocke, who needs a second puddle, `A` crate on a moon rune, `B` crate on a sun rune.
 */
export function parse(k: Sketch): Level {
  const l = read(k);
  const { shade } = look(l, l.start);
  if (!shade[l.start.hero] || (l.start.pal !== undefined && !shade[l.start.pal])) throw new Error(`${k.name}: the calf starts in the sun`);
  return l;
}
/** The same without asking for a calf in the shade, for boards that are still being built. */
export function read(k: Sketch): Level {
  const rows = k.map.replace(/^\n|\n\s*$/g, '').split('\n'), h = rows.length, w = Math.max(...rows.map((r) => r.length)), n = w * h;
  const l: Level = {
    w, h, terrain: new Uint8Array(n), rock: new Uint8Array(n), flower: new Uint8Array(n), beans: [], star: -1, runes: [], mirror: new Uint8Array(n), twin: new Int16Array(n).fill(-1), dusk: !!k.dusk,
    start: { hero: -1, sun: 'nesw'.indexOf(k.sun) as Dir, low: !!k.low, star: false, crates: [], beans: [], cats: [], clouds: (k.clouds ?? []).map(([x, y]) => y * w + x), filled: [] },
  };
  const holes: Record<'h' | 'j', number[]> = { h: [], j: [] };
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    const c = y * w + x, s = l.start;
    if (ch === ' ') return;
    l.terrain[c] = ch === '~' ? T.Water : ch === '=' ? T.Gate : ch === 'x' ? T.Goal : ch === 'm' || ch === 'A' ? T.MoonRune : ch === 's' || ch === 'B' ? T.SunRune : ch === 'h' || ch === 'j' ? T.Hole : T.Ground;
    if (ch >= '1' && ch <= '3') l.rock[c] = Number(ch);
    else if (ch === 'a' || ch === 'A' || ch === 'B') s.crates.push(c * 4 + 1);
    else if (ch === 'b') s.crates.push(c * 4 + 2);
    else if (ch === 'f') l.flower[c] = 1;
    else if (ch === 'o') { l.beans.push(c); s.beans.push(0); }
    else if (ch === 'c') s.cats.push(c);
    else if (ch === '*') l.star = c;
    else if (ch === '@') s.hero = c;
    else if (ch === 'g') s.pal = c;
    else if (ch === 'Z' || ch === 'N') { l.mirror[c] = ch === 'Z' ? 1 : 2; l.rock[c] = 1; }
    else if (ch === 'h' || ch === 'j') holes[ch].push(c);
    else if (!'.~=xms'.includes(ch)) throw new Error(`${k.name}: unknown letter ${ch}`);
    if (ch === 'm' || ch === 's' || ch === 'A' || ch === 'B') l.runes.push(c);
  }));
  for (const [a, b, more] of Object.values(holes)) if (a !== undefined) { if (b === undefined || more !== undefined) throw new Error(`${k.name}: a moon hole needs exactly one twin`); l.twin[a] = b; l.twin[b] = a; }
  if (l.start.hero < 0) throw new Error(`${k.name}: no calf`);
  return l;
}
