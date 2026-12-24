import type { Gift, ItemId } from './area';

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
};
export type State = typeof FRESH;

export const HEARTS_FULL = 22, MOOS_ALL = 26;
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
  taler: { name: 'Samentaler', text: 'Glänzen wie neu.' },
};

export const flag = (s: State, name: string) => s.flags[name] ?? 0;
export function receive(s: State, g: Gift, area: string) {
  if (g.startsWith('taler:')) { s.coins = Math.min(999, s.coins + Number(g.slice(6))); return; }
  switch (g) {
    case 'nadel': s.items.nadel = true; s.needle = Math.max(1, s.needle); break;
    case 'key': s.keys[area] = (s.keys[area] ?? 0) + 1; break;
    case 'big': s.big[area] = true; break;
    case 'map': s.maps[area] = true; break;
    case 'herzblatt': if (++s.leaves >= 4) { s.leaves = 0; s.max = Math.min(HEARTS_FULL, s.max + 2); s.hp = s.max; } break;
    case 'herz': s.max = Math.min(HEARTS_FULL, s.max + 2); s.hp = s.max; break;
    case 'honig': s.honey = Math.min(3, s.honey + 1); break;
    case 'kreisel': case 'hut': s.flags[g] = 1; break;
    default: s.items[g as ItemId] = true;
  }
}

/** What to do next, and where on the big map. */
export function goal(s: State): { text: string; link: string | null; who?: string } {
  const f = (n: string) => flag(s, n) > 0;
  if (!s.items.nadel) return { text: 'Sprich mit Oma Hasel.', link: 'innen:o', who: 'oma' };
  if (!f('boss:d1')) return { text: 'Such den Wurzelkeller im Flüsterwald, ganz im Westen.', link: 'd1' };
  if (!s.items.nuss) return { text: 'Läute die Glocke am Fluss südwestlich vom Dorf und besuche Maulwurf Buddel.', link: 'innen:m' };
  if (!f('boss:d2')) return { text: 'Spreng den Weg nach Osten frei. Auf dem Spiegelsee steht die alte Tropfenmühle.', link: 'd2' };
  if (!f('boss:d3')) return { text: 'Zieh dich über die Schlucht im Norden. Hinter dem Schnee liegt die Frostkammer.', link: 'd3' };
  if (!f('boss:d4')) return { text: 'Verbrenne die Dornen um die Alte Linde und bring ihr das Moosherz zurück.', link: 'd4' };
  return { text: s.moos < MOOS_ALL ? 'Das Tal blüht. Ein paar Moosmännchen sind noch unterwegs.' : 'Das Tal blüht. Alle sind zu Hause.', link: null };
}
