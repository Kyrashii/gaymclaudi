/** Everything that can be cooked, bought, hired or visited. Rules live in day.ts and progress.ts. */

export type StationId = 'tasse' | 'ofen' | 'eisen' | 'schuessel';
export type ToppingId = 'zimt' | 'sahne' | 'beeren' | 'honig' | 'schoko' | 'sterne' | 'blueten';
export type Tag = 'warm' | 'kalt' | 'frucht' | 'knusper' | 'creme' | 'zauber';
export type PlaceId = 'wald' | 'bucht' | 'stadt' | 'berg' | 'sterne' | 'blueten';

export const TAGS: Record<Tag, string> = { warm: 'Warmes', kalt: 'Kaltes', frucht: 'Fruchtiges', knusper: 'Knuspriges', creme: 'Cremiges', zauber: 'Zauberhaftes' };

export const STATIONS: Record<StationId, { name: string; how: string }> = {
  tasse: { name: 'Kanne', how: 'Halten und am Strich loslassen' },
  ofen: { name: 'Ofen', how: 'Hineintippen, goldbraun herausholen' },
  eisen: { name: 'Eisen', how: 'Einmal wenden, dann herausholen' },
  schuessel: { name: 'Schüssel', how: 'Mit dem Daumen im Kreis rühren' },
};
export const STATION_ORDER: StationId[] = ['tasse', 'ofen', 'eisen', 'schuessel'];

export interface Dish {
  name: string; station: StationId; price: number;
  /** Seconds: filling, baking, one side in the iron. For the bowl: full turns. */
  time: number;
  tags: Tag[]; tops: ToppingId[];
  /** Café level and place that put the recipe on sale. `cost` 0 is known from the start. */
  level: number; place: PlaceId; cost: number;
  text: string;
}
export const DISHES = {
  kaffee: { name: 'Haselkaffee', station: 'tasse', price: 6, time: 1.15, tags: ['warm'], tops: ['zimt', 'sahne', 'schoko'], level: 1, place: 'wald', cost: 0, text: 'Duftet bis zum Waldrand.' },
  kakao: { name: 'Kakao', station: 'tasse', price: 9, time: 1.35, tags: ['warm', 'creme'], tops: ['sahne', 'zimt', 'schoko'], level: 2, place: 'wald', cost: 70, text: 'Gegen kalte Pfoten und schlechte Laune.' },
  tee: { name: 'Blütentee', station: 'tasse', price: 11, time: 1, tags: ['warm', 'frucht'], tops: ['honig', 'beeren'], level: 5, place: 'wald', cost: 190, text: 'Mit Blüten, die Zimta selbst nascht.' },
  limo: { name: 'Strandlimo', station: 'tasse', price: 13, time: 0.95, tags: ['kalt', 'frucht'], tops: ['beeren', 'honig'], level: 7, place: 'bucht', cost: 280, text: 'Prickelt wie Gischt auf der Nase.' },
  lampion: { name: 'Lampionlatte', station: 'tasse', price: 17, time: 1.25, tags: ['warm', 'creme'], tops: ['zimt', 'honig', 'sahne'], level: 11, place: 'stadt', cost: 520, text: 'Leuchtet orange, wenn es dämmert.' },
  punsch: { name: 'Winterpunsch', station: 'tasse', price: 21, time: 1.3, tags: ['warm', 'frucht'], tops: ['zimt', 'honig', 'beeren'], level: 15, place: 'berg', cost: 820, text: 'Taut sogar Eiszapfenbärte auf.' },
  mondmilch: { name: 'Mondmilch', station: 'tasse', price: 27, time: 1.2, tags: ['zauber', 'creme'], tops: ['sterne', 'honig', 'sahne'], level: 19, place: 'sterne', cost: 1300, text: 'Nur bei Vollmond gemolken.' },
  nektar: { name: 'Blütennektar', station: 'tasse', price: 35, time: 1.1, tags: ['frucht', 'kalt'], tops: ['blueten', 'honig', 'beeren'], level: 24, place: 'blueten', cost: 5200, text: 'Die Hummeln teilen. Ein bisschen.' },

  schnecke: { name: 'Zimtschnecke', station: 'ofen', price: 10, time: 5.5, tags: ['warm', 'knusper'], tops: ['zimt', 'sahne', 'honig'], level: 1, place: 'wald', cost: 0, text: 'Das Hausrezept. Zimta ist sehr stolz.' },
  keks: { name: 'Riesenkeks', station: 'ofen', price: 9, time: 4, tags: ['knusper'], tops: ['schoko', 'sahne'], level: 2, place: 'wald', cost: 80, text: 'So groß wie ein Mäusehut.' },
  apfel: { name: 'Apfelkuchen', station: 'ofen', price: 15, time: 7, tags: ['frucht', 'warm'], tops: ['sahne', 'zimt', 'honig'], level: 4, place: 'wald', cost: 180, text: 'Mit Äpfeln von der Lichtung.' },
  muschel: { name: 'Muschelgebäck', station: 'ofen', price: 16, time: 5, tags: ['knusper'], tops: ['honig', 'beeren', 'schoko'], level: 8, place: 'bucht', cost: 340, text: 'Man hört darin das Butterrauschen.' },
  lebkuchen: { name: 'Lebkuchenhaus', station: 'ofen', price: 24, time: 8, tags: ['knusper', 'warm'], tops: ['sahne', 'schoko', 'beeren'], level: 16, place: 'berg', cost: 900, text: 'Bezugsfertig nach acht Sekunden.' },
  schnuppe: { name: 'Schnuppentorte', station: 'ofen', price: 31, time: 7.5, tags: ['zauber', 'creme'], tops: ['sterne', 'beeren', 'sahne'], level: 20, place: 'sterne', cost: 1500, text: 'Wünsch dir was, bevor du hineinbeißt.' },
  kirsch: { name: 'Kirschblütenrolle', station: 'ofen', price: 40, time: 6.5, tags: ['frucht', 'creme'], tops: ['blueten', 'sahne', 'beeren'], level: 25, place: 'blueten', cost: 6400, text: 'Eingerollt wie ein schlafendes Schneckenkind.' },

  /** Designed by the player; haus.ts fills in name, price and tags. */
  haus: { name: 'Haustorte', station: 'ofen', price: 12, time: 6, tags: ['frucht', 'creme'], tops: [], level: 5, place: 'wald', cost: 250, text: 'Dein eigenes Rezept: Form, Guss, Krönung und Name.' },

  waffel: { name: 'Herzwaffel', station: 'eisen', price: 13, time: 3, tags: ['warm', 'knusper'], tops: ['sahne', 'beeren', 'schoko', 'zimt'], level: 3, place: 'wald', cost: 0, text: 'Kommt mit dem Eisen zusammen.' },
  pfann: { name: 'Pfannkuchenturm', station: 'eisen', price: 14, time: 3.4, tags: ['warm', 'creme'], tops: ['honig', 'beeren', 'schoko'], level: 5, place: 'wald', cost: 210, text: 'Drei Stockwerke, Honig läuft bis unten.' },
  fisch: { name: 'Fischwaffel', station: 'eisen', price: 18, time: 3.2, tags: ['knusper', 'creme'], tops: ['schoko', 'honig', 'sahne'], level: 10, place: 'stadt', cost: 480, text: 'Kein Fisch drin. Ehrenwort.' },
  crepe: { name: 'Beerencrêpe', station: 'eisen', price: 17, time: 2.5, tags: ['frucht', 'creme'], tops: ['beeren', 'sahne', 'schoko'], level: 9, place: 'bucht', cost: 400, text: 'Hauchdünn und schnell weg.' },
  schmarrn: { name: 'Hüttenschmarrn', station: 'eisen', price: 23, time: 3.8, tags: ['warm', 'frucht'], tops: ['zimt', 'beeren', 'sahne'], level: 14, place: 'berg', cost: 760, text: 'Absichtlich zerrupft.' },
  mondkuchen: { name: 'Mondpfannkuchen', station: 'eisen', price: 30, time: 3.2, tags: ['zauber', 'warm'], tops: ['sterne', 'honig', 'schoko'], level: 21, place: 'sterne', cost: 1600, text: 'Mit echten Kratern.' },
  blumenwaffel: { name: 'Blumenwaffel', station: 'eisen', price: 39, time: 3, tags: ['frucht', 'knusper'], tops: ['blueten', 'honig', 'sahne'], level: 26, place: 'blueten', cost: 7600, text: 'Er liebt mich, er liebt mich nicht, er isst sie.' },

  pudding: { name: 'Wackelpudding', station: 'schuessel', price: 14, time: 3, tags: ['kalt', 'creme'], tops: ['sahne', 'schoko', 'beeren'], level: 6, place: 'wald', cost: 0, text: 'Kommt mit der Schüssel zusammen.' },
  shake: { name: 'Beerenshake', station: 'schuessel', price: 16, time: 3, tags: ['kalt', 'frucht'], tops: ['beeren', 'sahne', 'honig'], level: 7, place: 'bucht', cost: 300, text: 'Macht rosa Schnurrhaare.' },
  eis: { name: 'Eisbecher', station: 'schuessel', price: 18, time: 3.5, tags: ['kalt', 'creme'], tops: ['schoko', 'beeren', 'sahne'], level: 9, place: 'bucht', cost: 430, text: 'Drei Kugeln, keine Diskussion.' },
  mochi: { name: 'Mochi', station: 'schuessel', price: 20, time: 3.5, tags: ['creme', 'frucht'], tops: ['schoko', 'zimt', 'beeren'], level: 12, place: 'stadt', cost: 600, text: 'Weich wie ein Katzenbauch.' },
  schneeeis: { name: 'Schneeberg', station: 'schuessel', price: 25, time: 3.5, tags: ['kalt', 'frucht'], tops: ['beeren', 'honig', 'schoko'], level: 17, place: 'berg', cost: 980, text: 'Frisch von ganz oben.' },
  galaxie: { name: 'Galaxiegelee', station: 'schuessel', price: 33, time: 4, tags: ['zauber', 'kalt'], tops: ['sterne', 'sahne', 'beeren'], level: 22, place: 'sterne', cost: 1800, text: 'Dreht sich noch, wenn es serviert wird.' },
  regenbogen: { name: 'Regenbogenbecher', station: 'schuessel', price: 43, time: 4, tags: ['kalt', 'frucht'], tops: ['blueten', 'sterne', 'sahne'], level: 28, place: 'blueten', cost: 9000, text: 'Am Ende liegt kein Gold, sondern noch ein Löffel.' },
} satisfies Record<string, Dish>;
export type DishId = keyof typeof DISHES;
export const dish = (id: DishId): Dish => DISHES[id];
export const DISH_IDS = Object.keys(DISHES) as DishId[];

