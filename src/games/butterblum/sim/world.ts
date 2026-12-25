import { Rng, clamp, hash2 } from '@kit/math';
import { ANIMALS, BUILDS, CAMP, CROPS, CROP_IDS, DECOR, FEASTS, GEAR, HEART_FLOOR, ORES, ORE_IDS, TREASURES, TREASURE_IDS, FEAST_DAY, FISH, FISH_IDS, FRUITS, GIANTS, ITEMS, MACHINES, MEALS, SEASONS, SEASON_DAYS, SKILL_STEPS, TOOLS, WILD, WISHES, WISH_IDS, ALBUM, TREE_GROWN, animal, build, crop, decor, meal, wish, type AnimalId, type BuildId, type CropId, type DecorId, type FishId, type GearId, type MachineId, type MealId, type Season, type SkillId, type ToolId, type Weather, type WildId, type WishId } from './data';
import { Cat } from './cat';
import { Cave, type Critter } from './cave';
import { Catch } from './fishing';
import { GOALS } from './goals';
import { COZY_NAME, FAVOURITE, FLOORS, GUEST_TALK, HOME, Home, PAPERS, cozyLevel, cozyOf, freshHome, furniture, goodOf, type FloorId, type FurnitureId, type HomeState, type PaperId, type Use } from './home';
import { FIELDS, H, PASTURE, SEA_BRIDGE, SITES, SITE_TILES, SPOTS, START, W, at, debris, fence, fieldAt, grove, props, isWater, isYard, nodes, walkable, waterKind, wildSpots, type FieldId, type NodeKind, type Site } from './map';
import { PARTIES, PARTY_PAY, Party } from './party';
import { route } from './path';
import { HEARTS, PEOPLE, PERSON_IDS, person, type PersonId } from './people';
import { Stage } from './stage';
import { BIRTHDAY, BIRTHDAY_THANKS, STORIES, story, type Story } from './stories';

/* ------------------------------------------------ what is saved */
export interface Plot { wet?: 1; c?: CropId; g?: number; f?: 1 }
export interface Pet { id: number; kind: AnimalId; name: string; love: number; age: number; petted?: 1; ready: number; due: number; fed?: 1 }
export interface Bond { p: number; met?: 1; day?: number; gift?: number; seen: number; last: number[] }
export interface Request { who: PersonId; item: string; n: number; pay: number; until: number; text: number }
export interface Report { day: number; sold: [string, number, number][]; money: number; notes: string[]; season?: Season; built?: BuildId; tired?: boolean; invite?: Story }
export interface State {
  day: number; minute: number; money: number; energy: number; x: number; y: number; rng: number;
  bag: Record<string, number>; bin: Record<string, number>; seed: CropId | null;
  plots: Record<string, Plot>; debris: Record<string, NodeKind>; gone: Record<string, number>; wild: Record<string, WildId>; decor: Record<string, DecorId>;
  animals: Pet[]; nextPet: number; built: Record<string, 1>; pending: BuildId | null; machines: Record<string, { out: string; n: number; at: number } | null>;
  tools: Record<ToolId, number>; skills: Record<SkillId, number>; people: Record<PersonId, Bond>; requests: Request[]; recipes: MealId[];
  wishes: Record<string, { given: Record<string, number>; done?: 1 }>; feasts: Record<string, 1 | 2 | 3>; /** Best score of every feast game. */ party: Record<string, number>; album: Record<string, number>; stats: Record<string, number>; goals: Record<string, 1>;
  sky: Weather[]; daily: Record<string, number>; seenEnd?: 1;
  /** Fruit trees by tile, and the age of those Pip dug up and carries around. */
  trees: Record<string, { age: number; n: number }>; potted: Record<string, number[]>;
  home: HomeState;
  /** Giant plants by their middle tile. */
  giants: Record<string, CropId>; cat: { love: number; petted?: 1; met?: 1 } | null;
  /** Deepest floor of the mine, and what Grabo has made for Pip. */
  deep: number; gear: Partial<Record<GearId, 1>>;
  /** Scenes seen, with the day, the one that waits, and the first day the next may come. */
  stories: Record<string, number>; invite: string | null; nextInvite: number;
  /** The picture Eulalia took, as a small data URL. */
  photo?: string;
}

export const HOUR = 60, DAWN = 6 * HOUR, DUSK = 25 * HOUR;
/** Game minutes per second: an hour lasts 15 seconds. */
export const PACE = 4;
const REACH = 1.35;

export type Work = 'hacken' | 'saeen' | 'giessen' | 'ernten' | 'saatwahl';
export type Target =
  | { kind: 'beet'; tile: number; work: Work; x: number; y: number } | { kind: 'node'; tile: number; node: NodeKind; x: number; y: number } | { kind: 'wild'; tile: number; x: number; y: number }
  | { kind: 'person'; id: PersonId; x: number; y: number } | { kind: 'animal'; id: number; x: number; y: number } | { kind: 'site'; site: Site; x: number; y: number }
  | { kind: 'riese'; tile: number; x: number; y: number } | { kind: 'baumobst'; tile: number; x: number; y: number } | { kind: 'katze'; x: number; y: number }
  | { kind: 'stollen'; what: 'fels' | 'pilz' | 'truhe' | 'hoch' | 'runter' | 'feuer'; tile: number; x: number; y: number } | { kind: 'tier'; who: Critter; x: number; y: number }
  | { kind: 'moebel'; use: Use; id: FurnitureId; tile: number; x: number; y: number }
  | { kind: 'szene' | 'otto'; x: number; y: number }
  | { kind: 'water'; x: number; y: number } | { kind: 'gehen'; x: number; y: number };
export type Clip = 'hoe' | 'water' | 'sow' | 'chop' | 'pick' | 'cast' | 'pet';
export type Ev =
  | { t: Work | 'nope' | 'sleepy' | 'goal' | 'cast' | 'bite' | 'reel' | 'lost' | 'landed' | 'splash'; x?: number; y?: number; id?: string }
  | { t: 'gain'; id: string; n: number; x: number; y: number } | { t: 'chop'; node: NodeKind; x: number; y: number; down: boolean } | { t: 'pet'; id: number; x: number; y: number; kind: AnimalId }
  | { t: 'riese'; x: number; y: number; id: CropId; down: boolean } | { t: 'miau' | 'schnurr'; x: number; y: number } | { t: 'idee'; id: MealId }
  | { t: 'klopf'; x: number; y: number; id: string; down: boolean } | { t: 'leiter' | 'kitzel' | 'aua' | 'kracks' | 'truhe' | 'feuer'; x: number; y: number } | { t: 'cozy'; n: number; name: string } | { t: 'rast' | 'warm' | 'klavier' | 'musik' | 'uhr' | 'malen'; x: number; y: number } | { t: 'etage' | 'zaehl'; n: number } | { t: 'fang'; x: number; y: number; n: number; chain: number; gold: boolean; game: Season } | { t: 'gerettet' }
  | { t: 'open'; what: 'site' | 'person' | 'seeds' | 'katze' | 'aufzug' | 'party' | 'moebel' | 'hinaus' | 'szene' | 'otto'; id: string } | { t: 'level'; skill: SkillId; n: number } | { t: 'say'; text: string } | { t: 'heart'; id: PersonId; n: number } | { t: 'step' };

export interface Walker { id: PersonId; x: number; y: number; face: number; moving: boolean; home: boolean; spot: string; way: [number, number][]; t: number }
export interface Roamer { id: number; x: number; y: number; face: number; moving: boolean; aim: [number, number] | null; wait: number; t: number }

function fresh(seed: number): State {
  const rng = new Rng(seed);
  return {
    day: 0, minute: 7 * HOUR, money: 120, energy: 100, x: START[0], y: START[1], rng: rng.state,
    bag: { 'saat-radieschen': 8 }, bin: {}, seed: 'radieschen', plots: {}, debris: Object.fromEntries(debris), gone: {}, wild: {}, decor: {},
    animals: [], nextPet: 1, built: {}, pending: null, machines: {}, tools: { kanne: 0, hacke: 0, axt: 0, angel: 0 }, skills: { garten: 0, tiere: 0, natur: 0, angeln: 0 },
    people: Object.fromEntries(PERSON_IDS.map((p) => [p, { p: 0, seen: 0, last: [] }])) as unknown as State['people'], requests: [], recipes: ['radieschenbrot', 'kartoffelsuppe'],
    wishes: {}, feasts: {}, party: {}, album: {}, stats: {}, goals: {}, sky: ['sonne', 'sonne', 'regen', 'sonne', 'sonne', 'wind', 'sonne', 'regen'], daily: {},
    home: freshHome(), trees: {}, potted: {}, giants: {}, cat: null, deep: 0, gear: {},
    stories: {}, invite: null, nextInvite: 0,
  };
}
export const seasonOf = (day: number): Season => SEASONS[Math.floor(day / SEASON_DAYS) % 4];

export class World {
  readonly s: State; readonly rng: Rng;
  events: Ev[] = [];
  private land = new Uint8Array(W * H);
  /** What stops Pip right now, in the valley or in the mine. */
  block = this.land;
  cave: Cave | null = null;
  /** Changes whenever the painted ground has to be redrawn. */
  groundKey = 0;
  face = Math.PI / 2; moving = false; walked = 0;
  act: { clip: Clip; t: number; time: number; hit: number; did: boolean; run: () => void } | null = null;
  jobs: Target[] = []; way: [number, number][] = [];
  people: Walker[]; herd: Roamer[] = [];
  cat: Cat | null = null;
  /** Pip hurries along to a place picked on the map. */
  hurry = false;
  line: { phase: 'wait' | 'bite' | 'pull'; t: number; x: number; y: number; fish: FishId; pull: Catch | null } | null = null;
  report: Report | null = null;
  private stuck = 0;

  constructor(saved: State | null = null, seed = (Math.random() * 2 ** 32) >>> 0) {
    const base = fresh(seed);
    this.s = saved ? { ...base, ...structuredClone(saved) } : base;
    this.rng = new Rng(this.s.rng);
    this.refresh();
    this.people = PERSON_IDS.map((id) => { const w: Walker = { id, x: 0, y: 0, face: Math.PI / 2, moving: false, home: true, spot: '', way: [], t: 0 }; return w; });
    this.settle(); this.gather();
    if (!saved) for (let i = 0; i < 3; i++) this.spawnWild();
    if (this.block[at(this.s.x, this.s.y)]) [this.s.x, this.s.y] = START;
    if (this.s.cat) this.cat = new Cat(this);
  }
  /** The mine is not saved. Whoever comes back stands at its entrance. */
  snapshot(): State { this.s.rng = this.rng.state; return this.cave ? { ...this.s, x: GATE[0], y: GATE[1] } : this.stube ? { ...this.s, x: START[0], y: START[1] } : this.s; }
  /** Mine or house: the valley outside waits. */
  get inside() { return !!this.cave || !!this.stube; }

