/** Everything Bommel can carry home. The order is the order of the frames in the art, so only add at the end. */
export const TREATS = ['keks', 'kaese', 'erdbeere', 'brezel', 'nuss', 'wurst', 'pfannkuchen', 'popcorn', 'donut', 'gummi', 'pizza', 'zitrone', 'krabbe', 'sushi', 'banane', 'lolli', 'schoko', 'eis', 'muffin', 'kirsche', 'pilz', 'honig', 'macaron', 'croissant', 'torte', 'vanille', 'sahne', 'salz', 'streusel', 'honigwabe', 'zimt', 'mondzucker'] as const;
export type TreatId = (typeof TREATS)[number];
/** Name, note in the menu, crumbs it is worth. */
export const TREAT: Record<TreatId, [name: string, note: string, worth: number]> = {
  keks: ['Keks', 'Der Anfang von allem.', 2], kaese: ['Käseecke', 'Hat mehr Löcher als Käse.', 2], erdbeere: ['Erdbeere', 'Passt genau in eine Backe.', 2], brezel: ['Brezel', 'Kommt mit eingebauten Griffen.', 2], nuss: ['Haselnuss', 'Klappert gegen die Zähne.', 1], wurst: ['Würstchen', 'Mikado behauptet, es war seins.', 3], pfannkuchen: ['Pfannkuchen', 'Dreimal gefaltet geht er rein.', 3],
  popcorn: ['Popcorn', 'Knuspert verräterisch.', 2], donut: ['Donut', 'Das Loch wiegt nichts.', 3], gummi: ['Gummibärchen', 'Guckt einen an. Trotzdem lecker.', 2], pizza: ['Pizzastück', 'Von gestern, also genau richtig.', 3],
  zitrone: ['Zitrone', 'Macht ein Gesicht wie Opa Assel.', 2], krabbe: ['Marzipankrabbe', 'Sie zwickt nicht. Meistens.', 3], sushi: ['Sushi', 'Ein Kissen aus Reis mit Hut.', 3], banane: ['Banane', 'Muss quer in die Backen.', 2],
  lolli: ['Lolli', 'Der Stiel guckt immer raus.', 2], schoko: ['Schokolade', 'Schmilzt vor Aufregung.', 3], eis: ['Eis', 'Eine sehr kalte Backe.', 3], muffin: ['Törtchen', 'Die Kirsche ist Trinkgeld.', 3],
  kirsche: ['Kirschen', 'Immer zu zweit unterwegs.', 2], pilz: ['Zuckerpilz', 'Nicht giftig, nur klebrig.', 2], honig: ['Honigtopf', 'Bloß nicht kippen!', 3],
  macaron: ['Macaron', 'Heißt nicht Makrone. Sagt der Macaron.', 3], croissant: ['Croissant', 'Krümelt eine perfekte Spur.', 3], torte: ['Tortenstück', 'Vorsicht, Sahne!', 4],
  vanille: ['Vanilleschote', 'Erste Zutat für den großen Nachtisch.', 10], sahne: ['Sahnewolke', 'Zweite Zutat für den großen Nachtisch.', 10], salz: ['Meersalz', 'Dritte Zutat. Ohne Prise kein Glück.', 10], streusel: ['Bunte Streusel', 'Vierte Zutat, aus Lottes Schatzkiste.', 10], honigwabe: ['Goldwabe', 'Fünfte Zutat, noch ganz warm.', 10], zimt: ['Zimtstangen', 'Riechen nach Dezember.', 5], mondzucker: ['Mondzucker', 'Die letzte Zutat. Er leuchtet!', 12],
};
export const isTreat = (id: string): id is TreatId => id in TREAT;
