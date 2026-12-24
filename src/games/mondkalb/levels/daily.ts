import type { Sketch } from '../sim/parse';
import DAYS from './days';

/** Day number in the player's own time zone, counted from 1970. */
export const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** The first day that has a puzzle, 1 December 2026. */
export const FIRST = Math.floor(Date.UTC(2026, 11, 1) / 864e5);
export const dateOf = (day: number) => new Date(day * 864e5);
/** 0 is Monday. */
export const weekday = (day: number) => (day + 3) % 7;
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const monthName = (m: number) => MONTHS[m];
export const dayName = (day: number) => { const d = dateOf(day); return `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]}`; };

/** What helps on boards from worlds the player may not have seen yet. */
const TIPS = ['', 'Kisten werfen Schatten. Geh dagegen, um sie zu schieben.', 'Sonnenblumen stehen nur im Licht auf.', 'Mondrunen wollen Schatten, Sonnenrunen Licht. Passt alles, geht das Tor auf.', 'Katzen laufen zum nächsten Sonnenfleck, wenn du die Sonne drehst.', 'Bohnen wachsen bei jeder Drehung, bei der sie im Licht stehen.', 'Die Sonne pustet Wolken von sich weg.', 'Du kannst die Sonne auch senken. Dann sind Schatten doppelt so lang.', 'Kristalle im Licht werfen einen Strahl um die Ecke.', 'Mondlöcher im Schatten führen zueinander.'];

export function daily(day: number): Sketch & { look: number } {
  const [look, sun, par, clouds, map] = DAYS[(((day + 3) % DAYS.length) + DAYS.length) % DAYS.length].split('|'), w = Number(look);
  return { name: dayName(day), look: w, sun: sun[0] as Sketch['sun'], low: sun.length > 1, dusk: w === 7, par: Number(par), clouds: (clouds.match(/../g) ?? []).map((c): [number, number] => [Number(c[0]), Number(c[1])]), map: map.replaceAll('_', ' ').replaceAll('/', '\n'), tip: TIPS[w] || undefined };
}
