/** The fish hotel: one big tank per sea, with everybody who has moved in. */
import { clamp, damp, hash2, rgb, type Renderer, type Rgb } from '@kit';
import { GUARDIANS, bodyPx, creature, ofRegion, type RegionId } from '../sim/data';
import { C, LOOK, mix } from './palette';
import { GROUND, column, ground } from './paint';
import { EMPTY, PLAY, SLOTS, THINGS, type Floor } from '../sim/moebel';

interface Guest { id: string; x: number; y: number; tx: number; ty: number; dir: 1 | -1; t: number; hop: number; seed: number; at: number | null; play: number; gone: number }
export class HotelView {
  private guests: Guest[] = []; private region: RegionId | null = null; private time = 0; private hearts: { x: number; y: number; t: number }[] = []; private W = 0;
  private rooms: Floor = EMPTY; private drop: number[] = SLOTS.map(() => 1); private bits: { x: number; y: number; t: number; what: 'note' | 'herz' | 'blase' }[] = []; private top = 0; private foot = 0;
  constructor(private r: Renderer) {}

  enter(region: RegionId, guests: Record<string, number>, tamed: boolean, rooms: Floor) {
    this.region = region; this.hearts = []; this.bits = []; this.rooms = rooms; this.drop.fill(1);
    this.r.setImage('h-saeule', column(region, 256)); this.r.setImage('h-grund', ground(region, 7));
    const ids = ofRegion(region).filter((c) => c.rarity < 4 && guests[c.id]).flatMap((c) => (guests[c.id] > 3 && !c.ground ? [c.id, c.id] : [c.id]));
    this.guests = ids.map((id, i) => ({ id, x: 30 + hash2(i, 1) * 180, y: 60 + hash2(i, 2) * Math.max(120, this.r.gl.canvas.height - 250), tx: 30 + hash2(i, 5) * 180, ty: 70 + hash2(i, 2) * Math.max(120, this.r.gl.canvas.height - 260), dir: hash2(i, 3) < 0.5 ? 1 : -1, t: hash2(i, 4) * 4, hop: 0, seed: i, at: null, play: 0, gone: 0 }));
    if (tamed && region !== 'stern') this.guests.unshift({ id: GUARDIANS[region], x: -80, y: 90, tx: 400, ty: 90, dir: 1, t: 0, hop: 0, seed: 99, at: null, play: 0, gone: 0 });
  }
  /** The furniture has changed: a new piece drops in and everybody comes to look. */
  furnish(rooms: Floor) {
    rooms.forEach((t, i) => { if (t && t !== this.rooms[i]) { this.drop[i] = 0; for (const g of this.guests) if (creature(g.id).rarity < 4 && Math.random() < 0.7) { g.at = i; g.play = 0; g.t = 6 + Math.random() * 3; } } else if (t !== this.rooms[i]) for (const g of this.guests) if (g.at === i) { g.at = null; g.play = 0; g.t = 0; } });
    this.rooms = rooms;
  }
  /** Where a place is, in game pixels: the foot of a piece that stands, the hook of one that hangs. */
  place(i: number) { const s = SLOTS[i]; return { x: Math.round(s.x * this.W), y: s.hangs ? Math.round(this.top + (this.foot - this.top) * (s.x < 0.5 ? 0.02 : 0.12)) : this.foot }; }
  /** Who is under the finger. */
  poke(x: number, y: number): string | null {
    const g = [...this.guests].reverse().find((q) => q.gone < 0.6 && Math.hypot(q.x - x, q.y - y) < Math.max(15, bodyPx(creature(q.id)) * 0.55)); if (!g) return null;
    g.hop = 1; for (let i = 0; i < 4; i++) this.hearts.push({ x: g.x + (i - 1.5) * 7, y: g.y - 8, t: -i * 0.08 }); return g.id;
  }
  draw(dt: number, top: number, bottom: number, side: number) {
    const { r } = this, region = this.region!, l = LOOK[region], t = (this.time += dt), all = r.gl.canvas.width, W = (this.W = all - side), H = r.gl.canvas.height, floor = H - bottom - 14; this.top = top + 4; this.foot = floor + 4;
    r.begin(0, 0);
    for (let x = 0; x < all; x += 32) r.imageAt('h-saeule', 0, 0, 32, 256, x, 0, { sy: H / 256 });
    for (let i = 0; i < 6; i++) r.rect(-30 + i * 56 + Math.sin(t * 0.25 + i) * 12, H * 0.32, 13 + (i % 3) * 8, H * 0.9, C.white, 0.07, 0.3);
    // Portholes to the corridor keep it a hotel.
    for (let i = 0; i < 4; i++) { const x = W * (0.14 + i * 0.24), y = top + 26 + (i % 2) * 12; r.disc(x, y, 13, 13, mix(rgb(l.wall), C.ink, 0.35), 0.8); r.disc(x, y, 9, 9, [1, 0.86, 0.56], 0.9); r.disc(x + 3, y - 3, 3, 3, C.white, 0.8); r.light(x, y, 46, [1, 0.8, 0.5], 0.4); }
    const u = (n: number, back: boolean) => { for (let i = 0; i < n; i++) { const h = (k: number) => hash2(i, k, back ? 3 : 4); r.sprite(r.atlas.look(`u${Math.floor(h(1) * 4)}-${region}`, 'idle', t + i).frame, (i + h(2)) * (W / n), floor + (back ? 2 : 18) + h(3) * 5, { flip: h(4) < 0.5, tint: back ? [0.74, 0.8, 0.92] as Rgb : C.white }); } };
    u(9, true); for (let x = 0; x < all; x += GROUND) r.image('h-grund', 0, 0, GROUND, 90, x, floor - 8); if (floor + 80 < H) r.rectAt(0, floor + 80, all, H - floor - 80, rgb(l.floor[2]));
    this.rooms.forEach((id, i) => {
      if (!id) return; const s = this.place(i), k = (this.drop[i] = Math.min(1, this.drop[i] + dt * 2.2)), b = k < 1 ? 1 - (1 - k) ** 2 : 1, squash = k > 0.7 && k < 1 ? Math.sin((k - 0.7) / 0.3 * Math.PI) * 0.16 : 0, off = (1 - Math.min(1, b * 1.25)) * (SLOTS[i].hangs ? -90 : -(floor - top));
      const sway = SLOTS[i].hangs ? Math.sin(t * 0.8 + i) * 0.03 : 0; r.sprite(r.atlas.look(`h-${id}`, 'idle', t + i * 0.3).frame, s.x, s.y + off, { rot: sway, sx: 1 + squash, sy: 1 - squash });
      if (id === 'leuchtturm') { r.light(s.x, s.y - 53, 90, [1, 0.8, 0.45], 0.8); r.light(s.x + Math.cos(t) * 60, s.y - 53, 50, [1, 0.85, 0.5], 0.5); } if (id === 'kamin') r.light(s.x, s.y - 10, 60, [1, 0.55, 0.25], 0.7 + Math.sin(t * 13) * 0.12);
      if (id === 'kugel') for (let n = 0; n < 7; n++) { const a = t * 0.5 + n * 0.9; r.light(s.x + Math.cos(a) * W * 0.5, s.y + 90 + Math.sin(a * 1.7 + n) * 70, 24, ([[1, 0.5, 0.8], [0.5, 0.8, 1], [1, 0.9, 0.5]] as Rgb[])[n % 3], 0.75); }
      if (id === 'quallenlampe') r.light(s.x, s.y + 32, 70, [1, 0.6, 1], 0.6); if (id === 'lampions') r.light(s.x, s.y + 22, 80, [1, 0.75, 0.5], 0.5); if (id === 'papiermond') r.light(s.x, s.y + 44, 70, [1, 0.9, 0.6], 0.6); if (id === 'disko') r.light(s.x, s.y - 6, 70, ([[1, 0.4, 0.6], [1, 0.8, 0.3], [0.4, 0.8, 1], [0.6, 0.5, 1]] as Rgb[])[Math.floor(t * 3) % 4], 0.6);
      if (id === 'wanne' && Math.random() < dt * 3) this.bits.push({ x: s.x + (Math.random() - 0.5) * 34, y: s.y - 20, t: 0, what: 'blase' });
    });
    for (const g of this.guests) {
      const c = creature(g.id), big = c.rarity === 4, half = bodyPx(c) / 2; g.t -= dt; g.hop = damp(g.hop, 0, 3, dt);
      if (big) { g.x += g.dir * 9 * dt; if (g.x > W + 130) g.dir = -1; if (g.x < -130) g.dir = 1; g.y = top + (floor - top) * 0.42 + Math.sin(t * 0.5) * 8; }
      else if (g.at !== null && this.rooms[g.at]) this.enjoy(g, dt, t, half);
      else { g.gone = damp(g.gone, 0, 5, dt); if (g.t < 0) { this.choose(g); g.t = 2 + Math.random() * 4; g.tx = 16 + Math.random() * (W - 32); g.ty = top + 46 + Math.random() * Math.max(20, floor - top - 70); } const slow = c.temper === 'traege' ? 0.25 : c.temper === 'gierig' ? 1 : 0.5, vx = clamp(g.tx - g.x, -26, 26) * slow; if (Math.abs(vx) > 2) g.dir = vx > 0 ? 1 : -1; g.x += vx * dt; g.y = c.ground ? floor - half * 0.25 : clamp(damp(g.y, g.ty + Math.sin(t + g.seed) * 5, 0.5, dt), top + 30, floor - 12); }
      const small = 1 - g.gone, dance = g.play > 0 && g.at !== null && this.rooms[g.at] && THINGS[this.rooms[g.at]!].play === 'tanzen' ? Math.sin(t * 9 + g.seed) * 0.35 : 0; if (small < 0.12) continue;
      r.sprite(r.atlas.look(`f-${g.id}`, 'swim', (t + g.seed) * (g.play > 0 && !dance ? 0.45 : 1)).frame, g.x, g.y - Math.sin(g.hop * Math.PI) * 10, { flip: g.dir < 0, rot: dance, sx: (1 + g.hop * 0.2) * small, sy: (1 + g.hop * 0.2) * small, alpha: big ? 0.55 : 1, tint: big ? mix(rgb(l.deep[1]), C.white, 0.35) : C.white });
    }
    u(5, false);
    r.onTop(() => { for (let i = 0; i < 12; i++) { const k = (t * 0.16 + hash2(i, 6)) % 1; r.ring((hash2(i, 5) * W + Math.sin(t + i) * 5), floor - k * (floor - top), 1.5 + (i % 3), 1.5 + (i % 3), C.foam, 0.6 * (1 - k), 1); } for (const b of this.bits) { const a = clamp((1.5 - b.t) * 1.6), y = b.y - b.t * 24, x = b.x + Math.sin(b.t * 5 + b.x) * 3; if (b.what === 'blase') r.ring(x, y, 2.5, 2.5, C.foam, a, 1); else r.sprite(r.atlas.look(b.what, 'idle', 0).frame, x, y, { alpha: a }); } for (const h of this.hearts) if (h.t > 0) r.sprite(r.atlas.look('herz', 'idle', 0).frame, h.x, h.y - h.t * 30, { alpha: clamp(1.6 - h.t * 1.6) }); });
    for (const b of this.bits) b.t += dt; this.bits = this.bits.filter((b) => b.t < 1.5);
    for (const h of this.hearts) h.t += dt; this.hearts = this.hearts.filter((h) => h.t < 1);
    r.end({ ambient: l.day, vignette: 0.25 });
  }
  /** Often enough somebody would rather do something than swim about. */
  private choose(g: Guest) {
    if (Math.random() > 0.55) return; const { temper } = creature(g.id), all = this.rooms.flatMap((t, i) => (t ? [i] : [])), fond = all.filter((i) => PLAY[THINGS[this.rooms[i]!].play].loved.includes(temper)), from = fond.length && Math.random() < 0.8 ? fond : all;
    if (!from.length) return; g.at = from[Math.floor(Math.random() * from.length)]; g.play = 0; g.t = 5 + Math.random() * 4;
  }
  private enjoy(g: Guest, dt: number, t: number, half: number) {
    const thing = THINGS[this.rooms[g.at!]!], at = this.place(g.at!), c = creature(g.id), x = at.x + thing.x, y = at.y + thing.y, w = 24 + half; let tx = x, ty = y;
    if (thing.play === 'kreisen') { const a = t * 0.9 + g.seed * 1.3; tx = x + Math.cos(a) * w; ty = y + Math.sin(a) * 15; }
    if (thing.play === 'tanzen') { tx = x + (((g.seed * 37) % 60) - 30); ty = y - 8 - Math.abs(Math.sin(t * 4.5 + g.seed)) * 12; }
    if (thing.play === 'ruhen') { tx = x + (((g.seed * 23) % 30) - 15); ty = y - half * 0.35 + Math.sin(t * 1.4 + g.seed) * 1.5; }
    if (c.ground) ty = Math.max(ty, this.foot - 4 - half * 0.25);
    const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), v = g.play ? Math.min(d * 5, 90) : Math.min(d * 3, 48);
    if (d > 0.5) { g.x += (dx / d) * v * dt; g.y += (dy / d) * v * dt; } if (Math.abs(dx) > 3 && !(thing.play === 'ruhen' && g.play)) g.dir = dx > 0 ? 1 : -1;
    if (!g.play && d > 9) { g.t = Math.max(g.t, 3); g.gone = damp(g.gone, 0, 5, dt); return; }
    g.play += dt;
    if (thing.play === 'verstecken') { const peek = g.play % 2.6 > 1.7 ? 0.3 : 1; g.gone = damp(g.gone, g.t < 0.6 ? 0 : peek, 7, dt); }
    if (Math.random() < dt * (thing.play === 'tanzen' ? 0.7 : 0.16)) this.bits.push({ x: g.x, y: g.y - half * 0.6, t: 0, what: thing.play === 'tanzen' ? 'note' : PLAY[thing.play].loved.includes(c.temper) ? 'herz' : 'blase' });
    if (g.t < 0) { g.at = null; g.play = 0; g.t = 1.5 + Math.random() * 3; g.tx = 16 + Math.random() * (this.W - 32); g.ty = this.top + 60 + Math.random() * Math.max(20, this.foot - this.top - 110); }
  }
}
