import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'kranich', titel: 'Der Papierkranich', zeile: 'Wer schreibt der Detektei geheime Botschaften?', zeit: 'abend', orte: ['buero', 'marktplatz'], start: 'buero',
  dachs: { buero: [-3.6, 1.6], marktplatz: [-6.2, 1.4] },
  auftakt: `
- Der Abend des Laternenfests. In der Detektei liegen Papierkraniche auf dem Tisch. In jedem Fall lag einer am Tatort.
daune: Auf jedem steht ein Wort. Ich habe sie sortiert!
- ICH. WÄRE. SO. GERNE. EINER. VON. EUCH.
daune traurig: Das klingt so … allein.
dachs denkt: Jemand war bei allen unseren Fällen dabei. Und wir haben ihn nicht bemerkt.
daune: Wir? Die besten Detektive der Stadt?
dachs verlegen: Dann wird es höchste Zeit. Unser letzter Fall vor dem Fest, Daune.`,
  personen: [
    { wer: 'pauline', ort: 'marktplatz', x: -4.6, z: 0.9, gruss: `pauline froh: Halbmondtorte für alle! Und ich habe schon zu Abend gegessen!`, wieder: `pauline: Nehmen Sie ein Stück. Aber bitte mit Gabel.` },
    { wer: 'schorsch', ort: 'marktplatz', x: -1.6, z: 1.8, gruss: `schorsch froh: Schönen Abend. Heute singe ich. Und zwar pünktlich.`, wieder: `schorsch: Im Chor bin ich der, der … zuletzt … fertig ist.` },
    { wer: 'ottilie', ort: 'marktplatz', x: 2.3, z: 0.6, links: true, gruss: `ottilie: Schuhu. Laternen, Nacht und warmer Saft. Endlich ein Fest zu einer vernünftigen Uhrzeit.`, wieder: `ottilie: Ich sehe im Dunkeln alles. Nur an die Kleinen denke ich zu spät.` },
    { wer: 'rocco', ort: 'marktplatz', x: 4.8, z: 1.4, links: true, gruss: `rocco: Alle Laternen frisch gewaschen! Bis auf eine. Die ist jetzt sehr klein.`, wieder: `rocco: Hanno hat den Salat mitgebracht. Mit Socken.` },
    { wer: 'pips', ort: 'marktplatz', x: 7.0, z: 2.6, links: true, gruss: `pips verlegen: Oh. Hallo, Daune. Ich, äh, gucke nur. Von hier aus sieht man alles.`, wieder: `pips: Schöne Laternen, oder?` },
  ],
  stellen: [
    { ort: 'buero', at: [1.7, 2.15, -1.9], ding: 'kranich', spur: 'kranich' },
    { ort: 'buero', at: [0.6, 5.3, -3.7], mass: [4.6, 2.9], spur: 'fotos' },
    { ort: 'buero', at: [-1.2, 0, 1.0], ding: 'mass', spur: 'mass' },
    { ort: 'buero', at: [3.5, 2.6, -3.2], mass: [1.2, 3.4], spur: 'staender' },
    { ort: 'marktplatz', at: [-0.6, 0, 3.0], ding: 'fahrkarte', spur: 'fahrkarte' },
    { ort: 'marktplatz', at: [-4.2, 1.8, -3.7], mass: [1.8, 3], text: `daune: Aus der Bäckerei duftet es nach Zimt und Zufriedenheit.` },
  ],
  spuren: {
    kranich: { name: 'Papierkranich', ding: 'kranich', text: 'Ganz fein gefaltet, mit winzigen Kniffen. Das können nur sehr kleine Finger.', dreh: { ding: 'kranich', seite: 11, tipp: 'Woraus ist er gefaltet? Dreh ihn ins Licht.', fund: 'Auf dem Flügel steht „… Kinderkarte“. Er ist aus einem Fahrschein gefaltet!', gibt: ['w-gefaltet'] } },
    fotos: { name: 'Pinnwand mit Fotos', ding: 'plakat', text: 'Fotos von allen sieben Fällen. Backstube, Waschsalon, Theater, Nachtzug, Hafen, Werkstatt, Bibliothek. Und auf jedem, ganz unten am Rand: die Spitze von einem runden Ohr!' },
    mass: { name: 'Maßband', ding: 'mass', text: 'Daune hat nachgemessen: Alle sieben Kraniche lagen in höchstens Kniehöhe. Kniehöhe von Herrn Dachs. Für jemand sehr Kleinen ist das genau auf Augenhöhe.' },
    staender: { name: 'Hutständer', ding: 'hut', text: 'Zwei Haken: „Dachs“, „Daune“. Darunter ein dritter, ganz niedrig. Mit Bleistift steht „?“ daneben.', extra: true },
    fahrkarte: { name: 'Fahrkarte', ding: 'fahrkarte', text: 'Eine Fahrkarte für den Nachtzug nach Nebelhafen. Aus genau der Nacht mit der Goldkette.', dreh: { ding: 'fahrkarte', seite: 8, tipp: 'Was steht auf der Rückseite?', fund: '„KIND 1/2“. In dieser Nacht fuhr nur ein einziges Kind mit!' } },
  },
  fragen: [
    { id: 'kind', wer: 'schorsch', frage: 'Wer fuhr als Kind im Nachtzug?', wenn: ['fahrkarte'], text: `schorsch: Hmm. Eine Kinderkarte habe ich geknipst. Nur … eine. Ich musste mich dafür sehr tief bücken. Das dauert bei mir.`, gibt: ['s-kind'] },
    { id: 'papier', wer: 'ottilie', frage: 'Wer leiht Bücher über Papierfalten?', text: `ottilie: Das ist ein Bibliotheksgeheimnis. Aber wer das Buch zurückbringt, kommt nicht bis an die Theke. Ich sehe dann immer nur ein Buch, das läuft.`, gibt: ['s-buch'] },
    { id: 'tuete', wer: 'pauline', frage: 'Wer sammelt bei Ihnen Tüten?', text: `pauline denkt: Tüten? Nur der kleine Pips. Er fragt immer so höflich. Er sagt, er braucht sie „für seine Fälle“.\npauline: Ich dachte, er sagt „Felle“.`, gibt: ['s-tueten', 'w-basteln'] },
    { id: 'rocco', wer: 'rocco', frage: 'Fehlt dir Papier?', text: `rocco: Ein Waschzettel. Aber wer so etwas nimmt, der hat bestimmt einen guten Grund. Das habe ich von den Socken gelernt.`, gibt: ['s-zettel'] },
    { id: 'zug', wer: 'pips', frage: 'Warst du oft in unserer Nähe?', text: `pips schreck: Ich? Nö! Ich bin noch nie mit dem Nachtzug gefahren! Und im Theater war ich auch nicht! Nur … nur zufällig!`, gibt: ['s-nie', 'w-zufall'] },
    { id: 'klein', wer: 'pips', frage: 'Hast du die Kraniche gefaltet?', wenn: ['war-dabei'], text: `pips traurig: Ich bin doch viel zu klein. Wer so klein ist, kann doch gar nichts machen, was anderen auffällt.`, gibt: ['s-klein'] },
  ],
  aussagen: {
    's-kind': { wer: 'schorsch', text: 'Im Nachtzug fuhr nur ein einziges Kind mit.' },
    's-buch': { wer: 'ottilie', text: 'Das Faltbuch leiht jemand, der nicht bis zur Theke reicht.' },
    's-tueten': { wer: 'pauline', text: 'Pips sammelt Tüten für seine Fälle.' },
    's-zettel': { wer: 'rocco', text: 'Mir fehlt nur ein Waschzettel.' },
    's-nie': { wer: 'pips', text: 'Ich bin noch nie mit dem Nachtzug gefahren.' },
    's-klein': { wer: 'pips', text: 'Ich bin zu klein, um etwas zu machen, was auffällt.' },
  },
  widersprueche: [
    { aussage: 's-nie', spur: 'fahrkarte!', nah: { kranich: `dachs: Der Kranich ist aus einer Kinderkarte gefaltet. Gibt es die Karte auch noch einmal im Ganzen?`, fotos: `dachs: Ein Ohr am Bildrand. Hübsch rund. Aber wir brauchen etwas aus dem Zug.` }, text: `daune: Pips. Das hier ist eine Kinderkarte. In dem Zug fuhr nur ein einziges Kind mit. Und du hast mir selbst von deiner Oma erzählt.\npips verlegen: Oh. Stimmt. Das war dumm von mir.\npips: Na gut. Ich war dabei. Immer. Bei allen.`, gibt: ['war-dabei', 'w-dabei'] },
    { aussage: 's-klein', spur: 'mass', nah: { kranich: `dachs: So fein gefaltet, wirklich erstaunlich. Und wo lagen die Kraniche immer?`, fotos: `dachs: Er war auf jedem Foto, ja. Und in welcher Höhe lagen die Kraniche?` }, text: `daune: Sieben Kraniche, alle genau auf DEINER Augenhöhe. Und wir haben jeden Tag darüber gerätselt!\ndaune: Du hast die besten Detektive der Stadt an der Nase herumgeführt. Sieben Mal!\npips schreck: Seid ihr böse?\npips traurig: Ich wollte nur … Alle sagen, ich bin zu klein für einen Detektiv.\n- Daune sagt eine Weile nichts. Diesen Satz kennt sie.`, gibt: ['gestanden', 'w-einer'] },
  ],
  woerter: {
    'w-gefaltet': { art: 'was', text: 'die Papierkraniche' }, fotos: { art: 'was', text: 'die Fotos' }, fahrkarte: { art: 'was', text: 'die Fahrkarten' },
    'w-dabei': { art: 'wo', text: 'an jedem Tatort' }, 's-buch': { art: 'wo', text: 'in der Bibliothek' },
    mass: { art: 'beweis', text: 'in Kniehöhe' }, 's-kind': { art: 'beweis', text: 'im Nachtzug' }, 's-zettel': { art: 'beweis', text: 'in der Waschmaschine' },
    'w-einer': { art: 'warum', text: 'gern bei der Detektei mitmachen' }, 'w-basteln': { art: 'warum', text: 'einen Bastelladen aufmachen' }, 'w-zufall': { art: 'warum', text: 'nur zufällig vorbeikommen' },
  },
  bericht: {
    text: '{wer} hat {was} gefaltet und {wo} versteckt, immer {hoehe}. Denn jemand so Kleines wollte so {warum}.',
    luecken: { wer: { art: 'wer', loesung: 'pips' }, was: { art: 'was', loesung: 'w-gefaltet' }, wo: { art: 'wo', loesung: 'w-dabei' }, hoehe: { art: 'beweis', loesung: 'mass' }, warum: { art: 'warum', loesung: 'w-einer' } }, wenn: ['gestanden', 'w-gefaltet'],
  },
  szene: `
ort baeckerei morgen
stell daune -1.8 1.6
stell dachs -4.4 1.4
stell pips 7.6 0.6 links
text Beim ersten Fall holte Pips Brötchen. Und sah zu, wie eine kleine Ente mit großem Hut einen Mond rettete.
tu pips froh
ort waschsalon tag
stell pips 4.6 2.6 links
stell daune -1.6 1.4
text Beim zweiten brauchte er dringend eine saubere Turnhose.
ort schlafwagen nacht
stell pips 0.2 1.6
stell daune 4.6 1.0
text Im Nachtzug auch. Und am Meer. Und im Theater.
ort buero nacht
stell pips 0.6 1.6
klang falt
ding kranich 0.6 0.9 2.0
tu pips verlegen
text Und nach jedem Fall faltete er einen Kranich. Mit einem einzigen Wort. Alle auf einmal hätte er sich nicht getraut.`,
  ende: `
dachs: Pips. Weißt du, wie viele Spuren ein Detektiv übersieht, wenn er nur auf Augenhöhe sucht?
pips: Viele?
dachs: Alle, die am Boden liegen. Uns hat die ganze Zeit jemand gefehlt.
daune froh: Zum genauen Hinsehen ist niemand zu klein!
- Herr Dachs greift hinter sich. An dem dritten, ganz niedrigen Haken hängt ein Hut. Ein sehr kleiner Hut.
pips schreck: Ist der … für mich?
daune froh: Dachs, Daune und Pips! Wir müssen das Schild neu malen!
pips froh: Ich habe schon eins gefaltet!
- Über Unterlaub steigen die Laternen auf. Und Schorsch singt, ganz langsam und ganz tief, vom Mond.`,
  andenken: { ding: 'kranich', name: 'Sieben Kraniche' },
};
export default fall;
