import type { TableId } from './table';

export const TABLE_ORDER: TableId[] = ['wald', 'teich', 'uhr', 'spuk', 'drache', 'himmel'];

/** One thing a mission asks for. `any` lights all shots at once, otherwise each one has to be made. */
export type Step =
  | { do: 'shots'; ids: string[]; say: string }
  | { do: 'count'; what: string; n: number; say: string }
  | { do: 'collect'; item: string; n: number; say: string }
  | { do: 'shoo'; n: number; say: string };
export interface Mission { id: string; name: string; text: string; done: string; time: number; steps: Step[] }

const shots = (say: string, ...ids: string[]): Step => ({ do: 'shots', ids, say });
const count = (say: string, what: string, n: number): Step => ({ do: 'count', what, n, say });
const collect = (say: string, item: string, n: number): Step => ({ do: 'collect', item, n, say });
const shoo = (say: string, n: number): Step => ({ do: 'shoo', n, say });

export interface TableInfo {
  name: string; line: string; host: string; hostName: string; boss: string; bossName: string; bossLine: string; bossWon: string; bossTip: string; bossHp: number; gem: string; wicht: string; item: string;
  missions: Mission[];
}

export const INFO: Record<TableId, TableInfo> = {
  wald: {
    name: 'Wurzelwald', line: 'Pilze, die federn, und eine Eule, die alles weiß.', host: 'eule', hostName: 'Frau Uhlenbrand', boss: 'maulwurf', bossName: 'Baron Buddel', bossLine: 'Meins! Alles unter der Erde ist meins! Und die Krone auch!', bossWon: 'Na gut. Unter der Erde sieht mich mit Krone ja sowieso keiner.', bossTip: 'Triff ihn, wenn er aus seinem Hügel schaut.', bossHp: 7, gem: 'Smaragd', wicht: 'Blattläuse', item: 'eichel',
    missions: [
      { id: 'eicheln', name: 'Eichelernte', text: 'Die Eichhörnchen haben verschlafen. Sammelst du ihnen Eicheln?', done: 'Der Winter kann kommen!', time: 90, steps: [collect('Sammle Eicheln', 'eichel', 4)] },
      { id: 'pilze', name: 'Pilzkonzert', text: 'Pilze singen nur, wenn man sie anstupst. Je öfter, desto schöner.', done: 'Zugabe! Zugabe!', time: 80, steps: [count('Stups die Pilze an', 'bumper', 14)] },
      { id: 'laeuse', name: 'Blattlausparade', text: 'Blattläuse tanzen auf meinem Dach. Schubs sie bitte sanft hinunter.', done: 'Endlich Ruhe. Und eine sehr gute Landung.', time: 90, steps: [shoo('Schubs die Blattläuse', 4)] },
      { id: 'post', name: 'Eilpost', text: 'Zwei Briefe, zwei Wege nach oben. Und bitte nicht knicken!', done: 'Angekommen, nur ein bisschen gerollt.', time: 140, steps: [shots('Baumstamm und Astbrücke', 'stamm', 'ast'), shots('Bring die Antwort zur Eule', 'auftrag')] },
      { id: 'mauer', name: 'Schildprobe', text: 'Ein Ritter klopft an, bevor er eintritt. Und zwar kräftig.', done: 'So klopft nur ein echter Ritter.', time: 125, steps: [count('Wirf Schilde um', 'schild', 2), count('Drück die Wurzelknöpfe', 'wurzel', 2)] },
      { id: 'licht', name: 'Glühpilznacht', text: 'Im zweiten Stock ist es stockfinster. Dreh am Rad und hol Glühpilze.', done: 'Jetzt sieht man sogar die Spinnweben. Ähm. Danke.', time: 110, steps: [count('Dreh die Drehkreuze', 'dreh', 18), collect('Sammle Glühpilze', 'gluehpilz', 3)] },
    ],
  },
  teich: {
    name: 'Seerosenteich', line: 'Hier fließt alles. Auch du.', host: 'ente', hostName: 'Kapitänin Schnatter', boss: 'kroete', bossName: 'Tante Quakula', bossLine: 'Ein Bonbon, das rollt! Komm zu Tante!', bossWon: 'Du schmeckst nach Eisen. Hier, nimm die Krone, ich brauche Pfefferminz.', bossTip: 'Vorsicht, ihre Zunge fängt dich. Triff sie, solange der Mund zu ist.', bossHp: 9, gem: 'Saphir', wicht: 'Wasserläufer', item: 'quappe',
    missions: [
      { id: 'quappen', name: 'Quappenschule', text: 'Die Kaulquappen schwänzen den Unterricht. Bring sie zurück!', done: 'Alle da. Heute lernen sie Quaken.', time: 90, steps: [collect('Sammle Kaulquappen', 'quappe', 4)] },
      { id: 'strudel', name: 'Mann über Bord', text: 'Mein Fernrohr liegt im Strudel. Einmal tief Luft holen!', done: 'Nass, aber es fernrohrt noch.', time: 170, steps: [shots('Ab in den Strudel', 'strudel'), shots('Zurück zur Schilfhütte', 'auftrag')] },
      { id: 'laeufer', name: 'Wettlauf', text: 'Die Wasserläufer behaupten, Kugeln könnten nicht laufen.', done: 'Das haben sie nun davon.', time: 90, steps: [shoo('Überhol die Wasserläufer', 5)] },
      { id: 'perlen', name: 'Perlentauchen', text: 'In der Bank stecken Perlen. Klopf sie heraus und fang sie ein.', done: 'Eine Kette für den Kapitänshut!', time: 155, steps: [count('Klopf auf die Perlenbank', 'perle', 2), collect('Fang die Perlen', 'perle', 3)] },
      { id: 'kaskade', name: 'Gegen den Strom', text: 'Ein echter Seemann schwimmt den Wasserfall hinauf. Und dann noch höher.', done: 'Lachse haben applaudiert.', time: 155, steps: [shots('Die Kaskade hinauf', 'kaskade'), shots('Froschkanone oder Schilfgasse: beide!', 'sprung', 'schilf')] },
      { id: 'blaetter', name: 'Seerosentrommel', text: 'Auf Seerosen kann man trommeln. Die Frösche warten schon.', done: 'Der Teich tanzt!', time: 125, steps: [count('Trommel auf Blättern und Rosen', 'bumper', 16), count('Klingle mit den Muscheln', 'muschel', 2)] },
    ],
  },
  uhr: {
    name: 'Uhrenturm', line: 'Alles dreht sich. Nichts ist pünktlich.', host: 'maus', hostName: 'Meister Tick', boss: 'kuckuck', bossName: 'Kuckuck Krawumm', bossLine: 'Es ist halb Kuckuck! Um diese Zeit wird nicht gerollt!', bossWon: 'Kuck … kuck? Oh. Es ist ja schon Feierabend.', bossTip: 'Klopf ihn aus dem Häuschen. Nur draußen spürt er etwas.', bossHp: 10, gem: 'Topas', wicht: 'Aufziehkäfer', item: 'zahnrad',
    missions: [
      { id: 'raeder', name: 'Rad ab', text: 'Mir sind Zahnräder heruntergefallen. Alle. Schon wieder.', done: 'Passt, wackelt und tickt.', time: 95, steps: [collect('Sammle Zahnräder', 'zahnrad', 5)] },
      { id: 'aufziehen', name: 'Aufziehen, bitte', text: 'Der Turm geht nach. Dreh, so viel du kannst!', done: 'Jetzt geht er vor. Auch schön.', time: 95, steps: [count('Dreh die Drehkreuze', 'dreh', 20)] },
      { id: 'kaefer', name: 'Käfer im System', text: 'Aufziehkäfer knabbern am Getriebe. Lass sie ablaufen.', done: 'Tick, tack, still.', time: 95, steps: [shoo('Stoppe Aufziehkäfer', 5)] },
      { id: 'fahrt', name: 'Alle Wege nach oben', text: 'Prüf für mich Aufzug, Federbahn und Kettenzug. Einer davon ist sicher.', done: 'Alle drei? Ich hatte auf einen gehofft!', time: 180, steps: [shots('Aufzug und Federbahn', 'schacht', 'feder'), shots('Und noch der Kettenzug', 'kette')] },
      { id: 'zaehne', name: 'Zahnarzt', text: 'Zwei Zähne wackeln, zwei Ziffern klemmen. Bitte einmal kräftig.', done: 'Sagen Sie mal Ahhh. Perfekt.', time: 155, steps: [count('Klopf die Zahnreihe', 'zahn', 2), count('Lös die Ziffern', 'ziffer', 2)] },
      { id: 'schlag', name: 'Fünf vor zwölf', text: 'Schwing dich auf die Räder und bring mir die goldene Feder.', done: 'Pünktlich! Zum ersten Mal seit 1804.', time: 155, steps: [count('Lass dich von Rädern werfen', 'rad', 8), collect('Fang die Federn', 'feder', 2), shots('Zur Uhrwerkstür', 'auftrag')] },
    ],
  },
  spuk: {
    name: 'Schloss Gähnstein', line: 'Hier spukt es, aber leise. Der Graf schläft.', host: 'geist', hostName: 'Fräulein Huiboo', boss: 'graf', bossName: 'Graf Gähn', bossLine: 'Wer weckt mich da? Es ist doch erst Mitternacht!', bossWon: 'Uaaah. Nimm die Krone, aber mach bitte das Licht aus.', bossTip: 'Nur der echte Graf hat eine rote Nase. Seine Spiegelbilder zerplatzen.', bossHp: 10, gem: 'Amethyst', wicht: 'Bettlakengeister', item: 'kerze',
    missions: [
      { id: 'kerzen', name: 'Kerzenschein', text: 'Im Dunkeln grusele ich mich. Ich weiß, ich weiß. Holst du Kerzen?', done: 'Huch, bin ich blass!', time: 95, steps: [collect('Sammle Kerzen', 'kerze', 5)] },
      { id: 'spiegel', name: 'Hinter dem Spiegel', text: 'Mein Kamm liegt auf der anderen Seite. Du passt doch durch?', done: 'Gekämmt spukt es sich besser.', time: 110, steps: [shots('Durch den Spiegel', 'spiegel'), shots('Und durch die Galerie', 'galerie')] },
      { id: 'laken', name: 'Waschtag', text: 'Die Kleinen wollen nicht in die Wäsche. Fang sie bitte ein.', done: 'Vierzig Grad, ohne Schleudern.', time: 95, steps: [shoo('Fang Bettlakengeister', 6)] },
      { id: 'saerge', name: 'Klopf, klopf', text: 'Schau nach, ob in den Särgen noch jemand schläft.', done: 'Alle leer? Oh. Oh nein. Ach, das war der Käse.', time: 155, steps: [count('Klopf an die Sargdeckel', 'sarg', 2), count('Rück die Bilder gerade', 'bild', 2)] },
      { id: 'treppe', name: 'Treppengeister', text: 'Die Treppe knarrt so schön. Einmal hoch, und dann noch der Turm.', done: 'Knaaarrr. Wunderbar.', time: 170, steps: [shots('Die Geistertreppe hinauf', 'treppe'), shots('Und auf den Turm', 'turm')] },
      { id: 'buecher', name: 'Fliegende Bücher', text: 'Die Bibliothek ist ausgeflogen. Fang die Bücher und lies sie uns vor.', done: 'Und wenn sie nicht gestorben sind … so wie ich.', time: 120, steps: [count('Weck die Laternen', 'bumper', 15), collect('Fang Bücher', 'buch', 3), shots('In den Ahnensaal', 'auftrag')] },
    ],
  },
  drache: {
    name: 'Drachenberg', line: 'Heißer Wind, Kristalle und eine Dame mit Feueratem.', host: 'zwerg', hostName: 'Berta Bart', boss: 'drache', bossName: 'Lodernde Lotte', bossLine: 'Fünf Kronenzacken, ein Drache. Rechne selbst, Kügelchen!', bossWon: 'Pff. Na schön. Aber zum Kaffee kommst du wieder, ja?', bossTip: 'Weich ihrem Feuer aus und triff sie zwischen den Glutsteinen hindurch.', bossHp: 13, gem: 'Rubin', wicht: 'Funkenteufelchen', item: 'ei',
    missions: [
      { id: 'eier', name: 'Eiersuche', text: 'Lotte vergisst dauernd, wo sie brütet. Bring die Eier ins Warme!', done: 'Eins hat schon gerülpst. Mit Rauch!', time: 100, steps: [collect('Sammle Dracheneier', 'ei', 5)] },
      { id: 'kristalle', name: 'Steinklopfer', text: 'Kristalle machen sich gut im Bart. Klopf mir welche ab.', done: 'Funkelt wie frisch gekämmt!', time: 100, steps: [count('Zerschlag Kristalle', 'kristall', 8)] },
      { id: 'teufel', name: 'Funkenflug', text: 'Die Funkenteufelchen kokeln meine Werkbank an. Puste sie aus!', done: 'Fffft. Aus.', time: 100, steps: [shoo('Puste Funkenteufelchen aus', 6)] },
      { id: 'kanone', name: 'Probeschuss', text: 'Neue Kanone, keine Freiwilligen. Du siehst sehr rund aus.', done: 'Flugbahn: krumm. Landung: Ansichtssache.', time: 170, steps: [shots('Lad dich in die Zwergenkanone', 'kanone'), shots('Und über die Lavabrücke', 'lava')] },
      { id: 'erz', name: 'Unter Tage', text: 'In der Ader steckt gutes Erz. Klopfen, sammeln, fertig.', done: 'Daraus schmied ich dir was Feines.', time: 120, steps: [count('Klopf an die Erzader', 'erz', 3), collect('Sammle Erz', 'erz', 4)] },
      { id: 'dampf', name: 'Dampf ablassen', text: 'Der Berg hat Blähungen. Drei Schlote müssen frei!', done: 'Aaah. Sagt der Berg. Ich natürlich nicht.', time: 240, steps: [shots('Dampfschlot, Klamm und Kamin', 'schlot', 'klamm', 'kamin'), shots('Zurück zur Schmiede', 'auftrag')] },
    ],
  },
  himmel: {
    name: 'Wolkenschloss', line: 'Ganz oben. Hier landet alles, was glitzert.', host: 'mond', hostName: 'Onkel Mond', boss: 'elster', bossName: 'Klaudia Klau', bossLine: 'Geklaut? Gefunden! Und zwar auf deinem Kopf, Kügelchen!', bossWon: 'Sie steht dir sowieso besser. Darf ich wenigstens die Schachtel behalten?', bossTip: 'Schieß ihr erst die Juwelen weg. Dann sieht sie Sternchen und ist dran.', bossHp: 7, gem: 'Diamant', wicht: 'Wolkenlämmer', item: 'sternstueck',
    missions: [
      { id: 'sterne', name: 'Sternenputz', text: 'Mir sind Sterne heruntergepurzelt. Ich zähle immer nur bis vier.', done: 'Eins, zwei, drei … gääähn … alle!', time: 95, steps: [collect('Sammle Sterne', 'sternstueck', 5)] },
      { id: 'laemmer', name: 'Schäfchen zählen', text: 'Ohne Schäfchen kann ich nicht einschlafen. Schubs sie über den Zaun!', done: 'Sechs Schäfchen. Schnarch. Was? Bin wach!', time: 100, steps: [shoo('Schubs Wolkenlämmer', 6)] },
      { id: 'huepfen', name: 'Wolkenhüpfen', text: 'Wolken müssen aufgeschüttelt werden, sonst regnet es Klumpen.', done: 'So fluffig waren sie noch nie.', time: 95, steps: [count('Hüpf auf den Wolken', 'bumper', 18)] },
      { id: 'farben', name: 'Alle Farben', text: 'Rutsch den Regenbogen blank und dann die Sternschnuppe gleich mit.', done: 'Sogar das Lila glänzt wieder!', time: 200, steps: [shots('Über den Regenbogen', 'regenbogen'), shots('Und auf die Sternschnuppe', 'schnuppe')] },
      { id: 'wind', name: 'Rückenwind', text: 'Der Aufwind klemmt. Einmal hindurch und die Windräder anwerfen.', done: 'Hui! Jetzt fliegt meine Schlafmütze.', time: 150, steps: [shots('Hinauf mit dem Aufwind', 'aufwind'), count('Dreh die Windräder', 'dreh', 15)] },
      { id: 'glocken', name: 'Gutenachtlied', text: 'Läute die Glocken, fang die Töne und bring sie mir ans Bett.', done: 'La, le, lu … den Rest summe ich.', time: 170, steps: [count('Läute das Glockenspiel', 'glocke', 3), collect('Fang die Töne', 'ton', 3), shots('Ab ins Mondbett', 'auftrag')] },
    ],
  },
};

