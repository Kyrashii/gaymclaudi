import { S, THREE, star } from '@sprites';
import { INK, PI, abs, cos, face, foe, max, rope, sin, squash, type V } from './parts';

const schatten = foe('schatten', { scale: 28, canvas: 110, centerY: 0.65 }, (k) => {
  const dark = k.mat(['#1f1838', '#2f2654', '#453a78', '#5f52a0', '#8578c8']), g = k.group([0, 0.05, 0]);
  const tips = Array.from({ length: 5 }, (_, i) => (i / 5) * PI * 2);
  g.add(k.sdf(S.melt(0.16, S.egg(0, 0.62, 0, 0.42, 0.46, 0.38), S.egg(0, 0.14, 0, 0.55, 0.14, 0.48), ...tips.map((t) => S.limb([cos(t) * 0.4, 0.12, sin(t) * 0.36], [cos(t) * 0.66, 0.03, sin(t) * 0.6], 0.1, 0.03))), dark, [[-0.85, -0.12, -0.8], [0.85, 1.25, 0.8]], 0.045));
  const wisps = [-1, 0.15, 1].map((s) => { const w = k.group([0.24 * s, 0.95, -0.05], k.sdf(S.limb([0, 0, 0], [0.06 * s, 0.34, 0], 0.11, 0.02), dark, [[-0.25, -0.15, -0.15], [0.25, 0.42, 0.15]], 0.035)); w.rotation.z = -s * 0.4; g.add(w); return w; });
  g.add(face(k, { x: 0.17, y: 0.66, z: 0.35, r: 0.12, kind: 'glow', color: '#ffe88a', blush: '#8a5fc0', lid: dark, tilt: 0.25 }));
  const arms = [-1, 1].map((s) => { const m = k.group([0.36 * s, 0.5, 0.12], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.24 * s, 0.08, 0.14], 0.08, 0.07), S.limb([0.24 * s, 0.08, 0.14], [0.36 * s, 0.2, 0.2], 0.045, 0.02), S.limb([0.24 * s, 0.08, 0.14], [0.4 * s, 0.06, 0.24], 0.045, 0.02)), dark, [[-0.55, -0.15, -0.15], [0.55, 0.35, 0.4]], 0.035)); g.add(m); return m; });
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.08 + u * 0.15); wisps.forEach((w, i) => (w.rotation.z = -(i - 1) * 0.4 + sin(a + i) * 0.2)); arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (sin(a + 1) * 0.25 + u * 0.7); m.rotation.x = -u * 0.8; }); } };
});

const kasper = foe('kasper', { scale: 33, canvas: [120, 150], centerY: 0.95 }, (k) => {
  const box = k.mat('#4f8fd0'), edge = k.mat('#ffc83d', { weight: 1.2 }), starM = k.mat('#fff0a8', { weight: 1.5, flat: true }), skin = k.mat('#ffe3cf'), a1 = k.mat('#e0475f'), b1 = k.mat('#6fbf7a'), steel = k.mat('#c3cce0'), ruff = k.mat('#fff8ee');
  const g = k.group([0, 0.42, 0], k.box(0.86, 0.8, 0.86, box)); const rim = [0.4, -0.4].map((y) => k.box(0.94, 0.09, 0.94, edge, [0, y, 0])); g.add(...rim, k.cookie(star(5, 0.24, 0.12), 0.04, starM, [0, 0, 0.45], 0.02)); const side = k.cookie(star(5, 0.22, 0.11), 0.04, starM, [-0.45, 0, 0], 0.02); side.rotation.y = PI / 2; g.add(side);
  const lid = k.group([0, 0.46, -0.43], k.box(0.92, 0.07, 0.9, box, [0, 0, 0.45])); g.add(lid);
  const crank = k.group([0.45, 0, 0], rope(k, [[0, 0, 0], [0.16, 0, 0], [0.17, 0.2, 0], [0.3, 0.21, 0]], 0.04, steel, 16), k.ball(0.07, a1, [0.33, 0.21, 0])); g.add(crank);
  const spring = k.group([0, 0.4, 0]), coils = Array.from({ length: 6 }, (_, i) => { const c = k.torus(0.17, 0.04, steel, [0, 0, 0]); c.rotation.x = PI / 2 + 0.15; spring.add(c); return { c, i }; }); g.add(spring);
  const head = k.group([0, 0, 0], k.ball(0.32, skin), k.sdf(S.melt(0.04, ...Array.from({ length: 9 }, (_, i) => S.ball(cos(i * 0.7) * 0.27, -0.3, sin(i * 0.7) * 0.27, 0.11))), ruff, [[-0.5, -0.5, -0.5], [0.5, -0.1, 0.5]], 0.04), face(k, { x: 0.13, y: 0.04, z: 0.28, r: 0.09, mouth: 'fang', mouthY: 0.18, blush: '#ff8fa0' }), k.ball(0.075, a1, [0, -0.03, 0.34]));
  for (const s of [-1, 1]) head.add(k.sdf(S.melt(0.08, S.limb([0.05 * s, 0.22, 0], [0.34 * s, 0.42, -0.02], 0.19, 0.11), S.limb([0.34 * s, 0.42, -0.02], [0.52 * s, 0.2, 0], 0.1, 0.05)), s > 0 ? a1 : b1, [[-0.75, 0, -0.3], [0.75, 0.65, 0.3]], 0.04), k.ball(0.075, edge, [0.55 * s, 0.13, 0])); g.add(head);
  return { root: g, pose: ({ a, t, u }) => {
    const h = u > 0.5 ? 1.15 : 0.32 + sin(a) * 0.06 - u * 0.3; crank.rotation.x = t * PI * 2 + u * 3; lid.rotation.x = -1.9 - sin(a) * 0.08;
    head.position.set(sin(a) * 0.05, 0.62 + h, u > 0.5 ? 0.55 : 0.02); head.rotation.z = sin(a) * 0.12; head.rotation.x = u > 0.5 ? 0.3 : 0; coils.forEach(({ c, i }) => c.position.set(sin(a) * 0.05 * (i / 6), (i / 5.5) * (h - 0.05), (u > 0.5 ? 0.5 : 0) * (i / 6)));
    g.position.y = 0.42 + (u > 0.5 ? 0.08 : 0);
  } };
});

