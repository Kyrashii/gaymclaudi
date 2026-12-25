import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'paket', winter: true, titel: 'Falsch verschickt', zeile: 'Alle haben Post bekommen, aber keiner die richtige', zeit: 'tag', orte: ['wintermarkt', 'postamt'], start: 'wintermarkt',
  dachs: { wintermarkt: [-7.4, 2.0], postamt: [-6.4, 1.8] },
  auftakt: `
wendelin schreck: Ein Skandal! Ich packe mein Paket aus, und was ist darin? Zehn Kilo Mehl!
estella: Und ich bekomme eine Badehose. In Größe WALROSS!
pauline denkt: In meinem war Silberpolitur. Die Brötchen glänzen jetzt sehr schön, aber keiner möchte sie essen.
daune: Dann hat jeder das Paket von jemand anderem!
dachs denkt: Uaaah. Die Post. Da wollte ich schon immer mal ermitteln. Dort steht ein sehr warmer Ofen.
daune: Herr Dachs. Augen auf.
dachs verlegen: Sind sie doch. Beide. Abwechselnd.`,
  personen: [
    { wer: 'pauline', ort: 'wintermarkt', x: -3.7, z: 0.9, gruss: `pauline: Ich habe auf mein Mehl gewartet. Ohne Mehl ist eine Bäckerei nur ein warmer Raum.`, wieder: `pauline: Möchten Sie ein glänzendes Brötchen? Nur zum Ansehen.` },
    { wer: 'wendelin', ort: 'wintermarkt', x: -0.4, z: 2.2, gruss: `wendelin: Mehl! Überall Mehl! Ich habe das Paket geschüttelt. Das war ein Fehler.`, wieder: `wendelin: Ein Bürgermeister braucht eine Badehose. Auch im Winter. Gerade im Winter!` },
    { wer: 'estella', ort: 'wintermarkt', x: 5.4, z: 1.4, links: true, gruss: `estella: Ich habe die Badehose im Laden aufgehängt. Drei Leute haben gefragt, ob das ein Zelt ist.`, wieder: `estella: Wer etwas verliert, soll zu mir kommen. Wer etwas verwechselt, bitte auch.` },
    { wer: 'fridolin', ort: 'postamt', x: 3.0, z: 0.8, links: true, gruss: `fridolin froh: Willkommen in der Post! Hier kommt alles an! Früher oder später! Oder woanders!`, wieder: `fridolin: Drei Tage nur Päckchen, Päckchen, Päckchen. Meine Schwimmhäute sind ganz platt.` },
  ],
  stellen: [
    { ort: 'wintermarkt', at: [2.3, 0, 1.4], ding: 'paket', spur: 'paket' },
    { ort: 'postamt', at: [-1.6, 0, 0.0], ding: 'etikett', spur: 'etikett' },
    { ort: 'postamt', at: [0.9, 1.75, 2.7], ding: 'leim', spur: 'leim' },
    { ort: 'postamt', at: [-6.5, 3.3, -3.4], ding: 'thermometer', spur: 'thermometer' },
    { ort: 'postamt', at: [5.8, 2.35, -2.3], ding: 'wolle', spur: 'wolle' },
  ],
  spuren: {
    paket: { name: 'Wendelins Paket', ding: 'paket', text: 'Außen steht „An: Wendelin Walross“. Innen sind zehn Kilo Mehl. Beziehungsweise nur noch neun.', dreh: { ding: 'paket', seite: 8, tipp: 'Dreh das Paket einmal ganz herum.', fund: 'Hinten ist ein alter Klebefleck! Da saß das Etikett zuerst. Und jetzt klebt es krumm auf der anderen Seite.', gibt: ['w-krumm', 'w-schnur'] } },
    etikett: { name: 'Verrußter Zettel', ding: 'etikett', text: 'Er lag vor dem Ofen und ist ganz schwarz. Auf der Rückseite klebt noch etwas.', wisch: { ding: 'etikett', decke: 'russ', tipp: 'Reib den Ruß ab.', fund: 'Ein Etikett! „An: Bäckerei Stachel. Inhalt: Mehl.“ Es ist von ganz allein abgefallen.', gibt: ['w-etikett'] } },
    leim: { name: 'Topf mit Leim', ding: 'leim', text: 'Knochenleim, zäh wie Honig. Auf dem Topf steht: „Vorsicht! Schmilzt bei über 30 Grad.“' },
    thermometer: { name: 'Thermometer', ding: 'thermometer', text: 'Der rote Zeiger bleibt immer auf dem höchsten Wert stehen: 41 Grad! Und zwar neben „Gestern“.' },
    wolle: { name: 'Paket voller Wolle', ding: 'wolle', text: 'Ein offenes Paket ohne Namen, voll mit Wolle in allen Farben. Fragt man, wem es gehört, gucken plötzlich alle an die Decke.', extra: true },
  },
  fragen: [
    { id: 'mehl', wer: 'pauline', frage: 'Was sollte in Ihrem Paket sein?', text: `pauline: Mehl! Zehn Kilo, extra fein. Fürs Lichterfest! Ich habe es selbst bestellt und selbst bezahlt.\npauline denkt: Und wissen Sie was? Das Paket klebte. Überall. Wie eine Zimtschnecke.`, gibt: ['s-klebte'] },
    { id: 'streich', wer: 'wendelin', frage: 'Haben Sie einen Verdacht?', text: `wendelin: Natürlich! Ein Streich! Jemand hat die Pakete heimlich vertauscht. Mit Absicht! Um mich zu bemehlen!`, gibt: ['s-streich', 'w-absicht'] },
    { id: 'wolle', wer: 'estella', frage: 'Erwarten Sie Wolle?', wenn: ['wolle'], text: `estella verlegen: Wolle? Ich? Nein. Nie. Was ist Wolle?\ndaune denkt: Aus ihrer Tasche guckt ein Faden.`, gibt: [] },
    { id: 'polieren', wer: 'estella', frage: 'Wie sah Ihr Paket aus?', text: `estella: Schief beklebt! Ich sehe so etwas. Bei mir klebt jedes Preisschild gerade. Und die Briefmarke saß tadellos, nur das Etikett nicht.`, gibt: ['s-schief', 'w-marken'] },
    { id: 'richtig', wer: 'fridolin', frage: 'Hast du etwas verwechselt?', text: `fridolin: Ich? Niemals! Auf jedem Paket klebt das Etikett, das von Anfang an darauf war. Postbotenehre!`, gibt: ['s-richtig'] },
    { id: 'ofen', wer: 'fridolin', frage: 'Ist es hier immer so warm?', text: `fridolin verlegen: Warm? Nö! Der Ofen war gestern nur lauwarm. Ganz knapp über aus!\n- Hinter ihm glüht der Ofen wie eine kleine Sonne.`, gibt: ['s-lau', 'w-knapp'] },
  ],
  aussagen: {
    's-klebte': { wer: 'pauline', text: 'Das Paket klebte überall wie eine Zimtschnecke.' },
    's-streich': { wer: 'wendelin', text: 'Jemand hat die Pakete heimlich und mit Absicht vertauscht.' },
    's-schief': { wer: 'estella', text: 'Das Etikett war ganz schief aufgeklebt.' },
    's-richtig': { wer: 'fridolin', text: 'Auf jedem Paket klebt das Etikett, das von Anfang an darauf war.' },
    's-lau': { wer: 'fridolin', text: 'Der Ofen war gestern nur lauwarm.' },
  },
  widersprueche: [
    { aussage: 's-lau', spur: 'thermometer', nah: { leim: `dachs: Der Leim mag es nicht warm, richtig. Aber WAR es gestern warm?`, etikett: `dachs: Ruß gibt es auch bei einem kleinen Feuer. Gibt es etwas, das die Hitze gemessen hat?` }, text: `daune: Lauwarm? Das Thermometer sagt 41 Grad! Gestern!\nfridolin verlegen: Quak. Na ja. Ich habe kalte Füße. Ein Frosch besteht im Winter praktisch nur aus kalten Füßen!\nfridolin: Da habe ich ein Scheit nachgelegt. Und noch eins. Und noch vierzehn.`, gibt: ['heiss', 'w-stark'] },
    { aussage: 's-richtig', spur: 'paket!', nah: { etikett: `dachs: Ein Etikett ohne Paket. Sehr gut! Und gibt es auch ein Paket, dem man ansieht, dass etwas fehlt?`, leim: `dachs: Mit dem Leim hat es zu tun. Aber sieht man das auch an einem Paket?` }, text: `daune: Auf diesem Paket saß das Etikett zuerst hinten. Da ist noch der Klebefleck. Jemand hat es neu aufgeklebt!\nfridolin traurig: Ich komme nach der Mittagspause zurück, und da liegen sie. Auf dem Boden. Dreiundvierzig Etiketten! Und alle Pakete nackig!\nfridolin: Ich wollte keinen warten lassen. Also habe ich geraten. Ich dachte, Frau Glanz sieht aus wie jemand, der gern badet.`, gibt: ['gestanden', 'w-gefuehl'] },
  ],
  reihe: {
    wenn: ['heiss', 'gestanden', 'leim', 'etikett!'], frage: 'Was ist gestern der Reihe nach passiert?',
    karten: [['thermometer', 'Fridolin heizt den Ofen kräftig ein'], ['leim', 'Der Leim an den Paketen schmilzt'], ['etikett', 'Alle Etiketten fallen ab'], ['paket', 'Fridolin klebt sie nach Gefühl wieder an']], falsch: 'Überleg, was wovon kommt.',
    text: `daune froh: Kalte Füße, heißer Ofen, weicher Leim, lose Zettel, falsche Pakete! Wie eine Reihe Dominosteine!\ndachs froh: Sehr gut, Daune. Man muss nur den ersten Stein finden.`, gibt: ['ablauf'],
  },
  woerter: {
    'w-schnur': { art: 'beweis', text: 'die Schnüre' },
    'w-stark': { art: 'wie', text: 'viel zu stark' }, 'w-knapp': { art: 'wie', text: 'nur ganz knapp' }, 'w-gefuehl': { art: 'wie', text: 'nach Gefühl' }, 'w-absicht': { art: 'wie', text: 'mit böser Absicht' },
    leim: { art: 'was', text: 'der Leim' }, wolle: { art: 'was', text: 'die Wolle' }, 'w-krumm': { art: 'was', text: 'das Paketband' },
    'w-etikett': { art: 'beweis', text: 'die Etiketten' }, 'w-marken': { art: 'beweis', text: 'die Briefmarken' },
  },
  bericht: {
    text: '{wer} hatte kalte Füße und heizte {ofen} ein. Davon schmolz {was}, und {ab} fielen ab. Er klebte sie {wie} wieder an.',
    luecken: { wer: { art: 'wer', loesung: 'fridolin' }, ofen: { art: 'wie', loesung: 'w-stark' }, was: { art: 'was', loesung: 'leim' }, ab: { art: 'beweis', loesung: 'w-etikett' }, wie: { art: 'wie', loesung: 'w-gefuehl' } }, wenn: ['ablauf'],
  },
  szene: `
ort postamt tag
stell fridolin -2.6 0.8 links
tu fridolin froh
text Ein Scheit für den linken Fuß. Eins für den rechten. Und vierzehn für die Gemütlichkeit.
geh fridolin -8.6 1.4
weg fridolin
klang papier
ding etikett 3.4 0 1.2
klang papier
ding etikett 5.0 0 0.6
klang papier
ding etikett 1.6 0 0.9
text Mittagspause. Drinnen wird es sehr warm und sehr still. Und dann macht es dreiundvierzig Mal: pflatsch.
stell fridolin -8.6 1.4
geh fridolin 2.4 1.0
tu fridolin schreck
wart 0.8
text „Das hier sieht nach Bürgermeister aus. Und das hier … riecht nach Elster.“ Alle Etiketten kamen wieder an ein Paket. Nur an welches?`,
  ende: `
fridolin traurig: Morgen gebe ich meine Mütze ab. Ein Postbote, der rät, ist kein Postbote.
pauline: Ach, Fridolin. Zieh lieber die hier an.
- Pauline hält ihm ein Paar Socken hin. Dicke, rote, sehr weite Socken. Für sehr breite Füße.
fridolin froh: Quak! Die passen! Die sind ja warm!
wendelin: Und wir tauschen einfach alle. Auf dem Marktplatz! Jeder bringt mit, was er nicht bestellt hat!
estella verlegen: Ich würde die Badehose fast vermissen.
daune: Nur das Paket mit der Wolle will niemand haben. Komisch, oder, Herr Dachs?
dachs denkt: Wolle … weich … warm … zzz.
daune: HERR DACHS!`,
  andenken: { ding: 'paket', name: 'Ein Paket von irgendwem' },
  kranich: { ort: 'postamt', at: [6.6, 0, 1.9], wort: 'eine Briefmarke', papier: 'Orange Wolle, an einer Ecke mit etwas Leim repariert.' },
};
export default fall;
