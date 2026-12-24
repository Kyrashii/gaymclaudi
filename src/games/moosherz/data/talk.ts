import type { Gift } from '../sim/area';
import { EVENING, MORNING, dark } from '../sim/day';
import { BOOK, GLOW_ALL, HEARTS_FULL, MOOS_ALL, POST, bookFull, flag, type State } from '../sim/state';

/** One conversation. Lines belong to `who` unless they name another speaker. */
export interface Scene {
  who: string;
  say: (string | [who: string, text: string])[];
  /** Runs when the last line is read. */
  then?: (s: State) => void;
  give?: Gift;
  /** Choices after the last line. */
  ask?: { label: string; scene: Scene | null; cost?: number }[];
  shop?: boolean;
  /** Opens the list of dreams. */
  dream?: boolean;
  /** Sleeps until this time of day. */
  sleep?: number;
  /** The lantern feast begins. */
  feast?: boolean;
  /** Fills all hearts. */
  tea?: boolean;
}

export const NAMES: Record<string, string> = {
  oma: 'Oma Hasel', stups: 'Stups', igelin: 'Frau Stachelbeer', meister: 'Meister Borstel', buddel: 'Buddel', uhu: 'Professor Uhlenspiegel', frosch: 'Quentin', moosmutter: 'Moosmutter', biene: 'Summ', schneck: 'Fräulein Schneck', linde: 'Die Alte Linde', dornling: 'Dornling', dornkind: 'Dornling', gans: 'Plustra', gossel: 'Flaum', schild: 'Auf dem Schild',
};

const has = (s: State, n: string) => flag(s, n) > 0;
const set = (n: string) => (s: State) => { s.flags[n] = 1; };
const PRIZES: { at: number; flag: string; scene: Scene }[] = [
  { at: 6, flag: 'moos6', scene: { who: 'moosmutter', say: ['Sechs sind wieder da! Und alle haben kalte Füße.', 'Hier, ein Moosglöckchen. Es klingelt, wenn sich noch eins in deiner Nähe versteckt.'], give: 'pin:glocke' } },
  { at: 12, flag: 'moos12', scene: { who: 'moosmutter', say: ['Zwölf! Jetzt klingt der Wald schon fast wieder wie früher.', 'Das hier hat einer von ihnen den ganzen Weg getragen. Für dich.'], give: 'herzblatt' } },
  { at: 18, flag: 'moos18', scene: { who: 'moosmutter', say: ['Achtzehn. Sie haben heute Nacht an deinem Ahornflügler geknabbert.', 'Schau nicht so. Er fliegt jetzt weiter und zwickt sogar ein bisschen.'], then: (s) => { s.wing = 1; } } },
  { at: MOOS_ALL, flag: 'moos26', scene: { who: 'moosmutter', say: ['Alle. Wirklich alle. Ich hab dreimal gezählt.', 'Von heute an trägst du ein Stück Wald in dir. Wenn du dich ausruhst, wachsen deine Herzen von selbst nach.'], then: set('waldkind') } },
];
export const prize = (s: State) => PRIZES.find((p) => s.moos >= p.at && !has(s, p.flag));

const LETTERS: Record<string, string[]> = {
  meister: ['Post? Für mich?', '„Sehr geehrter Herr Borstel, Ihre Bestellung (1 Suppenlöffel) ist da.“ … Ich hatte ein Schwert bestellt.'],
  buddel: ['Ein Brief! Von meiner Tante aus dem Untergrund.', '„Lieber Buddel, hörst du mich? Du hörst ja nie. Deine Tante.“ Hm? Was steht da?'],
  frosch: ['Quak! Ein Liebesbrief? Nein. Eine Hutrechnung. Von vor sechs Jahren.', 'Ich habe das nie bekommen. Du hast mich nie gesehen.'],
  uhu: ['Ah, der Sternkatalog. Auf Seite eins ist bereits ein Fehler. Wunderbar!', 'Damit bin ich bis zum Frühling beschäftigt.'],
};
/** A letter for `who` is in the bag. */
const letter = (who: string, s: State) => has(s, 'post') && who in POST && !has(s, `post:${who}`);
const postDone = (s: State) => has(s, 'post') && !has(s, 'postfertig') && Object.keys(POST).every((w) => has(s, `post:${w}`));

