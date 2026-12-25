import { S, THREE, seeded, star, type Kit } from '@sprites';
import { INK, PI, abs, cos, face, foe, max, rope, sin, squash, type V } from './parts';

/** Loose hairs around a ball of dust. */
export const fluff = (k: Kit, r: number, n: number, len: number, a: ReturnType<Kit['mat']>, b: ReturnType<Kit['mat']>, seed = 3) => {
  const rnd = seeded(seed), g = k.group([0, 0, 0], k.sdf(S.melt(0.12, S.ball(0, 0, 0, r), ...Array.from({ length: 14 }, (_, i) => { const y = 1 - ((i + 0.5) / 14) * 2, t = i * 2.4, q = Math.sqrt(1 - y * y); return S.ball(cos(t) * q * r * 0.85, y * r * 0.85, sin(t) * q * r * 0.85, r * 0.32); })), a, [[-r * 1.6, -r * 1.6, -r * 1.6], [r * 1.6, r * 1.6, r * 1.6]], 0.045));
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, t = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(t) * q, y, sin(t) * q);
    if (d.z > 0.45 && abs(d.x) < 0.75) continue;
    const c = k.tube(0.07, 0.015, len * (0.7 + rnd() * 0.6), i % 3 ? a : b, [d.x * r, d.y * r, d.z * r], 9);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.add(new THREE.Vector3(rnd() - 0.5, rnd() * 0.5, rnd() - 0.5).multiplyScalar(0.7)).normalize()); g.add(c);
  }
  return g;
};

const wollmaus = foe('wollmaus', { scale: 27, centerY: 0.5, fps: 9 }, (k) => {
  const grey = k.mat('#a9a2bd'), light = k.mat('#cdc7dc'), pink = k.mat('#f0a3b2'), g = k.group([0, 0.46, 0], fluff(k, 0.42, 60, 0.28, grey, light));
  for (const s of [-1, 1]) g.add(k.sdf(S.egg(0, 0, 0, 0.2, 0.22, 0.08), (_x, _y, z) => (z > 0.02 ? pink : grey), [[-0.3, -0.3, -0.15], [0.3, 0.3, 0.15]], 0.035, [0.3 * s, 0.4, 0.08]));
  g.add(face(k, { x: 0.17, y: 0.06, z: 0.42, r: 0.11 }), k.ball(0.06, pink, [0, -0.06, 0.5]));
  const tail = rope(k, [[0, -0.2, -0.4], [0.2, -0.3, -0.7], [0.5, -0.1, -0.8], [0.55, 0.2, -0.75]], 0.04, pink); g.add(tail);
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.09 - u * 0.1); g.position.y = 0.46 + max(0, sin(a)) * 0.06 + u * 0.2; } };
});

const socke = foe('socke', { scale: 29, canvas: 110, centerY: 0.95 }, (k) => {
  const a = k.mat('#e8705a'), b = k.mat('#fff0dc'), toe = k.mat('#4f8f9a'), tongue = k.mat('#7a2f45', { flat: true, weight: 2 });
  const paint = (_x: number, y: number) => (y < 0.55 ? (Math.floor(y * 7 + 20) % 2 ? a : b) : Math.floor(y * 7 + 20) % 2 ? a : b);
  const neck = k.sdf(S.melt(0.15, S.limb([0, 0.12, -0.1], [0, 1.1, -0.12], 0.36, 0.3), S.egg(0, 0.08, 0, 0.5, 0.14, 0.45)), paint, [[-0.65, -0.12, -0.7], [0.65, 1.5, 0.5]], 0.045);
  const top = k.group([0, 1.24, -0.08], k.sdf(S.limb([0, 0.04, -0.06], [0, 0.1, 0.52], 0.34, 0.27), (_x, _y, z) => (z > 0.5 ? toe : z < -0.18 ? toe : a), [[-0.5, -0.35, -0.55], [0.5, 0.55, 0.95]], 0.045));
  const jaw = k.group([0, 1.1, -0.02], k.sdf(S.limb([0, -0.02, 0], [0, -0.06, 0.5], 0.27, 0.22), (_x, y, z) => (z > 0.5 ? toe : y > 0.1 ? tongue : a), [[-0.45, -0.4, -0.4], [0.45, 0.3, 0.85]], 0.045));
  const eye = k.mat('#fff8ee', { weight: 2 }), ink = k.mat(INK, { flat: true, weight: 4 });
  for (const s of [-1, 1]) { top.add(k.ball(0.17, eye, [0.19 * s, 0.4, 0.1]), k.ball(0.09, ink, [0.19 * s, 0.4, 0.24], [0.9, 1.1, 0.5])); const l = k.box(0.38, 0.12, 0.24, toe, [0.19 * s, 0.55, 0.14]); l.rotation.z = s * 0.45; top.add(l); }
  const g = k.group([0, 0, 0], neck, top, jaw);
  return { root: g, pose: ({ a: t, u }) => { g.rotation.z = sin(t) * 0.07; top.rotation.x = -0.12 - (sin(t) > 0 ? sin(t) * 0.14 : 0) - (u > 0.5 ? 0.1 : u * 1.2); jaw.rotation.x = 0.12 + (sin(t) > 0 ? sin(t) * 0.14 : 0) + (u < 0.5 ? u : 0); } };
});

