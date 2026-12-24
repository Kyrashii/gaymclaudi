import { DIRS, type Battle, type Unit } from './battle';
import type { SkillId } from './data';

/* How foes decide, and a player for the tests that thinks the same way. */

/** Steps from every tile to the nearest goal, walking like `u`. Others in the way cost a little extra. */
function field(b: Battle, u: Unit, goals: number[]): Float32Array {
  const { s } = b, d = new Float32Array(s.t.length).fill(1e6), open = [...goals], block = new Uint8Array(s.t.length);
  for (const w of s.units) if (w !== u) for (const i of b.cellsOf(w)) block[i] = w.size === 2 || w.side === 'ally' ? 9 : w.side === u.side ? 1 : 3;
  for (const g of goals) d[g] = 0;
  while (open.length) {
    let k = 0;
    for (let j = 1; j < open.length; j++) if (d[open[j]] < d[open[k]]) k = j;
    const at = open.splice(k, 1)[0];
    for (const n of b.neighbours(at)) {
      const goal = d[at] === 0;
      if (!goal && !b.canStep(u, n, at)) continue;
      if (goal && !u.fly && s.h[at] - s.h[n] > Math.max(u.jump, 1) && !b.solid(at)) continue;
      if (b.solid(n) && !u.fly) continue;
      const g = d[at] + b.enterCost(u, at) + block[n] + (s.t[n] === 'spitz' ? 2 : 0);
      if (g < d[n] - 1e-3) { if (!open.includes(n)) open.push(n); d[n] = g; }
    }
  }
  return d;
}

export interface Choice { at: number; id: SkillId; to: number; score: number }

/** Best thing to do from the tiles in reach. */
function options(b: Battle, u: Unit, tiles: Iterable<number>, extra: (at: number) => number, taunt?: Unit): Choice | null {
  const { s } = b;
  let best: Choice | null = null;
  const home = b.i(u.c, u.r), c0 = u.c, r0 = u.r;
  for (const at of tiles) {
    // The board has to see the unit where it would stand.
    u.c = at % s.cols; u.r = Math.floor(at / s.cols);
    const here = extra(at);
    for (const id of u.skills) {
      if (!b.ready(u, id)) continue;
      const k = b.skill(u, id);
      for (const to of b.targets(u, id, at)) {
        let score = 0, hits = 0;
        const end = k.extra === 'leap' || k.extra === 'through' ? to : at;
        for (const i of new Set(b.area(u, id, to, at))) {
          const w = b.unitAt(i);
          if (!w || (w === u && k.on !== 'friend') || (w.size === 2 && i !== b.nearest(at, w))) continue;
          const enemy = b.hostile(u, w);
          if (enemy) {
            if (k.mult) {
              const n = Math.max(0, b.damage(u, w, k, at) - w.shield), dead = n >= w.hp;
              score += Math.min(n, w.hp) + (dead ? 14 : 0) + (1 - w.hp / w.max) * 3 + (w.side === 'ally' ? (u.mode === 'ziel' ? 10 : 1) : 0) + (w.boss ? 3 : 0) + (w.kind === 'stecker' ? 25 : 0);
              if (taunt && w === taunt) score += 100;
              if (!dead && id === u.skills[0] && !w.boss && !w.fx.schlaf && b.dist(at, i) === 1) score -= w.atk * 0.2;
              hits++;
            }
            if (k.fx?.schlaf && !w.fx.schlaf) { score += w.boss ? 1 : 6 + w.atk * 0.5; hits++; }
            if (k.fx?.wurzel) score += 3;
            if (k.fx?.schwach) score += 3;
            if (k.fx?.spott) { score += u.hp > u.max * 0.6 ? 3 : -2; hits++; }
            if (k.push && !w.p.includes('stark')) {
              const dc = Math.sign((i % s.cols) - (at % s.cols)), dr = Math.sign(Math.floor(i / s.cols) - Math.floor(at / s.cols));
              if (!dc || !dr) for (let n = 1; n <= k.push; n++) {
                const c = (i % s.cols) + dc * n, r = Math.floor(i / s.cols) + dr * n;
                if (!b.inside(c, r)) { score += 4; break; }
                const t = s.t[b.i(c, r)];
                if (t === 'leer') { score += w.fly ? 0 : u.side === 'hero' ? 40 : 9; break; }
                if (t === 'spitz') { score += 5; break; }
                if (b.solid(b.i(c, r)) || b.unitAt(b.i(c, r))) { score += 4; break; }
              }
            }
          } else if (w.side !== 'ally') {
            if (k.heal) { const n = Math.min(w.max - w.hp, u.atk * k.heal); score += n * (w.hp < w.max * 0.45 ? 1.3 : 0.6); if (n > w.max * 0.2) hits++; }
            if (k.shield && !w.shield) { score += w.hp < w.max * 0.7 ? 9 : 5; hits++; }
            if (k.extra === 'again') { score += w.atk; hits++; }
            if (k.fx?.mut && !w.acted && !w.fx.mut) { score += 6; hits++; }
          }
        }
        if (!hits) continue;
        score += end === at ? here : extra(end);
        if (!best || score > best.score) best = { at, id, to, score };
      }
    }
  }
  u.c = c0; u.r = r0;
  if (best && best.at !== home && u.moved) return null;
  return best;
}

