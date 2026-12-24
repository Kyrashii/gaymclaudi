import { clamp, damp, hash2, lerp, rgb, type Renderer, type Rgb } from '@kit';
import { NODES, bau, isWay, type BauId, type Plan, type Season } from '../sim/data';
import { FEST_TIME, GUESTS, type Guest } from '../sim/besuch';
import { T } from '../sim/maps';
import type { Ev, House, World, Wusel } from '../sim/world';
import { ICONS } from '../ui/icons';
import { Ground, RIM, TILE } from './ground';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; t: number; life: number; c: Rgb; size: number; kind?: 'heart' | 'star' | 'spark' | 'smoke' | 'note' | 'icon'; icon?: string; text?: string }
interface Thing { y: number; draw(): void }
export interface Shown { sel: House | null; who: Wusel | null; ghost: { p: Plan; x: number; y: number; ok: boolean; id: number } | null; brush: boolean; quiet: boolean }

const C = { white: rgb('#ffffff'), ink: rgb('#3a2546'), pale: rgb('#fff6e4'), gold: rgb('#ffcf4a'), pink: rgb('#ff8fae'), leaf: rgb('#8fd062'), good: rgb('#a6ef7a'), bad: rgb('#ff6a5e'), warm: rgb('#ffc66e'), glow: rgb('#d9f06a'), dust: rgb('#e8d3b0'), glint: rgb('#d5f3ff'), smoke: rgb('#f4eef6'), stone: rgb('#c8c2d4'), wood: rgb('#d9a566') };
const SHADOW = rgb('#26304a'), CONFETTI = ['#ff8fae', '#ffcf5a', '#6fc3e8', '#8fd062', '#c79af0'].map(rgb);
const LEAVES: Record<Season, Rgb[]> = { fruehling: ['#ffc3d4', '#ffffff'].map(rgb), sommer: ['#8fcf6a', '#fff3c4'].map(rgb), herbst: ['#f0903f', '#e0593f'].map(rgb), winter: ['#ffffff', '#dcecfa'].map(rgb) };
/** Part of the day and the colour of its light. */
const DAY: [number, Rgb][] = [[0, [1, 0.93, 0.86]], [0.08, [1.03, 1.01, 0.97]], [0.5, [1.04, 1.02, 0.98]], [0.62, [1.06, 0.92, 0.78]], [0.7, [0.86, 0.67, 0.75]], [0.78, [0.44, 0.45, 0.76]], [0.92, [0.4, 0.43, 0.75]], [1, [1, 0.93, 0.86]]];
const HAT: Partial<Record<BauId, string>> = { zweigler: 'sammler', brunnen: 'sammler', beerler: 'krempe', puster: 'krempe', hummeln: 'krempe', hafer: 'krempe', minze: 'krempe', gaertner: 'krempe', kiesler: 'helm', angler: 'matrose', badetasse: 'matrose', spitzer: 'bleistift', spule: 'bleistift', papierer: 'bleistift', tinte: 'bleistift', buecherei: 'bleistift', muehle: 'koch', toaster: 'koch', teestube: 'koch', glas: 'koch', kerzler: 'koch', strick: 'bommel' };
/** Height of the saddle on the snail. */
const RIDE = 50;
/** Pixels a hat lifts with its head, per frame of a clip. */
const BOB: Record<string, number[]> = { walk: [0, 1.4, 1.4, 0, 1.4, 1.4], dance: [0, 2.3, 2.3, 0, 2.3, 2.3], sit: [-1, -1], idle: [0], work: [0] };
/** These move all day. */
const LIVELY = new Set<BauId>(['kerzler', 'kreisel', 'feuer', 'karussell', 'drache', 'schneekugel']);
/** Where smoke leaves a house, in pixels from its foot. */
const SMOKE: Record<string, [number, number]> = { stiefel: [-19, 58], 'haus-2': [12, 48], toaster: [0, 34], kerzler: [0, 50], teestube: [-2, 32], badetasse: [0, 26], glas: [0, 34] };

export class View {
  t = 0; /** Middle of the picture in tiles. */ x = 0; y = 0; w = 216; h = 400;
  bits: Bit[] = []; ground: Ground | null = null;
  /** Seconds the cat goes on purring, how dark a feast makes the sky. */
  private purr = 0; private feast = 0; private rocket = 0;
  private world: World | null = null; private pops = new Map<number, number>(); private shakes = new Map<number, number>(); private wild: { x: number; y: number; f: number; big: boolean; tall: boolean }[][] = [];
  private crow = 0; private bugs = Array.from({ length: 12 }, (_, i) => ({ x: 0, y: 0, a: i * 1.7, on: false })); private fly: [number, number] | null = null;
  constructor(readonly r: Renderer) {}

