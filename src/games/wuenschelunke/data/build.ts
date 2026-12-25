import { hash2 } from '@kit/math';
import { CH, CW, type RoomDef, type Zone } from '../sim/room';

/**
 * Rooms are written as a few drawing orders instead of whole text pictures:
 *   D l0 r1 u0 d1     doors: side, and which square along that side
 *   f 12:8 10:4       floor: first solid row, for how many columns (the last one goes on)
 *   c 2:8 3:4         ceiling: how many solid rows
 *   b x y w h #       a block of one kind of tile
 *   p x y ..ab        marks from left to right; a blank leaves things as they are
 * Doors are three tiles high with the floor in row 12 of their square, or four wide with planks below.
 */
export function draw(id: string, zone: Zone, cx: number, cy: number, cw: number, ch: number, text: string, more: Partial<RoomDef> = {}): RoomDef {
  const W = cw * CW, H = ch * CH, g = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const lines = text.split(/[\n;]/).map((l) => l.replace(/^\s+/, '')).filter(Boolean), nums = (s: string) => s.trim().split(/\s+/);
  const profile = (s: string) => { const out: number[] = []; for (const p of nums(s)) { const [v, n] = p.split(':').map(Number); for (let i = 0; i < (n || 1); i++) out.push(v); } while (out.length < W) out.push(out[out.length - 1]); return out; };
  const doors: [string, number][] = [];
  let floor = Array<number>(W).fill(H - 2), ceil = Array.from({ length: W }, () => 2);
  for (const l of lines) { if (l[0] === 'f') floor = profile(l.slice(2)); if (l[0] === 'c') ceil = profile(l.slice(2)); if (l[0] === 'D') for (const d of nums(l.slice(2))) doors.push([d[0], Number(d.slice(1))]); }
  const seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973;
  for (let x = 0; x < W; x++) {
    // Ceilings hang a little uneven, so that no cave looks ruled.
    const top = Math.max(1, ceil[x] + (hash2(Math.floor(x / 3), seed, 1) < 0.3 ? 1 : 0) - (hash2(Math.floor(x / 4), seed, 2) < 0.3 ? 1 : 0));
    for (let y = 0; y < H; y++) if (y < top || y >= floor[x] || x === 0 || x === W - 1) g[y][x] = '#';
  }
  const orders = (kind: string) => lines.filter((l) => l[0] === kind);
  for (const l of orders('b')) { const [x, y, w, h, c = '#'] = nums(l.slice(2)); for (let j = +y; j < +y + +h; j++) for (let i = +x; i < +x + +w; i++) { if (!g[j]?.[i]) throw new Error(`${id}: block outside: ${l}`); g[j][i] = c; } }
  for (const [side, n] of doors) {
    if (side === 'l' || side === 'r') { const x = side === 'l' ? 0 : W - 1; for (let i = 9; i < 12; i++) if (g[n * CH + i][x] !== '~') g[n * CH + i][x] = g[n * CH + i][side === 'l' ? 1 : W - 2] === '~' ? '~' : '.'; }
    else for (let i = 6; i < 10; i++) { const x = n * CW + i; if (side === 'u') { for (let y = 0; y < 4; y++) if (g[y][x] === '#') g[y][x] = '.'; } else { g[H - 2][x] = '='; g[H - 1][x] = '.'; } }
  }
  for (const l of orders('p')) { const m = /^p (\d+) (\d+) (.*)$/.exec(l); if (!m) throw new Error(`${id}: ${l}`); [...m[3]].forEach((c, i) => { if (c !== ' ') { if (g[+m[2]]?.[+m[1] + i] === undefined) throw new Error(`${id}: mark outside: ${l}`); g[+m[2]][+m[1] + i] = c; } }); }
  // High rooms get bulges in their side walls for the same reason.
  if (ch > 1) for (const [x, side] of [[1, 'l'], [W - 2, 'r']] as const) for (let y = 3; y < H - 3; y++) {
    if (hash2(Math.floor(y / 4), seed, x) > 0.4 || doors.some(([s, n]) => s === side && y > n * CH + 6 && y < n * CH + 14)) continue;
    if ([-1, 0, 1].every((k) => g[y + k][x] === '.' || g[y + k][x] === '#') && g[y][x === 1 ? 2 : W - 3] === '.') g[y][x] = '#';
  }
  return { id, zone, at: [cx, cy, cw, ch], rows: g.map((r) => r.join('')), ...more };
}