const robo = foe('robo', { scale: 34, canvas: 130, centerY: 0.8, fps: 6 }, (k) => {
  const tin = k.mat('#8fb8c9'), tin2 = k.mat('#5f8aa3'), red = k.mat('#e8584f', { weight: 1.3 }), yel = k.mat('#ffc83d', { weight: 1.4 }), dark = k.mat('#3a4a66'), lamp = k.mat('#ffe88a', { flat: true, glow: 0.9, weight: 4 });
  const body = k.group([0, 0.62, 0], k.sdf(S.box(0, 0, 0, 0.44, 0.38, 0.34, 0.08), tin, [[-0.6, -0.5, -0.5], [0.6, 0.5, 0.5]], 0.045), k.box(0.5, 0.34, 0.04, dark, [0, 0.02, 0.35]), k.ball(0.075, red, [-0.14, 0.08, 0.38]), k.ball(0.075, yel, [0.02, 0.08, 0.38]), k.box(0.36, 0.06, 0.04, yel, [0, -0.08, 0.38]));
  const head = k.group([0, 1.24, 0], k.sdf(S.box(0, 0, 0, 0.4, 0.28, 0.32, 0.1), tin, [[-0.55, -0.4, -0.45], [0.55, 0.4, 0.45]], 0.04), k.box(0.6, 0.24, 0.05, dark, [0, 0.04, 0.32]), k.ball(0.085, lamp, [-0.15, 0.05, 0.36], [1, 1, 0.4]), k.ball(0.085, lamp, [0.15, 0.05, 0.36], [1, 1, 0.4]), k.tube(0.025, 0.02, 0.22, tin2, [0, 0.26, 0], 9), k.ball(0.08, red, [0, 0.52, 0]));
  for (const x of [-0.12, -0.04, 0.04, 0.12]) head.add(k.box(0.05, 0.07, 0.03, k.mat('#fff8ee', { weight: 2 }), [x, -0.17, 0.33])); for (const s of [-1, 1]) { const e = k.tube(0.1, 0.1, 0.08, yel, [0.4 * s, 0, 0], 14); e.rotation.z = -PI / 2 * s; head.add(e); }
  const arms = [-1, 1].map((s) => { const m = k.group([0.5 * s, 0.82, 0], k.ball(0.12, tin2), k.tube(0.07, 0.07, 0.32, tin2, [0.03 * s, -0.36, 0.02], 10)); const c = k.geo(new THREE.TorusGeometry(0.12, 0.05, 8, 18, PI * 1.45), red, [0.03 * s, -0.47, 0.04]); c.rotation.z = PI * 0.78; m.add(c); return m; });
  const legs = [-1, 1].map((s) => k.group([0.2 * s, 0.24, 0], k.box(0.14, 0.2, 0.14, tin2), k.sdf(S.box(0, -0.14, 0.05, 0.16, 0.08, 0.22, 0.05), red, [[-0.3, -0.3, -0.3], [0.3, 0.05, 0.4]], 0.04)));
  const key = k.group([0.42, 0.68, -0.32], k.tube(0.04, 0.04, 0.2, yel, [0, -0.1, 0], 9), k.torus(0.11, 0.045, yel, [0.1, 0.17, 0]), k.torus(0.11, 0.045, yel, [-0.1, 0.17, 0])); key.rotation.set(-PI / 2, 0, 0); const kw = k.group([0, 0, 0], key);
  const g = k.group([0, 0, 0], body, head, ...arms, ...legs, kw);
  return { root: g, pose: ({ a, u, frame }) => { const q = [0, 1, 1, 0, -1, -1][frame % 6] * (u ? 0 : 1); g.rotation.z = q * 0.05; head.rotation.y = q * 0.16; key.rotation.y = a; legs.forEach((l, i) => (l.position.y = 0.24 + (i ? max(0, q) : max(0, -q)) * 0.07)); arms.forEach((m, i) => (m.rotation.x = (i ? q : -q) * 0.35 - (u > 0.5 ? 1.7 : -u))); } };
});

