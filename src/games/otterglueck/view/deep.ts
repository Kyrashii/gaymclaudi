/** The cut through the water: boat above, bait on its line, everything that lives below. */
import { TAU, clamp, damp, ease, hash2, lerp, rgb, type FloatingStick, type Renderer, type Rgb } from '@kit';
import { PPM, bigness, bodyPx, harborOf, type LureId, type RegionId } from '../sim/data';
import { HALF, type Deep, type DeepEvent, type Fish } from '../sim/deep';
import { GOLD } from '../sim/fight';
import { C, DUSK, LOOK, NIGHT, mix } from './palette';
import { drawStick } from './stick';
import { GROUND, SKY, cliffs, column, ground, heaven } from './paint';

interface Bit { kind: 'bubble' | 'drop' | 'spark' | 'text' | 'heart' | 'dust' | 'ring'; x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; text?: string; color?: Rgb }
/** Where the tip of the rod is, per clip and frame, seen from the middle of the boat. */
const TIP: Record<string, [number, number][]> = {
  warten: [[37, -38], [38, -43], [37, -38], [42, -38]], ziehen: [[45, -35], [42, -39], [45, -35], [46, -30]], werfen: [[36, -39], [19, -53], [9, -58], [26, -49], [44, -35]], jubel: [[25, -50], [24, -53], [25, -50], [27, -50]],
};
const LAMP: Rgb = [1, 0.84, 0.56], EDGE = 62, WALL = 96;

export interface DeepLook { tier: number; light: number; lure: LureId; known(id: string): boolean; dark: number; dusk: number; rain: boolean; gold: number | null; lean: number; stick: FloatingStick['base']; css: number }

export class DeepView {
  time = 0; private camX = 0; private camY = 0; private shake = 0; private bits: Bit[] = []; private region: RegionId = 'heimat'; private height = 0; private act = 0; private actT = 0; private tension = 0; private bubbleIn = 0; private flash = 0; private gloom = 0;
  constructor(readonly r: Renderer) {}

  enter(d: Deep) {
    const { r } = this, { region } = d.spot, h = Math.round(d.floor) + 10, seed = d.spot.seed % 997;
    this.region = region; this.height = h; this.bits = []; this.act = this.actT = 0; this.tension = 0;
    r.setImage('saeule', column(region, h)); r.setImage('fels-l', cliffs(h, seed)); r.setImage('fels-r', cliffs(h, seed + 50, true)); r.setImage('grund', ground(region, seed)); r.setImage('himmel', heaven(region));
    this.camX = 0; this.camY = -r.gl.canvas.height * 0.5;
  }

