import type { Gift, ItemId } from './area';
import { RUN_IDS, medal, type RunId } from '../data/races';
import { PINS, PIN_TEXT, pinRoom, type PinId } from './pins';

/** Everything a save needs. Only add fields: old saves are filled up with these values. */
export const FRESH = {
  begun: false,
  area: 'innen', x: 0, y: 0,
  /** Hearts are counted in halves. */
  hp: 6, max: 6, leaves: 0, coins: 0, honey: 0,
  needle: 0, spin: false, wing: 0,
  items: { nadel: false, ahorn: false, nuss: false, ranke: false, glut: false } as Record<ItemId, boolean>,
  keys: {} as Record<string, number>, big: {} as Record<string, boolean>, maps: {} as Record<string, boolean>,
  /** Opened chests, burnt thorns, beaten bosses, things people told you. */
  flags: {} as Record<string, number>,
  moos: 0, seconds: 0, naps: 0,
  /** Badges Mirle wears right now, and the best wave of the endless dream. */
  pins: [] as PinId[], dream: 0,
  /** Time of day, 0 is sunrise. Fireflies in the jar, best times of the races. */
  tod: 0.12, glow: 0, runs: {} as Partial<Record<RunId, number>>,
};
export type State = typeof FRESH;

export const HEARTS_FULL = 24, MOOS_ALL = 26, GLOW_ALL = 12;
export const medals = (s: State, least = 1) => RUN_IDS.filter((r) => s.runs[r] !== undefined && medal(r, s.runs[r]!) >= least).length;
export const ITEM_ORDER: ItemId[] = ['ahorn', 'nuss', 'ranke', 'glut'];

export const GIFTS: Record<string, { name: string; text: string }> = {
  nadel: { name: 'Die Grasnadel', text: 'Omas gute alte Nadel. Tippe auf den großen Knopf und die Büsche zittern.' },
  ahorn: { name: 'Der Ahornflügler', text: 'Er fliegt, dreht sich und kommt zurück. Er betäubt Gegner und läutet Glocken, die du nicht erreichst.' },
  nuss: { name: 'Die Knallnuss', text: 'Drei, zwei, eins, bumm. Räumt Felsen und rissige Wände weg. Eine neue wächst gleich nach.' },
  ranke: { name: 'Die Hakenranke', text: 'Zieht dich zu Pfosten hinüber. Und zieht anderen Leuten Sachen weg.' },
  glut: { name: 'Die Glutlaterne', text: 'Ein Flämmchen vom ersten Lagerfeuer. Entzündet Fackeln, verbrennt Dornen und schmilzt Eis.' },
  key: { name: 'Ein kleiner Schlüssel', text: 'Passt in irgendeine verschlossene Tür hier.' },
  big: { name: 'Der Herzschlüssel', text: 'Schwer und warm. Er öffnet die große Tür.' },
  map: { name: 'Eine Karte', text: 'Jetzt siehst du alle Räume in deiner Tasche.' },
  herzblatt: { name: 'Ein Herzblatt', text: 'Vier davon ergeben ein neues Herz.' },
  herz: { name: 'Ein neues Herz', text: 'Dir wird ganz warm im Bauch.' },
  honig: { name: 'Ein Glas Honig', text: 'Wenn dir die Kraft ausgeht, hilft es dir von selbst wieder auf die Beine.' },
  kreisel: { name: 'Ein bunter Kreisel', text: 'Stups steht drauf. Da vermisst ihn bestimmt jemand.' },
  hut: { name: 'Ein nasser Hut', text: 'Riecht nach Teich. Gehört vermutlich einem Frosch.' },
  schirm: { name: 'Die Pusteblume', text: 'Rolle über eine Kante, und sie trägt dich. Drei Felder weit, und so weit der Wind weht.' },
  taler: { name: 'Samentaler', text: 'Glänzen wie neu.' },
  ...Object.fromEntries(PINS.map((p) => [`pin:${p}`, { name: PIN_TEXT[p].name, text: PIN_TEXT[p].text }])),
};

export const flag = (s: State, name: string) => s.flags[name] ?? 0;
export function receive(s: State, g: Gift, area: string) {
  if (g.startsWith('taler:')) { s.coins = Math.min(999, s.coins + Number(g.slice(6))); return; }
  if (g.startsWith('pin:')) { const p = g.slice(4) as PinId; s.flags[g] = 1; if (!s.pins.includes(p) && s.pins.length < pinRoom(s)) s.pins = [...s.pins, p]; return; }
  switch (g) {
    case 'nadel': s.items.nadel = true; s.needle = Math.max(1, s.needle); break;
    case 'key': s.keys[area] = (s.keys[area] ?? 0) + 1; break;
    case 'big': s.big[area] = true; break;
    case 'map': s.maps[area] = true; break;
    case 'herzblatt': if (++s.leaves >= 4) { s.leaves = 0; s.max = Math.min(HEARTS_FULL, s.max + 2); s.hp = s.max; } break;
    case 'herz': s.max = Math.min(HEARTS_FULL, s.max + 2); s.hp = s.max; break;
    case 'honig': s.honey = Math.min(3, s.honey + 1); break;
    case 'kreisel': case 'hut': case 'schirm': s.flags[g] = 1; break;
    default: s.items[g as ItemId] = true;
  }
}

