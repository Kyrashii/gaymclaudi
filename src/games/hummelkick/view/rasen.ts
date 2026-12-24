import { clamp, hash2, rgb } from '@kit';
import { CX, GELAENDE, GOAL, H, W, type Oval, type PlatzId } from '../sim/data';

/* Paints the whole ground of a place once: pitch, chalk, puddles, boards and what lies around. */
type Px = [number, number, number];
const px = (hex: string): Px => rgb(hex).map((v) => Math.round(v * 255)) as Px;
export const RAND = 74, OBEN = 140, UNTEN = 160, BREIT = W + RAND * 2, HOCH = H + OBEN + UNTEN;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
interface Farben { rasen: [string, string, string, string]; halm: [string, string]; rand: [string, string, string]; bande: [string, string, string]; kreide: string; bluten: string[]; dicht: number }
const F: Record<PlatzId, Farben> = {
  wiese: { rasen: ['#6fbf55', '#7ccb5c', '#87d364', '#96dc6e'], halm: ['#58a549', '#a6e67c'], rand: ['#4f9f4c', '#5aab50', '#66b656'], bande: ['#fff1d6', '#e9c99a', '#b98a5e'], kreide: '#ffffff', bluten: ['#ffffff', '#ffffff', '#ffe066', '#ffb3c8'], dicht: 0.02 },
  beet: { rasen: ['#7fb851', '#8cc458', '#98cd60', '#a5d66a'], halm: ['#669f45', '#b6e17c'], rand: ['#8a5a42', '#9a684a', '#a97654'], bande: ['#ffe9bd', '#dba868', '#a5713f'], kreide: '#fffdf0', bluten: ['#ffe066', '#ffffff'], dicht: 0.008 },
  teich: { rasen: ['#56b06a', '#62bb70', '#6ec678', '#7dd084'], halm: ['#43995c', '#93e09a'], rand: ['#2f83a8', '#3b93b6', '#49a4c4'], bande: ['#e6f6d8', '#a6cf92', '#6b9a63'], kreide: '#ffffff', bluten: ['#ffc2d6', '#ffffff'], dicht: 0.008 },
  strand: { rasen: ['#efd08e', '#f3d798', '#f7dea2', '#fae6b2'], halm: ['#ddb873', '#fff2cc'], rand: ['#e2bd78', '#e9c783', '#f0d190'], bande: ['#ffffff', '#ff9f8a', '#d9695a'], kreide: '#ffffff', bluten: ['#ffb3a0', '#ffffff', '#c9e8f2'], dicht: 0.006 },
  pilz: { rasen: ['#3f8f78', '#479a80', '#50a588', '#5cb192'], halm: ['#327a6a', '#76c9a6'], rand: ['#2c5a62', '#32656a', '#3a7173'], bande: ['#e6d6ff', '#a68ad6', '#6f55a6'], kreide: '#e6fff6', bluten: ['#8ff0e0', '#ff9fc8', '#c8b0ff'], dicht: 0.014 },
  laub: { rasen: ['#a3b44e', '#afbe56', '#bac85f', '#c6d26c'], halm: ['#8a9b42', '#dce388'], rand: ['#a8713a', '#b67d40', '#c48a48'], bande: ['#ffe6b8', '#e8954e', '#b05f36'], kreide: '#fffaf0', bluten: ['#f0a03a', '#e8683a', '#ffc24a', '#c9583a'], dicht: 0.022 },
  winter: { rasen: ['#d3e6f5', '#dcedf9', '#e6f3fc', '#f0f9ff'], halm: ['#b9d3ea', '#ffffff'], rand: ['#bcd4ea', '#c8ddf0', '#d6e7f6'], bande: ['#ffffff', '#8fc4ea', '#5a8fc4'], kreide: '#e8687a', bluten: ['#ffffff'], dicht: 0.01 },
  mond: { rasen: ['#5f6fb4', '#6878be', '#7283c8', '#7e90d2'], halm: ['#5060a2', '#98a8e6'], rand: ['#3d4588', '#454e94', '#4e58a0'], bande: ['#fff0c0', '#e8b85a', '#a97f3a'], kreide: '#fff6d8', bluten: ['#ffe58f', '#ffffff', '#c8d0ff'], dicht: 0.012 },
};
export const HIMMEL: Record<PlatzId, string> = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f.rand[0]])) as Record<PlatzId, string>;

const smooth = (x: number, y: number, seed: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash2(i, j, seed) * (1 - a) + hash2(i + 1, j, seed) * a) * (1 - b) + (hash2(i, j + 1, seed) * (1 - a) + hash2(i + 1, j + 1, seed) * a) * b; };
const ovalAt = (o: Oval, x: number, y: number) => Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry) + (smooth(x / 9, y / 9, 7) - 0.5) * 0.16;

