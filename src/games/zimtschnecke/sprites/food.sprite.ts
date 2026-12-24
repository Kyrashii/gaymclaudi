import { S, THREE, sheet, star, type Kit, type SheetDef } from '@sprites';
import type { DishId, ToppingId } from '../sim/data';
import { DECOS, FORMS, GLAZES, type DecoId, type FormId, type GlazeId } from '../sim/haus';
import type { V3 } from './parts';

const { sin, cos, PI, abs } = Math;
type Build = (k: Kit) => THREE.Object3D[];

const plate = (k: Kit, color = '#fbf4ea') => k.lathe([[0, 0], [0.34, 0], [0.62, 0.09], [0.6, 0.12], [0.32, 0.05], [0, 0.05]], k.mat(color), [0, 0, 0], 40);
const cup = (k: Kit, color: string, drink: string, o: { h?: number; r?: number; glow?: number } = {}) => {
  const h = o.h ?? 0.62, r = o.r ?? 0.38, m = k.mat(color), handle = k.torus(0.17, 0.055, m, [r + 0.08, h * 0.5, 0]);
  return [k.lathe([[0, 0], [r * 0.72, 0], [r * 0.95, h * 0.3], [r, h], [r - 0.06, h], [r - 0.08, h - 0.07], [0, h - 0.07]], m, [0, 0, 0], 36), k.tube(r - 0.07, r - 0.07, 0.02, k.mat(drink, { soft: true, glow: o.glow ?? 0 }), [0, h - 0.06, 0]), handle];
};
const tall = (k: Kit, rim: string, drink: string, foam: string | null, glow = 0) => {
  const edge = k.mat(rim), d = k.mat(drink, { glow });
  const out: THREE.Object3D[] = [k.lathe([[0, 0], [0.26, 0], [0.36, 0.86], [0.3, 0.86], [0.29, 0.8], [0, 0.8]], (_x, y) => (y > 0.76 || y < 0.07 ? edge : d), [0, 0, 0], 32)];
  if (foam) out.push(k.ball(0.29, k.mat(foam), [0, 0.8, 0], [1, 0.45, 1]));
  return out;
};
const straw = (k: Kit, color: string, y = 0.7) => { const s = k.tube(0.035, 0.035, 0.6, k.mat(color, { weight: 2, flat: true }), [0.08, y, 0], 8); s.rotation.z = -0.3; return s; };
const swirl = (k: Kit, r: number, h: number, dough: string, line: string) => {
  const a = k.mat(dough), b = k.mat(line, { weight: 1.5 });
  return k.sdf((x, y, z) => { const d = Math.hypot(x, z), q = Math.atan2(z, x) / (PI * 2), ring = abs((((d / r) * 1.9 - q) % 1 + 1) % 1 - 0.5); return Math.max(d - r, abs(y - h / 2) - h / 2 + Math.max(0, d - r + 0.12) - (ring > 0.12 ? 0.03 : -0.02)); }, (x, y, z) => { const d = Math.hypot(x, z), q = Math.atan2(z, x) / (PI * 2), ring = abs((((d / r) * 1.9 - q) % 1 + 1) % 1 - 0.5); return y > h * 0.7 && ring < 0.17 ? b : a; }, [[-r - 0.1, -0.1, -r - 0.1], [r + 0.1, h + 0.15, r + 0.1]], 0.025);
};
const waffle = (k: Kit, points: [number, number][], tone: string, dark: string) => {
  const a = k.mat(tone), b = k.mat(dark, { weight: 1.3 }), pts = points.map(([x, y]) => [x, y] as [number, number]);
  // A distance field keeps the grid crisp: the flat top of an extrusion has too few triangles to paint.
  const inside = (x: number, y: number) => { let on = false, d = 9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on; d = Math.min(d, Math.hypot(x - ax, y - ay)); } return on ? -d : d; };
  const c = k.sdf((x, y, z) => Math.max(inside(x, y), abs(z) - 0.09), (x, y, z) => (z > 0.05 && (abs(((x * 3.4 + 100.5) % 1) - 0.5) < 0.17 || abs(((y * 3.4 + 100.2) % 1) - 0.5) < 0.17) ? b : a), [[-0.7, -0.75, -0.2], [0.7, 0.6, 0.2]], 0.03, [0, 0.24, 0]);
  c.rotation.x = -PI / 2 + 0.4; return c;
};
const heart = (s = 1): [number, number][] => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * PI * 2; return [sin(t) ** 3 * 0.52 * s, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 0.033 * s]; });
const circle = (r: number, sx = 1): [number, number][] => Array.from({ length: 36 }, (_, i) => [cos((i / 36) * PI * 2) * r * sx, sin((i / 36) * PI * 2) * r]);
const berry = (k: Kit, at: V3, color = '#d8385e', r = 0.1) => k.ball(r, k.mat(color, { weight: 1.6 }), at);

