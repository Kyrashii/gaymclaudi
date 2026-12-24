import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'gespenst', titel: 'Das Gespenst singt schief', zeile: 'Im Theater heult es, jeden Abend um acht', zeit: 'abend', orte: ['theater', 'unterbuehne'], start: 'theater',
  dachs: { theater: [-8.0, 1.6], unterbuehne: [-7.4, 1.2] }, dunkel: { unterbuehne: 'licht' },
  auftakt: `
kasimir schreck: Endlich! Herr Dachs! In meinem Theater SPUKT es!
dachs: Guten Abend, Kasimir. Seit wann denn?
kasimir: Seit drei Tagen! Jeden Abend um acht, mitten in der Probe! Huuuuu-uuuu! Aus den Wänden!
daune verlegen: Aus … aus den Wänden?
kasimir traurig: Am Samstag ist Premiere! „Der verliebte Mond“! Und mein Publikum wird weglaufen!
dachs froh: Nur Mut, Daune. Gespenster haben meistens Schuhe an.`,
  personen: [
    { wer: 'kasimir', ort: 'theater', x: 0.4, z: 1.3, gruss: `kasimir: Verehrte kleine Dame, Sie stehen auf den Brettern, die die Welt bedeuten! Bitte nicht knarzen.`, wieder: `kasimir: Meine Nerven! Meine Stimme! Meine Schnurrhaare!` },
    { wer: 'ottilie', ort: 'theater', x: 2.9, z: 1.9, links: true, gruss: `ottilie: Schuhu. Ich bin hier die Souffleuse. Ich flüstere, was die anderen vergessen. Also sehr viel.`, wieder: `ottilie: Leise bitte. Ach nein, das ist ja die Bibliothek.` },
    { wer: 'rocco', ort: 'theater', x: 5.2, z: 0.3, links: true, gruss: `rocco: Kostüme sind fertig! Der Mond kratzt noch ein bisschen am Kragen.`, wieder: `rocco: Ich nähe ja sonst Knöpfe an. Hier nähe ich Sterne an.` },
    { wer: 'schorsch', ort: 'theater', x: -3.2, z: 1.5, gruss: `schorsch: Tach. Schorsch, Schaffner. Und abends mach ich hier den Vorhang. Auf. Und zu. Hat ja beides mit Pünktlichkeit zu tun.`, wieder: `schorsch: Immer … mit … der Ruhe.` },
    { wer: 'pips', ort: 'theater', x: -5.0, z: 2.8, gruss: `pips froh: Programme! Schöne Programme! Aus besonders gutem Papier!`, wieder: `pips: Ich darf jeden Abend hier sein, weil ich die Programme verteile. Toll, oder?` },
  ],
  stellen: [
    { ort: 'theater', at: [-1.2, 0.1, 1.0], mass: [1.8, 1], spur: 'klappe' },
    { ort: 'theater', at: [-6.4, 0.2, -2.0], ding: 'rohr', spur: 'rohr' },
    { ort: 'theater', at: [2.0, 2.4, -1.2], mass: [1.3, 1], spur: 'pult' },
    { ort: 'unterbuehne', at: [-3.1, 3.0, -2.8], mass: [1, 1.8], text: `daune: Am Balken ist ein Schalter!\n- Klick. Die Lampe geht an und wundert sich, wer da stört.`, gibt: ['licht'], wenn: ['!licht'] },
    { ort: 'unterbuehne', at: [2.1, 0, 0.5], ding: 'kanne', spur: 'kanne' },
    { ort: 'unterbuehne', at: [1.1, 0, 1.3], ding: 'tee', spur: 'tee', wenn: ['kanne'] },
    { ort: 'unterbuehne', at: [0.3, 0, -0.9], ding: 'noten', spur: 'noten' },
    { ort: 'unterbuehne', at: [-3.6, 0, 0.9], ding: 'spuren', spur: 'abdruck' },
    { ort: 'unterbuehne', at: [3.3, 2.6, -3.2], ding: 'fahrplan', spur: 'fahrplan' },
    { ort: 'unterbuehne', at: [0.6, 3.2, -2.7], mass: [1.8, 1.8], text: `daune: Da kann man hineinrufen! HALLO!\n- Von ganz weit oben schreit jemand auf. Es klingt nach Kasimir.\ndaune verlegen: Ups.`, gibt: ['trichter'] },
  ],
  spuren: {
    klappe: { name: 'Bodenklappe', ding: 'klappe', text: 'Eine Klappe in der Bühne. Überall liegt Staub, nur auf dem Griff nicht. Die ist kürzlich benutzt worden!' },
    rohr: { name: 'Altes Messingrohr', ding: 'rohr', text: 'Hinter der Kulisse kommt ein Rohr aus dem Boden und führt bis unters Dach. Früher hat man damit Befehle nach oben gerufen. Es trägt jeden Ton, nur ein bisschen gespenstisch.', extra: false },
    pult: { name: 'Leeres Notenpult', ding: 'noten', text: 'Auf dem Pult liegen zwei leere Seiten. Dazwischen war mal ein Blatt, man sieht noch die Büroklammer.', extra: true },
    kanne: { name: 'Thermoskanne', ding: 'kanne', text: 'Eine grüne Kanne neben einem Kissen. Es riecht nach Salbeitee. Den trinkt man für die Stimme.', dreh: { ding: 'kanne', seite: 8, tipp: 'Kannen haben oft einen Namen hinten drauf.', fund: 'Eingraviert: „S. P.“' } },
    tee: { name: 'Dampfender Becher', ding: 'tee', text: 'Der Becher neben der Kanne dampft noch! Hier hat vor ein paar Minuten jemand Tee getrunken.' },
    noten: { name: 'Mondarie', ding: 'noten', text: 'Das Notenblatt der großen Mondarie. Mit Bleistift steht daran: „Hier langsamer.“ Und: „Noch langsamer.“ Und: „Gut so.“' },
    abdruck: { name: 'Schlurfspuren', ding: 'spuren', text: 'Breite, langsame Füße. Von der Leiter zum Kissen und zurück. Wer das war, hatte es nicht eilig.' },
    fahrplan: { name: 'Fahrplan', ding: 'fahrplan', text: 'Jemand hat ihn hier unten angepinnt. „Letzter Zug an Unterlaub: 19:40 Uhr.“ Daneben ein Kringel: „Dann üben!“' },
  },
  fragen: [
    { id: 'spuk', wer: 'kasimir', frage: 'Wie klingt das Gespenst?', text: `kasimir: Schauerlich! Huuu-uuu, ganz langgezogen. Und wissen Sie, was das Schlimmste ist?\nkasimir verlegen: Es singt MEINE Arie. Die Mondarie! Und es trifft … es trifft sogar die tiefen Töne.\ndaune: Die Mondarie?`, gibt: ['s-spuk', 'w-arie', 'w-schreck'] },
    { id: 'mond', wer: 'kasimir', frage: 'Wer singt den Mond?', text: `kasimir: Niemand! Ich suche seit Wochen eine tiefe Stimme. Freitag ist Vorsingen, aber keiner traut sich.\nkasimir: Die Leute haben so schrecklich viel Respekt vor mir. Ich verstehe es ja.`, gibt: ['s-mond', 'w-traut'] },
    { id: 'blatt', wer: 'ottilie', frage: 'Fehlt hier etwas?', wenn: [], text: `ottilie: Das Blatt mit der Mondarie! Seit drei Tagen. Genau so lange, wie es spukt. Kurios.`, gibt: ['s-blatt', 'w-duett'] },
    { id: 'kostuem', wer: 'rocco', frage: 'Warst du unter der Bühne?', wenn: ['klappe'], text: `rocco schreck: Da unten? Niemals! Da ist es dunkel! Ich trage zwar eine Maske, aber ich bin kein Held.`, gibt: ['s-rocco', 'w-dach'] },
    { id: 'acht', wer: 'schorsch', frage: 'Wo sind Sie um acht Uhr?', text: `schorsch: Ich? Um acht liege ich längst im Bett. Ich brauche … meine … Ruhe.\ndaune denkt: Er ist auf einmal ganz schön schnell mit Reden fertig.`, gibt: ['s-bett', 'w-bett'] },
    { id: 'singen', wer: 'schorsch', frage: 'Singen Sie gern?', wenn: ['noten'], text: `schorsch verlegen: Singen? Ich? Ich sage die Bahnhöfe an. Das ist was ganz anderes.\nschorsch: Unterlaaaaub. Nebelhaaaafen. Siehst du? Gar kein Gesang.`, gibt: ['w-ansage'] },
    { id: 'pips', wer: 'pips', frage: 'Hast du Angst vor dem Gespenst?', text: `pips: Nö. Es klingt eher schüchtern, finde ich.\npips: Wenn man klein ist, hört man anders zu. Weil man näher am Boden ist.\ndaune denkt: Näher am Boden …`, gibt: [] },
  ],
  aussagen: {
    's-spuk': { wer: 'kasimir', text: 'Das Gespenst singt meine Mondarie.' },
    's-mond': { wer: 'kasimir', text: 'Niemand traut sich, den Mond vorzusingen.' },
    's-blatt': { wer: 'ottilie', text: 'Das Notenblatt ist seit drei Tagen weg.' },
    's-rocco': { wer: 'rocco', text: 'Unter der Bühne war ich nie.' },
    's-bett': { wer: 'schorsch', text: 'Um acht Uhr liege ich längst im Bett.' },
    's-kanne': { wer: 'schorsch', text: 'Die Kanne habe ich schon letzte Woche verloren.' },
  },
  widersprueche: [
    { aussage: 's-bett', spur: 'kanne!', nah: { abdruck: `dachs: Langsame Füße, ja. Aber Füße allein haben keinen Namen.`, fahrplan: `dachs: Den Fahrplan hat jemand von der Bahn aufgehängt. Gut! Aber gibt es etwas mit seinem Namen?`, noten: `dachs: Die Noten sind schön. Nur gehören sie Kasimir.`, tee: `dachs: Warmer Tee, sehr gut. Aber wessen Tee?` }, text: `daune: Moment mal! Unter der Bühne steht eine Kanne mit „S. P.“! Schorsch Panzer!\nschorsch schreck: Meine … Oh. Die. Ja.\nschorsch verlegen: Die habe ich verloren. Letzte Woche schon. Bestimmt. Hat jemand … da hingestellt.`, gibt: ['s-kanne'] },
    { aussage: 's-kanne', spur: 'tee', nah: { abdruck: `dachs: Die Spuren könnten auch eine Woche alt sein. Hast du etwas Frischeres?`, fahrplan: `dachs: Der Fahrplan hängt vielleicht schon lange. Was unten im Keller war denn ganz frisch?` }, text: `daune: Letzte Woche? Aber der Tee dampft noch!\nschorsch traurig: …\nschorsch verlegen: Na gut, kleine Ente. Du hast mich eingeholt. Das ist bei mir keine Kunst.\nschorsch: Ich übe die Mondarie. Seit drei Tagen. Um 19:40 kommt mein letzter Zug, und um acht singe ich.\nschorsch traurig: Ich wollte ja vorsingen. Aber eine alte Schildkröte als Mond? Die lachen doch.\nkasimir schreck: SIE waren das? Mit diesem Bass?!`, gibt: ['gestanden', 'w-unten'] },
  ],
  woerter: {
    'w-arie': { art: 'was', text: 'die Mondarie' }, 'w-ansage': { art: 'was', text: 'die Bahnhofsansage' }, 'w-duett': { art: 'was', text: 'das Flüstern' },
    'w-unten': { art: 'wo', text: 'unter der Bühne' }, 'w-dach': { art: 'wo', text: 'hinter dem Vorhang' }, 'w-bett': { art: 'wo', text: 'im Bett' },
    'w-traut': { art: 'warum', text: 'sich nicht zum Vorsingen traut' }, 'w-schreck': { art: 'warum', text: 'alle erschrecken will' },
    rohr: { art: 'beweis', text: 'das alte Rohr trägt jeden Ton nach oben' }, trichter: { art: 'beweis', text: 'im Trichter wohnt ein Echo' }, klappe: { art: 'beweis', text: 'die Klappe quietscht' },
  },
  bericht: {
    text: 'Das Gespenst ist {wer}. Er übt {wo} heimlich {was}, weil er {warum}. Oben klingt es schaurig, denn {beweis}.',
    luecken: { wer: { art: 'wer', loesung: 'schorsch' }, wo: { art: 'wo', loesung: 'w-unten' }, was: { art: 'was', loesung: 'w-arie' }, warum: { art: 'warum', loesung: 'w-traut' }, beweis: { art: 'beweis', loesung: 'rohr' } }, wenn: ['gestanden', 'rohr', 'w-arie', 'w-traut'],
  },
  szene: `
ort unterbuehne nacht
stell schorsch -4.6 0.4
text 19:40 Uhr, der letzte Zug ist da. Schorsch klettert hinunter, ganz langsam, eine Sprosse nach der anderen.
ding kanne 2.1 0 0.5
ding tee 1.1 0 1.3
geh schorsch 0.4 0.4
ding noten 0.3 0 -0.9
tu schorsch rede
klang arie
text Unten singt er von der Liebe zum Mond, so schön er kann.
ort theater nacht
stell kasimir 0.4 1.3
stell rocco 4.4 0.8 links
klang geist
tu kasimir schreck
tu rocco schreck
text Und oben kommt durch das alte Rohr nur eines an: Huuuuu-uuuu!`,
  ende: `
kasimir: Herr Panzer. Singen Sie. Hier. Jetzt.
schorsch verlegen: Vor … allen?
daune froh: Sie schaffen das! Sie haben ja schon drei Tage lang vor allen gesungen!
- Und Schorsch singt. So tief, dass die Kronleuchter brummen, und so schön, dass Rocco in den Vorhang schnäuzt.
kasimir froh: MEIN MOND! Sie sind engagiert! Samstag! Seien Sie pünktlich!
schorsch froh: Junger Mann. Ich bin die Bahn.
dachs: Er hat seine Fälle gern langsam. Ich mag ihn.`,
  andenken: { ding: 'noten', name: 'Die signierte Mondarie' },
  kranich: { ort: 'unterbuehne', at: [6.1, 0, -1.2], wort: 'SO', papier: 'einem Theaterprogramm' },
};
export default fall;
