import { GOODS, WAYS, bau, isWay, type Bundle, type Good, type Plan } from '../sim/data';
import type { World } from '../sim/world';
import { ICONS, PICTURES } from './icons';

const faces = import.meta.glob<string>('../art/held-*.png', { query: '?url', import: 'default', eager: true });
export type Kid = Node | string | number | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string | number => k !== null && k !== undefined && k !== false && k !== '').map((k) => (typeof k === 'number' ? String(k) : k)));
  return e;
}
/** Goal signs may also name a building. */
export function icon(name: string, size = 1) {
  const plan = name.startsWith('bau-') ? name.slice(4) : ICONS.includes(name) ? null : name === 'haus-1' ? 'haus' : name;
  if (plan) return pic(plan, size);
  const i = el('i', 'kh-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i;
}
export function pic(plan: string, size = 1.7) { const i = el('i', 'kh-icon pic'); i.style.setProperty('--i', String(Math.max(0, PICTURES.indexOf(plan)))); i.style.setProperty('--z', String(size)); return i; }
export const face = (who: string) => { const f = el('div', 'kh-face'); f.style.setProperty('--img', `url(${faces[`../art/held-${who}.png`]})`); return f; };
export const nice = (n: number) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const bar = (part: number, cls = '') => { const i = el('b'); i.style.width = `${Math.max(0, Math.min(1, part)) * 100}%`; return el('span', `kh-bar ${cls}`, i); };
/** Price tags; what is missing turns red. */
export function price(w: World, goods: Bundle, knopf = 0, have = true) {
  const chip = (sign: string, n: number, ok: boolean) => el('span', ok || !have ? '' : 'miss', icon(sign, 0.72), n);
  return el('span', 'kh-price', ...Object.entries(goods).map(([g, n]) => chip(g, n!, w.stock(g as Good) >= n!)), knopf > 0 && chip('knopf', knopf, w.s.knopf >= knopf));
}
export const costOf = (p: Plan): [Bundle, number] => (isWay(p) ? [WAYS[p].cost, WAYS[p].knopf] : [bau(p).cost, bau(p).knopf ?? 0]);
export const goodName = (g: Good) => GOODS[g].name;
