import { S, THREE, star } from '@sprites';
import { boss, face, foe, squash } from './parts';

const { sin, cos, abs, max } = Math;

/* ------------------------------------------------ Mondgarten */
const grummel = foe('grummel', (k) => {
  const body = k.mat('#6a5a9e'), belly = k.mat('#8d7cc4'), leaf = k.mat('#5fae62');
  const g = k.group();
  g.add(k.sdf(S.melt(0.22, S.egg(0, 0.42, 0, 0.56, 0.44, 0.5), S.limb([0, 0.7, 0], [0, 1.02, -0.05], 0.22, 0.07)), (_x, y, z) => (z > 0.3 && y < 0.34 ? belly : body), [[-0.75, -0.2, -0.75], [0.75, 1.2, 0.75]]));
  g.add(face(k, { x: 0.2, y: 0.5, z: 0.45, r: 0.13, color: '#fff2b0', lid: body, glow: 0.7 }));
  const sprig = k.group([0, 1.05, -0.05]);
  for (const s of [-1, 1]) { const l = k.ball(0.16, leaf, [0.14 * s, 0.08, 0], [1.2, 0.4, 0.7]); l.rotation.z = 0.5 * s; sprig.add(l); }
  g.add(sprig);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.16); g.position.y = max(0, sin(a)) * 0.2; sprig.rotation.z = cos(a) * 0.3; } };
});

const motte = foe('motte', (k) => {
  const fuzz = k.mat('#e6d3b0'), wing = k.mat('#c98f7c'), spot = k.mat('#fbe3a4', { weight: 2 }), dark = k.mat('#7d5560');
  const g = k.group([0, 0.95, 0]);
  g.add(k.ball(0.33, fuzz, [0, 0, 0], [1, 0.95, 0.95]), k.ball(0.25, wing, [0, -0.18, -0.26], [0.9, 0.85, 1.2]), face(k, { x: 0.14, y: 0.02, z: 0.28, r: 0.09 }));
  for (const s of [-1, 1]) g.add(k.sdf(S.limb([0.1 * s, 0.25, 0.1], [0.28 * s, 0.58, 0.18], 0.04, 0.07), dark, [[-0.45, 0.1, -0.1], [0.45, 0.8, 0.4]], 0.035));
  const wings = [-1, 1].map((s) => {
    const w = k.group([0.16 * s, 0.05, -0.12]);
    const up = k.ball(0.44, (x, y, z) => (Math.hypot(x * 1.2, y, z * 1.2) > 0 && Math.hypot(x - 0.25 * s, z) < 0.38 ? spot : wing), [0.42 * s, 0.05, 0], [1, 0.14, 0.75]);
    w.add(up, k.ball(0.28, wing, [0.3 * s, -0.02, -0.34], [1, 0.16, 0.9]));
    g.add(w);
    return w;
  });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.35 + sin(a) * 0.75))); g.position.y = 0.95 - sin(a) * 0.09; g.rotation.x = 0.2; } };
}, { fps: 16 });

const pilz = foe('schnarchpilz', (k) => {
  const cap = k.mat('#c9535a'), dot = k.mat('#fff0dc', { weight: 1.5 }), stem = k.mat('#f1dcc0'), lid = k.mat('#d9b89a');
  const g = k.group(), top = k.group([0, 0.62, 0]);
  g.add(k.sdf(S.melt(0.1, S.egg(0, 0.32, 0, 0.4, 0.36, 0.36), S.egg(0, 0.1, 0, 0.44, 0.14, 0.4)), stem, [[-0.6, -0.15, -0.6], [0.6, 0.85, 0.6]]), face(k, { x: 0.16, y: 0.36, z: 0.32, r: 0.09, lid, tilt: 0, blush: '#ee9a94' }));
  const dots = [[0, 1, 0.1], [0.7, 0.55, 0.45], [-0.7, 0.6, 0.4], [0, 0.5, 0.9], [0.5, 0.6, -0.65], [-0.5, 0.5, -0.7]].map((v) => new THREE.Vector3(...(v as [number, number, number])).normalize());
  top.add(k.sdf(S.cut(S.egg(0, 0.05, 0, 0.74, 0.56, 0.72), S.box(0, -0.6, 0, 1, 0.55, 1), 0.1), (x, y, z) => {
    const p = new THREE.Vector3(x, y * 1.3, z).normalize();
    return y < 0 ? stem : dots.some((d) => d.dot(p) > 0.962) ? dot : cap;
  }, [[-0.95, -0.25, -0.95], [0.95, 0.85, 0.95]]));
  g.add(top);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.08); g.rotation.z = cos(a) * 0.12; top.rotation.z = -cos(a - 0.6) * 0.12; } };
}, { fps: 7 });

