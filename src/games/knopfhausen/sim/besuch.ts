import { NODES, bau, type Good } from './data';
import { T } from './maps';
import type { House, World } from './world';

/** Somebody from the big world drops by. They walk over everything and never do harm. */
export type GuestKind = 'kater' | 'igel' | 'schnecke';
export interface Guest {
  k: GuestKind; x: number; y: number; px: number; py: number; /** Where it is heading. */ tx: number; ty: number;
  phase: 'kommt' | 'da' | 'geht'; /** Seconds left in this phase, or since the last tap for the snail. */ t: number;
  joy: number; done: boolean; left: boolean; want?: { g: Good; n: number }; busy: number;
}
export const GUESTS: Record<GuestKind, { name: string; speed: number; stay: number; joy: number }> = {
  kater: { name: 'Kater Krümel', speed: 2.9, stay: 85, joy: 12 }, igel: { name: 'Igel Ignaz', speed: 1.5, stay: 100, joy: 1 }, schnecke: { name: 'Schnecke Selma', speed: 0.36, stay: 0, joy: 6 },
};
/** Pause between two visits in seconds. */
export const GUEST_FIRST = 170, GUEST_EVERY = 190;
/** A feast lasts this long, and the good mood stays for a while. */
export const FEST_TIME = 42, FEST_REST = 150, CHEER = 200;
const FOOD: Good[] = ['beeren', 'fisch', 'brot'];

