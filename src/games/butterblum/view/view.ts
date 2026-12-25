import { clamp, damp, hash2, lerp, rgb, type Renderer, type Rgb } from '@kit';
import { CROPS, ITEMS, MACHINES, TREE_GROWN, WISH_IDS, animal, crop, decor, wish, type Season } from '../sim/data';
import { FIELDS, POND, SITES, T, TILE, W, H, beds, fence, flora, grove, isWater, props, lamps, nodes, terrain, wood, type Site } from '../sim/map';
import { GROWN, OTTO, type Ev, type Target, type World } from '../sim/world';
import { drawStage } from './stage';
import { ICONS } from '../ui/icons';
import { drawHome, paintHome, roomView } from './home';
import { ROOM, drawCave, oreColor, paintCave } from './cave';
import { paintGround } from './ground';
import { CONFETTI, drawParty } from './party';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; t: number; life: number; c: Rgb; size: number; icon?: number; text?: string; kind?: 'heart' | 'spark' | 'smoke' | 'leaf' | 'ring' | 'zzz' }
interface Thing { y: number; draw(): void }
export const C = { white: rgb('#ffffff'), ink: rgb('#3a2546'), soil: rgb('#a06a45'), leaf: rgb('#6fb552'), wood: rgb('#c98a52'), stone: rgb('#b3adc2'), water: rgb('#8fd8f7'), gold: rgb('#ffcf4a'), pink: rgb('#ff8fae'), warm: rgb('#ffc66e'), red: rgb('#ec4b4b'), pale: rgb('#fff3df'), violet: rgb('#e79bf0'), night: rgb('#20264e'), glint: rgb('#c9efff') };
export const SHADOW = rgb('#26304a');
/** Light of the day: hour, colour. */
const DAY: [number, Rgb][] = [[5, [0.62, 0.62, 0.86]], [6, [0.92, 0.8, 0.84]], [7.5, [1.02, 0.97, 0.9]], [10, [1.03, 1.02, 1]], [16, [1.03, 1.01, 0.97]], [18, [1.05, 0.9, 0.76]], [19.5, [0.86, 0.66, 0.74]], [21, [0.5, 0.49, 0.78]], [23, [0.38, 0.4, 0.7]], [26, [0.34, 0.37, 0.68]]];
const tint = (h: number): Rgb => { let i = 1; while (i < DAY.length - 1 && DAY[i][0] < h) i++; const [a, p] = DAY[i - 1], [b, q] = DAY[i], t = clamp((h - a) / (b - a)); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)]; };
const SMOKE: Record<string, [number, number]> = { haus: [1.45, 3.9], baeckerei: [1.25, 3.55], hoehle: [0.85, 3.2] };
const icon = (id: string) => ICONS.indexOf(id);

/** After Wilma's fashion show everybody wears the caps in winter. */
const dress = (w: World, id: string) => (w.season === 'winter' && w.s.stories.muetzen !== undefined ? `${id}-muetze` : id);
export interface Hints { target: Target | null; jobs: Target[]; stick: { base: { x: number; y: number; kx: number; ky: number } | null } | null; placing: { tile: number; ok: boolean } | null; title: boolean; ghost: string | null }

export class View {
  bits: Bit[] = [];
  private fades = new Map<string, number>();
  shakes = new Map<number, number>();
  private joy = new Map<number, number>();
  t = 0; private x = 0; private y = 0; private set = false; private key = ''; private rain = 0;
  /** Keeps the picture where it is while a finger strokes over the beds. */
  still = false;
  /** The gramophone in the house is running. */
  record: string | null = null;
  cheer = 0; private purr = 0; private jolt = 0; look: [number, number] | null = null;
  private falling: { x: number; y: number; t: number; look: string }[] = [];
  private bugs = Array.from({ length: 14 }, (_, i) => ({ x: 0, y: 0, a: i * 1.7, on: false }));
  constructor(readonly r: Renderer) {}

  /** Repaints the ground when the season or the buildings changed. */
  prepare(w: World) {
    if (w.cave) { const k = `stollen/${w.cave.seed}`; if (k !== this.key) { this.key = k; this.r.setGround(paintCave(w.cave)); } return; }
    if (w.stube) { const h = w.s.home, k = `stube/${h.paper}/${h.floor}/${w.stube.w}`; if (k !== this.key) { this.key = k; this.r.setGround(paintHome(w.stube)); } return; }
    const k = `${w.season}/${w.groundKey}/${Object.keys(w.s.built).join()}/${w.wishes()}`; if (k === this.key) return; this.key = k;
    if (this.valley?.key === k) { this.r.setGround(this.valley.image); return; }
    const g = paintGround(w); this.valley = { key: k, image: g }; this.r.setGround(g); this.chart = null; this.painted = g;
  }
  /** The valley as last painted, so coming out of the mine is quick. */
  private valley: { key: string; image: ImageData } | null = null;
  /** 0 to 1, how black the picture is. */
  curtain = 0;
  private painted: ImageData | null = null; private chart: HTMLCanvasElement | null = null;
  /** The painted valley, small enough for the notebook. */
  map() {
    if (!this.chart && this.painted) { const { painted: g } = this, big = document.createElement('canvas'), c = document.createElement('canvas'); big.width = g.width; big.height = g.height; big.getContext('2d')!.putImageData(g, 0, 0); c.width = W * 8; c.height = H * 8; const q = c.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(big, 0, 0, c.width, c.height); this.chart = c; this.painted = null; }
    return this.chart!;
  }
  jump() { this.set = false; this.bits = []; this.stars = []; this.glows = []; }
  /** One sprite as a small picture, for lists. */
  picture(sheet: string) {
    const c = document.createElement('canvas'), a = this.r.atlas, f = Object.values(a.json.sheets[sheet].clips)[0].frames[0][0], [x, y, w, h] = a.json.frames.slice(f * 6, f * 6 + 4), n = Math.max(w, h);
    c.width = c.height = n; c.getContext('2d')!.drawImage(a.color, x, y, w, h, Math.round((n - w) / 2), Math.round((n - h) / 2), w, h); return c;
  }

