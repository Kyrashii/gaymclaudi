import type { Battle } from './battle';
import type { Run } from './run';
import type { Hooks, HeroId, RelicInst } from './types';

export interface RelicDef extends Hooks<RelicInst> {
  name: string;
  text: string;
  /** 0 starter, 1 common, 2 uncommon, 3 rare, 4 boss, 5 only from events */
  rarity: 0 | 1 | 2 | 3 | 4 | 5;
  hero?: HeroId;
  /** More Puste every turn. */
  puste?: number;
  /** Shows the counter on the icon. */
  counts?: boolean;
  got?(r: Run): void;
}
/** Counts to `goal`, then fires. */
const every = (b: Battle, me: RelicInst, goal: number, then: () => void) => { if (++me.n >= goal) { me.n = 0; b.relic(me); then(); } };
const say = (f: (b: Battle, me: RelicInst) => void) => (b: Battle, me: RelicInst) => { b.relic(me); f(b, me); };

export const RELICS: Record<string, RelicDef> = {
  schleife: { name: 'Rote Schleife', rarity: 0, hero: 'bruno', text: 'Nach jedem Kampf heilst du 6 Watte.', won: say((b) => b.heal(6)) },
  muschelkamm: { name: 'Muschelkamm', rarity: 0, hero: 'okka', text: 'In der ersten Runde ziehst du 2 Karten mehr.', turnStart: (b, me) => { if (b.s.turn === 1) { b.relic(me); b.draw(2); } } },
  schluesselchen: { name: 'Schlüsselchen', rarity: 0, hero: 'pim', text: 'Jeder Kampf beginnt mit 4 Schwung.', start: say((b) => b.give(b.hero, 'schwung', 4)) },
  gloeckchen: { name: 'Glöckchen', rarity: 0, hero: 'wolke', text: 'Jeder Kampf beginnt mit einem Bockschäfchen.', start: say((b) => b.call('bock')) },

  stoepsel: { name: 'Badewannenstöpsel', rarity: 1, text: 'Jeder Kampf beginnt mit 10 Kissen.', start: say((b) => b.shield(b.hero, 10)) },
  murmelsack: { name: 'Murmelsack', rarity: 1, text: 'Zu Kampfbeginn bekommen alle Gegner 1 Offene Naht.', start: say((b) => b.giveAll('naht', 1)) },
  kakaotasse: { name: 'Kakaotasse', rarity: 1, text: 'In der ersten Runde hast du 1 Puste mehr.', turnStart: (b, me) => { if (b.s.turn === 1) { b.relic(me); b.puste(1); } } },
  nadelkissen: { name: 'Nadelkissen', rarity: 1, text: 'Jeder Kampf beginnt mit 3 Nadeln.', start: say((b) => b.give(b.hero, 'nadeln', 3)) },
  boxhandschuh: { name: 'Boxhandschuh', rarity: 1, text: 'Jeder Kampf beginnt mit 1 Mumm.', start: say((b) => b.give(b.hero, 'mumm', 1)) },
  wollsocke: { name: 'Wollsocke', rarity: 1, text: 'Jeder Kampf beginnt mit 1 Flausch.', start: say((b) => b.give(b.hero, 'flausch', 1)) },
  ersatzwatte: { name: 'Ersatzwatte', rarity: 1, text: 'In dich passen 8 Watte mehr.', got: (r) => r.grow(8) },
  pflasterdose: { name: 'Pflasterdose', rarity: 1, text: 'Zu Kampfbeginn heilst du 2 Watte.', start: say((b) => b.heal(2)) },
  sparschwein: { name: 'Sparschwein', rarity: 1, text: 'Du findest 25 % mehr Knöpfe.' },
  traumfeder: { name: 'Daunenfeder', rarity: 1, text: 'Endet deine Runde ohne Kissen, bekommst du 6.', turnEnd: (b, me) => { if (!b.hero.block) { b.relic(me); b.shield(b.hero, 6); } } },
  kreisel: { name: 'Brummkreisel', rarity: 1, counts: true, text: 'Alle 10 gespielten Karten ziehst du 1 Karte.', played: (b, me) => every(b, me, 10, () => b.draw(1)) },
  stimmgabel: { name: 'Stimmgabel', rarity: 1, counts: true, text: 'Jeder 10. Hieb macht doppelten Schaden.', played: (b, me, _c, d) => { if (d.type === 'hieb') { if (++me.n >= 10) { me.n = 0; b.relic(me); } } } },
  taschenuhr: { name: 'Taschenuhr', rarity: 1, text: 'Spielst du höchstens 3 Karten in einer Runde, ziehst du nächste Runde 2 mehr.', turnEnd: (b, me) => { if (b.s.played <= 3) { b.relic(me); b.give(b.hero, 'gleichkarten', 2); } } },
  knallfrosch: { name: 'Knallfrosch', rarity: 1, text: 'Verlierst du im Kampf zum ersten Mal Watte, ziehst du 3 Karten.', start: (_b, me) => { me.n = 0; }, hurt: (b, me) => { if (!me.n) { me.n = 1; b.relic(me); b.draw(3); } } },
  bonbonglas: { name: 'Bonbonglas', rarity: 1, text: 'Platz für 2 Naschereien mehr.', got: (r) => { r.s.candy.push(null, null); } },
  lupe: { name: 'Lupe', rarity: 1, text: 'Offene Nähte bringen dir 75 % statt 50 % mehr Schaden.' },

  papierstern: { name: 'Papierstern', rarity: 2, text: 'Jeder 3. Hieb einer Runde gibt 1 Mumm.', played: (b, me, _c, d) => { if (d.type === 'hieb' && b.s.hiebe % 3 === 0) { b.relic(me); b.give(b.hero, 'mumm', 1); } } },
  faecher: { name: 'Fächer', rarity: 2, text: 'Jeder 3. Hieb einer Runde gibt 5 Kissen.', played: (b, me, _c, d) => { if (d.type === 'hieb' && b.s.hiebe % 3 === 0) { b.relic(me); b.shield(b.hero, 5); } } },
  schwungfeder: { name: 'Pfauenfeder', rarity: 2, text: 'Jeder 3. Hieb einer Runde gibt 1 Flausch.', played: (b, me, _c, d) => { if (d.type === 'hieb' && b.s.hiebe % 3 === 0) { b.relic(me); b.give(b.hero, 'flausch', 1); } } },
  briefoeffner: { name: 'Brieföffner', rarity: 2, text: 'Jeder 3. Kniff einer Runde macht 5 Schaden an allen Gegnern.', played: (b, me, _c, d) => { if (d.type === 'kniff' && b.s.kniffe % 3 === 0) { b.relic(me); b.bumpAll(5); } } },
  regenschirm: { name: 'Regenschirm', rarity: 2, text: 'In der zweiten Runde bekommst du 14 Kissen.', turnStart: (b, me) => { if (b.s.turn === 2) { b.relic(me); b.shield(b.hero, 14); } } },
  kullerauge: { name: 'Kullerauge', rarity: 2, text: 'Spielst du einen Traum, heilst du 3 Watte.', played: (b, me, _c, d) => { if (d.type === 'traum') { b.relic(me); b.heal(3); } } },
  mutbrief: { name: 'Mutbrief', rarity: 2, text: 'Vor einem Boss heilst du 22 Watte.', start: (b, me) => { if (b.s.kind === 'boss') { b.relic(me); b.heal(22); } } },
  notration: { name: 'Notration', rarity: 2, text: 'Hast du nach einem Kampf höchstens die Hälfte deiner Watte, heilst du 10.', won: (b, me) => { if (b.hero.hp <= b.hero.max / 2) { b.relic(me); b.heal(10); } } },
  sanduhr: { name: 'Eieruhr', rarity: 2, counts: true, text: 'Alle 3 Mal Mischen bekommst du 2 Puste.', shuffled: (b, me) => every(b, me, 3, () => b.puste(2)) },
  naehkaestchen: { name: 'Nähkästchen', rarity: 2, text: 'Schlafen in der Kuschelecke heilt 14 Watte mehr.' },
  steckenpferd: { name: 'Steckenpferd', rarity: 2, text: 'Raufbolde haben 25 % weniger Watte.' },
  goldfingerhut: { name: 'Goldener Fingerhut', rarity: 2, text: 'Neue Hiebe sind schon genäht.' },
  silberfingerhut: { name: 'Silberner Fingerhut', rarity: 2, text: 'Neue Kniffe sind schon genäht.' },
  kirschkern: { name: 'Kirschkern', rarity: 2, text: 'Fällt ein Gegner um: 1 Puste und 1 Karte.', foeDown: (b, me) => { if (!b.over) { b.relic(me); b.puste(1); b.draw(1); } } },
  honigtopf: { name: 'Honigtopf', rarity: 2, hero: 'bruno', text: 'Bekommst du auf einen Schlag mindestens 15 Kissen, gibt es 1 Mumm.', block: (b, me, n) => { if (n >= 15) { b.relic(me); b.give(b.hero, 'mumm', 1); } } },
  feder: { name: 'Kitzelfeder', rarity: 2, hero: 'okka', text: 'Immer wenn du Kitzel verteilst, ist es 1 mehr.' },
  oelkaennchen: { name: 'Ölkännchen', rarity: 2, hero: 'pim', text: 'Springt die Feder, ziehst du 2 Karten.', sprung: (b, me) => { b.relic(me); b.draw(2); } },
  abakus: { name: 'Abakus', rarity: 2, hero: 'wolke', text: 'Jeder Kampf beginnt mit 1 Zählkunst.', start: say((b) => b.give(b.hero, 'zaehlkunst', 1)) },

  eiswuerfel: { name: 'Eiswürfelform', rarity: 3, text: 'Übrige Puste bleibt für die nächste Runde.' },
  zinnsoldat: { name: 'Zinnsoldat', rarity: 3, text: 'Zu Rundenbeginn verlierst du nur 15 Kissen.' },
  blechdose: { name: 'Keksdose', rarity: 3, text: 'Immer wenn du Watte verlierst, ist es 1 weniger.' },
  kuckucksuhr: { name: 'Kuckucksuhr', rarity: 3, text: 'Zu Beginn der 7. Runde: 45 Schaden an allen Gegnern.', turnStart: (b, me) => { if (b.s.turn === 7) { b.relic(me); b.bumpAll(45); } } },
  schutzengel: { name: 'Schutzengel', rarity: 3, text: 'Geht dir die Watte aus, füllt er dich einmal zu 40 % auf.' },
  seifenblasen: { name: 'Seifenblasen', rarity: 3, text: 'Jede verbrauchte Karte macht 3 Schaden an allen Gegnern.', used: (b, me) => { b.relic(me); b.bumpAll(3); } },
  treuekarte: { name: 'Treuekarte', rarity: 3, text: 'Beim Krämer kostet alles 40 % weniger.' },
  teeservice: { name: 'Puppengeschirr', rarity: 3, text: 'Nach einer Kuschelecke beginnt der nächste Kampf mit 2 Puste mehr.', turnStart: (b, me) => { if (b.s.turn === 1 && me.n) { me.n = 0; b.relic(me); b.puste(2); } } },
  tintenpatrone: { name: 'Tintenpatrone', rarity: 3, hero: 'okka', text: 'Jeder Kampf beginnt mit 3 Klecksen auf der Hand.', turnStart: (b, me) => { if (b.s.turn === 1) { b.relic(me); for (let i = 0; i < 3; i++) b.make('klecks', 'hand'); } } },
  schneekugel: { name: 'Schneekugel', rarity: 3, hero: 'pim', text: 'Die Feder springt erst bei 13 Schwung und macht 10 Schaden mehr.' },
  gatter: { name: 'Gartentor', rarity: 3, hero: 'wolke', text: 'Deine Weide hat Platz für 1 Schäfchen mehr.', start: (b) => { b.s.slots++; } },
  bienenstock: { name: 'Bienenwachs', rarity: 3, hero: 'bruno', text: 'Verbrauchst du eine Karte, ziehst du 1 Karte.', used: (b, me) => { b.relic(me); b.draw(1); } },

  aufziehschluessel: { name: 'Aufziehschlüssel', rarity: 4, puste: 1, text: 'Jede Runde 1 Puste mehr. Alle Gegner beginnen mit 1 Mumm.' },
  naschverbot: { name: 'Zahnbürste', rarity: 4, puste: 1, text: 'Jede Runde 1 Puste mehr. Du findest keine Naschereien mehr.' },
  schlafmaske: { name: 'Schlafmaske', rarity: 4, puste: 1, text: 'Jede Runde 1 Puste mehr. In der Kuschelecke kannst du nicht mehr schlafen.' },
  kleingedrucktes: { name: 'Das Kleingedruckte', rarity: 4, puste: 1, text: 'Jede Runde 1 Puste mehr. Kampfbelohnungen zeigen nur noch 2 Karten.' },
  dritterarm: { name: 'Dritter Ärmel', rarity: 4, text: 'Du ziehst jede Runde 1 Karte mehr. In dich passen 6 Watte mehr.', got: (r) => r.grow(6) },
  sternenhimmel: { name: 'Leuchtsterne', rarity: 4, text: 'Nach jedem Kampf heilst du 9 Watte.', won: say((b) => b.heal(9)) },
  naehmaschine: { name: 'Nähmaschine', rarity: 4, text: 'Näht sofort alle Startkarten in deinem Deck.', got: (r) => r.sewStarters() },
  altkleidersack: { name: 'Altkleidersack', rarity: 4, text: 'Nimmt sofort 2 zufällige Startkarten aus deinem Deck.', got: (r) => r.dropStarters(2) },
  superkleber: { name: 'Superkleber', rarity: 4, text: 'Jeder Kampf beginnt mit 2 Mumm und 2 Flausch.', start: say((b) => { b.give(b.hero, 'mumm', 2); b.give(b.hero, 'flausch', 2); }) },

  mausezahn: { name: 'Mausezahn', rarity: 5, text: 'Raufbolde und Bosse beginnen mit 2 Offenen Nähten.', start: (b, me) => { if (b.s.kind !== 'fight') { b.relic(me); b.giveAll('naht', 2); } } },
  spielkarte: { name: 'Herzdame', rarity: 5, text: 'Jeder Kampf beginnt mit einem zufälligen Traum auf der Hand. Er kostet nichts.', turnStart: (b, me) => { if (b.s.turn === 1) { b.relic(me); b.make(b.random((d) => d.hero === b.party.hero && d.type === 'traum'), 'hand', false, { now: 0 }); } } },
  sockenpaar: { name: 'Das Sockenpaar', rarity: 5, text: 'Jeder Kampf beginnt mit 1 Imprägniert und 5 Kissen.', start: say((b) => { b.give(b.hero, 'impraegniert', 1); b.shield(b.hero, 5); }) },
};
