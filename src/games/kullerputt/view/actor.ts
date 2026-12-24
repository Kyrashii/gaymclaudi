import * as THREE from 'three';
import { TAU } from '@kit/math';
import type { World } from '../sim/world';
import { paintBall, R, type SkinId } from './balls';
import type { Stage } from './gl';

const { min, max, sin, exp } = Math;
const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
/** Drawn a little larger than it is, so the face reads on a phone. */
const BIG = 1.14;

/** The ball with a face. Rolls for real, looks up again as soon as it rests. */
export class Actor {
  readonly root = new THREE.Group();
  private spin = new THREE.Group(); private press = new THREE.Group(); private ears = new THREE.Group(); private open: THREE.Mesh | null = null; private shut: THREE.Mesh | null = null;
  private last = new THREE.Vector3(); private ghost: THREE.Mesh; private mat: THREE.ShaderMaterial;
  private tuck = 1; private blink = 2; private squash = 0; private squashV = 0; private dir = new THREE.Vector3(0, 0, -1); private flash = 0; private clock = 0;
  /** 0..1 while the player pulls back, and the direction of the shot. */
  pull = 0; aim = 0; happy = 0; /** Shakes its head for this long. */ sad = 0;
  skin: SkinId = 'kuller';

  constructor(private stage: Stage, skin: SkinId) {
    this.mat = stage.material();
    this.ghost = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 10), stage.ghost('#ffffff'));
    for (const a of ['tint', 'fx']) this.ghost.geometry.setAttribute(a, new THREE.BufferAttribute(new Uint8Array(this.ghost.geometry.getAttribute('position').count * 4), 4, true));
    this.ghost.renderOrder = 8; this.ghost.userData.noShadow = true;
    this.press.add(this.spin); this.root.add(this.press, this.ghost); this.spin.add(this.ears);
    this.wear(skin);
  }
  wear(skin: SkinId) {
    this.skin = skin;
    for (const g of [this.spin, this.ears]) for (const c of [...g.children]) if (c !== this.ears) { (c as THREE.Mesh).geometry.dispose(); g.remove(c); }
    const p = paintBall(skin), mesh = (g: THREE.BufferGeometry | null) => { if (!g) return null; const m = new THREE.Mesh(g, this.mat); m.renderOrder = 9; return m; };
    this.spin.add(mesh(p.body)!); const e = mesh(p.ears); if (e) this.ears.add(e);
    this.shut = null; this.open = mesh(p.open); this.shut = mesh(p.shut); for (const m of [this.open, this.shut]) if (m) this.spin.add(m);
    if (this.shut) this.shut.visible = false;
  }
  /** For pictures: only the figure itself. */
  bare() { this.ghost.visible = false; return this.root; }
  bump(k: number) { this.squashV -= k; }
  /** See-through, 0..1. */
  fade(alpha: number) { this.mat.uniforms.uAlpha.value = alpha; }
  shine() { this.flash = 1; }
  /** Puts the ball somewhere without rolling there. */
  place(x: number, y: number, h: number) { this.last.set(x, h, -y); this.root.position.copy(this.last); this.spin.quaternion.identity(); this.root.scale.setScalar(1); this.root.visible = true; }

  update(w: World, dt: number, alpha: number, facing: number) {
    const b = w.ball, s = w.s; this.clock += dt;
    const k = s.mode === 'play' ? (alpha - 1) / 60 : 0, p = new THREE.Vector3(b.x + b.vx * k, b.h + (b.ground ? 0 : b.vh * k), -(b.y + b.vy * k));
    if (s.mode === 'cup') {
      const [cx, cy] = w.c.def.cup, u = min(1, s.timer / 26), h = w.c.floorAt(cx, cy), q = 1 - exp(-s.timer * 0.16);
      p.set(b.x + (cx - b.x) * q, h + R - u * u * 0.52, -(b.y + (cy - b.y) * q));
      this.root.visible = s.timer < 60;
    } else if (s.mode === 'out') { this.root.scale.setScalar(max(0.01, s.timer / 48 - 0.3)); }
    else if (this.root.scale.x !== 1) this.root.scale.setScalar(min(1, this.root.scale.x + dt * 5));
    const step = p.clone().sub(this.last), far = step.length(), v = s.mode === 'play' && !w.ready ? w.speed : s.mode === 'rail' || s.mode === 'cup' ? 5 : 0;
    if (far > 1.5) step.set(0, 0, 0);
    this.last.copy(p); this.root.position.copy(p);
    const flat = new THREE.Vector3(step.x, 0, step.z), l = flat.length();
    if (l > 1e-5) this.dir.copy(flat).divideScalar(l);
    if (v > 0.35) { const roll = s.mode === 'rail' ? step.length() : l; if (roll > 1e-5) this.spin.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(UP, this.dir).normalize(), roll / R)); }
    else { const look = new THREE.Quaternion().setFromAxisAngle(UP, facing + this.aimTurn()).multiply(new THREE.Quaternion().setFromAxisAngle(SIDE, -0.72)); if (this.sad > 0) look.multiply(new THREE.Quaternion().setFromAxisAngle(UP, 0.45 * sin(this.clock * 13) * min(1, this.sad * 2))); if (this.happy > 0) look.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.2 * sin(this.clock * 9))); this.spin.quaternion.slerp(look, 1 - exp(-dt * 11)); }
    this.happy = max(0, this.happy - dt); if (v < 0.35) this.sad = max(0, this.sad - dt);
    // Ears fold away while it rolls and pop out again.
    this.tuck += ((v > 0.35 ? 0.25 : 1) - this.tuck) * (1 - exp(-dt * (v > 0.35 ? 18 : 9)));
    this.ears.scale.setScalar(this.tuck); this.ears.visible = this.tuck > 0.3;
    this.squashV += (-this.squash * 420 - this.squashV * 17) * dt; this.squash += this.squashV * dt;
    const breathe = v < 0.1 ? 0.025 * sin(this.clock * 3.1) : 0, y = Math.min(1.35, Math.max(0.6, 1 + this.squash + breathe - this.pull * 0.2)), x = 1 / Math.sqrt(y);
    this.press.scale.set(x * BIG, y * BIG, x * BIG); this.press.position.y = -R * (1 - y * BIG);
    if (this.pull > 0) { const j = this.pull * this.pull * 0.012; this.press.position.x = sin(this.clock * 70) * j; } else this.press.position.x = 0;
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + ((this.clock * 7.3) % 2.4);
    const closed = this.blink < 0 || this.sad > 0 || this.happy > 0 || this.pull > 0.82 || (v > 5 && s.mode === 'play');
    if (this.open && this.shut) { this.open.visible = !closed; this.shut.visible = closed; }
    this.flash = max(0, this.flash - dt * 4); this.mat.uniforms.uFlash.value.x = this.flash * 0.8;
    this.ghost.visible = s.mode !== 'cup' && s.mode !== 'out';
  }
  private aimTurn() { if (!this.pull) return 0; const a = ((this.aim + Math.PI / 2) % TAU + TAU) % TAU, d = a > Math.PI ? a - TAU : a; return max(-0.9, min(0.9, d * 0.45)); }
  dispose() { this.root.removeFromParent(); this.mat.dispose(); }
}
