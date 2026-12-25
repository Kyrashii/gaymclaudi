import { S, THREE, type Kit } from '@sprites';
import { PI, abs, cos, face, foe, max, rope, sin, squash, type V } from './parts';

type M = ReturnType<Kit['mat']>;
const STEEL = ['#4d6a8a', '#6f93ae', '#9fc3d2', '#d3ebee', '#ffffff'], WATER = ['#4f9fd8', '#7cc3f0', '#a8e0ff', '#e0f7ff', '#ffffff'];
const FILM = ['#6f9fe0', '#9fc6f5', '#c9e4ff', '#f0faff', '#ffffff'];
/** Drops or bubbles that fly out of a point and vanish. */
function spray(k: Kit, parent: THREE.Group, at: V, to: V, m: M, n = 5, r = 0.07, arc = 0.2) {
  const list = Array.from({ length: n }, (_, i) => { const b = k.ball(r, m); parent.add(b); return { b, i }; });
  return (t: number, on = 1) => list.forEach(({ b, i }) => { const q = (t + i / n) % 1, w = ((i * 7) % 5) / 5 - 0.4; b.position.set(at[0] + to[0] * q + w * 0.35 * q, at[1] + to[1] * q + sin(q * PI) * arc, at[2] + to[2] * q + w * 0.2); b.scale.setScalar(max(0.005, r * (0.5 + sin(q * PI) * 0.6) * on)); });
}
/** Lots of round foam in one lump. */
const foam = (k: Kit, m: M, balls: [number, number, number, number][], step = 0.045) => {
  const lo: V = [9, 9, 9], hi: V = [-9, -9, -9];
  for (const [x, y, z, r] of balls) [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v - r - 0.1); hi[i] = max(hi[i], v + r + 0.1); });
  return k.sdf(S.melt(0.05, ...balls.map(([x, y, z, r]) => S.ball(x, y, z, r))), m, [lo, hi], step);
};
const feet = (k: Kit, g: THREE.Group, x: number, y: number, z: number, m: M, r = 0.13) => { for (const s of [-1, 1]) g.add(k.ball(r, m, [x * s, y, z], [1.1, 0.6, 1.35])); };

const duck = (k: Kit, r: number, body: M, wing: M, beak: M) => {
  const g = k.group([0, 0, 0], k.sdf(S.melt(0.12 * r, S.egg(0, 0.42 * r, -0.08 * r, 0.56 * r, 0.42 * r, 0.66 * r), S.limb([0, 0.6 * r, -0.55 * r], [0, 0.95 * r, -0.86 * r], 0.24 * r, 0.06 * r), S.ball(0, 1.12 * r, 0.22 * r, 0.42 * r)), body, [[-0.8 * r, -0.15, -1.15 * r], [0.8 * r, 1.75 * r, 0.9 * r]], 0.045));
  const wings = [-1, 1].map((s) => { const w = k.group([0.5 * s * r, 0.58 * r, 0.02], k.sdf(S.melt(0.05, S.egg(0.05 * s * r, -0.1 * r, -0.1 * r, 0.12 * r, 0.2 * r, 0.34 * r), S.ball(0.08 * s * r, -0.02 * r, -0.4 * r, 0.1 * r)), wing, [[-0.35 * r, -0.45 * r, -0.65 * r], [0.35 * r, 0.3 * r, 0.4 * r]], 0.035)); g.add(w); return w; });
  const up = k.sdf(S.egg(0, 0, 0.1 * r, 0.21 * r, 0.075 * r, 0.24 * r), beak, [[-0.35 * r, -0.2 * r, -0.25 * r], [0.35 * r, 0.2 * r, 0.45 * r]], 0.03), low = k.sdf(S.egg(0, 0, 0.06 * r, 0.16 * r, 0.05 * r, 0.18 * r), beak, [[-0.3 * r, -0.15 * r, -0.2 * r], [0.3 * r, 0.15 * r, 0.35 * r]], 0.03);
  const top = k.group([0, 1.04 * r, 0.58 * r], up), jaw = k.group([0, 0.95 * r, 0.56 * r], low); g.add(top, jaw);
  return { g, wings, jaw, top };
};

const ente = foe('ente', { scale: 33, canvas: 120, centerY: 0.75, yaw: -38 }, (k) => {
  const { g, wings, jaw, top } = duck(k, 1, k.mat('#ffd23f'), k.mat('#f5b52e'), k.mat('#ff8a3d', { weight: 1.5 }));
  g.add(face(k, { x: 0.2, y: 1.26, z: 0.57, r: 0.115, kind: 'white', lid: k.mat('#e8a52a'), tilt: 0.35, blush: '#ff9a6a' }));
  // An opera singer needs a bow tie.
  const red = k.mat('#e0476a', { weight: 1.4 }); for (const s of [-1, 1]) g.add(k.sdf(S.limb([0.04 * s, 0, 0], [0.2 * s, 0, 0], 0.045, 0.115), red, [[-0.36, -0.17, -0.17], [0.36, 0.17, 0.17]], 0.03, [0, 0.72, 0.58])); g.add(k.ball(0.075, red, [0, 0.72, 0.64]));
  const tuft = k.group([0, 1.5, 0.15], ...[-0.4, 0, 0.45].map((r) => { const m = k.sdf(S.limb([0, 0, 0], [0, 0.2, -0.04], 0.05, 0.02), k.mat('#f5b52e'), [[-0.1, -0.1, -0.15], [0.1, 0.3, 0.1]], 0.025); m.rotation.z = r; return m; })); g.add(tuft);
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.05 - (u > 0.5 ? 0.12 : 0)); g.rotation.z = cos(a) * 0.05; jaw.rotation.x = 0.1 + max(0, sin(a)) * 0.25 + u * 0.7; top.rotation.x = -u * 0.35; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.1 + max(0, sin(a)) * 0.15 + u * 1.1))); } };
});

