import type { Lost } from '../sim/lost';
import type { BossKind, Skill } from '../sim/room';
import { wishes, type State, type Tad } from '../sim/state';

export const INTRO = ['Tief unten im alten Wunschbrunnen wohnt Ulla, eine kleine Unke mit gelbem Bauch.', 'Jeder Groschen, der hier hineinfällt, trägt einen Wunsch. Früher stiegen die Wünsche nachts als Lichter wieder hinauf und gingen in Erfüllung.', 'Doch seit einer Weile kommt keiner mehr oben an. Sie bleiben liegen, werden traurig und fangen an zu seufzen.', 'Ulla bindet sich ihr rotes Tuch um. Irgendetwas verstopft den Brunnen. Und sie wird nachsehen, was.'];
export const FINALE = ['Graf Adebar lässt die Flügel hängen. „Ich wollte niemandem etwas wegnehmen“, schnieft er.', 'Unter ihm, mitten im Nest über dem Brunnen, liegt ein Ei. „Es ist so kalt hier oben. Und von unten kam es immer so schön warm herauf.“', 'Die Wärme kam von den Wünschen! Zusammen schieben sie das Nest zur Seite, ganz vorsichtig, bis auf den Rand.', 'Da steigen sie auf, erst einer, dann hundert, dann alle. Und ein Wunsch macht auf halbem Weg kehrt und setzt sich auf das Ei.', 'Knacks! Ein kleiner Storch blinzelt in die Lichter. „Quak?“, sagt er. Adebar weint vor Glück. Und Ulla wünscht sich gar nichts mehr.'];

export const SKILLS: Record<Skill, { name: string; text: string; how: string }> = {
  hook: { name: 'Schnalzzunge', text: 'Deine Zunge hält sich an den Brunnenlaternen fest und schleudert dich hinauf.', how: 'In der Nähe einer Laterne: Zunge drücken' },
  wall: { name: 'Haftfüße', text: 'Du klebst an Wänden und springst von ihnen ab. Auch an derselben Wand immer höher.', how: 'In der Luft gegen die Wand halten, dann hüpfen' },
  quak: { name: 'Großer Quak', text: 'Ein Quak, der Kristalle zerspringen lässt und Panzer umwirft.', how: 'Zunge gedrückt halten, dann loslassen' },
  flat: { name: 'Flunderform', text: 'Du machst dich so platt, dass du durch jede Ritze passt.', how: 'Nach unten halten und kriechen' },
  stone: { name: 'Kieselbauch', text: 'Ein verschluckter Kiesel. Du kannst tauchen und rissigen Boden zerschmettern.', how: 'Im Wasser nach unten. In der Luft: unten und hüpfen' },
  bubble: { name: 'Blubbersprung', text: 'Eine Blase unter den Füßen, und du springst mitten in der Luft noch einmal.', how: 'In der Luft noch einmal hüpfen' },
  glow: { name: 'Leuchtbauch', text: 'Dein Bauch leuchtet im Dunkeln. In seinem Licht werden Traumsteine fest.', how: 'Leuchtet ganz von allein' },
};

