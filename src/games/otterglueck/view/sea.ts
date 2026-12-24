import { TAU, clamp, damp, hash2, lerp, rgb, type FloatingStick, type Renderer, type Rgb } from '@kit';
import { ISLANDS, REGIONS, REGION_IDS, creature, ofRegion, type Island, type RegionId } from '../sim/data';
import { SQUASH, coast, shore, trespass, type Sea } from '../sim/sea';
import { C, DUSK, LOOK, NIGHT, mix } from './palette';
import { drawStick } from './stick';
import { WAVE, WAVE_FRAMES, island, patches, waves, type Painted } from './paint';

interface Prop { name: string; x: number; y: number; flip?: boolean; light?: [Rgb, number, number]; who?: string; off?: number }
interface Bit { kind: 'foam' | 'ring' | 'drop' | 'spark' | 'text'; x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; text?: string; color?: Rgb; sprite?: string }
const LAMP: Rgb = [1, 0.78, 0.48];

/** What stands on an island. The same seed gives the same garden on every visit. */
export function furnish(i: Island): Prop[] {
  const out: Prop[] = [], taken: [number, number, number][] = [], r = i.r, put = (name: string, x: number, y: number, size: number, o: Partial<Prop> = {}) => { out.push({ name, x, y, ...o }); taken.push([x, y, size]); };
  const back = -r * SQUASH;
  put(`m-${i.mark}`, 0, i.harbor ? back * 0.3 : back * 0.1, i.harbor ? 38 : 32, { light: i.mark === 'iglu' ? [LAMP, 60, 14] : undefined });
  if (i.harbor) {
    const wide = i.mark === 'vulkan' ? 0.12 : 0;
    put('hotel', -r * (0.5 + wide), back * -0.24, 26, { light: [LAMP, 74, 16] }); put('werkstatt', r * (0.5 + wide), back * -0.24, 22, { light: [LAMP, 60, 12] });
    if (i.mark !== 'vulkan') { put(`haus-${i.region}`, -r * 0.42, back * 0.44, 16, { light: [LAMP, 46, 10] }); put(`haus-${i.region}`, r * 0.44, back * 0.4, 16, { light: [LAMP, 46, 10] }); }
    out.push({ name: 'steg', x: 0, y: coast(i, Math.PI / 2) * SQUASH + 6, light: [LAMP, 56, 14] });
  }
  if (i.who) put(`p-${i.who}`, i.harbor ? 17 : 19, r * SQUASH * (i.harbor ? 0.42 : 0.46), 9, { who: i.who });
  if (i.harbor) { put('p-kropf', -r * 0.5 + 28, r * SQUASH * 0.36, 8, { who: 'kropf' }); put('p-flint', r * 0.5 - 26, r * SQUASH * 0.38, 8, { who: 'flint' }); }
  const h = (n: number) => hash2(i.seed, n, 41);
  for (let n = 0; n < 60 && out.length < (i.harbor ? 22 : 17); n++) {
    const a = h(n * 3) * TAU, q = Math.sqrt(h(n * 3 + 1)) * (coast(i, a) - 24), x = Math.cos(a) * q, y = Math.sin(a) * q * SQUASH, k = h(n * 3 + 2), kind = k < 0.4 ? 0 : k < 0.75 ? 1 : 2, size = kind === 0 ? 12 : 8;
    if ((y > -4 && Math.abs(x) < 13 + size) || taken.some(([tx, ty, s]) => Math.hypot(x - tx, (y - ty) / SQUASH) < s + size)) continue;
    put(`p${kind}-${i.region}`, x, y, size, { flip: h(n + 200) < 0.5 });
  }
  return out;
}

