import { Renderer, TAU, clamp, damp, hash2, lerp, rgb, type Atlas, type Rgb, type Viewport } from '@kit';
import { CX, GELAENDE, H, PLAETZE, W, type PlatzId, type Super } from '../sim/data';
import type { Ereignis, Player, World } from '../sim/world';
import { BREIT, HIMMEL, HOCH, OBEN, RAND, UNTEN, bodenFarbe, malen } from './rasen';

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; age: number; life: number; size: number; c: Rgb; spin: number; shape: 'eck' | 'rund' | 'ring' }
interface Text { x: number; y: number; s: string; age: number; life: number; c: Rgb; k: number }
export type Schweif = 'pollen' | 'regenbogen' | 'blasen' | 'herzen' | 'funken' | 'schnee';
interface Stimmung { ambient: Rgb; vignette: number; nacht: boolean; lampe: Rgb }
const tag = (a: Rgb, vignette = 0.12): Stimmung => ({ ambient: a, vignette, nacht: false, lampe: [1, 1, 1] });
const MOOD: Record<PlatzId, Stimmung> = {
  wiese: tag([1, 1, 0.97]), beet: tag([1, 0.97, 0.92]), teich: tag([0.95, 1, 1]), strand: tag([1, 0.99, 0.95], 0.08), pilz: { ambient: [0.52, 0.56, 0.86], vignette: 0.3, nacht: true, lampe: rgb('#7ff0e6') }, laub: tag([1, 0.93, 0.84], 0.2), winter: tag([0.9, 0.95, 1.02]), mond: { ambient: [0.6, 0.6, 0.92], vignette: 0.3, nacht: true, lampe: rgb('#ffe08a') },
};
const PROPS: Record<PlatzId, [string, string, string]> = { wiese: ['giesskanne', 'sonnenblume', 'busch'], beet: ['radieschen', 'moehre', 'kohl'], teich: ['seerose', 'schilf', 'schilf'], strand: ['sandburg', 'schirm', 'eimer'], pilz: ['leuchtpilz', 'farn', 'leuchtpilz'], laub: ['kuerbis', 'ahorn', 'laub'], winter: ['schneemann', 'tanne', 'kristall'], mond: ['rakete', 'mondlampe', 'sternbusch'] };
const C = { white: rgb('#ffffff'), honey: rgb('#ffcf3f'), pollen: rgb('#ffe58f'), ink: rgb('#2b2440'), shade: rgb('#17213a'), sky: rgb('#a8e0ff'), red: rgb('#ff5f6f'), water: rgb('#5fb8e6'), foam: rgb('#f4fdff'), dust: rgb('#e8dcc0'), earth: rgb('#a8714a'), pink: rgb('#ff9fc0'), post: rgb('#fffdf6'), net: rgb('#dfe9f5') };
const BUNT = ['#ff6f7d', '#ffcf3f', '#6fd08a', '#6fb8ff', '#c69bff', '#ffffff'].map(rgb), REGEN = ['#ff6f7d', '#ffa24a', '#ffdf5a', '#7fdc7a', '#6fc0ff', '#b48bff'].map(rgb);
const SUPERFARBE: Record<Super, Rgb> = { komet: rgb('#ff9a3c'), kringel: rgb('#ff8fc0'), hopser: rgb('#8fe06a'), tunnel: rgb('#c08a5a'), drilling: rgb('#ffcf3f'), zickzack: rgb('#fff06a'), blase: rgb('#9fdcff'), frost: rgb('#bff0ff') };
interface Fan { x: number; y: number; n: number; dir: number; team: 0 | 1; ph: number }
interface Pose { t: number; clip: string; dist: number }
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

export class View {
  time = 0; shake = 0; /** Seconds the game holds its breath. */ stopp = 0; zeitlupe = 0;
  schweif: Schweif = 'pollen'; farben: [[string, string], [string, string]] = [['#e8505a', '#fff4e0'], ['#4f8fe0', '#fff4e0']];
  /** Path of a flicking finger in screen pixels. */
  spur: { x: number; y: number; t: number }[][] = [[], []];
  /** Screen edges that are covered, in game pixels. */
  oben = 40;
  private dye: Rgb[][] = []; private platz: PlatzId | null = null; private camX = 0; private camY = 0; private neu = true; private bits: Bit[] = []; private texte: Text[] = [];
  private posen = new Map<Player, Pose>(); private fans: Fan[] = []; private props: { s: string; x: number; y: number; f: boolean }[] = []; private jubel: [number, number] = [0, 0]; private netz: { oben: boolean; x: number; t: number } | null = null; private boing: number[] = []; private roll = 0; private atem = 0;