export const QUESTS = {
  ringel: { item: 'brille', name: 'Ringels Brille', ask: ['Hallo? Ist da wer? Ich bin Ringel. Ein Regenwurm. Glaube ich. Ohne Brille sehe ich mich nicht so genau.', 'Sie ist mir im Schnalzschrein heruntergefallen, auf so einen Vorsprung. Bringst du sie mir?'], thanks: ['Meine Brille! Oh. Du bist ja gelb. Wie schön!', 'Nimm den kleinen Kuller mit. Er rollt mir sonst immer davon.'], after: ['Ich habe mein anderes Ende gesehen. Wir verstehen uns gut.'], home: ['Hier wohnt es sich schön. Mein anderes Ende hat das Zimmer nebenan.'], tad: 'kuller' as Tad },
  fledi: { item: 'stoepsel', name: 'Fledis Ohrstöpsel', ask: ['Pssst! Ich bin Fledi und ich schlafe. Also, ich versuche es. Diese Kristalle klirren den ganzen Tag!', 'Meine Ohrstöpsel habe ich beim Baden vergessen. Irgendwo im Seifengang, ganz oben.'], thanks: ['Meine Stöpsel! Oh, wie still. Wie herrlich still.', 'Hier, nimm Echo mit. Der ist lieb, aber laut.'], after: ['Was? Ich höre dich nicht. Gute Nacht!'], home: ['Gute Nacht, Ulla. Hier ist es so still, dass ich mich selbst schnarchen höre.'], tad: 'echo' as Tad },
  quacki: { item: 'kueken', name: 'Das jüngste Entchen', ask: ['Eins, zwei, drei, vier … Es fehlt eins! Mein Jüngstes ist in den Abfluss gerutscht!', 'Der Abfluss liegt ganz hinten, unter dem Kieselschrein. Man muss tauchen können. Bitte, bring es heim!'], thanks: ['Mein Kleines! Du bist ja ganz verknittert vom Wasser.', 'Danke, Ulla. Nimm Nimmersatt mit, bei uns hat er schon alles leer gefuttert.'], after: ['Eins, zwei, drei, vier, fünf. Alle da. Ich zähle trotzdem noch mal.'], home: ['Eins, zwei, drei, vier, fünf. Und du bist sechs.'], tad: 'nimmersatt' as Tad },
  schraub: { item: 'schraube', name: 'Eine lockere Schraube', ask: ['Klick. Klack. Ich bin Schraub. Ich halte die Pumpe am Laufen. Seit Tagen klappert etwas in mir.', 'Eine Schraube fehlt. Sie muss mir am Förderband herausgefallen sein. Klack.'], thanks: ['Klick! Es klappert nicht mehr. Ich fühle mich wie neu.', 'Nimm ein Herzblatt. Ich brauche keins, ich habe ein Uhrwerk.'], after: ['Klick. Klick. Klick. Hörst du? Ganz gleichmäßig.'], home: ['Klick. Ich habe die Lichterketten geflickt und den Eimer geölt. Klack.'], heart: true },
  luzi: { item: 'docht', name: 'Luzis Docht', ask: ['Wer ist da? Ich bin Luzi. Ich war mal eine Laterne. Jetzt bin ich nur noch ein Glas.', 'Mein Docht liegt in der vergessenen Kammer, über dem Leuchtschrein. Dorthin führen nur Traumsteine.'], thanks: ['Es kitzelt! Es wird warm! Ich leuchte wieder!', 'Schau mal, was hier die ganze Zeit neben mir lag: ein Herzblatt.'], after: ['Hier unten ist es gar nicht so dunkel. Man muss nur jemanden haben, der leuchtet.'], home: ['Unten habe ich nur für mich geleuchtet. Hier leuchte ich für alle.'], heart: true },
} as const;
export type Quest = keyof typeof QUESTS;
export const isQuest = (w: string): w is Quest => w in QUESTS;

