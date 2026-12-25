import { S, THREE, seeded, sheet, star, type Kit, type Mat } from '@sprites';
import { ROOMS } from '../sim/data';
import { THINGS } from './sachen';
import { PI, abs, at, atan2, big, cos, eyeMats, floor, flower, hypot, max, min, rbox, rope, sin, turn, type O, type V } from './parts';

const flat = { flat: true, soft: true } as const, soft = { soft: true } as const;
type P2 = (x: number, y: number) => Mat;
const wall = (k: Kit, w: number, h: number, z: number, paint: P2, y0 = 0) => k.geo(new THREE.PlaneGeometry(w, h, Math.round(w * 20), Math.round(h * 20)), (x, y) => paint(x, y + h / 2 + y0), [0, h / 2 + y0, z]);
const ground = (k: Kit, w: number, z0: number, z1: number, paint: P2, y = 0) => { const d = z1 - z0, m = k.geo(new THREE.PlaneGeometry(w, d, Math.round(w * 20), Math.round(d * 14)), (x, q) => paint(x, (z0 + z1) / 2 - q), [0, y, (z0 + z1) / 2]); m.rotation.x = -PI / 2; return m; };
const noise = (x: number, y: number) => sin(x * 2.1 + sin(y * 1.7) * 1.6) * sin(y * 1.9 + sin(x * 1.3) * 1.8);
const fr = (x: number) => x - floor(x);
/** Lumpy stone around a hole: `d` says how far inside the hole a point lies (negative = stone). */
const stone = (k: Kit, tones: string[], size = 1.5) => {
  const m = tones.map((c) => k.mat(c, soft)), h = (a: number, b: number) => fr(sin(a * 127.1 + b * 311.7) * 43758.5);
  // Big soft boulders: the nearest of some scattered points gives the tone, the border between two is dark.
  return (x: number, y: number, z = 0) => {
    const u = (x + z * 0.3) / size, v = y / size / 0.8, cx = floor(u), cy = floor(v); let d1 = 9, d2 = 9, id = 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = cx + i, b = cy + j, d = hypot(a + 0.15 + 0.7 * h(a, b) - u, b + 0.15 + 0.7 * h(b, a + 7) - v); if (d < d1) { d2 = d1; d1 = d; id = h(a, b + 3); } else if (d < d2) d2 = d; }
    return d2 - d1 < 0.07 ? m[0] : id > 0.72 && d1 < 0.4 ? m[2] : m[1];
  };
};

/** Outline of the room: upright at the sides, round at the top. */
const arch = (x: number) => 5.35 - 1.5 * (abs(x) / 5.3) ** 4;
interface Look { rock: [string, string, string]; paint(k: Kit): P2; floor(k: Kit): P2; more?(k: Kit): O[] }
const boards = (a: string, b: string, line: string) => (k: Kit): P2 => { const m = [k.mat(a, flat), k.mat(b, flat)], l = k.mat(line, flat); return (x, z) => { const r = floor(z * 1.6), u = x / 2.6 + (r % 2 ? 0.5 : 0) + r * 0.17; return fr(z * 1.6) < 0.1 || fr(u) < 0.025 ? l : m[abs(floor(u) * 3 + r) % 2]; }; };
const tiles = (a: string, b: string, line: string, s = 1.05) => (k: Kit): P2 => { const m = [k.mat(a, flat), k.mat(b, flat)], l = k.mat(line, flat); return (x, z) => (fr(x / s) < 0.05 || fr(z / s) < 0.07 ? l : m[abs(floor(x / s) + floor(z / s)) % 2]); };
const panel = (k: Kit, top: P2, wood: string, rail: string, h = 1.25): P2 => { const w = k.mat(wood, flat), d = k.mat(rail, flat); return (x, y) => (y < 0.14 || (y > h && y < h + 0.13) ? d : y < h ? (fr(x / 0.7) < 0.07 ? d : w) : top(x, y)); };
const vine = (k: Kit, pts: V[], leaf: string, bloom?: string) => { const g = k.mat(leaf), out: O[] = [rope(k, pts, 0.05, g)], c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), b = bloom ? k.mat(bloom, { weight: 1.6 }) : null; for (let i = 0; i < 12; i++) { const p = c.getPoint(i / 11); out.push(k.ball(0.14, g, [p.x + (i % 2 ? 0.12 : -0.12), p.y, p.z + 0.05], [1, 0.7, 0.5])); if (b && i % 4 === 1) out.push(k.ball(0.1, b, [p.x, p.y - 0.08, p.z + 0.14])); } return out; };
const win = (k: Kit, x: number, y: number, r: number, frame: string, night = false) => { const a = k.mat(night ? '#3a4590' : '#9fdcf5', { ...flat, glow: 0.5 }), b = k.mat(night ? '#5262b8' : '#d9f5ff', { ...flat, glow: 0.6 }), g = k.mat(night ? '#2f4a6a' : '#8fd08a', { ...flat, glow: 0.4 }), f = k.mat(frame), s = k.mat('#fff4c0', { ...flat, glow: 1, weight: 3 }); return [k.sdf((p, q, z) => max(hypot(p, q) - r, abs(z) - 0.05), (p, q) => (q < -r * 0.35 + sin(p * 3) * 0.12 ? g : hypot(p - r * 0.3, q - r * 0.35) < r * 0.24 ? (night ? s : b) : q > r * 0.2 + p * 0.3 ? a : b), [[-r - 0.1, -r - 0.1, -0.15], [r + 0.1, r + 0.1, 0.15]], 0.05, [x, y, -3.92]), k.torus(r, 0.12, f, [x, y, -3.88]), k.box(0.08, r * 2, 0.08, f, [x, y, -3.82]), k.box(r * 2, 0.08, 0.08, f, [x, y, -3.82])]; };

