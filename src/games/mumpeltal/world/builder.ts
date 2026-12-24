import { Rng, hash2 } from '@kit/math';
import type { ItemId } from '../data/items';
import type { SpeciesId } from '../data/species';
import type { Story } from './story-api';

export const TILE = 16;
/** Ground kinds. The order is the priority where two of them meet. */
export const KINDS = ['leer', 'wiese', 'weg', 'sand', 'pflaster', 'holz', 'teppich', 'fels', 'schnee', 'eis', 'wasser', 'wand', 'strom-n', 'strom-s', 'strom-o', 'strom-w', 'steg', 'moor', 'kachel'] as const;
export type Kind = (typeof KINDS)[number];

export type Face = 's' | 'n' | 'o' | 'w';
export type Song = 'dorf' | 'weg' | 'wald' | 'meer' | 'hoehle' | 'gipfel' | 'moor' | 'turm' | 'gilde' | 'haus' | 'stadt';
export interface Biome {
  look: 'wiese' | 'wald' | 'strand' | 'hoehle' | 'glut' | 'schnee' | 'moor' | 'stern' | 'innen';
  song: Song;
  /** Trees that stand where nobody can walk. */
  trees: string[];
  tall: string;
  flowers: string[];
  /** Light of the place; outdoors the time of day comes on top. */
  indoor?: boolean;
  dark?: boolean;
  tint?: [number, number, number];
}
export interface TrainerDef {
  team: [SpeciesId, number][];
  wit?: number;
  potions?: number;
  prize: number;
  before: string[];
  /** Said when beaten. */
  lost: string;
  after: string[];
  sight?: number;
  /** Talks for as long as one likes once it is beaten, instead of `after`. */
  then?: (s: Story) => Promise<void>;
  /** Runs after the victory. */
  won?: (s: Story) => Promise<void> | void;
  boss?: boolean;
}
type When = (f: Flags) => boolean;
export type Flags = Record<string, number>;
export interface Npc {
  id: string; who: string; name: string; x: number; y: number; face?: Face;
  talk?: string[] | ((s: Story) => Promise<void>);
  when?: When; wander?: number; trainer?: TrainerDef;
}
export interface Thing { name: string; x: number; y: number; w: number; h: number; ox: number; when?: When; use?: (s: Story) => Promise<void>; label?: string; id?: string; flat?: boolean; light?: [number, string]; solid: boolean }
export interface Exit { x: number; y: number; w: number; h: number; to: string; tx: number; ty: number; face: Face; door?: boolean; when?: When; no?: string[] }
export interface Pickup { id: string; x: number; y: number; item: ItemId | 'knoepfe'; n: number; chest?: boolean; when?: When }
export interface Berry { id: string; x: number; y: number }
export interface Spot { x: number; y: number; w: number; h: number; id: string; run: (s: Story) => Promise<void>; when?: When }
export type Wild = [id: SpeciesId, weight: number, lo: number, hi: number, when?: 'tag' | 'nacht'];
export interface GameMap {
  id: string; name: string; w: number; h: number; biome: Biome;
  kind: Uint8Array; solid: Uint8Array; tall: Uint8Array;
  things: Thing[]; npcs: Npc[]; exits: Exit[]; pickups: Pickup[]; berries: Berry[]; spots: Spot[]; wild: Wild[];
  town?: { x: number; y: number; map: [number, number] };
  onEnter?: (s: Story) => Promise<void>;
  gates: { x: number; y: number; group: 'a' | 'b' }[];
  vents: { x: number; y: number; phase: number }[];
}