const klammer = foe('klammer', { scale: 25, canvas: 110, centerY: 0.5, fps: 9 }, (k) => {
  const wood = k.mat('#d9a566'), dark = k.mat('#a8743f'), steel = k.mat('#aab4cc', { weight: 1.5 });
  const g = k.group([0, 0.5, 0], k.sdf(S.egg(0, 0, 0, 0.52, 0.32, 0.36), wood, [[-0.7, -0.5, -0.5], [0.7, 0.5, 0.5]]));
  for (const x of [-0.14, 0, 0.14]) { const t = k.torus(0.35, 0.045, steel, [x, 0.02, 0]); t.rotation.y = PI / 2; g.add(t); }
  const legs = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => { const l = k.group([0.36 * s, -0.12, -0.2 + i * 0.18], k.sdf(S.limb([0, 0, 0], [0.26 * s, -0.36, 0], 0.075, 0.045), dark, [[-0.45, -0.5, -0.15], [0.45, 0.15, 0.15]], 0.035)); g.add(l); return l; }));
  const claws = [-1, 1].map((s) => {
    const c = k.group([0.56 * s, 0.05, 0.26]), half = (d: number) => { const h = k.box(0.15, 0.62, 0.14, (_x, y) => (y > 0.2 ? dark : wood), [0.09 * d, 0.3, 0]); h.rotation.z = -d * 0.16; return h; };
    c.add(k.ball(0.13, dark), half(-1), half(1)); const r = k.torus(0.12, 0.04, steel, [0, 0.2, 0]); r.rotation.x = PI / 2; c.add(r); c.rotation.z = -0.35 * s; g.add(c); return c;
  });
  const stalks = [-1, 1].map((s) => k.group([0.17 * s, 0.24, 0.2], k.tube(0.05, 0.045, 0.22, wood, [0, 0, 0], 9), k.ball(0.13, k.mat('#fff8ee', { weight: 2 }), [0, 0.28, 0]), k.ball(0.075, k.mat(INK, { flat: true, weight: 4 }), [0, 0.28, 0.1], [0.9, 1.2, 0.5]))); g.add(...stalks);
  g.add(k.ball(0.08, k.mat('#ef8f86', { weight: 1.5 }), [0.3, 0.02, 0.32], [1.1, 0.6, 0.4]), k.ball(0.08, k.mat('#ef8f86', { weight: 1.5 }), [-0.3, 0.02, 0.32], [1.1, 0.6, 0.4]));
  return { root: g, pose: ({ a, u }) => { g.position.y = 0.5 + abs(sin(a)) * 0.05; g.rotation.z = sin(a) * 0.05; legs.forEach((l, i) => (l.rotation.z = sin(a + i * 2) * 0.18)); claws.forEach((c, i) => { const s = i ? 1 : -1; c.rotation.set(u * 0.9, 0, -0.35 * s + sin(a + i * PI) * 0.12 * s - (u > 0.5 ? s * 0.3 : -s * u)); }); } };
});

const spinne = foe('spinne', { scale: 25, canvas: 128, centerY: 0.6 }, (k) => {
  const fur = k.mat('#5d5488'), light = k.mat('#8b7fc0'), sock = k.mat('#ffb14f', { weight: 1.4 }), w = k.mat('#fff8ee', { weight: 2 }), ink = k.mat(INK, { flat: true, weight: 4 });
  const g = k.group([0, 0.66, 0], k.sdf(S.melt(0.14, S.ball(0, 0.12, -0.42, 0.44), S.ball(0, 0, 0.1, 0.36)), (x, y, z) => (y > 0.28 && z < -0.2 && abs(sin(x * 9)) < 0.5 && y < 0.5 ? light : fur), [[-0.65, -0.55, -1.05], [0.65, 0.75, 0.65]], 0.05));
  for (const s of [-1, 1]) g.add(k.ball(0.145, w, [0.15 * s, 0.1, 0.38]), k.ball(0.08, ink, [0.14 * s, 0.09, 0.5], [0.9, 1.15, 0.5]), k.ball(0.075, w, [0.3 * s, 0.26, 0.24]), k.ball(0.04, ink, [0.31 * s, 0.26, 0.31]));
  g.add(k.ball(0.07, k.mat('#7a2f45', { flat: true, weight: 3 }), [0, -0.12, 0.43], [1.3, 0.7, 0.5]));
  const legs = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => {
    const l = k.group([0.22 * s, -0.02, 0.24 - i * 0.18]), f = (i - 1.5) * -0.24;
    l.add(k.sdf(S.melt(0.03, S.limb([0, 0, 0], [0.46 * s, 0.34, f * 0.7], 0.075, 0.055), S.limb([0.46 * s, 0.34, f * 0.7], [0.78 * s, -0.62, f * 1.6], 0.055, 0.06)), (_x, y) => (y < -0.4 ? sock : fur), [[-1, -0.78, -0.8], [1, 0.5, 0.8]], 0.05)); g.add(l); return l;
  }));
  return { root: g, pose: ({ a, u }) => { g.position.y = 0.66 + sin(a) * 0.04; legs.forEach((l, i) => { l.rotation.z = -sin(a) * 0.03 * (i < 4 ? -1 : 1); if (i % 4 === 0) l.rotation.x = -u * 1.1; }); } };
});

const knolle = foe('knolle', { scale: 30, canvas: 110, centerY: 0.75 }, (k) => {
  const skin = k.mat('#c79a63'), spot = k.mat('#9c7142', { weight: 1.4 }), bud = k.mat('#a6cf6b', { weight: 1.3 }), tip = k.mat('#e59ad0', { weight: 1.5 }), lid = k.mat('#a8804d'), rnd = seeded(8);
  const spots = Array.from({ length: 9 }, () => [rnd() * 1 - 0.5, rnd() * 1.2 - 0.6, rnd() - 0.3]), g = k.group([0, 0.68, 0]);
  g.add(k.sdf(S.melt(0.25, S.egg(0, 0, 0, 0.54, 0.6, 0.48), S.ball(0.2, -0.28, 0, 0.42), S.ball(-0.16, 0.3, 0, 0.38)), (x, y, z) => (spots.some((p) => Math.hypot(x - p[0], y - p[1], (z - p[2]) * 0.5) < 0.085) ? spot : skin), [[-0.75, -0.85, -0.7], [0.8, 0.85, 0.7]], 0.045), face(k, { x: 0.2, y: 0.14, z: 0.45, r: 0.12, lid, tilt: 0.4, mouth: 'frown', blush: '#e08a6a' }));
  const buds = ([[-0.1, 0.62, 0, 0.1], [0.24, 0.5, 0.05, -0.5], [-0.42, 0.42, 0, 0.7], [0.55, 0.08, 0, -1.2], [-0.52, -0.1, 0, 1.3]] as [number, number, number, number][]).map(([x, y, z, r]) => { const b = k.group([x, y, z], k.sdf(S.limb([0, 0, 0], [0.04, 0.26, 0], 0.075, 0.05), bud, [[-0.2, -0.12, -0.15], [0.2, 0.4, 0.15]], 0.03), k.ball(0.075, tip, [0.04, 0.33, 0])); b.rotation.z = r; g.add(b); return { b, r }; });
  for (const s of [-1, 1]) g.add(k.ball(0.15, lid, [0.25 * s, -0.62, 0.12], [1, 0.6, 1.3]));
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.035); g.rotation.z = cos(a) * 0.05; buds.forEach(({ b, r }, i) => (b.rotation.z = r + sin(a + i) * 0.16)); g.rotation.x = u * 0.5; } };
});

