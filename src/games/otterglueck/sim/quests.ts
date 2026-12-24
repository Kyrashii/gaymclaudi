/** The story and every favour somebody asks for. */
import { GUARDIANS, ISLANDS, LAIRS, REGIONS, creature, harborOf, island, ofRegion, type GateId, type GearId, type LureId, type PersonId, type RegionId } from './data';

export type Goal =
  | { t: 'caught'; id: string; n: number }
  | { t: 'catches'; n: number }
  | { t: 'species'; r: RegionId; n: number }
  | { t: 'guests'; n: number }
  | { t: 'islands'; r: RegionId; n: number }
  | { t: 'land'; id: string }
  | { t: 'chests'; n: number }
  | { t: 'perfect'; n: number }
  | { t: 'gear'; id: GearId; level: number }
  | { t: 'trophy'; id: string; cm: number }
  | { t: 'things'; n: number }
  | { t: 'medals'; n: number }
  | { t: 'guardian'; r: RegionId };
export type Line = [who: PersonId, text: string];
export interface Quest {
  id: string; name: string; who: PersonId; region: RegionId;
  /** Part of the story, one after the other. */
  main?: boolean;
  /** Side quest: offered once this one is done. */
  after?: string;
  goal: Goal; start: Line[]; end: Line[];
  pearls: number; gate?: GateId; lure?: LureId;
}

