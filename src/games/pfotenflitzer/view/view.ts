import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedMesh, LinearSRGBColorSpace, Matrix4, Mesh, PerspectiveCamera, Quaternion, Scene, Vector2, Vector3, WebGLRenderer, type ShaderMaterial } from 'three';
import { clamp, damp, ease, lerp } from '@kit/math';
import type { Viewport } from '@kit/viewport';
import { panes, type Pane } from '../pane';
import { BODY_IDS, HAT_IDS, ITEM_IDS, RACER_IDS, type BodyId, type HatId, type ItemId, type RacerId } from '../sim/data';
import { tierOf, type Kart } from '../sim/kart';
import { COUNTDOWN, type Race, type RaceEvent } from '../sim/race';
import { wrap } from '../sim/track';
import { Clay } from './clay';
import { Driver, SIZE } from './driver';
import { Particles, Skids, type Dot } from './fx';
import { buildHat } from './hats';
import { boxShape, coinShape, itemShape, jamShape } from './items';
import { WALKERS } from './props';
import { buildChassis, buildHead, buildWheel, CHASSIS } from './racers';
import { clayMaterial, plainMaterial, setColor, world } from './shade';
import { buildWorld, type World } from './world';
import { PLACES, themeOf, type Theme } from './themes';
import { gateShape, type GateLook } from './gates';

export interface Spot { x: number; y: number; z: number; a: number }
export type Shot = 'chase' | 'demo' | 'finish' | 'garage' | 'podium';
const R = Math.random, { sin, cos, PI } = Math;

/** What floats around the player: how many a second and how fast it rises. */
const AIR: Partial<Record<Theme['air'], { dot: Dot; rate: number; up: number; size: number; light?: boolean }>> = {
  petal: { dot: 'petal', rate: 9, up: -1.1, size: 0.11 }, sprinkle: { dot: 'petal', rate: 9, up: -1.1, size: 0.11 }, snow: { dot: 'flake', rate: 68, up: -2.4, size: 0.12 },
  firefly: { dot: 'spark', rate: 7, up: 0.3, size: 0.2, light: true }, glitter: { dot: 'star', rate: 9, up: 0.3, size: 0.11, light: true }, bubble: { dot: 'ring', rate: 22, up: 1.7, size: 0.13 }, ember: { dot: 'spark', rate: 26, up: 1.5, size: 0.15, light: true },
};
/** Some rivals dress up, and always the same way for the same track. */
function rivalHat(racer: RacerId, track: string): HatId | '' { const h = [...racer + track].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 5) >>> 3; return h % 5 < 2 ? HAT_IDS[(h >> 4) % 7] : ''; }

/** One camera and what it remembers from frame to frame. Two players have one each. */
class Lens {
  readonly camera = new PerspectiveCamera(70, 1, 0.4, 900); readonly eye = new Vector3();
  yaw = 0; shake = 0; fov = 70; high = 0; swing = 0;
  /** The race is over for this one, the camera comes round to the front. */
  done = false;
  /** How solid each kart is, seen from here. */
  solid: number[] = [];
}

export class View {
  readonly gl: WebGLRenderer;
  private lenses = [new Lens()];
  get camera() { return this.lenses[0].camera; }
  readonly scene = new Scene();
  private world: World | null = null; private worldKey = '';
  drivers: Driver[] = [];
  private prev: Spot[] = []; private now: Spot[] = [];
  private stuff = new Group(); private walkers: Mesh[] = []; private ents = new Map<number, Mesh>(); private spare = new Map<string, Mesh[]>();
  private gates: Mesh[] = [];
  private coins!: InstancedMesh; private boxes!: InstancedMesh;
  private matte = clayMaterial({ gloss: 0.6 }); private soft = clayMaterial({ gloss: 0.15 });
  readonly dots = new Particles(); readonly skids = new Skids();
  private garage = new Scene(); private show: Driver | null = null; private heroes: Driver[] = []; private steps = new Group(); private glitter = new Particles(); private sky!: Mesh; private showKey = '';
  time = 0; shot: Shot = 'chase'; ghost: { driver: Driver; at: Spot | null } | null = null;
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Share of the full resolution; goes down by itself on slow phones. */
  scale = 1; private slow = 0; private fast = 0; private cap = 2;
  private off: () => void;

