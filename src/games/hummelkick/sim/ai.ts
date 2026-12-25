import { clamp } from '@kit/math';
import { CX, GELAENDE, H, W } from './data';
import type { Player, World } from './world';

type Weg = [number, number];
const zu = (p: Player, x: number, y: number, ruhig = 5): Weg => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < ruhig) return [0, 0]; const k = Math.min(1, d / 14); return [(dx / d) * k, (dy / d) * k]; };

/** Everybody in the field who is not steered by a thumb. Returns the wanted direction, 0..1 long. */
export function think(w: World, p: Player, dt: number): Weg {
  const b = w.ball, o = b.owner, s = p.team ? 1 : -1;
  p.denk -= dt;
  if (o === p) return dribbeln(w, p, s);
  if (b.loch > 0) return zu(p, p.x, p.y);
  if (!o) {
    if (b.ziel === p) return zu(p, b.x + b.vx * 0.22, b.y + b.vy * 0.22, 2);
    if (b.super) return b.kicker?.team === p.team ? [0, 0] : zu(p, p.x + (b.x - p.x) * 0.3, w.zielY(p.team ? 0 : 1) + (p.team ? 50 : -50));
    // A pass of the others: cover the way to the goal from its receiver. Only who already stands in the lane goes for it.
    const z = b.ziel; if (z && z.team !== p.team && z.slot && p.slot && !(Math.hypot(b.x - p.x, b.y - p.y) < 26 + w.skill[p.team] * 16)) return verteidigen(w, p, s, z);
    // One per side goes for a loose ball, for us that is the thumb's job.
    if (jaeger(w, p) === p) { const t = clamp(Math.hypot(b.x - p.x, b.y - p.y) / 150, 0.05, 0.6); return zu(p, b.x + b.vx * t, b.y + b.vy * t, 1); }
  }
  const unser = o ? o.team === p.team : b.last?.team === p.team;
  if (p.denk <= 0) { p.denk = 0.34 + (1 - w.skill[p.team]) * 0.3 + w.rng.next() * 0.15; if (unser) freilaufen(w, p, s); }
  if (unser) return zu(p, p.zx, p.zy);
  return verteidigen(w, p, s);
}

function jaeger(w: World, p: Player) {
  let best: Player | null = null, d = Infinity;
  for (const q of w.players) if (q.team === p.team && q.slot && q.tat !== 'sturz' && q.tat !== 'eis') { const e = w.naehe(q); if (e < d) { d = e; best = q; } }
  return best;
}

function dribbeln(w: World, p: Player, s: number): Weg {
  const b = w.ball, k = w.skill[p.team], ty = w.zielY(p.team), dGoal = Math.hypot(CX - p.x, ty - p.y), nah = w.gegnerNah(p);
  if (p.denk <= 0 && !(p.team && w.schonung)) {
    p.denk = 0.42 - k * 0.24 + w.rng.next() * 0.12;
    const half = w.weite[p.team ? 1 : 0], tw = w.torwart(p.team ? 0 : 1), seite = tw.x > CX + 3 ? -1 : tw.x < CX - 3 ? 1 : p.x > CX ? -1 : 1;
    if (dGoal < 118 + p.stats.schuss * 7 + (w.brummt(p.team) ? 90 : 0)) {
      const zx = CX + seite * (half - 9) * (0.35 + 0.65 * k), frei = w.gasse(p.team, b.x, b.y, zx, ty, false);
      if (w.brummt(p.team) || frei > 11 || dGoal < 60) if (w.rng.chance(0.35 + k * 0.4 + (dGoal < 90 ? 0.3 : 0))) { w.schuss(p, zx, 0.4 + k * 0.6, k > 0.45 && w.rng.chance(k * 0.4) ? w.rng.range(-0.8, 0.8) : 0); return [0, 0]; }
    }
    // Look for someone who stands better.
    let best: Player | null = null, top = 0.32 - nah * (0.35 + k * 0.4) + (1 - k) * 0.1 - w.schwindel * 0.25;
    for (const q of w.players) {
      if (q.team !== p.team || q === p || !q.slot || q.tat !== 'lauf') continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 38 || d > 260) continue;
      const vor = ((q.y - p.y) * s) / 160, gasse = clamp((w.gasse(p.team, b.x, b.y, q.x, q.y) - 8) / 22), score = vor * 0.5 + gasse * 0.45 - w.gegnerNah(q) * 0.6 - d / 900 + (w.bluten[p.team] < w.braucht(p.team) ? 0.1 : 0);
      if (score > top) { top = score; best = q; }
    }
    if (best && w.rng.chance(0.5 + k * 0.45)) { w.pass(p, best); return [0, 0]; }
  }
  // Towards the goal, around opponents, away from the boards.
  let x = (CX - p.x) / (dGoal + 40) * 0.9, y = (s * Math.abs(ty - p.y)) / (dGoal + 1);
  for (const q of w.players) if (q.team !== p.team && q.tat !== 'sturz' && q.tat !== 'eis') { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; if (d < 58 && -dy * s > -14) { const f = ((58 - d) / 58) * (0.9 + k * 0.7); x += (dx === 0 ? 1 : dx / d) * f * 1.35; y += (dy / d) * f * 0.55; } }
  for (const m of GELAENDE[w.a.platz].pilze) { const dx = p.x - m.x, d = Math.hypot(dx, p.y - m.y); if (d < 40) x += Math.sign(dx || 1) * (40 - d) / 25; }
  x += clamp((26 - p.x) / 20) - clamp((p.x - W + 26) / 20);
  const l = Math.hypot(x, y) || 1, eil = p.team ? 0.86 + k * 0.14 : 1; return [(x / l) * eil, (y / l) * eil];
}

