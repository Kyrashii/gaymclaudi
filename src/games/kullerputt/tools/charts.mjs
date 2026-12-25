#!/usr/bin/env node
// Draws art/plans.png, the little plans on the world pages. Rerun after changing a hole: node src/games/kullerputt/tools/charts.mjs
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { rolldown } from 'rolldown';
import sharp from 'sharp';

const here = import.meta.dirname, root = resolve(here, '../../../..'), file = resolve(root, '.tmp/kullerputt-charts.js');
const bundle = await rolldown({ input: resolve(here, 'charts.ts'), resolve: { alias: { '@kit/math': resolve(root, 'src/kit/math.ts') } } });
await bundle.write({ file, format: 'iife' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.stack); process.exitCode = 1; });
await page.setContent('<canvas width="128" height="128"></canvas>');
await page.addScriptTag({ path: file });
const sheet = await page.evaluate(() => window.sheet());
await browser.close();
await sharp(Buffer.from(sheet.split(',')[1], 'base64')).png({ palette: true, colours: 128 }).toFile(resolve(here, '../art/plans.png'));