const kastanie = foe('kastanie', (k) => {
  const husk = k.mat('#8fae4c'), tip = k.mat('#d5dd8a'), nut = k.mat('#8a4b35'), pale = k.mat('#e2b98c');
  const g = k.group([0, 0.5, 0]);
  g.add(k.ball(0.45, (_x, y, z) => (z > 0.35 && y < 0.1 ? pale : nut)));
  for (let i = 0; i < 70; i++) {
    const y = 1 - ((i + 0.5) / 70) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(a) * q, y, sin(a) * q);
    if (d.z > 0.5) continue;
    const c = k.tube(0.13, 0.02, 0.27, (_x, h) => (h > 0.16 ? tip : husk), [d.x * 0.42, d.y * 0.42, d.z * 0.42], 9);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c);
  }
  g.add(face(k, { x: 0.17, y: 0.08, z: 0.41, r: 0.1, color: '#fff2b0', lid: nut, glow: 0.4, tilt: 0.5 }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.5 + abs(sin(a)) * 0.16; g.rotation.z = sin(a) * 0.25; } };
});

/* ------------------------------------------------ Nebelmoor */
const geist = foe('geist', (k) => {
  const sheetMat = k.mat('#a9d5dc', { glow: 0.25 }), mouth = k.mat('#3d5570', { flat: true, weight: 3 });
  const g = k.group([0, 0.75, 0]), hem = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2);
  g.add(k.sdf(S.melt(0.14, S.egg(0, 0.05, 0, 0.44, 0.48, 0.42), S.limb([0, 0, 0], [0, -0.3, -0.08], 0.4, 0.32), ...hem.map((h) => S.ball(cos(h) * 0.3, -0.52, sin(h) * 0.3 - 0.1, 0.14))), sheetMat, [[-0.7, -0.8, -0.7], [0.7, 0.7, 0.7]]));
  g.add(face(k, { x: 0.17, y: 0.1, z: 0.37, r: 0.11, color: '#3d5570', blush: '#e7a7c0' }), k.ball(0.08, mouth, [0, -0.09, 0.38], [0.9, 1.2, 0.5]));
  const arms = [-1, 1].map((s) => { const m = k.group([0.38 * s, -0.05, 0.1], k.ball(0.14, sheetMat, [0.08 * s, 0, 0.08], [1, 0.8, 1.3])); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.8 + sin(a) * 0.1; g.rotation.x = 0.12 + cos(a) * 0.06; arms.forEach((m, i) => (m.position.y = -0.05 + sin(a + i * 2) * 0.1)); squash(g, 1 + cos(a) * 0.05); } };
}, { fps: 7 });

const schnecke = foe('schnecke', (k) => {
  const shell = k.mat('#4f8f86'), swirl = k.mat('#b7dca4', { weight: 1.5 }), body = k.mat('#d8b77e'), lid = k.mat('#c19a62');
  const g = k.group(), house = k.group([0, 0.55, -0.16]);
  g.add(k.sdf(S.melt(0.15, S.limb([0, 0.14, -0.5], [0, 0.16, 0.4], 0.12, 0.2), S.limb([0, 0.16, 0.4], [0, 0.5, 0.52], 0.2, 0.22)), body, [[-0.5, -0.15, -0.8], [0.5, 0.95, 0.95]]));
  house.add(k.sdf(S.melt(0.08, S.egg(0, 0, 0, 0.36, 0.48, 0.48), S.ball(0.12, 0, 0, 0.36), S.ball(-0.12, 0, 0, 0.36)), (_x, y, z) => {
    const r = Math.hypot(y, z), a = Math.atan2(y, z) / (Math.PI * 2) + 0.5;
    return ((r / 0.24 + a) % 1) < 0.35 ? swirl : shell;
  }, [[-0.6, -0.65, -0.65], [0.6, 0.65, 0.65]], 0.04));
  g.add(house, face(k, { x: 0.12, y: 0.5, z: 0.7, r: 0.075, lid, tilt: 0 }));
  const stalks = [-1, 1].map((s) => { const m = k.group([0.1 * s, 0.66, 0.5], k.sdf(S.limb([0, 0, 0], [0.08 * s, 0.26, 0.05], 0.05, 0.08), body, [[-0.3, -0.12, -0.2], [0.3, 0.45, 0.25]], 0.035)); g.add(m); return m; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.scale.set(1, 1 - sin(a) * 0.05, 1 + sin(a) * 0.12); house.rotation.x = cos(a) * 0.1; stalks.forEach((m, i) => (m.rotation.x = sin(a + i) * 0.2)); } };
}, { fps: 6 });