/** The nine small foes of the beetle book, in the order they show up. */
export const BOOK = ['tropf', 'distel', 'kaefer', 'blume', 'fledder', 'krabbe', 'assel', 'flocke', 'wicht'] as const;
/** Three more live above the clouds. They get a page, but the professor does not wait for them. */
export const SKY = ['schaf', 'donner', 'nebel'] as const;
export const bookFull = (s: State) => BOOK.every((k) => flag(s, `foe:${k}`) > 0);
export const POST = { meister: 'Meister Borstel', buddel: 'Buddel', frosch: 'Quentin', uhu: 'Professor Uhlenspiegel' };
/** Small things people hope for, shown on the note in the bag. */
export function wishes(s: State): { text: string; done: boolean }[] {
  const f = (n: string) => flag(s, n) > 0, out: { text: string; done: boolean }[] = [];
  if (f('stups')) out.push({ text: 'Stups vermisst seinen Kreisel in der Pilzhöhle im Flüsterwald.', done: f('kreiselzurueck') });
  if (f('frosch')) out.push({ text: 'Quentins Hut ist auf die Insel im Nordosten geweht.', done: f('hutzurueck') });
  if (f('post')) { const left = Object.entries(POST).filter(([k]) => !f(`post:${k}`)).map(([, n]) => n); out.push({ text: left.length ? `Briefe austragen: ${left.join(', ')}` : 'Alle Briefe sind da. Sag Fräulein Schneck Bescheid.', done: f('postfertig') }); }
  if (f('moosmutter')) out.push({ text: `Moosmännchen nach Hause schicken: ${s.moos} von ${MOOS_ALL}`, done: s.moos >= MOOS_ALL });
  if (f('lichter')) out.push({ text: s.glow >= GLOW_ALL ? 'Alle Glühwürmchen sind da. Auf zu Frau Stachelbeer!' : `Glühwürmchen für das Laternenfest: ${s.glow} von ${GLOW_ALL}. Sie fliegen nur nachts.`, done: f('lichterfest') });
  if (Object.keys(s.runs).length) out.push({ text: `Medaillen an den Startpfosten: ${medals(s)} von 5, davon Gold: ${medals(s, 3)}`, done: medals(s, 3) >= 5 });
  if (f('uhu')) out.push({ text: `Käferbuch füllen: ${BOOK.filter((k) => f(`foe:${k}`)).length} von ${BOOK.length}`, done: f('haken') });
  return out;
}

/** What to do next, and where on the big map. */
export function goal(s: State): { text: string; link: string | null; who?: string } {
  const f = (n: string) => flag(s, n) > 0;
  if (!s.items.nadel) return { text: 'Sprich mit Oma Hasel.', link: 'innen:o', who: 'oma' };
  if (!f('boss:d1')) return { text: 'Such den Wurzelkeller im Flüsterwald, ganz im Westen.', link: 'd1' };
  if (!s.items.nuss) return { text: 'Läute die Glocke am Fluss südwestlich vom Dorf und besuche Maulwurf Buddel.', link: 'innen:m' };
  if (!f('boss:d2')) return { text: 'Spreng den Weg nach Osten frei. Auf dem Spiegelsee steht die alte Tropfenmühle.', link: 'd2' };
  if (!f('boss:d3')) return { text: 'Zieh dich über die Schlucht im Norden. Hinter dem Schnee liegt die Frostkammer.', link: 'd3' };
  if (!f('boss:d4')) return { text: 'Verbrenne die Dornen um die alte Linde und bring ihr das Moosherz zurück.', link: 'd4' };
  if (f('ende') && !f('ranke')) return { text: 'Besuch Dornling auf der Lindenwiese. Seine Blüte lässt den Kopf hängen.', link: 'd5', who: 'dornkind' };
  if (f('ende') && !f('boss:d5')) return { text: 'Kletter an Dornlings Ranke hinauf ins Wolkennest und hol den Regen zurück.', link: 'd5' };
  return { text: s.moos < MOOS_ALL ? 'Das Tal blüht. Ein paar Moosmännchen sind noch unterwegs.' : 'Das Tal blüht. Alle sind zu Hause.', link: null };
}
