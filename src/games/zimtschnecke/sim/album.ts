/** Small wishes for one day and the sticker album for all of them. */
import type { Rng } from '@kit/math';
import type { Progress } from '../progress';
import { DISH_IDS, KINDS, PLACE_ORDER, TAGS, dish, furniture, rankOf, type DishId, type FurnitureId, type PlaceId, type Tag, type ToppingId } from './data';
import type { DayStats } from './day';
import { TALES } from './geschichten';
import { PART_COUNT } from './haus';
import { FUN_IDS } from './trubel';

export type WishKey = 'served' | 'calm' | 'perfect' | 'streak' | 'tops' | 'magic' | 'parcels' | 'greeted' | 'dish' | 'tag';
export interface Wish { key: WishKey; n: number; dish?: DishId; tag?: Tag; pay: number }

export function wishHave(w: Wish, s: DayStats): number {
  const have = { served: s.served, calm: s.angry ? 0 : s.served, perfect: s.perfect, streak: s.best, tops: s.tops, magic: s.magic, parcels: s.parcels ?? 0, greeted: s.greeted ?? 0, dish: s.dishes[w.dish!] ?? 0, tag: s.tags[w.tag!] ?? 0 }[w.key];
  return Math.min(w.n, have);
}
export const wishText = (w: Wish): string => ({
  served: `${w.n} Teller servieren`, calm: `${w.n} Teller ohne Ärger`, perfect: `${w.n} perfekte Teller`, streak: `${w.n} perfekte in Folge`, tops: `${w.n}-mal etwas obendrauf`, magic: w.n > 1 ? `${w.n}-mal Zimtzauber` : 'Zimtzauber zünden',
  parcels: w.n > 1 ? `${w.n} Postpakete packen` : 'Ein Postpaket packen', greeted: `${w.n} Gäste begrüßen`, dish: `${w.n}-mal ${w.dish ? dish(w.dish).name : ''}`, tag: `${w.n}-mal ${w.tag ? TAGS[w.tag] : ''}`,
})[w.key];
export const wishIcon = (w: Wish): string => (w.key === 'dish' ? `m-${w.dish}` : w.key === 'tag' ? `m-${DISH_IDS.find((d) => dish(d).tags[0] === w.tag) ?? 'kaffee'}` : { served: 'haken', calm: 'herz', perfect: 'stern', streak: 'hase-s', tops: 'c-beeren', magic: 'nelke', parcels: 'paketzu', greeted: 'hand' }[w.key]);

/** Three wishes the coming day can really grant. */
export function makeWishes(rng: Rng, o: { day: number; level: number; menu: DishId[]; toppings: ToppingId[] }): Wish[] {
  if (o.day < 2) return [];
  const { level } = o, size = 6 + level * 1.15, r = (x: number) => Math.max(1, Math.round(x * rng.range(0.85, 1.1))), base = 6 + level * 2 + level * level * 0.35;
  const pay = (f: number) => Math.round((base * f) / 5) * 5 || 5, id = rng.pick(o.menu), tag = rng.pick([...new Set(o.menu.flatMap((d) => dish(d).tags as Tag[]))]), share = o.menu.length;
  const all: Wish[] = [
    { key: 'served', n: r(size * 0.9), pay: pay(1) }, { key: 'calm', n: r(size * 0.7), pay: pay(1.2) }, { key: 'perfect', n: r(size * 0.6), pay: pay(1.2) }, { key: 'streak', n: r(Math.min(16, 4 + level * 0.5)), pay: pay(1.4) },
    { key: 'dish', dish: id, n: Math.max(2, r((size / share) * 0.75)), pay: pay(0.9) }, { key: 'tag', tag, n: Math.max(2, r(size * 0.3)), pay: pay(0.9) }, { key: 'greeted', n: r(Math.min(10, 3 + level * 0.3)), pay: pay(0.8) },
  ];
  if (o.toppings.length) all.push({ key: 'tops', n: r(size * 0.35), pay: pay(1) });
  if (level > 2) all.push({ key: 'magic', n: level > 12 ? 2 : 1, pay: pay(1) });
  if (level > 2 && o.day > 3) all.push({ key: 'parcels', n: level > 13 ? 2 : 1, pay: pay(1.3) });
  return rng.shuffle(all).slice(0, 3);
}