const irrlicht = foe('irrlicht', (k) => {
  const flame = k.mat(['#2f8f9a', '#45bfb0', '#7be8c4', '#c0ffe0', '#ffffff'], { glow: 0.9, soft: true }), core = k.mat('#effff4', { glow: 1, flat: true });
  const g = k.group([0, 0.85, 0]);
  const wisps = [0, 1, 2].map((i) => { const m = k.group([0, 0.1, -0.05], k.sdf(S.limb([0, 0, 0], [0, 0.55 - i * 0.1, -0.1], 0.24, 0.04), flame, [[-0.35, -0.3, -0.4], [0.35, 0.7, 0.35]])); m.rotation.z = (i - 1) * 0.7; g.add(m); return m; });
  g.add(k.ball(0.38, (_x, y, z) => (z > 0.55 && y < 0 ? core : flame)), face(k, { x: 0.15, y: 0.03, z: 0.34, r: 0.09, color: '#1f4a5c' }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wisps.forEach((w, i) => { w.scale.y = 1 + sin(a + i * 2.1) * 0.3; w.rotation.z = (i - 1) * 0.7 + sin(a + i) * 0.2; }); g.position.y = 0.85 + sin(a) * 0.08; } };
}, { fps: 10 });

const kraehe = foe('kraehe', (k) => {
  const feather = k.mat('#46507e'), light = k.mat('#6c79ad'), beak = k.mat('#f3b34c', { weight: 1.5 });
  const g = k.group([0, 0.75, 0]);
  g.add(k.sdf(S.melt(0.16, S.egg(0, 0, -0.05, 0.36, 0.34, 0.42), S.ball(0, 0.26, 0.22, 0.29), S.limb([0, 0, -0.35], [0, 0.1, -0.75], 0.14, 0.09)), (_x, y, z) => (z > 0.18 && y < 0.1 ? light : feather), [[-0.6, -0.5, -1], [0.6, 0.75, 0.7]]));
  g.add(k.sdf(S.limb([0, 0.22, 0.42], [0, 0.15, 0.7], 0.11, 0.02), beak, [[-0.2, 0, 0.2], [0.2, 0.4, 0.8]], 0.035), face(k, { x: 0.15, y: 0.34, z: 0.44, r: 0.08, color: '#fff2b0', lid: feather, tilt: 0.5, glow: 0.4 }));
  const wings = [-1, 1].map((s) => { const w = k.group([0.26 * s, 0.1, 0], k.ball(0.4, (x) => (abs(x) > 0.45 ? light : feather), [0.4 * s, 0, -0.08], [1.1, 0.2, 0.7])); g.add(w); return w; });
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.15 + sin(a) * 0.8))); g.position.y = 0.8 - sin(a) * 0.1; } };
}, { fps: 13 });

/* ------------------------------------------------ Frostgipfel */
const schneeling = (name: string, scale: number) => foe(name, (k) => {
  const snow = k.mat('#e4f0fb'), coal = k.mat('#ef8a4a', { weight: 2.5 }), hat = k.mat('#c65478'), pom = k.mat('#fff2d8');
  const g = k.group();
  g.add(k.sdf(S.melt(0.12, S.ball(0, 0.36, 0, 0.42), S.ball(0, 0.86, 0, 0.33)), snow, [[-0.6, -0.15, -0.6], [0.6, 1.3, 0.6]]), face(k, { x: 0.13, y: 0.92, z: 0.29, r: 0.085, blush: '#f0a9bb' }));
  const nose = k.tube(0.07, 0.01, 0.3, coal, [0, 0.84, 0.28], 9); nose.rotation.x = Math.PI / 2; g.add(nose);
  const cap = k.group([0, 1.02, -0.03], k.lathe([[0.36, 0], [0.34, 0.1], [0.24, 0.26], [0.02, 0.4]], (_x, y) => (y < 0.1 ? pom : hat)), k.ball(0.11, pom, [0, 0.44, 0])); g.add(cap);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.12); g.position.y = max(0, sin(a)) * 0.18; cap.rotation.z = cos(a) * 0.15; } };
}, { scale, centerY: 0.7 });

