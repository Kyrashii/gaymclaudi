#!/usr/bin/env node
// npm run sprites -- <game> [--only name,name]
// Renders src/games/<game>/sprites/*.sprite.ts into src/games/<game>/art/.
// Use "shelf" instead of a game for the art on the home page.
// --only draws just those sheets into the preview. Standalone ones are saved too,
// but the atlas needs every sheet, so finish with a full run after changing one of its sheets.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const root = resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const at = args.indexOf('--only');
const only = at >= 0 ? args.splice(at, 2)[1].split(',') : null;
const game = args[0];
const base = game === 'shelf' ? 'src/shelf' : `src/games/${game}`;
if (!game || !existsSync(resolve(root, base, 'sprites'))) {
  console.error(`Usage: npm run sprites -- <game> [--only a,b]   (no folder ${base}/sprites)`);
  process.exit(1);
}

const server = await createServer({
  root, configFile: false, logLevel: 'error', appType: 'mpa',
  cacheDir: resolve(root, '.tmp/vite-sprites'),
  resolve: { alias: { '@sprites': resolve(root, 'tools/sprites/api.ts') } },
  optimizeDeps: { include: ['three', 'three/addons/utils/BufferGeometryUtils.js'] },
  server: { port: 0, host: '127.0.0.1', hmr: false, watch: null },
});
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let sheets = [];
try {
  const url = `http://127.0.0.1:${server.httpServer.address().port}/tools/sprites/page.html`;
  const open = async () => {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('page:', e.message));
    page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()));
    await page.goto(url);
    await page.waitForFunction('window.ready', null, { timeout: 60000 });
    return { page, names: await page.evaluate((d) => window.list(d), `/${base}/sprites/`) };
  };
  const first = await open();
  const todo = first.names.filter((n) => !only || only.includes(n));
  const order = [...todo], done = new Map(), t0 = Date.now();
  // Three pages side by side: the software renderer is the slow part.
  await Promise.all([first, ...(todo.length > 3 ? [open(), open()] : [])].map(async (p) => {
    const { page } = await p;
    for (let n; (n = todo.shift()); ) done.set(n, await page.evaluate((x) => window.draw(x), n));
  }));
  sheets = order.map((n) => done.get(n));
  console.log(`${sheets.length} sheets in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
} finally {
  await browser.close();
  await server.close();
}

const raw = (f) => ({ ...f, color: Buffer.from(f.color, 'base64'), normal: Buffer.from(f.normal, 'base64') });
const blit = (png, src, w, h, x, y, zoom = 1) => {
  for (let j = 0; j < h * zoom; j++) for (let i = 0; i < w * zoom; i++) {
    const s = (Math.floor(j / zoom) * w + Math.floor(i / zoom)) * 4;
    if (src[s + 3]) src.copy(png.data, ((y + j) * png.width + x + i) * 4, s, s + 4);
  }
};
const save = (path, png) => writeFileSync(path, PNG.sync.write(png, { deflateLevel: 9 }));
const blank = (w, h, fill) => { const p = new PNG({ width: w, height: h }); if (fill) for (let i = 0; i < p.data.length; i += 4) p.data.set(fill, i); return p; };
const artDir = resolve(root, base, 'art');
mkdirSync(artDir, { recursive: true });

/* standalone strips */
for (const s of sheets.filter((s) => s.standalone)) {
  const all = Object.values(s.frames).flat(2).map(raw), { w, h } = all[0], png = blank(w * all.length, h);
  all.forEach((f, i) => blit(png, f.color, w, h, i * w, 0));
  save(resolve(artDir, `${s.name}.png`), png);
}

/* atlas */
const unique = new Map(), meta = {};
for (const s of sheets.filter((s) => !s.standalone)) {
  meta[s.name] = { dirs: s.dirs, clips: {} };
  for (const [clip, rows] of Object.entries(s.frames)) meta[s.name].clips[clip] = {
    fps: s.clips[clip].fps, loop: s.clips[clip].loop !== false,
    frames: rows.map((row) => row.map((f) => {
      const key = createHash('md5').update(`${f.w},${f.h},${f.ox},${f.oy}`).update(f.color).update(f.normal).digest('hex');
      if (!unique.has(key)) unique.set(key, raw(f));
      return key;
    })),
  };
}
if (unique.size && !only) {
  const list = [...unique.entries()].sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w);
  const area = list.reduce((s, [, f]) => s + (f.w + 2) * (f.h + 2), 0);
  let W = 256; while (W * W < area * 1.08 && W < 4096) W *= 2;
  let x = 1, y = 1, row = 0;
  for (const [, f] of list) {
    if (x + f.w + 1 > W) { x = 1; y += row + 2; row = 0; }
    f.x = x; f.y = y; x += f.w + 2; row = Math.max(row, f.h);
  }
  const H = y + row + 1;
  if (H > 4096) throw new Error(`Atlas is ${W}x${H}; phones only promise 4096. Render fewer or smaller frames.`);
  const color = blank(W, H), normal = blank(W, H), index = new Map(), frames = [];
  list.forEach(([k, f], i) => { index.set(k, i); frames.push(f.x, f.y, f.w, f.h, f.ox, f.oy); blit(color, f.color, f.w, f.h, f.x, f.y); blit(normal, f.normal, f.w, f.h, f.x, f.y); });
  for (const s of Object.values(meta)) for (const c of Object.values(s.clips)) c.frames = c.frames.map((r) => r.map((k) => index.get(k)));
  save(resolve(artDir, 'atlas.png'), color); save(resolve(artDir, 'atlas.n.png'), normal);
  writeFileSync(resolve(artDir, 'atlas.json'), JSON.stringify({ w: W, h: H, frames, sheets: meta }) + '\n');
  console.log(`atlas ${W}x${H}, ${list.length} frames`);
}

/* preview: every sheet enlarged on the night colour the games use */
const zoom = 4, rows = [];
for (const s of sheets) for (const [clip, dirs] of Object.entries(s.frames)) {
  const fs = dirs.flat().map(raw);
  for (let i = 0; i < fs.length; ) {
    const row = []; let w = 0;
    while (i < fs.length && (!row.length || w + (fs[i].w + 3) * zoom < 1500)) { w += (fs[i].w + 3) * zoom; row.push(fs[i++]); }
    rows.push({ row, h: (Math.max(...row.map((f) => f.h)) + 3) * zoom });
  }
}
const width = Math.max(...rows.map((r) => r.row.reduce((s, f) => s + (f.w + 3) * zoom, 0)));
const preview = blank(width, rows.reduce((s, r) => s + r.h, 0), [74, 82, 112, 255]);
let py = 0;
for (const r of rows) { let px = 0; for (const f of r.row) { blit(preview, f.color, f.w, f.h, px, py, zoom); px += (f.w + 3) * zoom; } py += r.h; }
mkdirSync(resolve(root, '.tmp'), { recursive: true });
save(resolve(root, `.tmp/preview-${game}.png`), preview);
console.log(`preview .tmp/preview-${game}.png`);
