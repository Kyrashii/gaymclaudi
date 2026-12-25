import { Cell, T, type Room, type Skill, type Spot } from './room';

export interface Pad { x: number; y: number; jump: boolean; tongue: boolean }
export const STILL: Pad = { x: 0, y: 0, jump: false, tongue: false };
export type Skills = Record<Skill, boolean>;
export const NO_SKILLS: Skills = { hook: false, wall: false, quak: false, flat: false, stone: false, bubble: false, glow: false };

export const RUN = 112, JUMP = 312, HALF = 6, TALL = 18, FLAT = 9, REACH = 42, LASH = 0.2, CHARGE = 0.55, QUAK_R = 66;
const UP = 900, DOWN = 1060, FALL = 270, POUND = 400, HOOK_R = 98, ZIP = 390;

/** The tiles of a room as they are now: broken walls are gone, dream stones hold only for a glowing belly. */
export class Terrain {
  constructor(readonly room: Room, public cells: Uint8Array = room.cells, readonly glow = false) {}
  /** Beyond the edge of a room its last tile goes on. */
  at(x: number, y: number): Cell {
    const { w, h } = this.room;
    return this.cells[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
  }
  solid(c: Cell) { return c === Cell.Solid || c === Cell.Crack || c === Cell.Crystal || c === Cell.Left || c === Cell.Right || (c === Cell.Dream && this.glow); }
  hits(x0: number, y0: number, x1: number, y1: number) {
    for (let y = Math.floor(y0 / T); y <= Math.floor((y1 - 0.001) / T); y++) for (let x = Math.floor(x0 / T); x <= Math.floor((x1 - 0.001) / T); x++) if (this.solid(this.at(x, y))) return true;
    return false;
  }
  /** Straight line without rock in between. */
  sees(x0: number, y0: number, x1: number, y1: number) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < n; i++) if (this.solid(this.at(Math.floor((x0 + ((x1 - x0) * i) / n) / T), Math.floor((y0 + ((y1 - y0) * i) / n) / T)))) return false;
    return true;
  }
  /** Removes a tile and everything of its kind that touches it. Returns what fell. */
  shatter(x: number, y: number): number[] {
    const { w, h } = this.room, kind = this.at(x, y), out: number[] = [];
    if ((kind !== Cell.Crack && kind !== Cell.Crystal) || x < 0 || y < 0 || x >= w || y >= h) return out;
    if (this.cells === this.room.cells) this.cells = this.cells.slice(); else this.cells = this.cells.slice();
    const open = [y * w + x];
    while (open.length) {
      const i = open.pop()!;
      if (this.cells[i] !== kind) continue;
      const cx = i % w, cy = (i - cx) / w;
      this.cells[i] = [[-1, 0], [1, 0], [0, -1]].some(([a, b]) => this.at(cx + a, cy + b) === Cell.Water) ? Cell.Water : Cell.Air; out.push(i);
      if (cx > 0) open.push(i - 1); if (cx < w - 1) open.push(i + 1); if (cy > 0) open.push(i - w); if (cy < h - 1) open.push(i + w);
    }
    return out;
  }
  quak(x: number, y: number): number[] {
    const out: number[] = [];
    for (let ty = Math.floor((y - QUAK_R) / T); ty <= Math.floor((y + QUAK_R) / T); ty++) for (let tx = Math.floor((x - QUAK_R) / T); tx <= Math.floor((x + QUAK_R) / T); tx++) if (this.at(tx, ty) === Cell.Crystal && Math.hypot(tx * T + 8 - x, ty * T + 8 - y) < QUAK_R) out.push(...this.shatter(tx, ty));
    return out;
  }
}