const pinguin = foe('pinguin', (k) => {
  const coat = k.mat('#4d6399'), belly = k.mat('#f7f3ea'), beak = k.mat('#f3a03f', { weight: 1.8 });
  const g = k.group([0, 0.1, 0]);
  g.add(k.sdf(S.melt(0.14, S.egg(0, 0.42, 0, 0.4, 0.44, 0.36), S.ball(0, 0.84, 0.02, 0.32)), (x, y, z) => (z > 0.16 && y < 0.68 && abs(x) < 0.27 || (z > 0.2 && y < 0.92 && abs(x) < 0.23 && abs(x) > 0.02) ? belly : coat), [[-0.6, -0.15, -0.6], [0.6, 1.3, 0.6]], 0.04));
  g.add(face(k, { x: 0.13, y: 0.88, z: 0.29, r: 0.07, lid: coat, tilt: 0.4 }), k.sdf(S.limb([0, 0.77, 0.3], [0, 0.75, 0.46], 0.08, 0.03), beak, [[-0.2, 0.6, 0.1], [0.2, 0.95, 0.6]], 0.035));
  const wings = [-1, 1].map((s) => { const w = k.group([0.36 * s, 0.62, 0], k.ball(0.24, coat, [0.04 * s, -0.2, 0], [0.35, 1.1, 0.7])); g.add(w); return w; });
  const feet = [-1, 1].map((s) => k.ball(0.14, beak, [0.18 * s, 0.06, 0.12], [1, 0.45, 1.3]));
  return { root: k.group([0, 0, 0], g, ...feet), pose: ({ a }) => { g.rotation.z = sin(a) * 0.2; wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.5 + cos(a * 2) * 0.35))); feet.forEach((f, i) => (f.position.y = 0.06 + max(0, sin(a + i * Math.PI)) * 0.14)); } };
}, { centerY: 0.7 });

const zapfen = foe('zapfen', (k) => {
  const ice = k.mat(['#4668b8', '#6ea0e0', '#a5d8f5', '#dcf6ff', '#ffffff'], { glow: 0.3 });
  const g = k.group([0, 0.75, 0]);
  const spike = (r: number, h: number, x: number, z: number, tilt: number) => { const c = k.tube(r, 0.01, h, ice, [x, 0.05, z], 6); c.rotation.z = tilt; return c; };
  const low = k.tube(0.4, 0.05, 0.75, ice, [0, 0.12, 0], 6); low.rotation.x = Math.PI;
  g.add(low, spike(0.32, 0.65, 0, 0, 0), spike(0.2, 0.55, 0.24, -0.05, -0.55), spike(0.2, 0.5, -0.24, -0.05, 0.55), face(k, { x: 0.14, y: -0.02, z: 0.34, r: 0.095, color: '#2c3a78' }));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.85 + sin(a) * 0.1; g.rotation.z = cos(a) * 0.08; } };
}, { fps: 7, centerY: 0.7 });

const yeti = foe('yeti', (k) => {
  const fur = k.mat('#9fc3e6'), skin = k.mat('#5c74b8'), horn = k.mat('#fbe7bd'), lid = k.mat('#7f97cc');
  const g = k.group();
  g.add(k.sdf(S.melt(0.2, S.egg(0, 0.62, 0, 0.62, 0.56, 0.5), S.egg(0, 1.05, 0.05, 0.46, 0.4, 0.42)), (x, y, z) => (z > 0.3 && y > 0.86 && y < 1.26 && abs(x) < 0.33 ? skin : fur), [[-0.9, -0.1, -0.8], [0.9, 1.7, 0.8]]), face(k, { x: 0.17, y: 1.08, z: 0.45, r: 0.09, color: '#fff2b0', lid, tilt: 0.35, glow: 0.4 }));
  for (const s of [-1, 1]) g.add(k.sdf(S.limb([0.32 * s, 1.32, 0], [0.5 * s, 1.62, 0.02], 0.12, 0.03), horn, [[-0.75, 1.1, -0.25], [0.75, 1.8, 0.25]]));
  const arms = [-1, 1].map((s) => { const m = k.group([0.55 * s, 0.85, 0.05], k.sdf(S.limb([0, 0, 0], [0.12 * s, -0.5, 0.12], 0.18, 0.23), (_x, y) => (y < -0.5 ? skin : fur), [[-0.6, -0.95, -0.4], [0.6, 0.35, 0.55]])); g.add(m); return m; });
  const feet = [-1, 1].map((s) => k.ball(0.22, skin, [0.27 * s, 0.12, 0.08], [1, 0.6, 1.2]));
  return { root: k.group([0, 0, 0], g, ...feet), pose: ({ a }) => { g.rotation.z = sin(a) * 0.09; g.position.y = abs(cos(a)) * 0.08; arms.forEach((m, i) => (m.rotation.x = sin(a + i * Math.PI) * 0.6)); feet.forEach((f, i) => { f.position.y = 0.12 + max(0, sin(a + i * Math.PI)) * 0.16; f.position.z = 0.08 + cos(a + i * Math.PI) * 0.18; }); } };
}, { centerY: 0.8 });

