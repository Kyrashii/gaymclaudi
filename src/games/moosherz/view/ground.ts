import { clamp, hash2 } from '@kit/math';
import type { Renderer } from '@kit';
import { T, type Area, type Theme } from '../sim/area';
import { regionAt } from '../data/valley';

/** Paints terrain pixel by pixel in chunks, only where the camera looks. Tiles in, soft edges out. */
const SIDE = 128, UP = 16, DOWN = 34, WIDE = 16, W = SIDE + WIDE * 2, H = SIDE + UP + DOWN;
const enum C { Void, Wall, Woods, Grass, Path, Sand, Snow, Forest, Water, Shallow, Pit, Bridge, Ice, Belt, Rug }
const CODE: Record<string, C> = { ' ': C.Void, '#': C.Wall, W: C.Woods, '.': C.Grass, ':': C.Path, s: C.Sand, _: C.Snow, f: C.Forest, '~': C.Water, w: C.Shallow, O: C.Pit, '=': C.Bridge, e: C.Ice, '^': C.Belt, v: C.Belt, '<': C.Belt, '>': C.Belt, '{': C.Pit, '}': C.Pit, A: C.Pit, V: C.Pit };
/** What lies above what: a higher neighbour throws a small shadow. */
const RANK = [9, 9, 6, 5, 3, 4, 5, 5, 0, 2, 0, 7, 3, 3, 3];
const FACE = 15;

/* smooth noise from tables, because it is asked for a million times */
const N = 256;
function noise(cell: number, seed: number) {
  const out = new Float32Array(N * N), n = N / cell;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell), f = (v: number) => v * v * (3 - 2 * v), u = f((x % cell) / cell), v = f((y % cell) / cell), h = (i: number, j: number) => hash2((gx + i) % n, (gy + j) % n, seed);
    out[y * N + x] = (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
  }
  return out;
}
/** Broken stone: distance to the closest crack, plus a tone per plate behind the comma. */
function plates(cell: number, seed: number) {
  const out = new Float32Array(N * N), n = N / cell;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 99, b = 99, tone = 0; const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + n) % n, cy = (gy + j + n) % n, d = Math.hypot((gx + i + 0.15 + hash2(cx, cy, seed) * 0.7) * cell - x, ((gy + j + 0.15 + hash2(cx, cy, seed + 1) * 0.7) * cell - y) * 1.3); if (d < a) { b = a; a = d; tone = hash2(cx, cy, seed + 2); } else if (d < b) b = d; }
    out[y * N + x] = Math.floor(b - a) + tone * 0.99;
  }
  return out;
}
let tables: Record<'big' | 'mid' | 'fine' | 'wx' | 'wy' | 'plate', Float32Array> | null = null;
const at = (t: Float32Array, x: number, y: number) => t[(y & 255) * N + (x & 255)];