const matrose = foe('matrose', { scale: 28, canvas: 100, centerY: 0.65, fps: 9, yaw: -38 }, (k) => {
  const { g, wings, jaw } = duck(k, 0.72, k.mat('#ffe27a'), k.mat('#f7c851'), k.mat('#ff8a3d', { weight: 1.5 })), white = k.mat('#ffffff'), blue = k.mat('#4f7fd0', { weight: 1.4 });
  g.add(face(k, { x: 0.14, y: 0.89, z: 0.41, r: 0.085, tilt: 0, blush: '#ff9a7a' }));
  const cap = k.group([0, 1.08, 0.1], k.lathe([[0.02, 0], [0.24, 0], [0.25, 0.09], [0.33, 0.13], [0.31, 0.2], [0.02, 0.22]], (_x, y) => (y < 0.09 ? blue : white), [0, 0, 0], 28), k.ball(0.055, k.mat('#e0476a', { weight: 1.4 }), [0, 0.25, 0])); cap.rotation.z = 0.16; g.add(cap);
  const tie = k.group([0, 0.52, 0.42], k.ball(0.06, blue), ...[-1, 1].map((s) => { const m = k.sdf(S.limb([0, 0, 0], [0.07 * s, -0.17, 0.03], 0.03, 0.055), blue, [[-0.18, -0.28, -0.1], [0.18, 0.08, 0.13]], 0.025); return m; })); g.add(tie);
  return { root: g, pose: ({ a, u }) => { g.position.y = abs(sin(a)) * 0.07 + u * 0.16; g.rotation.z = sin(a) * 0.09; jaw.rotation.x = 0.1 + u * 0.8; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.15 + abs(sin(a)) * 0.3 + u))); } };
});

const zahnbuerste = foe('zahnbuerste', { scale: 31, canvas: 130, centerY: 1.0, fps: 9 }, (k) => {
  const teal = k.mat('#3fb8a8'), white = k.mat('#f7fbff'), rib = k.mat('#2f8f8c'), b1 = k.mat('#ffffff'), b2 = k.mat('#7fd0f0'), red = k.mat('#ff6f7a', { weight: 1.5 }), paste = k.mat('#bff2e0');
  const g = k.group([0, 0.12, 0], k.sdf(S.melt(0.12, S.limb([0, 0.1, 0], [0, 0.85, 0], 0.2, 0.17), S.limb([0, 0.85, 0], [0, 1.2, 0], 0.13, 0.1), S.box(0, 1.55, 0, 0.21, 0.36, 0.08, 0.08)), (_x, y, z) => (y > 1.05 ? white : z > 0.1 && Math.floor(y * 9) % 2 && y < 0.45 ? rib : teal), [[-0.4, -0.2, -0.35], [0.4, 2.05, 0.35]], 0.04));
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { const c = k.tube(0.065, 0.075, 0.28, (y + x) % 2 ? b1 : b2, [(x - 1) * 0.135, 1.27 + y * 0.14, 0.18], 9); c.rotation.x = PI / 2; g.add(c); }
  const blob = foam(k, paste, [[0, 1.98, 0.22, 0.13], [-0.1, 1.9, 0.28, 0.12], [0.12, 1.88, 0.26, 0.11], [0.02, 2.1, 0.18, 0.07]], 0.03); g.add(blob);
  g.add(face(k, { x: 0.13, y: 0.76, z: 0.17, r: 0.125, kind: 'white', lid: rib, tilt: 0.5, mouth: 'open', mouthY: 0.25, blush: '#ff9aa8' }));
  // Drill sergeant: whistle on a string and arms at the hips.
  g.add(rope(k, [[-0.2, 0.48, 0.02], [-0.1, 0.36, 0.2], [0.06, 0.3, 0.24]], 0.022, red, 12), k.ball(0.075, red, [0.08, 0.27, 0.25]));
  const arms = [-1, 1].map((s) => { const m = k.group([0.17 * s, 0.55, 0.02], rope(k, [[0, 0, 0], [0.26 * s, -0.02, 0], [0.32 * s, -0.24, 0.1]], 0.045, teal, 12), k.ball(0.1, white, [0.32 * s, -0.28, 0.12])); g.add(m); return m; });
  feet(k, g, 0.13, -0.05, 0.08, white, 0.11);
  return { root: g, pose: ({ a, u }) => { g.position.y = 0.12 + abs(sin(a)) * 0.08; g.rotation.z = sin(a) * 0.1; g.rotation.x = u * 0.2; blob.position.y = sin(a * 2) * 0.02; arms.forEach((m, i) => m.rotation.set(-u * 1.7, 0, (i ? 1 : -1) * sin(a) * 0.2)); } };
});

