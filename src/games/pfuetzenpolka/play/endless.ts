import type { Level } from './chart';
import { RULES, type Carry, type Rules } from './stage';

/** "Dauerregen": short songs one after the other, faster and denser, until the umbrellas are gone. */
export type GiftId = 'schirme' | 'flicken' | 'breit' | 'gold' | 'lang' | 'ruhe' | 'punkte';
export const GIFTS: Record<GiftId, { name: string; about: string; icon: string; max: number }> = {
  schirme: { name: 'Schirmständer', about: '3 Schirme sofort', icon: 'i-schirm', max: 99 },
  flicken: { name: 'Flickzeug', about: 'Nach jeder Runde ein Schirm mehr', icon: 'i-herz', max: 2 },
  breit: { name: 'Breite Trommeln', about: 'Trefferfenster 12 % größer', icon: 'i-ente', max: 3 },
  gold: { name: 'Goldregen', about: 'Der Regenbogen füllt sich 40 % schneller', icon: 'i-stern', max: 3 },
  lang: { name: 'Langer Bogen', about: 'Der Regenbogen hält 3 Sekunden länger', icon: 'i-wunsch', max: 2 },
  ruhe: { name: 'Schneckenpost', about: 'Alle Lieder 6 % langsamer', icon: 'i-schnecke', max: 4 },
  punkte: { name: 'Lauter Applaus', about: '25 % mehr Punkte', icon: 'i-noten', max: 4 },
};
export const MOST = 9;
export interface Run { seed: number; round: number; lives: number; start: Level; gifts: GiftId[]; carry: Carry; perfect: number; rainbows: number }

export const newRun = (seed: number, start: Level): Run => ({ seed, round: 0, lives: 6, start, gifts: [], carry: { score: 0, streak: 0, best: 0, rainbow: 0 }, perfect: 0, rainbows: 0 });
const count = (r: Run, g: GiftId) => r.gifts.filter((x) => x === g).length;
export const tempoOf = (r: Run) => Math.min(1.45, 1 + r.round * 0.035) * 0.94 ** count(r, 'ruhe');
export const levelOf = (r: Run) => Math.min(3, r.start + Math.floor(r.round / 3)) as Level;
export const seedOf = (r: Run) => (r.seed * 31 + r.round * 7919) >>> 0;
export const rainbowTime = (r: Run) => 9 + 3 * count(r, 'lang');
export const rulesOf = (r: Run): Rules => ({ ...RULES, lives: r.lives, wide: 1 + 0.12 * count(r, 'breit'), gold: 1 + 0.4 * count(r, 'gold'), points: 1 + 0.25 * count(r, 'punkte') });
/** Three different gifts, always the same ones for the same run and round. */
export function offer(r: Run): GiftId[] {
  let s = (seedOf(r) ^ 0x5bd1e995) >>> 0; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pool = (Object.keys(GIFTS) as GiftId[]).filter((g) => count(r, g) < GIFTS[g].max && (g !== 'schirme' || r.lives < MOST)), out: GiftId[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}
/** Books a survived round and what the gift does. */
export function onward(r: Run, stage: { lives: number; carry: Carry; counts: readonly number[]; rainbows: number }) {
  r.round++; r.lives = Math.min(MOST, stage.lives + 1 + count(r, 'flicken')); r.carry = stage.carry; r.perfect += stage.counts[3]; r.rainbows += stage.rainbows;
}
export function take(r: Run, g: GiftId) { r.gifts.push(g); if (g === 'schirme') r.lives = Math.min(MOST, r.lives + 3); }
