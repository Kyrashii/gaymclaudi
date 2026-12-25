import { describe, expect, it } from 'vitest';
import { T, type Area, type Gift, type ItemId, type Thing } from '../sim/area';
import { MOOS_ALL } from '../sim/state';
import { AREAS, makeArea } from './maps';

/** Walks the whole game on paper: where can Mirle get with what she carries, and does every locked thing open in the end? */
class Walk {
  areas = new Map<string, Area>(AREAS.map((id) => [id, makeArea(id)]));
  seen = new Map<string, Set<number>>(AREAS.map((id) => [id, new Set()]));
  /** Tiles next to a seen one that let nobody through so far. */
  rim = new Map<string, Set<number>>(AREAS.map((id) => [id, new Set()]));
  got = new Set<Thing>(); opened = new Set<Thing>(); solved = new Set<string>(); bells = new Set<Thing>();
  glides = false; keys: Record<string, number> = {}; big = new Set<string>(); leaves = 0; hearts = 0; moos = 0;
  constructor(public items: Set<ItemId>, private limit: ItemId[] = ['nadel', 'ahorn', 'nuss', 'ranke', 'glut']) { this.visit('innen', 6, 9); this.run(); }

  copy() { const w = Object.create(Walk.prototype) as Walk; Object.assign(w, this, { items: new Set(this.items), seen: new Map([...this.seen].map(([k, v]) => [k, new Set(v)])), rim: new Map([...this.rim].map(([k, v]) => [k, new Set(v)])), got: new Set(this.got), opened: new Set(this.opened), solved: new Set(this.solved), bells: new Set(this.bells), keys: { ...this.keys }, big: new Set(this.big) }); return w; }
  has(i: ItemId) { return this.items.has(i); }
  reached(area: string, x: number, y: number) { return this.seen.get(area)!.has(y * 1000 + x); }