const hex = (s: string) => s.trim().split(/\s+/).map((c) => parseInt(c, 16));
interface Land { grass: number[]; path: number[]; sand: number[]; snow: number[]; forest: number[]; rock: number[]; top: number[]; water: number[]; bank: number[] }
const MEADOW: Land = {
  grass: hex('5aa04b 69b152 7cc25a 93d267 b6e47c'), path: hex('b98a5c cda06d dcb581 ebcb9a'), sand: hex('d9b173 e6c486 f1d69b f9e6b5'), snow: hex('c3d4ee d9e6f7 ecf4fd ffffff'), forest: hex('3c7a4b 478a50 55995a 6bab61 86bd6a'),
  rock: hex('5c4a5e 76606c 927a7c b09a90'), top: hex('4b8a4b 5a9a50 6aaa56 7cba5e'), water: hex('3f7fc4 4b92d2 5ca8df 86cbee d4f3fb'), bank: hex('6a4a4c 8a6654'),
};
const LANDS: Record<string, Partial<Land>> = {
  Schneegipfel: { rock: hex('55618e 6f7fab 8d9fc6 b4c5e2'), top: hex('cddcf1 dfe9f8 eef5fd ffffff'), bank: hex('6f7fab 8d9fc6'), path: hex('a9b6d2 bccae2 cfdbee e0e9f6'), grass: hex('a3c4c8 b5d3d3 c8e2de dcefe8 f0faf5') },
  'Dünen': { rock: hex('8a5648 a87257 c79068 e2b382'), top: hex('d2a565 dfb574 eac586 f3d59b'), grass: hex('8fae4f a2bd59 b7cb66 cbd97a dfe796'), bank: hex('a87257 c79068') },
  Buddelhügel: { grass: hex('7f9c45 93ad4e a7bd59 bbcb68 d3dc86'), rock: hex('5f4438 7c5a45 997358 b89070'), top: hex('7c8a42 8c9a4a 9ba954 adb961') },
  Flüsterwald: { rock: hex('3d4550 535c62 6d7672 8b9384') },
  Spiegelsee: { grass: hex('4fa274 5fb37d 74c386 90d393 b5e6a6'), water: hex('3a8fb8 47a4c6 5bbad2 8bdbe2 dbf8f3') },
};
interface Room { floor: number[]; wall: number[]; top: number[]; alt: number[]; void: number; kind: 'earth' | 'flags' | 'planks'; face: 'rock' | 'brick' | 'plaster' | 'ice'; water: number[]; pit: number[] }
const ROOMS: Record<Exclude<Theme, 'welt'>, Room> = {
  wurzel: { floor: hex('7a5a45 8a6850 9a775b ab8867'), alt: hex('5d8a4a 6e9b52'), wall: hex('46313a 5f4240 7a5648 97705a'), top: hex('3a2a34 48343a'), void: 0x1c141f, kind: 'earth', face: 'rock', water: hex('3a7a8a 46909a 57a6a8 86ccc0 d0f2e0'), pit: hex('2a1c26 1c1320') },
  muehle: { floor: hex('5f8a90 6c999c 7ba8a8 8fb9b6'), alt: hex('a87b52 bd9060'), wall: hex('35566a 45707f 588a94 78a8aa'), top: hex('2a4256 35516a'), void: 0x14202e, kind: 'flags', face: 'brick', water: hex('2f78a8 3a8dba 4ba4cb 7fcbe0 d5f5f7'), pit: hex('1c2c3e 131d2b') },
  frost: { floor: hex('9db8dc b0c9e8 c4d9f1 d9e8f8'), alt: hex('8fa9d4 a3bbe0'), wall: hex('4a62a0 6482bd 86a7d9 b7d4f2'), top: hex('5a74b0 6d8ac4'), void: 0x171d3c, kind: 'flags', face: 'ice', water: hex('3f6fb8 4b84c8 5f9cd8 90c4ec e0f5fd'), pit: hex('28346a 1a2148') },
  dorn: { floor: hex('5d4668 6b5277 7a5f86 8b6f96'), alt: hex('8a4560 a0526c'), wall: hex('3b2350 532f66 6f3f78 92548a'), top: hex('2c1c40 3a254f'), void: 0x160e24, kind: 'flags', face: 'brick', water: hex('5a3a90 6b48a4 8059b8 a981d4 e4ccf5'), pit: hex('241536 170c24') },
  haus: { floor: hex('b5794a c58856 d29864 dfaa76'), alt: hex('a56b42 b5794a'), wall: hex('b99a7c e3cba6 f0dfbf faf0d8'), top: hex('6b4438 7d5242'), void: 0x241a2c, kind: 'planks', face: 'plaster', water: hex('3f7fc4 4b92d2 5ca8df 86cbee d4f3fb'), pit: hex('2a1c26 1c1320') },
  traum: { floor: hex('54509c 625eae 726cc0 8a82d2'), alt: hex('8a82d2 a79ae0'), wall: hex('a77cc8 cf9ade efbfe8 ffe6f6'), top: hex('f3cdee fbe0f5'), void: 0x1b1842, kind: 'earth', face: 'rock', water: hex('5a3a90 6b48a4 8059b8 a981d4 e4ccf5'), pit: hex('2a2560 1b1842') },
  wolke: { floor: hex('b9b8ea cccdf4 dadffa eaf0ff'), alt: hex('e8bfe2 f4d2ea'), wall: hex('8088d4 a6b0ec d2dcfd ffffff'), top: hex('f1f4ff ffffff'), void: 0x7fc4ee, kind: 'earth', face: 'rock', water: hex('5aa8e0 6fb8ea 8ccbf2 b8e2fa ffffff'), pit: hex('6cb8ea 8fcdf4') },
  hoehle: { floor: hex('6c6070 7a6d7a 887a84 988a90'), alt: hex('7f7078 8d7d82'), wall: hex('3a3448 504860 6a6076 8a7f90'), top: hex('302a3e 3c354a'), void: 0x17131f, kind: 'earth', face: 'rock', water: hex('35709a 4286ac 529dbe 82c4d6 d4f2f5'), pit: hex('231d2e 17121f') },
};
const RUG = hex('a83c52 c94f60 e0697a f3c46a'), PLANK = hex('7a4f38 96653f b17f4f c99862'), ICE = hex('a9d3ee bfe2f5 d5effa f4fcff'), BELT = hex('4a4658 5b566a 6e687e');