export type HeroEvent = 'jump' | 'walljump' | 'bubble' | 'land' | 'thud' | 'pound' | 'lash' | 'zip' | 'fling' | 'spring' | 'splash' | 'stroke' | 'quak' | 'ready' | 'crack' | 'shatter' | 'bump' | 'squish' | 'drop' | 'gasp';
export interface Hero {
  x: number; y: number; vx: number; vy: number; face: 1 | -1;
  ground: boolean; surface: Cell; coyote: number; buffer: number; jumpWas: boolean; tongueWas: boolean; rising: boolean;
  wall: -1 | 0 | 1; wallGrace: number; lock: number; slide: boolean; stick: number;
  flat: boolean; duck: boolean; bubbles: number; pound: boolean; hang: number; through: number;
  /** Tongue: seconds left, and where it points. */
  lash: number; lashX: number; lashY: number; rest: number; charge: number;
  /** Hook the tongue pulls to, or -1, and the last one for a moment. */
  zip: number; zipT: number; left: number; leftFor: number; fling: number;
  water: boolean; under: boolean; fan: boolean;
}
export const newHero = (x: number, y: number): Hero => ({ x, y, vx: 0, vy: 0, face: 1, ground: true, surface: Cell.Solid, coyote: 0, buffer: 0, jumpWas: false, tongueWas: false, rising: false, wall: 0, wallGrace: 0, lock: 0, slide: false, stick: 0, flat: false, duck: false, bubbles: 1, pound: false, hang: 0, through: 0, lash: 0, lashX: 1, lashY: 0, rest: 0, charge: 0, zip: -1, zipT: 0, left: -1, leftFor: 0, fling: 0, water: false, under: false, fan: false });

const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
export const tall = (h: Hero) => (h.flat ? FLAT : TALL);
const over = (t: Terrain, h: Hero, x = h.x, y = h.y, size = tall(h)) => t.hits(x - HALF, y - size, x + HALF, y);

/** The lantern a tongue would catch from here. Drawn as a hint, too. */
export function hookFor(h: Hero, pad: Pad, t: Terrain): number {
  let best = -1, score = 1e9;
  t.room.hooks.forEach((q, i) => {
    const dx = q.x - h.x, dy = q.y - (h.y - 11), d = Math.hypot(dx, dy);
    if (d > HOOK_R || d < 14 || dy > 26 || (i === h.left && h.leftFor > 0) || !t.sees(h.x, h.y - 11, q.x, q.y)) return;
    const want = pad.x || h.face, s = d + (dx * want < -8 ? 70 : 0) - (dy < -10 ? 12 : 0) + (pad.y < 0 ? Math.abs(dx) * 0.6 : 0);
    if (s < score) { score = s; best = i; }
  });
  return best;
}

export interface StepOptions { /** Something to hit is right in front, so the tongue goes there first. */ prey?: boolean; speed?: number; charge?: number }