/* ------------------------------------------------ gifts, for the rest of one game */
export type BoonId = 'lang' | 'leicht' | 'gold' | 'flink' | 'magnet' | 'zeit' | 'kombo' | 'netz' | 'wucht' | 'schwester' | 'feder' | 'stern' | 'puls' | 'kugel';
export const BOONS: Record<BoonId, { name: string; text: string; icon: string }> = {
  lang: { name: 'Lange Flipper', text: 'Alle Flipper reichen ein Stück weiter.', icon: 'flipper' },
  leicht: { name: 'Mondstaub', text: 'Alles fällt etwas langsamer.', icon: 'mond' },
  gold: { name: 'Goldene Beulen', text: 'Jeder sechste Hüpfer spuckt eine Münze aus.', icon: 'beutel' },
  flink: { name: 'Flinke Finger', text: 'Jeder dritte Treffer zählt im Auftrag doppelt.', icon: 'blitz' },
  magnet: { name: 'Magnetherz', text: 'Was man sammeln kann, fliegt dir entgegen.', icon: 'magnet' },
  zeit: { name: 'Zweite Sanduhr', text: 'Aufträge dauern ein Drittel länger.', icon: 'sanduhr' },
  kombo: { name: 'Langer Atem', text: 'Kombos halten doppelt so lange.', icon: 'flamme' },
  netz: { name: 'Flickzeug', text: 'Jeder getroffene Pfeil spannt das Netz für 3 Sekunden.', icon: 'netz' },
  wucht: { name: 'Dickkopf', text: 'Treffer beim Boss wirken stärker.', icon: 'rempler' },
  schwester: { name: 'Zu zweit', text: 'Bei jeder neuen Kugel rollt eine Schwester mit.', icon: 'horn' },
  feder: { name: 'Fleißige Federn', text: 'Die Außenfedern spannen sich nach 30 Sekunden neu.', icon: 'feder' },
  stern: { name: 'Sternenglanz', text: 'Alle Punkte zählen 30 % mehr.', icon: 'stern' },
  puls: { name: 'Hüpfpulver', text: 'Hüpfer geben viermal so viele Punkte.', icon: 'puls' },
  kugel: { name: 'Ersatzpanzer', text: 'Sofort eine Kugel mehr.', icon: 'herz' },
};