const tube = foe('tube', { scale: 33, canvas: 120, centerY: 0.75 }, (k) => {
  const skin = k.mat('#f7f2ff'), red = k.mat('#ff7a8c'), mint = k.mat('#6fd6bf'), cap = k.mat('#4fa8d8'), dark = k.mat('#c9bfe6'), paste = k.mat('#bff2e0');
  // Head down on its cap, squeezed right in the middle.
  const wide = (y: number) => 0.33 + 0.3 * (y / 1.3), deep = (y: number) => 0.36 * (1 - (y / 1.35) ** 2 * 0.85);
  const slabs = [0, 0.18, 0.36, 0.54, 0.72, 0.9, 1.08, 1.24].map((y) => { const dent = 1 - 0.28 * Math.exp(-(((y - 0.68) / 0.17) ** 2)); return S.egg(0, y, 0, wide(y) * dent, 0.17, deep(y) * dent + 0.05); });
  const g = k.group([0, 0.32, 0], k.sdf(S.melt(0.09, ...slabs), (x, y) => (y > 1.16 ? dark : abs(y - 0.95 - x * 0.35) < 0.08 ? red : abs(y - 0.75 - x * 0.35) < 0.07 ? mint : skin), [[-0.85, -0.3, -0.6], [0.85, 1.5, 0.6]], 0.045));
  g.add(k.lathe([[0.02, -0.3], [0.27, -0.3], [0.25, -0.06], [0.02, -0.04]], (x, _y, z) => (sin(Math.atan2(x, z) * 14) > 0.2 ? cap : k.mat('#3a86bd')), [0, 0, 0], 40));
  const roll = k.tube(0.13, 0.13, 1.15, dark, [0.575, 1.36, 0], 16); roll.rotation.z = PI / 2; g.add(roll);
  g.add(face(k, { x: 0.18, y: 0.38, z: 0.34, r: 0.12, kind: 'white', lid: dark, tilt: -0.45, mouth: 'frown', mouthY: 0.24, blush: '#ff9ab0' }));
  const splat = foam(k, paste, [[-0.05, 0, 0, 0.14], [0.14, 0.02, 0.05, 0.11], [-0.2, 0, 0.06, 0.1]], 0.035); splat.position.set(0.05, -0.28, 0.32); g.add(splat);
  const blobs = spray(k, g, [0, -0.1, 0.35], [0, 0.35, 0.9], paste, 4, 0.12, 0.5);
  const arms = [-1, 1].map((s) => { const m = k.group([0.36 * s, 0.55, 0.05], rope(k, [[0, 0, 0], [0.22 * s, -0.08, 0.04], [0.26 * s, -0.3, 0.1]], 0.045, dark, 12), k.ball(0.1, red, [0.26 * s, -0.34, 0.11])); g.add(m); return m; });
  return { root: g, pose: ({ a, t, u }) => { squash(g, 1 + sin(a) * 0.04 - (u > 0.5 ? 0.16 : 0)); g.rotation.z = cos(a) * 0.06; roll.rotation.x = a * 0.2 + u * 3; blobs(t + u, u > 0.5 ? 1 : 0); arms.forEach((m, i) => (m.rotation.x = sin(a + i * PI) * 0.15 - u * 1.4)); } };
});

const schwamm = foe('schwamm', { scale: 34, canvas: 130, centerY: 0.65 }, (k) => {
  const yel = k.mat('#ffd98a'), hole = k.mat('#e0a24a'), green = k.mat('#5fae7f'), green2 = k.mat('#4a9270'), bub = k.mat(FILM, { soft: true });
  const pores = Array.from({ length: 22 }, (_, i) => [((i * 0.618) % 1) * 1.5 - 0.75, ((i * 0.381) % 1) * 0.7 - 0.2, 0.05 + ((i * 7) % 4) * 0.022]);
  const g = k.group([0, 0.58, 0], k.sdf(S.box(0, 0, 0, 0.76, 0.48, 0.38, 0.17), (x, y, z) => (y < -0.26 ? (sin(x * 34) * sin(z * 30) > 0.1 ? green : green2) : z > 0.2 && !(abs(x) < 0.52 && y > -0.24 && y < 0.36) && pores.some(([a, b, r]) => Math.hypot(x - a, y - b) < r) ? hole : yel), [[-0.95, -0.65, -0.55], [0.95, 0.65, 0.55]], 0.04));
  for (const [x, z, r] of [[-0.45, 0.1, 0.09], [0.1, 0.18, 0.07], [0.5, -0.05, 0.1], [-0.12, -0.15, 0.08]]) g.add(k.ball(r, hole, [x, 0.46, z], [1, 0.25, 1]));
  g.add(face(k, { x: 0.24, y: 0.12, z: 0.38, r: 0.145, kind: 'white', lid: k.mat('#c9853a'), tilt: -0.2, mouth: 'open', mouthY: 0.28, blush: '#ff9a7a' })); feet(k, g, 0.4, -0.5, 0.2, green2, 0.14);
  const puffs = [0, 1, 2, 3].map((i) => { const m = k.ball(0.1, bub); g.add(m); return { m, i }; }), drops = spray(k, g, [0, -0.2, 0.4], [0, -0.3, 0.8], k.mat(WATER), 6, 0.08, 0.5);
  return { root: g, pose: ({ a, t, u }) => { const q = 1 + sin(a) * 0.05 - (u > 0.5 ? 0.28 : 0); g.scale.set(2 - q, q, 1.02); g.position.y = 0.58 + (q - 1) * 0.5; drops(t + u, u > 0.5 ? 1 : 0); puffs.forEach(({ m, i }) => { const p = (t + i / 4) % 1; m.position.set((i - 1.5) * 0.4 + sin(p * 6) * 0.05, 0.5 + p * 0.45, 0.1); m.scale.setScalar(0.11 * sin(p * PI) + 0.005); }); } };
});