const LOOK: Record<string, Look> = {
  kamin: { rock: ['#5b4a72', '#6d5a84', '#806c98'], paint: (k) => { const a = k.mat('#c98a8f', flat), b = k.mat('#bd7a84', flat), c = k.mat('#e0a8a0', flat); return panel(k, (x, y) => { const u = fr(x / 0.95 + (floor(y / 0.8) % 2) * 0.5) - 0.5, v = fr(y / 0.8) - 0.5; return hypot(u * 0.95, v * 0.8) < 0.13 ? c : fr(x / 0.95) < 0.5 ? a : b; }, '#8f5a5a', '#6a4250'); }, floor: boards('#a86f58', '#b57c62', '#7f5048'), more: (k) => [...win(k, 3.3, 3.2, 0.72, '#9a5f42')] },
  kueche: { rock: ['#4a6278', '#5a758c', '#6f8ca2'], paint: (k) => { const m = ['#bfe0d2', '#cfeadd'].map((c) => k.mat(c, flat)), l = k.mat('#9cc7b8', flat), d = k.mat('#7fb8c9', flat), o = k.mat('#f5ebd2', flat), p = k.mat('#ead9b8', flat); return (x, y) => { if (y > 2.4) return noise(x * 2, y * 2) > 0.5 ? p : o; if (y > 2.25) return d; const u = floor(x / 0.55), v = floor(y / 0.55); return fr(x / 0.55) < 0.1 || fr(y / 0.55) < 0.1 ? l : (abs(u * 5 + v * 3) % 7 === 0 ? d : m[abs(u + v) % 2]); }; }, floor: tiles('#f0dcc0', '#d9a888', '#b88a72'), more: (k) => [...win(k, -0.6, 3.75, 0.62, '#8f6a4a')] },
  garten: { rock: ['#3f5f58', '#4f7568', '#648c78'], paint: (k) => { const a = k.mat('#6f9a8a', flat), b = k.mat('#7faa96', flat), c = k.mat('#8fbf7a', flat), d = k.mat('#5f8878', flat); return (x, y) => { const n = noise(x * 1.2, y * 1.2); return y < 0.7 + sin(x * 2.3) * 0.25 ? c : n > 0.45 ? b : n < -0.5 ? d : a; }; }, floor: (k) => { const a = k.mat('#7cc066', flat), b = k.mat('#8ccf72', flat), c = k.mat('#6bb05c', flat), w = k.mat('#ffffff', { ...flat, weight: 2 }), p = k.mat('#ffd0e4', { ...flat, weight: 2 }); return (x, z) => { const n = noise(x * 1.5, z * 1.8); const u = fr(x * 1.1 + floor(z * 1.3) * 0.37), v = fr(z * 1.3); if (hypot(u - 0.5, v - 0.5) < 0.075) return abs(floor(x * 1.1) + floor(z * 1.3)) % 2 ? w : p; return n > 0.4 ? b : n < -0.45 ? c : a; }; }, more: (k) => { const s = k.mat('#bff0ff', { ...flat, glow: 0.8 }), s2 = k.mat('#ecfcff', { ...flat, glow: 0.9 }), r = k.mat('#5a7f70'); return [k.sdf((x, y, z) => max(hypot(x / 1.3, y / 0.75) - 1, abs(z) - 0.05), (x, y) => (sin(x * 3 + y * 2) > 0.2 ? s2 : s), [[-1.4, -0.9, -0.15], [1.4, 0.9, 0.15]], 0.06, [0.6, 4.2, -3.9]), ...Array.from({ length: 14 }, (_, i) => { const q = (i / 14) * PI * 2; return k.ball(0.22, r, [0.6 + cos(q) * 1.35, 4.2 + sin(q) * 0.8, -3.85]); }), ...vine(k, [[-4.8, 3.6, -3.7], [-3.6, 4.4, -3.7], [-2, 4.5, -3.7], [-0.7, 4.9, -3.7]], '#5fae5c', '#ffd0e4'), ...vine(k, [[1.9, 4.6, -3.7], [3, 4.3, -3.7], [4.2, 3.9, -3.7], [4.9, 2.9, -3.7]], '#5fae5c', '#fff0a0')]; } },
  bibliothek: { rock: ['#4f3f5c', '#614f70', '#766385'], paint: (k) => { const a = k.mat('#6a7f86', flat), b = k.mat('#768c92', flat), c = k.mat('#e0c98a', flat); return panel(k, (x, y) => (abs(fr(x / 1.2) - 0.5) < 0.035 && fr(y / 0.55) < 0.55 ? c : fr(x / 1.2) < 0.5 ? a : b), '#7a5048', '#5a3a42', 1); }, floor: (k) => { const a = k.mat('#a06a4c', flat), b = k.mat('#8d5b45', flat), l = k.mat('#744a3e', flat); return (x, z) => { const s = 0.75, u = floor(x / s), v = floor(z / s), h = (u + v) % 2 === 0; return h ? (fr((x / s) * 3) < 0.12 ? l : a) : fr((z / s) * 3) < 0.14 ? l : b; }; }, more: (k) => [...win(k, 1.1, 3.9, 0.66, '#7a5048', true)] },
  bad: { rock: ['#4a5f8c', '#5c74a2', '#738cb8'], paint: (k) => { const m = ['#a8d9e8', '#b9e4ef'].map((c) => k.mat(c, flat)), l = k.mat('#8ac4d8', flat), g = k.mat('#e8f8fc', flat), d = k.mat('#6fb0cc', flat); return (x, y) => { const s = 0.62, r = floor(y / (s * 0.72)), u = x / s + (r % 2) * 0.5, p = fr(u) - 0.5, q = fr(y / (s * 0.72)); return y > 3.6 ? (y < 3.76 ? d : noise(x, y) > 0.4 ? g : m[1]) : abs(q - 0.9 + p * p * 2.6) < 0.1 ? l : m[abs(floor(u) + r) % 2]; }; }, floor: tiles('#e6f4f8', '#a5cfe0', '#8ab8cc', 0.8), more: (k) => { const b = k.mat('#ffffff', { soft: true, glow: 0.2 }); return [...win(k, 1.8, 3.1, 0.7, '#e8f6fa'), ...[[-4.6, 1.9], [4.5, 2.6], [-4.2, 3.3], [3.9, 3.6]].map(([x, y]) => k.ball(0.14, b, [x, y, -3.6]))]; } },
  werkstatt: { rock: ['#5a4a48', '#6e5b56', '#867068'], paint: (k) => { const m = ['#b58a68', '#aa7f60'].map((c) => k.mat(c, flat)), l = k.mat('#8a624e', flat), n = k.mat('#6a4a44', { ...flat, weight: 2 }); return (x, y) => { const u = x / 0.85; return fr(u) < 0.06 ? l : hypot(fr(u) - 0.5, (fr(y / 2) - 0.5) * 2.4) < 0.07 ? n : abs(y - 2.1) < 0.07 || y < 0.15 ? l : m[abs(floor(u)) % 2]; }; }, floor: (k) => { const a = k.mat('#948a96', flat), b = k.mat('#867c8c', flat), l = k.mat('#6c6278', flat); return (x, z) => { const r = floor(z * 1.1), u = x / 1.5 + r * 0.43; return fr(z * 1.1) < 0.09 || fr(u) < 0.05 ? l : noise(floor(u) * 3.3, r * 2.7) > 0 ? a : b; }; }, more: (k) => { const p = k.mat('#c9804f'), v = k.mat('#e8586f'); return [rope(k, [[-5.2, 4.4, -3.7], [-0.4, 4.4, -3.7], [-0.1, 4.6, -3.7], [-0.1, 5.4, -3.7]], 0.13, p), ...[-4, -1.6].map((x) => turn(k.tube(0.19, 0.19, 0.2, p, [x, 4.4, -3.7], 14), 0, 0, PI / 2)), k.torus(0.25, 0.06, v, [-2.9, 4.4, -3.5]), ...win(k, 3.9, 3.5, 0.6, '#8a624e')]; } },
  sternwarte: { rock: ['#3a3a68', '#4a4a7e', '#5f5f98'], paint: (k) => { const n = ['#2b2f6b', '#353b80', '#454c98', '#6a5cae'].map((c) => k.mat(c, { ...flat, glow: 0.35 })), s = k.mat('#fff6cf', { ...flat, glow: 1, weight: 4 }), s2 = k.mat('#a8c4ff', { ...flat, glow: 0.8, weight: 3 }), rnd = seeded(12), st = Array.from({ length: 70 }, () => [rnd() * 11 - 5.5, 1.6 + rnd() * 3.8, rnd()]), r = k.mat('#6a68a8', flat), r2 = k.mat('#57559a', flat); return (x, y) => { if (y < 1.45) return y > 1.3 ? r2 : fr(x / 0.9 + floor(y / 0.45) * 0.5) < 0.06 || fr(y / 0.45) < 0.12 ? r2 : r; for (const [a, b, c] of st) if (hypot(x - a, y - b) < (c > 0.8 ? 0.06 : 0.035)) return c > 0.5 ? s : s2; const m = noise(x * 0.5 + 2, y * 0.8) + (y - 3) * 0.1; return abs(y - 3.1 - x * 0.22) < 0.35 + 0.2 * noise(x * 2, y) ? n[3] : m > 0.5 ? n[2] : m > -0.2 ? n[1] : n[0]; }; }, floor: (k) => { const a = k.mat('#6c6aa6', flat), b = k.mat('#7c7ab6', flat), l = k.mat('#e0c47a', flat); return (x, z) => { const d = hypot(x, (z + 0.2) * 1.25); return abs(d - 3.1) < 0.05 || abs(d - 3.35) < 0.04 ? l : (floor(d * 1.3) + floor((atan2(z + 0.2, x) + PI) * 2.55)) % 2 ? a : b; }; } },
  festsaal: { rock: ['#5a4468', '#6e557c', '#866b94'], paint: (k) => { const a = k.mat('#b07ab0', flat), b = k.mat('#bd88ba', flat), g = k.mat('#f0cf7a', flat), p = k.mat('#e8d9f0', flat), pd = k.mat('#c9b4dc', flat); return (x, y) => { const c = abs(fr(x / 2.65 + 0.5) - 0.5) * 2.65; if (c < 0.24) return c < 0.05 || c > 0.19 ? pd : y > 4.3 || y < 0.3 ? g : p; if (abs(y - 1.1) < 0.06 || y < 0.12) return g; const u = fr(x / 0.75) - 0.5, v = fr(y / 0.75) - 0.5; return abs(u) + abs(v) < 0.16 ? g : abs(u) + abs(v) < 0.5 ? a : b; }; }, floor: tiles('#f0e0ea', '#c98aa8', '#b07898', 1.3), more: (k) => { const r = ['#ffcf5a', '#ff8fa8', '#8fd0f0', '#a8e08a'].map((c) => k.mat(c, { weight: 1.3 })); return [...[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, i) => { const t = i / 7, x = s * (0.3 + t * 4.7), y = 4.6 - sin(t * PI) * 0.55 - t * 0.5; return turn(k.cookie([[-0.17, 0], [0.17, 0], [0, -0.32]], 0.03, r[i % 4], [x, y, -3.7], 0.01), 0, 0, s * 0.1); }))]; } },
};
const rooms = ROOMS.map((r) => sheet({
  name: `raum-${r.id}`, standalone: true, scale: 20, canvas: [320, 196], pitch: 28, centerY: 3.35, outline: 'none', contrast: 0.9, light: [-0.35, 0.75, 0.56],
  build(k) {
    const l = LOOK[r.id], rock = stone(k, l.rock), dark = k.mat(l.rock[0], soft), g = k.group();
    g.add(wall(k, 11.4, 6, -4, l.paint(k)), ground(k, 11.4, -4, 2.7, l.floor(k)));
    // The mountain around it, cut open like a doll's house.
    g.add(k.sdf((x, y, z) => max(-(max(abs(x) - 5.3, y - arch(min(5.3, abs(x))))) + 0.1 * noise(x * 2, y * 2), abs(z + 3.7) - 0.45, abs(x) - 8.4, y - 8, -y - 0.4), (x, y, z) => rock(x, y, z), [[-8.6, -0.5, -4.4], [8.6, 8.2, -3]], 0.12));
    for (const s of [-1, 1]) g.add(k.sdf((x, y, z) => max(5.3 - x * s + 0.14 * noise(z * 2, y * 2), x * s - 8.5, z - 2.9, -4 - z, y - 0.75 - 0.08 * noise(x, z) - max(0, -z - 1.5) * 0.7), (x, y, z) => rock(x, z, y), [[s < 0 ? -8.7 : 5, -0.2, -4.2], [s < 0 ? -5 : 8.7, 3.2, 3.1]], 0.12));
    g.add(k.geo(new THREE.PlaneGeometry(18, 3, 300, 50), (x, y) => (y > 1.32 ? dark : rock(x, y)), [0, -1.5, 2.72]));
    if (l.more) g.add(...l.more(k));
    return { root: g };
  },
}));