const seife = foe('seife', { scale: 25, canvas: 110, centerY: 0.7 }, (k) => {
  const soap = k.mat('#f7a9c4'), hi = k.mat('#ffd3e0'), foam = k.mat('#f4fbff'), bub = k.mat(['#7fb5e0', '#a5d3f2', '#cdebff', '#effaff', '#ffffff'], { soft: true });
  const g = k.group([0, 0.5, 0], k.sdf(S.cut(S.box(0, 0, 0, 0.58, 0.36, 0.34, 0.2), S.egg(0, 0.05, 0.42, 0.42, 0.22, 0.1), 0.05), (x, y, z) => (z > 0.2 && Math.hypot(x / 0.44, (y - 0.05) / 0.24) < 1 ? hi : soap), [[-0.75, -0.5, -0.5], [0.75, 0.5, 0.5]], 0.04), face(k, { x: 0.2, y: 0.08, z: 0.33, r: 0.11, blush: '#ff6f98', mouth: 'smile' }));
  g.add(k.sdf(S.melt(0.06, S.ball(-0.25, 0.4, 0, 0.18), S.ball(0, 0.46, 0.05, 0.22), S.ball(0.26, 0.4, 0, 0.17), S.ball(0.42, 0.28, 0.05, 0.13)), foam, [[-0.55, 0.1, -0.35], [0.65, 0.8, 0.4]], 0.04));
  const base = k.sdf(S.melt(0.08, ...[-0.5, -0.25, 0.02, 0.28, 0.52].map((x, i) => S.ball(x, 0.08, 0.1 + (i % 2) * 0.12, 0.16))), foam, [[-0.8, -0.15, -0.2], [0.8, 0.35, 0.5]], 0.04);
  const bubbles = [0, 1, 2].map((i) => { const b = k.ball(0.1, bub); g.add(b); return { b, i }; }), root = k.group([0, 0, 0], g, base);
  return { root, pose: ({ a, t, u }) => { g.position.set(sin(a) * 0.06, 0.52 + abs(cos(a)) * 0.05, 0); g.rotation.z = sin(a) * 0.09; bubbles.forEach(({ b, i }) => { const q = (t + i / 3) % 1; b.position.set(-0.5 + i * 0.5 + sin(q * 6) * 0.08, 0.35 + q * 0.75, 0.1); b.scale.setScalar(0.12 * sin(q * PI) + 0.01); }); g.rotation.x = u * 0.4; } };
});

const schlurf = foe('schlurf', { scale: 29, canvas: 136, centerY: 0.85, fps: 6 }, (k) => {
  const lint = k.mat('#8f9bb8'), light = k.mat('#b9c3d9'), dark = k.mat('#6a7596'), sockA = k.mat('#e8705a', { weight: 1.3 }), but = k.mat('#ffd166', { weight: 1.6 });
  const g = k.group([0, 0, 0], k.sdf(S.melt(0.22, S.egg(0, 0.62, 0, 0.92, 0.68, 0.7), S.egg(0, 0.12, 0.05, 1.15, 0.2, 0.85), S.ball(0.3, 1.18, -0.1, 0.36), S.ball(-0.35, 1.1, -0.05, 0.3)), (x, y, z) => (sin(x * 8 + y * 3) * sin(y * 7 + z * 5) > 0.5 ? light : sin(x * 5 - y * 9) * sin(z * 6 + 2) > 0.62 ? dark : lint), [[-1.4, -0.15, -1.1], [1.4, 1.75, 1.1]], 0.06));
  g.add(face(k, { x: 0.3, y: 0.82, z: 0.64, r: 0.17, kind: 'white', lid: lint, tilt: 0.15, blush: null, mouth: 'open', mouthY: 0.4 }));
  const s = k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0, 0.3, 0], 0.12, 0.13), S.limb([0, 0, 0], [0.22, -0.04, 0.05], 0.12, 0.11)), (_x, y) => (Math.floor(y * 12 + 20) % 2 ? sockA : light), [[-0.25, -0.2, -0.2], [0.45, 0.5, 0.25]], 0.035, [0.42, 1.38, 0.1]); s.rotation.z = -0.35; g.add(s);
  for (const [x, y, z] of [[-0.62, 0.42, 0.62], [0.72, 0.36, 0.6]] as V[]) { const b = k.tube(0.12, 0.12, 0.06, but, [x, y, z], 16); b.rotation.set(1.3, 0, -x * 0.6); g.add(b); }
  g.add(rope(k, [[-0.5, 1.2, 0.2], [-0.75, 1.5, 0.2], [-0.5, 1.75, 0.15], [-0.3, 1.5, 0.2]], 0.035, sockA));
  return { root: g, pose: ({ a, u }) => { g.scale.set(1 + sin(a) * 0.045 + u * 0.05, 1 - sin(a) * 0.05 + (u > 0.5 ? -0.08 : u * 0.4), 1 + sin(a) * 0.045); g.rotation.z = cos(a) * 0.025; } };
});

