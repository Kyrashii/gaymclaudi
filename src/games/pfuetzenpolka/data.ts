import type { Move } from './play/chart';
import type { SongId } from './music/songs';

export type PlaceId = 'tonne' | 'daecher' | 'teich' | 'bucht' | 'wolken';
export type BossId = 'wurm' | 'ratte' | 'wels' | 'krake' | 'wolke';
export interface Line { who: 'band' | BossId; text: string }
export interface Track { song: SongId; hint: string; moves: Move[]; /** Shown before the song the first time. */ learn?: Move | 'tap' | 'duel' }
export interface Place { id: PlaceId; name: string; about: string; boss: BossId; bossName: string; tracks: Track[]; before: Line[]; after: Line[]; colors: { sky: string; card: string; ink: string } }

const all: Move[] = ['pair', 'hold', 'slide', 'flick', 'roll'];
export const PLACES: Place[] = [
  { id: 'tonne', name: 'Regentonne', about: 'Hinterm Schuppen fängt alles an.', boss: 'wurm', bossName: 'Gräfin Ringel', colors: { sky: '#7fc6c9', card: '#e9f3c9', ink: '#2f5a4d' },
    tracks: [
      { song: 'tropfen', hint: 'Tippe, wenn der Tropfen auf die Trommel fällt.', moves: ['pair'], learn: 'tap' },
      { song: 'stiefel', hint: 'Rein in die Stiefel und kräftig stampfen.', moves: ['pair', 'roll'], learn: 'pair' },
      { song: 'schneckenpost', hint: 'Immer mit der Ruhe. Lange Strahlen festhalten.', moves: ['pair', 'hold'], learn: 'hold' },
      { song: 'wurmwalzer', hint: 'Gräfin Ringel spielt vor, du spielst nach.', moves: ['pair', 'hold', 'roll'], learn: 'duel' },
    ],
    before: [{ who: 'wurm', text: 'Halt! Wer trommelt da auf meinem Dach?' }, { who: 'band', text: 'Der Regen ist stumm geworden. Wir bringen ihm das Klingen wieder bei!' }, { who: 'wurm', text: 'Dann beweist es. Mein Walzer, meine Regeln. Ich spiele vor.' }],
    after: [{ who: 'wurm', text: 'Hach. So geschunkelt habe ich seit der letzten Teilung nicht mehr.' }, { who: 'wurm', text: 'Der Ton ist die Dachrinne hinauf verschwunden. Folgt ihm!' }] },
  { id: 'daecher', name: 'Dachrinnengasse', about: 'Nachts klingt hier jedes Blech.', boss: 'ratte', bossName: 'Rico Rinnstein', colors: { sky: '#3f4a86', card: '#ffe3b8', ink: '#3b2f63' },
    tracks: [
      { song: 'dachrinne', hint: 'Fische springen: antippen und wegwischen.', moves: ['pair', 'hold', 'flick'], learn: 'flick' },
      { song: 'laternenblues', hint: 'Dem Rinnsal mit dem Daumen folgen.', moves: ['pair', 'hold', 'slide'], learn: 'slide' },
      { song: 'katzenbossa', hint: 'Samtpfoten. Lass dir Zeit.', moves: ['pair', 'hold', 'slide', 'flick'] },
      { song: 'rattenska', hint: 'Rico spielt vor, und zwar flott.', moves: ['pair', 'flick', 'roll'], learn: 'duel' },
    ],
    before: [{ who: 'ratte', text: 'Ey, das hier ist mein Kanal. Eintritt nur mit Offbeat.' }, { who: 'band', text: 'Offbeat? Wir haben nasse Socken und gute Laune.' }, { who: 'ratte', text: 'Reicht. Drei, vier!' }],
    after: [{ who: 'ratte', text: 'Okay, okay. Ihr dürft an meinem Gully parken.' }, { who: 'ratte', text: 'Der Ton? Ist unten raus, in den Teich geblubbert.' }] },
  { id: 'teich', name: 'Seerosenteich', about: 'Glühwürmchen zählen den Takt.', boss: 'wels', bossName: 'Don Bartolo', colors: { sky: '#2f6f73', card: '#d7f0d8', ink: '#1f4a4d' },
    tracks: [
      { song: 'seerosenboot', hint: 'Lange Bögen, ruhige Daumen.', moves: ['hold', 'slide', 'pair'] },
      { song: 'gluehfunk', hint: 'Zwischen den Schlägen sitzt der Spaß.', moves: ['pair', 'hold', 'flick', 'roll'] },
      { song: 'libellenflug', hint: 'Nicht zählen, fliegen.', moves: ['pair', 'slide', 'flick', 'roll'] },
      { song: 'welstango', hint: 'Don Bartolo führt. Erst mal.', moves: all, learn: 'duel' },
    ],
    before: [{ who: 'wels', text: 'Hundert Jahre liege ich hier. Niemand tanzt mit mir.' }, { who: 'band', text: 'Weil du die Füße fehlen lässt?' }, { who: 'wels', text: 'Frechheit. Das gibt einen Tango.' }],
    after: [{ who: 'wels', text: 'Ich bin gerührt. Und geschüttelt.' }, { who: 'wels', text: 'Euer Ton treibt den Fluss hinunter. Zum Meer, Freunde!' }] },
  { id: 'bucht', name: 'Muschelbucht', about: 'Abendsonne, Sand in der Tuba.', boss: 'krake', bossName: 'Okta Oktave', colors: { sky: '#f39a6b', card: '#ffe7c4', ink: '#7a3d4a' },
    tracks: [
      { song: 'strandgut', hint: 'Zurücklehnen und trotzdem treffen.', moves: ['pair', 'hold', 'slide'] },
      { song: 'krabbencalypso', hint: 'Seitwärts denken.', moves: ['pair', 'hold', 'flick', 'roll'] },
      { song: 'flaschenpost', hint: 'Alle Mann an die Trommeln!', moves: all },
      { song: 'krakensurf', hint: 'Acht Arme gegen zwei Daumen.', moves: all, learn: 'duel' },
    ],
    before: [{ who: 'krake', text: 'Ich spiele Klavier mit acht Armen. Und ihr so?' }, { who: 'band', text: 'Mit Herz. Und mit Gummistiefeln.' }, { who: 'krake', text: 'Süß. Versucht mal, mitzukommen!' }],
    after: [{ who: 'krake', text: 'Uff. Knoten im dritten Arm. Ihr seid gut.' }, { who: 'krake', text: 'Der Ton ist verdunstet. Er hängt da oben, in den Wolken.' }] },
  { id: 'wolken', name: 'Wolkenburg', about: 'Von hier kommt jeder Tropfen.', boss: 'wolke', bossName: 'Donnerlotte', colors: { sky: '#6d6fb5', card: '#e8e3ff', ink: '#3d3570' },
    tracks: [
      { song: 'nieselregen', hint: 'Ganz leise. Ganz genau.', moves: ['pair', 'hold', 'slide', 'flick'] },
      { song: 'blitzableiter', hint: 'Es knistert in den Daumen.', moves: all },
      { song: 'hagelkorn', hint: 'Augen auf, das wird schnell.', moves: all },
      { song: 'donnerlotte', hint: 'Das letzte Duell. Hör ihr gut zu.', moves: all, learn: 'duel' },
      { song: 'regenbogenparade', hint: 'Alle spielen mit!', moves: all },
    ],
    before: [{ who: 'wolke', text: 'Ich habe den Ton genommen. Alle schimpfen über den Regen!' }, { who: 'band', text: 'Wir nicht. Wir haben extra Gummistiefel an.' }, { who: 'wolke', text: '… Wirklich? Dann spielt. So laut ihr könnt!' }],
    after: [{ who: 'wolke', text: 'Das war das Schönste, was je zu mir hinaufgeklungen ist.' }, { who: 'wolke', text: 'Hier habt ihr den Ton zurück. Und einen Regenbogen dazu.' }] },
];
export const TRACKS = PLACES.flatMap((p) => p.tracks);
export const placeOf = (song: SongId) => PLACES.find((p) => p.tracks.some((t) => t.song === song))!;
export const trackOf = (song: SongId) => TRACKS.find((t) => t.song === song)!;