/** The mouth of the cave, where everybody comes in. Same camera as the figures. */
const gate = sheet({
  name: 'tor', standalone: true, scale: 18.5, canvas: [420, 260], pitch: 14, centerY: 5.2, outline: 'none', contrast: 0.9, light: [0.45, 0.72, 0.52],
  build(k) {
    const g = k.group(), rock = stone(k, ['#54467a', '#66568a', '#705f94'], 1.7), lit = stone(k, ['#8a6a92', '#a07fa4', '#b894b4'], 1), rnd = seeded(4), glowing = (c: string, v = 0.35) => k.mat(c, { ...flat, glow: v });
    // Valley and sky behind the opening.
    const sky = ['#86c9f0', '#a8dcf5', '#c9ecf7', '#ffe9cf'].map((c) => glowing(c, 0.25)), cloud = glowing('#ffffff', 0.35), sun = glowing('#fff3bd', 0.9), hill = ['#9fd0c0', '#86c29a', '#6fb27c', '#5c9e68'].map((c) => glowing(c, 0.1)), snow = glowing('#f7fbff', 0.2), peak = glowing('#a9b9dc', 0.15);
    const mount = (x: number, at0: number, h: number, w: number) => h - abs(x - at0) * w;
    g.add(k.geo(new THREE.PlaneGeometry(24, 15, 480, 300), (x, y0) => {
      const y = y0 + 7.5, far = max(mount(x, 3.4, 7.2, 1.05), mount(x, 6.4, 6.3, 0.9), mount(x, -1.2, 5.7, 0.8)) + 0.18 * noise(x * 3, 1);
      const h3 = 2.5 + 0.6 * sin(x * 0.7 + 1), h2 = 3.6 + 0.5 * sin(x * 0.9 + 3), h1 = 4.4 + 0.4 * sin(x * 0.6);
      if (y < h3) return hill[3]; if (y < h2) return hill[2]; if (y < h1) return hill[1];
      if (y < far) return y > 5.9 + 0.35 * sin(x * 6) ? snow : peak;
      if (hypot(x + 0.4, y - 7.4) < 0.62) return sun;
      for (const [cx, cy, s] of [[-1.6, 6.5, 0.7], [5, 7.6, 0.9], [1.7, 7.7, 0.6]]) if (hypot((x - cx) / 1.6, y - cy) < 0.36 * s || hypot(x - cx - 0.7 * s, y - cy + 0.05) < 0.32 * s || hypot(x - cx + 0.6 * s, y - cy + 0.05) < 0.28 * s) return cloud;
      return y > 7.9 ? sky[0] : y > 6.7 ? sky[1] : y > 5.5 ? sky[2] : sky[3];
    }, [0, 5.5, -9]));
    const path = k.mat('#f0d9a8', flat), roof = k.mat('#e07a6a'), w = k.mat('#fff4e0');
    g.add(rope(k, [[1.2, -0.6, -8.7], [2.4, 0.6, -8.7], [1.5, 1.3, -8.7], [2.6, 2, -8.7]], 0.12, path));
    for (const [x, y, s] of [[3.6, 1.55, 0.6], [4.7, 1.75, 0.5], [-0.2, 1.7, 0.5]]) g.add(k.box(s, s * 0.8, s, w, [x, y, -8.3]), turn(k.tube(s * 0.95, 0.02, s * 0.7, roof, [x, y + s * 0.4, -8.3], 4), 0, PI / 4, 0));
    // Floor and the ledge.
    const a = k.mat('#a5809e', flat), b = k.mat('#b58eaa', flat), c = k.mat('#94718f', flat), moss = k.mat('#7fb87a', flat);
    g.add(ground(k, 24, -4.5, 5, (x, z) => { const n = noise(x * 1.1, z * 1.6); return z < -3.4 + sin(x * 2) * 0.25 && x > -2.6 ? moss : n > 0.4 ? b : n < -0.45 ? c : a; }));
    // The arch: stone with a round opening right of the middle.
    const hole = (x: number, y: number) => { const u = (x - 1.9) / 5.1, v = (y - 1.2) / 6.1; return y < 1.2 ? abs(u) - 1 : hypot(u, v) - 1; };
    g.add(k.sdf((x, y, z) => max(-hole(x, y) * 3.4 + 0.2 * noise(x * 2, y * 2), abs(z + 4) - 0.9 - 0.05 * noise(x, y), abs(x) - 11.8, y - 13.5), (x, y, z) => (hole(x, y) < 0.09 ? lit(x, y, z) : rock(x, y, z)), [[-12, -0.3, -5.4], [12, 13.8, -2.6]], 0.13));
    // Crystals, mushrooms, vines, bunting.
    const gem = (x: number, z: number, h: number, r: number, col: string) => { const m = k.mat(col, { glow: 0.55 }); return turn(k.group([x, 0, z], k.tube(0.2, 0.24, h, m, [0, 0, 0], 6), k.tube(0.24, 0, 0.36, m, [0, h, 0], 6)), 0, 0.3, r); };
    g.add(gem(-5.6, -2.8, 0.9, 0.1, '#c79af5'), gem(-5.95, -2.6, 0.5, 0.45, '#8fc4ff'), gem(-5.25, -2.6, 0.55, -0.4, '#ffa8dc'), gem(7.5, -2.6, 0.7, -0.15, '#8fc4ff'), gem(7.9, -2.5, 0.4, -0.5, '#c79af5'));
    const shroom = (x: number, z: number, s: number, col: string) => k.group([x, 0, z], k.tube(0.13 * s, 0.1 * s, 0.4 * s, w), k.ball(0.34 * s, k.mat(col, { glow: 0.3 }), [0, 0.42 * s, 0], [1, 0.65, 1]));
    g.add(shroom(-4.5, -2.7, 1, '#ff9a7a'), shroom(-4.1, -2.5, 0.65, '#ff9a7a'), shroom(6.9, -2.6, 0.9, '#ffd36a'));
    for (let i = 0; i < 9; i++) { const x = [-2.9, -2.4, -1.7, -0.2, 1.6, 3.4, 5.2, 6.1, 6.7][i], yy = 1.2 + 6.1 * Math.sqrt(max(0, 1 - ((x - 1.9) / 5.1) ** 2)); g.add(...vine(k, [[x, yy + 0.3, -3], [x + 0.15, yy - 0.3 - rnd() * 0.5, -2.9], [x, yy - 0.8 - rnd() * 1.2, -2.9]], i % 2 ? '#5fae6c' : '#7cc06a', i % 3 ? undefined : '#ffd0e4')); }
    const flag = ['#ffcf5a', '#ff8fa8', '#8fd0f0', '#a8e08a'].map((q) => k.mat(q, { weight: 1.2 })), line = k.mat('#fff1da');
    g.add(rope(k, [[-9, 5.4, -2.4], [-6.2, 4.5, -2.4], [-3, 5.6, -2.4]], 0.03, line)); for (let i = 0; i < 11; i++) { const t = i / 10, x = -8.8 + t * 5.7, y = 5.35 - sin(t * PI) * 0.85 + t * 0.2; g.add(k.cookie([[-0.19, 0], [0.19, 0], [0, -0.38]], 0.03, flag[i % 4], [x, y, -2.35], 0.01)); }
    // Lanterns hang from the ceiling, for tall screens.
    const lamp = k.mat('#ffe08a', { glow: 1 }), iron = k.mat('#4a4468'); for (const [x, y] of [[-6.6, 6.6], [-4, 7.8], [-8.6, 8.2]]) g.add(rope(k, [[x, 13, -2.2], [x, y + 0.5, -2.2]], 0.03, iron), k.tube(0.24, 0.24, 0.42, lamp, [x, y, -2.2], 6), k.tube(0.32, 0.06, 0.2, iron, [x, y + 0.42, -2.2], 6), k.tube(0.28, 0.28, 0.08, iron, [x, y - 0.06, -2.2], 6));
    return { root: g };
  },
});

