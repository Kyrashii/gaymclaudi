// Run after `npm run sprites -- mumpeltal`: the atlas is large, lossless WebP makes it a third smaller.
//   node src/games/mumpeltal/sprites/pack.mjs
import { rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const art = resolve(import.meta.dirname, '../art');
for (const name of ['atlas', 'atlas.n']) {
  const png = resolve(art, `${name}.png`), webp = resolve(art, `${name}.webp`);
  await sharp(png).webp({ lossless: true, effort: 6, exact: true }).toFile(webp);
  console.log(name, Math.round(statSync(png).size / 1024), 'KB ->', Math.round(statSync(webp).size / 1024), 'KB');
  rmSync(png);
}