/** What old Gustav says next, and the room he means. */
export function hint(s: State): { room: string | null; lines: string[] } {
  const has = (k: Skill) => s.skills.includes(k), won = (b: BossKind) => s.bosses.includes(b);
  if (!has('hook')) return { room: 'w6', lines: ['Ulla, mein Kind! Hinauf willst du? Dann musst du lernen, wie man sich festhält.', 'Geh nach rechts in den Wurzelgarten und dann immer tiefer. Dort steht der Schnalzschrein.'] };
  if (!won('maulwurf')) return { room: 'w9', lines: ['Mit so einer Zunge kommst du über den Dornengraben. Dahinter wohnt Baron Buddel.', 'Er taucht auf, wo der Boden wackelt. Und wenn ihm schwindelig ist, dann schleck zu!'] };
  if (!has('wall')) return { room: 'w10', lines: ['Der Baron schläft? Hinter seinem Bau steht noch ein Schrein.'] };
  if (!has('quak')) return { room: 'k4', lines: ['Mit Haftfüßen kommst du im Schacht nach links, in die Klunkerhöhle.', 'Ganz hinten steht der Quakschrein. Früher hat dort der ganze Chor geübt.'] };
  if (!has('flat')) return { room: won('krabbe') ? 'k9' : 'k8', lines: ['Kristalle zerspringen, wenn du laut genug quakst. In der Klunkerhöhle führt so ein Weg nach oben.', 'Dort hütet Karla ihre Schätze. Wenn sie sich dreht, dann quak sie auf den Rücken!'] };
  if (!has('stone')) return { room: won('quietsch') ? 'b9' : 'b8', lines: ['Das Badehaus lässt nur Flundern hinein. Jetzt passt du durch die Tür!', 'Du findest es links im mittleren Schacht. Und pass auf den Admiral auf.'] };
  if (!has('bubble')) return { room: won('schnecke') ? 'p9' : 'p8', lines: ['Mit dem Kieselbauch brichst du rissige Deckel auf. Im Pumpwerk, rechts im mittleren Schacht, ist so einer.', 'Ottokar macht dort Dampf. Er rollt gern gegen Wände. Lass ihn!'] };
  if (!has('glow')) return { room: won('laterne') ? 't7' : 't6', lines: ['Unter dem Dorf, im Unterkeller, kannst du jetzt hindurchtauchen. Dahinter liegt die Glimmtiefe.', 'Hab keine Angst im Dunkeln. Laternella träumt nur. Aber sie träumt ziemlich wild.'] };
  if (!won('storch')) return { room: 'h7', lines: ['Du leuchtest ja! Dann tragen dich jetzt auch die Traumsteine im oberen Schacht.', 'Ganz oben sitzt etwas auf unserem Brunnen. Etwas Großes mit langem Schnabel. Sei tapfer, Ulla.'] };
  return { room: null, lines: ['Hörst du das? Nichts. Kein einziger Seufzer mehr. Nur Quaken.', wishes(s) < 24 ? 'Ein paar Wünsche liegen wohl noch in den Ecken. Schnüffel findet sie bestimmt.' : 'Alle Wünsche sind oben angekommen. Alle! Das hat seit hundert Jahren keiner geschafft.', 'Manchmal träumt der Brunnen noch von den alten Seufzern. Willst du hineinschauen?'] };
}

