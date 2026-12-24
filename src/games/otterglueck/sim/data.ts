/** Everything that is content rather than rule: seas, creatures, islands, gear. */
export type RegionId = 'heimat' | 'koralle' | 'nebel' | 'eis' | 'glut' | 'stern';
export const REGION_IDS: RegionId[] = ['heimat', 'koralle', 'nebel', 'eis', 'glut', 'stern'];

export interface Region {
  name: string; tag: string;
  /** Centre in the world, in pixels. */
  x: number; y: number;
  /** Water depth in metres near an island and far out. */
  shallow: number; deep: number;
  /** What Pelle needs before the current lets the boat in. */
  gate: { item: GateId; text: string } | null;
  /** Prices and flotsam grow with this. */
  worth: number;
}
export type GateId = 'riffkiel' | 'nebelhorn' | 'eisnase' | 'hitzeschild' | 'muschelklang';
export const GATES: Record<GateId, { name: string; text: string }> = {
  riffkiel: { name: 'Riffkiel', text: 'Mit dem flachen Kiel gleitet die Walnuss über Korallen.' },
  nebelhorn: { name: 'Nebelhorn', text: 'Ein Tuten, und der Nebel macht höflich Platz.' },
  eisnase: { name: 'Eisnase', text: 'Vorne spitz, hinten warm. Knackt jede Scholle.' },
  hitzeschild: { name: 'Hitzeschild', text: 'Damit nur der Tee kocht und nicht der Otter.' },
  muschelklang: { name: 'Fünf Klangmuscheln', text: 'Zusammen summen sie den Weg in die Sternentiefe.' },
};
export const REGIONS: Record<RegionId, Region> = {
  heimat: { name: 'Heimatbucht', tag: 'Hier kennt jede Welle deinen Namen.', x: 0, y: 0, shallow: 10, deep: 30, gate: null, worth: 1 },
  koralle: { name: 'Korallengarten', tag: 'Bunt, warm und ein bisschen zu laut.', x: 1750, y: 260, shallow: 16, deep: 45, gate: { item: 'riffkiel', text: 'Das Riff ist zu flach für die Walnuss.' }, worth: 2.1 },
  nebel: { name: 'Nebelmoor', tag: 'Wer flüstert, wird gehört.', x: -1750, y: 200, shallow: 22, deep: 60, gate: { item: 'nebelhorn', text: 'Der Nebel dreht das Boot einfach wieder um.' }, worth: 3.8 },
  eis: { name: 'Eismeer', tag: 'Mütze auf. Nein, noch eine.', x: -120, y: -1780, shallow: 30, deep: 80, gate: { item: 'eisnase', text: 'Das Packeis lässt die Walnuss nicht durch.' }, worth: 6.2 },
  glut: { name: 'Glutinseln', tag: 'Hier wird das Badewasser nie kalt.', x: 1780, y: -1560, shallow: 40, deep: 100, gate: { item: 'hitzeschild', text: 'Viel zu heiß! Der Lack wirft schon Blasen.' }, worth: 9.5 },
  stern: { name: 'Sternentiefe', tag: 'Oben Sterne, unten Sterne, dazwischen du.', x: -1880, y: -1640, shallow: 60, deep: 130, gate: { item: 'muschelklang', text: 'Die Strömung schweigt. Ihr fehlen fünf Töne.' }, worth: 14 },
};
/** Beyond this the current carries the boat back. */
export const WORLD = { x0: -2900, x1: 2800, y0: -2700, y1: 1150 };

/* ------------------------------------------------ creatures */
/** How a creature treats the bait. Each kind wants a different thumb. */
export type Temper = 'neugierig' | 'scheu' | 'traege' | 'gierig' | 'verspielt';
export const TEMPERS: Record<Temper, { name: string; tip: string }> = {
  neugierig: { name: 'Neugierig', tip: 'Kommt von allein, wenn der Köder in der Nähe ist.' },
  scheu: { name: 'Scheu', tip: 'Köder stillhalten. Schnelle Bewegungen verjagen ihn.' },
  traege: { name: 'Träge', tip: 'Rührt sich kaum. Köder direkt vors Maul halten.' },
  gierig: { name: 'Gierig', tip: 'Schnappt sofort zu, lässt aber auch schnell wieder los.' },
  verspielt: { name: 'Verspielt', tip: 'Köder zappeln lassen, das findet er unwiderstehlich.' },
};
/** How it fights on the line. */
export type Style = 'ruhig' | 'zack' | 'taucher' | 'spurt' | 'schwer';
export type When = 'immer' | 'tag' | 'nacht' | 'daemmer' | 'regen';
export const WHEN: Record<When, string> = { immer: 'zu jeder Zeit', tag: 'nur am Tag', nacht: 'nur bei Nacht', daemmer: 'morgens und abends', regen: 'nur bei Regen' };
export type LureId = 'krume' | 'algen' | 'blinker' | 'gluehwurm' | 'zucker' | 'feder';
export type Rarity = 1 | 2 | 3 | 4;
export const RARITY = ['', 'Häufig', 'Besonders', 'Selten', 'Wächter'];

