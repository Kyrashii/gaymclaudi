import { TAU, clamp, ease, hash2, lerp, rgb, type Rgb } from '@kit';
import { land, look, move, next, T, type Field, type Level, type Move, type State } from '../sim/rules';
import { CH, CW, HIGH, PAD, RES, type Draw, type Stage } from './gl';
import type { Hat } from '../hats';
import { MARGIN, paint } from './ground';
import { HOURS, LOOKS } from './worlds';

/** Something that slides from cell to cell. */
interface Mover { x: number; y: number; fx: number; fy: number; tx: number; ty: number; t: number; time: number; dir: number }
interface Bit { x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; size: number; color: Rgb; glow: boolean }
/** `bold` is how sure a butterfly is of its flower; below zero it takes off. */
interface Flutter { x: number; y: number; tx: number; ty: number; cell: number; stay: number; tint: Rgb; seed: number; flip: boolean }
/** A piece of furniture. `lift` is above zero while a finger holds it, `born` lets it pop up. */
export interface Prop { id: string; x: number; y: number; high: number; lift: number; age: number }
export interface Marks { dots: boolean; hint: { at: number; dir: number | null } | null }

const C = { gold: rgb('#ffd566'), cream: rgb('#fff6dc'), white: rgb('#ffffff'), mint: rgb('#9df7c4'), pink: rgb('#ff9fd0'), blue: rgb('#9fe6ff'), ink: rgb('#2a2050'), red: rgb('#ff7a7a'), leaf: rgb('#a6e07a'), dust: rgb('#e9d3ae'), firefly: rgb('#ffe98a') };
const HEADING = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Seconds in a moon hole. */
export const WARP = 0.42;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Draws a level and animates from one state to the next. Holds nothing the rules depend on. */
export class Scene {
  level!: Level; state!: State; field!: Field;
  private look = LOOKS[0];
  /** What the calf wears. */
  hat: Hat | null = null;
  /** Only in the moon garden: furniture, Mama and how high the calf sits. */
  props: Prop[] = []; mama: { x: number; y: number; clip: string } | null = null; perch = 0; home = false;
  /** Shows where the workshop could still put ground. */
  grid = false;
  private wings: Flutter[] = []; private beams = new Float32Array(1); private born = 9; private warp: { to: number; at: number } | null = null;
  private hero!: Mover; private pal: Mover | null = null; private palClip = 'idle'; private palAt = 0; private place = 0; private crates: (Mover & { high: number; wet: number })[] = []; private cats: Mover[] = []; private clouds: Mover[] = [];
  private beans: number[] = []; private raise = new Float32Array(1); private open = 0; private reach = 1;
  /** Where the sun is drawn, in quarter turns. `sunTo` is where the rules have it, `nudge` what a finger adds. */
  sunAt = 0; sunTo = 0; nudge = 0;
  private bits: Bit[] = []; private rings: { x: number; y: number; age: number; life: number; r: number; color: Rgb }[] = [];
  private relief = new Uint8Array(3); private rw = 1; private rh = 1;
  time = 0; private heroClip = 'idle'; private clipAt = 0; private fear = 0; private bump = { x: 0, y: 0, t: 0 }; private starGone = 0; private walked = 0;
  /** Seconds until every movement has settled. */
  busy = 0;
  patch: number[] = [];
  /** Lower edge of the texts above the board. */
  ceiling = 0;

  constructor(readonly stage: Stage) {}

  /** `rise` lets everything grow out of the ground first. */
  load(l: Level, s: State, world: number, seed: number, rise = true) {
    this.props = []; this.mama = null; this.perch = 0; this.home = false; this.grid = false;
    this.level = l; this.place = world; this.look = LOOKS[world]; this.born = rise && !calm.matches ? 0 : 9;
    this.stage.setBoard(paint(l, this.look, seed), [l.w, l.h], MARGIN);
    this.rw = (l.w + PAD * 2) * RES; this.rh = (l.h + PAD * 2) * RES; this.relief = new Uint8Array(this.rw * this.rh * 3);
    this.raise = new Float32Array(l.w * l.h); this.bits = []; this.rings = []; this.sunAt = this.sunTo = s.sun; this.nudge = 0; this.reach = s.low ? 2 : 1; this.beams = new Float32Array(l.w * l.h);
    this.show(s);
    l.flower.forEach((f, c) => { if (f) this.raise[c] = this.field.shade[c] ? 0 : 1; });
    this.beans = [...s.beans]; this.open = this.field.open ? 1 : 0; this.starGone = s.star ? 1 : 0;
    this.wings = (this.look.wings ?? []).flatMap((tint, i) => (i < 1 + (l.w * l.h) / 22 ? [{ x: l.w * hash2(i, 1, seed), y: -1.5, tx: 0, ty: 0, cell: -1, stay: 0, tint: rgb(tint), seed: i * 7 + 1, flip: false }] : []));
  }
  /** 0 to 1 while a thing grows out of the ground at the start of a level. */
  private grown(x: number, y: number) { return this.born > 1.2 ? 1 : ease.back(clamp((this.born - 0.05 - (x + y) * 0.04) / 0.38)); }

  private xy(c: number): [number, number] { return [(c % this.level.w) + 0.5, Math.floor(c / this.level.w) + 0.5]; }
  private still(c: number, dir = 2): Mover { const [x, y] = this.xy(c); return { x, y, fx: x, fy: y, tx: x, ty: y, t: 1, time: 0.1, dir }; }
  private go(m: Mover, c: number, time: number, turn = true) { const [x, y] = this.xy(c); if (x === m.tx && y === m.ty) return; m.fx = m.x; m.fy = m.y; m.tx = x; m.ty = y; m.t = 0; m.time = time; if (turn) m.dir = Math.abs(x - m.fx) > Math.abs(y - m.fy) ? (x > m.fx ? 1 : 3) : y > m.fy ? 2 : 0; this.busy = Math.max(this.busy, time); }