  constructor(readonly r: Renderer, private n: number, private vp: Viewport) {}
  private get atlas(): Atlas { return this.r.atlas; }

  reset(w: World) {
    const id = w.a.platz;
    if (this.platz !== id) { this.platz = id; this.r.setImage('platz', malen(id)); this.kulisse(id); }
    this.dye = this.farben.map((f) => f.map(rgb)); this.neu = true; this.bits = []; this.texte = []; this.posen.clear(); this.jubel = [0, 0]; this.netz = null; this.boing = GELAENDE[id].pilze.map(() => 9); this.shake = this.stopp = this.zeitlupe = 0;
  }
  private kulisse(id: PlatzId) {
    this.fans = []; this.props = []; const [gross, hoch, klein] = PROPS[id];
    const add = (s: string, x: number, y: number) => this.props.push({ s, x, y, f: hash2(x, y) > 0.5 });
    add(gross, 34, -58); add(gross, W - 24, H + 74); for (const [x, y] of [[-34, -44], [W + 30, -40], [96, -96], [W - 40, -92], [-20, -104], [W + 40, -108], [180, -112]]) add(hoch, x, y); for (const [x, y] of [[-44, 40], [W + 46, 120], [-48, 230], [W + 48, 330], [-46, 420], [W + 44, 470], [40, H + 116], [150, H + 124], [-30, H + 90]]) add(klein, x, y);
    for (const x of [-22, W + 22]) for (const y of [150, 370]) add('pusteblume', x, y);
    const frei = (x: number, y: number) => !this.props.some((p) => Math.abs(p.x - x) < 22 && Math.abs(p.y - y) < 26);
    const fan = (x: number, y: number, dir: number, i: number) => { if (frei(x, y)) this.fans.push({ x: x + (hash2(i, 5) - 0.5) * 5, y: y + (hash2(i, 6) - 0.5) * 4, n: Math.floor(hash2(i, 7) * 6), dir, team: y > H / 2 + (hash2(i, 8) - 0.5) * 120 ? 0 : 1, ph: hash2(i, 9) * 4 }); };
    let i = 0; for (const row of [0, 1, 2]) for (let x = -46 + (row % 2) * 9; x < W + 50; x += 18) { if (hash2(i, 3) > 0.16) fan(x, -32 - row * 17, Math.PI / 2, i); i++; if (hash2(i, 3) > 0.16) fan(x, H + 31 + row * 17, (hash2(i, 4) < 0.35 ? 1 : -1) * Math.PI / 2, i); i++; }
    for (let y = 14; y < H; y += 19) for (const s of [0, 1]) { if (hash2(i, 3) > 0.14) fan(s ? W + 17 : -17, y, s ? Math.PI * 0.75 : Math.PI * 0.25, i); i++; if (hash2(i, 3) > 0.45) fan(s ? W + 34 : -34, y + 8, s ? Math.PI * 0.75 : Math.PI * 0.25, i); i++; }
    this.fans.sort((a, b) => a.y - b.y); this.props.sort((a, b) => a.y - b.y);
  }