const foehn = foe('foehn', { scale: 34, canvas: 130, centerY: 0.85, yaw: -46, fps: 9 }, (k) => {
  const pink = k.mat('#e76fa0'), light = k.mat('#ffc0d4'), dark = k.mat('#5a3d63'), hot = k.mat(['#e0482e', '#ff7a35', '#ffb03d', '#ffe07a', '#ffffff'], { glow: 1, soft: true }), air = k.mat('#fff4e0', { soft: true }), cord = k.mat('#4a3b58');
  const g = k.group([0, 0.5, 0], k.sdf(S.limb([0, 0, 0], [0, 0.5, -0.05], 0.17, 0.16), (_x, y) => (y < -0.05 ? dark : pink), [[-0.35, -0.3, -0.4], [0.35, 0.8, 0.35]], 0.04));
  const head = k.group([0, 0.68, 0], k.sdf(S.cut(S.melt(0.1, S.ball(0, 0, -0.22, 0.44), S.limb([0, 0, 0], [0, 0, 0.55], 0.32, 0.25)), S.limb([0, 0, 0.6], [0, 0, 1], 0.19, 0.2), 0.03), (_x, _y, z) => (z > 0.55 ? dark : abs(z - 0.38) < 0.05 ? light : pink), [[-0.65, -0.6, -0.8], [0.65, 0.6, 0.95]], 0.045), k.ball(0.18, hot, [0, 0, 0.6], [1, 1, 0.5])); g.add(head);
  for (const r of [0.12, 0.2, 0.28]) { const t = k.torus(r, 0.02, dark, [0.36, 0, -0.24]); t.rotation.y = PI / 2; head.add(t); }
  const f = face(k, { x: 0.17, y: 0.2, z: 0.36, r: 0.13, kind: 'white', lid: dark, tilt: 0.5, blush: null }); f.rotation.x = -0.3; head.add(f);
  g.add(k.box(0.1, 0.16, 0.06, light, [0, 0.22, 0.17]), rope(k, [[0, -0.12, -0.02], [0.1, -0.4, -0.2], [0.5, -0.45, -0.3], [0.65, -0.44, 0.05], [0.4, -0.45, 0.2]], 0.05, cord, 30)); const plug = k.box(0.16, 0.12, 0.16, dark, [0.36, -0.43, 0.24]); g.add(plug);
  feet(k, g, 0.18, -0.42, 0.05, light, 0.13); g.add(k.tube(0.13, 0.15, 0.22, dark, [0, -0.25, 0], 14));
  const wind = spray(k, head, [0, 0, 0.75], [0, 0.05, 0.75], air, 6, 0.07, 0.05);
  return { root: g, pose: ({ a, t, u }) => { head.rotation.set(sin(a) * 0.1 - (u > 0.5 ? 0.1 : -u * 0.5), sin(a) * 0.12, 0); g.position.x = sin(a * 3) * 0.015; g.rotation.z = cos(a) * 0.05; wind(t, 0.7 + u * 1.4); } };
});

const klobuerste = foe('klobuerste', { scale: 31, canvas: 130, centerY: 0.95 }, (k) => {
  const pot = k.mat('#8fb6e0'), band = k.mat('#fff6ea'), stick = k.mat('#f0f4ff'), brush = k.mat('#ffffff'), brush2 = k.mat('#b9d3ee'), drop = k.mat(WATER);
  const g = k.group([0, 0.04, 0], k.lathe([[0.02, 0], [0.42, 0], [0.5, 0.12], [0.46, 0.45], [0.36, 0.62], [0.4, 0.68], [0.3, 0.7]], (_x, y) => (abs(y - 0.2) < 0.05 ? band : pot), [0, 0, 0], 36));
  const up = k.group([0, 0.55, 0], k.tube(0.07, 0.07, 0.4, stick, [0, 0.15, 0], 12)), n = 90; g.add(up);
  up.add(k.ball(0.3, brush2, [0, 0.72, 0], [0.95, 1.1, 0.95]));
  for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, t = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(t) * q, y, sin(t) * q); if (d.z > 0.5 && abs(d.x) < 0.75 && d.y < 0.6 && d.y > -0.65) continue; const c = k.tube(0.075, 0.03, 0.28, i % 3 ? brush : brush2, [d.x * 0.35, 0.72 + d.y * 0.42, d.z * 0.35], 8); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); up.add(c); }
  up.add(k.ball(0.3, k.mat('#dcebfa'), [0, 0.72, 0.13], [1, 0.95, 0.9]), face(k, { x: 0.14, y: 0.79, z: 0.38, r: 0.115, kind: 'white', lid: k.mat('#8fa9d0'), tilt: -0.35, mouth: 'frown', mouthY: 0.23, blush: '#ff9ab0' }));
  const arms = [-1, 1].map((s) => { const m = k.group([0.44 * s, 0.42, 0.05], rope(k, [[0, 0, 0], [0.18 * s, 0.02, 0.04], [0.24 * s, -0.18, 0.12]], 0.05, pot, 12), k.ball(0.105, band, [0.24 * s, -0.21, 0.13])); g.add(m); return m; });
  feet(k, g, 0.24, 0.02, 0.3, band, 0.12); const drip = spray(k, g, [0.35, 1.2, 0.2], [0.1, -1, 0.2], drop, 3, 0.065, 0);
  return { root: g, pose: ({ a, t, u }) => { up.position.y = 0.55 + sin(a) * 0.05 + u * 0.12; up.rotation.z = sin(a) * 0.12; up.rotation.x = u > 0.5 ? 0.55 : -u; g.rotation.z = -sin(a) * 0.03; drip(t); arms.forEach((m, i) => (m.rotation.x = sin(a + i * PI) * 0.2 - u)); } };
});

const blase = foe('blase', { scale: 30, canvas: 96, centerY: 0.75, fps: 6 }, (k) => {
  const film = k.mat(FILM, { soft: true }), pink = k.mat('#ffc4e6', { soft: true, weight: 1.2 }), mint = k.mat('#c4ffe8', { soft: true, weight: 1.2 }), shine = k.mat('#ffffff', { flat: true, weight: 4, soft: true });
  const g = k.group([0, 0.85, 0], k.sdf(S.ball(0, 0, 0, 0.52), (x, y) => { const w = y * 5 + sin(x * 5) * 0.9; return y < -0.12 && sin(w) > 0.55 ? pink : y > 0.2 && sin(w * 1.3 + 1) > 0.6 ? mint : film; }, [[-0.65, -0.65, -0.65], [0.65, 0.65, 0.65]], 0.04));
  g.add(k.ball(0.1, shine, [-0.24, 0.3, 0.38], [1.4, 0.8, 0.4]), k.ball(0.045, shine, [-0.38, 0.12, 0.38]), face(k, { x: 0.17, y: 0, z: 0.47, r: 0.12, mouth: 'smile', mouthY: 0.17, blush: '#ff8fc0' }));
  const kids = [0, 1].map((i) => { const m = k.ball(0.12, film); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.06 + u * 0.1); g.position.y = 0.85 + cos(a) * 0.09; const s = 1 + u * 0.35; g.scale.multiplyScalar(s); kids.forEach(({ m, i }) => { m.position.set(cos(a + i * PI) * 0.6, -0.35 + i * 0.75, sin(a + i * PI) * 0.4); m.scale.setScalar(0.1 + i * 0.03); }); } };
});