/** Picks an open spot near the place the position asks for. */
function freilaufen(w: World, p: Player, s: number) {
  const b = w.ball, two = w.a.regeln.feld[p.team] === 2, hinten = p.slot === 1 && w.ball.owner?.slot !== 1, seite = two ? (b.x > CX ? -1 : 1) : p.slot === 2 ? -s * -1 : s * -1;
  const bx = hinten ? CX + (CX - b.x) * 0.25 : CX + seite * 80 * (p.slot === 1 ? 0.4 : 1), by = clamp(b.y + s * (hinten ? -46 : 96), 40, H - 40);
  let top = -Infinity;
  for (let i = 0; i < 7; i++) {
    const x = clamp(bx + (i ? w.rng.range(-38, 38) : 0), 18, W - 18), y = clamp(by + (i ? w.rng.range(-36, 36) : 0), 30, H - 30); let d = 60;
    for (const q of w.players) if (q.team !== p.team) d = Math.min(d, Math.hypot(q.x - x, q.y - y));
    const score = d + Math.min(24, w.gasse(p.team, b.x, b.y, x, y)) * 1.1 - Math.hypot(x - bx, y - by) * 0.35;
    if (score > top) { top = score; p.zx = x; p.zy = y; }
  }
}

function verteidigen(w: World, p: Player, s: number, ziel: Player | null = null): Weg {
  if (ziel && jaeger(w, p) === p) { const own = w.zielY(p.team ? 0 : 1), gx = CX - ziel.x, gy = own - ziel.y, g = Math.hypot(gx, gy) || 1; return zu(p, ziel.x + (gx / g) * 24, ziel.y + (gy / g) * 24); }
  const b = w.ball, k = w.skill[p.team], own = w.zielY(p.team ? 0 : 1), presser = jaeger(w, p);
  const thumb = w.hand(p.team), a = w.aktiv[p.team];
  if (presser === p && !(thumb && a !== p && Math.hypot(a.x - b.x, a.y - b.y) < 70)) {
    const o = b.owner; if (!o) return zu(p, b.x, b.y);
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (o.slot && d < 30 && d > 12 && p.cool <= 0 && p.denk <= 0) { p.denk = 0.5; if (w.rng.chance(0.06 + k * 0.4)) { w.graetsche(p, b.x + o.vx * 0.12 - p.x, b.y + o.vy * 0.12 - p.y); return [0, 0]; } }
    if (!o.slot) return zu(p, b.x, clamp(b.y - s * 74, 30, H - 30));
    // Weaker sides keep a polite distance.
    if (w.schonung) return zu(p, b.x + (b.x > CX ? -58 : 58), b.y - s * 34);
    const luft = (1 - k) * 9, vor = 0.12 + k * 0.16, x = b.x + o.vx * vor, y = b.y + o.vy * vor - s * luft, [dx, dy] = zu(p, x, y, 2), eil = p.team ? 0.78 + k * 0.22 : 0.9;
    return [dx * eil, dy * eil];
  }
  // Goal side of the most dangerous man nobody else looks after.
  let mann: Player | null = null, top = -Infinity; const andere = w.players.filter((q) => q.team === p.team && q.slot && q !== p && q !== presser);
  for (const q of w.players) { if (q.team === p.team || !q.slot || q === b.owner) continue; let sc = -Math.hypot(q.x - p.x, q.y - p.y) - Math.abs(q.y - own) * 0.5; if (andere.some((r) => Math.hypot(r.x - q.x, r.y - q.y) < Math.hypot(p.x - q.x, p.y - q.y) - 4)) sc -= 130; if (sc > top) { top = sc; mann = q; } }
  if (!mann) return zu(p, CX + (b.x - CX) * 0.5, clamp((b.y + own) / 2, 40, H - 40));
  const gx = CX - mann.x, gy = own - mann.y, g = Math.hypot(gx, gy) || 1, weit = 22 + (1 - k) * 18, [x, y] = zu(p, mann.x + (gx / g) * weit + (b.x - mann.x) * 0.1, mann.y + (gy / g) * weit); return [x * (0.8 + k * 0.2), y * (0.8 + k * 0.2)];
}

