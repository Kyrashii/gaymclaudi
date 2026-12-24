import { hash2 } from '@kit/math';
import { mid, type Board } from '../sim/board';
import { COLS, ROWS, TILE } from '../sim/data';
import type { WorldId } from '../sim/maps';

/** The picture repeats every 512 pixels; the map sits in it with room for the largest screens around it. */
export const SIZE = 512;
export const WIDE = COLS * TILE, HIGH = ROWS * TILE;

type C = readonly [number, number, number];
const c = (h: string): C => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
interface Look { lawn: [C, C]; lawn2: [C, C]; wild: [C, C]; blade: C; dark: C; rim: C; edge: C; road: C[]; cloth: [C, C, C]; bloom: C[] }
const LOOK: Record<WorldId, Look> = {
  wiese: { lawn: [c('#9bd56c'), c('#90cc66')], lawn2: [c('#86c562'), c('#7cbc5e')], wild: [c('#6fb35b'), c('#64a858')], blade: c('#b4e480'), dark: c('#569a55'), rim: c('#5a9a50'), edge: c('#c99a5c'), road: [c('#f0d49a'), c('#e8c888'), c('#dcb877'), c('#fbe6b6')], cloth: [c('#ef7180'), c('#fff6ea'), c('#f7b0b0')], bloom: [c('#ffffff'), c('#ffd3e2'), c('#fff0a0')] },
  strand: { lawn: [c('#fbe5ae'), c('#f6dda0')], lawn2: [c('#f3d594'), c('#eecd8a')], wild: [c('#e8c583'), c('#dfba78')], blade: c('#fff2cb'), dark: c('#d6ac6c'), rim: c('#c99c63'), edge: c('#8a5a44'), road: [c('#c98f5e'), c('#bd8252'), c('#a86f46'), c('#dba873')], cloth: [c('#5fb6dc'), c('#fff8ea'), c('#a8daec')], bloom: [c('#ffb3a0'), c('#ffffff'), c('#f7a8c4')] },
  fest: { lawn: [c('#6a8f7e'), c('#618677')], lawn2: [c('#5b7f74'), c('#53766e')], wild: [c('#4a6a69'), c('#436165')], blade: c('#83a88e'), dark: c('#3c575e'), rim: c('#3f5560'), edge: c('#6a5f80'), road: [c('#a99bb8'), c('#9b8dad'), c('#887a9d'), c('#c0b3cc')], cloth: [c('#8a68c0'), c('#ffe6b0'), c('#c2a0dc')], bloom: [c('#ffe08a'), c('#e8b0e0'), c('#b8d8ff')] },
  stube: { lawn: [c('#f3d6b4'), c('#eecfab')], lawn2: [c('#dfb194'), c('#d9a98c')], wild: [c('#b58a76'), c('#ad826f')], blade: c('#fbe6cc'), dark: c('#a87860'), rim: c('#8f6354'), edge: c('#5f8f96'), road: [c('#9ccfca'), c('#8dc2be'), c('#76aeac'), c('#bfe6e0')], cloth: [c('#f0a04a'), c('#fff6ea'), c('#f8cd94')], bloom: [c('#fff8ec'), c('#fff8ec'), c('#ffe2c0')] },
  winter: { lawn: [c('#f4f9ff'), c('#eaf3fd')], lawn2: [c('#dfebfa'), c('#d6e4f6')], wild: [c('#cbdcf2'), c('#c0d3ec')], blade: c('#ffffff'), dark: c('#aec4e2'), rim: c('#a3b9da'), edge: c('#fffdf8'), road: [c('#c8875a'), c('#bd7b50'), c('#aa6a45'), c('#d99b6c')], cloth: [c('#d8566a'), c('#fff8f2'), c('#7fb894')], bloom: [c('#ffffff'), c('#ffc2d0'), c('#bfe4ff')] },
};
const WATER = [c('#4fb7c4'), c('#62c6cd'), c('#7ed6d6'), c('#e6fbf4')], ICE = [c('#b9e2f6'), c('#a4d5f0'), c('#dff4fd'), c('#ffffff')];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function noise(x: number, y: number, seed: number) {
  const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v);
  const h = (i: number, j: number) => hash2(a + i, b + j, seed);
  return (h(0, 0) * (1 - p) + h(1, 0) * p) * (1 - q) + (h(0, 1) * (1 - p) + h(1, 1) * p) * q;
}

