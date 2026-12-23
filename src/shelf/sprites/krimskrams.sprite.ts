import { S, THREE, sheet, star, type Kit, type SheetDef } from '@sprites';

const { sin, cos, PI } = Math;
/** Knick-knacks for compartments that have no game yet. Every one gets a two-beat idle. */
const thing = (name: string, build: (k: Kit) => { root: THREE.Object3D; pose?: (a: number) => void }, o: Partial<SheetDef> = {}) =>
  sheet({
    name, standalone: true, scale: 20, canvas: 56, pitch: 18, centerY: 1, clips: { idle: { frames: 6, fps: 6 } }, light: [-0.45, 0.75, 0.5], ...o,
    build(k) { const r = build(k); return { root: r.root, pose: ({ a }) => r.pose?.(a) }; },
  });

const face = (k: Kit, x: number, y: number, z: number, r = 0.08) => {
  const e = k.mat('#3a2546', { flat: true, weight: 4, soft: true }), p = k.mat('#f58f9c', { weight: 1.6, soft: true });
  return k.group([0, 0, 0], ...[-1, 1].flatMap((s) => [k.ball(r, e, [x * s, y, z], [0.85, 1.25, 0.4]), k.ball(r, p, [x * s * 1.75, y - r * 1.7, z - r * 0.6], [1.1, 0.6, 0.4])]));
};

/** Krümel sleeps on top of the shelf. */
const cat = sheet({
  name: 'kruemel', standalone: true, scale: 17, canvas: [96, 56], pitch: 14, centerY: 0.95, clips: { idle: { frames: 8, fps: 5 } }, light: [-0.45, 0.75, 0.5],
  build(k) {
    const fur = k.mat('#f0d9bd'), patch = k.mat('#c9814f'), dark = k.mat('#7a4b46'), pink = k.mat('#f2929b', { weight: 1.5 }), line = k.mat('#5b3440', { flat: true, weight: 4, soft: true });
    const spot = (x: number, y: number, z: number) => (sin(x * 2.6 + 1) + cos(y * 3.4) + sin(z * 3 + x) > 1.15 ? patch : fur);
    const body = k.group([0.35, 0, 0], k.sdf(S.melt(0.3, S.egg(0, 0.62, 0, 1.25, 0.66, 0.72), S.egg(0.75, 0.52, 0.12, 0.66, 0.56, 0.62)), spot, [[-1.6, -0.2, -1], [1.7, 1.5, 1.05]], 0.06));
    const head = k.group([-1.12, 0.62, 0.32], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.62, 0.5, 0.52), S.limb([-0.34, 0.3, 0], [-0.46, 0.64, 0], 0.2, 0.04), S.limb([0.34, 0.3, 0], [0.46, 0.64, 0], 0.2, 0.04)), (x, y, z) => (y > 0.5 ? dark : x > 0.12 && y > 0 ? patch : z > 0.35 && y < -0.05 ? fur : fur), [[-0.9, -0.7, -0.7], [0.9, 0.9, 0.7]], 0.05));
    for (const s of [-1, 1]) { const arc = k.geo(new THREE.TorusGeometry(0.12, 0.032, 6, 14, PI), line, [0.26 * s, -0.0, 0.49]); arc.rotation.z = PI; head.add(arc, k.ball(0.09, pink, [0.42 * s, -0.17, 0.4], [1.1, 0.6, 0.4])); }
    head.add(k.ball(0.055, pink, [0, -0.09, 0.53]));
    const paw = k.ball(0.2, fur, [-0.72, 0.17, 0.72], [1.5, 0.75, 1]);
    const tail = Array.from({ length: 9 }, (_, i) => { const m = k.ball(0.17 - i * 0.006, i > 5 ? dark : i % 2 ? patch : fur); return m; });
    return {
      root: k.group([0, 0, 0], body, head, paw, ...tail),
      pose({ a }) {
        const b = sin(a) * 0.035; body.scale.set(1, 1 + b, 1); head.position.y = 0.62 + b * 0.8;
        // Hangs over the edge and swings lazily.
        tail.forEach((m, i) => { const u = i / 8; m.position.set(1.72 + sin(u * 2.4) * 0.32 + sin(a - u * 2) * 0.11 * u, 0.52 - u * 1.42, 0.62 + u * 0.12); });
      },
    };
  },
});