/** Portions served until a recipe reaches the next star. Each star adds a tenth to the price. */
export const RANKS = [12, 35, 80, 160, 300];
export const rankOf = (n: number) => RANKS.filter((r) => n >= r).length;
export const priceOf = (id: DishId, served = 0) => Math.round(DISHES[id].price * (1 + rankOf(served) * 0.1));

export const TOPPINGS: Record<ToppingId, { name: string; price: number; level: number; cost: number }> = {
  zimt: { name: 'Zimt', price: 2, level: 2, cost: 30 },
  sahne: { name: 'Sahne', price: 3, level: 3, cost: 90 },
  beeren: { name: 'Beeren', price: 3, level: 4, cost: 140 },
  honig: { name: 'Honig', price: 4, level: 6, cost: 240 },
  schoko: { name: 'Schokosoße', price: 5, level: 9, cost: 420 },
  sterne: { name: 'Sternenstaub', price: 8, level: 18, cost: 1100 },
  blueten: { name: 'Zuckerblüten', price: 11, level: 25, cost: 4800 },
};
export const TOPPING_IDS = Object.keys(TOPPINGS) as ToppingId[];

/* ------------------------------------------------ guests */

export type Kind = 'maus' | 'hase' | 'baer' | 'igel' | 'frosch' | 'katze' | 'eule' | 'waschbaer' | 'otter' | 'pinguin' | 'schaf' | 'dachs' | 'schnecki';
export interface Species {
  name: string; likes: Tag;
  /** Multipliers. */
  patience: number; tip: number; eat: number;
  /** Portions this guest orders one after the other. */
  rounds?: number;
  /** Always asks for as many toppings as possible. */
  sweet?: boolean;
  /** Tips only for perfect food, but then generously. */
  picky?: boolean;
  places: PlaceId[];
  trait: string;
}
export const SPECIES: Record<Kind, Species> = {
  maus: { name: 'Maus', likes: 'knusper', patience: 1.1, tip: 1, eat: 1, places: ['wald', 'bucht', 'stadt', 'berg', 'sterne', 'blueten'], trait: 'Freut sich über alles' },
  hase: { name: 'Hase', likes: 'frucht', patience: 0.72, tip: 1.7, eat: 0.7, places: ['wald', 'bucht', 'stadt', 'berg', 'sterne', 'blueten'], trait: 'Hat es eilig, zahlt gern dafür' },
  igel: { name: 'Igel', likes: 'frucht', patience: 1.35, tip: 0.9, eat: 1.2, places: ['wald', 'berg', 'blueten'], trait: 'Wartet geduldig' },
  baer: { name: 'Bär', likes: 'warm', patience: 1, tip: 1, eat: 0.8, rounds: 2, places: ['wald', 'berg'], trait: 'Bestellt immer zweimal' },
  frosch: { name: 'Frosch', likes: 'kalt', patience: 1, tip: 1.1, eat: 0.9, places: ['wald', 'bucht', 'sterne', 'blueten'], trait: 'Mag es kühl' },
  katze: { name: 'Katze', likes: 'creme', patience: 0.9, tip: 1.3, eat: 1.4, places: ['stadt', 'bucht', 'sterne'], trait: 'Bleibt gern etwas länger' },
  otter: { name: 'Otter', likes: 'kalt', patience: 1.05, tip: 1.2, eat: 0.8, rounds: 2, places: ['bucht'], trait: 'Teilt heimlich und bestellt nach' },
  waschbaer: { name: 'Waschbär', likes: 'creme', patience: 1, tip: 1.2, eat: 0.9, sweet: true, places: ['stadt', 'wald', 'bucht', 'blueten'], trait: 'Alles obendrauf, bitte' },
  eule: { name: 'Eule', likes: 'zauber', patience: 1.1, tip: 1.6, eat: 1, picky: true, places: ['stadt', 'sterne', 'wald'], trait: 'Gibt nur für Perfektes Trinkgeld' },
  pinguin: { name: 'Pinguin', likes: 'kalt', patience: 0.85, tip: 1.3, eat: 0.7, places: ['berg', 'sterne'], trait: 'Watschelt schnell, isst schnell' },
  schaf: { name: 'Schaf', likes: 'warm', patience: 1.5, tip: 0.9, eat: 1.6, places: ['berg', 'sterne'], trait: 'Träumt beim Warten' },
  dachs: { name: 'Dachs', likes: 'knusper', patience: 0.95, tip: 1.8, eat: 1, picky: true, places: ['stadt', 'berg'], trait: 'Schaut sehr genau hin' },
  schnecki: { name: 'Schneckenkind', likes: 'frucht', patience: 1.6, tip: 1.2, eat: 1.3, rounds: 2, places: ['blueten'], trait: 'Kriecht langsam, isst doppelt' },
};
export const KINDS = Object.keys(SPECIES) as Kind[];

