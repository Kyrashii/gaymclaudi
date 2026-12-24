/** One place to fish: water column, creatures, bait, chest. Plain rules, no drawing. */
import { Rng, clamp, damp, lerp } from '@kit/math';
import { GUARDIANS, PPM, REGIONS, TROPHY, bigness, bodyPx, creature, ofRegion, type Creature, type LureId, type RegionId } from './data';
import { Fight, type End, type FightEvent } from './fight';

export type SpotKind = 'schwarm' | 'blasen' | 'glitzer' | 'waechter';
export interface Spot { key: string; region: RegionId; kind: SpotKind; depth: number; seed: number; charge: number }
export interface Kit { line: number; rod: number; reel: number; light: number; luck: number; lure: LureId; /** Lost tries against this guardian; each one makes the next a little kinder. */ tries?: number }
/** What decides who is at home. */
export interface Hour { night: boolean; dusk: boolean; rain: boolean }
export type Mood = 'swim' | 'curious' | 'nibble' | 'bite' | 'flee' | 'hooked' | 'gone';
export interface Fish {
  id: number; c: Creature; cm: number; shiny: boolean; x: number; y: number; vx: number; vy: number; dir: -1 | 1; mood: Mood; t: number;
  /** Where it likes to be. */
  hx: number; hy: number; nibbles: number; cool: number; seed: number; wiggle: number;
}
export interface Pearl { x: number; y: number; worth: number; got: boolean }
export interface Jelly { x: number; y: number; seed: number }
export interface Catch { id: string; cm: number; shiny: boolean; perfect: boolean }
export type DeepEvent = FightEvent
  | { t: 'splash' } | { t: 'floor' } | { t: 'notice'; fish: Fish } | { t: 'nibble' } | { t: 'bite' } | { t: 'set'; quick: boolean } | { t: 'hook'; fish: Fish } | { t: 'miss'; fish: Fish } | { t: 'flee'; fish: Fish }
  | { t: 'pearl'; worth: number; x: number; y: number } | { t: 'grab' } | { t: 'lost'; how: End } | { t: 'landed'; catch: Catch | null; chest: boolean } | { t: 'empty' } | { t: 'end' };

export const HALF = 150;
/** Where the hook rests during a cast, right of the boat. */
export const CAST_X = 30;
const awake = (c: Creature, h: Hour) => c.when === 'immer' || (c.when === 'tag' && !h.night) || (c.when === 'nacht' && h.night) || (c.when === 'daemmer' && h.dusk) || (c.when === 'regen' && h.rain);
/** Who can turn up here, with weights. */
export function pool(s: Pick<Spot, 'region' | 'kind' | 'depth'>, h: Hour, k: Pick<Kit, 'luck' | 'lure'>, wanted: string[] = []) {
  // The star deep never sees the sun, so every hour counts as night there.
  return ofRegion(s.region).filter((c) => c.rarity < 4 && awake(c, h) && c.depth[0] <= s.depth - 1)
    .map((c) => ({ c, w: [0, 1, 0.5, 0.13][c.rarity] * (c.rarity > 1 ? 1 + k.luck / 100 : 1) * (s.kind === 'blasen' && c.rarity > 1 ? 2.4 : 1) * (c.likes === k.lure ? 1.7 : 1) * (wanted.includes(c.id) ? 2.6 : 1) }));
}

export class Deep {
  phase: 'cast' | 'sink' | 'fight' | 'leap' | 'up' | 'done' = 'cast'; t = 0; time = 0;
  hook = { x: CAST_X, y: -14, vx: 0, vy: 0 };
  fish: Fish[] = []; pearls: Pearl[] = []; jellies: Jelly[] = []; chest: { x: number; y: number; taken: boolean } | null = null;
  fight: Fight | null = null; on: Fish | null = null; result: Catch | null = null; gotChest = false;
  events: DeepEvent[] = [];
  readonly floor: number; readonly reach: number;
  private rng: Rng; private nextId = 1; private refill = 0; private grace = 0; private speed = 0; private touched = false;