/** Her own hoard. It grows with everything she ever earned. */
const pile = [1, 2, 3, 4, 5, 6].map((n) => sheet({
  name: `hort-${n}`, scale: 18.5, canvas: [120, 80], pitch: 14, centerY: 1.2, light: [0.45, 0.72, 0.52],
  build(k) {
    const g = k.group(), cols = ['#d9607f', '#7a8fe0', '#ffcf6a', '#6fc4a8', '#e8955a', '#b48ae8'].map((c) => k.mat(c)), R = 0.75 + n * 0.24, H = 0.22 + n * 0.13;
    g.add(k.sdf(S.egg(0, 0, 0, R, H, R * 0.62), (x, y, z) => cols[abs(floor(x * 2.3 + 50 + sin(z * 4) * 0.4) * 5 + floor(z * 2.3 + 50) * 3 + floor(y * 2)) % 6], [[-R - 0.1, -0.1, -R], [R + 0.1, H + 0.15, R]], 0.055));
    const list: [keyof typeof THINGS, number, number, number, number][] = [['wolle', 3, -0.75, 0.1, 0.85], ['tee', 6, 0.8, 0.05, 0.8], ['spiel', 5, -1.2, -0.15, 0.95], ['buch', 6, 1.3, -0.1, 0.9], ['licht', 5, -1.55, 0.15, 0.8], ['meer', 7, 1.65, 0.12, 0.85], ['uhr', 7, -1.85, -0.2, 1], ['musik', 5, 0.5, -0.5, 1.15], ['zauber', 6, 2, 0.05, 0.8], ['zauber', 7, -0.55, -0.55, 0.9]];
    list.slice(0, 1 + Math.round(n * 1.55)).forEach(([kind, l, x, z, s]) => { const q = 1 - (x / R) ** 2 - (z / (R * 0.62)) ** 2; g.add(turn(big(k.group([min(R * 0.92, max(-R * 0.92, x)), H * Math.sqrt(max(0.02, q)) - 0.08, z], ...THINGS[kind]![l - 1](k)), s), 0, x * -0.15, 0)); });
    return { root: g };
  },
}));

