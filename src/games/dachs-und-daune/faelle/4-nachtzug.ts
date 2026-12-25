import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'nachtzug', titel: 'Mitternacht im Speisewagen', zeile: 'Die goldene Amtskette verschwindet, mitten im Tunnel', zeit: 'nacht', orte: ['speisewagen', 'schlafwagen'], start: 'speisewagen',
  dachs: { speisewagen: [-8.2, 1.6], schlafwagen: [-7.0, 1.8] },
  auftakt: `
- Der Nachtzug nach Nebelhafen. Dachs und Daune haben Urlaub. Er dauert bisher eine Stunde und zwölf Minuten.
daune froh: Tomatensuppe! Und draußen Sterne! Das ist der schönste Urlaub der Welt!
- Der Zug fährt in den langen Tunnel. Das Licht geht aus. Es rumpelt. Es scheppert. Dann geht das Licht wieder an.
wendelin schreck: MEINE KETTE! Meine goldene Amtskette! WEG!
dachs denkt: Eine Stunde und dreizehn Minuten. Gar nicht schlecht für uns.
schorsch: Der Zug hat … nirgends … gehalten. Die Kette ist also noch an Bord.`,
  personen: [
    { wer: 'wendelin', ort: 'speisewagen', x: -4.6, z: 0.8, gruss: `wendelin schreck: Ohne Kette bin ich kein Bürgermeister! Ohne Kette bin ich nur ein Walross mit Hut!`, wieder: `wendelin traurig: Morgen soll ich in Nebelhafen eine Rede halten. Mit nacktem Hals!` },
    { wer: 'estella', ort: 'speisewagen', x: 1.0, z: 1.3, links: true, gruss: `estella denkt: Gold verschwindet, und eine Elster sitzt im Zug. Bitte. Durchsuchen Sie mich. Ich warte.`, wieder: `estella: Ich sammle Glanz. Ich STEHLE ihn nicht. Das ist ein Unterschied von mehreren Jahren.` },
    { wer: 'schorsch', ort: 'speisewagen', x: 6.6, z: 0.5, links: true, gruss: `schorsch: Die Fahrkarten, bitte. Ach, ihr seid's. Schreckliche Sache.`, wieder: `schorsch: Nächster Halt Nebelhafen. In … vielen … Stunden.` },
    { wer: 'pips', ort: 'speisewagen', x: 4.1, z: 2.4, links: true, gruss: `pips froh: Daune! Du auch hier? Ich fahre zu meiner Oma! Ganz alleine! Mit eigener Fahrkarte!`, wieder: `pips: Nachtzug fahren ist das Beste. Fast so gut wie Detektiv sein.` },
    { wer: 'fridolin', ort: 'schlafwagen', x: 1.6, z: 1.0, links: true, gruss: `fridolin: Quaaah. Entschuldigung, ich war fast eingeschlafen. Dieser Mantel ist heute aber auch gemütlich.`, wieder: `fridolin: Eilpost nach Nebelhafen. So eilig, dass ich im Bett mitfahre.` },
    { wer: 'ottilie', ort: 'schlafwagen', x: -5.2, z: 1.0, gruss: `ottilie: Schuhu! Nachts bin ich hellwach. Ich fahre ans Meer, die Zugvögel beobachten. Und nun das!`, wieder: `ottilie: Ich lese „Das große Buch vom Zug“. Es geht um Vögel. Ich hatte mich schon gewundert, warum es im Bahnhof verkauft wird.` },
  ],
  stellen: [
    { ort: 'speisewagen', at: [-2.6, 1.6, -2.0], ding: 'serviette', spur: 'serviette' },
    { ort: 'speisewagen', at: [6.8, 3.2, -2.9], mass: [1.2, 1.2], spur: 'suppe' },
    { ort: 'schlafwagen', at: [6.4, 5.3, -3.4], mass: [4.4, 1.2], spur: 'haken' },
    { ort: 'schlafwagen', at: [1.3, 3.0, -3.5], ding: 'buch', spur: 'garderobe' },
    { ort: 'schlafwagen', at: [5.4, 0, -1.6], ding: 'marke', spur: 'marke' },
  ],
  spuren: {
    serviette: { name: 'Bekleckerte Serviette', ding: 'serviette', text: 'Sie lag zerknüllt unter Wendelins Teller. Tomatensuppe, eindeutig.', dreh: { ding: 'serviette', seite: 8, tipp: 'Dreh sie mal um. Da ist noch mehr Suppe.', fund: 'Ein Abdruck aus runden Kettengliedern, mitten in der Suppe! Hier wurde eine Kette abgewischt!', gibt: ['w-suppe'] } },
    suppe: { name: 'Suppentopf', ding: 'tee', text: 'Tomatensuppe des Tages. Am Rand steht: „Nicht zu weit vorbeugen!“ Offenbar passiert das öfter.', extra: true },
    haken: { name: 'Verbogene Haken', ding: 'haken', text: 'Vier nummerierte Haken. Zwei sind krumm, und auf dem Boden darunter liegen Fusseln. Hier ist etwas Schweres heruntergefallen.' },
    garderobe: { name: 'Garderobenbuch', ding: 'buch', text: 'Schorschs ordentliche Schrift: „Haken 1: Frau Uhu. Haken 2: Herr Platsch. Haken 3: Herr Walross. Alle drei: grauer Reisemantel, Modell Unterlaub.“' },
    marke: { name: 'Garderobenmarke 3', ding: 'marke', text: 'Eine kleine Messingmarke mit der Nummer 3. Sie lag auf dem Boden, abgerissen von einem Mantel.' },
  },
  fragen: [
    { id: 'kette', wer: 'wendelin', frage: 'Wann war die Kette noch da?', text: `wendelin: Vor dem Tunnel! Ich habe die Kette den ganzen Abend um den Hals getragen. Ein Bürgermeister nimmt sie niemals ab!\ndaune denkt: Er guckt dabei auf seinen Bauch.`, gibt: ['s-hals', 'w-hals'] },
    { id: 'mantel', wer: 'wendelin', frage: 'Ist Ihr Mantel in Ordnung?', wenn: ['tasche'], text: `wendelin denkt: Merkwürdig, jetzt, wo Sie fragen. Ich habe ihn nach dem Tunnel vom Haken geholt. In der Tasche steckt ein Lesezeichen mit einer Feder.\nwendelin: Und er kneift! Am Bauch! Mein Mantel hat noch nie gekniffen!`, gibt: ['s-kneift'] },
    { id: 'elster', wer: 'estella', frage: 'Haben Sie die Kette?', text: `estella: Nein. Ich saß die ganze Zeit hier und habe mich an meinem Löffel festgehalten. Der ist auch hübsch.\nestella: Aber ich habe Ohren. Im Tunnel hat es im Schlafwagen gescheppert. Und jemand hat geschimpft. Sehr, sehr langsam.`, gibt: ['s-scheppern', 'w-elster'] },
    { id: 'tunnel', wer: 'schorsch', frage: 'Was war im Tunnel los?', text: `schorsch verlegen: Im Tunnel? Nichts. Dunkel war's. Sonst ist nichts passiert.`, gibt: ['s-tunnel', 'w-bahnhof'] },
    { id: 'platsch', wer: 'fridolin', frage: 'Wieso ist der Mantel so gemütlich?', wenn: ['umgehaengt'], text: `fridolin: Er ist so schön weit! Ich passe zweimal rein. Und die Tasche ist ganz schwer. Bestimmt Briefe.\nfridolin denkt: Obwohl. Briefe klimpern nicht.\ndaune schreck: Klimpern?!`, gibt: ['s-weit', 'klimpert', 'w-briefe'] },
    { id: 'uhu', wer: 'ottilie', frage: 'Fehlt Ihnen etwas?', wenn: ['umgehaengt'], text: `ottilie: Mein Lesezeichen! Es war in der Manteltasche. Stattdessen finde ich dort drei Briefmarken und ein halbes Fliegenbonbon.\nottilie denkt: Ich esse keine Fliegenbonbons.`, gibt: ['s-marken', 'w-ottilie'] },
    { id: 'pips', wer: 'pips', frage: 'Hast du im Dunkeln etwas gehört?', text: `pips: Es hat gerumst! Und dann hat Herr Schorsch gesagt: „Ojemine, welcher … gehört … denn … wohin?“\npips froh: Ich mache ihn gut nach, oder?`, gibt: [] },
  ],
  aussagen: {
    's-hals': { wer: 'wendelin', text: 'Ich habe die Kette den ganzen Abend um den Hals getragen.' },
    's-kneift': { wer: 'wendelin', text: 'Mein Mantel kneift, und darin steckt ein fremdes Lesezeichen.' },
    's-scheppern': { wer: 'estella', text: 'Im Tunnel hat es im Schlafwagen gescheppert.' },
    's-tunnel': { wer: 'schorsch', text: 'Im Tunnel ist nichts passiert.' },
    's-weit': { wer: 'fridolin', text: 'Mein Mantel ist heute sehr weit, und die Tasche klimpert.' },
    's-marken': { wer: 'ottilie', text: 'In meinem Mantel stecken Briefmarken.' },
  },
  widersprueche: [
    { aussage: 's-hals', spur: 'serviette!', nah: { suppe: `dachs: Die Suppe spielt eine Rolle, da bin ich sicher. Hat sie irgendwo Spuren hinterlassen?`, marke: `dachs: Die Marke gehört zu seinem Mantel, nicht zu seinem Hals. Noch nicht ganz.` }, text: `daune: Moment mal! Wenn die Kette um Ihren Hals hing, warum ist sie dann hier in der Suppe abgedruckt?\nwendelin verlegen: Pssst! Nicht so laut!\nwendelin: Sie … sie ist mir in die Suppe gefallen. Ich habe sie abgewischt und schnell in die Manteltasche gesteckt. Damit es keiner merkt!\ndachs: Und der Mantel?\nwendelin: Hing im Schlafwagen. An Haken drei.`, gibt: ['tasche', 'w-tasche'] },
    { aussage: 's-tunnel', spur: 'haken', nah: { marke: `dachs: Die Marke ist abgerissen, richtig. Aber wovon ist sie heruntergefallen?`, garderobe: `dachs: Im Buch ist alles noch in Ordnung. Und an der Garderobe selbst?` }, text: `daune: Aber die Garderobenhaken sind ganz krumm! Da ist etwas passiert!\nschorsch schreck: Oh je. Oh je, oh je.\nschorsch verlegen: Im Tunnel hat es geruckelt. Da sind alle Mäntel runtergefallen. Und die Nummern sind abgegangen. Im Dunkeln!\nschorsch: Ich habe sie wieder aufgehängt. Irgendwie. Drei graue Mäntel! Die sehen doch alle gleich aus!`, gibt: ['umgehaengt', 'w-tunnel', 'w-vertauscht'] },
  ],
  reihe: {
    wenn: ['tasche', 'umgehaengt', 'klimpert', 's-marken'], frage: 'Was ist im Zug der Reihe nach passiert?',
    karten: [['tee', 'Die Kette fällt in die Suppe'], ['mantel', 'Die Kette kommt in die Manteltasche'], ['haken', 'Im Tunnel fallen alle Mäntel herunter'], ['marke', 'Schorsch hängt sie falsch wieder auf']], falsch: 'Was muss vorher passiert sein?',
    text: `daune froh: Suppe, Tasche, Tunnel, falscher Haken! Die Kette ist nie gestohlen worden. Sie ist umgezogen!\ndachs froh: Und zwar in einen Mantel, der jetzt woanders wohnt.`, gibt: ['ablauf'],
  },
  woerter: {
    'w-tasche': { art: 'wo', text: 'in seine Manteltasche' }, 'w-hals': { art: 'wo', text: 'um seinen Hals' }, 'w-briefe': { art: 'wo', text: 'in den Postsack' },
    'w-suppe': { art: 'warum', text: 'sie voller Suppe war' }, 'w-elster': { art: 'warum', text: 'er Angst vor Elstern hatte' },
    'w-tunnel': { art: 'wie', text: 'Im Tunnel' }, 'w-bahnhof': { art: 'wie', text: 'Am Bahnhof' },
    'w-vertauscht': { art: 'was', text: 'die Mäntel' }, marke: { art: 'was', text: 'die Marken' }, suppe: { art: 'was', text: 'die Suppenteller' },
  },
  bericht: {
    text: 'Niemand hat gestohlen. {wer} hatte die Kette {wo} gesteckt, weil {warum}. {wann} fiel alles herunter, und {schaffner} vertauschte {was}. Jetzt trägt {jetzt} die Kette spazieren.',
    luecken: { wer: { art: 'wer', loesung: 'wendelin' }, wo: { art: 'wo', loesung: 'w-tasche' }, warum: { art: 'warum', loesung: 'w-suppe' }, wann: { art: 'wie', loesung: 'w-tunnel' }, schaffner: { art: 'wer', loesung: 'schorsch' }, was: { art: 'was', loesung: 'w-vertauscht' }, jetzt: { art: 'wer', loesung: 'fridolin' } }, wenn: ['ablauf'],
  },
  szene: `
ort speisewagen nacht
stell wendelin -2.4 0.7
klang platsch
tu wendelin schreck
text Platsch! Die goldene Kette nimmt ein Bad in der Tomatensuppe.
geh wendelin 8.8 1.2
text Schnell abwischen, schnell in die Manteltasche. Das muss ja keiner wissen.
ort schlafwagen nacht
stell schorsch 3.2 0.6
licht 0.12
klang rumms
text Dann der Tunnel. Rumms! Drei graue Mäntel liegen im Dunkeln.
tu schorsch schreck
geh schorsch 6.6 0
text Schorsch hängt sie wieder auf. Es sind die richtigen Haken. Es sind nur die falschen Mäntel.
licht 1
stell fridolin 9.2 0.8 links
geh fridolin 2.0 1.0
ding kette 2.0 2.6 1.1
tu fridolin froh
klang glitzer
text Und Fridolin schlüpft in den gemütlichsten Mantel seines Lebens.`,
  ende: `
fridolin schreck: Quak! In meiner Tasche ist ein Bürgermeister! Also, seine Kette!
wendelin froh: Da ist sie! Und sie riecht nur noch ein klein wenig nach Tomate.
estella denkt: Und niemand entschuldigt sich bei der Elster?
dachs verlegen: Frau Glanz, im Namen aller Anwesenden: Verzeihung.
estella froh: Na also. Das glänzt.
schorsch: Meine Damen und Herren … nächster Halt … Nebelhafen.`,
  andenken: { ding: 'lok', name: 'Schorschs Modelllok' },
  kranich: { ort: 'speisewagen', at: [4.7, 0, -0.9], wort: 'GERNE', papier: 'einer Fahrkarte' },
};
export default fall;
