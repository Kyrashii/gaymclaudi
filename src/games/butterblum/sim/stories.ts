import type { Season, WishId } from './data';
import type { PersonId } from './people';

/**
 * Small scenes played out in the valley. One line is one step:
 *   at who x y [l r u d]     stands there from the start
 *   go who x y [&]           walks there, `run` is faster; with & nobody waits for it
 *   look who other|l r u d   turns
 *   who: text                speaks        : text   nobody in particular
 *   ? a | b                  Pip answers; lines that begin with 1> or 2> belong to one answer
 *   emo who sign [&]         a bubble over the head
 *   hop who|all              jumps for joy       jump who x y   leaps there
 *   fx kind x y              hearts sparkle confetti splash snow poof star glow note flash
 *   prop id sheet x y [z]    puts something there, `prop id` takes it away
 *   ball from to             a snowball     hat who|all    a cap with two holes for ears
 *   cam x y | cam who        where the picture looks
 *   follow who other        trots after, `ride who prop` sits on it, `dance a b` waltzes, `put` appears, `hide` vanishes
 *   hour n, song name, sfx name, wait seconds, sync (until all have arrived), photo (for the notebook)
 */
export interface Story {
  id: string; title: string; who: PersonId;
  /** Morning note, spoken by `who`. */
  note: string;
  /** Where the scene waits for Pip. */
  at: [number, number];
  hearts?: Partial<Record<PersonId, number>>; met?: number; season?: Season; wish?: WishId; day?: number; sum?: number; cat?: boolean;
  weather?: 'sonne' | 'schnee' | 'regen'; gift: Record<string, number>;
  /** What the notebook remembers. */
  memory: string;
  script: string;
}

