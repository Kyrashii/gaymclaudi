import { talk, type Scene } from '../data/talk';
import { T, type ItemId, type Thing } from './area';
import { DORNLING, GANS, KLAPP, KNURZ, WIDDER } from './bosses';
import { flag } from './state';
import type { World } from './world';

type Step = { do: 'walk' | 'hook' | 'flip' | 'glide' | 'ride'; x: number; y: number; thing?: Thing; dir?: readonly [number, number]; /** Where to jump off the wind, and which way. */ hop?: { x: number; y: number; dir: readonly [number, number] } | null };
interface Goal { name: string; run: () => void }
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DT = 1 / 60;

/** Plays the real rules with stick and buttons only. Used by the tests to prove that the game can be finished. */
export class Bot {
  log: string[] = [];
  /** Hurt does not count while this is on, so that a run tests puzzles instead of reflexes. */
  brave = true;
  idle = 0;
  private failed = new Map<string, number>();
  private met = new Set<string>();
  steps = 0;
  /** A fight led away from the path: plan again, nothing failed. */
  private moved = false;

  constructor(public w: World) {}
  get s() { return this.w.state; }
  get h() { return this.w.hero; }
  tx() { return Math.floor(this.h.x / T); }
  ty() { return Math.floor(this.h.y / T); }

  /* ------------------------------------------------ hands */
  tick(x = 0, y = 0, held = false) {
    const { w } = this, l = Math.hypot(x, y) || 1;
    if (this.brave) { w.hero.safe = Math.max(w.hero.safe, 0.5); }
    this.steps++;
    w.step(DT, { x: x / Math.max(1, l), y: y / Math.max(1, l), held });
    const list = w.events; w.events = [];
    for (const e of list) {
      if (e.t === 'gift') { this.log.push(`+${e.gift}`); w.hero.act = 'free'; }
      if (e.t === 'talk') this.listen(talk(e.who, this.s));
      if (e.t === 'leave') { const from = w.area.id; w.enter(from === 'welt' ? e.link.split(':')[0] : 'welt', { link: e.link }); w.events = []; return; }
    }
  }
  private listen(c: Scene) {
    c.then?.(this.s); this.w.sprout();
    if (c.give) { this.w.give(c.give, 'talk'); return; }
    const a = c.ask?.[0];
    if (a?.scene && this.s.coins >= (a.cost ?? 0) && a.label !== 'Ein Glas') { this.s.coins -= a.cost ?? 0; this.listen(a.scene); }
  }
  wait(seconds: number) { for (let i = 0; i < seconds * 60; i++) this.tick(); }
  private ready() { for (let i = 0; i < 240 && (this.h.act !== 'free' || this.w.slide); i++) this.tick(); }
  private face(x: number, y: number) { this.ready(); this.tick((x - this.h.x) * 0.01, (y - this.h.y) * 0.01); this.h.vx = this.h.vy = 0; const l = Math.hypot(x - this.h.x, y - this.h.y); this.tick(((x - this.h.x) / l) * 0.09, ((y - this.h.y) / l) * 0.09); }
  private use(id: ItemId) { for (let i = 0; i < 200 && !this.w.item(id); i++) this.tick(); }

  /** Walks straight to a point. */
  private go(x: number, y: number, near = 2.5, time = 2.5) {
    const { w } = this, area = w.area;
    for (let i = 0; i < time * 60; i++) {
      if (w.area !== area) return true;
      const dx = x - this.h.x, dy = y - this.h.y, d = Math.hypot(dx, dy);
      if (this.h.act === 'fall') { this.ready(); return false; }
      if (d < near && !w.slide) return true;
      const g = area.g(this.tx(), this.ty()), k = d < 6 ? 0.35 : 1;
      // Ice wants the momentum steered, not just the direction.
      if (g === 'e') this.tick(dx / 12 - this.h.vx / 40, dy / 12 - this.h.vy / 40); else this.tick((dx / d) * k, (dy / d) * k);
    }
    return false;
  }

