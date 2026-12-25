import { clamp, damp, rgb, type Renderer, type Rgb } from '@kit';
import { DINGE, type Ding } from '../sim/dinge';
import { RAUM, aufBild } from '../sim/masse';
import { RAEUME, type Licht } from '../sim/raeume';
import type { Laune, Ort, Punkt, Tier, Zeit } from '../sim/typen';
import { bild, pixel } from './bilder';

const HIMMEL: Record<Zeit, { innen: Rgb; draussen: Rgb; lampe: number; draussenLampe: number; dunst: Rgb }> = {
  morgen: { innen: [0.8, 0.74, 0.8], draussen: [0.98, 0.9, 0.86], lampe: 0.7, draussenLampe: 0.15, dunst: [0.05, 0.04, 0.02] },
  tag: { innen: [0.86, 0.8, 0.8], draussen: [1.04, 1, 0.96], lampe: 0.6, draussenLampe: 0, dunst: [0.04, 0.03, 0.02] },
  abend: { innen: [0.62, 0.54, 0.7], draussen: [0.6, 0.5, 0.74], lampe: 1, draussenLampe: 1.1, dunst: [0.06, 0.04, 0.03] },
  nacht: { innen: [0.52, 0.48, 0.74], draussen: [0.42, 0.44, 0.8], lampe: 1.05, draussenLampe: 1.2, dunst: [0.05, 0.04, 0.04] },
};
const NACHT = rgb('#1d1a2e'), SCHATTEN: Rgb = [0.1, 0.06, 0.16], SCHNEE = rgb('#ffffff'), HELL = rgb('#fff3c8'), GOLD = rgb('#ffd76a'), PAPIER = rgb('#fff6e2'), ROT = rgb('#d8414e'), FOTO = ['#8fb7c9', '#c9a2c4', '#a9c79a', '#e0b48a'].map(rgb);
const BLATT = ['#e8843a', '#d9563a', '#f0b43c', '#b8683a'].map(rgb), LATERNE = ['#ffb04a', '#ff7f5a', '#ffd76a', '#8fd0ff', '#ff9ac0'].map(rgb);
const ruhig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Figur { wer: Tier; x: number; z: number; links: boolean; clip: string; t: number; ziel: { x: number; z: number; fertig: () => void } | null; laune: Laune; redet: boolean; schlaeft: boolean; hut: boolean; federn: number; neu: boolean }
export interface Sache { ding: Ding; at: Punkt; id?: string; links?: boolean; auf: number; glanz?: boolean; gross?: number }
export interface Marke { id: string; at: Punkt; mass: [number, number]; rang: number; neu: boolean }
interface Funke { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; c: Rgb; r: number }

/** A room seen through a window on the screen: figures, things, light. All positions are room units, see sim/masse.ts. */
export class Buehne {
  ort: Ort = 'buero'; zeit: Zeit = 'abend';
  figuren: Figur[] = []; sachen: Sache[] = []; marken: Marke[] = [];
  /** The part of the screen that shows the room, in game pixels. */
  feld = { x: 0, y: 0, w: 216, h: 288 };
  /** Left upper corner of the window in the room picture. */
  camX = 0; camY = 0; private zielX: number | null = null; private zielY: number | null = null; private schwung = 0;
  /** Lamps on (1) or nearly off. Used when something is told with the lights out. */
  licht = 1; private lichtZiel = 1;
  /** Pitch dark; only a lantern at the finger shows anything. */
  dunkel = false; private kegel = { x: 0, y: 0, zx: 0, zy: 0 }; private finger: { x: number; y: number } | null = null;
  erinnerung = false; laternen = false; zeigePfeile = true;
  /** Pinned to the cork board of the agency, one photo per solved case. */
  fotos: Ding[] = [];
  /** Puts a pulsing ring around one hotspot. */
  wink: string | null = null;
  private funken: Funke[] = []; private uhr = 0; private blende = 1; private wackel = 0; private da = new Map<Ort, Promise<void>>(); private geladen = new Set<Ort>(); private wechsel = 0;
  private staub = Array.from({ length: 22 }, (_, i) => ({ x: (i * 97.3) % 480, y: (i * 53.7) % 260, p: i * 1.7, c: i }));
  constructor(readonly r: Renderer) {}

