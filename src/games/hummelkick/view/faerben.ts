import { Atlas, rgb, type AtlasJson, type Rgb } from '@kit';

/* Shirts are rendered in two key colours. They are lifted into layers of their own here, so any team can wear any colour. */
export const KIT_KEYS: [number, number, number][][] = [
  [[22, 0, 57], [128, 0, 128], [160, 0, 160], [200, 0, 200], [230, 0, 230], [255, 0, 255]],
  [[0, 49, 68], [0, 128, 128], [0, 160, 160], [0, 200, 200], [0, 230, 230], [0, 255, 255]],
];
/** What a dyed pixel is multiplied with, dark to light; shadows lean towards violet. */
const TONES: [number, number, number][] = [[74, 52, 96], [150, 122, 172], [200, 178, 214], [242, 236, 246], [255, 255, 255], [255, 255, 255]];

const lookup = new Map<number, [layer: number, tone: number]>();
KIT_KEYS.forEach((keys, layer) => keys.forEach(([r, g, b], tone) => { for (const d of [-1, 0, 1]) for (const e of [-1, 0, 1]) lookup.set(((r + (r ? d : 0)) << 16) | (g << 8) | (b + e), [layer, tone]); if (layer) for (const d of [-1, 0, 1]) for (const e of [-1, 0, 1]) lookup.set((r << 16) | ((g + d) << 8) | (b + e), [layer, tone]); }));

const pixels = (img: ImageBitmap) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height); };
const bitmap = (d: ImageData) => createImageBitmap(d, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

/** An atlas three times as high: everything but shirts, shirts, trims. Frame i has its layers at i + n and i + 2n. */
export async function geschichtet(json: AtlasJson, colorUrl: string, normalUrl: string): Promise<{ atlas: Atlas; n: number }> {
  const a = await Atlas.load(json, colorUrl, normalUrl), { w, h } = json, c = pixels(a.color), m = pixels(a.normal), C = new ImageData(w, h * 3), N = new ImageData(w, h * 3), size = w * h * 4;
  for (let i = 0; i < size; i += 4) {
    if (!c.data[i + 3]) continue;
    const hit = lookup.get((c.data[i] << 16) | (c.data[i + 1] << 8) | c.data[i + 2]), o = hit ? i + size * (hit[0] + 1) : i, t = hit && TONES[hit[1]];
    for (let k = 0; k < 3; k++) { C.data[o + k] = t ? t[k] : c.data[i + k]; N.data[o + k] = m.data[i + k]; }
    C.data[o + 3] = N.data[o + 3] = 255;
  }
  const n = json.frames.length / 6, frames = [...json.frames];
  for (const l of [1, 2]) for (let i = 0; i < n; i++) { const f = json.frames.slice(i * 6, i * 6 + 6); f[1] += h * l; frames.push(...f); }
  return { atlas: new Atlas({ ...json, h: h * 3, frames }, await bitmap(C), await bitmap(N)), n };
}

/** The strip of faces in a team's colours, as an address for CSS. */
export async function koepfe(url: string, farben: [string, string]): Promise<string> {
  const img = await createImageBitmap(await (await fetch(url)).blob()), d = pixels(img), dye: Rgb[] = farben.map(rgb);
  for (let i = 0; i < d.data.length; i += 4) { const hit = d.data[i + 3] && lookup.get((d.data[i] << 16) | (d.data[i + 1] << 8) | d.data[i + 2]); if (hit) for (let k = 0; k < 3; k++) d.data[i + k] = TONES[hit[1]][k] * dye[hit[0]][k]; }
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d')!.putImageData(d, 0, 0);
  return new Promise((ok) => c.toBlob((b) => ok(URL.createObjectURL(b!))));
}
