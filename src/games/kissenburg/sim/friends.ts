import { pairOf } from './battle';
import { HERO_ORDER, type HeroId } from './data';
import type { Line } from './maps';

/** Points for one, two and three hearts. */
export const HEARTS = [8, 26, 54];
export const heartsFor = (points = 0) => HEARTS.filter((n) => points >= n).length;

/** Every pair has one small talk, told at the first heart. */
const SCENES: Record<string, [string, Line[]]> = {
  'lotte+oskar': ['Die vierte Naht', [['lotte', 'Halt still. Die Naht am Ohr geht schon wieder auf.'], ['oskar', 'Die ist noch von Emmas Oma.'], ['lotte', 'Eben. Darum nähe ich drumherum und nicht darüber.'], ['oskar', 'Danke, Lotte.']]],
  'oskar+rums': ['Wer ist stärker?', [['rums', 'Oskar? Wer würde gewinnen, du oder ich?'], ['oskar', 'Du.'], ['rums', 'Echt?'], ['oskar', 'Nein. Aber schau, wie du dich freust.']]],
  'bolle+oskar': ['Umarmung, Versuch 12', [['bolle', 'Umarmung Nummer 11 war zu fest. Beule: 4 Millimeter.'], ['oskar', 'Soll ich lieber aufhören?'], ['bolle', 'Negativ. Bitte Nummer 12 starten.']]],
  'luna+oskar': ['Die erste Nacht', [['luna', 'Weißt du noch, meine erste Nacht hier? Ich habe geflackert vor Aufregung.'], ['oskar', 'Ich bin wach geblieben, bis du ruhig gebrannt hast.'], ['luna', 'Du hast geschnarcht.'], ['oskar', 'Im Wachen. Bären können das.']]],
  'oskar+quietsch': ['Landgang', [['quietsch', 'Du warst nie in der Badewanne, Oskar? Kein einziges Mal?'], ['oskar', 'Ich war einmal in der Waschmaschine.'], ['quietsch', 'Alle Achtung. So weit draußen war ich nie.']]],
  'kiri+oskar': ['Gewicht der Welt', [['kiri', 'Ich wiege vier Gramm. Beim Fenster habe ich immer Angst.'], ['oskar', 'Dann setz dich auf meinen Kopf. Ich wiege genug für zwei.'], ['kiri', 'Das geht auf. Genau.']]],
  'hotte+oskar': ['Alte Herren', [['hotte', 'Zwanzig Jahre im Zimmer. Und du?'], ['oskar', 'Einunddreißig. Ich gehörte schon Emmas Mutter.'], ['hotte', 'Dann saß sie auch auf mir! Sie hat immer Hüa gerufen.'], ['oskar', 'Und ich saß hinter ihr und hielt mich fest.']]],
  'oskar+schnuffel': ['Der leere Platz', [['schnuffel', 'Lotte sagt, du hast die ganze Nacht nicht gesessen.'], ['oskar', 'Dein Platz war kalt.'], ['schnuffel', 'Jetzt ist er warm. Rück mal ein Stück.']]],
  'lotte+rums': ['Zähne aus Filz', [['rums', 'Kannst du mir spitzere Zähne nähen? Aus Metall?'], ['lotte', 'Dann beißt du beim Kuscheln Löcher in Emma.'], ['rums', 'Oh. Dann vielleicht aus extra gefährlichem Filz?'], ['lotte', 'Das kriegen wir hin.']]],
  'bolle+lotte': ['Knopf Nummer eins', [['lotte', 'Dir fehlt eine Schraube, Bolle. Wörtlich. Hier, ein Knopf passt auch.'], ['bolle', 'Ein roter Knopf. Funktion?'], ['lotte', 'Keine. Er ist nur schön.'], ['bolle', 'Funktion erkannt.']]],
  'lotte+luna': ['Licht zum Nähen', [['lotte', 'Ein bisschen höher bitte. Da sehe ich den Stich besser.'], ['luna', 'Du bist die Einzige, die mich nachts um Licht bittet und dann mit mir redet.'], ['lotte', 'Dann rede ich lauter. Hier drüben schlafen alle wie Steine.']]],
  'lotte+quietsch': ['Eine Mütze für den Kapitän', [['quietsch', 'Werte Lotte, meine Mütze hat Wellengang.'], ['lotte', 'Sie ist auf dem Kopf festgeklebt, Käpt’n. Schief.'], ['quietsch', 'Schief? Das ist Absicht. Glaube ich. Seit heute.']]],
  'kiri+lotte': ['Falten und Nähte', [['kiri', 'Ein Riss am Flügel. Papier kann man nicht nähen.'], ['lotte', 'Aber kleben, mit einem Stern drauf. Den sieht jeder.'], ['kiri', 'Ein Kranich plus ein Stern. Das Ergebnis gefällt mir.']]],
  'hotte+lotte': ['Zopf', [['lotte', 'Deine Mähne ist ein Vogelnest. Setz dich.'], ['hotte', 'Pferde setzen sich nicht.'], ['lotte', 'Dieses schon. Drei Zöpfe oder vier?'], ['hotte', 'Vier. Aber sag es keinem.']]],
  'lotte+schnuffel': ['Ausgeschimpft', [['lotte', 'Einfach verschwinden! Weißt du, was ich mir für Sorgen gemacht habe?'], ['schnuffel', 'Ich wurde eingesaugt, Lotte.'], ['lotte', 'Das nächste Mal lässt du dich vorher bei mir einsaugen. Ich meine … ach, komm her.']]],
  'bolle+rums': ['Kekslogik', [['rums', 'Wenn ich zwei Kekse habe und dir einen gebe, was habe ich dann?'], ['bolle', 'Einen Keks.'], ['rums', 'Falsch. Einen Freund. Lotte hat mir das beigebracht. Aber den Keks hätte ich trotzdem gern zurück.']]],
  'luna+rums': ['Gar nicht dunkel', [['rums', 'Ich frage für einen Freund: Kannst du heute etwas näher bei mir leuchten?'], ['luna', 'Bei deinem Freund?'], ['rums', 'Der steht immer genau da, wo ich stehe.'], ['luna', 'Dann leuchte ich für euch beide.']]],
  'quietsch+rums': ['Seeungeheuer', [['quietsch', 'In der Wanne gab es Geschichten von einem Seeungeheuer. Grün, mit Zähnen.'], ['rums', 'Das war ich! Emma hat mich mal mit reingenommen!'], ['quietsch', 'Dann habe ich drei Jahre lang vor dir Angst gehabt. Angenehm, Quietsch.']]],
  'kiri+rums': ['Flugstunde', [['rums', 'Bring mir Fliegen bei.'], ['kiri', 'Flügelfläche: sehr klein. Mut: sehr groß. Ergebnis: Hopser.'], ['rums', 'Also fast Fliegen!'], ['kiri', 'Fast. Ich runde auf.']]],
  'hotte+rums': ['Wettrennen', [['hotte', 'Bis zum Teppichrand. Wer verliert, bürstet den anderen.'], ['rums', 'Ich hab gar kein Fell zum Bürsten!'], ['hotte', 'Dann solltest du besser verlieren.'], ['rums', 'Moment. Wie herum war das?']]],
  'rums+schnuffel': ['Heldengeschichte', [['rums', 'Und dann hab ich den Staubsauger ganz allein besiegt!'], ['schnuffel', 'Ich war dabei, Rums. Ich saß in seinem Beutel.'], ['rums', 'Dann hast du ja gehört, wie laut ich war.'], ['schnuffel', 'Ja. Da wusste ich, dass alles gut wird.']]],
  'bolle+luna': ['Watt', [['bolle', 'Du verbrauchst vier Watt. Ich speichere jede Nacht zwei für dich auf.'], ['luna', 'Aber dann bist du morgens müde.'], ['bolle', 'Korrekt. Müde und zufrieden. Der zweite Wert ist höher.']]],
  'bolle+quietsch': ['Nichtschwimmer', [['quietsch', 'Nur einen Zeh ins Wasser, Bolle. Ich halte dich.'], ['bolle', 'Rostgefahr: 80 Prozent. Vertrauen in Quietsch: 81 Prozent.'], ['quietsch', 'Und?'], ['bolle', 'Zeh ist im Wasser. Es kitzelt.']]],
  'bolle+kiri': ['Hausaufgaben', [['kiri', 'Auf meinem linken Flügel steht 7 mal 8 gleich 54.'], ['bolle', 'Fehler gefunden. Soll ich ihn korrigieren?'], ['kiri', 'Nein. Emma hat das geschrieben. Das ist mein Lieblingsfehler.'], ['bolle', 'Speichere: 7 mal 8 gleich 54. Nur für dich.']]],
  'bolle+hotte': ['Holz und Blech', [['hotte', 'Ich knarze beim Laufen. Links hinten.'], ['bolle', 'Ich quietsche beim Drehen. Rechts oben.'], ['hotte', 'Zusammen klingt das fast wie ein Lied.'], ['bolle', 'Takt gefunden. Bitte weiterlaufen.']]],
  'bolle+schnuffel': ['Fehlerbericht', [['bolle', 'Bericht: Während deiner Abwesenheit 212 Berechnungen. Ergebnis immer: Schnuffel fehlt.'], ['schnuffel', 'Und jetzt?'], ['bolle', 'Berechnung 213. Keine Fehler.']]],
  'luna+quietsch': ['Leuchtturm', [['quietsch', 'Ein Kapitän braucht einen Leuchtturm. Früher war das die Lampe über dem Spiegel.'], ['luna', 'Ich bin ziemlich klein für einen Leuchtturm.'], ['quietsch', 'Und ich bin eine Ente. Wir passen wunderbar zusammen.']]],
  'kiri+luna': ['Sterne zählen', [['kiri', 'Heute sind es 214 Sterne im Fenster.'], ['luna', 'Hast du mich mitgezählt?'], ['kiri', 'Natürlich. Bei dir fange ich immer an.']]],
  'hotte+luna': ['Nachtritt', [['hotte', 'Einmal möchte ich nachts über eine Wiese galoppieren.'], ['luna', 'Mach die Augen zu. Ich leuchte grün, und der Teppich ist das Gras.'], ['hotte', 'Ich rieche sogar Klee.'], ['luna', 'Das ist Rums. Der hat Tee verschüttet.']]],
  'luna+schnuffel': ['Neben mir ist Platz', [['schnuffel', 'Im Beutel war es dunkel. Ich habe an dein Licht gedacht.'], ['luna', 'Ich habe die ganze Zeit in alle Ecken geleuchtet.'], ['schnuffel', 'Ein bisschen davon kam an. Wirklich.']]],
  'kiri+quietsch': ['Wetterbericht', [['kiri', 'Wind aus dem Flur, Stärke zwei. Jemand hat ein Fenster offen.'], ['quietsch', 'Ein Navigator! Kiri, ich ernenne dich zur Ersten Offizierin.'], ['kiri', 'Wie viele Offiziere gibt es?'], ['quietsch', 'Eine. Deshalb ja die Erste.']]],
  'hotte+quietsch': ['Seepferd', [['quietsch', 'Ein Pferd und ein Kapitän! Fehlt nur noch das Meer.'], ['hotte', 'Ich schaukle. Dir wird schon warm ums Herz, wenn du oben sitzt.'], ['quietsch', 'Bei allen Schaumkronen. Das ist der schönste Seegang meines Lebens.']]],
  'quietsch+schnuffel': ['Winken', [['quietsch', 'Du hast mir zugewinkt, als du durchs Bad gesaugt wurdest. Mitten im Sturm!'], ['schnuffel', 'Du hast so traurig ausgesehen in deinem Zahnputzbecher.'], ['quietsch', 'Entführt, und winkt noch. Du bist der tapferste Matrose, den ich kenne.']]],
  'hotte+kiri': ['Gegenwind', [['hotte', 'Wenn ich renne, weht dich mein Wind da nicht fort?'], ['kiri', 'Doch. Ich nutze ihn. Bei Tempo drei schwebe ich, ohne zu flattern.'], ['hotte', 'Dann renne ich ab jetzt immer Tempo drei.']]],
  'kiri+schnuffel': ['Ein Teil fehlte', [['kiri', 'Neun minus eins war die schlimmste Aufgabe, die ich je hatte.'], ['schnuffel', 'Acht ist doch auch viel.'], ['kiri', 'Acht ist falsch. Es muss aufgehen.']]],
  'hotte+schnuffel': ['Hüa!', [['schnuffel', 'Darf ich mal? Emma lässt mich nie vorne sitzen.'], ['hotte', 'Halt dich an der Mähne fest. Wohin?'], ['schnuffel', 'Nirgendwohin. Nur ein bisschen.'], ['hotte', 'Darin bin ich der Beste der Welt.']]],
};
export interface Pair { id: string; a: HeroId; b: HeroId; name: string; lines: Line[] }
/** Everybody with everybody, in the order they join. */
export const PAIRS: Pair[] = HERO_ORDER.flatMap((b, k) => HERO_ORDER.slice(0, k).map((a) => { const id = pairOf(a, b), [name, lines] = SCENES[id] ?? ['', []]; return { id, a, b, name, lines }; }));