  /* -------------------------------------------- small questions */
  /** A scene on stage brings its own season, sky and hour, so it can be seen again at any time. */
  get season() { return this.stage?.season ?? seasonOf(this.s.day); }
  get year() { return Math.floor(this.s.day / (SEASON_DAYS * 4)) + 1; }
  /** Day of the season, 1-based. */
  get date() { return (this.s.day % SEASON_DAYS) + 1; }
  get hour() { const h = this.s.minute / HOUR; return this.stage ? this.stage.hour ?? clamp(h, 9, 17) : h; }
  get weather() { return this.stage?.weather ?? this.s.sky[0]; }
  get feast() { return this.date === FEAST_DAY; }
  get feastOpen() { return !this.stage && this.feast && this.hour >= 10 && this.hour < 21; }
  get maxEnergy() { return 100 + (this.s.built.haus2 ? 40 : 0) + (this.s.gear.schal ? 30 : 0) + this.wishes() * 5 + cozyLevel(this.cozy) * 6; }
  has(id: string) { return this.s.bag[id] ?? 0; }
  wished(id: WishId) { return !!this.s.wishes[id]?.done; }
  wishes() { return WISH_IDS.filter((w) => this.wished(w)).length; }
  hearts(id: PersonId) { const p = this.s.people[id].p; return HEARTS.filter((h) => p >= h).length; }
  level(k: SkillId) { return SKILL_STEPS.filter((n) => this.s.skills[k] >= n).length; }
  now() { return this.s.day * 1440 + this.s.minute; }
  siteThere(s: Site) { return (!s.build || !!this.s.built[s.build]) && (!s.wish || this.wished(s.wish)) && (!s.until || !this.wished(s.until)) && (s.id !== 'tafel' || this.feast); }
  fieldOpen(f: FieldId) { const n = FIELDS[f].needs; return !n || !!this.s.built[n]; }
  seasonCrops() { return CROP_IDS.filter((c) => crop(c).season === this.season); }
  /** Middle tile of the giant plant that covers this one. */
  giantAt(t: number) { for (const k in this.s.giants) { const d = t - +k + W + 1, x = d % W; if (d >= 0 && x < 3 && d < 3 * W) return +k; } return null; }
  isField(t: number) { return !!fieldAt[t] && this.fieldOpen(fieldAt[t] as FieldId); }
  node(t: number): NodeKind | null { const d = this.s.debris[t]; if (d) return d; const n = nodes.get(t); return n && !this.s.gone[t] && !this.s.decor[t] ? n : null; }
  inSeason(c: CropId, tile: number) { return fieldAt[tile] === 4 || crop(c).season === this.season; }
  ripe(p: Plot) { return !!p.c && (p.g ?? 0) >= crop(p.c).days; }
  price(id: string) { const i = ITEMS[id]; return Math.round((i?.sell ?? 0) * (this.wishes() === WISH_IDS.length ? 1.1 : 1)); }
  animalsOut() { return this.season !== 'winter' && this.weather !== 'regen' && this.hour >= 7 && this.hour < 20; }
  room(home: 'huehnerstall' | 'stall') { return (this.s.built[home] ? 4 : 0) + (this.s.built[`${home}2`] ? 4 : 0) - this.s.animals.filter((a) => animal(a.kind).home === home).length; }

  refresh() {
    const b = this.land, open = this.wished('bruecke');
    for (let i = 0; i < b.length; i++) b[i] = walkable(i) ? 0 : 1;
    if (open) for (const t of SEA_BRIDGE) b[t] = 0;
    for (const s of SITES) if (this.siteThere(s)) for (const t of SITE_TILES(s)) b[t] = 1;
    for (const g of [...grove, ...props]) b[at(g.x, g.y)] = 1;
    for (const [t, k] of nodes) if (k !== 'gras' && k !== 'ast' && this.node(t)) b[t] = 1;
    for (const [t, k] of Object.entries(this.s.debris)) if (k === 'fels') b[+t] = 1;
    if (this.s.built.huehnerstall) for (const t of fence) b[t] = 1;
    for (const [t, d] of Object.entries(this.s.decor)) if (decor(d).solid) b[+t] = 1;
    for (const t of Object.keys(this.s.giants)) for (const y of [-W, 0, W]) for (const x of [-1, 0, 1]) b[+t + y + x] = 1;
    for (let x = 0; x < W; x++) b[x] = b[(H - 1) * W + x] = 1;
    for (let y = 0; y < H; y++) b[y * W] = b[y * W + W - 1] = 1;
  }

