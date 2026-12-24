import { hash2 } from '@kit/math';
import { KINDS, TILE, type Biome, type GameMap, type Kind } from './builder';

type C = [number, number, number];
const known = new Map<string, C>();
const hex = (h: string): C => { let c = known.get(h); if (!c) known.set(h, (c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)])); return c; };
const tones = (...h: string[]) => h.map(hex);
type Tones = C[];

const GRASS: Record<Biome['look'], Tones> = {
  wiese: tones('#5fae72', '#6cba70', '#7cc672', '#90d27c'), wald: tones('#3b7d63', '#458a66', '#53986a', '#64a670'), strand: tones('#76b878', '#86c47a', '#9bcf80', '#b2da8a'),
  hoehle: tones('#5b5480', '#655e8c', '#716a98', '#7d77a5'), glut: tones('#9a8a62', '#a89766', '#b8a76e', '#c7b77c'), schnee: tones('#c3d6ee', '#d2e2f5', '#e2eefa', '#f3f9ff'),
  moor: tones('#5b6a68', '#667571', '#728079', '#808c82'), stern: tones('#4b56a0', '#5762ae', '#6672bc', '#7886cb'), innen: tones('#6cba70', '#7cc672', '#7cc672', '#90d27c'),
};
const ROCK: Record<Biome['look'], Tones> = {
  wiese: tones('#a89a90', '#b5a79b', '#c2b4a6', '#cfc2b2'), wald: tones('#7b7a78', '#878682', '#94928c', '#a19f97'), strand: tones('#b7a58e', '#c4b298', '#d1bfa3', '#deccaf'), hoehle: tones('#6a6092', '#756b9e', '#8177aa', '#8e85b6'),
  glut: tones('#94705f', '#a27b66', '#b08870', '#be967c'), schnee: tones('#9fb1cc', '#adbed8', '#bccbe2', '#cbd8ec'), moor: tones('#66667a', '#727286', '#7e7e92', '#8b8b9e'), stern: tones('#5a5a9a', '#6666a8', '#7373b6', '#8181c4'), innen: tones('#8a7a86', '#968692', '#a2929e', '#ae9eaa'),
};
const PATH: Record<Biome['look'], Tones> = {
  wiese: tones('#d3a874', '#dfb67f', '#e9c48c', '#f1d29c'), wald: tones('#9d7c5e', '#ab8967', '#b99772', '#c6a57f'), strand: tones('#dcb987', '#e6c591', '#efd19d', '#f6deac'), hoehle: tones('#7d72a4', '#887db0', '#948abb', '#a197c7'),
  glut: tones('#bd9478', '#caa184', '#d6af91', '#e1bd9f'), schnee: tones('#b3bfda', '#c1cce4', '#cfd9ed', '#dde6f5'), moor: tones('#878296', '#9490a2', '#a29eaf', '#b0acbc'), stern: tones('#8d86cf', '#9b94da', '#aaa4e4', '#bab5ee'), innen: tones('#d3a874', '#dfb67f', '#e9c48c', '#f1d29c'),
};
const SAND = tones('#ecd09a', '#f2daa6', '#f7e4b4', '#fbedc6'), MUD = tones('#565f66', '#616b6e', '#6d7776', '#7a8480');
const ICE = tones('#a9d4f0', '#b9def5', '#c9e8fa', '#dcf3ff');
const WATER: Record<Biome['look'], Tones> = {
  wiese: tones('#3f88cf', '#4b97da', '#5aa7e4', '#6db7ec'), wald: tones('#2f6f98', '#387da4', '#448cb0', '#539bbc'), strand: tones('#2f8fd0', '#3da0da', '#50b2e2', '#6cc6ea'), hoehle: tones('#3b4d9a', '#465aa8', '#5369b6', '#637ac4'),
  glut: tones('#4fa3b0', '#5db2bb', '#6ec1c6', '#83d0d1'), schnee: tones('#5e93cf', '#6ea3da', '#80b4e4', '#95c5ed'), moor: tones('#475468', '#526074', '#5e6d80', '#6c7b8c'), stern: tones('#2f3a90', '#3a479f', '#4856ae', '#5968be'), innen: tones('#3a8fcf', '#479dd8', '#57ace1', '#6abbe9'),
};
const WALLS: Record<string, { paper: C; stripe: C; wood: C; cap: C }> = {
  innen: { paper: hex('#f3dcb8'), stripe: hex('#ecd0a4'), wood: hex('#a8704f'), cap: hex('#5b3a4e') },
  bluete: { paper: hex('#cfe6b0'), stripe: hex('#bfdc9e'), wood: hex('#5f9a5c'), cap: hex('#2f5f4c') },
  welle: { paper: hex('#bfe0f0'), stripe: hex('#aad3ea'), wood: hex('#4a7fb8'), cap: hex('#2a4678') },
  glut: { paper: hex('#d99a78'), stripe: hex('#cc8a6a'), wood: hex('#8a4a48'), cap: hex('#4f2a3c') },
  nacht: { paper: hex('#8f86cc'), stripe: hex('#837ac2'), wood: hex('#51468f'), cap: hex('#2c2560') },
  turm: { paper: hex('#b9a4c8'), stripe: hex('#ad97be'), wood: hex('#7a5c8c'), cap: hex('#3b2a50') },
};
const TILES: Record<string, [Tones, C]> = {
  innen: [tones('#c9b49a', '#d2bea4', '#dbc8af', '#e3d2ba'), hex('#a98f78')], bluete: [tones('#d6d9b0', '#dfe2bb', '#e6e8c6', '#edefd1'), hex('#adb586')], welle: [tones('#cfe3ea', '#d8eaf0', '#e1f0f5', '#eaf6fa'), hex('#9fbfd0')],
  glut: [tones('#8b6a66', '#96736d', '#a17d75', '#ac877e'), hex('#634646')], nacht: [tones('#6e67ae', '#7770b7', '#817ac0', '#8b85c9'), hex('#4d4688')], turm: [tones('#a18fb0', '#ab99b9', '#b5a4c2', '#bfafcb'), hex('#7a6690')],
};
export const skin = (m: GameMap) => (m.id.startsWith('turm') ? 'turm' : ({ 'gilde-1': 'bluete', 'gilde-2': 'welle', 'gilde-3': 'glut', 'gilde-4': 'nacht' } as Record<string, string>)[m.id] ?? 'innen');

