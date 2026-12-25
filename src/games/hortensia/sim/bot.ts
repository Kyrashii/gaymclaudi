import { CHESTS, PIECES, isChain, topOf, type Chain } from './data';
import { Game, fresh } from './game';

export interface Diary { minutes: number; /** Minute and taps when each piece was placed. */ pieces: { n: number; minute: number; taps: number }[]; game: Game }
/** Two equal things, but one is kept for a wish. */
function couple(g: Game, keep: Set<string>): [number, number] | null {
  const seen = new Map<string, number[]>(), b = g.board;
  b.cells.forEach((c, i) => { if (c && c.l < topOf(c.k)) seen.set(c.k + c.l, [...(seen.get(c.k + c.l) ?? []), i]); });
  for (const [key, list] of seen) {
    const loose = list.filter((i) => b.movable(i));
    if (list.length > (keep.has(key) ? 2 : 1) && loose.length) return [loose[0], list.find((i) => i !== loose[0] && !b.movable(i)) ?? list.find((i) => i !== loose[0])!];
  }
  return null;
}

/**
 * Plays like a person who does not plan ahead: lays equal things together, serves whoever can be
 * served, buys the cheapest piece. `each` is the time per tap in seconds.
 */
export function play(seed: number, o: { minutes: number; each?: number; stop?(g: Game): boolean }): Diary {
  const g = new Game(fresh(seed)), out: Diary = { minutes: 0, pieces: [], game: g }, each = o.each ?? 1;
  let t = 0, taps = 0;
  const step = () => { taps++; t += each; g.tick(each); g.take(); };
  while (t < o.minutes * 60 && !o.stop?.(g)) {
    step();
    const { s, board: b } = g, served = [0, 1, 2].find((i) => g.ready(i));
    if (served !== undefined) { g.fulfil(served); continue; }
    const useful = b.cells.findIndex((c) => !!c && !c.web && (c.k === 'taler' || c.k === 'kissen' || (c.k === 'ei' && c.l === 4)));
    if (useful >= 0) { g.use(useful); continue; }
    // A better chest pays for itself, so it comes before furniture that costs more.
    const buy = PIECES.filter((p, i) => !(p.id in s.placed) && g.roomOpen(Math.floor(i / 7))).sort((a, c) => a.price - c.price)[0];
    const chest = CHESTS.map((_, i) => i).filter((i) => g.chestOpen(i) && g.chestCost(i) !== null).sort((a, c) => g.chestCost(a)! - g.chestCost(c)!)[0];
    if (chest !== undefined && s.taler >= g.chestCost(chest)! && (!buy || g.chestCost(chest)! < buy.price * 2.5)) { g.upgrade(chest); continue; }
    if (buy && s.taler >= buy.price) { g.place(buy.id, 0); out.pieces.push({ n: g.count, minute: t / 60, taps }); t += 6; continue; }
    // Glows happen by themselves or not at all.
    const show = s.wishes.findIndex((w) => w?.glow && !w.lit); if (show >= 0 && g.rng.chance(0.01)) { g.later(show); continue; }
    const need = s.wishes.flatMap((w) => w?.need ?? []), wanted = new Set(need.map((n) => n.k + n.l)), pair = couple(g, wanted);
    if (pair) { g.move(pair[0], pair[1]); continue; }
    const fire = b.cells.findIndex((c) => c?.k === 'funke' && !c.web), best = b.cells.reduce((m, c, i) => (c && isChain(c.k) && c.l < 8 && (m < 0 || c.l > b.cells[m]!.l) ? i : m), -1);
    if (fire >= 0 && best >= 0 && b.cells[best]!.l > 3) { g.move(fire, best); continue; }
    const space = b.cells.filter((c, i) => !c && !b.rubble[i]).length;
    if (space > 1) {
      if (s.sack.length && space > 4) { g.unpack(); continue; }
      const next = need.filter((n) => !b.cells.some((c) => c && !c.web && c.k === n.k && c.l === n.l)).sort((x, y) => x.l - y.l)[0], k: Chain = next?.k ?? 'wolle', i = CHESTS.findIndex((c) => c.chains.includes(k));
      s.chests[i].pick = (g.chainsOf(i).indexOf(k) + 1) as 1 | 2;
      g.draw(i); continue;
    }
    const any = couple(g, new Set());
    if (any) { g.move(any[0], any[1]); continue; }
    // No space: the least useful thing goes.
    const drop = b.cells.map((c, i) => ({ c, i })).filter((x) => x.c && !x.c.web && x.c.k !== 'ei').sort((x, y) => (wanted.has(x.c!.k + x.c!.l) ? 99 : x.c!.l) - (wanted.has(y.c!.k + y.c!.l) ? 99 : y.c!.l))[0];
    if (drop) g.hoard(drop.i); else g.later(g.rng.int(0, 2));
  }
  out.minutes = t / 60;
  return out;
}
