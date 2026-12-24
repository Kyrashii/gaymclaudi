import type { Kind } from '../sim/data';
import { ICONS, type Icon } from './icons';

const faces = import.meta.glob<string>('../art/kopf-*.png', { query: '?url', import: 'default', eager: true });
export type Kid = Node | string | number | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string | number => k !== null && k !== undefined && k !== false && k !== '').map((k) => (typeof k === 'number' ? String(k) : k)));
  return e;
}
/** `size` in CSS pixels; the art is 22 high, so 22, 33 and 44 stay crisp. */
export function icon(name: string, size = 22) { const i = el('i', 'kb-icon'); i.style.setProperty('--i', String(Math.max(0, ICONS.indexOf(name as Icon)))); i.style.setProperty('--s', `${size}px`); return i; }
export function face(id: Kind | 'schnuffel', size = 56) { const f = el('i', 'kb-face'); f.style.backgroundImage = `url(${faces[`../art/kopf-${id}.png`]})`; f.style.setProperty('--s', `${size}px`); return f; }
export function button(cls: string, run: () => void, ...kids: Kid[]) { const b = el('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', run); return b; }
export const bar = (part: number, cls = '') => { const i = el('i'); i.style.width = `${Math.max(0, Math.min(1, part)) * 100}%`; return el('span', `kb-bar ${cls}`, i); };
export const stars = (list: boolean[], size = 22) => { const s = el('span', 'kb-stars', ...list.map((on) => icon(on ? 'stern' : 'sternleer', size))); s.setAttribute('aria-label', `${list.filter(Boolean).length} von ${list.length} Sternen`); return s; };
/** Every shared label needs a readable name for screen readers when it only shows a picture. */
export const named = <T extends HTMLElement>(e: T, label: string) => { e.setAttribute('aria-label', label); return e; };