function go(b: Battle, u: Unit, at: number) { return at === b.i(u.c, u.r) || b.move(u, at); }
function toward(b: Battle, u: Unit, goals: number[], extra: (i: number) => number = () => 0) {
  if (!goals.length) return;
  const d = field(b, u, goals), reach = b.reach(u), here = b.i(u.c, u.r);
  let best = here, v = d[here] + extra(here);
  for (const i of reach.cost.keys()) { const e = d[i] + extra(i) + (b.s.t[i] === 'spitz' ? 1.5 : 0) + (b.s.t[i] === 'kissen' ? -0.3 : 0); if (e < v - 1e-3) { v = e; best = i; } }
  if (best !== here) b.move(u, best, reach);
}
const spots = (b: Battle, list: Unit[]) => list.flatMap((w) => b.cellsOf(w));

/* ----------------------------------------------------------------- foes */

export function think(b: Battle, u: Unit) {
  if (u.boss) boss(b, u); else plain(b, u);
}
function plain(b: Battle, u: Unit) {
  if (!u.skills.length) return;
  const { s } = b, reach = b.reach(u), taunt = u.fx.spott ? b.unit(u.taunt ?? -1) : undefined;
  if (u.mode === 'dieb') {
    if (u.loot) {
      const edge = Array.from({ length: s.cols }, (_, c) => c).filter((c) => !b.solid(c) && s.t[c] !== 'leer');
      if (edge.includes(b.i(u.c, u.r))) { b.slip(u); return; }
      toward(b, u, edge);
      return;
    }
    const loot = s.item.flatMap((x, i) => (x === 'batterie' || x === 'puzzle' ? [i] : []));
    if (loot.length && !taunt) { toward(b, u, loot); attack(b, u, [b.i(u.c, u.r)]); return; }
  }
  const tiles = u.mode === 'fest' ? [b.i(u.c, u.r)] : reach.cost.keys();
  const high = (i: number) => s.h[i] * 0.8 + (s.t[i] === 'kissen' ? 1 : 0) - (s.t[i] === 'spitz' && !u.fly ? 6 : 0) - (reach.cost.get(i) ?? 0) * 0.05 - (u.skills[0] === 'spitze' ? near(b, u, i) : 0) + b.rand(i + u.id * 31) * 0.6;
  const pick = options(b, u, tiles, high, taunt);
  if (pick) { if (u.mode === 'wache') u.mode = 'jagd'; go(b, u, pick.at); if (u.hp > 0) b.act(u, pick.id, pick.to); return; }
  if (u.mode === 'wache' || u.mode === 'fest') return;
  const allies = s.units.filter((w) => w.side === 'ally');
  toward(b, u, spots(b, taunt ? [taunt] : u.mode === 'ziel' && allies.length ? allies : [...b.heroes, ...allies]));
}
/** Archers like some distance. */
const near = (b: Battle, u: Unit, i: number) => b.heroes.reduce((n, h) => n + (b.dist(i, b.i(h.c, h.r)) < 2 ? 3 : 0), 0) * (u ? 1 : 0);
function attack(b: Battle, u: Unit, tiles: Iterable<number>, extra: (i: number) => number = () => 0) {
  const pick = options(b, u, tiles, extra, u.fx.spott ? b.unit(u.taunt ?? -1) : undefined);
  if (!pick) return false;
  go(b, u, pick.at);
  return u.hp > 0 && b.act(u, pick.id, pick.to);
}

