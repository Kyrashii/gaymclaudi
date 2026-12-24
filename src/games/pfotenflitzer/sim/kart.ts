import { clamp, damp, lerp } from '@kit/math';
import type { BodyId, ItemId, RacerId } from './data';
import { mixStats } from './data';
import { GAP, ICE, OPEN, type Path, type Track, wrap } from './track';

/** What a player or a bot wants this moment. */
export interface Drive { steer: number; drift: boolean; use: boolean; back: boolean; brake: boolean }

/** Plain data, so a race can be written to storage and read back. */
export interface Kart {
  id: number; racer: RacerId; body: BodyId; human: boolean;
  x: number; y: number; z: number; vy: number;
  /** Heading: forward is (sin a, cos a). */
  a: number;
  v: number;
  /** Turn rate, positive to the right. */
  w: number;
  /** Push from bumps, dies away. */
  kx: number; kz: number;
  path: number; s: number; lat: number;
  /** Metres since the start line, over all laps. */
  prog: number;
  place: number;
  finish: number;
  laps: number[];
  air: number;
  /** A jump off a ramp pays out on landing. */
  trick: boolean;
  /** Share of speed lost to the ground: 0 on the road, a little on dirt, a lot on grass. */
  rough: number;
  drift: -1 | 0 | 1; charge: number; slip: number;
  boost: number; push: number;
  draft: number;
  spin: number; safe: number; small: number; star: number; shield: number; rocket: number;
  /** Counts down while Krümel's balloon brings the kart back. */
  rescue: number; back: number;
  /** Seconds since a balloon carried this kart off, in the knockout. */
  gone?: number;
  /** The other one in a duel. */
  big?: boolean;
  item: ItemId | null; count: number; roll: number;
  coins: number;
  /** Seconds in the wrong direction. */
  lost: number;
  skill: number;
  bot: { lat: number; think: number; use: number; branch: number };
}

export const GRAVITY = 28, TIERS = [0.75, 1.65, 2.8] as const, TIER_BOOST = [0.7, 1.25, 2] as const, WIDTH = 1.1;
export const tierOf = (charge: number) => (charge >= TIERS[2] ? 3 : charge >= TIERS[1] ? 2 : charge >= TIERS[0] ? 1 : 0);
/** Turn rate in bends without and with a drift, radians per second. */
export const TURN = 1.02, DRIFT_BASE = 1.12, DRIFT_SPAN = 0.74;

export type Bump = 'wall' | 'land' | 'drift' | 'tier' | 'turbo' | 'trick' | 'jump' | 'fall' | 'back';
const spot = { s: 0, lat: 0 };

export function topSpeed(k: Kart, base: number) {
  const st = mixStats(k.racer, k.body);
  let top = base * (1 + (st.tempo - 3) * 0.018 + k.coins * 0.006);
  if (k.rocket > 0) return base * 1.75;
  const strong = k.star > 0 || k.boost > 0;
  if (!strong) top *= 1 - k.rough;
  if (k.star > 0) top *= 1.16;
  if (k.small > 0) top *= 0.72;
  if (k.boost > 0) top *= k.push;
  return top;
}

/** Is this place on a road of the track, and on which one? Side roads only count near their own stretch. */
function locate(k: Kart, t: Track) {
  const main = t.main, was = t.paths[k.path];
  const hint = k.path === 0 ? k.s : main.wrapS(lerp(was.from, was.to, k.s / was.len));
  main.project(k.x, k.z, hint, spot);
  const m = { s: spot.s, lat: spot.lat }, half = main.sample(main.half, m.s), edge = half + main.sample(main.shoulder, m.s);
  let best = { path: 0, s: m.s, lat: m.lat, over: Math.abs(m.lat) - edge, off: Math.abs(m.lat) - half };
  for (let i = 1; i < t.paths.length; i++) {
    const p = t.paths[i], u = m.s < p.from - 40 ? m.s + main.len : m.s;
    if (k.path !== i && (u < p.from - 12 || u > p.to + 12)) continue;
    p.project(k.x, k.z, k.path === i ? k.s : clamp((u - p.from) / (p.to - p.from)) * p.len, spot);
    if ((spot.s < 0.1 || spot.s > p.len - 0.1) && k.path !== i) continue;
    const h = p.sample(p.half, spot.s), over = Math.abs(spot.lat) - h - p.sample(p.shoulder, spot.s), off = Math.abs(spot.lat) - h;
    // On the main road the main road wins; next to it, whoever has asphalt under the wheels.
    const better = best.off <= 0 ? false : off <= 0 ? true : over < best.over - 0.01;
    if (better) best = { path: i, s: spot.s, lat: spot.lat, over, off };
  }
  return best;
}

/** Shortest way around the closed main road. */
export const lap = (main: Path, d: number) => d - main.len * Math.round(d / main.len);

export function toMain(t: Track, path: number, s: number) {
  if (!path) return s;
  const p = t.paths[path];
  return t.main.wrapS(lerp(p.from, p.to, s / p.len));
}

