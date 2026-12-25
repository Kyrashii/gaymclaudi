import { HALF, type Terrain } from './hero';
import { Cell, T, type FoeKind } from './room';
import type { World } from './world';

export interface Foe {
  kind: FoeKind; id: string; x: number; y: number; vx: number; vy: number; hp: number; face: 1 | -1;
  /** Seconds in the present mood. */
  t: number; mood: string; hx: number; hy: number; hurt: number; lashed: number; ground: boolean; seed: number; wait: number; stun: number;
}
interface Kind { hp: number; w: number; h: number; coins: number; hurts: number; air?: boolean; heavy?: boolean }
/** Half width, height, and what they leave behind. */
export const KINDS: Record<FoeKind, Kind> = {
  tropf: { hp: 2, w: 7, h: 12, coins: 2, hurts: 1 }, assel: { hp: 3, w: 8, h: 11, coins: 2, hurts: 1 }, motte: { hp: 2, w: 7, h: 12, coins: 2, hurts: 1, air: true },
  wicht: { hp: 3, w: 7, h: 18, coins: 3, hurts: 1, heavy: true }, pilz: { hp: 4, w: 9, h: 18, coins: 3, hurts: 1 }, kaefer: { hp: 4, w: 9, h: 13, coins: 4, hurts: 1 },
  fleder: { hp: 3, w: 8, h: 12, coins: 3, hurts: 1, air: true }, schwamm: { hp: 6, w: 9, h: 16, coins: 5, hurts: 1 }, ente: { hp: 4, w: 9, h: 14, coins: 4, hurts: 1, air: true },
  ventil: { hp: 6, w: 8, h: 18, coins: 5, hurts: 1, heavy: true }, zahnrad: { hp: 7, w: 9, h: 18, coins: 5, hurts: 1 }, irrlicht: { hp: 6, w: 7, h: 14, coins: 5, hurts: 1, air: true },
  angler: { hp: 8, w: 10, h: 16, coins: 6, hurts: 1, air: true }, feder: { hp: 8, w: 8, h: 14, coins: 7, hurts: 2, air: true },
};
export const spawn = (kind: FoeKind, x: number, y: number, id: string, tough = 1): Foe => ({ kind, id, x, y: KINDS[kind].air ? y - 2 : y, vx: 0, vy: 0, hp: Math.ceil(KINDS[kind].hp * tough), face: -1, t: 0, mood: kind === 'fleder' ? 'hang' : kind === 'wicht' ? 'unten' : 'geh', hx: x, hy: KINDS[kind].air ? y - 2 : y, hurt: 0, lashed: -1, ground: false, seed: (x * 7 + y * 3) % 100, wait: 0, stun: 0 });

const hit = (t: Terrain, f: Foe, x: number, y: number) => { const k = KINDS[f.kind]; return t.hits(x - k.w + 1, y - k.h, x + k.w - 1, y); };
/** Falls, lands and bumps into walls. Returns true at a wall. */
function walk(f: Foe, t: Terrain, dt: number) {
  f.vy = Math.min(260, f.vy + 850 * dt);
  let bump = false;
  const nx = f.x + f.vx * dt;
  if (hit(t, f, nx, f.y) || nx < 8 || nx > t.room.w * T - 8) bump = true; else f.x = nx;
  const ny = f.y + f.vy * dt; f.ground = false;
  const plank = f.vy > 0 && Math.floor(ny / T) * T >= f.y - 0.01 && t.at(Math.floor(f.x / T), Math.floor(ny / T)) === Cell.Plank;
  if (plank || hit(t, f, f.x, ny)) { if (f.vy > 0) { f.y = Math.floor(ny / T) * T; f.ground = true; } f.vy = 0; } else f.y = ny;
  return bump;
}
const edge = (f: Foe, t: Terrain) => { const c = t.at(Math.floor((f.x + f.face * (KINDS[f.kind].w + 2)) / T), Math.floor((f.y + 2) / T)), b = t.at(Math.floor((f.x + f.face * (KINDS[f.kind].w + 2)) / T), Math.floor((f.y - 4) / T)); return (!t.solid(c) && c !== Cell.Plank) || b === Cell.Spike; };
function fly(f: Foe, t: Terrain, dt: number, wet = false) {
  const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt, ok = (x: number, y: number) => !hit(t, f, x, y) && x > 10 && x < t.room.w * T - 10 && y > 16 && y < t.room.h * T && (!wet || (t.at(Math.floor(x / T), Math.floor((y - 12) / T)) === Cell.Water && t.at(Math.floor(x / T), Math.floor((y - 2) / T)) === Cell.Water));
  if (ok(nx, f.y)) f.x = nx; else f.vx *= -0.6;
  if (ok(f.x, ny)) f.y = ny; else f.vy *= -0.6;
}
const pull = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

