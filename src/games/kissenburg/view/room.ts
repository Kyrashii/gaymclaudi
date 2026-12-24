import { Renderer, damp, hash2, rgb, type Rgb } from '@kit';
import type { HeroId } from '../sim/data';

const W = 720, H = 760, FLOOR = 430;
const hex = (s: string) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** The nursery at night: wallpaper with stars, a window with the moon, floorboards and a rug. */
function paintRoom() {
  const color = new ImageData(W, H), normal = new ImageData(W, H), wall = hex('#5a5fa8'), wall2 = hex('#5358a0'), star = hex('#8d8fd0'), base = hex('#f3e2c8'), base2 = hex('#c9b096'), planks = ['#c89268', '#bf8860', '#d09c72'].map(hex), rug = ['#4aa5a0', '#8fd3c4', '#fff0d2', '#378b8c'].map(hex);
  const put = (x: number, y: number, c: number[], k = 1, glow = 0, ny = 0.6) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; color.data.set([c[0] * k, c[1] * k, c[2] * k, 255], i); normal.data.set([128, 128 + ny * 127, glow * 255, 255], i); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < FLOOR - 12) {
      const cx = Math.floor(x / 26), cy = Math.floor(y / 26), ox = (cx % 2) * 13, u = x - cx * 26 - 13, v = ((y + ox) % 26) - 13, big = hash2(cx, Math.floor((y + ox) / 26), 3) > 0.6, d = Math.abs(u) + Math.abs(v);
      put(x, y, d <= (big ? 3 : 1) && (u === 0 || v === 0 || d < 2) ? star : Math.floor(x / 13) % 2 ? wall : wall2, 1, 0, 0);
    } else if (y < FLOOR) put(x, y, y < FLOOR - 10 || y === FLOOR - 1 ? base2 : base, y === FLOOR - 1 ? 0.6 : 1, 0, 0);
    else {
      const row = Math.floor((y - FLOOR) / 13), off = Math.floor(hash2(row, 3, 5) * 90), k = Math.floor((x + off) / 90), u = (x + off) % 90, v = (y - FLOOR) % 13, c = planks[Math.floor(hash2(k, row, 8) * 3)];
      put(x, y, c, v === 0 || u === 0 ? 0.72 : hash2(Math.floor(x / 8), y, 2) > 0.75 ? 0.94 : 1);
      const a = Math.atan2(y - 548, (x - W / 2) * 0.55), e = Math.hypot((x - W / 2) / 172, (y - 548) / 82) + Math.sin(a * 26) * 0.008;
      if (e < 1) { const r = e > 0.94 ? 3 : e > 0.8 ? 0 : e > 0.75 ? 2 : e > 0.5 ? 1 : e > 0.46 ? 2 : 0; put(x, y, rug[r], (0.96 + hash2(x, y, 5) * 0.07) * ((x + y * 2) % 4 ? 1 : 0.97)); }
    }
  }
  // Window
  const wx = W / 2 + 34, wy = 224, ww = 78, wh = 96, frame = hex('#f6ead6'), dark = hex('#cbb79d');
  for (let y = -5; y < wh + 9; y++) for (let x = -5; x < ww + 5; x++) {
    const out = x < 0 || y < 0 || x >= ww || y >= wh, cross = Math.abs(x - ww / 2) < 2 || Math.abs(y - wh / 2) < 2, X = wx + x, Y = wy + y;
    if (out || cross) { put(X, Y, y > wh + 2 ? dark : frame, 1, 0.1, 0.2); continue; }
    const night = hex('#26336e'), low = hex('#4d5aa8'), k = y / wh, moon = Math.hypot(x - 54, y - 26), bite = Math.hypot(x - 49, y - 23), tw = hash2(x, y, 11) > 0.988;
    if (moon < 13 && bite > 9.5) put(X, Y, hex('#fff2b8'), 1, 1); else if (tw) put(X, Y, hex('#ffffff'), 1, 1); else put(X, Y, night.map((n, i) => n + (low[i] - n) * k), 1, 0.55);
  }
  // Curtains
  const cu = hex('#ff8f7a'), cu2 = hex('#e0705f');
  for (let y = -10; y < wh + 16; y++) for (const side of [0, 1]) { const w = 22 - Math.sin((y / wh) * Math.PI) * 9 + (y > wh * 0.6 ? 4 : 0); for (let k = 0; k < w; k++) put(side ? wx + ww + 9 - k : wx - 10 + k, wy + y, y < -5 ? hex('#8a5a4a') : (k + Math.floor(y / 14)) % 6 < 2 ? cu2 : cu, y < -5 ? 1 : 1, 0, 0.2); }
  // Shelf with books
  const sx = W / 2 - 132, sy = 292;
  for (let x = 0; x < 92; x++) { for (let y = 0; y < 5; y++) put(sx + x, sy + y, hex(y ? '#8a5a4a' : '#b07a5c')); const b = Math.floor(x / 9), h = 20 + Math.floor(hash2(b, 1, 4) * 12), c = hex(['#d9596a', '#4f8fc4', '#e3a13a', '#5aa77a', '#8a74cf', '#d97a4a'][b % 6]); if (x > 3 && x < 74 && hash2(b, 2, 4) > 0.14) for (let y = 1; y <= h; y++) put(sx + x, sy - y, c, x % 9 === 0 ? 0.65 : y === h - 4 || y === 5 ? 1.25 : 1); }
  return { color, normal };
}
const LAMPS: Rgb[] = ['#ffcf4f', '#ff8f7a', '#7fe3d6', '#c9b6ff', '#8fe08a'].map(rgb);
const SEATS: [number, number, number][] = [[-34, 28, 0], [30, 30, Math.PI], [-66, 12, 0], [64, 14, Math.PI], [-8, 46, Math.PI / 2], [-92, 34, 0], [90, 36, Math.PI], [52, 52, Math.PI]];