/** Has someone something new to say that matters? Shows as a mark over their head. */
export function news(who: string, s: State): boolean {
  if (letter(who, s)) return true;
  switch (who) {
    case 'schneck': return (has(s, 'boss:d1') && !has(s, 'post')) || postDone(s);
    case 'oma': return !s.items.nadel;
    case 'buddel': return !s.items.nuss;
    case 'stups': return !has(s, 'stups') || (has(s, 'kreisel') && !has(s, 'kreiselzurueck'));
    case 'frosch': return !has(s, 'frosch') || (has(s, 'hut') && !has(s, 'hutzurueck'));
    case 'moosmutter': return !has(s, 'moosmutter') || !!prize(s);
    case 'meister': return (has(s, 'boss:d1') && !s.spin) || (has(s, 'boss:d2') && s.needle < 2 && s.coins >= 80) || (has(s, 'boss:d3') && s.needle === 2 && s.coins >= 150);
    case 'dornkind': return !has(s, 'ranke') || (has(s, 'boss:d5') && !has(s, 'regendank'));
    case 'gossel': return !has(s, 'gossel');
    case 'igelin': return !has(s, 'lichter') || (s.glow >= GLOW_ALL / 2 && !has(s, 'licht6')) || (s.glow >= GLOW_ALL && !has(s, 'lichterfest'));
    case 'uhu': return !has(s, 'uhu') || (bookFull(s) && !has(s, 'haken')) || (has(s, 'boss:d1') && !has(s, 'traumzeit'));
    default: return false;
  }
}

export const INTRO: Scene = {
  who: 'linde',
  say: [
    'Hier stehe ich seit tausend Sommern. In mir schlägt das Moosherz, und solange es schlägt, blüht das Tal.',
    'Gestern Nacht hat es jemand gestohlen.',
    'Seitdem wachsen Dornen. Drei alte Schläfer sind aufgewacht, und jeder trägt einen Splitter meines Herzens.',
    'Ich kann hier nicht weg. Ich bin ein Baum.',
    'Aber unten im Dorf, da schläft eine Haselmaus …',
  ],
};
export const WAKE: Scene = { who: 'oma', say: ['Mirle! Raus aus den Federn. Draußen ist alles grau und die Büsche haben Dornen.', 'Komm her, ich hab was für dich.'] };

