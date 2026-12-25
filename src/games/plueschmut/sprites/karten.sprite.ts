import { S, THREE, sheet, type Kit, type Rig, type SheetDef } from '@sprites';
import { ART, EVENT_ART } from './bilder';
import { EVENTS } from '../sim/events';
import { ART_SIZE, EVENT_SIZE, cardList } from '../ui/marks';
import * as D from './dinge';
import { doll } from './heroes.sprite';
import bad from './bad.sprite';
import keller from './keller.sprite';
import kueche from './kueche.sprite';
import unterbett from './unterbett.sprite';
import { PI, cos, rope, sin, type V } from './parts';

type Hero = 'bruno' | 'okka' | 'wolke' | 'pim';
const FOES: SheetDef[] = [...keller, ...kueche, ...bad, ...unterbett];
/** A tiny stage: put a hero with a mood and a few things on it, and the camera makes a picture. */
export class Stage {
  root = new THREE.Group();
  private dolls = new Map<string, ReturnType<typeof doll>>();
  private used = 0;
  constructor(readonly k: Kit) {}
  clear() { this.root.clear(); this.used = 0; }
  add(o: THREE.Object3D, at: V = [0, 0, 0], s = 1, rot: V = [0, 0, 0]) { this.root.add(D.put(o, at, s, rot)); return this; }
  /** Moods: idle, hit (u -1..1), ouch (u 0..1), win (a), down. */
  hero(name: Hero, clip: string, at: V = [0, 0, 0], s = 1, yaw = 0.5, u = 1, a = 0.6, tilt = 0) {
    const key = name + this.used++, d = this.dolls.get(key) ?? doll(this.k, name); this.dolls.set(key, d);
    d.act({ clip, a, t: 0, frame: 0, yaw: 0 }, u);
    this.add(this.k.group([0, -1, 0], d.root), at, s, [0, yaw, tilt]);
    return this;
  }
  t(name: string, at: V = [0, 0, 0], s = 1, rot: V = [0, 0, 0], color?: string) { return this.add(THING[name](this.k, color), at, s, rot); }
  /** Any foe, by the name of its sheet. */
  foe(name: string, at: V = [0, 0, 0], s = 1, yaw = -0.4, a = 0.8) {
    const def = FOES.find((f) => f.name === name)!, rig = def.build(this.k);
    rig.pose?.({ clip: 'idle', a, t: a / 6.283, frame: 0, yaw: 0 });
    return this.add(this.k.group([0, -(def.centerY ?? 0.7), 0], rig.root), at, s, [0, yaw, 0]);
  }
}
const lines = (k: Kit, n = 5) => { const g = new THREE.Group(), m = D.M(k, '#fff4e6', { flat: true, soft: true }); for (let i = 0; i < n; i++) g.add(k.box(0.5 + (i % 3) * 0.25, 0.055, 0.02, m, [(i % 2) * 0.3, (i - n / 2) * 0.32, 0])); return g; };
const spark = (k: Kit, c = '#fff0b0') => k.cookie([[0, 1], [0.2, 0.2], [1, 0], [0.2, -0.2], [0, -1], [-0.2, -0.2], [-1, 0], [-0.2, 0.2]], 0.05, D.M(k, c, { flat: true, soft: true }), [0, 0, 0], 0);
const arm = (k: Kit) => k.sdf(S.melt(0.1, S.limb([-1.5, -0.6, 0], [-0.4, -0.3, 0], 0.32, 0.26), S.limb([-0.4, -0.3, 0], [0.5, 0.15, 0], 0.26, 0.2), S.limb([0.5, 0.15, 0], [0.95, 0.75, 0], 0.2, 0.12)), (x, y) => (y < x * 0.55 - 0.42 ? D.M(k, '#ffd9e2') : D.M(k, '#e88bb0')), [[-1.9, -1.1, -0.5], [1.3, 1.1, 0.5]], 0.05);
const burst = (k: Kit, c = '#ffe9a0') => { const g = new THREE.Group(), m = D.M(k, c, { flat: true, soft: true }); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.2; g.add(D.put(k.cookie([[0, 0], [0.09, 0.55], [-0.09, 0.55]], 0.02, m, [0, 0, 0], 0), [cos(a) * 0.75, sin(a) * 0.75, 0], 1, [0, 0, a - PI / 2])); } return g; };
const wave = (k: Kit) => rope(k, [[-1.6, -0.4, 0], [-1, 0, 0], [-0.4, -0.4, 0], [0.2, 0, 0], [0.8, -0.4, 0], [1.4, 0, 0]], 0.11, D.M(k, '#ff8fc0'));
const trail = (k: Kit) => { const g = new THREE.Group(), m = D.M(k, '#d9c9ea', { soft: true }); for (const [x, y, r] of [[-0.6, 0, 0.32], [-0.1, 0.15, 0.24], [0.25, -0.05, 0.17], [-0.3, -0.2, 0.22]]) g.add(k.ball(r, m, [x, y, 0])); return g; };
const patch = (k: Kit) => k.sdf(S.box(0, 0, 0, 0.8, 0.8, 0.08, 0.15), (x, y) => (Math.floor((x + 2) * 3) + Math.floor((y + 2) * 3)) % 2 ? D.M(k, '#6fb3c8') : D.M(k, '#a9dbe5'), [[-1, -1, -0.3], [1, 1, 0.3]], 0.05);
const ring = (k: Kit, c = '#fff4e6') => { const p: [number, number][] = [], n = 30, at = (i: number, r: number): [number, number] => { const a = 1.2 + (i / n) * 5.1; return [cos(a) * r * 1.25, sin(a) * r]; }; for (let i = 0; i <= n; i++) p.push(at(i, 1.05)); p.push(at(n, 1.25), at(n + 3.4, 0.98), at(n, 0.7)); for (let i = n; i >= 0; i--) p.push(at(i, 1.03 - 0.13 * (i / n))); return k.cookie(p, 0.04, D.M(k, c, { flat: true, soft: true }), [0, 0, 0], 0); };
/* Bigger props for the events. */
const house = (k: Kit) => { const g = new THREE.Group(), w = D.M(k, '#f7c8d0'), roof = D.M(k, '#c9506a'), f = D.M(k, '#fff4e6'), lit = D.M(k, '#ffe08a', { flat: true, glow: 1 }); g.add(k.box(1.7, 1.4, 0.8, w, [0, -0.4, 0]), k.cookie([[-1.1, 0.25], [0, 1.1], [1.1, 0.25]], 0.95, roof, [0, 0, 0], 0.03), k.box(0.45, 0.75, 0.1, D.M(k, '#7fb8a8'), [0, -0.72, 0.4])); for (const [x, y] of [[-0.5, -0.05], [0.5, -0.05], [-0.55, -0.7], [0.55, -0.7]]) g.add(k.box(0.42, 0.42, 0.08, f, [x, y, 0.4]), k.box(0.3, 0.3, 0.1, lit, [x, y, 0.42])); g.add(k.ball(0.17, lit, [0, 0.55, 0.5])); return g; };
const wardrobe = (k: Kit) => { const g = new THREE.Group(), w = D.M(k, '#a8663f'), d = D.M(k, '#c98a5a'), dark = D.M(k, '#2b1d33', { flat: true }); g.add(k.box(1.7, 2.0, 0.7, w, [0, 0.05, 0]), k.box(1.9, 0.16, 0.85, w, [0, 1.08, 0]), k.box(0.7, 1.75, 0.1, d, [-0.42, 0.03, 0.36]), k.box(0.72, 1.75, 0.05, dark, [0.42, 0.03, 0.36]), D.put(k.box(0.7, 1.75, 0.1, d, [0.35, 0, 0]), [0.8, 0.03, 0.4], 1, [0, -2.0, 0]), k.ball(0.07, D.M(k, '#ffc247'), [-0.15, 0, 0.45])); for (const s of [-1, 1]) g.add(k.ball(0.09, D.M(k, '#ffe88a', { flat: true, glow: 1, weight: 2 }), [0.4 + s * 0.15, 0.35, 0.42], [0.8, 1.2, 0.4])); g.add(k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.2), S.ball(0.15, 0.12, 0, 0.1)), D.M(k, '#e0475f'), [[-0.4, -0.4, -0.3], [0.4, 0.4, 0.3]], 0.04, [0.3, -0.2, 0.6])); return g; };
const mirror = (k: Kit) => { const g = new THREE.Group(); g.add(k.ball(0.95, D.M(k, '#ffc247'), [0, 0.1, -0.1], [0.85, 1.1, 0.12]), k.ball(0.8, D.M(k, '#a9d8f0', { flat: true, soft: true }), [0, 0.1, 0], [0.85, 1.1, 0.1])); const b = doll(k, 'bruno'); b.act({ clip: 'win', a: 0.5, t: 0, frame: 0, yaw: 0 }, 1); g.add(D.put(b.root, [0, -0.75, -0.1], 0.72, [0, -0.6, 0])); return g; };
const topHat = (k: Kit) => { const m = D.M(k, '#3a2f55'); const g = new THREE.Group(); g.add(k.tube(0.95, 0.95, 0.1, m, [0, -0.45, 0]), k.tube(0.6, 0.66, 1, (_x, y) => (y < 0.25 ? D.M(k, '#e0475f') : m), [0, -0.4, 0])); return g; };
const run = (k: Kit) => { const g = new THREE.Group(), c = ['#e8745f', '#ffc247', '#6fbf7a', '#5d8fe0'].map((x) => D.M(k, x)); for (let i = 0; i < 4; i++) { const y = 0.8 - i * 0.5; g.add(D.put(k.box(2.3, 0.13, 0.4, c[i]), [i % 2 ? 0.15 : -0.15, y, 0], 1, [0, 0, i % 2 ? 0.14 : -0.14])); } for (const x of [-1.25, 1.25]) g.add(k.box(0.13, 2.3, 0.3, D.M(k, '#c08a58'), [x, -0.02, -0.2])); g.add(D.put(D.marble(k, '#e0475f'), [-0.6, 1.02, 0.1], 0.2), D.put(D.marble(k), [0.55, 0.42, 0.1], 0.2), D.put(D.marble(k, '#9a7fe0'), [-0.3, -0.4, 0.1], 0.2)); return g; };
export const THING = {
  ring, haus: house, schrank: wardrobe, spiegel: mirror, hut: topHat, bahn: run,
  ...D.THINGS, cushion: D.cushion, cloud: D.cloud, plume: D.plume, star: D.starry, heart: D.hearty, button: D.buttony, mug: D.mug, sock: D.sock, marble: D.marble, moon: D.moon, zzz: D.zzz, bang: D.bang, swoosh: D.swoosh, drop: D.drop, splat: D.splat, note: D.note, brush: D.brush, needle: D.needle, spool: D.spool,
  blanket: D.blanket, book: D.book, torch: D.torch, present: D.present, lamb: D.lamb, fence: D.fence, card: D.cardback, crumple: D.crumple, fort: D.cabin, flame: D.flame, paw: D.paw, plaster: D.plasterer, teapot: D.teapot, cassette: D.cassette, bubble: D.bubble, rainbow: D.rainbow, bolt: D.bolt, candle: D.candle, feder: D.spring, zahnrad: D.gear, fisch: D.fish, iglu: D.igloo, schneeball: D.snowball, scissors: D.scissors, seam: D.seam, umbrella: D.umbrella, letter: D.letter, clock: D.clock,
  lines, spark, arm, burst, wave, trail, patch,
} as Record<string, (k: Kit, color?: string) => THREE.Object3D>;

export const pictures = (name: string, list: readonly string[], art: Record<string, (s: Stage) => unknown>, size: readonly [number, number], scale: number): SheetDef => sheet({
  name, standalone: true, scale, canvas: [...size], pitch: 10, centerY: 0, contrast: 0.95, clips: { all: { frames: list.length, fps: 1 } },
  build(k): Rig { const s = new Stage(k); return { root: s.root, pose: ({ frame }) => { s.clear(); art[list[frame]](s); } }; },
});
export default [
  ...(['bruno', 'okka', 'wolke', 'pim', 'alle'] as const).map((h) => pictures(`karten-${h}`, cardList(h), ART, ART_SIZE, 19)),
  pictures('ereignisse', Object.keys(EVENTS), EVENT_ART, EVENT_SIZE, 30),
];