/** Tiles a piece of scenery blocks, counted from its lower left corner. */
const FOOT: Record<string, [number, number]> = {
  'haus-rot': [4, 3], 'haus-blau': [4, 3], 'haus-gelb': [4, 3], 'haus-schiefer': [4, 3], 'haus-schnee': [4, 3], labor: [6, 3], teestube: [4, 3], laden: [4, 3], 'gilde-bluete': [6, 4], 'gilde-welle': [6, 4], 'gilde-glut': [6, 4], 'gilde-nacht': [6, 4],
  muehle: [3, 2], leuchtturm: [2, 2], sternwarte: [4, 3], spielturm: [5, 3], hoehle: [4, 2], ballon: [2, 1], brunnen: [2, 2], stand: [2, 1], boot: [3, 1], bank: [2, 1], bett: [1, 2], tisch: [2, 1], regal: [2, 1], theke: [1, 1], samowar: [2, 1], kamin: [2, 1], spieluhr: [4, 1], stoepsel: [1, 1],
};
const LIGHTS: Record<string, [number, string]> = { laterne: [74, '#ffc46a'], kristall: [46, '#7fb8ff'], kamin: [80, '#ff9a4a'], leuchtturm: [150, '#ffd98a'], ballon: [46, '#ffb060'], spieluhr: [90, '#ffd98a'], samowar: [54, '#ffd2a0'], stoepsel: [40, '#c88aff'], spielturm: [110, '#ffd98a'], brunnen: [40, '#8fd0ff'] };
/** Drawn on the ground, below every figure. */
const FLAT = new Set(['seerose', 'tor-a-zu', 'tor-b-zu']);