/** Chests in the dock: shut, and open for a moment. */
const CHEST: Record<string, (k: Kit, lid: THREE.Group) => O[]> = {
  korb: (k, lid) => { const w = k.mat('#e0b068'), w2 = k.mat('#c08a4c'), p = k.mat('#f28a9e'), c = k.mat('#fff1da'); lid.position.set(0, 0.5, -0.3); lid.add(k.sdf(S.cut(S.egg(0, 0, 0.3, 0.56, 0.28, 0.44), S.box(0, -0.5, 0.3, 1, 0.5, 1, 0.01)), (x, y, z) => ((floor(x * 8 + 50) + floor(z * 8 + 50)) & 1 && y < 0.2 ? w : w2), [[-0.7, -0.1, -0.3], [0.7, 0.4, 0.9]], 0.035), k.ball(0.09, p, [0, 0.3, 0.3])); return [k.lathe([[0, 0], [0.42, 0], [0.54, 0.48], [0.57, 0.52], [0.48, 0.52], [0.38, 0.1]], (x, y, z) => ((floor(y * 9) + floor(atan2(z, x) * 5)) & 1 ? w : w2), [0, 0, 0], 60), turn(k.torus(0.52, 0.06, c, [0, 0.47, 0]), PI / 2, 0, 0), k.ball(0.11, p, [-0.1, 0.36, 0.5], [1.1, 0.8, 0.4]), k.ball(0.11, p, [0.1, 0.36, 0.5], [1.1, 0.8, 0.4]), k.ball(0.2, k.mat('#f0708c'), [-0.16, 0.5, 0.02]), k.ball(0.17, k.mat('#7ab8c9'), [0.18, 0.5, 0.05])]; },
  truhe: (k, lid) => { const w = k.mat('#6fb8c9'), g = k.mat('#ffcf6a', { weight: 1.3 }), h = k.mat('#fff1da'); lid.position.set(0, 0.45, -0.32); lid.add(k.sdf((x, y, z) => max(hypot(y, z - 0.32) - 0.34, -y, abs(x) - 0.55), (x) => (abs(abs(x) - 0.36) < 0.06 ? g : w), [[-0.65, -0.1, -0.1], [0.65, 0.45, 0.75]], 0.035)); return [rbox(k, 1.1, 0.46, 0.68, (x) => (abs(abs(x) - 0.36) < 0.06 ? g : w), [0, 0, 0], 0.05), k.box(0.18, 0.2, 0.05, g, [0, 0.42, 0.36]), k.tube(0.1, 0.13, 0.12, h, [-0.18, 0.42, 0]), k.tube(0.06, 0.06, 0.24, k.mat('#ffd98a'), [0.18, 0.42, 0], 10)]; },
  kiste: (k, lid) => { const w = k.mat('#8fc06a'), w2 = k.mat('#6fa050'), h = k.mat('#a8704a'), f = flower(k, k.mat('#ff9fc0', { weight: 1.4 }), k.mat('#ffd35e', { weight: 1.6 }), 0.18, 5); lid.position.set(0, 0.5, -0.32); lid.add(rbox(k, 1.14, 0.12, 0.76, (x) => (fr(x * 3.5) < 0.12 ? w2 : w), [0, 0, 0.34], 0.03)); return [rbox(k, 1.04, 0.5, 0.66, (_x, y) => (fr(y * 5 + 0.2) < 0.16 ? w2 : w), [0, 0, 0], 0.04), ...[-0.5, 0.5].map((x) => k.box(0.1, 0.52, 0.72, h, [x, 0.26, 0])), at(f, 0, 0.26, 0.37), k.ball(0.14, k.mat('#6fbf5a'), [-0.2, 0.52, 0], [1, 1.4, 1]), k.ball(0.12, k.mat('#ffb09a'), [0.2, 0.5, 0])]; },
  koffer: (k, lid) => { const w = k.mat('#b5684a'), g = k.mat('#ffcf6a', { weight: 1.4 }), s = k.mat('#8a4a3c'); lid.position.set(0, 0.42, -0.3); lid.add(rbox(k, 1.12, 0.22, 0.66, (x) => (abs(abs(x) - 0.32) < 0.06 ? s : w), [0, 0, 0.32], 0.06), k.geo(new THREE.TorusGeometry(0.14, 0.04, 8, 18, PI), s, [0, 0.22, 0.32])); return [rbox(k, 1.1, 0.44, 0.64, (x) => (abs(abs(x) - 0.32) < 0.06 ? s : w), [0, 0, 0], 0.06), ...[-0.32, 0.32].map((x) => k.box(0.12, 0.14, 0.05, g, [x, 0.42, 0.34])), k.cookie(star(5, 0.13, 0.06), 0.03, g, [0, 0.2, 0.33], 0.01), k.box(0.4, 0.2, 0.3, k.mat('#fff4d8'), [-0.12, 0.42, 0]), k.ball(0.13, k.mat('#8fb0d9'), [0.25, 0.46, 0])]; },
  kessel: (k, lid) => { const w = k.mat('#6a5ab0'), g = k.mat('#ffcf6a', { weight: 1.3 }), l = k.mat('#ff9ae0', { glow: 0.6 }); lid.position.set(0, 0.62, -0.3); lid.add(k.lathe([[0, 0.16], [0.3, 0.12], [0.45, 0], [0, 0]], w, [0, 0, 0.3], 30), k.ball(0.08, g, [0, 0.2, 0.3])); return [k.sdf(S.cut(S.egg(0, 0.36, 0, 0.55, 0.37, 0.5), S.box(0, 1.1, 0, 1, 0.5, 1, 0.01)), w, [[-0.65, -0.05, -0.6], [0.65, 0.75, 0.6]], 0.035), turn(k.torus(0.45, 0.06, g, [0, 0.6, 0]), PI / 2, 0, 0), k.tube(0.42, 0.42, 0.03, l, [0, 0.58, 0]), k.ball(0.08, l, [-0.12, 0.64, 0.1]), k.ball(0.06, l, [0.14, 0.64, 0.05]), ...[-0.3, 0.3].map((x) => k.ball(0.1, w, [x, 0.06, 0.24])), k.cookie([[0, 0.16], [0.05, 0.05], [0.16, 0], [0.05, -0.05], [0, -0.16], [-0.05, -0.05], [-0.16, 0], [-0.05, 0.05]], 0.03, g, [0, 0.32, 0.5], 0.01)]; },
};
const chests = Object.entries(CHEST).map(([id, build]) => sheet({
  name: `truhe-${id}`, scale: 27, canvas: [44, 46], pitch: 22, centerY: 0.5, clips: { zu: { frames: 1, fps: 1 }, auf: { frames: 3, fps: 14, loop: false } },
  build(k) { const lid = k.group(), g = k.group([0, 0, 0], ...build(k, lid), lid); return { root: g, pose: ({ clip, frame }) => { lid.rotation.x = clip === 'auf' ? [-0.7, -1.25, -0.8][frame] : 0; } }; },
}));