const klotz = foe('klotz', { scale: 37, canvas: 150, centerY: 0.95, fps: 5 }, (k) => {
  const c = ['#e8584f', '#ffc83d', '#4f9fd0', '#6fbf7a', '#b47fd0', '#f08a4f'].map((h) => k.mat(h)), wood = k.mat('#f0cf9a'), ink = k.mat('#7a4a48', { flat: true, weight: 1.6 });
  const block = (w: number, h: number, d: number, m: typeof wood, at: V, r = 0) => { const b = k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, 0.06), (x, y, z) => (z > d / 2 - 0.04 && (abs(x) > w / 2 - 0.09 || abs(y) > h / 2 - 0.09) ? m : z > d / 2 - 0.04 ? wood : m), [[-w / 2 - 0.1, -h / 2 - 0.1, -d / 2 - 0.1], [w / 2 + 0.1, h / 2 + 0.1, d / 2 + 0.1]], 0.05, at); b.rotation.z = r; return b; };
  const legs = [block(0.42, 0.42, 0.42, c[2], [-0.36, 0.21, 0.02]), block(0.42, 0.42, 0.42, c[3], [0.36, 0.21, -0.02])];
  const belly = k.group([0, 0.42, 0], block(1.0, 0.5, 0.56, c[0], [0, 0.26, 0], 0.03)); const chest = k.group([0, 0.94, 0], block(0.46, 0.46, 0.5, c[1], [-0.27, 0.22, 0], -0.04), block(0.46, 0.46, 0.5, c[4], [0.25, 0.23, 0.03], 0.05));
  // Letters burnt into the wood.
  for (const [x, y] of [[-0.35, 0.36], [-0.27, 0.36], [-0.19, 0.36], [-0.35, 0.22], [-0.27, 0.22], [-0.35, 0.09], [-0.27, 0.09], [-0.19, 0.09]]) chest.add(k.box(0.09, 0.05, 0.02, ink, [x, y - 0.0, 0.265]));
  const head = k.group([0, 1.42, 0.02], block(0.62, 0.56, 0.54, c[5], [0, 0.28, 0]), face(k, { x: 0.14, y: 0.32, z: 0.29, r: 0.1, lid: ink, tilt: 0.4, mouth: 'frown', mouthY: 0.17 })); const roof = k.cookie([[-0.36, 0], [0.36, 0], [0, 0.36]], 0.4, c[2], [0, 0.6, 0], 0.03); head.add(roof);
  const arms = [-1, 1].map((s) => { const m = k.group([0.62 * s, 1.18, 0], block(0.3, 0.3, 0.3, c[s > 0 ? 0 : 3], [0.05 * s, -0.08, 0.02], 0.2 * s), block(0.36, 0.36, 0.36, c[s > 0 ? 5 : 1], [0.13 * s, -0.42, 0.08], -0.15 * s)); return m; });
  const g = k.group([0, 0, 0], ...legs, belly, chest, head, ...arms);
  return { root: g, pose: ({ a, u }) => { const s = sin(a); belly.rotation.z = s * 0.02; chest.position.x = s * 0.025; chest.rotation.z = s * 0.025; head.position.x = s * 0.05; head.rotation.z = -s * 0.05; arms.forEach((m, i) => { m.rotation.x = sin(a + i * PI) * 0.12 - (u > 0.5 ? 1.5 : u * -1); m.position.y = 1.18 + s * 0.015; }); } };
});

