import type { AtlasJson } from '@kit';
import { EXTRA, type Kind } from '../sim/data';

type Kid = Node | string | number | null | undefined | false;
/** `h('div.a.b', { onclick }, ...)`. Text goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('--')) el.style.setProperty(k, String(v));
    else if (k.startsWith('on') || k === 'disabled') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat().filter((x): x is Node | string | number => x !== null && x !== undefined && x !== false).map((x) => (typeof x === 'number' ? String(x) : x)));
  return el;
}
export const button = (cls: string, label: Kid | Kid[], run: () => void, props: Record<string, unknown> = {}) => { const b = h('button', { type: 'button', onclick: run, ...props }, label); b.className = cls; return b; };

let atlas: AtlasJson;
const live = new Set<{ el: HTMLElement; sheet: string; clip: string; z: number }>();
export const useAtlas = (a: AtlasJson, url: string, root: HTMLElement) => { atlas = a; root.style.setProperty('--atlas', `url("${url}")`); };
function put(el: HTMLElement, sheet: string, clip: string, t: number) {
  const s = atlas.sheets[sheet].clips, c = s[clip] ?? Object.values(s)[0], f = c.frames[0][Math.floor(t * c.fps) % c.frames[0].length] * 6, [x, y, w, hh] = atlas.frames.slice(f, f + 4);
  el.style.setProperty('--x', String(x)); el.style.setProperty('--y', String(y)); el.style.setProperty('--w', String(w)); el.style.setProperty('--h', String(hh));
}
/** A picture out of the atlas. `z` counts in game pixels, so everything keeps the same grain. */
export function pic(sheet: string, z = 1, clip = '', dark = false) {
  const el = h('i.ho-pic', { '--z': z, 'aria-hidden': 'true' });
  if (dark) el.classList.add('dark');
  put(el, sheet, clip, 0);
  if (clip) live.add({ el, sheet, clip, z });
  return el;
}
/** As large as fits into w × h game pixels. */
export function fit(sheet: string, w: number, h: number) { const el = pic(sheet), f = (k: string) => Number(el.style.getPropertyValue(k)); el.style.setProperty('--z', String(Math.min(1, w / f('--w'), h / f('--h')))); return el; }
let last = 0;
/** Moves the figures in the menus. */
export function animate(t: number) {
  if (t - last < 0.08 && t >= last) return;
  last = t;
  for (const l of live) if (l.el.isConnected) put(l.el, l.sheet, l.clip, t); else if (l.el.dataset.seen) live.delete(l); else l.el.dataset.seen = '1';
}
export const sheetOf = (k: Kind, l: number) => `g-${k}-${l}`;
export const thing = (k: Kind, l: number, z = 1, dark = false) => pic(sheetOf(k, l), z, '', dark);
export const price = (n: number) => h('span.ho-price', null, pic('m-taler-1', 0.8), fmt(n));
export const fmt = (n: number) => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export const isExtra = (k: Kind) => k in EXTRA;
export const plural = (n: number, one: string, many: string) => `${fmt(n)} ${n === 1 ? one : many}`;