export const LEVELS = [{ name: 'Niesel', about: 'Ein Daumen reicht' }, { name: 'Schauer', about: 'Zwei Daumen' }, { name: 'Wolkenbruch', about: 'Ganze Melodie' }, { name: 'Sintflut', about: 'Wasserratten' }] as const;

export type MemberId = 'frosch' | 'otter' | 'axolotl' | 'ente';
export const MEMBERS: { id: MemberId; name: string; plays: string; color: string }[] = [
  { id: 'frosch', name: 'Quentin', plays: 'Tuba', color: '#7fd96b' },
  { id: 'otter', name: 'Ottilie', plays: 'Akkordeon', color: '#ffb84d' },
  { id: 'axolotl', name: 'Lotti', plays: 'Glockenspiel', color: '#ff8fc0' },
  { id: 'ente', name: 'Erpel', plays: 'Trompete', color: '#6fc3ff' },
];

export type HatId = 'suedwester' | 'blume' | 'krone' | 'zylinder' | 'pilz' | 'muetze' | 'pirat' | 'kochtopf' | 'schleife' | 'stern';
export const HATS: Record<HatId, { name: string; price: number; wish?: string }> = {
  suedwester: { name: 'Südwester', price: 60 }, blume: { name: 'Seerose', price: 60 }, schleife: { name: 'Schleife', price: 90 }, muetze: { name: 'Bommelmütze', price: 120 },
  pilz: { name: 'Fliegenpilz', price: 160 }, kochtopf: { name: 'Kochtopf', price: 200 }, zylinder: { name: 'Zylinder', price: 260 },
  pirat: { name: 'Kapitänshut', price: 0, wish: 'bucht' }, stern: { name: 'Sternchen', price: 0, wish: 'sterne' }, krone: { name: 'Krone', price: 0, wish: 'krone' },
};

