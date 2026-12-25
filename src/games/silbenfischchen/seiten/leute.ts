/** Everybody in the book. The order is the order of art/figuren.png. */
export const PEOPLE = ['silbe', 'eckbert', 'dackel', 'frage', 'ausruf', 'punkt', 'komma', 'klammer', 'gans'] as const;
export type Who = (typeof PEOPLE)[number];
export const NAME: Record<Who, string> = { silbe: 'Silbe', eckbert: 'Eckbert Eselsohr', dackel: 'Frau Bindestrich', frage: 'Fragolin', ausruf: 'Rufus', punkt: 'Punkt', komma: 'Komma', klammer: 'Klammer', gans: 'Gerda Gänsefuß' };

const asks = (t: string) => /^(wer|was|wen|wem|wo|wie|warum|wann|kann|darf|aber w|und w|aus w|in w|mit w|auf w)/i.test(t.split(/[.!?] /).at(-1)!);
/** Everybody talks the way their mark works. `t` comes without the last mark. */
export function say(who: Who, t: string): string {
  const end = asks(t) ? '?' : '.';
  switch (who) {
    case 'eckbert': return `${t}${end} Wenn es keine Umstände macht.`;
    case 'dackel': return `Guten-Tag-auch! ${t}${end}`;
    case 'frage': return `Hm? ${t}? Oder?`;
    case 'ausruf': return `${t.replace(/[.,?] /g, '! ').replace(/! ([a-zäöü])/g, (_, c: string) => `! ${c.toUpperCase()}`)}!!`;
    case 'punkt': return `${t}${end} Punkt.`;
    case 'komma': return `Ähm, also, warte: ${t}${end === '?' ? '?' : ','} äh, ja,`;
    case 'klammer': return `(Psst! ${t}${end})`;
    case 'gans': return `„${t}${end}“ Das hat schon Goethe gesagt.`;
    default: return `${t}${end}`;
  }
}

export interface Line { who: Who; look?: Look; text: string }
/** Frames per person in art/figuren.png. */
export type Look = 'da' | 'blink' | 'rede' | 'froh' | 'traurig' | 'schief';
export const LOOKS: Look[] = ['da', 'blink', 'rede', 'froh', 'traurig', 'schief'];
const scene = (s: string): Line[] => s.trim().split('\n').map((l) => { const [head, text] = [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()], [who, look] = head.trim().split(' '); return { who: who as Who, look: (look as Look) || 'rede', text }; });