/* ------------------------------------------------ the roll of the day */
export type TwistId = 'mond' | 'riesen' | 'nacht' | 'gewusel' | 'regen' | 'familie' | 'einzel' | 'gaben';
export const TWISTS: Record<TwistId, { name: string; text: string; icon: string }> = {
  mond: { name: 'Mondschwere', text: 'Rollo fällt wie eine Feder.', icon: 'mond' },
  riesen: { name: 'Riesenflipper', text: 'Die Flipper sind heute länger.', icon: 'flipper' },
  nacht: { name: 'Stockfinster', text: 'Weniger Zeit, dafür 50 % mehr Punkte.', icon: 'stern' },
  gewusel: { name: 'Gewusel', text: 'Viel mehr kleine Besucher, jeder zählt dreifach.', icon: 'puls' },
  regen: { name: 'Münzregen', text: 'Überall purzeln Münzen.', icon: 'beutel' },
  familie: { name: 'Familientag', text: 'Mit jeder Kugel rollt eine Schwester los.', icon: 'horn' },
  einzel: { name: 'Alles auf eine', text: 'Nur eine Kugel, aber alles zählt doppelt.', icon: 'herz' },
  gaben: { name: 'Geschenketag', text: 'Du startest mit zwei Gaben.', icon: 'blitz' },
};
export interface Daily { day: string; table: TableId; twists: [TwistId, TwistId]; seed: number; goal: number }
/** The same table and rules for everybody on one day, given as 2026-12-25. */
export function dailyFor(day: string): Daily {
  let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = (n: number) => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h % n; };
  const table = TABLE_ORDER[next(TABLE_ORDER.length)], all = Object.keys(TWISTS) as TwistId[], a = all.splice(next(all.length), 1)[0], b = all[next(all.length)];
  return { day, table, twists: [a, b], seed: next(1e9) + 1, goal: a === 'einzel' || b === 'einzel' ? 150000 : 250000 };
}