export type CharmId = 'schirm' | 'schnecke' | 'espresso' | 'spiegel' | 'ente' | 'alles';
/** One charm can be taken along. It changes the rules and what a song pays. */
export const CHARMS: Record<CharmId, { name: string; about: string; price: number; pay: number }> = {
  schirm: { name: 'Regenschirm', about: 'Die ersten 4 Patzer kosten die Serie nicht.', price: 50, pay: 1 },
  ente: { name: 'Quietscheente', about: 'Trefferfenster 40 % größer.', price: 80, pay: 0.8 },
  schnecke: { name: 'Schneckentempo', about: 'Das Lied spielt 20 % langsamer. Gut zum Üben.', price: 80, pay: 0.6 },
  spiegel: { name: 'Taschenspiegel', about: 'Links und rechts vertauscht.', price: 100, pay: 1.15 },
  espresso: { name: 'Espresso', about: 'Das Lied spielt 20 % schneller.', price: 140, pay: 1.4 },
  alles: { name: 'Wackelsteg', about: 'Ein Patzer, und das Lied ist aus.', price: 160, pay: 1.6 },
};

export interface Totals { songs: number; perfect: number; streak: number; stars: number; crowns: number; rainbows: number; days: number; rolls: number; hard: number; places: number; rounds: number; own: number }
export const WISHES: Record<string, { text: string; goal: number; pearls: number; hat?: HatId; read(t: Totals): number }> = {
  lieder5: { text: 'Spiele 5 Lieder', goal: 5, pearls: 40, read: (t) => t.songs },
  serie50: { text: 'Schaffe eine Serie von 50', goal: 50, pearls: 40, read: (t) => t.streak },
  perfekt500: { text: 'Triff 500 Tropfen perfekt', goal: 500, pearls: 60, read: (t) => t.perfect },
  regenbogen: { text: 'Male 10 Regenbögen', goal: 10, pearls: 60, read: (t) => t.rainbows },
  bucht: { text: 'Erreiche die Muschelbucht', goal: 4, pearls: 50, hat: 'pirat', read: (t) => t.places },
  tag: { text: 'Spiele an 3 Tagen das Lied des Tages', goal: 3, pearls: 80, read: (t) => t.days },
  serie150: { text: 'Schaffe eine Serie von 150', goal: 150, pearls: 100, read: (t) => t.streak },
  sterne: { text: 'Sammle 45 Sterne', goal: 45, pearls: 80, hat: 'stern', read: (t) => t.stars },
  hart: { text: 'Hol 3 Sterne auf Wolkenbruch bei 8 Liedern', goal: 8, pearls: 150, read: (t) => t.hard },
  perfekt5000: { text: 'Triff 5000 Tropfen perfekt', goal: 5000, pearls: 200, read: (t) => t.perfect },
  dauer4: { text: 'Überstehe 4 Runden Dauerregen', goal: 4, pearls: 60, read: (t) => t.rounds },
  dauer10: { text: 'Überstehe 10 Runden Dauerregen', goal: 10, pearls: 180, read: (t) => t.rounds },
  werkstatt: { text: 'Behalte 3 Lieder aus der Werkstatt', goal: 3, pearls: 50, read: (t) => t.own },
  krone: { text: 'Spiele 12 Lieder ganz ohne Patzer', goal: 12, pearls: 200, hat: 'krone', read: (t) => t.crowns },
};
