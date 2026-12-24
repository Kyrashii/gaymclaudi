import { clamp, hash2, rgb, type Rgb } from '@kit';
import { HOME, furniture, furnitureOf, type Home } from '../sim/home';
import { TILE, W } from '../sim/map';
import type { World } from '../sim/world';
import { ROOM } from './cave';
import type { Hints, View } from './view';

type C3 = [number, number, number];
const hex = (h: string): C3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const X0 = HOME.x * TILE, Y0 = HOME.y * TILE, WALL = 50, mod = (a: number, b: number) => ((a % b) + b) % b;
type Tile = (x: number, y: number) => C3;
const pal = (...h: string[]) => h.map(hex);
const boards = (h: string[], wide = 10): Tile => { const c = pal(...h); return (x, y) => { const row = Math.floor(y / wide), u = x + row * 37, n = Math.floor(u / 46), v = mod(y, wide); return v === 0 || mod(u, 46) === 0 ? c[0] : v === 1 ? c[3] : hash2(Math.floor(u / 9), y, 3) > 0.9 ? c[1] : c[hash2(n, row, 1) > 0.5 ? 1 : 2]; }; };
const FLOOR: Record<string, Tile> = {
  dielen: boards(['#9a6440', '#c08a5a', '#c99566', '#d6a676']), hell: boards(['#c7a274', '#e6c796', '#eed3a6', '#f6e2ba'], 12),
  fliesen: (x, y) => { const [a, b, g, l] = pal('#f3ead8', '#a9cfc8', '#cdbfa8', '#ffffff'), u = mod(x, 20), v = mod(y, 20); return !u || !v ? g : u === 1 || v === 1 ? l : (Math.floor(x / 20) + Math.floor(y / 20)) % 2 ? a : b; },
  fisch: (x, y) => { const c = pal('#8a5638', '#b27a4c', '#c28a58', '#d29c68'), col = Math.floor(x / 16), u = mod(x, 16), s = col % 2 ? u : 16 - u, v = y + s, row = Math.floor(v / 8); return u === 0 || mod(v, 8) === 0 ? c[0] : c[1 + Math.floor(hash2(col, row, 6) * 3)]; },
  rosa: (x, y) => { const c = pal('#f4bcc8', '#fbd3da', '#fff0ee', '#e79fb0'), u = mod(x + (Math.floor(y / 20) % 2) * 10, 20) - 10, v = mod(y, 20) - 10, d = Math.abs(u) + Math.abs(v); return d < 4 ? c[2] : d === 4 ? c[3] : Math.floor((x + y) / 20) % 2 ? c[0] : c[1]; },
  moos: (x, y) => { const c = pal('#6ea653', '#7cb55d', '#8cc46a', '#a3d67c'), n = hash2(x >> 2, y >> 2, 4), m = hash2(x, y, 8); return m > 0.992 ? hex('#fff3b0') : m > 0.985 ? hex('#ffb0c8') : c[n > 0.82 ? 3 : n > 0.5 ? 2 : n > 0.2 ? 1 : 0]; },
};
const PAPER: Record<string, Tile> = {
  creme: (x, y) => { const c = pal('#f6e3bd', '#efd8ac', '#f9ebcc'); return mod(x, 12) === 6 && mod(y + (Math.floor(x / 12) % 2) * 6, 12) === 5 ? c[1] : hash2(x >> 3, y >> 3, 2) > 0.8 ? c[2] : c[0]; },
  streifen: (x) => { const c = pal('#ffe9e2', '#f7b7bd', '#f19aa6'), u = mod(x, 16); return u < 7 ? c[1] : u === 7 || u === 15 ? c[2] : c[0]; },
  blumen: (x, y) => { const c = pal('#dcefe6', '#ff9db0', '#ffd76a', '#8cc49a'), u = mod(x + (Math.floor(y / 14) % 2) * 9, 18) - 9, v = mod(y, 14) - 7, d = Math.abs(u) + Math.abs(v); return !u && !v ? c[2] : d <= 2 && d ? c[1] : u === 0 && v > 2 && v < 6 ? c[3] : u === 1 && v === 4 ? c[3] : c[0]; },
  herbst: (x, y) => { const c = pal('#f3d9a4', '#d98a4a', '#b9603a', '#8fa35a'), k = Math.floor(x / 13), j = Math.floor(y / 11), u = mod(x, 13) - 6, v = mod(y, 11) - 5, h = hash2(k, j, 5); return h > 0.4 && Math.abs(u) + Math.abs(v) * 1.4 < 4.5 ? (u === v ? c[2] : c[h > 0.75 ? 3 : 1]) : c[0]; },
  karo: (x, y) => { const c = pal('#fbf3e2', '#bcd6ea', '#8db6d8'), a = mod(x, 14) < 5, b = mod(y, 14) < 5; return a && b ? c[2] : a || b ? c[1] : c[0]; },
  sterne: (x, y) => { const c = pal('#3b4a86', '#445596', '#ffe48a', '#a9b9ee'), k = Math.floor(x / 11), j = Math.floor(y / 11), q = hash2(k, j, 9), u = mod(x, 11) - 5, v = mod(y, 11) - 5; return q > 0.72 && (u === 0 || v === 0) && Math.abs(u) + Math.abs(v) < 3 ? c[2] : q < 0.25 && !u && !v ? c[3] : c[hash2(x >> 4, y >> 4, 1) > 0.6 ? 1 : 0]; },
};
const swatch = (f: Tile, w = 48, h = 48) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d')!, i = q.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) i.data.set([...f(x + 100, y + 100), 255], (y * w + x) * 4); q.putImageData(i, 0, 0); return c; };
/** A little sample for the catalogue. */
export const sample = (kind: 'paper' | 'floor', id: string) => swatch((kind === 'paper' ? PAPER : FLOOR)[id]);

