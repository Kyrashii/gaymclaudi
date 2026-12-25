#!/usr/bin/env node
// Browser checks on the built site: npm run build && npm run e2e [-- <game>|home]
// Every game gets the shared checks. A game can add its own in src/games/<slug>/e2e.mjs:
//   export default async ({ page, check, drag }) => { ... }
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { preview } from 'astro';
import { chromium, devices } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const only = process.argv[2];
const all = readdirSync(resolve(root, 'src/games')).filter((s) => existsSync(resolve(root, 'src/games', s, 'meta.ts'))), slugs = all.filter((s) => !only || s === only);
const server = await preview({ root, logLevel: 'error', server: { port: 4399 } });
const base = `http://localhost:${server.port}`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;

async function run(name, device, body) {
  const context = await browser.newContext({ ...devices[device], serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const check = (ok, what) => { if (!ok) throw new Error(what); };
  /** Drags one finger along points of [x, y] in fractions of the screen; `hold` keeps it down and returns { up, second }. */
  const drag = async (points, { steps = 6, hold = false } = {}) => {
    const cdp = await context.newCDPSession(page), { width, height } = page.viewportSize(), at = ([x, y]) => [{ x: x * width, y: y * height, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(points[0]) });
    for (let i = 1; i < points.length; i++) for (let s = 1; s <= steps; s++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(points[i].map((v, k) => points[i - 1][k] + ((v - points[i - 1][k]) * s) / steps)) });
    const up = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (!hold) return up();
    // With the first finger still down: put a second one on an element, then lift both when done.
    const last = points.at(-1);
    return { up, async second(locator) { const b = await locator.boundingBox(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...at(last), { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }] }); } };
  };
  try {
    await body({ page, check, drag, base });
    check(!errors.length, `errors on the page: ${errors.join(' | ')}`);
    console.log(`ok    ${name}`);
  } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); await page.screenshot({ path: resolve(root, `.tmp/fail-${name.replace(/\W+/g, '-')}.png`) }).catch(() => {}); }
  await context.close();
}

const jobs = [];
if (!only || only === 'home') for (const device of ['iPhone SE', 'Pixel 7']) jobs.push(() => run(`home on ${device}`, device, async ({ page, check }) => {
  await page.goto(base);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');
  check((await page.locator('a[data-slug]').count()) === all.length, 'not every game has a compartment');
  await page.locator('.jump a').last().tap();
  await page.waitForFunction(() => document.querySelector('.jump a:last-child').hasAttribute('aria-current'));
  await page.locator('a[data-slug]').last().tap();
  await page.waitForTimeout(500); // the preview slides in
  const key = page.locator('.peek a.key'), slug = (await key.getAttribute('href')).split('/').pop(), box = await key.boundingBox();
  check(box.y + box.height <= page.viewportSize().height, 'the play button of the preview is off the screen');
  await page.locator('.peek [data-turn="1"]').tap();
  check((await key.getAttribute('href')) !== `/spiele/${slug}`, 'the preview does not turn the page');
  await page.locator('.peek [data-turn="-1"]').tap();
  await key.tap();
  await page.waitForSelector('[data-ready]', { timeout: 20000 });
  await page.goto(base);
  check((await page.locator('.big').getAttribute('href')) === `/spiele/${slug}`, 'the game played last is not on top');
  await page.locator('[data-dice]').tap();
  await page.waitForSelector('.peek[open]');
  check((await key.getAttribute('href')) !== `/spiele/${slug}`, 'the dice pick the game that was just played');
  await page.locator('.peek [data-close]').tap();
  await page.locator('.big').tap();
  await page.waitForSelector('[data-ready]', { timeout: 20000 });
}));
for (const slug of slugs) {
  jobs.push(() => run(`${slug} loads and draws`, 'iPhone 13', async ({ page, check }) => {
    await page.goto(`${base}/spiele/${slug}?debug`);
    await page.waitForSelector('[data-ready]', { timeout: 20000 });
    await page.waitForTimeout(800);
    const colors = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => {
      const s = document.querySelector('canvas'), c = new OffscreenCanvas(60, 100), g = c.getContext('2d'); g.drawImage(s, 0, 0, 60, 100);
      done(new Set(new Uint32Array(g.getImageData(0, 0, 60, 100).data.buffer)).size);
    })));
    check(colors > 12, `the canvas looks empty (${colors} colours)`);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && scrollY === 0), 'the page can scroll');
  }));
  const own = resolve(root, 'src/games', slug, 'e2e.mjs');
  if (existsSync(own)) jobs.push(async () => { const { default: test } = await import(own); await run(`${slug} own checks`, 'iPhone 13', async (t) => { await t.page.goto(`${base}/spiele/${slug}?debug`); await t.page.waitForSelector('[data-ready]', { timeout: 20000 }); await test(t); }); });
}
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) await j(); }));
await browser.close(); await server.stop();
process.exit(failed ? 1 : 0);