/** Models about one unit wide, standing on y = 0. */
export const FOOD: Record<Exclude<DishId, 'haus'>, { build: Build }> = {
  kaffee: { build: (k) => [plate(k), ...cup(k, '#7fb7a6', '#6b3f2c').map((m) => { m.position.y += 0.06; return m; })] },
  kakao: { build: (k) => [...cup(k, '#e5735f', '#8a4f35', { h: 0.66, r: 0.42 })] },
  tee: { build: (k) => [plate(k, '#f7d9e4'), ...cup(k, '#fff6f2', '#e6a33c', { h: 0.44, r: 0.42 }), k.cookie(star(5, 0.13, 0.07), 0.02, k.mat('#f28bb0', { weight: 2 }), [0, 0.42, 0.06])] },
  limo: { build: (k) => [...tall(k, '#e6fbff', '#ffd84f', null), straw(k, '#f0607a'), k.ball(0.16, k.mat('#ffef9a'), [-0.3, 0.84, 0.1], [1, 1, 0.35])] },
  lampion: { build: (k) => [...tall(k, '#d8583f', '#f39a3c', '#fff0d2', 0.35)] },
  punsch: { build: (k) => [...cup(k, '#5a7fb8', '#b4273f', { h: 0.7, r: 0.4 }), k.ball(0.17, k.mat('#ff9f3a'), [0.05, 0.64, 0.12], [1, 0.4, 1])] },
  mondmilch: { build: (k) => [...tall(k, '#8d86e8', '#dfe2ff', '#ffffff', 0.4), k.cookie(circle(0.14), 0.03, k.mat('#ffe27a', { weight: 3, glow: 0.6 }), [0, 0.45, 0.36])] },

  schnecke: { build: (k) => [plate(k), (() => { const g = k.group([0, 0.12, 0], swirl(k, 0.48, 0.34, '#efb76e', '#9c4a28')); g.rotation.x = 0.42; return g; })()] },
  keks: { build: (k) => { const c = k.mat('#d99a55'), chip = k.mat('#5b3228', { weight: 2 }), g = k.group([0, 0.06, 0], k.lathe([[0, 0], [0.46, 0.01], [0.52, 0.08], [0.44, 0.17], [0, 0.2]], c)); for (const [x, z] of [[0, 0.1], [0.26, 0.18], [-0.27, 0.12], [0.12, -0.24], [-0.18, -0.2], [0.05, 0.34]]) g.add(k.ball(0.075, chip, [x, 0.18, z], [1, 0.6, 1])); return [plate(k), g]; } },
  apfel: { build: (k) => { const crust = k.mat('#e0a052'), fill = k.mat('#f3cf6d'), g = k.group([0, 0.06, 0.1]); const s = new THREE.Shape(); s.moveTo(0, 0.42); s.lineTo(-0.46, -0.38); s.quadraticCurveTo(0, -0.6, 0.46, -0.38); s.lineTo(0, 0.42); const e = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); e.rotateX(-PI / 2); const m = k.geo(e, (x, y, z) => (y > 0.27 ? (abs(((x + z) * 4 + 50) % 1 - 0.5) < 0.2 || z > 0.34 ? crust : fill) : y < 0.09 ? crust : fill)); m.rotation.y = 2.5; g.add(m); return [plate(k), g]; } },
  muschel: { build: (k) => { const a = k.mat('#f0bd74'), b = k.mat('#c98142'); const one = (x: number, z: number, r: number) => { const g = k.group([x, 0.1, z], k.sdf(S.egg(0, 0, 0, 0.3, 0.17, 0.36), (px, py, pz) => (py > 0.03 && sin(Math.atan2(px, pz + 0.42) * 17) > 0.35 ? b : a), [[-0.4, -0.25, -0.45], [0.4, 0.3, 0.45]], 0.03)); g.rotation.y = r; return g; }; return [plate(k, '#d5eef2'), one(-0.24, 0.02, 0.4), one(0.26, 0.04, -0.4), k.group([0, 0.16, 0], one(0, -0.1, 0))]; } },
  lebkuchen: { build: (k) => { const w = k.mat('#a9643a'), snow = k.mat('#fff7ee', { weight: 1.6 }), roof = k.mat('#8a4c30'), red = k.mat('#e4485a', { weight: 2 }); const r = [-1, 1].map((s) => { const m = k.box(0.5, 0.08, 0.62, (_x, y, z) => (abs(z) > 0.26 || y > 0.03 ? snow : roof), [0.19 * s, 0.62, 0]); m.rotation.z = -s * 0.78; return m; }); return [plate(k), k.box(0.56, 0.42, 0.46, w, [0, 0.27, 0]), k.box(0.36, 0.2, 0.44, w, [0, 0.52, 0]), ...r, k.box(0.14, 0.24, 0.03, snow, [0, 0.2, 0.25]), berry(k, [-0.2, 0.34, 0.25], '#7bd08a', 0.06), berry(k, [0.2, 0.34, 0.25], '#ffd35e', 0.06), k.ball(0.07, red, [0, 0.84, 0.2])]; } },
  schnuppe: { build: (k) => { const c = k.mat('#6a62c9', { glow: 0.12 }), cream = k.mat('#e9e4ff'), st = k.mat('#ffe27a', { weight: 3, glow: 0.5 }), g = [plate(k, '#e8e4fb'), k.lathe([[0, 0.05], [0.46, 0.05], [0.47, 0.5], [0.4, 0.55], [0, 0.55]], (_x, y) => (y > 0.24 && y < 0.32 ? cream : c))] as THREE.Object3D[]; for (let i = 0; i < 8; i++) g.push(k.ball(0.09, cream, [cos(i * PI / 4) * 0.36, 0.57, sin(i * PI / 4) * 0.36])); g.push(k.cookie(star(5, 0.1, 0.05), 0.03, st, [-0.16, 0.2, 0.45]), k.cookie(star(5, 0.08, 0.04), 0.03, st, [0.2, 0.4, 0.43])); return g; } },

  waffel: { build: (k) => { const w = waffle(k, heart(1), '#f2bd66', '#c67f38'); w.rotation.z = 0; return [plate(k), w]; } },
  pfann: { build: (k) => { const a = k.mat('#f4cf8a'), b = k.mat('#c9833f'), one = (y: number, r: number, x: number) => k.lathe([[0, 0], [r - 0.03, 0], [r, 0.06], [r - 0.03, 0.12], [0, 0.12]], (_x, h) => (h > 0.09 ? b : a), [x, y, 0]); return [plate(k), one(0.06, 0.45, 0), one(0.19, 0.43, 0.02), one(0.32, 0.41, -0.02)]; } },
  fisch: { build: (k) => { const a = k.mat('#e9a957'), b = k.mat('#b26d34'), eye = k.mat('#4a2a2a', { weight: 4, flat: true }); return [plate(k, '#d9e6f5'), k.sdf(S.melt(0.1, S.egg(-0.06, 0.18, 0, 0.42, 0.16, 0.28), S.limb([0.34, 0.18, 0], [0.54, 0.18, -0.2], 0.08, 0.1), S.limb([0.34, 0.18, 0], [0.54, 0.18, 0.2], 0.08, 0.1)), (x, y, z) => (y > 0.2 && x > -0.2 && sin(x * 26 + abs(z) * 12) > 0.5 ? b : a), [[-0.6, -0.05, -0.45], [0.75, 0.45, 0.45]], 0.03), k.ball(0.055, eye, [-0.32, 0.29, 0.06])]; } },
  crepe: { build: (k) => { const a = k.mat('#f6d798'), b = k.mat('#d79a52'), g = k.cookie([[0, -0.42], [0.5, 0.18], [0.36, 0.36], [0, 0.42], [-0.36, 0.36], [-0.5, 0.18]], 0.16, (x, y) => (sin(x * 15 + y * 5) * sin(y * 14) > 0.5 ? b : a), [0, 0.18, 0], 0.05); g.rotation.x = -PI / 2; g.rotation.z = PI; return [plate(k), g, berry(k, [-0.12, 0.3, 0.12]), berry(k, [0.1, 0.31, 0.02], '#6a4bb0'), berry(k, [0.02, 0.3, 0.22])]; } },
  schmarrn: { build: (k) => { const a = k.mat('#f5cc7c'), b = k.mat('#cf8a42'), out: THREE.Object3D[] = [plate(k)]; for (let i = 0; i < 13; i++) { const q = i * 2.4, r = 0.09 * Math.sqrt(i) * 1.25, m = k.box(0.21, 0.13, 0.19, (_x, y) => (y > 0.04 ? b : a), [cos(q) * r, 0.14 + (i < 5 ? 0.13 : 0), sin(q) * r]); m.rotation.set(sin(i) * 0.4, q, cos(i) * 0.4); out.push(m); } return out; } },
  mondkuchen: { build: (k) => { const a = k.mat('#f7e9b4', { glow: 0.15 }), b = k.mat('#d9bd76'); const hole = (x: number, z: number) => Math.hypot(x - 0.14, z - 0.12) < 0.11 || Math.hypot(x + 0.18, z + 0.02) < 0.13 || Math.hypot(x - 0.08, z + 0.24) < 0.08; const one = (y: number, r: number) => k.geo(new THREE.CylinderGeometry(r, r, 0.15, 48, 1).translate(0, y, 0), b); return [plate(k, '#b9b4f0'), one(0.14, 0.45), k.sdf((x, y, z) => Math.max(Math.hypot(x, z) - 0.43, abs(y - 0.29) - 0.08 + (hole(x, z) ? 0.03 : 0)), (x, y, z) => (y > 0.3 && hole(x, z) ? b : a), [[-0.55, 0.15, -0.55], [0.55, 0.45, 0.55]], 0.03)]; } },

  pudding: { build: (k) => { const y0 = k.mat('#f8dc8c'), c = k.mat('#a85a2c'); return [plate(k), k.lathe([[0, 0.05], [0.42, 0.05], [0.4, 0.12], [0.31, 0.48], [0.25, 0.54], [0, 0.54]], (x, y, z) => (y > 0.42 + sin(Math.atan2(z, x) * 5) * 0.05 ? c : y0))]; } },
  shake: { build: (k) => [...tall(k, '#ffe9f2', '#ee7fa8', '#ffd7e6'), straw(k, '#7bc7e8', 0.72)] },
  eis: { build: (k) => { const g = k.mat('#a8def0'); return [k.lathe([[0, 0], [0.26, 0], [0.24, 0.05], [0.07, 0.1], [0.07, 0.2], [0.42, 0.42], [0.44, 0.5], [0.36, 0.5], [0, 0.4]], g), k.ball(0.23, k.mat('#ffb0c4'), [-0.19, 0.56, 0.06]), k.ball(0.23, k.mat('#fff2cf'), [0.2, 0.56, 0.06]), k.ball(0.23, k.mat('#a06a4a'), [0, 0.72, -0.05])]; } },
  mochi: { build: (k) => { const one = (x: number, z: number, c: string) => k.ball(0.24, k.mat(c), [x, 0.2, z], [1, 0.78, 1]); return [plate(k, '#4a4468'), one(-0.23, -0.02, '#ffc3d6'), one(0.24, -0.02, '#d4ecb4'), one(0, 0.2, '#fff6ea')]; } },
  schneeeis: { build: (k) => { const ice = k.mat('#eaf7ff'), blue = k.mat('#7ec4f2'); return [k.lathe([[0, 0], [0.28, 0], [0.44, 0.3], [0.38, 0.3], [0, 0.24]], k.mat('#5a7fb8')), k.sdf(S.melt(0.14, S.egg(0, 0.34, 0, 0.38, 0.26, 0.38), S.ball(0, 0.62, 0, 0.2)), (x, y, z) => (y > 0.5 + sin(Math.atan2(z, x) * 4) * 0.09 ? blue : ice), [[-0.5, 0.1, -0.5], [0.5, 0.95, 0.5]], 0.035)]; } },
  galaxie: { build: (k) => { const a = k.mat('#5d4fc4', { glow: 0.3 }), b = k.mat('#c46ad9', { glow: 0.4 }), st = k.mat('#fff3b0', { weight: 3, glow: 0.7, flat: true }); return [plate(k, '#dcd8ff'), k.sdf(S.melt(0.12, S.box(0, 0.28, 0, 0.36, 0.22, 0.36, 0.14), S.ball(0, 0.4, 0, 0.2)), (x, y, z) => (sin(Math.atan2(z, x) * 2 + Math.hypot(x, z) * 14 + y * 7) > 0.35 ? b : a), [[-0.5, 0, -0.5], [0.5, 0.7, 0.5]], 0.03), k.ball(0.045, st, [-0.15, 0.3, 0.38]), k.ball(0.045, st, [0.17, 0.42, 0.34]), k.ball(0.04, st, [0.05, 0.56, 0.12])]; } },

  // A tulip for a glass, with nectar inside.
  nektar: { build: (k) => { const a = k.mat('#ff9dbd'), b = k.mat('#ffc6d8'), g = k.mat('#7cc46a'); return [k.lathe([[0, 0], [0.24, 0], [0.22, 0.05], [0.05, 0.09], [0.05, 0.22], [0.24, 0.3], [0.36, 0.52], [0.34, 0.74], [0.28, 0.74], [0.27, 0.68], [0, 0.66]], (x, y, z) => (y < 0.26 ? g : y > 0.7 - 0.12 * abs(sin(Math.atan2(z, x) * 3)) ? b : a), [0, 0, 0], 40), k.tube(0.27, 0.27, 0.02, k.mat('#ffd35e', { soft: true, glow: 0.2 }), [0, 0.68, 0]), k.sdf(S.egg(0, 0, 0, 0.2, 0.05, 0.09), g, [[-0.3, -0.1, -0.2], [0.3, 0.1, 0.2]], 0.02, [0.2, 0.2, 0.04])]; } },
  kirsch: { build: (k) => { const a = k.mat('#ffb3cb'), cr = k.mat('#fff6ee'), dot = k.mat('#e8638f', { weight: 2 }); const roll = k.sdf((x, y, z) => { const d = Math.hypot(y, z), q = Math.atan2(y, z) / (PI * 2), ring = abs((((d / 0.29) * 1.6 - q) % 1 + 1) % 1 - 0.5); return Math.max(d - 0.29, abs(x) - 0.42 + (ring < 0.16 && x > 0 ? 0.03 : 0)); }, (x, y, z) => { const d = Math.hypot(y, z), q = Math.atan2(y, z) / (PI * 2), ring = abs((((d / 0.29) * 1.6 - q) % 1 + 1) % 1 - 0.5); return x > 0.36 && d < 0.27 ? (ring < 0.2 ? cr : a) : sin(x * 17) * sin(Math.atan2(y, z) * 6) > 0.62 ? dot : a; }, [[-0.5, -0.36, -0.36], [0.5, 0.36, 0.36]], 0.022, [0, 0.36, 0]); roll.rotation.y = -0.75; return [plate(k, '#e4f0d6'), roll]; } },
  blumenwaffel: { build: (k) => { const petal = Array.from({ length: 48 }, (_, i): [number, number] => { const t = (i / 48) * PI * 2, r = 0.4 + 0.13 * cos(t * 5); return [sin(t) * r, cos(t) * r]; }); return [plate(k, '#e4f0d6'), waffle(k, petal, '#f6c672', '#d07f45'), k.ball(0.13, k.mat('#ff8fb4', { weight: 1.6 }), [0, 0.33, 0.02], [1, 0.5, 1])]; } },
  regenbogen: { build: (k) => { const c = ['#8f7fe0', '#6fb8f0', '#8fdc8a', '#ffe06a', '#ffab5c', '#ff7f92'].map((x) => k.mat(x)), rim = k.mat('#f4fbff'); return [k.lathe([[0, 0], [0.25, 0], [0.23, 0.05], [0.14, 0.07], [0.29, 0.1], [0.37, 0.82], [0.37, 0.88], [0.3, 0.88], [0, 0.84]], (_x, y) => (y < 0.1 || y > 0.84 ? rim : c[Math.min(5, Math.floor((y - 0.1) / 0.125))]), [0, 0, 0], 36), k.ball(0.25, k.mat('#fff4f8'), [0, 0.9, 0], [1, 0.42, 1])]; } },
};
const dishSheet = (id: Exclude<DishId, 'haus'>, big: boolean): SheetDef => sheet({ name: `${big ? 'd' : 'm'}-${id}`, scale: big ? 19 : 11, canvas: big ? 40 : 28, pitch: 34, centerY: 0.4, build: (k) => ({ root: k.group([0, 0, 0], ...FOOD[id].build(k)) }) });

