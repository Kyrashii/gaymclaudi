import { hash2 } from '@kit/math';
import { CH, CW, Cell, T, type Room, type Zone } from '../sim/room';
import { LOOKS, hex } from './look';
import { furnish } from './scene';

const SIZE = 256, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
type Col = [number, number, number];
export interface Picture { color: ImageData; normal: ImageData }
const { floor, abs, min, max, hypot, sin, PI, round } = Math;
const wrap = (v: number, n: number) => ((v % n) + n) % n;
const dither = (x: number, y: number) => BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5;

/** Smooth noise that repeats every 256 px. */
function noise(x: number, y: number, cell: number, seed: number) {
  const n = SIZE / cell, fx = wrap(x, SIZE) / cell, fy = wrap(y, SIZE) / cell, xi = floor(fx), yi = floor(fy), u = fx - xi, v = fy - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (i: number, j: number) => hash2(i % n, j % n, seed);
  return (h(xi, yi) * (1 - a) + h(xi + 1, yi) * a) * (1 - b) + (h(xi, yi + 1) * (1 - a) + h(xi + 1, yi + 1) * a) * b;
}
/** Which stone a point belongs to, how far its joint is, and where on the stone it lies. */
function stones(x: number, y: number, cw: number, ch: number, seed: number, wild: number) {
  const nx = SIZE / cw, ny = SIZE / ch, gx = floor(x / cw), gy = floor(y / ch); let a = 1e9, b = 1e9, id = 0, ox = 0, oy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const p = wrap(gx + i, nx), q = wrap(gy + j, ny), px = (gx + i + 0.5 + (hash2(p, q, seed) - 0.5) * wild + (gy + j) % 2 * 0.5) * cw, py = (gy + j + 0.5 + (hash2(p, q, seed + 1) - 0.5) * wild) * ch, d = hypot((x - px) / cw, (y - py) / ch);
    if (d < a) { b = a; a = d; id = p + q * 97; ox = (x - px) / cw; oy = (y - py) / ch; } else if (d < b) b = d;
  }
  return { id, edge: b - a, ox, oy };
}

