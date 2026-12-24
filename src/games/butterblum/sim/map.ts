/** The valley: one fixed map, laid out by hand and roughened by a stable hash. Units are tiles. */
import { hash2 } from '@kit/math';
import type { BuildId, WishId } from './data';

export const TILE = 20, W = 76, H = 66;
export enum T { Wald, Gras, Weg, Wasser, Sand, Platz, Steg, Fels, Wand }
export const at = (x: number, y: number) => Math.floor(y) * W + Math.floor(x);
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;

export const terrain = new Uint8Array(W * H);
const rough = (x: number, y: number, s: number) => (hash2(x, y, s) - 0.5) * 0.9;
const paint = (t: T, f: (x: number, y: number) => boolean, over?: T[]) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((!over || over.includes(terrain[y * W + x])) && f(x + 0.5, y + 0.5)) terrain[y * W + x] = t; };
const oval = (cx: number, cy: number, rx: number, ry: number, r = 0.12) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + rough(Math.floor(x), Math.floor(y), 3) * r * 2;
const rect = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) => x > x0 && x < x1 && y > y0 && y < y1;
const road = (w: number, ...p: [number, number][]) => (x: number, y: number) => { for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < w) return true; } return false; };

const riverX = (y: number) => 36.2 + Math.sin(y / 5.2) * 1.1;
export const POND = { x: 24.5, y: 10, rx: 3.6, ry: 2.4 };
/* open land */
paint(T.Gras, rect(5, 21, 34, 46)); paint(T.Gras, oval(19, 45, 14, 3)); paint(T.Gras, oval(18, 11, 14.5, 7.6)); paint(T.Gras, rect(16, 16, 21, 24));
paint(T.Gras, oval(55, 30, 17.5, 14.5)); paint(T.Gras, oval(46, 13, 7, 4)); paint(T.Gras, rect(45, 12, 50, 22)); paint(T.Gras, oval(55, 45, 9, 5)); paint(T.Gras, rect(30, 10.5, 44, 13.5)); paint(T.Gras, oval(41, 41, 4.6, 4.5));
/* quarry behind a rock wall */
paint(T.Wand, oval(63, 9, 10, 7.2, 0.05)); paint(T.Fels, oval(63, 9, 8, 5.2, 0.08)); paint(T.Fels, rect(60, 12, 63, 17.5)); paint(T.Gras, rect(59, 16.5, 64, 20), [T.Wald, T.Wand]);
/* sea and beach */
paint(T.Sand, (x, y) => y > 51 + Math.sin(x / 6) * 0.8 && x > 6 && x < 71); paint(T.Wasser, (x, y) => y > 56.5 + Math.sin(x / 7 + 1) * 1.3);
paint(T.Sand, rect(52, 49.5, 57, 54), [T.Wald]);
/* river, creek, pond */
paint(T.Wasser, (x, y) => Math.abs(x - riverX(y)) < 1.75 && y < 58); paint(T.Wasser, (x, y) => Math.abs(y - 49 - Math.sin(x / 5) * 0.6) < 1.15 && x < 73); paint(T.Wasser, oval(POND.x, POND.y, POND.rx, POND.ry, 0));
/* roads */
paint(T.Weg, road(0.8, [9.5, 28.5], [20, 29.5], [33, 29.5]), [T.Gras]); paint(T.Weg, road(0.75, [18.5, 29.5], [18.5, 16], [20, 13]), [T.Gras]);
paint(T.Weg, road(0.8, [38, 29.5], [55, 30.5]), [T.Gras]); paint(T.Weg, road(0.75, [55, 30], [55, 21.5], [61.5, 18.5]), [T.Gras]); paint(T.Weg, road(0.75, [55, 30], [54.5, 47.5]), [T.Gras]);
paint(T.Weg, road(0.7, [55, 31], [47, 38.5], [41, 42.5]), [T.Gras]); paint(T.Weg, road(0.7, [55, 31], [64, 38.5]), [T.Gras]); paint(T.Weg, road(0.7, [48, 25], [55, 30], [62, 25]), [T.Gras]); paint(T.Weg, road(0.7, [55, 30], [68, 31]), [T.Gras]); paint(T.Weg, road(0.7, [62, 25], [68, 23]), [T.Gras]);
paint(T.Weg, road(0.6, [30, 12], [44, 12.5], [47.5, 20], [48, 25]), [T.Gras]);
paint(T.Platz, oval(55, 30.5, 5.6, 4.4, 0.04));
/* bridges and the pier */
paint(T.Steg, rect(33, 28.4, 40, 30.6), [T.Wasser]); paint(T.Steg, rect(33, 11.5, 40, 13), [T.Wasser]); paint(T.Steg, rect(37, 43, 40, 44.6), [T.Wasser]);
export const SEA_BRIDGE: number[] = [];
for (let y = 46; y < 53; y++) for (let x = 53; x < 56; x++) if (terrain[y * W + x] === T.Wasser) SEA_BRIDGE.push(y * W + x);

