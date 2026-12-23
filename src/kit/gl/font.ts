/** Rasterises a web font into hard-edged pixel glyphs. */
export interface Glyphs { image: ImageData; map: Map<string, [x: number, y: number, w: number, h: number]>; height: number }

const CHARS = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜabcdefghijklmnopqrstuvwxyzäöüß.,:;!?+-×/%()\'"&…–·*#<>=';

export async function pixelFont(family = 'Jersey', size = 13, weight = 400): Promise<Glyphs> {
  const font = `${weight} ${size}px "${family}"`;
  try { await document.fonts.load(font, 'Aä0'); } catch { /* falls back to the system font */ }
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d', { willReadFrequently: true })!, h = Math.ceil(size * 1.35), map: Glyphs['map'] = new Map();
  g.font = font; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  let x = 1, y = 1;
  for (const ch of CHARS) {
    const w = Math.max(1, Math.round(g.measureText(ch).width));
    if (x + w + 3 > 256) { x = 1; y += h + 2; }
    g.fillText(ch, x, y + Math.round(size * 1.02));
    map.set(ch, [x, y, w, h]);
    x += w + 3;
  }
  const image = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < image.data.length; i += 4) { const on = image.data[i + 3] > 110; image.data[i] = image.data[i + 1] = image.data[i + 2] = 255; image.data[i + 3] = on ? 255 : 0; }
  return { image, map, height: h };
}