/** `flip` swaps the axes, so a tall map lies down on wide screens. */
export function makeGround(board: Pick<Board, 'map' | 'cake' | 'at'>, flip: boolean, slim = 1): ImageData {
  const { map } = board, look = LOOK[map.world], img = new ImageData(SIZE, SIZE), d = img.data, seed = map.id.charCodeAt(1) + map.world.length * 10;
  const w0 = flip ? HIGH : WIDE, h0 = flip ? WIDE : HIGH, x0 = Math.floor((w0 - SIZE) / 2), y0 = Math.floor((h0 - SIZE) / 2);
  // Roads as line pieces; the first one reaches far outside the picture.
  const road: { ax: number; ay: number; bx: number; by: number; ice: boolean; belt: boolean }[] = [];
  for (const r of map.routes) r.at.forEach((p, i) => {
    const n = r.at[i + 1];
    if (!n || r.tunnel === i) return;
    let ax = mid(p[0]), ay = mid(p[1]); const bx = mid(n[0]), by = mid(n[1]);
    if (!i) { ax += Math.sign(ax - bx) * 160; ay += Math.sign(ay - by) * 160; }
    road.push({ ax, ay, bx, by, ice: !!r.ice?.includes(i), belt: !!r.belt?.includes(i) });
  });
  const water = map.water ?? [], { cake } = board;
  const put = (x: number, y: number, k: C) => { const i = ((((y % SIZE) + SIZE) % SIZE) * SIZE + (((x % SIZE) + SIZE) % SIZE)) * 4; d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = 255; };

  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const sx = x0 + i, sy = y0 + j, x = flip ? sy : sx, y = flip ? sx : sy, dither = BAYER[(sx & 3) + (sy & 3) * 4] / 16 - 0.47;
    const col = Math.floor(x / TILE), row = Math.floor(y / TILE), spot = board.at(col, row), n = noise(sx / 17, sy / 17, seed) * 0.6 + noise(sx / 6, sy / 6, seed + 3) * 0.4;
    let near = 99, ice = false, belt = false, along = 0, side = 0, across = false;
    for (const s of road) {
      const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / (l2 || 1))), ex = x - s.ax - dx * t, ey = y - s.ay - dy * t, q = Math.hypot(ex, ey);
      if (q < near) { near = q; ice = s.ice && t > 0.02 && t < 0.99; belt = s.belt && t * Math.sqrt(l2) > 10 && (1 - t) * Math.sqrt(l2) > 3; across = Math.abs(dx) > Math.abs(dy); along = across ? x : y; side = across ? y - s.ay : x - s.ax; }
    }
    let wet = 99;
    for (const [a, b, w, h] of water) { const hx = (w * TILE) / 2, hy = (h * TILE) / 2, qx = Math.abs(x - a * TILE - hx) - hx + 11, qy = Math.abs(y - b * TILE - hy) - hy + 11; wet = Math.min(wet, Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 10); }
    wet += (n - 0.5) * 3;
    const edge = near * slim + (n - 0.5) * (map.world === 'strand' ? 0 : 2.6), shade = n + dither * 0.32 > 0.5 ? 0 : 1;
    let k: C;
    // The cloth under the cake.
    const bx = sx - (flip ? cake.y : cake.x), by = sy - (flip ? cake.x : cake.y), hw = 31, hh = 27;
    if (Math.abs(bx) <= hw && Math.abs(by + 4) <= hh) {
      const fringe = Math.abs(by + 4) > hh - 2, a = Math.floor((bx + 200) / 6) % 2, b = Math.floor((by + 200) / 6) % 2;
      if (fringe && (sx & 1)) k = look.dark; else k = fringe ? look.cloth[1] : a && b ? look.cloth[0] : a || b ? look.cloth[2] : look.cloth[1];
      if (Math.abs(bx) > hw - 1 && !fringe) k = look.cloth[0];
    } else if (Math.abs(bx) <= hw && by + 4 > hh && by + 4 <= hh + 2) k = look.dark;
    else if (edge < 11.5) {
      if (ice) k = edge > 10 ? ICE[3] : (sx + sy * 2 + Math.floor(n * 6)) % 23 < 2 ? ICE[3] : shade ? ICE[0] : (sx - sy + 600) % 31 < 5 ? ICE[2] : ICE[1];
      else if (belt) k = edge > 10 ? c('#8f9ab8') : edge > 8.4 ? c('#d5dcec') : edge > 7.6 ? c('#3c3350') : shade ? c('#5b5072') : c('#544a6a');
      else if (map.world === 'stube') { const fx = ((sx % 6) + 6) % 6, fy = ((sy % 6) + 6) % 6; k = edge > 10 ? look.edge : fx === 0 || fy === 0 ? look.road[2] : fx === 1 && fy === 1 ? look.road[3] : hash2(Math.floor(sx / 6), Math.floor(sy / 6), seed) > 0.72 ? look.road[3] : (Math.floor(sx / 6) + Math.floor(sy / 6)) & 1 ? look.road[0] : look.road[1]; }
      else if (map.world === 'strand') { const p = ((along % 7) + 7) % 7; k = edge > 10.3 ? look.edge : p < 1 ? look.edge : Math.abs(Math.abs(side) - 7) < 0.8 && p > 3 && p < 4.6 ? look.edge : hash2(Math.floor(along / 7), 3, seed) > 0.5 ? (p < 2 ? look.road[3] : look.road[0]) : p < 2 ? look.road[0] : look.road[1]; }
      else if (map.world === 'fest') { const v = Math.floor(sy / 6), u = Math.floor((sx + (v & 1) * 4) / 8), fx = (((sx + (v & 1) * 4) % 8) + 8) % 8, fy = ((sy % 6) + 6) % 6; k = edge > 10 ? look.edge : fx === 0 || fy === 0 ? look.road[2] : (fx === 1 && fy === 1) || fy === 1 ? look.road[3] : hash2(u, v, seed) > 0.5 ? look.road[0] : look.road[1]; }
      else if (map.world === 'winter') k = edge > 9.4 ? (edge > 10.8 ? look.rim : look.edge) : Math.abs(edge - 6.5) < 0.9 && (sx + sy) % 9 < 3 ? look.edge : n + dither * 0.3 > 0.58 ? look.road[0] : n + dither * 0.3 > 0.4 ? look.road[1] : look.road[2];
      else k = edge > 10 ? look.edge : edge > 8.6 ? look.road[2] : n + dither * 0.3 > 0.6 ? look.road[3] : n + dither * 0.3 > 0.36 ? look.road[0] : look.road[1];
    } else if (wet < 0) k = wet > -1.4 ? WATER[3] : wet > -4 ? WATER[2] : n + dither * 0.3 > 0.55 ? WATER[1] : WATER[0];
    else if (wet < 2.5) k = look.dark;
    else if (edge < 13.2) k = look.rim;
    else {
      const open = spot === 'frei' || spot === 'deckchen' || spot === 'stein' || spot === 'hebel';
      if (map.world === 'stube' && (((x % TILE) + TILE) % TILE < 1 || ((y % TILE) + TILE) % TILE < 1)) k = look.dark;
      else k = (open ? ((col + row) & 1 ? look.lawn : look.lawn2) : look.wild)[shade];
    }
    put(sx, sy, k);
  }

  /* small things on the lawn, never on the road */
  const clear = (sx: number, sy: number) => { const x = flip ? sy : sx, y = flip ? sx : sy; for (const s of road) { const t = Math.max(0, Math.min(1, ((x - s.ax) * (s.bx - s.ax) + (y - s.ay) * (s.by - s.ay)) / ((s.bx - s.ax) ** 2 + (s.by - s.ay) ** 2 || 1))); if (Math.hypot(x - s.ax - (s.bx - s.ax) * t, y - s.ay - (s.by - s.ay) * t) < 15) return false; } for (const [a, b, w, h] of water) if (x > a * TILE - 2 && y > b * TILE - 2 && x < (a + w) * TILE + 2 && y < (b + h) * TILE + 2) return false; return Math.abs(sx - (flip ? cake.y : cake.x)) > 35 || Math.abs(sy - (flip ? cake.x : cake.y)) > 27; };
  for (let i = 0; i < 1500; i++) {
    const x = x0 + Math.floor(hash2(i, 1, seed) * SIZE), y = y0 + Math.floor(hash2(i, 2, seed) * SIZE), kind = hash2(i, 3, seed);
    if (!clear(x, y)) continue;
    if (kind < 0.62) { put(x, y, look.blade); put(x, y - 1, look.blade); if (kind < 0.3) { put(x + 2, y, look.blade); put(x + 1, y + 1, look.dark); } else put(x + 1, y, look.dark); }
    else if (kind < 0.8) { put(x, y, look.dark); put(x + 1, y, look.dark); }
    else if (kind > 0.93) { const b = look.bloom[i % 3]; for (const [a, q] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) put(x + a, y + q, b); put(x, y, map.world === 'winter' || map.world === 'strand' || map.world === 'stube' ? b : c('#ffb52e')); put(x, y + 2, look.dark); }
  }
  /* lace doilies */
  for (const [a, b] of map.doilies ?? []) {
    const X = Math.floor(mid(flip ? b : a)), Y = Math.floor(mid(flip ? a : b));
    for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) {
      const r = Math.hypot(x, y), t = Math.atan2(y, x), lace = 10.4 + Math.cos(t * 12) * 0.9;
      if (r > lace + 1) continue;
      const hole = (Math.abs(r - 8.3) < 0.8 && Math.cos(t * 12) > 0.45) || (Math.abs(r - 5) < 0.7 && Math.cos(t * 8) > 0.5);
      if (hole) continue;
      put(X + x, Y + y, r > lace ? look.dark : r > lace - 1.3 ? c('#ffffff') : r < 3 ? c('#ffd9e4') : c('#fff4f6'));
    }
  }
  return img;
}
