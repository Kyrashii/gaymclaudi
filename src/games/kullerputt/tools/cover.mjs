#!/usr/bin/env node
// Draws art/cover.png with the game's own renderer: node src/games/kullerputt/tools/cover.mjs
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { rolldown } from 'rolldown';
import sharp from 'sharp';

const here = import.meta.dirname, root = resolve(here, '../../../..'), file = resolve(root, '.tmp/kullerputt-cover.js');
const bundle = await rolldown({ input: resolve(here, 'cover.ts'), resolve: { alias: { '@kit/math': resolve(root, 'src/kit/math.ts') } } });
await bundle.write({ file, format: 'iife' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.setContent('<canvas width="128" height="128"></canvas>');
await page.addScriptTag({ path: file });
const frames = await page.evaluate(() => window.frames());
await browser.close();
mkdirSync(resolve(here, '../art'), { recursive: true });
await sharp({ create: { width: 128 * frames.length, height: 128, channels: 3, background: '#000' } })
  .composite(frames.map((f, i) => ({ input: Buffer.from(f.split(',')[1], 'base64'), left: i * 128, top: 0 }))).png({ palette: true }).toFile(resolve(here, '../art/cover.png'));