  private pass(a: Area, x: number, y: number): boolean {
    const g = a.g(x, y), room = a.room(x, y);
    if (a.wall(x, y)) return false;
    if ((g === '~' || a.pit(x, y)) && a.at(x, y)?.k !== 'puff' && !(a.bridges.some((b) => b.x === x && b.y === y) && this.solved.has(`${a.id}:${room}`))) {
      return [...this.bells].some((t) => t.s.k === 'bell' && a.id === 'welt' && ((q) => x >= q[0] && y >= q[1] && x <= q[2] && y <= q[3])(t.s.opens.split(',').map(Number)));
    }
    const t = a.at(x, y);
    if (!t) return true;
    switch (t.s.k) {
      case 'bush': case 'pot': return this.has('nadel');
      case 'boulder': return this.has('nuss');
      case 'thorn': return this.has('glut');
      case 'ice': return this.has('glut');
      case 'peg': return !t.s.blue || this.has('ahorn');
      case 'door': return this.opened.has(t) || (t.s.lock === 'shut' && this.solved.has(`${a.id}:${t.room}`)) || (t.s.lock === 'crack' && this.has('nuss')) || (t.s.lock === 'big' && this.big.has(a.id));
      // Dornling's vine only grows after the ending.
      case 'portal': return t.s.link !== 'd5' || this.boss('d4');
      default: return !t.solid || t.k === 'block';
    }
  }
  private visit(id: string, x: number, y: number) {
    const a = this.areas.get(id)!, seen = this.seen.get(id)!, rim = this.rim.get(id)!, todo: [number, number][] = [[x, y]];
    let grew = false;
    while (todo.length) {
      const [cx, cy] = todo.pop()!;
      if (seen.has(cy * 1000 + cx)) continue;
      if (!this.pass(a, cx, cy)) { rim.add(cy * 1000 + cx); continue; }
      rim.delete(cy * 1000 + cx); seen.add(cy * 1000 + cx); grew = true;
      const t = a.at(cx, cy);
      if (t?.s.k === 'portal') {
        const to = id === 'welt' ? t.s.link.split(':')[0] : 'welt', b = this.areas.get(to)!, link = t.s.link, p = b.things.find((q) => q.s.k === 'portal' && q.s.link === link);
        if (!p) throw new Error(`no way back from ${link}`);
        this.visit(to, p.tx, p.ty + (to === 'welt' ? 1 : -1));
      }
      todo.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
    return grew;
  }
  private sees(a: Area, x: number, y: number, t: Thing, range: number) {
    const dx = t.tx - x, dy = t.ty - y, d = Math.hypot(dx, dy) * T;
    if (d > range) return false;
    for (let s = 8; s < d - 12; s += 4) { const tx = Math.floor(x + 0.5 + (dx * s) / d), ty = Math.floor(y + 0.5 + (dy * s) / d), o = a.at(tx, ty); if (a.wall(tx, ty) || (o?.solid && ['pillar', 'door', 'tree', 'house', 'target', 'switch', 'bell'].includes(o.k))) return false; }
    return true;
  }
  private from(a: Area, t: Thing, range: number) { const out: [number, number][] = [], seen = this.seen.get(a.id)!, n = Math.ceil(range / T); for (let y = t.ty - n; y <= t.ty + n; y++) for (let x = t.tx - n; x <= t.tx + n; x++) { if (seen.has(y * 1000 + x) && (a.id === 'welt' || a.room(x, y) === t.room) && this.sees(a, x, y, t, range)) out.push([x, y]); } return out; }
  private take(g: Gift, a: Area) { if (g === 'key') this.keys[a.id] = (this.keys[a.id] ?? 0) + 1; else if (g === 'big') this.big.add(a.id); else if (g === 'herzblatt') this.leaves++; else if (g === 'schirm') this.glides = true; else if (this.limit.includes(g as ItemId)) this.items.add(g as ItemId); }

  run() {
    for (let more = true; more; ) {
      more = false;
      for (const a of this.areas.values()) {
        const seen = this.seen.get(a.id)!, near = (t: Thing) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => seen.has((t.ty + y) * 1000 + t.tx + x));
        const rim = this.rim.get(a.id)!;
        for (const n of [...rim]) more = this.visit(a.id, n % 1000, Math.floor(n / 1000)) || more;
        if (this.glides) {
          // Three open tiles in a row, or a ride on the wind and a hop off anywhere along it.
          const gap = (x: number, y: number) => (a.water(x, y) || a.pit(x, y)) && !seen.has(y * 1000 + x), winds: [number, number][] = [], known = new Set<number>();
          const leap = (x: number, y: number) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n < 5; n++) { const nx = x + dx * n, ny = y + dy * n; if (a.stream(nx, ny)) { if (!known.has(ny * 1000 + nx)) { known.add(ny * 1000 + nx); winds.push([nx, ny]); } break; } if (!gap(nx, ny)) { more = this.visit(a.id, nx, ny) || more; break; } } };
          for (const k of new Set([...rim].flatMap((n) => [n + 1, n - 1, n + 1000, n - 1000]))) if (seen.has(k)) leap(k % 1000, Math.floor(k / 1000));
          for (const [x, y] of winds) { leap(x, y); const [dx, dy] = a.stream(x, y), k = (y + dy) * 1000 + x + dx; if (a.stream(x + dx, y + dy)) { if (!known.has(k)) { known.add(k); winds.push([x + dx, y + dy]); } } else more = this.visit(a.id, x + dx, y + dy) || more; }
        }
        a.rooms.forEach((r, i) => {
          const id = `${a.id}:${i}`, mine = a.things.filter((t) => t.room === i);
          if (!r.def?.solve || this.solved.has(id) || !mine.some((t) => near(t))) return;
          const ok = { clear: () => this.has('nadel'), plates: () => mine.filter((t) => t.k === 'plate').every((t) => near(t) || this.reached(a.id, t.tx, t.ty)), targets: () => this.has('ahorn') && mine.filter((t) => t.k === 'target').every((t) => this.from(a, t, 95).length), torches: () => this.has('glut') && mine.filter((t) => t.k === 'torch').every((t) => near(t) || this.from(a, t, 60).length) }[r.def.solve]();
          if (ok) { this.solved.add(id); more = true; }
        });
        for (const t of a.things) {
          if (this.got.has(t)) continue;
          const s = t.s;
          if (s.k === 'chest' && near(t) && (!s.hidden || this.solved.has(`${a.id}:${t.room}`))) { this.got.add(t); this.take(s.gives, a); more = true; }
          else if (s.k === 'leaf' && seen.has(t.ty * 1000 + t.tx)) { this.got.add(t); this.leaves++; more = true; }
          else if ((s.k === 'moos' || ((s.k === 'bush' || s.k === 'pot' || s.k === 'boulder') && s.moos)) && (seen.has(t.ty * 1000 + t.tx) || (s.k === 'pot' && this.has('ahorn') && this.from(a, t, 95).length))) { this.got.add(t); this.moos++; more = true; }
          else if (s.k === 'glow' && seen.has(t.ty * 1000 + t.tx)) { this.got.add(t); more = true; }
          else if (s.k === 'npc' && s.who === 'buddel' && near(t) && this.limit.includes('nuss')) { this.got.add(t); this.items.add('nuss'); more = true; }
          else if (s.k === 'bell' && this.has('ahorn') && !this.bells.has(t) && this.from(a, t, 104).length) { this.bells.add(t); more = true; }
          else if (s.k === 'post' && this.has('ranke')) for (const [x, y] of this.from(a, t, 136).length ? [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]] : []) more = this.visit(a.id, t.tx + x, t.ty + y) || more;
        }
      }
    }
  }
  /** Small locks that can be opened right now. */
  locks() { return [...this.areas.values()].flatMap((a) => (this.keys[a.id] ? a.things.filter((t) => t.s.k === 'door' && t.s.lock === 'key' && !this.opened.has(t) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => this.reached(a.id, t.tx + x, t.ty + y))).map((t) => [a, t] as const) : [])); }
  open(id: string, at: Thing) { const t = this.areas.get(id)!.at(at.tx, at.ty)!; this.keys[id]--; this.opened.add(t); this.run(); }
  boss(id: string) { const b = this.areas.get(id)!.things.find((t) => t.k === 'boss')!; return this.reached(id, b.tx, b.ty); }
}
/** Opens locks in every possible order and returns all the ways it can end. */
function endings(w: Walk, known = new Set<string>()): Walk[] {
  const id = [...w.opened].map((t) => t.id).sort().join();
  if (known.has(id)) return [];
  known.add(id);
  const l = w.locks();
  return l.length ? l.flatMap(([a, t]) => { const n = w.copy(); n.open(a.id, t); return endings(n, known); }) : [w];
}

