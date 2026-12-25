import { Renderer, TAU, clamp, damp, hash2, rgb, type Rgb, type Viewport } from '@kit';
import { H, SKY_LINE, W, type WorldId } from '../sim/data';
import type { Prop, SimEvent, World, Zone } from '../sim/world';
import { CELL, COL, ROW, SKY, TILE_H, TILE_W, paintBullets, paintDust, paintPuddle, paintSky, turnOf } from './paint';

const WHITE: Rgb = [1, 1, 1], GOLD = rgb('#ffd84a'), FOAM = rgb('#e6f7ff'), AQUA = rgb('#7fd8f5'), DARK = rgb('#1c1030'), PINK = rgb('#ff5f8f');
const CLOTH = ['#ffe07a', '#ff9fb4', '#8ef0d0', '#9cc2ff'].map(rgb);
interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; kind: 'blase' | 'funke' | 'schaum' | 'stern' | 'ring'; c: Rgb; r: number }
interface Word { x: number; y: number; s: string; age: number; c: Rgb; big: boolean; life: number }

export class View {
  /** Where the field's corner sits on the screen. */
  ox = 0; oy = 0;
  freeze = 0; slow = 0;
  private bits: Bit[] = []; private words: Word[] = []; private ghosts: { x: number; y: number; frame: number; age: number }[] = [];
  private t = 0; private scroll = 0; private shake = 0; private theme: WorldId | null = null; private clean = 0; private flash = 0; private speed = 1;
  private painted = new Map<WorldId, [ImageData, ImageData]>();

  constructor(readonly r: Renderer, private screen: Viewport) { r.setImage('kugeln', paintBullets()); r.setImage('pfuetze', paintPuddle()); }

  reset(w: World) {
    this.bits = []; this.words = []; this.ghosts = []; this.shake = this.flash = this.freeze = this.slow = 0; this.clean = w.progress * 0.9;
    this.setTheme(w.theme);
  }
  setTheme(id: WorldId) {
    if (this.theme === id) return;
    this.theme = id;
    const seed = id.length * 7 + id.charCodeAt(0);
    if (!this.painted.has(id)) this.painted.set(id, [paintSky(id, seed), paintDust(id, seed)]);
    const [sky, dust] = this.painted.get(id)!;
    this.r.setImage('himmel', sky); this.r.setImage('dreck', dust);
  }

  /** The field sits high, so the thumb has room below it. */
  private place(w: World) {
    const { width, height, safe } = this.screen, room = height - safe.top - safe.bottom;
    this.ox = Math.round((width - W) / 2);
    this.oy = room >= H ? Math.round(safe.top + Math.min(24, (room - H) * 0.5)) : Math.round(safe.top - (H - room) * clamp((w.y - 60) / (H - 100)));
  }