/* the house cake: a body in every glaze, and the crown as a sprite of its own */
type Mat = ReturnType<Kit['mat']>;
const FORM: Record<FormId, (k: Kit, g: Mat) => THREE.Object3D[]> = {
  torte: (k, g) => { const c = k.mat('#f6d59a'), w = k.mat('#fffaf2', { weight: 1.6 }); return [plate(k), k.lathe([[0, 0.05], [0.4, 0.05], [0.42, 0.1], [0.42, 0.4], [0.36, 0.48], [0, 0.48]], (x, y, z) => (y > 0.33 - 0.1 * abs(sin(Math.atan2(z, x) * 4)) ? g : c), [0, 0, 0], 44), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => k.ball(0.075, w, [cos(i * PI / 4) * 0.42, 0.1, sin(i * PI / 4) * 0.42]))]; },
  donut: (k, g) => { const c = k.mat('#e3a862'), dots = ['#fffaf2', '#ffd35e', '#8fd3f0', '#ff7fa6'].map((x) => k.mat(x, { weight: 2, flat: true })), d = k.group([0, 0.2, 0], k.sdf((x, y, z) => Math.hypot(Math.hypot(x, z) - 0.32, y) - 0.19, (x, y, z) => (y > -0.01 + sin(Math.atan2(z, x) * 6) * 0.045 ? g : c), [[-0.6, -0.25, -0.6], [0.6, 0.25, 0.6]], 0.03), ...Array.from({ length: 9 }, (_, i) => k.box(0.09, 0.05, 0.04, dots[i % 4], [cos(i * 0.7) * (0.3 + (i % 2) * 0.09), 0.18, sin(i * 0.7) * (0.3 + (i % 2) * 0.09)]))); d.rotation.x = 0.25; return [plate(k), d]; },
  cupcake: (k, g) => { const p = k.mat('#fff0dc'), q = k.mat('#e8a5a0'); return [k.lathe([[0, 0], [0.26, 0], [0.38, 0.34], [0, 0.34]], (x, _y, z) => (sin(Math.atan2(z, x) * 12) > 0 ? p : q), [0, 0, 0], 48), k.ball(0.4, g, [0, 0.42, 0], [1, 0.42, 1]), k.ball(0.3, g, [0.02, 0.58, 0], [1, 0.45, 1]), k.ball(0.19, g, [-0.01, 0.72, 0], [1, 0.6, 1])]; },
  eclair: (k, g) => { const c = k.mat('#e0a35a'), w = k.mat('#fffaf2'), l = k.mat('#ffffff', { weight: 1.6, soft: true }); const e = k.group([0, 0.2, 0], k.sdf(S.limb([-0.4, 0, 0], [0.4, 0, 0], 0.2, 0.2), (x, y, z) => (y > 0.07 + sin(x * 14) * 0.02 ? (abs(((x * 3.2 + z + 9) % 1) - 0.5) < 0.09 ? l : g) : abs(y) < 0.045 && z > 0 ? w : c), [[-0.7, -0.25, -0.3], [0.7, 0.25, 0.3]], 0.028)); e.rotation.y = 0.35; return [plate(k), e]; },
  herz: (k, g) => { const w = k.mat('#fffaf2', { weight: 1.5 }), h = k.cookie(heart(0.92), 0.36, (_x, _y, z) => (z > 0.02 ? g : w), [0, 0.24, 0.02], 0.05); h.rotation.x = -PI / 2; const pts = heart(0.98).filter((_, i) => i % 4 === 0); return [plate(k), h, ...pts.map(([x, y]) => k.ball(0.065, w, [x, 0.1, 0.02 - y]))]; },
  haeuschen: (k, g) => { const l = k.mat('#fff3dd', { weight: 1.4 }), d = k.mat('#8a5038'), win = k.mat('#ffe9a0', { glow: 0.5, weight: 2 }); return [plate(k), k.sdf(S.egg(0, 0.44, 0, 0.42, 0.4, 0.34), (x, y) => { const r = Math.hypot(x, y - 0.44), q = Math.atan2(y - 0.44, x) / (PI * 2); return abs(((r * 4.2 - q) % 1 + 1) % 1 - 0.5) < 0.12 ? l : g; }, [[-0.55, 0, -0.45], [0.55, 0.95, 0.45]], 0.032), k.box(0.17, 0.24, 0.06, d, [0.2, 0.18, 0.32]), k.ball(0.07, win, [-0.17, 0.36, 0.33], [1, 1, 0.4])]; },
};
const DECO: Record<DecoId, Build> = {
  kirsche: (k) => { const s = k.tube(0.018, 0.018, 0.22, k.mat('#5b8a45', { weight: 2 }), [0.02, 0.16, 0], 6); s.rotation.z = -0.35; return [k.ball(0.13, k.mat('#e02f4f'), [0, 0.09, 0]), k.ball(0.035, k.mat('#ffffff', { flat: true, weight: 3 }), [-0.05, 0.14, 0.11]), s]; },
  herzchen: (k) => [k.cookie(heart(0.42), 0.1, k.mat('#ff5f7f'), [0, 0.2, 0], 0.03)],
  stern: (k) => [k.cookie(star(5, 0.24, 0.12), 0.09, k.mat('#ffd84a', { glow: 0.4 }), [0, 0.2, 0], 0.03)],
  bluete: (k) => { const p = k.mat('#ff9dc4'), c = k.mat('#ffd35e', { weight: 2 }), l = k.mat('#7cc46a'); return [...[0, 1, 2, 3, 4].map((i) => k.ball(0.1, p, [sin(i * 1.257) * 0.13, 0.18 + cos(i * 1.257) * 0.13, 0], [1, 1, 0.6])), k.ball(0.08, c, [0, 0.18, 0.06]), k.ball(0.08, l, [-0.18, 0.02, 0.02], [1.5, 0.5, 0.7]), k.ball(0.08, l, [0.18, 0.02, 0.02], [1.5, 0.5, 0.7])]; },
  keks: (k) => { const c = k.mat('#d99a55'), d = k.mat('#5b3228', { weight: 2 }); return [k.cookie(circle(0.2), 0.09, c, [0, 0.18, 0], 0.03), ...[[-0.08, 0.24], [0.08, 0.2], [-0.02, 0.11], [0.06, 0.3]].map(([x, y]) => k.ball(0.038, d, [x, y, 0.08]))]; },
  zimta: (k) => { const s = k.mat('#ffe0b0'), b = k.mat('#d98f5a'), l = k.mat('#8a4a2c', { soft: true }), e = k.mat('#2b1d33', { flat: true, weight: 5 }); return [k.sdf(S.melt(0.05, S.limb([-0.22, 0.04, 0], [0.2, 0.05, 0], 0.045, 0.07), S.limb([0.2, 0.06, 0], [0.26, 0.26, 0], 0.07, 0.09)), s, [[-0.35, -0.06, -0.15], [0.42, 0.42, 0.15]], 0.025), k.sdf(S.egg(-0.05, 0.2, 0, 0.18, 0.17, 0.11), (x, y) => { const r = Math.hypot(x + 0.05, y - 0.2), q = Math.atan2(y - 0.2, x + 0.05) / (PI * 2); return abs(((r * 8 - q) % 1 + 1) % 1 - 0.5) < 0.17 ? l : b; }, [[-0.3, 0, -0.15], [0.2, 0.42, 0.15]], 0.02), k.ball(0.03, e, [0.3, 0.28, 0.08]), k.ball(0.035, s, [0.22, 0.4, 0]), k.ball(0.035, s, [0.32, 0.39, 0])]; },
  falter: (k) => { const a = k.mat('#8fc4ff'), b = k.mat('#c9a0ff'), d = k.mat('#4a3245', { weight: 2 }), g = k.group([0, 0.18, 0]); for (const s of [-1, 1]) g.add(k.ball(0.15, a, [0.14 * s, 0.07, 0], [1, 0.95, 0.3]), k.ball(0.1, b, [0.12 * s, -0.09, 0], [1, 0.9, 0.3])); g.add(k.box(0.045, 0.28, 0.06, d, [0, 0, 0.03])); g.rotation.z = -0.18; return [g]; },
  krone: (k) => { const g = k.mat('#ffc93d', { glow: 0.25 }), r = k.mat('#e2506a', { weight: 2 }), out: THREE.Object3D[] = [k.tube(0.2, 0.22, 0.13, g, [0, 0.0, 0], 24)]; for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * 0.4, x = cos(a) * 0.2, z = sin(a) * 0.2; out.push(k.tube(0.075, 0.01, 0.18, g, [x, 0.1, z], 8), k.ball(0.04, i % 2 ? k.mat('#8fd3f0', { weight: 2 }) : r, [x, 0.29, z])); } out.push(k.ball(0.04, r, [0, 0.07, 0.22])); return out; },
};
const glazeMat = (k: Kit, id: GlazeId) => k.mat(GLAZES[id].color, { glow: id === 'gold' ? 0.3 : id === 'nacht' ? 0.18 : 0 });
const houseSheets = (big: boolean): SheetDef[] => [
  ...(Object.keys(FORMS) as FormId[]).flatMap((f) => (Object.keys(GLAZES) as GlazeId[]).map((g) => sheet({ name: `${big ? 'd' : 'm'}h-${f}-${g}`, scale: big ? 19 : 11, canvas: big ? 40 : 28, pitch: 34, centerY: 0.4, build: (k) => ({ root: k.group([0, 0, 0], ...FORM[f](k, glazeMat(k, g)), ...(g === 'nacht' && f !== 'donut' ? [k.ball(0.03, k.mat('#fff3b0', { flat: true, weight: 4 }), [-0.16, FORMS[f].top * 0.72, 0.38]), k.ball(0.03, k.mat('#fff3b0', { flat: true, weight: 4 }), [0.12, FORMS[f].top * 0.86, 0.34])] : [])) }) }))),
  ...(Object.keys(DECOS) as DecoId[]).map((d) => sheet({ name: `${big ? 'd' : 'm'}k-${d}`, scale: big ? 19 : 11, canvas: 28, pitch: 20, centerY: 0.15, build: (k) => ({ root: k.group([0, 0, 0], ...DECO[d](k)) }) })),
];

