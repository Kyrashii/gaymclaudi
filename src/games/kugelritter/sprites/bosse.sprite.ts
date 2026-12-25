import { S, sheet, type Kit, type Pose } from '@sprites';
import { crown, face, squash } from './parts';

const { sin, cos, PI, abs, max } = Math;
type Live = { root: ReturnType<Kit['group']>; pose(p: Pose): void };
/** The count and his mirror images differ by the nose alone. */
function count(k: Kit, noseColor: string): Live {
    const fur = k.mat('#5a4a86'), cape = k.mat('#3a2c5c'), lining = k.mat('#c8405e'), pale = k.mat('#e6d8f4'), nose = k.mat(noseColor, { weight: 4, glow: 0.5 }), fang = k.mat('#ffffff', { weight: 3, flat: true }), cap = k.mat('#8fb4e8'), pom = k.mat('#fff6e0');
    const root = k.group(), g = k.group([0, 0.75, 0]);
    g.add(k.sdf(S.melt(0.14, S.egg(0, 0, 0, 0.52, 0.5, 0.42), S.limb([-0.32, 0.36, 0], [-0.52, 0.82, 0], 0.17, 0.04), S.limb([0.32, 0.36, 0], [0.52, 0.82, 0], 0.17, 0.04)), (_x, y, z) => (z > 0.2 && y < 0.16 ? pale : fur), [[-0.8, -0.7, -0.6], [0.8, 1, 0.6]]));
    g.add(face(k, { x: 0.2, y: 0.08, z: 0.38, r: 0.115, sleepy: fur }), k.ball(0.1, nose, [0, -0.06, 0.46]));
    for (const s of [-1, 1]) g.add(k.tube(0.05, 0.005, 0.14, fang, [0.09 * s, -0.17, 0.4], 6)); g.children.slice(-2).forEach((f) => (f.rotation.x = PI));
    const mouth = k.ball(0.14, k.mat('#7a2a4a', { weight: 2 }), [0, -0.24, 0.37], [1, 1.2, 0.4]); g.add(mouth);
    const wings = [-1, 1].map((s) => { const w = k.group([0.4 * s, 0.05, -0.05]); w.add(k.sdf(S.cut(S.cut(S.egg(0.52 * s, 0, 0, 0.66, 0.5, 0.07), S.ball(0.36 * s, -0.62, 0, 0.32)), S.ball(0.88 * s, -0.5, 0, 0.3)), (_x, _y, z) => (z > 0 ? lining : cape), [[-1.3, -0.65, -0.15], [1.3, 0.65, 0.15]], 0.045)); g.add(w); return w; });
    const c = k.group([0, 0.46, 0], k.lathe([[0.4, 0], [0.4, 0.09], [0.28, 0.26], [0.08, 0.5]], (_x, y) => (y < 0.09 ? pom : cap)), k.ball(0.12, pom, [0.1, 0.52, 0])), cr = k.group([-0.12, 0.6, 0.08], crown(k, '#b060ff', 0.2)); g.add(c, cr); root.add(g);
    return { root, pose: ({ clip, a }) => { g.position.y = 0.75 + sin(a) * 0.1; wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (clip === 'nap' ? 1 : 0.15 + sin(a) * 0.55); }); mouth.visible = clip === 'act' || clip === 'nap'; mouth.scale.setScalar(0.14 * (clip === 'act' ? 1.5 : 1)); g.rotation.z = clip === 'hurt' ? sin(a * 2) * 0.3 : clip === 'nap' ? 0.1 : 0; cr.position.y = 0.6 + (clip === 'hurt' ? max(0, sin(a)) * 0.4 : 0); } };
  }