export function paintHome(r: Home): ImageData {
  const PW = ROOM.w * TILE, PH = ROOM.h * TILE, img = new ImageData(PW, PH), d = img.data, rw = r.w * TILE, rh = r.h * TILE, floor = FLOOR[r.s.floor], paper = PAPER[r.s.paper], door = HOME.door * TILE;
  const put = (x: number, y: number, c: C3, f = 1) => { const i = (y * PW + x) * 4; d[i] = Math.min(255, c[0] * f); d[i + 1] = Math.min(255, c[1] * f); d[i + 2] = Math.min(255, c[2] * f); d[i + 3] = 255; };
  const dark = hex('#2b2136'), dark2 = hex('#30263d'), wood = pal('#7d4d34', '#a56a45', '#c48a5c', '#e0ab78'), mat = pal('#b8504a', '#d9695c', '#f4d9a8');
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const u = x - X0, v = y - Y0, out = u < 0 || u >= rw;
    if (!out && v >= 0 && v < rh) {
      const edge = v < 3 ? 0.66 : v < 7 ? 0.84 : u < 3 || u >= rw - 3 ? 0.86 : 1; put(x, y, floor(u, v), edge);
    } else if (!out && v < 0 && v >= -WALL) {
      if (v >= -7) put(x, y, v === -7 ? wood[3] : v >= -2 ? wood[0] : wood[2]); else if (v < -WALL + 5) put(x, y, v < -WALL + 1 ? wood[3] : v < -WALL + 4 ? wood[1] : wood[0]); else put(x, y, paper(u, v + 200), v < -WALL + 9 ? 0.86 : 1);
    } else if (u >= door - 2 && u < door + TILE + 2 && v >= rh && v < rh + 17) {
      const side = u < door || u >= door + TILE, m = u > door + 1 && u < door + TILE - 2 && v > rh + 1 && v < rh + 13; put(x, y, side ? wood[0] : m ? (v === rh + 2 || v === rh + 12 || u === door + 2 || u === door + TILE - 3 ? mat[2] : (u + v) % 4 ? mat[0] : mat[1]) : floor(u, v), 1);
    } else {
      // The top of the walls seen from above, then the dark around the house.
      const near = u >= -7 && u < rw + 7 && v >= -WALL - 7 && v < rh + 7, line = near && (u === -7 || u === rw + 6 || v === -WALL - 7 || v === rh + 6); put(x, y, near ? (line ? wood[0] : u === -1 || u === rw || v === rh ? wood[0] : wood[1]) : hash2(x >> 2, y >> 2, 3) > 0.7 ? dark2 : dark);
    }
  }
  return img;
}

