import { TAU, clamp, ease, lerp } from '@kit/math';
import { Atlas, Renderer, rgb, type Rgb, type FloatingStick } from '@kit';
import { STAGES, TOP_LEVEL, type FoeId, type StageId } from '../sim/data';
import { CELL, propAt } from '../sim/terrain';
import type { Body, Foe, SimEvent, World } from '../sim/world';
import { makeGround } from './ground';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; size: number; color: Rgb; add: boolean }
interface Label { x: number; y: number; text: string; age: number; color: Rgb; scale: number }
interface Wave { x: number; y: number; r: number; age: number; life: number; color: Rgb; flat: number }
interface Sleeper { x: number; y: number; sheet: string; heading: number; age: number; big: number }

const MOOD: Record<StageId, { ambient: Rgb; haze: Rgb; weather: 'fireflies' | 'mist' | 'snow'; lamp: Rgb }> = {
  garten: { ambient: [0.62, 0.64, 1], haze: [0.07, 0.045, 0.02], weather: 'fireflies', lamp: rgb('#ffcf8a') },
  moor: { ambient: [0.6, 0.74, 0.88], haze: [0.045, 0.055, 0.04], weather: 'mist', lamp: rgb('#ffd38a') },
  gipfel: { ambient: [0.5, 0.56, 0.92], haze: [0.05, 0.04, 0.04], weather: 'snow', lamp: rgb('#ffc890') },
};
const C = {
  gold: rgb('#ffd76e'), cream: rgb('#fff3d6'), white: rgb('#ffffff'), red: rgb('#ff6b81'), pink: rgb('#ff9bdc'), blue: rgb('#86d0ff'), green: rgb('#92f59b'), violet: rgb('#c58cf0'), ink: rgb('#1a1230'), bubble: rgb('#bfe8ff'), danger: rgb('#ff5a7a'), mint: rgb('#a9f5dd'), spore: rgb('#c48af0'),
};
const TIERS = [C.blue, C.green, C.pink];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Draws a World and turns its events into sparkle. Holds nothing the rules depend on. */
export class View {
  bits: Bit[] = []; labels: Label[] = []; waves: Wave[] = []; sleepers: Sleeper[] = []; bolts: { pts: number[]; age: number }[] = [];
  time = 0; shake = 0; flash = 0; camX = 0; camY = 0;
  /** Seconds the rules should stand still, for weight on big moments. */
  freeze = 0;
  private stage: StageId | null = null;
  private heroClock = 0;
  private glow = 1;

  constructor(readonly r: Renderer) {}

  reset(w: World) {
    this.bits = []; this.labels = []; this.waves = []; this.sleepers = []; this.bolts = []; this.shake = this.flash = this.freeze = 0;
    this.camX = w.hero.x; this.camY = w.hero.y;
    if (this.stage !== w.setup.stage) { this.stage = w.setup.stage; this.r.setGround(makeGround(this.stage)); }
  }