/** idle, hurt, act and nap for everyone. */
export const BOSSES: Record<string, (k: Kit) => Live> = {
  maulwurf(k) {
    const fur = k.mat('#5d5078'), pale = k.mat('#8a7aa4'), nose = k.mat('#f29aa0', { weight: 2.4 }), claw = k.mat('#ffe6c4', { weight: 1.5 }), earth = k.mat('#8a5f4c'), earth2 = k.mat('#a87858');
    const g = k.group([0, 0.35, 0]), root = k.group();
    root.add(k.sdf(S.melt(0.2, S.egg(0, 0, 0, 1.12, 0.3, 0.95), S.ball(-0.75, 0.1, 0.3, 0.3), S.ball(0.8, 0.1, 0.15, 0.3), S.ball(0.3, 0.06, 0.72, 0.28)), (x, _y, z) => (sin(x * 9) * sin(z * 8) > 0.45 ? earth2 : earth), [[-1.3, -0.35, -1.1], [1.3, 0.55, 1.15]], 0.07));
    g.add(k.sdf(S.melt(0.2, S.egg(0, 0.4, 0, 0.66, 0.72, 0.58), S.limb([0, 0.62, 0.35], [0, 0.55, 0.82], 0.3, 0.14)), (_x, y, z) => (z > 0.3 && y < 0.45 ? pale : fur), [[-0.9, -0.5, -0.8], [0.9, 1.3, 1.1]]), k.ball(0.15, nose, [0, 0.58, 0.93]));
    g.add(face(k, { x: 0.27, y: 0.78, z: 0.46, r: 0.105 }));
    const c = k.group([0.05, 1.05, 0], crown(k, '#4fd08a', 0.3)); g.add(c);
    const paws = [-1, 1].map((s) => { const p = k.group([0.62 * s, 0.25, 0.45], k.ball(0.25, nose, [0, 0, 0], [1.1, 0.7, 1])); for (let i = 0; i < 3; i++) p.add(k.ball(0.09, claw, [(i - 1) * 0.15, -0.02, 0.24], [0.7, 0.7, 1.4])); g.add(p); return p; });
    root.add(g);
    return { root, pose: ({ clip, a, t }) => { squash(g, clip === 'nap' ? 0.72 + sin(a) * 0.05 : 1 + sin(a) * 0.04); g.position.y = clip === 'act' ? 0.35 - t * 1.6 : clip === 'nap' ? 0.12 : 0.35; g.rotation.z = clip === 'hurt' ? sin(a * 2) * 0.22 : 0; c.position.y = 1.05 + (clip === 'hurt' ? abs(sin(a)) * 0.35 : 0); c.rotation.z = clip === 'nap' ? 0.5 : 0.08; paws.forEach((p, i) => (p.rotation.x = clip === 'act' ? -0.8 : sin(a + i * PI) * 0.18)); } };
  },
  kroete(k) {
    const skin = k.mat('#7fae58'), dark = k.mat('#5b8a50'), pale = k.mat('#f0e6b0'), lip = k.mat('#e8799a', { weight: 1.7 }), leaf = k.mat('#4c9a78'), leafRim = k.mat('#9cd08a');
    const root = k.group(), g = k.group([0, 0.14, 0]);
    root.add(k.sdf(S.egg(0, 0, 0, 1.45, 0.1, 1.2), (x, _y, z) => (Math.hypot(x / 1.45, z / 1.2) > 0.88 ? leafRim : leaf), [[-1.6, -0.2, -1.4], [1.6, 0.2, 1.4]], 0.07));
    g.add(k.sdf(S.melt(0.25, S.egg(0, 0.52, 0, 1, 0.62, 0.82), S.ball(-0.45, 1.08, 0.25, 0.27), S.ball(0.45, 1.08, 0.25, 0.27)), (x, y, z) => (z > 0.35 && y < 0.5 ? pale : sin(x * 6 + 1) * sin(z * 6) * sin(y * 7) > 0.35 ? dark : skin), [[-1.25, -0.25, -1], [1.25, 1.5, 1.05]], 0.06));
    g.add(face(k, { x: 0.45, y: 1.12, z: 0.47, r: 0.14, blush: null }));
    const mouth = k.ball(0.45, lip, [0, 0.62, 0.72], [1.3, 0.13, 0.3]); g.add(mouth);
    for (const s of [-1, 1]) g.add(k.ball(0.13, k.mat('#f4a08a', { weight: 1.5 }), [0.66 * s, 0.75, 0.6], [1, 0.6, 0.5]), k.ball(0.3, dark, [0.85 * s, 0.14, 0.4], [1, 0.5, 1.3]));
    const tongue = k.ball(0.2, lip, [0, 0.58, 0.95], [1, 0.5, 1.7]); g.add(tongue);
    const c = k.group([0, 1.12, 0], crown(k, '#4a90e8', 0.32)); g.add(c); root.add(g);
    return { root, pose: ({ clip, a }) => { squash(g, clip === 'nap' ? 0.84 + sin(a) * 0.06 : clip === 'hurt' ? 0.8 + abs(sin(a)) * 0.3 : 1 + sin(a) * 0.05); mouth.scale.y = clip === 'act' ? 0.17 : 0.06; tongue.visible = clip === 'act'; c.rotation.z = clip === 'nap' ? 0.4 : sin(a) * 0.06; c.position.y = 1.12 + (clip === 'hurt' ? abs(sin(a)) * 0.35 : 0); } };
  },
  kuckuck(k) {
    const wood = k.mat('#a8694a'), wood2 = k.mat('#7f4a40'), roofM = k.mat('#c0504e'), dial = k.mat('#fff0cc'), hand = k.mat('#4a3448', { weight: 2, flat: true }), leaf = k.mat('#6fa05c'), bird = k.mat('#4fb0c0'), chest = k.mat('#ffe2a0'), beak = k.mat('#f3a03f', { weight: 2 });
    const root = k.group();
    root.add(k.box(1.5, 1.35, 0.8, (x, y) => (abs(x) > 0.62 || abs(y) > 0.56 ? wood2 : wood), [0, 0.72, -0.15]));
    for (const s of [-1, 1]) { const r = k.box(1.25, 0.18, 1.1, roofM, [0.5 * s, 1.72, -0.1]); r.rotation.z = -s * 0.68; root.add(r); root.add(k.ball(0.15, leaf, [0.72 * s, 0.2, 0.3], [1.3, 0.7, 0.6]), k.ball(0.15, leaf, [0.8 * s, 1.1, 0.25], [0.7, 1.3, 0.6])); }
    const d = k.tube(0.4, 0.4, 0.08, (x, _y, z) => (Math.hypot(x, z) > 0.33 ? wood2 : dial), [0, 0.42, 0.25], 24); d.rotation.x = PI / 2; root.add(d);
    const h1 = k.group([0, 0.42, 0.37], k.box(0.05, 0.28, 0.03, hand, [0, 0.12, 0])), h2 = k.group([0, 0.42, 0.37], k.box(0.05, 0.2, 0.03, hand, [0, 0.08, 0])); root.add(h1, h2);
    const door = k.group([0, 1.12, 0.26], k.box(0.62, 0.62, 0.06, wood2), k.ball(0.05, beak, [0.18, 0, 0.06])); root.add(door);
    const b = k.group([0, 1.1, 0.55], k.sdf(S.melt(0.1, S.ball(0, 0.04, 0, 0.36), S.egg(0, -0.18, -0.05, 0.32, 0.28, 0.34)), (_x, y, z) => (z > 0.1 && y < -0.05 ? chest : bird), [[-0.5, -0.6, -0.5], [0.5, 0.5, 0.5]], 0.045), face(k, { x: 0.16, y: 0.1, z: 0.29, r: 0.09 }));
    const bk = k.tube(0.1, 0.01, 0.28, beak, [0, -0.02, 0.3], 8); bk.rotation.x = PI / 2; b.add(bk);
    const c = k.group([0, 0.36, 0], crown(k, '#ffb02e', 0.22)); b.add(c); root.add(b);
    return { root, pose: ({ clip, a, t }) => { const out = clip === 'idle' || clip === 'hurt'; b.visible = out || clip === 'act'; door.visible = !b.visible; b.position.z = clip === 'act' ? 0.2 + t * 0.4 : 0.55 + sin(a) * 0.06; b.position.y = 1.1 + (out ? abs(sin(a)) * 0.08 : 0); b.rotation.z = clip === 'hurt' ? sin(a * 2) * 0.35 : 0; c.position.y = 0.36 + (clip === 'hurt' ? abs(sin(a)) * 0.3 : 0); h1.rotation.z = -a; h2.rotation.z = -a / 2; root.rotation.z = clip === 'nap' ? sin(a) * 0.03 : 0; } };
  },
  graf: (k) => count(k, '#ff5a6e'),
  trug: (k) => count(k, '#cfc6ee'),
  elster(k) {
    const black = k.mat('#2f3560'), blue = k.mat('#4a7ad0'), white = k.mat('#fbf6ff'), beak = k.mat('#ffb84a', { weight: 1.8 }), teal = k.mat('#58c8c0'), pearl = k.mat('#ffd3ec', { weight: 2, glow: 0.2 }), foot = k.mat('#e08a4a'), dizzy = k.mat('#ffe27a', { glow: 1, flat: true, weight: 2 });
    const root = k.group(), g = k.group([0, 0.2, 0]), head = k.group([0, 1, 0.16]);
    g.add(k.sdf(S.melt(0.18, S.egg(0, 0.42, 0, 0.6, 0.55, 0.5), S.limb([0, 0.7, 0.05], [0, 0.95, 0.12], 0.36, 0.34)), (x, y, z) => (y < 0.52 && y > 0.02 && (z > 0.05 || abs(x) > 0.5) ? white : black), [[-0.85, -0.3, -0.75], [0.85, 1.45, 0.75]], 0.05));
    const tail = k.group([0, 0.3, -0.4]); for (const s of [-1, 0, 1]) { const f = k.sdf(S.egg(0, 0, -0.45, 0.13, 0.05, 0.55), s ? blue : teal, [[-0.25, -0.15, -1.1], [0.25, 0.15, 0.2]], 0.04); f.rotation.set(0.75, s * 0.35, 0); tail.add(f); } g.add(tail);
    head.add(k.ball(0.52, black, [0, 0, 0], [1.05, 0.95, 0.9]));
    for (const s of [-1, 1]) head.add(k.ball(0.25, white, [0.25 * s, 0.05, 0.36], [0.95, 1.1, 0.5]));
    const eyes = face(k, { x: 0.22, y: 0.04, z: 0.5, r: 0.14, blush: null }); head.add(eyes);
    const bk = k.tube(0.13, 0.015, 0.4, beak, [0, -0.16, 0.44], 10); bk.rotation.x = PI / 2 + 0.12; head.add(bk);
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; g.add(k.ball(0.075, pearl, [sin(a) * 0.42, 0.68 - cos(a) * 0.1, 0.02 + cos(a) * 0.45])); }
    const wings = [-1, 1].map((s) => { const w = k.group([0.5 * s, 0.62, -0.05]); w.add(k.sdf(S.cut(S.egg(0.5 * s, 0, 0, 0.62, 0.36, 0.07), S.ball(0.5 * s, -0.52, 0, 0.36)), (x) => (abs(x) > 0.78 ? white : abs(x) > 0.42 ? blue : black), [[-1.25, -0.5, -0.15], [1.25, 0.5, 0.15]], 0.045)); g.add(w); return w; });
    for (const s of [-1, 1]) g.add(k.ball(0.13, foot, [0.2 * s, -0.12, 0.2], [1, 0.5, 1.5]));
    const c = k.group([0.06, 0.44, 0], crown(k, '#9ff0ff', 0.23)); head.add(c); g.add(head); root.add(g);
    const stars = k.group([0, 1.62, 0.15]); for (let i = 0; i < 4; i++) { const m = k.cookie([[0, 0.15], [0.045, 0.045], [0.15, 0], [0.045, -0.045], [0, -0.15], [-0.045, -0.045], [-0.15, 0], [-0.045, 0.045]], 0.05, dizzy, [cos((i * PI) / 2) * 0.62, 0, sin((i * PI) / 2) * 0.5], 0); stars.add(m); } root.add(stars);
    return { root, pose: ({ clip, a }) => { stars.visible = clip === 'dizzy'; stars.rotation.y = a / 4; const flap = clip === 'act' ? sin(a) * 0.95 : clip === 'nap' || clip === 'dizzy' ? -0.75 : sin(a) * 0.45; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * flap; }); g.position.y = clip === 'nap' || clip === 'dizzy' ? 0.05 : 0.2 + cos(a) * 0.08; head.rotation.z = clip === 'hurt' ? sin(a * 2) * 0.3 : clip === 'dizzy' ? sin(a) * 0.22 : clip === 'nap' ? 0.25 : sin(a) * 0.05; head.position.y = clip === 'nap' ? 0.82 : 1; c.position.y = 0.44 + (clip === 'hurt' ? abs(sin(a)) * 0.35 : 0); c.rotation.z = clip === 'nap' || clip === 'dizzy' ? -0.35 : 0; tail.rotation.x = sin(a) * 0.1; eyes.scale.y = clip === 'nap' ? 0.25 : 1; eyes.position.y = clip === 'nap' ? 0.02 : 0; } };
  },
  drache(k) {
    const skin = k.mat('#e0604e'), dark = k.mat('#a83e50'), belly = k.mat('#ffd79a'), horn = k.mat('#ffeccc', { weight: 1.4 }), spike = k.mat('#f2a04a'), fire = k.mat(['#f0693a', '#ff9d3d', '#ffc95a', '#fff0a8', '#ffffff'], { glow: 1, soft: true }), pearl = k.mat('#fff6ec', { weight: 2 });
    const root = k.group(), g = k.group([0, 0.35, 0]), head = k.group([0, 0.92, 0.4]);
    g.add(k.sdf(S.melt(0.24, S.egg(0, 0.1, -0.2, 0.95, 0.55, 0.75), S.limb([0, 0.3, 0], [0, 0.85, 0.3], 0.42, 0.33)), (_x, y, z) => (z > 0.3 && y < 0.7 ? belly : skin), [[-1.2, -0.55, -1.1], [1.2, 1.3, 0.85]], 0.06));
    head.add(k.sdf(S.melt(0.16, S.egg(0, 0.1, 0, 0.56, 0.46, 0.48), S.egg(0, -0.08, 0.42, 0.36, 0.25, 0.32)), (_x, y, z) => (y < -0.14 && z > 0.1 ? belly : skin), [[-0.75, -0.5, -0.65], [0.75, 0.75, 0.9]], 0.05), face(k, { x: 0.27, y: 0.2, z: 0.4, r: 0.125, blush: '#ff9a7a' }));
    for (const s of [-1, 1]) { head.add(k.sdf(S.melt(0.05, S.limb([0.32 * s, 0.42, -0.1], [0.55 * s, 0.75, -0.25], 0.12, 0.08), S.limb([0.55 * s, 0.75, -0.25], [0.5 * s, 1.02, -0.2], 0.08, 0.02)), horn, [[-0.8, 0.25, -0.5], [0.8, 1.15, 0.15]], 0.04), k.ball(0.055, dark, [0.13 * s, 0.03, 0.71]), k.ball(0.09, pearl, [0.52 * s, -0.05, 0.05])); }
    for (let i = 0; i < 4; i++) g.add(k.tube(0.14, 0.01, 0.3, spike, [0, 0.62 - i * 0.02, -0.25 - i * 0.22], 8));
    const mouth = k.ball(0.2, fire, [0, -0.24, 0.62], [1, 0.7, 0.8]); head.add(mouth);
    const wings = [-1, 1].map((s) => { const w = k.group([0.7 * s, 0.4, -0.3]); w.add(k.sdf(S.cut(S.egg(0.5 * s, 0.25, 0, 0.62, 0.5, 0.07), S.ball(0.6 * s, -0.4, 0, 0.42)), (x, y) => (abs(((Math.atan2(y + 0.2, abs(x)) * 5 + 9) % 1) - 0.5) < 0.13 ? dark : spike), [[-1.25, -0.4, -0.15], [1.25, 0.9, 0.15]], 0.045)); g.add(w); return w; });
    const c = k.group([0, 0.5, 0.02], crown(k, '#ff3f5e', 0.27)); head.add(c); g.add(head); root.add(g);
    return { root, pose: ({ clip, a }) => { head.position.y = 0.92 + sin(a) * 0.05 - (clip === 'nap' ? 0.38 : 0); head.rotation.x = clip === 'act' ? 0.3 : clip === 'nap' ? 0.35 : 0; head.rotation.z = clip === 'hurt' ? sin(a * 2) * 0.28 : clip === 'nap' ? 0.12 : 0; mouth.visible = clip === 'act'; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (clip === 'nap' ? -0.7 : sin(a) * 0.32))); squash(g, 1 + cos(a) * 0.025); c.position.y = 0.5 + (clip === 'hurt' ? abs(sin(a)) * 0.35 : 0); } };
  },
};
const SCALE: Record<string, number> = { maulwurf: 17, kroete: 16.5, kuckuck: 19, graf: 19, trug: 19, drache: 18, elster: 18 };
export default Object.entries(BOSSES).flatMap(([name, make]) => [
  sheet({ name, scale: SCALE[name], canvas: 80, pitch: 38, centerY: 0.8, contrast: 0.92, clips: { idle: { frames: 6, fps: 7 }, hurt: { frames: 4, fps: 12 }, act: { frames: 4, fps: 8, loop: false }, nap: { frames: 6, fps: 4 }, ...(name === 'elster' ? { dizzy: { frames: 8, fps: 8 } } : {}) }, build: (k) => make(k) }),
  ...(name === 'trug' ? [] : [sheet({ name: `boss-${name}`, standalone: true, scale: { kroete: 21, kuckuck: 23, graf: 17.5, drache: 18.5, elster: 19.5 }[name] ?? 23, canvas: 64, pitch: 15, centerY: 0.98, clips: { idle: { frames: 6, fps: 7 } }, build: (k) => make(k) })]),
]);
