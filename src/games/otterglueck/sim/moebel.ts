/** What Herr Kropf's guests have wished for: furniture, and who likes what. */
import { REGION_IDS, creature, type RegionId, type Temper } from './data';

export type ThingId = 'ananas' | 'wimpel' | 'anker' | 'stiefel' | 'sofa' | 'lampions' | 'teekanne' | 'schaukel' | 'klavier' | 'leuchtturm' | 'quallenlampe' | 'wanne' | 'kamin' | 'burg' | 'kugel' | 'disko' | 'papiermond' | 'karussell';
/** What a guest does with it. */
export type Play = 'verstecken' | 'ruhen' | 'tanzen' | 'kreisen';
export const PLAY: Record<Play, { text: string; loved: Temper[] }> = {
  verstecken: { text: 'Zum Verstecken', loved: ['scheu'] },
  ruhen: { text: 'Zum Faulenzen', loved: ['traege'] },
  tanzen: { text: 'Zum Tanzen', loved: ['verspielt'] },
  kreisen: { text: 'Zum Umkreisen', loved: ['neugierig', 'gierig'] },
};
export interface Thing { name: string; play: Play; hangs?: boolean; region: RegionId; cost: number; /** Where the fun happens, in pixels from the foot (or from the hook in the ceiling). */ x: number; y: number }
export const THINGS: Record<ThingId, Thing> = {
  ananas: { name: 'Ananas-Suite', play: 'verstecken', region: 'heimat', cost: 0, x: 0, y: -10 },
  wimpel: { name: 'Wimpelkette', play: 'kreisen', hangs: true, region: 'heimat', cost: 0, x: 0, y: 18 },
  anker: { name: 'Omas Anker', play: 'kreisen', region: 'heimat', cost: 180, x: 0, y: -26 },
  stiefel: { name: 'Gummi\u00adstiefel', play: 'verstecken', region: 'heimat', cost: 260, x: 5, y: -10 },
  sofa: { name: 'Muschelsofa', play: 'ruhen', region: 'koralle', cost: 420, x: 0, y: -16 },
  lampions: { name: 'Lampions', play: 'kreisen', hangs: true, region: 'koralle', cost: 520, x: 0, y: 24 },
  klavier: { name: 'Klavier', play: 'tanzen', region: 'koralle', cost: 680, x: 0, y: -40 },
  teekanne: { name: 'Teekanne', play: 'verstecken', region: 'nebel', cost: 900, x: 0, y: -11 },
  schaukel: { name: 'Seetang\u00adschaukel', play: 'ruhen', hangs: true, region: 'nebel', cost: 1100, x: 0, y: 53 },
  quallenlampe: { name: 'Quallen\u00adlampe', play: 'kreisen', hangs: true, region: 'nebel', cost: 1300, x: 0, y: 34 },
  leuchtturm: { name: 'Kleiner Leucht\u00adturm', play: 'kreisen', region: 'eis', cost: 1700, x: 0, y: -50 },
  kamin: { name: 'Unterwasser\u00adkamin', play: 'ruhen', region: 'eis', cost: 2000, x: 20, y: -10 },
  kugel: { name: 'Diskokugel', play: 'tanzen', hangs: true, region: 'eis', cost: 2400, x: 0, y: 76 },
  wanne: { name: 'Blubber\u00adwanne', play: 'ruhen', region: 'glut', cost: 3000, x: 0, y: -21 },
  disko: { name: 'Tanzfläche', play: 'tanzen', region: 'glut', cost: 3600, x: 0, y: -24 },
  burg: { name: 'Sandburg', play: 'verstecken', region: 'stern', cost: 4800, x: 0, y: -10 },
  papiermond: { name: 'Papiermond', play: 'kreisen', hangs: true, region: 'stern', cost: 5200, x: 0, y: 44 },
  karussell: { name: 'Fisch\u00adkarussell', play: 'kreisen', region: 'stern', cost: 6400, x: 0, y: -30 },
};
export const THING_IDS = Object.keys(THINGS) as ThingId[];
/** Five places on every floor of the house: three to stand, two to hang. `x` is the share of the width. */
export const SLOTS: { x: number; hangs: boolean }[] = [{ x: 0.19, hangs: false }, { x: 0.5, hangs: false }, { x: 0.81, hangs: false }, { x: 0.29, hangs: true }, { x: 0.71, hangs: true }];
export type Floor = (ThingId | null)[];
export const EMPTY: Floor = SLOTS.map(() => null);

/** Is there somebody on this floor whose favourite pastime this is? */
export const loved = (t: ThingId, guests: string[]) => guests.some((id) => PLAY[THINGS[t].play].loved.includes(creature(id).temper));
/** Tips grow with every piece, and more so when somebody uses it. */
export const comfort = (floor: Floor, guests: string[]) => floor.reduce((n, t) => n + (t ? (loved(t, guests) ? 0.12 : 0.06) : 0), 1);
export const things = (rooms: Partial<Record<RegionId, Floor>>) => REGION_IDS.reduce((n, r) => n + (rooms[r]?.filter(Boolean).length ?? 0), 0);