const apfel = foe('apfel', { scale: 33, canvas: 120, centerY: 0.7 }, (k) => {
  const skin = k.mat('#c95a52'), brown = k.mat('#8a5a48'), pale = k.mat('#e8a06a'), stem = k.mat('#6b4b42'), leaf = k.mat('#8fae4c'), worm = k.mat('#a6d66b'), worm2 = k.mat('#d9f0a0', { weight: 1.3 }), hole = k.mat('#4a2a3a', { flat: true, weight: 1.5 });
  const g = k.group([0, 0.58, 0], k.sdf(S.cut(S.melt(0.2, S.egg(-0.16, 0, 0, 0.48, 0.55, 0.54), S.egg(0.16, 0, 0, 0.48, 0.55, 0.54)), S.ball(0, 0.66, 0, 0.17), 0.12), (x, y, z) => (Math.hypot(x + 0.5, y + 0.25, z - 0.3) < 0.28 ? brown : Math.hypot(x - 0.35, y - 0.35, z - 0.3) < 0.2 ? pale : skin), [[-0.8, -0.7, -0.7], [0.8, 0.7, 0.7]], 0.045));
  g.add(k.sdf(S.limb([0, 0.4, 0], [0.08, 0.76, 0], 0.05, 0.045), stem, [[-0.12, 0.3, -0.12], [0.2, 0.88, 0.12]], 0.03)); const l = k.ball(0.18, leaf, [0.26, 0.68, 0], [1.2, 0.35, 0.7]); l.rotation.z = -0.4; g.add(l);
  g.add(face(k, { x: 0.2, y: 0.0, z: 0.5, r: 0.12, kind: 'white', lid: brown, tilt: -0.2, mouth: 'frown', mouthY: 0.22, blush: null }), k.ball(0.14, hole, [0.44, 0.24, 0.38], [1, 1, 0.6]));
  const egon = k.group([0.44, 0.24, 0.34]); g.add(egon); const seg = Array.from({ length: 5 }, (_, i) => { const b = k.ball(0.1, i % 2 ? worm2 : worm); egon.add(b); return { b, i }; });
  const head = k.group([0, 0, 0], k.ball(0.14, worm), face(k, { x: 0.065, y: 0.03, z: 0.12, r: 0.05, blush: null })); egon.add(head); const hat = k.tube(0.085, 0.075, 0.12, k.mat('#3a3564'), [0, 0.12, 0], 12), brim = k.tube(0.13, 0.13, 0.025, k.mat('#3a3564'), [0, 0.11, 0], 14); head.add(hat, brim);
  return { root: g, pose: ({ a, u }) => { squash(g, 1 + sin(a) * 0.03); const out = u > 0.5 ? 1.7 : 1 + sin(a) * 0.12 - u; seg.forEach(({ b, i }) => b.position.set(0.05 * i * out, i * 0.095 * out + (u > 0.5 ? -i * 0.07 : 0), i * 0.05 * out * (u > 0.5 ? 2 : 1))); head.position.set(0.25 * out, 0.52 * out - (u > 0.5 ? 0.38 : 0), 0.26 * out * (u > 0.5 ? 1.8 : 1)); head.rotation.z = sin(a + 1) * 0.2; } };
});

const wecker = foe('wecker', { scale: 34, canvas: 120, centerY: 0.75, fps: 8 }, (k) => {
  const shell = k.mat('#4fae9f'), dial = k.mat('#fff6e4'), brass = k.mat('#ffc046', { weight: 1.2 }), ink = k.mat(INK, { flat: true, weight: 2.5 }), red = k.mat('#e8584f', { flat: true, weight: 3 });
  const g = k.group([0, 0.68, 0]), can = k.tube(0.56, 0.56, 0.36, shell, [0, 0, -0.18], 36); can.rotation.x = PI / 2; g.add(can); const f = k.tube(0.47, 0.47, 0.04, dial, [0, 0, 0.17], 36); f.rotation.x = PI / 2; g.add(f, k.torus(0.52, 0.06, brass, [0, 0, 0.18]));
  for (let i = 0; i < 12; i++) { const t = (i / 12) * PI * 2; g.add(k.box(i % 3 ? 0.03 : 0.05, i % 3 ? 0.05 : 0.08, 0.02, ink, [sin(t) * 0.4, cos(t) * 0.4, 0.22])); }
  g.add(face(k, { x: 0.17, y: 0.08, z: 0.2, r: 0.1, lid: shell, tilt: 0.4, mouth: 'open', mouthY: 0.27, blush: '#ff9aa8' }));
  const big = k.group([0, 0, 0.27], k.box(0.045, 0.3, 0.02, ink, [0, 0.15, 0])), small = k.group([0, 0, 0.28], k.box(0.05, 0.2, 0.02, red, [0, 0.1, 0])); g.add(big, small, k.ball(0.05, brass, [0, 0, 0.29]));
  const bells = [-1, 1].map((s) => { const b = k.group([0.34 * s, 0.56, 0], k.ball(0.23, brass, [0, 0, 0], [1, 0.8, 1]), k.ball(0.05, brass, [0, 0.21, 0])); b.rotation.z = -s * 0.5; g.add(b); return b; }); const hammer = k.group([0, 0.52, 0], k.tube(0.03, 0.03, 0.2, ink, [0, 0, 0], 9), k.ball(0.08, red, [0, 0.24, 0])); g.add(hammer);
  for (const s of [-1, 1]) { const l = k.sdf(S.limb([0.28 * s, -0.46, 0], [0.42 * s, -0.66, 0.06], 0.075, 0.09), brass, [[-0.6, -0.8, -0.15], [0.6, -0.3, 0.25]], 0.035); g.add(l); }
  return { root: g, pose: ({ a, t, u, frame }) => { big.rotation.z = -t * PI * 2; small.rotation.z = -0.9; const r = u ? (frame % 2 ? 1 : -1) : 0; g.position.set(r * 0.05, 0.68 + abs(sin(a)) * 0.03 + u * 0.12, 0); g.rotation.z = sin(a) * 0.05 + r * 0.12; hammer.rotation.z = (r || sin(a * 2) * 0.35) * 0.9; bells.forEach((b, i) => (b.rotation.z = (i ? -1 : 1) * 0.5 + r * 0.15)); } };
});