export interface Creature {
  id: string; name: string; region: RegionId; rarity: Rarity; when: When;
  /** Depth in metres. */
  depth: [number, number];
  /** Centimetres. */
  size: [number, number];
  temper: Temper; style: Style; likes: LureId;
  /** Lives on the ground. */
  ground?: boolean;
  text: string;
}
type Row = [id: string, name: string, rarity: Rarity, when: When, depth: [number, number], size: [number, number], temper: Temper, style: Style, likes: LureId, text: string, ground?: boolean];
const ROWS: Record<RegionId, Row[]> = {
  heimat: [
    ['silberling', 'Silberling', 1, 'immer', [3, 14], [8, 16], 'neugierig', 'ruhig', 'krume', 'Glänzt so sehr, dass er ständig in sich selbst hineinschwimmt.'],
    ['ringelbarsch', 'Ringelbarsch', 1, 'immer', [5, 20], [14, 32], 'neugierig', 'zack', 'krume', 'Trägt Ringelpulli. Sagt, das sei angeboren.'],
    ['zwiebelfisch', 'Zwiebelfisch', 1, 'tag', [8, 24], [12, 24], 'scheu', 'taucher', 'algen', 'Wer ihn lange ansieht, muss weinen. Er auch.'],
    ['keksflunder', 'Keksflunder', 1, 'immer', [10, 30], [18, 36], 'traege', 'schwer', 'zucker', 'Außen knusprig, innen weich. Liegt gern auf dem Blech.', true],
    ['knopfkrabbe', 'Knopfkrabbe', 1, 'immer', [10, 30], [6, 13], 'traege', 'zack', 'krume', 'Sammelt Knöpfe und näht damit das Meer zusammen, falls es mal reißt.', true],
    ['pantoffel', 'Pantoffelmakrele', 2, 'immer', [6, 22], [20, 42], 'gierig', 'spurt', 'blinker', 'Schwimmt am liebsten paarweise. Links ist meist schneller.'],
    ['schaukelpferd', 'Schaukelpferdchen', 2, 'tag', [6, 18], [9, 17], 'verspielt', 'ruhig', 'algen', 'Wippt sich in den Schlaf und wacht woanders wieder auf.'],
    ['laternchen', 'Laternenstichling', 2, 'nacht', [8, 28], [7, 15], 'neugierig', 'zack', 'gluehwurm', 'Hat immer das Licht an, weil er sich vor dem Dunkeln fürchtet.'],
    ['hutschnecke', 'Hutschnecke', 2, 'daemmer', [12, 30], [9, 18], 'traege', 'schwer', 'algen', 'Lüftet bei jeder Begegnung den Hut. Das dauert.', true],
    ['gurkenaal', 'Gurkenaal', 2, 'immer', [14, 30], [38, 84], 'gierig', 'taucher', 'krume', 'Erschrickt jede Katze am Steg, ohne es zu wollen.'],
    ['regenforelle', 'Regenbogenforelle', 3, 'regen', [4, 20], [30, 62], 'verspielt', 'spurt', 'feder', 'Entsteht, wenn Sonne auf Regen auf Fisch trifft.'],
    ['moosbart', 'Moosbart', 4, 'immer', [22, 28], [150, 210], 'traege', 'schwer', 'krume', 'Der Älteste der Bucht. In seinem Bart wohnen drei Schnecken zur Miete.'],
  ],
  koralle: [
    ['bonbonfisch', 'Bonbonfisch', 1, 'immer', [5, 24], [9, 18], 'neugierig', 'ruhig', 'zucker', 'Bitte nicht auswickeln. Darunter ist er nur ein kleiner Bonbonfisch.'],
    ['kasperfisch', 'Kasperfisch', 1, 'tag', [6, 26], [10, 19], 'verspielt', 'zack', 'feder', 'Kennt genau einen Witz und erzählt ihn jeden Tag neu.'],
    ['zitronenkoffer', 'Zitronenkoffer', 1, 'immer', [10, 34], [16, 30], 'scheu', 'schwer', 'algen', 'Immer reisefertig. War noch nie weg.'],
    ['ananaskugel', 'Ananaskugelfisch', 2, 'tag', [12, 36], [18, 38], 'neugierig', 'schwer', 'zucker', 'Bläst sich auf, sobald jemand Pizza sagt.'],
    ['melonenrochen', 'Melonenrochen', 2, 'immer', [18, 45], [40, 88], 'traege', 'taucher', 'algen', 'An heißen Tagen reicht er dem ganzen Riff eine Scheibe.', true],
    ['diskokrake', 'Diskokrake', 2, 'nacht', [16, 42], [24, 52], 'verspielt', 'zack', 'blinker', 'Acht Arme und trotzdem immer eine Hand zu wenig zum Tanzen.'],
    ['plapperfisch', 'Plapperfisch', 1, 'tag', [5, 28], [22, 46], 'gierig', 'spurt', 'krume', 'Wiederholt alles. Wiederholt alles.'],
    ['schnuppenstern', 'Sofastern', 1, 'immer', [14, 45], [10, 22], 'traege', 'ruhig', 'zucker', 'Fünf Arme zum Ausstrecken und kein einziger Termin.', true],
    ['erdbeerkroete', 'Erdbeerschildkröte', 3, 'daemmer', [10, 38], [44, 92], 'scheu', 'schwer', 'algen', 'Reift nur im Juni. Den Rest des Jahres übt sie.'],
    ['wackelqualle', 'Wackelqualle', 1, 'immer', [8, 40], [14, 34], 'neugierig', 'ruhig', 'zucker', 'Waldmeister. Schmeckt niemandem, tröstet aber alle.'],
    ['abendrotfisch', 'Abendrotfisch', 3, 'daemmer', [4, 22], [26, 54], 'scheu', 'spurt', 'feder', 'Malt den Sonnenuntergang und signiert unten rechts.'],
    ['tintoretta', 'Tintoretta', 4, 'immer', [36, 42], [220, 310], 'gierig', 'zack', 'zucker', 'Malerin, Diva, Riesenkrake. Wer stört, wird Teil des Bildes.'],
  ],
  nebel: [
    ['murmelgrundel', 'Murmelgrundel', 1, 'immer', [14, 60], [7, 14], 'neugierig', 'ruhig', 'krume', 'Murmelt ununterbrochen. Meistens Einkaufslisten.', true],
    ['teebeutel', 'Teebeutelfisch', 1, 'immer', [8, 36], [12, 24], 'scheu', 'ruhig', 'zucker', 'Drei Minuten im Moor, und das Wasser schmeckt nach Kamille.'],
    ['schnuersenkel', 'Schnürsenkelaal', 1, 'immer', [16, 52], [40, 96], 'verspielt', 'zack', 'feder', 'Verknotet sich vor Freude. Danach braucht er Hilfe.'],
    ['pilzqualle', 'Pilzqualle', 1, 'immer', [10, 48], [15, 34], 'neugierig', 'taucher', 'algen', 'Wächst über Nacht, wenn keiner hinsieht.'],
    ['brillenwels', 'Brillenwels', 2, 'tag', [26, 60], [46, 104], 'traege', 'schwer', 'krume', 'Hat das halbe Moor gelesen und findet die zweite Hälfte schwächer.'],
    ['laubkrebs', 'Laubkrebs', 1, 'immer', [22, 60], [11, 24], 'traege', 'zack', 'algen', 'Wechselt im Herbst die Farbe und friert den ganzen Winter.', true],
    ['geisterkarpfen', 'Geisterkarpfen', 2, 'nacht', [12, 46], [34, 74], 'scheu', 'taucher', 'gluehwurm', 'Sagt Buh und entschuldigt sich sofort.'],
    ['kaulquappe', 'Riesenkaulquappe', 1, 'tag', [6, 30], [16, 38], 'gierig', 'spurt', 'krume', 'Will Frosch werden. Hat aber keine Eile.'],
    ['irrlicht', 'Irrlichtfisch', 2, 'nacht', [18, 56], [10, 21], 'verspielt', 'spurt', 'gluehwurm', 'Führt Wanderer in die Irre und bringt sie dann verlegen zurück.'],
    ['kannenschnecke', 'Teekannenschnecke', 2, 'daemmer', [28, 60], [13, 27], 'traege', 'schwer', 'zucker', 'Pfeift, wenn das Wasser kocht. Im Moor also nie.', true],
    ['nebelkoi', 'Nebelkoi', 3, 'regen', [8, 40], [42, 88], 'scheu', 'spurt', 'feder', 'Man sieht ihn nur, wenn man ihn gerade nicht sucht.'],
    ['aalrune', 'Aalrune', 4, 'immer', [48, 56], [300, 420], 'verspielt', 'zack', 'gluehwurm', 'Der Moorschlange liebstes Lied ist die Stille. Klopf also vorher an.'],
  ],
  eis: [
    ['zapfenhecht', 'Zapfenhecht', 1, 'immer', [12, 60], [38, 88], 'gierig', 'spurt', 'blinker', 'Hängt im Winter gern kopfüber vom Dach.'],
    ['bommelfisch', 'Bommelfisch', 1, 'immer', [10, 48], [15, 31], 'neugierig', 'ruhig', 'krume', 'Die Mütze ist angewachsen. Der Bommel ist echt.'],
    ['schneekugel', 'Schneekugelfisch', 2, 'tag', [22, 72], [18, 36], 'scheu', 'schwer', 'zucker', 'Nicht schütteln! Na gut, einmal.'],
    ['pfefferminzling', 'Pfefferminzling', 1, 'immer', [8, 44], [10, 20], 'verspielt', 'zack', 'zucker', 'Sein Atem hält das Eismeer frisch.'],
    ['walrossbarsch', 'Walrossbarsch', 2, 'immer', [34, 80], [58, 120], 'traege', 'schwer', 'krume', 'Der Schnurrbart ist das Ergebnis von vier Jahren Geduld.'],
    ['schalkrabbe', 'Schalkrabbe', 1, 'immer', [34, 80], [12, 26], 'traege', 'zack', 'algen', 'Strickt mit beiden Scheren. Fertig wird sie nie.', true],
    ['frostkalmar', 'Frostkalmar', 1, 'nacht', [28, 78], [30, 70], 'gierig', 'taucher', 'gluehwurm', 'Spritzt Tinte in Hellblau und nennt es Kunst.'],
    ['polarlichtrochen', 'Polarlichtrochen', 3, 'nacht', [18, 64], [60, 130], 'scheu', 'taucher', 'feder', 'Zieht nachts über den Meeresboden wie ein leises Feuerwerk.'],
    ['eisblumenstern', 'Eisblumenstern', 1, 'immer', [32, 80], [11, 23], 'traege', 'ruhig', 'zucker', 'Keiner gleicht dem anderen. Sie prüfen das regelmäßig nach.', true],
    ['glasgarnele', 'Glasgarnele', 1, 'tag', [16, 66], [7, 15], 'verspielt', 'zack', 'algen', 'So durchsichtig, dass man ihre Gedanken sieht. Es ist einer.'],
    ['punschlachs', 'Punschlachs', 2, 'daemmer', [10, 50], [44, 92], 'neugierig', 'spurt', 'krume', 'Schwimmt jeden Dezember flussaufwärts zum Weihnachtsmarkt.'],
    ['nordwin', 'Nordwin', 4, 'immer', [66, 74], [380, 480], 'gierig', 'spurt', 'blinker', 'Ein Narwal, der mit dem Horn Sterne ins Eis kratzt. Nicht anlehnen.'],
  ],
  glut: [
    ['chilifisch', 'Chilifisch', 1, 'immer', [12, 58], [11, 22], 'gierig', 'spurt', 'krume', 'Drei von drei Schoten. Bitte Milch bereithalten.'],
    ['kohlenkugel', 'Kohlenkugelfisch', 1, 'immer', [24, 84], [17, 36], 'neugierig', 'schwer', 'zucker', 'Glüht vor, während andere noch den Grill suchen.'],
    ['toastflunder', 'Toastflunder', 1, 'tag', [38, 100], [22, 44], 'traege', 'ruhig', 'zucker', 'Landet immer auf der Butterseite.', true],
    ['funkensalm', 'Funkensalm', 2, 'daemmer', [16, 70], [48, 98], 'verspielt', 'spurt', 'blinker', 'Springt so hoch, dass er manchmal als Komet gemeldet wird.'],
    ['magmakrabbe', 'Magmakrabbe', 1, 'immer', [40, 100], [16, 34], 'traege', 'zack', 'algen', 'Ihr Händedruck ist herzlich, aber heiß.', true],
    ['popcornqualle', 'Popcornqualle', 1, 'immer', [18, 78], [14, 32], 'neugierig', 'ruhig', 'zucker', 'Ploppt bei spannenden Stellen.'],
    ['raeucheraal', 'Räucheraal', 1, 'immer', [30, 92], [50, 118], 'scheu', 'taucher', 'krume', 'Der Name ist ihm unangenehm. Er raucht gar nicht, das ist nur Dampf.'],
    ['drachenfisch', 'Drachenfisch', 3, 'nacht', [36, 96], [64, 128], 'gierig', 'spurt', 'feder', 'Bewacht einen Schatz aus Flaschendeckeln.'],
    ['glutgarnele', 'Glutgarnele', 1, 'immer', [22, 88], [9, 18], 'verspielt', 'zack', 'gluehwurm', 'Knistert beim Nachdenken.'],
    ['vulkanschnecke', 'Vulkanschnecke', 2, 'immer', [44, 100], [16, 32], 'traege', 'schwer', 'algen', 'Bricht alle hundert Jahre aus. Meistens in Gesang.', true],
    ['lavalampe', 'Lavalampenfisch', 2, 'nacht', [34, 98], [20, 42], 'scheu', 'taucher', 'gluehwurm', 'Macht jede Tiefsee sofort gemütlich.'],
    ['grummelgrund', 'Grummelgrund', 4, 'immer', [84, 94], [420, 560], 'traege', 'taucher', 'gluehwurm', 'Schaut grimmig, weil ihn nachts niemand fragt, ob das Licht an bleiben darf.'],
  ],
  stern: [
    ['schnuppenfisch', 'Schnuppenfisch', 1, 'immer', [14, 80], [14, 30], 'gierig', 'spurt', 'blinker', 'Wünsch dir was, aber schnell.'],
    ['sichelfisch', 'Sichelmondfisch', 1, 'immer', [22, 96], [34, 76], 'scheu', 'schwer', 'feder', 'Nimmt zu und wieder ab, ganz ohne Diät.'],
    ['ringplanet', 'Ringplanetenfisch', 2, 'immer', [30, 108], [28, 60], 'neugierig', 'schwer', 'zucker', 'Um ihn dreht sich alles. Sagt er.'],
    ['astrofisch', 'Astronautenfisch', 2, 'immer', [26, 104], [20, 40], 'neugierig', 'taucher', 'krume', 'Im Helm ist Wasser. Man denkt an alles.'],
    ['galaxierochen', 'Galaxierochen', 2, 'immer', [44, 124], [90, 190], 'scheu', 'taucher', 'feder', 'Trägt auf dem Rücken einen Ort, an dem noch keiner war.'],
    ['nachtkrake', 'Tuschekrake', 1, 'immer', [38, 118], [36, 78], 'verspielt', 'zack', 'gluehwurm', 'Hat den Nachthimmel angemalt und die Sterne vergessen auszusparen.'],
    ['traumqualle', 'Traumqualle', 1, 'immer', [20, 112], [22, 48], 'neugierig', 'ruhig', 'gluehwurm', 'Wer ihr zusieht, erinnert sich an etwas Schönes.'],
    ['milchaal', 'Milchstraßenaal', 2, 'immer', [48, 126], [80, 200], 'verspielt', 'spurt', 'feder', 'Hunderttausend Lichtpunkte lang und kitzlig an jedem.'],
    ['sternenpferd', 'Sternenpferdchen', 3, 'immer', [26, 90], [16, 34], 'scheu', 'zack', 'zucker', 'Springt von Sternbild zu Sternbild und wiehert in Bläschen.'],
    ['raketenkrebs', 'Raketenkrebs', 1, 'immer', [56, 130], [18, 38], 'traege', 'spurt', 'blinker', 'Drei, zwei, eins, rückwärts.', true],
    ['kissenfisch', 'Kissenfisch', 1, 'immer', [40, 122], [24, 50], 'traege', 'ruhig', 'krume', 'Beide Seiten sind die kühle Seite.'],
    ['luma', 'Luma, der Mondwal', 4, 'immer', [104, 116], [2400, 2400], 'traege', 'schwer', 'feder', 'Wenn sie singt, wissen Ebbe und Flut wieder, wer dran ist.'],
  ],
};
export const CREATURES: Creature[] = REGION_IDS.flatMap((region) => ROWS[region].map(([id, name, rarity, when, depth, size, temper, style, likes, text, ground]) => ({ id, name, region, rarity, when, depth, size, temper, style, likes, text, ground })));
const byId = new Map(CREATURES.map((c) => [c.id, c]));
export const creature = (id: string) => byId.get(id)!;
export const ofRegion = (r: RegionId) => CREATURES.filter((c) => c.region === r);
export const GUARDIANS = Object.fromEntries(CREATURES.filter((c) => c.rarity === 4).map((c) => [c.region, c.id])) as Record<RegionId, string>;