/* --------------------------------------------------------------- bosses */

const square = (b: Battle, at: number, n = 1) => { const { cols, rows } = b.s, c = Math.min(cols - 1 - n, Math.max(n, at % cols)), r = Math.min(rows - 1 - n, Math.max(n, Math.floor(at / cols))), out: number[] = []; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) out.push(b.i(c + x, r + y)); return out; };
const around = (b: Battle, u: Unit, n: number) => { const mine = b.cellsOf(u); return b.s.t.flatMap((t, i) => (!mine.includes(i) && t !== 'wand' && t !== 'leer' && b.dist(i, b.nearest(i, u)) <= n ? [i] : [])); };

function boss(b: Battle, u: Unit) {
  const { s } = b, at = b.i(u.c, u.r), omen = s.omens.find((o) => o.by === u.id), weak = u.hp * 2 < u.max, hard = b.hard ? 1 : 0;
  if (u.n < 0) { u.n++; if (u.kind === 'sauger' && u.n === 0) b.plugIn(at); return; }
  const turn = u.n++;
  switch (u.kind) {
    case 'wecker': {
      if (omen) { b.strike(omen); if (b.foes.length < 5 + hard) b.summon(turn % 2 ? 'stift' : 'wollmaus', at, 1 + hard, 6); return; }
      const tiles = [...b.reach(u).cost.keys()];
      if (!attack(b, u, tiles)) toward(b, u, spots(b, b.heroes));
      if (turn % 3 === 1 || weak) b.announce({ cells: around(b, u, weak ? 3 : 2), mult: 1.3, atk: u.atk, push: 2, from: b.i(u.c, u.r), by: u.id, kind: 'klingel' });
      return;
    }
    case 'fussel': {
      if (omen) for (const o of s.omens.filter((q) => q.by === u.id)) b.strike(o);
      const prey = b.foes.find((w) => w.kind === 'wollmaus' && b.dist(b.nearest(b.i(w.c, w.r), u), b.i(w.c, w.r)) === 1);
      if (prey && u.hp < u.max * 0.85 && turn % 2) b.devour(u, prey);
      attack(b, u, [at]);
      if (turn % 2 === 0) {
        b.summon('wollmaus', at + s.cols * 2, weak ? 3 : 2, 7);
        const list = [...b.heroes].sort((x, y) => b.rand(x.id) - b.rand(y.id)).slice(0, weak ? 3 : 2);
        for (const h of list) b.announce({ cells: square(b, b.i(h.c, h.r)).filter((i) => !b.cellsOf(u).includes(i)), mult: 1.15, atk: u.atk, push: 0, from: b.i(h.c, h.r), by: u.id, kind: 'staub' });
      }
      return;
    }
    case 'krake': {
      if (omen) for (const o of s.omens.filter((q) => q.by === u.id)) b.strike(o);
      attack(b, u, [at]);
      if (turn % 2 === 0 || weak) {
        const lines: { cells: number[]; n: number; from: number }[] = [], count = (cells: number[]) => b.heroes.filter((h) => cells.includes(b.i(h.c, h.r))).length;
        for (let c = 0; c < s.cols; c++) { const cells = Array.from({ length: s.rows }, (_, r) => b.i(c, r)); lines.push({ cells, n: count(cells) + b.rand(c) * 0.5, from: b.i(c, u.r) }); }
        for (let r = u.r + 2; r < s.rows; r++) { const cells = Array.from({ length: s.cols }, (_, c) => b.i(c, r)); lines.push({ cells, n: count(cells) + b.rand(r + 40) * 0.5, from: b.i(u.c, r) }); }
        lines.sort((x, y) => y.n - x.n);
        for (const l of lines.slice(0, weak ? 3 : 2)) b.announce({ cells: l.cells.filter((i) => !b.cellsOf(u).includes(i) && s.t[i] !== 'wand'), mult: 1.25, atk: u.atk, push: 0, from: l.from, by: u.id, kind: 'arm' });
      } else b.summon('klammer', at + s.cols * 2, 1, 4 + hard);
      return;
    }
    case 'tacker': {
      if (omen) { b.charge(u, omen); return; }
      const tiles = [...b.reach(u).cost.keys()], line = (i: number) => b.heroes.some((h) => h.c === i % s.cols || h.r === Math.floor(i / s.cols)) ? 4 : 0;
      if (!attack(b, u, tiles, line)) toward(b, u, spots(b, b.heroes));
      let best: { cells: number[]; dir: number; n: number } | null = null;
      DIRS.forEach(([x, y], dir) => {
        const cells: number[] = [];
        for (let n = 1; n < 12; n++) { const c = u.c + x * n, r = u.r + y * n; if (!b.inside(c, r)) break; const i = b.i(c, r); if (b.solid(i) || s.t[i] === 'leer') break; cells.push(i); }
        const n = b.heroes.filter((h) => cells.includes(b.i(h.c, h.r))).length * 10 + cells.length;
        if (cells.length > 1 && (!best || n > best.n)) best = { cells, dir, n };
      });
      const run = best as { cells: number[]; dir: number } | null;
      if (run) {
        // From half his strength on he takes the lanes beside him along.
        const [x, y] = DIRS[run.dir], wide = weak ? run.cells.flatMap((i) => [[y, x], [-y, -x]].flatMap(([dx, dy]) => { const c = (i % s.cols) + dx, r = Math.floor(i / s.cols) + dy; return b.inside(c, r) && !b.solid(b.i(c, r)) && s.t[b.i(c, r)] !== 'leer' ? [b.i(c, r)] : []; })) : [];
        b.announce({ cells: [...wide, ...run.cells], mult: 1.45, atk: u.atk, push: 1, from: b.i(u.c, u.r), by: u.id, kind: 'sturm', dir: run.dir });
      }
      if (turn % 3 === 2) b.summon('stift', at, 1, 4 + hard);
      return;
    }
    case 'sauger': {
      if (omen) b.strike(omen);
      if (b.ended) return;
      attack(b, u, [at]);
      if (turn % 2 === 0) b.announce({ cells: around(b, u, weak ? 3 : 2), mult: 1.45, atk: u.atk, push: 0, from: at, by: u.id, kind: 'sog' });
      else b.summon(turn % 4 === 1 ? 'motte' : 'wollmaus', at + s.cols * 2, weak ? 2 : 1, 5 + hard);
      return;
    }
  }
}

