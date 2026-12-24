import type { Drehding } from '../sim/dinge';
import type { Ort, Tier } from '../sim/typen';
import dingeUrl from '../art/dinge.png?url';

const alle = import.meta.glob('../art/{raum,kopf,dreh}-*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const url = (n: string) => alle[`../art/${n}.png`];
export const bild = { raum: (o: Ort) => url(`raum-${o}`), kopf: (t: Tier) => url(`kopf-${t}`), dreh: (d: Drehding) => url(`dreh-${d}`), dinge: dingeUrl };
const da = new Map<string, Promise<void>>();
/** Resolves when the picture is in the cache, also when it could not be loaded. */
export const vorladen = (u: string) => { let p = da.get(u); if (!p) { p = new Promise((done) => { const i = new Image(); i.onload = i.onerror = () => done(); i.src = u; }); da.set(u, p); } return p; };
export async function pixel(u: string): Promise<ImageData> {
  const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`);
  const b = await createImageBitmap(await r.blob()), g = new OffscreenCanvas(b.width, b.height).getContext('2d')!;
  g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height);
}
