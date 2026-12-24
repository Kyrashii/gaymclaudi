import { clamp, hash2, rgb, type Rgb } from '@kit';
import { CAVE, type Cave, type Critter } from '../sim/cave';
import { TILE, W } from '../sim/map';
import type { World } from '../sim/world';
import { clouds } from './ground';
import type { Hints, View } from './view';

/** The painted rock reaches far enough around the cave for every screen. In tiles. */
export const ROOM = { w: 35, h: 31 };
type C3 = [number, number, number];
const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], list = (...h: string[]) => h.map(hex);
const ROCK = [
  { floor: list('#8f6d59', '#9d7a64', '#aa8770', '#b7957d'), face: list('#5a4140', '#6d504a', '#806054'), top: list('#33283a', '#3b2e42'), rim: hex('#8d6a5a'), speck: list('#c9a987', '#7b5c4d') },
  { floor: list('#7278a2', '#8087b2', '#8e96c0', '#9da6cd'), face: list('#444677', '#53578b', '#666b9f'), top: list('#25264a', '#2d2f58'), rim: hex('#8a92cc'), speck: list('#c9d6ff', '#5f6591') },
  { floor: list('#85585f', '#946468', '#a27072', '#b07d7c'), face: list('#592f42', '#70404f', '#85505a'), top: list('#321c30', '#3c2238'), rim: hex('#c07a68'), speck: list('#ffb26a', '#6f454f') },
];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function paintCave(c: Cave): ImageData {
  const PW = ROOM.w * TILE, PH = ROOM.h * TILE, img = new ImageData(PW, PH), d = new Uint32Array(img.data.buffer), n = clouds(), L = ROCK[c.layer], pack = (k: C3, f = 1) => (0xff000000 | (Math.min(255, k[2] * f) << 16) | (Math.min(255, k[1] * f) << 8) | Math.min(255, k[0] * f)) >>> 0;
  const solid = new Uint8Array(PW * PH), wall = (x: number, y: number) => c.wall[y * W + x], N = (x: number, y: number) => n[(y & 255) * 256 + (x & 255)], off = c.floor * 37;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const wx = (x + 0.5) / TILE - 0.5 + (N(x * 3 + off, y * 3) - 0.5) * 0.6, wy = (y + 0.5) / TILE - 0.5 + (N(x * 3, y * 3 + 77 + off) - 0.5) * 0.6, x0 = Math.max(0, Math.floor(wx)), y0 = Math.max(0, Math.floor(wy)), fx = wx - x0, fy = wy - y0;
    solid[y * PW + x] = wall(x0, y0) * (1 - fx) * (1 - fy) + wall(x0 + 1, y0) * fx * (1 - fy) + wall(x0, y0 + 1) * (1 - fx) * fy + wall(x0 + 1, y0 + 1) * fx * fy > 0.5 ? 1 : 0;
  }
  const HIGH = 21;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x, v = N(x + off, y), dith = BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5, tone = clamp(Math.floor((v - 0.28) * 9 + dith * 0.45), 0, 3);
    if (!solid[i]) {
      let up = 0; for (let q = 1; q <= 7 && y >= q; q++) if (solid[i - PW * q]) { up = q; break; }
      const side = solid[i - 1] || solid[i + 1] || solid[i - 2] || solid[i + 2], r = hash2(x, y, 5);
      d[i] = r > 0.993 ? pack(L.speck[0]) : r < 0.012 ? pack(L.speck[1]) : pack(L.floor[tone], up && up < 4 ? 0.62 : up ? 0.8 : side ? 0.84 : 1);
      continue;
    }
    let down = 0; for (let q = 1; q <= HIGH && y + q < PH; q++) if (!solid[i + PW * q]) { down = q; break; }
    if (down) {
      // The face of the rock: layers that wobble, bright along the edge on top.
      const h = HIGH - down, band = Math.floor((h + Math.sin(x * 0.13 + off) * 2 + N(x * 2, y) * 5) / 5), crack = hash2(Math.floor((x + band * 4) / 9), band, off) > 0.72 && (x + band * 4) % 9 === 0;
      d[i] = h < 2 ? pack(L.rim) : crack ? pack(L.face[0], 0.8) : pack(L.face[band % 3 === 0 ? 0 : hash2(x >> 2, band, 3) > 0.6 ? 2 : 1], down < 3 ? 0.75 : 1);
    } else { const low = y > 1 && !solid[i - PW] ? 1 : 0; d[i] = low ? pack(L.rim, 0.8) : hash2(x >> 1, y >> 1, 9) > 0.985 ? pack(L.face[0]) : pack(L.top[v > 0.5 ? 1 : 0]); }
  }
  return img;
}

