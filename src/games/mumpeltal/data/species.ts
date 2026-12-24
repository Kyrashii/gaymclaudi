import type { MoveId } from './moves';
import type { Type } from './types';

export const TRAITS = {
  endspurt: ['Endspurt', 'Unter einem Drittel der Kraftpunkte trifft es deutlich härter.'],
  duftwolke: ['Duftwolke', 'Senkt beim Auftritt die Kraft des Gegners.'],
  dickfell: ['Dickes Fell', 'Der erste Treffer jedes Kampfes tut nur halb so weh.'],
  stachelig: ['Stachelig', 'Wer es trifft, piekst sich ein wenig.'],
  hellwach: ['Hellwach', 'Kann nicht einschlafen und nicht verwirrt werden.'],
  feuerfest: ['Feuerfest', 'Kann nicht versengt werden. Glut trifft es schwächer.'],
  leichtfuss: ['Leichtfuß', 'Beginnt jeden Kampf mit mehr Tempo.'],
  langatmig: ['Langer Atem', 'Beginnt jeden Kampf mit zwei Puste mehr.'],
  moosig: ['Moosig', 'Heilt sich jede Runde ein bisschen.'],
  spuk: ['Spuk', 'Manche Angriffe gehen einfach hindurch.'],
  glueckspilz: ['Glückspilz', 'Landet viel öfter Volltreffer.'],
  sammler: ['Sammler', 'Findet nach dem Kampf manchmal etwas.'],
} as const;
export type Trait = keyof typeof TRAITS;

export interface Species {
  nr: number;
  name: string;
  types: [Type] | [Type, Type];
  /** Kraftpunkte, Kraft, Schutz, Tempo at the scale of 100. */
  base: [kp: number, kraft: number, schutz: number, tempo: number];
  trait: Trait;
  /** 0..255, how easily a ribbon holds. */
  easy: number;
  learn: [level: number, move: MoveId][];
  evo?: { to: SpeciesId; at: number };
  kind: string;
  text: string;
  size: string;
  legend?: boolean;
}
type Row = Omit<Species, 'nr' | 'learn' | 'evo'> & { learn: string; evo?: [string, number] };
const s = (name: string, types: Species['types'], base: Species['base'], trait: Trait, easy: number, learn: string, kind: string, size: string, text: string, evo?: [string, number]): Row => ({ name, types, base, trait, easy, learn, kind, size, text, evo });

