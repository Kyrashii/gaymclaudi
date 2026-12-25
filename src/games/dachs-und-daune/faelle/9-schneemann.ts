import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'schneemann', winter: true, titel: 'Der Schneemann geht spazieren', zeile: 'Jeden Morgen steht er an einer anderen Stelle', zeit: 'morgen', orte: ['wintermarkt', 'waschsalon'], start: 'wintermarkt',
  dachs: { wintermarkt: [-7.4, 2.0], waschsalon: [-5.8, 1.9] },
  auftakt: `
- Der erste Schnee ist da. Unterlaub sieht aus wie eine Torte mit Fenstern.
pips schreck: Chef! Chef! Mein Schneemann läuft nachts herum!
dachs denkt: Uaaah. Entschuldigung. Ein Schneemann, sagst du?
daune: Herr Dachs, du gähnst ja. Es ist doch erst Morgen.
dachs verlegen: Das ist die Jahreszeit. Dachse schlafen im Winter. Alle. Seit immer.
dachs: Aber dieses Jahr bleibe ich wach! Einmal möchte ich das Lichterfest sehen. Alle erzählen immer davon, und ich kenne nur den Tag danach.
daune froh: Dann halten wir dich wach. Mit Fällen!`,
  personen: [
    { wer: 'pauline', ort: 'wintermarkt', x: -3.7, z: 0.9, gruss: `pauline froh: Vorsicht, heiß! Zimtschnecken. Bei Schnee gehen sie doppelt so schnell weg.`, wieder: `pauline: Ich bin seit vier Uhr wach. Bäckerinnen sehen mehr Sterne als Astronomen.` },
    { wer: 'pips', ort: 'wintermarkt', x: 0.6, z: 2.7, gruss: `pips: Ich habe ihn ganz allein gebaut! Also, Daune hat den Kopf hochgehoben. Und Herr Dachs den Bauch.`, wieder: `pips denkt: Ob er mich mag? Er sagt ja nie etwas.` },
    { wer: 'schneemann', ort: 'wintermarkt', x: 4.7, z: 1.1, links: true, gruss: `daune: Guten Tag. Wir ermitteln. In Ihrer Sache.\nschneemann: …\ndachs denkt: Ein ruhiger Zeuge. Das schätze ich sehr.`, wieder: `schneemann: …` },
    { wer: 'hanno', ort: 'wintermarkt', x: 7.0, z: 2.5, links: true, gruss: `hanno: Die Nase ist aus meinem Garten! Beste Möhre des Jahrgangs. Ich schaue jeden Tag nach, ob sie noch sitzt.`, wieder: `hanno: Im Winter redet ein Gärtner mit seinen Samentüten. Die sind gute Zuhörer.` },
    { wer: 'rocco', ort: 'waschsalon', x: 6.0, z: 0.6, links: true, gruss: `rocco verlegen: Oh! Besuch! So früh! Ich habe, äh, gerade aufgemacht. Vor dieser Sekunde war hier niemand.`, wieder: `rocco: Im Winter waschen alle nur Wolle. Da muss man sanft sein.` },
    { wer: 'ottilie', ort: 'waschsalon', x: 1.7, z: 1.7, links: true, gruss: `ottilie: Schuhu. Ich warte auf meine Bettsocken. Für mich ist jetzt Schlafenszeit.`, wieder: `ottilie: Nachts ist es herrlich still. Meistens.` },
  ],
  stellen: [
    { ort: 'wintermarkt', at: [6.2, 0, 0.5], ding: 'feder', spur: 'feder' },
    { ort: 'wintermarkt', at: [2.5, 0, 1.9], mass: [1.8, 1], spur: 'kufen' },
    { ort: 'wintermarkt', at: [-1.6, 0, 1.2], ding: 'moehre', spur: 'moehre' },
    { ort: 'waschsalon', at: [3.0, 0, -0.7], ding: 'schlitten', spur: 'schlitten' },
    { ort: 'waschsalon', at: [4.2, 1.36, -2.4], ding: 'schal', spur: 'schal' },
    { ort: 'waschsalon', at: [-1.3, 2.7, -2.5], ding: 'plan', spur: 'liste' },
  ],
  spuren: {
    feder: { name: 'Pips’ Markierung', ding: 'feder', text: 'Pips hat gestern Abend eine Feder in den Schnee gesteckt, genau neben den Schneemann. Heute früh steht der zwei Schritte weiter links!' },
    kufen: { name: 'Buckel im Schnee', ding: 'spuren', text: 'Hier ist frischer Schnee auf etwas gefallen. Darunter ist der Boden ganz uneben.', wisch: { ding: 'spuren', decke: 'schnee', tipp: 'Reib den Schnee mit dem Finger weg.', fund: 'Abdrücke von Pfoten! Und daneben zwei lange, gerade Striche. Etwas ist hier gefahren.', gibt: ['w-schlitten'] } },
    moehre: { name: 'Ersatzmöhre', ding: 'moehre', text: 'Eine zweite Nase, falls die erste friert. Hanno hat ein Schleifchen drumgebunden.', extra: true },
    schlitten: { name: 'Nasser Schlitten', ding: 'schlitten', text: 'An den Kufen taut noch Schnee. Auf dem Sitz ist eine große, runde, sehr kalte Delle.' },
    schal: { name: 'Gebügelter Schal', ding: 'schal', text: 'Rot und grün, noch warm vom Bügeleisen. Genau so einen trägt sonst der Schneemann!', dreh: { ding: 'schal', seite: 8, tipp: 'Vielleicht ist hinten ein Schildchen eingenäht.', fund: '„R. R.“ steht auf dem Schildchen. Der Schal kommt von Rocco Ringel!' } },
    liste: { name: 'Waschliste', ding: 'plan', text: 'Ganz unten, in Roccos Schrift: „4 Uhr früh. Kunde: S. Mann. Ein Schal, handwarm. Bemerkung: tropft.“' },
  },
  fragen: [
    { id: 'laeuft', wer: 'pips', frage: 'Was ist passiert?', text: `pips: Drei Mal schon! Abends steht er bei der Feder, und morgens steht er woanders. Er geht nachts spazieren. Ganz von allein!\npips denkt: Vielleicht hat er Heimweh nach oben.`, gibt: ['s-laeuft', 'w-allein'] },
    { id: 'weg', wer: 'pauline', frage: 'Haben Sie ihn nachts gesehen?', text: `pauline: Um vier, beim Anheizen: Schneemann weg! Um fünf, bei den Brötchen: Schneemann da. Ich dachte, ich habe zu wenig geschlafen.`, gibt: ['s-weg'] },
    { id: 'nase', wer: 'hanno', frage: 'Haben Sie ihn verschoben?', text: `hanno schreck: Ich? Den? Der wiegt so viel wie vierzig Kürbisse! Ich fasse nur die Nase an. Und nur zum Prüfen. Ob einer sie klauen will!`, gibt: ['s-nase', 'w-nase'] },
    { id: 'wo', wer: 'schneemann', frage: 'Wo waren Sie heute Nacht?', text: `schneemann: …\ndaune: Er sagt nichts.\ndachs: Aber er riecht ganz leicht nach Lavendel. Schreib das auf, Daune.`, gibt: ['s-still'] },
    { id: 'uhu', wer: 'ottilie', frage: 'Ist dir nachts etwas aufgefallen?', text: `ottilie: Um vier kam ein Schlitten vorbei. Vorne zog einer mit Ringelschwanz. Hinten saß ein Herr mit Hut, sehr aufrecht. Ich habe gegrüßt. Er nicht.`, gibt: ['s-herr', 'w-ziehen'] },
    { id: 'nacht', wer: 'rocco', frage: 'Was machst du nachts um vier?', text: `rocco: Schlafen! Tief und fest! Um vier Uhr nachts ist hier alles aus und dunkel.`, gibt: ['s-nacht'] },
  ],
  aussagen: {
    's-laeuft': { wer: 'pips', text: 'Der Schneemann geht nachts ganz von allein spazieren.' },
    's-weg': { wer: 'pauline', text: 'Um vier war der Schneemann weg, um fünf war er wieder da.' },
    's-nase': { wer: 'hanno', text: 'Ich fasse nur seine Nase an.' },
    's-still': { wer: 'schneemann', text: '…' },
    's-herr': { wer: 'ottilie', text: 'Um vier zog jemand mit Ringelschwanz einen Schlitten vorbei.' },
    's-nacht': { wer: 'rocco', text: 'Um vier Uhr nachts ist hier alles aus und dunkel.' },
    's-fremd': { wer: 'rocco', text: 'Den Schal von diesem Herrn Mann habe ich noch nie vorher gesehen.' },
  },
  widersprueche: [
    { aussage: 's-laeuft', spur: 'kufen!', nah: { feder: `dachs: Die Feder zeigt, DASS er woanders steht. Aber wie ist er dahin gekommen?`, schlitten: `dachs: Ein Schlitten, ja. Aber gab es draußen auch eine Spur davon?` }, text: `daune: Moment mal! Hier sind Striche von einem Schlitten. Ein Schneemann, der läuft, macht keine Striche!\npips denkt: Und er hat ja auch gar keine Füße. Daran habe ich nicht gedacht.\ndaune: Er ist nicht gelaufen. Er ist gefahren worden!`, gibt: ['gefahren'] },
    { aussage: 's-nacht', spur: 'liste', nah: { schlitten: `dachs: Der Schlitten ist noch nass, das ist richtig. Aber wann er draußen war, sagt er uns nicht.`, schal: `dachs: Der Schal ist noch warm. Aber steht irgendwo auch eine Uhrzeit?` }, text: `daune: Auf der Waschliste steht „4 Uhr früh“. In deiner Schrift!\nrocco schreck: Oh. Das. Ja. Da war dann doch ein Kunde. Ein Herr Mann. S. Mann. Ein ganz normaler Herr!\nrocco verlegen: Den Schal von ihm habe ich noch nie vorher gesehen.`, gibt: ['s-fremd', 'kunde'] },
    { aussage: 's-fremd', spur: 'schal!', nah: { schlitten: `dachs: Darauf ist jemand mitgefahren, der sehr rund und sehr kalt war. Aber wem gehört der Schal?`, liste: `dachs: „S. Mann“. Hihi. Aber die Frage ist, von wem der Schal kommt.` }, text: `daune: In dem Schal steht „R. R.“. Das bist du!\nrocco traurig: …\nrocco: Ich habe ihn ihm geschenkt. Er stand da so, am ersten Abend. Alle hatten einen Schal, nur er nicht.\nrocco verlegen: Aber draußen wird der ganz steif und schmutzig! Also hole ich ihn nachts ab. Ein Schal muss gewaschen werden. Und gebügelt. Und er sitzt so gern dabei und schaut den Maschinen zu.\ndaune: Und beim Zurückbringen?\nrocco: Es ist dunkel. Ich stelle ihn ungefähr hin. Ungefähr ist leider nie genau.`, gibt: ['gestanden', 'w-schal', 'w-waschen', 'w-ungefaehr'] },
  ],
  woerter: {
    'w-schlitten': { art: 'beweis', text: 'mit dem Schlitten' }, 'w-allein': { art: 'beweis', text: 'zu Fuß' },
    'w-schal': { art: 'was', text: 'seinen Schal' }, 'w-nase': { art: 'was', text: 'seine Nase' }, feder: { art: 'was', text: 'die Feder' },
    'w-waschen': { art: 'wie', text: 'zu waschen und zu bügeln' }, 'w-ziehen': { art: 'wie', text: 'durch die Nacht zu ziehen' },
    'w-ungefaehr': { art: 'warum', text: 'weiß im Dunkeln die Stelle nicht mehr genau' }, 's-weg': { art: 'warum', text: 'will Pips einen Streich spielen' },
  },
  bericht: {
    text: '{wer} holt den Schneemann nachts {womit} ab, um {was} {wie}. Danach bringt er ihn zurück, aber er {warum}.',
    luecken: { wer: { art: 'wer', loesung: 'rocco' }, womit: { art: 'beweis', loesung: 'w-schlitten' }, was: { art: 'was', loesung: 'w-schal' }, wie: { art: 'wie', loesung: 'w-waschen' }, warum: { art: 'warum', loesung: 'w-ungefaehr' } }, wenn: ['gestanden', 'gefahren'],
  },
  szene: `
ort wintermarkt nacht
stell schneemann 6.0 1.1 links
stell rocco -8.5 1.8
text Vier Uhr früh. Unterlaub schläft. Nur einer nicht.
geh rocco 4.6 1.8
tu rocco froh
text Rocco verbeugt sich. „Guten Morgen, der Herr. Einmal Schal, handwarm?“
ort waschsalon nacht
stell schneemann -4.2 1.6
stell rocco 0.4 1.0 links
klang dreh2
text Der Schneemann darf in der ersten Reihe sitzen. Rocco stellt extra den Ofen aus.
wart 0.8
ding schal 4.2 1.36 -2.4
tu rocco froh
text Waschen, bügeln, falten. Dazu erzählt Rocco, was er sonst niemandem erzählt.
ort wintermarkt nacht
stell schneemann 4.7 1.1 links
stell rocco 3.0 1.8
tu rocco verlegen
text Und dann zurück an seinen Platz. Ungefähr.`,
  ende: `
rocco verlegen: Seid ihr mir böse? Er ist so ein guter Zuhörer.
pips froh: Böse? Mein Schneemann hat einen Freund!
daune: Und die Feder bleibt stecken. Dann findest du immer die richtige Stelle.
schneemann: …
dachs froh: Ich glaube, er hat sich bedankt. Uaaah.
daune: Schon wieder gegähnt! Noch dreizehn Tage bis zum Lichterfest, Herr Dachs.
dachs: Dreizehn. Das schaffe ich mit links. Notfalls mit rechts. Notfalls mit Tee.`,
  andenken: { ding: 'schneemann', name: 'Ein Schneemann, der nicht schmilzt' },
  kranich: { ort: 'waschsalon', at: [8.9, 0, 1.2], wort: 'eine Seifenblase', papier: 'Orange Wolle, ein bisschen schief, mit einem Herz.' },
};
export default fall;