const laken = foe('laken', { scale: 38, canvas: [150, 150], centerY: 1.05, fps: 6 }, (k) => {
  const cloth = k.mat('#e4e6fa'), dots = k.mat('#a9b8f0', { weight: 1.2 }), hole = k.mat('#3a3564', { flat: true, weight: 3 }), glow = k.mat('#ffe88a', { flat: true, glow: 1, weight: 5 }), cap = k.mat('#7d6fd0'), pom = k.mat('#ffe08a');
  const g = k.group([0, 0.3, 0]), hem = Array.from({ length: 9 }, (_, i) => (i / 9) * PI * 2);
  g.add(k.sdf(S.melt(0.18, S.egg(0, 1.1, 0, 0.56, 0.56, 0.5), S.limb([0, 0.9, 0], [0, 0.3, -0.05], 0.55, 0.62), ...hem.map((h, i) => S.limb([cos(h) * 0.5, 0.35, sin(h) * 0.46], [cos(h) * 0.72, -0.08 - (i % 2) * 0.1, sin(h) * 0.66], 0.2, 0.1))), (x, y, z) => { const u = Math.atan2(x, z) * 3.2, v = y * 5; return Math.hypot(u - Math.round(u), v - Math.round(v)) < 0.24 ? dots : cloth; }, [[-1.05, -0.4, -1], [1.05, 1.85, 1]], 0.055));
  for (const s of [-1, 1]) g.add(k.ball(0.17, hole, [0.2 * s, 1.16, 0.44], [0.85, 1.2, 0.5]), k.ball(0.065, glow, [0.18 * s, 1.14, 0.54])); const mouth = k.ball(0.14, hole, [0, 0.84, 0.5], [0.9, 1.2, 0.5]); g.add(mouth);
  const hat = k.group([0.05, 1.58, -0.05], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.1, 0.32, 0], 0.32, 0.17), S.limb([0.1, 0.32, 0], [0.42, 0.3, 0], 0.16, 0.06)), cap, [[-0.45, -0.3, -0.45], [0.65, 0.6, 0.45]], 0.045), k.ball(0.11, pom, [0.52, 0.24, 0])); g.add(hat);
  const arms = [-1, 1].map((s) => { const m = k.group([0.5 * s, 0.86, 0.1], k.sdf(S.melt(0.12, S.limb([0, 0, 0], [0.42 * s, 0.08, 0.24], 0.22, 0.15), S.limb([0.3 * s, -0.05, 0.16], [0.4 * s, -0.3, 0.16], 0.1, 0.05)), cloth, [[-0.75, -0.45, -0.3], [0.75, 0.35, 0.55]], 0.05)); g.add(m); return m; });
  return { root: g, pose: ({ a, u }) => { g.position.y = 0.32 + sin(a) * 0.08 + u * 0.2; g.rotation.z = cos(a) * 0.05; mouth.scale.y = 0.17 + max(0, sin(a)) * 0.04 + u * 0.12; hat.rotation.z = -sin(a) * 0.1; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (0.2 + sin(a + 0.7) * 0.25 + u * 0.6); }); } };
});