export class SeaView {
  time = 0; camX = 0; camY = 0; shake = 0;
  private bits: Bit[] = []; private homes = new Map<string, { painted: Painted; props: Prop[] }>(); private work: { id: string; job: ReturnType<typeof island>; props: Prop[] } | null = null;
  private wake = 0; private tone = { sea: rgb(LOOK.heimat.sea), wave: rgb(LOOK.heimat.wave), day: LOOK.heimat.day, mist: 0 }; private look: RegionId | null = null;
  private gulls = Array.from({ length: 4 }, (_, i) => ({ x: hash2(i, 1) * 400 - 200, y: hash2(i, 2) * 500 - 250, a: hash2(i, 3) * TAU, t: i })); private dolphin: { x: number; y: number; t: number; flip: boolean } | null = null; private nextDolphin = 9;
  /** People with something to say, for the signs over their heads. */
  signs: Record<string, 'neu' | 'fertig' | undefined> = {};

  constructor(readonly r: Renderer) { r.setImage('wellen', waves()); r.setImage('flecken', patches()); }

  text(text: string, x: number, y: number, color: Rgb = C.white) { this.bits.push({ kind: 'text', text, x, y, vx: 0, vy: -22, t: 0, life: 1.3, size: 1, color }); }
  splash(x: number, y: number, n = 8) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; this.bits.push({ kind: 'drop', x, y, vx: Math.cos(a) * (16 + Math.random() * 22), vy: Math.sin(a) * 14 - 26, t: 0, life: 0.5 + Math.random() * 0.2, size: 2 }); } this.bits.push({ kind: 'ring', x, y, vx: 0, vy: 0, t: 0, life: 0.8, size: 22 }); }
  spark(x: number, y: number, n = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.bits.push({ kind: 'spark', x, y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 24 - 12, t: -i * 0.03, life: 0.7, size: 1 }); } }
  snap(sea: Sea) { this.look = null; this.camX = sea.s.x; this.camY = sea.s.y; }

  /** Paints islands that come near, one slice per frame. `all` finishes the job at once behind a curtain. */
  prepare(x: number, y: number, all = false) {
    do {
      if (this.work) { if (!this.work.job.next(all ? 9999 : 14)) return; const { id, job, props } = this.work; this.work = null; this.r.setImage(`i-${id}`, job.out.image); this.homes.set(id, { painted: job.out, props }); }
      const todo = ISLANDS.filter((i) => !this.homes.has(i.id) && Math.hypot(i.x - x, i.y - y) < (all ? 420 : 620)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (todo) this.work = { id: todo.id, job: island(todo), props: furnish(todo) };
    } while (all && this.work);
    for (const [id] of this.homes) { const i = ISLANDS.find((q) => q.id === id)!; if (Math.hypot(i.x - x, i.y - y) > 1000) { this.homes.delete(id); this.r.dropImage(`i-${id}`); } }
  }

  /** `covered` is the share of the height a menu hides at the bottom. */
  draw(sea: Sea, dt: number, o: { tier: number; light: number; target: { x: number; y: number } | null; covered?: number; zoomTo?: Island | null; stick?: FloatingStick['base']; css?: number }) {
    const { r } = this, { s } = sea; this.time += dt; const t = this.time;
    const W = r.gl.canvas.width, H = r.gl.canvas.height, lead = 0.42;
    const fx = o.zoomTo ? o.zoomTo.x : s.x + sea.vx * lead, fy = o.zoomTo ? o.zoomTo.y : s.y + sea.vy * lead;
    this.camX = damp(this.camX, fx, 3.4, dt); this.camY = damp(this.camY, fy, 3.4, dt); this.shake = damp(this.shake, 0, 8, dt);
    this.prepare(s.x, s.y);
    // Colours melt from one sea into the next.
    const l = LOOK[sea.region], k = this.look === null ? 1 : 1 - Math.exp(-dt * 1.1), T = this.tone; this.look = sea.region;
    T.sea = mix(T.sea, rgb(l.sea), k); T.wave = mix(T.wave, rgb(l.wave), k); T.day = mix(T.day, l.day, k); T.mist = lerp(T.mist, sea.region === 'nebel' ? 1 : 0, k);
    const dark = sea.dark, dusk = clamp(1 - Math.abs(dark - 0.4) / 0.4) * (sea.region === 'stern' ? 0 : 1), x0 = Math.round(this.camX - W / 2 + Math.sin(t * 71) * this.shake), y0 = Math.round(this.camY - H * (0.5 - (o.covered ?? 0) / 2) + Math.cos(t * 83) * this.shake);
    r.begin(x0, y0);
    const water = sea.rain ? mix(T.sea, [0.3, 0.42, 0.55], 0.3) : T.sea;
    this.tile('flecken', 256, 0, x0, y0, t * 1.5, 0, { tint: mix(water, C.dark, 0.35), alpha: 0.3 });
    const f = Math.floor(t * 5) % WAVE_FRAMES; this.tile('wellen', WAVE, f, x0, y0, t * 3, t * 1.4, { tint: T.wave, alpha: 0.3 }); this.tile('wellen', WAVE, (f + 3) % WAVE_FRAMES, x0 + 57, y0 + 31, -t * 2, t * 2.2, { tint: T.wave, alpha: 0.14 });
    if (sea.region === 'stern') for (let i = 0; i < 46; i++) { const x = mod(hash2(i, 5) * 400 - x0 * 0.7, W + 20) - 10, y = mod(hash2(i, 6) * 700 - y0 * 0.7, H + 20) - 10; if (Math.sin(t * 1.6 + i * 2.3) > -0.2) r.rectAt(Math.round(x), Math.round(y), i % 7 ? 1 : 2, i % 7 ? 1 : 2, C.gold, 0.75); }

    /* shoals, beaches and what lives at a fishing place */
    const items: { y: number; draw(): void }[] = [];
    for (const [id, h] of this.homes) {
      const i = ISLANDS.find((q) => q.id === id)!, { painted: p } = h, left = i.x - p.ox, top = i.y - p.oy;
      if (left > x0 + W || top > y0 + H || left + p.image.width < x0 || top + p.image.height < y0) continue;
      r.image(`i-${id}`, 0, 0, p.image.width, p.image.height, left, top);
      this.surf(i, t, T.wave);
      for (const q of h.props) this.prop(i, q, items, dark, t, x0, y0);
    }
    for (const p of sea.spots(x0 - 50, y0 - 50, x0 + W + 50, y0 + H + 50)) this.spot(p, t);
    for (const q of sea.rocks(x0 - 40, y0 - 40, x0 + W + 40, y0 + H + 40)) items.push({ y: q.y, draw: () => { r.ring(q.x, q.y + 1, 15 + Math.sin(t * 2 + q.x) * 1.5, 9 + Math.sin(t * 2 + q.x), C.foam, 0.5, 1); r.sprite(this.f(`see-${q.r}`), q.x, q.y, { flip: q.flip }); if (q.r === 'glut' || q.r === 'stern') r.light(q.x, q.y - 6, 34, q.r === 'glut' ? [1, 0.5, 0.25] : [1, 0.9, 0.6], 0.5 * (0.3 + dark)); } });
    for (const q of sea.floats) items.push({ y: q.y, draw: () => { if (q.kind !== 'boe') r.ring(q.x, q.y + 2, 9 + Math.sin(t * 3) * 1.5, 5, C.foam, 0.5, 1); r.sprite(r.atlas.look(q.kind, 'idle', t).frame, q.x, q.y); if (q.kind === 'boe') r.light(q.x, q.y - 5, 30, [0.6, 0.9, 1], 0.4); } });

    /* the boat */
    const move = clamp(sea.speed / 60);
    if ((this.wake -= dt * (0.3 + move)) < 0 && sea.speed > 9) { this.wake = 0.055; const nx = -Math.sin(s.heading), ny = Math.cos(s.heading); for (const e of [-1, 1]) this.bits.push({ kind: 'foam', x: s.x - Math.cos(s.heading) * 11 + nx * e * 6, y: s.y - Math.sin(s.heading) * 8 + ny * e * 5, vx: nx * e * 9, vy: ny * e * 7, t: 0, life: 0.9 + Math.random() * 0.4, size: 1 + Math.round(move + Math.random()) }); }
    for (const b of this.bits) if (b.kind === 'foam') r.rect(b.x, b.y, b.size, b.size, C.foam, 0.75 * (1 - b.t / b.life)); else if (b.kind === 'ring') r.ring(b.x, b.y, b.size * (0.25 + (b.t / b.life) * 0.9), b.size * 0.6 * (0.25 + (b.t / b.life) * 0.9), C.foam, 1 - b.t / b.life, 1);
    items.push({ y: s.y, draw: () => {
      const look = r.atlas.look(`boot-${o.tier}`, 'fahrt', t * (0.6 + move), s.heading);
      r.disc(s.x, s.y + 1, 17, 10, mix(water, C.dark, 0.6), 0.45);
      if (sea.boost > 0) r.ring(s.x, s.y, 20 + Math.sin(t * 20) * 2, 13, C.white, 0.6, 1);
      r.sprite(look.frame, s.x, s.y + 3, { flip: look.flip });
    } });
    if (this.dolphin) { const d = this.dolphin; items.push({ y: d.y, draw: () => r.sprite(r.atlas.look('delfin', 'sprung', d.t).frame, d.x + (d.flip ? -1 : 1) * d.t * 46, d.y, { flip: d.flip }) }); }
    items.sort((a, b) => a.y - b.y); for (const i of items) i.draw();

    this.mist(sea, x0, y0, W, H, t);
    this.sky(sea, x0, y0, W, H, t, dt, dark);
    r.light(s.x + Math.cos(s.heading) * 14, s.y - 10, o.light * (0.97 + Math.sin(t * 9) * 0.02), LAMP, dark * 1.05, 0.7);
    r.onTop(() => {
      drawStick(r, o.stick ?? null, o.css ?? 1);
      if (o.target && !o.zoomTo) this.arrow(s, o.target, t);
      for (const b of this.bits) {
        const u = b.t / b.life; if (b.t < 0) continue;
        if (b.kind === 'drop') r.rect(b.x, b.y, b.size, b.size, C.foam, 1 - u * 0.6);
        if (b.kind === 'spark') r.sprite(this.f('funkel'), b.x, b.y, { sx: 1 - u * 0.6, sy: 1 - u * 0.6 });
        if (b.kind === 'text') r.text(b.text!, b.x, b.y, { color: b.color, alpha: clamp((1 - u) * 3) });
      }
    });
    for (const b of this.bits) { b.t += dt; if (b.t > 0) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind === 'drop' || b.kind === 'spark') b.vy += 110 * dt; if (b.kind === 'text') b.vy *= 1 - dt * 2; } }
    this.bits = this.bits.filter((b) => b.t < b.life);
    let ambient = mix(T.day, DUSK, dusk * 0.75); ambient = mix(ambient, NIGHT, dark * (sea.region === 'stern' ? 0.75 : 0.95)); if (sea.rain) ambient = mix(ambient, [0.62, 0.68, 0.8], 0.45);
    r.end({ ambient, clear: water, vignette: 0.16 + dark * 0.2, haze: [0.02, 0.02, 0.03] });
  }

  private f(name: string) { return this.r.atlas.look(name, 'idle', this.time).frame; }
  private tile(name: string, n: number, frame: number, x0: number, y0: number, dx: number, dy: number, o: { tint: Rgb; alpha: number }) {
    const { r } = this, W = r.gl.canvas.width, H = r.gl.canvas.height, ox = -Math.round(mod(x0 + dx, n)), oy = -Math.round(mod(y0 + dy, n));
    for (let y = oy; y < H; y += n) for (let x = ox; x < W; x += n) r.imageAt(name, frame * n, 0, n, n, x, y, o);
  }
  /** Waves that run up the beach. */
  private surf(i: Island, t: number, c: Rgb) {
    const n = Math.round(i.r * 1.9), { r } = this;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, q = coast(i, a), w = Math.sin(t * 1.5 + Math.sin(a * 3 + i.seed) * 2.2), u = q + 2.2 + w * 2.2, v = q + 9 + ((t * 0.22 + hash2(i.seed, Math.floor(k / 5)) * 0.5) % 1) * 13;
      r.rect(i.x + Math.cos(a) * u, i.y + Math.sin(a) * u * SQUASH, 3, 2, C.foam, 0.85);
      if (hash2(Math.floor(k / 4), i.seed) > 0.45) r.rect(i.x + Math.cos(a) * v, i.y + Math.sin(a) * v * SQUASH, 3, 1, c, 0.55 * (1 - (v - q - 9) / 13));
    }
  }
  private prop(i: Island, q: Prop, items: { y: number; draw(): void }[], dark: number, t: number, x0: number, y0: number) {
    const { r } = this, x = i.x + q.x, pier = q.name === 'steg', y = i.y + q.y - (pier ? 0 : 7);
    if (x < x0 - 80 || x > x0 + r.gl.canvas.width + 80 || y < y0 - 20 || y > y0 + r.gl.canvas.height + 90) return;
    items.push({ y: pier ? y - 24 : y, draw: () => {
      const plant = /^p\d/.test(q.name);
      if (!pier) r.disc(x + 1, y + 1, q.who ? 6 : plant ? 8 : 20, q.who ? 3 : plant ? 4 : 8, C.dark, 0.22);
      r.sprite(r.atlas.look(q.name, 'idle', t + q.x * 0.1).frame, x, y, { flip: q.flip });
      if (q.light) r.light(x, y - q.light[2], q.light[1], q.light[0], dark * 0.95, 0.5);
      if (q.name === 'm-turm' || q.name === 'm-leuchtfeuer' || q.name === 'm-moorlicht') {
        const top = q.name === 'm-turm' ? 46 : q.name === 'm-moorlicht' ? 34 : 34; r.light(x, y - top, 70, [1, 0.9, 0.6], 0.5 + dark * 0.7, 0.6);
        for (let n = 1; n < 6; n++) for (const s of [0, Math.PI]) r.light(x + Math.cos(t * 0.6 + s) * n * 34, y - top * 0.5 + Math.sin(t * 0.6 + s) * n * 26, 22 + n * 8, [1, 0.92, 0.65], dark * 0.55, 1.2);
      }
      if (q.name === 'm-vulkan') r.light(x, y - 44, 80, [1, 0.5, 0.22], 0.7 + Math.sin(t * 5) * 0.08, 0.5);
      if (q.name === 'm-zelt' || q.name === 'm-palmen') r.light(x + (q.name === 'm-zelt' ? 22 : 2), y + 6, 54, [1, 0.62, 0.3], 0.35 + dark * 0.6 + Math.sin(t * 11) * 0.05);
      if (q.name === 'm-kristall' || q.name === 'm-steine' || q.name === 'm-pilze' || q.name === 'm-treppe') r.light(x, y - 14, 66, [0.6, 0.75, 1], 0.2 + dark * 0.6);
      if (q.who && this.signs[q.who]) r.sprite(this.f(this.signs[q.who] === 'fertig' ? 'ruf' : 'rede'), x, y - 31 - Math.abs(Math.sin(t * 3)) * 3);
    } });
    if (q.name === 'm-vulkan' || q.name === 'm-quelle') for (let n = 0; n < 5; n++) { const u = (t * 0.22 + n / 5) % 1; items.push({ y: y + 1, draw: () => r.disc(x + Math.sin(u * 5 + n) * 6 + u * 10, y - (q.name === 'm-vulkan' ? 46 : 6) - u * 44, 4 + u * 9, 3 + u * 7, q.name === 'm-vulkan' ? [0.55, 0.47, 0.52] : C.white, 0.5 * (1 - u)) }); }
  }
  private spot(p: ReturnType<Sea['spots']>[number], t: number) {
    const { r } = this, boss = p.kind === 'waechter', list = ofRegion(p.region), ink = mix(rgb(LOOK[p.region].sea), C.dark, 0.62);
    if (boss) {
      const id = list.find((c) => c.rarity === 4)!.id, a = t * 0.45, x = p.x + Math.cos(a) * 26, y = p.y + Math.sin(a) * 15, flip = Math.sin(a) > 0, big = id === 'luma' ? 0.72 : 1;
      r.disc(p.x, p.y, 74, 46, C.dark, 0.16); r.sprite(r.atlas.look(`f-${id}`, 'swim', t).frame, x, y, { tint: C.dark, flash: 1, alpha: 0.5, flip, sx: big, sy: big * 0.7 });
      for (let n = 0; n < 3; n++) { const u = (t * 0.35 + n / 3) % 1; r.ring(p.x, p.y, 30 + u * 60, 18 + u * 36, C.foam, 0.6 * (1 - u), 2); }
      return;
    }
    r.disc(p.x, p.y, 30, 19, ink, 0.28);
    const n = Math.min(4, p.charge);
    for (let i = 0; i < n; i++) { const c = list[Math.floor(hash2(p.seed, i) * 11)], a = t * (0.5 + i * 0.07) * (i % 2 ? 1 : -1) + i * 1.7, q = 11 + i * 4; r.sprite(r.atlas.look(`f-${creature(c.id).id}`, 'swim', t + i).frame, p.x + Math.cos(a) * q, p.y + Math.sin(a) * q * 0.6, { tint: ink, flash: 1, alpha: 0.72, flip: Math.sin(a) * (i % 2 ? 1 : -1) > 0, sx: 0.8, sy: 0.55 }); }
    const u = (t * 0.5 + p.seed % 7) % 1; r.ring(p.x + (p.seed % 13) - 6, p.y + (p.seed % 9) - 4, 3 + u * 15, 2 + u * 9, C.foam, 0.7 * (1 - u), 1);
    if (p.kind === 'blasen') for (let i = 0; i < 6; i++) { const v = (t * 0.7 + i / 6) % 1; r.ring(p.x + Math.sin(i * 2.4) * 13, p.y + Math.cos(i * 1.9) * 7 - v * 9, 1.5 + v * 2.5, 1.5 + v * 2.5, C.white, 1 - v * 0.7, 1); }
    if (p.kind === 'glitzer') { for (let i = 0; i < 4; i++) { const v = Math.sin(t * 3 + i * 1.6); if (v > 0) r.sprite(this.f('funkel'), p.x + Math.sin(i * 2.2) * 15, p.y + Math.cos(i * 2.9) * 9, { tint: C.gold, sx: v, sy: v }); } r.light(p.x, p.y, 30, [1, 0.85, 0.4], 0.35); }
  }
  /** Fog in front of seas that are still closed. */
  private mist(sea: Sea, x0: number, y0: number, W: number, H: number, t: number) {
    const { r } = this, step = 26;
    const closed = REGION_IDS.filter((q) => !sea.open(q) && Math.hypot(REGIONS[q].x - sea.s.x, REGIONS[q].y - sea.s.y) < 1700);
    if (closed.length) for (let gy = Math.floor(y0 / step) - 1; gy <= (y0 + H) / step + 1; gy++) for (let gx = Math.floor(x0 / step) - 1; gx <= (x0 + W) / step + 1; gx++) {
      const x = (gx + hash2(gx, gy, 1)) * step, y = (gy + hash2(gx, gy, 2)) * step; let q: RegionId | null = null, d = Infinity;
      for (const o of REGION_IDS) { const n = Math.hypot(x - REGIONS[o].x, y - REGIONS[o].y); if (n < d) { d = n; q = o; } }
      if (!q || sea.open(q)) continue;
      const k = clamp((trespass(q, x, y, (o) => sea.open(o)).depth - 6) / 70); if (k <= 0) continue;
      const w = 15 + hash2(gx, gy, 3) * 14 + Math.sin(t * 0.7 + gx) * 3; r.disc(x + Math.sin(t * 0.3 + gy) * 7, y, w, w * 0.68, rgb(LOOK[q].mist), 0.18 + k * 0.7);
    }
    if (this.tone.mist > 0.02) for (let i = 0; i < 12; i++) { const x = mod(hash2(i, 1) * 600 + t * (4 + i) - x0 * 0.9, W + 160) - 80, y = mod(hash2(i, 2) * 900 - y0 * 0.9, H + 80) - 40; r.disc(x + x0, y + y0, 60 + hash2(i, 3) * 30, 15 + hash2(i, 4) * 10, C.white, 0.13 * this.tone.mist); }
  }
  private sky(sea: Sea, x0: number, y0: number, W: number, H: number, t: number, dt: number, dark: number) {
    const { r } = this, { region } = sea;
    if (sea.rain) { for (let i = 0; i < 9; i++) { const u = (t * 1.6 + hash2(i, 7)) % 1, n = Math.floor(t * 1.6 + hash2(i, 7)); r.ring(x0 + hash2(i, n, 1) * W, y0 + hash2(i, n, 2) * H, 1 + u * 6, 1 + u * 3.5, C.foam, 0.6 * (1 - u), 1); } r.onTop(() => { for (let i = 0; i < 46; i++) { const y = mod(hash2(i, 1) * H + t * 330, H + 20) - 10; r.rectAt(Math.round(mod(hash2(i, 2) * W - y * 0.18, W)), Math.round(y), 1, 6, C.rain, 0.5); } }); }
    if (region === 'eis' || region === 'glut') r.onTop(() => { for (let i = 0; i < 34; i++) { const up = region === 'glut' ? -1 : 1, x = mod(hash2(i, 1) * 500 + Math.sin(t * 0.8 + i) * 12 - x0 * 0.8, W), y = mod(hash2(i, 2) * 700 + up * t * (14 + (i % 5) * 5) - y0 * 0.8, H); r.rectAt(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2, region === 'eis' ? C.white : i % 3 ? C.orange : [0.4, 0.34, 0.4], 0.85); } });
    if (region === 'nebel' || region === 'stern') for (let i = 0; i < 9; i++) { const x = x0 + mod(hash2(i, 1) * 500 + Math.sin(t * 0.5 + i * 2) * 26 - x0, W), y = y0 + mod(hash2(i, 2) * 700 + Math.cos(t * 0.4 + i) * 20 - y0, H), a = clamp(Math.sin(t * 1.3 + i * 1.7)); r.onTop(() => r.rect(x, y, 2, 2, region === 'nebel' ? [0.8, 1, 0.5] : C.gold, a)); r.light(x, y, 22, region === 'nebel' ? [0.7, 1, 0.4] : [1, 0.9, 0.6], a * (0.25 + dark * 0.5)); }
    if (dark < 0.7 && region !== 'stern') r.onTop(() => { for (const g of this.gulls) { g.t += dt; g.a += Math.sin(g.t * 0.3) * 0.25 * dt; g.x += Math.cos(g.a) * 26 * dt; g.y += Math.sin(g.a) * 20 * dt; const x = mod(g.x - x0, W + 120) - 60, y = mod(g.y - y0, H + 120) - 60, l = r.atlas.look('moewe', 'flug', Math.sin(g.t * 0.5) > 0.2 ? 0.1 : g.t, g.a); r.spriteAt(l.frame, x, y, { flip: l.flip }); } });
    if (!this.dolphin && (this.nextDolphin -= dt) < 0 && sea.speed > 40 && region !== 'glut') { const a = sea.s.heading + (Math.random() < 0.5 ? 1 : -1) * 0.9, x = sea.s.x + Math.cos(a) * 60, y = sea.s.y + Math.sin(a) * 60; this.nextDolphin = 14 + Math.random() * 20; if (ISLANDS.every((i) => shore(i, x, y) > 50)) { this.dolphin = { x, y, t: 0, flip: Math.cos(sea.s.heading) < 0 }; this.splash(x, y, 5); } }
    if (this.dolphin && (this.dolphin.t += dt) > 0.86) { const d = this.dolphin; this.splash(d.x + (d.flip ? -40 : 40), d.y, 7); this.dolphin = null; }
  }
  private arrow(from: { x: number; y: number }, to: { x: number; y: number }, t: number) {
    const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy); if (d < 120) return;
    const a = Math.atan2(dy, dx), q = 40 + Math.sin(t * 4) * 2; this.r.sprite(this.f('pfeil'), from.x + Math.cos(a) * q, from.y - 8 + Math.sin(a) * q * 0.86, { rot: a });
  }
}
const mod = (a: number, n: number) => ((a % n) + n) % n;