/* ------------------------------------------------ armour */
export type ArmorId = 'eisen' | 'kupfer' | 'feder' | 'igel' | 'magnet' | 'glut' | 'geist' | 'krone';
export interface Armor { name: string; text: string; /** Crests needed to have it offered. */ crests: number; cost: number; colors: [base: string, band: string, trim: string]; coin?: number; dmg?: number; weight?: number; magnet?: number; combo?: number; ghost?: boolean; score?: number; saver?: number }
export const ARMORS: Record<ArmorId, Armor> = {
  eisen: { name: 'Eisenpanzer', text: 'Schlicht, rund, zuverlässig.', crests: 0, cost: 0, colors: ['#a9b4cc', '#dfe7f5', '#e0637a'] },
  kupfer: { name: 'Kupferpanzer', text: 'Glänzt so schön, dass Münzen folgen: 40 % mehr.', crests: 2, cost: 150, colors: ['#c9764a', '#f2b27c', '#5fae8a'], coin: 1.4 },
  feder: { name: 'Federpanzer', text: 'Leicht wie Daune. Du rollst langsamer bergab.', crests: 5, cost: 300, colors: ['#e9dfc8', '#fff8e6', '#7fb8e0'], weight: 0.84 },
  igel: { name: 'Igelpanzer', text: 'Pikst gewaltig. Jeder Treffer beim Boss wirkt stärker.', crests: 9, cost: 450, colors: ['#8a5f4c', '#e6c79a', '#f2a14a'], dmg: 1 },
  magnet: { name: 'Magnetpanzer', text: 'Zieht alles an, was man sammeln kann.', crests: 13, cost: 600, colors: ['#d1495b', '#f4f0f5', '#4a5a8a'], magnet: 46 },
  glut: { name: 'Glutpanzer', text: 'Kombos glühen länger nach und jeder Punkt zählt 20 % mehr.', crests: 18, cost: 800, colors: ['#5a3a52', '#ff9a3d', '#ffd76e'], combo: 3, score: 1.2 },
  geist: { name: 'Geisterpanzer', text: 'Schwebt einmal pro Kugel aus dem Abgrund zurück.', crests: 24, cost: 1000, colors: ['#8fd6d2', '#e2fffb', '#b48af0'], ghost: true },
  krone: { name: 'Kronenpanzer', text: 'Für die wahre Kugelritterin und den wahren Kugelritter: Punkte und Münzen plus 50 %.', crests: 32, cost: 1500, colors: ['#e8b53a', '#fff0a8', '#e0637a'], coin: 1.5, score: 1.5 },
};