  /** Jumps to a state, for undo and restart. Heights and light still glide. */
  show(s: State) {
    const l = this.level, dir = this.hero?.dir ?? 2;
    this.state = s; this.field = look(l, s);
    this.hero = this.still(s.hero, dir); this.pal = s.pal === undefined ? null : this.still(s.pal, this.pal?.dir ?? 2); this.palMood('idle'); this.cats = s.cats.map((c) => this.still(c, 2)); this.clouds = s.clouds.map((c) => this.still(c));
    this.crates = [...s.crates.map((c) => ({ ...this.still(c >> 2), high: c & 3, wet: 0 })), ...s.filled.map((c) => ({ ...this.still(c >> 2), high: c & 3, wet: 1 }))];
    this.turnTo(s); this.warp = null; this.heroClip = 'idle'; this.clipAt = this.time; this.splash = 0; this.fear = 0; this.busy = 0; this.starGone = s.star ? Math.max(this.starGone, 0.99) : 0; this.reachable();
  }
  private turnTo(s: State) { let d = (s.sun - this.sunTo) % 4; if (d > 2) d -= 4; if (d < -2) d += 4; if (d === -3) d = 1; if (d === 3) d = -1; this.sunTo += d; }
  private reachable() {
    const { level: l, field: f } = this;
    if (this.state.pal !== undefined && !this.home) { const all = new Map([[`${this.state.hero},${this.state.pal}`, this.state]]); for (const s of all.values()) for (const dir of [0, 1, 2, 3] as const) { const to = next(l, s.hero, dir); if (to < 0 || f.block[to]) continue; const q = move(l, s, { t: 'step', dir }, f); if (typeof q !== 'string') { const k = `${q.hero},${q.pal}`; if (!all.has(k)) all.set(k, q); } } this.patch = [...new Set([...all.values()].map((s) => s.hero))]; return; }
    const seen = new Set([this.state.hero]);
    for (const c of seen) for (let d = 0; d < 4; d++) { const n = land(l, f, c, d); if (n >= 0) seen.add(n); }
    this.patch = [...seen];
  }
  palMood(name: string) { if (this.palClip !== name) { this.palClip = name; this.palAt = this.time; } }
  private clip(name: string) { if (this.heroClip !== name) { this.heroClip = name; this.clipAt = this.time; } }

  /** Animates a move the rules have accepted. */
  play(s: State, m: Move) {
    const old = this.state, before = this.field, l = this.level;
    this.state = s; this.field = look(l, s); this.fear = 0;
    if (m.t === 'step') {
      const push = s.crates.length !== old.crates.length || s.crates.some((c, i) => c !== old.crates[i]), time = push ? 0.2 : 0.13;
      if (push) {
        const box = this.crates.find((b) => !b.wet && b.tx === this.xy(s.hero)[0] && b.ty === this.xy(s.hero)[1])!, to = next(l, s.hero, m.dir);
        this.go(box, to, time, false);
        if (s.filled.length > old.filled.length) { box.wet = 0.01; const [x, y] = this.at(...this.xy(to)); for (let i = 0; i < 16; i++) this.bit(x, y, { vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 60, g: 190, color: C.blue, size: 2, life: 0.6 }); }
        else { const [x, y] = this.at(...this.xy(s.hero)); for (let i = 0; i < 5; i++) this.bit(x + (Math.random() - 0.5) * 16, y + 6, { vx: (Math.random() - 0.5) * 20, vy: -8, g: 0, color: C.dust, size: 2, life: 0.35 }); }
      }
      this.hero.x = this.hero.tx; this.hero.y = this.hero.ty;
      const into = next(l, old.hero, m.dir); this.warp = null;
      if (l.twin[into] >= 0 && s.hero === l.twin[into]) { this.warp = { to: s.hero, at: this.time + time }; this.busy = time + WARP; }
      this.go(this.hero, into, time); this.hero.dir = m.dir; this.clip(push ? 'push' : 'walk');
      if (s.star && !old.star) { const [x, y] = this.at(...this.xy(s.hero)); this.rings.push({ x, y: y - 10, age: 0, life: 0.5, r: 26, color: C.mint }); for (let i = 0; i < 22; i++) this.bit(x, y - 12, { vx: Math.cos(i) * (30 + Math.random() * 50), vy: Math.sin(i) * 50 - 20, g: 60, color: i % 3 ? C.mint : C.gold, size: 2, life: 0.8 }); }
      if (this.pal && s.pal !== undefined) {
        this.pal.x = this.pal.tx; this.pal.y = this.pal.ty;
        if (s.pal !== old.pal) { this.go(this.pal, s.pal, time * 1.15); this.palMood('walk'); }
        // She would have liked to come along: a frightened look at the light, or a shrug at a wall.
        else { const to = next(l, s.pal, m.dir); this.pal.dir = m.dir; if (to >= 0 && !this.field.block[to] && !this.field.shade[to]) { this.palMood('scared'); this.palFear = 0.45; } }
      }
    } else { this.turnTo(s); this.busy = Math.max(this.busy, 0.34); this.clip('idle'); }
    s.cats.forEach((c, i) => { const [x, y] = this.xy(c), k = this.cats[i]; this.go(k, c, Math.max(0.2, (Math.abs(x - k.x) + Math.abs(y - k.y)) * 0.17)); });
    s.clouds.forEach((c, i) => this.go(this.clouds[i], c, 0.5, false));
    s.beans.forEach((b, i) => { if (b > old.beans[i]) { const [x, y] = this.at(...this.xy(l.beans[i])); for (let k = 0; k < 9; k++) this.bit(x, y - 8, { vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 40, g: 120, color: C.leaf, size: 2, life: 0.6 }); } });
    if (this.field.open !== before.open) this.busy = Math.max(this.busy, 0.3);
    this.reachable();
  }

