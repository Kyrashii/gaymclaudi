import { arc, curve, shift, type Pt, Path } from './geom';
import { MATS, chain, flipper, segment, type Flipper, type Mat, type Part, type Rail } from './physics';

export type TableId = 'wald' | 'teich' | 'uhr' | 'spuk' | 'drache' | 'himmel';
/** Table size in pixels: three floors on top of each other. Floor 0 is the lowest. */
export const W = 208, FLOOR = 300, H = FLOOR * 3;

export interface Bumper { x: number; y: number; r: number; id: string }
export interface Sling { a: Pt; b: Pt; id: string }
/** A light on the floor that turns on when a ball rolls over it. */
export interface Lane { x: number; y: number; id: string; group: string }
export interface Target { a: Pt; b: Pt; id: string; group: string; /** Sinks when hit, comes back when the whole group is down. */ drop: boolean }
export interface Spinner { x: number; y: number; id: string }
export interface Hole { x: number; y: number; id: string; vx: number; vy: number; wait: number; /** A cannon: swings between two angles until the player fires. */ aim?: Pt }
/** An arrow on the floor that points at a shot; missions light it. */
export interface Shot { id: string; name: string; x: number; y: number; angle: number; floor: number }
export interface Zone { x: number; y: number; w: number; h: number; fx: number; fy: number; /** 'auf' lifts only what already flies upwards. */ kind: 'wasser' | 'wind' | 'auf'; /** Seconds on and off; always on without it. */ beat?: [number, number] }
export interface Wheel { x: number; y: number; r: number; speed: number }
export interface Mover { path: Path; r: number; speed: number; look: string; id: string }
export interface Portal { x: number; y: number; to: string; id: string; vx: number; vy: number }
export interface Decor { sheet: string; x: number; y: number; flip?: boolean; glow?: boolean }
export interface Magnet { x: number; y: number; r: number; id: string }
export interface Crystal { x: number; y: number; r: number; id: string }
export interface RailLook { rail: Rail; /** Drawn as a wire track or a closed tube. */ tube: boolean }

/** Collects one table. Coordinates are local to the floor chosen with `floor()`; x is the same everywhere. */
export class Build {
  solids: Pt[][] = [];
  guides: { pts: Pt[]; r: number; rubber: boolean }[] = [];
  gates: Part[] = [];
  bumpers: Bumper[] = []; slings: Sling[] = []; lanes: Lane[] = []; targets: Target[] = []; spinners: Spinner[] = []; holes: Hole[] = [];
  shots: Shot[] = []; zones: Zone[] = []; wheels: Wheel[] = []; movers: Mover[] = []; portals: Portal[] = []; magnets: Magnet[] = []; crystals: Crystal[] = [];
  rails: RailLook[] = []; decor: Decor[] = []; flippers: Flipper[] = [];
  /** Where things to collect may appear. */
  spots: Pt[] = [];
  /** Places that count as making a shot when nothing else tells. */
  sensors: { shot: string; x: number; y: number }[] = [];
  /** Where little visitors walk, one path per floor at most. */
  walks: { floor: number; path: Path }[] = [];
  parts: Part[] = [];
  oy = 0; level = 0;
  boss: { x: number; y: number } = { x: 104, y: 90 };
  readonly plunger = { x: 197.5, y: FLOOR * 2 + 266 };
  readonly outlanes: Pt[] = [[13, FLOOR * 2 + 226], [179, FLOOR * 2 + 226]];

  floor(n: number) { this.level = n; this.oy = (2 - n) * FLOOR; return this; }
  private p(q: Pt): Pt { return [q[0], q[1] + this.oy]; }
  private l(q: Pt[]) { return shift(q, 0, this.oy); }

