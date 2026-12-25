/** Cards are numbers: suit * 13 + rank - 1. Suits: 0 heart, 1 diamond, 2 clover, 3 spade. */
export type Farbe = 0 | 1 | 2 | 3;
export const FARBEN = ['Herz', 'Karo', 'Klee', 'Pik'] as const;
export const WERTE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'] as const;
/** Fits on everything and lets everything follow. */
export const WOLKE = 52;
export const KEKS = 53;
export const farbe = (k: number): number => (k >= 52 ? -1 : Math.floor(k / 13));
export const wert = (k: number): number => (k >= 52 ? 0 : (k % 13) + 1);
export const rot = (k: number) => k < 26;
export const name = (k: number) => (k === WOLKE ? 'Wolke' : k === KEKS ? 'Glückskeks' : `${FARBEN[farbe(k)]} ${WERTE[wert(k)]}`);

/** Same generator as the kit, repeated here because the build tools run without it. */
export class Wuerfel {
  s: number;
  constructor(s: number) { this.s = s >>> 0; }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n: number) { return Math.floor(this.next() * n); }
  misch<T>(l: T[]): T[] { for (let i = l.length - 1; i > 0; i--) { const j = this.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }
}
export const deck = (n = 1) => Array.from({ length: 52 * n }, (_, i) => i % 52);