  burst(x: number, y: number, n: number, color: Rgb, speed = 60, size = 2, life = 0.5, g = 0) {
    for (let i = 0; i < n && this.bits.length < 520; i++) { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.75); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.85, g, age: 0, life: life * (0.6 + Math.random() * 0.6), size: Math.random() < 0.4 ? size + 1 : size, color, add: true }); }
  }
  private wave(x: number, y: number, r: number, color: Rgb, life = 0.35, flat = 0.8) { this.waves.push({ x, y, r, age: 0, life, color, flat }); }

  on(e: SimEvent, w: World) {
    switch (e.t) {
      case 'hit':
        if (this.labels.length < 28) this.labels.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - (e.big ? 48 : 20), text: String(e.dmg), age: 0, color: e.crit ? C.gold : C.cream, scale: 1 });
        if (Math.random() < 0.5) this.burst(e.x, e.y - 8, 2, C.cream, 50, 1, 0.25);
        break;
      case 'sleep': {
        const f = e.foe;
        if (this.sleepers.length < 40) this.sleepers.push({ x: e.x, y: e.y, sheet: f, heading: Math.random() * TAU, age: 0, big: e.elite ? 1.5 : 1 });
        this.burst(e.x, e.y - 8, e.elite ? 30 : 5, e.elite ? C.gold : C.violet, e.elite ? 120 : 55, 2, 0.45);
        break;
      }
      case 'boom': {
        const c = { stern: C.gold, blase: C.bubble, pilz: C.spore, warnung: C.danger, licht: C.cream, laterne: C.gold }[e.kind];
        this.wave(e.x, e.y, e.r, c, 0.3); this.burst(e.x, e.y, e.kind === 'blase' ? 7 : 10, c, e.r * 3, 2, 0.4);
        if (e.kind === 'warnung') this.shake = Math.max(this.shake, 2);
        break;
      }
      case 'bolt': this.bolts.push({ pts: e.pts, age: 0 }); break;
      case 'ouch': this.shake = 4; this.flash = 0.3; this.freeze = 0.045; this.burst(w.hero.x, w.hero.y - 10, 8, C.red, 80); this.labels.push({ x: w.hero.x, y: w.hero.y - 34, text: `-${e.dmg}`, age: 0, color: C.red, scale: 1 }); break;
      case 'pick': this.burst(w.hero.x, w.hero.y - 8, e.kind === 'funkel' ? 2 : 8, e.kind === 'herz' ? C.red : e.kind === 'staub' ? C.gold : TIERS[e.tier - 1], 45, 1, 0.35); break;
      case 'lantern': this.freeze = 0.08; this.shake = 3; this.wave(e.x, e.y, 110, C.gold, 0.7); this.wave(e.x, e.y, 70, C.cream, 0.5); this.burst(e.x + 9, e.y - 28, 46, C.gold, 130, 2, 0.9); break;
      case 'nova': this.freeze = 0.07; this.shake = 5; this.glow = 3.2; for (const k of [0.5, 0.8, 1]) this.wave(w.hero.x, w.hero.y, 135 * w.stats.area * k, k === 1 ? C.gold : C.cream, 0.45 + k * 0.2); this.burst(w.hero.x, w.hero.y - 8, 60, C.cream, 210, 2, 0.7); break;
      case 'revive': this.glow = 3; this.wave(w.hero.x, w.hero.y, 150, C.gold, 0.8); this.burst(w.hero.x, w.hero.y - 8, 60, C.gold, 180, 2, 0.9); break;
      case 'level': this.wave(w.hero.x, w.hero.y, 46, C.blue, 0.5); this.burst(w.hero.x, w.hero.y - 10, 22, C.blue, 90, 2, 0.7); break;
      case 'boss': this.shake = 6; break;
      case 'land': this.shake = 7; this.wave(e.x, e.y, 60, C.mint, 0.45); this.burst(e.x, e.y, 24, C.mint, 120, 2, 0.5); break;
      case 'bossdown': this.freeze = 0.22; this.shake = 9; this.glow = 3; for (const k of [60, 110, 170]) this.wave(e.x, e.y, k, C.gold, 0.5 + k / 200); this.burst(e.x, e.y - 20, 110, C.gold, 190, 3, 1.4); this.burst(e.x, e.y - 20, 60, C.pink, 150, 2, 1.6); break;
    }
  }

  /** `a` is the way between the last two rule steps, `dt` the real frame time. */
  draw(w: World, a: number, dt: number, o: { stick?: FloatingStick | null; hud: boolean; /** Title: the big portrait stands in for the hero, this far above the middle. */ lift?: number }) {
    const { r } = this, at = r.atlas, h = w.hero, mood = MOOD[w.setup.stage], t = (this.time += dt);
    const X = (b: Body) => lerp(b.px, b.x, a), Y = (b: Body) => lerp(b.py, b.y, a);
    const hx = X(h), hy = Y(h);
    this.camX = hx; this.camY = hy;
    this.shake = Math.max(0, this.shake - dt * 14); this.flash = Math.max(0, this.flash - dt); this.glow += (1 - this.glow) * Math.min(1, dt * 3.5);
    const sh = calm.matches ? 0 : this.shake, cx = this.camX - r.width / 2 + Math.sin(t * 71) * sh * 0.6, cy = this.camY - 8 - r.height / 2 + (o.lift ?? 0) + Math.cos(t * 83) * sh * 0.6;
    r.begin(cx, cy); r.ground();

    /* flat on the ground */
    for (const l of w.lanterns) if (!l.lit) {
      r.ring(l.x, l.y, 36, 27, C.gold, 0.16 + 0.12 * Math.sin(t * 3), 1);
      if (l.progress > 0) r.disc(l.x, l.y, 36 * l.progress, 27 * l.progress, C.gold, 0.24);
    } else r.ring(l.x, l.y, 78, 60, C.gold, 0.14, 1);
    for (const z of w.zones) this.zone(z, t);
    const shadow = (x: number, y: number, s: number, k = 0.32) => r.disc(x, y, s, s * 0.45, C.ink, k);
    const schein = w.weapons.find((x) => x.id === 'schein');
    if (schein) { const R = 38 * w.weaponStats(schein).area, p = 1 + Math.sin(t * 4) * 0.02; r.disc(hx, hy, R * p, R * p, C.gold, schein.level > TOP_LEVEL ? 0.2 : 0.11); r.ring(hx, hy, R * p, R * p, C.gold, 0.4, 1); }

    /* everything that stands, sorted by its feet */
    const list: { y: number; d: () => void }[] = [];
    const x0 = Math.floor((r.camX - 50) / CELL), x1 = Math.floor((r.camX + r.width + 50) / CELL), y0 = Math.floor((r.camY - 20) / CELL), y1 = Math.floor((r.camY + r.height + 90) / CELL);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const p = propAt(w.setup.stage, w.seed, i, j);
      if (!p || w.lanterns.some((l) => Math.abs(l.x - p.x) < 30 && Math.abs(l.y - p.y) < 26)) continue;
      const tall = p.sheet.includes('baum') || p.sheet.includes('tanne');
      // Trees turn see-through when the hero walks behind them.
      const hides = tall && Math.abs(p.x - hx) < 26 && p.y > hy && p.y - hy < 62;
      if (p.solid || p.sheet.includes('busch')) shadow(p.x, p.y, tall ? 15 : 11, 0.28);
      list.push({ y: p.y, d: () => r.sprite(at.look(p.sheet, 'idle', 0).frame, p.x, p.y, { flip: p.flip, alpha: hides ? 0.45 : 1, rot: 0 }) });
      if (p.glow) r.light(p.x, p.y - 6, 34, w.setup.stage === 'gipfel' ? C.blue : C.mint, 0.6 + Math.sin(t * 2 + p.x) * 0.12, 0.5);
    }
    for (const l of w.lanterns) {
      shadow(l.x, l.y, 12);
      const f = at.look(l.lit ? 'laterne-an' : 'laterne-aus', 'idle', t + l.x).frame;
      list.push({ y: l.y, d: () => r.sprite(f, l.x, l.y) });
      if (l.lit) { r.light(l.x + 9, l.y - 22, 120 + Math.sin(t * 7 + l.x) * 3, mood.lamp, 1.05, 0.5); r.light(l.x, l.y, 92, C.gold, 0.35, 0.9); }
      else if (l.progress > 0) r.light(l.x + 9, l.y - 26, 20 + 60 * l.progress, C.gold, l.progress, 0.5);
    }
    for (const d of w.drops) {
      const x = X(d), y = Y(d), pop = d.age < 0.25 ? Math.sin((d.age / 0.25) * Math.PI) * 10 : 0;
      if (d.kind === 'truhe') { shadow(x, y, 10); list.push({ y, d: () => r.sprite(at.look('truhe', 'idle', 0).frame, x, y - Math.abs(Math.sin(t * 3)) * 3, { glow: 0.3 }) }); r.light(x, y - 6, 48, C.gold, 0.8 + Math.sin(t * 5) * 0.15); continue; }
      const sheet = d.kind === 'funkel' ? `funkel-${d.tier}` : d.kind;
      r.sprite(at.look(sheet, 'idle', t + (d.x * 13 + d.y * 7) * 0.01).frame, x, y - pop, { rot: 0 });
      if (d.kind !== 'funkel' || d.tier > 1) r.light(x, y - 4, 26, d.kind === 'herz' ? C.red : d.kind === 'magnet' ? C.red : d.kind === 'staub' ? C.gold : TIERS[d.tier - 1], 0.5);
    }
    for (const s of this.sleepers) {
      s.age += dt;
      const k = clamp(s.age / 0.45), look = at.look(s.sheet, 'move', 0, s.heading);
      list.push({ y: s.y, d: () => r.sprite(look.frame, s.x, s.y, { flip: look.flip, sx: s.big * (1 + k * 0.35), sy: s.big * (1 - k * 0.8), alpha: 1 - k ** 3, tint: C.cream, flash: 0.75 * (1 - k * 0.5) }) });
    }
    for (const f of w.foes) this.foe(f, X(f), Y(f), t, list, shadow);

    /* hero */
    this.heroClock = h.moving ? this.heroClock + dt * w.stats.speed : t;
    const look = at.look(w.setup.hero, h.moving ? 'run' : 'idle', this.heroClock, h.moving ? h.aim : Math.PI / 2 + Math.sin(h.aim) * 0.01);
    const down = w.phase === 'dead', blink = h.safe > 0 && h.hurt <= 0 && Math.sin(t * 38) > 0.2 && !down;
    if (o.lift === undefined) shadow(hx, hy, 9, 0.4);
    if (o.lift === undefined) list.push({ y: hy, d: () => r.sprite(look.frame, hx, hy, { flip: look.flip, alpha: blink ? 0.55 : 1, tint: h.hurt > 0 ? C.red : C.white, flash: h.hurt > 0 ? 0.65 : 0, rot: down ? 1.35 : 0 }) });
    const flick = 1 + Math.sin(t * 9) * 0.015 + Math.sin(t * 23) * 0.012, R = (112 + 16 * w.stats.area) * flick * (down ? 0.55 : 1);
    r.light(hx + Math.cos(h.aim) * 6, hy - 10, R * lerp(1, 1.25, clamp(this.glow - 1)), mood.lamp, 1.12 * this.glow, 0.42);
    r.light(hx, hy - 6, 44, C.cream, 0.32, 0.9);

    /* gifts in flight */
    for (const s of w.shots) {
      const x = X(s), y = Y(s);
      if (s.kind === 'wind') {
        const ang = Math.atan2(s.vy, s.vx), reach = s.r * (0.6 + s.age * 1.1), k = clamp(s.life / 0.25);
        list.push({ y: y + 8, d: () => { for (let i = -3; i <= 3; i++) { const u = (i / 3) * reach, bend = -((i / 3) ** 2) * reach * 0.6, wob = Math.sin(t * 30 + i) * 1.5; for (let q = 0; q < 3; q++) { const b = bend - q * 5 + wob; r.rect(x + Math.cos(ang) * b - Math.sin(ang) * u, y + Math.sin(ang) * b + Math.cos(ang) * u, 5 - q, 3 - q * 0.7, C.mint, (0.75 - q * 0.22) * k, ang + (i / 3) * 0.9 + Math.PI / 2); } } } });
        r.light(x, y, 34, C.mint, 0.45 * k); continue;
      }
      if (s.kind === 'blase') {
        const R0 = (s.mini ? 5 : 8) * (1 + Math.sin(s.age * 6) * 0.05) * Math.min(1, s.age * 6 + 0.3), hue = s.evo ? [C.pink, C.blue, C.green, C.gold][s.id % 4] : C.bubble;
        list.push({ y: y + 9, d: () => { r.disc(x, y, R0, R0, hue, 0.22); r.ring(x, y, R0, R0, hue, 0.95, 1); r.rect(x - R0 * 0.4, y - R0 * 0.45, 2, 2, C.white, 1); } });
        r.light(x, y, 26, hue, 0.4); continue;
      }
      const big = s.kind === 'ruebe' ? s.r / 8 : s.kind === 'funke' ? Math.max(1, s.r / 6.5) : 1, spr = at.look(s.kind, 'idle', s.age, s.kind === 'stachel' ? Math.atan2(s.vy, s.vx) : undefined);
      list.push({ y: y + 9, d: () => r.sprite(spr.frame, x, y, { sx: big, sy: big, tint: s.evo && s.kind === 'ruebe' ? C.gold : C.white, glow: 0.5 }) });
      if (s.kind !== 'stachel' || s.id % 3 === 0) r.light(x, y, s.kind === 'funke' ? 32 : 24, C.gold, 0.5);
      if (s.kind === 'funke' && Math.random() < dt * 26) this.bits.push({ x, y, vx: 0, vy: 0, g: 12, age: 0, life: 0.35, size: 2, color: C.gold, add: true });
    }
    for (const g of w.weapons) if (g.id === 'gluehwurm') for (const [i, p] of w.orbit(g).entries()) {
      const x = p.x - h.x + hx, y = p.y - h.y + hy;
      list.push({ y: y + 8, d: () => r.sprite(at.look('gluehwurm', 'idle', t + i * 0.1).frame, x, y, { flip: Math.cos(g.spin + i) > 0 }) });
      r.light(x, y, 28, C.green, 0.45);
    }
    for (const [i, c] of w.clouds.entries()) { const x = X(c), y = Y(c); shadow(x, y + 28, 9, 0.2); list.push({ y: y + 40, d: () => r.sprite(at.look('wolke', 'idle', t + i).frame, x, y + Math.sin(t * 2 + i) * 2) }); }
    list.sort((p, q) => p.y - q.y);
    for (const d of list) d.d();

    for (const s of w.foeShots) { const x = X(s), y = Y(s); r.disc(x, y, 7, 7, C.danger, 0.3); r.sprite(at.look('feindkugel', 'idle', t + s.vx).frame, x, y); r.light(x, y, 22, C.danger, 0.55); }
    this.weather(mood.weather, t, dt);
    this.effects(dt, t);

    r.onTop(() => {
      for (const l of this.labels) { l.age += dt; const k = l.age / 0.65; r.text(l.text, l.x, l.y - ease.out(clamp(k)) * 13, { color: l.color, alpha: k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, scale: l.scale }); }
      for (const s of this.sleepers) if (s.age > 0.08) { const k = s.age / 0.9; r.text(k > 0.5 ? 'Z' : 'z', s.x + 6 + Math.sin(s.age * 7) * 3, s.y - 20 - k * 20, { color: C.blue, alpha: 1 - k }); }
      if (o.hud) this.hud(w, hx, hy, t, o.stick ?? null);
      if (this.flash > 0) r.rectAt(0, 0, r.width, r.height, C.danger, this.flash * 0.6);
    });
    this.labels = this.labels.filter((l) => l.age < 0.65); this.sleepers = this.sleepers.filter((s) => s.age < 0.9);
    const danger = clamp(1 - h.hp / h.maxHp / 0.3), pulse = o.hud && !down ? danger * (0.5 + 0.5 * Math.sin(t * 6)) : 0;
    r.end({ ambient: [mood.ambient[0] + pulse * 0.16, mood.ambient[1], mood.ambient[2]], haze: mood.haze, vignette: 0.32 });
  }

  private foe(f: Foe, x: number, y: number, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, at = r.atlas, boss = f.def.brain === 'boss', big = f.elite ? 1.5 : 1;
    const cast = boss && f.mode !== 0 && f.z === 0 && !(f.mode === 2 && f.count % 2 === 1), look = at.look(f.def.sheet, cast ? 'cast' : 'move', f.stun > 0 ? 0 : f.age * (f.mode === 2 && !boss ? 2.4 : 1), f.heading);
    const windup = !boss && f.mode === 1 ? Math.sin(t * 60) * 1.4 : 0;
    shadow(x, y, f.def.r * big * (1 - f.z / 200), f.ghost > 0 ? 0.12 : 0.34);
    list.push({ y, d: () => {
      r.sprite(look.frame, x + windup, y - f.z, { flip: look.flip, sx: big, sy: big, alpha: f.ghost > 0 ? 0.35 : 1, tint: f.hurt > 0 ? C.white : f.stun > 0.05 ? C.bubble : C.white, flash: f.hurt > 0 ? (boss ? 0.16 : f.elite ? 0.35 : 0.85) : f.stun > 0.05 ? 0.22 : 0 });
      if (f.elite || (boss && f.hp < f.maxHp)) { const w = boss ? 44 : 24, Y = y + 5; r.rect(x, Y, w + 2, 4, C.ink, 1); const k = clamp(f.hp / f.maxHp); r.rect(x - (w * (1 - k)) / 2, Y, w * k, 2, C.red, 1); }
      if (!boss && f.mode === 1) r.text('!', x, y - 34, { color: C.danger });
    } });
    if (f.elite) { r.light(x, y - 8, 50, C.violet, 0.8); if (Math.random() < 0.12) this.bits.push({ x: x + (Math.random() - 0.5) * 24, y: y - 4, vx: 0, vy: -22, g: 0, age: 0, life: 0.7, size: 2, color: C.violet, add: true }); }
    if (boss) r.light(x, y - 24, 95, { mottenkoenigin: C.violet, moorkoenig: C.mint, nachtbaer: C.blue }[f.kind as 'nachtbaer'], 0.7, 0.6);
    if (f.kind === 'irrlicht') r.light(x, y - 10, 30, C.mint, 0.6); else if (f.kind === 'zapfen') r.light(x, y - 10, 24, C.blue, 0.4);
  }

  private zone(z: World['zones'][number], t: number) {
    const { r } = this, k = clamp(z.age / z.life);
    if (z.kind === 'stern') {
      if (z.age < 0) return;
      r.ring(z.x, z.y, z.r, z.r * 0.8, C.gold, 0.35, 1);
      const y = z.y - (1 - k) * 130, x = z.x - (1 - k) * 46;
      r.onTop(() => r.sprite(r.atlas.look('stern', 'idle', t).frame, x, y, { sx: z.evo ? 1.5 : 1, sy: z.evo ? 1.5 : 1 }));
      r.light(x, y, 40, C.gold, 0.8);
      this.bits.push({ x, y, vx: 0, vy: 0, g: 0, age: 0, life: 0.25, size: 2, color: C.gold, add: true });
    } else if (z.kind === 'warnung') {
      r.disc(z.x, z.y, z.r, z.r, C.danger, 0.16); r.disc(z.x, z.y, z.r * k, z.r * k, C.danger, 0.28); r.ring(z.x, z.y, z.r, z.r, C.danger, 0.95, 1); r.light(z.x, z.y, z.r * 1.3, C.danger, 0.35, 0.8);
    } else if (z.kind === 'strich') {
      const dx = z.x2! - z.x, dy = z.y2! - z.y; r.rect((z.x + z.x2!) / 2, (z.y + z.y2!) / 2, Math.hypot(dx, dy), z.r * 2, C.danger, 0.14 + 0.2 * k, Math.atan2(dy, dx));
    } else if (z.kind === 'pilz') { r.sprite(r.atlas.look('sporenpilz', 'idle', z.age).frame, z.x, z.y, { alpha: z.life - z.age < 1 ? 0.6 : 1 }); r.light(z.x, z.y - 5, 24, C.spore, 0.5); }
    else {
      const c = z.kind === 'glut' ? C.gold : z.foe ? C.danger : C.spore, fade = clamp((1 - k) * 3);
      r.disc(z.x, z.y, z.r, z.r * 0.85, c, 0.17 * fade); r.light(z.x, z.y, z.r * 1.5, c, 0.4 * fade, 0.8);
      if (Math.random() < 0.35) this.bits.push({ x: z.x + (Math.random() - 0.5) * z.r * 1.5, y: z.y + (Math.random() - 0.5) * z.r * 1.2, vx: 0, vy: -14, g: 0, age: 0, life: 0.6, size: 2, color: c, add: true });
    }
  }

  private effects(dt: number, t: number) {
    const { r } = this;
    for (const b of this.bits) { b.age += dt; const d = Math.exp(-3 * dt); b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life, s = Math.max(1, Math.round(b.size * k)); r.onTop(() => r.rect(b.x, b.y, s, s, b.color, Math.min(1, k * 1.6))); }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const w of this.waves) { w.age += dt; const k = clamp(w.age / w.life), R = w.r * ease.out(k); r.onTop(() => r.ring(w.x, w.y, R, R * w.flat, w.color, 1 - k, 3 * (1 - k) + 1)); r.light(w.x, w.y, R * 1.25, w.color, 0.9 * (1 - k), 0.7); }
    this.waves = this.waves.filter((w) => w.age < w.life);
    for (const b of this.bolts) {
      b.age += dt;
      const k = 1 - b.age / 0.2;
      for (let i = 0; i + 3 < b.pts.length; i += 2) {
        const [ax, ay, bx, by] = [b.pts[i], b.pts[i + 1], b.pts[i + 2], b.pts[i + 3]], n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 8));
        let px = ax, py = ay;
        r.onTop(() => { for (let j = 1; j <= n; j++) { const q = j / n, jag = j === n ? 0 : Math.sin(j * 12.9 + i * 7 + Math.floor(t * 30) * 4.1) * 4, x = lerp(ax, bx, q) + jag, y = lerp(ay, by, q) + jag * 0.6, a = Math.atan2(y - py, x - px), l = Math.hypot(x - px, y - py) + 1; r.rect((x + px) / 2, (y + py) / 2, l, 3, C.gold, k * 0.7, a); r.rect((x + px) / 2, (y + py) / 2, l, 1, C.white, k, a); px = x; py = y; } });
        r.light(bx, by, 44, C.blue, k);
      }
    }
    this.bolts = this.bolts.filter((b) => b.age < 0.2);
  }

  private weather(kind: 'fireflies' | 'mist' | 'snow', t: number, _dt: number) {
    const { r } = this, W = r.width + 40, H = r.height + 40, wrap = (v: number, m: number) => ((v % m) + m) % m;
    if (kind === 'fireflies') for (let i = 0; i < 9; i++) {
      const x = wrap(i * 97 + Math.sin(t * 0.4 + i) * 40 - r.camX, W) - 20 + r.camX, y = wrap(i * 151 + Math.cos(t * 0.33 + i * 2) * 40 - r.camY, H) - 20 + r.camY, k = Math.max(0, Math.sin(t * 1.6 + i * 1.7));
      if (k > 0.05) { r.onTop(() => r.rect(x, y, 1, 1, C.gold, k)); r.light(x, y, 18, C.gold, 0.4 * k); }
    } else if (kind === 'snow') r.onTop(() => { for (let i = 0; i < 46; i++) { const z = 0.6 + (i % 5) * 0.16, x = wrap(i * 53 + Math.sin(t * 0.8 + i) * 14 + t * 9 - r.camX * z, W) - 20, y = wrap(i * 89 + t * (18 + (i % 4) * 9) - r.camY * z, H) - 20; r.rectAt(Math.round(x), Math.round(y), i % 5 === 4 ? 2 : 1, i % 5 === 4 ? 2 : 1, C.white, 0.35 + (i % 5) * 0.12); } });
    else r.onTop(() => { for (let i = 0; i < 9; i++) { const x = wrap(i * 131 + t * (5 + i) - r.camX * 1.1, W + 160) - 100, y = wrap(i * 83 - r.camY * 1.1, H + 40) - 30, w = 60 + (i % 3) * 26; for (let q = 0; q < 3; q++) r.rectAt(Math.round(x + q * 7), Math.round(y + q * 4), w - q * 18, 4, C.mint, 0.035); } });
  }

  private hud(w: World, hx: number, hy: number, t: number, stick: FloatingStick | null) {
    const { r } = this, h = w.hero;
    if (h.hp < h.maxHp && w.phase !== 'dead') { r.rect(hx, hy + 7, 24, 4, C.ink, 0.9); const k = clamp(h.hp / h.maxHp); r.rect(hx - 11 * (1 - k), hy + 7, 22 * k, 2, k < 0.3 ? C.red : C.green, 1); }
    // Arrow at the rim of the screen towards the closest dark lantern, or the boss.
    const boss = w.boss, goal = boss ?? w.lanterns.filter((l) => !l.lit).sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0];
    if (goal) {
      const sx = goal.x - r.camX, sy = goal.y - r.camY - (boss ? 20 : 26), inset = 16, top = 62, bottom = 30;
      if (sx < 0 || sy < top - 20 || sx > r.width || sy > r.height) {
        const mx = r.width / 2, my = r.height / 2, dx = sx - mx, dy = sy - my, k = Math.min((mx - inset) / Math.abs(dx || 1e-6), (dy < 0 ? my - top : my - bottom) / Math.abs(dy || 1e-6)), x = mx + dx * k, y = my + dy * k, a = Math.atan2(dy, dx), c = boss ? C.danger : C.gold, b = Math.sin(t * 5) * 1.5;
        for (let i = 0; i < 5; i++) r.rect(r.camX + x + Math.cos(a) * (b - i * 2 + 4), r.camY + y + Math.sin(a) * (b - i * 2 + 4), 2, 2 + i * 2.4, c, 1, a);
        if (!boss) r.text(`${Math.round(Math.hypot(goal.x - h.x, goal.y - h.y) / 16)}m`, r.camX + clamp(x - Math.cos(a) * 24, 14, r.width - 14), r.camY + y - Math.sin(a) * 26 - 8, { color: C.gold });
      } else if (!boss) r.text('!', goal.x + 8, goal.y - 58 + Math.sin(t * 5) * 2, { color: C.gold, scale: 1 });
    }
    const b = stick?.base;
    if (b) { const x = r.camX + b.x, y = r.camY + b.y, k = r.camX + b.kx, l = r.camY + b.ky; r.disc(x, y, 26, 26, C.cream, 0.08); r.ring(x, y, 26, 26, C.cream, 0.4, 1); r.disc(k, l, 11, 11, C.cream, 0.5); r.ring(k, l, 11, 11, C.white, 0.8, 1); }
  }
}

export const bossSheet = (s: StageId): FoeId => STAGES[s].boss;