/** The whole room at once if it fits, otherwise the picture follows Pip. */
export function roomView(r: Home, x: number, y: number, vw: number, vh: number): [number, number] {
  const w = r.w * TILE + 14, top = Y0 - WALL - 8, h = r.h * TILE + WALL + 26, high = vh > h + 90;
  return [w <= vw ? X0 - 7 - (vw - w) / 2 : clamp(x, X0 - 9, X0 - 5 + w - vw), high ? top - (vh - h) / 2 - 18 : clamp(y, top - 34, Math.max(top - 34, top + h - vh + 40))];
}

const WARM = rgb('#ffcf8a'), SHADOW = rgb('#3a2030'), LEAF = rgb('#6fb552'), RED = rgb('#ec4b4b'), WHITE = rgb('#ffffff');
/** Fish that swim in the tank, in their own colours. */
const FISHY: Record<string, string> = { rotauge: '#ff8a6a', barsch: '#8fbf5a', forelle: '#d9a58a', goldfisch: '#ffb52e', hecht: '#7fae6a', lachs: '#ff9a90', wels: '#8a7f9c', aal: '#6f8a7a', eisfisch: '#bfe8ff', scholle: '#d8b884', tintenfisch: '#e79bf0', mondfisch: '#ffe48a' };

export function drawHome(v: View, w: World, dt: number, o: Hints) {
  const { r } = v, room = w.stube!, s = w.s, t = v.t, things: { y: number; draw(): void }[] = [], add = (y: number, draw: () => void) => things.push({ y, draw });
  const hour = w.hour, night = clamp((hour - 17.5) / 2.5) + clamp((7.5 - hour) / 1.5), sheet = (id: string) => (id === 'pokal' || id === 'bergherz' ? `deko-${id}` : `moebel-${id}`);
  const frame = (id: string, n = 0) => { const f = Object.values(r.atlas.json.sheets[sheet(id)].clips)[0].frames[0]; return f[n % f.length]; };
  const foot = (id: (typeof s.home.put)[number][0], tile: number): [number, number] => { const [x, y] = room.front(id, tile), f = furniture(id); return [x * TILE, f.on === 'wand' ? Y0 - 13 : y * TILE - (f.on === 'teppich' ? 1 : 4)]; };
  const flick = (q: number) => 0.94 + Math.sin(t * 7 + q) * 0.04 + Math.sin(t * 11.3 + q * 2) * 0.03;
  for (const [id, tile] of s.home.put) {
    const f = furniture(id), [x, y] = foot(id, tile);
    if (f.on === 'teppich') { r.sprite(frame(id), x, y); continue; }
    if (f.on === 'wand') {
      r.sprite(frame(id, id === 'fenster' ? (night > 0.75 ? 2 : night > 0.15 ? 1 : 0) : id === 'lichterkette' ? Math.floor(t * 2.5) : 0), x, y);
      if (id === 'fenster' && night < 0.7) { const a = (1 - night) * (w.weather === 'sonne' ? 0.13 : 0.05); for (let i = 0; i < 5; i++) r.rect(x + 3 + i * 3, Y0 + 9 + i * 7, 17, 7, rgb('#fff3c0'), a);  }
      if (id === 'lichterkette') for (const q of [-1, 0, 1]) r.light(x + q * 19, y - 14, 34, WARM, (0.3 + night * 0.6) * flick(q * 3), 0.5);
      continue;
    }
    r.disc(x, y - 2, f.w * 9.5, 4, SHADOW, 0.24);
    const beat = id === 'bergherz' ? Math.max(0, Math.sin(t * 2.4)) ** 6 * 0.08 : 0, n = id === 'kamin' ? Math.floor(t * 8) : id === 'standuhr' ? Math.floor(t * 2) : id === 'grammofon' && v.record ? Math.floor(t * 7) : id === 'staffelei' ? s.day : 0;
    add(y / TILE, () => r.sprite(frame(id, n), x, y, { sx: 1 + beat, sy: 1 + beat }));
    if (id === 'kamin') { r.light(x, y - 10, 130, rgb('#ff9f4a'), (0.55 + night * 0.7) * flick(1), 0.5); if (Math.random() < dt * 4) v.bit({ x: x + (Math.random() - 0.5) * 8, y: y - 8, vy: -16, c: rgb('#ffb84d'), life: 0.5 }); }
    if (id === 'herd') r.light(x, y - 7, 26, WARM, 0.3 * flick(4), 0.5);
    if (id === 'stehlampe') r.light(x, y - 30, 92, WARM, 0.25 + night * 0.95, 0.7);
    if (id === 'bergherz') r.light(x, y - 12, 60, rgb('#ff6f8f'), 0.5 + beat * 5, 0.5);
    if (id === 'aquarium') {
      r.light(x, y - 16, 60, rgb('#8fe0f7'), 0.35 + night * 0.5, 0.5);
      const own = Object.keys(FISHY).filter((k) => s.album[k]).slice(-6);
      add(y / TILE + 0.01, () => { for (const [i, k] of own.entries()) { const a = t * (0.35 + hash2(i, 1, 2) * 0.4) + i * 1.9, fx = x + Math.sin(a) * 12, fy = y - 13 - (i % 3) * 4 + Math.sin(a * 2.3) * 1.2, way = Math.cos(a) > 0 ? 1 : -1, c = rgb(FISHY[k]); r.rect(fx, fy, 4, 2, c); r.rect(fx - way * 3, fy, 1, 3, c); r.rect(fx + way, fy - 0.5, 1, 1, rgb('#2b1d33')); } if (Math.random() < 0.02) v.bit({ x: x + (Math.random() - 0.5) * 22, y: y - 10, vy: -9, c: WHITE, life: 0.9 }); });
    }
  }
  const g = w.people.find((p) => p.id === w.guest);
  if (g) { const l = v.frame(g.id, 'idle', g.t, g.face); r.disc(g.x * TILE, g.y * TILE - 1, 9, 3.5, SHADOW, 0.26); add(g.y, () => r.sprite(l.frame, g.x * TILE, g.y * TILE, { flip: l.flip })); if (!s.daily.besuch) v.bubble(things, g.x, g.y - 2.35, 'herz', g.y); }
  v.cat(w, dt, things, false); v.pip(w, dt, things);
  things.sort((a, b) => a.y - b.y); for (const q of things) q.draw();
  v.particles(dt);
  r.onTop(() => {
    // An arrow on the way out.
    const ex = ((room.exit % W) + 0.5) * TILE, ey = (Math.floor(room.exit / W) + 1.25) * TILE + Math.sin(t * 4) * 1.5; if (!o.placing) for (let i = 0; i < 4; i++) r.rect(ex, ey + i, 7 - i * 2, 1, rgb('#fff3df'), 0.9);
    v.marks(o); const id = o.ghost && furnitureOf(o.ghost);
    if (o.placing && id) { const [x, y] = foot(id, o.placing.tile), f = furniture(id), ty = Math.floor(o.placing.tile / W); r.rect(((o.placing.tile % W) + f.w / 2) * TILE, f.on === 'wand' ? Y0 - 24 : (ty + f.d / 2) * TILE, f.w * TILE, f.on === 'wand' ? 26 : f.d * TILE, o.placing.ok ? LEAF : RED, 0.4); r.sprite(frame(id), x, y, { alpha: 0.85 }); }
  });
  r.light(s.x * TILE, (s.y - 0.5) * TILE, 70, WARM, 0.3 * Math.min(1, night), 0.6);
  const n = Math.min(1, night), rain = w.weather === 'regen' ? 0.08 : 0, a: Rgb = [1.02 - n * 0.42 - rain, 0.98 - n * 0.44 - rain, 0.94 - n * 0.26 - rain];
  r.end({ ambient: a, haze: [0.04, 0.02, 0.01], vignette: 0.16 + n * 0.12, fade: v.curtain, fadeTo: [0.05, 0.03, 0.08] });
}
