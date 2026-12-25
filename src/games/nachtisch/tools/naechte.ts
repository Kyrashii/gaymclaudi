// node --experimental-transform-types src/games/nachtisch/tools/naechte.ts
// Draws random flats for the night shift, keeps those that can be cleared unseen but not blindly,
// and writes data/naechte.json. Only add to the list: daily nights point at it by number.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { GuardDef, Kind, LevelDef } from '../sim/level.ts';
import { solve, BEAT } from '../sim/solver.ts';
import { World } from '../sim/world.ts';
import { Rng } from '../../../kit/math.ts';

const PER = 24, TIERS = 5;
const LOOT = [['keks', 'kaese', 'erdbeere', 'brezel', 'wurst', 'nuss', 'pfannkuchen'], ['popcorn', 'donut', 'gummi', 'pizza', 'keks', 'nuss'], ['zitrone', 'krabbe', 'sushi', 'banane', 'keks'], ['lolli', 'schoko', 'eis', 'muffin', 'gummi'], ['kirsche', 'pilz', 'honig', 'erdbeere', 'nuss'], ['macaron', 'croissant', 'torte', 'kaese', 'schoko']];
const CAST: Kind[][] = [['katze', 'katze', 'dackel'], ['robo', 'robo', 'katze'], ['papagei', 'katze', 'robo'], ['dackel', 'katze', 'robo'], ['eule', 'zwerg', 'katze', 'dackel'], ['geist', 'katze', 'robo', 'dackel']];