/* ------------------------------------------------ fields */
export type FieldId = 1 | 2 | 3 | 4;
export const FIELDS: Record<FieldId, { x: number; y: number; w: number; h: number; needs?: BuildId }> = {
  1: { x: 7, y: 32, w: 8, h: 5 }, 2: { x: 17, y: 32, w: 8, h: 5, needs: 'feld2' }, 3: { x: 7, y: 39, w: 8, h: 5, needs: 'feld3' }, 4: { x: 18, y: 40, w: 6, h: 4, needs: 'glasgarten' },
};
export const fieldAt = new Uint8Array(W * H);
for (const [id, f] of Object.entries(FIELDS)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) fieldAt[(f.y + y) * W + f.x + x] = Number(id);
/** The home acre: decor may stand here. */
export const isYard = (x: number, y: number) => x >= 5 && x < 33 && y >= 22 && y < 47;
export const PASTURE = { x0: 23.2, y0: 24.2, x1: 32.4, y1: 27.4 };

/* ------------------------------------------------ buildings and fixtures */
export interface Site {
  id: string; sheet: string; /** Middle of the front edge. */ x: number; y: number; /** Solid tiles: width, depth. */ w: number; d: number;
  build?: BuildId; wish?: WishId; /** Wish that removes it. */ until?: WishId; label: string;
}
export const SITES: Site[] = [
  { id: 'haus', sheet: 'hof', x: 9.5, y: 27.5, w: 5, d: 2, label: 'Dein Haus' },
  { id: 'kiste', sheet: 'verkaufskiste', x: 13.5, y: 28, w: 1, d: 1, label: 'Verkaufskiste' },
  { id: 'einmachkueche', sheet: 'einmachkueche', x: 6.5, y: 30.9, w: 1, d: 1, build: 'einmachkueche', label: 'Einmachküche' },
  { id: 'kaeserei', sheet: 'kaeserei', x: 15.5, y: 25.9, w: 1, d: 1, build: 'kaeserei', label: 'Hofküche' },
  { id: 'webstuhl', sheet: 'webstuhl', x: 20.5, y: 27.9, w: 1, d: 1, build: 'webstuhl', label: 'Webstuhl' },
  { id: 'bienenstock', sheet: 'bienenstock', x: 14, y: 23.6, w: 2, d: 1, build: 'bienenstock', label: 'Bienenstöcke' },
  { id: 'huehnerstall', sheet: 'huehnerstall', x: 25, y: 23.9, w: 3, d: 2, build: 'huehnerstall', label: 'Hühnerstall' },
  { id: 'stall', sheet: 'stall', x: 30, y: 23.9, w: 4, d: 2, build: 'stall', label: 'Weidestall' },
  { id: 'laden', sheet: 'laden', x: 48, y: 24.5, w: 4, d: 2, label: 'Wilmas Laden' },
  { id: 'baeckerei', sheet: 'baeckerei', x: 62, y: 24.5, w: 4, d: 2, label: 'Brunos Backstube' },
  { id: 'werkstatt', sheet: 'werkstatt', x: 46, y: 38, w: 4, d: 2, label: 'Balduins Werkstatt' },
  { id: 'gehege', sheet: 'gehege', x: 65, y: 38, w: 4, d: 2, label: 'Gerlindes Gehege' },
  { id: 'hoehle', sheet: 'hoehle', x: 54.5, y: 20, w: 4, d: 2, label: 'Grabos Schmiede' },
  { id: 'fischerhuette', sheet: 'fischerhuette', x: 41, y: 41.5, w: 3, d: 2, label: 'Ottilies Hütte' },
  { id: 'turm', sheet: 'turm', x: 69, y: 30, w: 3, d: 2, label: 'Eulalias Baumturm' },
  { id: 'baum', sheet: 'wunschbaum', x: 55, y: 31, w: 3, d: 2, label: 'Der Butterblumenbaum' },
  { id: 'brett', sheet: 'brett', x: 51.5, y: 28, w: 2, d: 1, label: 'Zettelbrett' },
  { id: 'brunnen', sheet: 'brunnen', x: 59, y: 34.9, w: 2, d: 1, label: 'Wunschbrunnen' },
  { id: 'muehle', sheet: 'muehle', x: 69, y: 22.5, w: 3, d: 2, label: 'Windmühle' },
  { id: 'geroell', sheet: 'geroell', x: 61.5, y: 15.9, w: 3, d: 1, until: 'steinbruch', label: 'Geröll' },
  { id: 'stollen', sheet: 'stollen', x: 58.5, y: 18, w: 3, d: 2, label: 'Der alte Stollen' },
  { id: 'absperrung', sheet: 'absperrung', x: 54.5, y: 47.2, w: 3, d: 1, until: 'bruecke', label: 'Kaputte Brücke' },
  { id: 'tafel', sheet: 'tafel', x: 55, y: 34.6, w: 4, d: 1, label: 'Festtafel' },
];
export const site = (id: string) => SITES.find((s) => s.id === id)!;
export const SITE_TILES = (s: Site) => { const out: number[] = [], x0 = Math.round(s.x - s.w / 2), y1 = Math.ceil(s.y) - 1; for (let y = y1 - s.d + 1; y <= y1; y++) for (let x = x0; x < x0 + s.w; x++) out.push(y * W + x); return out; };