  constructor(readonly spot: Spot, private kit: Kit, private hour: Hour, private wanted: string[] = []) {
    this.rng = new Rng(spot.seed); this.floor = spot.depth * PPM; this.reach = Math.min(kit.line * PPM, this.floor - 5);
    const n = spot.kind === 'waechter' ? 4 : Math.min(19, 5 + Math.floor(this.floor / 62));
    for (let i = 0; i < n; i++) this.spawn();
    if (spot.kind === 'waechter') this.add(creature(GUARDIANS[spot.region]), 0, Math.min(this.floor - 30, creature(GUARDIANS[spot.region]).depth[0] * PPM));
    if (spot.kind === 'glitzer') this.chest = { x: this.rng.range(-90, 90), y: this.floor - 6, taken: false };
    this.strew();
  }
  /** Pearls hang in the water on the way down and up; deep water also has stinging jellies. */
  private strew() {
    const { rng, floor } = this, w = REGIONS[this.spot.region].worth;
    this.pearls = Array.from({ length: 3 + Math.floor(floor / 90) }, () => ({ x: rng.range(-105, 105), y: rng.range(40, Math.max(60, this.reach - 14)), worth: Math.max(1, Math.round(w * rng.range(0.7, 1.6))), got: false }));
    this.jellies = this.spot.region === 'heimat' ? [] : Array.from({ length: Math.floor(floor / 190) }, (_, i) => ({ x: rng.range(-100, 100), y: lerp(70, floor * 0.8, (i + rng.next()) / Math.max(1, Math.floor(floor / 190))), seed: rng.next() * 9 }));
  }
  private add(c: Creature, x: number, y: number) {
    const { rng } = this, big = clamp((rng.next() + rng.next() + rng.next()) / 3 + (rng.chance(0.08) ? 0.3 : 0)), cm = Math.round(lerp(c.size[0], c.size[1], big));
    const f: Fish = { id: this.nextId++, c, cm, shiny: c.rarity < 4 && rng.chance(0.012 * (1 + this.kit.luck / 60)), x, y, vx: 0, vy: 0, dir: rng.chance(0.5) ? 1 : -1, mood: 'swim', t: rng.next() * 5, hx: x, hy: y, nibbles: 0, cool: 0, seed: rng.next() * 100, wiggle: 0 };
    this.fish.push(f); return f;
  }
  private spawn(edge = false) {
    const list = pool(this.spot, this.hour, this.kit, this.wanted); if (!list.length) return;
    // Two of a kind are enough while there is somebody else.
    const seen = (c: Creature) => this.fish.filter((f) => f.c === c).length, { c } = this.rng.weighted(list, (o) => o.w / (1 + seen(o.c) * 0.9)), r = this.rng;
    const lo = c.depth[0] * PPM, hi = Math.min(c.depth[1] * PPM, this.floor - 16), y = c.ground ? this.floor - 7 : r.range(Math.min(lo, hi), hi);
    this.add(c, edge ? r.pick([-1, 1]) * (HALF + 40) : r.range(-HALF + 10, HALF - 10), Math.max(26, y));
  }
  /** Lifts the bait without a catch. */
  reelIn() { if (this.phase === 'sink') { this.phase = 'up'; this.release(); } }
  private release() { for (const f of this.fish) if (f.mood === 'curious' || f.mood === 'nibble' || f.mood === 'bite') { f.mood = 'swim'; f.cool = 2; } }
  get biting() { return this.fish.find((f) => f.mood === 'bite') ?? null; }

  /** A tap, a press or lifting the thumb: whatever comes first after the "!". */
  strike() {
    const f = this.biting;
    if (this.phase !== 'sink' || !f) return false;
    const quick = f.t < 0.34;
    this.events.push({ t: 'set', quick }); this.hookUp(f, quick); return true;
  }
  private hookUp(f: Fish, quick: boolean) {
    f.mood = 'hooked'; this.on = f; this.phase = 'fight'; this.t = 0; this.grace = 0.55;
    this.fight = new Fight(f.c, f.cm, { rod: this.kit.rod * (f.c.rarity === 4 ? 1 + 0.16 * Math.min(8, this.kit.tries ?? 0) : 1), reel: this.kit.reel }, this.hook.x, this.hook.y, this.rng);
    if (quick) this.fight.stamina *= 0.8;
    for (const o of this.fish) if (o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 90) { o.mood = 'flee'; o.t = 0; }
    this.events.push({ t: 'hook', fish: f });
  }