function draw(rng: Rng, tier: number): LevelDef | null {
  const floor = rng.int(0, 5), w = rng.int(12, 13 + Math.min(3, tier)), rooms = tier < 2 ? 2 : 3, h0 = rng.int(6, 8), g: string[][] = [], guards: GuardDef[] = [], cast = CAST[floor];
  const row = (s: string) => g.push([...s]), wall = '#'.repeat(w), bands: [number, number][] = [];
  row(wall);
  for (let r = 0; r < rooms; r++) {
    const h = r ? rng.int(6, 8) : h0, y0 = g.length, base = floor === 1 && rng.chance(0.3) || floor === 2 && rng.chance(0.3) ? ':' : '.';
    for (let y = 0; y < h; y++) row(`#${base.repeat(w - 2)}#`);
    bands.push([y0, y0 + h - 1]);
    if (r < rooms - 1) { const s = [...wall], a = rng.int(2, 4), b = rng.int(w - 5, w - 3); s[a] = '.'; if (rng.chance(0.6)) s[a + 1] = '.'; s[b] = rng.chance(0.2) ? '!' : '.'; g.push(s); }
  }
  row(wall);
  const H = g.length, at = (x: number, y: number) => g[y]?.[x] ?? '#', free = (x: number, y: number) => '.:,'.includes(at(x, y));
  // Nothing in front of a door.
  const keep = new Set<string>(); for (let y = 1; y < H - 1; y++) if (bands.every(([a, b]) => y < a || y > b)) for (let x = 0; x < w; x++) if (at(x, y) !== '#') for (const d of [-1, 1, -2, 2]) { keep.add(`${x},${y + d}`); if (Math.abs(d) === 1) { keep.add(`${x - 1},${y + d}`); keep.add(`${x + 1},${y + d}`); } }
  const hx = rng.int(2, 4); g[1][hx] = '@'; for (const [x, y] of [[hx, 2], [hx - 1, 1], [hx + 1, 1], [hx, 3]]) keep.add(`${x},${y}`);
  const put = (c: string, pw: number, ph: number, x: number, y: number, gap: number) => {
    for (let b = y - gap; b < y + ph + gap; b++) for (let a = x - gap; a < x + pw + gap; a++) { const inside = a >= x && a < x + pw && b >= y && b < y + ph; if (inside ? !free(a, b) || keep.has(`${a},${b}`) : at(a, b) !== '#' && !free(a, b)) return false; }
    for (let b = y; b < y + ph; b++) for (let a = x; a < x + pw; a++) g[b][a] = c;
    return true;
  };
  for (const [a, b] of bands) {
    for (let n = 0, k = 0; n < 40 && k < 2; n++) if (put('U', rng.int(2, 3), 2, rng.int(2, w - 5), rng.int(a + 1, b - 2), 1)) k++;
    for (let n = 0, k = 0; n < 40 && k < 2; n++) if (put(rng.pick(['T', 'T', 'L']), rng.int(1, 3), rng.int(1, 2), rng.int(2, w - 4), rng.int(a + 1, b - 1), 1)) k++;
    for (const x of [1, w - 2]) for (const y of [a, b]) if (rng.chance(0.6) && free(x, y) && !keep.has(`${x},${y}`)) g[y][x] = 'T';
    if (rng.chance(0.4)) { const x = rng.int(2, w - 6), y = rng.int(a, b - 2); for (let q = 0; q < 3; q++) for (let p = 0; p < 4; p++) if (at(x + p, y + q) === '.') g[y + q][x + p] = ','; }
  }
  if (rng.chance(0.35)) for (let n = 0, k = 0; n < 60 && k < 2; n++) { const [a, b] = bands[k ? bands.length - 1 : 0], x = rng.int(2, w - 3), y = rng.int(a + 1, b - 1); if (free(x, y) && !keep.has(`${x},${y}`)) { g[y][x] = 'O'; k++; } }
  if (g.flat().filter((c) => c === 'O').length === 1) return null;
  if (rng.chance(0.4)) { const [a, b] = rng.pick(bands), x = rng.int(2, w - 3), y = rng.int(a + 1, b - 1); if (free(x, y)) g[y][x] = floor === 3 ? '&' : '%'; }
  // Rounds: two to four points of a loop around a room.
  let letter = 97; const names: string[] = [];
  const many = [1, 2, 3, 3, 4][tier] + (rng.chance(0.3) ? 1 : 0);
  for (let n = 0; n < many; n++) {
    const k = n === 0 && tier === 0 ? cast[0] : rng.pick(cast), [a, b] = bands[tier < 1 ? 1 : n % bands.length], pts: string[] = [], still = k === 'papagei' || k === 'zwerg', asleep = !still && (k === 'katze' || k === 'dackel') && rng.chance(0.18);
    const want = still || asleep ? [[rng.int(3, w - 4), rng.int(a + 1, b - 1)]] : rng.pick([[[2, a + 1], [w - 3, a + 1], [w - 3, b - 1], [2, b - 1]], [[2, b - 1], [w - 3, a + 1]], [[w - 3, a + 1], [w - 3, b - 1], [3, b - 1]], [[2, a + 1], [w - 3, b - 1]]]);
    if (rng.chance(0.5)) want.reverse();
    for (const [x, y] of want) for (let t = 0; t < 12; t++) { const p = x + rng.int(-1, 1), q = y + rng.int(-1, 1); if (free(p, q)) { const c = String.fromCharCode(letter++); g[q][p] = c; pts.push(c + (rng.chance(0.2) ? '2' : '')); break; } }
    if (!pts.length || (!still && !asleep && pts.length < 2)) return null;
    guards.push({ k, r: pts.join(' '), ...(still ? { face: rng.pick(k === 'zwerg' ? ['NESW', 'SWNE', 'WSEN'] : ['WE', 'SW', 'SE', 'NE']) } : {}), ...(asleep ? { asleep } : {}) }); names.push(k);
  }
  const drop = (c: string, [a, b]: [number, number]) => { for (let t = 0; t < 60; t++) { const x = rng.int(1, w - 2), y = rng.int(a, b); if (free(x, y) && Math.hypot(x - hx, y - 1) > 4) { g[y][x] = c; return true; } } return false; };
  if (!drop('$', bands.at(-1)!)) return null;
  for (let n = 0; n < 3 + Math.min(3, tier); n++) if (!drop('*', bands[n % bands.length])) return null;
  const list = rng.shuffle([...LOOT[floor]]), dark = floor !== 4 && rng.chance(0.12);
  return { id: '', name: '', floor, order: [list.pop()!], loot: list, guards, ...(dark ? { dark } : {}), map: `\n${g.map((r) => r.join('')).join('\n')}` };
}
/** Somebody who sneaks straight to every treat without a look at the guards. */
function blind(def: LevelDef) {
  const w = new World(def), L = w.level;
  for (let r = 0; r < 14 && !w.cleared && w.time < 200; r++) {
    const from = w.index(w.hero.x, w.hero.y), back = new Map([[from, from]]), q = [from], loot = new Set(w.treats.filter((t) => t.state === 'da').map((t) => w.index(t.x, t.y))); if (!loot.size) loot.add(w.index(L.home.x, L.home.y));
    let hit = -1; for (let n = 0; n < q.length && hit < 0; n++) for (const s of [1, -1, L.w, -L.w]) { const j = q[n] + s; if (back.has(j) || w.blocks(L.tiles[j]) || 'OQ'.includes(L.tiles[j])) continue; back.set(j, q[n]); q.push(j); if (loot.has(j)) { hit = j; break; } }
    if (hit < 0) return null;
    const p: number[] = []; for (let i = hit; i !== from; i = back.get(i)!) p.unshift(i);
    for (const i of p) for (let s = 0; s < BEAT; s++) { const x = (i % L.w) * 16 + 8 - w.hero.x, y = Math.floor(i / L.w) * 16 + 8 - w.hero.y, d = Math.hypot(x, y); w.step(1 / 60, d > 0.6 ? { x: (x / d) * 0.5, y: (y / d) * 0.5 } : { x: 0, y: 0 }); }
  }
  return w.seen;
}

const share = process.argv[2];
if (!share) {
  const parts = await Promise.all([0, 1, 2, 3].map((n) => new Promise<string>((done) => { const c = spawn(process.execPath, ['--no-warnings', '--experimental-transform-types', import.meta.filename, String(n)]); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.pipe(process.stderr); c.on('close', () => done(out)); })));
  const all = parts.flatMap((p) => p.trim().split('\n').map((l) => JSON.parse(l))).sort((a, b) => a.tier - b.tier || a.n - b.n);
  writeFileSync(resolve(import.meta.dirname, '../data/naechte.json'), `[\n${all.map(({ n, ...l }) => JSON.stringify(l)).join(',\n')}\n]\n`);
  console.log(all.length, 'flats', [0, 1, 2, 3, 4].map((t) => all.filter((l) => l.tier === t).length).join(' '));
} else for (let i = 0; i < PER * TIERS; i++) {
  if (i % 4 !== Number(share)) continue;
  const tier = Math.floor(i / PER), rng = new Rng(9001 + i * 7919);
  for (let t = 0; t < 400; t++) {
    const def = draw(rng, tier); if (!def) continue;
    try { const b = blind(def); if (b === null || b < (tier ? 1 : 0)) continue; const r = solve(def, 1); if (!r.ok || r.time < 14 || r.tricks.length > 1) continue; console.log(JSON.stringify({ n: i, tier, time: Math.round(r.time), ...def })); break; } catch { /* a map without a way */ }
  }
}