export const STORIES: Story[] = [
  {
    id: 'willkommen', title: 'Ein Schild mit einem Fehler', who: 'balduin', met: 5, day: 1, at: [52.5, 33.2], gift: { 'saat-erdbeere': 4, honigmilch: 1 },
    note: 'Komm auf den Dorfplatz. Es ist nichts. Wirklich nichts. Zieh dir was Nettes an.', memory: 'Das ganze Dorf hat dich begrüßt. Das zweite L ist jetzt im Kuchen.',
    script: `
      at pip 52.5 36.5 u
      at balduin 54 33.5 d
      at bruno 57.5 33.3 d
      at gerlinde 55.8 34.6 l
      at wilma 51.4 32 r
      at ottilie 58.2 31.9 l
      at eulalia 57 31.7 d
      prop schild schild 54.6 32.3
      cam 55 33
      wait 0.5
      gerlinde: Brust raus! Reihe halten! Die Maus kommt jeden Moment!
      go pip 53.4 34.9
      emo gerlinde stern &
      hop gerlinde
      gerlinde: Sie ist DA! Los! Alle! Jetzt!
      hop all
      fx confetti 55 33.6
      sfx goal
      balduin: Wir haben dir ein Schild gemacht. „Wilkommen, Pip“.
      eulalia: Balduin. „Willkommen“ hat zwei L.
      look balduin u
      balduin: …
      balduin: Das zweite war nicht mehr drauf. Das Brett war alle.
      look balduin pip
      ? Ich finde es perfekt. | Wo ist das zweite L jetzt?
      1> hop balduin
      1> balduin: Hört ihr? Perfekt! Das bleibt jetzt so. Für immer.
      2> bruno: Oh. Das habe ich gebacken.
      2> bruno: Es ist aus Mürbeteig.
      go bruno 55.9 34
      prop torte torte 55 34.7
      fx sparkle 55 34
      bruno: Und einen Kuchen gibt es auch. Er war mal größer. Auf dem Weg hierher ist einiges passiert.
      ottilie: Ich war das! Ich war der Weg!
      run ottilie 56.8 34.6
      wilma: Kleines, wir sind ein bisschen eingerostet. Es ist lange niemand mehr neu gewesen.
      wilma: Aber wir üben. Ja?
      hop all
      fx hearts 53.4 33.6
      song fest
      wait 1.6`,
  },
  {
    id: 'wespe', title: 'Eine Wespe, ganz klein', who: 'bruno', hearts: { bruno: 1 }, met: 6, at: [56, 33.5], gift: { karottenkuchen: 1, honig: 1 },
    note: 'Pip? Kannst du auf den Platz kommen? Schnell? Es hat Streifen.', memory: 'Bruno ist dreimal um den Baum gerannt. Die Wespe wollte nur Marmelade.',
    script: `
      at pip 53.5 35.6 u
      at bruno 57.6 32.2 l
      at gerlinde 50.6 33.8 r
      prop wespe wespe 60 31.6 20
      cam 55 32.4
      bruno: Pip. Nicht bewegen. Sie ist hinter mir. Oder?
      emo bruno frage
      fly wespe 59 32 20
      sfx summ
      hop bruno
      bruno: SIE IST HINTER MIR!
      follow wespe bruno
      run bruno 57.8 28.8
      run bruno 52 28.9
      run bruno 51 32.6
      run bruno 57.6 32.4
      gerlinde: Bruno! Haltung! Du bist achtmal so groß wie eine Maus und achttausendmal so groß wie eine Wespe!
      run bruno 57.8 28.8
      bruno: Das weiß SIE aber nicht!
      run bruno 52 28.9
      run bruno 51.4 32.4
      ? (Die Pfote ausstrecken) | (Ganz laut zischen)
      1> go pip 53 33.4
      1> follow wespe
      1> fly wespe 53.4 33 16
      1> : Die Wespe landet auf deiner Pfote. Sie kitzelt.
      1> gerlinde: Na bitte. So macht man das. Ich wollte gerade dasselbe tun.
      2> go pip 53 33.4
      2> fx poof 53 32.4
      2> follow wespe
      2> gerlinde: Zu leise. Lass mich mal.
      2> hop gerlinde
      2> gerlinde: ZZZZZSCHHHH!
      2> fly wespe 54 31.8 26
      2> : Sogar der Baum hält kurz den Atem an.
      look bruno pip
      bruno: Ist sie … ist sie nett?
      bruno: Sie hat Marmelade am Fuß. Meine Marmelade.
      emo bruno herz
      bruno: Na gut. Wer meine Marmelade mag, kann nicht ganz falsch sein.
      fly wespe 51.8 31.4 34
      bruno: Sie sitzt jetzt auf meiner Mütze, stimmt’s?
      gerlinde: Nicht bewegen.
      hop pip
      wait 0.8`,
  },
  {
    id: 'parade', title: 'Die Parade', who: 'gerlinde', hearts: { gerlinde: 1 }, met: 5, at: [60.5, 40.3], gift: { heu: 15, entenei: 2 },
    note: 'Antreten zur Morgenparade! Vor meinem Gehege. Pünktlich. Geputzte Pfoten.', memory: 'Vier Küken sind dir nachgelaufen. Gerlinde hat so getan, als wäre das geplant.',
    script: `
      at gerlinde 60.8 39.6 d
      at kueken1 60.8 38.7 d
      at kueken2 61.5 38.4 d
      at kueken3 62.2 38.5 d
      at kueken4 63 38.9 r
      at pip 57.4 40.4 r
      cam 58.5 39.4
      gerlinde: Eins, zwei, drei … Kleiner Fritz! In die Reihe!
      go kueken4 62.9 38.5
      gerlinde: Heute lernen wir Geradeausgehen. Es ist schwieriger, als es aussieht.
      follow kueken1 gerlinde
      follow kueken2 kueken1
      follow kueken3 kueken2
      follow kueken4 kueken3
      go gerlinde 58.6 40.8
      go gerlinde 55.6 40.4
      go gerlinde 55 38.4
      gerlinde: Seht ihr? Kopf hoch, Bürzel gerade. Und jetzt schaut ihr alle auf …
      look kueken1 pip
      look kueken2 pip
      look kueken3 pip
      look kueken4 pip
      emo kueken4 herz &
      follow kueken1 pip
      go pip 56.6 38.2
      gerlinde: … auf mich. Auf MICH. Hallo?
      go pip 58.4 37.6
      go pip 59.4 39.4
      go pip 57.6 40.6
      sfx piep
      : Piep. Piep. Piep. Piep.
      look gerlinde pip
      ? (Schreiten wie Gerlinde) | (Hüpfen)
      1> go pip 55.8 40.8
      1> gerlinde: Das ist … tadellos. Fritz geht zum ersten Mal in seinem Leben geradeaus.
      2> hop pip
      2> hop kueken1
      2> hop kueken2
      2> hop kueken3
      2> hop kueken4
      2> gerlinde: Hüpfen steht nicht im Lehrplan!
      2> hop kueken4
      2> gerlinde: Also gut. Ab heute steht es im Lehrplan.
      go gerlinde 56 39.6
      gerlinde: Wenn das jemand fragt: Das war genau so geplant. Von Anfang an.
      fx hearts 57 39.6
      wait 1`,
  },
  {
    id: 'korb', title: 'Krümel ist weg', who: 'bruno', hearts: { bruno: 2 }, met: 6, cat: true, day: 6, at: [59.4, 26.6], gift: { milch: 2, erdbeerkuchen: 1 },
    note: 'In meiner Backstube schnarcht ein Brot. Kannst du mal gucken?', memory: 'Krümel hat im Brotkorb geschlafen. Seitdem gibt es „Katzenbrot“. Es ist nur wie eine Katze geformt.',
    script: `
      at bruno 60.4 26 d
      at wilma 56.4 26.4 r
      at pip 58 28.6 u
      prop korb brotkorb 59 26.2
      cam 58.6 26.6
      bruno: Pssst. Hör mal.
      sfx schnurr
      : Aus dem Korb kommt ein Geräusch. Es klingt wie ein sehr zufriedener Teig.
      bruno: Ich habe heute zwölf Brote gebacken. Jetzt sind es dreizehn. Und eins hat Ohren.
      go wilma 57.6 26.8
      wilma: Bruno. Das ist kein Brot.
      bruno: Es war aber so schön warm und rund.
      ? (Den Korb antippen) | (Leise „Krümel“ flüstern)
      1> go pip 58.6 27.2
      1> fx poof 59 25.8
      2> go pip 58.4 27.6
      2> wait 0.7
      prop korb korb-leer 59 26.2
      put kruemel 59 26.1 d
      sfx miau
      jump kruemel 58.6 27.6
      emo kruemel herz
      : Krümel gähnt, streckt sich und ist überall voller Mehl.
      wilma: Schau an. Heute morgen war sie noch gescheckt.
      go kruemel 59.8 27.2
      go kruemel 60 26.6
      look kruemel bruno
      sfx schnurr
      look bruno kruemel
      bruno: Sie … sie reibt sich an meinem Bein. Was mache ich jetzt? Darf ich mich bewegen?
      wilma: Heute nicht mehr, nein.
      bruno: Gut. Dann bleibe ich hier stehen. Das kann ich.
      fx hearts 60.2 25
      wait 1`,
  },
  {
    id: 'brett', title: 'Das dritte Brett', who: 'balduin', hearts: { balduin: 2 }, met: 5, at: [32.2, 29.6], gift: { holz: 20, trittstein: 6 },
    note: 'Heute ist der Tag. Hofbrücke. Drittes Brett von links. Bring Zeugen mit.', memory: 'Balduin hat das Quietschen repariert. Und dann hat er es wieder eingebaut.',
    script: `
      at balduin 34.6 29.6 r
      at ottilie 38.6 28.8 l
      at gerlinde 39.4 30.2 l
      at pip 31.6 29.6 r
      cam 35 29.2
      balduin: Da ist es. Acht Jahre quietscht das. Acht!
      go ottilie 35.6 28.7
      sfx quietsch
      fx note 35.6 28
      ottilie: Quiiiiek! Ich mag es. Es sagt „Hallo, Ottilie“.
      balduin: Es sagt „Balduin, du Faulpelz“. Geh mal runter da.
      go ottilie 38.4 28.8
      go balduin 35.6 29
      sfx chop
      fx poof 35.6 28.8
      wait 0.4
      sfx chop
      fx poof 35.6 28.8
      wait 0.4
      sfx chop
      balduin: So. Fertig. Einmal drüber, Pip.
      go pip 36.6 29
      : Es ist ganz still.
      go gerlinde 35 29.4
      gerlinde: Hm. Sehr ordentlich. Sehr … ruhig.
      ottilie: Und woher weiß ich jetzt, dass ich zu Hause bin?
      look balduin d
      wait 0.8
      balduin: Jetzt höre ich den Fluss. Den habe ich acht Jahre nicht gehört.
      ? Der Fluss klingt schön. | Mir fehlt das Quietschen.
      1> balduin: Schon. Aber der Fluss sagt nie meinen Namen.
      2> balduin: Mir auch. Seit eben. Verflixt.
      go balduin 35.6 29
      sfx chop
      fx poof 35.6 28.8
      wait 0.5
      go ottilie 35.6 28.7
      sfx quietsch
      fx note 35.6 28
      ottilie: QUIIIEK! Hallo, ich!
      hop ottilie
      balduin: Zweimal messen, einmal nagen, wieder rückgängig machen. Neue Biberregel.
      hop balduin
      fx hearts 35.4 28
      wait 0.8`,
  },
  {
    id: 'hut', title: 'Der Hecht hat einen Hut', who: 'ottilie', hearts: { ottilie: 2 }, met: 5, at: [39.6, 44.2], gift: { kleeblatt: 2, muschel: 3 },
    note: 'Er ist da! Der Hecht! Am Steg! Mit MEINEM Hut! Komm, bevor er ihn anprobiert!', memory: 'Der Hecht trägt den Hut besser. Das haben alle zugegeben, sogar Ottilie.',
    script: `
      at ottilie 38 44 l
      at balduin 40.8 43.4 l
      at pip 41.4 44.6 l
      cam 37.6 43.6
      ottilie: Da! Siehst du die Blasen? Das ist er. Er atmet arrogant.
      fx splash 35.6 43.6
      prop hecht hecht 35.6 43.9
      sfx splash
      hop ottilie
      ottilie: DA IST MEIN HUT!
      balduin: Steht ihm.
      ottilie: Er steht MIR!
      balduin: Du hast doch schon einen auf.
      ottilie: Das ist der Ersatzhut. Der andere ist der HUT.
      go ottilie 37.2 43.8
      jump ottilie 36.4 44.4
      hide ottilie
      prop hecht
      fx splash 36.2 44.2
      sfx platsch
      wait 1.1
      fx splash 35 45
      sfx splash
      go pip 38.8 44.2
      wait 0.7
      fx splash 36 43.4
      sfx splash
      : Es wird sehr viel geplatscht. Jemand lacht. Vielleicht der Hecht.
      put ottilie 36.6 44.2 r
      jump ottilie 37.8 44
      fx splash 37.8 43.6
      ottilie: Also. Wir haben verhandelt.
      prop hecht hecht 35.6 43.9
      fx splash 35.6 43.7
      ottilie: Er behält ihn. Aber sonntags bekomme ich ihn zurück.
      ? Du hast ihn verschenkt? | Gibt es Hechte mit Sonntag?
      1> ottilie: Ausgeliehen! Sein Kopf wird kalt. Er hat ja kein Fell, der Arme.
      2> ottilie: Er hat genickt. Oder nach einer Fliege geschnappt. Beides gilt.
      look balduin d
      balduin: Ich baue ihm einen Haken. Für den Hut. Unter dem Steg.
      emo ottilie herz
      hop ottilie
      wait 0.8`,
  },
  {
    id: 'himmel', title: 'Etwas zum Festhalten', who: 'eulalia', hearts: { grabo: 3, eulalia: 1 }, met: 6, at: [58, 21.6], gift: { kristall: 2, sternkekse: 1 },
    note: 'Heute Nacht fallen Sterne. Grabo behauptet, er habe Husten. Hilfst du mir, ihn herauszulocken?', memory: 'Grabo hat zum ersten Mal die Sterne gezählt. Er kam bis elf.',
    script: `
      hour 22.2
      song nacht
      at eulalia 54.6 22.4 r
      at grabo 55.9 20.6 d
      at pip 57.5 23.6 l
      cam 57 21.6
      : Ihr wartet zusammen, bis es richtig dunkel ist.
      grabo: Husthust. Schade. Ich kann leider nicht raus. Husthust.
      eulalia: Du hast „Husthust“ gesagt, Grabo. Man hustet das nicht als Wort.
      emo grabo frage
      grabo: Da oben ist einfach so viel. Und nirgends ein Griff dran.
      ? (Ihm deine Pfote hinhalten) | (Dich neben ihn setzen)
      1> go pip 56.7 21.4
      1> grabo: Das ist … ja. Das ist ein guter Griff.
      2> go pip 56.7 21.2
      2> grabo: Du sitzt einfach da. Gut. Sitzen kann ich auch.
      follow pip grabo
      go grabo 56 23.2
      follow pip
      go pip 57.1 23.3
      go eulalia 54.6 23.4
      look grabo u
      look eulalia u
      wait 0.6
      fx star 55 19
      sfx fund
      grabo: Da hat was geblinkt! Links! Ich habe es gesehen! ICH!
      hop grabo
      fx star 58 18.6
      fx star 53.6 19.4
      wait 0.8
      eulalia: Man darf sich etwas wünschen. Nur nicht laut.
      fx star 56.6 18.4
      wait 0.9
      grabo: Eins. Zwei. … Elf. Mehr Finger habe ich gerade nicht.
      grabo: Eulalia? Sind das alles einzelne?
      eulalia: Ja. Und trotzdem sehen sie zusammen aus.
      look grabo pip
      grabo: Hm. So wie hier unten.
      fx star 57.4 18.8
      fx star 54.4 18.4
      fx hearts 56.4 21.8
      wait 1.6`,
  },
  {
    id: 'schnee', title: 'Grabo trifft immer', who: 'ottilie', season: 'winter', met: 7, at: [55, 34], weather: 'schnee', gift: { honigmilch: 2, eisblume: 1 },
    note: 'SCHNEE! Dorfplatz! Es gibt zwei Mannschaften, und eine davon ist nass!', memory: 'Die große Schneeballschlacht. Gewonnen hat Grabo. Er hat nach Gehör geworfen.',
    script: `
      at ottilie 51.4 33.4 r
      at bruno 50.6 32 r
      at wilma 51.6 34.8 r
      at gerlinde 58.6 32.2 l
      at balduin 57.7 33.8 l
      at grabo 58.8 35.6 l
      at eulalia 55 31.7 d
      at pip 54 36.6 u
      cam 55 33.4
      eulalia: Regel eins: nicht auf Bücher. Regel zwei: Es gibt keine Regel zwei.
      ottilie: LOS!
      song winter
      ball ottilie gerlinde
      gerlinde: Das … wagst … du!
      ball gerlinde bruno
      ball balduin ottilie
      hop ottilie
      bruno: Ich habe einen Schneeball gemacht. Er ist so schön rund. Ich kann ihn nicht werfen.
      ball balduin bruno
      bruno: Doch. Kann ich.
      ball bruno balduin
      ball wilma balduin
      wilma: Ha! Ich bin aus Wolle! Mir ist das alles völlig egal!
      grabo: Wo ist denn die andere Mannschaft? Ich sehe nur Weiß.
      ottilie: Hier drüben, Grabo!
      ball grabo ottilie
      ottilie: He!
      ball grabo ottilie
      grabo: Danke. Ich werfe dahin, wo es schimpft.
      ? (Grabo zielen helfen) | (Selbst einen werfen)
      1> go pip 57.6 35.8
      1> ball grabo wilma
      1> ball grabo bruno
      1> ball grabo eulalia
      1> eulalia: Ich bin SCHIEDSRICHTERIN!
      2> ball pip grabo
      2> grabo: Wer war das?
      2> wait 0.5
      2> grabo: Tippel, tippel, stolper. Pip!
      2> ball grabo pip
      ball eulalia gerlinde
      ball gerlinde eulalia
      ball ottilie balduin
      ball wilma grabo
      hop all
      wait 0.5
      : Danach sind alle nass, und niemand friert.
      bruno: Kakao? Ich habe Kakao gemacht. Für jeden zwei. Für mich drei.
      hop all
      fx hearts 55 33.4
      wait 1`,
  },
  {
    id: 'konzert', title: 'Das Leuchtorchester', who: 'eulalia', season: 'sommer', met: 7, at: [56.8, 33.4], weather: 'sonne', gift: { gartenlampe: 1, honig: 2 },
    note: 'Heute Abend spielen wir im Dunkeln. Bring keine Laterne mit, die Musiker sind empfindlich.', memory: 'Ihr habt zu zweit getanzt, und tausend kleine Lampen haben den Takt geblinkt.',
    script: `
      hour 21.6
      song nacht
      at balduin 51.6 32.4 r
      at grabo 51 34 r
      at eulalia 52.6 33.8 r
      at bruno 58.4 32.4 l
      at wilma 56.6 36.6 l
      at gerlinde 57.8 35.8 l
      at ottilie 56.8 32.2 l
      at pip 55 36.8 u
      cam 55 33.6
      eulalia: Meine Damen, meine Herren, meine Maus. Das Orchester stimmt noch.
      fx glow 53 32
      fx glow 57 33
      fx glow 55 34.6
      sfx fund
      grabo: Ich habe eine Pfanne mitgebracht. Als Instrument.
      balduin: Ich klopfe. Auf Holz. Beruflich.
      eulalia: Und … eins, zwei …
      song sommer
      fx glow 52 34.8
      fx glow 58 34.2
      fx glow 54 31.8
      hop balduin
      hop grabo
      fx note 51.4 31.4
      go bruno 56.4 34.2 &
      go wilma 57.3 34.6 &
      sync
      wilma: Bruno, das war mein Huf.
      bruno: Entschuldige. Ich tanze nicht oft. Ich tanze, glaube ich, gerade zum ersten Mal.
      dance bruno wilma
      ottilie: Und wer tanzt mit Pip?
      ? (Ottilie auffordern) | (Gerlinde auffordern)
      1> go pip 54.6 34.4 &
      1> go ottilie 55.4 34 &
      1> sync
      1> dance pip ottilie
      1> ottilie: Ich führe! Oder du! Oder der Fluss!
      2> go pip 54.6 34.4 &
      2> go gerlinde 55.4 34.8 &
      2> sync
      2> dance pip gerlinde
      2> gerlinde: Ich tanze nicht. Ich … schreite. Im Kreis. Mit dir.
      fx glow 53.6 35.4
      fx glow 56.2 32.6
      fx glow 58.6 33.2
      fx note 51.4 31.6
      hop balduin
      hop grabo
      wait 2.6
      fx glow 55 33
      fx hearts 55 33.4
      wait 2`,
  },
  {
    id: 'muetzen', title: 'Wilmas Modenschau', who: 'wilma', hearts: { wilma: 4 }, met: 7, at: [54, 35], gift: { stoffballen: 1, wolle: 3 },
    note: 'Meine neue Kollektion ist fertig! Um den Laufsteg habe ich Balduin gebeten. Es ist der Boden.', memory: 'Alle tragen Mützen mit Mausohrlöchern. Keiner von ihnen hat Mausohren.',
    script: `
      at wilma 52.4 32.4 r
      at bruno 50 33.6 r
      at grabo 50.4 31.4 r
      at gerlinde 50.2 34.8 r
      at balduin 58.8 32.4 l
      at ottilie 59.2 35.6 l
      at eulalia 57.4 36.2 l
      at pip 55 36.8 u
      cam 55 33.6
      wilma: Willkommen zur Mützenschau! Motto dieses Winters: „Ohren“.
      song fruehling
      hat bruno
      go bruno 55 33.4
      look bruno d
      hop bruno
      wilma: Bruno trägt das Modell „Pip“ in Übergröße. Zwei Löcher, sehr luftig.
      bruno: Es zieht ein bisschen. Aber freundlich.
      go bruno 57.6 32.6 &
      hat grabo
      go grabo 55 33.4
      wilma: Grabo trägt das Modell „Pip“. Er weiß es noch nicht.
      grabo: Warum ist es auf einmal warm?
      go grabo 57.4 34.1 &
      hat gerlinde
      go gerlinde 55 33.4
      gerlinde: Ich möchte betonen, dass ich das nur für die Haltung tue.
      hop gerlinde
      emo gerlinde stern
      ottilie: Wilma, sag mal. Wieso haben die alle Löcher für Ohren?
      look wilma d
      wilma: …
      wilma: Ich habe das Schnittmuster nach Pips Kopf gemacht. Und dann konnte ich nicht mehr aufhören.
      ? Sie sind wunderschön. | Ich fühle mich sehr gemeint.
      1> hop wilma
      1> wilma: Nicht wahr? Es gibt für jeden eine!
      2> emo wilma herz
      2> wilma: Du BIST ja auch gemeint, Kleines.
      hat all
      fx confetti 55 33
      sfx goal
      hop all
      eulalia: Faszinierend. Von oben sehen wir jetzt aus wie acht Mäuse.
      hop all
      fx hearts 55 33.6
      wait 1.4`,
  },
  {
    id: 'otto', title: 'Post, die selber kommt', who: 'ottilie', hearts: { ottilie: 4 }, wish: 'bruecke', met: 7, at: [51.5, 53], gift: { bernstein: 2, seepferdchen: 1 },
    note: 'Heute. HEUTE. Komm an den Strand. Ich kann nicht mehr schreiben, meine Pfoten zittern.', memory: 'Ottos Boot heißt „Ottilie“. Er hat es ihr nie geschrieben, weil es eine Überraschung sein sollte.',
    script: `
      at ottilie 52.4 54.2 d
      at bruno 55.4 53.4 d
      at pip 49.6 52.6 r
      prop boot boot 58.6 60.2
      cam 53 55
      song sommer
      ottilie: Siehst du was? Ich sehe nichts. Ich sehe was! Nein, das ist eine Welle.
      go ottilie 53.4 54.8
      go ottilie 51.6 54.8
      bruno: Sie läuft seit heute früh hin und her. Da ist schon eine Rille im Sand.
      go pip 50.4 54.2
      put otto 58.6 60 l
      ride otto boot
      fly boot 54.4 57.9 0
      sync
      emo ottilie frage
      ottilie: Das ist ein Boot. Da steht was drauf.
      ottilie: O. T. T. I. …
      : Auf dem Boot steht „Ottilie“.
      ride otto
      jump otto 53.4 56
      fx splash 53.6 56.6
      sfx splash
      otto: Na, Kleine? Hast du mir ein Stück Fluss aufgehoben?
      wait 0.7
      run ottilie 52.3 55.9
      fx hearts 53.1 54.4
      sfx heart
      hop ottilie
      hop otto
      ottilie: Du bist zu spät! Achteinhalb Jahre!
      otto: Ich weiß. Ich bin falsch abgebogen. Bei Norwegen.
      look otto pip
      otto: Und du bist die Maus. Sie schreibt mir seitenweise von dir. Kannst du inzwischen schwimmen?
      ? Mit Begeisterung! | Ich übe noch.
      1> otto: Ha! Genau so hat sie es geschrieben.
      2> otto: Das sage ich seit dreißig Jahren. Man fällt eben immer schöner hinein.
      ottilie: Bleibst du?
      look otto ottilie
      otto: Bis der Kuchen alle ist.
      bruno: Dann backe ich ab jetzt einfach immer weiter.
      hop bruno
      hop ottilie
      fx sparkle 53 54.4
      fx hearts 53 54.6
      wait 1.6`,
  },
  {
    id: 'foto', title: 'Alle auf ein Bild', who: 'eulalia', sum: 18, met: 7, cat: true, at: [55, 35.4], gift: { kristall: 3, erdbeerkuchen: 1, honigmilch: 1 },
    note: 'Ich habe einen Apparat gebaut, der Augenblicke festhält. Mir fehlt nur noch einer, der sich lohnt. Kommst du?', memory: 'Das Foto hängt jetzt in jedem Haus im Dorf. Alle haben die Augen zu, außer Grabo.',
    script: `
      hour 18.2
      at bruno 52.4 32.6 d
      at wilma 53.6 33.2 d
      at balduin 57.1 32.2 d
      at grabo 56.3 33.2 d
      at gerlinde 51.4 33.8 r
      at ottilie 57.5 33.2 d
      at eulalia 55.3 36.4 u
      at kruemel 51 35.4 r
      at pip 50.4 36.8 r
      prop kamera kamera 54.6 36.2
      cam 55 33.8
      eulalia: Näher zusammen. Noch näher. Bruno, du bist zur Hälfte nicht drauf.
      go bruno 52.9 32.4
      eulalia: Die andere Hälfte.
      go gerlinde 52.2 33.4
      gerlinde: Kinn hoch! Bauch rein! Atmen verschieben wir!
      ottilie: Mir juckt die Nase.
      balduin: Mir jetzt auch.
      wilma: Halt, halt! Da fehlt doch jemand. Genau in der Mitte!
      emo wilma herz &
      look bruno pip
      look wilma pip
      look balduin pip
      look grabo d
      look gerlinde pip
      look ottilie pip
      : Zwischen Wilma und Grabo ist ein Platz frei. Er ist ungefähr so breit wie eine Maus.
      go pip 53.2 35
      go pip 55 33.7
      look pip d
      look bruno d
      look wilma d
      look balduin d
      look gerlinde d
      look ottilie d
      go kruemel 54.2 34.4
      look kruemel d
      eulalia: Vollzählig. Jetzt muss ich nur noch selbst … Moment. Ich habe acht Sekunden!
      sfx tick
      run eulalia 56.9 34.4
      look eulalia d
      ? (Lächeln) | (Eine Grimasse schneiden)
      1> eulalia: Alle sagen „Rüüüübe“!
      2> ottilie: Pip macht eine Grimasse! Dann ich auch!
      hop pip
      fx flash 55 34
      sfx klick
      wait 0.7
      photo
      grabo: War es das schon? Ich habe nichts gesehen.
      balduin: Das ist das Bild vom Hof, Pip. Das für in hundert Jahren.
      hop all
      fx hearts 55 32.6
      fx confetti 55 33
      song titel
      wait 2`,
  },
];
export const story = (id: string) => STORIES.find((s) => s.id === id)!;