/** Where people stand. */
export const SPOTS: Record<string, [number, number]> = {
  laden: [49.9, 25.4], baeckerei: [60.2, 25.4], werkstatt: [48.3, 38.6], gehege: [62.6, 38.8], hoehle: [56.9, 20.6], fischerhuette: [42.8, 42.3], turm: [67.2, 31.2], steg: [39.2, 43.8],
  platzN: [54, 27.3], platzS: [52.5, 33.6], platzW: [50.6, 31], platzO: [59.4, 30.4], baum: [57.4, 31.8], teich: [21, 12.6], hofbruecke: [32, 30.4], steinbruch: [59, 18.6], wald: [15.5, 13],
  fest1: [51.6, 33], fest2: [52.6, 35.5], fest3: [54, 36], fest4: [56, 36], fest5: [57.6, 35.8], fest6: [58.6, 33], fest7: [57.4, 31.8],
};
export const START: [number, number] = [9.5, 28.6];

/* ------------------------------------------------ plants and stones */
export type NodeKind = 'baum' | 'fels' | 'gras' | 'kristall' | 'ast';
export interface Wood { x: number; y: number; look: number }
/** Trees of the dense wood, only scenery. */
export const wood: Wood[] = [];
export const nodes = new Map<number, NodeKind>();
/** Bushes, flowers and tufts without any function. */
export const flora: { x: number; y: number; kind: 'busch' | 'blume' | 'halm' | 'schilf' | 'pilz'; look: number }[] = [];
export const wildSpots: { wald: number[]; strand: number[] } = { wald: [], strand: [] };
export const lamps: [number, number][] = [[50.2, 27.3], [59.8, 27.3], [50, 34.2], [60.4, 33.4], [44, 28.3], [40.6, 31], [32.4, 28.3], [24.4, 30.8], [54, 42], [64.5, 31.9], [56.3, 24], [17.2, 25], [19.8, 19], [49, 22], [43, 11.4], [52.4, 46]];