/* what goes on top; the pivot is the highest point of the dish */
const TOPS: Record<ToppingId, Build> = {
  zimt: (k) => { const m = k.mat('#a4552b', { flat: true, weight: 4 }); return [[-0.18, 0.05], [0.02, 0.12], [0.2, 0.02], [-0.06, -0.12], [0.12, -0.14], [-0.24, -0.1], [0.06, 0.24]].map(([x, z]) => k.box(0.075, 0.05, 0.075, m, [x, 0.03, z])); },
  sahne: (k) => { const m = k.mat('#fffaf2'); return [k.ball(0.21, m, [0, 0.05, 0], [1, 0.65, 1]), k.ball(0.15, m, [0, 0.2, 0], [1, 0.75, 1]), k.tube(0.09, 0.01, 0.16, m, [0, 0.27, 0], 12)]; },
  beeren: (k) => [berry(k, [-0.12, 0.06, 0.08], '#e23b5c', 0.115), berry(k, [0.12, 0.06, 0.08], '#5a4fc0', 0.11), berry(k, [0, 0.1, -0.08], '#e23b5c', 0.115), k.ball(0.06, k.mat('#6cc06a', { weight: 2 }), [0.03, 0.22, -0.05], [1.5, 0.5, 0.8])],
  honig: (k) => { const m = k.mat(['#c77a1c', '#eba22c', '#ffc53d', '#ffe07a', '#fff4b8']); return [k.sdf(S.melt(0.1, S.egg(0, 0.02, 0, 0.27, 0.07, 0.23), S.limb([-0.16, 0, 0.14], [-0.2, -0.24, 0.3], 0.07, 0.08), S.limb([0.14, 0, 0.16], [0.17, -0.14, 0.3], 0.07, 0.08)), m, [[-0.5, -0.4, -0.4], [0.5, 0.25, 0.5]], 0.03)]; },
  schoko: (k) => { const m = k.mat('#6b3626'), out: THREE.Object3D[] = []; for (let i = 0; i < 4; i++) { const b = k.tube(0.035, 0.035, 0.56 - abs(i - 1.5) * 0.12, m, [-0.28 + abs(i - 1.5) * 0.05, 0.05, -0.18 + i * 0.12], 8); b.rotation.z = -PI / 2; b.rotation.y = 0.25; out.push(b); } return out; },
  sterne: (k) => { const m = k.mat('#ffe27a', { weight: 4, glow: 0.8, flat: true }), n = k.mat('#ff9fe0', { weight: 4, glow: 0.6, flat: true }); const s = (x: number, y: number, z: number, r: number, q = m) => k.cookie(star(5, r, r * 0.5), 0.03, q, [x, y, z]); return [s(0, 0.18, 0.1, 0.15), s(-0.2, 0.05, 0.14, 0.09, n), s(0.21, 0.08, 0.12, 0.1), k.ball(0.04, n, [0.08, 0.36, 0]), k.ball(0.04, m, [-0.14, 0.3, 0])]; },
  blueten: (k) => { const p = k.mat('#ff9dc4', { weight: 2 }), q = k.mat('#fff2fa', { weight: 2 }), c = k.mat('#ffd35e', { weight: 4 }); const one = (x: number, y: number, z: number, r: number, m: typeof p) => [0, 1, 2, 3, 4].map((i) => k.ball(r, m, [x + sin(i * 1.257) * r * 1.15, y + cos(i * 1.257) * r * 0.75, z + 0.02], [1, 0.8, 0.6])).concat(k.ball(r * 0.75, c, [x, y, z + r * 0.75])); return [...one(-0.11, 0.1, 0.12, 0.1, p), ...one(0.17, 0.05, 0.1, 0.075, q)]; },
};
const topSheet = (id: ToppingId, big: boolean): SheetDef => sheet({ name: `${big ? 't' : 'u'}-${id}`, scale: big ? 19 : 11, canvas: 28, pitch: 34, centerY: 0.1, build: (k) => ({ root: k.group([0, 0, 0], ...TOPS[id](k)) }) });

