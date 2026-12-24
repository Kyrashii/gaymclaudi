import type { State } from './state';

/** Badges on Mirle's cape. Each one changes how she plays; only a few fit at once. */
export const PINS = ['klee', 'zucker', 'tatze', 'beere', 'stachel', 'muschel', 'zwilling', 'glocke', 'wabe', 'funke', 'krone', 'feder', 'watte', 'donner', 'pfote', 'mond'] as const;
export type PinId = (typeof PINS)[number];

export const PIN_TEXT: Record<PinId, { name: string; text: string; hint: string }> = {
  klee: { name: 'Glücksklee', text: 'Büsche und Gegner lassen viel mehr fallen.', hint: 'Schnecks Laden hat so etwas.' },
  zucker: { name: 'Zuckerwürfel', text: 'Mirle läuft schneller.', hint: 'Liegt irgendwo in den Dünen.' },
  tatze: { name: 'Bärentatze', text: 'Die Nadel reicht weiter.', hint: 'Klappert in der Tropfenmühle.' },
  beere: { name: 'Wutbeere', text: 'Mit höchstens zwei Herzen triffst du fester.', hint: 'Fledder bewachen sie in einem Loch.' },
  stachel: { name: 'Igelstachel', text: 'Wen du beim Rollen erwischst, den piekst es.', hint: 'Steckt im Schnee, ganz im Osten.' },
  muschel: { name: 'Schutzmuschel', text: 'In jedem Raum prallt der erste Treffer ab. Draußen wächst sie alle 20 Sekunden nach.', hint: 'Eingefroren in der Frostkammer.' },
  zwilling: { name: 'Zwillingsnuss', text: 'Zwei Knallnüsse auf einmal, und sie wachsen schneller.', hint: 'Unter den Wurzeln der Linde.' },
  glocke: { name: 'Moosglöckchen', text: 'Klingelt, wenn ein Moosmännchen in der Nähe ist, und zeigt hin.', hint: 'Die Moosmutter verschenkt es gern.' },
  wabe: { name: 'Honigwabe', text: 'Nach acht schlafenden Gegnern wächst ein halbes Herz nach.', hint: 'Ein kleiner Schlummer bringt sie.' },
  funke: { name: 'Sternfunke', text: 'Mit vollen Herzen wirft jeder Hieb einen Funken.', hint: 'Nur wer tief schläft, findet ihn.' },
  krone: { name: 'Traumkrone', text: 'Der Wirbel lädt doppelt so schnell und reicht weiter.', hint: 'Vier Schläfer träumen davon.' },
  feder: { name: 'Daunenfeder', text: 'Du rollst weiter und kannst sofort noch mal.', hint: 'Lohn für flinke Postmäuse.' },
  watte: { name: 'Wattebausch', text: 'Du gleitest länger, und ein Sturz in die Tiefe tut nicht mehr weh.', hint: 'Schwebt mitten im Wolkennest.' },
  donner: { name: 'Donnerknopf', text: 'Der dritte Hieb wirft Blitze auf alle, die in der Nähe stehen.', hint: 'Liegt auf der Insel im Teich auf der Lindenwiese.' },
  pfote: { name: 'Rennpfote', text: 'Nach jeder Rolle läufst du kurz viel schneller.', hint: 'Für drei Medaillen an den Startpfosten im Tal.' },
  mond: { name: 'Mondlaterne', text: 'Drei Glühwürmchen kreisen um dich und zwicken jeden, der zu nah kommt.', hint: 'Frau Stachelbeer träumt von einem Laternenfest.' },
};

export const ownsPin = (s: State, p: PinId) => (s.flags[`pin:${p}`] ?? 0) > 0;
/** Two to begin with, one more after the second sleeper and one for a full beetle book. */
export const pinRoom = (s: State) => 2 + (s.flags['boss:d2'] ? 1 : 0) + (s.flags.haken ? 1 : 0);
export function togglePin(s: State, p: PinId): boolean {
  if (s.pins.includes(p)) { s.pins = s.pins.filter((q) => q !== p); return true; }
  if (!ownsPin(s, p) || s.pins.length >= pinRoom(s)) return false;
  s.pins = [...s.pins, p];
  return true;
}