  text(text: string, x: number, y: number, color: Rgb = C.white, life = 1.1) { this.bits.push({ kind: 'text', text, x, y, vx: 0, vy: -20, t: 0, life, size: 1, color }); }
  private burst(kind: Bit['kind'], x: number, y: number, n: number, speed = 40, color?: Rgb) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(), v = speed * (0.5 + Math.random() * 0.7); this.bits.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + Math.random() * 0.6, size: 1 + Math.random() * 2, color }); } }
  private spray(x: number, n: number, v = 1) { for (let i = 0; i < n; i++) this.bits.push({ kind: 'drop', x: x + (Math.random() - 0.5) * 12, y: -1, vx: (Math.random() - 0.5) * 90 * v, vy: -(50 + Math.random() * 90) * v, t: 0, life: 1.4, size: Math.random() < 0.4 ? 3 : 2 }); for (let i = 0; i < 2; i++) this.bits.push({ kind: 'ring', x, y: 1, vx: 0, vy: 0, t: -i * 0.15, life: 0.9, size: 26 * v }); }

  on(e: DeepEvent, d: Deep) {
    const { x, y } = d.hook;
    switch (e.t) {
      case 'splash': this.spray(x, 12, 0.7); this.burst('bubble', x, 8, 8, 18); break;
      case 'floor': this.burst('dust', x, y + 3, 8, 22); break;
      case 'notice': this.text('?', e.fish.x, e.fish.y - 14, C.cream, 0.9); break;
      case 'nibble': this.burst('bubble', x, y, 4, 22); break;
      case 'bite': this.burst('ring', x, y, 1, 0, C.gold); this.shake = 2; break;
      case 'set': this.burst('spark', x, y, e.quick ? 12 : 6, 80); this.shake = 4; this.flash = 0.5; if (e.quick) this.text('Blitzschnell!', x, y - 34, C.gold); break;
      case 'miss': this.text('Zu spät', x, y - 24, C.pink); this.burst('bubble', x, y, 6, 40); break;
      case 'flee': this.burst('bubble', e.fish.x, e.fish.y, 7, 34); break;
      case 'pearl': this.burst('spark', e.x, e.y, 6, 46); this.text(`+${e.worth}`, e.x, e.y - 8, C.cream, 0.8); break;
      case 'grab': this.burst('dust', x, y, 12, 40); this.shake = 3; break;
      case 'dash': this.burst('bubble', x, y, 7, 50); this.shake = 2.5; break;
      case 'tired': this.text('Müde!', x, y - 40, C.green); break;
      case 'zap': this.flash = 0.7; this.shake = 6; this.burst('spark', x, y, 10, 90); this.text('Bzzt!', x, y - 34, C.pink); break;
      case 'special': this.act = 1; this.actT = 0; this.shake = 8; this.burst('bubble', x, y + 20, 30, 90); break;
      case 'lost': this.text(e.how === 'snapped' ? 'Schnur gerissen!' : 'Entwischt!', x, y - 26, C.pink, 1.5); this.burst('bubble', x, y, 14, 70); this.shake = 5; break;
      case 'landed': this.spray(x, 26, 1.25); this.shake = 4; break;
    }
  }

  draw(d: Deep, dt: number, o: DeepLook) {
    const { r } = this, t = (this.time += dt), W = r.gl.canvas.width, H = r.gl.canvas.height, l = LOOK[this.region], { hook } = d;
    const above = d.phase === 'cast' || d.phase === 'leap' || d.phase === 'done', half = Math.max(0, HALF + 24 - W / 2), giant = d.on && d.on.c.rarity === 4;
    const tx = clamp(above ? 8 : hook.x, -half, half), look = d.phase === 'sink' ? 0.44 : giant ? 0.32 : 0.4, ty = above ? -H * 0.52 : Math.max(-H * 0.52, Math.min(hook.y - H * look + hook.vy * 0.12, this.height + 74 - H));
    this.camX = damp(this.camX, tx, 5, dt); this.camY = damp(this.camY, ty, d.phase === 'up' || above ? 6 : 8, dt); this.shake = damp(this.shake, 0, 9, dt); this.flash = damp(this.flash, 0, 9, dt);
    const x0 = Math.round(this.camX - W / 2 + Math.sin(t * 80) * this.shake), y0 = Math.round(this.camY + Math.cos(t * 67) * this.shake);
    r.begin(x0, y0);
    if (y0 < 4) this.heaven(d, x0, y0, W, t, o);

    /* water */
    const top = Math.max(0, y0);
    for (let x = Math.floor(x0 / 32) * 32; x < x0 + W; x += 32) r.image('saeule', 0, top, 32, Math.min(H + 8, this.height - top), x, top);
    if (y0 < 300) for (let i = 0; i < 6; i++) { const a = 0.09 * (0.6 + 0.4 * Math.sin(t * 0.5 + i * 2)) * (1 - o.dark * 0.7) * clamp(1.2 - y0 / 300); r.rect(-150 + i * 62 + Math.sin(t * 0.2 + i) * 14 - 20, 120, 13 + (i % 3) * 9, 270, C.white, a, 0.3); }
    this.murk(x0, y0, W, H, t, l.deep[0]);
    this.walls(1, x0, y0, W, H, mix(rgb(l.wall), rgb(l.deep[1]), 0.45), 26);
    this.floor(d, x0, y0, W, H, t, false);
    this.walls(0, x0, y0, W, H, mix(rgb(l.wall), C.ink, 0.12), 0);

    /* who lives here */
    for (const p of d.pearls) if (!p.got && p.y > y0 - 10 && p.y < y0 + H + 10) { const y = p.y + Math.sin(t * 1.7 + p.x) * 2; r.sprite(this.f('perle'), p.x, y); r.light(p.x, y, 16, [0.9, 0.95, 1], 0.5); if (Math.sin(t * 2 + p.x) > 0.93) r.sprite(this.f('funkel'), p.x + 3, y - 3); }
    if (d.chest && !(d.gotChest || d.chest.taken)) { r.sprite(this.f('truhe'), d.chest.x, d.floor + 1); r.light(d.chest.x, d.chest.y - 4, 44, C.gold, 0.55 + Math.sin(t * 3) * 0.12); if (Math.sin(t * 4) > 0.3) r.sprite(this.f('funkel'), d.chest.x + Math.sin(Math.floor(t) * 5) * 9, d.chest.y - 10, { tint: C.gold }); }
    const order = [...d.fish].sort((a, b) => Number(b.c.rarity === 4) - Number(a.c.rarity === 4) || Number(a.mood === 'hooked') - Number(b.mood === 'hooked'));
    for (const f of order) this.fish(f, d, t, o, y0, H);
    for (const j of d.jellies) { r.sprite(r.atlas.look('stachelqualle', 'idle', t + j.seed).frame, j.x, j.y); r.light(j.x, j.y, 32, [1, 0.4, 0.8], 0.5 + 0.2 * Math.sin(t * 3 + j.seed)); }
    this.floor(d, x0, y0, W, H, t, true);

    /* line and bait */
    const clip = d.phase === 'cast' ? 'werfen' : d.phase === 'leap' ? 'jubel' : d.phase === 'fight' ? 'ziehen' : 'warten', bob = Math.sin(t * 1.4) * 1.2, ct = d.phase === 'cast' ? d.t : t;
    const fps = { warten: 3, ziehen: 9, werfen: 9, jubel: 6 }[clip], tips = TIP[clip], [ax, ay] = tips[clip === 'werfen' ? Math.min(4, Math.floor(ct * fps)) : Math.floor(ct * fps) % 4], tipX = ax - 12, tipY = ay + 3 + bob;
    if (d.phase !== 'leap' && d.phase !== 'done') { this.line(tipX, tipY, hook.x, hook.y, d, t, y0, H); if (d.phase !== 'fight' || !d.on) this.bait(d, o.lure, t); }
    if (d.phase === 'fight' && !d.on) r.sprite(this.f('truhe'), hook.x, hook.y + 14, { rot: Math.sin(t * 3) * 0.1 });
    if (y0 < 60) {
      this.surface(x0, W, t, l.wave);
      r.sprite(r.atlas.look(`angler-${o.tier}`, clip, ct).frame, -12, 3 + bob, { rot: d.phase === 'fight' ? this.tension * 0.05 : Math.sin(t * 1.1) * 0.015 });
      r.light(26, -20 + bob, 60, [1, 0.78, 0.48], o.dark);
      this.surface(x0, W, t + 2, l.sea, 3);
    }
    if (d.phase === 'leap') this.leap(d, t);

    /* light: the deeper, the darker, and the lamp on the hook does the rest */
    const m = Math.max(0, hook.y) / PPM, deep = above ? 0 : clamp((m - 7) / 42) * 0.8, dim = this.act && this.region === 'nebel' ? clamp(1 - Math.abs(this.actT - 1.6) / 1.6) : 0, star = this.region === 'stern';
    const night = clamp(Math.max(deep, o.dark * (star ? 0.55 : 0.72)) + deep * o.dark * 0.12 + dim * 0.3, 0, 0.96);
    this.gloom = night; const L = o.light * (1 - dim * 0.5);
    if (!above) { r.light(hook.x, hook.y - 2, L * 1.35, LAMP, night * 1.1, 0.75); r.light(hook.x, hook.y - 2, L * 0.6, LAMP, night * 0.4, 0.8); }
    this.specials(d, x0, y0, W, H, t, dt);
    r.onTop(() => { if (!above) drawStick(r, o.stick, o.css); this.over(d, t, x0, y0, o); });
    for (const b of this.bits) { b.t += dt; if (b.t < 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind === 'bubble') { b.vx *= 1 - dt * 3; b.vy = damp(b.vy, -34, 3, dt); if (b.y < 2) b.t = 9; } if (b.kind === 'drop') { b.vy += 230 * dt; if (b.y > 1) b.t = 9; } if (b.kind === 'spark' || b.kind === 'dust') { b.vx *= 1 - dt * 3; b.vy *= 1 - dt * 3; } if (b.kind === 'text') b.vy *= 1 - dt * 2; }
    this.bits = this.bits.filter((b) => b.t < b.life);
    if ((this.bubbleIn -= dt) < 0 && !above) { this.bubbleIn = d.phase === 'fight' ? 0.12 : 0.5; this.bits.push({ kind: 'bubble', x: hook.x + (Math.random() - 0.5) * 6, y: hook.y, vx: (Math.random() - 0.5) * 12, vy: 0, t: 0, life: 2.4, size: 1 + Math.random() * 1.6 }); }
    let ambient = mix(l.day, NIGHT, night); if (y0 < 0) ambient = mix(ambient, DUSK, o.dusk * 0.6 * clamp(-y0 / 60)); if (o.rain && y0 < 60) ambient = mix(ambient, [0.66, 0.72, 0.84], 0.4 * (1 - o.dark));
    r.end({ ambient, clear: rgb(l.deep[3]), vignette: 0.2 + night * 0.3, haze: [0.03, 0.03, 0.03], fade: this.flash * 0.35, fadeTo: C.white });
  }

  private f(name: string) { return this.r.atlas.look(name, 'idle', this.time).frame; }
  private heaven(d: Deep, x0: number, y0: number, W: number, t: number, o: DeepLook) {
    const { r } = this, l = LOOK[this.region], hy = -SKY + 4;
    if (y0 < hy) r.rectAt(0, 0, W, hy - y0 + 1, rgb(l.sky[0]));
    for (let x = Math.floor(x0 / 32) * 32; x < x0 + W; x += 32) r.image('himmel', 0, 0, 32, SKY, x, hy);
    const px = x0 * 0.6;
    if (o.dark > 0.3) for (let i = 0; i < 40; i++) { const x = x0 + hash2(i, 3) * W, y = -30 - hash2(i, 4) * 230; if (Math.sin(t * 1.5 + i * 2) > -0.4) r.onTop(() => r.rect(x, y, i % 6 ? 1 : 2, i % 6 ? 1 : 2, C.cream, (o.dark - 0.3) * 1.2)); }
    if (o.dark > 0.5) { const mx = px + W * 0.24, my = -178; r.onTop(() => { r.disc(mx, my, 13, 13, C.cream, o.dark); r.disc(mx - 4, my - 3, 3, 3, [0.9, 0.86, 0.74], o.dark); r.disc(mx + 5, my + 4, 2, 2, [0.9, 0.86, 0.74], o.dark); }); r.light(mx, my, 60, [0.8, 0.85, 1], 0.5); }
    else if (!o.rain) { const sx = px + W * 0.24, sy = lerp(-182, -34, o.dusk); r.disc(sx, sy, 22, 22, C.white, 0.18); r.disc(sx, sy, 15, 15, o.dusk > 0.4 ? C.orange : C.gold, 1); r.disc(sx - 2, sy - 2, 12, 12, [1, 0.92, 0.62], 0.7); }
    for (let i = 0; i < 5; i++) { const s = 0.7 + hash2(i, 8) * 0.7, x = x0 + ((((hash2(i, 9) * 400 + t * (3 + i)) - x0 * 0.4) % (W + 120)) + W + 120) % (W + 120) - 60, y = -90 - hash2(i, 10) * 110, c: Rgb = o.rain ? [0.7, 0.75, 0.84] : C.white; for (const [dx, dy, q] of [[-13, 2, 8], [0, -3, 12], [13, 2, 9], [4, 4, 11]]) r.disc(x + dx * s, y + dy * s, q * s, q * s * 0.75, c, 0.85); }
    // The nearest harbour greets from the horizon.
    const mark = `m-${harborOf(this.region).mark}`; r.sprite(this.f(mark), -78 + x0 * 0.35, 6, { tint: rgb(l.sky[1]), flash: 0.45, sx: 0.8, sy: 0.8 });
    r.disc(-78 + x0 * 0.35, 9, 46, 9, mix(rgb(l.top[0]), rgb(l.sky[1]), 0.45)); r.disc(118 + x0 * 0.35, 8, 34, 10, mix(rgb(l.top[1]), rgb(l.sky[1]), 0.6));
    if (o.rain) r.onTop(() => { for (let i = 0; i < 40; i++) { const h = Math.max(0, -y0), y = (hash2(i, 1) * h + t * 340) % Math.max(1, h); r.rectAt(Math.round((hash2(i, 2) * W - y * 0.15 + W) % W), Math.round(y), 1, 6, C.rain, 0.5); } });
  }
  private surface(x0: number, W: number, t: number, color: string, dy = 0) {
    const { r } = this, c = rgb(color);
    for (let x = Math.floor(x0 / 4) * 4; x < x0 + W; x += 4) { const y = Math.sin(x * 0.06 + t * 1.8) * 1.6 + Math.sin(x * 0.021 - t * 1.1) * 1.4 + dy; r.rect(x + 2, y + 1, 4, dy ? 3 : 2, dy ? c : C.foam, dy ? 0.55 : 0.95); if (!dy) r.rect(x + 2, y + 4, 4, 4, c, 0.4); }
  }
  /** Specks that drift at their own pace give the water its depth. */
  private murk(x0: number, y0: number, W: number, H: number, t: number, c: string) {
    const { r } = this, k = mix(rgb(c), C.white, 0.35);
    for (let i = 0; i < 34; i++) { const p = 0.4 + hash2(i, 1) * 0.5, x = mod(hash2(i, 2) * 500 + Math.sin(t * 0.3 + i) * 10 - x0 * p, W), y = mod(hash2(i, 3) * 900 - t * 3 - y0 * p, H); if (y + y0 > 6) r.rectAt(Math.round(x), Math.round(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2, k, 0.4); }
  }
  private walls(layer: 0 | 1, x0: number, y0: number, W: number, H: number, tint: Rgb, dx: number) {
    const { r } = this, top = Math.max(layer ? 0 : 3, y0), h = Math.min(H + 8, this.height - top); if (h <= 0) return;
    // Layer 1 lies behind and closer to the middle, layer 0 in front.
    const left = -HALF - EDGE + (layer ? dx - 14 : -18), right = HALF + EDGE - (layer ? dx - 14 : -18) - WALL;
    r.image('fels-l', layer * WALL, top, WALL, h, left, top, { tint }); r.image('fels-r', layer * WALL, top, WALL, h, right, top, { tint });
    const y = top - y0; if (left > x0) r.rectAt(0, y, left - x0, h, mix(tint, C.ink, 0.08)); if (right + WALL < x0 + W) r.rectAt(right + WALL - x0, y, x0 + W - right - WALL, h, mix(tint, C.ink, 0.08));
  }
  private floor(d: Deep, x0: number, y0: number, W: number, H: number, t: number, front: boolean) {
    const { r } = this, y = Math.round(d.floor); if (y > y0 + H + 60) return;
    if (!front) {
      for (let i = 0; i < 16; i++) { const h = (n: number) => hash2(d.spot.seed % 9973, i, n), x = -190 + (i + h(1) * 0.8) * 24, name = `u${Math.floor(h(2) * 4)}-${this.region}`; r.sprite(r.atlas.look(name, 'idle', t + i).frame, x, y - 2 + h(3) * 3, { flip: h(4) < 0.5, tint: i % 2 ? [0.72, 0.78, 0.9] : C.white, sx: i % 2 ? 0.8 : 1, sy: i % 2 ? 0.8 : 1 }); }
      for (let x = Math.floor(x0 / GROUND) * GROUND; x < x0 + W; x += GROUND) r.image('grund', 0, 0, GROUND, 90, x, y - 9);
      if (y + 81 < y0 + H) r.rectAt(0, y + 80 - y0, W, H, rgb(LOOK[this.region].floor[2] ?? LOOK[this.region].floor[1]), 1);
    } else for (let i = 0; i < 7; i++) { const h = (n: number) => hash2(d.spot.seed % 9973, i, n + 9), x = -180 + (i + h(1)) * 54; r.sprite(r.atlas.look(`u${Math.floor(h(2) * 4)}-${this.region}`, 'idle', t + i * 2).frame, x, y + 20 + h(3) * 12, { flip: h(4) < 0.5 }); }
  }

  private fish(f: Fish, d: Deep, t: number, o: DeepLook, y0: number, H: number) {
    const { r } = this, big = f.c.rarity === 4, half = bodyPx(f.c) / 2; if (f.y < y0 - half * 2 - 20 || f.y > y0 + H + half * 2 + 20) return;
    const hooked = f.mood === 'hooked', s = big ? 1 : 0.88 + clamp(bigness(f.c, f.cm)) * 0.3, dist = Math.hypot(f.x - d.hook.x, f.y - d.hook.y), ground = f.c.ground && !hooked;
    // Strangers stay shadows until the lamp reaches them.
    const seen = hooked || o.known(f.c.id) ? 0 : clamp((dist - o.light * 0.75 - half) / 26) * 0.86, frame = r.atlas.look(`f-${f.c.id}`, 'swim', f.wiggle * 0.5).frame;
    let rot = ground ? 0 : clamp(f.vy / 90, -0.4, 0.4) * f.dir, x = f.x, y = f.y;
    if (hooked) { const pull = d.fight!, up = big ? 0.5 : 1; rot = -f.dir * (pull.phase === 'rush' ? (pull.dir ? 0.25 : -0.5) : 1) * up + Math.sin(f.wiggle * 2.4) * (pull.phase === 'tired' ? 0.05 : 0.16); x = f.x - f.dir * half * 0.75 * Math.cos(rot); y = d.hook.y + (big ? half * 0.35 : -f.dir * Math.sin(rot) * half * 0.8); }
    if (f.mood === 'nibble') x += Math.sin(t * 40) * 0.6;
    // In bright water they are darker than the sea, in the dark they stand out paler.
    const shadow = mix(mix(rgb(LOOK[this.region].deep[2]), C.dark, 0.55), mix(rgb(LOOK[this.region].deep[0]), C.white, 0.12), clamp(this.gloom * 1.3 - 0.35));
    r.sprite(frame, x, y, { flip: f.dir < 0, rot, sx: s, sy: s, tint: seen ? shadow : f.shiny ? [1.15, 1, 0.62] : C.white, flash: seen, alpha: seen > 0.4 ? 0.88 : 1, glow: f.shiny ? 0.5 : 0 });
    if (f.shiny) { r.light(x, y, 40, C.gold, 0.6); for (let i = 0; i < 3; i++) if (Math.sin(t * 4 + i * 2) > 0.2) r.sprite(this.f('funkel'), x + Math.cos(t + i * 2.1) * half, y + Math.sin(t * 1.3 + i * 2.1) * half * 0.7, { tint: C.gold }); }
    if (o.gold === f.id) { r.light(x, y, 58, C.gold, 0.85); r.ring(x, y, half + 7 + Math.sin(t * 5) * 1.5, (half + 7) * 0.8 + Math.sin(t * 5), C.gold, 0.8, 1); r.sprite(this.f('stern'), x, y - half * 0.6 - 15 + Math.sin(t * 4) * 2, { sx: 0.7, sy: 0.7 }); }
    if (big && f.c.id === 'luma') { if (d.phase !== 'leap' && !o.known('luma')) r.sprite(this.f('netz'), x, y + 48, { flip: f.dir < 0, rot, alpha: 0.9 }); r.light(x, y, 150, [0.7, 0.75, 1], 0.55 + Math.sin(t * 2) * 0.1); }
    if (seen && f.c.rarity === 3) r.light(x, y, 24, [0.8, 0.7, 1], 0.4);
  }
  private bait(d: Deep, lure: LureId, t: number) {
    const { r } = this, { hook } = d, bite = d.biting; r.sprite(this.f(`k-${lure}`), hook.x, hook.y, { rot: clamp(-hook.vx / 160, -0.7, 0.7) + Math.sin(t * 2.2) * 0.12, sx: bite ? 0.8 : 1, sy: bite ? 0.8 : 1 });
    if (lure === 'gluehwurm') r.light(hook.x, hook.y, 34, [0.7, 1, 0.4], 0.6); if (lure === 'blinker' && Math.sin(t * 6) > 0.6) r.sprite(this.f('funkel'), hook.x + 3, hook.y - 3);
  }
  private line(x0: number, y0: number, x1: number, y1: number, d: Deep, t: number, top: number, H: number) {
    const { r } = this, f = d.phase === 'fight' ? d.fight : null; this.tension = f ? f.tension : damp(this.tension, 0, 8, 0.016);
    const taut = f ? clamp(f.tension * 1.4) : 0.55, c = f ? (f.tension > GOLD[1] ? C.red : f.gold ? C.gold : C.cream) : C.cream, n = Math.max(6, Math.ceil(Math.abs(y1 - y0) / 3)), swing = (1 - taut) * 14, hum = f && f.tension > 0.9 ? 1.6 : 0;
    for (let i = 0; i <= n; i++) { const k = i / n, y = lerp(y0, y1, k); if (y < top - 4 || y > top + H + 4) continue; r.rect(lerp(x0, x1, k ** (1 + (1 - taut) * 0.7)) + Math.sin(k * Math.PI) * swing * Math.sin(t * 0.9) + Math.sin(k * 40 + t * 70) * hum, y, 1, 4, c, y > 0 ? 0.75 : 0.95); }
    if (f && f.tension > GOLD[0]) r.light(x1, y1, 26, f.tension > GOLD[1] ? [1, 0.3, 0.3] : C.gold, 0.5);
  }
  private leap(d: Deep, t: number) {
    const { r } = this, k = clamp(d.t / 1.25), c = d.on?.c;
    if (!c) { const y = 6 - Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.62) * 66, open = k > 0.6; r.sprite(this.f(open ? 'truhe-auf' : 'truhe'), lerp(d.hook.x, 36, k), y); if (open) r.light(36, y - 8, 70, C.gold, 0.9); return; }
    if (c.rarity === 4) { const s = c.id === 'luma' ? 0.9 : 1, y = 34 - ease.back(clamp(k * 1.5)) * 44 + Math.sin(t * 2) * 2; r.sprite(r.atlas.look(`f-${c.id}`, 'swim', t * 0.6).frame, 62 * clamp(k + 0.4), y, { rot: -0.35, sx: s, sy: s, flip: true }); this.surface(Math.round(this.camX - 200), 400, t, LOOK[this.region].wave); r.light(60, y, 120, C.gold, 0.4); return; }
    const x = lerp(d.hook.x, 34, ease.inOut(k)), y = 8 - Math.sin(Math.min(1, k * 1.08) * Math.PI * 0.72) * 96, s = 1.15 + k * 0.5; r.sprite(r.atlas.look(`f-${c.id}`, 'swim', t * 1.6).frame, x, y, { rot: k * TAU * 1.0 - 0.5, sx: s, sy: s, tint: d.on!.shiny ? [1.15, 1, 0.62] : C.white }); r.light(x, y, 60, C.gold, 0.35 + k * 0.4);
  }
  /** What a guardian does when it gets its second wind. */
  private specials(d: Deep, x0: number, y0: number, W: number, H: number, t: number, dt: number) {
    if (!this.act) return; this.actT += dt; const { r } = this, k = clamp(Math.min(this.actT * 3, (3.4 - this.actT) * 1.2)); if (this.actT > 3.4) { this.act = 0; return; }
    if (this.region === 'koralle') r.onTop(() => { for (let i = 0; i < 16; i++) { const x = x0 + hash2(i, 1) * W + Math.sin(t + i) * 8, y = y0 + H * 0.2 + hash2(i, 2) * H * 0.55, q = 20 + hash2(i, 3) * 26; if (y > q && Math.hypot(x - d.hook.x, y - d.hook.y) > q + 24) for (let n = 0; n < 4; n++) { const a = i + n * 1.7 + t * 0.25, far = n ? q * 0.55 : 0, s = (n ? 0.62 : 0.9) * q * k; r.disc(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7, s, s * 0.8, [0.3, 0.13, 0.4], 0.34); } } });
    if (this.region === 'eis') r.onTop(() => { for (let i = 0; i < 18; i++) { const y = y0 + mod(hash2(i, 2) * H + this.actT * 150, H + 40) - 20, x = x0 + hash2(i, 1) * W; r.rect(x, y, 5 + (i % 3) * 3, 5 + (i % 3) * 3, i % 2 ? C.white : [0.7, 0.88, 1], 0.85 * k, t * 2 + i); } });
    if (this.region === 'glut' || this.region === 'heimat') { if (this.region === 'glut') r.light(d.hook.x, d.hook.y + 40, 180, [1, 0.42, 0.2], k * (0.7 + Math.sin(t * 20) * 0.15)); for (let i = 0; i < 26; i++) { const y = y0 + H - mod(hash2(i, 2) * H + this.actT * (120 + (i % 4) * 30), H + 40), x = x0 + hash2(i, 1) * W + Math.sin(t * 3 + i) * 5; r.ring(x, y, 3 + (i % 4) * 2, 3 + (i % 4) * 2, this.region === 'glut' ? C.orange : C.foam, 0.8 * k, 1); } }
    if (this.region === 'stern') for (let i = 0; i < 4; i++) { const q = mod(this.actT * 0.7 + i / 4, 1); r.ring(d.hook.x, d.hook.y + 30, q * 200, q * 200, [0.8, 0.8, 1], (1 - q) * k, 2); }
  }

  private over(d: Deep, t: number, x0: number, y0: number, o: DeepLook) {
    const { r } = this, { hook } = d;
    for (const b of this.bits) {
      if (b.t < 0) continue; const u = b.t / b.life, a = clamp((1 - u) * 2.5);
      if (b.kind === 'bubble') r.ring(b.x, b.y, b.size + 0.6, b.size + 0.6, C.foam, a * 0.7, 1); if (b.kind === 'drop') r.rect(b.x, b.y, b.size, b.size, C.foam, a); if (b.kind === 'dust') r.disc(b.x, b.y, b.size + u * 4, b.size + u * 3, rgb(LOOK[this.region].floor[1]), a * 0.6);
      if (b.kind === 'spark') r.sprite(this.f('funkel'), b.x, b.y, { sx: 1.2 - u, sy: 1.2 - u, tint: b.color ?? C.gold }); if (b.kind === 'ring') r.ring(b.x, b.y, 4 + u * (b.size * 8 + 10), b.y < 3 ? 2 + u * 5 : 4 + u * (b.size * 8 + 10), b.color ?? C.foam, 1 - u, 2); if (b.kind === 'text') r.text(b.text!, clamp(b.x, x0 + 40, x0 + r.width - 40), b.y, { color: b.color, alpha: a });
    }
    const f = d.biting;
    if (f) { const k = 1 + Math.sin(t * 22) * 0.12, left = 1 - f.t / d.window(f); r.ring(hook.x, hook.y, 12 + left * 16, 12 + left * 16, C.gold, 0.9, 2); r.sprite(this.f('ruf'), hook.x, hook.y - 24, { sx: 1.3 * k, sy: 1.3 * k }); }
    const w = d.phase === 'fight' ? d.fight : null; if (!w) return;
    // Gauge right above the catch, so the eye never has to leave it.
    const bw = 58, x = Math.round(clamp(hook.x, x0 + bw / 2 + 6, x0 + r.width - bw / 2 - 6) - bw / 2), y = Math.round(Math.max(y0 + 74, hook.y - 40)), px = (v: number) => x + clamp(v) * bw, bar = (a: number, b: number, h: number, dy: number, c: Rgb, al = 1) => r.rectAt(Math.round(a - x0), y - y0 + dy, Math.round(b - a), h, c, al), jig = w.tension > GOLD[1] ? Math.round(Math.sin(t * 60)) : 0;
    bar(x - 2 + jig, x + bw + 2 + jig, 9, -2, C.ink, 0.92); bar(x + jig, x + bw + jig, 5, 0, [0.42, 0.46, 0.66]); bar(px(GOLD[0]) + jig, px(GOLD[1]) + jig, 5, 0, w.gold ? C.gold : [0.86, 0.66, 0.28]); bar(px(GOLD[1]) + jig, px(1) + jig, 5, 0, C.red);
    bar(px(w.tension) - 2 + jig, px(w.tension) + 2 + jig, 11, -3, C.ink); bar(px(w.tension) - 1 + jig, px(w.tension) + 1 + jig, 9, -2, C.white);
    if (w.c) { const n = clamp(w.stamina / w.full); bar(x, x + bw, 2, 8, C.ink, 0.8); bar(x, x + bw * n, 2, 8, w.phase === 'tired' ? C.green : [0.55, 0.85, 1]); }
    if (w.strain > 0) r.text('Lockerlassen!', hook.x, y - 12, { color: C.pink, alpha: 0.6 + 0.4 * Math.sin(t * 30) });
    const boss = w.c?.rarity === 4;
    if (w.phase === 'warn' || w.phase === 'rush') {
      const hot = w.phase === 'warn' ? 0.5 + 0.5 * Math.sin(t * 34) : 1;
      if (w.dir) { const good = Math.sign(o.lean) === -w.dir && Math.abs(o.lean) > 0.35, a = w.dir > 0 ? Math.PI : 0; for (let i = 0; i < 3; i++) r.sprite(this.f('pfeil'), hook.x - w.dir * ((boss ? 46 : 26) + i * 11 + ((t * 26) % 11)), boss ? y + 2 : hook.y + 4, { rot: a, alpha: hot * (1 - i * 0.28), sx: 1.25, sy: 1.25, tint: good ? C.green : C.white, flash: good ? 0.7 : 0 }); }
      else for (let i = 0; i < 2; i++) r.sprite(this.f('pfeil'), hook.x, hook.y + 26 + i * 11 + ((t * 26) % 11), { rot: Math.PI / 2, alpha: hot * (1 - i * 0.3), tint: C.pink, flash: 0.8 });
    }

  }
}
const mod = (a: number, n: number) => ((a % n) + n) % n;