/* Small things lying around, drawn by hand. Letters pick from the ink list of the theme. */
const STAMPS: Record<string, { ink: Record<string, number>; floor: string[]; edge: string[]; face: string[] }> = {
  wurzel: { ink: { o: 0x3a2430, a: 0xd9485a, b: 0xff8f8a, c: 0xf5e6c8, d: 0x4c7a40, e: 0x86b45c, f: 0x5b3f35, g: 0x9a7350, w: 0xfff3d6 },
    floor: ['.e.e./e.d.e/.eded/..d..', '.ff../fggf./fgggf/.fff.', 'e...e/.e.e./.ded.'],
    edge: ['...ooo..../..obbao.../.obwaaao../.oaaawao../..oocooo../...oco.oo./...ocoobao/.ooocoowao/...ooo.oco', '..oo...../.obao..oo/.oaaoobao/..oco.oco/..oco.oco/..eoe.eoe', '.oooo...../ogggfo..../offggfooo./.oofgggffo/...ooffffo/.....oooo.', 'e...e..e./.e.e.e.e./.dedeede./..dde.dd./...d..d..'],
    face: ['..e...e./.de..de./.d.e.d../..de..../..d.....', '..oooo../.obbao../obwaaao./oocccoo.', '.f...f./.g..g../.f..f../..f..g./.....f.'] },
  muehle: { ink: { o: 0x233848, a: 0xc98a4a, b: 0xf0c070, c: 0x8a5f3c, d: 0x3f8a6a, e: 0x7cc490, g: 0x8fc4d0, w: 0xeafcff },
    floor: ['..ggg../.gwwgg./ggwgggg/.ggggg.', '.ob/ab./ba.', 'e.e/ded/.d.'],
    edge: ['...oo.oo.../..obboabo../.oobaaaboo./obaaoooaabo/.oaoc.coao./.oaoc.coao./obaaoooaaco/.oobaaacoo./..oacoaco../...oo.oo...', '.oooooooo./obbabbabbo/oaaaaaaaao/occcccccco/.oooooooo./..oabbao../..oaaaao../...oooo...', 'e..e...e./.e.e.e.e./.dede.de./..ddeedd./...dddd..', '..gggg.../.gwwwggg./ggwggggwg/.gggggggg/...gggg..'],
    face: ['...oo.../.oboobo./oobaaboo/.oaooao./.oaooco./ooaccaoo/.oaooco./...oo...', '.oo./oabo/oaco/.oo./.oo./oabo/oaco/.oo.', 'e.e.e/e.d.e/.dd../..d..'] },
  frost: { ink: { o: 0x4e74bd, a: 0x86b8ee, b: 0xbfe2ff, c: 0xffffff, d: 0x6c98dc, e: 0xeaf5ff, f: 0xa9c4ea },
    floor: ['..c../c.c.c/.ccc./c.c.c/..c..', '.eeee./eeeeee/.ffff.', 'o..../.o.../.oo.o/...o.'],
    edge: ['....oo..../...obao.../...obao.o./.o.obdooco/oboocdobao/obaobdobdo/oadobdoado/.ooooooooo', '..oo..../.ocbo.../.obao.o./.obdoobo/.obdobao/oobdoado/.ooooooo', '...eeee.../.eeceeeee./eeeeeeeeee/eefeeeefee/.ffffffff.', '...oo.../..oeeo../..oeeo../.oeeeeo./oeeeeeeo/oeeeeefo/.offffo./..oooo..'],
    face: ['obobob/obobob/.o.ob./...o..', 'cbcbc/obobo/.o.b./...o.', '..c../.cbc./cbobc/.cbc./..c..'] },
  dorn: { ink: { o: 0x2a1838, a: 0xc84f74, b: 0xf490ac, c: 0xffd6e0, d: 0x5a7a52, e: 0x86a870, g: 0x8a7a9c, w: 0xc9b8d6 },
    floor: ['.b../bab./.b.b/..b.', 'o...o/.o.o./..oo./....o', 'bb./.a.'],
    edge: ['..oooo.../.obbaao../obbcaaao./obcaacao./.oaacao../..oooo.oo/...dooeo./.edd..o../...d.....', 'ooo....../.oado..../..oaao.o./oo.oaaoo./.oaaoaao./..ooaao../....oo...', '.b...b../bcb.bcb./.b.d.b../.d.d.d../..ddd.../...d....'],
    face: ['.gg./g..g/.gg./.ww./w..w/.ww./.gg./g..g/.gg.', 'w..w..w/.w.w.w./..www../ww.w.ww/..www../.w.w.w./w..w..w', 'e...e../.d.d.../..d.b../.d.bcb./..d.b..'] },
  hoehle: { ink: { o: 0x322a40, a: 0x59b8c8, b: 0x9ae8ec, c: 0xf0fffc, d: 0xb8a8a0, e: 0x7f9a6a, f: 0x5a4e62, g: 0x9a8e9c, w: 0xd4c8cc },
    floor: ['.ooo./ogwgo/offfo/.ooo.', 'g..g/.g../...g', 'e.e/.../e..'],
    edge: ['...oooo.../..obbabo../.obcaaabo./.oaaacaao./..ooddoo../...oddo.oo/...oddooba/..ooooooda', '....o..../.o.obo.../obooabo../obaoabooo/oaaoacoao/.oooooooo', '..ooo..../.ogwgoo../oggggfgo./offgffffo/.ooooooo.'],
    face: ['...o./..obo/.obao/.oaao/..oo.', 'e.e.e./.ede.e/..e.e./....e.'] },
  wolke: { ink: { a: 0xffd76e, b: 0xfff3b8, c: 0xffffff, d: 0xaab8ec, e: 0xc6d2f8, p: 0xffb4d4, r: 0xff8fa8, o: 0xffb45c, g: 0x9be08a, u: 0x7cc4f4 },
    floor: ['..a../.aba./..a..', '.ee.../eeeee./.eeeeee', '.pp./pppp/.pp.', 'd.d./.d.d'],
    edge: ['..rrrrr../.rooooor./roogggoor/rogguuggo/oguucuugo/ccc...ccc/cccc.cccc', '...cc..../.cccccc../ccccccccc/deeddeeed/.ddd.ddd.', '.....c./...ccd/..ccd./.ccd../.cd.../d.....', '..a..../.aba.../aabaa../.aaa.a./.a.a.../....a..'],
    face: ['.pp.pp./ppppppp/.ppppp./..ppp../...p...', '..a../.aba./aabaa/.a.a.', '.dd../ddddd'] },
  traum: { ink: { a: 0xffe27a, b: 0xfff6c8, c: 0xffffff, e: 0xf3b8e4, g: 0x9c94e4, w: 0xffffff },
    floor: ['...a.../...b.../..aba../abbcbba/..aba../...b.../...a...', '..a../.aba./..a..', '..gg.g.../.gggggg../ggggggggg', 'b'],
    edge: ['..aaa./.aba../aba.../aba.../abba.a/.abba./..aa..', '...ee..../..eccee../.ecceeee./eeeeeeeee/.gggggggg'],
    face: ['..a../.aba./..a..'] },
};
interface Stamp { w: number; h: number; dots: (number | null)[] }
const stamps = new Map<string, Record<'floor' | 'edge' | 'face', Stamp[]>>();
function stampsOf(theme: string) {
  const s = STAMPS[theme]; if (!s) return null;
  let out = stamps.get(theme); if (out) return out;
  const cut = (list: string[]) => list.map((t) => { const rows = t.split('/'), w = Math.max(...rows.map((r) => r.length)); return { w, h: rows.length, dots: rows.flatMap((r) => [...r.padEnd(w, '.')].map((c) => s.ink[c] ?? null)) }; });
  stamps.set(theme, (out = { floor: cut(s.floor), edge: cut(s.edge), face: cut(s.face) }));
  return out;
}