  /* ------------------------------------------------ eyes */
  private open(x: number, y: number) { return (this.w as unknown as { open(x: number, y: number): boolean }).open(x, y); }
  private sees(x: number, y: number, t: { x: number; y: number }, range: number) {
    const dx = t.x - x, dy = t.y - y, d = Math.hypot(dx, dy);
    if (d > range) return false;
    // A little wider than the ray, because nobody stands exactly in the middle of a tile.
    const post = (px: number, py: number) => { const o = this.w.area.at(Math.floor(px / T), Math.floor(py / T)); return o?.k === 'post' && (o.x !== t.x || o.y !== t.y); };
    for (let s = 6; s < d - 12; s += 4) for (const e of [-3, 0, 3]) { const px = x + (dx * s - dy * e) / d, py = y - 1 + (dy * s + dx * e) / d; if (!this.open(px, py) || post(px, py)) return false; }
    return true;
  }
  /** Can a tile be walked, clearing what the bag can clear? */
  private pass(x: number, y: number, flip: boolean) {
    const a = this.w.area, i = this.s.items;
    if (a.wall(x, y) || a.water(x, y) || (a.pit(x, y) && a.at(x, y)?.k !== 'puff')) return false;
    const t = a.at(x, y);
    if (!t) return true;
    switch (t.s.k) {
      case 'bush': case 'pot': return i.nadel;
      case 'boulder': return i.nuss;
      case 'thorn': case 'ice': return i.glut;
      case 'peg': return t.s.blue !== flip;
      case 'door': return t.s.lock === 'crack' && i.nuss;
      case 'portal': return false;
      default: return !t.solid;
    }
  }
  private landing(t: Thing, x: number, y: number, flip: boolean) {
    let best: [number, number] | null = null, bd = Infinity;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if ((!i && !j) || !this.pass(t.tx + i, t.ty + j, flip) || this.w.area.at(t.tx + i, t.ty + j)?.solid) continue; const d = Math.hypot((t.tx + i - x) * T, (t.ty + j - y) * T) + (i && j ? 14 : 0); if (d < bd) { bd = d; best = [t.tx + i, t.ty + j]; } }
    return best;
  }
  /** Shortest way to any spot where `want` offers something, over walks, hooks and coloured pegs. */
  private find(want: (x: number, y: number, flip: boolean) => Goal | null): { path: Step[]; goal: Goal } | null {
    const { w } = this, a = w.area, key = (x: number, y: number, f: boolean) => (y * a.w + x) * 2 + (f ? 1 : 0), from = new Map<number, [number, Step] | null>();
    let edge: [number, number, boolean][] = [[this.tx(), this.ty(), w.flipped]]; from.set(key(...edge[0]), null);
    const posts = this.s.items.ranke ? a.things.filter((t) => t.k === 'post') : [], switches = a.things.filter((t) => t.k === 'switch');
    while (edge.length) {
      const next: typeof edge = [];
      for (const [x, y, f] of edge) {
        const g = want(x, y, f), me = key(x, y, f);
        if (g && !((this.failed.get(g.name) ?? 0) > 3)) { const path: Step[] = []; for (let k = me, p; (p = from.get(k)); k = p[0]) path.unshift(p[1]); return { path, goal: g }; }
        const add = (nx: number, ny: number, nf: boolean, s: Step) => { const k = key(nx, ny, nf); if (!from.has(k)) { from.set(k, [me, s]); next.push([nx, ny, nf]); } };
        for (const [dx, dy] of DIRS) if (this.pass(x + dx, y + dy, f)) add(x + dx, y + dy, f, { do: 'walk', x: x + dx, y: y + dy });
        if (flag(this.s, 'schirm') && !(a.at(x, y)?.k === 'peg')) this.flights(x, y, f, (nx, ny, s) => add(nx, ny, f, s));
        const px = x * T + 8, py = y * T + 8, room = a.room(x, y);
        for (const p of posts) if (p.room === room) { const d = Math.hypot(p.x - px, p.y - py); if (d > 34 && this.sees(px, py, p, 136) && !((this.failed.get(`hook ${p.id} ${x},${y}`) ?? 0) > 3)) { const l = this.landing(p, x, y, f); if (l) add(l[0], l[1], f, { do: 'hook', x: l[0], y: l[1], thing: p }); } }
        for (const s of switches) if (s.room === room && (Math.abs(s.tx - x) + Math.abs(s.ty - y) === 1 || (this.s.items.ahorn && this.sees(px, py, s, 90))) && !(a.at(x, y)?.k === 'peg')) add(x, y, !f, { do: 'flip', x, y, thing: s });
      }
      edge = next;
    }
    return null;
  }

  /** Where the dandelion could carry her from here: across a gap, or along a wind and off it again. */
  private flights(x: number, y: number, flip: boolean, add: (x: number, y: number, s: Step) => void) {
    const a = this.w.area, open = (nx: number, ny: number) => a.water(nx, ny) || (a.pit(nx, ny) && a.at(nx, ny)?.k !== 'puff'), land = (nx: number, ny: number) => this.pass(nx, ny, flip) && !a.at(nx, ny)?.solid && a.at(nx, ny)?.k !== 'puff' && a.room(nx, ny) === a.room(x, y);
    const over = (fx: number, fy: number, d: readonly [number, number], most: number) => { for (let n = 1; n <= most + 1; n++) { const nx = fx + d[0] * n, ny = fy + d[1] * n; if (!open(nx, ny)) return n > 1 && land(nx, ny) ? ([nx, ny] as const) : null; if (a.stream(nx, ny) && (fx !== nx || fy !== ny)) return null; } return null; };
    if (a.at(x, y)?.k === 'puff') return;
    for (const dir of DIRS) {
      const l = over(x, y, dir, 3); if (l) add(l[0], l[1], { do: 'glide', x: l[0], y: l[1], dir });
      let sx = x + dir[0], sy = y + dir[1]; for (let n = 0; n < 2 && open(sx, sy) && !a.stream(sx, sy); n++) { sx += dir[0]; sy += dir[1]; }
      const known = new Set<number>();
      while (a.stream(sx, sy) && !known.has(sy * a.w + sx)) {
        known.add(sy * a.w + sx);
        for (const hop of DIRS) { const at = over(sx, sy, hop, 2); if (at) add(at[0], at[1], { do: 'ride', x: at[0], y: at[1], dir, hop: { x: sx, y: sy, dir: hop } }); }
        const [dx, dy] = a.stream(sx, sy); sx += dx; sy += dy;
      }
      if (known.size && land(sx, sy)) add(sx, sy, { do: 'ride', x: sx, y: sy, dir, hop: null });
    }
  }
  private fly(s: Step) {
    const { w } = this, [dx, dy] = s.dir!; let hop = s.hop;
    this.go(this.tx() * T + 8, this.ty() * T + 8, 1.5);
    for (let i = 0; i < 90 && w.rollRest > 0; i++) this.tick();
    const next = w.area.stream(this.tx() + dx, this.ty() + dy);
    if (!next) { this.tick(dx * 0.09, dy * 0.09); w.roll(); }
    for (let i = 0; i < 60 * 14; i++) {
      const on = hop && this.tx() === hop.x && this.ty() === hop.y && Math.abs(this.h.x - hop.x * T - 8) + Math.abs(this.h.y - hop.y * T - 6) < 5;
      if (on && w.rollRest <= 0) { this.tick(hop!.dir[0], hop!.dir[1]); if (w.roll()) hop = null; continue; }
      if (this.h.act === 'free' && (i > 40 || !next) && !hop) break;
      if (this.h.act === 'fall') { this.ready(); return false; }
      const calm = this.h.act === 'glide' || (this.h.act === 'free' && !next); this.tick(calm ? 0 : dx, calm ? 0 : dy);
      if (this.h.act === 'free' && !hop && i > 8 && (this.tx() !== s.x || this.ty() !== s.y) === false) break;
    }
    return Math.abs(this.tx() - s.x) + Math.abs(this.ty() - s.y) <= 2 && !w.gap(this.tx(), this.ty());
  }

  /** Clears whatever stands on the next tile. */
  private clear(x: number, y: number) {
    const a = this.w.area, cx = x * T + 8, cy = y * T + 8;
    for (let i = 0; i < 8; i++) {
      const t = a.at(x, y);
      if (!t || !['bush', 'pot', 'boulder', 'thorn', 'ice', 'door'].includes(t.k)) return true;
      this.face(cx, cy);
      if (t.k === 'bush' || t.k === 'pot') { this.w.attack(); this.wait(0.3); }
      else if (t.k === 'boulder' || t.k === 'door') { this.use('nuss'); this.wait(1.6); }
      else { this.use('glut'); this.wait(1.1); }
    }
    return false;
  }
  private follow(path: Step[]) {
    const area = this.w.area;
    for (const s of path) {
      this.ready();
      if (this.w.area !== area) return false;
      if (s.do === 'walk') { if (!this.clear(s.x, s.y) || !this.go(s.x * T + 8, s.y * T + 8)) return false; }
      else if (s.do === 'glide' || s.do === 'ride') { if (!this.fly(s)) { this.log.push(`fell on the way to ${s.x},${s.y} by ${s.do} ${s.dir} ${JSON.stringify(s.hop)} at ${this.tx()},${this.ty()}`); return false; } if (this.tx() !== s.x || this.ty() !== s.y) { this.moved = true; return false; } }
      else if (s.do === 'hook') { const t = s.thing!, k = `hook ${t.id} ${this.tx()},${this.ty()}`; this.fight(6, 110); if (k !== `hook ${t.id} ${this.tx()},${this.ty()}`) { this.moved = true; return false; } this.go(this.tx() * T + 8, this.ty() * T + 8, 1.2); this.face(t.x, t.y); this.use('ranke'); this.wait(0.1); this.ready(); if (Math.hypot(this.h.x - (s.x * T + 8), this.h.y - (s.y * T + 8)) > 20) { this.failed.set(k, (this.failed.get(k) ?? 0) + 1); this.log.push(`missed ${k}`); return false; } }
      else { const t = s.thing!, was = this.w.flipped; this.wait(0.5); this.face(t.x, t.y); if (Math.abs(t.tx - this.tx()) + Math.abs(t.ty - this.ty()) === 1) this.w.attack(); else this.use('ahorn'); for (let i = 0; i < 90 && this.w.flipped === was; i++) this.tick(); this.wait(0.8); if (this.w.flipped === was) return false; }
    }
    return true;
  }

  /* ------------------------------------------------ puzzles and fights */
  /** Finds pushes that put a block or Mirle on every plate. */
  private plates() {
    const { w } = this, a = w.area, room = w.room, q = a.rooms[room], plates = a.things.filter((t) => t.room === room && t.k === 'plate'), blocks = a.things.filter((t) => t.room === room && t.k === 'block');
    const k = (x: number, y: number) => y * a.w + x, free = (x: number, y: number, set: Set<number>) => { const t = a.at(x, y); return a.room(x, y) === room && !set.has(k(x, y)) && !a.wall(x, y) && !a.water(x, y) && !a.pit(x, y) && (!t || !t.solid || t.k === 'block' || t.k === 'pot' || t.k === 'bush') && !(t?.k === 'peg' && w.pegUp(t)); };
    const flood = (x: number, y: number, set: Set<number>) => { const seen = new Map<number, number>([[k(x, y), -1]]), todo = [[x, y]]; for (const [cx, cy] of todo) for (const [dx, dy] of DIRS) if (free(cx + dx, cy + dy, set) && !seen.has(k(cx + dx, cy + dy))) { seen.set(k(cx + dx, cy + dy), k(cx, cy)); todo.push([cx + dx, cy + dy]); } return seen; };
    type S = { at: number[]; x: number; y: number; prev: S | null; push?: { i: number; dx: number; dy: number } };
    const start: S = { at: blocks.map((b) => k(b.tx, b.ty)), x: this.tx(), y: this.ty(), prev: null }, known = new Set<string>(), queue = [start];
    for (const s of queue) {
      const set = new Set(s.at), seen = flood(s.x, s.y, set), id = `${[...s.at].sort().join()}|${Math.min(...seen.keys())}`;
      if (known.has(id)) continue; known.add(id);
      if (known.size > 60000) break;
      const rest = plates.filter((p) => !set.has(k(p.tx, p.ty)));
      if (!rest.length || (rest.length === 1 && seen.has(k(rest[0].tx, rest[0].ty)))) {
        const moves: S[] = []; for (let c: S | null = s; c?.push; c = c.prev) moves.unshift(c);
        for (const m of moves) {
          const { i, dx, dy } = m.push!, b = blocks[i], tx = b.tx, ty = b.ty;
          if (!this.walkTo(tx - dx, ty - dy, (x, y) => free(x, y, new Set(blocks.map((o) => k(o.tx, o.ty)))))) return this.log.push('no way behind the block');
          for (let n = 0; n < 200 && b.tx === tx && b.ty === ty; n++) this.tick(dx, dy);
          if (b.tx === tx && b.ty === ty) return this.log.push(`block at ${tx - q.x0},${ty - q.y0} does not move ${dx},${dy}`);
          this.wait(0.35);
        }
        if (rest.length) this.walkTo(rest[0].tx, rest[0].ty, (x, y) => free(x, y, new Set(blocks.map((o) => k(o.tx, o.ty)))));
        this.wait(0.3);
        return;
      }
      s.at.forEach((p, i) => { const bx = p % a.w, by = Math.floor(p / a.w); for (const [dx, dy] of DIRS) { const nx = bx + dx, ny = by + dy, o = a.at(nx, ny); if (!seen.has(k(bx - dx, by - dy)) || set.has(k(nx, ny)) || nx <= q.x0 || ny <= q.y0 || nx >= q.x1 - 1 || ny >= q.y1 - 1 || (o && o.k !== 'plate' && o.k !== 'block') || !'.:=e'.includes(a.g(nx, ny))) continue; const at = [...s.at]; at[i] = k(nx, ny); queue.push({ at, x: bx, y: by, prev: s, push: { i, dx, dy } }); } });
    }
    this.log.push(`no solution for the plates in ${a.id}/${q.key}`);
  }
  private walkTo(x: number, y: number, ok: (x: number, y: number) => boolean) {
    const a = this.w.area, k = (i: number, j: number) => j * a.w + i, from = new Map<number, number>([[k(this.tx(), this.ty()), -1]]), todo = [[this.tx(), this.ty()]];
    for (const [cx, cy] of todo) { if (cx === x && cy === y) break; for (const [dx, dy] of DIRS) if (ok(cx + dx, cy + dy) && !from.has(k(cx + dx, cy + dy))) { from.set(k(cx + dx, cy + dy), k(cx, cy)); todo.push([cx + dx, cy + dy]); } }
    if (!from.has(k(x, y))) return false;
    const path: Step[] = []; for (let c = k(x, y); from.get(c)! >= 0; c = from.get(c)!) path.unshift({ do: 'walk', x: c % a.w, y: Math.floor(c / a.w) });
    return this.follow(path);
  }
  /** Chases and pokes until the room is quiet. */
  fight(time = 60, within = 999) {
    const { w } = this, room = w.room;
    for (let i = 0; i < time * 60 && w.foes.length && w.room === room; i++) {
      if (w.slide || this.h.act !== 'free') { this.tick(); continue; }
      const f = w.foes.reduce((a, b) => (Math.hypot(a.x - this.h.x, a.y - this.h.y) < Math.hypot(b.x - this.h.x, b.y - this.h.y) ? a : b)), d = Math.hypot(f.x - this.h.x, f.y - this.h.y);
      if (d > within) return true;
      if (f.kind === 'kaefer' && f.stun <= 0 && f.mode !== 1 && f.mode !== 3 && !this.s.items.ahorn && d < 46) { this.tick(this.h.x - f.x, this.h.y - f.y); continue; }
      if (d < 24 + f.def.r && !(f.kind === 'distel' && f.mode === 2)) { this.face(f.x, f.y); if (f.kind === 'kaefer' && f.stun <= 0 && this.s.items.ahorn && w.item('ahorn')) { this.wait(0.35); continue; } w.attack(); this.tick(); continue; }
      const tx = Math.floor(f.x / T), ty = Math.floor(f.y / T), way = d > 18 ? this.find((x, y) => (Math.abs(x - tx) + Math.abs(y - ty) <= 1 ? { name: 'foe', run: () => {} } : null)) : null, s = way?.path[0];
      if (s?.do === 'walk') { if (this.w.area.at(s.x, s.y)?.solid) this.clear(s.x, s.y); for (let q = 0; q < 6; q++) this.tick(s.x * T + 8 - this.h.x, s.y * T + 8 - this.h.y); }
      else if (s && within > 200) this.follow([s]);
      else if (d < 110 && i % 40 === 0) { this.face(f.x, f.y); if (this.s.items.glut) w.item('glut'); else if (this.s.items.ahorn) w.item('ahorn'); }
      else this.tick();
    }
    return !w.foes.length;
  }
  /** Fights the boss of the room the way a player would: keep away, wait for the opening, strike. */
  boss(time = 240) {
    const { w } = this; let last = 0;
    for (let i = 0; i < time * 60; i++) {
      const f = w.boss;
      if (!f || this.h.act === 'dead') break;
      if (this.h.act !== 'free') { this.tick(); continue; }
      const a = Math.atan2(f.y - this.h.y, f.x - this.h.x), d = Math.hypot(f.x - this.h.x, f.y - this.h.y), rect = w.roomRect(), cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2;
      const open = (f.kind === 'knurz' && f.mode === KNURZ.dizzy) || (f.kind === 'klapp' && f.mode === KLAPP.open) || (f.kind === 'widder' && f.guard <= 0 && (f.mode === WIDDER.bare || f.mode === WIDDER.dazed)) || (f.kind === 'dornling' && [DORNLING.bare, DORNLING.fallen, DORNLING.cracked].includes(f.mode as 1)) || (f.kind === 'gans' && f.mode === GANS.sit && f.n === 1);
      if (f.kind === 'gans') {
        // Line up on the ring, roll, and strike on the nest.
        const nx = f.x - this.h.x, ny = f.y + 8 - this.h.y, side = Math.abs(nx) > Math.abs(ny), off = side ? ny : nx, home = Math.abs(nx) < 26 && Math.abs(ny) < 26;
        if (open && !home) { if (Math.abs(off) > 7) this.tick(side ? 0 : Math.sign(off), side ? Math.sign(off) : 0); else { this.tick(side ? Math.sign(nx) : 0, side ? 0 : Math.sign(ny)); if (d < 75) w.roll(); } continue; }
        if (!open && Math.hypot(this.h.x - cx, this.h.y - rect.y0 - 112) < 44) { const lx = this.h.x >= cx ? 1 : -1; this.tick(lx, 0); w.roll(); continue; }
      }
      if (open) { if (d > f.def.r + 15) this.tick(Math.cos(a), Math.sin(a)); else { this.face(f.x, f.y); w.attack(); this.wait(0.05); } continue; }
      // Dodge: away from shots, warnings and the boss, but not into a corner.
      let mx = 0, my = 0;
      const flee = (x: number, y: number, r: number, k: number) => { const e = Math.hypot(this.h.x - x, this.h.y - y) || 1; if (e < r) { mx += ((this.h.x - x) / e) * k * (1.4 - e / r); my += ((this.h.y - y) / e) * k * (1.4 - e / r); } };
      for (const s of w.shots) if (s.foe) { const t = Math.max(0, Math.min(0.6, ((this.h.x - s.x) * s.vx + (this.h.y - s.y) * s.vy) / (s.vx * s.vx + s.vy * s.vy))); flee(s.x + s.vx * t, s.y + s.vy * t, 20, 1.6); }
      for (const z of w.zones) flee(z.x, z.y, z.r + 12, 2);
      const under = f.kind === 'knurz' && (f.mode === KNURZ.under || f.mode === KNURZ.warn);
      if (under && d < 12) { mx = cx - this.h.x; my = cy - this.h.y; if (Math.hypot(mx, my) < 12) mx = 30; } else flee(f.x, f.y, under ? 60 : f.kind === 'dornling' && f.mode === DORNLING.armour ? 52 : 46, 2);
      const dash = (f.kind === 'widder' && f.mode <= WIDDER.charge) || (f.kind === 'klapp' && (f.mode === KLAPP.aim || f.mode === KLAPP.dash)) || (f.kind === 'dornling' && f.mode === DORNLING.shell);
      if (dash && d < 130) { const v = Math.hypot(f.vx, f.vy) > 40 ? Math.atan2(f.vy, f.vx) : Math.atan2(this.h.y - f.y, this.h.x - f.x), side = Math.sign(Math.sin(Math.atan2(cy - this.h.y, cx - this.h.x) - v)) || 1; mx += Math.cos(v + (Math.PI / 2) * side) * 1.6; my += Math.sin(v + (Math.PI / 2) * side) * 1.6; }
      if (f.kind === 'gans') { this.ring(mx, my, cx, rect.y0 + 112); continue; }
      const e = Math.hypot(cx - this.h.x, cy - this.h.y); if (e > 50) { mx += ((cx - this.h.x) / e) * 0.7; my += ((cy - this.h.y) / e) * 0.7; }
      const item: ItemId | null = f.t < 0 ? null : f.kind === 'knurz' ? (f.mode === KNURZ.spin || f.mode === KNURZ.up ? 'ahorn' : null) : f.kind === 'klapp' ? (f.mode === KLAPP.walk || f.mode === KLAPP.blow ? 'ranke' : null) : f.kind === 'widder' ? (f.guard > 0 && d < 56 ? 'glut' : null) : f.mode === DORNLING.armour ? 'glut' : f.mode === DORNLING.fly ? 'ahorn' : 'nuss';
      if (item && i - last > 40) {
        const range = { ahorn: 100, ranke: 135, glut: 48, nuss: 30, nadel: 0 }[item];
        if (d < range + f.def.r) { last = i; this.face(f.x, f.y); w.item(item); continue; }
        if (!dash && Math.hypot(mx, my) < 1.3) { mx += Math.cos(a) * 1.1; my += Math.sin(a) * 1.1; }
      } else if (f.kind === 'widder' && f.mode === WIDDER.dazed && f.guard > 0) { mx = Math.cos(a); my = Math.sin(a); }
      this.tick(mx, my);
    }
    return !w.boss;
  }

  /** Runs around the open sky instead of into it. */
  private ring(mx: number, my: number, cx: number, cy: number) {
    const x = this.h.x - cx, y = this.h.y - cy, w = this.w.wind; let kx = mx - (w?.x ?? 0) * 1.4, ky = my - (w?.y ?? 0) * 1.4;
    // The inner rim is 3.5 tiles wide and 4 high, seen from the nest.
    const ax = Math.abs(x) - 70, ay = Math.abs(y) - 78;
    if (ax < 0 && ay < 0) { if (ax > ay) kx = Math.sign(x) * 2; else ky = Math.sign(y) * 2; } else { if (ax < 4 && ay < 0 && kx * x < 0) { kx = 0; ky = ky || 1; } if (ay < 4 && ax < 0 && ky * y < 0) { ky = 0; kx = kx || 1; } }
    if (Math.hypot(kx, ky) > 1.2 && this.w.shots.some((s) => s.foe && Math.hypot(s.x - this.h.x, s.y - this.h.y) < 24) && Math.max(ax, ay) > 6) { this.tick(kx, ky); return; }
    this.tick(kx, ky);
  }

  /* ------------------------------------------------ what to do next */
  private near(t: Thing, x: number, y: number) { return Math.abs(t.tx - x) + Math.abs(t.ty - y) === 1; }
  private errands(late: 0 | 1 | 2) {
    const { w, s } = this, a = w.area, i = s.items, out: ((x: number, y: number, f: boolean) => Goal | null)[] = [], on = (t: Thing, g: Goal) => out.push((x, y) => (t.tx === x && t.ty === y ? g : null)), by = (t: Thing, g: Goal) => out.push((x, y) => (this.near(t, x, y) ? g : null));
    const poke = (t: Thing) => () => { if (w.foes.some((f) => Math.hypot(f.x - this.h.x, f.y - this.h.y) < 60)) this.fight(6, 90); this.go(this.tx() * T + 8, this.ty() * T + 8); this.face(t.x, t.y); w.attack(); this.wait(0.5); };
    for (const t of a.things) {
      if (t.gone) continue;
      const v = t.s;
      if (v.k === 'chest' && !t.on) by(t, { name: `chest ${t.id}`, run: poke(t) });
      else if (v.k === 'leaf' || v.k === 'moos') on(t, { name: `${v.k} ${t.id}`, run: () => this.go(t.x, t.y, 1) });
      else if ('moos' in v && v.moos && !flag(s, t.id)) { const g = { name: `moss in ${t.id}`, run: () => void this.clear(t.tx, t.ty) }; if (v.k === 'boulder' ? i.nuss : i.nadel) by(t, g);
        if (v.k === 'pot' && i.ahorn) out.push((x, y) => (this.sees(x * T + 8, y * T + 8, t, 90) ? { name: `moss far ${t.id}`, run: () => { this.face(t.x, t.y); this.use('ahorn'); this.wait(1.6); } } : null));
      }
      else if (v.k === 'hole' && !t.on) by(t, { name: `hole ${t.id}`, run: poke(t) });
      else if (v.k === 'bell' && !t.on && i.ahorn) out.push((x, y) => (this.sees(x * T + 8, y * T + 8, t, 104) ? { name: `bell ${t.id}`, run: () => { this.face(t.x, t.y); this.use('ahorn'); this.wait(1.6); } } : null));
      else if (v.k === 'npc' && !this.met.has(`${v.who}${this.chapter()}`)) by(t, { name: `talk ${v.who}${this.chapter()}`, run: () => { poke(t)(); this.met.add(`${v.who}${this.chapter()}`); } });
      else if (v.k === 'door' && v.lock === 'key' && late === 1 && (s.keys[a.id] ?? 0) > 0) by(t, { name: `lock ${t.id}`, run: () => void this.go(t.x, t.y, 6, 1.5) });
      else if (v.k === 'door' && v.lock === 'big' && s.big[a.id]) by(t, { name: `heart door ${t.id}`, run: () => void this.go(t.x, t.y, 6, 1.5) });
      else if (v.k === 'boss' && !flag(s, `boss:${a.id}`)) out.push((x, y) => (a.room(x, y) === t.room ? { name: `boss ${a.id}`, run: () => { if (!this.boss()) return; this.log.push(`beat ${a.id} with ${s.hp}/${s.max}`); if (a.id === 'd4') s.flags.ende = 1; this.wait(1); w.give('herz', 'boss'); this.wait(0.1); w.enter('welt', { link: a.id }); w.events = []; } } : null));
      else if (v.k === 'portal' && late === 2) {
        const l = v.link, to = a.id === 'welt' ? l : 'welt', key = `${a.id}>${l}${this.chapter()}`;
        if (a.id === 'welt' ? !this.met.has(key) : true) by(t, { name: `portal ${key}${a.id === 'welt' ? '' : this.steps}`, run: () => { this.met.add(key); this.log.push(`> ${to}`); this.go(t.x, t.y, 1, 1.5); this.wait(0.2); } });
      }
    }
    a.rooms.forEach((r, n) => {
      if (a.id === 'welt') return;
      const inside = (x: number, y: number) => a.room(x, y) === n && x > r.x0 && x < r.x1 - 1 && y > r.y0 && y < r.y1 - 1, mine = a.things.filter((t) => t.room === n && !t.gone), id = `${a.id}/${r.key}`;
      if (r.def?.solve && !w.solved(n)) {
        if (r.def.solve === 'clear') out.push((x, y) => (inside(x, y) ? { name: `fight ${id}`, run: () => { if (!this.fight()) this.log.push(`fight goes on in ${id}`); this.wait(0.2); } } : null));
        if (r.def.solve === 'plates') out.push((x, y) => (inside(x, y) ? { name: `plates ${id}`, run: () => void this.plates() } : null));
        if (r.def.solve === 'targets' && i.ahorn) for (const t of mine) if (t.k === 'target' && !t.on) out.push((x, y) => (a.room(x, y) === n && this.sees(x * T + 8, y * T + 8, t, 95) ? { name: `target ${t.id}`, run: () => { this.face(t.x, t.y); this.use('ahorn'); this.wait(1.4); } } : null));
        if (r.def.solve === 'torches' && i.glut) for (const t of mine) if (t.k === 'torch' && !t.on) out.push((x, y) => (a.room(x, y) === n && this.sees(x * T + 8, y * T + 8, t, 54) ? { name: `torch ${t.id}`, run: () => { this.face(t.x, t.y); this.use('glut'); this.wait(0.5); } } : null));
      }
      if (!flag(s, `seen:${a.id}:${r.key}`)) out.push((x, y) => (inside(x, y) ? { name: `look ${id}`, run: () => {} } : null));
    });
    return (x: number, y: number, f: boolean) => { for (const g of out) { const r = g(x, y, f); if (r && !((this.failed.get(r.name) ?? 0) > 3)) return r; } return null; };
  }
  /** Changes whenever old places are worth another visit. */
  private chapter() { const i = this.s.items; return `${+i.nadel}${+i.ahorn}${+i.nuss}${+i.ranke}${+i.glut}${['boss:d1', 'boss:d2', 'boss:d3', 'boss:d4', 'boss:d5', 'ende', 'ranke', 'schirm', 'post', 'post:meister', 'post:buddel', 'post:frosch', 'post:uhu'].map((d) => flag(this.s, d)).join('')}`; }

  /** Every tile that can be reached from here right now. */
  reach() { const out = new Set<string>(); this.find((x, y) => { out.add(`${x},${y}`); return null; }); return out; }

  /** Like the game does when the hearts run out: Mirle wakes up at the entrance and tries again. */
  naps = 0;
  private nap() {
    if (this.h.act !== 'dead') return false;
    const { w } = this, id = w.area.id; this.naps++; this.log.push(`nap in ${id}`);
    w.wakeUp(); w.enter(...(id === 'welt' || id === 'innen' ? ['innen', { link: 'innen:o' }] as const : [id, { link: id }] as const)); w.events = [];
    return true;
  }

  /** Does one thing. Returns false when nothing is left. */
  act(): boolean {
    this.ready();
    if (this.nap()) return true;
    const plan = this.find(this.errands(0)) ?? this.find(this.errands(1)) ?? this.find(this.errands(2));
    if (!plan) return false;
    const { goal, path } = plan, state = JSON.stringify([this.s.flags, this.s.items, this.s.keys, this.s.big, this.s.moos]);
    this.moved = false;
    const there = this.follow(path);
    if (this.nap()) return true;
    if (this.moved) return true;
    if (there) goal.run();
    this.ready();
    if (this.nap()) return true;
    if (goal.name.startsWith('portal') || goal.name.startsWith('talk')) { if (!there) { this.failed.set(goal.name, (this.failed.get(goal.name) ?? 0) + 1); this.log.push(`lost the way to ${goal.name} at ${this.tx()},${this.ty()} (${this.s.hp})`); } return true; }
    if (JSON.stringify([this.s.flags, this.s.items, this.s.keys, this.s.big, this.s.moos]) === state) { const n = (this.failed.get(goal.name) ?? 0) + 1; this.failed.set(goal.name, n); if (n > 3) this.log.push(`GAVE UP ${goal.name} (${there ? 'no effect' : `stuck at ${this.tx()},${this.ty()}`})`); }
    return true;
  }
}
