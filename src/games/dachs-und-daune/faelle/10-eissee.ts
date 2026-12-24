import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'eissee', winter: true, titel: 'Das Ungeheuer vom Eissee', zeile: 'Es kommt nachts, es ist rund, und es macht „Huiii“', zeit: 'abend', orte: ['eissee', 'werkstatt'], start: 'eissee',
  dachs: { eissee: [-7.2, 1.6], werkstatt: [-7.6, 1.6] },
  auftakt: `
olga schreck: Endlich! Die Detektei! In meinem See wohnt ein Ungeheuer!
daune: Im See? Der ist doch zugefroren.
olga: Eben! Es wohnt OBEN drauf!
dachs denkt: Ein Ungeheuer, das nachts auf dem Eis … uaaah … Entschuldigung. Es ist nicht langweilig. Ich bin nur ein Dachs.
olga: Alle Abende geht das so. Keiner traut sich mehr zum Schlittschuhlaufen. Und in vier Tagen soll hier das Lichterfest beginnen!
daune froh: Dann fangen wir das Ungeheuer. Oder wir fragen es wenigstens etwas.`,
  personen: [
    { wer: 'hanno', ort: 'eissee', x: -2.4, z: 1.0, gruss: `hanno schreck: Nicht so nah ans Eis! Es hat bestimmt Zähne. Alles, was nachts herumrutscht, hat Zähne.`, wieder: `hanno: Ich stehe hier nur, weil meine Beine nicht weiterwollen.` },
    { wer: 'kasimir', ort: 'eissee', x: 1.4, z: 2.2, links: true, gruss: `kasimir froh: Ein Ungeheuer! In UNSERER Stadt! Ich schreibe bereits die Oper dazu.`, wieder: `kasimir: „Oooh, du Schrecken aus dem Eeeis!“ Dritter Akt. Man wird weinen.` },
    { wer: 'olga', ort: 'eissee', x: 4.6, z: 0.4, links: true, gruss: `olga: Kakao mit Sahne, Kufen mit Schliff. Olga Otter, sehr erfreut. Wer einmal hier war, kommt wieder. Außer jetzt.`, wieder: `olga: Fallen Sie ruhig hin. Das machen alle. Aufstehen ist der Trick.` },
    { wer: 'finja', ort: 'werkstatt', x: 3.6, z: 0.9, links: true, gruss: `finja: Finger weg vom roten Knopf! Ach so, das ist eine Kirsche. Dann bitte.`, wieder: `finja: Im Winter baue ich nur Sachen, die knallen oder rutschen.` },
    { wer: 'schorsch', ort: 'werkstatt', x: -3.6, z: 1.4, gruss: `schorsch verlegen: Oh. Hallo. Ich bin nur … zufällig … in der Werkstatt. Wegen der … Wärme.`, wieder: `schorsch: Eile ist … hm … wie sagt man … unnötig.` },
  ],
  stellen: [
    { ort: 'eissee', at: [-0.4, 0, 1.0], mass: [2.2, 1], spur: 'rille' },
    { ort: 'eissee', at: [-6.2, 0.75, -0.8], ding: 'knopf', spur: 'knopf' },
    { ort: 'eissee', at: [-2.6, 2.3, -2.6], mass: [2, 1.2], spur: 'tafel' },
    { ort: 'eissee', at: [5.9, 2.0, -1.9], ding: 'tee', spur: 'becher' },
    { ort: 'werkstatt', at: [6.6, 1.5, -2.6], ding: 'wachs', spur: 'wachs' },
    { ort: 'werkstatt', at: [0.9, 0, 1.9], ding: 'fahrplan', spur: 'zeiten' },
  ],
  spuren: {
    rille: { name: 'Lange Rille', ding: 'rille', text: 'Eine breite Rinne quer über den ganzen See, halb zugeschneit. Jemand Schweres ist hier gerutscht.', wisch: { ding: 'rille', decke: 'schnee', tipp: 'Wisch den Schnee vom Eis.', fund: 'Lauter Sechsecke im Eis, eins neben dem anderen. Wie das Muster auf einem Panzer!', gibt: ['w-panzer'] } },
    knopf: { name: 'Messingknopf', ding: 'knopf', text: 'Er lag auf dem Steg und ist blank geputzt. Darauf ist ein Zeichen geprägt: das von der Eisenbahn.' },
    tafel: { name: 'Olgas Tafel', ding: 'plan', text: '„Ungeheuer gesichtet: Montag 22:10. Dienstag 22:10. Mittwoch 22:10.“ Ein sehr pünktliches Ungeheuer. Um zehn fährt der letzte Zug.' },
    becher: { name: 'Leerer Becher', ding: 'tee', text: 'Jede Nacht steht einer auf der Theke, ausgetrunken und gespült. Daneben liegt genau abgezähltes Geld. Ein Ungeheuer mit Manieren!', extra: true },
    wachs: { name: 'Dose Rennwachs', ding: 'wachs', text: '„Funks Flutsch. Für Kufen und alles, was sonst noch schnell werden will.“ Halb leer.' },
    zeiten: { name: 'Zerrissener Zettel', ding: 'fahrplan', text: 'Jemand hat ihn zerrissen und dann verloren. Es sind winzige, sehr ordentliche Zahlen darauf.', riss: { zeilen: ['Einmal über den See', 'Mo: 14 Sekunden', 'Di: 11 Sekunden', 'Mi: 9 Sekunden!!', 'gez. S. Panzer'], tipp: 'Schieb die Schnipsel zusammen.', fund: 'Jemand stoppt seine Zeit auf dem See. Und er hat unterschrieben wie auf einem Fahrschein!', gibt: ['w-zeit'] } },
  },
  fragen: [
    { id: 'gesehen', wer: 'kasimir', frage: 'Haben Sie es gesehen?', text: `kasimir: Mit eigenen Augen! Durch ein Fernglas! Das Ungeheuer hat zwölf Beine und ist so lang wie das Rathaus!\ndaune denkt: Hatte er das Fernglas richtig herum?`, gibt: ['s-beine', 'w-angst'] },
    { id: 'gehoert', wer: 'hanno', frage: 'Was hast du gehört?', text: `hanno: Es macht „Huiii“! Aber ganz tief. Und ganz … langsam gesprochen. So: „Huuu … iii.“\nhanno: Und dann hat es gelacht. Das war das Schlimmste. Es klang so nett.`, gibt: ['s-hui'] },
    { id: 'kufen', wer: 'olga', frage: 'Fehlen dir Schlittschuhe?', text: `olga: Nein, alle da. Gut, dem Bürgermeister habe ich welche geliehen. Er liegt jetzt mit einem Kissen auf dem Bauch im Bett.\nolga: Butter unter den Füßen geht übrigens auch. Aber nur einmal.`, gibt: ['s-kufen', 'w-kufen', 'w-butter'] },
    { id: 'flutsch', wer: 'finja', frage: 'Wer kauft Rennwachs?', wenn: ['wachs'], text: `finja: Berufsgeheimnis! Nur so viel: Der Kunde wollte es nicht für Kufen. Er hat gefragt, ob es auch auf Horn hält.\nfinja froh: Und ob! Das flutscht wie Seife!`, gibt: ['s-horn', 'w-wachs'] },
    { id: 'see', wer: 'schorsch', frage: 'Warst du nachts am See?', text: `schorsch: Am See? Ich? Nein. Am See war ich seit … dem Sommer … nicht mehr.`, gibt: ['s-see'] },
  ],
  aussagen: {
    's-beine': { wer: 'kasimir', text: 'Das Ungeheuer hat zwölf Beine und ist so lang wie das Rathaus.' },
    's-hui': { wer: 'hanno', text: 'Es macht „Huiii“, aber ganz langsam.' },
    's-kufen': { wer: 'olga', text: 'Von meinen Schlittschuhen fehlt keiner.' },
    's-horn': { wer: 'finja', text: 'Ein Kunde wollte wissen, ob das Wachs auf Horn hält.' },
    's-see': { wer: 'schorsch', text: 'Am See war ich seit dem Sommer nicht mehr.' },
    's-langsam': { wer: 'schorsch', text: 'Ich bin noch nie im Leben schnell gewesen.' },
  },
  widersprueche: [
    { aussage: 's-beine', spur: 'rille!', nah: { tafel: `dachs: Die Tafel sagt, wann es kommt. Aber sagt sie, wie viele Beine es hat?`, becher: `dachs: Ein Ungeheuer, das spült. Rührend. Aber für die Beine brauchen wir eine Spur auf dem Eis.` }, text: `daune: Zwölf Beine? Auf dem Eis ist nur EINE Rille! Und die ist so breit wie eine Badewanne.\nkasimir verlegen: Nun ja. Eine Oper braucht mindestens zwölf Beine. Wegen des Balletts.\ndaune denkt: Also rund, schwer, und unten voller Sechsecke …`, gibt: ['rund'] },
    { aussage: 's-see', spur: 'knopf', nah: { tafel: `dachs: Zehn nach zehn. Nach dem letzten Zug. Sehr verdächtig! Aber hat er am See auch etwas verloren?`, rille: `dachs: Das Muster passt. Aber es gibt mehr als einen Panzer auf der Welt. Hast du etwas, das nur ein Schaffner hat?`, zeiten: `dachs: Der Zettel lag in der Werkstatt. Hast du auch etwas, das direkt am See lag?` }, text: `daune: Dieser Knopf lag auf dem Steg. Mit dem Zeichen der Eisenbahn! An deiner Jacke fehlt einer.\nschorsch verlegen: Oh. Ach. Da ist er ja.\nschorsch: Na gut. Ich war … spazieren. Ganz gemütlich. Ich bin noch nie im Leben schnell gewesen. Das weiß doch jeder.`, gibt: ['s-langsam', 'war-da', 'w-bauch'] },
    { aussage: 's-langsam', spur: 'zeiten!', nah: { wachs: `dachs: Das Wachs macht alles schnell. Aber hat ER es benutzt? Und wie schnell war er dann?`, rille: `dachs: Er ist gerutscht, das glaube ich auch. Aber wie schnell?` }, text: `daune: Neun Sekunden! Über den ganzen See! Das hat nicht mal Olga geschafft. Und unterschrieben hat ein gewisser S. Panzer.\nschorsch traurig: Wisst ihr, wie das ist? Alle warten immer auf mich. An jeder Tür. Mein ganzes Leben.\nschorsch: Und dann bin ich auf dem Eis ausgerutscht, auf den Rücken. Und plötzlich war ich … schnell. Ich! Schneller als alle!\nschorsch froh: Huuu … iii.`, gibt: ['gestanden', 'w-schnell'] },
  ],
  woerter: {
    'w-bauch': { art: 'was', text: 'seinem Bauch' },
    'w-panzer': { art: 'was', text: 'seinem Panzer' }, 'w-kufen': { art: 'was', text: 'geliehenen Schlittschuhen' },
    'w-wachs': { art: 'beweis', text: 'Rennwachs' }, 'w-butter': { art: 'beweis', text: 'Butter' }, becher: { art: 'beweis', text: 'Kakao' }, tafel: { art: 'beweis', text: 'Kreide' },
    'w-schnell': { art: 'warum', text: 'einmal der Schnellste sein' }, 'w-angst': { art: 'warum', text: 'alle erschrecken' }, 'w-zeit': { art: 'warum', text: 'den Zug nicht verpassen' },
  },
  bericht: {
    text: 'Das Ungeheuer ist {wer}! Nachts reibt er sich mit {mittel} ein und saust auf {womit} über den See. Er wollte so gern {warum}.',
    luecken: { wer: { art: 'wer', loesung: 'schorsch' }, mittel: { art: 'beweis', loesung: 'w-wachs' }, womit: { art: 'was', loesung: 'w-panzer' }, warum: { art: 'warum', loesung: 'w-schnell' } }, wenn: ['gestanden', 'rund', 'w-wachs'],
  },
  szene: `
ort eissee nacht
stell schorsch -8.6 0.8
text Zehn nach zehn. Der letzte Zug ist gut angekommen. Der Schaffner auch.
geh schorsch -5.8 1.4
tu schorsch verlegen
text Einmal umschauen. Keiner da. Einmal tief Luft holen.
klang wusch
geh schorsch 6.5 2.0
tu schorsch froh
text Neun Sekunden! Der Wind pfeift ihm um die Mütze, und zum ersten Mal kommt alles andere zu spät.
ding knopf -6.2 0.75 -0.8
wart 0.6
text Danach trank er einen Kakao, spülte den Becher und legte das Geld hin. Man ist ja kein Ungeheuer.`,
  ende: `
schorsch verlegen: Ich höre damit auf. Versprochen.
olga schreck: Aufhören? Mit NEUN SEKUNDEN? Morgen steht hier ein Schild: „Heute: Schorsch gegen den Rest der Welt!“
kasimir denkt: Eine Schildkröte, schneller als der Wind. Das ist ja noch viel besser als ein Ungeheuer.
hanno froh: Darf ich auch mal hinten draufsitzen?
schorsch froh: Alle dürfen. Der Reihe nach. Ganz … schnell.
daune froh: Hast du das gehört, Herr Dachs? … Herr Dachs?
- Herr Dachs steht am Ufer und schläft. Im Stehen. Auf seiner Nase liegt eine Schneeflocke.
daune: Herr Dachs!
dachs schreck: Ich bin wach! Der Täter ist der … Ofen!`,
  andenken: { ding: 'wachs', name: 'Eine Dose Funks Flutsch' },
  kranich: { ort: 'eissee', at: [8.1, 0, 1.6], wort: 'ein Notenschlüssel', papier: 'Orange Wolle, sehr ordentlich und sehr langsam gestrickt.' },
};
export default fall;