const nussknacker = foe('nussknacker', { scale: 38, canvas: [150, 160], centerY: 1.2, fps: 5 }, (k) => {
  const red = k.mat('#d9434f'), blue = k.mat('#3f5fae'), gold = k.mat('#ffc83d', { weight: 1.4 }), skin = k.mat('#ffd9b8'), white = k.mat('#fff8ee', { weight: 1.2 }), black = k.mat('#3a3050'), wood = k.mat('#c9814f'), steel = k.mat('#d5deee', { weight: 1.4 });
  const body = k.group([0, 0.98, 0], k.lathe([[0.02, -0.3], [0.42, -0.3], [0.36, 0], [0.45, 0.34], [0.2, 0.42]], (_x, y) => (abs(y + 0.18) < 0.05 ? gold : red), [0, 0, 0], 32)); for (const y of [0.24, 0.1, -0.04]) for (const s of [-1, 1]) body.add(k.ball(0.05, gold, [0.12 * s, y, 0.4])); body.add(k.box(0.3, 0.035, 0.03, gold, [0, 0.24, 0.4]), k.box(0.27, 0.035, 0.03, gold, [0, 0.1, 0.385]));
  const head = k.group([0, 1.4, 0], k.sdf(S.box(0, 0.26, 0, 0.34, 0.3, 0.3, 0.12), skin, [[-0.5, -0.15, -0.45], [0.5, 0.7, 0.45]], 0.045), face(k, { x: 0.15, y: 0.36, z: 0.3, r: 0.095, kind: 'white', lid: black, tilt: 0.5, blush: '#f08a80' }), k.ball(0.075, wood, [0, 0.27, 0.33]));
  const stache = k.sdf(S.melt(0.03, S.limb([0.02, 0.17, 0.34], [0.2, 0.19, 0.3], 0.06, 0.02), S.limb([-0.02, 0.17, 0.34], [-0.2, 0.19, 0.3], 0.06, 0.02)), white, [[-0.32, 0.05, 0.2], [0.32, 0.3, 0.5]], 0.03); head.add(stache);
  const jaw = k.group([0, 0.08, 0.05], k.box(0.38, 0.14, 0.3, wood, [0, -0.02, 0.14]), k.box(0.32, 0.05, 0.03, white, [0, 0.07, 0.28]), k.sdf(S.limb([0, -0.05, 0.28], [0, -0.28, 0.32], 0.12, 0.05), white, [[-0.2, -0.4, 0.1], [0.2, 0.1, 0.5]], 0.035)); head.add(jaw);
  head.add(k.tube(0.34, 0.38, 0.5, black, [0, 0.56, 0], 28), k.tube(0.4, 0.4, 0.06, gold, [0, 0.55, 0], 28), k.cookie(star(6, 0.13, 0.06), 0.04, gold, [0, 0.82, 0.38], 0.02), k.ball(0.09, red, [0, 1.12, 0.3], [0.7, 1.6, 0.7]));
  for (const s of [-1, 1]) head.add(k.sdf(S.melt(0.05, S.ball(0.34 * s, 0.36, -0.05, 0.12), S.ball(0.36 * s, 0.16, -0.05, 0.12)), white, [[-0.55, 0, -0.25], [0.55, 0.55, 0.15]], 0.04));
  const arms = [-1, 1].map((s) => { const m = k.group([0.46 * s, 1.24, 0], k.ball(0.14, gold, [0, 0.04, 0], [1.1, 0.7, 1.1]), k.tube(0.1, 0.1, 0.42, red, [0.03 * s, -0.42, 0], 12), k.ball(0.11, white, [0.03 * s, -0.48, 0.02])); return m; }); arms[0].add(k.tube(0.03, 0.01, 0.85, steel, [-0.03, -0.45, 0.1], 9), k.box(0.2, 0.05, 0.08, gold, [-0.03, -0.42, 0.1]));
  const legs = [-1, 1].map((s) => k.group([0.19 * s, 0.7, 0], k.tube(0.14, 0.15, 0.4, blue, [0, -0.4, 0], 14), k.tube(0.16, 0.15, 0.24, black, [0, -0.64, 0], 14), k.ball(0.15, black, [0, -0.6, 0.1], [0.95, 0.6, 1.3])));
  const g = k.group([0, 0, 0], k.sdf(S.box(0, 0.03, 0.03, 0.5, 0.05, 0.36, 0.03), k.mat('#6fae7a'), [[-0.7, -0.05, -0.5], [0.7, 0.15, 0.6]], 0.045), body, head, ...arms, ...legs);
  return { root: g, pose: ({ a, u }) => { const s = sin(a) > 0 ? 1 : 0; jaw.rotation.x = s * 0.14 + (u > 0.5 ? 0.5 : 0); jaw.position.y = 0.08 - s * 0.03 - (u > 0.5 ? 0.09 : 0); arms[0].rotation.x = u < 0.5 && u ? 0.6 : -u * 2; arms[1].rotation.x = -s * 0.12; g.rotation.z = (s - 0.5) * 0.03; } };
});