  solid(q: Pt[], mat: Mat = MATS.wall) { const p = this.l(q); this.solids.push(p); this.parts.push(...chain(p, mat, 0, true)); return this; }
  guide(q: Pt[], r = 2, rubber = false) { const p = this.l(q); this.guides.push({ pts: p, r, rubber }); this.parts.push(...(p.length > 1 ? chain(p, rubber ? MATS.rubber : MATS.metal, r) : [segment(p[0], p[0], rubber ? MATS.rubber : MATS.metal, r)])); return this; }
  post(x: number, y: number, r = 3) { return this.guide([[x, y]], r, true); }
  /** Lets balls pass only along `way`. */
  gate(a: Pt, b: Pt, way: Pt) { const g = segment(this.p(a), this.p(b), MATS.metal, 1, { way }); this.gates.push(g); this.parts.push(g); return this; }
  bumper(x: number, y: number, r = 12) { this.bumpers.push({ x, y: y + this.oy, r, id: `bumper${this.bumpers.length}` }); return this; }
  sling(a: Pt, b: Pt) { this.slings.push({ a: this.p(a), b: this.p(b), id: `sling${this.slings.length}` }); return this; }
  lane(group: string, ...at: Pt[]) { for (const q of at) this.lanes.push({ x: q[0], y: q[1] + this.oy, id: `${group}${this.lanes.length}`, group }); return this; }
  target(group: string, drop: boolean, ...at: [Pt, Pt][]) { for (const [a, b] of at) this.targets.push({ a: this.p(a), b: this.p(b), id: `${group}${this.targets.length}`, group, drop }); return this; }
  spinner(x: number, y: number, id: string) { this.spinners.push({ x, y: y + this.oy, id }); return this; }
  hole(id: string, x: number, y: number, vx: number, vy: number, wait = 0.7, aim?: Pt) { this.holes.push({ id, x, y: y + this.oy, vx, vy, wait, aim }); return this; }
  shot(id: string, name: string, x: number, y: number, angle: number) { this.shots.push({ id, name, x, y: y + this.oy, angle, floor: this.level }); return this; }
  sense(shot: string, x: number, y: number) { this.sensors.push({ shot, x, y: y + this.oy }); return this; }
  zone(kind: Zone['kind'], x: number, y: number, w: number, h: number, fx: number, fy: number, beat?: [number, number]) { this.zones.push({ kind, x, y: y + this.oy, w, h, fx, fy, beat }); return this; }
  wheel(x: number, y: number, r: number, speed: number) { this.wheels.push({ x, y: y + this.oy, r, speed }); return this; }
  mover(look: string, q: Pt[], r: number, speed: number) { this.movers.push({ look, path: new Path(this.l(q)), r, speed, id: `mover${this.movers.length}` }); return this; }
  portal(id: string, to: string, x: number, y: number, vx: number, vy: number) { this.portals.push({ id, to, x, y: y + this.oy, vx, vy }); return this; }
  magnet(x: number, y: number, r = 34) { this.magnets.push({ x, y: y + this.oy, r, id: `magnet${this.magnets.length}` }); return this; }
  crystal(...at: Pt[]) { for (const [x, y] of at) this.crystals.push({ x, y: y + this.oy, r: 6, id: `kristall${this.crystals.length}` }); return this; }
  /** Points of a rail may use any floor: they are given for the current one and can be negative. */
  rail(id: string, q: Pt[], o: { min?: number; steep?: number; drive?: number; out?: number; tube?: boolean } = {}) {
    this.rails.push({ tube: !!o.tube, rail: { id, path: new Path(curve(this.l(q))), min: o.min ?? 120, steep: o.steep ?? 0, drive: o.drive, out: o.out, on: true } });
    return this;
  }
  put(sheet: string, ...at: Pt[]) { for (const [x, y] of at) this.decor.push({ sheet, x, y: y + this.oy, flip: this.decor.length % 2 > 0 }); return this; }
  spot(...at: Pt[]) { for (const q of at) this.spots.push(this.p(q)); return this; }
  walk(q: Pt[]) { this.walks.push({ floor: this.level, path: new Path(curve(this.l(q))) }); return this; }

  /** The lowest floor: flippers, slings, side lanes, plunger lane and the drain. */
  bottom() {
    this.floor(0);
    this.solid([[-20, -20], [6, -20], [6, 330], [-20, 330]]);
    this.solid([[204, 20], [230, 20], [230, 330], [204, 330]]);
    this.solid([...arc(188.5, 72, 2.5, 180, 360), [191, 330], [186, 330]]);
    this.solid([[191, 273], [204, 273], [204, 330], [191, 330]], MATS.soft);
    this.gate([187, 66], [205, 60], [0, -1]);
    for (const m of [false, true]) {
      const x = (v: number) => (m ? 192 - v : v), f = (q: Pt[]): Pt[] => q.map(([a, b]) => [x(a), b]);
      this.guide(f([[20.5, 194.5], [22, 226], [27, 231.5], [55, 246.2]]), 2);
      this.solid(f([[40, 197], [42.5, 197], [60, 226], [58.5, 229], [42, 220.5], [38.5, 215], [38.5, 199]]), MATS.rubber);
      // A lip on the wall sends most balls that hug it over to the inner lane.
      this.solid(f([[3, 170], [6, 170], [10.5, 184], [6, 189], [3, 189]]));
      this.sling([x(43.5), 199], [x(60), 226]);
      this.flippers.push(flipper(x(60), 253 + this.oy, m ? 1 : -1 as never, 0));
    }
    this.flippers[0].side = 1; this.flippers[1].side = -1;
    this.lane('innen', [31, 214], [161, 214]);
    return this;
  }

  /**
   * The storey between floor n - 1 and floor n: funnel and flippers above, ceiling below, a hole in the middle.
   * `left` and `right` leave a lane open along that wall; `launch` rounds the corner for the plunger.
   */
  storey(n: number, o: { left?: boolean; right?: boolean; launch?: boolean } = {}) {
    this.floor(n);
    this.solid([[-20, -20], [6, -20], [6, 300], [-20, 300]]);
    this.solid([[202, -20], [230, -20], [230, 300], [202, 300]]);
    for (const m of [false, true]) {
      const x = (v: number) => (m ? 208 - v : v), open = m ? o.right : o.left, edge = open ? 23 : -10;
      const top: Pt[] = open ? [[23, 206], ...arc(28, 208, 5, 180, 270).slice(1), [34, 207]] : [[-10, 196], [6, 196]];
      const under: Pt[] = m && o.launch ? [...arc(58, 326, 54, 270, 180), [-10, 340]] : open ? [[52, 280], ...arc(52, 309, 29, 270, 180)] : [[52, 280], ...arc(52, 326, 46, 270, 180), [-10, 326]];
      this.solid([...top, [62, 248], [66, 268], [62, 274], ...under, [edge, 300]].map(([a, b]): Pt => [x(a), b]));
      this.flippers.push({ ...flipper(x(66), 256 + this.oy, m ? -1 : 1, n) });
      if (open) this.gate([x(5), 193], [x(27.5), 203], [0, -1]);
    }
    return this;
  }
  /** Round top of the highest floor. */
  dome() {
    this.floor(2);
    this.solid([[-20, -20], [-20, 74], ...arc(104, 74, 98, 180, 360, 66), [230, 74], [230, -20]]);
    return this;
  }
}