/** One regular per species. Serving them earns friendship; each heart brings a line and a gift. */
export interface Friend { name: string; loves: DishId; about: string; lines: [string, string, string, string]; gift: FurnitureId }
export const FRIEND_STEPS = [2, 6, 12, 20];
export const FRIENDS: Record<Kind, Friend> = {
  maus: { name: 'Tilda', loves: 'keks', about: 'Postmaus mit viel zu großer Tasche', lines: ['Ein Keks für die Tour. Und einer für danach.', 'Ich habe heute einen Brief ohne Adresse. Nur ein Herz drauf.', 'Der Brief ist von mir. Ich trau mich nicht, ihn einzuwerfen.', 'Er war für euch. Danke für die warme Stube.'], gift: 'briefkasten' },
  hase: { name: 'Flink', loves: 'tee', about: 'Kommt immer zu spät, auch zu früh', lines: ['Schnell, schnell! Wohin? Weiß ich noch nicht.', 'Ich habe drei Uhren. Alle sagen etwas anderes.', 'Bei euch vergesse ich, auf die Uhr zu sehen.', 'Hier, nehmt meine Uhr. Ich brauche sie nicht mehr.'], gift: 'kuckuck' },
  igel: { name: 'Hubert', loves: 'apfel', about: 'Gärtner mit grünem Daumen und Nadeln', lines: ['Der Apfel hat eine gute Kinderstube, das schmeckt man.', 'Ich rede mit meinen Pflanzen. Sie widersprechen selten.', 'Meine größte Monstera heißt Gisela.', 'Gisela möchte bei euch wohnen. Gießt sie bitte dienstags.'], gift: 'monstera' },
  baer: { name: 'Oma Birke', loves: 'schnecke', about: 'Strickt für den halben Wald', lines: ['Noch eine, Kindchen. Ich bin eine Bärin.', 'Früher habe ich selbst gebacken. Der Ofen war mir zu klein.', 'Für wen der Teppich ist? Ach, das wird eine Überraschung.', 'Fertig! Extra weich, damit eure Gäste länger bleiben.'], gift: 'strickteppich' },
  frosch: { name: 'Quentin', loves: 'pudding', about: 'Dichter, reimt nur auf Quak', lines: ['Der Pudding wackelt, ich wackle mit. Quak.', 'Mir fehlt ein Reim auf Wackelpudding.', 'Mein Gedicht über Zimta hat 40 Strophen. Eine reimt sich.', 'Mein Grammofon spielt sie vor. Bitte leise drehen.'], gift: 'grammofon' },
  katze: { name: 'Madame Samt', loves: 'mochi', about: 'War einmal auf jeder Bühne', lines: ['Schätzchen, dieser Stuhl hat das richtige Licht.', 'In Paris warf man mir Rosen zu. Und einmal einen Schuh.', 'Ich singe nur noch für Freunde. Heute wohl für euch.', 'Mein altes Klavier verstaubt. Hier wird es wieder klingen.'], gift: 'klavier' },
  otter: { name: 'Kapitän Plitsch', loves: 'eis', about: 'Besitzt ein Boot und einen Löffel', lines: ['Ahoi! Drei Kugeln Backbord, bitte.', 'Mein Boot ist sehr klein. Eigentlich ist es ein Eisbecher.', 'Ich habe einen Schatz gefunden. Es war ein Löffel.', 'Mein erster Fang. Er mag Musik und ist sehr freundlich.'], gift: 'aquarium' },
  waschbaer: { name: 'Rike', loves: 'crepe', about: 'Bastelt aus allem etwas', lines: ['Ist das Papier noch gut? Ich nehme das Papier.', 'Aus vier Löffeln habe ich einen Kronleuchter gebaut.', 'Er wiegt mehr als ich. Aber er funkelt!', 'Für eure Decke. Oder den Boden, falls er fällt.'], gift: 'lichterbaum' },
  eule: { name: 'Doktor Uhuru', loves: 'mondkuchen', about: 'Zählt nachts die Sterne nach', lines: ['Gestern fehlte einer. Er war hinter einer Wolke.', 'Wissen Sie, dass Schnecken nach Sternen navigieren?', 'Zimta weiß genau, wohin sie will. Sie verrät nur nichts.', 'Mein altes Teleskop. Von hier oben sieht man am meisten.'], gift: 'teleskop' },
  pinguin: { name: 'Frau Frost', loves: 'schneeeis', about: 'Leitet die Bergpost auf dem Bauch', lines: ['Bitte ohne Pusten. Ich mag es kalt.', 'Im Tal war es neulich plus drei Grad. Schrecklich.', 'Ich schwitze nur, wenn ich gerührt bin. Es ist warm hier.', 'Er schmilzt nicht. Er ist nämlich gern bei euch.'], gift: 'schneemann' },
  schaf: { name: 'Wölkchen', loves: 'punsch', about: 'Schläft beim Zählen selbst ein', lines: ['Eins, zwei, … guten Morgen. Wo war ich?', 'Ich habe von einer Schnecke geträumt, die fliegen kann.', 'Im Traum hatte sie ein Café auf dem Rücken. Lustig, oder?', 'Mein bestes Kissen. Da liegt meistens schon jemand drauf.'], gift: 'kruemelkissen' },
  dachs: { name: 'Herr Grimbart', loves: 'lebkuchen', about: 'Kritiker beim Dachsblatt', lines: ['Hm.', 'Hm. Interessant.', 'Schreiben Sie das nicht auf. Aber: köstlich.', 'Fünf Sterne. Hängen Sie es ruhig auf. Bitte nicht schief.'], gift: 'urkunde' },
  schnecki: { name: 'Rosina', loves: 'kirsch', about: 'Zimtas kleinste Nichte', lines: ['Tante Zimta hat ein HAUS auf dem HAUS!', 'Ich bin schon ganz weit gekrochen. Bis zu diesem Stuhl.', 'Wenn ich groß bin, trage ich eine Eisdiele. Oder zwei.', 'Das ist mein altes Bett. Ich passe nicht mehr rein. Ihr auch nicht.'], gift: 'rosinenbett' },
};

