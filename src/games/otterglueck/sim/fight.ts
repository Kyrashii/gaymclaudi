/**
 * The tug of war. Holding reels in, letting go gives line, leaning against a dash tires the fish.
 * Tension runs towards a target instead of adding up, so a good match of rod and fish forgives a beginner.
 */
import { clamp, type Rng } from '@kit/math';
import { PPM, REGION_IDS, bigness, type Creature, type Style } from './data';

export interface Tackle { rod: number; reel: number }
export type FightEvent = { t: 'warn'; dir: -1 | 0 | 1 } | { t: 'dash' } | { t: 'calm' } | { t: 'tired' } | { t: 'gold' } | { t: 'special' } | { t: 'zap' };
export type End = 'landed' | 'snapped' | 'slipped';

interface Beat { calm: [number, number]; rush: [number, number]; dive: number; pull: number; swap?: boolean }
const BEATS: Record<Style, Beat> = {
  ruhig: { calm: [2.4, 3.4], rush: [0.7, 1], dive: 0.8, pull: 0.9 },
  zack: { calm: [0.9, 1.5], rush: [0.5, 0.8], dive: 0.7, pull: 0.95, swap: true },
  taucher: { calm: [1.7, 2.6], rush: [1, 1.4], dive: 1.7, pull: 1 },
  spurt: { calm: [1.9, 2.8], rush: [0.9, 1.2], dive: 1.1, pull: 1.15 },
  schwer: { calm: [2.1, 3.1], rush: [1.2, 1.6], dive: 0.9, pull: 1.05 },
};
export const GOLD: [number, number] = [0.6, 0.92];
const STRENGTH = [3.4, 6.6, 11, 17, 26, 36];
export const strength = (c: Creature, cm: number) => STRENGTH[REGION_IDS.indexOf(c.region)] * [0, 0.85, 1.05, 1.25, 1.42][c.rarity] * (0.85 + bigness(c, cm) * 0.3);

export class Fight {
  tension = 0.3; phase: 'calm' | 'warn' | 'rush' | 'tired' = 'calm';
  /** Direction of the dash on screen; 0 dives straight down. */
  dir: -1 | 0 | 1 = 0;
  left = 1.2; stamina: number; readonly full: number; readonly load: number; private readonly beat: Beat;
  /** Seconds over the limit; the line gives way at SNAP. */
  strain = 0; slack = 0; time = 0; goldTime = 0; clean = true;
  private held = 0; private lastDir: -1 | 1 = 1; private chain = 0; private stage = 0; private inGold = false;
  end: End | null = null; events: FightEvent[] = [];
  static SNAP = 0.75; static SLIP = 2.6;

  /** `c` is null for a chest, which is heavy but does not argue. */
  constructor(readonly c: Creature | null, cm: number, private gear: Tackle, public x: number, public y: number, private rng: Rng) {
    this.load = c ? strength(c, cm) / gear.rod : 0.5;
    this.beat = BEATS[c?.style ?? 'ruhig'];
    this.full = this.stamina = c ? (c.rarity === 4 ? 6.5 : 2 + c.rarity * 0.9 + REGION_IDS.indexOf(c.region) * 0.25) : 99;
    this.y0 = y; this.lastDir = rng.chance(0.5) ? 1 : -1;
  }
  readonly y0: number;
  /** How far up the special moves of a guardian have come: 0, 1 or 2. */
  get act() { return this.stage; }
  get gold() { return this.tension >= GOLD[0] && this.tension <= GOLD[1]; }
  get perfect() { return this.clean && this.goldTime > this.time * 0.22; }

  zap() { this.tension = Math.min(1.05, this.tension + 0.3); this.clean = false; this.events.push({ t: 'zap' }); }