/** Pops out of the ground, blinks into the light and dives again. */
const maulwurf = foe('maulwurf', (k) => {
  const fur = k.mat('#6b5a86'), belly = k.mat('#9d86b0'), pink = k.mat('#f4a3a8', { weight: 1.8 }), helmet = k.mat('#e8b13f'), lamp = k.mat('#fff3b8', { glow: 1, weight: 1.6 });
  const g = k.group(), hands: THREE.Group[] = [];
  g.add(k.sdf(S.melt(0.18, S.egg(0, 0.42, 0, 0.46, 0.46, 0.42), S.limb([0, 0.52, 0.3], [0, 0.46, 0.62], 0.2, 0.09)), (_x, y, z) => (z > 0.24 && y < 0.36 ? belly : fur), [[-0.65, -0.15, -0.6], [0.65, 1.05, 0.85]]));
  g.add(k.ball(0.1, pink, [0, 0.48, 0.72]), face(k, { x: 0.2, y: 0.62, z: 0.38, r: 0.075, blush: '#f0a0a8' }));
  for (const s of [-1, 1]) { const m = k.group([0.42 * s, 0.4, 0.2], k.ball(0.2, pink, [0.08 * s, 0, 0.05], [0.6, 1, 0.8])); g.add(m); hands.push(m); }
  const hat = k.group([0, 0.82, -0.02], k.lathe([[0.4, 0], [0.38, 0.08], [0.32, 0.2], [0.18, 0.3], [0.01, 0.34]], helmet), k.ball(0.11, lamp, [0, 0.12, 0.34])); hat.rotation.x = -0.12; g.add(hat);
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { squash(g, 1 + sin(a) * 0.09); hands.forEach((m, i) => (m.rotation.x = sin(a + i * Math.PI) * 0.7)); hat.rotation.z = cos(a) * 0.1; } };
});

/** A small toad that only ever moves by jumping. */
const unke = foe('unke', (k) => {
  const skin = k.mat('#7a7f4a'), belly = k.mat('#f2a04c'), dot = k.mat('#4d5636', { weight: 1.4 }), white = k.mat('#fff6d8', { weight: 1.6 }), dark = k.mat('#2b1d33', { flat: true, weight: 4 });
  const g = k.group();
  g.add(k.sdf(S.melt(0.14, S.egg(0, 0.3, 0, 0.5, 0.3, 0.42), S.egg(0, 0.44, 0.2, 0.4, 0.22, 0.3), S.ball(-0.42, 0.18, -0.12, 0.2), S.ball(0.42, 0.18, -0.12, 0.2)), (x, y, z) => (z > 0.2 && y < 0.36 ? belly : sin(x * 11) * sin(z * 10 + 1) > 0.5 ? dot : skin), [[-0.8, -0.1, -0.65], [0.8, 0.85, 0.7]]));
  for (const s of [-1, 1]) g.add(k.ball(0.16, skin, [0.23 * s, 0.68, 0.2]), k.ball(0.125, white, [0.23 * s, 0.7, 0.27]), k.ball(0.07, dark, [0.23 * s, 0.7, 0.38], [1, 1.2, 0.5]));
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => squash(g, 1 + sin(a) * 0.1) };
}, { fps: 7 });

/** A snowball that found out it can roll. */
const lawinchen = foe('lawinchen', (k) => {
  const snow = k.mat('#eaf4ff'), blue = k.mat('#a9c6ec'), twig = k.mat('#7a5562', { weight: 1.5 });
  const g = k.group([0, 0.5, 0]);
  g.add(k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.44), S.ball(0.25, 0.22, -0.12, 0.2), S.ball(-0.28, -0.1, -0.2, 0.2), S.ball(0.05, -0.28, 0.12, 0.2)), (x, y, z) => (sin(x * 8 + y * 5) * cos(z * 7) > 0.45 ? blue : snow), [[-0.7, -0.7, -0.7], [0.7, 0.7, 0.7]]));
  g.add(face(k, { x: 0.15, y: 0.06, z: 0.41, r: 0.1, blush: '#f0a9bb' }));
  for (const s of [-1, 1]) { const t = k.sdf(S.limb([0, 0, 0], [0.3 * s, 0.2, 0], 0.04, 0.03), twig, [[-0.4, -0.1, -0.1], [0.4, 0.35, 0.1]], 0.03); t.position.set(0.4 * s, 0.05, 0); g.add(t); }
  return { root: k.group([0, 0, 0], g), pose: ({ a }) => { g.position.y = 0.5 + abs(sin(a)) * 0.14; g.rotation.z = sin(a) * 0.35; g.rotation.x = cos(a) * 0.18; } };
}, { fps: 12 });

