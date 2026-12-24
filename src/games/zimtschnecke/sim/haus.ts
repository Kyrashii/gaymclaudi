/** Nelke's own cake: the player picks shape, glaze and crown, and gives it a name. */
import { dish, type Tag } from './data';

export type FormId = 'torte' | 'donut' | 'cupcake' | 'eclair' | 'herz' | 'haeuschen';
export type GlazeId = 'erdbeer' | 'schoko' | 'minze' | 'karamell' | 'zitrone' | 'nougat' | 'nacht' | 'gold';
export type DecoId = 'kirsche' | 'herzchen' | 'stern' | 'bluete' | 'keks' | 'zimta' | 'falter' | 'krone';
export interface House { name: string; form: FormId; glaze: GlazeId; deco: DecoId; own: string[] }
interface Part { name: string; cost: number; price: number }

/** `top` is where the crown sits, in the unit of the food models. */
export const FORMS: Record<FormId, Part & { top: number }> = {
  torte: { name: 'Törtchen', cost: 0, price: 0, top: 0.5 }, donut: { name: 'Donut', cost: 300, price: 2, top: 0.4 }, cupcake: { name: 'Cupcake', cost: 900, price: 5, top: 0.84 },
  eclair: { name: 'Éclair', cost: 2600, price: 9, top: 0.42 }, herz: { name: 'Herztorte', cost: 7000, price: 14, top: 0.5 }, haeuschen: { name: 'Schneckhaus', cost: 16000, price: 20, top: 0.86 },
};
export const GLAZES: Record<GlazeId, Part & { tags: [Tag, Tag]; color: string }> = {
  erdbeer: { name: 'Erdbeere', cost: 0, price: 0, tags: ['frucht', 'creme'], color: '#ff94ac' }, schoko: { name: 'Schokolade', cost: 0, price: 0, tags: ['creme', 'warm'], color: '#8a5038' },
  minze: { name: 'Minze', cost: 400, price: 2, tags: ['kalt', 'creme'], color: '#a2e6cc' }, karamell: { name: 'Karamell', cost: 1000, price: 4, tags: ['warm', 'knusper'], color: '#eda24a' },
  zitrone: { name: 'Zitrone', cost: 2200, price: 6, tags: ['frucht', 'kalt'], color: '#ffe672' }, nougat: { name: 'Nougat', cost: 5000, price: 8, tags: ['knusper', 'creme'], color: '#cda078' },
  nacht: { name: 'Sternenhimmel', cost: 10000, price: 11, tags: ['zauber', 'kalt'], color: '#7a6ae0' }, gold: { name: 'Blattgold', cost: 22000, price: 14, tags: ['zauber', 'warm'], color: '#ffcf4a' },
};
export const DECOS: Record<DecoId, Part> = {
  kirsche: { name: 'Kirsche', cost: 0, price: 0 }, herzchen: { name: 'Herz', cost: 150, price: 1 }, stern: { name: 'Stern', cost: 500, price: 3 }, bluete: { name: 'Blüte', cost: 1300, price: 5 },
  keks: { name: 'Keks', cost: 3000, price: 7, }, zimta: { name: 'Mini-Zimta', cost: 6500, price: 9 }, falter: { name: 'Schmetterling', cost: 13000, price: 12 }, krone: { name: 'Krone', cost: 30000, price: 16 },
};
export const PARTS = { form: FORMS, glaze: GLAZES, deco: DECOS } as const;
export type PartKind = keyof typeof PARTS;
export const partKeys = (k: PartKind) => Object.keys(PARTS[k]) as string[];
export const partOf = (k: PartKind, id: string): Part => (PARTS[k] as Record<string, Part>)[id];
export const ownsPart = (h: House, k: PartKind, id: string) => !partOf(k, id).cost || h.own.includes(`${k}:${id}`);
export const PART_COUNT = Object.values(PARTS).reduce((n, p) => n + Object.values(p).filter((x) => x.cost).length, 0);

export const NAMES = ['Nelkes Traum', 'Krümelkuss', 'Zimtas Liebling', 'Wolkenbiss', 'Schleckerschneck', 'Pfotenglück', 'Sonntagswunder', 'Knusperzauber', 'Herzhüpfer', 'Mondkrümel', 'Kuschelhappen', 'Glücksbissen'];
export const FRESH_HOUSE: House = { name: 'Nelkes Traum', form: 'torte', glaze: 'erdbeer', deco: 'kirsche', own: [] };
export const NAME_MAX = 18;
/** What the pictures and models show right now. */
export const look = { form: FRESH_HOUSE.form, glaze: FRESH_HOUSE.glaze, deco: FRESH_HOUSE.deco };
export const housePrice = (h: Pick<House, 'form' | 'glaze' | 'deco'>) => 12 + FORMS[h.form].price + GLAZES[h.glaze].price + DECOS[h.deco].price;
/** There is one house cake at a time, so its dish entry simply changes with it. */
export function bakeHouse(h: House) {
  look.form = h.form; look.glaze = h.glaze; look.deco = h.deco;
  Object.assign(dish('haus'), { name: h.name, price: housePrice(h), tags: GLAZES[h.glaze].tags });
}