/** What the heart splinter says after each boss. */
export const AFTER: Record<string, Scene> = {
  d1: { who: 'linde', say: ['Mirle? So heißt du doch. Ich spüre den ersten Splitter.', 'Der Flüsterwald und die Hügel bekommen wieder Farbe. Sieh selbst.', 'Der Maulwurf im Südwesten sprengt gern Löcher. Der bringt dich über die Felsen im Osten.'] },
  d2: { who: 'linde', say: ['Der zweite Splitter. Ich höre den See wieder plätschern.', 'Weißt du, wer mein Herz genommen hat? Ein ganz junger Dornbusch. Er stand immer in meinem Schatten.', 'Mit deiner Ranke kommst du über die Schlucht im Norden.'] },
  d5: { who: 'linde', say: ['Da kommt er. Hörst du? Plitsch. Platsch. Regen!', 'Der kleine Dornling tanzt gerade in einer Pfütze. Und hinter dir läuft etwas Gelbes her.', 'Jetzt ist das Tal wirklich wieder ganz.'] },
  d3: { who: 'linde', say: ['Der dritte. Mir ist zum ersten Mal wieder warm.', 'Der Dornenbusch sitzt unter meinen Wurzeln und lässt keinen herein. Er heißt Dornling.', 'Verbrenn die Hecke, aber sei gut zu ihm. Er ist noch klein.'] },
};
export const GANS_END: Scene = {
  who: 'gans',
  say: ['Halt! Stopp! Nicht so laut! Es schläft doch!', 'Ich weiß, ich weiß. Man nimmt nicht einfach alle Wolken mit. Aber hier oben zieht es, und das Ei war so kalt …', 'Knacks.', ['gossel', 'Piep.'], 'Oh.', ['gossel', 'Piep? Mama?'], 'Es schaut dich an, Mausekind. Ich glaube, da hast du jetzt was am Hals.', 'Nimm die Wolken ruhig wieder mit. Wir brauchen sie nicht mehr. Uns ist warm.'],
};
export const FEAST: Scene = {
  who: 'igelin',
  say: ['So. Alle da? Alle Laternen auf? Dann …', ['stups', 'JETZT!'], ['oma', 'Ach, wie schön. Wie damals, als ich noch getanzt habe. Also gestern.'], ['buddel', 'WAS LEUCHTET DA SO? Ach, der Himmel. Hübsch.'], ['uhu', 'Dreiundzwanzig, vierundzwanzig … ich zähle auch diese Sterne. Aus Prinzip.'], 'Drei von ihnen wollen nicht wieder weg, Mirle. Sie mögen dich. Pass gut auf sie auf.'],
};
export const DORNLING_END: Scene = {
  who: 'dornling',
  say: ['Hör auf. Hör bitte auf.', 'Ich wollte nur auch mal warm sein. Unter der Linde ist immer Schatten. Immer!', 'Mit dem Herz ging es kurz. Dann sind alle weggelaufen.', ['oma', 'Kind, da drüben auf der Wiese ist der schönste Sonnenplatz im ganzen Tal. Du hättest bloß fragen müssen.'], 'Oma Hasel? Wie sind Sie denn hier reingekommen?', ['oma', 'Ich bin alt, nicht langsam.'], 'Hier. Das Herz. Es … es tut mir leid.'],
};
export const ENDING: Scene = {
  who: 'linde',
  say: ['Da ist es wieder. Bumm. Bumm. Hörst du?', 'Danke, Mirle. Für das Herz, und für den kleinen Kerl da drüben in der Sonne.', 'Das Tal gehört heute Abend euch. Es gibt Haselnusskuchen.'],
};