const G = (r: RegionId): Goal => ({ t: 'guardian', r });
export const QUESTS: Quest[] = [
  /* ---------------------------------------- the story */
  { id: 'h1', main: true, name: 'Der erste Fang', who: 'walburga', region: 'heimat', goal: { t: 'catches', n: 1 }, pearls: 20,
    start: [
      ['walburga', 'Da bist du ja, Pelle! Das Boot liegt noch genau so da, wie deine Oma es verlassen hat. Nussschale, Baujahr vorgestern vor vierzig Jahren.'],
      ['pelle', 'Die Walnuss! Und ihr Logbuch ist auch noch da. Aber die Hälfte der Seiten ist leer.'],
      ['walburga', 'Drei Jahre ist sie jetzt fort, um den Mondwal zu suchen. Und seit er nicht mehr singt, weiß die Flut nicht mal, wann sie dran ist.'],
      ['walburga', 'Fahr raus und füll die Seiten. Wo Schatten im Wasser kreisen, beißt etwas an.'],
    ],
    end: [['walburga', 'Ha! Wie die Oma. Nur trockener.'], ['pelle', 'Und wohin mit dem Fisch? Der guckt mich so an.']] },
  { id: 'h2', main: true, name: 'Zimmer frei', who: 'kropf', region: 'heimat', goal: { t: 'guests', n: 3 }, pearls: 40,
    start: [['kropf', 'Willkommen im Fischhotel Kropf! Drei Sterne, einer davon ist ein Seestern. Bring mir Gäste, ich zahle Finderlohn.'], ['kropf', 'Wir haben Wellness, Blubberbad und offene Türen. Die meisten bleiben trotzdem. Es liegt am Frühstück.']],
    end: [['kropf', 'Drei Gäste! Ausgebucht sind wir damit noch nicht, aber ich habe mir schon mal eine Fliege umgebunden.']] },
  { id: 'h3', main: true, name: 'Einmal um die Bucht', who: 'walburga', region: 'heimat', goal: { t: 'islands', r: 'heimat', n: 4 }, pearls: 60, lure: 'algen',
    start: [['walburga', 'Deine Oma hat auf jeder Insel einen Zettel versteckt. Sie nannte es Schatzsuche. Ich nannte es Müll.'], ['walburga', 'Schau dich um. Und besuch Miez in der Mühle, die freut sich, solange du nicht tropfst.']],
    end: [['pelle', 'Auf jedem Zettel steht etwas über Luma. Sie hat wirklich nach ihr gesucht.'], ['walburga', 'Natürlich hat sie das. Hier, Algenkloß. Fische lieben ihn, ich verstehe es nicht.']] },
  { id: 'h4', main: true, name: 'Tiefer hinab', who: 'flint', region: 'heimat', goal: { t: 'gear', id: 'schnur', level: 1 }, pearls: 50,
    start: [['flint', 'Flint, Einsiedlerkrebs, Bootsbau. Diese Schnur da? Damit fängst du höchstens Pfützen.'], ['flint', 'Komm in meine Werkstatt, wir machen sie länger. Unten in der Bucht wohnt nämlich jemand, der dich hören sollte.']],
    end: [['flint', 'Dreißig Meter! Jetzt kommst du an den alten Moosbart heran. Mit einer stärkeren Rute sogar lebendig. Also du.']] },
  { id: 'h5', main: true, name: 'Der alte Moosbart', who: 'walburga', region: 'heimat', goal: G('heimat'), pearls: 150, gate: 'riffkiel',
    start: [['walburga', 'Im Norden der Bucht kreist ein großer Schatten. Moosbart. Er hütet eine Klangmuschel, seit ich Zähne habe.'], ['walburga', 'Fünf davon gibt es. Zusammen klingen sie wie Luma. Wer sie hat, findet den Weg zu ihr. Und zu deiner Oma.'], ['pelle', 'Dann hole ich sie. Alle fünf.']],
    end: [['pelle', 'Er hat sie mir einfach gegeben! Er hat nur gesagt: Wurde auch Zeit.'], ['walburga', 'Hör mal hinein. Ein einzelner Ton. Mein Leuchtturm brennt auch wieder, er mochte die Stille wohl nicht.'], ['flint', 'Mit diesem Riffkiel kommst du in den Korallengarten. Immer nach Osten, bis es bunt wird.']] },

  { id: 'k1', main: true, name: 'Immer nach Osten', who: 'kiki', region: 'koralle', goal: { t: 'land', id: 'papaya' }, pearls: 80,
    start: [['walburga', 'Port Papaya. Frag nach Kiki. Oder frag nicht, sie redet sowieso.']],
    end: [['kiki', 'Hier ist Radio Papaya, es ist sonnig, und wir haben einen Otter! Einen Otter! Sag was für die Hörer!'], ['pelle', 'Äh. Hallo?'], ['kiki', 'Er hat Hallo gesagt! Das Riff rastet aus!']] },
  { id: 'k2', main: true, name: 'Farben für das Riff', who: 'kiki', region: 'koralle', goal: { t: 'species', r: 'koralle', n: 5 }, pearls: 180,
    start: [['kiki', 'Tintoretta malt nicht mehr! Sie sagt, ihr fehlt die Inspiration. Und sie hat die Klangmuschel als Türklinke!'], ['kiki', 'Trag fünf bunte Riffbewohner in dein Logbuch ein, dann lese ich ihr daraus vor. Live!']],
    end: [['kiki', 'Fünf Porträts! Tintoretta hat gerade die ganze Sendung lang geseufzt. Das ist ein gutes Zeichen!']] },
  { id: 'k3', main: true, name: 'Malerin im Dunkeln', who: 'mango', region: 'koralle', goal: { t: 'caught', id: 'diskokrake', n: 1 }, pearls: 220, lure: 'blinker',
    start: [['mango', 'Tintoretta? Die geht nur zu Festen. Und ein Fest ohne Diskokrake ist eine Besprechung.'], ['mango', 'Die Diskokrake kommt nachts heraus. Im Hafen kannst du dich bis zum Abend aufs Ohr legen.']],
    end: [['mango', 'Sie tanzt! Das ganze Riff wackelt! Gleich kommt Tintoretta und beschwert sich. Halt die Angel bereit. Und nimm den Blinker, der passt zum Licht.']] },
  { id: 'k4', main: true, name: 'Tintoretta', who: 'kiki', region: 'koralle', goal: G('koralle'), pearls: 420, gate: 'nebelhorn',
    start: [['kiki', 'Eilmeldung! Riesenkrake südlich von Port Papaya gesichtet! Schlechte Laune, aber fantastische Farben!']],
    end: [['pelle', 'Sie hat mich gemalt. Ich habe darauf vier Arme mehr als sonst.'], ['kiki', 'Zwei Töne! Sie passen zusammen, hörst du das? Meine Hörer weinen!'], ['flint', 'Bin zufällig in der Gegend. Hier, ein Nebelhorn. Fürs Nebelmoor, ganz im Westen, hinter der Heimatbucht. Tuten und freundlich gucken.']] },

  { id: 'n1', main: true, name: 'Ins Graue', who: 'unke', region: 'nebel', goal: { t: 'land', id: 'laternensteg' }, pearls: 160,
    start: [['kiki', 'Radio Papaya reicht nicht bis ins Moor. Du musst also ganz allein still sein. Schaffst du das?']],
    end: [['unke', 'Psst.'], ['pelle', 'Ich habe doch gar nichts gesagt.'], ['unke', 'Du hast laut geguckt. Willkommen am Laternensteg. Hier war eine Oma, vor drei Wintern. Sie hat auch laut geguckt.']] },
  { id: 'n2', main: true, name: 'Licht im Moor', who: 'unke', region: 'nebel', goal: { t: 'caught', id: 'irrlicht', n: 2 }, pearls: 420, lure: 'gluehwurm',
    start: [['unke', 'Aalrune schläft unter dem Moor. Wer sie wecken will, braucht Licht, das von selbst tanzt.'], ['unke', 'Zwei Irrlichtfische. Nur nachts. Sie wollen spielen, also spiel.']],
    end: [['unke', 'Schön. Jetzt sieht man, wie viel man nicht sieht. Das hier ist Günter, ein Glühwürmchen. Er schwimmt gern.']] },
  { id: 'n3', main: true, name: 'Was im Buch stand', who: 'motte', region: 'nebel', goal: { t: 'species', r: 'nebel', n: 7 }, pearls: 520,
    start: [['motte', 'Deine Großmutter hat das Mondwal-Buch ausgeliehen. Überzogen seit eintausendundneunzig Tagen. Ich bin nicht böse, ich bin nur sehr genau.'], ['motte', 'Schreib mir sieben Moorwesen ins Register, dann vergesse ich die Gebühr. Und ich sage dir, was auf Seite 212 steht.']],
    end: [['motte', 'Seite 212: „Der Mondwal schweigt nicht. Etwas hält sein Lied fest.“ Dann hat jemand einen Teefleck gemacht. Ich vermute, deine Großmutter.']] },
  { id: 'n4', main: true, name: 'Aalrune', who: 'unke', region: 'nebel', goal: G('nebel'), pearls: 900, gate: 'eisnase',
    start: [['unke', 'Sie ist wach. Südlich vom Steg. Wenn sie sich windet, wind dich mit. Und leise sein.']],
    end: [['unke', 'Drei Töne. Das Moor hat gerade zum ersten Mal mitgesummt.'], ['pelle', 'Etwas hält ihr Lied fest. Was meint das bloß?'], ['flint', 'Zufälle gibt es! Hier, eine Eisnase für den Norden. Zieh dir was an. Ich trage mein Haus, ich habe gut reden.']] },

  { id: 'e1', main: true, name: 'Mützenpflicht', who: 'frosta', region: 'eis', goal: { t: 'land', id: 'pinguinia' }, pearls: 320,
    start: [['unke', 'Norden ist da, wo die Finger wehtun. Grüß Frosta. Leise.']],
    end: [['frosta', 'Willkommen an der nördlichsten Eisdiele der Welt! Wir haben Vanille, Schoko und sehr viel Zeit.'], ['frosta', 'Eine alte Otterdame? Ja! Drei Kugeln Walnuss, und dann wollte sie weiter in die Sternentiefe. Einfach so.']] },
  { id: 'e2', main: true, name: 'Signal aus der Tiefe', who: 'knut', region: 'eis', goal: { t: 'chests', n: 3 }, pearls: 900,
    start: [['knut', 'Hier Knut. Over. Ich höre nachts ein Brummen unter dem Eis. Over. Meine Ersatzteile liegen auf dem Meeresgrund. Over.'], ['knut', 'Drei Truhen. Da, wo es glitzert. Haken bis ganz nach unten. Over und bitte.']],
    end: [['knut', 'Empfang! Ich höre … ein Tier. Riesig. Es atmet schwer, als läge etwas auf ihm. Ein Netz vielleicht. Over.'], ['pelle', 'Luma steckt fest! Deshalb singt sie nicht!']] },
  { id: 'e3', main: true, name: 'Nordlicht für Nordwin', who: 'frosta', region: 'eis', goal: { t: 'species', r: 'eis', n: 7 }, pearls: 1000, lure: 'feder',
    start: [['frosta', 'Nordwin hat die vierte Muschel auf sein Horn gesteckt und findet sich seitdem unwiderstehlich.'], ['frosta', 'Er zeigt sich nur Leuten, die das Eismeer kennen. Sieben Arten im Logbuch, dann nimmt er dich ernst.']],
    end: [['frosta', 'Sieben! Nordwin hat gerade vor Aufregung das Dach von meiner Eisdiele gestochen. Nimm die Himmelsfeder, die fiel dabei herunter.']] },
  { id: 'e4', main: true, name: 'Nordwin', who: 'frosta', region: 'eis', goal: G('eis'), pearls: 1700, gate: 'hitzeschild',
    start: [['frosta', 'Er wartet nördlich von Frostnase. Pass auf, wenn er Anlauf nimmt. Und auf die Eisbrocken.']],
    end: [['frosta', 'Vier Töne! Mein Vanilleeis hat angefangen zu schmelzen, so warm klingt das.'], ['flint', 'Hallo. Nein, ich verfolge dich nicht. Hitzeschild, frisch poliert. Die letzte Muschel liegt auf den Glutinseln, im Osten von hier.']] },

  { id: 'g1', main: true, name: 'Vom Eis ins Feuer', who: 'funk', region: 'glut', goal: { t: 'land', id: 'kesselhafen' }, pearls: 600,
    start: [['frosta', 'Von hier aus einfach nach rechts, bis die Augenbrauen kräuseln.']],
    end: [['funk', 'Ha! Ein Otter, der nicht brennt! Willkommen in Kesselhafen. Fass nichts an. Ich fasse alles an, aber ich bin ein Salamander.']] },
  { id: 'g2', main: true, name: 'Schere für ein Riesennetz', who: 'funk', region: 'glut', goal: { t: 'caught', id: 'magmakrabbe', n: 3 }, pearls: 1500,
    start: [['funk', 'Ein Netz, das einen Wal hält? Das schneidest du nicht mit der Nagelschere. Dafür schmiede ich dir einen Haken mit Klinge.'], ['funk', 'Magmakrabben wissen, wie man schneidet. Drei von ihnen sollen mir Modell stehen. Sie sitzen am Grund.']],
    end: [['funk', 'Schau dir diese Klinge an! Schneidet Netze, Käse und Gespräche.']] },
  { id: 'g3', main: true, name: 'Badeordnung', who: 'basalt', region: 'glut', goal: { t: 'species', r: 'glut', n: 8 }, pearls: 1900,
    start: [['basalt', 'Nicht vom Kraterrand springen! Ach, du bist es nur. Grummelgrund? Der badet ohne Handtuch. Skandal.'], ['basalt', 'Führ mir ein Gästebuch über acht Arten, die hier baden. Dann sage ich dir, wo er seine Bahnen zieht.']],
    end: [['basalt', 'Acht Badegäste, alle ordentlich eingetragen. Grummelgrund zieht seine Bahnen nördlich vom Hafen. Badekappe nicht vergessen.']] },
  { id: 'g4', main: true, name: 'Grummelgrund', who: 'funk', region: 'glut', goal: G('glut'), pearls: 3200, gate: 'muschelklang',
    start: [['funk', 'Er sieht aus wie ein schlechter Traum, aber er hat selbst welche. Sei nett. Und fest.']],
    end: [['pelle', 'Er hatte die Muschel als Nachtlicht. Ich habe ihm meine alte Laterne dafür gegeben.'], ['funk', 'Fünf Töne. Hör mal, sie zeigen in eine Richtung. Nach Westen, am Eis vorbei, dahin, wo der Himmel ins Wasser fällt.'], ['pelle', 'Die Sternentiefe. Oma, ich komme.']] },

  { id: 's1', main: true, name: 'Wo der Himmel ins Wasser fällt', who: 'ottilie', region: 'stern', goal: { t: 'land', id: 'wartestern' }, pearls: 1500,
    start: [['walburga', 'Hier Leuchtturm, über Knuts Funk. Pelle? Wenn du sie findest, sag ihr, ihr Tee ist kalt. Und dass ich sie vermisse.']],
    end: [
      ['ottilie', 'Pelle! Du bist ja riesig geworden. Und du hast dein Logbuch dabei. Braver Otter.'], ['pelle', 'Oma! Du warst drei Jahre weg!'],
      ['ottilie', 'Ach was. Ich wollte nur kurz warten, bis sie wieder singt. Hier ist immer Nacht, da verliert man leicht den Überblick.'], ['ottilie', 'Sie liegt da unten, unter einem alten Geisternetz. Ich bin zu schwach, um sie herauszuziehen. Aber zu zweit und mit fünf Tönen …']] },
  { id: 's2', main: true, name: 'Sterne lesen', who: 'ottilie', region: 'stern', goal: { t: 'species', r: 'stern', n: 6 }, pearls: 3000,
    start: [['ottilie', 'Luma traut nur Leuten, die ihre Nachbarn kennen. Schreib sechs Sternenwesen auf. Ich koche derweil Suppe. Ohne Fisch, versteht sich.']],
    end: [['ottilie', 'Was für eine Handschrift. Ganz schief, ganz wunderbar. Jetzt weiß sie, wer du bist.']] },
  { id: 's3', main: true, name: 'Das Lied des Mondwals', who: 'ottilie', region: 'stern', goal: G('stern'), pearls: 10000,
    start: [['ottilie', 'Da unten, ganz tief. Wenn sie sich aufbäumt, gib nach. Wenn sie ruht, zieh. Du ziehst nicht sie heraus, Pelle. Du ziehst das Netz von ihr herunter.'], ['pelle', 'Fünf Muscheln, ein Haken mit Klinge und eine sehr lange Schnur. Los.']],
    end: [
      ['ottilie', 'Hörst du das?'], ['pelle', 'Sie singt.'], ['ottilie', 'Vierzig Jahre lang habe ich davon geschrieben, und es klingt nicht ein bisschen so, wie ich es beschrieben habe. Es ist viel schöner.'],
      ['walburga', 'Hier Leuchtturm! Die Flut ist gerade pünktlich gekommen! Pünktlich, Ottilie!'], ['ottilie', 'Na dann. Fahren wir heim, Pelle? Du steuerst. Ich halte das Logbuch. Da sind noch ein paar Seiten leer.']] },

  /* ---------------------------------------- favours */
  { id: 'miez1', name: 'Brot und Pantoffeln', who: 'miez', region: 'heimat', goal: { t: 'caught', id: 'pantoffel', n: 2 }, pearls: 70,
    start: [['miez', 'Der Mühlenboden ist eiskalt! Bring mir zwei Pantoffelmakrelen. Einen linken und einen rechten. Nein, sie dürfen danach ins Hotel.']],
    end: [['miez', 'Ooooh, warm. Und sie kitzeln. Hier, für dich, und ein Laib Brot obendrauf.']] },
  { id: 'miez2', name: 'Der Schreck am Steg', who: 'miez', region: 'heimat', after: 'miez1', goal: { t: 'trophy', id: 'gurkenaal', cm: 65 }, pearls: 160,
    start: [['miez', 'Da war eine GURKE am Steg! Eine riesige! Mindestens 65 Zentimeter! Finde heraus, was das war!']],
    end: [['miez', 'Ein Aal. Nur ein Aal. Ich bin ganz ruhig. Setz ihn bitte sehr weit weg.']] },
  { id: 'methusa1', name: 'Hut ab', who: 'methusa', region: 'heimat', goal: { t: 'caught', id: 'hutschnecke', n: 1 }, pearls: 90,
    start: [['methusa', 'Vor siebzig Jahren … habe ich … einer Hutschnecke … meinen Hut geliehen. Morgens und abends … kommt sie heraus. Frag sie mal.']],
    end: [['methusa', 'Da ist … mein Hut. Steht ihr … besser. Sie darf ihn … behalten.']] },
  { id: 'methusa2', name: 'Regentanz', who: 'methusa', region: 'heimat', after: 'methusa1', goal: { t: 'caught', id: 'regenforelle', n: 1 }, pearls: 300,
    start: [['methusa', 'Wenn es regnet … steigt die Regenbogenforelle. Ich will sie … noch einmal sehen. Ich habe es … nicht eilig.']],
    end: [['methusa', 'So viele Farben. Und ich dachte … ich hätte schon alles gesehen. Danke, … kleiner Otter.']] },
  { id: 'kropf1', name: 'Es fehlt an Gemütlichkeit', who: 'kropf', region: 'heimat', after: 'h3', goal: { t: 'things', n: 2 }, pearls: 120,
    start: [['kropf', 'Ein Gast hat sich beschwert. Das Zimmer sei „sehr nass und sonst nichts“. Unverschämt! Und leider wahr.'], ['kropf', 'Im Keller stehen noch eine Ananas und eine Wimpelkette. Stell sie irgendwo hin, wo es nach Absicht aussieht.']],
    end: [['kropf', 'Die Ananas ist schon ausgebucht! Und fröhliche Gäste geben mehr Trinkgeld. Ich hätte das vor zwanzig Jahren tun sollen.']] },
  { id: 'kropf2', name: 'Der vierte Stern', who: 'kropf', region: 'heimat', after: 'kropf1', goal: { t: 'things', n: 9 }, pearls: 900,
    start: [['kropf', 'Der Hoteltester kommt! Wann, weiß ich nicht. Wer, weiß ich nicht. Ob, weiß ich eigentlich auch nicht.'], ['kropf', 'Aber wenn er kommt, sollen neun Möbel dastehen. Schüchterne verstecken sich gern, Träge liegen gern, Verspielte tanzen.']],
    end: [['kropf', 'Er war da! Es war der Gurkenaal! Er hat „gurkig“ in das Gästebuch geschrieben. Ich nehme das als Stern.']] },
  { id: 'kropf3', name: 'Grandhotel Kropf', who: 'kropf', region: 'heimat', after: 'kropf2', goal: { t: 'things', n: 24 }, pearls: 9000,
    start: [['kropf', 'Ich träume groß, Pelle. Ich träume von einem Haus, in dem auf jeder Etage gelacht wird. Vierundzwanzig Möbel. Und ein Teppich, aber der weicht auf.']],
    end: [['kropf', 'Schau es dir an. Fünf Sterne. Nur einer davon ist noch ein Seestern, und der hat jetzt eine eigene Suite.'], ['pelle', 'Weinst du?'], ['kropf', 'Wir sind unter Wasser. Das kann niemand beweisen.']] },
  { id: 'flint1', name: 'Alles, was glänzt', who: 'flint', region: 'heimat', after: 'h4', goal: { t: 'chests', n: 2 }, pearls: 140,
    start: [['flint', 'Unter glitzernden Stellen liegen Truhen am Grund. Zwei davon sind meine. Rein statistisch.']],
    end: [['flint', 'Die Truhen kannst du behalten. Mir ging es um die Scharniere. Schöne Scharniere.']] },
  { id: 'mango1', name: 'Nachtisch', who: 'mango', region: 'koralle', after: 'k3', goal: { t: 'caught', id: 'wackelqualle', n: 3 }, pearls: 260,
    start: [['mango', 'Heute gibt es Wackelpudding zum Angucken. Drei Wackelqualen, bitte. Quallen! Quallen meine ich.']],
    end: [['mango', 'Sie wackeln im Takt. Alle starren. Keiner isst. Der beste Abend seit Langem.']] },
  { id: 'kiki1', name: 'Hörerwunsch', who: 'kiki', region: 'koralle', after: 'k2', goal: { t: 'caught', id: 'abendrotfisch', n: 1 }, pearls: 480,
    start: [['kiki', 'Hörerin M. aus der Mühle wünscht sich den Abendrotfisch! Morgens oder abends, ganz nah an der Oberfläche! Kannst du das Interview übernehmen?']],
    end: [['kiki', 'Er hat nichts gesagt, aber wie er dabei aussah! Radiogold!']] },
  { id: 'kiki2', name: 'Live vom Pokal', who: 'kiki', region: 'koralle', after: 'kiki1', goal: { t: 'medals', n: 4 }, pearls: 900,
    start: [['kiki', 'In jedem Hafen gibt es einen Angelpokal, und wer berichtet live? Ich! Und wer gewinnt? Weiß ich nicht, das macht es ja spannend!'], ['kiki', 'Hol dir vier Medaillen, dann mache ich eine Sondersendung nur über deinen Hut!']],
    end: [['kiki', 'Drei Stunden Hut! Die Leitungen glühen! Eine Hörerin hat vor Rührung ihre Mütze gegessen!']] },
  { id: 'ottilie2', name: 'Alles Gold', who: 'ottilie', region: 'stern', after: 's3', goal: { t: 'medals', n: 18 }, pearls: 20000,
    start: [['ottilie', 'Früher habe ich jeden Pokal gewonnen. Jeden! Dann kam das Alter. Und dann kamst du. Zeig mir sechsmal Gold, mein Schatz.']],
    end: [['ottilie', 'Achtzehn Medaillen. Ich habe meine alten daneben gelegt. Sie sehen genau gleich aus, bis auf den Kaffeefleck.']] },
  { id: 'motte1', name: 'Lesebrille gesucht', who: 'motte', region: 'nebel', after: 'n3', goal: { t: 'caught', id: 'brillenwels', n: 2 }, pearls: 700,
    start: [['motte', 'Ich gründe einen Lesekreis. Zwei Brillenwelse würden das Niveau heben. Tagsüber sind sie ansprechbar.']],
    end: [['motte', 'Sie haben beide dasselbe Buch zerrissen, aber mit guten Argumenten.']] },
  { id: 'unke1', name: 'Knoten im Aal', who: 'unke', region: 'nebel', after: 'n2', goal: { t: 'trophy', id: 'schnuersenkel', cm: 80 }, pearls: 620,
    start: [['unke', 'Mein Schuh ist offen. Mein großer Schuh. Ich brauche einen Schnürsenkelaal von 80 Zentimetern.']],
    end: [['unke', 'Hält. Und lacht, wenn ich laufe.']] },
  { id: 'knut1', name: 'Funkstille', who: 'knut', region: 'eis', after: 'e2', goal: { t: 'caught', id: 'polarlichtrochen', n: 1 }, pearls: 1600,
    start: [['knut', 'Störung auf allen Kanälen. Over. Grünes Leuchten. Over. Ich glaube, es ist ein Polarlichtrochen. Nachts. Over.']],
    end: [['knut', 'Er ist die Störung. Er ist wunderschön. Ich lasse den Funk heute aus. Over und Ende.']] },
  { id: 'frosta1', name: 'Eis mit Mütze', who: 'frosta', region: 'eis', after: 'e3', goal: { t: 'caught', id: 'bommelfisch', n: 4 }, pearls: 1100,
    start: [['frosta', 'Neue Sorte: Bommel! Vier Bommelfische sollen probieren. Kritik bitte schriftlich.']],
    end: [['frosta', 'Vier leere Becher und eine Beschwerde über zu wenig Bommel. Perfekt.']] },
  { id: 'basalt1', name: 'Saunaaufguss', who: 'basalt', region: 'glut', after: 'g3', goal: { t: 'caught', id: 'lavalampe', n: 2 }, pearls: 2400,
    start: [['basalt', 'Im Ruheraum fehlt Stimmungslicht. Zwei Lavalampenfische. Nachts. Und nicht rennen!']],
    end: [['basalt', 'Gemütlich. Ich habe kurz gelächelt. Bitte nicht weitersagen.']] },
  { id: 'funk1', name: 'Drachenzähmen', who: 'funk', region: 'glut', after: 'g2', goal: { t: 'caught', id: 'drachenfisch', n: 1 }, pearls: 3800,
    start: [['funk', 'Meine Esse ist aus! Ein Drachenfisch könnte sie anpusten. Einmal kräftig. Nur nachts zu Hause.']],
    end: [['funk', 'WUSCH! Meine Augenbrauen sind weg! Ich hatte Augenbrauen! Großartig!']] },
  { id: 'ottilie1', name: 'Die letzte Seite', who: 'ottilie', region: 'stern', after: 's3', goal: { t: 'caught', id: 'sternenpferd', n: 1 }, pearls: 9000,
    start: [['ottilie', 'Eins fehlt mir seit vierzig Jahren. Das Sternenpferdchen. Es ist schüchterner als ich vor deinem Opa.']],
    end: [['ottilie', 'Da steht es ja. Klein und ganz echt. Jetzt kleb ich die Seite ein, und dann erzählst du mir alles noch mal von vorn.']] },
];
const byId = new Map(QUESTS.map((q) => [q.id, q]));
export const quest = (id: string) => byId.get(id)!;
export const STORY = QUESTS.filter((q) => q.main).map((q) => q.id);
/** Where to find the people who do not live on an island of their own. */
export const homeOf = (q: Quest) => (q.who === 'kropf' || q.who === 'flint' ? harborOf(q.region) : ISLAND_OF(q.who));
const ISLAND_OF = (who: PersonId) => ISLANDS.find((i) => i.who === who)!;