/** Trees that only stand there and look good, in the village and along the roads. */
export const grove: Wood[] = [];
/** Small furniture of the village. */
export const props: { x: number; y: number; sheet: string }[] = [];
/** Flower beds around the great tree, once the wish for the village garden is fulfilled. */
export const beds: { x: number; y: number; look: number }[] = [];
const smooth = (x: number, y: number, s: number, c = 5) => { const u = x / c, v = y / c, i = Math.floor(u), j = Math.floor(v), a = (u - i) ** 2 * (3 - 2 * (u - i)), b = (v - j) ** 2 * (3 - 2 * (v - j)), h = (p: number, q: number) => hash2(p, q, s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };

const taken = new Set<number>();
for (const s of SITES) for (const t of SITE_TILES(s)) { taken.add(t); taken.add(t + W); }
for (const [x, y] of [...Object.values(SPOTS), ...lamps]) taken.add(at(x, y));
const near = (x: number, y: number, t: T, r: number) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inside(x + i, y + j) && terrain[at(x + i, y + j)] === t) return true; return false; };
for (const [x, y, sheet] of [[45.5, 24.7, 'blumenkuebel'], [59.5, 24.7, 'blumenkuebel'], [43.5, 38.2, 'blumenkuebel'], [67.5, 38.2, 'blumenkuebel'], [51.5, 20.2, 'gartenlampe'], [66.5, 29.7, 'vogelhaus'], [59.5, 28.7, 'bank'], [49.5, 32.7, 'bank'], [21.5, 14.7, 'bank'], [43.5, 41.7, 'blumenkuebel'], [53.5, 50.7, 'bank']] as const) { props.push({ x, y, sheet: `deko-${sheet}` }); taken.add(at(x, y)); }
const isForest = (x: number, y: number) => y < 19 && x < 33;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, t = terrain[i], r = hash2(x, y, 11), q = hash2(x, y, 12);
  if (t === T.Wald) { if ((x + (y >> 1)) % 2 === 0 && r > 0.12 && !near(x, y, T.Wasser, 1)) wood.push({ x: x + 0.5 + (q - 0.5) * 0.7, y: y + 0.6 + (r - 0.5) * 0.5, look: Math.floor(hash2(x, y, 13) * 8) }); continue; }
  if (t === T.Sand) { if (!near(x, y, T.Wasser, 1)) wildSpots.strand.push(i); continue; }
  if (t === T.Fels) { if (y < 13 && r < 0.17) nodes.set(i, q < 0.42 ? 'kristall' : 'fels'); continue; }
  if (t !== T.Gras || taken.has(i)) continue;
  if (isForest(x, y)) {
    if (near(x, y, T.Weg, 0)) continue;
    if (r < 0.12 && !near(x, y, T.Wasser, 1)) nodes.set(i, 'baum');
    else if (r < 0.17) nodes.set(i, 'fels');
    else if (r < 0.27) nodes.set(i, 'gras');
    else if (r < 0.31) nodes.set(i, 'ast');
    else { wildSpots.wald.push(i); if (r > 0.93) flora.push({ x: x + 0.5, y: y + 0.7, kind: q > 0.5 ? 'pilz' : 'busch', look: Math.floor(q * 20) }); }
  }
  const pond = near(x, y, T.Wasser, 1);
  if (pond && r > 0.62) { flora.push({ x: x + 0.3 + q * 0.4, y: y + 0.8, kind: 'schilf', look: Math.floor(q * 9) }); continue; }
  if (!isForest(x, y) && !fieldAt[i] && !nodes.has(i)) {
    if (x < 34 && y > 21) { if (r < 0.035 && y > 30 && !fieldAt[i + 1] && !fieldAt[i - 1]) nodes.set(i, q < 0.5 ? 'gras' : 'baum'); }
    else if (r < 0.05 && near(x, y, T.Wald, 1)) nodes.set(i, 'gras');
  }
  if (fieldAt[i] || nodes.has(i)) continue;
  const meadow = smooth(x, y, 21), away = !near(x, y, T.Weg, 1) && !near(x, y, T.Platz, 1) && !near(x, y, T.Wasser, 1), free = ![-1, 0, 1].some((j) => [-1, 0, 1].some((k) => taken.has(i + j * W + k)));
  if (x > 39 && away && free && (x * 2 + y) % 3 === 0 && smooth(x, y, 22, 4) > 0.42 && r < 0.62) { grove.push({ x: x + 0.5 + (q - 0.5) * 0.3, y: y + 0.75, look: Math.floor(hash2(x, y, 13) * 5) }); taken.add(i); continue; }
  if (x > 34 && away && free && r > 0.86) { flora.push({ x: x + 0.5, y: y + 0.7, kind: 'busch', look: 0 }); continue; }
  // Flowers grow in patches, tufts in between.
  const many = meadow > 0.6 ? 3 : meadow > 0.5 ? 1 : 0;
  for (let k = 0; k < many; k++) { const u = hash2(x, y, 50 + k), v = hash2(x, y, 60 + k); if (u + v * 0.3 > 0.45) flora.push({ x: x + 0.1 + u * 0.8, y: y + 0.15 + v * 0.8, kind: k === 1 ? 'halm' : 'blume', look: Math.floor(smooth(x, y, 23, 7) * 9 + u) }); }
  if (!many && q > 0.84) flora.push({ x: x + 0.2 + r * 0.6, y: y + 0.3 + r * 0.6, kind: 'halm', look: Math.floor(r * 97) });
}
for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283, x = 55 + Math.cos(a) * (6 + (i % 2) * 0.35), y = 30.7 + Math.sin(a) * (4.75 + (i % 2) * 0.3); if (terrain[at(x, y)] !== T.Weg && terrain[at(x, y)] !== T.Wald && !taken.has(at(x, y))) beds.push({ x, y, look: i }); }
/** What lies on the first field when Pip arrives. */
export const debris: [number, NodeKind][] = [];
{ const f = FIELDS[1]; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const r = hash2(x, y, 40); if (r < 0.36 && !(x > 1 && x < 6 && y < 2)) debris.push([(f.y + y) * W + f.x + x, r < 0.14 ? 'ast' : r < 0.24 ? 'fels' : 'gras']); } }

/** Fence around the pasture, as tiles. */
export const fence: number[] = [];
for (let x = 22; x < 34; x++) if (x !== 27 && x !== 28) fence.push(28 * W + x);
for (let y = 24; y < 28; y++) fence.push(y * W + 22);

export function walkable(t: number) { const k = terrain[t]; return k !== T.Wald && k !== T.Wasser && k !== T.Wand; }
export const isWater = (t: number) => terrain[t] === T.Wasser;
export function waterKind(x: number, y: number): 'fluss' | 'teich' | 'meer' { return y > 53 ? 'meer' : Math.hypot(x - POND.x, y - POND.y) < 6 ? 'teich' : 'fluss'; }

/* Finds that a ring of trees and stones would lock in are no finds. */
{
  const seen = new Uint8Array(W * H), todo = [at(...START)];
  for (const t of todo) for (const n of [t - 1, t + 1, t - W, t + W]) if (!seen[n] && walkable(n) && !['baum', 'fels', 'kristall'].includes(nodes.get(n) ?? '')) { seen[n] = 1; todo.push(n); }
  wildSpots.wald = wildSpots.wald.filter((t) => seen[t]);
  wildSpots.strand = wildSpots.strand.filter((t) => t % W > 40);
}
