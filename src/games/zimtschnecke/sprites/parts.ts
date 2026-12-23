import { S, THREE, sheet, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';

export type V3 = [number, number, number];
const { sin, cos, PI, abs, max } = Math;

/** Hand-placed pixels: `paint` picks the colour for every pixel, null leaves it empty. */
export function pixels(name: string, w: number, h: number, paint: (x: number, y: number) => string | null, o: Partial<SheetDef> = {}): SheetDef {
  return sheet({
    name, scale: 1, canvas: [w + (w % 2) + 2, h + (h % 2) + 2], pitch: 0, centerY: h / 2 + ((h % 2) ? 0.5 : 0), outline: 'none', ...o,
    build(k) {
      const mats = new Map<string, Mat>(), root = k.group();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const c = paint(x, y);
        if (!c) continue;
        if (!mats.has(c)) mats.set(c, k.mat(c, { flat: true, soft: true }));
        // One run of equal pixels is one box.
        let n = 1; while (x + n < w && paint(x + n, y) === c) n++;
        root.add(k.geo(new THREE.PlaneGeometry(n, 1), mats.get(c)!, [x + n / 2 - w / 2, h - y - 0.5, 0]));
        x += n - 1;
      }
      return { root };
    },
  });
}

/* ------------------------------------------------ animals */

export interface Look {
  fur: string; belly: string; dark?: string; inner?: string;
  /** Overall size and how round the body is. */
  size?: number; round?: number;
  ears?: 'round' | 'long' | 'point' | 'tiny' | 'tuft' | 'droop' | 'none';
  snout?: 'short' | 'long' | 'beak' | 'wide' | 'none';
  tail?: 'thin' | 'ball' | 'ring' | 'long' | 'none';
  eyes?: 'normal' | 'top' | 'big';
  /** Pattern on the head in head space. */
  mask?(x: number, y: number, z: number, m: Mats): Mat | null;
  spikes?: boolean; wool?: boolean; whiskers?: boolean;
  /** Clothes: colour of an apron, scarf, hat and so on. */
  wear?(k: Kit, body: THREE.Group, head: THREE.Group, m: Mats): void;
}
export interface Mats { fur: Mat; belly: Mat; dark: Mat; pink: Mat; eye: Mat; shine: Mat }

