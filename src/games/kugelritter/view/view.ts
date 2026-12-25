import { clamp, damp, hash2, type Renderer, type Rgb, type Viewport } from '@kit';
import { TAU } from '@kit/math';
import { INFO } from '../sim/data';
import { R, type Ball } from '../sim/physics';
import { FLOOR, H, W } from '../sim/table';
import { READY, type SimEvent, type World } from '../sim/world';
import { EDGE, FOOT, TOP, paint, type Painting } from './paint';
import { BALL, COG_FRAMES, GLYPH, GLYPHS, PAD, PADDLES, PAD_C, SIBLING, SWIRL, SWIRLS, Shell, cog, glyphs, paddles, swirl, type Strip } from './parts';
import { CREAM, EMBER, GOLD, INK, MINT, ROSE, SKY, THEMES, VIOLET, WHITE, type Theme } from './theme';

interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; c: Rgb; r: number; fall: number; glow: boolean; spin?: number }
interface Word { x: number; y: number; age: number; life: number; s: string; c: Rgb; big: boolean }
interface Ring { x: number; y: number; age: number; life: number; r: number; c: Rgb }
interface Flown { x: number; y: number; vx: number; vy: number; age: number; sheet: string; rot: number }
const { sin, cos, PI, abs, floor, max, min, round, hypot } = Math;
const smooth = (t: number) => t * t * (3 - 2 * t);
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Draws a table. Reads the world, never changes it. */
export class View {
  /** Seconds the rules should wait, for a hit that counts. */
  freeze = 0; slow = 0;
  private th!: Theme; private art!: Painting; private look = '';
  private camY = H; private side = 0; private floorNow = 0; private shake = 0; private kickX = 0; private flash = 0; private clock = 0;
  private bits: Bit[] = []; private words: Word[] = []; private rings: Ring[] = []; private flown: Flown[] = [];
  private shells = new Map<number, { shell: Shell; x: number; y: number; trail: [number, number][]; name: string }>();
  private props: { sheet: string; x: number; y: number; flip: boolean }[] = [];
  private swings = new Map<string, number>();
  private bossShown = { x: 0, y: 0, since: 0, act: '' };
  private still = calm();
  /** Height the score board covers, in game pixels. */
  head = 40;

  constructor(readonly r: Renderer, private view: Viewport) { this.strip('zeichen', glyphs()); this.strip('wirbel', swirl('#3a2a78', '#c8a8ff')); this.strip('strudel', swirl('#1d5a86', '#c8f4ff')); }
  private strip(name: string, s: Strip) { this.r.setImage(name, s.color, s.normal); }

  reset(w: World) {
    const id = w.setup.table;
    this.th = THEMES[id];
    if (this.look !== id) {
      this.look = id; this.art = paint(w.t, id);
      this.r.setImage('tisch', this.art.color, this.art.normal); this.r.setImage('bahnen', this.art.rails);
      
      for (const q of w.t.wheels) this.strip(`rad${q.r}`, cog(q.r, this.th));
      this.plant(id, w);
    }
    this.levers(w.t.flippers[0].len);
    this.bits = []; this.words = []; this.rings = []; this.flown = []; this.shells.clear(); this.swings.clear(); this.shake = this.flash = this.freeze = this.slow = 0;
    this.floorNow = w.floor; this.camY = this.goal();
  }
  /** Flippers may grow in the middle of a game. */
  private levers(len: number) { const key = `${this.look}${len}`; if (key === this.lever) return; this.lever = key; this.strip('hebel', paddles(this.th, 0.47, -0.5, len, 5, 3)); }
  private lever = '';
  /** Plants and clutter wherever the walls are wide enough to carry them. */
  private plant(id: string, w: World) {
    this.props = [];
    for (let k = 0; k < 1100 && this.props.length < 84; k++) {
      const x = round(-56 + hash2(k, 1, 31) * (W + 120)), y = round(-20 + hash2(k, 2, 31) * (H + 110)), inside = x > 4 && x < W - 4;
      if (this.art.depth(x, y) < (inside ? 9 : 13) || this.art.depth(x, y - 7) < 3 || this.props.some((p) => hypot(p.x - x, (p.y - y) * 1.3) < 21)) continue;
      if (x > 180 && x < 214 && y > H - 50) continue;
      if (w.t.holes.some((h) => hypot(h.x - x, h.y - y) < 34)) continue;
      if (w.t.rails.some(({ rail }) => { for (let q = 0; q < rail.path.length; q += 8) { const p = rail.path.point(q); if (hypot(p.x - x, p.y - y + 6) < 14) return true; } return false; })) continue;
      const kind = hash2(k, 3, 31);
      this.props.push({ sheet: `deko-${id}-${inside && kind < 0.4 ? 1 : kind < 0.4 ? 0 : kind < 0.72 ? 1 : 2}`, x, y, flip: hash2(k, 4, 31) < 0.5 });
    }
    this.props.sort((a, b) => a.y - b.y);
  }

  /* ------------------------------------------------ camera */
  private goal() {
    const spare = this.view.height - FLOOR, top = this.head + this.view.safe.top;
    // First the score board, then room for the thumbs, the rest shows more table.
    const under = clamp(spare - top, 0, 74 + this.view.safe.bottom);
    const y = (2 - this.floorNow) * FLOOR + FLOOR + under - this.view.height;
    // Above the dome there is nothing to see, so the top floor moves up instead.
    return this.floorNow === 2 ? max(y, min(-top - 14, y + 60)) : y;
  }
  private follow(w: World, dt: number) {
    const b = w.focus;
    if (b) { const base = (2 - this.floorNow) * FLOOR; if (b.y < base - 10 || b.y > base + FLOOR + 6) this.floorNow = w.floor; }
    const to = this.goal();
    this.camY = abs(this.camY - to) < 0.6 ? to : damp(this.camY, to, 8.5, dt);
    this.side = round((W - this.view.width) / 2);
  }