/** The pillow fort with everybody who lives there. */
export class Room {
  private time = 0; private hop = new Map<string, number>(); private y = 0; private first = true;
  constructor(private r: Renderer) { const p = paintRoom(); r.setImage('zimmer', p.color, p.normal); }
  /** Someone in the fort is glad about a tap. */
  tap(sx: number, sy: number, team: HeroId[]) { for (const [i, h] of team.entries()) { const [x, y] = SEATS[i]; if (Math.abs(sx + this.r.camX - (W / 2 + x)) < 14 && Math.abs(sy + this.r.camY - (532 + y - 12)) < 18) { this.hop.set(h, this.time); return h; } } return null; }
  draw(dt: number, team: HeroId[], extra: boolean, o: { mid: number; fade?: number }) {
    const { r } = this, t = (this.time += dt), at = r.atlas, cx = W / 2, look = (n: string, time = t, head?: number) => at.look(n, 'idle', time, head), want = 512 - o.mid;
    this.y = this.first ? want : damp(this.y, want, 6, dt); this.first = false;
    r.begin(cx - r.width / 2, Math.max(0, Math.min(H - r.height, this.y)));
    r.image('zimmer', 0, 0, W, H, 0, 0);
    // A string of lights
    for (let i = 0; i <= 26; i++) { const x = cx - 182 + i * 14, s = ((i % 9) / 8) * Math.PI, y = 196 + Math.sin(s) * 16, c = LAMPS[i % 5], on = 0.75 + Math.sin(t * 1.6 + i * 1.7) * 0.25; r.rect(x + 3, y - 3, 14, 1, rgb('#2c2c5c'), 0.7, Math.cos(s) * 0.4); r.onTop(() => { r.disc(x, y, 2.6, 3.2, c, on); r.disc(x, y, 6, 6, c, 0.13 * on); }); if (i % 3 === 0) r.light(x, y + 8, 40, c, 0.35 * on, 0.6); }
    r.disc(cx, 536, 60, 12, rgb('#120c26'), 0.35); r.sprite(look('burg').frame, cx, 534);
    r.light(cx, 516, 92, rgb('#ffcf8a'), 0.95 + Math.sin(t * 2.3) * 0.04, 0.6); r.light(cx + 74, 300, 150, rgb('#a9c4ff'), 0.7, 0.7); r.light(cx, 470, 230, rgb('#ffcf9a'), 0.55, 1);
    const list = team.map((h, i) => ({ h: h as string, x: cx + SEATS[i][0], y: 532 + SEATS[i][1], head: SEATS[i][2], i }));
    if (extra) list.push({ h: 'schnuffel', x: cx + 8, y: 552, head: Math.PI / 2, i: 9 });
    for (const a of list.sort((p, q) => p.y - q.y)) {
      const since = t - (this.hop.get(a.h) ?? -9), rnd = Math.max(0, Math.sin(t * 0.9 + a.i * 2.1) - 0.93) * 60, z = since < 0.5 ? Math.abs(Math.sin(since * Math.PI * 4)) * 10 : rnd, f = look(a.h, t + a.i * 0.6, a.h === 'schnuffel' ? undefined : a.head);
      r.disc(a.x, a.y + 1, 9, 3.6, rgb('#120c26'), 0.32); r.sprite(f.frame, a.x, a.y - z, { flip: f.flip, glow: a.h === 'luna' ? 0.5 : 0 });
      if (a.h === 'luna') r.light(a.x, a.y - 14, 60, rgb('#ffe08a'), 0.8, 0.6);
      if (since < 0.8) r.onTop(() => r.sprite(look('herzchen').frame, a.x, a.y - 34 - since * 18, { alpha: 1 - since }));
    }
    for (let i = 0; i < 16; i++) { const x = cx - r.width / 2 + ((hash2(i, 1, 2) * 500 + t * (4 + i % 3)) % r.width), y = r.camY + ((hash2(i, 2, 2) * 900 + t * 6) % r.height); r.onTop(() => r.rect(x, y, 1, 1, rgb('#ffe9b8'), 0.3 + Math.sin(t + i) * 0.2)); }
    r.end({ ambient: [0.56, 0.54, 0.84], haze: [0.03, 0.02, 0.01], vignette: 0.3, fade: o.fade ?? 0, clear: rgb('#1d1838') });
  }
}
