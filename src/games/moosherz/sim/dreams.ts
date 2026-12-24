import type { Rng } from '@kit/math';
import type { BossId, FoeId } from './foes';
import { flag, type State } from './state';

export type DreamId = 'schlummer' | 'tief' | 'vier' | 'endlos';
/** One wave: who comes, a capital B behind the name makes it big. */
type Wave = BossId | [FoeId | `${FoeId}B`, number][];
export interface DreamDef { name: string; text: string; waves: Wave[] | null; prize?: 'pin:wabe' | 'pin:funke' | 'pin:krone'; open: (s: State) => boolean; locked: string }

export const DREAMS: Record<DreamId, DreamDef> = {
  schlummer: { name: 'Kleiner Schlummer', text: 'Fünf Wellen', prize: 'pin:wabe', open: (s) => flag(s, 'boss:d1') > 0, locked: 'Nach dem ersten Schläfer', waves: [[['tropf', 4]], [['distel', 2], ['tropf', 2]], [['fledder', 5]], [['kaefer', 2], ['blume', 1]], [['distelB', 1], ['tropf', 2]]] },
  tief: { name: 'Tiefer Schlaf', text: 'Sechs Wellen', prize: 'pin:funke', open: (s) => flag(s, 'boss:d3') > 0, locked: 'Nach dem dritten Schläfer', waves: [[['krabbe', 3]], [['assel', 2], ['distel', 2]], [['flocke', 4]], [['kaefer', 3], ['fledder', 2]], [['wicht', 3]], [['krabbeB', 1], ['assel', 2]]] },
  vier: { name: 'Die vier Schläfer', text: 'Alle Bosse am Stück', prize: 'pin:krone', open: (s) => flag(s, 'ende') > 0, locked: 'Wenn das Tal wieder blüht', waves: ['knurz', 'klapp', 'widder', 'dornling'] },
  endlos: { name: 'Endlostraum', text: 'Wie viele Wellen schaffst du?', open: (s) => flag(s, 'traum:tief') > 0, locked: 'Nach dem Tiefen Schlaf', waves: null },
};

const CROWD: [FoeId, cost: number][] = [['tropf', 2], ['fledder', 2], ['distel', 3], ['flocke', 4], ['blume', 4], ['krabbe', 5], ['kaefer', 5], ['assel', 6], ['wicht', 7]];
const SKY: typeof CROWD = [['donner', 6], ['nebel', 6], ['schaf', 4]];
/** Wave `n` (from 1) of the endless dream: every one costs a little more, every seventh is a boss. */
export function endless(n: number, rng: Rng, sky = false): Wave {
  if (n % 7 === 0) return (['knurz', 'klapp', 'widder', 'dornling'] as const)[(n / 7 - 1) % 4];
  const out: [FoeId | `${FoeId}B`, number][] = []; let left = 6 + n * 2.4, room = 7;
  if (n % 5 === 0) { out.push([`${rng.pick(['distel', 'kaefer', 'krabbe', 'wicht'] as FoeId[])}B`, 1]); left -= 10; room--; }
  while (left >= 2 && room > 0) { const all = [...CROWD, ...(sky ? SKY : [])].filter(([, c], i) => c <= left && i < 3 + n), [k] = rng.pick(all.slice(-5)); left -= all.find(([q]) => q === k)![1]; room--; const o = out.find(([q]) => q === k); if (o) o[1]++; else out.push([k, 1]); }
  return out;
}
export interface Dream { id: DreamId; /** Current wave, from 1. */ n: number; /** Seconds until the next one. */ wait: number; done: boolean }
