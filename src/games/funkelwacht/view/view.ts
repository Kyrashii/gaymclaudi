import { TAU, clamp, ease, lerp } from '@kit/math';
import { Atlas, Renderer, rgb, type Rgb, type FloatingStick } from '@kit';
import { FOES, GUESTS, HEROES, LIGHTS, TOP_LEVEL, TRICKS, type FoeId, type HeroId, type StageId } from '../sim/data';
import { CELL, type Prop } from '../sim/terrain';
import type { Body, Foe, SimEvent, World } from '../sim/world';
import { makeGround } from './ground';
import { Painter } from './paint';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; age: number; life: number; size: number; color: Rgb; add: boolean }
interface Label { x: number; y: number; text: string; age: number; color: Rgb; scale: number; /** Hits on the same Grummel add up instead of piling up. */ id?: number; sum?: number }
interface Wave { x: number; y: number; r: number; age: number; life: number; color: Rgb; flat: number }
interface Sleeper { x: number; y: number; sheet: string; heading: number; age: number; big: number }

const MOOD: Record<StageId, { ambient: Rgb; haze: Rgb; weather: 'fireflies' | 'mist' | 'snow' | 'breeze' | 'sky' | 'dream'; lamp: Rgb }> = {
  garten: { ambient: [0.62, 0.64, 1], haze: [0.07, 0.045, 0.02], weather: 'fireflies', lamp: rgb('#ffcf8a') },
  moor: { ambient: [0.6, 0.74, 0.88], haze: [0.045, 0.055, 0.04], weather: 'mist', lamp: rgb('#ffd38a') },
  gipfel: { ambient: [0.42, 0.47, 0.82], haze: [0.03, 0.02, 0.015], weather: 'snow', lamp: rgb('#f2b880') },
  strand: { ambient: [0.56, 0.52, 0.94], haze: [0.05, 0.03, 0.035], weather: 'breeze', lamp: rgb('#ffc58a') },
  wolken: { ambient: [0.56, 0.52, 0.9], haze: [0.04, 0.025, 0.05], weather: 'sky', lamp: rgb('#ffcf9a') },
  mond: { ambient: [0.5, 0.49, 0.88], haze: [0.035, 0.03, 0.06], weather: 'dream', lamp: rgb('#ffd49a') },
};
/** Sprouts around a lantern once it burns. */
const BLOOM: Record<StageId, string[]> = { garten: ['blume-a', 'blume-b', 'blume-a', 'gras'], moor: ['leuchtpilz', 'moorgras', 'blume-b'], gipfel: ['blume-b', 'frostgras', 'blume-a'], strand: ['blume-a', 'muschel-boden', 'strandgras'], wolken: ['sternblume', 'wolkengras', 'sternblume', 'windrad'], mond: ['traumblume', 'mondgras', 'kissen', 'traumblume', 'mondgras'] };
const GLOW = Object.fromEntries(Object.entries(LIGHTS).map(([k, v]) => [k, rgb(v.color)])) as Record<keyof typeof LIGHTS, Rgb>;
const CALLS = Object.fromEntries(Object.entries(GUESTS).map(([k, v]) => [k, rgb(v.color)])) as Record<keyof typeof GUESTS, Rgb>;
const DARE = Object.fromEntries(Object.entries(TRICKS).map(([k, v]) => [k, rgb(v.color)])) as Record<keyof typeof TRICKS, Rgb>;
const C = {
  gold: rgb('#ffd76e'), cream: rgb('#fff3d6'), white: rgb('#ffffff'), red: rgb('#ff6b81'), pink: rgb('#ff9bdc'), blue: rgb('#86d0ff'), green: rgb('#92f59b'), violet: rgb('#c58cf0'), ink: rgb('#1a1230'), bubble: rgb('#bfe8ff'), danger: rgb('#ff5a7a'), mint: rgb('#a9f5dd'), spore: rgb('#c48af0'), dirt: rgb('#c9a184'),
};
const TIERS = [C.blue, C.green, C.pink];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** The title: everybody who watches sits around a fire. */
export interface Camp { /** The fire, away from the middle of the screen in game pixels. */ dx: number; dy: number; /** Free height above it. */ room: number; sel: HeroId; open: HeroId[]; pals: FoeId[]; pal: FoeId | null; /** The big one of this place, once soothed. */ boss: FoeId | null; calm: boolean }
const SEATS = [[-31, -25], [-5, -37], [22, -36], [45, -24], [55, -3]], GUESTS_AT = [[70, -36], [-54, -40], [-34, -52], [58, -54], [-76, -50], [80, -14], [36, -66], [-56, -66], [92, -52], [-104, -30], [106, -30], [96, 34]];

/** Draws a World and turns its events into sparkle. Holds nothing the rules depend on. */
export class View {
  bits: Bit[] = []; labels: Label[] = []; waves: Wave[] = []; sleepers: Sleeper[] = []; bolts: { pts: number[]; age: number }[] = [];
  time = 0; shake = 0; flash = 0; camX = 0; camY = 0;
  /** Seconds the rules should stand still, for weight on big moments. */
  freeze = 0;
  /** Seconds of slow motion left. */
  slow = 0;
  /** The camera visits a boss that has just woken up. */
  intro: { foe: Foe; age: number } | null = null;
  private stage: StageId | null = null;
  private heroClock = 0;
  private glow = 1;
  /** How far the hero's lamp reaches. The Long Night blows it low. */
  private lamp = 1;
  private bubble: World['zones'][number] | null = null;
  /** Afterimages of a hero in a hurry. */
  private ghosts: { x: number; y: number; frame: number; flip: boolean; age: number }[] = [];
  private painter: Painter;
  private lit = new Map<object, number>();
  private steps = 0;

  constructor(readonly r: Renderer) { this.painter = new Painter(r); }

