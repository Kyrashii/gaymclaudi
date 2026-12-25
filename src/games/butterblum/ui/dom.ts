import { ITEMS } from '../sim/data';
import { PERSON_IDS, type PersonId } from '../sim/people';
import { ICONS } from './icons';

const faces = import.meta.glob<string>('../art/held-*.png', { query: '?url', import: 'default', eager: true });
export type Kid = Node | string | number | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string | number => k !== null && k !== undefined && k !== false && k !== '').map((k) => (typeof k === 'number' ? String(k) : k)));
  return e;
}
export function icon(name: string, size = 1) { const i = el('i', 'bb-icon'); i.style.setProperty('--i', String(Math.max(0, ICONS.indexOf(name)))); i.style.setProperty('--z', String(size)); return i; }
/** Picture of a good; seeds and jars carry their fruit as a small second picture. */
export function thing(id: string, size = 1) {
  if (id[0] === '#') return icon({ '#fisch': 'rotauge', '#gericht': 'topf' }[id] ?? 'frage', size);
  const it = ITEMS[id], i = icon(it.icon, size);
  if (it.of) i.append(icon(it.of, size));
  return i;
}
export const nameOf = (id: string) => (id[0] === '#' ? ({ '#fisch': 'Fische', '#gericht': 'Gerichte' }[id] ?? id) : ITEMS[id].name);
/** Plurals that differ from the singular. */
const MANY: Record<string, string> = { kartoffel: 'Kartoffeln', trittstein: 'Trittsteine', tulpe: 'Tulpen', erdbeere: 'Erdbeeren', tomate: 'Tomaten', spargel: 'Stangen Spargel', paprika: 'Paprikas', rotebete: 'Rote Beten', lauch: 'Stangen Lauch', kirsche: 'Kirschen', pfirsich: 'Pfirsiche', apfel: 'Äpfel', mandarine: 'Mandarinen',  mais: 'Maiskolben', sonnenblume: 'Sonnenblumen', melone: 'Melonen', karotte: 'Karotten', aubergine: 'Auberginen', traube: 'Trauben', kuerbis: 'Kürbisse', schneerose: 'Schneerosen', frostbeere: 'Frostbeeren', sternruebe: 'Sternrüben', gruenkohl: 'Köpfe Grünkohl', rotauge: 'Rotaugen', barsch: 'Barsche', forelle: 'Forellen', goldfisch: 'Goldfische', hecht: 'Hechte', lachs: 'Lachse', wels: 'Welse', aal: 'Aale', eisfisch: 'Eisfische', scholle: 'Schollen', tintenfisch: 'Tintenfische', mondfisch: 'Mondfische', himbeere: 'Himbeeren', kleeblatt: 'Kleeblätter', steinpilz: 'Steinpilze', haselnuss: 'Haselnüsse', kastanie: 'Kastanien', eisblume: 'Eisblumen', muschel: 'Muscheln', bernstein: 'Bernsteine', ei: 'Eier', entenei: 'Enteneier', stein: 'Steine', kristall: 'Kristalle', bank: 'Gartenbänke', gartenlampe: 'Gartenlampen', vogelhaus: 'Vogelhäuser', stoffballen: 'Stoffballen', pizza: 'Pizzen', wolle: 'Knäuel Wolle', milch: 'Flaschen Milch', amethyst: 'Amethyste', rubin: 'Rubine', mondstein: 'Mondsteine', leuchtpilz: 'Leuchtpilze' };
export const counted = (id: string, n: number) => `${n} ${n === 1 ? ITEMS[id].name : MANY[id] ?? ITEMS[id].name}`;
export function face(id: PersonId | 'pip' | 'katze' | 'otto') { const f = el('div', 'bb-face'); f.style.setProperty('--img', `url(${faces[`../art/held-${id}.png`]})`); return f; }
export const hearts = (n: number, size = 0.75) => el('span', 'bb-hearts', ...[0, 1, 2, 3, 4].map((i) => icon(i < n ? 'herz' : 'herz-leer', size)));
export const bar = (part: number) => { const i = el('i'); i.style.width = `${Math.max(0, Math.min(1, part)) * 100}%`; return el('div', 'bb-bar', i); };
export const nice = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const gifts = (g: Record<string, number>, money = 0) => el('div', 'bb-gifts', money > 0 && el('span', '', icon('taler', 0.85), `+${nice(money)}`), ...Object.entries(g).map(([id, n]) => el('span', '', thing(id), n > 1 ? counted(id, n) : ITEMS[id].name)));
export const PEOPLE_ORDER = PERSON_IDS;