/** What covers the cells of the board. */
const cover = [
  ...[1, 2].map((n) => sheet({ name: `schutt-${n}`, scale: 23, canvas: 38, pitch: 40, centerY: 0.35, build(k) { const s = ['#8a7a9e', '#9b8bae', '#b0a0c0'].map((c) => k.mat(c)), e = eyeMats(k); void e; const f = (x: number, y: number, z: number, r: number, i: number) => k.sdf((a, b, c) => S.egg(0, 0, 0, r, r * 0.8, r)(a, b, c) + 0.05 * noise(a * 7 + i, b * 7 + c * 5), s[i % 3], [[-r - 0.1, -r, -r - 0.1], [r + 0.1, r, r + 0.1]], 0.05, [x, y, z]); return { root: k.group([0, 0, 0], f(-0.27, 0.16, 0.12, 0.34, 0), f(0.28, 0.15, 0.16, 0.32, 1), f(0, 0.16, -0.24, 0.36, 2), ...(n > 1 ? [f(-0.05, 0.5, 0.02, 0.33, 1), f(0.3, 0.42, -0.2, 0.22, 2)] : []), k.ball(0.09, k.mat('#8fc06a'), [-0.4, 0.36, 0.2], [1.3, 0.6, 1])) }; } })),
  sheet({ name: 'fels', scale: 23, canvas: 38, pitch: 40, centerY: 0.4, build(k) { const m = k.mat('#6f6a94'), l = k.mat('#8a85ae'), g = k.mat('#7fb87a'); return { root: k.group([0, 0, 0], k.sdf((x, y, z) => S.box(0, 0.38, 0, 0.55, 0.42, 0.48, 0.22)(x, y, z) + 0.06 * noise(x * 5, y * 5 + z * 3), (x, y) => (y > 0.68 && x < 0.25 ? g : sin(x * 7 + y * 6) > 0.6 ? l : m), [[-0.7, -0.1, -0.65], [0.7, 0.95, 0.65]], 0.045)) }; } }),
  sheet({ name: 'netz', scale: 23, canvas: 38, pitch: 0, centerY: 0.5, outline: 'none', build(k) { const m = k.mat('#ffffff', { ...flat, weight: 5 }), out: O[] = [], c: V = [-0.62, 1.12, 0.3]; for (let i = 0; i < 6; i++) { const q = -i * PI / 10; out.push(rope(k, [c, [c[0] + cos(q) * 1.45, c[1] + sin(q) * 1.45, 0.3]], 0.016, m, 6)); } for (const r of [0.42, 0.78, 1.14]) out.push(rope(k, Array.from({ length: 6 }, (_, i): V => { const q = -i * PI / 10; return [c[0] + cos(q) * r, c[1] + sin(q) * r, 0.3]; }), 0.016, m, 30)); return { root: k.group([0, 0, 0], ...out) }; } }),
];