  frame(sheet: string, clip = 'idle', t = this.t, face?: number) { return this.r.atlas.look(sheet, clip, t, face); }
  bit(b: Partial<Bit> & { x: number; y: number; c: Rgb }) { if (this.bits.length < 500) this.bits.push({ z: 0, vx: 0, vy: 0, vz: 0, g: 0, t: 0, life: 0.6, size: 1, ...b }); }
  private burst(x: number, y: number, c: Rgb | Rgb[], n: number, o: { up?: number; wide?: number; size?: number; life?: number } = {}) { const l = Array.isArray(c[0]) ? (c as Rgb[]) : [c as Rgb]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.3 + Math.random()) * (o.wide ?? 26); this.bit({ x: x * TILE, y: y * TILE, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, z: 4, vz: (0.5 + Math.random()) * (o.up ?? 60), g: 210, c: l[i % l.length], size: 1 + Math.floor(Math.random() * (o.size ?? 2)), life: o.life ?? 0.55 }); } }

  on(e: Ev, w: World) {
    switch (e.t) {
      case 'hacken': this.burst(e.x!, e.y!, C.soil, 9); break;
      case 'saeen': this.burst(e.x!, e.y!, C.pale, 4, { up: 40, wide: 12 }); break;
      case 'giessen': this.burst(e.x!, e.y! - 0.2, C.water, 9, { up: 45, wide: 20 }); break;
      case 'ernten': this.burst(e.x!, e.y!, C.leaf, 9); break;
      case 'gain': { const k = this.bits.filter((b) => b.icon !== undefined && b.t < 0.25).length; this.bit({ x: e.x * TILE + (k % 3 - 1) * 6 * Math.min(1, k), y: e.y * TILE - k * 11, vy: -16, c: C.white, icon: icon(ITEMS[e.id].icon), text: e.n > 1 ? `+${e.n}` : '', life: 1.15 }); break; }
      case 'chop': {
        const c = e.node === 'baum' || e.node === 'ast' ? [C.wood, C.leaf] : e.node === 'gras' ? C.leaf : e.node === 'kristall' ? [C.violet, C.stone] : C.stone, t = Math.floor(e.y) * W + Math.floor(e.x);
        this.burst(e.x, e.y - 0.3, c, e.down ? 18 : 7); this.shakes.set(t, 0.3);
        if (e.node === 'baum') { for (let i = 0; i < (e.down ? 12 : 5); i++) this.bit({ x: (e.x - 1 + Math.random() * 2) * TILE, y: e.y * TILE, z: 26 + Math.random() * 18, vz: -8, vx: (Math.random() - 0.5) * 22, g: 26, c: this.leafColor(w.season, i), size: 2, life: 1.1, kind: 'leaf' }); if (e.down) this.falling.push({ x: e.x, y: e.y, t: 0, look: this.treeSheet(t, w.season) }); }
        break;
      }
      case 'pet': this.joy.set(e.id, 0.9); for (let i = 0; i < 4; i++) this.bit({ x: e.x * TILE + (i - 1.5) * 5, y: e.y * TILE - 16 - (i % 2) * 5, vy: -22, c: C.pink, kind: 'heart', life: 0.9 }); break;
      case 'heart': { const p = w.people.find((q) => q.id === e.id)!; for (let i = 0; i < 9; i++) this.bit({ x: p.x * TILE + (Math.random() - 0.5) * 24, y: p.y * TILE - 24 - Math.random() * 12, vy: -20 - Math.random() * 18, c: C.pink, kind: 'heart', life: 1.1 }); break; }
      case 'riese': this.burst(e.x, e.y - 0.6, [C.soil, C.leaf, C.gold], e.down ? 46 : 16, { up: 110, wide: 60, size: 3 }); this.shakes.set(Math.floor(e.y) * W + Math.floor(e.x), 0.4); if (e.down) { this.sparkle(e.x, e.y - 1, 26); this.jolt = 0.35; this.cheer = 1.2; } break;
      case 'klopf': this.burst(e.x, e.y - 0.1, e.id === 'stein' ? [C.stone, C.soil] : [oreColor(e.id), C.stone], e.down ? 16 : 6); this.shakes.set(Math.floor(e.y) * W + Math.floor(e.x), 0.25); if (e.down && e.id !== 'stein') this.sparkle(e.x, e.y - 0.4, 8); break;
      case 'leiter': this.sparkle(e.x, e.y - 0.2, 14); break;
      case 'kitzel': for (let i = 0; i < 4; i++) this.bit({ x: e.x * TILE + (i - 1.5) * 5, y: e.y * TILE - 16 - (i % 2) * 5, vy: -22, c: C.pink, kind: 'heart', life: 0.9 }); break;
      case 'kracks': this.burst(e.x, e.y - 0.2, C.stone, 14); this.jolt = 0.2; break;
      case 'aua': this.jolt = 0.3; this.burst(e.x, e.y - 0.6, [C.white, C.gold], 10, { up: 70, wide: 40 }); break;
      case 'truhe': this.sparkle(e.x, e.y - 0.7, 26); this.cheer = 1.2; break;
      case 'feuer': this.sparkle(e.x, e.y - 0.7, 12); break;
      case 'fang': this.burst(e.x, e.y - 0.3, e.gold ? C.gold : CONFETTI[e.game], 14, { up: 80, wide: 40 }); this.sparkle(e.x, e.y - 0.6, e.gold ? 16 : 7); this.bit({ x: e.x * TILE, y: e.y * TILE - 22, vy: -24, c: e.n > 1 ? C.gold : C.white, text: `+${e.n}`, life: 0.9 }); break;
      case 'schnurr': this.purr = 1.1; for (let i = 0; i < 3; i++) this.bit({ x: e.x * TILE + (i - 1) * 6, y: e.y * TILE - 15 - (i % 2) * 5, vy: -20, c: C.pink, kind: 'heart', life: 0.9 }); break;
      case 'rast': case 'warm': this.cheer = 0.9; for (let i = 0; i < 4; i++) this.bit({ x: w.s.x * TILE + (i - 1.5) * 5, y: w.s.y * TILE - 24 - (i % 2) * 5, vy: -20, c: C.pink, kind: 'heart', life: 1 }); break;
      case 'klavier': case 'musik': for (let i = 0; i < 6; i++) this.bit({ x: e.x * TILE + (i - 2.5) * 6, y: e.y * TILE - 22 - (i % 3) * 5, vy: -16, vx: (i - 2.5) * 3, c: [C.gold, C.pink, C.water][i % 3], kind: 'spark', life: 1 + i * 0.12 }); break;
      case 'malen': this.sparkle(e.x, e.y - 1, 12); break;
      case 'cozy': this.cheer = 1.3; this.sparkle(w.s.x, w.s.y - 1, 26); break;
      case 'idee': this.sparkle(w.s.x, w.s.y - 1.4, 10); break;
      case 'splash': case 'cast': this.burst(e.x!, e.y!, C.water, 10, { up: 50 }); break;
      case 'bite': this.burst(e.x!, e.y!, C.water, 14, { up: 80 }); break;
      case 'landed': this.cheer = 1.3; this.sparkle(w.s.x, w.s.y - 1.2, 14); break;
      case 'level': case 'goal': this.cheer = 1.1; this.sparkle(w.s.x, w.s.y - 0.9, 16); break;
      case 'step': if (w.speed > 4 && terrain[Math.floor(w.s.y) * W + Math.floor(w.s.x)] !== T.Steg) this.bit({ x: w.s.x * TILE + (Math.random() - 0.5) * 6, y: w.s.y * TILE, vz: 14, g: 20, c: w.season === 'winter' ? C.white : C.pale, size: 2, life: 0.32 }); break;
    }
  }
  /** Effects a scene asks for by name. */
  fx(kind: string, x: number, y: number) {
    const all = [C.pink, C.gold, C.water, C.white, C.leaf];
    if (kind === 'hearts') for (let i = 0; i < 9; i++) this.bit({ x: x * TILE + (Math.random() - 0.5) * 34, y: y * TILE - Math.random() * 14, vy: -18 - Math.random() * 18, c: C.pink, kind: 'heart', life: 0.9 + Math.random() * 0.7 });
    else if (kind === 'sparkle') this.sparkle(x, y, 18);
    else if (kind === 'confetti') { for (let i = 0; i < 70; i++) this.bit({ x: (x + (Math.random() - 0.5) * 9) * TILE, y: (y + (Math.random() - 0.5) * 5) * TILE, z: 40 + Math.random() * 60, vz: 30 - Math.random() * 40, vx: (Math.random() - 0.5) * 24, g: 30, c: all[i % 5], size: 2, life: 1.8 + Math.random() * 1.4, kind: 'leaf' }); }
    else if (kind === 'splash') this.burst(x, y, [C.water, C.white], 26, { up: 110, wide: 34, size: 3, life: 0.8 });
    else if (kind === 'snow') this.burst(x, y, C.white, 14, { up: 70, wide: 34, size: 3 });
    else if (kind === 'poof') this.burst(x, y, [C.pale, C.white, C.wood], 14, { up: 70, wide: 30, size: 3 });
    else if (kind === 'note') for (let i = 0; i < 5; i++) this.bit({ x: x * TILE + (i - 2) * 7, y: y * TILE - (i % 2) * 6, vy: -18, vx: (i - 2) * 4, c: all[i % 4], kind: 'spark', life: 0.9 + i * 0.1 });
    else if (kind === 'star') this.stars.push({ x: x * TILE, y: y * TILE, t: 0 });
    else if (kind === 'glow') this.glows.push({ x: x * TILE, y: y * TILE, a: Math.random() * 6 });
    else if (kind === 'flash') this.flash = 1;
  }
  /** Shooting stars, dancing fireflies and the light of a camera, all only on stage. */
  stars: { x: number; y: number; t: number }[] = []; glows: { x: number; y: number; a: number }[] = []; flash = 0;
  sparkle(x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; this.bit({ x: x * TILE, y: y * TILE, vx: Math.cos(a) * 46, vy: Math.sin(a) * 34, c: i % 3 ? C.gold : C.white, kind: 'spark', life: 0.7 }); } }
  private leafColor(s: Season, i: number): Rgb { return rgb({ fruehling: ['#8fd062', '#ffc3d4'], sommer: ['#5fae52', '#8fcf6a'], herbst: ['#f0903f', '#e0593f'], winter: ['#ffffff', '#dcecfa'] }[s][i % 2]); }

  private treeSheet(seed: number, s: Season) { const n = Math.floor(hash2(seed, 3, 77) * 5); return n > 3 ? (s === 'winter' ? 'tanne-0-winter' : 'tanne-0') : `baum-${n % 3}-${s}`; }
  private woodSheet(look: number, s: Season) { return look < 3 ? `baum-${look}-${s}` : look < 6 ? `tanne-0${s === 'winter' ? '-winter' : ''}` : `tanne-1${s === 'winter' ? '-winter' : ''}`; }
  siteSheet(b: Site, w: World) {
    if (b.id === 'baum') { const n = w.wishes(); return `wunschbaum-${n >= WISH_IDS.length ? 3 : n >= 4 ? 2 : n >= 1 ? 1 : 0}`; }
    let s = b.sheet; if (b.id === 'haus' && w.s.built.haus2) s = 'hof-2'; if (b.id === 'brunnen' && !w.wished('brunnen')) s = 'brunnen-alt';
    return w.season === 'winter' && this.r.atlas.has(`${s}-winter`) ? `${s}-winter` : s;
  }

  draw(w: World, dt: number, o: Hints) {
    const { r } = this, s = w.s, vw = r.width > 1 ? this.w : 216, vh = this.h, season = w.season, snow = season === 'winter';
    this.t += dt; this.cheer = Math.max(0, this.cheer - dt);
    const [lx, ly] = this.look ?? [s.x, s.y]; let tx = lx * TILE - vw / 2, ty = ly * TILE - vh * (w.stage ? (vh > vw ? 0.47 : 0.45) : o.title ? 0.5 : 0.54);
    if (w.stube) [tx, ty] = roomView(w.stube, tx, ty, vw, vh);
    if (!this.set) { this.x = tx; this.y = ty; this.set = true; } else if (!this.still) { this.x = damp(this.x, tx, o.title ? 1.5 : w.stage ? 4 : 7, dt); this.y = damp(this.y, ty, o.title ? 1.5 : w.stage ? 4 : 7, dt); }
    this.jolt = Math.max(0, this.jolt - dt);
    const [mw, mh] = w.inside ? [ROOM.w, ROOM.h] : [W, H], cx = clamp(this.x, 0, mw * TILE - vw), cy = clamp(this.y + Math.sin(this.jolt * 70) * this.jolt * 9, 0, mh * TILE - vh);
    r.begin(cx, cy); r.ground();
    if (w.cave) { drawCave(this, w, dt, o, cx, cy); return; }
    if (w.stube) { drawHome(this, w, dt, o); return; }
    const x0 = Math.floor(cx / TILE) - 1, y0 = Math.floor(cy / TILE) - 1, x1 = Math.ceil((cx + vw) / TILE) + 1, y1 = Math.ceil((cy + vh) / TILE) + 1, sees = (x: number, y: number, up = 1, m = 1) => x > x0 - m && x < x1 + m && y > y0 && y < y1 + up;
    const things: Thing[] = [], add = (y: number, draw: () => void) => things.push({ y, draw });
    const night = clamp((w.light - 18.6) / 2) + clamp((6.6 - w.light) / 1), dark = Math.min(1, night);
    const still = (sheet: string, frame = 0) => { const c = Object.values(r.atlas.json.sheets[sheet].clips)[0].frames[0]; return c[Math.min(c.length - 1, frame)]; };
    const pose = (x: number, y: number, sheet: string, o2: { frame?: number; key?: string; dx?: number; shade?: [number, number]; sort?: number; glow?: number } = {}) => {
      const f = o2.frame ?? still(sheet), px = x * TILE + (o2.dx ?? 0), py = y * TILE;
      if (o2.shade) r.disc(px + 1, py - 1, o2.shade[0], o2.shade[1], SHADOW, 0.22);
      add(o2.sort ?? y, () => r.sprite(f, px, py, { alpha: o2.key ? this.veil(o2.key, f, px, py, w, dt) : 1 }));
    };

    /* water glints and bubbles */
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
      const t = y * W + x; if (!isWater(t)) continue;
      const q = hash2(x, y, 31), p = (this.t * 0.33 + q * 7) % 1; if (q > 0.62) continue;
      const len = Math.round(Math.sin(p * Math.PI) * (3 + q * 9)); if (len > 1) r.rect((x + 0.2 + hash2(x, y, 32) * 0.6 + p * 0.25) * TILE, (y + 0.3 + q) * TILE, len, 1, C.glint, 0.75);
    }
    /* beds */
    for (const [k, p] of Object.entries(s.plots)) {
      const t = +k, x = (t % W) + 0.5, y = Math.floor(t / W) + 0.5; if (!sees(x, y)) continue;
      r.sprite(still(p.wet ? 'acker-nass' : 'acker', t % 2), x * TILE, y * TILE);
      if (!p.c) continue;
      const c = crop(p.c), g = p.g ?? 0, ripe = g >= c.days, f = g === 0 ? still('samen') : g / c.days < 0.34 && g < 2 && c.days > 2 ? still('keim') : still(`beet-${p.c}`, ripe ? 2 : g / c.days < 0.62 ? 0 : 1);
      const wave = Math.sin(this.t * 1.7 + x * 0.9 + y * 0.4), hop = ripe ? Math.max(0, Math.sin(this.t * 2.6 + t * 1.7)) * 1.6 : 0, sway = g > 0 && Math.abs(wave) > 0.75 ? Math.sign(wave) * 0.5 : 0;
      add(y + 0.3, () => r.sprite(f, x * TILE + sway, (y + 0.22) * TILE - Math.round(hop)));
    }
    for (const [k, id] of Object.entries(s.wild)) { const t = +k, x = (t % W) + 0.5, y = Math.floor(t / W) + 0.7; if (!sees(x, y)) continue; r.disc(x * TILE, y * TILE, 6, 2.5, SHADOW, 0.2); const f = r.atlas.json.sheets.ding.clips.idle.frames[0][icon(ITEMS[id].icon)], b = Math.sin(this.t * 2.2 + t) * 1.2; add(y, () => r.sprite(f, x * TILE, y * TILE - 8 + Math.round(b), { sx: 0.75, sy: 0.75 })); if (Math.random() < dt * 0.35) this.bit({ x: (x + Math.random() - 0.5) * TILE, y: y * TILE - 10, vy: -8, c: C.white, kind: 'spark', life: 0.6 }); }

    for (const [k, id] of Object.entries(s.giants)) {
      const t = +k, x = (t % W) + 0.5, y = Math.floor(t / W) + 0.5; if (!sees(x, y, 4, 2)) continue;
      const q = this.shakes.get(t) ?? 0, puff = Math.sin(this.t * 2.2) * 0.012;
      r.disc(x * TILE, (y + 1.05) * TILE, 29, 9, SHADOW, 0.26);
      add(y + 1.2, () => r.sprite(still(`riese-${id}`), x * TILE + (q > 0 ? Math.round(Math.sin(q * 50) * 2) : 0), (y + 1.1) * TILE, { sx: 1 - puff, sy: 1 + puff }));
      if (Math.random() < dt * 2) this.bit({ x: (x + (Math.random() - 0.5) * 3) * TILE, y: (y - Math.random() * 2) * TILE, vy: -8, c: C.gold, kind: 'spark', life: 0.7 });
    }

    /* growth */
    for (let i = 0; i < wood.length; i++) { const t = wood[i]; if (sees(t.x, t.y, 4, 2)) pose(t.x, t.y, this.woodSheet(t.look, season), { key: `w${i}` }); }
    for (const [i, t] of grove.entries()) if (sees(t.x, t.y, 4, 2)) pose(t.x, t.y, t.look > 3 ? `tanne-0${snow ? '-winter' : ''}` : `baum-${t.look % 3}-${season}`, { key: `g${i}` });
    for (const p of props) if (sees(p.x, p.y, 2)) { pose(p.x, p.y, p.sheet); if (p.sheet === 'deko-gartenlampe' && dark > 0.02) r.light(p.x * TILE, (p.y - 0.8) * TILE, 62, C.warm, dark, 0.6); }
    if (w.wished('garten')) for (const b of beds) if (sees(b.x, b.y)) pose(b.x, b.y, snow ? 'beet-schneerose' : season === 'herbst' ? (b.look % 2 ? 'blume-gelb' : 'beet-sonnenblume') : b.look % 3 ? `blume-${['rosa', 'weiss', 'blau', 'gelb'][b.look % 4]}` : 'beet-tulpe', { frame: snow || (season === 'herbst' && !(b.look % 2)) || (season !== 'herbst' && !(b.look % 3)) ? still(snow ? 'beet-schneerose' : season === 'herbst' ? 'beet-sonnenblume' : 'beet-tulpe', 2) : undefined });
    for (const f of flora) if (sees(f.x, f.y)) {
      const n = f.kind === 'blume' ? (snow || season === 'herbst' ? (f.look % 3 || f.x * 7 % 1 > 0.4 ? null : season === 'herbst' ? 'halm-herbst' : 'halm-winter') : `blume-${['rosa', 'weiss', 'blau', 'gelb'][f.look % 4]}`) : f.kind === 'halm' ? `halm${season === 'herbst' ? '-herbst' : snow ? '-winter' : ''}` : f.kind === 'schilf' ? `schilf${snow ? '-winter' : ''}` : f.kind === 'busch' ? `busch-${season}` : snow ? 'halm-winter' : 'pilz';
      const tile = Math.floor(f.y) * W + Math.floor(f.x);
      if (n && !s.decor[tile]) pose(f.x, f.y, n, { dx: Math.sin(this.t * 1.4 + f.x) > 0.6 ? 1 : 0 });
    }
    const node = (t: number, k: string) => {
      const x = (t % W) + 0.5, y = Math.floor(t / W) + 0.75; if (!sees(x, y, 4, 2)) return;
      const q = this.shakes.get(t) ?? 0, dx = q > 0 ? Math.round(Math.sin(q * 60) * 1.6) : 0;
      if (k === 'baum') pose(x, y, this.treeSheet(t, season), { key: `n${t}`, dx, shade: [13, 5] });
      else if (k === 'fels') pose(x, y, snow ? 'fels-winter' : 'fels', { dx, shade: [10, 4] }); else if (k === 'kristall') { pose(x, y, 'kristallfels', { dx, shade: [10, 4] }); r.light(x * TILE, y * TILE - 8, 34, C.violet, 0.25 + dark * 0.6); }
      else if (k === 'gras') pose(x, y, `hohesgras${season === 'herbst' ? '-herbst' : snow ? '-winter' : ''}`, { dx: dx || (Math.sin(this.t * 1.5 + x) > 0.5 ? 1 : 0) }); else pose(x, y - 0.15, 'ast', { dx });
    };
    for (const [t, k] of nodes) { if (w.node(t)) node(t, k); else if (k === 'baum' && s.gone[t] < 9999) { const x = (t % W) + 0.5, y = Math.floor(t / W) + 0.75; if (sees(x, y)) pose(x, y, 'stumpf', {}); } }
    for (const [t, k] of Object.entries(s.debris)) node(+t, k);
    for (const [t, v] of this.shakes) if (v - dt <= 0) this.shakes.delete(t); else this.shakes.set(t, v - dt);
    this.falling = this.falling.filter((f) => (f.t += dt) < 0.75);
    for (const f of this.falling) add(f.y + 0.1, () => r.sprite(still(f.look), f.x * TILE, (f.y + 0.25) * TILE, { rot: Math.min(1.5, f.t * f.t * 4.5), alpha: clamp((0.75 - f.t) * 4) }));

    /* houses and furniture */
    const lit = (x: number, y: number, rad: number, p: number, c = C.warm) => { if (dark > 0.02) r.light(x * TILE, y * TILE, rad, c, p * dark * (0.95 + Math.sin(this.t * 7 + x * 3) * 0.03), 0.6); };
    for (const b of SITES) if (w.siteThere(b) && sees(b.x, b.y, 7, 3)) {
      const sh = this.siteSheet(b, w), mill = b.id === 'muehle';
      pose(b.x, b.y, sh, { key: b.id, frame: mill ? (w.wished('muehle') ? this.frame(sh, 'idle', this.t * (w.weather === 'wind' ? 2 : 1)).frame : undefined) : undefined });
      if (b.w >= 3 && !['geroell', 'absperrung', 'tafel', 'baum'].includes(b.id)) { lit(b.x - b.w * 0.27, b.y - 0.1, 52, 0.95); lit(b.x + b.w * 0.27, b.y - 0.1, 52, 0.95); }
      if (b.id === 'baum') lit(b.x, b.y - 2.4, 110, 0.25 + w.wishes() * 0.12, C.gold);
      if (b.id === 'absperrung') { lit(b.x - 1.2, b.y - 0.9, 40, 0.7); lit(b.x + 1.2, b.y - 0.9, 40, 0.7); }
      const sm = SMOKE[b.id]; if (sm && Math.random() < dt * 1.7) this.bit({ x: (b.x + sm[0]) * TILE, y: b.y * TILE - sm[1] * TILE, vy: -13, vx: w.weather === 'wind' ? 18 : 4, c: C.white, kind: 'smoke', life: 2.4, size: 3 });
      const sign = w.party || w.stage || o.title ? null : this.sign(b, w); if (sign) this.bubble(things, b.x, b.y - ({ haus: 4.2, muehle: 4.4, bienenstock: 1.5, brunnen: 2.3, brett: 1.9, baum: 6.4 }[b.id] ?? 1.75), sign, b.y + 0.02);
    }
    if (w.wished('laternen')) for (const [x, y] of lamps) if (sees(x, y, 3)) { pose(x, y, `laterne${snow ? '-winter' : ''}`); lit(x, y - 1.2, 74, 1.15); }
    if (s.built.huehnerstall) for (const t of fence) { const x = (t % W) + 0.5, y = Math.floor(t / W) + 0.7; if (sees(x, y, 2)) pose(x, y, `${t % W === 22 && Math.floor(t / W) < 28 ? 'gatter-seite' : 'gatter'}${snow ? '-winter' : ''}`); }
    if (s.built.glasgarten) { const f = FIELDS[4]; for (const y of [0, 2, 4]) { const gx = (f.x + f.w / 2) * TILE, gy = (f.y + y) * TILE; add(f.y + y + 0.05, () => r.sprite(still('glasbogen'), gx, gy, { alpha: 0.85 })); } r.rect((f.x + f.w / 2) * TILE, (f.y + f.h / 2 - 0.9) * TILE, f.w * TILE + 4, f.h * TILE, C.glint, 0.1); }
    if (w.feast) { for (const [x, y] of [[52.4, 29.2], [57.6, 29.2], [55, 35.9]]) pose(x, y + 1.2, 'girlande', { sort: y + 1.2 }); for (let i = 0; i < 9; i++) { const x = 50.4 + i * 1.15, y = 32.6 + Math.sin(i * 1.9) * 0.4; lit(x, y - 1.6, 46, 0.7, i % 2 ? C.pink : C.gold); } if (Math.random() < dt * 9) this.bit({ x: (50 + Math.random() * 10) * TILE, y: (29 + Math.random() * 7) * TILE, z: 46, vz: -14, vx: (Math.random() - 0.5) * 20, c: [C.pink, C.gold, C.water, C.white][Math.floor(Math.random() * 4)], size: 2, life: 2.4, kind: 'leaf' }); }
    for (const [t, d] of Object.entries(s.decor)) { const x = (+t % W) + 0.5, y = Math.floor(+t / W) + 0.75; if (!sees(x, y, 4)) continue;
      const tree = s.trees[t]; if (tree) {
        const big = tree.age >= TREE_GROWN, f = decor(d).fruit!;
        pose(x, y, big ? `baum-${season === 'winter' && f === 'mandarine' ? '2-sommer' : f === 'kirsche' ? `1-${season}` : `0-${season}`}` : `baeumchen-${season}`, { key: `o${t}`, shade: big ? [14, 5] : [7, 3], dx: tree.n && Math.sin(this.t * 2 + x) > 0.8 ? 1 : 0 });
        if (tree.n) { const fi = r.atlas.json.sheets.ding.clips.idle.frames[0][icon(f)]; for (let i = 0; i < tree.n; i++) { const [ox, oy] = [[-10, -36], [9, -41], [1, -30], [-3, -50], [15, -30], [-15, -46]][i]; add(y + 0.02, () => r.sprite(fi, x * TILE + ox, y * TILE + oy + Math.sin(this.t * 2 + i) * 0.6, { sx: 0.44, sy: 0.44 })); } }
        continue;
      }
      if (d === 'trittstein') r.sprite(still('deko-trittstein'), x * TILE, (y - 0.2) * TILE); else pose(x, y, `deko-${d}`, { shade: d === 'zaun' || d === 'bluetenbogen' ? undefined : [7, 3] }); if (d === 'gartenlampe') lit(x, y - 0.8, 62, 1.05); if (d === 'regner' && w.hour < 7.5 && Math.random() < dt * 14) this.burst(x, y - 0.3, C.water, 1, { up: 70, wide: 40 }); }

    /* everybody */
    for (const a of w.herd) {
      if (!sees(a.x, a.y)) continue;
      const pet = w.pet(a.id)!, small = pet.age < GROWN, joy = this.joy.get(a.id) ?? 0, l = this.frame(small ? `${pet.kind}-klein` : pet.kind, joy > 0 ? 'happy' : a.moving ? 'walk' : 'idle', a.t, a.face), big = pet.kind === 'huhn' || pet.kind === 'ente';
      if (joy > 0) this.joy.set(a.id, joy - dt);
      r.disc(a.x * TILE, a.y * TILE - 1, big || small ? 6 : 10, big || small ? 2.5 : 4, SHADOW, 0.24);
      add(a.y, () => r.sprite(l.frame, a.x * TILE, a.y * TILE, { flip: l.flip }));
      if (pet.ready) this.bubble(things, a.x, a.y - (big ? 1.2 : 1.7), animal(pet.kind).gives, a.y + 0.01); else if (!pet.petted && Math.hypot(a.x - s.x, a.y - s.y) < 3) this.bubble(things, a.x, a.y - (big ? 1.2 : 1.7), 'herz-leer', a.y + 0.01);
    }
    if (w.stage) drawStage(this, w.stage, dt, things, lit);
    else for (const p of w.people) {
      if (p.home || !sees(p.x, p.y, 2)) continue;
      const l = this.frame(dress(w, p.id), p.moving ? 'walk' : 'idle', p.t, p.face), b = s.people[p.id], hop = w.feastOpen || w.party ? Math.abs(Math.sin(this.t * 4 + p.x)) * 3 : 0;
      r.disc(p.x * TILE, p.y * TILE - 1, 9, 3.5, SHADOW, 0.26);
      add(p.y, () => r.sprite(l.frame, p.x * TILE, p.y * TILE - hop, { flip: l.flip }));
      const rq = w.requestOf(p.id), sign = !b.met ? 'frage' : w.birthday === p.id && w.canGift(p.id) ? 'geschenk' : b.seen < w.hearts(p.id) ? 'herz' : rq && w.has(rq.item) >= rq.n ? 'haken' : rq ? 'zettel' : null;
      if (sign && !w.party && !o.title) this.bubble(things, p.x, p.y - 2.35, sign, p.y + 0.01);
    }
    /* what the scenes have left behind, and the letter that calls to the next one */
    if (s.stories.willkommen !== undefined && w.stage?.story.id !== 'willkommen' && sees(33.6, 28.2, 2)) pose(33.6, 28.2, 'schild', { shade: [22, 3] });
    if (s.stories.otto !== undefined && w.stage?.story.id !== 'otto' && sees(OTTO[0], OTTO[1], 6, 3)) {
      pose(54.4, 57.9, 'boot', { frame: this.frame('boot').frame });
      if (w.otto && !w.stage) { const l = this.frame('otto', 'idle', this.t, Math.hypot(s.x - OTTO[0], s.y - OTTO[1]) < 3 ? Math.atan2(s.y - OTTO[1], s.x - OTTO[0]) : Math.PI / 2); r.disc(OTTO[0] * TILE, OTTO[1] * TILE - 1, 9, 3.5, SHADOW, 0.26); add(OTTO[1], () => r.sprite(l.frame, OTTO[0] * TILE, OTTO[1] * TILE, { flip: l.flip })); }
    }
    if (w.meeting && !w.stage && !w.party && !o.title && sees(...w.meeting.at, 3)) {
      const [x, y] = w.meeting.at, u = (this.t * 0.8) % 1, f = r.atlas.json.sheets.ding.clips.idle.frames[0][icon('einladung')], up = Math.abs(Math.sin(this.t * 2.4)) * 5;
      r.ring(x * TILE, y * TILE, 8 + u * 12, 4 + u * 6, C.gold, 0.8 * (1 - u), 1.6); r.disc(x * TILE, y * TILE, 7, 3, SHADOW, 0.25); add(y, () => r.sprite(f, x * TILE, y * TILE - 14 - up)); lit(x, y - 0.6, 46, 0.9, C.gold);
      if (Math.random() < dt * 5) this.bit({ x: (x + Math.random() * 1.4 - 0.7) * TILE, y: y * TILE - 4 - Math.random() * 18, vy: -9, c: C.gold, kind: 'spark', life: 0.7 });
    }
    if (w.cat && !w.stage && sees(w.cat.x, w.cat.y)) this.cat(w, dt, things, snow);
    if (w.party) drawParty(this, w, dt, things, cx, cy);
    if (!w.stage) { this.pip(w, dt, things); lit(s.x, s.y - 0.5, 70, 0.6); }
    things.sort((a, b) => a.y - b.y);
    for (const t of things) t.draw();
    this.particles(dt);

    /* insects: butterflies by day, fireflies by night */
    if (season !== 'winter' && w.weather !== 'regen' && !w.party) for (const [i, b] of this.bugs.entries()) {
      if (!b.on || Math.abs(b.x - cx - vw / 2) > vw || Math.abs(b.y - cy - vh / 2) > vh) { b.x = cx + Math.random() * vw; b.y = cy + Math.random() * vh; b.on = true; }
      const fly = dark > 0.4; if (!fly && i > 4) continue;
      b.a += (Math.random() - 0.5) * dt * 9; b.x += Math.cos(b.a) * dt * (fly ? 9 : 20); b.y += Math.sin(b.a) * dt * (fly ? 6 : 13);
      if (fly) { const g = Math.max(0, Math.sin(this.t * 2 + i * 2.1)); if (g > 0.1) { r.onTop(() => r.rect(b.x, b.y, 2, 2, rgb('#eaff8f'), g)); r.light(b.x, b.y, 22, rgb('#c8ef55'), g * 0.7); } }
      else { const q = Math.abs(Math.sin(this.t * 13 + i)), c = [C.pink, C.white, C.gold, C.water, C.violet][i]; const y = b.y - 10 + Math.sin(this.t * 3 + i) * 3; r.rect(b.x - 1 - q * 1.4, y, 1 + q * 2, 3, c); r.rect(b.x + 1 + q * 1.4, y, 1 + q * 2, 3, c); r.rect(b.x, y, 1, 3, C.ink); }
    }
    r.onTop(() => this.top(w, dt, o, cx, cy, vw, vh, dark));
    const c = tint(w.light), wet = w.weather === 'regen' ? [0.8, 0.86, 0.97] : w.weather === 'schnee' ? [0.95, 0.98, 1.04] : [1, 1, 1];
    r.end({ ambient: [c[0] * wet[0], c[1] * wet[1], c[2] * wet[2]], haze: [0.05, 0.03, 0.02], vignette: 0.12 + dark * 0.3, fade: this.curtain, fadeTo: [0.05, 0.03, 0.08] });
  }
  cat(w: World, dt: number, things: Thing[], snow: boolean) {
    const c0 = w.cat, { r } = this, s = w.s, add = (y: number, draw: () => void) => things.push({ y, draw });
    if (!c0) return;
    this.purr = Math.max(0, this.purr - dt);
    const clip = this.purr > 0 ? 'happy' : c0.moving ? 'walk' : c0.mood === 'schläft' ? 'nap' : c0.mood === 'buddelt' ? 'dig' : 'idle', l = this.frame('katze', clip, c0.t, c0.face);
    r.disc(c0.x * TILE, c0.y * TILE - 1, 6, 2.6, SHADOW, 0.24);
    add(c0.y, () => r.sprite(l.frame, c0.x * TILE, c0.y * TILE - c0.up, { flip: l.flip }));
    if (c0.mood === 'buddelt') { this.bubble(things, c0.x, c0.y - 1.55, 'pfote', c0.y + 0.01); if (Math.random() < dt * 14) this.burst(c0.x, c0.y, snow ? C.white : C.soil, 1, { up: 60, wide: 30 }); }
    else if (!s.cat?.met) this.bubble(things, c0.x, c0.y - 1.5, 'herz', c0.y + 0.01);
    if (clip === 'nap' && Math.random() < dt * 0.9) this.bit({ x: c0.x * TILE + 7, y: c0.y * TILE - 12 - c0.up, vy: -9, vx: 4, c: C.white, text: 'z', kind: 'zzz', life: 1.4 });
  }
  pip(w: World, dt: number, things: Thing[]) {
    const { r } = this, s = w.s, add = (y: number, draw: () => void) => things.push({ y, draw });
    const a = w.act, clip = this.cheer > 0 && !a && !w.moving ? 'cheer' : w.line ? 'fish' : a ? ({ hoe: 'hoe', water: 'water', chop: 'chop', cast: 'cast', sow: 'pick', pick: 'pick', pet: 'pick' } as const)[a.clip] : w.moving ? 'walk' : 'idle';
    const time = a && this.cheer <= 0 ? (a.t / a.time) * r.atlas.duration('pip', clip) * 0.999 : clip === 'walk' ? w.walked * 0.145 * 1.35 : this.t, l = this.frame('pip', clip, time, clip === 'cheer' ? Math.PI / 2 : w.face);
    r.disc(s.x * TILE, s.y * TILE - 1, 8, 3.2, SHADOW, 0.28);
    add(s.y, () => r.sprite(l.frame, s.x * TILE, s.y * TILE, { flip: l.flip }));
    if (a?.clip === 'water' && !a.did && Math.random() < dt * 60) this.bit({ x: (s.x + Math.cos(w.face) * 0.8) * TILE, y: (s.y + Math.sin(w.face) * 0.8) * TILE, z: 12, vz: 10, g: 200, c: C.water, life: 0.35 });
    if (w.line) this.line(w, things);
  }
  /** Size of the picture in game pixels, set by the owner on resize. */
  w = 216; h = 400;

  /** Trees and houses turn glassy while Pip is behind them. */
  private veil(key: string, f: number, px: number, py: number, w: World, dt: number) {
    const q = this.r.atlas.size(f), x = w.s.x * TILE, y = w.s.y * TILE, hid = !this.look && y < py - 3 && y > py - q.oy + 6 && x > px - q.ox + 5 && x < px - q.ox + q.w - 5, a = this.fades.get(key) ?? 1;
    if (!hid && a >= 1) return 1;
    const n = damp(a, hid ? 0.42 : 1, 9, dt); if (n > 0.99 && !hid) this.fades.delete(key); else this.fades.set(key, n);
    return n;
  }
  bubble(things: Thing[], x: number, y: number, id: string, sort: number) {
    const { r } = this, f = r.atlas.json.sheets.ding.clips.idle.frames[0][icon(ITEMS[id]?.icon ?? id)], b = Math.round(Math.sin(this.t * 3 + x) * 1.5), px = Math.round(x * TILE), py = Math.round(y * TILE) + b;
    things.push({ y: sort + 9, draw: () => r.onTop(() => { r.disc(px, py, 10, 9, C.ink, 0.85); r.disc(px, py, 9, 8, C.pale); r.rect(px, py + 9, 4, 3, C.pale); r.sprite(f, px, py, { sx: 0.5, sy: 0.5 }); }) });
  }
  private sign(b: Site, w: World): string | null {
    const s = w.s;
    if (b.id in MACHINES) { const m = s.machines[b.id]; return m && m.at <= w.now() ? m.out : null; }
    switch (b.id) {
      case 'bienenstock': return s.daily.honig ? 'honig' : null;
      case 'muehle': return w.wished('muehle') && !s.daily.muehle ? 'mehl' : null;
      case 'brunnen': return w.wished('brunnen') && !s.daily.brunnen ? 'taler' : null;
      case 'tafel': return w.feastOpen && !s.feasts[String(s.day)] ? 'stern' : null;
      case 'baum': return WISH_IDS.some((i) => !w.wished(i) && Object.entries(wish(i).needs).some(([n, k]) => (s.wishes[i]?.given[n] ?? 0) < k && w.stock(n) > 0 && n !== 'holz' && n !== 'stein')) || WISH_IDS.some((i) => !w.wished(i) && w.wishFull(i)) ? 'butterblume' : null;
      case 'haus': return s.energy <= 0 || w.hour >= 22 ? 'nacht' : null;
      case 'huehnerstall': case 'stall': return !w.herd.length && s.animals.some((a) => animal(a.kind).home === b.id && (a.ready || !a.petted)) ? 'pfote' : null;
    }
    return null;
  }
  private line(w: World, things: Thing[]) {
    const l = w.line!, { r } = this, s = w.s, bite = l.phase !== 'wait', bx = l.x * TILE, by = l.y * TILE + (bite ? Math.sin(this.t * 30) * 1.5 + 2 : Math.sin(this.t * 3) * 1), ax = s.x * TILE + Math.cos(w.face) * 15, ay = s.y * TILE + Math.sin(w.face) * 9 - 30;
    things.push({ y: Math.max(s.y, l.y) + 0.02, draw: () => {
      const n = 14; for (let i = 0; i <= n; i++) { const t = i / n; r.rect(ax + (bx - ax) * t, ay + (by - 3 - ay) * t + Math.sin(t * Math.PI) * (l.phase === 'pull' ? 0 : 7), 1, 1, C.white, 0.85); }
      r.ring(bx, by + 1, 6 + ((this.t * 5) % 5), 2.5 + ((this.t * 2) % 2), C.white, 0.35, 1);
      if (l.phase !== 'pull') { r.disc(bx, by - 2, 2.6, 2.6, C.white); r.rect(bx, by - 3.5, 5, 2, C.red); }
    } });
  }

  particles(dt: number) {
    const { r } = this;
    this.bits = this.bits.filter((b) => (b.t += dt) < b.life);
    for (const b of this.bits) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= b.g * dt; b.z += b.vz * dt; if (b.z < 0 && b.kind !== 'smoke') { b.z = 0; b.vz = 0; b.vx *= 0.8; b.vy *= 0.8; }
      const k = 1 - b.t / b.life, y = b.y - b.z;
      if (b.icon !== undefined) { const f = r.atlas.json.sheets.ding.clips.idle.frames[0][b.icon], pop = b.t < 0.14 ? 0.5 + b.t * 3.6 : 1; b.vy *= Math.exp(-2.4 * dt); r.onTop(() => { r.sprite(f, b.x, y, { sx: pop * 0.8, sy: pop * 0.8, alpha: clamp(k * 4) }); if (b.text) r.text(b.text, b.x + 9, y + 5, { align: 0, alpha: clamp(k * 4) }); }); }
      else if (b.kind === 'zzz') r.onTop(() => r.text('z', b.x, y, { alpha: clamp(k * 3) }));
      else if (b.kind === 'heart') r.onTop(() => { const a = clamp(k * 3); r.rect(b.x - 1.5, y - 1, 3, 3, b.c, a); r.rect(b.x + 1.5, y - 1, 3, 3, b.c, a); r.rect(b.x, y + 1, 4, 2, b.c, a); r.rect(b.x, y + 2.5, 2, 1, b.c, a); });
      else if (b.kind === 'spark') r.onTop(() => { const q = Math.ceil(k * 3); r.rect(b.x, y, q * 2 - 1, 1, b.c, k); r.rect(b.x, y, 1, q * 2 - 1, b.c, k); });
      else if (b.kind === 'smoke') r.disc(b.x, y, b.size + (1 - k) * 5, b.size + (1 - k) * 4, b.c, k * 0.42);
      else { if (b.kind === 'leaf') b.x += Math.sin(b.t * 6 + b.life * 40) * dt * 18; r.rect(b.x, y, b.size, b.size, b.c, clamp(k * 3)); }
    }
  }

  private top(w: World, dt: number, o: Hints, cx: number, cy: number, vw: number, vh: number, dark: number) {
    const { r } = this, season = w.season;
    this.marks(o);
    if (this.flash > 0) { r.rectAt(vw / 2, vh / 2, vw + 4, vh + 4, C.white, Math.min(1, this.flash * 1.4)); this.flash -= dt * 1.6; }
    if (o.placing) { const x = (o.placing.tile % W) + 0.5, y = Math.floor(o.placing.tile / W) + 0.5; r.rect(x * TILE, y * TILE, 20, 20, o.placing.ok ? C.leaf : C.red, 0.4); if (o.ghost && r.atlas.has(`deko-${o.ghost}`)) r.sprite(r.atlas.look(`deko-${o.ghost}`, 'idle', 0).frame, x * TILE, (y + 0.25) * TILE, { alpha: 0.8 }); }
    /* weather, in screen space with a hint of depth */
    const fall = (n: number, seed: number, f: (x: number, y: number, k: number, q: number) => void, vx: number, vy: number) => { for (let i = 0; i < n; i++) { const q = hash2(i, seed, 1), z = 0.6 + hash2(i, seed, 4) * 0.6, x = hash2(i, seed, 2) * (vw + 40) + this.t * vx * z - cx * 0.9 * z, y = q * (vh + 40) + this.t * vy * z - cy * 0.9 * z; f(((x % (vw + 40)) + vw + 40) % (vw + 40) - 20, ((y % (vh + 40)) + vh + 40) % (vh + 40) - 20, z, q); } };
    const area = (vw * vh) / 100000;
    if (w.weather === 'regen') { const c = rgb('#cfe6ff'); fall(Math.round(110 * area), 1, (x, y, z) => { r.rectAt(x, y, 1, Math.round(5 * z + 2), c, 0.38 * z); }, -34, 330); this.rain -= dt; while (this.rain < 0) { this.rain += 0.02; this.bit({ x: cx + Math.random() * vw, y: cy + Math.random() * vh, vz: 24, g: 160, c: C.glint, life: 0.2, z: 1 }); } }
    else if (w.weather === 'schnee') fall(Math.round(110 * area), 2, (x, y, z, q) => r.rectAt(x + Math.sin(this.t * 1.3 + q * 40) * 6, y, z > 0.95 ? 2 : 1, z > 0.95 ? 2 : 1, C.white, 0.9), -9, 26);
    if (w.weather === 'wind' || ((season === 'herbst' || season === 'fruehling') && w.weather === 'sonne')) { const gust = w.weather === 'wind', n = Math.round((gust ? 34 : 9) * area); if (season !== 'winter') fall(n, 3, (x, y, z, q) => { const a = this.t * 3 + q * 30, c = this.leafColor(season, season === 'fruehling' ? 1 : Math.floor(q * 9)); r.rectAt(x + Math.sin(a) * 7, y + Math.cos(a * 0.7) * 4, Math.sin(a) > 0 ? 3 : 2, Math.sin(a) > 0 ? 2 : 3, c, 0.95); }, gust ? -95 : -16, gust ? 26 : 15); if (gust) for (let i = 0; i < 4; i++) { const p = (this.t * 0.5 + i * 0.29) % 1, y = hash2(i, Math.floor(this.t * 0.5 + i * 0.29), 7) * vh; r.rectAt(vw * (1.2 - p * 1.6), y, 40 * Math.sin(p * Math.PI), 1, C.white, 0.35); } }
    if (dark > 0.3 && !o.title) void POND;
  }
  /** Jobs, the thing in reach and the thumb stick. */
  marks(o: Hints) {
    const { r } = this;
    const frame = (x: number, y: number, hw: number, hh: number, c: Rgb, a: number) => { const q = Math.sin(this.t * 5) > 0 ? 1 : 0, L = 4; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const px = x + sx * (hw + q), py = y + sy * (hh + q); r.rect(px - sx * L / 2 + sx * 0.5, py, L, 1, c, a); r.rect(px, py - sy * L / 2 + sy * 0.5, 1, L, c, a); } };
    for (const j of o.jobs) if ('tile' in j) { r.rect(j.x * TILE, j.y * TILE, 16, 16, C.gold, 0.28); } else if (j.kind === 'gehen') r.ring(j.x * TILE, j.y * TILE, 7, 4, C.white, 0.6, 1.4);
    const t = o.target; if (t && !o.jobs.length && t.kind !== 'site' && t.kind !== 'person' && t.kind !== 'animal' && t.kind !== 'tier' && t.kind !== 'water') frame(t.x * TILE, t.y * TILE, 9, 9, C.white, 0.95);
    const b = o.stick?.base; if (b) { r.disc(b.x + r.camX, b.y + r.camY, 23, 23, C.white, 0.14); r.ring(b.x + r.camX, b.y + r.camY, 23, 23, C.white, 0.45, 1.5); r.disc(b.kx + r.camX, b.ky + r.camY, 10, 10, C.white, 0.6); }
  }
  /** Where a spot of the valley is on the canvas. */
  toWorld(x: number, y: number): [number, number] { return [(x + this.r.camX) / TILE, (y + this.r.camY) / TILE]; }
  toScreen(x: number, y: number): [number, number] { return [x * TILE - this.r.camX, y * TILE - this.r.camY]; }
}
void CROPS;
