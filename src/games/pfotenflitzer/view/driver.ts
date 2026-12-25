import { BufferAttribute, BufferGeometry, Group, Mesh, type ShaderMaterial } from 'three';
import { clamp, damp, lerp } from '@kit/math';
import type { BodyId, HatId, RacerId } from '../sim/data';
import { tierOf, type Kart } from '../sim/kart';
import { wrap, type Track } from '../sim/track';
import { balloonShape, bubbleShape, carrotShape } from './items';
import { buildHat } from './hats';
import { buildBody, buildChassis, buildHead, buildWheel, CHASSIS, MOODS, NECK, type Mood } from './racers';
import { clayMaterial } from './shade';
import { shadowMaterial } from './world';

export const SIZE = 1.22;
const shapes = new Map<string, BufferGeometry>();
const shape = (key: string, make: () => BufferGeometry) => { let g = shapes.get(key); if (!g) shapes.set(key, (g = make())); return g; };
const disc = () => shape('disc', () => { const g = new BufferGeometry(), q = [-1, -1, 1, -1, 1, 1, -1, 1]; g.setAttribute('position', new BufferAttribute(new Float32Array(q.flatMap((v, i) => (i % 2 ? [] : [v * 1.25, 0, q[i + 1] * 1.65]))), 3)); g.setAttribute('spot', new BufferAttribute(new Float32Array(q), 2)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; });
let blob: ShaderMaterial | null = null;

/** One racer in one kart, with everything that wobbles on it. */
export class Driver {
  readonly root = new Group(); readonly tilt = new Group(); readonly shadow: Mesh;
  private head: Mesh; private body: Mesh; private chassis: Mesh; private wheels: Mesh[] = []; private mats: ShaderMaterial[];
  private bubble: Mesh; private balloon: Mesh; private carrot: Mesh;
  private pitch = 0; private roll = 0; private lean = 0; private roller = 0; private squash = 0; private bounce = 0; private look = 0; private size = 1; private away = 0; private spinTurn = 0; private flip = 0; private gladFor = 0; private faces: Record<Mood, BufferGeometry>;
  /** Where somebody interesting is, as an angle from straight ahead. */
  gaze = 0;

  /** The same shapes with fewer corners, for karts far down the road. */
  private plain: [Mesh, BufferGeometry, BufferGeometry][] = []; private isFar = false;

  constructor(readonly racer: RacerId, readonly ride: BodyId, detail = 1, ghost = false, hat: HatId | '' = '') {
    const c = CHASSIS[ride], o = ghost ? { alpha: true } : { fade: true }, a = clayMaterial({ gloss: 0.75, ...o }), b = clayMaterial({ gloss: 0.12, ...o }), w = clayMaterial({ gloss: 0.35, ...o });
    this.mats = [a, b, w];
    if (ghost) for (const m of this.mats) m.uniforms.uAlpha.value = 0.38;
    this.chassis = new Mesh(shape(`c${ride}${racer}${detail}`, () => buildChassis(ride, racer, detail)), a);
    this.body = new Mesh(shape(`b${racer}${detail}`, () => buildBody(racer, detail)), b); this.body.position.set(...c.seat);
    this.faces = Object.fromEntries(MOODS.map((m) => [m, shape(`h${racer}${detail}${m}${!!hat}`, () => buildHead(racer, detail, m, !!hat))])) as Record<Mood, BufferGeometry>;
    this.head = new Mesh(this.faces.calm, b); if (hat) this.head.add(new Mesh(shape(`m${hat}${racer}${detail}`, () => buildHat(hat, racer, detail)), b)); this.head.position.y = NECK; this.head.rotation.order = 'YXZ'; this.body.add(this.head);
    const wheel = shape(`w${ride}`, () => buildWheel(ride));
    for (const [x, r, z] of [c.front, c.rear]) for (const s of [1, -1]) { const m = new Mesh(wheel, w), g = new Group(); g.position.set(x * s, r, z); m.scale.set(r * 0.8, r, r); g.add(m); this.wheels.push(m); this.root.add(g); }
    if (detail < 0.9 && !ghost) {
      const L = 0.3, pair = (m: Mesh, key: string, make: () => BufferGeometry) => this.plain.push([m, m.geometry, shape(key, make)]);
      pair(this.chassis, `c${ride}${racer}${L}`, () => buildChassis(ride, racer, L)); pair(this.body, `b${racer}${L}`, () => buildBody(racer, L)); pair(this.head, `h${racer}${L}${!!hat}`, () => buildHead(racer, L, 'calm', !!hat));
      for (const w of this.wheels) pair(w, `w${ride}${L}`, () => buildWheel(ride, 0.5));
    }
    this.tilt.add(this.chassis, this.body); this.root.add(this.tilt); this.root.rotation.order = 'YXZ';
    const film = clayMaterial({ gloss: 1.4, alpha: true }); film.uniforms.uAlpha.value = 0.3; film.depthWrite = false; this.mats.push(film);
    this.bubble = new Mesh(bubbleShape(), film); this.bubble.position.y = 1.05; this.bubble.visible = false; this.bubble.renderOrder = 6;
    this.balloon = new Mesh(balloonShape(), w); this.balloon.visible = false; this.carrot = new Mesh(carrotShape(), a); this.carrot.visible = false;
    this.root.add(this.bubble, this.balloon, this.carrot);
    this.shadow = new Mesh(disc(), (blob ??= shadowMaterial())); this.shadow.renderOrder = 1; this.shadow.rotation.order = 'YXZ'; this.shadow.visible = !ghost;
    this.root.traverse((m) => { m.frustumCulled = false; }); this.shadow.frustumCulled = false;
  }

  /** Little reactions the rules do not know about. */
  kick(kind: 'land' | 'boost' | 'hop' | 'trick') { if (kind === 'land') this.squash = 1; if (kind === 'boost') this.squash = -0.8; if (kind === 'hop') this.squash = -0.4; if (kind === 'trick') this.flip = 1; }

  glad(seconds = 1.2) { this.gladFor = seconds; }
  far(on: boolean) { if (on === this.isFar) return; this.isFar = on; for (const [m, near, far] of this.plain) m.geometry = on ? far : near; }
  private face(m: Mood, time: number, seed: number) { const g = this.faces[m === 'calm' && (time + seed * 1.37) % (2.6 + (seed % 3) * 0.7) < 0.13 ? 'blink' : m], swap = this.plain.find((p) => p[0] === this.head); if (swap) swap[1] = g; if (!this.isFar) this.head.geometry = g; }

  /** On show in the garage or on the podium. */
  pose(time: number, cheer: number) {
    this.face(cheer > 0.3 || time % 7 < 1.1 ? 'glad' : 'calm', time, 1); this.tilt.position.y = Math.abs(Math.sin(time * 6)) * 0.22 * cheer; this.head.rotation.set(Math.sin(time * 2.2) * 0.05, Math.sin(time * 1.3) * 0.22, Math.sin(time * 1.9) * 0.07);
    this.body.rotation.z = Math.sin(time * 3) * 0.05 * (1 + cheer); this.mats[1].uniforms.uFlap.value = 0.15;
  }

  update(k: Kart, at: { x: number; y: number; z: number; a: number }, t: Track, dt: number, time: number) {
    const p = t.paths[k.path], off = wrap(at.a - p.heading(k.s)), way = Math.cos(off), slope = (p.height(k.s + 1.4, k.lat) - p.height(k.s - 1.4, k.lat) + (p.rampHeight(k.s + 0.7, k.lat) - p.rampHeight(k.s - 0.7, k.lat)) * 2) / 2.8, bank = p.sample(p.bank, k.s);
    const air = k.air > 0.06, want = air ? clamp(k.vy * 0.035, -0.35, 0.4) : Math.atan(slope * way + bank * Math.sin(-off)), side = air ? 0 : Math.atan(-bank * way + slope * Math.sin(off));
    this.pitch = damp(this.pitch, -want, air ? 4 : 14, dt); this.roll = damp(this.roll, side, 12, dt);
    this.lean = damp(this.lean, k.w * 0.07 + k.drift * 0.05, 9, dt); this.look = damp(this.look, clamp(-k.w * 0.45 - k.drift * 0.25 + this.gaze, -1.25, 1.25), 7, dt);
    this.gladFor = Math.max(0, this.gladFor - dt); this.face(k.spin > 0 || k.gone ? 'ouch' : this.gladFor > 0 || k.star > 0 || k.air > 0.35 || (k.finish > 0 && k.place <= 3) ? 'glad' : 'calm', time, k.id);
    this.spinTurn = k.spin > 0 ? this.spinTurn + dt * 12.5 : damp(this.spinTurn, Math.round(this.spinTurn / 6.2832) * 6.2832, 16, dt); if (k.spin <= 0 && Math.abs(this.spinTurn % 6.2832) < 0.02) this.spinTurn = 0;
    this.flip = Math.max(0, this.flip - dt * 1.9);
    this.squash = damp(this.squash, 0, 8, dt); this.bounce += dt * (6 + k.v * 1.1);
    this.size = damp(this.size, k.small > 0 ? 0.55 : k.star > 0 ? 1.12 : 1, 8, dt);
    this.away = damp(this.away, -(k.slip * 2.6), 10, dt);
    const r = this.root, f = (1 - this.flip) ** 2, idle = k.v < 1 ? Math.sin(time * 26 + k.id) * 0.008 : 0;
    r.position.set(at.x, at.y + (k.rescue > 0 && k.rescue < 1.3 ? Math.sin(time * 3) * 0.1 : 0), at.z);
    r.rotation.set(this.pitch, at.a + this.away + this.spinTurn + (this.flip > 0 ? (1 - f) * 6.2832 : 0), this.roll);
    r.scale.setScalar(SIZE * this.size);
    const sq = this.squash * 0.16 * Math.cos(this.squash * 5);
    this.tilt.scale.set(1 + sq * 0.6, 1 - sq + idle, 1 + sq * 0.6 + (k.boost > 0 ? 0.05 : 0)); this.tilt.rotation.z = this.lean; this.tilt.position.y = k.rough > 0.2 ? Math.abs(Math.sin(this.bounce * 1.3)) * 0.09 : Math.sin(this.bounce) * 0.012;
    this.body.rotation.z = -this.lean * 1.6; this.body.rotation.x = k.boost > 0 ? -0.12 : 0;
    this.head.rotation.set(k.boost > 0 ? -0.14 : 0.02 + Math.sin(this.bounce * 0.5) * 0.02, this.look, -this.lean * 1.2 + (k.spin > 0 ? Math.sin(time * 22) * 0.2 : 0));
    this.roller += (k.v * dt) / (0.3 * SIZE); this.wheels.forEach((w, i) => { w.rotation.x = this.roller; if (i < 2) w.parent!.rotation.y = clamp(-k.w * 0.26 + k.drift * 0.3, -0.55, 0.55); });
    const [a, b, w] = this.mats, star = k.star > 0 && (k.star > 1.4 || Math.sin(time * 24) > 0) ? 1 : 0, blink = k.safe > 0 && k.spin <= 0 && k.star <= 0 && Math.sin(time * 30) > 0.3 ? 0.35 : 0;
    for (const m of [a, b, w]) { m.uniforms.uStar.value = star; m.uniforms.uFlash.value = blink; } b.uniforms.uFlap.value = lerp(b.uniforms.uFlap.value, clamp(k.v / 40, 0, 0.8) + (air ? 0.4 : 0), 0.15); a.uniforms.uFlap.value = b.uniforms.uFlap.value * 0.5;
    this.bubble.visible = k.shield > 0; if (k.shield > 0) this.bubble.scale.set(1.62 + Math.sin(time * 5) * 0.04, 1.55 + Math.cos(time * 5) * 0.05, 1.7);
    this.balloon.visible = k.rescue > 0 && k.rescue < 1.35; this.carrot.visible = k.rocket > 0;
    if (this.carrot.visible) { this.carrot.rotation.z = Math.sin(time * 9) * 0.15; this.tilt.position.y += 0.75; }
    const g = p.height(k.s, k.lat) + p.rampHeight(k.s, k.lat), up = Math.max(0, at.y - g), s = this.shadow;
    s.visible = up < 14 && !(p.flag(k.s) & 2) && k.y > g - 1; s.position.set(at.x, g + 0.07, at.z); s.rotation.set(-Math.atan(slope * way), at.a + this.away, Math.atan(-bank * way)); s.scale.setScalar(SIZE * this.size * (1 + up * 0.05));
  }
  /** 1 solid, 0 gone. */
  fade(to: number) { for (const m of this.mats) m.uniforms.uFade.value = to; }
  /** Colour of the drift sparks. */
  static spark(k: Kart) { return ['#fff6e0', '#6fd4ff', '#ffb03c', '#ff7fd8'][tierOf(k.charge)]; }
  add(to: { add(...o: (Group | Mesh)[]): unknown }) { to.add(this.root, this.shadow); }
  dispose() { this.mats.forEach((m) => m.dispose()); this.root.removeFromParent(); this.shadow.removeFromParent(); }
}
