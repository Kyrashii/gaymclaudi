import { S, THREE, sheet, type Kit, type Pose } from '@sprites';
import { COOK_ORDER, type CookId } from '../sim/koch';
import { animal, type Fur } from './gaeste.sprite';
import { DOWN_SIDE_UP, abs, limb, sin, type V } from './parts';

/** Every cook wears a hat; how it sits is a matter of character. */
const hat = (k: Kit, at: V, s: number, tilt: number, band: string) => {
  const w = k.mat('#fffaf2'), b = k.mat(band), g = k.group(at, k.tube(0.27, 0.29, 0.2, (_x, y) => (y < 0.09 ? b : w), [0, 0, 0], 20), k.sdf(S.melt(0.1, S.egg(0, 0.32, 0, 0.36, 0.19, 0.34), S.ball(0.2, 0.36, 0.08, 0.19), S.ball(-0.2, 0.34, 0.08, 0.2), S.ball(0, 0.42, -0.08, 0.2)), w, [[-0.6, 0, -0.6], [0.6, 0.8, 0.6]], 0.045));
  g.scale.setScalar(s); g.rotation.z = tilt; return g;
};
const apron = (k: Kit, color: string, f: number) => { const w = k.mat('#fffaf2', { weight: 1.2 }), c = k.mat(color, { weight: 1.4 }); return k.sdf(S.egg(0, 0, 0.05, 0.4 * f, 0.36, 0.4 * f), (x, y) => (abs(y + 0.12) < 0.045 || (abs(x) > 0.12 && y > 0.12) ? c : w), [[-0.5 * f, -0.45, 0.16], [0.5 * f, 0.2, 0.6 * f]], 0.045); };

/** Fur, and what the right paw holds. The tool swings when somebody is served. */
const LOOKS: Record<CookId, { fur: Fur; tool(k: Kit): THREE.Group; scale: number }> = {
  minka: {
    scale: 14,
    fur: { fur: '#f2a254', belly: '#fff3e2', paws: '#fff3e2', snout: 0.1, nose: '#e8607c', eyes: { x: 0.23, y: 0.02, r: 0.105, color: '#3b2233' },
      ears: (k, m, head) => { const pink = k.mat('#ffb3bd'); for (const s of [-1, 1]) head.add(limb(k, [0.3 * s, 0.26, 0], [0.42 * s, 0.62, -0.02], 0.2, 0.03, m.fur), k.ball(0.08, pink, [0.35 * s, 0.42, 0.13], [1, 1.5, 0.5])); head.add(hat(k, [0, 0.4, 0], 0.92, -0.12, '#e84d6c')); },
      mask: (x, y, z, m) => (y < -0.04 && z > 0.12 ? m.belly : y > 0.1 && abs(Math.sin(x * 13)) > 0.8 ? m.dark : m.fur),
      tail: (k, m) => k.group([0, -0.2, -0.3], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.16, 0.12, -0.34], 0.1, 0.1), S.limb([0.16, 0.12, -0.34], [0.05, 0.52, -0.42], 0.1, 0.08)), (_x, y) => (y > 0.38 ? m.belly : m.fur), [[-0.2, -0.2, -0.6], [0.4, 0.75, 0.2]], 0.045)) },
    tool: (k) => { const iron = k.mat('#5a5878'), in1 = k.mat('#7d7b9c'), g = k.group([0, 0, 0], limb(k, [0, 0, 0], [0, 0.02, 0.42], 0.05, 0.05, k.mat('#a8693f')), k.lathe([[0.01, 0], [0.27, 0], [0.33, 0.1], [0.28, 0.1], [0.24, 0.05], [0.01, 0.05]], (x, y, z) => (Math.hypot(x, z) < 0.24 && y > 0.03 ? in1 : iron))); g.children[1].position.set(0, 0, 0.72); const p = k.mat('#ffd05a', { weight: 1.5 }); for (const [x, z] of [[0.08, 0.68], [-0.1, 0.76], [0.04, 0.84]]) g.add(k.ball(0.075, p, [x, 0.09, z])); return g; },
  },
  bruno: {
    scale: 15,
    fur: { fur: '#e8c896', belly: '#fff0d6', paws: '#c9a06a', fat: 1.26, snout: 0.14, nose: '#33222e', eyes: { x: 0.25, y: 0.06, r: 0.11, color: '#33222e' },
      ears: (k, _m, head) => { const d = k.mat('#4a3540'); for (const s of [-1, 1]) head.add(k.ball(0.19, d, [0.46 * s, 0.2, 0.04], [0.6, 1.1, 0.8])); head.add(hat(k, [0, 0.4, -0.02], 1.06, 0.1, '#5fa8d8')); },
      mask: (x, y, z, m) => (z > 0.22 && y < 0.02 && abs(x) < 0.26 ? m.fur && MUZZLE(x, y) ? m.dark : m.belly : m.fur),
      tail: (k, m) => k.group([0, 0.06, -0.46], k.torus(0.1, 0.06, m.fur, [0, 0, 0])) },
    tool: (k) => { const w = k.mat('#c98a52'), g = k.group([0, 0, 0], limb(k, [0, 0, -0.1], [0, 0.04, 0.62], 0.05, 0.05, w), k.ball(0.17, w, [0, 0.05, 0.78], [1, 0.6, 1.2]), k.ball(0.11, k.mat('#ff8fb3', { weight: 1.4 }), [0, 0.12, 0.8], [1.1, 0.5, 1.2])); return g; },
  },
  flora: {
    scale: 13.5,
    fur: { fur: '#c08a68', belly: '#ffe9d2', paws: '#ffe9d2', fat: 0.88, snout: 0.1, nose: '#e8607c', eyes: { x: 0.22, y: 0.03, r: 0.105, color: '#3b2233' },
      ears: (k, m, head) => { const pink = k.mat('#ffb3bd'); for (const s of [-1, 1]) head.add(limb(k, [0.24 * s, 0.32, -0.04], [0.42 * s, 1.0, -0.12], 0.13, 0.1, m.fur), limb(k, [0.27 * s, 0.46, 0.08], [0.41 * s, 0.94, 0], 0.055, 0.04, pink)); head.add(hat(k, [0, 0.4, 0.04], 0.8, 0.06, '#7cc06a')); },
      mask: (_x, y, z, m) => (y < -0.05 && z > 0.14 ? m.belly : m.fur),
      tail: (k, m) => k.group([0, -0.14, -0.38], k.ball(0.16, m.belly)) },
    tool: (k) => { const r = k.mat('#ef4f7c'), g = k.group([0, 0.04, 0.1], k.ball(0.15, r, [0, 0, 0]), k.ball(0.07, k.mat('#fff5f0'), [0, -0.05, 0.13]), limb(k, [0, 0.1, -0.02], [0.05, 0.36, -0.08], 0.05, 0.07, k.mat('#6fae45')), limb(k, [0, 0.1, -0.02], [-0.1, 0.32, -0.04], 0.04, 0.06, k.mats[2])); return g; },
  },
};
const MUZZLE = (x: number, y: number) => abs(x) < 0.24 && y < 0;
const APRON: Record<CookId, [string, number]> = { minka: ['#e84d6c', 1], bruno: ['#5fa8d8', 1.26], flora: ['#7cc06a', 0.88] };

