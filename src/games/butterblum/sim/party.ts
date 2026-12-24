import { clamp, type Rng } from '@kit/math';
import type { Season } from './data';
import { W, at } from './map';

/** What Pip runs after. `gold` counts three times. */
export interface Prey { id: number; x: number; y: number; vx: number; vy: number; look: number; gold: boolean; t: number; wait: number; face: number; moving: boolean; /** 0 hidden to 1 in plain sight; for stars: height above the ground. */ up: number; scared: boolean }
export interface PartyGame { name: string; how: string; what: [string, string]; icon: string; night: boolean; /** Points for bronze, silver and gold. */ goals: [number, number, number] }
export const PARTIES: Record<Season, PartyGame> = {
  fruehling: { name: 'Eiersuche', how: 'Überall liegen bunte Eier im Gras versteckt. Wo es glitzert, lohnt es sich.', what: ['Ei', 'Eier'], icon: 'osterei', night: false, goals: [8, 16, 24] },
  sommer: { name: 'Glühwürmchenfang', how: 'Lauf die Glühwürmchen an. Sie erschrecken sich leicht, also schneid ihnen den Weg ab.', what: ['Glühwürmchen', 'Glühwürmchen'], icon: 'gluehwurm', night: true, goals: [16, 34, 52] },
  herbst: { name: 'Ferkeljagd', how: 'Gerlindes Ferkel sind ausgebüxt! Wer lange rennt, muss verschnaufen. Dann fang es.', what: ['Ferkel', 'Ferkel'], icon: 'ferkel', night: false, goals: [7, 15, 24] },
  winter: { name: 'Sternschnuppennacht', how: 'Wo es am Boden leuchtet, fällt gleich ein Stern. In der Luft gefangen zählt er doppelt.', what: ['Stern', 'Sterne'], icon: 'sternchen', night: true, goals: [24, 46, 68] },
};
export const PARTY_TIME = 45, PARTY_PAY = [0, 60, 160, 320];
const SPAN = { x0: 47, x1: 63, y0: 26, y1: 41 }, HERD: Record<Season, number> = { fruehling: 8, sommer: 8, herbst: 6, winter: 0 };
/** Seconds a star falls and then lies there. */
const FALL = 1.7, REST = 2.4;
export type Caught = { x: number; y: number; n: number; chain: number; gold: boolean };

/** One round of a feast game on the village square. Everything is caught by walking into it. */
export class Party {
  t = 0; ready = 3; score = 0; chain = 0; done = false; readonly prey: Prey[] = [];
  /** Tiles that Pip can get to. */
  readonly field: number[]; private warm = 0; private next = 0; private ids = 0;
  constructor(readonly kind: Season, private block: Uint8Array, start: [number, number], private rng: Rng, /** On the feast day itself, not just for fun. */ readonly real: boolean) {
    const seen = new Set([at(...start)]);
    for (const t of seen) for (const n of [t - 1, t + 1, t - W, t + W]) { const x = n % W, y = Math.floor(n / W); if (!block[n] && x >= SPAN.x0 && x <= SPAN.x1 && y >= SPAN.y0 && y <= SPAN.y1) seen.add(n); }
    this.field = [...seen];
    for (let i = 0; i < HERD[kind]; i++) this.add(start[0], start[1], 3);
  }
  get left() { return Math.max(0, PARTY_TIME - this.t); }
  get game() { return PARTIES[this.kind]; }
  get rank() { return this.game.goals.filter((g) => this.score >= g).length; }

  private add(px: number, py: number, far: number) {
    const { rng } = this, ok = (t: number) => { const x = (t % W) + 0.5, y = Math.floor(t / W) + 0.5; return Math.hypot(x - px, y - py) >= far && this.prey.every((p) => Math.hypot(p.x - x, p.y - y) > 1.5); };
    let t = rng.pick(this.field); for (let i = 0; i < 30 && !ok(t); i++) t = rng.pick(this.field);
    const p: Prey = { id: this.ids++, x: (t % W) + 0.5, y: Math.floor(t / W) + 0.6, vx: 0, vy: 0, look: rng.int(0, 3), gold: rng.chance(0.12), t: rng.next() * 3, wait: rng.next() * 2, face: rng.next() * 6.28, moving: false, up: 0, scared: false };
    this.prey.push(p); return p;
  }

