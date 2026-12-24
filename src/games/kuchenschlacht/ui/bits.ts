import { CAKES, type CakeId } from '../orden';
import { TASTES, type GuestId, type Taste, type TowerId } from '../sim/data';
import { FIND_ORDER, type FindId } from '../sim/funde';
import { COOK_ORDER, type CookId } from '../sim/koch';
import type { StopKind } from '../sim/tour';
import { PERK_ORDER, type PerkId } from '../sim/zutaten';
import { ICONS, type Icon } from './icons';

/** Order of the frames in art/geraete.png (three each) and art/gaeste.png. */
export const TOOL_STRIP: TowerId[] = ['toaster', 'honig', 'muffin', 'pfeffer', 'eis', 'tee', 'nuss', 'dose', 'pudding', 'popcorn'];
export const GUEST_STRIP: GuestId[] = ['ameise', 'kaefer', 'schnecke', 'wespe', 'maus', 'raupe', 'falter', 'krebs', 'moewe', 'frosch', 'igel', 'waschbaer', 'fledermaus', 'pinguin', 'elch', 'dachs', 'krebsbaron', 'langfinger', 'brummbaer', 'hamster', 'ente', 'kueken', 'gespenst', 'koenigin'];
export type Kid = Node | string | number | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string | number => k !== null && k !== false && k !== undefined).map((k) => (typeof k === 'number' ? String(k) : k)));
  return e;
}
export const strip = (cls: string, i: number, size: number) => { const e = el('i', `ks-pic ${cls}`); e.style.setProperty('--i', String(i)); e.style.setProperty('--s', `${size}px`); return e; };
export const icon = (name: Icon, size = 24) => strip('icon', ICONS.indexOf(name), size);
export const tool = (id: TowerId, look: 0 | 1 | 2 = 0, size = 60) => strip('tool', TOOL_STRIP.indexOf(id) * 3 + look, size);
export const cakePic = (id: CakeId, size: number) => strip('cake', CAKES.indexOf(id), size);
export const face = (id: GuestId, size = 40) => strip('guest', GUEST_STRIP.indexOf(id), size);
export const cookPic = (id: CookId, size: number) => strip('cook', COOK_ORDER.indexOf(id), size);
export const perkPic = (id: PerkId, size: number) => strip('perk', PERK_ORDER.indexOf(id), size);
export const SKILL: Record<CookId, Icon> = { minka: 'wirbel', bruno: 'wuff', flora: 'eilig' };
export const nice = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
export const taste = (t: Taste, word = false) => el('span', `ks-taste ${t}`, icon(t, 24), word && TASTES[t].name);
export const starRow = (n: number, of = 3, size = 24) => { const e = el('span', 'ks-stars', ...Array.from({ length: of }, (_, i) => icon(i < n ? 'stern' : 'sternleer', size))); e.setAttribute('role', 'img'); e.ariaLabel = `${n} von ${of} Sternen`; return e; };
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** Order of the frames in art/halte.png; the van comes last. */
const STOP_STRIP: (StopKind | 'wagen')[] = ['fest', 'fein', 'markt', 'rast', 'frage', 'boss', 'wagen'];
export const stopPic = (id: StopKind | 'wagen', size: number) => strip('stop', STOP_STRIP.indexOf(id), size);
export const findPic = (id: FindId, size: number) => strip('find', FIND_ORDER.indexOf(id), size);
