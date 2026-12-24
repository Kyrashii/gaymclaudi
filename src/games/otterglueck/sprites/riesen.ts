/** The guardians. Same frame as every creature: 2 units long, looking right. */
import type { Kit, Rig } from '@sprites';
import { S, THREE, eel, face, fish } from './parts';

const { sin, cos, PI, abs, hypot } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;

export const GIANTS: Record<string, (k: Kit) => Rig> = {
  moosbart: (k) => fish(k, {
    body: [0.78, 0.44, 0.36], c: '#5f7a52', belly: '#d8d2a0', fin: '#46603f', mark: '#7fa05a', mark2: '#4a6446', tail: 'rund', top: 'welle', eye: 0.065, sleepy: true,
    pat: (x, y, z) => { const n = sin(x * 9 + 2) * sin(y * 10 + z * 4); return y < -0.1 ? 0 : n > 0.42 ? 1 : mod(x * 6 + (Math.round(y * 8) % 2) * 0.5, 1) < 0.16 ? 2 : 0; },
    extra: (kk, b) => {
      const moss = kk.mat('#8fc05a'), dark = kk.mat('#5f9048'), brow = kk.mat('#a8d070'), sh = kk.mat('#e8b06a'), st = kk.mat('#8a7f8f');
      for (let i = 0; i < 9; i++) b.add(kk.sdf(S.limb([0, 0, 0], [-0.06 + sin(i * 2) * 0.05, -0.24 - (i % 3) * 0.1, 0], 0.055, 0.015), i % 2 ? moss : dark, [[-0.25, -0.5, -0.08], [0.2, 0.08, 0.08]], 0.025, [0.86 - i * 0.055, -0.14 - i * 0.012, 0.2 + (i % 2) * 0.06]));
      b.add(kk.ball(0.1, brow, [0.56, 0.24, 0.3], [1.5, 0.5, 0.6]));
      for (let i = 0; i < 12; i++) b.add(kk.ball(0.09, i % 2 ? moss : dark, [0.38 - i * 0.075, 0.38 + sin(i * 1.7) * 0.03 - abs(i - 5) * 0.012, sin(i * 2.3) * 0.16], [1.2, 0.7, 1]));
      b.add(kk.ball(0.08, sh, [0.02, 0.5, 0.1], [1, 0.9, 0.7]), kk.ball(0.12, st, [-0.3, 0.44, 0.05], [1.2, 0.6, 1]));
    },
  }),

  tintoretta: (k) => {
    const skin = k.mat('#d9506a'), light = k.mat('#ffb8a8'), spot = k.mat('#f58f98'), g = k.group([0.02, 0.24, 0]), paint = ['#ffd84f', '#4fb0e0', '#7fc86a', '#a06fd8'].map((c) => k.mat(c, { weight: 1.5 }));
    g.add(k.sdf(S.melt(0.12, S.egg(0, 0.2, -0.02, 0.44, 0.44, 0.38), S.egg(0, -0.08, 0, 0.32, 0.2, 0.28)), (x, y, z) => (sin(x * 11) * sin(y * 11 + z * 5) > 0.55 ? spot : skin), [[-0.6, -0.4, -0.5], [0.6, 0.8, 0.5]], 0.03));
    for (const s of [-1, 1]) g.add(face(k, 0.05 + 0.17 * s, 0.04, 0.34, 0.065, { mouth: false, cheek: s > 0 ? '#ff8f8f' : null }), k.ball(0.09, k.mat('#8a3fa0'), [0.05 + 0.17 * s, 0.13, 0.34], [1.1, 0.35, 0.5]));
    g.add(k.ball(0.055, k.mat('#a8324a'), [0.05, -0.08, 0.31], [1.2, 0.7, 0.6]));
    const cap = k.mat('#3f3f78'), hat = k.group([0.06, 0.58, 0.02], k.ball(0.34, cap, [0, 0, 0], [1.15, 0.36, 1.1]), k.ball(0.05, cap, [0.02, 0.14, 0])); hat.rotation.z = -0.28; g.add(hat);
    const arms = Array.from({ length: 8 }, (_, i) => Array.from({ length: 13 }, (_b, j) => { const b = k.ball(0.1 - j * 0.0062, j > 10 && i % 2 ? paint[(i >> 1) % 4] : j % 3 === 2 ? light : skin); g.add(b); return b; }));
    const brush = k.group([0, 0, 0], k.tube(0.02, 0.02, 0.36, k.mat('#c98a4f'), [0, 0, 0], 8), k.tube(0.045, 0.01, 0.13, paint[1], [0, 0.36, 0], 8)); g.add(brush);
    const pal = k.group([0, 0, 0], k.ball(0.19, k.mat('#e8c08a'), [0, 0, 0], [1.2, 0.9, 0.2]), ...paint.map((m, i) => k.ball(0.045, m, [cos(i * 1.4) * 0.12, sin(i * 1.4) * 0.09, 0.04]))); g.add(pal);
    return {
      root: k.group([0, 0, 0], g), pose(p) {
        g.position.y = 0.24 + sin(p.a) * 0.05; g.scale.set(1 - sin(p.a) * 0.03, 1 + sin(p.a) * 0.04, 1);
        arms.forEach((bs, i) => {
          const s = i - 3.5, up = i === 7 || i === 0;
          bs.forEach((b, j) => { const u = j / 12, w = sin(p.a + u * 5 + i * 1.1) * 0.08 * u; b.position.set(s * 0.08 + Math.sign(s) * u * (0.3 + abs(s) * 0.13) + w, up ? -0.14 + u * u * 0.55 - u * 0.25 : -0.16 - u * (0.75 - abs(s) * 0.1) + u * u * 0.18, i % 2 ? 0.16 : -0.08); });
          if (i === 7) { brush.position.copy(bs[12].position); brush.rotation.z = -0.3 + sin(p.a) * 0.25; }
          if (i === 0) pal.position.copy(bs[12].position);
        });
      },
    };
  },

  aalrune: (k) => eel(k, {
    c: '#4f6f78', belly: '#b8d8b0', mark: '#6f9a8a', pat: (i) => i % 4 === 1, r: 0.115, amp: 0.21, n: 27, fin: '#8fe0c0', eye: 0.045, glow: 0.12,
    extra: (kk, h) => {
      const bark = kk.mat('#8a6a4a'), leaf = kk.mat('#6fb06a'), fl = kk.mat('#d8a0f0', { glow: 0.5 }), rune = kk.mat('#8fffd0', { glow: 1, flat: true });
      for (const s of [-1, 1]) h.add(kk.sdf(S.melt(0.02, S.limb([0, 0.08, 0.05 * s], [-0.1, 0.3, 0.08 * s], 0.026, 0.02), S.limb([-0.06, 0.2, 0.07 * s], [0.05, 0.31, 0.09 * s], 0.02, 0.014)), bark, [[-0.2, 0, -0.2], [0.15, 0.4, 0.2]], 0.02));
      h.add(kk.ball(0.07, leaf, [-0.08, 0.14, 0.03], [1.4, 0.5, 0.8]), kk.ball(0.045, fl, [0.0, 0.18, 0.06]), kk.ball(0.03, rune, [0.02, 0.06, 0.13]));
      for (const s of [0, 1]) h.add(kk.sdf(S.limb([0.16, -0.04, 0.05], [0.12 - s * 0.1, -0.2 - s * 0.05, 0.08], 0.016, 0.008), leaf, [[-0.05, -0.32, 0], [0.24, 0.02, 0.14]], 0.02));
    },
  }),

  nordwin: (k) => {
    const skin = k.mat('#8fa8c8'), belly = k.mat('#eef6ff'), spot = k.mat('#6f86ac'), horn = k.mat('#fff2d0'), horn2 = k.mat('#e8c890'), g = k.group([-0.12, 0, 0]);
    g.add(k.sdf(S.melt(0.12, S.egg(0.12, 0, 0, 0.56, 0.28, 0.26), S.limb([-0.3, 0, 0], [-0.7, 0.06, 0], 0.16, 0.06)), (x, y, z) => (y < -0.07 + x * 0.04 ? belly : sin(x * 15) * sin(y * 14 + z * 9) > 0.5 ? spot : skin), [[-0.9, -0.42, -0.4], [0.8, 0.42, 0.4]], 0.026));
    const tail = k.group([-0.7, 0.06, 0], k.cookie([[0.06, 0.02], [-0.14, 0.24], [-0.26, 0.2], [-0.15, 0], [-0.26, -0.2], [-0.14, -0.24], [0.06, -0.02]], 0.04, spot, [0, 0, 0], 0.02)); tail.children[0].rotation.x = 1; g.add(tail);
    const h = k.tube(0.04, 0.006, 0.52, (x, y, z) => (mod(y * 9 + Math.atan2(z, x) / 6.28, 1) < 0.35 ? horn2 : horn), [0.62, 0.06, 0], 12); h.rotation.z = -PI / 2 + 0.16; g.add(h);
    g.add(face(k, 0.44, 0.04, 0.2, 0.05), k.ball(0.05, k.mat('#fff8ee'), [0.4, 0.14, 0.2], [1.8, 0.5, 0.5]));
    const scarf = k.geo(new THREE.TorusGeometry(0.255, 0.05, 10, 30).rotateY(PI / 2), (_x, y, z) => (sin(Math.atan2(z, y) * 7) > 0 ? k.mats[skin.id + 6] ?? belly : belly), [0.16, 0, 0]); k.mat('#d9455a'); g.add(scarf);
    const fl = k.group([0.16, -0.16, 0.22], k.ball(0.13, spot, [-0.07, -0.06, 0.03], [1.2, 0.5, 0.3])); g.add(fl);
    return { root: k.group([0, 0, 0], g), pose(p) { tail.rotation.z = sin(p.a) * 0.3; g.rotation.z = sin(p.a + 1) * 0.04; g.position.y = cos(p.a) * 0.03; fl.rotation.z = 0.3 + sin(p.a) * 0.4; } };
  },

  grummelgrund: (k) => {
    const skin = k.mat('#5a4668'), belly = k.mat('#9a7a90'), crack = k.mat('#ff8a3a', { glow: 0.9 }), fin = k.mat('#7a4a5a'), tooth = k.mat('#fff6e0', { weight: 1.6 }), mouth = k.mat('#3a2038'), g = k.group([0.02, 0, 0]);
    g.add(k.sdf(S.cut(S.melt(0.15, S.egg(0.06, 0, 0, 0.62, 0.56, 0.5), S.limb([-0.4, 0.02, 0], [-0.76, 0.05, 0], 0.22, 0.1)), S.egg(0.62, -0.2, 0.05, 0.42, 0.13, 0.6), 0.04), (x, y, z) => (x > 0.2 && y < -0.08 && y > -0.33 && hypot(x - 0.6, y + 0.2) < 0.42 && z < 0.44 ? mouth : y < -0.3 ? belly : y > 0.05 && abs(sin(x * 7 + sin(y * 9)) * cos(y * 6 + z * 5)) < 0.09 ? crack : skin), [[-1, -0.7, -0.7], [0.85, 0.75, 0.7]], 0.032));
    for (let i = 0; i < 5; i++) { const t = k.tube(0.045, 0.008, 0.12 + (i % 2) * 0.04, tooth, [0.28 + i * 0.09, -0.34 + i * 0.012, 0.42 - i * 0.05], 7); g.add(t); }
    g.add(face(k, 0.36, 0.14, 0.42, 0.075, { mouth: false, white: true }), k.sdf(S.limb([0.2, 0.32, 0.42], [0.46, 0.25, 0.47], 0.045, 0.035), fin, [[0.05, 0.15, 0.3], [0.6, 0.45, 0.6]], 0.025));
    const tail = k.group([-0.74, 0.05, 0], k.cookie([[0.08, 0.04], [-0.2, 0.34], [-0.28, 0.12], [-0.2, 0], [-0.28, -0.12], [-0.2, -0.32], [0.08, -0.04]], 0.05, fin, [0, 0, 0], 0.02)); g.add(tail);
    g.add(k.cookie([[0.2, 0], [0.1, 0.22], [0, 0.06], [-0.12, 0.2], [-0.2, 0.02], [-0.34, 0.12], [-0.36, -0.06]], 0.05, fin, [-0.05, 0.5, 0], 0.02));
    const lampM = k.mat(['#e88a2a', '#ffb347', '#ffd76e', '#fff0a8', '#ffffff'], { glow: 1, soft: true }), rod = k.group([0.2, 0.46, 0], k.sdf(S.melt(0.04, S.limb([0, 0, 0], [0.24, 0.32, 0], 0.035), S.limb([0.24, 0.32, 0], [0.6, 0.24, 0], 0.032, 0.022)), fin, [[-0.1, -0.1, -0.1], [0.75, 0.45, 0.1]], 0.025), k.ball(0.1, lampM, [0.63, 0.14, 0])); g.add(rod);
    const fl = k.group([-0.05, -0.12, 0.48], k.ball(0.17, fin, [-0.1, -0.03, 0], [1.15, 0.7, 0.25])); g.add(fl);
    return { root: k.group([0, 0, 0], g), pose(p) { tail.rotation.y = sin(p.a) * 0.6; rod.rotation.z = sin(p.a) * 0.1; fl.rotation.z = 0.3 + sin(p.a + 1) * 0.35; g.position.y = cos(p.a) * 0.03; } };
  },

  luma: (k) => {
    const skin = k.mat('#6a78d0', { glow: 0.25 }), belly = k.mat('#e8ecff', { glow: 0.35 }), groove = k.mat('#b8c0f0', { glow: 0.3 }), dot = k.mat('#fff2b0', { glow: 1, weight: 2, flat: true }), moon = k.mat('#ffe9a0', { glow: 1 }), fin = k.mat('#5562b8', { glow: 0.25 }), g = k.group([0, 0, 0]);
    g.add(k.sdf(S.melt(0.18, S.egg(0.28, 0, 0, 0.62, 0.32, 0.32), S.limb([-0.1, 0, 0], [-0.78, 0.1, 0], 0.22, 0.05)), (x, y, z) => (y < -0.06 + x * 0.05 && x > -0.35 ? (mod(y * 17 + z * 6, 1) < 0.3 ? groove : belly) : skin), [[-0.95, -0.5, -0.5], [1.05, 0.5, 0.5]], 0.022));
    // Constellations on her back, a crescent on the forehead.
    for (const [x, y, z, r] of [[-0.4, 0.13, 0.12, 0.012], [-0.26, 0.16, 0.13, 0.016], [-0.1, 0.21, 0.13, 0.012], [0.02, 0.18, 0.2, 0.018], [0.14, 0.26, 0.14, 0.013], [0.2, 0.13, 0.26, 0.014], [-0.14, 0.08, 0.2, 0.012], [0.36, 0.25, 0.16, 0.016], [-0.56, 0.12, 0.07, 0.012], [0.34, 0.09, 0.3, 0.012]]) { const d = k.ball(r * 1.5, dot, [x, y + 0.01, z + 0.05]); g.add(d); }
    g.add(k.sdf(S.cut(S.egg(0, 0, 0, 0.075, 0.075, 0.03), S.egg(0.035, 0.02, 0, 0.06, 0.06, 0.2), 0.005), moon, [[-0.1, -0.1, -0.06], [0.1, 0.1, 0.06]], 0.012, [0.56, 0.18, 0.245]));
    g.add(face(k, 0.66, 0.01, 0.24, 0.03, { cheek: '#ff9ad5', sleepy: false }));
    const tail = k.group([-0.78, 0.1, 0], k.cookie([[0.06, 0.02], [-0.1, 0.22], [-0.28, 0.27], [-0.16, 0.02], [-0.28, -0.24], [-0.1, -0.2], [0.06, -0.02]], 0.03, fin, [0, 0, 0], 0.015)); tail.children[0].rotation.x = 0.9; g.add(tail);
    const fl = k.group([0.3, -0.16, 0.26], k.sdf(S.limb([0, 0, 0], [-0.26, -0.22, 0.08], 0.075, 0.03), fin, [[-0.4, -0.36, -0.1], [0.12, 0.12, 0.2]], 0.022)); g.add(fl, k.ball(0.08, fin, [-0.12, 0.24, 0], [1.3, 0.8, 0.35]));
    return { root: k.group([0, 0, 0], g), pose(p) { tail.rotation.z = sin(p.a) * 0.28; g.rotation.z = sin(p.a + 1) * 0.03; g.position.y = cos(p.a) * 0.02; fl.rotation.z = sin(p.a) * 0.3; } };
  },
};