  lade(o: Ort) { let p = this.da.get(o); if (!p) { p = pixel(bild.raum(o)).then((i) => { this.r.setImage(o, i); this.geladen.add(o); }); this.da.set(o, p); p.catch(() => this.da.delete(o)); } return p; }
  /** Fades to another room. The caller fills it when this resolves. */
  async gehe(o: Ort, zeit: Zeit, erinnerung = false) {
    const n = ++this.wechsel, neu = o !== this.ort || zeit !== this.zeit || erinnerung !== this.erinnerung || !this.geladen.has(o);
    if (neu) { this.blendZiel = 1; await Promise.all([this.lade(o), new Promise((d) => setTimeout(d, 230))]); }
    if (n !== this.wechsel) return false;
    Object.assign(this, { ort: o, zeit, erinnerung, wink: null }); this.leer(); this.lichtZiel = this.licht = 1; this.dunkel = false; this.blendZiel = 0; return true;
  }
  private blendZiel = 0;
  leer() { this.figuren = []; this.sachen = []; this.marken = []; this.funken = []; }
  dimme(n: number) { this.lichtZiel = n; }

  figur(wer: Tier) { return this.figuren.find((f) => f.wer === wer); }
  stell(wer: Tier, x: number, z: number, links = false): Figur {
    this.weg(wer); const f: Figur = { wer, x, z, links, clip: 'ruhe', t: Math.random() * 2, ziel: null, laune: 'ruhig', redet: false, schlaeft: false, hut: false, federn: 1, neu: false };
    this.figuren.push(f); return f;
  }
  weg(wer: Tier) { this.figuren = this.figuren.filter((f) => f.wer !== wer); }
  geh(wer: Tier, x: number, z: number) { return new Promise<void>((fertig) => { const f = this.figur(wer); if (!f) return fertig(); f.ziel?.fertig(); if (Math.abs(f.x - x) > 0.05) f.links = x < f.x; f.ziel = { x, z, fertig }; f.clip = 'geh'; f.t = 0; }); }
  /** Short gesture that ends by itself, or a pose for sleep. */
  tu(wer: Tier, was: string) {
    const f = this.figur(wer); if (!f) return; f.schlaeft = was === 'schlaf';
    f.clip = was === 'froh' ? 'froh' : was === 'schreck' ? 'schreck' : was === 'rede' ? 'rede' : 'kleinlaut'; f.redet = was === 'rede'; f.t = 0; if (was === 'schreck') f.federn = 1.25;
  }
  spricht(wer: Tier | null, laune: Laune = 'ruhig') {
    for (const f of this.figuren) { const an = f.wer === wer; if (an !== f.redet || (an && laune !== f.laune)) { f.redet = an; f.laune = laune; if (!f.ziel) { f.t = 0; f.clip = !an ? 'ruhe' : laune === 'schreck' ? 'schreck' : laune === 'froh' ? 'froh' : laune === 'traurig' || laune === 'verlegen' ? 'kleinlaut' : 'rede'; if (an && laune === 'schreck') f.federn = 1.22; } } }
    if (wer && this.figur(wer)) this.schau(this.figur(wer)!.x);
  }
  /** Moves the window so that this place is in view. */
  schau(x: number, sofort = false, y?: number) {
    const p = aufBild(x, y ?? 1, 0), { w, h } = this.feld; this.zielX = this.klammerX(p.x - w / 2); if (y !== undefined) this.zielY = this.klammerY(p.y - h / 2); this.schwung = 0;
    if (sofort) { this.camX = this.zielX; this.camY = this.klammerY(this.zielY ?? RAUM.h); }
  }
  unten() { this.zielY = this.klammerY(RAUM.h); }
  private klammerX(x: number) { return this.feld.w >= RAUM.w ? (RAUM.w - this.feld.w) / 2 : clamp(x, 0, RAUM.w - this.feld.w); }
  private klammerY(y: number) { return this.feld.h >= RAUM.h ? RAUM.h - this.feld.h : clamp(y, 0, RAUM.h - this.feld.h); }
  /** Finger moves, in game pixels. */
  zieh(dx: number, dy: number) { this.zielX = this.zielY = null; this.camX = this.klammerX(this.camX - dx); this.camY = this.klammerY(this.camY - dy); this.schwung = -dx * 60; }
  passe(feld: Buehne['feld']) { const m = this.camX + this.feld.w / 2; this.feld = feld; this.camX = this.klammerX(m - feld.w / 2); this.camY = this.klammerY(RAUM.h); this.zielX = this.zielY = null; }
  imFeld(x: number, y: number) { const f = this.feld; return x >= f.x && y >= f.y && x < f.x + f.w && y < f.y + f.h; }
  /** Where a place in the room is on the screen. */
  schirm(at: Punkt) { const p = aufBild(...at); return { x: p.x - this.camX + this.feld.x, y: p.y - this.camY + this.feld.y }; }
  auf(wer: Tier) { const f = this.figur(wer); return f && this.schirm([f.x, 1.6, f.z]); }

