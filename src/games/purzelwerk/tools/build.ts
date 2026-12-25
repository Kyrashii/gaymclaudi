/** Builds puzzles backwards: lets Purzel run, hangs a piece in his way, looks what happens, and hangs the next one. */
import { Rng } from '../../../kit/math';
import { H, INFO, TALL, W, angles, type Item, type Kind, type Level } from '../sim/kinds';
import { Machine, Room, run } from '../sim/machine';

export interface Recipe {
  name: string; tip?: string;
  /** For the drawer, and hanging there already. */
  tray: Kind[]; fixed: Kind[];
  /** Loose walls that only shut short cuts. */
  walls?: number;
  /** Button and gate; the others let a falling crate or biscuits press the button. */
  gate?: 'purzel' | 'faden' | 'ballon' | 'kekse'; puddle?: boolean;
  /** Twice as tall, with a longer way down. */
  tall?: boolean;
  /** Share of random tries that may work, at most. */
  luck?: number;
}
type Point = [number, number, number, number, number];
const half = (v: number) => Math.round(v * 2) / 2;
const count = (t: Kind[]) => { const o: Partial<Record<Kind, number>> = {}; for (const k of t) o[k] = (o[k] ?? 0) + 1; return o; };
const far = { x: -50, y: -50 };

function trace(l: Level, placed: Item[]) {
  const path: Point[] = [], used = new Set<number>(); let lost = false, hops = 0;
  const m = run(l, placed, (m) => {
    path.push([m.hog.x, m.hog.y, m.hog.vx, m.hog.vy, m.time]);
    for (const h of m.p.hits) { if (h.a.body === m.hog && h.b.body.item >= 0) used.add(h.b.body.item); if (h.b.body === m.hog && h.a.body.item >= 0) used.add(h.a.body.item); }
    if (m.holder >= 0) used.add(m.holder); for (const e of m.events) if (e.t === 'shove') used.add(e.item); for (const g of m.gone) used.add(g); if (m.mode === 'wet') lost = true; for (const e of m.events) if (e.t === 'bounce') hops++; m.events = [];
  });
  return { m, path, used, lost, hops };
}