/** Season and day of the season. */
export const BIRTHDAY: Record<PersonId, [Season, number]> = { bruno: ['fruehling', 7], wilma: ['fruehling', 12], ottilie: ['sommer', 5], gerlinde: ['sommer', 11], balduin: ['herbst', 4], grabo: ['herbst', 8], eulalia: ['winter', 6] };
export const BIRTHDAY_THANKS: Record<PersonId, string> = {
  wilma: 'Du hast dir das GEMERKT? Ich trage es sonst als Zettel am Rücken, und trotzdem vergisst es jeder.', bruno: 'Heute? Ist das heute? Dann war der Kuchen, den ich gestern gegessen habe, ja für heute.', balduin: 'Geschenke packe ich mit den Zähnen aus. Nicht erschrecken. … Oh. Oh, Pip.',
  grabo: 'Es ist eingepackt! Ich fühle … Papier. Eine Schleife. Und dich, wie du auf und ab wippst.', gerlinde: 'Ich feiere keine Geburtstage. Ich … Moment. Nur kurz umdrehen, bitte. Ich habe Wind im Auge.', ottilie: 'GEBURTSTAG! Ich habe schon dreimal Geburtstag gehabt heute! Das ist das vierte und beste Mal!', eulalia: 'Rein rechnerisch bin ich heute genauso alt wie gestern plus eins. Aber es fühlt sich an wie plus zehn. Schöne zehn.',
};
