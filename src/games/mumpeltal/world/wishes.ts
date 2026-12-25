import type { SpeciesId } from '../data/species';
import type { ItemId } from '../data/items';
import type { Flags } from './builder';

/** What a wish may look at to tell whether it can be granted right now. */
export interface Pockets { flags: Flags; has(id: SpeciesId): boolean; count(id: ItemId): number }
export interface Wish {
  /** Flag `w:<id>`: nothing yet, 1 heard of it, 2 ready to tell, 9 granted. */
  id: string;
  /** Who asks, as `map:npc`. */
  from: string;
  name: string; place: string; title: string;
  /** What to do, for the diary. */
  text: (f: Flags) => string;
  thanks: string;
  when?: (f: Flags) => boolean;
  /** Everything is there; the bubble comes back. */
  ready: (p: Pockets) => boolean;
}
const any = (...ids: SpeciesId[]) => (p: Pockets) => ids.some((i) => p.has(i));
const told = (id: string) => (p: Pockets) => (p.flags[`w:${id}`] ?? 0) >= 2;
export const PARTS = ['kohle', 'ruebe', 'hut'] as const;

export const WISHES: Wish[] = [
  { id: 'post', from: 'knoepfingen:opa', name: 'Opa Zwirn', place: 'Knöpfingen', title: 'Ein Brief nach sechzig Jahren', when: (f) => !!f.rivale1, text: (f) => (f['w:post'] === 2 ? 'Bring Hildes Antwort zurück zu Opa Zwirn nach Knöpfingen.' : 'Bring den Brief zu Oma Hilde nach Flockenau, ganz oben in den Bergen.'), thanks: 'Zwirn und Hilde sehen sich jetzt wieder.', ready: told('post') },
  { id: 'trude', from: 'omas-haus:trude', name: 'Tante Trude', place: 'Knöpfingen', title: 'Drei schiefe Töne', text: () => 'Tante Trude möchte ein Zirpel sehen. Sie leben am Klatschmohnweg.', thanks: 'Abends summt es wieder in Trudes Stube.', ready: any('zirpel', 'fidelzirp') },
  { id: 'krume', from: 'haus-butter:baeckerin', name: 'Bäcker Krume', place: 'Butterbach', title: 'Der kalte Ofen', text: () => 'Bäcker Krume braucht jemanden mit viel Glut. Am Sonnenhang fliegen Kohlibris.', thanks: 'Der Ofen brennt bis Ostern.', ready: any('gluehmster', 'schmorster', 'kaminster', 'kohlibri', 'kolibrand') },
  { id: 'beeren', from: 'butterbach:muellerin', name: 'Müllerin Mehlinde', place: 'Butterbach', title: 'Beerenkuchen', when: (f) => !!f.muffin, text: () => 'Bring Mehlinde sechs Waldbeeren.', thanks: 'Der erste Kuchen war nach vier Minuten weg.', ready: (p) => p.count('beere') >= 6 },
  { id: 'teddy', from: 'butterbach:junge', name: 'Henner', place: 'Butterbach', title: 'Brummi ist weg', when: (f) => !!f.note1, text: (f) => (f['w:teddy'] === 2 ? 'Du hast Brummi gefunden! Bring ihn Henner nach Butterbach.' : 'Henner hat seinen Teddy im Raschelwald verloren, irgendwo bei den Pilzen im Westen.'), thanks: 'Brummi verlässt das Haus nur noch angeleint.', ready: told('teddy') },
  { id: 'schluessel', from: 'sonnenhang:hirte', name: 'Hirtin Heide', place: 'Sonnenhang', title: 'Der verlorene Schlüssel', when: (f) => !!f['t:sonnenhang:hirte'], text: (f) => (f['w:schluessel'] === 2 ? 'Bring Heide ihren Schlüssel zurück.' : 'Die Munkel wissen, wo Heides Schlüssel liegt. Freunde dich mit einem an und such unten am Sonnenhang.'), thanks: 'Der Schlüssel hängt jetzt an einer Glocke.', ready: told('schluessel') },
  { id: 'fee', from: 'moewenmund:fee', name: 'Fee', place: 'Möwenmund', title: 'Unterm Schirm', text: () => 'Fee möchte ein Schirmel sehen. Sie treiben an der Kieselküste.', thanks: 'Fee übt jetzt Schweben.', ready: any('schirmel', 'quallerina') },
  { id: 'hein', from: 'moewenmund:fischer', name: 'Fischer Hein', place: 'Möwenmund', title: 'Musik für die Fische', when: (f) => !!f.horn, text: () => 'Fischer Hein glaubt, dass Fische Glocken mögen. Bring ein Bimmelzick mit.', thanks: 'Hein fängt nichts mehr, aber alle hören zu.', ready: any('bimmelzick', 'glockenbock') },
  { id: 'pina', from: 'glimmstein:pina', name: 'Pina', place: 'Glimmstein', title: 'Schleim mit Glitzer', text: () => 'Pina glaubt nicht an Kristallschnecken. In der Brummhöhle leben Schnecksel.', thanks: 'Pinas Socken glitzern immer noch.', ready: any('schnecksel', 'kristallux') },
  { id: 'witz', from: 'glimmstein:schmied', name: 'Geselle Amboss', place: 'Glimmstein', title: 'Esse soll lachen', when: (f) => !!f.note3, text: (f) => (f['w:witz'] === 2 ? 'Sie hat gelacht! Erzähl es Geselle Amboss.' : 'Erzähl Schmiedin Esse in ihrer Gilde einen Witz. Sie mag es kurz.'), thanks: 'Der Tag, an dem Esse lachte, ist jetzt ein Feiertag.', ready: told('witz') },
  { id: 'hilde', from: 'flockenau:hilde', name: 'Oma Hilde', place: 'Flockenau', title: 'Der Retter mit den langen Ohren', text: () => 'Oma Hilde möchte ein Lawinchen sehen. Am Windkamm hüpfen viele.', thanks: 'Die Ohrenwärmer sind fertig.', ready: any('lawinchen', 'frostlampe') },
  { id: 'schnee', from: 'flockenau:schlitt', name: 'Mats', place: 'Flockenau', title: 'Ein Mumpel aus Schnee', text: (f) => { const names = { kohle: 'Kohle aus Glimmstein', ruebe: 'eine Rübe aus Butterbach', hut: 'ein Hut, den der Wind am Windkamm verloren hat' }, open = PARTS.filter((p) => !f[`ding:${p}`]).map((p) => names[p]); return open.length ? `Für Mats’ Schneemumpel fehlt noch: ${open.join(', ')}.` : 'Alles beisammen! Zurück zu Mats nach Flockenau.'; }, thanks: 'Er steht am Eis und schmilzt nie.', ready: (p) => !!p.flags['w:schnee'] && PARTS.every((x) => p.flags[`ding:${x}`]) },
];
export const granted = (f: Flags, id: string) => f[`w:${id}`] === 9;
/** The bubble above someone: a new wish, or one that can be granted now. */
export function bubble(p: Pockets, from: string): 'neu' | 'bereit' | null {
  if (from === 'mumpelwiese:masche' && p.flags.masche && !p.flags.heim) return 'neu';
  const w = WISHES.find((x) => x.from === from); if (!w || granted(p.flags, w.id) || (w.when && !w.when(p.flags))) return null;
  if (!p.flags[`w:${w.id}`]) return 'neu';
  return w.ready(p) ? 'bereit' : null;
}