/** 0..1 within the size range. */
export const bigness = (c: Creature, cm: number) => (c.size[1] === c.size[0] ? 1 : (cm - c.size[0]) / (c.size[1] - c.size[0]));
/** From here on a catch earns the size star. */
export const TROPHY = 0.75;
export function price(c: Creature, cm: number, shiny = false) {
  return Math.round(7 * REGIONS[c.region].worth * [0, 1, 1.9, 4.5, 12][c.rarity] * (0.7 + bigness(c, cm) * 0.8) * (shiny ? 5 : 1));
}

/* ------------------------------------------------ gear */
export type GearId = 'schnur' | 'rute' | 'spule' | 'segel' | 'eimer' | 'laterne' | 'anhaenger';
export interface Gear { name: string; text: string; unit(n: number): string; steps: number[]; cost: number[] }
export const GEAR: Record<GearId, Gear> = {
  schnur: { name: 'Schnur', text: 'Reicht tiefer hinunter.', unit: (n) => `${n} m`, steps: [18, 30, 45, 62, 82, 104, 132], cost: [60, 240, 700, 1700, 3600, 7200] },
  rute: { name: 'Angelrute', text: 'Hält stärkeren Zug aus.', unit: (n) => `${n} kg`, steps: [5, 8, 12, 18, 26, 36, 48], cost: [90, 320, 900, 2100, 4300, 8200] },
  spule: { name: 'Spule', text: 'Holt schneller ein und sinkt flotter.', unit: (n) => `${n} cm/s`, steps: [62, 76, 92, 110, 130, 152], cost: [110, 420, 1200, 2900, 6000] },
  segel: { name: 'Segel', text: 'Mehr Wind, mehr Fahrt.', unit: (n) => `${(n / 10).toFixed(1).replace('.', ',')} Knoten`, steps: [68, 82, 98, 116, 136], cost: [130, 620, 2000, 5200] },
  eimer: { name: 'Reisewanne', text: 'Platz für mehr Hotelgäste an Bord.', unit: (n) => `${n} Plätze`, steps: [6, 9, 12, 16, 20, 25], cost: [80, 380, 1100, 2700, 5600] },
  laterne: { name: 'Laterne', text: 'Leuchtet weiter, auch tief unter Wasser.', unit: (n) => `${n} Schritte`, steps: [52, 70, 90, 114], cost: [200, 1300, 4400] },
  anhaenger: { name: 'Glücksanhänger', text: 'Seltene und schillernde Tiere kommen öfter.', unit: (n) => (n ? `+${n} %` : 'keiner'), steps: [0, 25, 50, 80, 120], cost: [260, 1000, 3200, 6800] },
};
export const GEAR_IDS = Object.keys(GEAR) as GearId[];