/* ------------------------------------------------ guests */
/** Free grass for somebody big, `w` by `h` tiles, near the middle of the village. Returns the middle of its lower edge. */
function room(v: World, w: number, h: number): [number, number] | null {
  let best: [number, number] | null = null, q = Infinity; const bx = v.boot.x + 1.5, by = v.boot.y + 2;
  for (let y = 3; y < v.size - h - 2; y++) for (let x = 2; x < v.size - w - 2; x++) {
    const d = Math.hypot(x + w / 2 - bx, y + h / 2 - by); if (d > 17 || d >= q) continue; let bad = 0;
    for (let j = 0; j < h && bad < 90; j++) for (let i = 0; i < w; i++) { const t = (y + j) * v.size + x + i, g = v.land.ground[t]; if (v.occ[t] || g === T.Wasser || g === T.Dickicht) { bad = 99; break; } const n = v.nodes.get(t); if (n) bad += n.k === 'fels' ? 2 : 0.6; if (v.ways[t]) bad += 0.5; }
    // Whatever stands right below would hide the visitor.
    for (let j = h; j < h + 3; j++) for (let i = 0; i < w; i++) if (v.inside(x + i, y + j) && v.occ[(y + j) * v.size + x + i]) bad += 1.6 - (j - h) * 0.4;
    if (bad < 90 && d + bad < q) { q = d + bad; best = [x + w / 2, y + h - 0.3]; }
  }
  return best;
}
/** The snail takes the row with the fewest houses in it. */
function lane(v: World): number {
  let best = v.boot.y + 3, q = Infinity;
  for (let y = Math.max(3, v.boot.y - 9); y < Math.min(v.size - 3, v.boot.y + 12); y++) { let c = Math.abs(y - v.boot.y - 2.5) * 0.3; for (let x = v.boot.x - 11; x < v.boot.x + 14; x++) if (v.inside(x, y)) { const t = y * v.size + x; if (v.occ[t]) c += 1.5; for (const j of [1, 2]) if (y + j < v.size && v.occ[t + j * v.size]) c += 1.2; if (v.land.ground[t] === T.Wasser) c += 2.5; } if (c < q) { q = c; best = y; } }
  return best + 0.6;
}
function arrive(v: World, k: GuestKind) {
  const left = v.rng.chance(0.5), edge = left ? v.size + 6 : -6; let x: number, y: number, from = edge;
  if (k === 'schnecke') { y = lane(v); x = v.boot.x + (left ? -12 : 15); from = v.boot.x + (left ? 15 : -12); }
  else { const p = k === 'kater' ? room(v, 7, 3) : room(v, 4, 2); if (!p) return false; [x, y] = p; }
  const g: Guest = { k, x: from, y, px: from, py: y, tx: x, ty: y, phase: k === 'schnecke' ? 'da' : 'kommt', t: 0, joy: 0, done: false, left, busy: 0 };
  if (k === 'igel') { const l = v.known().filter((q) => ['beeren', 'brot', 'fisch', 'marmelade'].includes(q)); const q = v.rng.pick(l.length ? l : ['beeren' as Good]); g.want = { g: q, n: Math.min(q === 'marmelade' ? 6 : 16, 5 + Math.floor(v.pop / (q === 'marmelade' ? 14 : 5))) }; }
  v.s.guest = g; v.events.push({ t: 'guest', g, what: 'kommt' }); return true;
}
/** Leaves something shiny in the grass near a place. */
export function drop(v: World, x: number, y: number, r: number) {
  for (let i = 0; i < 40; i++) { const a = v.rng.next() * 6.283, d = 1 + v.rng.next() * r, tx = Math.floor(x + Math.cos(a) * d), ty = Math.floor(y + Math.sin(a) * d); if (!v.inside(tx, ty)) continue; const t = ty * v.size + tx, g = v.land.ground[t]; if (v.occ[t] || v.ways[t] || v.nodes.has(t) || g === T.Wasser || g === T.Dickicht) continue; v.nodes.set(t, { k: 'fund', n: 1, r: 0, c: 0 }); v.version++; return true; }
  return false;
}
function thanks(v: World, g: Guest) {
  g.done = true; v.stat(g.k); v.s.cheer = Math.max(v.s.cheer ?? 0, 110); drop(v, g.x, g.y, 5);
  if (g.k === 'kater') { g.t = Math.max(g.t, 24); for (const h of v.s.houses) if (h.k === 'haus' && h.ok) h.larder.waerme = (h.larder.waerme ?? 0) + 60 * h.tier; }
  if (g.k === 'igel') {
    g.busy = 5; g.t = Math.min(g.t, 14); drop(v, g.x, g.y, 5); let n = 0;
    for (let i = 0; i < 90 && n < 7; i++) { const x = Math.floor(g.x + v.rng.range(-5, 5)), y = Math.floor(g.y + v.rng.range(-4, 4)), t = y * v.size + x; if (!v.inside(x, y) || v.occ[t] || v.ways[t] || v.nodes.has(t) || v.land.ground[t] !== T.Wiese || (y > 0 && v.occ[t - v.size])) continue; v.nodes.set(t, { k: 'beere', n: NODES.beere.n, r: 0, c: 0 }); n++; }
    v.replant();
  }
  v.events.push({ t: 'guest', g, what: 'froh' });
}
/** The player strokes, tickles or taps the guest. */
export function touch(v: World): boolean {
  const g = v.s.guest; if (!g || g.phase !== 'da' || g.done || g.k === 'igel') return false;
  if (g.k === 'schnecke') { if (g.busy > 0) return false; g.busy = 1.3; const n = 3 + Math.floor(v.rng.next() * 4); v.s.knopf += n; v.events.push({ t: 'fund', x: g.x, y: g.y - 1.6, n, by: 'schnecke' }); }
  g.joy++; v.events.push({ t: 'guest', g, what: 'hand' }); if (g.joy >= GUESTS[g.k].joy) thanks(v, g); return true;
}
export function feed(v: World): boolean {
  const g = v.s.guest; if (g?.k !== 'igel' || g.phase !== 'da' || g.done || !g.want || v.stock(g.want.g) < g.want.n) return false;
  v.s.stock[g.want.g] = v.stock(g.want.g) - g.want.n; thanks(v, g); return true;
}
export function guestTick(v: World, dt: number) {
  const g = v.s.guest;
  if (!g) {
    const list = v.scene.guests ?? (['kater', 'schnecke', 'igel'] as GuestKind[]); if (!list.length || v.pop < 9) return;
    v.s.guestT = (v.s.guestT ?? GUEST_FIRST) - dt; if (v.s.guestT > 0) return;
    const n = v.s.visits ?? 0; if (arrive(v, list[n % list.length])) { v.s.visits = n + 1; v.s.guestT = v.scene.guestEvery ?? GUEST_EVERY; } else v.s.guestT = 30; return;
  }
  g.px = g.x; g.py = g.y; if (g.busy > 0) g.busy -= dt;
  const step = () => { const dx = g.tx - g.x, dy = g.ty - g.y, l = Math.hypot(dx, dy), q = GUESTS[g.k].speed * dt; if (Math.abs(dx) > 0.02) g.left = dx < 0; if (l <= q) { g.x = g.tx; g.y = g.ty; return true; } g.x += (dx / l) * q; g.y += (dy / l) * q; return false; };
  if (g.k === 'schnecke') {
    // Where she slides, the ground stays smooth for a while.
    if (g.busy <= 0 && step()) { v.s.guest = null; v.events.push({ t: 'guest', g, what: 'geht' }); return; }
    const x = Math.floor(g.x), y = Math.floor(g.y - 0.2); if (v.inside(x, y)) v.tread(y * v.size + x); return;
  }
  if (g.phase === 'kommt') { if (step()) { g.phase = 'da'; g.t = GUESTS[g.k].stay; v.events.push({ t: 'guest', g, what: 'da' }); } return; }
  if (g.phase === 'da') { if ((g.t -= dt) <= 0) { g.phase = 'geht'; g.tx = g.left ? -7 : v.size + 7; v.events.push({ t: 'guest', g, what: 'geht' }); } return; }
  if (step()) v.s.guest = null;
}