const ROWS = {
  tulpino: s('Tulpino', ['bluete'], [56, 48, 52, 48], 'endspurt', 45, '1 rankenklaps, 1 daunendecke, 5 samenregen, 9 pollenpuder, 12 wurzelsog', 'Tulpenschläfer', '38 cm', 'Trägt eine Tulpe als Mütze. Geht sie abends zu, fallen auch ihm die Augen zu.', ['schlummertulp', 14]),
  schlummertulp: s('Schlummertulp', ['bluete'], [74, 62, 70, 58], 'endspurt', 45, '1 rankenklaps, 1 daunendecke, 1 samenregen, 9 pollenpuder, 14 wurzelsog, 19 missklang, 23 sonnenbad, 26 bluetensturm', 'Tulpenschläfer', '71 cm', 'Schlafwandelt gern durch Gärten. Morgens stehen dort neue Blumen.', ['morphelia', 29]),
  morphelia: s('Morphelia', ['bluete', 'nacht'], [92, 88, 88, 74], 'endspurt', 45, '1 rankenklaps, 1 pollenpuder, 14 wurzelsog, 23 sonnenbad, 26 bluetensturm, 29 traumsaft, 34 mondschatten, 40 dornroeschen', 'Traumblüte', '1,2 m', 'Ihr Blütenstaub schenkt schöne Träume. Wer ihn einatmet, lächelt noch tagelang.'),
  gluehmster: s('Glühmster', ['glut'], [48, 58, 44, 54], 'endspurt', 45, '1 funkenflug, 1 gruselblick, 5 glutbiss, 9 anfeuern, 12 kieselwurf', 'Backenglut', '32 cm', 'Hamstert Glut in den Backen. Im Winter will jeder neben ihm sitzen.', ['schmorster', 14]),
  schmorster: s('Schmorster', ['glut'], [64, 76, 58, 66], 'endspurt', 45, '1 funkenflug, 1 glutbiss, 9 anfeuern, 14 steinhagel, 19 schmorblick, 24 wuerfelwurf, 26 feuerwalze', 'Backenglut', '80 cm', 'Röstet Kastanien, indem es sie streng anschaut.', ['kaminster', 29]),
  kaminster: s('Kaminster', ['glut', 'stein'], [86, 104, 86, 66], 'endspurt', 45, '1 funkenflug, 1 glutbiss, 9 anfeuern, 14 steinhagel, 26 feuerwalze, 29 lawine, 34 einigeln, 40 hitzkopf', 'Kaminhamster', '1,5 m', 'Der Schornstein auf seinem Rücken zieht so gut, dass Bäcker es um Rat fragen.'),
  pfuetzli: s('Pfützli', ['welle'], [60, 50, 54, 40], 'endspurt', 45, '1 spritzer, 1 einigeln, 5 blubberblasen, 9 sprudelschub, 12 schaumbad', 'Badeferkel', '45 cm', 'Hat immer eine Pfütze dabei, damit es jederzeit baden kann.', ['tuempelo', 14]),
  tuempelo: s('Tümpelo', ['welle'], [82, 64, 72, 48], 'endspurt', 45, '1 spritzer, 1 blubberblasen, 9 sprudelschub, 14 schaumbad, 19 kieselwurf, 24 wasserfall', 'Teichträger', '90 cm', 'Auf seinem Rücken wohnt eine Seerose. Sie heißt Ingrid.', ['flutpotam', 29]),
  flutpotam: s('Flutpotam', ['welle', 'stein'], [108, 86, 94, 54], 'endspurt', 45, '1 spritzer, 1 blubberblasen, 14 schaumbad, 19 steinhagel, 24 wasserfall, 31 lawine, 40 flutwelle', 'Springbrunnenkönig', '1,9 m', 'Regiert jeden Teich mit großer Güte und sehr viel Wasser.'),
  pusteling: s('Pusteling', ['bluete', 'wind'], [46, 42, 42, 62], 'duftwolke', 190, '1 boee, 1 rankenklaps, 7 samenregen, 11 daunendecke, 15 pollenpuder, 19 wirbelwind', 'Pusteblume', '24 cm', 'Ein kräftiger Nieser, und es ist überall.', ['loewenzahm', 22]),
  loewenzahm: s('Löwenzahm', ['bluete', 'wind'], [78, 88, 70, 80], 'duftwolke', 75, '1 boee, 1 rankenklaps, 7 samenregen, 15 pollenpuder, 19 wirbelwind, 22 anfeuern, 28 bluetensturm, 36 orkan', 'Mähnenblume', '1,1 m', 'Brüllt selten. Meist reicht es, wenn es freundlich gähnt.'),
  zwirp: s('Zwirp', ['wind'], [44, 48, 40, 64], 'leichtfuss', 200, '1 boee, 5 federstich, 9 rueckenwind, 14 wirbelwind', 'Wirbelspatz', '19 cm', 'Dreht sich beim Fliegen um sich selbst und merkt nicht, warum ihm schwindlig ist.', ['orkauz', 18]),
  orkauz: s('Orkauz', ['wind', 'nacht'], [74, 86, 66, 92], 'leichtfuss', 75, '1 boee, 5 federstich, 9 rueckenwind, 14 wirbelwind, 18 schattenpfote, 23 gruselblick, 27 schneegestoeber, 33 mondschatten, 38 orkan', 'Sturmeule', '1,3 m', 'Wenn es den Kopf ganz herumdreht, dreht sich das Wetter mit.'),
  kuller: s('Kuller', ['stein'], [50, 52, 66, 32], 'dickfell', 190, '1 kieselwurf, 1 einigeln, 8 steinhagel, 13 schattenpfote, 18 wuerfelwurf', 'Kieseltier', '30 cm', 'Rollt bergab, läuft bergauf, beschwert sich nie.', ['geroelltier', 24]),
  geroelltier: s('Gerölltier', ['stein', 'bluete'], [88, 88, 108, 40], 'dickfell', 60, '1 kieselwurf, 1 einigeln, 8 steinhagel, 18 wuerfelwurf, 24 wurzelsog, 28 lawine, 36 erdstoss', 'Felsentier', '1,6 m', 'Schläft es zu lange, bauen Vögel Nester auf ihm. Dann bleibt es aus Höflichkeit liegen.'),
  flauderling: s('Flauderling', ['nacht', 'wind'], [44, 46, 42, 62], 'spuk', 190, '1 schattenpfote, 1 boee, 8 munkelei, 12 langfinger, 17 wirbelwind', 'Staubfledermaus', '22 cm', 'Hängt am liebsten im Besenschrank.', ['flederwisch', 21]),
  flederwisch: s('Flederwisch', ['nacht', 'wind'], [74, 78, 68, 92], 'spuk', 75, '1 schattenpfote, 1 boee, 8 munkelei, 12 langfinger, 17 wirbelwind, 21 traumsaft, 28 mondschatten, 35 orkan', 'Putzfledermaus', '90 cm', 'Fliegt nachts durch offene Fenster und wischt Staub. Niemand hat sich je beschwert.'),
  raupion: s('Raupion', ['bluete', 'glanz'], [46, 40, 44, 40], 'moosig', 220, '1 rankenklaps, 1 honigseim, 6 blinzler', 'Laternenraupe', '28 cm', 'Trägt sein Nachtlicht vor sich her, weil es im Dunkeln nicht einschlafen kann.', ['kokolux', 9]),
  kokolux: s('Kokolux', ['bluete', 'glanz'], [62, 44, 78, 26], 'moosig', 130, '1 rankenklaps, 1 honigseim, 1 blinzler, 9 funkelschild', 'Leuchtkokon', '50 cm', 'Man darf ihm Geheimnisse erzählen. Es kann gerade nicht weg.', ['lumotte', 17]),
  lumotte: s('Lumotte', ['glanz', 'wind'], [76, 82, 66, 80], 'hellwach', 70, '1 blinzler, 1 boee, 1 honigseim, 9 funkelschild, 17 blendwerk, 21 sternschnuppe, 26 morgenlicht, 31 prismenstrahl, 38 supernova', 'Lampionfalter', '1,1 m', 'Sucht das Licht nicht. Es ist das Licht.'),
  zirpel: s('Zirpel', ['klang', 'bluete'], [46, 50, 42, 58], 'leichtfuss', 190, '1 pieps, 1 rankenklaps, 7 missklang, 12 crescendo, 16 samenregen', 'Wiesengeiger', '21 cm', 'Übt jeden Abend dieselben drei Töne. Es wird schon besser.', ['fidelzirp', 22]),
  fidelzirp: s('Fidelzirp', ['klang', 'bluete'], [72, 88, 64, 88], 'leichtfuss', 70, '1 pieps, 1 rankenklaps, 7 missklang, 12 crescendo, 16 samenregen, 22 mutmacher, 25 dreiklang, 30 bluetensturm, 37 paukenschlag', 'Konzertgrille', '1,0 m', 'Trägt Frack, auch bei Regen. Zugaben gibt es bis zum Morgengrauen.'),
  quaekchen: s('Quäkchen', ['welle', 'klang'], [56, 46, 50, 44], 'langatmig', 180, '1 spritzer, 1 pieps, 8 blubberblasen, 13 missklang, 17 schlaflied', 'Blasenfrosch', '26 cm', 'Bläst sich auf, um größer zu wirken. Es klappt nie.', ['quakkord', 23]),
  quakkord: s('Quakkord', ['welle', 'klang'], [92, 82, 76, 58], 'langatmig', 65, '1 spritzer, 1 pieps, 8 blubberblasen, 13 missklang, 17 schlaflied, 23 dreiklang, 28 wasserfall, 36 paukenschlag', 'Akkordeonfrosch', '1,3 m', 'Spielt Schifferlieder. Kennt achtzig Strophen und lässt keine aus.'),
  munkel: s('Munkel', ['nacht'], [46, 52, 40, 60], 'glueckspilz', 170, '1 schattenpfote, 1 gruselblick, 8 langfinger, 13 munkelei, 18 traumsaft', 'Flüsterkatze', '34 cm', 'Weiß alles über jeden, sagt aber nur: „Mrrp.“', ['schattenschnurr', 25]),
  schattenschnurr: s('Schattenschnurr', ['nacht'], [76, 94, 66, 98], 'glueckspilz', 60, '1 schattenpfote, 1 gruselblick, 8 langfinger, 13 munkelei, 18 traumsaft, 25 blendwerk, 29 mondschatten, 38 mitternacht', 'Zwielichtkatze', '1,2 m', 'Sein Schnurren ist so tief, dass Tassen im Schrank mitsummen.'),
  kohlibri: s('Kohlibri', ['glut', 'wind'], [38, 54, 36, 74], 'leichtfuss', 150, '1 funkenflug, 1 boee, 9 federstich, 14 glutbiss, 19 rueckenwind', 'Kohlevogel', '14 cm', 'Trinkt am liebsten heißen Kakao. Durch den Schnabel, ohne Kleckern.', ['kolibrand', 25]),
  kolibrand: s('Kolibrand', ['glut', 'wind'], [66, 94, 58, 116], 'leichtfuss', 60, '1 funkenflug, 1 boee, 9 federstich, 14 glutbiss, 19 rueckenwind, 25 wirbelwind, 30 feuerwalze, 38 hitzkopf', 'Flammenvogel', '70 cm', 'Schlägt so schnell mit den Flügeln, dass die Luft Funken fängt.'),
  schnecksel: s('Schnecksel', ['stein', 'glanz'], [54, 44, 70, 24], 'moosig', 160, '1 kieselwurf, 1 blinzler, 10 einigeln, 15 blendwerk, 19 steinhagel', 'Kristallschnecke', '27 cm', 'Kommt immer zu spät, bringt dafür aber etwas Hübsches mit.', ['kristallux', 26]),
  kristallux: s('Kristallux', ['stein', 'glanz'], [84, 84, 108, 40], 'moosig', 55, '1 kieselwurf, 1 blinzler, 10 funkelschild, 15 blendwerk, 19 steinhagel, 26 sternschnuppe, 31 prismenstrahl, 37 lawine', 'Prismenschnecke', '1,4 m', 'Jeder Kristall auf seinem Haus klingt in einer anderen Farbe.'),
  schirmel: s('Schirmel', ['welle'], [54, 48, 48, 50], 'hellwach', 180, '1 spritzer, 1 daunendecke, 9 blubberblasen, 14 sprudelschub, 18 wirbelwind', 'Schirmqualle', '31 cm', 'Schwebt bei Regen herbei und hält sich freundlich über deinen Kopf.', ['quallerina', 24]),
  quallerina: s('Quallerina', ['welle', 'glanz'], [80, 80, 70, 88], 'hellwach', 60, '1 spritzer, 1 daunendecke, 9 blubberblasen, 14 sprudelschub, 18 blendwerk, 24 sternschnuppe, 28 schaumbad, 32 wasserfall, 39 supernova', 'Tanzqualle', '1,2 m', 'Tanzt auf Zehenspitzen, obwohl sie gar keine Zehen hat.'),
  mooslamm: s('Mooslamm', ['bluete', 'stein'], [58, 44, 60, 38], 'moosig', 180, '1 rankenklaps, 1 daunendecke, 9 kieselwurf, 14 wurzelsog, 19 einigeln', 'Mooswolle', '40 cm', 'Muss nicht geschoren, sondern gegossen werden.', ['wiesenwidder', 26]),
  wiesenwidder: s('Wiesenwidder', ['bluete', 'stein'], [102, 82, 94, 46], 'moosig', 60, '1 rankenklaps, 1 daunendecke, 14 wurzelsog, 19 steinhagel, 26 sonnenbad, 30 bluetensturm, 37 erdstoss', 'Wanderwiese', '1,5 m', 'Wo es rastet, wächst am nächsten Tag ein Picknickplatz.'),
  lawinchen: s('Lawinchen', ['wind', 'welle'], [50, 50, 44, 62], 'sammler', 170, '1 boee, 1 spritzer, 10 federstich, 16 blubberblasen, 21 daunendecke', 'Schneekaninchen', '29 cm', 'Rollt einen Schneeball vor sich her und nennt ihn Karotte.', ['frostlampe', 28]),
  frostlampe: s('Frostlampe', ['wind', 'welle'], [80, 86, 70, 98], 'sammler', 55, '1 boee, 1 spritzer, 10 federstich, 16 sprudelschub, 21 daunendecke, 28 schneegestoeber, 32 wasserfall, 39 orkan', 'Winterhase', '1,3 m', 'Führt mit seiner Laterne Verirrte durch den Schnee. Schimpft dabei leise.'),
  soeckchen: s('Söckchen', ['nacht'], [48, 50, 48, 52], 'spuk', 150, '1 schattenpfote, 1 munkelei, 12 pieps, 17 langfinger, 21 gruselblick', 'Einzelsocke', '33 cm', 'Hat sein Gegenstück in der Wäsche verloren und sucht es seither.', ['sockenspuk', 28]),
  sockenspuk: s('Sockenspuk', ['nacht', 'klang'], [84, 90, 80, 76], 'spuk', 50, '1 schattenpfote, 1 munkelei, 12 missklang, 17 langfinger, 21 gruselblick, 28 traumsaft, 32 mondschatten, 36 dreiklang, 41 mitternacht', 'Sockengespenst', '1,1 m', 'Jetzt weißt du, wo sie alle geblieben sind.'),
  bimmelzick: s('Bimmelzick', ['klang', 'stein'], [54, 54, 52, 50], 'stachelig', 150, '1 pieps, 1 kieselwurf, 12 missklang, 17 steinhagel, 22 crescendo', 'Glockenzicklein', '47 cm', 'Man hört es kommen. Man hört es gehen. Man hört es die ganze Zeit.', ['glockenbock', 28]),
  glockenbock: s('Glockenbock', ['klang', 'stein'], [86, 96, 86, 66], 'stachelig', 50, '1 pieps, 1 kieselwurf, 12 missklang, 17 steinhagel, 22 crescendo, 28 mutmacher, 31 lawine, 37 paukenschlag', 'Geläutbock', '1,7 m', 'Läutet zur vollen Stunde. Leider geht seine Uhr vor.'),
  maulwuerfel: s('Maulwürfel', ['stein'], [48, 58, 56, 42], 'glueckspilz', 160, '1 kieselwurf, 1 schattenpfote, 11 wuerfelwurf, 16 einigeln, 20 steinhagel', 'Würfelwühler', '25 cm', 'Gräbt nur rechteckige Tunnel. Alles andere findet es unordentlich.', ['quadermull', 26]),
  quadermull: s('Quadermull', ['stein'], [84, 104, 88, 54], 'glueckspilz', 55, '1 kieselwurf, 1 schattenpfote, 11 wuerfelwurf, 16 einigeln, 20 steinhagel, 26 langfinger, 30 lawine, 36 erdstoss', 'Baumeister', '1,4 m', 'Würfelt aus, wo die nächste Höhle hinkommt. Bisher hat jede gehalten.'),
  kneifchen: s('Kneifchen', ['welle', 'stein'], [48, 58, 60, 36], 'stachelig', 170, '1 spritzer, 1 kieselwurf, 11 einigeln, 15 steinhagel, 19 blubberblasen', 'Sandkrabbe', '23 cm', 'Baut einen Turm auf sich drauf, damit es überall zu Hause ist.', ['krabbelburg', 26]),
  krabbelburg: s('Krabbelburg', ['welle', 'stein'], [80, 96, 110, 40], 'stachelig', 55, '1 spritzer, 1 kieselwurf, 11 einigeln, 15 steinhagel, 19 blubberblasen, 26 wuerfelwurf, 30 wasserfall, 37 lawine', 'Burgkrabbe', '1,5 m', 'Bei Flut hisst es die weiße Fahne, bei Ebbe wieder die blaue.'),
  bastelwurm: s('Bastelwurm', ['wind', 'glanz'], [48, 52, 46, 48], 'hellwach', 90, '1 boee, 1 blinzler, 12 rueckenwind, 18 blendwerk', 'Papierwurm', '30 cm', 'Aus Buntpapier, Kleister und großen Träumen.', ['papierdrach', 24]),
  papierdrach: s('Papierdrach', ['wind', 'glut'], [70, 74, 62, 72], 'hellwach', 60, '1 boee, 1 funkenflug, 12 rueckenwind, 18 blendwerk, 24 glutbiss, 28 wirbelwind', 'Lenkdrache', '95 cm', 'Kann fliegen, solange jemand die Schnur hält. Sagt es zumindest.', ['himmelsdrache', 36]),
  himmelsdrache: s('Himmelsdrache', ['wind', 'glut'], [94, 112, 82, 104], 'hellwach', 45, '1 boee, 1 funkenflug, 12 rueckenwind, 18 blendwerk, 24 glutbiss, 28 wirbelwind, 36 feuerwalze, 40 anfeuern, 44 orkan, 48 hitzkopf', 'Himmelsdrache', '2,1 m', 'Die Schnur braucht es längst nicht mehr. Es trägt sie aus Dankbarkeit.'),
  walzer: { ...s('Walzer', ['klang', 'welle'], [126, 98, 102, 76], 'langatmig', 12, '1 pieps, 1 spritzer, 1 schlaflied, 1 schaumbad, 30 dreiklang, 34 wasserfall, 42 paukenschlag, 48 flutwelle', 'Himmelswal', '8 m', 'Sein Lied dreht sich im Dreivierteltakt um das ganze Tal. Wer es hört, schläft gut.'), legend: true },
  pssst: { ...s('Pssst', ['nacht'], [112, 100, 112, 80], 'spuk', 12, '1 schattenpfote, 1 pollenpuder, 1 daunendecke, 1 gruselblick, 30 traumsaft, 34 mondschatten, 44 mitternacht', 'Schäfchen zum Zählen', '2 m', 'Das letzte Schaf, das man vor dem Einschlafen zählt. Kaum jemand hat es wach gesehen.'), legend: true },
  aurorabe: { ...s('Aurorabe', ['glanz', 'wind'], [100, 114, 88, 122], 'hellwach', 12, '1 blinzler, 1 boee, 1 sternschnuppe, 1 morgenlicht, 34 prismenstrahl, 40 orkan, 48 supernova', 'Morgenrabe', '2,4 m', 'Zieht jeden Morgen die Sonne über den Kamm. An Sonntagen etwas später.'), legend: true },
} as const satisfies Record<string, Row>;
export type SpeciesId = keyof typeof ROWS;
export const SPECIES_IDS = Object.keys(ROWS) as SpeciesId[];
export const SPECIES = Object.fromEntries(SPECIES_IDS.map((id, i) => {
  const r: Row = ROWS[id];
  return [id, { ...r, nr: i + 1, evo: r.evo && { to: r.evo[0] as SpeciesId, at: r.evo[1] }, learn: r.learn.split(', ').map((x) => { const [l, m] = x.split(' '); return [Number(l), m as MoveId]; }) }];
})) as Record<SpeciesId, Species>;
export const STARTERS: SpeciesId[] = ['tulpino', 'gluehmster', 'pfuetzli'];