/** One step of movement. Knows nothing about hearts or foes, so the way finder uses it too. */
export function stepHero(h: Hero, pad: Pad, t: Terrain, s: Skills, dt: number, say: (e: HeroEvent, x?: number, y?: number, tiles?: number[]) => void, o: StepOptions = {}) {
  const jumpDown = pad.jump && !h.jumpWas, tongueDown = pad.tongue && !h.tongueWas, tongueUp = !pad.tongue && h.tongueWas;
  h.jumpWas = pad.jump; h.tongueWas = pad.tongue;
  h.buffer = jumpDown ? 0.13 : h.buffer - dt; h.coyote -= dt; h.wallGrace -= dt; h.lock -= dt; h.rest -= dt; h.lash -= dt; h.leftFor -= dt; h.fling -= dt; h.through -= dt;
  const want = Math.abs(pad.x) > 0.25 ? Math.sign(pad.x) : 0, run = RUN * (o.speed ?? 1);

  /* tongue: hold for a big croak, tap to lash or to grab a lantern */
  const full = o.charge ?? CHARGE;
  if (s.quak && pad.tongue) { const was = h.charge; h.charge += dt; if (was < full && h.charge >= full) say('ready'); }
  if (tongueUp) { if (s.quak && h.charge >= full) { say('quak', h.x, h.y - 9, t.quak(h.x, h.y - 9)); h.rest = 0.25; if (!h.ground && h.vy > -40 && !h.water) h.vy = -90; } h.charge = 0; }
  if (tongueDown && h.rest <= 0 && h.zip < 0 && !h.flat) {
    const q = s.hook && !o.prey ? hookFor(h, pad, t) : -1;
    if (q >= 0) { h.zip = q; h.zipT = 0; h.pound = false; h.ground = false; h.rising = false; h.lash = 0; const g = t.room.hooks[q]; if (Math.abs(g.x - h.x) > 6) h.face = g.x > h.x ? 1 : -1; say('zip', g.x, g.y); }
    else { h.lash = LASH; h.rest = 0.3; h.lashX = pad.y < -0.5 || (pad.y > 0.5 && !h.ground) ? 0 : h.face; h.lashY = pad.y < -0.5 ? -1 : pad.y > 0.5 && !h.ground ? 1 : 0; say('lash'); }
  }
  if (h.zip >= 0) {
    const g = t.room.hooks[h.zip], dx = g.x - h.x, dy = g.y + 6 - (h.y - 9), d = Math.hypot(dx, dy);
    h.zipT += dt;
    if (h.zipT < 0.06) { h.vx = h.vy = 0; return; }
    const step = Math.min(d, ZIP * dt), nx = h.x + (dx / (d || 1)) * step, ny = h.y + (dy / (d || 1)) * step, stuck = over(t, h, nx, ny) && over(t, h, nx, h.y) && over(t, h, h.x, ny);
    if (!over(t, h, nx, ny)) { h.x = nx; h.y = ny; } else if (!over(t, h, nx, h.y)) h.x = nx; else if (!over(t, h, h.x, ny)) h.y = ny;
    if (d < 12 || stuck || h.zipT > 0.6) {
      h.left = h.zip; h.leftFor = 0.45; h.zip = -1; h.bubbles = 1; h.coyote = 0; h.wall = 0;
      h.vx = want ? want * 150 : Math.sign(dx) * (Math.abs(dx) > 20 || Math.abs(h.vx) > 20 ? 60 : 0); h.vy = stuck ? -120 : -310; h.fling = 0.22; h.rising = false; h.lock = 0;
      if (want) h.face = want as 1 | -1;
      say('fling', h.x, h.y - 9);
    } else { h.vx = dx * 4; h.vy = dy * 4; }
    return;
  }

  // Something closed around the hero: up and out.
  if (over(t, h)) for (let i = 1; i <= T; i++) if (!over(t, h, h.x, h.y - i)) { h.y -= i; break; }

  /* flat as a flounder */
  const room = !t.hits(h.x - HALF, h.y - TALL, h.x + HALF, h.y - FLAT);
  h.duck = h.ground && pad.y > 0.5;
  if (h.duck && s.flat && !h.flat && !h.water) { h.flat = true; say('squish'); }
  else if (h.flat && room && (!h.duck || h.water)) h.flat = false;
  // Down on a plank drops through.
  if (h.duck && h.surface === Cell.Plank && jumpDown) { h.through = 0.16; h.ground = false; h.coyote = 0; h.buffer = 0; h.y += 1; h.vy = 40; say('drop'); }
  if (want && h.lock <= 0 && h.lash <= 0) h.face = want as 1 | -1;

  /* water */
  const chest = t.at(Math.floor(h.x / T), Math.floor((h.y - 9) / T)) === Cell.Water, head = t.at(Math.floor(h.x / T), Math.floor((h.y - 20) / T)) === Cell.Water;
  if (chest !== h.water) { h.water = chest; if (Math.abs(h.vy) > 60) say('splash', h.x, h.y - 9); if (chest) { h.pound = false; h.bubbles = 1; h.vy *= 0.35; } }
  h.under = chest && head;

  if (h.water) {
    h.vx = toward(h.vx, want * run * 0.82, 620 * dt);
    if (s.stone && (h.under || pad.y > 0.5)) h.vy = toward(h.vy, pad.y > 0.5 ? 112 : pad.y < -0.5 ? -118 : 8, 620 * dt);
    else h.vy = toward(h.vy, h.under ? -95 : -16, 760 * dt);
    if (h.buffer > 0) {
      if (!h.under) { h.vy = -JUMP * 0.96; h.buffer = 0; h.rising = true; h.water = false; say('jump'); }
      else if (s.stone) { h.vy = -190; h.buffer = 0; say('stroke'); }
    }
  } else if (h.pound) {
    if ((h.hang -= dt) > 0) h.vy = -30; else h.vy = POUND;
    h.vx = toward(h.vx, want * 36, 400 * dt);
  } else {
    if (h.lock <= 0) {
      const top = h.flat ? 58 : h.duck ? 0 : run, goal = want * top, fast = Math.abs(h.vx) > top + 1 && Math.sign(goal) === Math.sign(h.vx);
      h.vx = toward(h.vx, goal, (h.ground ? (want ? 1100 : 1400) : fast ? 150 : want ? 860 : h.fling > 0 ? 100 : 640) * dt);
    }
    const floaty = Math.abs(h.vy) < 44 && pad.jump && h.rising;
    h.vy += (h.vy < 0 ? UP : DOWN) * (floaty ? 0.55 : 1) * dt;
    if (h.rising && !pad.jump && h.vy < -110) { h.vy *= 0.45; h.rising = false; }
    if (h.vy > 60) h.rising = false;
    if (h.vy > FALL) h.vy = toward(h.vy, FALL, 2400 * dt);
  }

  /* steam lifts */
  h.fan = false;
  for (const f of t.room.fans) if (Math.abs(h.x - f.x) < 14 && h.y > f.top + 4 && h.y <= f.y + 1 && !h.flat) { h.fan = true; if (!h.pound) { h.vy = toward(h.vy, h.y < f.top + 22 ? -20 : -175, 2000 * dt); h.ground = false; h.rising = false; h.bubbles = 1; } }

  /* walls */
  h.wall = 0; const slid = h.slide; h.slide = false;
  if (!h.ground && !h.water && !h.flat) {
    for (const d of [-1, 1] as const) if (t.hits(d > 0 ? h.x + HALF : h.x - HALF - 1.5, h.y - TALL + 4, d > 0 ? h.x + HALF + 1.5 : h.x - HALF, h.y - 4)) h.wall = d;
    if (h.wall && s.wall) {
      h.wallGrace = 0.09;
      if (want * h.wall > 0 && h.vy > -20 && !h.pound) {
        h.stick = slid ? h.stick + dt : 0; h.slide = true; h.bubbles = 1;
        h.vy = toward(h.vy, pad.y > 0.5 ? 120 : h.stick < 0.35 ? 0 : 34, 2600 * dt); h.face = h.wall;
      }
    }
  }

  /* jumping */
  if (h.buffer > 0 && !h.water) {
    if ((h.ground || h.coyote > 0) && !h.pound && (!h.flat || room)) {
      h.vy = -JUMP; h.buffer = 0; h.coyote = 0; h.ground = false; h.rising = true; h.flat = false; say('jump');
    } else if (s.wall && (h.wall || h.wallGrace > 0) && !h.pound) {
      const w = h.wall || h.face;
      h.vy = -296; h.vx = -w * 136; h.face = -w as 1 | -1; h.lock = 0.13; h.buffer = 0; h.wallGrace = 0; h.rising = true; h.wall = 0; h.slide = false; say('walljump');
    } else if (!h.ground && s.stone && pad.y > 0.5 && jumpDown && !h.pound) { h.buffer = 0; h.pound = true; h.hang = 0.11; h.vx = 0; say('pound'); }
    else if (!h.ground && s.bubble && h.bubbles > 0 && jumpDown && !(pad.y > 0.5)) { h.buffer = 0; h.bubbles--; h.pound = false; h.vy = -290; h.rising = true; h.fling = 0; say('bubble', h.x, h.y); }
  }

  /* move, one axis at a time and never more than 6 px at once */
  const wasGround = h.ground, fell = h.vy;
  let dx = h.vx * dt; const dy = h.vy * dt;
  if (h.ground && (h.surface === Cell.Right || h.surface === Cell.Left)) dx += (h.surface === Cell.Right ? 58 : -58) * dt;
  for (let left = Math.abs(dx), d = Math.sign(dx); left > 0; left -= 6) {
    const by = Math.min(6, left) * d;
    if (!over(t, h, h.x + by)) { h.x += by; continue; }
    // A foot below the edge still makes it.
    if (!h.ground && h.vy > -140) { let up = 0; for (let q = 1; q <= 4; q++) if (!over(t, h, h.x + by, h.y - q)) { up = q; break; } if (up) { h.y -= up; h.x += by; continue; } }
    h.x = d > 0 ? Math.floor((h.x + by + HALF) / T) * T - HALF : Math.ceil((h.x + by - HALF) / T) * T + HALF;
    h.vx = 0; break;
  }

  h.ground = false;
  for (let left = Math.abs(dy), d = Math.sign(dy); left > 0; left -= 6) {
    const by = Math.min(6, left) * d, y = h.y + by;
    if (d > 0 && h.through <= 0 && !h.water) {
      const row = Math.floor(y / T);
      if (row * T >= h.y - 0.01) for (const x of [h.x - HALF, h.x + HALF - 0.01]) if (t.at(Math.floor(x / T), row) === Cell.Plank) { h.y = row * T; h.ground = true; }
      if (h.ground) break;
    }
    if (!over(t, h, h.x, y)) { h.y = y; continue; }
    if (d > 0) {
      const ty = Math.floor(y / T);
      if (h.pound) {
        let broke = false;
        for (const x of [h.x, h.x - HALF, h.x + HALF - 0.01]) if (t.at(Math.floor(x / T), ty) === Cell.Crack) { say('crack', Math.floor(x / T) * T + 8, ty * T + 8, t.shatter(Math.floor(x / T), ty)); broke = true; }
        if (broke) { left += 6; continue; }
      }
      h.y = ty * T; h.ground = true;
    } else {
      let nudge = 0;
      for (const q of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) if (!over(t, h, h.x + q, y)) { nudge = q; break; }
      if (nudge) { h.x += nudge; h.y = y; continue; }
      h.y = Math.ceil((y - tall(h)) / T) * T + tall(h); h.vy = 0; h.rising = false; say('bump');
    }
    break;
  }
  if (h.ground) {
    h.surface = Cell.Solid;
    for (const x of [h.x - HALF, h.x + HALF - 0.01, h.x]) { const c = t.at(Math.floor(x / T), Math.floor((h.y + 1) / T)); if (c !== Cell.Air && c !== Cell.Water) h.surface = c; }
    if (h.pound) { say('thud', h.x, h.y); h.rest = Math.max(h.rest, 0.08); } else if (!wasGround && fell > 90) say('land');
    h.pound = false; h.vy = 0; h.coyote = 0.09; h.bubbles = 1; h.fling = 0;
    for (const q of t.room.springs) if (Math.abs(q.x - h.x) < 12 && Math.abs(q.y - h.y) < 4 && !h.duck) { h.vy = -455; h.ground = false; h.coyote = 0; h.rising = false; say('spring', q.x, q.y); }
  }
}

/** Thorns under, above or beside the hero. */
export function pricked(h: Hero, t: Terrain): boolean {
  for (const [x, y] of [[h.x - 3, h.y - 3], [h.x + 3, h.y - 3], [h.x - 3, h.y - tall(h) + 4], [h.x + 3, h.y - tall(h) + 4]]) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (t.at(tx, ty) !== Cell.Spike) continue;
    // The points only fill the half of the tile next to the rock they grow from.
    const u = x - tx * T, v = y - ty * T, side = thornSide(t, tx, ty);
    if (side === 0 ? v > 6 : side === 2 ? v < 10 : side === 1 ? u < 10 : u > 6) return true;
  }
  return false;
}
/** 0 stands on the ground, 1 grows from the left, 2 hangs, 3 grows from the right. */
export function thornSide(t: Terrain, x: number, y: number): 0 | 1 | 2 | 3 {
  const s = (a: number, b: number) => t.at(x + a, y + b) === Cell.Solid;
  return s(0, 1) ? 0 : s(0, -1) ? 2 : s(-1, 0) ? 1 : s(1, 0) ? 3 : 0;
}
export const centre = (h: Hero): Spot => ({ x: h.x, y: h.y - tall(h) / 2 });
