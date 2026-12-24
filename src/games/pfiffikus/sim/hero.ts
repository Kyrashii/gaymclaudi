import { Cell, T } from './level';
import type { Terrain } from './terrain';

export interface Pad { x: number; y: number; jump: boolean; dash: boolean }
export const STILL: Pad = { x: 0, y: 0, jump: false, dash: false };

export const RUN = 108, JUMP = 312, HALF = 5, TALL = 14;
const UP = 900, DOWN = 1080, FALL = 265, DASH = 295, DASH_TIME = 0.16, POUND = 420, SPRING = 440, SHOT = 335, FLY = 0.42;
/** Pixels per second that wind adds in the air. */
export const WIND = 62;

export type HeroEvent = 'jump' | 'walljump' | 'land' | 'thud' | 'dash' | 'updash' | 'pound' | 'spring' | 'bubble' | 'crumble' | 'key' | 'unlock' | 'bump' | 'puff' | 'load' | 'cannon';
export interface Hero {
  x: number; y: number; vx: number; vy: number; face: 1 | -1;
  ground: boolean; coyote: number; buffer: number; jumpWas: boolean; dashWas: boolean; rising: boolean;
  wall: -1 | 0 | 1; wallGrace: number; lock: number;
  dash: number; dashKind: 0 | 1 | 2; dashes: number; cool: number; dashBuffer: number;
  pound: boolean; hang: number;
  /** Index of the platform underneath, or -1. */
  rides: number; surface: Cell; fan: boolean; slide: boolean;
  /** Piping bag the kettle sits in, or -1, and for how long; the one it left last; seconds of straight flight left. */
  gun: number; loaded: number; left: number; leftFor: number; fly: number;
}
export interface Skills { dashes: number; glide: boolean; /** False: the solver may not use advanced tricks. */ tricks: boolean }
export const BASIC: Skills = { dashes: 1, glide: false, tricks: true };

export const newHero = (x: number, y: number): Hero => ({ x, y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, jumpWas: false, dashWas: false, rising: false, wall: 0, wallGrace: 0, lock: 0, dash: 0, dashKind: 0, dashes: 1, cool: 0, dashBuffer: 0, pound: false, hang: 0, rides: -1, surface: Cell.Solid, fan: false, slide: false, gun: -1, loaded: 0, left: -1, leftFor: 0, fly: 0 });

const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
const over = (t: Terrain, h: Hero, x = h.x, y = h.y) => t.hits(x - HALF, y - TALL, x + HALF, y);