const ding = foe('ding', { scale: 40, canvas: [190, 160], centerY: 0.95, yaw: -24, fps: 7 }, (k) => {
  const fur = k.mat(['#2a2052', '#3d3078', '#5545a0', '#7462c8', '#a294ee']), light = k.mat('#8f7fe0'), belly = k.mat('#c0b2f5'), horn = k.mat('#ffd9a0', { weight: 1.3 }), pad = k.mat('#ff9ac0', { weight: 1.3 }), white = k.mat('#fff8ee', { weight: 2.5 }), ink = k.mat(INK, { flat: true, weight: 4 }), mouthM = k.mat('#7a2350', { flat: true }), tongue = k.mat('#ff7fa8', { flat: true, weight: 1.5 }), shine = k.mat('#ffffff', { flat: true, weight: 6 });
  const g = k.group([0, 0, 0]), tufts = Array.from({ length: 26 }, (_, i) => { const y = 1 - ((i + 0.5) / 26) * 1.7, t = i * 2.4, q = Math.sqrt(max(0, 1 - y * y)); return S.limb([cos(t) * q * 0.85, 0.85 + y * 0.72, sin(t) * q * 0.7], [cos(t) * q * 1.12, 0.78 + y * 0.92, sin(t) * q * 0.92], 0.15, 0.03); });
  g.add(k.sdf(S.melt(0.14, S.egg(0, 0.85, 0, 0.98, 0.85, 0.8), S.egg(0, 0.14, 0.05, 1.05, 0.18, 0.85), ...tufts), (x, y, z) => (z > 0.55 && Math.hypot(x * 0.9, y - 0.42) < 0.36 ? belly : sin(x * 7 + y * 4) * sin(y * 8) > 0.72 ? light : fur), [[-1.4, -0.12, -1.2], [1.4, 1.95, 1.2]], 0.06));
  const eyes = ([[-0.34, 1.16, 0.7, 0.24], [0.32, 1.2, 0.68, 0.27], [0, 1.48, 0.55, 0.15]] as [number, number, number, number][]).map(([x, y, z, r]) => { const e = k.group([x, y, z], k.ball(r, white, [0, 0, 0], [1, 1.05, 0.55]), k.ball(r * 0.6, ink, [-r * 0.1, -r * 0.08, r * 0.34], [0.95, 1.15, 0.55]), k.ball(r * 0.18, shine, [-r * 0.3, r * 0.3, r * 0.66])); g.add(e); return e; });
  const mouth = k.group([0, 0.76, 0.82], k.ball(0.32, mouthM, [0, 0, 0], [1.15, 0.55, 0.35]), k.ball(0.16, tongue, [0.04, -0.09, 0.06], [1.2, 0.6, 0.5])); for (const x of [-0.24, 0.22]) { const t = k.tube(0.07, 0.01, 0.15, white, [x, 0.13, 0.08], 9); t.rotation.x = PI; mouth.add(t); } g.add(mouth);
  for (const s of [-1, 1]) g.add(k.sdf(S.melt(0.05, S.limb([0.5 * s, 1.5, 0], [0.78 * s, 1.78, 0], 0.14, 0.09), S.limb([0.78 * s, 1.78, 0], [0.74 * s, 2.02, 0], 0.09, 0.02)), horn, [[-1, 1.3, -0.25], [1, 2.12, 0.25]], 0.045));
  const paws = Array.from({ length: 6 }, (_, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), m = k.group([(0.86 - row * 0.05) * s, 1.05 - row * 0.36, 0.1 + row * 0.16]); m.add(k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.36 * s, -0.04, 0.22], 0.15, 0.13), S.ball(0.44 * s, -0.02, 0.3, 0.18)), (x, _y, z) => (z > 0.4 && Math.hypot(x - 0.44 * s) < 0.1 ? pad : fur), [[-0.75, -0.3, -0.25], [0.75, 0.3, 0.6]], 0.045)); g.add(m); return { m, s, i }; });
  g.add(k.ball(0.13, k.mat('#ff8fb8', { weight: 1.5 }), [-0.62, 0.92, 0.62], [1.1, 0.6, 0.4]), k.ball(0.13, k.mat('#ff8fb8', { weight: 1.5 }), [0.62, 0.94, 0.6], [1.1, 0.6, 0.4]));
  return { root: g, pose: ({ a, u, frame, clip }) => { squash(g, 1 + sin(a) * 0.035 + (u > 0.5 ? 0.06 : -u * 0.2)); eyes.forEach((e, i) => { e.scale.y = clip === 'idle' && frame === 4 && i === 2 ? 0.2 : 1; }); mouth.scale.y = 1 + sin(a) * 0.15 + u * 0.9; paws.forEach(({ m, s, i }) => { m.rotation.z = s * (0.15 + sin(a + i * 1.3) * 0.28 + u * 0.7); m.rotation.x = -u * 0.7; }); } };
});