  /* ------------------------------------------------ what happened */
  private burst(x: number, y: number, n: number, c: readonly Rgb[], o: { v?: number; life?: number; r?: number; fall?: number; glow?: boolean; up?: number } = {}) {
    if (this.bits.length > 420) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (o.v ?? 70) * (0.35 + Math.random() * 0.65); this.bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - (o.up ?? 20), age: 0, life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.6), c: c[i % c.length], r: (o.r ?? 1.6) * (0.7 + Math.random() * 0.7), fall: o.fall ?? 150, glow: o.glow ?? true }); }
  }
  private ring(x: number, y: number, r: number, c: Rgb, life = 0.35) { this.rings.push({ x, y, r, c, life, age: 0 }); }
  private word(x: number, y: number, s: string, c: Rgb = CREAM, big = false) { if (this.words.length > 14) this.words.shift(); x = clamp(x, 24, W - 24); y -= 8; for (const q of this.words) if (q.age < 0.45 && abs(q.x - x) < 38 && abs(q.y - y) < 11) y = q.y - 11; this.words.push({ x, y, age: 0, life: big ? 1.2 : 0.75, s, c, big }); }
  private bump(n: number) { if (!this.still) this.shake = max(this.shake, n); }

  on(e: SimEvent, w: World) {
    const th = this.th;
    switch (e.t) {
      case 'bumper': this.burst(e.x, e.y, 6, [CREAM, GOLD, ROSE], { v: 90, life: 0.35 }); this.ring(e.x, e.y, 15, CREAM, 0.22); this.bump(1.2); break;
      case 'sling': this.burst(e.x, e.y, 4, [CREAM, ROSE], { v: 70, life: 0.3 }); break;
      case 'target': case 'drop': this.burst(e.x, e.y, 8, [GOLD, CREAM, th.arrow], { v: 80 }); this.ring(e.x, e.y, 13, GOLD); break;
      case 'bank': this.burst(e.x, e.y, 18, [GOLD, CREAM, MINT], { v: 120, life: 0.8 }); this.ring(e.x, e.y, 34, GOLD, 0.5); break;
      case 'lane': this.burst(e.x, e.y, 5, [MINT, CREAM], { v: 45, fall: 0 }); break;
      case 'spin': this.burst(e.x, e.y, 1, [GOLD], { v: 55, life: 0.3 }); break;
      case 'crystal': this.burst(e.x, e.y, 14, [SKY, WHITE, MINT], { v: 110, life: 0.6, r: 2.2 }); this.bump(1.5); break;
      case 'crash': this.burst(e.x, e.y, 14, [[0.55, 0.37, 0.3], [0.7, 0.5, 0.36]], { v: 90, r: 2.6, glow: false }); break;
      case 'rad': this.burst(e.x, e.y, 5, [GOLD, WHITE], { v: 110, life: 0.25 }); break;
      case 'pts': if (e.n >= 300) this.word(e.x, e.y, e.n.toLocaleString('de-DE'), e.big ? GOLD : CREAM, e.big); break;
      case 'shot': this.ring(e.x, e.y, 24, th.arrow); if (e.combo > 1) this.word(e.x, e.y - 12, `x${e.combo}`, ROSE, true); break;
      case 'rail': case 'launch': this.burst(e.x, e.y, 10, [CREAM, GOLD], { v: 80, life: 0.45, up: 40 }); break;
      case 'hole': this.ring(e.x, e.y, 20, VIOLET, 0.4); break;
      case 'portal': this.ring(e.x, e.y, 26, VIOLET, 0.45); this.burst(e.x, e.y, 14, [VIOLET, WHITE, SKY], { v: 90, fall: 0 }); break;
      case 'kick': this.burst(e.x, e.y, 12, [GOLD, CREAM], { v: 80, up: 90 }); this.bump(2); break;
      case 'fire': this.burst(e.x, e.y, 20, [EMBER, GOLD, CREAM], { v: 130 }); this.bump(3); break;
      case 'magnet': this.ring(e.x, e.y, 30, ROSE, 0.6); break;
      case 'item': this.burst(e.x, e.y, 12, [GOLD, WHITE, th.arrow], { v: 85, fall: 40 }); this.ring(e.x, e.y, 16, WHITE); break;
      case 'coin': this.burst(e.x, e.y, 6, [GOLD, CREAM], { v: 60 }); break;
      case 'shoo': this.flown.push({ x: e.x, y: e.y, vx: clamp(e.vx, -130, 130), vy: -120 + e.vy * 0.2, age: 0, sheet: `wicht-${w.setup.table}`, rot: 0 }); this.burst(e.x, e.y, 8, [CREAM, th.arrow], { v: 80 }); break;
      case 'jackpot': this.burst(e.x, e.y, 34, [GOLD, ROSE, MINT, SKY], { v: 170, life: 1 }); this.ring(e.x, e.y, 60, GOLD, 0.7); this.flash = 0.35; this.bump(3); break;
      case 'mission': if (e.what === 'done') { const b = w.focus; for (let i = 0; i < 3; i++) this.burst(40 + i * 62, (b?.y ?? 700) - 40, 18, [GOLD, ROSE, MINT, SKY, CREAM], { v: 130, life: 1.2, up: 80 }); this.flash = 0.25; } break;
      case 'drain': if (e.saved) { this.ring(e.x, H - 10, 40, MINT, 0.5); this.burst(e.x, H - 8, 16, [MINT, WHITE], { v: 100, up: 80 }); } else this.burst(e.x, H - 4, 10, [ROSE, CREAM], { v: 70, up: 80 }); break;
      case 'nudge': if (!this.still) this.kickX = e.x * 6; this.bump(1); break;
      case 'extra': this.flash = 0.3; break;
      case 'gift': { const b = w.focus; if (b) { this.burst(b.x, b.y, 26, [GOLD, ROSE, MINT, SKY, WHITE], { v: 130, life: 1, up: 60 }); this.ring(b.x, b.y, 44, GOLD, 0.7); } const f = w.t.flippers[0]; this.levers(f.len); this.flash = 0.2; break; }
      case 'boss':
        if (e.what === 'hurt') { this.burst(e.x, e.y, e.crit ? 34 : 20, [GOLD, ROSE, WHITE], { v: 160, life: 0.7 }); this.ring(e.x, e.y, 40, WHITE, 0.4); this.bump(e.crit ? 6 : 4); this.freeze = e.crit ? 0.11 : 0.07; if (e.crit) this.word(e.x, e.y - 16, 'Volltreffer!', ROSE, true); }
        else if (e.what === 'tock') this.burst(e.x, e.y, 5, [CREAM], { v: 60 });
        else if (e.what === 'pop') { this.burst(e.x, e.y, 24, [VIOLET, SKY, WHITE], { v: 110, fall: 0, r: 2.2 }); this.ring(e.x, e.y, 24, SKY); }
        else if (e.what === 'wake') { this.ring(e.x, e.y, 90, GOLD, 0.9); this.bump(6); }
        else if (e.what === 'down') { for (let i = 0; i < 5; i++) this.burst(e.x + (i - 2) * 24, e.y + abs(i - 2) * 8, 26, [GOLD, ROSE, MINT, SKY, CREAM], { v: 190, life: 1.6, up: 90, r: 2.2 }); this.ring(e.x, e.y, 130, GOLD, 1.1); this.flash = 0.8; this.freeze = 0.2; this.slow = 1.1; this.bump(8); }
        else if (e.act === 'graben' || e.act === 'auf') this.burst(e.x, e.y + 8, 16, [[0.55, 0.37, 0.3], [0.7, 0.5, 0.36]], { v: 90, r: 2.4, glow: false });
        else if (e.act === 'gong') { for (let i = 1; i < 4; i++) this.ring(e.x, e.y, 40 * i, GOLD, 0.25 + i * 0.12); this.bump(2); }
        else if (e.act === 'platsch') { this.ring(e.x, e.y, 110, SKY, 0.6); this.burst(e.x, e.y + 10, 22, [SKY, WHITE], { v: 140, up: 70 }); this.bump(3); }
        else if (e.act === 'weg') { this.ring(e.x, e.y, 22, VIOLET); this.burst(e.x, e.y, 16, [VIOLET, [0.3, 0.25, 0.5]], { v: 70, fall: -30 }); }
        else if (e.act === 'feuer') this.bump(4);
        break;
    }
  }

  /* ------------------------------------------------ one frame */
  draw(w: World, alpha: number, dt: number, o: { menu?: boolean } = {}) {
    const { r, th } = this;
    this.clock += dt; const t = this.clock;
    if (o.menu) { this.floorNow = w.floor; }
    this.follow(w, dt);
    this.shake = max(0, this.shake - dt * 14); this.kickX = damp(this.kickX, 0, 14, dt); this.flash = max(0, this.flash - dt * 1.4);
    const sx = this.shake * sin(t * 71), sy = this.shake * cos(t * 83) * 0.7;
    r.begin(this.side + sx + this.kickX, this.camY + sy);
    const top = this.camY - 30, low = this.camY + this.view.height + 50, seen = (y: number, m = 20) => y > top - m && y < low + m;
    r.image('tisch', 0, 0, W + EDGE * 2, H + TOP + FOOT, -EDGE, -TOP);

    this.zones(w, t, seen);
    this.lamps(w, t, seen);
    this.furniture(w, t, seen);
    this.things(w, t, seen);

    /* sorted by their feet: whoever is lower stands in front */
    const queue: { y: number; draw(): void }[] = [];
    const lead = (b: Ball) => ({ x: b.x + (b.held || b.rail ? 0 : b.vx * alpha / 60), y: b.y + (b.held || b.rail ? 0 : b.vy * alpha / 60) });
    for (const p of this.props) if (seen(p.y, 30)) queue.push({ y: p.y, draw: () => r.sprite(r.atlas.look(p.sheet, 'idle', 0).frame, p.x, p.y, { flip: p.flip }) });
    for (const f of w.t.flippers) if (seen(f.y)) queue.push({ y: f.y, draw: () => { const k = clamp(round(((f.a - f.rest) / (f.up - f.rest)) * (PADDLES - 1)), 0, PADDLES - 1) + (f.side < 0 ? PADDLES : 0); r.image('hebel', k * PAD, 0, PAD, PAD, round(f.x) - PAD_C, round(f.y) - PAD_C); } });
    for (const b of w.t.bumpers) if (seen(b.y)) {
      const hit = w.time - (w.hot.get(b.id) ?? -9), hot = hit < 0.23;
      queue.push({ y: b.y + 3, draw: () => { const l = r.atlas.look(`stups-${w.setup.table}`, hot ? 'hit' : 'idle', hot ? hit : t + b.x); r.disc(b.x + 2, b.y + 5, b.r + 2, b.r * 0.8, INK, 0.28); r.sprite(l.frame, b.x, b.y + b.r * 0.72, { flash: hot ? 0.35 * (1 - hit / 0.23) : 0, sx: b.r / 11.5, sy: b.r / 11.5 }); r.light(b.x, b.y - 4, hot ? 70 : 34, th.lamp, hot ? 1.5 : 0.45); } });
    }
    for (const c of w.t.crystals) if (seen(c.y)) queue.push({ y: c.y + 2, draw: () => { const gone = w.broken.has(c.id); r.sprite(r.atlas.look('kristall', gone ? 'rest' : 'idle', 0).frame, c.x, c.y + 4); if (!gone) r.light(c.x, c.y, 24, SKY, 0.6); } });
    w.t.movers.forEach((m, i) => { const q = m.path.point(w.moverAt[i]); if (!seen(q.y)) return; queue.push({ y: q.y, draw: () => { const hit = w.time - (w.hot.get(m.id) ?? -9), hot = hit < 0.3; if (m.look === 'pendel') { const cx = 96, cy = m.path.point(0).y - 100, dx = q.x - cx, dy = q.y - cy, l = hypot(dx, dy); r.rect(cx + dx / 2, cy + dy / 2, l, 3, INK, 0.8, Math.atan2(dy, dx)); r.rect(cx + dx / 2, cy + dy / 2 - 1, l, 1.4, GOLD, 1, Math.atan2(dy, dx)); } r.disc(q.x + 3, q.y + 6, m.r + 1, m.r * 0.8, INK, 0.25); r.sprite(r.atlas.look(m.look, hot ? 'hit' : 'idle', hot ? hit : t).frame, q.x, q.y + (m.look === 'pendel' ? 3 : 4)); } }); });
    for (const v of w.wichte) if (seen(v.y)) queue.push({ y: v.y + 1, draw: () => { const ahead = w.t.walks.find((x) => x.floor === v.floor)!.path, p = ahead.point(((v.s + v.dir * 4) % ahead.length + ahead.length) % ahead.length), l = r.atlas.look(`wicht-${w.setup.table}`, 'move', v.age, Math.atan2(p.y - v.y, p.x - v.x)), k = min(1, v.age / 0.5); r.disc(v.x + 1, v.y + 3, 6 * k, 3.4 * k, INK, 0.28); r.sprite(l.frame, v.x, v.y + 4, { flip: l.flip, sx: k, sy: k }); if (w.setup.table === 'drache') r.light(v.x, v.y, 30, EMBER, 0.8); } });
    for (const h of w.t.holes) if (seen(h.y, 50)) this.house(w, h.id, h.x, h.y, queue, t);
    for (const b of w.ph.balls) { const p = lead(b); this.track(b, p.x, p.y, dt, w); if (!b.rail && seen(b.y)) queue.push({ y: p.y + 2, draw: () => this.ball(b, p.x, p.y, false, w) }); }
    for (const id of [...this.shells.keys()]) if (!w.ph.balls.some((b) => b.id === id)) { r.dropImage(this.shells.get(id)!.name); this.shells.delete(id); }
    this.boss(w, t, dt, queue);
    queue.sort((a, b) => a.y - b.y).forEach((q) => q.draw());

    r.image('bahnen', 0, 0, W + EDGE * 2, H + TOP + FOOT, -EDGE, -TOP);
    for (const b of w.ph.balls) if (b.rail) { const p = lead(b); this.ball(b, p.x, p.y, true, w); }
    this.lights(t, seen);
    this.effects(dt);
    r.end({ ambient: w.setup.hard || w.twist('nacht') ? [th.ambient[0] * 0.56, th.ambient[1] * 0.6, th.ambient[2] * 0.86] : th.ambient, haze: th.haze, vignette: 0.22, clear: th.clear });
  }

  private zones(w: World, t: number, seen: (y: number, m?: number) => boolean) {
    const { r } = this;
    for (const z of w.t.zones) {
      if (!seen(z.y + z.h / 2, z.h) || !w.zoneOn(z)) continue;
      const lift = z.kind === 'auf', wet = z.kind === 'wasser', n = round((z.w * z.h) / 330), v = wet ? hypot(z.fx, z.fy) * 0.32 : 95, across = abs(z.fx) > abs(z.fy), s = Math.sign(across ? z.fx : z.fy);
      for (let i = 0; i < n; i++) {
        const span = across ? z.w : z.h, run = (hash2(i, 1, 5) * span + t * v * (0.75 + hash2(i, 3, 5) * 0.5)) % span, off = hash2(i, 2, 5) * (across ? z.h : z.w), a = min(1, run / 14, (span - run) / 14) * (wet ? 0.55 : 0.4), at = s > 0 ? run : span - run;
        const x = z.x + (across ? at : off + sin(t * 2 + i) * 2), y = z.y + (across ? off + sin(t * 1.6 + i * 2 + run * 0.06) * 2 : at);
        if (this.art.depth(x, y)) continue;
        r.rect(x, y, across ? 7 + (i % 3) * 3 : 1, across ? 1 : 6 + (i % 3) * 3, lift ? (i % 3 ? WHITE : SKY) : wet ? (i % 3 ? SKY : WHITE) : i % 2 ? CREAM : EMBER, a);
      }
    }
  }

  private glyph(i: number, x: number, y: number, c: Rgb, alpha = 1, glow = 0) { this.r.image('zeichen', i * GLYPH, 0, GLYPH, GLYPH, round(x) - GLYPH / 2, round(y) - GLYPH / 2, { tint: c, alpha, glow }); }

  /** Everything that lights up in the floor. */
  private lamps(w: World, t: number, seen: (y: number, m?: number) => boolean) {
    const { r, th } = this, wanted = w.wanted(), beat = 0.5 + 0.5 * sin(t * 7);
    for (const s of w.t.shots) if (seen(s.y)) {
      const on = wanted.includes(s.id), i = ((round((s.angle / 360) * 16) % 16) + 16) % 16, jack = on && w.multi && w.jackpots.includes(s.id) && !w.quest?.todo.includes(s.id);
      const c = !on ? th.arrow : jack ? MINT : s.id === 'boss' && w.boss.awake ? ROSE : GOLD;
      if (on) { const a = (s.angle / 180) * PI; for (let k = 1; k < 3; k++) { const p = (t * 1.6 + k / 2) % 1; r.disc(s.x + cos(a) * (10 + p * 15), s.y + sin(a) * (10 + p * 15), 1.6, 1.6, c, 1 - p); } }
      this.glyph(i, s.x, s.y + 1, INK, 0.45); this.glyph(i, s.x, s.y, c, on ? 0.75 + beat * 0.25 : 0.55, on ? 0.4 + beat * 0.6 : 0);
      if (on) r.light(s.x, s.y, 34, c, 0.5 + beat * 0.7);
    }
    for (const l of w.t.lanes) if (seen(l.y)) {
      const on = w.lit.has(l.id), skill = w.skill === l.id || (l.group === 'innen' && w.calling), g = l.group === 'innen' && !skill ? GLYPHS.shield : skill ? GLYPHS.star : GLYPHS.disc, c = skill ? GOLD : l.group === 'innen' ? MINT : th.arrow;
      this.glyph(g, l.x, l.y + 1, INK, 0.45); this.glyph(g, l.x, l.y, c, skill ? 0.6 + beat * 0.4 : on ? 1 : 0.5, on || skill ? 0.8 : 0);
      if (on || skill) r.light(l.x, l.y, 26, c, 0.8);
    }
    w.t.outlanes.forEach(([x, y], i) => { const n = w.kicks[i as 0 | 1]; this.glyph(GLYPHS.spring, x, y + 14, INK, 0.4); this.glyph(GLYPHS.spring, x, y + 13, n ? GOLD : CREAM, n ? 1 : 0.18, n ? 0.6 : 0); });
    // The net under the flippers glows while it still catches.
    if (w.saver > 0 || w.waiting) { const a = w.saver > 2 || w.waiting ? 1 : 0.35 + 0.65 * Number(sin(t * 18) > 0); for (let x = 48; x < 146; x += 6) { r.rect(x + 1, H - 5 + sin(x * 0.13 + t * 4) * 1.5, 8, 1.5, MINT, a, 0.6); r.rect(x + 1, H - 5 + sin(x * 0.13 + t * 4) * 1.5, 8, 1.5, MINT, a, -0.6); } r.light(96, H - 8, 70, MINT, a * 0.9); }
  }

  private furniture(w: World, t: number, seen: (y: number, m?: number) => boolean) {
    const { r, th } = this;
    /* wheels, mirrors, magnets */
    for (const q of w.t.wheels) if (seen(q.y, 30)) { const s = Math.ceil(q.r) * 2 + 14, teeth = round(q.r / 2.2) + 2, turn = (((-(t * q.speed) / q.r / TAU) * teeth * COG_FRAMES) % COG_FRAMES + COG_FRAMES) % COG_FRAMES; r.image(`rad${q.r}`, floor(turn) * s, 0, s, s, round(q.x - s / 2), round(q.y - s / 2)); r.light(q.x, q.y, q.r * 2.2, th.lamp, 0.4); }
    for (const p of w.t.portals) if (seen(p.y)) { r.image('wirbel', (floor(t * 12) % SWIRLS) * SWIRL, 0, SWIRL, SWIRL, round(p.x) - SWIRL / 2, round(p.y) - SWIRL / 2); r.light(p.x, p.y, 44, VIOLET, 1); }
    for (const h of w.t.holes) if (seen(h.y) && h.id === 'strudel') { r.image('strudel', (floor(t * 14) % SWIRLS) * SWIRL, 0, SWIRL, SWIRL, round(h.x) - SWIRL / 2, round(h.y) - SWIRL / 2); r.light(h.x, h.y, 36, SKY, 0.6); }
    for (const m of w.t.magnets) if (seen(m.y, 30)) {
      const on = w.magnetOn.has(m.id);
      r.ring(m.x, m.y, 11, 11, on ? ROSE : VIOLET, on ? 1 : 0.6, 2); r.ring(m.x, m.y, 6, 6, on ? CREAM : VIOLET, on ? 1 : 0.45, 1.5);
      for (let k = 0; k < 3; k++) { const p = 1 - ((t * (on ? 1.6 : 0.35) + k / 3) % 1); r.ring(m.x, m.y, 8 + p * (m.r - 8), 8 + p * (m.r - 8), on ? ROSE : VIOLET, (1 - p) * (on ? 0.9 : 0.4), 1); }
      if (on) r.light(m.x, m.y, 60, ROSE, 1.2);
    }
    /* gates and rubber bands */
    for (const g of w.t.gates) if (seen(g.ay)) { r.rect((g.ax + g.bx) / 2, (g.ay + g.by) / 2 + 1.5, hypot(g.bx - g.ax, g.by - g.ay), 2, INK, 0.4, Math.atan2(g.by - g.ay, g.bx - g.ax)); r.rect((g.ax + g.bx) / 2, (g.ay + g.by) / 2, hypot(g.bx - g.ax, g.by - g.ay), 1.4, CREAM, 0.95, Math.atan2(g.by - g.ay, g.bx - g.ax)); }
    for (const s of w.t.slings) if (seen(s.a[1])) {
      const hit = w.time - (w.hot.get(s.id) ?? -9), k = hit < 0.22 ? sin((hit / 0.22) * PI) : 0, side = s.a[0] < 96 ? 1 : -1, dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = hypot(dx, dy), nx = (dy / l) * side, ny = (-dx / l) * side, mx = (s.a[0] + s.b[0]) / 2 + nx * (1 + k * 7), my = (s.a[1] + s.b[1]) / 2 + ny * (1 + k * 7);
      for (const [x, y] of [s.a, s.b]) { const ex = mx - x, ey = my - y; r.rect(x + ex / 2, y + ey / 2, hypot(ex, ey) + 1, 3.4, INK, 0.45, Math.atan2(ey, ex)); r.rect(x + ex / 2, y + ey / 2 - 0.5, hypot(ex, ey) + 1, 2.2, k ? CREAM : ROSE, 1, Math.atan2(ey, ex)); r.disc(x, y, 2.4, 2.4, CREAM); }
      if (k) r.light(mx, my, 50, th.lamp, k * 1.2);
    }
    /* targets: little shields along the wall */
    for (const g of w.t.targets) {
      const x = (g.a[0] + g.b[0]) / 2, y = (g.a[1] + g.b[1]) / 2; if (!seen(y)) continue;
      const len = hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) + 1, a = Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]), down = g.drop && w.down.has(g.id), hit = w.time - (w.hot.get(g.id) ?? -9), lit = !g.drop && w.lit.has(g.id), want = this.counting(w) === g.group, pulse = want && !down && !lit ? 0.5 + 0.5 * sin(t * 8) : 0;
      if (down) { r.rect(x, y, len, 3, INK, 0.55, a); continue; }
      const c: Rgb = lit ? GOLD : g.drop ? ROSE : SKY, back = hit < 0.12 ? 1.5 : 0, push = x < W / 2 ? -back : back, flat = abs(sin(a)) < 0.5;
      r.rect(x + 1.5, y + 3, len, 5, INK, 0.3, a);
      r.rect(x + push, y + (flat ? 2 : 0), len, 6, INK, 0.9, a);
      r.rect(x + push, y, len - 2, 4.4, c, 1, a);
      r.rect(x + push - (flat ? 0 : 0.8), y - (flat ? 1 : 0), len - 4, 1.2, WHITE, 0.55 + pulse * 0.45, a);
      if (hit < 0.2) r.rect(x, y, len, 6, WHITE, 0.8 * (1 - hit / 0.2), a);
      if (lit || pulse) { r.light(x, y, 26, lit ? GOLD : c, lit ? 0.8 : pulse); if (pulse) r.ring(x, y, 10, 10, GOLD, pulse * 0.8, 1); }
    }
    /* turnstiles */
    for (const s of w.t.spinners) if (seen(s.y)) {
      const a = w.spin.get(s.id)!.a, k = cos(a), h = max(1.4, abs(k) * 11), hot = min(1, abs(w.spin.get(s.id)!.v) / 20);
      r.rect(s.x + 1, s.y + 5, 16, 3, INK, 0.3); r.rect(s.x, s.y, 19, 1.6, CREAM, 1); r.rect(s.x, s.y, 16, h + 2, INK, 0.9); r.rect(s.x, s.y, 14, h, k > 0 ? GOLD : ROSE, 1); if (h > 5) { r.rect(s.x, s.y, 14, 1.4, k > 0 ? ROSE : CREAM, 1); r.disc(s.x, s.y, 2.4, h * 0.22, WHITE, 0.9); }
      if (hot) r.light(s.x, s.y, 44, GOLD, hot * 1.3);
    }
    /* the spring */
    const b = w.waiting, load = w.power, y0 = READY.y + R + 1 + (b ? load * 9 : 0), y1 = H + 16;
    if (seen(H)) { for (let i = 0; i < 5; i++) { const y = y0 + 3 + ((y1 - y0 - 3) * i) / 5; r.rect(READY.x, y + 1, 10, 4, INK, 0.9); r.rect(READY.x + (i % 2 ? 0.5 : -0.5), y + 0.5, 8, 2, i % 2 ? SKY : CREAM, 1); } r.rect(READY.x, y0 + 1, 11, 4, INK, 1); r.rect(READY.x, y0 + 0.6, 10, 2.4, b ? GOLD : ROSE, 1); if (b && load) r.light(READY.x, READY.y, 30 + load * 50, GOLD, load); }
  }
  /** Name of the group a counting errand is about. */
  private counting(w: World) { const q = w.quest, s = q?.m.steps[q.step]; return s?.do === 'count' ? s.what : null; }

  private things(w: World, t: number, seen: (y: number, m?: number) => boolean) {
    const { r } = this;
    for (const i of w.items) if (seen(i.y)) {
      if (i.coin && i.life - i.age < 3 && sin(t * 20) > 0.2) continue;
      const k = i.age < 0.3 ? 1.25 * smooth(i.age / 0.3) : 1 + max(0, 0.45 - i.age) * 0.5, l = r.atlas.look(i.kind, 'idle', t + i.x);
      r.disc(i.x + 1, i.y + 4, 5, 2.6, INK, 0.3);
      if (!i.coin) { r.ring(i.x, i.y, 9 + sin(t * 5) * 1.5, 9 + sin(t * 5) * 1.5, GOLD, 0.65, 1); r.light(i.x, i.y, 34, GOLD, 0.9); }
      r.sprite(l.frame, i.x, i.y + 5 - (i.age < 0.3 ? (1 - i.age / 0.3) * 24 : 0), { flip: l.flip, sx: k, sy: k });
    }
  }

  private house(w: World, id: string, x: number, y: number, queue: { y: number; draw(): void }[], t: number) {
    const { r } = this, held = w.held.find((h) => h.hole.id === id);
    if (id === 'auftrag') { queue.push({ y: y - 6, draw: () => { const open = !w.quest && !w.boss.awake; r.sprite(r.atlas.look(`haus-${w.setup.table}`, 'idle', 0).frame, x, y - 8, held ? { sy: 1 + sin(held.age * 16) * 0.04 } : {}); r.light(x, y - 16, open ? 46 : 32, GOLD, open ? 0.8 + sin(t * 4) * 0.3 : 0.5); } }); return; }
    if (id === 'kaefig') {
      const free = !!held || w.multi, lift = this.swing('kaefig', w.cage || held ? 1 : 0);
      queue.push({ y: y + 5, draw: () => { r.disc(x + 2, y + 5, 12, 5, INK, 0.3); r.sprite(r.atlas.look('schwester', free ? 'leer' : 'idle', t).frame, x, y + 8 - lift * 17, { alpha: 1 }); if (w.cage) r.light(x, y, 48, ROSE, 0.9 + sin(t * 8) * 0.3); } });
      return;
    }
    const hole = w.t.holes.find((h) => h.id === id)!;
    if (hole.aim) { const a = ((held ? held.angle : (hole.aim[0] + hole.aim[1]) / 2) * PI) / 180, l = r.atlas.look('kanone', 'idle', 0, a - PI / 2), kick = held && held.time <= 0 ? 3 : 0; queue.push({ y: y + 8, draw: () => { r.disc(x + 2, y + 5, 11, 7, INK, 0.35); r.sprite(l.frame, x - cos(a) * kick, y + 7, { flip: l.flip }); if (held) { for (let k = 2; k < 8; k++) r.disc(x + cos(a) * k * 9, y + sin(a) * k * 9, 1.3, 1.3, GOLD, 1 - k / 9); r.light(x, y, 50, EMBER, 1); } } }); }
  }
  private swing(id: string, to: number) { const v = damp(this.swings.get(id) ?? to, to, 9, 1 / 60); this.swings.set(id, v); return v; }

  /* ------------------------------------------------ the knight and his family */
  private track(b: Ball, x: number, y: number, dt: number, w: World) {
    let s = this.shells.get(b.id);
    if (!s) { const main = this.shells.size === 0 || ![...this.shells.values()].some((o) => o.name === 'rollo'); s = { shell: new Shell(main ? w.arm.colors : SIBLING[b.id % 2], b.id), x, y, trail: [], name: main ? 'rollo' : `kugel${b.id}` }; this.shells.set(b.id, s); }
    const dx = x - s.x, dy = y - s.y, far = hypot(dx, dy);
    if (far > 60) s.trail = []; else if (far > 0.02 || abs(b.w) > 0.3) s.shell.roll(dx, dy, b.w * dt * 0.4);
    s.x = x; s.y = y;
    s.trail.unshift([x, y]); if (s.trail.length > 9) s.trail.pop();
    s.shell.draw(); this.r.setImage(s.name, s.shell.color, s.shell.normal);
  }
  private ball(b: Ball, x: number, y: number, high: boolean, w: World) {
    const { r } = this, s = this.shells.get(b.id); if (!s) return;
    if (b.held && b.held !== 'feder' && b.held !== 'zunge') { const h = w.held.find((q) => q.b === b), k = h ? clamp(1 - h.age * 3.2, 0, 1) : 1; if (h?.hole.aim || k <= 0) return; r.image(s.name, 0, 0, BALL, BALL, round(x) - (BALL / 2) * k, round(y) - (BALL / 2) * k, { sx: k, sy: k }); return; }
    const v = hypot(b.vx, b.vy), lift = high ? 5 : 0, c = w.combo > 1 ? EMBER : CREAM;
    if (v > 230 || (w.combo > 1 && v > 90)) s.trail.forEach(([tx, ty], i) => { if (i) r.disc(tx, ty - lift, 5.2 - i * 0.5, 5.2 - i * 0.5, c, 0.2 * (1 - i / 9) * min(1, v / 420)); });
    r.disc(x + 1.5 + lift * 0.6, y + 3.5 + lift, 5.8, 5, INK, high ? 0.22 : 0.38);
    r.image(s.name, 0, 0, BALL, BALL, round(x) - BALL / 2, round(y) - BALL / 2 - lift);
    r.light(x, y - 8, 44, w.combo > 1 ? EMBER : CREAM, 0.95, 0.9);
  }

  /* ------------------------------------------------ the one on top */
  private boss(w: World, t: number, dt: number, queue: { y: number; draw(): void }[]) {
    const { r } = this, b = w.boss, id = INFO[w.setup.table].boss, show = this.bossShown;
    if (b.gone && !w.stats.bossWon) return;
    if (this.camY > 330) return;
    const key = `${b.act}${b.state}`; if (show.act !== key) { show.act = key; show.since = 0; } show.since += dt;
    for (const c of b.clods) queue.push({ y: c.part.ay + 4, draw: () => { const k = min(1, c.age * 5); r.disc(c.part.ax + 2, c.part.ay + 5, 8, 5, INK, 0.3); r.sprite(r.atlas.look('klumpen', 'idle', 0).frame, c.part.ax, c.part.ay + 5, { sx: k, sy: k }); } });
    for (const p of b.fakes) queue.push({ y: p.ay + 8, draw: () => { r.disc(p.ax + 2, p.ay + 13, 12, 5, INK, 0.25); r.sprite(r.atlas.look('trug', 'idle', t).frame, p.ax, p.ay + 12); } });
    if (b.gone) return;
    const feet: Record<string, number> = { maulwurf: 7, kroete: 9, kuckuck: 14, graf: 13, drache: 11, elster: 12 }, y = b.y + (feet[id] ?? 10);
    queue.push({ y: b.y + 8, draw: () => {
      const hurt = b.hurt > 0.55 && b.awake;
      let clip = !b.awake ? 'nap' : hurt ? 'hurt' : 'idle', time = t, o: { sx?: number; sy?: number; alpha?: number } = {};
      if (id === 'maulwurf' && b.act === 'graben') { clip = 'act'; time = show.since * 1.4; }
      if (id === 'maulwurf' && b.act === 'auf') { const k = min(1, show.since * 4); o = { sx: k, sy: k }; }
      if (id === 'kroete' && (b.act === 'zunge' || b.act === 'lecken')) { clip = 'act'; time = show.since; }
      if (id === 'kroete' && b.act === 'platsch') o = { sx: 1.1, sy: 0.85 };
      if (id === 'kuckuck' && b.awake && !hurt) { clip = b.state === 'weg' ? 'nap' : b.act === 'gong' ? 'act' : 'idle'; if (b.act === 'gong') time = show.since * 1.6; }
      if (id === 'graf') { if (b.act === 'gaehnen') { clip = 'act'; time = show.since; o = { sx: 1.08, sy: 1.08 }; } if (b.state === 'weg') o = { alpha: 0 }; else if (b.act === 'da') { const k = min(1, show.since * 4); o = { sx: k, sy: k }; } }
      if (id === 'elster' && b.awake && !hurt) { if (b.act === 'benommen') clip = 'dizzy'; else if (b.act === 'luft' || b.act === 'boe') { clip = 'act'; time = show.since * 2.5; } }
      if (id === 'drache' && b.fire) { clip = 'act'; time = show.since * 2; }
      if (o.alpha !== 0) { r.disc(b.x + 2, y, 18, 6, INK, 0.3); r.sprite(r.atlas.look(id, clip, time).frame, b.x, y, { ...o, flash: b.awake && b.hurt > 0.95 ? 0.75 : 0, sx: (o.sx ?? 1) * (1 + (b.angry && b.awake ? sin(t * 14) * 0.015 : 0)) }); }
      if (!b.awake) for (let i = 0; i < 3; i++) { const p = (t * 0.45 + i / 3) % 1; r.onTop(() => r.text('Z', b.x + 15 + p * 12 + sin(p * 6) * 3, b.y - 18 - p * 26, { color: SKY, alpha: sin(p * PI) })); }
      if (b.act === 'zunge' && b.caught) { const dx = b.caught.x - b.x, dy = b.caught.y - b.y - 2, l = hypot(dx, dy); r.rect(b.x + dx / 2, b.y + 2 + dy / 2, l, 5, INK, 0.8, Math.atan2(dy, dx)); r.rect(b.x + dx / 2, b.y + 2 + dy / 2, l, 3.4, ROSE, 1, Math.atan2(dy, dx)); }
      if (b.act === 'lecken') r.ring(b.x, b.y, 20 + show.since * 190, 20 + show.since * 190, ROSE, 0.5, 2);
      if (b.act === 'gaehnen') for (let i = 0; i < 4; i++) { const p = 1 - ((t * 1.1 + i / 4) % 1); r.ring(b.x, b.y, 14 + p * 110, 14 + p * 110, VIOLET, (1 - p) * 0.5, 1); }
      r.light(b.x, b.y - 10, 80, b.angry && b.awake ? ROSE : this.th.lamp, b.awake ? 1 : 0.5);
    } });
    for (const p of b.wings) queue.push({ y: p.ay + 4, draw: () => { r.disc(p.ax + 2, p.ay + 7, 7, 4, INK, 0.3); r.sprite(r.atlas.look('fluegel', 'idle', t).frame, p.ax, p.ay + 7); r.light(p.ax, p.ay, 34, EMBER, 0.9); } });
    b.jewels.forEach((p, i) => queue.push({ y: p.ay + 4, draw: () => { r.disc(p.ax + 2, p.ay + 7, 5, 3, INK, 0.3); r.sprite(r.atlas.look('juwel', `g${i % 4}`, t).frame, p.ax, p.ay + 6); r.light(p.ax, p.ay, 26, WHITE, 0.6); } }));
    if (b.act === 'boe' || b.act === 'luft') for (let i = 0; i < 16; i++) { const p = b.act === 'luft' ? 1 - ((t * 1.8 + i / 16) % 1) : (t * 2.6 + i / 16) % 1, x = b.x + (hash2(i, 1, 9) - 0.5) * (60 + p * 110); queue.push({ y: 900, draw: () => r.rect(x, b.y + 12 + p * 130, 1.4, 12, WHITE, (1 - p) * 0.6) }); }
    const f = b.fire;
    if (f && f.warn > 0) queue.push({ y: 0, draw: () => { const k = 1 - f.warn / 0.9; r.rect(f.x, b.y + 110, 34 * k, 200, EMBER, 0.12 + 0.16 * Number(sin(t * 26) > 0)); } });
    else if (f) {
      for (let i = 0; i < 26; i++) { const p = (t * 1.7 + i / 26) % 1, x = f.x + sin(i * 7.3 + t * 9) * (4 + p * 13), yy = b.y + 14 + p * 205; queue.push({ y: 900, draw: () => { r.disc(x, yy, 4 + p * 7, 5 + p * 8, p < 0.35 ? CREAM : p < 0.65 ? GOLD : EMBER, (1 - p) * 0.62); } }); }
      for (let i = 1; i < 4; i++) queue.push({ y: 900, draw: () => r.light(f.x, b.y + i * 55, 70, EMBER, 1.3) });
    }
  }

  private lights(t: number, seen: (y: number, m?: number) => boolean) {
    const { r, th } = this;
    for (let f = 0; f < 3; f++) for (const x of [14, 194]) { const y = f * FLOOR + 190; if (seen(y, 80)) r.light(x, y, 76, th.lamp, 0.5 + sin(t * 1.7 + f + x) * 0.05); }
    for (const p of this.props) if (/spuk-1|drache-0|himmel-2/.test(p.sheet) && seen(p.y)) r.light(p.x, p.y - 10, 40, MINT, 0.6 + sin(t * 5 + p.x) * 0.12);
  }

  private effects(dt: number) {
    const { r } = this;
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) { b.vy += b.fall * dt; b.vx *= Math.exp(-1.6 * dt); b.x += b.vx * dt; b.y += b.vy * dt; }
    this.flown = this.flown.filter((f) => (f.age += dt) < 1.1);
    for (const f of this.flown) { f.vy += 330 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 11 * Math.sign(f.vx || 1); }
    this.rings = this.rings.filter((q) => (q.age += dt) < q.life); this.words = this.words.filter((q) => (q.age += dt) < q.life);
    r.onTop(() => {
      for (const b of this.bits) { const k = 1 - b.age / b.life, s = max(1, b.r * (0.5 + k)); r.rect(b.x, b.y, s, s, b.c, min(1, k * 2)); }
      for (const f of this.flown) r.sprite(r.atlas.look(f.sheet, 'move', f.age, PI / 2).frame, f.x, f.y, { rot: f.rot, sx: 1.2, sy: 1.2, alpha: min(1, (1.1 - f.age) * 4) });
    });
    r.onTop(() => { for (const q of this.rings) { const k = q.age / q.life, s = 5 + (q.r - 5) * (1 - (1 - k) ** 3); r.ring(q.x, q.y, s, s, q.c, (1 - k) * 0.9, 2 * (1 - k) + 0.6); } }, true);
    r.onTop(() => {
      for (const q of this.words) { const k = q.age / q.life, pop = q.age < 0.1 ? q.age / 0.1 : 1; r.text(q.s, q.x, q.y - 16 * (1 - (1 - k) ** 2) + (1 - pop) * 4, { color: q.c, alpha: min(1, (1 - k) * 3) }); }
      if (this.flash > 0) r.rectAt(0, 0, r.width, r.height, CREAM, this.flash * 0.4);
    });
  }
}