export function critter(k: Kit, look: Look) {
  const m: Mats = {
    fur: k.mat(look.fur), belly: k.mat(look.belly), dark: k.mat(look.dark ?? '#5b3a3f'), pink: k.mat(look.inner ?? '#f29aa0', { weight: 1.5 }),
    eye: k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine: k.mat('#ffffff', { flat: true, weight: 9, soft: true }),
  };
  const r = look.round ?? 1;
  const body = k.group([0, 0.5, 0], k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.42 * r, 0.42, 0.37 * r), S.ball(0, -0.13, 0.03, 0.39 * r)), (_x, y, z) => (z > 0.2 && y < 0.24 ? m.belly : m.fur), [[-0.75, -0.65, -0.75], [0.75, 0.65, 0.75]]));
  const head = k.group([0, 1.12, 0.03]);
  const snout = { short: S.egg(0, -0.1, 0.38, 0.24, 0.16, 0.2), long: S.egg(0, -0.1, 0.46, 0.17, 0.14, 0.3), wide: S.egg(0, -0.14, 0.32, 0.42, 0.18, 0.24), beak: S.ball(0, 0, 0.2, 0.2), none: S.ball(0, 0, 0.2, 0.2) }[look.snout ?? 'short'];
  head.add(k.sdf(S.melt(0.14, S.egg(0, 0.1, 0, 0.66, 0.55, 0.56), snout), (x, y, z) => look.mask?.(x, y, z, m) ?? (y < 0.02 && z > 0.2 && abs(x) < 0.42 ? m.belly : m.fur), [[-0.85, -0.6, -0.75], [0.85, 0.85, 0.95]]));
  const lids: THREE.Object3D[] = [];
  const eyeAt: V3 = look.eyes === 'top' ? [0.33, 0.52, 0.32] : look.eyes === 'big' ? [0.26, 0.14, 0.47] : [0.28, 0.09, 0.48];
  for (const s of [-1, 1]) {
    if (look.eyes === 'top') head.add(k.ball(0.24, m.fur, [0.34 * s, 0.48, 0.12]), k.ball(0.17, m.shine, [0.34 * s, 0.5, 0.24]));
    if (look.eyes === 'big') head.add(k.ball(0.23, m.belly, [0.27 * s, 0.13, 0.4], [1, 1.05, 0.5]));
    const e = k.ball(0.115, m.eye, [eyeAt[0] * s, eyeAt[1], eyeAt[2] + (look.eyes ? 0.09 : 0)], [0.9, 1.35, 0.45]);
    head.add(e, k.ball(0.09, m.pink, [0.46 * s, -0.09, 0.38], [1, 0.6, 0.5])); lids.push(e);
  }
  if (look.snout === 'beak') { const b = k.tube(0.13, 0.01, 0.26, k.mat('#f5a13d', { weight: 2 }), [0, -0.02, 0.5], 12); b.rotation.x = PI / 2; head.add(b); }
  else if (look.snout !== 'none' && look.snout !== 'wide') head.add(k.ball(0.065, m.eye, [0, look.snout === 'long' ? -0.05 : -0.01, look.snout === 'long' ? 0.76 : 0.58], [1.1, 0.8, 0.7]));

  const ears: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    let e: THREE.Object3D | null = null;
    const skin = (inner: (y: number) => boolean) => (x: number, y: number, z: number) => (z > 0.07 && inner(y) && abs(x) < 0.16 ? m.pink : m.fur);
    if (look.ears === 'round') e = k.group([0.46 * s, 0.5, -0.02], k.ball(0.25, m.fur, [0, 0.04, 0], [1, 1, 0.45]), k.ball(0.16, m.pink, [0, 0.03, 0.09], [1, 1, 0.3]));
    if (look.ears === 'tiny') e = k.group([0.44 * s, 0.5, 0], k.ball(0.17, m.fur, [0, 0, 0], [1, 1, 0.6]), k.ball(0.09, m.pink, [0, 0, 0.1], [1, 1, 0.4]));
    if (look.ears === 'long') e = k.group([0.2 * s, 0.5, -0.05], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.04 * s, 0.4, 0], 0.12, 0.16), S.limb([0.04 * s, 0.4, 0], [0.12 * s, 0.76, -0.02], 0.16, 0.08)), skin((y) => y > 0.08), [[-0.4, -0.25, -0.3], [0.4, 1, 0.3]], 0.04));
    if (look.ears === 'point') e = k.group([0.36 * s, 0.48, 0], k.sdf(S.limb([0, 0, 0], [0.09 * s, 0.34, 0], 0.2, 0.04), skin(() => true), [[-0.4, -0.25, -0.3], [0.4, 0.5, 0.3]], 0.04));
    if (look.ears === 'tuft') e = k.group([0.36 * s, 0.5, 0], k.sdf(S.limb([0, 0, 0], [0.2 * s, 0.32, 0], 0.15, 0.03), m.dark, [[-0.4, -0.25, -0.3], [0.4, 0.5, 0.3]], 0.04));
    if (look.ears === 'droop') e = k.group([0.6 * s, 0.2, 0.05], k.sdf(S.limb([0, 0, 0], [0.24 * s, -0.12, 0], 0.13, 0.1), m.dark, [[-0.5, -0.4, -0.3], [0.5, 0.3, 0.3]], 0.04));
    if (e) { head.add(e); ears.push(e); }
  }
  if (look.spikes) {
    const quill = k.mat('#7a4a48'), tip = k.mat('#b98466');
    const coat = (rad: V3, n: number, len: number) => {
      const g = k.group();
      for (let i = 0; i < n; i++) {
        const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(a) * q, y, sin(a) * q);
        if (d.z > 0.2 || (d.z > -0.15 && d.y < 0.35) || d.y < -0.75) continue;
        const c = k.tube(0.13, 0.02, len, (_x, h) => (h > len * 0.62 ? tip : quill), [d.x * rad[0], d.y * rad[1], d.z * rad[2]], 9);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().add(new THREE.Vector3(0, 0.1, -0.35)).normalize());
        g.add(c);
      }
      return g;
    };
    const hood = coat([0.6, 0.55, 0.52], 80, 0.32); hood.position.y = 0.1; head.add(hood, k.ball(0.62, quill, [0, 0.13, -0.09], [1.02, 0.92, 0.9])); body.add(coat([0.36, 0.38, 0.3], 44, 0.26));
  }
  if (look.wool) {
    const wool = k.mat('#fff6e6'), puff = Array.from({ length: 26 }, (_, i) => { const y = 1 - ((i + 0.5) / 26) * 2, a = i * 2.4, q = Math.sqrt(1 - y * y); return [cos(a) * q, y, sin(a) * q] as V3; });
    for (const [x, y, z] of puff) { if (y > -0.7) body.add(k.ball(0.2, wool, [x * 0.38, y * 0.36, z * 0.34])); if (y > 0.25 || z < -0.3) head.add(k.ball(0.22, wool, [x * 0.55, 0.16 + y * 0.48, z * 0.48 - 0.03])); }
  }
  let tail: THREE.Group | null = null;
  if (look.tail === 'ball') tail = k.group([0, -0.12, -0.4], k.ball(0.17, m.belly));
  if (look.tail === 'thin') tail = k.group([0, -0.25, -0.33], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.1, 0.02, -0.35], 0.06), S.limb([0.1, 0.02, -0.35], [0.2, 0.35, -0.5], 0.06, 0.04)), m.pink, [[-0.3, -0.2, -0.7], [0.4, 0.5, 0.2]], 0.04));
  if (look.tail === 'long') tail = k.group([0, -0.2, -0.3], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.05, 0.05, -0.35], 0.1), S.limb([0.05, 0.05, -0.35], [0.12, 0.55, -0.45], 0.1, 0.08)), m.fur, [[-0.3, -0.2, -0.7], [0.4, 0.75, 0.2]], 0.04));
  if (look.tail === 'ring') tail = k.group([0, -0.15, -0.3], k.sdf(S.limb([0, 0, 0], [0.08, 0.36, -0.42], 0.15, 0.17), (_x, y) => (sin(y * 24) > 0 ? m.dark : m.fur), [[-0.4, -0.3, -0.8], [0.4, 0.7, 0.3]], 0.04));
  if (tail) body.add(tail);

  const foot = (s: number) => k.group([0.19 * s, 0.13, 0.02], k.ball(0.16, m.dark, [0, 0, 0.05], [0.95, 0.8, 1.25])), feet = [foot(-1), foot(1)];
  const arm = (s: number) => k.group([0.37 * s * r, 0.68, 0.06], k.sdf(S.limb([0, 0, 0], [0.09 * s, -0.24, 0.1], 0.115, 0.125), (_x, y) => (y < -0.2 ? m.dark : m.fur), [[-0.4, -0.5, -0.3], [0.4, 0.3, 0.4]])), arms = [arm(-1), arm(1)];
  look.wear?.(k, body, head, m);
  const inner = k.group([0, 0, 0], body, head, ...feet, ...arms), root = k.group([0, 0, 0], inner);
  root.scale.setScalar(look.size ?? 1);

  const pose = (p: Pose) => {
    const { a, clip, frame } = p, s = sin(a), c = cos(a);
    inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.set(1, 1, 1);
    head.position.set(0, 1.12, 0.03); head.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
    feet.forEach((f, i) => { f.position.set(0.19 * (i ? 1 : -1), 0.13, 0.02); f.rotation.x = 0; });
    arms.forEach((x) => x.rotation.set(0, 0, 0)); lids.forEach((l) => l.scale.set(0.9 * 0.115, 1.35 * 0.115, 0.45 * 0.115));
    const wag = (n: number) => { if (tail) tail.rotation.set(0, s * n, 0); }, flop = (n: number) => ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * n; });
    flop(0); wag(0.25);
    const blink = () => lids.forEach((l) => { l.scale.y = 0.025; });
    if (clip === 'walk') {
      const hop = abs(s) * 0.12;
      inner.position.y = hop; inner.rotation.set(0.1, 0, s * 0.07); head.rotation.z = -s * 0.07; head.position.y = 1.12 - abs(c) * 0.04;
      feet.forEach((f, i) => { const q = a + i * PI; f.position.z = sin(q) * 0.24; f.position.y = 0.13 + max(0, cos(q)) * 0.17 - hop; f.rotation.x = -cos(q) * 0.5; });
      arms.forEach((x, i) => { x.rotation.x = sin(a + (i ? 0 : PI)) * 0.7; }); flop(abs(s) * 0.12);
      return;
    }
    if (clip === 'sit' || clip === 'eat' || clip === 'joy') {
      feet.forEach((f, i) => { f.position.set(0.19 * (i ? 1 : -1), 0.24, 0.34 + (i ? s : -s) * 0.03); f.rotation.x = -0.9; });
      arms.forEach((x) => { x.rotation.x = -0.55; });
    }
    if (clip === 'sit' || clip === 'idle') { body.scale.set(1 - s * 0.02, 1 + s * 0.02, 1 - s * 0.02); head.position.y = 1.12 + s * 0.03; head.rotation.z = c * 0.03; if (frame === 3) blink(); }
    if (clip === 'eat') { head.rotation.x = 0.12 + s * 0.12; head.position.y = 1.08 + s * 0.03; head.scale.set(1, 1, 1); arms.forEach((x, i) => { x.rotation.x = -1.35 + (i ? s : -s) * 0.35; }); if (frame % 2) blink(); wag(0.6); }
    if (clip === 'joy') { inner.position.y = abs(s) * 0.16; inner.scale.set(1 - abs(s) * 0.04, 1 + abs(s) * 0.07, 1); arms.forEach((x, i) => x.rotation.set(-0.3, 0, (i ? 1 : -1) * (2.2 + s * 0.4))); head.rotation.z = s * 0.12; blink(); flop(-abs(s) * 0.2); wag(0.9); }
    if (clip === 'work') { arms.forEach((x, i) => x.rotation.set(-1.25 + (i ? s : c) * 0.3, 0, (i ? -1 : 1) * (0.2 + c * 0.15))); body.rotation.z = s * 0.04; head.rotation.set(0.12, 0, -s * 0.06); }
  };
  return { root, pose, body, head, arms, m };
}

