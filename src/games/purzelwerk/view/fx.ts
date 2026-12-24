import { TAU } from '@kit/math';
import type { Item } from '../sim/kinds';
import { NOTCH } from '../sim/trig';
import type { Stage } from './stage';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; drag: number; life: number; max: number; size: number; color: number; round: boolean }
const LEAVES = [0xe8602c, 0xf59a2c, 0xffc83d, 0xc9402f, 0xf7d86a], PARTY = [0xff6f91, 0xffc83d, 0x5fc8f0, 0x8fdc6a, 0xffffff, 0xc4a0f0];
const r = (a: number, b: number) => a + Math.random() * (b - a), pick = (l: number[]) => l[Math.floor(Math.random() * l.length)];

/** Everything small that flies. */
export class Fx {
  private bits: Bit[] = [];
  constructor(private stage: Stage) {}
  clear() { this.bits = []; }
  private add(x: number, y: number, o: Partial<Bit>) { if (this.bits.length < 420) this.bits.push({ x, y, vx: 0, vy: 0, g: 0, drag: 1.5, life: 0, max: 0.6, size: 3, color: 0xffffff, round: true, ...o }); }
  private burst(x: number, y: number, n: number, v: number, o: () => Partial<Bit>) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * r(0.4, 1); this.add(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, max: r(0.35, 0.8), ...o() }); } }
  dust(x: number, y: number, speed: number, color: number) { this.burst(x, y, Math.min(10, 2 + speed * 0.8), 1 + speed * 0.12, () => ({ color, size: r(2, 5), g: 1.5, drag: 3 })); }
  leaves(x: number, y: number) { this.burst(x, y + 0.5, 46, 6.5, () => ({ color: pick(LEAVES), size: r(3, 6), g: -7, drag: 1.4, max: r(0.8, 1.7), round: Math.random() < 0.3, vy: r(2, 8) })); }
  party(x: number, y: number) { this.burst(x, y + 1, 50, 8, () => ({ color: pick(PARTY), size: r(3, 5), g: -6, drag: 1.6, max: r(1, 2), round: Math.random() < 0.5 })); }
  splash(x: number, y: number) { this.burst(x, y, 36, 5, () => ({ color: pick([0x66b8ec, 0x9adcf8, 0xe8fbff]), size: r(3, 6), g: -14, drag: 0.4, vy: r(3, 9), max: r(0.5, 1) })); }
  spark(x: number, y: number, color = 0xfff2b0) { this.burst(x, y, 12, 4, () => ({ color: Math.random() < 0.4 ? 0xffffff : color, size: r(2, 5), drag: 4 })); }
  ring(x: number, y: number, color: number, size = 1) { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; this.add(x + Math.cos(a) * 0.3 * size, y + Math.sin(a) * 0.3 * size, { vx: Math.cos(a) * 5 * size, vy: Math.sin(a) * 5 * size, drag: 6, max: 0.35, size: 4, color }); } }
  shreds(x: number, y: number) { this.ring(x, y, 0xff7a9c, 1.2); this.burst(x, y, 14, 5, () => ({ color: pick([0xff7a9c, 0xe8547f, 0xffb0c2]), size: r(3, 6), g: -9, round: false })); }
  wind(i: Item, _t: number) { if (Math.random() > 0.35) return; const a = (i.a ?? 0) * NOTCH, dx = Math.cos(a), dy = Math.sin(a), s = r(-0.55, 0.55), q = 0.8; this.add(i.x + dx * q - dy * s * 0.4, i.y + dy * q + dx * s * 0.4, { vx: dx * r(7, 10) - dy * s * 1.5, vy: dy * r(7, 10) + dx * s * 1.5, drag: 0.9, max: r(0.5, 0.8), size: r(2, 4), color: Math.random() < 0.3 ? 0xffe9b0 : 0xffffff }); }
  puff(x: number, y: number, dx: number, dy: number, color: number) { for (let i = 0; i < 14; i++) { const s = r(2, 8), w = r(-1.4, 1.4); this.add(x, y, { vx: dx * s - dy * w, vy: dy * s + dx * w, drag: 3.5, max: r(0.3, 0.7), size: r(3, 6), color }); } }
  sleep(x: number, y: number) { this.add(x + r(-0.1, 0.2), y, { vx: 0.35, vy: 0.9, drag: 0, max: 1.5, size: 3, color: 0xffffff }); }
  draw(dt: number) {
    let n = 0;
    for (const b of this.bits) { b.life += dt; if (b.life >= b.max) continue; b.vy += b.g * dt; const k = 1 - Math.min(1, b.drag * dt); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; const q = 1 - b.life / b.max; this.stage.dot(b.x, b.y, Math.max(1, Math.round(b.size * Math.min(1, q * 1.8))), b.color, b.round && b.size > 3); this.bits[n++] = b; }
    this.bits.length = n;
  }
}