/** The inside of the rock, one picture per zone, repeating every 256 px. Shade and slope of every point. */
class Rock {
  readonly rgb = new Uint8ClampedArray(SIZE * SIZE * 3);
  readonly slope = new Int8Array(SIZE * SIZE * 2);
  readonly drip: Int8Array;
  readonly deep: ImageData;
  constructor(readonly zone: Zone) {
    const look = LOOKS[zone], body = look.body.map(hex) as [Col, Col, Col], mark = hex(look.mark), deep = hex(look.deep);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      let c: Col = body[1], nx = 0, ny = 0;
      const n = noise(x, y, 32, 1) * 0.6 + noise(x, y, 8, 2) * 0.4 + dither(x, y) * 0.14, tone = (v: number) => body[v < 0.38 ? 0 : v < 0.7 ? 1 : 2];
      if (zone === 'grund' || zone === 'himmel' || zone === 'tiefe') {
        const s = zone === 'grund' ? stones(x, y, 32, 16, 3, 0.35) : zone === 'himmel' ? stones(x, y, 32, 16, 9, 0.12) : stones(x, y, 32, 32, 5, 0.9), v = hash2(s.id, 1, 7) * 0.5 + n * 0.5 - s.oy * 0.25;
        c = s.edge < 0.1 ? mark : tone(v); if (s.edge >= 0.1 && s.edge < 0.2) { c = s.oy + s.ox * 0.4 < 0 ? body[2] : body[0]; nx = s.ox * 1.6; ny = s.oy * 1.6; }
        if (zone === 'tiefe' && s.edge > 0.3 && hash2(x, y, 4) > 0.9965) c = hex('#8ff0e0');
      } else if (zone === 'wurzel') {
        c = tone(n); const lay = wrap(y + round(sin((x / SIZE) * PI * 6) * 4), 64); if (lay < 2) c = mark; else if (lay === 2) c = body[2];
        const s = stones(x, y, 64, 32, 8, 0.9), r = hypot(s.ox * 2.1, s.oy * 1.6); if (hash2(s.id, 3, 2) > 0.45 && r < 0.24) { c = r > 0.19 ? mark : s.oy < -0.02 ? hex('#d3a37c') : hex('#b98565'); nx = s.ox * 5; ny = s.oy * 4; }
        const vein = abs(wrap(x * 0.5 + noise(x, y, 64, 6) * 60, 64) - 32); if (vein < 0.8 && noise(x, y, 64, 11) > 0.52) c = hex('#c79468');
      } else if (zone === 'klunker') {
        const s = stones(x, y, 32, 32, 6, 1), facet = hash2(s.id, 2, 3), side = s.ox * (facet - 0.5) + s.oy * (hash2(s.id, 4, 3) - 0.8); c = s.edge < 0.05 ? mark : tone(facet * 0.55 + side * 0.9 + 0.25 + dither(x, y) * 0.1);
        nx = (facet - 0.5) * 1.3; ny = (hash2(s.id, 4, 3) - 0.6) * 1.3; if (hash2(s.id, 6, 3) > 0.86 && s.edge > 0.14) { const g = s.ox + s.oy * 0.6 < 0 ? '#ffc4e2' : '#dd6fb4'; if (hypot(s.ox, s.oy) < 0.2) c = hex(g); }
      } else if (zone === 'bad') {
        const bx = wrap(x + (floor(y / 16) % 2) * 8, 16), by = wrap(y, 16), id = floor(wrap(x + (floor(y / 16) % 2) * 8, SIZE) / 16) + floor(y / 16) * 31, q = hash2(id, 1, 5);
        c = bx < 1 || by < 1 ? mark : bx < 3 || by < 3 ? body[2] : bx > 14 || by > 14 ? body[0] : body[1]; if (q > 0.93 && bx > 0 && by > 0) c = bx < 3 || by < 3 ? hex('#ffd9e4') : bx > 14 || by > 14 ? hex('#d9819e') : hex('#f5a9bf'); if (bx > 3 && by > 3 && bx + by < 11 && bx + by > 8) c = [min(255, c[0] + 16), min(255, c[1] + 14), min(255, c[2] + 14)];
        nx = bx < 3 ? -0.7 : bx > 13 ? 0.7 : 0; ny = by < 3 ? -0.7 : by > 13 ? 0.7 : 0;
      } else {
        const bx = wrap(x + (floor(y / 32) % 2) * 32, 64), by = wrap(y, 32); c = bx < 1 || by < 1 ? mark : by < 3 || bx < 2 ? body[2] : by > 29 || bx > 61 ? body[0] : tone(0.3 + n * 0.45);
        const rx = min(abs(bx - 7), abs(bx - 57)), ry = min(abs(by - 7), abs(by - 25)), r = hypot(rx, ry); if (r < 2.6) { c = r > 1.8 ? mark : body[2]; nx = 0.3; ny = -0.5; } else if (by < 3) ny = -0.6;
        if (hash2(floor(wrap(x, SIZE) / 64) + (floor(y / 32) % 2) * 9, floor(y / 32), 4) > 0.8 && by > 11 && by < 21 && bx > 16 && bx < 48) c = by === 11 || by === 20 ? mark : wrap(bx + by, 10) < 5 ? hex('#e9b04a') : hex('#4a3a4c');
      }
      const i = y * SIZE + x; this.rgb.set(c, i * 3); this.slope[i * 2] = max(-1, min(1, nx)) * 120; this.slope[i * 2 + 1] = max(-1, min(1, ny)) * 120;
    }
    this.deep = new ImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) { for (let k = 0; k < 3; k++) this.deep.data[i * 4 + k] = this.rgb[i * 3 + k] * 0.26 + deep[k] * 0.52; this.deep.data[i * 4 + 3] = 255; }
    this.drip = Int8Array.from({ length: SIZE }, (_, x) => { const d = noise(x, 0, 16, 7), f = noise(x, 9, 4, 8); return round(look.thick + (d > 0.55 ? (d - 0.55) * 26 * look.drip : 0) + (look.drip ? f * 3.4 - 1.4 : 0)); });
  }
}
const rocks = new Map<Zone, Rock>();
export const rockOf = (z: Zone) => { let r = rocks.get(z); if (!r) rocks.set(z, (r = new Rock(z))); return r; };