/* ------------------------------------------------ furniture */

export type Style = 'wald' | 'bucht' | 'stadt' | 'berg' | 'sterne' | 'blueten';
export const STYLES: Record<Style, string> = { wald: 'Waldhütte', bucht: 'Meeresbrise', stadt: 'Laternenfest', berg: 'Winterstube', sterne: 'Sternwarte', blueten: 'Frühlingsgarten' };
export interface Seat { x: number; y: number; /** Where the guest looks: 1 right, -1 left, 0 to the viewer. */ face: 1 | -1 | 0; /** Where the plate goes. */ px: number; py: number }
export interface Furniture {
  name: string; at: 'floor' | 'rug' | 'wall'; w: number; d: number; cosy: number; style?: Style; cost: number; level: number; place?: PlaceId;
  seats?: Seat[];
  /** Warm light: colour, radius, height above the ground in pixels. */
  light?: [color: string, radius: number, up: number];
  /** Not for sale; a friend brings it. */
  gift?: boolean;
}
const pair: Seat[] = [{ x: 0, y: 0, face: 1, px: 1.24, py: 0 }, { x: 2, y: 0, face: -1, px: 1.76, py: 0 }];
const table = (name: string, style: Style, cosy: number, cost: number, level: number, place?: PlaceId): Furniture => ({ name, at: 'floor', w: 3, d: 1, cosy, style, cost, level, place, seats: pair });
export const FURNITURE = {
  tisch_wald: table('Holztisch', 'wald', 1, 45, 1),
  hocker: { name: 'Einzelplatz', at: 'floor', w: 2, d: 1, cosy: 1, style: 'wald', cost: 30, level: 1, seats: [{ x: 0, y: 0, face: 1, px: 1.4, py: 0 }] },
  tisch_bucht: table('Korbtisch', 'bucht', 3, 160, 7, 'bucht'),
  tisch_stadt: table('Lacktisch', 'stadt', 4, 280, 10, 'stadt'),
  tisch_berg: table('Hüttentisch', 'berg', 5, 420, 14, 'berg'),
  tisch_sterne: table('Wolkentisch', 'sterne', 7, 700, 18, 'sterne'),
  tisch_blueten: table('Gartentisch', 'blueten', 9, 2600, 24, 'blueten'),
  sofa: { name: 'Plauschsofa', at: 'floor', w: 2, d: 2, cosy: 5, cost: 260, level: 8, seats: [{ x: 0, y: 0, face: 0, px: 0.75, py: 1 }, { x: 1, y: 0, face: 0, px: 1.25, py: 1 }] },

  farn: { name: 'Farn', at: 'floor', w: 1, d: 1, cosy: 2, style: 'wald', cost: 25, level: 1 },
  pilzlampe: { name: 'Pilzlampe', at: 'floor', w: 1, d: 1, cosy: 3, style: 'wald', cost: 60, level: 2, light: ['#ffb36b', 70, 14] },
  regal: { name: 'Bücherregal', at: 'floor', w: 2, d: 1, cosy: 5, style: 'wald', cost: 120, level: 3 },
  kamin: { name: 'Kamin', at: 'floor', w: 2, d: 1, cosy: 9, style: 'berg', cost: 480, level: 13, place: 'berg', light: ['#ff9a4a', 110, 10] },
  monstera: { name: 'Gisela', at: 'floor', w: 1, d: 1, cosy: 6, style: 'wald', cost: 0, level: 1, gift: true },
  briefkasten: { name: 'Tildas Briefkasten', at: 'floor', w: 1, d: 1, cosy: 5, cost: 0, level: 1, gift: true },
  grammofon: { name: 'Quentins Grammofon', at: 'floor', w: 1, d: 1, cosy: 6, cost: 0, level: 1, gift: true },
  klavier: { name: 'Madames Klavier', at: 'floor', w: 2, d: 1, cosy: 10, style: 'stadt', cost: 0, level: 1, gift: true },
  aquarium: { name: 'Aquarium', at: 'floor', w: 2, d: 1, cosy: 9, style: 'bucht', cost: 0, level: 1, gift: true, light: ['#6fd6e8', 70, 14] },
  lichterbaum: { name: 'Löffelleuchter', at: 'floor', w: 1, d: 1, cosy: 7, style: 'stadt', cost: 0, level: 1, gift: true, light: ['#ffd98a', 90, 28] },
  teleskop: { name: 'Uhurus Teleskop', at: 'floor', w: 1, d: 1, cosy: 9, style: 'sterne', cost: 0, level: 1, gift: true },
  schneemann: { name: 'Treuer Schneemann', at: 'floor', w: 1, d: 1, cosy: 7, style: 'berg', cost: 0, level: 1, gift: true },
  kruemelkissen: { name: 'Krümels Kissen', at: 'floor', w: 1, d: 1, cosy: 8, cost: 0, level: 1, gift: true },
  palme: { name: 'Palme', at: 'floor', w: 1, d: 1, cosy: 4, style: 'bucht', cost: 130, level: 7, place: 'bucht' },
  strandkorb: { name: 'Strandkorb', at: 'floor', w: 2, d: 1, cosy: 7, style: 'bucht', cost: 260, level: 8, place: 'bucht' },
  leuchtturm: { name: 'Leuchttürmchen', at: 'floor', w: 1, d: 1, cosy: 5, style: 'bucht', cost: 210, level: 9, place: 'bucht', light: ['#ffe6a0', 95, 26] },
  bambus: { name: 'Bambus', at: 'floor', w: 1, d: 1, cosy: 5, style: 'stadt', cost: 190, level: 10, place: 'stadt' },
  steinlaterne: { name: 'Steinlaterne', at: 'floor', w: 1, d: 1, cosy: 6, style: 'stadt', cost: 280, level: 11, place: 'stadt', light: ['#ffb060', 95, 16] },
  winkekatze: { name: 'Winkekatze', at: 'floor', w: 1, d: 1, cosy: 7, style: 'stadt', cost: 360, level: 12, place: 'stadt' },
  tanne: { name: 'Tannenbaum', at: 'floor', w: 1, d: 1, cosy: 7, style: 'berg', cost: 380, level: 14, place: 'berg', light: ['#ffd070', 70, 22] },
  schlitten: { name: 'Alter Schlitten', at: 'floor', w: 2, d: 1, cosy: 8, style: 'berg', cost: 460, level: 15, place: 'berg' },
  mondlampe: { name: 'Mondlampe', at: 'floor', w: 1, d: 1, cosy: 9, style: 'sterne', cost: 640, level: 18, place: 'sterne', light: ['#cfd8ff', 110, 22] },
  planeten: { name: 'Planetenspiel', at: 'floor', w: 2, d: 1, cosy: 12, style: 'sterne', cost: 900, level: 20, place: 'sterne', light: ['#b79bff', 70, 18] },
  kristall: { name: 'Traumkristall', at: 'floor', w: 1, d: 1, cosy: 9, style: 'sterne', cost: 720, level: 19, place: 'sterne', light: ['#ff9fe0', 80, 12] },

  kirschbaum: { name: 'Kirschbäumchen', at: 'floor', w: 1, d: 1, cosy: 13, style: 'blueten', cost: 3200, level: 24, place: 'blueten' },
  blumenwagen: { name: 'Blumenwagen', at: 'floor', w: 2, d: 1, cosy: 16, style: 'blueten', cost: 4200, level: 25, place: 'blueten' },
  schaukel: { name: 'Gartenschaukel', at: 'floor', w: 2, d: 2, cosy: 18, style: 'blueten', cost: 6800, level: 27, place: 'blueten', seats: [{ x: 0, y: 0, face: 0, px: 0.75, py: 1 }, { x: 1, y: 0, face: 0, px: 1.25, py: 1 }] },
  gluehglas: { name: 'Glühwürmchenglas', at: 'floor', w: 1, d: 1, cosy: 14, style: 'blueten', cost: 3800, level: 26, place: 'blueten', light: ['#d8ff8a', 100, 12] },
  rosinenbett: { name: 'Rosinas Bett', at: 'floor', w: 1, d: 1, cosy: 15, style: 'blueten', cost: 0, level: 1, gift: true },
  globus: { name: 'Reiseglobus', at: 'floor', w: 1, d: 1, cosy: 8, cost: 0, level: 1, gift: true },
  karussell: { name: 'Spieluhrkarussell', at: 'floor', w: 1, d: 1, cosy: 16, cost: 0, level: 1, gift: true, light: ['#ffd98a', 70, 18] },
  zuckerturm: { name: 'Hochzeitstorte', at: 'floor', w: 1, d: 1, cosy: 26, cost: 0, level: 1, gift: true, light: ['#ffd0e0', 80, 22] },

  pokal_wald: { name: 'Pilzpokal', at: 'floor', w: 1, d: 1, cosy: 10, cost: 0, level: 1, gift: true },
  pokal_bucht: { name: 'Muschelpokal', at: 'floor', w: 1, d: 1, cosy: 11, cost: 0, level: 1, gift: true },
  pokal_stadt: { name: 'Laternenpokal', at: 'floor', w: 1, d: 1, cosy: 12, cost: 0, level: 1, gift: true, light: ['#ffb45a', 70, 14] },
  pokal_berg: { name: 'Gipfelpokal', at: 'floor', w: 1, d: 1, cosy: 13, cost: 0, level: 1, gift: true },
  pokal_sterne: { name: 'Sternenpokal', at: 'floor', w: 1, d: 1, cosy: 14, cost: 0, level: 1, gift: true, light: ['#cbbcff', 70, 14] },
  pokal_blueten: { name: 'Blütenpokal', at: 'floor', w: 1, d: 1, cosy: 15, cost: 0, level: 1, gift: true },
  nachtlaterne: { name: 'Nachtlaterne', at: 'floor', w: 1, d: 1, cosy: 12, style: 'sterne', cost: 0, level: 1, gift: true, light: ['#a9c4ff', 100, 22] },
  eulenuhr: { name: 'Eulenuhr', at: 'floor', w: 1, d: 1, cosy: 15, cost: 0, level: 1, gift: true },
  mondsofa: { name: 'Mondsofa', at: 'floor', w: 2, d: 2, cosy: 20, style: 'sterne', cost: 0, level: 1, gift: true, light: ['#ffe9a8', 80, 16], seats: [{ x: 0, y: 0, face: 0, px: 0.75, py: 1 }, { x: 1, y: 0, face: 0, px: 1.25, py: 1 }] },
  mondzimta: { name: 'Mondzimta', at: 'floor', w: 1, d: 1, cosy: 35, style: 'sterne', cost: 0, level: 1, gift: true, light: ['#cfd8ff', 90, 14] },
  goldzimta: { name: 'Goldene Zimta', at: 'floor', w: 1, d: 1, cosy: 30, cost: 15000, level: 24, place: 'sterne', light: ['#ffd76e', 80, 14] },
  brunnen: { name: 'Kakaobrunnen', at: 'floor', w: 2, d: 2, cosy: 45, cost: 40000, level: 25, place: 'sterne' },

  strickteppich: { name: 'Birkes Teppich', at: 'rug', w: 3, d: 2, cosy: 7, style: 'wald', cost: 0, level: 1, gift: true },
  teppich_blatt: { name: 'Blattteppich', at: 'rug', w: 2, d: 2, cosy: 3, style: 'wald', cost: 70, level: 3 },
  teppich_welle: { name: 'Wellenteppich', at: 'rug', w: 3, d: 2, cosy: 5, style: 'bucht', cost: 190, level: 7, place: 'bucht' },
  teppich_fest: { name: 'Festteppich', at: 'rug', w: 3, d: 2, cosy: 6, style: 'stadt', cost: 300, level: 11, place: 'stadt' },
  teppich_flocke: { name: 'Flockenteppich', at: 'rug', w: 3, d: 2, cosy: 7, style: 'berg', cost: 420, level: 14, place: 'berg' },
  teppich_stern: { name: 'Sternenteppich', at: 'rug', w: 3, d: 2, cosy: 10, style: 'sterne', cost: 760, level: 18, place: 'sterne' },
  teppich_blueten: { name: 'Blütenteppich', at: 'rug', w: 3, d: 2, cosy: 14, style: 'blueten', cost: 3400, level: 25, place: 'blueten' },

  fenster: { name: 'Fenster', at: 'wall', w: 1, d: 0, cosy: 2, cost: 40, level: 1, light: ['#fff2cf', 60, 0] },
  bild: { name: 'Waldbild', at: 'wall', w: 1, d: 0, cosy: 2, style: 'wald', cost: 35, level: 2 },
  tassenbrett: { name: 'Tassenbrett', at: 'wall', w: 2, d: 0, cosy: 4, style: 'wald', cost: 90, level: 4 },
  kuckuck: { name: 'Flinks Kuckucksuhr', at: 'wall', w: 1, d: 0, cosy: 6, style: 'berg', cost: 0, level: 1, gift: true },
  urkunde: { name: 'Fünf-Sterne-Urkunde', at: 'wall', w: 1, d: 0, cosy: 10, cost: 0, level: 1, gift: true },
  familienbild: { name: 'Bild von allen sieben', at: 'wall', w: 2, d: 0, cosy: 40, cost: 0, level: 1, gift: true },
  rettungsring: { name: 'Rettungsring', at: 'wall', w: 1, d: 0, cosy: 4, style: 'bucht', cost: 120, level: 7, place: 'bucht' },
  fischernetz: { name: 'Fischernetz', at: 'wall', w: 2, d: 0, cosy: 6, style: 'bucht', cost: 200, level: 8, place: 'bucht' },
  lampions: { name: 'Lampions', at: 'wall', w: 2, d: 0, cosy: 7, style: 'stadt', cost: 320, level: 10, place: 'stadt', light: ['#ff8a5c', 80, 0] },
  faecher: { name: 'Fächer', at: 'wall', w: 1, d: 0, cosy: 5, style: 'stadt', cost: 230, level: 12, place: 'stadt' },
  lichterkette: { name: 'Lichterkette', at: 'wall', w: 2, d: 0, cosy: 8, style: 'berg', cost: 400, level: 14, place: 'berg', light: ['#ffd27a', 80, 0] },
  sternkarte: { name: 'Sternkarte', at: 'wall', w: 2, d: 0, cosy: 11, style: 'sterne', cost: 680, level: 18, place: 'sterne', light: ['#9fb0ff', 60, 0] },
  blumenampel: { name: 'Blumenampel', at: 'wall', w: 1, d: 0, cosy: 11, style: 'blueten', cost: 2400, level: 24, place: 'blueten' },
  schmetterlinge: { name: 'Schmetterlinge', at: 'wall', w: 2, d: 0, cosy: 15, style: 'blueten', cost: 3600, level: 26, place: 'blueten' },
} satisfies Record<string, Furniture>;
export type FurnitureId = keyof typeof FURNITURE;
export const furniture = (id: FurnitureId): Furniture => FURNITURE[id];
export const FURNITURE_IDS = Object.keys(FURNITURE) as FurnitureId[];