  step(dt: number, hold: boolean, lean: number) {
    if (this.end) return;
    const { beat, rng } = this, boss = this.c?.rarity === 4;
    this.time += dt; this.left -= dt; this.held = hold ? this.held + dt : 0;
    lean = clamp(lean, -1, 1);
    if (this.left <= 0 && this.c) this.next();
    const rush = this.phase === 'rush', counter = rush ? (this.dir ? clamp(-lean * this.dir) : clamp(1 - Math.abs(lean) * 2)) : 0, wrong = rush && this.dir ? clamp(lean * this.dir) : 0;
    const q = this.load * beat.pull;
    const target = hold ? (rush ? (1.3 * q + 0.22) * (1 - counter * 0.32 + wrong * 0.12) : this.phase === 'tired' ? 0.4 : 0.14 + 0.42 * q + Math.min(0.36, this.held * 0.16)) : rush ? 0.36 * q : 0;
    this.tension += (target - this.tension) * (1 - Math.exp(-(hold ? 2.3 : 3.4) * dt));
    const { gold } = this;
    if (gold) { this.goldTime += dt; if (!this.inGold) this.events.push({ t: 'gold' }); }
    this.inGold = gold;

    if (this.tension >= 0.985) { this.strain += dt; this.clean = false; } else this.strain = Math.max(0, this.strain - dt * 0.8);
    this.slack = !hold && this.tension < 0.05 ? this.slack + dt : 0;
    if (this.strain >= Fight.SNAP) { this.end = 'snapped'; return; }
    if (this.slack >= Fight.SLIP && this.c) { this.end = 'slipped'; return; }

    if (this.phase !== 'tired' && this.c) {
      this.stamina -= dt * ((hold ? 0.55 : 0.1) + (gold && hold ? 0.55 : 0) + counter * 1.3);
      if (this.stamina <= 0) { this.phase = 'tired'; this.left = boss ? 3 : 3.6; this.chain = 0; this.events.push({ t: 'tired' }); }
    }
    let vy = 0;
    if (hold) vy -= this.gear.reel * (boss ? 0.3 : this.c ? 0.58 / (0.75 + this.load * 0.5) : 1) * (rush ? 0.12 : this.phase === 'tired' ? 1.75 : 1) * (gold ? 1.4 : 1) * (this.c ? 1 : 0.8) * (this.c?.style === 'schwer' ? 0.88 : 1);
    if (rush) vy += (26 + 30 * Math.min(1.3, q)) * beat.dive * (hold ? 0.5 : 1) * (1 - counter * 0.55);
    else if (!hold && this.phase !== 'tired') vy += 9;
    this.y = Math.min(this.y0 + 40, this.y + vy * dt);
    this.x = clamp(this.x + (lean * 74 + (rush ? this.dir * 34 : 0)) * dt, -118, 118);
    if (this.y <= 6) { this.y = 6; this.end = 'landed'; return; }
    // Guardians get a second wind twice on the way up.
    if (boss && this.stage < 2 && this.y < this.y0 * (this.stage ? 0.3 : 0.64)) { this.stage++; this.chain = 3; this.stamina = this.full; this.phase = 'calm'; this.left = 0.5; this.events.push({ t: 'special' }); }
  }

  private next() {
    const { beat, rng } = this;
    if (this.phase === 'calm') {
      this.phase = 'warn'; this.left = this.chain ? 0.34 : 0.42;
      this.dir = beat.swap || this.chain ? ((this.lastDir = -this.lastDir as -1 | 1)) : beat.dive > 1.5 && rng.chance(0.6) ? 0 : (this.lastDir = rng.chance(0.5) ? 1 : -1);
      this.events.push({ t: 'warn', dir: this.dir });
    } else if (this.phase === 'warn') { this.phase = 'rush'; this.left = rng.range(...beat.rush) * (this.chain ? 0.75 : 1); this.events.push({ t: 'dash' }); }
    else {
      if (this.phase === 'tired') this.stamina = this.full * 0.7;
      this.phase = 'calm';
      if (this.chain) { this.chain--; this.left = 0.35; } else this.left = rng.range(...beat.calm);
      this.events.push({ t: 'calm' });
    }
  }
}
export const metres = (y: number) => Math.max(0, Math.round(y / PPM));
