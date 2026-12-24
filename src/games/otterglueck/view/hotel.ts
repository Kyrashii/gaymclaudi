/** The fish hotel: one big tank per sea, with everybody who has moved in. */
import { clamp, damp, hash2, rgb, type Renderer, type Rgb } from '@kit';
import { GUARDIANS, bodyPx, creature, ofRegion, type RegionId } from '../sim/data';
import { C, LOOK, mix } from './palette';
import { GROUND, column, ground } from './paint';

interface Guest { id: string; x: number; y: number; tx: number; ty: number; dir: 1 | -1; t: number; hop: number; seed: number }
export class HotelView {
  private guests: Guest[] = []; private region: RegionId | null = null; private time = 0; private hearts: { x: number; y: number; t: number }[] = []; private W = 0; private H = 0;
  constructor(private r: Renderer) {}

  enter(region: RegionId, guests: Record<string, number>, tamed: boolean) {
    this.region = region; this.hearts = [];
    this.r.setImage('h-saeule', column(region, 256)); this.r.setImage('h-grund', ground(region, 7));
    const ids = ofRegion(region).filter((c) => c.rarity < 4 && guests[c.id]).flatMap((c) => (guests[c.id] > 3 && !c.ground ? [c.id, c.id] : [c.id]));
    this.guests = ids.map((id, i) => ({ id, x: 30 + hash2(i, 1) * 180, y: 60 + hash2(i, 2) * 160, tx: 100, ty: 120, dir: hash2(i, 3) < 0.5 ? 1 : -1, t: hash2(i, 4) * 4, hop: 0, seed: i }));
    if (tamed && region !== 'stern') this.guests.unshift({ id: GUARDIANS[region], x: -80, y: 90, tx: 400, ty: 90, dir: 1, t: 0, hop: 0, seed: 99 });
  }
  /** Who is under the finger. */
  poke(x: number, y: number): string | null {
    const g = [...this.guests].reverse().find((q) => Math.hypot(q.x - x, q.y - y) < Math.max(15, bodyPx(creature(q.id)) * 0.55)); if (!g) return null;
    g.hop = 1; for (let i = 0; i < 4; i++) this.hearts.push({ x: g.x + (i - 1.5) * 7, y: g.y - 8, t: -i * 0.08 }); return g.id;
  }
  draw(dt: number, top: number, bottom: number) {
    const { r } = this, region = this.region!, l = LOOK[region], t = (this.time += dt), W = (this.W = r.gl.canvas.width), H = (this.H = r.gl.canvas.height), floor = H - bottom - 14;
    r.begin(0, 0);
    for (let y = 0; y < H; y += 256) for (let x = 0; x < W; x += 32) r.imageAt('h-saeule', 0, 0, 32, 256, x, y, { sy: Math.max(1, H / 256) });
    for (let i = 0; i < 6; i++) r.rect(-30 + i * 56 + Math.sin(t * 0.25 + i) * 12, H * 0.32, 13 + (i % 3) * 8, H * 0.9, C.white, 0.07, 0.3);
    // Portholes to the corridor keep it a hotel.
    for (let i = 0; i < 4; i++) { const x = W * (0.14 + i * 0.24), y = top + 26 + (i % 2) * 12; r.disc(x, y, 13, 13, mix(rgb(l.wall), C.ink, 0.35), 0.8); r.disc(x, y, 9, 9, [1, 0.86, 0.56], 0.9); r.disc(x + 3, y - 3, 3, 3, C.white, 0.8); r.light(x, y, 46, [1, 0.8, 0.5], 0.4); }
    const u = (n: number, back: boolean) => { for (let i = 0; i < n; i++) { const h = (k: number) => hash2(i, k, back ? 3 : 4); r.sprite(r.atlas.look(`u${Math.floor(h(1) * 4)}-${region}`, 'idle', t + i).frame, (i + h(2)) * (W / n), floor + (back ? 2 : 18) + h(3) * 5, { flip: h(4) < 0.5, tint: back ? [0.74, 0.8, 0.92] as Rgb : C.white }); } };
    u(9, true); for (let x = 0; x < W; x += GROUND) r.image('h-grund', 0, 0, GROUND, 90, x, floor - 8); if (floor + 80 < H) r.rectAt(0, floor + 80, W, H - floor - 80, rgb(l.floor[2]));
    for (const g of this.guests) {
      const c = creature(g.id), big = c.rarity === 4, half = bodyPx(c) / 2; g.t -= dt; g.hop = damp(g.hop, 0, 3, dt);
      if (big) { g.x += g.dir * 9 * dt; if (g.x > W + 130) g.dir = -1; if (g.x < -130) g.dir = 1; g.y = top + (floor - top) * 0.42 + Math.sin(t * 0.5) * 8; }
      else { if (g.t < 0) { g.t = 2 + Math.random() * 4; g.tx = 16 + Math.random() * (W - 32); g.ty = top + 46 + Math.random() * Math.max(20, floor - top - 70); } const slow = c.temper === 'traege' ? 0.25 : c.temper === 'gierig' ? 1 : 0.5, vx = clamp(g.tx - g.x, -26, 26) * slow; if (Math.abs(vx) > 2) g.dir = vx > 0 ? 1 : -1; g.x += vx * dt; g.y = c.ground ? floor - half * 0.25 : clamp(damp(g.y, g.ty + Math.sin(t + g.seed) * 5, 0.5, dt), top + 30, floor - 12); }
      r.sprite(r.atlas.look(`f-${g.id}`, 'swim', t + g.seed).frame, g.x, g.y - Math.sin(g.hop * Math.PI) * 10, { flip: g.dir < 0, sx: 1 + g.hop * 0.2, sy: 1 + g.hop * 0.2, alpha: big ? 0.55 : 1, tint: big ? mix(rgb(l.deep[1]), C.white, 0.35) : C.white });
    }
    u(5, false);
    r.onTop(() => { for (let i = 0; i < 12; i++) { const k = (t * 0.16 + hash2(i, 6)) % 1; r.ring((hash2(i, 5) * W + Math.sin(t + i) * 5), floor - k * (floor - top), 1.5 + (i % 3), 1.5 + (i % 3), C.foam, 0.6 * (1 - k), 1); } for (const h of this.hearts) if (h.t > 0) r.sprite(r.atlas.look('herz', 'idle', 0).frame, h.x, h.y - h.t * 30, { alpha: clamp(1.6 - h.t * 1.6) }); });
    for (const h of this.hearts) h.t += dt; this.hearts = this.hearts.filter((h) => h.t < 1);
    r.end({ ambient: l.day, vignette: 0.25 });
  }
}