export interface Surface { name: string; cost: number; level: number; cosy: number; place?: PlaceId }
export const WALLS = {
  creme: { name: 'Vanille', cost: 0, level: 1, cosy: 0 }, blumen: { name: 'Blümchen', cost: 90, level: 3, cosy: 3 }, welle: { name: 'Welle', cost: 240, level: 7, cosy: 5, place: 'bucht' },
  lack: { name: 'Abendrot', cost: 380, level: 10, cosy: 7, place: 'stadt' }, holz: { name: 'Blockhaus', cost: 560, level: 14, cosy: 9, place: 'berg' }, nacht: { name: 'Nachthimmel', cost: 900, level: 18, cosy: 12, place: 'sterne' },
  ranken: { name: 'Rosenranken', cost: 4600, level: 25, cosy: 18, place: 'blueten' },
} satisfies Record<string, Surface>;
export const FLOORS = {
  dielen: { name: 'Dielen', cost: 0, level: 1, cosy: 0 }, kachel: { name: 'Kacheln', cost: 80, level: 3, cosy: 3 }, sand: { name: 'Treibholz', cost: 220, level: 7, cosy: 5, place: 'bucht' },
  matte: { name: 'Strohmatten', cost: 360, level: 11, cosy: 7, place: 'stadt' }, stein: { name: 'Bergstein', cost: 540, level: 15, cosy: 9, place: 'berg' }, mond: { name: 'Mondstaub', cost: 860, level: 19, cosy: 12, place: 'sterne' },
  wiese: { name: 'Blumenwiese', cost: 4400, level: 26, cosy: 18, place: 'blueten' },
} satisfies Record<string, Surface>;
export type WallId = keyof typeof WALLS;
export type FloorId = keyof typeof FLOORS;