/** Paints one map square of a room from its real shape: rounded corners, moss that hangs over, darkness further in. */
export function paintSquare(room: Room, sx: number, sy: number): Picture | null {
  const look = LOOKS[room.zone], rock = rockOf(room.zone), x0 = sx * CW, y0 = sy * CH, at = (x: number, y: number): Cell => room.cells[max(0, min(room.h - 1, y)) * room.w + max(0, min(room.w - 1, x))], solid = (x: number, y: number) => at(x, y) === Cell.Solid;
  const W = CW * T, H = CH * T, color = new ImageData(W, H), normal = new ImageData(W, H), cd = color.data, nd = normal.data, line = hex(look.line), deep = hex(look.deep), cap = look.cap.map(hex), wx = room.cx * W, wy = room.cy * H, air: [number, number][] = [];
  let any = false;
  for (let ty = y0; ty < y0 + CH; ty++) for (let tx = x0; tx < x0 + CW; tx++) {
    if (!solid(tx, ty)) continue;
    any = true; air.length = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if ((a || b) && !solid(tx + a, ty + b)) air.push([a * T, b * T]);
    const U = !solid(tx, ty - 1), D = !solid(tx, ty + 1), L = !solid(tx - 1, ty), R = !solid(tx + 1, ty), above = at(tx, ty - 1), bare = above === Cell.Water || above === Cell.Left || above === Cell.Right, U2 = !U && !solid(tx, ty - 2) && at(tx, ty - 2) !== Cell.Water;
    for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
      const cx = px + 0.5, cy = py + 0.5, ex = L && px < 5 ? 5 - cx : R && px > 10 ? cx - 11 : 0, ey = U && py < 5 ? 5 - cy : D && py > 10 ? cy - 11 : 0;
      if (ex > 0 && ey > 0 && ex * ex + ey * ey > 25) continue;
      let d = 40, nx = 0, ny = 0;
      for (const [ax, ay] of air) { const dx = cx < ax ? ax - cx : cx > ax + T ? cx - ax - T : 0, dy = cy < ay ? ay - cy : cy > ay + T ? cy - ay - T : 0, q = hypot(dx, dy); if (q < d) { d = q; nx = cx < ax ? 1 : cx > ax + T ? -1 : 0; ny = cy < ay ? 1 : cy > ay + T ? -1 : 0; } }
      if (ex > 0 && ey > 0) { d = min(d, 5.1 - hypot(ex, ey)); nx = L && px < 5 ? -1 : 1; ny = U && py < 5 ? -1 : 1; }
      const gx = wrap(wx + tx * T + px, SIZE), gy = wrap(wy + ty * T + py, SIZE), s = gy * SIZE + gx, i = ((ty - y0) * T + py) * W * 4 + ((tx - x0) * T + px) * 4;
      const up = bare ? 99 : U ? cy : U2 ? cy + T : 99, run = rock.drip[gx] + ((px < 2 && L) || (px > 13 && R) ? 3 : 0);
      let c: ArrayLike<number>, glow = 0, face = d < 6 ? 1 - d / 7 : 0;
      if (up < run + 1.5) {
        if (up > run + 0.5) { c = line; face = 0; }
        else { c = up < 1.6 ? cap[2] : up > run - 1.4 || (hash2(gx >> 1, gy >> 1, 6) > 0.72 && look.drip > 0) ? cap[0] : cap[1]; glow = look.capGlow * (up < 1.6 ? 1 : 0.6); if (up < 3) { nx = 0; ny = -1; face = 0.9; } else { face = 0.25; } }
        if (d < 1 && up >= 1.6) c = line;
      } else if (d < 1.05) c = line;
      else {
        const k = min(1, max(0, (d - 7 + dither(px, py) * 7) / 22)), q = round(k * 5) / 5, lit = d < 3.2 ? (nx < 0 || ny < 0 ? 1.16 : 0.82) : 1;
        c = [0, 1, 2].map((z) => (rock.rgb[s * 3 + z] * (1 - q * 0.74) + deep[z] * q * 0.74) * (1 - q * 0.34) * lit);
        if (face < 0.4) { nx = rock.slope[s * 2] / 120; ny = rock.slope[s * 2 + 1] / 120; const m = hypot(nx, ny); face = m * 0.75 * (1 - q * 0.6); if (m > 0.01) { nx /= m; ny /= m; } }
      }
      cd[i] = c[0]; cd[i + 1] = c[1]; cd[i + 2] = c[2]; cd[i + 3] = 255;
      const m = hypot(nx, ny) || 1; nd[i] = 127 + (nx / m) * face * 105; nd[i + 1] = 127 - (ny / m) * face * 105; nd[i + 2] = glow * 255; nd[i + 3] = 255;
    }
  }
  return any ? { color, normal } : null;
}

