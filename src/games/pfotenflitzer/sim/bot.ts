import { clamp } from '@kit/math';
import { DRIFT_BASE, DRIFT_SPAN, TIERS, TURN, toMain, type Drive, type Kart } from './kart';
import { MANNERS } from './data';
import type { Race } from './race';
import { GAP, wrap } from './track';

/** Steers like a person would: looks ahead, picks a side, drifts through long bends. */
export function think(race: Race, k: Kart, dt: number): Drive {
  const { track } = race, main = track.main, path = track.paths[k.path], b = k.bot, ways = MANNERS[k.racer], d: Drive = { steer: 0, drift: false, use: false, back: false, brake: false };
  b.think -= dt; b.use -= dt;
  if (b.think <= 0) {
    b.think = race.rng.range(0.25, 0.55);
    b.lat = (1 - k.skill) * race.rng.range(-2.6, 2.6);
    const s = toMain(track, k.path, k.s);
    // Some cannot drive past anybody without a nudge.
    if (!k.human && race.rng.chance(ways.shove * 0.5)) { const o = race.karts.find((o) => o !== k && !o.gone && o.path === k.path && Math.abs(o.prog - k.prog) < 5 && Math.abs(o.lat - k.lat) < 5); if (o) b.lat = o.lat - path.sample(path.line, k.s); }
    // Out of the way of glue, or towards a box when the paws are empty.
    for (const e of race.ents) if (e.kind === 'marmelade' && e.path === k.path) { const f = ahead(path.len, path.closed, k.s, e.s); if (f > 2 && f < 26 && Math.abs(e.lat - k.lat) < 2.4 && race.rng.chance(0.35 + k.skill * 0.6)) b.lat = e.lat > (path.sample(path.line, k.s)) ? -3.4 : 3.4; }
    if (!k.item && k.path === 0) {
      let near = 9;
      race.track.boxes.forEach((x, i) => { const f = ahead(main.len, true, k.s, x.s), off = Math.abs(x.lat - k.lat); if (race.boxes[i] <= 0 && f > 4 && f < 34 && off < near) { near = off; b.lat = x.lat - main.sample(main.line, x.s); } });
    }
    // Side roads: decided once, well before the fork.
    if (k.path === 0) {
      const next = track.paths.findIndex((p, i) => i > 0 && (() => { const f = ahead(main.len, true, s, main.wrapS(p.from)); return f > 0 && f < 45; })());
      if (next < 1) b.branch = 0; else if (b.branch === 0) b.branch = race.rng.chance(0.08 + k.skill * 0.22 + ways.cut * 0.34) ? next : -1;
    }
  }
  const look = 6 + k.v * 0.42;
  let px: number, pz: number, bend = 0;
  const fork = b.branch > 0 && k.path === 0 ? track.paths[b.branch] : null, to = fork ? ahead(main.len, true, k.s, main.wrapS(fork.from)) : 0;
  if (fork && (to < look || to > main.len - 25)) {
    const q = fork.place(clamp(to > main.len / 2 ? look + main.len - to : look - to, 4, fork.len), 0); px = q.x; pz = q.z;
  } else {
    let s = k.s + look, p = path;
    if (!path.closed && s > path.len) { s = main.wrapS(path.to + s - path.len); p = main; }
    const room = p.sample(p.half, s) - 1.8, line = p.closed ? p.sample(p.line, s) : 0, q = p.place(s, clamp(line + b.lat, -room, room));
    px = q.x; pz = q.z;
    for (let i = 1; i <= 5; i++) bend += p.sample(p.curve, p.wrapS(s - look + i * (look + 8) / 5)) / 5;
  }
  const err = -wrap(Math.atan2(px - k.x, pz - k.z) - k.a), need = (2 * k.v * Math.sin(clamp(err, -1.4, 1.4))) / look;
  if (k.drift) {
    d.steer = clamp(((need * k.drift - DRIFT_BASE) / DRIFT_SPAN) * k.drift, -1, 1);
    const running = bend * k.drift * k.v;
    const next = TIERS.find((t) => k.charge < t) ?? 9;
    // Lets go when the bend is over, or when the next colour would take longer than the bend lasts.
    d.drift = running > 0.22 && need * k.drift > -0.15 && next < 9 && !(running < 0.42 && k.charge > TIERS[0] && next - k.charge > 0.3);
  } else {
    d.steer = clamp(need / TURN, -1, 1);
    d.drift = Math.abs(bend) * k.v > 0.86 - k.skill * 0.42 && Math.sign(bend) === Math.sign(d.steer) && k.skill > 0.15 && Math.abs(need) > 0.36;
  }
  d.brake = Math.abs(err) > 1.1 && k.v > 12;
  if (k.item && k.roll <= 0 && b.use <= 0) { d.use = wants(race, k, Math.abs(bend) * k.v, d); if (!d.use) b.use = 0.2; else b.use = race.rng.range(1.2, 4) * (1.5 - k.skill * 0.5); }
  return d;
}

const ahead = (len: number, closed: boolean, from: number, to: number) => { const f = to - from; return closed ? ((f % len) + len) % len : f; };

function wants(race: Race, k: Kart, bend: number, d: Drive): boolean {
  const gap = (n: number) => { const o = race.order[k.place - 1 + n]; return o ? Math.abs(o.prog - k.prog) : 1e9; };
  switch (k.item) {
    case 'keks': return bend < 0.6 && k.boost <= 0 && !(race.track.main.flag(k.s) & GAP);
    case 'karotte': case 'stern': return true;
    case 'wolke': return k.place > 3;
    case 'knaeuel': if (gap(-1) < 30 && bend < 0.7) return true; if (k.place === 1 && gap(1) < 14) { d.back = true; return true; } return false;
    case 'biene': return k.place > 1 && gap(-1) < 90;
    case 'marmelade': return gap(1) < 14 + MANNERS[k.racer].mess * 20 || race.rng.chance(0.04 + MANNERS[k.racer].mess * 0.1);
    case 'blase': return race.ents.some((e) => (e.kind === 'biene' && e.target === k.id) || e.kind === 'knaeuel') || race.rng.chance(0.03);
    case 'troete': return race.karts.some((o) => o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 7) || race.ents.some((e) => e.kind === 'biene' && e.target === k.id && Math.hypot(e.x - k.x, e.z - k.z) < 14);
    default: return false;
  }
}