  private add(b: Partial<Bit> & Pick<Bit, 'x' | 'y' | 'kind'>) { if (this.bits.length < 420) this.bits.push({ vx: 0, vy: 0, age: 0, life: 0.6, c: WHITE, r: 3, ...b }); }
  private splash(x: number, y: number, n: number, v = 80, big = 1) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.3 + Math.random() * 0.8), k = i % 3; this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, kind: k === 0 ? 'funke' : k === 1 ? 'blase' : 'schaum', life: 0.35 + Math.random() * 0.45, r: (1.5 + Math.random() * 3) * big, c: k === 0 ? GOLD : FOAM }); }
  }
  say(x: number, y: number, s: string, c: Rgb = WHITE, big = false) { if (this.words.length < 24) { const half = this.r.measure(s) / 2 + 3; this.words.push({ x: clamp(x, half, W - half), y, s, age: 0, c, big, life: big ? 1.3 : 0.8 }); } }

  on(e: SimEvent, w: World) {
    switch (e.t) {
      case 'section': if (this.theme !== w.theme) { this.setTheme(w.theme); this.flash = 0.45; } break;
      case 'split': if (Math.random() < 0.4) this.add({ x: e.x, y: e.y - 6, vx: (Math.random() - 0.5) * 150, vy: -80, kind: 'funke', life: 0.25, r: 2, c: CLOTH[Math.floor(Math.random() * 4)] }); break;
      case 'burst': {
        const fluff = e.kind === 'fluse';
        this.splash(e.x, e.y, fluff ? 26 : 14, fluff ? 130 : 90, 1.2); this.add({ x: e.x, y: e.y, kind: 'ring', r: fluff ? 60 : 24, life: 0.35, c: e.kind === 'eis' ? AQUA : FOAM });
        if (fluff && e.n > 2) this.say(e.x, e.y - 10, `${e.n} Kleckse gefangen!`, GOLD, true);
        if (fluff) this.shake = Math.max(this.shake, 2.5); break;
      }
      case 'hit': if (Math.random() < 0.5) this.add({ x: e.x + (Math.random() - 0.5) * 6, y: e.y, vx: (Math.random() - 0.5) * 70, vy: 20 + Math.random() * 40, kind: 'schaum', life: 0.22, r: 1.8, c: FOAM }); break;
      case 'pop': {
        this.splash(e.x, e.y, e.big ? 46 : 11, e.big ? 170 : 85, e.big ? 1.6 : 1); this.add({ x: e.x, y: e.y, kind: 'ring', r: e.big ? 60 : 20, life: e.big ? 0.5 : 0.25, c: FOAM });
        const look = this.r.atlas.look(e.kind, 'move', this.t); this.ghosts.push({ x: e.x, y: e.y, frame: look.frame, age: 0 });
        if (e.big) { this.shake = 6; this.freeze = 0.07; this.flash = 0.25; this.say(e.x, e.y, e.points.toLocaleString('de-DE'), GOLD, true); } break;
      }
      case 'group': this.say(e.x, e.y - 8, `Blitzblank! +${e.points.toLocaleString('de-DE')}`, rgb('#9dfbe6'), true); break;
      case 'graze': for (let i = 0; i < 3; i++) this.add({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 130, kind: 'funke', life: 0.22, r: 1.5, c: rgb('#ffe9ff') }); break;
      case 'pick': if (e.kind !== 'stern') { this.splash(e.x, e.y, 14, 90); if (e.kind === 'gold') this.say(e.x, e.y - 12, 'Sternstück!', GOLD, true); else if (e.kind === 'herz') this.say(e.x, e.y - 12, 'Herz!', PINK, true); else if (e.kind === 'schaum') this.say(e.x, e.y - 12, 'Schaum!', AQUA, true); } break;
      case 'power': this.say(w.x, w.y - 26, e.n >= 5 ? 'Volle Seife!' : 'Mehr Seife!', rgb('#a9ffe9'), true); break;
      case 'ouch': this.splash(e.x, e.y, 30, 150, 1.4); this.add({ x: e.x, y: e.y, kind: 'ring', r: 90, life: 0.4, c: PINK }); this.shake = 9; this.freeze = 0.12; this.flash = 0.3; break;
      case 'dead': this.slow = 1.2; this.splash(w.x, w.y, 40, 190, 1.6); break;
      case 'special': this.flash = 0.35; this.shake = 5; break;
      case 'boss': this.shake = 4; break;
      case 'phase': this.splash(e.x, e.y, 60, 210, 1.7); this.shake = 9; this.freeze = 0.12; this.flash = 0.4; if (e.clean && w.stage.sections[w.section]?.gold) this.say(e.x, e.y + 30, 'Ohne Treffer!', GOLD, true); break;
      case 'bossdown': for (let i = 0; i < 3; i++) this.splash(e.x + (i - 1) * 24, e.y, 60, 240, 2); this.shake = 14; this.freeze = 0.2; this.slow = 1.4; this.flash = 0.7; break;
      case 'won': this.flash = 0.35; break;
    }
  }

  /* ------------------------------------------------------------ layers */

  private backdrop(w: World, dt: number) {
    const { r } = this, { width, height } = this.screen, id = this.theme!, c = this.clean;
    this.scroll += dt * (26 + (w.phase === 'won' ? 160 : 0)) * this.speed;
    const tile = (name: string, y: number, alpha: number) => { const off = ((Math.floor(y) % TILE_H) + TILE_H) % TILE_H; for (let ty = off - TILE_H; ty < height; ty += TILE_H) for (let tx = Math.floor((width % TILE_W) / 2) - TILE_W; tx < width; tx += TILE_W) r.imageAt(name, 0, 0, TILE_W, TILE_H, tx, ty, { alpha }); };
    tile('himmel', this.scroll * 0.35, 1);
    // Clean skies have more and brighter stars.
    const star = rgb(SKY[id].star), n = Math.round(26 + 70 * c);
    for (let i = 0; i < n; i++) {
      const far = 0.35 + hash2(i, 3) * 0.5, x = Math.floor(hash2(i, 1) * width), y = Math.floor((hash2(i, 2) * (height + 20) + this.scroll * far * 1.3) % (height + 20)) - 10, tw = 0.35 + 0.65 * Math.abs(Math.sin(this.t * (0.7 + hash2(i, 5)) + i)), a = tw * (0.45 + 0.55 * c);
      r.rectAt(x, y, 1, 1, star, a);
      if (hash2(i, 4) > 0.8 - c * 0.25 && tw > 0.6) { r.rectAt(x - 1, y, 3, 1, star, a * 0.55); r.rectAt(x, y - 1, 1, 3, star, a * 0.55); }
    }
    // Two pieces of scenery take turns, dim enough to stay behind everything.
    const span = height + 420;
    for (let i = 0; i < 2; i++) {
      const y = ((this.scroll * 0.62 + i * span * 0.5 + 200) % span) - 110, lap = Math.floor((this.scroll * 0.62 + i * span * 0.5 + 200) / span), side = hash2(i, lap, 7), look = r.atlas.look(`deko-${id}-${i}`, 'move', 0);
      r.spriteAt(look.frame, width * (side < 0.5 ? 0.08 + side * 0.36 : 0.72 + (side - 0.5) * 0.4), y, { tint: [0.5, 0.5, 0.64], alpha: 0.92, flip: side > 0.5 });
    }
    tile('dreck', this.scroll * 0.9, 0.62 * (1 - c));
  }

  private zone(z: Zone) {
    const { r } = this, u = z.age / z.life, fade = clamp((1 - u) * 5);
    const suds = (x: number, y: number, s: number, a = 0.95) => { r.disc(x, y, s, s, AQUA, a * 0.5); r.disc(x - 0.5, y - 0.8, s - 1, s - 1, WHITE, a); };
    if (z.kind === 'guss') { for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + z.age, s = 5 + ((i * 7) % 5); suds(z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r, s, 0.9 * fade); } r.ring(z.x, z.y, z.r * 0.86, z.r * 0.86, AQUA, 0.5 * fade, 6); r.ring(z.x, z.y, z.r * 0.7, z.r * 0.7, FOAM, 0.25 * fade, 3); }
    else if (z.kind === 'kuppel') { const s = Math.min(1, z.age * 6); r.disc(z.x, z.y, z.r * s, z.r * s, AQUA, 0.16 * fade); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + z.a * 0.06, k = 5 + ((i * 5) % 4) + Math.sin(this.t * 6 + i); suds(z.x + Math.cos(a) * z.r * s, z.y + Math.sin(a) * z.r * s, k, (u > 0.75 && Math.floor(this.t * 12) % 2 ? 0.35 : 0.95) * fade); } }
    else if (z.kind === 'wirbel') for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + z.a, k = i % 2 ? 1 : 0.8, x = z.x + Math.cos(a) * z.r * k, y = z.y + Math.sin(a) * z.r * k; this.cell(turnOf(a) + COL.nadel, ROW.borste, x, y, fade); if (i % 4 === 0) suds(z.x + Math.cos(a) * z.r * 1.1, z.y + Math.sin(a) * z.r * 1.1, 3.5, fade * 0.8); }
    else if (z.kind === 'lappen') { const c = CLOTH[z.hue]; r.rect(z.x + 1, z.y + 1, 17, 15, DARK, 0.6 * fade, z.a); r.rect(z.x, z.y, 16, 14, c, fade, z.a); r.rect(z.x, z.y, 10, 2, WHITE, 0.7 * fade, z.a); r.rect(z.x, z.y, 2, 9, WHITE, 0.5 * fade, z.a); for (let i = 1; i < 5; i++) suds(z.x - Math.cos(z.a) * i * 7, z.y - Math.sin(z.a) * i * 7, 5 - i, fade * 0.7); }
    else { const wide = this.screen.width; r.rect(W / 2, z.y + 26, wide, 44, AQUA, 0.22); for (let i = -2; i < 26; i++) suds((i + 0.5) * (W / 24), z.y + 10 + Math.sin(this.t * 14 + i * 2) * 3, 5 + (i % 3), 0.9); r.rect(W / 2, z.y - 1, wide, 5, rgb('#3d3a5c')); r.rect(W / 2, z.y - 5, wide, 5, rgb('#c3d3ea')); r.rect(W / 2, z.y - 6, wide, 1, WHITE); }
  }
  private thing(p: Prop, k: number) {
    const { r } = this, x = p.x + (p.x - p.px) * k, y = p.y + (p.y - p.py) * k;
    if (p.kind === 'pfuetze') { r.image('pfuetze', 0, 0, 96, 96, Math.round(x) - 48, Math.round(y) - 48, {}); return; }
    if (p.kind === 'sog') {
      // Arms that wind inwards, brighter the more the whirl has swallowed.
      for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 13; i++) { const u = i / 13, a = arm * (TAU / 4) - this.t * 2.2 + u * 3.4, d = 74 * (1 - u) + 9; r.disc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.4 + u * 2.2, 1.4 + u * 2.2, u > 0.6 ? rgb('#ff9ff0') : rgb('#9a7bff'), 0.35 + u * 0.55); }
      r.disc(x, y, 12 + p.flash * 2, 12 + p.flash * 2, rgb('#ff9ff0'), 0.9); r.disc(x, y, 10, 10, rgb('#160a2c'), 1); return;
    }
    r.sprite(r.atlas.look(`g-${p.kind}`, 'move', this.t + p.id * 0.7).frame, x, y, { sx: p.kind === 'fluse' ? p.r / 14 : 1, sy: p.kind === 'fluse' ? p.r / 14 : 1, flash: p.flash * 0.3, tint: p.flash > 0 ? WHITE : undefined });
  }
  private cell(col: number, row: number, x: number, y: number, alpha = 1) { this.r.image('kugeln', col * CELL, row * CELL, CELL, CELL, Math.round(x) - CELL / 2, Math.round(y) - CELL / 2, { alpha, glow: 1 }); }

  /* ------------------------------------------------------------ one picture */

  /** `still` is the speed of time, `lift` moves the picture up behind the title. */
  draw(w: World, alpha: number, dt: number, o: { hud: boolean; still: number; lift?: number }) {
    const { r } = this, { atlas } = r;
    this.t += dt; this.place(w);
    this.speed = damp(this.speed, o.still, 8, dt);
    this.clean = damp(this.clean, w.phase === 'won' ? 1 : w.progress * 0.9, 1.4, dt);
    this.shake = Math.max(0, this.shake - dt * 26); this.flash = Math.max(0, this.flash - dt * 1.6);
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake, k = alpha * this.speed;
    r.begin(-this.ox + sx, -this.oy + sy + (o.lift ?? 0));
    this.backdrop(w, dt);

    // The line above which all stars come by themselves; only while there are some to fetch.
    if (o.hud && w.items.length > 6) for (let i = 0; i < 18; i++) r.rect(i * 12 + 6, SKY_LINE, 5, 1, GOLD, w.y < SKY_LINE ? 0.6 : 0.22);

    for (const p of w.props) if (p.kind === 'pfuetze' || p.kind === 'sog') this.thing(p, k);
    r.onTop(() => {
      for (const s of w.shots) {
        const x = s.x, y = s.y + s.vy * k / 60;
        if (s.clean) { r.disc(x, y, 15, 15, AQUA, 0.22); r.ring(x, y, 16, 16, FOAM, 0.95, 2); r.rect(x - 6, y - 8, 4, 2, WHITE, 0.9); r.rect(x - 9, y - 5, 2, 3, WHITE, 0.9); continue; }
        // A short wake makes the stream look like one.
        if (s.kind === 'seife') this.cell(0, ROW.seife, x - s.vx / 56, y - s.vy / 56, 0.4);
        if (s.kind === 'borste') this.cell(COL.nadel + turnOf(Math.atan2(s.vy, s.vx)), ROW.borste, x, y, 0.85);
        else if (s.kind === 'lappen') { const c = CLOTH[s.hue]; r.rect(x, y, 7, 6, c, 0.85, s.age * 9); r.rect(x, y, 4, 1, WHITE, 0.7, s.age * 9); }
        else this.cell(s.kind === 'seife' ? 0 : s.kind === 'blase' ? 1 : 2, ROW.seife, x, y, s.kind === 'lanze' ? 0.9 : 0.72);
      }
    });

    for (const z of w.zones) if (z.kind === 'kuppel' || z.kind === 'guss' || z.kind === 'abzieher') this.zone(z);

    for (const p of w.props) if (p.kind !== 'pfuetze' && p.kind !== 'sog') this.thing(p, k);

    for (const g of this.ghosts) { g.age += dt; const u = g.age / 0.22; r.sprite(g.frame, g.x, g.y - u * 6, { sx: 1 + u * 0.4, sy: 1 - u * 0.7, flash: 0.9, alpha: 1 - u, tint: WHITE }); }
    this.ghosts = this.ghosts.filter((g) => g.age < 0.22);

    for (const f of w.foes) {
      const b = f.boss, act = b && b.act > 0, clip = act ? 'cast' : 'move', look = atlas.look(f.kind, clip, act ? 0.45 - b.act : this.t + f.id * 0.37), x = f.x + (f.x - f.px) * k, y = f.y + (f.y - f.py) * k;
      if (f.gold >= 0) { const q = 0.5 + 0.5 * Math.sin(this.t * 7); r.disc(x, y, f.r + 6 + q * 2, f.r + 6 + q * 2, GOLD, 0.22 + q * 0.12); for (let i = 0; i < 4; i++) { const a = this.t * 3 + (i / 4) * TAU; r.rect(x + Math.cos(a) * (f.r + 7), y + Math.sin(a) * (f.r + 7), 2, 2, GOLD, 0.9, a); } }
      const hurt = b && f.hp / f.max < 0.25 ? Math.max(0, Math.sin(this.t * 16)) * 0.22 : 0;
      r.sprite(look.frame, x, y, { flash: Math.max(f.flash * (b ? 0.16 : 0.45), hurt), tint: f.flash > 0 || hurt ? WHITE : undefined, flip: !b && f.id % 2 === 1 && f.kind === 'socke', glow: f.flash * (b ? 0.2 : 0.5) });
      if (b) r.light(x, y + 10, 90, [0.8, 0.75, 1], 0.35);
      else if (f.max > 300) { const p = f.hp / f.max; r.rect(x, y - f.r - 9, 34, 5, DARK, 0.85); r.rect(x - 16 + 16 * p, y - f.r - 9, 32 * p, 3, PINK); }
    }
    for (const z of w.zones) if (z.kind === 'lappen' || z.kind === 'wirbel') this.zone(z);

    if (w.phase !== 'dead') {
      const ship = w.setup.ship, lean = Math.abs(w.tilt) > 0.35, look = atlas.look(ship, lean ? 'lean' : 'idle', this.t), blink = w.safe > 0 && w.phase === 'play' && Math.floor(this.t * 16) % 2;
      if (Math.random() < 0.7 * this.speed) this.add({ x: w.x + (Math.random() - 0.5) * 12, y: w.y + 12, vx: (Math.random() - 0.5) * 24, vy: 60 + Math.random() * 60, kind: Math.random() < 0.5 ? 'blase' : 'schaum', life: 0.4, r: 1.5 + Math.random() * 2.2, c: FOAM });
      r.light(w.x, w.y, 74, [0.75, 0.9, 1], 0.4);
      const spin = w.zones.some((z) => z.kind === 'wirbel');
      r.sprite(look.frame, w.x, w.y, { flip: lean && w.tilt > 0, alpha: blink ? 0.45 : 1, rot: spin ? this.t * 22 : 0 });
    }

    r.onTop(() => {
      for (const s of w.sponges) { const a = s.wait > 0 ? 0.45 : 1; r.rect(s.x, s.y + 1, 11, 9, DARK, 0.8 * a); r.rect(s.x, s.y + 1, 9, 7, GOLD, a); r.rect(s.x, s.y - 2, 9, 2, rgb('#7cc95a'), a); r.rect(s.x - 2, s.y + 2, 1, 1, DARK, 0.7 * a); r.rect(s.x + 2, s.y + 1, 1, 1, DARK, 0.7 * a); }
      this.drawBits(dt);
      for (const i of w.items) {
        if (i.kind === 'stern') { r.sprite(atlas.look('stern', 'move', i.age + i.x).frame, i.x, i.y); continue; }
        const q = 0.5 + 0.5 * Math.sin(this.t * 6); r.disc(i.x, i.y, 12 + q * 2, 12 + q * 2, i.kind === 'gold' ? GOLD : i.kind === 'herz' ? PINK : AQUA, 0.25); r.sprite(atlas.look(i.kind, 'move', i.age).frame, i.x, i.y + Math.sin(i.age * 4) * 2);
      }
      for (const b of w.bullets) {
        const x = b.x + Math.cos(b.a) * b.sp * k / 60, y = b.y + Math.sin(b.a) * b.sp * k / 60, col = b.kind === 'nadel' ? COL.nadel + turnOf(b.a) : COL[b.kind];
        // Big ones swell just before they burst.
        const soon = b.split && b.split - b.age < 0.3 && Math.floor(this.t * 18) % 2;
        this.cell(col, soon ? 3 : b.c, x, y);
      }
      // The only spot that can be hit.
      if (w.phase === 'play') { const q = o.hud ? 1 : 0.6; r.disc(w.x, w.y, 4, 4, PINK, q); r.disc(w.x, w.y, 2.6, 2.6, WHITE, q); }
      for (const p of this.words) { p.age += dt; const u = p.age / p.life, pop = p.big ? Math.min(1, p.age * 9) : 1; r.text(p.s, p.x, p.y - u * 16 - (pop - 1) * 6, { color: p.c, alpha: u > 0.7 ? (1 - u) / 0.3 : 1 }); }
      this.words = this.words.filter((p) => p.age < p.life);
      // On wide screens thin lines show where the field ends.
      if (this.ox > 24) for (const x of [-2, W + 1]) for (let y = 0; y < H; y += 8) r.rect(x, y, 1, 4, FOAM, 0.25);
      if (this.flash > 0) r.rectAt(0, 0, this.screen.width, this.screen.height, WHITE, Math.min(0.55, this.flash));
    });
    const dim = 1 - (1 - this.speed) * 0.25;
    r.end({ ambient: [dim * 0.98, dim * 0.98, dim * 1.02], vignette: 0.22 });
  }

  private drawBits(dt: number) {
    const { r } = this, step = dt * Math.max(0.2, this.speed);
    for (const b of this.bits) {
      b.age += step; const u = b.age / b.life, a = 1 - u, drag = Math.exp(-step * 3);
      b.vx *= drag; b.vy *= drag; b.x += b.vx * step; b.y += b.vy * step;
      if (b.kind === 'ring') r.ring(b.x, b.y, b.r * (0.2 + 0.8 * Math.sqrt(u)), b.r * (0.2 + 0.8 * Math.sqrt(u)), b.c, a, 1 + 3 * a);
      else if (b.kind === 'blase') { r.ring(b.x, b.y - u * 5, b.r + 1, b.r + 1, b.c, a, 1); r.rect(b.x - b.r * 0.4, b.y - u * 5 - b.r * 0.4, 1, 1, WHITE, a); }
      else if (b.kind === 'schaum') r.disc(b.x, b.y, b.r * a + 0.5, b.r * a + 0.5, b.c, 0.5 + a * 0.4);
      else { r.rect(b.x, b.y, 1 + b.r * a, 1, b.c, a); r.rect(b.x, b.y, 1, 1 + b.r * a, b.c, a); }
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
  }
}