export function stepFoe(f: Foe, w: World, dt: number) {
  const h = w.hero, t = w.terrain, k = KINDS[f.kind], dx = h.x - f.x, dy = h.y - 9 - (f.y - k.h / 2), d = Math.hypot(dx, dy), near = d < 120, to = (dx < 0 ? -1 : 1) as 1 | -1, set = (m: string) => { f.mood = m; f.t = 0; };
  f.t += dt; f.hurt -= dt; f.stun -= dt;
  if (f.stun > 0) { if (!k.air) { f.vx = pull(f.vx, 0, 400 * dt); walk(f, t, dt); } return; }
  switch (f.kind) {
    case 'tropf': case 'pilz': {
      const big = f.kind === 'pilz';
      if (f.ground) { f.vx = 0; if (f.t > (big ? 1.25 : 1.05) + (f.seed % 5) * 0.08) { f.face = near && Math.abs(dy) < 60 ? to : f.seed++ % 3 ? f.face : (-f.face as 1 | -1); if (edge(f, t)) f.face = -f.face as 1 | -1; f.vx = f.face * (big ? 62 : 50); f.vy = big ? -235 : -175; f.ground = false; f.t = 0; w.say('hop', f.x, f.y); } }
      const air = !f.ground; if (walk(f, t, dt)) { f.vx *= -1; f.face = -f.face as 1 | -1; }
      if (big && air && f.ground && near) { w.say('spore', f.x, f.y); for (const s of [-1, 1]) w.shoot({ kind: 'spore', x: f.x + s * 9, y: f.y - 5, vx: s * 46, vy: -14, r: 5, life: 0.9 }); }
      break;
    }
    case 'assel': {
      const roll = f.mood === 'roll';
      if (!roll && near && Math.abs(dy) < 14 && f.t > 1 && f.ground) { f.face = to; set('roll'); }
      if (roll && f.t > 1.1) set('geh');
      f.vx = f.face * (roll ? 104 : 26);
      if (walk(f, t, dt) || (f.ground && edge(f, t))) { f.face = -f.face as 1 | -1; if (roll) set('geh'); }
      break;
    }
    case 'zahnrad': f.vx = pull(f.vx, f.face * 78, 200 * dt); if (f.ground && near && Math.abs(dy) < 20 && f.t > 1.6) { f.vy = -190; f.ground = false; f.t = 0; } if (walk(f, t, dt) || (f.ground && edge(f, t))) { f.face = -f.face as 1 | -1; f.vx = f.face * 30; } break;
    case 'kaefer': f.vx = f.face * (near ? 40 : 24); if (near && Math.abs(dy) < 24 && f.t > 1.1) { f.t = 0; f.face = to; } if (walk(f, t, dt) || (f.ground && edge(f, t))) { f.face = -f.face as 1 | -1; f.t = 0; } break;
    case 'motte': {
      const gx = near ? h.x : f.hx + Math.sin(w.time * 0.8 + f.seed) * 34, gy = near ? h.y - 14 : f.hy;
      f.vx = pull(f.vx, Math.sign(gx - f.x) * 46, 90 * dt); f.vy = pull(f.vy, Math.sign(gy - f.y) * 34 + Math.sin(w.time * 7 + f.seed) * 40, 260 * dt); f.face = f.vx < 0 ? -1 : 1; fly(f, t, dt); break;
    }
    case 'irrlicht': {
      const a = w.time * 1.5 + f.seed, hunt = d < 105;
      f.vx = pull(f.vx, hunt ? (dx / (d || 1)) * 58 : (f.hx + Math.cos(a) * 30 - f.x) * 3, 130 * dt); f.vy = pull(f.vy, hunt ? (dy / (d || 1)) * 50 + Math.sin(w.time * 5) * 26 : (f.hy + Math.sin(a) * 18 - f.y) * 3, 150 * dt); f.face = to; fly(f, t, dt); break;
    }
    case 'wicht': {
      f.face = to;
      if (f.mood === 'unten') { if (f.t > 0.9 && Math.abs(dx) < 124 && Math.abs(dy) < 70) { set('hoch'); w.say('pop', f.x, f.y); } }
      else if (f.mood === 'hoch') { if (f.t > 0.6) { set('spuck'); for (const s of w.tough > 1 ? [0.8, 1.25] : [1]) w.shoot({ kind: 'kern', x: f.x + f.face * 7, y: f.y - 12, vx: Math.max(-120, Math.min(120, dx * 1.05)) * s, vy: -165, g: 360, r: 4, life: 3 }); w.say('spit', f.x, f.y); } }
      else if (f.t > 1.35) set('unten');
      break;
    }
    case 'fleder': {
      if (f.mood === 'hang') { f.vx = f.vy = 0; if (f.t > 0.8 && Math.abs(dx) < 84 && dy > 0 && dy < 170 && t.sees(f.x, f.y - 6, h.x, h.y - 9)) { set('sturz'); f.face = to; f.vx = to * 95; f.vy = 165; w.say('flap', f.x, f.y); } }
      else if (f.mood === 'sturz') { f.vy -= 210 * dt; fly(f, t, dt); if (f.t > 1.5) set('heim'); }
      else { const gx = f.hx - f.x, gy = f.hy - f.y, q = Math.hypot(gx, gy); if (q < 4) { f.x = f.hx; f.y = f.hy; set('hang'); } else { f.vx = (gx / q) * 80; f.vy = (gy / q) * 80; f.x += f.vx * dt; f.y += f.vy * dt; } }
      break;
    }
    case 'schwamm': {
      if (f.ground) { f.vx = 0; if (f.mood === 'geh' && f.t > 1.1) { f.face = near ? to : f.face; if (edge(f, t)) f.face = -f.face as 1 | -1; if (near && ++f.wait % 2) set('blas'); else { f.vx = f.face * 44; f.vy = -150; f.ground = false; f.t = 0; } } else if (f.mood === 'blas' && f.t > 0.5) { set('geh'); for (const q of [-0.5, 0.1, 0.7]) w.shoot({ kind: 'seife', x: f.x, y: f.y - 14, vx: f.face * (30 + q * 34), vy: -26 - q * 26, r: 6, life: 2.8, soft: true, wave: true }); w.say('blow', f.x, f.y); } }
      if (walk(f, t, dt)) f.face = -f.face as 1 | -1; break;
    }
    case 'ente': {
      if (near && Math.abs(dy) < 30 && f.t > 2) { set('zisch'); f.face = to; w.say('quiek', f.x, f.y); }
      if (f.mood === 'zisch' && f.t > 0.9) set('geh');
      const sp = f.mood === 'zisch' ? (f.t < 0.3 ? 0 : 118) : 26, nx = f.x + f.face * sp * dt, c = t.at(Math.floor((nx + f.face * k.w) / T), Math.floor((f.hy + 1) / T));
      if (hit(t, f, nx + f.face * 2, f.hy - 2) || (c !== Cell.Water && !t.solid(c))) f.face = -f.face as 1 | -1; else f.x = nx;
      f.y = f.hy + Math.sin(w.time * 2.4 + f.seed) * 1.5; break;
    }
    case 'ventil': { f.face = to; if (f.mood === 'geh') { if (f.t > 1.5 && d < 170 && t.sees(f.x, f.y - 12, h.x, h.y - 9)) set('druck'); } else if (f.t > 0.55) { set('geh'); w.shoot({ kind: 'dampf', x: f.x + f.face * 8, y: f.y - 12, vx: (dx / (d || 1)) * 112, vy: (dy / (d || 1)) * 112, r: 6, life: 2 }); w.say('steam', f.x, f.y); } break; }
    case 'angler': {
      const prey = h.water && d < 130;
      if (f.mood === 'geh' && prey && f.t > 1.1) set('ziel');
      if (f.mood === 'ziel') { f.vx = pull(f.vx, 0, 300 * dt); f.vy = pull(f.vy, 0, 300 * dt); f.face = to; if (f.t > 0.45) { set('beiss'); f.vx = (dx / (d || 1)) * 172; f.vy = (dy / (d || 1)) * 172; w.say('snap', f.x, f.y); } }
      else if (f.mood === 'beiss') { f.vx *= 1 - 1.1 * dt; f.vy *= 1 - 1.1 * dt; if (f.t > 0.8) set('geh'); }
      else { f.vx = pull(f.vx, f.face * 24, 120 * dt); f.vy = pull(f.vy, Math.sin(w.time + f.seed) * 10 + (f.hy - f.y) * 0.4, 100 * dt); const x = f.x; if (Math.abs(f.x - f.hx) > 60) f.face = f.x > f.hx ? -1 : 1; fly(f, t, dt, true); if (Math.abs(f.x - x) < 0.01) f.face = -f.face as 1 | -1; break; }
      fly(f, t, dt, true); break;
    }
    case 'feder': {
      if (f.mood === 'geh') { const gx = near || d < 190 ? h.x - to * 56 : f.hx, gy = near || d < 190 ? h.y - 78 : f.hy; f.vx = pull(f.vx, Math.max(-90, Math.min(90, (gx - f.x) * 2)), 260 * dt); f.vy = pull(f.vy, Math.max(-80, Math.min(80, (gy - f.y) * 2)), 260 * dt); f.face = to; if (f.t > 1.7 && d < 130) set('ziel'); }
      else if (f.mood === 'ziel') { f.vx = pull(f.vx, 0, 500 * dt); f.vy = pull(f.vy, -20, 500 * dt); f.face = to; if (f.t > 0.42) { set('sturz'); f.vx = (dx / (d || 1)) * 205; f.vy = (dy / (d || 1)) * 205; w.say('dive', f.x, f.y); } }
      else if (f.t > 0.75) set('geh');
      fly(f, t, dt); break;
    }
  }
}
/** Is this foe safe from a tongue that comes from `from`? */
export function guarded(f: Foe, from: number) { return f.stun <= 0 && ((f.kind === 'kaefer' && Math.sign(from - f.x) === f.face) || (f.kind === 'assel' && f.mood === 'roll')); }
export const hidden = (f: Foe) => f.kind === 'wicht' && f.mood === 'unten';
export const touches = (f: Foe, x: number, y: number, tallness: number) => { const k = KINDS[f.kind]; return Math.abs(x - f.x) < k.w + HALF - 3 && y > f.y - k.h + 2 && y - tallness < f.y - 2; };