/** The thief: a raccoon with a sack of other people's stardust. */
const stibitz = foe('stibitz', (k) => {
  const fur = k.mat('#8f8aa6'), dark = k.mat('#3d3558'), pale = k.mat('#efe6e6'), sack = k.mat('#d9a45c'), rope = k.mat('#a8513f', { weight: 1.5 }), gold = k.mat('#ffd76e', { glow: 0.8, weight: 1.8 });
  const g = k.group([0, 0.12, 0]), bag = k.group([0.05, 0.5, -0.5]), tail = k.group([0, 0.2, -0.3]);
  g.add(k.sdf(S.melt(0.14, S.egg(0, 0.3, 0, 0.34, 0.32, 0.3), S.egg(0, 0.74, 0.08, 0.42, 0.34, 0.34), S.limb([0, 0.66, 0.3], [0, 0.62, 0.48], 0.14, 0.08)), (x, y, z) => (y > 0.68 && y < 0.88 && z > 0.12 ? dark : z > 0.26 && y < 0.7 || (y >= 0.88 && y < 0.98 && z > 0.2 && abs(x) > 0.08) ? pale : fur), [[-0.6, -0.15, -0.5], [0.6, 1.25, 0.7]], 0.04));
  g.add(face(k, { x: 0.17, y: 0.78, z: 0.41, r: 0.055, color: '#fff2b0', glow: 0.6 }), k.ball(0.06, k.mat('#2b1d33', { flat: true, weight: 3 }), [0, 0.68, 0.56]));
  for (const s of [-1, 1]) g.add(k.ball(0.14, (_x, _y, z) => (z > 0.3 ? pale : dark), [0.3 * s, 1.04, 0.02], [1, 1, 0.6]));
  bag.add(k.sdf(S.melt(0.1, S.ball(0, 0, 0, 0.32), S.limb([0, 0.2, 0], [0, 0.36, 0], 0.13, 0.15)), sack, [[-0.55, -0.55, -0.55], [0.55, 0.8, 0.55]]), k.torus(0.15, 0.05, rope, [0, 0.27, 0]), k.ball(0.08, gold, [0.1, 0.4, 0.05]), k.ball(0.07, gold, [-0.08, 0.42, 0.02])); g.add(bag);
  tail.add(k.sdf(S.limb([0, 0, 0], [0.32, 0.1, -0.42], 0.12, 0.16), (_x, _y, z) => (((z * 7) % 1) + 1) % 1 < 0.5 ? dark : fur, [[-0.3, -0.3, -0.8], [0.65, 0.45, 0.3]], 0.04)); g.add(tail);
  const feet = [-1, 1].map((s) => k.ball(0.13, dark, [0.17 * s, 0.08, 0.06], [0.9, 0.7, 1.3]));
  return { root: k.group([0, 0, 0], g, ...feet), pose: ({ a }) => { g.position.y = 0.12 + abs(sin(a)) * 0.13; g.rotation.x = 0.16; bag.rotation.z = cos(a) * 0.2; bag.position.y = 0.5 + abs(cos(a)) * 0.08; feet.forEach((f, i) => { f.position.z = 0.06 + sin(a + i * Math.PI) * 0.26; f.position.y = 0.08 + max(0, cos(a + i * Math.PI)) * 0.18; }); } };
}, { fps: 14, centerY: 0.7 });

