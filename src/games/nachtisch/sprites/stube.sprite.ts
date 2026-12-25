import { S, sheet, type Kit, type SheetDef } from '@sprites';
import { PI, cos, limb, sin, soft } from './parts';

/** What mice and spiders furnish with: buttons, spools, matchboxes, thimbles. */
const PITCH = 44, SCALE = 10, V = 1.6 / Math.sin((PITCH * PI) / 180);
type Built = { root: ReturnType<Kit['group']>; pose?: (p: any) => void };
const piece = (name: string, w: number, make: (k: Kit) => Built, more: Partial<SheetDef> = {}): SheetDef => sheet({ name: `${name}-${w}-1`, scale: SCALE, canvas: [w * 16 + 24, 64], pitch: PITCH, centerY: 0.2, contrast: 0.9, build: (k) => { const b = make(k); return { ...b, root: k.group([0, 0, 0], k.group([0, 0, -V / 2 + 0.05], b.root)) }; }, ...more });
const candle = (k: Kit, x: number, y: number, z: number) => k.group([x, y, z], k.tube(0.1, 0.12, 0.3, k.mat('#fff4e0')), k.ball(0.1, k.mat('#ffd35c', { glow: 1, weight: 2 }), [0, 0.42, 0], [0.8, 1.4, 0.8]));
const six = ['#e8c88a', '#ffffff', '#bfe4f5', '#ff8fb0', '#ffb93a', '#cfd8ff'];