  step(dt: number, stick: { x: number; y: number }, held: boolean) {
    this.t += dt; this.time += dt;
    const { hook } = this;
    if (this.phase === 'cast') {
      // Swing out in an arc, then plop.
      const k = clamp(this.t / 0.75);
      hook.x = lerp(4, CAST_X, k); hook.y = -22 - Math.sin(k * Math.PI) * 26 + k * 24;
      if (k >= 1) { this.phase = 'sink'; this.t = 0; hook.y = 3; hook.vy = 60; this.events.push({ t: 'splash' }); }
    } else if (this.phase === 'sink') this.sink(dt, stick, held);
    else if (this.phase === 'fight') this.pull(dt, stick, held);
    else if (this.phase === 'up') { hook.vy = -260 - this.t * 300; hook.y += hook.vy * dt; hook.x = damp(hook.x, CAST_X, 3, dt); if (hook.y <= 0) { this.phase = 'done'; this.events.push({ t: 'end' }); } }
    for (const f of this.fish) this.swim(f, dt);
    this.fish = this.fish.filter((f) => f.mood !== 'gone');
    for (const j of this.jellies) { j.y += Math.sin(this.time * 0.8 + j.seed) * 5 * dt; j.x += Math.cos(this.time * 0.4 + j.seed * 2) * 6 * dt; }
    if (this.phase === 'sink' && this.spot.charge > 0 && this.spot.kind !== 'waechter' && this.fish.length < 6 && (this.refill -= dt) < 0) { this.refill = 2.4; this.spawn(true); }
  }

  private sink(dt: number, stick: { x: number; y: number }, held: boolean) {
    const { hook, kit } = this, v = 40 + kit.reel * 0.72;
    if (held || stick.x || stick.y) this.touched = true;
    // Without a thumb the bait sinks by itself, but only until somebody has taken over once.
    const vx = stick.x * v * 0.9, vy = stick.y * v + (stick.x || stick.y ? 0 : this.touched ? 5 : 34);
    hook.vx = damp(hook.vx, vx, 9, dt); hook.vy = damp(hook.vy, vy, 9, dt);
    hook.x = clamp(hook.x + hook.vx * dt, -HALF + 14, HALF - 14);
    const y = hook.y + hook.vy * dt;
    if (y > this.reach && hook.vy > 20) { this.events.push({ t: 'floor' }); hook.vy = 0; }
    hook.y = clamp(y, 4, this.reach);
    this.speed = damp(this.speed, Math.hypot(hook.vx, hook.vy), 8, dt);
    for (const p of this.pearls) if (!p.got && Math.hypot(p.x - hook.x, p.y - hook.y) < 12) { p.got = true; this.events.push({ t: 'pearl', worth: p.worth, x: p.x, y: p.y }); }
    if (this.chest && !this.chest.taken && Math.hypot(this.chest.x - hook.x, this.chest.y - hook.y) < 15) {
      this.chest.taken = true; this.phase = 'fight'; this.t = 0; this.grace = 0.4; this.release();
      this.fight = new Fight(null, 0, { rod: kit.rod, reel: kit.reel }, hook.x, hook.y, this.rng); this.events.push({ t: 'grab' });
    }
  }

  private pull(dt: number, stick: { x: number; y: number }, held: boolean) {
    const f = this.fight!, { hook } = this;
    this.grace -= dt;
    f.step(dt, held || this.grace > 0, stick.x);
    for (const e of f.events) this.events.push(e); f.events = [];
    hook.vx = (f.x - hook.x) / dt; hook.vy = (f.y - hook.y) / dt; hook.x = f.x; hook.y = f.y;
    for (const p of this.pearls) if (!p.got && Math.hypot(p.x - hook.x, p.y - hook.y) < 17) { p.got = true; this.events.push({ t: 'pearl', worth: p.worth, x: p.x, y: p.y }); }
    for (let i = this.jellies.length - 1; i >= 0; i--) { const j = this.jellies[i]; if (Math.hypot(j.x - hook.x, j.y - hook.y) < 15) { this.jellies.splice(i, 1); f.zap(); } }
    if (!f.end) return;
    if (f.end === 'landed') {
      this.phase = 'leap'; this.t = 0;
      if (this.on) { this.result = { id: this.on.c.id, cm: this.on.cm, shiny: this.on.shiny, perfect: f.perfect }; this.on.mood = 'gone'; this.spot.charge--; } else this.gotChest = true;
      this.events.push({ t: 'landed', catch: this.result, chest: this.gotChest });
    } else {
      if (this.on) { this.on.mood = 'flee'; this.on.t = 0; this.on.cool = 9; }
      this.on = null; this.fight = null; this.phase = 'up'; this.events.push({ t: 'lost', how: f.end });
    }
  }