const sandmann = foe('sandmann', { scale: 38, canvas: [170, 160], centerY: 1.05, yaw: -30, fps: 7 }, (k) => {
  const robe = k.mat('#4a5aa8'), robe2 = k.mat('#7a8ad8'), starM = k.mat('#ffe88a', { weight: 1.7, flat: true }), beard = k.mat('#fff4e2'), skin = k.mat('#f7c9a5'), sack = k.mat('#c99a5f'), sand = k.mat(['#d99a3a', '#f0b84f', '#ffd97a', '#fff0b8', '#ffffff'], { soft: true, glow: 0.6 }), rope1 = k.mat('#8a5a42'), lid = k.mat('#e0a888');
  const g = k.group([0, 0.05, 0], k.sdf(S.melt(0.14, S.limb([0, 0.2, 0], [0, 1.05, 0], 0.66, 0.36), S.egg(0, 0.08, 0, 0.82, 0.12, 0.72)), (_x, y) => (y < 0.14 ? robe2 : robe), [[-1, -0.1, -0.9], [1, 1.55, 0.9]], 0.055));
  for (const [x, y, z, r] of [[-0.42, 0.42, 0.5, 0.1], [0.36, 0.36, 0.56, 0.12], [0.05, 0.22, 0.69, 0.08], [-0.5, 0.75, 0.24, 0.07], [0.48, 0.74, 0.28, 0.08]]) g.add(k.cookie(star(5, r, r * 0.5), 0.04, starM, [x, y, z], 0.01));
  const head = k.group([0, 1.4, 0.04], k.ball(0.36, skin), face(k, { x: 0.15, y: 0.05, z: 0.32, r: 0.09, lid, tilt: -0.05, blush: '#f08a80' }), k.ball(0.09, k.mat('#f0a080'), [0, -0.03, 0.38]));
  head.add(k.sdf(S.melt(0.09, S.egg(0, -0.26, 0.2, 0.32, 0.22, 0.2), S.limb([0, -0.4, 0.26], [0.06, -0.78, 0.32], 0.2, 0.05), S.ball(-0.3, -0.12, 0.08, 0.13), S.ball(0.3, -0.12, 0.08, 0.13), S.limb([0, -0.12, 0.36], [0.2, -0.17, 0.3], 0.06, 0.04), S.limb([0, -0.12, 0.36], [-0.2, -0.17, 0.3], 0.06, 0.04)), beard, [[-0.55, -0.95, -0.15], [0.55, 0.1, 0.6]], 0.04));
  const hat = k.group([0, 0.26, -0.04], k.lathe([[0.38, 0], [0.4, 0.06], [0.36, 0.13]], beard, [0, -0.04, 0], 28), k.sdf(S.melt(0.1, S.limb([0, 0.05, 0], [0.08, 0.42, -0.04], 0.31, 0.19), S.limb([0.08, 0.42, -0.04], [0.42, 0.52, -0.1], 0.18, 0.09), S.limb([0.42, 0.52, -0.1], [0.62, 0.26, -0.1], 0.09, 0.05)), (x, y) => (Math.floor((y + x) * 6) % 2 ? robe : robe2), [[-0.45, -0.3, -0.45], [0.8, 0.8, 0.4]], 0.045), k.ball(0.1, starM, [0.64, 0.18, -0.1])); head.add(hat); g.add(head);
  const bag = k.group([0.66, 0.62, 0.05], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.4, 0.44, 0.38), S.limb([0, 0.36, 0], [0.02, 0.56, 0], 0.13, 0.19)), sack, [[-0.55, -0.6, -0.55], [0.55, 0.85, 0.55]], 0.05), k.cookie(star(5, 0.16, 0.08), 0.04, starM, [0.05, -0.02, 0.38], 0.01), k.ball(0.18, sand, [0.02, 0.62, 0], [1, 0.5, 1])); const tie = k.torus(0.15, 0.04, rope1, [0, 0.42, 0]); tie.rotation.x = PI / 2; bag.add(tie); g.add(bag);
  const arm = k.group([-0.36, 0.98, 0.12], k.sdf(S.melt(0.06, S.limb([0, 0, 0], [-0.4, 0.1, 0.28], 0.17, 0.2)), (x) => (x < -0.4 ? robe2 : robe), [[-0.75, -0.3, -0.3], [0.25, 0.4, 0.6]], 0.045), k.ball(0.12, skin, [-0.52, 0.14, 0.36])); g.add(arm);
  const grains = Array.from({ length: 9 }, (_, i) => { const m = k.cookie(star(4, 0.08, 0.035), 0.03, sand, [0, 0, 0], 0.01); g.add(m); return { m, i }; });
  return { root: g, pose: ({ a, t, u }) => { head.rotation.z = sin(a) * 0.07; head.position.y = 1.4 - max(0, sin(a)) * 0.04; hat.rotation.z = sin(a - 0.5) * 0.05; bag.rotation.z = sin(a) * 0.04 - u * 0.2; arm.rotation.set(-u * 0.5, 0, sin(a) * 0.15 - (u < 0.5 ? u * 1.6 : -0.3)); grains.forEach(({ m, i }) => { const q = (t + i / 9) % 1; m.position.set(-0.85 - (i % 3) * 0.13 - q * (0.1 + u * 0.6), 1.12 - q * q * 0.95, 0.5 + sin(i * 2) * 0.16); m.scale.setScalar(1 - q * 0.5 + u * 0.8); }); } };
});
export default [schatten, kasper, robo, klotz, apfel, wecker, laken, nussknacker, ding, sandmann];