export default [
  // A coat button on a spool of thread.
  piece('tisch', 1, (k) => {
    const wood = k.mat('#e8b87a'), yarn = k.mat('#ef6f7a'), yarn2 = k.mat('#c94a60'), top = k.mat('#fff0d8'), rim = k.mat('#8fd0c0'), hole = k.mat('#7a5a50', { weight: 2 });
    return { root: k.group([0, 0, 0], k.tube(0.6, 0.6, 0.14, wood), ...[0, 1, 2, 3].map((i) => k.tube(0.4, 0.4, 0.16, i % 2 ? yarn : yarn2, [0, 0.14 + i * 0.16, 0])), k.tube(0.8, 0.8, 0.1, rim, [0, 0.78, 0]), k.tube(0.64, 0.64, 0.05, top, [0, 0.88, 0]), ...[[-0.14, -0.05], [0.14, -0.05], [-0.14, 0.24], [0.14, 0.24]].map(([x, z]) => k.tube(0.075, 0.075, 0.03, hole, [x, 0.93, z])), candle(k, 0.02, 0.92, -0.36)) };
  }),
  // The counter is a matchbox.
  piece('theke', 2, (k) => {
    const box = k.mat('#e0564f'), paper = k.mat('#fff0d0'), side = k.mat('#8a4a4a'), star = k.mat('#ffcf5a'), glass = k.mat('#d5f0f5'), cake = k.mat('#ff9fb8');
    return { root: k.group([0, 0, 0], soft(k, 3.1, 0.85, 1.5, (x, y, z) => (z > 0.7 ? (Math.abs(y) < 0.27 && Math.abs(x) < 1.1 ? (Math.hypot(x, y) < 0.2 ? star : paper) : box) : y > 0.36 ? paper : side), [0, 0, 0], 0.04), k.tube(0.3, 0.34, 0.06, glass, [-0.8, 0.85, 0]), k.ball(0.26, cake, [-0.8, 1.0, 0], [1, 0.8, 1]), k.ball(0.09, k.mat('#e8405a', { weight: 2 }), [-0.8, 1.24, 0]), k.tube(0.18, 0.14, 0.3, k.mat('#7fb8ef'), [0.35, 0.85, 0.1]), k.tube(0.18, 0.14, 0.3, k.mat('#ffd76a'), [0.8, 0.85, -0.1])) };
  }),
  // The shelf for the six ingredients.
  piece('regal', 2, (k) => {
    const wood = k.mat('#a5683f'), dark = k.mat('#6b4030'), g = k.group([0, 0, 0], soft(k, 3.1, 2.1, 0.7, (_x, _y, z) => (z > 0.3 ? dark : wood), [0, 0, -0.3], 0.05));
    for (const y of [0.1, 0.72, 1.34, 1.98]) g.add(soft(k, 3.15, 0.12, 0.85, wood, [0, y, -0.15], 0.03));
    for (const x of [-1.5, 1.5]) g.add(soft(k, 0.14, 2.1, 0.85, wood, [x, 0, -0.15], 0.03));
    for (let i = 0; i < 12; i++) g.add(k.tube(0.16, 0.18, 0.3, k.mat(six[(i * 5 + (i > 5 ? 1 : 0)) % 6]), [-1.15 + (i % 4) * 0.77, 0.22 + Math.floor(i / 4) * 0.62, 0.05]), k.tube(0.12, 0.12, 0.08, k.mat('#c98f5a'), [-1.15 + (i % 4) * 0.77, 0.52 + Math.floor(i / 4) * 0.62, 0.05]));
    return { root: g };
  }),
  // A thimble over a tea light: the kitchen.
  piece('ofen', 1, (k) => {
    const tin = k.mat('#a5b0c8'), light = k.mat('#c9d3e5'), soup = k.mat('#ff9f5a'), fire = k.mat('#ffb93a', { glow: 1, flat: true }), brick = k.mat('#b8604a'), steam = k.mat('#fff4e8', { flat: true, soft: true, glow: 0.3 });
    const pot = k.group([0, 0.55, 0], k.tube(0.62, 0.5, 0.75, (x, y, z) => ((Math.floor(Math.atan2(z, x) * 5 + 40) + Math.floor(y * 9 + 40)) % 2 ? tin : light)), k.tube(0.54, 0.54, 0.05, soup, [0, 0.74, 0]), limb(k, k.mat('#8a5a40'), [0.1, 0.7, 0], [0.45, 1.35, -0.1], 0.06)), puffs = [0, 1, 2].map(() => k.ball(0.17, steam)), f = k.ball(0.2, fire, [0, 0.3, 0.5], [1, 1.3, 0.6]);
    return { root: k.group([0, 0, 0], soft(k, 1.35, 0.55, 1.2, brick, [0, 0, 0], 0.1), f, pot, ...puffs), pose: ({ t, a }: any) => { f.scale.set(0.2, 0.24 + sin(a * 2) * 0.05, 0.12); puffs.forEach((p, i) => { const u = (t + i / 3) % 1; p.position.set(sin(u * 5 + i) * 0.15 - 0.1, 1.4 + u * 0.9, 0); p.scale.setScalar(0.17 * sin(u * PI) + 0.01); }); } };
  }, { clips: { idle: { frames: 6, fps: 6 } } }),
  // The great dessert itself, taller than any guest.
  sheet({
    name: 'nachtisch', scale: 12, canvas: [72, 80], pitch: 30, centerY: 1.7, clips: { idle: { frames: 6, fps: 7 } },
    build(k) {
      const sponge = k.mat('#f0b56a'), cream = k.mat('#fff6ea'), pink = k.mat('#ff9fbd'), honey = k.mat('#ffb93a'), berry = k.mat('#ef4a62', { weight: 2 }), plate = k.mat('#8fb5ef'), moon = k.mat('#fff0a8', { glow: 1, weight: 1.6 }), g = k.group([0, 0, 0], k.tube(2.2, 2.0, 0.14, plate));
      [[1.75, 0.95, 0.14], [1.25, 0.85, 1.15], [0.78, 0.7, 2.05]].forEach(([r, h, y], i) => {
        const drip = [pink, honey, cream][i];
        g.add(k.tube(r, r, h, (_x, v) => (Math.abs(v) < 0.09 ? cream : sponge), [0, y, 0]), k.sdf((x, v, z) => { const q = Math.atan2(z, x), d = Math.hypot(x, z) - r - 0.06; return Math.max(d, v - 0.14, -v - 0.2 - 0.17 * sin(q * (7 - i)) - 0.06 * cos(q * 5)); }, drip, [[-r - 0.2, -0.5, -r - 0.2], [r + 0.2, 0.25, r + 0.2]], 0.07, [0, y + h, 0]));
        const n = 9 - i * 2; for (let j = 0; j < n; j++) { const a = (j / n) * PI * 2 + i, q = r - 0.16; g.add(k.ball(0.17, cream, [cos(a) * q, y + h + 0.2, sin(a) * q]), k.ball(0.1, berry, [cos(a) * q, y + h + 0.38, sin(a) * q])); }
      });
      const top = k.cookie(Array.from({ length: 26 }, (_, i) => { const u = i < 14 ? -2.2 + (i / 13) * 4.4 : 2.2 - ((i - 13) / 13) * 4.4; return (i < 14 ? [-cos(u) * 0.62, sin(u) * 0.62] : [-cos(u) * 0.46 + 0.24, sin(u) * 0.5]) as [number, number]; }), 0.16, moon, [0, 3.55, 0]); g.add(top);
      const fl = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2 + 0.3, c = candle(k, cos(a) * 1.5, 1.1, sin(a) * 1.5); g.add(c); return c; });
      return { root: g, pose: ({ a }: any) => { top.rotation.y = sin(a) * 0.35; top.position.y = 3.55 + sin(a) * 0.05; fl.forEach((c, i) => { c.children[1].scale.y = 0.14 + sin(a * 2 + i * 2) * 0.03; }); } };
    },
  }),
] as SheetDef[];