/* ------------------------------------------------ helpers */

export type HelperId = 'kellner' | 'baecker' | 'barista' | 'konditor' | 'musik';
export interface Helper { name: string; job: string; text: string; cost: number; wage: number; level: number; /** Seconds between two jobs, per helper level. For music: share of patience saved. */ pace: [number, number, number, number, number] }
export const HELPERS: Record<HelperId, Helper> = {
  kellner: { name: 'Flitz', job: 'Kellner', text: 'Räumt Tische ab und bringt fertige Teller', cost: 150, wage: 8, level: 3, pace: [5.5, 4.4, 3.5, 2.8, 2.2] },
  baecker: { name: 'Bruno', job: 'Bäcker', text: 'Holt Goldbraunes aus Ofen und Eisen', cost: 320, wage: 14, level: 6, pace: [6, 4.8, 3.8, 3, 2.3] },
  barista: { name: 'Fina', job: 'Barista', text: 'Kocht bestellte Getränke von allein', cost: 480, wage: 18, level: 8, pace: [13, 11, 9, 7.5, 6] },
  musik: { name: 'Lotte', job: 'Musikerin', text: 'Spielt auf, damit niemand ungeduldig wird', cost: 600, wage: 20, level: 11, pace: [0.14, 0.2, 0.26, 0.32, 0.38] },
  konditor: { name: 'Puck', job: 'Konditor', text: 'Setzt Sahne, Beeren und Co. obendrauf', cost: 760, wage: 24, level: 13, pace: [5, 4, 3.2, 2.5, 1.9] },
};
export const HELPER_IDS = Object.keys(HELPERS) as HelperId[];
/** Training prices for helper level 2 to 5, times the hiring cost. */
export const TRAINING = [0.8, 1.6, 3, 5];

