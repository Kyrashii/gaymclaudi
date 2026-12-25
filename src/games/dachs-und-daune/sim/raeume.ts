import type { Ort, Punkt } from './typen';

export interface Licht { at: Punkt; r: number; farbe: string; kraft: number; flackern?: number }
export interface Raum { name: string; draussen?: boolean; schnee?: boolean; lampen: Licht[]; nebenbei: { at: Punkt; mass: [number, number]; text: string }[] }
const warm = '#ffd08a', feuer = '#ff9a4a', kalt = '#a9c4ff';

/** What every room has to say, whatever the case. */
export const RAEUME: Record<Ort, Raum> = {
  buero: {
    name: 'Detektei', lampen: [{ at: [2.5, 2.6, -2], r: 95, farbe: warm, kraft: 0.7 }, { at: [8.8, 1.2, -2], r: 85, farbe: feuer, kraft: 0.7, flackern: 0.12 }, { at: [-5.4, 4.8, -3], r: 90, farbe: kalt, kraft: 0.3 }],
    nebenbei: [
      { at: [-6.9, 1.3, -0.6], mass: [2.6, 2.6], text: `dachs: Mein Sessel. Darin habe ich schon Fälle gelöst, die noch gar nicht passiert waren.` },
      { at: [8.8, 1.8, -2.8], mass: [1.6, 3], text: `daune: Der Kessel summt.\ndachs froh: Er denkt nach. Genau wie wir.` },
      { at: [0.2, 2.2, -2.1], mass: [1.4, 1], text: `daune: Auf der Schreibmaschine klemmt das E.\ndachs: Drum schribn wir kurz Brichte.` },
    ],
  },
  baeckerei: {
    name: 'Backstube', lampen: [{ at: [-4.4, 7.8, -1], r: 110, farbe: warm, kraft: 0.45 }, { at: [3.4, 7.8, -1], r: 110, farbe: warm, kraft: 0.45 }, { at: [-0.4, 2, -2.8], r: 100, farbe: feuer, kraft: 0.75, flackern: 0.1 }],
    nebenbei: [
      { at: [-0.4, 1.9, -2.8], mass: [1.8, 1.7], text: `daune: Der Ofen ist warm wie eine Kuscheldecke.\ndachs: Riech mal. Zimt. Und ein klein wenig Geheimnis.` },
      { at: [3.9, 3.6, -3.3], mass: [3, 4], text: `daune: Brote, Brote, Törtchen, Brote …\ndachs verlegen: Ich zähle auch gerade. Aber aus anderen Gründen.` },
      { at: [9, 0.7, 1.8], mass: [1.4, 1.6], text: `daune: Ein Sack Mehl. Er ist größer als ich.` },
      { at: [-3.5, 1.7, 2.7], mass: [1.2, 0.8], text: `- Eine Schüssel voll Mehl. Daune niest beinahe hinein.` },
    ],
  },
  marktplatz: {
    name: 'Marktplatz', draussen: true, lampen: [{ at: [-6.6, 3.9, -1.4], r: 100, farbe: warm, kraft: 0.6 }, { at: [6.7, 3.9, -1.4], r: 100, farbe: warm, kraft: 0.6 }, { at: [0.1, 4.4, -3.8], r: 90, farbe: warm, kraft: 0.35 }],
    nebenbei: [
      { at: [0.2, 1.8, -0.9], mass: [3.4, 3], text: `daune: Der Fisch im Brunnen spuckt.\ndachs: Er ist aus Stein. Er darf das.` },
      { at: [0.1, 6.1, -4], mass: [2, 2], text: `dachs: Die Rathausuhr geht seit elf Jahren drei Minuten vor. Deshalb sind hier alle so pünktlich.` },
      { at: [3.4, 0.5, -1.6], mass: [2, 1.2], text: `daune: Kürbisse! Einer guckt mich an.\ndachs: Das ist ein Astloch. Kürbisse haben … Moment. Kürbisse haben keine Astlöcher.` },
      { at: [-4.4, 1, -1.2], mass: [2.6, 1.2], text: `- Auf der Bank steht: „Hier saß 1. Schorsch, 2. Schorsch, 3. Schorsch.“` },
    ],
  },
  waschsalon: {
    name: 'Waschsalon', lampen: [{ at: [-3.3, 6.2, -3], r: 110, farbe: '#ffe6b8', kraft: 0.4 }, { at: [-2.2, 1.1, -2], r: 50, farbe: '#8fd0ff', kraft: 0.4 }],
    nebenbei: [
      { at: [-6.9, 1.2, -2.6], mass: [2, 2.4], text: `daune: Die Maschine heißt Gerda. Steht hier.\n- Auf den anderen steht Berta, Herta und Kevin.` },
      { at: [-7.6, 1, 2.9], mass: [2.4, 2], text: `daune froh: Ein Berg aus Handtüchern! Darf ich …\ndachs: Nein.\ndaune traurig: Ich habe doch noch gar nicht gesagt, was.` },
      { at: [7.8, 3.4, -3.4], mass: [2.8, 3], text: `- Handtücher, nach Farbe, Größe und Laune sortiert.` },
      { at: [8.3, 2.3, -1.4], mass: [1.2, 1], text: `- Die Kasse klingelt nur montags. Dafür dann den ganzen Tag.` },
    ],
  },
  garten: {
    name: 'Hannos Garten', draussen: true, lampen: [],
    nebenbei: [
      { at: [-5.6, 2.6, -3.4], mass: [6, 3.4], text: `daune: Drinnen ist es warm wie im Sommer.\ndachs: Hier überwintert Hannos gute Laune.` },
      { at: [-1.9, 2.4, -2.3], mass: [2.2, 2.4], text: `daune schreck: Der Mann bewegt sich nicht!\ndachs: Eine Vogelscheuche, Daune.\ndaune: Puh. Also … ICH hatte keine Angst. Ich bin ja kein Vogel.\ndachs denkt: …` },
      { at: [8.3, 0.6, -1.3], mass: [2, 1.4], text: `- Zwei Kürbisse. Der große heißt Horst, der kleine auch.` },
      { at: [-6.3, 0.5, -1], mass: [4.6, 1], text: `daune: Salat in Reih und Glied. Als ob er gleich losmarschiert.` },
    ],
  },
  theater: {
    name: 'Theater', lampen: [{ at: [-3.2, 0.3, 4], r: 100, farbe: warm, kraft: 0.45 }, { at: [3.2, 0.3, 4], r: 100, farbe: warm, kraft: 0.45 }, { at: [-1.6, 6.5, -3], r: 80, farbe: '#ffe9a0', kraft: 0.5 }, { at: [5.8, 2.4, -2], r: 55, farbe: '#fff0c0', kraft: 0.6 }],
    nebenbei: [
      { at: [-1.6, 6.4, -3.3], mass: [2.4, 2.4], text: `daune: Der Mond ist aus Pappe.\ndachs: Psst. Er weiß es nicht.` },
      { at: [-4.6, 2, -2.8], mass: [2.6, 3.4], text: `- Hinter der Hauswand ist nichts. Davor steht: „Bitte nicht klingeln, Kulisse.“` },
      { at: [8.4, 4, 1], mass: [2.2, 6], text: `daune: Samt! Fühlt sich an wie eine Katze.\ndachs: Sag das bitte nicht vor Kasimir.` },
      { at: [3.9, 2.9, -2.7], mass: [2, 2.2], text: `- Ein Baum aus Sperrholz. Jemand hat ein Herz hineingeritzt: „K. + K.“ Beide K sind Kasimir.` },
    ],
  },
  unterbuehne: {
    name: 'Unter der Bühne', lampen: [{ at: [2.2, 7, -1], r: 130, farbe: warm, kraft: 0.75, flackern: 0.05 }, { at: [-5.6, 8.5, -2], r: 110, farbe: '#ffe9b0', kraft: 0.55 }],
    nebenbei: [
      { at: [-1.1, 2.2, -3], mass: [2.4, 2.4], text: `- Das große Rad zieht den Vorhang auf. Es quietscht in F-Dur.` },
      { at: [7.9, 1.2, -2.5], mass: [2.4, 2.6], text: `daune: Ein Ersatzmond! Falls der erste krank wird.` },
      { at: [5.4, 1.8, -3], mass: [1.2, 2.2], text: `daune schreck: Ein Gesicht!\ndachs: Die Königin aus „Hamsterlet“. Tolles Stück. Sehr viele Backen.` },
      { at: [-5.6, 4.5, -2.2], mass: [1.8, 7], text: `- Die Leiter führt hinauf zur Klappe. Oben scheint die Bühne.` },
    ],
  },
  speisewagen: {
    name: 'Speisewagen', lampen: [{ at: [-6.6, 2.2, -2.4], r: 75, farbe: warm, kraft: 0.7 }, { at: [-2.2, 2.2, -2.4], r: 75, farbe: warm, kraft: 0.7 }, { at: [2.2, 2.2, -2.4], r: 75, farbe: warm, kraft: 0.7 }, { at: [7.6, 4, -3], r: 95, farbe: '#ffe0a0', kraft: 0.6 }],
    nebenbei: [
      { at: [6.8, 3.2, -3], mass: [1.4, 1.4], text: `daune: Tomatensuppe! Riecht nach Sommerferien.` },
      { at: [-6.6, 4.3, -3.8], mass: [2.6, 2.6], text: `- Draußen fliegt die Nacht vorbei. Ein Stern fährt ein Stück mit.` },
      { at: [8.4, 3, -3], mass: [1, 0.8], text: `- Ein Brötchen. Auf dem Schild steht: „Letztes Brötchen vor Nebelhafen.“` },
      { at: [2.2, 1.8, -2.6], mass: [2, 1], text: `daune: Die Lampen haben Hütchen auf. Damit sie im Zug nicht frieren?` },
    ],
  },
  schlafwagen: {
    name: 'Schlafwagen', lampen: [{ at: [-5.3, 6, -2.2], r: 95, farbe: warm, kraft: 0.6 }, { at: [2.9, 6, -2.2], r: 100, farbe: warm, kraft: 0.7 }, { at: [9.2, 2.8, -3], r: 60, farbe: warm, kraft: 0.4 }],
    nebenbei: [
      { at: [-7.4, 1.3, -3], mass: [3.2, 1.2], text: `daune: Wenn ich mich hier reinlege, bin ich weg.\ndachs: Eingeschlafen?\ndaune: Nein, richtig weg. Das Kissen ist größer als ich.` },
      { at: [-3.2, 4.5, -3], mass: [3.2, 1.2], text: `- Hier schläft der Herr Dachs. Am Bett hängt ein Schild: „Bitte leise schnarchen.“ Er hat es selbst geschrieben.` },
      { at: [6.4, 6.6, -3.6], mass: [4, 0.9], text: `- Koffer, Koffer und ein Beutel. Der Beutel atmet. Nein. Doch nicht.` },
    ],
  },
  hafen: {
    name: 'Nebelhafen', draussen: true, lampen: [{ at: [-6.6, 7.6, -4], r: 90, farbe: '#ffe9a8', kraft: 0.4 }],
    nebenbei: [
      { at: [7.8, 2.6, -2.8], mass: [3.2, 4], text: `daune: Fischbrötchen ohne Fisch.\ndachs: Der Fisch hat gekündigt. Jetzt verkauft er sie selbst.` },
      { at: [-8.2, 0.8, 3.1], mass: [2.6, 1.6], text: `- Auf dem Rettungsring steht „Nebelhafen“. Falls man vergisst, wo man untergeht.` },
      { at: [2.6, 2.6, -4.2], mass: [4.6, 3], text: `daune: Die Dicke Berta sitzt fest wie Kuchen in der Form.\ndachs: Bei Flut kommt sie frei. Zum Glück ist niemandem etwas passiert.` },
    ],
  },
  leuchtturm: {
    name: 'Leuchtturm', lampen: [{ at: [0, 3.8, -1.4], r: 170, farbe: '#ffe6a0', kraft: 0.75 }],
    nebenbei: [
      { at: [-5.4, 2.4, -2.6], mass: [2, 2.6], text: `daune: Ich sehe … einen Fleck!\ndachs: Das ist dein Schnabel, Daune. Du stehst auf der falschen Seite.` },
      { at: [-8.6, 3.9, -3.6], mass: [1.4, 1], text: `- „Licht an, Licht aus. Mein Leben als Leuchtturm.“ Band 1 bis 5.` },
      { at: [-7.3, 0.6, 0.8], mass: [2.2, 1.6], text: `daune: 199 Stufen. Ich habe gezählt. Bis 30. Dann hat der Herr Dachs mich getragen.` },
    ],
  },
  werkstatt: {
    name: 'Werkstatt', lampen: [{ at: [-7, 7.6, -1.2], r: 120, farbe: warm, kraft: 0.5 }, { at: [1, 7.6, -1.2], r: 120, farbe: warm, kraft: 0.5 }],
    nebenbei: [
      { at: [-6.9, 5.4, -3.8], mass: [4, 2.4], text: `- Für jedes Werkzeug ist ein Umriss gemalt. Einer sieht aus wie ein Butterbrot.` },
      { at: [3.9, 6.2, -3.8], mass: [1.6, 2], text: `daune: Ein Bauplan! Kreis, Strich, Strich.\ndachs: Das ist der Bauplan für ein Spiegelei.` },
      { at: [9, 3, -3], mass: [1.2, 5], text: `- Eine Leiter. Auf der obersten Sprosse liegt Staub, auf den anderen nicht.` },
      { at: [-8.7, 1, 3.2], mass: [1.8, 1.8], text: `daune: Ein Reifen! Wofür?\ndachs: Finja sagt, das weiß man bei Reifen immer erst hinterher.` },
    ],
  },
  troedel: {
    name: 'Trödelladen', lampen: [{ at: [-1, 8.2, -0.8], r: 150, farbe: warm, kraft: 0.6, flackern: 0.05 }, { at: [-4.7, 4.3, -3], r: 90, farbe: '#ffe6c0', kraft: 0.35 }],
    nebenbei: [
      { at: [6.1, 3, -3.2], mass: [1.3, 5], text: `- Die Standuhr tickt nur, wenn man hinsieht.` },
      { at: [8.4, 6, -3.8], mass: [1.8, 2.4], text: `daune froh: Oh, ein schickes Bild von einer Ente!\ndachs: Das ist ein Spiegel.\ndaune froh: Sag ich doch.` },
      { at: [8.5, 2.2, -3], mass: [1.9, 3], text: `- Das Grammophon spielt „Der Schwan“. Rückwärts heißt das Lied „Nawhcs Red“ und ist ein Schlager.` },
      { at: [9, 1, 3], mass: [1.4, 2], text: `- Eine Vase aus der Zeit, als Vasen noch Vasen waren.` },
    ],
  },
  bibliothek: {
    name: 'Bibliothek', lampen: [{ at: [-1.6, 7.6, -1.2], r: 120, farbe: warm, kraft: 0.5 }, { at: [5.5, 7.6, -1.2], r: 120, farbe: warm, kraft: 0.5 }, { at: [8, 2.5, -1], r: 60, farbe: '#bfe8a8', kraft: 0.35 }, { at: [2, 5.6, -3.5], r: 90, farbe: '#ffe6b8', kraft: 0.35 }],
    nebenbei: [
      { at: [-7.7, 5, -3.3], mass: [3.4, 6], text: `daune: Hier steht „Wie man flüstert“. Der Titel ist ganz klein gedruckt.` },
      { at: [2, 5.6, -3.8], mass: [3.4, 3.4], text: `- Durch das runde Fenster fällt Nachmittag auf das Lesesofa.` },
      { at: [-8.7, 0.8, 3.1], mass: [1.6, 1.8], text: `- Ein Stapel zum Zurückstellen. Zuoberst: „Ordnung halten, Band 2“. Band 1 fehlt.` },
      { at: [-5.6, 4, -2.4], mass: [1.2, 6], text: `dachs: Finger weg von der Rollleiter, Daune.\ndaune traurig: Ich wollte nur einmal sausen.\ndachs verlegen: Ich auch. Früher. Reden wir nicht darüber.` },
    ],
  },
  wintermarkt: {
    name: 'Marktplatz', draussen: true, schnee: true, lampen: [{ at: [-6.6, 3.9, -1.4], r: 105, farbe: warm, kraft: 0.65 }, { at: [6.7, 3.9, -1.4], r: 105, farbe: warm, kraft: 0.65 }, { at: [2, 3, -1], r: 110, farbe: '#ffc0a0', kraft: 0.4, flackern: 0.05 }, { at: [0.1, 4.4, -3.8], r: 80, farbe: warm, kraft: 0.3 }],
    nebenbei: [
      { at: [-0.4, 6.1, -4], mass: [1.6, 1.6], text: `daune: Die Rathausuhr hat eine Mütze aus Schnee auf.\ndachs: Drei Minuten vor, und trotzdem gut angezogen.` },
      { at: [2.0, 2.4, -1.4], mass: [3.4, 3.6], text: `daune: Der Baum ist höher als ein Haus!\n- Ganz unten hängt eine Kugel, in der man sich spiegeln kann. Daune sieht darin aus wie eine Birne.` },
      { at: [-4.4, 1, -1.2], mass: [2.6, 1.2], text: `- Auf der Bank liegt Schnee. Nur an einer Stelle nicht. Die Stelle hat ungefähr die Form von Schorsch.` },
      { at: [-4.2, 2.8, -3.6], mass: [3.4, 1], text: `daune: Es riecht nach Zimt!\ndachs froh: Dagegen kann man leider nicht ermitteln.` },
    ],
  },
  eissee: {
    name: 'Eissee', draussen: true, schnee: true, lampen: [{ at: [-4.6, 3.6, -2], r: 105, farbe: warm, kraft: 0.65 }, { at: [6, 2.6, -2.6], r: 115, farbe: warm, kraft: 0.6, flackern: 0.04 }],
    nebenbei: [
      { at: [6, 3, -2.8], mass: [3.2, 1.2], text: `daune: Schlittschuhe in Größe 3! Die passen mir!\n- In Größe 3 passt Daune mit beiden Füßen in einen.` },
      { at: [-7.8, 2.4, -3], mass: [2.6, 4], text: `- Eine Tanne. Sie trägt so viel Schnee, dass sie beim Atmen aufpassen muss.` },
      { at: [-6.2, 0.5, -0.9], mass: [3, 1], text: `daune: Im Sommer springt man hier rein.\ndachs: Im Winter springt man hier drauf. Das ist ein großer Unterschied.` },
      { at: [-8.8, 1.2, 3.8], mass: [2, 2.2], text: `- Rohrkolben. Sie sehen aus wie Würstchen am Spieß. Fridolin hat das nachgeprüft.` },
    ],
  },
  postamt: {
    name: 'Postamt', lampen: [{ at: [-2.4, 7.6, -0.8], r: 120, farbe: warm, kraft: 0.5 }, { at: [5, 7.6, -0.8], r: 120, farbe: warm, kraft: 0.5 }, { at: [-5.1, 1.3, -1.4], r: 95, farbe: feuer, kraft: 0.8, flackern: 0.12 }],
    nebenbei: [
      { at: [1.0, 4.6, -3.5], mass: [6, 3.6], text: `daune: So viele Fächer! In einem wohnt ein Käsebrot.\n- Auf dem Fach steht: „Unzustellbar, seit Dienstag.“` },
      { at: [1.0, 7.6, -3.7], mass: [1.6, 1.2], text: `- Das alte Posthorn. Fridolin darf nur noch an Feiertagen blasen. Darauf haben sich alle Nachbarn geeinigt.` },
      { at: [-3.7, 1.8, 2.8], mass: [1.2, 1.2], text: `daune: Ich wiege genau einen großen Brief!\ndachs denkt: Bitte zurück an den Absender.` },
      { at: [-3.2, 5.7, -3.8], mass: [1.6, 1.4], text: `- Eine Weltkarte. Unterlaub ist genau in der Mitte. Fridolin hat sie selbst gemalt.` },
    ],
  },
};
export const IN: Record<Ort, string> = { buero: 'In der Detektei', baeckerei: 'In der Backstube', marktplatz: 'Auf dem Marktplatz', waschsalon: 'Im Waschsalon', garten: 'In Hannos Garten', theater: 'Oben im Theater', unterbuehne: 'Unter der Bühne', speisewagen: 'Im Speisewagen', schlafwagen: 'Im Schlafwagen', hafen: 'Am Hafen', leuchtturm: 'Im Leuchtturm', werkstatt: 'In der Werkstatt', troedel: 'Im Trödelladen', bibliothek: 'In der Bibliothek', wintermarkt: 'Auf dem Marktplatz', eissee: 'Am Eissee', postamt: 'Im Postamt' };
