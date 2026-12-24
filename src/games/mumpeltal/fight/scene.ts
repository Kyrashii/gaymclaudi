import { rgb, type Renderer, type Rgb } from '@kit';
import { TAU, clamp, damp, ease, hash2, lerp } from '@kit/math';
import { MOVES, type MoveId } from '../data/moves';
import { TYPE_INFO, type Type } from '../data/types';
import type { Beat, Who } from '../sim/battle';
import type { Mon } from '../sim/mon';
import type { GameMap } from '../world/builder';
import { paintStage } from './stage';

const GOLD: Rgb = [1.25, 1.02, 0.55], WHITE: Rgb = [1, 1, 1];
interface Body { mon: Mon | null; x: number; y: number; dx: number; dy: number; sx: number; sy: number; alpha: number; flash: number; act: number; rot: number; t: number; shield: number }
interface Bit { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; sheet: string; s: number; spin: number; glow: number; drag: number }
interface Pop { x: number; y: number; t: number; text: string; color: Rgb; scale: number }
const BITS: Record<Type, string[]> = { bluete: ['fx-bluete', 'fx-blatt'], glut: ['fx-flamme'], welle: ['fx-tropfen', 'fx-blase'], wind: ['fx-boe', 'fx-blatt'], stein: ['fx-brocken'], nacht: ['fx-schatten'], glanz: ['fx-stern', 'fx-funkeln'], klang: ['fx-note', 'fx-note-b'] };
/** Seconds until the ring closes, and how far off a tap may be. */
export const RING = 0.8, PERFECT = 0.075, GOOD = 0.17;

/** What one sees of a fight. The rules live in sim/battle; the flow in flow.ts. */
export class Scene {
  on = false; time = 0; speed = 1; fade = 0;
  bodies: Record<Who, Body>;
  trainer: { sheet: string; x: number; k: number } | null = null;
  ribbon: { sheet: string; x: number; y: number; rot: number; s: number; tied: boolean } | null = null;
  private bits: Bit[] = []; private pops: Pop[] = []; private jobs: { t: number; time: number; f: (k: number) => void; done: () => void }[] = [];
  private ring: { who: Who; t: number; hit: Beat | null; done: (b: Beat) => void; auto: boolean } | null = null;
  private shake = 0; private dark = 0; private darkTo = 0; private key = ''; private solo = false; private map!: GameMap;
  private horizon = 0; private light: { x: number; y: number; r: number; c: Rgb; t: number } | null = null;
  /** Moves the whole picture closer to one point; the page scales the canvas by it. */
  readonly cam = { z: 0, x: 108, y: 108 }; private camTo = { z: 0, x: 108, y: 108 };
  private stop = 0; private slow = 0; private lines: { x: number; y: number; t: number } | null = null;
  private beam: { x0: number; y0: number; x1: number; y1: number; w: number; c: Rgb; a: number } | null = null;
  private banner: { mon: Mon; who: Who; name: string; c: Rgb; d: Rgb; k: number } | null = null;
  constructor(readonly r: Renderer) { const b = (): Body => ({ mon: null, x: 0, y: 0, dx: 0, dy: 0, sx: 1, sy: 1, alpha: 1, flash: 0, act: 0, rot: 0, t: 0, shield: 0 }); this.bodies = { me: b(), foe: b() }; }

  /** `solo` puts a single spot in the middle of a darkened stage, for a change of shape. */
  open(map: GameMap, solo = false) { this.map = map; this.solo = solo; this.on = true; this.bits = []; this.pops = []; this.jobs = []; this.trainer = null; this.ribbon = null; this.ring = null; this.dark = this.darkTo = 0; this.stop = this.slow = this.cam.z = this.camTo.z = 0; this.lines = this.beam = this.banner = null; for (const w of ['me', 'foe'] as Who[]) { this.bodies[w].mon = null; this.reset(w); } if (solo) this.dark = this.darkTo = 0.62; this.layout(true); }
  close() { this.on = false; this.r.dropImage('stage'); this.key = ''; for (const j of this.jobs) j.done(); this.jobs = []; }
  /** The free part of the screen: above the buttons, or beside them when the phone lies on its side. */
  get area() { const W = this.r.gl.canvas.width, H = this.r.gl.canvas.height, wide = W > H * 1.15; return { W, H, wide, w: wide ? Math.round(W * 0.56) : W, h: wide ? H : Math.round(H * 0.57) }; }
  layout(force = false) {
    const { W, H, w, h, wide } = this.area, key = `${W}x${H}:${this.map.id}`; if (key === this.key && !force) return; this.key = key;
    const { me, foe } = this.bodies; this.horizon = Math.round(h * (wide ? 0.42 : 0.4));
    me.x = Math.round(w * 0.29); me.y = Math.round(h * (wide ? 0.9 : 0.9)); foe.x = Math.round(w * 0.71); foe.y = Math.round(h * (wide ? 0.62 : 0.57));
    if (this.solo) { foe.x = Math.round(w / 2); foe.y = Math.round(h * 0.78); me.x = -200; }
    this.r.setImage('stage', paintStage(this.map, W, H, this.horizon, [[foe.x, foe.y, this.solo ? 60 : 46], [me.x, me.y, 56]]));
  }
  reset(w: Who) { Object.assign(this.bodies[w], { dx: 0, dy: 0, sx: 1, sy: 1, alpha: 1, flash: 0, act: 0, rot: 0, shield: 0 }); }