/** One text for every wish, in the order they are found. */
export const WISHES = [
  'Ich wünsche mir, dass Oma wieder lacht.', 'Bitte lass Schnee fallen. Wenigstens in unserem Garten.', 'Ich möchte einmal mutig genug sein, sie zu fragen.', 'Einen Hund. Oder eine Katze. Oder eine Schnecke, eine Schnecke ginge auch.',
  'Ich wünsche mir, dass Papa früher heimkommt.', 'Dass mein Zahn endlich wackelt. Alle anderen haben schon einen.', 'Mein Brot soll einmal so gut werden wie das von Mama.', 'Dass der Streit mit Jule aufhört. Ich weiß gar nicht mehr, worum es ging.',
  'Ich wünsche mir ein Baumhaus mit Aufzug.', 'Noch einmal das Lied hören, das sie immer gesummt hat.', 'Dass ich morgen im Schwimmbad vom Dreier springe.', 'Einen Freund, der auch gern Steine sammelt.',
  'Dass meine Tomaten rot werden, bevor der Sommer vorbei ist.', 'Ich will nicht mehr der Kleinste sein. Der Zweitkleinste reicht.', 'Dass der Teddy wieder auftaucht. Er hat bestimmt Angst.', 'Einmal ausschlafen. Nur ein einziges Mal.',
  'Dass jemand merkt, dass ich heute Geburtstag habe.', 'Ich wünsche mir, dass das neue Kind neben mir sitzt.', 'Dass die Nachtigall wiederkommt.', 'Ein Boot aus Papier, das nicht untergeht.',
  'Dass Opa sich an mich erinnert. Und wenn nicht, dass er mich trotzdem mag.', 'Ich möchte wissen, was hinter den Sternen ist.', 'Dass alle, die hier etwas hineinwerfen, es auch bekommen.', 'Eigentlich habe ich alles. Ich wollte nur das Platschen hören.',
];
export const GIFTS: { at: number; what: 'slot' | 'tad' | 'pepper' | 'heart' | 'crown'; text: string }[] = [
  { at: 4, what: 'slot', text: 'Platz für eine zweite Kaulquappe' }, { at: 8, what: 'tad', text: 'Polli schwimmt jetzt mit dir' }, { at: 12, what: 'slot', text: 'Platz für eine dritte Kaulquappe' },
  { at: 16, what: 'pepper', text: 'Ein Pfefferkorn: Deine Zunge trifft härter' }, { at: 20, what: 'heart', text: 'Ein Herzblatt' }, { at: 24, what: 'crown', text: 'Die Wunschkrone. Steht dir ausgezeichnet!' },
];
export const SHOP: { id: string; price: number; name: string; text: string; icon: string }[] = [
  { id: 'schnueffel', price: 90, name: 'Schnüffel', text: 'Kaulquappe. Zeigt Verstecktes auf der Karte.', icon: 'schnueffel' },
  { id: 'flitz', price: 140, name: 'Flitz', text: 'Kaulquappe. Macht dich schneller.', icon: 'flitz' },
  { id: 'heart', price: 200, name: 'Herzblatt', text: 'Ein Herz mehr, für immer.', icon: 'herz' },
  { id: 'pepper', price: 320, name: 'Pfefferkorn', text: 'Deine Zunge trifft härter, für immer.', icon: 'pfeffer' },
];
export const NAMES: Record<string, string> = { gustav: 'Großmolch Gustav', baum: 'Der Wunschbaum', 'krämer': 'Frau Krämerschneck', teich: 'Kaulquappenteich', ringel: 'Ringel', fledi: 'Fledi', quacki: 'Mama Quacki', schraub: 'Schraub', luzi: 'Luzi' };
export const ZONES = { grund: 'Groschengrund', wurzel: 'Wurzelgarten', klunker: 'Klunkerhöhle', bad: 'Badehaus', pumpe: 'Pumpwerk', tiefe: 'Glimmtiefe', himmel: 'Himmelsrand' } as const;

/** What Ulla thinks of the big lost things in the background. */
export const LOST: Record<Lost, string> = {
  uhr: 'Eine Taschenuhr. Sie ging immer nach, deshalb kam hier unten jeder pünktlich zu spät.',
  schluessel: 'Ein Haustürschlüssel. Oben steht bestimmt noch jemand vor der Tür.',
  stiefel: 'Ein linker Stiefel. Zwei Pilze wohnen darin zur Untermiete.',
  kanne: 'Eine Teekanne. Wenn man das Ohr anlegt, gluckst sie noch.',
  giesskanne: 'Eine Gießkanne, in der jetzt Blumen wachsen. Praktisch.',
  schirm: 'Ein Regenschirm. In einen Brunnen gefallen. Der Ärmste.',
  ring: 'Ein Verlobungsring! Sie hat trotzdem Ja gesagt, erzählt man sich.',
  murmeln: 'Murmeln. Die Blaue heißt Berta, das steht mit Kreide drauf.',
  zahnputzbecher: 'Zwei Zahnbürsten in einem Becher. Sie halten immer noch zusammen.',
  schiffchen: 'Ein Segelboot. Auf dem Bug steht: „Nur mal kurz ausprobieren“.',
  grammophon: 'Ein Grammophon. Nachts spielt es ganz leise Froschkonzerte.',
  wecker: 'Ein Wecker. Jemand hat ihn hineingeworfen. Mit Absicht.',
  teddy: 'Ein Teddy. Er wartet schon so lange, dass er das Warten gern mag.',
  laterne: 'Eine alte Laterne. Das Moos darin leuchtet jetzt für sie.',
  drachen: 'Ein Papierdrachen. Er war schon fast oben, dann riss die Schnur.',
};