describe('the valley', () => {
  it('can be finished whatever lock is opened first, with nothing out of reach', () => {
    const all = endings(new Walk(new Set(['nadel'])));
    expect(all.length).toBeGreaterThan(0);
    for (const w of all) {
      expect(['d1', 'd2', 'd3', 'd4', 'd5'].filter((d) => !w.boss(d))).toEqual([]);
      const lost = [...w.areas.values()].flatMap((a) => a.things.filter((t) => ((['chest', 'leaf', 'moos', 'glow'].includes(t.k) || ('moos' in t.s && t.s.moos)) && !w.got.has(t)) || (t.k === 'hole' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => w.reached(a.id, t.tx + x, t.ty + y)))).map((t) => `${a.rooms[t.room]?.key} ${t.k} ${t.id}`));
      expect(lost).toEqual([]);
      const people = [...w.areas.values()].flatMap((a) => a.things.filter((t) => t.k === 'npc' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => w.reached(a.id, t.tx + x, t.ty + y))).map((t) => t.id));
      expect(people).toEqual([]);
      // Sixteen leaves in all: four are handed over by villagers and the shop.
      expect([w.moos, w.leaves]).toEqual([MOOS_ALL, 12]);
    }
  }, 30000);

  it('opens up step by step', () => {
    let w = new Walk(new Set(['nadel']), []);
    const reach = (item: ItemId) => { w.items.add(item); w.run(); w = endings(w)[0]; return ['d1', 'd2', 'd3', 'd4', 'd5'].filter((d) => w.seen.get(d)!.size > 0); };
    expect(reach('nadel')).toEqual(['d1']);
    expect(reach('ahorn')).toEqual(['d1']);
    expect(reach('nuss')).toEqual(['d1', 'd2']);
    expect(reach('ranke')).toEqual(['d1', 'd2', 'd3']);
    expect(reach('glut')).toEqual(['d1', 'd2', 'd3', 'd4', 'd5']);
  });

  it('needs the treasure of each dungeon to get to its boss', () => {
    const without = (d: string, items: ItemId[], limit: ItemId[]) => endings(new Walk(new Set(items), limit)).some((w) => w.boss(d));
    expect(without('d1', ['nadel'], [])).toBe(false);
    expect(without('d2', ['nadel', 'ahorn', 'nuss'], [])).toBe(false);
    expect(without('d3', ['nadel', 'ahorn', 'nuss', 'ranke'], [])).toBe(false);
    const dry = makeArea('d5'), at = dry.things.find((t) => t.s.k === 'chest' && t.s.gives === 'schirm')!; expect(dry.rooms[at.room].key).toBe('E');
  });
});
