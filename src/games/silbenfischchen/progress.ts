import type { Save } from '@kit';
import { APPENDIX, CHAPTERS, PAGES, type Page } from './seiten/seiten';
import type { State } from './sim/rules';

/** A page somebody has begun, so a killed tab loses nothing. */
export interface Begun { id: string; words: string[]; belly: string; wave: number; moves: number; hints: number; back: { words: string[]; belly: string }[]; ear: boolean;
  /** Words and belly the page began with. A page that was rewritten since starts anew. */
  sig?: string }
export interface Placed { w: string; x: number; y: number; flip?: boolean }
export const FRESH = {
  /** Stars per page id. */
  stars: {} as Record<string, number>,
  /** Folded corners found, by page id. */
  ears: [] as string[],
  /** Things seen, for the dictionary. */
  seen: [] as string[],
  /** Things in the dictionary the player has not looked at. */
  fresh: [] as string[],
  /** Scenes already played, for example '1:0' or '1:end'. */
  scenes: [] as string[],
  /** Explanations already given. */
  told: [] as string[],
  begun: null as Begun | null,
  hat: -1, hatsSeen: 0,
  ladder: { n: 0, crowns: 0, way: [] as string[] },
  loose: { done: [0, 0, 0, 0, 0], stars: 0 },
  /** Bits per day: easy page, hard page, ladder. */
  days: {} as Record<string, number>,
  own: { back: 0, things: [] as Placed[] },
};
export type Data = typeof FRESH;

/** Stars a hat costs. They are not spent, just needed. Same order as art/huete.png. */
export const HATS: { name: string; at: number }[] = [
  { name: 'Schlafmütze', at: 5 }, { name: 'Blütenkranz', at: 15 }, { name: 'Pilzhut', at: 28 }, { name: 'Ohrenwärmer', at: 42 }, { name: 'Sonnenhut', at: 58 }, { name: 'Froschkappe', at: 75 }, { name: 'Kochmütze', at: 93 },
  { name: 'Buchhut', at: 112 }, { name: 'Zylinder', at: 132 }, { name: 'Piratenhut', at: 153 }, { name: 'Törtchen', at: 175 }, { name: 'Zauberhut', at: 198 }, { name: 'Eselsohren', at: 222 }, { name: 'Krone', at: 250 },
];
/** Frame in art/huete.png per entry above. */
export const HAT_FRAME = [0, 1, 8, 9, 7, 4, 6, 11, 3, 10, 12, 5, 13, 2];
/** Corners that open the appendix. */
export const EARS_NEEDED = 40;
/** Solved pages that open the next chapter. */
export const NEEDED = 8;

export const starsFor = (moves: number, par: number, hints: number) => (hints ? (moves <= par + 3 ? 2 : 1) : moves <= par ? 3 : moves <= par + 3 ? 2 : 1);
const day0 = Date.UTC(2026, 11, 24);
export const today = () => { const d = new Date(); return Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - day0) / 864e5)); };

export class Progress {
  constructor(private save: Save<Data>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }

  stars(id: string) { return this.data.stars[id] ?? 0; }
  solved(chapter: number) { return CHAPTERS[chapter].filter((p) => this.stars(p.id)).length; }
  /** Story, loose pages and daily pages together. */
  get allStars() { return Object.values(this.data.stars).reduce((a, b) => a + b, 0) + this.data.loose.stars; }
  chapterOpen(c: number): boolean { return c === 0 || (c === APPENDIX ? this.data.ears.length >= EARS_NEEDED && this.solved(c - 1) >= NEEDED : this.solved(c - 1) >= NEEDED); }
  /** Two pages may stay unsolved while going on; the last page wants the others first. */
  pageOpen(p: Page): boolean {
    if (!this.chapterOpen(p.chapter)) return false;
    const done = this.solved(p.chapter), last = CHAPTERS[p.chapter].length - 1;
    return this.stars(p.id) > 0 || p.n <= done + (p.n === last ? 0 : 1);
  }
  /** Where "Weiterlesen" leads. */
  next(): Page {
    const b = this.data.begun && PAGES.find((p) => p.id === this.data.begun!.id);
    if (b) return b;
    return PAGES.find((p) => !this.stars(p.id) && this.pageOpen(p)) ?? PAGES[PAGES.length - 1];
  }
  finish(id: string, stars: number) { if (stars > this.stars(id)) this.data.stars[id] = stars; }
  /** Returns true for a first meeting. */
  meet(w: string) { if (this.data.seen.includes(w)) return false; this.data.seen.push(w); this.data.fresh.push(w); return true; }
  tell(what: string) { if (this.data.told.includes(what)) return false; this.data.told.push(what); return true; }
  begun(id: string, s: State, r: Omit<Begun, 'id' | 'words' | 'belly'>) { this.data.begun = { id, words: s.words, belly: s.belly, ...r }; }
  hatOpen(i: number) { return this.allStars >= HATS[i].at; }
  /** Days in a row with at least one task done, up to today or yesterday. */
  streak(now = today()) { let d = this.data.days[now] ? now : now - 1, n = 0; while (this.data.days[d]) { n++; d--; } return n; }
  /** What is there to play besides the story. */
  open(mode: 'leiter' | 'tag' | 'lose' | 'eigene') { return this.solved(0) >= { leiter: 4, tag: 8, lose: 8, eigene: 3 }[mode] || this.solved(1) > 0; }
}