  reset(w: World) {
    this.bits = []; this.labels = []; this.waves = []; this.sleepers = []; this.bolts = []; this.ghosts = []; this.shake = this.flash = this.freeze = this.slow = 0; this.intro = null; this.lit.clear();
    for (const l of w.lanterns) if (l.lit) this.lit.set(l, 9);
    this.painter.use(w.land);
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
        {
          const old = this.labels.find((l) => l.id === e.id && l.age < 0.3);
          if (old) { old.sum! += e.dmg; old.text = String(old.sum); old.age = Math.min(old.age, 0.12); if (e.crit) old.color = C.gold; }
          // In a big crowd only the hits worth noticing get a number.
          else if (this.labels.length < 9 || (e.crit && this.labels.length < 18) || e.big) this.labels.push({ id: e.id, sum: e.dmg, x: e.x + (Math.random() - 0.5) * 8, y: e.y - (e.big ? 48 : 20), text: String(e.dmg), age: 0, color: e.crit ? C.gold : C.cream, scale: 1 });
        }
        if (this.bits.length < 160 && Math.random() < 0.5) this.burst(e.x, e.y - 8, 2, C.cream, 50, 1, 0.25);
        break;
      case 'sleep': {
        const f = e.foe;
        if (this.sleepers.length < 40) this.sleepers.push({ x: e.x, y: e.y, sheet: f, heading: Math.random() * TAU, age: 0, big: e.elite ? 1.5 : 1 });
        this.burst(e.x, e.y - 8, e.elite ? 30 : 5, e.elite ? C.gold : C.violet, e.elite ? 120 : 55, 2, 0.45);
        break;
      }
      case 'boom': {
        const c = { stern: C.gold, blase: C.bubble, pilz: C.spore, warnung: C.danger, licht: C.cream, laterne: C.gold, kissen: C.white, fang: C.bubble }[e.kind];
        if (e.kind === 'fang') { this.shake = 5; this.freeze = 0.05; for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * e.r; this.burst(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q * 0.85, 3, i % 3 ? C.bubble : C.pink, 70, 2, 0.6); } }
        if (e.kind === 'kissen') { for (let i = 0; i < 5; i++) this.bits.push({ x: e.x, y: e.y - 8, vx: (Math.random() - 0.5) * 110, vy: -40 - Math.random() * 40, g: 60, age: 0, life: 1, size: 3, color: i % 2 ? C.white : C.cream, add: false }); break; }
        this.wave(e.x, e.y, e.r, c, 0.3); this.burst(e.x, e.y, e.kind === 'blase' ? 7 : 10, c, e.r * 3, 2, 0.4);
        if (e.kind === 'warnung') this.shake = Math.max(this.shake, 2);
        break;
      }
      case 'bolt': this.bolts.push({ pts: e.pts, age: 0 }); break;
      case 'ouch': this.shake = 4; this.flash = 0.3; this.freeze = 0.07; this.burst(w.hero.x, w.hero.y - 10, 8, C.red, 80); this.labels.push({ x: w.hero.x, y: w.hero.y - 34, text: `-${e.dmg}`, age: 0, color: C.red, scale: 1 }); break;
      case 'pick': this.burst(w.hero.x, w.hero.y - 8, e.kind === 'funkel' ? 2 : 8, e.kind === 'herz' ? C.red : e.kind === 'staub' || e.kind === 'glas' ? C.gold : TIERS[e.tier - 1], 45, 1, 0.35); break;
      case 'lantern': { const c = GLOW[e.light]; this.freeze = 0.1; this.shake = 3; this.wave(e.x, e.y, 130, c, 0.9); this.wave(e.x, e.y, 80, C.cream, 0.5); this.burst(e.x + 9, e.y - 28, 60, c, 140, 2, 1); this.burst(e.x, e.y, 24, C.green, 90, 2, 1.1); break; }
      case 'guest': this.wave(w.hero.x, w.hero.y, 70, CALLS[e.kind], 0.6); break;
      case 'guestdone': { const c = CALLS[e.kind]; this.freeze = 0.08; this.shake = 3; for (const k of [40, 80, 120]) this.wave(e.x, e.y, k, c, 0.4 + k / 250); this.burst(e.x, e.y - 8, 60, c, 150, 2, 1); break; }
      case 'light': this.wave(e.x, e.y, 34, CALLS.lichtlein, 0.4); this.burst(e.x, e.y - 6, 14, CALLS.lichtlein, 80, 2, 0.6); break;
      case 'jar': this.burst(e.x, e.y - 6, 16, C.bubble, 95, 2, 0.5, 140); this.burst(e.x, e.y - 6, 10, C.gold, 60, 2, 0.6); if (e.bang) { this.shake = 4; this.wave(e.x, e.y, 92, C.gold, 0.4); this.burst(e.x, e.y, 40, C.gold, 210, 2, 0.5); } break;
      case 'dodge': this.labels.push({ x: w.hero.x, y: w.hero.y - 34, text: 'Hui!', age: 0, color: C.mint, scale: 1 }); this.burst(w.hero.x, w.hero.y - 8, 8, C.mint, 70, 2, 0.4); break;
      case 'pop': this.burst(e.x, e.y, 9, w.setup.stage === 'strand' ? C.pink : C.dirt, 85, 2, 0.45, 160); break;
      case 'angry': this.freeze = 0.12; this.shake = 8; this.flash = 0.2; for (const k of [50, 90, 140]) this.wave(e.x, e.y - 14, k, C.danger, 0.35 + k / 280); this.burst(e.x, e.y - 24, 50, C.danger, 190, 3, 0.8); break;
      case 'nova': {
        const { x, y } = w.hero, big = 135 * w.stats.area; this.freeze = 0.07; this.shake = 5; this.glow = 3.2;
        const c = { fox: rgb('#ff9a4f'), rabbit: C.gold, hedgehog: C.cream, frog: C.bubble, cat: C.pink, owl: C.violet }[w.setup.hero];
        for (const k of [0.4, 0.66]) this.wave(x, y, big * k, k > 0.5 ? c : C.cream, 0.45 + k * 0.2); this.burst(x, y - 8, 60, c, 210, 2, 0.7);
        break;
      }
      case 'leader': { const c = DARE[e.trick]; this.wave(e.x, e.y, 60, c, 0.7); break; }
      case 'shell': this.burst(e.x, e.y - 14, e.gone ? 26 : 2, C.bubble, e.gone ? 120 : 60, 2, 0.4); if (e.gone) { this.wave(e.x, e.y - 10, 44, C.bubble, 0.4); this.shake = 2; } break;
      case 'skin': this.wave(w.hero.x, w.hero.y - 8, 30, C.bubble, 0.4); this.burst(w.hero.x, w.hero.y - 8, 22, C.bubble, 110, 2, 0.5); break;
      case 'pal': if (e.work === 'doze') { this.wave(e.x, e.y, 70, C.violet, 0.6); for (let i = 0; i < 3; i++) this.labels.push({ x: e.x + (i - 1) * 16, y: e.y - 16 - i * 5, text: 'z', age: -i * 0.12, color: C.blue, scale: 1 }); } else if (e.work === 'scare') { this.wave(w.hero.x, w.hero.y, 62, C.bubble, 0.4); this.labels.push({ x: e.x, y: e.y - 24, text: 'Buh!', age: 0, color: C.white, scale: 1 }); } else if (e.work === 'stomp') { this.wave(e.x, e.y, 36, C.mint, 0.35); this.burst(e.x, e.y, 14, C.dirt, 90, 2, 0.4, 120); this.shake = Math.max(this.shake, 1.5); } else if (e.work === 'heal') this.burst(w.hero.x, w.hero.y - 12, 10, C.green, 50, 2, 0.7, -40); else if (e.work === 'dig' || e.work === 'steal') this.burst(e.x, e.y, 12, C.gold, 80, 2, 0.5, 90); else if (e.work === 'bump') this.burst(e.x, e.y - 6, 6, C.cream, 80, 2, 0.3); break;
      case 'revive': this.glow = 3; this.wave(w.hero.x, w.hero.y, 150, C.gold, 0.8); this.burst(w.hero.x, w.hero.y - 8, 60, C.gold, 180, 2, 0.9); break;
      case 'level': if (e.dream) { for (const k of [40, 70, 110]) this.wave(w.hero.x, w.hero.y, k, C.violet, 0.4 + k / 200); this.burst(w.hero.x, w.hero.y - 10, 40, C.violet, 120, 2, 1); break; } this.wave(w.hero.x, w.hero.y, 46, C.blue, 0.5); this.burst(w.hero.x, w.hero.y - 10, 22, C.blue, 90, 2, 0.7); break;
      case 'boss': this.shake = 6; this.intro = { foe: e.foe, age: 0 }; this.freeze = 2.3; break;
      case 'ring': for (const k of [32, 62, 95]) this.wave(e.x, e.y, k, k > 50 ? C.gold : C.red, 0.3 + k / 220); break;
      case 'dark': this.shake = 4; this.wave(w.hero.x, w.hero.y, 120, C.violet, 0.7); break;
      case 'land': this.shake = 7; this.wave(e.x, e.y, 60, C.mint, 0.45); this.burst(e.x, e.y, 24, C.mint, 120, 2, 0.5); break;
      case 'bossdown': this.freeze = 0.22; this.slow = 1.3; this.shake = 9; this.glow = 3; for (const k of [60, 110, 170]) this.wave(e.x, e.y, k, C.gold, 0.5 + k / 200); this.burst(e.x, e.y - 20, 110, C.gold, 190, 3, 1.4); this.burst(e.x, e.y - 20, 60, C.pink, 150, 2, 1.6); break;
    }
  }

  /** `a` is the way between the last two rule steps, `dt` the real frame time. */
  draw(w: World, a: number, dt: number, o: { stick?: FloatingStick | null; hud: boolean; camp?: Camp }) {
    const { r } = this, at = r.atlas, h = w.hero, mood = MOOD[w.setup.stage], t = (this.time += dt);
    const X = (b: Body) => lerp(b.px, b.x, a), Y = (b: Body) => lerp(b.py, b.y, a);
    const hx = X(h), hy = Y(h);
    this.camX = hx; this.camY = hy;
    if (this.intro) {
      const i = this.intro, k = ease.out(clamp(i.age / 0.55)) * (1 - ease.out(clamp((i.age - 1.8) / 0.5)));
      i.age += dt; this.camX = lerp(hx, i.foe.x, k); this.camY = lerp(hy, i.foe.y - 10, k);
      if (i.age > 2.3) this.intro = null;
    }
    this.shake = Math.max(0, this.shake - dt * 14); this.flash = Math.max(0, this.flash - dt); this.glow += (1 - this.glow) * Math.min(1, dt * 3.5);
    const { camp } = o, lanterns = camp ? [] : w.lanterns; if (camp) { this.camX = -camp.dx; this.camY = 8 - camp.dy; this.fire = { x: camp.dx + r.width / 2, y: camp.dy + r.height / 2 }; }
    const sh = calm.matches ? 0 : this.shake, cx = this.camX - r.width / 2 + Math.sin(t * 71) * sh * 0.6, cy = this.camY - 8 - r.height / 2 + Math.cos(t * 83) * sh * 0.6;
    r.begin(cx, cy); r.ground(); this.painter.draw();

    /* flat on the ground */
    for (const l of lanterns) if (!l.lit) {
      r.ring(l.x, l.y, 36, 27, GLOW[l.light], 0.26 + 0.14 * Math.sin(t * 3), 1);
      if (l.progress > 0) r.disc(l.x, l.y, 36 * l.progress, 27 * l.progress, GLOW[l.light], 0.24);
    } else r.ring(l.x, l.y, 78, 60, GLOW[l.light], 0.16, 1);
    this.pondLight(w, t);
    if (w.guest?.kind === 'mondkreis') this.moonCircle(w, t);
    for (const z of w.zones) this.zone(z, t);
    const shadow = (x: number, y: number, s: number, k = 0.32) => r.disc(x, y, s, s * 0.45, C.ink, k);
    const schein = w.weapons.find((x) => x.id === 'schein');
    if (schein) { const R = 38 * w.weaponStats(schein).area, p = 1 + Math.sin(t * 4) * 0.02; r.disc(hx, hy, R * p, R * p, C.gold, schein.level > TOP_LEVEL ? 0.2 : 0.11); r.ring(hx, hy, R * p, R * p, C.gold, 0.4, 1); }

    /* everything that stands, sorted by its feet */
    const list: { y: number; d: () => void }[] = [];
    const x0 = Math.floor((r.camX - 50) / CELL), x1 = Math.floor((r.camX + r.width + 50) / CELL), y0 = Math.floor((r.camY - 20) / CELL), y1 = Math.floor((r.camY + r.height + 90) / CELL);
    const plant = (p: Prop) => {
      const tall = p.sheet.includes('baum') || p.sheet.includes('tanne') || p.sheet === 'palme' || p.sheet.startsWith('zelt') || p.sheet === 'brunnen' || p.sheet === 'wolkenschloss' || p.sheet === 'ballon' || p.sheet === 'standuhr' || p.sheet === 'rakete';
      // Trees turn see-through when the hero walks behind them.
      const hides = tall && Math.abs(p.x - hx) < 26 && p.y > hy && p.y - hy < 62;
      if (p.solid || p.sheet.includes('busch')) shadow(p.x, p.y, tall ? 15 : 11, 0.28);
      // Crowns sway a little, grass bends away from the hero.
      const near = !p.solid && !tall ? clamp(1 - Math.hypot(p.x - hx, p.y - hy) / 16) : 0, rot = near ? Math.sign(p.x - hx || 1) * near * 0.5 : p.solid && !p.sheet.includes('baum') && p.sheet !== 'palme' ? 0 : Math.sin(t * 1.3 + p.x * 0.05) * 0.025;
      list.push({ y: p.y, d: () => r.sprite(at.look(p.sheet, 'idle', 0).frame, p.x, p.y, { flip: p.flip, alpha: hides ? 0.45 : 1, rot }) });
      if (p.glow) r.light(p.x, p.y - 6, 34, w.setup.stage === 'gipfel' ? C.blue : w.setup.stage === 'strand' || w.setup.stage === 'mond' ? C.pink : w.setup.stage === 'wolken' ? C.gold : C.mint, 0.6 + Math.sin(t * 2 + p.x) * 0.12, 0.5);
      if (p.sheet.startsWith('zelt') || p.sheet === 'iglu' || p.sheet === 'ballon' || p.sheet === 'wolkenschloss' || p.sheet === 'standuhr' || p.sheet === 'rakete' || p.sheet === 'bett') r.light(p.x, p.y + 8, 42, C.gold, 0.55 + Math.sin(t * 3 + p.x) * 0.06, 0.5);
    };
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const p = w.land.prop(i, j); if (p && !(camp && Math.hypot(p.x, p.y * 1.2) < 100)) plant(p); }
    for (const p of w.land.scenery) if (!camp && p.x > r.camX - 60 && p.x < r.camX + r.width + 60 && p.y > r.camY - 20 && p.y < r.camY + r.height + 90) plant(p);
    const bloom = BLOOM[w.setup.stage];
    for (const l of lanterns) if (l.lit) {
      const age = (this.lit.get(l) ?? 0) + dt; this.lit.set(l, age);
      if (Math.abs(l.x - hx) > 220 || Math.abs(l.y - hy) > 380) continue;
      for (let i = 0; i < 15; i++) {
        const u = i * 2.39996 + l.x, q = 24 + Math.sqrt((i + 0.6) / 15) * 46, k = clamp((age - 0.15 - q * 0.011) / 0.35), x = l.x + Math.cos(u) * q, y = l.y + Math.sin(u) * q * 0.76;
        if (k > 0) list.push({ y, d: () => { const z = k < 1 ? k * (1.6 - k * 0.6) : 1; r.sprite(at.look(bloom[i % bloom.length], 'idle', 0).frame, x, y, { sx: z, sy: z, flip: i % 2 > 0, rot: Math.sin(t * 1.6 + i) * 0.06 }); } });
      }
    }
    if (camp) this.camp(camp, t, list, shadow);
    for (const l of lanterns) {
      shadow(l.x, l.y, 12);
      const f = at.look(l.lit ? 'laterne-an' : 'laterne-aus', 'idle', t + l.x).frame;
      list.push({ y: l.y, d: () => r.sprite(f, l.x, l.y) });
      if (l.lit) { r.light(l.x + 9, l.y - 22, 120 + Math.sin(t * 7 + l.x) * 3, GLOW[l.light], 1, 0.5); r.light(l.x, l.y, 92, mood.lamp, 0.45, 0.9); list.push({ y: l.y + 1, d: () => r.disc(l.x + 9, l.y - 24, 6, 7, GLOW[l.light], l.light === 'gold' ? 0 : 0.55) }); }
      else if (l.progress > 0) r.light(l.x + 9, l.y - 26, 20 + 60 * l.progress, GLOW[l.light], l.progress, 0.5);
      else r.light(l.x + 9, l.y - 24, 20, GLOW[l.light], 0.4 + 0.2 * Math.sin(t * 3));
    }
    for (const d of w.drops) {
      const x = X(d), y = Y(d), pop = d.age < 0.25 ? Math.sin((d.age / 0.25) * Math.PI) * 10 : 0;
      if (d.kind === 'truhe') { shadow(x, y, 10); list.push({ y, d: () => r.sprite(at.look('truhe', 'idle', 0).frame, x, y - Math.abs(Math.sin(t * 3)) * 3, { glow: 0.3 }) }); r.light(x, y - 6, 48, C.gold, 0.8 + Math.sin(t * 5) * 0.15); continue; }
      if (d.kind === 'glas') { shadow(x, y, 7); list.push({ y, d: () => r.sprite(at.look('glas', 'idle', t + d.x).frame, x, y - pop) }); r.light(x, y - 6, 30, C.gold, 0.6 + Math.sin(t * 5 + d.x) * 0.15); continue; }
      const sheet = d.kind === 'funkel' ? `funkel-${d.tier}` : d.kind;
      r.sprite(at.look(sheet, 'idle', t + (d.x * 13 + d.y * 7) * 0.01).frame, x, y - pop, { rot: 0 });
      if (d.kind !== 'funkel' || d.tier > 2 || (d.tier > 1 && w.drops.length < 60)) r.light(x, y - 4, 24, d.kind === 'herz' ? C.red : d.kind === 'magnet' ? C.red : d.kind === 'staub' ? C.gold : TIERS[d.tier - 1], 0.42);
    }
    this.guest(w, X, Y, t, list, shadow);
    for (const s of this.sleepers) {
      s.age += dt;
      const k = clamp(s.age / 0.45), look = at.look(s.sheet, 'move', 0, s.heading);
      list.push({ y: s.y, d: () => r.sprite(look.frame, s.x, s.y, { flip: look.flip, sx: s.big * (1 + k * 0.35), sy: s.big * (1 - k * 0.8), alpha: 1 - k ** 3, tint: C.cream, flash: 0.75 * (1 - k * 0.5) }) });
    }
    for (const f of w.foes) this.foe(f, X(f), Y(f), t, list, shadow);
    this.bubble = w.zones.find((z) => z.kind === 'fang') ?? null;
    if (w.pal) this.pal(w, X(w.pal), Y(w.pal), t, list, shadow);

    /* hero */
    if (!camp) {
    const wet = w.land.wet(hx, hy);
    if (h.moving && w.phase === 'play' && Math.floor(t * 7) !== this.steps) {
      // Every step leaves a trace: dust, snow or rings on the water.
      this.steps = Math.floor(t * 7);
      if (wet) this.waves.push({ x: hx, y: hy, r: 12, age: 0, life: 0.5, color: C.bubble, flat: 0.55 });
      else for (let i = 0; i < 2; i++) this.bits.push({ x: hx - Math.cos(h.aim) * 5 + (Math.random() - 0.5) * 6, y: hy + 1, vx: -Math.cos(h.aim) * 14, vy: -8 - Math.random() * 8, g: 20, age: 0, life: 0.38, size: 2, color: w.setup.stage === 'gipfel' || w.setup.stage === 'mond' ? C.white : C.dirt, add: false });
    }
    this.heroClock = h.moving ? this.heroClock + dt * w.stats.speed : t;
    const look = at.look(w.setup.hero, h.moving ? 'run' : 'idle', this.heroClock, h.moving ? h.aim : Math.PI / 2 + Math.sin(h.aim) * 0.01);
    const down = w.phase === 'dead', blink = h.safe > 0 && h.hurt <= 0 && Math.sin(t * 38) > 0.2 && !down;
    shadow(hx, hy, 9, 0.4);
    const roll = w.power?.kind === 'hedgehog' && w.phase === 'play', dash = w.power?.kind === 'fox' && w.phase === 'play';
    if (dash || roll) {
      if (dt > 0) this.ghosts.push({ x: hx, y: hy, frame: look.frame, flip: look.flip, age: 0 });
      r.light(hx, hy - 8, 70, dash ? C.gold : C.cream, 0.9);
      for (let i = 0; i < 2; i++) this.bits.push({ x: hx + (Math.random() - 0.5) * 14, y: hy - 4, vx: (Math.random() - 0.5) * 60, vy: -30, g: dash ? -20 : 120, age: 0, life: 0.5, size: 3, color: dash ? C.gold : C.dirt, add: dash });
    }
    for (const g of this.ghosts) { g.age += dt; list.push({ y: g.y - 1, d: () => r.sprite(g.frame, g.x, g.y, { flip: g.flip, alpha: 0.5 * (1 - g.age / 0.28), tint: C.gold, flash: 0.7 }) }); }
    this.ghosts = this.ghosts.filter((g) => g.age < 0.28);
    if (w.has('ruhe') && h.still > 0.4 && o.hud) { r.disc(hx, hy, 24, 19, C.violet, 0.16); r.ring(hx, hy, 24 + Math.sin(t * 5) * 1.5, 19 + Math.sin(t * 5), C.violet, 0.8, 1); }
    if (w.has('rausch') && h.run > 3 && Math.random() < dt * 30) this.bits.push({ x: hx + (Math.random() - 0.5) * 12, y: hy - Math.random() * 16, vx: -Math.cos(h.aim) * 60, vy: -Math.sin(h.aim) * 60, g: 0, age: 0, life: 0.35, size: 2, color: C.mint, add: true });
    if (w.has('seifenhaut') && h.skin <= 0 && !down) list.push({ y: hy + 1, d: () => { const q = 17 + Math.sin(t * 3) * 0.8; r.disc(hx, hy - 9, q, q, C.bubble, 0.13); r.ring(hx, hy - 9, q, q, C.bubble, 0.75, 1); r.rect(hx - 7, hy - 18, 3, 2, C.white, 0.9); } });
    if (roll) list.push({ y: hy, d: () => r.sprite(look.frame, hx, hy - Math.abs(Math.sin(t * 16)) * 5, { rot: Math.round(t * 24 / 0.5) * 0.5 * (Math.cos(h.aim) < 0 ? -1 : 1), sx: 1.15, sy: 1.15 }) });
    else list.push({ y: hy, d: () => r.sprite(look.frame, hx, hy + (wet ? 2 : 0), { flip: look.flip, alpha: blink ? 0.55 : 1, tint: h.hurt > 0 ? C.red : C.white, flash: h.hurt > 0 ? 0.65 : 0, rot: down ? 1.35 : 0 }) });
    const flick = 1 + Math.sin(t * 9) * 0.015 + Math.sin(t * 23) * 0.012, R = (112 + 16 * w.stats.area) * flick * (down ? 0.55 : 1) * this.lamp;
    this.lamp += ((w.dark > 0 ? 0.62 : 1) - this.lamp) * Math.min(1, dt * 3);
    r.light(hx + Math.cos(h.aim) * 6, hy - 10, R * lerp(1, 1.25, clamp(this.glow - 1)), mood.lamp, 1.12 * this.glow, 0.42);
    r.light(hx, hy - 6, 44, C.cream, 0.32, 0.9);
    if ((w.setup.bond ?? 0) >= 5 && h.moving && Math.random() < dt * 22) this.bits.push({ x: hx + (Math.random() - 0.5) * 10, y: hy - Math.random() * 6, vx: 0, vy: -6, g: 0, age: 0, life: 0.9, size: 2, color: C.gold, add: true });
    }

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
      if (s.kind === 'schnee') { list.push({ y: y + 6, d: () => { r.disc(x, y, 4, 4, C.white, 1); r.disc(x + 1, y + 1, 2.4, 2.4, C.bubble, 0.8); } }); r.light(x, y, 18, C.blue, 0.4); continue; }
      if (s.kind === 'flieger') {
        const f = at.look('flieger', 'idle', 0, Math.atan2(s.vy, s.vx)); shadow(x, y + 16, 5, 0.2);
        list.push({ y: y + 9, d: () => r.sprite(f.frame, x, y, { flip: f.flip, tint: s.evo ? C.gold : C.white, glow: 0.5 }) });
        if (Math.random() < dt * 22) this.bits.push({ x, y, vx: 0, vy: 0, g: 0, age: 0, life: 0.4, size: s.evo ? 2 : 1, color: s.evo ? C.gold : C.bubble, add: true });
        r.light(x, y, 22, s.evo ? C.gold : C.blue, 0.4); continue;
      }
      if (s.kind === 'wolle') {
        const z = s.r / 7, hopY = Math.abs(Math.sin(s.age * 9)) * 6; shadow(x, y + 9, 6 * z, 0.25);
        list.push({ y: y + 9, d: () => r.sprite(at.look('wolle', 'idle', s.age * 1.4).frame, x, y - hopY, { sx: z, sy: z }) });
        if (Math.random() < dt * 30) this.bits.push({ x, y, vx: 0, vy: 0, g: 0, age: 0, life: 0.45, size: 2, color: C.pink, add: true });
        r.light(x, y, 24 * z, C.pink, 0.4); continue;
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
    this.weather(mood.weather, t, dt); this.wind(w, t);
    if (w.slumber > 0) r.onTop(() => { r.rectAt(0, 0, r.width, r.height, C.violet, 0.12 * clamp(w.slumber)); for (let i = 0; i < 7; i++) { const q = (t * 0.35 + i / 7) % 1; r.text(i % 2 ? 'z' : 'Z', r.camX + ((i * 53) % r.width), r.camY + r.height * (1 - q), { color: C.violet, alpha: Math.sin(q * Math.PI) * clamp(w.slumber) }); } });
    this.effects(dt, t);

    r.onTop(() => {
      for (const l of this.labels) { l.age += dt; const k = l.age / 0.65; r.text(l.text, l.x, l.y - ease.out(clamp(k)) * 13, { color: l.color, alpha: k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, scale: l.scale }); }
      for (const s of this.sleepers) if (s.age > 0.08) { const k = s.age / 0.9; r.text(k > 0.5 ? 'Z' : 'z', s.x + 6 + Math.sin(s.age * 7) * 3, s.y - 20 - k * 20, { color: C.blue, alpha: 1 - k }); }
      if (o.hud) this.hud(w, hx, hy, t, o.stick ?? null);
      if (this.flash > 0) r.rectAt(0, 0, r.width, r.height, C.danger, this.flash * 0.6);
    });
    this.labels = this.labels.filter((l) => l.age < 0.65); this.sleepers = this.sleepers.filter((s) => s.age < 0.9);
    const danger = clamp(1 - h.hp / h.maxHp / 0.3), pulse = o.hud && w.phase !== 'dead' ? danger * (0.5 + 0.5 * Math.sin(t * 6)) : 0;
    const dim = 0.45 + 0.55 * clamp((this.lamp - 0.62) / 0.38);
    r.end({ ambient: [mood.ambient[0] * dim + pulse * 0.16, mood.ambient[1] * dim, mood.ambient[2] * dim], haze: mood.haze, vignette: 0.32 });
  }

  private fire = { x: 0, y: 0 };
  /** Which hero sits at this point of the screen, in game pixels. */
  campAt(x: number, y: number): HeroId | null {
    const X = x - this.fire.x, Y = y - this.fire.y; let best: HeroId | null = null, d = 20;
    for (const s of this.seats) { const q = Math.hypot(s.x - X, s.y - 11 - Y); if (q < d) { d = q; best = s.id; } }
    return best;
  }
  private seats: { id: HeroId; x: number; y: number }[] = [];
  private camp(c: Camp, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, at = r.atlas, flick = 1 + Math.sin(t * 9) * 0.02 + Math.sin(t * 23) * 0.015;
    const put = (sheet: string, x: number, y: number, clip = 'idle', heading?: number, o: Parameters<Renderer['sprite']>[3] = {}, clock = t) => { const f = at.look(sheet, clip, clock, heading); list.push({ y, d: () => r.sprite(f.frame, x, y, { flip: f.flip, ...o }) }); };
    r.disc(0, 2, 64, 42, C.gold, 0.1); shadow(0, 1, 15, 0.4);
    put('lagerfeuer', 0, 6); r.light(0, -6, 128 * flick, C.gold, 1.15, 0.7); r.light(0, -4, 60 * flick, rgb('#ff9b4f'), 0.8, 0.9);
    if (Math.random() < 0.16) this.bits.push({ x: (Math.random() - 0.5) * 10, y: -14, vx: (Math.random() - 0.5) * 20, vy: -34 - Math.random() * 24, g: -14, age: 0, life: 1.3, size: 2, color: Math.random() < 0.5 ? C.gold : rgb('#ff9b4f'), add: true });
    for (const [x, y] of [[-15, 34], [58, 38]]) { shadow(x, y, 13, 0.3); put('baumstamm', x, y); }
    for (const s of [-1, 1]) { const x = s * 74 - 4, y = -34 - (s > 0 ? 10 : 0); shadow(x, y, 11); put(c.calm ? 'laterne-an' : 'laterne-aus', x, y); if (c.calm) r.light(x + 9, y - 22, 74, C.gold, 0.8, 0.6); }
    // Whoever you picked stands in front, the others keep their seats.
    this.seats = (Object.keys(HEROES) as HeroId[]).filter((id) => id !== c.sel).map((id, i) => ({ id, x: SEATS[i][0], y: SEATS[i][1] }));
    for (const [i, s] of this.seats.entries()) {
      const open = c.open.includes(s.id), hop = open ? Math.max(0, Math.sin(t * 2.1 + i * 1.7) - 0.86) * 26 : 0; shadow(s.x, s.y, 9, 0.4);
      put(s.id, s.x, s.y - hop, 'idle', Math.atan2(26 - s.y, -s.x * 0.8), open ? {} : { tint: rgb('#3d3768'), flash: 1, alpha: 0.9 }, t + i * 0.37);
      if (!open) list.push({ y: s.y + 1, d: () => r.text('?', s.x, s.y - 15, { color: C.cream }) });
    }
    const near = c.pals.filter((p) => p !== c.pal && FOES[p].brain !== 'boss');
    near.slice(0, GUESTS_AT.length).forEach((p, i) => { const [x, y] = GUESTS_AT[i], z = Math.max(0, Math.sin(t * 1.7 + i * 2.3) - 0.8) * 20; shadow(x, y, 8, 0.36); put(FOES[p].sheet, x, y - z, 'move', Math.atan2(20 - y, -x), { sx: 0.85, sy: 0.85, tint: C.cream, flash: 0.06 }, t * 0.5 + i); });
    if (c.boss && c.room > 74) { shadow(2, -52, 26, 0.4); put(FOES[c.boss].sheet, 2, -52, 'move', Math.PI / 2, {}, t * 0.5); r.light(2, -70, 70, C.cream, 0.35, 0.7); if (Math.sin(t * 0.8) > 0) { const q = (t * 0.5) % 1; r.onTop(() => r.text(q > 0.5 ? 'Z' : 'z', 24 + Math.sin(t * 3) * 3, -104 - q * 16, { color: C.blue, alpha: 1 - q })); } }
  }

  private foe(f: Foe, x: number, y: number, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const { r } = this, at = r.atlas, { brain } = f.def, boss = brain === 'boss', big = f.elite ? 1.5 : 1;
    const cast = boss && f.mode !== 0 && f.z === 0 && !(f.mode === 2 && f.count % 2 === 1), look = at.look(f.def.sheet, cast ? 'cast' : 'move', f.stun > 0 ? 0 : f.age * (f.mode === 2 && !boss ? 2.4 : 1), f.kind === 'drachling' ? Math.PI / 2 : brain === 'ring' || f.kind === 'sternling' ? Math.atan2(1, Math.cos(f.heading) * 0.9) : f.heading);
    const dug = brain === 'dig' && f.mode < 2, winds = (((brain === 'charge' || brain === 'roll' || brain === 'puff' || brain === 'zap' || brain === 'ring') && f.mode === 1) || f.trick?.mode === 1), windup = winds ? Math.sin(t * 60) * 1.4 : 0;
    if (dug) {
      list.push({ y, d: () => { r.sprite(at.look('erdhuegel', 'idle', t + f.seed).frame, x + (f.mode === 1 ? Math.sin(t * 50) : 0), y); if (f.mode === 1) r.text('!', x, y - 24, { color: C.danger }); } });
      if (Math.random() < 0.25) this.bits.push({ x: x + (Math.random() - 0.5) * 12, y, vx: 0, vy: -26, g: 90, age: 0, life: 0.4, size: 2, color: C.dirt, add: false });
      return;
    }
    // Caught in a giant bubble, everybody floats.
    const b = this.bubble, up = b && !boss && Math.hypot(f.x - b.x, f.y - b.y) < b.r ? Math.min(1, b.age * 4) * (9 + Math.sin(t * 4 + f.seed * 6) * 4) : 0;
    // A hit squashes for a blink, a pufferfish swells before it bursts, a snowball grows while it rolls.
    const jolt = f.hurt > 0 && !boss ? f.hurt / 0.12 : 0, swell = brain === 'puff' && f.mode === 1 ? 1 + (0.9 - Math.max(0, f.timer)) * 0.55 : f.kind === 'lawinchen' && f.mode === 2 ? 1 + f.count * 0.5 : 1, air = f.z > 0 && !boss ? 1.12 : 1, spin = brain === 'roll' && f.mode === 2 ? f.age * 11 * (f.vx < 0 ? -1 : 1) : 0;
    if (spin && Math.random() < 0.4) this.bits.push({ x, y, vx: 0, vy: -14, g: 40, age: 0, life: 0.4, size: 2, color: f.kind === 'lawinchen' ? C.white : C.gold, add: false });
    shadow(x, y, f.def.r * big * (1 - f.z / 200), f.ghost > 0 ? 0.12 : 0.34);
    list.push({ y, d: () => {
      r.sprite(look.frame, x + windup, y - f.z - up, { flip: look.flip, sx: big * swell * (1 + jolt * 0.16) / air, sy: big * swell * (1 - jolt * 0.16) * air, rot: spin ? Math.round(spin / 0.4) * 0.4 : up ? Math.sin(t * 2 + f.seed * 9) * 0.35 : f.kind === 'drachling' ? clamp(f.vx / 130, -0.5, 0.5) : 0, alpha: f.ghost > 0 ? 0.35 : 1, tint: f.hurt > 0 ? C.cream : f.stun > 0.05 ? C.bubble : C.white, flash: f.hurt > 0 ? (boss ? 0.16 : f.elite ? 0.3 : 0.55) : f.stun > 0.05 ? 0.22 : 0 });
      if (f.elite || brain === 'thief' || (boss && f.hp < f.maxHp)) { const w = boss ? 44 : 24, Y = y + 5; r.rect(x, Y, w + 2, 4, C.ink, 1); const k = clamp(f.hp / f.maxHp); r.rect(x - (w * (1 - k)) / 2, Y, w * k, 2, C.red, 1); }
      if (winds) r.text('!', x, y - 34, { color: C.danger });
    } });
    const dare = f.trick ? DARE[f.trick.id] : C.violet;
    if (f.elite) { r.ring(x, y, 17, 9, dare, 0.55 + 0.25 * Math.sin(t * 5), 1); r.light(x, y - 8, 54, dare, 0.9); if (Math.random() < 0.12) this.bits.push({ x: x + (Math.random() - 0.5) * 24, y: y - 4, vx: 0, vy: -22, g: 0, age: 0, life: 0.7, size: 2, color: dare, add: true }); }
    if (f.trick?.shell) { const q = f.def.r * 1.5 + 9 + Math.sin(t * 4) + (f.trick.shell % 2) * 0.8, cy = y - f.def.r - 3; list.push({ y: y + 1, d: () => { r.disc(x, cy, q, q, C.bubble, 0.18); r.ring(x, cy, q, q, C.bubble, 0.95, 1); r.rect(x - q * 0.45, cy - q * 0.5, 4, 2, C.white, 1); } }); }
    if (boss) r.light(x, y - 24, 95, { mottenkoenigin: C.violet, moorkoenig: C.mint, nachtbaer: C.blue, flutkrake: C.pink, wolkendrache: C.gold, langenacht: C.violet }[f.kind as 'nachtbaer'], 0.7, 0.6);
    // The dragon breathes in: everything small flies towards it.
    if (f.kind === 'wolkendrache' && f.mode === 3 && f.count === 1) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, q = 60 + Math.random() * 110; this.bits.push({ x: x + Math.cos(a) * q, y: y - 16 + Math.sin(a) * q, vx: -Math.cos(a) * q * 3, vy: -Math.sin(a) * q * 3, g: 0, age: 0, life: 0.5, size: 2, color: i ? C.white : C.pink, add: true }); }
    if (f.kind === 'sternling' || f.rush > 0) r.light(x, y - 8, f.rush > 0 ? 30 : 24, C.gold, 0.5);
    if (f.kind === 'langenacht' && Math.random() < 0.5) this.bits.push({ x: x + (Math.random() - 0.5) * 60, y: y - 4 - Math.random() * 46, vx: 0, vy: -10, g: 0, age: 0, life: 0.9, size: 2, color: Math.random() < 0.6 ? C.gold : C.violet, add: true });
    if (brain === 'thief') { r.light(x, y - 10, 44, C.gold, 0.8); if (Math.random() < 0.2) this.bits.push({ x, y: y - 10, vx: 0, vy: 0, g: 30, age: 0, life: 0.6, size: 2, color: C.gold, add: true }); }
    if (f.kind === 'maulwurf') r.light(x, y - 14, 30, C.gold, 0.5); else if (f.kind === 'qualle') r.light(x, y - 12, 26, C.violet, 0.5); else if (f.kind === 'irrlicht') r.light(x, y - 10, 30, C.mint, 0.6); else if (f.kind === 'blitzling') r.light(x, y - 10, 34, C.gold, 0.55); else if (f.kind === 'zapfen') r.light(x, y - 10, 24, C.blue, 0.4);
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
    } else if (z.kind === 'blitz') {
      r.disc(z.x, z.y, z.r, z.r * 0.85, C.gold, 0.14); r.disc(z.x, z.y, z.r * k, z.r * 0.85 * k, C.danger, 0.3); r.ring(z.x, z.y, z.r, z.r * 0.85, C.danger, 0.95, 1); r.light(z.x, z.y, z.r * 1.4, C.gold, 0.5 * k, 0.8);
      if (k > 0.4) r.onTop(() => { const s = Math.sin(t * 40) * 2; r.rect(z.x + s, z.y - 6, 2, 7, C.gold, 1, 0.5); r.rect(z.x + s - 1, z.y - 1, 2, 7, C.gold, 1, 0.5); });
    } else if (z.kind === 'fang') {
      const q = ease.out(clamp(z.age / 0.25)) * (1 + Math.sin(t * 9) * 0.012) * (k > 0.85 ? 1 + (k - 0.85) * 0.3 : 1), R = z.r * q;
      r.disc(z.x, z.y, R, R * 0.92, C.bubble, 0.12); r.light(z.x, z.y, R * 1.2, C.bubble, 0.5, 0.8);
      r.onTop(() => { r.ring(z.x, z.y, R, R * 0.92, C.bubble, 0.9, 2); r.ring(z.x, z.y, R * 0.95, R * 0.87, C.pink, 0.4, 1); for (let i = 0; i < 6; i++) r.rect(z.x - R * 0.62 + i * 3, z.y - R * 0.56 - i * 3, 5, 3, C.white, 0.7, -0.8); });
    } else if (z.kind === 'arm') {
      const up = z.life - 0.35, out = z.age - up;
      if (out < 0) { const q = z.age / up; r.disc(z.x, z.y, z.r, z.r * 0.8, C.danger, 0.16); r.disc(z.x, z.y, z.r * q, z.r * 0.8 * q, C.danger, 0.28); r.ring(z.x, z.y, z.r, z.r * 0.8, C.danger, 0.95, 1); }
      else r.onTop(() => { const q = Math.sin(clamp(out / 0.35) * Math.PI); r.sprite(r.atlas.look(this.stage === 'mond' ? 'schattenhand' : 'tentakel', 'idle', t + z.x).frame, z.x, z.y + 4, { sy: Math.max(0.05, Math.min(1, q * 1.5)), flip: z.x % 2 > 1 }); });
      r.light(z.x, z.y, 34, C.danger, 0.4);
    } else if (z.kind === 'klang') {
      if (z.age < 0) return;
      const R = z.r * k, c = z.evo ? [C.pink, C.blue, C.gold][Math.abs(Math.round(z.x)) % 3] : C.violet;
      r.ring(z.x, z.y, R, R * 0.92, c, 0.8 * (1 - k), 2); r.ring(z.x, z.y, R * 0.86, R * 0.8, c, 0.4 * (1 - k), 1); r.light(z.x, z.y, R * 1.2, c, 0.5 * (1 - k), 0.8);
      r.onTop(() => { for (let i = 0; i < 5; i++) { const a = i * 1.257 + z.x + k * 1.4, x = z.x + Math.cos(a) * R, y = z.y + Math.sin(a) * R * 0.9; r.disc(x, y, 2, 1.6, c, 1 - k); r.rect(x + 1.5, y - 3.5, 1, 7, c, 1 - k); r.rect(x + 3, y - 6.5, 3, 1.5, c, 1 - k); } });
    } else if (z.kind === 'strich') {
      const dx = z.x2! - z.x, dy = z.y2! - z.y; r.rect((z.x + z.x2!) / 2, (z.y + z.y2!) / 2, Math.hypot(dx, dy), z.r * 2, C.danger, 0.14 + 0.2 * k, Math.atan2(dy, dx));
    } else if (z.kind === 'pilz') { r.sprite(r.atlas.look('sporenpilz', 'idle', z.age).frame, z.x, z.y, { alpha: z.life - z.age < 1 ? 0.6 : 1 }); r.light(z.x, z.y - 5, 24, C.spore, 0.5); }
    else {
      const c = z.kind === 'glut' ? C.gold : z.foe ? C.danger : C.spore, fade = clamp((1 - k) * 3);
      r.disc(z.x, z.y, z.r, z.r * 0.85, c, 0.17 * fade); r.light(z.x, z.y, z.r * 1.5, c, 0.4 * fade, 0.8);
      if (Math.random() < 0.35) this.bits.push({ x: z.x + (Math.random() - 0.5) * z.r * 1.5, y: z.y + (Math.random() - 0.5) * z.r * 1.2, vx: 0, vy: -14, g: 0, age: 0, life: 0.6, size: 2, color: c, add: true });
    }
  }

  /** Stars mirrored in the ponds. */
  private pondLight(w: World, t: number) {
    const { r } = this;
    for (const p of w.land.pondsNear(r.camX, r.camY, r.camX + r.width, r.camY + r.height)) for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + p.seed, q = p.r * (0.2 + (i % 3) * 0.22), k = Math.max(0, Math.sin(t * 1.3 + i * 1.9 + p.seed)), x = p.x + Math.cos(a) * q, y = p.y + Math.sin(a) * q * 0.62;
      if (k > 0.1) { r.rect(x, y, 5 * k + 1, 1, C.white, 0.75 * k); if (i % 2) r.rect(x, y, 1, 3, C.white, 0.6 * k); }
    }
  }

  private moonCircle(w: World, t: number) {
    const { r } = this, g = w.guest!, k = clamp(g.n / 11), c = CALLS.mondkreis;
    r.disc(g.x, g.y, 58, 58 * 0.86, c, 0.1); r.disc(g.x, g.y, 58 * k, 50 * k, c, 0.2); r.ring(g.x, g.y, 58, 50, c, 0.8, 1); r.ring(g.x, g.y, 53, 45, c, 0.35, 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.25; if (i / 12 < k) r.rect(g.x + Math.cos(a) * 58, g.y + Math.sin(a) * 50, 4, 4, C.white, 1, a); else r.rect(g.x + Math.cos(a) * 58, g.y + Math.sin(a) * 50, 2, 2, c, 0.8, a); }
    r.light(g.x, g.y, 100, c, 0.75 + Math.sin(t * 3) * 0.1, 0.9);
  }

  /** The friend at the hero's side: lit warmly and with a ring, so nobody takes them for a foe. */
  private pal(w: World, x: number, y: number, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const p = w.pal!, { r } = this, moving = Math.hypot(p.x - p.px, p.y - p.py) > 0.12, look = r.atlas.look(FOES[p.kind].sheet, 'move', p.age * (p.mode ? 1.8 : moving ? 1.1 : 0.6), p.heading), dig = p.mode === 1 && w.setup.pal === 'maulwurf';
    shadow(x, y, 7, 0.34); r.ring(x, y, 11, 6, C.gold, 0.65, 1);
    if (dig) { this.bits.push({ x: x + (Math.random() - 0.5) * 12, y, vx: (Math.random() - 0.5) * 50, vy: -50, g: 160, age: 0, life: 0.45, size: 2, color: C.dirt, add: false }); }
    list.push({ y, d: () => r.sprite(look.frame, x + (dig ? Math.sin(t * 45) * 1.5 : 0), y - p.z, { flip: look.flip, sx: 0.82, sy: 0.82, tint: C.cream, flash: 0.08 }) });
    r.light(x, y - 8, 38, C.gold, 0.75);
    // Every few seconds a small heart rises.
    const beat = (p.age % 7) / 1.2; if (beat < 1 && w.phase === 'play') list.push({ y: y + 1, d: () => r.sprite(r.atlas.look('herz', 'idle', 0).frame, x, y - 18 - beat * 12, { sx: 0.6, sy: 0.6, alpha: 1 - beat * beat }) });
  }

  /** Long streaks while a gust carries everyone along. */
  private wind(w: World, t: number) {
    const g = w.gust, { r } = this;
    if (!g) return;
    const k = Math.min(1, g.left, 4.5 - g.left), W = r.width + 120, H = r.height + 120, c = Math.cos(g.a), s = Math.sin(g.a), wrap = (v: number, m: number) => ((v % m) + m) % m;
    r.onTop(() => { for (let i = 0; i < 26; i++) { const v = 250 + (i % 5) * 60, x = wrap(i * 97 + c * t * v - r.camX * 0.6, W) - 60, y = wrap(i * 61 + s * t * v - r.camY * 0.6, H) - 60, l = 16 + (i % 4) * 9; r.rect(r.camX + x, r.camY + y, l, 1, C.white, 0.5 * k, g.a); if (i % 3 === 0) r.rect(r.camX + x - c * l, r.camY + y - s * l, 5, 2, C.pink, 0.4 * k, g.a); } });
  }

  private guest(w: World, X: (b: Body) => number, Y: (b: Body) => number, t: number, list: { y: number; d: () => void }[], shadow: (x: number, y: number, s: number, k?: number) => void) {
    const g = w.guest, { r } = this, at = r.atlas;
    if (g?.kind === 'schnuppe') {
      // Falls for a second, then waits and blinks faster and faster.
      const k = clamp(g.age), x = g.x + (1 - k) * 160, y = g.y - (1 - k) * 330 - 6 - Math.abs(Math.sin(t * 3)) * 4;
      if (k < 1) { for (let i = 0; i < 3; i++) this.bits.push({ x: x + Math.random() * 6, y: y - Math.random() * 6, vx: 30, vy: -50, g: 0, age: 0, life: 0.7, size: 3, color: CALLS.schnuppe, add: true }); }
      else { shadow(g.x, g.y, 10); r.ring(g.x, g.y, 18 + Math.sin(t * 4) * 3, 14 + Math.sin(t * 4) * 2, CALLS.schnuppe, 0.6, 1); }
      if (g.left > 5 || Math.sin(t * 18) > -0.3) list.push({ y: g.y, d: () => r.sprite(at.look('schnuppe', 'idle', t).frame, x, y) });
      r.light(x, y, 90, CALLS.schnuppe, 1 + Math.sin(t * 6) * 0.2);
    }
    if (g?.kind === 'lichtlein') for (const [i, l] of g.lights.entries()) {
      const x = X(l), y = Y(l), up = 6 + Math.sin(t * 4 + i) * 2.5; shadow(x, y, 5, 0.25);
      list.push({ y, d: () => { r.sprite(at.look('lichtlein', 'idle', t + i * 0.3).frame, x, y - up); if (!l.found) r.text('?', x, y - up - 24, { color: CALLS.lichtlein }); } });
      r.light(x, y - up, l.found ? 36 : 54, CALLS.lichtlein, 0.8 + Math.sin(t * 5 + i) * 0.15);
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

  private weather(kind: 'fireflies' | 'mist' | 'snow' | 'breeze' | 'sky' | 'dream', t: number, _dt: number) {
    const { r } = this, W = r.width + 40, H = r.height + 40, wrap = (v: number, m: number) => ((v % m) + m) % m;
    if (kind === 'fireflies') for (let i = 0; i < 9; i++) {
      const x = wrap(i * 97 + Math.sin(t * 0.4 + i) * 40 - r.camX, W) - 20 + r.camX, y = wrap(i * 151 + Math.cos(t * 0.33 + i * 2) * 40 - r.camY, H) - 20 + r.camY, k = Math.max(0, Math.sin(t * 1.6 + i * 1.7));
      if (k > 0.05) { r.onTop(() => r.rect(x, y, 1, 1, C.gold, k)); r.light(x, y, 18, C.gold, 0.4 * k); }
    }
    else if (kind === 'sky') r.onTop(() => {
      for (let i = 0; i < 18; i++) { const x = wrap(i * 71 + t * 4 - r.camX * 0.9, W) - 20, y = wrap(i * 109 + t * 7 - r.camY * 0.9, H) - 20, k = Math.max(0, Math.sin(t * 1.8 + i * 1.3)); if (k < 0.1) continue; r.rectAt(Math.round(x), Math.round(y), 1, 1, C.white, k); if (i % 3 === 0) { r.rectAt(Math.round(x) - 1, Math.round(y), 3, 1, C.gold, k * 0.7); r.rectAt(Math.round(x), Math.round(y) - 1, 1, 3, C.gold, k * 0.7); } }
      for (let i = 0; i < 5; i++) { const x = wrap(i * 173 + t * (7 + i * 2) - r.camX * 1.15, W + 180) - 110, y = wrap(i * 131 - r.camY * 1.15, H + 40) - 30, w = 56 + (i % 3) * 22; for (let q = 0; q < 3; q++) r.rectAt(Math.round(x + q * 8), Math.round(y + q * 5), w - q * 14, 5, C.white, 0.05); }
    });
    // Sheep that somebody is counting drift by, high up and see-through.
    else if (kind === 'dream') r.onTop(() => {
      for (let i = 0; i < 20; i++) { const x = wrap(i * 71 + Math.sin(t * 0.5 + i) * 12 - r.camX * 0.9, W) - 20, y = wrap(i * 109 - t * (5 + (i % 4) * 2) - r.camY * 0.9, H) - 20, k = Math.max(0, Math.sin(t * 1.5 + i * 1.3)); if (k < 0.1) continue; const c = i % 3 ? C.cream : C.pink; r.rectAt(Math.round(x), Math.round(y), 1, 1, c, k); if (i % 4 === 0) { r.rectAt(Math.round(x) - 1, Math.round(y), 3, 1, c, k * 0.6); r.rectAt(Math.round(x), Math.round(y) - 1, 1, 3, c, k * 0.6); } }
      for (let i = 0; i < 2; i++) { const q = (t * 0.035 + i * 0.53) % 1, x = Math.round(q * (r.width + 80) - 40), y = Math.round(r.height * (0.24 + i * 0.5) - Math.abs(Math.sin(t * 2.2 + i)) * 14), a = 0.2 * Math.sin(q * Math.PI); r.rectAt(x, y, 15, 9, C.white, a); r.rectAt(x - 2, y + 2, 19, 5, C.white, a); r.rectAt(x + 14, y - 1, 6, 6, C.ink, a * 1.4); r.rectAt(x + 2, y + 9, 2, 4, C.ink, a * 1.4); r.rectAt(x + 11, y + 9, 2, 4, C.ink, a * 1.4); }
    });
    else if (kind === 'breeze') r.onTop(() => { for (let i = 0; i < 16; i++) { const z = 0.9 + (i % 3) * 0.15, x = wrap(i * 67 + t * (26 + (i % 4) * 8) - r.camX * z, W) - 20, y = wrap(i * 103 + Math.sin(t * 0.9 + i) * 16 - r.camY * z, H) - 20, k = 0.4 + 0.4 * Math.sin(t * 2 + i); r.rectAt(Math.round(x), Math.round(y), i % 3 ? 1 : 2, 1, i % 4 ? C.cream : C.pink, k); } });
    else if (kind === 'snow') r.onTop(() => { for (let i = 0; i < 46; i++) { const z = 0.6 + (i % 5) * 0.16, x = wrap(i * 53 + Math.sin(t * 0.8 + i) * 14 + t * 9 - r.camX * z, W) - 20, y = wrap(i * 89 + t * (18 + (i % 4) * 9) - r.camY * z, H) - 20; r.rectAt(Math.round(x), Math.round(y), i % 5 === 4 ? 2 : 1, i % 5 === 4 ? 2 : 1, C.white, 0.35 + (i % 5) * 0.12); } });
    else r.onTop(() => { for (let i = 0; i < 9; i++) { const x = wrap(i * 131 + t * (5 + i) - r.camX * 1.1, W + 160) - 100, y = wrap(i * 83 - r.camY * 1.1, H + 40) - 30, w = 60 + (i % 3) * 26; for (let q = 0; q < 3; q++) r.rectAt(Math.round(x + q * 7), Math.round(y + q * 4), w - q * 18, 4, C.mint, 0.035); } });
  }

  /** Arrow at the rim of the screen. Returns false when the goal is in sight and needs none. */
  private pointer(gx: number, gy: number, c: Rgb, note: string | null, t: number) {
    const { r } = this, sx = gx - r.camX, sy = gy - r.camY, inset = 16, top = 62, bottom = 30;
    if (sx >= 0 && sy >= top - 20 && sx <= r.width && sy <= r.height) return false;
    const mx = r.width / 2, my = r.height / 2, dx = sx - mx, dy = sy - my, k = Math.min((mx - inset) / Math.abs(dx || 1e-6), (dy < 0 ? my - top : my - bottom) / Math.abs(dy || 1e-6)), x = mx + dx * k, y = my + dy * k, a = Math.atan2(dy, dx), b = Math.sin(t * 5) * 1.5;
    for (let i = 0; i < 5; i++) r.rect(r.camX + x + Math.cos(a) * (b - i * 2 + 4), r.camY + y + Math.sin(a) * (b - i * 2 + 4), 2, 2 + i * 2.4, c, 1, a);
    if (note) r.text(note, r.camX + clamp(x - Math.cos(a) * 24, 14, r.width - 14), r.camY + y - Math.sin(a) * 26 - 8, { color: c });
    return true;
  }

  private hud(w: World, hx: number, hy: number, t: number, stick: FloatingStick | null) {
    const { r } = this, h = w.hero;
    if (h.hp < h.maxHp && w.phase !== 'dead') { r.rect(hx, hy + 7, 24, 4, C.ink, 0.9); const k = clamp(h.hp / h.maxHp); r.rect(hx - 11 * (1 - k), hy + 7, 22 * k, 2, k < 0.3 ? C.red : C.green, 1); }
    if (this.intro) return;
    const boss = w.boss, guest = boss ? null : w.guest;
    if (guest) this.pointer(guest.x, guest.y, CALLS[guest.kind], `${Math.ceil(guest.left)}s`, t);
    if (guest?.kind === 'mondkreis' && guest.n > 0) r.text(`${Math.ceil(11 - guest.n)}`, guest.x, guest.y - 66, { color: CALLS.mondkreis, scale: 2 });
    const goal = boss ?? w.lanterns.filter((l) => !l.lit).sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0];
    if (boss) this.pointer(boss.x, boss.y - 20, C.danger, null, t);
    else if (goal && !(guest && Math.hypot(guest.x - h.x, guest.y - h.y) < 60)) {
      const c = GLOW[(goal as World['lanterns'][number]).light];
      if (!this.pointer(goal.x, goal.y - 26, c, `${Math.round(Math.hypot(goal.x - h.x, goal.y - h.y) / 16)}m`, t)) r.text('!', goal.x + 8, goal.y - 58 + Math.sin(t * 5) * 2, { color: c });
    }
    const b = stick?.base;
    if (b) { const x = r.camX + b.x, y = r.camY + b.y, k = r.camX + b.kx, l = r.camY + b.ky; r.disc(x, y, 26, 26, C.cream, 0.08); r.ring(x, y, 26, 26, C.cream, 0.4, 1); r.disc(k, l, 11, 11, C.cream, 0.5); r.ring(k, l, 11, 11, C.white, 0.8, 1); }
  }
}
