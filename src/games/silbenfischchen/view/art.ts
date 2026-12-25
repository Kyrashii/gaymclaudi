import { COMPOUNDS, PICTURES } from '../sim/lists';
import { LOOKS, PEOPLE, type Look, type Who } from '../seiten/leute';
import figuren from '../art/figuren.png?url';
import huete from '../art/huete.png?url';
import zeichen from '../art/zeichen.png?url';

const strips = import.meta.glob('../art/dinge-*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const THING = 56, BODY = 72, SIGN = 26, PER = 40;
const index = new Map([...PICTURES, ...COMPOUNDS].map((w, i) => [w, i]));
export const SIGNS = ['undo', 'hint', 'star', 'nostar', 'ear', 'crown', 'lock', 'album', 'ladder', 'calendar', 'hat', 'loose', 'own', 'cut', 'shake', 'home', 'glue', 'heart', 'nail', 'flame'] as const;
export type Sign = (typeof SIGNS)[number];

interface Strip { url: string; size: number; frames: number; img: HTMLImageElement }
const strip = async (url: string, size: number): Promise<Strip> => { const img = new Image(); img.src = url; await img.decode(); return { url, size, frames: img.width / size, img }; };
let things: Strip[] = [], people!: Strip, hats!: Strip, signs!: Strip;
export async function loadArt() {
  const names = Object.keys(strips).sort();
  [people, hats, signs, ...things] = await Promise.all([strip(figuren, BODY), strip(huete, BODY), strip(zeichen, SIGN), ...names.map((n) => strip(strips[n], THING))]);
}

type Frame = HTMLCanvasElement;
const cache = new Map<string, Frame>();
export const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
/** One frame with a rim of white paper, like cut out with scissors. */
function cut(key: string, s: Strip, frame: number, top?: Strip, topFrame = 0): Frame {
  const known = cache.get(key);
  if (known) return known;
  const n = s.size + 2, [c, g] = sheet(n, n), [m, p] = sheet(n, n);
  const paint = (q: CanvasRenderingContext2D, x: number, y: number) => { q.drawImage(s.img, frame * s.size, 0, s.size, s.size, x, y, s.size, s.size); if (top) q.drawImage(top.img, topFrame * top.size, 0, top.size, top.size, x, y, top.size, top.size); };
  for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) paint(p, x, y);
  p.globalCompositeOperation = 'source-in'; p.fillStyle = '#fffaf0'; p.fillRect(0, 0, n, n);
  g.drawImage(m, 0, 0); paint(g, 1, 1);
  cache.set(key, c);
  return c;
}
export const drawable = (w: string) => index.has(w);
export function thing(w: string, blink = false): Frame | null { const i = index.get(w); return i === undefined ? null : cut(`${w}${blink ? 1 : 0}`, things[Math.floor(i / PER)], (i % PER) * 2 + (blink ? 1 : 0)); }
export function person(who: Who, look: Look, hat = -1): Frame { const f = PEOPLE.indexOf(who) * LOOKS.length + LOOKS.indexOf(look), h = who === 'silbe' ? hat : -1; return cut(`${who}${look}${h}`, people, f, h >= 0 ? hats : undefined, h); }
/** The shadow of a wanted thing, at half size for the bubble. */
export function shade(w: string, colour = '#6d5a86'): Frame {
  const key = `?${w}${colour}`, known = cache.get(key);
  if (known) return known;
  const src = thing(w)!, [c, g] = sheet(29, 29); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, 29, 29);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, 29, 29); cache.set(key, c); return c;
}
export function small(w: string): Frame { const key = `s${w}`, known = cache.get(key); if (known) return known; const [c, g] = sheet(29, 29); g.imageSmoothingEnabled = false; g.drawImage(thing(w)!, 0, 0, 29, 29); cache.set(key, c); return c; }
export const sign = (s: Sign): Frame => cut(`#${s}`, signs, SIGNS.indexOf(s));

/** The pixel font at its true size without soft edges. */
export function text(t: string, colour = '#4a3350'): Frame {
  const key = `"${t}${colour}`, known = cache.get(key);
  if (known) return known;
  const font = '12.1px Jersey, sans-serif', [c, g] = sheet(2, 2); g.font = font;
  c.width = Math.ceil(g.measureText(t).width) + 2; c.height = 15; g.font = font; g.fillStyle = colour; g.textBaseline = 'alphabetic'; g.fillText(t, 1, 11);
  const d = g.getImageData(0, 0, c.width, c.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 120 ? 255 : 0; g.putImageData(d, 0, 0);
  cache.set(key, c); return c;
}

/* ------------------------------------------------------------- the same pictures in HTML */
const span = (s: Strip, frame: number, px: number, cls = '') => `<i class="sf-pic ${cls}" style="width:${px}px;height:${px}px;background-image:url(${s.url});background-size:${s.frames * px}px ${px}px;background-position:${-frame * px}px 0"></i>`;
export const picHtml = (w: string, px = 56, cls = '') => { const i = index.get(w)!; return span(things[Math.floor(i / PER)], (i % PER) * 2, px, cls); };
export const bodyHtml = (who: Who, look: Look = 'da', px = 72, hat = -1) => `<span class="sf-body" style="width:${px}px;height:${px}px">${span(people, PEOPLE.indexOf(who) * LOOKS.length + LOOKS.indexOf(look), px)}${hat >= 0 ? span(hats, hat, px) : ''}</span>`;
export const hatHtml = (hat: number, px = 72) => span(hats, hat, px);
export const signHtml = (s: Sign, px = 26) => span(signs, SIGNS.indexOf(s), px, 'sf-sign');
/** Left edge and top of every head, so that small people are not cut off in the portrait. */
const HEADS: Record<Who, [number, number]> = { silbe: [-13, -6], eckbert: [-14, -8], dackel: [-2, -22], frage: [-14, -6], ausruf: [-12, -9], punkt: [-10, -20], komma: [-10, -10], klammer: [-10, -17], gans: [-10, -9] };
export const faceHtml = (who: Who, look: Look = 'da', hat = -1) => `<span style="position:absolute;left:${HEADS[who][0]}px;top:${hat >= 0 ? 0 : HEADS[who][1]}px">${bodyHtml(who, look, 72, hat)}</span>`;
