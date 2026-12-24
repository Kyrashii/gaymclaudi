import { hash2 } from '@kit/math';
import type { Season } from '../sim/data';
import { FIELDS, H, SEA_BRIDGE, SITES, T, TILE, W, fieldAt, grove, lamps, props, terrain, wood, type FieldId } from '../sim/map';
import type { World } from '../sim/world';

type Rgb3 = [number, number, number];
const hex = (h: string): Rgb3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const list = (...h: string[]) => h.map(hex);
/** Four tones each from dark to light, then two colours for strokes. */
const LOOK: Record<Season, { grass: Rgb3[]; fleck: Rgb3[]; wood: Rgb3[]; path: Rgb3[]; sand: Rgb3[]; water: Rgb3[]; bank: Rgb3; bloom: Rgb3[] }> = {
  fruehling: { grass: list('#6fb556', '#7dc25c', '#8ccd64', '#9bd66e'), fleck: list('#b4e582', '#5fa64e'), wood: list('#4d8f4c', '#569b50', '#60a656', '#6bb05c'), path: list('#d3a873', '#deb680', '#e7c28d', '#efcd9b'), sand: list('#ecd39c', '#f3deab', '#f8e8bb', '#fcf0cb'), water: list('#3f97cf', '#4aa6da', '#58b4e3', '#6cc3ea'), bank: hex('#8a6a4a'), bloom: list('#ffffff', '#ffb3cc', '#ffe27a') },
  sommer: { grass: list('#5fae4c', '#6bba50', '#79c457', '#88cd60'), fleck: list('#a8dc74', '#4f9a46'), wood: list('#3f8446', '#47904a', '#509c4f', '#5aa655'), path: list('#d6aa70', '#e2b97c', '#ebc68a', '#f3d299'), sand: list('#f0d595', '#f7e1a5', '#fbebb7', '#fff3c9'), water: list('#2f93d0', '#3aa4dd', '#4ab5e8', '#62c6ef'), bank: hex('#8a6844'), bloom: list('#ffffff', '#ffd84a', '#ff9b8a') },
  herbst: { grass: list('#a5a04c', '#b3ac54', '#c0b75d', '#ccc168'), fleck: list('#e0d27e', '#8f8a42'), wood: list('#8f7440', '#9c8046', '#a98c4e', '#b59857'), path: list('#c99a68', '#d6a975', '#e0b683', '#e9c392'), sand: list('#e6cb98', '#eed7a7', '#f4e2b7', '#f9ebc7'), water: list('#3d86b5', '#4895c2', '#56a4cd', '#6ab4d7'), bank: hex('#7d5a3c'), bloom: list('#e8763f', '#d9543f', '#f2b13f') },
  winter: { grass: list('#d3e2f2', '#dfebf7', '#eaf3fb', '#f4f9fe'), fleck: list('#ffffff', '#bfd2e8'), wood: list('#b9cfe5', '#c5d9ec', '#d1e2f1', '#dcebf6'), path: list('#c3b9c6', '#cfc6d1', '#dad2dc', '#e4dee6'), sand: list('#dcd8d8', '#e6e3e2', '#efedec', '#f7f6f5'), water: list('#5a9cca', '#69abd6', '#7cbae0', '#93c9e9'), bank: hex('#8b93ad'), bloom: list('#ffffff', '#cfe2f5', '#ffffff') },
};
const COBBLE = list('#a79db4', '#b9b0c6', '#c9c1d4', '#8d839c'), WOOD = list('#a8703f', '#bd8350', '#cd9560', '#7d4f30'), ROCK = list('#8d86a2', '#9a93af', '#a8a1bb', '#b6b0c7'), SOIL = list('#bd9160', '#c89c69', '#d2a773', '#dab17e');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const N = 256;
let cloud: Float32Array | null = null;
/** Seamless soft noise, made once and read everywhere. */
export function clouds() {
  if (cloud) return cloud;
  const out = new Float32Array(N * N);
  for (const [cells, amp, seed] of [[4, 0.5, 1], [10, 0.3, 2], [32, 0.2, 3]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * cells, v = (y / N) * cells, xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), h = (i: number, j: number) => hash2(i % cells, j % cells, seed);
    const p = h(xi, yi), q = h(xi + 1, yi), r = h(xi, yi + 1), s = h(xi + 1, yi + 1);
    out[y * N + x] += amp * (p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b);
  }
  return (cloud = out);
}