export function attempt(r: Recipe, rng: Rng, tries = 26): (Level & { way: Item[]; luck: number; score: number }) | null {
  const top = r.tall ? TALL : H, dir = rng.chance(0.5) ? 1 : -1, sx = half(rng.range(1, 6)), l: Level = { name: r.name, tip: r.tip, ...(r.tall ? { h: TALL } : {}), start: { x: dir > 0 ? sx : W - sx, y: half(rng.range(top - 7, top - 2)), dir }, nest: far, items: [], tray: count(r.tray), berries: [] };
  if (r.puddle) { const w = rng.int(2, 4) * 2; l.items.push({ k: 'pfuetze', x: rng.pick([w / 2, W - w / 2, W / 2]), y: 0.14, w }); }
  let todo = rng.shuffle([...r.tray.map((k) => ({ k, own: true })), ...r.fixed.map((k) => ({ k, own: false }))]);
  // A hole needs its partner first.
  const pieces: { i: Item; own: boolean }[] = l.items.map((i) => ({ i, own: false })), all = () => pieces.map((p) => p.i);
  const bare = (items: Item[]): Level => ({ ...l, items }); let last = 0.4, now = trace(bare(all()), []);
  const place = (k: Kind, own: boolean, gate = false): boolean => {
    for (let n = 0; n < tries; n++) {
      const later = now.path.filter((p) => p[4] > last + 0.25), stop = later.findIndex((p, i) => i > 30 && Math.hypot(p[2], p[3]) < 0.5), pool = stop > 0 ? later.slice(0, stop) : later; if (pool.length < 8) return false;
      const p = pool[Math.floor(rng.next() * Math.min(pool.length, r.tall ? 70 : 110))], v = Math.hypot(p[2], p[3]) || 1, ux = p[2] / v, uy = p[3] / v;
      let i: Item;
      if (k === 'haenger') { const h = half(rng.range(2, 5)), y = Math.min(top - 0.5, half(p[1] + rng.range(0.6, h - 0.5))); i = { k, x: half(p[0]), y, h }; }
      else if (k === 'schwebe') i = { k, x: half(p[0]), y: half(p[1] - 1.5) };
      else if (k === 'kekse') { if (p[1] > 1.2) continue; i = { k, x: half(p[0] + Math.sign(ux) * 1.6), y: 0.5 }; }
      else if (k === 'tor') { i = { k, x: half(p[0] + ux * 0.8), y: 0, h: 3, g: 0 }; i.y = Math.abs(p[1] - 0.55) < 0.6 ? 1.5 : half(p[1] + 0.5); }
      else { const reach = k === 'loch' ? 0.2 : k === 'blase' ? 0.5 : k === 'puste' ? 0 : 0.8; i = { k, x: half(p[0] + ux * reach), y: half(p[1] + uy * reach) }; if (k === 'puste') { const a = rng.pick([-3, -6, 0, 3, 6, 9, -9]); i.a = a; i.x = half(p[0] - Math.cos((a * Math.PI) / 12) * rng.range(1.5, 3)); i.y = half(p[1] - Math.sin((a * Math.PI) / 12) * rng.range(1.5, 3)); } }
      if (k === 'brett' || k === 'leiste' || k === 'eis' || k === 'honig') i.a = rng.pick([-3, -2, -2, -1, -1, 0, 1, 1, 2, 2, 3]); else if (k === 'pilz') i.a = rng.pick([-3, -2, -1, 0, 0, 1, 2, 3]); else if (k === 'frosch') i.a = rng.pick([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]); else if (k === 'loch') i.a = rng.pick([-6, -4, -3, -2, 0, 2, 3, 4, 6]); else if (INFO[k].flip) i.a = rng.int(0, 1);
      if (k === 'mauer') { i.w = rng.pick([2, 3, 3, 4]); i.h = 0.5; i.a = rng.pick([0, 0, 0, -1, 1, -2, 2]); }
      if (k === 'rad') { i.x = half(p[0] - ux + rng.range(-1, 1)); i.y = half(p[1] + uy * 1.6); } if (k === 'kuckuck') { i.x = half(p[0] - (i.a ? -1 : 1) * 1.1); i.y = half(p[1] - 0.2); }
      if (k === 'raupe' || k === 'wippe' || k === 'kiste') i.x = half(i.x + rng.range(-1, 1));
      if (!new Room({ items: all(), start: l.start, nest: far, berries: [], h: l.h }).fits(i)) continue;
      const next = trace(bare([...all(), i]), []), at = pieces.length;
      if (next.lost || next.path.length < 40) continue;
      if (!next.used.has(at) && k !== 'puste') continue;
      if (![...now.used].every((u) => pieces[u].i.k === 'mauer' || next.used.has(u))) continue;
      const end = next.path[next.path.length - 1][4]; if (end < last + 0.7) continue;
      pieces.push({ i, own }); now = next; last = gate ? last : Math.max(p[4], last); return true;
    }
    return false;
  };
  if (r.tray.includes('loch') || r.fixed.includes('loch')) { const own = r.fixed.includes('loch') ? false : true, k = todo.findIndex((t) => t.k === 'loch' && t.own === own); todo.splice(k, 1); const i: Item = { k: 'loch', x: half(rng.range(1, W - 1)), y: half(rng.range(2, top - 2)), a: rng.pick([-3, -2, 0, 0, 2, 3, 6, -6]) }; if (!new Room({ items: all(), start: l.start, nest: far, berries: [], h: l.h }).fits(i)) return null; pieces.push({ i, own }); }
  now = trace(bare(all()), []); let gated = !r.gate;
  // A piece that finds no place may fit better after the next one.
  for (let missed = 0; todo.length;) {
    if (!gated && r.gate && last > 0.5 && rng.chance(0.6)) { if (!gate()) return null; gated = true; }
    const t = todo.shift()!; if (place(t.k, t.own)) missed = 0; else if (++missed > (r.tall ? Math.min(3, todo.length) : 0)) return null; else todo.push(t);
  }
  if (!gated && !gate()) return null;
  function gate() {
    if (r.gate === 'purzel') {
      // Where he bumps into something, or lands.
      for (let n = 0; n < tries; n++) {
        const p = rng.pick(now.path.filter((q) => q[4] > last + 0.2 && q[4] < last + 4)); if (!p) return false;
        const side = rng.pick([0, 0, 6, -6]), i: Item = side === 0 ? { k: 'knopf', x: half(p[0]), y: p[1] < 1 ? 0.14 : half(p[1] - 1) + 0.14, a: 0, g: 0 } : { k: 'knopf', x: side > 0 ? (p[0] > W - 1.4 ? W - 0.14 : half(p[0] + 0.8)) : p[0] < 1.4 ? 0.14 : half(p[0] - 0.8), y: half(p[1]), a: side, g: 0 };
        if (!new Room({ items: all(), start: l.start, nest: far, berries: [], h: l.h }).fits(i)) continue;
        const next = trace(bare([...all(), i]), []); if (!next.m.pressed || next.lost) continue;
        pieces.push({ i, own: false }); now = next; last = p[4] + 0.2; return place('tor', false, true);
      }
      return false;
    }
    if (!place(r.gate === 'kekse' ? 'kekse' : r.gate === 'ballon' ? 'schwebe' : 'haenger', false)) return false;
    const c = pieces[pieces.length - 1].i, box = now.m.p.bodies.find((b) => b.item === pieces.length - 1)!;
    const i: Item = { k: 'knopf', x: r.gate === 'kekse' ? c.x + rng.pick([-2, 2]) : half(box.x), y: box.y < 1.2 ? 0.14 : half(box.y - 0.5) + 0.14, a: 0, g: 0 };
    if (Math.abs(i.x - c.x) > 2 || !new Room({ items: all(), start: l.start, nest: far, berries: [], h: l.h }).fits(i)) return false;
    const next = trace(bare([...all(), i]), []); if (!next.m.pressed || next.lost) return false; pieces.push({ i, own: false }); now = next; last += 0.6;
    return place('tor', false, true);
  }

  /* the nest, somewhere he falls or rolls into after the last piece */
  const fixed = pieces.filter((p) => !p.own).map((p) => p.i), way = pieces.filter((p) => p.own).map((p) => p.i); l.items = fixed;
  const spots = now.path.filter((p) => p[4] > last + 0.5 && p[3] <= 0.3 && (!r.tall || p[1] < 7)); let found = false;
  for (let n = 0; n < 30 && spots.length && !found; n++) {
    const p = rng.pick(spots), nest = { x: Math.max(1, Math.min(W - 1, half(p[0]))), y: p[1] < 1.3 ? 0.25 : half(p[1] - 1) + 0.25 };
    if (Math.hypot(nest.x - l.start.x, nest.y - l.start.y) < 5) continue;
    const probe = { ...l, nest }, empty = new Room({ items: [], start: l.start, nest, berries: [], h: l.h }); if (![...fixed, ...way].every((i) => empty.fits(i))) continue;
    const t = trace(probe, way); if (t.m.mode !== 'home' || t.m.time < (r.tall ? 7 : 2.2) || t.m.time > (r.tall ? 30 : 16)) continue;
    if (![...pieces.keys()].every((_, i) => t.used.has(i) || !way.includes([...fixed, ...way][i]))) continue;
    l.nest = nest; found = true; now = t;
  }
  if (!found) return null;
  const wins = (l: Level, placed: Item[]) => run(l, placed).mode === 'home';
  if (wins(l, []) || way.some((_, i) => wins(l, way.filter((_, j) => j !== i)))) return null;

  /* luck: how often do random machines work? Walls may shut the short cuts. */
  const pathOk = (items: Item[]) => { const t = trace({ ...l, items }, way); return t.m.mode === 'home' ? t : null; };
  const toss = (l: Level) => { const placed: Item[] = []; for (const k of rng.shuffle([...r.tray])) for (let n = 0; n < 12; n++) { const i: Item = { k, x: half(rng.range(0.5, W - 0.5)), y: half(rng.range(0.5, top - 1)), a: rng.pick(angles(k)) }; if (new Room(l, placed).fits(i)) { placed.push(i); break; } } return placed; };
  const cheats: Item[][] = [], shake = (l: Level, n: number) => { let hit = 0; for (let i = 0; i < n; i++) { const t = toss(l); if (wins(l, t)) { hit++; cheats.push(t); } } return hit / n; };
  let luck = shake(l, r.tall ? 25 : 120), walls = r.walls ?? 0;
  for (let n = 0; n < 40 && walls > 0; n++) {
    const up = rng.chance(0.4), i: Item = up ? { k: 'mauer', x: half(rng.range(1, W - 1)), y: half(rng.range(1, top - 3)), w: 0.5, h: rng.int(2, 5) } : { k: 'mauer', x: half(rng.range(1, W - 1)), y: half(rng.range(1, top - 3)), w: rng.int(2, 5), h: 0.5 };
    if (!new Room(l, way).fits(i)) continue; const t = pathOk([...l.items, i]); if (!t) continue;
    if (cheats.length && !cheats.some((c) => !wins({ ...l, items: [...l.items, i] }, c)) && rng.chance(0.8)) continue;
    if (wins({ ...l, items: [...l.items, i] }, [])) continue;
    l.items = [...l.items, i]; walls--;
  }
  luck = shake(l, r.tall ? 40 : 160); if (luck > (r.luck ?? 0.06)) return null;

  /* berries on the way, where he would not come without help */
  const t = trace(l, way), lazy = trace(l, []).path, end = t.path[t.path.length - 1][4]; if (t.m.mode !== 'home') return null;
  const room = new Room(l, way), good = t.path.filter((p) => p[4] > 0.6 && p[4] < end - 0.3 && Math.hypot(p[0] - l.nest.x, p[1] - l.nest.y) > 1.8 && Math.hypot(p[0] - l.start.x, p[1] - l.start.y) > 1.8 && p[1] < top - 0.4), picks: Point[] = [];
  for (let n = 0; n < 200 && picks.length < 3; n++) { const p = good[Math.floor(rng.next() * good.length)]; if (!p) return null; const x = Math.round(p[0] * 4) / 4, y = Math.round(p[1] * 4) / 4; if (picks.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1.8) || !room.fits({ k: 'blase', x, y }) || (picks.length < 2 && n < 120 && lazy.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1.2))) continue; picks.push([x, y, 0, 0, p[4]]); }
  if (picks.length < 3) return null; l.berries = picks.sort((a, b) => a[4] - b[4]).map((p) => [p[0], p[1]]);
  if (trace(l, way).m.got !== 7) return null;
  // How forgiving it is: neighbours of the known way that also work.
  let near = 0, tests = 0; way.forEach((w, i) => { for (const [dx, dy] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { tests++; const v = way.slice(); v[i] = { ...w, x: w.x + dx, y: w.y + dy }; if (wins(l, v)) near++; } });
  const cells = new Set(t.path.map((p) => `${Math.floor(p[0] / 2)},${Math.floor(p[1] / 2)}`)).size, ease = near / tests, calm = t.path.filter((p) => Math.hypot(p[2], p[3]) < 0.6).length / t.path.length;
  // A giant should have something going on at every height.
  const heights = [l.start.y, l.nest.y, ...[...t.used].map((n) => [...l.items, ...way][n].y)].sort((a, b) => a - b), gap = Math.max(...heights.slice(1).map((y, i) => y - heights[i])); if (r.tall && gap > 11.5) return null;
  const alone = l.items.filter((i, n) => i.k !== 'mauer' && i.k !== 'pfuetze' && !t.used.has(n)).length;
  // The hint hangs the pieces in the order in which he meets them.
  const met = (i: Item) => { const n = t.path.findIndex((p) => Math.hypot(p[0] - i.x, p[1] - i.y) < 1.9); return n < 0 ? 1e6 : n; }; way.sort((a, b) => met(a) - met(b));
  return { ...l, way, luck, score: cells * 0.5 + Math.min(ease, 0.5) * 9 + t.used.size * 0.9 - calm * 12 - Math.max(0, t.hops - (r.tall ? 6 : 3)) * 1.5 - alone * 2 - (r.tall ? Math.max(0, gap - 5) * 1.5 : 0) - Math.abs(t.m.time - (r.tall ? 15 : 6)) * 0.25 };
}