  /* -------------------------------------------- goods */
  private emit(e: Ev) { this.events.push(e); }
  count(key: string, n = 1) { this.s.stats[key] = (this.s.stats[key] ?? 0) + n; }
  gain(id: string, n = 1, x = this.s.x, y = this.s.y - 1.2) {
    this.s.bag[id] = this.has(id) + n;
    if (ALBUM.includes(ITEMS[id].kind)) this.s.album[id] = (this.s.album[id] ?? 0) + n;
    if (id === 'holz') this.count('wood', n);
    for (const m of IDEAS[id] ?? []) if (!this.s.recipes.includes(m)) { this.s.recipes.push(m); this.emit({ t: 'idee', id: m }); }
    this.emit({ t: 'gain', id, n, x, y });
  }
  take(id: string, n = 1) { const left = this.has(id) - n; if (left < 0) return false; if (left) this.s.bag[id] = left; else delete this.s.bag[id]; return true; }
  /** Goods that fit a need, cheapest first. A need is an id or `#kind`. */
  fitting(need: string) { return need[0] === '#' ? Object.keys(this.s.bag).filter((i) => ITEMS[i].kind === need.slice(1)).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell) : this.has(need) ? [need] : []; }
  stock(need: string) { return this.fitting(need).reduce((n, i) => n + this.has(i), 0); }
  canPay(needs: Record<string, number>, money = 0) { return this.s.money >= money && Object.entries(needs).every(([k, n]) => this.stock(k) >= n); }
  pay(needs: Record<string, number>, money = 0) {
    if (!this.canPay(needs, money)) return false;
    this.s.money -= money;
    for (const [k, n] of Object.entries(needs)) this.useUp(k, n);
    return true;
  }
  private useUp(need: string, n: number) { for (const i of this.fitting(need)) { const k = Math.min(n, this.has(i)); this.take(i, k); n -= k; if (!n) break; } }
  give(gift: Record<string, number>, money = 0) { for (const [k, n] of Object.entries(gift)) this.gain(k, n); this.s.money += money; }
  private practise(k: SkillId, n: number) { const before = this.level(k); this.s.skills[k] += n; const now = this.level(k); if (now > before) this.emit({ t: 'level', skill: k, n: now }); }
  private tire(n: number) { const e = this.s.energy; this.s.energy = Math.max(0, e - n); if (e > 0 && !this.s.energy) this.emit({ t: 'say', text: 'Puh, die Puste ist weg. Iss etwas oder geh schlafen.' }); }
  eat(id: string) { const e = ITEMS[id].energy; if (!e || this.s.energy >= this.maxEnergy || !this.take(id)) return false; this.s.energy = Math.min(this.maxEnergy, this.s.energy + e); this.count('eaten'); return true; }

  buy(id: string, price: number, n = 1) { if (this.s.money < price * n) return false; this.s.money -= price * n; this.gain(id, n); return true; }
  seedPrice(c: CropId) { return crop(c).seed; }
  /** Straight sale, only Ottilie does that. */
  sellFish(id: string, n: number) { n = Math.min(n, this.has(id)); if (!n || !this.take(id, n)) return 0; const m = Math.round(this.price(id) * 1.2) * n; this.earn(m); this.count('sold', n); return m; }
  private earn(m: number) { this.s.money += m; this.count('earned', m); }
  toBin(id: string, n: number) { n = Math.min(n, this.has(id)); if (n > 0 && this.take(id, n)) this.s.bin[id] = (this.s.bin[id] ?? 0) + n; }
  fromBin(id: string) { const n = this.s.bin[id] ?? 0; if (n) { delete this.s.bin[id]; this.s.bag[id] = this.has(id) + n; } }

  /* -------------------------------------------- each step */
  step(dt: number, mx: number, my: number, hold = false) {
    const s = this.s;
    if (this.stage) { this.stage.step(dt); return; }
    if (this.party) { this.compete(dt, mx, my); return; }
    s.minute += PACE * dt;
    if (s.minute >= DUSK) { s.minute = DUSK; this.emit({ t: 'sleepy' }); }
    if (this.cave) this.delve(dt); else if (this.stube) this.dwell(); else { this.walkPeople(dt); this.roam(dt); }
    this.cat?.step(dt);
    if (this.line) { this.fishing(dt, hold); return; }
    if (this.act) {
      const a = this.act;
      a.t += dt / (s.energy > 0 ? 1 : 1.8);
      if (!a.did && a.t >= a.time * a.hit) { a.did = true; a.run(); }
      if (a.t < a.time) { this.moving = false; if (Math.hypot(mx, my) < 0.2 || !a.did) return; }
      if (this.act === a) this.act = null;
      if (this.line) return;
    }
    if (Math.hypot(mx, my) > 0.12) { this.jobs = []; this.way = []; this.hurry = false; this.walk(mx, my, dt); return; }
    this.moving = false;
    if (this.jobs.length) this.follow(dt); else this.hurry = false;
  }

  get speed() { return (this.wished('laternen') ? 5.4 : 4.7) * (this.s.gear.stiefel ? 1.2 : 1) * (this.hurry ? 1.75 : this.s.energy > 0 || this.party ? 1 : 0.8); }
  /** Runs to a building, picked on the map. */
  travel(id: string) { this.surface(); const b = SITES.find((q) => q.id === id)!; this.act = null; this.line = null; this.way = []; this.jobs = [{ kind: 'site', site: b, x: b.x, y: b.y }]; this.hurry = true; }
  private walk(mx: number, my: number, dt: number) {
    const s = this.s, v = this.speed * dt, x0 = s.x, y0 = s.y;
    this.face = Math.atan2(my, mx);
    this.slide(mx * v, my * v);
    const went = Math.hypot(s.x - x0, s.y - y0), before = Math.floor(this.walked / 0.95);
    this.moving = went > v * 0.15; this.walked += went;
    if (Math.floor(this.walked / 0.95) !== before) this.emit({ t: 'step' });
    return went;
  }
  private free(x: number, y: number) { const r = 0.27; return !this.block[at(x - r, y - r)] && !this.block[at(x + r, y - r)] && !this.block[at(x - r, y + r * 0.6)] && !this.block[at(x + r, y + r * 0.6)]; }
  private slide(dx: number, dy: number) {
    const s = this.s, okX = this.free(s.x + dx, s.y), okY = this.free(s.x, s.y + dy);
    if (this.free(s.x + dx, s.y + dy)) { s.x += dx; s.y += dy; return; }
    if (okX && Math.abs(dx) > 1e-4) s.x += dx; else if (okY && Math.abs(dy) > 1e-4) s.y += dy;
    // Round off corners: when blocked head-on, drift to the side that is open.
    const l = Math.hypot(dx, dy);
    if (!okX && Math.abs(dx) > Math.abs(dy) * 2) { for (const k of [-1, 1]) if (this.free(s.x + Math.sign(dx) * 0.2, s.y + k * 0.42) && this.free(s.x, s.y + k * l * 0.7)) { s.y += k * l * 0.7; break; } }
    else if (!okY && Math.abs(dy) > Math.abs(dx) * 2) { for (const k of [-1, 1]) if (this.free(s.x + k * 0.42, s.y + Math.sign(dy) * 0.2) && this.free(s.x + k * l * 0.7, s.y)) { s.x += k * l * 0.7; break; } }
  }

  /** Where a target is right now, people and animals move. */
  private whereIs(j: Target): [number, number] | null {
    if (j.kind === 'person') { const p = this.people.find((q) => q.id === j.id)!; return p.home ? null : [p.x, p.y]; }
    if (j.kind === 'animal') { const a = this.herd.find((q) => q.id === j.id); return a ? [a.x, a.y] : null; }
    if (j.kind === 'tier') return [j.who.x, j.who.y];
    if (j.kind === 'katze') return this.cat ? [this.cat.x, this.cat.y] : null;
    return [j.x, j.y];
  }
  private inReach(j: Target, x: number, y: number) {
    const p = this.whereIs(j);
    if (!p) return false;
    if (j.kind === 'gehen') return Math.hypot(p[0] - x, p[1] - y) < 0.15;
    if (j.kind === 'moebel') { const f = furniture(j.id), x0 = j.tile % W, y0 = Math.floor(j.tile / W); return Math.hypot(x - clamp(x, x0, x0 + f.w), y - clamp(y, y0, y0 + f.d)) < 0.8; }
    if (j.kind === 'site') return y > p[1] - 0.3 && y < p[1] + 1.3 && Math.abs(x - p[0]) < Math.max(0.8, j.site.w / 2 - 0.2);
    return Math.hypot(p[0] - x, p[1] - y) < (j.kind === 'riese' ? 2.55 : j.kind === 'tier' ? 1.5 : j.kind === 'stollen' && j.what === 'hoch' ? 1.12 : j.kind === 'stollen' && j.what === 'runter' ? 0.95 : j.kind === 'water' ? 1.7 : j.kind === 'person' ? 1.3 : REACH);
  }
  private valid(j: Target): Target | null {
    if (j.kind === 'beet') { const w = this.workAt(j.tile); return w && w === j.work ? j : null; }
    if (j.kind === 'node') return this.node(j.tile) ? j : null;
    if (j.kind === 'wild') return this.s.wild[j.tile] ? j : null;
    if (j.kind === 'stollen') return this.caveTarget(j.tile)?.kind === 'stollen' ? j : null;
    if (j.kind === 'moebel') return this.stube?.s.put.some((p) => p[1] === j.tile && p[0] === j.id) ? j : null;
    if (j.kind === 'tier') return this.cave?.critters.includes(j.who) && j.who.mood !== 'froh' ? j : null;
    if (j.kind === 'riese') return this.s.giants[j.tile] ? j : null;
    if (j.kind === 'baumobst') return this.s.trees[j.tile]?.n ? j : null;
    return j;
  }
  private follow(dt: number) {
    const j = this.jobs[0], s = this.s;
    if (!this.valid(j)) { this.jobs.shift(); this.way = []; return; }
    if (this.inReach(j, s.x, s.y)) { this.way = []; const more = this.perform(j); if (!more) this.jobs.shift(); return; }
    if (!this.way.length) {
      const there = (t: number) => (j.kind === 'gehen' ? t === at(j.x, j.y) : this.inReach(j, (t % W) + 0.5, Math.floor(t / W) + 0.5)), w = route(this.block, s.x, s.y, there);
      // Behind rocks: one tap is enough, Pip digs the way there.
      const rock = !w && this.cave?.breach(s, there); if (rock) { this.jobs.unshift(this.caveTarget(rock)!); return; }
      if (!w) { this.jobs = []; this.emit({ t: 'nope' }); return; }
      if (j.kind === 'gehen') w.push([j.x, j.y]);
      if (!w.length) w.push([Math.floor(s.x) + 0.5, Math.floor(s.y) + 0.5]);
      this.way = w; this.stuck = 0;
    }
    const [x, y] = this.way[0], dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy), v = this.speed * dt;
    if (l <= v) { s.x = x; s.y = y; this.way.shift(); this.moving = true; this.walked += l; if (!this.way.length && !this.inReach(j, x, y) && ++this.stuck > 2) this.jobs.shift(); return; }
    const went = this.walk(dx / l, dy / l, dt);
    if (went < v * 0.2 && (this.stuck += dt) > 0.6) { this.way = []; if (this.stuck > 2) { this.jobs = []; this.stuck = 0; } }
  }

  /* -------------------------------------------- what can be done where */
  workAt(t: number): Work | null {
    if (!this.isField(t) || this.s.decor[t] || this.s.debris[t] || this.giantAt(t) !== null) return null;
    const p = this.s.plots[t];
    if (!p) return 'hacken';
    if (p.c) return this.ripe(p) ? 'ernten' : p.wet ? null : 'giessen';
    const c = this.s.seed;
    return c && this.has(`saat-${c}`) && this.inSeason(c, t) ? 'saeen' : 'saatwahl';
  }
  private tileTarget(t: number): Target | null {
    if (this.cave) return this.caveTarget(t);
    if (this.stube) return this.pieceTarget(t);
    const x = (t % W) + 0.5, y = Math.floor(t / W) + 0.5, n = this.node(t), w = this.workAt(t);
    if (n) return { kind: 'node', tile: t, node: n, x, y };
    if (this.s.wild[t]) return { kind: 'wild', tile: t, x, y };
    if (this.s.trees[t]?.n) return { kind: 'baumobst', tile: t, x, y };
    const g = this.giantAt(t); if (g !== null) return { kind: 'riese', tile: g, x: (g % W) + 0.5, y: Math.floor(g / W) + 0.5 };
    return w ? { kind: 'beet', tile: t, work: w, x, y } : null;
  }

  /** What the big button would do from here. */
  look(): Target | null {
    if (this.party) return null;
    const s = this.s, fx = Math.cos(this.face), fy = Math.sin(this.face);
    let best: Target | null = null, score = 9;
    const offer = (t: Target | null, extra = 0) => {
      const p = t && this.whereIs(t);
      if (!p || !this.inReach(t!, s.x, s.y)) return;
      const dx = p[0] - s.x, dy = p[1] - s.y, l = Math.hypot(dx, dy) || 0.01, v = l - ((dx * fx + dy * fy) / l) * 0.55 + extra;
      if (v < score) { score = v; best = t; }
    };
    if (this.cave) {
      for (const c of this.cave.critters) if (c.mood !== 'froh' && c.mood !== 'rollt') offer({ kind: 'tier', who: c, x: c.x, y: c.y }, -1.3);
      if (this.cat && !s.cat!.petted) offer({ kind: 'katze', x: this.cat.x, y: this.cat.y }, 0.9);
    } else if (this.stube) {
      const g = this.people.find((p) => p.id === this.guest); if (g) offer({ kind: 'person', id: g.id, x: g.x, y: g.y }, -0.5);
      if (this.cat && !s.cat!.petted) offer({ kind: 'katze', x: this.cat.x, y: this.cat.y }, 0.4);
      for (const p of this.stube.s.put) offer(this.pieceTarget(p[1]));
    } else {
    for (const p of this.people) if (!p.home) offer({ kind: 'person', id: p.id, x: p.x, y: p.y }, -0.5);
    if (this.meeting) offer({ kind: 'szene', x: this.meeting.at[0], y: this.meeting.at[1] }, -1);
    if (this.otto) offer({ kind: 'otto', x: OTTO[0], y: OTTO[1] }, -0.5);
    for (const a of this.herd) { const pet = this.pet(a.id)!; if (!pet.petted || pet.ready) offer({ kind: 'animal', id: a.id, x: a.x, y: a.y }, -0.4); }
    for (const b of SITES) if (this.siteThere(b)) offer({ kind: 'site', site: b, x: b.x, y: b.y }, b.id === 'kiste' ? -0.2 : 0.1);
    if (this.cat && (this.cat.mood === 'buddelt' || !s.cat!.petted)) { const job = this.catJob(); offer(job, job.kind === 'stollen' || this.cat.mood === 'buddelt' ? -1.2 : 0.9); }
    for (const k in s.giants) offer({ kind: 'riese', tile: +k, x: (+k % W) + 0.5, y: Math.floor(+k / W) + 0.5 }, -1.2);
    }
    const cx = Math.floor(s.x), cy = Math.floor(s.y);
    if (!this.stube) for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { const t = this.tileTarget(y * W + x); if (t) offer(t, t.kind === 'beet' ? (t.work === 'hacken' || t.work === 'saatwahl' ? 0.35 : 0) : t.kind === 'stollen' && t.what === 'hoch' ? 0.8 : -0.2); }
    if (!best && !this.inside) { const wx = s.x + fx * 1.25, wy = s.y + fy * 1.25; if (this.fishable(at(wx, wy))) best = { kind: 'water', x: wx, y: wy }; }
    return best;
  }
  /** Whoever touches the cat while she points at a rock means the rock. */
  private catJob(): Target { const c = this.cat!; return (c.mood === 'buddelt' && this.cave && this.caveTarget(this.cave.ladder.tile)) || { kind: 'katze', x: c.x, y: c.y }; }
  private fishable(t: number) { return isWater(t) && !(SEA_BRIDGE.includes(t) && this.wished('bruecke')); }

  /** While the big button stays down: the same work on the nearest bed around, so one thumb can do a whole field. */
  carryOn(work: Work) {
    if (this.act || this.line || this.jobs.length) return;
    const s = this.s, cx = Math.floor(s.x), cy = Math.floor(s.y), fx = Math.cos(this.face), fy = Math.sin(this.face);
    let best = -1, score = 5.5;
    for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) {
      const t = y * W + x;
      if (this.workAt(t) !== work) continue;
      const dx = x + 0.5 - s.x, dy = y + 0.5 - s.y, d = Math.hypot(dx, dy), v = d - ((dx * fx + dy * fy) / (d || 1)) * 0.2;
      if (v < score) { score = v; best = t; }
    }
    if (best >= 0) this.jobs = [this.tileTarget(best)!];
  }

  /** The big button. */
  press() {
    if (this.line) { this.hook(); return; }
    if (this.act) return;
    const t = this.look();
    if (t) { this.jobs = []; this.way = []; this.perform(t); }
  }

  /** A tap on the picture: go there and do the obvious thing. */
  tap(x: number, y: number) {
    this.hurry = false;
    if (this.line) { this.hook(); return null; }
    const t = this.pick(x, y);
    this.way = []; this.jobs = t ? [t] : [];
    return t;
  }
  pick(x: number, y: number): Target | null {
    if (this.party) return this.block[at(x, y)] ? null : { kind: 'gehen', x, y };
    let best: Target | null = null, d = 1.1;
    if (this.cave) for (const c of this.cave.critters) { const l = Math.hypot(c.x - x, c.y - 0.3 - y); if (l < d && c.mood !== 'froh') { d = l; best = { kind: 'tier', who: c, x: c.x, y: c.y }; } }
    if (!this.cave) for (const p of this.people) if (this.stube ? p.id === this.guest : !p.home) { const l = Math.hypot(p.x - x, p.y - 0.7 - y); if (l < d) { d = l; best = { kind: 'person', id: p.id, x: p.x, y: p.y }; } }
    if (!this.inside) for (const a of this.herd) { const l = Math.hypot(a.x - x, a.y - 0.4 - y); if (l < d) { d = l; best = { kind: 'animal', id: a.id, x: a.x, y: a.y }; } }
    if (!this.inside && this.meeting && Math.hypot(this.meeting.at[0] - x, this.meeting.at[1] - 1 - y) < Math.min(d, 1)) best = { kind: 'szene', x: this.meeting.at[0], y: this.meeting.at[1] };
    if (!this.inside && this.otto && Math.hypot(OTTO[0] - x, OTTO[1] - 0.7 - y) < Math.min(d, 1)) best = { kind: 'otto', x: OTTO[0], y: OTTO[1] };
    if (this.cat && Math.hypot(this.cat.x - x, this.cat.y - 0.4 - y) < Math.min(d, 0.8)) best = this.catJob();
    if (best) return best;
    const t = at(x, y), direct = this.tileTarget(t);
    if (direct) return direct;
    // Buildings are taller than their footprint.
    if (!this.inside) for (const b of [...SITES].sort((a, c) => c.y - a.y)) if (this.siteThere(b) && Math.abs(x - b.x) < b.w / 2 + 0.2 && y < b.y + 0.3 && y > b.y - Math.max(1.3, TALL[b.id] ?? b.d * 1.7)) return { kind: 'site', site: b, x: b.x, y: b.y };
    if (!this.inside) for (const oy of [1, 2]) if (this.s.trees[t + oy * W]?.n) return this.tileTarget(t + oy * W);
    for (const [ox, oy] of [[0, 1], [0, 0.6], [0.4, 0.2], [-0.4, 0.2]]) { const n = this.tileTarget(at(x + ox, y + oy)); if (n && n.kind !== 'beet') return n; }
    if (!this.inside && this.fishable(t)) return { kind: 'water', x, y };
    if (!this.block[t]) return { kind: 'gehen', x: clamp(x, Math.floor(x) + 0.3, Math.floor(x) + 0.7), y: clamp(y, Math.floor(y) + 0.3, Math.floor(y) + 0.8) };
    return null;
  }
  /** Adds a tile to the row of jobs while a finger strokes over the field. */
  stroke(t: number, work: Work | 'node') {
    if (this.jobs.length > 60 || this.jobs.some((j) => 'tile' in j && j.tile === t)) return false;
    const j = this.tileTarget(t);
    if (!j || (j.kind === 'beet' ? j.work !== work : work !== 'node')) return false;
    this.jobs.push(j);
    return true;
  }

  private do(clip: Clip, time: number, hit: number, run: () => void) { this.act = { clip, t: 0, time, hit, did: false, run }; this.moving = false; }
  /** Returns true when the same job needs another go. */
  private perform(j: Target): boolean {
    const s = this.s, p = this.whereIs(j);
    if (p && j.kind !== 'gehen') { const dx = p[0] - s.x, dy = p[1] - s.y; if (Math.hypot(dx, dy) > 0.25) this.face = j.kind === 'site' ? -Math.PI / 2 : Math.atan2(dy, dx); }
    switch (j.kind) {
      case 'gehen': return false;
      case 'szene': case 'otto': this.emit({ t: 'open', what: j.kind, id: this.s.invite ?? '' }); return false;
      case 'site': this.emit({ t: 'open', what: 'site', id: j.site.id }); return false;
      case 'person': { const w = this.people.find((q) => q.id === j.id)!; w.face = Math.atan2(s.y - w.y, s.x - w.x); w.moving = false; this.emit({ t: 'open', what: 'person', id: j.id }); return false; }
      case 'animal': this.do('pet', 0.55, 0.35, () => this.stroke_(j.id)); return false;
      case 'wild': this.do('pick', 0.32, 0.5, () => { const id = s.wild[j.tile]; if (!id) return; delete s.wild[j.tile]; this.gain(id, this.rng.chance(0.05 + this.luck()) ? 2 : 1, j.x, j.y - 0.5); this.practise('natur', 6); this.count('foraged'); }); return false;
      case 'katze': this.do('pet', 0.55, 0.35, () => this.kruemel()); return false;
      case 'riese': return this.heave(j.tile);
      case 'moebel': this.live(j.use, j.x, j.y); return false;
      case 'stollen': return this.dig(j.tile, j.what, j.x, j.y);
      case 'tier': this.do('pet', 0.4, 0.3, () => this.tickle(j.who)); return false;
      case 'baumobst': this.do('pick', 0.4, 0.5, () => { const t = s.trees[j.tile], n = t?.n; if (!n) return; t.n = 0; this.gain(FRUITS_OF(s.decor[j.tile]), n, j.x, j.y - 1.6); this.practise('garten', 5); this.count('fruit', n); this.emit({ t: 'ernten', x: j.x, y: j.y - 1.2 }); }); return false;
      case 'node': return this.chop(j.tile, j.node, j.x, j.y);
      case 'water': this.cast(j.x, j.y); return false;
      case 'beet': this.till(j.tile, j.work); return false;
    }
  }

  /* -------------------------------------------- field work */
  private spread(t: number, tool: ToolId, work: Work) {
    const n = this.s.tools[tool], f = fieldAt[t], out = [t];
    if (n === 1) { const side = Math.abs(Math.cos(this.face)) > 0.7 ? W : 1; out.push(t - side, t + side); }
    if (n >= 2) for (const y of [-W, 0, W]) for (const x of [-1, 0, 1]) if (x || y) out.push(t + y + x);
    return out.filter((q) => fieldAt[q] === f && this.workAt(q) === work);
  }
  private till(t: number, work: Work) {
    const s = this.s, xy = (q: number) => ({ x: (q % W) + 0.5, y: Math.floor(q / W) + 0.5 });
    if (work === 'saatwahl') { this.jobs = []; this.emit({ t: 'open', what: 'seeds', id: String(fieldAt[t]) }); return; }
    if (work === 'hacken') this.do('hoe', 0.42, 0.55, () => { this.tire(2); for (const q of this.spread(t, 'hacke', work)) { s.plots[q] = this.weather === 'regen' && fieldAt[q] !== 4 ? { wet: 1 } : {}; this.count('hoed'); this.emit({ t: work, ...xy(q) }); } });
    else if (work === 'giessen') this.do('water', 0.46, 0.5, () => { this.tire(1); for (const q of this.spread(t, 'kanne', work)) { s.plots[q].wet = 1; this.count('watered'); this.emit({ t: work, ...xy(q) }); } this.practise('garten', 1); });
    else if (work === 'saeen') this.do('sow', 0.26, 0.4, () => {
      const c = s.seed!;
      for (const q of this.spread(t, 'hacke', work)) { if (!this.take(`saat-${c}`)) break; const p = s.plots[q]; p.c = c; p.g = 0; if (this.take('kompost')) p.f = 1; else delete p.f; this.count('sown'); this.emit({ t: work, ...xy(q) }); }
    });
    else this.do('pick', 0.3, 0.45, () => { for (const q of this.spread(t, 'hacke', work)) { this.harvest(q); this.emit({ t: work, ...xy(q) }); } });
  }
  private harvest(t: number) {
    const p = this.s.plots[t], id = p.c!, c = crop(id), n = 1 + (this.rng.chance((c.more ?? 0) * (0.6 + this.level('garten') * 0.04)) ? 1 : 0) + (this.rng.chance(this.level('garten') * 0.03 + (p.f ? 0.45 : 0)) ? 1 : 0);
    this.gain(id, n, (t % W) + 0.5, Math.floor(t / W));
    this.practise('garten', 2 + c.days); this.count('harvested');
    if (c.again) p.g = c.days - c.again; else { delete p.c; delete p.g; delete p.f; }
  }

  /** Nobody pulls out a giant with one paw. */
  private heave(t: number) {
    const x = (t % W) + 0.5, y = Math.floor(t / W) + 0.5, id = this.s.giants[t], last = (this.hits.get(t) ?? 0) + 1 >= 3;
    this.do('chop', 0.5, 0.55, () => {
      const k = (this.hits.get(t) ?? 0) + 1, down = k >= 3;
      this.tire(3); this.emit({ t: 'riese', x, y, id, down });
      if (!down) { this.hits.set(t, k); return; }
      this.hits.delete(t); delete this.s.giants[t]; this.refresh();
      this.gain(id, 15 + this.rng.int(0, 4), x, y - 1.2); this.count('giants'); this.practise('garten', 60);
    });
    return !last;
  }
  /** Nine ripe ones in a square: some nights they simply become one. */
  private merge() {
    const s = this.s, done: CropId[] = [];
    for (const t of Object.keys(s.plots).map(Number)) {
      const c = s.plots[t]?.c, all = [-W, 0, W].flatMap((y) => [t + y - 1, t + y, t + y + 1]);
      if (!c || !GIANTS.includes(c) || !all.every((q) => fieldAt[q] === fieldAt[t] && s.plots[q]?.c === c && this.ripe(s.plots[q]))) continue;
      if (!this.rng.chance(0.13 + this.level('garten') * 0.02 + (s.plots[t].f ? 0.1 : 0))) continue;
      for (const q of all) s.plots[q] = {};
      s.giants[t] = c; done.push(c);
    }
    return done;
  }

  private hits = new Map<number, number>();
  private chop(t: number, n: NodeKind, x: number, y: number) {
    const lvl = this.s.tools.axt, hard = n === 'baum' || n === 'fels' || n === 'kristall', need = hard ? 3 - lvl : 1, last = (this.hits.get(t) ?? 0) + 1 >= need;
    this.do(hard ? 'chop' : 'pick', hard ? 0.46 : 0.3, 0.55, () => {
      const k = (this.hits.get(t) ?? 0) + 1;
      this.tire(hard ? 2 : 1);
      if (k < need) { this.hits.set(t, k); this.emit({ t: 'chop', node: n, x, y, down: false }); return; }
      this.hits.delete(t);
      const twice = this.rng.chance(this.luck()) ? 1 : 0, yard = isYard(t % W, Math.floor(t / W));
      if (this.s.debris[t]) delete this.s.debris[t]; else this.s.gone[t] = yard ? 99999 : this.s.day + (n === 'gras' ? 3 : 4);
      this.block[t] = 0;
      this.emit({ t: 'chop', node: n, x, y, down: true });
      if (n === 'baum') this.gain('holz', 4 + lvl + twice * 2, x, y - 1);
      else if (n === 'ast') this.gain('holz', 1 + twice, x, y - 0.4);
      else if (n === 'gras') this.gain('heu', 2 + twice, x, y - 0.4);
      else if (n === 'fels') { this.gain('stein', 3 + lvl + twice * 2, x, y - 0.6); if (this.rng.chance(0.06 + this.level('natur') * 0.01)) this.gain('kristall', 1, x, y - 1); }
      else { this.gain('kristall', 1 + twice, x, y - 0.6); this.gain('stein', 2, x, y); }
      this.practise('natur', hard ? 5 : 2);
    });
    return !last;
  }

  private luck() { return this.level('natur') * 0.05 + (this.s.gear.amulett ? 0.3 : 0); }

  /* -------------------------------------------- the mine */
  /** Down to a floor, from the entrance, by lift or by ladder. */
  descend(floor: number) {
    const c = (this.cave = new Cave(floor, this.rng.int(1, 1e9)));
    this.block = c.block; this.s.x = (c.start % W) + 0.5; this.s.y = Math.floor(c.start / W) + 0.7; this.face = Math.PI / 2; this.halt();
    this.s.deep = Math.max(this.s.deep, floor);
    if (c.chest && c.camp && (this.s.daily[`truhe${floor}`] || (c.chest.heart && this.s.stats.herz))) { c.chest.open = !!this.s.daily[`truhe${floor}`]; delete c.chest.heart; }
    c.clue = 9 - (this.s.cat?.love ?? 0) * 0.04;
    if (this.cat) this.cat = new Cat(this);
    this.emit({ t: 'etage', n: floor });
  }
  /** Back into the daylight. */
  surface() {
    if (!this.inside) return;
    const at = this.cave ? GATE : START; this.cave = null; this.stube = null; this.block = this.land; [this.s.x, this.s.y] = at; this.face = Math.PI / 2; this.halt();
    this.settle(); if (this.cat) this.cat = new Cat(this);
  }
  private halt() { this.jobs = []; this.way = []; this.act = null; this.line = null; this.hurry = false; this.moving = false; this.hits.clear(); }
  /** Floors the lift stops at. */
  lifts() { return Array.from({ length: Math.floor(this.s.deep / CAMP) }, (_, i) => (i + 1) * CAMP); }
  private caveTarget(t: number): Target | null {
    const c = this.cave!, x = (t % W) + 0.5, y = Math.floor(t / W) + 0.5, is = (what: Extract<Target, { kind: 'stollen' }>['what']): Target => ({ kind: 'stollen', what, tile: t, x, y });
    if (c.rocks.has(t)) return is('fels');
    if (c.shrooms.has(t)) return is('pilz');
    if (c.chest?.tile === t && !c.chest.open) return is('truhe');
    if (c.ladder.tile === t && c.ladder.open) return is('runter');
    if (c.fire === t && !this.s.daily[`feuer${c.floor}`]) return is('feuer');
    return t === c.start - W ? is('hoch') : null;
  }
  private dig(t: number, what: Extract<Target, { kind: 'stollen' }>['what'], x: number, y: number): boolean {
    const c = this.cave!, s = this.s;
    if (what === 'hoch') { this.emit({ t: 'open', what: 'aufzug', id: '' }); return false; }
    if (what === 'runter') { this.emit({ t: 'open', what: 'aufzug', id: 'runter' }); return false; }
    if (what === 'pilz') { this.do('pick', 0.3, 0.5, () => { if (!c.shrooms.delete(t)) return; this.gain('leuchtpilz', this.rng.chance(this.luck()) ? 2 : 1, x, y - 0.5); this.practise('natur', 4); this.count('foraged'); }); return false; }
    if (what === 'feuer') { this.do('pick', 0.5, 0.5, () => { s.daily[`feuer${c.floor}`] = 1; s.energy = Math.min(this.maxEnergy, s.energy + 35); this.emit({ t: 'feuer', x, y }); }); return false; }
    if (what === 'truhe') { this.do('pick', 0.5, 0.5, () => this.unlock(x, y)); return false; }
    const r = c.rocks.get(t); if (!r) return false;
    const need = Math.max(1, (r.kind === 'stein' ? 2 : 3) - s.tools.axt), last = r.hits + 1 >= need;
    this.do('chop', 0.36, 0.5, () => {
      if (r.crab) { const k = c.reveal(t); this.emit({ t: 'kracks', x: k.x, y: k.y }); return; }
      r.hits++;
      if (r.hits < need) { this.emit({ t: 'klopf', x, y, id: r.kind, down: false }); return; }
      c.rocks.delete(t); c.block[t] = 0; this.tire(r.kind === 'stein' ? 1 : 2); this.count('mined');
      this.emit({ t: 'klopf', x, y, id: r.kind, down: true });
      if (r.kind !== 'stein') { this.gain(r.kind, 1 + (this.rng.chance(0.25 + this.luck()) ? 1 : 0), x, y - 0.6); this.practise('natur', 5); }
      else { this.practise('natur', 1); if (this.rng.chance(0.4)) this.gain('stein', 1, x, y - 0.4); else if (this.rng.chance(0.07 + this.luck() * 0.1)) this.gain(this.ore(), 1, x, y - 0.4); }
      if (t === c.ladder.tile) { c.ladder.open = true; this.emit({ t: 'leiter', x, y }); }
    });
    return !last && !r.crab;
  }
  private ore() { const f = this.cave!.floor; return this.rng.weighted(ORE_IDS.filter((o) => ORES[o].from <= f), (o) => ORES[o].often); }
  private unlock(x: number, y: number) {
    const c = this.cave!, box = c.chest!, s = this.s, up = y - 1;
    if (box.open) return;
    box.open = true; this.count('chests'); this.emit({ t: 'truhe', x, y });
    if (c.camp) s.daily[`truhe${c.floor}`] = 1;
    if (box.heart) { s.stats.herz = 1; this.gain('bergherz', 1, x, up); s.money += 1000; return; }
    // Something new first, as long as this layer still has something.
    const here = TREASURE_IDS.filter((i) => TREASURES[i].layer <= c.layer), fresh = here.filter((i) => !s.album[i]);
    if (this.rng.chance(c.camp ? 0.85 : 0.6)) this.gain(this.rng.pick(fresh.length ? fresh : here), 1, x, up);
    else this.gain(this.ore(), 3 + this.rng.int(0, 2), x, up);
    if (this.rng.chance(0.35)) this.gain('kristall', 1, x, up);
    s.money += 20 + c.floor * 6 + this.rng.int(0, 20);
  }
  /** Nobody down here is evil. They are only ticklish. */
  private tickle(k: Critter) {
    if (k.mood === 'froh') return;
    const dazed = k.mood === 'benommen' ? 1 : 0;
    k.mood = 'froh'; k.aim = []; k.wait = 1.2; this.count('tickled'); this.practise('tiere', 4);
    this.emit({ t: 'kitzel', x: k.x, y: k.y });
    if (k.kind === 'krebs') this.gain(this.ore(), 3, k.x, k.y - 0.6); else if (k.kind === 'flatterohr') this.gain('leuchtpilz', 1 + dazed, k.x, k.y - 0.6); else this.gain(this.rng.chance(0.25) ? this.ore() : 'stein', 2 + dazed, k.x, k.y - 0.6);
  }
  private delve(dt: number) {
    const c = this.cave!, s = this.s, b = c.step(dt, s, this.rng);
    if (!b) return;
    const l = Math.hypot(s.x - b.x, s.y - b.y) || 1, dx = b.mood === 'rollt' ? b.dx : (s.x - b.x) / l, dy = b.mood === 'rollt' ? b.dy : (s.y - b.y) / l;
    for (let i = 0; i < 5; i++) this.slide(dx * 0.16, dy * 0.16);
    this.jobs = []; this.way = []; this.act = null;
    s.energy = Math.max(0, s.energy - (b.kind === 'assel' ? 7 : 5));
    this.emit({ t: 'aua', x: s.x, y: s.y });
    if (!s.energy) this.emit({ t: 'gerettet' });
  }
  forge(id: GearId) { const g = GEAR[id]; if (this.s.gear[id] || !this.pay(g.needs, g.cost)) return false; this.s.gear[id] = 1; return true; }
  /** The shepherd's bell: every animal gets its cuddle at once. */
  ring() { if (!this.s.gear.glocke || this.s.daily.glocke || !this.s.animals.length) return false; this.s.daily.glocke = 1; for (const a of this.s.animals) { const h = this.herd.find((q) => q.id === a.id); this.cuddle(a.id, h?.x, h?.y); } return true; }

  /* -------------------------------------------- invitations */
  stage: Stage | null = null;
  /** The scene that waits somewhere in the valley. During a feast nobody has time for it. */
  get meeting(): Story | null { return this.s.invite && !this.feastOpen ? story(this.s.invite) : null; }
  /** Ottilie's brother stays at the beach once he has come. */
  get otto() { return this.s.stories.otto !== undefined && this.hour >= 8 && this.hour < 20; }
  get birthday(): PersonId | null { return PERSON_IDS.find((p) => BIRTHDAY[p][0] === this.season && BIRTHDAY[p][1] === this.date) ?? null; }
  private ready(t: Story) {
    const s = this.s, all = PERSON_IDS.reduce((n, p) => n + this.hearts(p), 0);
    return s.stories[t.id] === undefined && s.day >= (t.day ?? 0) && PERSON_IDS.filter((p) => s.people[p].met).length >= (t.met ?? 0) && Object.entries(t.hearts ?? {}).every(([p, n]) => this.hearts(p as PersonId) >= n) && (!t.season || t.season === this.season) && (!t.wish || this.wished(t.wish)) && all >= (t.sum ?? 0) && (!t.cat || !!s.cat?.met);
  }
  /** Lets the next neighbour invite Pip, one at a time. Returns a new invitation. */
  invites(): Story | null {
    const s = this.s; if (s.invite && story(s.invite).season && story(s.invite).season !== this.season) s.invite = null;
    if (s.invite || s.day < s.nextInvite || this.feast) return null;
    // What belongs to a season comes first, because it cannot wait.
    const t = STORIES.filter((q) => this.ready(q)).sort((a, b) => Number(!!b.season) - Number(!!a.season))[0];
    if (t) s.invite = t.id; return t ?? null;
  }
  play(id: string, replay = false) { this.surface(); this.halt(); this.stage = new Stage(id, replay); }
  /** The curtain falls. The first time everybody who was there likes Pip a little more. */
  finish() {
    const g = this.stage!, t = g.story, s = this.s, first = !g.replay; this.stage = null;
    if (first) { s.stories[t.id] = s.day; if (s.invite === t.id) s.invite = null; s.nextInvite = s.day + 2; this.count('scenes'); for (const p of g.cast) { s.people[p].met = 1; this.befriend(p, p === t.who ? 40 : 14); } this.give(t.gift); const [x, y] = t.at; if (!this.block[at(x, y)]) { s.x = x; s.y = y; } this.face = Math.PI / 2; this.settle(); }
    return { story: t, first };
  }

  /* -------------------------------------------- the house */
  stube: Home | null = null;
  get cozy() { return cozyOf(this.s.home); }
  /** Who drops in this afternoon. */
  get guest(): PersonId | null { const g = this.s.daily.gast; return g === undefined || this.feast || this.hour < 14 || this.hour >= 20 ? null : PERSON_IDS[g]; }
  enter() {
    this.halt(); if (!this.s.stats.daheim) { this.s.stats.daheim = 1; this.s.bag['m-rundteppich'] = 1; this.s.bag['m-stuhl'] = 1; this.s.bag['m-farn'] = 1; }
    const r = (this.stube = new Home(this.s.home, !!this.s.built.haus2)); this.block = r.block;
    this.s.x = (r.exit % W) + 0.5; this.s.y = Math.floor(r.exit / W) - 0.45; this.face = -Math.PI / 2;
    if (this.cat) { this.cat = new Cat(this); const [x, y] = [this.s.x + 1, this.s.y - 0.3]; if (!this.block[at(x, y)]) { this.cat.x = x; this.cat.y = y; } }
    const g = this.people.find((p) => p.id === this.guest);
    if (g) { const free = [[5, 3], [3, 3], [5, 4], [3, 4], [2, 3], [6, 3], [4, 2], [1, 4]].map(([x, y]) => (HOME_Y + y) * W + HOME_X + x).find((t) => !this.block[t]) ?? r.exit - 2 * W; Object.assign(g, { x: (free % W) + 0.5, y: Math.floor(free / W) + 0.6, home: false, spot: 'besuch', way: [], moving: false, face: Math.PI / 2 }); }
  }
  private dwell() {
    const r = this.stube!, s = this.s, g = this.people.find((p) => p.id === this.guest);
    if (g) { g.t += 1 / 60; if (Math.hypot(g.x - s.x, g.y - s.y) < 2.4) g.face = Math.atan2(s.y - g.y, s.x - g.x); }
    if (at(s.x, s.y) === r.exit && s.y > Math.floor(r.exit / W) + 0.25) { s.y = Math.floor(r.exit / W) + 0.2; this.jobs = []; this.way = []; this.emit({ t: 'open', what: 'hinaus', id: '' }); }
  }
  private pieceTarget(t: number): Target | null { const p = this.stube!.piece(t, true); if (!p) return null; const f = furniture(p[0]); return f.use ? { kind: 'moebel', use: f.use, id: p[0], tile: p[1], x: (p[1] % W) + f.w / 2, y: Math.floor(p[1] / W) + f.d - 0.5 } : null; }
  private live(use: Use, x: number, y: number) {
    const s = this.s;
    if (use === 'bett' || use === 'herd' || use === 'fische') { this.emit({ t: 'open', what: 'moebel', id: use }); return; }
    const rest = (key: string, n: number) => { if (s.daily[key]) return; s.daily[key] = 1; s.energy = Math.min(this.maxEnergy, s.energy + n); };
    this.do('pick', 0.4, 0.5, () => { if (use === 'sitz') { rest('rast', 20); this.emit({ t: 'rast', x, y }); } else if (use === 'kamin') { rest('kamin', 30); this.emit({ t: 'warm', x, y }); } else this.emit({ t: use, x, y }); });
  }
  /** Any change to the furniture, with a word when it has become cosier. */
  private rearrange(f: () => void) { const before = cozyLevel(this.cozy); f(); this.stube?.build(); const now = cozyLevel(this.cozy), best = this.s.stats.cozy ?? 0; if (now > before && now > best) { this.s.stats.cozy = now; this.emit({ t: 'cozy', n: now, name: COZY_NAME[now] }); } }
  canPut(id: FurnitureId, t: number) { return !!this.stube && this.has(goodOf(id)) > 0 && this.stube.fits(id, t, at(this.s.x, this.s.y)); }
  putUp(id: FurnitureId, t: number) { if (!this.canPut(id, t) || !this.take(goodOf(id))) return false; this.rearrange(() => this.s.home.put.push([id, t])); return true; }
  /** Takes the piece on a tile back into the bag. */
  takeUp(t: number) { const p = this.stube?.piece(t); if (!p) return null; this.rearrange(() => this.s.home.put.splice(this.s.home.put.indexOf(p), 1)); const g = goodOf(p[0]); this.s.bag[g] = this.has(g) + 1; return p; }
  buyFurniture(id: FurnitureId) { const f = furniture(id); if (!f.cost || !this.pay(f.needs ?? {}, f.cost)) return false; this.gain(goodOf(id)); return true; }
  /** Wallpaper or floor: bought once, changed for free. */
  redecorate(kind: 'paper' | 'floor', id: PaperId | FloorId) {
    const h = this.s.home, cost = kind === 'paper' ? PAPERS[id as PaperId].cost : FLOORS[id as FloorId].cost;
    if (!h.own.includes(id)) { if (!this.pay({}, cost)) return false; h.own.push(id); }
    this.rearrange(() => { if (kind === 'paper') h.paper = id as PaperId; else h.floor = id as FloorId; });
    return true;
  }
  /** What a guest says, once a visit with a present. */
  private visit(id: PersonId): { say: string[]; gift?: Record<string, number> } {
    const s = this.s, fav = FAVOURITE[id], there = s.home.put.some((p) => p[0] === fav.id), key = `lieblingsstueck-${id}`;
    if (s.daily.besuch) return { say: [GUEST_TALK[(PERSON_IDS.indexOf(id) + s.day + s.daily.besuch++) % GUEST_TALK.length]] };
    s.daily.besuch = 1; this.count('guests'); const first = there && !s.stats[key];
    if (there) s.stats[key] = 1;
    const gift: Record<string, number> = first ? { kristall: 2, honig: 1 } : { [this.rng.pick(['zucker', 'mehl', 'honig', 'kompost'])]: 2 };
    this.give(gift); this.befriend(id, first ? 60 : there ? 26 : 16);
    return { say: [GUEST_TALK[s.day % GUEST_TALK.length], there ? fav.say : fav.hint], gift };
  }

  /* -------------------------------------------- the cat */
  private kruemel() {
    const c = this.cat, k = this.s.cat;
    if (!c || !k) return;
    if (!k.met) { k.met = 1; this.emit({ t: 'open', what: 'katze', id: '' }); }
    if (c.mood === 'buddelt' && !this.cave) { const [id, n] = c.found(); this.gain(id, n, c.x, c.y - 0.6); k.love = Math.min(100, k.love + 2); this.count('dug'); }
    if (!k.petted) { k.petted = 1; k.love = Math.min(100, k.love + 5); }
    this.emit({ t: 'schnurr', x: c.x, y: c.y });
  }

  /* -------------------------------------------- animals */
  pet(id: number) { return this.s.animals.find((a) => a.id === id); }
  private stroke_(id: number) { const r = this.herd.find((h) => h.id === id); this.cuddle(id, r?.x, r?.y); }
  /** Pats an animal and collects what it has to give. */
  cuddle(id: number, x = this.s.x, y = this.s.y) {
    const a = this.pet(id);
    if (!a) return;
    if (!a.petted) { a.petted = 1; a.love = Math.min(100, a.love + 6 + this.level('tiere')); this.practise('tiere', 5); this.count('petted'); }
    this.emit({ t: 'pet', id, x, y, kind: a.kind });
    if (a.ready) { const n = a.ready * (this.rng.chance(a.love / 220) ? 2 : 1); a.ready = 0; this.gain(animal(a.kind).gives, n, x, y - 0.8); this.practise('tiere', 4); }
  }
  adopt(kind: AnimalId) {
    const k = animal(kind);
    if (this.room(k.home) < 1 || this.s.money < k.cost) return null;
    this.s.money -= k.cost;
    const used = this.s.animals.map((a) => a.name), name = k.names.find((n) => !used.includes(n)) ?? `${k.names[0]} ${used.length}`;
    const a: Pet = { id: this.s.nextPet++, kind, name, love: 10, age: 0, ready: 0, due: k.every };
    this.s.animals.push(a); this.gather();
    return a;
  }
  /** Puts the herd on the pasture. */
  private gather() {
    this.herd = this.animalsOut() ? this.s.animals.map((a) => this.herd.find((h) => h.id === a.id) ?? { id: a.id, x: PASTURE.x0 + hash2(a.id, 1) * (PASTURE.x1 - PASTURE.x0), y: PASTURE.y0 + hash2(a.id, 2) * (PASTURE.y1 - PASTURE.y0), face: hash2(a.id, 3) * 6.28, moving: false, aim: null, wait: hash2(a.id, 4) * 4, t: hash2(a.id, 5) * 3 }) : [];
  }
  private roam(dt: number) {
    if ((this.herd.length > 0) !== (this.animalsOut() && this.s.animals.length > 0)) this.gather();
    for (const h of this.herd) {
      h.t += dt;
      const close = Math.hypot(h.x - this.s.x, h.y - this.s.y) < 1.4;
      if (h.aim && !close) {
        const dx = h.aim[0] - h.x, dy = h.aim[1] - h.y, l = Math.hypot(dx, dy), v = 1.05 * dt;
        if (l < v) { h.aim = null; h.moving = false; h.wait = 1.5 + Math.random() * 5; } else { h.x += (dx / l) * v; h.y += (dy / l) * v; h.face = Math.atan2(dy, dx); h.moving = true; }
      } else { h.moving = false; if (close) { h.aim = null; h.wait = Math.max(h.wait, 0.8); } if ((h.wait -= dt) < 0) h.aim = [PASTURE.x0 + Math.random() * (PASTURE.x1 - PASTURE.x0), PASTURE.y0 + Math.random() * (PASTURE.y1 - PASTURE.y0)]; }
    }
  }

  /* -------------------------------------------- neighbours */
  private spotOf(id: PersonId): string | null {
    const p = person(id), h = this.hour;
    if (this.guest === id) return null;
    if (this.feastOpen) return `fest${PERSON_IDS.indexOf(id) + 1}`;
    if (h >= p.bed) return null;
    let spot: string | null = null;
    for (const [from, s] of this.weather === 'regen' ? p.rain : p.day) if (h >= from) spot = s;
    return spot;
  }
  private door(id: PersonId): [number, number] { return SPOTS[({ wilma: 'laden', bruno: 'baeckerei', balduin: 'werkstatt', grabo: 'hoehle', gerlinde: 'gehege', ottilie: 'fischerhuette', eulalia: 'turm' } as const)[id]]; }
  /** Puts everybody where they belong, without walking. */
  settle() { for (const w of this.people) { const s = this.spotOf(w.id); w.spot = s ?? ''; w.home = !s; w.way = []; w.moving = false; [w.x, w.y] = s ? SPOTS[s] : this.door(w.id); w.face = Math.PI / 2; } }
  private walkPeople(dt: number) {
    for (const w of this.people) {
      w.t += dt;
      const want = this.spotOf(w.id) ?? '';
      if (want !== w.spot) {
        w.spot = want;
        const [x, y] = want ? SPOTS[want] : this.door(w.id);
        if (w.home && want) { w.home = false; [w.x, w.y] = this.door(w.id); }
        w.way = route(this.block, w.x, w.y, (t) => t === at(x, y)) ?? []; w.way.push([x, y]);
      }
      const close = Math.hypot(w.x - this.s.x, w.y - this.s.y) < 1.15;
      if (w.way.length && !close) {
        const [x, y] = w.way[0], dx = x - w.x, dy = y - w.y, l = Math.hypot(dx, dy), v = 2.1 * dt;
        if (l < v) { w.x = x; w.y = y; w.way.shift(); if (!w.way.length) { w.moving = false; w.face = Math.PI / 2; if (!w.spot) w.home = true; } } else { w.x += (dx / l) * v; w.y += (dy / l) * v; w.face = Math.atan2(dy, dx); w.moving = true; }
      } else { w.moving = false; if (close) w.face = Math.atan2(this.s.y - w.y, this.s.x - w.x); }
    }
  }
  private befriend(id: PersonId, n: number) { const b = this.s.people[id], before = this.hearts(id); b.p = Math.max(0, b.p + n); const now = this.hearts(id); if (now > before) this.emit({ t: 'heart', id, n: now }); }

  talk(id: PersonId): { say: string[]; scene?: number; gift?: Record<string, number>; recipe?: string } {
    const b = this.s.people[id], p = person(id);
    if (!b.met) { b.met = 1; b.day = this.s.day; this.befriend(id, 10); return { say: [p.hello] }; }
    if (b.day !== this.s.day) { b.day = this.s.day; this.befriend(id, 8); this.count('talks'); }
    if (b.seen < this.hearts(id)) {
      const c = p.scenes[b.seen]; b.seen++;
      this.give(c.gift); if (c.recipe) this.learn(c.recipe as MealId);
      return { say: c.say, scene: b.seen, gift: c.gift, recipe: c.recipe };
    }
    if (this.stube) return this.visit(id);
    if (this.feastOpen) return { say: [FEAST_TALK[(PERSON_IDS.indexOf(id) + this.s.day) % FEAST_TALK.length]] };
    const night = this.hour >= 20, h = this.hearts(id), ok = p.lines.map((l, i) => ({ l, i })).filter(({ l }) => (l.h ?? 0) <= h && (!l.s || l.s === this.season) && (!l.w || l.w === this.weather) && (!l.night || night) && (!l.wish || this.wished(l.wish as WishId)));
    const newer = ok.filter(({ i }) => !b.last.includes(i)), { l, i } = this.rng.weighted(newer.length ? newer : ok, ({ l }) => (l.h || l.s || l.w || l.night || l.wish ? 2.2 : 1));
    b.last = [...b.last, i].slice(-7);
    return { say: [l.t] };
  }
  learn(m: MealId) { if (!this.s.recipes.includes(m)) this.s.recipes.push(m); }
  canGift(id: PersonId) { return this.s.people[id].gift !== this.s.day; }
  taste(id: PersonId, item: string): 'love' | 'like' | 'meh' | 'hate' { const p = person(id), k = ITEMS[item].kind, is = (l: string[]) => l.includes(item) || l.includes(k); return p.loves.includes(item) ? 'love' : p.hates.includes(item) ? 'hate' : p.likes.includes(item) ? 'like' : is(p.hates) ? 'hate' : is(p.likes) || k === 'gericht' ? 'like' : 'meh'; }
  gift(id: PersonId, item: string) {
    if (!this.canGift(id) || !this.take(item)) return null;
    const t = this.taste(id, item);
    this.s.people[id].gift = this.s.day; this.count('gifts');
    this.s.stats[`kennt-${id}-${item}`] = 1;
    const party = this.birthday === id; if (party) this.count('birthdays');
    this.befriend(id, { love: 34, like: 18, meh: 7, hate: party ? 2 : -4 }[t] * (party ? 3 : 1));
    return { t, party, say: party ? [BIRTHDAY_THANKS[id], person(id)[t]] : [person(id)[t]] };
  }
  requestOf(id: PersonId) { return this.s.requests.find((r) => r.who === id); }
  deliver(id: PersonId) {
    const r = this.requestOf(id);
    if (!r || !this.take(r.item, r.n)) return null;
    this.s.requests.splice(this.s.requests.indexOf(r), 1);
    this.earn(r.pay); this.befriend(id, 28); this.count('requests');
    return r;
  }
  private newRequest() {
    const s = this.s, free = PERSON_IDS.filter((p) => s.people[p].met && !this.requestOf(p));
    if (!free.length || s.requests.length >= 3) return;
    const left = SEASON_DAYS - this.date, pool: [string, number][] = [];
    for (const c of CROP_IDS) if (crop(c).season === this.season && (left > crop(c).days + 1 || this.has(c))) pool.push([c, this.rng.int(2, crop(c).days > 5 ? 2 : 5)]);
    for (const f of this.biting(null)) if (!FISH_RARE(f)) pool.push([f, this.rng.int(1, 2)]);
    for (const [w, d] of Object.entries(WILD)) if ((d.seasons as readonly Season[]).includes(this.season) && !('rare' in d) && (d.where === 'wald' || this.wished('bruecke'))) pool.push([w, this.rng.int(2, 4)]);
    for (const a of new Set(s.animals.map((p) => animal(p.kind).gives))) pool.push([a, this.rng.int(1, 3)]);
    for (const [t, q] of Object.entries(s.trees)) if (q.age >= TREE_GROWN && FRUITS[FRUITS_OF(s.decor[t])].season === this.season && left > 1) pool.push([FRUITS_OF(s.decor[t]), this.rng.int(2, 4)]);
    pool.push(['holz', this.rng.int(8, 16)], ['stein', this.rng.int(6, 12)]);
    const [item, n] = this.rng.pick(pool), who = this.rng.pick(free);
    if (this.taste(who, item) === 'hate') return;
    s.requests.push({ who, item, n, pay: Math.round((ITEMS[item].sell * n * 1.6 + 25) / 5) * 5, until: s.day + 4, text: this.rng.int(0, person(who).ask.length - 1) });
  }

  /* -------------------------------------------- fishing */
  biting(where: 'fluss' | 'teich' | 'meer' | null): FishId[] {
    const night = this.hour >= 19 || this.hour < 6;
    return FISH_IDS.filter((id) => { const f: { where: readonly string[]; seasons?: readonly Season[]; night?: boolean; day?: boolean; rain?: boolean } = FISH[id]; return (where ? f.where.includes(where) && (!f.night || night) && (!f.day || !night) && (!f.rain || this.weather === 'regen') : f.where.some((w) => w !== 'meer' || this.wished('bruecke')) && !f.night && !f.rain) && (!f.seasons || f.seasons.includes(this.season)); });
  }
  private cast(x: number, y: number) {
    this.jobs = [];
    this.do('cast', 0.5, 0.6, () => {
      this.tire(3);
      const s = this.s, fx = Math.cos(this.face), fy = Math.sin(this.face); let bx = x, by = y;
      for (let d = 2.4; d > 0.8; d -= 0.3) if (this.fishable(at(s.x + fx * d, s.y + fy * d))) { bx = s.x + fx * d; by = s.y + fy * d; break; }
      const rod = s.tools.angel, fish = this.rng.weighted(this.biting(waterKind(bx, by)), (f) => ((FISH[f] as { rare?: number }).rare ?? 1) * (FISH_RARE(f) && rod === 2 ? 1.9 : 1));
      this.line = { phase: 'wait', t: this.rng.range(1.2, 4.2) * (1 - rod * 0.2), x: bx, y: by, fish, pull: null };
      this.emit({ t: 'cast', x: bx, y: by });
    });
  }
  /** Finger down while the line is out. */
  hook() {
    const l = this.line;
    if (!l) return;
    if (l.phase === 'wait') { this.line = null; this.emit({ t: 'reel' }); }
    else if (l.phase === 'bite') { l.phase = 'pull'; l.pull = new Catch(l.fish, FISH[l.fish].hard, 0.24 + this.s.tools.angel * 0.05 + this.level('angeln') * 0.008, this.rng); this.emit({ t: 'splash', x: l.x, y: l.y }); }
  }
  private fishing(dt: number, hold: boolean) {
    const l = this.line!; this.moving = false; l.t -= dt;
    if (l.phase === 'wait' && l.t <= 0) { l.phase = 'bite'; l.t = 1.5; this.emit({ t: 'bite', x: l.x, y: l.y }); }
    else if (l.phase === 'bite' && l.t <= 0) { l.phase = 'wait'; l.t = this.rng.range(1.2, 3); }
    else if (l.pull) {
      l.pull.step(dt, hold);
      if (l.pull.state === 'won') { this.line = null; this.practise('angeln', Math.round(8 + l.pull.hard * 22)); this.count('fished'); this.gain(l.fish); this.emit({ t: 'landed', id: l.fish }); }
      else if (l.pull.state === 'lost') { this.line = null; this.practise('angeln', 2); this.emit({ t: 'lost' }); }
    }
  }

  /* -------------------------------------------- home and machines */
  cook(m: MealId) { if (!this.s.recipes.includes(m) || !this.pay(meal(m).needs)) return false; this.gain(m); this.count('cooked'); return true; }
  load(id: MachineId, item: string) {
    const m = MACHINES[id], out = m.takes[item], n = Math.min(m.slots, this.has(item));
    if (!out || !n || this.s.machines[id] || !this.take(item, n)) return false;
    this.s.machines[id] = { out, n, at: this.now() + m.hours * HOUR };
    return true;
  }
  machineReady(id: MachineId) { const m = this.s.machines[id]; return !!m && m.at <= this.now(); }
  unload(id: MachineId) { const m = this.s.machines[id]; if (!m || m.at > this.now()) return false; this.s.machines[id] = null; this.gain(m.out, m.n); this.count(ITEMS[m.out].kind === 'glas' ? 'jars' : 'crafted', m.n); return true; }
  order(id: BuildId) { const b = build(id); if (this.s.built[id] || this.s.pending || (b.after && !this.s.built[b.after]) || !this.pay(b.needs, b.cost)) return false; this.s.pending = id; return true; }
  improve(id: ToolId) { const l = TOOLS[id].levels[this.s.tools[id] + 1]; if (!l || !this.pay(l.needs, l.cost)) return false; this.s.tools[id]++; return true; }

  /* -------------------------------------------- decor */
  canPlace(id: DecorId, t: number) {
    const x = t % W, y = Math.floor(t / W);
    if (!isYard(x, y) || this.block[t] || this.s.decor[t] || this.node(t) || (decor(id).solid && at(this.s.x, this.s.y) === t)) return false;
    if (y === 28 && x >= 7 && x <= 14) return false;
    return !this.isField(t) || (id === 'regner' && !this.s.plots[t]?.c);
  }
  place(id: DecorId, t: number) { if (!this.canPlace(id, t) || !this.take(id)) return false; this.s.decor[t] = id; if (decor(id).fruit) this.s.trees[t] = { age: this.s.potted[id]?.pop() ?? 0, n: 0 }; delete this.s.plots[t]; if (nodes.has(t)) this.s.gone[t] = 99999; this.refresh(); return true; }
  lift(t: number) { const d = this.s.decor[t]; if (!d) return null; delete this.s.decor[t]; const tree = this.s.trees[t]; if (tree) { if (tree.n) this.gain(FRUITS_OF(d), tree.n); (this.s.potted[d] ??= []).push(tree.age); delete this.s.trees[t]; } this.s.bag[d] = this.has(d) + 1; this.refresh(); return d; }

  /* -------------------------------------------- the great tree, well, mill, feast */
  contribute(id: WishId, need: string) {
    const w = wish(id), st = (this.s.wishes[id] ??= { given: {} }), n = Math.min(this.stock(need), w.needs[need] - (st.given[need] ?? 0));
    if (st.done || n <= 0) return 0;
    this.useUp(need, n); st.given[need] = (st.given[need] ?? 0) + n;
    return n;
  }
  wishFull(id: WishId) { const st = this.s.wishes[id]; return Object.entries(wish(id).needs).every(([k, n]) => (st?.given[k] ?? 0) >= n); }
  fulfil(id: WishId) { const st = this.s.wishes[id]; if (!st || st.done || !this.wishFull(id)) return false; st.done = 1; this.give(wish(id).gift, wish(id).money); this.refresh(); this.groundKey++; return true; }
  coin(): string | null {
    if (this.s.daily.brunnen || this.s.money < 1) return null;
    this.s.daily.brunnen = 1; this.s.money--;
    const r = this.rng.next();
    if (r < 0.12) { this.gain('kristall'); return 'Etwas glitzert am Grund: ein Kristall!'; }
    if (r < 0.3) { this.gain('kleeblatt'); return 'Ein Glücksklee treibt an die Oberfläche.'; }
    if (r < 0.5) { this.s.energy = this.maxEnergy; return 'Ein kühler Schluck, und du bist wieder hellwach!'; }
    if (r < 0.75) { const c = this.rng.pick(CROP_IDS.filter((i) => crop(i).season === this.season)); this.gain(`saat-${c}`, 3); return 'Eine kleine Samentüte schwimmt vorbei.'; }
    this.s.money += 60; return 'Plopp! Der Brunnen spuckt 60 Taler aus.';
  }
  flour() { if (this.s.daily.muehle) return false; this.s.daily.muehle = 1; this.gain('mehl', 4); return true; }
  judge(items: string[]) {
    const kinds = new Set(items.map((i) => ITEMS[i].kind)).size, worth = items.reduce((n, i) => n + Math.min(450, ITEMS[i].sell), 0), score = Math.round(worth * (0.75 + kinds * 0.25)), k = 1 + Math.floor(this.s.day / SEASON_DAYS) * 0.75;
    return { score, rank: (score >= 230 * k ? 3 : score >= 100 * k ? 2 : 1) as 1 | 2 | 3 };
  }
  celebrate(items: string[]) {
    const key = String(this.s.day);
    if (!this.feastOpen || this.s.feasts[key] || !items.length) return null;
    const need = new Map<string, number>(); for (const i of items) need.set(i, (need.get(i) ?? 0) + 1);
    for (const [i, n] of need) if (this.has(i) < n) return null;
    for (const [i, n] of need) this.take(i, n);
    const r = this.judge(items), f = FEASTS[this.season], gift: Record<string, number> = r.rank === 3 ? { [f.prize]: 1, kristall: 3 } : r.rank === 2 ? { [f.prize]: 1 } : { zucker: 3 }, money = [0, 60, 180, 400][r.rank];
    this.s.feasts[key] = r.rank; this.give(gift, money);
    for (const p of PERSON_IDS) this.befriend(p, 10 + r.rank * 6);
    return { ...r, gift, money };
  }

  /* -------------------------------------------- feast games */
  party: Party | null = null;
  /** How bright it is. The night games are always at night. */
  get light() { return this.party?.game.night ? 20.6 : this.hour; }
  /** Feast games that can be played: today's, and for fun every one Pip knows already. */
  games() { return SEASONS.filter((k) => this.s.party[k] !== undefined || (this.feastOpen && k === this.season)); }
  startParty(kind: Season) {
    if (!this.games().includes(kind)) return false;
    this.surface(); this.halt(); [this.s.x, this.s.y] = SQUARE; this.face = Math.PI / 2;
    if (this.cat) this.cat = new Cat(this);
    this.party = new Party(kind, this.block, SQUARE, this.rng, this.feastOpen && kind === this.season);
    return true;
  }
  private compete(dt: number, mx: number, my: number) {
    const p = this.party!, n = Math.ceil(p.ready); this.moving = false;
    if (p.ready <= 0) { if (Math.hypot(mx, my) > 0.12) { this.jobs = []; this.way = []; this.walk(mx, my, dt); } else if (this.jobs.length) this.follow(dt); }
    const sec = Math.ceil(p.left); this.cat?.step(dt);
    for (const c of p.step(dt, this.s.x, this.s.y)) this.emit({ t: 'fang', ...c, game: p.kind });
    if (Math.ceil(p.ready) !== n) this.emit({ t: 'zaehl', n: Math.max(0, Math.ceil(p.ready)) }); else if (sec <= 5 && Math.ceil(p.left) !== sec && !p.done) this.emit({ t: 'zaehl', n: 9 });
    if (p.done) this.emit({ t: 'open', what: 'party', id: p.kind });
  }
  /** Ends the round and hands out what it was worth. */
  prize() {
    const p = this.party!, s = this.s, rank = p.rank, best = s.party[p.kind] ?? 0, had = s.daily.spiel ?? 0, gift: Record<string, number> = {};
    // The table and the game are two things: a better round the same day only pays the difference.
    const money = p.real && rank > had ? PARTY_PAY[rank] - PARTY_PAY[had] : 0, first = rank === 3 && !(best >= PARTIES[p.kind].goals[2]);
    if (first) { this.count('pokale'); gift.pokal = 1; gift.kristall = 2; }
    if (p.real) { if (!had) for (const i of PERSON_IDS) this.befriend(i, 8); s.daily.spiel = Math.max(had, rank); }
    s.party[p.kind] = Math.max(best, p.score); this.count('rounds'); this.give(gift, money); this.halt(); this.party = null;
    return { kind: p.kind, score: p.score, rank, best, record: p.score > best && best > 0, gift, money, real: p.real };
  }

  goal() { return GOALS.find((g) => !this.s.goals[g.id]) ?? null; }
  /** Books finished goals, in any order. Returns the ones that are new. */
  checkGoals() { const out = GOALS.filter((g) => !this.s.goals[g.id] && g.read(this) >= g.n); for (const g of out) { this.s.goals[g.id] = 1; this.give(g.gift, g.money); } return out; }

  /* -------------------------------------------- night */
  private spawnWild() {
    const s = this.s, put = (list: number[], where: 'wald' | 'strand', n: number, most: number) => {
      const kinds = (Object.keys(WILD) as WildId[]).filter((k) => WILD[k].where === where && (WILD[k].seasons as readonly Season[]).includes(this.season));
      let there = Object.values(s.wild).filter((k) => WILD[k].where === where).length;
      for (let i = 0; i < n && there < most; i++) { const t = this.rng.pick(list); if (s.wild[t] || this.block[t]) continue; s.wild[t] = this.rng.weighted(kinds, (k) => (WILD[k] as { rare?: number }).rare ?? 1); there++; }
    };
    put(wildSpots.wald, 'wald', 6, 16); put(wildSpots.strand, 'strand', 4, 9);
  }
  private nextWeather(day: number): Weather {
    const se = seasonOf(day), r = this.rng.next(), d = (day % SEASON_DAYS) + 1;
    if (d === FEAST_DAY) return se === 'winter' ? 'schnee' : 'sonne';
    if (se === 'winter') return r < 0.5 ? 'schnee' : r < 0.85 ? 'sonne' : 'wind';
    const [rain, wind] = se === 'fruehling' ? [0.28, 0.12] : se === 'sommer' ? [0.22, 0.06] : [0.28, 0.27];
    return r < rain ? 'regen' : r < rain + wind ? 'wind' : 'sonne';
  }

  /** Night falls: everything grows, sells, rests. Fills `report` and starts the next day at six. */
  sleep(tired = false): Report {
    this.surface();
    const s = this.s, before = this.season, rep: Report = { day: s.day + 1, sold: [], money: 0, notes: [], tired };
    for (const [id, n] of Object.entries(s.bin)) { const m = this.price(id) * n; rep.sold.push([id, n, m]); rep.money += m; this.count('sold', n); }
    s.bin = {}; this.earn(rep.money);
    for (const p of Object.values(s.plots)) if (p.c && p.wet && !this.ripe(p)) p.g = (p.g ?? 0) + 1;
    for (const c of this.merge()) rep.notes.push(`Auf dem Feld ist etwas Riesiges gewachsen: ${ITEMS[c].name} in Übergröße!`);
    const outside = before !== 'winter' && this.weather !== 'regen';
    let hungry = 0;
    for (const a of s.animals) {
      const k = animal(a.kind), fed = outside || this.take('heu');
      if (!fed) hungry++;
      a.love = clamp(a.love + (fed ? (a.petted ? 0 : -1) : -6), 0, 100); delete a.petted; a.age++;
      if (fed && a.age >= GROWN && --a.due <= 0) { a.due = k.every; a.ready = Math.min(2, a.ready + 1); if (a.age === GROWN) rep.notes.push(`${a.name} ist jetzt ausgewachsen.`); }
    }
    if (hungry) rep.notes.push(`${hungry === 1 ? 'Ein Tier hat' : `${hungry} Tiere haben`} kein Heu bekommen.`);
    if (s.animals.length > 1) s.bag.kompost = this.has('kompost') + Math.floor(s.animals.length / 2);
    s.day++; s.minute = DAWN; s.daily = {};
    s.energy = tired ? Math.round(this.maxEnergy * 0.7) : this.maxEnergy;
    s.sky.shift(); while (s.sky.length < 8) s.sky.push(this.nextWeather(s.day + s.sky.length));
    for (const [t, q] of Object.entries(s.trees)) { q.age++; if (q.age === TREE_GROWN) rep.notes.push(`Dein ${ITEMS[s.decor[t]].name} ist jetzt groß.`); if (q.age >= TREE_GROWN && FRUITS[decor(s.decor[t]).fruit!].season === this.season) q.n = Math.min(6, q.n + 2); }
    if (s.cat) delete s.cat.petted;
    else if (s.day >= 2) { s.cat = { love: 0 }; this.cat = new Cat(this); rep.notes.push('Vor der Tür sitzt eine kleine Katze und tut so, als hätte sie schon immer hier gewohnt.'); }
    if (this.season !== before) {
      rep.season = this.season; let saved = 0;
      for (const [t, p] of Object.entries(s.plots)) if (p.c && !this.inSeason(p.c, +t)) { if (this.ripe(p)) { s.bag[p.c] = this.has(p.c) + 1; s.album[p.c] = (s.album[p.c] ?? 0) + 1; saved++; } delete p.c; delete p.g; delete p.f; }
      for (const [t, c] of Object.entries(s.giants)) if (!this.inSeason(c, +t)) { delete s.giants[t]; s.bag[c] = this.has(c) + 15; s.album[c] = (s.album[c] ?? 0) + 15; saved += 9; }
      if (saved) rep.notes.push(`Die Nachbarn haben ${saved} reife Pflanzen für dich gerettet.`);
      for (const [t, w] of Object.entries(s.wild)) if (!(WILD[w].seasons as readonly Season[]).includes(this.season)) delete s.wild[t];
      this.groundKey++;
    }
    for (const [t, p] of Object.entries(s.plots)) if (this.weather === 'regen' && fieldAt[+t] !== 4) p.wet = 1; else delete p.wet;
    for (const [t, d] of Object.entries(s.decor)) if (d === 'regner') for (const y of [-W, 0, W]) for (const x of [-1, 0, 1]) { const p = s.plots[+t + y + x]; if (p) p.wet = 1; }
    for (const [t, d] of Object.entries(s.gone)) if (d <= s.day) delete s.gone[t];
    if (s.pending) { s.built[s.pending] = 1; rep.built = s.pending; s.pending = null; this.groundKey++; }
    if (s.built.bienenstock && this.season !== 'winter' && s.day % 2 === 0) s.daily.honig = 1;
    for (const r of [...s.requests]) if (r.until < s.day) s.requests.splice(s.requests.indexOf(r), 1);
    if (s.day > 1 && this.rng.chance(0.7)) this.newRequest();
    if (cozyLevel(this.cozy) && !this.feast && this.rng.chance(0.3 + cozyLevel(this.cozy) * 0.08)) { const met = PERSON_IDS.filter((p) => s.people[p].met); if (met.length) { const g = this.rng.pick(met); s.daily.gast = PERSON_IDS.indexOf(g); rep.notes.push(`${person(g).name} kommt heute Nachmittag zu Besuch. Zwischen 14 und 20 Uhr.`); } }
    this.refresh(); this.spawnWild();
    [s.x, s.y] = START; this.face = Math.PI / 2; this.jobs = []; this.way = []; this.act = null; this.line = null; this.hits.clear();
    this.herd = []; this.settle(); this.gather(); this.hurry = false; if (this.cat) this.cat = new Cat(this);
    if (this.date === SEASON_DAYS) rep.notes.push(`Letzter Tag im ${this.seasonWord}. Ernte noch, was reif ist!`);
    if (this.date === FEAST_DAY - 1) rep.notes.push(`Morgen ist ${FEASTS[this.season].name}. Heb drei schöne Sachen auf.`);
    if (this.feast) rep.notes.push(`Heute ist ${FEASTS[this.season].name}! Ab 10 Uhr auf dem Dorfplatz.`);
    const born = this.birthday, soon = PERSON_IDS.find((p) => BIRTHDAY[p][0] === this.season && BIRTHDAY[p][1] === this.date + 1);
    if (born && s.people[born].met) rep.notes.push(`Heute hat ${person(born).name} Geburtstag! Ein Geschenk zählt heute dreifach.`);
    if (soon && s.people[soon].met) rep.notes.push(`Morgen hat ${person(soon).name} Geburtstag.`);
    rep.invite = this.invites() ?? undefined;
    this.count('days');
    return (this.report = rep);
  }
  private get seasonWord() { return { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' }[this.season]; }
  takeHoney() { if (!this.s.daily.honig) return false; delete this.s.daily.honig; this.gain('honig', 2); return true; }
}

/** Where Otto and his boat stay. */
export const OTTO: [number, number] = [53.4, 56];
const HOME_X = HOME.x, HOME_Y = HOME.y;
/** In front of the mine. */
const GATE: [number, number] = [58.5, 18.6];
/** Days until a young animal gives something. */
export const GROWN = 2;
const FISH_RARE = (f: FishId) => 'rare' in FISH[f];
/** How far a building reaches above its front edge, in tiles, for taps. */
/** Where the feast games begin. */
const SQUARE: [number, number] = [55, 37.4];
const TALL: Record<string, number> = { haus: 4.4, laden: 4, baeckerei: 4, werkstatt: 3.6, gehege: 4, hoehle: 3, fischerhuette: 3.4, turm: 6, baum: 6.4, muehle: 6, stollen: 3, huehnerstall: 3, stall: 3.6 };
/** Which goods give Pip an idea for the kitchen. */
const IDEAS: Record<string, MealId[]> = {};
for (const id of Object.keys(MEALS) as MealId[]) { const i = meal(id).idea; if (i) (IDEAS[i] ??= []).push(id); }
const FRUITS_OF = (d: DecorId) => decor(d).fruit!;
const FEAST_TALK = ['Ist das schön heute! Hast du schon etwas auf die Tafel gelegt?', 'Ich habe drei Stück Kuchen gegessen. Es ist erst Vormittag.', 'Tanzt du nachher mit? Ich trete dir auch nur ganz leicht auf den Schwanz.', 'So viele Lichter. So viele Leute. So viel Kuchen.', 'Auf dich, Pip! Ohne deinen Hof wäre die Tafel halb so lang.', 'Psst. Die Jury mag es bunt gemischt. Von mir hast du das nicht.', 'Solche Tage müsste man einwecken können.'];
export { ANIMALS, BUILDS, CROPS, DECOR, MEALS, PEOPLE, WISHES };