/** One step of movement. Knows nothing about hearts, foes or drawing, so the solver can use it too. */
export function stepHero(h: Hero, pad: Pad, t: Terrain, s: Skills, dt: number, say: (e: HeroEvent, x?: number, y?: number, tiles?: number[]) => void) {
  const jumpDown = pad.jump && !h.jumpWas, dashDown = pad.dash && !h.dashWas;
  h.jumpWas = pad.jump; h.dashWas = pad.dash;
  h.buffer = jumpDown ? 0.13 : h.buffer - dt; h.dashBuffer = dashDown ? 0.12 : h.dashBuffer - dt;
  h.coyote -= dt; h.wallGrace -= dt; h.lock -= dt; h.cool -= dt;

  /* piping bags: in, aim, out */
  h.leftFor -= dt;
  if (h.gun >= 0) {
    const g = t.level.guns[h.gun]; h.loaded += dt;
    h.x = g.x; h.y = g.y + 7; h.vx = h.vy = 0; h.ground = false; h.rides = -1; h.dashes = s.dashes;
    // A bag that points one way fires by itself, a swinging one waits for the thumb.
    if (h.loaded > 0.12 && (h.buffer > 0 || h.dashBuffer > 0 || (g.angle !== null && h.loaded > 0.5))) {
      const a = t.aim(g);
      h.vx = Math.cos(a) * SHOT; h.vy = Math.sin(a) * SHOT; h.fly = FLY; h.left = h.gun; h.leftFor = 0.5; h.gun = -1; h.buffer = h.dashBuffer = 0; h.cool = 0.1;
      if (Math.abs(h.vx) > 20) h.face = h.vx < 0 ? -1 : 1;
      say('cannon', g.x, g.y);
    }
    return;
  }
  for (let i = 0; i < t.level.guns.length; i++) { const g = t.level.guns[i]; if ((i !== h.left || h.leftFor <= 0) && Math.abs(g.x - h.x) < 12 && Math.abs(g.y - (h.y - 7)) < 13) { h.gun = i; h.loaded = 0; h.dash = 0; h.fly = 0; h.pound = false; h.rising = false; h.lock = 0; h.x = g.x; h.y = g.y + 7; h.vx = h.vy = 0; h.ground = false; h.rides = -1; say('load', g.x, g.y); return; } }

  // Platforms carry their rider.
  if (h.rides >= 0) { const m = t.movers[h.rides]; if (!over(t, h, h.x + m.dx)) h.x += m.dx; if (!over(t, h, h.x, m.y)) h.y = m.y; }
  // A beat block can appear around the hero; it pushes him up.
  if (over(t, h)) for (let i = 1; i <= T; i++) if (!over(t, h, h.x, h.y - i)) { h.y -= i; break; }

  const want = Math.abs(pad.x) > 0.25 ? Math.max(-1, Math.min(1, pad.x * 1.25)) : 0;
  if (want && h.dash <= 0 && h.lock <= 0) h.face = want > 0 ? 1 : -1;

  /* dash, up-jet and pound */
  if (h.dashBuffer > 0 && h.cool <= 0 && h.dash <= 0 && !h.pound) {
    const up = pad.y < -0.6, down = pad.y > 0.6;
    if (down && !h.ground) { h.fly = 0; h.dashBuffer = 0; h.pound = true; h.hang = 0.1; h.vx = 0; h.vy = -60; say('pound'); }
    else if (!down && h.dashes > 0) {
      h.fly = 0; h.dashBuffer = 0; h.dashes--; h.dash = DASH_TIME; h.dashKind = up ? 1 : 0; h.cool = 0.3; h.rising = false;
      if (h.wall && !h.ground && !up) h.face = -h.wall as 1 | -1;
      if (up) { h.vx = want * RUN * 0.5; h.vy = -DASH; h.ground = false; } else { h.vx = h.face * DASH; h.vy = 0; }
      say(up ? 'updash' : 'dash');
    }
  }

  const ice = h.ground && h.surface === Cell.Ice, honey = h.ground && h.surface === Cell.Honey;
  if (h.pound) {
    if ((h.hang -= dt) > 0) h.vy = -40; else h.vy = POUND;
    h.vx = toward(h.vx, want * 40, 400 * dt);
    if (h.buffer > 0 && h.hang <= 0 && s.glide) { h.pound = false; h.vy = 60; }
  } else if (h.dash > 0) {
    h.dash -= dt;
    if (h.dashKind === 0) h.vy = 0;
    if (h.dash <= 0) { if (h.dashKind === 0) h.vx = h.face * RUN * 1.15; else h.vy = -150; }
  } else if (h.fly > 0) {
    h.fly -= dt;
    if (h.fly <= 0) h.vy *= 0.55;
  } else {
    const top = RUN * (honey ? 0.5 : 1), goal = want * top;
    if (h.lock <= 0) {
      const fast = Math.abs(h.vx) > top + 1 && Math.sign(goal) === Math.sign(h.vx);
      const by = ice ? (want ? 330 : 90) : h.ground ? (want ? 1050 : 1300) : fast ? 190 : want ? 820 : 620;
      h.vx = toward(h.vx, goal, by * dt);
    }
    const floaty = Math.abs(h.vy) < 42 && pad.jump && h.rising;
    h.vy += (h.vy < 0 ? UP : DOWN) * (floaty ? 0.55 : 1) * dt;
    if (h.rising && !pad.jump && h.vy < -110) { h.vy *= 0.45; h.rising = false; }
    if (h.vy >= 0 && h.vy > 60) h.rising = false;
    const cap = s.glide && pad.jump && h.vy > 0 && h.buffer < 0 ? 62 : FALL;
    if (h.vy > cap) h.vy = toward(h.vy, cap, 2400 * dt);
  }

  /* steam vents lift */
  h.fan = false;
  for (const f of t.level.fans) if (!f.hot && h.fly <= 0 && Math.abs(h.x - f.x) < 13 && h.y > f.top && h.y <= f.y + 1) { h.fan = true; if (!h.pound) { h.vy = toward(h.vy, h.y < f.top + 18 ? -30 : -165, 1900 * dt); h.ground = false; h.rising = false; if (h.dash <= 0) h.dashes = Math.max(h.dashes, s.dashes); } }

  /* walls */
  h.wall = 0; h.slide = false;
  if (!h.ground && h.dash <= 0 && h.fly <= 0) {
    for (const d of [-1, 1] as const) if (t.hits(d > 0 ? h.x + HALF : h.x - HALF - 1.5, h.y - TALL + 3, d > 0 ? h.x + HALF + 1.5 : h.x - HALF, h.y - 3)) h.wall = d;
    if (h.wall) {
      h.wallGrace = 0.09;
      if (want * h.wall > 0 && h.vy > 0 && !h.pound) {
        const c = t.at(Math.floor((h.x + h.wall * (HALF + 2)) / T), Math.floor((h.y - 7) / T)), cap = c === Cell.Honey ? 10 : c === Cell.Ice ? 150 : 58;
        if (h.vy > cap) h.vy = toward(h.vy, cap, 2600 * dt);
        h.slide = true;
      }
    }
  }

  /* jumping */
  if (h.buffer > 0 && !h.pound) {
    if (h.ground || h.coyote > 0) {
      const quick = h.dash > 0 && h.dashKind === 0 && s.tricks;
      if (h.dash <= 0 || quick) {
        h.vy = -JUMP * (honey ? 0.86 : 1); h.buffer = 0; h.coyote = 0; h.ground = false; h.rising = true; h.dash = 0; h.rides = -1;
        if (quick) h.vx = h.face * 215;
        say('jump');
      }
    } else if ((h.wall || h.wallGrace > 0) && h.dash <= 0) {
      const w = h.wall || (h.face as number);
      h.vy = -290; h.vx = -w * 138; h.face = -w as 1 | -1; h.lock = 0.15; h.buffer = 0; h.wallGrace = 0; h.rising = true; h.wall = 0;
      say('walljump');
    }
  }

  /* move, one axis at a time and never more than 6 px at once */
  const wasGround = h.ground, fell = h.vy;
  let dx = h.vx * dt, dy = h.vy * dt;
  const air = h.fly > 0 || h.dash > 0 || h.pound ? Cell.Air : t.at(Math.floor(h.x / T), Math.floor((h.y - 7) / T));
  if (air === Cell.WindRight || air === Cell.WindLeft) dx += (air === Cell.WindRight ? 1 : -1) * WIND * (h.ground ? 0.55 : 1) * dt;
  if (h.ground && (h.surface === Cell.Right || h.surface === Cell.Left)) dx += (h.surface === Cell.Right ? 52 : -52) * dt;
  for (let left = Math.abs(dx), d = Math.sign(dx); left > 0; left -= 6) {
    const by = Math.min(6, left) * d;
    if (!over(t, h, h.x + by)) { h.x += by; continue; }
    // Break biscuits in the way of a dash.
    const tx = Math.floor((h.x + d * (HALF + 3)) / T);
    let through = false;
    for (const y of [h.y - 2, h.y - TALL + 2]) { const ty = Math.floor(y / T), c = t.at(tx, ty); if ((c === Cell.Biscuit && h.dash > 0) || (c === Cell.Lock && t.held > 0)) { if (c === Cell.Lock) t.held--; say(c === Cell.Lock ? 'unlock' : 'crumble', tx * T + 8, ty * T + 8, t.clear(tx, ty, c === Cell.Lock ? 99 : 6)); through = true; } }
    if (through) { left += 6; continue; }
    // A dash that scrapes an edge slips over it.
    if (h.dash > 0) { let slip = 0; for (const s of [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5]) if (!over(t, h, h.x + by, h.y + s)) { slip = s; break; } if (slip) { h.y += slip; h.x += by; continue; } }
    h.x = d > 0 ? Math.floor((h.x + by + HALF) / T) * T - HALF : Math.ceil((h.x + by - HALF) / T) * T + HALF;
    if (h.dash > 0 && h.dashKind === 0) { h.dash = 0; say('bump'); }
    h.vx = 0; h.fly = 0;
    break;
  }
  const W = t.level.w * T;
  if (h.x < HALF) { h.x = HALF; h.vx = 0; } else if (h.x > W - HALF) { h.x = W - HALF; h.vx = 0; }

  h.ground = false; h.rides = -1;
  for (let left = Math.abs(dy), d = Math.sign(dy); left > 0; left -= 6) {
    const by = Math.min(6, left) * d, y = h.y + by;
    if (d > 0) {
      // Planks, wafers and platforms only hold feet that come from above.
      let floor = Infinity, rides = -1;
      const row = Math.floor(y / T);
      if (row * T >= h.y - 0.01) for (const x of [h.x - HALF, h.x + HALF - 0.01]) { const c = t.at(Math.floor(x / T), row); if (c === Cell.Plank || c === Cell.Crumble) floor = row * T; }
      for (let i = 0; i < t.movers.length; i++) { const m = t.movers[i]; if (Math.abs(m.x - h.x) < m.w / 2 + HALF - 1 && y >= m.y && h.y <= m.y + Math.max(2, m.dy + 2) && m.y < floor) { floor = m.y; rides = i; } }
      if (floor <= y && !over(t, h, h.x, floor)) { h.y = floor; h.ground = true; h.rides = rides; break; }
    }
    if (!over(t, h, h.x, y)) { h.y = y; continue; }
    if (d > 0) {
      const ty = Math.floor(y / T);
      if (h.pound) { let through = false; for (const x of [h.x, h.x - HALF, h.x + HALF - 0.01]) { const tx = Math.floor(x / T); if (t.at(tx, ty) === Cell.Biscuit) { say('crumble', tx * T + 8, ty * T + 8, t.clear(tx, ty, 6)); through = true; } } if (through) { left += 6; continue; } }
      h.y = ty * T; h.ground = true;
    } else {
      // Bumped a corner: slide around it instead of stopping.
      let nudge = 0;
      for (const s of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) if (!over(t, h, h.x + s, y)) { nudge = s; break; }
      if (nudge) { h.x += nudge; h.y = y; continue; }
      if (h.dash > 0 && h.dashKind === 1) { const tx = Math.floor(h.x / T), ty = Math.floor((y - TALL) / T); if (t.at(tx, ty) === Cell.Biscuit) { say('crumble', tx * T + 8, ty * T + 8, t.clear(tx, ty, 6)); left += 6; continue; } }
      h.y = Math.ceil((y - TALL) / T) * T + TALL; h.vy = 0; h.dash = 0; h.fly = 0; h.rising = false;
      say('bump');
    }
    break;
  }

  if (h.ground) {
    h.fly = 0; h.vy = 0; h.coyote = 0.1;
    if (h.dash <= 0) h.dashes = s.dashes;
    const row = Math.floor((h.y + 1) / T), mid = t.at(Math.floor(h.x / T), row);
    h.surface = h.rides >= 0 ? Cell.Plank : mid !== Cell.Air && mid !== Cell.Fake ? mid : t.at(Math.floor((h.x - HALF) / T), row) || t.at(Math.floor((h.x + HALF - 0.01) / T), row);
    if (h.rides < 0) for (const x of [h.x - HALF, h.x + HALF - 0.01]) { const tx = Math.floor(x / T), i = row * t.level.w + tx; if (t.at(tx, row) === Cell.Crumble && !t.crumbles.has(i)) { t.crumbles.set(i, 0); say('crumble', tx * T + 8, row * T + 8, []); } }
    if (h.pound) { h.pound = false; h.cool = 0.12; say('thud'); } else if (!wasGround && fell > 90) say('land');
  } else if (wasGround && h.vy > 0) { h.vy = Math.min(h.vy, 40); }

  /* springs, bubbles, keys */
  if (h.vy >= 0) for (const m of t.level.springs) if (Math.abs(h.x - m.x) < 12 && h.y > m.y - 9 && h.y <= m.y + 1 && (!wasGround || h.ground) && (fell > 40 || h.ground)) { h.y = Math.min(h.y, m.y - 6); bounce(h, SPRING * (h.pound ? 1.12 : 1), s); say('spring', m.x, m.y); break; }
  for (let i = 0; i < t.bubbles.length; i++) if (t.bubbles[i] <= 0) { const b = t.level.bubbles[i]; if (Math.abs(b.x - h.x) < 14 && Math.abs(b.y - 8 - (h.y - 7)) < 16 && h.dashes < s.dashes) { t.bubbles[i] = 2.4; h.dashes = s.dashes; h.cool = Math.min(h.cool, 0); if (h.dash <= 0 && h.vy > -40 && !h.pound) h.vy = -40; say('bubble', b.x, b.y); } }
  for (let i = 0; i < t.keys.length; i++) if (!t.keys[i]) { const k = t.level.keys[i]; if (Math.abs(k.x - h.x) < 14 && Math.abs(k.y - h.y) < 16) { t.keys[i] = true; t.held++; say('key', k.x, k.y); } }
}