/* ------------------------------------------------ feasts */
/** Food a feast needs. Everybody gets a bite. */
export const festCost = (v: World) => 6 + Math.ceil(v.pop * 0.45);
export function festBlocked(v: World, h: House): string | null {
  if (!h.ok || bau(h.k).kind !== 'fest') return 'Das Feuer ist noch nicht fertig.';
  if (v.s.fest) return 'Es wird schon gefeiert!'; if ((v.s.festT ?? 0) > v.s.t) return 'Alle sind noch müde vom letzten Fest.';
  return FOOD.reduce((a, g) => a + Math.floor(v.stock(g)), 0) < festCost(v) ? 'Dafür brauchen wir mehr zu essen.' : null;
}
export function startFest(v: World, h: House): boolean {
  if (festBlocked(v, h)) return false; let n = festCost(v);
  while (n > 0) { const g = FOOD.reduce((a, b) => (v.stock(b) > v.stock(a) ? b : a)), q = Math.min(n, Math.max(1, Math.floor(v.stock(g) / 2))); v.s.stock[g] = v.stock(g) - q; n -= q; }
  v.s.fest = { b: h.id, t: FEST_TIME };
  for (const w of v.s.folk) { const o = w.steps[0]?.o; if (!w.bag && !w.hold && o !== 'make' && o !== 'hammer' && o !== 'visit') v.cancel(w); }
  v.events.push({ t: 'fest', on: true, b: h }); return true;
}
export function festTick(v: World, dt: number) {
  const s = v.s; if ((s.cheer ?? 0) > 0) s.cheer = Math.max(0, s.cheer! - dt); const f = s.fest; if (!f) return; const h = v.house(f.b);
  if (h && (f.t -= dt) > 0) { h.hum = 0.6; return; }
  s.fest = null; s.festT = s.t + FEST_REST; if (!h) return; s.cheer = CHEER; v.stat('fest');
  for (const o of s.houses) if (v.bedsOf(o)) { o.larder.musik = (o.larder.musik ?? 0) + 120; if (o.mood.musik !== undefined) o.mood.musik = 1; }
  v.events.push({ t: 'fest', on: false, b: h });
}
