import type { Rules, Skills } from '../sim/rules';
import { GROUPS } from '../sim/texts';

/**
 * Two lines per page: title | remark by Silbe, then
 * words | belly | wishes | par | secret word | nails (place:letters) | second wave / its par.
 * '#name' is a wish that several things grant, see GROUPS. seiten.test.ts proves every par.
 */
const RAW = [
  `
Der erste Happen|Zieh das E aus meinem Bauch auf das R von BIRNE. Dann ist es keine Birne mehr!
SONNE DACH BIRNE|EF|BIENE|1
Kein Kind in Sicht|Zwei Wünsche, ein Buchstabe. Was ich wegnehme, landet in meinem Bauch und lässt sich wieder benutzen.
WIEGE TANNE WIND|K|KIND WANNE|2
Morgens früh um sechs|Erst die Hose, dann der Hahn? Oder umgekehrt?
RIESE HASE HUHN|BO|HAHN HOSE|2|BAHN
Fünf Finger und ein Buch|Der Bauch gibt nur her, was drin ist. Manchmal muss man einen Umweg gehen.
MAUS BACH HUND|R|HAND BUCH|3|HAUS
Es zieht|Buchstaben sind wie Kekse. Man muss sie nur in der richtigen Reihenfolge essen.
HECKE ZAUN DOSE|OR|ZAHN DECKE|3|HOSE
Mund auf, Rabe raus|
REBE KANNE MOND|UW|MUND RABE|4
Herbst im Taschentuch|Nicht jedes Ding wird gebraucht. Manche stehen nur im Weg herum und lächeln.
TONNE RIND BACH WABE LAUS|NU|TUCH LAUB|4|WANNE
Tief unten, laut oben|Manche Wörter haben kein Bild. Dann schwebt da eine Wolke.
RABE NASE BLUSE|NS|BASS BLASE|5|REBE
Verliebt mit Schleife|
NASE SONNE HAND RÜBE|OO|BAND ROSE|5|HOSE
Die Wiese will alles auf einmal|Drei Wünsche. Drei! Ich bin doch nur ein kleiner Fisch mit Beinen.
HUND HASE TONNE|L|HELD NONNE HAUS|6|SONNE
`,
  `
Ein Loch im Kopf|Riecht ihr das? Hier hat jemand das U anbrennen lassen.
KOCH GOLD PUDEL ZOPF|FRR|LOCH KOPF|3
Kabelsalat|
BAUCH KORB BREI NADEL|DHK|KORN KABEL|4|DORN
Molch ohne Milch|Mir ist nicht wohl bei dem Rezept.
LISTE HERD DORN MILCH BOOT|AAK|#essen MOLCH|4|HELD
Die Gabel ist auf See|
GASSE HEMD KAMEL BUTTER|MO|GABEL KUTTER|5|KASSE
Tischlein, flagg dich|Oh, da stecken Nägel im Papier! An genagelte Buchstaben komm ich nicht heran.
TOPF RAUCH BREI SAHNE FISCH|DHL|TISCH FAHNE|5|BAUCH|2:3;3:2;4:4
Es kocht über|
KORN SESSEL TONNE KNOPF|NR|#licht TROPF KESSEL|5|NONNE|0:3;2:1
Puppenküche|
SUPPE KAMEL KASSE PUDEL HORN|KMM|KORK PUPPE NUDEL|5||0:4;2:2;4:2
Suppe mit Dolch|Drei Hungrige, ein Herd. Das wird knapp.
GOLD HERD MILCH BAUCH|ELL|DOLCH HELM #essen|7|HEMD|0:0;1:0;2:4
Lupenreiner Kohl|
SUPPE GELD HUPE KOHL NONNE|AWW|LUPE #faehrt HELD|7|HAHN|0:2;1:3;3:2;4:3
Das Fünf-Gänge-Durcheinander|Durchatmen. Umrühren. Buchstabe für Buchstabe.
TASSE HERD MAPPE KANNE|KRT|KARTE TANNE|9|HEMD|0:0;1:1;2:1;3:4
`,
  `
Komma dazwischen|Ich darf jetzt auch zwischen die Buchstaben! Zieh das K vor REIS. Und das G? Das findest du selbst heraus.
AST REIS STURM|KG|GAST KREIS|2|EI
Flosse voraus|Und wegknabbern kann ich auch. Zieh einen Buchstaben aus dem Wort in meinen Bauch.
HAHN DACHS WALD|IU|WAND HAI|3|SAND
Ei, ei, Kapitän|
PREIS KEGEL MOLCH|AK|#essen SEGEL|4|GREIS
Ein Rad für die Hummel|
KREBS HUMMER HAND ANGEL|EK|RAD HUMMEL|5|HUND
Am seidenen Seil|Aus FRACK wird WRACK. Das erklärt einiges.
WURM BEIL FRACK FASS|TW|MAST SEIL|5|AST
Engel auf See|
TEE BUTTER HAFEN SEGEL|K|HAFER #fliegt SEE|6|FEE
Löwe im Teig|
FEE GREIS BEIL MÖWE AST|S|LÖWE TEIG EIS|6|TIGER
Fünf vor Hammer|
LÖWE GREIS ROHR BAND HUMMER|HK|UHR RIND HAMMER|7|RING
Regal mit Aussicht|
AAL KEGEL KUTTER TISCH|W|KETTE TUCH REGAL|7
Sturm im Wasserglas|Es stürmt! Und alle wollen gleichzeitig etwas.
BEIL HAHN BAND MOLCH KREBS|RZ|KAHN REIS HELM|10|KREIS||BAD BEIN ZAHN/9
`,
  `
Wolf und Rolle|Pssst. Hier ist es so dunkel, dass man die Wörter kaum sieht.
BAUCH EICHEL WOLKE GOLF|R|ROLLE WOLF|4|LAUCH
Die Eule fährt Rampe|
MEISE ZEH RAUPE WALD|ENP|RAMPE EULE|5|RAD
Mund zu, es zieht|
MOND WAL HAUBE WOLLE BUSCH|E|AAL MUND #kleidung|6|NASE
Fuchs, du hast den Stier|
WOLF LUCHS DACHS TIGER NASE|LSW|FUCHS STIER GOLD|6|TEIG
Diebische Sau|
HUND BAUM SIEB DACH WOLLE|N|BACH DIEB SAU|6|DACHS
Nachtisch für Mutige|
RAUPE GOLD BIENE MAST|TZ|MATTE #essen GELD|7|RATTE
Stein auf Ast auf Buch|
HAUBE WACHS ZELT WICHT STERN|S|STEIN AST BUCH|8|BUSCH
Kind mit Beule sucht Lauch|
PILZ BUSCH KEULE WALD|EN|BEULE #mensch LAUCH|8|LUCHS
Licht aus, Lampe an|
RAUPE WABE LACHS MUND|BF|#fliegt WAND LAMPE|8|RAD
Wer knabbert da?|Hört ihr das auch? Dieses Knuspern?
ROLLE REH MAST NASE TIGER|H|ROST TEE GRILLE|11|HOSE||AST GRILL HORN/6
`,
  `
Einmal kräftig schütteln|NAGEL und ANGEL haben dieselben Buchstaben. Zieh sie im Wort hin und her, bis es klickt!
NELKE NADEL ENKEL GEIGE|FU|FEIGE ANGEL|3|NAGEL
Harfe aus Blei|
HAFEN INSEL LACHS BREI|WW|BLEI HARFE|4|BEIN
Raupe im Zirkus|
AMPEL HARKE HANTEL SCHAF|CSU|RAUPE #kleidung|5|LACHS
Die Möwe und die Palme|
BALLON RAMPE HACKE MANTEL LÖWE|EZ|PALME MÖWE|5|LAMPE
Kassensturz|
TASSE KATZE BLUSE SARG|AAG|TATZE SALBE KASSE|5
Engel mit Balkon|
NELKE PINSEL LAGER MAUS BALLON|HL|#fliegt BALKON MAUER|7
Im Kreis herum|
KUGEL HAFER SCHAL PREIS|EN|KREIS REGAL LUCHS|7|LAGER
Lupe, Bein und Gabel|
BLASE HUPE ANGEL SEIL REBE|BOO|LUPE GABEL BEIN|8|HASE
Kabel mit Sahne|
REGAL FAHNE NADEL KREIS|BS|KABEL #essen GREIS|8|HAFER
Die große Schau|Meine Damen und Herren! Halten Sie Ihre Buchstaben fest!
GELD MAUS KATER EBER GASSE|HI|EULE HEMD GAST|11|KASSE||AST HELM REBE/11
`,
  `
Zeh an Ratte|Hallo? Ist hier ein Burgfräulein? Oder wenigstens eine Ratte?
HERZ MATTE KELCH HERD|KN|ZEH RATTE|5|HEMD
Schlüssel zum Turm|
SCHÜSSEL LAUTE KRAN STURM GEIST|KT|SAU TURM SCHLÜSSEL|6|SEIL
Socke auf Rädern|
LOCKE SARG DOLCH MAUER DIEB|MM|#faehrt LAGER SOCKE|7|BAD
Fahne im Wind, Reiter im Regen|
HAFER KANONE RITTER KREIS|BEP|REITER KARTE FAHNE|7|TONNE
Ziege, frisch vom Feld|
SPIEGEL HEMD HAFEN HERZ|ADE|FELD ZIEGE #essen|8|PREIS
Kessel Buntes|
GEIST SESSEL SEGEL KANONE|NO|KESSEL SEIL TANNE|8|KISTE
Wiege mit Rohr|
ZIEGE TIGER SPIEGEL OHR|DUW|LISTE ROHR WIEGE|9|GREIS
Reh im Bad|
REBE SARG RATTE HELD|GO|ROSE BAD REH|10|RAD
Futter für die Burg|
SIEGEL REBE DOLCH HARFE KETTE|TU|KEGEL #fell FUTTER|10|GRAS
Das Hohe Gericht|Ruhe im Saal! Eckbert sieht aus, als hätte er geweint.
RITTER GEIST FLOCKE SEE|EG|GLOCKE GITTER|13|GREIS||LEITER TEE TEIG/12
`,
  `
Zusammen klebt man besser|Zieh ein Ding auf ein anderes, und sie kleben zusammen. EIS und BERG zum Beispiel!
OHR RAD REIS BERG RING|AU|EIS+BERG OHR+RING|3|ROHR
Rad ab, Rad dran|Mit der Schere geht alles Geklebte wieder auseinander.
ZAHN BOOT HAND BEIL BOCK|R|ZAHN+RAD BEIN|4|HAHN
Schnee von heute|
WIND HAUS KUGEL SAND SCHNEE|HR|WIND+RAD SCHNEE+KUGEL|4|WAND
Hai mit Hammer|
FISCH SAND HAMMER BAUM HAI|Z|ZAUN HAMMER+HAI BAD|5|HUMMER
Dino auf Eis|
EIS WAND BOCK BOOT LOCKE RING|BI|#essen WAL DINO|7|WALD
Stern im See|
FEE SEIL STERN TEE STEIN HASE|B|SEE+STERN SEE|8|AST
Ball und Socke|
BAHN SEIL KEGEL ROHR FLOCKE|WW|SOCKE BALL WEIN|9|BEIN
Tasche für die Hand|
OHR RAD STERN KANNE HAUS TASCHE|TT|ROST UHR HAND+TASCHE|10|SONNE
Seerosen mit Teig|
BERG STERN EULE PILZ ROSE TIGER|E|#essen SEE+ROSE BURG|10|STIER
Der lange Weg nach oben|Da oben sitzt er. Ganz allein. Warum eigentlich?
UHR ROSE EULE BERG RING BAHN|H|HUHN RABE OHR+RING|12|OHR||HAHN REBE ROHR/5
`,
  `
Schafe zählen, Wolle ernten|Bin ich wach? Wenn ich wach wäre, wäre der Boden nicht aus Wolken.
BAUM ROLLE WRACK HAI WEIN HARFE|MU|BAUM+WOLLE MAUER FRACK|6|BAUER
Die Bahn fährt durch die Burg|
PILZ ZAHN OMA BERG TAUBE|BL|BAHN BURG BEIL|8|AAL
Der Geist geht nach der Uhr|
SEIL UHR WURM SPIEGEL STEIN EICHE|KST|TURM+UHR GEIST #mensch|9|EICHEL
Pinsel, Reh und Amsel|
LINSE STEIN RAMPE HELD SOHLE|UW|AMSEL PINSEL REH|10|LAMPE
Lager hinter der Hecke|
ZIEGE LOCKE HAND WURM ROSE|GRS|RING HECKE LAGER|11|REGAL
Die Kanne im Wal|
BAHN HAI SEE WURM KATER KAMEL|INZ|WAL #wohnen KANNE|12|TEE
Drei Karten für den Sessel|
BAUER TASCHE GOLD KOHLE KESSEL|EFG|KARTE DACH SESSEL|12|TAUBE
Es zeltet im Bach|
SIEB DACH HERZ WELT KUGEL HASE|KKP|ZELT HERD BACH|13|GRAS
Hase, Schnee und Beule|
BLUME KAHN SCHNEE SEIL HEBEL|EHO|BEIL BEULE SCHNEE+HASE|14|HAUS
Das letzte Eselsohr|Da liegt das kleine Bett. Und wer liegt darin? Ich?
OHR BERG WAND HAUS NACHT EI|BJ|WAND+UHR EIS+BERG|15|BAHN||BAD BURG WIESE/12
`,
  `
Fußnote für Fortgeschrittene|
ZOPF BAHN ROSE FRACK NELKE BROT|IPUZ|HORN ZAUN TROPF|11|TOPF
Wand im Sturm|
NELKE HAND WURM OHR POST|GR|STURM WAND KORN|12|GRAS
Grillfest am See|
BROT WURM BRILLE FISCH SEE|FFGT|GRILL SEE+ROSE WICHT|12|ROST
Der Hebel der Hummel|
PUPPE HAMMER BIRNE GRILLE MANTEL|BHL|HUMMEL HEBEL MAPPE|13|HUMMER
Fell, Feld und Preis|
WELT EI HAI KOPF SAND|LRT|#wasser FELD PREIS|14|WALD
Segeln mit Kran|
WOLKE LAMM ANGEL SALBE SEE|FLR|KRAN #fell SEGEL|14|KABEL
Socke mit Aal|
TASCHE LÖWE WURM FLOCKE BAUM|GK|AAL BUCH SOCKE|15|STURM
Geist trinkt Tee|
STERN GOLD RIND STIER ZIEGE|BW|#essen GEIST TEE|15|DINO
Eule auf dem Dach|
NADEL RAUCH BIENE SCHNEE TUCH|BIR|DACH BAUCH SCHNEE+EULE|16|EBER
Teekanne mit Katze|
KANNE EBER TATZE SCHÜSSEL KRÜCKE LAUBE|BEIL|KATZE TEE+KANNE BEULE|16|KARTE
Vase aus Blei|
BERG SALBE TEE KIRSCHE RAD|IVV|VASE AST BLEI|17|SEIL
Viel Wind um ein Rad|
PINSEL WOLLE RAD WAND KIND|KL|WIND+RAD WIND|18|SAND
Hai mit Wein|
BOOT BLEI WURM ZAHN PILZ MÖWE|APRW|HAI WEIN BALL|18|AAL
Der Stein bleibt ein Stein|Moment. Der Stein ist doch schon da? Er darf nur nicht verloren gehen.
SAHNE GASSE SACK STEIN FUTTER|EKZ|STEIN #faehrt KASSE|20|SAU
Geld im Haus|
SAND EIS KUGEL SONNE HUPE|DEH|#mensch GELD HAUS|21|NAGEL
Der allerletzte Satz|Wenn du das schaffst, darfst du dich Wortfisch nennen.
FLOCKE WIND ZAHN HUPE KARTE LÖWE|ILO|TOPF ROCK WANNE|26|HARFE
`,
];