const cactus = thing('kaktus', (k) => {
  const g = k.mat('#5fa56a'), l = k.mat('#a6d88a'), pot = k.mat('#e07f5c'), rim = k.mat('#f2a07a'), f = k.mat('#ff8fb1', { weight: 1.6 }), soil = k.mat('#6b4650');
  const top = k.group([0, 0.72, 0], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [0, 0.85, 0], 0.38, 0.36), S.limb([0.3, 0.42, 0], [0.62, 0.5, 0], 0.13), S.limb([0.62, 0.5, 0], [0.64, 0.8, 0], 0.13, 0.12)), (x, _y, z) => (Math.abs(sin(Math.atan2(z, x) * 5)) < 0.3 ? l : g), [[-0.6, -0.45, -0.6], [0.95, 1.4, 0.6]]));
  top.add(face(k, 0.13, 0.5, 0.37, 0.065)); for (let i = 0; i < 5; i++) top.add(k.ball(0.1, f, [cos(i * 1.257) * 0.12, 1.24, sin(i * 1.257) * 0.12]));
  return { root: k.group([0, 0, 0], k.tube(0.36, 0.5, 0.62, pot), k.tube(0.56, 0.56, 0.17, rim, [0, 0.56, 0]), k.tube(0.48, 0.48, 0.03, soil, [0, 0.72, 0]), top), pose: (a) => { top.rotation.z = sin(a) * 0.05; } };
});
const globe = thing('schneekugel', (k) => {
  const glass = k.mat(['#7f9fd8', '#9fc0ec', '#c4ddf8', '#e6f4ff', '#ffffff']), base = k.mat('#a4506b'), band = k.mat('#f3c65b'), snow = k.mat('#ffffff', { flat: true, weight: 3 }), tree = k.mat('#4c9a78', { weight: 2.4 }), house = k.mat('#e8685e', { weight: 2.4 }), roof = k.mat('#fff3df', { weight: 2.4 });
  const back = k.ball(0.74, glass, [0, 1.08, 0]);
  const scene = k.group([0, 0.78, 0.8], k.box(0.36, 0.26, 0.05, house, [0.18, 0.13, 0]), k.cookie([[-0.26, 0], [0.26, 0], [0, 0.26]], 0.05, roof, [0.18, 0.26, 0.02], 0), k.cookie([[-0.2, 0], [0.2, 0], [0, 0.6]], 0.05, tree, [-0.28, 0, 0.02], 0));
  const flakes = Array.from({ length: 9 }, () => k.ball(0.045, snow));
  return { root: k.group([0, 0, 0], k.tube(0.66, 0.52, 0.34, base), k.tube(0.56, 0.56, 0.08, band, [0, 0.32, 0]), back, scene, ...flakes), pose: (a) => flakes.forEach((f, i) => { const u = (a / (PI * 2) + i * 0.37) % 1; f.position.set(sin(i * 2.3) * 0.5, 1.6 - u * 0.85, 0.86); }) };
});
const books = thing('buecher', (k) => {
  const page = k.mat('#fff3df'), g = k.group(), cols = ['#5b8fc9', '#e2718a', '#e9b44c'].map((c) => k.mat(c));
  [[1.5, 0.3, 0], [1.3, 0.26, 0.14], [1.42, 0.24, -0.1]].reduce((y, [w, h, r], i) => { const b = k.group([0, y, 0], k.box(w, h, 0.9, cols[i], [0, h / 2, 0]), k.box(w - 0.1, h - 0.12, 0.92, page, [0.08, h / 2, 0.02])); b.rotation.y = r; g.add(b); return y + h; }, 0);
  const worm = k.group([0.3, 0.8, 0], k.sdf(S.melt(0.05, S.limb([0.4, 0.06, 0], [0.14, 0.12, 0], 0.13), S.limb([0.14, 0.12, 0], [-0.1, 0.42, 0.05], 0.13, 0.17)), k.mat('#8fc46a'), [[-0.45, -0.15, -0.35], [0.7, 0.75, 0.4]], 0.04), face(k, 0.07, 0.46, 0.22, 0.045)); (worm.children[1] as THREE.Object3D).position.x = -0.1; g.add(worm);
  return { root: g, pose: (a) => { worm.position.y = 0.8 + Math.max(0, sin(a)) * 0.05; worm.scale.x = 1 + sin(a) * 0.06; } };
});
const cup = thing('teetasse', (k) => {
  const c = k.mat('#7cc0b4'), w = k.mat('#fff3df'), tea = k.mat('#b9683c'), st = k.mat('#ffffff', { flat: true, soft: true });
  const g = k.group([0, 0, 0], k.tube(0.82, 0.92, 0.09, w), k.lathe([[0.3, 0.1], [0.5, 0.25], [0.6, 0.55], [0.62, 0.86]], (_x, y) => (y > 0.7 ? w : c)), k.tube(0.6, 0.6, 0.02, tea, [0, 0.82, 0]), k.torus(0.22, 0.075, c, [0.72, 0.52, 0]), face(k, 0.17, 0.5, 0.56, 0.07));
  const steam = Array.from({ length: 6 }, () => k.ball(0.08, st)); g.add(...steam);
  return { root: g, pose: (a) => steam.forEach((s, i) => { const u = (a / (PI * 2) + i / 6) % 1; s.position.set(-0.05 + sin(u * 7 + (i % 2) * 2) * 0.13, 1.0 + u * 0.8, 0); s.scale.setScalar(0.1 * (1 - u) + 0.01); }) };
});
const boat = thing('papierboot', (k) => {
  const p = k.mat('#fdf6ea'), q = k.mat('#e8685e'), sea = k.mat(['#3e7fb0', '#569fc9', '#79c0dd', '#b5e4ef', '#ffffff']);
  const hull = new THREE.CylinderGeometry(0.95, 0.42, 0.55, 4, 1); hull.rotateY(PI / 4); hull.scale(1.05, 1, 0.45);
  const flat = hull.toNonIndexed(); flat.computeVertexNormals();
  const b = k.group([0, 0.55, 0], k.geo(flat, p), k.cookie([[-0.42, 0], [0.42, 0], [0, 0.85]], 0.05, p, [0, 0.18, 0], 0), k.tube(0.02, 0.02, 0.3, q, [0, 1, 0]), k.cookie([[0, 0], [0.34, 0.12], [0, 0.24]], 0.03, q, [0.02, 1.08, 0], 0), face(k, 0.16, 0.02, 0.33, 0.065));
  const waves = [-1, 0, 1].map((i) => k.ball(0.45, sea, [i * 0.62, 0.05, 0.35], [1, 0.55, 0.8]));
  return { root: k.group([0, 0, 0], b, ...waves), pose: (a) => { b.rotation.z = sin(a) * 0.12; b.position.y = 0.6 + cos(a) * 0.04; waves.forEach((w, i) => (w.position.y = 0.05 + sin(a + i * 2) * 0.07)); } };
});
const robot = thing('roboter', (k) => {
  const m = k.mat('#bfd2e0'), d = k.mat('#7f95b8'), y = k.mat('#ffc14f'), r = k.mat('#ef6f6c'), scr = k.mat('#39325a', { flat: true }), eye = k.mat('#8ff5d2', { flat: true, weight: 4 });
  const head = k.group([0, 1.12, 0], k.sdf(S.box(0, 0.28, 0, 0.48, 0.34, 0.38, 0.12), m, [[-0.65, -0.2, -0.6], [0.65, 0.8, 0.6]]), k.sdf(S.box(0, 0.28, 0.37, 0.36, 0.22, 0.05, 0.05), scr, [[-0.5, -0.05, 0.2], [0.5, 0.6, 0.55]]), k.ball(0.075, eye, [0.15, 0.3, 0.43]), k.ball(0.075, eye, [-0.15, 0.3, 0.43]), k.tube(0.035, 0.035, 0.22, d, [0, 0.6, 0]));
  const bulb = k.ball(0.1, r, [0, 0.88, 0]); head.add(bulb);
  const arms = [-1, 1].map((s) => k.group([0.48 * s, 0.98, 0], k.sdf(S.limb([0, 0, 0], [0.14 * s, -0.36, 0.05], 0.1, 0.13), d, [[-0.45, -0.65, -0.25], [0.45, 0.2, 0.3]])));
  return { root: k.group([0, 0, 0], k.sdf(S.box(0, 0.7, 0, 0.42, 0.4, 0.32, 0.1), (x, yy, z) => (z > 0.25 && Math.abs(x) < 0.2 && Math.abs(yy - 0.72) < 0.14 ? y : m), [[-0.6, 0.15, -0.5], [0.6, 1.25, 0.5]]), k.tube(0.17, 0.15, 0.32, d, [-0.2, 0, 0]), k.tube(0.17, 0.15, 0.32, d, [0.2, 0, 0]), head, ...arms), pose: (a) => { head.rotation.z = sin(a) * 0.09; arms[1].rotation.z = 0.9 + sin(a * 2) * 0.35; arms[0].rotation.z = sin(a) * 0.1; } };
});
const jar = thing('sternenglas', (k) => {
  const glass = k.mat(['#6d7fc0', '#8ba3dc', '#b4c9f2', '#e2eeff', '#ffffff']), lid = k.mat('#c98352'), s = ['#ffc83d', '#ff9dbd', '#8fe0c8'].map((c) => k.mat(c, { weight: 2 }));
  const stars = Array.from({ length: 9 }, (_, i) => k.cookie(star(5, 0.2, 0.1), 0.06, s[i % 3], [((i % 3) - 1) * 0.32 + (i > 5 ? 0.1 : 0), 0.3 + Math.floor(i / 3) * 0.33, 0.6]));
  return { root: k.group([0, 0, 0], k.lathe([[0.5, 0], [0.64, 0.1], [0.66, 1.1], [0.46, 1.32], [0.46, 1.42]], glass), k.tube(0.52, 0.52, 0.22, lid, [0, 1.4, 0]), ...stars), pose: (a) => stars.forEach((m, i) => { m.rotation.z = sin(a + i) * 0.3; }) };
});
const shroom = thing('pilzhaus', (k) => {
  const cap = k.mat('#d9575f'), dot = k.mat('#fff3df', { weight: 1.5 }), wall = k.mat('#f3dfc3'), door = k.mat('#9c5f49', { weight: 1.6 }), win = k.mat('#ffd76e', { flat: true, weight: 2.4 }), grass = k.mat('#7dbf6c');
  const dots = [[0, 0.75, 0.66], [0.75, 0.5, 0.4], [-0.72, 0.55, 0.42], [0.2, 1, 0], [-0.4, 0.95, 0.1]].map((v) => new THREE.Vector3(...(v as [number, number, number])).normalize());
  const top = k.group([0, 0.78, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.92, 0.82, 0.88), S.box(0, -0.7, 0, 1.3, 0.62, 1.3), 0.1), (x, y, z) => (y < 0 ? wall : dots.some((d) => d.dot(new THREE.Vector3(x, y, z).normalize()) > 0.965) ? dot : cap), [[-1.1, -0.25, -1.1], [1.1, 1, 1.1]], 0.055));
  return { root: k.group([0, 0, 0], k.sdf(S.egg(0, 0, 0, 1.0, 0.16, 0.85), grass, [[-1.2, -0.3, -1], [1.2, 0.3, 1]]), k.sdf(S.egg(0, 0.4, 0, 0.52, 0.55, 0.48), wall, [[-0.7, -0.3, -0.7], [0.7, 1.1, 0.7]]), k.sdf(S.box(-0.12, 0.3, 0.46, 0.13, 0.22, 0.06, 0.05), door, [[-0.4, 0, 0.3], [0.15, 0.65, 0.65]], 0.04), k.ball(0.1, win, [0.24, 0.46, 0.44]), top), pose: (a) => { top.scale.set(1 - sin(a) * 0.015, 1 + sin(a) * 0.03, 1 - sin(a) * 0.015); } };
});