const GLOW: Rgb[] = [rgb('#7de8b0'), rgb('#a9a2ff'), rgb('#ff9a4a')], WARM = rgb('#ffcf8a'), SHADOW = rgb('#141022'), WHITE = rgb('#ffffff'), ORE: Record<string, Rgb> = { kupfererz: rgb('#ff9d5c'), silbererz: rgb('#d9ecff'), sonnengold: rgb('#ffd84a'), amethyst: rgb('#c58bff'), rubin: rgb('#ff5f78'), mondstein: rgb('#a5f2ff'), kristall: rgb('#e79bf0') };
export const oreColor = (id: string) => ORE[id] ?? rgb('#b3adc2');
const clipOf = (c: Critter) => (c.mood === 'froh' ? 'happy' : c.kind === 'flatterohr' ? 'fly' : c.mood === 'rollt' ? 'roll' : c.mood === 'stutzt' ? 'curl' : c.mood === 'benommen' ? 'dizzy' : c.moving ? 'walk' : 'idle');

/** Draws one floor of the mine with everybody in it. */
export function drawCave(v: View, w: World, dt: number, o: Hints, cx: number, cy: number) {
  const { r } = v, c = w.cave!, s = w.s, glow = GLOW[c.layer], t = v.t, things: { y: number; draw(): void }[] = [], add = (y: number, draw: () => void) => things.push({ y, draw });
  const still = (sheet: string, frame = 0) => { const f = Object.values(r.atlas.json.sheets[sheet].clips)[0].frames[0]; return f[Math.min(f.length - 1, frame)]; };
  const pose = (x: number, y: number, sheet: string, dx = 0, shade = 0, frame = 0) => { if (shade) r.disc(x * TILE + 1, y * TILE - 1, shade, shade * 0.4, SHADOW, 0.3); add(y, () => r.sprite(still(sheet, frame), x * TILE + dx, y * TILE)); };
  const pit = (q: number) => 0.94 + Math.sin(t * 6 + q * 3) * 0.05;

  /* what grows out of the walls */
  for (let y = CAVE.y + 1; y < CAVE.y + CAVE.h - 1; y++) for (let x = CAVE.x; x < CAVE.x + CAVE.w; x++) {
    const i = y * W + x; if (!c.wall[i] || c.wall[i + W] || i === c.start - W) continue;
    const q = hash2(x, y, c.seed % 9973); if (q > 0.3) continue;
    pose(x + 0.5, y + 1.02, `wuchs-${c.layer}`, 0, 0, Math.floor(q * 10)); r.light((x + 0.5) * TILE, (y + 0.7) * TILE, 46, glow, 0.75 * pit(q * 20), 0.5);
  }
  const sx = (c.start % W) + 0.5, sy = Math.floor(c.start / W);
  pose(sx, sy + 0.12, 'leiter'); r.light(sx * TILE, (sy - 0.6) * TILE, 70, rgb('#fff1c4'), 0.8, 0.6);
  if (c.ladder.open) { const x = (c.ladder.tile % W) + 0.5, y = Math.floor(c.ladder.tile / W) + 0.78; r.sprite(still('loch'), x * TILE, y * TILE); r.light(x * TILE, (y - 0.3) * TILE, 40, WARM, 0.6 * pit(1), 0.4); }
  if (c.fire) { const x = (c.fire % W) + 0.5, y = Math.floor(c.fire / W) + 0.8, warm = !s.daily[`feuer${c.floor}`]; pose(x, y, 'lagerfeuer', 0, 11, Math.floor(t * 9) % 4); r.light(x * TILE, (y - 0.5) * TILE, 150, rgb('#ffb05c'), 1.15 * pit(2), 0.5); if (warm && !o.title) v.bubble(things, x, y - 1.5, 'puste', y); if (Math.random() < dt * 5) v.bit({ x: (x + (Math.random() - 0.5) * 0.4) * TILE, y: (y - 0.7) * TILE, vy: -22, vx: (Math.random() - 0.5) * 10, c: rgb('#ffb84d'), life: 0.9 }); }
  if (c.chest) {
    const x = (c.chest.tile % W) + 0.5, y = Math.floor(c.chest.tile / W) + 0.8;
    if (c.chest.heart) { const beat = Math.max(0, Math.sin(t * 2.4)) ** 6; r.disc(x * TILE, y * TILE - 1, 12, 5, SHADOW, 0.3); add(y, () => r.sprite(still('deko-bergherz'), x * TILE, y * TILE, { sx: 1 + beat * 0.09, sy: 1 + beat * 0.09 })); r.light(x * TILE, (y - 0.6) * TILE, 120 + beat * 40, rgb('#ff6f8f'), 0.9 + beat * 0.6, 0.5); }
    else { pose(x, y, c.chest.open ? 'truhe-auf' : 'truhe', 0, 11); if (!c.chest.open) { r.light(x * TILE, (y - 0.4) * TILE, 44, WARM, 0.55, 0.5); if (Math.random() < dt * 1.6) v.bit({ x: (x + Math.random() - 0.5) * TILE, y: (y - Math.random()) * TILE, vy: -6, c: rgb('#ffcf4a'), kind: 'spark', life: 0.6 }); } }
  }
  for (const [i, look] of c.shrooms) { const x = (i % W) + 0.5, y = Math.floor(i / W) + 0.75; pose(x, y, 'leuchtpilze', 0, 6, look); r.light(x * TILE, (y - 0.3) * TILE, 42, rgb('#7df0d0'), 0.8 * pit(x), 0.4); }
  for (const [i, k] of c.rocks) {
    const x = (i % W) + 0.5, y = Math.floor(i / W) + 0.82, q = v.shakes.get(i) ?? 0, dx = q > 0 ? Math.round(Math.sin(q * 60) * 1.6) : k.crab && Math.sin(t * 1.1 + i) > 0.985 ? 1 : 0;
    pose(x, y, k.kind === 'stein' ? `brocken-${c.layer}` : k.kind === 'kristall' ? 'kristallfels' : `erz-${k.kind}`, dx, 10, k.look + (k.hits ? 3 : 0));
    if (k.kind !== 'stein') { r.light(x * TILE, (y - 0.4) * TILE, 26, oreColor(k.kind), 0.5, 0.5); if (Math.random() < dt * 0.35) v.bit({ x: (x + (Math.random() - 0.5) * 0.8) * TILE, y: (y - 0.2 - Math.random() * 0.6) * TILE, c: WHITE, kind: 'spark', life: 0.5 }); }
  }
  for (const [i, q] of v.shakes) if (q - dt <= 0) v.shakes.delete(i); else v.shakes.set(i, q - dt);

  for (const k of c.critters) {
    const l = v.frame(k.kind, clipOf(k), k.t, k.kind === 'flatterohr' ? Math.PI / 2 - Math.sign(Math.cos(k.face)) * 0.6 : k.face), fly = k.kind === 'flatterohr', z = fly ? 13 + Math.sin(k.t * 5) * 3 : 0, dx = k.mood === 'stutzt' ? Math.round(Math.sin(k.t * 60)) : 0;
    r.disc(k.x * TILE, k.y * TILE - 1, fly ? 5 : 8, fly ? 2 : 3.2, SHADOW, 0.3);
    add(k.y, () => r.sprite(l.frame, k.x * TILE + dx, k.y * TILE - z, { flip: l.flip }));
    r.light(k.x * TILE, (k.y - 0.4) * TILE, 34, WHITE, 0.35, 0.5);
    if (k.mood === 'stutzt') r.onTop(() => { r.rect(k.x * TILE, k.y * TILE - 24, 2, 5, rgb('#ffcf4a')); r.rect(k.x * TILE, k.y * TILE - 19, 2, 2, rgb('#ffcf4a')); });
    if (k.mood === 'froh' && Math.random() < dt * 0.8) v.bit({ x: k.x * TILE, y: k.y * TILE - 14 - z, vy: -14, c: rgb('#ff8fae'), kind: 'heart', life: 0.8 });
    if (k.mood === 'rollt' && Math.random() < dt * 30) v.bit({ x: k.x * TILE, y: k.y * TILE, vz: 16, g: 40, c: rgb('#d9c4b0'), size: 2, life: 0.35 });
  }
  v.cat(w, dt, things, false); v.pip(w, dt, things);
  if (c.safe > 0 && Math.sin(t * 40) > 0.2) r.light(s.x * TILE, (s.y - 0.5) * TILE, 30, rgb('#ff8f8f'), 0.6, 0.4);
  const lamp = !!s.gear.lampe; r.light(s.x * TILE, (s.y - 0.7) * TILE, lamp ? 190 : 118, WARM, (lamp ? 1.1 : 0.95) * pit(0), 0.75);
  things.sort((a, b) => a.y - b.y); for (const q of things) q.draw();
  v.particles(dt);
  /* dust in the lamp light */
  r.onTop(() => { for (let i = 0; i < 16; i++) { const x = (hash2(i, 1, 3) * v.w + t * (3 + i % 4) - cx * 0.6) % v.w, y = (hash2(i, 2, 3) * v.h - t * (2 + i % 3) - cy * 0.6) % v.h; r.rectAt((x + v.w) % v.w, (y + v.h) % v.h, 1, 1, glow, 0.25 + Math.sin(t + i) * 0.2); } v.marks(o); });
  const base = lamp ? 0.58 : 0.46;
  r.end({ ambient: [base, base * 0.95, base * 1.3], haze: [0.03, 0.02, 0.05], vignette: 0.3, fade: v.curtain, fadeTo: [0.05, 0.03, 0.08] });
}