/* ------------------------------------------------ Bosses */
const queen = boss('mottenkoenigin', (k) => {
  const fuzz = k.mat('#f4e6d4'), wing = k.mat('#8c5fa8'), rim = k.mat('#5b3f86'), spot = k.mat('#ffd76e', { glow: 0.6, weight: 1.4 }), gold = k.mat('#f5b942', { glow: 0.25, weight: 1.5 }), dark = k.mat('#5b3f56');
  const g = k.group([0, 1.5, 0]);
  g.add(k.sdf(S.melt(0.2, S.egg(0, 0.35, 0.1, 0.62, 0.55, 0.52), S.egg(0, -0.3, 0, 0.5, 0.42, 0.44), S.limb([0, -0.5, 0], [0, -1, -0.15], 0.36, 0.14)), (_x, y) => (y < -0.45 && ((y * 6) % 1 + 1) % 1 < 0.5 ? wing : fuzz), [[-0.9, -1.4, -0.8], [0.9, 1.1, 0.9]]));
  g.add(face(k, { x: 0.25, y: 0.38, z: 0.57, r: 0.14, lid: fuzz, tilt: 0.2, blush: '#ef9fae' }));
  const crown = k.group([0, 0.86, 0.05], k.tube(0.26, 0.32, 0.16, gold, [0, 0, 0], 16)); for (let i = 0; i < 5; i++) { const h = (i / 5) * Math.PI * 2 + 0.3; crown.add(k.ball(0.08, gold, [sin(h) * 0.29, 0.22, cos(h) * 0.29])); } g.add(crown);
  for (const s of [-1, 1]) g.add(k.sdf(S.melt(0.05, S.limb([0.2 * s, 0.75, 0.15], [0.62 * s, 1.2, 0.3], 0.05, 0.05), S.ball(0.64 * s, 1.24, 0.3, 0.11)), dark, [[-0.9, 0.6, -0.1], [0.9, 1.5, 0.6]], 0.045));
  const wings = [-1, 1].map((s) => {
    const w = k.group([0.35 * s, 0.1, -0.25]);
    const pat = (cx: number, r: number, R: number) => (x: number, _y: number, z: number) => { const d = Math.hypot(x - cx * s, z); return d < r ? spot : d < r + 0.14 ? rim : Math.hypot(x, z) > R ? rim : wing; };
    const up = k.ball(1, pat(0.3, 0.26, 0.86), [0.95 * s, 0.25, 0], [1.05, 0.1, 0.82]), lo = k.ball(1, pat(0.2, 0.3, 0.8), [0.62 * s, -0.05, -0.75], [0.7, 0.1, 0.62]);
    w.add(up, lo); g.add(w); return w;
  });
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => { const c = clip === 'cast'; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (c ? 0.9 + sin(a) * 0.15 : 0.3 + sin(a) * 0.6); w.rotation.x = 0.7; }); g.position.y = 1.5 - (c ? -0.15 : sin(a) * 0.14); g.rotation.x = c ? -0.15 : 0.08; } };
});

const toad = boss('moorkoenig', (k) => {
  const skin = k.mat('#6d8f52'), belly = k.mat('#dfe0a0'), wart = k.mat('#a6bf5e'), gold = k.mat('#f5b942', { glow: 0.25, weight: 1.5 }), white = k.mat('#fff6d8', { weight: 1.3, glow: 0.3 }), pupil = k.mat('#3a2140', { flat: true, weight: 4 }), mouth = k.mat('#7a3650', { flat: true, weight: 1.6 });
  const g = k.group(), sac = k.group([0, 0.62, 0.72]);
  g.add(k.sdf(S.melt(0.3, S.egg(0, 0.85, 0, 1.15, 0.8, 0.95), S.egg(0, 1.35, 0.25, 0.98, 0.52, 0.75)), (_x, y, z) => (z > 0.62 && y < 1.12 ? belly : skin), [[-1.5, -0.2, -1.3], [1.5, 2.2, 1.4]], 0.07));
  g.add(k.sdf(S.limb([-0.6, 1.24, 0.82], [0, 1.16, 1.0], 0.045), mouth, [[-0.8, 1, 0.6], [0.2, 1.4, 1.2]], 0.04), k.sdf(S.limb([0.6, 1.24, 0.82], [0, 1.16, 1.0], 0.045), mouth, [[-0.2, 1, 0.6], [0.8, 1.4, 1.2]], 0.04));
  sac.add(k.ball(0.5, belly, [0, 0, 0], [1.1, 0.8, 0.6])); g.add(sac);
  const lids: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const e = k.group([0.58 * s, 1.85, 0.4], k.ball(0.34, skin), k.ball(0.27, white, [0, 0.03, 0.13]), k.ball(0.15, pupil, [0, 0.02, 0.36], [1.4, 0.7, 0.4])); g.add(e); lids.push(e);
    g.add(k.ball(0.14, wart, [0.95 * s, 1.35, -0.2]), k.ball(0.1, wart, [0.75 * s, 1.55, -0.45]), k.ball(0.12, wart, [0.4 * s, 1.55, -0.55]), k.ball(0.1, wart, [1.1 * s, 0.9, 0.15]));
    g.add(k.sdf(S.melt(0.15, S.egg(0.95 * s, 0.4, -0.25, 0.42, 0.42, 0.6), S.egg(1.05 * s, 0.12, 0.35, 0.34, 0.13, 0.4)), skin, [[-1.6, -0.15, -1], [1.6, 0.95, 0.95]], 0.07));
  }
  const crown = k.group([0.1, 1.82, 0.02], k.tube(0.3, 0.38, 0.2, gold, [0, 0, 0], 16)); for (let i = 0; i < 5; i++) { const h = (i / 5) * Math.PI * 2 + 0.3; crown.add(k.tube(0.1, 0.01, 0.26, gold, [sin(h) * 0.33, 0.18, cos(h) * 0.33], 9)); } crown.rotation.z = -0.16; g.add(crown);
  return { root: k.group([0, 0, 0], g), pose: ({ a, clip }) => { const c = clip === 'cast'; squash(g, c ? 0.86 + sin(a) * 0.04 : 1 + sin(a) * 0.07); sac.scale.setScalar(c ? 1.35 + sin(a) * 0.1 : 1 + sin(a) * 0.12); lids.forEach((l) => (l.scale.y = c ? 0.8 : 1)); } };
}, 8, 8);