export const LURES: Record<LureId, { name: string; text: string; cost: number; region: RegionId }> = {
  krume: { name: 'Brotkrume', text: 'Ein Klassiker. Mögen viele, liebt kaum jemand.', cost: 0, region: 'heimat' },
  algen: { name: 'Algenkloß', text: 'Für Freunde der grünen Küche.', cost: 120, region: 'heimat' },
  blinker: { name: 'Blinker', text: 'Glitzert frech. Räuber können nicht anders.', cost: 260, region: 'heimat' },
  zucker: { name: 'Zuckerstück', text: 'Süß, bunt und viel zu schnell weg.', cost: 520, region: 'koralle' },
  gluehwurm: { name: 'Glühwürmchen', text: 'Es heißt Günter und schwimmt freiwillig mit.', cost: 1200, region: 'nebel' },
  feder: { name: 'Himmelsfeder', text: 'So leicht, dass nur seltene Tiere sie bemerken.', cost: 2600, region: 'eis' },
};
export const LURE_IDS = Object.keys(LURES) as LureId[];

/* ------------------------------------------------ people */
export type PersonId = 'pelle' | 'ottilie' | 'walburga' | 'kropf' | 'flint' | 'miez' | 'methusa' | 'kiki' | 'mango' | 'unke' | 'motte' | 'frosta' | 'knut' | 'funk' | 'basalt';
export const PEOPLE: Record<PersonId, { name: string; job: string }> = {
  pelle: { name: 'Pelle', job: 'Otter mit Boot' },
  ottilie: { name: 'Oma Ottilie', job: 'Entdeckerin' },
  walburga: { name: 'Walburga', job: 'Leuchtturmwärterin' },
  kropf: { name: 'Herr Kropf', job: 'Hoteldirektor' },
  flint: { name: 'Flint', job: 'Bootswerkstatt' },
  miez: { name: 'Miez', job: 'Müllerin mit Wasserscheu' },
  methusa: { name: 'Methusa', job: 'War schon immer hier' },
  kiki: { name: 'Kiki', job: 'Hafenradio' },
  mango: { name: 'Mango', job: 'Strandkoch' },
  unke: { name: 'Unke', job: 'Moorführerin' },
  motte: { name: 'Mottilda', job: 'Bibliothekarin' },
  frosta: { name: 'Frosta', job: 'Eisdiele Nordpol' },
  knut: { name: 'Knut', job: 'Funker' },
  funk: { name: 'Funke', job: 'Schmiedin' },
  basalt: { name: 'Basalt', job: 'Bademeister im Vulkan' },
};

