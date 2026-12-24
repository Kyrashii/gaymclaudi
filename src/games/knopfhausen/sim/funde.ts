import type { BauId } from './data';

/** Lost things for the collection. Each page unlocks something pretty for every village. */
export interface Fund { id: string; name: string; text: string }
export interface Page { name: string; gift: BauId; list: Fund[] }
const f = (id: string, name: string, text: string): Fund => ({ id, name, text });
export const PAGES: Page[] = [
  { name: 'Aus der Hosentasche', gift: 'soldat', list: [
    f('bonbon', 'Himbeerbonbon', 'Drei Wusel haben daran geleckt. Es ist kaum kleiner geworden.'), f('murmel', 'Katzenaugenmurmel', 'Guckt zurück, wenn man lange genug hineinschaut.'), f('schluessel', 'Kleiner Schlüssel', 'Passt nirgends. Trudi probiert es trotzdem jeden Abend.'),
    f('muenze', 'Glückscent', 'Einer allein kann ihn tragen. Zwei streiten sich, wer.'), f('radierer', 'Halber Radierer', 'Macht Fehler weg. Riecht nach Erdbeere und Mathe.'), f('klammer', 'Büroklammer', 'Sehr verbogen. Kora nennt es Kunst.'),
  ] },
  { name: 'Vom Küchentisch', gift: 'drache', list: [
    f('korken', 'Weinkorken', 'Schwimmt. Wurde schon dreimal zum Boot ernannt.'), f('loeffel', 'Zuckerlöffel', 'Darin sieht man sich verkehrt herum. Stundenlanger Spaß.'), f('nudel', 'Sternchennudel', 'Vom Himmel gefallen, sagt Fussel. Aus der Suppe, sagt Trudi.'),
    f('keks', 'Vergessener Keks', 'Hart wie Stein. Steht jetzt unter Denkmalschutz.'), f('deckel', 'Kronkorken', 'Der König von irgendwas muss sehr klein gewesen sein.'), f('ausstecher', 'Ausstechherz', 'Alles, was man hineinstellt, wird sofort lieber.'),
  ] },
  { name: 'Aus dem Kinderzimmer', gift: 'karussell', list: [
    f('wuerfel', 'Sechserwürfel', 'Zeigt immer die Drei. Vielleicht schläft er.'), f('puzzle', 'Letztes Puzzleteil', 'Irgendwo hat ein Bild ein Loch.'), f('reifen', 'Autoreifen', 'Rollt von allein, und zwar immer bergab und immer nachts.'),
    f('kreide', 'Straßenkreide', 'Damit kann man Sonnen malen, die nicht untergehen.'), f('stein', 'Roter Baustein', 'Tut großen Leuten weh, wenn sie drauftreten.'), f('pfeife', 'Trillerpfeife', 'Einmal gepfiffen. Das ganze Dorf stand in einer Reihe.'),
  ] },
  { name: 'Echte Schätze', gift: 'schneekugel', list: [
    f('ring', 'Rubinring', 'Prima Hüpfreifen.'), f('muschel', 'Meermuschel', 'Darin rauscht es. Der Wusel, der drin wohnt, sagt: Das bin nur ich.'), f('feder', 'Blaue Feder', 'Kora schwört, sie ist nicht von ihr. Sie wird dabei rot.'),
    f('perle', 'Mondperle', 'Leuchtet, wenn jemand lügt. Oder wenn der Mond scheint.'), f('kompass', 'Alter Kompass', 'Zeigt immer nach Hause.'), f('taler', 'Goldtaler', 'Mit Schokolade drin. Das darf Trudi nie erfahren.'),
  ] },
];
export const FUNDE = PAGES.flatMap((p) => p.list);
export const FUND_IDS = FUNDE.map((q) => q.id);
/** What full pages have unlocked. */
export const gifts = (found: readonly string[]): BauId[] => PAGES.filter((p) => p.list.every((q) => found.includes(q.id))).map((p) => p.gift);
/** What turns up next: mostly something new, and never the same thing twice in a row. */
export function turnUp(found: readonly string[], roll: () => number): Fund {
  const fresh = FUNDE.filter((q) => !found.includes(q.id)), l = fresh.length && roll() < 0.8 ? fresh : FUNDE.filter((q) => q.id !== found[found.length - 1]);
  return l[Math.floor(roll() * l.length) % l.length];
}
