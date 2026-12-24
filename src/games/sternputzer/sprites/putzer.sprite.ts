import { S, THREE, sheet, type Kit, type Rig } from '@sprites';
import type { ShipId } from '../sim/data';
import { abs, cos, face, max, sin } from './parts';

type Build = (k: Kit) => { root: THREE.Object3D; body: THREE.Object3D; pose(a: number, lean: number): void };

/** White froth that sits on the rim of whatever they fly in. */
const froth = (k: Kit, r: number, y: number, n: number, size = 0.2) => { const m = k.mat(['#9fc4ea', '#c5def5', '#eaf6ff', '#ffffff', '#ffffff'], { soft: true }), g = k.group(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.add(k.ball(size * (0.8 + ((i * 7) % 5) * 0.1), m, [cos(a) * r, y + ((i * 3) % 4) * 0.03, sin(a) * r])); } return g; };

export const PUTZER: Record<ShipId, Build> = {
  wanda(k) {
    const fur = k.mat('#8d90ad'), dark = k.mat('#4a4766'), pale = k.mat('#f4eee6'), wood = k.mat('#c98a5a'), band = k.mat('#6fd0d8'), nose = k.mat('#2b1d33', { flat: true, weight: 3 }), brushM = k.mat('#ffcf5c'), scarf = k.mat('#ff6f7d');
    const body = k.group();
    body.add(k.lathe([[0, -0.72], [0.62, -0.72], [0.7, -0.54], [0.76, -0.54], [0.79, -0.38], [0.74, -0.38], [0.83, -0.04], [0.93, -0.03], [0.93, 0.14], [0.8, 0.14], [0.72, -0.1], [0, -0.1]], (_x, y) => ((y > -0.53 && y < -0.38) || y > -0.03 ? band : wood), [0, 0, 0], 26), froth(k, 0.7, 0.16, 11));
    const head = k.group([0, 0.72, 0.05]);
    head.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.56, 0.46, 0.46), S.egg(0, -0.12, 0.36, 0.2, 0.15, 0.2), S.ball(0.4, -0.1, 0.05, 0.2), S.ball(-0.4, -0.1, 0.05, 0.2)), (x, y, z) => (z > 0.34 && y < 0 && abs(x) < 0.24 ? pale : z > 0.12 && abs(y - 0.02 + abs(x) * 0.22) < 0.16 && abs(x) > 0.05 ? dark : z > 0.05 && y > 0.12 && y < 0.24 && abs(x) > 0.08 ? pale : fur), [[-0.8, -0.6, -0.65], [0.8, 0.65, 0.75]], 0.04));
    for (const s of [-1, 1]) head.add(k.ball(0.19, fur, [0.4 * s, 0.42, -0.02], [1, 1.1, 0.6]), k.ball(0.11, pale, [0.4 * s, 0.42, 0.09], [1, 1.1, 0.5]));
    head.add(face(k, { x: 0.22, y: 0.03, z: 0.42, r: 0.105, color: '#1c1428', blush: null, mouth: null }), k.ball(0.075, nose, [0, -0.06, 0.57]));
    body.add(k.ball(0.42, fur, [0, 0.22, 0], [1, 0.9, 0.85]), k.torus(0.34, 0.1, scarf, [0, 0.36, 0.02])); body.children[body.children.length - 1].rotation.x = Math.PI / 2;
    const tail = k.group([0, 0.2, -0.72], ...[0, 1, 2, 3, 4].map((i) => k.ball(0.29 - i * 0.02, i % 2 ? dark : i ? pale : fur, [0, 0.06 - i * 0.06 + i * i * 0.05, -i * 0.24])));
    const brush = k.group([0.78, 0.34, 0.2], k.tube(0.06, 0.06, 0.6, wood, [0, 0, 0], 8), k.box(0.34, 0.14, 0.2, wood, [0, 0.64, 0]), k.box(0.3, 0.16, 0.16, brushM, [0, 0.78, 0]), k.ball(0.14, dark, [0, 0.08, 0]));
    body.add(head, tail, brush);
    return { root: k.group([0, -0.2, 0], body), body, pose(a, lean) { head.position.y = 0.72 + sin(a) * 0.03; tail.rotation.y = sin(a) * 0.3 - lean * 0.7; brush.rotation.z = -0.25 + sin(a) * 0.14; } };
  },
  frieda(k) {
    const yellow = k.mat('#ffd447'), beak = k.mat('#ff8b3d'), cap = k.mat('#7fd4f2'), dot = k.mat('#ffffff', { weight: 1.4 }), hem = k.mat('#ff8fb0'), ringM = k.mat('#ff7f8f'), white = k.mat('#fff4e6');
    const body = k.group();
    body.add(k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.72, 0.5, 0.82), S.limb([0, 0.1, -0.6], [0, 0.42, -0.98], 0.24, 0.1)), yellow, [[-1, -0.75, -1.3], [1, 0.75, 1.05]]));
    const ring = k.geo(new THREE.TorusGeometry(0.86, 0.23, 12, 30), (x, y) => (Math.floor((Math.atan2(y, x) / Math.PI) * 4 + 8) % 2 ? ringM : white), [0, -0.2, 0]); ring.rotation.x = Math.PI / 2;
    const wings = [-1, 1].map((s) => { const m = k.group([0.62 * s, 0.14, 0], k.ball(0.36, yellow, [0.05 * s, 0, -0.1], [0.45, 0.7, 1.15])); body.add(m); return m; });
    const head = k.group([0, 0.72, 0.16]);
    head.add(k.ball(0.47, yellow), k.sdf(S.melt(0.06, S.egg(0, -0.06, 0.5, 0.24, 0.07, 0.22), S.egg(0, -0.14, 0.46, 0.18, 0.06, 0.18)), beak, [[-0.4, -0.35, 0.1], [0.4, 0.2, 0.85]], 0.035), face(k, { x: 0.2, y: 0.1, z: 0.39, r: 0.1, mouth: null }));
    head.add(k.sdf(S.egg(0, 0.24, -0.08, 0.5, 0.34, 0.5), (x, y, z) => ((Math.floor(x * 4.5 + 20) + Math.floor(z * 4.5 + 20) + Math.floor(y * 4)) % 3 === 0 ? dot : cap), [[-0.7, 0.16, -0.75], [0.7, 0.75, 0.6]], 0.045));
    const frill = k.torus(0.47, 0.08, hem, [0, 0.2, -0.06]); frill.rotation.x = Math.PI / 2 - 0.12; head.add(frill);
    body.add(ring, head);
    return { root: k.group([0, -0.15, 0], body), body, pose(a, lean) { head.rotation.z = sin(a) * 0.08; head.position.y = 0.72 + sin(a) * 0.03; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.2 + max(0, sin(a)) * 0.35 + abs(lean) * 0.4))); ring.rotation.z = a * 0.25; } };
  },
  igor(k) {
    const spine = k.mat('#8a5a4a'), tip = k.mat('#f3d9b0'), skin = k.mat('#f0c9a0'), soap = k.mat('#ff9ec4'), soapHi = k.mat('#ffd3e4'), nose = k.mat('#2b1d33', { flat: true, weight: 3 }), band = k.mat('#4fb6e8');
    const body = k.group();
    body.add(k.sdf(S.box(0, -0.42, 0, 0.86, 0.24, 0.62, 0.2), (x, y, z) => (y > -0.24 && abs(x) < 0.5 && abs(z) < 0.3 ? soapHi : soap), [[-1.05, -0.85, -0.85], [1.05, 0, 0.85]]), froth(k, 0.74, -0.6, 10, 0.17));
    const hog = k.group([0, 0.22, 0]);
    hog.add(k.ball(0.5, spine, [0, 0.05, -0.12], [1.1, 1, 1]), k.sdf(S.melt(0.14, S.egg(0, -0.04, 0.2, 0.42, 0.38, 0.36), S.limb([0, -0.08, 0.4], [0, -0.04, 0.66], 0.17, 0.07)), skin, [[-0.6, -0.55, -0.3], [0.6, 0.5, 0.9]], 0.04));
    for (let i = 0; i < 74; i++) { const h = 1 - ((i + 0.5) / 74) * 1.7, a = i * 2.39996, q = Math.sqrt(max(0, 1 - h * h)), d = new THREE.Vector3(cos(a) * q, h, sin(a) * q); if (d.z > 0.34 && d.y < 0.72) continue; const c = k.tube(0.1, 0.015, 0.34, (_x, y) => (y > 0.2 ? tip : spine), [d.x * 0.5, 0.05 + d.y * 0.46, -0.12 + d.z * 0.46], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); hog.add(c); }
    hog.add(face(k, { x: 0.18, y: 0.06, z: 0.5, r: 0.09, mouth: null }), k.ball(0.09, nose, [0, -0.02, 0.73]));
    for (const s of [-1, 1]) hog.add(k.ball(0.12, skin, [0.36 * s, 0.34, 0.26], [1, 1, 0.6]), k.ball(0.13, band, [0.46 * s, -0.22, 0.34]));
    body.add(hog);
    return { root: k.group([0, 0, 0], body), body, pose(a) { hog.position.y = 0.22 + abs(sin(a)) * 0.05; hog.rotation.z = sin(a) * 0.05; } };
  },
  okta(k) {
    const skin = k.mat('#b78af0'), belly = k.mat('#e3c8ff'), pail = k.mat('#4f9be0'), rim = k.mat('#cfe9ff'), cloth = k.mat('#ffe07a'), cloth2 = k.mat('#ff9fb4'), bow = k.mat('#ff6f7d');
    const body = k.group();
    body.add(k.lathe([[0, -0.72], [0.52, -0.72], [0.58, -0.5], [0.61, -0.5], [0.64, -0.38], [0.62, -0.38], [0.73, -0.02], [0.8, -0.01], [0.8, 0.1], [0.68, 0.1], [0, 0]], (_x, y) => (y > -0.02 || (y > -0.5 && y < -0.38) ? rim : pail), [0, 0, 0], 26), froth(k, 0.6, 0.12, 9, 0.17));
    const head = k.group([0, 0.62, 0], k.sdf(S.melt(0.16, S.egg(0, 0.1, -0.03, 0.56, 0.54, 0.5), S.egg(0, -0.24, 0.05, 0.42, 0.26, 0.4)), (_x, y, z) => (z > 0.3 && y < -0.12 ? belly : skin), [[-0.8, -0.65, -0.75], [0.8, 0.85, 0.75]]), face(k, { x: 0.21, y: 0.04, z: 0.45, r: 0.115 }), k.ball(0.15, bow, [0.28, 0.58, 0.1], [1.1, 0.8, 0.6]), k.ball(0.15, bow, [0.5, 0.5, 0.1], [1.1, 0.8, 0.6]));
    const arms = [0, 1, 2, 3, 4, 5].map((i) => { const s = i % 2 ? 1 : -1, r = Math.floor(i / 2), m = k.group([0.6 * s, 0.08, 0.35 - r * 0.4], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.34 * s, 0.1, 0], 0.13, 0.1), S.limb([0.34 * s, 0.1, 0], [0.52 * s, 0.36, 0], 0.1, 0.07)), skin, [[-0.75, -0.2, -0.2], [0.75, 0.55, 0.2]], 0.04)); if (r < 2) m.add(k.box(0.26, 0.24, 0.08, r ? cloth2 : cloth, [0.55 * s, 0.44, 0.02])); body.add(m); return m; });
    body.add(head);
    return { root: k.group([0, -0.15, 0], body), body, pose(a, lean) { head.scale.set(1 + sin(a) * 0.03, 1 - sin(a) * 0.05, 1 + sin(a) * 0.03); arms.forEach((m, i) => (m.rotation.z = (i % 2 ? 1 : -1) * sin(a + i * 1.05) * 0.28 - lean * 0.2)); } };
  },
  fritz(k) {
    const skin = k.mat('#7cc95a'), belly = k.mat('#eaf5b5'), sponge = k.mat('#ffc93f'), scrub = k.mat('#3fae74'), glass = k.mat('#ff9a4a'), metal = k.mat('#c3d3ea'), rubber = k.mat('#3d3a5c'), white = k.mat('#ffffff', { flat: true, weight: 2.4 }), eye = k.mat('#241a33', { flat: true, weight: 4 });
    const body = k.group(), pores = [[-0.5, 0.3], [0.1, 0.52], [0.55, 0.1], [-0.15, -0.3], [0.6, -0.5], [-0.65, -0.35]];
    const hole = k.mat('#d99a2c', { weight: 1.4 });
    body.add(k.sdf(S.box(0, -0.42, 0, 0.84, 0.3, 0.62, 0.13), (x, y, z) => (y < -0.55 ? scrub : pores.some(([a, b]) => Math.hypot(x - a, z > 0.55 ? (y + 0.35) * 2 - b * 0.4 : z - b) < 0.12) ? hole : sponge), [[-1, -0.85, -0.8], [1, 0.05, 0.8]], 0.045), froth(k, 0.76, -0.68, 9, 0.16));
    const frog = k.group([0, 0.22, 0]);
    frog.add(k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.52, 0.4, 0.44), S.egg(0, 0.24, 0.06, 0.54, 0.3, 0.42), S.ball(0.42, -0.24, 0.12, 0.2), S.ball(-0.42, -0.24, 0.12, 0.2)), (_x, y, z) => (z > 0.24 && y < 0.18 ? belly : skin), [[-0.8, -0.6, -0.65], [0.8, 0.75, 0.75]]));
    for (const s of [-1, 1]) frog.add(k.ball(0.21, skin, [0.27 * s, 0.55, 0.06]), k.ball(0.15, white, [0.27 * s, 0.57, 0.17]), k.ball(0.095, eye, [0.26 * s, 0.57, 0.28]), k.ball(0.09, k.mat('#ff9aa8', { soft: true }), [0.4 * s, 0.2, 0.42], [1.1, 0.6, 0.4]));
    const m = k.mat('#33582a', { flat: true, weight: 3 }); for (const s of [-1, 1]) { const b = k.box(0.2, 0.05, 0.06, m, [0.1 * s, 0.17, 0.5]); b.rotation.z = s * 0.35; frog.add(b); }
    const strap = k.torus(0.5, 0.06, glass, [0, 0.36, 0]); strap.rotation.x = Math.PI / 2; frog.add(strap);
    const tool = k.group([0.8, 0.1, 0.1], k.tube(0.06, 0.06, 0.95, metal, [0, -0.3, 0], 8), k.box(0.8, 0.13, 0.13, metal, [0, 0.7, 0]), k.box(0.86, 0.12, 0.06, rubber, [0, 0.8, 0]), k.ball(0.14, skin, [0, 0.02, 0])); body.add(frog, tool);
    return { root: k.group([0, -0.05, 0], body), body, pose(a, lean) { frog.scale.set(1 - sin(a) * 0.03, 1 + sin(a) * 0.05, 1); tool.rotation.z = -0.2 + sin(a) * 0.09 - lean * 0.3; } };
  },
};

const rig = (id: ShipId, menu: boolean) => (k: Kit): Rig => {
  const s = PUTZER[id](k), root = k.group([0, 0, 0], s.root);
  return { root, pose({ a, clip }) { const lean = clip === 'lean' ? 1 : 0; s.pose(a, lean); s.root.position.y = sin(a) * (menu ? 0.07 : 0.03); s.body.rotation.z = lean * (clip === 'lean' ? 0.42 : 0); s.body.rotation.x = menu ? 0 : 0.12; } };
};

export default (Object.keys(PUTZER) as ShipId[]).flatMap((id) => [
  // They fly away from us, so the game shows their backs.
  sheet({ name: id, scale: 13.5, canvas: 60, pitch: 38, centerY: 0.1, dirs: [180], clips: { idle: { frames: 4, fps: 8 }, lean: { frames: 4, fps: 8 } }, build: rig(id, false) }),
  sheet({ name: `putzer-${id}`, standalone: true, scale: 30, canvas: 84, pitch: 14, centerY: 0.2, clips: { idle: { frames: 6, fps: 7 } }, build: (k) => { const r = rig(id, true)(k); r.root.rotation.y = 0.3; return r; } }),
]);