  /* ------------------------------------------------ things that fly about */
  bit(x: number, y: number, z: number, o: Partial<Bit>) { if (this.bits.length < 420) this.bits.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, age: 0, life: 0.5, size: 2, c: C.white, spin: 0, shape: 'eck', ...o }); }
  burst(x: number, y: number, z: number, n: number, v: number, cs: Rgb[], o: Partial<Bit> = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.35 + Math.random() * 0.65); this.bit(x, y, z, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, vz: 30 + Math.random() * v * 0.6, g: 220, life: 0.35 + Math.random() * 0.35, size: 1 + Math.floor(Math.random() * 3), c: cs[i % cs.length], ...o }); } }
  text(x: number, y: number, s: string, c: Rgb = C.white, k = 1, life = 1) { this.texte.push({ x, y, s, age: 0, life, c, k }); }
  konfetti(cs: Rgb[], n = 90) { for (let i = 0; i < n; i++) this.bit(this.camX + Math.random() * this.vp.width, this.camY + Math.random() * 60 - 40, 0, { vx: (Math.random() - 0.5) * 40, vy: 40 + Math.random() * 60, life: 2.4 + Math.random(), size: 2 + Math.floor(Math.random() * 2), c: cs[i % cs.length], spin: 4 + Math.random() * 6 }); }

  ereignis(e: Ereignis, w: World) {
    switch (e.art) {
      case 'schuss': this.burst(e.x, e.y, 2, 8, 70, [C.dust, C.white]); this.shake = Math.max(this.shake, 1.2); break;
      case 'pass': this.burst(e.x, e.y, 1, 3, 40, [C.dust]); break;
      case 'super': this.stopp = 0.32; this.shake = 4; this.burst(e.x, e.y, 6, 26, 150, [SUPERFARBE[e.kind], C.white, C.honey]); for (let i = 0; i < 3; i++) this.bit(e.x, e.y, 4, { shape: 'ring', size: 10, vx: 0, life: 0.5 + i * 0.12, c: SUPERFARBE[e.kind], spin: 90 + i * 50 }); break;
      case 'tor': this.jubel[e.team] = 3.4; this.netz = { oben: e.team === 0, x: e.x, t: 0 }; this.stopp = 0.1; this.zeitlupe = 0.5; this.shake = 6; this.konfetti(e.team ? this.dye[1] : [...BUNT], e.team ? 24 : 130); this.burst(e.x, e.y, 8, 22, 120, this.dye[e.team]); break;
      case 'bluete': if (e.team === 0) { this.burst(e.x, e.y, 16, 7, 60, [C.white, C.honey], { g: 60, life: 0.7 }); if (w.brummt(0)) this.text(e.x, e.y - 40, 'Hilde brummt!', C.honey, 1, 1.4); } break;
      case 'pfosten': this.shake = 4; this.burst(e.x, e.y, 14, 12, 110, [C.white, C.honey]); this.text(e.x, e.y + (e.y < 99 ? 16 : -34), 'Pfosten!', C.white, 1, 0.9); break;
      case 'bande': if ((e.stark ?? 0) > 130) this.burst(e.x, e.y, 5, 6, 70, [C.dust, C.white]); break;
      case 'prall': if (e.p) this.burst(e.x, e.y, 6, 8, 80, [C.white]); break;
      case 'halten': this.burst(e.x, e.y, 12, 8, 70, [C.white, C.sky]); this.text(e.x, e.y - 36, 'Gehalten!', e.p?.team ? C.white : C.honey, 1, 0.8); break;
      case 'faust': this.burst(e.x, e.y, 12, 12, 110, [C.white, C.honey]); this.shake = Math.max(this.shake, 2.5); break;
      case 'graetsche': this.burst(e.x, e.y, 0, 7, 50, [C.dust, bodenFarbe(w.a.platz)], { vz: 20 }); break;
      case 'klau': if (e.p) this.text(e.x, e.y - 34, e.p.team ? 'Weg!' : 'Geklaut!', e.p.team ? C.pink : C.honey, 1, 0.6); break;
      case 'sturz': this.burst(e.x, e.y, 4, 9, 70, [C.dust]); break;
      case 'loch': case 'heraus': this.burst(e.x, e.y, 2, 12, 80, [C.earth, rgb('#7a4a35')]); break;
      case 'boing': this.boing[e.stark ?? 0] = 0; this.burst(e.x, e.y, 16, 12, 110, [C.pink, C.white, C.honey]); this.shake = Math.max(this.shake, 2); break;
      case 'platsch': if (Math.random() < 0.35) this.burst(e.x, e.y, 2, 4, 60, [C.water, C.foam], { life: 0.4 }); break;
      case 'laub': if (Math.random() < 0.5) this.burst(e.x, e.y, 3, 4, 70, ['#f0a03a', '#e8683a', '#ffc24a'].map(rgb), { g: 90, life: 0.9 }); break;
      case 'blase': this.burst(e.x, e.y, 30, 18, 120, [C.sky, C.white]); break;
      default: break;
    }
  }

  private schweifen(w: World, dt: number) {
    const b = w.ball, v = Math.hypot(b.vx, b.vy); if (b.owner || b.loch || w.phase === 'ende') return;
    const s = b.super; if (s) { if (s.art === 'tunnel' && b.z < 0) { if (Math.random() < 0.8) this.burst(b.x, b.y, 0, 3, 45, [C.earth, rgb('#7a4a35')], { life: 0.5 }); return; } for (let i = 0; i < 2; i++) this.bit(b.x + (Math.random() - 0.5) * 8, b.y + (Math.random() - 0.5) * 8, b.z + 4, { life: 0.4, size: 3, c: i ? C.white : SUPERFARBE[s.art], vz: 10 }); return; }
    if (v < 125 || Math.random() > dt * 60 * clamp(v / 300)) return;
    const o: Partial<Bit> = { life: 0.45, size: 2 };
    if (this.schweif === 'regenbogen') for (let i = 0; i < 6; i++) this.bit(b.x - (b.vy / v) * (i - 2.5) * 2, b.y + (b.vx / v) * (i - 2.5) * 2, b.z + 4, { ...o, c: REGEN[i] });
    else if (this.schweif === 'blasen') this.bit(b.x, b.y, b.z + 5, { ...o, c: C.sky, shape: 'ring', size: 3, vz: 18, life: 0.7 });
    else if (this.schweif === 'herzen') this.bit(b.x, b.y, b.z + 5, { ...o, c: Math.random() < 0.5 ? C.pink : C.red, shape: 'rund', size: 2.5, vz: 14, life: 0.6 });
    else if (this.schweif === 'funken') this.burst(b.x, b.y, b.z + 4, 2, 40, [rgb('#ff9a3c'), C.honey], { life: 0.35 });
    else if (this.schweif === 'schnee') this.bit(b.x + (Math.random() - 0.5) * 6, b.y, b.z + 6, { ...o, c: C.white, vz: -8, life: 0.9 });
    else this.bit(b.x + (Math.random() - 0.5) * 6, b.y, b.z + 4, { ...o, c: C.pollen });
  }

  /* ------------------------------------------------ one picture */
  private figur(sheet: string, clip: string, t: number, dir: number | undefined, x: number, y: number, dye: Rgb[], o: { flash?: number; tint?: Rgb; sx?: number; sy?: number; alpha?: number; layers?: number } = {}) {
    const l = this.atlas.look(sheet, clip, t, dir), q = { flip: l.flip, sx: o.sx, sy: o.sy, alpha: o.alpha, flash: o.flash, tint: o.flash ? o.tint : undefined };
    this.r.sprite(l.frame, x, y, q); for (let i = 1; i <= (o.layers ?? 2); i++) this.r.sprite(l.frame + this.n * i, x, y, { ...q, tint: o.flash ? undefined : dye[i - 1] });
  }
  private strich(ax: number, ay: number, bx: number, by: number, c: Rgb, a: number, dick = 1) { const l = Math.hypot(bx - ax, by - ay); this.r.rect((ax + bx) / 2, (ay + by) / 2, l + 0.5, dick, c, a, Math.atan2(by - ay, bx - ax) || 0.0001); }

  private tor(oben: boolean, half: number) {
    const { r } = this, s = oben ? -1 : 1, y0 = oben ? 0 : H, P = (x: number, d: number, z: number): [number, number] => [CX + x, y0 + s * d * 0.8 - z * 0.85], n = Math.max(8, Math.round(half / 5));
    const beule = this.netz?.oben === oben ? this.netz : null, k = beule ? Math.exp(-beule.t * 2.2) * Math.cos(beule.t * 16) * 9 * Math.min(1, beule.t * 14) : 0;
    const aus = (x: number, d: number, z: number) => { const q = P(x, d, z); if (beule) q[1] += s * k * Math.exp(-(((CX + x - beule.x) / 16) ** 2)) * (z > 20 ? 0.4 : 1); return q; };
    r.rect(CX, y0 + s * 7.5, half * 2, 17, C.shade, 0.2);
    // Net: back wall, roof and sides as threads.
    for (let i = 0; i <= n; i++) { const x = -half + (i * half * 2) / n, a = aus(x, 9, 25), b = aus(x, 18, 0), c = P(x, 0, 26); this.strich(...a, ...b, C.net, 0.62); this.strich(...c, ...a, C.net, 0.5); }
    for (let j = 0; j < 4; j++) { const f = j / 3; let q = aus(-half, lerp(9, 18, f), 25 * (1 - f)); for (let i = 1; i <= n; i++) { const p = aus(-half + (i * half * 2) / n, lerp(9, 18, f), 25 * (1 - f)); this.strich(...q, ...p, C.net, 0.62); q = p; } }
    for (const e of [-half, half]) for (let j = 1; j < 4; j++) this.strich(...P(e, 0, 26 * (1 - j / 4)), ...P(e, lerp(9, 18, j / 4), 25 * (1 - j / 4)), C.net, 0.5);
    for (const e of [-half, half]) { const x = CX + e; r.rect(x, y0 - 11, 4, 26, C.ink, 0.9); r.rect(x, y0 - 11, 2, 24, C.post, 1); }
    r.rect(CX, y0 - 23, half * 2 + 6, 5, C.ink, 0.9); r.rect(CX, y0 - 23, half * 2 + 4, 3, C.post, 1);
  }

  draw(w: World, dt: number, o: { spiel: boolean; daumen: boolean; nah?: boolean }) {
    const lupe = o.nah ? `scale(1.45)` : ''; if (this.vp.canvas.style.transform !== lupe) this.vp.canvas.style.transform = lupe; if (lupe) this.vp.canvas.style.transformOrigin = `${clamp((w.ball.x - this.camX) / this.vp.width) * 100}% ${clamp((w.ball.y - this.camY) / this.vp.height, 0.12, 0.88) * 100}%`;
    const { r, vp } = this, b = w.ball, id = w.a.platz, mood = MOOD[id]; this.time += dt; const t = this.time;
    for (const i of [0, 1] as const) this.jubel[i] = Math.max(0, this.jubel[i] - dt); if (this.netz) this.netz.t += dt; this.boing.forEach((_, i) => { this.boing[i] += dt; });
    /* camera: a little ahead of the ball, calm, and never past the last row of seats */
    const bw = vp.width, bh = vp.height, jub = w.phase === 'tor' && w.letzterSchuetze ? w.letzterSchuetze : null, fx = jub ? lerp(b.x, jub.x, 0.7) : b.x + clamp(b.vx * 0.08, -16, 16), fy = jub ? lerp(b.y, jub.y, 0.5) : b.y + clamp(b.vy * 0.12, -34, 34) ;
    const grenze = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi)), tx = grenze(fx - bw / 2, -RAND + 26, W + RAND - 26 - bw), vorn = w.phase === 'tor' || w.a.zwei || o.nah ? 0.48 : (b.owner ?? b.last)?.team === 0 ? 0.6 : 0.42, ganzOben = -this.oben - 34;
    // Free kicks show the goal whenever ball and goal fit on one screen.
    const ty = w.a.szene && w.a.szene.y - ganzOben < bh * 0.86 ? ganzOben : grenze(fy - bh * vorn, ganzOben, H + 96 - bh);
    if (this.neu) { this.camX = tx; this.camY = ty; this.neu = false; } else { this.camX = damp(this.camX, tx, 4.5, dt); this.camY = damp(this.camY, ty, 3.2, dt); }
    this.shake = Math.max(0, this.shake - dt * 14); const sh = ruhig.matches ? 0 : this.shake; r.begin(this.camX + (Math.random() - 0.5) * sh, this.camY + (Math.random() - 0.5) * sh);
    const cx = r.camX, cy = r.camY, sicht = (y: number, m = 40) => y > cy - m && y < cy + bh + m * 1.6;
    r.image('platz', 0, 0, BREIT, HOCH, -RAND, -OBEN);
    if (w.land.welle) this.wasser(w);
    if (mood.nacht) { for (const p of this.props) if (/leucht|lampe|puste|stern/.test(p.s) && sicht(p.y, 90)) r.light(p.x, p.y - 26, p.s === 'pusteblume' ? 150 : 84, p.s === 'pusteblume' ? [1, 0.96, 0.85] : mood.lampe, 0.8, 0.8); r.light(b.x, b.y - 8, 78, [1, 0.9, 0.6], 0.75, 0.9); for (const m of w.land.pilze) r.light(m.x, m.y, 60, C.pink, 0.7, 0.7); }
    if (b.super) r.light(b.x, b.y - b.z, 90, SUPERFARBE[b.super.art], 1.1, 0.6);

    for (const [i, h] of w.land.loecher.entries()) { this.r.sprite(this.atlas.look('loch', 'still', 0).frame, h.x, h.y + 3); void i; }
    if (Math.abs(w.weite[0] - 40) > 0.1) this.breiter(id, true, w.weite[0]); if (Math.abs(w.weite[1] - 40) > 0.1) this.breiter(id, false, w.weite[1]);

    /* shadows and rings */
    const akt: Player[] = o.spiel && !o.nah && w.phase !== 'ende' && w.phase !== 'tor' ? (w.a.zwei ? [...w.aktiv] : [w.active]) : [];
    for (const p of w.players) {
      const c = this.dye[p.team][0]; r.disc(p.x, p.y + 1, 10, 5.5, C.shade, 0.24); r.ring(p.x, p.y + 1, 11, 6.5, c, 0.95, 2);
      if (akt.includes(p)) { const q = 1 + Math.sin(t * 7) * 0.06; r.ring(p.x, p.y + 1, 15 * q, 9 * q, C.white, 0.95, 2); if (b.owner === p && w.brummt(p.team)) r.ring(p.x, p.y + 1, 19 * q, 11.5 * q, C.honey, 0.9, 2); }
      if (b.ziel === p && !b.owner && w.hand(p.team) && !o.nah) r.ring(p.x, p.y + 1, 18 - ((t * 24) % 8), 11 - ((t * 15) % 5), C.honey, 0.7, 1);
    }
    if (!b.loch && !(b.super?.art === 'tunnel' && b.z < 0)) { const q = clamp(1 - b.z / 130, 0.4, 1); r.disc(b.x, b.y + 1, 6 * q, 3.4 * q, C.shade, 0.34); }

    w.a.szene?.blumen.forEach(([x, y], i) => { if (w.gepflueckt.has(i)) return; const q = 1 + Math.sin(t * 4 + i) * 0.1; r.disc(x, y + 1, 9, 5, C.shade, 0.2); for (let k = 0; k < 6; k++) { const a = (k * TAU) / 6 + t * 0.6; r.disc(x + Math.cos(a) * 5 * q, y - 5 + Math.sin(a) * 5 * q, 3.4, 3.4, C.white); } r.disc(x, y - 5, 3, 3, C.honey); });
    /* everything that stands, from back to front */
    const steh: { y: number; f: () => void }[] = [];
    for (const f of this.fans) if (sicht(f.y, 24)) { const j = this.jubel[f.team] > 0 || (w.phase === 'ende' && (w.tore[0] > w.tore[1] ? 0 : 1) === f.team), spannung = !j && b.schuss; steh.push({ y: f.y, f: () => this.figur(`fan${f.n}`, j || spannung ? 'jubelt' : 'sitzt', t + f.ph, j ? Math.PI / 2 : f.dir, f.x, f.y, this.dye[f.team], { layers: 1 }) }); }
    for (const p of this.props) if (sicht(p.y, 70)) steh.push({ y: p.y, f: () => { const l = this.atlas.look(p.s, 'still', t + p.x); r.disc(p.x, p.y + 1, 15, 5, C.shade, 0.2); r.sprite(l.frame, p.x, p.y, { flip: p.f }); } });
    for (const [x, y, k] of [[4, 4, 1], [W - 4, 4, 1], [4, H - 3, 0], [W - 4, H - 3, 0]] as const) steh.push({ y, f: () => this.figur('ecke', 'still', t, undefined, x, y, this.dye[k], { layers: 1 }) });
    w.land.pilze.forEach((m, i) => steh.push({ y: m.y + 4, f: () => { r.disc(m.x, m.y + 3, 14, 6, C.shade, 0.25); r.sprite(this.atlas.look('bumper', this.boing[i] < 0.3 ? 'boing' : 'still', this.boing[i]).frame, m.x, m.y + 5); } }));
    steh.push({ y: -0.5, f: () => this.tor(true, w.weite[0]) }, { y: H + 1, f: () => this.tor(false, w.weite[1]) });
    for (const p of w.players) steh.push({ y: p.y, f: () => this.spieler(w, p, dt, t) });
    if (!b.loch && b.z >= 0) steh.push({ y: b.y + (b.owner && !b.owner.slot ? 1.5 : 0.2), f: () => this.hilde(w, dt, t) });
    steh.sort((p, q) => p.y - q.y); for (const s of steh) s.f();

    this.schweifen(w, dt);
    if (w.wind.x || w.wind.y) { if (Math.random() < dt * 36) this.bit(cx + Math.random() * bw - w.wind.x, cy + Math.random() * bh - w.wind.y, 8, { vx: w.wind.x * 2.6, vy: w.wind.y * 2.6 + Math.sin(t * 5) * 10, life: 1.4, size: 3, c: [rgb('#f0a03a'), rgb('#e8683a'), rgb('#ffc24a')][Math.floor(Math.random() * 3)], spin: 7 }); }
    if (id === 'winter' && Math.random() < dt * 16) this.bit(cx + Math.random() * bw, cy - 4, 0, { vx: 6, vy: 34, life: 7, size: 1 + Math.round(Math.random()), c: C.white });
    if (mood.nacht && Math.random() < dt * 7) this.bit(cx + Math.random() * bw, cy + Math.random() * bh, 6, { vx: (Math.random() - 0.5) * 12, vy: -7, life: 2.6, size: 1, c: id === 'mond' ? C.pollen : rgb('#8ff0e0') });
    r.onTop(() => {
      for (const p of this.bits) { const k = p.age / p.life, a = k > 0.7 ? (1 - k) / 0.3 : 1, y = p.y - p.z * 0.85; if (p.shape === 'ring') { const s = p.spin ? p.size + p.spin * k : p.size; r.ring(p.x, y, s, s * (p.spin ? 0.6 : 1), p.c, a, p.spin ? 3 : 1); } else if (p.shape === 'rund') r.disc(p.x, y, p.size, p.size, p.c, a); else r.rect(p.x, y, p.size, p.spin ? p.size * Math.abs(Math.cos(p.age * p.spin)) + 0.6 : p.size, p.c, a, p.spin ? p.age * p.spin * 0.6 : 0); }
      if (w.phase === 'spiel') for (const act of akt) { const y = act.y - 37 + Math.sin(t * 7) * 1.5; r.rect(act.x, y, 9, 2, C.ink, 1); r.rect(act.x, y + 1.5, 7, 4, C.ink, 1); r.rect(act.x, y, 7, 1, C.white, 1); r.rect(act.x, y + 1, 5, 1, C.white, 1); r.rect(act.x, y + 2, 3, 1, C.white, 1); r.rect(act.x, y + 3, 1, 1, C.white, 1); }
      for (const spur of this.spur) for (let i = 1; i < spur.length; i++) { const p = spur[i - 1], q = spur[i]; this.strich(p.x + cx, p.y + cy, q.x + cx, q.y + cy, C.white, 0.75 * clamp(1 - (t - q.t) * 3), 1 + (3 * i) / spur.length); }
      for (const l of this.texte) { const k = l.age / l.life, p = Math.min(1, l.age * 9); r.text(l.s, l.x, l.y - k * 12 - p * 3, { color: l.c, alpha: k > 0.75 ? (1 - k) * 4 : 1, scale: l.k }); }
    });
    for (const p of this.bits) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz = 0; p.vx *= 0.9; p.vy *= 0.9; } } this.bits = this.bits.filter((p) => p.age < p.life);
    for (const l of this.texte) l.age += dt; this.texte = this.texte.filter((l) => l.age < l.life); this.spur = this.spur.map((l) => l.filter((p) => t - p.t < 0.33));
    r.end({ ambient: mood.ambient, vignette: mood.vignette, haze: [0.02, 0.02, 0.01], clear: rgb(HIMMEL[id]) });
  }

  /** Boards stand aside for goals of unusual width. */
  private breiter(id: PlatzId, oben: boolean, half: number) {
    const c = bodenFarbe(id), y = oben ? -6.5 : H + 4.5, h = oben ? 13 : 9, br = rgb(HIMMEL[id]);
    if (half > 40) for (const s of [-1, 1]) this.r.rect(CX + s * (40 + (half - 40) / 2 + 1), y, half - 36, h, c, 1); else for (const s of [-1, 1]) this.r.rect(CX + s * (half + (44 - half) / 2 + 1), y, 44 - half, h, br, 1);
  }
  private wasser(w: World) {
    const { r } = this, x0 = w.welle.x, t = this.time; if (x0 > W + 38) return;
    for (let y = -14; y < H + 16; y += 4) { const e = x0 + Math.sin(y * 0.045 + t * 1.6) * 7 + Math.sin(y * 0.13 - t * 2.4) * 3, b = W + RAND - e; r.rect(e + b / 2, y, b, 4, C.water, 0.56); r.rect(e + 3, y, 6, 4, C.foam, 0.9); r.rect(e + 14 + Math.sin(y * 0.08 + t) * 4, y, 3, 4, C.foam, 0.4); }
  }
  private spieler(w: World, p: Player, dt: number, t: number) {
    const s = this.posen.get(p) ?? { t: 0, clip: 'idle', dist: 0 }; this.posen.set(p, s);
    const v = Math.hypot(p.vx, p.vy), fest = w.phase === 'tor' || w.phase === 'ende', sieger = w.phase === 'tor' ? (w.players.length && this.jubel[p.team] > 0) : w.tore[p.team] > w.tore[p.team ? 0 : 1];
    let clip = p.tat === 'schuss' ? 'kick' : p.tat === 'graetsche' || p.tat === 'hecht' ? 'dive' : v > 12 ? 'run' : 'idle', sheet: string = p.id, dir: number | undefined = Math.atan2(p.dy, p.dx);
    if (p.tat === 'sturz') { sheet = `${p.id}-froh`; clip = 'sturz'; dir = undefined; } else if (fest) { sheet = `${p.id}-froh`; clip = sieger ? 'jubel' : 'traurig'; dir = undefined; }
    if (s.clip !== clip) { s.clip = clip; s.t = 0; } s.t += dt * (clip === 'run' ? clamp(v / 82, 0.55, 1.6) : 1);
    const jub = clip === 'jubel' ? Math.abs(Math.sin(t * 8 + p.slot)) * 3 : 0, hop = w.a.platz === 'mond' && clip === 'run' ? Math.abs(Math.sin(s.t * 6)) * 5 : 0, laser = p === w.letzterSchuetze && clip === 'jubel' ? 1.25 : 1;
    this.figur(sheet, clip, s.t + (clip === 'jubel' ? p.slot * 0.13 : 0), dir, p.x, p.y - jub - hop, this.dye[p.team], { sx: laser, sy: laser, flash: p.tat === 'eis' ? 0.55 : 0, tint: C.sky });
    if (p.tat === 'sturz' && p.t > 0.1) for (let i = 0; i < 3; i++) { const a = t * 6 + (i * TAU) / 3; this.r.rect(p.x + Math.cos(a) * 10, p.y - 29 + Math.sin(a) * 3.5, 3, 3, C.honey, 1); this.r.rect(p.x + Math.cos(a) * 10, p.y - 29 + Math.sin(a) * 3.5, 1, 5, C.honey, 1); }
    if (p.sprint > 0 && Math.random() < 0.5) this.bit(p.x, p.y, 1, { c: C.dust, life: 0.3, size: 3, vz: 14 });
    if (p.talent === 'schleim' && v > 20 && Math.random() < 0.25) this.bit(p.x, p.y + 2, 0, { c: rgb('#c9f5c0'), life: 1.2, size: 2 });
  }
  private hilde(w: World, dt: number, t: number) {
    const b = w.ball, { r } = this, v = Math.hypot(b.vx, b.vy), hand = b.owner && !b.owner.slot, flug = hand || b.z > 5 || !!b.super || v < 7, y = b.y - b.z * 0.85, dir = v > 7 ? Math.atan2(b.vy, b.vx) : Math.PI / 2; this.roll += (v * dt) / 34; this.atem += dt;
    const brumm = w.phase === 'spiel' && b.last && w.brummt(b.last.team), gross = b.super?.art === 'komet' ? 1.35 : 1;
    const eine = (x: number, yy: number, alpha = 1) => { const l = flug ? this.atlas.look('hilde', 'flug', t, dir) : this.atlas.look('hilde', 'roll', this.roll * 0.5, dir); r.sprite(l.frame, x, yy + 6 - 6, { flip: l.flip, alpha, sx: gross, sy: gross, glow: b.super ? 0.7 : brumm ? 0.35 : 0 }); };
    if (b.super?.art === 'drilling') { const s = b.super, rest = clamp(Math.abs(w.zielY(b.kicker?.team ?? 0) - b.y) / 60), k = Math.min(1, s.t * 3) * 26 * rest; for (const i of [0, 1, 2]) { const off = (i - 1 - (1 - 1)) * k; if (i !== 1) eine(b.x - s.ay * off, y + s.ax * off, 0.92); } eine(b.x, y); return; }
    if (b.super?.art === 'blase') { eine(b.x, y); r.ring(b.x, y - 7, 13, 13, C.sky, 0.95, 2); r.rect(b.x - 5, y - 13, 3, 3, C.white, 0.9); return; }
    // Dizzy after a long run on one foot.
    if (w.phase === 'spiel' && w.schwindel > 0.12) for (let i = 0; i < 3; i++) { const a = t * 7 + (i * TAU) / 3, k = 6 + w.schwindel * 5; r.rect(b.x + Math.cos(a) * k, y - 15 + Math.sin(a) * 2.5, 3, 3, C.white, 0.4 + w.schwindel * 0.6); r.rect(b.x + Math.cos(a) * k, y - 15 + Math.sin(a) * 2.5, 1, 1, C.honey, 1); }
    if (brumm && !b.super) { const q = 9 + Math.sin(t * 20) * 1.2; r.ring(b.x, y - 6, q, q, C.honey, 0.8, 1); if (Math.random() < 0.3) this.bit(b.x + (Math.random() - 0.5) * 14, b.y, b.z + Math.random() * 12, { c: C.pollen, life: 0.4, size: 1, vz: 20 }); }
    eine(b.x, y);
  }
  /** A cut: the camera jumps instead of gliding. */
  schnitt() { this.neu = true; this.bits = this.bits.filter((b) => b.spin > 3 && b.shape === 'eck'); this.texte = []; }
  /** Where a point of the pitch is on the screen, in game pixels. */
  aufSchirm(x: number, y: number) { return { x: x - this.camX, y: y - this.camY }; }
}
export const vereinsFarben = (id: PlatzId) => PLAETZE[id].farben;