  constructor(canvas: HTMLCanvasElement, private port: Viewport) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.gl.outputColorSpace = LinearSRGBColorSpace; this.gl.info.autoReset = true;
    this.scene.add(this.stuff, this.dots.mesh, this.skids.mesh);
    this.off = port.onResize(() => this.size());
    this.buildGarage();
  }

  private size() {
    const { width: w, height: h, css } = this.port, dpr = 1 / css, want = Math.min(this.cap, dpr) / dpr * this.scale;
    this.gl.setSize(Math.max(2, Math.round(w * want)), Math.max(2, Math.round(h * want)), false);
  }
  private get panes() { return panes(this.lenses.length, this.port.width, this.port.height); }
  /** Keeps the picture smooth: gives up sharpness before it gives up frames. */
  private pace(dt: number) {
    if (dt > 0.1) return;
    if (dt > 0.0215) this.slow++; else { this.slow = Math.max(0, this.slow - 0.4); this.fast++; }
    if (this.slow > 40 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale * 0.86); this.slow = 0; this.fast = -900; this.size(); }
    else if (this.fast > 1500 && this.scale < 1) { this.scale = Math.min(1, this.scale * 1.08); this.fast = 0; this.size(); }
  }

  /* ------------------------------------------------ setting the stage */
  load(race: Race, hat: HatId | '' = '') {
    const key = `${race.setup.track}${race.track.mirror}${race.setup.sky ?? 'tag'}`;
    if (key !== this.worldKey) { if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); } this.world = buildWorld(race.track, race.setup.sky); this.scene.add(this.world.group); this.worldKey = key; }
    this.light();
    this.drivers.forEach((d) => d.dispose()); this.drivers = race.karts.map((k) => new Driver(k.racer, k.body, k.human ? 0.95 : 0.62, false, k.id === 0 ? hat : (race.job?.mission.boss?.hat ?? rivalHat(k.racer, race.setup.track)))); this.drivers.forEach((d) => d.add(this.scene));
    this.ghost?.driver.dispose(); this.ghost = null;
    this.stuff.clear(); this.ents.clear(); this.spare.clear(); this.dots.clear(); this.skids.clear();
    const inst = (g: BufferGeometry, m: ShaderMaterial, n: number) => { const i = new InstancedMesh(g, m, Math.max(1, n)); i.instanceMatrix.setUsage(DynamicDrawUsage); i.frustumCulled = false; i.count = n; this.stuff.add(i); return i; };
    this.coins = inst(coinShape(), this.matte, race.track.coins.length); this.boxes = inst(boxShape(), this.matte, race.solo ? 0 : race.track.boxes.length);
    const w = WALKERS[race.track.def.theme], c = new Clay(); c.detail = 0.8; w.build(c); const g = c.build();
    this.walkers = race.track.critters.map(() => { const m = new Mesh(g, this.soft); m.frustumCulled = false; this.stuff.add(m); return m; });
    this.gates = (race.job?.gates ?? []).map((q) => { const m = new Mesh(gateShape('wait'), this.soft), at = race.track.main.place(q.s, q.lat); m.position.set(at.x, at.y, at.z); m.rotation.y = at.a; this.stuff.add(m); return m; });
    this.keep(race); this.keep(race);
    this.lenses = race.players.map((k, i) => { const l = i ? new Lens() : this.lenses[0]; Object.assign(l, { yaw: k.a, high: k.y, swing: 0, shake: 0, done: false, solid: race.karts.map(() => 1) }); l.camera.clearViewOffset(); return l; });
  }
  private light() { const t = this.world!.theme; setColor(world.uLight, t.light); setColor(world.uShade, t.shade); setColor(world.uBounce, t.bounce); setColor(world.uFog, t.fog); world.uLampOn.value = t.dark ? 1 : 0; world.uFogNear.value = t.fogNear; world.uFogFar.value = t.fogFar; world.uBend.value = 0.00075; }

  /** This player is through. */
  done(player: number) { const l = this.lenses[player]; if (l) { l.done = true; l.swing = 0; } }

  /** Call after every step, so frames between two steps can be blended. */
  keep(race: Race) { this.prev = this.now; this.now = race.karts.map(({ x, y, z, a }) => ({ x, y, z, a })); if (this.prev.length !== this.now.length) this.prev = this.now; }
  addGhost(racer: RacerId, body: BodyId) { this.ghost = { driver: new Driver(racer, body, 0.7, true), at: null }; this.ghost.driver.add(this.scene); }

  /* ------------------------------------------------ things that happen */
  on(e: RaceEvent, race: Race) {
    const k = 'k' in e ? race.karts[e.k] : null, d = k ? this.drivers[k.id] : null, close = (x: number, z: number) => race.players.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 70 ** 2), near = k ? close(k.x, k.z) : true, jolt = (n: number) => { if (k?.human && this.lenses[k.id]) this.lenses[k.id].shake = n; };
    if (!near) return;
    const burst = (n: number, dot: 'star' | 'puff' | 'spark' | 'heart' | 'ring' | 'petal' | 'drop' | 'note', colors: string[], x: number, y: number, z: number, o: { v?: number; up?: number; size?: number; life?: number; light?: number; pull?: number; grow?: number } = {}) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + R(), v = (o.v ?? 5) * (0.6 + R() * 0.7); this.dots.emit({ dot, x, y, z, vx: cos(a) * v, vz: sin(a) * v, vy: (o.up ?? 4) * (0.5 + R()), size: (o.size ?? 0.4) * (0.7 + R() * 0.6), life: (o.life ?? 0.7) * (0.7 + R() * 0.6), color: colors[i % colors.length], light: o.light, pull: o.pull ?? 9, drag: 1.5, spin: (R() - 0.5) * 8, grow: o.grow }); } };
    if (e.t === 'hit' && e.by >= 0) this.drivers[e.by].glad(1.6);
    // Confetti out of both feet of the arch.
    const party = () => { const m = race.track.main, w = m.half[0] + m.shoulder[0]; for (const s of [-1, 1]) { const p = m.place(0, w * s), q = m.place(0, 0); for (let i = 0; i < 34; i++) { const v = 0.25 + R() * 0.9; this.dots.emit({ dot: i % 4 ? 'petal' : 'star', x: p.x, y: p.y + 2 + R() * 2, z: p.z, vx: (q.x - p.x) * v + (R() - 0.5) * 5, vz: (q.z - p.z) * v + (R() - 0.5) * 5, vy: 7 + R() * 9, size: 0.2 + R() * 0.16, life: 2 + R() * 1.2, color: ['#ff86b0', '#ffe27a', '#9fd8ff', '#b9f0b0', '#ffffff'][i % 5], spin: (R() - 0.5) * 9, pull: 7, drag: 0.8 }); } } };
    switch (e.t) {
      case 'go': party(); break;
      case 'out': burst(12, 'puff', ['#ffffff', '#ffe0ec'], k!.x, k!.y + 0.6, k!.z, { v: 4, up: 3, size: 0.5, life: 0.6, pull: 0, grow: 0.6 }); break;
      case 'coin': { const c = race.track.coins[e.i], p = race.track.paths[c.path].place(c.s, c.lat); burst(5, 'star', ['#ffe27a', '#fff6c0'], p.x, p.y + 0.8, p.z, { v: 2.5, up: 4, size: 0.22, life: 0.45, light: 1 }); break; }
      case 'box': { const b = race.track.boxes[e.i], p = race.track.main.place(b.s, b.lat); burst(9, 'star', ['#ff86b0', '#fff6e6', '#ffe08a', '#9fd8ff'], p.x, p.y + 1, p.z, { v: 6, size: 0.36 }); this.dots.emit({ dot: 'ring', x: p.x, y: p.y + 1, z: p.z, size: 0.7, grow: 7, life: 0.3, color: '#ffffff', light: 1, alpha: 0.7 }); break; }
      case 'hit': burst(8, 'star', ['#ffe27a', '#ffffff', '#ffb0c8'], k!.x, k!.y + 1.6, k!.z, { v: 4, up: 6, size: 0.45, life: 0.9 }); jolt(0.7); break;
      case 'pop': burst(10, 'drop', ['#c8efff', '#ffffff'], k!.x, k!.y + 1.2, k!.z, { v: 5, size: 0.24 }); this.dots.emit({ dot: 'ring', x: k!.x, y: k!.y + 1.2, z: k!.z, size: 1.8, grow: 6, life: 0.25, color: '#c8efff', light: 1 }); break;
      case 'poof': if (close(e.x, e.z)) burst(e.what === 'bounce' ? 3 : 7, e.what === 'walker' ? 'heart' : 'puff', e.what === 'marmelade' ? ['#ff6f86', '#e0364f'] : e.what === 'walker' ? ['#ff9ab5'] : ['#ffffff', '#f3e6f5'], e.x, e.y, e.z, { v: 3, up: 3, size: 0.42, life: 0.45, pull: 2 }); break;
      case 'land': d!.kick('land'); burst(6, 'puff', [this.dust(race, k!)], k!.x, k!.y + 0.1, k!.z, { v: 4, up: 1, size: 0.4, life: 0.4, pull: 0, grow: 0.8 }); jolt(Math.min(0.4, (e.n ?? 8) * 0.018)); break;
      case 'turbo': case 'draft': case 'pad': case 'rocketstart': d!.kick('boost'); burst(6, 'spark', ['#ffd070', '#ff9f6e', '#fff6c0'], k!.x - sin(k!.a) * 1.4, k!.y + 0.5, k!.z - cos(k!.a) * 1.4, { v: 3, up: 2, size: 0.5, life: 0.35, light: 1, pull: 0 }); break;
      case 'drift': d!.kick('hop'); break;
      case 'gate': if (e.ok) { d!.glad(0.8); burst(12, 'star', ['#ffe27a', '#b9f0b0', '#ffffff'], e.x, e.y + 1.6, e.z, { v: 5, up: 5, size: 0.34, light: 1 }); } else burst(5, 'puff', ['#d9cfe6'], e.x, e.y + 1, e.z, { v: 3, up: 2, size: 0.4, life: 0.5, pull: 0 }); break;
      case 'jump': d!.kick('trick'); burst(8, 'star', ['#ffe27a', '#ff9fd8', '#9fd8ff'], k!.x, k!.y + 1, k!.z, { v: 4, up: 3, size: 0.34, light: 1 }); break;
      case 'trick': d!.kick('boost'); d!.glad(); break;
      case 'tier': { const c = ['#fff', '#6fd4ff', '#ffb03c', '#ff7fd8'][e.n ?? 1]; for (const s of [-1, 1]) this.dots.emit({ dot: 'ring', x: k!.x - sin(k!.a) + cos(k!.a) * s * 0.8, y: k!.y + 0.3, z: k!.z - cos(k!.a) - sin(k!.a) * s * 0.8, size: 0.3, grow: 4, life: 0.25, color: c === '#fff' ? '#ffffff' : c, light: 1 }); break; }
      case 'wall': if ((e.n ?? 0) > 9) { burst(5, 'star', ['#ffffff', '#ffe08a'], k!.x + sin(k!.a), k!.y + 0.8, k!.z + cos(k!.a), { v: 4, size: 0.26, life: 0.4 }); jolt(0.3); } break;
      case 'knock': { const o = race.karts[e.o]; burst(4, 'star', ['#ffffff', '#ffe08a'], (k!.x + o.x) / 2, k!.y + 0.8, (k!.z + o.z) / 2, { v: 3, size: 0.24, life: 0.35 }); break; }
      case 'use': if (e.item === 'troete') { for (let i = 0; i < 3; i++) this.dots.emit({ dot: 'ring', x: e.x, y: e.y + 0.8, z: e.z, size: 0.6 + i * 0.9, grow: 16, life: 0.4, color: ['#ffe27a', '#ffffff', '#ff9ab5'][i], light: 1, alpha: 0.8 }); burst(8, 'note', ['#ffe27a', '#ff9ab5', '#9fd8ff'], e.x, e.y + 1.4, e.z, { v: 8, up: 3, size: 0.42, pull: 3 }); } if (e.item === 'keks') { d!.kick('boost'); burst(8, 'puff', ['#ffe0b0', '#ffffff'], e.x, e.y + 0.4, e.z, { v: 4, up: 1.5, size: 0.4, life: 0.45, pull: 0 }); } break;
      case 'fall': if (PLACES[race.setup.track].water !== undefined) burst(12, 'drop', ['#ffffff', '#bfeaff'], k!.x, k!.y - 2, k!.z, { v: 4, up: 9, size: 0.3, pull: 16 }); break;
      case 'back': burst(6, 'puff', ['#ffffff'], k!.x, k!.y + 0.2, k!.z, { v: 3, up: 1, size: 0.4, life: 0.4, pull: 0 }); break;
      case 'finish': if (k!.human) party(); if (k!.human) for (let i = 0; i < 50; i++) this.dots.emit({ dot: i % 3 ? 'petal' : 'star', x: k!.x + (R() - 0.5) * 9, y: k!.y + 5 + R() * 5, z: k!.z + (R() - 0.5) * 9 + cos(k!.a) * 6, vx: (R() - 0.5) * 4 + sin(k!.a) * 9, vy: -1.4 - R(), vz: (R() - 0.5) * 4 + cos(k!.a) * 9, size: 0.2 + R() * 0.16, life: 2.2 + R(), color: ['#ff86b0', '#ffe27a', '#9fd8ff', '#b9f0b0', '#ffffff'][i % 5], spin: (R() - 0.5) * 9, drag: 0.4 }); break;
    }
  }
  private dust(race: Race, k: Kart) { const t = this.world!.theme; if (t.rain) return '#cfe0f2'; return t.style === 4 ? '#e8c8ff' : k.rough > 0.2 ? t.ground[1] : t.road; }

  private trails(race: Race, dt: number) {
    const chance = (perSecond: number) => R() < perSecond * dt, t0 = this.world!.theme;
    race.karts.forEach((k, i) => {
      const at = this.now[i], d2 = Math.min(...race.players.map((p) => (k.x - p.x) ** 2 + (k.z - p.z) ** 2));
      if (d2 > 3600 || k.rescue > 0) { this.skids.draw(i * 2, false, 0, 0, 0, 0, 0); this.skids.draw(i * 2 + 1, false, 0, 0, 0, 0, 0); return; }
      const fx = sin(k.a), fz = cos(k.a), rate = k.human ? 1 : 0.5, ground = k.air === 0;
      for (const s of [-1, 1]) {
        const wx = at.x - fx * 0.85 + fz * s * 0.86, wz = at.z - fz * 0.85 - fx * s * 0.86;
        this.skids.draw(i * 2 + (s > 0 ? 1 : 0), ground && (k.drift !== 0 || k.spin > 0) && k.rough < 0.2, wx, at.y + 0.05, wz, k.a, this.time);
        if (k.drift && ground) {
          if (chance(34 * rate)) this.dots.emit({ dot: tierOf(k.charge) === 3 ? 'star' : 'spark', x: wx, y: at.y + 0.15, z: wz, vx: -fx * 3 + fz * s * (2 + R() * 3) + (R() - 0.5) * 2, vz: -fz * 3 - fx * s * (2 + R() * 3) + (R() - 0.5) * 2, vy: 2 + R() * 3, size: 0.16 + tierOf(k.charge) * 0.05, life: 0.32, color: Driver.spark(k), light: 1, pull: 10 });
          if (chance(9 * rate)) this.dots.emit({ dot: 'puff', x: wx, y: at.y + 0.2, z: wz, vx: -fx, vz: -fz, vy: 0.7, size: 0.2, grow: 0.9, life: 0.4, color: '#ffffff', alpha: 0.45 });
        }
        if (t0.rain && ground && k.v > 9 && chance(20 * rate)) this.dots.emit({ dot: 'drop', x: wx, y: at.y + 0.15, z: wz, vx: -fx * 2 + fz * s * (1 + R() * 2), vz: -fz * 2 - fx * s * (1 + R() * 2), vy: 2.5 + R() * 2, size: 0.1 + R() * 0.08, life: 0.4, color: '#dcecff', pull: 12, alpha: 0.7 });
        if (k.rough > 0.2 && ground && k.v > 6 && chance(16 * rate)) this.dots.emit({ dot: 'puff', x: wx, y: at.y + 0.1, z: wz, vx: -fx * 2 + (R() - 0.5) * 3, vz: -fz * 2 + (R() - 0.5) * 3, vy: 2 + R() * 2, size: 0.14 + R() * 0.12, life: 0.45, color: this.dust(race, k), pull: 8 });
        if ((k.boost > 0 || k.rocket > 0) && chance(40 * rate)) { const c = R(); this.dots.emit({ dot: 'spark', x: at.x - fx * 1.5 + fz * s * 0.42, y: at.y + 0.55, z: at.z - fz * 1.5 - fx * s * 0.42, vx: fx * k.v * 0.45, vz: fz * k.v * 0.45, vy: 0.5, size: 0.42, grow: -0.9, life: 0.24, color: c < 0.4 ? '#fff0a0' : c < 0.75 ? '#ffb03c' : '#ff7f6e', light: 1 }); }
      }
      if (k.star > 0 && chance(26)) this.dots.emit({ dot: 'star', x: at.x + (R() - 0.5) * 2, y: at.y + R() * 2.2, z: at.z + (R() - 0.5) * 2, vy: 1.5, size: 0.24, life: 0.55, color: ['#ffe27a', '#ff9fd8', '#9fd8ff', '#b9f0b0'][Math.floor(R() * 4)], light: 1, spin: 4 });
      if (k.small > 0 && chance(10)) this.dots.emit({ dot: 'drop', x: at.x + (R() - 0.5) * 1.4, y: at.y + 2.6, z: at.z + (R() - 0.5) * 1.4, vy: -4, size: 0.12, life: 0.4, color: '#8fc8ff' });
      if (ground && k.v > 4 && k.boost <= 0 && chance(5 * rate)) this.dots.emit({ dot: 'puff', x: at.x - fx * 1.5, y: at.y + 0.45, z: at.z - fz * 1.5, vy: 0.9, size: 0.1, grow: 0.35, life: 0.45, color: '#ffffff', alpha: 0.35 });
    });
    const t = this.world!.theme, air = AIR[t.air], f = new Vector3();
    if (air) for (let n = 0; n < 2; n++) if (chance(air.rate / 2)) {
      const lens = this.lenses[n % this.lenses.length], e = lens.camera.position; lens.camera.getWorldDirection(f);
      const far = 8 + R() * 26, x = e.x + f.x * far + (R() - 0.5) * far * 1.3, z = e.z + f.z * far + (R() - 0.5) * far * 1.3;
      this.dots.emit({ dot: air.dot, x, y: lens.high + (air.up > 0 ? 0.5 + R() * 5 : 4 + R() * 6), z, vx: (R() - 0.3) * 1.6, vz: (R() - 0.5) * 1.6, vy: air.up, size: air.size * (0.75 + R() * 0.7), life: 3, color: t.airColors[Math.floor(R() * t.airColors.length)], light: air.light ? 1 : 0, spin: (R() - 0.5) * 4, alpha: 0.9 });
    }
  }

  /* ------------------------------------------------ frame */
  draw(race: Race | null, alpha: number, dt: number) {
    this.pace(dt); dt = Math.min(dt, 0.05); this.time += dt; world.uTime.value = this.time % 600;
    if (this.shot === 'garage' || this.shot === 'podium') { this.drawGarage(dt); return; }
    if (!race || !this.world) return;
    const blend = (p: Spot, q: Spot): Spot => ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 > 64 ? q : { x: lerp(p.x, q.x, alpha), y: lerp(p.y, q.y, alpha), z: lerp(p.z, q.z, alpha), a: p.a + wrap(q.a - p.a) * alpha }), at = race.karts.map((_, i) => blend(this.prev[i], this.now[i]));
    race.karts.forEach((k, i) => {
      // A glance at whoever drives alongside.
      let best = 81, gaze = 0; if (k.v > 5 && sin(this.time * 0.9 + i * 2) > 0) race.karts.forEach((o, j) => { const dx = at[j].x - at[i].x, dz = at[j].z - at[i].z, d = dx * dx + dz * dz; if (o === k || d > best) return; const a = wrap(Math.atan2(dx, dz) - at[i].a); if (Math.abs(a) < 2) { best = d; gaze = a; } });
      this.drivers[i].gaze = clamp(gaze, -1.1, 1.1) * (i ? 1 : 0.6); this.drivers[i].update(k, at[i], race.track, dt, this.time); this.drivers[i].root.visible = !(k.gone! > 4);
    });
    const shown = this.drivers.map((d) => d.root.visible);
    if (this.ghost) { const g = this.ghost, v = !!g.at; g.driver.root.visible = v; if (v) { g.driver.root.position.set(g.at!.x, g.at!.y, g.at!.z); g.driver.root.rotation.y = g.at!.a; g.driver.root.scale.setScalar(SIZE); } g.driver.shadow.visible = false; }
    this.placeThings(race, dt); this.trails(race, dt); this.dots.update(dt);
    const all = this.panes, gl = this.gl, size = gl.getSize(new Vector2()); gl.setScissorTest(all.length > 1);
    this.lenses.forEach((lens, n) => {
      const star = this.shot === 'demo' ? this.lead(race).id : n, p = all[n];
      this.film(race, at, dt, lens, p, race.karts[star]);
      // Nobody blocks the lens.
      const e = lens.camera.position, me = at[star], lx = me.x - e.x, lz = me.z - e.z, far = Math.hypot(lx, lz);
      this.drivers.forEach((d, i) => {
        const dx = at[i].x - e.x, dz = at[i].z - e.z, d2 = dx * dx + dz * dz, along = (dx * lx + dz * lz) / far, inWay = i !== star && along < far - 1.2 && Math.abs(dx * lz - dz * lx) / far < 2.6;
        d.root.visible = shown[i] && d2 > 9; d.far(d2 > (all.length > 1 ? 24 : 34) ** 2);
        d.fade((lens.solid[i] = damp(lens.solid[i] ?? 1, inWay ? clamp((along - 2) / far, 0.12, 0.42) : 1, 9, dt)));
      });
      (world.uLamp.value as Vector3).set(me.x, me.y, me.z); (world.uLampDir.value as Vector3).set(sin(me.a), 0, cos(me.a));
      this.world!.update(this.time, e);
      const box = [Math.round(p.x * size.x), Math.round((1 - p.y - p.h) * size.y), Math.round(p.w * size.x), Math.round(p.h * size.y)] as const; gl.setViewport(...box); gl.setScissor(...box);
      gl.render(this.scene, lens.camera);
    });
  }

  private placeThings(race: Race, dt: number) {
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), p = new Vector3(), s = new Vector3(), t = race.track;
    t.coins.forEach((c, i) => { const at = t.paths[c.path].place(c.s, c.lat), gone = race.coins[i], k = gone > 0 ? (gone < 0.35 ? 1 - gone / 0.35 : 0) : 1; m.compose(p.set(at.x, at.y + 0.85 + sin(this.time * 3 + i * 0.6) * 0.1, at.z), q.setFromAxisAngle(up, this.time * 2.6 + i * 0.35), s.setScalar(Math.max(0.0001, k * 1.15))); this.coins.setMatrixAt(i, m); }); this.coins.instanceMatrix.needsUpdate = true;
    if (!race.solo) { t.boxes.forEach((b, i) => { const at = t.main.place(b.s, b.lat), gone = race.boxes[i], k = gone > 0 ? (gone < 0.4 ? ease.back(1 - gone / 0.4) : 0) : 1; m.compose(p.set(at.x, at.y + 1.15 + sin(this.time * 2.4 + i) * 0.14, at.z), q.setFromAxisAngle(up, this.time * 1.5 + i), s.setScalar(Math.max(0.0001, k))); this.boxes.setMatrixAt(i, m); }); this.boxes.instanceMatrix.needsUpdate = true; }
    race.job?.gates.forEach((q, i) => { const look: GateLook = q.state ? (q.state === 1 ? 'ok' : 'miss') : i === race.job!.next ? 'next' : 'wait'; this.gates[i].geometry = gateShape(look); this.gates[i].scale.setScalar(look === 'next' ? 1.04 + sin(this.time * 7) * 0.05 : 1); });
    const w = WALKERS[t.def.theme];
    this.walkers.forEach((o, i) => { const c = t.critters[i], { lat, dir } = race.walker(i), at = t.main.place(c.s, lat), gone = race.critters[i]; o.visible = gone <= 0 || gone > 4.2; const fly = gone > 0 ? (5 - gone) * 14 : 0; o.position.set(at.x, at.y + (w.roll ? 0.95 : 0) + (w.fly ? w.fly + sin(this.time * 3 + i) * 0.15 : w.roll ? 0 : Math.abs(sin(this.time * 9)) * 0.12) + fly, at.z); const turn = at.a + (dir > 0 ? -PI / 2 : PI / 2) - PI / 2; o.rotation.order = 'YXZ'; o.rotation.set(0, turn + fly, w.roll ? -(lat / 0.95) * dir : sin(this.time * 9) * 0.06); o.scale.setScalar(gone > 0 ? 1 : 1.1); });
    const seen = new Set<number>();
    for (const e of race.ents) {
      seen.add(e.id); let o = this.ents.get(e.id);
      if (!o) { const jam = e.kind === 'marmelade'; o = this.spare.get(e.kind)?.pop() ?? new Mesh(jam ? jamShape() : itemShape(e.kind), jam ? this.matte : this.soft); o.frustumCulled = false; o.position.set(e.x, e.y, e.z); o.userData.kind = e.kind; this.ents.set(e.id, o); this.stuff.add(o); }
      o.rotation.order = 'YXZ';
      if (e.kind === 'biene') { o.position.set(e.x, e.y + sin(this.time * 12) * 0.12, e.z); o.rotation.set(0, e.a, sin(this.time * 9) * 0.15); if (R() < dt * 20) this.dots.emit({ dot: 'spark', x: e.x, y: e.y, z: e.z, size: 0.16, life: 0.4, color: '#ffd24a', light: 1 }); }
      else if (e.kind === 'knaeuel') { o.position.set(e.x, e.y + 0.6, e.z); o.rotation.set((e.age * e.v) / 0.6, e.a, 0); }
      else { const g = e.age < 0 ? 1 : Math.min(1, e.age * 5); o.position.set(e.x, e.y + 0.04, e.z); o.rotation.set(0, e.a + PI, 0); o.scale.setScalar(ease.back(g) * 1.05); }
    }
    for (const [id, o] of this.ents) if (!seen.has(id)) { this.ents.delete(id); this.stuff.remove(o); const kind = o.userData.kind as string; if (!this.spare.has(kind)) this.spare.set(kind, []); this.spare.get(kind)!.push(o); }
  }

  /** The title shows the last one from behind and the first one from the front, so nobody is in the way. */
  private lead(race: Race) { return Math.floor(this.lenses[0].swing / 9) % 2 ? race.order[0] : race.order.at(-1)!; }
  private film(race: Race, at: Spot[], dt: number, lens: Lens, pane: Pane, k: Kart) {
    const c = lens.camera, wide = (c.aspect = (pane.w * this.port.width) / (pane.h * this.port.height)) > 0.8, demo = this.shot === 'demo', p = at[k.id], main = race.track.main, path = race.track.paths[k.path];
    const bend = path.closed ? clamp(wrap(path.heading(k.s + 16) - path.heading(k.s)) * 0.3, -0.35, 0.35) : 0;
    const want = k.rescue > 0 ? main.heading(k.back) : p.a + bend + (k.drift ? k.slip * 0.6 : 0);
    lens.yaw += wrap(want - lens.yaw) * (1 - Math.exp(-(k.rescue > 0 ? 3 : 7) * dt)); lens.high = damp(lens.high, p.y, k.air > 0 ? 5 : 11, dt);
    let turn = 0, far = wide ? 7.4 : 8.6, high = wide ? 3.9 : 5.5, ahead = wide ? 6 : 6.5, lift = wide ? 1 : 0.2;
    if (this.shot === 'finish' || lens.done || demo) { lens.swing += dt; turn = demo ? 0.65 * sin(lens.swing * 0.22) + PI * (Math.floor(lens.swing / 9) % 2 ? 0.86 : 0.08) : lerp(0, PI * 0.86, ease.inOut(clamp(lens.swing / 2))) + sin(lens.swing * 0.4) * 0.12; const m = demo ? 1 : ease.inOut(clamp(lens.swing / 2)); far = lerp(far, demo ? 9 : 7, m); high = lerp(high, demo ? 4.2 : 2.6, m); ahead = lerp(ahead, demo ? 1 : 0, m); lift = lerp(lift, demo && !wide ? -1.2 : 1.1, m); }
    else if (race.time < 0) { const u = ease.inOut(clamp((race.time + COUNTDOWN) / 2.5)); turn = lerp(-PI * 1.12, 0, u); far = lerp(7.5, far, u); high = lerp(2.4, high, u); ahead = lerp(0, ahead, u); lift = lerp(1.4, lift, u); }
    else lens.swing = 0;
    const a = lens.yaw + turn, fast = clamp((k.v / race.base - 0.9) * 1.6); far += fast * 0.7;
    lens.eye.set(p.x - sin(a) * far, lens.high + high, p.z - cos(a) * far);
    if (this.world!.terrain) lens.eye.y = Math.max(lens.eye.y, this.world!.terrain.at(lens.eye.x, lens.eye.z) + 1.4);
    lens.shake = Math.max(0, lens.shake - dt * 1.8); const q = this.calm ? 0 : lens.shake * lens.shake;
    c.position.set(lens.eye.x + sin(this.time * 71) * q, lens.eye.y + sin(this.time * 83) * q, lens.eye.z);
    const front = turn ? Math.cos(turn) : 1; c.lookAt(p.x + sin(a) * ahead * front, lens.high + lift + 0.9, p.z + cos(a) * ahead * front);
    lens.fov = damp(lens.fov, (wide ? 54 : 70) + (demo ? 0 : (this.calm ? 0 : fast * 11)), 5, dt);
    c.fov = lens.fov; c.updateProjectionMatrix();
    // Turned by half a circle, for whoever looks from the other side.
    if (pane.flip) { c.projectionMatrix.elements[0] *= -1; c.projectionMatrix.elements[5] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
    c.updateMatrixWorld();
  }

  /* ------------------------------------------------ garage and little pictures */
  private stand!: Mesh;
  private buildGarage() {
    const c = new Clay(); c.lathe([[0, 0], [2.5, 0], [2.6, 0.08], [2.6, 0.36], [2.45, 0.46], [0, 0.46]], (_x, y) => (y > 0.4 ? '#fff3dc' : '#ff9ab0'), [0, -0.46, 0], undefined, 40); c.ring(2.55, 0.08, '#ffd24a', [0, -0.06, 0], undefined, 1, 44);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; c.glow = 1; c.ball(0.075, '#fff3b0', [sin(a) * 2.62, -0.25, cos(a) * 2.62]); c.glow = 0; }
    this.stand = new Mesh(c.build(), clayMaterial({ gloss: 0.4 })); this.garage.add(this.stand); 
    const p = new Clay(); for (const [x, y, w] of [[0, 1.5, 1.35], [-2.75, 0.95, 1.35], [2.75, 0.6, 1.35]]) { p.box(w * 2, y + 1, 3.2, '#fff3dc', [x, y / 2 - 0.5, 0], undefined, 0.16); p.box(w * 2 + 0.12, 0.24, 3.3, y === 1.5 ? '#ffd24a' : y > 0.8 ? '#cfd8ea' : '#e2a06a', [x, y - 0.08, 0], undefined, 0.1); }
    this.steps.add(new Mesh(p.build(), clayMaterial({ gloss: 0.4 }))); this.garage.add(this.steps, this.glitter.mesh);
    const quad = new BufferGeometry(); quad.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.sky = new Mesh(quad, plainMaterial('varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }', `varying vec2 q; uniform float uTime; uniform vec2 uAt; uniform float uAspect;
      void main() { vec2 p = (q - uAt) * vec2(uAspect, 1.0); float a = atan(p.x, p.y) + uTime * 0.05, r = length(p), ray = smoothstep(-0.12, 0.12, sin(a * 11.0)); vec3 c = mix(vec3(0.60, 0.87, 0.93), vec3(0.42, 0.72, 0.90), smoothstep(0.0, 1.5, r)); c += ray * 0.045 * smoothstep(0.15, 0.7, r);
        vec2 g = fract(vec2(p.x + p.y, p.x - p.y) * 3.4 + uTime * 0.03) - 0.5; c += (1.0 - smoothstep(0.10, 0.12, length(g))) * 0.035; gl_FragColor = vec4(c, 1.0); }`, { uTime: world.uTime, uAt: { value: this.glow }, uAspect: { value: 1 } }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -5; (this.sky.material as ShaderMaterial).depthWrite = false; this.garage.add(this.sky);
  }
  /** Puts a racer on the turntable. */
  present(racer: RacerId, body: BodyId, hat: HatId | '' = '') { const key = `${racer} ${body} ${hat}`; if (key === this.showKey) return; this.show?.dispose(); this.show = new Driver(racer, body, 1.15, false, hat); this.show.shadow.visible = false; this.garage.add(this.show.root); this.showKey = key; this.turn = -0.5; this.pop = 0; }
  /** The three best on their steps. */
  podium(list: { racer: RacerId; body: BodyId; hat?: HatId | '' }[]) {
    this.heroes.forEach((h) => h.dispose()); this.heroes = list.map((h, i) => { const d = new Driver(h.racer, h.body, 0.9, false, h.hat); d.shadow.visible = false; d.root.position.set([0, -2.75, 2.75][i], [1.5, 0.95, 0.6][i] + 0.04, 0.1); d.root.rotation.y = [0, 0.35, -0.35][i]; this.garage.add(d.root); return d; }); this.pop = 0;
  }
  private glow = new Vector2();
  turn = -0.5; spinning = true; private pop = 1;
  /** Where the turntable stands, as a share of the screen height from the top. */
  standAt = 0.36;
  private drawGarage(dt: number) {
    setColor(world.uLight, '#fff8ea'); setColor(world.uShade, '#b3abdc'); setColor(world.uBounce, '#4a3a40'); world.uFogNear.value = 900; world.uFogFar.value = 1000; world.uBend.value = 0; world.uLampOn.value = 0;
    if (this.spinning) this.turn += dt * 0.5; this.pop = Math.min(1, this.pop + dt * 3.2);
    this.gl.setScissorTest(false); this.gl.setViewport(0, 0, ...this.gl.getSize(new Vector2()).toArray());
    const c = this.camera, wide = (c.aspect = this.port.width / this.port.height) > 1, cheer = this.shot === 'podium';
    const far = cheer ? Math.max(wide ? 17 : 13.4, 4.6 / (0.306 * c.aspect)) : wide ? 12 : 15.5; c.fov = cheer ? 34 : 32; c.position.set(0, cheer ? 1.7 + far * 0.22 : 4.4, far); c.lookAt(0, cheer ? 1.7 : 0.75, 0);
    const side = wide ? (cheer ? 16 : 24) : 0, high = wide && !cheer ? 0 : (0.5 - this.standAt) * 100; const { width: W, height: H } = this.port; c.setViewOffset(W, H, (side / 100) * W, (high / 100) * H, W, H); c.updateProjectionMatrix(); this.lenses[0].fov = c.fov;
    this.glow.set(-side / 50, high / 50); (this.sky.material as ShaderMaterial).uniforms.uAspect.value = c.aspect;
    this.steps.visible = cheer; this.stand.visible = !cheer; if (this.show) this.show.root.visible = !cheer; this.heroes.forEach((h) => { h.root.visible = cheer; });
    if (cheer) {
      this.heroes.forEach((h, i) => { const k = clamp(this.pop * 3 - (2 - i)); h.root.scale.setScalar(Math.max(0.001, ease.back(k)) * 1.0); h.pose(this.time + i * 1.7, i === 0 ? 1 : 0.35); });
      if (R() < dt * 26) this.glitter.emit({ dot: R() < 0.7 ? 'petal' : 'star', x: (R() - 0.5) * 10, y: 8.5, z: (R() - 0.5) * 5, vy: -1.6 - R(), vx: (R() - 0.5) * 1.5, size: 0.16 + R() * 0.12, life: 4.5, color: ['#ff86b0', '#ffe27a', '#fff6e6', '#b9f0b0', '#8f86e8'][Math.floor(R() * 5)], spin: (R() - 0.5) * 8 });
    } else if (this.show) { this.show.root.rotation.y = this.turn; this.show.root.scale.setScalar(1.2 * ease.back(this.pop)); this.show.pose(this.time, 1 - this.pop); } this.stand.rotation.y = this.turn;
    this.glitter.update(dt);
    this.gl.render(this.garage, c); c.clearViewOffset(); if (this.world) this.light();
  }

  /** Icons for menus and HUD, taken from the real models. */
  pictures() {
    const S = 144, scene = new Scene(), cam = new PerspectiveCamera(26, 1, 0.1, 50), out = { racer: {} as Record<RacerId, string>, body: {} as Record<BodyId, string>, item: {} as Record<ItemId, string>, hat: {} as Record<HatId, string>, coin: '' };
    setColor(world.uLight, '#fffaf0'); setColor(world.uShade, '#b3abdc'); world.uFogNear.value = 900; world.uFogFar.value = 1000; world.uBend.value = 0; world.uLampOn.value = 0;
    this.gl.setSize(S, S, false); this.gl.setClearColor(0, 0);
    const snap = (parts: [BufferGeometry, ShaderMaterial, [number, number, number], number?][], turn: number, look: number, far: number, tilt = 0.18) => { const g = new Group(); g.rotation.set(tilt, turn, 0); for (const [geo, mat, at, s] of parts) { const m = new Mesh(geo, mat); m.position.set(...at); if (s) m.scale.setScalar(s); g.add(m); } scene.add(g); cam.position.set(0, look, far); cam.lookAt(0, look, 0); this.gl.render(scene, cam); scene.remove(g); return this.gl.domElement.toDataURL('image/png'); };
    for (const r of RACER_IDS) out.racer[r] = snap([[buildHead(r, 0.9), this.soft, [0, 0, 0]]], -0.32, 0.42, r === 'lotte' ? 4.6 : 3.7);
    for (const b of BODY_IDS) { const C = CHASSIS[b], w = buildWheel(b); out.body[b] = snap([[buildChassis(b, 'kruemel', 0.9), this.matte, [0, 0, 0]], ...[C.front, C.rear].flatMap(([x, r, z]) => [1, -1].map((s) => [w, this.soft, [x * s, r, z], r] as [BufferGeometry, ShaderMaterial, [number, number, number], number]))], -0.7, 0.55, 7.2, 0.3); }
    for (const i of ITEM_IDS) out.item[i] = snap([[itemShape(i), this.soft, [0, 0, 0]]], i === 'biene' ? -0.6 : -0.25, 0, i === 'troete' ? 4.6 : 4, 0.12);
    for (const h of HAT_IDS) out.hat[h] = snap([[buildHat(h), this.soft, [0, 0, 0]]], h === 'flieger' || h === 'drachen' || h === 'astro' ? -0.5 : -0.25, h === 'flieger' || h === 'drachen' || h === 'blumen' || h === 'astro' || h === 'schleife' ? 0.05 : 0.27, h === 'zauberer' || h === 'pokal' || h === 'flieger' || h === 'drachen' || h === 'astro' ? 2.8 : 2.3, 0.25);
    out.coin = snap([[coinShape(), this.matte, [0, 0, 0]]], 0.5, 0, 2.8);
    this.gl.setClearColor(0, 1); this.size();
    return out;
  }
  destroy() { this.off(); this.world?.dispose(); this.drivers.forEach((d) => d.dispose()); this.gl.dispose(); }
}