const waage = foe('waage', { scale: 35, canvas: 130, centerY: 0.8 }, (k) => {
  const mint = k.mat('#9fdcc8'), rim = k.mat('#5fa89a'), mat = k.mat('#7cc0b0'), dial = k.mat('#fffaf0', { flat: true }), ink = k.mat('#4a3b58', { flat: true, weight: 2 }), red = k.mat('#e8475f', { flat: true, weight: 3 });
  const g = k.group([0, 0.2, 0], k.sdf(S.box(0, 0, 0, 0.8, 0.13, 0.6, 0.12), (x, y, z) => (y > 0.08 && abs(x) < 0.62 && abs(z) < 0.45 ? (sin(x * 26) > 0 ? mat : rim) : mint), [[-0.95, -0.25, -0.75], [0.95, 0.25, 0.75]], 0.04));
  const head = k.group([0, 0.72, -0.3], k.sdf(S.melt(0.1, S.egg(0, 0.18, 0, 0.6, 0.52, 0.24), S.box(0, -0.38, 0.02, 0.2, 0.2, 0.13, 0.08)), mint, [[-0.8, -0.7, -0.4], [0.8, 0.85, 0.4]], 0.045)); g.add(head);
  const plate = k.tube(0.45, 0.45, 0.06, dial, [0, 0.2, 0.22], 40); plate.rotation.x = PI / 2; head.add(plate); const ring = k.torus(0.46, 0.045, rim, [0, 0.2, 0.24]); head.add(ring);
  for (let i = 0; i < 9; i++) { const b = -0.2 + (i / 8) * (PI + 0.4), l = i % 2 ? 0.06 : 0.1, m = k.box(l, 0.035, 0.03, i > 6 ? red : ink, [cos(b) * 0.37, 0.2 + sin(b) * 0.37, 0.27]); m.rotation.z = b; head.add(m); }
  head.add(face(k, { x: 0.17, y: 0.16, z: 0.27, r: 0.115, kind: 'white', lid: rim, tilt: 0.4, mouth: 'frown', mouthY: 0.22, blush: '#ff9ab0' }));
  const hand = k.group([0, 0.24, 0.35], k.box(0.045, 0.32, 0.04, red, [0, 0.16, 0]), k.ball(0.05, red)); head.add(hand);
  feet(k, g, 0.55, -0.16, 0.35, rim, 0.13); const arms = [-1, 1].map((s) => { const m = k.group([0.56 * s, 0.8, -0.25], rope(k, [[0, 0, 0], [0.24 * s, -0.06, 0.05], [0.26 * s, -0.3, 0.2]], 0.05, rim, 12), k.ball(0.11, mint, [0.26 * s, -0.33, 0.22])); g.add(m); return m; });
  return { root: g, pose: ({ a, u }) => { hand.rotation.z = 0.9 - (sin(a) * 0.5 + 0.5) * 0.9 - u * 1.7; head.rotation.z = sin(a) * 0.05; head.rotation.x = u > 0.5 ? 0.35 : -u * 0.4; g.position.y = 0.2 + (u > 0.5 ? 0.1 : 0); arms.forEach((m, i) => (m.rotation.x = sin(a + i * PI) * 0.15 - u * 1.3)); } };
});

const dusche = foe('dusche', { scale: 39, canvas: [150, 160], centerY: 1.2, yaw: -34, fps: 8 }, (k) => {
  const steel = k.mat(STEEL), ring = k.mat('#5f86a6'), gold = k.mat('#ffc83d', { weight: 1.3 }), dark = k.mat('#3a4a78'), drop = k.mat(WATER), tongue = k.mat('#ff6f8c', { weight: 2, flat: true });
  const g = k.group([0, 0, 0]), coil: V[] = Array.from({ length: 26 }, (_, i) => { const t = i * 0.6, r = 0.82 - i * 0.012; return [cos(t) * r, 0.16 + i * 0.024, sin(t) * r * 0.75] as V; });
  const seg = (pts: V[], r: number, n: number, to: THREE.Group) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); to.add(k.geo(new THREE.TubeGeometry(c, n * 3, r, 12), steel)); for (let i = 1; i < n; i++) { const p = c.getPointAt(i / n), t = k.torus(r * 1.02, 0.028, ring, [p.x, p.y, p.z]); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.getTangentAt(i / n)); to.add(t); } };
  seg(coil, 0.17, 60, g); const neck = k.group([0.2, 0.6, 0]); g.add(neck);
  seg([[0, -0.1, -0.2], [-0.35, 0.25, 0], [-0.2, 0.7, 0.05], [0.05, 1.05, -0.12], [-0.12, 1.4, -0.08]], 0.17, 18, neck);
  // The shower head is the cobra's hood.
  const head = k.group([-0.14, 1.52, 0.02], k.sdf(S.melt(0.12, S.egg(0, 0.1, -0.02, 0.62, 0.56, 0.2), S.limb([0, -0.35, -0.08], [0, 0, -0.05], 0.17, 0.22)), (x, y, z) => (Math.hypot(x / 0.62, (y - 0.1) / 0.56) > 0.84 && z > -0.1 ? gold : steel), [[-0.8, -0.6, -0.4], [0.8, 0.8, 0.35]], 0.045)); neck.add(head);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9 + r * 5; i++) { const b = (i / (9 + r * 5)) * PI * 2, q = 0.33 + r * 0.11; head.add(k.ball(0.03, dark, [cos(b) * q, 0.12 + sin(b) * q * 0.9, 0.17 - r * 0.03], [1, 1, 0.5])); }
  head.add(face(k, { x: 0.18, y: 0.2, z: 0.17, r: 0.13, kind: 'white', lid: gold, tilt: 0.5, mouth: 'fang', mouthY: 0.27, blush: null })); const lick = k.group([0, -0.1, 0.24], rope(k, [[0, 0, 0], [0, -0.1, 0.12], [0.06, -0.12, 0.24]], 0.025, tongue, 8), rope(k, [[0, -0.08, 0.1], [-0.05, -0.14, 0.24]], 0.022, tongue, 6)); head.add(lick);
  const taps = [['#e8475f', -0.5], ['#4f8fe0', 0.5]] as const; for (const [c, x] of taps) { const m = k.mat(c, { weight: 1.4 }); g.add(k.ball(0.13, m, [x, 0.3, 0.72]), k.box(0.36, 0.09, 0.09, m, [x, 0.32, 0.78]), k.box(0.09, 0.36, 0.09, m, [x, 0.32, 0.78])); }
  const rain = spray(k, head, [0, 0, 0.3], [0, -1.1, 0.75], drop, 9, 0.075, 0.1);
  return { root: g, pose: ({ a, t, u }) => { neck.rotation.set(u > 0.5 ? 0.35 : -u * 0.6, sin(a) * 0.2, sin(a) * 0.09); head.rotation.set(0.05 + cos(a) * 0.08 + u * 0.2, 0, -sin(a) * 0.12); lick.scale.set(1, 1, 0.4 + max(0, sin(a * 2)) * 0.8 + u); rain(t, 0.55 + u * 0.9); } };
});