/* ------------------------------------------------ smithy */
export type UpId = 'netz' | 'feder' | 'rempler' | 'sanduhr' | 'beutel' | 'bruder' | 'herz';
export const UPS: Record<UpId, { name: string; text: string; costs: number[]; icon: string }> = {
  netz: { name: 'Fangnetz', text: 'Nach dem Start fängt dich das Netz 4 Sekunden länger auf.', costs: [60, 160, 320], icon: 'netz' },
  feder: { name: 'Sprungfedern', text: 'Eine Feder mehr in den Außengassen, bei jeder Kugel.', costs: [80, 200, 400], icon: 'feder' },
  rempler: { name: 'Starke Schulter', text: 'Ein Rempler mehr am Tisch.', costs: [60, 180], icon: 'rempler' },
  sanduhr: { name: 'Sanduhr', text: '15 % mehr Zeit für jeden Auftrag.', costs: [70, 170, 330], icon: 'sanduhr' },
  beutel: { name: 'Großer Beutel', text: '15 % mehr Münzen.', costs: [100, 220, 420], icon: 'beutel' },
  bruder: { name: 'Geschwisterhorn', text: 'Aus dem Käfig kommt noch eine Schwester mit.', costs: [350], icon: 'horn' },
  herz: { name: 'Ritterherz', text: 'Du startest mit einer Kugel mehr.', costs: [500], icon: 'herz' },
};