  /** A quiet walk to the next cell, without any rules. */
  stroll(c: number) { const from = this.state.hero; this.state = { ...this.state, hero: c, ...(this.pal && { pal: from }) }; if (this.pal) { this.pal.x = this.pal.tx; this.pal.y = this.pal.ty; this.go(this.pal, from, 0.3); this.palMood('walk'); } this.hero.x = this.hero.tx; this.hero.y = this.hero.ty; this.go(this.hero, c, 0.26); this.clip('walk'); }
  get strolling() { return this.hero.t < 1; }
  /** Lets the calf do something: sleep, joy or idle, facing a side. */
  mood(clip: 'sleep' | 'joy' | 'idle', dir = 2) { this.hero.dir = dir; this.clip(clip); }
  love(bx: number, by: number, n = 7) { const [x, y] = this.at(bx, by); for (let i = 0; i < n; i++) this.hearts.push({ x: x + (Math.random() - 0.5) * 22, y: y - 14 - Math.random() * 8, age: -i * 0.09, seed: i }); }
  private hearts: { x: number; y: number; age: number; seed: number }[] = [];
  dust(bx: number, by: number) { const [x, y] = this.at(bx, by); this.rings.push({ x, y, age: 0, life: 0.4, r: 20, color: C.cream }); for (let i = 0; i < 9; i++) this.bit(x, y, { vx: Math.cos(i * 0.7) * 34, vy: Math.sin(i * 0.7) * 18 - 8, color: C.cream, life: 0.4 }); }

  /** The calf does not dare. */
  refuse(why: 'bright' | 'blocked' | 'heavy', dir?: number, by?: number) {
    if (dir !== undefined) { this.hero.dir = dir; this.bump = { x: [0, 1, 0, -1][dir], y: [-1, 0, 1, 0][dir], t: 1 }; }
    if (why === 'bright') { this.fear = 0.6; this.clip('scared'); }
    if (by) this.sunAt += by * 0.02;
  }
  private palFear = 0;
  dive() { this.clip('dive'); if (this.pal) { this.palMood('dive'); const [px, py] = this.at(this.pal.x, this.pal.y); this.rings.push({ x: px, y: py, age: -0.4, life: 0.7, r: 28, color: C.pink }); } this.busy = 0.6; const [x, y] = this.at(...this.xy(this.state.hero)); this.rings.push({ x, y, age: -0.35, life: 0.7, r: 34, color: C.blue }, { x, y, age: -0.5, life: 0.7, r: 24, color: C.cream }); this.splash = 0.38; }
  private splash = 0;
  /** The calf has jumped in or is about to. */
  get gone() { return this.heroClip === 'dive'; }
  joy() { this.clip('joy'); }

  /** Screen position of a point on the board. */
  at(x: number, y: number): [number, number] { return [this.stage.origin[0] + x * CW, this.stage.origin[1] + y * CH]; }
  cellAt(px: number, py: number) { const x = Math.floor((px - this.stage.origin[0]) / CW), y = Math.floor((py - this.stage.origin[1]) / CH); return x < 0 || y < 0 || x >= this.level.w || y >= this.level.h ? -1 : y * this.level.w + x; }
  heroScreen() { return this.at(this.hero.x, this.hero.y); }

  private bit(x: number, y: number, o: Partial<Bit>) { if (this.bits.length < 260) this.bits.push({ x, y, vx: 0, vy: 0, g: 0, age: 0, life: 0.5, size: 2, color: C.white, glow: false, ...o }); }

  private stamp(x: number, y: number, high: number, ch = 0, wide = 0.47, long = wide) {
    if (high <= 0.02) return;
    const x0 = (x + PAD) * RES, y0 = (y + PAD) * RES, half = wide * RES, tall = long * RES, v = Math.min(255, Math.round((high / 4) * 255));
    for (let j = Math.max(0, Math.floor(y0 - tall)); j < Math.min(this.rh, y0 + tall); j++) for (let i = Math.max(0, Math.floor(x0 - half)); i < Math.min(this.rw, x0 + half); i++) {
      const u = Math.abs(i + 0.5 - x0), w = Math.abs(j + 0.5 - y0);
      if (u > half || w > tall || (ch < 2 && u + w > half * 1.86)) continue;
      const o = (j * this.rw + i) * 3 + ch; this.relief[o] = Math.max(this.relief[o], v);
    }
  }