const buegeleisen = foe('buegeleisen', { scale: 32, canvas: 150, centerY: 0.9, yaw: -42 }, (k) => {
  const steel = k.mat(['#4d5a80', '#7685ac', '#a7b4d0', '#d5deee', '#ffffff']), shell = k.mat('#e8584f'), cream = k.mat('#ffeeda'), dial = k.mat('#ffc83d', { weight: 1.5 }), hot = k.mat(['#e05a2e', '#ff8a3d', '#ffb648', '#ffe08a', '#ffffff'], { glow: 1, soft: true }), steam = k.mat('#eef4ff', { soft: true });
  // Seen from above an iron is a pointed arch.
  const arch: [number, number][] = Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * PI; return [cos(t) * 0.62, (sin(t) ** 0.8) * 1.15 - 0.55] as [number, number]; });
  const slab = (h: number, y: number, m: typeof steel, sc: number) => { const c = k.cookie(arch, h, m, [0, y, 0], 0.05); c.rotation.x = PI / 2; c.scale.set(sc, sc, 1); return c; };
  const g = k.group([0, 0.12, 0], slab(0.1, 0, hot, 0.98), slab(0.16, 0.14, steel, 1), slab(0.42, 0.45, shell, 0.86));
  g.add(k.sdf(S.egg(0, 0.66, -0.05, 0.42, 0.22, 0.62), shell, [[-0.6, 0.3, -0.85], [0.6, 1, 0.75]]));
  g.add(k.sdf(S.melt(0.12, S.limb([0, 0.75, 0.4], [0, 1.2, 0.22], 0.13, 0.13), S.limb([0, 1.2, 0.22], [0, 1.22, -0.4], 0.14, 0.14), S.limb([0, 1.22, -0.4], [0, 0.7, -0.5], 0.13, 0.13)), cream, [[-0.35, 0.5, -0.75], [0.35, 1.5, 0.7]]));
  const d = k.tube(0.17, 0.17, 0.07, dial, [0, 0.84, 0.02], 20); g.add(d);
  g.add(face(k, { x: 0.22, y: 0.5, z: 0.5, r: 0.13, kind: 'white', lid: k.mat('#b83c40'), tilt: 0.5, mouth: 'frown', mouthY: 0.2, blush: null }));
  g.add(rope(k, [[0, 1.2, -0.5], [0.1, 1.5, -0.8], [0.5, 1.5, -0.9], [0.6, 1.1, -0.95], [0.9, 1.2, -0.9]], 0.05, k.mat('#4d466b')));
  const puff = [0, 1, 2].map((i) => { const m = k.ball(0.14, steam); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { g.position.y = 0.12 + abs(sin(a)) * 0.05 + (u > 0 && u < 0.5 ? 0.35 : 0); puff.forEach(({ m, i }) => { const q = (t + i / 3) % 1; m.position.set((i - 1) * 0.55, 0.1 + q * 0.55, 0.35 - q * 0.4); m.scale.setScalar(0.2 * sin(q * PI) + 0.01); }); } };
});

const falle = foe('falle', { scale: 34, canvas: 150, centerY: 0.7, yaw: -38 }, (k) => {
  const wood = k.mat('#c9975a'), grain = k.mat('#a8743f'), steel = k.mat('#b4bfd6', { weight: 1.3 }), cheese = k.mat('#ffc83d'), hole = k.mat('#e09a2a');
  const g = k.group([0, 0.12, 0], k.box(1.2, 0.2, 1.5, (x, y, z) => (abs(sin(x * 7 + sin(z * 2) * 0.8)) < 0.22 ? grain : wood)));
  const bar = k.group([0, 0.14, -0.05]), jaw = k.group([0, 0, 0], rope(k, [[-0.5, 0, 0], [-0.52, 0.4, 0], [-0.48, 0.84, 0], [0, 0.9, 0], [0.48, 0.84, 0], [0.52, 0.4, 0], [0.5, 0, 0]], 0.055, steel, 48)); bar.add(jaw);
  for (let i = -3; i <= 3; i++) if (abs(i) > 0) { const t = k.tube(0.07, 0.01, 0.17, steel, [i * 0.13, 0.86, 0.03], 9); t.rotation.x = PI * 0.62; jaw.add(t); }
  for (let i = 0; i < 6; i++) { const c = k.torus(0.12, 0.035, steel, [-0.42 + i * 0.05 + (i > 2 ? 0.58 : 0), 0.14, -0.05]); c.rotation.y = PI / 2; g.add(c); }
  g.add(bar);
  const w = k.sdf(S.box(0, 0, 0, 0.22, 0.17, 0.2, 0.05), (x, y, z) => (Math.hypot(x - 0.05, y - 0.02) < 0.07 || Math.hypot(z, y + 0.05) < 0.06 || Math.hypot(x + 0.14, y + 0.1) < 0.05 ? hole : cheese), [[-0.3, -0.25, -0.3], [0.3, 0.25, 0.3]], 0.035, [0, 0.27, 0.38]); w.rotation.y = 0.5; g.add(w);
  // Two eyes on the arch: it is the trap that looks at you.
  const eyes = k.group([0, 0.98, 0.02], face(k, { x: 0.2, y: 0, z: 0, r: 0.15, kind: 'white', lid: k.mat('#8b98b8'), tilt: 0.45, blush: null })); jaw.add(eyes);
  return { root: g, pose: ({ a, u }) => { bar.rotation.x = -0.35 + sin(a) * 0.05 + (u > 0.5 ? 1.5 : -u); g.position.y = 0.12 + (u > 0.5 ? 0.12 : 0); } };
});