/** Maps are carved: everything starts out as thicket, rock or sea, and only what is opened can be walked on. */
export class Builder {
  readonly map: GameMap;
  private rng: Rng;
  private taken: Uint8Array;
  constructor(id: string, name: string, w: number, h: number, biome: Biome, private fill: 'baum' | 'wand' | 'wasser' | 'leer' = 'baum', seed = 1) {
    this.rng = new Rng(seed * 7919 + w * 31 + h);
    const base: Kind = fill === 'baum' ? (biome.look === 'schnee' ? 'schnee' : biome.look === 'moor' ? 'moor' : biome.look === 'glut' ? 'fels' : 'wiese') : fill;
    this.map = { id, name, w, h, biome, kind: new Uint8Array(w * h).fill(KINDS.indexOf(base)), solid: new Uint8Array(w * h).fill(1), tall: new Uint8Array(w * h), things: [], npcs: [], exits: [], pickups: [], berries: [], spots: [], wild: [], gates: [], vents: [] };
    this.taken = new Uint8Array(w * h);
  }
  private at(x: number, y: number) { return y * this.map.w + x; }
  private inside(x: number, y: number) { return x >= 0 && y >= 0 && x < this.map.w && y < this.map.h; }
  private set(x: number, y: number, k: Kind | null, open = true) {
    if (!this.inside(x, y)) return;
    const i = this.at(x, y);
    if (k) this.map.kind[i] = KINDS.indexOf(k);
    if (open !== undefined) this.map.solid[i] = open ? 0 : 1;
    if (open) this.taken[i] = Math.max(this.taken[i], k === 'weg' || k === 'pflaster' || k === 'steg' ? 1 : 0);
  }
  /** Wobbly ellipse around a tile. */
  private blob(cx: number, cy: number, rx: number, ry: number, f: (x: number, y: number) => void, wobble = 0.22) {
    const s = Math.floor(cx * 13 + cy * 7);
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const a = Math.atan2((y - cy) / ry, (x - cx) / rx), d = Math.hypot((x - cx) / rx, (y - cy) / ry), k = 1 + wobble * (Math.sin(a * 3 + s) * 0.6 + Math.sin(a * 5 + s * 2) * 0.4);
      if (d <= k && this.inside(x, y)) f(x, y);
    }
  }
  open(cx: number, cy: number, rx: number, ry: number, k: Kind | null = null) { this.blob(cx, cy, rx, ry, (x, y) => { if (x > 0 && y > 0 && x < this.map.w - 1 && y < this.map.h - 1) this.set(x, y, k); }); return this; }
  rect(x: number, y: number, w: number, h: number, k: Kind | null = null, open = true) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, k, open); return this; }
  /** A trodden path; `width` tiles wide and open one more on each side. */
  path(points: [number, number][], width = 2, k: Kind = 'weg', margin = 1) {
    for (const pass of margin > 0 ? [0, 1] : [1]) for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2) || 1;
      for (let s = 0; s <= n; s++) {
        const x = ax + ((bx - ax) * s) / n, y = ay + ((by - ay) * s) / n, r = width / 2 + (pass ? 0 : margin);
        for (let v = Math.round(y - r); v < Math.round(y + r); v++) for (let u = Math.round(x - r); u < Math.round(x + r); u++) if (this.inside(u, v)) {
          const now = KINDS[this.map.kind[this.at(u, v)]];
          if (pass) this.set(u, v, now === 'wasser' ? 'steg' : now === 'steg' ? 'steg' : k); else if (now !== 'wasser' && now !== 'steg') this.set(u, v, now === 'wand' || now === 'leer' ? k : null);
        }
      }
    }
    return this;
  }
  water(cx: number, cy: number, rx: number, ry: number) { this.blob(cx, cy, rx, ry, (x, y) => { const i = this.at(x, y); this.map.kind[i] = KINDS.indexOf('wasser'); this.map.solid[i] = 1; this.map.tall[i] = 0; this.taken[i] = 1; }); return this; }
  river(points: [number, number][], width = 3) {
    for (let i = 1; i < points.length; i++) { const [ax, ay] = points[i - 1], [bx, by] = points[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2); for (let s = 0; s <= n; s++) { const x = ax + ((bx - ax) * s) / n, y = ay + ((by - ay) * s) / n; for (let v = Math.round(y - width / 2); v < Math.round(y + width / 2); v++) for (let u = Math.round(x - width / 2); u < Math.round(x + width / 2); u++) if (this.inside(u, v)) { const q = this.at(u, v); this.map.kind[q] = KINDS.indexOf('wasser'); this.map.solid[q] = 1; this.taken[q] = 1; } } }
    return this;
  }
  /** Tall grass, where wild ones live. Never on paths. */
  tall(cx: number, cy: number, rx: number, ry: number) { this.blob(cx, cy, rx, ry, (x, y) => { const i = this.at(x, y), k = KINDS[this.map.kind[i]]; if (x > 1 && y > 1 && x < this.map.w - 2 && y < this.map.h - 2 && !['weg', 'pflaster', 'wasser', 'steg', 'wand'].includes(k) && !(this.map.solid[i] && this.taken[i])) { this.map.solid[i] = 0; this.map.tall[i] = 1; this.taken[i] = 1; } }); return this; }
  /** Rock or thicket put back into an opening. */
  block(cx: number, cy: number, rx: number, ry: number) { this.blob(cx, cy, rx, ry, (x, y) => { const i = this.at(x, y); if (this.taken[i] !== 1 || this.map.tall[i]) { this.map.solid[i] = 1; this.map.tall[i] = 0; this.taken[i] = 0; if (this.fill === 'wand') this.map.kind[i] = KINDS.indexOf('wand'); } }); return this; }

  put(name: string, x: number, y: number, o: Partial<Pick<Thing, 'when' | 'use' | 'label' | 'id'>> & { free?: boolean } = {}) {
    const [w, h] = FOOT[name] ?? [1, 1], solid = !o.free && !FLAT.has(name);
    this.map.things.push({ name, x, y, w, h, ox: 0, solid, flat: FLAT.has(name), light: LIGHTS[name], when: o.when, use: o.use, label: o.label, id: o.id });
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.inside(i, j)) { const q = this.at(i, j); this.map.tall[q] = 0; this.taken[q] = 2; if (solid && !o.when) this.map.solid[q] = 1; else if (this.map.kind[q] !== KINDS.indexOf('wasser')) this.map.solid[q] = 0; }
    return this;
  }
  /** A building with a door that leads somewhere. The door sits in the middle of its front. */
  house(name: string, x: number, y: number, to?: string, tx = 0, ty = 0, o: { when?: When; no?: string[] } = {}) {
    const [w, h] = FOOT[name]; this.put(name, x, y);
    this.rect(x, y + h, w, 1, 'weg'); this.rect(x + Math.floor(w / 2) - 1, y + h + 1, 2, 1, null);
    if (to) this.map.exits.push({ x: x + w / 2 - 0.55, y: y + h - 0.1, w: 1.1, h: 0.45, to, tx, ty, face: 'n', door: true, ...o });
    return this;
  }
  /** Draws a floor from text: `#` wall, `~` water, `^v<>` currents, `*` ice, `o` rock on ice, `.` floor. */
  grid(x: number, y: number, rows: string[], floor: Kind = 'kachel') {
    const K: Record<string, Kind> = { '#': 'wand', '~': 'wasser', '^': 'strom-n', v: 'strom-s', '<': 'strom-w', '>': 'strom-o', '*': 'eis', o: 'eis' };
    rows.forEach((r, j) => [...r].forEach((c, i) => { this.set(x + i, y + j, K[c] ?? floor, !'#~'.includes(c)); if (c === 'o') this.put('fels-schnee', x + i, y + j); }));
    return this;
  }
  exit(x: number, y: number, w: number, h: number, to: string, tx: number, ty: number, face: Face, o: { when?: When; no?: string[]; door?: boolean } = {}) { this.map.exits.push({ x, y, w, h, to, tx, ty, face, ...o }); return this; }
  npc(n: Npc) { this.map.npcs.push(n); this.reserve(n.x, n.y); return this; }
  sign(x: number, y: number, ...text: string[]) { return this.put('schild', x, y, { label: 'Lesen', use: (s) => s.read(...text) }); }
  item(id: string, x: number, y: number, item: Pickup['item'], n = 1, chest = false, when?: When) { this.map.pickups.push({ id: `${this.map.id}:${id}`, x, y, item, n, chest, when }); this.reserve(x, y); if (chest) this.map.solid[this.at(x, y)] = 1; return this; }
  berry(x: number, y: number) { this.map.berries.push({ id: `${this.map.id}:${x},${y}`, x, y }); this.reserve(x, y); this.map.solid[this.at(x, y)] = 1; return this; }
  spot(id: string, x: number, y: number, w: number, h: number, run: Spot['run'], when?: When) { this.map.spots.push({ id, x, y, w, h, run, when }); return this; }
  gate(group: 'a' | 'b', ...at: [number, number][]) { for (const [x, y] of at) this.map.gates.push({ x, y, group }); return this; }
  lever(x: number, y: number) { return this.put('hebel', x, y, { label: 'Umlegen', id: 'hebel', use: (s) => s.toggleGates() }); }
  vent(phase: number, ...at: [number, number][]) { for (const [x, y] of at) this.map.vents.push({ x, y, phase }); return this; }
  wild(...w: Wild[]) { this.map.wild.push(...w); return this; }
  private reserve(x: number, y: number) { const i = this.at(Math.floor(x), Math.floor(y)); this.map.tall[i] = 0; this.taken[i] = 2; this.map.solid[i] = 0; }

  /** Loose decoration on free ground. */
  scatter(names: string[], n: number, solid = false) {
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const x = this.rng.int(1, this.map.w - 2), y = this.rng.int(1, this.map.h - 2), q = this.at(x, y);
      if (this.map.solid[q] || this.taken[q]) continue;
      // Solid pieces keep one free tile around them, so they never close a way.
      if (solid && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => this.map.solid[this.at(x + a, y + b)] || this.taken[this.at(x + a, y + b)] === 2)) continue;
      this.put(this.rng.pick(names), x, y, { free: !solid }); i++;
    }
    return this;
  }
  done(): GameMap {
    const { map } = this, { w, h } = map;
    if (this.fill === 'baum') for (let y = 0; y < h; y++) for (let x = (y % 2); x < w; x += 2) {
      const i = this.at(x, y), k = KINDS[map.kind[i]];
      if (!map.solid[i] || this.taken[i] || k === 'wasser' || k === 'wand') continue;
      const list = map.biome.trees, name = list[Math.floor(hash2(x, y, 5) * list.length)];
      map.things.push({ name, x, y, w: 1, h: 1, ox: Math.round((hash2(x, y, 6) - 0.5) * 7), solid: true });
    }
    return map;
  }
}