const mumie = foe('mumie', { scale: 38, canvas: [150, 150], centerY: 1.05, yaw: -30 }, (k) => {
  const paper = k.mat('#fff8f0'), shade = k.mat('#e3d3de'), core = k.mat('#c49a72'), glow = k.mat('#5a3d63', { flat: true }), rose = k.mat('#ffb5c8', { weight: 1.2 });
  const wrap = (x: number, y: number) => { const w = (y + x * 0.22 + sin(y * 3) * 0.05) * 4.2; return w - Math.floor(w) < 0.16 ? shade : Math.floor(w) % 4 === 0 && sin(x * 24) > 0.75 ? rose : paper; };
  const g = k.group([0, 0.2, 0], k.sdf(S.melt(0.07, S.box(0, 0.72, 0, 0.58, 0.62, 0.52, 0.42), S.ball(0, 1.42, 0.02, 0.44)), wrap, [[-0.8, -0.1, -0.75], [0.8, 2, 0.75]], 0.05));
  g.add(k.tube(0.22, 0.22, 0.2, core, [0, 1.86, 0], 24), k.tube(0.15, 0.15, 0.22, glow, [0, 1.87, 0], 20));
  // Dark slit with the eyes in it.
  g.add(k.sdf(S.box(0, 0, 0, 0.32, 0.11, 0.08, 0.09), glow, [[-0.5, -0.25, -0.2], [0.5, 0.25, 0.2]], 0.035, [0, 1.46, 0.41]), face(k, { x: 0.16, y: 1.45, z: 0.49, r: 0.1, kind: 'glow', color: '#ffe27a', blush: null }));
  const arms = [-1, 1].map((s) => { const m = k.group([0.5 * s, 1.0, 0.15], k.sdf(S.limb([0, 0, 0], [0.12 * s, -0.02, 0.62], 0.17, 0.14), (x, y, z) => wrap(y, z * 1.4 + x * 0.1), [[-0.4, -0.3, -0.25], [0.4, 0.3, 0.85]], 0.045)); const strip = rope(k, [[0.12 * s, -0.08, 0.6], [0.16 * s, -0.36, 0.62], [0.1 * s, -0.55, 0.7], [0.18 * s, -0.75, 0.66]], 0.045, shade, 16); strip.scale.x = 1.4; m.add(strip); g.add(m); return { m, strip }; });
  feet(k, g, 0.3, -0.06, 0.2, paper, 0.2);
  const tail = rope(k, [[0.4, 0, -0.3], [0.8, -0.14, -0.2], [1.15, -0.1, 0.1], [1.35, -0.17, 0.3]], 0.07, paper, 24); tail.scale.y = 1; g.add(tail);
  const bits = spray(k, g, [0, 1.1, 0.8], [-0.1, 0.2, 0.9], paper, 5, 0.1, 0.4);
  return { root: g, pose: ({ a, t, u }) => { g.rotation.z = sin(a) * 0.08; g.position.y = 0.2 + abs(sin(a)) * 0.04; arms.forEach(({ m, strip }, i) => { m.rotation.x = sin(a + i * 2) * 0.12 - (u > 0.5 ? 0.3 : u * 1.4); strip.rotation.z = cos(a + i) * 0.12; }); bits(t + u, u > 0.5 ? 1 : 0); } };
});