const schleuder = foe('schleuder', { scale: 41, canvas: [150, 140], centerY: 0.95, yaw: -34, fps: 10 }, (k) => {
  const white = k.mat('#eef0fa'), grey = k.mat('#b9bfd8'), rim = k.mat('#8f9ac0'), glass = k.mat(['#2c4a80', '#3d6aa8', '#5f97cf', '#9fcdf0', '#e8fbff']), foam = k.mat('#f7fdff'), pink = k.mat('#ff8fb0', { weight: 1.4 }), red = k.mat('#e8584f', { weight: 1.4 }), blue = k.mat('#5b8fe0', { weight: 1.3 });
  const g = k.group([0, 0.9, 0], k.sdf(S.box(0, 0, 0, 0.8, 0.85, 0.66, 0.12), (_x, y, z) => (y > 0.5 && z > 0.5 ? grey : white), [[-0.95, -1, -0.8], [0.95, 1, 0.8]], 0.05));
  const drum = k.group([0, -0.12, 0.66]); g.add(drum);
  const r = k.geo(new THREE.TorusGeometry(0.5, 0.09, 12, 40), rim), pane = k.ball(0.47, glass, [0, 0, -0.02], [1, 1, 0.32]); drum.add(r, pane);
  // The wash behind the glass doubles as the mouth.
  const wash = k.group([0, 0, 0.12]); drum.add(wash);
  for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2; wash.add(k.ball(i % 3 ? 0.13 : 0.1, [foam, red, blue, foam, pink, foam][i], [cos(t) * 0.24, sin(t) * 0.24, 0], [1.2, 0.8, 0.4])); }
  g.add(face(k, { x: 0.3, y: 0.66, z: 0.62, r: 0.125, kind: 'white', lid: k.mat('#8f9ac0'), tilt: 0.45, blush: '#ff8fb0' }));
  for (const [x, m] of [[-0.62, red], [0.62, blue]] as const) { const b = k.tube(0.07, 0.07, 0.06, m, [x, 0.66, 0.66], 14); b.rotation.x = PI / 2; g.add(b); }
  const lid = k.group([0, 0.9, 0], k.sdf(S.melt(0.05, ...[-0.55, -0.25, 0.05, 0.35, 0.58].map((x, i) => S.ball(x, 0.02 + (i % 2) * 0.06, (i % 3) * 0.14 - 0.1, 0.18))), foam, [[-0.85, -0.2, -0.45], [0.85, 0.4, 0.5]], 0.05)); g.add(lid);
  for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) g.add(k.tube(0.1, 0.12, 0.1, rim, [x, -0.93, z], 12));
  const hose = rope(k, [[0.75, -0.3, -0.4], [1.05, -0.4, -0.3], [1.1, -0.8, -0.1], [1.3, -0.86, 0.1]], 0.08, grey); g.add(hose);
  return { root: g, pose: ({ a, t, u, frame }) => { wash.rotation.z = -t * PI * 2 - u * 3; g.position.set(sin(a * 2) * 0.02, 0.92 + abs(sin(a)) * 0.03 + (u ? 0.08 : 0), 0); g.rotation.z = sin(a) * 0.03 + (u ? (frame % 2 ? 0.09 : -0.09) : 0); lid.scale.y = 1 + sin(a) * 0.12; } };
});