/* ------------------------------------------------ workshop */

export type UpgradeId = 'raum' | 'karte' | 'eisen' | 'schuessel' | 'ofen' | 'glut' | 'platte' | 'tablett' | 'kanne' | 'besen' | 'team' | 'zauber';
export interface Upgrade { name: string; text: string; steps: { cost: number; level: number; note: string }[] }
export const UPGRADES: Record<UpgradeId, Upgrade> = {
  raum: { name: 'Anbau', text: 'Zimta trägt gern etwas mehr', steps: [{ cost: 180, level: 3, note: 'Raum 7 × 4' }, { cost: 520, level: 7, note: 'Raum 7 × 5' }, { cost: 1100, level: 12, note: 'Raum 8 × 5' }, { cost: 2200, level: 17, note: 'Raum 8 × 6' }] },
  karte: { name: 'Speisekarte', text: 'Platz für ein Gericht mehr', steps: [{ cost: 40, level: 2, note: '3 Gerichte' }, { cost: 160, level: 4, note: '4 Gerichte' }, { cost: 420, level: 7, note: '5 Gerichte' }, { cost: 900, level: 11, note: '6 Gerichte' }, { cost: 1700, level: 16, note: '7 Gerichte' }, { cost: 2800, level: 21, note: '8 Gerichte' }] },
  eisen: { name: 'Waffeleisen', text: 'Neue Station, Herzwaffeln inklusive', steps: [{ cost: 120, level: 3, note: 'Neue Station' }] },
  schuessel: { name: 'Rührschüssel', text: 'Neue Station, Wackelpudding inklusive', steps: [{ cost: 320, level: 6, note: 'Neue Station' }] },
  ofen: { name: 'Mehr Backbleche', text: 'Mehr gleichzeitig im Ofen', steps: [{ cost: 200, level: 5, note: '3 Bleche' }, { cost: 800, level: 12, note: '4 Bleche' }] },
  glut: { name: 'Sanfte Glut', text: 'Gebäck bleibt länger goldbraun', steps: [{ cost: 110, level: 4, note: '+25 % Zeit' }, { cost: 380, level: 9, note: '+50 % Zeit' }, { cost: 950, level: 15, note: '+75 % Zeit' }] },
  platte: { name: 'Doppeleisen', text: 'Zwei Waffeln auf einmal', steps: [{ cost: 450, level: 8, note: '2 Platten' }] },
  tablett: { name: 'Größere Theke', text: 'Mehr fertige Teller abstellen', steps: [{ cost: 90, level: 3, note: '4 Teller' }, { cost: 600, level: 10, note: '5 Teller' }] },
  kanne: { name: 'Feine Tülle', text: 'Der Strich wird breiter', steps: [{ cost: 100, level: 4, note: '+30 % breiter' }, { cost: 500, level: 10, note: '+60 % breiter' }] },
  besen: { name: 'Goldener Schneebesen', text: 'Weniger Umdrehungen nötig', steps: [{ cost: 380, level: 9, note: 'Eine Runde weniger' }] },
  team: { name: 'Personalstube', text: 'Mehr Helfer gleichzeitig', steps: [{ cost: 400, level: 7, note: '2 Helfer' }, { cost: 1400, level: 14, note: '3 Helfer' }] },
  zauber: { name: 'Zimtas Lied', text: 'Der Zimtzauber hält länger an', steps: [{ cost: 260, level: 6, note: '9 Sekunden' }, { cost: 1000, level: 13, note: '12 Sekunden' }] },
};
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export const ROOM_SIZES: [w: number, d: number][] = [[6, 4], [7, 4], [7, 5], [8, 5], [8, 6]];

