import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'stueck', titel: 'Ein Stück zu viel', zeile: 'Im Trödelladen wurde eingebrochen, doch es fehlt nichts', zeit: 'tag', orte: ['troedel', 'bibliothek'], start: 'troedel',
  dachs: { troedel: [-8.3, 1.8], bibliothek: [-7.4, 2.2] },
  auftakt: `
estella schreck: Einbruch! Bei MIR! Bei einer Elster! Das ist, als würde man dem Feuer eine Kerze klauen!
dachs: Guten Tag, Frau Glanz. Was fehlt denn?
estella denkt: Das ist es ja. Ich habe dreimal gezählt.
daune: Und?
estella: Ich weiß es nicht! Aber etwas stimmt nicht. Ich spüre es in den Schwungfedern!`,
  personen: [
    { wer: 'estella', ort: 'troedel', x: 5.2, z: 0.8, links: true, gruss: `estella: Fassen Sie ruhig alles an. Wer es fallen lässt, hat es gekauft.`, wieder: `estella: Jedes Stück hier hat eine Geschichte. Manche sogar eine wahre.` },
    { wer: 'fridolin', ort: 'troedel', x: -3.4, z: 1.9, gruss: `fridolin: Eine Postkarte für Frau Glanz! Vom Meer. Da steht nur: „Nass.“ Ist von mir.`, wieder: `fridolin: Ich habe heute schon elf Türen gesehen. Diese hier klemmt am schönsten.` },
    { wer: 'ottilie', ort: 'bibliothek', x: 4.9, z: 0.9, links: true, gruss: `ottilie: Schuhu. Leise bitte. Die Bücher schlafen.`, wieder: `ottilie: Kann ich helfen? Ich flüstere auch gern den Weg.` },
    { wer: 'wendelin', ort: 'bibliothek', x: -4.0, z: 1.6, gruss: `wendelin schreck: Oh! Die Detektei! Äh! Ich lese nur! Ein Buch! Über … Bücher!`, wieder: `wendelin verlegen: Schönes Wetter hier drin.` },
    { wer: 'pips', ort: 'bibliothek', x: 3.0, z: 2.8, links: true, gruss: `pips: Pssst! Ich lese „Papierfalten für Fortg…“ Äh. „Papageienhaltung für Fortgeschrittene“!`, wieder: `pips: Bibliotheken sind toll. Da darf man stundenlang da sein und keiner fragt, warum.` },
  ],
  stellen: [
    { ort: 'troedel', at: [-4.7, 1.4, -3.0], ding: 'plan', spur: 'liste' },
    { ort: 'troedel', at: [-8, 1.6, -3.6], mass: [2, 3.6], spur: 'tuer' },
    { ort: 'troedel', at: [-6.4, 0.2, -1.2], ding: 'schluessel', spur: 'schluessel' },
    { ort: 'troedel', at: [-1.4, 0, 0.8], ding: 'pfuetze', spur: 'pfuetze' },
    { ort: 'troedel', at: [-0.9, 1.0, -2.8], ding: 'vase', text: `estella: Eine Blumenvase. Sie hat noch nie eine Blume gesehen, die Arme.` },
    { ort: 'troedel', at: [1.2, 1.0, -2.8], ding: 'teekanne', text: `dachs froh: Die Kanne ist hübsch.\nestella: Sie kostet drei Taler.\ndachs traurig: Sie WAR hübsch.` },
    { ort: 'troedel', at: [3.5, 1.0, -2.8], ding: 'laterne', text: `- Eine Laterne mit eingebautem Mondschein. Behauptet das Schild.` },
    { ort: 'troedel', at: [-0.6, 3.0, -2.8], ding: 'wecker', text: `- Ein Wecker. Er geht nach. Und zwar jedem, der den Laden verlässt.` },
    { ort: 'troedel', at: [1.7, 3.0, -2.8], ding: 'spieldose', text: `daune: Oh, wie schön! Eine kleine Spieldose.\nestella: Die? Ja. Hübsch. Moment, was … ach, ich bin ganz durcheinander.`, wenn: ['!zuviel'] },
    { ort: 'troedel', at: [1.7, 3.0, -2.8], ding: 'spieldose', spur: 'spieldose', wenn: ['zuviel'] },
    { ort: 'troedel', at: [3.8, 3.0, -2.8], ding: 'radio', text: `- Ein Radio. Es empfängt nur Mittwoch.` },
    { ort: 'troedel', at: [0.3, 5.0, -2.8], ding: 'pokal', text: `- „1. Preis im Schlafen“. Der Name ist weggeputzt, aber es klebt ein Dachshaar daran.\ndachs verlegen: Äh.` },
    { ort: 'troedel', at: [2.8, 5.0, -2.8], ding: 'lok', text: `- Eine kleine Lok. Sie kommt pünktlich nirgendwo an.` },
    { ort: 'bibliothek', at: [6.2, 2.3, -0.9], ding: 'leihkarte', spur: 'leihkarte' },
    { ort: 'bibliothek', at: [-2.0, 1.4, -0.4], ding: 'zeitung', spur: 'zeitung', wenn: ['leihkarte'] },
    { ort: 'bibliothek', at: [-2.0, 1.4, -0.4], mass: [3, 1], text: `- Ein großer Lesetisch. Darauf stapeln sich Zeitungen aus vierzig Jahren. Welche ist die richtige?\ndachs: Dazu müssten wir wissen, wer hier zuletzt etwas gesucht hat.`, wenn: ['!leihkarte'] },
    { ort: 'bibliothek', at: [1.4, 0, 0.3], ding: 'pfuetze', spur: 'pfuetze2' },
  ],
  spuren: {
    liste: { name: 'Estellas Liste', ding: 'plan', text: 'Alle Schätze im großen Regal: „Vase. Teekanne. Laterne. Wecker. Radio. Pokal. Lok.“ Sieben Stück. Doppelt unterstrichen.' },
    tuer: { name: 'Ladentür', ding: 'riegel', text: 'Kein Kratzer, kein Splitter. Hier hat jemand ganz normal aufgeschlossen. Und danach sogar wieder zu.' },
    schluessel: { name: 'Ersatzschlüssel', ding: 'schluessel', text: 'Er lag unter dem Blumentopf, wie bei allen netten Leuten. Er ist nass und riecht nach Meer.' },
    pfuetze: { name: 'Kleine Pfütze', ding: 'pfuetze', text: 'Salzwasser! Und mittendrin ein Barthaar, so dick wie eine Nudel.' },
    spieldose: { name: 'Spieldose', ding: 'spieldose', text: 'Eine kleine blaue Dose mit einer tanzenden Elster. Sie steht auf keiner Liste.', dreh: { ding: 'spieldose', seite: 8, tipp: 'Schau mal unter den Rand, auf der Rückseite.', fund: 'Eingraviert: „Für unsere Estella zum 7. Geburtstag.“' } },
    leihkarte: { name: 'Leihkarte', ding: 'leihkarte', text: '„Ausgeliehen von W. W.: Unterlauber Blatt, Jahrgang vor 40 Jahren.“ Und daneben, fünfmal: „Verlängert.“' },
    zeitung: { name: 'Alte Zeitung', ding: 'zeitung', text: 'Eine Seite wurde herausgerissen und zerrissen. Aber alle Schnipsel sind noch da.', riss: { zeilen: ['Unterlauber Blatt', 'Spieldose verloren!', 'Die kleine Estella G. weint.', 'Rechts im Bild:', 'Wendelin W., 8 Jahre'], tipp: 'Schieb die Schnipsel zusammen.', fund: 'Auf dem Foto hält ein dickes Walrossjunges verdächtig die Hände hinter dem Rücken!' } },
    pfuetze2: { name: 'Noch eine Pfütze', ding: 'pfuetze', text: 'In der Bibliothek! Frau Uhu hat ein Schildchen danebengestellt: „Bitte nicht umblättern, nass.“', extra: true },
  },
  fragen: [
    { id: 'was', wer: 'estella', frage: 'Was fehlt im Laden?', text: `estella: Irgendetwas! Bei einem Einbruch fehlt immer etwas. Es fehlt ganz bestimmt ein Stück!`, gibt: ['s-fehlt', 'w-gestohlen', 'w-brech'] },
    { id: 'kind', wer: 'estella', frage: 'Kennen Sie diese Spieldose?', wenn: ['spieldose!'], text: `estella schreck: Das … Woher … Die habe ich gesucht, bis der Sommer vorbei war!\nestella traurig: Mein siebter Geburtstag. Ich hatte sie auf dem Sommerfest dabei, und dann war sie weg. Vierzig Jahre ist das her.\nestella: Wissen Sie, warum ich Dinge sammle? Weil ich immer dachte, sie ist irgendwo dazwischen.`, gibt: ['w-ihre', 's-weg40'] },
    { id: 'tuer', wer: 'fridolin', frage: 'Wer war heute früh hier?', text: `fridolin: Um halb sieben kam jemand Großes aus dem Laden. Er ist gegangen wie jemand, der nicht gehen möchte. So auf Zehenspitzen. Aber dick.`, gibt: ['s-gross', 'w-zehen'] },
    { id: 'ausleihe', wer: 'ottilie', frage: 'Wer leiht hier alte Zeitungen?', text: `ottilie: Das ist ein Bibliotheksgeheimnis. Ich dürfte Ihnen niemals sagen, dass auf meinem Tisch eine Leihkarte liegt.\nottilie: Links. Neben der Lampe.`, gibt: ['s-karte'] },
    { id: 'alt', wer: 'wendelin', frage: 'Lesen Sie gern alte Zeitungen?', text: `wendelin: Zeitungen? Ich? Nein! Alte Zeitungen interessieren mich überhaupt nicht! Da steht ja nur drin, was war!`, gibt: ['s-zeitung', 'w-lesen'] },
    { id: 'dose', wer: 'wendelin', frage: 'Kennen Sie die Spieldose?', wenn: ['spieldose'], text: `wendelin schreck: Diese Dose sehe ich zum ersten Mal! Zum allerersten! Eine blaue mit einer Elster sagten Sie?\ndaune denkt: Das habe ich nicht gesagt.`, gibt: ['s-erste'] },
    { id: 'pips', wer: 'pips', frage: 'Was machst du mit dem ganzen Papier?', text: `pips: Lesezeichen! Für … ganz viele Bücher!\npips: Du, Daune? Wenn jemand immer da ist, aber keiner merkt es: Ist er dann trotzdem dabei?\ndaune: Na klar!\npips froh: Gut.`, gibt: [] },
  ],
  aussagen: {
    's-fehlt': { wer: 'estella', text: 'Es fehlt ganz bestimmt ein Stück.' },
    's-weg40': { wer: 'estella', text: 'Meine Spieldose ist vor vierzig Jahren verschwunden.' },
    's-gross': { wer: 'fridolin', text: 'Um halb sieben schlich jemand Großes aus dem Laden.' },
    's-karte': { wer: 'ottilie', text: 'Ich sage niemandem, dass da eine Leihkarte liegt.' },
    's-zeitung': { wer: 'wendelin', text: 'Alte Zeitungen interessieren mich überhaupt nicht.' },
    's-erste': { wer: 'wendelin', text: 'Diese Spieldose sehe ich zum ersten Mal.' },
  },
  auswahl: {
    id: 'regal', ort: 'troedel', at: [1.6, 6.9, -2.7], mass: [3, 0.8], wenn: ['liste', 's-fehlt', '!zuviel'],
    frage: 'Vergleiche das Regal mit Estellas Liste. Was passt nicht?',
    dinge: [['vase', 'Vase'], ['teekanne', 'Teekanne'], ['laterne', 'Laterne'], ['wecker', 'Wecker'], ['spieldose', 'Spieldose'], ['radio', 'Radio'], ['pokal', 'Pokal'], ['lok', 'Lok']],
    loesung: 'spieldose', falsch: 'Das steht auf der Liste. Es gehört hierher.',
    text: `daune: Vase, Teekanne, Laterne, Wecker, Radio, Pokal, Lok … Es sind alle da!\ndaune schreck: Aber im Regal stehen ACHT Sachen! Es fehlt gar nichts. Da ist etwas ZU VIEL!\nestella schreck: Zu viel? Ein Einbrecher, der etwas BRINGT?\ndachs froh: In vierzig Berufsjahren mein erster.`, gibt: ['zuviel'],
  },
  widersprueche: [
    { aussage: 's-zeitung', spur: 'leihkarte', nah: { zeitung: `dachs: Genau die ist es! Aber woher wissen wir, dass ER sie gelesen hat?` }, text: `daune: „W. W.“, wie Wendelin Walross! Sie haben genau diese Zeitungen ausgeliehen. Und fünfmal verlängert!\nwendelin verlegen: Das war … für eine Rede! Über früher! Mit dieser Spieldose habe ich jedenfalls nichts zu tun. Die sehe ich zum ersten Mal!`, gibt: ['s-erste', 'karte-klar'] },
    { aussage: 's-erste', spur: 'zeitung!', nah: { pfuetze: `dachs: Salzwasser und ein Barthaar. Er war im Laden, das glaube ich auch. Aber kannte er die Dose schon früher?`, leihkarte: `dachs: Er hat etwas in alten Zeitungen gesucht. Was stand denn darin?`, schluessel: `dachs: Der Schlüssel zeigt, wie er hineinkam. Nicht, seit wann er die Dose kennt.`, spieldose: `dachs: Die Gravur spricht von Estella. Gibt es etwas, auf dem auch er zu sehen ist?` }, text: `daune: Das kleine Walross auf dem Foto, mit den Händen hinter dem Rücken. Das sind Sie!\nwendelin traurig: …\nwendelin: Ich war acht. Ich habe sie im Gras gefunden, und sie spielte so schön. Als ich gehört habe, dass Estella weint, wollte ich sie zurückbringen. Aber da war es schon einen Tag zu spät. Und dann eine Woche. Und dann war ich Bürgermeister.\ndachs: Es wird jeden Tag ein bisschen schwerer.\nwendelin: Vierzig Jahre lang. Bis heute früh.`, gibt: ['gestanden', 'w-gebracht', 'w-gewissen'] },
  ],
  woerter: {
    'w-gebracht': { art: 'wie', text: 'zurückgebracht' }, 'w-gestohlen': { art: 'wie', text: 'gestohlen' }, 'w-lesen': { art: 'wie', text: 'ausgeliehen' },
    'w-ihre': { art: 'was', text: 'ihre verlorene Spieldose' }, pfuetze: { art: 'was', text: 'eine kleine Pfütze' }, liste: { art: 'was', text: 'eine neue Liste' },
    schluessel: { art: 'beweis', text: 'dem Schlüssel unterm Blumentopf' }, 'w-brech': { art: 'beweis', text: 'einer Brechstange' }, 'w-zehen': { art: 'beweis', text: 'viel Getöse' }, 
    'w-gewissen': { art: 'warum', text: 'schlechtes Gewissen' }, 's-karte': { art: 'warum', text: 'großen Lesehunger' },
  },
  bericht: {
    text: 'Es fehlt nichts, es ist etwas zu viel. {wer} kam mit {womit} herein und hat {opfer} {was} {wie}. Er hatte vierzig Jahre lang {warum}.',
    luecken: { wer: { art: 'wer', loesung: 'wendelin' }, womit: { art: 'beweis', loesung: 'schluessel' }, opfer: { art: 'wer', loesung: 'estella' }, was: { art: 'was', loesung: 'w-ihre' }, wie: { art: 'wie', loesung: 'w-gebracht' }, warum: { art: 'warum', loesung: 'w-gewissen' } }, wenn: ['gestanden', 'w-ihre', 'schluessel'],
  },
  szene: `
ort troedel morgen
stell wendelin -9 1.4
text Halb sieben. Ein Schlüssel unterm Blumentopf. Ein großes Herzklopfen.
geh wendelin -0.8 0.6
tu wendelin verlegen
wart 0.6
geh wendelin 1.0 -0.6
ding spieldose 1.7 3.0 -2.8
klang spieldose
text Ganz vorsichtig stellt er sie ins Regal. Vierzig Jahre hat sie bei ihm im Schrank gewartet.
tu wendelin traurig
wart 0.8
geh wendelin -9 1.4
text Auf Zehenspitzen hinaus. Abschließen nicht vergessen. Ein Bürgermeister bricht schließlich nicht ein.`,
  ende: `
wendelin traurig: Es tut mir leid, Estella. Vierzig Jahre lang.
estella: …
- Estella zieht die Spieldose auf. Die kleine Elster beginnt zu tanzen. Eine ganze Strophe lang sagt niemand etwas.
estella froh: Du hast sie gut gepflegt, Wendelin. Sie glänzt.
wendelin verlegen: Jeden Sonntag. Mit einem weichen Tuch.
estella: Dann komm sonntags vorbei. Zum Putzen. Und zum Tee.
daune: Herr Dachs, ist er jetzt ein Dieb oder ein Bringer?
dachs: Beides, Daune. Aber nur eins davon ist von heute.`,
  andenken: { ding: 'spieldose', name: 'Eine Spieldose mit Ente' },
  kranich: { ort: 'bibliothek', at: [8.6, 2.3, -0.7], wort: 'EUCH', papier: 'einer Buchseite' },
};
export default fall;
