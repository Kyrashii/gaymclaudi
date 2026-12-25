import type { Renderer, Rgb, Viewport } from '@kit';
import { hexRgb } from './farben';

const PIC: Record<string, string[]> = {
  herz: ['.xx.xx.', 'xooxxxx', 'xoxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  stern: ['...x...', '...x...', '..xox..', 'xxoooxx', '..xox..', '...x...', '...x...'],
  blume: ['..xx...', '.xxxxx.', 'xx.o.xx', 'xxoooxx', 'xx.o.xx', '.xxxxx.', '..xx...'],
  note: ['..xxxx.', '..x..x.', '..x..x.', '..x..x.', '.xx.xx.', 'xxxxxx.', '.x..x..'],
  blase: ['..xxx..', '.x...x.', 'x.oo..x', 'x.o...x', 'x.....x', '.x...x.', '..xxx..'],
  blatt: ['....xx.', '..xxxx.', '.xxoxx.', '.xoxx..', 'xoxx...', 'xx.....', '.......'],
  konfetti: ['.......', '..xx...', '..xxx..', '..xxx..', '...xx..', '.......', '.......'],
  kristall: ['...x...', '.x.x.x.', '..xxx..', 'xxxoxxx', '..xxx..', '.x.x.x.', '...x...'],
  falter: ['xx...xx', 'xxx.xxx', '.xxoxx.', '..xox..', '.xxoxx.', '.xx.xx.', '.......'],
  feder: ['.....xx', '...xxox', '..xxox.', '.xxox..', '.xox...', '.x.....', 'x......'],
  pfeil: ['..x....', '..xx...', '..xxx..', '..xxxx.', '..xxx..', '..xx...', '..x....'],
};
export type Bild = keyof typeof PIC;
const NAMES = Object.keys(PIC), BUNT = ['#ff7f9f', '#ffb04a', '#ffe06a', '#8fdc7a', '#6fc4f0', '#b594f5'].map(hexRgb);
interface P { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; r0: number; r1: number; c: Rgb; pic: number; spin: number; wob: number; a: number }
const WEISS: Rgb = [1, 1, 1];
export class Fx {
  private ps: P[] = [];
  private air: { x: number; y: number; z: number; t: number }[] = [];
  constructor(private r: Renderer, private view: Viewport) {
    const img = new ImageData(NAMES.length * 8, 8);
    NAMES.forEach((n, k) => PIC[n].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; const i = (y * img.width + k * 8 + x) * 4, v = ch === 'o' ? 255 : 214; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; })));
    r.setImage('fx', img);
  }
  clear() { this.ps = []; }
  add(o: Partial<P> & { x: number; y: number }) { if (this.ps.length < 260) this.ps.push({ vx: 0, vy: 0, g: 0, t: 0, life: 0.8, r0: 2, r1: 0, c: WEISS, pic: -1, spin: 0, wob: 0, a: 1, ...o }); }
  pic(pic: Bild, x: number, y: number, c: string | Rgb, o: Partial<P> = {}) { this.add({ x, y, pic: NAMES.indexOf(pic), c: typeof c === 'string' ? hexRgb(c) : c, ...o }); }
  /** What comes out of the chimney. */
  rauch(kind: string, x: number, y: number) {
    const o = { vx: (Math.random() - 0.5) * 6, vy: -13 - Math.random() * 6, life: 1 + Math.random() * 0.4, wob: 5 }, c = BUNT[Math.floor(Math.random() * 6)];
    if (kind === 'herz') this.pic('herz', x, y, '#ff8fb0', o); else if (kind === 'blase') this.pic('blase', x, y, '#c4ecff', { ...o, life: 1.7 }); else if (kind === 'blume') this.pic('blume', x, y, c, o); else if (kind === 'note') this.pic('note', x, y, '#5a4a86', { ...o, wob: 12 }); else if (kind === 'stern') this.pic('stern', x, y, '#ffe27a', o);
    else this.add({ x, y, ...o, r0: 2.4, r1: 5.5, c: kind === 'bunt' ? c : WEISS, a: 0.85 });
  }
  staub(x: number, y: number, c = '#fff3d8', n = 5) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + Math.random(); this.add({ x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 4, vx: Math.cos(a) * 22, vy: Math.sin(a) * 14 - 6, life: 0.35, r0: 2.2, r1: 0.4, c: hexRgb(c), a: 0.9 }); } }
  jubel(x: number, y: number, n = 14, pic: Bild = 'konfetti') { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 50 + Math.random() * 70; this.pic(pic, x, y, BUNT[i % 6], { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 110, life: 1.2 + Math.random() * 0.7, spin: (Math.random() - 0.5) * 12 }); } }
  regen(n = 3) { for (let i = 0; i < n; i++) this.pic('konfetti', this.r.camX + Math.random() * this.view.width, this.r.camY - 6, BUNT[Math.floor(Math.random() * 6)], { vx: (Math.random() - 0.5) * 20, vy: 45 + Math.random() * 40, life: 6, spin: (Math.random() - 0.5) * 9, wob: 14 }); }
  update(dt: number) { for (const p of this.ps) { p.t += dt; p.x += (p.vx + Math.sin(p.t * 5 + p.life * 9) * p.wob) * dt; p.y += p.vy * dt; p.vy += p.g * dt; } this.ps = this.ps.filter((p) => p.t < p.life); }
  draw() {
    const { r } = this;
    for (const p of this.ps) {
      const u = p.t / p.life, a = p.a * Math.min(1, (1 - u) * 3);
      if (p.pic < 0) { const q = p.r0 + (p.r1 - p.r0) * u; r.disc(p.x, p.y, q, q, p.c, a * (1 - u * 0.5)); }
      else r.image('fx', p.pic * 8, 0, 7, 7, Math.round(p.x - 3.5 * (p.spin ? Math.abs(Math.cos(p.t * p.spin)) : 1)), Math.round(p.y - 3.5), { tint: p.c, alpha: a, sx: p.spin ? Math.max(0.2, Math.abs(Math.cos(p.t * p.spin))) : Math.min(1, 0.4 + u * 4), sy: p.spin ? 1 : Math.min(1, 0.4 + u * 4), glow: 0.4 });
    }
  }
  /** Weather and small life in front of everything. */
  luft(kind: string, t: number) {
    const { r } = this, W = this.view.width, H = this.view.height, n = kind === 'schnee' ? 46 : kind === 'sterne' || kind === 'gluehen' ? 16 : kind === 'moewen' ? 3 : kind === 'falter' ? 4 : kind === 'federn' ? 9 : 11;
    if (this.air.length !== n) this.air = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), t: Math.random() * 50 }));
    for (const [i, a] of this.air.entries()) {
      const q = t + a.t, mod = (v: number, m: number) => ((v % m) + m) % m, img = (pic: Bild, x: number, y: number, c: Rgb, sx = 1, al = 1) => r.imageAt('fx', NAMES.indexOf(pic) * 8, 0, 7, 7, Math.round(x), Math.round(y), { tint: c, sx, alpha: al });
      if (kind === 'schnee') { const s = a.z > 0.8 ? 1.5 : 1; r.rectAt(Math.round(mod(a.x * W + Math.sin(q * 0.8 + i) * 9 - t * 4, W + 8) - 4), Math.round(mod(a.y * H + q * (12 + a.z * 16), H + 8) - 4), s > 1 ? 2 : 1, s > 1 ? 2 : 1, WEISS, 0.95); }
      else if (kind === 'blueten' || kind === 'blaetter') { const x = mod(a.x * W + t * (8 + a.z * 7) + Math.sin(q) * 10, W + 12) - 8, y = mod(a.y * H + q * (8 + a.z * 6), H + 12) - 8; img(kind === 'blueten' ? 'konfetti' : 'blatt', x, y, hexRgb(kind === 'blueten' ? '#ffd3e2' : ['#f5a04a', '#e2665a', '#ffc85a'][i % 3]), 0.45 + Math.abs(Math.sin(q * 2)) * 0.55, 0.9); }
      else if (kind === 'federn') { const x = mod(a.x * W + Math.sin(q * 1.1) * 18, W + 12) - 8, y = mod(a.y * H + q * (6 + a.z * 5), H + 12) - 8; img('feder', x, y, WEISS, 0.7 + Math.cos(q * 1.1) * 0.3, 0.95); }
      else if (kind === 'staub') r.rectAt(Math.round(mod(a.x * W + t * (20 + a.z * 18), W + 20) - 10), Math.round(a.y * H + Math.sin(q) * 6), 5 + a.z * 6, 1, hexRgb('#ffe6bd'), 0.5);
      else if (kind === 'falter') { const x = mod(a.x * W + Math.sin(q * 0.4) * 60 + q * 6, W + 20) - 10, y = mod(a.y * H + Math.sin(q * 0.9) * 26, H + 10); img('falter', x + 3.5 - 3.5 * Math.abs(Math.sin(q * 9)), y, BUNT[i], Math.max(0.25, Math.abs(Math.sin(q * 9)))); }
      else if (kind === 'moewen') { const x = mod(a.x * W + q * (14 + a.z * 10), W + 40) - 20, y = 40 + a.y * H * 0.7 + Math.sin(q * 0.7) * 10, f = Math.sin(q * 5) > 0 ? -1 : 1; r.rectAt(Math.round(x), Math.round(y + 9), 7, 2, [0.1, 0.3, 0.4], 0.16); r.rectAt(Math.round(x), Math.round(y), 3, 1, WEISS); r.rectAt(Math.round(x - 3), Math.round(y + f), 3, 1, WEISS); r.rectAt(Math.round(x + 3), Math.round(y + f), 3, 1, WEISS); }
      else { const x = mod(a.x * W + Math.sin(q * 0.5) * 14, W), y = mod(a.y * H + Math.cos(q * 0.4) * 11, H), g = 0.5 + 0.5 * Math.sin(q * 2.2); r.onTop(() => { r.rectAt(Math.round(x), Math.round(y), 1, 1, hexRgb('#fff6c0'), g); r.disc(x + r.camX, y + r.camY, 3, 3, hexRgb('#ffe88a'), g * 0.16); }); }
    }
  }
}