export function talk(who: string, s: State): Scene {
  const n = ['d1', 'd2', 'd3', 'd4'].filter((d) => has(s, `boss:${d}`)).length;
  if (letter(who, s)) return { who, say: LETTERS[who], then: set(`post:${who}`) };
  switch (who) {
    case 'oma':
      if (!s.items.nadel) return { who, say: ['Da ist ja mein Schlafmützchen. Jemand hat der Alten Linde das Herz gestohlen. Einfach so, über Nacht!', 'Ich würde ja selber gehen. Aber mein Knie, und der Kuchen ist im Ofen.', 'Nimm meine Grasnadel. Damit hab ich früher Wölfe vertrieben. Na gut, einen. Er war sehr klein.'], give: 'nadel' };
      return { who, tea: true, ask: [{ label: 'Danke, Oma!', scene: null }, dark(s.tod) > 0.5 ? { label: 'Bis zum Morgen schlafen', scene: { who, sleep: MORNING, say: ['Zudecken, Ohren rein, Augen zu.'] } } : { label: 'Bis zum Abend schlafen', scene: { who, sleep: EVENING, say: ['Ein Nickerchen? Ich wecke dich, wenn die Laternen angehen.'] } }], say: [n === 0 ? 'Der erste Schläfer steckt im Flüsterwald, ganz im Westen. Geh aus dem Dorf nach Norden und dann links.' : n === 1 ? 'Der Buddel am Fluss drüben, der hat Knallnüsse. Die Brücke liegt unten, aber die Glocke am anderen Ufer hört auf deinen Flügler.' : n === 2 ? 'Nach Norden willst du? Dann zieh dir was Warmes an. Und iss vorher was.' : n === 3 ? 'Dornling heißt er also. Klingt nach einem Kind, das mal in den Arm muss.' : 'Schau dir das Tal an! Kuchen ist noch da. Kuchen ist immer da.', 'Setz dich. Ein Tee, und die Welt sieht anders aus.'] };
    case 'stups':
      if (has(s, 'kreiselzurueck')) return { who, say: ['Der dreht sich ganz lang! Willst du sehen? Und … da. Und … noch mal. Und …', 'Hast du die Startpfosten gesehen? Fünf Stück gibt es im Tal. Ich bin beim Dorflauf schon mal Dritter geworden! Von drei.'] };
      if (has(s, 'kreisel')) return { who, say: ['Mein Kreisel! MEIN KREISEL!', 'Du kriegst mein Geheimnis dafür. Das hab ich unterm Kopfkissen gefunden.'], give: 'herzblatt', then: set('kreiselzurueck') };
      return { who, say: ['Ich war im Flüsterwald in der Pilzhöhle. Ganz allein! Fast.', 'Dann kam was mit Stacheln und ich bin gerannt. Mein Kreisel ist noch da drin.'], then: set('stups') };
    case 'igelin':
      if (!has(s, 'lichter')) return { who, then: set('lichter'), say: ['Stups! Finger aus dem Mund! Oh, hallo Mirle.', 'Morgen wäre eigentlich Laternenfest. Aber die Glühwürmchen sind vor den Dornen geflohen, und ohne sie bleiben die Laternen dunkel.', 'Sie verstecken sich überall im Tal. Nachts siehst du sie leuchten. Fang sie einfach mit den Pfoten, hier, nimm das Glas mit!', 'Ist es noch hell? Deine Oma lässt dich bestimmt bis zum Abend schlafen.'] };
      if (s.glow >= GLOW_ALL && !has(s, 'lichterfest')) return { who, feast: true, say: ['Zwölf! Schau, wie das Glas leuchtet!', 'Stups, hol alle zusammen. ALLE. Heute Abend ist Laternenfest!'] };
      if (s.glow >= GLOW_ALL / 2 && !has(s, 'licht6')) return { who, then: set('licht6'), give: 'taler:40', say: ['Schon die Hälfte! Stups liest jetzt unter der Decke, bis das Glas umfällt.', 'Das hier lag in der Laternenkiste. Nimm nur.'] };
      if (!has(s, 'lichterfest') && Math.floor(s.seconds / 20) % 2) return { who, say: [`${s.glow} von ${GLOW_ALL} Glühwürmchen. Sie mögen Wasser, Waldränder und Orte, an denen sonst keiner ist.`] };
      return { who, say: n < 4 ? ['Stups! Finger aus dem Mund! Oh, hallo Mirle.', s.moos < 4 ? 'Hast du auch gesehen, dass manche Büsche wackeln? Hau mal drauf. Da sitzen Moosmännchen drin.' : 'In meinem Kohlbeet raschelt es übrigens auch. Bitte lass den Kohl ganz.'] : ['Stups spielt jetzt jeden Tag mit dem kleinen Dornling. Ich hab die Pflaster gleich im Zwölferpack gekauft.'] };
    case 'meister':
      if (has(s, 'boss:d1') && !s.spin) return { who, say: ['Du hast Knurz ins Bett gebracht? Mit DER Haltung?', 'Schau genau hin: Halte den Nadelknopf gedrückt, bis es blitzt. Dann loslassen.', 'Das ist der Wirbel. Trifft alles rundherum und doppelt so fest.'], then: (x) => { x.spin = true; } };
      if (has(s, 'boss:d2') && s.needle === 1) return { who, say: ['Deine Nadel ist stumpf wie ein Löffel. Für 80 Taler schleife ich sie. Dann piekst sie doppelt.'], ask: [{ label: 'Schleifen', cost: 80, scene: { who, say: ['Funken, Funken, Funken … fertig. Nicht an den Finger halten.'], then: (x) => { x.needle = 2; } } }, { label: 'Später', scene: null }] };
      if (has(s, 'boss:d3') && s.needle === 2) return { who, say: ['Eins kann ich noch: Sternenstahl. Für 150 Taler wird das die beste Nadel, die je ein Igel geschliffen hat.'], ask: [{ label: 'Machen', cost: 150, scene: { who, say: ['Ich hab beim Polieren geweint. Vor Stolz. Und wegen der Späne.'], then: (x) => { x.needle = 3; } } }, { label: 'Später', scene: null }] };
      return { who, say: !s.items.nadel ? ['Ohne Nadel kein Unterricht. Frag deine Oma.'] : !s.spin ? ['Fuß vor, Nadel hoch. Fliegt was auf dich zu? Schlag es zurück!', 'Besiege einen der drei Schläfer, dann zeig ich dir den Wirbel.'] : s.needle >= 3 ? ['Ich kann dir nichts mehr beibringen. Möchtest du vielleicht eine Suppe?'] : ['Halten, blitzen, loslassen. Und den Rücken gerade.', s.needle < 2 ? 'Komm wieder, wenn der zweite Schläfer schläft. Dann schleife ich deine Nadel.' : 'Für Sternenstahl ist es noch zu früh. Erst der dritte Schläfer.'] };
    case 'buddel':
      if (!s.items.nuss) return { who, say: ['WAS? Ach, Besuch! Moment, ich hab noch Watte in den Ohren.', 'Felsen im Weg? Kenn ich. Hinlegen, weglaufen, Ohren zu. BUMM!', 'Hier, ein Knallnusskern. Der wächst immer wieder nach. Bitte nicht drinnen benutzen. Ich mach das auch nie. Fast nie.'], give: 'nuss' };
      return { who, say: [n < 2 ? 'Im Osten hinter der Lindenwiese liegt ein Felsrutsch auf der Straße. Eine Nuss, und du stehst am Spiegelsee.' : 'Risse in der Wand? Einsamer Felsen auf der Wiese? Immer erst sprengen, dann fragen.', 'Meine Löcher hast du ja gesehen. Kennst du zwei davon, kannst du hindurchrutschen.'] };
    case 'uhu': {
      if (bookFull(s) && !has(s, 'haken')) return { who, say: ['Alle neun Arten! In EINEM Buch! Darf ich es kurz halten? Nur kurz. … Danke.', 'Für eine Forscherin von Rang: ein weiterer Haken für deinen Umhang. Jetzt passt noch ein Anstecker dran.'], then: set('haken') };
      const left = (HEARTS_FULL - s.max) / 2, chat: Scene = { who, say: has(s, 'ende') ? ['Ein neuer Stern ist aufgegangen, genau über der Linde. Ich habe ihn Mirle genannt. Der Papierkram war enorm.', left > 0 ? `Mein Fernrohr zeigt noch Platz für ${left} ${left === 1 ? 'Herz' : 'Herzen'} in dir. Such weiter.` : 'Und alle deine Herzen leuchten. Vollständig! Ich mag vollständig.'] : ['Leise bitte, ich zähle Sterne. Siebentausendund … ach.', 'Weißt du, warum der Dornbusch das Herz wollte? Von hier oben sieht man es: Auf seinen Fleck unter der Linde fällt das ganze Jahr keine Sonne.', `Vier Herzblätter ergeben ein Herz. In dir ist noch Platz für ${left}. Ein Blatt liegt im Eis auf dem zugefrorenen Teich im Westen.`], then: set('uhu') };
      if (!has(s, 'uhu')) return { ...chat, say: ['Ah, Besuch! Schreib doch mit, was dir unterwegs begegnet. Ein Käferbuch! Es fehlt der Wissenschaft.', ...chat.say] };
      if (!has(s, 'boss:d1')) return { ...chat, say: [`Wie geht es dem Käferbuch? ${BOOK.filter((k) => has(s, `foe:${k}`)).length} von ${BOOK.length} Arten. Forschung braucht Geduld.`, ...chat.say] };
      return { who, say: has(s, 'traumzeit') ? ['Noch ein Schläfchen unter dem Fernrohr?'] : ['Wusstest du, dass mein Fernrohr auch nach innen schaut? Leg dich darunter und du träumst von deinen Kämpfen.', 'Es tut nicht weh. Höchstens ein bisschen im Stolz. Und wer gewinnt, wacht mit etwas in der Pfote auf.'], then: set('traumzeit'), ask: [{ label: 'Träumen', scene: { who, dream: true, say: ['Augen zu. Nicht blinzeln.'] } }, { label: 'Plaudern', scene: chat }] };
    }
    case 'frosch':
      if (has(s, 'hutzurueck')) return { who, say: ['Ein Herr ohne Hut ist ein Frosch. Ein Frosch MIT Hut ist Quentin.'] };
      if (has(s, 'hut')) return { who, say: ['Mein Hut! Er riecht noch nach mir. Himmlisch.', 'Nimm dies. Ich saß jahrelang drauf und hielt es für ein Seerosenblatt.'], give: 'herzblatt', then: set('hutzurueck') };
      return { who, say: ['Quak. Verzeihung. Quentin mein Name. Sonst trage ich Hut.', 'Der Wind hat ihn auf die Insel im Nordosten geweht. Und ich bin leider ein Frosch, der nicht schwimmen kann. Bitte sag es niemandem.', 'Auf der Insel steht ein Pfosten. Falls du mal was zum Dranziehen hast.'], then: set('frosch') };
    case 'moosmutter': {
      const p = prize(s);
      if (p) return { ...p.scene, then: (x) => { x.flags[p.flag] = 1; x.flags.moosmutter = 1; p.scene.then?.(x); } };
      const next = PRIZES.find((q) => s.moos < q.at);
      if (!has(s, 'moosmutter')) return { who, say: ['Psst. Ich zähle meine Kinder. Es sind sechsundzwanzig. Hier sind: null.', 'Als das Herz verschwand, sind sie losgerannt und haben sich versteckt. In Büschen, unter Steinen, in Krügen.', 'Wackelt irgendwo etwas ohne Wind, dann sitzt da eins. Schick sie bitte heim.'], then: set('moosmutter') };
      return { who, say: [next ? `${s.moos} von ${MOOS_ALL} sind zu Hause. Bei ${next.at} hab ich etwas für dich.` : 'Alle zu Hause. Alle satt. Alle laut.'] };
    }
    case 'biene': return { who, say: ['Bzz! Frischer Honig, 25 Taler! Kippst du um, hilft er dir von selbst wieder auf.', s.honey >= 3 ? 'Oh, du hast schon drei Gläser. Mehr kannst du nicht tragen, sonst klebst du.' : ''].filter(Boolean), ask: s.honey >= 3 ? undefined : [{ label: 'Ein Glas', cost: 25, scene: { who, say: ['Bzz! Gern geschehen!'], give: 'honig' } }, { label: 'Nein danke', scene: null }] };
    case 'schneck':
      if (postDone(s)) return { who, say: ['Alle … Briefe … schon … da? Ich … hatte … mit … nächstem … Jahr … gerechnet.', 'Diese … Feder … war … mir … immer … zu … schnell.'], give: 'pin:feder', then: set('postfertig') };
      if (has(s, 'boss:d1') && !has(s, 'post')) return { who, say: ['Ich … bin … auch … die … Post. Vier … Briefe … liegen … hier … seit … dem … Frühling.', 'Du … hast … so … flinke … Füße …'], ask: [{ label: 'Ich trage sie aus', scene: { who, say: ['Für … Borstel, … Buddel, … Quentin … und … den … Professor. Danke!'], then: set('post') } }, { label: 'Nur einkaufen', scene: { who, shop: true, say: ['Sehr … wohl.'] } }] };
      return { who, shop: true, say: [has(s, 'schneck') ? 'Schön … dass … du … wieder … da … bist.' : 'Willkommen … im … schnellsten … Laden … im … Tal.'], then: set('schneck') };
    case 'gossel': return { who, then: set('gossel'), say: ['Piep!', 'Das Gänseküken Flaum ist dir bis ins Dorf nachgelaufen. Mama Plustra schaut jeden Abend vorbei.', 'Piep piep piep!', 'Es will mit. Ab jetzt watschelt Flaum dir im ganzen Tal hinterher.'] };
    case 'dornkind':
      if (has(s, 'boss:d5')) return { who, then: set('regendank'), say: has(s, 'regendank') ? ['Heute war ich dreimal nass. Dreimal!'] : ['ES REGNET! Schau, meine Blüte steht wieder!', 'Oma Hasel sagt, ich darf in jede Pfütze springen, die ich finde. Ich hab schon elf gefunden.'] };
      if (has(s, 'dornkind') && has(s, 'ranke')) return { who, say: ['Oben an der Ranke wird es windig. Halt dich fest!', 'Wenn eine Wolke unter dir bröselt, dann lauf. Ich hab es von hier unten gesehen.'] };
      return { who, then: (x) => { x.flags.dornkind = 1; x.flags.ranke = 1; }, say: [has(s, 'dornkind') ? 'Mirle! Ich hab eine Blüte. Eine! Ich! Aber sie lässt den Kopf hängen.' : 'Hallo. Ich steh jetzt hier. In der Sonne. Danke, dass du nicht weggelaufen bist. Aber schau, meine Blüte lässt den Kopf hängen.', 'Es regnet nicht mehr. Alle Wolken sind da oben hingeflogen, zu einem riesigen Nest. Und keine kommt zurück.', 'Ich kann nicht weg, ich bin angewachsen. Aber ich kann was anderes. Pass auf. Hnnnnng …'] };
  }
  return { who, say: ['…'] };
}