/* ------------------------------------------------ clothes */
export const wear = {
  scarf: (k: Kit, body: THREE.Group, color: string) => { const t = k.torus(0.33, 0.12, k.mat(color, { weight: 1.6 }), [0, 0.26, 0.05]); t.rotation.x = PI / 2; body.add(t, k.ball(0.11, k.mat(color), [0.2, 0.08, 0.34], [0.8, 1.6, 0.5])); },
  apron: (k: Kit, body: THREE.Group, color: string, trim = '#ffffff', r = 1) => {
    const hem = k.mat(trim), cloth = k.mat(color, { weight: 1.4 });
    body.add(k.sdf(S.cut(S.egg(0, -0.07, 0.03, 0.47 * r, 0.45, 0.43 * r), S.box(0, 0, -0.42, 1, 1, 0.52)), (_x, y) => (y < -0.3 ? hem : cloth), [[-0.75, -0.6, -0.5], [0.75, 0.6, 0.7]], 0.04));
  },
  bow: (k: Kit, at: V3, color: string, s = 1) => { const m = k.mat(color, { weight: 1.8 }); return k.group(at, k.ball(0.13 * s, m, [-0.13 * s, 0, 0], [1.1, 0.8, 0.5]), k.ball(0.13 * s, m, [0.13 * s, 0, 0], [1.1, 0.8, 0.5]), k.ball(0.07 * s, m, [0, 0, 0.04])); },
  cap: (k: Kit, head: THREE.Group, color: string, brim: string) => head.add(k.ball(0.42, k.mat(color), [0, 0.5, 0.02], [1, 0.62, 1]), k.ball(0.34, k.mat(brim), [0, 0.42, 0.36], [1, 0.16, 0.8])),
  chef: (k: Kit, head: THREE.Group, color = '#fffaf0', band = '#e58a7b') => { const w = k.mat(color); head.add(k.tube(0.3, 0.32, 0.2, k.mat(band), [0, 0.5, 0], 20), k.ball(0.24, w, [-0.2, 0.84, 0.02]), k.ball(0.24, w, [0.2, 0.84, 0.02]), k.ball(0.27, w, [0, 0.9, 0.02]), k.ball(0.24, w, [0, 0.8, -0.16])); },
  hat: (k: Kit, head: THREE.Group, color: string, band: string) => { const c = k.mat(color), b = k.mat(band); head.add(k.tube(0.62, 0.6, 0.06, c, [0, 0.48, 0], 24), k.tube(0.34, 0.3, 0.3, (_x, y) => (y < 0.1 ? b : c), [0, 0.52, 0], 20)); },
  beanie: (k: Kit, head: THREE.Group, color: string, trim: string) => head.add(k.ball(0.5, k.mat(color), [0, 0.42, -0.02], [1, 0.75, 1]), k.ball(0.15, k.mat(trim), [0, 0.86, -0.02]), k.tube(0.52, 0.5, 0.16, k.mat(trim), [0, 0.32, -0.02], 24)),
  glasses: (k: Kit, head: THREE.Group, color: string) => { const m = k.mat(color, { flat: true, weight: 2 }); for (const s of [-1, 1]) head.add(k.torus(0.18, 0.035, m, [0.28 * s, 0.1, 0.55])); head.add(k.box(0.2, 0.04, 0.04, m, [0, 0.12, 0.6])); },
};