const wanne = foe('wanne', { scale: 41, canvas: [200, 180], centerY: 1.2, yaw: -26 }, (k) => {
  const white = k.mat('#f7f4ff'), under = k.mat('#c9c0e8'), gold = k.mat('#ffc83d', { weight: 1.3 }), suds = k.mat('#ffffff'), wood = k.mat('#a8704a'), sail = k.mat('#ff8a96'), sail2 = k.mat('#fff3ea'), black = k.mat('#4a3f78'), drop = k.mat(WATER), dark = k.mat('#6d5fa0');
  const g = k.group([0, 0.32, 0], k.sdf(S.cut(S.melt(0.1, S.egg(0, 0.36, 0, 0.72, 0.52, 1.15), S.egg(0, 0.72, 0, 0.8, 0.12, 1.24)), S.egg(0, 0.95, 0, 0.62, 0.55, 1.02), 0.05), (_x, y, z) => (y > 0.66 ? gold : y < 0.16 + sin(z * 5) * 0.05 ? under : white), [[-1, -0.3, -1.45], [1, 1, 1.45]], 0.055));
  for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) g.add(k.sdf(S.melt(0.05, S.limb([0, 0.16, 0], [0.08 * s, -0.14, 0.05 * Math.sign(z)], 0.12, 0.08), S.ball(0.1 * s, -0.2, 0.08 * Math.sign(z), 0.13)), gold, [[-0.3, -0.4, -0.3], [0.3, 0.35, 0.3]], 0.04, [0.44 * s, 0, z]));
  const sud = foam(k, suds, [[-0.35, 0.72, 0.8, 0.22], [0.3, 0.74, 0.85, 0.24], [0, 0.78, 0.98, 0.2], [0.5, 0.75, 0.3, 0.22], [-0.5, 0.75, 0.25, 0.22], [0.45, 0.75, -0.35, 0.24], [-0.45, 0.75, -0.4, 0.24], [0, 0.78, -0.75, 0.3], [0, 0.72, 0.3, 0.35], [-0.72, 0.62, 0.55, 0.13], [0.74, 0.58, 0.0, 0.14]], 0.06); g.add(sud);
  g.add(face(k, { x: 0.25, y: 0.42, z: 1.08, r: 0.165, kind: 'white', lid: dark, tilt: 0.45, mouth: 'fang', mouthY: 0.3, blush: '#ff9ab8' }));
  // Eye patch, moustache of foam, mast and sail.
  g.add(k.ball(0.185, black, [0.25, 0.42, 1.13], [1, 1.1, 0.45])); const strap = k.torus(0.78, 0.028, black, [0, 0.5, 0.36]); strap.scale.set(0.9, 1, 1); strap.rotation.x = PI / 2 - 0.12; g.add(strap);
  g.add(k.sdf(S.melt(0.04, S.limb([0, 0, 0], [-0.26, 0.05, -0.02], 0.09, 0.03), S.limb([0, 0, 0], [0.26, 0.05, -0.02], 0.09, 0.03)), suds, [[-0.4, -0.15, -0.15], [0.4, 0.2, 0.15]], 0.03, [0, 0.27, 1.24]));
  const mast = k.group([0, 0.7, -0.15], k.tube(0.07, 0.06, 1.62, wood, [0, 0, 0], 12), k.ball(0.1, gold, [0, 1.66, 0])); g.add(mast);
  const cloth = k.sdf(S.cut(S.box(0, 0, 0, 0.62, 0.42, 0.14, 0.08), S.egg(0, 0, -0.16, 0.75, 0.46, 0.14), 0.04), (_x, y) => (Math.floor((y + 2) * 5.5) % 2 ? sail : sail2), [[-0.8, -0.6, -0.35], [0.8, 0.6, 0.3]], 0.045, [0, 1.02, 0.14]); mast.add(cloth, k.box(1.35, 0.07, 0.07, wood, [0, 1.45, 0.05]), k.box(1.35, 0.07, 0.07, wood, [0, 0.58, 0.05]));
  const skull = k.group([0, 1.04, 0.31], k.ball(0.15, black, [0, 0.03, 0], [1.05, 1, 0.3]), ...[-1, 1].map((s) => k.ball(0.04, sail2, [0.055 * s, 0.05, 0.045]))); mast.add(skull); for (const s of [-1, 1]) { const b = k.box(0.42, 0.05, 0.03, black, [0, -0.13, 0]); b.rotation.z = s * 0.4; skull.add(b); }
  // The captain's hat sits on the rim, the tap is his hook.
  const hat = k.group([0, 0.98, 0.9], k.sdf(S.cut(S.melt(0.06, S.egg(0, 0, 0, 0.5, 0.2, 0.18), S.ball(0, 0.18, 0, 0.2)), S.box(0, -0.3, 0, 0.7, 0.2, 0.4, 0.02), 0.03), (_x, y, z) => (y < 0.0 && z > 0 ? gold : black), [[-0.65, -0.25, -0.35], [0.65, 0.5, 0.35]], 0.035), k.ball(0.07, gold, [0, 0.14, 0.2])); hat.rotation.x = -0.12; g.add(hat);
  const hook = k.group([0.85, 0.72, -0.35], rope(k, [[0, 0, 0], [0.06, 0.35, 0], [0.14, 0.52, 0.14], [0.14, 0.42, 0.32], [0.14, 0.3, 0.32]], 0.07, k.mat(STEEL), 24)); g.add(hook);
  const wet = spray(k, g, [0, 0.75, 1.0], [0, -0.2, 0.7], drop, 8, 0.1, 0.6);
  return { root: g, pose: ({ a, t, u }) => { g.rotation.set(cos(a) * 0.04 + (u > 0.5 ? 0.1 : -u * 0.25), 0, sin(a) * 0.05); g.position.y = 0.32 + sin(a) * 0.03 + (u > 0.5 ? 0.1 : 0); mast.rotation.z = -sin(a) * 0.05; cloth.scale.z = 1 + sin(a) * 0.15 + u * 0.5; sud.position.y = sin(a + 1) * 0.03; hat.position.y = 0.98 + max(0, sin(a)) * 0.03 + u * 0.12; hook.rotation.x = u * 0.7; wet(t + u, u > 0.5 ? 1 : 0); } };
});

