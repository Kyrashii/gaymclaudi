import { DX, DY, Track, isAnimal, isHome, type Level } from '../sim/regeln';
import { solve } from '../sim/loeser';
import { Rng } from '../../../kit/math';
export { Rng };

/** What a level is made of, and how hard it should be (log2 of dead ends per solution). */
export interface Recipe { name: string; w: number; h: number; seats: number; things: string; free: number; hard: number; steam?: number; stack?: boolean; len?: number }
export interface Found extends Level { score: number; hard: number; count: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Nine stretches of fifteen. */
export function recipes(): Recipe[] {
  const out: Recipe[] = [], pick = <T,>(list: T[], i: number) => list[Math.min(list.length - 1, i)];
  for (let world = 0; world < 9; world++) for (let i = 0; i < 15; i++) {
    const t = i / 14, big = Math.min(1, t * 0.8 + world * 0.09);
    const w = world === 0 && i < 4 ? 5 : big < 0.45 ? 6 : 7, h = world === 0 && i < 4 ? pick([5, 5, 6, 6], i) : Math.round(lerp(6, 9, big));
    let seats = 1 + (i % 3 === 1 && i > 3 ? 1 : 0), folk = '', extra = '', steam = 0, stack = false;
    const kinds = 'abcdef'.slice(0, 3 + Math.min(3, world)), n = i < 2 ? 1 : i < 5 ? 2 : i < 10 ? 3 : 4, roll = new Rng(world * 100 + i);
    const names = roll.shuffle([...kinds]);
    for (let j = 0; j < n; j++) { const k = i > 6 && j > 0 && roll.chance(0.3) ? folk[0] : names[j % names.length]; folk += k; }
    if (world === 0) { if (i >= 5) extra += i >= 9 ? 'ww' : 'w'; if (i >= 5) seats = i % 2 ? 1 : 0; if (!seats && !extra) seats = 1; }
    if (world > 0 && i % 4 >= 2) { extra += 'w'; if (i % 4 === 3) { extra += 'w'; seats = 0; } }
    if (world === 1) extra += '+'.repeat(i < 3 ? 1 : i < 8 ? 2 : 3);
    if (world === 2) extra += i < 7 ? '11' : '1122';
    if (world === 3) extra += '~'.repeat(i < 3 ? 3 : i < 8 ? 6 : 9);
    if (world === 4) extra += i < 2 ? 'xu' : i < 6 ? 'xuuo' : i < 10 ? 'xxuuoo' : 'xxxuuoo';
    if (world === 5) { extra += 'T'.repeat(i < 5 ? 1 : i < 10 ? 2 : 3); steam = i < 5 ? 9 : i % 2 ? 7 : 8; }
    if (world === 6) { folk = 'g' + folk.slice(0, Math.max(1, n - 1)); seats = Math.max(seats, i % 2); if (!seats && !extra.includes('w')) seats = 1; if (i > 8) extra += '++'; }
    if (world === 7) { stack = true; seats = 2 + (i > 6 && i % 2 ? 1 : 0); extra = i % 4 >= 2 ? 'w' : ''; if (folk.length < 3) folk = names.slice(0, 3).join(''); extra += pick(['', '', '+', '11', '~~~~', 'xuo', '++', '11', 'xuuo', '++', '1122', '~~~~~', 'xuo+', '11++', '1122+'], i); }
    if (world === 8) { seats = i % 3 === 2 ? 2 : 1; extra = '='.repeat(i < 2 ? 2 : i < 7 ? 4 : 3) + '^'.repeat(i < 7 ? 0 : i < 10 ? 2 : 3) + (i % 4 === 3 ? 'w' : '') + pick(['', '', '', '', '+', '', '11', '', '', '+', '11', '++', 'xuo', '11+', '++'], i); }
    const homes = [...new Set(folk)].map((k) => k.toUpperCase()).join('');
    out.push({ name: `${world + 1}-${i + 1}`, w, h, seats, things: folk + homes + extra + '*', free: Math.round(lerp(15, 34, Math.min(1, t * 0.85 + world * 0.05))), hard: lerp(world ? 4 : 1.5, 12.5, t ** 0.8), steam: steam || undefined, stack: stack || undefined, len: Math.round(lerp(world ? 11 : 6, 27, t)) });
  }
  return out;
}
/** A mixed bag for the journey of the day. */
export function daily(n: number): Recipe[] {
  const all = recipes().slice(0, 120).filter((r) => { const i = Number(r.name.split('-')[1]); return i >= 5 && i <= 13; });
  return Array.from({ length: n }, (_, d) => { const r = all[(d * 31) % all.length]; return { ...r, name: `t${d}`, hard: r.hard - 1 }; });
}

/** A first board around a random walk, so that most of them can be solved at all. */
function lay(r: Recipe, rng: Rng, border: (c: number) => boolean): string[] | null {
  const N = r.w * r.h, cells: string[] = Array(N).fill(''), step = (c: number, d: number) => { const x = (c % r.w) + DX[d], y = ((c / r.w) | 0) + DY[d]; return x < 0 || y < 0 || x >= r.w || y >= r.h ? -1 : y * r.w + x; };
  const edge = [...cells.keys()].filter(border), S = rng.pick(edge), path = [S], ways = [-1]; cells[S] = 'S';
  let cross = [...r.things].filter((c) => c === '+').length; const holes = [...new Set([...r.things].filter((c) => '12'.includes(c)))], goal = Math.round(r.len! * rng.range(0.75, 1.1));
  for (let c = S, d = -1, guard = 0; ; ) {
    if (guard++ > 90) return null;
    if (path.length >= goal * 0.8 && border(c) && c !== S && cells[c] === 'p' && path[path.length - 1] === c) { cells[c] = 'Z'; break; }
    if (holes.length && path.length > 3 && cells[c] === 'p' && rng.chance(0.25)) { const far = [...cells.keys()].filter((q) => !cells[q] && step(q, d) >= 0 && !cells[step(q, d)]); if (far.length) { const q = rng.pick(far), t = holes.pop()!; cells[c] = t; cells[q] = t; c = step(q, d); cells[c] = 'p'; path.push(q, c); ways.push(d, d); continue; } }
    const opts = [0, 1, 2, 3].filter((e) => (e + 2) % 4 !== d && step(c, e) >= 0).flatMap((e) => { const n = step(c, e); if (!cells[n]) return [{ e, n, over: false }]; const i = path.indexOf(n); return cross && cells[n] === 'p' && i > 0 && ways[i] % 2 !== e % 2 && ways[i + 1] === ways[i] && step(n, e) >= 0 && !cells[step(n, e)] ? [{ e, n, over: true }, { e, n, over: true }] : []; });
    if (!opts.length) return null;
    const o = rng.pick(opts);
    if (o.over) { cells[o.n] = '+'; cross--; c = step(o.n, o.e); path.push(o.n, c); ways.push(o.e, o.e); } else { c = o.n; path.push(c); ways.push(o.e); }
    d = o.e; cells[c] = 'p';
  }
  // Things on the track, in an order that works.
  const spots = path.flatMap((c, i) => (cells[c] === 'p' ? [i] : [])), take = (f: (i: number) => boolean) => { const l = spots.filter(f); if (!l.length) return -1; const i = rng.pick(l); spots.splice(spots.indexOf(i), 1); return i; };
  const put = (i: number, ch: string) => { if (i < 0) return false; cells[path[i]] = ch; return true; }, levers: number[] = [], flips = (i: number) => levers.filter((l) => l < i).length % 2, n = path.length;
  for (const ch of r.things) if (ch === 'x') { const i = take(() => true); if (!put(i, ch)) return null; levers.push(i); }
  for (const ch of r.things) {
    if (ch === 'w' && !put(take((i) => i < n * 0.5), ch)) return null;
    if (ch === 'u' && !put(take((i) => flips(i) === 1), ch)) return null;
    if (ch === 'o' && !put(take((i) => flips(i) === 0), ch)) return null;
    if (ch === '~') put(take((i) => ways[i + 1] === ways[i]), ch);
  }
  const spare: string[] = holes.flatMap((t) => [t, t]).concat(Array(cross).fill('+'));
  const beside = (i: number) => [0, 1, 2, 3].map((d) => step(path[i], d)).filter((c) => c >= 0 && !cells[c]), last = new Map<string, number>();
  for (const ch of r.things) if (isAnimal(ch)) { const l = path.flatMap((_, i) => (i > 0 && i < n * 0.7 ? beside(i).map((c) => ({ i, c })) : [])); if (!l.length) return null; const p = rng.pick(l); cells[p.c] = ch; last.set(ch, Math.max(last.get(ch) ?? 0, p.i)); }
  for (const ch of r.things) if (isHome(ch) || ch === 'T') { const from = isHome(ch) ? last.get(ch.toLowerCase())! : 2, l = path.flatMap((_, i) => (i > from && i < n - 1 ? beside(i).map((c) => ({ i, c })) : [])); if (!l.length) return null; cells[rng.pick(l).c] = ch; }
  // Clouds and rainbows lie where the walk meets them with the right load.
  if (/[=^]/.test(r.things)) {
    const map = cells.map((c) => (c === 'p' ? '.' : c || '#')).join(''), t = new Track({ w: r.w, h: r.h, map, seats: r.seats, par: 0, sol: '', gold: '' }), load = [''];
    for (let i = 1; i < n; i++) { load.push(t.bears('=') ? '=' : t.bears('^') ? '^' : ''); if (!t.tip.jump || t.tip.cell !== path[i]) { if (!t.push(ways[i])) return null; } }
    for (const ch of r.things) if ((ch === '=' || ch === '^') && !put(take((i) => i > 1 && load[i] === ch), ch)) return null;
  }
  if (!put(take(() => true), '*')) return null;
  const rest = rng.shuffle([...cells.keys()].filter((c) => !cells[c])); for (const ch of spare) { const c = rest.pop(); if (c !== undefined) cells[c] = ch; }
  let free = r.free - cells.filter((c) => c && !isAnimal(c) && !isHome(c) && c !== 'T').length;
  for (const c of rest) cells[c] = free-- > 0 ? '.' : '#';
  return cells.map((c) => (c === 'p' ? '.' : c));
}

export function attempt(r: Recipe, rng: Rng, until: number): Found | null {
  const N = r.w * r.h, border = (c: number) => { const x = c % r.w, y = (c / r.w) | 0; return x === 0 || y === 0 || x === r.w - 1 || y === r.h - 1; };
  const cells = lay(r, rng, border);
  if (!cells) return null;
  const near = (c: number, f: (ch: string) => boolean) => { const x = c % r.w, y = (c / r.w) | 0; for (let d = 0; d < 4; d++) { const u = x + DX[d], v = y + DY[d]; if (u >= 0 && v >= 0 && u < r.w && v < r.h && f(cells[v * r.w + u])) return true; } return false; };
  const fine = () => {
    const s = cells.indexOf('S'), z = cells.indexOf('Z');
    if (!border(s) || !border(z) || near(s, (c) => isAnimal(c) || c === 'Z' || c === 'x' || c === '1' || c === '2') || near(z, (c) => isAnimal(c) || isHome(c))) return false;
    for (let i = 0; i < N; i++) { if ((cells[i] === '1' || cells[i] === '2') && near(i, (c) => c === cells[i])) return false; if (cells[i] === '+' && border(i)) return false; if (isAnimal(cells[i]) && near(i, (c) => c === cells[i].toUpperCase())) return false; }
    return true;
  };
  const rate = (): Found | null => {
    if (!fine()) return null;
    const l = { w: r.w, h: r.h, map: cells.join(''), seats: r.seats, steam: r.steam, stack: r.stack }, s = solve(l, 5e4);
    if (!s.count || (s.whole && !s.gold)) return null;
    const hard = Math.log2(s.nodes / s.count), specials = new Set<number>(); let x = l.map.indexOf('S');
    // Which special cells does the shortest way really use?
    for (const m of s.sol) { x += [1, r.w, -1, -r.w]['rdlu'.indexOf(m)]; if ('w+12~xuo=^'.includes(l.map[x])) specials.add(x); const ch = l.map[x]; if (ch === '1' || ch === '2') { const a = l.map.indexOf(ch); x = a === x ? l.map.indexOf(ch, x + 1) : a; } }
    const total = [...r.things].filter((c) => 'w+12~xuo=^'.includes(c)).length, use = total ? specials.size / total : 1;
    const score = -Math.abs(hard - r.hard) * 1.2 + Math.min(s.par, r.len! * 1.15) * 0.16 + use * 3 + (s.gold.length > s.sol.length ? 2.6 : s.gold !== s.sol ? 1.2 : 0) - Math.max(0, Math.log2(s.count) - 3.5) * 0.5 - (s.whole ? 0 : 12);
    return { w: r.w, h: r.h, map: l.map, seats: r.seats, steam: r.steam, stack: r.stack, par: s.par, sol: s.sol, gold: s.gold, score, hard, count: s.count };
  };
  let now: Found | null = rate(), best: Found | null = null, heat = 1.6;
  if (!now) return null;
  for (let i = 0; i < 2500 && Date.now() < until; i++) {
    const a = rng.int(0, N - 1), b = rng.int(0, N - 1);
    if (cells[a] === cells[b]) continue;
    [cells[a], cells[b]] = [cells[b], cells[a]];
    const next = rate();
    if ((!now && !next) || (next && (!now || next.score >= now.score || rng.next() < Math.exp((next.score - now.score) / heat)))) { if (next) { now = next; if (!best || now.score > best.score) best = now; } }
    else [cells[a], cells[b]] = [cells[b], cells[a]];
    heat = Math.max(0.12, heat * 0.997);
    if (!now) return null;
  }
  return best && best.score > -6 && best.gold ? best : null;
}