const bear = boss('nachtbaer', (k) => {
  const fur = k.mat('#54578f'), light = k.mat('#8b90c9'), muzzle = k.mat('#d9d6ee'), nose = k.mat('#2b1d33', { flat: true, weight: 3 }), cap = k.mat('#e6e9ff'), stripe = k.mat('#7fb0ea'), starM = k.mat('#ffe27a', { glow: 0.9, weight: 2 });
  const g = k.group();
  g.add(k.sdf(S.melt(0.25, S.egg(0, 0.95, 0, 0.95, 0.9, 0.78), S.egg(0, 1.95, 0.12, 0.76, 0.66, 0.64), S.ball(-0.58, 2.42, 0.02, 0.24), S.ball(0.58, 2.42, 0.02, 0.24)), (x, y, z) => (z > 0.42 && y < 1.35 && abs(x) < 0.62 ? light : fur), [[-1.2, -0.1, -1.1], [1.2, 2.9, 1.1]], 0.07));
  g.add(k.ball(0.34, muzzle, [0, 1.76, 0.66], [1.05, 0.78, 0.7]), k.ball(0.11, nose, [0, 1.9, 0.9], [1.3, 0.8, 0.6]), face(k, { x: 0.3, y: 2.06, z: 0.7, r: 0.115, color: '#fff2b0', lid: fur, glow: 0.6, tilt: 0.25 }));
  const st = k.cookie(star(5, 0.24, 0.11), 0.06, starM, [0, 0.98, 0.83]); st.rotation.x = -0.15; g.add(st);
  const hat = k.group([0.1, 2.5, 0], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.3, 0.42, -0.05], 0.42, 0.24), S.limb([0.3, 0.42, -0.05], [0.82, 0.3, 0], 0.24, 0.08)), (x, y) => ((((x + y) * 3) % 1) + 1) % 1 < 0.45 ? stripe : cap, [[-0.6, -0.4, -0.6], [1.1, 0.9, 0.6]], 0.06), k.ball(0.16, starM, [0.9, 0.2, 0])); g.add(hat);
  const arms = [-1, 1].map((s) => { const m = k.group([0.82 * s, 1.35, 0.1], k.sdf(S.limb([0, 0, 0], [0.24 * s, -0.7, 0.2], 0.28, 0.34), (_x, y, z) => (y < -0.78 && z > 0.2 ? light : fur), [[-1, -1.3, -0.5], [1, 0.5, 0.8]], 0.07)); g.add(m); return m; });
  const feet = [-1, 1].map((s) => k.ball(0.36, fur, [0.45 * s, 0.2, 0.15], [1, 0.65, 1.25]));
  return { root: k.group([0, 0, 0], g, ...feet), pose: ({ a, clip }) => { const c = clip === 'cast'; g.rotation.z = c ? 0 : sin(a) * 0.07; g.position.y = c ? 0.05 : abs(cos(a)) * 0.07; g.rotation.x = c ? -0.12 : 0; arms.forEach((m, i) => { m.rotation.x = c ? -2.3 + sin(a) * 0.15 : sin(a + i * Math.PI) * 0.5; m.rotation.z = c ? (i ? 0.35 : -0.35) : 0; }); feet.forEach((f, i) => { f.position.y = 0.2 + (c ? 0 : max(0, sin(a + i * Math.PI)) * 0.2); }); hat.rotation.z = -sin(a) * 0.06; } };
});

export default [grummel, motte, pilz, kastanie, geist, schnecke, irrlicht, kraehe, schneeling('schneeling', 14), schneeling('schneechen', 10), pinguin, zapfen, yeti, maulwurf, unke, lawinchen, stibitz, queen, toad, bear];