  /** Same place, next cast. */
  again() {
    this.phase = 'cast'; this.t = 0; this.fight = null; this.on = null; this.result = null; this.gotChest = false; this.touched = false; this.hook = { x: CAST_X, y: -14, vx: 0, vy: 0 };
    if (this.pearls.every((p) => p.got)) this.strew();
    if (this.chest?.taken) this.chest = null;
    while (this.spot.charge > 0 && this.fish.length < 5) this.spawn();
  }
  /** The bait or the rod changed between two casts. */
  refit(kit: Kit) { this.kit = kit; }

  private swim(f: Fish, dt: number) {
    f.t += dt; f.cool = Math.max(0, f.cool - dt);
    const { hook, rng } = this, half = bodyPx(f.c) / 2, giant = f.c.rarity === 4;
    if (f.mood === 'hooked') { const ang = this.fight ? (this.fight.phase === 'rush' ? 1 : 0.35) : 0; f.x = hook.x; f.y = hook.y + half * 0.7; f.wiggle += dt * (4 + ang * 14); if (this.fight && this.fight.phase !== 'calm' && this.fight.dir) f.dir = this.fight.dir; return; }
    // Everything about the bait is measured from the mouth.
    const mx = f.x + f.dir * half * 0.85, dx = hook.x - mx, dy = hook.y - f.y, d = Math.hypot(dx, dy), live = this.phase === 'sink' && !this.biting && f.cool <= 0;
    let vx = 0, vy = 0, rate = 2.4;
    if (f.mood === 'flee') {
      vx = f.dir * 150; vy = -10; rate = 6;
      if (f.t < 0.05) { f.dir = f.x < hook.x ? -1 : 1; this.events.push({ t: 'flee', fish: f }); }
      if (Math.abs(f.x) > HALF + 50) { if (giant) { f.x = 0; f.y = f.hy; f.mood = 'swim'; f.cool = 4; f.vx = 0; } else f.mood = 'gone'; }
    } else if (f.mood === 'swim') {
      const slow = f.c.temper === 'traege' ? 0.35 : f.c.temper === 'gierig' ? 1.5 : 1, away = f.hx - f.x;
      if (Math.abs(away) < 6 || f.t > 7) { f.hx = clamp(f.x + rng.range(-90, 90), -HALF + 12, HALF - 12); f.t = 0; if (!f.c.ground) f.hy = clamp(f.hy + rng.range(-14, 14), Math.max(24, f.c.depth[0] * PPM - 8), Math.min(f.c.depth[1] * PPM, this.floor - 14)); }
      vx = Math.sign(away) * 20 * slow; vy = clamp((f.hy - f.y) * 0.8 + Math.sin(this.time * 1.3 + f.seed) * 4, -14, 14) * (f.c.ground ? 0.2 : 1);
      if (Math.abs(vx) > 4) f.dir = vx > 0 ? 1 : -1;
      // Big ones also notice what lands on their back.
      if (live && this.tempted(f, giant ? Math.min(d, Math.hypot(hook.x - f.x, dy)) : d)) { f.mood = 'curious'; f.t = 0; f.nibbles = this.patience(f); this.events.push({ t: 'notice', fish: f }); }
      else if (live && f.c.temper === 'scheu' && this.speed > 62 && d < 46) { f.mood = 'flee'; f.t = 0; }
    } else if (f.mood === 'curious') {
      const want = giant ? 40 : f.c.temper === 'gierig' ? 118 : f.c.temper === 'traege' ? 16 : f.c.temper === 'scheu' ? 32 : 48;
      // By the middle of the body, not by the mouth: otherwise big ones keep turning on the spot.
      if (Math.abs(hook.x - f.x) > half * 0.6) f.dir = hook.x > f.x ? 1 : -1;
      const tx = hook.x - f.dir * half * 0.85 - f.x, l = Math.hypot(tx, dy) || 1;
      vx = (tx / l) * Math.min(want, l * 6); vy = (dy / l) * Math.min(want * 0.9, l * 6) * (f.c.ground ? 0.15 : 1); rate = 4;
      if (!live || d > (giant ? 220 : 120) || f.t > (giant ? 18 : 9)) { f.mood = 'swim'; f.cool = 1.5; f.t = 0; }
      else if (f.c.temper === 'scheu' && this.speed > 58) { f.mood = 'flee'; f.t = 0; }
      else if (d < (f.c.ground ? 15 : 8) && !this.fish.some((o) => o !== f && o.mood === 'nibble')) { f.mood = 'nibble'; f.t = 0; }
    } else if (f.mood === 'nibble') {
      // Tug, let go, think about it.
      const k = f.t / 0.42; vx = (hook.x - f.dir * half * 0.85 - f.x) * 9 - f.dir * Math.sin(k * Math.PI) * 24; vy = (hook.y - f.y) * 9 * (f.c.ground ? 0.2 : 1); rate = 12;
      if (d > 24) { f.mood = f.c.temper === 'scheu' ? 'flee' : 'curious'; f.t = 0; }
      else if (k >= 1) {
        f.t = 0;
        if (f.nibbles-- <= 0) f.mood = 'bite'; this.events.push({ t: 'nibble' });
        if ((f.mood as Mood) === 'bite') this.yieldTo(f);
      }
    } else if (f.mood === 'bite') {
      hook.y = Math.min(this.floor - 4, hook.y + 26 * dt); vx = (hook.x - f.dir * half * 0.85 - f.x) * 14; vy = (hook.y - f.y) * 14; rate = 16;
      if (f.t > this.window(f)) { f.mood = giant ? 'swim' : 'flee'; f.cool = giant ? 2 : 6; f.t = 0; this.events.push({ t: 'miss', fish: f }); }
    }
    f.vx = damp(f.vx, vx, rate, dt); f.vy = damp(f.vy, vy, rate, dt);
    f.x += f.vx * dt; f.y = Math.min(this.floor - 5, f.y + f.vy * dt); f.wiggle += dt * (2 + Math.hypot(f.vx, f.vy) * 0.09);
  }
  private yieldTo(f: Fish) { for (const o of this.fish) if (o !== f && (o.mood === 'curious' || o.mood === 'nibble')) { o.mood = 'swim'; o.cool = 1; } this.events.push({ t: 'bite' }); }
  private loves(f: Fish) { return f.c.rarity === 4 || f.c.likes === this.kit.lure; }
  /** Seconds to react to the "!". */
  window(f: Fish) { return (f.c.temper === 'gierig' ? 0.62 : 0.95) + (this.loves(f) ? 0.3 : 0) + (f.c.rarity === 4 ? 0.4 : 0); }
  private patience(f: Fish) { return f.c.temper === 'gierig' ? 0 : f.c.temper === 'traege' ? 1 : this.loves(f) ? this.rng.int(0, 1) : this.rng.int(1, 2); }
  private tempted(f: Fish, d: number) {
    // Nobody snatches the bait from under a guardian's nose.
    if (f.c.rarity < 4 && this.fish.some((o) => o.c.rarity === 4)) return false;
    const r = { neugierig: 58, scheu: 52, traege: 24, gierig: 82, verspielt: 60 }[f.c.temper] * (this.loves(f) ? 1.6 : f.c.rarity === 3 ? 0.75 : 1) + (f.c.rarity === 4 ? 40 : 0);
    if (d > r) return false;
    if (f.c.temper === 'scheu') return this.speed < 30;
    if (f.c.temper === 'verspielt') return this.speed > 34;
    return true;
  }
}
export const isTrophy = (c: Creature, cm: number) => c.rarity === 4 || bigness(c, cm) >= TROPHY;