export function goalText(g: Goal): string {
  switch (g.t) {
    case 'caught': return `${g.n > 1 ? `${g.n} × ` : ''}${creature(g.id).name} fangen`;
    case 'catches': return g.n > 1 ? `${g.n} Tiere fangen` : 'Fang ein Tier';
    case 'species': return `${g.n} Arten aus: ${REGIONS[g.r].name}`;
    case 'guests': return `${g.n} Gäste ins Fischhotel bringen`;
    case 'islands': return `${g.n} Inseln besuchen: ${REGIONS[g.r].name}`;
    case 'land': return `Anlegen: ${island(g.id).name}`;
    case 'chests': return `${g.n} Truhen vom Grund heben`;
    case 'perfect': return `${g.n} perfekte Fänge`;
    case 'gear': return g.id === 'schnur' ? 'Längere Schnur kaufen' : 'Ausrüstung verbessern';
    case 'trophy': return `${creature(g.id).name} ab ${g.cm} cm`;
    case 'things': return `${g.n} Möbel im Fischhotel aufstellen`;
    case 'medals': return `${g.n} Pokalmedaillen gewinnen`;
    case 'guardian': return `${creature(GUARDIANS[g.r]).name} ${g.r === 'stern' ? 'befreien' : 'an die Angel locken'}`;
  }
}
export const goalCount = (g: Goal) => ('n' in g ? g.n : 1);
/** Where the compass should point while the goal is open, or null when it could be anywhere. */
export function goalSpot(g: Goal): { x: number; y: number } | null {
  if (g.t === 'guardian') { const [x, y] = LAIRS[g.r]; return { x: REGIONS[g.r].x + x, y: REGIONS[g.r].y + y }; }
  if (g.t === 'land') return island(g.id);
  if (g.t === 'things' || g.t === 'medals' || g.t === 'gear' || g.t === 'guests') return null;
  const r = g.t === 'species' || g.t === 'islands' ? g.r : g.t === 'caught' || g.t === 'trophy' ? creature(g.id).region : null;
  return r ? REGIONS[r] : null;
}
export const speciesIn = (r: RegionId) => ofRegion(r).length;