  /** Lights the dark room at a place on the screen. */
  leuchte(x: number, y: number, sofort = false) { const k = this.kegel; k.zx = x; k.zy = y; if (sofort) { k.x = x; k.y = y; } }
  halte(an: { x: number; y: number } | null) { this.finger = an; if (an) this.leuchte(an.x, an.y); }
  /** In the dark only what the lantern shows can be touched. */
  hell(x: number, y: number) { return !this.dunkel || Math.hypot(x - this.kegel.x, y - this.kegel.y) < 34; }
  /** What a finger at this screen place means. Small and important things win over big ones behind them. */
  treffer(x: number, y: number): { figur: Tier } | { marke: string } | null {
    let best: { figur: Tier } | { marke: string } | null = null, wert = 1.0001;
    const pruef = (at: Punkt, w: number, h: number, rang: number, was: typeof best) => { const p = this.schirm(at), dx = Math.abs(x - p.x) / Math.max(13, (w * RAUM.scale) / 2 + 3), dy = Math.abs(y - p.y) / Math.max(13, (h * RAUM.scale) / 2 + 3), d = Math.max(dx, dy); if (d <= 1) { const n = (d + rang) / 4; if (n < wert) { wert = n; best = was; } } };
    for (const f of this.figuren) if (f.wer !== 'daune') { const g = this.r.atlas.size(this.r.atlas.look(f.wer, 'ruhe', 0).frame); pruef([f.x, (g.oy / RAUM.scale) * 0.52, f.z], (g.w / RAUM.scale) * 0.72, g.oy / RAUM.scale, 0.75, { figur: f.wer }); }
    for (const m of this.marken) pruef(m.at, m.mass[0], m.mass[1], m.rang, { marke: m.id });
    return best;
  }
  funkel(at: Punkt, n = 12, farbe: Rgb = GOLD) { const p = aufBild(...at); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 20 + Math.random() * 50; this.funken.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, g: 70, t: 0, life: 0.5 + Math.random() * 0.5, c: farbe, r: 1 + Math.random() }); } }
  staubwolke(x: number, z: number) { const p = aufBild(x, 0, z); for (let i = 0; i < 2; i++) this.funken.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 8, g: 0, t: 0, life: 0.4, c: [0.95, 0.9, 0.85], r: 1.6 }); }
  ruettel(n = 4) { if (!ruhig()) this.wackel = n; }
  konfetti() { const { w } = this.feld; for (let i = 0; i < 70; i++) this.funken.push({ x: this.camX + Math.random() * w, y: this.camY - 10 - Math.random() * 60, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 50, g: 14, t: 0, life: 2.6 + Math.random(), c: LATERNE[i % LATERNE.length], r: 1.6 }); }

  update(dt: number) {
    this.uhr += dt; this.wackel = Math.max(0, this.wackel - dt * 14); this.blende = damp(this.blende, this.blendZiel, 13, dt); this.licht = damp(this.licht, this.lichtZiel, 6, dt);
    if (this.zielX !== null) { this.camX = damp(this.camX, this.zielX, 5, dt); if (Math.abs(this.camX - this.zielX) < 0.4) this.zielX = null; } else if (Math.abs(this.schwung) > 4) { this.camX = this.klammerX(this.camX + this.schwung * dt); this.schwung *= Math.exp(-6 * dt); }
    if (this.zielY !== null) { this.camY = damp(this.camY, this.zielY, 5, dt); if (Math.abs(this.camY - this.zielY) < 0.4) this.zielY = null; }
    if (this.dunkel) {
      const { kegel: c, feld: F, finger: q } = this; c.x = damp(c.x, c.zx, 14, dt); c.y = damp(c.y, c.zy, 14, dt);
      // Near the edge the lantern pulls the room along.
      if (q) { const r = Math.min(54, F.w * 0.24), d = q.x < F.x + r ? q.x - F.x - r : q.x > F.x + F.w - r ? q.x - F.x - F.w + r : 0; if (d) { this.zielX = null; this.schwung = 0; this.camX = this.klammerX(this.camX + (d / r) * 190 * dt); } }
    }
    for (const f of this.figuren) {
      f.t += dt; f.federn = damp(f.federn, 1, 9, dt);
      if (f.ziel) {
        const dx = f.ziel.x - f.x, dz = f.ziel.z - f.z, d = Math.hypot(dx, dz), v = (f.wer === 'schorsch' ? 3.4 : 6.2) * dt;
        if (Math.floor(f.t * 4.5) !== Math.floor((f.t - dt) * 4.5)) this.staubwolke(f.x, f.z);
        if (d <= v) { f.x = f.ziel.x; f.z = f.ziel.z; const { fertig } = f.ziel; f.ziel = null; f.clip = f.redet ? 'rede' : 'ruhe'; f.t = 0; fertig(); } else { f.x += (dx / d) * v; f.z += (dz / d) * v; }
      } else if ((f.clip === 'froh' || f.clip === 'schreck') && f.t > (f.clip === 'froh' ? 1.2 : 0.7)) { f.clip = f.redet ? 'rede' : 'ruhe'; f.t = 0; }
    }
    for (const s of this.sachen) s.auf = Math.min(1, s.auf + dt * 4);
    for (const p of this.funken) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.funken = this.funken.filter((p) => p.t < p.life);
  }

  draw() {
    const { r, uhr: k, feld: F } = this, at = r.atlas, raum = RAEUME[this.ort], h = HIMMEL[this.zeit], zug = this.ort === 'speisewagen' || this.ort === 'schlafwagen';
    const q = this.wackel > 0.2 ? this.wackel : 0, ruck = zug && !ruhig() ? Math.round(Math.max(0, Math.sin(k * 2.1) * Math.sin(k * 5.3)) * 1.2) : 0;
    r.begin(Math.round(this.camX) - F.x + Math.sin(k * 71) * q, Math.round(this.camY) - F.y + ruck + Math.cos(k * 57) * q * 0.5);
    if (!this.geladen.has(this.ort)) return r.end({ ambient: [1, 1, 1], clear: NACHT, fade: 1, fadeTo: NACHT });
    r.image(this.ort, 0, 0, RAUM.w, RAUM.h, 0, 0);
    const kraft = (raum.draussen ? h.draussenLampe : h.lampe) * this.licht * (this.dunkel ? 0.05 : 1), lampe = (l: Licht, i: number) => { const p = aufBild(...l.at); r.light(p.x, p.y, l.r * 1.25, rgb(l.farbe), l.kraft * kraft * (1 + (l.flackern ?? 0) * Math.sin(k * 9 + i + Math.sin(k * 5.3) * 3)), 0.75); };
    if (kraft > 0.02) raum.lampen.forEach(lampe);
    if (this.laternen) for (let i = 0; i < 9; i++) { const x = ((i * 61 + k * (2 + (i % 3))) % 520) - 20, y = 92 - ((k * (3 + (i % 4)) + i * 37) % 110) + Math.sin(k + i) * 3, c = LATERNE[i % 5]; r.disc(x, y, 4, 5, c, 0.95); r.disc(x, y + 1, 2, 3, HELL, 0.9); r.light(x, y, 34, c, 0.55, 0.8); }

    if (this.ort === 'buero') {
      const ort = (i: number) => { const p = aufBild(0.6 + ((i % 4) - 1.5) * 1.12, 6 - Math.floor(i / 4) * 1.35, -3.8); return { x: p.x + ((i * 7) % 5) - 2, y: p.y + ((i * 5) % 4) - 1 }; };
      this.fotos.forEach((d, i) => { const p = ort(i), w = (((i * 37) % 7) - 3) * 0.03; r.rect(p.x + 1, p.y + 1, 21, 25, SCHATTEN, 0.35, w); r.rect(p.x, p.y, 21, 25, PAPIER, 1, w); r.rect(p.x, p.y - 2, 17, 16, FOTO[i % 4], 1, w); const g = at.size(at.json.sheets.ding.clips.alle.frames[0][DINGE.indexOf(d)]); r.sprite(at.json.sheets.ding.clips.alle.frames[0][DINGE.indexOf(d)], p.x, p.y - 2 + (g.oy - g.h / 2) * 0.5, { sx: 0.5, sy: 0.5 }); });
      // The red thread that every proper detective needs.
      for (let i = 1; i < this.fotos.length; i++) { const a = ort(i - 1), b = ort(i), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); r.rect((a.x + b.x) / 2, (a.y + b.y) / 2 - 11, l, 1, ROT, 1, Math.atan2(dy, dx)); }
      this.fotos.forEach((_, i) => { const p = ort(i); r.disc(p.x, p.y - 11, 1.8, 1.8, ROT); });
    }
    const liste: { z: number; mal(): void }[] = [];
    const strich = (x: number, y: number, l: number, w: number, c: Rgb, a: number) => r.rect(x + (Math.cos(w) * l) / 2, y + (Math.sin(w) * l) / 2, l, 1, c, a, w);
    for (const s of this.sachen) if (s.ding === 'netz') liste.push({ z: s.at[2], mal: () => { const q = aufBild(...s.at), p = { x: q.x - 9, y: q.y - 9 }, weiss: Rgb = [1, 1, 1]; for (let i = 0; i < 5; i++) { const w = (i * Math.PI) / 8; strich(p.x, p.y, 21, w, weiss, 0.95); if (i < 4) for (const l of [7, 13, 18]) { const x0 = p.x + Math.cos(w) * l, y0 = p.y + Math.sin(w) * l; strich(x0, y0, l * 0.39, w + 1.767, weiss, 0.8); } } r.disc(p.x + 11, p.y + 13 + Math.sin(k) * 2, 2, 2, SCHATTEN); } });
    else if (s.ding === 'spuren') liste.push({ z: -9, mal: () => { const p = aufBild(...s.at); for (let i = 0; i < 6; i++) { const x = p.x - 44 + i * 17, y = p.y + (i % 2 ? 5 : -1); r.disc(x, y, 5.5, 2.6, HELL, 0.4); for (const d of [-2, 0, 2]) r.disc(x + 6, y + d, 1.2, 1, HELL, 0.4); } } });
    else liste.push({ z: s.at[2] - (s.at[1] > 0.6 ? 0.05 : 0), mal: () => {
      const p = aufBild(...s.at), e = s.auf < 1 ? 1 + Math.sin(s.auf * Math.PI) * 0.3 : 1, g = (s.gross ?? 1) * e;
      if (s.at[1] < 0.1 && s.ding !== 'spuren' && s.ding !== 'erde' && s.ding !== 'pfuetze' && s.ding !== 'plane') r.disc(p.x, p.y, at.size(at.json.sheets.ding.clips.alle.frames[0][DINGE.indexOf(s.ding)]).w * 0.36, 3, SCHATTEN, 0.3);
      r.sprite(at.json.sheets.ding.clips.alle.frames[0][DINGE.indexOf(s.ding)], p.x, p.y, { flip: s.links, sx: g, sy: g, glow: this.licht < 0.5 ? 0 : s.glanz ? 0.25 : 0.08 });
    } });
    for (const f of this.figuren) liste.push({ z: f.z, mal: () => {
      const p = aufBild(f.x, 0, f.z), l = at.look(f.wer, f.clip, f.t), g = at.size(l.frame);
      r.disc(p.x, p.y, Math.min(26, g.w * 0.34), 4.5, SCHATTEN, 0.34);
      r.sprite(l.frame, p.x, p.y, { flip: f.links, sy: f.federn, sx: 1 / Math.sqrt(f.federn) });
      if (f.hut) r.sprite(at.json.sheets.ding.clips.alle.frames[0][DINGE.indexOf('hut')], p.x, p.y - g.oy * f.federn + 13, { flip: f.links, sx: 0.8, sy: 0.8 });
      if (this.licht > 0.5 && !this.dunkel) r.light(p.x, p.y - g.oy * 0.7, 55, HELL, 0.22, 0.9);
    } });
    liste.sort((a, b) => a.z - b.z).filter((x) => x.z <= 3.4).forEach((x) => x.mal()); // The very front stands before the counters.
    r.image(this.ort, RAUM.w, 0, RAUM.w, RAUM.h, 0, 0);
    liste.filter((x) => x.z > 3.4).forEach((x) => x.mal());
    // Leaves outside, dust inside.
    for (const s of this.staub) {
      if (raum.schnee) { if (!ruhig()) { const q = 0.7 + (s.c % 3) * 0.45, x = (s.x + k * (5 + (s.c % 4) * 2) + Math.sin(k * 0.9 + s.p) * 10) % 500 - 10; for (const o of [0, 145]) r.disc((x + o * 1.7) % 500, (s.y + o + k * (14 + (s.c % 5) * 4)) % 292, q, q, SCHNEE, 0.9); } }
      else if (raum.draussen && !ruhig()) { const x = (s.x + k * (9 + (s.c % 5) * 3) + Math.sin(k * 1.4 + s.p) * 12) % 500 - 10, y = (s.y + k * (11 + (s.c % 4) * 4)) % 290; if (s.c < 13) r.rect(x, y, 3.5, 2, BLATT[s.c % 4], 0.95, Math.sin(k * 2 + s.p) * 1.5); }
      else r.disc(s.x + Math.sin(k * 0.4 + s.p) * 12, (s.y + k * 3) % 270, 0.7, 0.7, HELL, 0.28 + 0.24 * Math.sin(k * 1.3 + s.p));
    }
    r.onTop(() => {
      for (const m of this.marken) {
        const p = aufBild(...m.at);
        if (m.neu && this.hell(p.x - this.camX + F.x, p.y - this.camY + F.y)) { const w = (k * 0.8 + p.x * 0.013) % 2.2; if (w < 0.55) { const s = Math.sin((w / 0.55) * Math.PI) * 5, sx = p.x + (m.mass[0] * RAUM.scale) * 0.22, sy = p.y - (m.mass[1] * RAUM.scale) * 0.24; r.rect(sx, sy, s * 2, 1, HELL); r.rect(sx, sy, 1, s * 2, HELL); r.rect(sx, sy, 2.2, 2.2, HELL); } }
        if (this.wink === m.id) { const s = 1 + Math.sin(k * 6) * 0.08; r.ring(p.x, p.y, Math.max(14, m.mass[0] * RAUM.scale * 0.55) * s, Math.max(14, m.mass[1] * RAUM.scale * 0.55) * s, GOLD, 0.95, 2); }
      }
      for (const f of this.figuren) {
        const p = aufBild(f.x, 0, f.z), oben = at.size(at.look(f.wer, 'ruhe', 0).frame).oy;
        if (f.neu && !f.redet && (!this.dunkel || this.hell(p.x - this.camX + F.x, p.y - oben / 2 - this.camY + F.y))) { const y = p.y - oben - 9 + Math.sin(k * 3 + f.x) * 1.5; r.disc(p.x, y, 9, 7, HELL); r.rect(p.x - (f.links ? -3 : 3), y + 7, 4, 4, HELL, 1, 0.78); for (const d of [-4, 0, 4]) r.disc(p.x + d, y, 1.2, 1.2, NACHT); }
        if (this.wink === f.wer) r.ring(p.x, p.y - oben / 2, 24 + Math.sin(k * 6) * 2, oben / 2 + 8, GOLD, 0.95, 2);
        if (f.schlaeft) for (let i = 0; i < 3; i++) { const t = (k * 0.5 + i / 3) % 1; r.text('z', p.x + 12 + t * 14 + Math.sin(t * 6) * 3, p.y - oben - t * 24, { color: HELL, alpha: 1 - t, scale: 1 }); }
      }
      for (const p of this.funken) { const a = Math.min(1, (1 - p.t / p.life) * 2.5); r.rect(p.x, p.y, p.r * 1.6, p.r * 1.6, p.c, a, p.t * 4); }
      if (this.zeigePfeile && F.w < RAUM.w - 8) {
        const y = F.y + F.h * 0.5, wo = (l: boolean) => this.marken.some((m) => { const x = aufBild(...m.at).x - this.camX; return m.neu && (l ? x < 0 : x > F.w); }) || this.figuren.some((f) => { const x = aufBild(f.x, 0, f.z).x - this.camX; return f.neu && (l ? x < 4 : x > F.w - 4); });
        const pfeil = (x: number, d: number) => { const s = x + Math.sin(k * 4) * 1.5 * d; for (let i = 0; i < 5; i++) { r.rectAt(Math.round(s - d * i), Math.round(y - i - 1), 2, 2, HELL); r.rectAt(Math.round(s - d * i), Math.round(y + i - 1), 2, 2, HELL); } };
        if (wo(true)) pfeil(F.x + 5, -1); if (wo(false)) pfeil(F.x + F.w - 7, 1);
      }
    });
    if (this.dunkel) { const x = this.kegel.x - F.x + this.camX, y = this.kegel.y - F.y + this.camY, z = 1 + Math.sin(k * 9) * 0.03; r.light(x, y, 78 * z, rgb('#ffdca0'), 1.5, 0.35); r.light(x, y, 40 * z, HELL, 0.7, 0.3); }
    const a = raum.draussen ? h.draussen : h.innen, m = (this.dunkel ? 0.17 : 0.35 + 0.65 * this.licht) * (this.erinnerung && this.zeit === 'nacht' ? 0.8 : 1), b = this.erinnerung ? 0.12 : 0;
    r.end({ ambient: [a[0] * m * (1 + b), a[1] * m, a[2] * m * (1 - b * 1.6)], haze: h.dunst, clear: NACHT, vignette: this.erinnerung ? 0.6 : 0.28, fade: this.blende < 0.02 ? 0 : this.blende, fadeTo: NACHT });
  }
}