export function malen(id: PlatzId): ImageData {
  const img = new ImageData(BREIT, HOCH), d = img.data, f = F[id], land = GELAENDE[id], rasen = f.rasen.map(px), rand = f.rand.map(px), halm = f.halm.map(px), [b0, b1, b2] = f.bande.map(px), kreide = px(f.kreide), blue = f.bluten.map(px);
  const set = (x: number, y: number, c: Px, a = 1) => { const X = Math.round(x) + RAND, Y = Math.round(y) + OBEN; if (X < 0 || Y < 0 || X >= BREIT || Y >= HOCH) return; const i = (Y * BREIT + X) * 4; for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - a) + c[k] * a; d[i + 3] = 255; };
  for (let Y = 0; Y < HOCH; Y++) for (let X = 0; X < BREIT; X++) {
    const x = X - RAND, y = Y - OBEN, bay = BAYER[(X & 3) + (Y & 3) * 4] / 16 - 0.47, n = smooth(x / 34, y / 34, 1) * 0.6 + smooth(x / 11, y / 11, 2) * 0.4;
    const innen = x >= 0 && x < W && y >= 0 && y < H;
    if (innen) { const streif = Math.floor(y / 40) % 2 ? 1.05 : -0.05; set(x, y, rasen[clamp(Math.round(0.95 + streif + (n - 0.5) * 1.5 + bay * 0.55), 0, 3)]); }
    else set(x, y, rand[clamp(Math.round(1 + (n - 0.5) * 3.2 + bay * 0.7), 0, 2)]);
  }
  // Tufts and flowers. Few on the pitch, many around it.
  for (let i = 0; i < 1500; i++) { const x = hash2(i, 1, 5) * BREIT - RAND, y = hash2(i, 2, 5) * HOCH - OBEN, c = halm[i % 3 ? 0 : 1], innen = x > 0 && x < W && y > 0 && y < H; if (!innen && i % 2) continue; set(x, y, c); set(x, y - 1, c); if (i % 4 === 0) { set(x + 1, y, c); set(x + 2, y - 1, c); } }
  for (let i = 0; i < BREIT * HOCH * f.dicht * 0.12; i++) {
    const x = hash2(i, 3, 5) * BREIT - RAND, y = hash2(i, 4, 5) * HOCH - OBEN, innen = x > -4 && x < W + 4 && y > -4 && y < H + 4, c = blue[i % blue.length]; if (innen && i % 5) continue;
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + u, y + v, c); set(x, y, px(id === 'winter' ? '#ffffff' : id === 'laub' ? '#c9583a' : '#ffc83c')); set(x, y + 2, halm[0], 0.6);
  }
  // Patches of clover with flowers in them, mostly along the wings where they hide neither lines nor players.
  for (let i = 0; i < 26; i++) {
    const s = hash2(i, 21, 5), x = i % 2 ? 14 + s * 52 : W - 14 - s * 52, y = 16 + hash2(i, 22, 5) * (H - 32), r = 9 + hash2(i, 23, 5) * 9;
    for (let v = -r; v <= r; v++) for (let u = -r * 1.5; u <= r * 1.5; u++) { const q = Math.hypot(u / 1.5, v) / r + (smooth((x + u) / 5, (y + v) / 5, 17) - 0.5) * 0.7; if (q < 0.86 && BAYER[(Math.round(x + u) & 3) + (Math.round(y + v) & 3) * 4] / 16 > q - 0.12) set(x + u, y + v, halm[0], 0.3); }
    for (let k = 0; k < 4 + f.dicht * 130; k++) { const t = hash2(k, i, 31) * 6.28, q = Math.sqrt(hash2(k, i, 32)) * r, X = x + Math.cos(t) * q * 1.4, Y = y + Math.sin(t) * q; if (X < 12 || X > W - 13) continue; const c = blue[(k + i) % blue.length]; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(X + u, Y + v, c); set(X, Y, px(id === 'winter' ? '#ffffff' : '#ffc83c')); set(X, Y + 2, halm[0], 0.6); }
  }
  // Puddles, ice, leaves.
  const fill = (o: Oval, inner: Px[], edge: Px, spark: Px | null) => { for (let y = o.y - o.ry * 1.2; y < o.y + o.ry * 1.2; y++) for (let x = o.x - o.rx * 1.2; x < o.x + o.rx * 1.2; x++) { const r = ovalAt(o, x, y); if (r > 1.06) continue; const s = smooth((x + y * 0.8) / 12, y / 7, 11); set(x, y, r > 0.97 ? edge : inner[clamp(Math.floor((r < 0.6 ? 1.4 : 0.6) + (s - 0.4) * 1.6), 0, inner.length - 1)]); if (spark && r < 0.8 && (Math.round(x + y * 2) % 23 < 5) && s > 0.62) set(x, y, spark, 0.75); } };
  for (const o of land.pfuetzen) fill(o, ['#4f9fd0', '#5fb2de', '#74c4ea'].map(px), px('#3d7d58'), px('#e6fbff'));
  for (const o of land.eis) fill(o, ['#8fcdf0', '#a6dbf7', '#bbe7fc'].map(px), px('#f8fdff'), px('#ffffff'));
  for (const o of land.laub) for (let i = 0; i < 330; i++) { const t = hash2(i, 41, o.x) * 6.29, r = Math.sqrt(hash2(i, 42, o.x)) * (0.86 + hash2(Math.floor(t * 3), 43, o.y) * 0.2), x = o.x + Math.cos(t) * r * o.rx, y = o.y + Math.sin(t) * r * o.ry, c = blue[(i * 7) % blue.length]; set(x, y + 1, px('#7a4a35'), 0.4); set(x, y, c); set(x + 1, y, c); set(x, y - 1, c); if (i % 2) set(x - 1, y, c); }
  // Chalk, a little uneven as if drawn by paw.
  const punkt = (x: number, y: number) => { for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (hash2(Math.round(x + u), Math.round(y + v), 9) > 0.1) set(x + u, y + v, kreide, 0.88); };
  const linie = (ax: number, ay: number, bx: number, by: number) => { const l = Math.hypot(bx - ax, by - ay); for (let i = 0; i <= l; i++) { const t = i / l, w = (smooth(i / 26, ax + ay, 13) - 0.5) * 1.6; punkt(ax + (bx - ax) * t + (ax === bx ? w : 0), ay + (by - ay) * t + (ay === by ? w : 0)); } };
  const bogen = (x: number, y: number, r: number, from: number, to: number) => { for (let a = from; a <= to; a += 0.6 / r) punkt(x + Math.cos(a) * r, y + Math.sin(a) * r); };
  linie(8, 6, W - 10, 6); linie(8, H - 8, W - 10, H - 8); linie(8, 6, 8, H - 8); linie(W - 10, 6, W - 10, H - 8); linie(8, H / 2, W - 10, H / 2); bogen(CX, H / 2, 42, 0, 6.29); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (i * i + j * j < 6) set(CX + i, H / 2 + j, kreide);
  for (const [y, s] of [[6, 1], [H - 8, -1]] as const) { linie(CX - 74, y, CX - 74, y + s * 66); linie(CX + 74, y, CX + 74, y + s * 66); linie(CX - 74, y + s * 66, CX + 74, y + s * 66); bogen(CX, y + s * 66, 26, s > 0 ? 0.05 : Math.PI + 0.05, s > 0 ? Math.PI - 0.05 : Math.PI * 2 - 0.05); }
  for (const [x, y, a] of [[8, 6, 0], [W - 10, 6, 1], [W - 10, H - 8, 2], [8, H - 8, 3]] as const) bogen(x, y, 13, (a * Math.PI) / 2, ((a + 1) * Math.PI) / 2);
  // Boards. At the top we look at their front, at the bottom at their back.
  const latte = (x: number, y: number, w: number, h: number) => { for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) set(x + u, y + v, v === 0 ? b0 : v >= h - 2 ? b2 : (Math.floor((x + u) / 24) % 2 ? b0 : b1)); for (let u = 0; u < w; u++) if ((x + u) % 24 === 0) for (let v = 1; v < h; v++) set(x + u, y + v, b2); };
  latte(-6, -13, CX - GOAL + 2, 13); latte(CX + GOAL + 4, -13, CX - GOAL + 2, 13); latte(-6, H, CX - GOAL + 2, 9); latte(CX + GOAL + 4, H, CX - GOAL + 2, 9);
  for (let y = -12; y < H + 9; y++) for (let u = 0; u < 5; u++) { const seg = Math.floor(y / 24) % 2, c = u === 0 ? b0 : u === 4 ? b2 : seg ? b0 : b1; set(-6 + u, y, c); set(W + 1 + u, y, c); }
  for (let x = 0; x < W; x++) if (Math.abs(x - CX) > GOAL + 2) for (let v = 0; v < 4; v++) set(x, v, px('#1d2a3a'), 0.16 - v * 0.035);
  for (let y = 0; y < H; y++) for (let v = 0; v < 3; v++) set(v, y, px('#1d2a3a'), 0.13 - v * 0.035);
  return img;
}
/** Colour of the boards, for goals that grow over them. */
export const bodenFarbe = (id: PlatzId) => rgb(F[id].rasen[0]);