  step(dt: number, x: number, y: number): Caught[] {
    if (this.done) return [];
    if (this.ready > 0) { this.ready -= dt; return []; }
    this.t += dt; if ((this.warm -= dt) < 0) this.chain = 0;
    if (this.t >= PARTY_TIME) { this.done = true; return []; }
    const got: Caught[] = [];
    if (this.kind === 'winter' && (this.next -= dt) < 0) { this.next = 1.35 - this.t * 0.011; const p = this.add(x, y, 1.6); for (let i = 0; i < 12 && Math.hypot(p.x - x, p.y - y) > 6.5; i++) { const t = this.rng.pick(this.field); p.x = (t % W) + 0.5; p.y = Math.floor(t / W) + 0.6; } p.t = 0; p.up = 1; }
    for (let i = this.prey.length - 1; i >= 0; i--) {
      const p = this.prey[i], dx = p.x - x, dy = p.y - y, far = Math.hypot(dx, dy); p.t += dt; p.wait -= dt;
      let hit = far < 0.85, worth = p.gold ? 3 : 1;
      if (this.kind === 'fruehling') { p.up = clamp(p.up + (far < 2.4 ? dt * 5 : -dt * 1.5)); hit &&= p.up > 0.35; }
      else if (this.kind === 'sommer') this.flit(p, dt, dx, dy, far);
      else if (this.kind === 'herbst') this.bolt(p, dt, x, y, far);
      else { p.up = clamp(1 - p.t / FALL); if (p.up > 0) { hit = far < 1.1 && p.up < 0.2; worth *= 2; } else if (p.t > FALL + REST) { this.prey.splice(i, 1); continue; } }
      if (!hit) continue;
      this.prey.splice(i, 1); this.chain++; this.warm = 2.4; if (this.chain >= 4) worth++;
      this.score += worth; got.push({ x: p.x, y: p.y, n: worth, chain: this.chain, gold: p.gold });
      if (this.kind !== 'winter') this.add(x, y, 4.5);
    }
    return got;
  }
  /** Fireflies drift in loops and dart off once when somebody comes close. */
  private flit(p: Prey, dt: number, dx: number, dy: number, far: number) {
    if (far < 2 && p.wait < 0) { const a = Math.atan2(dy, dx) + this.rng.range(-0.9, 0.9), v = p.gold ? 7 : 5.6; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.wait = p.gold ? 1.5 : 2.2; }
    const a = p.t * 0.9 + p.id * 2.1; p.vx += (Math.cos(a) * 1.3 - p.vx) * dt * 2.4; p.vy += (Math.sin(a * 1.3) - p.vy) * dt * 2.4;
    p.x += p.vx * dt; p.y += p.vy * dt; p.face = Math.atan2(p.vy, p.vx); p.moving = true;
    // They fly over houses, but where Pip cannot follow they turn back.
    if (p.x < SPAN.x0 + 1 || p.x > SPAN.x1 || p.y < SPAN.y0 + 1 || p.y > SPAN.y1 || this.block[at(p.x, p.y)]) { p.vx += (55 - p.x) * dt * 3; p.vy += (35.5 - p.y) * dt * 3; }
    p.x = clamp(p.x, SPAN.x0, SPAN.x1 + 1); p.y = clamp(p.y, SPAN.y0, SPAN.y1 + 1);
  }
  /** Piglets run from Pip until they are out of breath. */
  private bolt(p: Prey, dt: number, x: number, y: number, far: number) {
    const free = (a: number, b: number) => a > SPAN.x0 && a < SPAN.x1 + 1 && b > SPAN.y0 && b < SPAN.y1 + 1 && [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.2], [0.3, 0.2]].every(([i, j]) => !this.block[at(a + i, b + j)]);
    if (p.scared) { p.up -= dt; if (p.up <= 0) { p.scared = false; p.wait = 1.1; p.moving = false; } }
    else if (far < 3 && p.wait < 0) { p.scared = true; p.up = p.gold ? 1.9 : 1.4; }
    if (!p.scared && p.wait > 0) { p.moving = false; return; }
    const v = p.scared ? (p.gold ? 4.9 : 4.3) : 0.8;
    if (p.scared || p.t > 2.5) {
      // Look into eight directions, take the one that leads away and is open.
      p.t = 0; let best = -1e9;
      const from = p.scared ? Math.atan2(p.y - y, p.x - x) : this.rng.next() * 6.28;
      for (let k = 0; k < 8; k++) { const a = from + (k * Math.PI) / 4; let room = 0; while (room < 4 && free(p.x + Math.cos(a) * (room + 1) * 0.6, p.y + Math.sin(a) * (room + 1) * 0.6)) room++; const s = Math.cos(a - from) * 2.4 + room + Math.cos(a - p.face) * 0.8; if (room && s > best) { best = s; p.vx = Math.cos(a); p.vy = Math.sin(a); } }
      if (best < -1e8) p.vx = p.vy = 0;
    }
    const nx = p.x + p.vx * v * dt, ny = p.y + p.vy * v * dt;
    p.moving = false;
    if (free(nx, p.y)) { p.x = nx; p.moving ||= !!p.vx; } if (free(p.x, ny)) { p.y = ny; p.moving ||= !!p.vy; }
    if (p.vx || p.vy) p.face = Math.atan2(p.vy, p.vx);
  }
}