  draw(dt: number, marks: Marks) {
    const { stage: st, level: l, state: s, field: f } = this, at = st.atlas, t = (this.time += dt);
    this.born += dt;
    this.busy = Math.max(0, this.busy - dt);
    const slide = (m: Mover, e = ease.inOut) => { if (m.t < 1) { m.t = Math.min(1, m.t + dt / m.time); const k = e(m.t); m.x = lerp(m.fx, m.tx, k); m.y = lerp(m.fy, m.ty, k); } };
    slide(this.hero, (q) => q); if (this.pal) slide(this.pal, (q) => q); this.crates.forEach((c) => { slide(c, (q) => q); if (c.wet > 0 && c.t >= 1) c.wet = Math.min(1, c.wet + dt * 4); }); this.cats.forEach((c) => slide(c, (q) => q)); this.clouds.forEach((c) => slide(c));
    const soft = (rate: number) => 1 - Math.exp(-rate * dt);
    this.sunAt += (this.sunTo + this.nudge - this.sunAt) * soft(11); if (Math.abs(this.sunTo + this.nudge - this.sunAt) < 0.002) this.sunAt = this.sunTo + this.nudge;
    this.reach += ((s.low ? 2 : 1) - this.reach) * soft(9); this.open += ((f.open ? 1 : 0) - this.open) * soft(12);
    this.beans.forEach((b, i) => { const g = s.beans[i] - b; this.beans[i] = Math.abs(g) < 0.02 ? s.beans[i] : b + Math.sign(g) * Math.min(Math.abs(g), dt * 3.2); });
    l.flower.forEach((q, c) => { if (q) { const to = f.shade[c] ? 0 : 1; this.raise[c] += clamp(to - this.raise[c], -dt * 4.5, dt * 4.5); } });
    if (s.star) this.starGone = Math.min(1, this.starGone + dt * 3);

    /* relief */
    this.relief.fill(0);
    for (let c = 0; c < l.w * l.h; c++) { const h = l.rock[c] || (l.flower[c] ? this.raise[c] * 2 : 0); const [x, y] = this.xy(c); if (h) this.stamp(x, y, h * this.grown(x, y)); this.beams[c] += clamp((f.beam[c] ? 1 : 0) - this.beams[c], -dt * 7, dt * 7); if (this.beams[c] > 0.5) this.stamp(x, y, 4, 2, 0.5); }
    l.beans.forEach((c, i) => { const [x, y] = this.xy(c); this.stamp(x, y, this.beans[i] * this.grown(x, y)); });
    for (const c of this.crates) if (!c.wet) this.stamp(c.x, c.y, c.high * this.grown(c.x, c.y));
    for (const c of this.cats) this.stamp(c.x, c.y, 1);
    for (const c of this.clouds) this.stamp(c.x, c.y, 4, 1);
    st.setRelief(this.rw, this.rh, this.relief);

    for (const p of this.props) { p.age += dt; this.stamp(p.x, p.y, p.high * ease.back(clamp(p.age / 0.3)) * (p.lift ? 0.6 : 1)); }
    if (this.home) this.sunTo += dt * 0.045;

    /* light */
    const angle = (this.sunAt * Math.PI) / 2, sx = Math.sin(angle), sy = -Math.cos(angle), low = this.reach - 1, up = lerp(0.72, 0.42, low), P = (50 * Math.PI) / 180, zz = sy * 0.8;
    const v: [number, number, number] = [sx * 0.8, up * Math.cos(P) - zz * Math.sin(P), up * Math.sin(P) + zz * Math.cos(P)], len = Math.hypot(...v);
    const q = ((this.sunAt % 4) + 4) % 4, i0 = Math.floor(q) % 4, hour = mix(HOURS[i0], HOURS[(i0 + 1) % 4], q - Math.floor(q));
    const lit = mix(hour, [1.12, 0.86, 0.72], low * 0.75), shade = mix(rgb(this.look.shade), [0.36, 0.22, 0.55], low * 0.35);
    const cx = st.origin[0] + (l.w * CW) / 2, cy = st.origin[1] + (l.h * CH) / 2, R = Math.max(st.width, st.height) * 0.62;
    const sky = (i: 0 | 1) => { const b = rgb(this.look.sky[i]); return mix(mix(b, [b[0] * hour[0], b[1] * hour[1], b[2] * hour[2]], 1), i ? [1, 0.68, 0.5] : [0.62, 0.42, 0.75], low * 0.6); };
    st.begin();

    /* far away */
    if (this.look.night) {
      for (let i = 0; i < 60; i++) { const x = Math.round(hash2(i, 1, 9) * st.width), y = Math.round(hash2(i, 2, 9) * st.height), z = i % 9 ? 1 : 2; st.rect(x, y, z, z, i % 4 ? C.white : C.blue, 0.45 + 0.4 * Math.sin(t * (0.6 + hash2(i, 3, 9)) + i)); }
      const k = (t % 7) / 0.7, n = Math.floor(t / 7); if (k < 1) for (let i = 0; i < 9; i++) st.rect(Math.round(st.width * (0.2 + hash2(n, 1, 4) * 0.7) - (k * 90 - i * 3)), Math.round(st.height * hash2(n, 2, 4) * 0.4 + k * 45 - i * 1.5), i < 2 ? 2 : 1, i < 2 ? 2 : 1, C.cream, (1 - k) * (1 - i / 9));
    }
    for (let i = 0; i < 6; i++) { const W = st.width + 160, big = i % 2 === 0, x = ((((hash2(i, 1, 7) * W + t * (2.5 + i * 0.7)) % W) + W) % W) - 80; st.sprite(at.look(big ? 'fern-a' : 'fern-b', 'idle', 0).frame, x, 40 + ((i + 0.5) / 6) * (st.height - 60), { alpha: 0.62, flip: i % 3 === 0 }); }
    this.afar(t, sky(1));
    st.floor();

    /* flat things */
    const flat = (sheet: string, clip: string, c: number, o: Draw = {}) => { const [bx, by] = this.xy(c), [x, y] = this.at(bx, by); st.sprite(at.look(sheet, clip, t + c * 0.13).frame, x, y, { at: [bx, by], flat: true, ...o }); };
    const goals: number[] = [];
    for (let c = 0; c < l.w * l.h; c++) {
      const k = l.terrain[c];
      if (k === T.Goal) { goals.push(c); const on = f.shade[c] === 1, [x, y] = this.at(...this.xy(c)); flat('pfuetze', on ? 'awake' : 'asleep', c); if (on) st.glow(x, y, 26 + Math.sin(t * 2.5) * 2, 22, C.blue, 0.42); }
      else if (k === T.Hole) { const on = f.shade[c] === 1 && f.shade[l.twin[c]] === 1, pair = l.twin.findIndex((q) => q >= 0) === Math.min(c, l.twin[c]) ? 1 : 2, [x, y] = this.at(...this.xy(c)); flat(`loch-${pair}`, on ? 'open' : 'shut', c); if (on) st.glow(x, y, 20, 17, pair === 1 ? C.blue : C.pink, 0.3 + 0.08 * Math.sin(t * 3)); }
      else if (k === T.MoonRune || k === T.SunRune) flat(k === T.MoonRune ? 'mondrune' : 'sonnenrune', (f.shade[c] === 1) === (k === T.MoonRune) ? 'on' : 'off', c);
    }
    if (this.grid) for (let c = 0; c < l.w * l.h; c++) if (l.terrain[c] === T.Void) { const [x, y] = this.at(...this.xy(c)); for (const i of [-1, 1]) for (const j of [-1, 1]) { st.rect(x + i * 9, y + j * 8, 4, 1, C.white, 0.6); st.rect(x + i * 11, y + j * 7, 1, 3, C.white, 0.6); } }
    this.shine(t);
    if (marks.dots) for (const c of this.patch) if (c !== s.hero) { const [x, y] = this.at(...this.xy(c)); st.rect(x, y, 2, 2, C.cream, 0.42 + 0.18 * Math.sin(t * 3 + c)); }
    if (marks.hint) this.hint(marks.hint, t);

    /* everything that stands, sorted by its feet */
    const list: { y: number; d: () => void }[] = [], put = (y: number, d: () => void) => list.push({ y, d });
    const seen: [number, number][] = [[this.hero.x, this.hero.y], ...this.cats.map((c): [number, number] => [c.x, c.y])]; if (this.pal) seen.push([this.pal.x, this.pal.y]); for (const c of goals) seen.push(this.xy(c)); if (!s.star && l.star >= 0) seen.push(this.xy(l.star)); for (const c of l.runes) seen.push(this.xy(c)); l.twin.forEach((q, c) => { if (q >= 0) seen.push(this.xy(c)); });
    // Tall things turn see-through when they would hide something that matters.
    const hides = (x: number, y: number, h: number, [a, b]: [number, number]) => Math.abs(a - x) < 0.7 && y - b > 0.4 && y - b < (h * HIGH + 12) / CH;
    const veil = (x: number, y: number, h: number) => (h < 1.4 ? 1 : hides(x, y, h, seen[0]) ? 0.42 : seen.some((p) => hides(x, y, h, p)) ? 0.66 : 1);
    const stand = (frame: number, bx: number, by: number, h: number, o: Draw = {}) => put(by, () => { const [x, y] = this.at(bx, by); const g = this.grown(bx, by); if (g > 0) st.sprite(frame, x, y, { at: [bx, by], alpha: veil(bx, by, h), sy: g, sx: 1.25 - g * 0.25, ...o }); });
    for (let c = 0; c < l.w * l.h; c++) {
      const [bx, by] = this.xy(c), h = l.rock[c];
      if (l.mirror[c]) { stand(at.look(`kristall-${l.mirror[c]}`, f.shade[c] ? 'dim' : 'lit', t).frame, bx, by, 1, { own: 0.6 }); if (!f.shade[c]) { const [x, y] = this.at(bx, by); put(by + 0.01, () => st.glow(x, y - 9, 18, 16, C.gold, 0.4)); } }
      else if (h) stand(at.look(`${this.look.id}-${h}`, 'idle', 0).frame, bx, by, h, { flip: this.look.id !== 'hof' && hash2(c, 3, 1) > 0.5 });
      if (l.flower[c]) { const k = this.raise[c]; stand(k >= 1 ? at.look('sonnenblume', 'up', t + c).frame : k <= 0 ? at.look('sonnenblume', 'down', t + c).frame : at.look('sonnenblume', 'rise', (k * 6.99) / 22).frame, bx, by, k * 2, { own: 0.3 }); }
      if (l.terrain[c] === T.Gate) stand(this.open > 0.97 ? at.look('tor', 'open', 0).frame : this.open < 0.03 ? at.look('tor', 'shut', 0).frame : at.look('tor', 'sink', (this.open * 5.99) / 18).frame, bx, by - 0.02, 0);
    }
    l.beans.forEach((c, i) => { const b = this.beans[i], k = b % 1, n = Math.ceil(b), [bx, by] = this.xy(c); stand(k ? at.look('bohne', `g${n}`, (k * 4.99) / 15).frame : at.look('bohne', `h${b}`, t + c).frame, bx, by, b); });
    for (const c of this.crates) {
      const sheet = c.high === 2 ? 'kanne' : 'kiste', sink = Math.sin(c.wet * Math.PI) * 3;
      if (c.wet) { const [x, y] = this.at(c.x, c.y); put(c.y - 0.6, () => st.sprite(at.look(sheet, c.wet > 0.4 ? 'wet' : 'idle', 0).frame, x, y + sink + (c.wet >= 1 ? Math.sin(t * 2 + c.x) * 0.6 : 0), { at: [c.x, c.y], z: -0.5 })); }
      else stand(at.look(sheet, 'idle', 0).frame, c.x, c.y, c.high);
    }
    this.cats.forEach((c, i) => {
      const walk = c.t < 1, sunny = !f.shade[s.cats[i]], k = at.look('katze', walk ? 'walk' : sunny ? 'nap' : 'sit', t + i, walk ? HEADING[c.dir] : Math.PI / 2);
      stand(k.frame, c.x, c.y + 0.1, 1, { flip: k.flip });
      if (!walk && sunny && Math.sin(t * 0.9 + i * 2) > 0.985) { const [x, y] = this.at(c.x, c.y); this.bit(x + 6, y - 16, { vy: -10, vx: 3, life: 1.4, color: C.cream, size: 2 }); }
    });
    if (l.star >= 0 && this.starGone < 1) { const [bx, by] = this.xy(l.star), [x, y] = this.at(bx, by), k = this.starGone; put(by, () => { st.sprite(at.look('klee', 'idle', t).frame, x, y - k * 18, { at: [bx, by], own: 0.7, sx: 1 + k * 0.6, sy: 1 + k * 0.6, alpha: 1 - k }); st.glow(x, y - 12, 15, 15, C.mint, 0.3 * (1 - k)); }); }

    for (const p of this.props) {
      const k = ease.back(clamp(p.age / 0.3)), sleepy = p.id === 'bett' && this.perch > 0;
      put(p.lift ? 99 : p.y - (p.high ? 0 : 0.45), () => { const [x, y] = this.at(p.x, p.y); if (p.lift) st.disc(x, y + 2, 12, 6, C.ink, 0.35); st.sprite(at.look(`m-${p.id}`, 'idle', sleepy ? t * 0.6 : t + p.x).frame, x, y - p.lift, { at: [p.x, p.y], own: 0.5, sx: 1.3 - k * 0.3, sy: k, alpha: p.lift ? 0.9 : veil(p.x, p.y, p.high) }); });
      if (p.id === 'laterne' || p.id === 'baum' || p.id === 'zelt') put(p.y + 0.01, () => { const [x, y] = this.at(p.x, p.y); st.glow(x + (p.id === 'laterne' ? 6 : 0), y - (p.id === 'zelt' ? 11 : 26) - p.lift, 26, 24, C.gold, 0.32 + 0.05 * Math.sin(t * 2)); });
      if (p.id === 'musik' && Math.sin(t * 1.4) > 0.97) { const [x, y] = this.at(p.x, p.y); this.bit(x + 4, y - 22, { vx: 8 + Math.random() * 8, vy: -16, life: 1.2, color: C.pink, glow: true }); }
    }
    if (this.mama) { const m = this.mama; put(m.y, () => { const [x, y] = this.at(m.x, m.y); st.glow(x, y - 12, 38, 34, C.blue, 0.25); st.disc(x, y + 1, 13, 6, C.ink, 0.3); st.sprite(at.look('mama', m.clip, t).frame, x, y + 4, { at: [m.x, m.y], own: 0.62 }); }); }

    /* the calf */
    this.fear = Math.max(0, this.fear - dt); this.bump.t = Math.max(0, this.bump.t - dt * 6);
    if (this.hero.t >= 1) { this.walked += dt; if ((this.heroClip === 'walk' || this.heroClip === 'push') && this.walked > 0.05) this.clip('idle'); if (this.heroClip === 'scared' && this.fear <= 0 && !this.nudged()) this.clip('idle'); } else this.walked = 0;
    if (this.nudged() && this.heroClip === 'idle') this.clip('scared');
    const gone = this.heroClip === 'dive' && t - this.clipAt > 0.52;
    let size = 1;
    if (this.warp) {
      const k = (t - this.warp.at) / WARP, out = k > 0.5; if (k > 0) { size = Math.max(0.02, Math.abs(1 - k * 2)); }
      const [wx, wy] = this.xy(this.warp.to);
      if (out && (this.hero.x !== wx || this.hero.y !== wy)) { this.burst(this.hero.x, this.hero.y); this.hero = this.still(this.warp.to, this.hero.dir); this.burst(wx, wy); }
      if (k >= 1) this.warp = null;
    }
    const hx = this.hero.x, hy = this.hero.y;
    if (!gone) {
      const face = this.heroClip === 'idle' && t - this.clipAt > 2.5 ? 2 : this.heroClip === 'joy' ? 2 : this.hero.dir, clock = this.heroClip === 'walk' || this.heroClip === 'push' ? t : t - this.clipAt, k = at.look('kalb', this.heroClip, clock, HEADING[face]), hat = this.hat && at.look(`hut-${this.hat}`, this.heroClip, clock, HEADING[face]), b = Math.sin(this.bump.t * Math.PI) * 4, [x, y] = this.at(hx, hy), hop = this.heroClip === 'walk' ? Math.sin(this.hero.t * Math.PI) * 2 : 0;
      if (this.heroClip === 'sleep' && Math.sin(t * 1.7) > 0.97) this.bit(x + 8, y - 24, { vy: -11, vx: 4, life: 1.5, color: C.cream });
      put(hy + 0.12, () => { st.glow(x, y - 8, 30, 27, C.blue, 0.34); st.disc(x, y + 1, 9, 5, C.ink, 0.3); const o: Draw = { flip: k.flip, at: [hx, hy + 0.12], own: 0.62, sx: size, sy: size }, px = x + this.bump.x * b, py = y + 3 - this.perch - hop + this.bump.y * b; st.sprite(k.frame, px, py, o); if (hat) st.sprite(hat.frame, px, py, o); });
    }
    if (this.pal) this.sister(dt, t, put);
    if (this.splash > 0 && (this.splash -= dt) <= 0) { const [x, y] = this.at(hx, hy); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; this.bit(x, y, { vx: Math.cos(a) * (24 + Math.random() * 40), vy: -46 - Math.random() * 60, g: 190, color: i % 3 ? C.blue : C.cream, size: 2, life: 0.8, glow: true }); } }
    this.flutter(dt, t, put);
    list.sort((a, b) => a.y - b.y); for (const e of list) e.d();
    if (marks.hint) this.arrow(marks.hint, t);
    for (const c of this.clouds) { const [x, y] = this.at(c.x, c.y), hidden = Math.abs(c.x - hx) < 0.8 && c.y - hy > 0.2 && c.y - hy < 2.2; st.sprite(at.look('wolke', c.t < 1 ? 'puff' : 'idle', t + c.fx).frame, x, y - 25 + Math.sin(t * 1.6 + c.x) * 1.5, { alpha: hidden ? 0.62 : 0.92, tint: mix(lit, C.white, 0.6) }); }