const JAR: Record<ToppingId, string> = { zimt: '#a4552b', sahne: '#fffaf2', beeren: '#d8385e', honig: '#f2ab30', schoko: '#5f3023', sterne: '#ffe27a', blueten: '#ffb3d0' };
const jar = (id: ToppingId): SheetDef => sheet({
  name: `jar-${id}`, scale: 20, canvas: 36, pitch: 24, centerY: 0.5,
  build(k) {
    const f = k.mat(JAR[id], { glow: id === 'sterne' ? 0.5 : 0 }), lid = k.mat('#c98a52'), rim = k.mat('#e4f1f4'), g = k.group([0, 0, 0], k.lathe([[0, 0], [0.4, 0], [0.46, 0.1], [0.46, 0.55], [0.36, 0.68], [0.36, 0.74]], (_x, y) => (y > 0.6 || y < 0.05 ? rim : f)), k.tube(0.4, 0.38, 0.13, lid, [0, 0.72, 0]), k.box(0.42, 0.28, 0.05, k.mat('#fff4dc', { flat: true }), [0, 0.32, 0.45]));
    const s = k.group([0, 0.28, 0.5], ...TOPS[id](k)); s.scale.setScalar(0.62); g.add(s);
    return { root: g };
  },
});
/** Tiny signs for the order slips. */
const chip = (id: ToppingId): SheetDef => sheet({ name: `c-${id}`, scale: 17, canvas: 20, pitch: 30, centerY: 0.1, outline: '#5b3a3f', build: (k) => ({ root: k.group([0, 0, 0], ...(id === 'zimt' ? [(() => { const m = k.tube(0.1, 0.1, 0.5, k.mat('#b5642f'), [-0.2, 0, 0], 10); m.rotation.z = -1; return m; })()] : TOPS[id](k))) }) });

const ids = Object.keys(FOOD) as (keyof typeof FOOD)[], tops = Object.keys(TOPS) as ToppingId[];
export default [...houseSheets(true), ...houseSheets(false), ...ids.flatMap((i) => [dishSheet(i, true), dishSheet(i, false)]), ...tops.flatMap((t) => [topSheet(t, true), topSheet(t, false), jar(t), chip(t)])];
