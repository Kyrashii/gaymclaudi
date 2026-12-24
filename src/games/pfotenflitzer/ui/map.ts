import type { Track } from '../sim/track';

export interface MapShape { w: number; h: number; k: number; x: number; z: number; paint(g: CanvasRenderingContext2D, color: string, edge: string, wide: number): void }
/** The track from above, fitted into w by h pixels. North is up, so right stays right. */
export function mapShape(t: Track, w: number, h: number, pad: number): MapShape {
  const m = t.main; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of t.paths) for (let i = 0; i < p.x.length; i++) { x0 = Math.min(x0, p.x[i]); x1 = Math.max(x1, p.x[i]); z0 = Math.min(z0, p.z[i]); z1 = Math.max(z1, p.z[i]); }
  const k = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0)), x = w / 2 + ((x0 + x1) / 2) * k, z = h / 2 + ((z0 + z1) / 2) * k;
  return {
    w, h, k: -k, x, z,
    paint(g, color, edge, wide) {
      g.lineJoin = g.lineCap = 'round';
      const roads = t.paths.map((p) => { const r = new Path2D(); for (let i = 0; i < p.x.length; i += 2) r.lineTo(x - p.x[i] * k, z - p.z[i] * k); if (p.closed) r.closePath(); return r; });
      for (const [c, o] of [[edge, wide * 1.9], [color, wide]] as const) roads.forEach((r, i) => { g.strokeStyle = c; g.lineWidth = i ? o * 0.6 : o; g.stroke(r); });
      const a = m.a[0], sx = x - m.x[0] * k, sz = z - m.z[0] * k; g.strokeStyle = '#ff6f7e'; g.lineWidth = wide * 0.7; g.beginPath(); g.moveTo(sx - Math.cos(a) * wide * 1.5, sz + Math.sin(a) * wide * 1.5); g.lineTo(sx + Math.cos(a) * wide * 1.5, sz - Math.sin(a) * wide * 1.5); g.stroke();
    },
  };
}
