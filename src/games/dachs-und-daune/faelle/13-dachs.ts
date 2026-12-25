import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'dachs', winter: true, titel: 'Wo ist Herr Dachs?', zeile: 'Der Sessel ist leer, und der Tee ist kalt', zeit: 'nacht', orte: ['buero', 'wintermarkt', 'waschsalon'], start: 'buero', partner: 'pips',
  dachs: { buero: [-3.4, 1.8], wintermarkt: [-7.2, 2.2], waschsalon: [-5.6, 2.0] }, dunkel: { waschsalon: 'licht' },
  auftakt: `
- Der Abend vor dem Lichterfest. In der Detektei tickt die Uhr. Sonst nichts.
daune: Herr Dachs? Der Tee ist … kalt.
daune schreck: Der Tee ist KALT! Pips! Er lässt nie einen Tee kalt werden!
pips schreck: Dann ist etwas passiert.
daune traurig: Und wer findet ihn jetzt? Er ist doch der Detektiv.
pips: Daune. Du auch.
- Daune schiebt ihren Hut gerade. Er rutscht sofort wieder schief. Aber das macht nichts.
daune: Na gut. Dann ist das mein Fall. Und du bist mein Herr Dachs.
pips froh: Uaaah! … Mache ich das richtig?`,
  personen: [
    { wer: 'fridolin', ort: 'wintermarkt', x: -3.6, z: 1.4, gruss: `fridolin: Daune! So spät noch unterwegs? Ich trage die letzten Päckchen aus. Diesmal die richtigen!`, wieder: `fridolin: Meine Füße sind warm, mein Herz ist warm, nur die Nase, die ist kalt.` },
    { wer: 'estella', ort: 'wintermarkt', x: 1.2, z: 2.4, links: true, gruss: `estella: Ihr zwei, ohne den großen Schal? Da stimmt doch etwas nicht.`, wieder: `estella: Ich passe auf den Stern auf. Von unten. Die ganze Nacht, wenn es sein muss.` },
    { wer: 'schneemann', ort: 'wintermarkt', x: 5.0, z: 1.1, links: true, gruss: `schneemann: …\npips: Guten Abend, Herr Mann.`, wieder: `schneemann: …` },
    { wer: 'rocco', ort: 'waschsalon', x: 6.0, z: 0.6, links: true, wenn: ['licht'], gruss: `rocco schreck: Huch! Licht! Psst! Ich meine: Hallo! Psst!\ndaune: Warum flüsterst du?\nrocco: Ich flüstere nicht. Ich habe es nur … im Hals.`, wieder: `rocco: Leise, bitte. Die, äh, Handtücher ruhen.` },
  ],
  stellen: [
    { ort: 'buero', at: [-6.9, 1.4, -0.6], mass: [2.6, 2.8], spur: 'sessel' },
    { ort: 'buero', at: [1.5, 2.15, -1.9], ding: 'plan', spur: 'kalender' },
    { ort: 'buero', at: [6.9, 0, 1.8], ding: 'zeitung', spur: 'zettel' },
    { ort: 'wintermarkt', at: [-4.3, 1.1, -1.1], ding: 'hut', spur: 'hut' },
    { ort: 'wintermarkt', at: [-1.2, 0, 1.0], mass: [1.8, 1], spur: 'kufen' },
    { ort: 'waschsalon', at: [-1.2, 0, 0.0], ding: 'stecker', spur: 'stecker' },
    { ort: 'waschsalon', at: [1.8, 0, 1.6], ding: 'schluessel', spur: 'schluessel' },
    { ort: 'waschsalon', at: [6.9, 2.35, -1.3], ding: 'tee', spur: 'tasse' },
    { ort: 'waschsalon', at: [4.2, 3.9, -3.5], mass: [1.2, 1.6], text: `daune: Hier ist ein Schalter!\n- Klick. Es wird hell. Ein Berg aus Handtüchern, vier Maschinen und ein sehr erschrockener Waschbär.`, gibt: ['licht'], wenn: ['!licht'] },
  ],
  spuren: {
    sessel: { name: 'Leerer Sessel', ding: 'mantel', text: 'Das Kissen ist kalt. Unter dem Polster liegen ein Keks und ein Fahrplan. Den Mantel hat er mitgenommen.' },
    kalender: { name: 'Herrn Dachs’ Kalender', ding: 'plan', text: '„Morgen: LICHTERFEST! Wach bleiben!“ Dreimal unterstrichen. Und für heute: „18 Uhr, Trödelladen. Abholen! Daune nichts sagen.“' },
    zettel: { name: 'Papier aus dem Eimer', ding: 'zeitung', text: 'Es lag zerrissen neben dem Papierkorb. Das ist die Schrift von Herrn Dachs!', riss: { zeilen: ['Liebe Daune,', 'du hast nie', 'einen eigenen gehabt.', 'Er passt in unsere Tür.', '(zu kitschig? neu!)'], tipp: 'Was hat er geschrieben? Setz es zusammen.', fund: 'Ein Entwurf für eine Karte. Er wollte dir etwas schenken, das in die Tür der Detektei passt!', gibt: ['w-schluessel'] } },
    hut: { name: 'Hut auf der Bank', ding: 'hut', text: 'Sein Hut! Er liegt genau dort, wo auf der Bank kein Schnee ist. Die Stelle ist breit, rund und hat Ohren.' },
    kufen: { name: 'Zugeschneite Spur', ding: 'spuren', text: 'Der Neuschnee hat sie fast verdeckt. Sie führt von der Bank weg.', wisch: { ding: 'spuren', decke: 'schnee', tipp: 'Wisch den Schnee von der Spur.', fund: 'Pfoten und zwei gerade Striche. Das kennen wir doch: ein Schlitten!', gibt: ['w-schlitten'] } },
    stecker: { name: 'Loser Stecker', ding: 'stecker', text: 'Er gehört zu Herta, der blauen Maschine. Er liegt auf dem Boden. Herta ist also aus.' },
    schluessel: { name: 'Kleiner Schlüssel', ding: 'schluessel', text: 'Nagelneu. Daran hängt ein Zettelchen: „Für D.“ Er muss jemandem aus der Tasche gefallen sein.' },
    tasse: { name: 'Zwei Tassen', ding: 'tee', text: 'Eine ist leer. Die andere ist voll und steht unter einem Wollmützchen, damit sie warm bleibt. Für wen?', extra: true },
  },
  fragen: [
    { id: 'gesehen', wer: 'fridolin', frage: 'Hast du Herrn Dachs gesehen?', text: `fridolin: Den? Der ist bestimmt verreist! In den Süden! Machen Dachse doch im Winter. Oder waren das die Störche?`, gibt: ['s-sueden', 'w-verreist'] },
    { id: 'laden', wer: 'estella', frage: 'War er heute bei Ihnen?', wenn: ['kalender'], text: `estella: Um sechs, pünktlich. Er hat etwas abgeholt, das ich für ihn gemacht habe. Was, darf ich nicht sagen. Es ist klein, es ist aus Messing, und mehr sage ich nicht.\nestella: Er hat viermal gegähnt. Dann wollte er sich „nur ganz kurz“ auf die Bank setzen.`, gibt: ['s-bank', 'w-bank', 'w-spieluhr'] },
    { id: 'zeuge', wer: 'schneemann', frage: 'Haben Sie ihn gesehen?', text: `schneemann: …\npips: Er guckt zum Waschsalon! Er guckt GANZ DEUTLICH zum Waschsalon!\ndaune denkt: Er guckt immer zum Waschsalon.\npips: Eben!`, gibt: ['s-still', 'w-eis'] },
    { id: 'hier', wer: 'rocco', frage: 'War Herr Dachs hier?', text: `rocco: Herr Dachs? Nein! Der war heute überhaupt nicht hier. Nicht mal ein bisschen!`, gibt: ['s-nichthier'] },
  ],
  aussagen: {
    's-sueden': { wer: 'fridolin', text: 'Herr Dachs ist bestimmt in den Süden verreist.' },
    's-bank': { wer: 'estella', text: 'Er wollte sich nur ganz kurz auf die Bank setzen.' },
    's-still': { wer: 'schneemann', text: '…' },
    's-nichthier': { wer: 'rocco', text: 'Herr Dachs war heute überhaupt nicht hier.' },
    's-herta': { wer: 'rocco', text: 'Das Brummen ist nur Herta, die schleudert gerade.' },
  },
  widersprueche: [
    { aussage: 's-sueden', spur: 'hut', nah: { sessel: `pips: Verreist man ohne seinen Keks? Hm. Vielleicht. Aber da gibt es noch etwas, ohne das er NIE weggeht!`, kalender: `pips: Morgen wollte er doch hier sein! Aber beweist das, dass er nicht weg ist?` }, text: `daune: Ohne seinen Hut? Herr Dachs geht nicht einmal ohne Hut in die Badewanne!\nfridolin denkt: Stimmt. Ich habe ihm mal ein Telegramm gebracht. Er trug nur den Hut. Und Schaum.\ndaune: Er ist noch in der Stadt.`, gibt: ['nicht-weg'] },
    { aussage: 's-nichthier', spur: 'schluessel', nah: { kufen: `pips: Den Schlitten kennen wir! Aber wer saß drauf? Hat er hier etwas verloren?`, hut: `pips: Der Hut lag draußen. Wir brauchen etwas, das hier DRIN lag.`, tasse: `pips: Zwei Tassen! Aber eine Tasse hat keinen Namen.` }, text: `daune: Dieser Schlüssel lag hier auf dem Boden. „Für D.“ Den hat er heute um sechs abgeholt!\nrocco schreck: Oh. Oje. Der ist ihm wohl aus der Tasche …\nrocco: Ich meine: Wem? Hier ist keiner!\n- Irgendwo brummt es. Tief und gemütlich.\nrocco schreck: Das? Das ist nur Herta! Die schleudert gerade!`, gibt: ['s-herta', 'war-hier'] },
    { aussage: 's-herta', spur: 'stecker', nah: { tasse: `pips: Herta trinkt keinen Tee. Sehr gut! Aber kann Herta gerade überhaupt schleudern?`, schluessel: `pips: Der Schlüssel zeigt, dass er hier war. Aber was brummt da?` }, text: `daune: Herta kann nicht schleudern. Ihr Stecker liegt auf dem Boden!\n- Alle lauschen. Das Brummen kommt nicht aus Herta. Es kommt aus dem Berg mit den Handtüchern.\npips: Handtücher schnarchen nicht.\n- Daune hebt ein Handtuch hoch. Darunter ist noch eins. Darunter ist ein Ohr.\ndaune froh: HERR DACHS!\nrocco verlegen: Psssst! Er saß auf der Bank und hat geschlafen, und es hat geschneit. Er war schon ganz weiß! Da habe ich ihn geholt, bevor er mir noch festfriert.\nrocco: Und er hat im Schlaf gemurmelt: „Nicht Daune sagen, dass ich eingeschlafen bin.“ Da habe ich es versprochen.`, gibt: ['gefunden', 'w-friert'] },
  ],
  woerter: {
    'w-schluessel': { art: 'was', text: 'einen Schlüssel für Daune' }, 'w-spieluhr': { art: 'was', text: 'ein Geheimnis aus Messing' }, tasse: { art: 'was', text: 'eine neue Teetasse' },
    'w-bank': { art: 'wo', text: 'auf der Bank am Marktplatz' }, 'w-eis': { art: 'wo', text: 'neben dem Schneemann' }, 'w-verreist': { art: 'wo', text: 'im Zug in den Süden' },
    'w-schlitten': { art: 'beweis', text: 'dem Schlitten' }, sessel: { art: 'beweis', text: 'dem Sessel' },
    'w-friert': { art: 'warum', text: 'im Schnee festfriert' }, 's-sueden': { art: 'warum', text: 'den Zug verpasst' },
  },
  bericht: {
    text: 'Herr Dachs hat {was} abgeholt und ist {wo} eingeschlafen. {wer} hat ihn mit {womit} geholt, damit er nicht {warum}.',
    luecken: { was: { art: 'was', loesung: 'w-schluessel' }, wo: { art: 'wo', loesung: 'w-bank' }, wer: { art: 'wer', loesung: 'rocco' }, womit: { art: 'beweis', loesung: 'w-schlitten' }, warum: { art: 'warum', loesung: 'w-friert' } }, wenn: ['gefunden', 'nicht-weg', 'w-schluessel', 'w-bank', 'w-schlitten'],
  },
  szene: `
ort wintermarkt abend
stell schneemann 5.0 1.1 links
stell dachs 0.6 2.0
text Kurz nach sechs. In seiner Tasche klimpert ein kleines Geheimnis.
geh dachs -3.4 0.9
tu dachs schlaf
klang schnarch
text Nur ganz kurz hinsetzen. Nur eine Minute. Es war doch so weich beschneit.
wart 0.8
stell rocco -8.6 1.8
geh rocco -5.0 1.6
tu rocco schreck
text „Herr Dachs! Sie sind ja schon halb ein Schneemann!“
ort waschsalon nacht
stell dachs -5.2 1.8
tu dachs schlaf
stell rocco -2.4 1.4 links
ding schluessel 1.8 0 1.6
klang schnarch
tu rocco froh
text Sieben Handtücher, frisch aus dem Trockner. Und den Stecker von Herta zog er auch heraus. Damit sie ihn nicht weckt.`,
  ende: `
dachs: Zzz … Was? Wo? Ich bin wach! Ist das Fest schon vorbei?
daune froh: Nein! Erst morgen! Du hast nichts verpasst!
dachs verlegen: Und du hast mich gefunden. Ganz ohne mich.
daune: Mit Pips. Und ich hatte Angst.
dachs: Die besten Detektive haben Angst, Daune. Und dann schauen sie trotzdem unter das Handtuch.
- Er sucht in allen Taschen, bis Daune ihm den kleinen Schlüssel hinhält.
dachs traurig: Oh. Da ist er ja. Ich hatte eine Karte dazu. Fünf sogar. Sie waren alle zu kitschig.
daune traurig: „Er passt in unsere Tür.“ Ich habe sie gelesen.
dachs: Dann weißt du es ja. Falls ich einmal schlafe und du trotzdem hineinmusst.
- Daune sagt nichts. Sie hält den Schlüssel den ganzen Heimweg fest, mit beiden Flügeln.`,
  andenken: { ding: 'schluessel', name: 'Daunes eigener Schlüssel' },
  kranich: { ort: 'wintermarkt', at: [7.4, 0, 1.6], wort: 'eine Brezel', papier: 'Orange Wolle, mit ein paar Mehlspuren.' },
};
export default fall;