/* ------------------------------------------------ crests */
export interface RunStats { score: number; missions: number; combo: number; jackpots: number; spins: number; shoos: number; siblings: number; bossWon: boolean; bossClean: boolean; hard: boolean; lanes: number }
export interface Crest { id: string; name: string; text: string; ok(r: RunStats, done: number): boolean }
export const SCORE_GOALS: Record<TableId, [number, number]> = { wald: [400000, 1500000], teich: [450000, 1800000], uhr: [350000, 1500000], spuk: [350000, 1500000], drache: [600000, 3000000], himmel: [600000, 3000000] };
export const crests = (t: TableId): Crest[] => [
  { id: 'boss', name: 'Bezwungen', text: `Besiege ${INFO[t].bossName}`, ok: (r) => r.bossWon },
  { id: 'alle', name: 'Hilfsbereit', text: 'Erledige alle sechs Aufträge', ok: (_r, done) => done >= 6 },
  { id: 'punkte', name: 'Punktejäger', text: `Hol ${SCORE_GOALS[t][0].toLocaleString('de')} Punkte`, ok: (r) => r.score >= SCORE_GOALS[t][0] },
  { id: 'gold', name: 'Tischlegende', text: `Hol ${SCORE_GOALS[t][1].toLocaleString('de')} Punkte`, ok: (r) => r.score >= SCORE_GOALS[t][1] },
  { id: 'kombo', name: 'Schwungvoll', text: 'Schaff eine Fünferkombo', ok: (r) => r.combo >= 5 },
  { id: 'jackpot', name: 'Familienbande', text: 'Hol 5 Jackpots in einem Spiel', ok: (r) => r.jackpots >= 5 },
  { id: 'fleiss', name: 'Fleißiger Ritter', text: '4 Aufträge in einem Spiel', ok: (r) => r.missions >= 4 },
  { id: 'nacht', name: 'Nachtwache', text: `Besiege ${INFO[t].bossName} bei Nacht`, ok: (r) => r.bossWon && r.hard },
];