/** Signs for buttons and numbers. */
const SIGN: Record<string, (k: Kit) => O[]> = {
  herz: (k) => [k.cookie(Array.from({ length: 36 }, (_, i): [number, number] => { const t = (i / 36) * PI * 2; return [sin(t) ** 3 * 0.5, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 0.032]; }), 0.16, k.mat('#f0607a'), [0, 0.5, 0], 0.05)],
  stern: (k) => [k.cookie(star(5, 0.55, 0.28), 0.16, k.mat('#ffcf4a'), [0, 0.46, 0], 0.05)],
  sternleer: (k) => [k.cookie(star(5, 0.55, 0.28), 0.16, k.mat('#a89aa8'), [0, 0.46, 0], 0.05)],
  schloss: (k) => [rbox(k, 0.74, 0.56, 0.3, k.mat('#ffcf6a')), k.geo(new THREE.TorusGeometry(0.24, 0.075, 8, 24, PI), k.mat('#a9b4cc'), [0, 0.58, 0]), k.ball(0.1, k.mat('#6a4a5a', flat), [0, 0.32, 0.16]), k.box(0.07, 0.2, 0.03, k.mat('#6a4a5a', flat), [0, 0.2, 0.16])],
  sack: (k) => [k.sdf(S.melt(0.12, S.egg(0, 0.36, 0, 0.46, 0.37, 0.4), S.limb([0, 0.68, 0], [0, 0.88, 0], 0.11, 0.22)), k.mat('#8fa8ec'), [[-0.6, -0.05, -0.5], [0.6, 1.15, 0.5]], 0.035), turn(k.torus(0.15, 0.05, k.mat('#ffcf6a', { weight: 1.6 }), [0, 0.72, 0]), PI / 2, 0, 0), k.cookie(star(5, 0.17, 0.08), 0.04, k.mat('#fff1da', { weight: 1.6 }), [0, 0.36, 0.4], 0.01)],
  haus: (k) => [k.sdf((x, y, z) => max(S.egg(0, 0.1, 0, 0.62, 0.8, 0.4)(x, y, z), -y), k.mat('#8a78b0'), [[-0.75, -0.1, -0.5], [0.75, 1.05, 0.5]], 0.035), k.sdf((x, y, z) => max(S.egg(0, 0.1, 0.35, 0.36, 0.5, 0.12)(x, y, z), -y), k.mat('#ffd98a', { glow: 0.5 }), [[-0.5, -0.1, 0.1], [0.5, 0.75, 0.6]], 0.03), k.ball(0.14, k.mat('#8fd06a'), [-0.4, 0.62, 0.15], [1.2, 0.7, 1]), k.ball(0.14, k.mat('#8fd06a'), [0.3, 0.76, 0.12], [1.3, 0.6, 1])],
  buch: (k) => THINGS.buch![4](k),
  raetsel: (k) => { const m = k.mat('#8a6ae0'), d = k.mat('#ffcf6a'); return [k.sdf(S.melt(0.03, S.box(0, 0.42, 0, 0.36, 0.36, 0.12, 0.05), S.ball(0.44, 0.44, 0, 0.14), S.ball(0, 0.88, 0, 0.14)), (x, y) => (hypot(x + 0.02, y - 0.4) < 0.13 ? d : m), [[-0.6, -0.05, -0.25], [0.7, 1.1, 0.25]], 0.03)]; },
  korb: (k) => { const w = k.mat('#e0b068'), w2 = k.mat('#c08a4c'), g = k.mat('#ffcf4a'); return [k.lathe([[0, 0], [0.4, 0], [0.54, 0.45], [0.46, 0.45], [0, 0.3]], (x, y, z) => ((floor(y * 9) + floor(atan2(z, x) * 5)) & 1 ? w : w2), [0, 0, 0], 60), k.ball(0.4, g, [0, 0.42, 0], [1, 0.45, 1]), k.geo(new THREE.TorusGeometry(0.44, 0.05, 8, 26, PI), w2, [0, 0.45, 0])]; },
  hoch: (k) => [k.cookie([[0, 0.55], [0.5, 0], [0.2, 0], [0.2, -0.45], [-0.2, -0.45], [-0.2, 0], [-0.5, 0]], 0.16, k.mat('#7fd06a'), [0, 0.5, 0], 0.05)],
  zurueck: (k) => [k.geo(new THREE.TorusGeometry(0.32, 0.1, 10, 28, 4.4), k.mat('#6fb8e0'), [0, 0.45, 0]), turn(k.cookie([[-0.28, 0], [0.28, 0], [0, 0.36]], 0.14, k.mat('#6fb8e0'), [0.32, 0.4, 0], 0.03), 0, 0, 0.15)],
  pokal: (k) => { const g = k.mat('#ffcf4a'), r = k.mat('#f0607a', { weight: 1.6 }); return [k.lathe([[0, 0], [0.32, 0], [0.32, 0.1], [0.09, 0.2], [0.09, 0.32], [0.34, 0.5], [0.4, 0.92], [0.33, 0.92], [0, 0.6]], g, [0, 0, 0], 34), ...[-1, 1].map((s) => turn(k.torus(0.16, 0.05, g, [0.42 * s, 0.68, 0]), 0, 0, 0)), k.cookie(star(5, 0.15, 0.07), 0.04, r, [0, 0.68, 0.36], 0.01)]; },
  hut: (k) => { const b = k.mat('#40385e'), r = k.mat('#f0a93c', { weight: 1.6 }); return [k.tube(0.56, 0.56, 0.08, b), k.tube(0.34, 0.4, 0.62, (_x, y) => (y < 0.18 ? r : b), [0, 0.07, 0])]; },
  kreuz: (k) => { const m = k.mat('#f0607a'); return [turn(k.group([0, 0.46, 0], k.box(0.22, 1, 0.2, m), k.box(1, 0.22, 0.2, m)), 0, 0, PI / 4)]; },
  haken: (k) => [k.sdf(S.melt(0.03, S.limb([-0.38, 0.42, 0], [-0.1, 0.14, 0], 0.12), S.limb([-0.1, 0.14, 0], [0.42, 0.78, 0], 0.12)), k.mat('#7fd06a'), [[-0.6, -0.1, -0.2], [0.6, 1, 0.2]], 0.03)],
  hand: (k) => { const m = k.mat('#ffe3c8'), c = k.mat('#7a8fe0'); return [k.sdf(S.melt(0.06, S.egg(0, 0.4, 0, 0.27, 0.27, 0.16), S.limb([-0.12, 0.5, 0], [-0.14, 1, 0], 0.1, 0.09), S.limb([0.05, 0.5, 0.04], [0.06, 0.68, 0.06], 0.1, 0.1), S.limb([0.2, 0.48, 0.02], [0.22, 0.6, 0.05], 0.1, 0.09), S.limb([-0.2, 0.36, 0], [-0.4, 0.52, 0.02], 0.09, 0.08)), m, [[-0.6, 0, -0.3], [0.5, 1.2, 0.3]], 0.03), k.tube(0.2, 0.2, 0.16, c, [0, 0, 0], 20)]; },
  tausch: (k) => { const m = k.mat('#ffb35c'), n = k.mat('#6fb8e0'), a = (q: Mat, y: number, s: number) => k.group([0, y, 0], turn(k.box(0.5, 0.13, 0.13, q, [-0.1 * s, 0, 0]), 0, 0, 0), k.cookie([[0, 0.24], [0.32 * s, 0], [0, -0.24]], 0.12, q, [0.16 * s, 0, 0], 0.02)); return [a(m, 0.68, 1), a(n, 0.28, -1)]; },
  lupe: (k) => [turn(k.group([0, 0.5, 0], k.geo(new THREE.TorusGeometry(0.3, 0.08, 10, 28), k.mat('#ffcf6a'), [0, 0.12, 0]), k.sdf(S.egg(0, 0.12, 0, 0.27, 0.27, 0.04), k.mat('#c9ecf7'), [[-0.35, -0.25, -0.1], [0.35, 0.5, 0.1]], 0.03), k.tube(0.08, 0.07, 0.42, k.mat('#a8603c'), [0, -0.62, 0], 12)), 0, 0, 0.7)],
};
const signs = Object.entries(SIGN).map(([id, build]) => sheet({ name: `z-${id}`, scale: 15.5, canvas: 26, pitch: 10, centerY: 0.48, build: (k) => ({ root: k.group([0, 0, 0], ...build(k)) }) }));

export default [...rooms, gate, ...pile, ...chests, ...cover, ...signs];