    this.effects(dt, t);
    st.end({ sun: [sx, sy], sunView: [v[0] / len, v[1] / len, v[2] / len], reach: this.reach, lit, shade: mix(shade, C.white, 0.06), skyA: sky(0), skyB: sky(1), star: C.blue, glare: [cx + sx * R, cy + sy * R], time: t });
  }
  /** Flocke does the same as the calf in everything that is drawn, too. */
  private sister(dt: number, t: number, put: (y: number, d: () => void) => void) {
    const { stage: st } = this, p = this.pal!, home = this.level.terrain[this.state.pal!] === T.Goal && !this.home;
    if (this.palFear > 0 && (this.palFear -= dt) <= 0) this.palMood('idle');
    if (p.t >= 1 && this.palClip === 'walk') this.palMood(home && !this.gone ? 'joy' : 'idle');
    if (this.palClip === 'joy' && t - this.palAt > 1) this.palMood('idle');
    if (this.palClip === 'dive' && t - this.palAt > 0.52) return;
    const clip = this.nudged() && this.palClip === 'idle' ? 'scared' : this.palClip, dir = clip === 'joy' || (clip === 'idle' && t - this.palAt > 2.5) ? 2 : p.dir, k = st.atlas.look('flocke', clip, clip === 'walk' ? t : t - this.palAt, HEADING[dir]), [x, y] = this.at(p.x, p.y), hop = clip === 'walk' ? Math.abs(Math.sin(p.t * Math.PI * 2)) * 3 : 0;
    put(p.y + 0.11, () => { st.glow(x, y - 7, 26, 23, C.pink, 0.3); st.disc(x, y + 1, 8, 4, C.ink, 0.3); st.sprite(k.frame, x, y + 3 - hop, { flip: k.flip, at: [p.x, p.y + 0.11], own: 0.62 }); });
  }
  /** The neighbouring worlds float by in the distance, washed out by the sky. */
  private afar(t: number, air: Rgb) {
    const { stage: st } = this, n = LOOKS.length, top = st.origin[1], wide = st.width > st.height;
    // Where the board leaves no room they peek out from behind it, never from behind the texts.
    const spots: [number, number, number, number][] = wide ? [[1, 0.07, 0.5, 0.34], [n - 1, 0.64, 0.4, 0.5]] : [[1, 0.84, Math.max(top - 26, this.ceiling + 38) / st.height, 0.34], [n - 1, 0.17, Math.max(top - 46, this.ceiling + 27) / st.height, 0.52]];
    spots.forEach(([by, x, y, haze], i) => { const c = st.atlas.look('insel', 'idle', ((this.place + by) % n) + 0.5).frame, s = i ? 0.66 : 1; st.sprite(c, Math.round(st.width * x + Math.sin(t * 0.07 + i * 2) * 5), Math.round(st.height * y + Math.sin(t * 0.55 + i * 2.4) * 2), { flash: haze, tint: air, sx: s, sy: s }); });
  }
  private burst(bx: number, by: number) { const [x, y] = this.at(bx, by); this.rings.push({ x, y, age: 0, life: 0.45, r: 22, color: C.blue }); for (let i = 0; i < 12; i++) this.bit(x, y - 4, { vx: Math.cos(i) * 45, vy: Math.sin(i) * 34 - 20, g: 60, color: i % 2 ? C.blue : C.pink, life: 0.5, glow: true }); }

  /** Beams from crystals: a golden band with sparks running along. */
  private shine(t: number) {
    const { stage: st, level: l, field: f } = this;
    for (let c = 0; c < l.w * l.h; c++) {
      const k = this.beams[c], b = f.beam[c]; if (k <= 0.05 || !b) continue;
      const [bx, by] = this.xy(c), [x, y] = this.at(bx, by);
      for (const across of [true, false]) {
        if (!(b & (across ? 1 : 2))) continue;
        // Reach under a neighbouring crystal, so the band has no gaps.
        const back = l.mirror[next(l, c, across ? 3 : 0)] ? 11 : 0, on = l.mirror[next(l, c, across ? 1 : 2)] ? 11 : 0, len = (across ? CW : CH) + back + on, mid = (on - back) / 2, pulse = 1 + Math.sin(t * 4 + c) * 0.12;
        for (const [wide, a, color] of [[13, 0.3, C.gold], [7, 0.45, C.cream], [2, 0.8, C.white]] as const) st.rect(across ? x + mid : x, across ? y : y + mid, across ? len : wide * k, across ? wide * k : len, color, a * k * pulse);
        const run = ((t * 1.6 + c * 0.37) % 1) - 0.5; st.rect(Math.round(across ? x + run * CW : x + Math.sin(c + t * 3) * 4), Math.round(across ? y + Math.sin(c + t * 3) * 4 : y + run * CH), 2, 2, C.white, 0.9 * k);
      }
    }
  }

  /** Butterflies rest where the sun shines and take off when the shade gets them; at night fireflies glow. */
  private flutter(dt: number, t: number, put: (y: number, d: () => void) => void) {
    const { stage: st, level: l, field: f, state: s } = this;
    if (this.look.id === 'abend' || this.look.night) {
      for (let i = 0; i < 7; i++) { const x = (0.5 + 0.55 * Math.sin(t * 0.13 * (1 + hash2(i, 1, 5)) + i * 2.1)) * l.w, y = (0.5 + 0.55 * Math.cos(t * 0.11 * (1 + hash2(i, 2, 5)) + i * 1.7)) * l.h, [px, py] = this.at(x, y), a = clamp(0.5 + 0.7 * Math.sin(t * 1.3 + i * 1.9)); put(y + 2, () => { st.rect(Math.round(px), Math.round(py - 12), 2, 2, C.firefly, a); st.glow(px, py - 12, 8, 8, C.firefly, 0.4 * a); }); }
      return;
    }
    for (const b of this.wings) {
      const lit = (c: number) => (l.terrain[c] === T.Ground || l.terrain[c] === T.SunRune) && !f.shade[c] && !f.high[c] && c !== s.hero;
      if (b.cell < 0 || !lit(b.cell) || (b.stay -= dt) < 0) {
        b.cell = -1; for (let i = 0; i < 6 && b.cell < 0; i++) { const c = Math.floor(Math.random() * l.w * l.h); if (lit(c) && !this.wings.some((o) => o.cell === c)) b.cell = c; }
        b.stay = 4 + Math.random() * 6; const [x, y] = b.cell < 0 ? [l.w * Math.random(), -1.5] : this.xy(b.cell); b.tx = x + (Math.random() - 0.5) * 0.4; b.ty = y + (Math.random() - 0.5) * 0.3;
        if (b.cell < 0) b.cell = -2;
      }
      const dx = b.tx - b.x, dy = b.ty - b.y, far = Math.hypot(dx, dy), v = Math.min(far, dt * Math.min(2.2, 0.5 + far * 1.4)), air = clamp(far * 2.5);
      if (far > 0.02) { b.x += (dx / far) * v; b.y += (dy / far) * v; if (Math.abs(dx) > 0.1) b.flip = dx < 0; }
      const wobble = Math.sin(t * 5 + b.seed) * 3 * air, k = st.atlas.look('falter', 'idle', far > 0.05 ? t * 1.3 + b.seed : t * 0.22 + b.seed);
      put(b.y + 0.2 + air, () => { const [x, y] = this.at(b.x, b.y); st.rect(Math.round(x), Math.round(y), 4, 2, C.ink, 0.22); st.sprite(k.frame, Math.round(x + wobble), Math.round(y - 2 - air * 13 + Math.cos(t * 7 + b.seed) * 2 * air), { tint: b.tint, flip: b.flip }); });
    }
  }
  private nudged() { return Math.abs(this.nudge) > 0.2; }

  private hint(h: { at: number; dir: number | null }, t: number) {
    const st = this.stage, [x, y] = this.at(...this.xy(h.at)), p = 1 + Math.sin(t * 5) * 0.1;
    st.ring(x, y, 11 * p, 9 * p, C.gold, 0.95, 2);
  }
  /** Above everything, because calf and scenery often stand in its way. */
  private arrow(h: { at: number; dir: number | null }, t: number) {
    const st = this.stage, [x, y] = this.at(...this.xy(h.at));
    if (h.dir !== null) { const dx = [0, 1, 0, -1][h.dir], dy = [-1, 0, 1, 0][h.dir], o = 17 + Math.sin(t * 6) * 2; for (let i = 0; i < 5; i++) st.rect(x + dx * (o + 5 - i * 2) , y + dy * (o + 5 - i * 2), dx ? 2 : 2 + i * 3, dx ? 2 + i * 3 : 2, C.gold); }
  }

  private effects(dt: number, t: number) {
    const st = this.stage;
    for (const b of this.bits) { b.age += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life, z = k > 0.4 ? b.size : 1; if (k > 0) { st.rect(Math.round(b.x), Math.round(b.y), z, z, b.color, Math.min(1, k * 2)); if (b.glow) st.glow(b.x, b.y, 7, 7, b.color, 0.3 * k); } }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const h of this.hearts) { h.age += dt; if (h.age < 0) continue; const k = h.age / 1.1, x = Math.round(h.x + Math.sin(h.age * 5 + h.seed) * 3), y = Math.round(h.y - h.age * 22), a = Math.min(1, (1 - k) * 2); if (k < 1) { st.rect(x - 2, y, 3, 3, C.pink, a); st.rect(x + 2, y, 3, 3, C.pink, a); st.rect(x, y + 2, 5, 2, C.pink, a); st.rect(x, y + 4, 2, 2, C.pink, a); } }
    this.hearts = this.hearts.filter((h) => h.age < 1.1);
    for (const r of this.rings) { r.age += dt; if (r.age > 0) { const k = ease.out(clamp(r.age / r.life)); st.ring(r.x, r.y, r.r * k, r.r * k * 0.8, r.color, 1 - k, 2); } }
    this.rings = this.rings.filter((r) => r.age < r.life);
    if (calm.matches) return;
    if (this.look.id === 'berg') for (let i = 0; i < 26; i++) { const z = 0.5 + hash2(i, 7, 3), H = st.height + 10; st.rect(Math.round((((hash2(i, 8, 3) * st.width + Math.sin(t * 0.7 + i) * 12 + t * 4) % st.width) + st.width) % st.width), Math.round((hash2(i, 9, 3) * H + t * 13 * z) % H), z > 1.1 ? 2 : 1, z > 1.1 ? 2 : 1, C.white, 0.75); }
    // Pollen drifts in from the sunny side.
    const a = (this.sunAt * Math.PI) / 2, wx = -Math.sin(a), wy = Math.cos(a);
    for (let i = 0; i < 12; i++) { const W = st.width + 20, H = st.height + 20, z = 0.5 + hash2(i, 2, 3), wrap = (v: number, m: number) => ((v % m) + m) % m, x = wrap(hash2(i, 5, 3) * W + t * 5 * z + wx * 8, W) - 10, y = wrap(hash2(i, 6, 3) * H - t * 3 * z + wy * 8 + Math.sin(t + i) * 5, H) - 10; st.rect(Math.round(x), Math.round(y), 1, 1, this.look.id === 'berg' || this.look.night ? C.white : C.cream, 0.5 + 0.4 * Math.sin(t * 1.4 + i * 2)); }
  }
}
