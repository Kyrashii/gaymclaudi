import type { Sketch } from './sim/parse';

/** Size of a home-made board. */
export const BW = 6, BH = 7;
/** Letters of a sketch in the order of their code letters, so links only hold a to v. Append only: old links must stay readable. */
const ALPHABET = '.~ @x*123abfoc=smZNh', A = 97;
export interface Board { look: number; sun: Sketch['sun']; cells: string[] }
export const LOOK_COUNT = 10;

export const blank = (): Board => ({ look: 0, sun: 'e', cells: [...'........*...........2......@3..3.x........'] });

export const encode = (b: Board) => `${b.look}${b.sun}${b.cells.map((c) => String.fromCharCode(A + ALPHABET.indexOf(c))).join('')}`;
/** Reads a link. It comes from outside, so anything odd gives `null`. */
export function decode(code: string): Board | null {
  if (!new RegExp(`^[0-9][nesw][a-${String.fromCharCode(A + ALPHABET.length - 1)}]{${BW * BH}}$`).test(code)) return null;
  const b: Board = { look: Number(code[0]), sun: code[1] as Sketch['sun'], cells: [...code.slice(2)].map((c) => ALPHABET[c.charCodeAt(0) - A]) }, n = (ch: string) => b.cells.filter((c) => c === ch).length;
  return n('@') === 1 && n('x') === 1 && n('*') <= 1 && n('h') !== 1 && n('h') <= 2 ? b : null;
}

/** A lone moon hole waits for its twin and counts as meadow. The low sun belongs to the evening scenery. */
export function toSketch(b: Board, name = 'Eigenes Rätsel', par = 0): Sketch {
  const lone = b.cells.filter((c) => c === 'h').length === 1, rows = Array.from({ length: BH }, (_, y) => b.cells.slice(y * BW, y * BW + BW).join('').replaceAll('h', lone ? '.' : 'h'));
  return { name, map: rows.join('\n'), sun: b.sun, dusk: b.look === 7, par };
}

/** Paints a cell. Calf and puddle never vanish: they swap places with what is there. */
export function put(b: Board, c: number, ch: string): Board {
  const cells = [...b.cells], old = cells[c];
  if (old === ch) { if ('@x'.includes(ch) || ch === '.') return b; cells[c] = '.'; return { ...b, cells }; }
  if ('@x'.includes(old)) { if (!'@x'.includes(ch)) return b; }
  if ('@x*'.includes(ch)) { const from = cells.indexOf(ch); if (from >= 0) cells[from] = '@x'.includes(old) ? old : '.'; }
  if (ch === 'h') { const have = cells.flatMap((q, i) => (q === 'h' ? [i] : [])); if (have.length > 1) cells[have[0]] = '.'; }
  cells[c] = ch; return { ...b, cells };
}

/** The board that is being tried out or came with a link. */
let current: Sketch & { look: number } = { ...toSketch(blank()), look: 0 };
export const setCurrent = (b: Board, name: string, par: number) => { current = { ...toSketch(b, name, par), look: b.look }; };
export const own = () => current;