/** Paints the whole valley once per season or after something was built. */
export function paintGround(w: World): ImageData {
  const PW = W * TILE, PH = H * TILE, img = new ImageData(PW, PH), d = new Uint32Array(img.data.buffer), L = LOOK[w.season], n = clouds();
  const pack = (c: Rgb3) => 0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0], tones = (l: Rgb3[]) => l.map((c) => pack(c) >>> 0);
  const land = new Uint8Array(terrain), bridge = w.wished('bruecke');
  if (bridge) for (const t of SEA_BRIDGE) land[t] = T.Steg;
  const grass = tones(L.grass), wild = tones(L.wood), path = tones(L.path), sand = tones(L.sand), water = tones(L.water), cobble = tones(COBBLE), plank = tones(WOOD), rock = tones(ROCK), soil = tones(w.season === 'winter' ? [hex('#cbb8a8'), hex('#d5c4b5'), hex('#dfd0c3'), hex('#e8dbd0')] : SOIL);
  const bank = pack(L.bank) >>> 0, bank2 = pack(L.bank.map((c) => c * 0.8) as Rgb3) >>> 0, foam = pack(hex('#d8f3ff')) >>> 0, foam2 = pack(L.water[3].map((c) => Math.min(255, c + 26)) as Rgb3) >>> 0;
  const kind = new Uint8Array(PW * PH), weights = new Float32Array(16);
  const tone = (x: number, y: number, k = 1) => { const v = n[((y * k) & 255) * N + ((x * k) & 255)]; return Math.max(0, Math.min(3, Math.floor((v - 0.28) * 9 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.45))); };
  /* what lies where: tiles blend at their corners and the seam wanders a little */
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), own = land[ty * W + tx];
    if (own === T.Steg) { kind[y * PW + x] = T.Steg; continue; }
    const wx = (x + 0.5) / TILE - 0.5 + (n[((y * 3) & 255) * N + ((x * 3 + 90) & 255)] - 0.5) * 0.7, wy = (y + 0.5) / TILE - 0.5 + (n[((y * 3 + 77) & 255) * N + ((x * 3) & 255)] - 0.5) * 0.7;
    const x0 = Math.floor(wx), y0 = Math.floor(wy), fx = wx - x0, fy = wy - y0, at = (i: number, j: number) => { const t = land[Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i))]; return t === T.Steg ? T.Wasser : t; };
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), e = at(x0 + 1, y0 + 1);
    if (a === b && b === c && c === e) { kind[y * PW + x] = a; continue; }
    weights[a] = weights[b] = weights[c] = weights[e] = 0;
    weights[a] += (1 - fx) * (1 - fy); weights[b] += fx * (1 - fy); weights[c] += (1 - fx) * fy; weights[e] += fx * fy;
    let best = a; for (const k of [b, c, e]) if (weights[k] > weights[best]) best = k;
    kind[y * PW + x] = best;
  }
  const isLand = (k: number) => k !== T.Wasser && k !== T.Steg;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x, k = kind[i], t = tone(x, y);
    let c = grass[t];
    if (k === T.Wald) c = wild[t];
    else if (k === T.Weg) { c = path[t]; if (y > 0 && kind[i - PW] !== T.Weg && isLand(kind[i - PW])) c = path[0]; if (hash2(x, y, 5) > 0.992) c = path[0]; }
    else if (k === T.Sand) { c = sand[t]; if (y < PH - 4 && !isLand(kind[i + PW * 3])) c = sand[0]; }
    else if (k === T.Fels || k === T.Wand) {
      c = rock[t];
      if (k === T.Wand) { c = rock[Math.max(0, t - 1)]; let near = 0; for (let q = 1; q <= 12 && y + q < PH; q++) if (kind[i + PW * q] === T.Fels) { near = q; break; } if (near) c = near < 3 ? rock[0] : pack(ROCK[(x + ((y >> 2) & 1) * 3) % 7 === 0 ? 0 : 1].map((v) => v * 0.78) as Rgb3) >>> 0; else if (hash2(x >> 1, y >> 1, 9) > 0.96) c = rock[3]; }
      else if (hash2(x, y, 6) > 0.985) c = rock[0];
    } else if (k === T.Platz) {
      // Rounded stones in offset rows.
      const row = Math.floor(y / 6), ox = (x + (row & 1) * 5 + Math.floor(hash2(row, 0, 3) * 4)) % 10, col = Math.floor((x + (row & 1) * 5) / 10), oy = y % 6, joint = ox === 0 || oy === 0 || ((ox === 1 || ox === 9) && (oy === 1 || oy === 5));
      c = joint ? cobble[3] : oy === 1 ? cobble[2] : cobble[hash2(col, row, 4) > 0.55 ? 1 : oy > 4 ? 0 : 1];
      if (hash2(col, row, 8) > 0.86 && !joint) c = grass[Math.min(3, t + 1)];
    } else if (k === T.Steg) {
      const ty = Math.floor(y / TILE), tx = Math.floor(x / TILE), upright = SEA_BRIDGE.includes(ty * W + tx), q = upright ? y : x, r = upright ? x : y;
      c = q % 6 === 0 ? plank[3] : plank[Math.floor(hash2(Math.floor(q / 6), upright ? tx : ty >> 1, 2) * 3)];
      if (!isLand(kind[i + (upright ? 1 : PW)] ?? 1) && kind[i + (upright ? 1 : PW)] !== T.Steg) c = plank[3];
      if (r % TILE === 3 && q % 6 === 3) c = plank[3];
    } else if (k === T.Wasser) {
      c = water[Math.max(0, Math.min(3, tone(x, y * 2)))];
      let up = 0; for (let q = 1; q <= 9 && y - q >= 0; q++) if (isLand(kind[i - PW * q])) { up = q; break; }
      const sandy = up && kind[i - PW * up] === T.Sand;
      if (up && !sandy) c = up <= 3 ? bank : up <= 5 ? bank2 : up === 6 ? foam : foam2;
      else if (sandy) c = up <= 2 ? foam : up <= 6 ? foam2 : water[3];
      else if (isLand(kind[i - 1] ?? 0) || isLand(kind[i + 1] ?? 0)) c = foam; else if (isLand(kind[i - 2] ?? 0) || isLand(kind[i + 2] ?? 0) || (y < PH - 1 && isLand(kind[i + PW]))) c = foam2;
    }
    if (k === T.Gras || k === T.Wald) { if (y > 0 && y < PH - 1 && kind[i + PW] === T.Weg) c = pack(L.fleck[1]) >>> 0; }
    d[i] = c;
  }
  const px = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < PW && y < PH) d[y * PW + x] = c; };
  /* open fields: trodden earth with ragged rims */
  for (const [id, f] of Object.entries(FIELDS)) {
    if (!w.fieldOpen(Number(id) as FieldId)) continue;
    const x0 = f.x * TILE - 3, y0 = f.y * TILE - 3, x1 = (f.x + f.w) * TILE + 3, y1 = (f.y + f.h) * TILE + 3;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const r = Math.min(x - x0, y - y0, x1 - 1 - x, y1 - 1 - y), e = n[((y * 5) & 255) * N + ((x * 5) & 255)] * 6; if (r < e - 1.2) continue; const v = tone(x, y, 2); px(x, y, r < e ? soil[0] : v === 0 && hash2(x >> 1, y, 7) > 0.6 && w.season !== 'winter' ? grass[1] : soil[v]); }
  }
  /* strokes of grass, specks of blossom, footprints in the snow */
  const fleck = tones(L.fleck), bloom = tones(L.bloom);
  for (let i = 0; i < 26000; i++) {
    const x = Math.floor(hash2(i, 1, 9) * PW), y = Math.floor(hash2(i, 2, 9) * PH), k = kind[y * PW + x], r = hash2(i, 4, 9), tile = Math.floor(y / TILE) * W + Math.floor(x / TILE);
    if (k !== T.Gras && k !== T.Wald) continue;
    if (fieldAt[tile] && w.isField(tile)) continue;
    if (kind[y * PW + x + 2] !== k || kind[Math.max(0, y - 2) * PW + x] !== k) continue;
    const c = fleck[hash2(i, 3, 9) > 0.4 ? 0 : 1];
    if (w.season === 'winter') { px(x, y, c); if (r > 0.6) px(x + 1, y, c); continue; }
    px(x, y, c); px(x, y - 1, c); if (r > 0.35) px(x + 2, y, c); if (r > 0.65) { px(x + 1, y + 1, c); px(x + 2, y - 1, c); }
    if (r > 0.93) { const b = bloom[i % 3]; px(x + 4, y, b); px(x + 5, y, b); px(x + 4, y - 1, b); px(x + 5, y - 1, b); }
  }
  /* shade below everything that never moves */
  const dim = (x: number, y: number) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return; const i = (y * PW + x) * 4, p = img.data; p[i] = p[i] * 0.74; p[i + 1] = p[i + 1] * 0.78; p[i + 2] = p[i + 2] * 0.88; };
  const oval = (cx: number, cy: number, rx: number, ry: number) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) dim(x, y); };
  for (const t of wood) oval(t.x * TILE + 2, t.y * TILE, 13, 5);
  for (const t of grove) oval(t.x * TILE + 2, t.y * TILE, 15, 6); for (const t of props) oval(t.x * TILE + 1, t.y * TILE - 1, 9, 4);
  if (w.wished('laternen')) for (const [x, y] of lamps) oval(x * TILE + 1, y * TILE, 6, 3);
  for (const s of SITES) if (w.siteThere(s) && s.id !== 'tafel') {
    if (s.id === 'baum') { oval(s.x * TILE + 3, s.y * TILE - 6, 46, 14); continue; }
    if (s.w < 3) { oval(s.x * TILE + 2, s.y * TILE - 4, s.w * 10 + 3, 6); continue; }
    const x0 = (s.x - s.w / 2) * TILE + 4, x1 = (s.x + s.w / 2) * TILE + 5, y1 = s.y * TILE + 5; for (let y = y1 - 26; y < y1; y++) for (let x = x0; x < x1 - Math.max(0, y1 - 22 - y); x++) dim(Math.floor(x), Math.floor(y));
  }
  return img;
}
