import { build, type Course, type HoleDef, type WorldId } from './course';
import { parse, type HoleId } from './holes';
import { boxOf, rect } from './shape';
import type { State } from './world';

/** Special conditions on a hole that is known from the tour. `dark` only hides the aiming dots. */
export type Mod = 'ice' | 'moon' | 'rubber' | 'wind' | 'dark';
export interface Trick {
  name: string; hole: HoleId; mod?: Mod;
  /** The hole has to be finished within this many strokes ... */
  strokes: number;
  /** ... and meet one of these, if given. `banks` counts the curbs touched by the last putt. */
  banks?: number; clean?: boolean; coins?: boolean; bumps?: number; seconds?: number;
}
export const MODS: Record<Mod, string> = { ice: 'Alles Eis', moon: 'Mondschwerkraft', rubber: 'Gummibanden', wind: 'Seitenwind', dark: 'Ohne Ziellinie' };

/** Never reorder: medals are stored by position. New ones go to the end of their world only in a new list. */
export const TRICKS: Trick[] = [
  { name: 'Über Eck', hole: 'wiese/0', strokes: 1, banks: 2 },
  { name: 'Wiese auf Eis', hole: 'wiese/1', mod: 'ice', strokes: 2 },
  { name: 'Blumenregen', hole: 'wiese/5', strokes: 3, bumps: 4 },
  { name: 'Goldrausch', hole: 'wiese/3', strokes: 3, coins: true },
  { name: 'Kaugummi', hole: 'zucker/1', mod: 'rubber', strokes: 2 },
  { name: 'Nichts verkleckert', hole: 'zucker/0', strokes: 2, clean: true },
  { name: 'Eiltempo', hole: 'zucker/5', strokes: 9, seconds: 7 },
  { name: 'Naschkatze', hole: 'zucker/2', strokes: 3, coins: true },
  { name: 'Steife Brise', hole: 'lagune/0', mod: 'wind', strokes: 2 },
  { name: 'Krabbeneile', hole: 'lagune/2', strokes: 9, seconds: 6 },
  { name: 'Muschelbande', hole: 'lagune/4', strokes: 2, banks: 4 },
  { name: 'Augen zu, Floß da', hole: 'lagune/1', mod: 'dark', strokes: 3 },
  { name: 'Finsternis', hole: 'spuk/1', mod: 'dark', strokes: 2 },
  { name: 'Glatter Kessel', hole: 'spuk/6', mod: 'ice', strokes: 2 },
  { name: 'Uhrmacherhand', hole: 'spuk/3', strokes: 1, clean: true },
  { name: 'Geistergold', hole: 'spuk/8', strokes: 4, coins: true },
  { name: 'Mondschanze', hole: 'frost/2', mod: 'moon', strokes: 2 },
  { name: 'Lawinenlauf', hole: 'frost/6', strokes: 9, seconds: 11 },
  { name: 'Eiskunstlauf', hole: 'frost/0', strokes: 2, clean: true },
  { name: 'Eisbande', hole: 'frost/3', strokes: 2, banks: 4 },
  { name: 'Kratertaler', hole: 'sterne/1', strokes: 2, coins: true },
  { name: 'Blinder Pilot', hole: 'sterne/0', mod: 'dark', strokes: 2 },
  { name: 'Meteorhagel', hole: 'sterne/4', mod: 'rubber', strokes: 2 },
  { name: 'Kometenzeit', hole: 'sterne/3', strokes: 9, seconds: 9 },
  { name: 'Etüde auf Eis', hole: 'spiel/1', mod: 'ice', strokes: 3 },
  { name: 'Trommelwirbel', hole: 'spiel/4', strokes: 4, bumps: 5 },
  { name: 'Fahrplan im Kopf', hole: 'spiel/2', mod: 'dark', strokes: 2 },
  { name: 'Blitzputz', hole: 'spiel/3', strokes: 9, seconds: 12 },
  { name: 'Drache hat Schnupfen', hole: 'schloss/2', strokes: 9, seconds: 6 },
  { name: 'Visier zu', hole: 'schloss/6', mod: 'dark', strokes: 2 },
  { name: 'Spiegelfechter', hole: 'schloss/7', strokes: 2, banks: 4 },
  { name: 'Kronjuwelen', hole: 'schloss/8', strokes: 4, coins: true },
  { name: 'Blindflug', hole: 'rummel/7', mod: 'dark', strokes: 2 },
  { name: 'Sprung ins Gold', hole: 'rummel/0', strokes: 2, coins: true },
  { name: 'Drehwurm', hole: 'rummel/4', strokes: 9, seconds: 9 },
  { name: 'Autoscooter im Regen', hole: 'rummel/5', mod: 'ice', strokes: 2 },
];

export function goalText(t: Trick) {
  const n = t.strokes === 1 ? 'mit einem Schlag' : `mit höchstens ${t.strokes} Schlägen`;
  if (t.seconds) return `Loche in ${t.seconds} Sekunden ein. Die Uhr läuft ab dem ersten Schlag.`;
  if (t.banks) return `Loche ${n} ein. ${t.strokes === 1 ? 'Er' : 'Der letzte'} muss vorher ${t.banks}-mal an die Bande.`;
  if (t.clean) return `Loche ${n} ein, ohne eine Bande zu berühren.`;
  if (t.coins) return `Sammle alle drei Knöpfe und loche ${n} ein.`;
  if (t.bumps) return `Hüpfe ${t.bumps}-mal ab und loche ${n} ein.`;
  return `Loche ${n} ein.`;
}

const seconds = (s: State) => (s.since === undefined ? 0 : (s.tick - s.since) / 60);
/** Where the attempt stands. A lost one can be broken off at once. */
export function judge(t: Trick, s: State): 'open' | 'won' | 'lost' {
  if ((t.clean && s.walls) || (t.seconds && seconds(s) > t.seconds) || s.strokes > t.strokes) return 'lost';
  if (s.mode !== 'cup') return s.strokes >= t.strokes && s.mode === 'play' && s.still > 10 ? 'lost' : 'open';
  return (!t.banks || (s.banks ?? 0) >= t.banks) && (!t.coins || s.coins === 7) && (!t.bumps || (s.bumps ?? 0) >= t.bumps) ? 'won' : 'lost';
}
/** Short live line for the screen. */
export function standing(t: Trick, s: State) {
  if (t.seconds) return `${Math.max(0, t.seconds - seconds(s)).toFixed(1)} s`;
  if (t.bumps) return `${Math.min(t.bumps, s.bumps ?? 0)} von ${t.bumps} Hüpfern`;
  if (t.banks) return `${Math.min(t.banks, s.banks ?? 0)} von ${t.banks} Banden`;
  if (t.clean) return 'Keine Bande';
  return t.mod ? MODS[t.mod] : '';
}

function bend(def: HoleDef, mod?: Mod): HoleDef {
  if (mod === 'ice') return { ...def, turf: 'ice' };
  if (mod === 'moon') return { ...def, gravity: 5 };
  if (mod === 'rubber') return { ...def, bounce: 1.02 };
  if (mod === 'wind') { const [x0, y0, x1, y1] = boxOf(def.decks.map((d) => d.shape.box)); return { ...def, patches: [...(def.patches ?? []), { kind: 'wind', shape: rect(x0, y0 + 2.2, x1, y1, 0), dir: 0, power: 2.2 }] }; }
  return def;
}
export const trickWorld = (t: Trick): WorldId => parse(t.hole).world;
export const courseOfTrick = (t: Trick): Course => build(bend(parse(t.hole).def, t.mod), trickWorld(t) === 'lagune');