const kessel = foe('kessel', { scale: 40, canvas: [150, 150], centerY: 1.0, yaw: -34, fps: 8 }, (k) => {
  const iron = k.mat('#59608f'), dark = k.mat('#3d4470'), brass = k.mat('#e8b04a', { weight: 1.3 }), fire = k.mat(['#e0482e', '#ff7a35', '#ffb03d', '#ffe07a', '#ffffff'], { glow: 1, soft: true }), dial = k.mat('#fff3df', { weight: 1.4 }), red = k.mat('#e8584f', { weight: 2, flat: true }), steam = k.mat('#e6ecff', { soft: true }), rust = k.mat('#a8685a');
  const g = k.group([0, 0.18, 0], k.lathe([[0.02, 0], [0.62, 0.02], [0.78, 0.2], [0.82, 0.7], [0.76, 1.2], [0.5, 1.48], [0.02, 1.56]], (x, y, z) => (sin(x * 6) * sin(y * 5 + 1) * sin(z * 7) > 0.55 ? rust : iron), [0, 0, 0], 40));
  for (const y of [0.24, 1.14]) { const t = k.torus(0.8 - (y > 1 ? 0.0 : 0), 0.055, dark, [0, y, 0]); t.rotation.x = PI / 2; g.add(t); }
  for (let i = 0; i < 14; i++) { const t = (i / 14) * PI * 2; g.add(k.ball(0.045, brass, [cos(t) * 0.86, 1.14, sin(t) * 0.86])); }
  // The hatch with the fire is his mouth.
  g.add(k.sdf(S.box(0, 0.42, 0.74, 0.42, 0.22, 0.12, 0.1), dark, [[-0.6, 0.1, 0.5], [0.6, 0.75, 1]], 0.04)); const f = k.sdf(S.box(0, 0.42, 0.82, 0.34, 0.15, 0.08, 0.07), fire, [[-0.5, 0.15, 0.6], [0.5, 0.7, 1]], 0.035); g.add(f);
  for (const x of [-0.17, 0, 0.17]) g.add(k.box(0.045, 0.32, 0.04, dark, [x, 0.42, 0.92]));
  g.add(face(k, { x: 0.27, y: 0.92, z: 0.76, r: 0.15, kind: 'white', lid: dark, tilt: 0.55, blush: '#ff8a5a' }));
  const gauge = k.group([0.28, 1.5, 0.3], k.tube(0.05, 0.05, 0.2, brass, [0, -0.15, 0], 9)); const plate = k.tube(0.18, 0.18, 0.07, dial, [0, 0.16, 0], 20); plate.rotation.x = PI / 2; const ring = k.torus(0.18, 0.04, brass, [0, 0.16, 0.03]), hand = k.group([0, 0.16, 0.08], k.box(0.035, 0.16, 0.03, red, [0, 0.06, 0])); gauge.add(plate, ring, hand); g.add(gauge);
  g.add(k.sdf(S.melt(0.06, S.limb([-0.3, 1.35, -0.1], [-0.35, 1.8, -0.1], 0.13, 0.13), S.limb([-0.35, 1.8, -0.1], [-0.72, 1.92, -0.1], 0.13, 0.13)), brass, [[-1, 1.1, -0.35], [0, 2.15, 0.2]], 0.045));
  const arms = [-1, 1].map((s) => { const m = k.group([0.78 * s, 0.75, 0.05], rope(k, [[0, 0, 0], [0.24 * s, -0.05, 0.05], [0.32 * s, -0.35, 0.18]], 0.085, brass), k.ball(0.16, dark, [0.32 * s, -0.42, 0.2])); g.add(m); return m; });
  for (const s of [-1, 1]) g.add(k.tube(0.16, 0.13, 0.22, dark, [0.4 * s, -0.17, 0.2], 12));
  const puffs = [0, 1, 2].map((i) => { const m = k.ball(0.15, steam); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { g.scale.set(1 + sin(a) * 0.02, 1 - sin(a) * 0.02, 1 + sin(a) * 0.02); hand.rotation.z = -0.4 + sin(a * 2) * 0.4 - u; arms.forEach((m, i) => (m.rotation.x = sin(a + i * PI) * 0.15 - (u > 0.5 ? 1.2 : 0) + (u < 0.5 ? u : 0))); f.scale.y = 1; puffs.forEach(({ m, i }) => { const q = (t + i / 3) % 1; m.position.set(-0.8 - q * 0.3, 1.95 + q * 0.5, -0.1); m.scale.setScalar(0.19 * sin(q * PI) + 0.01); }); } };
});

/** A moth: `big` is the baron with crown and fur collar. */
const moth = (k: Kit, r: number, body: string, fur: string, wing: string, spot: string) => {
  const b = k.mat(body), f = k.mat(fur), w = k.mat(wing), w2 = k.mat(spot, { weight: 1.2 }), edge = k.mat(fur);
  const g = k.group([0, 0, 0], k.sdf(S.melt(0.08 * r, S.egg(0, -0.18 * r, 0, 0.3 * r, 0.42 * r, 0.28 * r), S.ball(0, 0.34 * r, 0.06 * r, 0.34 * r)), (_x, y) => (y < 0.02 * r && Math.floor(y * 8 / r + 20) % 2 ? f : b), [[-0.5 * r, -0.75 * r, -0.45 * r], [0.5 * r, 0.8 * r, 0.55 * r]], 0.04 * r + 0.006));
  const ruff = k.sdf(S.melt(0.05 * r, ...Array.from({ length: 11 }, (_, i) => { const t = (i / 11) * PI * 2; return S.ball(cos(t) * 0.25 * r, 0.08 * r + (i % 2) * 0.04 * r, sin(t) * 0.22 * r, 0.15 * r); })), f, [[-0.5 * r, -0.2 * r, -0.5 * r], [0.5 * r, 0.35 * r, 0.5 * r]], 0.035 * r + 0.006); g.add(ruff);
  const wings = [-1, 1].map((s) => {
    const m = k.group([0.16 * s * r, 0.05 * r, -0.16 * r], k.sdf(S.melt(0.06 * r, S.egg(0.5 * s * r, 0.26 * r, 0, 0.5 * r, 0.4 * r, 0.05 * r), S.egg(0.36 * s * r, -0.28 * r, 0, 0.36 * r, 0.32 * r, 0.05 * r)), (x, y) => { const X = abs(x) / r, Y = y / r, d = Math.hypot(X - 0.6, Y - 0.32), e = Math.hypot(X - 0.42, Y + 0.32); return d < 0.1 || e < 0.07 ? edge : d < 0.2 || e < 0.15 ? w2 : Math.hypot((X - 0.5) / 0.5, (Y - 0.26) / 0.4) > 0.88 && Math.hypot((X - 0.36) / 0.36, (Y + 0.28) / 0.32) > 0.86 ? edge : w; }, [[-1.15 * r, -0.75 * r, -0.2 * r], [1.15 * r, 0.8 * r, 0.2 * r]], 0.04 * r + 0.006)); g.add(m); return m;
  });
  const horns = [-1, 1].map((s) => { const m = k.group([0.12 * s * r, 0.6 * r, 0.1 * r], rope(k, [[0, 0, 0], [0.1 * s * r, 0.2 * r, 0.02], [0.28 * s * r, 0.3 * r, 0.04]], 0.03 * r, f, 14)); for (let i = 1; i < 6; i++) { const c = k.box(0.03 * r, 0.13 * r, 0.03 * r, f, [(0.03 + i * 0.045) * s * r, (0.08 + i * 0.045) * r, 0.03]); c.rotation.z = s * 0.5; m.add(c); } g.add(m); return m; });
  return { g, wings, horns, f, b };
};
const motte = foe('motte', { scale: 29, canvas: 110, centerY: 0.8, fps: 11, yaw: -24 }, (k) => {
  const { g, wings, horns } = moth(k, 0.95, '#c9a9d9', '#fff0dc', '#e8c9a6', '#e07f8f');
  g.add(face(k, { x: 0.14, y: 0.34, z: 0.36, r: 0.13, kind: 'white', lid: k.mat('#9a78b0'), tilt: 0.2, mouth: 'smile', mouthY: 0.22 }));
  // A half eaten thread of wool.
  g.add(rope(k, [[0.05, 0.12, 0.42], [0.12, -0.05, 0.5], [0, -0.25, 0.46], [0.12, -0.45, 0.42]], 0.032, k.mat('#e8566a', { weight: 1.5 }), 16));
  return { root: g, pose: ({ a, u }) => { g.position.y = 0.85 + sin(a) * 0.1; g.rotation.z = cos(a) * 0.08; g.rotation.x = u * 0.4; wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (0.25 + sin(a * 2) * 0.5 + u * 0.4))); horns.forEach((m, i) => (m.rotation.z = sin(a + i) * 0.12)); } };
});
const baron = foe('baron', { scale: 41, canvas: [190, 170], centerY: 1.1, fps: 8, yaw: -20 }, (k) => {
  const { g, wings, horns } = moth(k, 1.3, '#8f6fb8', '#fff3e0', '#c98ab0', '#ffd98a'), gold = k.mat('#ffc83d', { weight: 1.3 }), red = k.mat('#e0476a', { weight: 1.3 }), dark = k.mat('#5a4585'), dust = k.mat('#fff0b8', { soft: true });
  g.add(face(k, { x: 0.2, y: 0.46, z: 0.5, r: 0.155, kind: 'white', lid: dark, tilt: 0.3, mouth: 'fang', mouthY: 0.27, blush: '#ff8fb0' }));
  const mono = k.torus(0.19, 0.03, gold, [0.2, 0.45, 0.6]); g.add(mono, rope(k, [[0.38, 0.4, 0.58], [0.46, 0.15, 0.5], [0.36, -0.05, 0.5]], 0.018, gold, 12));
  const crown = k.group([0, 0.86, 0.06], k.tube(0.22, 0.25, 0.12, gold, [0, 0, 0], 20)); for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2 + 0.5; crown.add(k.tube(0.07, 0.01, 0.18, gold, [cos(t) * 0.21, 0.13, sin(t) * 0.21], 8), k.ball(0.042, red, [cos(t) * 0.21, 0.24, sin(t) * 0.21])); } g.add(crown);
  for (const y of [-0.12, -0.3, -0.48]) g.add(k.ball(0.05, gold, [0, y, 0.38 + (y > -0.2 ? 0.04 : 0)]));
  const arms = [-1, 1].map((s) => { const m = k.group([0.34 * s, 0, 0.18], rope(k, [[0, 0, 0], [0.22 * s, -0.12, 0.12], [0.16 * s, -0.24, 0.34]], 0.05, dark, 14), k.ball(0.095, k.mat('#fff3e0'), [0.16 * s, -0.25, 0.37])); g.add(m); return m; });
  // He is eating a jumper with a fork.
  arms[0].add(k.box(0.03, 0.3, 0.03, k.mat('#e2eaf6', { weight: 1.4 }), [-0.16, -0.08, 0.4]), k.box(0.13, 0.1, 0.03, k.mat('#e2eaf6', { weight: 1.4 }), [-0.16, 0.1, 0.4])); arms[1].add(k.sdf(S.melt(0.05, S.box(0, 0, 0, 0.17, 0.17, 0.05, 0.04), S.limb([0.12, 0.1, 0], [0.32, -0.06, 0], 0.07, 0.06)), (_x, y) => (Math.floor(y * 14 + 20) % 2 ? red : k.mat('#ffd9e0')), [[-0.3, -0.3, -0.15], [0.45, 0.3, 0.15]], 0.03, [0.2, -0.42, 0.4]));
  const bits = Array.from({ length: 7 }, (_, i) => { const m = k.ball(0.045, dust); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { g.position.y = 1.15 + sin(a) * 0.08 + u * 0.1; g.rotation.x = u * 0.35; wings.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (0.15 + sin(a) * 0.28 + (u > 0.5 ? -0.3 : u * 1.6)))); horns.forEach((m, i) => (m.rotation.z = sin(a + i) * 0.1)); crown.rotation.z = sin(a) * 0.06; arms.forEach((m, i) => (m.rotation.x = sin(a + i * PI) * 0.12 - u * 0.8)); bits.forEach(({ m, i }) => { const q = (t + i / 7) % 1; m.position.set(cos(i * 2.4) * 1.0, 0.4 - q * 1.4, sin(i * 2.4) * 0.35); m.scale.setScalar(0.055 * sin(q * PI) + 0.004); }); } };
});
const stiefel = foe('stiefel', { scale: 32, canvas: 120, centerY: 0.8 }, (k) => {
  const rub = k.mat('#ffc22e'), sole = k.mat('#e07a2e'), hole = k.mat('#5a3d63', { flat: true }), blue = k.mat('#4f9fd8', { weight: 1.3 }), drop = k.mat(['#4f9fd8', '#7cc3f0', '#a8e0ff', '#e0f7ff', '#ffffff']);
  const g = k.group([0, 0.06, 0], k.sdf(S.cut(S.melt(0.14, S.limb([0, 0.3, -0.22], [0, 1.25, -0.24], 0.36, 0.38), S.egg(0, 0.24, 0.2, 0.38, 0.3, 0.55)), S.limb([0, 1.3, -0.24], [0, 1.8, -0.24], 0.27, 0.3), 0.04), (_x, y, z) => (y < 0.09 ? sole : y > 1.32 ? sole : z > 0.52 && y < 0.36 ? sole : rub), [[-0.6, -0.1, -0.8], [0.6, 1.8, 0.95]], 0.045));
  g.add(k.tube(0.28, 0.28, 0.04, hole, [0, 1.4, -0.24], 24)); const loop = k.torus(0.12, 0.035, sole, [0.4, 1.3, -0.24]); loop.rotation.y = PI / 2; g.add(loop);
  g.add(face(k, { x: 0.17, y: 0.9, z: 0.13, r: 0.13, kind: 'white', lid: k.mat('#e09a1f'), tilt: 0.42, mouth: 'open', mouthY: 0.27, blush: '#ff8f5a' })); g.add(k.cookie(star(5, 0.13, 0.06), 0.05, blue, [0.3, 0.42, 0.42], 0.02));
  const wet = [0, 1, 2, 3, 4].map((i) => { const m = k.ball(0.075, drop); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { squash(g, 1 + sin(a) * 0.04 - (u > 0.5 ? 0.14 : 0)); g.position.y = 0.06 + max(0, sin(a)) * 0.05 + (u && u < 0.5 ? 0.45 : 0); g.rotation.z = cos(a) * 0.05; wet.forEach(({ m, i }) => { const q = (t + i / 5) % 1, d = i * 1.35 - 0.4; m.position.set(cos(d) * (0.35 + q * 0.45), 0.05 + sin(q * PI) * (0.2 + u * 0.4), sin(d) * 0.4 + 0.3); m.scale.setScalar(0.03 + (1 - q) * 0.045 + u * 0.03); }); } };
});
const werkzeugkiste = foe('werkzeugkiste', { scale: 38, canvas: [160, 140], centerY: 0.9, yaw: -30 }, (k) => {
  const red = k.mat('#e0525a'), deep = k.mat('#a83a50'), steel = k.mat('#c3cce0'), dark = k.mat('#4a3b58', { flat: true }), wood = k.mat('#d9a05a'), yel = k.mat('#ffc83d', { weight: 1.3 }), w = k.mat('#fff8ee', { weight: 1.6 });
  const g = k.group([0, 0.1, 0], k.sdf(S.box(0, 0.38, 0, 0.88, 0.38, 0.48, 0.1), (x, y) => (abs(x) > 0.74 ? deep : y > 0.66 ? steel : red), [[-1.05, -0.15, -0.65], [1.05, 0.95, 0.65]], 0.05), k.box(1.55, 0.06, 0.8, dark, [0, 0.77, 0]));
  const lid = k.group([0, 0.8, -0.45], k.sdf(S.melt(0.05, S.box(0, 0.14, 0.45, 0.88, 0.14, 0.48, 0.1), S.box(0, 0.26, 0.45, 0.7, 0.08, 0.32, 0.08)), (x) => (abs(x) > 0.74 ? deep : red), [[-1.05, -0.15, -0.2], [1.05, 0.5, 1.1]], 0.05)); g.add(lid); const grip = rope(k, [[-0.38, 0.3, 0.45], [-0.34, 0.5, 0.45], [0.34, 0.5, 0.45], [0.38, 0.3, 0.45]], 0.055, steel, 24); lid.add(grip);
  lid.add(face(k, { x: 0.3, y: 0.18, z: 0.93, r: 0.14, kind: 'white', lid: deep, tilt: 0.5, blush: null }));
  for (let i = 0; i < 8; i++) { const x = -0.62 + i * 0.177, t = k.tube(0.065, 0.01, 0.17, w, [x, 0.0, 0.88], 8); t.rotation.x = PI; lid.add(t); }
  for (const x of [-0.5, 0.5]) g.add(k.box(0.16, 0.22, 0.06, yel, [x, 0.58, 0.5]));
  g.add(k.ball(0.11, k.mat('#ff9aa8', { weight: 1.4 }), [-0.56, 0.32, 0.47], [1.2, 0.7, 0.4]), k.ball(0.11, k.mat('#ff9aa8', { weight: 1.4 }), [0.56, 0.32, 0.47], [1.2, 0.7, 0.4]));
  const hammer = k.group([-0.86, 0.5, 0.1], rope(k, [[0, 0, 0], [-0.2, 0.02, 0.05], [-0.3, 0.2, 0.12]], 0.06, deep, 12), k.box(0.09, 0.72, 0.09, wood, [-0.32, 0.42, 0.14]), k.box(0.42, 0.2, 0.2, steel, [-0.32, 0.8, 0.14]), k.ball(0.12, yel, [-0.31, 0.22, 0.14])); g.add(hammer);
  const tongs = k.group([0.86, 0.5, 0.1], rope(k, [[0, 0, 0], [0.2, 0.02, 0.05], [0.28, 0.18, 0.15]], 0.06, deep, 12), k.ball(0.12, yel, [0.28, 0.2, 0.16])); const jaws = [-1, 1].map((s) => { const j = k.group([0.28, 0.24, 0.16], rope(k, [[0, 0, 0], [0.13 * s, 0.2, 0], [0.12 * s, 0.38, 0], [0.02 * s, 0.5, 0]], 0.05, steel, 14)); tongs.add(j); return j; }); g.add(tongs);
  const nails = [0, 1, 2].map((i) => { const m = k.group([0, 0, 0], k.tube(0.03, 0.01, 0.24, steel, [0, 0, 0], 8), k.tube(0.07, 0.07, 0.03, steel, [0, 0.12, 0], 10)); g.add(m); return { m, i }; });
  for (const s of [-1, 1]) g.add(k.ball(0.15, deep, [0.55 * s, 0, 0.3], [1.1, 0.6, 1.2]));
  return { root: g, pose: ({ a, u }) => { lid.rotation.x = -0.24 - max(0, sin(a)) * 0.14 - (u > 0.5 ? 0.05 : u * 1.5); g.position.x = sin(a * 3) * 0.012; g.rotation.z = cos(a) * 0.025; hammer.rotation.set(u > 0.5 ? 1.2 : -u * 1.2, 0, sin(a) * 0.1); tongs.rotation.x = -u * 0.6; jaws.forEach((j, i) => (j.rotation.z = (i ? -1 : 1) * (0.12 + sin(a * 2) * 0.12 + u * 0.3))); nails.forEach(({ m, i }) => { m.visible = u > 0.2; m.position.set((i - 1) * 0.4, 0.95 + u * 0.3, 0.7 + u * 0.4); m.rotation.set(1.3, 0, (i - 1) * 0.4); }); } };
});

export default [wollmaus, socke, klammer, spinne, knolle, seife, schlurf, buegeleisen, falle, schleuder, kessel, motte, stiefel, werkzeugkiste, baron];