/* ------------------------------------------------ album */
export interface Sticker { id: string; name: string; text: string; pic: string; n: number; have(p: Progress): number; pay: number }
const total = (key: keyof Progress['data']['totals']) => (p: Progress) => p.data.totals[key];
const masters = (p: Progress) => DISH_IDS.filter((d) => rankOf(p.data.served[d] ?? 0) >= 5).length;
const place = (id: PlaceId) => (p: Progress) => Number(PLACE_ORDER.indexOf(p.data.far) >= PLACE_ORDER.indexOf(id));
const st = (id: string, pic: string, name: string, text: string, n: number, have: Sticker['have'], pay: number): Sticker => ({ id, pic, name, text, n, have, pay });
export const STICKERS: Sticker[] = [
  st('teller1', 'd-kaffee', 'Eingeschenkt', '50 Teller serviert', 50, total('served'), 40), st('teller2', 'd-kakao', 'Stammtisch', '250 Teller serviert', 250, total('served'), 200), st('teller3', 'd-schnuppe', 'Halbe Welt satt', '1.000 Teller serviert', 1000, total('served'), 1200), st('teller4', 'd-regenbogen', 'Ganze Welt satt', '3.000 Teller serviert', 3000, total('served'), 6000),
  st('perfekt1', 'stern', 'Goldenes Händchen', '100 perfekte Teller', 100, total('perfect'), 120), st('perfekt2', 'd-lebkuchen', 'Goldene Pfote', '500 perfekte Teller', 500, total('perfect'), 900), st('perfekt3', 'i-urkunde', 'Pures Gold', '1.500 perfekte Teller', 1500, total('perfect'), 4000),
  st('serie1', 'hase-s', 'Lauf!', '10 perfekte in Folge', 10, (p) => p.data.best.streak, 80), st('serie2', 'd-mondkuchen', 'Kein Halten', '25 perfekte in Folge', 25, (p) => p.data.best.streak, 600), st('serie3', 'i-mondlampe', 'Wie im Traum', '50 perfekte in Folge', 50, (p) => p.data.best.streak, 3000),
  st('post1', 'paketzu', 'Gut verpackt', '3 Postpakete gepackt', 3, total('parcels'), 100), st('post2', 'taube', 'Flugpost', '20 Postpakete gepackt', 20, total('parcels'), 900), st('post3', 'paket', 'Postamt', '60 Postpakete gepackt', 60, total('parcels'), 4500),
  st('wunsch1', 'herz', 'Wunschlos', '10 Tageswünsche erfüllt', 10, total('wishes'), 150), st('wunsch2', 'i-kristall', 'Gute Fee', '50 Tageswünsche erfüllt', 50, total('wishes'), 1500), st('wunsch3', 'i-planeten', 'Sternschnuppe', '120 Tageswünsche erfüllt', 120, total('wishes'), 5000),
  st('gruss1', 'hand', 'Moin!', '25 Gäste begrüßt', 25, total('greeted'), 80), st('gruss2', 'maus-s', 'Bestes Gedächtnis', '200 Gäste begrüßt', 200, total('greeted'), 1200),
  st('zauber1', 'nelke', 'Zimt liegt in der Luft', '10-mal Zimtzauber', 10, total('magic'), 150), st('zauber2', 'i-gluehglas', 'Große Zauberin', '75-mal Zimtzauber', 75, total('magic'), 2500),
  st('oben1', 'jar-sahne', 'Sahnehäubchen', '100-mal etwas obendrauf', 100, total('tops'), 150), st('oben2', 'jar-sterne', 'Türmchenbauer', '800-mal etwas obendrauf', 800, total('tops'), 2200),
  st('ruhe', 'i-kruemelkissen', 'Alle glücklich', '10 Tage ohne enttäuschten Gast', 10, total('flawless'), 700),
  st('bucht', 'z-bucht', 'Meeresluft', 'Möwenbucht erreicht', 1, place('bucht'), 100), st('stadt', 'z-stadt', 'Lichtermeer', 'Laternenstadt erreicht', 1, place('stadt'), 300), st('berg', 'z-berg', 'Gipfelschnecke', 'Flockenberg erreicht', 1, place('berg'), 800), st('sterne', 'z-sterne', 'Über den Wolken', 'Sterneninsel erreicht', 1, place('sterne'), 1500), st('blueten', 'z-blueten', 'Nach Hause', 'Blütental erreicht', 1, place('blueten'), 4000),
  st('freund1', 'maus-f-s', 'Beste Freunde', 'Ein Stammgast mit vier Herzen', 1, (p) => KINDS.filter((k) => p.hearts(k) >= 4).length, 300), st('freund2', 'baer-f-s', 'Große Familie', 'Acht Stammgäste mit vier Herzen', 8, (p) => KINDS.filter((k) => p.hearts(k) >= 4).length, 3500),
  st('buch1', 'ic-karte', 'Kochbuch', '12 Rezepte gelernt', 12, (p) => p.data.recipes.length, 300), st('buch2', 'd-kirsch', 'Dickes Kochbuch', 'Alle Rezepte gelernt', DISH_IDS.length, (p) => p.data.recipes.length, 8000),
  st('meister1', 'd-schnecke', 'Meisterwerk', 'Ein Rezept mit fünf Sternen', 1, masters, 800), st('meister2', 'd-galaxie', 'Meisterküche', 'Fünf Rezepte mit fünf Sternen', 5, masters, 5000),
  st('haus1', 'd-haus', 'Hauskonditorei', '30-mal deine Haustorte', 30, (p) => p.data.served.haus ?? 0, 400), st('haus2', 'nelke', 'Meisterstück', 'Alle Zutaten für die Haustorte', PART_COUNT, (p) => p.data.house.own.length, 15000),
  st('fest1', 'i-pokal_wald', 'Festlich', 'Eine Medaille bei einem Fest', 1, (p) => Object.values(p.data.medals).filter((m) => m! > 0).length, 300), st('fest2', 'i-pokal_sterne', 'Goldkehlchen', 'Gold bei allen sechs Festen', 6, (p) => Object.values(p.data.medals).filter((m) => m === 3).length, 12000),
  st('schwung', 'kellner', 'Fünf auf einen Streich', 'Fünf Teller in einem Schwung', 5, (p) => p.data.best.combo, 500),
  st('nacht1', 'i-nachtlaterne', 'Nachteule', 'Runde 6 im Mitternachtscafé', 6, (p) => p.data.night.round, 600), st('nacht2', 'i-mondsofa', 'Bis der Hahn kräht', 'Runde 12 im Mitternachtscafé', 12, (p) => p.data.night.round, 5000), st('nacht3', 'eule-s', 'Schlaflos', '500 Teller um Mitternacht', 500, (p) => p.data.night.plates, 3000),
  st('plausch', 'ic-freunde', 'Große Runde', 'Alle Geschichten nach Ladenschluss gehört', TALES.length, (p) => p.data.tales.length, 4000),
  st('trubel1', 'kueken', 'Schnelle Pfoten', '5 Überraschungen gemeistert', 5, total('fun'), 150), st('trubel2', 'elster', 'Nichts entgeht dir', '50 Überraschungen gemeistert', 50, total('fun'), 3000), st('trubel3', 'goldfalter', 'Immer was los', 'Jede Art von Überraschung erlebt', FUN_IDS.length, (p) => p.data.met.length, 600),
  st('schule1', 'kl-wald-1', 'Lehrmeisterin', 'Ein Schneckenkind trägt ein Zelt', 1, (p) => Object.keys(p.data.pupils).length, 200), st('schule2', 'kl-blueten-3', 'Sieben auf einen Streich', 'Alle sechs Schneckenkinder tragen ein Café', 6, (p) => Object.values(p.data.pupils).filter((n) => n === 3).length, 15000),
  st('kasse', 'talerberg', 'Klingeling', '3.000 Taler an einem Tag', 3000, (p) => p.data.best.coins, 1000), st('heim', 'i-sofa', 'Wohlfühlort', '100 Gemütlichkeit', 100, (p) => p.cosy, 800),
];
/** Stickers needed for each present. */
export const TROPHIES: [n: number, gift: FurnitureId][] = [[8, 'globus'], [20, 'karussell'], [36, 'zuckerturm']];
export const trophyName = (id: FurnitureId) => furniture(id).name;
