import { Mo, S, THREE, sin, cos, PI, abs } from './mo';

export const petal = (o: Mo, color: string, w: number, h: number, inner?: string) => o.sdf(S.melt(0.12, S.egg(0, h * 0.42, 0, w, h * 0.5, 0.11), S.limb([0, 0, 0], [0, h, 0.08], 0.07, 0.03)), inner ? (_x, y, z) => (z > 0.05 && y < h * 0.5 ? o.m(inner) : o.m(color)) : o.m(color));
/** Petals around the y axis, opened by `open` radians. */
export const bloom = (o: Mo, n: number, color: string, w: number, h: number, open: number, r = 0.1, inner?: string) => {
  const g = o.group();
  for (let i = 0; i < n; i++) { const arm = o.group(), p = petal(o, color, w, h, inner); p.position.z = r; p.rotation.x = open; arm.rotation.y = (i / n) * PI * 2; arm.add(p); g.add(arm); }
  return g;
};
export const leaf = (o: Mo, color: string, l = 0.6, w = 0.2) => o.sdf(S.melt(0.1, S.egg(0, l * 0.5, 0, w, l * 0.52, 0.06), S.limb([0, 0, 0], [0, l, 0], 0.05, 0.02)), o.m(color));

export const flame = (o: Mo, h: number, w = 0.24) => {
  const m = o.m(['#d9472b', '#ff7a30', '#ffb03f', '#ffe27a', '#fffbe0'], { glow: 1, soft: true });
  return o.sdf(S.melt(0.14, S.egg(0, w * 0.8, 0, w, w, w), S.limb([0, w, 0], [0.06, h, 0], w * 0.75, 0.03), S.limb([w * 0.5, w * 0.6, 0], [w * 1.1, h * 0.62, 0], w * 0.45, 0.02), S.limb([-w * 0.5, w * 0.6, 0], [-w * 0.95, h * 0.5, 0], w * 0.45, 0.02)), (_x, y) => (y < w * 0.8 ? o.m('#ffe27a', { glow: 1, soft: true }) : m));
};
export const fluff = (o: Mo, n: number, r: number, len: number, tip: string, stem: string, keep: (d: THREE.Vector3) => boolean, size = 0.09) => {
  const g = o.group();
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(a) * q, y, sin(a) * q);
    if (!keep(d)) continue;
    const s = o.k.tube(0.03, 0.02, len, o.m(stem), [d.x * r, d.y * r, d.z * r], 6); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    g.add(s, o.ball(size, o.m(tip), [d.x * (r + len), d.y * (r + len), d.z * (r + len)]));
  }
  return g;
};
export const wing = (o: Mo, a: string, b: string, l: number, w: number) => o.sdf(S.melt(0.1, S.limb([0, 0, 0], [l * 0.55, 0.06, -0.05], w, w * 0.9), S.limb([l * 0.4, 0, 0], [l, -0.16, -0.12], w * 0.8, w * 0.3), S.limb([l * 0.3, -0.05, 0], [l * 0.72, -0.34, -0.1], w * 0.7, w * 0.3)), (x, y) => (x > l * 0.62 || y < -0.2 ? o.m(b) : o.m(a)));
export const swirl = (o: Mo, color: string, r: number, t = 0.06) => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 26; i++) { const q = i / 26, a = q * PI * 3.2; pts.push(new THREE.Vector3(cos(a) * r * (1 - q * 0.85), sin(a) * r * (1 - q * 0.85), 0)); } return o.k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, t, 8), o.m(color, { weight: 1.5 })); };
export const foam = (o: Mo, list: [number, number, number, number][]) => { const g = o.group(), w = o.m(['#9fc4ea', '#cfe4fa', '#f4fbff', '#ffffff', '#ffffff'], { weight: 1.2 }); g.add(o.sdf(S.melt(0.06, ...list.map(([x, y, z, r]) => S.ball(x, y, z, r))), w)); return g; };
export const water = (o: Mo) => o.m(['#2f86d6', '#4aa8ec', '#78cdf8', '#b8ecff', '#ffffff'], { soft: true, glow: 0.15 });