/* ------------------------------------------------ places */

export type GoalKey = 'served' | 'perfect' | 'cosy' | 'dayCoins' | 'kalt' | 'warm' | 'zauber' | 'frucht' | 'parcels' | 'hearts' | 'level' | 'magic' | 'flawless' | 'tops' | 'style';
export interface Goal { key: GoalKey; n: number; text: string }
export interface Place { name: string; line: string; arrival: string; demand: Tag; goals: [Goal, Goal, Goal] }
export const PLACES: Record<PlaceId, Place> = {
  wald: { name: 'Haselwald', line: 'Hier hat alles angefangen', arrival: 'Moos unter den Füßen und Nüsse im Fell. Hier trinkt man gern etwas Warmes.', demand: 'warm',
    goals: [{ key: 'served', n: 45, text: 'Bediene 45 Gäste' }, { key: 'perfect', n: 30, text: 'Serviere 30 perfekte Teller' }, { key: 'cosy', n: 12, text: 'Erreiche 12 Gemütlichkeit' }] },
  bucht: { name: 'Möwenbucht', line: 'Salzige Luft, süße Teller', arrival: 'Zimta hält eine Fühlerspitze ins Meer. Zu kalt. Aber die Gäste mögen es kalt!', demand: 'kalt',
    goals: [{ key: 'kalt', n: 70, text: 'Serviere 70-mal Kaltes' }, { key: 'dayCoins', n: 650, text: 'Verdiene 650 Taler an einem Tag' }, { key: 'tops', n: 100, text: 'Setze 100-mal etwas obendrauf' }] },
  stadt: { name: 'Laternenstadt', line: 'Hier wird es nie ganz dunkel', arrival: 'Tausend Lampions und noch mehr hungrige Mäuler. Die Stadt schaut genau hin.', demand: 'creme',
    goals: [{ key: 'cosy', n: 70, text: 'Erreiche 70 Gemütlichkeit' }, { key: 'flawless', n: 3, text: 'Drei Tage ohne enttäuschten Gast' }, { key: 'magic', n: 10, text: 'Zünde 10-mal den Zimtzauber' }] },
  berg: { name: 'Flockenberg', line: 'Oben ist der Punsch am heißesten', arrival: 'Zimta trägt jetzt Mütze. Die Gäste kommen auf dem Bauch gerutscht.', demand: 'warm',
    goals: [{ key: 'warm', n: 200, text: 'Serviere 200-mal Warmes' }, { key: 'dayCoins', n: 2000, text: 'Verdiene 2000 Taler an einem Tag' }, { key: 'hearts', n: 22, text: 'Sammle 22 Freundschaftsherzen' }] },
  sterne: { name: 'Sterneninsel', line: 'Weiter hinauf geht es nicht', arrival: 'Ganz oben, wo die Wolken Pause machen. Zimta summt. Hier wollte sie immer hin.', demand: 'zauber',
    goals: [{ key: 'zauber', n: 300, text: 'Serviere 300-mal Zauberhaftes' }, { key: 'cosy', n: 200, text: 'Erreiche 200 Gemütlichkeit' }, { key: 'hearts', n: 36, text: 'Sammle 36 Freundschaftsherzen' }] },
  blueten: { name: 'Blütental', line: 'Hier ist Zimta geschlüpft', arrival: 'Überall Blüten, und zwischen den Halmen ganz viele kleine Schneckenhäuser. Zimta, sind das alles deine Verwandten?', demand: 'frucht',
    goals: [{ key: 'frucht', n: 350, text: 'Serviere 350-mal Fruchtiges' }, { key: 'parcels', n: 10, text: 'Packe 10 Postpakete' }, { key: 'cosy', n: 240, text: 'Erreiche 240 Gemütlichkeit' }] },
};
export const PLACE_ORDER: PlaceId[] = ['wald', 'bucht', 'stadt', 'berg', 'sterne', 'blueten'];

export type EventId = 'normal' | 'regen' | 'hitze' | 'markt' | 'gruppe' | 'kritik' | 'geburtstag' | 'heimlich';
export const EVENTS: Record<EventId, { name: string; text: string; level: number; weight: number }> = {
  normal: { name: 'Ein ruhiger Tag', text: 'Nichts Besonderes. Auch schön.', level: 1, weight: 3 },
  regen: { name: 'Regentag', text: 'Alle wollen Warmes und haben mehr Geduld.', level: 3, weight: 2 },
  hitze: { name: 'Hitzetag', text: 'Alle wollen Kaltes und geben mehr Trinkgeld.', level: 7, weight: 2 },
  markt: { name: 'Markttag', text: 'Viel mehr Gäste als sonst.', level: 4, weight: 2 },
  gruppe: { name: 'Reisegruppe', text: 'Mittags kommt eine ganze Familie auf einmal.', level: 5, weight: 2 },
  kritik: { name: 'Kritiker im Haus', text: 'Jemand vom Dachsblatt kommt. Ein perfekter Teller bringt viel Ansehen.', level: 6, weight: 1.5 },
  geburtstag: { name: 'Geburtstag', text: 'Ein Stammgast feiert bei euch. Freundschaft zählt doppelt.', level: 5, weight: 1.5 },
  heimlich: { name: 'Heißhunger', text: 'Ein Gericht ist heute doppelt beliebt.', level: 2, weight: 2 },
};

/** Total reputation needed for each café level. */
export const MAX_LEVEL = 30;
export const repFor = (level: number) => Math.round(26 * (level - 1) ** 1.62);
export const levelOf = (rep: number) => { let l = 1; while (l < MAX_LEVEL && rep >= repFor(l + 1)) l++; return l; };