/** App icon: Krümel, awake for once. */
const icon = sheet({
  name: 'app-icon', standalone: true, scale: 34, canvas: 64, pitch: 8, centerY: 0.12, outline: 'none', light: [-0.45, 0.75, 0.5],
  build(k) {
    const fur = k.mat('#f7e3c8'), patch = k.mat('#d98a4f'), dark = k.mat('#7a4b46'), pink = k.mat('#f2929b', { weight: 1.5 }), eye = k.mat('#3a2546', { flat: true, weight: 3, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 6, soft: true }), wall = k.mat('#8c5fa8', { flat: true, soft: true }), starM = k.mat('#ffd76e', { flat: true, soft: true });
    const g = k.group([0, 0, 0], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.72, 0.6, 0.55), S.limb([-0.4, 0.34, 0], [-0.52, 0.74, 0], 0.24, 0.05), S.limb([0.4, 0.34, 0], [0.52, 0.74, 0], 0.24, 0.05), S.egg(0, -1, 0, 0.75, 0.6, 0.5)), (x, y) => (y > 0.6 ? dark : x > 0.12 && y > 0 ? patch : fur), [[-1, -1.7, -0.7], [1, 1, 0.7]], 0.045), k.ball(0.06, pink, [0, -0.08, 0.56], [1.2, 0.8, 0.6]));
    for (const s of [-1, 1]) g.add(k.ball(0.13, eye, [0.28 * s, 0.05, 0.47], [0.85, 1.3, 0.4]), k.ball(0.04, shine, [0.28 * s - 0.04, 0.13, 0.55]), k.ball(0.1, pink, [0.48 * s, -0.16, 0.42], [1.1, 0.6, 0.4]));
    return { root: k.group([0, 0, 0], k.geo(new THREE.PlaneGeometry(6, 6), wall, [0, 0, -2]), k.cookie(star(5, 0.17, 0.08), 0.02, starM, [-0.72, 0.62, -1]), k.cookie(star(5, 0.12, 0.055), 0.02, starM, [0.75, 0.3, -1]), g) };
  },
});

export default [icon, cat, cactus, globe, books, cup, boat, robot, jar, shroom];