/** Thrown upwards by something bouncy. Gives the steam back. */
export function bounce(h: Hero, speed: number, s: Skills) {
  h.vy = -speed; h.ground = false; h.pound = false; h.dash = 0; h.fly = 0; h.rising = false; h.dashes = s.dashes; h.coyote = 0; h.rides = -1; h.cool = 0;
}

/** Spikes, hot liquid, steam jets or a fall out of the level. */
export function inDanger(h: Hero, t: Terrain): 'spike' | 'liquid' | 'jet' | 'fall' | null {
  if (h.y > t.level.h * T + 48) return 'fall';
  if (h.y > t.flood + 5) return 'liquid';
  for (let ty = Math.floor((h.y - TALL + 2) / T); ty <= Math.floor((h.y - 0.01) / T); ty++) for (let tx = Math.floor((h.x - HALF) / T); tx <= Math.floor((h.x + HALF - 0.01) / T); tx++) {
    const c = t.level.at(tx, ty);
    if (c === Cell.Liquid && (h.y - ty * T > 5 || t.level.at(tx, ty - 1) === Cell.Liquid)) return 'liquid';
    if (c === Cell.Spike) {
      const [x0, y0, x1, y1] = spikeBox(t, tx, ty);
      if (h.x + HALF - 1 > x0 && h.x - HALF + 1 < x1 && h.y > y0 && h.y - TALL + 1 < y1) return 'spike';
    }
  }
  for (const f of t.level.fans) if (f.hot && t.jet(f) === 1 && Math.abs(h.x - f.x) < 9 && h.y > f.top + 6 && h.y - TALL < f.y) return 'jet';
  return null;
}
/** 0 = points up, then clockwise. */
export function spikeSide(t: Terrain, tx: number, ty: number) {
  const rock = (x: number, y: number) => { const c = t.level.at(x, y); return c !== Cell.Air && c !== Cell.Spike && c !== Cell.Liquid && c !== Cell.Fake && c !== Cell.Plank && c !== Cell.WindRight && c !== Cell.WindLeft; };
  return rock(tx, ty + 1) ? 0 : rock(tx, ty - 1) ? 2 : rock(tx - 1, ty) ? 1 : 3;
}
function spikeBox(t: Terrain, tx: number, ty: number): [number, number, number, number] {
  const x = tx * T, y = ty * T;
  return [[x + 3, y + 8, x + 13, y + 16], [x, y + 3, x + 8, y + 13], [x + 3, y, x + 13, y + 8], [x + 8, y + 3, x + 16, y + 13]][spikeSide(t, tx, ty)] as [number, number, number, number];
}
