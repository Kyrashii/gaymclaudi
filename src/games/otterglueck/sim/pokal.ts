/** The fishing cup: seventy-five seconds, one borrowed rod, three rivals. */
import { lerp } from '@kit/math';
import { GEAR, REGIONS, REGION_IDS, bigness, creature, type PersonId, type RegionId } from './data';
import type { Catch, Deep, Kit, Spot } from './deep';

export const TIME = 75;
export type Medal = 0 | 1 | 2 | 3;
export const MEDALS = ['', 'bronze', 'silber', 'gold'] as const, MEDAL_NAMES = ['', 'Bronze', 'Silber', 'Gold'] as const;
/** Three rivals per sea; whoever beats them gets bronze, silver, gold. */
export const CUPS: Record<RegionId, { name: string; rivals: [PersonId, number][] }> = {
  heimat: { name: 'Walnuss-Pokal', rivals: [['methusa', 300], ['miez', 500], ['flint', 700]] },
  koralle: { name: 'Papaya-Pokal', rivals: [['mango', 210], ['kropf', 350], ['kiki', 490]] },
  nebel: { name: 'Laternen-Pokal', rivals: [['motte', 200], ['flint', 340], ['unke', 480]] },
  eis: { name: 'Eiszapfen-Pokal', rivals: [['kropf', 200], ['knut', 340], ['frosta', 480]] },
  glut: { name: 'Funken-Pokal', rivals: [['basalt', 150], ['mango', 260], ['funk', 370]] },
  stern: { name: 'Mondwal-Pokal', rivals: [['walburga', 130], ['funk', 220], ['ottilie', 310]] },
};
/** Pearls for a medal nobody has won here before. */
export const prize = (r: RegionId, m: Medal) => Math.round(REGIONS[r].worth * [0, 60, 110, 190][m] / 5) * 5;
/** Everybody gets the same rod, so the cup is about hands and not about the purse. */
export const lent = (r: RegionId): Kit => { const i = REGION_IDS.indexOf(r); return { line: REGIONS[r].deep, rod: GEAR.rute.steps[i + 1] * 1.05, reel: GEAR.spule.steps[Math.min(5, i + 1)] * 1.15, light: 100, luck: 40, lure: 'krume' }; };
export const water = (r: RegionId, seed: number): Spot & { x: number; y: number } => ({ key: 'pokal', region: r, kind: 'schwarm', depth: Math.round(lerp(REGIONS[r].shallow, REGIONS[r].deep, 0.3)), seed, charge: 999, x: 0, y: 0 });

export class Pokal {
  left = TIME; points = 0; combo = 0; best = 0; n = 0;
  /** The fish that counts double right now, by its id in the water. */
  gold: number | null = null; private next = 5;
  constructor(readonly region: RegionId) {}
  get over() { return this.left <= 0; }
  get factor() { return 1 + Math.min(4, this.combo) * 0.25; }
  /** The clock stands still while a fish is in the air. A fight that has begun may be finished. */
  tick(dt: number, d: Deep) {
    if (d.phase === 'leap' || d.phase === 'cast') return;
    this.left = Math.max(0, this.left - dt);
    if (this.gold !== null && !d.fish.some((f) => f.id === this.gold)) { this.gold = null; this.next = 4; }
    if (this.gold === null && (this.next -= dt) < 0) { const f = d.fish.filter((o) => o.mood === 'swim' && o.y < d.reach + 6).sort((a, b) => b.c.rarity - a.c.rarity || b.cm - a.cm)[0]; if (f) this.gold = f.id; }
  }
  land(c: Catch, golden: boolean) {
    const k = creature(c.id), base = 8 + k.rarity * 6 + Math.round(Math.min(1, bigness(k, c.cm)) * 8) + (c.perfect ? 6 : 0) + (c.shiny ? 40 : 0), won = Math.round(base * this.factor * (golden ? 2 : 1));
    this.points += won; this.combo++; this.n++; this.best = Math.max(this.best, won); if (golden) { this.gold = null; this.next = 5; } return won;
  }
  lose() { this.combo = 0; }
  /** The rivals fish in bursts, not like clockwork. */
  rival(i: number) { const u = 1 - this.left / TIME, goal = CUPS[this.region].rivals[i][1], n = 8 + i; return Math.round((goal * Math.min(n, Math.floor(u * n + 0.35 * Math.sin(u * 19 + i * 2) + 0.001))) / n); }
  get medal(): Medal { return CUPS[this.region].rivals.filter(([, n]) => this.points >= n).length as Medal; }
  get place() { return 4 - this.medal; }
  /** Pelle's place while it is still going on. */
  get now() { return 1 + [0, 1, 2].filter((i) => this.rival(i) > this.points).length; }
}