/** The cave behind: a far wall that fills everything and a nearer row of shapes with holes. Both repeat every 256 px. */
export function paintBack(zone: Zone): { far: ImageData; near: ImageData; light: ImageData } {
  const look = LOOKS[zone], far = new ImageData(SIZE, SIZE), near = new ImageData(SIZE, SIZE), light = new ImageData(SIZE, SIZE), [a, b, n] = look.back.map(hex) as [Col, Col, Col], rock = rockOf(zone);
  const mix = (p: Col, q: Col, k: number): Col => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k], put = (img: ImageData, x: number, y: number, c: Col, alpha = 255) => { const i = (y * SIZE + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = alpha; };
  const lum = (x: number, y: number) => { const i = (wrap(y, SIZE) * SIZE + wrap(x, SIZE)) * 3; return (rock.rgb[i] + rock.rgb[i + 1] + rock.rgb[i + 2]) / 765; }, base = lum(5, 5);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const v = noise(x, y, 64, 21) * 0.7 + noise(x, y, 16, 22) * 0.3 + dither(x, y) * 0.1, k = round(v * 5) / 5; let c = mix(a, b, k);
    const l = (lum(x, y) - base) * 0.6; c = [c[0] * (1 + l), c[1] * (1 + l), c[2] * (1 + l)];
    put(far, x, y, c);
  }
  /** How deep a point lies inside the nearer shapes; above 0 there is something. */
  const shape = (x: number, y: number): number => {
    const w1 = noise(x, y, 32, 31) - 0.5, w2 = noise(0, y, 64, 32) - 0.5;
    switch (look.shape) {
      case 'saeulen': { const p = abs(wrap(x + w1 * 6, 128) - 64), arch = hypot((wrap(x + 64, 128) - 64) / 1, (wrap(y, 256) - 70) * 1.1); return max(18 - p + (wrap(y, 128) < 12 ? 6 : 0), wrap(y, 256) < 70 && arch > 44 && wrap(y, 256) > 14 ? min(arch - 44, wrap(y, 256) - 14) : -9); }
      case 'wurzeln': { let q = -9; for (const [c, r, f, s] of [[40, 11, 1, 22], [120, 7, 2, 16], [196, 14, 1, 26], [230, 5, 3, 12]]) { const d = abs(wrap(x - c - sin((y / SIZE) * PI * 2 * f + c) * s + 128, SIZE) - 128); q = max(q, r + w1 * 5 - d); } return q; }
      case 'spitzen': { let q = -9; for (const [c, h, r] of [[30, 110, 26], [92, 70, 20], [150, 130, 30], [215, 84, 24]]) { const d = abs(wrap(x - c + 128, SIZE) - 128), yy = y, down = r * (1 - yy / h), up = r * 0.8 * (1 - (SIZE - yy) / (h * 0.8)); q = max(q, down - d, up - abs(wrap(x - c - 30 + 128, SIZE) - 128)); } return q; }
      case 'kacheln': { const p = abs(wrap(x, 128) - 64), row = wrap(y, 256); return max(15 - p, row < 22 ? min(row, 22 - row) + 2 : -9, row > 100 && row < 150 && hypot(wrap(x + 64, 128) - 64, row - 125) < 30 ? 30 - hypot(wrap(x + 64, 128) - 64, row - 125) - 0 : -9); }
      case 'rohre': { let q = -9; for (const [c, r] of [[36, 12], [70, 7], [170, 16]]) { const d = abs(wrap(x - c + 128, SIZE) - 128), ring = wrap(y + c, 64) < 8 ? 4 : 0; q = max(q, r + ring - d); } for (const [c, r] of [[60, 9], [200, 13]]) { const d = abs(y - c), ring = wrap(x + c, 64) < 8 ? 3 : 0; q = max(q, r + ring - d); } const g = hypot(x - 112, y - 130), t = 30 + (sin(Math.atan2(y - 130, x - 112) * 9) > 0 ? 6 : 0); return max(q, g > 12 ? t - g : -9); }
      case 'pilze': { let q = -9; for (const [c, h, r] of [[46, 150, 40], [130, 90, 28], [205, 190, 46]]) { const dx = wrap(x - c + 128, SIZE) - 128, top = SIZE - h; q = max(q, y > top ? 6 + (y - top) * 0.02 - abs(dx) : -9, y <= top + 4 && y > top - r * 0.6 ? r * Math.sqrt(max(0, 1 - ((top + 4 - y) / (r * 0.64)) ** 2)) - abs(dx) : -9); } return q; }
      case 'nacht': {
        // Vines from the rim: a thin stem that swings, with leaves on both sides.
        let q = -9; for (const [c, r, ph] of [[34, 4, 0], [118, 6, 2], [206, 3, 4]]) {
          const mid = (v: number) => c + sin((v / SIZE) * PI * 2 + ph) * 13, dx = wrap(x - mid(y) + 128, SIZE) - 128; q = max(q, r + w1 * 3 - abs(dx));
          for (let i = 0; i < 9; i++) { const ly = i * 28.44 + ph * 3, side = i % 2 ? 1 : -1, dy = wrap(y - ly + 128, SIZE) - 128, lx = wrap(x - mid(ly) - side * (r + 8) + 128, SIZE) - 128, u = lx * 0.86 + dy * side * 0.5, v = dy * 0.86 - lx * side * 0.5; q = max(q, 5.5 * (1 - (u / 10) ** 2 - (v / 5.5) ** 2)); }
        }
        return q;
      }
    }
  };
  const lit = mix(n, b, 0.45), dark = mix(n, [0, 0, 0], 0.25);
  // Between wall and row: the same shapes again, half as big and half as clear.
  if (look.shape !== 'nacht') for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const d = shape(wrap(x * 2 + 74, SIZE), wrap(y * 2 + 40, SIZE)); if (d <= 0) continue; const i = (y * SIZE + x) * 4, k = d < 2.5 ? 0.18 : 0.42; for (let z = 0; z < 3; z++) far.data[i + z] += (n[z] - far.data[i + z]) * k; }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const d = shape(x, y); if (d <= 0) continue; const l = shape(wrap(x - 3, SIZE), y) <= 0, r = shape(wrap(x + 3, SIZE), y) <= 0, t = shape(x, wrap(y - 3, SIZE)) <= 0; put(near, x, y, l || t ? lit : r ? dark : dither(x, y) * 6 + d < 3 ? mix(n, lit, 0.4) : n); }
  for (let i = 0; i < SIZE * SIZE; i++) light.data.set([127, 127, 0, 255], i * 4);
  furnish(look.shape, n, (x, y, c, glow) => { const X = wrap(x, SIZE), Y = wrap(y, SIZE); put(near, X, Y, c); light.data[(Y * SIZE + X) * 4 + 2] = glow * 255; });
  return { far, near, light };
}
/** Night above the well, as high as the screen. */
export function paintNight(h: number): ImageData {
  const img = new ImageData(32, h), c = ['#171a4a', '#2a2f74', '#4f4a9c', '#8a68b4', '#d99ab8'].map(hex), steps = 24;
  for (let y = 0; y < h; y++) for (let x = 0; x < 32; x++) { const v = min(0.9999, max(0, floor((y / h) * steps + dither(x, y)) / steps)) * (c.length - 1), i = min(c.length - 2, floor(v)), f = v - i, o = (y * 32 + x) * 4; for (let k = 0; k < 3; k++) img.data[o + k] = c[i][k] + (c[i + 1][k] - c[i][k]) * f; img.data[o + 3] = 255; }
  return img;
}
/** Mossy stones for the panel under the thumbs. */
export function paintPanel(h: number): ImageData {
  const img = new ImageData(SIZE, h), r = rockOf('grund'), m = ['#2c6a52', '#4f9f5f', '#a4d97c'].map(hex);
  for (let y = 0; y < h; y++) for (let x = 0; x < SIZE; x++) { const o = (y * SIZE + x) * 4, s = (wrap(y, SIZE) * SIZE + x) * 3, run = r.drip[x] + 3, c = y < 2 ? m[2] : y < run ? m[y > run - 2 ? 0 : 1] : null, k = y < run + 2 ? 0.3 : 0.62 - (y / h) * 0.14; for (let z = 0; z < 3; z++) img.data[o + z] = c ? c[z] : r.rgb[s + z] * k; img.data[o + 3] = 255; }
  return img;
}