  /** Shows another village. */
  open(w: World) {
    this.world = w; this.ground = new Ground(w); this.r.setGround(this.ground.image); this.bits = []; this.pops.clear(); this.shakes.clear(); this.crow = w.s.crow.here ? 9 : 0; this.fly = null; this.purr = 0; this.feast = 0;
    this.x = w.boot.x + 1.5; this.y = w.boot.y + 1.5;
    const s = w.size, at = (x: number, y: number) => this.ground!.land(x, y); this.wild = [];
    for (let y = -RIM; y < s + RIM; y++) {
      const row: View['wild'][number] = [];
      for (let x = -RIM; x < s + RIM; x++) {
        if (at(x, y) !== T.Dickicht) continue; const q = hash2(x, y, 51), deep = at(x, y - 1) === T.Dickicht && at(x, y - 2) === T.Dickicht && at(x, y - 3) === T.Dickicht, wide = deep && at(x - 1, y) === T.Dickicht && at(x + 1, y) === T.Dickicht;
        if (wide && q > 0.955) row.push({ x: x + 0.5, y: y + 0.6, f: Math.floor(hash2(x, y, 52) * 8), big: true, tall: false });
        else if (q < 0.62) row.push({ x: x + 0.2 + hash2(x, y, 53) * 0.6, y: y + 0.4 + hash2(x, y, 54) * 0.5, f: deep ? (hash2(x, y, 55) < 0.6 ? Math.floor(q * 40) % 3 : 3 + (Math.floor(q * 90) % 4)) : 3 + (Math.floor(q * 90) % 2), big: false, tall: deep });
      }
      this.wild.push(row);
    }
  }
  /** Glides to a place. */
  goTo(x: number, y: number) { this.fly = [x, y]; }
  hold() { this.fly = null; }
  toWorld(x: number, y: number): [number, number] { return [(x + this.r.camX) / TILE, (y + this.r.camY) / TILE]; }
  toScreen(x: number, y: number): [number, number] { return [x * TILE - this.r.camX, y * TILE - this.r.camY]; }
  keepIn() { const s = this.world?.size ?? 40; this.x = clamp(this.x, 1.5, s - 1.5); this.y = clamp(this.y, 1.5, s - 1.5); }
  private still(sheet: string, frame = 0) { const c = Object.values(this.r.atlas.json.sheets[sheet].clips)[0].frames[0]; return c[Math.min(c.length - 1, frame)]; }
  ware(id: string) { return this.still('ware', Math.max(0, ICONS.indexOf(id))); }