export function ground(p: Path, s: number, lat: number) {
  if (p.flag(s) & GAP) return -1e3;
  const edge = p.sample(p.half, s) + p.sample(p.shoulder, s);
  if (p.flag(s) & OPEN && Math.abs(lat) > edge) return -1e3;
  return p.height(s, lat) + p.rampHeight(s, lat);
}

/** Drives one kart for one step. `say` reports what a player should hear and see. */
export function drive(k: Kart, d: Drive, t: Track, base: number, assist: boolean, dt: number, say: (b: Bump, n?: number) => void) {
  const main = t.main;
  if (k.rescue > 0) {
    k.rescue -= dt;
    if (k.rescue > 1.3) { k.vy -= GRAVITY * dt; k.y += k.vy * dt; k.x += Math.sin(k.a) * k.v * dt; k.z += Math.cos(k.a) * k.v * dt; return; }
    const p = main.place(k.back, clamp(main.sample(main.line, k.back), -3, 3)), g = main.height(k.back, 0);
    k.prog += lap(main, k.back - toMain(t, k.path, k.s));
    k.path = 0; k.s = k.back; k.lat = 0; k.x = p.x; k.z = p.z; k.a = p.a; k.v = 0; k.vy = 0; k.kx = k.kz = 0;
    k.y = g + Math.max(0, k.rescue) * 4.5; k.air = k.rescue > 0 ? 1 : 0;
    if (k.rescue <= 0) { k.rescue = 0; k.safe = 1.5; k.air = 0; k.y = g; if (k.human) { k.boost = 0.5; k.push = 1.25; } say('back'); }
    return;
  }
  const st = mixStats(k.racer, k.body), path = t.paths[k.path], flags = path.flag(k.s), ice = (flags & ICE) !== 0, grounded = k.air === 0;
  for (const key of ['boost', 'spin', 'safe', 'small', 'star', 'shield', 'rocket'] as const) k[key] = Math.max(0, k[key] - dt);

  /* speed */
  const spinning = k.spin > 0, top = spinning ? 3 : topSpeed(k, base) * (d.brake && k.boost <= 0 ? 0.35 : 1) * (k.drift || k.rocket > 0 ? 1 : 1 - 0.07 * Math.abs(d.steer));
  if (k.v < top) k.v = Math.min(top, k.v + (k.boost > 0 || k.rocket > 0 ? 46 : (9 + st.start * 1.7) * clamp(1.25 - k.v / (top + 1), 0.16, 1)) * dt);
  else if (grounded) k.v = Math.max(top, k.v - (spinning ? 34 : k.rough ? 26 : 13) * dt);

  /* steering */
  const grip = 0.92 + st.lenk * 0.03, slow = clamp(k.v / 9), off = wrap(k.a - path.heading(k.s));
  let steer = clamp(d.steer, -1, 1);
  if (k.human && assist && !spinning && k.rocket <= 0) {
    // Whoever is about to run out of road gets turned along with it, so a late or timid thumb still makes the bend. Good lines are left alone.
    const bend = path.sample(path.curve, path.closed ? path.wrapS(k.s + k.v * 0.18) : Math.min(path.len, k.s + k.v * 0.18)) * k.v, own = 1 - Math.abs(steer);
    const now = k.drift ? k.drift * (DRIFT_BASE + DRIFT_SPAN * steer * k.drift) : steer * TURN, there = k.lat - Math.sin(off) * k.v * 0.6 + 0.18 * k.v * (now - bend), need = clamp((Math.abs(there) / path.sample(path.half, k.s) - 0.55) / 0.5);
    if (k.drift) steer = lerp(steer, k.drift * clamp((bend * k.drift - DRIFT_BASE) / DRIFT_SPAN, -1, 1), 0.5 * need);
    else if (Math.abs(off) < 1.2) steer = clamp(steer + (clamp((bend / TURN) * 0.62, -0.7, 0.7) + clamp(off * 0.7, -0.35, 0.35)) * own * need, -1, 1);
    // Looks half a second ahead and leans away from the edge, more so where there is no wall.
    const open = (flags & OPEN) !== 0, room = path.sample(path.half, k.s) - (open ? 1.8 : 0.6), ahead = k.lat - Math.sin(off) * k.v * 0.45, too = Math.abs(ahead) - room;
    if (too > 0) steer = clamp(steer - Math.sign(ahead) * clamp(too * 0.22, 0, open ? 0.9 : 0.55), -1, 1);
  }
  if (k.drift === 0) {
    if (d.drift && grounded && !spinning && k.v > base * 0.45 && Math.abs(d.steer) > 0.2 && k.rocket <= 0) { k.drift = d.steer > 0 ? 1 : -1; k.charge = 0; k.vy = 3.4; k.air = 0.001; k.y += 0.03; say('drift'); }
  } else if (!d.drift || spinning || k.v < base * 0.4 || k.rocket > 0 || (k.rough > 0.2 && k.boost <= 0 && k.star <= 0)) {
    const tier = tierOf(k.charge);
    if (tier && !d.drift && !spinning && k.rocket <= 0) { turbo(k, TIER_BOOST[tier - 1], 1.26 + tier * 0.04); say('turbo', tier); }
    k.drift = 0; k.charge = 0;
  }
  let want: number;
  if (k.drift) {
    const into = steer * k.drift, was = tierOf(k.charge);
    want = k.drift * (DRIFT_BASE + DRIFT_SPAN * into) * grip;
    k.charge += dt * (0.72 + 0.5 * Math.max(0, into)) * (ice ? 1.3 : t.wet ? 1.2 : 1);
    if (tierOf(k.charge) > was) say('tier', was + 1);
  } else want = steer * TURN * grip * (1 + 0.25 * clamp(1 - k.v / base)) * (ice ? 0.92 : 1);
  k.slip = damp(k.slip, k.drift * (ice ? 0.2 : 0.13), 6, dt);
  k.w = damp(k.w, spinning ? 0 : want * slow, (grounded ? (ice ? 5 : 11) : 4) * (k.drift ? 0.8 : 1), dt);
  k.a = wrap(k.a - k.w * dt);
  // Nobody has to turn around by hand.
  if (Math.abs(off) > 1.5 && !spinning) { k.lost += dt; k.a = wrap(k.a - Math.sign(off) * 2.4 * dt); } else k.lost = 0;

  /* way */
  const dir = k.a + k.slip, offRamp = grounded && path.rampHeight(k.s, k.lat) > 0.8;
  k.x += (Math.sin(dir) * k.v + k.kx) * dt; k.z += (Math.cos(dir) * k.v + k.kz) * dt;
  k.kx = damp(k.kx, 0, 5, dt); k.kz = damp(k.kz, 0, 5, dt);
  let at = locate(k, t), p = t.paths[at.path];
  const guarded = !(p.flag(at.s) & OPEN) || (k.human && assist) || k.rocket > 0;
  if (at.over > -WIDTH * 0.5 && guarded && k.y > p.height(at.s, at.lat) - 2.5) {
    const side = Math.sign(at.lat), out = at.over + WIDTH * 0.5, a = p.heading(at.s);
    k.x += Math.cos(a) * side * out; k.z -= Math.sin(a) * side * out;
    at.lat -= side * out;
    const phi = wrap(k.a - a), into = -Math.sin(phi) * side;
    if (into > 0) {
      const hit = into * k.v;
      k.a = wrap(a + phi * (hit > 7 ? -0.25 : 0.55));
      if (hit > 7) { k.v *= 1 - clamp(hit / 60, 0.1, 0.42); say('wall', hit); if (k.drift && hit > 11) { k.drift = 0; k.charge = 0; } }
      else k.v *= 1 - 0.5 * into * dt * 10;
    }
  }
  const before = toMain(t, k.path, k.s), after = toMain(t, at.path, at.s);
  k.prog += lap(main, after - before);
  k.path = at.path; k.s = at.s; k.lat = at.lat;

  /* height */
  p = t.paths[k.path];
  const onRamp = p.rampHeight(k.s, k.lat) > 0.2, g = ground(p, k.s, k.lat), y0 = k.y;
  if (k.air > 0) {
    k.air += dt; k.vy -= GRAVITY * dt; k.y += k.vy * dt;
    if (k.y <= g && g - k.y < 3.5) {
      const hard = k.vy;
      k.y = g; k.vy = 0; k.air = 0;
      if (hard < -7) say('land', -hard);
      if (k.trick) { k.trick = false; turbo(k, 0.85, 1.3); say('trick'); }
    }
  } else {
    const fall = k.vy - GRAVITY * dt, free = y0 + fall * dt;
    if (free > g + 0.04) {
      k.air = dt; k.y = free; k.vy = fall;
      if (offRamp && k.v > 9 && !spinning) { k.vy = Math.max(k.vy, 9.8); k.trick = true; k.drift = 0; k.charge = 0; say('jump'); }
    } else { k.vy = clamp((g - y0) / dt, -14, onRamp ? 9 : 5); k.y = g; }
  }
  k.rough = k.air > 0 ? 0 : at.off > 0.3 ? 0.38 : p.rough ? 0.1 : 0;
  const floor = p.sample(p.y, k.s);
  if (k.y < floor - 5) {
    k.rescue = 1.9; k.drift = 0; k.charge = 0; k.boost = 0; k.star = 0; k.trick = false;
    // Falling is punishment enough: the balloon sets you down behind the hole.
    let s = toMain(t, k.path, k.s);
    for (let i = 0; i < 60 && main.flag(s) & GAP; i++) s = main.wrapS(s + 1);
    k.back = main.wrapS(s + (main.flag(main.wrapS(s - 1.5)) & GAP ? 5 : 0));
    say('fall');
  }
}

export function turbo(k: Kart, time: number, push: number) {
  if (k.boost <= 0 || push > k.push) k.push = push;
  k.boost = Math.max(k.boost, time);
}
