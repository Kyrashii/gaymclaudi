import { DIRS, DX, DY, SKUNK, isAnimal, isHome, isTrack, kindOf, type Level } from './regeln';

export interface Result {
  par: number; sol: string;
  /** Best track that also brings the stamp. */
  gold: string;
  /** How many different tracks work (stops counting at `cap`), and how much of the tree was searched. */
  count: number; nodes: number;
  /** false when the search gave up. */
  whole: boolean;
}
/** Walks every possible track. A second implementation of the rules on purpose: the test plays its answers with `Track`. */
export function solve(l: Pick<Level, 'w' | 'h' | 'map' | 'seats' | 'steam' | 'stack'>, limit = 4e5, cap = 1e9): Result {
  const { w, h, map } = l, N = w * h, S = map.indexOf('S'), Z = map.indexOf('Z'), nb = new Int8Array(N * 4).fill(-1);
  for (let c = 0; c < N; c++) for (let d = 0; d < 4; d++) { const x = (c % w) + DX[d], y = ((c / w) | 0) + DY[d]; if (x >= 0 && y >= 0 && x < w && y < h) nb[c * 4 + d] = y * w + x; }
  const can = Uint8Array.from(map, (ch) => +isTrack(ch)), used = new Uint8Array(N), axis = new Int8Array(N), mate = new Int8Array(N).fill(-1);
  for (const t of '12') { const a = map.indexOf(t); if (a >= 0) { const b = map.indexOf(t, a + 1); mate[a] = b; mate[b] = a; } }
  const people = [...map].flatMap((ch, i) => (isAnimal(ch) ? [i] : [])), kinds = people.map((c) => kindOf(map[c])), P = people.length;
  const homeCells: number[][] = Array.from({ length: 7 }, () => []);
  [...map].forEach((ch, i) => { if (isHome(ch)) homeCells[kindOf(ch)].push(i); });
  const who = new Int8Array(N).fill(-1); people.forEach((c, i) => { who[c] = i; });
  const homes = Int8Array.from(map, (ch) => (isHome(ch) ? kindOf(ch) : -1));
  const star = map.indexOf('*'), hasRaft = /[uo]/.test(map);
  let nodes = 0, count = 0, par = 1e9, sol = '', gold = '', goldLen = 1e9, whole = true;
  const path: number[] = [], seen = new Int32Array(N), queue = new Int16Array(N * 2); let mark = 0;

  /** Can the tip still get next to everything it needs? Rafts count as open, crossings as free. */
  const hope = (c: number, gone: number, home: number) => {
    mark++; let qh = 0, qt = 0; queue[qt++] = c; seen[c] = mark;
    while (qh < qt) { const q = queue[qh++]; if (q === Z) continue; const m = mate[q]; if (m >= 0 && seen[m] !== mark && !used[m]) { seen[m] = mark; queue[qt++] = m; } for (let d = 0; d < 4; d++) { const n = nb[q * 4 + d]; if (n >= 0 && seen[n] !== mark && can[n] && (!used[n] || (map[n] === '+' && used[n] < 2)) && n !== S) { seen[n] = mark; queue[qt++] = n; } } }
    if (seen[Z] !== mark) return false;
    const touch = (cell: number) => { for (let d = 0; d < 4; d++) { const n = nb[cell * 4 + d]; if (n >= 0 && seen[n] === mark && n !== Z && mate[n] < 0) return true; } return false; };
    for (let i = 0; i < P; i++) { if (home >> i & 1) continue; if (!(gone >> i & 1) && !touch(people[i])) return false; if (!homeCells[kinds[i]].some(touch)) return false; }
    return true;
  };
  const go = (c: number, dir: number, riders: number[], gone: number, home: number, steam: number, flips: number, stamp: boolean, len: number) => {
    if (count >= cap) return;
    if (nodes++ > limit) { whole = false; return; }
    const here = map[c], straight = here === '~' || here === '+' || mate[c] >= 0;
    if (!hope(c, gone, home)) return;
    for (let d = 0; d < 4; d++) {
      if (dir >= 0 && (straight ? d !== dir : d === (dir + 2) % 4)) continue;
      const n = nb[c * 4 + d]; if (n < 0 || !can[n] || n === S) continue;
      const ch = map[n];
      if (used[n] && !(ch === '+' && used[n] < 2 && axis[n] !== d % 2)) continue;
      if (l.steam && steam < 1) continue;
      if (hasRaft && ((ch === 'o' && flips % 2 === 1) || (ch === 'u' && flips % 2 === 0))) continue;
      if ((ch === '=' && riders.some((x) => x >= 0)) || (ch === '^' && (!riders.length || riders.includes(-1)))) continue;
      if (ch === 'Z') { if (home !== (1 << P) - 1) continue; count++; path.push(d); if (len + 1 < par) { par = len + 1; sol = path.map((x) => DIRS[x]).join(''); } if (stamp && len + 1 < goldLen) { goldLen = len + 1; gold = path.map((x) => DIRS[x]).join(''); } path.pop(); continue; }
      const m = mate[n]; if (m >= 0 && used[m]) continue;
      const keep = axis[n]; used[n]++; if (used[n] === 1) axis[n] = d % 2; path.push(d);
      if (m >= 0) { used[m] = 1; go(m, d, riders, gone, home, steam - 1, flips, stamp, len + 1); used[m] = 0; }
      else {
        let r = riders, g = gone, hm = home, st = steam - 1; const own = () => { if (r === riders) r = riders.slice(); };
        if (ch === 'w' && used[n] === 1) { own(); r.push(-1); }
        for (let e = 0; e < 4; e++) { const q = nb[n * 4 + e]; if (q >= 0 && map[q] === 'T') st = l.steam!; }
        for (let again = true; again; ) {
          again = false;
          for (let e = 0; e < 4; e++) { const q = nb[n * 4 + e]; if (q < 0 || homes[q] < 0) continue; for (let i = r.length - 1; i >= 0; i--) { if (r[i] < 0) continue; if (kinds[r[i]] === homes[q]) { own(); hm |= 1 << r[i]; r[i] = -1; again = true; } else if (l.stack) break; } }
          for (let e = 0; e < 4; e++) {
            const q = nb[n * 4 + e]; if (q < 0) continue; const p = who[q]; if (p < 0 || g >> p & 1) continue;
            const free = r.indexOf(-1); if (free < 0) continue;
            let any = false, stink = false; for (const x of r) if (x >= 0) { any = true; if (kinds[x] === SKUNK) stink = true; }
            if (stink || (any && kinds[p] === SKUNK)) continue;
            own(); r[free] = p; g |= 1 << p; again = true;
          }
        }
        go(n, d, r, g, hm, st, flips + (ch === 'x' ? 1 : 0), stamp || n === star, len + 1);
      }
      path.pop(); used[n]--; axis[n] = keep;
    }
  };
  used[S] = 1;
  go(S, -1, Array(l.seats).fill(-1), 0, 0, l.steam ?? 0, 0, false, 0);
  return { par, sol, gold, count, nodes, whole };
}