  /* ---------------------------------------------- time */
  tween(time: number, f: (k: number) => void) { return new Promise<void>((done) => { this.jobs.push({ t: 0, time: Math.max(0.001, time), f, done }); f(0); }); }
  wait(s: number) { return this.tween(s, () => {}); }
  step(dt: number) {
    this.cam.z = damp(this.cam.z, this.camTo.z, 9, dt); const q = this.cam.z < 0.01 ? 60 : 8; this.cam.x = damp(this.cam.x, this.camTo.x, q, dt); this.cam.y = damp(this.cam.y, this.camTo.y, q, dt);
    if (this.lines && (this.lines.t -= dt) < 0) this.lines = null;
    if ((this.stop -= dt) > 0) return;
    if ((this.slow -= dt) > 0) dt *= 0.32;
    dt *= this.speed; this.time += dt; this.shake = Math.max(0, this.shake - dt * 14); this.dark = damp(this.dark, this.darkTo, 8, dt);
    for (const j of [...this.jobs]) { j.t += dt; j.f(Math.min(1, j.t / j.time)); if (j.t >= j.time) { const i = this.jobs.indexOf(j); if (i >= 0) this.jobs.splice(i, 1); j.done(); } }
    for (const w of ['me', 'foe'] as Who[]) { const b = this.bodies[w]; b.t += dt; b.flash = Math.max(0, b.flash - dt * 5); b.act = Math.max(0, b.act - dt); }
    for (const b of [...this.bits]) { b.t += dt; if (b.t > b.life) { this.bits.splice(this.bits.indexOf(b), 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 1 - b.drag * dt; b.vy *= 1 - b.drag * dt; }
    for (const p of [...this.pops]) if ((p.t += dt) > 1) this.pops.splice(this.pops.indexOf(p), 1);
    if (this.light && (this.light.t -= dt) < 0) this.light = null;
    const g = this.ring; if (g) { g.t += dt / this.speed; if (g.auto && g.t >= RING) { g.hit = 1; } if (g.hit !== null || g.t > RING + GOOD) { this.ring = null; g.done(g.hit ?? 0); } }
  }
  /** A ring that closes around the one who gets hit; resolves with how well the tap fit. */
  beat(who: Who, auto: boolean) { return new Promise<Beat>((done) => { this.ring = { who, t: 0, hit: null, done, auto }; }); }
  get ringing() { return !!this.ring; }
  tap(): Beat | null { const g = this.ring; if (!g || g.auto || g.t < 0.18) return null; const off = Math.abs(g.t - RING); g.hit = off <= PERFECT ? 2 : off <= GOOD ? 1 : 0; return g.hit; }

  /* ---------------------------------------------- effects */
  chest(w: Who): [number, number] { const b = this.bodies[w]; return [b.x + b.dx, b.y + b.dy - 22]; }
  burst(x: number, y: number, sheet: string, n: number, v = 60, o: Partial<Bit> = {}) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.8, q = v * (0.5 + Math.random() * 0.7); this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 20, g: 90, t: 0, life: 0.5 + Math.random() * 0.35, sheet, s: 0.8 + Math.random() * 0.4, spin: (Math.random() - 0.5) * 8, glow: 0.6, drag: 1.5, ...o }); } }
  pop(w: Who, text: string, color: Rgb = WHITE, scale = 1) { const [x, y] = this.chest(w); this.pops.push({ x: x + (Math.random() - 0.5) * 14, y: y - 16, t: 0, text, color, scale }); }
  shine(w: Who, c: Rgb, r = 90, t = 0.3) { const [x, y] = this.chest(w); this.light = { x, y, r, c, t }; }
  /** Closer to one of the two; 0 goes back to the whole stage. */
  zoom(w: Who | null, z = 0) { this.camTo.z = z; if (w) { const [x, y] = this.chest(w); this.camTo.x = x; this.camTo.y = y; } }
  /** A hit that counts holds its breath, the last one of all runs slowly. */
  impact(w: Who, last: boolean) { const [x, y] = this.chest(w); this.lines = { x, y, t: last ? 0.5 : 0.24 }; this.stop = last ? 0.12 : 0.07; if (last) { this.slow = 0.75; this.zoom(w, 0.42); } }
  /** The big ones get an entrance: a coloured band with the one who attacks. */
  async entrance(who: Who, id: MoveId) {
    const mon = this.bodies[who].mon; if (!mon) return; const t = TYPE_INFO[MOVES[id].type], b = (this.banner = { mon, who, name: MOVES[id].name, c: rgb(t.color), d: rgb(t.dark), k: 0 });
    this.darkTo = 0.45; await this.tween(1.05, (k) => { b.k = k; }); this.banner = null; this.darkTo = 0;
  }
  rumble(n: number) { this.shake = Math.max(this.shake, n); }
  private bit(type: Type, i = 0) { const l = BITS[type]; return l[i % l.length]; }

  /** Plays the picture of an attack. `hit` runs in the moment it lands. */
  async cast(id: MoveId, from: Who, hit: () => void, lead = 0) {
    const mv = MOVES[id], to: Who = from === 'me' ? 'foe' : 'me', a = this.bodies[from], b = this.bodies[to], [ax, ay] = this.chest(from), [bx, by] = this.chest(to), dir = Math.sign(b.x - a.x), col = rgb(TYPE_INFO[mv.type].color), n = mv.power > 80 ? 2 : 1, ty = mv.type;
    const windup = async (t: number) => { a.act = 0.5; await this.tween(t, (k) => { a.sy = 1 - Math.sin(k * Math.PI) * 0.14; a.sx = 1 + Math.sin(k * Math.PI) * 0.1; }); };
    const rest = Math.max(0.12, lead); // time from now until it lands
    const z = mv.power > 80 ? 0.34 : mv.power > 45 ? 0.24 : 0.16, land = hit; this.zoom(from, mv.power ? z * 0.6 : 0.2); if (mv.power) hit = () => { this.zoom(to, z); land(); };
    switch (mv.fx) {
      case 'hieb': case 'sprung': {
        const high = mv.fx === 'sprung' ? 46 : 8, travel = Math.min(rest, 0.24); if (rest > travel) await windup(rest - travel);
        await this.tween(travel, (k) => { a.dx = (b.x - a.x - dir * 26) * ease.inOut(k); a.dy = (b.y - a.y) * k - Math.sin(k * Math.PI) * high; a.rot = dir * k * 0.2; });
        hit(); this.burst(bx, by, this.bit(ty), 8 * n, 80); this.burst(bx, by, 'fx-treffer', 1, 0, { vy: 0, g: 0, life: 0.18, s: 1.6, spin: 0 }); this.shine(to, col);
        await this.tween(0.26, (k) => { a.dx = (b.x - a.x - dir * 26) * (1 - ease.out(k)); a.dy = (b.y - a.y) * (1 - k) - Math.sin(k * Math.PI) * 12; a.rot = 0; }); a.dx = a.dy = 0; break;
      }
      case 'wurf': case 'noten': {
        const fly = Math.min(rest, 0.36), m = mv.fx === 'noten' ? 6 : 3 * n; if (rest > fly) await windup(rest - fly);
        const list = Array.from({ length: m }, (_, i) => { const o: Bit = { x: ax, y: ay, vx: 0, vy: 0, g: 0, t: 0, life: 9, sheet: this.bit(ty, i), s: 1 + (n - 1) * 0.4, spin: mv.fx === 'noten' ? 0 : 9, glow: 0.8, drag: 0 }; this.bits.push(o); return o; });
        await this.tween(fly, (k) => list.forEach((o, i) => { const q = clamp(k * 1.35 - i * (0.35 / m)); o.x = lerp(ax, bx, q); o.y = lerp(ay, by, q) - (mv.fx === 'noten' ? Math.sin(q * 9 + i) * 11 : Math.sin(q * Math.PI) * (26 + i * 8)); }));
        list.forEach((o) => (o.life = 0)); hit(); this.burst(bx, by, this.bit(ty), 8 * n, 70); this.shine(to, col); break;
      }
      case 'regen': {
        const fall = Math.min(rest, 0.42); if (rest > fall) await windup(rest - fall); a.act = 0.4;
        for (let i = 0; i < 12 + n * 6; i++) { const x = bx + (hash2(i, 3) - 0.5) * 64, d = hash2(i, 4) * 0.25; this.bits.push({ x: x - 26 * dir, y: by - 110 - d * 200, vx: 60 * dir, vy: 290, g: 0, t: 0, life: 0.36 + d, sheet: this.bit(ty, i), s: 1 + (n - 1) * 0.3, spin: 5, glow: 0.7, drag: 0 }); }
        await this.wait(fall); hit(); this.burst(bx, by, this.bit(ty), 6 * n, 60); this.rumble(n * 1.5); this.shine(to, col); break;
      }
      case 'strahl': {
        const grow = Math.min(rest, 0.3); if (rest > grow) await windup(rest - grow); a.act = 0.5;
        const ray = (this.beam = { x0: ax, y0: ay, x1: ax, y1: ay, w: 5 + 4 * n, c: col, a: 1 });
        await this.tween(grow, (k) => { const q = ease.inOut(k); ray.x1 = lerp(ax, bx, q); ray.y1 = lerp(ay, by, q); if (Math.random() < 0.7) this.bits.push({ x: lerp(ax, ray.x1, Math.random()), y: lerp(ay, ray.y1, Math.random()), vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 60, g: 0, t: 0, life: 0.4, sheet: this.bit(ty, Math.floor(k * 9)), s: 0.7, spin: 4, glow: 1, drag: 1 }); });
        hit(); this.burst(bx, by, this.bit(ty), 10 * n, 90); this.shine(to, col, 130); await this.tween(0.22, (k) => { ray.a = 1 - k; ray.x0 = lerp(ax, bx, k * 0.6); ray.y0 = lerp(ay, by, k * 0.6); }); this.beam = null; break;
      }
      case 'woge': {
        const roll = Math.min(rest, 0.5); if (rest > roll) await windup(rest - roll); a.act = 0.5;
        await this.tween(roll, (k) => { const x = lerp(a.x, b.x + dir * 14, k), y = lerp(a.y, b.y, k); for (let i = 0; i < 3; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 16, y: y - i * 13 * (0.5 + k) - 4, vx: dir * 40, vy: -30, g: 60, t: 0, life: 0.34, sheet: this.bit(ty, i), s: 1.5, spin: 3, glow: 0.8, drag: 0 }); });
        hit(); this.burst(bx, by, this.bit(ty), 16, 100); this.rumble(4); this.shine(to, col, 130); break;
      }
      case 'wirbel': {
        const spin = Math.min(rest, 0.55); if (rest > spin) await windup(rest - spin); a.act = 0.5;
        await this.tween(spin, (k) => { for (let i = 0; i < 2; i++) { const q = k * 14 + i * Math.PI, h = ((k * 3 + i * 0.5) % 1) * 56; this.bits.push({ x: bx + Math.cos(q) * (10 + h * 0.4), y: b.y - h, vx: 0, vy: -12, g: 0, t: 0, life: 0.3, sheet: this.bit(ty, Math.floor(k * 9) + i), s: 0.9 + n * 0.2, spin: 6, glow: 0.7, drag: 0 }); } });
        hit(); this.burst(bx, by, this.bit(ty), 10 * n, 90); this.shine(to, col); break;
      }
      case 'beben': {
        const jump = Math.min(rest, 0.4); if (rest > jump) await windup(rest - jump);
        await this.tween(jump, (k) => { a.dy = -Math.sin(k * Math.PI) * 40; }); a.dy = 0; this.rumble(9); hit();
        for (let i = 0; i < 16; i++) this.bits.push({ x: b.x + (Math.random() - 0.5) * 80, y: b.y + 4, vx: (Math.random() - 0.5) * 50, vy: -120 - Math.random() * 90, g: 380, t: 0, life: 0.7, sheet: this.bit(ty, i), s: 1.2, spin: 7, glow: 0.3, drag: 0 }); break;
      }
      case 'sternfall': {
        this.darkTo = 0.65; const fall = Math.min(rest, 0.5); if (rest > fall) await windup(rest - fall); a.act = 0.6;
        for (let i = 0; i < 18; i++) { const d = i * 0.022; this.bits.push({ x: bx + 70 - hash2(i, 7) * 60 + d * 30, y: by - 150 - d * 320, vx: -130, vy: 340, g: 0, t: 0, life: 0.42 + d, sheet: i % 3 ? this.bit(ty, i) : 'fx-stern', s: 1.3, spin: 8, glow: 1, drag: 0 }); }
        await this.wait(fall); hit(); this.rumble(6); this.burst(bx, by, 'fx-funkeln', 14, 100); this.shine(to, col, 150, 0.4); this.darkTo = 0; break;
      }
      case 'staub': {
        const drift = Math.min(Math.max(rest, 0.4), 0.7); await windup(0.15); for (let i = 0; i < 16; i++) { const q = hash2(i, 9); this.bits.push({ x: ax, y: ay + (q - 0.5) * 16, vx: ((bx - ax) / drift) * (0.85 + q * 0.3), vy: ((by - ay) / drift) + (hash2(i, 8) - 0.5) * 40, g: 0, t: 0, life: drift * 1.25, sheet: i % 2 ? 'fx-funkeln' : this.bit(ty, i), s: 0.7, spin: 2, glow: 0.6, drag: 0.2 }); }
        await this.wait(drift); hit(); break;
      }
      case 'heilung': case 'aura': {
        a.act = 0.5; const heal = mv.fx === 'heilung';
        await this.tween(0.5, (k) => { a.sy = 1 + Math.sin(k * Math.PI) * 0.12; for (let i = 0; i < 2; i++) { const q = k * 12 + i * Math.PI; this.bits.push({ x: a.x + Math.cos(q) * 24, y: a.y - k * 46 + Math.sin(q) * 6, vx: 0, vy: -20, g: 0, t: 0, life: 0.4, sheet: heal && i ? 'fx-herz' : this.bit(ty, i), s: 0.8, spin: 0, glow: 1, drag: 0 }); } });
        a.sy = 1; this.shine(from, heal ? [0.6, 1, 0.6] : col, 80); hit(); break;
      }
    }
    a.sx = a.sy = 1; if (this.slow <= 0) this.zoom(null);
  }
  async knock(w: Who, strong: boolean) { const b = this.bodies[w], dir = w === 'me' ? -1 : 1; b.flash = 1; if (strong) this.rumble(5); await this.tween(0.22, (k) => { b.dx = dir * Math.sin(k * Math.PI) * (strong ? 13 : 7); b.sx = 1 + Math.sin(k * Math.PI) * 0.12; b.sy = 1 - Math.sin(k * Math.PI) * 0.12; }); b.dx = 0; b.sx = b.sy = 1; }
  async faint(w: Who) { const b = this.bodies[w]; await this.tween(0.55, (k) => { b.dy = k * 10; b.sy = 1 - k * 0.55; b.sx = 1 + k * 0.2; b.alpha = 1 - clamp(k * 1.6 - 0.6); }); this.burst(b.x, b.y - 8, 'fx-staub', 8, 40); b.mon = null; this.reset(w); }
  /** Hops onto the field in a puff. */
  async enter(w: Who, mon: Mon, wild = false) { const b = this.bodies[w]; this.reset(w); b.mon = mon; b.t = 0; const side = w === 'me' ? -1 : 1; if (!wild) this.burst(b.x, b.y - 14, 'fx-staub', 10, 60); await this.tween(0.42, (k) => { const q = ease.out(k); if (wild) { b.dx = side * 70 * (1 - q); b.alpha = clamp(k * 3); } else { b.sx = b.sy = ease.back(k); } b.dy = -Math.abs(Math.sin(k * Math.PI * (wild ? 2 : 1))) * 12; }); this.reset(w); b.mon = mon; if (mon.gold) this.burst(b.x, b.y - 24, 'fx-funkeln', 14, 70); }
  async leave(w: Who) { const b = this.bodies[w]; await this.tween(0.25, (k) => { b.sx = b.sy = 1 - k; b.dy = -k * 14; }); this.burst(b.x, b.y - 14, 'fx-staub', 8, 50); b.mon = null; this.reset(w); }
  /** Ribbon flies, ties itself, wiggles as often as told, then holds or slips off. */
  async tie(sheet: string, shakes: number, ok: boolean, sound: (n: string) => void) {
    const a = this.bodies.me, b = this.bodies.foe, rb: NonNullable<Scene['ribbon']> = { sheet, x: a.x, y: a.y - 40, rot: 0, s: 1, tied: false }, tx = b.x, ty = b.y - 26;
    this.ribbon = rb; sound('wurf'); await this.tween(0.5, (k) => { rb.x = lerp(a.x, tx, k); rb.y = lerp(a.y - 30, ty, k) - Math.sin(k * Math.PI) * 60; rb.rot = k * 14; });
    rb.rot = 0; rb.tied = true; rb.s = 1.5; b.flash = 0.8; sound('knoten'); this.burst(tx, ty, 'fx-funkeln', 8, 60);
    for (let i = 0; i < Math.min(3, shakes + (ok ? 0 : 1)); i++) { await this.wait(0.3); sound('wackel'); await this.tween(0.36, (k) => { b.rot = Math.sin(k * Math.PI * 4) * 0.13 * (1 - k * 0.4); rb.rot = b.rot * 2; }); b.rot = 0; if (i < shakes) this.burst(tx, ty - 14, 'fx-herz', 1, 10, { vy: -34, g: 0, life: 0.8, spin: 0 }); }
    await this.wait(0.25);
    if (ok) { sound('gefangen'); this.burst(tx, ty, 'fx-herz', 12, 80, { g: 30 }); this.burst(tx, ty, 'fx-funkeln', 12, 110); for (let i = 0; i < 2; i++) await this.tween(0.32, (k) => { b.dy = -Math.sin(k * Math.PI) * 16; }); b.dy = 0; }
    else { sound('riss'); this.ribbon = null; this.burst(tx, ty, sheet, 5, 80, { g: 200 }); await this.tween(0.2, (k) => { b.dx = Math.sin(k * 20) * 3; }); b.dx = 0; }
  }

  /* ---------------------------------------------- picture */
  draw(tint: Rgb, trees: string[], plants: string[], air?: (w: number, h: number) => void) {
    const { r } = this, { atlas } = r, { W, w, h, wide } = this.area; this.layout();
    r.begin(Math.sin(this.time * 90) * this.shake, Math.cos(this.time * 77) * this.shake * 0.7);
    r.imageAt('stage', 0, 0, W, r.gl.canvas.height, 0, 0, {});
    trees.forEach((name, i) => { const f = atlas.look(name, 'idle', 0).frame, x = (i + 0.5) * (W / trees.length) + (hash2(i, 41) - 0.5) * 24, y = this.horizon + 3 + hash2(i, 42) * 5; if (!wide && Math.abs(x - this.bodies.foe.x) < 26) return; r.sprite(f, x, y, { tint: [0.9, 0.94, 1] }); });
    if (plants.length) for (let i = 0; i < 24; i++) {
      // Spread evenly, but never under the two who fight.
      const x = ((i * 0.7549 + 0.2) % 1) * W, y = this.horizon + 14 + (i / 24) * (h - this.horizon - 8), { foe, me } = this.bodies;
      if ([foe, me].some((b) => Math.hypot(x - b.x, (y - b.y) * 2.9) < (b === me ? 64 : this.solo ? 68 : 53))) continue;
      r.sprite(atlas.look(plants[i % plants.length], 'idle', this.time * 0.5 + i).frame, x, y, { flip: i % 2 > 0, rot: Math.sin(this.time * 1.6 + x * 0.06) * 0.07 });
    }
    if (this.trainer) { const t = this.trainer, x = lerp(w + 30, t.x, ease.out(t.k)), l = atlas.look(t.sheet, t.k < 1 && t.k > 0 ? 'walk' : 'idle', this.time, Math.PI * 0.75); r.disc(x, this.bodies.foe.y - 10, 12, 5, [0.1, 0.08, 0.2], 0.3); r.sprite(l.frame, x, this.bodies.foe.y - 10, { flip: l.flip, sx: 1.6, sy: 1.6 }); }
    for (const who of ['foe', 'me'] as Who[]) {
      const b = this.bodies[who]; if (!b.mon) continue;
      const m = b.mon, sheet = `m-${m.id}`, sleep = m.status === 'schlaf', look = this.facing(sheet, who, b), s = atlas.size(look.frame);
      r.disc(b.x + b.dx, b.y, s.w * 0.34 * b.sx, s.w * 0.12, [0.1, 0.07, 0.2], 0.32 * b.alpha);
      const breathe = 1 + Math.sin(b.t * (sleep ? 2 : 4)) * 0.012;
      r.sprite(look.frame, b.x + b.dx, b.y + b.dy, { flip: look.flip, sx: b.sx, sy: b.sy * breathe, rot: b.rot, alpha: b.alpha, flash: b.flash * 0.8, tint: b.flash > 0 ? WHITE : m.gold ? GOLD : undefined, glow: m.gold ? 0.25 : 0 });
      const [cx, cy] = this.chest(who);
      if (m.gold && Math.sin(this.time * 6 + b.x) > 0.7) r.sprite(atlas.look('fx-funkeln', 'idle', 0).frame, cx + Math.sin(this.time * 4) * 20, cy + Math.cos(this.time * 5) * 18, { glow: 1, sx: 0.8, sy: 0.8 });
      if (sleep) for (let i = 0; i < 2; i++) { const q = (this.time * 0.5 + i * 0.5) % 1; r.sprite(atlas.look('fx-zz', 'idle', 0).frame, cx + 14 + q * 12, cy - 16 - q * 24, { alpha: 1 - q, glow: 1, sx: 0.8 + q * 0.6, sy: 0.8 + q * 0.6 }); }
      if (m.status === 'brand' && Math.sin(this.time * 9) > 0.2) r.sprite(atlas.look('fx-flamme', 'idle', this.time).frame, cx + Math.sin(this.time * 3) * 14, cy + 8, { glow: 1, sx: 0.8, sy: 0.8 });
      if (m.status === 'wirr') for (let i = 0; i < 3; i++) { const q = this.time * 4 + (i * TAU) / 3; r.sprite(atlas.look('fx-stern', 'idle', this.time).frame, cx + Math.cos(q) * 17, cy - 24 + Math.sin(q) * 5, { glow: 1, sx: 0.6, sy: 0.6 }); }
      if (m.status === 'klebrig') for (let i = 0; i < 4; i++) r.disc(cx - 15 + i * 10, b.y - 3 - Math.abs(Math.sin(this.time * 2 + i)) * 3, 4, 3, [1, 0.76, 0.25], 0.85);
      if (b.shield) { r.ring(cx, cy, 34, 34, [1, 0.9, 0.5], 0.5 + Math.sin(this.time * 6) * 0.2, 2); r.disc(cx, cy, 33, 33, [1, 0.92, 0.6], 0.12); }
    }
    if (this.ribbon) { const b = this.ribbon, l = atlas.look(b.sheet, 'idle', b.tied ? 0 : this.time); r.sprite(l.frame, b.x, b.y, { rot: b.rot, sx: b.s, sy: b.s, glow: 0.5 }); }
    for (const b of this.bits) r.sprite(atlas.look(b.sheet, 'idle', b.t).frame, b.x, b.y, { sx: b.s, sy: b.s, rot: b.spin * b.t, alpha: clamp((1 - b.t / b.life) * 3), glow: b.glow });
    if (!this.solo) air?.(W, r.gl.canvas.height);
    if (this.beam) { const b = this.beam, l = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), rot = Math.atan2(b.y1 - b.y0, b.x1 - b.x0), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, w = b.w * (1 + Math.sin(this.time * 60) * 0.14); r.onTop(() => { r.rect(x, y, l, w * 1.7, b.c, 0.35 * b.a, rot); r.rect(x, y, l, w, b.c, 0.9 * b.a, rot); r.rect(x, y, l, w * 0.45, WHITE, b.a, rot); r.disc(b.x1, b.y1, w, w, WHITE, 0.8 * b.a); r.disc(b.x0, b.y0, w * 0.8, w * 0.8, WHITE, 0.6 * b.a); }); r.light(x, y, l * 0.8, b.c, b.a, 0.6); }
    if (this.solo) r.light(this.bodies.foe.x, this.bodies.foe.y - 26, 120, [1, 0.92, 0.72], 0.9, 0.5);
    if (this.light) r.light(this.light.x, this.light.y, this.light.r, this.light.c, 1.1 * clamp(this.light.t * 5), 0.6);
    const g = this.ring;
    if (this.lines) { const q = this.lines, k = clamp(q.t * 5); r.onTop(() => { for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + hash2(i, 61) * 0.2, d = 62 + hash2(i, 62) * 34 + (1 - k) * 26, l = 120; r.rect(q.x + Math.cos(a) * (d + l / 2), q.y + Math.sin(a) * (d + l / 2), l, 1 + hash2(i, 63) * 3, WHITE, 0.75 * k, a); } }); }
    if (this.banner) this.drawBanner(W, w, h);
    r.onTop(() => {
      if (g && !g.auto) { const [x, y] = this.chest(g.who), k = g.t / RING, rad = Math.max(3, lerp(58, 19, k)), near = Math.abs(g.t - RING) < GOOD; r.ring(x, y, 19, 19, WHITE, 0.55, 2); r.ring(x, y, rad, rad, near ? [1, 0.88, 0.35] : [1, 0.6, 0.75], clamp(k * 3), near ? 4 : 3); }
      for (const p of this.pops) { const k = p.t; r.text(p.text, p.x, p.y - ease.out(clamp(k * 2)) * 16, { color: p.color, alpha: clamp((1 - k) * 4), scale: p.scale * (k < 0.12 ? 1.35 : 1) }); }
    });
    const n = 1 - this.dark; r.end({ ambient: [tint[0] * n, tint[1] * n, tint[2] * (0.4 + 0.6 * n)], vignette: 0.18, fade: this.fade, fadeTo: [0.1, 0.07, 0.16] });
  }
  private drawBanner(W: number, w: number, h: number) {
    const b = this.banner!, { r } = this, me = b.who === 'me', dir = me ? 1 : -1, open = ease.out(clamp(b.k * 7)) * (1 - ease.inOut(clamp((b.k - 0.86) / 0.14))), y = h * 0.5, H = 74 * open, tilt = -0.09 * dir;
    // It races in, drifts, and races out again.
    const slide = b.k < 0.2 ? lerp(-0.8, -0.04, ease.out(b.k / 0.2)) : b.k < 0.82 ? lerp(-0.04, 0.05, (b.k - 0.2) / 0.62) : lerp(0.05, 1, ease.inOut((b.k - 0.82) / 0.18)), x = w * (me ? 0.32 : 0.68) + slide * dir * W;
    const sheet = `m-${b.mon.id}`, look = this.facing(sheet, 'foe', { ...this.bodies[b.who], act: b.k > 0.3 ? 0.2 : 0 }), size = this.r.atlas.size(look.frame), s = Math.min(2.1, 128 / size.h);
    r.onTop(() => {
      r.rect(W / 2, y, W * 1.6, H + 10, WHITE, 0.95, tilt); r.rect(W / 2, y, W * 1.6, H + 4, b.d, 1, tilt);
      for (let i = 0; i < 16; i++) { const q = (((hash2(i, 71) + b.k * (1.4 + hash2(i, 72)) * dir) % 1) + 1) % 1, px = (q * 1.4 - 0.2) * W, off = (hash2(i, 73) - 0.5) * H * 0.92; r.rect(px, y + (px - W / 2) * Math.tan(tilt) + off, 46 + hash2(i, 74) * 60, 1 + hash2(i, 75) * 4 * open, b.c, 0.65, tilt); }
      r.sprite(look.frame, x, y + size.h * s * 0.46, { flip: !me, sx: s, sy: s, tint: b.mon.gold ? GOLD : undefined });
      r.text(b.name, w * (me ? 0.95 : 0.05), y + 22 + (me ? -8 : -4), { color: WHITE, scale: b.name.length > 11 ? 1.4 : 1.8, align: me ? 1 : 0, alpha: clamp(b.k * 9 - 1) * clamp((0.95 - b.k) * 12), shadow: [0.12, 0.06, 0.2] });
    });
  }
  /** Sheets are drawn for one side; pick the view that looks at the other one. */
  private facing(sheet: string, who: Who, b: Body) {
    const s = this.r.atlas.json.sheets[sheet], clip = b.act > 0 && s.clips.act ? 'act' : 'idle', c = s.clips[clip], row = who === 'me' ? Math.min(1, s.dirs.length - 1) : 0, n = c.frames[row].length, i = clip === 'act' ? Math.min(n - 1, Math.floor((0.5 - b.act) * c.fps)) : Math.floor(b.t * c.fps * (b.mon?.status === 'schlaf' ? 0.35 : 1)) % n;
    return { frame: c.frames[row][Math.max(0, i)], flip: who === 'foe' };
  }
}