/* ------------------------------------------------------- a decent player */

/** Where foes could hurt somebody next, as a rough sum. */
export function threat(b: Battle): Float32Array {
  const out = new Float32Array(b.s.t.length);
  for (const f of b.foes) {
    if (!f.skills.length || f.fx.schlaf) continue;
    for (const i of danger(b, f)) out[i] += Math.max(2, f.atk * 0.7);
  }
  for (const o of b.s.omens) for (const i of o.cells) out[i] += o.atk * o.mult * 1.2;
  return out;
}
/** Every tile one foe can hit in its next turn. */
export function danger(b: Battle, f: Unit): Set<number> {
  const out = new Set<number>(), k = b.skill(f, f.skills[0]), steps = f.fx.wurzel || f.fx.schlaf || f.mode === 'fest' ? 0 : f.move, [lo, hi] = k.range;
  for (const at of f.size === 2 ? b.cellsOf(f) : b.reach(f, steps).cost.keys()) {
    const top = hi + (hi > 1 && b.s.h[at] > 0 ? 1 : 0);
    for (let i = 0; i < b.s.t.length; i++) { const d = b.dist(at, i); if (d >= lo && d <= top && !(hi === 1 && Math.abs(b.s.h[i] - b.s.h[at]) > Math.max(1, f.jump) && !f.fly)) out.add(i); }
  }
  return out;
}