export interface Chapter { name: string; sub: string; cast: Who[]; skill?: string; scenes: Partial<Record<number, Line[]>>; end: Line[] }
/** `scenes[n]` plays before page n (0-based), `end` after the last one. */
export const STORY: Chapter[] = [
  {
    name: 'Die Wiese', sub: 'Buchstaben tauschen', cast: ['punkt', 'ausruf', 'gans', 'punkt'],
    scenes: {
      0: scene(`
        ausruf: Aufwachen! Aufwachen! AUFWACHEN!!
        silbe blink: Hmmm. Noch fünf Seiten.
        punkt: Hier ist alles falsch. Punkt.
        silbe: Falsch? Was denn? Das ist doch mein Zuhause, das große alte Buch ganz hinten im Regal.
        punkt traurig: Ich hatte eine Biene. Jetzt habe ich eine Birne.
        silbe traurig: Oh. Und mein Bauch fühlt sich auch so komisch an. Da klappert was. Ist das ein E?
        ausruf froh: Dann setz es zurück! Los! Hopp!!`),
      5: scene(`
        gans: „Guten Tag“, sagt man. Ich bin Gerda, und ich zitiere nur.
        silbe: Wen zitierst du?
        gans froh: „Mich.“ Meistens. Sag, hast du die umgeknickten Ecken gesehen? In diesem Buch hat jede dritte Seite eine.
        silbe schief: Eselsohren? Wer macht denn so was?
        gans: „Ein Esel“, würde ich vermuten.`),
      9: scene(`
        ausruf: DA! Hinter der Hecke! Ein Schwanz mit Puschel!
        eckbert traurig: Ich bin gar nicht da.
        silbe: Halt! Bist du der, der die Ecken umknickt?
        eckbert: Das ist eine lange Geschichte. Und ich muss, ähm, weg.
        punkt: Verdächtig. Punkt.`),
    },
    end: scene(`
      punkt froh: Die Wiese stimmt wieder. Gut. Punkt.
      ausruf: Der Esel ist in die Küche gerannt! Hinterher!!
      silbe schief: Komisch. Er sah gar nicht böse aus. Eher müde.`),
  },
  {
    name: 'Die Küche', sub: 'Nägel im Papier', cast: ['klammer', 'gans', 'ausruf', 'klammer', 'punkt'],
    scenes: {
      0: scene(`
        klammer: (Pssst. Nicht so laut. Der Pudding schläft.)
        silbe: Wer spricht da so leise?
        klammer: (Klammer. Ich sage alles in Klammern. Dann stört es keinen.)
        silbe: Hast du hier einen Esel gesehen?
        klammer schief: (Ja. Er hat an der Suppe gerochen, geseufzt und eine Ecke umgeknickt.) (Danach fehlte im Rezept ein H.)
        silbe traurig: Davor oder danach?
        klammer: (Hm.) (Gute Frage.)`),
      4: scene(`
        ausruf froh: Ich hab geholfen! Ich hab die Buchstaben FESTGENAGELT!!
        silbe: Rufus! Warum denn?
        ausruf: Damit keiner mehr einen klaut! Schlau, oder?
        silbe schief: Ganz toll. Jetzt komm ich an die auch nicht mehr heran.`),
      9: scene(`
        gans traurig: „Der Hauptgang ist eine Katastrophe.“ Kochbuch, Seite zwanzig.
        eckbert: Fangt bei der KANNE an. Nein. Vergesst es. Ich habe nichts gesagt.
        silbe: War das gerade ein Tipp? Vom Esel?`),
    },
    end: scene(`
      klammer froh: (Hurra.) (Das war ein lautes Hurra.)
      silbe: Eckbert hat uns geholfen. Schurken helfen doch nicht!
      gans: „Trau keinem mit weichen Ohren.“ Das ist von mir.
      klammer: (Er ist zum Hafen. Mit einem Koffer voller Büroklammern.)`),
  },
  {
    name: 'Der Hafen', sub: 'Dazwischen und weggeknabbert', skill: 'grow', cast: ['komma', 'punkt', 'klammer', 'komma', 'gans'],
    scenes: {
      0: scene(`
        komma: Ahoi, also, hallo, ich bin Komma, und ich wollte nur sagen,
        silbe: Ja?
        komma schief: ach so, ja, ich komme immer dazwischen, das ist mein Beruf,
        silbe: Dazwischen? Zwischen zwei Buchstaben passt noch einer?
        komma froh: klar, man muss nur ein bisschen schieben, probier mal,
        silbe froh: Und wenn einer zu viel ist, knabber ich ihn einfach weg!`),
      5: scene(`
        komma: übrigens, nachts hab ich was gehört, so ein Knuspern,
        silbe: Ein Knuspern?
        komma traurig: ja, und morgens fehlte dem SEGEL ein S, dabei war der Esel da längst, äh,
        silbe schief: Längst was? Komma! Mach den Satz fertig!
        komma: das kann ich nicht,`),
      9: scene(`
        eckbert: Kommt nicht näher. Hier ist es glatt.
        silbe: Warum läufst du immer weg?
        eckbert traurig: Weil ihr immer rennt. Und weil ich nicht lügen kann. Und weil ich jemandem etwas versprochen habe.
        ausruf: DAS SCHIFF LEGT AB!!`),
    },
    end: scene(`
      komma: er ist weg, Richtung Wald, und er hat das hier verloren,
      silbe: Einen Zettel. „Seite 31, fehlt ein S. Seite 32, fehlt ein R.“ Das ist ja eine Liste.
      punkt: Beweisstück. Punkt.
      silbe schief: Aber wenn er die Buchstaben klaut, warum schreibt er dann auf, wo sie fehlen?`),
  },
  {
    name: 'Der Nachtwald', sub: 'Fragezeichen, die alles sein können', cast: ['frage', 'komma', 'gans', 'frage', 'punkt'],
    scenes: {
      0: scene(`
        frage: Wer bist du? Wo kommst du her? Magst du Käse?
        silbe: Silbe. Aus dem Buch. Und ja.
        frage froh: Darf ich mitkommen? Ich bin Fragolin? Ich weiß fast nichts, aber ich frage gut?
        silbe: Dann frag dich mal, wer die Buchstaben klaut.
        frage schief: Wer hat denn Zähnchen? Und wer ist nachts wach?
        silbe: Hm. Eulen?
        frage froh: Magst du ein Fragezeichen von mir? Es ist noch nichts? Es kann alles werden? Aber nur einmal?
        silbe froh: Ein Buchstabe, der sich noch nicht entschieden hat! Her damit.`),
      5: scene(`
        frage: Darf ich was fragen?
        silbe: Du machst doch nichts anderes.
        frage: Wo waren die Buchstaben, bevor du sie zurückgesetzt hast?
        silbe: Na, in meinem Bauch.
        frage schief: Und wie sind sie da hineingekommen?
        silbe traurig: Das ist eine sehr gemeine Frage.`),
      9: scene(`
        silbe blink: Ich bin so müde. Nur ganz kurz die Augen zu.
        komma: da, da ist es wieder, das Knuspern, ganz nah,
        silbe: Was? Wo? Ich hab nichts gehört, ich hab geschlafen!
        frage: Bist du sicher? Ganz sicher?`),
    },
    end: scene(`
      gans: „Es war der Esel.“ Das steht hier. Ich hab es eben hingeschrieben.
      silbe: Ich hab ein T zwischen den Zähnen.
      frage: Ist das nicht seltsam?
      silbe: Vom Abendbrot. Bestimmt. Kommt, da vorne leuchtet etwas!`),
  },
  {
    name: 'Der Jahrmarkt', sub: 'Schütteln, bis es passt', skill: 'shake', cast: ['ausruf', 'gans', 'frage', 'komma', 'klammer'],
    scenes: {
      0: scene(`
        ausruf froh: DER BUCHSTABENSCHÜTTLER!! Einsteigen! Festhalten!
        silbe: Was macht der?
        ausruf: Er schüttelt ein Wort, bis alles woanders sitzt! Aus NAGEL wird ANGEL! Aus mir wird schlecht!
        silbe froh: Ohne einen einzigen Buchstaben zu essen! Mein Bauch sagt danke.`),
      5: scene(`
        klammer: (Ich habe Zuckerwatte.) (Willst du?)
        silbe: Lieber nicht. Wenn ich viel esse, schlafe ich unruhig.
        klammer schief: (Wie unruhig?)
        silbe traurig: Ich wache manchmal woanders auf. Auf anderen Seiten. Mit Krümeln am Mund.
        klammer: (Oh.) (Krümel wovon?)`),
      9: scene(`
        ausruf: Da oben! Auf dem Riesenrad!
        eckbert: Schüttelt das nicht so! Mir wird ganz eselig!
        silbe: Komm runter und erklär uns die Ecken!
        eckbert traurig: Wenn ich es erkläre, wird jemand sehr traurig sein. Und das will ich nicht.`),
    },
    end: scene(`
      gans froh: „Gefangen!“ Die Burgwache hat ihn. Morgen ist Gericht.
      frage: Wer wird denn traurig?
      silbe schief: Das hat er nicht gesagt. Aber er hat mich dabei angesehen.`),
  },
  {
    name: 'Die Burg', sub: 'Zitieren mit Gänsefüßchen', cast: ['gans', 'klammer', 'ausruf', 'punkt', 'frage'],
    scenes: {
      0: scene(`
        gans: „Ruhe!“ Ich bin heute Richterin. Ich habe die passende Perücke, nämlich mich.
        punkt: Der Esel hat Ecken geknickt. Punkt.
        eckbert traurig: Das stimmt. Alle. Dreiundsiebzig ungefähr.
        silbe: Aber die Buchstaben?
        eckbert: Dazu sage ich nichts.
        silbe: Frau Richterin, uns fehlen welche für die Beweise. Alle Buchstaben gibt es nur einmal!
        gans froh: „Dann zitiere ich sie.“ Wo ich meine Füßchen hinsetze, steht alles noch einmal.`),
      5: scene(`
        silbe: Eckbert? Ich bin es. Ich hab dir einen Keks durchs Gitter geschoben.
        eckbert froh: Ein Butterkeks. Mit Buchstaben drauf. Du hast sie gar nicht abgeknabbert.
        silbe schief: Warum sollte ich?
        eckbert: Nur so. Schläfst du gut in letzter Zeit?`),
      9: scene(`
        gans: „Das Urteil!“ Der Esel muss auf den höchsten Berg und dort nachdenken.
        silbe: Das ist gemein! Wir wissen doch gar nicht, ob er es war!
        eckbert: Lass gut sein, kleines Fischchen. Oben ist die Luft gut. Und man sieht jede Seite.`),
    },
    end: scene(`
      punkt traurig: Er ist fort. Und heute Nacht fehlte wieder ein B. Punkt.
      frage: Obwohl er weg ist?
      ausruf: Dann war er es NICHT?!
      silbe: Wir holen ihn zurück. Sofort. Und Schal nicht vergessen!`),
  },
  {
    name: 'Das Schneegebirge', sub: 'Zusammenkleben', skill: 'glue', cast: ['dackel', 'komma', 'ausruf', 'dackel', 'frage'],
    scenes: {
      0: scene(`
        dackel froh: Guten-Tag-auch! Frau Bindestrich mein Name. Ich verbinde.
        silbe: Verletzte?
        dackel: Wörter, Schätzchen! Nimm ein EIS und einen BERG. Einmal lang machen, zack: Eis-Berg!
        silbe froh: Das geht einfach so?
        dackel: Bei mir geht alles zusammen. Und mit der Schere geht es wieder auseinander, falls man sich verkracht.`),
      5: scene(`
        dackel: Der Esel? Der war hier. Hat mir geholfen, den Schlitten zu flicken. Ein lieber Kerl.
        komma traurig: und wir haben ihn, also, wir haben ihn einfach,
        dackel: Dann sagt ihr eben Entschuldigung. Das ist auch so ein Klebewort.`),
      9: scene(`
        silbe: Eckbert! Wir sind da! Es tut uns leid!
        eckbert: Ihr seid den ganzen Berg heraufgekommen? Zu Fuß? Du hast ja so kurze Beine.
        silbe traurig: Bitte sag mir, wer es ist. Ich glaube, ich weiß es schon.
        eckbert: Dann schlaf heute Nacht hier. Ich bleibe wach. Und morgen schauen wir es uns zusammen an.`),
    },
    end: scene(`
      dackel: So, alle in die Hütte. Kakao-mit-Sahne für jeden.
      silbe blink: Ich hab ein bisschen Angst vor dem Einschlafen.
      eckbert froh: Ich sitze daneben. Und ich habe sehr große Ohren.`),
  },
  {
    name: 'Der Traum', sub: 'Alles auf einmal', cast: ['frage', 'dackel', 'eckbert', 'gans', 'komma', 'klammer'],
    scenes: {
      0: scene(`
        silbe schief: Bin ich das? Da hinten läuft ein kleines Fischchen mit geschlossenen Augen.
        frage: Träumst du? Oder träumt es dich?
        silbe: Es schnuppert an einem S. Es macht den Mund auf. Oh nein.`),
      5: scene(`
        silbe traurig: Ich war es. Jede Nacht. Ich hab im Schlaf an euch allen geknabbert.
        eckbert: Und jede Nacht bin ich hinterhergelaufen und habe die Ecke umgeknickt. Damit wir wiederfinden, wo etwas fehlt.
        silbe traurig: Du hast alle glauben lassen, du wärst es.
        eckbert: Du hast so schön geschlafen. Da weckt man niemanden mit so etwas.`),
      9: scene(`
        silbe: Ich will alles wieder zurücksetzen. Jeden einzelnen Buchstaben. Hilfst du mir?
        eckbert froh: Ich halte die Ecke. Du setzt.`),
    },
    end: scene(`
      silbe traurig: Ich muss euch etwas sagen. Ich bin der Buchstabendieb. Es tut mir so leid.
      punkt: Wissen wir. Punkt.
      silbe: Was?
      klammer: (Du hast ein Q im Schal.) (Seit Dienstag.)
      gans froh: „Ohne dich hätte ich nie erfahren, dass in jeder HOSE eine ROSE steckt.“ Das ist von allen.
      ausruf froh: UND ES WAR DAS BESTE ABENTEUER ALLER SEITEN!!
      dackel: Und Eckbert bekommt eine Entschuldigung-mit-Kuchen.
      eckbert froh: Mit Buchstaben drauf?
      silbe froh: Mit allen. Und von jetzt an stellst du mir abends einen Keks hin.
      komma: Ende,
      punkt froh: Nein. Ende. Punkt.`),
  },
  {
    name: 'Der Anhang', sub: 'Für ganz harte Nüsse', cast: ['eckbert', 'dackel', 'frage', 'ausruf', 'punkt', 'komma', 'klammer', 'gans'],
    scenes: {
      0: scene(`
        eckbert: Du hast so viele von meinen Ohren gefunden. Dann darfst du auch das hier sehen.
        silbe: Noch mehr Seiten? Ganz hinten, hinter dem Ende?
        eckbert: Der Anhang. Den liest sonst nie jemand. Hier wohnen die schweren Wörter.
        silbe froh: Mein Bauch ist bereit!`),
    },
    end: scene(`
      eckbert froh: Das hat vor dir noch niemand geschafft. Nicht einmal der Autor.
      silbe froh: Und was kommt jetzt?
      eckbert: Jetzt klappt man das Buch zu. Und fängt von vorne an. So ist das mit guten Büchern.`),
  },
];