/* ------------------------------------------------ islands */
export interface Island {
  id: string; name: string; region: RegionId; x: number; y: number;
  /** Radius of the beach before the coast is roughened. */
  r: number; seed: number;
  harbor?: boolean; who?: PersonId;
  /** Grandma's note, found on the first landing. */
  note: string;
  /** Landmark sprite in the middle. */
  mark: string;
}
const I = (id: string, name: string, region: RegionId, dx: number, dy: number, r: number, mark: string, note: string, o: Partial<Island> = {}): Island => ({ id, name, region, x: REGIONS[region].x + dx, y: REGIONS[region].y + dy, r, seed: id.length * 31 + Math.abs(dx) + Math.abs(dy) * 3, mark, note, ...o });
export const ISLANDS: Island[] = [
  I('ottersruh', 'Ottersruh', 'heimat', 0, 0, 104, 'turm', 'Hier fängt alles an, Pelle. Der Tee steht im Schrank, die Welt vor der Tür.', { harbor: true, who: 'walburga' }),
  I('muehlen', 'Mühleninsel', 'heimat', 420, -190, 72, 'muehle', 'Miez backt das beste Brot der Bucht. Die Krümel sind der Anfang jeder Freundschaft, auch unter Wasser.', { who: 'miez' }),
  I('blaubeer', 'Blaubeerbuckel', 'heimat', -430, -170, 64, 'busch', 'Bei Regen kommen Fische hoch, die sonst keiner glaubt. Nimm einen Schirm mit. Oder nicht.'),
  I('strandgut', 'Strandgutinsel', 'heimat', 330, 390, 58, 'wrack', 'Wer im Wasser etwas glitzern sieht, sollte seine Schnur bis ganz nach unten lassen.'),
  I('dreitannen', 'Drei Tannen', 'heimat', -330, 400, 76, 'tannen', 'Methusa sagt, sie sei schon hier gewesen, bevor es die Insel gab. Ich glaube ihr jedes Wort.', { who: 'methusa' }),

  I('papaya', 'Port Papaya', 'koralle', 0, 0, 108, 'leuchtfeuer', 'Zu bunt? Gibt es nicht. Sag Kiki einen Gruß, dann weiß es gleich das ganze Riff.', { harbor: true, who: 'kiki' }),
  I('muschelbank', 'Muschelbank', 'koralle', 390, -290, 60, 'muschel', 'Leg das Ohr an die große Muschel. Früher hörte man darin Luma singen.'),
  I('kokosnase', 'Kokosnase', 'koralle', -360, 340, 72, 'palmen', 'Mango kocht mit Feuer und Gefühl. Meistens mit Feuer.', { who: 'mango' }),
  I('ringatoll', 'Ringelatoll', 'koralle', 440, 260, 78, 'lagune', 'Im Abendlicht wird das Wasser hier rosa, und etwas im Wasser auch.'),
  I('flamingo', 'Schlummersand', 'koralle', -330, -330, 52, 'matte', 'Ich wollte nur kurz die Augen zumachen. Das war am Dienstag.'),

  I('laternensteg', 'Laternensteg', 'nebel', 0, 0, 104, 'moorlicht', 'Hab keine Angst vor dem Nebel. Er ist nur eine Wolke, die sich verlaufen hat.', { harbor: true, who: 'unke' }),
  I('buecherinsel', 'Bücherinsel', 'nebel', -400, -240, 70, 'buecher', 'Mottilda hat mir ein Buch über Mondwale geliehen. Ich bringe es zurück, sobald ich einen gesehen habe.', { who: 'motte' }),
  I('trauerweide', 'Weidenruh', 'nebel', 380, -330, 66, 'weide', 'Unter der Weide erzählt man der Reihe nach, was einem fehlt. Mir fehlte ihr Lied.'),
  I('steinkreis', 'Flüstersteine', 'nebel', -360, 370, 62, 'steine', 'Neun Steine. Nachts sind es zehn.'),
  I('pilzhuegel', 'Pilzhügel', 'nebel', 400, 330, 60, 'pilze', 'Die roten nicht essen. Die blauen auch nicht. Am besten Stullen mitnehmen.'),

  I('pinguinia', 'Hafen Frostnase', 'eis', 0, 0, 108, 'iglu', 'Kalt ist es nur am Anfang. Danach ist es sehr kalt.', { harbor: true, who: 'frosta' }),
  I('funkturm', 'Funkinsel', 'eis', 430, -230, 66, 'antenne', 'Knut hat jede Nacht ins Meer gelauscht. Einmal hat es geantwortet.', { who: 'knut' }),
  I('eisbogen', 'Eisbogen', 'eis', -420, -260, 70, 'bogen', 'Durch den Bogen sieht man bei klarer Nacht den Rand der Sternentiefe.'),
  I('heissequelle', 'Dampfende Quelle', 'eis', -380, 330, 60, 'quelle', 'Eine heiße Quelle mitten im Eis. Ich blieb, bis ich schrumpelig war. Also noch schrumpeliger.'),
  I('schneemann', 'Schneemannwacht', 'eis', 370, 340, 58, 'schneemann', 'Er hat mir den Weg gezeigt. Der Arm war allerdings nur angelehnt.'),

  I('kesselhafen', 'Kesselhafen', 'glut', 0, 0, 108, 'vulkan', 'Funke schmiedet alles, außer Pläne. Die macht sie unterwegs.', { harbor: true, who: 'funk' }),
  I('thermalbad', 'Bad Basalt', 'glut', 420, -260, 68, 'bad', 'Der Bademeister ist streng, aber die Handtücher sind weich.', { who: 'basalt' }),
  I('aschegarten', 'Aschegarten', 'glut', -390, -300, 64, 'aschebaum', 'In der Asche wachsen die schönsten Blumen. Merk dir das, Pelle, das gilt nicht nur für Blumen.'),
  I('drachenzahn', 'Drachenzahn', 'glut', 390, 330, 60, 'zahn', 'Das ist kein Drache. Aber sag es leise, falls doch.'),
  I('orgel', 'Basaltorgel', 'glut', -370, 340, 62, 'orgel', 'Wenn der Wind hier spielt, fehlt am Ende immer ein Ton. Ich weiß jetzt, welcher.'),

  I('wartestern', 'Wartestern', 'stern', 0, 60, 92, 'zelt', 'Falls du das liest, sitze ich gleich nebenan. Setz schon mal Wasser auf.', { harbor: true, who: 'ottilie' }),
  I('mondtreppe', 'Mondtreppe', 'stern', -400, -260, 60, 'treppe', 'Dreizehn Stufen bis zum Mond. Die vierzehnte üben sie noch.'),
  I('spiegelsee', 'Sternenspiegel', 'stern', 390, -300, 62, 'kristall', 'Schau nicht zu lange hinein. Es schaut sehr freundlich zurück.'),
];
export const island = (id: string) => ISLANDS.find((i) => i.id === id)!;
export const harborOf = (r: RegionId) => ISLANDS.find((i) => i.region === r && i.harbor)!;

/** Where the guardians circle once they are wanted. */
export const LAIRS: Record<RegionId, [number, number]> = { heimat: [-40, -480], koralle: [60, 560], nebel: [30, 520], eis: [60, -480], glut: [40, -470], stern: [0, -440] };

/** Pixels per metre of depth under water. */
export const PPM = 8;
const GIANTS: Record<string, number> = { moosbart: 74, tintoretta: 86, aalrune: 128, nordwin: 112, grummelgrund: 104, luma: 230 };
/** Length of a creature on screen. Pictures and rules share it, so the mouth is where the bait has to be. */
export const bodyPx = (c: Creature) => GIANTS[c.id] ?? Math.round(Math.min(46, 15 + 9.5 * Math.log((c.size[0] + c.size[1]) / 20)));