/** Colours of a place that lost its heart: paler and colder. */
const fade = (c: number, life: number) => {
  if (life >= 1) return c;
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255, l = r * 0.3 + g * 0.55 + b * 0.15, k = 0.6 + 0.4 * life, m = (v: number, t: number) => Math.round(clamp((v * k + l * t * (1 - k)) / 255) * 255);
  return (m(r, 0.95) << 16) | (m(g, 0.93) << 8) | m(b, 1.08);
};

export class Ground {
  private chunks = new Map<string, { used: number }>();
  private frame = 0;
  private code: Uint8Array;
  private lands: Land[] = [];
  private names: string[] = [];
  /** Region of every tile, as an index into `names`. */
  private regions: Uint8Array;
  private grid = new Uint8Array(W * H);
  private below = new Uint8Array(W * H);

  /** `life` says how much colour a region has, 0..1. */
  constructor(private r: Renderer, readonly area: Area, private life: (region: string) => number) {
    tables ??= { big: noise(64, 1), mid: noise(16, 2), fine: noise(4, 3), wx: noise(8, 4), wy: noise(8, 5), plate: plates(32, 6) };
    this.code = new Uint8Array(area.w * area.h); this.regions = new Uint8Array(area.w * area.h);
    if (area.id === 'welt') for (let y = 0; y < area.h; y++) for (let x = 0; x < area.w; x++) { const n = regionAt(x, y); let i = this.names.indexOf(n); if (i < 0) i = this.names.push(n) - 1; this.regions[y * area.w + x] = i; }
    this.read(0, 0, area.w - 1, area.h - 1);
  }
  private read(x0: number, y0: number, x1: number, y1: number) {
    const { area: a } = this;
    for (let y = Math.max(0, y0); y <= Math.min(a.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(a.w - 1, x1); x++) this.code[y * a.w + x] = CODE[a.g(x, y)] ?? C.Grass;
    for (const t of a.things) if (t.s.k === 'deco' && t.s.look === 'teppich') this.code[t.ty * a.w + t.tx] = C.Rug;
  }
  /** After bridges appear or colour returns. */
  refresh() { this.read(0, 0, this.area.w - 1, this.area.h - 1); this.lands = []; this.drop(); }
  private drop() { for (const k of this.chunks.keys()) this.r.dropImage(k); this.chunks.clear(); }
  destroy() { this.drop(); }

  draw(camX: number, camY: number, w: number, h: number) {
    this.frame++;
    const { area: a, r } = this, x0 = Math.floor(camX / SIDE), y0 = Math.floor(camY / SIDE), x1 = Math.floor((camX + w) / SIDE), y1 = Math.floor((camY + h) / SIDE);
    let spare = 1;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (x < 0 || y < 0 || x * SIDE >= a.w * T || y * SIDE >= a.h * T) continue;
      const seen = x >= x0 && x <= x1 && y >= y0 && y <= y1, key = `g${x},${y}`;
      let c = this.chunks.get(key);
      if (!c) { if (!seen && spare-- <= 0) continue; this.paint(x, y, key); this.chunks.set(key, (c = { used: 0 })); }
      c.used = this.frame;
      if (seen) r.image(key, 0, 0, SIDE, SIDE, x * SIDE, y * SIDE);
    }
    if (this.chunks.size > 70) for (const [k, c] of this.chunks) if (this.frame - c.used > 240) { r.dropImage(k); this.chunks.delete(k); }
  }