export function play(b: Battle) {
  const { s, m } = b, g = m.goal;
  for (let guard = 0; guard < 30 && s.phase === 'hero'; guard++) {
    const list = b.heroes.filter((u) => !u.acted);
    if (!list.length) return;
    const risk = threat(b), tiles = (t: string) => s.t.flatMap((x, i) => (x === t ? [i] : []));
    let best: { u: Unit; pick: Choice } | null = null;
    const rail = g.t === 'zug' ? new Set(m.track!.slice(s.step, s.step + 6).map(([c, r]) => b.i(c, r))) : null;
    const care = (u: Unit) => { const frail = 0.1 + 0.55 * (1 - u.hp / u.max); return (i: number) => -Math.min(risk[i], u.hp * 1.5) * frail + s.h[i] * 1.2 + (s.t[i] === 'kissen' ? 1.5 : 0) - (s.t[i] === 'spitz' ? 6 : 0) - (rail?.has(i) ? 30 : 0); };
    const goals = (): number[] => {
      if (s.captive) return b.neighbours(s.captive.at).filter((i) => !b.solid(i));
      if (g.t === 'ausgang') return tiles('ziel').filter((i) => !b.unitAt(i));
      if (g.t === 'schalter') return tiles('schalter').filter((i) => !b.unitAt(i));
      if (g.t === 'sammeln') return s.item.flatMap((x, i) => (x === g.item ? [i] : [])).concat(b.foes.filter((f) => f.loot).map((f) => b.i(f.c, f.r)));
      return [];
    };
    const urgent = goals(), held = (u: Unit) => (g.t === 'schalter' && s.t[b.i(u.c, u.r)] === 'schalter') || (g.t === 'ausgang' && s.t[b.i(u.c, u.r)] === 'ziel');
    for (const u of list) {
      const pull = urgent.length && !held(u) ? field(b, u, urgent) : null, safe = care(u);
      const reach = held(u) ? [b.i(u.c, u.r)] : u.moved ? [b.i(u.c, u.r)] : [...b.reach(u).cost.keys()];
      const pick = options(b, u, reach, (i) => safe(i) - (pull ? Math.min(40, pull[i]) * 1.6 : 0) + (pull && pull[i] === 0 ? 25 : 0));
      if (pick && (pull ? pick.score > -40 : pick.score > 0) && (!best || pick.score > best.pick.score)) best = { u, pick };
    }
    if (best) { const { u, pick } = best; if (go(b, u, pick.at) && u.hp > 0 && s.phase === 'hero' && !b.act(u, pick.id, pick.to)) b.rest(u); continue; }
    const u = list[0], safe = care(u), plug = b.foes.filter((f) => f.kind === 'stecker');
    if (!u.moved && !held(u)) {
      if (urgent.length) toward(b, u, urgent, (i) => -safe(i) * 0.12);
      else if (g.t === 'halten' || g.t === 'zug') { const a = s.units.filter((w) => w.side === 'ally'); toward(b, u, spots(b, a), (i) => -safe(i) * 0.2); }
      else toward(b, u, spots(b, plug.length ? plug : b.foes), (i) => -safe(i) * 0.35);
    }
    b.rest(u);
  }
}
