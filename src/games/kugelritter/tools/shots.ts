/** Draws the bare geometry of a table with the paths of many flips, to see what can be reached. node tools via esbuild, see tools/run.sh */
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { TABLES } from '../sim/tables';
import { H, W } from '../sim/table';
import { inside } from '../sim/geom';
import { Physics, R } from '../sim/physics';
import { extras } from '../sim/rig';

const id = process.argv[2] as keyof typeof TABLES, Z = 3, t = TABLES[id]();
const png = new PNG({ width: (W + 10) * Z * 3, height: (FL() + 40) * Z });
function FL() { return 340; }
const put = (px: number, py: number, c: number[], a = 1) => { px = Math.round(px); py = Math.round(py); if (px < 0 || py < 0 || px >= png.width || py >= png.height) return; const i = (py * png.width + px) * 4; for (let k = 0; k < 3; k++) png.data[i + k] = png.data[i + k] * (1 - a) + c[k] * a; png.data[i + 3] = 255; };
const hue = (h: number) => [0, 8, 4].map((n) => { const k = (n + h * 12) % 12; return 255 * (0.6 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
// Three floors side by side, each with some of its neighbours.
for (let f = 0; f < 3; f++) {
  const y0 = (2 - f) * 300 - 30, x0 = f * (W + 10) * Z;
  const at = (x: number, y: number, c: number[], a = 1, s = 1) => { if (x < -4 || x > W + 4 || y < y0 || y > y0 + 380) return; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) put(x0 + x * Z + i, (y - y0) * Z + j, c, a); };
  const boxes = t.solids.map((s) => ({ s, a: Math.min(...s.map((q) => q[0])), b: Math.max(...s.map((q) => q[0])), c: Math.min(...s.map((q) => q[1])), d: Math.max(...s.map((q) => q[1])) }));
  for (let j = 0; j < 380 * Z; j++) for (let i = 0; i < W * Z; i++) { const x = i / Z, y = y0 + j / Z; put(x0 + i, j, boxes.some((o) => x >= o.a && x <= o.b && y >= o.c && y <= o.d && inside(o.s, x, y)) ? [96, 84, 120] : [28, 26, 44]); }
  const line = (ax: number, ay: number, bx: number, by: number, r: number, c: number[]) => { const l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l * Z) + 1; for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n; for (let q = -r; q <= r; q += 0.34) for (let w = -r; w <= r; w += 0.34) if (q * q + w * w <= r * r + 0.1) at(x + q, y + w, c); } };
  const ring = (x: number, y: number, r: number, c: number[]) => { for (let a = 0; a < 6.3; a += 0.4 / r) at(x + Math.cos(a) * r, y + Math.sin(a) * r, c, 1, 2); };
  for (const g of t.guides) for (let i = 0; i < Math.max(1, g.pts.length - 1); i++) { const a = g.pts[i], b = g.pts[i + 1] ?? a; line(a[0], a[1], b[0], b[1], g.r, g.rubber ? [240, 120, 120] : [170, 170, 190]); }
  for (const g of t.gates) line(g.ax, g.ay, g.bx, g.by, 0.5, [90, 220, 120]);
  for (const s of t.slings) line(...s.a, ...s.b, 1, [255, 90, 120]);
  for (const s of t.targets) line(...s.a, ...s.b, 1.5, s.drop ? [255, 200, 80] : [80, 220, 255]);
  for (const b of t.bumpers) ring(b.x, b.y, b.r, [255, 120, 200]);
  for (const b of t.wheels) ring(b.x, b.y, b.r, [255, 200, 120]);
  for (const b of t.crystals) ring(b.x, b.y, b.r, [150, 255, 255]);
  for (const b of t.portals) ring(b.x, b.y, 7, [190, 90, 255]);
  for (const b of t.magnets) ring(b.x, b.y, b.r, [90, 120, 255]);
  for (const b of t.holes) ring(b.x, b.y, 6, [255, 255, 255]);
  for (const b of t.lanes) ring(b.x, b.y, 3, [255, 255, 80]);
  for (const b of t.spots) ring(b[0], b[1], 2, [120, 255, 120]);
  for (const b of t.spinners) line(b.x - 6, b.y, b.x + 6, b.y, 0.5, [255, 255, 255]);
  for (const z of t.zones) { line(z.x, z.y, z.x + z.w, z.y, 0.3, [80, 140, 255]); line(z.x, z.y + z.h, z.x + z.w, z.y + z.h, 0.3, [80, 140, 255]); line(z.x, z.y, z.x, z.y + z.h, 0.3, [80, 140, 255]); line(z.x + z.w, z.y, z.x + z.w, z.y + z.h, 0.3, [80, 140, 255]); }
  for (const m of [...t.movers, ...t.walks]) m.path.pts.forEach((p) => ring(p[0], p[1], 1, [255, 160, 60]));
  for (const { rail } of t.rails) rail.path.pts.forEach((p, i) => i && line(...rail.path.pts[i - 1], ...p, 0.7, [255, 220, 150]));
  for (const s of t.shots) { ring(s.x, s.y, 4, [255, 255, 255]); const a = (s.angle * Math.PI) / 180; line(s.x, s.y, s.x + Math.cos(a) * 9, s.y + Math.sin(a) * 9, 0.6, [255, 255, 255]); }
  const fl = t.flippers.filter((q) => q.floor === f);
  for (const q of fl) for (const a of [q.rest, q.up]) line(q.x, q.y, q.x + Math.cos(a) * q.len * q.side, q.y + Math.sin(a) * q.len, 3, [255, 220, 90]);
  // Let the ball roll down the flipper and flip at different moments.
  const only = process.argv[3];
  if (only === 'none') continue;
  for (const [k, q] of fl.entries()) for (let i = 0; i < 16; i++) {
    const p = new Physics([...t.parts, ...extras(t)]); p.rails = t.rails.map((r) => r.rail); p.flippers = t.flippers.map((o) => ({ ...o }));
    const b = p.add(q.x + 1 * q.side, q.y - 12, 14 * q.side, 0), own = p.flippers[t.flippers.indexOf(q)];
    let flown = false, time = 0;
    const when = 8 + i * 1.65;
    for (let s = 0; s < 60 * 3.2; s++) {
      if (!flown && (b.x - q.x) * q.side > when) { own.press = true; flown = true; time = s; }
      if (flown && s > time + 14) own.press = false;
      p.step(1 / 240 * 4 / 1);
      if (flown && !b.rail) at(b.x, b.y, hue(i / 20 + k * 0.03), 0.9, 2);
      if (flown && b.vy > 60 && s > time + 30) break;
      if (b.y > H) break;
    }
  }
}
void R;
writeFileSync(process.argv[4] ?? '/tmp/shots.png', PNG.sync.write(png));