/** Smooth noise in a table, so a whole map is painted in a blink. */
const N = 256;
let field: Float32Array | undefined;
function noise() {
  if (field) return field;
  field = new Float32Array(N * N);
  for (const [cell, amp, seed] of [[32, 0.5, 1], [16, 0.3, 2], [8, 0.2, 3]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = N / cell, xi = Math.floor(x / cell), yi = Math.floor(y / cell), fx = (x % cell) / cell, fy = (y % cell) / cell, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a: number, b: number) => hash2(a % k, b % k, seed);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    field[y * N + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
  }
  return field;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Built by hand, so their edges stay straight. */
const CRISP = new Set<Kind>(['holz', 'teppich', 'pflaster', 'wand', 'strom-n', 'strom-s', 'strom-o', 'strom-w', 'steg', 'kachel', 'leer']);

export interface Shade { x: number; y: number; rx: number; ry: number }
/** Paints the floor of a map. Small maps get a dark margin, because the ground repeats. */
export function bake(map: GameMap, viewW: number, viewH: number, shades: Shade[]): ImageData {
  const W = map.w * TILE, H = map.h * TILE, w = W < viewW + 8 ? W + viewW : W, h = H < viewH + 8 ? H + viewH : H, img = new ImageData(w, h), d = img.data, nz = noise();
  const { look } = map.biome, inner = look === 'innen', sk = skin(map), wall = WALLS[sk], [tile, joint] = TILES[sk], kinds = map.kind, stone = look === 'hoehle';
  const at = (tx: number, ty: number): Kind => KINDS[kinds[Math.min(map.h - 1, Math.max(0, ty)) * map.w + Math.min(map.w - 1, Math.max(0, tx))]];
  const n1 = (x: number, y: number) => nz[(y & 255) * N + (x & 255)];
  const crispAt = Uint8Array.from(kinds, (k) => (CRISP.has(KINDS[k]) || inner ? 1 : 0));
  /** Which floor a pixel belongs to; soft kinds flow into each other. */
  const kindOf = (x: number, y: number): Kind => {
    const tx = x >> 4, ty = y >> 4;
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return at(tx, ty);
    const i = ty * map.w + tx;
    if (crispAt[i]) return KINDS[kinds[i]];
    const a = (x + Math.round((n1(x * 3, y * 3) - 0.5) * 20)) >> 4, b = (y + Math.round((n1(x * 3 + 97, y * 3 + 41) - 0.5) * 20)) >> 4;
    if (a < 0 || b < 0 || a >= map.w || b >= map.h || crispAt[b * map.w + a]) return KINDS[kinds[i]];
    return KINDS[kinds[b * map.w + a]];
  };
  const LEER: C = inner ? [28, 20, 40] : [24, 26, 44];
  const pick = (t: Tones, n: number, x: number, y: number, k = 1) => t[Math.max(0, Math.min(3, Math.floor((n - 0.28) / 0.44 * 4 * k + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.5)))];
  let i = 0, r = 0, g = 0, b = 0;
  const set = (c: C, k = 1) => { r = c[0] * k; g = c[1] * k; b = c[2] * k; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    d[i + 3] = 255;
    if (x >= W || y >= H) { d[i] = LEER[0]; d[i + 1] = LEER[1]; d[i + 2] = LEER[2]; continue; }
    const tx = x >> 4, ty = y >> 4, u = x & 15, v = y & 15, k = kindOf(x, y), n = n1(x, y), f = hash2(x, y, 7);
    switch (k) {
      case 'wiese': case 'schnee': case 'moor': {
        const t = k === 'schnee' ? GRASS.schnee : k === 'moor' ? MUD : GRASS[look]; set(pick(t, n, x, y));
        // Little tufts: three pixels in the shape of a v.
        const cx = x >> 3, cy = y >> 3, q = hash2(cx, cy, 11);
        if (q > 0.8) { const ox = Math.floor(hash2(cx, cy, 12) * 4) + 1, oy = Math.floor(hash2(cx, cy, 13) * 4) + 2, a = (x & 7) - ox, e = (y & 7) - oy; if ((a === 0 && (e === 0 || e === 1)) || (a === 2 && (e === 0 || e === 1)) || (a === 1 && e === 2)) set(t[q > 0.9 ? 3 : 0], q > 0.9 ? 1.05 : 0.92); }
        break;
      }
      case 'sand': set(pick(SAND, n, x, y)); if (f > 0.985) set(SAND[0], 0.9); break;
      case 'weg': set(pick(PATH[look], n, x, y)); if (f > 0.975) set(PATH[look][0], 0.88); else if (f < 0.012) set(PATH[look][3], 1.05); break;
      case 'fels': set(pick(ROCK[look], n, x, y)); { const c = n1(x * 2 + 31, y * 2 + 77); if (Math.abs(c - 0.5) < 0.008) set(ROCK[look][0], 0.86); } break;
      case 'eis': { const c = n1(x + 13, y + 60), s = ((x * 2 + y * 3) >> 3) % 9; set(pick(ICE, n, x, y)); if (s === 0 && c > 0.5) set([246, 252, 255]); if (inner && (u === 0 || v === 0)) { r *= 0.95; g *= 0.97; } break; }
      case 'wasser': case 'strom-n': case 'strom-s': case 'strom-o': case 'strom-w': {
        const t = WATER[look]; set(pick(t, n1(x + (y >> 1), y * 2), x, y, 0.9)); if (k !== 'wasser') { r += 34; g += 34; b += 22; } break;
      }
      case 'steg': { const across = at(tx - 1, ty) === 'steg' || at(tx + 1, ty) === 'steg', p = across ? x : y, l = p & 7; set(hex(['#b98a5e', '#c09163', '#b28357', '#c49a6b'][hash2(p >> 3, across ? ty : tx, 3) * 4 | 0])); if (l === 0) { r *= 0.62; g *= 0.58; b *= 0.62; } else if (l === 1) { r *= 1.1; g *= 1.1; b *= 1.08; } if (hash2(x >> (across ? 0 : 2), y >> (across ? 2 : 0), 5) > 0.93) { r *= 0.92; g *= 0.9; b *= 0.9; } break; }
      case 'pflaster': { const row = y >> 3, off = (row & 1) * 5, c = Math.floor((x + off) / 10), q = hash2(c, row, 21), a = (x + off) % 10, e = y & 7; const t = look === 'wiese' || look === 'strand' ? ['#c9b8a8', '#d4c4b2', '#dccdbb'] : look === 'schnee' ? ['#a4b4d0', '#b0bfd9', '#bccae1'] : look === 'moor' ? ['#7a7690', '#858199', '#918da4'] : ['#a58c86', '#b19891', '#bda49c']; set(hex(t[Math.floor(q * 3)])); if (a === 0 || e === 0) { r *= 0.76; g *= 0.74; b *= 0.78; } else if (e === 1 || a === 1) { r *= 1.06; g *= 1.06; b *= 1.05; } break; }
      case 'holz': { const row = y >> 3, off = Math.floor(hash2(row, 1, 4) * 40), c = Math.floor((x + off) / 40); set(hex(['#c08a5c', '#c89364', '#b88254', '#cc9a6c'][Math.floor(hash2(c, row, 5) * 4)])); if ((y & 7) === 0) { r *= 0.72; g *= 0.68; b *= 0.7; } else if ((x + off) % 40 === 0) { r *= 0.76; g *= 0.72; b *= 0.74; } else if (hash2(x >> 3, y, 6) > 0.86) { r *= 0.94; g *= 0.92; b *= 0.92; } break; }
      case 'teppich': {
        const e = (dx: number, dy: number, dist: number) => at(tx + dx, ty + dy) !== 'teppich' && dist, edge = Math.min(e(-1, 0, u + 1) || 99, e(1, 0, 16 - u) || 99, e(0, -1, v + 1) || 99, e(0, 1, 16 - v) || 99);
        const [a, c] = { innen: ['#c4576a', '#f2c879'], bluete: ['#d9748c', '#fbe7b0'], welle: ['#3f6fb5', '#f2e6b8'], glut: ['#a83f3f', '#f0a850'], nacht: ['#3d3580', '#e6d27a'], turm: ['#6a3f7a', '#e8c86a'] }[sk]!;
        set(hex(edge === 3 || edge === 4 ? c : a), edge < 3 ? 0.86 : 1); if (edge > 6 && ((u + v) & 7) === 0 && ((u - v) & 7) === 0) set(hex(c)); break;
      }
      case 'kachel': set(tile[Math.floor(hash2(tx, ty, 9) * 2) + ((tx + ty) & 1) * 2]); if (u === 0 || v === 0) set(joint); else if (u === 1 || v === 1) { r *= 1.05; g *= 1.05; b *= 1.05; } break;
      case 'wand': {
        const below = at(tx, ty + 1) !== 'wand' ? 1 : at(tx, ty + 2) !== 'wand' && !stone ? 2 : 0;
        if (stone) {
          if (at(tx, ty + 1) !== 'wand' && v > 1) { const c = n1(x * 3, y); set(hex(c > 0.54 ? '#574b80' : c > 0.44 ? '#4c4174' : '#413768'), 1.12 - v / 40); if (v === 2) set(hex('#8a7fbe')); if (v > 13) { r *= 0.7; g *= 0.7; b *= 0.72; } }
          else { const c = n1(x, y); set(hex(c > 0.52 ? '#2f2850' : '#292348')); if (at(tx - 1, ty) !== 'wand' && u < 2) set(hex('#5a4f8c')); if (at(tx + 1, ty) !== 'wand' && u > 13) set(hex('#4a4078')); }
          break;
        }
        // Upper row: wallpaper; lower row: wood up to the skirting board; everything behind is the top of the wall.
        const inGrid = ty > 2, yy = below === 1 ? 16 + v : below === 2 ? v : -1;
        if (yy < 0 || (inGrid && below === 2)) { set(wall.cap); if (at(tx, ty - 1) !== 'wand' && v < 2) set(wall.wood, 1.2); if (at(tx - 1, ty) !== 'wand' && u < 1) set(wall.wood); if (at(tx + 1, ty) !== 'wand' && u > 14) set(wall.wood); }
        else if (inGrid) { if (v < 5) { set(wall.cap); if (v === 4) set(wall.wood, 1.25); if (at(tx, ty - 1) !== 'wand' && v < 2) set(wall.wood, 1.2); } else { set(wall.wood); if ((x & 7) === 0) { r *= 0.82; g *= 0.82; b *= 0.84; } if (v > 13) { r *= 0.7; g *= 0.7; b *= 0.72; } } }
        else if (yy < 3) set(wall.cap); else if (yy === 3) set(wall.wood, 1.25); else if (yy < 19) set((x & 15) < 8 ? wall.paper : wall.stripe); else if (yy === 19) set(wall.wood, 1.3); else { set(wall.wood); if ((x & 7) === 0) { r *= 0.84; g *= 0.84; b *= 0.86; } if (yy > 29) { r *= 0.72; g *= 0.7; b *= 0.72; } }
        break;
      }
      default: set(LEER);
    }
    const water = k === 'wasser' || k.startsWith('strom');
    if (water) {
      // The bank casts a shadow at the top and foam licks along every shore.
      const up1 = kindOf(x, y - 3), up2 = kindOf(x, y - 7), isW = (q: Kind) => q === 'wasser' || q.startsWith('strom') || q === 'leer';
      if (!isW(up1)) { r *= 0.62; g *= 0.6; b *= 0.72; } else if (!isW(up2)) { r = r * 0.6 + 96; g = g * 0.6 + 100; b = b * 0.6 + 100; }
      else if (!isW(kindOf(x, y + 2)) || !isW(kindOf(x - 2, y)) || !isW(kindOf(x + 2, y))) { r = r * 0.4 + 144; g = g * 0.4 + 150; b = b * 0.4 + 150; }
    } else if (k === 'weg' || k === 'sand') {
      const o = kindOf(x, y - 2); if (o !== k && (o === 'wiese' || o === 'moor' || o === 'schnee')) { r *= 0.84; g *= 0.82; b *= 0.82; }
    } else if (k === 'wiese' || k === 'moor' || k === 'schnee') {
      const o = kindOf(x, y + 1); if (o === 'weg' || o === 'sand' || o === 'wasser') { r *= 0.86; g *= 0.9; b *= 0.86; }
    }
    if (k !== 'wand' && k !== 'leer' && ty > 0 && v < 5) { const o = at(tx, ty - 1); if (o === 'wand') { const q = 0.7 + v * 0.06; r *= q; g *= q; b *= q * 1.03; } }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  // Soft shadows under trees, houses and stones.
  for (const s of shades) for (let y = Math.max(0, Math.floor(s.y - s.ry)); y <= Math.min(H - 1, s.y + s.ry); y++) for (let x = Math.max(0, Math.floor(s.x - s.rx)); x <= Math.min(W - 1, s.x + s.rx); x++) {
    const q = ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2; if (q > 1 || (q > 0.72 && ((x + y) & 1))) continue;
    const j = (y * w + x) * 4; d[j] *= 0.74; d[j + 1] *= 0.76; d[j + 2] *= 0.86;
  }
  return img;
}