/** One wave of wishes. `keys` are thing names or '#group', `wants` everything that would do. */
export interface Wave { keys: string[]; wants: string[][]; par: number }
export interface Page { id: string; chapter: number; n: number; title: string; remark: string; words: string[]; belly: string; waves: Wave[]; secret: string | null; rules: Rules }

export const SKILLS: Skills[] = [{}, {}, { grow: true }, { grow: true }, { grow: true, shake: true }, { grow: true, shake: true }, { grow: true, glue: true }, { grow: true, shake: true, glue: true }, { grow: true, shake: true, glue: true }];
export const wave = (keys: string[], par: number): Wave => ({ keys, par, wants: keys.map((k) => (k[0] === '#' ? GROUPS[k.slice(1)].words : [k])) });
/** Pages of the story by chapter; the last chapter is the appendix. */
export const CHAPTERS: Page[][] = RAW.map((raw, c) => {
  const lines = raw.trim().split('\n'), pages: Page[] = [];
  for (let i = 0; i < lines.length; i += 2) {
    const [title, remark] = lines[i].split('|'), [words, belly, wants, par, secret, nails, second] = lines[i + 1].split('|'), n = i / 2;
    const waves = [wave(wants.split(' '), Number(par))], rules: Rules = { ...SKILLS[c] };
    if (second) { const [w, p] = second.split('/'); waves.push(wave(w.split(' '), Number(p))); }
    if (nails) rules.nails = Object.fromEntries(nails.split(';').map((s) => { const [slot, at] = s.split(':'); return [slot, at.split(',').map(Number)]; }));
    pages.push({ id: `${c + 1}.${n + 1}`, chapter: c, n, title, remark, words: words.split(' '), belly, waves, secret: secret || null, rules });
  }
  return pages;
});
export const APPENDIX = CHAPTERS.length - 1;
export const PAGES = CHAPTERS.flat();
/** Folded corners there are to find. */
export const EARS = PAGES.filter((p) => p.secret).length;