  /* ------------------------------------------------ little bits that fly about */
  bit(b: Partial<Bit> & { x: number; y: number; c: Rgb }) { if (this.bits.length < 420) this.bits.push({ z: 0, vx: 0, vy: 0, vz: 0, g: 0, t: 0, life: 0.6, size: 1, ...b }); }
  sees(x: number, y: number, m = 1) { return Math.abs(x - this.x) * TILE < this.w / 2 + m * TILE && Math.abs(y - this.y) * TILE < this.h / 2 + m * TILE; }
  burst(x: number, y: number, c: Rgb[], n: number, up = 60, wide = 26) { if (!this.sees(x, y)) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.3 + Math.random()) * wide; this.bit({ x: x * TILE, y: y * TILE, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, z: 3, vz: (0.5 + Math.random()) * up, g: 200, c: c[i % c.length], size: 1 + Math.floor(Math.random() * 2), life: 0.6 }); } }
  sparkle(x: number, y: number, n: number) { if (this.sees(x, y, 3)) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; this.bit({ x: x * TILE, y: y * TILE, vx: Math.cos(a) * 46, vy: Math.sin(a) * 34, c: i % 3 ? C.gold : C.white, kind: 'spark', life: 0.7 }); } }
  private float(x: number, y: number, icon: string, text = '') { if (this.sees(x, y)) this.bit({ x: x * TILE, y: y * TILE, vy: -15, c: C.white, kind: 'icon', icon, text, life: 1.1 }); }
  hearts(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.bit({ x: x * TILE + (Math.random() - 0.5) * 16, y: y * TILE - Math.random() * 8, vy: -16 - Math.random() * 14, c: C.pink, kind: 'heart', life: 0.9 }); }

  on(e: Ev) {
    const mid = (b: House): [number, number] => [b.x + bau(b.k).w / 2, b.y + bau(b.k).h - 0.5];
    switch (e.t) {
      case 'placed': this.pops.set(e.b.id, 0.35); this.burst(...mid(e.b), [C.dust, C.leaf], 12); break;
      case 'built': case 'up': { const [x, y] = mid(e.b), w = bau(e.b.k).w; this.pops.set(e.b.id, 0.5); this.burst(x, y, CONFETTI, w > 1 ? 24 : 8, 110, 50); this.sparkle(x, y - 0.8, w > 1 ? 14 : 7); break; }
      case 'stage': this.pops.set(e.b.id, 0.5); this.burst(...mid(e.b), CONFETTI, 30, 130, 60); break;
      case 'removed': this.burst(...mid(e.b), [C.dust, C.smoke], 18, 40, 40); break;
      case 'made': if (bau(e.b.k).takes || e.b.k === 'hafer' || e.b.k === 'minze') { const [x, y] = mid(e.b); this.float(x, y - 1.6, e.g, `+${e.n}`); this.pops.set(e.b.id, 0.25); } break;
      case 'stored': this.float(e.x, e.y - 1.1, e.g); break;
      case 'pick': { const t = Math.floor(e.y) * this.world!.size + Math.floor(e.x); this.shakes.set(t, 0.28); this.burst(e.x, e.y, e.k === 'fels' ? [C.stone] : e.k === 'puste' ? [C.white] : [C.leaf], 3, 45, 18); break; }
      case 'hammer': this.burst(e.x, e.y - 0.4, [C.wood, C.dust], 3, 50, 20); break;
      case 'fund': this.float(e.x, e.y - 0.8, 'knopf', `+${e.n}`); this.sparkle(e.x, e.y - 0.3, 14); break;
      case 'guest': {
        const g = e.g, big = g.k === 'kater'; if (e.what === 'hand') { if (big) this.purr = 1.6; this.hearts(g.x + (big ? (Math.random() - 0.5) * 4 : 0), g.y - (big ? 2.6 : 2.2), 2); }
        if (e.what === 'froh') { this.purr = 6; this.hearts(g.x, g.y - 2, 14); this.sparkle(g.x, g.y - 1.6, 18); this.burst(g.x, g.y - 1, CONFETTI, 26, 130, 60); }
        if (e.what === 'da' && big) this.burst(g.x, g.y, [C.dust, C.smoke], 26, 40, 70); break;
      }
      case 'fest': this.sparkle(e.b.x + 1, e.b.y + 1, 18); break;
      case 'born': if (e.b) this.hearts(e.w.x, e.w.y - 1, 2); break;
      case 'crow': this.crow = e.here ? 0.001 : -0.001; break;
      case 'wish': if (e.done) { const w = this.world!.s.folk.find((q) => q.id === e.wish.who); if (w) { this.hearts(w.x, w.y - 1, 8); this.sparkle(w.x, w.y - 0.6, 12); } } break;
    }
  }

  /* ------------------------------------------------ one picture */
  draw(dt: number, o: Shown) {
    const w = this.world!, { r } = this, vw = this.w, vh = this.h, s = w.size, season = w.season, snow = season === 'winter', dark = w.scene.dark ? 1 : Math.max(this.feast, clamp((w.hour - 0.66) / 0.1) * (1 - clamp((w.hour - 0.94) / 0.06)));
    this.feast = clamp(this.feast + (w.s.fest ? dt : -dt) * 0.6);
    this.t += dt; const time = this.t;
    if (this.fly) { this.x = damp(this.x, this.fly[0], 7, dt); this.y = damp(this.y, this.fly[1], 7, dt); if (Math.hypot(this.x - this.fly[0], this.y - this.fly[1]) < 0.05) this.fly = null; }
    this.keepIn();
    if (this.ground!.update(dt)) r.setGround(this.ground!.image);
    const cx = Math.round(this.x * TILE - vw / 2), cy = Math.round(this.y * TILE - vh / 2); r.begin(cx, cy); r.ground();
    const x0 = Math.floor(cx / TILE) - 1, y0 = Math.floor(cy / TILE) - 1, x1 = Math.ceil((cx + vw) / TILE) + 1, y1 = Math.ceil((cy + vh) / TILE) + 1, sees = (x: number, y: number, up = 1, m = 1) => x > x0 - m && x < x1 + m && y > y0 && y < y1 + up;
    const things: Thing[] = [], add = (y: number, draw: () => void) => things.push({ y, draw }), tail = snow ? '-winter' : '';
    const veil = o.ghost || o.brush ? 0.55 : 1;

    /* glints on the water */
    for (let y = Math.max(-RIM, y0); y < Math.min(s + RIM, y1); y++) for (let x = Math.max(-RIM, x0); x < Math.min(s + RIM, x1); x++) {
      if (this.ground!.land(x, y) !== T.Wasser || (x >= 0 && y >= 0 && x < s && y < s && w.ways[y * s + x])) continue;
      const q = hash2(x, y, 31); if (q > 0.55) continue; const p = (time * 0.33 + q * 7) % 1, len = Math.round(Math.sin(p * Math.PI) * (3 + q * 9));
      if (len > 1) r.rect((x + 0.2 + hash2(x, y, 32) * 0.6 + p * 0.25) * TILE, (y + 0.3 + q) * TILE, len, 1, C.glint, 0.75);
    }
    /* the thicket around the meadow */
    for (let y = Math.max(-RIM, y0); y < Math.min(s + RIM, y1 + 3); y++) for (const p of this.wild[y + RIM] ?? []) if (p.x > x0 - 2 && p.x < x1 + 2) {
      const sway = p.tall && Math.sin(time * (w.s.weather === 'wind' ? 3 : 1.2) + p.x * 0.8) > 0.6 ? 1 : 0; add(p.y, () => r.sprite(this.still((p.big ? 'gross' : 'wild') + tail, p.f), p.x * TILE + sway, p.y * TILE));
    }
    /* plants, pebbles and lost things */
    for (const [t, d] of w.nodes) {
      const x = (t % s) + 0.5, y = Math.floor(t / s) + 0.78; if (!sees(x, y, 2)) continue;
      const look = Math.floor(hash2(t, 1, 61) * 2), q = this.shakes.get(t) ?? 0, dx = q > 0 ? Math.round(Math.sin(q * 60) * 1.4) : d.k !== 'fels' && d.k !== 'fund' && Math.sin(time * 1.4 + x + y) > 0.8 ? 1 : 0;
      let f: number; if (d.k === 'fund') f = this.still('fund', Math.floor(hash2(t, 2, 61) * 6)); else if (d.k === 'fels') f = this.still('fels' + tail, Math.floor(hash2(t, 2, 61) * 3)); else { const st = d.n >= NODES[d.k].n * 0.6 ? 0 : d.n > 0 ? 1 : 2, rest = snow && d.k !== 'busch'; f = this.still(d.k + (snow ? '-winter' : d.k === 'busch' && season === 'herbst' ? '-herbst' : ''), look * 3 + (rest ? 2 : st)); }
      r.disc(x * TILE, y * TILE - 1, d.k === 'fund' ? 5 : 8, 3, SHADOW, 0.16);
      add(y, () => r.sprite(f, x * TILE + dx, y * TILE, { alpha: d.k === 'fund' ? 1 : veil }));
      if (d.k === 'fund' && Math.random() < dt * 1.1) this.bit({ x: (x + Math.random() - 0.5) * TILE, y: y * TILE - Math.random() * 9, c: C.white, kind: 'spark', life: 0.6 });
    }
    for (const m of [this.shakes, this.pops]) for (const [k, v] of m) if (v - dt <= 0) m.delete(k); else m.set(k, v - dt);

    for (const h of w.s.houses) if (sees(h.x + 1, h.y + 1, 6, 4)) this.house(w, h, dt, add, o, dark, tail, veil);
    this.folk(w, dt, add, o, sees); this.guest(w, dt, add, o, dark); if (w.s.fest) this.party(w, dt);
    if (w.scene.dark) for (let i = 0; i < 9; i++) { const x = hash2(i, 1, 71) * s, y = hash2(i, 2, 71) * s; if (w.land.ground[Math.floor(y) * s + Math.floor(x)] !== T.Wasser && !w.occ[Math.floor(y) * s + Math.floor(x)] && sees(x, y, 7, 5)) add(y + 0.3, () => r.sprite(this.still('rhabarber', i % 2), x * TILE, (y + 0.3) * TILE, { alpha: 0.55 * veil })); }
    things.sort((a, b) => a.y - b.y); for (const t of things) t.draw();
    this.kora(w, dt); this.insects(w, dt, cx, cy, dark); this.particles(dt);
    r.onTop(() => { this.marks(w, o); this.sky(w, dt, cx, cy); });

    let i = 1; while (i < DAY.length - 1 && DAY[i][0] < w.hour) i++;
    const [a, p] = DAY[i - 1], [b, q] = DAY[i], k = clamp((w.hour - a) / (b - a)), wet = snow ? [0.97, 0.99, 1.04] : w.s.weather === 'regen' ? [0.82, 0.88, 0.98] : [1, 1, 1], lit = o.ghost && w.scene.dark ? 0.12 : 0;
    const amb: Rgb = w.scene.dark ? [0.3 + lit, 0.38 + lit, 0.5 + lit] : [lerp(p[0], q[0], k) * wet[0], lerp(p[1], q[1], k) * wet[1], lerp(p[2], q[2], k) * wet[2]];
    const f = w.scene.dark ? 0 : this.feast;
    r.end({ ambient: [lerp(amb[0], 0.46, f), lerp(amb[1], 0.42, f), lerp(amb[2], 0.72, f)], haze: [0.05, 0.03, 0.02], vignette: 0.1 + dark * 0.24 });
  }

  private house(w: World, h: House, dt: number, add: (y: number, f: () => void) => void, o: Shown, dark: number, tail: string, veil: number) {
    const { r } = this, b = bau(h.k), x = (h.x + b.w / 2) * TILE, y = (h.y + b.h) * TILE - 2, sort = h.y + b.h - 0.32, time = this.t, pop = this.pops.get(h.id) ?? 0, moving = o.ghost?.id === h.id, lamp = (dx: number, dy: number, rad: number, p: number, c = C.warm) => { if (dark > 0.02) r.light(x + dx, y - dy, rad, c, p * dark, 0.6); };
    let sx = 1, sy = 1; if (pop > 0) { const q = Math.sin(pop * 26) * pop * 0.34; sx += q; sy -= q; } else if (h.hum > 0) { const q = Math.sin(time * 11 + h.id) * 0.022; sx += q; sy -= q; }
    const alpha = moving ? 0.35 : veil, sprite = (n: string, frame: number, dy = 0, extra = 0) => add(sort + extra, () => r.sprite(this.still(n, frame), x, y - dy, { sx, sy, alpha }));
    const anim = (n: string, on: boolean) => { const c = Object.values(r.atlas.json.sheets[n].clips)[0]; return on ? Math.floor(time * c.fps + h.id) % c.frames[0].length : 0; };
    if (b.kind === 'feld') {
      const f = h.grow >= 1 ? 3 : h.grow > 0.62 ? 2 : h.grow > 0.28 ? 1 : 0;
      if (h.ok) { if (h.sown) for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { if (i === 2 && (j === 2 || j === 3)) continue; const gx = x + (i - 2) * 9, gy = h.y * TILE + 7 + j * 8, sway = Math.sin(time * 1.6 + i + j * 0.6) > 0.75 ? 1 : 0; add(gy / TILE, () => r.sprite(this.still(h.k, f), gx + sway, gy, { alpha, tint: tail ? [0.86, 0.9, 1] : undefined })); } add(h.y + 1.95, () => r.sprite(this.still(`vogelscheuche${tail}`), x, (h.y + 1.95) * TILE, { alpha })); }
      else sprite(`baustelle-3${tail}`, 0);
    } else {
      r.disc(x + 1, y - b.h * 5, b.w * 8 + 1, b.h * 5 + 1, SHADOW, 0.24);
      if (b.kind === 'wunder' && (h.ok || h.tier > 1)) {
        if (!h.ok) sprite(`baustelle-3${tail}`, 0, 0, -0.1);
        const up = h.k === 'ballon' && h.ok ? Math.sin(clamp((w.hour - 0.5) / 0.4) * Math.PI) : 0;
        if (up > 0) { const fx = Math.sin(clamp((w.hour - 0.5) / 0.4) * Math.PI * 2) * 60 * up; add(sort + 3, () => r.sprite(this.still('ballonfahrt'), x + fx, y - up * 62 - Math.sin(time) * 2, { alpha })); }
        else sprite(h.k + tail, h.ok ? 3 : h.tier - 1, h.k === 'ballon' && h.ok ? Math.round(Math.max(0, Math.sin(time * 1.3))) : 0);
      } else if (!h.ok) sprite(`baustelle-${b.w}${tail}`, 0);
      else if (h.k === 'haus') sprite(`haus-${h.tier}${tail}`, 0); else sprite(h.k + tail, anim(h.k + tail, LIVELY.has(h.k) || h.hum > 0));
    }
    if (h.ok && !moving) {
      const homey = h.k === 'haus' || h.k === 'stiefel', n = h.k === 'haus' ? `haus-${h.tier}` : h.k;
      if (homey) lamp(0, 10, 42, 0.75); else if (h.k === 'laterne') { lamp(0, 10, 78, 0.95, C.glow); } else if (h.k === 'kerzler') lamp(0, 38, 58, 0.9); else if (h.k === 'feuer') lamp(0, 14, (w.s.fest?.b === h.id ? 132 : 92) + Math.sin(time * 9) * 3, 1); else if (h.k === 'schneekugel') lamp(0, 18, 52, 0.8, C.glint); else if (h.k === 'leuchtturm') { lamp(0, 92, 100, 1.1); const a = time * 0.7; for (let i = 1; i < 5; i++) lamp(Math.cos(a) * i * 34, 60 + Math.sin(a) * i * 20 - i * 14, 26 + i * 8, 0.6, C.pale); } else if (h.k === 'lichterbaum') for (let i = 0; i < 4; i++) lamp([-18, 16, -6, 4][i], [22, 30, 48, 68][i], 52, 0.55 + Math.sin(time * 5 + i * 2) * 0.12, i % 2 ? C.warm : C.pink); else if (b.jobs) lamp(0, 9, 26, 0.5);
      const m = SMOKE[n]; if (m && (h.hum > 0 || (homey && (dark > 0.2 || tail) && !(h.id % 2))) && Math.random() < dt * 2.4) this.bit({ x: x + m[0], y: y - m[1], vy: -9, vx: 3, c: C.smoke, kind: 'smoke', size: 1.4, life: 1.5 });
      if (h.k === 'feuer' && Math.random() < dt * (w.s.fest ? 12 : 3)) this.bit({ x: x + (Math.random() - 0.5) * 12, y: y - 20, vy: -26 - Math.random() * 16, vx: (Math.random() - 0.5) * 12, c: Math.random() < 0.5 ? C.gold : C.warm, life: 1.1 });
      if ((h.k === 'spieluhr' || h.k === 'feuer') && h.hum > 0 && Math.random() < dt * 2.2) this.bit({ x: x + (Math.random() - 0.5) * 22, y: y - 34, vy: -13, vx: (Math.random() - 0.5) * 10, c: CONFETTI[Math.floor(Math.random() * 5)], kind: 'note', life: 1.5 });
      if (h.k === 'murmeln' && !tail && Math.random() < dt * 9) this.bit({ x, y: y - 22, z: 0, vx: (Math.random() - 0.5) * 24, vz: 26, g: 130, c: C.glint, life: 0.5 });
      if (h.k === 'hummeln' && !tail && !dark) for (let i = 0; i < 4; i++) { const a = time * (0.8 + i * 0.17) + i * 2, px = x + Math.cos(a) * (20 + i * 7), py = y - 18 + Math.sin(a * 1.3) * (10 + i * 3), f = r.atlas.look('hummel', 'idle', time + i).frame; add((py + 16) / TILE, () => r.sprite(f, px, py - 6, { flip: Math.sin(a) < 0 })); }
    }
    /* what a house has to say */
    const top = this.r.atlas.size(this.still(h.ok && h.k !== 'hafer' && h.k !== 'minze' ? (h.k === 'haus' ? `haus-${h.tier}` : h.k) : 'baustelle-2', h.k === 'toaster' ? 0 : b.kind === 'wunder' ? 3 : 0)).oy;
    if (h.works && !moving) { const need = Object.values(h.works.need).reduce((a, n) => a + n!, 0), got = Object.values(h.works.got).reduce((a, n) => a + n!, 0), p = need ? (got / need) * 0.6 + (h.works.done / h.works.time) * 0.4 : h.works.done / h.works.time, wd = b.w * 11, ty = y - (b.kind === 'wunder' ? 70 : top) - 5; add(sort + 20, () => r.onTop(() => { r.rect(x, ty, wd + 4, 6, C.ink); r.rect(x, ty, wd + 2, 4, C.pale); if (p > 0.02) r.rect(x - wd / 2 - 1 + ((wd + 2) * p) / 2, ty, (wd + 2) * p, 4, C.leaf); })); }
    else if (!moving && !o.ghost && !o.brush && !o.quiet && h.ok) {
      const sign = h.off ? 'schlaf' : h.lack && w.s.t - h.seen > 7 ? ({ niemand: 'wusel', voll: 'kiste', winter: 'schnee', leer: 'frage' }[h.lack] ?? h.lack) : h.k === 'post' && w.s.crow.here ? 'knopf' : null;
      if (sign) this.bubble(x, y - top - 7, sign, !!h.lack && h.lack !== 'voll' && h.lack !== 'winter');
      else if (h.k === 'haus' && h.tier < 4 && !w.upBlocked(h)) { const f = this.ware('hoch'), by = y - top - 5 - Math.abs(Math.sin(time * 3 + h.id)) * 3; r.onTop(() => r.sprite(f, x, by)); }
      else if (h.k === 'haus' && h.glad < 0.35 && w.live(h).length) this.bubble(x, y - top - 7, w.needsOf(h).filter((n) => (h.mood[n] ?? 0) < 0.4).map((n) => ({ essen: 'beeren', tau: 'tau', brot: 'brot', musik: 'note', muetze: 'muetzen', tee: 'tee', bad: 'blase', marmelade: 'marmelade', kerzen: 'kerzen', lesen: 'buecher', waerme: 'feuer' })[n])[0] ?? 'herz', true);
    }
  }
  bubble(x: number, y: number, id: string, alarm = false) {
    const { r } = this, f = this.ware(id), b = Math.round(Math.sin(this.t * 3 + x) * 1.2);
    r.onTop(() => { r.disc(x, y + b, 10, 9, alarm ? C.bad : C.ink, 0.95); r.disc(x, y + b, 9, 8, C.pale); r.rect(x, y + b + 9, 4, 3, C.pale); r.sprite(f, Math.round(x), Math.round(y + b)); });
  }

  /* ------------------------------------------------ everybody */
  /** Whoever works indoors cannot be seen. */
  hidden(w: Wusel) { return w.steps[0]?.o === 'make'; }
  private folk(w: World, dt: number, add: (y: number, f: () => void) => void, o: Shown, sees: (x: number, y: number, up?: number, m?: number) => boolean) {
    const { r } = this, k = w.alpha, winter = w.winter, time = this.t;
    for (const p of w.s.folk) {
      const x = lerp(p.px, p.x, k), y = lerp(p.py, p.y, k); if (!sees(x, y) || this.hidden(p)) continue;
      const st = p.steps[0], job = p.job ? w.house(p.job) : undefined, bath = st?.o === 'visit' && st.k === 'bad', how = !st ? 'idle' : p.moving ? 'walk' : st.o === 'visit' ? (st.k === 'musik' ? 'dance' : 'sit') : st.o === 'rest' ? (st.how === 'look' ? 'idle' : st.how) : st.o === 'pick' || st.o === 'hammer' || st.o === 'plant' || st.o === 'field' ? 'work' : 'idle';
      const tt = time + p.id * 0.37, face = how === 'walk' || how === 'work' ? p.face : how === 'dance' ? time * 2 + p.id : Math.PI / 2, l = r.atlas.look(`wusel-${p.fur}`, how, tt, face), clip = r.atlas.json.sheets[`wusel-${p.fur}`].clips[how], frame = Math.floor(tt * clip.fps) % clip.frames[0].length;
      const px = Math.round(x * TILE), py = Math.round(y * TILE) - (bath ? 17 : 0), hat = st?.o === 'hammer' ? 'helm' : job ? HAT[job.k] : winter && (w.house(p.home)?.mood.muetze ?? 0) > 0.4 ? 'bommel' : undefined, bob = BOB[how][frame % BOB[how].length];
      if (!bath) r.disc(px, py - 1, 6, 2.4, SHADOW, 0.26);
      const h = hat && !bath ? r.atlas.look(`hut-${hat}`, 'idle', 0, face) : null, load = p.hold && !p.hold.paid ? this.ware(p.hold.g) : p.bag ? this.ware('kiste') : 0;
      add(y + (bath ? 0.4 : 0), () => { r.sprite(l.frame, px, py, { flip: l.flip }); if (h) r.sprite(h.frame, px, py - Math.round(bob), { flip: h.flip }); if (load) { r.sprite(load, px, py - 20 - Math.round(bob)); if ((p.hold?.n ?? 1) > 1) r.sprite(load, px + 2, py - 24 - Math.round(bob)); } });
      if (bath && Math.random() < dt * 2) this.bit({ x: px + (Math.random() - 0.5) * 14, y: py - 8, vy: -8, c: C.white, size: 2, life: 0.9 });
      if (o.who === p) r.onTop(() => { r.sprite(this.ware('herz'), px, py - 27 + Math.round(Math.sin(time * 4) * 2)); });
      if (w.s.wish?.who === p.id && !o.quiet && !o.ghost && !o.brush) this.bubble(px, py - 27, 'wunsch');
    }
  }
  /** Where a visitor can be touched, in tiles around its feet. */
  onGuest(g: Guest, x: number, y: number) { const [w, h] = { kater: [3.9, 3.7], igel: [2, 2.6], schnecke: [2.5, 3.6] }[g.k]; return Math.abs(x - g.x) < w && y < g.y + 0.5 && y > g.y - h; }
  private guest(w: World, dt: number, add: (y: number, f: () => void) => void, o: Shown, dark: number) {
    this.purr -= dt; const g = w.s.guest; if (!g) return; const { r } = this, x = Math.round(lerp(g.px, g.x, w.alpha) * TILE), y = Math.round(lerp(g.py, g.y, w.alpha) * TILE), time = this.t, walks = Math.hypot(g.x - g.px, g.y - g.py) > 0.001;
    const clip = g.k === 'kater' ? (g.phase !== 'da' ? 'walk' : this.purr > 0 ? 'purr' : 'sleep') : g.k === 'igel' ? (g.phase !== 'da' ? 'walk' : g.busy > 0 ? 'eat' : 'idle') : g.busy > 0 ? 'hide' : 'walk', l = r.atlas.look(g.k, clip, time), flip = !g.left;
    const wide = { kater: 58, igel: 27, schnecke: 34 }[g.k]; add(g.y - 0.3, () => { r.disc(x, y - 3, wide, g.k === 'kater' ? 13 : 8, SHADOW, 0.24); r.sprite(l.frame, x, y, { flip, alpha: o.ghost || o.brush ? 0.4 : 1 }); });
    if (dark > 0.02) r.light(x, y - 20, wide * 1.5, C.warm, dark * 0.5, 0.6);
    if (g.k === 'kater' && walks && Math.random() < dt * 9) this.bit({ x: x + (Math.random() - 0.5) * 80, y: y - 1, vy: -6, vx: (Math.random() - 0.5) * 14, c: C.dust, kind: 'smoke', size: 2, life: 0.7 });
    if (g.k === 'kater' && clip === 'purr' && Math.random() < dt * 3) this.bit({ x: x + (flip ? 34 : -34), y: y - 56, vy: -14, vx: (Math.random() - 0.5) * 16, c: CONFETTI[Math.floor(Math.random() * 5)], kind: 'note', life: 1.3 });
    if (g.k === 'schnecke') {
      if (Math.random() < dt * 5) this.bit({ x: x + (flip ? -30 : 30) * Math.random(), y: y - Math.random() * 3, c: Math.random() < 0.5 ? C.white : C.glint, kind: 'spark', life: 1.4 });
      // Two of them always get a ride.
      for (let i = 0; i < 2; i++) { const p = w.s.folk[i * 3]; if (!p) continue; const s = r.atlas.look(`wusel-${p.fur}`, clip === 'hide' ? 'dance' : 'sit', time + i * 0.4, clip === 'hide' ? time * 3 + i : flip ? 0 : Math.PI); add(g.y - 0.28 + i * 0.01, () => r.sprite(s.frame, x + (flip ? -1 : 1) * (7 + (i ? 7 : -7)), y - RIDE + i, { flip: s.flip })); }
    }
    if (o.quiet || o.ghost || o.brush || g.phase !== 'da') return;
    const top = { kater: this.purr > 0 ? 88 : 62, igel: 48, schnecke: 76 }[g.k], max = GUESTS[g.k].joy;
    if (g.k === 'igel') { if (!g.done) this.bubble(x, y - top, g.want!.g, w.stock(g.want!.g) < g.want!.n); }
    else if (!g.done && g.joy) r.onTop(() => { r.rect(x, y - top, 44, 7, C.ink); r.rect(x, y - top, 42, 5, C.pale); r.rect(x - 21 + (21 * g.joy) / max, y - top, (42 * g.joy) / max, 5, C.pink); });
    else if (!g.done) this.bubble(x + (g.k === 'kater' ? (flip ? 34 : -34) : 0), y - top, 'hand');
    else if (g.k === 'kater' && this.purr <= 0 && Math.random() < dt * 1.2) this.float(g.x + (flip ? 2.1 : -2.1), g.y - 3.4, 'schlaf');
  }
  /** Fireworks above the fire. */
  private party(w: World, dt: number) {
    const f = w.s.fest!, h = w.house(f.b); if (!h || f.t > FEST_TIME - 3) return; this.rocket -= dt; if (this.rocket > 0) return; this.rocket = 0.45 + Math.random() * 0.7;
    const side = Math.random() < 0.5 ? -1 : 1, x = (h.x + 1) * TILE + side * (26 + Math.random() * 66), y = (h.y - 1.5) * TILE - Math.random() * 74, c = CONFETTI[Math.floor(Math.random() * 5)], n = 26, big = 38 + Math.random() * 30;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, v = i % 2 ? big : big * 0.62; this.bit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? c : C.pale, kind: 'star', life: 1 + Math.random() * 0.5 }); }
    this.boom?.();
  }
  boom: (() => void) | null = null;
  private kora(w: World, dt: number) {
    const post = w.s.houses.find((h) => h.k === 'post' && h.ok), { r } = this; if (!post || !this.crow) return;
    const sx = (post.x + 1) * TILE - 9, sy = (post.y + 2) * TILE - 46;
    this.crow += Math.sign(this.crow) * dt; const go = this.crow < 0, q = Math.min(1, Math.abs(this.crow) / 2.2); if (go && q >= 1) { this.crow = 0; return; }
    const e = go ? q * q : 1 - (1 - q) * (1 - q), x = go ? sx - e * 230 : sx + (1 - e) * 230, y = go ? sy - e * 150 : sy - (1 - e) * 150, l = q < 1 ? r.atlas.look('kraehe', 'fly', this.t) : r.atlas.look('kraehe', 'idle', this.t);
    r.onTop(() => r.sprite(l.frame, x, y));
  }
  private insects(w: World, dt: number, cx: number, cy: number, dark: number) {
    const { r } = this; if (w.winter || w.s.weather === 'regen') return;
    for (const [i, b] of this.bugs.entries()) {
      if (!b.on || Math.abs(b.x - cx - this.w / 2) > this.w || Math.abs(b.y - cy - this.h / 2) > this.h) { b.x = cx + Math.random() * this.w; b.y = cy + Math.random() * this.h; b.on = true; }
      const fly = dark > 0.4; if (!fly && i > 4) continue;
      b.a += (Math.random() - 0.5) * dt * 9; b.x += Math.cos(b.a) * dt * (fly ? 9 : 20); b.y += Math.sin(b.a) * dt * (fly ? 6 : 13);
      if (fly) { const g = Math.max(0, Math.sin(this.t * 2 + i * 2.1)); if (g > 0.1) { r.onTop(() => r.rect(b.x, b.y, 2, 2, C.glow, g)); r.light(b.x, b.y, 22, C.glow, g * 0.7); } }
      else { const q = Math.abs(Math.sin(this.t * 13 + i)), c = CONFETTI[i], y = b.y - 10 + Math.sin(this.t * 3 + i) * 3; r.rect(b.x - 1 - q * 1.4, y, 1 + q * 2, 3, c); r.rect(b.x + 1 + q * 1.4, y, 1 + q * 2, 3, c); r.rect(b.x, y, 1, 3, C.ink); }
    }
  }
  private particles(dt: number) {
    const { r } = this; this.bits = this.bits.filter((b) => (b.t += dt) < b.life);
    for (const b of this.bits) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= b.g * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = 0; b.vx *= 0.8; b.vy *= 0.8; }
      const k = 1 - b.t / b.life, y = b.y - b.z, a = clamp(k * 3);
      if (b.kind === 'icon') { const f = this.ware(b.icon!), p = b.t < 0.12 ? 0.6 + b.t * 3.4 : 1; b.vy *= Math.exp(-2 * dt); r.onTop(() => { r.sprite(f, b.x, y, { sx: p, sy: p, alpha: a }); if (b.text) r.text(b.text, b.x + 8, y, { align: 0, alpha: a }); }); }
      else if (b.kind === 'heart') r.onTop(() => { r.rect(b.x - 1.5, y - 1, 3, 3, b.c, a); r.rect(b.x + 1.5, y - 1, 3, 3, b.c, a); r.rect(b.x, y + 1, 4, 2, b.c, a); r.rect(b.x, y + 2.5, 2, 1, b.c, a); });
      else if (b.kind === 'star') { b.vx *= Math.exp(-1.6 * dt); b.vy = b.vy * Math.exp(-1.6 * dt) + 16 * dt; r.onTop(() => { const q = k > 0.5 ? 2 : 1; r.rect(b.x, y, q, q, b.c, a); r.rect(b.x - b.vx * 0.05, y - b.vy * 0.05, 1, 1, b.c, a * 0.6); }); }
      else if (b.kind === 'note') r.onTop(() => { const x = b.x + Math.sin(b.t * 5) * 3; r.rect(x, y, 3, 3, b.c, a); r.rect(x + 1.5, y - 3, 1, 6, b.c, a); r.rect(x + 3, y - 5, 3, 2, b.c, a); });
      else if (b.kind === 'spark') r.onTop(() => { const q = Math.ceil(k * 3); r.rect(b.x, y, q * 2 - 1, 1, b.c, k); r.rect(b.x, y, 1, q * 2 - 1, b.c, k); });
      else if (b.kind === 'smoke') r.disc(b.x, y, b.size + (1 - k) * 5, b.size + (1 - k) * 4, b.c, k * 0.5);
      else r.rect(b.x, y, b.size, b.size, b.c, a);
    }
  }

  /* ------------------------------------------------ helpers for building */
  private marks(w: World, o: Shown) {
    const { r } = this, area = (k: BauId, x: number, y: number) => {
      const b = bau(k), mx = x + b.w / 2, my = y + b.h / 2, rad = b.radius ?? b.lamp ?? (b.charm ? 5.5 + b.charm * 0.4 : 0); if (!rad) return;
      r.ring(mx * TILE, my * TILE, rad * TILE, rad * TILE, C.white, 0.5, 1.5); r.disc(mx * TILE, my * TILE, rad * TILE, rad * TILE, C.white, 0.09);
      const n = b.node ?? (k === 'gaertner' ? w.house(o.ghost?.id ?? o.sel?.id ?? 0)?.plant : undefined); if (n) for (const t of w.nodesNear(n, mx, my, rad)) r.ring(((t % w.size) + 0.5) * TILE, (Math.floor(t / w.size) + 0.6) * TILE, 8, 6, C.gold, 0.95, 1.5);
      if (b.charm && !b.node) for (const h of w.s.houses) if (h.k === 'haus' && Math.hypot(h.x + 1 - mx, h.y + 1 - my) <= rad) r.ring((h.x + 1) * TILE, (h.y + 1.5) * TILE, 15, 9, C.pink, 0.95, 1.5);
    };
    if (o.ghost) {
      const g = o.ghost, way = isWay(g.p), b = way ? { w: 1, h: 1 } : bau(g.p as BauId), c = g.ok ? C.good : C.bad, x = (g.x + b.w / 2) * TILE, y = (g.y + b.h / 2) * TILE;
      if (!way) area(g.p as BauId, g.x, g.y);
      if (w.scene.dark) for (const [a, d, q] of w.lamps) r.ring(a * TILE, d * TILE, q * TILE, q * TILE, C.glow, 0.55, 1.5);
      for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) r.rect((g.x + i + 0.5) * TILE, (g.y + j + 0.5) * TILE, 15, 15, c, 0.5);
      if (!way) { const h = g.id ? w.house(g.id) : undefined, id = g.p as BauId, n = id === 'haus' ? `haus-${h?.tier ?? 1}` : id === 'hafer' || id === 'minze' ? 'vogelscheuche' : id; r.sprite(this.still(n, bau(id).kind === 'wunder' ? 3 : 0), x, (g.y + b.h) * TILE - 2 - Math.abs(Math.sin(this.t * 4)) * 2, { alpha: 0.88, tint: g.ok ? undefined : [1, 0.62, 0.6] }); }
      const q = Math.sin(this.t * 5) > 0 ? 1 : 0, hw = b.w * 8 + 2 + q, hh = b.h * 8 + 2 + q; for (const i of [-1, 1]) for (const j of [-1, 1]) { r.rect(x + i * (hw - 2), y + j * hh, 6, 2, C.white); r.rect(x + i * hw, y + j * (hh - 2), 2, 6, C.white); }
    } else if (o.sel) {
      const h = o.sel, b = bau(h.k), x = (h.x + b.w / 2) * TILE, y = (h.y + b.h / 2) * TILE, q = Math.sin(this.t * 5) > 0 ? 1 : 0, hw = b.w * 8 + 2 + q, hh = b.h * 8 + 2 + q; area(h.k, h.x, h.y);
      for (const i of [-1, 1]) for (const j of [-1, 1]) { r.rect(x + i * (hw - 3), y + j * hh, 7, 2, C.white); r.rect(x + i * hw, y + j * (hh - 3), 2, 7, C.white); }
    }
  }
  private sky(w: World, dt: number, cx: number, cy: number) {
    const { r } = this, vw = this.w, vh = this.h, season = w.season, snow = season === 'winter', weather = w.s.weather, space = (vw * vh) / 100000;
    const fall = (n: number, seed: number, vx: number, vy: number, f: (x: number, y: number, z: number, q: number) => void) => { for (let i = 0; i < n; i++) { const q = hash2(i, seed, 1), z = 0.6 + hash2(i, seed, 4) * 0.6, x = hash2(i, seed, 2) * (vw + 40) + this.t * vx * z - cx * 0.9 * z, y = q * (vh + 40) + this.t * vy * z - cy * 0.9 * z; f((((x % (vw + 40)) + vw + 40) % (vw + 40)) - 20, (((y % (vh + 40)) + vh + 40) % (vh + 40)) - 20, z, q); } };
    if (w.scene.dark) return;
    if (snow) fall(Math.round((weather === 'sonne' ? 34 : 120) * space), 2, weather === 'wind' ? -60 : -9, 26, (x, y, z, q) => r.rectAt(x + Math.sin(this.t * 1.3 + q * 40) * 6, y, z > 0.95 ? 2 : 1, z > 0.95 ? 2 : 1, C.white, 0.9));
    else if (weather === 'regen') { fall(Math.round(100 * space), 1, -34, 330, (x, y, z) => r.rectAt(x, y, 1, Math.round(5 * z + 2), C.glint, 0.4 * z)); if (Math.random() < dt * 40) this.bit({ x: cx + Math.random() * vw, y: cy + Math.random() * vh, z: 1, vz: 24, g: 160, c: C.glint, life: 0.2 }); }
    if (!snow && (weather === 'wind' || season === 'herbst' || season === 'fruehling') && weather !== 'regen') { const gust = weather === 'wind'; fall(Math.round((gust ? 32 : 7) * space), 3, gust ? -95 : -16, gust ? 26 : 15, (x, y, _z, q) => { const a = this.t * 3 + q * 30; r.rectAt(x + Math.sin(a) * 7, y + Math.cos(a * 0.7) * 4, Math.sin(a) > 0 ? 3 : 2, Math.sin(a) > 0 ? 2 : 3, LEAVES[season][Math.floor(q * 9) % 2], 0.95); }); if (gust) for (let i = 0; i < 4; i++) { const p = (this.t * 0.5 + i * 0.29) % 1, y = hash2(i, Math.floor(this.t * 0.5 + i * 0.29), 7) * vh; r.rectAt(vw * (1.2 - p * 1.6), y, 40 * Math.sin(p * Math.PI), 1, C.white, 0.35); } }
  }
}