  /** Regions run into each other along a ragged line. */
  private land(px: number, py: number): Land {
    const { area: a } = this, i = this.regions[clamp(py >> 4, 0, a.h - 1) * a.w + clamp(px >> 4, 0, a.w - 1)];
    return (this.lands[i] ??= this.palette(this.names[i]));
  }
  private palette(name: string): Land { const life = this.life(name), l = { ...MEADOW, ...LANDS[name] }; for (const k of Object.keys(l) as (keyof Land)[]) l[k] = l[k].map((c) => fade(c, life)); return l; }
  private raw(px: number, py: number): C { const { area: a } = this, x = Math.floor(px / T), y = Math.floor(py / T); return x < 0 || y < 0 || x >= a.w || y >= a.h ? C.Void : this.code[y * a.w + x]; }

  /** What lies on the floor of a room, most of it along the walls and under nobody's feet. */
  private litter(X: number, Y: number, tx: number, ty: number, theme: string): number | null {
    const set = stampsOf(theme); if (!set || this.area.at(tx, ty)) return null;
    const solid = (x: number, y: number) => { const c = this.raw(x * T, y * T); return c === C.Wall || c === C.Void; }, open = (x: number, y: number) => { const c = this.raw(x * T, y * T); return c === C.Grass || c === C.Path; };
    if (!open(tx, ty)) return null;
    const edge = solid(tx - 1, ty) || solid(tx + 1, ty) || solid(tx, ty - 1) || solid(tx, ty + 1), h = hash2(tx, ty, 61);
    if (h > (edge ? 0.42 : 0.15)) return null;
    const list = edge && h > 0.1 ? set.edge : set.floor, s = list[Math.floor(hash2(tx, ty, 62) * list.length)], x = (X & 15) - 2 - Math.floor(hash2(tx, ty, 63) * (13 - s.w)), y = (Y & 15) - 3 - Math.floor(hash2(tx, ty, 64) * (12 - s.h));
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return null;
    return s.dots[y * s.w + (hash2(tx, ty, 65) > 0.5 ? s.w - 1 - x : x)];
  }
  /** What hangs on the face of a wall, `k` pixels above the floor at row `foot`. */
  private hung(X: number, k: number, tx: number, foot: number, theme: string): number | null {
    const set = stampsOf(theme), ty = foot >> 4; if (!set || hash2(tx, ty, 71) > 0.3) return null;
    const s = set.face[Math.floor(hash2(tx, ty, 72) * set.face.length)], x = (X & 15) - 2 - Math.floor(hash2(tx, ty, 73) * (13 - s.w)), y = 12 - k - Math.floor(hash2(tx, ty, 74) * 3);
    return x < 0 || y < 0 || x >= s.w || y >= s.h ? null : s.dots[y * s.w + x];
  }

  private paint(cx: number, cy: number, key: string) {
    const { grid, below, area } = this, n = tables!, out = area.id === 'welt', ox = cx * SIDE - WIDE, oy = cy * SIDE - UP;
    const image = new ImageData(SIDE, SIDE), normal = new ImageData(SIDE, SIDE), d = image.data, nd = normal.data;
    const stiff = (c: C) => c === C.Bridge || c === C.Belt || c === C.Rug || c === C.Ice && !out;
    const bend = out ? 9 : 5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = ox + x, Y = oy + y;
      let c = this.raw(X, Y);
      if (!stiff(c) && (out || (c !== C.Wall && c !== C.Void))) {
        const q = this.raw(X + (at(n.wx, X, Y) - 0.5) * bend + (at(n.fine, X, Y) - 0.5) * 2, Y + (at(n.wy, X, Y) - 0.5) * bend);
        if (!stiff(q) && (out || (q !== C.Wall && q !== C.Void))) c = q;
      }
      grid[y * W + x] = c;
    }
    // Distance down to open ground, for the visible face of walls.
    const solid = (c: C) => c === C.Wall || c === C.Void;
    for (let x = 0; x < W; x++) { let k = 99; for (let y = H - 1; y >= 0; y--) { k = solid(grid[y * W + x]) ? Math.min(99, k + 1) : 0; below[y * W + x] = k; } }