const gluckser = foe('gluckser', { scale: 41, canvas: [190, 170], centerY: 1.05, yaw: -28, fps: 6 }, (k) => {
  const hair = k.mat('#4d6b7f'), hair2 = k.mat('#6d93a0'), deep = k.mat('#34495f'), slime = k.mat('#8fd98a', { weight: 1.1 }), chalk = k.mat('#f0ead8'), steel = k.mat(STEEL), hole = k.mat('#26203c', { flat: true }), mouth = k.mat('#6a2f52', { flat: true }), tooth = k.mat('#fff8ee', { weight: 1.6 });
  const strand = (x: number, y: number) => (sin(x * 15 + sin(y * 4) * 2.4) > 0.35 ? hair2 : sin(x * 15 + sin(y * 4) * 2.4) < -0.75 ? deep : hair);
  const g = k.group([0, 0, 0]), grate = k.group([0, 0.08, 0], k.lathe([[0.02, -0.04], [1.12, -0.04], [1.18, 0.02], [1.1, 0.08], [0.92, 0.06], [0.9, 0]], steel, [0, 0, 0], 48), k.tube(0.92, 0.92, 0.05, hole, [0, 0.03, 0], 40)); g.add(grate);
  const body = k.group([0, 0.1, 0], k.sdf(S.cut(S.melt(0.16, S.limb([0, 0, 0], [0, 0.75, 0], 0.7, 0.66), S.egg(0, 1.05, 0, 0.72, 0.62, 0.6), S.limb([-0.45, 1.35, 0], [-0.62, 1.78, -0.05], 0.15, 0.04), S.limb([0.4, 1.4, 0], [0.62, 1.7, -0.1], 0.16, 0.04), S.limb([0, 1.5, 0], [0.1, 1.95, -0.1], 0.17, 0.04)), S.egg(0, 0.62, 0.72, 0.42, 0.25, 0.32), 0.05), (x, y, z) => (z > 0.36 && Math.hypot(x / 0.41, (y - 0.62) / 0.25) < 0.95 ? mouth : strand(x, y)), [[-1, -0.15, -0.95], [1, 2.1, 0.95]], 0.055)); g.add(body);
  body.add(face(k, { x: 0.27, y: 1.16, z: 0.55, r: 0.19, kind: 'white', lid: deep, tilt: 0.3, blush: '#c98ab8' }));
  for (let i = 0; i < 6; i++) { const x = -0.28 + i * 0.112, t = k.tube(0.05, 0.012, 0.13, tooth, [x, 0.79 - abs(x) * 0.18, 0.62 - abs(x) * 0.2], 8); t.rotation.x = PI; body.add(t); }
  // Whatever fell into the drain: a comb, a plaster, a ring, and lots of lime.
  const comb = k.group([-0.52, 1.42, 0.28], k.box(0.46, 0.12, 0.06, k.mat('#ff8a5a', { weight: 1.4 })), ...[0, 1, 2, 3, 4].map((i) => k.box(0.045, 0.18, 0.05, k.mat('#ff8a5a', { weight: 1.4 }), [-0.18 + i * 0.09, -0.14, 0]))); comb.rotation.z = 0.5; body.add(comb, k.torus(0.1, 0.03, k.mat('#ffc83d', { weight: 1.4 }), [0.52, 0.5, 0.52]));
  for (const [x, y, z, r] of [[0.62, 0.95, 0.3, 0.17], [-0.62, 0.75, 0.32, 0.19], [0.35, 1.5, 0.3, 0.14], [-0.5, 0.25, 0.5, 0.16], [0.6, 0.2, 0.42, 0.14]]) body.add(k.sdf(S.melt(0.03, S.ball(0, 0, 0, r), S.ball(r * 0.8, r * 0.3, 0, r * 0.6), S.ball(-r * 0.6, -r * 0.5, 0.02, r * 0.6)), chalk, [[-r * 2, -r * 2, -r * 1.6], [r * 2, r * 2, r * 1.6]], 0.035, [x, y, z]));
  body.add(k.sdf(S.melt(0.05, S.limb([-0.3, 0.42, 0.62], [-0.32, 0.12, 0.7], 0.08, 0.1), S.limb([0.15, 0.4, 0.66], [0.17, 0.22, 0.72], 0.06, 0.08)), slime, [[-0.55, -0.1, 0.4], [0.4, 0.6, 0.95]], 0.035));
  const arms = [-1, 1].map((s) => { const m = k.group([0.6 * s, 0.7, 0.1], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.4 * s, 0.1, 0.1], 0.17, 0.13), S.limb([0.4 * s, 0.1, 0.1], [0.55 * s, -0.3, 0.35], 0.13, 0.12), S.limb([0.55 * s, -0.3, 0.35], [0.45 * s, -0.52, 0.5], 0.07, 0.04), S.limb([0.55 * s, -0.3, 0.35], [0.68 * s, -0.52, 0.45], 0.07, 0.04)), strand, [[-0.9, -0.7, -0.25], [0.9, 0.35, 0.7]], 0.05)); g.add(m); return m; });
  const bub = [0, 1, 2, 3].map((i) => { const m = k.ball(0.12, k.mat(FILM, { soft: true })); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { squash(body, 1 + sin(a) * 0.045 + (u > 0.5 ? 0.12 : -u * 0.25)); body.rotation.z = cos(a) * 0.05; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (sin(a + i) * 0.16 + u * 0.4); m.rotation.x = -u * 1.1; }); bub.forEach(({ m, i }) => { const q = (t + i / 4) % 1; m.position.set(cos(i * 2.2) * 0.9, 0.15 + q * 0.7, sin(i * 2.2 + 0.6) * 0.5 + 0.3); m.scale.setScalar(0.13 * sin(q * PI) + 0.005); }); } };
});
export default [ente, zahnbuerste, tube, schwamm, foehn, klobuerste, blase, waage, dusche, mumie, wanne, matrose, gluckser];