/** A keeper's delay in seconds, what skill takes off it, how far off a bad one guesses, and how fast the dive is. */
export const REAKTION = [0.41, 0.13, 34, 68];
/** Keepers decide for themselves in both teams. */
export function keeper(w: World, p: Player, dt: number): Weg {
  const b = w.ball, own = p.team ? 0 : H, s = p.team ? 1 : -1, k = p.team && !w.a.zwei ? 0.3 + w.skill[1] * 0.7 : 0.65, stat = p.stats.abwehr, half = w.weite[p.team ? 0 : 1];
  if (b.owner === p) {
    p.dx = 0; p.dy = s; const thumb = w.hand(p.team);
    p.denk -= dt; if (p.denk <= (thumb ? -1.6 : 0)) { let best: Player | null = null, top = -9; for (const q of w.players) if (q.team === p.team && q.slot) { const sc = Math.min(40, w.gasse(p.team, b.x, b.y, q.x, q.y)) / 40 - w.gegnerNah(q) * 1.5 - Math.hypot(q.x - p.x, q.y - p.y) / 500; if (sc > top) { top = sc; best = q; } } if (best) w.pass(p, best); }
    return zu(p, clamp(p.x, CX - half, CX + half), own + s * 16);
  }
  const vy = b.vy * -s, frei = !b.owner && b.loch <= 0;
  // A shot is coming: guess where it crosses the line. Curves fool everybody but the owl.
  if (frei && vy > 95 && (b.kicker?.team !== p.team || !b.schuss)) {
    const t = Math.abs(b.y - p.y) / vy; if (p.zx !== -1) { p.zx = -1; p.druck = REAKTION[0] - k * REAKTION[1] - stat * 0.008; p.zy = w.rng.range(-1, 1) * (1 - k) * REAKTION[2]; }
    p.druck -= dt;
    if (p.druck <= 0 && t < 1.1) {
      // Reads a straight ball almost right, a bent one hardly.
      const spin = p.talent === 'augen' ? b.spin : b.spin * k * 0.2, zy = b.super ? 0 : (spin * t) / 2, c = Math.cos(zy), sn = Math.sin(zy); let x = b.x + (b.vx * c - b.vy * sn) * t + p.zy; if (b.super?.art === 'drilling') x += (b.super.falsch - 1) * 26; x = clamp(x, CX - half - 6, CX + half + 6);
      const dx = x - p.x;
      if (p.cool <= 0 && Math.abs(dx) > 11 && t < 0.36 + stat * 0.01) { p.tat = 'hecht'; p.t = 0.42; p.cool = 0.95; p.dx = Math.sign(dx); p.dy = 0; p.vx = Math.sign(dx) * Math.min(Math.abs(dx) / Math.max(0.12, t) * 1.2, REAKTION[3] + stat * 8 + k * 40); p.vy = 0; return [0, 0]; }
      return [clamp(dx / 8, -1, 1), 0];
    }
    return [0, 0];
  }
  p.zx = 0;
  const d = Math.hypot(b.x - p.x, b.y - p.y);
  // Loose balls right in front are collected, a lone attacker is met halfway.
  if (frei && d < 46 && Math.abs(b.y - own) < 62 && b.z < 30) return zu(p, b.x, b.y, 1);
  const raus = b.owner && b.owner.team !== p.team && Math.abs(b.y - own) < 120 && !w.players.some((q) => q.team === p.team && q.slot && Math.abs(q.y - own) < Math.abs(b.y - own)) ? 24 : 0;
  const gx = b.x - CX, gy = Math.abs(b.y - own) + 26, y = own + s * (12 + raus + clamp(Math.abs(b.y - own) / 40) * 4), x = CX + clamp((gx / gy) * (22 + raus), -half * 0.55, half * 0.55), [mx, my] = zu(p, x, y, 1.5); const blick = Math.hypot(b.x - p.x, b.y - p.y) || 1; const weg: Weg = [mx * 0.85, my * 0.85]; if (Math.hypot(p.vx, p.vy) < 14) { p.dx = (b.x - p.x) / blick; p.dy = (b.y - p.y) / blick; } return weg;
}