    let land = MEADOW, room = ROOMS.haus, theme: string = area.theme, lastX = -1, lastY = -1;
    for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
      const X = ox + x + WIDE, Y = oy + y + UP, i = (y + UP) * W + x + WIDE, c: C = grid[i];
      const tx = X >> 4, ty = Y >> 4;
      if (tx !== lastX || ty !== lastY) { lastX = tx; lastY = ty; if (!out) { theme = area.rooms[area.room(tx, ty)]?.def?.theme ?? area.theme; room = ROOMS[theme as 'haus'] ?? ROOMS.haus; } }
      const big = at(n.big, X, Y), mid = at(n.mid, X, Y), fine = at(n.fine, X, Y), speck = hash2(X, Y, 9), v = big * 0.5 + mid * 0.35 + fine * 0.15;
      if (out) land = this.land(X + (((at(n.wx, X, Y) - 0.5) * 26 + (fine - 0.5) * 10) | 0), Y + (((at(n.wy, X, Y) - 0.5) * 34 + (fine - 0.5) * 12) | 0));
      let col = 0, nx = 128, ny = 204;
      const up = (k: number) => grid[i - W * k] as C, rise = (k: number) => RANK[up(k)] > RANK[c];

      if (solid(c)) {
        const k = below[i], rocky = out || room.face === 'rock';
        if (k <= FACE) {
          const wall = out ? land.rock : room.wall; let s = 1;
          if (rocky) {
            // Boulders side by side with gaps between them.
            const bx = X + (at(n.wx, X, Y * 2) - 0.5) * 6, col2 = Math.floor(bx / 11), fx = (bx / 11 - col2) * 2 - 1, fy = (k / FACE) * 2 - 1, lift = hash2(col2, ty, 21);
            s = Math.abs(fx) > 0.86 ? 0 : fy > 0.55 - lift * 0.3 ? 3 : fx < -0.2 && fy > -0.4 ? 2 : fy < -0.6 ? 0 : 1; if (fine > 0.72 && s < 3) s++; nx = 128 + fx * 80; ny = 60 + fy * 60;
            if (!out && area.theme === 'wurzel' && Math.abs(((X + Math.sin(Y * 0.3 + tx) * 3 + 400) % 23) - 11) < 1.4) { s = 3; ny = 110; }
          } else if (room.face === 'brick') {
            const row = Math.floor(k / 5), bx = X + (row % 2) * 6, e = bx % 12 === 0, m = k % 5 === 0; s = e || m ? 0 : k % 5 === 4 ? 3 : 1 + (hash2(Math.floor(bx / 12), row + ty * 7, 5) > 0.55 ? 1 : 0); nx = e ? 40 : 128; ny = m ? 200 : k % 5 === 4 ? 150 : 50;
          } else if (room.face === 'ice') {
            const q = (X * 0.7 + k * 0.9 + mid * 9) % 13; s = X % 16 === 0 ? 0 : q < 1.6 ? 3 : q < 6 ? 2 : 1; nx = 128 + (q - 6) * 9; ny = 60;
          } else { s = k < 6 ? (X % 6 === 0 ? 0 : k === 5 ? 0 : -1) : k === 6 ? 0 : fine > 0.78 ? 1 : k > 12 ? 1 : 2; ny = 70; if (s === -1) { s = 1; } }
          if (k <= 1) s = 0;
          col = room.face === 'plaster' && !out && k < 6 ? (s ? 0x9a6a4a : 0x7a4f3a) : wall[s];
          if (!out && k > 2 && k < 13) { const q = this.hung(X, k, tx, Y + k, theme); if (q !== null) col = q; }
        } else {
          const top = out ? land.top : room.top;
          if (k === FACE + 1) col = out ? land.rock[3] : room.wall[3];
          else if (k === FACE + 2) col = out ? land.rock[3] : room.wall[2];
          else if (out) {
            // Bare stone plates, so nobody takes a plateau for a meadow.
            const g = land.rock, q = at(n.plate, X, Y), crack = q < 1, tone = q % 1;
            col = crack ? g[1] : q < 2.99 && q >= 2 ? g[3] : mix(g[2], g[3], tone > 0.66 ? 0.6 : tone > 0.33 ? 0.38 : 0.18);
            if (!solid(grid[i - 1]) || !solid(grid[i + 1]) || !solid(up(1))) col = g[0]; else if (!solid(up(2)) || !solid(up(3)) || !solid(grid[i - 2])) col = g[3]; else if (mid > 0.66 + fine * 0.12) col = top[mid > 0.74 ? 2 : 0]; else if (speck > 0.985) col = g[3];
          }
          else {
            // Indoors only a rim of the wall shows, the rest is night.
            const near = !solid(grid[i - 7]) || !solid(grid[i + 7]) || !solid(up(8)) || k < FACE + 8, edge = !solid(grid[i - 1]) || !solid(grid[i + 1]) || !solid(up(1));
            col = edge ? room.wall[2] : near ? top[fine > 0.6 ? 1 : 0] : room.void;
          }
        }
      } else if (c === C.Water || c === C.Shallow) {
        const w = out ? land.water : room.water;
        let drop = 9; for (let k = 1; k <= 7; k++) if (up(k) !== C.Water && up(k) !== C.Shallow && up(k) !== C.Bridge) { drop = k; break; }
        if (c === C.Water && drop <= 4) col = (out ? land.bank : room.wall)[drop <= 2 ? 1 : 0];
        else if (c === C.Water && drop <= 5) col = w[4];
        else { const wave = Math.sin(Y * 0.55 + mid * 7 + Math.sin(X * 0.11) * 2); col = c === C.Shallow ? mix(w[3], (out ? land : MEADOW).sand[2], wave > 0.86 ? 0.75 : v > 0.5 ? 0.42 : 0.3) : w[drop <= 7 ? 0 : wave > 0.86 ? 3 : v > 0.5 ? 2 : 1]; if (c === C.Water && (grid[i - 1] === C.Shallow || grid[i + 1] === C.Shallow || up(1) === C.Shallow || grid[i + W] === C.Shallow)) col = w[3]; else if (![C.Water, C.Shallow, C.Bridge].includes(grid[i - 1]) || ![C.Water, C.Shallow, C.Bridge].includes(grid[i + 1]) || ![C.Water, C.Shallow, C.Bridge].includes(grid[i + W])) col = w[4]; }
        nx = 128; ny = 190;
      } else if (c === C.Pit) {
        let drop = 99; for (let k = 1; k <= 14; k++) if (up(k) !== C.Pit) { drop = k; break; }
        const wall = out ? land.rock : room.wall, pit = out ? [0x3c3f66, 0x262748] : room.pit;
        // Above the clouds a pit is the open sky, with thin haze far below.
        if (theme === 'wolke') col = drop <= 3 ? wall[3] : drop <= 7 ? wall[fine > 0.55 ? 2 : 1] : drop <= 9 && (X + Y) % 2 ? wall[1] : big * 0.6 + mid * 0.4 > 0.62 ? 0xb4e0f8 : big * 0.6 + mid * 0.4 > 0.54 ? 0xa0d6f5 : pit[v > 0.44 ? 1 : 0];
        else
        col = drop <= 2 ? wall[2] : drop <= 6 ? wall[fine > 0.6 ? 1 : 0] : drop <= 11 ? pit[(X + Y) % 2 && drop > 9 ? 1 : 0] : pit[1];
      } else if (c === C.Bridge) {
        const along = this.raw(X, Y - T) === C.Bridge || this.raw(X, Y + T) === C.Bridge, side = this.raw(X - T, Y) === C.Bridge || this.raw(X + T, Y) === C.Bridge, up2 = along && !side || (along && side && this.raw(X, Y - 2 * T) === C.Bridge);
        const q = up2 ? Y & 15 : X & 15, s = q % 5 === 0 ? 0 : 1 + (hash2(up2 ? ty * 3 + ((q / 5) | 0) : tx * 3 + ((q / 5) | 0), 3) > 0.5 ? 1 : 0); col = PLANK[s];
        const p = up2 ? X & 15 : Y & 15, open = up2 ? (p < 2 ? this.raw(X - T, Y) : p > 13 ? this.raw(X + T, Y) : C.Bridge) : p < 2 ? this.raw(X, Y - T) : p > 13 ? this.raw(X, Y + T) : C.Bridge;
        if (open !== C.Bridge) col = PLANK[p < 2 || p > 14 ? 0 : 3]; else if (q % 5 === 1) col = PLANK[3];
      } else if (c === C.Ice) { const q = (X + Y * 0.8 + mid * 14) % 41; col = ICE[q < 1.6 || (q > 4 && q < 5) ? 3 : v > 0.5 ? 1 : 0]; if (rise(1)) col = ICE[3]; }
      else if (c === C.Belt) { const g = area.g(tx, ty), flat = g === '<' || g === '>', p = flat ? Y & 15 : X & 15; const sky = theme === 'wolke'; col = p < 2 || p > 13 ? sky ? 0xffc46a : BELT[2] : sky ? 0x8f9ae0 : BELT[0]; if (p === 2 || p === 13) col = sky ? 0x6f78c8 : 0x322e40; }
      else if (c === C.Rug) { const e = (dx: number, dy: number) => this.raw(X + dx, Y + dy) !== C.Rug; col = e(-2, 0) || e(2, 0) || e(0, -2) || e(0, 2) ? RUG[0] : e(-4, 0) || e(4, 0) || e(0, -4) || e(0, 4) ? RUG[3] : ((X >> 2) + (Y >> 2)) % 4 === 0 ? RUG[2] : RUG[1]; }
      else if (!out) {
        const f = c === C.Grass ? room.floor : c === C.Path ? room.alt : c === C.Sand ? MEADOW.sand : room.floor;
        if (c === C.Sand) col = f[v > 0.55 ? 2 : 1];
        else if (room.kind === 'planks') { const row = Y >> 3, joint = (X + (hash2(row, tx >> 2, 4) * 40 | 0)) % 47 === 0; col = f[(Y & 7) === 0 || joint ? 0 : 1 + (hash2(row, Math.floor(X / 47), 8) > 0.5 ? 1 : 0)]; if ((Y & 7) === 1 && !joint) col = f[3]; }
        else if (room.kind === 'flags') {
          const px = X & 15, py = Y & 15, h = hash2(tx, ty, 13), crack = h > 0.86 && Math.abs(px - 4 - py * 0.6 - at(n.fine, X, Y) * 5) < 0.7;
          col = f[px === 0 || py === 0 || crack ? 0 : px === 1 || py === 1 ? 3 : h > 0.6 ? 2 : 1]; if (px === 0) nx = 80; if (py === 0) ny = 240;
          if (fine > 0.8 && mid > 0.6 && col !== f[0]) col = f[2];
        } else { col = f[v > 0.62 ? 3 : v > 0.5 ? 2 : v > 0.36 ? 1 : 0]; if (speck > 0.985) col = f[3]; else if (speck < 0.012) col = f[0]; if (area.theme === 'wurzel' && mid > 0.7 && fine > 0.4) col = room.alt[fine > 0.7 ? 1 : 0]; }
        const s = this.litter(X, Y, tx, ty, theme); if (s !== null) col = s;
        // Shade under walls.
        for (let k = 1; k <= 5; k++) if (solid(up(k))) { col = dark(col, k <= 2 ? 0.62 : 0.8); break; }
        if (solid(grid[i - 1]) || solid(grid[i - 2])) col = dark(col, 0.8);
      } else {
        const cellX = Math.floor(X / 9), cellY = Math.floor(Y / 8), h = hash2(cellX, cellY, 31), px = X - cellX * 9 - 2 - ((h * 97) % 3 | 0), py = Y - cellY * 8 - 1 - ((h * 57) % 3 | 0);
        if (c === C.Grass || c === C.Forest || c === C.Woods) {
          const g = c === C.Grass ? land.grass : land.forest; col = g[v > 0.64 ? 3 : v > 0.47 ? 2 : v > 0.33 ? 1 : 0];
          // Little tufts.
          if (h > 0.62 && py >= 0 && py < 3 && (px === 0 || px === 2 || (px === 1 && py === 2) || (px === 4 && py === 1 && h > 0.8))) col = py === 0 ? g[4] : g[v > 0.47 ? 1 : 0];
          if (c === C.Woods) col = dark(col, 0.72);
          if (grid[i + W] === C.Path || grid[i + W] === C.Sand || grid[i + W] === C.Shallow || grid[i + W * 2] === C.Path) col = g[0]; else if (up(1) === C.Path || up(1) === C.Sand) col = g[4];
        } else if (c === C.Path) { const g = land.path; col = g[v > 0.58 ? 2 : v > 0.4 ? 1 : 1]; if (h > 0.7 && py >= 0 && py < 3 && px >= 0 && px < 3 + (h > 0.85 ? 1 : 0) && !(py !== 1 && (px === 0 || px === 3))) col = py === 0 ? g[3] : py === 2 ? g[0] : g[2]; if (rise(1) || rise(2)) col = g[0]; }
        else if (c === C.Sand) { const g = land.sand, q = Math.sin(Y * 0.32 + mid * 8 + X * 0.05), far = big > 0.42; col = g[far && q > 0.9 ? 3 : far && q < -0.94 ? 0 : v > 0.5 ? 2 : 1]; if (rise(1)) col = g[0]; }
        else { const g = land.snow; col = g[v > 0.55 ? 3 : v > 0.4 ? 2 : 1]; if (h > 0.85 && py === 0 && px >= 0 && px < 4) col = g[0]; if (grid[i + W] !== C.Snow && !solid(grid[i + W])) col = g[0]; }
        for (let k = 1; k <= 4; k++) if (solid(up(k))) { col = dark(col, k <= 2 ? 0.66 : 0.82); break; }
        if (up(6) === C.Woods && c !== C.Woods) col = dark(col, 0.84);
      }
      const o = (y * SIDE + x) * 4;
      d[o] = col >> 16; d[o + 1] = (col >> 8) & 255; d[o + 2] = col & 255; d[o + 3] = 255; nd[o] = nx; nd[o + 1] = ny; nd[o + 3] = 255;
    }
    this.r.setImage(key, image, normal);
  }
}
const dark = (c: number, k: number) => (((c >> 16) * k * 0.96) << 16) | ((((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k * 1.06);
const mix = (a: number, b: number, t: number) => { const c = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return c(16) | c(8) | c(0); };