export interface Good { id: string; icon: 'honig' | 'herzblatt' | 'moos' | 'pin:klee'; name: string; text: string; cost: number; gift?: Gift; sold: (s: State) => string | null; buy?: (s: State) => void }
export const GOODS: Good[] = [
  { id: 'honig', icon: 'honig', name: 'Glas Honig', text: 'Hilft dir auf, wenn du umkippst.', cost: 25, gift: 'honig', sold: (s) => (s.honey >= 3 ? 'Tasche voll' : null) },
  { id: 'blatt', icon: 'herzblatt', name: 'Herzblatt', text: 'Vier davon sind ein Herz. Nur eins da.', cost: 90, gift: 'herzblatt', sold: (s) => (flag(s, 'ladenblatt') ? 'Verkauft' : null), buy: set('ladenblatt') },
  { id: 'klee', icon: 'pin:klee', name: 'Glücksklee', text: 'Ein Anstecker. Büsche und Gegner lassen mehr fallen.', cost: 70, gift: 'pin:klee', sold: (s) => (flag(s, 'pin:klee') ? 'Gekauft' : null) },
  { id: 'lupe', icon: 'moos', name: 'Moosbrille', text: 'Zeigt versteckte Moosmännchen auf der Karte.', cost: 60, sold: (s) => (flag(s, 'moosbrille') ? 'Gekauft' : null), buy: set('moosbrille') },
];