function cook(k: Kit, id: CookId) {
  const L = LOOKS[id]; let arm!: THREE.Group, head!: THREE.Group;
  const m = animal({ ...L.fur, extra: (_k, parts) => { arm = parts.arms[1]; head = parts.head; const [c, f] = APRON[id]; parts.body.add(apron(k, c, f)); const t = L.tool(k); t.position.add(new THREE.Vector3(0.06, 0, 0.14)); arm.add(t); } })(k), root = k.group([0, 0, 0], m.root);
  return { root, pose(p: Pose) {
    const { clip, a } = p; // In profile the face turns a little towards us.
    root.rotation.set(0, p.yaw === 90 ? -0.62 : 0, 0); root.position.y = 0; arm.rotation.set(0, 0, 0);
    if (clip === 'schlaf') { m.face.happy(true); m.pose({ ...p, clip: 'satt' }); head.rotation.set(0.24, 0, 0.16); head.position.y = 0.9 + sin(a) * 0.025; arm.rotation.x = 0.2; return; }
    m.face.happy(clip === 'jubel');
    if (clip === 'lauf') { m.pose({ ...p, clip: 'lauf' }); return; }
    m.pose({ ...p, clip: 'lauf', a: 0 });
    if (clip === 'steht') { root.scale.set(1, 1 + sin(a) * 0.02, 1); arm.rotation.x = -0.15 + sin(a) * 0.08; }
    else if (clip === 'schlag') { root.scale.set(1, 1, 1); const s = [-1.5, -0.7, 0.5, 0.1][p.frame] ?? 0; arm.rotation.x = s; root.rotation.x = s * 0.14; }
    else { root.scale.set(1, 1, 1); root.position.y = abs(sin(a)) * 0.22; arm.rotation.x = -1.6; }
  } };
}
const walking = (id: CookId) => sheet({ name: `koch-${id}`, scale: LOOKS[id].scale, canvas: 56, pitch: 30, centerY: 0.9, dirs: DOWN_SIDE_UP, contrast: 0.95, clips: { steht: { frames: 4, fps: 4 }, lauf: { frames: 6, fps: id === 'flora' ? 15 : id === 'bruno' ? 9 : 12 }, schlag: { frames: 4, fps: 14, loop: false }, schlaf: { frames: 4, fps: 3 }, jubel: { frames: 6, fps: 10 } }, build: (k) => cook(k, id) });
const portraits = sheet({
  name: 'koeche', standalone: true, scale: 17, canvas: 40, pitch: 12, centerY: 0.92, clips: { idle: { frames: COOK_ORDER.length, fps: 1 } },
  build(k) { const all = COOK_ORDER.map((id) => { const c = cook(k, id); c.pose({ clip: 'steht', t: 0, a: 0, frame: 0, yaw: 0 }); const g = k.group([0, 0, 0], c.root); g.scale.setScalar(id === 'flora' ? 0.84 : id === 'bruno' ? 0.98 : 0.98); g.rotation.y = 0.3; return g; }); return { root: k.group([0, 0, 0], ...all), pose: ({ frame }) => all.forEach((o, i) => (o.visible = i === frame)) }; },
});
export default [...COOK_ORDER.map(walking), portraits];
