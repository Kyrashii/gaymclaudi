import type { Atlas } from '@kit';
import grossUrl from '../art/gross.png?url';
import treatsUrl from '../art/leckereien.png?url';
import { TREATS } from '../data/leckereien';
import { recolor } from '../view/held';

type Kid = Node | string | number | null | undefined | false;
/** `h('div.a.b', { onclick }, ...)`. Text goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('--')) el.style.setProperty(k, String(v)); else if (k.startsWith('on') || k === 'disabled') (el as unknown as Record<string, unknown>)[k] = v; else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat().filter((x): x is Node | string | number => x !== null && x !== undefined && x !== false).map((x) => (typeof x === 'number' ? String(x) : x)));
  return el;
}

let atlas: Atlas, gross: HTMLImageElement;
export async function useArt(a: Atlas, root: HTMLElement) {
  atlas = a; root.style.setProperty('--treats', `url("${treatsUrl}")`); root.style.setProperty('--treat-n', String(TREATS.length));
  gross = new Image(); gross.src = grossUrl; await gross.decode();
}
/** A treat; `z` 1 is 32 CSS pixels. */
export const treat = (id: string, z = 1, cls = '') => { const e = h('i.nt-treat', { '--i': Math.max(0, TREATS.indexOf(id as never)), '--z': z, 'aria-hidden': 'true' }); if (cls) e.classList.add(...cls.split(' ')); return e; };
/** One picture out of the atlas, `z` CSS pixels per pixel. */
export function pic(sheet: string, z = 2, clip = 'idle', heading?: number) {
  const l = atlas.look(sheet, clip, 0, heading), [x, y, w, hh] = atlas.json.frames.slice(l.frame * 6, l.frame * 6 + 4), c = h('canvas.nt-pic', { width: w, height: hh, 'aria-hidden': 'true' });
  c.style.width = `${w * z}px`; c.style.height = `${hh * z}px`; if (l.flip) c.style.transform = 'scaleX(-1)';
  c.getContext('2d')!.drawImage(atlas.color, x, y, w, hh, 0, 0, w, hh);
  return c;
}
/** Bommel in large, in the cap of your choice. */
export function bommel(cap: string, z = 2) {
  const n = 6, s = gross.width / n, c = h('canvas.nt-pic', { width: s, height: s, 'aria-hidden': 'true' }), all = document.createElement('canvas');
  all.width = gross.width; all.height = s; const a = all.getContext('2d', { willReadFrequently: true })!; a.drawImage(gross, 0, 0);
  const d = a.getImageData(0, 0, all.width, s); recolor(d.data, cap); a.putImageData(d, 0, 0);
  c.style.width = c.style.height = `${s * z}px`;
  const g = c.getContext('2d')!; let f = 0; const step = () => { g.clearRect(0, 0, s, s); g.drawImage(all, f * s, 0, s, s, 0, 0, s, s); f = (f + 1) % n; };
  step(); const timer = setInterval(() => (c.isConnected ? step() : f > 2 && clearInterval(timer)), 160);
  return c;
}
const ICONS: Record<string, string[]> = {
  stern: ['.....x.....', '.....x.....', '....xxx....', '....xxx....', 'xxxxxxxxxxx', '.xxxxxxxxx.', '..xxxxxxx..', '..xxxxxxx..', '.xxxx.xxxx.', '.xx.....xx.', '...........'],
  herz: ['...........', '..xx...xx..', '.xxxx.xxxx.', '.xoxxxxxxx.', '.xxxxxxxxx.', '.xxxxxxxxx.', '..xxxxxxx..', '...xxxxx...', '....xxx....', '.....x.....', '...........'],
  auge: ['...........', '...........', '...xxxxx...', '..x.....x..', '.x..xxx..x.', 'x...xox...x', '.x..xxx..x.', '..x.....x..', '...xxxxx...', '...........', '...........'],
  uhr: ['...xxxxx...', '..x.....x..', '.x...x...x.', 'x....x....x', 'x....x....x', 'x....xxx..x', 'x.........x', 'x.........x', '.x.......x.', '..x.....x..', '...xxxxx...'],
  teller: ['...........', '...xxxxx...', '..x.....x..', '.x..xxx..x.', '.x.x...x.x.', '.x.x...x.x.', '.x.x...x.x.', '.x..xxx..x.', '..x.....x..', '...xxxxx...', '...........'],
  fiep: ['...........', '...x....x..', '..xx.....x.', 'xxxx..x..x.', 'xxxx...x.x.', 'xxxx...x.x.', 'xxxx...x.x.', 'xxxx..x..x.', '..xx.....x.', '...x....x..', '...........'],
  haken: ['...........', '.........xx', '........xxx', '.......xxx.', 'xx....xxx..', 'xxx..xxx...', '.xxxxxx....', '..xxxx.....', '...xx......', '...........', '...........'],
  schloss: ['...xxxxx...', '..xx...xx..', '..x.....x..', '..x.....x..', '.xxxxxxxxx.', '.xxxxxxxxx.', '.xxxxoxxxx.', '.xxxxoxxxx.', '.xxxxxxxxx.', '.xxxxxxxxx.', '...........'],
  mond: ['...xxxx....', '..xxx......', '.xxx.......', '.xx........', 'xxx........', 'xxx........', 'xxx......x.', '.xxx....xx.', '.xxxxxxxx..', '..xxxxxx...', '...........'],
  haus: ['.....x.....', '....xxx....', '...xxxxx...', '..xxxxxxx..', '.xxxxxxxxx.', 'xxxxxxxxxxx', '.xxoxxxoxx.', '.xxxxxxxxx.', '.xxxxoxxxx.', '.xxxxoxxxx.', '...........'],
  tasche: ['....xxx....', '...x...x...', '...x...x...', '.xxxxxxxxx.', '.xxxxxxxxx.', '.xxoxxxoxx.', '.xxxoooxxx.', '.xxxxxxxxx.', '.xxxxxxxxx.', '..xxxxxxx..', '...........'],
  krume: ['...........', '...xxx.....', '..xxxxx.xx.', '.xxoxxx.xx.', '.xxxxxx....', '..xxxxoxx..', '...xx.xxxx.', '.xx...xxxx.', '.xx....xx..', '...........', '...........'],
};
/** Small signs drawn as pixels; `o` is a hole. */
export function icon(name: string, size = 22, cls = '') {
  const p = ICONS[name], svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 11 11'); svg.setAttribute('width', String(size)); svg.setAttribute('height', String(size)); svg.setAttribute('class', `nt-icon ${cls}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
  let d = ''; p.forEach((r, y) => { for (const m of r.matchAll(/x+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); e.setAttribute('fill', 'currentColor'); svg.append(e);
  return svg;
}
